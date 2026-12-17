// 《汪汪小精靈 學習小伙伴》🗼 河內塔（v3.49.0，益智挑戰）
// 把左邊柱子上的整疊圓盤搬到右邊柱子。一次只能搬最上面的一個，大的不能壓在小的上面。
//   ・點一根柱子（拿起最上面的圓盤）→ 點另一根柱子（放下）
//   ・最少步數是 2ⁿ−1（3 個盤子 7 步、4 個 15 步…），用最少步數完成星星最多
//   ・「💡 提示」會告訴你下一步怎麼搬（用了少 1 顆星）
(function () {
  'use strict';

  const LEVELS = [
    { id: 'h3', n: 3, name: '3 個盤子', short: '🗼 3 個盤子', desc: '最少 7 步', stars: 1, xp: 3, per: 3 },
    { id: 'h4', n: 4, name: '4 個盤子', short: '🗼 4 個盤子', desc: '最少 15 步', stars: 2, xp: 6, per: 2 },
    { id: 'h5', n: 5, name: '5 個盤子', short: '🗼 5 個盤子', desc: '最少 31 步', stars: 3, xp: 10, per: 2 },
    { id: 'h6', n: 6, name: '6 個盤子', short: '🗼 6 個盤子', desc: '最少 63 步，找到規律就不難', stars: 4, xp: 15, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const DISK_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];

  let ctx = null;
  let g = null;   // { lv, pegs:[[大…小],[],[]], sel, moves, hints, hintShown, started, done, result, msg }

  const best = n => Math.pow(2, n) - 1;
  // 從現在的樣子，把 1～k 號盤子（1 最小）全部搬到 target，下一步要怎麼搬？（回傳 [從, 到] 或 null）
  function nextMove(pegs, k, target) {
    if (k <= 0) return null;
    const where = d => pegs.findIndex(p => p.includes(d));
    const p = where(k);
    if (p === target) return nextMove(pegs, k - 1, target);
    const other = 3 - p - target;
    const m = nextMove(pegs, k - 1, other);
    return m || [p, target];
  }
  function canMove(pegs, a, b) {
    if (a === b || !pegs[a].length) return false;
    const d = pegs[a][pegs[a].length - 1];
    return !pegs[b].length || pegs[b][pegs[b].length - 1] > d;
  }
  function starsFor(lv, moves, hints) {
    const m = best(lv.n);
    const s = moves <= m ? lv.stars : moves <= Math.ceil(m * 1.5) ? lv.stars - 1 : lv.stars - 2;
    return Math.max(1, s - (hints || 0));
  }

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    const first = [];
    for (let d = lv.n; d >= 1; d--) first.push(d);
    g = { lv, pegs: [first, [], []], sel: -1, moves: 0, hints: 0, hintN: 0, hintShown: false, started: 0, done: false, result: null, msg: '', hint: null };
    ctx.enter(api);
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-hanoi="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🗼 河內塔</h3>
      <p class="section-sub" style="margin-top:0;">把左邊整疊圓盤搬到<b>最右邊</b>的柱子。<b>一次只能搬最上面的一個</b>，而且<b>大的不能壓在小的上面</b>。
        點一根柱子拿起圓盤，再點另一根柱子放下。想一想：3 個盤子最少 7 步，4 個呢？</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    return `
      <div class="card-box pz-play hn-play">
        <div class="pz-top">
          <b class="pz-title">🗼 河內塔：${ctx.esc(g.lv.name)}</b>
          <span class="pz-stat">⏱ <span id="hnTime">0 秒</span></span>
          <span class="pz-stat">👆 <span id="hnMoves">0</span> 步（最少 ${best(g.lv.n)}）</span>
          <button class="btn btn-soft pz-quit" id="hnQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="hnMsg"></div>
        <div class="hn-board" id="hnBoard"></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="hnUndo">↩ 上一步</button>
          <button class="btn btn-soft" id="hnReset">🔄 重來</button>
          <button class="btn btn-soft" id="hnHint">💡 提示</button>
        </div>
        <div class="pz-result" id="hnResult" hidden></div>
      </div>`;
  }
  function paint() {
    const board = ctx.pane && ctx.pane.querySelector('#hnBoard');
    if (!board || !g) return;
    const n = g.lv.n;
    board.innerHTML = g.pegs.map((peg, i) => `
      <div class="hn-peg${g.sel === i ? ' sel' : ''}${g.hint && g.hint[1] === i ? ' to' : ''}${g.hint && g.hint[0] === i ? ' from' : ''}" data-peg="${i}" role="button" aria-label="第 ${i + 1} 根柱子">
        <div class="hn-pole"></div>
        <div class="hn-stack">${peg.map((d, k) => `<div class="hn-disk${g.sel === i && k === peg.length - 1 ? ' up' : ''}" style="width:${30 + 70 * d / n}%;background:${DISK_COLORS[(d - 1) % DISK_COLORS.length]}">${d}</div>`).join('')}</div>
        <div class="hn-label">${i === 2 ? '🏁 終點' : i === 0 ? '起點' : ''}</div>
      </div>`).join('');
    const m = ctx.pane.querySelector('#hnMoves'); if (m) m.textContent = g.moves;
    ['hnUndo', 'hnReset'].forEach(id => { const b = ctx.pane.querySelector('#' + id); if (b) b.disabled = g.done || !g.hist || !g.hist.length; });
    const h = ctx.pane.querySelector('#hnHint'); if (h) { if (g.done) h.disabled = true; else window.PuppyHint.label('hnHint', g, HINT_MAX, g.hintN); }
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#hnMsg');
    if (!m) return;
    m.textContent = t || (g && g.sel >= 0 ? '再點一根柱子，把圓盤放上去。' : '點一根柱子，拿起最上面的圓盤。');
    m.className = 'pz-msg' + (cls || (t && (t.startsWith('💡') || t.startsWith('⚠')) ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#hnTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    const board = pane.querySelector('#hnBoard');
    board.addEventListener('click', ev => { const p = ev.target.closest('[data-peg]'); if (p) tap(+p.dataset.peg); });
    pane.querySelector('#hnUndo').addEventListener('click', () => undo());
    pane.querySelector('#hnReset').addEventListener('click', () => { if (!confirm('要從頭再來嗎？（步數也會歸零）')) return; start(g.lv.id); });
    pane.querySelector('#hnHint').addEventListener('click', () => hint());
    pane.querySelector('#hnQuit').addEventListener('click', () => { if (g.moves && !g.done && !confirm('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function tap(i) {
    if (!g || g.done) return false;
    if (g.sel < 0) {
      if (!g.pegs[i].length) { g.msg = '這根柱子是空的，換一根。'; paint(); return false; }
      g.sel = i; g.msg = ''; paint(); return true;
    }
    if (g.sel === i) { g.sel = -1; g.msg = ''; paint(); return true; }
    return move(g.sel, i);
  }
  function move(a, b) {
    if (!g || g.done) return false;
    if (!canMove(g.pegs, a, b)) {
      g.sel = -1;
      g.msg = g.pegs[a].length ? '⚠ 大的不能壓在小的上面喔！' : '這根柱子是空的。';
      paint();
      return false;
    }
    if (!g.started) g.started = Date.now();
    g.hist = g.hist || [];
    g.hist.push(g.pegs.map(p => p.slice()));
    g.pegs[b].push(g.pegs[a].pop());
    g.moves++;
    g.sel = -1; g.msg = ''; g.hint = null;
    if (g.pegs[2].length === g.lv.n) { paint(); finish(); return true; }
    paint();
    return true;
  }
  function undo() {
    if (!g || g.done || !g.hist || !g.hist.length) return false;
    g.pegs = g.hist.pop();
    g.moves = Math.max(0, g.moves - 1);
    g.sel = -1; g.msg = ''; g.hint = null;
    paint();
    return true;
  }
  const HINT_MAX = 3;   // v3.64.1：一局最多看 3 步（同一步再看一次不算）
  function hint() {
    if (!g || g.done || g.hint) return;
    const no = window.PuppyHint.why(g, HINT_MAX, g.hintN || 0);
    if (no) { g.msg = no; paint(); return; }
    const m = nextMove(g.pegs, g.lv.n, 2);
    if (!m) return;
    if (!g.hintShown) { g.hints++; g.hintShown = true; }
    g.hintN = (g.hintN || 0) + 1; window.PuppyHint.used(g);
    g.hint = m; g.sel = -1;
    const name = i => ['左邊', '中間', '右邊'][i];
    g.msg = `💡 把${name(m[0])}最上面的圓盤搬到${name(m[1])}。（小祕訣：最小的圓盤每隔一步就要動一次）`;
    paint();
  }
  function finish() {
    g.done = true; g.endAt = Date.now(); paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = starsFor(g.lv, g.moves, g.hints);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.moves);
    g.result = Object.assign({ sec, moves: g.moves }, r);
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#hnResult'), r = g.result;
    if (!box || !r) return;
    const perfect = r.moves <= best(g.lv.n);
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 搬完了！</div>
      <div class="ty-result-grid">
        <div><b>${r.moves}</b><span>步數（最少 ${best(g.lv.n)}）${perfect ? '🏅 完美！' : ''}</span></div>
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${perfect && g.lv.n < 6 ? `<p class="ty-note">想一想：${g.lv.n} 個盤子要 ${best(g.lv.n)} 步，${g.lv.n + 1} 個盤子要幾步？（提示：先把上面 ${g.lv.n} 個搬開，再搬最大的，再搬回來）</p>` : ''}
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="hnHome">🏠 回益智選單</button><button class="btn btn-orange" id="hnAgain">🔁 再玩一次</button></div>`;
    box.querySelector('#hnHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#hnAgain').addEventListener('click', () => start(g.lv.id));
    say(perfect ? '🏅 用最少步數完成，太厲害了！' : '完成！試試看能不能用更少步數？', ' ');
  }

  let ticker = 0;
  const api = {
    attach(c) {
      ctx = c;
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-hanoi]').forEach(b => b.addEventListener('click', () => start(b.dataset.hanoi)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { nextMove, canMove, starsFor, best, start, tap, move, game: () => g, BY_ID }
  };
  window.PuppyHanoi = api;
})();
