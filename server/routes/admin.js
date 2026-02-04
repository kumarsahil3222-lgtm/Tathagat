const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const User = require('../models/User');
const Batch = require('../models/Batch');
const bcrypt = require('bcryptjs');

// Middleware to ensure admin
const adminAuth = (req, res, next) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Access denied' });
    next();
};

// Create Quiz
router.post('/quiz', [auth, adminAuth], async (req, res) => {
    try {
        const { title, description, duration, totalMarks, targetBatch, questions, isProtected, accessCode, isPaid, price, teacherName, isPublic, isActive } = req.body;

        const newQuiz = new Quiz({
            title,
            description,
            duration,
            totalMarks,
            targetBatch,
            questions,
            isProtected,
            accessCode,
            isPaid,
            price,
            teacherName,
            isPublic,
            isActive,
            singleAttempt: req.body.singleAttempt,
            createdBy: req.user.id
        });

        const quiz = await newQuiz.save();
        res.json(quiz);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: err.message });
    }
});

// Get All Quizzes for Admin
router.get('/quizzes', [auth, adminAuth], async (req, res) => {
    try {
        const quizzes = await Quiz.find().sort({ createdAt: -1 }).populate('createdBy', 'name');
        res.json(quizzes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Update Quiz (isActive, etc.)
router.put('/quiz/:id', [auth, adminAuth], async (req, res) => {
    try {
        let quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        // Update fields if provided
        const { isActive, title, description, duration, totalMarks, targetBatch, questions, isProtected, accessCode, isPaid, price, teacherName, isPublic } = req.body;

        if (isActive !== undefined) quiz.isActive = isActive;
        if (title) quiz.title = title;
        if (description) quiz.description = description;
        if (duration) quiz.duration = duration;
        if (totalMarks) quiz.totalMarks = totalMarks;
        if (targetBatch) quiz.targetBatch = targetBatch;
        if (questions) quiz.questions = questions;
        if (isProtected !== undefined) quiz.isProtected = isProtected;
        if (accessCode) quiz.accessCode = accessCode;
        if (isPaid !== undefined) quiz.isPaid = isPaid;
        if (price !== undefined) quiz.price = price;
        if (teacherName !== undefined) quiz.teacherName = teacherName;
        if (teacherName !== undefined) quiz.teacherName = teacherName;
        if (isPublic !== undefined) quiz.isPublic = isPublic;
        if (req.body.singleAttempt !== undefined) quiz.singleAttempt = req.body.singleAttempt;

        await quiz.save();
        res.json(quiz);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Delete Quiz
router.delete('/quiz/:id', [auth, adminAuth], async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        // Delete all associated results/evaluations
        await Result.deleteMany({ quiz: req.params.id });

        await Quiz.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Quiz and associated data removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Pending Results (Subjective Evaluation)
router.get('/results/pending', [auth, adminAuth], async (req, res) => {
    try {
        const results = await Result.find({ status: 'Pending' })
            .populate('student', 'name email batch')
            .populate('quiz', 'title totalMarks questions');

        // Filter out orphaned results (quiz deleted)
        const validResults = results.filter(r => r.quiz != null);
        res.json(validResults);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Published Results (History)
router.get('/results/published', [auth, adminAuth], async (req, res) => {
    try {
        const results = await Result.find({ status: 'Published' })
            .populate('student', 'name email batch')
            .populate('quiz', 'title totalMarks questions')
            .sort({ updatedAt: -1 });

        // Filter out orphaned results
        const validResults = results.filter(r => r.quiz != null);
        res.json(validResults);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Single Result for Evaluation
router.get('/results/:id', [auth, adminAuth], async (req, res) => {
    try {
        const result = await Result.findById(req.params.id)
            .populate('student', 'name email')
            .populate('quiz', 'title questions');
        if (!result) return res.status(404).json({ msg: 'Result not found' });
        res.json(result);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Publish Result (Update Marks and Feedback)
router.post('/results/:id/evaluate', [auth, adminAuth], async (req, res) => {
    try {
        const { marksArray, feedback } = req.body;
        // marksArray: [{ questionIndex: 0, marks: 5 }, ...]

        let result = await Result.findById(req.params.id);
        if (!result) return res.status(404).json({ msg: 'Result not found' });

        let totalScore = 0;

        // Update marks for specific answers
        marksArray.forEach(item => {
            const ansIndex = result.answers.findIndex(a => a.questionIndex === item.questionIndex);
            if (ansIndex !== -1) {
                result.answers[ansIndex].marksAwarded = item.marks;
            }
            totalScore += item.marks; // This logic might need to include auto-checked MCQ marks too if they are stored or re-calculated.
            // Assuming for now, this endpoint receives the FULL score calculation or just updates subjective.
            // Simplified: Re-calculate total score from all answers
        });

        // Re-sum total score
        const currentTotal = result.answers.reduce((acc, curr) => acc + (curr.marksAwarded || 0), 0);

        result.totalScore = currentTotal;
        result.feedback = feedback;
        result.status = 'Published';

        await result.save();
        res.json(result);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Create Student Account (Admin Manual)
router.post('/student', [auth, adminAuth], async (req, res) => {
    const { name, email, password, phone, batch } = req.body;

    if (!name || !email || !password || !phone || !batch) {
        return res.status(400).json({ msg: 'Please enter all fields' });
    }

    // Validate Phone (10 digits)
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phone)) {
        return res.status(400).json({ msg: 'Phone number must be exactly 10 digits' });
    }

    try {
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'Email is already registered. Please use a different email.' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = new User({ name, email, password: hashedPassword, phone, batch });
        await user.save();

        res.json({ msg: 'Student created successfully', student: user });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Dashboard Stats (Simple)
router.get('/stats', [auth, adminAuth], async (req, res) => {
    try {
        const studentCount = await User.countDocuments({ role: { $ne: 'admin' } });

        // Get existing quiz IDs to ensure we don't count orphans
        const existingQuizzes = await Quiz.find().select('_id');
        const existingQuizIds = existingQuizzes.map(q => q._id);

        const quizCount = existingQuizIds.length;

        // Count only results where the quiz actually exists
        const pendingEvaluations = await Result.countDocuments({
            status: 'Pending',
            quiz: { $in: existingQuizIds }
        });

        res.json({ studentCount, quizCount, pendingEvaluations });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get All Students
router.get('/students', [auth, adminAuth], async (req, res) => {
    try {
        const students = await User.find({ batch: { $exists: true } }).select('-password');
        res.json(students);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Update Student Profile (Block, Edit Details)
router.put('/student/:id', [auth, adminAuth], async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        const { name, email, phone, batch, password, isBlocked } = req.body;

        if (name) user.name = name;
        if (email) user.email = email;
        if (phone) {
            const phoneRegex = /^\d{10}$/;
            if (!phoneRegex.test(phone)) {
                return res.status(400).json({ msg: 'Phone number must be exactly 10 digits' });
            }
            user.phone = phone;
        }
        if (batch) user.batch = batch;
        if (isBlocked !== undefined) user.isBlocked = isBlocked;

        if (password && password.trim() !== "") {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);
        }

        await user.save();
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get Single Student Profile & History
router.get('/student/:id', [auth, adminAuth], async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) return res.status(404).json({ msg: 'User not found' });

        const results = await Result.find({ student: req.params.id })
            .populate('quiz', 'title totalMarks')
            .sort({ createdAt: -1 });

        res.json({ user, results });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Batch Management Routes

// Get All Batches
router.get('/batches', [auth, adminAuth], async (req, res) => {
    try {
        const batches = await Batch.find().sort({ createdAt: 1 });
        res.json(batches);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Create Batch
router.post('/batch', [auth, adminAuth], async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ msg: 'Batch name is required' });

        const batch = new Batch({ name });
        await batch.save();
        res.json(batch);
    } catch (err) {
        console.error(err.message);
        if (err.code === 11000) return res.status(400).json({ msg: 'Batch already exists' });
        res.status(500).send('Server Error');
    }
});

// Update Batch
router.put('/batch/:id', [auth, adminAuth], async (req, res) => {
    try {
        const { name } = req.body;
        const batch = await Batch.findByIdAndUpdate(req.params.id, { name }, { new: true });
        res.json(batch);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Delete Batch
router.delete('/batch/:id', [auth, adminAuth], async (req, res) => {
    try {
        await Batch.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Batch deleted' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Cleanup Orphaned Results (For Maintenance)
router.delete('/cleanup-orphans', [auth, adminAuth], async (req, res) => {
    try {
        const results = await Result.find();
        const quizIds = (await Quiz.find().select('_id')).map(q => q._id.toString());

        let deletedCount = 0;
        for (const result of results) {
            if (!quizIds.includes(result.quiz.toString())) {
                await Result.findByIdAndDelete(result._id);
                deletedCount++;
            }
        }

        res.json({ msg: `Cleanup complete. Removed ${deletedCount} orphaned results.` });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
