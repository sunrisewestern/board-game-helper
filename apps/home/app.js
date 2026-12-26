{
  const $ = (i) => document.getElementById(i);
  const W =
    '火锅 hot_pot,间谍猫 spy_cat r,灯塔 lighthouse,摸鱼 slacking_off,月亮 moon b,剧透 spoiler,香菜 cilantro b,水豚 capybara,刺客 assassin x,珍珠 pearl,企鹅 penguin r,密码 password,风筝 kite,前任 ex n,城堡 castle b'
      .split(',')
      .map((x) =>
        x
          .replace('_', '#')
          .split(' ')
          .map((y) => y.replace('#', ' ')),
      );
  const C = {
    r: ['#6a1010', '#fff'],
    b: ['#0b2760', '#fff'],
    x: ['#0c0c0e', '#fff'],
    n: ['#d8c7a3', '#4b3d1e'],
  };
  $('k').innerHTML = W.map(([w, en, t], i) => {
    const [f, c] = C[t] || ['#fff', '#19191e'],
      x = 62 + (i % 5) * 98,
      y = 74 + ((i / 5) | 0) * 68;
    return `<g transform="translate(${x} ${y})"><rect width="88" height="58" rx="6" fill="${f}" ${t ? 'stroke="#fff" stroke-opacity=".45"' : ''}/><text x="44" y="29" text-anchor="middle" font-size="21" font-weight="700" fill="${c}">${w}</text><text x="44" y="47" text-anchor="middle" font-size="13" font-weight="700" fill="${c}">${en}</text></g>`;
  }).join('');
  $('h').innerHTML = [
    [108, 9, '#e8432e'],
    [176, 14, '#6a43c6'],
    [244, 6, '#1f8a56'],
    [312, 17, '#4a4353'],
    [380, 11, '#f2b61d'],
    [448, 4, '#e8432e'],
  ]
    .map(([x, n, c], i) =>
      Array.from(
        { length: n },
        (_, j) =>
          `<use href="#q" x="${x + ((j * 7 + i * 3) % 5) - 2}" y="${290 - j * 13.2 + (i % 2) * 14}" color="${c}"/>`,
      ).join(''),
    )
    .join('');
  let en =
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
  const X = [...document.querySelectorAll('[data-en]')].map((x) => [x, x.textContent]);
  const show = () => {
    document.documentElement.lang = en ? 'en' : 'zh-CN';
    document.title = en ? 'Game night' : '今晚玩什么';
    X.forEach(([x, z]) => (x.textContent = en ? x.dataset.en : z));
    $('c').placeholder = en ? 'Room code, 4 letters' : '房间号，四个字母';
    $('e').textContent = '';
    $('c2').placeholder = en ? 'Table code, 4 letters' : '桌号，四个字母';
    $('e2').textContent = '';
    $('lg').textContent = en ? '中文' : 'EN';
  };
  $('lg').onclick = () => {
    en = !en;
    try {
      localStorage.setItem('lang', en ? 'en' : 'zh');
    } catch (e) {}
    show();
  };
  show();
  $('f').onsubmit = (e) => {
    e.preventDefault();
    const c = $('c').value.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) location.href = '/story/r/' + c;
    else
      $('e').textContent = en
        ? 'The room code is 4 letters, under the QR code on the big screen'
        : '房间号是四个字母，在大屏的二维码下面';
  };
  $('f2').onsubmit = (e) => {
    e.preventDefault();
    const c = $('c2').value.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) location.href = '/holdem/r/' + c;
    else
      $('e2').textContent = en
        ? 'The table code is 4 letters, under the QR code on the big screen'
        : '桌号是四个字母，在大屏的二维码下面';
  };
}
