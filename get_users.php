<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
include_once '../config/db.php';

$database = new Database();
$db = $database->getConnection();

// Lấy danh sách những người là 'hoc_vien'
$query = "SELECT id, username, full_name, created_at FROM users WHERE role = 'hoc_vien' ORDER BY id DESC";
$stmt = $db->prepare($query);
$stmt->execute();
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($users);