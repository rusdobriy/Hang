const express = require('express');
const { google } = require('googleapis');
const User = require('../models/User');
const Group = require('../models/Group');

const router = express.Router();

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  next();
};

// Get user's calendar events
router.get('/events', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user.accessToken) {
      return res.status(401).json({ message: 'Calendar access not authorized' });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    oauth2Client.setCredentials({
      access_token: user.accessToken,
      refresh_token: user.refreshToken
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: now.toISOString(),
      timeMax: weekFromNow.toISOString(),
      maxResults: 50,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = response.data.items.map(event => ({
      id: event.id,
      title: event.summary,
      start: event.start.dateTime || event.start.date,
      end: event.end.dateTime || event.end.date,
      description: event.description
    }));

    res.json(events);
  } catch (error) {
    console.error('Calendar API error:', error);
    res.status(500).json({ message: 'Failed to fetch calendar events' });
  }
});

// Get group availability
router.get('/group/:groupId/availability', requireAuth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    const group = await Group.findById(groupId).populate('members');
    
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is member of the group
    const isMember = group.members.some(member => member._id.toString() === req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const groupEvents = [];
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    // Get events for each member
    for (const member of group.members) {
      if (member.accessToken) {
        oauth2Client.setCredentials({
          access_token: member.accessToken,
          refresh_token: member.refreshToken
        });

        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
        
        const now = new Date();
        const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        try {
          const response = await calendar.events.list({
            calendarId: 'primary',
            timeMin: now.toISOString(),
            timeMax: weekFromNow.toISOString(),
            maxResults: 50,
            singleEvents: true,
            orderBy: 'startTime',
          });

          const memberEvents = response.data.items.map(event => ({
            id: event.id,
            title: event.summary,
            start: event.start.dateTime || event.start.date,
            end: event.end.dateTime || event.end.date,
            userId: member._id,
            userName: member.name
          }));

          groupEvents.push(...memberEvents);
        } catch (error) {
          console.error(`Failed to fetch calendar for ${member.name}:`, error);
        }
      }
    }

    // Find free time slots (simplified algorithm)
    const freeSlots = findFreeTimeSlots(groupEvents, group.members.length);

    res.json({
      groupId,
      groupName: group.name,
      members: group.members.map(m => ({ id: m._id, name: m.name, picture: m.picture })),
      events: groupEvents,
      freeSlots
    });
  } catch (error) {
    console.error('Group availability error:', error);
    res.status(500).json({ message: 'Failed to fetch group availability' });
  }
});

// Simple algorithm to find free time slots
function findFreeTimeSlots(events, memberCount) {
  const freeSlots = [];
  const now = new Date();
  const endOfWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  // Create time slots for each day (9 AM to 9 PM)
  for (let d = new Date(now); d < endOfWeek; d.setDate(d.getDate() + 1)) {
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0, 0);
    const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 21, 0, 0);
    
    // Check 2-hour slots
    for (let hour = 9; hour < 19; hour += 2) {
      const slotStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, 0, 0);
      const slotEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour + 2, 0, 0);
      
      // Check if this slot conflicts with any events
      const conflicts = events.filter(event => {
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);
        return (eventStart < slotEnd && eventEnd > slotStart);
      });
      
      // If no conflicts, this is a free slot
      if (conflicts.length === 0) {
        freeSlots.push({
          start: slotStart.toISOString(),
          end: slotEnd.toISOString(),
          duration: 120 // minutes
        });
      }
    }
  }
  
  return freeSlots;
}

module.exports = router;