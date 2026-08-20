const router = require('express').Router();
router.use('/books', require('./bookRoutes'));
router.use('/borrowings', require('./borrowingRoutes'));
router.use('/test', require('./mongoTestRoutes'));
module.exports = router;
