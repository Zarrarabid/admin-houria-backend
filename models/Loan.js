const mongoose = require('mongoose');

const txn = new mongoose.Schema({
  type: { type: String, enum: ['loan', 'payment'], required: true },
  date: { type: Date, required: true },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
}, { timestamps: true });

const schema = new mongoose.Schema({
  qid: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  idPhoto: String,
  transactions: [txn],
}, { timestamps: true, optimisticConcurrency: true, toJSON: { virtuals: true } });

const sum = (list, type) =>
  list.filter(t => t.type === type).reduce((s, t) => s + Math.round(t.amount * 100), 0) / 100;

schema.virtual('totalLoan').get(function () { return sum(this.transactions, 'loan'); });
schema.virtual('totalPaid').get(function () { return sum(this.transactions, 'payment'); });
schema.virtual('balance').get(function () { return Math.round((this.totalLoan - this.totalPaid) * 100) / 100; });
schema.virtual('status').get(function () { return this.balance > 0 ? 'pending' : 'completed'; });

module.exports = mongoose.model('Loan', schema);
