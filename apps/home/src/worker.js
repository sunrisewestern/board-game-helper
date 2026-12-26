import page from '../dist/page.html';
export default {
  async fetch(request) {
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
