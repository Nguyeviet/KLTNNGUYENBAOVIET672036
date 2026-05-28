import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import ReactMarkdown from 'react-markdown';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
    // 1. THÔNG TIN USER & PHÂN QUYỀN
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isAdmin = user.role === 'admin';
    const isTeacher = user.role === 'teacher';
    
    // 2. STATES QUẢN LÝ DỮ LIỆU
    const [courses, setCourses] = useState([]);
    // 💡 Thêm price vào dữ liệu khởi tạo
    const [courseData, setCourseData] = useState({ title: '', instructor: user.full_name || '', description: '', image_url: '', price: '' });
    const [editingId, setEditingId] = useState(null);
    const [stats, setStats] = useState({ total_courses: 0, total_students: 0, total_revenue: 0 });
    const [users, setUsers] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    
    const [allLessons, setAllLessons] = useState([]);
    const [editingLessonId, setEditingLessonId] = useState(null);
    const [lessonFormData, setLessonFormData] = useState({ title: '', video_url: '', course_id: '' });

    const [pendingList, setPendingList] = useState([]);
    const [prompt, setPrompt] = useState(""); 
    const [aiResponse, setAiResponse] = useState(""); 
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [adminSearch, setAdminSearch] = useState('');

    // --- STATES QUẢN LÝ XEM CHI TIẾT BÀI GIẢNG TRONG ĐỒNG BỘ ADMIN ---
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [selectedCourseLessons, setSelectedCourseLessons] = useState([]);
    const [isLessonsLoading, setIsLessonsLoading] = useState(false);
    const [previewVideoUrl, setPreviewVideoUrl] = useState('');
    const [previewVideoTitle, setPreviewVideoTitle] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [imageBase64, setImageBase64] = useState("");
    
    // Hàm xử lý ảnh Base64
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(URL.createObjectURL(file));
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result.split(',')[1];
                setImageBase64(base64String);
            };
            reader.readAsDataURL(file);
        }
    };
    // --- HÀM LẤY DỮ LIỆU (FETCH DATA) VỚI BẪY PHÒNG THỦ TUYỆT ĐỐI ---
    const fetchPendingEnrollments = async () => {
        if (!isAdmin) return;
        try {
            const res = await api.get('controllers/get_pending_enrollments.php');
            if (Array.isArray(res.data)) {
                setPendingList(res.data);
            } else {
                setPendingList([]); 
            }
        } catch (err) {
            console.error("Lỗi kết nối mạng:", err);
            setPendingList([]);
        }
    };
    const fetchUsers = async () => {
        try {
            const res = await api.get('controllers/get_all_users.php');
            setUsers(res.data);
        } catch (err) { console.error("Lỗi lấy danh sách người dùng!", err); }
    };

    const fetchStats = async () => {
        try {
            const res = await api.get(`controllers/get_admin_stats.php?user_id=${user.id}&role=${user.role}`);
            setStats(res.data);
        } catch (err) { console.error("Lỗi stats:", err); }
    };
    const fetchCourses = async () => {
    try {
        // 💡 BẮT BUỘC: Truyền thêm tham số user_id và role của user đang đăng nhập
        const res = await api.get(`controllers/get_all_courses.php?user_id=${user.id}&role=${user.role}`);
        
        if (res.data && res.data.status === 'success') {
            setCourses(res.data.data);
        } else {
            // Trường hợp API trả về mảng trực tiếp công thức cũ của bạn
            setCourses(Array.isArray(res.data) ? res.data : []);
        }
    } catch (err) {
        console.error("Lỗi lấy danh sách khóa học:", err);
    }
};

    const fetchLessons = async () => {
        try {
            // Chỉnh lại url get lessons ở đây nếu cần thiết
            const res = await api.get(`controllers/get_all_lessons.php?user_id=${user.id}&role=${user.role}`);
                if (res.data && res.data.status === 'success') {
                    // Nếu API trả về cấu trúc có chữ 'success' (như file get_lessons.php mới)
                    setAllLessons(res.data.data); 
                } else {
                    // Nếu API trả về mảng trực tiếp (như file get_all_lessons.php cũ)
                    setAllLessons(res.data);
                }
        } catch (err) { console.error("Lỗi lấy bài giảng rồi!", err); }
    };
    const fetchChartData = async () => {
    try {
        // 💡 THÊM THAM SỐ user_id VÀ role VÀO LINK API
        const res = await api.get(`controllers/get_chart_data.php?user_id=${user.id}&role=${user.role}`);
        if (Array.isArray(res.data)) {
            setChartData(res.data);
        }
    } catch (err) { console.error("Lỗi lấy dữ liệu biểu đồ:", err); }
};
    useEffect(() => {
        fetchCourses();
        fetchStats();
        fetchChartData(); // 💡 QUAN TRỌNG: Nhớ gọi hàm này ở trong useEffect để nó tự động lấy dữ liệu lúc mở web nhé
        if (isAdmin) fetchPendingEnrollments();
        if (activeTab === 'lessons') fetchLessons();
    }, [activeTab]);
    // Đồng bộ các hàm load tab
    useEffect(() => {
        fetchCourses();
        fetchStats();
        if (isAdmin) fetchPendingEnrollments();
        if (activeTab === 'users-management') fetchUsers();
        if (activeTab === 'lessons') fetchLessons();
    }, [activeTab]);

    // Hàm đổi link Youtube sang embed iframe
    const getEmbedUrl = (url) => {
        if (!url) return '';
        if (url.includes('embed/')) return url;
        if (url.includes('watch?v=')) return url.replace('watch?v=', 'embed/');
        if (url.includes('youtu.be/')) {
            const id = url.split('/').pop();
            return `https://www.youtube.com/embed/${id}`;
        }
        return url;
    };

    // Admin click xem nhanh bài giảng khóa học
    const handleAdminClickCourse = async (course) => {
        setSelectedCourse(course);
        setIsLessonsLoading(true);
        setSelectedCourseLessons([]);
        setPreviewVideoUrl('');
        setPreviewVideoTitle('');
        try {
            const res = await api.get(`controllers/get_lessons.php?course_id=${course.id}&user_id=${user.id}&role=${user.role}`);
            const data = res.data.data || res.data;
            if (Array.isArray(data) && data.length > 0) {
                setSelectedCourseLessons(data);
                setPreviewVideoUrl(data[0].video_url);
                setPreviewVideoTitle(data[0].title);
            }
        } catch (err) {
            console.error("Lỗi lấy bài giảng chi tiết:", err);
        } finally {
            setIsLessonsLoading(false);
        }
    };

    // --- HÀM XỬ LÝ SỬA & XÓA KHÓA HỌC/BÀI GIẢNG ---
    const handleEditClick = (course) => {
        setEditingId(course.id); 
        setCourseData({ 
            title: course.title, 
            instructor: course.instructor,
            description: course.description || '',
            image_url: course.thumbnail || course.image_url || '',
            price: course.price || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' }); 
    };

    const handleDelete = async (id) => {
        if (window.confirm("Bạn có chắc chắn muốn xóa khóa học này không?")) {
            try {
                await api.post('controllers/delete_course.php', { id });
                fetchCourses(); 
                fetchStats();   
            } catch (err) { alert("Lỗi xóa khóa học rồi!"); }
        }
    };

    const handleDeleteLesson = async (id) => {
        if (window.confirm("Xóa bài học này nhé?")) {
            try {
                await api.post('controllers/delete_lesson.php', { id });
                fetchLessons();
            } catch (err) { alert("Lỗi xóa bài học!"); }
        }
    };

    const handleCourseSubmit = async (e) => {
    e.preventDefault();
    
    // 💡 SỬA TẠI ĐÂY: Chặn cứng số âm hoặc ký tự lỗi trước khi đẩy lên API
    if (Number(courseData.price) < 0) {
        alert("Giá tiền khóa học không thể âm được đâu bạn ơi! Vui lòng nhập lại.");
        return;
    }

    try {
        const payload = { ...courseData, id: editingId, teacher_id: user.id };
        if (editingId) {
            await api.post('controllers/update_course.php', payload);
            alert("Siuuu! Đã cập nhật khóa học.");
        } else {
            await api.post('controllers/add_course.php', payload);
            alert("Siuuu! Đã thêm khóa học mới.");
        }
        setCourseData({ title: '', instructor: user.full_name, description: '', image_url: '', price: '' });
        setEditingId(null);
        fetchCourses();
        fetchStats();
    } catch (err) { alert("Lỗi xử lý khóa học!"); }
};

    const handleLessonSubmit = async (e) => {
        e.preventDefault();
        try {
            const endpoint = editingLessonId ? 'update_lesson.php' : 'add_lesson.php';
            await api.post(`controllers/${endpoint}`, { ...lessonFormData, id: editingLessonId });
            alert("Ngon lành! Bài giảng đã được xử lý.");
            setEditingLessonId(null);
            setLessonFormData({ title: '', video_url: '', course_id: '' });
            fetchLessons();
        } catch (err) { alert("Lỗi xử lý bài giảng!"); }
    };

    // 💡 HÀM DUYỆT THÀNH VIÊN ĐÃ KHỚP HOÀN TOÀN VỚI BACKEND KHÓA NGOẠI
    const handleApprove = async (enrollmentId) => {
        if (!window.confirm("Xác nhận đã nhận tiền và cho sinh viên vào học?")) return;
        try {
            const res = await api.post('controllers/approve_enrollment.php', { enroll_id: enrollmentId });
            if (res.data.status === 'success') {
                alert("Đã duyệt! Học viên có thể học ngay.");
                fetchPendingEnrollments(); 
                fetchStats();
            } else {
                alert("Lỗi: " + res.data.message);
            }
        } catch (err) { alert("Lỗi duyệt học viên!"); }
    };
    const handleToggleBlockUser = async (userId, currentStatus) => {
    const actionText = (currentStatus === 'active' || currentStatus === '1') ? "KHÓA" : "MỞ KHÓA";
    if (!window.confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản này không?`)) return;

    try {
        const res = await api.post('controllers/toggle_user_status.php', {
            user_id: userId,
            current_status: currentStatus
        });

        if (res.data.status === 'success') {
            alert(`Đã ${actionText.toLowerCase()} tài khoản thành công!`);
            // 💡 Cập nhật trực tiếp State để giao diện đổi màu xanh/đỏ ngay lập tức mà không cần load lại trang
            setUsers(prevUsers => 
                prevUsers.map(u => u.id === userId ? { ...u, status: res.data.new_status } : u)
            );
        } else {
            alert("Lỗi: " + res.data.message);
        }
    } catch (err) {
        console.error("Lỗi khóa người dùng:", err);
        alert("Không thể kết nối đến máy chủ!");
    }
};

    const askGemini = async () => {
        if (!prompt.trim() && !imageBase64) return;
        setIsAiLoading(true);
        setAiResponse("");
        try {
            const res = await api.post('controllers/gemini_chat.php', { prompt: prompt, image: imageBase64 });
            if (res.data.success && res.data.reply) {
                setAiResponse(res.data.reply);
            } else if (res.data.candidates) {
                setAiResponse(res.data.candidates[0].content.parts[0].text);
            } else {
                setAiResponse("Google Gemini báo lỗi: " + (res.data.error || "Không xác định"));
            }
        } catch (err) { setAiResponse("Lỗi kết nối AI!"); }
        setIsAiLoading(false);
    };

    const menuItems = [
        { id: 'overview', label: 'Tổng quan', icon: '📊', roles: ['admin', 'teacher'] },
        { id: 'lessons', label: 'Bài giảng', icon: '📚', roles: ['admin', 'teacher'] },
        { id: 'students', label: 'Duyệt đơn', icon: '💳', roles: ['admin'] },
        { id: 'users-management', label: 'Quản lý người dùng', icon: '👥', roles: ['admin'] },
        { id: 'ai', label: 'Trợ lý AI', icon: '🤖', roles: ['admin', 'teacher'] }
    ];
    

    return (
        <div className="flex min-h-screen bg-[#f1f5f9] font-sans text-slate-900">
            {/* SIDEBAR */}
            <aside className="w-72 bg-[#0f172a] text-white p-8 hidden lg:flex flex-col shadow-2xl sticky h-screen top-0">
                <div className="mb-10">
                    <h1 className="text-2xl font-black tracking-tighter text-blue-500 italic">SMART ADMIN</h1>
                    <div className="inline-block px-2 py-1 bg-blue-500/10 rounded-md mt-1">
                        <p className="text-[9px] text-blue-400 font-bold uppercase tracking-widest">
                            {isAdmin ? 'Quản trị viên hệ thống' : 'Tài khoản Giảng viên'}
                        </p>
                    </div>
                </div>
                
                <nav className="flex-1 space-y-2">
                    {menuItems.filter(item => item.roles.includes(user.role)).map(tab => (
                        <div key={tab.id} onClick={() => { setActiveTab(tab.id); setSelectedCourse(null); }}
                            className={`flex items-center gap-3 p-4 rounded-2xl font-bold cursor-pointer transition-all duration-300 ${activeTab === tab.id ? 'bg-blue-600 shadow-lg shadow-blue-500/40 translate-x-2' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                        >
                            <span className="text-xl">{tab.icon}</span> {tab.label}
                        </div>
                    ))}
                </nav>

                <button onClick={() => {localStorage.clear(); window.location.href='/login';}} className="w-full p-4 bg-rose-500/10 text-rose-500 rounded-2xl font-bold hover:bg-rose-500 hover:text-white transition-all mt-auto border border-rose-500/20">
                    🚪 Đăng xuất
                </button>
            </aside>

            {/* MAIN CONTENT */}
            <main className="flex-1 p-6 lg:p-12 overflow-y-auto">
                {/* HEADER */}
                <header className="mb-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full">
                    <div className="text-left">
                        <h2 className="text-5xl font-black text-gray-800 italic uppercase tracking-tighter">
                            {activeTab === 'overview' ? 'Tổng quan' : 
                            activeTab === 'lessons' ? 'Bài giảng' : 
                            activeTab === 'students' ? 'Duyệt đơn' : 
                            activeTab === 'users-management' ? 'Quản lý người dùng' : 'Trợ lý AI'}
                        </h2>
                        <p className="text-gray-400 font-bold mt-1 text-sm italic">
                            Chào mừng Kỹ sư <span className="text-blue-600">{user?.username || "Nguyễn Bảo Việt"}</span> đã quay lại!
                        </p>
                    </div>
                    
                    <div className="relative w-full sm:w-96 shadow-sm rounded-full">
                        <input
                            type="text"
                            placeholder="Tìm nhanh khóa học..."
                            value={adminSearch}
                            onChange={(e) => setAdminSearch(e.target.value)}
                            className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all duration-200 shadow-inner"
                        />
                        <span className="absolute left-4 top-4 text-gray-400 text-sm">🔍</span>
                    </div>
                </header>

                {/* --- TAB TỔNG QUAN --- */}
                {activeTab === 'overview' && (
                    <div className="animate-in fade-in slide-in-from-top-4 duration-500">
                        {selectedCourse ? (
                            <div className="space-y-8 animate-in zoom-in-95 duration-300 text-left">
                                <button 
                                    onClick={() => setSelectedCourse(null)}
                                    className="px-5 py-2.5 bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-slate-700 transition-all"
                                >
                                    ← Trở lại danh sách quản lý
                                </button>
                                
                                <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                    <h3 className="text-3xl font-black text-slate-800 italic uppercase tracking-tight">
                                        🎬 Giám sát bài giảng: {selectedCourse.title}
                                    </h3>
                                </div>

                                <div className="flex flex-col xl:flex-row gap-8">
                                    <div className="flex-1 space-y-4">
                                        <div className="aspect-video bg-black rounded-[2.5rem] overflow-hidden border-8 border-white shadow-xl relative">
                                            {previewVideoUrl ? (
                                                <iframe className="w-full h-full" src={getEmbedUrl(previewVideoUrl)} title={previewVideoTitle} frameBorder="0" allowFullScreen></iframe>
                                            ) : (
                                                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 bg-slate-900 font-bold italic text-sm">
                                                    {isLessonsLoading ? "Đang kết nối database..." : "Khóa học này hiện chưa được đẩy bài học video nào lên!"}
                                                </div>
                                            )}
                                        </div>
                                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm font-black text-slate-700 uppercase tracking-tight italic text-sm">
                                            📌 Tên video: {previewVideoTitle || "Chưa có tiêu đề"}
                                        </div>
                                    </div>

                                    <div className="w-full xl:w-[400px] bg-white rounded-[2.5rem] p-6 border border-gray-100 shadow-lg h-fit space-y-3">
                                        <h4 className="font-black text-blue-600 border-b pb-3 uppercase italic text-lg tracking-tight">Danh sách bài học</h4>
                                        <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar">
                                            {selectedCourseLessons.map((lesson, idx) => (
                                                <div 
                                                    key={lesson.id}
                                                    onClick={() => {
                                                        setPreviewVideoUrl(lesson.video_url);
                                                        setPreviewVideoTitle(lesson.title);
                                                    }}
                                                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                                                        previewVideoUrl === lesson.video_url ? 'border-blue-500 bg-blue-50/30' : 'border-gray-50 bg-white hover:border-blue-300'
                                                    }`}
                                                >
                                                    <p className="text-xs font-bold text-slate-700 truncate">{idx + 1}. {lesson.title}</p>
                                                    <span className="text-xs">▶️</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                                    <div className="bg-white p-6 rounded-[30px] border border-white shadow-sm flex items-center gap-5">
                                        <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl shadow-inner">📘</div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Khóa học {isTeacher && 'của bạn'}</p>
                                            <h4 className="text-3xl font-black text-slate-800">{stats.total_courses || 0}</h4>
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-[30px] border border-white shadow-sm flex items-center gap-5">
                                        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl shadow-inner">👥</div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Học viên tham gia</p>
                                            <h4 className="text-3xl font-black text-slate-800">{stats.total_students || 0}</h4>
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-[30px] border border-white shadow-sm flex items-center gap-5">
                                        <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center text-2xl shadow-inner">💰</div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tổng Doanh Thu</p>
                                            <h4 className="text-3xl font-black text-green-600">{(stats.total_revenue || 0).toLocaleString('vi-VN')} đ</h4>
                                        </div>
                                    </div>
                                </div>
                                {/* KHU VỰC BIỂU ĐỒ THỐNG KÊ */}
                                <section className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 mb-12 text-left animate-in slide-in-from-bottom-4 duration-700">
                                    <div className="flex justify-between items-center mb-8">
                                        <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tighter italic">
                                            📈 Biểu đồ tăng trưởng 6 tháng đầu năm
                                        </h3>
                                        <select className="px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-600 outline-none cursor-pointer">
                                            <option>Năm 2026</option>
                                            <option>Năm 2025</option>
                                        </select>
                                    </div>
                                    <div className="h-[350px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 'bold' }} dy={10} />
                                                <YAxis yAxisId="left" orientation="left" stroke="#3b82f6" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 'bold' }} tickFormatter={(value) => `${value / 1000000}tr`} />
                                                <YAxis yAxisId="right" orientation="right" stroke="#10b981" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 'bold' }} />
                                                <Tooltip
                                                    cursor={{ fill: '#f8fafc' }}
                                                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                                />
                                                <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="circle" />
                                                <Bar yAxisId="left" dataKey="revenue" name="Doanh thu (VNĐ)" fill="#3b82f6" radius={[8, 8, 0, 0]} barSize={24} />
                                                <Bar yAxisId="right" dataKey="students" name="Học viên mới" fill="#10b981" radius={[8, 8, 0, 0]} barSize={24} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </section>
                                <section className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 mb-12 text-left">
                                <h3 className="text-xl font-bold mb-6 text-slate-800 uppercase tracking-tighter italic">
                                    {editingId ? '📝 Hiệu chỉnh khóa học' : '✨ Khởi tạo khóa học mới'}
                                </h3>
                                <form onSubmit={handleCourseSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                    <div className="md:col-span-4">
                                        <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-2xl outline-none text-sm transition-all" value={courseData.title} onChange={(e) => setCourseData({...courseData, title: e.target.value})} required placeholder="Tên khóa học (Ví dụ: Lập trình React Pro)..." />
                                    </div>
                                    
                                    {/* 🛠️ ĐOẠN Ô NHẬP GIÁ TIỀN SỬA LẠI Ở ĐÂY: */}
                                    <div className="md:col-span-3">
                                        <input 
                                            className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-2xl outline-none text-sm transition-all" 
                                            value={courseData.price} 
                                            onChange={(e) => setCourseData({...courseData, price: e.target.value})} 
                                            placeholder="Giá tiền (Ví dụ: 500000)..." 
                                            type="number" 
                                            min="0" 
                                            required 
                                        />
                                    </div>
                                    
                                    <div className="md:col-span-5">
                                        <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-2xl outline-none text-sm transition-all" value={courseData.image_url} onChange={(e) => setCourseData({...courseData, image_url: e.target.value})} placeholder="Đường dẫn ảnh bìa (Thumbnail URL)..." />
                                    </div>
                                    <div className="md:col-span-9">
                                        <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-2xl outline-none text-sm transition-all" value={courseData.description} onChange={(e) => setCourseData({...courseData, description: e.target.value})} placeholder="Mô tả ngắn gọn về khóa học..." />
                                    </div>
                                    <div className="md:col-span-3 flex gap-2">
                                        <button className={`flex-1 p-4 rounded-2xl font-black text-white shadow-lg ${editingId ? 'bg-amber-500' : 'bg-blue-600'} uppercase text-[10px] tracking-widest hover:scale-95 transition-all`}>
                                            {editingId ? 'CẬP NHẬT' : 'ĐĂNG TẢI'}
                                        </button>
                                        {editingId && (
                                            <button type="button" onClick={() => {setEditingId(null); setCourseData({title: '', instructor: user.full_name, description: '', image_url: '', price: ''})}} className="p-4 bg-slate-100 text-slate-400 rounded-2xl hover:text-rose-500">✕</button>
                                        )}
                                    </div>
                                </form>
                            </section>

                                <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {courses.filter(course => 
                                        course.title.toLowerCase().includes(adminSearch.toLowerCase())
                                    ).length > 0 ? (
                                        courses
                                            .filter(course => course.title.toLowerCase().includes(adminSearch.toLowerCase()))
                                            .map(c => (
                                                <div 
                                                    key={c.id} 
                                                    className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left overflow-hidden flex flex-col"
                                                >
                                                    {/* Ảnh bìa khóa học */}
                                                    <div 
                                                        onClick={() => handleAdminClickCourse(c)}
                                                        className="h-32 bg-slate-100 cursor-pointer relative group"
                                                    >
                                                        {c.thumbnail || c.image_url ? (
                                                            <img src={c.thumbnail || c.image_url} alt={c.title} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-3xl bg-blue-50 text-blue-300">📚</div>
                                                        )}
                                                        <div className="absolute inset-0 bg-blue-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                            <span className="bg-white/90 text-blue-900 px-3 py-1 rounded-full text-xs font-bold shadow-lg">▶ Xem bài giảng</span>
                                                        </div>
                                                    </div>

                                                    <div className="p-5 flex-1 flex flex-col">
                                                        <h4 className="text-lg font-black text-slate-800 mb-1 tracking-tight line-clamp-2 leading-tight">{c.title}</h4>
                                                        <p className="text-blue-500 font-bold text-[10px] uppercase tracking-widest mb-3"> {c.member_count || 0} học viên đang học</p>
                                                        
                                                        <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                                                            <span className="font-black text-green-600">{Number(c.price || 0).toLocaleString()}đ</span>
                                                            <div className="flex items-center gap-3">
                                                            {/* Nút Sửa */}
                                                            <button 
                                                                onClick={() => handleEditClick(c)} 
                                                                className="group flex items-center justify-center w-10 h-10 bg-amber-50 text-amber-500 rounded-full hover:bg-amber-500 hover:text-white hover:shadow-lg hover:shadow-amber-500/30 transition-all duration-300" 
                                                                title="Sửa khóa học"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 group-hover:scale-110 transition-transform">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                                                                </svg>
                                                            </button>
                                                            
                                                            {/* Nút Xóa */}
                                                            <button 
                                                                onClick={() => handleDelete(c.id)} 
                                                                className="group flex items-center justify-center w-10 h-10 bg-rose-50 text-rose-500 rounded-full hover:bg-rose-500 hover:text-white hover:shadow-lg hover:shadow-rose-500/30 transition-all duration-300" 
                                                                title="Xóa khóa học"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 group-hover:scale-110 transition-transform">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                    ) : (
                                        <div className="col-span-full text-center text-gray-400 italic font-bold py-12 bg-white rounded-[2.5rem] border border-gray-100/80 shadow-inner">
                                            <p className="text-3xl mb-2">💡</p>
                                            <p className="uppercase text-[10px] tracking-widest text-gray-400">Không tìm thấy khóa học nào trùng khớp!</p>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {/* --- TAB BÀI GIẢNG --- */}
                {activeTab === 'lessons' && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500 text-left">
                        <section className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 mb-10">
                            <h3 className="text-xl font-bold mb-6 uppercase tracking-tighter italic">
                                {editingLessonId ? '📝 Chỉnh sửa bài giảng' : '＋ Thêm bài học Video mới'}
                            </h3>
                            <form onSubmit={handleLessonSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <select value={lessonFormData.course_id} onChange={(e) => setLessonFormData({...lessonFormData, course_id: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none text-sm border-2 border-transparent focus:border-blue-500" required>
                                    <option value="">-- Chọn khóa học --</option>
                                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                                </select>
                                <input value={lessonFormData.title} onChange={(e) => setLessonFormData({...lessonFormData, title: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none text-sm border-2 border-transparent focus:border-blue-500" required placeholder="Tên bài học (Bài 1: Giới thiệu...)" />
                                <input value={lessonFormData.video_url} onChange={(e) => setLessonFormData({...lessonFormData, video_url: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none text-sm border-2 border-transparent focus:border-blue-500" required placeholder="Link Video YouTube..." />
                                <button className={`md:col-span-3 p-4 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg transition-all ${editingLessonId ? 'bg-amber-500' : 'bg-slate-900'}`}>
                                    {editingLessonId ? 'XÁC NHẬN CẬP NHẬT' : 'XÁC NHẬN ĐĂNG TẢI'}
                                </button>
                                {editingLessonId && (
                                    <button type="button" onClick={() => {setEditingLessonId(null); setLessonFormData({course_id: '', title: '', video_url: ''})}} className="md:col-span-3 text-slate-400 text-[10px] font-bold hover:text-rose-500 uppercase">Hủy chỉnh sửa</button>
                                )}
                            </form>
                        </section>

                        <div className="bg-white rounded-[40px] border border-white p-8 shadow-sm">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-slate-100">
                                        <th className="py-4 text-[10px] font-black uppercase text-slate-400">Bài học</th>
                                        <th className="py-4 text-[10px] font-black uppercase text-slate-400">Thuộc khóa</th>
                                        <th className="py-4 text-[10px] font-black uppercase text-slate-400 text-right pr-6">Hành động</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(Array.isArray(allLessons) ? allLessons : []).filter(lesson => 
                                            lesson?.title?.toLowerCase().includes(adminSearch.toLowerCase()) ||
                                            lesson?.course_name?.toLowerCase().includes(adminSearch.toLowerCase())
                                        ).length > 0 ? (
                                            (Array.isArray(allLessons) ? allLessons : [])
                                                .filter(lesson => 
                                                    lesson?.title?.toLowerCase().includes(adminSearch.toLowerCase()) ||
                                                    lesson?.course_name?.toLowerCase().includes(adminSearch.toLowerCase())
                                                )
                                                .map(lesson => (
                                                    <tr key={lesson.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-all">
                                                        <td className="py-5 font-bold text-slate-700 text-sm">{lesson.title}</td>
                                                        <td className="py-5">
                                                            <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter">
                                                                {lesson.course_name || 'Không xác định'}
                                                            </span>
                                                        </td>
                                                        <td className="py-5 text-right space-x-2 pr-6">
                                                        <button onClick={() => {
                                                            setEditingLessonId(lesson.id);
                                                            setLessonFormData({ course_id: lesson.course_id, title: lesson.title, video_url: lesson.video_url });
                                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                                        }} className="p-3 bg-amber-50 text-amber-600 rounded-xl font-black text-[9px] uppercase hover:bg-amber-500 hover:text-white transition-all">Sửa</button>
                                                        <button onClick={() => handleDeleteLesson(lesson.id)} className="p-3 bg-rose-50 text-rose-500 rounded-xl font-black text-[9px] uppercase hover:bg-rose-500 hover:text-white transition-all">Xóa</button>
                                                    </td>
                                                </tr>
                                            ))
                                    ) : (
                                        <tr>
                                            <td colSpan="2" className="py-10 text-center text-slate-400 font-bold italic text-sm">
                                                {/* Cảnh báo luôn nếu API đang trả về Object lỗi */}
                                                {!Array.isArray(allLessons) && allLessons ? "Lỗi dữ liệu từ Server!" : "Không tìm thấy bài giảng nào!"}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* --- TAB DUYỆT ĐƠN (CHỈ ADMIN) --- */}
                {activeTab === 'students' && isAdmin && (
                    <div className="animate-in slide-in-from-bottom-8 duration-500 text-left">
                        <div className="bg-white p-10 rounded-[40px] shadow-xl border border-white">
                            <div className="flex items-center gap-4 mb-10">
                                <span className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-xl shadow-lg shadow-blue-200">💳</span>
                                <h3 className="text-2xl font-black text-slate-800 italic uppercase">Duyệt thanh toán khóa học</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-slate-50/50">
                                            <th className="p-5 text-[10px] font-black uppercase text-slate-400 rounded-l-2xl">Sinh viên</th>
                                            <th className="p-5 text-[10px] font-black uppercase text-slate-400">Khóa học đăng ký</th>
                                            <th className="p-5 text-[10px] font-black uppercase text-slate-400">Thời gian yêu cầu</th>
                                            <th className="p-5 text-[10px] font-black uppercase text-slate-400 text-right rounded-r-2xl pr-10">Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Array.isArray(pendingList) && pendingList.length > 0 ? (
                                            pendingList.map(item => (
                                                <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50 transition-all font-bold">
                                                    <td className="p-5">
                                                        <p className="text-slate-800">{item.full_name}</p>
                                                        <p className="text-[10px] text-blue-500 tracking-tighter italic">@{item.username}</p>
                                                    </td>
                                                    <td className="p-5 text-slate-600 text-xs italic">{item.course_name}</td>
                                                    <td className="p-5 text-slate-500 text-[10px]">{item.enrolled_at || 'Mới đây'}</td>
                                                    <td className="p-5 text-right pr-6">
                                                        <button 
                                                            onClick={() => handleApprove(item.id)} 
                                                            className="bg-green-500 text-white px-8 py-3 rounded-2xl font-black text-[10px] uppercase shadow-lg shadow-green-100 hover:scale-105 active:scale-95 transition-all"
                                                        >
                                                            Duyệt vào lớp
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="py-20 text-center opacity-30">
                                                    <p className="text-5xl mb-4">✨</p>
                                                    <p className="font-bold uppercase tracking-widest text-[10px]">Không có đơn đăng ký nào chờ duyệt!</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'users-management' && (
                    <div className="p-8 bg-white rounded-[40px] shadow-sm border border-slate-100 text-left">
                        <h2 className="text-2xl font-black text-slate-800 italic uppercase mb-8">Quản lý người dùng</h2>
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-100">
                                    <th className="p-4 text-[10px] font-black uppercase text-slate-400">Họ tên</th>
                                    <th className="p-4 text-[10px] font-black uppercase text-slate-400">Email</th>
                                    <th className="p-4 text-[10px] font-black uppercase text-slate-400">Vai trò</th>
                                    <th className="p-4 text-[10px] font-black uppercase text-slate-400">Trạng thái</th>
                                    <th className="p-4 text-[10px] font-black uppercase text-slate-400 text-right">Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users && users.length > 0 ? (
                                    users.map(u => (
                                        <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                                            <td className="p-4 font-bold text-slate-700 text-sm">{u.full_name}</td>
                                            <td className="p-4 text-gray-600 text-sm">{u.email || "Chưa có"}</td>
                                            <td className="p-4">
                                                <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black uppercase">{u.role}</span>
                                            </td>
                                            <td className="p-4 text-sm font-bold text-slate-600">{u.status || "Hoạt động"}</td>
                                            <td className="p-4 text-right">
                                                {u.status === 'active' || u.status === '1' || u.status === 1 ? (
                                                    // Nếu tài khoản đang chạy -> Hiện nút KHÓA màu đỏ
                                                    <button 
                                                        onClick={() => handleToggleBlockUser(u.id, u.status)} 
                                                        className="p-3 bg-rose-50 text-rose-500 rounded-xl text-[9px] font-black uppercase hover:bg-rose-500 hover:text-white transition-all duration-200 shadow-sm"
                                                    >
                                                        Khóa tài khoản
                                                    </button>
                                                ) : (
                                                    // Nếu tài khoản đang bị khóa -> Hiện nút MỞ KHÓA màu xanh dương xịn sò
                                                    <button 
                                                        onClick={() => handleToggleBlockUser(u.id, u.status)} 
                                                        className="p-3 bg-blue-50 text-blue-600 rounded-xl text-[9px] font-black uppercase hover:bg-blue-600 hover:text-white transition-all duration-200 shadow-sm"
                                                    >
                                                        Mở khóa
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="5" className="p-10 text-center font-bold text-gray-400">Chưa có người dùng nào hoặc đang tải dữ liệu...</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* --- TAB AI PRO --- */}
                {activeTab === 'ai' && (
                    <div className="bg-[#0f172a] p-10 rounded-[50px] shadow-2xl min-h-[600px] text-white flex flex-col relative overflow-hidden animate-in zoom-in-95 duration-500 text-left">
                        <div className="absolute top-0 right-0 p-40 bg-blue-600/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                        
                        <div className="flex items-center justify-between mb-8 relative z-10">
                            <h3 className="text-2xl font-black flex items-center gap-3">
                                <span className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">🤖</span> 
                                <p className="uppercase tracking-tighter italic">Hỏi trợ lý Gemini Pro</p>
                            </h3>
                            <div className="px-4 py-1.5 bg-green-500/10 border border-green-500/20 rounded-full flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <p className="text-[10px] text-green-400 font-bold uppercase tracking-widest">Sẵn sàng</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 relative z-10">
                            {[
                                { icon: '📝', text: 'Dàn ý khóa học mới', prompt: 'Lên dàn ý chi tiết cho khóa học lập trình React Pro cho người mới.' },
                                { icon: '❓', text: 'Tạo 5 câu trắc nghiệm', prompt: 'Tạo 5 câu hỏi trắc nghiệm kèm đáp án về chương 1 của khóa tiếng Trung.' },
                                { icon: '📉', text: 'Phân tích học viên pending', prompt: 'Phân tích lý do tại sao danh sách pending đang tăng cao tháng này.' },
                                { icon: '💡', text: 'Gợi ý code React', prompt: 'Viết code mẫu React component hiển thị danh sách khóa học dạng card.' },
                            ].map((item, i) => (
                                <button 
                                    key={i} 
                                    type="button"
                                    onClick={() => setPrompt(item.prompt)}
                                    className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-blue-600 hover:border-blue-500 transition-all group text-left outline-none"
                                >
                                    <span className="text-2xl">{item.icon}</span>
                                    <p className="text-xs font-bold text-slate-300 group-hover:text-white leading-relaxed">{item.text}</p>
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 border border-white/10 rounded-[35px] p-8 bg-black/20 backdrop-blur-md mb-8 overflow-y-auto max-h-[300px] relative z-10 custom-scrollbar shadow-inner">
                            {isAiLoading ? (
                                <div className="flex flex-col items-center justify-center h-full text-center py-10">
                                    <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                                    <p className="text-blue-400 font-black uppercase text-xs animate-pulse tracking-widest">Trí tuệ nhân tạo đang suy nghĩ...</p>
                                </div>
                            ) : (
                                <div className="text-slate-200 text-sm leading-relaxed font-medium text-left space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {aiResponse ? (
                                        <ReactMarkdown 
                                            components={{
                                                strong: ({node, ...props}) => <strong className="font-black text-white text-base block mt-5 mb-2 border-l-4 border-blue-500 pl-2" {...props} />,
                                                p: ({node, ...props}) => <p className="mb-2 text-slate-300 font-semibold leading-relaxed" {...props} />,
                                                hr: () => <hr className="border-t border-white/10 my-6 shadow-sm" />,
                                                li: ({node, ...props}) => <li className="ml-5 list-disc text-slate-300 font-medium my-1" {...props} />,
                                                ul: ({node, ...props}) => <ul className="space-y-1 my-2" {...props} />
                                            }}
                                        >
                                            {aiResponse}
                                        </ReactMarkdown>
                                    ) : (
                                        <p className="text-slate-400 italic">
                                            Chào Kỹ sư Việt! Hãy chọn một lệnh nhanh ở trên hoặc nhập câu hỏi bên dưới để tôi hỗ trợ bạn quản lý Smart Learning.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-4 relative z-10 bg-slate-800/80 p-2.5 rounded-full border border-white/10 shadow-inner focus-within:border-blue-500/50 transition-all items-center w-full">
                            <label className="cursor-pointer p-2 hover:bg-slate-700 rounded-full transition-all ml-2">
                                <span className="text-xl">📷</span>
                                <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={handleImageChange} 
                                    className="hidden" 
                                />
                            </label>

                            {selectedImage && (
                                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-600 flex-shrink-0">
                                    <img src={selectedImage} className="w-full h-full object-cover" alt="preview" />
                                    <button 
                                        type="button"
                                        onClick={() => {setSelectedImage(null); setImageBase64("");}} 
                                        className="absolute top-0 right-0 bg-rose-500 text-white text-[8px] px-1 rounded-full hover:bg-rose-600 transition-all"
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}

                            <input 
                                className="flex-1 bg-transparent pl-4 pr-2 rounded-full outline-none text-white font-medium placeholder:text-slate-500 text-sm" 
                                placeholder={selectedImage ? "Nhập thêm yêu cầu cho bức ảnh này..." : "Nhập yêu cầu của bạn tại đây hoặc tải ảnh đề bài lên..."} 
                                value={prompt} 
                                onChange={(e) => setPrompt(e.target.value)} 
                                onKeyDown={(e) => e.key === 'Enter' && askGemini()} 
                            />
                            
                            <button 
                                onClick={askGemini} 
                                disabled={isAiLoading || (!prompt.trim() && !imageBase64)} 
                                className="px-10 bg-blue-600 hover:bg-blue-500 rounded-full font-black text-[11px] uppercase tracking-widest disabled:opacity-40 transition-all shadow-lg active:scale-95 text-white py-3.5"
                            >
                                GỬI LỆNH
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;