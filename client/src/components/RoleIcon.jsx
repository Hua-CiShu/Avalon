// 手绘统一画风角色图标：64×64 圆形令牌底 + 奶油色描边线条符号
// 正义阵营深蓝底，邪恶阵营暗红底
// set: 'hand' 手绘线条风 | 'glyph' 开源剪影风（game-icons.net, CC-BY 3.0）
const SIDES = {
  merlin: 'good', percival: 'good', servant: 'good',
  assassin: 'evil', morgana: 'evil', mordred: 'evil', oberon: 'evil', minion: 'evil',
  griffin: 'crest', stag: 'crest', dragon: 'crest', rose: 'crest',
  bot: 'bot',
};

export const ROLE_NAMES = {
  merlin: '梅林', percival: '派西维尔', servant: '忠臣',
  assassin: '刺客', morgana: '莫甘娜', mordred: '莫德雷德',
  oberon: '奥伯伦', minion: '爪牙',
};

export const AVATAR_NAMES = {
  ...ROLE_NAMES,
  griffin: '狮鹫纹章', stag: '雄鹿纹章', dragon: '巨龙纹章', rose: '玫瑰纹章',
  bot: '机器人',
};

const S = { stroke: '#f2dfa8', strokeWidth: 3.4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

function Symbol({ role }) {
  switch (role) {
    case 'merlin': // 巫师帽 + 星
      return (
        <g {...S}>
          <path d="M18 42 Q32 14 46 42 Z" />
          <path d="M14 42 Q32 48 50 42" />
          <path d="M32 20 l2.2 4.6 4.6 2.2 -4.6 2.2 -2.2 4.6 -2.2 -4.6 -4.6 -2.2 4.6 -2.2 Z" fill="#f2dfa8" stroke="none" transform="translate(14 -6)" />
        </g>
      );
    case 'percival': // 盾 + 剑
      return (
        <g {...S}>
          <path d="M32 12 L48 18 V32 Q48 44 32 52 Q16 44 16 32 V18 Z" />
          <path d="M32 20 V42" />
          <path d="M26 26 H38" />
        </g>
      );
    case 'servant': // 圣杯
      return (
        <g {...S}>
          <path d="M20 16 H44 V26 Q44 36 32 36 Q20 36 20 26 Z" />
          <path d="M32 36 V46" />
          <path d="M24 50 H40" />
        </g>
      );
    case 'assassin': // 匕首
      return (
        <g {...S}>
          <path d="M22 46 L40 20 Q44 14 46 14 Q46 14 44 22 L30 48 Z" />
          <path d="M20 40 L26 50" />
          <path d="M17 51 L21 47" />
        </g>
      );
    case 'morgana': // 舞会面具
      return (
        <g {...S}>
          <path d="M12 26 Q20 18 32 24 Q44 18 52 26 Q50 38 40 36 Q34 35 32 30 Q30 35 24 36 Q14 38 12 26 Z" />
          <circle cx="23" cy="28" r="2.4" fill="#f2dfa8" stroke="none" />
          <circle cx="41" cy="28" r="2.4" fill="#f2dfa8" stroke="none" />
          <path d="M32 36 V46" />
        </g>
      );
    case 'mordred': // 裂痕王冠
      return (
        <g {...S}>
          <path d="M16 42 L20 22 L28 32 L34 20 L40 32 L48 22 L48 42 Z" />
          <path d="M30 30 L34 36 L30 42" stroke="#ff9d9d" />
        </g>
      );
    case 'oberon': // 独眼
      return (
        <g {...S}>
          <path d="M12 32 Q32 14 52 32 Q32 50 12 32 Z" />
          <circle cx="32" cy="32" r="7" />
          <circle cx="32" cy="32" r="2.4" fill="#f2dfa8" stroke="none" />
        </g>
      );
    case 'minion': // 兜帽
      return (
        <g {...S}>
          <path d="M18 48 V36 Q18 18 32 16 Q46 18 46 36 V48" />
          <path d="M24 48 V38 Q24 26 32 25 Q40 26 40 38 V48" />
          <circle cx="28.5" cy="36" r="1.6" fill="#f2dfa8" stroke="none" />
          <circle cx="35.5" cy="36" r="1.6" fill="#f2dfa8" stroke="none" />
        </g>
      );
    case 'griffin': // 狮鹫：钩喙 + 展翼
      return (
        <g {...S}>
          <path d="M14 40 Q26 18 44 20 Q50 21 50 27 Q50 32 44 33" />
          <path d="M50 27 L54 30 L49 31" />
          <circle cx="42" cy="25" r="1.8" fill="#f2dfa8" stroke="none" />
          <path d="M14 40 Q20 44 28 42 L22 50" />
          <path d="M30 42 L34 50" />
          <path d="M38 40 L44 48" />
        </g>
      );
    case 'stag': // 雄鹿：大鹿角
      return (
        <g {...S}>
          <path d="M32 52 V34" />
          <path d="M32 34 Q28 26 22 22 M22 22 L18 16 M22 22 L26 15" />
          <path d="M32 34 Q36 26 42 22 M42 22 L46 16 M42 22 L38 15" />
          <path d="M26 44 Q32 40 38 44" />
          <circle cx="28" cy="47" r="1.6" fill="#f2dfa8" stroke="none" />
          <circle cx="36" cy="47" r="1.6" fill="#f2dfa8" stroke="none" />
        </g>
      );
    case 'dragon': // 巨龙：盘踞 + 吐息
      return (
        <g {...S}>
          <path d="M16 46 Q14 32 26 30 Q40 28 42 38 Q43 46 34 46" />
          <path d="M26 30 Q28 20 38 18 L44 14 L42 20 L48 18" />
          <path d="M38 18 L46 22" />
          <circle cx="33" cy="22" r="1.8" fill="#f2dfa8" stroke="none" />
          <path d="M46 22 Q52 24 54 20 M46 22 Q53 26 55 26" stroke="#ffb46a" />
        </g>
      );
    case 'rose': // 玫瑰
      return (
        <g {...S}>
          <circle cx="32" cy="28" r="9" />
          <path d="M32 21 Q38 24 35 30 Q30 33 28 27 Q29 23 32 25" />
          <path d="M32 37 V50" />
          <path d="M32 44 Q26 42 24 38 M32 46 Q38 44 40 40" />
        </g>
      );
    case 'bot': // 机器人面孔
      return (
        <g {...S}>
          <rect x="18" y="20" width="28" height="24" rx="6" />
          <path d="M32 20 V13" />
          <circle cx="32" cy="11" r="2.4" />
          <circle cx="26" cy="31" r="2.2" fill="#f2dfa8" stroke="none" />
          <circle cx="38" cy="31" r="2.2" fill="#f2dfa8" stroke="none" />
          <path d="M26 39 H38" />
          <path d="M18 28 H13 M51 28 H46" />
        </g>
      );
    default:
      return (
        <text x="32" y="42" textAnchor="middle" fontSize="30" fill="#f2dfa8" fontFamily="serif">?</text>
      );
  }
}

export default function RoleIcon({ role, size = 48, dim = false, set = 'hand' }) {
  const side = SIDES[role] || 'unknown';
  const bg = side === 'good' ? '#23406e' : side === 'evil' ? '#5a1f2b' : side === 'crest' ? '#1f4433' : side === 'bot' ? '#33415c' : '#3a3f4a';
  const ring = side === 'good' ? '#7fb2ff' : side === 'evil' ? '#ff8f8f' : side === 'crest' ? '#e8c56a' : side === 'bot' ? '#9fb2c8' : '#8a8f9a';
  const label = AVATAR_NAMES[role] || '未知';
  const style = { opacity: dim ? 0.45 : 1 };
  if (set === 'glyph') {
    return (
      <span className="glyph-token" style={{ ...style, width: size, height: size, background: bg, borderColor: ring }} aria-label={label}>
        {role
          ? <img src={`/icons/game-icons/${role}.svg`} width={size * 0.62} height={size * 0.62} alt={label} />
          : <span className="glyph-q">?</span>}
      </span>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={style} aria-label={label}>
      <circle cx="32" cy="32" r="30" fill={bg} stroke={ring} strokeWidth="3" />
      <Symbol role={role} />
    </svg>
  );
}
