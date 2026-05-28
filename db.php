<?php
class Database {
    private $host = "localhost";
    private $db_name = "smart_learning_db"; // Tên database chuẩn của Quyền
    private $username = "root";
    private $password = "";
    public $conn;

    public function getConnection() {
        $this->conn = null;
        try {
            $this->conn = new PDO("mysql:host=" . $this->host . ";dbname=" . $this->db_name, $this->username, $this->password);
            // 💡 ĐỔI THÀNH utf8mb4 ĐỂ LƯU ĐƯỢC ICON 💬 VÀ KÝ TỰ ĐẶC BIỆT KHÔNG BỊ LỖI FONT
            $this->conn->exec("set names utf8mb4");
        } catch(PDOException $exception) {
            // 💡 TUYỆT ĐỐI KHÔNG echo TRỰC TIẾP Ở ĐÂY ĐỂ TRÁNH LÀM SẬP FRONT-END
            error_log("Lỗi kết nối DB: " . $exception->getMessage());
        }
        return $this->conn;
    }
}
?>