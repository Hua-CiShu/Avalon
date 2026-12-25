import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { emit, getSocket } from '../socket.js';
import { useApp } from '../App.jsx';
import Avatar from '../components/Avatar.jsx';
import InteractMenu from '../components/InteractMenu.jsx';
import InteractLayer from '../components/InteractLayer.jsx';
import LogList from '../components/LogList.jsx';
import Game from './Game.jsx';

export default function Room() {
  const { code } = useParams();
  const { room, game, user, clearRoomState } = useApp();
  const navigate = useNavigate();
  const [menuFor, setMenuFor] = useState(null);

  // 断线重连后服务器会推送 room:update；若没有则回大厅
  useEffect(() => {
    getSocket();
    const timer = setTimeout(() => {
      if (!room) navigate('/lobby');
    }, 3000);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!room) return <div className="center-page">正在进入房间…</div>;
  if (room.phase !== 'lobby' || game) return (
    <>
      <Game />
      <InteractLayer />
    </>
  );

  const isHost = room.hostId === user.id;
  const full = room.players.length === room.capacity;

  async function leave() {
    await emit('room:leave');
    clearRoomState();
    navigate('/lobby');
  }

  async function start() {
    const res = await emit('game:start');
    if (res.error) alert(res.error);
  }

  async function kick(userId) {
    await emit('room:kick', { userId });
  }

  async function addBot() {
    const res = await emit('room:addBot');
    if (res.error) alert(res.error);
  }

  async function updateSettings(patch) {
    await emit('room:updateSettings', patch);
  }

  return (
    <div className="page room">
      <section className="card">
        <div className="room-head">
          <h2>{room.name}</h2>
          <div className="room-code big">{room.code}</div>
          <p className="muted">把房间码告诉朋友即可加入</p>
        </div>

        <h3>玩家（{room.players.length}/{room.capacity}）</h3>
        <ul className="player-list">
          {room.players.map((p) => (
            <li key={p.id} data-seat={p.id} style={{ position: 'relative' }}>
              <Avatar avatar={p.avatar} size={30} />
              <span>{p.username}{p.id === user.id && '（我）'}</span>
              {p.id === room.hostId && <span className="badge">房主</span>}
              {isHost && p.id !== user.id && (
                <button className="link danger" onClick={() => kick(p.id)}>移出</button>
              )}
              {p.id !== user.id && (
                <button
                  className="link"
                  title="互动"
                  style={{ textDecoration: 'none', marginLeft: 'auto' }}
                  onClick={() => setMenuFor(menuFor === p.id ? null : p.id)}
                >
                  🍅
                </button>
              )}
              {menuFor === p.id && (
                <div style={{ position: 'absolute', right: 0, top: '100%', zIndex: 30 }}>
                  <InteractMenu targetId={p.id} onClose={() => setMenuFor(null)} />
                </div>
              )}
            </li>
          ))}
        </ul>

        {isHost ? (
          <div className="host-controls">
            <div className="row">
              <label>游玩人数</label>
              <select
                value={room.capacity}
                onChange={(e) => updateSettings({ capacity: Number(e.target.value) })}
              >
                {[5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>{n} 人</option>
                ))}
              </select>
            </div>
            <div className="role-toggles">
              {[['percival', '派西维尔'], ['morgana', '莫甘娜'], ['mordred', '莫德雷德'], ['oberon', '奥伯伦']].map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={room.options[key]}
                    disabled={key === 'morgana' && !room.options.percival}
                    onChange={(e) => updateSettings({ options: { ...room.options, [key]: e.target.checked } })}
                  />
                  {' '}{label}
                </label>
              ))}
            </div>
            <button className="primary" disabled={!full} onClick={start}>
              {full ? '开始游戏' : `等待玩家加入（还差 ${room.capacity - room.players.length} 人）`}
            </button>
            {!full && (
              <button onClick={addBot}>+ 添加机器人陪玩</button>
            )}
          </div>
        ) : (
          <p className="muted">等待房主开始游戏…（人数 {room.players.length}/{room.capacity}）</p>
        )}

        <button className="link" onClick={leave}>离开房间</button>
      </section>

      <aside className="card log-panel">
        <h3>房间动态</h3>
        <LogList />
      </aside>
      <InteractLayer />
    </div>
  );
}
