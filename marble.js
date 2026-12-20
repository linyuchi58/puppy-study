// 《汪汪小精靈 學習小伙伴》🎱 滾珠軌道（v3.31.0 起，益智挑戰的物理實驗；v3.56.0 擴充到 20 關、拖曳操作、加速板）
// 在格子裡擺斜坡、彈簧、加速板，按「▶ 開始」讓彈珠滾進終點的杯子。失敗了就調整再試（試錯→調整→成功）。
//   ・把零件從下面「拖」到格子裡（或先點零件、再點格子）；放好的零件可以拖到別格、拖出棋盤就收回
//   ・點一下放好的斜坡／加速板：換方向；點彈簧：收回
//   ・紫色傳送門、灰色鎖住的零件是題目放好的，不能動
//   ・過關後還在這一關，按「🔁 再播一次」可以再看彈珠跑一次（不會重複給獎勵）
//   ・自己寫的小小 2D 物理（重力、碰撞、反彈），不用外部函式庫；每一關都用 simulate() 驗證過有解
(function () {
  'use strict';
  const W = 8, H = 6, R = 0.22, GRAV = 22, DT = 1 / 240;
  const KINDS = { r: { ico: '📐', name: '斜坡' }, s: { ico: '🌀', name: '彈簧' }, b: { ico: '⏩', name: '加速板' } };
  // 每一關：start 彈珠起點；goal 終點格；blocks 擋住的格子；portals [[ax,ay,bx,by]]；fixed 題目放好的零件 [[x,y,種類,方向]]；
  //   inv 零件數；sol 一種答案（自動測試用）。第 1～6 關是 v3.31.0 原本的（id 不變，學生的過關紀錄照算）。
  //   第 7～20 關（v3.56.0）用電腦搜尋找的：零件要全部用上才過得了，答案很少種。
  const RAW = [
    { start: [0.5, 0.4], goal: [7, 5], blocks: [], portals: [], inv: { r: 1 }, sol: [[0, 3, 'r', 1]] },
    { start: [7.5, 0.4], goal: [0, 5], blocks: [[3, 5]], portals: [], inv: { r: 2 }, sol: [[7, 3, 'r', 0], [4, 5, 'r', 1]] },
    { start: [0.5, 0.4], goal: [7, 0], blocks: [[6, 1], [7, 1]], portals: [], inv: { r: 1, s: 1 }, sol: [[0, 1, 'r', 1], [1, 2, 's', 0]] },
    { start: [0.5, 0.4], goal: [7, 5], blocks: [[2, 5], [5, 5], [5, 4]], portals: [[3, 4, 6, 0]], inv: { r: 2 }, sol: [[0, 2, 'r', 1], [1, 3, 'r', 1]] },
    { start: [4.5, 0.4], goal: [0, 0], blocks: [[0, 1], [1, 1]], portals: [], inv: { r: 1, s: 1 }, sol: [[4, 2, 'r', 0], [3, 3, 's', 0]] },
    { start: [0.5, 0.4], goal: [7, 2], blocks: [[7, 3], [6, 3], [4, 5], [4, 4]], portals: [[3, 5, 2, 0]], inv: { r: 2, s: 1 }, sol: [[0, 2, 'r', 1]] },
    { start: [4.5, 0.4], goal: [7, 2], blocks: [[0, 1], [0, 2]], portals: [], inv: {r: 1, s: 1}, sol: [[4, 1, 'r', 1], [6, 3, 's', 1]] },
    { start: [0.5, 0.4], goal: [1, 4], blocks: [[0, 3], [6, 2], [0, 2], [1, 3], [5, 2], [1, 5]], portals: [], inv: {r: 3}, sol: [[0, 1, 'r', 1], [2, 2, 'r', 1], [2, 4, 'r', 0]] },
    { start: [0.5, 0.4], goal: [6, 3], blocks: [[4, 3], [1, 4], [7, 5], [2, 3], [1, 3], [6, 2]], portals: [], inv: {r: 2, s: 1}, sol: [[0, 1, 'r', 1], [1, 1, 's', 1], [7, 3, 'r', 0]] },
    { start: [3.5, 0.4], goal: [6, 3], blocks: [[1, 3], [6, 2], [2, 4]], portals: [], inv: {r: 1, b: 1}, sol: [[3, 1, 'r', 1], [5, 3, 'b', 1]] },
    { start: [2.5, 0.4], goal: [7, 1], blocks: [[1, 5], [0, 5]], portals: [], inv: {r: 1, b: 1}, sol: [[2, 1, 'r', 1], [4, 2, 'b', 1]] },
    { start: [0.5, 0.4], goal: [5, 2], blocks: [[1, 1], [3, 2], [7, 3], [3, 5]], portals: [], inv: {s: 1, b: 1}, sol: [[0, 3, 'b', 1], [4, 4, 's', 1]] },
    { start: [6.5, 0.4], goal: [0, 3], blocks: [[4, 1], [3, 1], [5, 1], [5, 2]], portals: [], inv: {r: 2, b: 1}, sol: [[2, 1, 'r', 0], [6, 1, 'r', 1], [7, 1, 'b', 0]] },
    { start: [6.5, 0.4], goal: [1, 3], blocks: [[2, 3], [2, 1], [4, 1]], portals: [], fixed: [[5, 2, 's', 1], [5, 1, 'r', 0]], inv: {r: 1, s: 1}, sol: [[2, 5, 's', 1], [6, 3, 'r', 0]] },
    { start: [0.5, 0.4], goal: [5, 3], blocks: [[7, 1], [0, 2], [3, 3], [4, 2], [2, 4], [0, 3], [7, 4], [0, 4]], portals: [], inv: {r: 1, s: 1, b: 1}, sol: [[0, 1, 'r', 1], [1, 0, 'b', 0], [1, 1, 's', 1]] },
    { start: [0.5, 0.4], goal: [4, 1], blocks: [[2, 1], [0, 2], [5, 4], [1, 2], [1, 3]], portals: [], inv: {r: 1, s: 1, b: 1}, sol: [[0, 1, 'r', 1], [1, 1, 's', 1], [5, 1, 'b', 0]] },
    { start: [4.5, 0.4], goal: [7, 0], blocks: [[5, 3], [0, 2], [0, 5], [6, 2], [0, 4], [3, 3]], portals: [], inv: {r: 2, s: 1}, sol: [[2, 1, 'r', 1], [3, 2, 's', 1], [4, 1, 'r', 0]] },
    { start: [6.5, 0.4], goal: [2, 0], blocks: [[2, 5], [0, 1], [1, 2], [7, 3], [1, 5], [1, 4]], portals: [[4, 2, 5, 0]], inv: {r: 2, b: 1}, sol: [[3, 1, 'r', 0], [5, 2, 'b', 0], [6, 2, 'r', 0]] },
    { start: [0.5, 0.4], goal: [4, 1], blocks: [[2, 1], [0, 2], [5, 4], [1, 2]], portals: [], inv: {r: 2, s: 1}, sol: [[0, 1, 'r', 1], [1, 1, 's', 1], [5, 0, 'r', 0]] },
    { start: [0.5, 0.4], goal: [6, 1], blocks: [[7, 2], [2, 4], [2, 5], [5, 1], [1, 5], [5, 3]], portals: [], inv: {r: 2, b: 1}, sol: [[0, 1, 'r', 1], [2, 2, 'b', 1], [4, 1, 'r', 0]] },
    // v3.74.0（老師 12-18：再加關卡）：tools/marble_gen.js 產生。少一個零件怎麼擺都進不去（單一零件全部試過），
    //   零件隨便擺 6000 次只有 3～4 次會進（答案很少）
    { start: [1.5, 0.4], goal: [7, 1], blocks: [[3, 2], [3, 5], [3, 4], [4, 3]], portals: [], inv: {"r": 1, "s": 1, "b": 1}, sol: [[3, 0, "r", 1], [6, 2, "s", 0], [1, 1, "b", 1]] },
    { start: [5.5, 0.4], goal: [0, 0], blocks: [[2, 5], [0, 5], [1, 2], [5, 4], [3, 1]], portals: [], inv: {"r": 1, "s": 1, "b": 1}, sol: [[5, 1, "r", 0], [4, 1, "s", 0], [2, 4, "b", 0]] },
    { start: [0.5, 0.4], goal: [7, 0], blocks: [[3, 4], [1, 3], [7, 3]], portals: [], inv: {"r": 1, "s": 1, "b": 1}, sol: [[6, 5, "r", 0], [4, 3, "s", 1], [0, 2, "b", 1]] },
    { start: [7.5, 0.4], goal: [2, 2], blocks: [[4, 2], [5, 1], [3, 2], [4, 1], [3, 5]], portals: [], inv: {"r": 1, "s": 1, "b": 1}, sol: [[5, 2, "r", 1], [2, 4, "s", 0], [7, 3, "b", 0]] },
    { start: [6.5, 0.4], goal: [5, 0], blocks: [[3, 5], [2, 2], [3, 2]], portals: [[0, 2, 7, 2]], inv: {"r": 2, "b": 1}, sol: [[0, 1, "r", 1], [5, 1, "r", 1], [6, 1, "b", 0]] }
  ];
  // 每一關的小標題（關卡選單上）
  const DESC = ['斜坡', '斜坡', '彈簧', '傳送門', '彈簧', '傳送門', '彈簧', '三個斜坡', '斜坡＋彈簧', '⏩ 加速板', '加速板', '加速板＋彈簧', '加速板＋斜坡', '🔒 鎖住的零件', '三種零件', '三種零件', '大師', '傳送門大師', '大師', '最終關', '三種零件大師', '三種零件大師', '三種零件大師', '三種零件大師', '傳送門＋加速板'];
  const LEVELS = RAW.map((pz, k) => {
    const tier = k < 2 ? 0 : k < 4 ? 1 : k < 16 ? 2 : k < 20 ? 3 : 4;   // 第 1～6 關的獎勵和 v3.31.0 一樣
    return { id: 'mb' + String(k + 1).padStart(2, '0'), no: k + 1, name: `滾珠軌道第 ${k + 1} 關`, short: `第 ${k + 1} 關`, desc: DESC[k] || '大師', stars: [1, 2, 3, 3, 4][tier], xp: [3, 6, 10, 12, 15][tier], per: 1, pz };
  });
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const fx = k => { try { window.PuppyFx && window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };
  const key = (x, y) => x + ',' + y;
  const inv = (pz, k) => (pz.inv && pz.inv[k]) || 0;

  // ── 物理：線段＝[x1,y1,x2,y2,種類]；種類 w 牆、r 斜坡、s 彈簧、b0／b1 加速板（往左／往右） ──
  function segments(pz, parts) {
    const S = [[0, 0, 0, H, 'w'], [W, 0, W, H, 'w'], [0, H, W, H, 'w']];
    pz.blocks.forEach(([x, y]) => { S.push([x, y, x + 1, y, 'w'], [x, y + 1, x + 1, y + 1, 'w'], [x, y, x, y + 1, 'w'], [x + 1, y, x + 1, y + 1, 'w']); });
    const all = Object.assign({}, parts);
    (pz.fixed || []).forEach(f => { all[key(f[0], f[1])] = { k: f[2], o: f[3] }; });
    Object.keys(all).forEach(k => {
      const [x, y] = k.split(',').map(Number), p = all[k];
      if (p.k === 'r') S.push(p.o ? [x, y, x + 1, y + 1, 'r'] : [x, y + 1, x + 1, y, 'r']);
      else if (p.k === 's') S.push([x + 0.1, y + 0.85, x + 0.9, y + 0.85, 's']);
      else if (p.k === 'b') S.push([x, y + 0.85, x + 1, y + 0.85, p.o ? 'b1' : 'b0']);
    });
    return S;
  }
  // 跑一步（DT 秒）；回傳事件：'goal'、'spring'、'boost'、'portal'、'hit'
  function step(b, S, pz) {
    let ev = null;
    b.vy += GRAV * DT;
    b.x += b.vx * DT; b.y += b.vy * DT;
    for (const s of S) {
      const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy;
      let t = ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / L2; t = Math.max(0, Math.min(1, t));
      const px = s[0] + t * dx, py = s[1] + t * dy, ex = b.x - px, ey = b.y - py, d = Math.hypot(ex, ey);
      if (d >= R || d === 0) continue;
      const nx = ex / d, ny = ey / d, vn = b.vx * nx + b.vy * ny;
      b.x = px + nx * R; b.y = py + ny * R;
      if (s[4][0] === 'b' && ny < -0.5) { const v = s[4] === 'b1' ? 9 : -9; if (b.vx !== v) ev = ev || 'boost'; b.vx = v; if (vn < 0) b.vy -= 1.15 * vn * ny; continue; }
      if (vn < 0) {
        if (s[4] === 's' && ny < -0.5) { b.vy = -12.5; ev = 'spring'; continue; }
        const e = s[4] === 'w' ? 0.35 : 0.15;
        b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
        b.vx *= 0.9995; b.vy *= 0.9995;
        if (vn < -3) ev = ev || 'hit';
      }
    }
    const cx = Math.floor(b.x), cy = Math.floor(b.y);
    if (b.portalCd > 0) b.portalCd -= DT;
    else for (const p of pz.portals) {
      if (cx === p[0] && cy === p[1]) { b.x = p[2] + 0.5; b.y = p[3] + 0.5; b.portalCd = 0.3; ev = 'portal'; }
    }
    if (cx === pz.goal[0] && cy === pz.goal[1]) ev = 'goal';
    return ev;
  }
  function newBall(pz) { return { x: pz.start[0], y: pz.start[1], vx: 0, vy: 0, portalCd: 0, t: 0, still: 0 }; }
  // 遊戲和自動測試共用同一套規則：回傳 'goal'（進杯）、'stuck'（停住或超過 12 秒）或事件
  function tick(b, S, pz) {
    const ev = step(b, S, pz); b.t += DT;
    if (ev === 'goal') return 'goal';
    b.still = Math.hypot(b.vx, b.vy) < 0.3 ? b.still + DT : 0;
    if (b.still > 1.2 || b.t > 12) return 'stuck';
    return ev;
  }
  // 整段模擬（自動測試用）：回傳 true＝進終點
  function simulate(pz, parts) {
    const S = segments(pz, parts), b = newBall(pz);
    for (;;) { const r = tick(b, S, pz); if (r === 'goal') return true; if (r === 'stuck') return false; }
  }
  const partsOf = sol => { const o = {}; sol.forEach(s => { o[key(s[0], s[1])] = { k: s[2], o: s[3] }; }); return o; };

  let ctx = null, g = null, tool = 'r', raf = 0, drag = null;
  const lastO = { r: 1, b: 1, s: 1 };   // 放新零件時沿用上一次的方向
  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    stopRun();
    g = { lv, parts: {}, undo: [], moves: 0, tries: 0, started: 0, done: false, result: null, run: null, trail: null, ghost: null, replay: false };
    tool = ['r', 's', 'b'].find(k => inv(lv.pz, k)) || 'r';
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }
  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<button class="pz-level${wins ? ' done' : ''}" data-mbl="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${wins ? '✅ ' : ''}${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? '今天可以領獎勵' : '今天的獎勵領完了'}</span></button>`;
    };
    return `<h3 class="pz-h3">🎱 滾珠軌道（物理實驗）</h3>
      <p class="section-sub" style="margin-top:0;">把<b>斜坡</b>、<b>彈簧</b>、<b>加速板</b>拖到格子裡，按「▶ 開始」讓彈珠滾進終點的<b>杯子 🏆</b>！沒成功也沒關係：看看彈珠怎麼跑（會留下淡淡的路線），調整一下再試。共 ${LEVELS.length} 關，越後面越難 😄</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    const pz = g.lv.pz;
    const tb = k => inv(pz, k) ? `<button class="btn btn-soft ng-tool mb-part" data-tool="${k}" title="拖到格子裡，或點一下再點格子">${KINDS[k].ico} ${KINDS[k].name} <b id="mbLeft${k}"></b></button>` : '';
    const tips = ['👆 <b>拖</b>零件到格子', '拖到棋盤外＝收回', '點斜坡／加速板＝換方向'];
    if (pz.portals.length) tips.push('🟣 從 A 進、從 B 出');
    if ((pz.fixed || []).length) tips.push('🔒 灰色零件不能動');
    return `<div class="card-box pz-play">
      <div class="pz-top"><b class="pz-title">🎱 ${ctx.esc(g.lv.name)}</b><button class="btn btn-soft pz-quit" id="mbQuit">🏠 回益智選單</button></div>
      <div class="pz-msg" id="mbMsg">把零件拖到格子裡，再按「▶ 開始」。</div>
      <canvas class="ng-board mb-board" id="mbCanvas" width="800" height="600"></canvas>
      <div class="ng-tools mb-tools">
        <button class="btn btn-orange mb-go" id="mbGo">▶ 開始</button>
        ${tb('r')}${tb('s')}${tb('b')}
        <button class="btn btn-soft ng-tool" data-tool="x" title="點這個再點零件＝收回">🧽 拿掉</button>
        <button class="btn btn-soft" id="mbUndo">↶ 復原</button>
        <button class="btn btn-soft" id="mbClear" title="全部收回">🗑️ 全收</button>
        <button class="btn btn-soft" id="mbHint">💡 提示</button>
        ${window.PuppyAnswer ? window.PuppyAnswer.btn('mbAns', '📖 解答示範') : ''}
      </div>
      <p class="section-sub pz-tip">${tips.join('　｜　')}</p>
      <div class="pz-result" id="mbResult" hidden></div></div>`;
  }
  const used = k => Object.values(g.parts).filter(p => p.k === k).length;
  // 畫一個零件（a：透明度；lock：題目放好的）
  function drawPart(c, x, y, p, a, lock) {
    const s = 100;
    c.save(); c.globalAlpha = a;
    if (lock) { c.fillStyle = 'rgba(120,144,156,.22)'; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6); }
    if (p.k === 'r') {
      c.lineWidth = 12; c.lineCap = 'round'; c.strokeStyle = lock ? '#78909c' : '#ff7043';
      c.beginPath(); if (p.o) { c.moveTo(x * s, y * s); c.lineTo(x * s + s, y * s + s); } else { c.moveTo(x * s, y * s + s); c.lineTo(x * s + s, y * s); } c.stroke();
    } else if (p.k === 's') {
      c.strokeStyle = lock ? '#78909c' : '#43a047'; c.lineWidth = 5; c.beginPath();
      for (let i = 0; i <= 8; i++) c.lineTo(x * s + 20 + i * 7.5, y * s + 85 - (i % 2 ? 0 : 14) + 10);
      c.stroke(); c.fillStyle = lock ? '#90a4ae' : '#66bb6a'; c.fillRect(x * s + 10, y * s + 78, 80, 9);
    } else if (p.k === 'b') {
      c.fillStyle = lock ? '#90a4ae' : '#ffb300'; c.fillRect(x * s + 2, y * s + 80, s - 4, 12);
      c.fillStyle = lock ? '#546e7a' : '#e65100'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(p.o ? '➜' : '⬅', x * s + 50, y * s + 58);
    }
    if (lock) { c.globalAlpha = a; c.font = '22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔒', x * s + 82, y * s + 18); }
    c.restore();
  }
  function draw() {
    const cv = ctx.pane && ctx.pane.querySelector('#mbCanvas');
    if (!cv || !g) return;
    const c = cv.getContext('2d'), s = 100, pz = g.lv.pz;
    const grd = c.createLinearGradient(0, 0, 0, 600); grd.addColorStop(0, '#e3f2fd'); grd.addColorStop(1, '#fff8e1');
    c.fillStyle = grd; c.fillRect(0, 0, 800, 600);
    c.strokeStyle = 'rgba(100,130,170,.18)'; c.lineWidth = 2;
    for (let x = 1; x < W; x++) { c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, 600); c.stroke(); }
    for (let y = 1; y < H; y++) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(800, y * s); c.stroke(); }
    // 終點杯子
    const [gx, gy] = pz.goal, glow = (g.run && g.run.win) || g.done ? 1 : 0.5 + 0.3 * Math.sin(Date.now() / 300);
    c.fillStyle = `rgba(255,213,79,${glow})`; c.fillRect(gx * s + 6, gy * s + 6, s - 12, s - 12);
    c.font = '54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏆', gx * s + 50, gy * s + 54);
    pz.blocks.forEach(([x, y]) => { c.fillStyle = '#8d6e63'; c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); c.fillStyle = '#a1887f'; c.fillRect(x * s + 8, y * s + 8, s - 16, 14); });
    pz.portals.forEach(p => {
      [[p[0], p[1], 'A'], [p[2], p[3], 'B']].forEach(([x, y, t]) => {
        c.beginPath(); c.ellipse(x * s + 50, y * s + 50, 34, 40, 0, 0, Math.PI * 2);
        c.fillStyle = 'rgba(156,39,176,.25)'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#9c27b0'; c.stroke();
        c.fillStyle = '#6a1b9a'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText(t, x * s + 50, y * s + 52);
      });
    });
    (pz.fixed || []).forEach(f => drawPart(c, f[0], f[1], { k: f[2], o: f[3] }, 1, true));
    // 拖曳中的零件，原來的位置畫淡一點
    Object.keys(g.parts).forEach(k => {
      const [x, y] = k.split(',').map(Number);
      drawPart(c, x, y, g.parts[k], drag && drag.from === k && drag.moved ? 0.25 : 1, false);
    });
    if (g.hintAt0 && g.parts[g.hintAt0] && !g.done) {   // v3.78.0：提示放好的零件畫黃色虛線框
      const [hx, hy] = g.hintAt0.split(',').map(Number);
      c.save(); c.setLineDash([14, 9]); c.lineWidth = 7; c.strokeStyle = '#ffb300'; c.strokeRect(hx * s + 5, hy * s + 5, s - 10, s - 10); c.restore();
    }
    // 預覽（拖曳或滑鼠移過去的格子）
    const gh = g.ghost;
    if (gh && !g.run) {
      c.fillStyle = gh.ok ? 'rgba(76,175,80,.18)' : 'rgba(229,57,53,.18)'; c.fillRect(gh.x * s + 3, gh.y * s + 3, s - 6, s - 6);
      if (gh.ok && gh.p) drawPart(c, gh.x, gh.y, gh.p, 0.55, false);
    }
    // 上一次的路線（淡淡的）＋彈珠
    const trail = g.run ? g.run.trail : g.trail;
    if (trail) { c.fillStyle = g.run ? 'rgba(33,150,243,.15)' : 'rgba(33,150,243,.10)'; trail.forEach(t => { c.beginPath(); c.arc(t[0] * s, t[1] * s, R * s * 0.55, 0, Math.PI * 2); c.fill(); }); }
    const b = g.run ? g.run.b : { x: pz.start[0], y: pz.start[1] };
    const bg = c.createRadialGradient(b.x * s - 7, b.y * s - 7, 3, b.x * s, b.y * s, R * s);
    bg.addColorStop(0, '#fff'); bg.addColorStop(0.4, '#42a5f5'); bg.addColorStop(1, '#0d47a1');
    c.fillStyle = bg; c.beginPath(); c.arc(b.x * s, b.y * s, R * s, 0, Math.PI * 2); c.fill();
    ['r', 's', 'b'].forEach(k => { const el = ctx.pane.querySelector('#mbLeft' + k); if (el) el.textContent = `×${inv(pz, k) - used(k)}`; });
    ctx.pane.querySelectorAll('.ng-tool').forEach(bt => {
      bt.classList.toggle('on', bt.dataset.tool === tool);
      if (bt.dataset.tool !== 'x') bt.classList.toggle('mb-empty', inv(pz, bt.dataset.tool) - used(bt.dataset.tool) <= 0);
    });
    const go = ctx.pane.querySelector('#mbGo');
    if (go) go.textContent = g.run && !g.run.win ? '⏹ 停止' : g.done ? '🔁 再播一次' : '▶ 開始';
    const u = ctx.pane.querySelector('#mbUndo'); if (u) u.disabled = !g.undo.length || !!g.run || g.done;
    const cl = ctx.pane.querySelector('#mbClear'); if (cl) cl.disabled = !Object.keys(g.parts).length || !!g.run || g.done;
    if (g.done || g.run) { const hb = ctx.pane.querySelector('#mbHint'); if (hb) hb.disabled = true; } else window.PuppyHint.label('mbHint', g, HINT_MAX);
  }
  function say(m) { const el = ctx.pane.querySelector('#mbMsg'); if (el) el.textContent = m; }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    draw();
    const cv = pane.querySelector('#mbCanvas');
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onHover);
    cv.addEventListener('pointerleave', () => { if (!drag && g && g.ghost) { g.ghost = null; draw(); } });
    pane.querySelectorAll('.ng-tool').forEach(b => {
      b.addEventListener('click', () => { if (b._dragged) { b._dragged = false; return; } tool = b.dataset.tool; fx('tap'); draw(); });
      if (b.dataset.tool !== 'x') b.addEventListener('pointerdown', ev => onPaletteDown(ev, b));
    });
    pane.querySelector('#mbQuit').addEventListener('click', () => { stopRun(); endDrag(); g = null; ctx.back(); });
    pane.querySelector('#mbUndo').addEventListener('click', undo);
    pane.querySelector('#mbClear').addEventListener('click', clearAll);
    pane.querySelector('#mbHint').addEventListener('click', hint);
    const ans = pane.querySelector('#mbAns'); if (ans) ans.addEventListener('click', answer);
    pane.querySelector('#mbGo').addEventListener('click', go);
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function go() {
    if (!g) return;
    if (g.run && !g.run.win) { stopRun(); draw(); say(g.done ? '' : '停下來了，調整一下再試！'); return; }
    run();
  }
  // v3.74.0：📖 解答示範：把答案的零件擺好，自動開始一次
  function answer() {
    if (!g || g.run || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    push();
    g.parts = partsOf(g.lv.pz.sol);
    edited();
    draw();
    say('📖 答案的零件擺好了，看彈珠怎麼滾！');
    run();
  }
  // v3.78.0（老師 12-20：卡關的學生要有協助）：💡 提示＝照參考答案幫你放好一個零件（黃色虛線框），一局最多 HINT_MAX 次，用了少一顆星
  const HINT_MAX = 2;
  function hint() {
    if (!g || g.run || g.done) return;
    const no = window.PuppyHint.why(g, HINT_MAX);
    if (no) { say(no); return; }
    const pz = g.lv.pz, ok = (q, p) => p && p.k === q[2] && p.o === q[3];
    const q = pz.sol.find(z => !ok(z, g.parts[key(z[0], z[1])]));
    if (!q) { say('答案位置的零件都放好了！把多放的零件收回來，再按「▶ 開始」。'); return; }
    push();
    const k = key(q[0], q[1]);
    delete g.parts[k];
    if (used(q[2]) >= inv(pz, q[2])) {   // 這種零件用完了：先收回一個「不在答案位置」的
      const extra = Object.keys(g.parts).find(x => g.parts[x].k === q[2] && !pz.sol.some(z => key(z[0], z[1]) === x && ok(z, g.parts[x])));
      if (extra) delete g.parts[extra];
    }
    g.parts[k] = { k: q[2], o: q[3] };
    g.hints = (g.hints || 0) + 1; g.hintAt0 = k;
    window.PuppyHint.used(g);
    edited(); fx('place'); draw();
    say('💡 黃色框框是答案的一個零件（用了提示，這一關少一顆星）。放好其他的再按「▶ 開始」！');
  }
  function push() { g.undo.push(JSON.stringify(g.parts)); if (g.undo.length > 80) g.undo.shift(); }
  function edited() { if (!g.started) g.started = Date.now(); g.moves++; g.trail = null; }
  function undo() { if (!g || g.run || g.done || !g.undo.length) return; g.parts = JSON.parse(g.undo.pop()); g.trail = null; fx('undo'); draw(); }
  function clearAll() { if (!g || g.run || g.done || !Object.keys(g.parts).length) return; push(); g.parts = {}; edited(); fx('remove'); say('零件全部收回來了。'); draw(); }
  // 螢幕座標 → 格子；在棋盤外回傳 null
  function cellAt(cv, ev) {
    const r = cv.getBoundingClientRect();
    const fx_ = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
    if (fx_ < 0 || fy < 0 || fx_ >= 1 || fy >= 1) return null;
    return { x: Math.floor(fx_ * W), y: Math.floor(fy * H) };
  }
  function canPlace(x, y) {
    const pz = g.lv.pz;
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    return !(pz.blocks.some(b => b[0] === x && b[1] === y) || pz.portals.some(p => (p[0] === x && p[1] === y) || (p[2] === x && p[3] === y)) ||
      (pz.goal[0] === x && pz.goal[1] === y) || (Math.floor(pz.start[0]) === x && Math.floor(pz.start[1]) === y) || (pz.fixed || []).some(f => f[0] === x && f[1] === y));
  }
  const left = k => inv(g.lv.pz, k) - used(k);
  // 這一種零件用完了 → 自動換成還有剩的
  function autoTool() { if (tool !== 'x' && left(tool) <= 0) { const k = ['r', 's', 'b'].find(t => left(t) > 0); if (k) tool = k; } }
  // ── 點一下（舊的操作，也給自動測試用）：放零件／換方向／收回 ──
  function act(x, y) {
    if (!g || g.done || g.run) return false;
    const pz = g.lv.pz, k = key(x, y);
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    if (!canPlace(x, y)) { fx('bad'); say((pz.fixed || []).some(f => f[0] === x && f[1] === y) ? '🔒 這是題目放好的零件，不能動。' : '這一格不能放零件。'); return false; }
    const p = g.parts[k];
    if (p) {
      push();
      if (tool === 'x' || p.k === 's') { delete g.parts[k]; fx('remove'); } else { p.o = p.o ? 0 : 1; lastO[p.k] = p.o; fx('rotate'); }
    } else {
      if (tool === 'x') { say('這格是空的。要放零件，先點上面的零件按鈕。'); return false; }
      if (left(tool) <= 0) { fx('bad'); say(`${KINDS[tool].name}用完了！拿掉一個或換個位置。`); return false; }
      push(); g.parts[k] = { k: tool, o: lastO[tool] }; fx('place');
      autoTool();
    }
    edited();
    draw();
    return true;
  }
  // 把零件從 from 格搬到 (x,y)；to 是空的才搬，是零件就交換
  function move(from, x, y) {
    if (!g || g.done || g.run || !g.parts[from]) return false;
    const to = key(x, y);
    if (to === from) return false;
    if (!canPlace(x, y)) { fx('bad'); say('那一格不能放零件。'); return false; }
    push();
    const p = g.parts[from], q = g.parts[to];
    delete g.parts[from]; g.parts[to] = p; if (q) g.parts[from] = q;
    fx('place'); edited(); draw(); return true;
  }
  function removeAt(k) { if (!g || g.done || g.run || !g.parts[k]) return false; push(); delete g.parts[k]; fx('remove'); edited(); autoTool(); draw(); return true; }
  function dropNew(kind, x, y) {
    if (!g || g.done || g.run) return false;
    if (!canPlace(x, y)) { fx('bad'); say('那一格不能放零件。'); return false; }
    const k = key(x, y), old = g.parts[k];
    if (left(kind) <= 0 && !(old && old.k === kind)) { fx('bad'); say(`${KINDS[kind].name}用完了！先把放好的${KINDS[kind].name}拖出棋盤收回。`); return false; }
    push(); g.parts[k] = { k: kind, o: lastO[kind] }; tool = kind; fx('place'); edited(); autoTool(); draw(); return true;
  }
  // ── 棋盤上的手指／滑鼠 ──
  function onHover(ev) {
    if (!g || drag || g.run || g.done || ev.pointerType === 'touch') return;
    const cv = ev.currentTarget, c = cellAt(cv, ev);
    if (!c) { if (g.ghost) { g.ghost = null; draw(); } return; }
    const p = g.parts[key(c.x, c.y)];
    const gh = p || tool === 'x' ? { x: c.x, y: c.y, ok: canPlace(c.x, c.y), p: null } : { x: c.x, y: c.y, ok: canPlace(c.x, c.y) && left(tool) > 0, p: { k: tool, o: lastO[tool] } };
    if (!g.ghost || g.ghost.x !== gh.x || g.ghost.y !== gh.y || g.ghost.ok !== gh.ok) { g.ghost = gh; draw(); }
  }
  function onDown(ev) {
    if (!g || g.done || g.run) return;
    const cv = ev.currentTarget, c = cellAt(cv, ev);
    if (!c) return;
    ev.preventDefault();
    const k = key(c.x, c.y);
    if (g.parts[k] && tool !== 'x') {
      // 按在零件上：拖曳＝搬家／拖出去收回；沒拖＝點一下（換方向）
      drag = { from: k, kind: g.parts[k].k, cv, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId };
      bindDrag();
    } else act(c.x, c.y);
  }
  function onPaletteDown(ev, btn) {
    if (!g || g.done || g.run) return;
    const cv = ctx.pane.querySelector('#mbCanvas');
    drag = { from: null, kind: btn.dataset.tool, cv, btn, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId };
    bindDrag();
  }
  function bindDrag() { window.addEventListener('pointermove', onDragMove); window.addEventListener('pointerup', onDragUp); window.addEventListener('pointercancel', onDragCancel); }
  function endDrag() {
    window.removeEventListener('pointermove', onDragMove); window.removeEventListener('pointerup', onDragUp); window.removeEventListener('pointercancel', onDragCancel);
    drag = null;
  }
  function onDragMove(ev) {
    if (!drag || ev.pointerId !== drag.id || !g) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 10) return;
    drag.moved = true;
    ev.preventDefault();
    const c = cellAt(drag.cv, ev);
    const p = drag.from ? g.parts[drag.from] : { k: drag.kind, o: lastO[drag.kind] };
    g.ghost = c ? { x: c.x, y: c.y, ok: canPlace(c.x, c.y) && (!!drag.from || left(drag.kind) > 0 || (g.parts[key(c.x, c.y)] || {}).k === drag.kind), p } : null;
    if (!c && drag.from) say('放開手指＝收回這個零件');
    draw();
  }
  function onDragUp(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; endDrag();
    if (!g) return;
    g.ghost = null;
    if (!d.moved) { if (d.from) { const [x, y] = d.from.split(',').map(Number); act(x, y); } else draw(); return; }
    if (d.btn) d.btn._dragged = true;
    setTimeout(() => { if (d.btn) d.btn._dragged = false; }, 0);
    const c = cellAt(d.cv, ev);
    if (d.from) { if (!c) { removeAt(d.from); say('收回來了。'); } else if (!move(d.from, c.x, c.y)) draw(); } else if (c) dropNew(d.kind, c.x, c.y); else draw();
  }
  function onDragCancel() { endDrag(); if (g) { g.ghost = null; draw(); } }
  function stopRun() { if (raf) cancelAnimationFrame(raf); raf = 0; if (g) g.run = null; }
  // replay：過關後再播一次（不給獎勵）
  function run() {
    stopRun();
    const pz = g.lv.pz, replay = g.done;
    if (!g.started) g.started = Date.now();
    if (!replay) g.tries++;
    g.ghost = null;
    g.run = { b: newBall(pz), S: segments(pz, g.parts), trail: [], win: false };
    say(replay ? '🔁 再看一次彈珠怎麼跑！' : '彈珠出發！');
    fx('tap');
    let last = performance.now(), acc = 0, rollT = 0;
    const tickF = now => {
      if (!g || !g.run) return;
      acc += Math.min(0.05, (now - last) / 1000); last = now;
      const R_ = g.run;
      while (acc >= DT) {
        acc -= DT;
        const ev = tick(R_.b, R_.S, pz);
        if (ev === 'spring') fx('bounce'); else if (ev === 'portal' || ev === 'boost') fx('hit'); else if (ev === 'hit') fx('roll');
        if (ev === 'goal') {
          R_.win = true; raf = 0; g.trail = R_.trail;
          if (replay) { fx('win'); g.run = null; draw(); say('🏆 又進杯子了！想再看就再按「🔁 再播一次」。'); return; }
          draw(); finish(); return;
        }
        if (ev === 'stuck') { raf = 0; g.trail = R_.trail; g.run = null; draw(); fx('bad'); say('彈珠停住了，沒進杯子。看看淡藍色的路線卡在哪裡，調整一下再按 ▶ 開始！'); return; }
      }
      if ((rollT += 1) % 2 === 0) { R_.trail.push([R_.b.x, R_.b.y]); if (R_.trail.length > 400) R_.trail.shift(); }
      draw();
      raf = requestAnimationFrame(tickF);
    };
    raf = requestAnimationFrame(tickF);
    draw();
  }
  function finish() {
    g.done = true;
    const sec = Math.max(1, Math.round((Date.now() - g.started) / 1000));
    const lv = g.hints ? Object.assign({}, g.lv, { stars: Math.max(1, g.lv.stars - 1) }) : g.lv;   // v3.78.0：用了提示少一顆星
    g.result = Object.assign({ sec, hints: g.hints || 0 }, ctx.grant(lv, sec, g.moves));
    fx('win');
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.pz-play')); } catch (e) { /* 忽略 */ }
    g.run = null;
    draw();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#mbResult'), r = g.result;
    if (!box || !r) return;
    const idx = LEVELS.indexOf(g.lv), next = LEVELS[idx + 1];
    box.hidden = false;
    box.innerHTML = `<div class="pz-win">🏆 進杯子了！試了 ${g.tries} 次</div>
      <div class="ty-result-grid"><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.hints ? '（用了提示）' : ''}</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <p class="section-sub" style="margin:4px 0;">想再看一次彈珠怎麼跑？按上面的「🔁 再播一次」。</p>
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="mbHome">🏠 回益智選單</button>${next ? '<button class="btn btn-orange" id="mbNext">下一關 ▶</button>' : ''}</div>`;
    box.querySelector('#mbHome').addEventListener('click', () => { stopRun(); g = null; ctx.back(); });
    const nb = box.querySelector('#mbNext'); if (nb) nb.addEventListener('click', () => start(next.id));
    say('');
  }
  const api = {
    attach(c) { ctx = c; },
    home(el) { el.innerHTML = homeHtml(); el.querySelectorAll('[data-mbl]').forEach(b => b.addEventListener('click', () => start(b.dataset.mbl))); },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { stopRun(); endDrag(); },
    LEVELS,
    _t: { start, hint, HINT_MAX, act, move, removeAt, dropNew, run, go, game: () => g, simulate, RAW, partsOf, setTool: t => { tool = t; }, tool: () => tool,
      checkAll() {
        return RAW.every(pz => simulate(pz, partsOf(pz.sol)) && !simulate(pz, {}) &&
          ['r', 's', 'b'].every(k => pz.sol.filter(s => s[2] === k).length <= inv(pz, k)) &&
          pz.sol.every(s => !(pz.fixed || []).some(f => f[0] === s[0] && f[1] === s[1])));
      } }
  };
  window.PuppyMarble = api;
})();
