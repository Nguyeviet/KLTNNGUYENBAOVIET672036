<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Xử lý preflight request từ trình duyệt
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/db.php'; // Nhúng class Database

// Tiếp nhận từ khóa tìm kiếm từ Query Parameter (?keyword=...)
$keyword = trim($_GET['keyword'] ?? '');

if ($keyword === '') {
    echo json_encode([
        "success" => false,
        "error" => "Vui lòng nhập từ khóa để tìm kiếm."
    ]);
    exit;
}

try {
    $database = new Database();
    $conn = $database->getConnection();

    if (!$conn) {
        echo json_encode(["success" => false, "error" => "Không thể kết nối cơ sở dữ liệu."]);
        exit;
    }

    // Cấu hình chuỗi tìm kiếm tìm kiếm gần đúng %keyword%
    $searchPattern = "%" . $keyword . "%";

    // 1. TRUY VẤN BẢNG KHÓA HỌC (courses)
    $courseQuery = "SELECT id, title, description, thumbnail, price FROM courses WHERE title LIKE :keyword OR description LIKE :keyword";
    $courseStmt = $conn->prepare($courseQuery);
    $courseStmt->bindParam(':keyword', $searchPattern);
    $courseStmt->execute();
    $courses = $courseStmt->fetchAll(PDO::FETCH_ASSOC);

    // 2. TRUY VẤN BẢNG BÀI GIẢNG (lessons)
    $lessonQuery = "SELECT id, course_id, title, description, video_url FROM lessons WHERE title LIKE :keyword OR description LIKE :keyword";
    $lessonStmt = $conn->prepare($lessonQuery);
    $lessonStmt->bindParam(':keyword', $searchPattern);
    $lessonStmt->execute();
    $lessons = $lessonStmt->fetchAll(PDO::FETCH_ASSOC);

    // 3. TỔNG HỢP VÀ TRẢ VỀ DỮ LIỆU ĐỒNG BỘ ĐA NĂNG
    echo json_encode([
        "success" => true,
        "data" => [
            "courses" => $courses,
            "lessons" => $lessons
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "error" => "Lỗi hệ thống khi tìm kiếm: " . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>