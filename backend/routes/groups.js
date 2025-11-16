const express = require('express');
const Group = require('../models/Group');
const User = require('../models/User');

const router = express.Router();

// Middleware to check if user is authenticated
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  next();
};

// Get all groups for current user
router.get('/', requireAuth, async (req, res) => {
  try {
    const groups = Group.find({ members: req.user.id });
    // Populate members and admin for each group
    groups.forEach(group => {
      group.populate('members', 'name email picture');
      group.populate('admin', 'name email');
    });
    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch groups', error: error.message });
  }
});

// Create a new group
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    const group = Group.create({
      name,
      description: description || '',
      admin: req.user.id,
      members: [req.user.id]
    });
    
    // Populate members
    group.populate('members', 'name email picture');
    res.status(201).json(group);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create group', error: error.message });
  }
});

// Invite user to group by email
router.post('/:groupId/invite', requireAuth, async (req, res) => {
  try {
    const { email } = req.body;
    const { groupId } = req.params;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if group exists and user is admin or member
    const group = Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    group.populate('members', '_id id email');

    // Find user by email
    const normalizedEmail = String(email).toLowerCase().trim();
    const userToAdd = User.findOne({ email: normalizedEmail });
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found with that email' });
    }

    // Check if user is already in group (compare both _id and id)
    const userIdStr = String(userToAdd.id);
    const alreadyInGroup = group.members.some(member => {
      const memberId = String(member._id || member.id);
      return memberId === userIdStr;
    });
    
    if (alreadyInGroup) {
      return res.status(400).json({ message: 'User is already in this group' });
    }

    // Add user to group
    group.members.push(userToAdd.id);
    group.save();

    group.populate('members', 'name email picture');
    res.json({ message: 'User added to group', group });
  } catch (error) {
    res.status(500).json({ message: 'Failed to invite user', error: error.message });
  }
});

// Remove member from group
router.delete('/:groupId/members/:memberId', requireAuth, async (req, res) => {
  try {
    const { groupId, memberId } = req.params;

    const group = Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is admin
    const adminId = group.admin_id || group.admin;
    if (String(adminId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only group admin can remove members' });
    }

    // Load members and filter
    group.populate('members');
    group.members = group.members.filter(m => {
      const mId = String(m._id || m.id);
      return mId !== String(memberId);
    });
    group.save();

    group.populate('members', 'name email picture');
    res.json({ message: 'Member removed from group', group });
  } catch (error) {
    res.status(500).json({ message: 'Failed to remove member', error: error.message });
  }
});

// Get single group
router.get('/:groupId', requireAuth, async (req, res) => {
  try {
    const group = Group.findById(req.params.groupId);
    
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    group.populate('members', 'name email picture');
    group.populate('admin', 'name email');
    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch group', error: error.message });
  }
});

// Delete group (removes current user from group)
router.delete('/:groupId', requireAuth, async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Load members
    group.populate('members');
    
    // Remove user from group members
    group.members = group.members.filter(m => {
      const mId = String(m._id || m.id);
      return mId !== String(req.user.id);
    });
    
    // If group is now empty, delete it. Otherwise, update it.
    if (group.members.length === 0) {
      Group.findByIdAndDelete(groupId);
    } else {
      group.save();
    }

    res.json({ message: 'Group deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete group', error: error.message });
  }
});

module.exports = router;
