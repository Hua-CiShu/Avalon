import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { createUser, getUserByName, getUserById } from './db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'avalon-dev-secret-change-me';

const router = Router();
const USERNAME_RE = /^[\w一-龥-]{2,16}$/;

function sign(user) {
  return jwt.sign({ uid: user.id, username: user.username }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    avatar: user.avatar,
    gamesPlayed: user.games_played,
    gamesWon: user.games_won,
  };
}

router.post('/register', (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
    return res.status(400).json({ error: '用户名需为 2-16 位字母、数字或中文' });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 72) {
    return res.status(400).json({ error: '密码长度需为 6-72 位' });
  }
  if (getUserByName(username)) {
    return res.status(409).json({ error: '用户名已被占用' });
  }
  const user = createUser(
    crypto.randomUUID(),
    username,
    bcrypt.hashSync(password, 10)
  );
  res.json({ token: sign(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = getUserByName(username || '');
  if (!user || !bcrypt.compareSync(password || '', user.pass_hash)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

router.get('/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export function authRequired(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = getUserById(payload.uid);
    if (!user) return res.status(401).json({ error: '账户不存在' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}

// Socket.IO 握手鉴权
export function socketAuth(socket, next) {
  try {
    const payload = jwt.verify(socket.handshake.auth?.token || '', JWT_SECRET);
    const user = getUserById(payload.uid);
    if (!user) return next(new Error('unauthorized'));
    socket.user = { id: user.id, username: user.username, avatar: user.avatar };
    next();
  } catch {
    next(new Error('unauthorized'));
  }
}

export default router;
