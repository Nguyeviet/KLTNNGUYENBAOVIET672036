<?php
// 1. Cấu hình Header để giao tiếp mượt mà với React
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// 2. Xử lý yêu cầu OPTIONS của trình duyệt (Pre-flight request)
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 3. Kết nối Database
include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

if ($db == null) {
    echo json_encode(["status" => "error", "message" => "Lỗi kết nối CSDL!"]);
    exit();
}

// 4. Lấy dữ liệu JSON từ React
$data = json_decode(file_get_contents("php://input"));

if(!empty($data->username) && !empty($data->password)) {
    // 5. Truy vấn người dùng
    $query = "SELECT * FROM users WHERE username = :user LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(":user", $data->username);
    $stmt->execute();

    if($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // 6. 💡 BƯỚC QUAN TRỌNG: Dùng password_verify()
        if(password_verify($data->password, $row['password'])) {
            
            // 🛡️ VÁ LỖ HỔNG TẠI ĐÂY: Nếu tài khoản bị banned thì chặn cứng lập tức!
            if (isset($row['status']) && ($row['status'] === 'banned' || $row['status'] === '0' || $row['status'] === 0)) {
                echo json_encode([
                    "status" => "error", 
                    "message" => "Tài khoản của bạn đã bị khóa do vi phạm chính sách của Smart Learning!"
                ]);
                exit();
            }

            // Đăng nhập thành công (Tài khoản sạch, trạng thái active)
            echo json_encode([
                "status" => "success",
                "user" => [
                    "id" => $row['id'],
                    "username" => $row['username'],
                    "full_name" => $row['full_name'],
                    "email" => $row['email'], 
                    "role" => $row['role']
                ]
            ]);
        } else {
            // Mật khẩu sai
            echo json_encode(["status" => "error", "message" => "Mật khẩu chưa đúng bạn ơi!"]);
        }
    } else {
        // Tài khoản không tồn tại
        echo json_encode(["status" => "error", "message" => "Tài khoản không tồn tại."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Vui lòng nhập đủ thông tin!"]);
}
?>