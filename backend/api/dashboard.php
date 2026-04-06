<?php


require_once '../config/cors.php';
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

try {
    // Últimos 3 perfis adicionados
    $stmt = $db->prepare("
    SELECT p.id, p.username, p.full_name, p.profile_pic_url, 
           p.followers_count, p.following_count, p.posts_count, 
           p.is_verified, p.created_at,
           COALESCE(AVG(po.engagement_rate), 0) as avg_engagement
    FROM profiles p
    LEFT JOIN posts po ON po.profile_id = p.id
    GROUP BY p.id
    ORDER BY avg_engagement DESC
    LIMIT 4
");
    $stmt->execute();
    $latest_profiles = $stmt->fetchAll();

    // Total de perfis
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM profiles");
    $stmt->execute();
    $total_profiles = $stmt->fetch()['total'];

    // Total de seguidores somados
    $stmt = $db->prepare("SELECT COALESCE(SUM(followers_count), 0) as total FROM profiles");
    $stmt->execute();
    $total_followers = $stmt->fetch()['total'];

    // Total de posts monitorados
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM posts");
    $stmt->execute();
    $total_posts = $stmt->fetch()['total'];

    // Média de engajamento
    $stmt = $db->prepare("SELECT COALESCE(AVG(engagement_rate), 0) as avg_engagement FROM posts");
    $stmt->execute();
    $avg_engagement = round($stmt->fetch()['avg_engagement'], 2);

    echo json_encode([
        "success" => true,
        "data" => [
            "latest_profiles" => $latest_profiles,
            "stats" => [
                "total_profiles" => (int)$total_profiles,
                "total_followers" => (int)$total_followers,
                "total_posts" => (int)$total_posts,
                "avg_engagement" => $avg_engagement
            ]
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>