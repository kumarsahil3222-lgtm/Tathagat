"use client";
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, User, BookOpen, Calendar, Clock, RotateCcw, ShieldAlert, CheckCircle, XCircle, ArrowLeft, Pencil, X } from 'lucide-react';
import Link from 'next/link';

export default function StudentDetailsPage({ params }) {
    const unwrappedParams = use(params);
    const id = unwrappedParams.id;

    const router = useRouter();
    const [data, setData] = useState({ user: null, results: [] });
    const [loading, setLoading] = useState(true);
    const [batches, setBatches] = useState([]); // Add batches state
    const [editModal, setEditModal] = useState(false);
    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        phone: '',
        batch: '',
        password: '' // Optional
    });

    useEffect(() => {
        // Fetch Batches
        const fetchBatches = async () => {
            try {
                const res = await api.get('/admin/batches');
                setBatches(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchBatches();

        const fetchStudent = async () => {
            try {
                const res = await api.get(`/admin/student/${id}`);
                setData(res.data);
                setEditForm({
                    name: res.data.user.name,
                    email: res.data.user.email,
                    phone: res.data.user.phone,
                    batch: res.data.user.batch,
                    password: ''
                });
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401 || err.response?.status === 403) {
                    router.push('/admin/login');
                    return;
                }
                if (err.response?.status === 404) {
                    alert('Student not found');
                    router.push('/admin/students');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchStudent();
    }, [id, router]);

    const handleToggleBlock = async () => {
        if (!confirm(`Are you sure you want to ${data.user.isBlocked ? 'UNBLOCK' : 'BLOCK'} this student?`)) return;
        try {
            const res = await api.put(`/admin/student/${id}`, { isBlocked: !data.user.isBlocked });
            setData(prev => ({ ...prev, user: res.data }));
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        try {
            const res = await api.put(`/admin/student/${id}`, editForm);
            setData(prev => ({ ...prev, user: res.data }));
            setEditModal(false);
            alert('Profile updated successfully!');
        } catch (err) {
            console.error(err);
            alert('Failed to update profile');
        }
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!data.user) return null;

    const { user, results } = data;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <Link href="/admin/students" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors w-fit">
                <ArrowLeft className="w-4 h-4" /> Back to Students
            </Link>

            {/* Profile Card */}
            <div className="glass p-8 rounded-2xl flex flex-col md:flex-row gap-8 items-start relative overflow-hidden border border-white/10">
                <div className="absolute top-0 right-0 p-32 bg-primary/10 rounded-full blur-[100px] -mr-16 -mt-16 pointer-events-none"></div>

                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-4xl font-bold text-white uppercase shadow-lg shadow-primary/20 shrink-0">
                    {user.name.charAt(0)}
                </div>

                <div className="flex-1 space-y-4 relative z-10">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            {user.name}
                            {user.isBlocked && <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full uppercase tracking-wider">Blocked</span>}
                        </h1>
                        <p className="text-gray-400">{user.email}</p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-4">
                        <div className="bg-surface p-3 rounded-lg border border-white/10">
                            <span className="text-gray-500 dark:text-gray-400 block text-xs uppercase mb-1">Batch</span>
                            <span className="font-bold text-foreground">{user.batch}</span>
                        </div>
                        <div className="bg-surface p-3 rounded-lg border border-white/10">
                            <span className="text-gray-500 dark:text-gray-400 block text-xs uppercase mb-1">Phone</span>
                            <span className="font-mono text-foreground">{user.phone}</span>
                        </div>
                        <div className="bg-surface p-3 rounded-lg border border-white/10">
                            <span className="text-gray-500 dark:text-gray-400 block text-xs uppercase mb-1">Joined</span>
                            <span className="text-foreground">{new Date(user.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="bg-surface p-3 rounded-lg border border-white/10">
                            <span className="text-gray-500 dark:text-gray-400 block text-xs uppercase mb-1">Quizzes Taken</span>
                            <span className="font-bold text-primary">{results.length}</span>
                        </div>
                    </div>

                    {/* Device Info (New) */}
                    <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-400">
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-secondary" />
                            <span>Last Login: <span className="text-foreground font-medium">{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}</span></span>
                        </div>
                        <div className="flex items-start gap-2 col-span-1 md:col-span-2" title={user.lastDevice || 'Unknown'}>
                            <ShieldAlert className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                            <span className="break-words">Device: <span className="text-foreground font-medium">{user.lastDevice || 'Unknown Device'}</span></span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3 relative z-10 w-full md:w-auto">
                    <button
                        onClick={() => setEditModal(true)}
                        className="px-6 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-2 border border-white/10 bg-surface hover:brightness-90 dark:hover:brightness-110 text-foreground"
                    >
                        <Pencil className="w-4 h-4" /> Edit Profile
                    </button>
                    <button
                        onClick={handleToggleBlock}
                        className={`px-6 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-2 border ${user.isBlocked ? 'bg-green-500/20 text-green-500 border-green-500/30 hover:bg-green-500 hover:text-white' : 'bg-red-500/20 text-red-500 border-red-500/30 hover:bg-red-500 hover:text-white'}`}
                    >
                        {user.isBlocked ? <><CheckCircle className="w-4 h-4" /> Unblock User</> : <><ShieldAlert className="w-4 h-4" /> Block User</>}
                    </button>
                </div>
            </div>

            {/* Quiz History */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-secondary" /> Quiz History & Results
                </h2>

                <div className="glass rounded-xl overflow-hidden border border-white/10">
                    {results.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-surface text-gray-500 dark:text-gray-400 uppercase text-xs font-bold border-b border-white/5">
                                    <tr>
                                        <th className="p-4">Quiz Title</th>
                                        <th className="p-4">Date</th>
                                        <th className="p-4 text-center">Score</th>
                                        <th className="p-4 text-center">Percentage</th>
                                        <th className="p-4 text-center">Status</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {results.map((res) => {
                                        const percentage = Math.round((res.totalScore / (res.quiz?.totalMarks || 1)) * 100);
                                        const passed = percentage >= 40;

                                        return (
                                            <tr key={res._id} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 font-bold text-foreground">{res.quiz?.title || 'Unknown Quiz'}</td>
                                                <td className="p-4 text-sm text-gray-500 dark:text-gray-400">
                                                    {new Date(res.createdAt).toLocaleString()}
                                                </td>
                                                <td className="p-4 text-center font-mono text-foreground">
                                                    {res.totalScore} / {res.quiz?.totalMarks}
                                                </td>
                                                <td className="p-4 text-center font-bold text-foreground">
                                                    {percentage}%
                                                </td>
                                                <td className="p-4 text-center">
                                                    <span className={`px-2 py-1 rounded text-xs font-bold ${passed ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'}`}>
                                                        {passed ? 'PASS' : 'FAIL'}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-right">
                                                    <Link href={`/admin/evaluation/${res._id}`}>
                                                        <button className="text-xs bg-surface border border-white/10 hover:brightness-90 dark:hover:brightness-110 px-3 py-1 rounded-lg transition-colors text-foreground">
                                                            Detailed View
                                                        </button>
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-12 text-center text-gray-500">
                            No quizzes attempted yet.
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {editModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-fade-in-up">
                    <div className="glass p-8 rounded-2xl w-full max-w-lg space-y-6 border border-white/20 relative">
                        <button onClick={() => setEditModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                            <X className="w-6 h-6" />
                        </button>
                        <h2 className="text-2xl font-bold">Edit Student Profile</h2>

                        <form onSubmit={handleUpdateProfile} className="space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm text-gray-400">Full Name</label>
                                    <input type="text" className="input-field" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm text-gray-400">Batch</label>
                                    <select className="input-field" value={editForm.batch} onChange={e => setEditForm({ ...editForm, batch: e.target.value })} required>
                                        {batches.length > 0 ? (
                                            batches.map(b => <option key={b._id} value={b.name} className="text-black bg-white">{b.name}</option>)
                                        ) : (
                                            <option value="" className="text-black bg-white">No Batches Found</option>
                                        )}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm text-gray-400">Email Address (ID)</label>
                                <input type="email" className="input-field" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} required />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm text-gray-400">Phone Number</label>
                                <input type="text" className="input-field" value={editForm.phone} onChange={e => {
                                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                                    setEditForm({ ...editForm, phone: val });
                                }} required />
                            </div>

                            <div className="space-y-2 pt-2 border-t border-white/10">
                                <label className="text-sm text-yellow-500 font-bold">Change Password (Optional)</label>
                                <input type="password" placeholder="Leave blank to keep current password" className="input-field" value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })} />
                            </div>

                            <button type="submit" className="w-full bg-primary hover:bg-primary/80 text-white font-bold py-3 rounded-lg transition-colors mt-4">
                                Save Changes
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
