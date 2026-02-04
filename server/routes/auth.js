const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Batch = require('../models/Batch');

// Get Batches (Public)
router.get('/batches', async (req, res) => {
    try {
        const batches = await Batch.find().sort({ createdAt: 1 });
        res.json(batches);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Student Register
router.post('/register', async (req, res) => {
    const { name, email, password, phone, batch } = req.body;
    try {
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = new User({ name, email, password: hashedPassword, phone, batch });
        await user.save();

        const payload = { user: { id: user.id, role: 'student' } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5d' }, async (err, token) => {
            if (err) throw err;

            // Single Device Login
            user.sessionToken = token;
            await user.save();

            res.json({ token, user: { id: user.id, name, email, role: 'student' } });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Student Login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        if (user.isBlocked) return res.status(403).json({ msg: 'Account Blocked' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const payload = { user: { id: user.id, role: 'student' } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5d' }, async (err, token) => {
            if (err) throw err;

            // Single Device Login: Save token to DB
            user.sessionToken = token;
            user.lastDevice = req.get('User-Agent') || 'Unknown Device';
            user.lastLogin = new Date();
            await user.save();

            res.json({ token, user: { id: user.id, name: user.name, email, role: 'student' } });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Admin Login
router.post('/admin-login', async (req, res) => {
    const { email, password } = req.body;
    try {
        let admin = await Admin.findOne({ email });
        if (!admin) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const payload = { user: { id: admin.id, role: 'admin' } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5d' }, (err, token) => {
            if (err) throw err;
            res.json({ token, user: { id: admin.id, email, role: 'admin' } });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Change Password
router.put('/change-password', require('../middleware/authMiddleware'), async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        let user;
        if (req.user.role === 'admin') {
            user = await Admin.findById(req.user.id);
        } else {
            user = await User.findById(req.user.id);
        }

        if (!user) return res.status(404).json({ msg: 'User not found' });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Incorrect current password' });

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();

        res.json({ msg: 'Password updated successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

module.exports = router;
