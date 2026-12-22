'use strict';

const crypto = require('crypto');
const config = require('../config');

// scrypt 密码哈希（Node 内置，加盐）
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  try {
    const [salt, hash] = String(stored).split(':');
    if (!salt || !hash) return false;
    const test = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return test.length === expected.length && crypto.timingSafeEqual(test, expected);
  } catch (_) {
    return false;
  }
}

// 极简 JWT（HMAC-SHA256，无第三方依赖），header.payload.signature
function base64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + parseExpiry(config.jwtExpiresIn);
  const body = base64url(JSON.stringify({ ...payload, exp }));
  const sig = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  try {
    const [header, body, sig] = String(token).split('.');
    if (!header || !body || !sig) return null;
    const expected = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${body}`).digest('base64url');
    const a = Buffer.from(sig); const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

function parseExpiry(str) {
  const m = /^(\d+)([smhd])$/.exec(String(str));
  if (!m) return 7 * 24 * 3600;
  const n = Number(m[1]);
  return ({ s: 1, m: 60, h: 3600, d: 86400 })[m[2]] * n;
}

function parseJson(str, fallback) {
  try { return JSON.parse(str); } catch (_) { return fallback; }
}

function now() { return Date.now(); }

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, parseJson, now };
