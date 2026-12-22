'use strict';

/**
 * 通用 DAO：参数化查询，所有 WHERE 条件下推到 SQL，不在应用层全表过滤。
 */
class BaseDao {
  constructor(db, table) {
    this.db = db;
    this.table = table;
  }

  listByUser(userId, extraWhere = '', extraParams = []) {
    const where = `user_id = ?${extraWhere ? ' AND ' + extraWhere : ''}`;
    const sql = `SELECT * FROM ${this.table} WHERE ${where} ORDER BY id DESC`;
    return this.db.prepare(sql).all(userId, ...extraParams);
  }

  getById(id, userId) {
    return this.db.prepare(`SELECT * FROM ${this.table} WHERE id = ? AND user_id = ?`).get(id, userId) || null;
  }

  create(userId, fields) {
    const keys = ['user_id', ...Object.keys(fields)];
    const placeholders = keys.map(() => '?').join(', ');
    const values = [userId, ...Object.values(fields)];
    const info = this.db.prepare(`INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders})`).run(...values);
    return this.getById(Number(info.lastInsertRowid), userId);
  }

  update(id, userId, fields) {
    const keys = Object.keys(fields);
    if (!keys.length) return this.getById(id, userId);
    const sets = keys.map(k => `${k} = ?`).join(', ');
    const values = [...Object.values(fields), id, userId];
    this.db.prepare(`UPDATE ${this.table} SET ${sets} WHERE id = ? AND user_id = ?`).run(...values);
    return this.getById(id, userId);
  }

  delete(id, userId) {
    const info = this.db.prepare(`DELETE FROM ${this.table} WHERE id = ? AND user_id = ?`).run(id, userId);
    return info.changes > 0;
  }
}

module.exports = BaseDao;
