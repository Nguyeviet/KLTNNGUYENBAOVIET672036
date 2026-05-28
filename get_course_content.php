<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// 1. Nhận ID khóa học và ID người dùng từ React gửi lên
$course_id = isset($_GET['id']) ? $_GET['id'] : die();
$user_id = isset($_GET['user_id']) ? $_GET['user_id'] : null;

// 2. KIỂM TRA QUYỀN TRUY CẬP (Đã thanh toán và được duyệt chưa?)
$is_active = false;
if ($user_id) {
    $check_query = "SELECT status FROM enrollments WHERE student_id = ? AND course_id = ?";
    $check_stmt = $db->prepare($check_query);
    $check_stmt->execute([$user_id, $course_id]);
    $enrollment = $check_stmt->fetch(PDO::FETCH_ASSOC);

    if ($enrollment && $enrollment['status'] === 'active') {
        $is_active = true;
    }
}

// 3. Lấy thông tin khóa học
$query_course = "SELECT * FROM courses WHERE id = ?";
$stmt_course = $db->prepare($query_course);
$stmt_course->execute([$course_id]);
$course = $stmt_course->fetch(PDO::FETCH_ASSOC);

// 4. Lấy danh sách bài giảng
$query_lessons = "SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index ASC";
$stmt_lessons = $db->prepare($query_lessons);
$stmt_lessons->execute([$course_id]);
$lessons = $stmt_lessons->fetchAll(PDO::FETCH_ASSOC);

// 5. LOGIC BẢO MẬT: Nếu chưa được duyệt, xóa Video URL để tránh xem lén
if (!$is_active) {
    foreach ($lessons as &$lesson) {
        $lesson['video_url'] = null; // Ẩn link video
        $lesson['is_locked'] = true; // Đánh dấu để Frontend hiện icon khóa
    }
} else {
    foreach ($lessons as &$lesson) {
        $lesson['is_locked'] = false; // Mở khóa
    }
}

// 6. Trả về kết quả đầy đủ
echo json_encode([
    "status" => "success",
    "is_active" => $is_active,
    "course" => $course,
    "lessons" => $lessons
]);
?>