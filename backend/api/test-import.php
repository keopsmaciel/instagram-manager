<?php
require_once '../config/cors.php';
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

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
$username = $_GET['username'] ?? 'instagram';

echo "<h2>Testando importação para: @$username</h2>";

$input = json_encode([
    "usernames" => [$username],
    "resultsLimit" => 1,
    "extractPosts" => true,
    "postsLimit" => 50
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

echo "<h3>HTTP Code: $httpCode</h3>";

$items = json_decode($response, true);

if (!empty($items) && isset($items[0])) {
    $profileData = $items[0];
    echo "<h3>Dados do Perfil:</h3>";
    echo "<pre>";
    print_r([
        'username' => $profileData['username'] ?? 'N/A',
        'followers' => $profileData['followersCount'] ?? 0,
        'posts_count' => count($profileData['posts'] ?? [])
    ]);
    echo "</pre>";
    
    $posts = $profileData['posts'] ?? [];
    echo "<h3>Posts encontrados: " . count($posts) . "</h3>";
    
    if (!empty($posts)) {
        echo "<h4>Primeiros 5 posts:</h4>";
        echo "<pre>";
        foreach (array_slice($posts, 0, 5) as $i => $post) {
            echo "Post " . ($i + 1) . ":\n";
            echo "  Caption: " . substr($post['caption'] ?? '', 0, 100) . "...\n";
            echo "  Likes: " . ($post['likesCount'] ?? 0) . "\n";
            echo "  Hashtags: " . preg_match_all('/#(\w+)/', $post['caption'] ?? '', $m) . "\n\n";
        }
        echo "</pre>";
    }
} else {
    echo "<p style='color:red'>Nenhum dado retornado!</p>";
    echo "<pre>" . htmlspecialchars(substr($response, 0, 1000)) . "</pre>";
}
?>