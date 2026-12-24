import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'avalon.db'));
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    pass_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    games_played INTEGER NOT NULL DEFAULT 0,
    games_won INTEGER NOT NULL DEFAULT 0
  );
`);

export function createUser(id, username, passHash) {
  db.prepare(
    'INSERT INTO users (id, username, pass_hash, created_at) VALUES (?, ?, ?, ?)'
  ).run(id, username, passHash, Date.now());
  return getUserByName(username);
}

export function getUserByName(username) {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
}

export function getUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function recordGameResult(userIds, winnerIds) {
  const won = new Set(winnerIds);
  const stmt = db.prepare(
    'UPDATE users SET games_played = games_played + 1, games_won = games_won + ? WHERE id = ?'
  );
  db.exec('BEGIN');
  try {
    for (const id of userIds) stmt.run(won.has(id) ? 1 : 0, id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export default db;
