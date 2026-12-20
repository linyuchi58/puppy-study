// 《汪汪小精靈 學習小伙伴》🧲 磁力彈珠（v3.56.0，益智挑戰的物理設計遊戲）
// 從上面往下看的桌面：一顆「N 極朝上的磁鐵彈珠」會被彈出去。把磁鐵擺在桌上，讓彈珠轉彎、滾進 🚩 洞裡。
//   ・🔴 N 極磁鐵：和彈珠同極 → 互相排斥（推開）；🔵 S 極磁鐵：和彈珠異極 → 互相吸引（拉過來）
//   ・離磁鐵越近，力量越大；太近會被吸住停下來（自然課：同極相斥、異極相吸）
//   ・把磁鐵從下面拖到桌上（每半格對齊）；放好的磁鐵可以拖到別的地方、拖出桌面就收回；點一下換 N／S（有剩才換得了）
//   ・v3.56.1（老師 12-12：拖磁鐵時虛線會跟著彎，學生不用動腦多拖幾次就進洞）：虛線只畫「不放磁鐵時」彈珠會往哪裡走（不會跟著磁鐵變），
//     只有第 1～3 關有、第 4～6 關比較短、第 7 關以後沒有；要自己想磁鐵會把彈珠推去哪裡
//   ・黑洞會吃掉彈珠；木塊會反彈
//   ・每一關都用 simulate() 驗證過有解（電腦把每個位置都試過）
(function () {
  'use strict';
  const W = 8, H = 6, R = 0.2, MR = 0.3, DT = 1 / 120, K = 20, RANGE = 3, FR = 1.0, GOAL = 0.42;
  const KINDS = { s: { ico: '🔵', name: 'S 極磁鐵', short: 'S', col: '#1e88e5', dark: '#0d47a1' }, n: { ico: '🔴', name: 'N 極磁鐵', short: 'N', col: '#e53935', dark: '#b71c1c' } };
  // 每一關：start 彈珠起點；v 彈出去的速度；goal 洞的格子；blocks 木塊；holes 黑洞；fixed 題目放好的磁鐵 [半格x, 半格y, 種類]；
  //   inv 可以用的磁鐵；prev 虛線（不放磁鐵時的路線）畫幾秒，0＝沒有；sol 一種答案（[半格x, 半格y, 種類]，自動測試用）
  const RAW = [
    {start: [0.5, 1.5], v: [5, 0], goal: [5, 3], blocks: [], holes: [], inv: {s: 1}, prev: 1.5, sol: [[3, 6, 's']]},
    {start: [0.5, 4.5], v: [5, 0], goal: [6, 2], blocks: [[7, 4]], holes: [], inv: {s: 1}, prev: 1.5, sol: [[1, 6, 's']]},
    {start: [0.5, 0.5], v: [5, 0], goal: [6, 4], blocks: [[1, 5], [1, 4], [0, 2]], holes: [[3, 3]], inv: {s: 1}, prev: 1.5, sol: [[1, 3, 's']]},
    {start: [5.5, 3.5], v: [-5, 0], goal: [2, 5], blocks: [[2, 1]], holes: [[5, 1], [6, 2]], inv: {n: 1}, prev: 0.8, sol: [[1, 4, 'n']]},
    {start: [1.5, 3.5], v: [2.83, 2.83], goal: [4, 4], blocks: [[2, 2]], holes: [[3, 4], [6, 3]], inv: {n: 1}, prev: 0.8, sol: [[3, 5, 'n']]},
    {start: [3.5, 4.5], v: [3.54, -3.54], goal: [7, 2], blocks: [[5, 5], [2, 1], [2, 5], [1, 3]], holes: [[3, 1], [4, 1]], inv: {s: 1}, prev: 0.8, sol: [[6, 5, 's']]},
    {start: [4.5, 0.5], v: [-3.54, 3.54], goal: [7, 2], blocks: [[3, 0]], holes: [[1, 1], [7, 5], [2, 2]], inv: {n: 1}, prev: 0, sol: [[7, 3, 'n']]},
    {start: [4.5, 4.5], v: [-3.54, 3.54], goal: [1, 1], blocks: [[7, 1], [1, 4]], holes: [[4, 2]], inv: {s: 2}, prev: 0, sol: [[1, 3, 's'], [12, 10, 's']]},
    {start: [2.5, 0.5], v: [0, -4], goal: [1, 3], blocks: [[2, 1], [4, 3], [7, 5], [1, 4]], holes: [], inv: {n: 2}, prev: 0, sol: [[3, 1, 'n'], [12, 2, 'n']]},
    {start: [3.5, 3.5], v: [3.54, -3.54], goal: [5, 5], blocks: [[4, 3], [7, 2], [4, 1], [6, 4], [1, 2]], holes: [[4, 2], [7, 5], [0, 1]], fixed: [[1, 6, 'n']], inv: {s: 1, n: 1}, prev: 0, sol: [[5, 1, 'n'], [9, 10, 's']]},
    {start: [7.5, 0.5], v: [-2.83, -2.83], goal: [2, 0], blocks: [[0, 0], [3, 0], [7, 1], [1, 1]], holes: [], inv: {n: 2}, prev: 0, sol: [[5, 7, 'n'], [15, 5, 'n']]},
    {start: [7.5, 3.5], v: [0, 4], goal: [4, 2], blocks: [[5, 4], [6, 1], [7, 2], [0, 2]], holes: [[1, 2], [2, 3], [3, 3]], fixed: [[5, 9, 'n']], inv: {s: 1, n: 1}, prev: 0, sol: [[11, 5, 's'], [15, 11, 'n']]},
    // v3.74.0（老師 12-18：再加關卡）：tools/magnet_gen.js 產生。單顆磁鐵的關：桌上每個位置都試過，只有 1 個位置進得去；
    //   兩顆磁鐵的關：只放一顆怎麼放都進不去，兩顆隨便擺 3000 次只有 1～2 次會進（答案很少）
    {start: [3.5, 4.5], v: [3.53, -3.53], goal: [7, 0], blocks: [[2, 0], [0, 2], [1, 1], [6, 3], [5, 3]], holes: [[2, 3], [7, 3], [6, 2]], inv: {s: 1}, prev: 0, sol: [[10, 3, 's']]},
    {start: [6.5, 4.5], v: [-3.53, -3.53], goal: [0, 0], blocks: [[3, 3], [0, 5], [1, 0], [7, 1], [7, 0]], holes: [[5, 5], [2, 3], [6, 3]], inv: {n: 1}, prev: 0, sol: [[12, 4, 'n']]},
    {start: [1.5, 5.5], v: [2.83, 2.83], goal: [0, 0], blocks: [[7, 4], [3, 5], [2, 2]], holes: [[6, 0], [7, 1]], inv: {s: 1, n: 1}, prev: 0, sol: [[4, 9, 's'], [5, 11, 'n']]},
    {start: [2.5, 5.5], v: [-2.83, 2.83], goal: [6, 2], blocks: [[4, 3], [0, 0], [6, 4], [0, 4]], holes: [[5, 5], [3, 1]], inv: {s: 1, n: 1}, prev: 0, sol: [[6, 8, 's'], [3, 10, 'n']]},
    {start: [0.5, 4.5], v: [-5, 0], goal: [5, 2], blocks: [[6, 5], [2, 2], [6, 0]], holes: [[7, 0], [4, 5]], inv: {n: 2}, prev: 0, sol: [[2, 11, 'n'], [1, 6, 'n']]}
  ];
  const DESC = ['吸引：S 極', '吸引：S 極', '吸引＋黑洞', '排斥：N 極', '排斥：N 極', '吸引＋黑洞', '排斥＋黑洞', '兩個 S 極', '兩個 N 極', 'N＋S 一起用', '兩個 N 極', '大師', '只有一個位置', '只有一個位置', 'N＋S 缺一不可', 'N＋S 缺一不可', '先撞牆再轉彎'];
  const LEVELS = RAW.map((pz, k) => {
    const tier = k < 4 ? 0 : k < 8 ? 1 : k < 12 ? 2 : 3;
    return { id: 'mg' + String(k + 1).padStart(2, '0'), no: k + 1, name: `磁力彈珠第 ${k + 1} 關`, short: `第 ${k + 1} 關`, desc: DESC[k] || '大師', stars: [1, 2, 3, 4][tier], xp: [3, 6, 10, 14][tier], per: 1, pz };
  });
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const fx = k => { try { window.PuppyFx && window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };
  const key = (x, y) => x + ',' + y;
  const inv = (pz, k) => (pz.inv && pz.inv[k]) || 0;

  // ── 物理 ──
  function walls(pz) {
    const S = [[0, 0, W, 0], [0, 0, 0, H], [W, 0, W, H], [0, H, W, H]];
    pz.blocks.forEach(([x, y]) => { S.push([x, y, x + 1, y], [x, y + 1, x + 1, y + 1], [x, y, x, y + 1], [x + 1, y, x + 1, y + 1]); });
    return S;
  }
  function mags(pz, parts) {
    const M = [];
    (pz.fixed || []).forEach(f => M.push([f[0] / 2, f[1] / 2, f[2]]));
    Object.keys(parts).forEach(k => { const [x, y] = k.split(',').map(Number); M.push([x / 2, y / 2, parts[k]]); });
    return M;
  }
  function newBall(pz) { return { x: pz.start[0], y: pz.start[1], vx: pz.v[0], vy: pz.v[1], t: 0 }; }
  // 跑一步；回傳 'goal'（進洞）、'hole'（掉進黑洞）、'stop'（停住或超過 15 秒）、'hit'（撞到）或 null
  function step(b, S, M, pz) {
    let ev = null;
    for (const m of M) {
      const dx = m[0] - b.x, dy = m[1] - b.y, d = Math.hypot(dx, dy);
      if (d > RANGE || d < 1e-6) continue;
      const f = K / (d * d + 0.2) * (1 - d / RANGE) * (m[2] === 's' ? 1 : -1);
      b.vx += f * dx / d * DT; b.vy += f * dy / d * DT;
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 0) { const ns = Math.max(0, sp - FR * DT); b.vx *= ns / sp; b.vy *= ns / sp; }
    b.x += b.vx * DT; b.y += b.vy * DT; b.t += DT;
    for (const s of S) {
      const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy;
      let t = ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / L2; t = Math.max(0, Math.min(1, t));
      const px = s[0] + t * dx, py = s[1] + t * dy, ex = b.x - px, ey = b.y - py, d = Math.hypot(ex, ey);
      if (d >= R || d === 0) continue;
      const nx = ex / d, ny = ey / d, vn = b.vx * nx + b.vy * ny;
      b.x = px + nx * R; b.y = py + ny * R;
      if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; if (vn < -1.5) ev = 'hit'; }
    }
    for (const m of M) {
      const ex = b.x - m[0], ey = b.y - m[1], d = Math.hypot(ex, ey);
      if (d >= R + MR || d === 0) continue;
      const nx = ex / d, ny = ey / d, vn = b.vx * nx + b.vy * ny;
      b.x = m[0] + nx * (R + MR); b.y = m[1] + ny * (R + MR);
      if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; if (vn < -1.5) ev = 'hit'; }
    }
    if (Math.hypot(b.x - pz.goal[0] - 0.5, b.y - pz.goal[1] - 0.5) < GOAL) return 'goal';
    for (const h of pz.holes) if (Math.hypot(b.x - h[0] - 0.5, b.y - h[1] - 0.5) < 0.34) return 'hole';
    if (Math.hypot(b.vx, b.vy) < 0.12 || b.t > 15) return 'stop';
    return ev;
  }
  function simulate(pz, parts) {
    const S = walls(pz), M = mags(pz, parts), b = newBall(pz);
    for (;;) { const r = step(b, S, M, pz); if (r === 'goal' || r === 'hole' || r === 'stop') return r; }
  }
  // 磁鐵可以放在這裡嗎？（半格座標；不能壓到木塊、離洞、起點、別的磁鐵太近）
  function okSpot(pz, hx, hy, parts, skip) {
    const x = hx / 2, y = hy / 2;
    if (x < 0.4 || y < 0.4 || x > W - 0.4 || y > H - 0.4) return false;
    for (const [bx, by] of pz.blocks) { const dx = Math.max(bx - x, 0, x - bx - 1), dy = Math.max(by - y, 0, y - by - 1); if (Math.hypot(dx, dy) < MR + 0.05) return false; }
    for (const c of pz.holes.concat([pz.goal])) if (Math.hypot(x - c[0] - 0.5, y - c[1] - 0.5) < 0.8) return false;
    if (Math.hypot(x - pz.start[0], y - pz.start[1]) < 0.8) return false;
    for (const f of (pz.fixed || [])) if (Math.hypot(x - f[0] / 2, y - f[1] / 2) < 0.9) return false;
    if (parts) for (const k of Object.keys(parts)) { if (k === skip) continue; const [px, py] = k.split(',').map(Number); if (Math.hypot(hx - px, hy - py) < 1.9) return false; }
    return true;
  }
  const partsOf = sol => { const o = {}; sol.forEach(s => { o[key(s[0], s[1])] = s[2]; }); return o; };

  let ctx = null, g = null, raf = 0, drag = null, sel = null;   // sel：點了哪一種磁鐵按鈕（再點桌面就放）
  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    stopRun();
    g = { lv, parts: {}, undo: [], moves: 0, tries: 0, started: 0, done: false, result: null, run: null, trail: null, ghost: null, preview: null };
    sel = ['s', 'n'].find(k => inv(lv.pz, k)) || null;
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    calcPreview();
    render();
  }
  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<button class="pz-level${wins ? ' done' : ''}" data-mgl="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${wins ? '✅ ' : ''}${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? '今天可以領獎勵' : '今天的獎勵領完了'}</span></button>`;
    };
    return `<h3 class="pz-h3">🧲 磁力彈珠（物理實驗）</h3>
      <p class="section-sub" style="margin-top:0;">桌上的彈珠是一顆 <b style="color:#e53935">N 極</b>小磁鐵。擺好磁鐵，按「🚀 發射」讓彈珠轉彎、滾進 <b>🚩 洞</b>！
      <b style="color:#e53935">🔴 N 極</b>：同極相斥，會<b>推開</b>彈珠；<b style="color:#1e88e5">🔵 S 極</b>：異極相吸，會<b>拉過來</b>。離得越近，力量越大！</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    const pz = g.lv.pz;
    const tb = k => inv(pz, k) ? `<button class="btn btn-soft ng-tool mb-part" data-mag="${k}" title="拖到桌上">${KINDS[k].ico} ${KINDS[k].name} <b id="mgLeft${k}"></b></button>` : '';
    const tips = ['👆 把磁鐵<b>拖</b>到桌上（或點桌面）', '拖出桌面＝收回', '點磁鐵＝換 N／S'];
    if (pz.holes.length) tips.push('⚫ 黑洞會吃掉彈珠');
    return `<div class="card-box pz-play">
      <div class="pz-top"><b class="pz-title">🧲 ${ctx.esc(g.lv.name)}</b><button class="btn btn-soft pz-quit" id="mgQuit">🏠 回益智選單</button></div>
      <div class="pz-msg" id="mgMsg">想一想磁鐵會把彈珠推去哪裡、拉去哪裡，擺好再按「🚀 發射」。</div>
      <canvas class="ng-board mb-board mg-board" id="mgCanvas" width="800" height="600"></canvas>
      <div class="ng-tools mb-tools">
        <button class="btn btn-orange mb-go" id="mgGo">🚀 發射</button>
        ${tb('s')}${tb('n')}
        <button class="btn btn-soft" id="mgUndo">↶ 復原</button>
        <button class="btn btn-soft" id="mgClear" title="全部收回">🗑️ 全收</button>
        <button class="btn btn-soft" id="mgHint">💡 提示</button>
        ${window.PuppyAnswer ? window.PuppyAnswer.btn('mgAns', '📖 解答示範') : ''}
      </div>
      <p class="section-sub pz-tip">${tips.join('　｜　')}</p>
      <div class="pz-result" id="mgResult" hidden></div></div>`;
  }
  const used = k => Object.values(g.parts).filter(p => p === k).length;
  const left = k => inv(g.lv.pz, k) - used(k);
  function calcPreview() {
    const pz = g.lv.pz, S = walls(pz), M = mags(pz, {}), b = newBall(pz), pts = [];   // 不算玩家放的磁鐵（只看題目鎖住的），虛線不會跟著拖曳改變
    const n = Math.round((pz.prev || 0) / DT);
    for (let i = 0; i < n; i++) { const r = step(b, S, M, pz); if (i % 3 === 0) pts.push([b.x, b.y]); if (r === 'goal' || r === 'hole' || r === 'stop') break; }
    g.preview = pts;
  }
  function drawMag(c, x, y, k, a, lock) {
    const s = 100, X = x * s, Y = y * s, K_ = KINDS[k];
    c.save(); c.globalAlpha = a;
    // 力量範圍（淡淡的圈）
    c.beginPath(); c.arc(X, Y, 1.4 * s, 0, Math.PI * 2); c.fillStyle = k === 's' ? 'rgba(30,136,229,.07)' : 'rgba(229,57,53,.07)'; c.fill();
    c.beginPath(); c.arc(X, Y, MR * s, 0, Math.PI * 2); c.fillStyle = lock ? '#78909c' : K_.col; c.fill();
    c.lineWidth = 4; c.strokeStyle = lock ? '#455a64' : K_.dark; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(K_.short, X, Y + 1);
    if (lock) { c.font = '18px sans-serif'; c.fillText('🔒', X + 26, Y - 26); }
    c.restore();
  }
  function draw() {
    const cv = ctx.pane && ctx.pane.querySelector('#mgCanvas');
    if (!cv || !g) return;
    const c = cv.getContext('2d'), s = 100, pz = g.lv.pz;
    c.fillStyle = '#e8f5e9'; c.fillRect(0, 0, 800, 600);
    c.strokeStyle = 'rgba(56,142,60,.13)'; c.lineWidth = 2;
    for (let x = 1; x < W; x++) { c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, 600); c.stroke(); }
    for (let y = 1; y < H; y++) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(800, y * s); c.stroke(); }
    c.lineWidth = 10; c.strokeStyle = '#8d6e63'; c.strokeRect(5, 5, 790, 590);
    pz.blocks.forEach(([x, y]) => { c.fillStyle = '#8d6e63'; c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); c.fillStyle = '#a1887f'; c.fillRect(x * s + 8, y * s + 8, s - 16, 14); });
    pz.holes.forEach(([x, y]) => {
      const gr = c.createRadialGradient(x * s + 50, y * s + 50, 4, x * s + 50, y * s + 50, 36);
      gr.addColorStop(0, '#000'); gr.addColorStop(1, '#455a64');
      c.fillStyle = gr; c.beginPath(); c.arc(x * s + 50, y * s + 50, 34, 0, Math.PI * 2); c.fill();
    });
    // 🚩 洞
    const [gx, gy] = pz.goal, glow = g.done ? 1 : 0.55 + 0.3 * Math.sin(Date.now() / 300);
    c.beginPath(); c.arc(gx * s + 50, gy * s + 50, GOAL * s, 0, Math.PI * 2); c.fillStyle = `rgba(255,213,79,${glow})`; c.fill();
    c.beginPath(); c.arc(gx * s + 50, gy * s + 50, 22, 0, Math.PI * 2); c.fillStyle = '#33691e'; c.fill();
    c.font = '40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚩', gx * s + 62, gy * s + 32);
    // 發射方向箭頭
    const sx = pz.start[0] * s, sy = pz.start[1] * s, vl = Math.hypot(pz.v[0], pz.v[1]);
    c.strokeStyle = 'rgba(255,112,67,.8)'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + pz.v[0] / vl * 60, sy + pz.v[1] / vl * 60); c.stroke();
    (pz.fixed || []).forEach(f => drawMag(c, f[0] / 2, f[1] / 2, f[2], 1, true));
    Object.keys(g.parts).forEach(k => { const [x, y] = k.split(',').map(Number); drawMag(c, x / 2, y / 2, g.parts[k], drag && drag.from === k && drag.moved ? 0.25 : 1, false); });
    const gh = g.ghost;
    if (gh && !g.run) {
      if (gh.ok) drawMag(c, gh.x / 2, gh.y / 2, gh.k, 0.5, false);
      else { c.strokeStyle = 'rgba(229,57,53,.7)'; c.lineWidth = 4; c.beginPath(); c.arc(gh.x * 50, gh.y * 50, MR * s, 0, Math.PI * 2); c.stroke(); }
    }
    // 虛線預告
    if (!g.run && g.preview && g.preview.length) {
      c.fillStyle = 'rgba(255,112,67,.75)';
      g.preview.forEach((p, i) => { if (i % 2) return; c.beginPath(); c.arc(p[0] * s, p[1] * s, 4, 0, Math.PI * 2); c.fill(); });
    }
    const trail = g.run ? g.run.trail : g.trail;
    if (trail) { c.fillStyle = 'rgba(96,125,139,.18)'; trail.forEach(t => { c.beginPath(); c.arc(t[0] * s, t[1] * s, R * s * 0.5, 0, Math.PI * 2); c.fill(); }); }
    const b = g.run ? g.run.b : { x: pz.start[0], y: pz.start[1] };
    if (!(g.run && g.run.gone)) {
      const bg = c.createRadialGradient(b.x * s - 6, b.y * s - 6, 3, b.x * s, b.y * s, R * s);
      bg.addColorStop(0, '#fff'); bg.addColorStop(0.45, '#ef9a9a'); bg.addColorStop(1, '#c62828');
      c.fillStyle = bg; c.beginPath(); c.arc(b.x * s, b.y * s, R * s, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.fillText('N', b.x * s, b.y * s + 1);
    }
    ['s', 'n'].forEach(k => { const el = ctx.pane.querySelector('#mgLeft' + k); if (el) el.textContent = `×${left(k)}`; });
    ctx.pane.querySelectorAll('[data-mag]').forEach(bt => { bt.classList.toggle('mb-empty', left(bt.dataset.mag) <= 0); bt.classList.toggle('on', bt.dataset.mag === sel); });
    const go = ctx.pane.querySelector('#mgGo');
    if (go) go.textContent = g.run ? '⏹ 停止' : g.done ? '🔁 再播一次' : '🚀 發射';
    const u = ctx.pane.querySelector('#mgUndo'); if (u) u.disabled = !g.undo.length || !!g.run || g.done;
    const cl = ctx.pane.querySelector('#mgClear'); if (cl) cl.disabled = !Object.keys(g.parts).length || !!g.run || g.done;
    if (g.hintAt0 && g.parts[g.hintAt0] && !g.done) {   // v3.78.0：提示放好的磁鐵畫黃色虛線圈
      const [hx, hy] = g.hintAt0.split(',').map(Number);
      c.save(); c.setLineDash([14, 9]); c.lineWidth = 6; c.strokeStyle = '#ffb300'; c.beginPath(); c.arc(hx / 2 * s, hy / 2 * s, MR * s + 12, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (g.done || g.run) { const hb = ctx.pane.querySelector('#mgHint'); if (hb) hb.disabled = true; } else window.PuppyHint.label('mgHint', g, HINT_MAX);
  }
  function say(m) { const el = ctx.pane.querySelector('#mgMsg'); if (el) el.textContent = m; }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    draw();
    const cv = pane.querySelector('#mgCanvas');
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onHover);
    cv.addEventListener('pointerleave', () => { if (!drag && g && g.ghost) { g.ghost = null; draw(); } });
    pane.querySelectorAll('[data-mag]').forEach(b => {
      b.addEventListener('pointerdown', ev => onPaletteDown(ev, b));
      b.addEventListener('click', () => { if (b._dragged) { b._dragged = false; return; } sel = b.dataset.mag; fx('tap'); say(`把${KINDS[sel].name}拖到桌上，或直接點桌上想放的地方。`); draw(); });
    });
    pane.querySelector('#mgQuit').addEventListener('click', () => { stopRun(); endDrag(); g = null; ctx.back(); });
    pane.querySelector('#mgUndo').addEventListener('click', undo);
    pane.querySelector('#mgClear').addEventListener('click', clearAll);
    pane.querySelector('#mgGo').addEventListener('click', go);
    const ans = pane.querySelector('#mgAns'); if (ans) ans.addEventListener('click', answer);
    pane.querySelector('#mgHint').addEventListener('click', hint);
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function go() { if (!g) return; if (g.run) { stopRun(); draw(); say(g.done ? '' : '停下來了，調整一下再試！'); return; } run(); }
  // v3.74.0：📖 解答示範：把答案的磁鐵擺好，自動發射一次
  function answer() {
    if (!g || g.run || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    push();
    g.parts = partsOf(g.lv.pz.sol);
    edited();
    draw();
    say('📖 答案的磁鐵擺好了，看彈珠怎麼跑！');
    run();
  }
  // v3.78.0（老師 12-20：卡關的學生要有協助）：💡 提示＝照參考答案幫你放好一顆磁鐵（黃色虛線圈），一局最多 HINT_MAX 次，用了少一顆星
  const HINT_MAX = 2;
  function hint() {
    if (!g || g.run || g.done) return;
    const no = window.PuppyHint.why(g, HINT_MAX);
    if (no) { say(no); return; }
    const pz = g.lv.pz;
    const q = pz.sol.find(z => g.parts[key(z[0], z[1])] !== z[2]);
    if (!q) { say('答案位置的磁鐵都放好了！把多放的磁鐵收回來，再按「🚀 發射」。'); return; }
    push();
    const k = key(q[0], q[1]), inSol = x => pz.sol.some(z => key(z[0], z[1]) === x && g.parts[x] === z[2]);
    Object.keys(g.parts).forEach(x => { const [px, py] = x.split(',').map(Number); if (Math.hypot(q[0] - px, q[1] - py) < 1.9 && !inSol(x)) delete g.parts[x]; });   // 太靠近的先收回
    if (used(q[2]) >= inv(pz, q[2])) { const extra = Object.keys(g.parts).find(x => g.parts[x] === q[2] && !inSol(x)); if (extra) delete g.parts[extra]; }
    g.parts[k] = q[2];
    g.hints = (g.hints || 0) + 1; g.hintAt0 = k;
    window.PuppyHint.used(g);
    edited(); fx('place'); draw();
    say('💡 黃色圈圈是答案的一顆磁鐵（用了提示，這一關少一顆星）。放好其他的再按「🚀 發射」！');
  }
  function push() { g.undo.push(JSON.stringify(g.parts)); if (g.undo.length > 80) g.undo.shift(); }
  function edited() { if (!g.started) g.started = Date.now(); g.moves++; g.trail = null; calcPreview(); }
  function undo() { if (!g || g.run || g.done || !g.undo.length) return; g.parts = JSON.parse(g.undo.pop()); g.trail = null; calcPreview(); fx('undo'); draw(); }
  function clearAll() { if (!g || g.run || g.done || !Object.keys(g.parts).length) return; push(); g.parts = {}; edited(); fx('remove'); say('磁鐵全部收回來了。'); draw(); }
  // 螢幕座標 → 半格座標；在桌面外回傳 null
  function spotAt(cv, ev) {
    const r = cv.getBoundingClientRect();
    const fx_ = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
    if (fx_ < 0 || fy < 0 || fx_ >= 1 || fy >= 1) return null;
    return { x: Math.min(15, Math.max(1, Math.round(fx_ * W * 2))), y: Math.min(11, Math.max(1, Math.round(fy * H * 2))) };
  }
  // 點到哪一顆放好的磁鐵（半徑內）
  function magAt(cv, ev) {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
    let best = null, bd = 0.5;
    Object.keys(g.parts).forEach(k => { const [hx, hy] = k.split(',').map(Number), d = Math.hypot(hx / 2 - x, hy / 2 - y); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function place(kind, hx, hy) {
    if (!g || g.done || g.run) return false;
    if (left(kind) <= 0) { fx('bad'); say(`${KINDS[kind].name}用完了！先把放好的拖出桌面收回。`); return false; }
    if (!okSpot(g.lv.pz, hx, hy, g.parts)) { fx('bad'); say('這裡不能放（太靠近木塊、洞、彈珠或別的磁鐵）。'); return false; }
    push(); g.parts[key(hx, hy)] = kind; fx('place'); edited(); draw(); return true;
  }
  function move(from, hx, hy) {
    if (!g || g.done || g.run || !g.parts[from]) return false;
    const to = key(hx, hy);
    if (to === from) return false;
    if (!okSpot(g.lv.pz, hx, hy, g.parts, from)) { fx('bad'); say('這裡不能放（太靠近木塊、洞、彈珠或別的磁鐵）。'); return false; }
    push(); g.parts[to] = g.parts[from]; delete g.parts[from]; fx('place'); edited(); draw(); return true;
  }
  function removeAt(k) { if (!g || g.done || g.run || !g.parts[k]) return false; push(); delete g.parts[k]; fx('remove'); edited(); draw(); return true; }
  function flip(k) {
    if (!g || g.done || g.run || !g.parts[k]) return false;
    const to = g.parts[k] === 's' ? 'n' : 's';
    if (left(to) <= 0) { fx('bad'); say(`沒有剩下的${KINDS[to].name}可以換。`); return false; }
    push(); g.parts[k] = to; fx('rotate'); edited(); say(`換成${KINDS[to].name}了：${to === 'n' ? '同極相斥，會推開彈珠' : '異極相吸，會把彈珠拉過來'}。`); draw(); return true;
  }
  function onHover(ev) {
    if (!g || drag || g.run || g.done || ev.pointerType === 'touch') return;
    const cv = ev.currentTarget, onMag = magAt(cv, ev);
    cv.style.cursor = onMag ? 'grab' : 'default';
  }
  function onDown(ev) {
    if (!g || g.done || g.run) return;
    const cv = ev.currentTarget, k = magAt(cv, ev);
    if (!k) {
      const sp = spotAt(cv, ev);
      if (!sp) return;
      if (sel && left(sel) <= 0) { const o = ['s', 'n'].find(t => left(t) > 0); if (o) sel = o; }
      if (sel && left(sel) > 0) place(sel, sp.x, sp.y); else say('磁鐵都放完了。要搬家就拖著走，拖出桌面＝收回。');
      return;
    }
    ev.preventDefault();
    drag = { from: k, kind: g.parts[k], cv, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId };
    bindDrag();
  }
  function onPaletteDown(ev, btn) {
    if (!g || g.done || g.run) return;
    drag = { from: null, kind: btn.dataset.mag, cv: ctx.pane.querySelector('#mgCanvas'), btn, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId };
    bindDrag();
  }
  function bindDrag() { window.addEventListener('pointermove', onDragMove); window.addEventListener('pointerup', onDragUp); window.addEventListener('pointercancel', onDragCancel); }
  function endDrag() { window.removeEventListener('pointermove', onDragMove); window.removeEventListener('pointerup', onDragUp); window.removeEventListener('pointercancel', onDragCancel); drag = null; }
  function onDragMove(ev) {
    if (!drag || ev.pointerId !== drag.id || !g) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 10) return;
    drag.moved = true;
    ev.preventDefault();
    const sp = spotAt(drag.cv, ev);
    g.ghost = sp ? { x: sp.x, y: sp.y, k: drag.kind, ok: okSpot(g.lv.pz, sp.x, sp.y, g.parts, drag.from) && (!!drag.from || left(drag.kind) > 0) } : null;
    if (!sp && drag.from) say('放開手指＝收回這顆磁鐵');
    draw();
  }
  function onDragUp(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; endDrag();
    if (!g) return;
    g.ghost = null;
    if (!d.moved) { if (d.from) flip(d.from); else draw(); return; }
    if (d.btn) { d.btn._dragged = true; setTimeout(() => { d.btn._dragged = false; }, 0); }
    const sp = spotAt(d.cv, ev);
    if (d.from) { if (!sp) { removeAt(d.from); say('收回來了。'); } else if (!move(d.from, sp.x, sp.y)) draw(); } else if (sp) place(d.kind, sp.x, sp.y); else draw();
  }
  function onDragCancel() { endDrag(); if (g) { g.ghost = null; draw(); } }
  function stopRun() { if (raf) cancelAnimationFrame(raf); raf = 0; if (g) g.run = null; }
  function run() {
    stopRun();
    const pz = g.lv.pz, replay = g.done;
    if (!g.started) g.started = Date.now();
    if (!replay) g.tries++;
    g.ghost = null;
    g.run = { b: newBall(pz), S: walls(pz), M: mags(pz, g.parts), trail: [], gone: false };
    say(replay ? '🔁 再看一次彈珠怎麼跑！' : '發射！');
    fx('tap');
    let last = performance.now(), acc = 0, n = 0;
    const tickF = now => {
      if (!g || !g.run) return;
      acc += Math.min(0.05, (now - last) / 1000); last = now;
      const R_ = g.run;
      while (acc >= DT) {
        acc -= DT;
        const ev = step(R_.b, R_.S, R_.M, pz);
        if (ev === 'hit') fx('roll');
        if (ev === 'goal') {
          raf = 0; g.trail = R_.trail;
          if (replay) { fx('win'); g.run = null; draw(); say('🚩 又進洞了！想再看就再按「🔁 再播一次」。'); return; }
          g.run = null; finish(); return;
        }
        if (ev === 'hole' || ev === 'stop') {
          raf = 0; g.trail = R_.trail; g.run = null; draw(); fx('bad');
          say(ev === 'hole' ? '⚫ 掉進黑洞了！移動一下磁鐵再試。' : (nearMag(R_.b, R_.M) ? '🧲 彈珠被磁鐵吸住了！離遠一點，或換成 N 極推推看。' : '彈珠停下來了，沒進洞。看看灰色的路線，調整一下再發射！'));
          return;
        }
      }
      if ((n += 1) % 2 === 0) { R_.trail.push([R_.b.x, R_.b.y]); if (R_.trail.length > 400) R_.trail.shift(); }
      draw();
      raf = requestAnimationFrame(tickF);
    };
    raf = requestAnimationFrame(tickF);
    draw();
  }
  const nearMag = (b, M) => M.some(m => m[2] === 's' && Math.hypot(b.x - m[0], b.y - m[1]) < R + MR + 0.05);
  function finish() {
    g.done = true;
    const sec = Math.max(1, Math.round((Date.now() - g.started) / 1000));
    const lv = g.hints ? Object.assign({}, g.lv, { stars: Math.max(1, g.lv.stars - 1) }) : g.lv;   // v3.78.0：用了提示少一顆星
    g.result = Object.assign({ sec, hints: g.hints || 0 }, ctx.grant(lv, sec, g.moves));
    fx('win');
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.pz-play')); } catch (e) { /* 忽略 */ }
    draw();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#mgResult'), r = g.result;
    if (!box || !r) return;
    const idx = LEVELS.indexOf(g.lv), next = LEVELS[idx + 1];
    box.hidden = false;
    box.innerHTML = `<div class="pz-win">🚩 進洞了！試了 ${g.tries} 次</div>
      <div class="ty-result-grid"><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.hints ? '（用了提示）' : ''}</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <p class="section-sub" style="margin:4px 0;">想再看一次彈珠怎麼跑？按上面的「🔁 再播一次」。</p>
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="mgHome">🏠 回益智選單</button>${next ? '<button class="btn btn-orange" id="mgNext">下一關 ▶</button>' : ''}</div>`;
    box.querySelector('#mgHome').addEventListener('click', () => { stopRun(); g = null; ctx.back(); });
    const nb = box.querySelector('#mgNext'); if (nb) nb.addEventListener('click', () => start(next.id));
    say('');
  }
  const api = {
    attach(c) { ctx = c; },
    home(el) { el.innerHTML = homeHtml(); el.querySelectorAll('[data-mgl]').forEach(b => b.addEventListener('click', () => start(b.dataset.mgl))); },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { stopRun(); endDrag(); },
    LEVELS,
    _t: { start, hint, HINT_MAX, place, move, flip, removeAt, run, go, game: () => g, simulate, okSpot, RAW, partsOf,
      checkAll() {
        return RAW.every(pz => simulate(pz, partsOf(pz.sol)) === 'goal' && simulate(pz, {}) !== 'goal' &&
          ['s', 'n'].every(k => pz.sol.filter(s => s[2] === k).length <= inv(pz, k)) &&
          pz.sol.every((s, i) => okSpot(pz, s[0], s[1], partsOf(pz.sol.filter((_, j) => j !== i)))));
      } }
  };
  window.PuppyMagnet = api;
})();
