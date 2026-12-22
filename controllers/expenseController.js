const Expense = require('../models/expenses');

const notFound = () => Object.assign(new Error('Expense not found'), { status: 404 });
const pick = ({ date, category, description, amount }) => ({ date, category, description, amount });

// GET /api/expenses?month=YYYY-MM
exports.list = async (req, res) => {
  const month = String(req.query.month || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ message: 'Use month=YYYY-MM' });
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  res.json(await Expense.find({ date: { $gte: start, $lt: end } }).sort({ date: -1, createdAt: -1 }));
};

exports.create = async (req, res) => res.status(201).json(await Expense.create(pick(req.body)));

exports.update = async (req, res) => {
  const doc = await Expense.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!doc) throw notFound();
  res.json(doc);
};

exports.remove = async (req, res) => {
  if (!(await Expense.findByIdAndDelete(req.params.id))) throw notFound();
  res.json({ message: 'Deleted' });
};