const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
    type: { type: String, enum: ['MCQ', 'Subjective'], required: true },
    questionText: { type: String, required: true },
    options: { type: [String], default: [] },
    correctOption: { type: Number },
    marks: { type: Number, required: true }
});

const QuizSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    duration: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    targetBatch: { type: [String], required: true },
    questions: { type: [QuestionSchema], required: true },
    isProtected: { type: Boolean, default: false },
    accessCode: { type: String },
    isPaid: { type: Boolean, default: false },
    price: { type: Number },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    teacherName: { type: String },
    isPublic: { type: Boolean, default: false },
    singleAttempt: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Quiz', QuizSchema);
