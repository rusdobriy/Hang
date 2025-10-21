const express = require('express');
const router = express.Router();

// Mock user data
const mockUser = {
  id: '1',
  name: 'Test User',
  email: 'test@example.com',
  picture: 'https://via.placeholder.com/150'
};

// Simple login - just returns mock user
router.post('/login', (req, res) => {
  // In a real app, you'd validate credentials here
  req.session.user = mockUser;
  res.json({ 
    success: true, 
    user: mockUser,
    message: 'Logged in successfully' 
  });
});

// Get current user
router.get('/user', (req, res) => {
  if (req.session.user) {
    res.json(req.session.user);
  } else {
    res.status(401).json({ message: 'Not authenticated' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Error logging out' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

// Mock Google auth endpoints for frontend compatibility
router.get('/google', (req, res) => {
  // Redirect to a simple login page or auto-login
  req.session.user = mockUser;
  res.redirect(process.env.FRONTEND_URL + '/dashboard');
});

module.exports = router;