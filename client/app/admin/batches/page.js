"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, Plus, Pencil, Trash2, Save, X } from 'lucide-react';

export default function BatchesPage() {
    const router = useRouter();
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createMode, setCreateMode] = useState(false);
    const [newBatchName, setNewBatchName] = useState('');
    const [editingBatch, setEditingBatch] = useState(null); // { id, name }

    useEffect(() => {
        fetchBatches();
    }, []);

    const fetchBatches = async () => {
        try {
            const res = await api.get('/admin/batches');
            setBatches(res.data);
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401 || err.response?.status === 403) {
                router.push('/admin/login');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/admin/batch', { name: newBatchName });
            setBatches([...batches, res.data]);
            setNewBatchName('');
            setCreateMode(false);
        } catch (err) {
            alert(err.response?.data?.msg || 'Failed to create batch');
        }
    };

    const handleUpdate = async (id, name) => {
        try {
            await api.put(`/admin/batch/${id}`, { name });
            setBatches(batches.map(b => b._id === id ? { ...b, name } : b));
            setEditingBatch(null);
        } catch (err) {
            alert('Failed to update batch');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure? Only empty batches should be deleted preferably.')) return;
        try {
            await api.delete(`/admin/batch/${id}`);
            setBatches(batches.filter(b => b._id !== id));
        } catch (err) {
            alert('Failed to delete batch');
        }
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            <div className="flex justify-between items-center">
                <h1 className="text-4xl font-bold">Manage <span className="text-primary">Batches</span></h1>
                <button onClick={() => setCreateMode(true)} className="flex items-center gap-2 bg-primary hover:bg-primary/80 px-4 py-2 rounded-lg font-bold transition-all">
                    <Plus className="w-4 h-4" /> Add Batch
                </button>
            </div>

            {createMode && (
                <form onSubmit={handleCreate} className="glass p-6 rounded-xl border border-white/10 flex gap-4 animate-fade-in-up">
                    <input
                        type="text"
                        placeholder="Enter Batch Name (e.g. Class 11)"
                        className="input-field flex-1"
                        value={newBatchName}
                        onChange={(e) => setNewBatchName(e.target.value)}
                        autoFocus
                    />
                    <button type="submit" className="bg-green-500 hover:bg-green-600 px-6 rounded-lg font-bold">Save</button>
                    <button type="button" onClick={() => setCreateMode(false)} className="bg-white/10 hover:bg-white/20 px-6 rounded-lg font-bold">Cancel</button>
                </form>
            )}

            <div className="grid gap-4">
                {batches.map(batch => (
                    <div key={batch._id} className="glass p-4 rounded-xl border border-white/10 flex justify-between items-center hover:bg-white/5 transition-colors">
                        {editingBatch?.id === batch._id ? (
                            <div className="flex items-center gap-4 flex-1">
                                <input
                                    type="text"
                                    value={editingBatch.name}
                                    onChange={(e) => setEditingBatch({ ...editingBatch, name: e.target.value })}
                                    className="input-field py-1"
                                />
                                <button onClick={() => handleUpdate(batch._id, editingBatch.name)} className="text-green-500 hover:bg-green-500/10 p-2 rounded"><Save className="w-4 h-4" /></button>
                                <button onClick={() => setEditingBatch(null)} className="text-gray-400 hover:bg-white/10 p-2 rounded"><X className="w-4 h-4" /></button>
                            </div>
                        ) : (
                            <>
                                <span className="font-bold text-lg">{batch.name}</span>
                                <div className="flex gap-2">
                                    <button onClick={() => setEditingBatch({ id: batch._id, name: batch.name })} className="p-2 hover:bg-blue-500/20 text-blue-500 rounded-lg transition-colors">
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(batch._id)} className="p-2 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                ))}

                {batches.length === 0 && !createMode && (
                    <div className="text-center text-gray-500 py-12">No batches found. Create one to get started.</div>
                )}
            </div>
        </div>
    );
}
