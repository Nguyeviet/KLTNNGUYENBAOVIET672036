<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();
$data = json_decode(file_get_contents("php://input"));

if(!empty($data->student_id) && !empty($data->quiz_id) && !empty($data->answers)) {
    $total_questions = count($data->answers);
    $correct_count = 0;
    $details = []; // Mảng chứa chi tiết để gửi về React

    foreach($data->answers as $ans) {
        // Lấy thêm cả nội dung câu hỏi và các lựa chọn để React hiển thị lại[cite: 7, 8]
        $query = "SELECT question_text, option_a, option_b, option_c, option_d, correct_option 
                  FROM questions WHERE id = ?";
        $stmt = $db->prepare($query);
        $stmt->execute([$ans->question_id]);
        $question = $stmt->fetch(PDO::FETCH_ASSOC);

        if($question) {
            $is_correct = ($question['correct_option'] === $ans->chosen);
            if($is_correct) {
                $correct_count++;
            }

            // Gom dữ liệu từng câu vào mảng details
            $details[] = [
                'question_text' => $question['question_text'],
                'options' => [
                    'A' => $question['option_a'],
                    'B' => $question['option_b'],
                    'C' => $question['option_c'],
                    'D' => $question['option_d']
                ],
                'user_chosen' => $ans->chosen,
                'correct_answer' => $question['correct_option'],
                'is_correct' => $is_correct
            ];
        }
    }

    $score = ($correct_count / $total_questions) * 10;

    // Lưu kết quả vào database
    $query_result = "INSERT INTO quiz_results (student_id, quiz_id, score, completed_at) 
                     VALUES (?, ?, ?, NOW())";
    $stmt_result = $db->prepare($query_result);
    
    if($stmt_result->execute([$data->student_id, $data->quiz_id, $score])) {
        echo json_encode([
            "status" => "success",
            "score" => round($score, 2),
            "correct" => $correct_count,
            "total" => $total_questions,
            "details" => $details // Trả về chi tiết để React hiển thị
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi lưu vào bảng quiz_results"]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Dữ liệu gửi lên không đầy đủ"]);
}
?>