const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'digilung.db');
const ADMIN_EMAIL = 'admin@digilung.com';
const ADMIN_PASS  = 'admin123';

let db;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();

  // Always start fresh from file if it exists
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    age INTEGER,
    gender TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sensor_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    heart_rate INTEGER,
    pulse_raw INTEGER,
    mic_value INTEGER,
    cough INTEGER DEFAULT 0,
    health_status TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS ai_analysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT,
    risk_score INTEGER,
    risk_level TEXT,
    risk_color TEXT,
    lung_assessment_label TEXT,
    lung_assessment_detail TEXT,
    risk_factors TEXT,
    recommendations TEXT,
    findings TEXT,
    trends TEXT,
    sensor_data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Always ensure admin user exists with correct password
  const stmt = db.prepare('SELECT id FROM users WHERE email = ?');
  stmt.bind([ADMIN_EMAIL]);
  const exists = stmt.step();
  stmt.free();

  if (!exists) {
    console.log('Seeding admin user...');
    const hash = bcrypt.hashSync(ADMIN_PASS, 10);
    const ins = db.prepare('INSERT INTO users (email, password) VALUES (?, ?)');
    ins.run([ADMIN_EMAIL, hash]);
    ins.free();
    console.log('Admin user created:', ADMIN_EMAIL);
  } else {
    // Force update password hash to ensure it's always correct
    const hash = bcrypt.hashSync(ADMIN_PASS, 10);
    const upd = db.prepare('UPDATE users SET password = ? WHERE email = ?');
    upd.run([hash, ADMIN_EMAIL]);
    upd.free();
    console.log('Admin password refreshed for:', ADMIN_EMAIL);
  }

  _save();
  return db;
}

function _save() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function query(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function run(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  _save();
}

module.exports = { getDb, query, run };
