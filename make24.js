// 《汪汪小精靈 學習小伙伴》🎯 24 點（v3.48.0，益智挑戰）
// 用桌上的數字和＋－×÷算出目標數（24，暖身關是 10）。每個數字都要用、而且只用一次。
//   ・玩法：點一張數字卡 → 點運算符號 → 點另一張數字卡，兩張就合成一張新的卡。
//     最後剩一張，剛好是目標數就過關。按「↩ 上一步」可以還原。
//   ・題目是電腦隨機出的，但一定有解（出題前先用程式解過一遍）
//   ・一關 3 題；卡住可以按「💡 提示」看第一步（用了提示少 1 顆星），或「🔀 換一題」（每關 2 次）
(function () {
  'use strict';

  const LEVELS = [
    { id: 'm10', target: 10, n: 3, max: 9, ops: '+-', ints: true, rounds: 3, name: '湊 10 暖身', short: '🔟 湊 10', desc: '3 個數字，用＋－算出 10', stars: 1, xp: 4, per: 3 },
    { id: 'm24a', target: 24, n: 4, max: 9, ops: '+-*', ints: true, rounds: 3, name: '24 點入門', short: '🎯 入門', desc: '4 個數字，用＋－×算出 24', stars: 2, xp: 8, per: 3 },
    { id: 'm24b', target: 24, n: 4, max: 9, ops: '+-*/', ints: true, rounds: 3, name: '24 點挑戰', short: '🎯 挑戰', desc: '加上÷，要除得盡', stars: 3, xp: 12, per: 3 },
    { id: 'm24c', target: 24, n: 4, max: 13, ops: '+-*/', ints: false, rounds: 3, name: '24 點撲克高手', short: '🃏 撲克高手', desc: '1～13（J、Q、K），可以有分數', stars: 4, xp: 16, per: 2 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const OPS = { '+': '＋', '-': '－', '*': '×', '/': '÷' };
  const FACE = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };

  // ── 分數（[分子, 分母]，分母 > 0、約分好） ──
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const fr = (n, d) => { d = d || 1; if (d < 0) { n = -n; d = -d; } const k = gcd(n, d); return [n / k, d / k]; };
  function calc(a, op, b) {
    if (op === '+') return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
    if (op === '-') return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
    if (op === '*') return fr(a[0] * b[0], a[1] * b[1]);
    if (op === '/') return b[0] === 0 ? null : fr(a[0] * b[1], a[1] * b[0]);
    return null;
  }
  const isInt = x => x[1] === 1;
  const fmt = x => (x[1] === 1 ? String(x[0]) : `${x[0]}/${x[1]}`);
  const eq = (x, n) => x[0] === n && x[1] === 1;
  // 這一步可不可以（小學生版：不能變負數；整數關卡一定要除得盡、不能有分數）
  function stepOk(lv, a, op, b) {
    if (!lv.ops.includes(op)) return '這一關不能用' + OPS[op];
    const r = calc(a, op, b);
    if (!r) return '不能除以 0 喔！';
    if (r[0] < 0) return '會變成負數，換個順序試試（大的減小的）';
    if (lv.ints && !isInt(r)) return '除不盡喔，這一關要剛好除得盡';
    return '';
  }

  // ── 解題：回傳一組步驟 [[a, op, b, 結果], …]，沒有解回傳 null ──
  function solve(lv, nums) {
    const rec = (list) => {
      if (list.length === 1) return eq(list[0], lv.target) ? [] : null;
      for (let i = 0; i < list.length; i++) {
        for (let j = 0; j < list.length; j++) {
          if (i === j) continue;
          for (const op of lv.ops) {
            if ((op === '+' || op === '*') && j < i) continue;   // 交換律：只試一個順序
            const a = list[i], b = list[j];
            if (stepOk(lv, a, op, b)) continue;
            const r = calc(a, op, b);
            const rest = list.filter((_, k) => k !== i && k !== j);
            rest.push(r);
            const sub = rec(rest);
            if (sub) return [[a, op, b, r]].concat(sub);
          }
        }
      }
      return null;
    };
    return rec(nums.map(n => (Array.isArray(n) ? n : fr(n, 1))));
  }
  function makeProblem(lv) {
    for (let t = 0; t < 400; t++) {
      const nums = Array.from({ length: lv.n }, () => 1 + Math.floor(Math.random() * lv.max));
      // 暖身關避免太無聊：至少要用到兩種不同的數
      if (new Set(nums).size < 2) continue;
      // 撲克高手關：盡量出至少一張 10 以上的牌
      if (lv.max > 9 && !nums.some(n => n > 9) && t < 300) continue;
      const sol = solve(lv, nums);
      if (sol) return { nums, sol };
    }
    const nums = lv.target === 10 ? [3, 3, 4] : [1, 2, 3, 4];   // 萬一一直抽不到（幾乎不會）
    return { nums, sol: solve(lv, nums) };
  }

  let ctx = null;
  let g = null;   // { lv, round, prob, cards:[{v, id}], sel, op, hist:[], hints, skips, started, done, result, msg }

  function newRound() {
    g.prob = makeProblem(g.lv);
    g.cards = g.prob.nums.map((n, i) => ({ v: fr(n, 1), id: i, orig: true }));
    g.nextId = g.cards.length;
    g.sel = -1; g.op = ''; g.hist = []; g.msg = ''; g.shownHint = false;
  }
  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    g = { lv, round: 1, solved: 0, hints: 0, skips: 2, started: 0, done: false, result: null };
    newRound();
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), best = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-m24="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP　（${lv.rounds} 題）</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${best ? `｜最快 ${ctx.fmtTime(best)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🎯 24 點</h3>
      <p class="section-sub" style="margin-top:0;">用桌上的數字和 ＋－×÷ 算出 <b>24</b>，每個數字都要用、只能用一次。
        玩法：<b>點數字 → 點符號 → 點另一個數字</b>，兩張卡就合成一張。例如 3、3、8、8 → 8÷3＝8/3 … 想想看！題目<b>一定有解</b>。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function cardLabel(c) {
    if (c.orig && g.lv.max > 9 && FACE[c.v[0]]) return `${FACE[c.v[0]]}<small>${c.v[0]}</small>`;
    return c.v[1] === 1 ? String(c.v[0]) : `<span class="m24-frac"><span>${c.v[0]}</span><span>${c.v[1]}</span></span>`;
  }
  function playHtml() {
    const lv = g.lv;
    return `
      <div class="card-box pz-play m24-play">
        <div class="pz-top">
          <b class="pz-title">🎯 ${ctx.esc(lv.name)}</b>
          <span class="pz-stat">⏱ <span id="m24Time">0 秒</span></span>
          <span class="pz-stat">📋 第 <span id="m24Round">${g.round}</span> / ${lv.rounds} 題</span>
          <button class="btn btn-soft pz-quit" id="m24Quit">🏠 回益智選單</button>
        </div>
        <div class="m24-target">目標：<b>${lv.target}</b></div>
        <div class="pz-msg" id="m24Msg"></div>
        <div class="m24-cards" id="m24Cards"></div>
        <div class="m24-ops" id="m24Ops">${Object.keys(OPS).filter(o => lv.ops.includes(o)).map(o => `<button class="m24-op" data-op="${o}">${OPS[o]}</button>`).join('')}</div>
        <div class="m24-hist" id="m24Hist"></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="m24Undo">↩ 上一步</button>
          <button class="btn btn-soft" id="m24Reset">🔄 重來這題</button>
          <button class="btn btn-soft" id="m24Hint">💡 提示</button>
          <button class="btn btn-soft" id="m24Skip">🔀 換一題</button>
        </div>
        <div class="pz-result" id="m24Result" hidden></div>
      </div>`;
  }
  function paint() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    const el = pane.querySelector('#m24Cards');
    if (el) el.innerHTML = g.cards.map((c, i) => `<button class="m24-card${i === g.sel ? ' sel' : ''}${g.cards.length === 1 && eq(c.v, g.lv.target) ? ' win' : ''}" data-c="${i}" ${g.done ? 'disabled' : ''}>${cardLabel(c)}</button>`).join('');
    pane.querySelectorAll('.m24-op').forEach(b => { b.classList.toggle('on', b.dataset.op === g.op); b.disabled = g.done || g.sel < 0; });
    const h = pane.querySelector('#m24Hist');
    if (h) h.innerHTML = g.hist.map(x => `<span>${x.text}</span>`).join('');
    const r = pane.querySelector('#m24Round'); if (r) r.textContent = g.round;
    const u = pane.querySelector('#m24Undo'); if (u) u.disabled = g.done || !g.hist.length;
    const rs = pane.querySelector('#m24Reset'); if (rs) rs.disabled = g.done || !g.hist.length;
    const hn = pane.querySelector('#m24Hint'); if (hn) hn.disabled = g.done;
    const sk = pane.querySelector('#m24Skip'); if (sk) { sk.disabled = g.done || g.skips <= 0; sk.textContent = `🔀 換一題（${g.skips}）`; }
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#m24Msg');
    if (!m) return;
    const txt = t || (g && g.sel >= 0 ? (g.op ? '再點另一張數字卡。' : '點一個運算符號。') : '點一張數字卡開始。');
    m.textContent = txt;
    m.className = 'pz-msg' + (cls || (t && /不|會變|喔/.test(t) ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#m24Time');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    pane.querySelector('#m24Cards').addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (b) tapCard(+b.dataset.c); });
    pane.querySelector('#m24Ops').addEventListener('click', ev => { const b = ev.target.closest('[data-op]'); if (b) tapOp(b.dataset.op); });
    pane.querySelector('#m24Undo').addEventListener('click', () => undo());
    pane.querySelector('#m24Reset').addEventListener('click', () => { while (g.hist.length) undo(true); g.msg = ''; paint(); });
    pane.querySelector('#m24Hint').addEventListener('click', () => hint());
    pane.querySelector('#m24Skip').addEventListener('click', () => skip());
    pane.querySelector('#m24Quit').addEventListener('click', async () => { if ((g.hist.length || g.solved) && !g.done && !await PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function tapCard(i) {
    if (!g || g.done || i < 0 || i >= g.cards.length) return false;
    if (!g.started) g.started = Date.now();
    g.msg = '';
    if (g.sel < 0 || !g.op) { g.sel = g.sel === i && !g.op ? -1 : i; paint(); return true; }
    if (i === g.sel) { g.op = ''; paint(); return true; }
    return combine(g.sel, g.op, i);
  }
  function tapOp(op) {
    if (!g || g.done || g.sel < 0 || !g.lv.ops.includes(op)) return false;
    g.op = g.op === op ? '' : op;
    g.msg = '';
    paint();
    return true;
  }
  function combine(i, op, j) {
    const a = g.cards[i], b = g.cards[j];
    const bad = stepOk(g.lv, a.v, op, b.v);
    if (bad) { g.msg = bad; g.op = ''; paint(); return false; }
    const r = calc(a.v, op, b.v);
    g.hist.push({ cards: g.cards.slice(), text: `${fmt(a.v)} ${OPS[op]} ${fmt(b.v)} ＝ ${fmt(r)}` });
    const nc = { v: r, id: g.nextId++ };
    g.cards = g.cards.filter((_, k) => k !== i && k !== j);
    g.cards.splice(Math.min(i, j), 0, nc);
    g.sel = -1;   // 合成以後不自動選（小朋友再點一次反而會取消，容易搞混）
    g.op = '';
    if (g.cards.length === 1) {
      if (eq(r, g.lv.target)) { solvedRound(); return true; }
      g.msg = `算出來是 ${fmt(r)}，不是 ${g.lv.target}。按「↩ 上一步」換個算法！`;
      g.sel = -1;
    }
    paint();
    return true;
  }
  function undo(quiet) {
    if (!g || g.done || !g.hist.length) return false;
    g.cards = g.hist.pop().cards;
    g.sel = -1; g.op = ''; g.msg = '';
    if (!quiet) paint();
    return true;
  }
  function hint() {
    if (!g || g.done) return;
    if (g.shownHint) { say(g.hintMsg, ' warn'); return; }   // v3.64.1：每題只提示第一步，再按是重看（以前每算一步就能再問下一步）
    // 照現在桌上的卡重新解；如果現在的走法已經解不出來，就從頭提示
    let sol = solve(g.lv, g.cards.map(c => c.v));
    let fromStart = false;
    if (!sol) { sol = g.prob.sol; fromStart = true; }
    if (!sol || !sol.length) return;
    const [a, op, b, r] = sol[0];
    if (!g.shownHint) { g.hints++; g.shownHint = true; }
    g.msg = `💡 ${fromStart ? '這樣走下去算不出來，先按「🔄 重來這題」。' : ''}試試看：先算 ${fmt(a)} ${OPS[op]} ${fmt(b)} ＝ ${fmt(r)}`;
    g.hintMsg = g.msg + '（每題只提示一次，後面自己想想看）';
    say(g.hintMsg, ' warn');
  }
  function skip() {
    if (!g || g.done || g.skips <= 0) return;
    g.skips--;
    newRound();
    g.msg = '換了一題新的！';
    paint();
  }
  function solvedRound() {
    g.solved++;
    if (g.round >= g.lv.rounds) { finish(); return; }
    g.round++;
    const last = g.hist.map(x => x.text).join('，');
    newRound();
    g.msg = `🎉 答對了！（${last}）下一題！`;
    paint();
  }
  function finish() {
    g.done = true; g.endAt = Date.now(); paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = Math.max(1, g.lv.stars - g.hints);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.hints);
    g.result = Object.assign({ sec }, r);
    paint();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#m24Result'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 ${g.lv.rounds} 題全部算出來了！</div>
      <p>${g.hist.map(x => x.text).join('，')}</p>
      <div class="ty-result-grid">
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${g.hints}</b><span>用了幾次提示</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${g.hints && r.stars ? '（沒用提示會更多）' : ''}</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="m24Home">🏠 回益智選單</button><button class="btn btn-orange" id="m24Again">🔁 再玩一次</button></div>`;
    box.querySelector('#m24Home').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#m24Again').addEventListener('click', () => start(g.lv.id));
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
      el.querySelectorAll('[data-m24]').forEach(b => b.addEventListener('click', () => start(b.dataset.m24)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { fr, calc, solve, makeProblem, stepOk, start, tapCard, tapOp, undo, game: () => g, BY_ID }
  };
  window.Puppy24 = api;
})();
