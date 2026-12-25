// 队长标记（SVG 皇冠，避免使用 emoji 作为结构性图标）
export default function Crown({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="#d97706"
      aria-label="队长"
      role="img"
      style={{ verticalAlign: '-2px', marginLeft: 4 }}
    >
      <path d="M3 18h18v2H3zM2.5 8l4 3.5L12 5l5.5 6.5 4-3.5-1.6 9H4.1z" />
    </svg>
  );
}
