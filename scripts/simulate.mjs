// 端到端模拟：5 名玩家完整打一局阿瓦隆
// 用法：node simulate.mjs <serverUrl> <socketIoClientPath>
import { createRequire } from 'node:module';

const URL_BASE = process.argv[2] || 'http://localhost:3000';
const require = createRequire('/Users/apros/Desktop/Avalon/client/package.json');
const { io } = require('socket.io-client');

const N = 5;
const results = [];
const ok = (name, cond) => { results.push([name, cond]); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); };

async function api(path, body, token) {
  const res = await fetch(`${URL_BASE}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Bot {
  constructor(user, token) {
    this.user = user;
    this.state = null;
    this.room = null;
    this.socket = io(URL_BASE, { auth: { token } });
    this.socket.on('game:state', (s) => (this.state = s));
    this.socket.on('room:update', (r) => (this.room = r));
  }
  emit(event, data) {
    return new Promise((resolve) => this.socket.emit(event, data, resolve));
  }
}

const stamp = Date.now().toString(36);
const bots = [];
for (let i = 0; i < N; i++) {
  const reg = await api('/register', { username: `bot${stamp}${i}`, password: '123456' });
  if (!reg.token) throw new Error('register failed: ' + JSON.stringify(reg));
  bots.push(new Bot(reg.user, reg.token));
}
ok('注册 5 个账户', bots.length === N);

// 房主建房，其余加入
const create = await bots[0].emit('room:create', { capacity: N, options: {} });
ok('创建房间', !!create.room);
const code = create.room.code;
for (let i = 1; i < N; i++) {
  const join = await bots[i].emit('room:join', { code });
  ok(`玩家${i} 加入房间`, !!join.room);
}

const start = await bots[0].emit('game:start');
ok('开始游戏', !start.error);
await sleep(300);

// 角色检查
const roles = bots.map((b) => b.state?.me?.role);
ok('每人拿到角色', roles.every(Boolean));
ok('5 人局 3 好 2 坏', roles.filter((r) => ['merlin', 'percival', 'servant'].includes(r)).length === 3);
ok('有梅林', roles.includes('merlin'));
ok('有刺客', roles.includes('assassin'));
const merlin = bots.find((b) => b.state.me.role === 'merlin');
ok('梅林看到 2 个坏人', merlin.state.me.nightTargets.length === 2);

// 全员确认角色
for (const b of bots) await b.emit('game:ready');
await sleep(300);
ok('进入组队阶段', bots[0].state.phase === 'propose');

let guard = 0;
while (bots[0].state.phase !== 'ended' && guard++ < 200) {
  const st = bots[0].state;
  if (st.phase === 'propose') {
    const leader = bots.find((b) => b.user.id === st.leaderId);
    const size = st.questSizes[st.round];
    const team = st.seats.slice(0, size).map((s) => s.id);
    const res = await leader.emit('game:propose', { team });
    if (res.error) throw new Error('propose: ' + res.error);
  } else if (st.phase === 'vote') {
    for (const b of bots) {
      const mine = b.state;
      if (mine?.proposal && mine.proposal.votedCount < N) {
        const myVote = mine.proposal.votes?.[b.user.id];
        if (myVote === undefined) {
          const r = await b.emit('game:vote', { approve: true });
          if (r.error) throw new Error('vote: ' + r.error);
        }
      }
    }
  } else if (st.phase === 'quest') {
    for (const b of bots) {
      const mine = b.state;
      if (mine?.phase === 'quest' && mine.proposal?.team?.includes(b.user.id)) {
        const r = await b.emit('game:quest', { fail: mine.me.side === 'evil' });
        if (r.error && r.error !== '你已行动') throw new Error('quest: ' + r.error);
      }
    }
  } else if (st.phase === 'assassinate') {
    const assassin = bots.find((b) => b.state.me.role === 'assassin');
    const target = st.seats.find((s) => s.id !== assassin.user.id);
    const r = await assassin.emit('game:assassinate', { targetId: target.id });
    if (r.error) throw new Error('assassinate: ' + r.error);
  }
  await sleep(80);
}

ok('游戏正常结束', bots[0].state.phase === 'ended');
ok('产生获胜方', ['good', 'evil'].includes(bots[0].state.winner));
ok('结束公开全部角色', bots[0].state.seats.every((s) => !!s.role));
console.log('结局：', bots[0].state.winner, '-', bots[0].state.endReason);
console.log('任务结果：', JSON.stringify(bots[0].state.questResults));

const me = await api('/me', undefined, bots[0].socket.auth.token).catch(() => null);

// 清理
for (const b of bots) b.socket.close();
const failed = results.filter(([, c]) => !c);
console.log(failed.length ? `\n${failed.length} 项失败` : '\n全部通过');
process.exit(failed.length ? 1 : 0);
