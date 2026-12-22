'use strict';

const express = require('express');
const c = require('../controller');
const { SystemController } = require('../controller');
const { auth } = require('../middleware');

function createRoutes(engine) {
  const router = express.Router();
  const sys = new SystemController(engine);

  // 公开接口
  router.post('/auth/login', (req, res) => c.authController.login(req, res));
  router.get('/health', (req, res) => sys.health(req, res));

  // 以下均需鉴权
  router.use(auth);

  router.get('/auth/me', c.authController.me);
  router.put('/auth/password', c.authController.changePassword);

  router.get('/tasks', c.taskController.list);
  router.post('/tasks', c.taskController.create);
  router.patch('/tasks/:id', c.taskController.update);
  router.delete('/tasks/:id', c.taskController.remove);

  router.get('/recurring', c.recurringController.list);
  router.post('/recurring', c.recurringController.create);
  router.patch('/recurring/:id', c.recurringController.update);
  router.delete('/recurring/:id', c.recurringController.remove);

  router.get('/painpoints', c.painpointController.list);
  router.post('/painpoints', c.painpointController.create);
  router.patch('/painpoints/:id', c.painpointController.update);
  router.delete('/painpoints/:id', c.painpointController.remove);
  router.post('/painpoints/:id/solutions', c.painpointController.addSolution);
  router.patch('/painpoints/:id/solutions/:solId', c.painpointController.updateSolution);
  router.delete('/painpoints/:id/solutions/:solId', c.painpointController.removeSolution);

  router.get('/learning', c.learningController.list);
  router.post('/learning', c.learningController.create);
  router.patch('/learning/:id', c.learningController.update);
  router.delete('/learning/:id', c.learningController.remove);

  router.get('/knowledge', c.knowledgeController.list);
  router.post('/knowledge', c.knowledgeController.create);
  router.patch('/knowledge/:id', c.knowledgeController.update);
  router.delete('/knowledge/:id', c.knowledgeController.remove);

  router.get('/settings', c.settingsController.get);
  router.put('/settings', c.settingsController.update);

  router.post('/reminder/check', (req, res) => sys.checkReminder(req, res));
  router.get('/logs', (req, res) => sys.logs(req, res));

  return router;
}

module.exports = { createRoutes };
