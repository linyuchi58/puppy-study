// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🎪 挑戰遊樂場（v3.103.0；v3.102.0 的翻牌挑戰併進來）
// 老師 2026-12-26：「模仿 padlet 遊樂場當中的翻牌遊戲…」「跟搶答一樣，可以多人；但又可以單人」
//   「再模仿幾組最受歡迎的遊戲…遊戲畫面盡量活潑，但介面要跟其他遊戲相似，避免老師混淆」。
// 這個檔案是共用框架：選單、人數、坐法、號碼、倒數、計時、名次、參加獎都在這裡，每款遊戲長得一樣。
// 遊戲本身：flip.js（🃏 翻牌）、arcade_games.js（🧺 分類、🔢 排順序、🔍 找單字）。只參考玩法，圖案、文字、音效、程式都是自己的。
//   ・1 人：比自己的最快紀錄。每一局都有 5 位數號碼，同學在自己的裝置輸入同一個號碼，題目就一模一樣（不用網路連線）。
//   ・2～4 人（跟 ⚔️ 雙人對戰一樣用同一台）：畫面分成幾塊，每人一份同時玩；題目一樣、位置或順序不一樣。
//     第一個人完成後，其他人還有 LAST_SEC 秒。名次先比完成數、再比時間。
// 獎勵跟雙人對戰一樣是參加獎：給「這台裝置的主人」，每天最多 REWARD_PER_DAY 場（全部遊戲＋雙人對戰合計）。
// 存檔：state.arcade = { days: { 'YYYY-MM-DD': { n: 場數, r: 有獎勵的場數 } }, best: { '遊戲-題目-數量': 最快秒數 }, games: 總場數 }
//   best 兩台裝置合併時取小的（cloud_merge.js）
//
// 加新遊戲：PuppyArcade.add({ id, icon, name, how, unit, done, decks, sizes, maxN?, make, deal, total, html, fit, down, move?, up?, start?, stop?, check? })
//   make(題目, 數量, 亂數, 用自己學過的字) → 內容（大家一樣）；deal(內容, 亂數) → 一個人的盤面；down(p, 鍵, 事件) 按下去做什麼
//   答對呼叫 A.score(p)，答錯呼叫 A.miss(p)（停 LOCK_MS，避免亂按）
(function () {
  'use strict';

  const REWARD_PER_DAY = 2, REWARD_XP = 5, REWARD_STARS = 1;
  const LAST_SEC = 30, LOCK_MS = 1500;
  const COLORS = ['🔵 藍隊', '🟠 橘隊', '🟢 綠隊', '🟣 紫隊'];
  const CODES = 'puppy_arcade_codes', OPT = 'puppy_arcade_opt';
  // 號碼＝10000 ＋（第幾款 × 18 ＋ 第幾種題目 × 3 ＋ 第幾種數量）× 1000 ＋ 三位亂數
  // 所以：ORDER、每款的 decks、sizes 都只能往後加、不可以改順序（不然舊號碼會變成別的題目）；每款最多 6 種題目、3 種數量，最多 5 款
  const ORDER = ['flip', 'sort', 'order', 'find'], PER = 18;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayStr = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const secText = ms => { const s = Math.floor(ms / 1000); return s < 60 ? `${s} 秒` : `${Math.floor(s / 60)} 分 ${s % 60} 秒`; };
  const tone = k => { if (window.PuppyFx) window.PuppyFx.tone(k); };
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 560;
  // 有種子的亂數：同一個號碼在每台裝置都洗出一樣的牌
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const GAMES = {};
  const list = () => ORDER.filter(k => GAMES[k]).map(k => GAMES[k]);
  const deckOf = (g, id) => g.decks.find(d => d.id === id) || g.decks[0];
  // 手機：直的最多 2 人；橫的太矮，只能 1 人
  const maxN = g => Math.min(!small() ? 4 : window.innerWidth > window.innerHeight ? 1 : 2, g.maxN ? g.maxN() : 4);
  const makeCode = (g, deck, size) => 10000 + (ORDER.indexOf(g) * PER + GAMES[g].decks.indexOf(deckOf(GAMES[g], deck)) * 3 + GAMES[g].sizes.indexOf(size)) * 1000 + Math.floor(Math.random() * 1000);
  function readCode(c) {
    if (!/^\d{5}$/.test(String(c)) || +c < 10000) return null;
    const k = Math.floor((+c - 10000) / 1000), g = GAMES[ORDER[Math.floor(k / PER)]], r = k % PER;
    const d = g && g.decks[Math.floor(r / 3)], size = g && g.sizes[r % 3];
    return d && size ? { game: g.id, deck: d.id, size, code: +c } : null;
  }

  // ── 狀態 ──
  let H = null, box = null, G = null, tick = 0, cd = 0, codeMsg = '';
  const drags = new Map();       // 好幾根手指同時拖：pointerId → { p, key, x, y }
  const opt = { game: 'flip', n: 1, sit: 'face', deck: {}, size: {} };
  try {
    const o = JSON.parse(localStorage.getItem(OPT) || '{}');
    if (ORDER.includes(o.game)) opt.game = o.game;
    if (o.n >= 1 && o.n <= 4) opt.n = Math.floor(o.n);
    if (o.sit === 'side') opt.sit = 'side';
    if (o.deck && typeof o.deck === 'object') opt.deck = o.deck;
    if (o.size && typeof o.size === 'object') opt.size = o.size;
  } catch (e) { /* 忽略 */ }
  // 現在選的：遊戲、題目、數量（存的選項不對就用預設）
  function pick() {
    const g = GAMES[opt.game] || list()[0], size = g.sizes.includes(opt.size[g.id]) ? opt.size[g.id] : g.sizes[g.def || 0];
    return { g, d: deckOf(g, opt.deck[g.id]), size, n: Math.min(opt.n, maxN(g)) };
  }

  function data() {
    const st = H.getState(), obj = v => v && typeof v === 'object' && !Array.isArray(v);
    if (!obj(st.arcade)) st.arcade = {};
    if (!obj(st.arcade.days)) st.arcade.days = {};
    if (!obj(st.arcade.best)) st.arcade.best = {};
    Object.keys(st.arcade.days).sort().slice(0, -30).forEach(k => { delete st.arcade.days[k]; });
    return st.arcade;
  }
  // v3.157.0（老師 2026-12-31）：遊樂場和雙人對戰合計每天 REWARD_PER_DAY 場
  const usedToday = () => { const st = H.getState(), t = todayStr(), r = k => +(((((st[k] || {}).days) || {})[t] || {}).r) || 0; return r('arcade') + r('duel'); };
  const rewardsLeft = () => Math.max(0, REWARD_PER_DAY - usedToday());
  // 這台玩過這一題幾次：記得答案就會比較快，所以只有第一次算紀錄
  function tried(code, add) {
    let m = []; try { m = JSON.parse(localStorage.getItem(CODES) || '[]'); } catch (e) { /* 忽略 */ }
    if (!Array.isArray(m)) m = [];
    let r = m.find(x => x && x[0] === code);
    if (add) { if (!r) { r = [code, 0]; m.push(r); } r[1] += 1; try { localStorage.setItem(CODES, JSON.stringify(m.slice(-60))); } catch (e) { /* 忽略 */ } }
    return r ? r[1] : 0;
  }
  // o：{ game, deck, size, n, sit, code }。1 人一定有號碼；多人不用號碼
  function start(o) {
    const g = GAMES[o.game], n = o.n || 1, code = n === 1 ? (o.code || makeCode(o.game, o.deck, o.size)) : 0;
    const rnd = code ? rng(code) : Math.random;
    const c = g.make(o.deck, o.size, rnd, n > 1);
    if (!c) { H.petSay('題目還沒載入好，等一下再試，或先玩別種題目。', 'normal'); return false; }
    stopTimers(); drags.clear();
    G = {
      g, o: { game: o.game, deck: o.deck, size: o.size, n, sit: o.sit || 'face' }, deck: deckOf(g, o.deck), c, n, code, total: g.total(c), state: 'count', t0: 0, end: 0,
      try: code ? tried(code, false) + 1 : 0,
      P: Array.from({ length: n }, () => ({ B: g.deal(c, rnd), score: 0, miss: 0, lock: 0, ms: 0, fin: false, rank: 0 }))
    };
    open(); build();
    let k = 3;
    const step = () => {
      if (!G) return;
      if (!k) { go(); return; }
      setCount(k); tone('tap'); k -= 1; cd = setTimeout(step, 700);
    };
    step();
    return true;
  }
  function go() {
    if (!G || G.state !== 'count') return;
    clearTimeout(cd);
    G.state = 'play'; G.t0 = Date.now();
    if (G.code) tried(G.code, true);
    setCount(''); tone('hit');
    if (G.g.start) G.P.forEach((P, p) => G.g.start(p, P.B));
    head();
    tick = setInterval(onTick, 250);
  }
  function onTick() {
    if (!G || G.state !== 'play') return;
    if (G.end && Date.now() >= G.end) { finish(); return; }
    head();
  }
  function stopTimers() {
    clearInterval(tick); clearTimeout(cd);
    if (G) G.P.forEach((P, p) => { clearTimeout(P.lt); if (G.g.stop) G.g.stop(p, P.B); });
  }
  const live = p => !!(G && G.state === 'play' && G.P[p] && !G.P[p].fin && Date.now() >= G.P[p].lock);

  function score(p) {
    const P = G.P[p];
    P.score += 1;
    spark(p);
    if (P.score < G.total) { tone('place'); head(); return 'yes'; }
    P.fin = true; P.ms = Date.now() - G.t0;
    if (G.P.every(x => x.fin)) finish();
    else { tone('win'); if (!G.end) G.end = Date.now() + LAST_SEC * 1000; zoneDone(p); head(); }
    return 'win';
  }
  // free＝不停下來（翻牌翻錯本來就很正常）
  function miss(p, free) {
    const P = G.P[p]; P.miss += 1;
    if (!free) {
      P.lock = Date.now() + LOCK_MS; tone('bad');
      const z = zone(p); z.classList.add('lock'); clearTimeout(P.lt);
      P.lt = setTimeout(() => z.classList.remove('lock'), LOCK_MS);
    } else tone('remove');
    head();
    return 'no';
  }
  // 名次：完成數多的在前；都完成就比時間；沒完成又一樣多＝同名次
  function rank(P) {
    const cmp = (a, b) => b.score - a.score || (a.fin && b.fin ? a.ms - b.ms : 0);
    P.forEach(p => { p.rank = 1 + P.filter(q => cmp(q, p) < 0).length; });
  }
  function finish() {
    if (!G || G.state === 'done') return;
    stopTimers(); drags.clear();
    G.state = 'done';
    rank(G.P);
    const d = data(), td = todayStr();
    if (!d.days[td]) d.days[td] = { n: 0, r: 0 };
    d.days[td].n += 1; d.games = (d.games || 0) + 1;
    if (G.n === 1 && G.try === 1 && G.P[0].fin) {
      const k = `${G.g.id}-${G.deck.id}-${G.o.size}`, s = Math.max(1, Math.round(G.P[0].ms / 100) / 10), old = d.best[k];
      if (!old || s < old) { d.best[k] = s; G.record = !!old; }
      G.old = old || 0;
    }
    G.reward = rewardsLeft() > 0;
    if (G.reward) d.days[td].r += 1;
    H.save();
    if (G.reward) H.award(REWARD_XP, REWARD_STARS, 'arcade', `${G.g.icon} ${G.g.name}挑戰完成（參加獎）`);
    tone('win');
    G.P.forEach((p, i) => zoneDone(i));
    head(); foot();
    if (window.PuppyFx) window.PuppyFx.confetti(G.n === 1 ? box : zone(G.P.findIndex(p => p.rank === 1)));
  }

  // ── 畫面：開局畫一次，之後每款遊戲只改有變的地方 ──
  const zone = p => box && box.querySelector(`.ar-z[data-z="${p}"]`);
  const el = (p, sel) => { const z = zone(p); return z && z.querySelector(sel); };
  const flipped = p => { const r = zone(p); return !!(r && r.closest('.flip')); };   // 這一塊是不是倒過來的（拖曳方向要相反）
  function open() {
    if (!box) {
      box = document.createElement('div');
      box.id = 'arcadeBox';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '挑戰遊樂場');
      document.body.appendChild(box);
      const at = ev => { const b = ev.target.closest && ev.target.closest('[data-a]'), z = b && b.closest('.ar-z'); return z && G ? { p: +z.dataset.z, key: b.dataset.a } : null; };
      // 用 pointerdown：好幾個人同時按都收得到。鍵盤按 Enter 只會有 click（detail 是 0）
      box.addEventListener('pointerdown', ev => {
        const a = at(ev); if (!a) return;
        ev.preventDefault();
        if (ev.target.releasePointerCapture && ev.target.hasPointerCapture && ev.target.hasPointerCapture(ev.pointerId)) ev.target.releasePointerCapture(ev.pointerId);
        if (!live(a.p)) return;
        const d = { p: a.p, key: a.key, x: ev.clientX, y: ev.clientY };
        if (G.g.down(a.p, a.key, d) === 'drag') drags.set(ev.pointerId, d);
      });
      const move = (ev, up) => {
        const d = drags.get(ev.pointerId); if (!d) return;
        if (up) drags.delete(ev.pointerId);
        if (!G || !G.g.move) return;
        d.dx = ev.clientX - d.x; d.dy = ev.clientY - d.y; d.cx = ev.clientX; d.cy = ev.clientY;
        if (up) G.g.up(d.p, d, ev.type === 'pointercancel' || !live(d.p)); else if (live(d.p)) G.g.move(d.p, d);
      };
      window.addEventListener('pointermove', ev => move(ev));
      window.addEventListener('pointerup', ev => move(ev, true));
      window.addEventListener('pointercancel', ev => move(ev, true));
      box.addEventListener('click', ev => {
        const b = ev.target.closest('[data-act]');
        if (b) { act(b.dataset.act); return; }
        const a = !ev.detail && at(ev);
        if (a && live(a.p)) G.g.down(a.p, a.key, null);
      });
      box.addEventListener('contextmenu', ev => ev.preventDefault());
      window.addEventListener('resize', () => { if (G) fit(); });
    }
    box.hidden = false;
    document.body.classList.add('ar-on');
  }
  // 畫面座標下面是這個人的哪一個東西（拖放用）
  function under(p, x, y) { const e = document.elementFromPoint(x, y), b = e && e.closest('[data-a]'), z = b && b.closest('.ar-z'); return z && +z.dataset.z === p ? b.dataset.a : ''; }
  function close() {
    stopTimers(); drags.clear(); G = null;
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('ar-on');
    H.refresh();
  }
  async function act(k) {
    if (!G) return;
    if (k === 'quit') { if (G.state === 'done' || await PuppyAsk('要結束這一場挑戰嗎？這一場不會記錄。')) close(); }
    else if (k === 'again') start(G.o);
    else if (k === 'same') start(Object.assign({}, G.o, { code: G.code }));
  }
  function build() {
    const z = p => `<section class="ar-z c${p}" data-z="${p}" aria-label="${G.n > 1 ? COLORS[p] : '我的畫面'}">
      <div class="ar-h"><span></span><div class="ar-run"><i>🐕</i><b>🏁</b></div></div><div class="ar-g">${G.g.html(p, G.P[p].B)}</div>
      <div class="ar-count" hidden><b></b><span>${esc(G.g.how)}</span></div></section>`;
    box.className = `ar-box n${G.n} ${G.n > 1 ? G.o.sit : 'solo'} g-${G.g.id}${G.deck.text ? ' txt' : ''}`;
    // 面對面：上面那一排是對面的人，整塊倒過來
    const rows = G.n === 1 ? [[0]] : G.o.sit === 'side' ? [G.P.map((_, i) => i)] : { 2: [[1], [0]], 3: [[2], [0, 1]], 4: [[3, 2], [0, 1]] }[G.n];
    box.innerHTML = rows.map((r, i) => `<div class="ar-row${rows.length > 1 && !i ? ' flip' : ''}">${r.map(z).join('')}</div>${i === 0 ? '<div class="ar-bar"></div>' : ''}`).join('');
    foot(); head(); fit();
  }
  function foot() {
    const b = box.querySelector('.ar-bar');
    b.innerHTML = G.state === 'done'
      ? `${G.n > 1 ? `<span>${rewardText()}</span>` : ''}<button type="button" class="btn btn-orange" data-act="again">🔁 換一題再玩</button>${G.code ? '<button type="button" class="btn btn-soft" data-act="same">🎯 同一題再挑戰</button>' : ''}<button type="button" class="btn btn-soft" data-act="quit">回到「今天」</button>`
      : `<span>${G.g.icon} ${G.g.name}・${G.deck.name}・${G.o.size} ${G.g.unit}${G.code ? `・號碼 <b>${G.code}</b>` : ''}</span><span class="ar-clock" role="timer"></span><button type="button" class="btn btn-soft" data-act="quit">✕ 結束</button>`;
    fit();
  }
  function head() {
    if (!G) return;
    G.P.forEach((P, p) => {
      const h = el(p, '.ar-h span'), t = `${G.n > 1 ? COLORS[p] + '　' : ''}${G.g.done} ${P.score}／${G.total}`;
      if (h.textContent !== t) h.textContent = t;
      el(p, '.ar-run i').style.left = `calc((100% - 3.2em) * ${P.score / G.total})`;      // 狗狗跑向終點
    });
    const c = box.querySelector('.ar-clock'); if (!c || G.state !== 'play') return;
    c.textContent = G.end ? `⏳ 最後 ${Math.max(0, Math.ceil((G.end - Date.now()) / 1000))} 秒` : `⏱ ${secText(Date.now() - G.t0)}`;
    c.classList.toggle('hot', !!G.end);
  }
  function spark(p) {
    const s = document.createElement('div'); s.className = 'ar-spark'; s.setAttribute('aria-hidden', 'true');
    s.textContent = ['⭐ 對了！', '🎉 好棒！', '🐾 答對！'][G.P[p].score % 3];
    zone(p).appendChild(s); setTimeout(() => s.remove(), 750);
  }
  function setCount(t) { box.querySelectorAll('.ar-count').forEach(e => { e.hidden = !t; e.querySelector('b').textContent = t; }); }
  const rewardText = () => (G.reward ? `🎁 參加獎 +${REWARD_XP} 經驗值、+${REWARD_STARS}⭐（今天還有 ${rewardsLeft()} 場）` : '今天的參加獎拿完了，還是可以繼續玩！');
  function zoneDone(p) {
    const z = zone(p), P = G.P[p], m = `${G.g.missText || '答錯'} ${P.miss} 次`; let r = z.querySelector('.ar-res');
    z.classList.remove('lock');
    if (!r) { r = document.createElement('div'); r.className = 'ar-res'; r.setAttribute('role', 'status'); z.appendChild(r); }
    if (G.state !== 'done') { r.innerHTML = `<b>🎉 全部完成！</b><span>${secText(P.ms)}，等其他人…</span>`; return; }
    if (G.n > 1) {
      r.innerHTML = `<b>${['🥇', '🥈', '🥉', '🎈'][P.rank - 1]} 第 ${P.rank} 名</b><span>${P.fin ? `${(P.ms / 1000).toFixed(1)} 秒完成` : `${G.g.done} ${P.score}／${G.total}`}，${m}</span>`;
      return;
    }
    const rec = G.try > 1 ? `這一題第 ${G.try} 次挑戰（第一次玩的題目才算紀錄）` : G.record ? `🏆 新紀錄！以前最快 ${G.old} 秒` : G.old ? `你最快的紀錄：${G.old} 秒` : '這是你的第一個紀錄！';
    r.innerHTML = `<b>🎉 全部完成！</b><strong>${(P.ms / 1000).toFixed(1)} 秒</strong><span>${m}</span><span>${rec}</span><span>${rewardText()}</span>
      <span class="ar-share">這一題的號碼 <b>${G.code}</b><br>同學輸入這個號碼，就能用一樣的題目跟你比</span>`;
  }
  function fit() {
    if (!G || !box) return;
    G.P.forEach((P, p) => {
      const g = el(p, '.ar-g'), w = g.clientWidth, h = g.clientHeight;
      if (w && h) G.g.fit(p, P.B, g, w, h);
    });
  }

  // ── 「今天」分頁上的卡片 ──
  function cardHtml() {
    const { g, d, size, n } = pick(), t = data().days[todayStr()], b = data().best[`${g.id}-${d.id}-${size}`], mx = maxN(g);
    const chip = (k, v, on, html) => `<button type="button" class="chip-btn${on ? ' pp-on' : ''}" aria-pressed="${on}" data-aro="${k}:${v}">${html}</button>`;
    return `
      <div class="card-box td-card du-card" id="arcadeCard">
        <div class="section-title"><span>🎪 挑戰遊樂場（1～4 人）</span><span class="td-pill">今天玩了 ${(t && t.n) || 0} 場</span></div>
        <p class="section-sub">自己玩比最快紀錄；多人用同一台，每人一塊畫面<b>同時玩</b>，看誰先完成！<br>
          玩完就有參加獎：+${REWARD_XP} 經驗值、+${REWARD_STARS}⭐，和雙人對戰合計每天 ${REWARD_PER_DAY} 場（今天還有 ${rewardsLeft()} 場）。</p>
        <div class="ar-games">${list().map(x => `<button type="button" class="ar-game g-${x.id}${x === g ? ' on' : ''}" aria-pressed="${x === g}" data-aro="game:${x.id}"><i aria-hidden="true">${x.icon}</i>${x.name}</button>`).join('')}</div>
        <p class="ar-how">${esc(g.how)}</p>
        <div class="du-opts"><span class="du-opt-l">人數</span>${[1, 2, 3, 4].slice(0, mx).map(i => chip('n', i, n === i, i === 1 ? '👤 1 人' : `👥 ${i} 人`)).join('')}</div>
        ${n > 1 ? `<div class="du-opts"><span class="du-opt-l">坐法</span>${chip('sit', 'face', opt.sit === 'face', '面對面<small>平板平放桌上</small>')}${chip('sit', 'side', opt.sit === 'side', '排排站<small>觸控大螢幕</small>')}</div>` : ''}
        <div class="du-opts"><span class="du-opt-l">題目</span>${g.decks.map(x => chip('deck', x.id, d === x, `${x.icon} ${x.name}<small>${x.desc}</small>`)).join('')}</div>
        <div class="du-opts"><span class="du-opt-l">數量</span>${g.sizes.map(s => chip('size', s, size === s, `${s} ${g.unit}`)).join('')}</div>
        <button type="button" class="btn btn-orange du-go" id="arGo">${g.icon} 開始挑戰</button>${n === 1 && b ? ` <span class="ar-best">🏆 最快 ${b} 秒</span>` : ''}
        <div class="ar-code"><b>🏫 全班一起比：</b>大家用自己的平板，輸入同一個號碼，題目就會一模一樣，玩完比時間。
          <div><input id="arCode" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 位數" aria-label="題目號碼，5 位數"><button type="button" class="btn btn-green" id="arJoin">用號碼開始</button><button type="button" class="btn btn-soft" id="arNew">幫全班選一個號碼</button></div>
          <p id="arMsg" role="status">${codeMsg}</p></div>
      </div>`;
  }
  function bindCard(root, rerender) {
    const card = root.querySelector('#arcadeCard'); if (!card) return;
    card.querySelectorAll('[data-aro]').forEach(b => b.addEventListener('click', () => {
      const [k, v] = b.dataset.aro.split(':'), g = pick().g.id;
      if (k === 'deck') opt.deck[g] = v; else if (k === 'size') opt.size[g] = +v; else opt[k] = k === 'n' ? +v : v;
      codeMsg = '';
      try { localStorage.setItem(OPT, JSON.stringify(opt)); } catch (e) { /* 忽略 */ }
      rerender();
    }));
    const inp = card.querySelector('#arCode'), msg = card.querySelector('#arMsg');
    const join = () => { const r = readCode(inp.value); if (!r) { msg.textContent = '找不到這個號碼，請看清楚 5 個數字再輸入一次。'; inp.focus(); return; } codeMsg = ''; start(r); };
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    card.querySelector('#arJoin').addEventListener('click', join);
    card.querySelector('#arNew').addEventListener('click', () => {
      const { g, d, size } = pick(), c = makeCode(g.id, d.id, size);
      codeMsg = `<strong>${c}</strong>${g.icon} ${g.name}・${d.name}・${size} ${g.unit}。把號碼寫在黑板上，大家輸入後一起按「用號碼開始」。`;
      msg.innerHTML = codeMsg; inp.value = c;
    });
    card.querySelector('#arGo').addEventListener('click', () => { const { g, d, size, n } = pick(); start({ game: g.id, deck: d.id, size, n, sit: opt.sit }); });
  }

  function addStyle() {
    if (document.getElementById('arcadeStyle')) return;
    const s = document.createElement('style'); s.id = 'arcadeStyle';
    s.textContent = `
.ar-games{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:8px 0}
.ar-game{border:4px solid #0000;border-radius:18px;padding:8px 4px;min-height:84px;font:inherit;font-weight:900;font-size:1.05rem;color:#3b3229;cursor:pointer}.ar-game i{display:block;font-style:normal;font-size:2.1rem;line-height:1.2}
.ar-game.g-flip{background:#dcebfd}.ar-game.g-sort{background:#ffe6c9}.ar-game.g-order{background:#dcf4e1}.ar-game.g-find{background:#ecdffc}
.ar-game.on{border-color:#e8590c;box-shadow:0 3px 10px #0002}.ar-game.on i{animation:arHop .5s ease-out}@keyframes arHop{40%{transform:translateY(-10px) rotate(-8deg)}}
.ar-how{font-weight:800;margin:6px 0 10px}.ar-best{font-weight:800;margin-left:8px}.ar-code{margin-top:12px;padding:12px 14px;border-radius:16px;background:#e8f7ee;line-height:1.6}
.ar-code>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}.ar-code p{margin:6px 0 0;font-weight:700}.ar-code p:empty{display:none}.ar-code strong{display:block;font-size:3rem;letter-spacing:.14em;line-height:1.2;color:#1c6b43}
#arCode{width:150px;min-height:46px;box-sizing:border-box;font:inherit;font-size:1.4rem;font-weight:900;text-align:center;border:3px solid #6fbf92;border-radius:14px;background:#fff;color:#2c3e50}
body.ar-on{overflow:hidden}body.ar-on #worldCanvas{display:none}
.ar-box{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#fffaf2;color:#3b3229;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.ar-box[hidden]{display:none}.ar-box button{font-family:inherit}
.ar-row{flex:1 1 0;min-height:0;display:flex}.ar-row.flip .ar-z{transform:rotate(180deg)}
.ar-z{flex:1 1 0;min-width:0;min-height:0;position:relative;display:flex;flex-direction:column;padding:6px 8px 8px;box-sizing:border-box;overflow:hidden;background-image:radial-gradient(#ffffffa0 14%,#fff0 15%);background-size:74px 74px}
.ar-z.c0{background-color:#d9eafc;--k:#2f6fb5}.ar-z.c1{background-color:#ffe7cf;--k:#b85a06}.ar-z.c2{background-color:#d9f2de;--k:#2b8045}.ar-z.c3{background-color:#eadffb;--k:#7446b8}
.ar-row .ar-z+.ar-z{border-left:4px solid #4a3b32}
.ar-h{flex:none;display:flex;align-items:center;gap:10px;font-weight:900;color:var(--k);padding:0 4px 6px;font-size:1.05rem;white-space:nowrap}
.ar-run{flex:1;position:relative;height:1.5em;border-radius:99px;background:#fff;border:2px solid var(--k);min-width:50px}.ar-run i,.ar-run b{position:absolute;top:0;line-height:1.35;font-style:normal}.ar-run i{left:0;transform:scaleX(-1);transition:left .4s}.ar-run b{right:4px}
.ar-g{flex:1 1 0;min-height:0;position:relative}
.ar-z.lock .ar-g{animation:arShake .4s;opacity:.55}@keyframes arShake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.ar-box [data-a]{touch-action:none;-webkit-tap-highlight-color:transparent;cursor:pointer}.ar-box [data-a]:focus-visible{outline:4px solid #f0a800;outline-offset:1px}
.ar-bar{flex:none;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;padding:5px 10px;background:#4a3b32;color:#fff;font-weight:800}
.ar-bar .btn{min-height:44px}.ar-clock{font-variant-numeric:tabular-nums;min-width:6.5em;text-align:center}.ar-clock.hot{background:#ffd43b;color:#4a2b00;border-radius:10px;padding:2px 8px}
.ar-count{position:absolute;inset:0;z-index:3;display:grid;place-items:center;align-content:center;gap:8px;text-align:center;font-weight:900;color:var(--k);background:#ffffffee;padding:8px}.ar-count b{font-size:clamp(4rem,18vh,9rem);line-height:1}.ar-count span{font-size:1.1rem;line-height:1.5}.ar-count[hidden]{display:none}
.ar-spark{position:absolute;left:50%;top:42%;z-index:2;pointer-events:none;white-space:nowrap;font-weight:900;font-size:1.7rem;color:#d9480f;text-shadow:0 0 4px #fff,0 0 4px #fff,0 0 4px #fff;animation:arUp .75s ease-out forwards}@keyframes arUp{from{transform:translate(-50%,0) scale(.6)}30%{transform:translate(-50%,-16px) scale(1.15);opacity:1}to{transform:translate(-50%,-60px);opacity:0}}
.ar-res{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center;text-align:center;background:#fffffff7;font-weight:800;font-size:1.05rem;padding:10px;line-height:1.5}
.ar-res>b{font-size:clamp(1.5rem,5vh,2.6rem);color:var(--k)}.ar-res strong{font-size:clamp(2.4rem,9vh,4.6rem);line-height:1.1}
.ar-share{margin-top:8px;background:#e8f7ee;border-radius:16px;padding:8px 18px}.ar-share b{font-size:1.7rem;letter-spacing:.1em;color:#1c6b43}
@media (orientation:portrait){.ar-box.side .ar-row{flex-direction:column}.ar-box.side .ar-row .ar-z+.ar-z{border-left:0;border-top:4px solid #4a3b32}}
@media (max-width:700px){.ar-h{font-size:.85rem;padding-bottom:3px}.ar-bar{font-size:.88rem}}
@media (max-width:480px){.ar-games{grid-template-columns:repeat(2,1fr)}}
@media (prefers-reduced-motion:reduce){.ar-run i{transition:none}.ar-game.on i,.ar-z.lock .ar-g{animation:none}}`;
    list().forEach(g => { s.textContent += g.css || ''; });
    document.head.appendChild(s);
  }

  // 給自我測試用：每款每種題目都做得出來、同一個號碼內容一樣，再跑每款自己的檢查
  function check() {
    const bad = [];
    if (ORDER.length * PER > 90 || list().length !== ORDER.length) bad.push('遊戲沒有全部載入');
    list().forEach(g => {
      if (g.decks.length > 6 || g.sizes.length > 3) bad.push('題目太多種 ' + g.id);
      g.decks.forEach(d => g.sizes.forEach(size => {
        for (let i = 0; i < 25; i++) {
          const code = makeCode(g.id, d.id, size), r = readCode(code), mk = () => { const q = rng(code), c = g.make(d.id, size, q, false); return c && { c, B: g.deal(c, q) }; };
          const a = mk(), b = mk();
          if (!r || r.game !== g.id || r.deck !== d.id || r.size !== size) { bad.push('號碼 ' + code); break; }
          if (!a) { bad.push(`題目不夠 ${g.id} ${d.id} ${size}`); break; }
          if (JSON.stringify(a) !== JSON.stringify(b)) { bad.push('同號碼不一樣 ' + code); break; }
          const e = g.check ? g.check(a.c, a.B, d.id, size) : '';
          if (e) { bad.push(`${g.id} ${d.id} ${code}：${e}`); break; }
        }
      }));
    });
    return bad;
  }

  window.PuppyArcade = {
    add(g) { GAMES[g.id] = g; },
    A: { score, miss, live, el, under, flipped, tone, esc, shuffle, words: mine => H.words(mine) || [], P: p => G && G.P[p], G: () => G },
    mount(hooks) { H = hooks; addStyle(); },
    cardHtml, bindCard, start, close,
    isOpen: () => !!G,
    _t: { check, readCode, makeCode, go, finish, rank, data, rewardsLeft, game: () => G, GAMES, ORDER, REWARD_PER_DAY }
  };
})();
