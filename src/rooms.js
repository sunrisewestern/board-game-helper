// 说书夜和德州夜共用：开房、连接房间、返回页面。
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // 不用容易看错的 I、L、O
const random = (n, chars) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => chars[x % chars.length]).join('');
export const token = () => random(24, LETTERS + LETTERS.toLowerCase() + '23456789');

export const html = (page) =>
  new Response(page, {
    headers: {
      'content-type': 'text/html;charset=utf-8',
      'cache-control': 'no-cache',
      'x-frame-options': 'DENY',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex',
    },
  });

/**
 * path 是去掉项目名之后的部分：
 *   POST api/new   开一个新房间，返回房间号和主持人的钥匙
 *   ws/ABCD        连接房间
 *   其他           都返回页面，由页面自己看网址
 */
export async function rooms(req, url, path, namespace, page) {
  if (path[0] === 'api') {
    if (path[1] !== 'new' || req.method !== 'POST') return new Response('not found', { status: 404 });
    for (let i = 0; i < 8; i++) {
      const code = random(4, LETTERS);
      const key = token();
      if (await namespace.getByName(code).create(code, key)) return Response.json({ code, key });
    }
    return new Response('busy', { status: 503 });
  }
  if (path[0] === 'ws') {
    const origin = req.headers.get('Origin');
    const ok =
      /^[A-Z]{4}$/.test(path[1] || '') &&
      req.headers.get('Upgrade') === 'websocket' &&
      origin &&
      new URL(origin).host === url.host;
    return ok ? namespace.getByName(path[1]).fetch(req) : new Response('bad request', { status: 400 });
  }
  return html(page);
}
