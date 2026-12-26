// 《汪汪小精靈 學習小伙伴》🃏 找一組（v3.49.0，益智挑戰）
// 桌上有很多張卡，每張卡有好幾種「特徵」：顏色、形狀、數量（＋花紋）。
// 找出 3 張卡，讓「每一種特徵」都是「三張全部一樣」或「三張全部不一樣」，就是一組。
//   例：紅●、紅●●、紅●●● → 顏色都一樣、形狀都一樣、數量都不一樣 → 是一組！
//   選錯會告訴你是哪一種特徵不對（例如「顏色：兩張一樣、一張不一樣」）。
// 桌上一定至少有一組（發牌時會檢查）。找到一組，那 3 張會換新的。
(function () {
  'use strict';

  const LEVELS = [
    { id: 'sg3', attrs: 3, board: 9, goal: 4, name: '三種特徵', short: '🃏 三種特徵', desc: '顏色、形狀、數量，找出 4 組', stars: 2, xp: 6, per: 2 },
    { id: 'sg4', attrs: 4, board: 12, goal: 5, name: '四種特徵', short: '🃏 四種特徵', desc: '再加上花紋，找出 5 組', stars: 3, xp: 12, per: 2 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const COLORS = ['#e23b3b', '#1f9d55', '#7c3aed'];
  const COLOR_NAMES = ['紅色', '綠色', '紫色'];
  const SHAPE_NAMES = ['圓形', '三角形', '方形'];
  const FILL_NAMES = ['塗滿', '條紋', '空心'];
  const ATTR_NAMES = ['顏色', '形狀', '數量', '花紋'];

  // 卡片＝[顏色, 形狀, 數量-1, 花紋]，每項 0～2
  function deck(attrs) {
    const out = [];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) {
      if (attrs === 3) out.push([a, b, c, 0]);
      else for (let d = 0; d < 3; d++) out.push([a, b, c, d]);
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  // 這 3 張是不是一組；不是的話回傳哪一種特徵不對
  function check(a, b, c, attrs) {
    const bad = [];
    for (let k = 0; k < attrs; k++) {
      const same = a[k] === b[k] && b[k] === c[k];
      const diff = a[k] !== b[k] && b[k] !== c[k] && a[k] !== c[k];
      if (!same && !diff) bad.push(k);
    }
    return bad;
  }
  function findSets(cards, attrs) {
    const out = [];
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) for (let k = j + 1; k < cards.length; k++) {
      if (!check(cards[i], cards[j], cards[k], attrs).length) out.push([i, j, k]);
    }
    return out;
  }
  const same = (x, y) => x.join() === y.join();

  let ctx = null;
  let g = null;   // { lv, deck, cards, sel:[], found, wrong, hints, hintShown, hint, started, done, result, msg }

  function draw(n) {
    const out = [];
    while (out.length < n) {
      if (!g.deck.length) g.deck = deck(g.lv.attrs).filter(c => !g.cards.some(x => x && same(x, c)) && !out.some(x => same(x, c)));
      out.push(g.deck.pop());
    }
    return out;
  }
  // 確保桌上至少有一組（沒有的話換掉幾張再試）
  function ensureSet() {
    let guard = 0;
    while (!findSets(g.cards, g.lv.attrs).length && guard++ < 200) {
      const i = Math.floor(Math.random() * g.cards.length);
      g.deck.unshift(g.cards[i]);
      g.cards[i] = null;
      g.cards[i] = draw(1)[0];
    }
  }
  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    g = { lv, deck: deck(lv.attrs), cards: [], sel: [], found: 0, wrong: 0, hints: 0, hintShown: false, hint: -1, started: 0, done: false, result: null, msg: '', last: [] };
    g.cards = draw(lv.board);
    ensureSet();
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  // ── 卡片圖案 ──
  function shapeSvg(shape, fill, color, cx, cy, r, pid) {
    const f = fill === 0 ? color : fill === 1 ? `url(#${pid})` : 'none';
    const st = `fill="${f}" stroke="${color}" stroke-width="3"`;
    if (shape === 0) return `<circle cx="${cx}" cy="${cy}" r="${r}" ${st}/>`;
    if (shape === 1) return `<polygon points="${cx},${cy - r} ${cx + r * 1.05},${cy + r * 0.8} ${cx - r * 1.05},${cy + r * 0.8}" ${st} stroke-linejoin="round"/>`;
    return `<rect x="${cx - r * 0.85}" y="${cy - r * 0.85}" width="${r * 1.7}" height="${r * 1.7}" rx="3" ${st}/>`;
  }
  let pidN = 0;
  function cardSvg(c) {
    const [col, shp, cnt, fill] = c;
    const color = COLORS[col], pid = 'sgp' + (pidN++);
    const n = cnt + 1, r = 13, gap = 34;
    const x0 = 50 - (n - 1) * gap / 2;
    let body = '';
    for (let i = 0; i < n; i++) body += shapeSvg(shp, fill, color, x0 + i * gap, 32, r, pid);
    return `<svg viewBox="0 0 100 64" aria-hidden="true"><defs><pattern id="${pid}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="2" fill="${color}"/></pattern></defs>${body}</svg>`;
  }
  function cardName(c, attrs) {
    return `${COLOR_NAMES[c[0]]}${c[2] + 1}個${SHAPE_NAMES[c[1]]}${attrs > 3 ? '（' + FILL_NAMES[c[3]] + '）' : ''}`;
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-sg="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    const ex = [[0, 0, 0, 0], [0, 0, 1, 0], [0, 0, 2, 0]];
    return `
      <h3 class="pz-h3">🃏 找一組</h3>
      <p class="section-sub" style="margin-top:0;">找出 <b>3 張卡</b>，讓每一種特徵（顏色、形狀、數量…）都是<b>「三張全部一樣」</b>或<b>「三張全部不一樣」</b>。
        只要有一種是「兩張一樣、一張不一樣」，就不是一組。</p>
      <div class="sg-example">${ex.map(c => `<span class="sg-card mini">${cardSvg(c)}</span>`).join('')}<span class="sg-ex-note">✅ 顏色都一樣、形狀都一樣、數量都不一樣 → 是一組！</span></div>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    return `
      <div class="card-box pz-play sg-play">
        <div class="pz-top">
          <b class="pz-title">🃏 找一組：${ctx.esc(g.lv.name)}</b>
          <span class="pz-stat">⏱ <span id="sgTime">0 秒</span></span>
          <span class="pz-stat">✅ <span id="sgFound">0</span> / ${g.lv.goal} 組</span>
          <button class="btn btn-soft pz-quit" id="sgQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="sgMsg"></div>
        <div class="sg-board${g.lv.board > 9 ? ' wide' : ''}" id="sgBoard"></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="sgClear">✖ 取消選取</button>
          <button class="btn btn-soft" id="sgHint">💡 提示</button>
        </div>
        <div class="pz-result" id="sgResult" hidden></div>
      </div>`;
  }
  function paint() {
    const board = ctx.pane && ctx.pane.querySelector('#sgBoard');
    if (!board || !g) return;
    board.innerHTML = g.cards.map((c, i) => `<button class="sg-card${g.sel.includes(i) ? ' sel' : ''}${g.hint === i ? ' hint' : ''}${g.last.includes(i) ? ' new' : ''}" data-i="${i}" aria-label="${cardName(c, g.lv.attrs)}" ${g.done ? 'disabled' : ''}>${cardSvg(c)}</button>`).join('');
    const f = ctx.pane.querySelector('#sgFound'); if (f) f.textContent = g.found;
    const c = ctx.pane.querySelector('#sgClear'); if (c) c.disabled = g.done || !g.sel.length;
    const h = ctx.pane.querySelector('#sgHint'); if (h) { if (g.done) h.disabled = true; else window.PuppyHint.label('sgHint', g, HINT_MAX); }
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#sgMsg');
    if (!m) return;
    m.textContent = t || (g && g.sel.length ? `已選 ${g.sel.length} 張，再選 ${3 - g.sel.length} 張。` : '點 3 張你覺得是一組的卡。');
    m.className = 'pz-msg' + (cls || (t && (t.startsWith('❌') || t.startsWith('💡')) ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#sgTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    pane.querySelector('#sgBoard').addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
    pane.querySelector('#sgClear').addEventListener('click', () => { g.sel = []; g.msg = ''; paint(); });
    pane.querySelector('#sgHint').addEventListener('click', () => hint());
    pane.querySelector('#sgQuit').addEventListener('click', async () => { if (g.found && !g.done && !await PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function pick(i) {
    if (!g || g.done || i < 0 || i >= g.cards.length) return false;
    if (!g.started) g.started = Date.now();
    g.last = [];
    if (g.sel.includes(i)) { g.sel = g.sel.filter(x => x !== i); g.msg = ''; paint(); return true; }
    g.sel.push(i);
    g.msg = '';
    if (g.sel.length < 3) { paint(); return true; }
    const [a, b, c] = g.sel.map(k => g.cards[k]);
    const bad = check(a, b, c, g.lv.attrs);
    if (bad.length) {
      g.wrong++;
      g.msg = '❌ 不是一組：' + bad.map(k => `${ATTR_NAMES[k]}是「兩張一樣、一張不一樣」`).join('；') + '。';
      g.sel = [];
      paint();
      return false;
    }
    g.found++;
    const picked = g.sel.slice();
    g.sel = []; g.hint = -1; g.hintShown = false;
    if (g.found >= g.lv.goal) { paint(); finish(); return true; }
    const fresh = draw(3);
    picked.forEach((k, n) => { g.cards[k] = fresh[n]; });
    ensureSet();
    g.last = picked;
    g.msg = `🎉 找到一組！還要 ${g.lv.goal - g.found} 組。`;
    paint();
    return true;
  }
  const HINT_MAX = 2;   // v3.64.1：一局最多 2 次（同一組再看一次不算）
  function hint() {
    if (!g || g.done || g.hintShown) return;
    const no = window.PuppyHint.why(g, HINT_MAX);
    if (no) { g.msg = no; paint(); return; }
    const sets = findSets(g.cards, g.lv.attrs);
    if (!sets.length) return;
    if (!g.hintShown) { g.hints++; g.hintShown = true; window.PuppyHint.used(g); }
    g.hint = sets[0][0];
    g.sel = [];
    g.msg = `💡 發亮的那一張卡，和另外兩張可以湊成一組。（桌上現在有 ${sets.length} 組）`;
    paint();
  }
  function finish() {
    g.done = true; g.endAt = Date.now(); paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = Math.max(1, g.lv.stars - g.hints - (g.wrong >= 3 ? 1 : 0));
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.wrong);
    g.result = Object.assign({ sec }, r);
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#sgResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 ${g.lv.goal} 組全部找到了！</div>
      <div class="ty-result-grid">
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${g.wrong}</b><span>選錯幾次</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.stars && r.stars < g.lv.stars ? '（少用提示、少選錯會更多）' : ''}</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="sgHome">🏠 回益智選單</button><button class="btn btn-orange" id="sgAgain">🔁 再玩一次</button></div>`;
    box.querySelector('#sgHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#sgAgain').addEventListener('click', () => start(g.lv.id));
    say('🎉 完成！', ' ');
  }

  let ticker = 0;
  const api = {
    attach(c) {
      ctx = c;
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-sg]').forEach(b => b.addEventListener('click', () => start(b.dataset.sg)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { deck, check, findSets, start, pick, game: () => g, BY_ID }
  };
  window.PuppySet = api;
})();
