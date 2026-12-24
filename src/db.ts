import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

export interface User {
  id: number; phone: string; disabled: number; total: number; used: number
  remaining: number; lastAt: string | null
}
export interface Task {
  id: string; userId: number; url: string; phone: string; status: string
  choice: number | null; createdAt: string; analysis: string | null
  progress: string; error: string | null
}
export interface Config {
  endpoint: string; model: string; apiKey: string; defaultQuota: number
  contact: string; blacklist: string[]; whitelist: string[]
}

export const taskSql = 'SELECT t.*, u.phone FROM tasks t JOIN users u ON u.id=t.userId'
const active = "('analyzing','ready','rendering')"
export const userSql = `SELECT u.*, total-used-EXISTS(
  SELECT 1 FROM tasks WHERE userId=u.id AND status IN ${active}
) AS remaining FROM users u WHERE deleted=0`

export function store(dir: string) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(dir, 'app.sqlite'))
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, phone TEXT NOT NULL, total INTEGER NOT NULL,
      used INTEGER NOT NULL DEFAULT 0 CHECK(used BETWEEN 0 AND total),
      disabled INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, lastAt TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS whitelist ON users(phone) WHERE deleted=0;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id), url TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('analyzing','ready','rendering','done','failed','rejected')),
      createdAt TEXT NOT NULL, progress TEXT NOT NULL, error TEXT, analysis TEXT,
      choice INTEGER CHECK(choice BETWEEN 0 AND 2)
    );
    CREATE INDEX IF NOT EXISTS by_user ON tasks(userId);
    CREATE UNIQUE INDEX IF NOT EXISTS reservation ON tasks(userId) WHERE status IN ${active};
    CREATE TABLE IF NOT EXISTS violations (
      id INTEGER PRIMARY KEY, taskId TEXT UNIQUE NOT NULL REFERENCES tasks(id), reason TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quota_logs (
      userId INTEGER REFERENCES users(id), taskId TEXT, action TEXT, amount INTEGER,
      at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, config TEXT NOT NULL);
  `)

  const run = (sql: string, ...values: SQLInputValue[]) => db.prepare(sql).run(...values)
  const one = <T>(sql: string, ...values: SQLInputValue[]) => db.prepare(sql).get(...values) as T | undefined
  const all = <T>(sql: string, ...values: SQLInputValue[]) => db.prepare(sql).all(...values) as T[]
  function tx<T>(fn: () => T): T {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = fn()
      db.exec('COMMIT')
      return value
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  // Keep the encryption key out of SQLite backups. Restrict access to this directory.
  const file = join(dir, '.settings-key')
  if (!existsSync(file)) writeFileSync(file, randomBytes(32), { flag: 'wx', mode: 0o600 })
  const secret = readFileSync(file)
  function save(config: Config) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', secret, iv)
    const enc = Buffer.concat([iv, cipher.update(JSON.stringify(config)), cipher.final(), cipher.getAuthTag()])
    run('INSERT OR REPLACE INTO settings VALUES (1,?)', enc.toString('base64'))
  }
  function settings(): Config {
    const row = one<{ config: string }>('SELECT config FROM settings WHERE id=1')
    if (!row) return {
      endpoint: process.env.MODEL_API_URL || '', model: process.env.MODEL_NAME || '',
      apiKey: process.env.MODEL_API_KEY || '', defaultQuota: 2, contact: '', blacklist: [], whitelist: [],
    }
    const enc = Buffer.from(row.config, 'base64')
    const decipher = createDecipheriv('aes-256-gcm', secret, enc.subarray(0, 12))
    decipher.setAuthTag(enc.subarray(-16))
    return {whitelist: [], ...JSON.parse(Buffer.concat([decipher.update(enc.subarray(12, -16)), decipher.final()]).toString())}
  }

  function add(phone: string, total: number) {
    tx(() => {
      const { lastInsertRowid } = run('INSERT INTO users(phone,total) VALUES (?,?)', phone, total)
      run("INSERT INTO quota_logs(userId,action,amount) VALUES (?,'grant',?)", lastInsertRowid, total)
    })
  }
  return { run, one, all, tx, add, save, settings, close: () => db.close() }
}
export type Store = ReturnType<typeof store>
