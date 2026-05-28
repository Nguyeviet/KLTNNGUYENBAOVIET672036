<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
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
    echo json_encode(["status" => "error", "message" => "Lỗi kết nối CSDL!"]);
    exit();
}

// Lấy dữ liệu từ React gửi lên
$data = json_decode(file_get_contents("php://input"));

// Bắt buộc phải có ID khóa học thì mới UPDATE được
if(!empty($data->id) && !empty($data->title)){
    
    // Xử lý dữ liệu
    $desc = isset($data->description) ? $data->description : "";
    $thumb = isset($data->image_url) ? $data->image_url : "";
    
    // 💡 ĐÃ THÊM: Hứng giá tiền từ React
    $price = isset($data->price) && is_numeric($data->price) ? (int)$data->price : 0; 
    
    // 💡 ĐÃ THÊM: Cập nhật cột price trong lệnh UPDATE
    $query = "UPDATE courses 
              SET title = :title, 
                  description = :description, 
                  thumbnail = :thumbnail, 
                  price = :price 
              WHERE id = :id";
    
    $stmt = $db->prepare($query);
    
    // Bind các giá trị
    $stmt->bindParam(":title", $data->title);
    $stmt->bindParam(":description", $desc);
    $stmt->bindParam(":thumbnail", $thumb); 
    $stmt->bindParam(":price", $price); 
    $stmt->bindParam(":id", $data->id);
    
    if($stmt->execute()){
        echo json_encode(["status" => "success", "message" => "Siuuu! Đã cập nhật khóa học thành công!"]);
    } else {
        $error = $stmt->errorInfo();
        echo json_encode(["status" => "error", "message" => "Lỗi SQL: " . $error[2]]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Thiếu ID hoặc tiêu đề khóa học!"]);
}
?>