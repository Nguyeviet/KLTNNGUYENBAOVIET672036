import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';

// IMPORT DUY NHẤT 1 LẦN - CÓ ĐỦ CÁC ICON ĐỂ TRÁNH TRẮNG TRANG
import { 
    Home as HomeIcon, Book, FileText, Sparkles, Star,
    PlayCircle, User, LogOut, ChevronRight, BookOpen, Heart, 
    CheckCircle, Search, CreditCard, UserCheck, Users, MessageSquare, 
    Clock, TrendingUp, LogIn 
} from 'lucide-react';

// IMPORT MODAL CHỮA LỖI LOGIC THANH TOÁN RE-CHECK
import EnrollmentModal from '../components/EnrollmentModal';

const Home = () => {
    const [courses, setCourses] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [user, setUser] = useState(null);
    const navigate = useNavigate(); 
    const [activeTab, setActiveTab] = useState('home'); 
    const [viewAllFree, setViewAllFree] = useState(false);
    const [globalSearch, setGlobalSearch] = useState('');
    const [selectedImage, setSelectedImage] = useState(null); // Lưu file để hiển thị preview nếu muốn
    const [imageBase64, setImageBase64] = useState(""); // Chuỗi base64 để gửi sang PHP
    
    // --- KHAI BÁO CHUẨN ĐỒNG BỘ CÁC BIẾN STATE CỦA AI ---
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiResponse, setAiResponse] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false); // Viết thường chữ i ở 'is' chuẩn đét

    // STATES QUẢN LÝ ĐÓNG MỞ MODAL VÀ ĐỒNG BỘ KHÓA HỌC DUYỆT
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedCourseToEnroll, setSelectedCourseToEnroll] = useState(null);

    // 💡 HÀM KIỂM TRA TRẠNG THÁI ĐĂNG KÝ THÔNG MINH TRƯỚC KHI CHO VÀO LỚP
   const handleCourseClick = async (course) => {
    if (!user || !user.id) {
        alert("Vui lòng đăng nhập để thực hiện tính năng này!");
        navigate('/login');
        return;
    }

    try {
        console.log("Đang kiểm tra trạng thái khóa học:", course.id);
        
        // Gọi API với URL encode chuẩn để tránh lỗi ký tự
        const res = await api.get(`controllers/check_enrollment_status.php`, {
            params: {
                student_id: user.id,
                course_id: course.id
            }
        });

        // Kiểm tra data trả về
        const status = res.data.status ? String(res.data.status).toLowerCase() : 'none';

        if (status === 'active' || status === 'approved' || status === '0') {
            navigate(`/learning/${course.id}`);
        } else {
            setSelectedCourseToEnroll(course);
            setIsModalOpen(true);
        }
    } catch (err) {
        console.error("Lỗi chi tiết:", err.response ? err.response.data : err.message);
        alert("Lỗi kết nối kiểm tra dữ liệu! Hãy kiểm tra file PHP API.");
    }


        try {
            // Gọi API kiểm tra xem sinh viên đã đóng tiền và được Admin duyệt chưa
            const res = await api.get(`controllers/check_enrollment_status.php?student_id=${user.id}&course_id=${course.id}`);
            
            // Ép kiểu về chữ thường để so sánh an toàn tuyệt đối
            const status = String(res.data.status).toLowerCase(); 

            // 💡 SỬA ĐÚNG DÒNG NÀY: Chấp nhận cả 'approved' và 'active'
            if (status === 'approved' || status === 'active') {
                // ✅ ĐÃ DUYỆT (hoặc Active trong DB) -> CHO THẲNG VÀO TRANG HỌC VIDEO NỘI DUNG, BYPASS MODAL QR
                navigate(`/learning/${course.id}`);
            } else {
                // ❌ CHƯA MUA HOẶC ĐANG CHỜ CHẤP THUẬN -> BẬT MODAL QUÉT QR / MÀN HÌNH CHỜ XOAY VÒNG
                setSelectedCourseToEnroll(course);
                setIsModalOpen(true);
            }
        } catch (err) {
            console.error("Lỗi check trạng thái đăng ký học viên:", err);
            alert("Lỗi kết nối kiểm tra dữ liệu trạng thái lớp học!");
        }
    };

    // 💡 HÀM XỬ LÝ SEARCH CHẶN HOÀN TOÀN BỊ BAY VỀ TRANG CHỦ KHI ENTER
    const handleGlobalSearch = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); // Chặn hành động reload trang mặc định của trình duyệt
            e.stopPropagation(); // Ngăn sự kiện bị nổi bọt gây lỗi layout
            console.log("Đang lọc từ khóa tại chỗ:", globalSearch.trim());
        }
    };

    //Hàm xử lý ảnh 
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(URL.createObjectURL(file)); // Để làm ảnh preview nhỏ nhỏ trên ô chat
            
            const reader = new FileReader();
            reader.onloadend = () => {
                // Lấy chuỗi mã hóa base64 sạch (bỏ phần data:image/jpeg;base64,)
                const base64String = reader.result.split(',')[1];
                setImageBase64(base64String);
            };
            reader.readAsDataURL(file);
        }
    };

    const askStudentAI = async () => {
        if (!aiPrompt.trim() && !imageBase64) return;
        setIsAiLoading(true);
        setAiResponse("");
        try {
            // Gửi cả prompt chữ và chuỗi ảnh base64 sang cho file PHP xử lý
            const res = await api.post('controllers/gemini_chat.php', { 
                prompt: aiPrompt,
                image: imageBase64 // Truyền thêm chuỗi ảnh
            });
            
            if (res.data.success && res.data.reply) {
                setAiResponse(res.data.reply);
            } else if (res.data.candidates) {
                setAiResponse(res.data.candidates[0].content.parts[0].text);
            } else {
                setAiResponse("AI báo lỗi: " + (res.data.error || "Không xác định"));
            }
        } catch (err) { 
            setAiResponse("Lỗi kết nối AI!"); 
        } finally {
            setIsAiLoading(false);
            // Gửi xong thì xóa ảnh cũ đi cho lượt chat tiếp theo
            setImageBase64("");
            setSelectedImage(null);
        }
    };

    // 1. DỮ LIỆU 6 VIDEO BÀI GIẢNG GỐC CỦA VIỆT
    const freeVideos = [
        { id: 1, title: "Lộ trình học Tiếng Trung 2026", url: "https://www.youtube.com/embed/M_rJb20HHzE", desc: "Bí kíp chinh phục HSK 4 từ con số 0 dành riêng cho sinh viên kỹ thuật." },
        { id: 2, title: "Cơ bản về AI cho người mới", url: "https://www.youtube.com/embed/TyP_vPh0kQI", desc: "Làm chủ công cụ AI để tối ưu hóa thời gian làm đồ án tốt nghiệp." },
        { id: 3, title: "Hướng dẫn làm đồ án VNUA", url: "https://www.youtube.com/embed/kwYK0vBxuLo", desc: "Quy trình chuẩn từ chọn đề tài đến khi bảo vệ trước hội đồng điểm A." },
        { id: 4, title: "Kỹ thuật Web hiện đại", url: "https://www.youtube.com/embed/xioxrWXR1Q0", desc: "Học React và Tailwind CSS theo tiêu chuẩn công nghiệp 2026." },
        { id: 5, title: "Tiếng Anh chuyên ngành IT", url: "https://www.youtube.com/embed/9yXkZQQ5J1M", desc: "Nâng tầm kỹ năng đọc hiểu tài liệu và giao tiếp Global." },
        { id: 6, title: "Kỹ năng mềm cho sinh viên", url: "https://www.youtube.com/embed/XuVMxSIwV1g", desc: "Quản lý thời gian và cách tạo Profile ấn tượng với nhà tuyển dụng." },
    ];

    // 2. ĐỘI NGŨ GIẢNG VIÊN
    const teachers = [
        { id: 1, name: "Thầy Ngô Công Thắng", role: "Trưởng bộ môn CNTT", img: "https://i.pravatar.cc/150?u=thang", bio: "Hơn 15 năm kinh nghiệm dẫn dắt các thế hệ sinh viên phần mềm VNUA." },
        { id: 2, name: "Cô Phạm Hồng Nhung", role: "Giáo viên Toán - VNUA", img: "https://i.pravatar.cc/150?u=nhung", bio: "Phương pháp giải nhanh, giúp sinh viên nắm vững kiến thức nền tảng." },
        { id: 3, name: "Thầy Vũ Văn Tám", role: "Giảng viên Hệ thống thông tin", img: "https://i.pravatar.cc/150?u=tam", bio: "Tận tâm hỗ trợ sinh viên trong các đề tài nghiên cứu khoa học." },
        { id: 4, name: "Kỹ sư Bảo Việt", role: "Fullstack Developer", img: "https://i.pravatar.cc/150?u=viet", bio: "Người sáng lập Smart Learning, đam mê giải pháp công nghệ giáo dục." },
    ];

    useEffect(() => {
        const savedUser = JSON.parse(localStorage.getItem('user'));
        if (savedUser) {
            setUser(savedUser);
        }
        fetchCourses();
    }, []);

    useEffect(() => {
        if (activeTab === 'quizzes') fetchQuizzes();
    }, [activeTab]);

    const fetchHomeCourses = async () => {
    try {
        // Gọi API lấy danh sách khóa học (nhánh else không cần truyền role/user_id phức tạp)
        const res = await api.get('controllers/get_all_courses.php');
        
        // Vì file get_all_courses.php mới đã trả về mảng trực tiếp, ta ép kiểu mảng để map dữ liệu
        setCourses(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Lỗi tải khóa học trang chủ:", err);
        }
    };

    const fetchQuizzes = async () => {
        try {
            const res = await api.get('controllers/get_quizzes.php');
            setQuizzes(res.data);
        } catch (err) { console.error("Lỗi trắc nghiệm:", err); }
    };
    
    const handleLogout = () => { localStorage.clear(); setUser(null); navigate('/login'); };

    const VideoItem = ({ video, index }) => (
        <div className="group bg-white rounded-[3rem] p-5 shadow-sm border border-gray-100 hover:shadow-2xl transition-all duration-500 flex flex-col h-full text-left">
            <div className="aspect-video rounded-[2rem] overflow-hidden shadow-lg border-2 border-white mb-6">
                <iframe className="w-full h-full" src={video.url} title={video.title} frameBorder="0" allowFullScreen></iframe>
            </div>
            <div className="px-2 space-y-3 flex-1 flex flex-col">
                <h4 className="font-black text-lg text-gray-800 group-hover:text-blue-600 transition truncate italic uppercase tracking-tighter">{index}. {video.title}</h4>
                <p className="text-gray-400 text-[11px] font-medium line-clamp-2 italic leading-relaxed">{video.desc}</p>
                <button className="flex items-center gap-1 text-blue-500 font-black text-[9px] uppercase tracking-widest hover:gap-3 transition-all mt-auto pt-2">Khám phá ngay <ChevronRight size={14} /></button>
            </div>
        </div>
    );

    const renderContent = () => {
        if (viewAllFree && activeTab === 'home') {
            return (
                <div className="space-y-12 animate-in zoom-in duration-500 pb-20">
                    <button onClick={() => setViewAllFree(false)} className="text-blue-600 font-black hover:underline italic mb-6 uppercase text-xs tracking-widest">← Quay lại trang chủ</button>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">{freeVideos.map((v, i) => <VideoItem key={v.id} video={v} index={i + 1} />)}</div>
                </div>
            );
        }

        switch (activeTab) {
            case 'home':
                return (
                    <div className="space-y-32 animate-in fade-in duration-700">
                        {/* HERO */}
                        <section className="bg-white p-12 rounded-[4rem] shadow-2xl border border-blue-50 flex flex-col lg:flex-row gap-16 items-center">
                            <div className="lg:w-1/2 space-y-8 text-left">
                                <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-600 px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest italic"><Sparkles size={14} /> Smart Learning 2026</div>
                                <h2 className="text-6xl font-black text-gray-800 leading-[1.05] italic tracking-tighter">Đánh thức <span className="text-blue-600">Tiềm năng</span> <br /> Làm chủ tương lai.</h2>
                                <button onClick={() => setActiveTab('courses')} className="bg-blue-600 text-white px-12 py-5 rounded-[2rem] font-black text-xs shadow-xl shadow-blue-200 hover:scale-105 transition-all uppercase tracking-widest block mr-auto">Bắt đầu ngay</button>
                            </div>
                            <div className="lg:w-1/2 w-full aspect-video bg-gray-900 rounded-[3.5rem] overflow-hidden shadow-2xl ring-[12px] ring-blue-50/50">
                                <iframe className="w-full h-full" src="https://www.youtube.com/embed/M_rJb20HHzE" title="Intro" frameBorder="0" allowFullScreen></iframe>
                            </div>
                        </section>

                        {/* VIDEOS */}
                        <section>
                            <div className="flex justify-between items-end mb-16 text-left">
                                <div>
                                    <h3 className="text-3xl font-black text-gray-800 italic uppercase tracking-tighter">Bài giảng video miễn phí</h3>
                                    <p className="text-gray-400 font-bold mt-2 italic text-[10px] uppercase tracking-widest">Học tập không giới hạn cho sinh viên 2026</p>
                                </div>
                                <button onClick={() => setViewAllFree(true)} className="text-blue-600 font-black text-xs hover:underline italic uppercase tracking-widest">Xem tất cả →</button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">{freeVideos.map((v, i) => <VideoItem key={v.id} video={v} index={i + 1} />)}</div>
                        </section>

                        {/* 4 BƯỚC THAM GIA */}
                        <section className="text-center space-y-16">
                            <h3 className="text-3xl font-black text-gray-800 italic uppercase tracking-tighter">Tham gia dễ dàng với <span className="text-blue-600">4 bước</span></h3>
                            <div className="grid grid-cols-1 md:grid-cols-4 border border-gray-100 rounded-[3rem] overflow-hidden shadow-2xl bg-white italic">
                                {[
                                    { s: "Bước 1", t: "Chọn khóa học", i: <Search size={22}/>, c: "bg-yellow-400" },
                                    { s: "Bước 2", t: "Học thử miễn phí", i: <PlayCircle size={22}/>, c: "bg-orange-500" },
                                    { s: "Bước 3", t: "Nộp học phí", i: <CreditCard size={22}/>, c: "bg-cyan-400" },
                                    { s: "Bước 4", t: "Vào học", i: <UserCheck size={22}/>, c: "bg-blue-600" },
                                ].map((item, i) => (
                                    <div key={i} className="flex flex-col border-r border-gray-50 last:border-0 group cursor-pointer hover:bg-gray-50 transition-all">
                                        <div className={`${item.c} text-white py-5 font-black uppercase text-xs tracking-widest`}>{item.s}</div>
                                        <div className="p-10 flex flex-col items-center gap-4">
                                            <div className="text-gray-800 group-hover:scale-110 transition-transform">{item.i}</div>
                                            <span className="font-black text-gray-600 uppercase text-[10px] tracking-widest">{item.t}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* STATS */}
                        <section className="bg-blue-600 -mx-10 py-20 px-10 grid grid-cols-2 md:grid-cols-4 gap-12 text-white italic text-center rounded-[4rem] shadow-3xl">
                            {[
                                { l: "Học sinh", v: "1.500.000+" }, { l: "Giáo viên", v: "500+" },
                                { l: "Bài giảng", v: "50.000+" }, { l: "Câu hỏi", v: "350.000+" },
                            ].map((s, i) => (
                                <div key={i} className="space-y-4">
                                    <h4 className="text-5xl font-black tracking-tighter">{s.v}</h4>
                                    <div className="uppercase font-black text-xs tracking-widest text-blue-100">{s.l}</div>
                                </div>
                            ))}
                        </section>

                        {/* TEACHERS */}
                        <section className="py-10">
                            <div className="text-center mb-20 space-y-4 text-left">
                                <h3 className="text-4xl font-black text-gray-800 italic uppercase tracking-tighter text-center">Đội ngũ giảng viên</h3>
                                <div className="w-24 h-1.5 bg-orange-500 mx-auto rounded-full"></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                                {teachers.map((t) => (
                                    <div key={t.id} className="group bg-white p-10 rounded-[3.5rem] border border-gray-50 shadow-lg hover:shadow-blue-100 transition-all text-center flex flex-col items-center hover:-translate-y-2">
                                        <div className="w-28 h-28 mb-8 rounded-full overflow-hidden ring-4 ring-blue-50 group-hover:ring-blue-600 transition-all shadow-xl">
                                            <img src={t.img} alt={t.name} className="w-full h-full object-cover scale-105 transition-all" />
                                        </div>
                                        <h4 className="font-black text-blue-600 uppercase italic text-sm mb-2">{t.name}</h4>
                                        <p className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-6 h-8">{t.role}</p>
                                        <p className="text-gray-500 text-[11px] font-medium italic line-clamp-4 leading-relaxed">{t.bio}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                );

            case 'courses':
                return (
                    <div className="space-y-16 animate-in fade-in duration-700">
                        {/* BANNER KHÓA HỌC */}
                        <section className="bg-gradient-to-r from-blue-600 to-indigo-700 p-12 rounded-[4rem] text-white shadow-2xl flex flex-col md:flex-row items-center gap-10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
                            <div className="md:w-2/3 space-y-6 text-left relative z-10">
                                <div className="inline-flex items-center gap-2 bg-white/20 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase italic tracking-widest">
                                    <Sparkles size={14} /> Kho tàng kiến thức VNUA
                                </div>
                                <h2 className="text-5xl font-black italic tracking-tighter leading-tight">Làm chủ kỹ năng <br /> Bứt phá tương lai 4.0</h2>
                                <p className="text-blue-100 font-bold italic text-lg max-w-xl">Hệ thống học tập thông minh tích hợp AI hỗ trợ sinh viên chinh phục mọi đỉnh cao tri thức.</p>
                            </div>
                            <div className="md:w-1/3 text-center relative z-10">
                                <BookOpen size={100} className="mx-auto opacity-30 mb-4 animate-pulse" />
                                <button className="bg-white text-blue-600 px-10 py-4 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 transition-all">Khám phá ngay</button>
                            </div>
                        </section>

                        {/* LƯỚI KHÓA HỌC TÍCH HỢP BỘ LỌC TÌM KIẾM TOÀN CỤC */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                            {courses.filter(course => 
                                course.title.toLowerCase().includes(globalSearch.toLowerCase())
                            ).length > 0 ? (
                                courses
                                    .filter(course => course.title.toLowerCase().includes(globalSearch.toLowerCase()))
                                    .map((course) => (
                                        <div key={course.id} className="group bg-white rounded-[3rem] border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 flex flex-col overflow-hidden relative">
                                            <div className="aspect-[4/3] relative overflow-hidden bg-gray-100">
                                                <img src={course.thumbnail || 'https://picsum.photos/400/300'} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt="" />
                                                <div className="absolute top-5 left-5"><span className="bg-orange-500 text-white text-[8px] font-black px-3 py-1 rounded-full uppercase italic shadow-lg">Hot</span></div>
                                            </div>
                                            <div className="p-8 flex flex-col flex-1 text-left">
                                                <div className="flex justify-between items-center mb-4">
                                                    <span className="text-[9px] font-black text-blue-500 uppercase bg-blue-50 px-3 py-1 rounded-lg italic">VNUA Elite</span>
                                                    <div className="flex text-orange-400 gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} size={10} fill="currentColor" />)}</div>
                                                </div>
                                                <h4 className="font-black text-gray-800 text-xl line-clamp-2 h-14 mb-8 uppercase italic leading-tight tracking-tighter">{course.title}</h4>
                                                <div className="mt-auto pt-8 border-t border-gray-50 flex items-center justify-between">
                                                    <div className="text-left space-y-1">
                                                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Thành viên:</p>
                                                        <div className="flex items-center gap-2 text-slate-500 font-medium text-xs">
                                                            <span>👥 THÀNH VIÊN:</span>
                                                            <span className="font-bold text-blue-600">
                                                                {c.member_count && Number(c.member_count) > 0 
                                                                    ? `${c.member_count} học viên` 
                                                                    : 'Mới mở'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {/* 💡 SỬA NÚT BẤM KÍCH HOẠT HÀM ĐIỀU HƯỚNG/THANH TOÁN THÔNG MINH */}
                                                    <button onClick={() => handleCourseClick(course)} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-100">Vào học</button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                            ) : (
                                <div className="col-span-full text-center text-gray-400 italic font-bold py-16 bg-white rounded-[3rem] border border-gray-100/80 shadow-inner">
                                    <p className="text-4xl mb-2">💡</p>
                                    <p className="uppercase text-xs tracking-widest">Không tìm thấy khóa học nào khớp với từ khóa!</p>
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'quizzes':
                return (
                    <div className="space-y-12 animate-in fade-in duration-700 min-h-[40vh]">
                        {quizzes.filter(quiz => 
                            quiz.title.toLowerCase().includes(globalSearch.toLowerCase())
                        ).length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                                {quizzes
                                    .filter(quiz => quiz.title.toLowerCase().includes(globalSearch.toLowerCase()))
                                    .map((quiz) => (
                                        <div key={quiz.id} className="bg-white p-10 rounded-[3.5rem] shadow-xl border border-gray-100 hover:-translate-y-2 transition-all group text-left">
                                            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-8">
                                                <FileText size={32} />
                                            </div>
                                            <h4 className="text-2xl font-black text-gray-800 italic uppercase tracking-tighter mb-4">{quiz.title}</h4>
                                            <div className="flex items-center gap-4 text-gray-400 font-bold text-xs mb-8">
                                                <span className="flex items-center gap-1"><Clock size={14}/> {quiz.time_limit} Phút</span>
                                            </div>
                                            <button onClick={() => navigate(`/take-quiz/${quiz.id}`)} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-100 transition-all hover:scale-105">Bắt đầu thi</button>
                                        </div>
                                    ))}
                            </div>
                        ) : (
                            <div className="p-20 text-center bg-white rounded-[4rem] shadow-xl border border-gray-100">
                                <p className="text-5xl mb-4">💡</p>
                                <p className="text-gray-400 font-black italic uppercase tracking-widest text-xs">Không tìm thấy bài trắc nghiệm nào trùng khớp!</p>
                            </div>
                        )}
                    </div>
                );

            case 'ai-assistant':
                return (
                    <div className="max-w-4xl mx-auto bg-white p-10 rounded-[3.5rem] shadow-2xl border border-gray-100 flex flex-col min-h-[550px] text-left relative overflow-hidden animate-in zoom-in-95 duration-500">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                        
                        <div className="flex items-center gap-4 mb-8">
                            <span className="p-4 bg-blue-600 text-white rounded-3xl shadow-lg shadow-blue-500/30 text-2xl">✨</span>
                            <div>
                                <h3 className="text-3xl font-black text-gray-800 italic uppercase tracking-tighter">Trợ lý AI thông minh</h3>
                                <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Học tập hiệu quả hơn cùng mô hình Gemini Pro 1.5</p>
                            </div>
                        </div>

                        <div className="flex-1 border border-gray-100 rounded-[2.5rem] p-8 bg-gray-50/50 mb-6 overflow-y-auto max-h-[350px] shadow-inner">
                            {isAiLoading ? (
                                <div className="flex flex-col items-center justify-center h-full py-12">
                                    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                                    <p className="text-blue-600 font-black uppercase text-xs tracking-widest animate-pulse">AI đang phân tích kiến thức khóa học...</p>
                                </div>
                            ) : (
                                <div className="whitespace-pre-wrap leading-relaxed text-gray-700 font-medium text-sm">
                                    {aiResponse ? (
                                        <div className="space-y-6">
                                            <div className="bg-blue-600 text-white p-5 rounded-3xl rounded-tr-none max-w-[80%] ml-auto text-left shadow-md">
                                                <p className="text-[10px] font-black uppercase tracking-wider mb-1 opacity-70">Câu hỏi của bạn:</p>
                                                <p className="font-bold">{aiPrompt}</p>
                                            </div>
                                            <div className="bg-white border border-gray-100 p-6 rounded-3xl rounded-tl-none max-w-[90%] shadow-sm border-l-4 border-l-blue-600 text-left">
                                                <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Phản hồi từ Trợ lý Smart Learning:</p>
                                                <p className="text-gray-700 font-semibold leading-relaxed">{aiResponse}</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center text-gray-400 py-16 font-bold italic">
                                            <p className="text-4xl mb-3">💬</p>
                                            <p>Chào {user?.username || "bạn học viên"}! Nhập câu hỏi về bài giảng, từ vựng hoặc đề trắc nghiệm để Trợ lý AI giải đáp ngay nhé!</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                       <div className="flex gap-4 bg-gray-50 p-2.5 rounded-full border border-gray-200/60 focus-within:border-blue-500/50 focus-within:bg-white transition-all shadow-inner items-center">
    
                            {/* 📎 NÚT CHỌN ẢNH SANG XỊN MỊN */}
                            <label className="cursor-pointer p-2 hover:bg-gray-200 rounded-full transition-all ml-2">
                                <span className="text-xl">📷</span>
                                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                            </label>

                            {selectedImage && (
                                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-gray-300">
                                    <img src={selectedImage} className="w-full h-full object-cover" />
                                    <button onClick={() => {setSelectedImage(null); setImageBase64("");}} className="absolute top-0 right-0 bg-red-500 text-white text-[8px] px-1 rounded-full">✕</button>
                                </div>
                            )}

                            <input 
                                className="flex-1 bg-transparent pl-2 pr-2 rounded-full outline-none text-gray-700 font-bold placeholder:text-gray-400 text-sm" 
                                placeholder={selectedImage ? "Nhập thêm yêu cầu (ví dụ: Giải bài này giúp em)..." : "Hỏi AI hoặc tải ảnh đề bài lên để giải..."} 
                                value={aiPrompt} 
                                onChange={(e) => setAiPrompt(e.target.value)} 
                                onKeyDown={(e) => e.key === 'Enter' && askStudentAI()} 
                            />
                            <button onClick={askStudentAI} className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-black text-[11px] uppercase tracking-widest transition-all shadow-md">
                                GỬI CÂU HỎI
                            </button>
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFDFF] font-sans">
            <nav className="bg-white/80 backdrop-blur-xl shadow-sm px-10 py-6 flex justify-between items-center sticky top-0 z-50 border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black italic text-xl shadow-lg shadow-blue-200">S</div>
                    <h1 className="text-2xl font-black text-gray-800 italic tracking-tighter uppercase">Smart Learning</h1>
                </div>
                
                <div className="flex items-center gap-4">
                    {/* 🛠️ BẢO VỆ TUYỆT ĐỐI: Dùng thẻ div bọc ngoài thay thế thẻ form ẩn để triệt tiêu lỗi F5 văng trang chủ */}
                    <div className="relative hidden md:block">
                        <input
                            type="text"
                            placeholder="Tìm khóa học, bài giảng..."
                            value={globalSearch}
                            onChange={(e) => setGlobalSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleGlobalSearch(e);
                                }
                            }}
                            className="w-56 focus:w-64 pl-10 pr-4 py-2 bg-gray-100 border border-gray-200 rounded-full text-xs font-bold text-gray-700 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-blue-500 transition-all duration-300 shadow-inner"
                        />
                        <span className="absolute left-3.5 top-2.5 text-gray-400 text-sm">🔍</span>
                    </div>

                    {user ? (
                        <>
                            <div className="hidden md:flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-full border border-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-widest"><User size={14}/> {user?.username}</div>
                            <button onClick={handleLogout} className="p-3 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl transition-all shadow-sm"><LogOut size={20} /></button>
                        </>
                    ) : (
                        <button onClick={() => navigate('/login')} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-100 hover:scale-105 transition-all">
                            <LogIn size={16}/> Đăng nhập
                        </button>
                    )}
                </div>
            </nav>

            {/* THANH THỰC ĐƠN ĐIỀU HƯỚNG TABS */}
            <div className="flex justify-center mt-10 mb-20 px-4">
                <div className="bg-white p-2.5 rounded-[3rem] shadow-2xl border border-gray-100 flex flex-wrap justify-center gap-3">
                    {[
                        {id:'home', label:'Trang chủ', icon:<HomeIcon size={18}/>}, 
                        {id:'courses', label:'Khóa học', icon:<Book size={18}/>}, 
                        {id:'quizzes', label:'Trắc nghiệm', icon:<FileText size={18}/>}, 
                        {id:'ai-assistant', label:'Trợ lý AI', icon:<Sparkles size={18}/>}
                    ].map(tab => (
                        <button key={tab.id} onClick={() => { setActiveTab(tab.id); setViewAllFree(false); }} className={`flex items-center gap-3 px-10 py-5 rounded-[2.5rem] font-black text-[11px] transition-all uppercase tracking-widest ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-xl scale-105' : 'text-gray-400 hover:bg-gray-50'}`}>{tab.icon} {tab.label}</button>
                    ))}
                </div>
            </div>

            <main className="max-w-[1550px] mx-auto px-10 min-h-[60vh] pb-20">{renderContent()}</main>

            <footer className="bg-[#0A0D14] text-white rounded-t-[5rem] p-20 mt-40 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-16 relative z-10 px-10 text-left">
                    <div className="space-y-6"><h2 className="text-3xl font-black italic tracking-tighter">Smart Learning.</h2><p className="text-gray-500 text-sm font-bold italic uppercase tracking-widest">Kiến tạo tương lai sinh viên VNUA 2026.</p></div>
                    <div className="space-y-6"><h4 className="text-xs font-black uppercase tracking-[0.3em] text-blue-500 italic">Hỗ trợ</h4><ul className="space-y-4 text-xs font-black text-gray-400 uppercase tracking-widest"><li>Giảng viên</li><li>Khóa học</li></ul></div>
                    <div className="space-y-6"><h4 className="text-xs font-black uppercase tracking-[0.3em] text-blue-500 italic">Liên hệ</h4><ul className="space-y-4 text-xs text-gray-400 font-black uppercase tracking-widest"><li>baoviet1310@gmail.com</li><li>0978 869 450</li></ul></div>
                    <div className="space-y-6 text-left"><h4 className="text-xs font-black uppercase tracking-[0.3em] text-blue-500 italic">Thành viên</h4><div className="flex gap-4"><div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all cursor-pointer"><Sparkles size={18}/></div></div></div>
                </div>
                <div className="mt-20 pt-8 border-t border-white/5 text-center px-10 flex flex-col md:flex-row justify-between items-center gap-6 text-[10px] font-black text-gray-600 uppercase tracking-widest italic">
                    <p>© 2026 Designed & Built by <span className="text-white underline decoration-blue-600 decoration-2 underline-offset-4">Nguyễn Bảo Việt (Việt Cris)</span></p>
                    <div className="flex items-center gap-2">Built with <Heart size={14} className="text-red-500 fill-red-500 animate-pulse" /></div>
                </div>
            </footer>

            {/* 💡 RENDER MODAL QUÉT QR VÀ MÀN HÌNH CHỜ Ở ĐÂY KHI CÓ YÊU CẦU */}
            {isModalOpen && selectedCourseToEnroll && user && (
                <EnrollmentModal
                    isOpen={isModalOpen}
                    course={selectedCourseToEnroll}
                    userId={user.id}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        // Callback dọn dẹp khi cần re-fetch dữ liệu cha
                    }}
                />
            )}
        </div>
    );
};

export default Home;
