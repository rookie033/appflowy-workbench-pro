'use strict';

const { db } = require('../db');
const BaseDao = require('./base');
const { now, parseJson } = require('../utils/helpers');

class UserDao extends BaseDao {
  constructor(db) { super(db, 'users'); }
  findByUsername(username) { return this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) || null; }
  create(username, passwordHash) {
    const info = this.db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)').run(username, passwordHash, now());
    return this.getById(Number(info.lastInsertRowid));
  }
  getById(id) { return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null; }
}

class TaskDao extends BaseDao {
  constructor(db) { super(db, 'tasks'); }
  listByDate(userId, date) { return this.listByUser(userId, 'task_date = ?', [date]); }
  pendingOnDate(userId, date) { return this.listByUser(userId, 'task_date = ? AND done = 0', [date]); }
}

class RecurringDao extends BaseDao {
  constructor(db) { super(db, 'recurring'); }
  listRaw(userId) { return this.db.prepare('SELECT * FROM recurring WHERE user_id = ? ORDER BY id DESC').all(userId); }
  markFired(id, userId, date) { return this.update(id, userId, { last_fired: date, updated_at: now() }); }
}

class PainpointDao extends BaseDao {
  constructor(db) { super(db, 'painpoints'); }
  listWithSolutions(userId) {
    const pains = this.listByUser(userId);
    const solStmt = db.prepare('SELECT * FROM solutions WHERE painpoint_id = ? ORDER BY id ASC');
    return pains.map(p => ({ ...p, solutions: solStmt.all(p.id) }));
  }
  getWithSolutions(id, userId) {
    const p = this.getById(id, userId);
    if (!p) return null;
    return { ...p, solutions: db.prepare('SELECT * FROM solutions WHERE painpoint_id = ? ORDER BY id ASC').all(p.id) };
  }
  addSolution(painId, fields) {
    const info = db.prepare('INSERT INTO solutions (painpoint_id, content, status, is_current, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(painId, fields.content || '', fields.status || '', fields.is_current ? 1 : 0, now());
    return db.prepare('SELECT * FROM solutions WHERE id = ?').get(Number(info.lastInsertRowid));
  }
  updateSolution(id, fields) {
    db.prepare('UPDATE solutions SET content = ?, status = ?, is_current = ? WHERE id = ?')
      .run(fields.content || '', fields.status || '', fields.is_current ? 1 : 0, id);
    return db.prepare('SELECT * FROM solutions WHERE id = ?').get(id);
  }
  deleteSolution(id) { return db.prepare('DELETE FROM solutions WHERE id = ?').run(id).changes > 0; }
  unsetCurrent(painId, exceptId) {
    db.prepare('UPDATE solutions SET is_current = 0 WHERE painpoint_id = ? AND id != ?').run(painId, exceptId || -1);
  }
}

class LearningDao extends BaseDao {
  constructor(db) { super(db, 'learning'); }
}

class KnowledgeDao extends BaseDao {
  constructor(db) { super(db, 'knowledge'); }
  search(userId, keyword) {
    if (!keyword) return this.listByUser(userId);
    const like = `%${keyword}%`;
    return this.db.prepare(`
      SELECT * FROM knowledge
      WHERE user_id = ? AND (title LIKE ? OR category LIKE ? OR tags_json LIKE ? OR content LIKE ?)
      ORDER BY id DESC
    `).all(userId, like, like, like, like);
  }
}

class SettingsDao {
  constructor(db) { this.db = db; }
  get(userId) {
    let s = this.db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId);
    if (!s) {
      this.db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(userId);
      s = this.db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId);
    }
    return s;
  }
  update(userId, fields) {
    this.get(userId);
    const allowed = ['workspace_name','reminder_time','timezone_offset','feishu_webhook','feishu_secret','last_daily_reminder_date'];
    const keys = Object.keys(fields).filter(k => allowed.includes(k));
    if (keys.length) {
      const sets = keys.map(k => `${k} = ?`).join(', ');
      this.db.prepare(`UPDATE settings SET ${sets} WHERE user_id = ?`).run(...keys.map(k => fields[k]), userId);
    }
    return this.get(userId);
  }
}

module.exports = {
  userDao: new UserDao(db),
  taskDao: new TaskDao(db),
  recurringDao: new RecurringDao(db),
  painpointDao: new PainpointDao(db),
  learningDao: new LearningDao(db),
  knowledgeDao: new KnowledgeDao(db),
  settingsDao: new SettingsDao(db)
};
