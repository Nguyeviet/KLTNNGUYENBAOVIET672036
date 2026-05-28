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

// 1. Kiểm tra các trường bắt buộc
if(!empty($data->title) && !empty($data->instructor) && !empty($data->teacher_id)){
    
    // Xử lý dữ liệu để tránh lỗi nếu React gửi thiếu
    $desc = isset($data->description) ? $data->description : "";
    $thumb = isset($data->image_url) ? $data->image_url : ""; // React gửi image_url
    
    // 💡 ĐÃ THÊM: Hứng giá tiền từ React, nếu không có hoặc nhập bậy thì mặc định là 0
    $price = isset($data->price) && is_numeric($data->price) ? (int)$data->price : 0; 
    
    /**
     * 🚀 LƯU Ý QUAN TRỌNG: 
     * Tên cột trong Database là 'thumbnail' (theo ảnh image_e00d3c.jpg), 
     * nên lệnh SQL phải dùng đúng chữ 'thumbnail'.
     */
    // 💡 ĐÃ THÊM: Cột 'price' vào câu lệnh INSERT INTO
    $query = "INSERT INTO courses (title, instructor, description, thumbnail, teacher_id, price) 
              VALUES (:title, :instructor, :description, :thumbnail, :teacher_id, :price)";
    
    $stmt = $db->prepare($query);
    
    // Bind các giá trị (Lưu ý: :thumbnail sẽ nhận giá trị từ $thumb)
    $stmt->bindParam(":title", $data->title);
    $stmt->bindParam(":instructor", $data->instructor);
    $stmt->bindParam(":description", $desc);
    $stmt->bindParam(":thumbnail", $thumb); 
    $stmt->bindParam(":teacher_id", $data->teacher_id);
    
    // 💡 ĐÃ THÊM: Bind giá trị price vào câu lệnh SQL
    $stmt->bindParam(":price", $price); 
    
    if($stmt->execute()){
        echo json_encode([
            "status" => "success", 
            "message" => "Siuuu! Đã tạo khóa học thành công!",
            "course_id" => $db->lastInsertId()
        ]);
    } else {
        // Nếu lỗi, trả về thông báo lỗi chi tiết của SQL
        $error = $stmt->errorInfo();
        echo json_encode(["status" => "error", "message" => "Lỗi SQL: " . $error[2]]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Thiếu thông tin: title, instructor hoặc teacher_id!"]);
}
?>