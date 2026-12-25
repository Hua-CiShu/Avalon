import { emit } from '../socket.js';
import { TAUNTS } from '../taunts.js';

// 座位上的互动菜单：丢番茄 / 丢炸弹 / 嘲讽
export default function InteractMenu({ targetId, onClose }) {
  async function send(kind, text) {
    onClose();
    const res = await emit('room:interact', { kind, targetId, text });
    if (res?.error) alert(res.error);
  }

  return (
    <div className="interact-menu" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => send('tomato')}>🍅 丢番茄</button>
      <button onClick={() => send('bomb')}>💣 丢炸弹</button>
      <div className="taunts">
        {TAUNTS.map((t) => (
          <button key={t} onClick={() => send('taunt', t)}>📣 {t}</button>
        ))}
      </div>
    </div>
  );
}
