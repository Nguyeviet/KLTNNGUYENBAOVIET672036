<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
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

// Lấy teacher_id truyền từ React lên qua URL (Ví dụ: get_stats.php?teacher_id=5)
$teacher_id = isset($_GET['teacher_id']) ? intval($_GET['teacher_id']) : 0;

try {
    if ($teacher_id > 0) {
        // 1. Đếm số khóa học của riêng giảng viên này
        $query_courses = "SELECT COUNT(*) FROM courses WHERE teacher_id = :teacher_id";
        $stmt1 = $db->prepare($query_courses);
        $stmt1->bindParam(":teacher_id", $teacher_id);
        $stmt1->execute();
        $count_courses = $stmt1->fetchColumn();

        // 2. Đếm số học viên tham gia các khóa học của giảng viên này
        $query_users = "SELECT COUNT(DISTINCT e.student_id) FROM enrollments e 
                        JOIN courses c ON e.course_id = c.id 
                        WHERE c.teacher_id = :teacher_id";
        $stmt2 = $db->prepare($query_users);
        $stmt2->bindParam(":teacher_id", $teacher_id);
        $stmt2->execute();
        $count_users = $stmt2->fetchColumn();
    } else {
        // Nếu không có teacher_id (hoặc tài khoản admin), đếm tổng cả hệ thống
        $count_courses = $db->query("SELECT COUNT(*) FROM courses")->fetchColumn();
        $count_users = $db->query("SELECT COUNT(*) FROM users WHERE role = 'hoc_vien' OR role = 'student'")->fetchColumn();
    }

    // Trả về dữ liệu dạng số nguyên chuẩn chỉ
    echo json_encode([
        "status" => "success",
        "total_courses" => (int)$count_courses,
        "total_users" => (int)$count_users
    ]);

} catch (PDOException $e) {
    // 🚀 THẦN CHÚ DEBUG: Nếu lệnh SQL bị lỗi (ví dụ thiếu cột teacher_id), nó sẽ in thẳng lỗi ở đây
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "Lỗi SQL rồi Quyền ơi: " . $e->getMessage()
    ]);
}
?>