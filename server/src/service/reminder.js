'use strict';

const { sendText } = require('../utils/feishu');
const { parseJson } = require('../utils/helpers');
const dao = require('../dao');

function pad(n) { return String(n).padStart(2, '0'); }
function localNow(offsetHours) {
  const offset = (Number(offsetHours) || 8) * 3600 * 1000;
  const d = new Date(Date.now() + offset);
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    dayOfMonth: d.getUTCDate(), dayOfWeek: d.getUTCDay()
  };
}
function priorityCN(p) { return ({ high: '高', mid: '中', low: '低' })[p] || p || '未设'; }

function isRecurringDue(rule, now) {
  if (!rule || rule.enabled === false) return false;
  const r = rule.rule || {};
  switch (r.type) {
    case 'monthly': return now.dayOfMonth === Number(r.dayOfMonth);
    case 'biweekly': {
      if (!r.anchorDate) return false;
      const anchor = new Date(r.anchorDate + 'T00:00:00Z');
      const cur = new Date(now.date + 'T00:00:00Z');
      if (isNaN(anchor.getTime())) return false;
      const days = Math.floor((cur - anchor) / 86400000);
      return days >= 0 && days % 14 === 0;
    }
    case 'weekly': return (r.weekdays || []).map(Number).includes(now.dayOfWeek);
    case 'daily': return true;
    default: return false;
  }
}

class ReminderEngine {
  constructor() {
    this.timer = null;
    this.logs = [];
  }
  _log(level, msg) {
    this.logs.unshift({ ts: new Date().toISOString(), level, msg });
    if (this.logs.length > 200) this.logs.pop();
    console.log(`[reminder][${level}] ${msg}`);
  }
  _push(userId, settings, text) {
    if (!settings.feishu_webhook) {
      this._log('warn', `user#${userId} 未配置飞书 webhook，仅记录: ${text.replace(/\n/g, ' ')}`);
      return Promise.resolve({ skipped: true });
    }
    return sendText(settings.feishu_webhook, text, settings.feishu_secret).then(r => {
      if (r.ok) this._log('info', `user#${userId} 飞书推送成功`);
      else this._log('error', `user#${userId} 飞书推送失败: ${r.error || JSON.stringify(r.resp)}`);
      return r;
    });
  }

  async checkUser(userId) {
    const settings = dao.settingsDao.get(userId);
    const now = localNow(settings.timezone_offset);
    const today = now.date;
    const results = [];

    // 每日收尾
    if (now.time >= settings.reminder_time && settings.last_daily_reminder_date !== today) {
      const dayTasks = dao.taskDao.listByDate(userId, today);
      if (dayTasks.length) {
        const pending = dayTasks.filter(t => !t.done);
        const head = pending.length
          ? `⏰ 下班收尾提醒（${settings.reminder_time}）：今天还有 ${pending.length} 项未完成`
          : `✅ 下班收尾提醒（${settings.reminder_time}）：今天的任务已全部完成`;
        const lines = pending.slice(0, 20).map(t => `• [${priorityCN(t.priority)}] ${t.title}`);
        const text = [head, ...lines].join('\n') + (pending.length > 20 ? `\n…另有 ${pending.length - 20} 项` : '');
        const r = await this._push(userId, settings, text);
        results.push({ type: 'daily', text, ...r });
      }
      dao.settingsDao.update(userId, { last_daily_reminder_date: today });
    }

    // 周期任务
    for (const item of dao.recurringDao.listRaw(userId)) {
      const rule = { ...item, rule: parseJson(item.rule_json, {}), enabled: !!item.enabled };
      if (!isRecurringDue(rule, now)) continue;
      if (now.time < (item.time || settings.reminder_time)) continue;
      if (item.last_fired === today) continue;
      const text = `🔁 周期任务提醒：${item.title}\n${item.note ? '备注：' + item.note + '\n' : ''}（日期 ${today}）`;
      const r = await this._push(userId, settings, text);
      results.push({ type: 'recurring', id: item.id, text, ...r });
      dao.recurringDao.markFired(item.id, userId, today);
    }
    return results;
  }

  async checkAll() {
    const users = dao.userDao.db.prepare('SELECT id FROM users').all();
    const all = [];
    for (const u of users) {
      try { all.push(...(await this.checkUser(u.id))); }
      catch (e) { this._log('error', `user#${u.id} 检查失败: ${e.message}`); }
    }
    return all;
  }

  start() {
    if (this.timer) return;
    this._log('info', '提醒引擎启动，每 30 秒检查一次');
    setTimeout(() => this.checkAll().catch(e => this._log('error', e.message)), 5000);
    this.timer = setInterval(() => this.checkAll().catch(e => this._log('error', e.message)), 30000);
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}

module.exports = { ReminderEngine, localNow, isRecurringDue };
