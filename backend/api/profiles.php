<?php


require_once '../config/cors.php';
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
case 'GET':
    try {
        if (isset($_GET['id'])) {
            $stmt = $db->prepare("SELECT * FROM profiles WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $profile = $stmt->fetch();
            
            if ($profile) {
                echo json_encode(["success" => true, "data" => $profile]);
            } else {
                http_response_code(404);
                echo json_encode(["success" => false, "error" => "Perfil nao encontrado"]);
            }
        } else {
            $search = isset($_GET['search']) ? $_GET['search'] : '';
            $nte = isset($_GET['nte']) ? $_GET['nte'] : '';
            $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
            $offset = ($page - 1) * $limit;

            $conditions = [];
            $params = [];

            if ($search) {
                $conditions[] = "(username LIKE ? OR full_name LIKE ?)";
                $params[] = "%" . $search . "%";
                $params[] = "%" . $search . "%";
            }

            if ($nte) {
                $conditions[] = "nte = ?";
                $params[] = $nte;
            }

            $whereClause = count($conditions) > 0 ? "WHERE " . implode(" AND ", $conditions) : "";

            $stmt = $db->prepare("
    SELECT * FROM profiles 
    $whereClause
    ORDER BY created_at DESC 
    LIMIT ? OFFSET ?
");

foreach ($params as $i => $param) {
    $stmt->bindValue($i + 1, $param, PDO::PARAM_STR);
}
$stmt->bindValue(count($params) + 1, $limit, PDO::PARAM_INT);
$stmt->bindValue(count($params) + 2, $offset, PDO::PARAM_INT);
$stmt->execute();

$profiles = $stmt->fetchAll();

$countStmt = $db->prepare("SELECT COUNT(*) as total FROM profiles $whereClause");
foreach ($params as $i => $param) {
    $countStmt->bindValue($i + 1, $param, PDO::PARAM_STR);
}
$countStmt->execute();
$total = $countStmt->fetch()['total'];

            echo json_encode([
                "success" => true,
                "data" => $profiles,
                "pagination" => [
                    "total" => (int)$total,
                    "page" => $page,
                    "limit" => $limit,
                    "pages" => ceil($total / max($limit, 1))
                ]
            ]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => $e->getMessage()]);
    }
    break;

    case 'POST':
        try {
            $data = json_decode(file_get_contents("php://input"), true);
            $username = trim($data['username'] ?? '');
            
            if (empty($username)) {
                http_response_code(400);
                echo json_encode(["success" => false, "error" => "Username e obrigatorio"]);
                exit();
            }

            $username = ltrim($username, '@');

            // Verificar se o perfil ja existe
            $stmt = $db->prepare("SELECT id FROM profiles WHERE username = ?");
            $stmt->execute([$username]);
            $existingProfile = $stmt->fetch();

            $profileId = null;
            $message = "";

            if ($existingProfile) {
                // Perfil existe, vamos atualizar as infos basicas
                $profileId = $existingProfile['id'];
                $stmt = $db->prepare("
                    UPDATE profiles SET 
                        full_name = COALESCE(?, full_name), 
                        biography = COALESCE(?, biography), 
                        profile_pic_url = COALESCE(?, profile_pic_url),
                        followers_count = COALESCE(?, followers_count), 
                        following_count = COALESCE(?, following_count), 
                        posts_count = COALESCE(?, posts_count),
                        is_verified = COALESCE(?, is_verified), 
                        updated_at = NOW()
                    WHERE id = ?
                ");
                $stmt->execute([
                    $data['full_name'] ?? null,
                    $data['biography'] ?? null,
                    $data['profile_pic_url'] ?? null,
                    $data['followers_count'] ?? null,
                    $data['following_count'] ?? null,
                    $data['posts_count'] ?? null,
                    isset($data['is_verified']) ? ($data['is_verified'] ? 1 : 0) : null,
                    $data['nte'] ?? null,
                    $profileId
                ]);
                $message = "Perfil atualizado com sucesso";
            } else {
                // Perfil nao existe, inserir novo
             $stmt = $db->prepare("
    INSERT INTO profiles (username, full_name, biography, profile_pic_url, 
        followers_count, following_count, posts_count, is_verified, nte) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
");
$stmt->execute([
    $username,
    $data['full_name'] ?? $username,
    $data['biography'] ?? '',
    $data['profile_pic_url'] ?? '',
    $data['followers_count'] ?? 0,
    $data['following_count'] ?? 0,
    $data['posts_count'] ?? 0,
    $data['is_verified'] ?? 0,
    $data['nte'] ?? null
]);
                $profileId = $db->lastInsertId();
                $message = "Perfil adicionado com sucesso";
            }

            // Apos adicionar/atualizar o perfil, registrar metricas iniciais
            // Nao eh essencial para o addProfile, mas mantemos para consistencia
            if ($profileId) {
                $stmt = $db->prepare("
                    INSERT INTO metrics_history (profile_id, followers_count, following_count, posts_count)
                    VALUES (?, ?, ?, ?)
                ");
                $stmt->execute([
                    $profileId,
                    $data['followers_count'] ?? 0,
                    $data['following_count'] ?? 0,
                    $data['posts_count'] ?? 0
                ]);
            }

            echo json_encode([
                "success" => true,
                "message" => $message,
                "profile_id" => (int)$profileId
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => $e->getMessage()]);
        }
        break;

    case 'DELETE':
        try {
            $data = json_decode(file_get_contents("php://input"), true);
            $id = $data['id'] ?? null;
            
            if (!$id) {
                http_response_code(400);
                echo json_encode(["success" => false, "error" => "ID e obrigatorio"]);
                exit();
            }

            $stmt = $db->prepare("DELETE FROM profiles WHERE id = ?");
            $stmt->execute([$id]);

            if ($stmt->rowCount() > 0) {
                echo json_encode(["success" => true, "message" => "Perfil removido"]);
            } else {
                http_response_code(404);
                echo json_encode(["success" => false, "error" => "Perfil nao encontrado"]);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => $e->getMessage()]);
        }
        break;
}
?>
