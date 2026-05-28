import React, { useState } from 'react';
import { UserPlus, Mail, Lock, User, AtSign } from 'lucide-react'; // Thêm AtSign hoặc dùng Mail
import api from '../api/axios';

const Register = () => {
    // 💡 Khởi tạo state đầy đủ: fullname, username, email, password
    const [formData, setFormData] = useState({ fullname: '', username: '', email: '', password: '' });

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('controllers/register.php', formData);
            if (res.data.status === 'success') {
                alert("Đăng ký thành công! Chào mừng sinh viên mới nhé.");
                window.location.href = '/login';
            } else {
                alert(res.data.message);
            }
        } catch (error) {
            console.error("Lỗi đăng ký:", error);
            alert("Có lỗi xảy ra, hãy kiểm tra lại server!");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="bg-white p-10 rounded-[3rem] shadow-xl w-full max-w-md border border-gray-100">
                <h2 className="text-3xl font-black italic text-blue-600 uppercase tracking-tighter mb-8">Gia nhập Smart Learning</h2>
                <form onSubmit={handleRegister} className="space-y-6">
                    {/* Họ tên */}
                    <div className="relative">
                        <User className="absolute left-4 top-4 text-gray-400" size={20} />
                        <input type="text" placeholder="Họ và tên" className="w-full pl-12 pr-4 py-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                            onChange={(e) => setFormData({...formData, fullname: e.target.value})} required />
                    </div>
                    {/* Username */}
                    <div className="relative">
                        <UserPlus className="absolute left-4 top-4 text-gray-400" size={20} />
                        <input type="text" placeholder="Tên đăng nhập (Username)" className="w-full pl-12 pr-4 py-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                            onChange={(e) => setFormData({...formData, username: e.target.value})} required />
                    </div>
                    {/* 💡 Email (MỚI) */}
                    <div className="relative">
                        <Mail className="absolute left-4 top-4 text-gray-400" size={20} />
                        <input type="email" placeholder="Địa chỉ Email" className="w-full pl-12 pr-4 py-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                            onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                    </div>
                    {/* Mật khẩu */}
                    <div className="relative">
                        <Lock className="absolute left-4 top-4 text-gray-400" size={20} />
                        <input type="password" placeholder="Mật khẩu" className="w-full pl-12 pr-4 py-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                            onChange={(e) => setFormData({...formData, password: e.target.value})} required />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
                        Tạo tài khoản ngay
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Register;