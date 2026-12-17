const express = require('express');
const authRoutes = require('./authRoutes');
const groupRoutes = require('./groupRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/groups', groupRoutes);

module.exports = router;
