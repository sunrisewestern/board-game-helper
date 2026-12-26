!(function () {
  var EN =
    'en' ===
    (function () {
      var l;
      try {
        l = localStorage.getItem('lang');
      } catch (e) {}
      return 'en' === l || 'zh' === l
        ? l
        : (navigator.languages || [navigator.language]).some(function (x) {
              return /^zh/i.test(x);
            })
          ? 'zh'
          : 'en';
    })();
  function _(z, n) {
    return EN ? n : z;
  }
  function LZ() {
    document.documentElement.lang = EN ? 'en' : 'zh-CN';
    document.title = _('说书夜', 'Story Night');
    e('mng').textContent = _('管理', 'Manage');
    e('lg').textContent = _('EN', '中文');
  }
  function LS() {
    EN = !EN;
    s('lang', EN ? 'en' : 'zh');
    LZ();
    y('');
    var v = {};
    ['nm', 'jc'].forEach(function (q) {
      e(q) && (v[q] = e(q).value);
    });
    'home' === o ? B() : D();
    for (var q in v) e(q) && (e(q).value = v[q]);
  }
  function XE(m) {
    if (!EN) return m;
    var q = /^“(.*)”还在线/.exec(m);
    return q
      ? '“' + q[1] + '” is still online. To switch phones, tap “New phone” under Manage on the big screen.'
      : {
          先填个名字: 'Enter your name first',
          '这个名字有人用了，换一个': 'That name is taken. Try another',
          '房间满了，最多 12 人': 'The room is full (12 players)',
          '这个房间进出的人太多了，请重新开房': 'Too many people have been through this room. Open a new one',
        }[m] || m;
  }
  var e = function (e) {
      return document.getElementById(e);
    },
    t = function (e) {
      return String(e).replace(/[&<>"']/g, function (e) {
        return '&#' + e.charCodeAt(0) + ';';
      });
    },
    n = [
      '#ff6b52',
      '#ffd84d',
      '#62b6ff',
      '#8fd65a',
      '#ff9ccf',
      '#f5f3ea',
      '#ffa24a',
      '#4fd8c0',
      '#b79bff',
      '#c98f63',
      '#a9b7bd',
      '#f0588f',
    ],
    a = function (e) {
      try {
        return localStorage.getItem(e);
      } catch (e) {
        return null;
      }
    },
    s = function (e, t) {
      try {
        null == t ? localStorage.removeItem(e) : localStorage.setItem(e, t);
      } catch (e) {}
    },
    i = location.pathname.replace(/^\/story/, '').split('/'),
    o = 'h' === i[1] ? 'host' : 'r' === i[1] ? 'phone' : 'home',
    l = (i[2] || '').toUpperCase();
  /^[A-Z]{4}$/.test(l) || (o = 'home');
  var r = null,
    c = null,
    d = 0,
    u = [],
    f = [],
    v = !1,
    p = '',
    h = 0,
    g = '',
    m = '',
    b = location.origin + '/story/r/' + l;
  function y(t, n) {
    ((e('bar').textContent = t),
      (e('bar').hidden = !t),
      clearTimeout(h),
      n &&
        (h = setTimeout(function () {
          e('bar').hidden = !0;
        }, n)));
  }
  function w(e, t) {
    e._h !== t && ((e._h = t), (e.innerHTML = t));
  }
  function x(e) {
    c && 1 === c.readyState
      ? c.send(JSON.stringify(e))
      : y(_('正在重新连接，稍等再点一次', 'Reconnecting. Wait a moment and tap again'), 3e3);
  }
  function k(e) {
    for (var t = 0; r && t < r.players.length; t++) if (r.players[t].id === e) return r.players[t];
    return { n: _('离开的人', 'Someone who left'), c: 10, sc: 0 };
  }
  function j(e) {
    return t(k(e).n);
  }
  function S(e) {
    return ' style="--c:' + n[k(e).c % 12] + '" ';
  }
  function O(e) {
    return e.map(j).join(_('、', ', '));
  }
  function q() {
    return r.players.filter(function (e) {
      return e.on;
    });
  }
  function M(e, t, n, a) {
    return '<button data-a="' + e + '" class="' + (n || '') + '" ' + (a || '') + '>' + t + '</button>';
  }
  function C(e) {
    return '<i class="dot"' + S(e) + '></i>';
  }
  function E(e) {
    return (
      1 +
      q().filter(function (t) {
        return t.sc > e.sc;
      }).length
    );
  }
  function L() {
    return (
      '<div>' +
      q()
        .slice()
        .sort(function (e, t) {
          return t.sc - e.sc;
        })
        .map(function (e) {
          return (
            '<div class="rank"><span class="soft">' +
            E(e) +
            '</span>' +
            C(e.id) +
            '<span class="cut">' +
            t(e.n) +
            '</span><b>' +
            e.sc +
            '</b></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function N() {
    if (!('home' === o || (c && c.readyState < 2))) {
      var t = (c = new WebSocket(location.origin.replace(/^http/, 'ws') + '/story/ws/' + l));
      ((t.onopen = function () {
        ((d = 0),
          t.send(
            JSON.stringify({
              t: 'hello',
              key: 'host' === o ? a('key-' + l) : null,
              token: 'phone' === o ? a('tok-' + l) : null,
            }),
          ));
      }),
        (t.onmessage = function (n) {
          if ('pong' !== n.data) {
            var i = JSON.parse(n.data);
            'state' === i.t
              ? ((r && e('bar').dataset.err) || y(''), (r = i), D())
              : 'token' === i.t
                ? (s('tok-' + l, i.token), s('last', l))
                : 'moved' === i.t
                  ? (s('tok-' + l, null),
                    y(
                      _(
                        '你的位置已转到另一台手机，或需要重新进入',
                        'Your seat moved to another phone, or you need to join again',
                      ),
                      6e3,
                    ))
                  : 'err' === i.t
                    ? ((e('bar').dataset.err = 1),
                      y(XE(i.m), 5e3),
                      setTimeout(function () {
                        delete e('bar').dataset.err;
                      }, 5e3))
                    : 'gone' === i.t &&
                      (s('tok-' + l, null),
                      s('key-' + l, null),
                      a('last') === l && s('last', null),
                      a('lasth') === l && s('lasth', null),
                      (t.onclose = null),
                      t.close(),
                      (o = 'home'),
                      B(
                        _('房间 ', 'Room ') +
                          l +
                          _(' 已经结束，或者号码不对。', ' has ended, or the code is wrong.'),
                      ));
          }
        }),
        (t.onclose = function () {
          c === t &&
            ((c = null),
            ++d > 1 && y(_('连接断了，正在重连…', 'Connection lost. Reconnecting…')),
            setTimeout(N, Math.min(500 * d, 4e3)));
        }));
    }
  }
  (LZ(),
    (document.body.className = 'host' === o ? 'host lobby' : 'phone'),
    setInterval(function () {
      c && 1 === c.readyState && c.send('ping');
    }, 15e3),
    document.addEventListener('visibilitychange', function () {
      document.hidden || 'home' === o || (c && 1 === c.readyState ? c.send('ping') : N(), T());
    }));
  function T() {
    navigator.wakeLock &&
      !document.hidden &&
      navigator.wakeLock.request('screen').then(
        function (e) {
          0;
        },
        function () {},
      );
  }
  function B(n) {
    ((document.body.className = 'phone'), (e('sky').hidden = !0));
    var s = a('last'),
      i = a('lasth');
    w(
      e('app'),
      _(
        '<div class="top"><div class="lt" style="--c:#ff6a4d"><svg viewBox="0 0 60 82"><use href="#lt"/></svg></div><div><h1>说书夜</h1><p class="soft">实体牌照常打，手机投票，大屏记分</p></div></div><div class="v">',
        '<div class="top"><div class="lt" style="--c:#ff6a4d"><svg viewBox="0 0 60 82"><use href="#lt"/></svg></div><div><h1>Story Night</h1><p class="soft">Real cards, votes by phone, scores on the big screen</p></div></div><div class="v">',
      ) +
        (n ? '<div class="note bad">' + t(n) + '</div>' : '') +
        (i ? M('goh:' + i, _('回到大屏 ', 'Back to big screen ') + t(i), 'big') : '') +
        (s ? M('gor:' + s, _('回到房间 ', 'Back to room ') + t(s), 'big') : '') +
        _('<h2>在投屏的电脑上</h2>', '<h2>On the big-screen computer</h2>') +
        M('new', _('开一个房间', 'Open a room'), 'go big') +
        _(
          '<h2>在自己的手机上</h2><form id="jf" class="v"><input id="jc" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="房间号" placeholder="四个字母的房间号"><button class="big">进入房间</button></form></div>',
          '<h2>On your phone</h2><form id="jf" class="v"><input id="jc" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="Room code" placeholder="Room code, 4 letters"><button class="big">Join room</button></form></div>',
        ),
    );
  }
  function Z() {
    var e = r.rules,
      t = !e.none && !e.cap,
      n = function (e, t, n) {
        return M(e, n, t ? 'on' : '', 'aria-pressed="' + t + '"');
      };
    return (
      '<div class="v" style="gap:10px"><div class="row">' +
      [
        [30, _('30 分', '30 pts')],
        [20, _('20 分', '20 pts')],
        [50, _('50 分', '50 pts')],
        [0, _('不限', 'No limit')],
      ]
        .map(function (e) {
          return n('target:' + e[0], r.target === e[0], e[1]);
        })
        .join('') +
      '</div><div class="row">' +
      n('ver:new', t, _('新版规则', 'New rules')) +
      n('ver:old', !t, _('旧版 Odyssey', 'Old Odyssey')) +
      n('two', e.two, _('每人可投两票', '2 votes')) +
      '</div><small>' +
      (t
        ? _(
            '新版：全中或全没中时，骗到的票不加分。',
            'New: if all or none guess right, votes for your card don’t score.',
          )
        : _(
            '旧版：骗到的票每轮都加分，最多 3 分。',
            'Old: votes for your card always score, up to 3 points.',
          )) +
      '</small></div>'
    );
  }
  function I() {
    if (!m && window.qrcode) {
      var e = qrcode(0, 'M');
      (e.addData(b), e.make(), (m = e.createSvgTag({ cellSize: 4, margin: 0, scalable: !0 })));
    }
    return m;
  }
  function P() {
    var a = 'lobby' === r.phase,
      s = '',
      i = q();
    if (
      ((document.body.className = 'host' + (a ? ' lobby' : '')),
      (e('sky').hidden = !1),
      (e('mng').hidden = !r.host || (a && !i.length)),
      (e('ttl').textContent = a
        ? _('说书夜', 'Story Night')
        : r.win
          ? O(r.win).replace(/&#(\d+);/g, function (e, t) {
              return String.fromCharCode(t);
            }) + (r.win.length > 1 ? _(' 并列获胜', ' tie for the win') : _(' 获胜', ' wins'))
          : _('第 ', 'Round ') + r.no + _(' 轮', '')),
      (e('sub').textContent = a
        ? i.length
          ? i.length + _(' 人进来了', ' joined')
          : _('等第一个人扫码', 'Waiting for the first scan')
        : r.target && !r.cont
          ? _('先到 ', 'First to ') + r.target + _(' 分', ' pts')
          : _('不限分数', 'No target score')),
      a)
    )
      s =
        '<div class="v"><div class="qr">' +
        (I() || '') +
        '<div class="code">' +
        l +
        _(
          '</div></div><p>手机相机扫码，填名字就进来。<br><small>也可以打开 ',
          '</div></div><p>Scan to join, then enter your name.<br><small>Or go to ',
        ) +
        t(location.host) +
        _('/story 输入房间号</small></p>', '/story</small></p>') +
        (r.host
          ? Z() +
            M(
              'start',
              i.length < 3
                ? _('至少 3 人才能开始', 'Need at least 3 players')
                : _('开始（', 'Start (') + i.length + _(' 人）', ' players)'),
              'go big',
              i.length < 3 ? 'disabled' : '',
            )
          : _(
              '<small>这台设备只能看。选规则和管理，请用开房间的那台电脑和浏览器。</small>',
              '<small>This device can only watch. To pick rules or manage, use the computer and browser that opened the room.</small>',
            )) +
        '</div>';
    else if (r.cur) {
      var o = r.cur,
        c = o.who.filter(function (e) {
          return o.done.indexOf(e) < 0;
        });
      s =
        '<div class="say"><div><h2>' +
        j(o.s) +
        _(' 来说书</h2><p>', ' is the storyteller</h2><p>') +
        (o.per > 1
          ? _('其他人各交两张牌，', 'Everyone else hands in two cards. ')
          : _('其他人各交一张牌，', 'Everyone else hands in one card. ')) +
        _('洗匀后从左到右摆成 1 到 ', 'Shuffle, lay them out left to right as 1 to ') +
        o.n +
        _(' 号，再用手机投票。</p></div>', ', then vote by phone.</p></div>') +
        (r.ctl
          ? M(
              'reveal',
              o.clash
                ? _('有人牌号填重了', 'Two people chose the same card')
                : c.length
                  ? _('还差 ', '') + c.length + _(' 人', ' to go')
                  : _('揭晓', 'Reveal'),
              'go',
              o.ready ? '' : 'disabled',
            )
          : '') +
        '<div class="wait">' +
        o.who
          .map(function (e) {
            var t = o.done.indexOf(e) >= 0;
            return (
              '<span class="' +
              (t ? 'ok' : '') +
              '"' +
              S(e) +
              '>' +
              j(e) +
              (t ? _(' 好了', ' ready') : k(e).live ? '' : _(' 离线', ' offline')) +
              '</span>'
            );
          })
          .join('') +
        '</div>' +
        (o.clash
          ? _(
              '<p style="grid-column:1/-1">有两个人把同一张牌当成了自己的，请看自己的手机。</p>',
              '<p style="grid-column:1/-1">Two people claimed the same card. Check your phones.</p>',
            )
          : '') +
        '</div>';
    } else if (r.last) {
      var d,
        u = r.last,
        f = u.own[u.s][0];
      for (s = '<div class="cards">', d = 1; d <= u.n; d++) {
        var v = u.who.filter(function (e) {
            return u.own[e].indexOf(d) >= 0;
          })[0],
          p = u.who.filter(function (e) {
            return u.votes[e].indexOf(d) >= 0;
          });
        s +=
          '<div class="card' +
          (d === f ? ' it' : '') +
          '" style="animation-delay:' +
          (d === f ? 0.12 * u.n + 0.5 : 0.12 * d) +
          's"><b>' +
          d +
          '</b><span class="who cut">' +
          (v ? j(v) + (d === f ? _(' 说书人', ' Storyteller') : '') : _('没人认领', 'Unclaimed')) +
          '</span>' +
          p
            .map(function (e) {
              return '<span class="chip">' + C(e) + '<span class="cut">' + j(e) + '</span></span>';
            })
            .join('') +
          '</div>';
      }
      s +=
        '</div><div class="row">' +
        (r.ctl
          ? r.win
            ? M('again', _('再来一局', 'Play again'), 'go') + M('cont', _('不停，继续玩', 'Keep playing'))
            : M('next', _('下一轮', 'Next round'), 'go')
          : '') +
        (r.ctl ? M('undo', _('撤回，重新投票', 'Undo and vote again')) : '') +
        '</div>';
    }
    (w(e('app'), s),
      (function () {
        var t = q(),
          a = Math.max(t.length, 1),
          s = 'lobby' === r.phase,
          i =
            r.target && !r.cont
              ? r.target
              : Math.max(
                  30,
                  10 *
                    Math.ceil(
                      Math.max.apply(
                        0,
                        t
                          .map(function (e) {
                            return e.sc;
                          })
                          .concat(0),
                      ) / 10,
                    ),
                );
        (e('field').style.setProperty('--w', 'calc(100cqw/' + Math.max(a, 4) + ' - 6px)'),
          w(
            e('marks'),
            s
              ? ''
              : [1, 2 / 3, 1 / 3]
                  .map(function (e) {
                    return (
                      '<i style="top:calc(' +
                      (1 - e) +
                      '*(100cqh - var(--lw)*1.37 - 28px) + var(--lw)*.64)"><span>' +
                      Math.round(i * e) +
                      '</span></i>'
                    );
                  })
                  .join(''),
          ));
        var o = {},
          l = r.cur ? r.cur.s : null;
        (t.forEach(function (t, c) {
          o[t.id] = 1;
          var d = document.querySelector('.lan[data-id="' + t.id + '"]');
          (d ||
            (((d = document.createElement('div')).className = 'lan'),
            (d.dataset.id = t.id),
            d.style.setProperty('--p', 0),
            (d.innerHTML =
              '<em></em><div class="body"><svg viewBox="0 0 60 82"><use href="#lt"/></svg><b></b></div><span class="cut"></span>'),
            e('field').append(d),
            d.offsetWidth),
            d.style.setProperty('--c', n[t.c % 12]),
            (d.style.left = ((c + 0.5) / a) * 100 + '%'),
            d.style.setProperty(
              '--p',
              s ? 0.12 + (((7 * c + 3) % 5) * 0.34) / 4 : Math.max(0, Math.min(1.04, t.sc / i)),
            ),
            d.classList.toggle('off', !t.live),
            (d.querySelector('b').textContent = s ? '' : t.sc),
            (d.querySelector('.cut').textContent = t.n));
          var u = r.last
            ? t.id in r.last.pts
              ? '+' + r.last.pts[t.id]
              : ''
            : t.id === l
              ? _('说书人', 'Storyteller')
              : '';
          ((d.querySelector('em').textContent = u), (d.querySelector('em').hidden = !u));
        }),
          document.querySelectorAll('.lan').forEach(function (e) {
            o[e.dataset.id] || e.remove();
          }));
      })(),
      e('dlg').open && A());
  }
  function A() {
    w(
      e('dlgin'),
      _(
        '<div class="v"><div class="row" style="justify-content:space-between"><h2>管理</h2>',
        '<div class="v"><div class="row" style="justify-content:space-between"><h2>Manage</h2>',
      ) +
        M('close', _('关闭', 'Close')) +
        '</div><div class="row" style="flex-wrap:nowrap;align-items:center"><div class="qr" style="width:132px;flex:none;padding:10px">' +
        I() +
        _(
          '</div><p>中途加入或回来都扫这个码，房间号 ',
          '</div><p>Scan this to join late or come back. Room code ',
        ) +
        l +
        _(
          '。<br><small>同一台手机会自动回到原位。换了手机，进去点自己的名字。</small></p></div><h3>规则</h3>',
          '.<br><small>The same phone returns to its seat. On a new phone, tap your name after joining.</small></p></div><h3>Rules</h3>',
        ) +
        Z() +
        _(
          '<small>中途改规则，会重新计算打完的每一轮。</small><div>',
          '<small>Changing rules mid-game rescores every finished round.</small><div>',
        ) +
        q()
          .map(function (e) {
            return (
              '<div class="man"><span class="chip">' +
              C(e.id) +
              '<b class="cut">' +
              t(e.n) +
              '</b><span class="soft">' +
              e.sc +
              _(' 分', ' pts') +
              (e.live ? '' : _('，离线', ', offline')) +
              '</span></span><span class="row">' +
              M('adj:' + e.id + ':-1', '−1') +
              M('adj:' + e.id + ':1', '+1') +
              '</span><span class="row" style="grid-column:1/-1">' +
              (r.cur && r.cur.s !== e.id ? M('teller:' + e.id, _('改由他说书', 'Make storyteller')) : '') +
              M('free:' + e.id, _('换手机', 'New phone')) +
              M(
                'kick:' + e.id,
                g === 'kick:' + e.id ? _('再点一次移出', 'Tap again to remove') : _('移出', 'Remove'),
              ) +
              '</span></div>'
            );
          })
          .join('') +
        '</div>' +
        M(
          'again',
          'again' === g
            ? _('再点一次，清空分数回到大厅', 'Tap again to clear scores')
            : _('清空分数，重新开局', 'Clear scores and restart'),
        ) +
        '</div>',
    );
  }
  function H(e, t, n, a) {
    var s,
      i = '<div class="grid">';
    for (s = 1; s <= r.cur.n; s++)
      i += M(
        e + ':' + s,
        s,
        t.indexOf(s) >= 0 ? a : '',
        (n.indexOf(s) >= 0 ? 'disabled ' : '') + 'aria-pressed="' + (t.indexOf(s) >= 0) + '"',
      );
    return i + '</div>';
  }
  function D() {
    r &&
      ('host' === o
        ? P()
        : (function () {
            var n = r.me && k(r.me),
              a = '';
            if (((document.body.className = 'phone'), (e('sky').hidden = !0), !n || !n.on)) {
              var s = r.players.filter(function (e) {
                return !e.live || !e.on;
              });
              return (
                w(
                  e('app'),
                  _(
                    '<div class="top"><div class="lt" style="--c:#ff6a4d"><svg viewBox="0 0 60 82"><use href="#lt"/></svg></div><div><h1>说书夜</h1><p class="soft">房间 ',
                    '<div class="top"><div class="lt" style="--c:#ff6a4d"><svg viewBox="0 0 60 82"><use href="#lt"/></svg></div><div><h1>Story Night</h1><p class="soft">Room ',
                  ) +
                    l +
                    _(
                      '</p></div></div><div class="v"><form id="nf" class="v"><label for="nm"><h2>你叫什么？</h2></label><input id="nm" maxlength="12" autocomplete="off" placeholder="名字" value="',
                      '</p></div></div><div class="v"><form id="nf" class="v"><label for="nm"><h2>What’s your name?</h2></label><input id="nm" maxlength="12" autocomplete="off" placeholder="Name" value="',
                    ) +
                    t(n ? n.n : '') +
                    _(
                      '"><button class="go big">进入房间</button></form></div><div class="v" id="bk" style="margin-top:28px"></div>',
                      '"><button class="go big">Join room</button></form></div><div class="v" id="bk" style="margin-top:28px"></div>',
                    ),
                ),
                void w(
                  e('bk'),
                  s.length
                    ? _(
                        '<h3>刚才掉线了？点自己的名字回来</h3><div class="row">',
                        '<h3>Dropped out? Tap your name to return</h3><div class="row">',
                      ) +
                        s
                          .map(function (e) {
                            return M(
                              'back:' + e.id,
                              C(e.id) +
                                t(e.n) +
                                '<span class="soft">' +
                                e.sc +
                                _(' 分</span>', ' pts</span>'),
                              'chip',
                            );
                          })
                          .join('') +
                        '</div>'
                    : '',
                )
              );
            }
            var i = r.no + '/' + (r.cur ? r.cur.s + '/' + r.cur.n : r.phase);
            if (
              (i !== p &&
                ((p = i),
                (u = r.mine ? r.mine.own.slice() : []),
                (f = r.mine ? r.mine.votes.slice() : []),
                (v = !1),
                scrollTo(0, 0)),
              (a =
                '<div class="top"><div class="lt"' +
                S(n.id) +
                '><svg viewBox="0 0 60 82"><use href="#lt"/></svg><b>' +
                n.sc +
                '</b></div><div style="flex:1"><h2 class="cut">' +
                t(n.n) +
                '</h2><p class="soft">' +
                ('lobby' === r.phase
                  ? _('房间 ', 'Room ') + l
                  : _('第 ', 'Round ') + r.no + _(' 轮，第 ', ', place ') + E(n) + _(' 名', '')) +
                '</p></div></div><div class="v">'),
              'lobby' === r.phase)
            )
              a +=
                _(
                  '<h2>进来了，看大屏</h2><p class="soft">不小心退出也没关系，重新扫码就会回到这里。</p>',
                  '<h2>You’re in. Watch the big screen</h2><p class="soft">If you leave by accident, scan again to come back here.</p>',
                ) +
                (r.ctl
                  ? M(
                      'start',
                      q().length < 3
                        ? _('至少 3 人才能开始', 'Need at least 3 players')
                        : _('人齐了，开始（', 'Everyone’s in, start (') +
                            q().length +
                            _(' 人）', ' players)'),
                      'go big',
                      q().length < 3 ? 'disabled' : '',
                    ) + Z()
                  : _('<p>等 ', '<p>Waiting for ') +
                    t(q()[0].n) +
                    _(
                      ' 或大屏点开始。</p><p class="soft">',
                      ' or the big screen to start.</p><p class="soft">',
                    ) +
                    (r.target
                      ? _('先到 ', 'First to ') + r.target + _(' 分', ' pts')
                      : _('不限分数', 'No target score')) +
                    _('，', ', ') +
                    (r.rules.none || r.rules.cap
                      ? _('旧版 Odyssey 规则', 'Old Odyssey rules')
                      : _('新版规则', 'New rules')) +
                    (r.rules.two ? _('，每人可投两票', ', 2 votes each') : '') +
                    '</p>') +
                L();
            else if (r.cur) {
              var o = r.cur,
                c = o.s === n.id,
                d = o.who.indexOf(n.id) >= 0,
                h = c ? 1 : o.per,
                m = r.rules.two ? 2 : 1;
              if (d)
                if (!r.mine || r.mine.bad || v) {
                  var b = u.length === h && (c || f.length > 0);
                  a +=
                    (r.mine && r.mine.bad
                      ? _(
                          '<div class="note bad">你和别人填了同一张牌，请再核对自己的牌号。</div>',
                          '<div class="note bad">You and someone else chose the same card. Check your card number.</div>',
                        )
                      : '') +
                    (c
                      ? _(
                          '<div><h2>这轮你说书</h2><p class="soft">说一句线索，收齐牌洗匀，从左到右摆成 1 到 ',
                          '<div><h2>You’re the storyteller</h2><p class="soft">Give a clue, collect and shuffle the cards, then lay them out left to right as 1 to ',
                        ) +
                        o.n +
                        _(' 号。</p></div>', '.</p></div>')
                      : '') +
                    '<div><h3>' +
                    (h > 1
                      ? _('你自己的两张牌是几号？', 'Which two cards are yours?')
                      : _('你自己的牌是几号？', 'Which card is yours?')) +
                    '</h3>' +
                    (c
                      ? ''
                      : _(
                          '<small>等牌摆好再选，别让旁边的人看到。</small>',
                          '<small>Wait until the cards are laid out, and don’t let anyone see.</small>',
                        )) +
                    '</div>' +
                    H('own', u, [], 'on') +
                    (c
                      ? ''
                      : _('<div><h3>哪张是 ', '<div><h3>Which card is ') +
                        j(o.s) +
                        _(' 的牌？</h3>', '’s?</h3>') +
                        (m > 1
                          ? _(
                              '<small>最多选两张。只选一张且猜中，多得 1 分。</small>',
                              '<small>Pick up to two. One pick that’s right scores 1 extra point.</small>',
                            )
                          : '') +
                        '</div>' +
                        H('vote', f, u, 'vote')) +
                    M(
                      'put',
                      b
                        ? c
                          ? _('就是这张', 'That’s my card')
                          : _('投票', 'Vote')
                        : u.length < h
                          ? _('先选自己的牌', 'Pick your own card first')
                          : _('再选要投的牌', 'Now pick a card to vote for'),
                      'go big',
                      b ? '' : 'disabled',
                    );
                } else {
                  var y = o.who.filter(function (e) {
                    return o.done.indexOf(e) < 0;
                  });
                  a +=
                    '<h2>' +
                    (c ? _('记下了', 'Saved') : _('投好了', 'Vote sent')) +
                    _('</h2><div class="note"><span>你的牌：', '</h2><div class="note"><span>Your card: ') +
                    r.mine.own.join(_('、', ', ')) +
                    _(' 号</span>', '</span>') +
                    (c
                      ? ''
                      : _('<span>你投的：', '<span>You voted for: ') +
                        r.mine.votes.join(_('、', ', ')) +
                        _(' 号</span>', '</span>')) +
                    '</div>' +
                    (y.length
                      ? _('<p class="soft">还在等 ', '<p class="soft">Still waiting for ') + O(y) + '</p>'
                      : o.clash
                        ? _(
                            '<p>有两个人填了同一张牌，等他们改好。</p>',
                            '<p>Two people chose the same card. Waiting for them to fix it.</p>',
                          )
                        : r.ctl
                          ? ''
                          : _(
                              '<p class="soft">都投完了，等 ',
                              '<p class="soft">All votes are in. Waiting for ',
                            ) +
                            j(o.s) +
                            _(' 揭晓。</p>', ' to reveal.</p>')) +
                    (r.ctl ? M('reveal', _('揭晓', 'Reveal'), 'go big', o.ready ? '' : 'disabled') : '') +
                    M('edit', _('改一下', 'Change'), 'big');
                }
              else
                a += _(
                  '<h2>下一轮算你一个</h2><p class="soft">这一轮已经发牌了，先看大家玩。</p>',
                  '<h2>You’re in from the next round</h2><p class="soft">This round has started, so watch for now.</p>',
                );
            } else if (r.last) {
              var x = r.last,
                N = x.own[x.s][0],
                T = x.pts[n.id];
              if ((r.win && (a += '<h2>' + O(r.win) + _(' 获胜</h2>', ' wins</h2>')), void 0 === T))
                a += _('<p>这一轮你没参加。</p>', '<p>You sat this round out.</p>');
              else {
                if (
                  ((a +=
                    '<div class="score">+' +
                    T +
                    '</div><div class="note"><span>' +
                    (x.s === n.id
                      ? _('你的牌是 ', 'Your card was ') +
                        N +
                        _(' 号，', ', ') +
                        x.who.filter(function (e) {
                          return x.votes[e].indexOf(N) >= 0;
                        }).length +
                        _(' 人猜中', ' guessed it')
                      : j(x.s) +
                        _(' 的牌是 ', '’s card was ') +
                        N +
                        _(' 号，', ', ') +
                        (x.votes[n.id].indexOf(N) >= 0
                          ? _('你猜中了', 'you got it')
                          : _('你投了 ', 'you voted for ') +
                            x.votes[n.id].join(_('、', ', ')) +
                            _(' 号', ''))) +
                    '</span>'),
                  x.s !== n.id)
                ) {
                  var B = x.who.filter(function (e) {
                    return x.votes[e].some(function (e) {
                      return x.own[n.id].indexOf(e) >= 0;
                    });
                  });
                  B.length && (a += _('<span>投给你的：', '<span>Voted for yours: ') + O(B) + '</span>');
                }
                a += '</div>';
              }
              ((a += r.ctl
                ? (r.win
                    ? M('again', _('再来一局', 'Play again'), 'go big') +
                      M('cont', _('不停，继续玩', 'Keep playing'), 'big')
                    : M('next', _('下一轮', 'Next round'), 'go big')) +
                  M('undo', _('撤回，重新投票', 'Undo and vote again'), 'big')
                : _('<p class="soft">等 ', '<p class="soft">Waiting for ') +
                  j(x.s) +
                  _(' 开下一轮。</p>', ' to start the next round.</p>')),
                (a += L()));
            }
            w(
              e('app'),
              a +
                '</div>' +
                ('lobby' === r.phase
                  ? '<p style="margin-top:28px">' +
                    M(
                      'leave',
                      'leave' === g ? _('再点一次退出', 'Tap again to leave') : _('退出房间', 'Leave room'),
                    ) +
                    '</p>'
                  : ''),
            );
          })());
  }
  function z(e, t, n) {
    var a = e.indexOf(t);
    if (a >= 0) e.splice(a, 1);
    else for (e.push(t); e.length > n;) e.shift();
  }
  if (
    (document.addEventListener('click', function (t) {
      var n = t.target.closest('[data-a]');
      if (n && !n.disabled) {
        var a = n.dataset.a.split(':'),
          i = a[0],
          o = n.dataset.a,
          l = g;
        if ('lang' === i) return LS();
        if (((g = ''), 'new' === i))
          return (
            (n.disabled = !0),
            void fetch('/story/api/new', { method: 'POST' })
              .then(function (e) {
                return e.json();
              })
              .then(
                function (e) {
                  (s('key-' + e.code, e.key), s('lasth', e.code), (location.href = '/story/h/' + e.code));
                },
                function () {
                  ((n.disabled = !1), y(_('没开成，再试一次', 'That didn’t work. Try again'), 3e3));
                },
              )
          );
        if ('goh' !== i)
          if ('gor' !== i) {
            if ('manage' === i) return (A(), e('dlg').showModal(), void T());
            if ('close' !== i) {
              if ('own' === i) {
                var c = r.cur;
                (z(u, +a[1], c.s === r.me ? 1 : c.per),
                  (f = f.filter(function (e) {
                    return u.indexOf(e) < 0;
                  })));
              } else
                'vote' === i
                  ? z(f, +a[1], r.rules.two ? 2 : 1)
                  : 'edit' === i
                    ? (v = !0)
                    : 'put' === i
                      ? (x({ t: 'put', own: u, votes: f }), (v = !1))
                      : 'target' === i
                        ? x({ t: 'set', target: +a[1] })
                        : 'ver' === i
                          ? x({ t: 'set', none: 'old' === a[1], cap: 'old' === a[1] })
                          : 'two' === i
                            ? x({ t: 'set', two: !r.rules.two })
                            : 'adj' === i
                              ? x({ t: 'adj', id: a[1], by: +a[2] })
                              : 'back' === i
                                ? x({ t: 'join', name: k(a[1]).n })
                                : ('kick' !== i && 'leave' !== i && ('again' !== i || r.win)) || l === o
                                  ? ('start' === i && T(),
                                    x({ t: i, id: a[1] }),
                                    'again' === i && e('dlg').open && e('dlg').close())
                                  : (g = o);
              D();
            } else e('dlg').close();
          } else location.href = '/story/r/' + a[1];
        else location.href = '/story/h/' + a[1];
      }
    }),
    document.addEventListener('submit', function (t) {
      if ((t.preventDefault(), 'jf' === t.target.id)) {
        var n = e('jc').value.trim().toUpperCase();
        /^[A-Z]{4}$/.test(n)
          ? (location.href = '/story/r/' + n)
          : y(_('房间号是四个字母', 'The room code is 4 letters'), 3e3);
      }
      'nf' === t.target.id && x({ t: 'join', name: e('nm').value });
    }),
    'home' === o)
  )
    B();
  else {
    if ('host' === o) {
      var J = document.createElement('script');
      ((J.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js'),
        (J.integrity = 'sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA'),
        (J.crossOrigin = 'anonymous'),
        (J.onload = D),
        document.head.append(J));
    }
    (w(
      e('app'),
      _(
        '<p class="soft" style="padding:24px 0">正在进入房间 ',
        '<p class="soft" style="padding:24px 0">Joining room ',
      ) +
        l +
        '…</p>',
    ),
      N());
  }
})();
