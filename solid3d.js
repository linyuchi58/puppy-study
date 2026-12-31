// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 📦 立體形體和展開圖引擎（v3.154.0）
// 給「柱體、錐體和球」（solid.js）用。打開那個單元才會下載，不影響其他頁面的速度。
// 前半段是純計算（不用 3D 元件，自我檢查也用它）：
//   形體＝一堆平面多邊形；選好「剪開後還連著哪些邊」（一棵樹），就能自動攤成展開圖，也能照角度摺回去。
//   對面、相鄰、平行、垂直、會黏在一起的邊、能不能摺成盒子，都是真的摺起來算的，不是寫死的答案。
// 後半段是 3D 畫面（three.js r128，MIT 授權）：拖曳轉、滾輪或兩指拉近拉遠、展開縮合、透視（看不到的邊畫虛線）。
(function () {
  'use strict';
  const PI = Math.PI, SM = 40;   // SM：圓柱、圓錐側面分成幾小片
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
  const near = (a, b, e) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e && Math.abs(a[2] - b[2]) < e;
  const mean = P => { const s = P[0].map(() => 0); P.forEach(p => p.forEach((v, i) => { s[i] += v; })); return s.map(v => v / P.length); };
  const NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

  // ══════════════════════ 形體（z 往上；每一面從外面看是逆時針） ══════════════════════
  function ring(n, r, z, a0) { const o = []; for (let i = 0; i < n; i++) { const a = a0 + 2 * PI * i / n; o.push([r * Math.cos(a), r * Math.sin(a), z]); } return o; }
  // 讓第 0 個側面朝前（-y）
  const a0of = n => -PI / 2 - PI / n;
  function prism(n, o) {
    o = o || {}; const r = o.r || 1, h = o.h || 1.7, B = o.base || ring(n, r, 0, a0of(n)), T = B.map(p => [p[0], p[1], h]), F = [];
    n = B.length;
    F.push({ id: 'D', role: 'base', pts: B.slice().reverse() });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push({ id: 's' + i, role: 'side', smooth: !!o.smooth, pts: [B[i], B[j], T[j], T[i]] }); }
    F.push({ id: 'U', role: 'base', pts: T });
    return { kind: o.smooth ? 'cyl' : 'prism', n, h, r, faces: F, name: o.smooth ? '圓柱' : `${NUM[n]}角柱` };
  }
  function pyramid(n, o) {
    o = o || {}; const r = o.r || 1, h = o.h || 1.8, B = ring(n, r, 0, a0of(n)), A = [0, 0, h], F = [{ id: 'D', role: 'base', pts: B.slice().reverse() }];
    for (let i = 0; i < n; i++) F.push({ id: 's' + i, role: 'side', smooth: !!o.smooth, pts: [B[i], B[(i + 1) % n], A] });
    return { kind: o.smooth ? 'cone' : 'pyramid', n, h, r, faces: F, name: o.smooth ? '圓錐' : `${NUM[n]}角錐` };
  }
  // 正方體、長方體：D 下 U 上 F 前 B 後 L 左 R 右
  function box(w, d, h) {
    const x = w / 2, y = d / 2, P = (a, b, c) => [a * x, b * y, c ? h : 0];
    const F = [['D', [[-1, 1, 0], [1, 1, 0], [1, -1, 0], [-1, -1, 0]]], ['F', [[-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1]]], ['R', [[1, -1, 0], [1, 1, 0], [1, 1, 1], [1, -1, 1]]], ['B', [[1, 1, 0], [-1, 1, 0], [-1, 1, 1], [1, 1, 1]]], ['L', [[-1, 1, 0], [-1, -1, 0], [-1, -1, 1], [-1, 1, 1]]], ['U', [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]]];
    return { kind: 'box', n: 4, h, dims: [w, d, h], name: w === d && d === h ? '正方體' : '長方體', faces: F.map(([id, p]) => ({ id, role: id === 'D' || id === 'U' ? 'base' : 'side', pts: p.map(q => P(...q)) })) };
  }
  // 名稱 → 形體：cube、box:3x2x1、prism5、pyr4、cyl、cone
  function make(k, o) {
    let m;
    if (k === 'cube') return box(1.7, 1.7, 1.7);
    if ((m = /^box:([\d.]+)x([\d.]+)x([\d.]+)$/.exec(k))) return box(+m[1], +m[2], +m[3]);
    if ((m = /^prism(\d+)$/.exec(k))) return prism(+m[1], o);
    if ((m = /^pyr(\d+)$/.exec(k))) return pyramid(+m[1], o);
    if (k === 'cyl') return prism(SM, Object.assign({ smooth: true, r: 0.8, h: 1.7 }, o));
    if (k === 'cone') return pyramid(SM, Object.assign({ smooth: true, r: 0.8, h: 1.8 }, o));
    throw new Error('沒有這個形體：' + k);
  }
  const normal = P => unit(crs(sub(P[1], P[0]), sub(P[2], P[1])));
  const EPS = 1e-4;
  // 兩個面共用的邊（3D 座標），沒有就回傳 null
  function sharedEdge(a, b) {
    const n = a.pts.length, m = b.pts.length;
    for (let i = 0; i < n; i++) { const p = a.pts[i], q = a.pts[(i + 1) % n]; for (let j = 0; j < m; j++) if (near(b.pts[j], q, EPS) && near(b.pts[(j + 1) % m], p, EPS)) return [p, q, i, j]; }
    return null;
  }
  // ══════════════════════ 攤成展開圖 ══════════════════════
  // par：{ 子面: 爸爸面 }；root：平放在桌上的那一面。攤平後看到的是「裡面」，往上摺就會包起來。
  function makeNet(sol, par, root) {
    const by = {}; sol.faces.forEach(f => { by[f.id] = f; });
    const out = [], put = {};
    const place = (f, P2) => { const o = { id: f.id, role: f.role, smooth: !!f.smooth, poly: P2 }; put[f.id] = o; out.push(o); return o; };
    const R = by[root], n0 = normal(R.pts), c0 = mean(R.pts);
    let u = unit(sub(R.pts[1], R.pts[0])); if (sol.kind !== 'box' && R.role === 'base') u = [1, 0, 0]; if (sol.kind === 'box') u = Math.abs(n0[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
    const inn = n0.map(v => -v), v = crs(inn, u);
    place(R, R.pts.map(p => { const d = sub(p, c0); return [dot(d, u), dot(d, v)]; }));
    let left = Object.keys(par), guard = 0;
    while (left.length && guard++ < 500) {
      left = left.filter(id => {
        const pa = put[par[id]]; if (!pa) return true;
        const A = by[par[id]], C = by[id], se = sharedEdge(A, C); if (!se) throw new Error(`${id} 和 ${par[id]} 沒有相鄰`);
        const [p3, q3, i] = se, p2 = pa.poly[i], q2 = pa.poly[(i + 1) % pa.poly.length];
        const L = Math.hypot(q2[0] - p2[0], q2[1] - p2[1]), e2 = [(q2[0] - p2[0]) / L, (q2[1] - p2[1]) / L], w2 = [-e2[1], e2[0]];
        const nc = normal(C.pts), e = unit(sub(q3, p3)), f = crs(nc.map(x => -x), e);
        const o = place(C, C.pts.map(p => { const d = sub(p, p3), a = dot(d, e), b = dot(d, f); return [p2[0] + e2[0] * a + w2[0] * b, p2[1] + e2[1] * a + w2[1] * b]; }));
        o.par = par[id]; o.p = p2; o.q = q2; o.ang = Math.acos(Math.max(-1, Math.min(1, dot(normal(A.pts), nc)))); o.hi = se[3];
        return false;
      });
    }
    if (left.length) throw new Error('展開圖沒有連在一起：' + left.join());
    return finish({ faces: out, sol, name: sol.name });
  }
  // 常用的剪法：row＝側面排成一列、star＝側面都連在底面上（像花）
  function defNet(sol, way) {
    const n = sol.n, par = {}, k = sol.kind;
    if (k === 'box') return makeNet(sol, way === 'row' ? { F: 'D', R: 'F', L: 'F', B: 'R', U: 'F' } : { F: 'D', B: 'D', L: 'D', R: 'D', U: 'B' }, 'D');
    if (way === 'star' && !sol.faces[1].smooth) { for (let i = 0; i < n; i++) par['s' + i] = 'D'; if (k === 'prism') par.U = 's0'; return makeNet(sol, par, 'D'); }
    par.s0 = 'D'; if (k === 'prism' || k === 'cyl') par.U = 's0';
    const R = Math.floor(n / 2); for (let i = 1; i <= R; i++) par['s' + i] = 's' + (i - 1); for (let i = n - 1; i > R; i--) par['s' + i] = 's' + ((i + 1) % n);
    return makeNet(sol, par, 'D');
  }
  // 由長方形拼成的圖（正方體、長方體的「可能是、可能不是」展開圖）：R＝[x, y, 寬, 高]（y 往上）
  function rectNet(R, ids, root) {
    const n = R.length, F = R.map(([x, y, w, h], i) => ({ id: ids ? ids[i] : 'f' + i, role: 'side', poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }));
    const seg = (a, b) => {   // 共用的線段
      const [ax, ay, aw, ah] = R[a], [bx, by, bw, bh] = R[b], x0 = Math.max(ax, bx), x1 = Math.min(ax + aw, bx + bw), y0 = Math.max(ay, by), y1 = Math.min(ay + ah, by + bh);
      if (Math.abs(x0 - x1) < 1e-6 && y1 - y0 > 1e-6) return [[x0, y0], [x0, y1]];
      if (Math.abs(y0 - y1) < 1e-6 && x1 - x0 > 1e-6) return [[x0, y0], [x1, y0]];
      return null;
    };
    const deg = i => R.reduce((s, _, j) => s + (j !== i && seg(i, j) ? 1 : 0), 0);
    let r0 = root == null ? 0 : root; if (root == null) for (let i = 1; i < n; i++) if (deg(i) > deg(r0)) r0 = i;
    const seen = new Set([r0]), q = [r0], order = [r0];
    while (q.length) { const a = q.shift(); for (let b = 0; b < n; b++) { if (seen.has(b)) continue; const s = seg(a, b); if (!s) continue; seen.add(b); q.push(b); order.push(b); Object.assign(F[b], { par: F[a].id, p: s[0], q: s[1], ang: PI / 2 }); } }
    if (seen.size !== n) throw new Error('圖沒有連在一起');
    const c = mean(F[r0].poly), mv = p => [p[0] - c[0], p[1] - c[1]];
    F.forEach(f => { f.poly = f.poly.map(mv); if (f.p) { f.p = mv(f.p); f.q = mv(f.q); } });
    return finish({ faces: order.map(i => F[i]), rects: R });
  }
  const cellNet = (cells, s, ids) => rectNet(cells.map(([x, y]) => [x * (s || 1), y * (s || 1), s || 1, s || 1]), ids);
  // 補上：摺的方向、第幾步摺、誰是誰的小孩
  function finish(net) {
    const by = net.by = {}; let step = 0, smooth = 0;
    net.faces.forEach(f => { by[f.id] = f; });
    net.faces.forEach(f => {
      if (!f.par) { f.sg = 0; f.step = -1; return; }
      const c = mean(f.poly), s = (f.q[0] - f.p[0]) * (c[1] - f.p[1]) - (f.q[1] - f.p[1]) * (c[0] - f.p[0]);
      f.sg = s >= 0 ? 1 : -1;
      f.step = f.smooth ? (smooth || (smooth = ++step)) - 1 : step++;
    });
    net.steps = Math.max(1, step);
    return net;
  }
  // ══════════════════════ 摺（open：1＝攤平、0＝摺好） ══════════════════════
  // 矩陣用 12 個數字（3×4）
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const mul = (A, B) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0); return o; };
  const app = (M, p) => { const z = p[2] || 0; return [M[0] * p[0] + M[1] * p[1] + M[2] * z + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * z + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * z + M[11]]; };
  function rotAbout(p, q, th) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, c = Math.cos(th), s = Math.sin(th), t = 1 - c;
    const m = [t * x * x + c, t * x * y, s * y, 0, t * x * y, t * y * y + c, -s * x, 0, -s * y, s * x, c, 0];
    m[3] = p[0] - (m[0] * p[0] + m[1] * p[1]); m[7] = p[1] - (m[4] * p[0] + m[5] * p[1]); m[11] = -(m[8] * p[0] + m[9] * p[1]);
    return m;
  }
  function pose(net, open, seq) {
    const M = {}, k = 1 - open;
    net.faces.forEach(f => {
      if (!f.par) { M[f.id] = ID; return; }
      const t = seq ? Math.max(0, Math.min(1, k * net.steps - f.step)) : k;
      M[f.id] = mul(M[f.par], rotAbout(f.p, f.q, f.sg * f.ang * t));
    });
    return M;
  }
  function folded(net) { const M = pose(net, 0), o = {}; net.faces.forEach(f => { const P = f.poly.map(p => app(M[f.id], p)); o[f.id] = { pts: P, c: mean(P), n: normal(P) }; }); return o; }
  // 兩個面的關係：摺好以後真的去量
  function rel(net, a, b) {
    const G = net._g || (net._g = folded(net)), A = G[a], B = G[b];
    let sh = 0; A.pts.forEach(p => { if (B.pts.some(q => near(p, q, 1e-3))) sh++; });
    const d = Math.abs(dot(A.n, B.n));
    return { same: a === b || near(A.c, B.c, 1e-3), adj: sh >= 2, par: d > 1 - 1e-6, perp: d < 1e-6 };
  }
  const opposite = (net, a) => { const f = net.faces.find(x => x.id !== a && !x.smooth && (r => r.par && !r.same && !r.adj)(rel(net, a, x.id))); return f ? f.id : null; };
  // 能不能摺成沒有洞、沒有重疊的盒子
  function closes(net) {
    const G = folded(net), ids = Object.keys(G), E = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (near(G[ids[i]].c, G[ids[j]].c, 1e-3)) return false;
    ids.forEach(id => { const P = G[id].pts; P.forEach((p, i) => E.push([p, P[(i + 1) % P.length]])); });
    return E.every(([p, q], i) => E.filter(([r, s], j) => j !== i && ((near(p, r, 1e-3) && near(q, s, 1e-3)) || (near(p, s, 1e-3) && near(q, r, 1e-3)))).length === 1);
  }
  const overlaps = net => { const G = folded(net), ids = Object.keys(G), o = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (near(G[ids[i]].c, G[ids[j]].c, 1e-3)) o.push([ids[i], ids[j]]); return o; };
  // 剪開的邊裡，摺起來會黏在一起的一對一對
  function glue(net) {
    const G = folded(net), E = [], out = [];
    net.faces.forEach(f => f.poly.forEach((p, i) => { if (!isHinge(net, f, i)) E.push({ f: f.id, i, a: G[f.id].pts[i], b: G[f.id].pts[(i + 1) % f.poly.length] }); }));
    const used = new Set();
    E.forEach((e, x) => { if (used.has(x)) return; for (let y = x + 1; y < E.length; y++) { const g = E[y]; if (!used.has(y) && ((near(e.a, g.a, 1e-3) && near(e.b, g.b, 1e-3)) || (near(e.a, g.b, 1e-3) && near(e.b, g.a, 1e-3)))) { used.add(x); used.add(y); out.push([e, g]); break; } } });
    return out;
  }
  function isHinge(net, f, i) {
    const p = f.poly[i], q = f.poly[(i + 1) % f.poly.length], hit = g => g.p && ((Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) < 1e-5 && Math.hypot(q[0] - g.q[0], q[1] - g.q[1]) < 1e-5) || (Math.hypot(p[0] - g.q[0], p[1] - g.q[1]) < 1e-5 && Math.hypot(q[0] - g.p[0], q[1] - g.p[1]) < 1e-5));
    return hit(f) || net.faces.some(g => g.par === f.id && hit(g));
  }
  // 頂點、邊（摺好的樣子，重複的只算一個）
  function parts(net) {
    if (net._p) return net._p;
    const V = [], E = [], vi = p => { let k = V.findIndex(v => near(v, p, 1e-3)); if (k < 0) { k = V.length; V.push(p); } return k; }, G = folded(net);
    net.faces.forEach(f => { const P = G[f.id].pts; P.forEach((p, i) => { const a = vi(p), b = vi(P[(i + 1) % P.length]); if (a !== b && !E.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) E.push([a, b]); }); });
    return (net._p = { V, E });
  }
  // 正方體的 11 種展開圖（格子座標）
  const CUBE11 = ['1/1111/1', '01/1111/1', '001/1111/1', '0001/1111/1', '01/1111/01', '01/1111/001', '001/111/1', '11/0111/01', '11/0111/001', '11/011/0011', '111/00111'].map((s, i) => {
    const g = i === 6 ? ['0011', '111', '1'] : i === 7 ? ['11', '0111', '01'] : i === 8 ? ['11', '0111', '001'] : s.split('/');
    const c = []; g.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === '1') c.push([x, -y]); })); return c;
  });
  // 所有「6 個正方形連在一起」的圖（35 種，轉和翻面算同一種）
  function hexominoes() {
    if (hexominoes.c) return hexominoes.c;
    const norm = C => { const mx = Math.min(...C.map(c => c[0])), my = Math.min(...C.map(c => c[1])); return C.map(c => [c[0] - mx, c[1] - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
    const key = C => { let best = null; for (let f = 0; f < 2; f++) for (let r = 0; r < 4; r++) { let D = C.map(c => (f ? [-c[0], c[1]] : c)); for (let i = 0; i < r; i++) D = D.map(c => [c[1], -c[0]]); const k = JSON.stringify(norm(D)); if (!best || k < best) best = k; } return best; };
    let S = new Map([['x', [[0, 0]]]]);
    for (let n = 1; n < 6; n++) { const T = new Map(); S.forEach(C => C.forEach(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const p = [x + a, y + b]; if (C.some(c => c[0] === p[0] && c[1] === p[1])) return; const D = C.concat([p]), k = key(D); if (!T.has(k)) T.set(k, JSON.parse(k)); }))); S = T; }
    const all = [...S.values()].map(C => ({ cells: C, ok: closes(cellNet(C)) }));
    return (hexominoes.c = { all, yes: all.filter(x => x.ok), no: all.filter(x => !x.ok), key });
  }

  // ══════════════════════ 平面小圖（SVG）：題目卡片用，不用 3D 元件 ══════════════════════
  function fit(P, W, H, pad) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); const s = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (y1 - y0 || 1)), ox = (W - s * (x0 + x1)) / 2, oy = (H + s * (y0 + y1)) / 2; return ([x, y]) => [+(ox + s * x).toFixed(1), +(oy - s * y).toFixed(1)]; }
  function netSvg(net, o) {
    o = o || {}; const W = o.w || 150, H = o.h || 120, all = [].concat(...net.faces.map(f => f.poly)), T = fit(all, W, H, 6), pt = P => P.map(T).map(p => p.join()).join(' ');
    let s = '', cut = '', fold = '', tx = '';
    net.faces.forEach((f, k) => {
      const col = (o.colors && o.colors[f.id]) || o.fill || '#cfe6f7';
      s += `<polygon points="${pt(f.poly)}" fill="${col}"${f.smooth ? ` stroke="${col}" stroke-width=".8"` : ''}/>`;
      f.poly.forEach((p, i) => { if (!isHinge(net, f, i)) { const a = T(p), b = T(f.poly[(i + 1) % f.poly.length]); cut += `M${a}L${b}`; } });
      if (f.par && !f.smooth) fold += `M${T(f.p)}L${T(f.q)}`; else if (f.par && f.smooth && !net.by[f.par].smooth) fold += `M${T(f.p)}L${T(f.q)}`;
      const lb = o.labels && o.labels[f.id]; if (lb) { const c = T(mean(f.poly)); tx += `<text x="${c[0]}" y="${c[1]}" class="so-st">${lb}</text>`; }
    });
    return `<svg class="so-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.alt || '展開圖'}">${s}<path d="${fold}" fill="none" stroke="#54606e" stroke-width="1.3" stroke-dasharray="4 3"/><path d="${cut}" fill="none" stroke="#22303c" stroke-width="2" stroke-linecap="round"/>${tx}</svg>`;
  }
  // 透視圖：看不到的邊畫虛線。o.yaw、o.pitch（度）、o.lie（躺下來）、o.solid（不畫虛線，塗滿）
  function solidSvg(sol, o) {
    o = Object.assign({ w: 130, h: 120, yaw: 24, pitch: 22, fill: '#cfe6f7' }, o); const net = o.net || defNet(sol, 'row'), G = folded(net), ya = o.yaw * PI / 180, pi = o.pitch * PI / 180;
    const c0 = mean(parts(net).V), rot = p => { let [x, y, z] = sub(p, c0); if (o.lie) { [y, z] = [-z, y]; [x, y] = [x * Math.cos(o.lie) - y * Math.sin(o.lie), x * Math.sin(o.lie) + y * Math.cos(o.lie)]; } const a = x * Math.cos(ya) - y * Math.sin(ya), b = x * Math.sin(ya) + y * Math.cos(ya); return [a, z * Math.cos(pi) + b * Math.sin(pi), b * Math.cos(pi) - z * Math.sin(pi)]; };
    const Q = {}, vis = {}; net.faces.forEach(f => { const P = G[f.id].pts.map(rot); Q[f.id] = P; const n = normal(P); vis[f.id] = n[2] * (dot(n, mean(P)) > 0 ? 1 : -1) < -1e-6; });   // 朝外的方向有沒有朝著你
    const T = fit([].concat(...Object.values(Q)), o.w, o.h, 7), E = [];
    let s = '';
    const face = (f, op) => { const col = (o.colors && o.colors[f.id]) || (f.role === 'base' ? o.baseFill || o.fill : o.fill), d = Q[f.id].map(T).map(p => p.join()).join(' '); return `<polygon points="${d}" fill="${col}" fill-opacity="${op}"${f.smooth && op === 1 ? ` stroke="${col}"` : ''}/>`; };
    if (!o.solid) net.faces.forEach(f => { if (!vis[f.id]) s += face(f, 0.75); });
    net.faces.forEach(f => { if (vis[f.id]) s += face(f, o.solid ? 1 : 0.55); });
    net.faces.forEach(f => Q[f.id].forEach((p, i) => { const q = Q[f.id][(i + 1) % Q[f.id].length], e = E.find(x => (near(x.a, p, 1e-3) && near(x.b, q, 1e-3)) || (near(x.a, q, 1e-3) && near(x.b, p, 1e-3))); if (e) e.f.push(f); else E.push({ a: p, b: q, f: [f] }); }));
    let on = '', off = '';
    E.forEach(e => { const v = e.f.map(f => vis[f.id]), sm = e.f.every(f => f.smooth); if (sm && v[0] === v[1]) return; const d = `M${T(e.a)}L${T(e.b)}`; if (v.some(Boolean)) on += d; else off += d; });
    const pts = o.dots ? parts(net).V.map(v => T(rot(v))).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="#e03131"/>`).join('') : '';
    return `<svg class="so-svg" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${o.alt || '立體圖'}">${s}${o.solid ? '' : `<path d="${off}" fill="none" stroke="#5b6875" stroke-width="1.2" stroke-dasharray="${sol.faces[1].smooth ? '3 2.4' : '4 3'}"/>`}<path d="${on}" fill="none" stroke="#22303c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${pts}</svg>`;
  }

  // ══════════════════════ 3D 畫面 ══════════════════════
  let RD = null;   // 只開一個 WebGL，換頁時搬過去用
  const cur = document.currentScript && document.currentScript.src;
  function load() { if (window.THREE) return Promise.resolve(); return new Promise((ok, no) => { const s = document.createElement('script'); s.src = './three.min.js' + ((cur && cur.match(/\?.*/)) || [''])[0]; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('3D 元件載入失敗')); }; document.head.appendChild(s); }); }
  const PAL = ['#ffd166', '#8ecae6', '#f4a6b7', '#a8dba8', '#c9b6f2', '#ffb27a', '#b5e2dd', '#e6d38a', '#f7c6e0', '#bcd4f7'];

  function tube(segs, r, dash) {   // segs：[[x,y,z],[x,y,z]]…；dash 有值就畫成虛線
    const pos = [], K = 6; let run = 0;
    const one = (a, b) => {
      const d = sub(b, a), L = len(d); if (L < 1e-6) return; const u = d.map(v => v / L), t = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], s = unit(crs(u, t)), w = crs(u, s), A = [], B = [];
      for (let i = 0; i < K; i++) { const c = Math.cos(2 * PI * i / K) * r, e = Math.sin(2 * PI * i / K) * r, o = [s[0] * c + w[0] * e, s[1] * c + w[1] * e, s[2] * c + w[2] * e]; A.push([a[0] + o[0], a[1] + o[1], a[2] + o[2]]); B.push([b[0] + o[0], b[1] + o[1], b[2] + o[2]]); }
      for (let i = 0; i < K; i++) { const j = (i + 1) % K; pos.push(...A[i], ...B[j], ...B[i], ...A[i], ...A[j], ...B[j]); if (i > 1) pos.push(...A[0], ...A[i], ...A[i - 1], ...B[0], ...B[i - 1], ...B[i]); }
    };
    segs.forEach(([a, b]) => {
      const L = len(sub(b, a)), at = k => a.map((v, i) => v + (b[i] - v) * k / L);
      if (!dash) { one(a, b); return; }
      if (L > dash * 2.5) { const n = Math.max(1, Math.round((L / dash - 1) / 2)), d = L / (2 * n + 1); for (let i = 0; i <= n; i++) one(at(2 * i * d), at((2 * i + 1) * d)); }
      else { if (Math.floor(run / dash) % 2 === 0) one(a, b); run += L; }
    });
    const g = new window.THREE.BufferGeometry(); g.setAttribute('position', new window.THREE.Float32BufferAttribute(pos, 3)); return g;
  }

  function View(host, o) {
    const T = window.THREE; o = o || {};
    host.classList.add('so-view'); host.innerHTML = '<div class="so-tags"></div>';
    if (!RD) { RD = new T.WebGLRenderer({ antialias: true, alpha: true }); RD.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); RD.setClearColor(0, 0); RD.domElement.className = 'so-cv'; }
    const cv = RD.domElement; host.insertBefore(cv, host.firstChild); cv.tabIndex = 0; cv.setAttribute('aria-label', '立體畫面，可以用滑鼠拖曳，或用鍵盤方向鍵轉動');
    const tagBox = host.querySelector('.so-tags'), S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 200);
    const root = new T.Group(); root.rotation.x = -PI / 2; S.add(root);
    S.add(new T.HemisphereLight('#ffffff', '#b9c8d6', 0.74)); const sun = new T.DirectionalLight('#ffffff', 0.4); sun.position.set(-4, 9, 7); S.add(sun);
    const table = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshBasicMaterial({ color: '#eef3e6', transparent: true, opacity: 0.0, depthWrite: false })); table.renderOrder = -5; root.add(table);
    const grid = new T.GridHelper(16, 16, '#cfdac2', '#dfe7d6'); grid.rotation.x = PI / 2; grid.position.z = -0.07; grid.material.transparent = true; grid.material.opacity = 0.75; grid.material.depthWrite = false; grid.renderOrder = -4; root.add(grid);
    const V = { host, cv, root, items: [], yaw: o.yaw == null ? 28 : o.yaw, pitch: o.pitch == null ? 26 : o.pitch, zoom: 1, tg: null, tags: [], dead: false, spin: false, hooks: [], moved: 0, zoomed: 0 };
    let ty = V.yaw, tp = V.pitch, tz = 1, dirty = 3, raf = 0, lastT = 0, W = 0, H = 0;
    const kick = () => { dirty = 3; if (!raf && !V.dead) raf = requestAnimationFrame(loop); };
    V.kick = kick;
    V.look = (y, p, z, now) => { if (y != null) { ty = y; while (ty - V.yaw > 180) V.yaw += 360; while (ty - V.yaw < -180) V.yaw -= 360; } if (p != null) tp = Math.max(-89, Math.min(89, p)); if (z != null) tz = Math.max(0.45, Math.min(3.2, z)); if (now) { V.yaw = ty; V.pitch = tp; V.zoom = tz; } kick(); };
    V.turn = (dy, dp) => { V.moved += Math.abs(dy) + Math.abs(dp); V.look(ty + dy, tp + dp); };
    V.zoomBy = k => { V.zoomed++; V.look(null, null, tz * k); };
    V.home = () => V.look(o.yaw == null ? 28 : o.yaw, o.pitch == null ? 26 : o.pitch, 1);

    // ── 一個形體 ──
    V.add = (net, q) => {
      q = q || {};
      const g = new T.Group(); g.matrixAutoUpdate = !q.pose; if (q.pose) g.matrix.copy(q.pose); root.add(g);
      const it = { net, g, open: q.open || 0, seq: !!q.seq, glass: !!q.glass, cols: q.colors || {}, faces: {}, anim: null, labels: {}, hl: {}, dots: null, extra: [], onOpen: null, still: !!q.still, op: q.op };
      const all = [].concat(...net.faces.map(f => f.poly)), size = Math.max(...all.map(p => Math.hypot(...p))), ref = net.sol ? Math.max(net.sol.h || 1, 1.6) : Math.max(...net.faces.map(f => Math.hypot(f.poly[1][0] - f.poly[0][0], f.poly[1][1] - f.poly[0][1]))) * 1.05, r = q.line || Math.min(0.028, Math.max(ref * 0.0095, size * 0.0052));
      it.size = size; it.r = r;
      const mk = (geo, mat, ord, par) => { const m = new T.Mesh(geo, mat); m.renderOrder = ord; par.add(m); return m; };
      const ink = new T.MeshBasicMaterial({ color: '#22303c', transparent: true }), hid = new T.MeshBasicMaterial({ color: '#6b7885', depthFunc: T.GreaterDepth, depthWrite: false, transparent: true, opacity: 0.95 }), fld = new T.MeshBasicMaterial({ color: '#3f4c58', transparent: true });
      net.faces.forEach((f, k) => {
        const n = new T.Group(); n.matrixAutoUpdate = false; g.add(n);
        const pos = [], nor = [], c = mean(f.poly), P = f.poly; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const tri = s > 0 ? [a, b, c] : [b, a, c]; tri.forEach(p => { pos.push(p[0], p[1], 0); nor.push(0, 0, 1); }); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        const po = { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 };
        const pre = mk(geo, new T.MeshBasicMaterial(Object.assign({ colorWrite: false, side: T.DoubleSide }, po)), 0, n);
        const out = mk(geo, new T.MeshLambertMaterial(Object.assign({ side: T.BackSide }, po)), 1, n), inn = mk(geo, new T.MeshLambertMaterial(Object.assign({ side: T.FrontSide }, po)), 1, n);
        out.userData = inn.userData = { face: f.id, it };
        const z = p => [p[0], p[1], 0], cut = [], seam = [];
        P.forEach((p, i) => { if (isHinge(net, f, i)) return; const e = [z(p), z(P[(i + 1) % P.length])]; (f.smooth && i % 2 === 1 ? seam : f.smooth && P.length === 3 && i ? seam : cut).push(e); });
        const F = { f, n, pre, out, inn, c, lab: null };
        F.cut = mk(tube(cut, r), ink, 5, n); if (!f.smooth) F.cutH = mk(tube(cut, r * 0.62, ref * 0.055), hid, 4, n);
        if (seam.length) F.seam = mk(tube(seam, r), ink, 5, n);
        if (f.par) { const h = [[z(f.p), z(f.q)]]; F.hin = mk(tube(h, r), ink, 5, n); if (!f.smooth) F.hinH = mk(tube(h, r * 0.62, ref * 0.055), hid, 4, n); if (!f.smooth || !net.by[f.par].smooth) F.fold = mk(tube(h, r * 0.95, ref * 0.055), fld, 5, n); }
        it.faces[f.id] = F;
      });
      it.paint = () => {
        net.faces.forEach((f, k) => {
          const F = it.faces[f.id], col = new T.Color(it.hl[f.id] || it.cols[f.id] || it.cols[f.role] || it.cols.all || PAL[1]), hot = !!(it.hl[f.id] || it.cols[f.id]);
          F.out.material.color.copy(col); F.inn.material.color.copy(it.glass ? col : col.clone().lerp(new T.Color('#ffffff'), 0.12));
          [F.out, F.inn].forEach(m => { const mt = m.material; mt.transparent = it.glass; mt.opacity = it.glass ? (hot ? 0.72 : it.op || (f.role === 'base' ? 0.42 : 0.26)) : 1; mt.depthTest = !it.glass; mt.depthWrite = !it.glass; m.renderOrder = it.glass ? 3 : 1; mt.needsUpdate = true; });
          F.pre.visible = it.glass;
          if (F.lab) F.lab.forEach(m => { m.material.depthTest = !it.glass; m.renderOrder = it.glass ? 6 : 2; m.material.needsUpdate = true; });
        });
        kick();
      };
      it.update = () => {
        const M = it.M = pose(net, it.open, it.seq), opened = it.open > 0.012;
        net.faces.forEach(f => {
          const F = it.faces[f.id], m = M[f.id]; F.n.matrix.set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1); F.n.matrixWorldNeedsUpdate = true;
          if (F.hin && !f.smooth) F.hin.visible = !opened; if (F.hinH) F.hinH.visible = it.glass; if (F.cutH) F.cutH.visible = it.glass; if (F.fold) F.fold.visible = opened;
          if (F.seam) F.seam.visible = opened;
        });
        round(); it.sil(); if (it.onOpen) it.onOpen(it.open); kick();
      };
      // 曲面的明暗：每一小片兩邊的方向慢慢轉，看起來才是圓滑的
      const cu = net.faces.filter(f => f.smooth), half = cu.length ? cu[cu.length - 1].ang / 2 : 0;
      const round = () => cu.forEach(f => {
        const t = half * (1 - it.open) , P = f.poly, l = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), u = [(P[1][0] - P[0][0]) / l, (P[1][1] - P[0][1]) / l], G = it.faces[f.id].out.geometry, A = G.attributes.position, B = G.attributes.normal, c = it.faces[f.id].c;
        for (let i = 0; i < A.count; i++) { const x = ((A.getX(i) - c[0]) * u[0] + (A.getY(i) - c[1]) * u[1]) / l * 2, s = -Math.sin(t * Math.max(-1, Math.min(1, x))); B.setXYZ(i, u[0] * s, u[1] * s, Math.sqrt(1 - s * s)); }
        B.needsUpdate = true;
      });
      // 圓柱、圓錐的輪廓線：左右兩邊看過去剛好轉彎的地方
      it.sil = () => {
        if (!net.faces.some(f => f.smooth)) return;
        g.updateMatrixWorld(true); const cp = g.worldToLocal(cam.position.clone()), cl = [cp.x, cp.y, cp.z], vis = {};
        const side = f => { const m = it.M[f.id], p = app(m, f.poly[0]), nz = [m[2], m[6], m[10]]; return dot(nz, sub(cl, p)) > 0; };
        net.faces.forEach(f => { if (f.smooth) vis[f.id] = side(f); });
        net.faces.forEach(f => { const F = it.faces[f.id]; if (!f.smooth || !F.hin) return; F.hin.visible = net.by[f.par].smooth ? vis[f.id] !== vis[f.par] && it.open < 0.97 : it.open <= 0.012; });
        const cu = net.faces.filter(f => f.smooth), ends = cu.filter(f => it.faces[f.id].seam); if (it.open <= 0.012 && ends.length === 2) { const d = vis[ends[0].id] !== vis[ends[1].id]; it.faces[ends[0].id].seam.visible = d; }
      };
      // 面上寫字（正反兩面都看得到、都不會左右相反）
      it.label = map => {
        Object.keys(it.faces).forEach(id => { const F = it.faces[id]; if (F.lab) { F.lab.forEach(m => { F.n.remove(m); m.geometry.dispose(); m.material.dispose(); }); F.lab = null; } });
        it.labels = map || {}; const fold0 = pose(net, 0);
        Object.keys(it.labels).forEach(id => {
          const F = it.faces[id], t = it.labels[id]; if (!F || !t) return;
          const P = F.f.poly, rin = Math.min(...P.map((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return Math.abs((q[0] - p[0]) * (F.c[1] - p[1]) - (q[1] - p[1]) * (F.c[0] - p[0])) / L; })), s = Math.min(rin * (t.length > 1 ? 1.75 : 1.25), 1.05);
          const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#1d2b36'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${t.length > 1 ? 54 : 92}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; x.fillText(t, 64, 70);
          const tx = new T.CanvasTexture(c); tx.anisotropy = 4;
          F.lab = [1, -1].map(sg => { const m = mk(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), 2, F.n); m.position.set(F.c[0], F.c[1], sg * r * 0.5); if (sg < 0) { const M0 = fold0[id], up = Math.abs(M0[10]) > 0.9 ? [0, 1, 0] : [0, 0, 1], a = Math.atan2(M0[0] * up[0] + M0[4] * up[1] + M0[8] * up[2], M0[1] * up[0] + M0[5] * up[1] + M0[9] * up[2]); m.rotation.order = 'ZYX'; m.rotation.set(0, PI, -a); } return m; });   // 裡面的字：攤平時是正的；外面的字：摺好時是正的
        });
        it.paint();
      };
      it.color = m => { it.cols = m || {}; it.paint(); };
      it.light = m => { it.hl = m || {}; it.paint(); };
      it.setGlass = v => { it.glass = !!v; it.paint(); it.update(); };
      it.setOpen = v => { it.open = Math.max(0, Math.min(1, v)); it.update(); };
      it.play = (to, sec) => { it.anim = to == null ? null : { to, v: 1 / (sec || 5) }; kick(); };
      it.setSeq = v => { it.seq = !!v; it.update(); };
      // 把邊描粗上色：list＝[[面, 第幾條邊, 顏色]…]
      it.edges = list => { it.extra.forEach(m => { m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); it.extra = []; (list || []).forEach(([id, i, col]) => { const F = it.faces[id], P = F.f.poly, a = P[i], b = P[(i + 1) % P.length]; it.extra.push(mk(tube([[[a[0], a[1], 0], [b[0], b[1], 0]]], r * 2.1), new T.MeshBasicMaterial({ color: col }), 6, F.n)); }); kick(); };
      it.world = p => { const v = new T.Vector3(p[0], p[1], p[2]); g.updateMatrixWorld(true); return g.localToWorld(v); };
      it.faceAt = id => { const f = net.by[id]; return it.world(app(it.M[id], mean(f.poly))); };
      it.remove = () => { root.remove(g); V.items = V.items.filter(x => x !== it); V.tags = V.tags.filter(t => t.it !== it || (t.el.remove(), false)); kill(g); kick(); };
      it.bounds = () => { const P = []; net.faces.forEach(f => { if (f.smooth && f.poly.length === 4 && (+f.id.slice(1)) % 4) return; f.poly.forEach(p => P.push(it.world(app(it.M[f.id], p)))); }); return P; };
      V.items.push(it); it.update(); it.paint(); if (q.labels) it.label(q.labels);
      return it;
    };
    function kill(g) { g.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }
    V.clear = () => { V.items.slice().forEach(i => i.remove()); V.tags.forEach(t => t.el.remove()); V.tags = []; V.hooks = []; V.extraPts = null; V.fixed = null; V.others = (V.others || []).filter(m => { root.remove(m); kill(m); return false; }); V.fitNow = true; };
    V.others = []; V.put = m => { root.add(m); V.others.push(m); kick(); return m; };
    // ── 標籤（永遠面向你，跟著形體跑） ──
    V.tag = (at, text, cls, it) => { const el = document.createElement('span'); el.className = 'so-tag ' + (cls || ''); el.innerHTML = text; tagBox.appendChild(el); const t = { at, el, it }; V.tags.push(t); kick(); return t; };
    V.untag = () => { V.tags.forEach(t => t.el.remove()); V.tags = []; };

    // ── 鏡頭 ──
    let cen = new T.Vector3(), rad = 2;
    function frame(dt) {
      let P = V.extraPts ? V.extraPts() : []; if (!V.extraPts) V.items.forEach(i => { P = P.concat(i.bounds()); });
      if (V.fixed) { cen.set(...V.fixed.c); rad = V.fixed.r; }
      else if (P.length) { const b = new T.Box3().setFromPoints(P), c = b.getCenter(new T.Vector3()), r = Math.max(0.6, ...P.map(p => p.distanceTo(c))), k = V.fitNow ? 1 : Math.min(1, dt * 6); if (c.distanceTo(cen) > 0.002 || Math.abs(r - rad) > 0.002) dirty = 3; cen.lerp(c, k); rad += (r - rad) * k; }
      V.fitNow = false;
      const k = Math.min(1, dt * 12); if (Math.abs(ty - V.yaw) > 0.05 || Math.abs(tp - V.pitch) > 0.05 || Math.abs(tz - V.zoom) > 0.002) dirty = 3;
      V.yaw += (ty - V.yaw) * k; V.pitch += (tp - V.pitch) * k; V.zoom += (tz - V.zoom) * k;
      const f = cam.fov * PI / 360, fw = Math.atan(Math.tan(f) * cam.aspect), d = rad * 1.02 / Math.sin(Math.min(f, fw)) / V.zoom, a = V.yaw * PI / 180, b = V.pitch * PI / 180;
      cam.position.set(cen.x + d * Math.sin(a) * Math.cos(b), cen.y + d * Math.sin(b), cen.z + d * Math.cos(a) * Math.cos(b)); cam.near = Math.max(0.05, d - rad * 6); cam.far = d + 40; cam.lookAt(cen); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      grid.visible = V.pitch > -1 && !V.noGrid;
    }
    V.toScreen = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
    function loop(now) {
      raf = 0; if (V.dead) return; if (!host.isConnected) { V.destroy(); return; }
      const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
      const w = host.clientWidth, h = host.clientHeight; if (w && h && (w !== W || h !== H)) { W = w; H = h; RD.setSize(W, H, false); cam.aspect = W / H; dirty = 3; }
      if (V.spin && !drag.size) { ty += dt * 22; V.yaw = ty; dirty = 3; }
      V.items.forEach(it => { if (!it.anim) return; dirty = 3; const s = Math.sign(it.anim.to - it.open), v = it.open + s * it.anim.v * dt; if (!s || (s > 0 ? v >= it.anim.to : v <= it.anim.to)) { const a = it.anim; it.anim = null; it.setOpen(a.to); if (a.end) a.end(); } else it.setOpen(v); });
      V.hooks.forEach(f => { if (f(dt)) dirty = 3; });
      frame(dt); V.items.forEach(i => i.sil());
      RD.render(S, cam);
      V.tags.forEach(t => { const p = typeof t.at === 'function' ? t.at() : t.at, s = p && V.toScreen(p); if (!s) { t.el.style.display = 'none'; return; } t.el.style.display = ''; t.el.style.transform = `translate(-50%,-50%) translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`; });
      if (--dirty > 0 && !raf) raf = requestAnimationFrame(loop);
    }
    // ── 滑鼠、手指、鍵盤 ──
    const drag = new Map(); let down = null, pinch = 0;
    const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const L = [];
    const on = (el, ev, fn, op) => { el.addEventListener(ev, fn, op); L.push(() => el.removeEventListener(ev, fn, op)); };
    on(cv, 'pointerdown', e => { cv.setPointerCapture(e.pointerId); drag.set(e.pointerId, xy(e)); down = drag.size === 1 ? { p: xy(e), t: Date.now(), far: false } : null; if (drag.size === 2) { const [a, b] = [...drag.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    on(cv, 'pointermove', e => {
      if (!drag.has(e.pointerId)) return; const q = drag.get(e.pointerId), p = xy(e); drag.set(e.pointerId, p);
      if (drag.size === 2) { const [a, b] = [...drag.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0) V.zoomBy(d / pinch); pinch = d; V.turn(-(p[0] - q[0]) * 0.2, (p[1] - q[1]) * 0.2); return; }
      if (down && !down.far && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) < 6) { drag.set(e.pointerId, q); return; } if (down) down.far = true;
      V.turn(-(p[0] - q[0]) * 0.5, (p[1] - q[1]) * 0.45);
    });
    const up = e => { if (!drag.delete(e.pointerId)) return; if (down && !down.far && e.type === 'pointerup' && V.onTap) V.onTap(V.hit(down.p[0], down.p[1]), down.p); down = null; };
    on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
    on(cv, 'wheel', e => { e.preventDefault(); V.zoomBy(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
    on(cv, 'keydown', e => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (k) { e.preventDefault(); V.turn(...k); } else if (e.key === '+' || e.key === '=') V.zoomBy(1.15); else if (e.key === '-') V.zoomBy(1 / 1.15); });
    // 點到哪一面
    V.hit = (x, y) => { const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const M = []; V.items.forEach(i => { if (!i.still) Object.values(i.faces).forEach(F => M.push(F.out)); }); M.forEach(m => { m.material.side = T.DoubleSide; }); const h = rc.intersectObjects(M)[0]; M.forEach(m => { m.material.side = T.BackSide; }); return h ? h.object.userData : null; };
    const ro = new ResizeObserver(kick); ro.observe(host);
    V.destroy = () => { if (V.dead) return; V.dead = true; cancelAnimationFrame(raf); L.forEach(f => f()); ro.disconnect(); kill(S); if (cv.parentNode === host) host.removeChild(cv); };
    kick();
    return V;
  }

  window.PuppySolid3D = { make, box, prism, pyramid, makeNet, defNet, rectNet, cellNet, pose, folded, rel, opposite, closes, overlaps, glue, parts, isHinge, app, hexominoes, CUBE11, netSvg, solidSvg, load, View, tube, PAL, NUM, mean };
})();
