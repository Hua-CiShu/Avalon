import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import Avatar from '../components/Avatar.jsx';
import RoleIcon, { ROLE_NAMES } from '../components/RoleIcon.jsx';

const AVATARS = [
  'merlin', 'percival', 'servant', 'assassin',
  'morgana', 'mordred', 'oberon', 'minion',
  'griffin', 'stag', 'dragon', 'rose',
];

function pct(wins, games) {
  return games ? Math.round((wins / games) * 100) : 0;
}

function fmtTime(ts) {
  return new Date(ts).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Profile() {
  const { user, setUser } = useApp();
  const [overview, setOverview] = useState(null);
  const [games, setGames] = useState([]);
  const [rivals, setRivals] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/profile/overview').then(setOverview).catch((e) => setError(e.message));
    api('/profile/games').then(({ games }) => setGames(games)).catch(() => {});
    api('/profile/rivals').then(({ rivals }) => setRivals(rivals)).catch(() => {});
  }, []);

  async function chooseAvatar(avatar) {
    setError('');
    try {
      const { user: next } = await api('/me/avatar', { method: 'POST', body: { avatar } });
      setUser(next);
      setPickerOpen(false);
    } catch (e) {
      setError(e.message);
    }
  }

  const t = overview?.totals || {};
  const gamesPlayed = t.games || 0;
  const wins = t.wins || 0;

  return (
    <div className="page" style={{ gridTemplateColumns: '1fr' }}>
      <section className="card">
        <div className="profile-head">
          <button
            className="link"
            style={{ textDecoration: 'none', lineHeight: 0 }}
            title="点击更换头像"
            onClick={() => setPickerOpen(!pickerOpen)}
          >
            <Avatar avatar={user.avatar} size={64} />
          </button>
          <div className="who">
            <h2>{user.username}</h2>
            <p className="muted" style={{ margin: 0 }}>点击头像可更换形象</p>
          </div>
        </div>
        {pickerOpen && (
          <div className="avatar-picker">
            {AVATARS.map((a) => (
              <button
                key={a}
                className={a === user.avatar ? 'selected' : ''}
                onClick={() => chooseAvatar(a)}
              >
                <RoleIcon role={a} size={44} set="hand" />
              </button>
            ))}
          </div>
        )}
        {error && <div className="error">{error}</div>}

        <div className="stat-grid">
          <div className="stat-box"><div className="num">{gamesPlayed}</div><div className="label">总场次</div></div>
          <div className="stat-box"><div className="num">{wins}</div><div className="label">总胜场</div></div>
          <div className="stat-box"><div className="num">{pct(wins, gamesPlayed)}%</div><div className="label">总胜率</div></div>
          <div className="stat-box">
            <div className="num">{pct(t.good_wins || 0, t.good_games || 0)}%</div>
            <div className="label">正义胜率（{t.good_games || 0} 场）</div>
            <div className="bar good" style={{ marginTop: 6 }}><i style={{ width: `${pct(t.good_wins || 0, t.good_games || 0)}%` }} /></div>
          </div>
          <div className="stat-box">
            <div className="num">{pct(t.evil_wins || 0, t.evil_games || 0)}%</div>
            <div className="label">邪恶胜率（{t.evil_games || 0} 场）</div>
            <div className="bar evil" style={{ marginTop: 6 }}><i style={{ width: `${pct(t.evil_wins || 0, t.evil_games || 0)}%` }} /></div>
          </div>
        </div>

        {overview?.recent?.length > 0 && (
          <p className="muted small">
            近 {overview.recent.length} 场：
            {overview.recent.map((r) => (r.won ? '胜' : '负')).join(' · ')}
          </p>
        )}
      </section>

      <section className="card">
        <h3>角色胜率</h3>
        {overview?.byRole?.length ? (
          overview.byRole.map((r) => (
            <div className="role-stat" key={r.role}>
              <RoleIcon role={r.role} size={34} set="hand" />
              <span style={{ width: 70 }}>{ROLE_NAMES[r.role]}</span>
              <span className="muted small" style={{ width: 70 }}>{r.wins}胜/{r.games}场</span>
              <div className="bar"><i style={{ width: `${pct(r.wins, r.games)}%` }} /></div>
              <span className="wr">{pct(r.wins, r.games)}%</span>
            </div>
          ))
        ) : (
          <p className="muted">还没有对局记录，去打一局吧</p>
        )}
      </section>

      <section className="card">
        <h3>交手玩家</h3>
        {rivals.length ? (
          rivals.map((r) => (
            <div className="rival-row" key={r.userId}>
              <span className="who">{r.username}</span>
              <div className="cols">
                <span>同阵营 {r.same_wins}胜/{r.same_games}场（{pct(r.same_wins, r.same_games)}%）</span>
                <span>对立阵营 {r.opp_wins}胜/{r.opp_games}场（{pct(r.opp_wins, r.opp_games)}%）</span>
              </div>
              <span className="wr">{r.total_games} 场</span>
            </div>
          ))
        ) : (
          <p className="muted">还没有和其他真实玩家交过手</p>
        )}
      </section>

      <section className="card">
        <h3>历史对局</h3>
        {games.length === 0 && <p className="muted">暂无记录</p>}
        {games.map((g) => (
          <details className="game-record" key={g.id}>
            <summary>
              <span className="muted small">{fmtTime(g.endedAt)}</span>
              <RoleIcon role={g.myRole} size={26} set="hand" />
              <span>{ROLE_NAMES[g.myRole]}</span>
              <span className="muted small">{g.playerCount} 人局</span>
              <span className="mini-quests">
                {g.questResults.map((q, i) => <i key={i} className={q ? 'ok' : 'bad'} />)}
              </span>
              <span className={g.myWon ? 'won' : 'lost'}>{g.myWon ? '胜利' : '失败'}</span>
            </summary>
            <div className="detail">
              <p>{g.endReason}</p>
              <p className="muted">任务结果：{g.questResults.map((q, i) => `第${i + 1}轮${q ? '成功' : '失败'}`).join('，')}</p>
              <p className="muted">
                全员角色：
                {g.players.map((p) => `${p.username}（${ROLE_NAMES[p.role]}${p.won ? '·胜' : ''}）`).join('、')}
              </p>
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
