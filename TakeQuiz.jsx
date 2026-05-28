import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Clock, CheckCircle, Home, ChevronRight, ChevronLeft, AlertCircle } from 'lucide-react';

const TakeQuiz = () => {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const [user] = useState(JSON.parse(localStorage.getItem('user')));

    const [questions, setQuestions] = useState([]);
    const [quizInfo, setQuizInfo] = useState(null);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [result, setResult] = useState(null);

    // --- 1. LOGIC NỘP BÀI ---
    const handleSubmit = useCallback(async () => {
        if (result) return; // Đã có kết quả thì không nộp nữa

        const formatted = Object.entries(answers).map(([id, choice]) => ({
            question_id: id,
            chosen: choice
        }));

        try {
            const res = await api.post('controllers/submit_quiz.php', {
                student_id: user.id,
                quiz_id: quizId,
                answers: formatted
            });

            if (res.data.status === "success") {
                setResult(res.data);
            }
        } catch (err) {
            console.error("Lỗi nộp bài:", err);
            alert("Có lỗi khi nộp bài Việt ơi!");
        }
    }, [answers, quizId, user?.id, result]);

    // --- 2. LOGIC FETCH DỮ LIỆU ---
    useEffect(() => {
        const fetchQuiz = async () => {
            try {
                const res = await api.get(`controllers/get_quiz_data.php?quiz_id=${quizId}`);
                if (res.data.status === "success") {
                    setQuizInfo(res.data.quiz_info);
                    setQuestions(res.data.questions);
                    // Set thời gian đếm ngược từ database
                    setTimeLeft(res.data.quiz_info.time_limit * 60);
                } else {
                    alert("Lỗi: " + res.data.message);
                    navigate('/'); // Quay về trang chủ nếu lỗi
                }
            } catch (err) {
                console.error("Lỗi API:", err);
                alert("Không kết nối được máy chủ!");
            }
        };
        fetchQuiz();
    }, [quizId, navigate]);

    // --- 3. LOGIC BỘ ĐẾM NGƯỢC (Chỉ chạy khi đã có dữ liệu) ---
    useEffect(() => {
        if (!quizInfo || result || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(); // Hết giờ tự nộp bài
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [quizInfo, result, handleSubmit, timeLeft]);

    // --- 4. GIAO DIỆN KẾT QUẢ CHI TIẾT (XANH/ĐỎ) ---
    if (result) return (
        <div className="min-h-screen bg-[#FDFDFF] p-10 font-sans animate-in fade-in duration-700">
            <div className="max-w-4xl mx-auto space-y-10">
                <div className="bg-white p-12 rounded-[4rem] shadow-2xl text-center space-y-6 border border-blue-50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16"></div>
                    <CheckCircle size={80} className="text-green-500 mx-auto relative z-10" />
                    <h2 className="text-5xl font-black italic uppercase tracking-tighter text-gray-800">
                        Kết quả: <span className="text-blue-600">{result.score}</span>/10
                    </h2>
                    <p className="text-gray-400 font-black uppercase tracking-[0.3em] text-xs italic">
                        Việt đã đúng {result.correct}/{result.total} câu
                    </p>
                </div>

                <div className="space-y-8">
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter text-gray-700 px-4 flex items-center gap-2">
                        <AlertCircle size={24} className="text-blue-500" /> Chi tiết bài làm
                    </h3>
                    
                    {result.details?.map((item, idx) => (
                        <div key={idx} className={`bg-white p-10 rounded-[3.5rem] shadow-xl border-l-[12px] transition-all ${item.is_correct ? 'border-green-500' : 'border-red-500'}`}>
                            <div className="flex justify-between items-center mb-6">
                                <span className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase italic ${item.is_correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                    {item.is_correct ? 'Chính xác' : 'Chưa đúng'}
                                </span>
                                <span className="text-gray-300 font-black italic text-sm">Câu {idx + 1}</span>
                            </div>
                            <h4 className="text-xl font-bold text-gray-800 mb-10 italic leading-snug">{item.question_text}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {['A', 'B', 'C', 'D'].map(opt => {
                                    const isUserChoice = item.user_chosen === opt;
                                    const isCorrectAns = item.correct_answer === opt;
                                    let boxStyle = "bg-gray-50 border-gray-50 text-gray-400";
                                    let iconStyle = "bg-white text-gray-300 border-gray-100";

                                    if (isCorrectAns) {
                                        boxStyle = "bg-green-50 border-green-200 text-green-700 ring-2 ring-green-500";
                                        iconStyle = "bg-green-500 text-white";
                                    } else if (isUserChoice && !item.is_correct) {
                                        boxStyle = "bg-red-50 border-red-200 text-red-700 ring-2 ring-red-500";
                                        iconStyle = "bg-red-500 text-white";
                                    }

                                    return (
                                        <div key={opt} className={`p-6 rounded-3xl border-2 flex items-center gap-4 font-bold text-sm ${boxStyle}`}>
                                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shadow-sm ${iconStyle}`}>{opt}</div>
                                            <span>{item.options[opt]}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                <button onClick={() => navigate('/')} className="w-full bg-blue-600 text-white py-6 rounded-[2.5rem] font-black uppercase text-sm tracking-widest shadow-2xl shadow-blue-100 hover:scale-[1.02] transition-all flex items-center justify-center gap-2">
                    <Home size={20} /> Quay lại trang chủ
                </button>
            </div>
        </div>
    );

    // Màn hình chờ
    if (!quizInfo) return <div className="p-20 text-center font-black text-gray-300 italic animate-pulse">ĐANG TẢI TRẬN ĐỊA...</div>;

    const q = questions[currentIdx];
    const isAnswered = !!answers[q?.id]; // Kiểm tra xem câu hiện tại đã làm chưa

    return (
        <div className="min-h-screen bg-[#FDFDFF] p-10 font-sans">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Header Timer */}
                <div className="bg-white p-8 rounded-[3rem] shadow-xl flex justify-between items-center border border-blue-50">
                    <h3 className="text-xl font-black italic uppercase tracking-tighter">{quizInfo.title}</h3>
                    <div className="bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-black text-lg flex items-center gap-2">
                        <Clock size={20}/> 
                        <span>{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
                    </div>
                </div>

                {/* Câu hỏi */}
                <div className="bg-white p-12 rounded-[4rem] shadow-2xl border border-gray-100 relative overflow-hidden min-h-[400px]">
                    <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
                    <p className="text-blue-600 font-black text-[10px] uppercase mb-6 tracking-widest">Câu hỏi {currentIdx + 1} / {questions.length}</p>
                    <h4 className="text-2xl font-bold text-gray-800 mb-10 italic leading-tight">{q?.question_text}</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {['A', 'B', 'C', 'D'].map(opt => (
                            <button 
                                key={opt}
                                onClick={() => setAnswers({...answers, [q.id]: opt})}
                                className={`p-6 rounded-[2rem] text-left font-bold transition-all border-2 flex items-center gap-4 ${answers[q.id] === opt ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-gray-50 bg-gray-50 text-gray-500 hover:border-blue-200'}`}
                            >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${answers[q.id] === opt ? 'bg-blue-600 text-white' : 'bg-white text-gray-400 border border-gray-100'}`}>{opt}</div>
                                <span>{q[`option_${opt.toLowerCase()}`]}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Điều hướng - KHÓA NÚT KHI CHƯA TRẢ LỜI */}
                <div className="flex justify-between items-center px-4">
                    <button disabled={currentIdx === 0} onClick={() => setCurrentIdx(prev => prev - 1)} className="font-black text-[10px] uppercase tracking-widest text-gray-400 hover:text-blue-600 disabled:opacity-0 flex items-center gap-1 transition-all">
                        <ChevronLeft size={16}/> Trước
                    </button>
                    
                    {currentIdx === questions.length - 1 ? (
                        <button 
                            disabled={!isAnswered} 
                            onClick={handleSubmit} 
                            className={`px-10 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-xl transition-all ${!isAnswered ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-green-600 text-white hover:scale-105'}`}
                        >
                            Nộp bài ngay
                        </button>
                    ) : (
                        <button 
                            disabled={!isAnswered} 
                            onClick={() => setCurrentIdx(prev => prev + 1)} 
                            className={`px-10 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-xl flex items-center gap-1 transition-all ${!isAnswered ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:scale-105'}`}
                        >
                            Tiếp theo <ChevronRight size={16}/>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TakeQuiz;