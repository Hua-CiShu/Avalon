import { useApp } from '../App.jsx';
import Avatar from './Avatar.jsx';

// 结构化游戏记录：玩家操作带头像高亮，系统旁白弱化，结果用徽记样式
export default function LogList() {
  const { logs } = useApp();
  return (
    <ul>
      {logs.map((l, i) => (
        <li key={i}>
          <span className={`log-entry ${l.kind || 'system'}`}>
            {l.avatar && (
              <span className="log-avatar"><Avatar avatar={l.avatar} size={18} /></span>
            )}
            <span>
              {l.username && <span className="log-name">{l.username} </span>}
              {l.kind === 'action' && l.username
                ? l.text.replace(l.username, '').trim()
                : l.text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
