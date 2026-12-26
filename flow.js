// 《汪汪小精靈 學習小伙伴》🔗 一筆連線（v3.49.0，益智挑戰）
// 把同樣顏色（同樣數字）的兩個點用線連起來。線只能走上下左右、不能交叉，
// 而且最後「每一格都要被線填滿」才算過關。
//   ・用手指從一個點開始畫，拖到另一個一樣顏色的點；往回拖可以擦掉
//   ・畫到別的顏色的線上，會把那條線切斷（再重畫就好）
//   ・題目是電腦隨機出的：先把整個方格切成幾條不重疊、填滿方格的路線，再只留下每條路線的兩端點
//     → 一定有解；只要全部連好、全部填滿就算過關（不一定要和電腦的答案一樣）
(function () {
  'use strict';

  const LEVELS = [
    { id: 'fl5', n: 5, k: 5, name: '5×5', short: '🔗 5×5 暖身', desc: '5 種顏色', stars: 1, xp: 4, per: 3 },
    { id: 'fl6', n: 6, k: 6, name: '6×6', short: '🔗 6×6', desc: '6 種顏色', stars: 2, xp: 8, per: 3 },
    { id: 'fl7', n: 7, k: 7, name: '7×7', short: '🔗 7×7', desc: '7 種顏色', stars: 3, xp: 12, per: 2 },
    { id: 'fl8', n: 8, k: 8, name: '8×8', short: '🔗 8×8 高手', desc: '8 種顏色', stars: 4, xp: 16, per: 2 },
    // v3.74.0（老師 12-18：再加關卡）：顏色少＝每條線更長、更會繞；也加 9×9、10×10。題目一樣由 generate 先做出答案再出題，一定有解。
    { id: 'fl6s', n: 6, k: 4, name: '6×6 長長的線', short: '🐍 6×6 長長的線', desc: '只有 4 種顏色，線要繞很遠', stars: 2, xp: 8, per: 3 },
    { id: 'fl7s', n: 7, k: 4, name: '7×7 繞遠路', short: '🌀 7×7 繞遠路', desc: '只有 4 種顏色', stars: 3, xp: 12, per: 2 },
    { id: 'fl9', n: 9, k: 9, name: '9×9', short: '🔗 9×9 大師', desc: '9 種顏色', stars: 4, xp: 18, per: 2 },
    { id: 'fl9s', n: 9, k: 6, name: '9×9 大迷宮', short: '🧶 9×9 大迷宮', desc: '只有 6 種顏色，很會繞', stars: 5, xp: 20, per: 1 },
    { id: 'fl10', n: 10, k: 10, name: '10×10', short: '👑 10×10 挑戰王', desc: '10 種顏色、100 格', stars: 5, xp: 22, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#f97316', '#06b6d4', '#a855f7', '#ec4899', '#84cc16', '#8b5a2b'];

  // ── 出題：每一格先自己是一條路線，再把相鄰路線的端點接起來，直到剩下 k 條 ──
  function generate(n, k) {
    const nb = c => { const x = c % n, y = (c / n) | 0, o = []; if (x > 0) o.push(c - 1); if (x < n - 1) o.push(c + 1); if (y > 0) o.push(c - n); if (y < n - 1) o.push(c + n); return o; };
    for (let attempt = 0; attempt < 400; attempt++) {
      let paths = [];
      for (let c = 0; c < n * n; c++) paths.push([c]);
      const owner = new Array(n * n);
      const reindex = () => paths.forEach((p, i) => p.forEach(c => { owner[c] = i; }));
      reindex();
      const maxLen = Math.ceil(n * n / k * 1.8);
      let stuck = false;
      while (paths.length > k && !stuck) {
        // 從最短的路線開始接（避免最後剩下 1、2 格的小段）
        const order = paths.map((p, i) => i).sort((a, b) => paths[a].length - paths[b].length || Math.random() - 0.5);
        let merged = false;
        for (const i of order) {
          const p = paths[i];
          const ends = p.length === 1 ? [p[0]] : [p[0], p[p.length - 1]];
          const opts = [];
          ends.forEach(e => nb(e).forEach(c => {
            const j = owner[c];
            if (j === i) return;
            const q = paths[j];
            if (q[0] !== c && q[q.length - 1] !== c) return;   // 只能接到別條路線的端點
            if (p.length + q.length > maxLen) return;
            opts.push([e, c, j, q.length]);
          }));
          if (!opts.length) { if (p.length < 3) { stuck = true; break; } continue; }
          opts.sort((a, b) => a[3] - b[3] || Math.random() - 0.5);
          const pickN = Math.min(opts.length, 2);
          const [e, c, j] = opts[Math.floor(Math.random() * pickN)];
          let a = p.slice(), b = paths[j].slice();
          if (a[a.length - 1] !== e) a.reverse();
          if (b[0] !== c) b.reverse();
          const np = a.concat(b);
          paths = paths.filter((_, t) => t !== i && t !== j);
          paths.push(np);
          reindex();
          merged = true;
          break;
        }
        if (!merged) stuck = true;
      }
      if (stuck || paths.length !== k || paths.some(p => p.length < 3)) continue;
      // 兩個端點不能緊貼（太簡單）
      if (paths.some(p => nb(p[0]).includes(p[p.length - 1]))) continue;
      return paths.map(p => ({ a: p[0], b: p[p.length - 1], sol: p }));
    }
    return null;
  }

  let ctx = null;
  let g = null;   // { lv, n, pairs:[{a,b,sol}], dot:{格:顏色}, paths:[[格…]], cur, started, done, result, hints }

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    let pairs = null;
    for (let t = 0; t < 20 && !pairs; t++) pairs = generate(lv.n, lv.k);
    if (!pairs) return;
    const dot = {};
    pairs.forEach((p, i) => { dot[p.a] = i; dot[p.b] = i; });
    g = { lv, n: lv.n, pairs, dot, paths: pairs.map(() => []), cur: -1, started: 0, done: false, result: null, hints: 0, msg: '' };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }
  const ownerOf = c => g.paths.findIndex(p => p.includes(c));
  const complete = i => { const p = g.paths[i], q = g.pairs[i]; return p.length >= 2 && ((p[0] === q.a && p[p.length - 1] === q.b) || (p[0] === q.b && p[p.length - 1] === q.a)); };
  const adj = (a, b) => { const n = g.n; return (Math.abs(a - b) === 1 && ((a / n) | 0) === ((b / n) | 0)) || Math.abs(a - b) === n; };

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-fl="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🔗 一筆連線</h3>
      <p class="section-sub" style="margin-top:0;">用手指把<b>同樣顏色的兩個點</b>連起來。線只能上下左右走、<b>不能交叉</b>，
        而且<b>每一格都要被填滿</b>才算過關！往回拖可以擦掉；畫到別的線上會把那條線切斷。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    return `
      <div class="card-box pz-play fl-play">
        <div class="pz-top">
          <b class="pz-title">🔗 一筆連線：${ctx.esc(g.lv.name)}</b>
          <span class="pz-stat">⏱ <span id="flTime">0 秒</span></span>
          <span class="pz-stat">🔗 <span id="flDone">0</span> / ${g.pairs.length} 條</span>
          <span class="pz-stat">⬛ 填滿 <span id="flFill">0</span>%</span>
          <button class="btn btn-soft pz-quit" id="flQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="flMsg"></div>
        <div class="fl-wrap"><svg class="fl-board" id="flBoard" viewBox="0 0 ${g.n * 10} ${g.n * 10}"></svg></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="flClear">🧽 全部擦掉</button>
          <button class="btn btn-soft" id="flHint">💡 提示</button>
          <button class="btn btn-soft" id="flNew">🔀 換一題</button>
          ${window.PuppyAnswer ? window.PuppyAnswer.btn('flAns') : ''}
        </div>
        <div class="pz-result" id="flResult" hidden></div>
      </div>`;
  }
  function paint() {
    const svg = ctx.pane && ctx.pane.querySelector('#flBoard');
    if (!svg || !g) return;
    const n = g.n, xy = c => [(c % n) * 10 + 5, ((c / n) | 0) * 10 + 5];
    let h = '';
    for (let c = 0; c < n * n; c++) {
      const o = ownerOf(c);
      const [x, y] = xy(c);
      h += `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" class="fl-cell" fill="${o >= 0 ? COLORS[o % COLORS.length] : 'transparent'}" fill-opacity="${o >= 0 ? 0.22 : 0}"/>`;
    }
    for (let i = 1; i < n; i++) h += `<line x1="${i * 10}" y1="0" x2="${i * 10}" y2="${n * 10}" class="fl-grid"/><line x1="0" y1="${i * 10}" x2="${n * 10}" y2="${i * 10}" class="fl-grid"/>`;
    g.paths.forEach((p, i) => {
      if (p.length < 2) return;
      h += `<polyline points="${p.map(c => xy(c).join(',')).join(' ')}" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    g.pairs.forEach((p, i) => [p.a, p.b].forEach(c => {
      const [x, y] = xy(c);
      h += `<circle cx="${x}" cy="${y}" r="3.6" fill="${COLORS[i % COLORS.length]}" stroke="${complete(i) ? '#fff' : 'rgba(0,0,0,.25)'}" stroke-width="${complete(i) ? 1 : 0.5}"/><text x="${x}" y="${y + 1.5}" class="fl-num">${i + 1}</text>`;
    }));
    svg.innerHTML = h;
    const done = g.paths.filter((_, i) => complete(i)).length;
    const filled = g.paths.reduce((s, p) => s + p.length, 0);
    const d = ctx.pane.querySelector('#flDone'); if (d) d.textContent = done;
    const f = ctx.pane.querySelector('#flFill'); if (f) f.textContent = Math.round(filled / (n * n) * 100);
    ['flClear', 'flHint', 'flNew', 'flAns'].forEach(id => { const b = ctx.pane.querySelector('#' + id); if (b) b.disabled = g.done; });
    if (!g.done) window.PuppyHint.label('flHint', g, hintMax());
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#flMsg');
    if (!m) return;
    m.textContent = t || '從一個點開始，拖到另一個一樣顏色的點。';
    m.className = 'pz-msg' + (cls || (t && (t.startsWith('⚠') || t.startsWith('💡')) ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#flTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }

  // ── 畫線 ──
  // 從格子 c 開始畫：點在端點上＝那個顏色重新畫；點在線上＝從那裡接著畫
  function begin(c) {
    if (!g || g.done) return false;
    if (!g.started) g.started = Date.now();
    g.msg = '';
    if (g.dot[c] != null) { const i = g.dot[c]; g.paths[i] = [c]; g.cur = i; paint(); return true; }
    const o = ownerOf(c);
    if (o >= 0) { const p = g.paths[o]; g.paths[o] = p.slice(0, p.indexOf(c) + 1); g.cur = o; paint(); return true; }
    g.cur = -1;
    return false;
  }
  // 往格子 c 前進一格（c 要和線的尾巴相鄰）
  function step(c) {
    if (!g || g.done || g.cur < 0) return false;
    const i = g.cur, p = g.paths[i], tail = p[p.length - 1];
    if (c === tail || !adj(c, tail)) return false;
    const at = p.indexOf(c);
    if (at >= 0) { g.paths[i] = p.slice(0, at + 1); return true; }   // 往回拖＝擦掉
    if (complete(i)) return false;                                   // 已經連好了，不能再往前
    if (g.dot[c] != null && g.dot[c] !== i) return false;            // 別的顏色的點不能經過
    const o = ownerOf(c);
    if (o >= 0 && o !== i) { const q = g.paths[o]; g.paths[o] = q.slice(0, q.indexOf(c)); }   // 切斷別的線
    p.push(c);
    return true;
  }
  // 拖到格子 c：一格一格走過去（手指移動很快時中間會跳格）
  function dragTo(c) {
    if (!g || g.cur < 0) return;
    let guard = 0, changed = false;
    while (guard++ < 30) {
      const p = g.paths[g.cur], tail = p[p.length - 1];
      if (tail === c) break;
      const n = g.n, tx = tail % n, ty = (tail / n) | 0, cx = c % n, cy = (c / n) | 0;
      const nx = tx + Math.sign(cx - tx) * (Math.abs(cx - tx) >= Math.abs(cy - ty) ? 1 : 0);
      const ny = ty + Math.sign(cy - ty) * (Math.abs(cx - tx) >= Math.abs(cy - ty) ? 0 : 1);
      if (!step(ny * n + nx)) break;
      changed = true;
    }
    if (changed) paint();
  }
  function end() {
    if (!g || g.cur < 0) return;
    g.cur = -1;
    checkWin();
  }
  function checkWin() {
    const all = g.pairs.every((_, i) => complete(i));
    const filled = g.paths.reduce((s, p) => s + p.length, 0) === g.n * g.n;
    if (all && filled) { finish(); return true; }
    if (all) { g.msg = '⚠ 全部連好了，可是還有空格！想辦法讓線繞過每一格。'; paint(); }
    else paint();
    return false;
  }
  const hintMax = () => (g.lv.n <= 5 ? 1 : 2);
  function hint() {
    if (!g || g.done) return;
    const no = window.PuppyHint.why(g, hintMax());
    if (no) { g.msg = no; paint(); return; }
    // 挑一條還沒和答案一樣的線，照電腦的答案畫好
    const i = g.pairs.findIndex((p, k) => g.paths[k].join() !== p.sol.join() && g.paths[k].join() !== p.sol.slice().reverse().join());
    if (i < 0) return;
    const sol = g.pairs[i].sol;
    g.paths.forEach((p, k) => { if (k !== i) { const cut = p.findIndex(c => sol.includes(c)); if (cut >= 0) g.paths[k] = p.slice(0, cut); } });
    g.paths[i] = sol.slice();
    g.hints++; window.PuppyHint.used(g);
    g.msg = `💡 幫你畫好第 ${i + 1} 號線了（照電腦的答案，少 1 顆星）。`;
    if (!g.started) g.started = Date.now();
    checkWin();
  }
  // v3.74.0：📖 解答：把電腦出題時的答案全部畫上去（同一題可能還有別的連法，也算對）
  function answer() {
    if (!g || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    if (!g.started) g.started = Date.now();
    g.paths = g.pairs.map(p => p.sol.slice());
    g.cur = -1;
    g.msg = '📖 這是參考答案（也可能有別的連法）。按「🧽 全部擦掉」可以自己再畫一次。';
    paint();
  }
  function bindDraw(svg) {
    const cellAt = ev => {
      const r = svg.getBoundingClientRect();
      const x = Math.floor((ev.clientX - r.left) / r.width * g.n), y = Math.floor((ev.clientY - r.top) / r.height * g.n);
      return x < 0 || y < 0 || x >= g.n || y >= g.n ? -1 : y * g.n + x;
    };
    svg.addEventListener('pointerdown', ev => {
      const c = cellAt(ev);
      if (c < 0 || !begin(c)) return;
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ev.preventDefault();
    });
    svg.addEventListener('pointermove', ev => { if (g && g.cur >= 0) { const c = cellAt(ev); if (c >= 0) dragTo(c); } });
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    bindDraw(pane.querySelector('#flBoard'));
    pane.querySelector('#flClear').addEventListener('click', () => { g.paths = g.pairs.map(() => []); g.msg = ''; paint(); });
    pane.querySelector('#flHint').addEventListener('click', () => hint());
    const ans = pane.querySelector('#flAns'); if (ans) ans.addEventListener('click', () => answer());
    pane.querySelector('#flNew').addEventListener('click', async () => { if (g.started && !g.done && !await PuppyAsk('要換一題嗎？')) return; start(g.lv.id); });
    pane.querySelector('#flQuit').addEventListener('click', async () => { if (g.started && !g.done && !await PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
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
    const box = ctx.pane.querySelector('#flResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 全部連好、全部填滿！</div>
      <div class="ty-result-grid">
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${g.hints}</b><span>用了幾次提示</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="flHome">🏠 回益智選單</button><button class="btn btn-orange" id="flAgain">🔀 下一題</button></div>`;
    box.querySelector('#flHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#flAgain').addEventListener('click', () => start(g.lv.id));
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
      el.querySelectorAll('[data-fl]').forEach(b => b.addEventListener('click', () => start(b.dataset.fl)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { generate, start, begin, dragTo, end, step, hint, answer, game: () => g, BY_ID }
  };
  window.PuppyFlow = api;
})();
