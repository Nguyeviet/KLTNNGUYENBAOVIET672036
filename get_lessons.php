<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// ===== LẤY THAM SỐ =====
$course_id = $_GET['course_id'] ?? null;
$user_id   = $_GET['user_id'] ?? null;
$role      = $_GET['role'] ?? 'student';

if (!$course_id || !$user_id) {
    echo json_encode([
        "status" => "error",
        "message" => "Thiếu course_id hoặc user_id"
    ]);
    exit;
}

// ===== KIỂM TRA QUYỀN =====
$is_privileged = ($role === 'admin' || $role === 'teacher');

// ===== KIỂM TRA ĐĂNG KÝ =====
if (!$is_privileged) {

    $check_enroll = "
        SELECT *
        FROM enrollments
        WHERE student_id = :user_id
        AND course_id = :course_id
        AND status = 'approved'
        LIMIT 1
    ";

    $stmt_enroll = $db->prepare($check_enroll);

    $stmt_enroll->bindParam(":user_id", $user_id);
    $stmt_enroll->bindParam(":course_id", $course_id);

    $stmt_enroll->execute();

    $enrollment = $stmt_enroll->fetch(PDO::FETCH_ASSOC);

    if (!$enrollment) {

        echo json_encode([
            "status" => "not_enrolled",
            "message" => "Bạn chưa được duyệt vào lớp học!"
        ]);

        exit;
    }
}

// ===== LẤY DANH SÁCH BÀI HỌC =====
$query = "
SELECT 
    l.*,

    (
        SELECT MAX(score)
        FROM quiz_results qr
        WHERE qr.quiz_id = l.required_quiz_id
        AND qr.student_id = :user_id
    ) as student_score

FROM lessons l

WHERE l.course_id = :course_id

ORDER BY l.order_index ASC
";

$stmt = $db->prepare($query);

$stmt->bindParam(":user_id", $user_id);
$stmt->bindParam(":course_id", $course_id);

$stmt->execute();

$lessons = [];

while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {

    $is_locked = false;

    // ===== KHÓA BÀI HỌC =====
    if (
        !$is_privileged &&
        !empty($row['required_quiz_id'])
    ) {

        if (
            $row['student_score'] === null ||
            $row['student_score'] < 8
        ) {
            $is_locked = true;
        }
    }

    $lessons[] = [
        "id" => $row['id'],
        "title" => $row['title'],
        "video_url" => $is_locked
            ? "LOCKED_VIDEO"
            : $row['video_url'],
        "content" => $row['content'],
        "required_quiz_id" => $row['required_quiz_id'],
        "is_locked" => $is_locked,
        "student_score" => $row['student_score']
    ];
}

// ===== TRẢ DỮ LIỆU =====
echo json_encode([
    "status" => "success",
    "data" => $lessons
]);

?>