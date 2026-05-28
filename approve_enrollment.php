<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

require_once '../config/db.php';
$database = new Database();
$conn = $database->getConnection();

$data = json_decode(file_get_contents("php://input"), true);
$enrollId = intval($data['enroll_id'] ?? 0);

if ($enrollId === 0) {
    echo json_encode(["status" => "error", "message" => "Thiếu mã đăng ký học viên."]); 
    exit;
}

try {
    // Chỉ thực hiện duy nhất lệnh UPDATE trạng thái sang approved thành công
    $query = "UPDATE enrollments SET status = 'approved' WHERE id = :id";
    $stmt = $conn->prepare($query);
    $stmt->bindParam(':id', $enrollId);
    
    if ($stmt && $stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Đã duyệt học viên vào lớp thành công!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Không thể cập nhật cơ sở dữ liệu."]);
    }
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => "Lỗi: " . $e->getMessage()]);
}
?>