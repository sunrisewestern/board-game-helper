import { DurableObject } from 'cloudflare:workers';
import * as E from './engine.js';
import page from '../dist/page.html';
const UP = 'ABCDEFGHJKMNPQRSTUVWXYZ',
  BASE = '/holdem',
  OLD = '/dezhou';
const rnd = (n, s) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => s[x % s.length]).join('');
const tok = () => rnd(24, UP + UP.toLowerCase() + '23456789');

export default {
  async fetch(req, env) {
    const u = new URL(req.url),
      p = u.pathname.slice(BASE.length).split('/');
    if (!/^\/(holdem|dezhou)(\/|$)/.test(u.pathname)) return Response.redirect(u.origin + '/', 302);
    // 旧的拼音网址：页面跳到新地址；已经打开的旧页面仍能用 api 和 ws
    if (u.pathname.startsWith(OLD) && p[1] !== 'api' && p[1] !== 'ws')
      return Response.redirect(u.origin + BASE + u.pathname.slice(OLD.length) + u.search, 302);
    if (p[1] === 'api') {
      if (p[2] !== 'new' || req.method !== 'POST') return new Response('not found', { status: 404 });
      for (let i = 0; i < 8; i++) {
        const code = rnd(4, UP),
          key = tok();
        if (await env.TABLE.getByName(code).create(code, key)) return Response.json({ code, key });
      }
      return new Response('busy', { status: 503 });
    }
    if (p[1] === 'ws') {
      const o = req.headers.get('Origin');
      return /^[A-Z]{4}$/.test(p[2] || '') &&
        req.headers.get('Upgrade') === 'websocket' &&
        o &&
        new URL(o).host === u.host
        ? env.TABLE.getByName(p[2]).fetch(req)
        : new Response('bad request', { status: 400 });
    }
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

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.g = (await ctx.storage.get('g')) || null;
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async create(code, key) {
    if (this.g) return false;
    this.g = {
      code,
      key,
      stack: 1000,
      bb: 10,
      up: 0,
      lvAt: 0,
      btn: null,
      nx: null,
      no: 0,
      h: null,
      players: [],
      log: [],
      u: [],
      k: 0,
      seq: 0,
    };
    await this.save();
    return true;
  }
  async save() {
    await this.ctx.storage.put('g', this.g);
    await this.ctx.storage.setAlarm(Date.now() + 864e5);
  }
  async alarm() {
    this.g = null;
    await this.ctx.storage.deleteAll();
    for (const w of this.ctx.getWebSockets())
      try {
        w.send('{"t":"gone"}');
        w.close(1000, 'expired');
      } catch {}
  }
  async fetch() {
    if (this.ctx.getWebSockets().length > 50) return new Response('full', { status: 429 });
    const [c, s] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(s);
    s.serializeAttachment({});
    return new Response(null, { status: 101, webSocket: c });
  }
  online() {
    const r = new Set();
    for (const w of this.ctx.getWebSockets()) {
      const m = w.deserializeAttachment() || {},
        t = this.ctx.getWebSocketAutoResponseTimestamp(w);
      if (m.pid && w.readyState === 1 && Date.now() - Math.max(m.ts || 0, t ? t.getTime() : 0) < 45e3)
        r.add(m.pid);
    }
    return r;
  }
  release(p) {
    p.token = tok();
    for (const w of this.ctx.getWebSockets()) {
      const m = w.deserializeAttachment() || {};
      if (m.pid === p.id) {
        m.pid = undefined;
        w.serializeAttachment(m);
        try {
          w.send('{"t":"moved"}');
        } catch {}
      }
    }
  }
  boss() {
    return (this.g.players.find((p) => p.on && !p.np) || {}).id;
  }
  view(m, on) {
    const g = this.g,
      h = g.h,
      l = g.u.at(-1),
      bb = E.nextBB(g.bb);
    return {
      t: 'state',
      code: g.code,
      me: m.pid || null,
      host: !!m.host,
      ctl: !!m.host || (!!m.pid && m.pid === this.boss()),
      ph: !h ? 'lobby' : h.res ? 'done' : h.sd ? 'show' : 'bet',
      no: g.no,
      stack: g.stack,
      bb: g.bb,
      up: g.up,
      nb: bb,
      left: g.up && g.lvAt ? Math.max(0, g.lvAt + g.up * 6e4 - Date.now()) : null,
      k: g.k,
      nx: E.dealer(g),
      can: E.ready(g).length > 1,
      players: g.players.map((p) => ({
        id: p.id,
        n: p.n,
        st: p.st,
        buy: p.buy,
        on: p.on,
        sit: !!p.sit,
        np: !!p.np,
        live: on.has(p.id),
      })),
      h: h && {
        no: h.no,
        btn: h.btn,
        o: h.o,
        f: h.f,
        b: h.b,
        in: h.in,
        s: h.s,
        cur: h.cur,
        last: h.last,
        res: h.res,
        new: !Object.keys(h.seen).length,
        pots: E.pots(h, !h.sd),
        tot: h.o.reduce((s, i) => s + h.in[i], 0),
        opt: E.opts(g),
      },
      un: l && { by: l.by, a: l.a, n: l.n },
      log: g.log.slice(-8),
    };
  }
  cast() {
    const on = this.online();
    for (const w of this.ctx.getWebSockets()) {
      const m = w.deserializeAttachment() || {};
      if (m.in && w.readyState === 1)
        try {
          w.send(JSON.stringify(this.view(m, on)));
        } catch {}
    }
  }
  async webSocketClose(w, c) {
    try {
      w.close(c === 1005 || c === 1006 ? 1000 : c);
    } catch {}
    if (this.g) this.cast();
  }
  async webSocketError() {
    if (this.g) this.cast();
  }
  async webSocketMessage(w, raw) {
    if (typeof raw !== 'string' || raw.length > 1500) return;
    let q;
    try {
      q = JSON.parse(raw);
    } catch {
      return;
    }
    const g = this.g,
      say = (x) => w.send(JSON.stringify(x));
    if (!q || typeof q !== 'object') return;
    if (!g) return say({ t: 'gone' });
    const m = w.deserializeAttachment() || {};
    if (q.t === 'hello') {
      const p = q.token && g.players.find((p) => p.token === q.token);
      m.in = true;
      m.ts = Date.now();
      m.host = !!q.key && q.key === g.key;
      m.pid = p ? p.id : undefined;
      w.serializeAttachment(m);
      return this.cast();
    }
    if (q.t === 'join') {
      const r = this.seat(String(q.name || ''), m.pid);
      if (r.err) return say({ t: 'err', ...r });
      m.pid = r.id;
      m.in = true;
      m.ts = Date.now();
      w.serializeAttachment(m);
      say({ t: 'token', token: r.token });
      await this.save();
      return this.cast();
    }
    const r = this.does(q, m);
    if (r && r.err) return say({ t: 'err', ...r });
    if (r) {
      await this.save();
      this.cast();
    } else say(this.view(m, this.online()));
  }
  // pid === null 表示桌主替没有手机的人占座
  seat(raw, pid) {
    const g = this.g,
      n = raw.replace(/\s+/g, ' ').trim().slice(0, 12),
      on = this.online();
    if (!n) return { err: 'name' };
    let p = g.players.find((p) => p.id === pid);
    const o = !p && (g.players.find((x) => x.on && x.n === n) || g.players.find((x) => x.n === n));
    if (o) {
      if (o.on && (pid === null || on.has(o.id))) return { err: pid === null ? 'taken' : 'online', n };
      if (pid !== null) this.release(o);
      p = o;
    }
    if (g.players.some((x) => x.on && x !== p && x.n === n)) return { err: 'taken' };
    if ((!p || !p.on) && g.players.filter((x) => x.on).length >= 10) return { err: 'full' };
    if (!p) {
      if (g.players.length >= 40) return { err: 'many' };
      p = { id: 'p' + ++g.seq, token: tok(), n, on: true, st: g.stack, buy: g.stack };
      g.players.push(p);
    }
    p.n = n;
    p.on = true;
    p.sit = false;
    p.np = pid === null;
    return p;
  }
  does(q, m) {
    const g = this.g,
      h = g.h,
      me = m.pid,
      ctl = !!m.host || (!!me && me === this.boss()),
      p = g.players.find((x) => x.id === q.id);
    const own = p && (p.id === me || ctl),
      fresh = q.k === g.k;
    switch (q.t) {
      case 'start':
        if (!fresh || (h && !h.res) || E.ready(g).length < 2 || !(ctl || (h && me && me === E.dealer(g))))
          return;
        E.snap(g, me || 'host', 'start');
        return E.start(g, Date.now());
      case 'act': {
        if (!fresh || !own || !h || !h.todo || h.todo[0] !== p.id) return;
        E.snap(g, me || 'host', q.a, 0);
        if (!E.act(g, p.id, q.a, q.n)) {
          g.u.pop();
          g.k--;
          return;
        }
        const s = g.u.at(-1),
          l = h.last[p.id];
        s.who = p.id;
        if (l) {
          s.a = l.a;
          s.n = l.n || 0;
        }
        return true;
      }
      case 'award':
        if (!fresh || !h || !(ctl || h.o.includes(me))) return;
        E.snap(g, me || 'host', 'award');
        if (!E.award(g, q.w)) {
          g.u.pop();
          g.k--;
          return;
        }
        return true;
      case 'undo': {
        const l = g.u.at(-1);
        return fresh && l && (ctl || l.by === me) && E.undo(g);
      }
      case 'rebuy':
        if (!own || E.busy(g, p.id)) return;
        E.snap(g, me || 'host', 'rebuy', g.stack);
        p.st += g.stack;
        p.buy += g.stack;
        return true;
      case 'chips':
        if (!ctl || !p || E.busy(g, p.id) || !Number.isInteger(q.n) || q.n < 0 || q.n > 1e8) return;
        E.snap(g, me || 'host', 'chips', q.n);
        p.st = q.n;
        return true;
      case 'sit':
        if (!own) return;
        p.sit = !!q.v;
        return true;
      case 'leave':
        if (!own || !p.on) return;
        if (E.busy(g, p.id) && !h.sd && p.st) {
          E.snap(g, me || 'host', 'leave');
          E.quit(g, p.id);
        }
        p.on = false;
        if (p.id !== me) this.release(p);
        if (!g.no) {
          this.release(p);
          g.players = g.players.filter((x) => x !== p);
        }
        return true;
      case 'set':
        if (!ctl) return;
        if (E.LV.includes(q.bb)) {
          g.bb = q.bb;
          if (g.lvAt) g.lvAt = Date.now();
        }
        if (E.ST.includes(q.stack)) {
          g.stack = q.stack;
          if (!g.no) for (const x of g.players) x.st = x.buy = q.stack;
        }
        if ([0, 10, 15, 20, 30].includes(q.up)) {
          g.up = q.up;
          if (g.lvAt) g.lvAt = Date.now();
        }
        return true;
      case 'add': {
        if (!ctl) return;
        const r = this.seat(String(q.name || ''), null);
        return r.err ? r : true;
      }
      case 'move': {
        if (!ctl || !p || ![1, -1].includes(q.by)) return;
        const L = g.players,
          i = L.indexOf(p);
        let j = i;
        do j = (j + q.by + L.length) % L.length;
        while (!L[j].on && j !== i);
        [L[i], L[j]] = [L[j], L[i]];
        return true;
      }
      case 'btn':
        if (!ctl || !p || !p.on || p.sit || !p.st) return;
        g.nx = p.id;
        return true;
      case 'free':
        if (!ctl || !p) return;
        this.release(p);
        return true;
      case 'again':
        if (!ctl) return;
        for (const x of g.players) if (!x.on) this.release(x);
        g.players = g.players.filter((x) => x.on);
        for (const x of g.players) x.st = x.buy = g.stack;
        Object.assign(g, { h: null, btn: null, nx: null, no: 0, lvAt: 0, log: [], u: [] });
        g.k++;
        return true;
    }
  }
}
