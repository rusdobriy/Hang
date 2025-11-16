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
    const user = User.findById(req.user.id);
    
    if (!user || !user.accessToken) {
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

    // Try to refresh token if needed
    try {
      const { credentials } = await oauth2Client.refreshAccessToken();
      oauth2Client.setCredentials(credentials);
      
      // Update user tokens in database
      if (credentials.access_token) {
        User.update(user.id, {
          accessToken: credentials.access_token,
          refreshToken: credentials.refresh_token || user.refreshToken
        });
        console.log('Access token refreshed successfully');
      }
    } catch (refreshError) {
      console.log('Token refresh not needed or failed:', refreshError.message);
    }

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    // Get events from start of today to 7 days from now
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    console.log('Fetching events from:', startOfToday.toISOString(), 'to:', weekFromNow.toISOString());

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: startOfToday.toISOString(),
      timeMax: weekFromNow.toISOString(),
      maxResults: 100,
      singleEvents: true,
      orderBy: 'startTime',
    });

    console.log('Google Calendar API returned', response.data.items?.length || 0, 'events');
    
    if (response.data.items && response.data.items.length > 0) {
      console.log('\nRaw event data from Google:');
      response.data.items.forEach((event, idx) => {
        console.log(`Event ${idx + 1}:`, {
          id: event.id,
          summary: event.summary,
          start: event.start,
          end: event.end
        });
      });
    }

    const events = response.data.items ? response.data.items.map(event => ({
      id: event.id,
      title: event.summary || 'Untitled',
      start: event.start.dateTime || event.start.date,
      end: event.end.dateTime || event.end.date,
      description: event.description
    })) : [];

    console.log('\nMapped events:', JSON.stringify(events, null, 2));
    console.log('\nReturning', events.length, 'events to client');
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
    
    const group = Group.findById(groupId);
    
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    group.populate('members');

    // Check if user is member of the group
    const isMember = group.members.some(member => String(member._id || member.id) === String(req.user.id));
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const groupEvents = [];
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    console.log(`\nFetching events for group: ${group.name} with ${group.members.length} members`);
    
    // Get events for each member
    for (const member of group.members) {
      console.log(`\nProcessing member: ${member.name}`);
      
      if (member.accessToken) {
        oauth2Client.setCredentials({
          access_token: member.accessToken,
          refresh_token: member.refreshToken
        });

        try {
          const { credentials } = await oauth2Client.refreshAccessToken();
          oauth2Client.setCredentials(credentials);
          
          User.findByIdAndUpdate(member._id || member.id, {
            accessToken: credentials.access_token,
            refreshToken: credentials.refresh_token || member.refresh_token
          });
        } catch (refreshError) {
          console.log(`Token refresh not needed for ${member.name}:`, refreshError.message);
        }

        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
        
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        console.log(`Fetching ${member.name}'s events from ${startOfToday.toISOString()} to ${weekFromNow.toISOString()}`);

        try {
          const response = await calendar.events.list({
            calendarId: 'primary',
            timeMin: startOfToday.toISOString(),
            timeMax: weekFromNow.toISOString(),
            maxResults: 100,
            singleEvents: true,
            orderBy: 'startTime',
          });

          console.log(`${member.name} has ${response.data.items?.length || 0} events`);

          if (response.data.items) {
            const memberEvents = response.data.items.map(event => ({
              id: event.id,
              title: event.summary || 'Untitled',
              start: event.start.dateTime || event.start.date,
              end: event.end.dateTime || event.end.date,
              userId: String(member._id || member.id),
              userName: member.name,
              userEmail: member.email
            }));

            console.log(`Adding ${memberEvents.length} events from ${member.name}`);
            groupEvents.push(...memberEvents);
          }
        } catch (error) {
          console.error(`Failed to fetch calendar for ${member.name}:`, error.message);
        }
      } else {
        console.log(`${member.name} has no access token - skipping`);
      }
    }
    
    console.log(`\nTotal events collected: ${groupEvents.length}`);
    console.log('All events:', JSON.stringify(groupEvents, null, 2));

    // Find free time slots (simplified algorithm)
    const freeSlots = findFreeTimeSlots(groupEvents, group.members.length);

    res.json({
      groupId,
      groupName: group.name,
      members: group.members.map(m => ({ 
        _id: String(m._id || m.id), 
        id: String(m._id || m.id), 
        name: m.name,
        email: m.email,
        picture: m.picture 
      })),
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