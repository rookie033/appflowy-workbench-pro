'use strict';

const dao = require('../dao');
const { hashPassword, verifyPassword, parseJson, now } = require('../utils/helpers');

// DB 行 -> API 对象（布尔/JSON 字段转换）
function mapTask(r) { return r && { ...r, done: !!r.done }; }
function mapRecurring(r) { return r && { ...r, rule: parseJson(r.rule_json, {}), enabled: !!r.enabled }; }
function mapPain(p) {
  if (!p) return null;
  return { ...p, solutions: (p.solutions || []).map(s => ({ ...s, is_current: !!s.is_current })) };
}
function mapLearning(r) { return r && { ...r }; }
function mapKnowledge(r) { return r && { ...r, tags: parseJson(r.tags_json, []) }; }
function mapSettings(s) {
  return s && {
    workspaceName: s.workspace_name, reminderTime: s.reminder_time,
    timezoneOffset: s.timezone_offset, feishuWebhook: s.feishu_webhook,
    feishuSecret: s.feishu_secret, lastDailyReminderDate: s.last_daily_reminder_date
  };
}

class AuthService {
  ensureAdmin() {
    const exists = dao.userDao.findByUsername(require('../config').admin.username);
    if (!exists) dao.userDao.create(require('../config').admin.username, hashPassword(require('../config').admin.password));
  }
  login(username, password) {
    const user = dao.userDao.findByUsername(String(username || ''));
    if (!user || !verifyPassword(password, user.password_hash)) return null;
    return { id: user.id, username: user.username };
  }
  changePassword(userId, oldPwd, newPwd) {
    const user = dao.userDao.getById(userId);
    if (!user || !verifyPassword(oldPwd, user.password_hash)) return false;
    dao.userDao.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPwd), userId);
    return true;
  }
}

class TaskService {
  listByDate(userId, date) { return dao.taskDao.listByDate(userId, date).map(mapTask); }
  pendingOnDate(userId, date) { return dao.taskDao.pendingOnDate(userId, date).map(mapTask); }
  create(userId, d) {
    return mapTask(dao.taskDao.create(userId, {
      title: String(d.title || '').trim(), task_date: d.date || d.task_date,
      status: d.status || 'todo', priority: d.priority || 'mid', category: d.category || '',
      note: d.note || '', done: d.done ? 1 : 0, created_at: now(), updated_at: now()
    }));
  }
  update(userId, id, d) {
    const fields = {};
    if (d.title !== undefined) fields.title = String(d.title).trim();
    if (d.date !== undefined || d.task_date !== undefined) fields.task_date = d.date || d.task_date;
    for (const k of ['status', 'priority', 'category', 'note']) if (d[k] !== undefined) fields[k] = d[k];
    if (d.done !== undefined) fields.done = d.done ? 1 : 0;
    fields.updated_at = now();
    return mapTask(dao.taskDao.update(id, userId, fields));
  }
  remove(userId, id) { return dao.taskDao.delete(id, userId); }
}

class RecurringService {
  list(userId) { return dao.recurringDao.listRaw(userId).map(mapRecurring); }
  create(userId, d) {
    return mapRecurring(dao.recurringDao.create(userId, {
      title: String(d.title || '').trim(), rule_json: JSON.stringify(d.rule || {}),
      time: d.time || '09:00', enabled: d.enabled === false ? 0 : 1,
      note: d.note || '', last_fired: '', created_at: now(), updated_at: now()
    }));
  }
  update(userId, id, d) {
    const fields = {};
    if (d.title !== undefined) fields.title = String(d.title).trim();
    if (d.rule !== undefined) fields.rule_json = JSON.stringify(d.rule);
    if (d.time !== undefined) fields.time = d.time;
    if (d.enabled !== undefined) fields.enabled = d.enabled ? 1 : 0;
    if (d.note !== undefined) fields.note = d.note;
    fields.updated_at = now();
    return mapRecurring(dao.recurringDao.update(id, userId, fields));
  }
  remove(userId, id) { return dao.recurringDao.delete(id, userId); }
}

