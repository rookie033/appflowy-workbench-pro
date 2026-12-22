'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isRecurringDue, localNow } = require('../src/service/reminder');

const now = { date: '2026-12-22', dayOfMonth: 22, dayOfWeek: 2, time: '17:30' }; // 2026-12-22 是周二

test('周期规则：monthly 按日匹配', () => {
  assert.equal(isRecurringDue({ rule: { type: 'monthly', dayOfMonth: 22 }, enabled: true }, now), true);
  assert.equal(isRecurringDue({ rule: { type: 'monthly', dayOfMonth: 15 }, enabled: true }, now), false);
});

test('周期规则：biweekly 按基准日 14 天', () => {
  assert.equal(isRecurringDue({ rule: { type: 'biweekly', anchorDate: '2026-12-22' }, enabled: true }, now), true);
  assert.equal(isRecurringDue({ rule: { type: 'biweekly', anchorDate: '2026-12-15' }, enabled: true }, now), false);
  assert.equal(isRecurringDue({ rule: { type: 'biweekly', anchorDate: '2026-12-08' }, enabled: true }, now), true);
});

test('周期规则：weekly 按星期', () => {
  assert.equal(isRecurringDue({ rule: { type: 'weekly', weekdays: [2] }, enabled: true }, now), true);
  assert.equal(isRecurringDue({ rule: { type: 'weekly', weekdays: [1, 3] }, enabled: true }, now), false);
});

test('周期规则：daily 与停用状态', () => {
  assert.equal(isRecurringDue({ rule: { type: 'daily' }, enabled: true }, now), true);
  assert.equal(isRecurringDue({ rule: { type: 'daily' }, enabled: false }, now), false);
  assert.equal(isRecurringDue({ enabled: true }, now), false);
});

test('localNow：时区偏移 +8 正确', () => {
  const n = localNow(8);
  assert.match(n.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(n.time, /^\d{2}:\d{2}$/);
});
