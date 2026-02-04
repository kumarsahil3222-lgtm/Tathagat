"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Loader2, Search, Folder, Users, ArrowLeft, ChevronRight, User, Plus } from 'lucide-react';

export default function StudentsPage() {
    const router = useRouter();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const res = await api.get('/admin/students');
                setStudents(res.data);
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401 || err.response?.status === 403) {
                    router.push('/admin/login');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, [router]);

    // Group by Batch
    const batchGroups = students.reduce((acc, std) => {
        const batch = std.batch || 'Unassigned';
        if (!acc[batch]) acc[batch] = { name: batch, count: 0, students: [] };
        acc[batch].count++;
        acc[batch].students.push(std);
        return acc;
    }, {});

    // Filter Logic
    const getDisplayStudents = () => {
        if (search) {
            const lowerSearch = search.toLowerCase();
            return students.filter(s =>
                s.name.toLowerCase().includes(lowerSearch) ||
                s.email.toLowerCase().includes(lowerSearch) ||
                (s.phone && s.phone.includes(lowerSearch))
            );
        }
        if (selectedBatch) {
            return batchGroups[selectedBatch]?.students || [];
        }
        return [];
    };

    const displayStudents = getDisplayStudents();
    const isFolderView = !search && !selectedBatch;

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="space-y-8 animate-fade-in-up">
            {isFolderView && (
                <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-2 transition-colors">
                    <ArrowLeft className="w-5 h-5" /> Back to Dashboard
                </Link>
            )}

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    {selectedBatch && !search && (
                        <button onClick={() => setSelectedBatch(null)} className="bg-white/5 hover:bg-white/10 p-2 rounded-lg transition-colors">
                            <ArrowLeft className="w-6 h-6" />
                        </button>
                    )}
                    <h1 className="text-4xl font-bold">
                        {search ? 'Search Results' : (selectedBatch || 'Student Batches')}
                    </h1>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto">
                    <Link href="/admin/students/add">
                        <button className="bg-primary hover:bg-primary/80 p-3 rounded-lg flex items-center gap-2 font-bold whitespace-nowrap">
                            <Plus className="w-5 h-5" /> <span className="hidden md:inline">Add Student</span>
                        </button>
                    </Link>

                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search student..."
                            className="input-field pl-10 w-full"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {isFolderView ? (
                // Folder Grid
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.values(batchGroups).map(group => (
                        <div key={group.name} onClick={() => setSelectedBatch(group.name)} className="glass p-6 rounded-xl cursor-pointer hover:bg-white/5 transition-all group border border-white/10 hover:border-primary/50 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Folder className="w-24 h-24 text-primary" />
                            </div>
                            <div className="relative z-10">
                                <div className="bg-primary/20 w-12 h-12 rounded-lg flex items-center justify-center mb-4 text-primary group-hover:scale-110 transition-transform">
                                    <Users className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-bold mb-1 truncate">{group.name}</h3>
                                <p className="text-gray-400 text-sm mb-4">{group.count} Students</p>
                                <div className="flex items-center text-primary text-sm font-bold">
                                    View Class <ChevronRight className="w-4 h-4 ml-1" />
                                </div>
                            </div>
                        </div>
                    ))}
                    {Object.keys(batchGroups).length === 0 && (
                        <div className="col-span-full text-center text-gray-400 py-12">No students registered yet.</div>
                    )}
                </div>
            ) : (
                // Student List
                <div className="space-y-4">
                    {displayStudents.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">No students found.</div>
                    ) : (
                        displayStudents.map(student => (
                            <Link key={student._id} href={`/admin/students/${student._id}`}>
                                <div className="glass p-6 rounded-xl flex items-center justify-between hover:bg-white/5 transition-colors group border border-white/5">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-lg font-bold text-white uppercase">
                                            {student.name.charAt(0)}
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold group-hover:text-primary transition-colors">{student.name}</h3>
                                            <p className="text-sm text-gray-400 flex items-center gap-3">
                                                <span>{student.email}</span>
                                                <span className="bg-white/10 px-2 py-0.5 rounded text-xs">{student.batch}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-gray-500">
                                        <ChevronRight className="w-5 h-5" />
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
