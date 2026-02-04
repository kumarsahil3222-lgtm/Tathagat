"use client";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { ShieldCheck, Lock, AlertTriangle, CheckCircle, Save, ArrowLeft } from 'lucide-react';

export default function SettingsPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        // Auth Guard
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/admin/login');
            return;
        }

        // Fetch generic info from local storage or an /auth/me endpoint if existed
        // Since we don't have /auth/me, we rely on localStorage user object mostly for display
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);
    }, [router]);

    const handleChange = (e) => {
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (passwords.new !== passwords.confirm) {
            setMessage({ type: 'error', text: 'New passwords do not match' });
            return;
        }

        if (passwords.new.length < 6) {
            setMessage({ type: 'error', text: 'Password must be at least 6 characters' });
            return;
        }

        setLoading(true);
        try {
            await api.put('/auth/change-password', {
                currentPassword: passwords.current,
                newPassword: passwords.new
            });
            setMessage({ type: 'success', text: 'Password updated successfully!' });
            setPasswords({ current: '', new: '', confirm: '' });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.msg || 'Failed to update password' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in-up max-w-2xl mx-auto pb-20">
            <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" /> Back to Dashboard
            </Link>

            <h1 className="text-4xl font-bold flex items-center gap-3">
                <ShieldCheck className="w-10 h-10 text-primary" /> Settings
            </h1>

            {/* Profile Summary */}
            <div className="glass p-8 rounded-xl flex items-center gap-6 border border-white/10">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-3xl font-bold text-white uppercase shadow-lg shadow-primary/20">
                    {user?.email?.charAt(0) || 'A'}
                </div>
                <div>
                    <h2 className="text-2xl font-bold">Admin Account</h2>
                    <p className="text-gray-400">{user?.email}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-primary/20 text-primary rounded-full text-xs font-bold uppercase tracking-wider">
                        Super Admin
                    </span>
                </div>
            </div>

            {/* Change Password */}
            <div className="glass p-8 rounded-xl border border-white/10">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-secondary" /> Change Password
                </h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {message.text && (
                        <div className={`p-4 rounded-lg flex items-center gap-2 text-sm ${message.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                            {message.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            {message.text}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm text-gray-400 mb-1">Current Password</label>
                        <input
                            type="password"
                            name="current"
                            value={passwords.current}
                            onChange={handleChange}
                            required
                            className="w-full bg-black/30 border border-white/10 rounded-lg py-2 px-4 focus:outline-none focus:border-primary transition-all"
                            placeholder="Enter current password"
                        />
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-1">New Password</label>
                            <input
                                type="password"
                                name="new"
                                value={passwords.new}
                                onChange={handleChange}
                                required
                                className="w-full bg-black/30 border border-white/10 rounded-lg py-2 px-4 focus:outline-none focus:border-primary transition-all"
                                placeholder="Min 6 characters"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-400 mb-1">Confirm New Password</label>
                            <input
                                type="password"
                                name="confirm"
                                value={passwords.confirm}
                                onChange={handleChange}
                                required
                                className="w-full bg-black/30 border border-white/10 rounded-lg py-2 px-4 focus:outline-none focus:border-primary transition-all"
                                placeholder="Re-enter new password"
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-primary hover:bg-primary/80 text-white px-6 py-2 rounded-lg font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? <span className="animate-pulse">Updating...</span> : <><Save className="w-4 h-4" /> Update Password</>}
                        </button>
                    </div>
                </form>
            </div>

            {/* Application Info */}
            <div className="text-center text-gray-500 text-xs mt-12">
                <p>Tathagat Study Centre Platform v1.0.0</p>
                <p>&copy; 2026 All Rights Reserved.</p>
            </div>
        </div>
    );
}
