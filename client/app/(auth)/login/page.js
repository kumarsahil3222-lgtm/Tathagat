"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Eye, EyeOff } from 'lucide-react';

export default function Login() {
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
            const res = await api.post('/auth/login', form);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            router.push('/dashboard');
        } catch (err) {
            setError(err.response?.data?.msg || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-[80vh]">
            <div className="glass p-8 rounded-2xl w-full max-w-md space-y-6">
                <h2 className="text-3xl font-bold text-center gradient-text">Student Login</h2>
                {error && <p className="text-red-400 text-center bg-red-500/10 p-2 rounded text-sm">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="email" name="email" placeholder="Email Address" onChange={handleChange} required className="input-field" />
                    <div className="relative">
                        <input type={showPassword ? "text" : "password"} name="password" placeholder="Password" onChange={handleChange} required autoComplete="new-password" className="input-field pr-10" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary transition-colors">
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                    <button disabled={loading} className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 py-3 rounded-lg font-bold transition-all transform hover:scale-105 disabled:opacity-50 shadow-lg shadow-primary/25 text-white">
                        {loading ? 'Logging In...' : 'Login'}
                    </button>
                </form>
                <div className="text-center space-y-4">
                    <p className="text-gray-600 dark:text-gray-400">
                        New User? <Link href="/signup" className="text-primary hover:underline font-semibold">Register</Link>
                    </p>
                    <div className="border-t border-white/10 pt-4">
                        <Link href="/admin/login" className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">Admin Access</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
