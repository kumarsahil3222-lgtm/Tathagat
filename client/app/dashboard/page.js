"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, Lock, Play, ShoppingCart, Award, Clock } from 'lucide-react';
import Script from 'next/script';
import Link from 'next/link';

export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState({ show: false, quizId: null });
    const [accessCode, setAccessCode] = useState('');

    const [results, setResults] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userData = JSON.parse(localStorage.getItem('user'));
                if (!userData) {
                    router.push('/login');
                    return;
                }

                // Parallel Fetch
                const [quizzesRes, resultsRes] = await Promise.all([
                    api.get('/student/quizzes'),
                    api.get('/student/results')
                ]);

                setQuizzes(quizzesRes.data);
                setResults(resultsRes.data);
                setUser(userData);
            } catch (err) {
                // Suppress error log for expected auth failures (redirecting)
                if (err.response?.status === 401 || err.response?.status === 404) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    router.push('/login');
                } else {
                    console.error(err);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [router]);

    const startQuiz = async (quiz) => {
        if (quiz.isProtected) {
            setModal({ show: true, quizId: quiz._id });
        } else {
            enterExam(quiz._id);
        }
    };

    const enterExam = (quizId) => {
        router.push(`/exam/${quizId}`);
    };

    const handleVerifyCode = async () => {
        try {
            await api.post('/student/verify-code', { quizId: modal.quizId, accessCode });
            setModal({ show: false, quizId: null });
            enterExam(modal.quizId);
        } catch (err) {
            alert('Invalid Access Code');
        }
    };

    const handlePayment = async (quiz) => {
        const res = await api.post('/payment/order', { quizId: quiz._id });

        const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_placeholder', // From Env
            amount: res.data.amount,
            currency: "INR",
            name: "Tathagat Study Centre",
            description: `Purchase ${quiz.title}`,
            order_id: res.data.id,
            handler: async function (response) {
                try {
                    await api.post('/payment/verify', {
                        quizId: quiz._id,
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature
                    });
                    alert('Payment Successful!');

                    // Quick hack to update UI: add to local user state or refresh
                    const updatedUser = { ...user, purchasedQuizzes: [...(user.purchasedQuizzes || []), quiz._id] };
                    setUser(updatedUser);
                    localStorage.setItem('user', JSON.stringify(updatedUser));

                    // Also force re-render for this quiz card button
                    // Ideally re-fetch quizzes
                    window.location.reload();
                } catch (err) {
                    alert('Payment Verification Failed');
                }
            },
            prefill: {
                name: user.name,
                email: user.email,
                contact: user.phone
            },
            theme: {
                color: "#6366f1"
            }
        };

        const rzp1 = new window.Razorpay(options);
        rzp1.open();
    };

    const isPurchased = (quizId) => {
        // user.purchasedQuizzes might be array of strings or objects depending on population
        // The seed/User model says "Array of Strings"
        return user?.purchasedQuizzes?.includes(quizId);
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <Script src="https://checkout.razorpay.com/v1/checkout.js" />

            <h1 className="text-4xl font-bold">Welcome, <span className="gradient-text">{user?.name}</span></h1>

            <div className="glass p-6 rounded-xl border-l-4 border-primary">
                <p className="text-xl">Your Batch: <span className="font-bold text-white">{user?.batch}</span></p>
                <div className="flex gap-4 mt-4">
                    <Link href="/results">
                        <button className="text-sm bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                            <Award className="w-4 h-4 text-secondary" /> Performance Report
                        </button>
                    </Link>
                </div>
            </div>

            <h2 className="text-2xl font-bold mt-12">Available Learning Material</h2>
            {quizzes.length === 0 ? (
                <p className="text-gray-500">No quizzes available for your batch yet.</p>
            ) : (
                <div className="grid md:grid-cols-3 gap-6">
                    {quizzes.map(quiz => {
                        const purchased = isPurchased(quiz._id);
                        const canAccess = !quiz.isPaid || purchased;

                        return (
                            <div key={quiz._id} className="glass p-6 rounded-xl hover:border-primary/50 transition-all group hover:-translate-y-1 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-50">
                                    {quiz.isProtected ? <Lock className="w-8 h-8 text-gray-500" /> : (canAccess ? <Play className="w-8 h-8 text-green-500" /> : <Lock className="w-8 h-8 text-yellow-500" />)}
                                </div>

                                <div className="h-40 bg-white/5 rounded-lg mb-4 flex flex-col items-center justify-center group-hover:bg-white/10 transition-colors">
                                    <span className="text-4xl">📝</span>
                                    <span className="text-xs text-gray-500 mt-2">{quiz.totalMarks} Marks</span>
                                </div>

                                <h3 className="font-bold text-lg mb-1">{quiz.title}</h3>
                                <p className="text-xs text-primary mb-2 flex items-center gap-1">
                                    <span className="opacity-70">By</span>
                                    {quiz.teacherName || quiz.createdBy?.name || 'Tathagat Admin'}
                                </p>
                                <p className="text-sm text-gray-400 mb-4">{quiz.duration} Mins • {quiz.questions.length} Questions</p>

                                {!canAccess ? (
                                    <button onClick={() => handlePayment(quiz)} className="w-full bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500 hover:text-black py-2 rounded-lg transition-all font-bold flex items-center justify-center gap-2">
                                        <ShoppingCart className="w-4 h-4" /> Buy for ₹{quiz.price}
                                    </button>
                                ) : (
                                    <button onClick={() => startQuiz(quiz)} className="w-full bg-primary/20 text-primary hover:bg-primary hover:text-white py-2 rounded-lg transition-all font-bold">
                                        Start Attempt
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            <h2 className="text-2xl font-bold mt-12">Recent Activity</h2>
            <div className="glass rounded-xl overflow-hidden border border-white/10">
                {results.length > 0 ? (
                    <div className="divide-y divide-white/5">
                        {results.slice(0, 3).map((result) => {
                            if (!result.quiz) return null;
                            const percentage = Math.round((result.totalScore / (result.quiz.totalMarks || 1)) * 100);

                            let grade = { label: 'Fail', color: 'bg-red-500/20 text-red-500' };
                            if (percentage === 100) grade = { label: 'Outstanding', color: 'bg-purple-500/20 text-purple-500' };
                            else if (percentage >= 75) grade = { label: 'Distinction', color: 'bg-blue-500/20 text-blue-500' };
                            else if (percentage >= 60) grade = { label: 'First Class', color: 'bg-green-500/20 text-green-500' };
                            else if (percentage >= 50) grade = { label: 'Second Class', color: 'bg-yellow-500/20 text-yellow-500' };
                            else if (percentage >= 40) grade = { label: 'Pass', color: 'bg-orange-500/20 text-orange-500' };

                            return (
                                <div key={result._id} className="p-4 flex flex-col md:flex-row justify-between items-center gap-4 hover:bg-white/5 transition-colors">
                                    <div>
                                        <h3 className="font-bold">{result.quiz.title}</h3>
                                        <p className="text-sm text-gray-400">Attempted on {new Date(result.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        {result.status === 'Pending' ? (
                                            <div className="text-center">
                                                <span className="block font-bold text-xl text-yellow-500 mb-1">
                                                    <Clock className="w-6 h-6 mx-auto" />
                                                </span>
                                                <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-500">
                                                    Pending
                                                </span>
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <span className="block font-bold text-xl">{percentage}%</span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${grade.color}`}>
                                                    {grade.label}
                                                </span>
                                            </div>
                                        )}
                                        <Link href={`/result/${result._id}`}>
                                            <button className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm transition-colors">
                                                View
                                            </button>
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                        <div className="p-4 text-center">
                            <Link href="/results" className="text-primary hover:text-primary/80 text-sm font-bold">
                                View Full History &rarr;
                            </Link>
                        </div>
                    </div>
                ) : (
                    <p className="p-6 text-gray-500">No recent activity.</p>
                )}
            </div>

            {/* Access Code Modal */}
            {modal.show && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="glass p-8 rounded-2xl w-full max-w-sm space-y-4 border border-white/20">
                        <h3 className="text-xl font-bold text-center">Protected Quiz</h3>
                        <p className="text-center text-gray-400 text-sm">Enter the access code provided by your instructor.</p>
                        <input
                            type="text"
                            className="input-field text-center tracking-widest text-lg"
                            placeholder="CODE"
                            value={accessCode}
                            onChange={(e) => setAccessCode(e.target.value)}
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setModal({ show: false, quizId: null })} className="flex-1 py-2 rounded-lg border border-white/10 hover:bg-white/5">Cancel</button>
                            <button onClick={handleVerifyCode} className="flex-1 py-2 rounded-lg bg-primary hover:bg-primary/80 font-bold">Start</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
