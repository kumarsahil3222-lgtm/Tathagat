const Admin = require('./models/Admin');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
    try {
        const email = 'udanthakur3222@gmail.com';
        const password = 'securePassword123';

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Upsert: Update if exists, Insert if not
        await Admin.findOneAndUpdate(
            { email },
            { email, password: hashedPassword },
            { upsert: true, new: true }
        );

        console.log('Admin Credential Reset Successful');
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
});
