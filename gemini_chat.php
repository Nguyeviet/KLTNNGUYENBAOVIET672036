<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Xử lý preflight request cho CORS mượt mà
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Đọc dữ liệu JSON từ frontend truyền lên
$data = json_decode(file_get_contents("php://input"), true);
$userPrompt = trim($data['prompt'] ?? '');
$userImageBase64 = trim($data['image'] ?? ''); // 💡 HỨNG THÊM CHUỖI ẢNH BASE64 TỪ FRONT-END

// Nếu cả chữ và ảnh đều trống thì dừng hệ thống
if ($userPrompt === '' && $userImageBase64 === '') {
    echo json_encode([
        "success" => false,
        "error" => "Chưa nhập câu hỏi hoặc chưa tải ảnh lên Quyền ơi!"
    ]);
    exit;
}

/*
|--------------------------------------------------------------------------
| TÍCH HỢP CƠ SỞ DỮ LIỆU ĐỐI TƯỢNG (RAG MECHANISM)
|--------------------------------------------------------------------------
*/
require_once '../config/db.php'; 

$contextText = "";
$fallbackReply = ""; 

try {
    $database = new Database();         
    $conn = $database->getConnection(); 

    if ($conn && $userPrompt !== '') {
        // Tìm kiếm các khóa học liên quan mật thiết đến câu hỏi của học viên
        $searchStmt = $conn->prepare("SELECT title, description FROM courses WHERE title LIKE :keyword OR description LIKE :keyword LIMIT 3");
        $keyword = "%" . $userPrompt . "%";
        $searchStmt->bindParam(':keyword', $keyword);
        $searchStmt->execute();
        $coursesFound = $searchStmt->fetchAll(PDO::FETCH_ASSOC);

        if (!empty($coursesFound)) {
            $contextText = "Dưới đây là thông tin thực tế về các khóa học hiện có trên hệ thống Smart Learning:\n";
            foreach ($coursesFound as $course) {
                $contextText .= "- Khóa học: " . $course['title'] . ". Mô tả: " . $course['description'] . "\n";
            }
            // Tạo câu trả lời dự phòng bằng thuật toán RAG nội bộ phòng khi API hết Quota
            $fallbackReply = "✨ [Chế độ RAG Nội bộ] Hệ thống tìm thấy thông tin khóa học liên quan đến từ khóa của bạn:\n\n";
            foreach ($coursesFound as $course) {
                $fallbackReply .= "📘 *Khóa học:* " . $course['title'] . "\n📝 *Mô tả:* " . $course['description'] . "\n\n";
            }
            $fallbackReply .= "Hiện tại cổng AI quốc tế đang bận, bạn có thể tham khảo thông tin khóa học trên nhé!";
        }
    }
} catch (Exception $e) {
    $contextText = "";
}

// Thiết lập cấu trúc Prompt hệ thống thông minh
$augmentedPrompt = "Bạn là Trợ giảng AI trực tuyến của website học trực tuyến Smart Learning.\n"
                 . "Nhiệm vụ của bạn là giải thích, phân tích và giải chi tiết các bài tập, câu hỏi trong hình ảnh người dùng gửi lên (nếu có) hoặc câu hỏi bằng chữ một cách ngắn gọn, rõ ràng, lịch sự.\n";

if (!empty($contextText)) {
    $augmentedPrompt .= "Hãy ưu tiên sử dụng thông tin ngữ cảnh thực tế từ cơ sở dữ liệu sau để trả lời nếu có liên quan:\n" . $contextText . "\n";
}

$augmentedPrompt .= "Yêu cầu của học viên: " . (!empty($userPrompt) ? $userPrompt : "Hãy phân tích hình ảnh này và giải chi tiết đề bài bên trong giúp mình.");

/*
|--------------------------------------------------------------------------
| CẤU HÌNH API KEY & CHUẨN ĐOÁN ENDPOINT ĐA PHƯƠNG THỨC
|--------------------------------------------------------------------------
*/
$apiKey = "AIzaSyAH63zGd8k6sZ5fmOT6U-mgnpz3cV7C64s"; 
$model = "gemini-2.5-flash"; // Giữ nguyên dòng model 2.5 Flash mạnh mẽ của Quyền
$url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

