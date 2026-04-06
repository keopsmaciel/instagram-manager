<?php
require_once '../config/database.php';

// Carregar .env
$envFile = __DIR__ . '/../.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos($line, '=') !== false && strpos($line, '#') !== 0) {
            [$key, $value] = explode('=', $line, 2);
            $_ENV[trim($key)] = trim($value);
            putenv(trim($key) . '=' . trim($value));
        }
    }
}

$APIFY_API_TOKEN = $_ENV['APIFY_API_TOKEN'] ?? getenv('APIFY_API_TOKEN') ?? '';

if (empty($APIFY_API_TOKEN)) {
    echo "APIFY_API_TOKEN não configurado\n";
    exit(1);
}

$database = new Database();
$db = $database->getConnection();

// Buscar todos os perfis
$stmt = $db->prepare("SELECT id, username FROM profiles ORDER BY id ASC");
$stmt->execute();
$profiles = $stmt->fetchAll();

echo "Iniciando atualização de " . count($profiles) . " perfis...\n";

foreach ($profiles as $profile) {
    echo "Atualizando @{$profile['username']}...\n";

    $input = json_encode([
        "usernames" => [$profile['username']],
        "resultsLimit" => 1,
        "extractPosts" => true,
        "postsLimit" => 50,
        "proxyConfiguration" => ["useApifyProxy" => true]
    ]);

    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => "https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=" . $APIFY_API_TOKEN,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $input,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT => 300
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200) {
        echo "Erro ao atualizar @{$profile['username']}: HTTP $httpCode\n";
        continue;
    }

    $items = json_decode($response, true);
    if (empty($items[0])) {
        echo "Sem dados para @{$profile['username']}\n";
        continue;
    }

    $data = $items[0];
    $followersCount = $data['followersCount'] ?? 0;
    $followingCount = $data['followsCount'] ?? 0;
    $postsCount = $data['postsCount'] ?? $data['mediaCount'] ?? 0;
    $fullName = $data['fullName'] ?? $profile['username'];
    $biography = $data['biography'] ?? '';
    $profilePicUrl = $data['profilePicUrlHD'] ?? $data['profilePicUrl'] ?? '';
    $isVerified = $data['isVerified'] ?? 0;

    // Atualizar perfil
    $stmt = $db->prepare("
        UPDATE profiles SET
            full_name = ?, biography = ?, profile_pic_url = ?,
            followers_count = ?, following_count = ?, posts_count = ?,
            is_verified = ?, updated_at = NOW()
        WHERE id = ?
    ");
    $stmt->execute([
        $fullName, $biography, $profilePicUrl,
        $followersCount, $followingCount, $postsCount,
        $isVerified ? 1 : 0, $profile['id']
    ]);

    // Salvar histórico
    $stmt = $db->prepare("
        INSERT INTO metrics_history (profile_id, followers_count, following_count, posts_count)
        VALUES (?, ?, ?, ?)
    ");
    $stmt->execute([$profile['id'], $followersCount, $followingCount, $postsCount]);

    // Processar novos posts
    $latestPosts = $data['latestPosts'] ?? $data['posts'] ?? [];
    foreach ($latestPosts as $post) {
        $postId = $post['id'] ?? uniqid();
        $shortcode = $post['shortCode'] ?? $post['shortcode'] ?? '';
        $postType = strtolower($post['type'] ?? 'image');
        $caption = $post['caption'] ?? '';
        $likesCount = $post['likesCount'] ?? 0;
        $commentsCount = $post['commentsCount'] ?? 0;
        $imageUrl = $post['displayUrl'] ?? '';
        $postUrl = $post['url'] ?? "https://www.instagram.com/p/{$shortcode}/";
        $postedAt = $post['timestamp'] ?? null;

        if ($postedAt) {
            $postedAt = is_numeric($postedAt)
                ? date('Y-m-d H:i:s', $postedAt)
                : date('Y-m-d H:i:s', strtotime($postedAt));
        }

        $engagementRate = $followersCount > 0
            ? round((($likesCount + $commentsCount) / $followersCount) * 100, 2)
            : 0;

        $stmt = $db->prepare("
            INSERT INTO posts (profile_id, post_id, shortcode, post_type, caption,
                likes_count, comments_count, engagement_rate, image_url, post_url, posted_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                likes_count = VALUES(likes_count),
                comments_count = VALUES(comments_count),
                engagement_rate = VALUES(engagement_rate)
        ");
        $stmt->execute([
            $profile['id'], $postId, $shortcode, $postType, $caption,
            $likesCount, $commentsCount, $engagementRate, $imageUrl, $postUrl, $postedAt
        ]);
    }

    echo "✓ @{$profile['username']} atualizado!\n";
    
    // Aguarda 5 segundos entre perfis para não sobrecarregar a API
    sleep(5);
}

echo "Atualização concluída!\n";