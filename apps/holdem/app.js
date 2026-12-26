(() => {
  const $ = (i) => document.getElementById(i),
    get = (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    put = (k, v) => {
      try {
        v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
      } catch {}
    };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    fmt = (n) => (n >= 1e5 && n % 100 === 0 ? (n / 1e3).toLocaleString('en') + 'k' : n.toLocaleString('en'));
  let l = get('lang'),
    EN =
      l === 'en' ||
      (l !== 'zh' && !(navigator.languages || [navigator.language]).some((x) => /^zh/i.test(x)));
  const _ = (z, e) => (EN ? e : z);
  const u = location.pathname.slice(7).split('/'),
    code = (u[2] || '').toUpperCase();
  let mode = /^[A-Z]{4}$/.test(code) ? { h: 'host', r: 'phone' }[u[1]] || 'home' : 'home';
  let S = null,
    ws = null,
    tries = 0,
    bt = 0,
    to = null,
    win = {},
    uk = '',
    dk = '',
    sure = '',
    px = '',
    wasTurn = false,
    flown = '',
    dueAt = 0,
    bad = '';
  const DN = [1, 5, 25, 100, 500, 1000, 5000, 25000, 100000],
    CC = {
      1: ['#f7ecd9', '#3c6fae', '#260710'],
      5: ['#e8432e', '#fff', '#fff'],
      25: ['#1f8a56', '#fff', '#fff'],
      100: ['#4a4353', '#fff1df', '#fff'],
      500: ['#6a43c6', '#fff', '#fff'],
      1000: ['#f2b61d', '#5a2c00', '#260710'],
      5000: ['#ef7f2c', '#fff', '#260710'],
      25000: ['#1c9bb3', '#fff', '#fff'],
      100000: ['#d9467e', '#fff', '#fff'],
    };
  const tray = () => {
    let i = 0;
    while (i < DN.length - 5 && DN[i + 1] <= S.bb / 2) i++;
    return DN.slice(i, i + 5);
  };

  // 把一个数字摆成几摞筹码。full：自己的筹码，多摆小面额；否则用最少的枚数
  function pile(n, full) {
    let D = tray(),
      c = [],
      i;
    if (n > 0 && n % D[0]) D = [1, ...D.filter((x) => x > 1)];
    if (full) while (D.length > 3 && n >= D[3] * 2) D = D.slice(1);
    if (full)
      for (i = 0; i < D.length && n > 0; i++) {
        const d = D[i],
          up = D[i + 1];
        let k = up ? (n / d) % (up / d) : n / d;
        if (up) {
          const r = up / d,
            more = Math.ceil(4 / r) * r;
          if (n - (k + more) * d >= 0) k += more;
        }
        k = Math.round(k);
        n -= k * d;
        while (k > 0) {
          c.push([d, Math.min(k, 10)]);
          k -= 10;
          if (c.length > 3) break;
        }
      }
    else {
      const o = [];
      for (i = D.length - 1; i >= 0; i--) {
        const k = Math.floor(n / D[i]);
        n -= k * D[i];
        for (let j = 0; j < Math.min(k, 12); j++) o.push(D[i]);
      }
      while (o.length && c.length < 4) c.push(o.splice(0, 8));
    }
    c = c.map((x) => (Array.isArray(x) && x.length === 2 && full ? Array(x[1]).fill(x[0]) : x)).slice(0, 4);
    if (full) c.reverse();
    const W = full ? 102 : Math.max(1, c.length) * 26 - 2,
      H = full ? 56 : Math.max(20, ...c.map((x) => x.length * 5 + 2));
    return `<svg class="pile" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${full ? 'xMinYMax' : 'xMidYMax'} meet" aria-hidden="true">${c.map((x, i) => x.map((d, j) => `<use href="#cs" x="${i * 26}" y="${H - 6 - j * 5}" color="${CC[d][0]}" fill="${CC[d][1]}"/>`).join('')).join('')}</svg>`;
  }
  const chip = (d) =>
    `<svg viewBox="0 0 100 100"><use href="#ct" color="${CC[d][0]}" stroke="${CC[d][1]}"/><text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Alfa Slab One,serif" font-size="${d < 100 ? 34 : d < 1000 ? 27 : 23}" fill="${CC[d][2]}">${d < 1000 ? d : d / 1000 + 'k'}</text></svg>`;

  const bar = (m, ms) => {
    $('bar').textContent = m;
    $('bar').hidden = !m;
    clearTimeout(bt);
    if (ms) bt = setTimeout(() => ($('bar').hidden = true), ms);
  };
  const html = (e, h) => {
    if (e && e._h !== h) {
      e._h = h;
      e.innerHTML = h;
    }
  };
  const send = (o) =>
    ws && ws.readyState === 1
      ? ws.send(JSON.stringify(o))
      : bar(_('正在重新连接，稍等再点一次', 'Reconnecting. Wait a moment and tap again'), 3e3);
  const P = (id) =>
      S.players.find((p) => p.id === id) || { n: _('离开的人', 'Someone who left'), st: 0, buy: 0 },
    N = (id) => esc(P(id).n),
    live = () => S.players.filter((p) => p.on),
    names = (a) => a.map(N).join(_('、', ', '));
  const B = (a, t, c = '', x = '') => `<button data-a="${a}" class="${c}" ${x}>${t}</button>`;
  const B2 = (a, t, t2, c = '', x = '') => B(a, sure === a ? t2 : t, c, 'data-s="1" ' + x);
  const street = (i) => _(['翻牌前', '翻牌圈', '转牌圈', '河牌圈'], ['Pre-flop', 'Flop', 'Turn', 'River'])[i];
  const lastT = (x) =>
    !x
      ? ''
      : {
          sb: _('小盲 ', 'SB '),
          bb: _('大盲 ', 'BB '),
          call: _('跟注 ', 'Call '),
          bet: _('下注 ', 'Bet '),
          raise: _('加注到 ', 'Raise to '),
          allin: _('全下 ', 'All in '),
          check: _('过牌', 'Check'),
          fold: _('弃牌', 'Fold'),
        }[x.a] + (x.n ? fmt(x.n) : '');
  const mmss = (ms) => {
    const s = Math.ceil(ms / 1e3);
    return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0');
  };
  const blind = () => `${_('盲注', 'Blinds')} <b class="num">${fmt(S.bb / 2)}/${fmt(S.bb)}</b>`;
  const clock = () =>
    !S || S.left == null
      ? ''
      : ((d) =>
          d > 0
            ? _(
                `${mmss(d)} 后涨到 ${fmt(S.nb / 2)}/${fmt(S.nb)}`,
                `${fmt(S.nb / 2)}/${fmt(S.nb)} in ${mmss(d)}`,
              )
            : _(`下一手涨到 ${fmt(S.nb / 2)}/${fmt(S.nb)}`, `${fmt(S.nb / 2)}/${fmt(S.nb)} next hand`))(
          dueAt - Date.now(),
        );
  const lang = () => B('lang', _('EN', '中文'), '', 'aria-label="切换语言 Switch language"');

  function connect() {
    if (mode === 'home' || (ws && ws.readyState < 2)) return;
    const w = (ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/holdem/ws/' + code));
    w.onopen = () => {
      tries = 0;
      w.send(
        JSON.stringify({
          t: 'hello',
          key: get('dzk-' + code),
          token: mode === 'phone' ? get('dzt-' + code) : null,
        }),
      );
    };
    w.onmessage = (e) => {
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.t === 'state') {
        if (!S || !bad) bar('');
        S = m;
        dueAt = Date.now() + (m.left || 0);
        draw();
      } else if (m.t === 'token') {
        put('dzt-' + code, m.token);
        put('dzr', code);
      } else if (m.t === 'moved') {
        put('dzt-' + code, null);
        bar(
          _(
            '你的座位已转到另一台手机，或需要重新进入',
            'Your seat moved to another phone, or you need to join again',
          ),
          6e3,
        );
      } else if (m.t === 'err') {
        bad = 1;
        setTimeout(() => (bad = ''), 5e3);
        bar(
          {
            name: _('先填个名字', 'Enter a name first'),
            taken: _('这个名字有人用了，换一个', 'That name is taken. Try another'),
            full: _('坐满了，最多 10 人', 'The table is full (10 players)'),
            many: _(
              '这桌进出的人太多了，请重新开桌',
              'Too many people have been through this table. Open a new one',
            ),
            online: _(
              `“${m.n}”还在线。要换手机，请桌主在“管理”里点“换手机”`,
              `“${m.n}” is still online. To switch phones, ask the host to tap “New phone” under Manage`,
            ),
          }[m.err],
          5e3,
        );
      } else if (m.t === 'gone') {
        for (const k of ['dzt-', 'dzk-']) put(k + code, null);
        for (const k of ['dzr', 'dzh']) get(k) === code && put(k, null);
        w.onclose = null;
        w.close();
        mode = 'home';
        home(_(`桌号 ${code} 已经结束，或者号码不对。`, `Table ${code} has ended, or the code is wrong.`));
      }
    };
    w.onclose = () => {
      if (ws === w) {
        ws = null;
        if (++tries > 1) bar(_('连接断了，正在重连…', 'Connection lost. Reconnecting…'));
        setTimeout(connect, Math.min(500 * tries, 4e3));
      }
    };
  }
  const awake = () =>
    navigator.wakeLock && !document.hidden && navigator.wakeLock.request('screen').catch(() => {});

  function home(err) {
    document.body.className = 'phone';
    if ($('dlg').open) $('dlg').close();
    const h = get('dzh'),
      r = get('dzr');
    html(
      $('app'),
      `<div class="top"><h1>${_('德州夜', "Hold'em Night")}</h1><span class="sp" style="flex:1"></span>${lang()}</div><p>${_('实体牌照常发，筹码交给手机。点筹码下注，底池、边池和输赢自动算，大屏上所有人都能看到。', 'Deal real cards, bet with your phone. Pots, side pots and stacks are worked out for you and shown on the big screen.')}</p>
${err ? `<p class="note">${esc(err)}</p>` : ''}${h ? B('goh:' + h, _('回到大屏 ', 'Back to big screen ') + esc(h), 'big') : ''}${r ? B('gor:' + r, _('回到座位 ', 'Back to my seat ') + esc(r), 'big') : ''}
<h2>${_('在投屏的电脑上', 'On the big-screen computer')}</h2>${B('new', _('开一桌', 'Open a table'), 'go big')}<h2>${_('在自己的手机上', 'On your phone')}</h2><form id="jf" class="v"><input id="jc" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="${_('桌号', 'Table code')}" placeholder="${_('四个字母的桌号', '4-letter table code')}"><button class="big">${_('上桌', 'Join table')}</button></form>`,
    );
  }

  /* ---------- 下注 / 选赢家，手机和大屏共用 ---------- */
  function betUI(o) {
    const free = o.call === 0,
      all = o.max && to === o.max,
      low = to != null && to < o.min,
      head = o.cur ? _('加注到 ', 'Raise to ') : _('下注 ', 'Bet ');
    const T = tray(),
      pot = S.h.tot,
      half = (f) => Math.min(o.max, Math.max(o.min, o.cur + Math.round(((pot + o.call) * f) / T[0]) * T[0]));
    const main =
      to == null
        ? free
          ? B('act:check', _('过牌', 'Check'), 'go')
          : B(
              'act:call',
              _('跟注 ', 'Call ') + fmt(o.call) + (o.call >= P(o.id).st ? _('（全下）', ' (all in)') : ''),
              'go',
            )
        : low
          ? B('x', _('最少到 ', 'Minimum ') + fmt(o.min), '', 'disabled')
          : B('raise', (all ? _('全下 ', 'All in ') : head) + fmt(to), 'go');
    return `<div class="bet">${
      o.max
        ? `<div class="tray">${T.map((d) => `<button class="chip" data-a="chip:${d}" aria-label="${_('加', 'Add')} ${d}" ${to === o.max ? 'disabled' : ''}>${chip(d)}</button>`).join('')}</div>
<div class="pre">${B('to:' + o.min, _('最小', 'Min'))}${B('to:' + half(0.5), _('半池', '½ pot'))}${B('to:' + half(1), _('满池', 'Pot'))}${B('to:' + o.max, _('全下', 'All in'))}${B('clr', _('清零', 'Clear'), '', to == null ? 'disabled' : '')}</div>`
        : ''
    }
<div class="do">${free ? (to == null ? '' : B('act:check', _('过牌', 'Check'))) : B2('act:fold', _('弃牌', 'Fold'), _('确定弃牌？', 'Fold for sure?'))}${main.replace('class="go"', `class="go ${free && to == null ? 'wide' : ''}"`)}</div></div>`;
  }
  // 主池赢家在他有份的边池里一定也赢，所以只问剩下的
  function wins() {
    const out = [];
    let up = [];
    for (const [i, p] of S.h.pots.entries()) {
      const d = p.e.filter((x) => up.includes(x)),
        W = p.e.length === 1 ? p.e : d.length ? d : (win[i] || []).filter((x) => p.e.includes(x));
      out.push({ ...p, i, w: W, ask: p.e.length > 1 && !d.length });
      if (!W.length) break;
      up = up.concat(W);
    }
    return out;
  }
  const potN = (i) =>
    S.h.pots.length < 2 ? _('底池', 'the pot') : i ? _('边池 ', 'side pot ') + i : _('主池', 'the main pot');
  function pickUI() {
    const W = wins(),
      ok = W.length === S.h.pots.length && W.every((x) => x.w.length);
    return `<div class="bet">${W.map((p) => (p.ask ? `<div class="v" style="gap:8px"><b>${_(`谁赢了${potN(p.i)}？`, `Who won ${potN(p.i)}?`)} <span class="num">${fmt(p.n)}</span></b><div class="pick">${p.e.map((x) => B(`win:${p.i}:${x}`, N(x), 'cut ' + (p.w.includes(x) ? 'on' : ''), `aria-pressed="${p.w.includes(x)}"`)).join('')}</div></div>` : `<p>${_(`${potN(p.i)} ${fmt(p.n)} 归 ${names(p.w)}`, `${potN(p.i)[0].toUpperCase() + potN(p.i).slice(1)} ${fmt(p.n)} goes to ${names(p.w)}`)}</p>`)).join('')}
<small>${_('平分就多选几个人。', 'For a split pot, pick more than one.')}</small>${B('award', _('分筹码', 'Pay out'), 'go big', ok ? '' : 'disabled')}</div>`;
  }
  const doneT = () => {
    const r = S.h.res,
      g = Object.entries(r.got);
    return g.length === 1
      ? _(`${N(g[0][0])} 赢得 ${fmt(g[0][1])}`, `${N(g[0][0])} wins ${fmt(g[0][1])}`)
      : g.map(([i, n]) => `${N(i)} +${fmt(n)}`).join(_('，', ', '));
  };
  const canB = () => {
    const o = S.h && S.h.opt;
    return o && ((o.id === S.me && mode === 'phone') || (S.ctl && (P(o.id).np || px === o.id)));
  };
  const mayUndo = () => S.un && (S.ctl || S.un.by === S.me);
  const undoB = () =>
    mayUndo() ? B2('undo', _('撤回', 'Undo'), _('确定撤回上一步？', 'Undo the last step?')) : '';

  /* ---------- 管理 ---------- */
  function setUI() {
    const st = (k, v, L) =>
      `<span class="row">${B(k + ':-1', '−', '', v <= L[0] ? 'disabled' : '')}<span class="num">${k === 'bb' ? fmt(v / 2) + '/' + fmt(v) : fmt(v)}</span>${B(k + ':1', '+', '', v >= L.at(-1) ? 'disabled' : '')}</span>`;
    return `<div class="set"><span>${_('盲注', 'Blinds')}</span>${st('bb', S.bb, LV)}<span>${_('每次买入', 'Buy-in')}</span>${st('stack', S.stack, ST)}<span>${_('自动涨盲', 'Raise blinds')}</span><span class="row">${[0, 10, 15, 20, 30].map((x) => B('up:' + x, x ? x + _(' 分钟', ' min') : _('不涨', 'Off'), S.up === x ? 'on' : '')).join('')}</span></div>`;
  }
  const LV = [
      2, 4, 6, 10, 20, 30, 40, 60, 80, 100, 160, 200, 300, 400, 600, 800, 1000, 1600, 2000, 3000, 4000, 6000,
      8000, 10000, 16000, 20000, 30000, 40000, 60000, 80000, 100000,
    ],
    ST = [100, 200, 300, 500, 1000, 1500, 2000, 3000, 5000, 10000, 20000, 50000, 100000];
  function seatsUI(lob) {
    const L = live(),
      inH = (p) => S.h && !S.h.res && S.h.o.includes(p.id) && !S.h.f[p.id];
    return (
      L.map(
        (p) =>
          `<div class="man"><div class="cut"><b>${esc(p.n)}</b> ${S.nx === p.id ? `<span class="tag" title="${_('下一手坐庄', 'Next dealer')}">${_('庄', 'D')}</span>` : ''} <span class="num">${fmt(p.st)}</span> <small>${p.np ? _('没有手机', 'no phone') : p.live ? '' : _('掉线', 'offline')}${p.sit ? _(' 暂离', ' away') : ''}</small></div><div class="row">${B(`move:${p.id}:-1`, '▲', '', `aria-label="${_('往前坐', 'Move up')}"`)}${B(`move:${p.id}:1`, '▼', '', `aria-label="${_('往后坐', 'Move down')}"`)}${S.nx === p.id ? '' : B('btn:' + p.id, _('坐庄', 'Dealer'))}${lob ? '' : (inH(p) ? '' : B2('rebuy:' + p.id, _('补码', 'Rebuy'), '+' + fmt(S.stack)) + B('chips:' + p.id, _('改筹码', 'Edit chips'))) + B('sit:' + p.id, p.sit ? _('回来', 'Back') : _('暂离', 'Away'), p.sit ? 'on' : '') + (p.np ? '' : B('free:' + p.id, _('换手机', 'New phone')))}${B2('leave:' + p.id, _('离桌', 'Remove'), _('确定离桌？', 'Remove?'))}</div></div>`,
      ).join('') +
      (L.length < 10
        ? `<form id="af" class="man"><input id="an" maxlength="12" autocomplete="off" aria-label="${_('名字', 'Name')}" placeholder="${_('加一个没有手机的人', 'Add someone without a phone')}"><button>${_('加入', 'Add')}</button></form>`
        : '')
    );
  }
  function dialog() {
    const d = $('dlg');
    if (!dk || !S) return;
    const X = B('close', _('关闭', 'Close'));
    if (dk === 'man')
      html(
        d,
        `<div class="v"><div class="hd"><h2>${_('管理', 'Manage')}</h2>${X}</div>${setUI()}<small>${_('盲注从下一手开始变。按座位顺时针排好，庄家会按这个顺序轮。', 'Blinds change from the next hand. Keep the list in clockwise seat order; the dealer button follows it.')}</small><div>${seatsUI()}</div>${mode === 'host' ? `<div class="qr" style="max-width:300px;margin:auto">${qr()}<div class="num code" style="font-size:40px">${S.code}</div></div>` : ''}<div class="row">${undoB()}${B2('again', _('重新开局', 'New game'), _('确定？所有筹码会重置', 'Sure? All stacks reset'))}</div></div>`,
      );
    if (dk === 'net') {
      const V = S.players
        .map((p) => ({ ...p, now: p.st + ((S.h && !S.h.res && S.h.in[p.id]) || 0) }))
        .map((p) => ({ ...p, d: p.now - p.buy }))
        .sort((a, b) => b.d - a.d);
      const W = V.filter((p) => p.d > 0).map((p) => ({ ...p })),
        L = V.filter((p) => p.d < 0)
          .map((p) => ({ ...p }))
          .reverse(),
        T = [];
      let i = 0,
        j = 0;
      while (i < W.length && j < L.length) {
        const n = Math.min(W[i].d, -L[j].d);
        T.push([L[j].n, W[i].n, n]);
        W[i].d -= n;
        L[j].d += n;
        if (!W[i].d) i++;
        if (!L[j].d) j++;
      }
      html(
        d,
        `<div class="v"><div class="hd"><h2>${_('输赢', 'Results')}</h2>${X}</div><div class="net"><small>${_('名字', 'Name')}</small><small>${_('买入', 'Bought in')}</small><small>${_('现在', 'Now')}</small><small>${_('输赢', 'Net')}</small>${V.map((p) => `<span class="cut">${esc(p.n)}${p.on ? '' : `<small> ${_('已离桌', 'left')}</small>`}</span><span>${fmt(p.buy)}</span><span>${fmt(p.now)}</span><b class="num ${p.d > 0 ? 'up' : p.d < 0 ? 'dn' : ''}">${p.d > 0 ? '+' : p.d < 0 ? '−' : ''}${fmt(Math.abs(p.d))}</b>`).join('')}</div>
${T.length ? `<h3>${_('结清要这样给', 'To settle up')}</h3><div>${T.map((t) => `<p>${_(`${esc(t[0])} 给 ${esc(t[1])}`, `${esc(t[0])} gives ${esc(t[1])}`)} <b class="num">${fmt(t[2])}</b></p>`).join('')}</div>` : ''}${
          S.log.length
            ? `<h3>${_('最近几手', 'Recent hands')}</h3><div>${S.log
                .slice()
                .reverse()
                .map(
                  (x) =>
                    `<p><small>${_(`第 ${x.no} 手`, `Hand ${x.no}`)}</small> ${Object.entries(x.got)
                      .map(([k, n]) => `${N(k)} +${fmt(n)}`)
                      .join(_('，', ', '))}</p>`,
                )
                .join('')}</div>`
            : ''
        }</div>`,
      );
    }
    if (!d.open) d.showModal();
  }
  const qr = () => {
    if (!window.qrcode)
      return `<p style="padding:30px 0">${_('二维码没加载出来，请在手机上打开', "The QR code didn't load. On your phone, open")}<br>${location.host}/holdem</p>`;
    const q = qrcode(0, 'M');
    q.addData(location.origin + '/holdem/r/' + S.code);
    q.make();
    return q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  };

  /* ---------- 大屏 ---------- */
  function spots(n, X, Y) {
    const pt = (t) => [50 - Math.min(41.5, 49 - X) * Math.sin(t), 50 + Math.min(40, 49 - Y) * Math.cos(t)],
      K = 720,
      L = [0];
    let a = pt(0);
    for (let i = 1; i <= K; i++) {
      const b = pt((i / K) * 2 * Math.PI);
      L.push(L[i - 1] + Math.hypot((b[0] - a[0]) * 1.9, b[1] - a[1]));
      a = b;
    }
    return Array.from({ length: n }, (x, i) => {
      let k = 0;
      const w = (L[K] * i) / n;
      while (L[k] < w) k++;
      return pt((k / K) * 2 * Math.PI);
    });
  }
  function host() {
    document.body.className = 'host';
    const h = S.h,
      A = $('app'),
      L = live();
    const top = `<h1>${_('德州夜', "Hold'em Night")}</h1><span>${blind()} <span id="ck" class="soft">${clock()}</span></span><span class="soft">${S.no ? _(`第 ${S.no} 手`, `Hand ${S.no}`) : ''}</span><span class="sp"></span><span>${_('桌号', 'Table')} <b class="num">${S.code}</b></span>${S.no ? undoB() + B('net', _('输赢', 'Results')) + B('man', _('管理', 'Manage')) : ''}${lang()}`;
    if (S.ph === 'lobby') {
      if (!$('lb')) {
        A._h = '';
        html(
          A,
          '<header class="top" id="tp"></header><div class="lob" id="lb"><div id="l1"></div><div id="l2" class="v"></div></div>',
        );
      }
      html($('tp'), top);
      html(
        $('l1'),
        `<div class="qr">${qr()}<div class="num code">${S.code}</div><p>${_('扫码上桌，不用登录', 'Scan to sit down, no login')}</p></div><p style="margin-top:14px" class="soft">${_('没有电视也行：', 'No TV? ')}<a href="/holdem/r/${S.code}" style="color:inherit">${_('用这台手机上桌', 'Join from this device')}</a></p>`,
      );
      const f = $('an') && $('an').value;
      html(
        $('l2'),
        `<div class="hd"><h2>${L.length ? _(`${L.length} 人已上桌`, `${L.length} at the table`) : _('等第一个人扫码', 'Waiting for the first scan')}</h2>${B('start', S.can ? _('发第一手牌', 'Deal the first hand') : _('两个人就能开始', 'Needs 2 players'), 'go', S.can ? '' : 'disabled')}</div>${setUI()}${L.length ? `<small>${_('用 ▲▼ 按座位顺时针排好，庄家按这个顺序轮。', 'Use ▲▼ to match the clockwise seat order. The dealer button follows it.')}</small>` : ''}<div>${seatsUI(1)}</div>`,
      );
      if (f && $('an')) $('an').value = f;
      return;
    }
    if (!$('in')) {
      A._h = '';
      html(
        A,
        '<header class="top" id="tp"></header><main id="tb"><div id="in"><div id="felt"></div><div id="mid"></div></div></main><footer class="say" id="sy"></footer>',
      );
    }
    html($('tp'), top);
    const bet = h.b,
      box = $('in'),
      n = L.length,
      z = n < 5 ? 1.4 : n < 7 ? 1.32 : n < 9 ? 1.18 : 1.08,
      cw = $('tb').clientWidth,
      ch = $('tb').clientHeight || 1,
      em = Math.min(0.0112 * cw, 0.0275 * ch) * z * 100,
      X = (7.6 * em) / cw,
      Y = (3 * em) / ch,
      sp = spots(n, X, Y),
      t = S.ph === 'bet' ? h.opt && h.opt.id : null;
    box.style.setProperty('--z', z);
    for (const e of [...box.querySelectorAll('.seat')]) if (!L.some((p) => 's-' + p.id === e.id)) e.remove();
    L.forEach((p, i) => {
      let e = $('s-' + p.id);
      if (!e) {
        e = document.createElement('div');
        e.id = 's-' + p.id;
        box.append(e);
      }
      const inn = h.o.includes(p.id),
        w = h.res && h.res.got[p.id];
      e.className =
        'seat' + (p.id === t ? ' turn' : '') + (w ? ' win' : '') + (!inn || h.f[p.id] ? ' out' : '');
      e.style.left = sp[i][0] + '%';
      e.style.top = sp[i][1] + '%';
      const s = w
        ? '+' + fmt(w)
        : inn
          ? h.last[p.id]
            ? lastT(h.last[p.id])
            : S.ph === 'bet' && p.id === t
              ? _('思考中', 'Thinking')
              : ''
          : p.sit
            ? _('暂离', 'Away')
            : p.st
              ? _('下一手加入', 'Joins next hand')
              : _('没筹码了', 'Out of chips');
      html(
        e,
        `${pile(p.st, 1)}<div><div class="nm cut">${esc(p.n)}</div><div class="st num">${fmt(p.st)}</div><div class="ls cut">${s}</div></div>${h.btn === p.id ? `<span class="d">${_('庄', 'D')}</span>` : ''}`,
      );
      let b = $('b-' + p.id);
      const v = bet[p.id] || 0;
      if (!v) {
        b && b.remove();
      } else {
        if (b && b.dataset.v !== String(v)) {
          b.remove();
          b = null;
        }
        if (!b) {
          b = document.createElement('div');
          b.id = 'b-' + p.id;
          b.className = 'bt num';
          b.dataset.v = v;
          b.innerHTML = pile(v) + `<span>${fmt(v)}</span>`;
          box.append(b);
        }
        const [x, y] = sp[i],
          up = Math.abs(y - 50) > 24;
        b.style.left = (up ? x + (50 - x) * 0.12 : x + Math.sign(50 - x) * (X + (3.3 * em) / cw)) + '%';
        b.style.top = (up ? y + Math.sign(50 - y) * (Y + (1.8 * em) / ch) : y) + '%';
      }
    });
    for (const e of [...box.querySelectorAll('.bt')])
      if (!L.some((p) => 'b-' + p.id === e.id && bet[p.id])) e.remove();
    const c = [0, 3, 4, 5][h.s],
      pot = S.ph === 'done' ? 0 : h.tot;
    html(
      $('mid'),
      `<div class="cards">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < c ? 'f' : ''}"></i>`).join('')}</div>${pot ? `<div class="pot">${pile(pot)}<span class="num">${fmt(pot)}</span></div><div class="ps">${h.pots.length > 1 ? h.pots.map((p, i) => (i ? _('边池 ', 'Side ') + (h.pots.length > 2 ? i + ' ' : '') : _('主池 ', 'Main ')) + `<b class="num">${fmt(p.n)}</b>`).join('　') : street(h.s)}</div>` : `<div class="ps">${_(`第 ${h.no} 手结束`, `Hand ${h.no} is over`)}</div>`}`,
    );
    // 分筹码：底池那摞飞向赢家
    if (S.ph === 'done' && flown !== S.k) {
      if (flown && !matchMedia('(prefers-reduced-motion:reduce)').matches && innerWidth > 759)
        for (const id in h.res.got) {
          const q = L.findIndex((p) => p.id === id);
          if (q < 0) continue;
          const f = document.createElement('div');
          f.className = 'fly';
          f.innerHTML = pile(h.res.got[id]);
          f.style.cssText = `left:${sp[q][0]}%;top:${sp[q][1]}%`;
          box.append(f);
          f.animate(
            [
              { left: '50%', top: '54%' },
              { left: '50%', top: '54%', offset: 0.2 },
              { left: sp[q][0] + '%', top: sp[q][1] + '%', opacity: 1, offset: 0.92 },
              { left: sp[q][0] + '%', top: sp[q][1] + '%', opacity: 0 },
            ],
            { duration: 1100, easing: 'cubic-bezier(.4,0,.2,1)' },
          ).onfinish = () => f.remove();
        }
    }
    flown = S.k;
    html($('sy'), say());
  }
  const deal = () => {
    const s = S.h.s;
    return s && S.h.new
      ? s === 1
        ? _('先发三张翻牌。', 'Deal the flop: 3 cards. ')
        : s === 2
          ? _('先发转牌，一张。', 'Deal the turn: 1 card. ')
          : _('先发河牌，最后一张。', 'Deal the river: the last card. ')
      : '';
  };
  const runT = () => {
    const k = [5, 2, 1, 0][S.h.s];
    return k
      ? _(
          `没人能再下注了。发完剩下 ${k} 张公共牌，再亮牌比大小。`,
          `No more betting. Deal the last ${k} board card${k > 1 ? 's' : ''}, then show hands.`,
        )
      : _('亮牌比大小。', 'Show your hands.');
  };
  function say() {
    const h = S.h,
      o = h.opt;
    if (S.ph === 'bet') {
      const tx = o.call ? _(`跟注要 ${fmt(o.call)}`, `${fmt(o.call)} to call`) : _('可以过牌', 'Can check'),
        rz = o.max
          ? _(
              `，${o.cur ? '加注' : '下注'}最少到 ${fmt(o.min)}`,
              `, minimum ${o.cur ? 'raise to' : 'bet'} ${fmt(o.min)}`,
            )
          : '';
      return `<div><h2 class="cut">${_(`轮到 ${N(o.id)}`, `${N(o.id)} to act`)}</h2><p>${deal()}${tx}${rz}</p></div><div class="row">${P(o.id).np ? '' : S.ctl ? B('px:' + o.id, px === o.id ? _('收起', 'Hide') : _('替他操作', 'Act for them')) : ''}</div>${canB() ? betUI(o) : ''}`;
    }
    if (S.ph === 'show')
      return `<div><h2>${runT()}</h2><p>${_('分出胜负后，在手机上点赢家。', 'Then tap the winner on any phone.')}</p></div><div class="row">${S.ctl ? B('px:show', px === 'show' ? _('收起', 'Hide') : _('在这里点赢家', 'Pick winner here')) : ''}</div>${px === 'show' ? pickUI() : ''}`;
    return `<div><h2 class="cut">${doneT()}</h2><p>${S.can ? _(`下一手 ${N(S.nx)} 坐庄，洗好牌就开始`, `${N(S.nx)} deals next. Shuffle up`) : _('有筹码的人不到两个，先补码或结算', 'Fewer than 2 players have chips. Rebuy or settle up')}</p></div><div class="row">${B('start', _('发下一手', 'Next hand'), 'go', S.can ? '' : 'disabled')}</div>`;
  }

  /* ---------- 手机 ---------- */
  function phone() {
    document.body.className = 'phone';
    const me = S.players.find((p) => p.id === S.me),
      h = S.h;
    const top = `<div class="top"><b class="cut">${me && me.on && S.no ? _('桌号', 'Table') : _('德州夜', "Hold'em Night")}</b><span class="soft num">${S.code}</span><span class="sp" style="flex:1"></span>${me && me.on && S.no ? B('net', _('输赢', 'Results')) : ''}${me && me.on && S.ctl && S.no ? B('man', _('管理', 'Manage')) : ''}${lang()}</div>`;
    if (!me || !me.on) {
      const f = $('nm') ? $('nm').value : me ? me.n : '',
        back = S.players.filter((p) => !p.live && !p.np);
      html(
        $('app'),
        top +
          `<h2>${_('你叫什么？', "What's your name?")}</h2><form id="nf" class="v"><input id="nm" maxlength="12" autocomplete="off" aria-label="${_('名字', 'Name')}" placeholder="${_('大屏上会显示这个名字', 'Shown on the big screen')}"><button class="go big">${_(`带 ${fmt(S.stack)} 筹码上桌`, `Sit down with ${fmt(S.stack)}`)}</button></form>${back.length ? `<h3>${_('之前坐过？点名字回到座位', 'Been here before? Tap your name')}</h3><div class="pick">${back.map((p) => B('back:' + p.id, `${esc(p.n)} <span class="num">${fmt(p.st)}</span>`, 'cut')).join('')}</div>` : ''}`,
      );
      if (f && !$('nm').value) $('nm').value = f;
      return;
    }
    const inn = h && !h.res && h.o.includes(me.id),
      out = inn && h.f[me.id],
      my = h && h.opt && h.opt.id === me.id;
    if (my && !wasTurn && navigator.vibrate)
      try {
        navigator.vibrate([120, 60, 120]);
      } catch {}
    wasTurn = my;
    document.title = my ? _('轮到你了', 'Your turn') : _('德州夜', "Hold'em Night");
    const role =
      h && !h.res
        ? h.btn === me.id
          ? _('庄家', 'Dealer')
          : ''
        : S.nx === me.id
          ? _('下一手你坐庄', 'You deal next')
          : '';
    const tgt = my && to != null ? Math.min(to, h.opt.max) - h.opt.b : 0;
    let mid = `<div class="mine"><div><div class="soft">${esc(me.n)}${role ? _('，', ', ') + role : ''}</div><div class="num my">${fmt(me.st - tgt)}</div>${tgt ? `<b style="color:var(--gold)">${_('要放进 ', 'Putting in ')}${fmt(tgt)}</b>` : inn && h.b[me.id] ? `<span>${_('这轮已下 ', 'In this round: ')}${fmt(h.b[me.id])}</span>` : `<span class="soft">${blind()}　<span id="ck">${clock()}</span></span>`}</div>${pile(me.st - tgt, 1)}</div>`,
      pan = '',
      hot = '';
    if (S.ph === 'lobby')
      pan = S.ctl
        ? `<h2>${_('你是桌主', "You're the host")}</h2>${setUI()}<div>${seatsUI(1)}</div>${B('start', S.can ? _('发第一手牌', 'Deal the first hand') : _('至少两个人才能开始', 'You need at least 2 players'), 'go big', S.can ? '' : 'disabled')}`
        : `<h2>${_('等桌主开始', 'Waiting for the host')}</h2><p class="soft">${_('人齐了就发牌。', 'Cards go out once everyone is seated.')}</p>`;
    else {
      mid += `<div class="potl"><span>${street(h.s)}　${_('底池', 'Pot')} <b class="num">${fmt(S.ph === 'done' ? h.res.p.reduce((a, p) => a + p.n, 0) : h.tot)}</b></span>${h.pots.length > 1 && !h.res ? `<small>${h.pots.map((p, i) => (i ? _('边池 ', 'Side ') : _('主池 ', 'Main ')) + fmt(p.n)).join('　')}</small>` : ''}</div>`;
      const o = h.opt;
      if (S.ph === 'bet') {
        if (canB()) {
          hot = 1;
          pan = `<div class="hd"><h2 class="cut">${my ? _('轮到你了', 'Your turn') : _(`替 ${N(o.id)} 操作`, `Acting for ${N(o.id)}`)}</h2>${my ? '' : px ? B('px:' + o.id, _('收起', 'Hide')) : ''}</div>${deal() ? `<p>${deal()}</p>` : ''}${betUI(o)}`;
        } else
          pan = `<div class="hd"><div class="cut"><h2 class="cut">${_(`等 ${N(o.id)}`, `Waiting for ${N(o.id)}`)}</h2><p class="soft">${out ? _('你这手弃牌了', 'You folded this hand') : !inn ? _('你下一手加入', "You're in from the next hand") : !me.st ? _('你已全下，等着比牌', "You're all in") : deal() || _('还没轮到你', 'Not your turn yet')}</p></div><div class="row">${S.un && S.un.by === me.id ? undoB() : ''}${S.ctl ? B('px:' + o.id, _('替他操作', 'Act for them')) : ''}</div></div>`;
      } else if (S.ph === 'show')
        pan = `<h2 style="font-size:21px">${runT()}</h2>${inn || S.ctl ? pickUI() : ''}`;
      else {
        const w = h.res.got[me.id];
        hot = w;
        pan = `<h2>${w ? _(`你赢了 ${fmt(w)}`, `You win ${fmt(w)}`) : doneT()}</h2>${S.ctl || S.nx === me.id ? B('start', _('洗好牌了，发下一手', 'Shuffled, deal next hand'), 'go big', S.can ? '' : 'disabled') : `<p class="soft">${S.nx ? _(`等 ${N(S.nx)} 洗牌发下一手`, `Waiting for ${N(S.nx)} to deal`) : ''}</p>`}${undoB()}`;
      }
    }
    const idle = S.no && !(inn && !out);
    mid += `<div>${live()
      .map((p) => {
        const i = h && h.o.includes(p.id);
        return `<div class="pl ${h && h.opt && h.opt.id === p.id ? 't' : ''} ${h && (!i || h.f[p.id]) ? 'o' : ''}"><span class="cut">${esc(p.n)} ${(h && !h.res ? h.btn : S.nx) === p.id ? `<span class="tag">${_('庄', 'D')}</span>` : ''}</span><small>${h && i ? (h.res && h.res.got[p.id] ? '+' + fmt(h.res.got[p.id]) : lastT(h.last[p.id])) : p.sit ? _('暂离', 'Away') : ''}</small><span class="num">${fmt(p.st)}</span></div>`;
      })
      .join('')}</div>
<div class="row">${idle && !me.st ? B2('rebuy:' + me.id, _(`补码 ${fmt(S.stack)}`, `Rebuy ${fmt(S.stack)}`), _('确定补码？', 'Rebuy for sure?'), 'go') : idle && me.st < S.stack ? B2('rebuy:' + me.id, _(`补码 ${fmt(S.stack)}`, `Rebuy ${fmt(S.stack)}`), _('确定补码？', 'Rebuy for sure?')) : ''}${S.no ? B('sit:' + me.id, me.sit ? _('我回来了', "I'm back") : _('暂离', 'Sit out'), me.sit ? 'go' : '') : ''}${B2('leave:' + me.id, _('离桌', 'Leave table'), _('确定离桌？', 'Leave for sure?'))}</div>`;
    html($('app'), top + mid + `<div class="pan ${hot ? 'hot' : ''}">${pan}</div>`);
  }

  function draw() {
    document.documentElement.lang = EN ? 'en' : 'zh-CN';
    document.title = _('德州夜', "Hold'em Night");
    if (mode === 'home') return home();
    if (!S) return;
    if (uk !== S.k) {
      uk = S.k;
      to = null;
      win = {};
      sure = '';
      if (
        (px && px !== 'show' && !(S.h && S.h.opt && S.h.opt.id === px)) ||
        (px === 'show' && S.ph !== 'show')
      )
        px = '';
    }
    const f = document.activeElement && document.activeElement.id,
      a = f === 'an' && $('an').value;
    mode === 'host' ? host() : phone();
    dialog();
    if (f === 'an' && $('an') && document.activeElement !== $('an')) {
      $('an').value = a;
      $('an').focus();
    }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (e.target === $('dlg')) {
      dk = '';
      $('dlg').close();
      return;
    }
    if (!b || b.disabled) return;
    const k = b.dataset.a,
      [a, x, y] = k.split(':'),
      o = S && S.h && S.h.opt;
    if (b.dataset.s && sure !== k) {
      sure = k;
      draw();
      clearTimeout(b2);
      b2 = setTimeout(() => {
        if (sure === k) {
          sure = '';
          draw();
        }
      }, 4e3);
      return;
    }
    sure = '';
    if (a === 'lang') {
      EN = !EN;
      put('lang', EN ? 'en' : 'zh');
      bar('');
    } else if (a === 'new') {
      b.disabled = true;
      fetch('/holdem/api/new', { method: 'POST' })
        .then((r) => r.json())
        .then((r) => {
          put('dzk-' + r.code, r.key);
          put('dzh', r.code);
          location.href = '/holdem/h/' + r.code;
        })
        .catch(() => {
          b.disabled = false;
          bar(_('没开成，再试一次', "That didn't work. Try again"), 3e3);
        });
      return;
    } else if (a === 'goh' || a === 'gor') {
      location.href = `/holdem/${a[2]}/${x}`;
      return;
    } else if (a === 'man' || a === 'net') {
      dk = a;
      $('dlg')._h = '';
    } else if (a === 'close') {
      dk = '';
      $('dlg').close();
    } else if (a === 'chip') to = Math.min(o.max, (to ?? o.cur) + +x);
    else if (a === 'to') to = +x;
    else if (a === 'clr') to = null;
    else if (a === 'act' || a === 'raise') {
      awake();
      send({ t: 'act', k: S.k, id: o.id, a: a === 'act' ? x : 'raise', n: to });
    } else if (a === 'win') {
      const w = win[x] || [];
      win[x] = w.includes(y) ? w.filter((i) => i !== y) : [...w, y];
    } else if (a === 'award') send({ t: 'award', k: S.k, w: wins().map((p) => p.w) });
    else if (a === 'px') {
      px = px === x ? '' : x;
      to = null;
    } else if (a === 'start' || a === 'undo') {
      awake();
      send({ t: a, k: S.k });
    } else if (a === 'bb' || a === 'stack') {
      const L = a === 'bb' ? LV : ST;
      send({ t: 'set', [a]: L[L.indexOf(S[a]) + +x] });
    } else if (a === 'up') send({ t: 'set', up: +x });
    else if (a === 'move') send({ t: 'move', id: x, by: +y });
    else if (a === 'sit') send({ t: 'sit', id: x, v: !P(x).sit });
    else if (a === 'back') send({ t: 'join', name: P(x).n });
    else if (a === 'chips') {
      const v = prompt(_(`${P(x).n} 现在有多少筹码？`, `How many chips does ${P(x).n} have?`), P(x).st);
      if (v !== null && /^\d{1,9}$/.test(v.trim())) send({ t: 'chips', id: x, n: +v });
    } else if (a === 'again') {
      dk = '';
      $('dlg').close();
      send({ t: 'again' });
    } else if (['rebuy', 'leave', 'btn', 'free'].includes(a)) send({ t: a, id: x });
    draw();
  });
  let b2 = 0;
  $('dlg').addEventListener('close', () => (dk = ''));
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const i = e.target.id;
    if (i === 'jf') {
      const c = $('jc').value.trim().toUpperCase();
      /^[A-Z]{4}$/.test(c)
        ? (location.href = '/holdem/r/' + c)
        : bar(_('桌号是四个字母', 'The table code is 4 letters'), 3e3);
    }
    if (i === 'nf') {
      awake();
      send({ t: 'join', name: $('nm').value });
    }
    if (i === 'af') {
      const v = $('an').value;
      $('an').value = '';
      send({ t: 'add', name: v });
    }
  });
  setInterval(() => ws && ws.readyState === 1 && ws.send('ping'), 15e3);
  setInterval(() => {
    if ($('ck')) $('ck').textContent = clock();
  }, 1e3);
  addEventListener('resize', () => S && draw());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && mode !== 'home') {
      ws && ws.readyState === 1 ? ws.send('ping') : connect();
      awake();
    }
  });
  if (mode === 'host') {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js';
    s.integrity = 'sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA';
    s.crossOrigin = 'anonymous';
    s.onload = draw;
    document.head.append(s);
  }
  if (mode === 'home') draw();
  else {
    document.title = _('德州夜', "Hold'em Night");
    document.body.className = 'phone';
    html(
      $('app'),
      `<p class="soft" style="padding:24px 0">${_('正在进入桌号 ', 'Joining table ')}${code}…</p>`,
    );
    connect();
  }
})();
