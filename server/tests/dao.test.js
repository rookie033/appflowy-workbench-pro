'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { DatabaseSync } = require('node:sqlite');

// 用独立临时库，避免污染真实数据
const tmp = path.join(os.tmpdir(), `wb-test-${Date.now()}.db`);
const db = new DatabaseSync(tmp);
db.exec('PRAGMA foreign_keys = ON;');
db.exec(`
CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, password_hash TEXT, created_at INTEGER);
CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, title TEXT, task_date TEXT, status TEXT DEFAULT 'todo', priority TEXT DEFAULT 'mid', category TEXT DEFAULT '', note TEXT DEFAULT '', done INTEGER DEFAULT 0, created_at INTEGER, updated_at INTEGER);
CREATE TABLE recurring (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, rule_json TEXT, time TEXT, enabled INTEGER DEFAULT 1, note TEXT DEFAULT '', last_fired TEXT DEFAULT '', created_at INTEGER, updated_at INTEGER);
CREATE TABLE painpoints (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, scene TEXT DEFAULT '', landing TEXT DEFAULT '', created_at INTEGER, updated_at INTEGER);
CREATE TABLE solutions (id INTEGER PRIMARY KEY AUTOINCREMENT, painpoint_id INTEGER, content TEXT, status TEXT DEFAULT '', is_current INTEGER DEFAULT 0, created_at INTEGER);
CREATE TABLE learning (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, status TEXT DEFAULT 'want', progress INTEGER DEFAULT 0, category TEXT DEFAULT '', source TEXT DEFAULT '', target_date TEXT DEFAULT '', note TEXT DEFAULT '', created_at INTEGER, updated_at INTEGER);
CREATE TABLE knowledge (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, category TEXT DEFAULT '', tags_json TEXT DEFAULT '[]', content TEXT DEFAULT '', created_at INTEGER, updated_at INTEGER);
CREATE TABLE settings (user_id INTEGER PRIMARY KEY, workspace_name TEXT DEFAULT '', reminder_time TEXT DEFAULT '17:30', timezone_offset INTEGER DEFAULT 8, feishu_webhook TEXT DEFAULT '', feishu_secret TEXT DEFAULT '', last_daily_reminder_date TEXT DEFAULT '');
`);

const BaseDao = require('../src/dao/base');
const now = Date.now();
db.prepare('INSERT INTO users (id, username, created_at) VALUES (1, ?, ?)').run('tester', now);

test('BaseDao：CRUD 与用户隔离', () => {
  const dao = new BaseDao(db, 'tasks');
  const t = dao.create(1, { title: 'A', task_date: '2026-12-22', status: 'todo', done: 0, created_at: now, updated_at: now });
  assert.equal(t.title, 'A');
  assert.equal(dao.getById(t.id, 1).id, t.id);
  assert.equal(dao.getById(t.id, 2), null, '其他用户不能访问');
  const u = dao.update(t.id, 1, { done: 1 });
  assert.equal(u.done, 1);
  assert.equal(dao.delete(t.id, 2), false, '其他用户不能删除');
  assert.equal(dao.delete(t.id, 1), true);
  assert.equal(dao.getById(t.id, 1), null);
});

test('BaseDao：列表查询条件下推到 SQL', () => {
  const dao = new BaseDao(db, 'tasks');
  dao.create(1, { title: 'X', task_date: '2026-12-22', status: 'todo', done: 0, created_at: now, updated_at: now });
  dao.create(1, { title: 'Y', task_date: '2026-12-23', status: 'todo', done: 0, created_at: now, updated_at: now });
  const list = dao.listByUser(1, 'task_date = ?', ['2026-12-22']);
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'X');
});

test('外键：删除用户级联删除任务', () => {
  db.prepare('INSERT INTO users (id, username, created_at) VALUES (2, ?, ?)').run('cascade', now);
  const dao = new BaseDao(db, 'tasks');
  dao.create(2, { title: 'cascade task', task_date: '2026-12-22', status: 'todo', done: 0, created_at: now, updated_at: now });
  db.prepare('DELETE FROM users WHERE id = 2').run();
  assert.equal(db.prepare('SELECT COUNT(*) c FROM tasks WHERE user_id = 2').get().c, 0);
});
