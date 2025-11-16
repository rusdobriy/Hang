const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

const router = express.Router();

// Configure Google OAuth Strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/api/auth/google/callback"
},
(accessToken, refreshToken, profile, done) => {
  try {
    if (!profile.emails || !profile.emails[0]) {
      return done(new Error('No email provided by Google'), null);
    }

    let user = User.findOne({ googleId: profile.id });
    
    if (user) {
      // Update tokens and normalize email
      user = User.update(user.id, {
        accessToken: accessToken,
        refreshToken: refreshToken,
        email: profile.emails[0].value.toLowerCase().trim()
      });
      return done(null, user);
    } else {
      // Create new user
      user = User.create({
        googleId: profile.id,
        name: profile.displayName,
        email: profile.emails[0].value.toLowerCase().trim(),
        picture: profile.photos && profile.photos[0] ? profile.photos[0].value : null,
        accessToken: accessToken,
        refreshToken: refreshToken
      });
      return done(null, user);
    }
  } catch (error) {
    console.error('OAuth error:', error);
    return done(error, null);
  }
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  try {
    const user = User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Routes
router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar.readonly'],
    accessType: 'offline',
    prompt: 'consent'
  })
);

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    // Successful authentication, redirect to dashboard
    res.redirect(process.env.FRONTEND_URL + '/dashboard');
  }
);

router.get('/user', (req, res) => {
  if (req.user) {
    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      picture: req.user.picture
    });
  } else {
    res.status(401).json({ message: 'Not authenticated' });
  }
});

router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ message: 'Error logging out' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

module.exports = router;