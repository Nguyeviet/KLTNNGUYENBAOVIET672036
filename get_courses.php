<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

if ($db == null) {
    echo json_encode(["status" => "error", "message" => "Lỗi kết nối CSDL!"]);
    exit();
}

// 1. Lấy tham số từ React gửi qua URL
$user_id = isset($_GET['user_id']) ? $_GET['user_id'] : null;
$role = isset($_GET['role']) ? $_GET['role'] : 'student';

/** * SQL SIUUU:
 * - c.*: Lấy tất cả thông tin khóa học.
 * - member_count: Đếm số học viên đã được duyệt (active) trong mỗi khóa.
 */
$query = "SELECT c.*, 
          (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'active') as member_count 
          FROM courses c";

/**
 * 2. LOGIC PHÂN QUYỀN QUYẾT ĐỊNH:
 * - Nếu là 'admin': Không thêm điều kiện WHERE -> Lấy TOÀN BỘ khóa học.
 * - Nếu là 'teacher': Thêm WHERE để chỉ lấy khóa học của giảng viên đó.
 * - Nếu là 'student' hoặc role khác: Mặc định có thể lọc hoặc lấy tùy Việt (ở đây mình để mặc định).
 */
if ($role === 'teacher' && $user_id) {
    $query .= " WHERE c.teacher_id = :tid";
}

$query .= " ORDER BY c.id DESC";

$stmt = $db->prepare($query);

// 3. Bind ID giảng viên nếu đúng là role teacher
if ($role === 'teacher' && $user_id) {
    $stmt->bindParam(":tid", $user_id);
}

$stmt->execute();
$courses = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Trả về JSON cho Frontend lượm lúa
echo json_encode($courses);
?>