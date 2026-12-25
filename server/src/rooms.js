import {
  ROLES, QUEST_SIZE,
  createGame, currentLeader,
  resolveQuest, rejectProposal, assassinate, nightInfoFor, shuffle,
} from './game.js';
import { recordGameResult } from './db.js';

const rooms = new Map(); // code -> room
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function genCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function touch(room) {
  room.lastActive = Date.now();
}

export function listPublicRooms() {
  return [...rooms.values()].map((r) => ({
    code: r.code,
    name: r.name,
    capacity: r.capacity,
    playerCount: r.players.length,
    phase: r.game ? r.game.phase : 'lobby',
  }));
}

// ---------- 状态序列化 ----------

function publicRoom(room) {
  return {
    code: room.code,
    name: room.name,
    hostId: room.hostId,
    capacity: room.capacity,
    options: room.options,
    players: room.players.map((p) => ({ id: p.id, username: p.username, isBot: !!p.isBot })),
    phase: room.game ? room.game.phase : 'lobby',
  };
}

function nameOf(room, id) {
  return room.players.find((p) => p.id === id)?.username || '?';
}

function gameStateFor(room, userId) {
  const g = room.game;
  if (!g) return null;

  const me = g.players.find((p) => p.id === userId);
  const seats = g.order.map((id) => {
    const gp = g.players.find((p) => p.id === id);
    return {
      id,
      username: nameOf(room, id),
      // 游戏结束后公开所有角色
      role: g.phase === 'ended' ? gp.role : undefined,
    };
  });

  const leaderId = currentLeader(g);
  const state = {
    phase: g.phase,
    round: g.round,
    questSizes: QUEST_SIZE[g.playerCount],
    questResults: g.questResults,
    voteTrack: g.voteTrack,
    leaderId,
    seats,
    winner: g.winner,
    endReason: g.endReason,
    me: null,
    proposal: null,
    quest: null,
  };

  if (me) {
    const info = nightInfoFor(me.role, g.players, userId);
    state.me = {
      role: me.role,
      side: ROLES[me.role].side,
      nightText: info.text,
      nightTargets: info.targets.map((t) => ({ id: t.id, username: nameOf(room, t.id) })),
      ready: g.ready.has(userId),
    };
  }
  if (g.phase === 'reveal') state.readyCount = g.ready.size;

  if (g.proposal) {
    const voted = Object.keys(g.proposal.votes).length;
    const allVoted = voted === g.playerCount;
    state.proposal = {
      team: g.proposal.team,
      votedCount: voted,
      votes: allVoted || g.phase !== 'vote' ? g.proposal.votes : null,
    };
  }

  if (g.phase === 'quest') {
    const total = g.proposal.team.length;
    const cast = Object.keys(g.questVotes).length;
    state.quest = { total, cast };
  }

  return state;
}

// ---------- 主入口 ----------

