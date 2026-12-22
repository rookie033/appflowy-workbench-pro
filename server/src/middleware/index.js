'use strict';

const { verifyToken } = require('../utils/helpers');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload || !payload.userId) return res.status(401).json({ error: '未登录或登录已过期' });
  req.userId = payload.userId;
  next();
}

function errorHandler(err, req, res, next) {
  console.error('[error]', err);
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || '服务器内部错误' });
}

function notFound(req, res) {
  res.status(404).json({ error: '接口不存在' });
}

module.exports = { auth, errorHandler, notFound };
