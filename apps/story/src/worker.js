import { DurableObject as e } from 'cloudflare:workers';
import t from '../dist/page.html';
const s = 'ABCDEFGHJKMNPQRSTUVWXYZ',
  n = (e, t) => Array.from(crypto.getRandomValues(new Uint8Array(e)), (e) => t[e % t.length]).join(''),
  r = () => n(24, s + s.toLowerCase() + '23456789');
export default {
  async fetch(e, o) {
    const i = new URL(e.url),
      q = /^\/story(\/|$)/.test(i.pathname),
      p = i.pathname.replace(/^\/(story|shuoshu)(?=\/|$)/, ''),
      a = p.split('/');
    if (!q && 'api' !== a[1] && 'ws' !== a[1])
      return new Response(null, {
        status: 302,
        headers: {
          location: /^\/[hr]\/[A-Za-z]{4}\/?$/.test(p)
            ? '/story' + p
            : ('' === p || '/' === p) && !i.search
              ? '/story'
              : '/',
          'cache-control': 'no-store',
        },
      });
    if ('api' === a[1]) {
      if ('new' !== a[2] || 'POST' !== e.method) return new Response('not found', { status: 404 });
      for (let e = 0; e < 8; e++) {
        const e = n(4, s),
          t = r();
        if (await o.ROOM.getByName(e).create(e, t)) return Response.json({ code: e, key: t });
      }
      return new Response('busy', { status: 503 });
    }
    if ('ws' === a[1]) {
      const t = e.headers.get('Origin');
      return /^[A-Z]{4}$/.test(a[2] || '') &&
        'websocket' === e.headers.get('Upgrade') &&
        t &&
        new URL(t).host === i.host
        ? o.ROOM.getByName(a[2]).fetch(e)
        : new Response('bad request', { status: 400 });
    }
    return new Response(t, {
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
function o(e, t) {
  const s = e.own[e.s][0],
    n = e.who.filter((t) => t !== e.s),
    r = (t) => e.votes[t].includes(s),
    o = n.filter(r).length,
    i = o > 0 && o < n.length,
    a = { [e.s]: i ? 3 : 0 };
  for (const s of n) {
    let o = i ? (r(s) ? 3 : 0) : 2;
    t.two && r(s) && 1 === e.votes[s].length && o++;
    let l =
      i || t.none ? n.reduce((t, n) => t + e.votes[n].filter((t) => e.own[s].includes(t)).length, 0) : 0;
    (t.cap && (l = Math.min(l, 3)), (a[s] = o + l));
  }
  return a;
}
export class Room extends e {
  constructor(e, t) {
    (super(e, t),
      e.blockConcurrencyWhile(async () => {
        this.g = (await e.storage.get('g')) || null;
      }),
      e.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')));
  }
  async create(e, t) {
    return (
      !this.g &&
      ((this.g = {
        code: e,
        key: t,
        phase: 'lobby',
        target: 30,
        cont: !1,
        rules: { none: !1, cap: !1, two: !1 },
        players: [],
        rounds: [],
        adj: {},
        cur: null,
        seq: 0,
      }),
      await this.save(),
      !0)
    );
  }
  async save() {
    (await this.ctx.storage.put('g', this.g), await this.ctx.storage.setAlarm(Date.now() + 864e5));
  }
  async alarm() {
    ((this.g = null), await this.ctx.storage.deleteAll());
    for (const e of this.ctx.getWebSockets())
      try {
        (e.send('{"t":"gone"}'), e.close(1e3, 'expired'));
      } catch {}
  }
  async fetch() {
    if (this.ctx.getWebSockets().length > 50) return new Response('full', { status: 429 });
    const [e, t] = Object.values(new WebSocketPair());
    return (
      this.ctx.acceptWebSocket(t),
      t.serializeAttachment({}),
      new Response(null, { status: 101, webSocket: e })
    );
  }
  here(e, t) {
    const s = this.ctx.getWebSocketAutoResponseTimestamp(e);
    return 1 === e.readyState && Date.now() - Math.max(t.ts || 0, s ? s.getTime() : 0) < 45e3;
  }
  online() {
    const e = new Set();
    for (const t of this.ctx.getWebSockets()) {
      const s = t.deserializeAttachment() || {};
      s.pid && this.here(t, s) && e.add(s.pid);
    }
    return e;
  }
  release(e) {
    e.token = r();
    for (const t of this.ctx.getWebSockets()) {
      const s = t.deserializeAttachment() || {};
      if (s.pid === e.id) {
        ((s.pid = void 0), t.serializeAttachment(s));
        try {
          t.send('{"t":"moved"}');
        } catch {}
      }
    }
  }
  live() {
    return this.g.players.filter((e) => e.on);
  }
  totals() {
    const e = this.g,
      t = {};
    for (const s of e.players) t[s.id] = e.adj[s.id] || 0;
    for (const s of e.rounds) {
      const n = o(s, e.rules);
      for (const e in n) t[e] = (t[e] || 0) + n[e];
    }
    return t;
  }
  winners() {
    const e = this.g;
    if ('reveal' !== e.phase || !e.target || e.cont) return null;
    const t = this.totals(),
      s = Math.max(...this.live().map((e) => t[e.id]));
    return s >= e.target
      ? this.live()
          .filter((e) => t[e.id] === s)
          .map((e) => e.id)
      : null;
  }
  clashes() {
    const e = this.g.cur,
      t = {},
      s = new Set();
    for (const n of e.who) for (const r of e.own[n] || []) t[r] ? (s.add(n), s.add(t[r])) : (t[r] = n);
    return s;
  }
  ready() {
    const e = this.g.cur;
    return e.who.length > 2 && e.who.every((t) => e.own[t]) && !this.clashes().size;
  }
  teller() {
    const e = this.g,
      t = e.rounds.at(-1),
      s = t ? e.players.findIndex((e) => e.id === t.s) : -1;
    for (let t = 1; t <= e.players.length; t++) {
      const n = e.players[(s + t) % e.players.length];
      if (n.on) return n.id;
    }
  }
  begin(e) {
    const t = this.g,
      s = this.live().map((e) => e.id);
    if (s.length < 3) return ((t.phase = 'lobby'), void (t.cur = null));
    const n = 3 === s.length ? 2 : 1;
    ((t.cur = { s: e, who: s, per: n, n: 1 + (s.length - 1) * n, own: {}, votes: {} }), (t.phase = 'play'));
  }
  view(e, t) {
    const s = this.g,
      n = this.totals(),
      r = e.pid || null,
      i = 'play' === s.phase ? s.cur.s : 'reveal' === s.phase ? s.rounds.at(-1).s : (this.live()[0] || {}).id,
      a = {
        t: 'state',
        code: s.code,
        phase: s.phase,
        target: s.target,
        cont: s.cont,
        rules: s.rules,
        me: r,
        host: !!e.host,
        ctl: !!e.host || (!!r && r === i),
        no: s.rounds.length + ('reveal' === s.phase ? 0 : 1),
        win: this.winners(),
        players: s.players.map((e) => ({
          id: e.id,
          n: e.n,
          c: e.c,
          on: e.on,
          live: t.has(e.id),
          sc: n[e.id],
        })),
      };
    if ('play' === s.phase) {
      const e = s.cur,
        t = this.clashes();
      ((a.cur = {
        s: e.s,
        who: e.who,
        n: e.n,
        per: e.per,
        done: e.who.filter((t) => e.own[t]),
        clash: t.size > 0,
        ready: this.ready(),
      }),
        r && e.own[r] && (a.mine = { own: e.own[r], votes: e.votes[r], bad: t.has(r) }));
    }
    if ('reveal' === s.phase) {
      const e = s.rounds.at(-1);
      a.last = { ...e, pts: o(e, s.rules) };
    }
    return a;
  }
  cast() {
    const e = this.ctx
        .getWebSockets()
        .filter((e) => 1 === e.readyState)
        .map((e) => [e, e.deserializeAttachment() || {}]),
      t = this.online();
    for (const [s, n] of e)
      if (n.in)
        try {
          s.send(JSON.stringify(this.view(n, t)));
        } catch {}
  }
  async webSocketClose(e, t) {
    try {
      e.close(1005 === t || 1006 === t ? 1e3 : t);
    } catch {}
    this.g && this.cast();
  }
  async webSocketError() {
    this.g && this.cast();
  }
  async webSocketMessage(e, t) {
    if ('string' != typeof t || t.length > 1e3) return;
    let s;
    try {
      s = JSON.parse(t);
    } catch {
      return;
    }
    const n = this.g,
      o = (t) => e.send(JSON.stringify(t));
    if (!n) return o({ t: 'gone' });
    const i = e.deserializeAttachment() || {};
    if ('hello' === s.t) {
      const t = s.token && n.players.find((e) => e.token === s.token);
      return (
        (i.in = !0),
        (i.ts = Date.now()),
        (i.host = !!s.key && s.key === n.key),
        (i.pid = t ? t.id : void 0),
        e.serializeAttachment(i),
        this.cast()
      );
    }
    if ('join' === s.t) {
      const t = String(s.name || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 12),
        a = this.online();
      let l = n.players.find((e) => e.id === i.pid);
      if (!t) return o({ t: 'err', m: '先填个名字' });
      const c = !l && (n.players.find((e) => e.on && e.n === t) || n.players.find((e) => e.n === t));
      if (c && c.on && a.has(c.id))
        return o({ t: 'err', m: '“' + t + '”还在线。要换手机，请在大屏的“管理”里点“换手机”' });
      if ((c && (this.release(c), (l = c)), n.players.some((e) => e.on && e !== l && e.n === t)))
        return o({ t: 'err', m: '这个名字有人用了，换一个' });
      if ((!l || !l.on) && this.live().length >= 12) return o({ t: 'err', m: '房间满了，最多 12 人' });
      if (!l) {
        if (n.players.length >= 40) return o({ t: 'err', m: '这个房间进出的人太多了，请重新开房' });
        const e = new Set(this.live().map((e) => e.c));
        let s = 0;
        for (; e.has(s);) s++;
        ((l = { id: 'p' + ++n.seq, token: r(), n: t, c: s, on: !0 }), n.players.push(l));
      }
      return (
        (l.n = t),
        (l.on = !0),
        (i.pid = l.id),
        (i.in = !0),
        (i.ts = Date.now()),
        e.serializeAttachment(i),
        o({ t: 'token', token: l.token }),
        await this.save(),
        this.cast()
      );
    }
    (await this.act(s, i)) && (await this.save(), this.cast());
  }
  act(e, t) {
    const s = this.g,
      n = s.cur,
      r = t.pid,
      o = !!t.host,
      i = s.phase,
      a =
        o ||
        (r && r === ('play' === i ? n.s : 'reveal' === i ? s.rounds.at(-1).s : (this.live()[0] || {}).id)),
      l = s.players.find((t) => t.id === e.id);
    switch (e.t) {
      case 'start':
        if (!a || 'lobby' !== i || this.live().length < 3) return;
        return (this.begin(this.teller()), !0);
      case 'put': {
        if ('play' !== i || !n.who.includes(r)) return;
        const t = (e, t, s) =>
            Array.isArray(e) &&
            e.length >= t &&
            e.length <= s &&
            new Set(e).size === e.length &&
            e.every((e) => Number.isInteger(e) && e > 0 && e <= n.n),
          o = r === n.s ? 1 : n.per,
          a = r === n.s ? [] : e.votes;
        if (
          !t(e.own, o, o) ||
          (r !== n.s && (!t(a, 1, s.rules.two ? 2 : 1) || a.some((t) => e.own.includes(t))))
        )
          return;
        return ((n.own[r] = e.own), (n.votes[r] = a), !0);
      }
      case 'reveal':
        if (!a || 'play' !== i || !this.ready()) return;
        return (
          s.rounds.push({ s: n.s, who: n.who, per: n.per, n: n.n, own: n.own, votes: n.votes }),
          (s.cur = null),
          (s.phase = 'reveal'),
          !0
        );
      case 'next':
        if (!a || 'reveal' !== i || this.winners()) return;
        return (this.begin(this.teller()), !0);
      case 'cont':
        if (!a || 'reveal' !== i) return;
        return ((s.cont = !0), this.begin(this.teller()), !0);
      case 'undo':
        if (!a || 'reveal' !== i) return;
        return ((s.cur = s.rounds.pop()), (s.phase = 'play'), !0);
      case 'again':
        if (!(o || (a && this.winners()))) return;
        return (
          (s.rounds = []),
          (s.adj = {}),
          (s.cont = !1),
          (s.cur = null),
          (s.phase = 'lobby'),
          (s.players = s.players.filter((e) => e.on)),
          !0
        );
      case 'set':
        if (!o && (!a || 'lobby' !== i)) return;
        [0, 20, 30, 50].includes(e.target) && ((s.target = e.target), (s.cont = !1));
        for (const t of ['none', 'cap', 'two']) 'boolean' == typeof e[t] && (s.rules[t] = e[t]);
        if ('play' === i && !s.rules.two)
          for (const e of n.who) (n.votes[e] || []).length > 1 && (delete n.own[e], delete n.votes[e]);
        return !0;
      case 'adj':
        if (!o || !l || ![1, -1].includes(e.by)) return;
        return ((s.adj[l.id] = (s.adj[l.id] || 0) + e.by), !0);
      case 'free':
        if (!o || !l) return;
        return (this.release(l), !0);
      case 'teller':
        if (!o || !l || !l.on || 'play' !== i) return;
        return (this.begin(l.id), !0);
      case 'leave':
      case 'kick': {
        const t = 'kick' === e.t ? o && l : s.players.find((e) => e.id === r);
        if (!t || !t.on) return;
        if (
          ((t.on = !1),
          'lobby' !== i || s.rounds.length || (s.players = s.players.filter((e) => e !== t)),
          'play' === i && n.who.includes(t.id))
        )
          if (t.id === n.s || this.live().length < 3) {
            const e = s.players.indexOf(t),
              n = s.players.length;
            let r;
            for (let t = 1; t < n && !r; t++) {
              const o = s.players[(e + t) % n];
              o.on && (r = o.id);
            }
            this.begin(r);
          } else ((n.who = n.who.filter((e) => e !== t.id)), delete n.own[t.id], delete n.votes[t.id]);
        return !0;
      }
    }
  }
}
