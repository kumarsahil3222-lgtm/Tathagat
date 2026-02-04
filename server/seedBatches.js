const mongoose = require('mongoose');
const Batch = require('./models/Batch');
require('dotenv').config();

const seedBatches = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        const defaults = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];

        for (const name of defaults) {
            const exists = await Batch.findOne({ name });
            if (!exists) {
                await Batch.create({ name });
                console.log(`Created batch: ${name}`);
            } else {
                console.log(`Batch exists: ${name}`);
            }
        }

        console.log('Seeding complete');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedBatches();
