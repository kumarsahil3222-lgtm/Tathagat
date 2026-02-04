const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    batch: { type: String, required: true },
    isBlocked: { type: Boolean, default: false },
    purchasedQuizzes: [{ type: String }],
    sessionToken: { type: String },
    lastDevice: { type: String },
    lastLogin: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
