"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, Plus, FileText, Trash2, Power, Search, Filter, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AllQuizzes() {
    const router = useRouter();
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all'); // all, active, inactive

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                router.push('/admin/login');
                return;
            }

            const quizzesRes = await api.get('/admin/quizzes');
            setQuizzes(quizzesRes.data);
        } catch (err) {
            console.error(err);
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
            setQuizzes(prev => prev.map(q => q._id === id ? { ...q, isActive: !currentStatus } : q));
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this quiz?')) return;
        try {
            await api.delete(`/admin/quiz/${id}`);
            setQuizzes(prev => prev.filter(q => q._id !== id));
        } catch (err) {
            alert('Failed to delete quiz');
        }
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    const filteredQuizzes = quizzes.filter(q => {
        const matchesSearch = q.title.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter === 'all'
            ? true
            : filter === 'active'
                ? q.isActive !== false
                : q.isActive === false;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="space-y-8 animate-fade-in-up pb-20">
            <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" /> Back to Dashboard
            </Link>

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h1 className="text-4xl font-bold">All <span className="text-primary">Quizzes</span></h1>
                <Link href="/admin/create-quiz">
                    <button className="flex items-center gap-2 bg-primary hover:bg-primary/80 px-4 py-2 rounded-lg font-bold transition-all shadow-lg shadow-primary/20">
                        <Plus className="w-5 h-5" /> Create New Quiz
                    </button>
                </Link>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search quizzes..."
                        className="input-field pl-10 w-full"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 bg-white/5 p-1 rounded-lg border border-white/10">
                    <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-md transition-all text-sm font-bold ${filter === 'all' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}>All</button>
                    <button onClick={() => setFilter('active')} className={`px-4 py-2 rounded-md transition-all text-sm font-bold ${filter === 'active' ? 'bg-green-500/20 text-green-500' : 'text-gray-400 hover:text-white'}`}>Active</button>
                    <button onClick={() => setFilter('inactive')} className={`px-4 py-2 rounded-md transition-all text-sm font-bold ${filter === 'inactive' ? 'bg-gray-500/20 text-gray-400' : 'text-gray-400 hover:text-white'}`}>Drafts</button>
                </div>
            </div>

            <div className="glass rounded-xl overflow-hidden border border-white/10">
                {filteredQuizzes.length > 0 ? (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-white/5 text-gray-400 uppercase text-xs font-bold">
                                    <tr>
                                        <th className="p-4">Title</th>
                                        <th className="p-4">Batch</th>
                                        <th className="p-4">Questions</th>
                                        <th className="p-4">Marks</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">Attempt Type</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filteredQuizzes.map(quiz => (
                                        <tr key={quiz._id} className="hover:bg-white/5 transition-colors">
                                            <td className="p-4 font-bold max-w-[300px] truncate">{quiz.title}</td>
                                            <td className="p-4 text-sm text-gray-400 max-w-[150px] truncate">{Array.isArray(quiz.targetBatch) ? quiz.targetBatch.join(', ') : quiz.targetBatch}</td>
                                            <td className="p-4 text-sm">{quiz.questions?.length || 0}</td>
                                            <td className="p-4 text-sm">{quiz.totalMarks}</td>
                                            <td className="p-4">
                                                <button
                                                    onClick={() => handleToggleActive(quiz._id, quiz.isActive)}
                                                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded border ${quiz.isActive !== false ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-gray-500/30 text-gray-400 bg-gray-500/10'}`}
                                                >
                                                    <Power className="w-3 h-3" /> {quiz.isActive !== false ? 'Active' : 'Inactive'}
                                                </button>
                                            </td>
                                            <td className="p-4 text-sm">
                                                <span className={`px-2 py-1 rounded text-xs font-bold border ${quiz.singleAttempt ? 'border-orange-500/30 text-orange-400 bg-orange-500/10' : 'border-blue-500/30 text-blue-400 bg-blue-500/10'}`}>
                                                    {quiz.singleAttempt ? 'Single Attempt' : 'Multiple Attempt'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link href={`/admin/edit-quiz/${quiz._id}`}>
                                                        <button className="p-2 hover:bg-blue-500/20 text-blue-500 rounded-lg transition-colors">
                                                            <FileText className="w-4 h-4" />
                                                        </button>
                                                    </Link>
                                                    <button onClick={() => handleDelete(quiz._id)} className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Cards */}
                        <div className="md:hidden space-y-4 p-4">
                            {filteredQuizzes.map(quiz => (
                                <div key={quiz._id} className="glass p-4 rounded-xl border border-white/10 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-bold text-lg text-white">{quiz.title}</h3>
                                        <button
                                            onClick={() => handleToggleActive(quiz._id, quiz.isActive)}
                                            className={`text-[10px] uppercase font-bold px-2 py-1 rounded border ${quiz.isActive !== false ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-gray-500/30 text-gray-400 bg-gray-500/10'}`}
                                        >
                                            {quiz.isActive !== false ? 'Active' : 'Inactive'}
                                        </button>
                                    </div>
                                    <div className="text-sm text-gray-400 border-t border-white/5 pt-3 space-y-1">
                                        <div className="flex justify-between"><span>Batch:</span> <span className="text-white">{Array.isArray(quiz.targetBatch) ? quiz.targetBatch.join(', ') : quiz.targetBatch}</span></div>
                                        <div className="flex justify-between"><span>Details:</span> <span className="text-white">{quiz.questions?.length || 0} Qs • {quiz.totalMarks} Marks</span></div>
                                        <div className="flex justify-between"><span>Attempt Type:</span> <span className={quiz.singleAttempt ? 'text-orange-400' : 'text-blue-400'}>{quiz.singleAttempt ? 'Single' : 'Multiple'}</span></div>
                                    </div>
                                    <div className="flex gap-2 justify-end pt-3">
                                        <Link href={`/admin/edit-quiz/${quiz._id}`} className="flex-1">
                                            <button className="w-full py-2 bg-blue-500/10 text-blue-400 rounded-lg text-sm font-bold">Edit</button>
                                        </Link>
                                        <button onClick={() => handleDelete(quiz._id)} className="px-4 py-2 bg-red-500/10 text-red-400 rounded-lg text-sm font-bold">Delete</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="p-12 text-center text-gray-500">
                        <Filter className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p>No quizzes found matching your criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
