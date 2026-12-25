// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🃏 翻牌挑戰（v3.102.0）
// 老師 2026-12-26：「模仿 padlet 遊樂場當中的翻牌遊戲…變成學生喜歡的多人同時挑戰活動」「跟搶答一樣，可以多人；但又可以單人」。
//   玩法：牌上有編號，一次翻兩張，配成一對就留著，不是一對就蓋回去，全部配完就過關。名次先比配對數，再比時間。
//   ・1 人：比自己的最快紀錄。每一副牌都有 5 位數號碼，同學在自己的裝置輸入同一個號碼，就拿到一模一樣的牌（不用網路連線）。
//   ・2～4 人（跟 ⚔️ 雙人對戰一樣用同一台）：畫面分成幾塊，每人一副牌同時翻。大家的配對一樣、位置不一樣，偷看別人沒有用。
//     第一個人配完後，其他人還有 LAST_SEC 秒。
//   圖案、文字、音效、程式都是自己的，沒有用 Padlet 的素材。
// 獎勵跟雙人對戰一樣是參加獎：給「這台裝置的主人」，每天最多 REWARD_PER_DAY 場。
// 存檔：state.flip = { days: { 'YYYY-MM-DD': { n: 場數, r: 有獎勵的場數 } }, best: { '牌組-對數': 最快秒數 }, games: 總場數 }
//   best 兩台裝置合併時取小的（cloud_merge.js）
(function () {
  'use strict';

  const SIZES = [6, 8, 12];
  const REWARD_PER_DAY = 3, REWARD_XP = 5, REWARD_STARS = 1;
  const LAST_SEC = 30;
  const MIN_LOOK = 350;          // 兩張不一樣時，至少看這麼久才能翻下一張
  const BACK_MS = 1000, BACK_TEXT_MS = 1500;   // 不一樣的牌多久自動蓋回去（文字牌要多一點時間讀）
  const COLORS = ['🔵 藍隊', '🟠 橘隊', '🟢 綠隊', '🟣 紫隊'];
  const CODES = 'puppy_flip_codes', OPT = 'puppy_flip_opt';

  // 順序是號碼的一部分，只能往後加，不可以改順序（不然舊號碼會變成別副牌）
  const DECKS = [
    { id: 'pic', icon: '🐶', name: '圖案', desc: '找一樣的圖' },
    { id: 'low', icon: '🧮', name: '心算（低）', desc: '20 以內加減', text: true },
    { id: 'mid', icon: '🧮', name: '心算（中）', desc: '加減、九九乘法', text: true },
    { id: 'high', icon: '🧮', name: '心算（高）', desc: '兩位數乘法、除法', text: true },
    { id: 'eng', icon: '🦉', name: '英語單字', desc: '英文配中文', text: true },
    { id: 'idiom', icon: '📚', name: '成語', desc: '前兩字配後兩字', text: true }
  ];
  const DK = {}; DECKS.forEach((d, i) => { DK[d.id] = d; d.i = i; });
  // 都是 emoji.woff2 裡有的圖示，學校舊電腦也看得到；挑一眼就分得出來的
  const PICS = [...'🐶🐱🐰🦊🐼🐯🐷🐸🐵🐧🦉🦄🐝🦋🐞🐢🐠🐳🍎🍊🍋🍌🍉🍇🍓🍍🥕🍕🍩🎂🍦⚽🎈🎁🚗🚀⛵🌈🌙⛄🌻🌵🎸🥁🔑'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayStr = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const secText = ms => { const s = Math.floor(ms / 1000); return s < 60 ? `${s} 秒` : `${Math.floor(s / 60)} 分 ${s % 60} 秒`; };
  const tone = k => { if (window.PuppyFx) window.PuppyFx.tone(k); };
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 560;
  // 有種子的亂數：同一個號碼在每台裝置都洗出一樣的牌
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ── 號碼：10000 ＋ 牌組和對數 × 1000 ＋ 三位亂數 ──
  const makeCode = (deck, size) => 10000 + (DK[deck].i * SIZES.length + SIZES.indexOf(size)) * 1000 + Math.floor(Math.random() * 1000);
  function readCode(c) {
    if (!/^\d{5}$/.test(String(c))) return null;
    const k = Math.floor((+c - 10000) / 1000), d = DECKS[Math.floor(k / SIZES.length)];
    return k >= 0 && d ? { deck: d.id, size: SIZES[k % SIZES.length], code: +c } : null;
  }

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
    if (deck === 'eng') shuffle((H.words(mine) || []).filter(w => w.w.length <= 10 && w.z.length <= 6), rnd).forEach(w => {
      const m = w.z.split(/[；;、，]/);              // 中文意思有一部分一樣的字不放在同一副，才不會兩個都像對的
      if (!m.some(x => mean.has(x)) && add([w.w, w.z])) m.forEach(x => mean.add(x));
    });
    else for (let i = 0; out.length < size && i < 3000; i++) add(mathPair(deck, rnd));
    return out.length < size ? null : out;
  }
  const deal = (pairs, rnd) => shuffle(pairs.flatMap((p, k) => [{ k, t: p[0] }, { k, t: p[1] }]), rnd).map(c => ({ k: c.k, t: c.t, up: false, done: false }));

  // ── 狀態 ──
  let H = null, box = null, G = null, tick = 0, cd = 0, codeMsg = '';
  const opt = { deck: 'pic', size: 8, n: 1, sit: 'face' };
  try {
    const o = JSON.parse(localStorage.getItem(OPT) || '{}');
    if (DK[o.deck]) opt.deck = o.deck;
    if (SIZES.includes(o.size)) opt.size = o.size;
    if (o.n >= 1 && o.n <= 4) opt.n = Math.floor(o.n);
    if (o.sit === 'side') opt.sit = 'side';
  } catch (e) { /* 忽略 */ }

  function data() {
    const st = H.getState(), obj = v => v && typeof v === 'object' && !Array.isArray(v);
    if (!obj(st.flip)) st.flip = {};
    if (!obj(st.flip.days)) st.flip.days = {};
    if (!obj(st.flip.best)) st.flip.best = {};
    Object.keys(st.flip.days).sort().slice(0, -30).forEach(k => { delete st.flip.days[k]; });
    return st.flip;
  }
  const rewardsLeft = () => Math.max(0, REWARD_PER_DAY - ((data().days[todayStr()] || {}).r || 0));
  // 這台玩過這副牌幾次：記得位置就會比較快，所以只有第一次算紀錄
  function tried(code, add) {
    let m = []; try { m = JSON.parse(localStorage.getItem(CODES) || '[]'); } catch (e) { /* 忽略 */ }
    if (!Array.isArray(m)) m = [];
    let r = m.find(x => x && x[0] === code);
    if (add) { if (!r) { r = [code, 0]; m.push(r); } r[1] += 1; try { localStorage.setItem(CODES, JSON.stringify(m.slice(-60))); } catch (e) { /* 忽略 */ } }
    return r ? r[1] : 0;
  }

  // o：{ deck, size, n, sit, code }。1 人一定有號碼；多人不用號碼
  function start(o) {
    const n = o.n || 1, code = n === 1 ? (o.code || makeCode(o.deck, o.size)) : 0;
    const rnd = code ? rng(code) : Math.random;
    const pairs = makePairs(o.deck, o.size, rnd, n > 1);
    if (!pairs) { H.petSay('這副牌的題目還沒載入好，等一下再試，或先玩別副牌。', 'normal'); return false; }
    stopTimers();
    G = {
      deck: o.deck, size: o.size, n, sit: o.sit || 'face', code, state: 'count', t0: 0, end: 0,
      try: code ? tried(code, false) + 1 : 0,
      P: Array.from({ length: n }, () => ({ cards: deal(pairs, rnd), open: [], at: 0, timer: 0, pairs: 0, flips: 0, ms: 0, fin: false, rank: 0 }))
    };
    open(); build();
    let c = 3;
    const step = () => {
      if (!G) return;
      if (!c) { go(); return; }
      setCount(c); tone('tap'); c -= 1; cd = setTimeout(step, 700);
    };
    step();
    return true;
  }
  function go() {
    if (!G || G.state !== 'count') return;
    clearTimeout(cd);
    G.state = 'play'; G.t0 = Date.now();
    if (G.code) tried(G.code, true);
    setCount(''); tone('hit'); head();
    tick = setInterval(onTick, 250);
  }
  function onTick() {
    if (!G || G.state !== 'play') return;
    if (G.end && Date.now() >= G.end) { finish(); return; }
    head();
  }
  function stopTimers() {
    clearInterval(tick); clearTimeout(cd);
    if (G) G.P.forEach(p => clearTimeout(p.timer));
  }

  function tap(p, i) {
    const P = G && G.P[p], c = P && P.cards[i];
    if (!c || G.state !== 'play' || P.fin) return 'ignored';
    if (P.open.length === 2) {
      if (Date.now() - P.at < MIN_LOOK) return 'wait';
      cover(p);                                   // 不用等牌自己蓋回去，直接翻下一張
    }
    if (c.up || c.done) return 'ignored';
    c.up = true; P.open.push(i); P.at = Date.now();
    paintCard(p, i);
    if (P.open.length < 2) { tone('tap'); return 'one'; }
    P.flips += 1;
    const [a, b] = P.open.map(x => P.cards[x]);
    if (a.k !== b.k) {
      P.timer = setTimeout(() => cover(p), DK[G.deck].text ? BACK_TEXT_MS : BACK_MS);
      tone('remove'); head();
      return 'no';
    }
    a.done = b.done = true; P.pairs += 1;
    const pair = P.open; P.open = [];
    pair.forEach(x => paintCard(p, x));
    if (P.pairs === G.size) {
      P.fin = true; P.ms = Date.now() - G.t0;
      const left = G.P.filter(x => !x.fin).length;
      if (!left) finish();
      else { tone('win'); if (!G.end) G.end = Date.now() + LAST_SEC * 1000; zoneDone(p); head(); }
      return 'win';
    }
    tone('place'); head();
    return 'yes';
  }
  function cover(p) {
    const P = G && G.P[p]; if (!P) return;
    clearTimeout(P.timer);
    const o = P.open; P.open = [];
    o.forEach(i => { P.cards[i].up = false; paintCard(p, i); });
  }
  // 名次：配對數多的在前；都配完就比時間；沒配完又一樣多＝同名次
  function rank(P) {
    const cmp = (a, b) => b.pairs - a.pairs || (a.fin && b.fin ? a.ms - b.ms : 0);
    P.forEach(p => { p.rank = 1 + P.filter(q => cmp(q, p) < 0).length; });
  }
  function finish() {
    if (!G || G.state === 'done') return;
    G.P.forEach((p, i) => { if (p.open.length === 2) cover(i); });
    stopTimers();
    G.state = 'done';
    rank(G.P);
    const d = data(), td = todayStr();
    if (!d.days[td]) d.days[td] = { n: 0, r: 0 };
    d.days[td].n += 1; d.games = (d.games || 0) + 1;
    if (G.n === 1 && G.try === 1) {
      const k = `${G.deck}-${G.size}`, s = Math.max(1, Math.round(G.P[0].ms / 100) / 10), old = d.best[k];
      if (!old || s < old) { d.best[k] = s; G.record = !!old; }
      G.old = old || 0;
    }
    G.reward = d.days[td].r < REWARD_PER_DAY;
    if (G.reward) d.days[td].r += 1;
    H.save();
    if (G.reward) H.award(REWARD_XP, REWARD_STARS, 'flip', '🃏 翻牌挑戰完成（參加獎）');
    tone('win');
    G.P.forEach((p, i) => zoneDone(i));
    head(); foot();
    if (window.PuppyFx) window.PuppyFx.confetti(G.n === 1 ? box : zone(G.P.findIndex(p => p.rank === 1)));
  }

  // ── 畫面：開局畫一次，之後只改有變的那一張，翻起來才順 ──
  const zone = p => box && box.querySelector(`.fl-z[data-z="${p}"]`);
  function open() {
    if (!box) {
      box = document.createElement('div');
      box.id = 'flipBox'; box.className = 'fl-box';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '翻牌挑戰');
      document.body.appendChild(box);
      const hit = ev => {
        const b = ev.target.closest('[data-fl]'); if (!b || !G) return;
        const [p, i] = b.dataset.fl.split(':').map(Number); tap(p, i);
      };
      // 牌用 pointerdown：好幾個人同時按都收得到。鍵盤按 Enter 只會有 click（detail 是 0）
      box.addEventListener('pointerdown', ev => { if (ev.target.closest('[data-fl]')) { ev.preventDefault(); hit(ev); } });
      box.addEventListener('click', ev => {
        const a = ev.target.closest('[data-fla]');
        if (a) act(a.dataset.fla); else if (!ev.detail) hit(ev);
      });
      box.addEventListener('contextmenu', ev => ev.preventDefault());
      window.addEventListener('resize', () => { if (G) fit(); });
    }
    box.hidden = false;
    document.body.classList.add('fl-on');
  }
  function close() {
    stopTimers(); G = null;
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('fl-on');
    H.refresh();
  }
  function act(k) {
    if (!G) return;
    if (k === 'quit') { if (G.state === 'done' || confirm('要結束這一場翻牌嗎？這一場不會記錄。')) close(); }
    else if (k === 'again') start({ deck: G.deck, size: G.size, n: G.n, sit: G.sit });
    else if (k === 'same') start({ deck: G.deck, size: G.size, n: 1, code: G.code });
  }
  function build() {
    const z = p => `<section class="fl-z c${p}" data-z="${p}" aria-label="${G.n > 1 ? COLORS[p] : '我的牌'}">
      <div class="fl-h"></div><div class="fl-g">${G.P[p].cards.map((c, i) => `<button type="button" class="fl-c" data-fl="${p}:${i}"><span class="fl-in"><span class="fl-b">${i + 1}<i aria-hidden="true">🐾</i></span><span class="fl-f"></span></span></button>`).join('')}</div>
      <div class="fl-count" hidden></div></section>`;
    box.className = `fl-box n${G.n} ${G.n > 1 ? G.sit : 'solo'}${DK[G.deck].text ? ' txt' : ''}`;
    // 面對面：上面那一排是對面的人，整塊倒過來
    const rows = G.n === 1 ? [[0]] : G.sit === 'side' ? [G.P.map((_, i) => i)] : { 2: [[1], [0]], 3: [[2], [0, 1]], 4: [[3, 2], [0, 1]] }[G.n];
    const bar = '<div class="fl-bar"></div>';
    box.innerHTML = rows.map((r, i) => `<div class="fl-row${rows.length > 1 && !i ? ' flip' : ''}">${r.map(z).join('')}</div>${i === 0 ? bar : ''}`).join('');
    G.P.forEach((P, p) => P.cards.forEach((c, i) => paintCard(p, i)));
    foot(); head(); fit();
  }
  function foot() {
    const b = box.querySelector('.fl-bar');
    b.innerHTML = G.state === 'done'
      ? `${G.n > 1 ? `<span>${rewardText()}</span>` : ''}<button type="button" class="btn btn-orange" data-fla="again">🔁 換一副再玩</button>${G.code ? '<button type="button" class="btn btn-soft" data-fla="same">🃏 同一副再挑戰</button>' : ''}<button type="button" class="btn btn-soft" data-fla="quit">回到「今天」</button>`
      : `<span>${DK[G.deck].icon} ${DK[G.deck].name}・${G.size} 對${G.code ? `・號碼 <b>${G.code}</b>` : ''}</span><span class="fl-clock" role="timer"></span><button type="button" class="btn btn-soft" data-fla="quit">✕ 結束</button>`;
    fit();
  }
  function head() {
    if (!G) return;
    G.P.forEach((P, p) => {
      const h = zone(p).querySelector('.fl-h'), t = `${G.n > 1 ? COLORS[p] + '　' : ''}配對 ${P.pairs}／${G.size}　翻了 ${P.flips} 次`;
      if (h.textContent !== t) h.textContent = t;
    });
    const c = box.querySelector('.fl-clock'); if (!c || G.state !== 'play') return;
    c.textContent = G.end ? `⏳ 最後 ${Math.max(0, Math.ceil((G.end - Date.now()) / 1000))} 秒` : `⏱ ${secText(Date.now() - G.t0)}`;
    c.classList.toggle('hot', !!G.end);
  }
  function setCount(t) { box.querySelectorAll('.fl-count').forEach(e => { e.hidden = !t; e.textContent = t; }); }
  function paintCard(p, i) {
    const c = G.P[p].cards[i], b = box.querySelector(`[data-fl="${p}:${i}"]`), on = c.up || c.done; if (!b) return;
    b.classList.toggle('up', on); b.classList.toggle('ok', c.done);
    if (on) b.querySelector('.fl-f').textContent = c.t;      // 蓋著的牌裡沒有答案，偷看網頁原始碼也找不到
    else setTimeout(() => { if (!c.up && !c.done) b.querySelector('.fl-f').textContent = ''; }, 260);
    b.setAttribute('aria-label', `第 ${i + 1} 張，${on ? c.t + (c.done ? '，配對成功' : '') : '蓋著'}`);
  }
  const rewardText = () => (G.reward ? `🎁 參加獎 +${REWARD_XP} 經驗值、+${REWARD_STARS}⭐（今天還有 ${rewardsLeft()} 場）` : '今天的參加獎拿完了，還是可以繼續玩！');
  function zoneDone(p) {
    const z = zone(p), P = G.P[p]; let r = z.querySelector('.fl-res');
    if (!r) { r = document.createElement('div'); r.className = 'fl-res'; r.setAttribute('role', 'status'); z.appendChild(r); }
    if (G.state !== 'done') { r.innerHTML = `<b>🎉 全部配完！</b><span>${secText(P.ms)}，等其他人…</span>`; return; }
    if (G.n > 1) {
      r.innerHTML = `<b>${P.rank <= 3 ? '🥇🥈🥉'.match(/./gu)[P.rank - 1] : '🎈'} 第 ${P.rank} 名</b><span>${P.fin ? `${(P.ms / 1000).toFixed(1)} 秒配完` : `配到 ${P.pairs} 對`}，翻了 ${P.flips} 次</span>`;
      return;
    }
    const rec = G.try > 1 ? `這副牌第 ${G.try} 次挑戰（第一次玩的牌才算紀錄）` : G.record ? `🏆 新紀錄！以前最快 ${G.old} 秒` : G.old ? `你最快的紀錄：${G.old} 秒` : '這是你的第一個紀錄！';
    r.innerHTML = `<b>🎉 全部配完！</b><strong>${(P.ms / 1000).toFixed(1)} 秒</strong><span>翻了 ${P.flips} 次</span><span>${rec}</span><span>${rewardText()}</span>
      <span class="fl-share">這副牌的號碼 <b>${G.code}</b><br>同學輸入這個號碼，就能用一樣的牌跟你比</span>`;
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
  function fit() {
    if (!G || !box) return;
    const text = DK[G.deck].text;
    G.P.forEach((P, p) => {
      const g = zone(p).querySelector('.fl-g'), gap = small() ? 5 : 8, W = g.clientWidth, HH = g.clientHeight;
      if (!W || !HH) return;
      const L = layout(W, HH, G.size * 2, text ? 1.5 : 1);
      const ch = Math.min(L.ch - gap, (L.cw - gap) * 1.3, 190), cw = Math.min(L.cw - gap, ch * (text ? 1.9 : 1.15));
      g.style.gridTemplateColumns = `repeat(${L.c}, ${Math.floor(cw)}px)`;
      g.style.gridAutoRows = `${Math.floor(ch)}px`; g.style.gap = gap + 'px';
      // 同一副牌用一樣大的字，照最長的那張算（中文 1 格、英文數字約 0.62 格）
      const units = Math.max(...P.cards.map(c => [...c.t].reduce((s, x) => s + (x.charCodeAt(0) < 0x2000 ? 0.62 : 1), 0)));
      g.style.setProperty('--fs', Math.floor(text ? Math.min(ch * 0.5, (cw - 12) / units) : Math.min(ch, cw) * 0.6) + 'px');
      g.style.setProperty('--ns', Math.floor(Math.min(ch, cw) * 0.34) + 'px');
    });
  }

  // ── 「今天」分頁上的卡片 ──
  function cardHtml() {
    const t = data().days[todayStr()], b = data().best[`${opt.deck}-${opt.size}`], maxN = small() ? 2 : 4, n = Math.min(opt.n, maxN);
    const chip = (k, v, on, html) => `<button type="button" class="chip-btn${on ? ' pp-on' : ''}" aria-pressed="${on}" data-flo="${k}:${v}">${html}</button>`;
    return `
      <div class="card-box td-card du-card fl-card" id="flipCard">
        <div class="section-title"><span>🃏 翻牌挑戰（1～4 人）</span><span class="td-pill">今天玩了 ${(t && t.n) || 0} 場</span></div>
        <p class="section-sub">一次翻兩張，找出所有配對。自己玩比最快紀錄；多人用同一台，每人一副牌<b>同時翻</b>，看誰先配完！<br>
          玩完就有參加獎：+${REWARD_XP} 經驗值、+${REWARD_STARS}⭐，每天 ${REWARD_PER_DAY} 場（今天還有 ${rewardsLeft()} 場）。</p>
        <div class="du-opts"><span class="du-opt-l">人數</span>${[1, 2, 3, 4].slice(0, maxN).map(i => chip('n', i, n === i, i === 1 ? '👤 1 人' : `👥 ${i} 人`)).join('')}</div>
        ${n > 1 ? `<div class="du-opts"><span class="du-opt-l">坐法</span>${chip('sit', 'face', opt.sit === 'face', '面對面<small>平板平放桌上</small>')}${chip('sit', 'side', opt.sit === 'side', '排排站<small>觸控大螢幕</small>')}</div>` : ''}
        <div class="du-opts"><span class="du-opt-l">牌組</span>${DECKS.map(d => chip('deck', d.id, opt.deck === d.id, `${d.icon} ${d.name}<small>${d.desc}</small>`)).join('')}</div>
        <div class="du-opts"><span class="du-opt-l">張數</span>${SIZES.map(s => chip('size', s, opt.size === s, `${s} 對<small>${s * 2} 張牌</small>`)).join('')}</div>
        <button type="button" class="btn btn-orange du-go" id="flGo">🃏 開始翻牌</button>${n === 1 && b ? ` <span class="fl-best">🏆 最快 ${b} 秒</span>` : ''}
        <div class="fl-code"><b>🏫 全班一起比：</b>大家用自己的平板，輸入同一個號碼，就會拿到一模一樣的牌，玩完比時間。
          <div><input id="flCode" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 位數" aria-label="牌的號碼，5 位數"><button type="button" class="btn btn-green" id="flJoin">用號碼開始</button><button type="button" class="btn btn-soft" id="flNew">幫全班選一個號碼</button></div>
          <p id="flMsg" role="status">${codeMsg}</p></div>
      </div>`;
  }
  function bindCard(root, rerender) {
    const card = root.querySelector('#flipCard'); if (!card) return;
    card.querySelectorAll('[data-flo]').forEach(b => b.addEventListener('click', () => {
      const [k, v] = b.dataset.flo.split(':');
      opt[k] = k === 'n' || k === 'size' ? +v : v; codeMsg = '';
      try { localStorage.setItem(OPT, JSON.stringify(opt)); } catch (e) { /* 忽略 */ }
      rerender();
    }));
    const inp = card.querySelector('#flCode'), msg = card.querySelector('#flMsg');
    const join = () => { const r = readCode(inp.value); if (!r) { msg.textContent = '找不到這個號碼，請看清楚 5 個數字再輸入一次。'; inp.focus(); return; } codeMsg = ''; start(r); };
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    card.querySelector('#flJoin').addEventListener('click', join);
    card.querySelector('#flNew').addEventListener('click', () => {
      const c = makeCode(opt.deck, opt.size);
      codeMsg = `<strong>${c}</strong>${DK[opt.deck].icon} ${DK[opt.deck].name}・${opt.size} 對。把號碼寫在黑板上，大家輸入後一起按「用號碼開始」。`;
      msg.innerHTML = codeMsg; inp.value = c;
    });
    card.querySelector('#flGo').addEventListener('click', () => start({ deck: opt.deck, size: opt.size, n: small() ? Math.min(opt.n, 2) : opt.n, sit: opt.sit }));
  }

  function addStyle() {
    if (document.getElementById('flipStyle')) return;
    const s = document.createElement('style'); s.id = 'flipStyle';
    s.textContent = `
.fl-best{font-weight:800;margin-left:8px}.fl-code{margin-top:12px;padding:12px 14px;border-radius:16px;background:#e8f7ee;line-height:1.6}
.fl-code>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}.fl-code p{margin:6px 0 0;font-weight:700}.fl-code p:empty{display:none}.fl-code strong{display:block;font-size:3rem;letter-spacing:.14em;line-height:1.2;color:#1c6b43}
#flCode{width:150px;min-height:46px;box-sizing:border-box;font:inherit;font-size:1.4rem;font-weight:900;text-align:center;border:3px solid #6fbf92;border-radius:14px;background:#fff;color:#2c3e50}
body.fl-on{overflow:hidden}body.fl-on #worldCanvas{display:none}
.fl-box{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#fffaf2;color:#3b3229;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.fl-box[hidden]{display:none}
.fl-row{flex:1 1 0;min-height:0;display:flex}.fl-row.flip .fl-z{transform:rotate(180deg)}
.fl-z{flex:1 1 0;min-width:0;min-height:0;position:relative;display:flex;flex-direction:column;padding:6px 8px 8px;box-sizing:border-box}
.fl-z.c0{background:#e6f1fd;--k:#2f6fb5}.fl-z.c1{background:#fff0e0;--k:#c2620a}.fl-z.c2{background:#e7f6ea;--k:#2b8045}.fl-z.c3{background:#f2eafd;--k:#7446b8}
.fl-row .fl-z+.fl-z{border-left:4px solid #4a3b32}
.fl-h{flex:none;text-align:center;font-weight:900;color:var(--k);padding:2px 0 6px;font-size:1.05rem;white-space:nowrap}
.fl-g{flex:1 1 0;min-height:0;display:grid;justify-content:center;align-content:center}
.fl-c{border:0;padding:0;background:none;perspective:700px;cursor:pointer;font-family:inherit;color:inherit;touch-action:none;-webkit-tap-highlight-color:transparent}
.fl-in{display:block;position:relative;width:100%;height:100%;transition:transform .26s ease-out;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}
.fl-c.up .fl-in{transform:rotateY(180deg)}
.fl-b,.fl-f{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:14px;box-sizing:border-box;backface-visibility:hidden;-webkit-backface-visibility:hidden;font-weight:900;line-height:1.1}
.fl-b{background:var(--k);color:#fff;border:4px solid #fff;font-size:var(--ns);box-shadow:0 2px 5px #0003}
.fl-b i{position:absolute;right:5%;bottom:5%;font-style:normal;font-size:.5em;opacity:.75;line-height:1}
.fl-f{background:#fff;border:4px solid var(--k);transform:rotateY(180deg);font-size:var(--fs);white-space:nowrap}
.fl-c.ok .fl-f{background:#d9f5e1;border-color:#2fa86b}.fl-c.ok{cursor:default;animation:flPop .35s ease-out}@keyframes flPop{45%{transform:scale(1.12)}}
.fl-c:focus-visible{outline:4px solid #f0a800;outline-offset:1px;border-radius:14px}
.fl-bar{flex:none;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;padding:5px 10px;background:#4a3b32;color:#fff;font-weight:800}
.fl-bar .btn{min-height:44px}.fl-clock{font-variant-numeric:tabular-nums;min-width:6.5em;text-align:center}.fl-clock.hot{background:#ffd43b;color:#4a2b00;border-radius:10px;padding:2px 8px}
.fl-count{position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(4rem,18vh,9rem);font-weight:900;color:var(--k);background:#fffc}.fl-count[hidden]{display:none}
.fl-res{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center;text-align:center;background:#fffffff7;font-weight:800;font-size:1.05rem;padding:10px;line-height:1.5}
.fl-res>b{font-size:clamp(1.5rem,5vh,2.6rem);color:var(--k)}.fl-res strong{font-size:clamp(2.4rem,9vh,4.6rem);line-height:1.1}
.fl-share{margin-top:8px;background:#e8f7ee;border-radius:16px;padding:8px 18px}.fl-share b{font-size:1.7rem;letter-spacing:.1em;color:#1c6b43}
@media (orientation:portrait){.fl-box.side .fl-row{flex-direction:column}.fl-box.side .fl-row .fl-z+.fl-z{border-left:0;border-top:4px solid #4a3b32}}
@media (max-width:700px){.fl-h{font-size:.85rem;padding-bottom:3px}.fl-bar{font-size:.88rem}.fl-b,.fl-f{border-width:3px;border-radius:10px}}
@media (prefers-reduced-motion:reduce){.fl-in{transition:none}.fl-c.ok{animation:none}}`;
    document.head.appendChild(s);
  }

  // 給自我測試用：每副牌都要剛好配得完、答案不重複、同一個號碼洗出一樣的牌
  function check() {
    const bad = [];
    DECKS.forEach(d => SIZES.forEach(size => {
      for (let i = 0; i < 40; i++) {
        const c = makeCode(d.id, size), r = readCode(c), mk = () => { const q = rng(c), ps = makePairs(d.id, size, q, false); return ps && { ps, cards: deal(ps, q) }; };
        const a = mk(), b = mk();
        if (!r || r.deck !== d.id || r.size !== size) { bad.push('號碼 ' + c); break; }
        if (!a || a.ps.length !== size || a.cards.length !== size * 2) { bad.push('張數 ' + d.id + size); break; }
        if (JSON.stringify(a) !== JSON.stringify(b)) { bad.push('號碼洗牌不一樣 ' + c); break; }
        const f = a.ps.map(x => x[0]), g = a.ps.map(x => x[1]);
        if (new Set(f).size !== size || new Set(g).size !== size) { bad.push('重複 ' + c); break; }
        if (/low|mid|high/.test(d.id)) a.ps.forEach(([q, v]) => { const n = Function('return ' + q.replace('＋', '+').replace('－', '-').replace('×', '*').replace('÷', '/'))(); if (n !== +v || n <= 0) bad.push('算錯 ' + q + '=' + v); });
      }
    }));
    return bad;
  }

  window.PuppyFlip = {
    mount(hooks) { H = hooks; addStyle(); },
    cardHtml, bindCard, start, close,
    isOpen: () => !!G,
    _t: { check, readCode, makeCode, tap, cover, go, finish, rank, data, rewardsLeft, game: () => G, SIZES, REWARD_PER_DAY }
  };
})();
