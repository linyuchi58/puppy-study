// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》挑戰遊樂場 —— 🃏 翻牌（v3.102.0；v3.103.0 改用 arcade.js 的共用框架）
//   牌上有編號，一次翻兩張，配成一對就留著，不是一對就蓋回去，全部配完就過關。
//   多人時大家的配對一樣、位置不一樣，偷看別人沒有用。
(function () {
  'use strict';
  const { A } = window.PuppyArcade, shuffle = A.shuffle;
  const MIN_LOOK = 350;          // 兩張不一樣時，至少看這麼久才能翻下一張
  const BACK_MS = 1000, BACK_TEXT_MS = 1500;   // 不一樣的牌多久自動蓋回去（文字牌要多一點時間讀）
  // 都是 emoji.woff2 裡有的圖示，學校舊電腦也看得到；挑一眼就分得出來的
  const PICS = [...'🐶🐱🐰🦊🐼🐯🐷🐸🐵🐧🦉🦄🐝🦋🐞🐢🐠🐳🍎🍊🍋🍌🍉🍇🍓🍍🥕🍕🍩🎂🍦⚽🎈🎁🚗🚀⛵🌈🌙⛄🌻🌵🎸🥁🔑'];

  // ── 出牌：回傳 [[第一張, 第二張], …]，答案都不重複，不會有「兩張都對」的情形 ──
  function mathPair(lv, rnd) {
    const R = (a, b) => Math.floor(rnd() * (b - a + 1)) + a, t = R(0, 2);
    if (lv === 'low') { if (t < 2) { const x = R(1, 10), y = R(1, 10); return [`${x}＋${y}`, x + y]; } const x = R(5, 20), y = R(1, x - 1); return [`${x}－${y}`, x - y]; }
    if (lv === 'mid') {
      if (t === 0) { const x = R(10, 80), y = R(5, 99 - x); return [`${x}＋${y}`, x + y]; }
      if (t === 1) { const x = R(30, 99), y = R(5, x - 1); return [`${x}－${y}`, x - y]; }
      const x = R(2, 9), y = R(2, 9); return [`${x}×${y}`, x * y];
    }
    if (t < 2) { const x = R(12, 49), y = R(2, 9); return [`${x}×${y}`, x * y]; }
    const y = R(3, 9), a = R(11, 25); return [`${a * y}÷${y}`, a];
  }
  function makePairs(deck, size, rnd, mine) {
    if (deck === 'pic') return shuffle(PICS, rnd).slice(0, size).map(x => [x, x]);
    if (deck === 'idiom') {
      const D = window.PuppyZhIdiom ? window.PuppyZhIdiom._t.D : [];
      return D.length < size ? null : shuffle(D.map(x => x.t), rnd).slice(0, size).map(t => [t.slice(0, 2), t.slice(2)]);
    }
    const out = [], a = new Set(), b = new Set(), mean = new Set();
    const add = p => { const x = String(p[0]), y = String(p[1]); if (out.length < size && !a.has(x.toLowerCase()) && !b.has(y)) { a.add(x.toLowerCase()); b.add(y); out.push([x, y]); return true; } return false; };
    if (deck === 'eng') shuffle((A.words(mine)).filter(w => w.w.length <= 10 && w.z.length <= 6), rnd).forEach(w => {
      const m = w.z.split(/[；;、，]/);              // 中文意思有一部分一樣的字不放在同一副，才不會兩個都像對的
      if (!m.some(x => mean.has(x)) && add([w.w, w.z])) m.forEach(x => mean.add(x));
    });
    else for (let i = 0; out.length < size && i < 3000; i++) add(mathPair(deck, rnd));
    return out.length < size ? null : out;
  }
  const deal = (pairs, rnd) => ({ cards: shuffle(pairs.flatMap((p, k) => [{ k, t: p[0] }, { k, t: p[1] }]), rnd).map(c => ({ k: c.k, t: c.t, up: false, done: false })), open: [], at: 0, timer: 0 });
  function tap(p, i) {
    const P = A.P(p), B = P.B, c = B.cards[i];
    if (!c || !A.live(p)) return 'ignored';
    if (B.open.length === 2) {
      if (Date.now() - B.at < MIN_LOOK) return 'wait';
      cover(p, B);                                // 不用等牌自己蓋回去，直接翻下一張
    }
    if (c.up || c.done) return 'ignored';
    c.up = true; B.open.push(i); B.at = Date.now();
    paint(p, B, i);
    if (B.open.length < 2) { A.tone('tap'); return 'one'; }
    const [a, b] = B.open.map(x => B.cards[x]);
    if (a.k !== b.k) { B.timer = setTimeout(() => cover(p, B), A.G().deck.text ? BACK_TEXT_MS : BACK_MS); return A.miss(p, true); }
    a.done = b.done = true;
    const pair = B.open; B.open = [];
    pair.forEach(x => paint(p, B, x));
    return A.score(p);
  }
  function cover(p, B) {
    clearTimeout(B.timer);
    const o = B.open; B.open = [];
    o.forEach(i => { B.cards[i].up = false; paint(p, B, i); });
  }
  function paint(p, B, i) {
    const c = B.cards[i], b = A.el(p, `[data-a="${i}"]`), on = c.up || c.done; if (!b) return;
    b.classList.toggle('up', on); b.classList.toggle('ok', c.done);
    if (on) b.querySelector('.fl-f').textContent = c.t;      // 蓋著的牌裡沒有答案，偷看網頁原始碼也找不到
    else setTimeout(() => { if (!c.up && !c.done) b.querySelector('.fl-f').textContent = ''; }, 260);
    b.setAttribute('aria-label', `第 ${i + 1} 張，${on ? c.t + (c.done ? '，配對成功' : '') : '蓋著'}`);
  }
  // 牌的大小：試每一種排法（剛好排滿的），選牌最大的
  function layout(w, h, n, k) {
    let best = null;
    for (let c = 2; c <= n; c++) {
      if (n % c) continue;
      const cw = w / c, ch = h / (n / c), s = Math.min(cw, ch * k);
      if (!best || s > best.s) best = { c, r: n / c, cw, ch, s };
    }
    return best;
  }
  window.PuppyArcade.add({
    id: 'flip', icon: '🃏', name: '翻牌', unit: '對', done: '配對', missText: '翻錯', def: 1,
    how: '一次翻兩張，記住位置，找出所有配對！',
    decks: [
      { id: 'pic', icon: '🐶', name: '圖案', desc: '找一樣的圖' },
      { id: 'low', icon: '🧮', name: '心算（低）', desc: '20 以內加減', text: true },
      { id: 'mid', icon: '🧮', name: '心算（中）', desc: '加減、九九乘法', text: true },
      { id: 'high', icon: '🧮', name: '心算（高）', desc: '兩位數乘法、除法', text: true },
      { id: 'eng', icon: '🦉', name: '英語單字', desc: '英文配中文', text: true },
      { id: 'idiom', icon: '📚', name: '成語', desc: '前兩字配後兩字', text: true }
    ],
    sizes: [6, 8, 12],
    make: makePairs, deal, total: c => c.length,
    html: (p, B) => B.cards.map((c, i) => `<button type="button" class="fl-c" data-a="${i}" aria-label="第 ${i + 1} 張，蓋著"><span class="fl-in"><span class="fl-b">${i + 1}<i aria-hidden="true">🐾</i></span><span class="fl-f"></span></span></button>`).join(''),
    down: (p, key) => tap(p, +key),
    stop: (p, B) => { if (B.open.length === 2) cover(p, B); clearTimeout(B.timer); },
    fit(p, B, g, W, HH) {
      const text = A.G().deck.text, gap = Math.min(W, HH) < 330 ? 5 : 8, L = layout(W, HH, B.cards.length, text ? 1.5 : 1);
      const ch = Math.min(L.ch - gap, (L.cw - gap) * 1.3, 190), cw = Math.min(L.cw - gap, ch * (text ? 1.9 : 1.15));
      g.style.gridTemplateColumns = `repeat(${L.c}, ${Math.floor(cw)}px)`;
      g.style.gridAutoRows = `${Math.floor(ch)}px`; g.style.gap = gap + 'px';
      // 同一副牌用一樣大的字，照最長的那張算（中文 1 格、英文數字約 0.62 格）
      const units = Math.max(...B.cards.map(c => [...c.t].reduce((s, x) => s + (x.charCodeAt(0) < 0x2000 ? 0.62 : 1), 0)));
      g.style.setProperty('--fs', Math.floor(text ? Math.min(ch * 0.5, (cw - 12) / units) : Math.min(ch, cw) * 0.6) + 'px');
      g.style.setProperty('--ns', Math.floor(Math.min(ch, cw) * 0.34) + 'px');
    },
    check(c, B, deck, size) {
      const f = c.map(x => x[0]), g = c.map(x => x[1]);
      if (c.length !== size || B.cards.length !== size * 2) return '張數不對';
      if (new Set(f).size !== size || new Set(g).size !== size) return '有重複的牌';
      if (/low|mid|high/.test(deck)) { const w = c.find(([q, v]) => { const n = Function('return ' + q.replace('＋', '+').replace('－', '-').replace('×', '*').replace('÷', '/'))(); return n !== +v || n <= 0; }); if (w) return '算錯 ' + w.join('='); }
      return '';
    },
    css: `
.g-flip .ar-g{display:grid;justify-content:center;align-content:center}
.fl-c{border:0;padding:0;background:none;perspective:700px;color:inherit}
.fl-in{display:block;position:relative;width:100%;height:100%;transition:transform .26s ease-out;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}
.fl-c.up .fl-in{transform:rotateY(180deg)}
.fl-b,.fl-f{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:14px;box-sizing:border-box;backface-visibility:hidden;-webkit-backface-visibility:hidden;font-weight:900;line-height:1.1}
.fl-b{background:var(--k);color:#fff;border:4px solid #fff;font-size:var(--ns);box-shadow:0 2px 5px #0003}.fl-b i{position:absolute;right:5%;bottom:5%;font-style:normal;font-size:.5em;opacity:.75;line-height:1}
.fl-f{background:#fff;border:4px solid var(--k);transform:rotateY(180deg);font-size:var(--fs);white-space:nowrap}
.fl-c.ok .fl-f{background:#d9f5e1;border-color:#2fa86b}.fl-c.ok{cursor:default!important;animation:flPop .35s ease-out}@keyframes flPop{45%{transform:scale(1.12)}}
.fl-c:focus-visible{border-radius:14px}
@media (max-width:700px){.fl-b,.fl-f{border-width:3px;border-radius:10px}}
@media (prefers-reduced-motion:reduce){.fl-in{transition:none}.fl-c.ok{animation:none}}`,
    _t: { tap, cover }
  });
})();
