<?php
// "Mở cửa" cho React truy cập
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// Xử lý trình duyệt gửi request OPTIONS (pre-flight)
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 3. Kết nối Database
include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

// Bẫy lỗi kết nối
if (!$db) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Lỗi kết nối CSDL"]);
    exit();
}

try {
    // 4. Thực thi truy vấn
    $query = "SELECT id, full_name, email, role, status FROM users";
    $stmt = $db->prepare($query);
    $stmt->execute();

    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // 5. Trả về dữ liệu JSON
    echo json_encode($users); 

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Lỗi truy vấn: " . $e->getMessage()]);
}
?>