'use strict';

const express = require('express');
const path = require('path');
const config = require('./config');
const { createRoutes } = require('./routes');
const { errorHandler, notFound } = require('./middleware');
const { ReminderEngine } = require('./service/reminder');
const svc = require('./service');

function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 简易 CORS
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  const engine = new ReminderEngine();
  app.use('/api', createRoutes(engine));

  // 托管前端构建产物（放在 API 之后、404 之前）
  const webDist = config.staticDir
    ? path.resolve(config.staticDir)
    : path.resolve(__dirname, '..', '..', 'web', 'dist');
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(webDist, 'index.html'), err => {
      if (err) next();
    });
  });

  // 404 与错误处理必须放最后
  app.use(notFound);
  app.use(errorHandler);

  return { app, engine };
}

function start() {
  svc.authService.ensureAdmin();
  const { app, engine } = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(`个人工作台服务已启动: http://localhost:${config.port}`);
    engine.start();
  });
  function shutdown() {
    engine.stop();
    server.close(() => process.exit(0));
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  return server;
}

if (require.main === module) start();

module.exports = { createApp, start };
