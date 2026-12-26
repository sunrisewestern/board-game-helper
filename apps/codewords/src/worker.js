import page from '../dist/page.html';
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (['/anhao', '/anhao/', '/codewords/'].includes(url.pathname))
      return Response.redirect(url.origin + '/codewords' + url.search, 302);
    if (url.pathname !== '/codewords') return new Response('not found', { status: 404 });
    return new Response(page, {
      headers: {
        'content-type': 'text/html;charset=utf-8',
        'cache-control': 'no-cache',
        'x-frame-options': 'DENY',
        'referrer-policy': 'no-referrer',
        'x-robots-tag': 'noindex',
      },
    });
  },
};
