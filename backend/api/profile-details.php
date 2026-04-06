<?php


require_once '../config/cors.php';
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

$profileId = $_GET['id'] ?? null;

if (!$profileId) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "ID do perfil é obrigatório"]);
    exit();
}

try {
    // Dados do perfil
    $stmt = $db->prepare("SELECT * FROM profiles WHERE id = ?");
    $stmt->execute([$profileId]);
    $profile = $stmt->fetch();

    if (!$profile) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Perfil não encontrado"]);
        exit();
    }

    // Histórico de métricas (últimos 30 registros para gráficos)
    $stmt = $db->prepare("
        SELECT followers_count, following_count, posts_count, 
               DATE_FORMAT(recorded_at, '%d/%m/%Y %H:%i') as date,
               recorded_at
        FROM metrics_history 
        WHERE profile_id = ? 
        ORDER BY recorded_at ASC 
        LIMIT 30
    ");
    $stmt->execute([$profileId]);
    $metricsHistory = $stmt->fetchAll();

    // Último post
    $stmt = $db->prepare("
        SELECT *, DATE_FORMAT(posted_at, '%d/%m/%Y %H:%i') as formatted_date
        FROM posts 
        WHERE profile_id = ? AND posted_at IS NOT NULL
        ORDER BY posted_at DESC 
        LIMIT 1
    ");
    $stmt->execute([$profileId]);
    $lastPost = $stmt->fetch();

    // Calcular tempo entre posts (média)
    $stmt = $db->prepare("
        SELECT posted_at FROM posts 
        WHERE profile_id = ? AND posted_at IS NOT NULL
        ORDER BY posted_at DESC 
        LIMIT 20
    ");
    $stmt->execute([$profileId]);
    $postDates = $stmt->fetchAll(PDO::FETCH_COLUMN);

    $avgTimeBetweenPosts = null;
    $timeBetweenPosts = [];
    if (count($postDates) >= 2) {
        for ($i = 0; $i < count($postDates) - 1; $i++) {
            $date1 = new DateTime($postDates[$i]);
            $date2 = new DateTime($postDates[$i + 1]);
            $diff = $date1->diff($date2);
            $hours = ($diff->days * 24) + $diff->h;
            $timeBetweenPosts[] = [
                'from' => $postDates[$i + 1],
                'to' => $postDates[$i],
                'hours' => $hours,
                'days' => $diff->days,
                'formatted' => $diff->days . 'd ' . $diff->h . 'h'
            ];
        }
        $totalHours = array_sum(array_column($timeBetweenPosts, 'hours'));
        $avgHours = $totalHours / count($timeBetweenPosts);
        $avgDays = floor($avgHours / 24);
        $avgRemainingHours = round($avgHours % 24);
        $avgTimeBetweenPosts = [
            'hours' => round($avgHours, 1),
            'formatted' => $avgDays . ' dias e ' . $avgRemainingHours . ' horas'
        ];
    }

    // Posts mais relevantes (por engajamento)
    $stmt = $db->prepare("
        SELECT *, DATE_FORMAT(posted_at, '%d/%m/%Y') as formatted_date,
               (likes_count + comments_count) as total_interactions
        FROM posts 
        WHERE profile_id = ? 
        ORDER BY (likes_count + comments_count) DESC 
        LIMIT 12
    ");
    $stmt->execute([$profileId]);
    $topPosts = $stmt->fetchAll();

    // Todos os posts para gráficos
    $stmt = $db->prepare("
        SELECT likes_count, comments_count, engagement_rate,
               DATE_FORMAT(posted_at, '%d/%m') as date, posted_at
        FROM posts 
        WHERE profile_id = ? AND posted_at IS NOT NULL
        ORDER BY posted_at ASC
    ");
    $stmt->execute([$profileId]);
    $allPosts = $stmt->fetchAll();

    // Hashtags mais usadas
    $stmt = $db->prepare("
        SELECT hashtag, usage_count, 
               DATE_FORMAT(last_used_at, '%d/%m/%Y') as last_used
        FROM hashtags 
        WHERE profile_id = ? 
        ORDER BY usage_count DESC 
        LIMIT 20
    ");
    $stmt->execute([$profileId]);
    $topHashtags = $stmt->fetchAll();

    // Distribuição de tipos de post
    $stmt = $db->prepare("
        SELECT post_type, COUNT(*) as count 
        FROM posts 
        WHERE profile_id = ? 
        GROUP BY post_type
    ");
    $stmt->execute([$profileId]);
    $postTypes = $stmt->fetchAll();

    // Última atualização da API
    $stmt = $db->prepare("
        SELECT created_at, status FROM api_logs 
        WHERE profile_id = ? 
        ORDER BY created_at DESC 
        LIMIT 1
    ");
    $stmt->execute([$profileId]);
    $lastUpdate = $stmt->fetch();

    echo json_encode([
        "success" => true,
        "data" => [
            "profile" => $profile,
            "metrics_history" => $metricsHistory,
            "last_post" => $lastPost,
            "avg_time_between_posts" => $avgTimeBetweenPosts,
            "time_between_posts" => $timeBetweenPosts,
            "top_posts" => $topPosts,
            "all_posts_stats" => $allPosts,
            "top_hashtags" => $topHashtags,
            "post_types" => $postTypes,
            "last_api_update" => $lastUpdate
        ]
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>