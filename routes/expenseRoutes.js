const router = require('express').Router();
const c = require('../controllers/expenseController');

const wrap = fn => (req, res, next) => fn(req, res).catch(next);

router.route('/').get(wrap(c.list)).post(wrap(c.create));
router.route('/:id').put(wrap(c.update)).delete(wrap(c.remove));

module.exports = router;