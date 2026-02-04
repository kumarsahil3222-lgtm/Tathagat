const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function (req, res, next) {
    const token = req.header('x-auth-token');
    if (!token) return res.status(401).json({ msg: 'No token, authorization denied' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;

        // Single Device Enforcement for Students
        if (req.user.role === 'student') {
            const user = await User.findById(req.user.id).select('sessionToken');
            if (!user) return res.status(401).json({ msg: 'User not found' });

            // If DB has a token and it doesn't match current request -> Logout
            // Note: If DB has no token, we might allow (legacy) or block. 
            // For safety, if user exists but token mismatch, block.
            if (user.sessionToken && user.sessionToken !== token) {
                return res.status(401).json({ msg: 'Session expired. You logged in from another device.', isDualLogin: true });
            }
        }

        next();
    } catch (err) {
        console.error('Auth Middleware Error:', err.message);
        res.status(401).json({ msg: 'Token is not valid' });
    }
};
