const mongoose = require('mongoose');
const Result = require('../server/models/Result');
const Quiz = require('../server/models/Quiz');
require('dotenv').config({ path: '../server/.env' });

const cleanup = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/tathagat', { // Hardcoding local URI as env might be tricky to load relative
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('MongoDB Connected');

        const results = await Result.find();
        const quizzes = await Quiz.find().select('_id');
        const quizIds = quizzes.map(q => q._id.toString());

        let count = 0;
        for (const r of results) {
            if (!quizIds.includes(r.quiz.toString())) {
                await Result.findByIdAndDelete(r._id);
                count++;
                console.log(`Deleted orphaned result: ${r._id}`);
            }
        }
        console.log(`Cleanup Finished: Removed ${count} orphaned results.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

cleanup();
