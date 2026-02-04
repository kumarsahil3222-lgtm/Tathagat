"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Save, Eye, EyeOff, AlertTriangle, CheckCircle } from 'lucide-react';
import api from '@/lib/api';

export default function CreateStudent() {
    const router = useRouter();
    const [batches, setBatches] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        batch: '',
        password: ''
    });
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        const fetchBatches = async () => {
            try {
                const res = await api.get('/admin/batches');
                setBatches(res.data);
                if (res.data.length > 0) {
                    setFormData(prev => ({ ...prev, batch: res.data[0].name }));
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchBatches();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const [message, setMessage] = useState({ type: '', text: '' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (formData.phone.length !== 10) {
            setMessage({ type: 'error', text: 'Phone number must be exactly 10 digits.' });
            return;
        }

        try {
            await api.post('/admin/student', formData);
            setMessage({ type: 'success', text: 'Student Created Successfully!' });
            setTimeout(() => router.push('/admin/students'), 1500);
        } catch (err) {
            // Only log if it's not a handled 400 error to reduce console noise
            if (err.response?.status !== 400) {
                console.error(err);
            }
            setMessage({ type: 'error', text: err.response?.data?.msg || 'Failed to create student' });
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-400 hover:text-white transition-colors"
            >
                <ChevronLeft className="w-5 h-5" /> Back to Students
            </button>

            <h1 className="text-4xl font-bold">Register New Student</h1>

            {message.text && (
                <div className={`p-4 rounded-lg flex items-center gap-2 text-sm ${message.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                    {message.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                    {message.text}
                </div>
            )}

            <form onSubmit={handleSubmit} className="glass p-8 rounded-2xl space-y-6">
                <div>
                    <label className="block text-gray-400 mb-2">Full Name</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="input-field w-full"
                        required
                    />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-gray-400 mb-2">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className="input-field w-full"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-gray-400 mb-2">Phone Number</label>
                        <input
                            type="text"
                            name="phone"
                            value={formData.phone}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                                setFormData({ ...formData, phone: val });
                            }}
                            className="input-field w-full"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-gray-400 mb-2">Password</label>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            onCopy={(e) => e.preventDefault()}
                            autoComplete="new-password"
                            className="input-field w-full pr-10"
                            placeholder="Set user password"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                <div>
                    <label className="block text-gray-400 mb-2">Assign Batch</label>
                    <select
                        name="batch"
                        value={formData.batch}
                        onChange={handleChange}
                        className="input-field w-full"
                    >
                        {batches.map(b => (
                            <option key={b._id} value={b.name}>{b.name}</option>
                        ))}
                    </select>
                </div>

                <button
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/80 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all mt-4"
                >
                    <Save className="w-5 h-5" /> Create Account
                </button>
            </form>
        </div>
    );
}
