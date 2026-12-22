'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { hashPassword, verifyPassword, signToken, verifyToken, parseJson } = require('../src/utils/helpers');

test('密码哈希：正确密码通过，错误密码拒绝', () => {
  const hash = hashPassword('secret123');
  assert.equal(verifyPassword('secret123', hash), true);
  assert.equal(verifyPassword('wrong', hash), false);
  assert.notEqual(hash, 'secret123');
});

test('JWT：签名与校验往返', () => {
  const token = signToken({ userId: 42, username: 'u' });
  const payload = verifyToken(token);
  assert.equal(payload.userId, 42);
  assert.equal(payload.username, 'u');
  assert.ok(payload.exp > Date.now() / 1000);
});

test('JWT：篡改 token 被拒绝', () => {
  const token = signToken({ userId: 1 });
  const parts = token.split('.');
  parts[1] = Buffer.from(JSON.stringify({ userId: 999 })).toString('base64url');
  assert.equal(verifyToken(parts.join('.')), null);
});

test('parseJson：非法 JSON 返回默认值', () => {
  assert.deepEqual(parseJson('not json', []), []);
  assert.deepEqual(parseJson('{"a":1}', {}), { a: 1 });
});
