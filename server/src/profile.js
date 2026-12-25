import { Router } from 'express';
import { authRequired } from './auth.js';
import { profileOverview, profileGames, profileRivals, setUserAvatar, getUserById } from './db.js';

// 预设头像：8 个角色 + 4 个纹章
export const AVATARS = [
  'merlin', 'percival', 'servant', 'assassin',
  'morgana', 'mordred', 'oberon', 'minion',
  'griffin', 'stag', 'dragon', 'rose',
];

const router = Router();

router.get('/profile/overview', authRequired, (req, res) => {
  res.json(profileOverview(req.user.id));
});

router.get('/profile/games', authRequired, (req, res) => {
  const page = Math.max(0, Number(req.query.page) || 0);
  res.json({ games: profileGames(req.user.id, 20, page * 20), page });
});

router.get('/profile/rivals', authRequired, (req, res) => {
  res.json({ rivals: profileRivals(req.user.id) });
});

router.post('/me/avatar', authRequired, (req, res) => {
  const { avatar } = req.body || {};
  if (!AVATARS.includes(avatar)) {
    return res.status(400).json({ error: '无效的头像' });
  }
  setUserAvatar(req.user.id, avatar);
  const user = getUserById(req.user.id);
  res.json({
    user: {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      gamesPlayed: user.games_played,
      gamesWon: user.games_won,
    },
  });
});

router.get('/avatars', (_req, res) => res.json({ avatars: AVATARS }));

export default router;
