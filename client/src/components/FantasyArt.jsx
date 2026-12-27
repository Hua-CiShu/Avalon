// 自绘西幻场景：分层 SVG —— 月亮、星空、远山、城堡剪影、雾气、旗帜
// variant: 'banner' 大厅全景横幅 | 'scene' 登录页竖版 | 'table' 游戏桌面背景
export default function FantasyArt({ variant = 'banner', className = '' }) {
  if (variant === 'table') {
    // 低调的桌面背景：角落烛火 + 远山雾线
    return (
      <svg className={`fantasy-art table ${className}`} viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="candle" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--art-window, #f7b733)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--art-window, #f7b733)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity="0.16" stroke="#c9a86a" strokeWidth="2" fill="none">
          <path d="M0 90 Q200 60 400 88 T800 80" />
          <path d="M0 130 Q240 100 480 126 T800 118" />
        </g>
        <circle cx="80" cy="380" r="90" fill="url(#candle)" />
        <circle cx="720" cy="60" r="70" fill="url(#candle)" opacity="0.6" />
      </svg>
    );
  }

  const isBanner = variant === 'banner';
  const w = isBanner ? 1200 : 600;
  const h = isBanner ? 360 : 800;

  return (
    <svg
      className={`fantasy-art ${variant} ${className}`}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--art-sky-0, #0b1226)" />
          <stop offset="55%" stopColor="var(--art-sky-1, #1a2748)" />
          <stop offset="100%" stopColor="var(--art-sky-2, #3a3f6b)" />
        </linearGradient>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--art-moon, #f5e6b8)" stopOpacity="0.9" />
          <stop offset="40%" stopColor="var(--art-moon, #f5e6b8)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--art-moon, #f5e6b8)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--art-mist, #aab4d8)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--art-mist, #aab4d8)" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <rect width={w} height={h} fill="url(#sky)" />

      {/* 星空 */}
      <g fill="#e8ddbb">
        {[
          [80, 50, 2.2], [180, 90, 1.4], [300, 40, 1.8], [430, 80, 1.2],
          [560, 30, 2], [700, 70, 1.4], [820, 45, 1.8], [950, 85, 1.3],
          [1080, 40, 2], [1150, 100, 1.4], [250, 130, 1.1], [640, 120, 1.2],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={(x / 1200) * w} cy={(y / 360) * h} r={r} opacity={0.5 + (i % 3) * 0.2} />
        ))}
      </g>

      {/* 月亮 */}
      <circle cx={w * 0.78} cy={h * 0.22} r={h * 0.16} fill="url(#moonGlow)" />
      <circle cx={w * 0.78} cy={h * 0.22} r={h * 0.075} fill="var(--art-moon, #f2e3b3)" />
      <circle cx={w * 0.755} cy={h * 0.2} r={h * 0.014} fill="#d9c78f" opacity="0.7" />
      <circle cx={w * 0.8} cy={h * 0.25} r={h * 0.009} fill="#d9c78f" opacity="0.6" />

      {/* 远山 */}
      <path
        d={`M0 ${h * 0.62} L${w * 0.12} ${h * 0.44} L${w * 0.24} ${h * 0.6} L${w * 0.36} ${h * 0.4} L${w * 0.5} ${h * 0.62} L${w * 0.62} ${h * 0.48} L${w * 0.74} ${h * 0.64} L${w * 0.88} ${h * 0.5} L${w} ${h * 0.62} V${h} H0 Z`}
        fill="var(--art-mountain-0, #141d38)"
      />
      <path
        d={`M0 ${h * 0.74} L${w * 0.18} ${h * 0.58} L${w * 0.34} ${h * 0.72} L${w * 0.52} ${h * 0.56} L${w * 0.7} ${h * 0.74} L${w * 0.86} ${h * 0.62} L${w} ${h * 0.72} V${h} H0 Z`}
        fill="var(--art-mountain-1, #0e1527)"
      />

      {/* 城堡剪影 */}
      <g fill="var(--art-silhouette, #080d1c)" transform={`translate(${w * 0.3} ${h * 0.34}) scale(${h / 360})`}>
        <rect x="60" y="80" width="120" height="150" />
        <rect x="40" y="40" width="36" height="190" />
        <rect x="164" y="40" width="36" height="190" />
        <rect x="102" y="10" width="36" height="220" />
        {/* 雉堞 */}
        {[40, 52, 64].map((x) => <rect key={x} x={x} y="30" width="8" height="12" />)}
        {[164, 176, 188].map((x) => <rect key={x} x={x} y="30" width="8" height="12" />)}
        {[102, 114, 126].map((x) => <rect key={x} x={x} y="0" width="8" height="12" />)}
        {/* 尖顶与旗帜 */}
        <path d="M58 40 L76 40 L67 14 Z" />
        <path d="M182 40 L200 40 L191 14 Z" />
        <path d="M120 10 L138 10 L129 -22 Z" />
        <path d="M129 -22 L129 -34 L150 -29 L129 -24 Z" fill="var(--art-flag, #a8323e)" />
        {/* 窗火 */}
        <rect x="112" y="60" width="8" height="14" fill="var(--art-window, #f7b733)" opacity="0.9" />
        <rect x="52" y="90" width="7" height="12" fill="var(--art-window, #f7b733)" opacity="0.8" />
        <rect x="176" y="90" width="7" height="12" fill="var(--art-window, #f7b733)" opacity="0.8" />
        <rect x="90" y="150" width="10" height="18" fill="var(--art-window, #f7b733)" opacity="0.75" />
        <rect x="140" y="150" width="10" height="18" fill="var(--art-window, #f7b733)" opacity="0.75" />
        {/* 城门 */}
        <path d="M108 230 V196 Q120 184 132 196 V230 Z" fill="var(--art-window, #f7b733)" opacity="0.55" />
      </g>

      {/* 湖面/地面雾 */}
      <rect x="0" y={h * 0.78} width={w} height={h * 0.22} fill="url(#mist)" />
      <rect x="0" y={h * 0.86} width={w} height={h * 0.14} fill="var(--art-mountain-1, #0a0f20)" opacity="0.85" />

      {/* 中立主题：流星 */}
      <g className="art-extra art-neutral" stroke="#e8ddbb" strokeLinecap="round">
        <line x1={w * 0.16} y1={h * 0.12} x2={w * 0.24} y2={h * 0.2} strokeWidth="2.4" opacity="0.9" />
        <line x1={w * 0.13} y1={h * 0.1} x2={w * 0.16} y2={h * 0.12} strokeWidth="1.2" opacity="0.5" />
        <circle cx={w * 0.245} cy={h * 0.205} r="2.6" fill="#e8ddbb" stroke="none" />
      </g>

      {/* 正义主题：太阳光芒 + 飞鸟 */}
      <g className="art-extra art-good">
        <g stroke="#ffd976" strokeWidth="3" strokeLinecap="round" opacity="0.85">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const cx = w * 0.78, cy = h * 0.22;
            const r0 = h * 0.1, r1 = h * 0.14;
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={cx + Math.cos(rad) * r0} y1={cy + Math.sin(rad) * r0}
                x2={cx + Math.cos(rad) * r1} y2={cy + Math.sin(rad) * r1}
              />
            );
          })}
        </g>
        <g stroke="#33415c" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d={`M${w * 0.16} ${h * 0.28} q8 -8 16 0 q8 -8 16 0`} />
          <path d={`M${w * 0.22} ${h * 0.2} q6 -6 12 0 q6 -6 12 0`} />
          <path d={`M${w * 0.58} ${h * 0.16} q7 -7 14 0 q7 -7 14 0`} />
        </g>
      </g>

      {/* 邪恶主题：血月蝙蝠 + 地缝红光 */}
      <g className="art-extra art-evil">
        <g fill="#080206">
          {[[0.68, 0.14, 1], [0.86, 0.3, 0.8], [0.6, 0.3, 0.65]].map(([fx, fy, s], i) => (
            <path
              key={i}
              transform={`translate(${w * fx} ${h * fy}) scale(${s * h / 360})`}
              d="M0 0 Q6 -8 12 -1 Q15 -5 18 -4 Q21 -5 24 -1 Q30 -8 36 0 Q30 4 24 2 L18 6 L12 2 Q6 4 0 0 Z"
            />
          ))}
        </g>
        <path
          d={`M${w * 0.42} ${h * 0.95} l${w * 0.02} ${-h * 0.03} l${w * 0.015} ${h * 0.02} l${w * 0.02} ${-h * 0.04} l${w * 0.02} ${h * 0.05}`}
          stroke="#ff5a3c" strokeWidth="3" fill="none" opacity="0.8" strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
