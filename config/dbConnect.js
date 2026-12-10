// config/db.js
const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        console.log("process",process.env.MONGO_URI)
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected...');
    } catch (err) {
        console.error("errrr",err.message);
        // Exit process with failure
        process.exit(1);
    }
};

module.exports = connectDB;