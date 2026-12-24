// 从 @iconify-json/game-icons 提取角色图标到 public/icons/game-icons/
// 用法：node scripts/extract-icons.mjs（需先 npm install）
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkgPath = require.resolve('@iconify-json/game-icons/icons.json');
const data = JSON.parse(readFileSync(pkgPath, 'utf8'));

// 角色 -> game-icons 图标名（均为 Lorc/Delapouite 同风格剪影）
const PICKS = {
  merlin: 'wizard-face',
  percival: 'checked-shield',
  servant: 'holy-grail',
  assassin: 'plain-dagger',
  morgana: 'domino-mask',
  mordred: 'crown',
  oberon: 'eyeball',
  minion: 'hooded-figure',
};

mkdirSync(new URL('../public/icons/game-icons/', import.meta.url), { recursive: true });

for (const [role, iconName] of Object.entries(PICKS)) {
  const icon = data.icons[iconName];
  if (!icon) {
    console.error(`缺少图标: ${iconName}`);
    process.exitCode = 1;
    continue;
  }
  const w = icon.width || data.width || 512;
  const h = icon.height || data.height || 512;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`;
  writeFileSync(new URL(`../public/icons/game-icons/${role}.svg`, import.meta.url), svg);
  console.log(`OK ${role} <- ${iconName}`);
}
