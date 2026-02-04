"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, TrendingUp, Calendar, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function StudentResults() {
    const router = useRouter();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResults = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    router.push('/login');
                    return;
                }
                const res = await api.get('/student/results');
                setResults(res.data);
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401) {
                    router.push('/login');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchResults();
    }, [router]);

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <button
                onClick={() => router.push('/dashboard')}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors hover:-translate-x-1 transform duration-200"
            >
                <ArrowLeft className="w-5 h-5" /> Back to Dashboard
            </button>

            <h1 className="text-4xl font-bold flex items-center gap-3">
                <TrendingUp className="w-10 h-10 text-primary" /> Performance <span className="text-white">History</span>
            </h1>

            <div className="glass rounded-xl overflow-hidden border border-white/10">
                {results.length > 0 ? (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-white/5 text-gray-400 uppercase text-xs font-bold">
                            <tr>
                                <th className="p-4">Quiz Title</th>
                                <th className="p-4">Date Taken</th>
                                <th className="p-4 text-center">Score</th>
                                <th className="p-4 text-center">Status</th>
                                <th className="p-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {results.map((result) => {
                                if (!result.quiz) return null;
                                const percentage = Math.round((result.totalScore / result.quiz.totalMarks) * 100);

                                let grade = { label: 'Fail', color: 'bg-red-500/20 text-red-500' };
                                if (percentage === 100) grade = { label: 'Outstanding', color: 'bg-purple-500/20 text-purple-500' };
                                else if (percentage >= 75) grade = { label: 'Distinction', color: 'bg-blue-500/20 text-blue-500' };
                                else if (percentage >= 60) grade = { label: 'First Class', color: 'bg-green-500/20 text-green-500' };
                                else if (percentage >= 50) grade = { label: 'Second Class', color: 'bg-yellow-500/20 text-yellow-500' };
                                else if (percentage >= 40) grade = { label: 'Pass', color: 'bg-orange-500/20 text-orange-500' };

                                return (
                                    <tr key={result._id} className="hover:bg-white/5 transition-colors">
                                        <td className="p-4 font-bold">{result.quiz.title}</td>
                                        <td className="p-4 text-sm text-gray-400 flex items-center gap-2">
                                            <Calendar className="w-4 h-4" />
                                            {new Date(result.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="font-mono text-lg">{result.totalScore}</span>
                                            <span className="text-gray-500 text-xs"> / {result.quiz.totalMarks}</span>
                                        </td>
                                        <td className="p-4 text-center">
                                            {result.status === 'Pending' ? (
                                                <span className="bg-yellow-500/20 text-yellow-500 px-3 py-1 rounded-full text-xs font-bold">
                                                    Pending Eval
                                                </span>
                                            ) : (
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${grade.color}`}>
                                                    {grade.label}
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4 text-right">
                                            <Link href={`/result/${result._id}`}>
                                                <button className="text-sm bg-primary/20 hover:bg-primary text-primary hover:text-white px-4 py-2 rounded-lg transition-colors font-bold">
                                                    View Report
                                                </button>
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                ) : (
                    <div className="p-12 text-center space-y-4">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-gray-500">
                            <XCircle className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-300">No Attempts Yet</h3>
                        <p className="text-gray-500">You haven't taken any quizzes yet. Go to the dashboard to start learning!</p>
                        <Link href="/dashboard">
                            <button className="bg-primary hover:bg-primary/80 text-white px-6 py-2 rounded-lg font-bold mt-4">
                                Go to Dashboard
                            </button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
