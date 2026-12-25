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

  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    player_count INTEGER NOT NULL,
    options TEXT NOT NULL DEFAULT '{}',
    winner TEXT NOT NULL,
    end_reason TEXT NOT NULL,
    quest_results TEXT NOT NULL DEFAULT '[]',
    rounds INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS game_players (
    game_id TEXT NOT NULL REFERENCES games(id),
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    role TEXT NOT NULL,
    side TEXT NOT NULL,
    won INTEGER NOT NULL,
    PRIMARY KEY (game_id, user_id)
  );

  CREATE INDEX IF NOT EXISTS idx_game_players_user ON game_players(user_id);
`);

// 兼容旧库：补 avatar 列
const userCols = db.prepare(`PRAGMA table_info(users)`).all().map((c) => c.name);
if (!userCols.includes('avatar')) {
  db.exec(`ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT 'servant'`);
}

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

export function setUserAvatar(id, avatar) {
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatar, id);
}

// 记录一整局：game = { id, playerCount, options, winner, endReason, questResults,
//   rounds, startedAt, endedAt, players: [{id, username, role, side, won}] }
export function recordMatch(game) {
  const humanPlayers = game.players.filter((p) => !p.id.startsWith('bot:'));
  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO games (id, player_count, options, winner, end_reason, quest_results, rounds, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      game.id, game.playerCount, JSON.stringify(game.options || {}), game.winner,
      game.endReason, JSON.stringify(game.questResults || []), game.rounds,
      game.startedAt, game.endedAt
    );
    const insPlayer = db.prepare(
      'INSERT OR REPLACE INTO game_players (game_id, user_id, username, role, side, won) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const updUser = db.prepare(
      'UPDATE users SET games_played = games_played + 1, games_won = games_won + ? WHERE id = ?'
    );
    for (const p of humanPlayers) {
      insPlayer.run(game.id, p.id, p.username, p.role, p.side, p.won ? 1 : 0);
      updUser.run(p.won ? 1 : 0, p.id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ---------- 个人主页统计 ----------

export function profileOverview(userId) {
  const totals = db.prepare(
    `SELECT COUNT(*) AS games, SUM(won) AS wins,
            SUM(CASE WHEN side = 'good' THEN 1 ELSE 0 END) AS good_games,
            SUM(CASE WHEN side = 'good' THEN won ELSE 0 END) AS good_wins,
            SUM(CASE WHEN side = 'evil' THEN 1 ELSE 0 END) AS evil_games,
            SUM(CASE WHEN side = 'evil' THEN won ELSE 0 END) AS evil_wins
     FROM game_players WHERE user_id = ?`
  ).get(userId);

  const byRole = db.prepare(
    `SELECT role, COUNT(*) AS games, SUM(won) AS wins
     FROM game_players WHERE user_id = ? GROUP BY role ORDER BY games DESC`
  ).all(userId);

  const recent = db.prepare(
    `SELECT g.id, g.ended_at, gp.role, gp.side, gp.won
     FROM game_players gp JOIN games g ON g.id = gp.game_id
     WHERE gp.user_id = ? ORDER BY g.ended_at DESC LIMIT 10`
  ).all(userId);

  return { totals, byRole, recent };
}

export function profileGames(userId, limit = 20, offset = 0) {
  const rows = db.prepare(
    `SELECT g.*, gp.role AS my_role, gp.side AS my_side, gp.won AS my_won
     FROM game_players gp JOIN games g ON g.id = gp.game_id
     WHERE gp.user_id = ? ORDER BY g.ended_at DESC LIMIT ? OFFSET ?`
  ).all(userId, limit, offset);

  const playerStmt = db.prepare(
    'SELECT user_id, username, role, side, won FROM game_players WHERE game_id = ?'
  );
  return rows.map((g) => ({
    id: g.id,
    playerCount: g.player_count,
    options: JSON.parse(g.options),
    winner: g.winner,
    endReason: g.end_reason,
    questResults: JSON.parse(g.quest_results),
    rounds: g.rounds,
    startedAt: g.started_at,
    endedAt: g.ended_at,
    myRole: g.my_role,
    mySide: g.my_side,
    myWon: !!g.my_won,
    players: playerStmt.all(g.id).map((p) => ({ ...p, won: !!p.won })),
  }));
}

// 与每个交手过的玩家：同阵营/对立阵营的场次与胜率
export function profileRivals(userId) {
  return db.prepare(
    `SELECT other.username AS username,
            other.user_id AS userId,
            SUM(CASE WHEN me.side = other.side THEN 1 ELSE 0 END) AS same_games,
            SUM(CASE WHEN me.side = other.side THEN me.won ELSE 0 END) AS same_wins,
            SUM(CASE WHEN me.side != other.side THEN 1 ELSE 0 END) AS opp_games,
            SUM(CASE WHEN me.side != other.side THEN me.won ELSE 0 END) AS opp_wins,
            COUNT(*) AS total_games
     FROM game_players me
     JOIN game_players other ON other.game_id = me.game_id AND other.user_id != me.user_id
     WHERE me.user_id = ?
     GROUP BY other.user_id
     ORDER BY total_games DESC
     LIMIT 50`
  ).all(userId);
}

export default db;