class PainpointService {
  list(userId) { return dao.painpointDao.listWithSolutions(userId).map(mapPain); }
  get(userId, id) { return mapPain(dao.painpointDao.getWithSolutions(id, userId)); }
  create(userId, d) {
    const p = dao.painpointDao.create(userId, {
      title: String(d.title || '').trim(), scene: d.scene || '', landing: d.landing || '',
      created_at: now(), updated_at: now()
    });
    return this.get(userId, p.id);
  }
  update(userId, id, d) {
    const fields = {};
    for (const k of ['title', 'scene', 'landing']) if (d[k] !== undefined) fields[k] = d[k];
    fields.updated_at = now();
    dao.painpointDao.update(id, userId, fields);
    return this.get(userId, id);
  }
  remove(userId, id) { return dao.painpointDao.delete(id, userId); }
  addSolution(userId, painId, d) {
    if (!dao.painpointDao.getById(painId, userId)) return null;
    const sol = dao.painpointDao.addSolution(painId, d);
    if (d.is_current) dao.painpointDao.unsetCurrent(painId, sol.id);
    return { ...sol, is_current: !!sol.is_current };
  }
  updateSolution(userId, painId, solId, d) {
    const pain = dao.painpointDao.getById(painId, userId);
    if (!pain) return null;
    const sol = dao.painpointDao.updateSolution(solId, d);
    if (!sol) return null;
    if (d.is_current) dao.painpointDao.unsetCurrent(painId, solId);
    return { ...dao.painpointDao.updateSolution(solId, d), is_current: !!d.is_current };
  }
  removeSolution(userId, painId, solId) {
    if (!dao.painpointDao.getById(painId, userId)) return false;
    return dao.painpointDao.deleteSolution(solId);
  }
}

class LearningService {
  list(userId) { return dao.learningDao.listByUser(userId).map(mapLearning); }
  create(userId, d) {
    return mapLearning(dao.learningDao.create(userId, {
      title: String(d.title || '').trim(), status: d.status || 'want',
      progress: Math.max(0, Math.min(100, Number(d.progress) || 0)),
      category: d.category || '', source: d.source || '', target_date: d.targetDate || '',
      note: d.note || '', created_at: now(), updated_at: now()
    }));
  }
  update(userId, id, d) {
    const fields = {};
    if (d.title !== undefined) fields.title = String(d.title).trim();
    for (const k of ['status', 'category', 'source', 'note']) if (d[k] !== undefined) fields[k] = d[k];
    if (d.progress !== undefined) fields.progress = Math.max(0, Math.min(100, Number(d.progress) || 0));
    if (d.targetDate !== undefined) fields.target_date = d.targetDate;
    fields.updated_at = now();
    return mapLearning(dao.learningDao.update(id, userId, fields));
  }
  remove(userId, id) { return dao.learningDao.delete(id, userId); }
}

class KnowledgeService {
  list(userId, keyword) { return dao.knowledgeDao.search(userId, keyword).map(mapKnowledge); }
  create(userId, d) {
    return mapKnowledge(dao.knowledgeDao.create(userId, {
      title: String(d.title || '').trim(), category: d.category || '',
      tags_json: JSON.stringify(Array.isArray(d.tags) ? d.tags : []),
      content: d.content || '', created_at: now(), updated_at: now()
    }));
  }
  update(userId, id, d) {
    const fields = {};
    for (const k of ['title', 'category', 'content']) if (d[k] !== undefined) fields[k] = d[k];
    if (d.tags !== undefined) fields.tags_json = JSON.stringify(Array.isArray(d.tags) ? d.tags : []);
    fields.updated_at = now();
    return mapKnowledge(dao.knowledgeDao.update(id, userId, fields));
  }
  remove(userId, id) { return dao.knowledgeDao.delete(id, userId); }
}

class SettingsService {
  get(userId) { return mapSettings(dao.settingsDao.get(userId)); }
  update(userId, d) {
    const fields = {};
    if (d.workspaceName !== undefined) fields.workspace_name = d.workspaceName;
    if (d.reminderTime !== undefined) fields.reminder_time = d.reminderTime;
    if (d.timezoneOffset !== undefined) fields.timezone_offset = Number(d.timezoneOffset) || 8;
    if (d.feishuWebhook !== undefined) fields.feishu_webhook = d.feishuWebhook;
    if (d.feishuSecret !== undefined) fields.feishu_secret = d.feishuSecret;
    if (d.lastDailyReminderDate !== undefined) fields.last_daily_reminder_date = d.lastDailyReminderDate;
    return mapSettings(dao.settingsDao.update(userId, fields));
  }
}

module.exports = {
  authService: new AuthService(),
  taskService: new TaskService(),
  recurringService: new RecurringService(),
  painpointService: new PainpointService(),
  learningService: new LearningService(),
  knowledgeService: new KnowledgeService(),
  settingsService: new SettingsService(),
  dao
};
