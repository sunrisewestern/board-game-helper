import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../apps/holdem/src/engine.js';

const table = (stacks, bb = 10) => ({
  players: stacks.map((s, i) => ({ id: 'p' + i, n: 'P' + i, on: true, st: s, buy: s })),
  bb, up: 0, lvAt: 0, btn: null, nx: null, no: 0, h: null, log: [], u: [], k: 0,
});
const stacks = (g) => g.players.map((p) => p.st);
const inPot = (g) => (g.h && !g.h.res ? Object.values(g.h.in).reduce((a, b) => a + b, 0) : 0);
const total = (g) => stacks(g).reduce((a, b) => a + b, 0) + inPot(g);
const turn = (g) => g.h.todo[0];
// play(g, [座位, 动作, 金额], ...)：顺带检查是不是轮到这个人
const play = (g, ...steps) => {
  for (const [i, a, n] of steps) {
    assert.equal(turn(g), 'p' + i);
    assert.ok(E.act(g, 'p' + i, a, n), `p${i} ${a} ${n ?? ''}`);
  }
};
const deal = (...a) => { const g = table(...a); E.start(g, 1); return g; };

test('四人标准流程，盲注和行动顺序正确', () => {
  const g = deal([1000, 1000, 1000, 1000]);
  assert.deepEqual([g.h.btn, turn(g)], ['p0', 'p3']);
  play(g, [3, 'call'], [0, 'raise', 30], [1, 'fold'], [2, 'call'], [3, 'call']);
  assert.equal(g.h.s, 1);
  assert.equal(E.pots(g.h)[0].n, 95);
  play(g, [2, 'check'], [3, 'raise', 50], [0, 'fold'], [2, 'fold']);
  assert.deepEqual(stacks(g), [970, 995, 970, 1065]);
});

test('庄位轮转，大盲保留加注权', () => {
  const g = deal([1000, 1000, 1000, 1000]);
  play(g, [3, 'fold'], [0, 'fold'], [1, 'fold']);
  E.start(g, 1);
  assert.equal(g.h.btn, 'p1');
  play(g, [0, 'call'], [1, 'call'], [2, 'call']);
  assert.equal(turn(g), 'p3');
  assert.equal(E.opts(g).min, 20);
});

test('单挑时庄家是小盲：翻牌前先动，翻牌后后动', () => {
  const g = deal([500, 500]);
  assert.equal(turn(g), 'p0');
  assert.equal(g.h.b.p0, 5);
  play(g, [0, 'call'], [1, 'check']);
  assert.equal(turn(g), 'p1');
});

test('三家全下，主池和边池分开结算', () => {
  const g = deal([100, 300, 1000]);
  play(g, [0, 'raise', 100], [1, 'raise', 300], [2, 'call']);
  assert.deepEqual(E.pots(g.h).map((p) => [p.n, p.e.length]), [[300, 3], [400, 2]]);
  assert.equal(E.award(g, [['p0'], ['p0']]), false, 'p0 没有份的边池不能判给他');
  assert.ok(E.award(g, [['p0'], ['p2']]));
  assert.deepEqual(stacks(g), [300, 0, 1100]);
});

test('没人跟的部分退回', () => {
  const g = deal([1000, 200]);
  play(g, [0, 'raise', 1000], [1, 'call']);
  assert.deepEqual(stacks(g), [800, 0]);
  assert.equal(E.pots(g.h)[0].n, 400);
});

test('不足额的全下不会让已经行动过的人重新加注', () => {
  const g = deal([160, 1000, 1000, 1000]);
  play(g, [3, 'call'], [0, 'call'], [1, 'call'], [2, 'check']);
  play(g, [1, 'check'], [2, 'check'], [3, 'raise', 100], [0, 'raise', 150], [1, 'call'], [2, 'call']);
  assert.equal(turn(g), 'p3');
  assert.equal(E.opts(g).max, 0);
  assert.equal(E.act(g, 'p3', 'raise', 300), false);
  play(g, [3, 'call']);
  assert.equal(g.h.s, 2);
});

test('平分有零头时，给庄家左边第一家', () => {
  const g = deal([1000, 1000, 1000]);
  play(g, [0, 'call'], [1, 'fold'], [2, 'check']);
  for (let i = 0; i < 3; i++) play(g, [2, 'check'], [0, 'check']);
  E.award(g, [['p0', 'p2']]);
  assert.deepEqual(stacks(g), [1002, 995, 1003]);
});

test('撤回能回到原样', () => {
  const g = table([1000, 1000, 1000]);
  E.snap(g, 'x', 'start'); E.start(g, 1);
  E.snap(g, 'p0', 'raise', 30); play(g, [0, 'raise', 30]);
  E.undo(g);
  assert.deepEqual([turn(g), g.h.cur], ['p0', 10]);
  E.undo(g);
  assert.equal(g.h, null);
  assert.deepEqual(stacks(g), [1000, 1000, 1000]);
});

test('到时间后下一手自动涨盲', () => {
  const g = table([1000, 1000]); g.up = 10;
  E.start(g, 1); play(g, [0, 'fold']); E.start(g, 2 + 6e5);
  assert.equal(g.bb, 20);
});

test('随机对局：筹码守恒，不会卡住，每个池都有人能赢', () => {
  let seed = 7, hands = 0;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  for (let t = 0; t < 4000; t++) {
    const g = table(Array.from({ length: 2 + rnd(9) }, () => 1 + rnd(rnd(3) ? 400 : 4000)), [2, 10, 20, 100][rnd(4)]);
    const sum = total(g);
    for (let q = 0; q < 4 && E.start(g, 1); q++, hands++) {
      for (let c = 0; !g.h.res; c++) {
        assert.ok(c < 400, '卡住了');
        assert.equal(total(g), sum);
        assert.ok(stacks(g).every((x) => x >= 0 && Number.isInteger(x)));
        if (g.h.sd) {
          const ps = E.pots(g.h);
          assert.equal(ps.reduce((s, p) => s + p.n, 0), inPot(g));
          assert.ok(E.award(g, ps.map((p) => p.e.filter((x, i) => i === 0 || !rnd(3)))));
          break;
        }
        if (!rnd(60)) { E.quit(g, g.h.o[rnd(g.h.o.length)]); continue; }
        const o = E.opts(g), x = rnd(10);
        if (o.max && x < 3) assert.ok(E.act(g, o.id, 'raise', o.min + rnd(o.max - o.min + 1)));
        else assert.ok(E.act(g, o.id, o.call ? (x > 7 ? 'fold' : 'call') : 'check'));
      }
      assert.equal(total(g), sum);
    }
  }
  assert.ok(hands > 10000);
});
