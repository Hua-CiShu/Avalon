// 阿瓦隆核心规则：角色配置、组队人数、胜负判定
export const ROLES = {
  merlin:    { side: 'good', name: '梅林' },
  percival:  { side: 'good', name: '派西维尔' },
  servant:   { side: 'good', name: '忠臣' },
  assassin:  { side: 'evil', name: '刺客' },
  morgana:   { side: 'evil', name: '莫甘娜' },
  mordred:   { side: 'evil', name: '莫德雷德' },
  oberon:    { side: 'evil', name: '奥伯伦' },
  minion:    { side: 'evil', name: '爪牙' },
};

export const SIDE_COUNT = {
  5: { good: 3, evil: 2 },
  6: { good: 4, evil: 2 },
  7: { good: 4, evil: 3 },
  8: { good: 5, evil: 3 },
  9: { good: 6, evil: 3 },
  10: { good: 6, evil: 4 },
};

// 每轮任务所需人数（第 1~5 轮）
export const QUEST_SIZE = {
  5:  [2, 3, 2, 3, 3],
  6:  [2, 3, 4, 3, 4],
  7:  [2, 3, 3, 4, 4],
  8:  [3, 4, 4, 5, 5],
  9:  [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};

// 7 人及以上时，第 4 轮需要 2 张失败票才算任务失败
export function failsToFailQuest(playerCount, round) {
  return playerCount >= 7 && round === 3 ? 2 : 1;
}

export function buildRoleDeck(playerCount, options = {}) {
  const { percival = true, morgana = true, mordred = false, oberon = false } = options;
  const { good, evil } = SIDE_COUNT[playerCount];

  const evilPicks = ['assassin'];
  if (morgana && percival) evilPicks.push('morgana');
  if (mordred) evilPicks.push('mordred');
  if (oberon) evilPicks.push('oberon');
  const evilDeck = evilPicks.slice(0, evil);
  while (evilDeck.length < evil) evilDeck.push('minion');

  const goodDeck = ['merlin'];
  if (percival) goodDeck.push('percival');
  while (goodDeck.length < good) goodDeck.push('servant');

  return shuffle([...goodDeck.slice(0, good), ...evilDeck]);
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 夜晚阶段：每个玩家能看到的信息
export function nightInfoFor(role, players, selfId) {
  switch (role) {
    case 'merlin':
      // 梅林看到除莫德雷德外的所有坏人
      return {
        text: '这些是坏人（莫德雷德隐藏在其中看不到）',
        targets: players.filter((p) => ROLES[p.role].side === 'evil' && p.role !== 'mordred'),
      };
    case 'percival':
      // 派西维尔看到梅林与莫甘娜，但分不清谁是谁
      return {
        text: '这两人中一个是梅林，一个是莫甘娜',
        targets: players.filter((p) => p.role === 'merlin' || p.role === 'morgana'),
      };
    case 'assassin':
    case 'morgana':
    case 'mordred':
    case 'minion':
      // 坏人互认（奥伯伦除外）
      return {
        text: '这些是你的邪恶同伴',
        targets: players.filter(
          (p) => ROLES[p.role].side === 'evil' && p.role !== 'oberon' && p.id !== selfId
        ),
      };
    case 'oberon':
      return { text: '你是奥伯伦，其他坏人看不到你，你也看不到他们', targets: [] };
    default:
      return { text: '你是忠臣，没有夜晚信息', targets: [] };
  }
}

export function createGame(playerIds, options) {
  const n = playerIds.length;
  const deck = buildRoleDeck(n, options);
  const players = playerIds.map((id, i) => ({ id, role: deck[i] }));
  return {
    playerCount: n,
    players, // [{id, role}]
    round: 0, // 当前任务轮 0..4
    questResults: [], // true=成功 false=失败
    voteTrack: 0, // 连续被否决的组队次数，到 5 坏人直接获胜
    leaderIndex: Math.floor(Math.random() * n),
    phase: 'reveal', // reveal -> propose -> vote -> quest -> ... -> assassinate -> ended
    order: shuffle([...playerIds]), // 行动顺序（座位）
    proposal: null, // { team: [id], votes: {id: bool} }
    questVotes: {}, // {id: bool} 仅任务成员
    winner: null, // 'good' | 'evil'
    endReason: null,
    ready: new Set(), // 已确认角色的玩家（reveal 阶段）
  };
}

export function currentLeader(game) {
  return game.order[game.leaderIndex % game.order.length];
}

export function nextLeader(game) {
  game.leaderIndex = (game.leaderIndex + 1) % game.order.length;
}

export function resolveQuest(game) {
  const failsNeeded = failsToFailQuest(game.playerCount, game.round);
  const fails = Object.values(game.questVotes).filter((v) => v === false).length;
  const success = fails < failsNeeded;
  game.questResults.push(success);
  game.voteTrack = 0;

  const successes = game.questResults.filter(Boolean).length;
  const failures = game.questResults.length - successes;

  if (failures >= 3) {
    game.phase = 'ended';
    game.winner = 'evil';
    game.endReason = '三次任务失败，邪恶阵营获胜';
  } else if (successes >= 3) {
    game.phase = 'assassinate'; // 刺客最后的翻盘机会
  } else {
    game.round += 1;
    game.phase = 'propose';
    nextLeader(game);
  }
}

export function rejectProposal(game) {
  game.voteTrack += 1;
  if (game.voteTrack >= 5) {
    game.phase = 'ended';
    game.winner = 'evil';
    game.endReason = '连续五次组队被否决，邪恶阵营获胜';
  } else {
    game.phase = 'propose';
    nextLeader(game);
  }
}

export function assassinate(game, targetId) {
  const target = game.players.find((p) => p.id === targetId);
  game.phase = 'ended';
  if (target && target.role === 'merlin') {
    game.winner = 'evil';
    game.endReason = '刺客刺杀了梅林，邪恶阵营获胜';
  } else {
    game.winner = 'good';
    game.endReason = '刺客没有刺中梅林，正义阵营获胜';
  }
}
