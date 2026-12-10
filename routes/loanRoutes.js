const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const c = require('../controllers/loanController');

const os = require('os'); // for vercel

// const dir = path.join(__dirname, '..', 'uploads', 'ids');
// fs.mkdirSync(dir, { recursive: true });

// Vercel only allows writing to the temp folder
const dir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'ids')
  : path.join(__dirname, '..', 'uploads', 'ids');
fs.mkdirSync(dir, { recursive: true });

const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + types[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(types[file.mimetype])),
}).single('idPhoto');

// forwards async errors and removes the upload if saving failed
const wrap = fn => (req, res, next) => fn(req, res).catch(err => {
  if (req.file) fs.unlink(req.file.path, () => {});
  next(err);
});

router.get('/history', wrap(c.history));
router.route('/').get(wrap(c.list)).post(upload, wrap(c.create));
router.route('/:id').put(upload, wrap(c.update)).delete(wrap(c.remove));
router.post('/:id/transactions', wrap(c.addTransactions));
router.delete('/:id/transactions/:txnId', wrap(c.removeTransaction));

module.exports = router;
