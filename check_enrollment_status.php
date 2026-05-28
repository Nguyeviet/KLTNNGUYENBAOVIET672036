<?php
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

$student_id = isset($_GET['student_id']) ? $_GET['student_id'] : null;
$course_id = isset($_GET['course_id']) ? $_GET['course_id'] : null;

if ($student_id && $course_id) {
    // Truy vấn lấy trạng thái
    $query = "SELECT status FROM enrollments WHERE student_id = :s_id AND course_id = :c_id LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':s_id', $student_id);
    $stmt->bindParam(':c_id', $course_id);
    $stmt->execute();

    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        // 💡 LOGIC XỬ LÝ: '0' trong DB tương đương với đã duyệt (active)
        $dbStatus = strtolower(trim($row['status']));
        
        if ($dbStatus === '0' || $dbStatus === 'active' || $dbStatus === 'approved') {
            echo json_encode(["status" => "active"]);
        } else {
            echo json_encode(["status" => "pending"]);
        }
    } else {
        // Không tìm thấy bản ghi đăng ký
        echo json_encode(["status" => "none"]);
    }
} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Thiếu thông tin student_id hoặc course_id"]);
}
?>