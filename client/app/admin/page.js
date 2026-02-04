"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, Plus, Users, FileText, ClipboardList, TrendingUp, Trash2, Power, Eye } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
    const router = useRouter();
    const [stats, setStats] = useState({ studentCount: 0, quizCount: 0, pendingEvaluations: 0 });
    const [recentQuizzes, setRecentQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                router.push('/admin/login');
                return;
            }

            // Fetch Stats
            const statsRes = await api.get('/admin/stats');
            setStats(statsRes.data);

            // Fetch Recent Quizzes
            const quizzesRes = await api.get('/admin/quizzes');
            setRecentQuizzes(quizzesRes.data);

        } catch (err) {
            if (err.response?.status !== 401 && err.response?.status !== 403) {
                console.error(err);
            }
            if (err.response?.status === 401 || err.response?.status === 403) {
                router.push('/admin/login');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [router]);

    const handleToggleActive = async (id, currentStatus) => {
        try {
            await api.put(`/admin/quiz/${id}`, { isActive: !currentStatus });
            // Optimistic update or refetch
            setRecentQuizzes(prev => prev.map(q => q._id === id ? { ...q, isActive: !currentStatus } : q));
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) return;
        try {
            await api.delete(`/admin/quiz/${id}`);
            setRecentQuizzes(prev => prev.filter(q => q._id !== id));
            setStats(prev => ({ ...prev, quizCount: prev.quizCount - 1 }));
        } catch (err) {
            alert('Failed to delete quiz');
        }
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <h1 className="text-4xl font-bold">Admin <span className="text-primary">Dashboard</span></h1>

            {/* Stats Grid */}
            <div className="grid md:grid-cols-3 gap-6">
                <div className="glass p-6 rounded-xl border border-white/10 flex items-center gap-4">
                    <div className="p-4 bg-primary/20 rounded-full text-primary">
                        <Users className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-gray-400 text-sm">Total Students</p>
                        <h3 className="text-2xl font-bold">{stats.studentCount}</h3>
                    </div>
                </div>

                <div className="glass p-6 rounded-xl border border-white/10 flex items-center gap-4">
                    <div className="p-4 bg-secondary/20 rounded-full text-secondary">
                        <FileText className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-gray-400 text-sm">Total Quizzes</p>
                        <h3 className="text-2xl font-bold">{stats.quizCount}</h3>
                    </div>
                </div>

                <div className="glass p-6 rounded-xl border border-white/10 flex items-center gap-4">
                    <div className="p-4 bg-yellow-500/20 rounded-full text-yellow-500">
                        <ClipboardList className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-gray-400 text-sm">Pending Evaluations</p>
                        <h3 className="text-2xl font-bold">{stats.pendingEvaluations}</h3>
                    </div>
                </div>
            </div>

            {/* Actions & Recent Quizzes */}
            <div className="grid md:grid-cols-3 gap-8">
                {/* Main Action Area */}
                <div className="md:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold">Manage Quizzes</h2>
                        <Link href="/admin/create-quiz">
                            <button className="flex items-center gap-2 bg-primary hover:bg-primary/80 px-4 py-2 rounded-lg font-bold transition-all text-sm">
                                <Plus className="w-4 h-4" /> Create New
                            </button>
                        </Link>
                    </div>

                    <div className="glass rounded-xl overflow-hidden border border-white/10">
                        {recentQuizzes.length > 0 ? (
                            <>
                                {/* Table ... (Keeping existing table logic, but it renders 'recentQuizzes' which we will limit in fetch or here) */}
                                {/* Actually I should just limit the map here if I don't change fetch */}
                                <div className="hidden md:block overflow-x-auto pb-4">
                                    <table className="w-full min-w-[600px] lg:min-w-full text-left border-collapse">
                                        <thead className="bg-white/5 text-gray-400 uppercase text-xs font-bold">
                                            <tr>
                                                <th className="p-3">Title</th>
                                                <th className="p-3 whitespace-nowrap">Batch</th>
                                                <th className="p-3 whitespace-nowrap">Status</th>
                                                <th className="p-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {recentQuizzes.slice(0, 5).map(quiz => (
                                                <tr key={quiz._id} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-3 font-bold min-w-[200px]">
                                                        <div>{quiz.title}</div>
                                                        <div className="text-xs text-gray-500 mt-1">
                                                            <span className="text-primary/70">By {quiz.teacherName || quiz.createdBy?.name || 'Admin'}</span> • {quiz.questions?.length || 0} Qs • {quiz.totalMarks} Marks
                                                        </div>
                                                    </td>
                                                    <td className="p-3 text-sm text-gray-400 whitespace-nowrap max-w-[150px] overflow-hidden text-ellipsis" title={Array.isArray(quiz.targetBatch) ? quiz.targetBatch.join(', ') : quiz.targetBatch}>
                                                        {Array.isArray(quiz.targetBatch) ? quiz.targetBatch.join(', ') : quiz.targetBatch}
                                                    </td>
                                                    <td className="p-3 whitespace-nowrap">
                                                        <button
                                                            onClick={() => handleToggleActive(quiz._id, quiz.isActive)}
                                                            className={`flex items-center gap-1 text-xs px-2 py-1 rounded border ${quiz.isActive !== false ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-gray-500/30 text-gray-400 bg-gray-500/10'}`}
                                                        >
                                                            <Power className="w-3 h-3" /> {quiz.isActive !== false ? 'Active' : 'Inactive'}
                                                        </button>
                                                    </td>
                                                    <td className="p-3 text-right whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Link href={`/admin/edit-quiz/${quiz._id}`}>
                                                                <button className="p-2 hover:bg-blue-500/20 text-blue-500 rounded-lg transition-colors" title="Edit Quiz">
                                                                    <FileText className="w-4 h-4" />
                                                                </button>
                                                            </Link>
                                                            <button
                                                                onClick={() => handleDelete(quiz._id)}
                                                                className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors"
                                                                title="Delete Quiz"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Card View */}
                                <div className="md:hidden space-y-4 p-4">
                                    {recentQuizzes.slice(0, 5).map(quiz => (
                                        <div key={quiz._id} className="glass p-4 rounded-xl border border-white/10 space-y-3">
                                            {/* ... content ... */}
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h3 className="font-bold text-lg text-white">{quiz.title}</h3>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        By <span className="text-primary">{quiz.teacherName || quiz.createdBy?.name || 'Admin'}</span>
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => handleToggleActive(quiz._id, quiz.isActive)}
                                                    className={`flex items-center gap-1 text-[10px] uppercase font-bold px-2 py-1 rounded border ${quiz.isActive !== false ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-gray-500/30 text-gray-400 bg-gray-500/10'}`}
                                                >
                                                    {quiz.isActive !== false ? 'Active' : 'Inactive'}
                                                </button>
                                            </div>

                                            <div className="flex flex-col gap-1 text-sm text-gray-400 border-t border-white/5 pt-3">
                                                <div className="flex justify-between">
                                                    <span>Target:</span>
                                                    <span className="text-white text-right max-w-[60%] truncate">{Array.isArray(quiz.targetBatch) ? quiz.targetBatch.join(', ') : quiz.targetBatch}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Details:</span>
                                                    <span className="text-white">{quiz.questions?.length || 0} Qs • {quiz.totalMarks} Marks</span>
                                                </div>
                                            </div>

                                            <div className="flex gap-3 justify-end pt-3 border-t border-white/5">
                                                <Link href={`/admin/edit-quiz/${quiz._id}`} className="flex-1">
                                                    <button className="w-full py-2 bg-blue-500/10 text-blue-400 rounded-lg text-sm font-bold hover:bg-blue-500/20 border border-blue-500/20">
                                                        Edit
                                                    </button>
                                                </Link>
                                                <button
                                                    onClick={() => handleDelete(quiz._id)}
                                                    className="px-4 py-2 bg-red-500/10 text-red-400 rounded-lg text-sm font-bold hover:bg-red-500/20 border border-red-500/20"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* View All Button */}
                                <div className="p-4 border-t border-white/5 text-center">
                                    <Link href="/admin/quizzes" className="text-primary hover:text-white transition-colors font-bold text-sm block w-full">
                                        View All Quizzes &rarr;
                                    </Link>
                                </div>
                            </>
                        ) : (
                            <div className="p-8 text-center text-gray-500">
                                No quizzes created yet.
                            </div>
                        )}
                    </div>
                </div>

                {/* Quick Links / Sidebar Content */}
                <div className="space-y-6">
                    <div className="glass p-6 rounded-xl border border-white/10 space-y-4">
                        <h3 className="font-bold flex items-center gap-2 text-lg">
                            <TrendingUp className="w-5 h-5 text-green-400" /> Quick Actions
                        </h3>
                        <div className="space-y-2">
                            <Link href="/admin/students" className="block w-full p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-sm">
                                View Student Database
                            </Link>
                            <Link href="/admin/evaluation" className="block w-full p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-sm flex justify-between">
                                Evaluate Results
                                {stats.pendingEvaluations > 0 && <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{stats.pendingEvaluations}</span>}
                            </Link>
                            <Link href="/admin/batches" className="block w-full p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-sm">
                                Manage Batches
                            </Link>
                            <Link href="/admin/settings" className="block w-full p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-sm">
                                Security Settings
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
