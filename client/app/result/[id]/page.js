"use client";
import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2, Download, CheckCircle, XCircle, AlertCircle, Clock, ArrowLeft } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ResultPage({ params }) {
    // Unwrap params using React.use()
    const unwrappedParams = use(params);
    const id = unwrappedParams.id;

    const router = useRouter();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const res = await api.get(`/student/result/${id}`);
                setResult(res.data);
            } catch (err) {
                console.error(err);
                // router.push('/dashboard');
            } finally {
                setLoading(false);
            }
        };
        fetchResult();
    }, [id]);

    const downloadPDF = () => {
        const doc = new jsPDF();

        // Header
        doc.setFillColor(99, 102, 241); // Indigo color
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.text('Tathagat Study Centre', 105, 20, { align: 'center' });
        doc.setFontSize(12);
        doc.text('Excellence in Education', 105, 30, { align: 'center' });

        // User Info
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.text(`Name: ${result.student.name}`, 20, 60);
        doc.text(`Batch: ${result.student.batch}`, 20, 70);
        doc.text(`Quiz: ${result.quiz.title}`, 20, 80);
        doc.text(`Date: ${new Date(result.createdAt).toLocaleDateString()}`, 150, 60);

        // Score
        const percentage = Math.round((result.totalScore / result.quiz.totalMarks) * 100);
        const status = percentage >= 40 ? 'Pass' : 'Fail';

        doc.setFontSize(16);
        doc.setTextColor(percentage >= 40 ? 0 : 200, percentage >= 40 ? 128 : 0, 0); // Green for Pass, Red for Fail
        doc.text(`Result: ${status} (${percentage}%)`, 150, 80);
        doc.text(`Score: ${result.totalScore} / ${result.quiz.totalMarks}`, 150, 90);

        // AutoTable
        const tableData = result.answers.map((ans, i) => {
            const questionText = result.quiz.questions[ans.questionIndex]?.text || `Question ${i + 1}`;
            return [
                i + 1,
                questionText.substring(0, 50) + '...',
                ans.marksAwarded
            ];
        });

        autoTable(doc, {
            startY: 100,
            head: [['#', 'Question', 'Marks']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [99, 102, 241] }
        });

        // Footer
        // After using the imported function, usually doc.lastAutoTable is updated, 
        // OR we can use the `didDrawPage` hook to know position.
        // But let's fallback to 150 if property is missing.
        const finalY = (doc).lastAutoTable?.finalY || 150;
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('This is a computer-generated document. No signature required.', 105, finalY + 20, { align: 'center' });

        doc.save(`${result.student.name}_${result.quiz.title}_Report.pdf`);
    };

    if (loading) return <div className="flex justify-center pt-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!result) return <div className="text-center pt-20">Result Not Found</div>;

    const percentage = Math.round((result.totalScore / result.quiz.totalMarks) * 100);

    let grade = { label: 'Fail', color: 'bg-red-500 text-white' };
    let borderClass = 'bg-gradient-to-r from-red-900/40 to-red-600/20 border border-red-500/30';

    if (percentage === 100) {
        grade = { label: 'Outstanding', color: 'bg-purple-500 text-white' };
        borderClass = 'bg-gradient-to-r from-purple-900/40 to-purple-600/20 border border-purple-500/30';
    } else if (percentage >= 75) {
        grade = { label: 'Distinction', color: 'bg-blue-500 text-white' };
        borderClass = 'bg-gradient-to-r from-blue-900/40 to-blue-600/20 border border-blue-500/30';
    } else if (percentage >= 60) {
        grade = { label: 'First Class', color: 'bg-green-500 text-black' };
        borderClass = 'bg-gradient-to-r from-green-900/40 to-green-600/20 border border-green-500/30';
    } else if (percentage >= 50) {
        grade = { label: 'Second Class', color: 'bg-yellow-500 text-black' };
        borderClass = 'bg-gradient-to-r from-yellow-900/40 to-yellow-600/20 border border-yellow-500/30';
    } else if (percentage >= 40) {
        grade = { label: 'Pass', color: 'bg-orange-500 text-white' };
        borderClass = 'bg-gradient-to-r from-orange-900/40 to-orange-600/20 border border-orange-500/30';
    }

    const isPending = result.status === 'Pending';

    return (
        <div className="space-y-8 max-w-4xl mx-auto pb-20">
            <button
                onClick={() => router.push('/dashboard')}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors hover:-translate-x-1 transform duration-200"
            >
                <ArrowLeft className="w-5 h-5" /> Back to Dashboard
            </button>
            {/* Header Card */}
            <div className={`p-8 rounded-2xl flex flex-col md:flex-row justify-between items-center ${isPending ? 'bg-gradient-to-r from-yellow-900/40 to-yellow-600/20 border border-yellow-500/30' : borderClass}`}>
                <div>
                    <h1 className="text-3xl font-bold">{result.quiz.title}</h1>
                    <p className="text-gray-300 mt-2">Completed on {new Date(result.createdAt).toLocaleString()}</p>
                </div>
                {isPending ? (
                    <div className="text-center mt-6 md:mt-0 flex flex-col items-center">
                        <Clock className="w-12 h-12 text-yellow-500 mb-2" />
                        <span className="px-4 py-1 rounded-full text-sm font-bold uppercase bg-yellow-500 text-black">
                            Evaluation Pending
                        </span>
                        <p className="mt-2 text-sm text-gray-300">Wait for admin review</p>
                    </div>
                ) : (
                    <div className="text-center mt-6 md:mt-0">
                        <div className="text-5xl font-bold mb-2">{percentage}%</div>
                        <span className={`px-4 py-1 rounded-full text-sm font-bold uppercase ${grade.color}`}>
                            {grade.label}
                        </span>
                        <p className="mt-2 text-sm text-gray-300">{result.totalScore} / {result.quiz.totalMarks} Marks</p>
                    </div>
                )}
            </div>

            {/* Action Bar */}
            {!isPending && (
                <div className="flex justify-end">
                    <button onClick={downloadPDF} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-6 py-2 rounded-lg transition-all border border-white/10">
                        <Download className="w-4 h-4" /> Download Report Card
                    </button>
                </div>
            )}

            {/* Feedback Section */}
            {result.feedback && (
                <div className="glass p-6 rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5">
                    <h3 className="text-lg font-bold flex items-center gap-2 text-yellow-500"><AlertCircle className="w-5 h-5" /> Teacher Feedback</h3>
                    <p className="mt-2 text-gray-300 italic">"{result.feedback}"</p>
                </div>
            )}

            {/* Detailed Breakdown */}
            <div className="space-y-6">
                <h2 className="text-2xl font-bold">Performance Breakdown</h2>
                {result.answers.map((ans, i) => {
                    const question = result.quiz.questions[ans.questionIndex] || {}; // Fallback
                    const isSubjectivePending = question.type === 'Subjective' && isPending;
                    const isCorrect = ans.marksAwarded > 0;

                    const borderColor = isSubjectivePending ? 'border-yellow-500/20' : (isCorrect ? 'border-green-500/20' : 'border-red-500/20');
                    const marksText = isSubjectivePending ? 'Pending' : `${ans.marksAwarded} Marks`;
                    const marksColor = isSubjectivePending ? 'text-yellow-400' : (isCorrect ? 'text-green-400' : 'text-red-400');

                    return (
                        <div key={i} className={`glass p-6 rounded-xl border ${borderColor}`}>
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="font-bold text-lg"><span className="text-gray-400">Q{i + 1}.</span> {question.text}</h3>
                                <span className={`font-bold ${marksColor}`}>{marksText}</span>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 text-sm">
                                <div className="bg-white/5 p-3 rounded-lg overflow-hidden">
                                    <p className="text-gray-400 mb-1">Your Answer</p>
                                    <div className="flex items-start gap-2">
                                        <div className="mt-0.5 flex-shrink-0">
                                            {isSubjectivePending ? (
                                                <Clock className="w-4 h-4 text-yellow-500" />
                                            ) : (
                                                isCorrect ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />
                                            )}
                                        </div>
                                        <div className="break-words whitespace-pre-wrap min-w-0 w-full text-gray-200">
                                            {question.type === 'MCQ'
                                                ? question.options[parseInt(ans.answer)] || 'No Attempt'
                                                : ans.answer}
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-white/5 p-3 rounded-lg overflow-hidden">
                                    <p className="text-gray-400 mb-1">Correct Answer</p>
                                    <div className="flex items-start gap-2 text-green-400">
                                        <div className="mt-0.5 flex-shrink-0">
                                            <CheckCircle className="w-4 h-4" />
                                        </div>
                                        <div className="break-words whitespace-pre-wrap min-w-0 w-full">
                                            {question.type === 'MCQ'
                                                ? question.options[question.correctOption]
                                                : 'Subjective (Submitted for Review)'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
