"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

export default function Signup() {
    const router = useRouter();
    const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', batch: '' });
    const [batches, setBatches] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchBatches = async () => {
            try {
                const res = await api.get('/student/batches');
                setBatches(res.data);
                if (res.data.length > 0) {
                    setForm(prev => ({ ...prev, batch: res.data[0].name }));
                }
            } catch (err) {
                console.error('Failed to fetch batches');
            }
        };
        fetchBatches();
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/register', form);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            // Trigger storage event or context update if possible, but Navbar handles path change
            router.push('/dashboard');
        } catch (err) {
            setError(err.response?.data?.msg || 'Signup failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-[80vh]">
            <div className="glass p-8 rounded-2xl w-full max-w-md space-y-6 animate-pulse-once">
                <h2 className="text-3xl font-bold text-center gradient-text">Create Account</h2>
                {error && <p className="text-red-400 text-center bg-red-500/10 p-2 rounded text-sm">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="text" name="name" placeholder="Full Name" onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-primary transition text-white placeholder-gray-500" />
                    <input type="email" name="email" placeholder="Email Address" onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-primary transition text-white placeholder-gray-500" />
                    <input type="password" name="password" placeholder="Password" onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-primary transition text-white placeholder-gray-500" />
                    <input type="tel" name="phone" placeholder="Phone Number" onChange={handleChange} required className="w-full bg-white/5 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-primary transition text-white placeholder-gray-500" />
                    <div className="space-y-1">
                        <label className="text-xs text-gray-400 ml-1">Select Batch</label>
                        <select name="batch" onChange={handleChange} value={form.batch} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 focus:outline-none focus:border-primary transition text-white">
                            {batches.map(b => <option key={b._id} value={b.name} className="text-black bg-white font-bold">{b.name}</option>)}
                        </select>
                    </div>
                    <button disabled={loading} className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 py-3 rounded-lg font-bold transition-all transform hover:scale-105 disabled:opacity-50 shadow-lg shadow-primary/25">
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </button>
                </form>
                <p className="text-center text-gray-400">Already have an account? <Link href="/login" className="text-primary hover:underline">Login</Link></p>
            </div>
        </div>
    );
}
