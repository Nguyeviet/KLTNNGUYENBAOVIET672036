import React, { useState } from 'react';
import api from '../api/axios'; 
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, Lock, User } from 'lucide-react'; 

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Dọn dẹp "rác" cũ trong máy trước khi đăng nhập mới
            localStorage.clear();

            const res = await api.post('controllers/login.php', { username, password });
            
            if (res.data.status === 'success') {
                const userData = res.data.user;
                
                // 2. Lưu thông tin User mới vào localStorage
                localStorage.setItem('user', JSON.stringify(userData));
                
                console.log("✅ Đăng nhập thành công với quyền:", userData.role);

                /**
                 * 🚀 GIẢI PHÁP MẠNH: 
                 * Dùng window.location.href thay cho navigate để ép App.jsx 
                 * phải đọc lại localStorage ngay lập tức, tránh lỗi trắng trang.
                 */
                if (userData.role === 'admin' || userData.role === 'teacher') {
                    // Alert nhẹ để Việt demo cho thầy Thắng thấy quyền của mình
                    alert(`Chào mừng ${userData.role === 'admin' ? 'Admin' : 'Giảng viên'}: ${userData.full_name}`);
                    window.location.href = '/admin/dashboard';
                } else {
                    window.location.href = '/';
                }
            } else {
                alert("Hệ thống báo: " + res.data.message);
            }
        } catch (err) {
            console.error("❌ Lỗi kết nối:", err);
            alert("Lỗi kết nối rồi Việt ơi! Kiểm tra lại XAMPP hoặc DB nhé.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center h-screen bg-[#f8fafc]">
            <div className="p-10 bg-white shadow-2xl rounded-[3.5rem] w-full max-w-md border border-slate-100 animate-in fade-in zoom-in duration-500">
                
                <div className="flex flex-col items-center mb-10">
                    <div className="bg-blue-600 p-5 rounded-[2rem] text-white shadow-xl shadow-blue-200 mb-5 transform hover:rotate-12 transition-transform">
                        <LogIn size={35} />
                    </div>
                    <h2 className="text-4xl font-black italic text-slate-800 tracking-tighter uppercase">Smart Learning</h2>
                    <p className="text-slate-400 font-bold text-[10px] mt-2 uppercase tracking-[0.3em]">Hệ thống quản trị thông minh</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div className="relative group">
                        <User className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                        <input 
                            type="text" 
                            placeholder="Tên đăng nhập..." 
                            className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] outline-none focus:bg-white focus:border-blue-500 transition-all font-bold text-sm"
                            onChange={(e) => setUsername(e.target.value)} 
                            required
                        />
                    </div>
                    
                    <div className="relative group">
                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                        <input 
                            type="password" 
                            placeholder="Mật khẩu..." 
                            className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] outline-none focus:bg-white focus:border-blue-500 transition-all font-bold text-sm"
                            onChange={(e) => setPassword(e.target.value)} 
                            required
                        />
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-blue-600 text-white py-5 rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs hover:bg-slate-900 shadow-2xl shadow-blue-500/30 transition-all transform active:scale-95 disabled:opacity-50"
                    >
                        {loading ? 'Đang xác thực...' : 'Vào hệ thống '}
                    </button>
                </form>

                <div className="mt-10 text-center">
                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">
                        Chưa có tài khoản?{' '}
                        <Link to="/register" className="text-blue-600 hover:text-slate-900 underline italic">
                            Đăng ký ngay
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;