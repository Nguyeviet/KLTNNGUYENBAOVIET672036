<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit();
}

include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// Nhận dữ liệu từ React
$data = json_decode(file_get_contents("php://input"));

if(!empty($data->id)) {
    // Việt kiểm tra xem tên bảng trong MySQL có đúng là 'lessons' không nhé
    $query = "DELETE FROM lessons WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(":id", $data->id);

    if($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Xóa xong rồi Việt nhé!"]);
    } else {
        // Nếu lỗi, in hẳn lỗi ra để mình soi
        $error = $stmt->errorInfo();
        echo json_encode(["status" => "error", "message" => $error[2]]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Không nhận được ID"]);
}
?>