import RoleIcon, { AVATAR_NAMES } from './RoleIcon.jsx';

// 全站统一玩家头像：金属相框 + 手绘令牌
export default function Avatar({ avatar = 'servant', size = 40, dim = false, className = '' }) {
  return (
    <span
      className={`avatar-frame ${className}`}
      style={{ width: size + 8, height: size + 8 }}
      title={AVATAR_NAMES[avatar] || avatar}
    >
      <RoleIcon role={avatar} size={size} dim={dim} set="hand" />
    </span>
  );
}
