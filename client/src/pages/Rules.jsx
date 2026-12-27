import RoleIcon, { ROLE_NAMES } from '../components/RoleIcon.jsx';
import Portrait from '../components/Portrait.jsx';
import FantasyArt from '../components/FantasyArt.jsx';

// 与服务端 game.js 相同的规则数据
const SIDE_COUNT = {
  5: { good: 3, evil: 2 }, 6: { good: 4, evil: 2 }, 7: { good: 4, evil: 3 },
  8: { good: 5, evil: 3 }, 9: { good: 6, evil: 3 }, 10: { good: 6, evil: 4 },
};
const QUEST_SIZE = {
  5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
};

const CODEX = [
  ['merlin', 'good', '知道除莫德雷德外所有坏人的身份。任务成功后若被刺客认出并刺杀，正义阵营直接判负——藏好自己。'],
  ['percival', 'good', '能看到梅林与莫甘娜两人，但分不清谁是谁。你的使命是替梅林挡刀、误导刺客。'],
  ['servant', 'good', '没有特殊能力。用发言和投票找出坏人，让三次任务成功。'],
  ['assassin', 'evil', '坏人的一员。三次任务成功后，由你刺杀梅林——刺中则邪恶阵营翻盘获胜。'],
  ['morgana', 'evil', '在派西维尔眼中与梅林无法区分。可以冒充梅林诱导派西维尔。'],
  ['mordred', 'evil', '梅林看不到你。你是隐藏最深的坏人。'],
  ['oberon', 'evil', '你不认识其他坏人，其他坏人也不认识你（梅林依然能看到你）。'],
  ['minion', 'evil', '普通坏人。混进任务队伍并破坏任务。'],
];

export default function Rules() {
  return (
    <div className="page" style={{ gridTemplateColumns: '1fr' }}>
      <div className="hero" style={{ marginBottom: 8 }}>
        <FantasyArt variant="banner" />
        <div className="hero-title">
          <h2 style={{ fontSize: 34 }}>游戏规则</h2>
          <p>新手骑士必读手册</p>
        </div>
      </div>

      <section className="card">
        <h3>游戏目标</h3>
        <p>
          玩家分为<strong style={{ color: 'var(--color-good)' }}>正义阵营</strong>与
          <strong style={{ color: 'var(--color-evil)' }}>邪恶阵营</strong>。每轮由队长挑选队员执行任务：
          好人只能投「成功」，坏人可以暗投「失败」。<strong>三次任务成功</strong>则进入刺杀阶段，
          刺客若能认出梅林则邪恶翻盘；<strong>三次任务失败</strong>则邪恶直接获胜。
          此外，连续 <strong>5 次组队被否决</strong>也判邪恶获胜。
        </p>
        <p className="muted">7 人及以上的对局中，第 4 轮任务需要 2 张「失败」才会导致任务失败。</p>
      </section>

      <section className="card">
        <h3>人数配置</h3>
        <table className="rules-table">
          <thead>
            <tr>
              <th>人数</th>
              <th>正义 / 邪恶</th>
              <th>第1轮</th><th>第2轮</th><th>第3轮</th><th>第4轮</th><th>第5轮</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(SIDE_COUNT).map((n) => (
              <tr key={n}>
                <td>{n} 人</td>
                <td>{SIDE_COUNT[n].good} / {SIDE_COUNT[n].evil}</td>
                {QUEST_SIZE[n].map((s, i) => (
                  <td key={i}>{s}{Number(n) >= 7 && i === 3 ? '※' : ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">※ 该轮需要 2 张失败票才算任务失败。</p>
      </section>

      <section className="card">
        <h3>角色图鉴</h3>
        <p className="muted small">
          标配为梅林 + 派西维尔 + 莫甘娜；莫德雷德与奥伯伦为可选扩展（建房时勾选）。
          刺客永远在场，邪恶人数不足时以爪牙补齐，正义人数不足时以忠臣补齐。
        </p>
        <div className="role-codex">
          {CODEX.map(([role, side, desc]) => (
            <div className="codex-card" key={role}>
              <Portrait role={role} width={64} />
              <div>
                <h4>
                  {ROLE_NAMES[role]}
                  <span className={`side-tag ${side}`}>{side === 'good' ? '正义' : '邪恶'}</span>
                </h4>
                <p>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
