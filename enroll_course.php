<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// Nhận dữ liệu JSON từ React gửi lên
$data = json_decode(file_get_contents("php://input"));

if(!empty($data->user_id) && !empty($data->course_id)) {
    
    // 1. Kiểm tra trạng thái đăng ký hiện tại (Lấy luôn cái status ra để check)
    $check_query = "SELECT status FROM enrollments WHERE student_id = :user_id AND course_id = :course_id";
    $check_stmt = $db->prepare($check_query);
    $check_stmt->bindParam(":user_id", $data->user_id);
    $check_stmt->bindParam(":course_id", $data->course_id);
    $check_stmt->execute();

    if($check_stmt->rowCount() > 0) {
        $row = $check_stmt->fetch(PDO::FETCH_ASSOC);
        
        // Nếu đã được duyệt rồi (active)
        // Sửa dòng này:
        if($row['status'] === 'approved') { 
            echo json_encode(["status" => "warning", "message" => "Quyền đã sở hữu khóa học này rồi, vào học thôi!"]);
        }
        // Nếu đang chờ duyệt (pending)
        else {
            echo json_encode(["status" => "info", "message" => "Yêu cầu thanh toán của Quyền đang được Admin kiểm tra. Vui lòng đợi nhé!"]);
        }
        exit;
    }

    // 2. Nếu chưa có bản ghi nào, tiến hành INSERT với trạng thái mặc định là 'pending'
    // Lưu ý: Nhớ thêm cột 'status' vào câu lệnh INSERT
    $query = "INSERT INTO enrollments (student_id, course_id, status, enrolled_at) 
              VALUES (:user_id, :course_id, 'pending', NOW())";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(":user_id", $data->user_id);
    $stmt->bindParam(":course_id", $data->course_id);

    if($stmt->execute()) {
        echo json_encode([
            "status" => "success", 
            "message" => "Đã gửi xác nhận thanh toán! Admin sẽ kiểm tra và mở khóa khóa học cho Quyền sớm nhất."
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => "Lỗi hệ thống khi gửi yêu cầu."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Thiếu thông tin user_id hoặc course_id rồi Việt ơi!"]);
}
?>