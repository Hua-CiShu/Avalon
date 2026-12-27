import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { emit } from '../socket.js';
import { useApp } from '../App.jsx';
import RoleIcon, { ROLE_NAMES } from '../components/RoleIcon.jsx';
import Portrait from '../components/Portrait.jsx';
import Avatar from '../components/Avatar.jsx';
import Crown from '../components/Crown.jsx';
import FantasyArt from '../components/FantasyArt.jsx';
import InteractMenu from '../components/InteractMenu.jsx';
import LogList from '../components/LogList.jsx';

export default function Game() {
  const { game, room, user, clearRoomState } = useApp();
  const navigate = useNavigate();
  const [picked, setPicked] = useState([]); // 队长选的队伍
  const [target, setTarget] = useState(null); // 刺客目标
  const [voted, setVoted] = useState(false);
  const [acted, setActed] = useState(false);
  const [menuFor, setMenuFor] = useState(null); // 互动菜单目标
  const [iconSet, setIconSet] = useState(() => localStorage.getItem('avalon_icon_set') || 'hand');

  function switchIconSet(next) {
    setIconSet(next);
    localStorage.setItem('avalon_icon_set', next);
  }

  // 阶段切换时重置本地操作状态
  useEffect(() => {
    setVoted(false);
    setActed(false);
    setPicked([]);
    if (game?.phase !== 'assassinate') setTarget(null);
  }, [game?.phase, game?.round]);

  const me = useMemo(() => game?.seats?.find((s) => s.id === user.id), [game, user.id]);

  if (!game || !game.me) {
    return (
      <div className="center-page">
        <p>这局游戏没有你，或游戏已结束。</p>
        <button className="primary" onClick={() => navigate('/lobby')}>回大厅</button>
      </div>
    );
  }

  const { phase, me: myRole } = game;
  const mySide = myRole.side;
  const isLeader = game.leaderId === user.id;
  const teamSize = game.questSizes[game.round];
  const onTeam = !!game.proposal?.team?.includes(user.id);

  function togglePick(id) {
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < teamSize ? [...prev, id] : prev
    );
  }

  async function propose() {
    const res = await emit('game:propose', { team: picked });
    if (res.error) alert(res.error);
  }

  async function vote(approve) {
    setVoted(true);
    const res = await emit('game:vote', { approve });
    if (res.error) { setVoted(false); alert(res.error); }
  }

  async function questAct(fail) {
    setActed(true);
    const res = await emit('game:quest', { fail });
    if (res.error) { setActed(false); alert(res.error); }
  }

  async function ready() {
    await emit('game:ready');
  }

  async function doAssassinate() {
    const res = await emit('game:assassinate', { targetId: target });
    if (res.error) alert(res.error);
  }

  async function playAgain() {
    const res = await emit('game:start');
    if (res.error) alert(res.error);
  }

  async function leave() {
    await emit('room:leave');
    clearRoomState();
    navigate('/lobby');
  }

  async function abandon() {
    if (!window.confirm('确定离开本局吗？你的席位将由机器人托管，本局仍计入战绩。')) return;
    await emit('room:leave');
    clearRoomState();
    navigate('/lobby');
  }

  return (
    <div className="page game">
      <section className="card board">
        <FantasyArt variant="table" />
        <div className="board-toolbar">
          {phase !== 'ended' && (
            <button className="link danger" onClick={abandon}>离开本局（机器人托管）</button>
          )}
          <label className="muted small">图标风格</label>
          <select value={iconSet} onChange={(e) => switchIconSet(e.target.value)}>
            <option value="hand">手绘线条</option>
            <option value="glyph">开源剪影</option>
          </select>
        </div>
        {/* 任务进度条 */}
        <div className="quest-track">
          {game.questSizes.map((size, i) => {
            const result = game.questResults[i];
            return (
              <div key={i} className={`quest-dot ${result === true ? 'ok' : result === false ? 'bad' : ''} ${i === game.round && phase !== 'ended' ? 'current' : ''}`}>
                <span className="num">{size}</span>
                <span className="mark">{result === true ? '✓' : result === false ? '✗' : ''}</span>
              </div>
            );
          })}
          <div className="vote-track" title="连续否决次数，满 5 坏人直接获胜">
            否决 {game.voteTrack}/5
          </div>
        </div>

        {/* 座位表 */}
        <div className="seats">
          {game.seats.map((s) => {
            const isSelf = s.id === user.id;
            const selectable =
              (phase === 'propose' && isLeader) || (phase === 'assassinate' && myRole.role === 'assassin' && s.id !== user.id);
            const selected = phase === 'propose' ? picked.includes(s.id) : target === s.id;
            return (
              <div
                key={s.id}
                data-seat={s.id}
                className={`seat ${isSelf ? 'me' : ''} ${selected ? 'selected' : ''} ${selectable ? 'clickable' : ''}`}
                onClick={() => {
                  if (phase === 'propose' && isLeader) togglePick(s.id);
                  if (phase === 'assassinate' && myRole.role === 'assassin' && s.id !== user.id) setTarget(s.id);
                }}
              >
                {phase === 'ended' && s.role
                  ? <RoleIcon role={s.role} size={52} set={iconSet} />
                  : <Avatar avatar={s.avatar} size={52} dim={false} />}
                <span className="seat-name">
                  {s.username}
                  {s.id === game.leaderId && phase !== 'ended' && <Crown />}
                </span>
                {phase !== 'ended' && isSelf && <span className="tag">我</span>}
                {s.abandoned && phase !== 'ended' && <span className="tag">托管</span>}
                {s.isBot && !s.abandoned && phase !== 'ended' && <span className="tag">AI</span>}
                {phase === 'vote' && game.proposal?.votes?.[s.id] !== undefined && (
                  <span className="tag">{game.proposal.votes[s.id] ? '赞成' : '反对'}</span>
                )}
                {game.proposal?.team?.includes(s.id) && phase !== 'ended' && <span className="tag team">队员</span>}
                {phase === 'ended' && s.role && <span className="tag">{ROLE_NAMES[s.role]}</span>}
                {!isSelf && (
                  <>
                    <button
                      className="interact-btn"
                      title="互动"
                      onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === s.id ? null : s.id); }}
                    >
                      🍅
                    </button>
                    {menuFor === s.id && (
                      <InteractMenu targetId={s.id} onClose={() => setMenuFor(null)} />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* 行动区 */}
        <div className="action-area">
          {phase === 'reveal' && (
            <div className="phase-box">
              <h3>你的角色</h3>
              <div className="role-card">
                <Portrait role={myRole.role} width={120} />
                <div>
                  <div className="role-name">{ROLE_NAMES[myRole.role]}</div>
                  <div className={`side ${mySide}`}>{mySide === 'good' ? '正义阵营' : '邪恶阵营'}</div>
                  <p className="muted">{myRole.nightText}</p>
                </div>
              </div>
              {myRole.nightTargets.length > 0 && (
                <div className="night-targets">
                  {myRole.nightTargets.map((t) => (
                    <div key={t.id} className="night-target">
                      <Avatar avatar={t.avatar} size={36} />
                      <span>{t.username}</span>
                    </div>
                  ))}
                </div>
              )}
              {myRole.ready ? (
                <p className="muted">等待其他玩家确认角色（{game.readyCount}/{game.seats.length}）…</p>
              ) : (
                <button className="primary" onClick={ready}>我知道了</button>
              )}
            </div>
          )}

          {phase === 'propose' && (
            <div className="phase-box">
              {isLeader ? (
                <>
                  <h3>你是队长：选择 {teamSize} 名队员（已选 {picked.length}/{teamSize}）</h3>
                  <button className="primary" disabled={picked.length !== teamSize} onClick={propose}>
                    提交队伍
                  </button>
                </>
              ) : (
                <h3>等待队长 {game.seats.find((s) => s.id === game.leaderId)?.username} 组队（本轮 {teamSize} 人）…</h3>
              )}
            </div>
          )}

          {phase === 'vote' && (
            <div className="phase-box">
              <h3>队伍投票：{game.proposal?.team.map((id) => game.seats.find((s) => s.id === id)?.username).join('、')}</h3>
              <p className="muted">已投 {game.proposal?.votedCount ?? 0}/{game.seats.length}</p>
              {voted || game.proposal?.votes?.[user.id] !== undefined ? (
                <p>你已投票，等待其他人…</p>
              ) : (
                <div className="btn-row">
                  <button className="primary" onClick={() => vote(true)}>赞成</button>
                  <button className="danger" onClick={() => vote(false)}>反对</button>
                </div>
              )}
            </div>
          )}

          {phase === 'quest' && (
            <div className="phase-box">
              <h3>任务进行中（{game.quest?.cast ?? 0}/{game.quest?.total ?? 0} 已行动）</h3>
              {onTeam ? (
                acted ? (
                  <p>你已行动，等待其他队员…</p>
                ) : mySide === 'good' ? (
                  <button className="primary" onClick={() => questAct(false)}>执行任务（成功）</button>
                ) : (
                  <div className="btn-row">
                    <button className="primary" onClick={() => questAct(false)}>任务成功</button>
                    <button className="danger" onClick={() => questAct(true)}>破坏任务</button>
                  </div>
                )
              ) : (
                <p className="muted">你不在任务队伍中，等待结果…</p>
              )}
            </div>
          )}

          {phase === 'assassinate' && (
            <div className="phase-box">
              {myRole.role === 'assassin' ? (
                <>
                  <h3>三次任务成功！选择你要刺杀的目标（找出梅林）</h3>
                  <button className="danger" disabled={!target} onClick={doAssassinate}>
                    刺杀 {target ? game.seats.find((s) => s.id === target)?.username : ''}
                  </button>
                </>
              ) : (
                <h3>三次任务成功！刺客正在选择刺杀目标…</h3>
              )}
            </div>
          )}

          {phase === 'ended' && (
            <div className={`phase-box end ${game.winner}`}>
              <h2>{game.winner === 'good' ? '正义阵营获胜！' : '邪恶阵营获胜！'}</h2>
              <p>{game.endReason}</p>
              <div className="btn-row">
                {room?.hostId === user.id && <button className="primary" onClick={playAgain}>再来一局</button>}
                <button onClick={leave}>回大厅</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <aside className="card log-panel">
        <h3>游戏记录</h3>
        <LogList />
      </aside>
    </div>
  );
}
