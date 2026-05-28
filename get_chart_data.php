<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/db.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    // 1. Nhận thông tin phân quyền từ React gửi sang
    $user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : null;
    $role = $_GET['role'] ?? 'student';

    // 2. Xây dựng câu lệnh SQL linh hoạt (Sửa trạng thái thành IN ('approved', 'active'))
    if ($role === 'admin') {
        // Admin: Thống kê doanh thu toàn hệ thống
        $query = "SELECT 
                    MONTH(e.enrolled_at) as month,
                    COUNT(DISTINCT e.student_id) as students,
                    SUM(c.price) as revenue
                  FROM enrollments e
                  JOIN courses c ON e.course_id = c.id
                  WHERE e.status IN ('approved', 'active') 
                    AND YEAR(e.enrolled_at) = YEAR(CURRENT_DATE())
                  GROUP BY MONTH(e.enrolled_at)";
        $stmt = $db->prepare($query);
    } else {
        // Giảng viên: Chỉ thống kê các khóa học thuộc quyền sở hữu của mình
        $query = "SELECT 
                    MONTH(e.enrolled_at) as month,
                    COUNT(DISTINCT e.student_id) as students,
                    SUM(c.price) as revenue
                  FROM enrollments e
                  JOIN courses c ON e.course_id = c.id
                  WHERE c.teacher_id = :tid 
                    AND e.status IN ('approved', 'active') 
                    AND YEAR(e.enrolled_at) = YEAR(CURRENT_DATE())
                  GROUP BY MONTH(e.enrolled_at)";
        $stmt = $db->prepare($query);
        $stmt->bindParam(":tid", $user_id);
    }

    $stmt->execute();
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Tạo sẵn khung dữ liệu 6 tháng đầu năm (Mặc định là 0)
    $chartData = [];
    for ($i = 1; $i <= 6; $i++) {
        $chartData[$i] = [
            "name" => "Tháng " . $i,
            "revenue" => 0,
            "students" => 0
        ];
    }

    // Đổ dữ liệu thật từ Database đè lên khung mặc định
    foreach ($results as $row) {
        $m = (int)$row['month'];
        if ($m >= 1 && $m <= 6) { // Chỉ lấy 6 tháng đầu năm theo UI hiển thị
            $chartData[$m]['revenue'] = (int)($row['revenue'] ?? 0);
            $chartData[$m]['students'] = (int)($row['students'] ?? 0);
        }
    }

    // Reset lại key của array để Recharts bên React đọc mượt mà
    echo json_encode(array_values($chartData));

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Lỗi SQL: " . $e->getMessage()]);
}
?>