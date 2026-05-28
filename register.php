<?php
header("Access-Control-Allow-Origin: http://localhost:5173"); // Để localhost:5173 gọi vào
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

$data = json_decode(file_get_contents("php://input"));

// 💡 Cập nhật logic: Kiểm tra thêm trường email
if(!empty($data->fullname) && !empty($data->username) && !empty($data->email) && !empty($data->password)){
    
    // Kiểm tra trùng username HOẶC email
    $check = $db->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
    $check->execute([$data->username, $data->email]);
    
    if($check->rowCount() > 0) {
        echo json_encode(["status" => "error", "message" => "Username hoặc Email này đã có người dùng rồi!"]);
    } else {
        // 💡 Cập nhật SQL: Thêm email vào lệnh INSERT
        $query = "INSERT INTO users (full_name, username, email, password, role) VALUES (?, ?, ?, ?, 'student')";
        $stmt = $db->prepare($query);
        
        // Hash mật khẩu cho bảo mật - đây là cách chuyên nghiệp!
        $hashedPassword = password_hash($data->password, PASSWORD_DEFAULT);
        
        if($stmt->execute([$data->fullname, $data->username, $data->email, $hashedPassword])){
            echo json_encode(["status" => "success", "message" => "Đăng ký thành công! Siuuu!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Lỗi hệ thống khi lưu dữ liệu."]);
        }
    }
} else {
    echo json_encode(["status" => "error", "message" => "Việt ơi, đừng để trống ô nào nhé (đặc biệt là Email)!"]);
}
?>