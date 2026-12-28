// 端到端模拟：5 名玩家完整打一局阿瓦隆
// 用法：node simulate.mjs <serverUrl> <socketIoClientPath>
import { createRequire } from 'node:module';

const URL_BASE = process.argv[2] || 'http://localhost:3000';
const require = createRequire('/Users/apros/Desktop/Avalon/client/package.json');
const { io } = require('socket.io-client');

const N = 5;
const results = [];
const ok = (name, cond) => { results.push([name, cond]); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); };

async function api(path, body, token, method = 'POST') {
  const res = await fetch(`${URL_BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Bot {
  constructor(user, token) {
    this.user = user;
    this.token = token;
    this.state = null;
    this.room = null;
    this.left = false;
    this.interactions = [];
    this.socket = io(URL_BASE, { auth: { token } });
    this.socket.on('game:state', (s) => (this.state = s));
    this.socket.on('room:update', (r) => (this.room = r));
    this.socket.on('room:left', () => { this.left = true; this.room = null; this.state = null; });
    this.socket.on('game:interact', (i) => this.interactions.push(i));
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
await sleep(200);
ok('创建者立即收到 room:update（无需刷新）', bots[0].room?.code === create.room.code);
ok('房间玩家带头像字段', bots[0].room.players.every((p) => !!p.avatar));
const code = create.room.code;
for (let i = 1; i < N; i++) {
  const join = await bots[i].emit('room:join', { code });
  ok(`玩家${i} 加入房间`, !!join.room);
}

// 互动：1 号朝 0 号丢番茄
await sleep(200);
const interactRes = await bots[1].emit('room:interact', { kind: 'tomato', targetId: bots[0].user.id });
await sleep(200);
ok('互动事件被接受', !interactRes.error);
ok('目标收到互动广播', bots[0].interactions.some((i) => i.kind === 'tomato' && i.fromId === bots[1].user.id));
const spam = await bots[1].emit('room:interact', { kind: 'bomb', targetId: bots[0].user.id });
ok('互动限频生效', spam.error === '太快了，歇一会儿再丢');
await sleep(3200);
const taunt = await bots[1].emit('room:interact', { kind: 'taunt', targetId: bots[0].user.id, text: '就这？' });
ok('嘲讽被接受', !taunt.error);

// 语音/视频信令：1 号先开启，0 号随后开启并收到成员列表
const rtcEvents = { joined1: [], signal1: [], left1: [] };
bots[1].socket.on('rtc:peer-joined', (p) => rtcEvents.joined1.push(p));
bots[1].socket.on('rtc:signal', (s) => rtcEvents.signal1.push(s));
bots[1].socket.on('rtc:peer-left', (p) => rtcEvents.left1.push(p));
const rtcJoin1 = await bots[1].emit('rtc:join', {});
ok('开启语音（首个成员无对端）', !rtcJoin1.error && rtcJoin1.peers.length === 0);
const rtcJoin0 = await bots[0].emit('rtc:join', {});
ok('开启语音（收到已有成员）', !rtcJoin0.error && rtcJoin0.peers.some((p) => p.playerId === bots[1].user.id));
await sleep(200);
ok('新成员加入广播', rtcEvents.joined1.some((p) => p.playerId === bots[0].user.id));
const targetSid = rtcJoin0.peers.find((p) => p.playerId === bots[1].user.id)?.socketId;
bots[0].socket.emit('rtc:signal', { target: targetSid, data: { description: { type: 'offer', sdp: 'fake' } } });
await sleep(200);
ok('信令中转到达对端', rtcEvents.signal1.some((s) => s.data?.description?.type === 'offer'));
// 未开启语音的玩家不能发信令
const before = rtcEvents.signal1.length;
bots[2].socket.emit('rtc:signal', { target: targetSid, data: { description: { type: 'offer', sdp: 'evil' } } });
await sleep(200);
ok('未开启语音者信令被拦截', rtcEvents.signal1.length === before);
const rtcLeave0 = await bots[0].emit('rtc:leave', {});
await sleep(200);
ok('挂断广播', !rtcLeave0.error && rtcEvents.left1.length > 0);
const rtcJoin0b = await bots[0].emit('rtc:join', {});
ok('挂断后可重新加入', !rtcJoin0b.error);
await bots[0].emit('rtc:leave', {});
await bots[1].emit('rtc:leave', {});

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
ok('夜间信息目标带头像', merlin.state.me.nightTargets.every((t) => !!t.avatar));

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

// 战绩入库与个人主页 API
await sleep(300);
const overview = await api('/profile/overview', undefined, bots[0].token, 'GET');
ok('总览战绩已记录', overview.totals.games >= 1);
ok('按角色统计存在', overview.byRole.length >= 1);
const history = await api('/profile/games', undefined, bots[0].token, 'GET');
ok('历史对局含本局', history.games.length >= 1 && history.games[0].players.length === N);
const rivals = await api('/profile/rivals', undefined, bots[0].token, 'GET');
ok('交手玩家统计存在', rivals.rivals.length === N - 1);

// 头像设置
const setAv = await api('/me/avatar', { avatar: 'dragon' }, bots[0].token);
ok('设置头像', setAv.user?.avatar === 'dragon');
const badAv = await api('/me/avatar', { avatar: 'hacker' }, bots[0].token);
ok('拒绝非法头像', !!badAv.error);

// 离开房间：客户端收到 room:left，状态应清空
await bots[0].emit('room:leave');
await sleep(300);
ok('离开后收到 room:left（本地状态清空）', bots[0].left === true);

// 再来一局路径：房主离开换 1 号成房主，补一个机器人后重新开局
const again = await bots[1].emit('game:start');
ok('人数不足时无法开始', !!again.error);
const addBot = await bots[1].emit('room:addBot');
ok('新房主添加机器人补位', !addBot.error);
const again2 = await bots[1].emit('game:start');
ok('新房主可再来一局', !again2.error);
await sleep(300);
ok('再来一局回到角色确认', bots[1].state.phase === 'reveal');

// 中途离局：席位由机器人托管，本人回大厅并可另开房间
await bots[2].emit('room:leave');
await sleep(300);
ok('中途离局收到 room:left', bots[2].left === true);
ok('离局者可另开房间', !!(await bots[2].emit('room:create', { capacity: 5, options: {} })).room);
// 其余真人确认角色；托管席位由机器人自动确认，游戏照常推进
for (const i of [1, 3, 4]) await bots[i].emit('game:ready');
await sleep(4000);
ok('托管后游戏自动推进到组队阶段', bots[1].state.phase === 'propose');

// 清理
for (const b of bots) b.socket.close();
const failed = results.filter(([, c]) => !c);
console.log(failed.length ? `\n${failed.length} 项失败` : '\n全部通过');
process.exit(failed.length ? 1 : 0);