/*
|--------------------------------------------------------------------------
| PAYLOAD GỬI ĐẾN GEMINI (MULTIMODAL PAYLOAD)
|--------------------------------------------------------------------------
*/
$parts = [];

// 1. Nạp phần chữ (Prompt tăng cường dữ liệu) vào cấu trúc
$parts[] = [
    "text" => $augmentedPrompt
];

// 2. 💡 NẾU CÓ CHUỖI ẢNH TỪ FRONT-END -> ĐẨY THÊM KHỐI INLINE_DATA VÀO MẢNG PARTS
if ($userImageBase64 !== '') {
    $parts[] = [
        "inline_data" => [
            "mime_type" => "image/jpeg", // Chấp nhận JPEG, PNG truyền từ Base64 frontend
            "data" => $userImageBase64
        ]
    ];
}

// Đóng gói mảng contents hoàn chỉnh theo quy chuẩn đa phương thức
$payload = [
    "contents" => [
        [
            "parts" => $parts
        ]
    ]
];

/*
|--------------------------------------------------------------------------
| HÀM GỌI API VỚI RETRY VÀ FALLBACK DỰ PHÒNG THÔNG MINH
|--------------------------------------------------------------------------
*/
function callGeminiWithRetry($url, $payload, $maxRetries = 3, $fallbackReply = "")
{
    $attempt = 0;
    $waitSeconds = 2;

    while ($attempt < $maxRetries) {
        $ch = curl_init($url);

        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json'
            ],
            CURLOPT_TIMEOUT => 60
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);

        curl_close($ch);

        // Xử lý lỗi kết nối mạng mạng hoặc cURL sập
        if (!empty($curlError)) {
            return [
                "success" => false,
                "error" => "Lỗi mạng cURL: " . $curlError
            ];
        }

        // Gọi thành công trả kết quả về rực rỡ
        if ($httpCode === 200) {
            return [
                "success" => true,
                "data" => json_decode($response, true)
            ];
        }

        // Khi quota hoặc rate limit bị chạm mốc (429) -> Thực hiện lặp lại hoặc xả dự phòng RAG
        if ($httpCode === 429) {
            if ($attempt < $maxRetries - 1) {
                sleep($waitSeconds);
                $waitSeconds *= 2; // Tăng dần thời gian chờ (Exponential Backoff)
                $attempt++;
                continue;
            }

            // Nếu cạn kiệt Quota hoàn toàn nhưng có RAG dự phòng -> Bung ra luôn để bảo vệ giao diện
            if (!empty($fallbackReply)) {
                return [
                    "success" => true,
                    "data" => [
                        "candidates" => [
                            [
                                "content" => [
                                    "parts" => [
                                        ["text" => $fallbackReply]
                                    ]
                                ]
                            ]
                        ]
                    ]
                ];
            }

            return [
                "success" => false,
                "error" => "Gemini API đã vượt quá giới hạn cuộc gọi trong ngày. Vui lòng thử lại sau vài giây!"
            ];
        }

        // Xử lý lỗi định danh hệ thống khác từ Google (Ví dụ: 404, 400...)
        $decoded = json_decode($response, true);
        $apiError = $decoded['error']['message'] ?? 'Không xác định';

        return [
            "success" => false,
            "error" => "Google API Error ({$httpCode}): " . $apiError
        ];
    }

    return [
        "success" => false,
        "error" => "Không thể kết nối kết nối ổn định đến máy chủ AI."
    ];
}

/*
|--------------------------------------------------------------------------
| THỰC THI GỌI API VÀ TRẢ DỮ LIỆU
|--------------------------------------------------------------------------
*/
$result = callGeminiWithRetry($url, $payload, 3, $fallbackReply);

if (!$result['success']) {
    echo json_encode([
        "success" => false,
        "error" => $result['error']
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Trả JSON gốc sạch sẽ đồng bộ cấu trúc để React-Markdown bóc tách render ra màn hình
echo json_encode($result['data'], JSON_UNESCAPED_UNICODE);
?>