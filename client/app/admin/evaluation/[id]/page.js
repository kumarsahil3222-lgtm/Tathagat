"use client";
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, CheckCircle, ArrowLeft } from 'lucide-react';

export default function GradeResult({ params }) {
    // Correctly unwrap params using React.use()
    const unwrappedParams = use(params);
    const id = unwrappedParams.id;

    const router = useRouter();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [marks, setMarks] = useState({}); // { questionIndex: marks }
    const [feedback, setFeedback] = useState('');

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const res = await api.get(`/admin/results/${id}`);
                setResult(res.data);
                // Initialize marks state with existing awarded marks or 0
                const initialMarks = {};
                res.data.answers.forEach(a => {
                    initialMarks[a.questionIndex] = a.marksAwarded || 0;
                });
                setMarks(initialMarks);
                setFeedback(res.data.feedback || '');
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchResult();
    }, [id]);

    const handleMarkChange = (qIndex, val, max) => {
        if (val === '') {
            setMarks({ ...marks, [qIndex]: '' });
            return;
        }
        let value = parseFloat(val);
        if (value < 0) value = 0;
        if (value > max) {
            value = max; // Cap at max
        }
        setMarks({ ...marks, [qIndex]: value });
    };

    const handlePublish = async () => {
        setSubmitting(true);
        try {
            const marksArray = Object.keys(marks).map(qIdx => ({
                questionIndex: parseInt(qIdx),
                marks: marks[qIdx]
            }));

            await api.post(`/admin/results/${id}/evaluate`, {
                marksArray,
                feedback
            });
            alert('Result Published Successfully');
            router.push('/admin/evaluation');
        } catch (err) {
            console.error(err);
            alert('Failed to publish result');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!result) return <div className="text-center pt-20">Result not found</div>;

    return (
        <div className="space-y-8 max-w-4xl mx-auto pb-20">
            <button
                onClick={() => router.back()}
                className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-primary transition-colors hover:-translate-x-1 transform duration-200"
            >
                <ArrowLeft className="w-5 h-5" /> Back to Evaluations
            </button>

            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold">{result.quiz?.title || 'Deleted Quiz'}</h1>
                    <p className="text-gray-600 dark:text-gray-400 text-lg">Student: <span className="text-gray-900 dark:text-white font-semibold">{result.student?.name || 'Unknown Student'}</span></p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-gray-500">Submitted on</p>
                    <p className="text-gray-900 dark:text-gray-200">{new Date(result.createdAt).toLocaleDateString()}</p>
                </div>
            </div>

            <div className="space-y-6">
                {result.answers.map((ans, i) => {
                    // Match question from quiz definition
                    const quizQuestions = result.quiz?.questions || [];
                    const questionDef = quizQuestions[ans.questionIndex] || quizQuestions.find(q => q.id === ans.questionIndex);
                    // Fallback to index if schema doesn't match perfectly, ensuring robustness

                    // If questions are just an array in DB, questionIndex should map directly.
                    // However, `result.quiz.questions` might be an array of objects.

                    // Simple check:
                    const questionText = questionDef ? questionDef.text : `Question ${ans.questionIndex + 1}`;
                    const questionType = questionDef ? questionDef.type : 'Unknown';
                    const maxMarks = questionDef ? questionDef.marks : 0;

                    return (
                        <div key={i} className="glass p-6 rounded-xl space-y-4">
                            <div className="flex justify-between">
                                <h3 className="text-lg font-bold">Q{i + 1}: {questionText}</h3>
                                <span className="text-xs px-2 py-1 bg-surface rounded uppercase text-foreground border border-white/10">{questionType}</span>
                            </div>

                            <div className="bg-surface p-4 rounded-lg border-l-4 border-secondary overflow-hidden shadow-inner">
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Student Answer:</p>
                                <div className="whitespace-pre-wrap break-words font-mono text-lg w-full text-foreground">
                                    {(() => {
                                        if (questionType === 'MCQ' && questionDef?.options) {
                                            const idx = parseInt(ans.answer);
                                            if (!isNaN(idx) && questionDef.options[idx]) {
                                                return `${String.fromCharCode(65 + idx)}. ${questionDef.options[idx]}`;
                                            }
                                        }
                                        return ans.answer?.toString() || ans.selectedOption?.toString() || 'No Answer';
                                    })()}
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-4 bg-surface p-3 rounded-lg border border-white/5">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Marks Awarded (Max {maxMarks}):</label>
                                <input
                                    type="number"
                                    min="0"
                                    max={maxMarks}
                                    value={marks[ans.questionIndex] !== undefined ? marks[ans.questionIndex] : (ans.marksAwarded ?? '')}
                                    onChange={(e) => handleMarkChange(ans.questionIndex, e.target.value, maxMarks)}
                                    className="bg-background border border-white/10 rounded px-3 py-1 w-20 text-center font-bold focus:border-primary focus:outline-none text-foreground"
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="glass p-6 rounded-xl space-y-4">
                <h3 className="text-xl font-bold">Overall Feedback</h3>
                <textarea
                    className="w-full bg-surface border border-white/10 rounded-lg p-4 focus:outline-none focus:border-primary min-h-[100px] text-foreground placeholder-gray-500"
                    placeholder="Enter helpful feedback for the student..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                ></textarea>
            </div>

            <button onClick={handlePublish} disabled={submitting} className="fixed bottom-8 right-8 bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-full font-bold shadow-xl shadow-green-500/25 hover:scale-105 transition-transform flex items-center gap-2">
                <CheckCircle className="w-5 h-5" /> {submitting ? 'Publishing...' : 'Publish Result'}
            </button>
        </div>
    );
}
