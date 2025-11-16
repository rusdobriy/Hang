const db = require('../db/database');

class Group {
  // Find groups by query
  static find(query) {
    let stmt;
    let groups;
    
    if (query.members) {
      // Find groups where user is a member
      stmt = db.prepare(`
        SELECT DISTINCT g.* FROM groups g
        INNER JOIN group_members gm ON g.id = gm.group_id
        WHERE gm.user_id = ?
      `);
      groups = stmt.all(query.members);
    } else {
      // Get all groups
      stmt = db.prepare('SELECT * FROM groups');
      groups = stmt.all();
    }
    
    return groups.map(group => new GroupWithPopulate(group));
  }

  // Find group by ID
  static findById(id) {
    const stmt = db.prepare('SELECT * FROM groups WHERE id = ?');
    const group = stmt.get(id);
    return group ? new GroupWithPopulate(group) : null;
  }

  // Create new group
  static create(groupData) {
    const stmt = db.prepare(`
      INSERT INTO groups (name, description, admin_id, invite_code)
      VALUES (@name, @description, @admin, @inviteCode)
    `);
    
    const info = stmt.run({
      name: groupData.name,
      description: groupData.description || '',
      admin: groupData.admin,
      inviteCode: groupData.inviteCode || null
    });
    
    const groupId = info.lastInsertRowid;
    
    // Add members to group
    if (groupData.members && groupData.members.length > 0) {
      const memberStmt = db.prepare('INSERT INTO group_members (group_id, user_id) VALUES (?, ?)');
      const insertMany = db.transaction((members) => {
        for (const memberId of members) {
          memberStmt.run(groupId, memberId);
        }
      });
      insertMany(groupData.members);
    }
    
    return this.findById(groupId);
  }

  // Find by ID and delete
  static findByIdAndDelete(id) {
    const stmt = db.prepare('DELETE FROM groups WHERE id = ?');
    stmt.run(id);
  }

  // Save instance
  save() {
    const stmt = db.prepare(`
      UPDATE groups 
      SET name = ?, description = ?, admin_id = ?, invite_code = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(this.name, this.description, this.admin_id || this.admin, this.invite_code, this.id);
    return this;
  }
}

// Helper class to support populate()
class GroupWithPopulate {
  constructor(groupData) {
    Object.assign(this, groupData);
    this._id = groupData.id;
    this.members = [];
    this.admin = groupData.admin_id;
  }

  populate(field, select) {
    if (field === 'members') {
      // Get all members for this group
      const stmt = db.prepare(`
        SELECT u.* FROM users u
        INNER JOIN group_members gm ON u.id = gm.user_id
        WHERE gm.group_id = ?
      `);
      this.members = stmt.all(this.id).map(user => ({
        ...user,
        _id: user.id,
        accessToken: user.access_token,
        refreshToken: user.refresh_token,
        googleId: user.google_id
      }));
    }
    
    if (field === 'admin') {
      // Get admin user
      const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
      const adminUser = stmt.get(this.admin_id);
      if (adminUser) {
        this.admin = {
          ...adminUser,
          _id: adminUser.id
        };
      }
    }
    
    return this;
  }
  
  save() {
    // Update group
    const updateStmt = db.prepare(`
      UPDATE groups 
      SET name = ?, description = ?, admin_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    updateStmt.run(this.name, this.description, this.admin_id, this.id);
    
    // Update members if changed
    if (Array.isArray(this.members)) {
      // Clear existing members
      const deleteStmt = db.prepare('DELETE FROM group_members WHERE group_id = ?');
      deleteStmt.run(this.id);
      
      // Insert new members
      const insertStmt = db.prepare('INSERT INTO group_members (group_id, user_id) VALUES (?, ?)');
      const insertMany = db.transaction((members) => {
        for (const member of members) {
          const userId = typeof member === 'object' ? (member._id || member.id) : member;
          insertStmt.run(this.id, userId);
        }
      });
      insertMany(this.members);
    }
    
    return this;
  }
}

module.exports = Group;
