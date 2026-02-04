"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Eye, EyeOff } from 'lucide-react';

export default function AdminLogin() {
    const router = useRouter();
    const [form, setForm] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/admin-login', form);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            router.push('/admin');
        } catch (err) {
            setError(err.response?.data?.msg || 'Admin Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-[80vh]">
            <div className="glass p-8 rounded-2xl w-full max-w-md space-y-6 border border-red-500/20 shadow-xl shadow-red-900/10">
                <h2 className="text-3xl font-bold text-center text-red-400">Admin Portal</h2>
                {error && <p className="text-red-400 text-center bg-red-500/10 p-2 rounded text-sm">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="email" name="email" placeholder="Admin Email" onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-red-500 transition text-white placeholder-gray-500" />
                    <div className="relative">
                        <input type={showPassword ? "text" : "password"} name="password" placeholder="Password" onChange={handleChange} required autoComplete="new-password" className="w-full bg-white/5 border border-white/10 rounded-lg p-3 pr-10 focus:outline-none focus:border-red-500 transition text-white placeholder-gray-500" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                    <button disabled={loading} className="w-full bg-red-600 hover:bg-red-700 py-3 rounded-lg font-bold transition-all transform hover:scale-105 disabled:opacity-50 text-white shadow-lg shadow-red-500/25">
                        {loading ? 'Verifying...' : 'Access Dashboard'}
                    </button>
                </form>
                <div className="text-center">
                    <Link href="/login" className="text-sm text-gray-500 hover:text-gray-300">Return to Student Login</Link>
                </div>
            </div>
        </div>
    );
}
