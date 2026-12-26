# board-game-helper

线下桌游聚会的小帮手：实体牌照常玩，记分、筹码和密钥交给手机和大屏。
打开网页就能用，不用登录；界面支持中英文切换，三个游戏共用同一个语言设置。

Phone and big-screen helpers for real-life board game nights. No login; Chinese and English.

| 项目 | 网址 | 做什么 |
|---|---|---|
| `apps/home` | [play.cxxtms.com](https://play.cxxtms.com) | 入口页 |
| `apps/story` 说书夜 / Story Night | [/story](https://play.cxxtms.com/story) | Dixit 记分：扫码进房，手机投票，大屏记分，3–12 人 |
| `apps/codewords` 暗号桌 / Codeword Table | [/codewords](https://play.cxxtms.com/codewords) | Codenames 辅助：大屏发词卡，扫码分队，队长用手机看密钥 |
| `apps/holdem` 德州夜 / Hold'em Night | [/holdem](https://play.cxxtms.com/holdem) | 德州扑克筹码：手机点筹码下注，自动算底池和边池，2–10 人 |

这些是非官方的辅助工具，与各游戏的出版方无关，也不包含原版牌面。

## 目录

```
apps/<项目>/
  src/index.html     页面骨架
  src/style.css      样式
  src/app.js         浏览器里跑的代码
  src/worker.js      服务端（Cloudflare Worker）
  wrangler.jsonc     部署配置
apps/holdem/src/engine.js    德州的下注和分池规则，不依赖网页，可以单独测试
scripts/build.mjs            把上面三个页面文件压成一个 dist/page.html
test/                        规则引擎的测试
```

说书夜和德州夜的每个房间是一个 Durable Object，用 WebSocket 同步，24 小时没人动就自动删除。
暗号桌没有服务端数据，对局保存在大屏那台设备的浏览器里。

## 本地运行

需要 Node.js 22 或更新版本。

```bash
npm install
npm test
npm run dev:holdem      # 也可以换成 dev:story、dev:codewords、dev:home
```

终端会显示本地地址，后面加上对应的路径打开，例如 `http://localhost:8787/holdem`。

## 部署

```bash
npx wrangler login      # 第一次需要，登录 cxxtms.com 所在的 Cloudflare 账号
npm run deploy          # 全部部署；只部署一个用 npm run deploy:holdem 等
```

- Cloudflare 上的项目名沿用旧名（`shuoshuye`、`anhaozhuo`、`dezhou`、`play-home`）。改 `wrangler.jsonc` 里的 `name` 等于新建项目，正在开的房间会丢。
- 旧的拼音网址 `/shuoshu`、`/anhao`、`/dezhou` 会自动跳到新网址，已经发出去的二维码还能用。

## 关于源码

`apps/story`、`apps/codewords` 的代码，是从线上的压缩版还原并重新排版的，所以变量名很短。功能与线上一致。
