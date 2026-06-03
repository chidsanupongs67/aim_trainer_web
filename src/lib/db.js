import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(process.cwd(), 'aimtrainer.sqlite'));

// 1. สร้างตารางผู้ใช้งาน (Users)
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )
`).run();

// 2. สร้างตารางคะแนน (Scores)
db.prepare(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    score INTEGER,
    accuracy INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

export default db;
