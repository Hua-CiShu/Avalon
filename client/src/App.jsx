import { useEffect, useState, createContext, useContext, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { api, getToken, setToken } from './api.js';
import { getSocket, resetSocket } from './socket.js';
import Auth from './pages/Auth.jsx';
import Lobby from './pages/Lobby.jsx';
import Room from './pages/Room.jsx';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export default function App() {
  const [user, setUser] = useState(null);
  const [room, setRoom] = useState(null); // 公共房间状态
  const [game, setGame] = useState(null); // 个人视角游戏状态
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(!!getToken());
  const navigate = useNavigate();

  const bindSocket = useCallback(() => {
    const s = getSocket();
    s.off('room:update').on('room:update', (r) => setRoom(r));
    s.off('game:state').on('game:state', (g) => setGame(g));
    s.off('game:log').on('game:log', (entry) =>
      setLogs((prev) => [...prev.slice(-99), entry])
    );
    s.off('room:kicked').on('room:kicked', () => {
      setRoom(null);
      setGame(null);
      alert('你已被移出房间');
    });
    return s;
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api('/me')
      .then(({ user }) => {
        setUser(user);
        const s = bindSocket();
        // 重连后服务器会自动推送 room:update / game:state
        if (!s.connected) s.connect();
      })
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, [bindSocket]);

  function logout() {
    resetSocket();
    setToken(null);
    setUser(null);
    setRoom(null);
    setGame(null);
    setLogs([]);
    navigate('/');
  }

  if (loading) return <div className="center-page">加载中…</div>;

  return (
    <AppContext.Provider value={{ user, setUser, room, setRoom, game, setGame, logs, setLogs, bindSocket, logout }}>
      <div className="app">
        <header className="topbar">
          <h1 className="logo" onClick={() => navigate('/')}>阿瓦隆</h1>
          {user && (
            <div className="user-chip">
              <span>{user.username}</span>
              <span className="muted">战绩 {user.gamesWon ?? 0}/{user.gamesPlayed ?? 0}</span>
              <button className="link" onClick={logout}>退出</button>
            </div>
          )}
        </header>
        <main>
          <Routes>
            <Route path="/" element={user ? <Navigate to="/lobby" /> : <Auth />} />
            <Route path="/lobby" element={user ? <Lobby /> : <Navigate to="/" />} />
            <Route path="/room/:code" element={user ? <Room /> : <Navigate to="/" />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </AppContext.Provider>
  );
}
