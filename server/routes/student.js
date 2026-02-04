const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const User = require('../models/User');
const Batch = require('../models/Batch');

// Public: Get All Batches for Signup
router.get('/batches', async (req, res) => {
    try {
        const batches = await Batch.find().sort({ createdAt: -1 });
        res.json(batches);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Student Profile
router.get('/profile', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ msg: 'User not found' });
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Quizzes for Student's Batch
router.get('/quizzes', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // Find quizzes matching batch, 'All Batches', OR Public
        const quizzes = await Quiz.find({
            $or: [{ targetBatch: user.batch }, { targetBatch: { $in: [user.batch, 'All Batches'] } }, { isPublic: true }],
            isActive: { $ne: false }
        }).populate('createdBy', 'name');

        // Manual sanitization to ensure correctOption is never sent
        const safeQuizzes = quizzes.map(quiz => {
            const quizObj = quiz.toObject();
            if (quizObj.questions) {
                quizObj.questions = quizObj.questions.map(q => {
                    const { correctOption, ...rest } = q;
                    return rest;
                });
            }
            return quizObj;
        });

        res.json(safeQuizzes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get All Results for Student
router.get('/results', auth, async (req, res) => {
    try {
        const results = await Result.find({ student: req.user.id })
            .populate('quiz', 'title totalMarks')
            .sort({ createdAt: -1 });
        res.json(results);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Single Quiz for Attempt (Hide Correct Answers)
router.get('/quiz/:id', auth, async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        // Check for Single Attempt Restriction
        if (quiz.singleAttempt) {
            const existingResult = await Result.findOne({ student: req.user.id, quiz: req.params.id });
            if (existingResult) {
                return res.status(403).json({ msg: 'You have already attempted this quiz.', code: 'ALREADY_ATTEMPTED' });
            }
        }

        // Convert to plain object FIRST to avoid Mongoose wrapper issues
        const quizObj = quiz.toObject();

        const sanitizedQuestions = quizObj.questions.map(q => {
            if (q.type === 'MCQ') {
                const { correctOption, ...rest } = q;
                return rest;
            }
            return q;
        });

        const safeQuiz = {
            ...quizObj,
            questions: sanitizedQuestions
        };

        res.json(safeQuiz);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Submit Quiz
router.post('/quiz/:id/submit', auth, async (req, res) => {
    try {
        const { answers } = req.body; // [{ questionIndex: 0, answer: 'OptionText' or index }]
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        if (quiz.singleAttempt) {
            const existingResult = await Result.findOne({ student: req.user.id, quiz: req.params.id });
            if (existingResult) {
                return res.status(403).json({ msg: 'You have already attempted this quiz.' });
            }
        }

        let score = 0;
        let hasSubjective = false;

        const processedAnswers = answers.map(ans => {
            const questionDef = quiz.questions[ans.questionIndex]; // Assuming index matches
            // Ideally, match by Question ID if available, but Index is used in previous steps.

            let marksAwarded = 0;

            if (questionDef) {
                if (questionDef.type === 'MCQ') {
                    // Check strict equality. Assuming answer coming in is the INDEX of the option.
                    if (parseInt(ans.answer) === questionDef.correctOption) {
                        marksAwarded = questionDef.marks || 1;
                        score += marksAwarded;
                    }
                } else if (questionDef.type === 'Subjective') {
                    hasSubjective = true;
                    // Marks will be 0 initially
                }
            }

            return {
                questionIndex: ans.questionIndex,
                answer: ans.answer,
                marksAwarded
            };
        });

        const result = new Result({
            student: req.user.id,
            quiz: quiz._id,
            answers: processedAnswers,
            totalScore: score, // This is tentative mainly for MCQs
            maxMarks: quiz.totalMarks,
            status: hasSubjective ? 'Pending' : 'Published'
        });

        await result.save();
        res.json(result);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Verify Access Code
router.post('/verify-code', auth, async (req, res) => {
    const { quizId, accessCode } = req.body;
    try {
        const quiz = await Quiz.findById(quizId);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        if (quiz.accessCode === accessCode) {
            res.json({ success: true });
        } else {
            res.status(400).json({ msg: 'Invalid Access Code' });
        }
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Detailed Result for Student (After Submission)
router.get('/result/:id', auth, async (req, res) => {
    try {
        const result = await Result.findById(req.params.id)
            .populate('quiz')
            .populate('student', 'name batch');

        if (!result) return res.status(404).json({ msg: 'Result not found' });

        // Check if user is owner
        if (result.student._id.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Access denied' });
        }

        res.json(result);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
