<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

if ($db == null) {
    echo json_encode(["status" => "error", "message" => "Không thể kết nối CSDL!"]);
    exit();
}

// Lấy dữ liệu JSON từ React gửi sang
$data = json_decode(file_get_contents("php://input"));

if (!isset($data->user_id) || !isset($data->current_status)) {
    echo json_encode(["status" => "error", "message" => "Thiếu thông tin xử lý!"]);
    exit();
}

$user_id = intval($data->user_id);
$current_status = $data->current_status;

// 💡 Tính toán trạng thái mới: Nếu đang active thì chuyển thành banned, và ngược lại
$new_status = ($current_status === 'active' || $current_status === '1') ? 'banned' : 'active';

try {
    $query = "UPDATE users SET status = :new_status WHERE id = :uid";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':new_status', $new_status);
    $stmt->bindParam(':uid', $user_id);

    if ($stmt->execute()) {
        echo json_encode([
            "status" => "success",
            "message" => "Cập nhật trạng thái thành công!",
            "new_status" => $new_status
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => "Không thể cập nhật Database!"]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Lỗi SQL: " . $e->getMessage()]);
}
?>