import home from '../dist/home.html';
import story from '../dist/story.html';
import codewords from '../dist/codewords.html';
import holdem from '../dist/holdem.html';
import { html, rooms } from './rooms.js';

export { Room } from '../apps/story/room.js';
export { Table } from '../apps/holdem/table.js';

// 改名前的拼音网址，继续跳转，旧二维码和收藏还能用
const OLD = { shuoshu: 'story', anhao: 'codewords', dezhou: 'holdem' };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const [app, ...path] = url.pathname.slice(1).split('/');
    const go = (to) => Response.redirect(url.origin + to, 302);

    if (Object.hasOwn(OLD, app)) return go('/' + [OLD[app], ...path].join('/').replace(/\/$/, '') + url.search);
    // 说书夜最早的链接没有项目名：/r/ABCD、/h/ABCD
    if (/^\/[hr]\/[A-Za-z]{4}\/?$/.test(url.pathname)) return go('/story' + url.pathname);

    if (url.pathname === '/') return html(home);
    if (app === 'story') return rooms(req, url, path, env.ROOM, story);
    if (app === 'holdem') return rooms(req, url, path, env.TABLE, holdem);
    if (app === 'codewords') return path.length ? go('/codewords') : html(codewords);
    return go('/');
  },
};
