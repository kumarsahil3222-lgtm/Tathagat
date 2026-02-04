const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const dotenv = require('dotenv');
const Admin = require('./models/Admin');
const bcrypt = require('bcryptjs');

dotenv.config();

const app = express();

// Connect Database
connectDB().then(async () => {
    // Seed Admin
    const email = 'udanthakur3222@gmail.com';
    const password = 'securePassword123';

    try {
        let admin = await Admin.findOne({ email });
        if (!admin) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            admin = new Admin({ email, password: hashedPassword });
            await admin.save();
            console.log('Default Admin Seeded');
        }
    } catch (err) {
        console.error('Seeding error:', err);
    }
});

// Init Middleware
app.use(express.json());
app.use(cors());

// Define Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/student', require('./routes/student'));
app.use('/api/payment', require('./routes/payment'));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
