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

// 1. Lấy thông tin từ React gửi sang
$user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : null;
$role = $_GET['role'] ?? 'student';

try {
    // --- 📊 LOGIC CHO KHÓA HỌC ---
    if ($role === 'admin') {
        $q_courses = "SELECT COUNT(*) as total FROM courses";
        $stmt_c = $db->prepare($q_courses);
    } else {
        $q_courses = "SELECT COUNT(*) as total FROM courses WHERE teacher_id = :tid";
        $stmt_c = $db->prepare($q_courses);
        $stmt_c->bindParam(":tid", $user_id);
    }
    $stmt_c->execute();
    $row_c = $stmt_c->fetch(PDO::FETCH_ASSOC);
    $total_courses = isset($row_c['total']) ? intval($row_c['total']) : 0;

    // --- 👥 LOGIC CHO HỌC VIÊN (CHỐNG TRÙNG LẶP SỬ DỤNG DISTINCT) ---
    if ($role === 'admin') {
        $q_students = "SELECT COUNT(DISTINCT student_id) as total FROM enrollments WHERE status IN ('approved', 'active')";
        $stmt_s = $db->prepare($q_students);
    } else {
        $q_students = "SELECT COUNT(DISTINCT e.student_id) as total 
                       FROM enrollments e 
                       JOIN courses c ON e.course_id = c.id 
                       WHERE c.teacher_id = :tid AND e.status IN ('approved', 'active')";
        $stmt_s = $db->prepare($q_students);
        $stmt_s->bindParam(":tid", $user_id);
    }
    $stmt_s->execute();
    $row_s = $stmt_s->fetch(PDO::FETCH_ASSOC);
    $total_students = isset($row_s['total']) ? intval($row_s['total']) : 0;

    // --- 💰 LOGIC TÍNH TỔNG DOANH THU CHUẨN ĐÉT (BẺ GÃY HÀM LẶP JOIN) ---
    if ($role === 'admin') {
        // Thuật toán tối ưu: Tính tổng dựa trên danh sách hóa đơn group đơn giản, loại bỏ nhân bản chéo
        $q_revenue = "SELECT SUM(price) as total_rev FROM (
                        SELECT e.id, c.price 
                        FROM enrollments e 
                        JOIN courses c ON e.course_id = c.id 
                        WHERE e.status IN ('approved', 'active')
                        GROUP BY e.id
                      ) as clean_enrollments";
        $stmt_r = $db->prepare($q_revenue);
    } else {
        // Giảng viên: Chỉ tính tổng tiền từ các hóa đơn thuộc khóa học của mình dạy
        $q_revenue = "SELECT SUM(price) as total_rev FROM (
                        SELECT e.id, c.price 
                        FROM enrollments e 
                        JOIN courses c ON e.course_id = c.id 
                        WHERE c.teacher_id = :tid AND e.status IN ('approved', 'active')
                        GROUP BY e.id
                      ) as clean_enrollments";
        $stmt_r = $db->prepare($q_revenue);
        $stmt_r->bindParam(":tid", $user_id);
    }
    $stmt_r->execute();
    $row_r = $stmt_r->fetch(PDO::FETCH_ASSOC);
    $total_revenue = isset($row_r['total_rev']) ? intval($row_r['total_rev']) : 0;

    // Trả về kết quả khớp hoàn toàn với destructuring của Dashboard.jsx
    echo json_encode([
        "status" => "success",
        "total_courses" => $total_courses,
        "total_students" => $total_students,
        "total_users" => $total_students,   
        "total_revenue" => $total_revenue   
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "Lỗi SQL: " . $e->getMessage()
    ]);
}
?>