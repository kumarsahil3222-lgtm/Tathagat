"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Loader2, Folder, ArrowLeft, FileText, User, Calendar, ChevronRight } from 'lucide-react';

export default function EvaluationList() {
    const router = useRouter();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedQuizId, setSelectedQuizId] = useState(null);

    useEffect(() => {
        const fetchResults = async () => {
            try {
                const res = await api.get('/admin/results/pending');
                setResults(res.data);
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401 || err.response?.status === 403) {
                    router.push('/admin/login');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchResults();
    }, [router]);

    // Group Results by Quiz
    const quizGroups = results.reduce((acc, res) => {
        const quizId = res.quiz?._id || 'unknown';
        if (!acc[quizId]) {
            acc[quizId] = {
                id: quizId,
                title: res.quiz?.title || 'Unknown Quiz (Deleted)',
                count: 0,
                items: []
            };
        }
        acc[quizId].count++;
        acc[quizId].items.push(res);
        return acc;
    }, {});

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    const selectedGroup = selectedQuizId ? quizGroups[selectedQuizId] : null;

    return (
        <div className="space-y-8 animate-fade-in-up">
            {!selectedQuizId && (
                <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-2 transition-colors">
                    <ArrowLeft className="w-5 h-5" /> Back to Dashboard
                </Link>
            )}

            <div className="flex items-center gap-4">
                {selectedQuizId && (
                    <button onClick={() => setSelectedQuizId(null)} className="bg-white/5 hover:bg-white/10 p-2 rounded-lg transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                )}
                <h1 className="text-4xl font-bold">
                    {selectedQuizId ? (
                        <span className="gradient-text">{selectedGroup?.title}</span>
                    ) : (
                        <>Pending <span className="text-primary">Evaluations</span></>
                    )}
                </h1>
            </div>

            {!selectedQuizId ? (
                // Folder View
                Object.keys(quizGroups).length === 0 ? (
                    <div className="glass p-12 text-center rounded-xl">
                        <p className="text-xl text-gray-400">No pending evaluations found.</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Object.values(quizGroups).map(group => (
                            <div key={group.id} onClick={() => setSelectedQuizId(group.id)} className="glass p-6 rounded-xl cursor-pointer hover:bg-white/5 transition-all group border border-white/10 hover:border-primary/50 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <Folder className="w-24 h-24 text-primary" />
                                </div>
                                <div className="relative z-10">
                                    <div className="bg-primary/20 w-12 h-12 rounded-lg flex items-center justify-center mb-4 text-primary group-hover:scale-110 transition-transform">
                                        <Folder className="w-6 h-6" />
                                    </div>
                                    <h3 className="text-xl font-bold mb-1 truncate">{group.title}</h3>
                                    <p className="text-gray-400 text-sm mb-4">{group.count} Submissions Pending</p>
                                    <div className="flex items-center text-primary text-sm font-bold">
                                        Open Folder <ChevronRight className="w-4 h-4 ml-1" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            ) : (
                // Items View (Inside Folder)
                <div className="grid gap-4">
                    {selectedGroup?.items.map(res => (
                        <div key={res._id} className="glass p-6 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4 hover:bg-white/5 transition-colors border border-white/10">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center text-lg font-bold text-white uppercase">
                                    {res.student?.name?.charAt(0) || 'U'}
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold flex items-center gap-2">
                                        {res.student?.name || 'Unknown Student'}
                                        <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-gray-300">{res.student?.batch || 'N/A'}</span>
                                    </h3>
                                    <p className="text-sm text-gray-400 flex items-center gap-4">
                                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> {res.student?.email}</span>
                                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(res.createdAt).toLocaleDateString()}</span>
                                    </p>
                                </div>
                            </div>
                            <Link href={`/admin/evaluation/${res._id}`} className="bg-gradient-to-r from-primary to-secondary px-6 py-2 rounded-lg text-white font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/25 flex items-center gap-2">
                                <FileText className="w-4 h-4" /> Evaluate Paper
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
