import { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';

function seatCenter(seatId) {
  const el = document.querySelector(`[data-seat="${CSS.escape(seatId)}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

const ICONS = { tomato: '🍅', bomb: '💣' };
const SPLATS = { tomato: '💥', bomb: '🔥' };

function FlyingItem({ item }) {
  const [phase, setPhase] = useState('start');
  const [pos, setPos] = useState(null);

  useEffect(() => {
    const from = seatCenter(item.fromId) || { x: window.innerWidth / 2, y: window.innerHeight - 80 };
    const to = seatCenter(item.targetId) || { x: window.innerWidth / 2, y: 80 };
    setPos({ from, to });
    const t1 = requestAnimationFrame(() => requestAnimationFrame(() => setPhase('fly')));
    const t2 = setTimeout(() => setPhase('land'), 750);
    return () => { cancelAnimationFrame(t1); clearTimeout(t2); };
  }, [item]);

  if (!pos) return null;
  const { from, to } = pos;
  if (phase === 'land') {
    return (
      <span className="splat" style={{ left: to.x - 23, top: to.y - 30 }}>
        {SPLATS[item.kind]}
      </span>
    );
  }
  const dx = to.x - from.x;
  const dy = to.y - from.y - 40; // 抛物线顶点抬高
  return (
    <span
      className={`thrown-item ${phase === 'fly' ? '' : ''}`}
      style={{
        left: from.x - 17,
        top: from.y - 17,
        transform: phase === 'fly' ? `translate(${dx}px, ${dy}px) rotate(${dx > 0 ? 300 : -300}deg)` : 'none',
        transitionTimingFunction: 'cubic-bezier(0.25, 0.6, 0.6, 1)',
      }}
    >
      {ICONS[item.kind]}
    </span>
  );
}

function TauntBubble({ item }) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    // 气泡从发言者自己的座位冒出
    const c = seatCenter(item.fromId);
    setPos(c ? { x: c.x, y: c.y } : { x: window.innerWidth / 2, y: 100 });
  }, [item]);
  if (!pos) return null;
  return (
    <span className="taunt-bubble" style={{ left: pos.x - 20, top: pos.y - 78 }}>
      <span className="taunt-to">@{item.targetName}</span> {item.text}
    </span>
  );
}

// 全屏互动表现层：番茄/炸弹飞行 + 嘲讽气泡，不影响任何布局
export default function InteractLayer() {
  const { interactions } = useApp();
  return (
    <div className="interact-layer">
      {interactions.map((item) =>
        item.kind === 'taunt'
          ? <TauntBubble key={item.key} item={item} />
          : <FlyingItem key={item.key} item={item} />
      )}
    </div>
  );
}
