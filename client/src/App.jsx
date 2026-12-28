import { useEffect, useState, createContext, useContext, useCallback } from 'react';
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { api, getToken, setToken } from './api.js';
import { getSocket, resetSocket } from './socket.js';
import Avatar from './components/Avatar.jsx';
import MediaPanel from './components/MediaPanel.jsx';
import Auth from './pages/Auth.jsx';
import Lobby from './pages/Lobby.jsx';
import Room from './pages/Room.jsx';
import Profile from './pages/Profile.jsx';
import Rules from './pages/Rules.jsx';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const THEMES = [
  ['neutral', '中立', '⚖️'],
  ['good', '正义', '🛡️'],
  ['evil', '邪恶', '🗡️'],
];

export default function App() {
  const [user, setUser] = useState(null);
  const [room, setRoom] = useState(null); // 公共房间状态
  const [game, setGame] = useState(null); // 个人视角游戏状态
  const [logs, setLogs] = useState([]);
  const [interactions, setInteractions] = useState([]); // 进行中的互动物件
  const [theme, setTheme] = useState(() =>
    new URLSearchParams(window.location.search).get('theme')
    || localStorage.getItem('avalon_theme')
    || 'neutral'
  );
  const [loading, setLoading] = useState(!!getToken());
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('avalon_theme', theme);
  }, [theme]);

  const clearRoomState = useCallback(() => {
    setRoom(null);
    setGame(null);
    setLogs([]);
  }, []);

  const bindSocket = useCallback(() => {
    const s = getSocket();
    s.off('room:update').on('room:update', (r) => setRoom(r));
    s.off('game:state').on('game:state', (g) => setGame(g));
    s.off('game:log').on('game:log', (entry) =>
      setLogs((prev) => [...prev.slice(-99), entry])
    );
    s.off('game:interact').on('game:interact', (item) => {
      const key = `${item.at}-${Math.random()}`;
      setInteractions((prev) => [...prev, { ...item, key }]);
      setTimeout(() => setInteractions((prev) => prev.filter((x) => x.key !== key)), 3200);
    });
    s.off('room:left').on('room:left', clearRoomState);
    s.off('room:kicked').on('room:kicked', () => {
      clearRoomState();
      alert('你已被移出房间');
    });
    return s;
  }, [clearRoomState]);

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
    clearRoomState();
    navigate('/');
  }

  if (loading) return <div className="center-page">加载中…</div>;

  return (
    <AppContext.Provider value={{
      user, setUser, room, setRoom, game, setGame, logs, setLogs,
      interactions, bindSocket, clearRoomState, logout,
    }}>
      <div className="app">
        <header className="topbar">
          <div className="nav">
            <h1 className="logo" onClick={() => navigate('/')}>阿瓦隆</h1>
            <NavLink to="/lobby">大厅</NavLink>
            <NavLink to="/rules">规则</NavLink>
            <span className="theme-switch" title="切换主题">
              {THEMES.map(([key, label, icon]) => (
                <button
                  key={key}
                  className={theme === key ? 'on' : ''}
                  title={`${label}主题`}
                  onClick={() => setTheme(key)}
                >
                  {icon}
                </button>
              ))}
            </span>
          </div>
          {user && (
            <div className="user-chip">
              <NavLink to="/profile">
                <Avatar avatar={user.avatar} size={26} />
                <span className="chip-name">{user.username}</span>
                <span className="muted">战绩 {user.gamesWon ?? 0}/{user.gamesPlayed ?? 0}</span>
              </NavLink>
              <button className="link" onClick={logout}>退出登录</button>
            </div>
          )}
        </header>
        <main>
          <Routes>
            <Route path="/" element={user ? <Navigate to="/lobby" /> : <Auth />} />
            <Route path="/lobby" element={user ? <Lobby /> : <Navigate to="/" />} />
            <Route path="/room/:code" element={user ? <Room /> : <Navigate to="/" />} />
            <Route path="/profile" element={user ? <Profile /> : <Navigate to="/" />} />
            <Route path="/rules" element={<Rules />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        {user && room && <MediaPanel />}
      </div>
    </AppContext.Provider>
  );
}
