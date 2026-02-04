"use client";
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { User, Mail, Phone, BookOpen, Loader2, Shield, Lock, Save } from 'lucide-react';

export default function ProfilePage() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Password Reset State
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
    const [message, setMessage] = useState({ type: '', text: '' });
    const [passLoading, setPassLoading] = useState(false);

    const handlePasswordChange = (e) => {
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handlePasswordSubmit = async (e) => {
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

        setPassLoading(true);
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
            setPassLoading(false);
        }
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/student/profile');
                setUser(res.data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    if (loading) return (
        <div className="flex justify-center items-center h-[calc(100vh-80px)]">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
    );

    if (!user) return null;

    return (
        <div className="container mx-auto px-4 py-12 max-w-3xl animate-fade-in-up">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 shadow-lg shadow-primary/10">
                    <User className="w-8 h-8 text-primary" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold">My Profile</h1>
                    <p className="text-gray-400">View your personal details</p>
                </div>
            </div>

            <div className="glass p-8 rounded-2xl border border-white/10 space-y-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-20 pointer-events-none">
                    <Shield className="w-32 h-32 text-primary" />
                </div>

                <div className="grid md:grid-cols-2 gap-8 relative z-10">
                    <div className="space-y-2">
                        <label className="text-sm text-gray-400 flex items-center gap-2">
                            <User className="w-4 h-4" /> Full Name
                        </label>
                        <div className="bg-black/40 border border-white/10 p-4 rounded-xl font-bold text-lg text-white/90 cursor-not-allowed opacity-80 select-none">
                            {user.name}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-gray-400 flex items-center gap-2">
                            <Mail className="w-4 h-4" /> Email Address
                        </label>
                        <div className="bg-black/40 border border-white/10 p-4 rounded-xl font-bold text-lg text-white/90 cursor-not-allowed opacity-80 select-none">
                            {user.email}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-gray-400 flex items-center gap-2">
                            <Phone className="w-4 h-4" /> Phone Number
                        </label>
                        <div className="bg-black/40 border border-white/10 p-4 rounded-xl font-bold text-lg text-white/90 cursor-not-allowed opacity-80 select-none">
                            {user.phone || 'N/A'}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-gray-400 flex items-center gap-2">
                            <BookOpen className="w-4 h-4" /> Batch
                        </label>
                        <div className="bg-black/40 border border-white/10 p-4 rounded-xl font-bold text-lg text-primary cursor-not-allowed opacity-100 select-none bg-primary/5">
                            {user.batch || 'Unassigned'}
                        </div>
                    </div>
                </div>

                <div className="pt-6 border-t border-white/10 text-center">
                    <p className="text-xs text-gray-500">
                        Profile details are managed by the administration. <br />
                        Contact your teacher to update any incorrect information.
                    </p>
                </div>
            </div>

            {/* Change Password Section */}
            <div className="glass p-8 rounded-2xl border border-white/10 space-y-6 mt-8">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Lock className="w-5 h-5 text-secondary" /> Security Settings
                </h2>

                <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-xl">
                    {message.text && (
                        <div className={`p-4 rounded-lg text-sm ${message.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                            {message.text}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm text-gray-400 mb-1">Current Password</label>
                        <input
                            type="password"
                            name="current"
                            value={passwords.current}
                            onChange={handlePasswordChange}
                            required
                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-primary transition-all"
                            placeholder="Enter your current password"
                        />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-1">New Password</label>
                            <input
                                type="password"
                                name="new"
                                value={passwords.new}
                                onChange={handlePasswordChange}
                                required
                                className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-primary transition-all"
                                placeholder="Min 6 characters"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-400 mb-1">Confirm Password</label>
                            <input
                                type="password"
                                name="confirm"
                                value={passwords.confirm}
                                onChange={handlePasswordChange}
                                required
                                className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-primary transition-all"
                                placeholder="Re-enter new password"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={passLoading}
                            className="bg-secondary hover:bg-secondary/80 text-white px-6 py-2 rounded-lg font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {passLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            Update Password
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
