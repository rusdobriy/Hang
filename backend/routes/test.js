const express = require('express');
const router = express.Router();

// Simple test route
router.get('/', (req, res) => {
  res.json({ message: 'Test route working!' });
});

router.get('/ping', (req, res) => {
  res.json({ message: 'Pong!' });
});

module.exports = router;