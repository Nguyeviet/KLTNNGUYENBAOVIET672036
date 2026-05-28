<?php
// 1. Headers cho phép React gọi API
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// 2. Kết nối DB
include_once '../config/db.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    // 💡 Nhận tham số từ React gửi sang để phân luồng dữ liệu
    $user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : null;
    $role = $_GET['role'] ?? 'student';

    // 3. Xây dựng câu lệnh SQL phân quyền dứt điểm + ĐẾM SỐ HỌC VIÊN THỰC TẾ
    if ($role === 'admin') {
        // Admin: Lấy toàn bộ khóa học hệ thống kèm số học viên đã duyệt
        $query = "SELECT c.id, c.title, c.description, c.thumbnail, c.instructor, c.price,
                         COUNT(CASE WHEN e.status IN ('approved', 'active') THEN e.id END) as member_count
                  FROM courses c
                  LEFT JOIN enrollments e ON c.id = e.course_id
                  GROUP BY c.id
                  ORDER BY c.id DESC";
        $stmt = $db->prepare($query);
        $stmt->execute();
    } else if ($role === 'teacher') {
        // Giảng viên: Bắt buộc phải có user_id và chỉ lấy khóa mình dạy + đếm học viên khóa đó
        if (!$user_id) {
            echo json_encode(["status" => "error", "message" => "Thiếu ID Giảng viên"]);
            exit;
        }
        $query = "SELECT c.id, c.title, c.description, c.thumbnail, c.instructor, c.price,
                         COUNT(CASE WHEN e.status IN ('approved', 'active') THEN e.id END) as member_count
                  FROM courses c
                  LEFT JOIN enrollments e ON c.id = e.course_id
                  WHERE c.teacher_id = ?
                  GROUP BY c.id
                  ORDER BY c.id DESC";
        $stmt = $db->prepare($query);
        $stmt->execute([$user_id]);
    } else {
        // Học viên hoặc khách vãng lai xem trang chủ công khai: Lấy hết và đếm học viên realtime
        $query = "SELECT c.id, c.title, c.description, c.thumbnail, c.instructor, c.price,
                         COUNT(CASE WHEN e.status IN ('approved', 'active') THEN e.id END) as member_count
                  FROM courses c
                  LEFT JOIN enrollments e ON c.id = e.course_id
                  GROUP BY c.id
                  ORDER BY c.id DESC";
        $stmt = $db->prepare($query);
        $stmt->execute();
    }

    // 4. Trả dữ liệu mảng trực tiếp cho React dùng lệnh .map() hoặc .filter() không bị lỗi
    $courses = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($courses ? $courses : []);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["message" => "Lỗi: " . $e->getMessage()]);
}
?>