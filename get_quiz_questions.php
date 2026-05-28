<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// Lấy quiz_id từ React gửi sang
$quiz_id = isset($_GET['quiz_id']) ? $_GET['quiz_id'] : die();

// Câu query "vạn năng" lấy Quiz và tất cả Questions của nó
$query = "SELECT qz.title as quiz_title, qz.time_limit, qs.* FROM quizzes qz
          LEFT JOIN questions qs ON qz.id = qs.quiz_id
          WHERE qz.id = ?";

$stmt = $db->prepare($query);
$stmt->execute([$quiz_id]);
$data = $stmt->fetchAll(PDO::FETCH_ASSOC);

if ($data) {
    echo json_encode([
        "status" => "success",
        "quiz_info" => [
            "title" => $data[0]['quiz_title'],
            "time_limit" => $data[0]['time_limit']
        ],
        "questions" => $data // Danh sách câu hỏi
    ]);
} else {
    echo json_encode(["status" => "error", "message" => "Không tìm thấy đề thi Việt ơi!"]);
}
?>