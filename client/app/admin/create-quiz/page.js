"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Trash2, Save, Wand2, Upload, ArrowLeft } from 'lucide-react';
import api from '@/lib/api';

export default function CreateQuiz() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [batches, setBatches] = useState([]);
    const [quiz, setQuiz] = useState({
        title: '',
        teacherName: '',
        description: '',
        duration: 30, // mins
        totalMarks: 0,
        targets: [], // Can hold multiple
        targetBatch: [], // Using array
        isPublic: false,
        isActive: false, // Default to Draft/Inactive as per request
        isProtected: false,
        accessCode: '',
        isPaid: false,
        price: 0,
        singleAttempt: false,
        questions: []
    });

    useEffect(() => {
        const fetchBatches = async () => {
            try {
                const res = await api.get('/admin/batches');
                setBatches(res.data);
                if (res.data.length > 0) {
                    setQuiz(prev => ({ ...prev, targetBatch: [] })); // Default empty or let user choose
                }
            } catch (err) {
                console.error(err);
                if (err.response?.status === 401 || err.response?.status === 403) {
                    router.push('/admin/login');
                }
            }
        };
        fetchBatches();
    }, []);

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const content = event.target.result;
                let parsedQuestions = [];

                if (file.name.endsWith('.json')) {
                    parsedQuestions = JSON.parse(content);
                } else if (file.name.endsWith('.csv')) {
                    const lines = content.split('\n').filter(l => l.trim());
                    parsedQuestions = lines.map((line, idx) => {
                        const cols = line.split(',');

                        // Check for Subjective: "Question Text, Subjective, Marks"
                        if (cols.length >= 2 && cols[1].trim().toLowerCase() === 'subjective') {
                            return {
                                id: Date.now() + idx,
                                text: cols[0].trim(),
                                type: 'Subjective',
                                options: [],
                                correctOption: 0,
                                marks: parseInt(cols[2]) || 5
                            };
                        }

                        // MCQ Format
                        if (cols.length >= 7) {
                            return {
                                id: Date.now() + idx,
                                text: cols[0].trim(),
                                type: 'MCQ',
                                options: [cols[1], cols[2], cols[3], cols[4]].map(o => o.trim()),
                                correctOption: parseInt(cols[5]) - 1,
                                marks: parseInt(cols[6]) || 1
                            };
                        }
                        return null;
                    }).filter(q => q);
                }

                if (parsedQuestions.length > 0) {
                    const validQuestions = parsedQuestions.map((q, i) => ({
                        id: Date.now() + i,
                        text: q.text || 'Question',
                        type: q.type || 'MCQ',
                        options: q.options || ['', '', '', ''],
                        correctOption: q.correctOption !== undefined ? q.correctOption : 0,
                        marks: q.marks || 1
                    }));
                    setQuiz(prev => ({ ...prev, questions: [...prev.questions, ...validQuestions] }));
                    alert(`Imported ${validQuestions.length} questions`);
                } else {
                    alert('No valid questions found');
                }
            } catch (err) {
                console.error(err);
                alert('Failed to parse file');
            }
        };
        reader.readAsText(file);
    };

    const addQuestion = () => {
        setQuiz({
            ...quiz,
            questions: [
                ...quiz.questions,
                {
                    id: Date.now(),
                    text: '',
                    type: 'MCQ', // MCQ or Subjective
                    options: ['', '', '', ''],
                    correctOption: 0,
                    marks: 1
                }
            ]
        });
    };

    const updateQuestion = (index, field, value) => {
        const newQuestions = [...quiz.questions];
        newQuestions[index][field] = value;
        setQuiz({ ...quiz, questions: newQuestions });
    };

    const updateOption = (qIndex, oIndex, value) => {
        const newQuestions = [...quiz.questions];
        newQuestions[qIndex].options[oIndex] = value;
        setQuiz({ ...quiz, questions: newQuestions });
    };

    const removeQuestion = (index) => {
        const newQuestions = quiz.questions.filter((_, i) => i !== index);
        setQuiz({ ...quiz, questions: newQuestions });
    };

    const calculateTotalMarks = () => {
        return quiz.questions.reduce((acc, q) => acc + parseInt(q.marks || 0), 0);
    };

    const handleSave = async () => {
        if (!quiz.title.trim()) {
            alert('Please enter a Quiz Title');
            return;
        }
        if (quiz.targetBatch.length === 0) {
            alert('Please select at least one Target Batch');
            return;
        }
        if (quiz.questions.length === 0) {
            alert('Please add at least one question');
            return;
        }

        setLoading(true);
        try {
            const payload = { ...quiz, totalMarks: calculateTotalMarks() };
            await api.post('/admin/quiz', payload);
            alert('Quiz Created Successfully!');
            router.push('/admin');
        } catch (err) {
            console.error(err);
            alert('Failed to create quiz');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <Link href="/admin" className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" /> Back to Dashboard
            </Link>

            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Create New Quiz</h1>

            {/* Basic Details */}
            <div className="glass p-8 rounded-2xl space-y-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Wand2 className="w-5 h-5 text-primary" /> Quiz Settings
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <input type="text" placeholder="Quiz Title" className="input-field" value={quiz.title} onChange={e => setQuiz({ ...quiz, title: e.target.value })} />
                    <div className="md:col-span-2 space-y-2">
                        <label className="text-sm font-bold text-gray-400 block">Target Batches</label>
                        <div className="flex flex-wrap gap-2">
                            {['All Batches', ...batches.map(b => b.name)].map(batch => {
                                const isSelected = Array.isArray(quiz.targetBatch)
                                    ? quiz.targetBatch.includes(batch)
                                    : quiz.targetBatch === batch;

                                return (
                                    <button
                                        key={batch}
                                        type="button"
                                        onClick={() => {
                                            const current = Array.isArray(quiz.targetBatch) ? quiz.targetBatch : (quiz.targetBatch ? [quiz.targetBatch] : []);
                                            let newBatches;
                                            if (batch === 'All Batches') {
                                                newBatches = ['All Batches']; // Exclusive
                                            } else {
                                                if (current.includes(batch)) {
                                                    newBatches = current.filter(b => b !== batch);
                                                } else {
                                                    newBatches = [...current.filter(b => b !== 'All Batches'), batch];
                                                }
                                            }
                                            setQuiz({ ...quiz, targetBatch: newBatches });
                                        }}
                                        className={`px-3 py-1 rounded-full text-sm border transition-all ${isSelected ? 'bg-primary border-primary text-white' : 'border-white/20 text-gray-400 hover:border-white/50'}`}
                                    >
                                        {batch}
                                    </button>
                                );
                            })}
                        </div>
                    </div>



                    <div className="md:col-span-2 flex flex-wrap gap-4">
                        <label className="flex items-center space-x-2 cursor-pointer bg-white/5 p-3 rounded-lg border border-white/10 hover:border-green-500/50 transition-colors w-max">
                            <input type="checkbox" checked={quiz.isActive || false} onChange={e => setQuiz({ ...quiz, isActive: e.target.checked })} className="form-checkbox text-green-500 rounded w-5 h-5" />
                            <span className="font-bold text-green-500">Publish Now (Active)</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer bg-white/5 p-3 rounded-lg border border-white/10 hover:border-primary/50 transition-colors w-max">
                            <input type="checkbox" checked={quiz.singleAttempt || false} onChange={e => setQuiz({ ...quiz, singleAttempt: e.target.checked })} className="form-checkbox text-primary rounded w-5 h-5" />
                            <span className="font-bold text-gray-300">Single Attempt Only</span>
                        </label>
                    </div>

                    <input type="number" placeholder="Duration (mins)" className="input-field" value={quiz.duration} onChange={e => setQuiz({ ...quiz, duration: parseInt(e.target.value) || 0 })} />
                    <input type="text" placeholder="Description (Optional)" className="input-field" value={quiz.description} onChange={e => setQuiz({ ...quiz, description: e.target.value })} />
                    <div className="md:col-span-2">
                        <input type="text" placeholder="Teacher Name (Optional - e.g. Ravi Sir)" className="input-field w-full" value={quiz.teacherName} onChange={e => setQuiz({ ...quiz, teacherName: e.target.value })} />
                    </div>
                </div>

                {/* Access Control */}
                <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                    <div className="flex flex-col space-y-2">
                        <label className="flex items-center space-x-2 cursor-pointer">
                            <input type="checkbox" checked={quiz.isProtected} onChange={e => setQuiz({ ...quiz, isProtected: e.target.checked })} className="form-checkbox text-primary rounded" />
                            <span>Is Protected?</span>
                        </label>
                        {quiz.isProtected && (
                            <input type="text" placeholder="Access Code" className="input-field" value={quiz.accessCode} onChange={e => setQuiz({ ...quiz, accessCode: e.target.value })} />
                        )}
                    </div>
                    <div className="flex flex-col space-y-2">
                        <label className="flex items-center space-x-2 cursor-pointer">
                            <input type="checkbox" checked={quiz.isPaid} onChange={e => setQuiz({ ...quiz, isPaid: e.target.checked })} className="form-checkbox text-primary rounded" />
                            <span>Is Paid?</span>
                        </label>
                        {quiz.isPaid && (
                            <input type="number" placeholder="Price (₹)" className="input-field" value={quiz.price} onChange={e => setQuiz({ ...quiz, price: parseInt(e.target.value) || 0 })} />
                        )}
                    </div>
                </div>
            </div>

            {/* Questions Builder */}
            <div className="space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold">Questions ({quiz.questions.length})</h2>
                        <span className="text-gray-400">Total Marks: <span className="text-white font-bold">{calculateTotalMarks()}</span></span>
                    </div>

                    <label className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 rounded-lg transition-colors text-sm flex items-center gap-2 text-primary font-bold">
                        <Upload className="w-4 h-4" /> Bulk Import
                        <input type="file" accept=".json,.csv" className="hidden" onChange={handleFileUpload} />
                    </label>
                </div>

                {quiz.questions.map((q, qIndex) => (
                    <div key={q.id} className="glass p-6 rounded-xl relative border border-white/5 animate-fade-in-up">
                        <button onClick={() => removeQuestion(qIndex)} className="absolute top-4 right-4 text-red-500 hover:bg-red-500/10 p-2 rounded-full transition-colors">
                            <Trash2 className="w-5 h-5" />
                        </button>

                        <div className="grid md:grid-cols-[1fr_200px] gap-4 mb-4">
                            <input type="text" placeholder={`Question ${qIndex + 1}`} className="input-field text-lg" value={q.text} onChange={e => updateQuestion(qIndex, 'text', e.target.value)} />
                            <div className="flex gap-2">
                                <select className="input-field" value={q.type} onChange={e => updateQuestion(qIndex, 'type', e.target.value)}>
                                    <option value="MCQ">MCQ</option>
                                    <option value="Subjective">Subjective</option>
                                </select>
                                <input type="number" placeholder="Marks" className="input-field w-20" value={q.marks} onChange={e => updateQuestion(qIndex, 'marks', parseInt(e.target.value) || 0)} />
                            </div>
                        </div>

                        {q.type === 'MCQ' && (
                            <div className="grid md:grid-cols-2 gap-4 ml-4">
                                {q.options.map((opt, oIndex) => (
                                    <div key={oIndex} className="flex items-center space-x-2">
                                        <input
                                            type="radio"
                                            name={`q-${q.id}`}
                                            checked={q.correctOption === oIndex}
                                            onChange={() => updateQuestion(qIndex, 'correctOption', oIndex)}
                                            className="accent-primary w-4 h-4"
                                        />
                                        <input
                                            type="text"
                                            placeholder={`Option ${oIndex + 1}`}
                                            className="input-field bg-white/5 border-none text-sm"
                                            value={opt}
                                            onChange={e => updateOption(qIndex, oIndex, e.target.value)}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {q.type === 'Subjective' && (
                            <div className="p-4 bg-white/5 rounded-lg text-gray-400 text-sm">
                                Student will be provided a text area to type their answer. Admin will grade this manually.
                            </div>
                        )}
                    </div>
                ))}

                <button onClick={addQuestion} className="w-full py-4 border-2 border-dashed border-white/10 rounded-xl hover:border-primary/50 hover:bg-white/5 transition-all text-gray-400 flex justify-center items-center gap-2">
                    <Plus className="w-5 h-5" /> Add Question
                </button>
            </div>

            {/* CSV Format Guide */}
            <div className="glass p-6 rounded-xl border border-white/10 text-sm space-y-4">
                <h3 className="font-bold text-lg text-gray-300">Bulk Import Format Guide (CSV)</h3>
                <div className="grid md:grid-cols-2 gap-8">
                    <div>
                        <h4 className="font-bold text-primary mb-2">MCQ Format (7 Columns)</h4>
                        <code className="block bg-black/30 p-3 rounded text-xs leading-relaxed text-gray-400">
                            Question Text, Option1, Option2, Option3, Option4, CorrectOption(1-4), Marks<br />
                            <span className="text-gray-500 italic">Example: What is 2+2?, 3, 4, 5, 6, 2, 5</span>
                        </code>
                    </div>
                    <div>
                        <h4 className="font-bold text-secondary mb-2">Subjective Format (3 Columns)</h4>
                        <code className="block bg-black/30 p-3 rounded text-xs leading-relaxed text-gray-400">
                            Question Text, Subjective, Marks<br />
                            <span className="text-gray-500 italic">Example: Describe gravity., Subjective, 10</span>
                        </code>
                    </div>
                </div>
            </div>

            <button onClick={handleSave} disabled={loading} className="fixed bottom-8 right-8 bg-gradient-to-r from-primary to-secondary text-white px-8 py-4 rounded-full font-bold shadow-xl shadow-primary/25 hover:scale-105 transition-transform flex items-center gap-2">
                <Save className="w-5 h-5" /> {loading ? 'Saving...' : 'Publish Quiz'}
            </button>
            <div className="pb-24"></div>
            {/* Spacer for fixed button */}
        </div>
    );
}
