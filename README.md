# 阿瓦隆 Online

线上多人阿瓦隆（抵抗组织：阿瓦隆）桌游，支持独立账户、多人实时在线、5–10 人开局、可选扩展角色。

## 功能

- **独立账户**：注册 / 登录，密码 bcrypt 加密存储，JWT 会话，自动记录战绩
- **多人实时在线**：基于 Socket.IO，断线自动重连并回到牌局
- **房间系统**：创建 / 加入（4 位房间码或公开列表），房主可设置人数与扩展角色、踢人
- **完整规则**：
  - 5–10 人（正义/邪恶人数按官方配置）
  - 基础角色：梅林、刺客；可选：派西维尔 + 莫甘娜、莫德雷德、奥伯伦
  - 五轮任务人数、7 人以上第 4 轮需 2 张破坏票
  - 组队投票半数通过、连续 5 次否决坏人直接获胜
  - 三次任务成功后刺客刺杀梅林翻盘
- **两套统一画风角色图标**（游戏内可切换）：
  - `hand` 手绘 SVG 线条令牌风（本仓库原创）
  - `glyph` 开源剪影风（来自 game-icons.net，CC-BY 3.0）

## 本地运行

```bash
npm run install:all   # 安装前后端依赖
npm run dev:server    # 终端 1：后端 http://localhost:3000
npm run dev:client    # 终端 2：前端 http://localhost:5173（代理到后端）
```

打开 http://localhost:5173 ，注册两个账户（开两个浏览器 / 无痕窗口），即可开局。

## 生产模式

```bash
npm run build         # 构建前端到 client/dist
npm start             # 后端直接托管前端，访问 http://localhost:3000
```

## 部署（零/低成本）

数据库是单个 SQLite 文件（`DATA_DIR` 指定，默认 `server/data`），无需购买数据库服务。

### Docker（推荐）

```bash
docker build -t avalon .
docker run -d -p 3000:3000 -v avalon-data:/data \
  -e JWT_SECRET=换成随机长字符串 avalon
```

任意支持 Docker 的平台都能跑：免费档（Render / Fly.io / Railway 试用额度）或约 ¥30/月的入门云服务器。

### 环境变量

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `PORT` | 服务端口 | `3000` |
| `DATA_DIR` | SQLite 数据目录 | `server/data` |
| `JWT_SECRET` | 会话签名密钥，生产环境必改 | 开发用默认值 |

## 技术栈

- 前端：React 18 + Vite + React Router + socket.io-client
- 后端：Node.js + Express + Socket.IO
- 数据库：SQLite（Node 内置 `node:sqlite`，零原生依赖）

## 图标授权说明

`client/public/icons/game-icons/` 下图标来自 [game-icons.net](https://game-icons.net)（作者 Lorc / Delapouite 等），遵循 [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)。
