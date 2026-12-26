// 无限注德州的筹码引擎：只算筹码，不管牌面。
export const LV = [
  2, 4, 6, 10, 20, 30, 40, 60, 80, 100, 160, 200, 300, 400, 600, 800, 1000, 1600, 2000, 3000, 4000, 6000,
  8000, 10000, 16000, 20000, 30000, 40000, 60000, 80000, 100000,
];
export const ST = [100, 200, 300, 500, 1000, 1500, 2000, 3000, 5000, 10000, 20000, 50000, 100000];
export const nextBB = (b) => LV.find((x) => x > b) || b;
const P = (g, id) => g.players.find((p) => p.id === id);
const left = (h) => h.o.filter((i) => !h.f[i]);
export const ready = (g) => g.players.filter((p) => p.on && !p.sit && p.st > 0);
export const busy = (g, id) => !!g.h && !g.h.res && g.h.o.includes(id) && !g.h.f[id];

export function dealer(g) {
  const L = g.players,
    ok = (p) => p && p.on && !p.sit && p.st > 0;
  const n = P(g, g.nx);
  if (ok(n)) return n.id;
  const i = L.findIndex((p) => p.id === g.btn);
  for (let k = 1; k <= L.length; k++) {
    const p = L[(i + k) % L.length];
    if (ok(p)) return p.id;
  }
  return null;
}
function put(g, id, n) {
  const p = P(g, id);
  n = Math.min(n, p.st);
  p.st -= n;
  g.h.b[id] += n;
  g.h.in[id] += n;
}
export function start(g, now) {
  if ((g.h && !g.h.res) || ready(g).length < 2) return false;
  if (!g.lvAt) g.lvAt = now;
  else if (g.up && now - g.lvAt >= g.up * 6e4) {
    g.bb = nextBB(g.bb);
    g.lvAt = now;
  }
  const btn = dealer(g);
  g.btn = btn;
  g.nx = null;
  g.no++;
  const L = ready(g).map((p) => p.id),
    i = L.indexOf(btn),
    o = [...L.slice(i + 1), ...L.slice(0, i + 1)],
    hu = o.length === 2;
  const h = (g.h = {
    no: g.no,
    btn,
    sb: g.bb / 2,
    bb: g.bb,
    o,
    f: {},
    b: {},
    in: {},
    s: 0,
    cur: g.bb,
    mr: g.bb,
    seen: {},
    last: {},
    sd: false,
    res: null,
  });
  for (const x of o) h.b[x] = h.in[x] = 0;
  const S = hu ? btn : o[0],
    B = hu ? o[0] : o[1];
  put(g, S, h.sb);
  h.last[S] = { a: 'sb', n: h.b[S] };
  put(g, B, h.bb);
  h.last[B] = { a: 'bb', n: h.b[B] };
  h.todo = (hu ? [S, B] : [...o.slice(2), S, B]).filter((x) => P(g, x).st > 0);
  flow(g);
  return true;
}
// 没人跟的那部分退回去
function refund(g) {
  const h = g.h,
    r = [...h.o].sort((a, b) => h.b[b] - h.b[a]),
    t = r[0],
    d = h.b[t] - h.b[r[1]];
  if (d > 0 && !h.f[t]) {
    P(g, t).st += d;
    h.b[t] -= d;
    h.in[t] -= d;
  }
}
function flow(g) {
  const h = g.h,
    L = left(h);
  if (h.sd || h.res) return;
  if (L.length === 1) {
    refund(g);
    const n = h.o.reduce((s, i) => s + h.in[i], 0);
    P(g, L[0]).st += n;
    h.todo = [];
    return end(g, 'fold', [{ n, w: L }], { [L[0]]: n });
  }
  const A = L.filter((i) => P(g, i).st > 0);
  if (
    !A.length ||
    (A.length === 1 && h.b[A[0]] >= Math.max(...L.filter((i) => i !== A[0]).map((i) => h.b[i])))
  )
    h.todo = [];
  if (h.todo.length) return;
  refund(g);
  for (const i of h.o) h.b[i] = 0;
  const C = L.filter((i) => P(g, i).st > 0);
  h.cur = 0;
  if (h.s === 3 || C.length < 2) {
    h.sd = true;
    return;
  }
  h.s++;
  h.mr = h.bb;
  h.seen = {};
  h.todo = C;
  for (const i of C) delete h.last[i];
}
export function opts(g) {
  const h = g.h;
  if (!h || h.res || h.sd || !h.todo.length) return null;
  const id = h.todo[0],
    p = P(g, id),
    b = h.b[id],
    max = b + p.st;
  const open = h.seen[id] === undefined || h.cur - h.seen[id] >= h.mr;
  const rival = left(h).some((i) => i !== id && P(g, i).st > 0);
  const can = max > h.cur && open && rival;
  return {
    id,
    call: Math.min(h.cur - b, p.st),
    cur: h.cur,
    b,
    min: can ? Math.min(h.cur + h.mr, max) : 0,
    max: can ? max : 0,
  };
}
export function act(g, id, a, n) {
  const o = opts(g),
    h = g.h;
  if (!o || o.id !== id) return false;
  const p = P(g, id);
  if (a === 'fold') {
    h.f[id] = 1;
    h.last[id] = { a };
    h.todo.shift();
  } else if (a === 'check') {
    if (o.call) return false;
    h.last[id] = { a };
    h.todo.shift();
  } else if (a === 'call') {
    if (!o.call) return false;
    put(g, id, o.call);
    h.last[id] = { a: p.st ? a : 'allin', n: h.b[id] };
    h.todo.shift();
  } else if (a === 'raise') {
    if (!o.max || !Number.isInteger(n) || n > o.max || n < o.min) return false;
    const was = h.cur,
      d = n - was;
    put(g, id, n - o.b);
    if (d >= h.mr) h.mr = d;
    h.cur = n;
    h.last[id] = { a: p.st ? (was ? 'raise' : 'bet') : 'allin', n };
    const i = h.o.indexOf(id);
    h.todo = [...h.o.slice(i + 1), ...h.o.slice(0, i)].filter((x) => !h.f[x] && P(g, x).st > 0);
  } else return false;
  h.seen[id] = h.cur;
  flow(g);
  return true;
}
// 中途离开：还有筹码没下完的算弃牌，已经全下的照样参加比牌
export function quit(g, id) {
  const h = g.h;
  if (!busy(g, id) || h.sd || !P(g, id).st) return;
  h.f[id] = 1;
  h.last[id] = { a: 'fold' };
  h.todo = h.todo.filter((x) => x !== id);
  flow(g);
}
export function pots(h, done) {
  const v = (i) => h.in[i] - (done ? h.b[i] : 0),
    L = left(h),
    out = [];
  let prev = 0,
    sum = 0;
  for (const x of [...new Set(L.map(v))].filter((x) => x > 0).sort((a, b) => a - b)) {
    const n = h.o.reduce((s, i) => s + Math.min(v(i), x) - Math.min(v(i), prev), 0),
      e = L.filter((i) => v(i) >= x),
      l = out.at(-1);
    if (l && l.e.length === e.length) l.n += n;
    else out.push({ n, e });
    prev = x;
    sum += n;
  }
  const r = h.o.reduce((s, i) => s + v(i), 0) - sum;
  if (r) out.length ? (out.at(-1).n += r) : out.push({ n: r, e: L });
  return out;
}
export function award(g, w) {
  const h = g.h;
  if (!h || !h.sd || h.res || !Array.isArray(w)) return false;
  const ps = pots(h),
    got = {};
  if (
    w.length !== ps.length ||
    !ps.every(
      (p, i) =>
        Array.isArray(w[i]) &&
        w[i].length &&
        new Set(w[i]).size === w[i].length &&
        w[i].every((x) => p.e.includes(x)),
    )
  )
    return false;
  const res = ps.map((p, i) => {
    const W = h.o.filter((x) => w[i].includes(x)),
      q = Math.floor(p.n / W.length);
    W.forEach((x, j) => {
      const n = q + (j < p.n % W.length ? 1 : 0);
      P(g, x).st += n;
      got[x] = (got[x] || 0) + n;
    });
    return { n: p.n, w: W };
  });
  end(g, 'show', res, got);
  return true;
}
function end(g, k, p, got) {
  g.h.res = { k, p, got };
  for (const i of g.h.o) g.h.b[i] = 0;
  g.log.push({ no: g.no, k, got });
  if (g.log.length > 60) g.log.shift();
}
const ALL = ['h', 'btn', 'nx', 'no'];
export function snap(g, by, a, n) {
  const s = { by, a, n, st: Object.fromEntries(g.players.map((p) => [p.id, [p.st, p.buy]])) };
  for (const k of ALL) s[k] = structuredClone(g[k]);
  if (a === 'start') {
    s.bb = g.bb;
    s.lvAt = g.lvAt;
  }
  g.u.push(s);
  if (g.u.length > 25) g.u.shift();
  g.k++;
}
export function undo(g) {
  const s = g.u.pop();
  if (!s) return false;
  for (const k of ALL) g[k] = s[k];
  if (s.a === 'start') {
    g.bb = s.bb;
    g.lvAt = s.lvAt;
  }
  for (const p of g.players) if (s.st[p.id]) [p.st, p.buy] = s.st[p.id];
  g.log = g.h ? g.log.filter((l) => l.no < g.h.no || (l.no === g.h.no && g.h.res)) : [];
  g.k++;
  return true;
}
