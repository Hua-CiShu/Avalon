// 角色半身立绘：与手绘令牌同一奶油描边体系，细节更丰富
// 统一构图：拱形背景 + 斗篷肩部 + 头部 + 标志性道具
const SIDES = {
  merlin: 'good', percival: 'good', servant: 'good',
  assassin: 'evil', morgana: 'evil', mordred: 'evil', oberon: 'evil', minion: 'evil',
};

const S = { stroke: '#f2dfa8', strokeWidth: 2.4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
const SKIN = '#e8d3ac';

function Bust({ role }) {
  switch (role) {
    case 'merlin': // 尖顶宽檐帽 + 长胡须
      return (
        <g>
          {/* 肩与斗篷 */}
          <path {...S} d="M16 120 Q20 86 50 82 Q80 86 84 120" />
          <path {...S} d="M32 120 Q34 96 50 90 Q66 96 68 120" opacity="0.6" />
          {/* 脸 */}
          <ellipse cx="50" cy="52" rx="14" ry="16" fill={SKIN} opacity="0.92" />
          {/* 宽檐帽 */}
          <path {...S} d="M26 44 Q50 52 74 44" />
          <path {...S} d="M34 42 Q40 16 50 12 Q60 16 66 42" />
          <path d="M50 20 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill="#f2dfa8" />
          {/* 眉眼 */}
          <path {...S} d="M40 50 Q43 48 46 50 M54 50 Q57 48 60 50" />
          {/* 长胡须 */}
          <path {...S} d="M38 58 Q36 74 44 84 M62 58 Q64 74 56 84 M44 62 Q50 66 56 62 M50 64 Q48 78 50 88" />
        </g>
      );
    case 'percival': // 骑士盔 + 护颈甲
      return (
        <g>
          <path {...S} d="M14 120 Q20 84 50 80 Q80 84 86 120" />
          <path {...S} d="M22 100 L34 94 M78 100 L66 94" opacity="0.6" />
          {/* 头盔 */}
          <path {...S} d="M32 54 Q30 26 50 22 Q70 26 68 54 L64 66 Q50 72 36 66 Z" />
          {/* 面甲缝 */}
          <path {...S} d="M36 48 H64 M38 56 H62" />
          {/* 盔顶羽饰 */}
          <path {...S} d="M50 22 Q54 10 62 8 M50 22 Q46 12 40 10" stroke="#9cc3f0" />
          {/* 颈甲 */}
          <path {...S} d="M36 70 Q50 78 64 70 M40 74 Q50 80 60 74" />
        </g>
      );
    case 'servant': // 束发带 + 圣杯
      return (
        <g>
          <path {...S} d="M16 120 Q20 86 50 82 Q80 86 84 120" />
          <ellipse cx="50" cy="52" rx="14" ry="16" fill={SKIN} opacity="0.92" />
          {/* 束发带与短发 */}
          <path {...S} d="M36 44 Q38 30 50 28 Q62 30 64 44" />
          <path {...S} d="M36 44 Q50 50 64 44" strokeWidth="3" />
          <path {...S} d="M42 52 Q44.5 50.5 47 52 M53 52 Q55.5 50.5 58 52" />
          <path {...S} d="M45 60 Q50 63 55 60" />
          {/* 圣杯 */}
          <path {...S} d="M42 96 H58 V102 Q58 110 50 110 Q42 110 42 102 Z" />
          <path {...S} d="M50 110 V116 M44 118 H56" />
        </g>
      );
    case 'assassin': // 罩帽阴影 + 匕首
      return (
        <g>
          <path {...S} d="M14 120 Q18 84 50 80 Q82 84 86 120" />
          {/* 罩帽 */}
          <path {...S} d="M30 78 Q26 36 50 26 Q74 36 70 78" />
          <path {...S} d="M34 74 Q32 44 50 36 Q68 44 66 74" opacity="0.7" />
          {/* 阴影中的双眼 */}
          <circle cx="43" cy="54" r="2.2" fill="#f2dfa8" />
          <circle cx="57" cy="54" r="2.2" fill="#f2dfa8" />
          <path {...S} d="M40 48 Q43 46.5 46 48 M54 48 Q57 46.5 60 48" opacity="0.7" />
          {/* 匕首 */}
          <path {...S} d="M66 118 L82 88 Q86 82 87 82 Q87 82 84 90 L74 120" />
          <path {...S} d="M63 106 L73 112" />
        </g>
      );
    case 'morgana': // 舞会面具 + 高冠发髻
      return (
        <g>
          {/* 高领 */}
          <path {...S} d="M18 120 Q22 88 40 82 M82 120 Q78 88 60 82" />
          <path {...S} d="M40 82 Q50 92 60 82" />
          <ellipse cx="50" cy="52" rx="14" ry="16" fill={SKIN} opacity="0.92" />
          {/* 盘发 */}
          <path {...S} d="M34 50 Q30 26 50 24 Q70 26 66 50" />
          <path {...S} d="M34 50 Q30 58 34 66 M66 50 Q70 58 66 66" />
          <circle {...S} cx="50" cy="24" r="5" />
          {/* 面具 */}
          <path {...S} d="M34 48 Q42 42 50 47 Q58 42 66 48 Q64 57 56 56 Q52 55.4 50 52 Q48 55.4 44 56 Q36 57 34 48 Z" />
          <circle cx="43" cy="50" r="1.6" fill="#f2dfa8" />
          <circle cx="57" cy="50" r="1.6" fill="#f2dfa8" />
          {/* 额饰 */}
          <path {...S} d="M50 24 V32 M46 30 L50 34 L54 30" stroke="#ff9d9d" />
          <path {...S} d="M45 64 Q50 67 55 64" />
        </g>
      );
    case 'mordred': // 裂痕棘冠 + 肩甲
      return (
        <g>
          <path {...S} d="M12 120 Q18 82 50 78 Q82 82 88 120" />
          {/* 肩甲 */}
          <path {...S} d="M14 104 L34 92 M86 104 L66 92" />
          <path {...S} d="M18 112 L36 102 M82 112 L64 102" opacity="0.6" />
          <ellipse cx="50" cy="54" rx="14" ry="16" fill={SKIN} opacity="0.88" />
          {/* 棘冠 */}
          <path {...S} d="M32 44 L34 28 L42 38 L48 24 L54 36 L62 26 L66 44" />
          <path {...S} d="M32 44 Q50 50 68 44" />
          {/* 裂痕 */}
          <path {...S} d="M47 28 L51 36 L47 42" stroke="#ff6a6a" />
          {/* 冷峻眉眼 */}
          <path {...S} d="M39 52 L46 54 M61 52 L54 54" />
          <circle cx="43" cy="57" r="1.6" fill="#f2dfa8" />
          <circle cx="57" cy="57" r="1.6" fill="#f2dfa8" />
          <path {...S} d="M44 66 H56" />
        </g>
      );
    case 'oberon': // 迷雾罩帽 + 独眼
      return (
        <g>
          <path {...S} d="M14 120 Q18 84 50 80 Q82 84 86 120" opacity="0.8" />
          {/* 飘渺轮廓 */}
          <path {...S} d="M28 80 Q24 34 50 24 Q76 34 72 80" strokeDasharray="5 4" />
          <path {...S} d="M34 76 Q32 42 50 34 Q68 42 66 76" />
          {/* 独眼 */}
          <path {...S} d="M38 54 Q50 44 62 54 Q50 64 38 54 Z" />
          <circle cx="50" cy="54" r="4.5" {...S} />
          <circle cx="50" cy="54" r="1.8" fill="#f2dfa8" />
          {/* 雾气 */}
          <path {...S} d="M20 100 Q32 94 40 100 M60 100 Q68 94 80 100" opacity="0.5" />
          <path {...S} d="M24 110 Q36 104 46 110 M54 110 Q64 104 76 110" opacity="0.35" />
        </g>
      );
    case 'minion': // 低罩帽爪牙
      return (
        <g>
          <path {...S} d="M16 120 Q20 86 50 82 Q80 86 84 120" />
          <path {...S} d="M32 80 Q28 40 50 30 Q72 40 68 80" />
          <path {...S} d="M38 76 Q36 50 50 44 Q64 50 62 76" opacity="0.7" />
          <circle cx="44" cy="58" r="1.8" fill="#f2dfa8" />
          <circle cx="56" cy="58" r="1.8" fill="#f2dfa8" />
          <path {...S} d="M44 68 Q50 66 56 68" />
          {/* 短斧 */}
          <path {...S} d="M24 120 L30 94" />
          <path {...S} d="M30 94 Q38 92 40 98 Q36 104 28 102" />
        </g>
      );
    default:
      return null;
  }
}

export default function Portrait({ role, width = 110, dim = false }) {
  const side = SIDES[role] || 'unknown';
  const bg0 = side === 'good' ? '#1b2f55' : side === 'evil' ? '#471d28' : '#2a2f3a';
  const bg1 = side === 'good' ? '#0e1a33' : side === 'evil' ? '#240e15' : '#181c26';
  const gid = `pg-${role}`;
  return (
    <svg
      width={width} height={width * 1.2} viewBox="0 0 100 120"
      style={{ opacity: dim ? 0.45 : 1 }}
      aria-label={role}
    >
      <defs>
        <radialGradient id={gid} cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor={bg0} />
          <stop offset="100%" stopColor={bg1} />
        </radialGradient>
      </defs>
      {/* 拱形底框 */}
      <path d={`M4 118 V44 Q4 6 50 6 Q96 6 96 44 V118 Z`} fill={`url(#${gid})`} stroke="#c9a86a" strokeWidth="2" />
      <path d={`M9 113 V45 Q9 11 50 11 Q91 11 91 45 V113 Z`} fill="none" stroke="#c9a86a" strokeWidth="0.8" opacity="0.5" />
      <Bust role={role} />
    </svg>
  );
}
