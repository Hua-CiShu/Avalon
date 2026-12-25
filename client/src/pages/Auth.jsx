import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../api.js';
import { resetSocket } from '../socket.js';
import { useApp } from '../App.jsx';
import FantasyArt from '../components/FantasyArt.jsx';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser, bindSocket } = useApp();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { token, user } = await api(`/${mode}`, {
        method: 'POST',
        body: { username: username.trim(), password },
      });
      setToken(token);
      resetSocket(); // 用新 token 重建连接
      setUser(user);
      bindSocket();
      navigate('/lobby');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center-page">
      <div className="hero auth" style={{ width: 320 }}>
        <FantasyArt variant="banner" />
        <div className="hero-title">
          <h2 style={{ fontSize: 30 }}>阿瓦隆</h2>
          <p>进入卡美洛</p>
        </div>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>{mode === 'login' ? '登录' : '注册'}</h2>
        <input
          placeholder="用户名（2-16 位）"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
        />
        <input
          type="password"
          placeholder="密码（至少 6 位）"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <div className="error">{error}</div>}
        <button className="primary" disabled={busy}>
          {busy ? '请稍候…' : mode === 'login' ? '登录' : '创建账户'}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
        >
          {mode === 'login' ? '没有账户？注册一个' : '已有账户？去登录'}
        </button>
      </form>
    </div>
  );
}
