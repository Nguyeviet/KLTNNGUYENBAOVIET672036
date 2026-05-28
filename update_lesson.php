<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

include_once '../config/db.php';
$database = new Database();
$db = $database->getConnection();

$data = json_decode(file_get_contents("php://input"));

if(!empty($data->id) && !empty($data->title) && !empty($data->video_url)) {
    $query = "UPDATE lessons SET title = :title, video_url = :video_url WHERE id = :id";
    $stmt = $db->prepare($query);
    
    $stmt->bindParam(":title", $data->title);
    $stmt->bindParam(":video_url", $data->video_url);
    $stmt->bindParam(":id", $data->id);

    if($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Cập nhật bài giảng thành công!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi khi cập nhật"]);
    }
}
?>