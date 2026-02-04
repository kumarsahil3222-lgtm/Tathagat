"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Loader2, Folder, ArrowLeft, FileText, User, Calendar, ChevronRight, Eye, CheckCircle, XCircle, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ResultsHistoryPage() {
    const router = useRouter();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedQuizId, setSelectedQuizId] = useState(null);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const fetchResults = async () => {
            try {
                const res = await api.get('/admin/results/published');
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
                totalMarks: res.quiz?.totalMarks || 0,
                count: 0,
                items: []
            };
        }
        acc[quizId].count++;
        acc[quizId].items.push(res);
        return acc;
    }, {});

    const downloadBatchResult = () => {
        const selectedGroup = selectedQuizId ? quizGroups[selectedQuizId] : null;
        if (!selectedGroup) return;
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text(`Result Report: ${selectedGroup.title}`, 14, 20);
        doc.setFontSize(12);
        doc.text(`Total Students: ${selectedGroup.items.length}`, 14, 30);
        doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 36);

        const tableData = selectedGroup.items.map((res, i) => {
            const percent = Math.round((res.totalScore / (res.quiz?.totalMarks || 1)) * 100);
            return [
                i + 1,
                res.student?.name || 'Unknown',
                res.student?.batch || 'N/A',
                `${res.totalScore} / ${res.quiz?.totalMarks}`,
                `${percent}%`,
                percent >= 40 ? 'Pass' : 'Fail'
            ];
        });

        autoTable(doc, {
            startY: 45,
            head: [['#', 'Student Name', 'Batch', 'Score', '%', 'Status']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [99, 102, 241] }
        });

        doc.save(`${selectedGroup.title.replace(/\s+/g, '_')}_Results.pdf`);
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    const selectedGroup = selectedQuizId ? quizGroups[selectedQuizId] : null;

    return (
        <div className="space-y-8 animate-fade-in-up">
            {!selectedQuizId && (
                <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-2 transition-colors">
                    <ArrowLeft className="w-5 h-5" /> Back to Dashboard
                </Link>
            )}

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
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
                            <>Results <span className="text-primary">History</span></>
                        )}
                    </h1>
                </div>
                {selectedQuizId && (
                    <button onClick={downloadBatchResult} className="bg-primary hover:bg-primary/90 px-4 py-2 rounded-lg text-white font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all">
                        <Download className="w-4 h-4" /> Export Result PDF
                    </button>
                )}
            </div>

            {!selectedQuizId ? (
                // Folder View
                Object.keys(quizGroups).length === 0 ? (
                    <div className="glass p-12 text-center rounded-xl">
                        <p className="text-xl text-gray-400">No published results found.</p>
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
                                    <p className="text-gray-400 text-sm mb-4">{group.count} Results Published</p>
                                    <div className="flex items-center text-primary text-sm font-bold">
                                        View Results <ChevronRight className="w-4 h-4 ml-1" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            ) : (
                // Items View (Inside Folder)
                <div className="space-y-4">
                    {/* Stats for this quiz could go here (Average score etc) */}

                    <div className="grid gap-4">
                        {selectedGroup?.items.map(res => {
                            const percent = Math.round((res.totalScore / (res.quiz?.totalMarks || 1)) * 100);
                            const passed = percent >= 40;
                            return (
                                <div key={res._id} className="glass p-6 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4 hover:bg-white/5 transition-colors border border-white/10">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white uppercase ${passed ? 'bg-green-600' : 'bg-red-600'}`}>
                                            {percent}%
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold flex items-center gap-2">
                                                {res.student?.name || 'Unknown Student'}
                                                <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-gray-300">{res.student?.batch || 'N/A'}</span>
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-4">
                                                <span className="flex items-center gap-1"><User className="w-3 h-3" /> {res.student?.email}</span>
                                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(res.createdAt).toLocaleDateString()}</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-6">
                                        <div className="text-right hidden md:block">
                                            <p className={`font-bold ${passed ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>{passed ? 'Passed' : 'Failed'}</p>
                                            <p className="text-xs text-gray-500">{res.totalScore} / {res.quiz?.totalMarks} Marks</p>
                                        </div>
                                        <Link href={`/admin/evaluation/${res._id}`} className="bg-surface hover:brightness-90 dark:hover:brightness-110 px-4 py-2 rounded-lg text-foreground font-medium transition-all flex items-center gap-2 border border-white/10">
                                            <Eye className="w-4 h-4" /> View Paper
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
