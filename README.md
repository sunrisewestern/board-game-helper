# board-game-helper

线下桌游聚会的小帮手：实体牌照常玩，记分、筹码和密钥交给手机和大屏。
打开网页就能用，不用登录；界面支持中英文切换。

Phone and big-screen helpers for real-life board game nights. No login; Chinese and English.

**在线使用 / Live:** https://play.cxxtms.com

| 游戏 | 网址 | 做什么 |
|---|---|---|
| 说书夜 / Story Night | [/story](https://play.cxxtms.com/story) | Dixit 记分：扫码进房，手机投票，大屏记分，3–12 人 |
| 暗号桌 / Codeword Table | [/codewords](https://play.cxxtms.com/codewords) | Codenames 辅助：大屏发词卡，扫码分队，队长用手机看密钥 |
| 德州夜 / Hold'em Night | [/holdem](https://play.cxxtms.com/holdem) | 德州扑克筹码：手机点筹码下注，自动算底池和边池，2–10 人 |

这些是非官方的辅助工具，与各游戏的出版方无关，也不包含原版牌面。

## 目录

```
src/worker.js        总入口：按网址分给各个项目，旧网址跳转
src/rooms.js         开房和连接房间，说书夜和德州夜共用
apps/home            入口页
apps/story           说书夜，room.js 是房间的服务端
apps/codewords       暗号桌，只有网页，对局保存在大屏那台设备的浏览器里
apps/holdem          德州夜，table.js 是牌桌的服务端，engine.js 是下注和分池规则
scripts/build.mjs    把每个项目的 index.html、style.css、app.js 压成一个页面
test/                德州规则的测试
```

整个网站是一个 [Cloudflare Worker](https://developers.cloudflare.com/workers/)。
每个房间、每张牌桌是一个 Durable Object，用 WebSocket 同步，24 小时没人动就自动删除。

## 本地运行

需要 Node.js 22 或更新版本。

```bash
npm install
npm test
npm run dev        # 打开终端里显示的地址，默认 http://localhost:8787
```

## 部署

推送到 `main` 后，Cloudflare 会先跑 `npm test`，通过了才自动上线。

要部署到自己的账号：把 `wrangler.jsonc` 里的域名换成你的，然后运行

```bash
npx wrangler login
npm run deploy
```

## 关于源码

`apps/story` 和 `apps/codewords` 的部分代码是从压缩版还原并重新排版的，所以变量名很短。

## 许可证

[MIT](LICENSE)