export function initRooms(io) {
  function broadcastRoom(room) {
    io.to(`room:${room.code}`).emit('room:update', publicRoom(room));
    for (const p of room.players) {
      if (!p.isBot) io.to(`user:${p.id}`).emit('game:state', gameStateFor(room, p.id));
    }
    scheduleBots(room);
  }

  function log(room, text) {
    io.to(`room:${room.code}`).emit('game:log', { text, at: Date.now() });
  }

  function getRoomOf(userId) {
    for (const room of rooms.values()) {
      if (room.players.some((p) => p.id === userId)) return room;
    }
    return null;
  }

  function leaveRoom(socket, room, { silent = false } = {}) {
    const idx = room.players.findIndex((p) => p.id === socket.user.id);
    if (idx === -1) return;
    const inActiveGame = room.game && room.game.phase !== 'ended'
      && room.game.players.some((p) => p.id === socket.user.id);
    socket.leave(`room:${room.code}`);
    touch(room);

    if (inActiveGame) {
      // 游戏进行中：保留席位，允许重连回来
      if (!silent) log(room, `${socket.user.username} 暂时离开了（可回到房间继续游戏）`);
      broadcastRoom(room);
      return;
    }

    room.players.splice(idx, 1);
    if (room.players.length === 0 || room.players.every((p) => p.isBot)) {
      // 真人走光了，房间连同机器人一起销毁
      if (room.botTimer) clearTimeout(room.botTimer);
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === socket.user.id) {
      const next = room.players.find((p) => !p.isBot);
      room.hostId = next.id;
      log(room, `房主离开，${next.username} 成为新房主`);
    }
    if (!silent) log(room, `${socket.user.username} 离开了房间`);
    broadcastRoom(room);
  }

  function endGameIfDone(room) {
    const g = room.game;
    if (g.phase !== 'ended' || g.statsRecorded) return;
    g.statsRecorded = true;
    // 只统计真实玩家的战绩
    const humans = g.players.filter((p) => !p.id.startsWith('bot:'));
    const winnerIds = new Set(
      g.players.filter((p) => ROLES[p.role].side === g.winner).map((p) => p.id)
    );
    recordGameResult(
      humans.map((p) => p.id),
      humans.filter((p) => winnerIds.has(p.id)).map((p) => p.id)
    );
  }

  // ---------- 投票 / 任务结算（人机共用） ----------

  function resolveVotes(room, g) {
    if (Object.keys(g.proposal.votes).length !== g.playerCount) return;
    const approves = Object.values(g.proposal.votes).filter(Boolean).length;
    if (approves > g.playerCount / 2) {
      log(room, `队伍通过（${approves} 赞成 / ${g.playerCount - approves} 反对）`);
      g.phase = 'quest';
      g.questVotes = {};
    } else {
      log(room, `队伍被否决（${approves} 赞成 / ${g.playerCount - approves} 反对）`);
      rejectProposal(g);
      if (g.phase === 'propose') g.proposal = null;
    }
  }

  function resolveQuests(room, g) {
    if (Object.keys(g.questVotes).length !== g.proposal.team.length) return;
    const fails = Object.values(g.questVotes).filter((v) => !v).length;
    const size = g.proposal.team.length;
    resolveQuest(g);
    log(room, `任务结果：${size - fails} 成功 / ${fails} 失败 — ${g.questResults.at(-1) ? '任务成功' : '任务失败'}`);
    g.proposal = null;
    g.questVotes = {};
    if (g.phase === 'assassinate') {
      log(room, '三次任务成功！刺客有一次刺杀梅林的机会');
    }
  }

  // ---------- 机器人 ----------

  function isBot(room, id) {
    return !!room.players.find((p) => p.id === id)?.isBot;
  }

  // 执行一步机器人行动；没有可执行的行动时返回 false
  function botAction(room) {
    const g = room.game;
    if (!g || g.phase === 'ended') return false;
    const bots = g.players.filter((p) => isBot(room, p.id)).map((p) => p.id);
    if (bots.length === 0) return false;

    if (g.phase === 'reveal') {
      const pending = bots.filter((id) => !g.ready.has(id));
      if (pending.length === 0) return false;
      for (const id of pending) g.ready.add(id);
      if (g.ready.size === g.playerCount) {
        g.phase = 'propose';
        log(room, '所有人已确认角色，任务开始');
      }
      return true;
    }

    if (g.phase === 'propose' && bots.includes(currentLeader(g))) {
      const size = QUEST_SIZE[g.playerCount][g.round];
      const team = shuffle([...g.order]).slice(0, size);
      g.proposal = { team, votes: {} };
      g.phase = 'vote';
      log(room, `${nameOf(room, currentLeader(g))} 提议队伍：${team.map((id) => nameOf(room, id)).join('、')}`);
      return true;
    }

    if (g.phase === 'vote') {
      const id = bots.find((b) => g.proposal.votes[b] === undefined);
      if (!id) return false;
      g.proposal.votes[id] = Math.random() < 0.65;
      resolveVotes(room, g);
      return true;
    }

    if (g.phase === 'quest') {
      const id = bots.find((b) => g.proposal.team.includes(b) && g.questVotes[b] === undefined);
      if (!id) return false;
      const me = g.players.find((p) => p.id === id);
      const evil = ROLES[me.role].side === 'evil';
      g.questVotes[id] = evil ? Math.random() >= 0.6 : true; // 邪恶机器人 60% 概率破坏
      resolveQuests(room, g);
      return true;
    }

    if (g.phase === 'assassinate') {
      const assassinBot = bots.find((b) => g.players.find((p) => p.id === b)?.role === 'assassin');
      if (!assassinBot) return false;
      const targets = g.players.filter((p) => p.id !== assassinBot);
      const target = targets[Math.floor(Math.random() * targets.length)];
      assassinate(g, target.id);
      log(room, `刺客刺杀了 ${nameOf(room, target.id)}（${ROLES[target.role].name}）`);
      return true;
    }

    return false;
  }

  // 链式调度：每 800ms 执行一步，让玩家能看清机器人的操作
  function scheduleBots(room) {
    if (room.botTimer || !room.players.some((p) => p.isBot)) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!rooms.has(room.code)) return;
      if (botAction(room)) {
        touch(room);
        broadcastRoom(room);
        endGameIfDone(room);
      }
    }, 800);
  }

  io.on('connection', (socket) => {
    const user = socket.user;
    socket.join(`user:${user.id}`);

    // 断线重连：告知客户端当前所在房间
    const existing = getRoomOf(user.id);
    if (existing) {
      socket.join(`room:${existing.code}`);
      socket.emit('room:update', publicRoom(existing));
      socket.emit('game:state', gameStateFor(existing, user.id));
    }

    socket.on('room:list', (_data, cb) => cb?.({ rooms: listPublicRooms() }));

    socket.on('room:create', (data, cb) => {
      if (getRoomOf(user.id)) return cb?.({ error: '你已在一个房间中，请先离开' });
      const capacity = Math.min(10, Math.max(5, Number(data?.capacity) || 5));
      const room = {
        code: genCode(),
        name: String(data?.name || `${user.username} 的房间`).slice(0, 24),
        hostId: user.id,
        capacity,
        options: {
          percival: data?.options?.percival !== false,
          morgana: data?.options?.morgana !== false,
          mordred: !!data?.options?.mordred,
          oberon: !!data?.options?.oberon,
        },
        players: [{ id: user.id, username: user.username }],
        game: null,
        createdAt: Date.now(),
        lastActive: Date.now(),
      };
      rooms.set(room.code, room);
      socket.join(`room:${room.code}`);
      cb?.({ room: publicRoom(room) });
      io.emit('rooms:changed', listPublicRooms());
    });

    socket.on('room:join', (data, cb) => {
      if (getRoomOf(user.id)) return cb?.({ error: '你已在一个房间中，请先离开' });
      const room = rooms.get(String(data?.code || '').toUpperCase());
      if (!room) return cb?.({ error: '房间不存在' });
      if (room.game && room.game.phase !== 'ended') return cb?.({ error: '游戏已开始，无法加入' });
      if (room.players.length >= room.capacity) return cb?.({ error: '房间已满' });
      room.players.push({ id: user.id, username: user.username });
      touch(room);
      socket.join(`room:${room.code}`);
      log(room, `${user.username} 加入了房间`);
      cb?.({ room: publicRoom(room) });
      broadcastRoom(room);
      io.emit('rooms:changed', listPublicRooms());
    });

    socket.on('room:leave', (_data, cb) => {
      const room = getRoomOf(user.id);
      if (room) leaveRoom(socket, room);
      io.emit('rooms:changed', listPublicRooms());
      cb?.({});
    });

    socket.on('room:updateSettings', (data, cb) => {
      const room = getRoomOf(user.id);
      if (!room) return cb?.({ error: '你不在房间中' });
      if (room.hostId !== user.id) return cb?.({ error: '只有房主可以修改设置' });
      if (room.game) return cb?.({ error: '游戏已开始' });
      const capacity = Math.min(10, Math.max(5, Number(data?.capacity) || room.capacity));
      if (capacity < room.players.length) {
        return cb?.({ error: `当前已有 ${room.players.length} 人，人数上限不能低于它` });
      }
      room.capacity = capacity;
      if (data?.options) {
        room.options = {
          percival: data.options.percival !== false,
          morgana: data.options.morgana !== false,
          mordred: !!data.options.mordred,
          oberon: !!data.options.oberon,
        };
      }
      touch(room);
      cb?.({ room: publicRoom(room) });
      broadcastRoom(room);
    });

    socket.on('room:kick', (data, cb) => {
      const room = getRoomOf(user.id);
      if (!room || room.hostId !== user.id || room.game) return cb?.({ error: '无权操作' });
      const target = room.players.find((p) => p.id === data?.userId);
      if (!target || target.id === user.id) return cb?.({ error: '无效目标' });
      if (!target.isBot) {
        for (const [, s] of io.sockets.sockets) {
          if (s.user?.id === target.id) {
            s.leave(`room:${room.code}`);
            s.emit('room:kicked');
          }
        }
      }
      room.players = room.players.filter((p) => p.id !== target.id);
      log(room, `${target.username} 被移出房间`);
      broadcastRoom(room);
      cb?.({});
    });

    socket.on('room:addBot', (_data, cb) => {
      const room = getRoomOf(user.id);
      if (!room) return cb?.({ error: '你不在房间中' });
      if (room.hostId !== user.id) return cb?.({ error: '只有房主可以添加机器人' });
      if (room.game && room.game.phase !== 'ended') return cb?.({ error: '游戏进行中不能添加' });
      if (room.players.length >= room.capacity) return cb?.({ error: '房间已满' });
      room.botSeq = (room.botSeq || 0) + 1;
      const bot = {
        id: `bot:${room.code}:${room.botSeq}`,
        username: `机器人${room.botSeq}号`,
        isBot: true,
      };
      room.players.push(bot);
      touch(room);
      log(room, `${bot.username} 加入了房间`);
      cb?.({ room: publicRoom(room) });
      broadcastRoom(room);
      io.emit('rooms:changed', listPublicRooms());
    });

    socket.on('game:start', (_data, cb) => {
      const room = getRoomOf(user.id);
      if (!room) return cb?.({ error: '你不在房间中' });
      if (room.hostId !== user.id) return cb?.({ error: '只有房主可以开始游戏' });
      if (room.game && room.game.phase !== 'ended') return cb?.({ error: '游戏已在进行中' });
      if (room.players.length !== room.capacity) {
        return cb?.({ error: `需要 ${room.capacity} 人才能开始，当前 ${room.players.length} 人` });
      }
      room.game = createGame(room.players.map((p) => p.id), room.options);
      touch(room);
      log(room, '游戏开始！请查看自己的角色');
      cb?.({});
      broadcastRoom(room);
      io.emit('rooms:changed', listPublicRooms());
    });

    socket.on('game:ready', (_data, cb) => {
      const room = getRoomOf(user.id);
      const g = room?.game;
      if (!g || g.phase !== 'reveal') return cb?.({ error: '当前无需确认' });
      if (!g.players.some((p) => p.id === user.id)) return cb?.({ error: '你不在本局游戏中' });
      g.ready.add(user.id);
      touch(room);
      if (g.ready.size === g.playerCount) {
        g.phase = 'propose';
        log(room, '所有人已确认角色，任务开始');
      }
      cb?.({});
      broadcastRoom(room);
    });

    socket.on('game:propose', (data, cb) => {
      const room = getRoomOf(user.id);
      const g = room?.game;
      if (!g || g.phase !== 'propose') return cb?.({ error: '当前不能组队' });
      if (currentLeader(g) !== user.id) return cb?.({ error: '只有队长可以组队' });
      const size = QUEST_SIZE[g.playerCount][g.round];
      const team = [...new Set(data?.team || [])];
      if (team.length !== size) return cb?.({ error: `本轮需要选择 ${size} 名队员` });
      if (!team.every((id) => g.players.some((p) => p.id === id))) {
        return cb?.({ error: '队伍中有无效玩家' });
      }
      g.proposal = { team, votes: {} };
      g.phase = 'vote';
      touch(room);
      log(room, `${nameOf(room, user.id)} 提议队伍：${team.map((id) => nameOf(room, id)).join('、')}`);
      cb?.({});
      broadcastRoom(room);
    });

    socket.on('game:vote', (data, cb) => {
      const room = getRoomOf(user.id);
      const g = room?.game;
      if (!g || g.phase !== 'vote') return cb?.({ error: '当前不在投票阶段' });
      if (!g.players.some((p) => p.id === user.id)) return cb?.({ error: '你不在本局游戏中' });
      if (g.proposal.votes[user.id] !== undefined) return cb?.({ error: '你已投过票' });
      g.proposal.votes[user.id] = !!data?.approve;
      touch(room);
      resolveVotes(room, g);
      cb?.({});
      broadcastRoom(room);
      endGameIfDone(room);
    });

    socket.on('game:quest', (data, cb) => {
      const room = getRoomOf(user.id);
      const g = room?.game;
      if (!g || g.phase !== 'quest') return cb?.({ error: '当前不在任务阶段' });
      if (!g.proposal.team.includes(user.id)) return cb?.({ error: '你不在任务队伍中' });
      if (g.questVotes[user.id] !== undefined) return cb?.({ error: '你已行动' });
      const me = g.players.find((p) => p.id === user.id);
      const success = ROLES[me.role].side === 'good' ? true : !data?.fail;
      // 好人只能投成功，坏人可选成功或失败
      g.questVotes[user.id] = success;
      touch(room);
      resolveQuests(room, g);
      cb?.({});
      broadcastRoom(room);
      endGameIfDone(room);
    });

    socket.on('game:assassinate', (data, cb) => {
      const room = getRoomOf(user.id);
      const g = room?.game;
      if (!g || g.phase !== 'assassinate') return cb?.({ error: '当前不能刺杀' });
      const me = g.players.find((p) => p.id === user.id);
      if (me?.role !== 'assassin') return cb?.({ error: '只有刺客可以刺杀' });
      assassinate(g, data?.targetId);
      touch(room);
      const target = g.players.find((p) => p.id === data?.targetId);
      log(room, `刺客刺杀了 ${nameOf(room, data?.targetId)}（${ROLES[target?.role]?.name || '未知'}）`);
      cb?.({});
      broadcastRoom(room);
      endGameIfDone(room);
    });

    socket.on('disconnect', () => {
      // 保留房间席位，允许重连；房间空置超时由清理任务处理
    });
  });

  // 清理超过 6 小时无活动的房间
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (now - room.lastActive > 6 * 3600 * 1000) rooms.delete(code);
    }
  }, 30 * 60 * 1000);
}
