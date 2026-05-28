import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Lock, PlayCircle, BookOpen, MessageSquare, ShieldAlert } from 'lucide-react';
import QuizModal from '../components/QuizModal';
import EnrollmentModal from '../components/EnrollmentModal';

const LearningPage = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();
    
    // --- STATE QUẢN LÝ DỮ LIỆU ---
    const [lessons, setLessons] = useState([]);
    const [currentLesson, setCurrentLesson] = useState(null);
    const [courseInfo, setCourseInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);

    // --- STATE QUẢN LÝ QUYỀN TRUY CẬP (QUAN TRỌNG) ---
    const [isEnrolled, setIsEnrolled] = useState(false); // true nếu Admin đã duyệt 'active'
    // --- STATE QUẢN LÝ MODAL ---
    const [showQuiz, setShowQuiz] = useState(false);
    const [activeQuizId, setActiveQuizId] = useState(null);
    const [showEnrollModal, setShowEnrollModal] = useState(false);
      const [searchTerm, setSearchTerm] = useState('');
useEffect(() => {
    const savedUser = JSON.parse(localStorage.getItem('user'));
    if (!savedUser) {
        navigate('/login');
        return;
    }
    setUser(savedUser);
    
    // Gọi lần đầu
    initPage(savedUser.id);

    // 💡 GIẢI PHÁP: Lắng nghe sự kiện quay lại trang (focus)
    const handleFocus = () => initPage(savedUser.id);
    window.addEventListener('focus', handleFocus);

    // Vẫn giữ interval để cập nhật realtime
    const interval = setInterval(() => {
        initPage(savedUser.id, false); // false để không hiện loading spinner
    }, 3000);

    return () => {
        clearInterval(interval);
        window.removeEventListener('focus', handleFocus);
    };
}, [courseId]);
    // HÀM KHỞI TẠO: Kiểm tra quyền và tải dữ liệu từ Backend
    const initPage = async (userId, isInitial = true) => {
    if (isInitial) setLoading(true); 
    
    try {
        // Thêm tham số _t=${Date.now()} vào URL để trình duyệt KHÔNG ĐƯỢC CACHE kết quả
        const res = await api.get(`controllers/get_lessons.php?course_id=${courseId}&user_id=${userId}&role=student&_t=${Date.now()}`);
        
        if (res.data.status === 'success') {
            setIsEnrolled(true); // Ép trạng thái thành true
            setLessons(res.data.data);
        } else {
            setIsEnrolled(false);
            const detailRes = await api.get(`controllers/get_course_detail.php?id=${courseId}`);
            setCourseInfo(detailRes.data);
        }
    } catch (err) {
        console.error("Lỗi:", err);
    } finally {
        if (isInitial) setLoading(false);
    }
};

    const handleLessonClick = (lesson) => {
        if (lesson.is_locked) {
            setActiveQuizId(lesson.required_quiz_id);
            setShowQuiz(true);
        } else {
            setCurrentLesson(lesson);
        }
    };

    if (loading) return (
        <div className="h-screen flex flex-col items-center justify-center bg-gray-50">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="font-bold italic text-blue-600 uppercase tracking-widest text-xs">
                Đang xác thực quyền truy cập cho {user?.username}...
            </p>
        </div>
    );

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden">
            
            {/* --- LOGIC HIỂN THỊ CHÍNH --- */}
            {isEnrolled ? (
                <>
                    {/* CASE: ĐÃ ĐƯỢC DUYỆT (Giao diện lớp học) */}
                    <div className="flex-1 flex flex-col p-6 overflow-y-auto">
                        {lessons.length > 0 ? (
                            <>
                                {/* Khu vực Video */}
                                <div className="aspect-video bg-black rounded-[2.5rem] overflow-hidden shadow-2xl relative border-8 border-white">
                                    {currentLesson ? (
                                        <iframe 
                                            className="w-full h-full"
                                            src={currentLesson.video_url.replace("watch?v=", "embed/")}
                                            title="Video bài học" frameBorder="0" allowFullScreen
                                        ></iframe>
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-white italic bg-gray-900 text-xl font-black uppercase">
                                            Chọn bài học để bắt đầu!
                                        </div>
                                    )}
                                </div>
                                
                                <div className="mt-8 bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 text-left">
                                    <h2 className="text-4xl font-black text-gray-800 tracking-tighter uppercase italic">
                                        {currentLesson?.title || "Chào mừng Bạn!"}
                                    </h2>
                                    <p className="text-blue-600 font-bold mt-4 tracking-widest uppercase text-xs italic">
                                        Khóa học độc quyền dành riêng cho bạn 
                                    </p>
                                </div>
                            </>
                        ) : (
                            /* Trường hợp: Đã duyệt nhưng Admin chưa thêm bài giảng nào */
                            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 italic font-bold">
                                <p className="text-5xl mb-4">📂</p>
                                <p>Khóa học này hiện chưa có bài giảng.</p>
                                <p className="text-xs uppercase mt-2">Quyền hãy đợi Giảng viên cập nhật nội dung nhé!</p>
                            </div>
                        )}
                    </div>

                    {/* Sidebar Danh sách bài học */}
             {/* Sidebar Danh sách bài học */}
            <div className="w-[450px] bg-white border-l border-gray-100 flex flex-col shadow-xl">
                <div className="p-8 border-b border-gray-50 bg-gray-50/50">
                    <h3 className="text-2xl font-black text-blue-600 flex items-center gap-3 italic tracking-tight uppercase">
                        <BookOpen size={28} /> Nội dung khóa học
                    </h3>
                </div>

                {/* 🔍 Ô TÌM KIẾM NHANH BÀI GIẢNG */}
                <div className="px-6 pt-4">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Tìm nhanh tên bài giảng..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-bold text-gray-700"
                        />
                        <span className="absolute left-3.5 top-3.5 text-gray-400 text-sm">🔍</span>
                        {searchTerm && (
                            <button 
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600 text-xs font-black bg-gray-200 hover:bg-gray-300 w-5 h-5 rounded-full flex items-center justify-center transition-all"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                {/* Khu vực danh sách bài học đã được lọc theo từ khóa */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {lessons.filter(lesson => 
                        lesson.title.toLowerCase().includes(searchTerm.toLowerCase())
                    ).length > 0 ? (
                        lessons
                            .filter(lesson => lesson.title.toLowerCase().includes(searchTerm.toLowerCase()))
                            .map((lesson, index) => (
                                <div 
                                    key={lesson.id}
                                    onClick={() => handleLessonClick(lesson)}
                                    className={`p-5 rounded-[1.5rem] border-2 transition-all flex items-center justify-between group ${
                                        lesson.is_locked 
                                        ? 'bg-gray-50 border-transparent opacity-50 cursor-not-allowed' 
                                        : 'bg-white border-blue-50 hover:border-blue-400 cursor-pointer shadow-sm'
                                    } ${currentLesson?.id === lesson.id ? 'border-blue-600 bg-blue-50/50 shadow-md scale-[1.02]' : ''}`}
                                variable_index={index}>
                                    <div className="flex items-center gap-4">
                                        <span className={`text-sm font-black ${currentLesson?.id === lesson.id ? 'text-blue-600' : 'text-gray-300'}`}>
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <span className={`font-bold text-lg ${lesson.is_locked ? 'text-gray-400' : 'text-gray-700'}`}>
                                            {lesson.title}
                                        </span>
                                    </div>
                                    {lesson.is_locked ? (
                                        <Lock size={20} className="text-red-400" />
                                    ) : (
                                        <PlayCircle size={22} className={`${currentLesson?.id === lesson.id ? 'text-blue-600' : 'text-green-500'}`} />
                                    )}
                                </div>
                            ))
                    ) : (
                        /* Hiển thị trạng thái trống khi tìm không thấy kết quả */
                        <div className="text-center text-gray-400 italic font-bold text-sm py-12">
                            <p className="text-3xl mb-2">💡</p>
                            <p>Không thấy bài giảng nào trùng khớp!</p>
                        </div>
                    )}
                </div>
            </div>
                </>
            ) : (
                /* CASE: CHƯA THANH TOÁN HOẶC CHỜ DUYỆT (Màn hình khóa) */
                <div className="flex-1 flex flex-col items-center justify-center bg-gray-50">
                    <div className="bg-white p-16 rounded-[4rem] shadow-2xl text-center border border-gray-100 max-w-lg animate-in fade-in zoom-in duration-500">
                        <div className="bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                            <ShieldAlert size={48} className="text-blue-600" />
                        </div>
                        <h2 className="text-3xl font-black uppercase italic tracking-tighter text-gray-800">Nội dung đã bị khóa</h2>
                        <p className="text-gray-500 mt-6 font-bold leading-relaxed italic">
                            Quyền ơi, Bạn cần hoàn tất đăng ký khóa học này để mở khóa toàn bộ bài giảng và Video dành riêng cho sinh viên nhé!
                        </p>
                        <button 
                            onClick={() => setShowEnrollModal(true)} 
                            className="mt-10 bg-blue-600 text-white px-12 py-5 rounded-[2rem] font-black uppercase tracking-widest hover:bg-blue-700 hover:scale-105 transition-all shadow-xl shadow-blue-200"
                        >
                            Mở khóa ngay - Thanh toán QR
                        </button>
                    </div>
                </div>
            )}

            {/* --- CÁC MODAL HỖ TRỢ --- */}

            <EnrollmentModal 
                isOpen={showEnrollModal}
                course={courseInfo} 
                userId={user?.id}
                onClose={() => navigate('/')} 
                onSuccess={() => {
                    setShowEnrollModal(false);
                    initPage(user.id); 
                }}
            />

            {showQuiz && (
                <QuizModal 
                    quizId={activeQuizId}
                    userId={user?.id}
                    courseId={courseId}
                    onSuccess={() => initPage(user.id)}
                    onClose={() => setShowQuiz(false)}
                />
            )}

            {/* Bong bóng Chat AI */}
            <button className="fixed bottom-10 right-10 bg-blue-600 text-white p-5 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all z-40">
                <MessageSquare size={30} />
            </button>
        </div>
    );
};

export default LearningPage;