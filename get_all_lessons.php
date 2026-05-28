<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

$cid = $_GET['course_id'] ?? null;
$uid = $_GET['user_id'] ?? null;
$role = $_GET['role'] ?? 'student';

try {
    // 1. NẾU LÀ ADMIN: Lấy tất cả bài giảng
    if ($role === 'admin') {
        $stmt = $db->prepare("SELECT l.*, c.title as course_name FROM lessons l LEFT JOIN courses c ON l.course_id = c.id ORDER BY l.id DESC");
        $stmt->execute();
        echo json_encode(["status" => "success", "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        exit;
    }

    // 2. NẾU LÀ TEACHER: Chỉ lấy bài giảng của khóa học mình dạy
    if ($role === 'teacher') {
        if (!$uid) throw new Exception("Thiếu user_id giảng viên!");
        $stmt = $db->prepare("SELECT l.*, c.title as course_name FROM lessons l JOIN courses c ON l.course_id = c.id WHERE c.teacher_id = ? ORDER BY l.id DESC");
        $stmt->execute([$uid]);
        echo json_encode(["status" => "success", "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        exit;
    }

    // 3. NẾU LÀ STUDENT: Kiểm tra quyền enrollments
    if (!$cid || !$uid) {
        echo json_encode(["status" => "error", "message" => "Thiếu tham số truy cập!"]);
        exit;
    }

    $stmt = $db->prepare("SELECT status FROM enrollments WHERE student_id = ? AND course_id = ? AND status IN ('approved', 'active') LIMIT 1");
    $stmt->execute([$uid, $cid]);
    
    if (!$stmt->fetch()) {
        echo json_encode(["status" => "error", "message" => "Bạn chưa được duyệt vào lớp học"]);
        exit;
    }

    // Lấy bài giảng cho sinh viên
    $lessonStmt = $db->prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY id ASC");
    $lessonStmt->execute([$cid]);
    echo json_encode(["status" => "success", "data" => $lessonStmt->fetchAll(PDO::FETCH_ASSOC)]);

} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>