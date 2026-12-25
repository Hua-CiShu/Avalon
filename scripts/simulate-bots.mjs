// 人机混合模拟：1 名真人 + 4 名机器人完整打一局
// 用法：node simulate-bots.mjs <serverUrl>
import { createRequire } from 'node:module';

const URL_BASE = process.argv[2] || 'http://localhost:3000';
const require = createRequire('/Users/apros/Desktop/Avalon/client/package.json');
const { io } = require('socket.io-client');

const results = [];
const ok = (name, cond) => { results.push([name, cond]); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const stamp = Date.now().toString(36);
const res = await fetch(`${URL_BASE}/api/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: `真人${stamp}`, password: '123456' }),
});
const { token, user } = await res.json();
if (!token) throw new Error('注册失败');

const socket = io(URL_BASE, { auth: { token } });
let state = null;
let room = null;
socket.on('game:state', (s) => (state = s));
socket.on('room:update', (r) => (room = r));
const emit = (ev, data) => new Promise((r) => socket.emit(ev, data, r));

const create = await emit('room:create', { capacity: 5, options: {} });
ok('创建房间', !!create.room);
const code = create.room.code;

for (let i = 0; i < 4; i++) {
  const r = await emit('room:addBot');
  if (r.error) throw new Error('addBot: ' + r.error);
}
ok('添加 4 个机器人', room.players.length === 5 && room.players.filter((p) => p.isBot).length === 4);

const start = await emit('game:start');
ok('开始游戏', !start.error);
await sleep(500);
ok('拿到角色', !!state?.me?.role);
console.log(`真人角色：${state.me.role}（${state.me.side}）`);

let readySent = false;
let guard = 0;
while (state?.phase !== 'ended' && guard++ < 400) {
  const s = state;
  if (!s) { await sleep(200); continue; }
  if (s.phase === 'reveal' && !readySent) {
    await emit('game:ready');
    readySent = true;
  } else if (s.phase === 'propose' && s.leaderId === user.id) {
    const size = s.questSizes[s.round];
    const team = s.seats.slice(0, size).map((x) => x.id);
    const r = await emit('game:propose', { team });
    if (r.error) throw new Error('propose: ' + r.error);
  } else if (s.phase === 'vote' && s.proposal?.votes?.[user.id] === undefined) {
    const r = await emit('game:vote', { approve: true });
    if (r.error && r.error !== '你已投过票') throw new Error('vote: ' + r.error);
  } else if (s.phase === 'quest' && s.proposal?.team?.includes(user.id)) {
    const r = await emit('game:quest', { fail: false });
    if (r.error && r.error !== '你已行动') throw new Error('quest: ' + r.error);
  } else if (s.phase === 'assassinate' && s.me.role === 'assassin') {
    const target = s.seats.find((x) => x.id !== user.id);
    await emit('game:assassinate', { targetId: target.id });
  }
  await sleep(200);
}

ok('游戏正常结束', state?.phase === 'ended');
ok('产生获胜方', ['good', 'evil'].includes(state?.winner));
ok('结束公开全部角色', state?.seats?.every((x) => !!x.role));
console.log('结局：', state?.winner, '-', state?.endReason);
console.log('任务结果：', JSON.stringify(state?.questResults));

socket.close();
const failed = results.filter(([, c]) => !c);
console.log(failed.length ? `\n${failed.length} 项失败` : '\n全部通过');
process.exit(failed.length ? 1 : 0);
