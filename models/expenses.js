const mongoose = require('mongoose');

module.exports = mongoose.model('Expense',
    new mongoose.Schema({
        date: {
            type: Date,
            required: true,
            index: true
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0.01
        },
    }, { timestamps: true }));