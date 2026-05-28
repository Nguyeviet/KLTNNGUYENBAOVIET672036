<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

$quiz_id = isset($_GET['quiz_id']) ? $_GET['quiz_id'] : die();

// Lấy thông tin bài Quiz kèm theo danh sách câu hỏi
$query = "SELECT qz.title as quiz_title, qz.time_limit, qs.* FROM quizzes qz
          LEFT JOIN questions qs ON qz.id = qs.quiz_id
          WHERE qz.id = ?";

$stmt = $db->prepare($query);
$stmt->execute([$quiz_id]);
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);

if($results) {
    echo json_encode([
        "status" => "success",
        "quiz_info" => [
            "title" => $results[0]['quiz_title'],
            "time_limit" => $results[0]['time_limit']
        ],
        "questions" => $results
    ]);
} else {
    echo json_encode(["status" => "error", "message" => "Không có câu hỏi nào!"]);
}
?>