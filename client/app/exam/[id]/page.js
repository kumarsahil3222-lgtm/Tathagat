"use client";
import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import api from '@/lib/api';
import { Loader2, Timer, AlertTriangle, CheckCircle } from 'lucide-react';

export default function ExamPage({ params }) {
    // Unwrap params using React.use()
    const unwrappedParams = use(params);
    const id = unwrappedParams.id;
    const router = useRouter();

    const [quiz, setQuiz] = useState(null);
    const [shuffledQuestions, setShuffledQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState({}); // { questionIndex: 'value' }
    const [timeLeft, setTimeLeft] = useState(0); // in seconds
    const [submitting, setSubmitting] = useState(false);

    // Modal State
    const [modal, setModal] = useState({ show: false, type: 'confirm', title: '', message: '', onConfirm: null, preventClose: false });

    const showModal = (type, title, message, onConfirm = null, preventClose = false) => {
        setModal({ show: true, type, title, message, onConfirm, preventClose });
    };

    const closeModal = () => {
        setModal({ ...modal, show: false });
    };

    const containerRef = useRef(null);

    // Initial Fetch
    const fetchedRef = useRef(false);
    useEffect(() => {
        if (fetchedRef.current) return;
        fetchedRef.current = true;

        const fetchQuiz = async () => {
            try {
                const res = await api.get(`/student/quiz/${id}`);
                setQuiz(res.data);

                // Randomize Questions & Options (Client-side Shuffle)
                const questionsWithIndices = res.data.questions.map((q, i) => {
                    let shuffledOptions = null;
                    if (q.type === 'MCQ') {
                        // Create objects with text and original index
                        const opts = q.options.map((opt, optI) => ({ text: opt, originalIndex: optI }));
                        // Shuffle options
                        for (let j = opts.length - 1; j > 0; j--) {
                            const k = Math.floor(Math.random() * (j + 1));
                            [opts[j], opts[k]] = [opts[k], opts[j]];
                        }
                        shuffledOptions = opts;
                    }
                    return { ...q, originalIndex: i, shuffledOptions };
                });

                // Shuffle Questions
                for (let i = questionsWithIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [questionsWithIndices[i], questionsWithIndices[j]] = [questionsWithIndices[j], questionsWithIndices[i]];
                }
                setShuffledQuestions(questionsWithIndices);

                // Initialize Timer
                setTimeLeft(res.data.duration * 60);

                // Restore offline answers
                const savedAnswers = localStorage.getItem(`exam_${id}_answers`);
                if (savedAnswers) {
                    setAnswers(JSON.parse(savedAnswers));
                }

            } catch (err) {
                // Determine if we should log/alert
                const is403 = err.response?.status === 403;

                if (!is403) {
                    console.error(err);
                }

                if (is403) {
                    showModal('alert', 'Access Denied', err.response.data.msg || 'Access denied.', () => {
                        router.push('/dashboard');
                    });
                } else {
                    showModal('alert', 'Error', 'Failed to load exam. Please try again.', () => {
                        router.push('/dashboard');
                    });
                }
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
    }, [id, router]);

    // Timer Logic
    useEffect(() => {
        if (!quiz || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(true); // Auto-submit
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [quiz, timeLeft]);

    // Save to LocalStorage
    useEffect(() => {
        if (Object.keys(answers).length > 0) {
            localStorage.setItem(`exam_${id}_answers`, JSON.stringify(answers));
        }
    }, [answers, id]);

    // Proctoring Logic (Anti-Cheat)
    const [warnings, setWarnings] = useState(0);
    const isSubmittingRef = useRef(false);

    useEffect(() => {
        if (!quiz) return; // Disable proctoring if quiz not loaded

        const handleViolation = () => {
            if (isSubmittingRef.current) return;
            setWarnings(prev => prev + 1);
        };

        const handleVisibilityChange = () => {
            if (document.hidden) handleViolation();
        };

        const preventCopy = (e) => {
            e.preventDefault();
            return false;
        };

        // Detect Tab Switch
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Detect Focus Loss (Start Menu, Alt+Tab, Other Apps)
        window.addEventListener('blur', handleViolation);

        document.addEventListener('contextmenu', preventCopy);
        document.addEventListener('selectstart', preventCopy);
        document.addEventListener('copy', preventCopy);
        document.addEventListener('cut', preventCopy);
        document.addEventListener('paste', preventCopy);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleViolation);
            document.removeEventListener('contextmenu', preventCopy);
            document.removeEventListener('selectstart', preventCopy);
            document.removeEventListener('copy', preventCopy);
            document.removeEventListener('cut', preventCopy);
            document.removeEventListener('paste', preventCopy);
        };
    }, [quiz]);

    useEffect(() => {
        if (warnings >= 1 && !isSubmittingRef.current) {
            // Use setTimeout to ensure the alert renders and doesn't block state update immediately
            setTimeout(() => {
                if (isSubmittingRef.current) return;
                showModal('alert', 'Strict Proctoring Violation!', 'You switched tabs or minimized the browser. \nThe exam is being auto-submitted.', () => {
                    handleSubmit(true);
                }, true); // preventClose = true
            }, 100);
        }
    }, [warnings]);

    const handleAnswerChange = (qIndex, value) => {
        setAnswers(prev => ({ ...prev, [qIndex]: value }));
    };

    const [isFullScreen, setIsFullScreen] = useState(false);

    useEffect(() => {
        const handleFullScreenChange = () => {
            const isFull = !!document.fullscreenElement;
            setIsFullScreen(isFull);

            // Treat exiting fullscreen as a Strict Violation
            if (!isFull && !isSubmittingRef.current) {
                setWarnings(prev => prev + 1);
            }
        };
        document.addEventListener('fullscreenchange', handleFullScreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
    }, []);

    const enterFullScreen = () => {
        const docEl = document.documentElement;
        const requestFullScreen = docEl.requestFullscreen ||
            docEl.mozRequestFullScreen ||
            docEl.webkitRequestFullscreen ||
            docEl.msRequestFullscreen;

        if (requestFullScreen) {
            requestFullScreen.call(docEl).then(() => {
                setIsFullScreen(true);
            }).catch(err => {
                console.warn('Fullscreen denied', err);
                showModal('alert', 'Fullscreen Required', 'Fullscreen is required for this exam. Please allow fullscreen access.');
            });
        } else {
            // Fallback for browsers that don't support API (very old)
            alert('Your browser does not support Fullscreen API. Please use Chrome or Edge.');
        }
    };

    // Also update the manual button inside the JSX to use this function
    // (See next edit chunk)

    // Actual submission logic
    const executeSubmit = async () => {
        if (isSubmittingRef.current) return;

        isSubmittingRef.current = true;
        setSubmitting(true);
        closeModal(); // Close confirmation modal if any

        try {
            // Convert answers to array format
            const answerList = Object.keys(answers).map(key => ({
                questionIndex: parseInt(key),
                answer: answers[key]
            }));

            const res = await api.post(`/student/quiz/${id}/submit`, { answers: answerList });

            // Cleanup
            localStorage.removeItem(`exam_${id}_answers`);

            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => { });
            }

            // Success Modal
            setTimeout(() => {
                showModal('success', 'Exam Submitted!', 'Your exam has been submitted successfully.', () => {
                    router.push(`/result/${res.data._id}`);
                });
                // Auto redirect after 3 seconds anyway
                setTimeout(() => router.push(`/result/${res.data._id}`), 3000);
            }, 100);
        } catch (err) {
            if (err.response?.status !== 403) {
                console.error(err);
            }
            const msg = err.response?.status === 403
                ? (err.response.data.msg || 'You have already attempted this quiz.')
                : 'Failed to submit exam. Please checks your internet and try again.';

            showModal('alert', 'Submission Failed', msg);
            setSubmitting(false);
            isSubmittingRef.current = false;
        }
    };

    const handleSubmit = async (auto = false) => {
        if (isSubmittingRef.current) return;

        if (auto) {
            executeSubmit();
        } else {
            showModal('confirm', 'Submit Exam?', 'Are you sure you want to finish and submit the exam? You cannot undo this action.', executeSubmit);
        }
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <>
            {/* Custom Modal */}
            <Modal
                isOpen={modal.show}
                onClose={closeModal}
                type={modal.type}
                title={modal.title}
                message={modal.message}
                onConfirm={modal.onConfirm}
                preventClose={modal.preventClose}
            />

            {quiz && (
                <>
                    {/* Fullscreen Enforcement Overlay */}
                    {!isFullScreen && (
                        <div className="fixed inset-0 bg-slate-900 z-[200] flex flex-col items-center justify-center p-8 text-center space-y-6 animate-fade-in">
                            <div className="max-w-xl glass p-8 rounded-2xl border border-primary/30 shadow-2xl space-y-6">
                                <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto" />
                                <h1 className="text-3xl font-bold">Strict Exam Environment</h1>
                                <p className="text-gray-300 leading-relaxed">
                                    This exam is proctored. You must stay in <strong>Fullscreen Mode</strong> throughout the exam.
                                    <br /><br />
                                    <span className="text-red-400 font-bold block">⚠️ Do not switch tabs, minimize, or exit fullscreen.</span>
                                    <span className="text-sm text-gray-500 block mt-2">Maximum 1 violation allowed before auto-submission.</span>
                                </p>
                                <button
                                    onClick={enterFullScreen}
                                    className="w-full bg-primary hover:bg-primary/80 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2"
                                >
                                    <CheckCircle className="w-6 h-6" /> Start / Resume Exam
                                </button>
                            </div>
                        </div >
                    )}

                    {/* Main Exam Content - Hidden when not fullscreen to block interaction but keep state alive */}
                    <div
                        ref={containerRef}
                        className={`min-h-screen bg-slate-950 text-slate-50 flex flex-col select-none ${!isFullScreen ? 'hidden' : ''}`}
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        {/* Header - Fixed with safe horizontal padding */}
                        <div className="fixed top-0 left-0 right-0 h-20 bg-slate-900 text-white z-[100] px-8 flex justify-between items-center border-b border-white/10 shadow-lg">
                            <span className="font-bold text-xl truncate max-w-[50%]">{quiz.title}</span>
                            <div className="flex items-center gap-6">
                                <div className={`text-2xl font-mono font-bold flex items-center gap-2 ${timeLeft < 300 ? 'text-red-500 animate-pulse' : 'text-primary'}`}>
                                    <Timer className="w-6 h-6" /> {formatTime(timeLeft)}
                                </div>
                                <button onClick={() => handleSubmit(false)} disabled={submitting} className="bg-red-500 hover:bg-red-600 px-6 py-2 rounded-full font-bold transition-all shadow-lg shadow-red-500/20 active:scale-95 whitespace-nowrap text-white">
                                    {submitting ? 'Submitting...' : 'Submit'}
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="pt-24 pb-20 px-4 max-w-4xl mx-auto w-full flex-1">
                            <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-lg mb-8 flex items-start gap-3">
                                <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0" />
                                <p className="text-sm text-yellow-200">
                                    <strong>Exam in Progress.</strong> Do not switch tabs or exit fullscreen.
                                    Answers are saved automatically.
                                </p>
                            </div>

                            <div className="space-y-8">
                                {shuffledQuestions.map((q, displayIndex) => (
                                    <div key={q.originalIndex} className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-4 shadow-sm">
                                        <div className="flex justify-between items-start">
                                            <h3 className="text-lg font-bold text-slate-100"><span className="text-primary">Q{displayIndex + 1}.</span> {q.text}</h3>
                                            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded whitespace-nowrap">{q.marks} Marks</span>
                                        </div>

                                        {q.type === 'MCQ' ? (
                                            <div className="grid gap-3 ml-2">
                                                {q.shuffledOptions.map((opt, oDisplayIndex) => (
                                                    <label key={opt.originalIndex} className={`flex items-center space-x-3 p-3 rounded-lg border transition-all cursor-pointer ${answers[q.originalIndex] == opt.originalIndex ? 'bg-primary/20 border-primary' : 'bg-slate-800 border-transparent hover:bg-slate-700'} text-slate-200`}>
                                                        <input
                                                            type="radio"
                                                            name={`q-${q.originalIndex}`}
                                                            value={opt.originalIndex}
                                                            checked={answers[q.originalIndex] == opt.originalIndex}
                                                            onChange={() => handleAnswerChange(q.originalIndex, opt.originalIndex)}
                                                            className="accent-primary w-5 h-5"
                                                        />
                                                        <span className="font-mono text-slate-400 mr-2 w-6 h-6 rounded-full border border-slate-600 flex items-center justify-center text-xs">
                                                            {String.fromCharCode(65 + oDisplayIndex)}
                                                        </span>
                                                        <span>{opt.text}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        ) : (
                                            <textarea
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-4 focus:outline-none focus:border-primary min-h-[150px] text-slate-100 placeholder:text-slate-400"
                                                placeholder="Type your answer manually..."
                                                value={answers[q.originalIndex] || ''}
                                                onChange={(e) => handleAnswerChange(q.originalIndex, e.target.value)}
                                                onPaste={(e) => { e.preventDefault(); showModal('alert', 'Action Blocked', 'Copy/Paste is disabled for this exam.'); }}
                                            ></textarea>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Backup Submit Button at Bottom */}
                            <div className="mt-12 text-center pb-8 border-t border-slate-800 pt-8">
                                <button onClick={() => handleSubmit(false)} disabled={submitting} className="w-full md:w-auto bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white px-12 py-4 rounded-xl font-bold text-lg shadow-xl shadow-red-500/20 transition-all active:scale-95">
                                    {submitting ? 'Submitting Exam...' : 'Finish & Submit Exam'}
                                </button>
                                <p className="text-gray-500 text-sm mt-4">Once submitted, you cannot edit your answers.</p>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}
