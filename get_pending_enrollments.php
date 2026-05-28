<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    echo json_encode([]);
    exit;
}

try {
    // 💡 SỬA CHỮ u.name THÀNH u.full_name KHÍT VỚI DATABASE THỰC TẾ CỦA BẠN
    $query = "SELECT 
                e.id,                  -- Đảm bảo có e.id để React làm key và truyền vào hàm duyệt
                u.username, 
                u.full_name,           -- 🟢 Đã sửa từ u.name thành u.full_name
                c.title AS course_name, 
                e.enrolled_at
              FROM enrollments e
              JOIN users u ON e.student_id = u.id
              JOIN courses c ON e.course_id = c.id
              WHERE e.status = 'pending'
              ORDER BY e.enrolled_at DESC";

    $stmt = $db->prepare($query);
    $stmt->execute();
    
    $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($result, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        "status" => "error",
        "message" => "Lỗi truy vấn SQL: " . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
exit;
?>