// const router = require('express').Router();
// const fs = require('fs');
// const path = require('path');
// const crypto = require('crypto');
// const multer = require('multer');
// const c = require('../controllers/loanController');

// const dir = path.join(__dirname, '..', 'uploads', 'ids');
// fs.mkdirSync(dir, { recursive: true });
// const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// const upload = multer({
//   storage: multer.diskStorage({
//     destination: dir,
//     filename: (req, file, cb) => cb(null, crypto.randomUUID() + types[file.mimetype]),
//   }),
//   limits: { fileSize: 5 * 1024 * 1024 },
//   fileFilter: (req, file, cb) => cb(null, Boolean(types[file.mimetype])),
// }).single('idPhoto');


// forwards async errors and removes the upload if saving failed
// const wrap = fn => (req, res, next) => fn(req, res).catch(err => {
//   if (req.file) fs.unlink(req.file.path, () => {});
//   next(err);
// });

const router = require('express').Router();
const crypto = require('crypto');
const multer = require('multer');
const c = require('../controllers/loanController');
const IdPhoto = require('../models/IdPhoto');

const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(types[file.mimetype])),
}).single('idPhoto');

const save = async (req, res, next) => {
  if (!req.file) return next();
  try {
    req.file.filename = crypto.randomUUID() + types[req.file.mimetype];
    await IdPhoto.create({ _id: req.file.filename, data: req.file.buffer, contentType: req.file.mimetype });
    next();
  } catch (err) {
    next(err);
  }
};

const upload = [parse, save];

const wrap = fn => (req, res, next) => fn(req, res).catch(async err => {
  if (req.file) await IdPhoto.deleteOne({ _id: req.file.filename }).catch(() => {});
  next(err);
});




router.get('/history', wrap(c.history));
router.route('/').get(wrap(c.list)).post(upload, wrap(c.create));
router.route('/:id').put(upload, wrap(c.update)).delete(wrap(c.remove));
router.post('/:id/transactions', wrap(c.addTransactions));
router.delete('/:id/transactions/:txnId', wrap(c.removeTransaction));

module.exports = router;
