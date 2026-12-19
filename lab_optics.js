// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🔦 光線魔法師—反射與折射（v3.36.0，國小中高年級～國中基礎）
// A. 反射：雷射筆＋1～2 面可以拖曳、旋轉的平面鏡；光碰到鏡子依「入射角＝反射角」反射（程式用向量算：r＝d－2(d·n)n）。
// B. 折射：上面空氣、下面水或玻璃；光斜斜射進水裡會「偏向法線」（程式裡用折射率：水 1.33、玻璃 1.5，畫面上不出現公式）。
//    還有生活觀察：水底硬幣看起來比較淺（從眼睛反推光路，延長線找出「看起來的位置」）、筷子在水面看起來折斷。
// 角度一律從「法線」量起（課本的入射角、反射角、折射角）。
(function () {
  'use strict';

  const W = 800, H = 500, SURF = 250;
  const N_OF = { water: 1.33, glass: 1.5 };
  const NAME_OF = { water: '水', glass: '玻璃' };
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  const r1 = v => Math.round(v * 10) / 10;

  // ════════════════════════════════════════════════════════════════════
  //  反射的光路
  // ════════════════════════════════════════════════════════════════════
  function mEnds(m) { const c = Math.cos(rad(m.a)) * m.len / 2, s = Math.sin(rad(m.a)) * m.len / 2; return [m.x - c, m.y - s, m.x + c, m.y + s]; }
  function segHit(px, py, dx, dy, x1, y1, x2, y2) {
    const ex = x2 - x1, ey = y2 - y1, den = cross(dx, dy, ex, ey);
    if (Math.abs(den) < 1e-9) return -1;
    const t = cross(x1 - px, y1 - py, ex, ey) / den, u = cross(x1 - px, y1 - py, dx, dy) / den;
    return t > 1e-6 && u >= 0 && u <= 1 ? t : -1;
  }
  function circleHit(px, py, dx, dy, cx, cy, r) {
    const fx = px - cx, fy = py - cy, b = fx * dx + fy * dy, c = fx * fx + fy * fy - r * r, disc = b * b - c;
    if (disc < 0) return -1;
    const t = -b - Math.sqrt(disc);
    return t > 1e-6 ? t : -1;
  }
  function borderT(px, py, dx, dy) {
    let t = 1e9;
    if (dx > 0) t = Math.min(t, (W - px) / dx); if (dx < 0) t = Math.min(t, -px / dx);
    if (dy > 0) t = Math.min(t, (H - py) / dy); if (dy < 0) t = Math.min(t, -py / dy);
    return t;
  }
  // 回傳 { pts:[[x,y]...], hits:[{x,y,nx,ny,dx,dy,rx,ry,inc}], hitTarget, bounces }
  function traceRefl(sc) {
    let px = sc.laser.x, py = sc.laser.y, dx = Math.cos(rad(sc.laser.a)), dy = Math.sin(rad(sc.laser.a));
    const pts = [[px, py]], hits = [];
    let hitTarget = false;
    for (let k = 0; k < 14; k++) {
      let best = borderT(px, py, dx, dy), kind = 'edge', obj = null;
      sc.mirrors.forEach(m => { const e = mEnds(m), t = segHit(px, py, dx, dy, e[0], e[1], e[2], e[3]); if (t > 0 && t < best) { best = t; kind = 'mirror'; obj = m; } });
      (sc.walls || []).forEach(w => { const t = segHit(px, py, dx, dy, w[0], w[1], w[2], w[3]); if (t > 0 && t < best) { best = t; kind = 'wall'; } });
      if (sc.target) { const t = circleHit(px, py, dx, dy, sc.target.x, sc.target.y, sc.target.r); if (t > 0 && t < best) { best = t; kind = 'target'; } }
      px += dx * best; py += dy * best;
      pts.push([px, py]);
      if (kind !== 'mirror') { hitTarget = kind === 'target'; break; }
      const e = mEnds(obj), ex = e[2] - e[0], ey = e[3] - e[1], L = Math.hypot(ex, ey);
      let nx = -ey / L, ny = ex / L;
      const dn = dx * nx + dy * ny;
      if (dn > 0) { nx = -nx; ny = -ny; }   // 法線朝向光來的那一邊
      const rx = dx - 2 * (dx * nx + dy * ny) * nx, ry = dy - 2 * (dx * nx + dy * ny) * ny;
      hits.push({ x: px, y: py, nx, ny, dx, dy, rx, ry, inc: deg(Math.acos(Math.min(1, Math.abs(dn)))) });
      dx = rx; dy = ry;
    }
    return { pts, hits, hitTarget, bounces: hits.length };
  }

  // ════════════════════════════════════════════════════════════════════
  //  折射：從空氣（y < SURF）射進介質
  // ════════════════════════════════════════════════════════════════════
  // 光從 (x,y) 往 (dx,dy) 走（dy > 0），打到水面後的路徑
  function traceRefr(x, y, a, n, bottom) {
    const dx = Math.cos(rad(a)), dy = Math.sin(rad(a));
    if (dy <= 0.01) return { pts: [[x, y], [x + dx * 1200, y + dy * 1200]], miss: true };
    const t = (SURF - y) / dy, px = x + dx * t;
    const sinI = dx, sinR = sinI / n, cosR = Math.sqrt(1 - sinR * sinR);
    const tb = ((bottom || H) - SURF) / cosR;
    return { pts: [[x, y], [px, SURF], [px + sinR * tb, SURF + cosR * tb]], P: [px, SURF], inc: deg(Math.asin(Math.abs(sinI))), ref: deg(Math.asin(Math.abs(sinR))), sgn: Math.sign(dx) || 1, refl: [px + sinI * 160, SURF - dy * 160] };
  }
  // 水底的東西（cx,cy）射到眼睛（ex,ey）：找水面上的折射點（二分法），再把眼睛看過去的方向延長，找出「看起來的位置」
  function apparent(cx, cy, ex, ey, n) {
    let lo = Math.min(cx, ex), hi = Math.max(cx, ex);
    const f = x => n * (x - cx) / Math.hypot(x - cx, SURF - cy) - (ex - x) / Math.hypot(ex - x, ey - SURF);
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if ((f(lo) < 0) === (f(m) < 0)) lo = m; else hi = m; }
    const px = (lo + hi) / 2, kx = (px - ex) / (SURF - ey), ay = SURF + (cx - px) / kx;
    return { px, ay };
  }

  // ════════════════════════════════════════════════════════════════════
  //  場景與任務
  // ════════════════════════════════════════════════════════════════════
  function freeRefl() { return { laser: { x: 110, y: 380, a: -30 }, mirrors: [{ x: 420, y: 170, a: 10, len: 150 }, { x: 640, y: 330, a: 60, len: 150 }], walls: [], target: null, move: true }; }
  const TASKS = [
    { id: 'loO1', ico: '🎯', short: '反射打靶', desc: '轉動鏡子繞過牆壁', xp: 6, kind: 'refl',
      text: '雷射被<b>牆壁</b>擋住了！<b>轉動平面鏡</b>（拖鏡子旁邊的 🔄 圓點，或按「⟲ ⟳」微調），讓雷射光反射後打中 ⭐ 星星。',
      scene: () => ({ laser: { x: 90, y: 400, a: -44, lock: true }, mirrors: [{ x: 400, y: 100, a: 30, len: 140, lockMove: true }], walls: [[400, 250, 400, 500]], target: { x: 700, y: 400, r: 30 } }),
      learn: '光碰到鏡子會反射，而且<b>入射角＝反射角</b>（都從「法線」量起）。轉動鏡子，法線跟著轉，反射光的方向就跟著改變。潛望鏡就是用鏡子讓光「轉彎」！' },
    { id: 'loO2', ico: '🪞', short: '雙鏡迷宮', desc: '兩面鏡子反射兩次', xp: 8, kind: 'refl',
      text: '這次要用<b>兩面鏡子</b>：讓雷射光先打到第一面鏡子、再反射到第二面鏡子，最後打中 ⭐ 星星。（先點一下鏡子選它，再用「⟲ ⟳」微調）',
      scene: () => ({ laser: { x: 80, y: 440, a: 0, lock: true }, mirrors: [{ x: 650, y: 440, a: 20, len: 120, lockMove: true }, { x: 650, y: 90, a: -20, len: 120, lockMove: true }], walls: [[0, 260, 560, 260]], target: { x: 150, y: 90, r: 30 }, need: 2 }),
      learn: '每反射一次，入射角都等於反射角。兩面鏡子各轉 45 度，光就能轉兩次 90 度的彎——<b>潛望鏡</b>就是這樣做的！' },
    { id: 'loO3', ico: '💎', short: '水中尋寶', desc: '光進水會偏折', xp: 8, kind: 'aim',
      text: '用雷射光打中水底的<b>寶箱</b>！光從空氣斜斜射進水裡，會在水面<b>偏折</b>。轉好雷射筆的方向，再按「🔦 發射」。',
      scene: () => ({ laser: { x: 110, y: 80, a: Math.round(deg(Math.atan2(375, 450))), fixed: true }, chest: { x: 560, w: 70 }, n: N_OF.water }),
      learn: '光從空氣斜斜射進水裡，會<b>偏向法線</b>（折射角比入射角小），所以直接瞄準寶箱會打太近。要瞄得比寶箱「遠一點」！' },
    { id: 'loO4', ico: '🔍', short: '水和玻璃比一比', desc: '哪一種偏折比較多？', xp: 6, kind: 'quiz',
      text: '在下面的實驗裡切換「水」和「玻璃」，用同樣的角度射進去，觀察光的偏折，然後回答問題。',
      learn: '光從空氣射進<b>玻璃</b>，偏折得比射進<b>水</b>更多（折射角更小）。不同的東西讓光偏折的程度不一樣，眼鏡、放大鏡就是用玻璃或塑膠讓光偏折的。' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `光線・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));
  function chestHit(sc) {
    const tr = traceRefr(sc.laser.x, sc.laser.y, sc.laser.a, sc.n, 470);
    if (tr.miss) return { tr, ok: false };
    const end = tr.pts[2][0];
    return { tr, ok: Math.abs(end - sc.chest.x) <= sc.chest.w / 2 };
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null;
  const OPT = { normal: true, ang: true, ext: true };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_optics_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_optics_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);

  function newScene(task, tab) {
    const s = { task, tab: tab || 'refl', tries: 0, done: false, t0: Date.now(), drag: null, sel: null, shot: false, med: 'water', inc: 40, mode: 'laser' };
    if (task && task.kind === 'refl') { s.tab = 'refl'; s.sc = task.scene(); s.sel = 'm0'; }
    else if (task && task.kind === 'aim') { s.tab = 'aim'; s.sc = task.scene(); s.sel = 'laser'; }
    else if (task && task.kind === 'quiz') { s.tab = 'refr'; }
    else s.sc = freeRefl();
    return s;
  }

  // ── 小工具：箭頭線、角度弧 ──
  const beam = (pts, cls) => `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" class="${cls || 'lo-beam'}"/>`;
  function arc(x, y, a1, a2, r, color) {   // 從角度 a1 畫到 a2（度，SVG 座標），走比較短的那邊
    let d = ((a2 - a1) % 360 + 540) % 360 - 180;
    const x1 = x + r * Math.cos(rad(a1)), y1 = y + r * Math.sin(rad(a1)), x2 = x + r * Math.cos(rad(a1 + d)), y2 = y + r * Math.sin(rad(a1 + d));
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="3"/>`;
  }
  function label(x, y, txt, color) { return `<g font-size="15" font-weight="900"><rect x="${x - 4}" y="${y - 16}" width="${txt.length * 15 + 8}" height="22" rx="6" fill="#fff" opacity=".88"/><text x="${x}" y="${y}" fill="${color}">${txt}</text></g>`; }
  function laserSvg(L, knob) {
    const a = L.a;
    return `<g transform="translate(${L.x} ${L.y}) rotate(${a})">
      <rect x="-46" y="-11" width="56" height="22" rx="6" fill="#455a64" stroke="#263238" stroke-width="2" ${L.lock || L.fixed ? '' : 'data-h="laser" style="cursor:move"'}/>
      <rect x="6" y="-7" width="10" height="14" rx="2" fill="#ef5350"/><circle cx="-30" cy="0" r="4" fill="#ffca28"/></g>
      ${knob ? `<circle cx="${L.x + 70 * Math.cos(rad(a))}" cy="${L.y + 70 * Math.sin(rad(a))}" r="15" fill="#fff" stroke="#e53935" stroke-width="3" data-h="laserRot" style="cursor:grab"/><text x="${L.x + 70 * Math.cos(rad(a))}" y="${L.y + 70 * Math.sin(rad(a)) + 5}" text-anchor="middle" font-size="14" pointer-events="none">🔄</text>` : ''}`;
  }

  function reflSvg() {
    const sc = S.sc, tr = traceRefl(sc);
    let h = `<rect width="${W}" height="${H}" fill="#14213d"/>`;
    for (let x = 50; x < W; x += 50) h += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#1f2f55" stroke-width="1"/>`;
    for (let y = 50; y < H; y += 50) h += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#1f2f55" stroke-width="1"/>`;
    (sc.walls || []).forEach(w => { h += `<line x1="${w[0]}" y1="${w[1]}" x2="${w[2]}" y2="${w[3]}" stroke="#a1887f" stroke-width="18" stroke-linecap="square"/><line x1="${w[0]}" y1="${w[1]}" x2="${w[2]}" y2="${w[3]}" stroke="#6d4c41" stroke-width="18" stroke-dasharray="14 4" opacity=".6"/>`; });
    if (sc.target) h += `<circle cx="${sc.target.x}" cy="${sc.target.y}" r="${sc.target.r}" fill="${tr.hitTarget ? '#ffeb3b' : '#283c6b'}" stroke="#ffd54f" stroke-width="3"/><text x="${sc.target.x}" y="${sc.target.y + 11}" text-anchor="middle" font-size="30">⭐</text>`;
    h += beam(tr.pts, 'lo-beam glow') + beam(tr.pts);
    // 法線、角度
    tr.hits.forEach(q => {
      if (OPT.normal) h += `<line x1="${q.x - q.nx * 70}" y1="${q.y - q.ny * 70}" x2="${q.x + q.nx * 70}" y2="${q.y + q.ny * 70}" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/>`;
      if (OPT.ang && q.inc > 0.5) {
        const an = deg(Math.atan2(q.ny, q.nx)), ai = deg(Math.atan2(-q.dy, -q.dx)), ar = deg(Math.atan2(q.ry, q.rx));
        h += arc(q.x, q.y, an, ai, 34, '#4fc3f7') + arc(q.x, q.y, an, ar, 44, '#ffb74d');
        const v = Math.round(q.inc);
        const lx = q.x + q.nx * 64, ly = q.y + q.ny * 64;
        h += label(lx - 60, ly - 4, `入射角 ${v}°`, '#0277bd') + label(lx - 60, ly + 20, `反射角 ${v}°`, '#e65100');
      }
    });
    // 鏡子
    sc.mirrors.forEach((m, i) => {
      const e = mEnds(m), on = S.sel === 'm' + i;
      h += `<line x1="${e[0]}" y1="${e[1]}" x2="${e[2]}" y2="${e[3]}" stroke="${on ? '#80deea' : '#b0bec5'}" stroke-width="12" stroke-linecap="round" ${m.lockMove ? `data-h="msel${i}"` : `data-h="m${i}" style="cursor:move"`}/>
        <line x1="${e[0]}" y1="${e[1]}" x2="${e[2]}" y2="${e[3]}" stroke="#e0f7fa" stroke-width="4" stroke-linecap="round" pointer-events="none"/>
        <circle cx="${e[2]}" cy="${e[3]}" r="15" fill="#fff" stroke="${on ? '#00acc1' : '#78909c'}" stroke-width="3" data-h="mr${i}" style="cursor:grab"/><text x="${e[2]}" y="${e[3] + 5}" text-anchor="middle" font-size="14" pointer-events="none">🔄</text>`;
    });
    h += laserSvg(sc.laser, !sc.laser.lock);
    if (tr.hitTarget) h += `<text x="${W / 2}" y="40" text-anchor="middle" font-size="26" font-weight="900" fill="#ffeb3b">🎯 命中！</text>`;
    return { h, tr };
  }

  function waterBg(med) {
    const c = med === 'glass' ? '#b2ebf2' : '#64b5f6';
    return `<rect width="${W}" height="${SURF}" fill="#e3f2fd"/><rect y="${SURF}" width="${W}" height="${H - SURF}" fill="${c}" opacity="${med === 'glass' ? .8 : .6}"/>
      ${med === 'glass' ? `<path d="${Array.from({ length: 16 }, (_, i) => `M${i * 60} ${SURF} l120 ${H - SURF}`).join(' ')}" stroke="#fff" stroke-width="2" opacity=".35"/>` : ''}
      <line x1="0" y1="${SURF}" x2="${W}" y2="${SURF}" stroke="#1565c0" stroke-width="3"/>
      <text x="16" y="30" font-size="18" font-weight="900" fill="#1565c0">空氣</text><text x="16" y="${SURF + 30}" font-size="18" font-weight="900" fill="#0d47a1">${NAME_OF[med]}</text>`;
  }
  function refrSvg() {
    const s = S, n = N_OF[s.med], O = [W / 2, SURF];
    let h = waterBg(s.med);
    if (s.mode === 'laser') {
      const i = s.inc, Lx = O[0] - 210 * Math.sin(rad(i)), Ly = O[1] - 210 * Math.cos(rad(i));
      const a = deg(Math.atan2(O[1] - Ly, O[0] - Lx));
      const tr = traceRefr(Lx, Ly, a, n);
      if (OPT.normal) h += `<line x1="${O[0]}" y1="20" x2="${O[0]}" y2="${H - 20}" stroke="#37474f" stroke-width="2" stroke-dasharray="7 6"/><text x="${O[0] + 6}" y="36" font-size="14" font-weight="900" fill="#37474f">法線</text>`;
      if (OPT.ext) h += `<line x1="${O[0]}" y1="${O[1]}" x2="${O[0] + Math.sin(rad(i)) * 260}" y2="${O[1] + Math.cos(rad(i)) * 260}" stroke="#e53935" stroke-width="3" stroke-dasharray="8 7" opacity=".55"/><text x="${O[0] + Math.sin(rad(i)) * 200 + 8}" y="${O[1] + Math.cos(rad(i)) * 200}" font-size="13" font-weight="800" fill="#c62828">如果不偏折會走這裡</text>`;
      h += `<line x1="${O[0]}" y1="${O[1]}" x2="${tr.refl[0]}" y2="${tr.refl[1]}" stroke="#ef5350" stroke-width="3" opacity=".3"/>`;
      h += beam(tr.pts, 'lo-beam glow') + beam(tr.pts);
      if (OPT.ang) {
        h += arc(O[0], O[1], -90, deg(Math.atan2(Ly - O[1], Lx - O[0])), 46, '#0277bd') + arc(O[0], O[1], 90, deg(Math.atan2(tr.pts[2][1] - O[1], tr.pts[2][0] - O[0])), 56, '#e65100');
        h += label(O[0] - 150, O[1] - 60, `入射角 ${Math.round(tr.inc)}°`, '#0277bd') + label(O[0] + 30, O[1] + 90, `折射角 ${Math.round(tr.ref)}°`, '#e65100');
      }
      h += laserSvg({ x: Lx, y: Ly, a }, false).replace('<rect x="-46"', '<rect data-h="arc" style="cursor:grab" x="-46"');
      h += `<circle cx="${Lx}" cy="${Ly}" r="26" fill="transparent" data-h="arc" style="cursor:grab"/>`;
      h += `<text x="${W - 16}" y="30" text-anchor="end" font-size="14" font-weight="800" fill="#37474f">👆 拖雷射筆繞著轉，改變入射角</text>`;
      return h;
    }
    const E = [690, 70];
    h += `<text x="${E[0]}" y="${E[1] + 12}" text-anchor="middle" font-size="36">👁️</text>`;
    if (s.mode === 'coin') {
      const C = [330, 455], ap = apparent(C[0], C[1], E[0], E[1], n);
      h += `<line x1="${C[0]}" y1="${C[1]}" x2="${ap.px}" y2="${SURF}" class="lo-ray"/><line x1="${ap.px}" y1="${SURF}" x2="${E[0]}" y2="${E[1] + 14}" class="lo-ray"/>`;
      if (OPT.ext) h += `<line x1="${ap.px}" y1="${SURF}" x2="${C[0]}" y2="${ap.ay}" stroke="#ff6f00" stroke-width="3" stroke-dasharray="7 6"/>`;
      if (OPT.normal) h += `<line x1="${ap.px}" y1="${SURF - 80}" x2="${ap.px}" y2="${SURF + 80}" stroke="#37474f" stroke-width="2" stroke-dasharray="7 6"/>`;
      h += `<circle cx="${C[0]}" cy="${C[1]}" r="16" fill="#ffb300" stroke="#e65100" stroke-width="3"/><text x="${C[0] + 24}" y="${C[1] + 6}" font-size="14" font-weight="900" fill="#4e342e">真正的硬幣</text>`;
      h += `<circle cx="${C[0]}" cy="${ap.ay}" r="16" fill="#ffe082" stroke="#ff8f00" stroke-width="3" stroke-dasharray="4 3" opacity=".85"/><text x="${C[0] - 24}" y="${ap.ay + 6}" text-anchor="end" font-size="14" font-weight="900" fill="#e65100">看起來在這裡</text>`;
      h += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="16" font-weight="900" fill="#0d47a1">水底的硬幣看起來比真正的位置「淺」，好像浮起來了！</text>`;
      return h;
    }
    // 筷子
    const A = [230, 110], B = [540, 440], t0 = (SURF - A[1]) / (B[1] - A[1]), Sx = A[0] + (B[0] - A[0]) * t0;
    const Bapp = [B[0], SURF + (B[1] - SURF) / n];
    if (OPT.ext) h += `<line x1="${Sx}" y1="${SURF}" x2="${B[0]}" y2="${B[1]}" stroke="#8d6e63" stroke-width="10" stroke-linecap="round" stroke-dasharray="10 8" opacity=".45"/><text x="${B[0] + 14}" y="${B[1]}" font-size="13" font-weight="800" fill="#4e342e">真正的位置</text>`;
    h += `<line x1="${A[0]}" y1="${A[1]}" x2="${Sx}" y2="${SURF}" stroke="#a1887f" stroke-width="12" stroke-linecap="round"/><line x1="${Sx}" y1="${SURF}" x2="${Bapp[0]}" y2="${Bapp[1]}" stroke="#a1887f" stroke-width="12" stroke-linecap="round"/>`;
    h += `<text x="${Bapp[0] + 14}" y="${Bapp[1] + 4}" font-size="13" font-weight="800" fill="#e65100">看起來的樣子</text>`;
    h += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="16" font-weight="900" fill="#0d47a1">放進水裡的筷子，看起來在水面「折斷」了，水裡那段也變淺了！</text>`;
    return h;
  }

  function aimSvg() {
    const sc = S.sc, res = chestHit(sc);
    let h = waterBg('water');
    h += `<rect x="0" y="470" width="${W}" height="30" fill="#c8a165"/>`;
    h += `<g><rect x="${sc.chest.x - sc.chest.w / 2}" y="440" width="${sc.chest.w}" height="34" rx="6" fill="#8d6e63" stroke="#4e342e" stroke-width="3"/><rect x="${sc.chest.x - sc.chest.w / 2}" y="440" width="${sc.chest.w}" height="10" fill="#ffca28"/><text x="${sc.chest.x}" y="470" text-anchor="middle" font-size="18">💎</text></g>`;
    if (OPT.normal && S.shot && !res.tr.miss) h += `<line x1="${res.tr.P[0]}" y1="${SURF - 90}" x2="${res.tr.P[0]}" y2="${SURF + 90}" stroke="#37474f" stroke-width="2" stroke-dasharray="7 6"/>`;
    // 瞄準線（虛線，直直看過去的方向）
    const dx = Math.cos(rad(sc.laser.a)), dy = Math.sin(rad(sc.laser.a));
    h += `<line x1="${sc.laser.x}" y1="${sc.laser.y}" x2="${sc.laser.x + dx * 900}" y2="${sc.laser.y + dy * 900}" stroke="#e53935" stroke-width="2" stroke-dasharray="4 8" opacity=".5"/>`;
    if (S.shot) {
      h += beam(res.tr.pts, 'lo-beam glow') + beam(res.tr.pts);
      if (OPT.ang && !res.tr.miss) h += label(res.tr.P[0] + 10, SURF - 14, `入射角 ${Math.round(res.tr.inc)}°`, '#0277bd') + label(res.tr.P[0] + 10, SURF + 30, `折射角 ${Math.round(res.tr.ref)}°`, '#e65100');
    }
    h += laserSvg(sc.laser, true);
    h += `<text x="${W - 16}" y="30" text-anchor="end" font-size="14" font-weight="800" fill="#37474f">紅色虛線＝雷射筆瞄準的方向</text>`;
    return h;
  }

  function paint() {
    const svg = $('#loSvg'); if (!svg) return;
    if (S.tab === 'refl') {
      const r = reflSvg(); svg.innerHTML = r.h;
      if (S.task && !S.done && r.tr.hitTarget && r.tr.bounces >= (S.sc.need || 1)) { S.done = true; setTimeout(finish, 500); }
      const el = $('#lbInfo'); if (el) el.innerHTML = r.tr.hits.length ? r.tr.hits.map((q, i) => `第 ${i + 1} 次反射：入射角 ${Math.round(q.inc)}°＝反射角 ${Math.round(q.inc)}°`).join('<br>') : '光還沒碰到鏡子。';
    } else if (S.tab === 'aim') { svg.innerHTML = aimSvg(); }
    else {
      svg.innerHTML = refrSvg();
      const el = $('#lbInfo');
      if (el) {
        if (S.mode === 'laser') { const n = N_OF[S.med], sr = Math.sin(rad(S.inc)) / n; el.innerHTML = `從空氣射進<b>${NAME_OF[S.med]}</b><br>入射角 ${Math.round(S.inc)}° → 折射角 ${Math.round(deg(Math.asin(sr)))}°<br>${S.inc < 1 ? '垂直射進去：<b>不會偏折</b>' : '光<b>偏向法線</b>了'}`; }
        else el.innerHTML = S.mode === 'coin' ? '光從硬幣出發，在水面偏折後才進到眼睛。眼睛以為光是直直來的，所以順著光看回去（橘色虛線），硬幣好像比較淺。' : '水裡那段筷子發出的光在水面偏折，看起來位置變淺，所以筷子好像折斷了。';
      }
    }
  }

  // ── 拖曳 ──
  function bindDrag(svg) {
    svg.addEventListener('pointerdown', ev => {
      if (!S) return;
      const t = ev.target.closest('[data-h]');
      if (!t) return;
      const h = t.dataset.h, p = ctx.svgPt(svg, ev);
      ev.preventDefault();
      if (/^msel/.test(h)) { S.sel = 'm' + h.slice(4); ctx.snd('tap'); paint(); return; }
      S.drag = { h, sx: p.x, sy: p.y };
      if (/^m\d/.test(h)) { const m = S.sc.mirrors[+h.slice(1)]; S.drag.ox = m.x - p.x; S.drag.oy = m.y - p.y; S.sel = h; }
      if (/^mr/.test(h)) S.sel = 'm' + h.slice(2);
      if (h === 'laser') { S.drag.ox = S.sc.laser.x - p.x; S.drag.oy = S.sc.laser.y - p.y; }
      if (h === 'laserRot') S.sel = 'laser';
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ctx.snd('tap'); paint();
    });
    svg.addEventListener('pointermove', ev => {
      if (!S || !S.drag) return;
      ev.preventDefault();
      const p = ctx.svgPt(svg, ev), h = S.drag.h, cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (/^m\d/.test(h)) { const m = S.sc.mirrors[+h.slice(1)]; m.x = cl(Math.round(p.x + S.drag.ox), 30, W - 30); m.y = cl(Math.round(p.y + S.drag.oy), 30, H - 30); }
      else if (/^mr/.test(h)) { const m = S.sc.mirrors[+h.slice(2)]; m.a = Math.round(deg(Math.atan2(p.y - m.y, p.x - m.x))); }
      else if (h === 'laser') { S.sc.laser.x = cl(Math.round(p.x + S.drag.ox), 40, W - 40); S.sc.laser.y = cl(Math.round(p.y + S.drag.oy), 30, H - 30); }
      else if (h === 'laserRot') { const L = S.sc.laser; L.a = Math.round(deg(Math.atan2(p.y - L.y, p.x - L.x))); if (S.tab === 'aim') { L.a = cl(L.a, 5, 85); S.shot = false; } }
      else if (h === 'arc') { S.inc = cl(Math.round(deg(Math.atan2(W / 2 - p.x, SURF - p.y))), 0, 80); }
      paint();
    });
    const up = () => { if (S) S.drag = null; };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }
  function nudge(dv) {
    if (!S || S.done && S.task) return;
    if (S.tab === 'refr') { S.inc = Math.max(0, Math.min(80, S.inc + dv)); }
    else if (S.sel === 'laser' && S.sc.laser && !(S.sc.laser.lock)) { S.sc.laser.a += dv; if (S.tab === 'aim') { S.sc.laser.a = Math.max(5, Math.min(85, S.sc.laser.a)); S.shot = false; } }
    else if (S.sel && /^m\d/.test(S.sel)) S.sc.mirrors[+S.sel.slice(1)].a += dv;
    else return;
    ctx.snd('rotate'); paint();
  }

  // ── 畫面組合 ──
  function sideHtml() {
    const s = S;
    let h = `<div class="lb-side"><h4>🔎 科學小提示</h4>${ctx.chk('normal', '法線（虛線）', OPT.normal)}${ctx.chk('ang', '入射角、反射角／折射角', OPT.ang)}`;
    if (s.tab !== 'refl') h += ctx.chk('ext', '光路延長線／真正位置', OPT.ext);
    return h + '<div class="lb-info" id="lbInfo"></div></div>';
  }
  function controlsHtml() {
    const s = S, t = s.task;
    if (s.tab === 'refr') {
      return `<div class="lb-row"><span class="lb-seg">${['water', 'glass'].map(m => `<button data-med="${m}" class="${s.med === m ? 'on' : ''}">${m === 'water' ? '💧 水' : '🧊 玻璃'}</button>`).join('')}</span>
        <span class="lb-seg">${[['laser', '🔦 雷射'], ['coin', '🪙 水底硬幣'], ['stick', '🥢 筷子']].map(([m, n]) => `<button data-mode="${m}" class="${s.mode === m ? 'on' : ''}">${n}</button>`).join('')}</span>
        ${s.mode === 'laser' ? '<button class="btn btn-soft" data-nudge="-1">⟲ 1°</button><button class="btn btn-soft" data-nudge="1">⟳ 1°</button>' : ''}</div>`;
    }
    return `<div class="lb-row" id="lbActs"><button class="btn btn-soft" data-nudge="-1">⟲ 轉 1°</button><button class="btn btn-soft" data-nudge="1">⟳ 轉 1°</button>
      ${t && t.kind === 'aim' ? '<button class="btn btn-orange" id="loFire">🔦 發射</button>' : ''}</div>`;
  }
  function renderPlay() {
    const s = S, t = s.task, k = t ? TASKS.indexOf(t) : -1;
    const title = t ? `🔦 任務 ${k + 1}：${ctx.esc(t.short)}` : '🔦 光線魔法師・自由實驗';
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : `<div class="lb-row"><span class="lb-seg"><button data-tab="refl" class="${s.tab === 'refl' ? 'on' : ''}">🪞 A. 反射實驗</button><button data-tab="refr" class="${s.tab === 'refr' ? 'on' : ''}">💧 B. 折射實驗</button></span></div>`}
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="loSvg"></svg></div>
        <div class="lb-msg" id="lbMsg"></div>${controlsHtml()}<div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(t, s.tab); renderPlay(); } });
    bindDrag($('#loSvg'));
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); paint(); }));
    ctx.pane.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { const tab = b.dataset.tab; S = newScene(null, tab); if (tab === 'refl') S.sc = freeRefl(); ctx.snd('tap'); renderPlay(); }));
    ctx.pane.querySelectorAll('[data-med]').forEach(b => b.addEventListener('click', () => { S.med = b.dataset.med; ctx.snd('tap'); renderPlay(); }));
    ctx.pane.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; ctx.snd('tap'); renderPlay(); }));
    ctx.pane.querySelectorAll('[data-nudge]').forEach(b => b.addEventListener('click', () => nudge(+b.dataset.nudge)));
    const fb = $('#loFire'); if (fb) fb.addEventListener('click', fire);
    const msg = t ? (t.kind === 'refl' ? '拖 🔄 圓點轉鏡子；點一下鏡子可以選它，再用「⟲ ⟳」微調。' : t.kind === 'aim' ? '拖雷射筆前面的 🔄 圓點改變方向，按「🔦 發射」。' : '先觀察，再回答下面的問題。')
      : (s.tab === 'refl' ? '拖鏡子可以移動，拖 🔄 圓點可以旋轉；雷射筆也可以拖、可以轉。' : '');
    say(msg);
    if (t && t.kind === 'quiz') quizHtml();
    paint();
  }
  function say(m, cls) { const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }
  function fire() {
    if (!S || S.done) return;
    S.tries++; S.shot = true;
    const res = chestHit(S.sc);
    ctx.snd('hit');
    paint();
    if (res.ok) { S.done = true; say('💎 打中寶箱了！', 'good'); setTimeout(finish, 600); }
    else {
      ctx.snd('bad');
      const end = res.tr.miss ? 0 : res.tr.pts[2][0];
      say(res.tr.miss ? '光沒有射進水裡喔！' : end < S.sc.chest.x ? '❌ 打得太近了！光進水裡會偏向法線，往下彎。瞄遠一點試試。' : '❌ 打得太遠了，瞄近一點。', 'bad');
    }
  }
  function quizHtml() {
    const q = $('#lbQuiz');
    q.innerHTML = `<div class="lb-task">❓ 用同樣的入射角斜斜射進去，光在哪一種東西裡<b>偏折得比較多</b>（折射角比較小）？</div>
      <div class="lb-row">${[['water', '💧 水'], ['glass', '🧊 玻璃'], ['same', '🤝 一樣多']].map(([k, n]) => `<button class="btn btn-soft" data-ans="${k}">${n}</button>`).join('')}</div>`;
    q.querySelectorAll('[data-ans]').forEach(b => b.addEventListener('click', () => {
      if (S.done) return;
      S.tries++;
      if (b.dataset.ans === 'glass') { S.done = true; ctx.snd('hit'); finish(); }
      else { ctx.snd('bad'); b.disabled = true; say('❌ 再看一次：把入射角固定，切換水和玻璃，比比看「折射角」哪一個比較小。', 'bad'); }
    }));
  }
  function finish() {
    if (!S || !S.task || !view) return;
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k];
    s.done = true;
    const stars = t.kind === 'refl' ? 3 : ctx.triesStars(s.tries);
    setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, s.tries);
    ctx.snd('win');
    const acts = $('#lbActs'); if (acts) acts.hidden = true;
    const box = $('#lbQuiz'), next = TASKS[k + 1];
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn, next: next ? next.short : '' });
    say('', '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }
  function injectCss() {
    if (document.getElementById('loCss')) return;
    const st = document.createElement('style');
    st.id = 'loCss';
    st.textContent = `
.lo-beam{stroke:#ff1744;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.lo-beam.glow{stroke:#ff8a80;stroke-width:11;opacity:.45}
.lo-ray{stroke:#ff6f00;stroke-width:3;fill:none}
`;
    document.head.appendChild(st);
  }

  function startTask(k) { S = newScene(TASKS[k]); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(tab) { S = newScene(null, tab); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) { injectCss(); renderPlay(); } }

  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;">光是<b>直直前進</b>的。碰到鏡子會<b>反射</b>（入射角＝反射角），從空氣斜斜射進水或玻璃會<b>折射</b>（偏折）。</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free:refl"><span class="pz-lv-name">🪞 A. 反射實驗</span><span class="pz-lv-sub">雷射筆＋兩面平面鏡，看法線和角度</span></button>
        <button class="pz-level" data-go="free:refr"><span class="pz-lv-name">💧 B. 折射實驗</span><span class="pz-lv-sub">空氣→水／玻璃，水底硬幣、筷子折斷</span></button></div>
      <h4>🏆 任務挑戰</h4>
      <div class="pz-levels">${TASKS.map((t, k) => {
        const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
        return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
      }).join('')}</div>`;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null;
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(v); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { if (S) S.drag = null; },
    leave() { view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      traceRefl, traceRefr, apparent, chestHit, state: () => S, startTask, startFree, nudge, fire,
      // 自動測試：反射角＝入射角、折射方向正確、每個任務一開始沒過、轉到某個角度一定過得了
      checkAll() {
        const errs = [];
        const one = traceRefl({ laser: { x: 100, y: 300, a: 0 }, mirrors: [{ x: 400, y: 300, a: -45, len: 100 }], walls: [] });
        if (!(one.bounces === 1 && Math.abs(one.hits[0].inc - 45) < 0.01 && Math.abs(one.hits[0].ry + 1) < 1e-6)) errs.push('45 度鏡子要把光轉 90 度往上');
        const sk = traceRefl({ laser: { x: 100, y: 300, a: -20 }, mirrors: [{ x: 400, y: 190, a: 12, len: 200 }], walls: [] }).hits[0];
        if (!sk || Math.abs((sk.dx * sk.nx + sk.dy * sk.ny) + (sk.rx * sk.nx + sk.ry * sk.ny)) > 1e-9) errs.push('入射角≠反射角');
        const tw = traceRefr(300, 100, 50, N_OF.water), tg = traceRefr(300, 100, 50, N_OF.glass);
        if (!(tw.ref < tw.inc && tg.ref < tw.ref)) errs.push('折射：要偏向法線，玻璃比水多');
        if (Math.abs(traceRefr(300, 100, 90, N_OF.water).ref) > 0.01) errs.push('垂直射入不偏折');
        const ap = apparent(330, 455, 690, 70, N_OF.water);
        if (!(ap.ay < 455 && ap.ay > SURF)) errs.push('硬幣看起來要比較淺');
        TASKS.forEach(t => {
          if (t.kind === 'refl') {
            const sc = t.scene(), tr0 = traceRefl(sc);
            if (tr0.hitTarget) errs.push(`${t.id} 一開始就打中`);
            // 暴力找：每面鏡子轉 1 度一格，看有沒有角度組合打得中
            const ms = sc.mirrors; let ok = false;
            if (ms.length === 1) { for (let a = -90; a < 90 && !ok; a++) { ms[0].a = a; const r = traceRefl(sc); ok = r.hitTarget && r.bounces >= (sc.need || 1); } }
            else { for (let a = -90; a < 90 && !ok; a++) for (let b2 = -90; b2 < 90 && !ok; b2++) { ms[0].a = a; ms[1].a = b2; const r = traceRefl(sc); ok = r.hitTarget && r.bounces >= (sc.need || 1); } }
            if (!ok) errs.push(`${t.id} 轉不出答案`);
          } else if (t.kind === 'aim') {
            const sc = t.scene();
            if (chestHit(sc).ok) errs.push(`${t.id} 直接瞄準就打中（應該要打歪）`);
            let ok = false; for (let a = 5; a <= 85 && !ok; a++) { sc.laser.a = a; ok = chestHit(sc).ok; }
            if (!ok) errs.push(`${t.id} 轉不出答案`);
          }
        });
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabOptics = api;
})();
