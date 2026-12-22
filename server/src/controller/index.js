'use strict';

const svc = require('../service');
const { signToken } = require('../utils/helpers');

const ok = (res, data, code = 200) => res.status(code).json(data);
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });

class AuthController {
  login(req, res) {
    const { username, password } = req.body || {};
    const user = svc.authService.login(username, password);
    if (!user) return fail(res, '用户名或密码错误', 401);
    return ok(res, { token: signToken({ userId: user.id, username: user.username }), user });
  }
  me(req, res) {
    return ok(res, { userId: req.userId });
  }
  changePassword(req, res) {
    const { oldPassword, newPassword } = req.body || {};
    if (!newPassword || String(newPassword).length < 6) return fail(res, '新密码至少 6 位');
    const done = svc.authService.changePassword(req.userId, oldPassword, newPassword);
    if (!done) return fail(res, '原密码错误', 401);
    return ok(res, { ok: true });
  }
}

class TaskController {
  list(req, res) {
    const date = req.query.date;
    if (!date) return fail(res, '缺少 date 参数');
    return ok(res, svc.taskService.listByDate(req.userId, date));
  }
  create(req, res) { return ok(res, svc.taskService.create(req.userId, req.body), 201); }
  update(req, res) {
    const r = svc.taskService.update(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r) : fail(res, '任务不存在', 404);
  }
  remove(req, res) {
    return svc.taskService.remove(req.userId, Number(req.params.id)) ? ok(res, { ok: true }) : fail(res, '任务不存在', 404);
  }
}

class RecurringController {
  list(req, res) { return ok(res, svc.recurringService.list(req.userId)); }
  create(req, res) { return ok(res, svc.recurringService.create(req.userId, req.body), 201); }
  update(req, res) {
    const r = svc.recurringService.update(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r) : fail(res, '周期任务不存在', 404);
  }
  remove(req, res) {
    return svc.recurringService.remove(req.userId, Number(req.params.id)) ? ok(res, { ok: true }) : fail(res, '周期任务不存在', 404);
  }
}

class PainpointController {
  list(req, res) { return ok(res, svc.painpointService.list(req.userId)); }
  create(req, res) { return ok(res, svc.painpointService.create(req.userId, req.body), 201); }
  update(req, res) {
    const r = svc.painpointService.update(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r) : fail(res, '痛点不存在', 404);
  }
  remove(req, res) {
    return svc.painpointService.remove(req.userId, Number(req.params.id)) ? ok(res, { ok: true }) : fail(res, '痛点不存在', 404);
  }
  addSolution(req, res) {
    const r = svc.painpointService.addSolution(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r, 201) : fail(res, '痛点不存在', 404);
  }
  updateSolution(req, res) {
    const r = svc.painpointService.updateSolution(req.userId, Number(req.params.id), Number(req.params.solId), req.body);
    return r ? ok(res, r) : fail(res, '痛点或方案不存在', 404);
  }
  removeSolution(req, res) {
    return svc.painpointService.removeSolution(req.userId, Number(req.params.id), Number(req.params.solId))
      ? ok(res, { ok: true }) : fail(res, '痛点或方案不存在', 404);
  }
}

class LearningController {
  list(req, res) { return ok(res, svc.learningService.list(req.userId)); }
  create(req, res) { return ok(res, svc.learningService.create(req.userId, req.body), 201); }
  update(req, res) {
    const r = svc.learningService.update(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r) : fail(res, '学习项不存在', 404);
  }
  remove(req, res) {
    return svc.learningService.remove(req.userId, Number(req.params.id)) ? ok(res, { ok: true }) : fail(res, '学习项不存在', 404);
  }
}

class KnowledgeController {
  list(req, res) { return ok(res, svc.knowledgeService.list(req.userId, req.query.q || '')); }
  create(req, res) { return ok(res, svc.knowledgeService.create(req.userId, req.body), 201); }
  update(req, res) {
    const r = svc.knowledgeService.update(req.userId, Number(req.params.id), req.body);
    return r ? ok(res, r) : fail(res, '知识条目不存在', 404);
  }
  remove(req, res) {
    return svc.knowledgeService.remove(req.userId, Number(req.params.id)) ? ok(res, { ok: true }) : fail(res, '知识条目不存在', 404);
  }
}

class SettingsController {
  get(req, res) { return ok(res, svc.settingsService.get(req.userId)); }
  update(req, res) { return ok(res, svc.settingsService.update(req.userId, req.body)); }
}

class SystemController {
  constructor(engine) { this.engine = engine; }
  health(req, res) {
    const counts = {
      tasks: svc.dao.taskDao.db.prepare('SELECT COUNT(*) c FROM tasks').get().c,
      recurring: svc.dao.recurringDao.db.prepare('SELECT COUNT(*) c FROM recurring').get().c,
      users: svc.dao.userDao.db.prepare('SELECT COUNT(*) c FROM users').get().c
    };
    return ok(res, { ok: true, time: new Date().toISOString(), counts });
  }
  async checkReminder(req, res) {
    const results = await this.engine.checkAll();
    return ok(res, { ok: true, results });
  }
  logs(req, res) { return ok(res, this.engine.logs); }
}

module.exports = {
  authController: new AuthController(),
  taskController: new TaskController(),
  recurringController: new RecurringController(),
  painpointController: new PainpointController(),
  learningController: new LearningController(),
  knowledgeController: new KnowledgeController(),
  settingsController: new SettingsController(),
  SystemController
};
