const db = require('../db/database');

class User {
  // Find user by Google ID
  static findOne(query) {
    let user = null;
    if (query.googleId) {
      const stmt = db.prepare('SELECT * FROM users WHERE google_id = ?');
      user = stmt.get(query.googleId);
    } else if (query.email) {
      const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
      user = stmt.get(query.email);
    }
    return user ? this.addAliases(user) : null;
  }

  // Find user by ID
  static findById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    const user = stmt.get(id);
    return user ? this.addAliases(user) : null;
  }

  // Create new user
  static create(userData) {
    const stmt = db.prepare(`
      INSERT INTO users (google_id, email, name, picture, access_token, refresh_token)
      VALUES (@googleId, @email, @name, @picture, @accessToken, @refreshToken)
    `);
    
    const info = stmt.run({
      googleId: userData.googleId,
      email: userData.email,
      name: userData.name,
      picture: userData.picture || null,
      accessToken: userData.accessToken || null,
      refreshToken: userData.refreshToken || null
    });
    
    return this.findById(info.lastInsertRowid);
  }

  // Add camelCase aliases for compatibility
  static addAliases(user) {
    return {
      ...user,
      accessToken: user.access_token,
      refreshToken: user.refresh_token,
      googleId: user.google_id,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
  }

  // Update user
  static update(id, updates) {
    const fields = [];
    const values = {};
    
    if (updates.accessToken !== undefined) {
      fields.push('access_token = @accessToken');
      values.accessToken = updates.accessToken;
    }
    if (updates.refreshToken !== undefined) {
      fields.push('refresh_token = @refreshToken');
      values.refreshToken = updates.refreshToken;
    }
    if (updates.email !== undefined) {
      fields.push('email = @email');
      values.email = updates.email;
    }
    if (updates.name !== undefined) {
      fields.push('name = @name');
      values.name = updates.name;
    }
    if (updates.picture !== undefined) {
      fields.push('picture = @picture');
      values.picture = updates.picture;
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.id = id;
    
    const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = @id`);
    stmt.run(values);
    
    return this.findById(id);
  }

  // Find and update (for compatibility)
  static findByIdAndUpdate(id, updates) {
    // Handle MongoDB-style $push and $pull operators
    if (updates.$push || updates.$pull) {
      // Groups are now in junction table, ignore these operations
      return this.findById(id);
    }
    return this.update(id, updates);
  }

  // Save instance method (for compatibility)
  save() {
    return User.update(this.id, {
      accessToken: this.access_token,
      refreshToken: this.refresh_token,
      email: this.email,
      name: this.name,
      picture: this.picture
    });
  }
}

module.exports = User;
