<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php'; // Đảm bảo đường dẫn này đúng tới file kết nối của Quyền

$database = new Database();
$db = $database->getConnection();

// 1. Việt lấy 'id' cho khớp với React gửi lên nhé
$id = isset($_GET['id']) ? $_GET['id'] : die();

// 2. Câu query lấy thông tin KHÓA HỌC (Title và Price) từ bảng courses
$query = "SELECT id, title, price FROM courses WHERE id = ?";
$stmt = $db->prepare($query);
$stmt->execute([$id]);

$course = $stmt->fetch(PDO::FETCH_ASSOC);

// 3. Trả về JSON để React "húp" trọn thông tin hiện QR
if($course) {
    echo json_encode($course);
} else {
    http_response_code(404);
    echo json_encode(["message" => "Không tìm thấy khóa học này Quyền ơi!"]);
}
?>