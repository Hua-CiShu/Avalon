import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { emit, getSocket } from '../socket.js';
import { useApp } from '../App.jsx';
import FantasyArt from '../components/FantasyArt.jsx';

export default function Lobby() {
  const [rooms, setRooms] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [capacity, setCapacity] = useState(5);
  const [options, setOptions] = useState({ percival: true, morgana: true, mordred: false, oberon: false });
  const [error, setError] = useState('');
  const { room, user } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    const s = getSocket();
    emit('room:list').then(({ rooms }) => setRooms(rooms || []));
    const onChanged = (list) => setRooms(list);
    s.on('rooms:changed', onChanged);
    return () => s.off('rooms:changed', onChanged);
  }, []);

  // 已在房间中（含断线重连）则直接进入
  useEffect(() => {
    if (room?.code) navigate(`/room/${room.code}`);
  }, [room?.code, navigate]);

  async function createRoom() {
    setError('');
    const res = await emit('room:create', { capacity, options });
    if (res.error) return setError(res.error);
    navigate(`/room/${res.room.code}`);
  }

  async function joinByCode(e) {
    e.preventDefault();
    setError('');
    const res = await emit('room:join', { code: joinCode.trim() });
    if (res.error) return setError(res.error);
    navigate(`/room/${res.room.code}`);
  }

  async function joinRoom(code) {
    setError('');
    const res = await emit('room:join', { code });
    if (res.error) return setError(res.error);
    navigate(`/room/${code}`);
  }

  return (
    <>
      <div className="hero">
        <FantasyArt variant="banner" />
        <div className="hero-title">
          <h2>阿瓦隆</h2>
          <p>迷雾笼罩卡美洛，忠诚与背叛只在一念之间</p>
        </div>
      </div>
      <div className="page lobby">
        <section className="card">
          <h2>创建房间</h2>
          <div className="row">
            <label>游玩人数</label>
            <select value={capacity} onChange={(e) => setCapacity(Number(e.target.value))}>
              {[5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>{n} 人</option>
              ))}
            </select>
          </div>
          <div className="role-toggles">
            <label><input type="checkbox" checked={options.percival} onChange={(e) => setOptions({ ...options, percival: e.target.checked })} /> 派西维尔</label>
            <label><input type="checkbox" checked={options.morgana} disabled={!options.percival} onChange={(e) => setOptions({ ...options, morgana: e.target.checked })} /> 莫甘娜</label>
            <label><input type="checkbox" checked={options.mordred} onChange={(e) => setOptions({ ...options, mordred: e.target.checked })} /> 莫德雷德</label>
            <label><input type="checkbox" checked={options.oberon} onChange={(e) => setOptions({ ...options, oberon: e.target.checked })} /> 奥伯伦</label>
          </div>
          <button className="primary" onClick={createRoom}>创建房间</button>
          <p className="muted small">
            只有一个人？创建房间后可以用「+ 添加机器人陪玩」凑满人数开局。
            不熟悉规则？先看看 <a href="/rules" onClick={(e) => { e.preventDefault(); navigate('/rules'); }}>游戏规则</a>。
          </p>
        </section>

        <section className="card">
          <h2>加入房间</h2>
          <form className="row" onSubmit={joinByCode}>
            <input
              placeholder="输入 4 位房间码"
              value={joinCode}
              maxLength={4}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            />
            <button className="primary" disabled={joinCode.trim().length !== 4}>加入</button>
          </form>
          {error && <div className="error">{error}</div>}
          <h3 className="muted">公开房间</h3>
          <ul className="room-list">
            {rooms.length === 0 && <li className="muted">暂无房间，创建一个吧</li>}
            {rooms.map((r) => (
              <li key={r.code}>
                <span className="room-code">{r.code}</span>
                <span>{r.name}</span>
                <span className="muted">{r.playerCount}/{r.capacity} 人{r.phase !== 'lobby' && ' · 游戏中'}</span>
                <button onClick={() => joinRoom(r.code)} disabled={r.phase !== 'lobby' || r.playerCount >= r.capacity}>加入</button>
              </li>
            ))}
          </ul>
          <p className="muted small">把房间码告诉朋友，或邀请 {user?.username} 之外的小伙伴一起开局</p>
        </section>
      </div>
    </>
  );
}
