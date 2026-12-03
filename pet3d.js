// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 v3.47.0：3D 角色畫法（Puppy3D）
// 從桌面版 character3d.py 移植：puppy3d/1 角色檔（橢球、膠囊、圓柱、圓錐、圓角方塊）
//   → 正交投影 → 深度排序 → 外框＋四層光影。旋轉順序、光源、外框、衣服疊放規則都和桌面版一樣。
// 角色資料由 qq_dragon.js 等檔案放進 window.PUPPY_3D_DATA。
//   Puppy3D.drawStatic(ctx, 角色, 選項)：頭像、圖鑑卡、寵物卡用（不會動，或給時間 t 輕輕呼吸）
//   new Puppy3D.Actor(角色)：走來走去的寵物用（pet_engine.js），依狗狗大腦的狀態做走路、坐下、睡覺、被拎起…
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = u => u * u * (3 - 2 * u);
  const rad = d => d * Math.PI / 180;

  const GROUP_ORDER = ['body', 'leg_l', 'leg_r', 'head', 'arm_l', 'arm_r', 'tail', 'face', 'ear_l', 'ear_r'];
  const PARENT = { body: null, leg_l: null, leg_r: null, head: 'body', arm_l: 'body', arm_r: 'body', tail: 'body', face: 'head', ear_l: 'head', ear_r: 'head' };
  const GROUP_BIAS = { leg_l: -0.3, leg_r: -0.3, tail: -0.2, body: 0, arm_l: 0.1, arm_r: 0.1, head: 0.3, ear_l: 0.2, ear_r: 0.2, face: 0.6 };
  const SLOTS = ['head_top', 'face', 'body', 'hand_l', 'hand_r', 'back'];
  const SLOT_GROUP = { head_top: 'head', face: 'head', body: 'body', hand_l: 'arm_l', hand_r: 'arm_r', back: 'body' };
  const SLOT_NAMES = { head_top: '頭頂', face: '臉上', body: '身體', hand_l: '左手', hand_r: '右手', back: '背後' };
  const LAYERS = [[0.86, 0.18, 1], [0.56, 0.44, 2], [0.20, 0.70, 3]];   // （縮小比例, 光源偏移, 顏色層）
  const L0 = [-0.42, 0.62, 0.66];
  const Ln = Math.hypot(L0[0], L0[1], L0[2]);
  const LIGHT = [L0[0] / Ln, L0[1] / Ln, L0[2] / Ln];   // 左上前方

  // ── 3×3 矩陣（9 個數字，列優先） ──
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function mm(A, B) {
    return [A[0] * B[0] + A[1] * B[3] + A[2] * B[6], A[0] * B[1] + A[1] * B[4] + A[2] * B[7], A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
      A[3] * B[0] + A[4] * B[3] + A[5] * B[6], A[3] * B[1] + A[4] * B[4] + A[5] * B[7], A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
      A[6] * B[0] + A[7] * B[3] + A[8] * B[6], A[6] * B[1] + A[7] * B[4] + A[8] * B[7], A[6] * B[2] + A[7] * B[5] + A[8] * B[8]];
  }
  function mv(A, v) {
    return [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  }
  function rotX(d) { const a = rad(d), c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function rotY(d) { const a = rad(d), c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function rotZ(d) { const a = rad(d), c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
  function rotXYZ(rx, ry, rz) {   // x→y→z 的順序（和桌面版一樣）
    if (!rx && !ry && !rz) return I3;
    return mm(rotZ(rz), mm(rotY(ry), rotX(rx)));
  }
  const diag = (a, b, c) => [a, 0, 0, 0, b, 0, 0, 0, c];

  // ── 顏色 ──
  function rgb(c) {
    c = String(c || '#888888').replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    return [parseInt(c.slice(0, 2), 16) || 0, parseInt(c.slice(2, 4), 16) || 0, parseInt(c.slice(4, 6), 16) || 0];
  }
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const SHADE = {};
  function shade(c, f) {   // f>1 往白色混、f<1 變暗（和桌面版一樣）
    const k = c + '|' + f;
    if (SHADE[k]) return SHADE[k];
    let [r, g, b] = rgb(c);
    if (f >= 1) { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; } else { r *= f; g *= f; b *= f; }
    return (SHADE[k] = hex(r, g, b));
  }
  function luminance(c) { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function outlineColor(main) {
    const lum = luminance(main);
    if (lum < 0.22) return '#6b6f78';
    return shade(main, 0.30 + 0.22 * (1 - lum));
  }
  const COLS = {};
  function colors(c) {
    return COLS[c] || (COLS[c] = [shade(c, 0.80), c, shade(c, 1.11), shade(c, 1.32), shade(c, 0.50)]);
  }

  // ── 2D 輪廓小工具 ──
  const CIRC = {};
  function circle(n) {
    if (!CIRC[n]) { CIRC[n] = []; for (let k = 0; k < n; k++) CIRC[n].push([Math.cos(TAU * k / n), Math.sin(TAU * k / n)]); }
    return CIRC[n];
  }
  function hull(pts) {
    const seen = new Set();
    pts = pts.filter(p => { const k = p[0].toFixed(4) + ',' + p[1].toFixed(4); if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length <= 2) return pts;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  // 橢圓（U、W 兩個半軸）沿著線段 ±D 掃過的外形 → 膠囊、圓柱
  function swept(Dx, Dy, Ux, Uy, Wx, Wy, n) {
    const UxD = Ux * Dy - Uy * Dx, WxD = Wx * Dy - Wy * Dx;
    const th = (UxD || WxD) ? Math.atan2(WxD, UxD) : 0;
    const ct = Math.cos(th), st = Math.sin(th);
    const half = Math.max(2, n >> 1);
    const cm = -st, sm = ct;
    const tx = -Ux * sm + Wx * cm, ty = -Uy * sm + Wy * cm;
    const det = Ux * Wy - Uy * Wx;
    const s1 = (ty * Dx - tx * Dy) * (det >= 0 ? 1 : -1) >= 0 ? 1 : -1;
    const out = [];
    const circ = circle(2 * half);
    for (let k = 0; k <= 2 * half; k++) {
      const [ca, sa] = circ[k % (2 * half)];
      const co = ct * ca - st * sa, si = st * ca + ct * sa;
      const ex = Ux * co + Wx * si, ey = Uy * co + Wy * si;
      const sd = k <= half ? s1 : -s1;
      out.push([ex + sd * Dx, ey + sd * Dy]);
      if (k === half) out.push([ex - s1 * Dx, ey - s1 * Dy]);
    }
    return out;
  }
  function roundHull(pts, r) {
    const h = hull(pts);
    const n = h.length;
    if (n < 3) {
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return circle(10).map(([co, si]) => [cx + r * co, cy + r * si]);
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = h[(i - 1 + n) % n], [bx, by] = h[i], [cx, cy] = h[(i + 1) % n];
      const a0 = Math.atan2(-(bx - ax), (by - ay));
      let a1 = Math.atan2(-(cx - bx), (cy - by));
      while (a1 < a0) a1 += TAU;
      for (let k = 0; k < 3; k++) { const a = a0 + (a1 - a0) * k / 2; out.push([bx + r * Math.cos(a), by + r * Math.sin(a)]); }
    }
    return out;
  }

  // ── 角色檔 → 準備好的模型 ──
  const SHAPES = new Set(['ellipsoid', 'capsule', 'cylinder', 'cone', 'rbox']);
  const num3 = (v, d) => (Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && isFinite(x)) ? v.slice() : d.slice());

  function makePart(d, group) {
    const p = {
      id: String(d.id || ''), group: group || d.group || 'body', shape: SHAPES.has(d.shape) ? d.shape : 'ellipsoid',
      pos: num3(d.pos, [0, 0, 0]), size: num3(d.size, [1, 1, 1]).map(v => Math.max(0.05, Math.abs(v))), rot: num3(d.rot, [0, 0, 0]),
      color: String(d.color || 'main'), zbias: typeof d.zbias === 'number' ? d.zbias : 0, wrap: null
    };
    prepare(p);
    return p;
  }
  function prepare(p) {
    const R = p.R = rotXYZ(p.rot[0], p.rot[1], p.rot[2]);
    const [a, b, c] = p.size;
    switch (p.shape) {
      case 'ellipsoid': p.kd = [mm(R, diag(a, b, c))]; p.vol = a * b * c; break;
      case 'capsule': p.kd = [mv(R, [0, b, 0]), a, mm(R, diag(a, b + a, a))]; p.vol = a * a * (b + a); break;
      case 'cylinder': p.kd = [mv(R, [0, b, 0]), mv(R, [a, 0, 0]), mv(R, [0, 0, c]), mm(R, diag(a, b, c))]; p.vol = a * b * c * 1.2; break;
      case 'cone': p.kd = [mv(R, [0, b, 0]), mv(R, [a, 0, 0]), mv(R, [0, 0, c]), mm(R, diag(a * 0.72, b, c * 0.72))]; p.vol = a * b * c * 0.4; break;
      default: {   // rbox
        const rr = Math.min(a, b, c) * 0.42;
        const M = mm(R, diag(Math.max(0.01, a - rr), Math.max(0.01, b - rr), Math.max(0.01, c - rr)));
        const corners = [];
        [-1, 1].forEach(sx => [-1, 1].forEach(sy => [-1, 1].forEach(sz => corners.push(mv(M, [sx, sy, sz])))));
        p.kd = [corners, rr, mm(R, diag(a, b, c))];
        p.vol = a * b * c * 1.4;
      }
    }
    p.eq = p.kd[p.kd.length - 1];
  }

  function corePart(parts, group) {
    let best = null;
    parts.forEach(p => { if (p.group === group && (!best || p.vol > best.vol)) best = p; });
    return best;
  }
  // 包住身體的衣服（洋裝、外套…）：左右、前後的大小都接近本體，而且中心在本體裡面（和桌面版一樣）
  function isWrap(q, core) {
    if (!core || !['ellipsoid', 'cone', 'cylinder', 'rbox'].includes(q.shape)) return false;
    const [cx, cy, cz] = core.pos, [a, b, c] = core.size;
    return q.size[0] >= a * 0.8 && q.size[2] >= c * 0.8 && Math.abs(q.pos[0] - cx) < a * 0.5 &&
      Math.abs(q.pos[2] - cz) < c * 0.6 && Math.abs(q.pos[1] - cy) < b * 1.6;
  }

  function buildModel(data) {
    const m = { name: data.name || '角色', palette: Object.assign({ main: '#C98B5A', sub: '#F3DCC2', accent: '#E86A92', cheek: '#FFB3C7', dark: '#3A2A22' }, data.palette || {}) };
    m.variants = data.variants || {};
    m.pivots = {};
    Object.entries(data.pivots || {}).forEach(([g, v]) => { m.pivots[g] = num3(v, [0, 0, 0]); });
    if (!m.pivots.body) m.pivots.body = [0, 30, 0];
    if (!m.pivots.head) m.pivots.head = [0, 52, 0];
    m.pivots.face = m.pivots.head;
    m.attach = {};
    Object.entries(data.attach || {}).forEach(([s, v]) => { m.attach[s] = num3(v, [0, 0, 0]); });
    m.parts = (data.parts || []).map(d => makePart(d));
    const hp = m.parts.filter(p => p.group === 'head');
    m.faceRef = hp.length ? hp.reduce((a, b) => (b.vol > a.vol ? b : a)).pos : m.pivots.head;
    m.headR = hp.length ? hp.reduce((a, b) => (b.vol > a.vol ? b : a)).size[0] : 20;
    m.expr = {};
    Object.entries(data.expressions || {}).forEach(([k, list]) => { m.expr[k] = (list || []).map(d => makePart(d, 'face')); });
    m.outfits = {};
    Object.entries(data.outfits || {}).forEach(([id, o]) => {
      const slot = SLOTS.includes(o.slot) ? o.slot : null;
      if (!slot) return;
      const g = SLOT_GROUP[slot];
      const at = m.attach[slot] || [0, 0, 0];
      const core = ['body', 'back', 'head_top'].includes(slot) ? corePart(m.parts, g) : null;
      const qs = (o.parts || []).map(d => {
        const q = makePart(Object.assign({}, d, { pos: num3(d.pos, [0, 0, 0]).map((v, i) => v + at[i]) }), g);
        q.wrap = isWrap(q, core);
        return q;
      });
      if (qs.some(q => q.wrap)) qs.forEach(q => { if (!q.wrap) q.wrap = 2; });   // 同一件衣服上的小配件畫在衣服上面
      m.outfits[id] = { id, name: o.name || id, icon: o.icon || '🎁', slot, parts: qs };
    });
    return m;
  }

  const MODELS = {};
  function model(id) {
    if (MODELS[id]) return MODELS[id];
    const data = window.PUPPY_3D_DATA && window.PUPPY_3D_DATA[id];
    if (!data) return null;
    try { MODELS[id] = buildModel(data); } catch (e) { MODELS[id] = null; }
    return MODELS[id];
  }

  // ── 群組變換（姿勢 → 每個群組的旋轉＋位移） ──
  function transforms(pivots, pose, view) {
    const G = {};
    GROUP_ORDER.forEach(g => {
      const a = pose[g];
      const p = pivots[g] || [0, 0, 0];
      let R = I3, b = [0, 0, 0];
      if (a) {
        R = rotXYZ(a[0], a[1], a[2]);
        const rp = mv(R, p);
        b = [p[0] - rp[0] + (a[3] || 0), p[1] - rp[1] + (a[4] || 0), p[2] - rp[2] + (a[5] || 0)];
      }
      const par = PARENT[g];
      if (par) {
        const [Mp, bp] = G[par];
        const bb = mv(Mp, b);
        R = mm(Mp, R);
        b = [bb[0] + bp[0], bb[1] + bp[1], bb[2] + bp[2]];
      }
      G[g] = [R, b];
    });
    const sq = Math.max(0.4, view.squash || 1);
    const k = 1 / Math.sqrt(sq);
    const Rr = mm(rotZ(view.rollModel || 0), mm(rotY(view.yaw || 0), mm(rotX(view.pitch || 0), diag(k, sq, k))));
    const tr = view.root || [0, 0, 0];
    const out = {};
    Object.entries(G).forEach(([g, [M, b]]) => {
      const bb = mv(Rr, b);
      out[g] = [mm(Rr, M), [bb[0] + tr[0], bb[1] + tr[1], bb[2] + tr[2]]];
    });
    return out;
  }
  function viewPoint(G, group, pt) {
    const [M, b] = G[group] || G.body;
    const v = mv(M, pt);
    return [v[0] + b[0], v[1] + b[1], v[2] + b[2]];
  }
  function projection(view) {   // 螢幕 x = sc·x、螢幕 y = −sc·y（y 往上），可整體繞某一點旋轉
    const sc = view.scale, roll = view.roll || 0;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const ox = view.ox, oy = view.oy;
    const px = view.roll_px != null ? view.roll_px : ox, py = view.roll_py != null ? view.roll_py : oy;
    return [cr * sc, sr * sc, sr * sc, -cr * sc, px + cr * (ox - px) - sr * (oy - py), py + sr * (ox - px) + cr * (oy - py)];
  }
  const project = (Q, v) => [Q[0] * v[0] + Q[1] * v[1] + Q[4], Q[2] * v[0] + Q[3] * v[1] + Q[5]];

  // 包住身體的衣服畫在本體所有零件的前面；頭、臉、靠近鏡頭的手繼續畫在衣服前面（和桌面版一樣）
  function layerWraps(draw) {
    const fronts = {}, centers = {};
    draw.forEach(d => {
      if (d.p.wrap) return;
      fronts[d.g] = Math.max(fronts[d.g] == null ? -1e9 : fronts[d.g], d.depth);
      if (!centers[d.g] || d.p.vol > centers[d.g][1]) centers[d.g] = [d.depth, d.p.vol];
    });
    const lift = {};
    ['body', 'head'].forEach(g => { if (draw.some(d => d.g === g && d.p.wrap === true) && fronts[g] != null) lift[g] = fronts[g] + 0.05; });
    if (!Object.keys(lift).length) return;
    const bc = (centers.body || [0])[0];
    if (lift.body != null && lift.head != null) lift.head += lift.body - bc + 0.1;
    draw.forEach(d => {
      const g = d.g, w = d.p.wrap;
      let dep = d.depth;
      if (w && lift[g] != null) dep = lift[g] + (w === 2 ? 0.12 : 0) + dep * 1e-3;
      else if (lift.body != null && ['head', 'face', 'ear_l', 'ear_r'].includes(g)) dep += lift.body - bc + 0.1;
      else if (lift.body != null && (g === 'arm_l' || g === 'arm_r') && dep > bc) dep += lift.body - bc + 0.08;
      if (lift.head != null && g === 'face') dep = Math.max(dep, lift.head + 0.06 + dep * 1e-3);
      d.depth = dep;
    });
  }

  // 平滑的封閉曲線（和桌面版 Tk 的 smooth 多邊形差不多）
  function smoothPath(ctx, cx, cy, rel, s, ox, oy) {
    const n = rel.length;
    if (n < 3) return;
    const P = i => { const q = rel[(i + n) % n]; return [cx + ox + q[0] * s, cy + oy + q[1] * s]; };
    let a = P(0), b = P(1);
    ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 1; i <= n; i++) {
      a = P(i); b = P(i + 1);
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    ctx.closePath();
  }

  // ── 主繪圖 ──
  // items：[[零件, 群組], …]；view：{ scale, ox, oy, yaw, pitch, squash, root, roll… }；回傳畫面上的重要位置
  function render(ctx, m, items, pose, view, pal, opts) {
    opts = opts || {};
    const G = transforms(m.pivots, pose, view);
    const Q = projection(view);
    const [q00, q01, q10, q11, qx, qy] = Q;
    const fc = viewPoint(G, 'face', m.faceRef);
    const draw = [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    items.forEach(([p, grp], idx) => {
      const [M, b] = G[grp] || G.body;
      const [px, py, pz] = p.pos;
      const cx3 = M[0] * px + M[1] * py + M[2] * pz + b[0];
      const cy3 = M[3] * px + M[4] * py + M[5] * pz + b[1];
      const cz3 = M[6] * px + M[7] * py + M[8] * pz + b[2];
      if (grp === 'face') {   // 臉轉到側邊以後，背面那一邊的眼睛、嘴巴不畫
        const vx = cx3 - fc[0], vy = cy3 - fc[1], vz = cz3 - fc[2];
        if (vz < 0.2 * Math.hypot(vx, vy, vz)) return;
      }
      const cx = q00 * cx3 + q01 * cy3 + qx;
      const cy = q10 * cx3 + q11 * cy3 + qy;
      const A = mm(M, p.eq);
      const B00 = q00 * A[0] + q01 * A[3], B01 = q00 * A[1] + q01 * A[4], B02 = q00 * A[2] + q01 * A[5];
      const B10 = q10 * A[0] + q11 * A[3], B11 = q10 * A[1] + q11 * A[4], B12 = q10 * A[2] + q11 * A[5];
      const E00 = B00 * B00 + B01 * B01 + B02 * B02;
      const E01 = B00 * B10 + B01 * B11 + B02 * B12;
      const E11 = B10 * B10 + B11 * B11 + B12 * B12;
      const l11 = E00 > 1e-9 ? Math.sqrt(E00) : 1e-4;
      const l21 = E01 / l11;
      const l22 = Math.sqrt(Math.max(E11 - l21 * l21, 1e-8));
      const rs = Math.sqrt(l11 * l22);
      const n = rs > 18 ? 16 : rs > 8 ? 12 : rs > 4 ? 10 : 8;
      let rel;
      const kd = p.kd;
      if (p.shape === 'ellipsoid') {
        rel = circle(n).map(([co, si]) => [l11 * co, l21 * co + l22 * si]);
      } else if (p.shape === 'capsule') {
        const ax = mv(M, kd[0]);
        const r = kd[1] * view.scale;
        rel = swept(q00 * ax[0] + q01 * ax[1], q10 * ax[0] + q11 * ax[1], r, 0, 0, r, n);
      } else if (p.shape === 'cylinder' || p.shape === 'cone') {
        const ax = mv(M, kd[0]), u = mv(M, kd[1]), w = mv(M, kd[2]);
        const Dx = q00 * ax[0] + q01 * ax[1], Dy = q10 * ax[0] + q11 * ax[1];
        const Ux = q00 * u[0] + q01 * u[1], Uy = q10 * u[0] + q11 * u[1];
        const Wx = q00 * w[0] + q01 * w[1], Wy = q10 * w[0] + q11 * w[1];
        if (p.shape === 'cylinder') rel = swept(Dx, Dy, Ux, Uy, Wx, Wy, Math.max(n, 12));
        else {
          rel = hull(circle(12).map(([co, si]) => [-Dx + Ux * co + Wx * si, -Dy + Uy * co + Wy * si]).concat([[Dx, Dy]]));
          if (rel.length >= 3) {   // 尖端重複三次，平滑曲線才會保留尖角
            let k = 0, bd = 1e18;
            rel.forEach((q, i) => { const dd = (q[0] - Dx) ** 2 + (q[1] - Dy) ** 2; if (dd < bd) { bd = dd; k = i; } });
            rel = rel.slice(0, k).concat([rel[k], rel[k], rel[k]], rel.slice(k + 1));
          }
        }
      } else {
        const pts2 = kd[0].map(v => { const vv = mv(M, v); return [q00 * vv[0] + q01 * vv[1], q10 * vv[0] + q11 * vv[1]]; });
        rel = roundHull(pts2, kd[1] * view.scale);
      }
      if (!rel || rel.length < 3) return;
      // 光源照到最亮的那一點
      const w0 = A[0] * LIGHT[0] + A[3] * LIGHT[1] + A[6] * LIGHT[2];
      const w1 = A[1] * LIGHT[0] + A[4] * LIGHT[1] + A[7] * LIGHT[2];
      const w2 = A[2] * LIGHT[0] + A[5] * LIGHT[1] + A[8] * LIGHT[2];
      const wn = Math.hypot(w0, w1, w2) || 1;
      const hp0 = (A[0] * w0 + A[1] * w1 + A[2] * w2) / wn;
      const hp1 = (A[3] * w0 + A[4] * w1 + A[5] * w2) / wn;
      let col = p.color;
      if (pal[col]) col = pal[col];
      if (!/^#[0-9a-fA-F]{3,6}$/.test(col)) col = '#999999';
      draw.push({ depth: cz3 + p.zbias + (GROUP_BIAS[grp] || 0) + idx * 1e-4, g: grp, cx, cy, rel, rs, hx: q00 * hp0 + q01 * hp1, hy: q10 * hp0 + q11 * hp1, l11, l21, l22, col, p });
      rel.forEach(([x, y]) => { x0 = Math.min(x0, cx + x); x1 = Math.max(x1, cx + x); y0 = Math.min(y0, cy + y); y1 = Math.max(y1, cy + y); });
    });
    if (draw.some(d => d.p.wrap)) layerWraps(draw);
    draw.sort((a, b) => a.depth - b.depth);
    const S = opts.lineScale || 1;
    const lw = Math.max(1, 0.9 * S);
    const ow = Math.max(2, 2.4 * S);
    ctx.save();
    ctx.lineJoin = 'round';
    if (opts.silhouette) {   // 還沒解鎖：剪影
      ctx.fillStyle = opts.silhouette;
      draw.forEach(d => { ctx.beginPath(); smoothPath(ctx, d.cx, d.cy, d.rel, 1, 0, 0); ctx.fill(); });
      ctx.restore();
      return { G, Q, box: [x0, y0, x1, y1] };
    }
    if (opts.outline !== false) {   // 外框：先把每個零件畫粗一點的深色，整隻就有一圈輪廓
      const olc = outlineColor(pal.main || '#888888');
      ctx.fillStyle = olc;
      ctx.strokeStyle = olc;
      ctx.lineWidth = ow;
      draw.forEach(d => {
        if (d.g === 'face' || d.rs < 4.5) return;
        ctx.beginPath(); smoothPath(ctx, d.cx, d.cy, d.rel, 1, 0, 0); ctx.fill(); ctx.stroke();
      });
    }
    draw.forEach(d => {
      const cs = colors(d.col);
      ctx.beginPath();
      smoothPath(ctx, d.cx, d.cy, d.rel, 1, 0, 0);
      if (d.rs < 3) {
        ctx.fillStyle = d.col; ctx.fill();
        ctx.strokeStyle = cs[4]; ctx.lineWidth = 1; ctx.stroke();
        return;
      }
      ctx.fillStyle = cs[0]; ctx.fill();
      ctx.strokeStyle = cs[4]; ctx.lineWidth = lw; ctx.stroke();
      const nl = d.rs >= 12 ? 3 : d.rs >= 7 ? 2 : 1;
      for (let i = 0; i < nl; i++) {
        const [s, k, ci] = LAYERS[i];
        let ox = d.hx * k, oy = d.hy * k;
        const yy0 = ox / d.l11, yy1 = (oy - d.l21 * yy0) / d.l22;
        const mag = Math.hypot(yy0, yy1), lim = (1 - s) * 0.92;
        if (mag > lim) { ox *= lim / mag; oy *= lim / mag; }   // 光影不可以跑出零件的輪廓
        ctx.beginPath();
        smoothPath(ctx, d.cx, d.cy, d.rel, s, ox, oy);
        ctx.fillStyle = cs[ci];
        ctx.fill();
      }
    });
    ctx.restore();
    return { G, Q, box: [x0, y0, x1, y1] };
  }

  // ── 動作片段（從桌面版搬來）──
  // 每個關鍵格：{ 群組: [旋轉x, 旋轉y, 旋轉z, 位移x, 位移y, 位移z], root: [位移x, 位移y, 位移z, 轉身, 前後傾, 壓扁] }
  const six = v => { const o = (v || []).slice(0, 6); while (o.length < 6) o.push(0); return o; };
  function K(kw) {
    const out = {};
    Object.entries(kw || {}).forEach(([k, v]) => {
      if (k === 'arms') { out.arm_l = six([v[0], 0, v[1]]); out.arm_r = six([v.length > 2 ? v[2] : v[0], 0, -v[1]]); } else out[k] = six(v);
    });
    return out;
  }
  const SIT = { leg_l: [-84, 7, 0], leg_r: [-84, -7, 0], root: [0, -7, 0, 0, 0, 0], body: [-5, 0, 0], head: [4, 0, 0] };
  const sit = extra => Object.assign({}, SIT, extra || {});
  const CLIPS = {
    idle: { dur: 4, loop: true, expr: 'normal', keys: [[0, K({ arms: [0, 3] })], [2, K({ arms: [0, 6], body: [0, 0, 1.2], head: [0, 0, -2.5], tail: [0, 15, 0] })], [4, K({ arms: [0, 3] })]] },
    look_around: { dur: 3.6, loop: false, expr: 'normal', keys: [[0, K({ arms: [0, 3] })], [0.5, K({ arms: [0, 4], head: [-4, 32, 0], body: [0, 6, 0] })], [1.4, K({ arms: [0, 4], head: [-5, 30, 2], body: [0, 6, 0] })], [2, K({ arms: [0, 4], head: [-2, -32, 0], body: [0, -6, 0] })], [3, K({ arms: [0, 4], head: [-3, -30, -2], body: [0, -6, 0] })], [3.6, K({ arms: [0, 3] })]] },
    walk: { dur: 1, loop: true, expr: 'normal', keys: [
      [0, K({ leg_l: [-24], leg_r: [24], arms: [18, 6, -18], body: [0, 0, 2.5], head: [0, 0, -1.5], tail: [0, 18, 0], root: [0, -1.4] })],
      [0.25, K({ arms: [0, 6], root: [0, 0.4] })],
      [0.5, K({ leg_l: [24], leg_r: [-24], arms: [-18, 6, 18], body: [0, 0, -2.5], head: [0, 0, 1.5], tail: [0, -18, 0], root: [0, -1.4] })],
      [0.75, K({ arms: [0, 6], root: [0, 0.4] })],
      [1, K({ leg_l: [-24], leg_r: [24], arms: [18, 6, -18], body: [0, 0, 2.5], head: [0, 0, -1.5], tail: [0, 18, 0], root: [0, -1.4] })]] },
    run: { dur: 1, loop: true, expr: 'happy', keys: [
      [0, K({ leg_l: [-38], leg_r: [34], arms: [32, 16, -32], body: [0, 0, 3], head: [-6, 0, -2], root: [0, -2.2, 0, 0, 9, 0] })],
      [0.25, K({ arms: [0, 16], head: [-6], root: [0, 1.8, 0, 0, 9, 0] })],
      [0.5, K({ leg_l: [34], leg_r: [-38], arms: [-32, 16, 32], body: [0, 0, -3], head: [-6, 0, 2], root: [0, -2.2, 0, 0, 9, 0] })],
      [0.75, K({ arms: [0, 16], head: [-6], root: [0, 1.8, 0, 0, 9, 0] })],
      [1, K({ leg_l: [-38], leg_r: [34], arms: [32, 16, -32], body: [0, 0, 3], head: [-6, 0, -2], root: [0, -2.2, 0, 0, 9, 0] })]] },
    sit: { dur: 3, loop: true, expr: 'normal', keys: [[0, K(Object.assign({ arms: [-30, 10] }, SIT))], [1.5, K(Object.assign({ arms: [-30, 13] }, sit({ head: [4, 0, 3] })))], [3, K(Object.assign({ arms: [-30, 10] }, SIT))]] },
    sleep: { dur: 3.6, loop: true, expr: 'eyes_closed', keys: [
      [0, K(Object.assign({ arms: [-12, 6] }, sit({ head: [20, 0, 10], body: [6, 0, 2] })))],
      [1.8, K(Object.assign({ arms: [-12, 7] }, sit({ head: [24, 0, 12], body: [7, 0, 2.5, 0, -0.6] })))],
      [3.6, K(Object.assign({ arms: [-12, 6] }, sit({ head: [20, 0, 10], body: [6, 0, 2] })))]] },
    held: { dur: 0.5, loop: true, expr: 'surprised', keys: [
      [0, K({ arm_l: [0, 0, 70], arm_r: [0, 0, -115], leg_l: [-30], leg_r: [25], body: [0, 0, 3], head: [-6] })],
      [0.25, K({ arm_l: [0, 0, 115], arm_r: [0, 0, -70], leg_l: [25], leg_r: [-30], body: [0, 0, -3], head: [-6] })],
      [0.5, K({ arm_l: [0, 0, 70], arm_r: [0, 0, -115], leg_l: [-30], leg_r: [25], body: [0, 0, 3], head: [-6] })]] },
    fall: { dur: 0.6, loop: true, expr: 'mouth_open', keys: [
      [0, K({ arms: [24, 142], leg_l: [-12, 0, 14], leg_r: [12, 0, -14], head: [-8] })],
      [0.3, K({ arms: [24, 124], leg_l: [12, 0, 10], leg_r: [-12, 0, -10], head: [-8] })],
      [0.6, K({ arms: [24, 142], leg_l: [-12, 0, 14], leg_r: [12, 0, -14], head: [-8] })]] },
    land: { dur: 0.5, loop: false, expr: 'normal', exprs: [[0, 'eyes_closed'], [0.24, 'normal']], keys: [[0, K({ arms: [0, 48], leg_l: [0, 0, 6], leg_r: [0, 0, -6], head: [6] })], [0.18, K({ arms: [0, 26] })], [0.5, K({ arms: [0, 3] })]] },
    happy_bounce: { dur: 0.7, loop: true, expr: 'happy', keys: [
      [0, K({ arms: [0, 30], root: [0, 0, 0, 0, 0, -0.05], head: [0, 0, -4] })],
      [0.35, K({ arms: [0, 72], root: [0, 4, 0, 0, 0, 0.04], head: [0, 0, 4] })],
      [0.7, K({ arms: [0, 30], root: [0, 0, 0, 0, 0, -0.05], head: [0, 0, -4] })]] },
    // 網頁版加的：挖洞、伸懶腰（手往下、身體前傾）
    dig: { dur: 0.5, loop: true, expr: 'happy', keys: [[0, K({ arms: [-70, 8, -20], body: [14], head: [10] })], [0.25, K({ arms: [-20, 8, -70], body: [14], head: [10] })], [0.5, K({ arms: [-70, 8, -20], body: [14], head: [10] })]] },
    stretch: { dur: 3, loop: true, expr: 'eyes_closed', keys: [[0, K({ arms: [-150, 8], body: [-4], head: [-12], root: [0, 2, 0, 0, 0, 0.06] })], [1.5, K({ arms: [-160, 12], body: [-6], head: [-14], root: [0, 2.6, 0, 0, 0, 0.07] })], [3, K({ arms: [-150, 8], body: [-4], head: [-12], root: [0, 2, 0, 0, 0, 0.06] })]] }
  };
  function sampleClip(clip, t) {
    const keys = clip.keys, dur = clip.dur;
    t = clip.loop ? (dur > 0 ? ((t % dur) + dur) % dur : 0) : clamp(t, 0, dur);
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
    const [t0, k0] = keys[i], [t1, k1] = keys[Math.min(i + 1, keys.length - 1)];
    const u = t1 > t0 ? smooth(clamp((t - t0) / (t1 - t0), 0, 1)) : 0;
    const out = {};
    new Set(Object.keys(k0).concat(Object.keys(k1))).forEach(g => {
      const a = k0[g], b = k1[g];
      out[g] = !a ? b.map(v => v * u) : !b ? a.map(v => v * (1 - u)) : a.map((x, j) => x + (b[j] - x) * u);
    });
    let expr = clip.expr || 'normal';
    (clip.exprs || []).forEach(([et, en]) => { if (t >= et) expr = en; });
    return [out, expr];
  }
  function blendPose(a, b, w) {
    const out = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach(g => {
      const x = a[g], y = b[g];
      out[g] = !x ? y.map(v => v * w) : !y ? x.map(v => v * (1 - w)) : x.map((p, j) => p + (y[j] - p) * w);
    });
    return out;
  }
  function addPose(pose, g, vals) {
    if (!pose[g]) pose[g] = six(vals);
    else vals.forEach((v, i) => { pose[g][i] += v; });
  }

  // 狗狗大腦的狀態 → 3D 動作（和桌面版 Character3D 一樣的分類，再加上網頁版的才藝）
  const WALK_STATES = new Set(['walk', 'return', 'fetch', 'chase', 'goto_bowl', 'chase_fly']);
  const SIT_STATES = new Set(['sit', 'lie', 'paw', 'play_paws', 'scratch', 'split', 'sniff_paws']);
  const HAPPY_STATES = new Set(['happy', 'cuddle', 'belly_rub', 'belly_up', 'dance', 'roll', 'copter', 'chew_bone', 'bath', 'chase_tail']);
  const STATE_EXPR = { yawn: 'mouth_open', bark: 'mouth_open', angry: 'sad', shake: 'sad', eat: 'happy', lie: 'sleepy', belly_rub: 'shy', cuddle: 'shy', chew_bone: 'drink', paw: 'happy' };
  const BASE_YAW = { idle: 18, look_around: 18, walk: 62, run: 68, sit: 14, sleep: 10, happy_bounce: 12, held: 0, fall: 0, land: 12, dig: 40, stretch: 30 };
  const BLINK_OK = new Set(['normal', 'surprised', 'sad', 'shy', 'mouth_open']);

  function clipFor(st) {
    if (st === 'run') return 'run';
    if (WALK_STATES.has(st)) return 'walk';
    if (st === 'sleep') return 'sleep';
    if (st === 'held') return 'held';
    if (st === 'fall' || st === 'jump') return 'fall';
    if (st === 'land') return 'land';
    if (st === 'dig') return 'dig';
    if (st === 'downdog') return 'stretch';
    if (SIT_STATES.has(st)) return 'sit';
    if (HAPPY_STATES.has(st)) return 'happy_bounce';
    return 'idle';
  }

  // 要畫的零件：身體＋表情＋穿戴（outfits：{ 位置: 代號 }）
  function itemsFor(m, expr, outfits) {
    const out = m.parts.map(p => [p, p.group]);
    (m.expr[expr] || m.expr.normal || []).forEach(p => out.push([p, 'face']));
    Object.entries(outfits || {}).forEach(([slot, oid]) => {
      const o = oid && m.outfits[oid];
      if (o && o.slot === slot) o.parts.forEach(q => out.push([q, q.group]));
    });
    return out;
  }
  function paletteFor(m, variant) {
    return Object.assign({}, m.palette, (variant && m.variants[variant]) || {});
  }

  // 頭頂、眼睛、脖子在畫面上的位置（給 2D 裝飾 PuppyWear.draw 用）
  function wearAnchor(m, info, view) {
    const Q = info.Q, G = info.G;
    const top = project(Q, viewPoint(G, 'head', [0, (m.attach.head_top || [0, 90, 0])[1] - 6, 0]));
    const head = project(Q, viewPoint(G, 'head', m.faceRef));
    const fa = m.attach.face || [0, 73, 20];
    const eye = project(Q, viewPoint(G, 'head', fa));
    const el = project(Q, viewPoint(G, 'head', [10.8, fa[1], fa[2] - 2]));
    const er = project(Q, viewPoint(G, 'head', [-10.8, fa[1], fa[2] - 2]));
    const neck = project(Q, viewPoint(G, 'body', [0, (m.pivots.head || [0, 50, 0])[1] - 1, 12]));
    return {
      hx: head[0], top: top[1], u: m.headR * 0.75 * view.scale, ex: eye[0], ey: eye[1],
      gap: Math.max(4, Math.hypot(el[0] - er[0], el[1] - er[1])), nx: neck[0], ny: neck[1], dir: 0,
      head, headTop: top
    };
  }

  // ── 靜態畫一隻（頭像、圖鑑、寵物卡） ──
  // o：{ cx, bottom, height, expr, yaw, pitch, variant, outfits, t, silhouette, lineScale }
  function drawStatic(ctx, id, o) {
    const m = model(id);
    if (!m || !ctx) return null;
    o = o || {};
    const sc = (o.height || 100) / 100;
    const t = o.t || 0;
    const pose = K({ arms: [0, 4] });
    if (o.pose === 'happy') Object.assign(pose, K({ arms: [0, 40], head: [0, 0, -4] }));
    const br = Math.sin(t * TAU / 2.6);
    addPose(pose, 'body', [0, 0, 0, 0, 0.45 * br]);
    addPose(pose, 'head', [0.6 * br, 0, 0, 0, 0.15 * br]);
    addPose(pose, 'tail', [0, 12 * Math.sin(t * TAU / 1.4), 0]);
    const view = { scale: sc, ox: o.cx, oy: o.bottom, yaw: o.yaw == null ? 22 : o.yaw, pitch: o.pitch || 0, squash: 1, root: [0, 0, 0] };
    const pal = paletteFor(m, o.variant);
    const info = render(ctx, m, itemsFor(m, o.expr || 'normal', o.outfits), pose, view, pal, { lineScale: o.lineScale || Math.max(0.6, sc), silhouette: o.silhouette });
    info.anchor = wearAnchor(m, info, view);
    return info;
  }

  // ── 走來走去的那一隻 ──
  class Actor {
    constructor(id) {
      this.id = id;
      this.anim = { name: null, t: 0, prev: null, bt: 1 };
      this.yaw = 18;
      this.blink = 0;
      this.nextBlink = 1.5 + Math.random() * 2.5;
      this.dbl = false;
      this.lastX = null;
      this.prevState = null;
      this.lookUntil = 0;
      this.nextLook = 6 + Math.random() * 6;
      this.clock = 0;
      this.sq = 0; this.sqv = 0;
      this.spin = 0;
      this.info = null;
    }
    play(name, restart) {
      const a = this.anim;
      if (!CLIPS[name]) name = 'idle';
      if (name === a.name && !restart) return;
      if (a.name) { a.prev = [a.name, a.t]; a.bt = 0; }
      a.name = name; a.t = 0;
    }
    // dog：pet_engine.js 的 Dog（x, y, dir, state, state_t, hx, hy, fx, fy）；o：{ S, variant, outfits, mood }
    draw(ctx, dog, dt, o) {
      const m = model(this.id);
      if (!m) return null;
      o = o || {};
      dt = clamp(dt || 0.016, 0, 0.1);
      this.clock += dt;
      const S = o.S || 1;
      const sc = (o.heightPx || 96 * S) / 100;
      const st = dog.state;
      let clip = clipFor(st);
      if (clip === 'idle') {
        if (this.clock < this.lookUntil) clip = 'look_around';
        else if (this.clock >= this.nextLook) { this.lookUntil = this.clock + CLIPS.look_around.dur; this.nextLook = this.clock + 8 + Math.random() * 8; clip = 'look_around'; }
      } else this.lookUntil = 0;
      if (st === 'land' && this.prevState !== 'land') { this.play(clip, true); this.sqv -= 2.2; } else this.play(clip);
      const moved = this.lastX == null ? 0 : Math.abs(dog.x - this.lastX);
      this.lastX = dog.x;
      const a = this.anim;
      if (clip === 'walk' || clip === 'run') a.t += moved / ((clip === 'run' ? 60 : 38) * S);
      else a.t += dt;
      a.bt += dt;
      if (a.prev) { a.prev[1] += dt; if (a.bt >= 0.2) a.prev = null; }
      let [pose, expr] = sampleClip(CLIPS[a.name], a.t);
      if (a.prev) pose = blendPose(sampleClip(CLIPS[a.prev[0]], a.prev[1])[0], pose, smooth(clamp(a.bt / 0.2, 0, 1)));
      if (['idle', 'walk', 'run', 'sit', 'happy_bounce', 'look_around'].includes(clip)) {
        expr = STATE_EXPR[st] || expr;
        if (o.mood && expr === 'normal') expr = o.mood;
      }
      // 呼吸
      const per = clip === 'sleep' ? 3.6 : 2.6, amp = clip === 'sleep' ? 1.5 : 1;
      const br = Math.sin(this.clock * TAU / per);
      addPose(pose, 'body', [0, 0, 0, 0, 0.45 * br * amp]);
      addPose(pose, 'head', [0.6 * br * amp, 0, 0, 0, 0.15 * br * amp]);
      addPose(pose, 'arm_l', [0, 0, 1.2 * br]);
      addPose(pose, 'arm_r', [0, 0, -1.2 * br]);
      if (clip !== 'walk' && clip !== 'run') addPose(pose, 'tail', [0, 10 * Math.sin(this.clock * TAU / (HAPPY_STATES.has(st) ? 0.5 : 1.6)), 0]);
      if (st === 'bark' || st === 'yawn') addPose(pose, 'head', [-8, 0, 0]);
      // 眨眼
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blink = 0.13;
        if (this.dbl) { this.dbl = false; this.nextBlink = 1.5 + Math.random() * 3.5; } else if (Math.random() < 0.25) { this.dbl = true; this.nextBlink = 0.22 + Math.random() * 0.1; } else this.nextBlink = 1.5 + Math.random() * 3.5;
      }
      this.blink = Math.max(0, this.blink - dt);
      if (this.blink > 0 && BLINK_OK.has(expr)) expr = 'blink';
      if (!m.expr[expr]) expr = 'normal';
      // 轉身
      const root = pose.root || [0, 0, 0, 0, 0, 0];
      delete pose.root;
      let target = (BASE_YAW[clip] != null ? BASE_YAW[clip] : 18) * (dog.dir >= 0 ? 1 : -1);
      if (clip === 'held' || clip === 'fall') target = 0;
      const step = dt * 420;
      this.yaw += clamp(target - this.yaw, -step, step);
      // 轉圈的才藝（跳舞、追尾巴、螺旋槳、翻滾）
      let spinYaw = 0, rollModel = 0;
      const tt = dog.state_t || 0;
      if (st === 'chase_tail' || st === 'copter') this.spin += dt * (st === 'copter' ? 900 : 360);
      else this.spin = 0;
      spinYaw = this.spin;
      if (st === 'dance') spinYaw = 40 * Math.sin(tt * TAU * 0.9);
      if (st === 'roll') rollModel = -360 * clamp(tt / Math.max(0.3, dog.dur || 1.5), 0, 1) * (dog.dir >= 0 ? 1 : -1);
      if (st === 'split') { addPose(pose, 'leg_l', [0, 0, 70]); addPose(pose, 'leg_r', [0, 0, -70]); }
      // 落地彈簧
      this.sqv += (-150 * this.sq - 11 * this.sqv) * dt;
      this.sq = clamp(this.sq + this.sqv * dt, -0.32, 0.25);
      this.prevState = st;
      const view = { yaw: this.yaw + root[3] + spinYaw, pitch: root[4], squash: 1 + root[5] + this.sq, root: [root[0], root[1], root[2]], scale: sc, rollModel: 0 };
      // 位置：地面上以兩腳中間為準；被拎起、掉落時以頭頂為抓握點
      if (st === 'held' || st === 'fall') {
        const gx = st === 'held' ? dog.hx : dog.fx, gy = st === 'held' ? dog.hy : dog.fy;
        const G = transforms(m.pivots, pose, view);
        const ht = m.attach.head_top || [0, 90, 0];
        const vt = viewPoint(G, 'head', [ht[0], ht[1] - 5, ht[2]]);
        view.ox = gx - sc * vt[0];
        view.oy = gy + sc * vt[1];
      } else if (st === 'roll') {   // 翻滾：繞著身體中間轉一圈
        view.ox = dog.x; view.oy = dog.y;
        view.roll = rad(rollModel); view.roll_px = dog.x; view.roll_py = dog.y - 42 * sc;
        view.rollModel = 0;
      } else {
        view.ox = dog.x; view.oy = dog.y;
      }
      const pal = paletteFor(m, o.variant);
      const info = render(ctx, m, itemsFor(m, expr, o.outfits), pose, view, pal, { lineScale: S });
      info.anchor = wearAnchor(m, info, view);
      info.expr = expr;
      info.clip = clip;
      this.info = info;
      return info;
    }
    hit(x, y, pad) {
      const b = this.info && this.info.box;
      if (!b) return false;
      pad = pad || 0;
      return x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
    }
  }

  window.Puppy3D = {
    model, drawStatic, Actor, SLOTS, SLOT_NAMES,
    has: id => !!model(id),
    outfitsOf: id => { const m = model(id); return m ? Object.values(m.outfits) : []; },
    variantsOf: id => { const m = model(id); return m ? Object.keys(m.variants) : []; },
    paletteOf: (id, v) => { const m = model(id); return m ? paletteFor(m, v) : null; },
    _t: { rotXYZ, transforms, clipFor, CLIPS }
  };
})();
