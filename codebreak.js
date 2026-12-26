// 《汪汪小精靈 學習小伙伴》🔐 密碼破解王（v3.48.0，益智挑戰）
// 電腦藏一組密碼，學生猜，看提示一步一步推理出來。
//   ・顏色密碼（低年級）：3 格、4 種顏色不重複，每一格直接告訴你「對／有這個顏色但位置不對／沒有」
//   ・猜數字 3 位數、4 位數（1A2B）：數字不重複，只告訴你「幾 A 幾 B」
//       A＝數字對、位置也對；B＝有這個數字，但位置不對
//   ・猜越少次，星星越多；次數用完就公布答案（沒有獎勵，可以再挑戰）
//   ・下面有「刪去法小筆記」：點數字可以標記「一定沒有 ✗／一定有 ○」，幫自己記線索
(function () {
  'use strict';

  const COLORS = [
    { k: 'r', name: '紅', css: '#ef4444' }, { k: 'y', name: '黃', css: '#facc15' },
    { k: 'g', name: '綠', css: '#22c55e' }, { k: 'b', name: '藍', css: '#3b82f6' },
    { k: 'p', name: '紫', css: '#a855f7' }, { k: 'o', name: '橘', css: '#fb923c' }
  ];
  // full：猜幾次以內拿全部星星；每多 step 次少 1 顆（最少 1 顆）
  const LEVELS = [
    { id: 'cbc3', mode: 'color', len: 3, ncol: 4, max: 8, full: 4, step: 2, name: '顏色密碼', short: '🎨 顏色密碼', desc: '3 格、4 種顏色，每格都有提示', stars: 2, xp: 6, per: 2 },
    { id: 'cbc4', mode: 'color', len: 4, ncol: 6, max: 10, full: 5, step: 2, name: '顏色密碼進階', short: '🎨 顏色進階', desc: '4 格、6 種顏色，每格都有提示', stars: 3, xp: 10, per: 2 },
    { id: 'cbn3', mode: 'num', len: 3, max: 10, full: 6, step: 2, name: '猜數字 3 位數', short: '🔢 3 位數', desc: '1A2B，只說幾 A 幾 B', stars: 3, xp: 12, per: 2 },
    { id: 'cbn4', mode: 'num', len: 4, max: 12, full: 7, step: 2, name: '猜數字 4 位數', short: '🔢 4 位數', desc: '1A2B 經典版，高手挑戰', stars: 5, xp: 20, per: 2 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });

  let ctx = null;
  let g = null;   // { lv, secret:[], cur:[], guesses:[{g:[], a, b, marks:[]}], notes:{}, started, done, won, result }

  // 從 pool 隨機抽 n 個不重複
  function pickDistinct(pool, n) {
    const a = pool.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n);
  }
  function symbols(lv) {
    return lv.mode === 'color' ? COLORS.slice(0, lv.ncol).map(c => c.k) : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  }
  // 幾 A 幾 B
  function score(secret, guess) {
    let a = 0, b = 0;
    guess.forEach((v, i) => { if (secret[i] === v) a++; else if (secret.includes(v)) b++; });
    return { a, b };
  }
  // 每一格的提示（顏色模式）：ok＝對、near＝有這個但位置不對、no＝沒有
  function marks(secret, guess) {
    return guess.map((v, i) => (secret[i] === v ? 'ok' : secret.includes(v) ? 'near' : 'no'));
  }
  // 照猜的次數算星星（猜中才有）
  function starsFor(lv, n) {
    if (n <= lv.full) return lv.stars;
    return Math.max(1, lv.stars - Math.ceil((n - lv.full) / lv.step));
  }
  // 照目前所有線索，還有幾種可能（給「💡 還有幾種可能？」提示用）
  function candidates(lv, guesses) {
    const sym = symbols(lv), out = [];
    const rec = (pre) => {
      if (pre.length === lv.len) {
        if (guesses.every(x => { const s = score(pre, x.g); return s.a === x.a && s.b === x.b && (lv.mode !== 'color' || marks(pre, x.g).join() === x.marks.join()); })) out.push(pre.slice());
        return;
      }
      sym.forEach(v => { if (!pre.includes(v)) { pre.push(v); rec(pre); pre.pop(); } });
    };
    rec([]);
    return out;
  }

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    g = { lv, secret: pickDistinct(symbols(lv), lv.len), cur: [], guesses: [], notes: {}, started: 0, done: false, won: false, result: null, hint: '' };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), best = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-cb="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${best ? `｜最快 ${ctx.fmtTime(best)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🔐 密碼破解王</h3>
      <p class="section-sub" style="margin-top:0;">電腦藏了一組密碼（不會重複），猜猜看！每猜一次就有提示，<b>猜越少次星星越多</b>。
        猜數字的提示：<b>A＝數字對、位置也對</b>；<b>B＝有這個數字，但位置不對</b>。例如密碼 <b>123</b>，猜 <b>135</b> 就是 <b>1A1B</b>。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }

  function symHtml(lv, v, extra) {
    if (lv.mode === 'color') {
      const c = COLORS.find(x => x.k === v);
      return `<span class="cb-peg ${extra || ''}" style="background:${c ? c.css : '#ddd'}" aria-label="${c ? c.name : ''}"></span>`;
    }
    return `<span class="cb-digit ${extra || ''}">${v == null ? '' : v}</span>`;
  }
  function rowHtml(lv, x, i) {
    const cells = x.g.map((v, k) => symHtml(lv, v, lv.mode === 'color' ? 'cb-' + x.marks[k] : '')).join('');
    const fb = lv.mode === 'color'
      ? `<span class="cb-fb">${x.marks.map(m => (m === 'ok' ? '✅' : m === 'near' ? '🔄' : '❌')).join('')}</span>`
      : `<span class="cb-fb"><b class="cb-a">${x.a}A</b><b class="cb-b">${x.b}B</b></span>`;
    return `<div class="cb-row"><span class="cb-no">${i + 1}</span><span class="cb-cells">${cells}</span>${fb}</div>`;
  }
  function playHtml() {
    const lv = g.lv;
    return `
      <div class="card-box pz-play cb-play">
        <div class="pz-top">
          <b class="pz-title">🔐 ${ctx.esc(lv.name)}</b>
          <span class="pz-stat">⏱ <span id="cbTime">0 秒</span></span>
          <span class="pz-stat">🔎 <span id="cbCount">0</span> / ${lv.max} 次</span>
          <button class="btn btn-soft pz-quit" id="cbQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="cbMsg"></div>
        <div class="cb-input" id="cbInput"></div>
        <div class="cb-keys" id="cbKeys"></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="cbBack">⌫ 擦掉</button>
          <button class="btn btn-orange" id="cbGo">🔓 猜猜看</button>
          <button class="btn btn-soft" id="cbHint">💡 還有幾種可能？</button>
        </div>
        <!-- v3.52.1：猜過的紀錄改放在按鍵下面（以前放上面，每猜一次多一行，數字鍵就被往下推，容易點錯） -->
        <div class="cb-board" id="cbBoard"></div>
        ${lv.mode === 'num' ? `<div class="cb-notes"><b>📝 刪去法小筆記</b>（點數字切換：○ 一定有、✗ 一定沒有）<div id="cbNotes"></div></div>` : `<p class="section-sub cb-legend">✅ 顏色對、位置也對　🔄 有這個顏色，但位置不對　❌ 密碼裡沒有這個顏色</p>`}
        <div class="pz-result" id="cbResult" hidden></div>
      </div>`;
  }
  function paint() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    const lv = g.lv;
    const board = pane.querySelector('#cbBoard');
    if (board) board.innerHTML = g.guesses.map((x, i) => rowHtml(lv, x, i)).join('') || '<div class="cb-empty">還沒有猜過，先隨便猜一組試試看！</div>';
    const inp = pane.querySelector('#cbInput');
    if (inp) inp.innerHTML = Array.from({ length: lv.len }, (_, i) => symHtml(lv, g.cur[i], 'cb-slot' + (i === g.cur.length && !g.done ? ' now' : ''))).join('');
    const keys = pane.querySelector('#cbKeys');
    if (keys) keys.innerHTML = symbols(lv).map(v => {
      const used = g.cur.includes(v), note = g.notes[v];
      return lv.mode === 'color'
        ? `<button class="cb-key cb-ckey" data-k="${v}" ${used || g.done ? 'disabled' : ''} style="background:${COLORS.find(c => c.k === v).css}" aria-label="${COLORS.find(c => c.k === v).name}色"></button>`
        : `<button class="cb-key${note ? ' n-' + note : ''}" data-k="${v}" ${used || g.done ? 'disabled' : ''}>${v}</button>`;
    }).join('');
    const notes = pane.querySelector('#cbNotes');
    if (notes) notes.innerHTML = symbols(lv).map(v => `<button class="cb-note${g.notes[v] ? ' n-' + g.notes[v] : ''}" data-n="${v}">${v}<small>${g.notes[v] === 'yes' ? '○' : g.notes[v] === 'no' ? '✗' : ''}</small></button>`).join('');
    const cnt = pane.querySelector('#cbCount'); if (cnt) cnt.textContent = g.guesses.length;
    const go = pane.querySelector('#cbGo'); if (go) go.disabled = g.done || g.cur.length !== lv.len;
    const bk = pane.querySelector('#cbBack'); if (bk) bk.disabled = g.done || !g.cur.length;
    const hn = pane.querySelector('#cbHint'); if (hn) hn.disabled = g.done || !g.guesses.length;
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#cbMsg');
    if (m) { m.textContent = t; m.className = 'pz-msg' + (cls ? ' ' + cls : ''); }
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#cbTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    say(g.hint || (g.lv.mode === 'color' ? '點下面的顏色排出密碼，再按「🔓 猜猜看」。' : `輸入 ${g.lv.len} 個不一樣的數字，再按「🔓 猜猜看」。`));
    pane.querySelector('#cbKeys').addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    const nt = pane.querySelector('#cbNotes');
    if (nt) nt.addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (b) toggleNote(b.dataset.n); });
    pane.querySelector('#cbBack').addEventListener('click', () => backspace());
    pane.querySelector('#cbGo').addEventListener('click', () => submit());
    pane.querySelector('#cbHint').addEventListener('click', () => hint());
    pane.querySelector('#cbQuit').addEventListener('click', async () => { if (g.guesses.length && !g.done && !await PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function press(v) {
    if (!g || g.done || g.cur.length >= g.lv.len || g.cur.includes(v)) return false;
    if (!g.started) g.started = Date.now();
    g.cur.push(v);
    paint();
    return true;
  }
  function backspace() {
    if (!g || g.done || !g.cur.length) return false;
    g.cur.pop();
    paint();
    return true;
  }
  function toggleNote(v) {
    if (!g) return;
    g.notes[v] = g.notes[v] === 'yes' ? 'no' : g.notes[v] === 'no' ? '' : 'yes';
    if (!g.notes[v]) delete g.notes[v];
    paint();
  }
  function hint() {
    if (!g || g.done || !g.guesses.length) return;
    const n = candidates(g.lv, g.guesses).length;
    g.hint = n === 1 ? '💡 照你得到的線索，答案只剩下 1 種了！仔細想想是哪一個？' : `💡 照目前的線索，答案還有 ${n} 種可能。`;
    say(g.hint, 'warn');
  }
  function submit() {
    if (!g || g.done || g.cur.length !== g.lv.len) return false;
    const lv = g.lv, guess = g.cur.slice();
    if (g.guesses.some(x => x.g.join() === guess.join())) { say('這一組猜過了，換一組吧！', 'warn'); return false; }
    const s = score(g.secret, guess);
    g.guesses.push({ g: guess, a: s.a, b: s.b, marks: marks(g.secret, guess) });
    g.cur = [];
    g.hint = '';
    if (s.a === lv.len) { win(); return true; }
    if (g.guesses.length >= lv.max) { lose(); return true; }
    paint();
    const left = lv.max - g.guesses.length;
    say(lv.mode === 'color' ? `還可以猜 ${left} 次。看看哪些是 ✅、哪些是 🔄！` : `${s.a}A${s.b}B！還可以猜 ${left} 次。${s.a + s.b === 0 ? '這幾個數字都沒有，可以在小筆記打 ✗。' : ''}`);
    return true;
  }
  function win() {
    g.done = true; g.won = true; g.endAt = Date.now(); paintTime();
    const n = g.guesses.length;
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const st = starsFor(g.lv, n);
    const r = ctx.grant(Object.assign({}, g.lv, { stars: st }), sec, n);
    g.result = Object.assign({ sec, n }, r);
    paint();
    showResult();
  }
  function lose() {
    g.done = true; g.won = false; g.endAt = Date.now(); paintTime();
    g.result = { lost: true };
    paint();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#cbResult'), r = g.result;
    if (!box || !r) return;
    const ans = g.secret.map(v => symHtml(g.lv, v)).join('');
    box.hidden = false;
    box.innerHTML = r.lost ? `
      <div class="pz-win">😵 次數用完了</div>
      <p>答案是：<span class="cb-cells">${ans}</span></p>
      <p class="ty-note">沒關係！看看答案，對照每一次的提示，想想哪裡可以更快猜出來。再挑戰一次吧！</p>
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="cbHome">🏠 回益智選單</button><button class="btn btn-orange" id="cbAgain">🔁 再挑戰</button></div>` : `
      <div class="pz-win">🎉 破解成功！</div>
      <p>密碼是：<span class="cb-cells">${ans}</span></p>
      <div class="ty-result-grid">
        <div><b>${r.n}</b><span>猜了幾次</span></div>
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.stars && r.stars < g.lv.stars ? `（${g.lv.full} 次內猜中有 ${g.lv.stars} 顆）` : ''}</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="cbHome">🏠 回益智選單</button><button class="btn btn-orange" id="cbAgain">🔁 再玩一次</button></div>`;
    box.querySelector('#cbHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#cbAgain').addEventListener('click', () => start(g.lv.id));
    say('');
  }
  function onKey(ev) {
    if (!g || g.done || !ctx.pane || !ctx.pane.querySelector('#cbKeys') || !ctx.pane.getClientRects().length) return;
    if (ev.target && /input|textarea/i.test(ev.target.tagName)) return;
    if (g.lv.mode === 'num' && /^[0-9]$/.test(ev.key)) { ev.preventDefault(); press(ev.key); }
    else if (ev.key === 'Backspace') { ev.preventDefault(); backspace(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
  }

  let ticker = 0;
  const api = {
    attach(c) {
      ctx = c;
      window.addEventListener('keydown', onKey);
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-cb]').forEach(b => b.addEventListener('click', () => start(b.dataset.cb)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { score, marks, starsFor, candidates, symbols, start, press, submit, game: () => g, BY_ID }
  };
  window.PuppyCode = api;
})();
