<?php


ini_set('display_errors', 0);
error_reporting(0);
set_time_limit(300);
require_once '../config/cors.php';
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

// Carregar .env do backend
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
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "APIFY_API_TOKEN nao configurado"]);
    exit();
}

$data = json_decode(file_get_contents("php://input"), true);
$username = trim($data['username'] ?? '');
$profileId = $data['profile_id'] ?? null;
$extractComments = $data['extract_comments'] ?? false;
$extractFollowers = $data['extract_followers'] ?? false;

if (empty($username)) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Username e obrigatorio"]);
    exit();
}

$username = ltrim($username, '@');

try {
    // ========================================
    // CONFIGURAÇÃO MÁXIMA DE EXTRAÇÃO
    // ========================================
    
    $input = json_encode([
        "usernames" => [$username],
    "resultsLimit" => 1,
    "extractPosts" => true,
    "postsLimit" => 50,
    "proxyConfiguration" => [
        "useApifyProxy" => true
        ]
    ]);

    // ========================================
    // CHAMAR API DO APIFY
    // ========================================
    
    $ch = curl_init();
    curl_setopt_array($ch, [
    CURLOPT_URL => "https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=" . $APIFY_API_TOKEN,    
    CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $input,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Accept: application/json'
        ],
        CURLOPT_TIMEOUT => 300
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($curlError) {
        throw new Exception("Erro cURL: " . $curlError);
    }
    
    if ($httpCode !== 200 && $httpCode !== 201) {
        throw new Exception("Erro Apify. HTTP: " . $httpCode . ". Resposta: " . substr($response, 0, 500));
    }
    
    $items = json_decode($response, true);
    file_put_contents(__DIR__ . '/apify_debug.json', json_encode($items, JSON_PRETTY_PRINT));


    if (empty($items) || !is_array($items)) {
        throw new Exception("Nenhum dado retornado pelo Apify");
    }

    // ========================================
    // PROCESSAR DADOS DO PERFIL
    // ========================================
    
    $profileData = null;
    $postsData = [];
    $commentsData = [];
    $followersData = [];
    
    foreach ($items as $item) {
        if (isset($item['username']) && $item['username'] === $username) {
            $profileData = $item;
        }
        if (isset($item['type']) && $item['type'] === 'post') {
            $postsData[] = $item;
        }
        if (isset($item['type']) && $item['type'] === 'comment') {
            $commentsData[] = $item;
        }
        if (isset($item['type']) && $item['type'] === 'follower') {
            $followersData[] = $item;
        }
    }
    
    // Se não separou por tipo, usa o primeiro como perfil
    if (!$profileData && !empty($items[0])) {
        $profileData = $items[0];
        
    }
    $postsData = $profileData['posts'] ?? $profileData['latestPosts'] ?? [];
    


    // ========================================
    // DADOS DO PERFIL
    // ========================================
    
    $fullName = $profileData['fullName'] ?? $profileData['full_name'] ?? $username;
    $biography = $profileData['biography'] ?? $profileData['bio'] ?? '';
    $profilePicUrl = $profileData['profilePicUrlHD'] ?? $profileData['profilePicUrl'] ?? '';
    $followersCount = $profileData['followersCount'] ?? $profileData['edge_followed_by']['count'] ?? 0;
    $followingCount = $profileData['followsCount'] ?? $profileData['followingCount'] ?? $profileData['edge_follow']['count'] ?? 0;
    $postsCount = $profileData['mediaCount'] ?? $profileData['postsCount'] ?? 0;
    $isVerified = $profileData['isVerified'] ?? $profileData['verified'] ?? 0;
    $externalUrl = $profileData['externalUrl'] ?? $profileData['external_url'] ?? '';
    $category = $profileData['category'] ?? $profileData['businessCategoryName'] ?? '';
    $businessEmail = $profileData['businessEmail'] ?? '';
    $businessPhone = $profileData['businessPhoneNumber'] ?? '';
    $businessAddress = $profileData['businessAddressJson'] ?? '';

    // ========================================
    // SALVAR/ATUALIZAR PERFIL
    // ========================================
    
    if (!$profileId) {
        $stmt = $db->prepare("SELECT id FROM profiles WHERE username = ?");
        $stmt->execute([$username]);
        $existing = $stmt->fetch();
        if ($existing) {
            $profileId = $existing['id'];
        } else {
            $stmt = $db->prepare("
                INSERT INTO profiles (username, full_name, biography, profile_pic_url,
                    followers_count, following_count, posts_count, is_verified, external_url,
                    category, business_email, business_phone, business_address)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $username, $fullName, $biography, $profilePicUrl,
                $followersCount, $followingCount, $postsCount,
                $isVerified ? 1 : 0, $externalUrl,
                $category, $businessEmail, $businessPhone, $businessAddress
            ]);
            $profileId = $db->lastInsertId();
        }
    }

    $stmt = $db->prepare("
        UPDATE profiles SET 
            full_name = ?, biography = ?, profile_pic_url = ?,
            followers_count = ?, following_count = ?, posts_count = ?,
            is_verified = ?, external_url = ?, category = ?,
            business_email = ?, business_phone = ?, business_address = ?,
            updated_at = NOW()
        WHERE id = ?
    ");
    $stmt->execute([
        $fullName, $biography, $profilePicUrl,
        $followersCount, $followingCount, $postsCount,
        $isVerified ? 1 : 0, $externalUrl, $category,
        $businessEmail, $businessPhone, $businessAddress, $profileId
    ]);

    // ========================================
    // SALVAR HISTÓRICO DE MÉTRICAS
    // ========================================
    
    $stmt = $db->prepare("
        INSERT INTO metrics_history (profile_id, followers_count, following_count, posts_count)
        VALUES (?, ?, ?, ?)
    ");
    $stmt->execute([$profileId, $followersCount, $followingCount, $postsCount]);

    // ========================================
    // PROCESSAR POSTS (EXTRAÇÃO MÁXIMA)
    // ========================================
    
    $postsImported = 0;
    if (!empty($postsData)) {
        foreach ($postsData as $post) {
            $postId = $post['id'] ?? $post['pk'] ?? uniqid();
            $shortcode = $post['shortCode'] ?? $post['shortcode'] ?? '';
            $postType = strtolower($post['type'] ?? 'image'); // ← strtolower para normalizar "Image", "Video", "Sidecar"
            $caption = $post['caption'] ?? '';
            $likesCount = $post['likesCount'] ?? $post['likeCount'] ?? 0;
            $commentsCount = $post['commentsCount'] ?? $post['commentCount'] ?? 0;
            $imageUrl = $post['displayUrl'] ?? $post['imageUrl'] ?? '';  // ← removido $post['url'] que sobrescrevia o postUrl
            $postUrl = $post['url'] ?? "https://www.instagram.com/p/{$shortcode}/";
            $postedAt = $post['timestamp'] ?? $post['taken_at_timestamp'] ?? null;
            
            // Dados extras
            $isVideo = (strtolower($post['type'] ?? '') === 'video') ? 1 : 0; // ← corrigido para strtolower
            $videoViewCount = $post['videoViewCount'] ?? $post['viewCount'] ?? null;
            $videoDuration = $post['videoDuration'] ?? null;
            $locationName = $post['locationName'] ?? $post['location'] ?? null; // ← locationName primeiro
            $locationId = $post['locationId'] ?? null;
            $accessibilityCaption = $post['alt'] ?? $post['accessibilityCaption'] ?? null; // ← Apify usa 'alt'
            $carouselCount = $post['carouselCount'] ?? ($postType === 'sidecar' ? 1 : null);
            $musicInfo = isset($post['musicInfo']) ? json_encode($post['musicInfo']) : null;
            
            // Usuários marcados
            $taggedUsers = isset($post['taggedUsers']) ? json_encode($post['taggedUsers']) : null;
            
            // Timestamp já vem em ISO 8601 do Apify: "2026-03-26T01:11:30.000Z"
            if ($postedAt) {
                if (is_numeric($postedAt)) {
                    $postedAt = date('Y-m-d H:i:s', $postedAt);
                } else {
                    $postedAt = date('Y-m-d H:i:s', strtotime($postedAt));
                }
            }

            // Calcular engajamento
            $engagementRate = 0;
            if ($followersCount > 0) {
                $engagementRate = round((($likesCount + $commentsCount) / $followersCount) * 100, 2);
            }

            // Salvar local se existir
            $locationDbId = null;
            if ($locationId || $locationName) {
                $stmt = $db->prepare("
                    INSERT INTO locations (location_id, name, posts_count)
                    VALUES (?, ?, 1)
                    ON DUPLICATE KEY UPDATE posts_count = posts_count + 1
                ");
                $stmt->execute([$locationId ?? uniqid(), $locationName ?? 'Unknown']);
                $locationDbId = $db->lastInsertId();
            }

            // Inserir post
            $stmt = $db->prepare("
                INSERT INTO posts (profile_id, post_id, shortcode, post_type, caption,
                    likes_count, comments_count, video_view_count, engagement_rate, 
                    image_url, post_url, posted_at, is_video, video_duration, 
                    location_name, location_id, tagged_users, music_info, 
                    carousel_count, accessiblity_caption)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    likes_count = VALUES(likes_count),
                    comments_count = VALUES(comments_count),
                    video_view_count = VALUES(video_view_count),
                    engagement_rate = VALUES(engagement_rate),
                    caption = VALUES(caption),
                    post_type = VALUES(post_type),
                    image_url = VALUES(image_url),
                    post_url = VALUES(post_url),
                    posted_at = VALUES(posted_at),
                    is_video = VALUES(is_video),
                    video_duration = VALUES(video_duration),
                    location_name = VALUES(location_name),
                    tagged_users = VALUES(tagged_users)
            ");
            $stmt->execute([
                $profileId, $postId, $shortcode, $postType, $caption,
                $likesCount, $commentsCount, $videoViewCount, $engagementRate,
                $imageUrl, $postUrl, $postedAt, $isVideo, $videoDuration,
                $locationName, $locationDbId, $taggedUsers, $musicInfo,
                $carouselCount, $accessibilityCaption
            ]);
            
            $newPostId = $db->lastInsertId();
            $postsImported++;

            // ========================================
            // SALVAR USUÁRIOS MARCADOS
            // ========================================
            
            if (!empty($post['taggedUsers']) && is_array($post['taggedUsers'])) {
                foreach ($post['taggedUsers'] as $tagged) {
                    $stmt = $db->prepare("
                        INSERT INTO tagged_users (post_id, username, full_name, position_x, position_y)
                        VALUES (?, ?, ?, ?, ?)
                        ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)
                    ");
                    $stmt->execute([
                        $newPostId,
                        $tagged['username'] ?? '',
                        $tagged['fullName'] ?? '',
                        $tagged['x'] ?? null,
                        $tagged['y'] ?? null
                    ]);
                }
            }

            // ========================================
            // EXTRAIR HASHTAGS DA LEGENDA
            // ========================================
            
            preg_match_all('/#(\w+)/u', $caption, $matches);
            if (!empty($matches[1])) {
                foreach ($matches[1] as $hashtag) {
                    $hashtag = strtolower($hashtag);
                    $stmt = $db->prepare("
                        INSERT INTO hashtags (profile_id, hashtag, usage_count, last_used_at)
                        VALUES (?, ?, 1, ?)
                        ON DUPLICATE KEY UPDATE
                            usage_count = usage_count + 1,
                            last_used_at = GREATEST(COALESCE(last_used_at, '2000-01-01'), VALUES(last_used_at))
                    ");
                    $stmt->execute([$profileId, $hashtag, $postedAt]);
                }
            }

            // ========================================
            // SALVAR COMENTÁRIOS (se extraídos)
            // ========================================
            
            if (!empty($post['comments']) && is_array($post['comments'])) {
                foreach ($post['comments'] as $comment) {
                    $commentId = $comment['id'] ?? uniqid();
                    $commentUsername = $comment['username'] ?? $comment['owner']['username'] ?? '';
                    $commentText = $comment['text'] ?? $comment['content'] ?? '';
                    $commentLikes = $comment['likesCount'] ?? 0;
                    $commentTime = $comment['timestamp'] ?? $comment['createdAt'] ?? null;
                    $commentVerified = $comment['ownerIsVerified'] ?? 0;
                    
                    if ($commentTime && is_numeric($commentTime)) {
                        $commentTime = date('Y-m-d H:i:s', $commentTime);
                    }
                    
                    $stmt = $db->prepare("
                        INSERT INTO comments (post_id, profile_id, comment_id, username, 
                            comment_text, likes_count, created_at, is_verified)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        ON DUPLICATE KEY UPDATE
                            comment_text = VALUES(comment_text),
                            likes_count = VALUES(likes_count)
                    ");
                    $stmt->execute([
                        $newPostId, $profileId, $commentId, $commentUsername,
                        $commentText, $commentLikes, $commentTime, $commentVerified ? 1 : 0
                    ]);
                }
            }
        }
    }

    // ========================================
    // SALVAR SEGUIDORES (se extraídos)
    // ========================================
    
    $followersImported = 0;
    if (!empty($followersData) && $extractFollowers) {
        foreach ($followersData as $follower) {
            $stmt = $db->prepare("
                INSERT INTO followers_snapshot (profile_id, username, full_name, 
                    profile_pic_url, is_verified, is_private, followers_count, 
                    following_count, posts_count, biography, external_url)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    full_name = VALUES(full_name),
                    followers_count = VALUES(followers_count)
            ");
            $stmt->execute([
                $profileId,
                $follower['username'] ?? '',
                $follower['fullName'] ?? '',
                $follower['profilePicUrl'] ?? '',
                $follower['isVerified'] ? 1 : 0,
                $follower['isPrivate'] ? 1 : 0,
                $follower['followersCount'] ?? null,
                $follower['followingCount'] ?? null,
                $follower['postsCount'] ?? null,
                $follower['biography'] ?? '',
                $follower['externalUrl'] ?? ''
            ]);
            $followersImported++;
        }
    }

    // ========================================
    // LOG DA API
    // ========================================
    
    $stmt = $db->prepare("
        INSERT INTO api_logs (profile_id, api_response, status) VALUES (?, ?, 'success')
    ");
    $api_response_log = substr(json_encode([
        'profile' => $profileData['username'] ?? $username,
        'followers' => $followersCount,
        'posts_imported' => $postsImported,
        'comments_imported' => count($commentsData),
        'followers_imported' => $followersImported
    ]), 0, 60000); 
    $stmt->execute([$profileId, $api_response_log]);

    // ========================================
    // RESPOSTA
    // ========================================
    
    echo json_encode([
        "success" => true,
        "message" => "Dados do Instagram importados com sucesso",
        "profile_id" => (int)$profileId,
        "data" => [
            "username" => $username,
            "full_name" => $fullName,
            "followers" => $followersCount,
            "following" => $followingCount,
            "posts" => $postsCount,
            "posts_imported" => $postsImported,
            "comments_imported" => count($commentsData),
            "followers_imported" => $followersImported,
            "category" => $category,
            "is_business" => !empty($businessEmail) || !empty($businessPhone),
            "extraction_details" => [
                "posts" => $postsImported,
                "comments" => count($commentsData),
                "followers" => $followersImported,
                "hashtags" => "Extraidas da legenda",
                "locations" => "Salvas quando disponiveis",
                "tagged_users" => "Salvos quando disponiveis"
            ]
        ]
    ]);

} catch (Exception $e) {
    if ($profileId) {
        try {
            $stmt = $db->prepare("
                INSERT INTO api_logs (profile_id, status, error_message) VALUES (?, 'error', ?)
            ");
            $error_message_log = substr($e->getMessage(), 0, 5000); 
            $stmt->execute([$profileId, $error_message_log]);
        } catch (Exception $logError) {}
    }
    
    http_response_code(500);
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>