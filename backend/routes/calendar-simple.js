const express = require('express');
const router = express.Router();

// Mock calendar events
const mockEvents = [
  {
    id: '1',
    title: 'Team Meeting',
    start: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
    end: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),   // 3 hours from now
    description: 'Weekly team sync'
  },
  {
    id: '2',
    title: 'Project Review',
    start: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
    end: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(),   // Tomorrow + 1 hour
    description: 'Review project progress'
  },
  {
    id: '3',
    title: 'Coffee Break',
    start: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
    end: new Date(Date.now() + 4.5 * 60 * 60 * 1000).toISOString(), // 4.5 hours from now
    description: 'Casual coffee meetup'
  }
];

// Middleware to check authentication (simplified)
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  next();
};

// Get user's calendar events
router.get('/events', requireAuth, async (req, res) => {
  try {
    // Return mock events
    res.json(mockEvents);
  } catch (error) {
    console.error('Calendar events error:', error);
    res.status(500).json({ message: 'Failed to fetch calendar events' });
  }
});

// Mock group availability (simplified)
router.get('/group/:groupId/availability', requireAuth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Mock group data
    const mockGroup = {
      groupId,
      groupName: 'Test Group',
      members: [
        { id: '1', name: 'Test User', picture: 'https://via.placeholder.com/150' },
        { id: '2', name: 'John Doe', picture: 'https://via.placeholder.com/150' },
        { id: '3', name: 'Jane Smith', picture: 'https://via.placeholder.com/150' }
      ],
      events: mockEvents,
      freeSlots: [
        {
          start: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // 6 hours from now
          end: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),   // 8 hours from now
          duration: 120 // minutes
        },
        {
          start: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(), // Day after tomorrow
          end: new Date(Date.now() + 28 * 60 * 60 * 1000).toISOString(),   // Day after tomorrow + 2h
          duration: 120 // minutes
        }
      ]
    };

    res.json(mockGroup);
  } catch (error) {
    console.error('Group availability error:', error);
    res.status(500).json({ message: 'Failed to fetch group availability' });
  }
});

// Create a new event (mock)
router.post('/events', requireAuth, async (req, res) => {
  try {
    const { title, start, end, description } = req.body;
    
    const newEvent = {
      id: String(Date.now()),
      title,
      start,
      end,
      description
    };
    
    // In a real app, you'd save to database
    mockEvents.push(newEvent);
    
    res.json(newEvent);
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Failed to create event' });
  }
});

module.exports = router;