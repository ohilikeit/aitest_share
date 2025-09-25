const express = require('express');
const router = express.Router();

const uploadRoutes = require('./uploads');

router.use('/uploads', uploadRoutes);

module.exports = router;
