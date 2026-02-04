const mongoose = require('mongoose');

const ResultSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    answers: [{
        questionIndex: { type: Number }, // Index of the question in the quiz array
        answer: { type: mongoose.Schema.Types.Mixed }, // String for Subjective, index/string for MCQ
        marksAwarded: { type: Number, default: 0 }
    }],
    totalScore: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 0 },
    status: { type: String, enum: ['Pending', 'Published'], default: 'Pending' },
    feedback: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Result', ResultSchema);
