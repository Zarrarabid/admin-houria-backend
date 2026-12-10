const fs = require('fs/promises');
const path = require('path');
const Loan = require('../models/Loan');

const removePhoto = p => p && fs.unlink(path.join(__dirname, '..', p)).catch(() => {});
const fail = (status, message) => Object.assign(new Error(message), { status });
const find = async id => {
  const loan = await Loan.findById(id);
  if (!loan) throw fail(404, 'Record not found');
  return loan;
};
const checkBalance = loan => {
  if (loan.balance < 0) throw fail(400, 'Payments cannot be more than the total loan');
};

exports.list = async (req, res) => {
  const q = String(req.query.search || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp(q, 'i');
  res.json(await Loan.find(q ? { $or: [{ qid: rx }, { name: rx }, { company: rx }] } : {}).sort('-createdAt'));
};

exports.create = async (req, res) => {
  const { qid, name, company, date, amount } = req.body;
  const loan = await Loan.create({
    qid, name, company, date,
    idPhoto: req.file && `uploads/ids/${req.file.filename}`,
    transactions: [{ type: 'loan', date, amount, description: 'Initial loan' }],
  });
  res.status(201).json(loan);
};

exports.update = async (req, res) => {
  const loan = await find(req.params.id);
  const { qid, name, company, date, amount } = req.body;
  const oldPhoto = loan.idPhoto;
  loan.set({ qid, name, company, date });
  const first = loan.transactions.find(t => t.description === 'Initial loan' && t.type === 'loan');
  if (first) first.set({ amount, date });
  if (req.file) loan.idPhoto = `uploads/ids/${req.file.filename}`;
  checkBalance(loan);
  await loan.save();
  if (req.file) await removePhoto(oldPhoto);
  res.json(loan);
};

exports.remove = async (req, res) => {
  const loan = await find(req.params.id);
  await loan.deleteOne();
  await removePhoto(loan.idPhoto);
  res.json({ message: 'Deleted' });
};

exports.addTransactions = async (req, res) => {
  const { type, items } = req.body;
  if (!Array.isArray(items) || !items.length) throw fail(400, 'Add at least one row');
  const loan = await find(req.params.id);
  items.forEach(({ date, description, amount }) => loan.transactions.push({ type, date, description, amount }));
  checkBalance(loan);
  await loan.save();
  res.status(201).json(loan);
};

exports.removeTransaction = async (req, res) => {
  const loan = await find(req.params.id);
  loan.transactions.pull(req.params.txnId);
  checkBalance(loan);
  await loan.save();
  res.json(loan);
};

exports.history = async (req, res) => {
  const loans = await Loan.find();
  const rows = loans.flatMap(l => l.transactions.map(t => ({
    ...t.toObject(), name: l.name, qid: l.qid, company: l.company,
  })));
  res.json(rows.sort((a, b) => b.date - a.date || b.createdAt - a.createdAt));
};
