const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const User = require('../models/User');
const Quiz = require('../models/Quiz');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder', // User needs to set this
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder'
});

// Create Order
router.post('/order', auth, async (req, res) => {
    try {
        const { quizId } = req.body;
        const quiz = await Quiz.findById(quizId);
        if (!quiz) return res.status(404).json({ msg: 'Quiz not found' });

        const options = {
            amount: quiz.price * 100, // amount in paisa
            currency: "INR",
            receipt: `receipt_${Date.now()}_${req.user.id.slice(-6)}`
        };

        const order = await razorpay.orders.create(options);
        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Verify Payment
router.post('/verify', auth, async (req, res) => {
    try {
        const { quizId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder')
            .update(body.toString())
            .digest('hex');

        if (expectedSignature === razorpay_signature) {
            // Payment Success - Update User
            await User.findByIdAndUpdate(req.user.id, {
                $addToSet: { purchasedQuizzes: quizId }
            });
            res.json({ success: true, msg: 'Payment Verified' });
        } else {
            res.status(400).json({ success: false, msg: 'Invalid Signature' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
