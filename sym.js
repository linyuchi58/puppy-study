// 《汪汪小精靈 學習小伙伴》🪞 對稱魔法工坊（v3.33.0 益智挑戰；v3.34.0 起搬到 🔬 互動實驗室）
// 國小五年級「線對稱與點對稱」：操作 → 預測 → 動態驗證，答錯就用動畫教。
//   ・自由實驗室（不計分）：✂ 互動剪紙沙盒、🔍 對稱驗證器（沿軸對摺／轉 180°）
//   ・四大闖關：① 剪紙預言家 ② 魔鏡對摺術（含 45° 斜軸）③ 真假對稱大搜查（魔王關）④ 對稱軸獵人
// 座標：圖形用 SVG 座標（y 往下是正的），圖形中心在 (0,0)，畫面範圍 -6～6。
// 判斷對不對稱全部用程式算（把每一條線段翻過去／轉過去，看能不能找到一模一樣的線段），
// 題庫的答案也會在自動測試時用同一套算法再驗算一次，老師加題目時寫錯答案會被抓出來。
(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════════════
  //  QUESTIONS_DB：所有題目都在這裡，老師可以照格式自己加
  // ════════════════════════════════════════════════════════════════════
  const QUESTIONS_DB = {
    // 🔍 對稱驗證器（自由實驗室）可以切換的圖形（代號見下面 FIGS）
    lab: ['slash', 'slash2', 'para', 'rect', 'trap', 'N', 'Z', 'S', 'pinwheel', 'H', 'eqTri', 'isoTri', 'square', 'rhombus', 'irregular'],

    // ① 剪紙預言家
    //   fold：lr 左右對摺｜tb 上下對摺｜cross 十字對摺（先左右、再上下，變成 1/4）
    //   cuts：摺好以後剪掉的形狀。整張紙是 8×8，摺好的紙在左上角（左右對摺＝左半邊；上下對摺＝上半邊；十字＝左上 1/4）
    //         { c: [圓心x, 圓心y, 半徑] } 圓形；{ p: [[x,y], …] } 多邊形
    //   wrong：三個錯誤選項怎麼產生 —— none 沒有展開｜move 用「平移」複製（忘了會翻面）｜swap 摺痕邊和開口邊弄反｜onceX 只打開左右｜onceY 只打開上下
    cut: [
      { fold: 'lr', cuts: [{ c: [4, 3.2, 1.2] }], wrong: ['none', 'move', 'swap'], tip: '剪刀剪在「摺痕」上的半圓，打開後兩邊接在一起，變成一個完整的圓！' },
      { fold: 'tb', cuts: [{ p: [[1.6, 1.2], [4.6, 1.2], [1.6, 3]] }], wrong: ['move', 'none', 'swap'], tip: '打開時下半邊是「翻」過來的，像照鏡子一樣，三角形會上下顛倒，不是直接往下搬。' },
      { fold: 'cross', cuts: [{ p: [[4, 4], [2.5, 4], [4, 2.5]] }], wrong: ['swap', 'onceX', 'none'], tip: '剪的是「中心摺角」（四層紙交會的那個角＝整張紙的正中心），打開後是中間一個大菱形洞，不是四個角缺口！' },
      { fold: 'cross', cuts: [{ p: [[0, 0], [1.7, 0], [0, 1.7]] }], wrong: ['swap', 'onceY', 'move'], tip: '剪的是「外圍開口角」（紙的邊緣角落），打開後四個角落都會缺一塊。' },
      { fold: 'cross', cuts: [{ c: [4, 1.5, 0.9] }], wrong: ['swap', 'move', 'onceX'], tip: '半圓剪在直的摺痕上，打開後在中間直線上有兩個完整的圓（上下各一個）。' },
      { fold: 'cross', cuts: [{ p: [[0.9, 0.9], [2.9, 0.9], [0.9, 2.3]] }], wrong: ['move', 'swap', 'onceY'], tip: '每打開一次就像照一次鏡子：四個三角形的直角都朝向紙的四個角，方向是「翻」出來的。' },
      { fold: 'cross', cuts: [{ c: [4, 4, 1.4] }], wrong: ['swap', 'move', 'none'], tip: '在中心摺角剪一個 1/4 圓，打開就是正中間一個大圓。' }
    ],

    // ② 魔鏡對摺術（方格紙 8×8）
    //   axis：v 直的對稱軸｜h 橫的對稱軸｜d 45° 斜軸（左上到右下）｜a 45° 斜軸（左下到右上）
    //   given：已經畫好的格子 [第幾欄 c, 第幾列 r]（從 0 開始；左上角是 [0,0]）
    //   直軸：畫好的在左邊；橫軸：在上面；d 斜軸：在左下；a 斜軸：在右下（剛好壓在斜軸上的格子也可以放）
    mirror: [
      { axis: 'v', name: '小房子', given: [[3, 1], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 6], [3, 6]] },
      { axis: 'v', name: '小火箭', given: [[3, 0], [3, 1], [2, 2], [3, 2], [2, 3], [2, 4], [3, 4], [1, 5], [2, 5], [0, 6], [1, 6], [2, 7]] },
      { axis: 'h', name: '蝴蝶結', given: [[0, 0], [1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [3, 3], [4, 3], [6, 1], [7, 0], [5, 2]] },
      { axis: 'h', name: '大閃電', given: [[5, 0], [4, 1], [5, 1], [3, 2], [4, 2], [2, 3], [3, 3], [6, 3]] },
      { axis: 'd', name: '斜斜的樓梯', given: [[0, 2], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5], [3, 5], [1, 1], [0, 6]] },
      { axis: 'a', name: '斜斜的小鳥', given: [[7, 2], [6, 3], [7, 3], [5, 4], [6, 4], [6, 5], [4, 6], [5, 6], [7, 6], [3, 4], [2, 5]] }
    ],

    // ③ 真假對稱大搜查：ans＝line 只是線對稱｜point 只是點對稱｜both 兩者皆是｜none 都不是
    //   boss：魔王題（一定會出）；tip：答完後的白話解析（不寫就用預設的）
    judge: [
      { fig: 'slash', ans: 'point', boss: 1, tip: '用中間的線對摺，上面的「/」翻下來會變成「\\」，跟下面的「/」交叉成 ✕；但轉半圈（180°）會完美重疊，所以「只是點對稱」！' },
      { fig: 'slash2', ans: 'line', boss: 2, tip: '上面的「/」對摺下來變成「\\」，剛好蓋住下面的「\\」；可是轉 180° 後會變成「/」對不上，所以「只是線對稱」。' },
      { fig: 'para', ans: 'point', tip: '平行四邊形怎麼摺都對不齊，但繞中心轉半圈會完全重合：只是點對稱。' },
      { fig: 'N', ans: 'point' },
      { fig: 'Z', ans: 'point' },
      { fig: 'S', ans: 'point' },
      { fig: 'H', ans: 'both' },
      { fig: 'I', ans: 'both' },
      { fig: 'X', ans: 'both' },
      { fig: 'isoTri', ans: 'line' },
      { fig: 'eqTri', ans: 'line', tip: '正三角形有 3 條對稱軸，但是轉 180° 後尖尖會朝下，不會重合，所以「只是線對稱」！' },
      { fig: 'pinwheel', ans: 'point', tip: '風車對摺時葉片方向會相反，但轉半圈（其實轉 90° 就可以）會重合：只是點對稱。' },
      { fig: 'irregular', ans: 'none', tip: '不規則的多邊形，對摺對不齊、轉 180° 也對不上：都不是。' },
      { fig: 'trap', ans: 'line' },
      { fig: 'rect', ans: 'both' }
    ],

    // ④ 對稱軸獵人：count＝對稱軸有幾條；cands＝畫在圖上的候選虛線（數字＝從中心出發的角度，或用兩點 [[x1,y1],[x2,y2]]）
    axes: [
      { fig: 'rect', count: 2, cands: [0, 90, [[-4, -2.5], [4, 2.5]], [[4, -2.5], [-4, 2.5]]], tip: '長方形的對角線不是對稱軸！沿對角線摺，兩個角會錯開。' },
      { fig: 'para', count: 0, cands: [0, 90, [[-4, 2], [4, -2]], [[2, 2], [-2, -2]]], tip: '平行四邊形一條對稱軸都沒有（0 條），要勇敢選「沒有對稱軸」！' },
      { fig: 'trap', count: 1, cands: [90, 0, [[-2, -2], [4, 2]], [[2, -2], [-4, 2]]], tip: '等腰梯形只有 1 條對稱軸：上下兩邊中點的連線。' },
      { fig: 'rhombus', count: 2, cands: [0, 90, [[0, 0], [4.5, 3]], [[0, 0], [4.5, -3]]], tip: '菱形的 2 條對稱軸就是它的 2 條對角線；連接對邊中點的線不是。' },
      { fig: 'square', count: 4, cands: [0, 90, 45, 135], tip: '正方形有 4 條對稱軸：2 條對角線＋2 條對邊中點連線。' },
      { fig: 'eqTri', count: 3, cands: [90, 30, 150, 0], tip: '正三角形有 3 條對稱軸，每一條都從頂點連到對邊的中點。' },
      { fig: 'pent', count: 5, cands: [90, 18, 54, 126, 162, 0, 108], tip: '正五邊形有 5 條對稱軸：正 n 邊形就有 n 條！' },
      { fig: 'hex', count: 6, cands: [0, 30, 60, 90, 120, 150], tip: '正六邊形有 6 條對稱軸：3 條連對角頂點、3 條連對邊中點。' }
    ]
  };

  // ════════════════════════════════════════════════════════════════════
  //  圖形庫（lines：線段 [x1,y1,x2,y2]；polys：多邊形；thick：粗線字母；axes：驗證器可選的對摺軸）
  // ════════════════════════════════════════════════════════════════════
  const R2 = v => Math.round(v * 1e6) / 1e6;
  function ngon(n, r, a0) { const p = []; for (let k = 0; k < n; k++) { const a = (a0 + 360 * k / n) * Math.PI / 180; p.push([R2(r * Math.cos(a)), R2(r * Math.sin(a))]); } return p; }
  function path(pts) { const l = []; for (let i = 1; i < pts.length; i++) l.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]); return l; }
  function slashFig(dir) {
    // 三條平行橫線；上橫線 4 條「/」往右上；下橫線 dir<0：4 條「/」往左下（點對稱）｜dir>0：4 條「\」往右下（線對稱）
    const lines = [[-4.4, -2.5, 4.4, -2.5], [-4.4, 0, 4.4, 0], [-4.4, 2.5, 4.4, 2.5]];
    [-3.6, -1.6, 0.4, 2.4].forEach(x => lines.push([x, -2.5, R2(x + 1.2), -4.2]));
    (dir < 0 ? [3.6, 1.6, -0.4, -2.4] : [-3.6, -1.6, 0.4, 2.4]).forEach(x => lines.push([x, 2.5, R2(x + 1.2 * dir), 4.2]));
    return lines;
  }
  const blade = [[0, 0], [0, -4.4], [2.6, -2.2]];
  const FIGS = {
    slash: { name: '斜線陣列（陷阱）', lines: slashFig(-1), axes: [0, 90] },
    slash2: { name: '斜線陣列（對照）', lines: slashFig(1), axes: [0, 90] },
    para: { name: '平行四邊形', polys: [[[-2, -2], [4, -2], [2, 2], [-4, 2]]], axes: [90, 0, [[-4, 2], [4, -2]], [[-2, -2], [2, 2]]] },
    rect: { name: '長方形', polys: [[[-4, -2.5], [4, -2.5], [4, 2.5], [-4, 2.5]]], axes: [[[-4, -2.5], [4, 2.5]], [[4, -2.5], [-4, 2.5]], 90, 0] },
    trap: { name: '等腰梯形', polys: [[[-2, -2], [2, -2], [4, 2], [-4, 2]]], axes: [90, 0] },
    square: { name: '正方形', polys: [[[-3, -3], [3, -3], [3, 3], [-3, 3]]], axes: [90, 0, 45, 135] },
    rhombus: { name: '菱形', polys: [[[0, -3], [4.5, 0], [0, 3], [-4.5, 0]]], axes: [0, 90, [[0, 0], [4.5, 3]]] },
    N: { name: '字母 N', thick: 1, lines: path([[-2, 3], [-2, -3], [2, 3], [2, -3]]), axes: [90, 0] },
    Z: { name: '字母 Z', thick: 1, lines: path([[-2.5, -3], [2.5, -3], [-2.5, 3], [2.5, 3]]), axes: [90, 0] },
    S: { name: '字母 S', thick: 1, lines: path([[2.5, -3], [-2.5, -3], [-2.5, 0], [2.5, 0], [2.5, 3], [-2.5, 3]]), axes: [0, 90] },
    H: { name: '字母 H', thick: 1, lines: [[-2, -3, -2, 3], [2, -3, 2, 3], [-2, 0, 2, 0]], axes: [90, 0] },
    I: { name: '字母 I', thick: 1, lines: [[0, -3, 0, 3], [-1.6, -3, 1.6, -3], [-1.6, 3, 1.6, 3]], axes: [90, 0] },
    X: { name: '字母 X', thick: 1, lines: [[-2.5, -3, 2.5, 3], [2.5, -3, -2.5, 3]], axes: [90, 0] },
    pinwheel: { name: '風車', polys: [0, 1, 2, 3].map(k => blade.map(q => { let [x, y] = q; for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [R2(x) || 0, R2(y) || 0]; })), axes: [90, 0, 45] },
    eqTri: { name: '正三角形', polys: [ngon(3, 4, -90)], axes: [90, 0, 30] },
    isoTri: { name: '等腰三角形', polys: [[[0, -4.2], [2.4, 2.1], [-2.4, 2.1]]], axes: [90, 0] },
    pent: { name: '正五邊形', polys: [ngon(5, 4, -90)], axes: [90, 0] },
    hex: { name: '正六邊形', polys: [ngon(6, 4, 0)], axes: [0, 90] },
    irregular: { name: '不規則多邊形', polys: [[[-3, -2], [2, -3.2], [4, 1], [0.5, 3.2], [-3.5, 1.5]]], axes: [90, 0] }
  };

  // ════════════════════════════════════════════════════════════════════
  //  幾何工具
  // ════════════════════════════════════════════════════════════════════
  const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const sameEdge = (e, f) => (near(e[0], f[0]) && near(e[1], f[1])) || (near(e[0], f[1]) && near(e[1], f[0]));
  function lineOf(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); const u = [dx / L, dy / L]; return { p: a, u, n: [-u[1], u[0]] }; }
  const sideOf = (q, ln) => (q[0] - ln.p[0]) * ln.n[0] + (q[1] - ln.p[1]) * ln.n[1];
  function reflPt(q, ln) { const d = sideOf(q, ln); return [q[0] - 2 * d * ln.n[0], q[1] - 2 * d * ln.n[1]]; }
  const rotPt = (q, c) => [2 * c[0] - q[0], 2 * c[1] - q[1]];
  function figEdges(f) {
    const E = (f.lines || []).map(l => [[l[0], l[1]], [l[2], l[3]]]);
    (f.polys || []).forEach(p => p.forEach((q, i) => E.push([q, p[(i + 1) % p.length]])));
    return E;
  }
  function figPts(f) { const P = []; figEdges(f).forEach(e => e.forEach(q => { if (!P.some(o => near(o, q))) P.push(q); })); return P; }
  function figCenter(f) { const P = figPts(f); return [R2(P.reduce((s, q) => s + q[0], 0) / P.length), R2(P.reduce((s, q) => s + q[1], 0) / P.length)]; }
  function edgeFlags(f, map) { const E = figEdges(f); return E.map(e => { const m = [map(e[0]), map(e[1])]; return E.some(g => sameEdge(m, g)); }); }
  const allTrue = a => a.every(Boolean);
  function axisLine(f, spec) {
    if (Array.isArray(spec)) return lineOf(spec[0], spec[1]);
    const c = figCenter(f), a = spec * Math.PI / 180;
    return lineOf(c, [c[0] + Math.cos(a), c[1] + Math.sin(a)]);
  }
  const isAxis = (f, ln) => allTrue(edgeFlags(f, q => reflPt(q, ln)));
  const isPointSym = f => { const c = figCenter(f); return allTrue(edgeFlags(f, q => rotPt(q, c))); };
  // 找出所有對稱軸（試 0～179 度每一度，再加上「中心到每個頂點、每條邊中點」的方向）
  function findAxes(f) {
    const c = figCenter(f), angs = [];
    for (let d = 0; d < 180; d++) angs.push(d * Math.PI / 180);
    const E = figEdges(f);
    figPts(f).concat(E.map(e => [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2])).forEach(q => { if (Math.hypot(q[0] - c[0], q[1] - c[1]) > 1e-6) angs.push(Math.atan2(q[1] - c[1], q[0] - c[0])); });
    const found = [];
    angs.forEach(a => {
      let m = ((a % Math.PI) + Math.PI) % Math.PI;
      if (Math.PI - m < 1e-9) m = 0;
      if (found.some(o => Math.abs(o - m) < 1e-6)) return;
      if (isAxis(f, lineOf(c, [c[0] + Math.cos(m), c[1] + Math.sin(m)]))) found.push(m);
    });
    return found;
  }
  function classify(f) {
    const line = findAxes(f).length > 0, point = isPointSym(f);
    return line && point ? 'both' : line ? 'line' : point ? 'point' : 'none';
  }
  // 翻頁矩陣：沿著直線 ln，把垂直方向壓扁成 c 倍（c 從 1 → -1 就是 3D 翻過去；-1 剛好是鏡射）
  function flipM(ln, c) {
    const [nx, ny] = ln.n, a = 1 + (c - 1) * nx * nx, b = (c - 1) * nx * ny, d = 1 + (c - 1) * ny * ny;
    const e = ln.p[0] - (a * ln.p[0] + b * ln.p[1]), f = ln.p[1] - (b * ln.p[0] + d * ln.p[1]);
    return `matrix(${a} ${b} ${b} ${d} ${e} ${f})`;
  }
  function halfPoly(ln, s, off) {
    const L = 60, { p, u, n } = ln, q = [p[0] - n[0] * s * off, p[1] - n[1] * s * off];
    return [[q[0] - u[0] * L, q[1] - u[1] * L], [q[0] + u[0] * L, q[1] + u[1] * L], [q[0] + u[0] * L + n[0] * s * L, q[1] + u[1] * L + n[1] * s * L], [q[0] - u[0] * L + n[0] * s * L, q[1] - u[1] * L + n[1] * s * L]];
  }
  const ptsAttr = p => p.map(q => R2(q[0]) + ',' + R2(q[1])).join(' ');
  let uidN = 0;
  const uid = () => 'sy' + (++uidN);

  // ════════════════════════════════════════════════════════════════════
  //  剪紙（紙 8×8；形狀帶 k＝有效範圍，翻開時範圍跟著翻，所以剪到摺痕外面的部分不會亂算）
  // ════════════════════════════════════════════════════════════════════
  const FOLDS = {
    lr: { name: '左右對摺', layers: 2, region: [0, 0, 4, 8], unfold: [{ x: 4 }], crease: [[4, 0, 4, 8]], steps: ['左右對摺（右半邊摺到左邊）'] },
    tb: { name: '上下對摺', layers: 2, region: [0, 0, 8, 4], unfold: [{ y: 4 }], crease: [[0, 4, 8, 4]], steps: ['上下對摺（下半邊摺到上面）'] },
    cross: { name: '十字對摺', layers: 4, region: [0, 0, 4, 4], unfold: [{ y: 4 }, { x: 4 }], crease: [[4, 0, 4, 4], [0, 4, 4, 4]], steps: ['左右對摺', '再上下對摺（變成 1/4）'] }
  };
  const mapLine = L => L.x != null ? (q => [2 * L.x - q[0], q[1]]) : (q => [q[0], 2 * L.y - q[1]]);
  function mapRect(k, f) { const a = f([k[0], k[1]]), b = f([k[2], k[3]]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])].map(R2); }
  function mapShape(s, f) {
    const o = { k: mapRect(s.k, f) };
    if (s.c) { const q = f([s.c[0], s.c[1]]); o.c = [R2(q[0]), R2(q[1]), s.c[2]]; } else o.p = s.p.map(q => f(q).map(R2));
    return o;
  }
  function shapeKey(s) {
    const r = v => Math.round(v * 100) / 100;
    return 'k' + s.k.map(r).join(',') + (s.c ? 'c' + s.c.map(r).join(',') : 'p' + s.p.map(q => r(q[0]) + ',' + r(q[1])).sort().join(';'));
  }
  function dedupe(list) { const seen = new Set(); return list.filter(s => { const k = shapeKey(s); if (seen.has(k)) return false; seen.add(k); return true; }); }
  const withK = (cuts, region) => cuts.map(s => Object.assign({ k: region.slice() }, s));
  function unfoldAll(fold, cuts) { let C = cuts; FOLDS[fold].unfold.forEach(L => { const f = mapLine(L); C = dedupe(C.concat(C.map(s => mapShape(s, f)))); }); return C; }
  function optionShapes(fold, cuts0, kind) {
    const F = FOLDS[fold], cuts = withK(cuts0, F.region);
    if (kind === 'ok') return unfoldAll(fold, cuts);
    if (kind === 'none') return cuts;
    if (kind === 'onceX') { const f = mapLine({ x: 4 }); return dedupe(cuts.concat(cuts.map(s => mapShape(s, f)))); }
    if (kind === 'onceY') { const f = mapLine({ y: 4 }); return dedupe(cuts.concat(cuts.map(s => mapShape(s, f)))); }
    if (kind === 'swap') {
      const f = q => [fold === 'tb' ? q[0] : 4 - q[0], fold === 'lr' ? q[1] : 4 - q[1]];
      return unfoldAll(fold, cuts.map(s => mapShape(s, f)));
    }
    if (kind === 'move') {
      const offs = fold === 'lr' ? [[4, 0]] : fold === 'tb' ? [[0, 4]] : [[4, 0], [0, 4], [4, 4]];
      return dedupe(cuts.concat(...offs.map(o => cuts.map(s => mapShape(s, q => [q[0] + o[0], q[1] + o[1]])))));
    }
    return cuts;
  }
  const optKey = list => list.map(shapeKey).sort().join('|');
  function shapeSvg(s, attrs) { return s.c ? `<circle cx="${s.c[0]}" cy="${s.c[1]}" r="${s.c[2]}" ${attrs}/>` : `<polygon points="${ptsAttr(s.p)}" ${attrs}/>`; }
  function clipped(list, attrs) {
    const groups = {};
    list.forEach(s => { const k = s.k.join(','); (groups[k] = groups[k] || []).push(s); });
    return Object.keys(groups).map(k => {
      const id = uid(), r = groups[k][0].k;
      return `<clipPath id="${id}"><rect x="${r[0]}" y="${r[1]}" width="${R2(r[2] - r[0])}" height="${R2(r[3] - r[1])}"/></clipPath><g clip-path="url(#${id})">${groups[k].map(s => shapeSvg(s, attrs)).join('')}</g>`;
    }).join('');
  }
  function paperSvg(region, cuts, cls, color) {
    const id = uid();
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="12" height="12"><rect x="-2" y="-2" width="12" height="12" fill="#fff"/>${clipped(cuts, 'fill="#000"')}</mask>
      <rect class="sy-paper ${cls || ''}" x="${region[0]}" y="${region[1]}" width="${region[2] - region[0]}" height="${region[3] - region[1]}" mask="url(#${id})" style="fill:${color || paperColor()}"/>`;
  }
  const centroid = s => s.c ? [s.c[0], s.c[1]] : [s.p.reduce((a, q) => a + q[0], 0) / s.p.length, s.p.reduce((a, q) => a + q[1], 0) / s.p.length];
  function highlightSvg(fold, cuts) {
    let h = '';
    const arrows = cuts.length <= 2;   // 剪很多刀時箭頭太亂，只畫框
    cuts.forEach(s => {
      const imgs = unfoldAll(fold, [s]), c0 = centroid(s);
      imgs.forEach(t => { if (!arrows || shapeKey(t) === shapeKey(s)) return; const c1 = centroid(t); h += `<line class="sy-arrow" x1="${c0[0]}" y1="${c0[1]}" x2="${R2(c1[0])}" y2="${R2(c1[1])}" marker-end="url(#syArrowHead)"/>`; });
      h += clipped(imgs, 'class="sy-hl"');
      h += clipped([s], 'class="sy-hl first"');
    });
    return `<defs><marker id="syArrowHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff6f00"/></marker></defs>${h}`;
  }

  // ════════════════════════════════════════════════════════════════════
  //  音效（WebAudio 合成：剪刀喀嚓、摺紙沙沙、點擊、答對歡呼、答錯提示）
  // ════════════════════════════════════════════════════════════════════
  let AC = null, mute = false;
  try { mute = localStorage.getItem('puppy_sym_mute') === '1'; } catch (e) { /* 忽略 */ }
  function ac() {
    if (mute || window.PUPPY_SOUND_OFF) return null;
    try { if (!AC) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; AC = new A(); } if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
  }
  function beep(f, t0, dur, type, vol) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function hiss(t0, dur, freq, q, vol, wobble) {
    const a = ac(); if (!a) return;
    const n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (wobble ? 0.55 + 0.45 * Math.sin(i / n * Math.PI * 7) : 1);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const SND = {
    snip: () => { hiss(0, 0.05, 4200, 1.2, 0.5); beep(2400, 0, 0.03, 'square', 0.04); hiss(0.1, 0.06, 3200, 1.2, 0.45); beep(1900, 0.1, 0.03, 'square', 0.04); },
    rustle: () => hiss(0, 0.45, 1600, 0.7, 0.2, true),
    click: () => beep(760, 0, 0.06, 'triangle', 0.12),
    cheer: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.09, 0.28, 'triangle', 0.15)); [1568, 2093, 2637].forEach((f, i) => beep(f, 0.4 + i * 0.06, 0.18, 'sine', 0.06)); },
    wrong: () => { beep(240, 0, 0.16, 'sawtooth', 0.06); beep(190, 0.14, 0.22, 'sawtooth', 0.05); },
    spin: () => { beep(500, 0, 0.12, 'sine', 0.08); beep(700, 0.12, 0.12, 'sine', 0.08); beep(900, 0.24, 0.12, 'sine', 0.08); },
    combo: () => [880, 1175, 1568].forEach((f, i) => beep(f, i * 0.06, 0.14, 'square', 0.05))
  };
  const snd = k => { try { SND[k] && SND[k](); } catch (e) { /* 忽略 */ } };

  // ════════════════════════════════════════════════════════════════════
  //  動畫
  // ════════════════════════════════════════════════════════════════════
  let tok = 0;
  const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function anim(ms, f) {
    const my = tok;
    return new Promise(res => {
      const t0 = performance.now();
      function step(now) {
        if (my !== tok) return res(false);
        const k = Math.min(1, (now - t0) / ms);
        f(ease(k));
        if (k < 1) requestAnimationFrame(step); else res(true);
      }
      requestAnimationFrame(step);
    });
  }
  const wait = ms => { const my = tok; return new Promise(res => setTimeout(() => res(my === tok), ms)); };

  // ════════════════════════════════════════════════════════════════════
  //  畫圖形、對摺、旋轉
  // ════════════════════════════════════════════════════════════════════
  function figInner(f, flags, cls) {
    const th = f.thick ? ' thick' : '';
    let h = (f.polys || []).map(p => `<polygon class="sy-fill" points="${ptsAttr(p)}"/>`).join('');
    figEdges(f).forEach((e, i) => { const fl = flags ? (flags[i] ? ' sy-ok' : ' sy-bad') : ''; h += `<line class="sy-ln${th}${fl}${cls ? ' ' + cls : ''}" x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}"/>`; });
    return h;
  }
  function axisSvg(ln, cls) { const L = 5.8, { p, u } = ln; return `<line class="${cls || 'sy-axis'}" x1="${R2(p[0] - u[0] * L * 2)}" y1="${R2(p[1] - u[1] * L * 2)}" x2="${R2(p[0] + u[0] * L * 2)}" y2="${R2(p[1] + u[1] * L * 2)}"/>`; }
  function pinSvg(c) { return `<g class="sy-pin" transform="translate(${c[0]} ${c[1]})"><circle r=".32" fill="#e53935" stroke="#fff" stroke-width=".08"/><circle r=".1" fill="#fff"/></g>`; }
  function figStage(f, extra) {
    return `<svg class="sy-fig" viewBox="-6 -6 12 12"><rect x="-6" y="-6" width="12" height="12" class="sy-bg"/><g class="sy-base">${figInner(f)}</g><g class="sy-hint">${extra || ''}</g><g class="sy-move"></g><g class="sy-over"></g></svg>`;
  }
  const layer = (svg, k) => svg.querySelector('.sy-' + k);
  function resetFig(svg, f, hint) {
    layer(svg, 'base').innerHTML = figInner(f);
    if (hint != null) layer(svg, 'hint').innerHTML = hint;
    layer(svg, 'move').innerHTML = ''; layer(svg, 'over').innerHTML = '';
    layer(svg, 'move').removeAttribute('transform');
  }
  // 沿軸對摺：一半翻過去蓋在另一半上；回傳 { ok：完全重疊, bad：對不上的線段數 }
  async function foldFig(svg, f, ln, ms) {
    const A = uid(), B = uid(), Bw = uid();
    const defs = `<defs><clipPath id="${A}"><polygon points="${ptsAttr(halfPoly(ln, -1, 0.25))}"/></clipPath><clipPath id="${B}"><polygon points="${ptsAttr(halfPoly(ln, 1, 0.25))}"/></clipPath><clipPath id="${Bw}"><polygon points="${ptsAttr(halfPoly(ln, 1, 0.6))}"/></clipPath></defs>`;
    layer(svg, 'base').innerHTML = `${defs}<g clip-path="url(#${B})">${figInner(f)}</g><g clip-path="url(#${A})" opacity=".16">${figInner(f)}</g>`;
    layer(svg, 'over').innerHTML = axisSvg(ln, 'sy-axis big');
    const mv = layer(svg, 'move');
    mv.innerHTML = `<g class="sy-flap"><g clip-path="url(#${A})">${figInner(f)}</g></g>`;
    const flap = mv.firstChild;
    snd('rustle');
    const ok = await anim(ms, e => { const c = Math.cos(Math.PI * e); flap.setAttribute('transform', flipM(ln, c)); flap.classList.toggle('back', c < 0); });
    if (!ok) return null;
    const map = q => reflPt(q, ln), flags = edgeFlags(f, map), E = figEdges(f);
    let over = `<g clip-path="url(#${Bw})">`;
    E.forEach((e, i) => { const a = map(e[0]), b = map(e[1]), cl = flags[i] ? 'sy-ok' : 'sy-bad'; over += `<line class="sy-ln${f.thick ? ' thick' : ''} ${cl}" x1="${R2(a[0])}" y1="${R2(a[1])}" x2="${R2(b[0])}" y2="${R2(b[1])}"/><line class="sy-ln${f.thick ? ' thick' : ''} ${cl}" x1="${e[0][0]}" y1="${e[0][1]}" x2="${e[1][0]}" y2="${e[1][1]}"/>`; });
    over += '</g>';
    const P = figPts(f);
    (f.polys || []).forEach(p => p.forEach(q => { if (sideOf(q, ln) > -1e-6) return; const m = map(q), hit = P.some(o => near(o, m)); over += `<circle class="sy-dot ${hit ? 'ok' : 'bad'}" cx="${R2(m[0])}" cy="${R2(m[1])}" r="${hit ? 0.2 : 0.3}"/>`; }));
    layer(svg, 'over').innerHTML = axisSvg(ln, 'sy-axis big') + over;
    const bad = flags.filter(x => !x).length;
    snd(bad ? 'wrong' : 'cheer');
    return { ok: !bad, bad };
  }
  // 中心旋轉 180°：大頭針釘在中心，整張圖順時針轉半圈
  async function rotateFig(svg, f, ms) {
    const c = figCenter(f);
    layer(svg, 'base').innerHTML = `<g opacity=".22">${figInner(f)}</g>`;
    layer(svg, 'over').innerHTML = pinSvg(c);
    const mv = layer(svg, 'move');
    mv.innerHTML = `<g class="sy-flap">${figInner(f)}</g>`;
    const g = mv.firstChild;
    snd('spin');
    const ok = await anim(ms, e => g.setAttribute('transform', `rotate(${R2(180 * e)} ${c[0]} ${c[1]})`));
    if (!ok) return null;
    const flags = edgeFlags(f, q => rotPt(q, c)), E = figEdges(f);
    let over = '';
    E.forEach((e, i) => { const a = rotPt(e[0], c), b = rotPt(e[1], c); over += `<line class="sy-ln${f.thick ? ' thick' : ''} ${flags[i] ? 'sy-ok' : 'sy-bad'}" x1="${R2(a[0])}" y1="${R2(a[1])}" x2="${R2(b[0])}" y2="${R2(b[1])}"/>`; });
    layer(svg, 'over').innerHTML = over + pinSvg(c);
    const bad = flags.filter(x => !x).length;
    snd(bad ? 'wrong' : 'cheer');
    return { ok: !bad, bad };
  }

  // ════════════════════════════════════════════════════════════════════
  //  方格紙（魔鏡對摺術）
  // ════════════════════════════════════════════════════════════════════
  const GN = 8;
  function gMap(ax, c, r) { return ax === 'v' ? [GN - 1 - c, r] : ax === 'h' ? [c, GN - 1 - r] : ax === 'd' ? [r, c] : [GN - 1 - r, GN - 1 - c]; }
  function gSide(ax, c, r) {   // -1 題目給的那一邊｜0 剛好在斜軸上｜1 要學生畫的那一邊
    if (ax === 'v') return c < GN / 2 ? -1 : 1;
    if (ax === 'h') return r < GN / 2 ? -1 : 1;
    if (ax === 'd') return r > c ? -1 : r === c ? 0 : 1;
    return c + r > GN - 1 ? -1 : c + r === GN - 1 ? 0 : 1;
  }
  function gLine(ax) { return ax === 'v' ? lineOf([GN / 2, 0], [GN / 2, GN]) : ax === 'h' ? lineOf([0, GN / 2], [GN, GN / 2]) : ax === 'd' ? lineOf([0, 0], [GN, GN]) : lineOf([0, GN], [GN, 0]); }
  function gExpect(q) { const s = new Set(); q.given.forEach(([c, r]) => { if (gSide(q.axis, c, r) === -1) { const m = gMap(q.axis, c, r); s.add(m[0] + ',' + m[1]); } }); return s; }

  // ════════════════════════════════════════════════════════════════════
  //  關卡與獎勵
  // ════════════════════════════════════════════════════════════════════
  const STAGES = [
    { id: 'sy1', ico: '✂️', short: '剪紙預言家', desc: '摺紙剪一剪，打開會長怎樣？', xp: 8, kind: 'cut' },
    { id: 'sy2', ico: '🪞', short: '魔鏡對摺術', desc: '方格紙畫出另一半（含 45° 斜軸）', xp: 8, kind: 'mirror' },
    { id: 'sy3', ico: '🕵️', short: '真假對稱大搜查', desc: '魔王關：線對稱還是點對稱？', xp: 10, kind: 'judge' },
    { id: 'sy4', ico: '🏹', short: '對稱軸獵人', desc: '找出所有對稱軸', xp: 8, kind: 'axes' }
  ];
  const LEVELS = STAGES.map(s => ({ id: s.id, name: `對稱魔法・${s.short}`, short: s.short, desc: s.desc, stars: 3, xp: s.xp, per: 1 }));
  const TITLES = ['', '見習魔法師', '魔法師', '大魔法師'];
  function badges() { try { return JSON.parse(localStorage.getItem('puppy_sym_badge') || '{}') || {}; } catch (e) { return {}; } }
  function setBadge(id, n) { try { const b = badges(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_sym_badge', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const rating = (right, total) => right / total >= 0.85 ? 3 : right / total >= 0.6 ? 2 : 1;
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function makeQs(kind) {
    if (kind === 'judge') {
      const pool = shuffle(QUESTIONS_DB.judge.filter(q => !q.boss)).slice(0, 6), b1 = QUESTIONS_DB.judge.find(q => q.boss === 1), b2 = QUESTIONS_DB.judge.find(q => q.boss === 2);
      pool.splice(5, 0, b1); pool.push(b2);
      return pool;
    }
    return QUESTIONS_DB[kind].slice();
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, busy = false;
  let colorIdx = 0;
  const COLORS = ['#ff8a80', '#81d4fa', '#ffd54f', '#a5d6a7', '#ce93d8'];
  const paperColor = () => COLORS[colorIdx % COLORS.length];
  const $ = sel => ctx.pane.querySelector(sel);
  const esc = s => ctx.esc(String(s));
  function injectCss() {
    if (document.getElementById('syCss')) return;
    const st = document.createElement('style');
    st.id = 'syCss';
    st.textContent = `
.sy-root{text-align:center;color:#3e2f5b}
.sy-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin-bottom:6px}
.sy-bar .sy-title{font-size:1.15rem;font-weight:900;color:#5b3fa0;flex:1 1 200px}
.sy-bar .btn{min-height:42px}
.sy-fig,.sy-pp,.sy-grid{width:100%;max-width:440px;display:block;margin:6px auto;background:#fff;border-radius:16px;border:2px solid #e3dcf5;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.sy-bg{fill:#fff}
.sy-fill{fill:#ffe082;stroke:none}
.sy-ln{stroke:#37474f;stroke-width:.2;stroke-linecap:round}
.sy-ln.thick{stroke-width:.75}
.sy-flap .sy-fill{fill:#90caf9;fill-opacity:.8}
.sy-flap .sy-ln{stroke:#1565c0}
.sy-flap.back .sy-fill{fill:#64b5f6}
.sy-ln.sy-ok{stroke:#2e7d32}
.sy-ln.sy-bad{stroke:#e53935;animation:syBlink .45s steps(2) 8}
@keyframes syBlink{50%{opacity:.15}}
.sy-axis{stroke:#e53935;stroke-width:.1;stroke-dasharray:.35 .25;opacity:.75}
.sy-axis.big{stroke:#7b1fa2;stroke-width:.14;opacity:1}
.sy-dot.ok{fill:#43a047}.sy-dot.bad{fill:#e53935;stroke:#fff;stroke-width:.06;animation:syBlink .45s steps(2) 8}
.sy-cdot{fill:#7b1fa2}
.sy-paper{stroke:#8d6e63;stroke-width:.04}
.sy-paper.flap{filter:brightness(1.05)}
.sy-pflap.back .sy-paper{filter:brightness(.88)}
.sy-layer{fill:none;stroke:#8d6e63;stroke-width:.05;opacity:.6}
.sy-crease{stroke:#1e88e5;stroke-width:.1;stroke-dasharray:.25 .15}
.sy-open{stroke:#8d6e63;stroke-width:.05}
.sy-lab{font-size:.42px;font-weight:900;fill:#1e88e5}
.sy-lab.o{fill:#8d6e63}
.sy-frame{fill:none;stroke:#cfc6e6;stroke-width:.05;stroke-dasharray:.15 .15}
.sy-cutline{fill:rgba(229,57,53,.12);stroke:#e53935;stroke-width:.09;stroke-dasharray:.22 .12}
.sy-hl{fill:none;stroke:#ff6f00;stroke-width:.14;animation:syPulse 1s ease-in-out infinite}
.sy-hl.first{stroke:#d50000;stroke-width:.18}
.sy-arrow{stroke:#ff6f00;stroke-width:.07;stroke-dasharray:.2 .12}
@keyframes syPulse{50%{stroke-opacity:.35}}
.sy-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0}
.sy-row .btn{min-height:46px;font-size:1rem}
.sy-chip{border:2px solid #d9cff1;background:#fff;border-radius:999px;padding:6px 12px;font-family:inherit;font-size:.95rem;font-weight:700;color:#4a3b6c;cursor:pointer}
.sy-chip.on{background:#7e57c2;border-color:#7e57c2;color:#fff}
.sy-q{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start;max-width:980px;margin:0 auto}
@media (max-width:720px){.sy-q{grid-template-columns:1fr}.sy-q .sy-pp{max-width:250px}}
.sy-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sy-opt{border:3px solid #e0d7f3;border-radius:16px;background:#fff;padding:4px;cursor:pointer;font-family:inherit;font-weight:900;color:#5b3fa0}
.sy-opt svg{width:100%;display:block}
.sy-opt.right{border-color:#43a047;background:#e8f5e9}
.sy-opt.wrong{border-color:#e53935;background:#ffebee}
.sy-ans{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:560px;margin:8px auto}
.sy-ans .btn{min-height:58px;font-size:1.05rem}
.sy-ans .btn.right{background:#43a047;color:#fff;border-color:#43a047}
.sy-ans .btn.wrong{background:#e53935;color:#fff;border-color:#e53935}
.sy-msg{min-height:1.6em;font-weight:800;margin:6px 0;font-size:1.05rem}
.sy-msg.good{color:#2e7d32}.sy-msg.bad{color:#c62828}
.sy-tip{background:#fff8e1;border:2px solid #ffe082;border-radius:14px;padding:8px 12px;margin:8px auto;max-width:640px;text-align:left;font-weight:700;line-height:1.6}
.sy-prog{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;align-items:center;font-weight:800;margin:4px 0}
.sy-dots{display:inline-flex;gap:4px}.sy-dots i{width:12px;height:12px;border-radius:50%;background:#e0d7f3;display:inline-block}
.sy-dots i.ok{background:#43a047}.sy-dots i.no{background:#e53935}.sy-dots i.now{background:#7e57c2}
.sy-combo{color:#ff6f00;font-weight:900}
.sy-pop{display:inline-block;animation:syPop .6s ease-out}
@keyframes syPop{0%{transform:scale(.4)}60%{transform:scale(1.35)}100%{transform:scale(1)}}
.sy-boss{background:#4a148c;color:#fff;border-radius:999px;padding:3px 12px;font-weight:900;animation:syPop .6s}
.sy-steps{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;font-weight:800}
.sy-steps span{background:#ede7f6;border-radius:999px;padding:4px 10px}
.sy-cand{stroke:#9575cd;stroke-width:.11;stroke-dasharray:.3 .22}
.sy-cand.on{stroke:#6a1b9a;stroke-width:.2;stroke-dasharray:none}
.sy-cand.true{stroke:#2e7d32;stroke-width:.2;stroke-dasharray:none}
.sy-cand.miss{stroke:#e53935;stroke-width:.2;stroke-dasharray:.3 .15;animation:syBlink .45s steps(2) 8}
.sy-hit{stroke:transparent;stroke-width:.8;cursor:pointer}
.sy-badge circle{fill:#fff;stroke:#9575cd;stroke-width:.08;cursor:pointer}
.sy-badge.on circle{fill:#6a1b9a;stroke:#6a1b9a}
.sy-badge text{font-size:.5px;font-weight:900;fill:#6a1b9a;pointer-events:none}
.sy-badge.on text{fill:#fff}
.sy-cell{fill:#fff;stroke:#cfd8dc;stroke-width:.03}
.sy-cell.t{cursor:pointer}
.sy-cell.lock{fill:#fafafa}
.sy-cell.given{fill:#42a5f5}
.sy-cell.mine{fill:#ffa726}
.sy-cell.good{fill:#66bb6a}
.sy-cell.extra{fill:#ef9a9a}
.sy-gflap rect{fill:#1e88e5;fill-opacity:.55}
.sy-miss{fill:none;stroke:#e53935;stroke-width:.12;stroke-dasharray:.2 .1;animation:syBlink .45s steps(2) 8}
.sy-x{stroke:#c62828;stroke-width:.1}
.sy-help{stroke:#7b1fa2;stroke-width:.07;stroke-dasharray:.18 .1;fill:none}
.sy-help.ra{stroke-dasharray:none}
.sy-final{font-size:1.3rem;font-weight:900;color:#5b3fa0}
.sy-stars{font-size:2.2rem;letter-spacing:4px;margin:4px 0}
.sy-fs{background:#fffdf8;overflow:auto;padding:14px}
.sy-fs .sy-fig,.sy-fs .sy-grid{max-width:min(72vh,640px)}
.sy-fs .sy-pp{max-width:min(60vh,520px)}
.sy-menu h4{margin:12px 0 4px;color:#5b3fa0}
.sy-master{background:linear-gradient(90deg,#ede7f6,#fff8e1);border-radius:14px;padding:8px;font-weight:900;color:#4a148c}
`;
    document.head.appendChild(st);
  }

  // ── 共用：上方工具列 ──
  function barHtml(title) {
    const fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    return `<div class="sy-bar"><button class="btn btn-soft pz-quit" id="syMenu">${esc(ctx.backLabel || "🏠 回益智選單")}</button><b class="sy-title">${title}</b>
      <button class="btn btn-soft" id="sySnd" title="音效開關">${mute ? '🔇 音效關' : '🔊 音效開'}</button>
      ${fsOk ? `<button class="btn btn-soft" id="syFs">${isFs() ? '↙ 縮回來' : '⛶ 放到最大'}</button>` : ''}</div>`;
  }
  // v3.105.0：整個網頁平常就是全螢幕，這裡只看「這一塊有沒有自己放到最大」，離開時才不會連整頁的全螢幕一起關掉
  const isFs = () => { const f = document.fullscreenElement || document.webkitFullscreenElement; return !!f && f === (ctx && ctx.pane); };
  function toggleFs() {
    const el = ctx.pane;
    try {
      if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } catch (e) { /* 忽略 */ }
  }
  function onFsChange() {
    if (!ctx || !ctx.pane) return;
    ctx.pane.classList.toggle('sy-fs', isFs());
    const b = $('#syFs'); if (b) b.textContent = isFs() ? '↙ 縮回來' : '⛶ 放到最大';
  }
  function bindBar() {
    $('#syMenu').addEventListener('click', () => { snd('click'); leave(); });
    $('#sySnd').addEventListener('click', e => { mute = !mute; try { localStorage.setItem('puppy_sym_mute', mute ? '1' : '0'); } catch (er) { /* 忽略 */ } e.target.textContent = mute ? '🔇 音效關' : '🔊 音效開'; snd('click'); });
    const fb = $('#syFs'); if (fb) fb.addEventListener('click', toggleFs);
  }
  function leave() {
    tok++; busy = false; view = null; S = null;
    if (isFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* 忽略 */ } }
    ctx.back();
  }
  function say(m, cls) { const el = $('#syMsg'); if (el) { el.textContent = m; el.className = 'sy-msg' + (cls ? ' ' + cls : ''); } }
  function tipBox(html) { const el = $('#syTip'); if (el) { el.hidden = !html; el.innerHTML = html || ''; } }
  function open(v, id) { tok++; busy = false; view = v; ctx.enter(api, id); render(); }   // v3.78.0：id＝闖關代號（記開始幾次）

  // ── 主選單（在互動實驗室的「對稱魔法工坊」選單裡）──
  function homeHtml() {
    const b = badges(), all3 = STAGES.every(s => b[s.id] === 3);
    const card = (s, k) => {
      const lv = LEVELS[k], best = b[s.id] || 0, left = ctx.dayLeft(lv);
      return `<button class="pz-level${best ? ' done' : ''}" data-sy="stage:${k}">
        <span class="pz-lv-name">${s.ico} ${esc(s.short)}</span><span class="pz-lv-sub">${esc(s.desc)}</span>
        <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) + '　' + TITLES[best] : '還沒挑戰'}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
    };
    return `<div class="sy-menu"><h3 class="pz-h3">🪞 對稱魔法工坊（線對稱與點對稱）</h3>
      <p class="section-sub" style="margin-top:0;">先<b>預測</b>，再用<b>對摺</b>和<b>轉 180°</b>來驗證！答錯也沒關係，魔法動畫會一步一步教你。</p>
      ${all3 ? '<p class="sy-master">🏰 你是「對稱魔法工坊」的大魔法師！四關都拿到 3 顆星！</p>' : ''}
      <h4>🔬 自由實驗室（不計分，老師上課示範也好用）</h4>
      <div class="pz-levels">
        <button class="pz-level" data-sy="lab:cut"><span class="pz-lv-name">✂️ 互動剪紙沙盒</span><span class="pz-lv-sub">摺紙、打洞、剪缺口，再慢慢展開</span></button>
        <button class="pz-level" data-sy="lab:verify"><span class="pz-lv-name">🔍 對稱驗證器</span><span class="pz-lv-sub">${QUESTIONS_DB.lab.length} 個圖形：沿軸對摺、中心轉 180°</span></button>
      </div>
      <h4>🏆 四大闖關挑戰</h4>
      <div class="pz-levels">${STAGES.map(card).join('')}</div></div>`;
  }

  function render() {
    if (!ctx.pane || !view) return;
    tok++; busy = false;
    injectCss();
    if (view === 'cut') renderCutLab();
    else if (view === 'verify') renderVerify();
    else if (view === 'stage') renderStage();
    ctx.focus();
  }

  // ════════════════════════════════════════════════════════════════════
  //  ✂ 互動剪紙沙盒
  // ════════════════════════════════════════════════════════════════════
  const LAB = { fold: 'cross', cuts: [], tool: 'circle', opened: false };
  const TOOLS = [['circle', '⚪ 圓洞'], ['tri', '🔺 三角洞'], ['star', '⭐ 星星洞'], ['notch', '✂️ 邊緣缺口']];
  function stamp(tool, x, y, region) {
    if (tool === 'circle') return { c: [x, y, 0.6] };
    if (tool === 'tri') return { p: [[x, y - 0.75], [x + 0.68, y + 0.45], [x - 0.68, y + 0.45]].map(q => q.map(R2)) };
    if (tool === 'star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.34 : 0.82; p.push([R2(x + r * Math.cos(a)), R2(y + r * Math.sin(a))]); } return { p }; }
    // 邊緣缺口：吸到最近的一條邊，三角形尖端朝紙的裡面
    const [x0, y0, x1, y1] = region, d = [x - x0, x1 - x, y - y0, y1 - y], m = d.indexOf(Math.min(...d)), w = 0.7, h = 1.0, o = 0.25;
    const cy = Math.min(Math.max(y, y0 + 0.2), y1 - 0.2), cx = Math.min(Math.max(x, x0 + 0.2), x1 - 0.2);
    if (m === 0) return { p: [[x0 - o, cy - w], [x0 - o, cy + w], [x0 + h, cy]] };
    if (m === 1) return { p: [[x1 + o, cy - w], [x1 + o, cy + w], [x1 - h, cy]] };
    if (m === 2) return { p: [[cx - w, y0 - o], [cx + w, y0 - o], [cx, y0 + h]] };
    return { p: [[cx - w, y1 + o], [cx + w, y1 + o], [cx, y1 - h]] };
  }
  function foldedSvgInner(fold, cuts, cutline) {
    const F = FOLDS[fold], r = F.region;
    let h = `<rect class="sy-frame" x="0" y="0" width="8" height="8"/>`;
    for (let i = F.layers - 1; i > 0; i--) h += `<rect class="sy-layer" fill="none" x="${r[0] + i * 0.09}" y="${r[1] + i * 0.09}" width="${r[2] - r[0]}" height="${r[3] - r[1]}"/>`;
    h += paperSvg(r, cutline ? [] : withK(cuts, r));
    if (cutline) h += clipped(withK(cuts, r), 'class="sy-cutline"');
    F.crease.forEach(l => { h += `<line class="sy-crease" x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}"/>`; });
    if (fold !== 'tb') h += `<text class="sy-lab" x="${r[2] + 0.15}" y="${(r[1] + r[3]) / 2}" >摺痕</text>`;
    if (fold !== 'lr') h += `<text class="sy-lab" x="${(r[0] + r[2]) / 2 - 0.45}" y="${r[3] + 0.55}">摺痕</text>`;
    h += `<text class="sy-lab o" x="${r[0] + 0.15}" y="${r[1] + 0.5}">開口</text>`;
    if (fold === 'cross') h += `<circle cx="4" cy="4" r=".14" fill="#1e88e5"/><text class="sy-lab" x="4.2" y="4.6">紙的中心</text>`;
    return h;
  }
  function renderCutLab() {
    const F = FOLDS[LAB.fold];
    ctx.pane.innerHTML = `<div class="card-box pz-play sy-root">${barHtml('✂️ 互動剪紙沙盒')}
      <div class="sy-row">${Object.keys(FOLDS).map(k => `<button class="sy-chip${LAB.fold === k ? ' on' : ''}" data-fold="${k}">${FOLDS[k].name}${k === 'cross' ? '（2 次）' : '（1 次）'}</button>`).join('')}</div>
      <div class="sy-row" id="syTools">${TOOLS.map(t => `<button class="sy-chip${LAB.tool === t[0] ? ' on' : ''}" data-tool="${t[0]}">${t[1]}</button>`).join('')}<button class="sy-chip" id="syColor">🎨 換色紙</button></div>
      <div class="sy-msg" id="syMsg"></div>
      <svg class="sy-pp" id="syPaper" viewBox="-0.6 -0.6 9.2 9.2"><g class="sy-pp-in"></g></svg>
      <p class="section-sub pz-tip">藍色虛線＝<b>摺痕（閉口邊）</b>，其他邊＝<b>開口邊</b>。這張紙現在有 <b>${F.layers}</b> 層，點紙就會剪下去！</p>
      <div class="sy-row"><button class="btn btn-orange" id="syOpen">🪄 展開色紙</button><button class="btn btn-soft" id="syRefold">📄 重新摺回</button><button class="btn btn-soft" id="syUndo">↶ 復原一刀</button><button class="btn btn-soft" id="syClear">🗑 清空重來</button></div></div>`;
    bindBar();
    paintCutLab();
    ctx.pane.querySelectorAll('[data-fold]').forEach(b => b.addEventListener('click', () => { if (busy) return; LAB.fold = b.dataset.fold; LAB.cuts = []; LAB.opened = false; snd('rustle'); renderCutLab(); }));
    ctx.pane.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => { LAB.tool = b.dataset.tool; snd('click'); ctx.pane.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); }));
    $('#syColor').addEventListener('click', () => { colorIdx++; snd('click'); if (!busy) paintCutLab(); });
    $('#syPaper').addEventListener('click', ev => {
      if (busy || LAB.opened) { if (LAB.opened && !busy) say('要再剪的話，先按「📄 重新摺回」。'); return; }
      const q = svgPt($('#syPaper'), ev); if (!q) return;
      const r = F.region;
      if (LAB.tool !== 'notch' && (q[0] < r[0] || q[0] > r[2] || q[1] < r[1] || q[1] > r[3])) { say('要點在摺好的色紙上喔！'); return; }
      if (LAB.tool === 'notch' && (q[0] < r[0] - 0.6 || q[0] > r[2] + 0.6 || q[1] < r[1] - 0.6 || q[1] > r[3] + 0.6)) { say('邊緣缺口：點在色紙的邊邊附近。'); return; }
      labCut(stamp(LAB.tool, R2(q[0]), R2(q[1]), r));
    });
    $('#syOpen').addEventListener('click', () => labOpen(900));
    $('#syRefold').addEventListener('click', () => { if (busy) return; tok++; LAB.opened = false; snd('rustle'); paintCutLab(); say('摺回去了，可以繼續剪。'); });
    $('#syUndo').addEventListener('click', () => { if (busy || LAB.opened || !LAB.cuts.length) return; LAB.cuts.pop(); snd('click'); paintCutLab(); });
    $('#syClear').addEventListener('click', () => { if (busy) return; tok++; LAB.cuts = []; LAB.opened = false; snd('rustle'); paintCutLab(); say('換一張新的色紙！'); });
  }
  function labCut(s) { if (LAB.cuts.length >= 30) { say('剪太多刀了，先展開看看吧！'); return; } LAB.cuts.push(s); snd('snip'); paintCutLab(); say(`剪了 ${LAB.cuts.length} 刀。猜猜看打開會長怎樣？`); }
  function paintCutLab() {
    const g = $('#syPaper .sy-pp-in'); if (!g) return;
    if (LAB.opened) g.innerHTML = paperSvg([0, 0, 8, 8], unfoldAll(LAB.fold, withK(LAB.cuts, FOLDS[LAB.fold].region))) + highlightSvg(LAB.fold, withK(LAB.cuts, FOLDS[LAB.fold].region));
    else g.innerHTML = foldedSvgInner(LAB.fold, LAB.cuts, false);
  }
  async function labOpen(ms) {
    if (busy || LAB.opened) return;
    if (!LAB.cuts.length) { say('先在紙上剪幾刀（點一下紙），再展開！'); return; }
    busy = true; say('一層一層打開……');
    const ok = await playUnfold($('#syPaper .sy-pp-in'), LAB.fold, LAB.cuts, ms, true);
    busy = false;
    if (!ok) return;
    LAB.opened = true; snd('cheer');
    say('打開了！橘色框是剛剛剪的地方跑到哪裡去了。', 'good');
  }
  function svgPt(svg, ev) {
    try { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const m = svg.getScreenCTM(); if (!m) return null; const q = pt.matrixTransform(m.inverse()); return [q.x, q.y]; } catch (e) { return null; }
  }
  // 一層一層展開（每一步：一半紙沿摺痕 3D 翻過去）
  async function playUnfold(g, fold, cuts0, ms, hl) {
    const F = FOLDS[fold];
    let region = F.region.slice(), C = withK(cuts0, region);
    for (const L of F.unfold) {
      const ln = L.x != null ? lineOf([L.x, 0], [L.x, 8]) : lineOf([0, L.y], [8, L.y]);
      g.innerHTML = `<rect class="sy-frame" x="0" y="0" width="8" height="8"/>${paperSvg(region, C)}<g class="sy-pflap">${paperSvg(region, C, 'flap')}</g>`;
      const flap = g.querySelector('.sy-pflap');
      snd('rustle');
      const ok = await anim(ms, e => { const c = Math.cos(Math.PI * e); flap.setAttribute('transform', flipM(ln, c)); flap.classList.toggle('back', c < 0); });
      if (!ok) return false;
      const f = mapLine(L);
      region = mapRect(region, f).map((v, i) => i < 2 ? Math.min(v, region[i]) : Math.max(v, region[i]));
      C = dedupe(C.concat(C.map(s => mapShape(s, f))));
    }
    g.innerHTML = paperSvg(region, C) + (hl ? highlightSvg(fold, withK(cuts0, F.region)) : '');
    return true;
  }

  // ════════════════════════════════════════════════════════════════════
  //  🔍 對稱驗證器
  // ════════════════════════════════════════════════════════════════════
  const VER = { fig: 'slash', axis: 0 };
  function renderVerify() {
    const f = FIGS[VER.fig], ax = f.axes[VER.axis % f.axes.length];
    ctx.pane.innerHTML = `<div class="card-box pz-play sy-root">${barHtml('🔍 對稱驗證器')}
      <div class="sy-row">${QUESTIONS_DB.lab.map(k => `<button class="sy-chip${VER.fig === k ? ' on' : ''}" data-fig="${k}">${esc(FIGS[k].name)}</button>`).join('')}</div>
      <div class="sy-msg" id="syMsg">紅色虛線是對摺軸，紅點是旋轉中心。先猜猜看，再按按鈕驗證！</div>
      ${figStage(f, axisSvg(axisLine(f, ax)) + `<circle class="sy-cdot" cx="${figCenter(f)[0]}" cy="${figCenter(f)[1]}" r=".14"/>`)}
      <div class="sy-row"><button class="btn btn-soft" id="syAxis">🔁 換一條軸（${(VER.axis % f.axes.length) + 1}/${f.axes.length}）</button><button class="btn btn-orange" id="syFold">📖 沿軸對摺（驗證線對稱）</button><button class="btn btn-orange" id="syRot">📌 中心旋轉 180°（驗證點對稱）</button><button class="btn btn-soft" id="syReset">↺ 還原</button></div></div>`;
    bindBar();
    const svg = ctx.pane.querySelector('.sy-fig');
    ctx.pane.querySelectorAll('[data-fig]').forEach(b => b.addEventListener('click', () => { if (busy) return; VER.fig = b.dataset.fig; VER.axis = 0; snd('click'); renderVerify(); }));
    $('#syAxis').addEventListener('click', () => { if (busy) return; VER.axis = (VER.axis + 1) % f.axes.length; snd('click'); renderVerify(); });
    $('#syReset').addEventListener('click', () => { if (busy) return; tok++; snd('click'); renderVerify(); });
    $('#syFold').addEventListener('click', async () => {
      if (busy) return; busy = true; tok++;
      resetFig(svg, f, ''); say('對摺中……');
      const r = await foldFig(svg, f, axisLine(f, ax), 1300);
      busy = false; if (!r) return;
      say(r.ok ? '✅ 完全重疊！這條線是對稱軸。' : `❌ 有 ${r.bad} 條線對不起來（紅色閃爍），這條線不是對稱軸。`, r.ok ? 'good' : 'bad');
    });
    $('#syRot').addEventListener('click', async () => {
      if (busy) return; busy = true; tok++;
      resetFig(svg, f, ''); say('大頭針釘在中心，轉半圈……');
      const r = await rotateFig(svg, f, 1500);
      busy = false; if (!r) return;
      say(r.ok ? '✅ 轉 180° 後完全重合：這是點對稱圖形！' : `❌ 轉 180° 後有 ${r.bad} 條線對不上：不是點對稱圖形。`, r.ok ? 'good' : 'bad');
    });
  }

  // ════════════════════════════════════════════════════════════════════
  //  🏆 闖關
  // ════════════════════════════════════════════════════════════════════
  function startStage(k) {
    const st = STAGES[k];
    S = { k, st, qs: makeQs(st.kind), i: 0, right: 0, marks: [], combo: 0, best: 0, t0: Date.now(), answered: false, done: false, result: null };
    open('stage', st.id);
  }
  function progHtml() {
    const n = S.qs.length;
    let dots = ''; for (let i = 0; i < n; i++) dots += `<i class="${S.marks[i] === 1 ? 'ok' : S.marks[i] === 0 ? 'no' : i === S.i ? 'now' : ''}"></i>`;
    return `<div class="sy-prog"><span>第 ${S.i + 1} / ${n} 題</span><span class="sy-dots">${dots}</span><span>✅ ${S.right}</span><span class="sy-combo" id="syCombo">${S.combo >= 2 ? '🔥 連對 ' + S.combo : ''}</span></div>`;
  }
  function renderStage() {
    if (S.done) { renderEnd(); return; }
    S.answered = false;
    const q = S.qs[S.i], st = S.st;
    let body = '';
    if (st.kind === 'cut') body = cutQHtml(q);
    else if (st.kind === 'mirror') body = mirrorQHtml(q);
    else if (st.kind === 'judge') body = judgeQHtml(q);
    else body = axesQHtml(q);
    ctx.pane.innerHTML = `<div class="card-box pz-play sy-root">${barHtml(`${st.ico} ${esc(st.short)}`)}${progHtml()}
      ${body}<div class="sy-msg" id="syMsg"></div><div class="sy-tip" id="syTip" hidden></div>
      <div class="sy-row" id="syNextRow" hidden><button class="btn btn-soft" id="syReplay">🔍 再看一次動畫</button><button class="btn btn-orange" id="syNext">${S.i + 1 < S.qs.length ? '下一題 ▶' : '看成績 🏁'}</button></div></div>`;
    bindBar();
    $('#syNext').addEventListener('click', () => { if (busy) return; snd('click'); S.i++; if (S.i >= S.qs.length) finishStage(); else renderStage(); });
    if (st.kind === 'cut') bindCutQ(q);
    else if (st.kind === 'mirror') bindMirrorQ(q);
    else if (st.kind === 'judge') bindJudgeQ(q);
    else bindAxesQ(q);
  }
  function mark(ok) {
    S.answered = true;
    S.marks[S.i] = ok ? 1 : 0;
    if (ok) { S.right++; S.combo++; S.best = Math.max(S.best, S.combo); } else S.combo = 0;
    const p = ctx.pane.querySelector('.sy-prog'); if (p) p.outerHTML = progHtml();
    if (ok && S.combo >= 3) { const c = $('#syCombo'); if (c) { c.innerHTML = `<span class="sy-pop">🔥 連對 ${S.combo}！魔力大爆發！</span>`; } snd('combo'); }
  }
  function showNext(replay) {
    const r = $('#syNextRow'); if (r) r.hidden = false;
    const b = $('#syReplay');
    if (b) { b.hidden = !replay; b.onclick = () => { if (busy) return; replay(); }; }
  }

  // ── ① 剪紙預言家 ──
  function cutQHtml(q) {
    const F = FOLDS[q.fold];
    const kinds = shuffle(['ok'].concat(q.wrong));
    S.opts = kinds.map(k => ({ k, shapes: optionShapes(q.fold, q.cuts, k) }));
    const letters = ['A', 'B', 'C', 'D'];
    return `<div class="sy-q"><div>
        <div class="sy-steps">${F.steps.map((s, i) => `<span>${'①②③'[i]} ${s}</span>`).join('')}<span>${'①②③'[F.steps.length]} 沿紅色虛線剪</span></div>
        <svg class="sy-pp" id="syPaper" viewBox="-0.6 -0.6 9.2 9.2"><g class="sy-pp-in">${foldedSvgInner(q.fold, q.cuts, true)}</g></svg>
        <p class="section-sub" style="margin:0">藍色虛線＝摺痕（閉口邊）</p></div>
      <div><p class="sy-final" style="font-size:1.1rem;margin:4px 0">打開以後，會是哪一個？</p>
        <div class="sy-opts">${S.opts.map((o, i) => `<button class="sy-opt" data-opt="${i}"><svg viewBox="-0.3 -0.3 8.6 8.6"><rect x="-.3" y="-.3" width="8.6" height="8.6" fill="#fff"/>${paperSvg([0, 0, 8, 8], o.shapes)}<line class="sy-frame" x1="4" y1="0" x2="4" y2="8" style="stroke-dasharray:.1 .2"/><line class="sy-frame" x1="0" y1="4" x2="8" y2="4" style="stroke-dasharray:.1 .2"/></svg>${letters[i]}</button>`).join('')}</div></div></div>`;
  }
  function bindCutQ(q) {
    const g = $('#syPaper .sy-pp-in');
    const replay = async () => { busy = true; g.innerHTML = foldedSvgInner(q.fold, q.cuts, false); snd('snip'); await wait(500); await playUnfold(g, q.fold, q.cuts, 1900, true); busy = false; };
    ctx.pane.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', async () => {
      if (busy || S.answered) return;
      const o = S.opts[+b.dataset.opt], ok = o.k === 'ok';
      mark(ok);
      ctx.pane.querySelectorAll('[data-opt]').forEach((x, i) => { if (S.opts[i].k === 'ok') x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      busy = true;
      g.innerHTML = foldedSvgInner(q.fold, q.cuts, false); snd('snip');
      if (ok) { snd('cheer'); say('🎉 答對了！我們打開來確認一下。', 'good'); await wait(400); await playUnfold(g, q.fold, q.cuts, 800, true); }
      else { snd('wrong'); say('差一點！我們用慢動作一層一層打開，看剪的地方跑去哪裡……', 'bad'); await wait(600); await playUnfold(g, q.fold, q.cuts, 1900, true); }
      busy = false;
      tipBox(`💡 ${esc(q.tip || '')}`);
      showNext(replay);
    }));
  }

  // ── ② 魔鏡對摺術 ──
  function mirrorQHtml(q) {
    S.mine = new Set();
    const axName = { v: '直的對稱軸', h: '橫的對稱軸', d: '45° 斜的對稱軸', a: '45° 斜的對稱軸' }[q.axis];
    return `<p class="sy-final" style="font-size:1.1rem;margin:4px 0">「${esc(q.name)}」：紅線是<b>${axName}</b>，點格子畫出另一半！</p>
      <svg class="sy-grid" id="syGrid" viewBox="-0.3 -0.3 ${GN + 0.6} ${GN + 0.6}"><g class="gb"></g><g class="gf"></g><g class="go"></g></svg>
      <div class="sy-row"><button class="btn btn-soft" id="syGClear">🧽 清除我畫的</button><button class="btn btn-orange" id="syGCheck">✅ 送出檢查</button></div>
      ${q.axis === 'd' || q.axis === 'a' ? '<p class="section-sub pz-tip">小提醒：斜的對稱軸不是「往旁邊搬」！對稱的兩個點連起來，會和對稱軸<b>垂直</b>，而且到軸的距離一樣遠。</p>' : ''}`;
  }
  function paintGrid(q, res) {
    const svg = $('#syGrid'); if (!svg) return;
    const giv = new Set(q.given.map(x => x[0] + ',' + x[1]));
    let h = '';
    for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
      const k = c + ',' + r, side = gSide(q.axis, c, r);
      let cl = 'sy-cell';
      if (giv.has(k)) cl += ' given';
      else if (side === 1) { cl += ' t'; if (S.mine.has(k)) cl += res ? (res.exp.has(k) ? ' good' : ' extra') : ' mine'; }
      else cl += ' lock';
      h += `<rect class="${cl}" data-c="${c}" data-r="${r}" x="${c}" y="${r}" width="1" height="1"/>`;
    }
    h += axisSvg(gLine(q.axis), 'sy-axis big');
    svg.querySelector('.gb').innerHTML = h;
    let o = '';
    if (res) {
      res.exp.forEach(k => { if (!S.mine.has(k)) { const [c, r] = k.split(',').map(Number); o += `<rect class="sy-miss" x="${c + 0.08}" y="${r + 0.08}" width=".84" height=".84"/>`; } });
      S.mine.forEach(k => { if (!res.exp.has(k)) { const [c, r] = k.split(',').map(Number); o += `<path class="sy-x" d="M${c + 0.2} ${r + 0.2}L${c + 0.8} ${r + 0.8}M${c + 0.8} ${r + 0.2}L${c + 0.2} ${r + 0.8}"/>`; } });
      if (res.help) o += helperSvg(q);
    }
    svg.querySelector('.go').innerHTML = o;
  }
  // 垂直平分輔助線：挑一個離軸最遠的格子，畫它和對稱點的連線、直角記號、等長記號
  function helperSvg(q) {
    const ln = gLine(q.axis);
    let best = null, bd = -1;
    q.given.forEach(([c, r]) => { if (gSide(q.axis, c, r) !== -1) return; const d = Math.abs(sideOf([c + 0.5, r + 0.5], ln)); if (d > bd) { bd = d; best = [c + 0.5, r + 0.5]; } });
    if (!best) return '';
    const P = best, Q = reflPt(P, ln), d = sideOf(P, ln), F = [P[0] - d * ln.n[0], P[1] - d * ln.n[1]];
    const s = 0.32, sg = d > 0 ? 1 : -1, n = [ln.n[0] * sg, ln.n[1] * sg], u = ln.u;
    const A = [F[0] + u[0] * s, F[1] + u[1] * s], B = [A[0] + n[0] * s, A[1] + n[1] * s], C = [F[0] + n[0] * s, F[1] + n[1] * s];
    const tick = (M) => `<line class="sy-help ra" x1="${R2(M[0] - u[0] * 0.2)}" y1="${R2(M[1] - u[1] * 0.2)}" x2="${R2(M[0] + u[0] * 0.2)}" y2="${R2(M[1] + u[1] * 0.2)}"/>`;
    const M1 = [(P[0] + F[0]) / 2, (P[1] + F[1]) / 2], M2 = [(Q[0] + F[0]) / 2, (Q[1] + F[1]) / 2];
    return `<line class="sy-help" x1="${R2(P[0])}" y1="${R2(P[1])}" x2="${R2(Q[0])}" y2="${R2(Q[1])}"/>
      <polyline class="sy-help ra" points="${ptsAttr([A, B, C])}"/>${tick(M1)}${tick(M2)}
      <circle cx="${R2(P[0])}" cy="${R2(P[1])}" r=".14" fill="#7b1fa2"/><circle cx="${R2(Q[0])}" cy="${R2(Q[1])}" r=".14" fill="#7b1fa2"/>`;
  }
  function bindMirrorQ(q) {
    const exp = gExpect(q);
    paintGrid(q);
    $('#syGrid').addEventListener('click', ev => {
      if (busy || S.answered) return;
      const t = ev.target.closest && ev.target.closest('[data-c]'); if (!t) return;
      const c = +t.dataset.c, r = +t.dataset.r, k = c + ',' + r;
      if (gSide(q.axis, c, r) !== 1) { say(q.given.some(g => g[0] === c && g[1] === r) ? '藍色是題目畫好的。' : '要畫在對稱軸的另一邊喔！'); return; }
      if (S.mine.has(k)) S.mine.delete(k); else S.mine.add(k);
      snd('click'); say(''); paintGrid(q);
    });
    $('#syGClear').addEventListener('click', () => { if (busy || S.answered) return; S.mine.clear(); snd('click'); paintGrid(q); });
    const play = async (slow) => {
      busy = true;
      const svg = $('#syGrid'), ln = gLine(q.axis);
      svg.querySelector('.go').innerHTML = '';
      const gf = svg.querySelector('.gf');
      gf.innerHTML = `<g class="sy-gflap">${q.given.map(([c, r]) => `<rect x="${c + 0.04}" y="${r + 0.04}" width=".92" height=".92"/>`).join('')}</g>`;
      const flap = gf.firstChild;
      snd('rustle');
      const ok = await anim(slow ? 1600 : 800, e => { flap.setAttribute('transform', flipM(ln, Math.cos(Math.PI * e))); });
      busy = false;
      if (!ok) return false;
      gf.innerHTML = '';
      paintGrid(q, { exp, help: true });
      return true;
    };
    $('#syGCheck').addEventListener('click', async () => {
      if (busy || S.answered) return;
      if (!S.mine.size) { say('先點格子畫出另一半，再送出！'); return; }
      const good = S.mine.size === exp.size && [...S.mine].every(k => exp.has(k));
      mark(good);
      say(good ? '🎉 完全正確！我們把藍色那一半翻過去蓋印看看……' : '我們把藍色那一半沿著對稱軸「翻」過去蓋印……', good ? 'good' : 'bad');
      snd(good ? 'cheer' : 'wrong');
      await wait(300);
      if (!(await play(!good))) return;
      const miss = [...exp].filter(k => !S.mine.has(k)).length, extra = [...S.mine].filter(k => !exp.has(k)).length;
      if (good) say('🎉 全部對上了（綠色）！', 'good');
      else say(`綠色＝畫對的；紅框閃爍＝漏掉 ${miss} 格；紅叉＝多畫 ${extra} 格。`, 'bad');
      tipBox('💡 紫色虛線是「一組對稱點」的連線：它和對稱軸<b>垂直</b>（直角記號），而且被對稱軸<b>平分</b>（兩段一樣長）。');
      showNext(() => play(true));
    });
  }

  // ── ③ 真假對稱大搜查 ──
  const ANS = [['line', '只是線對稱'], ['point', '只是點對稱（轉 180° 重合）'], ['both', '兩者皆是'], ['none', '都不是']];
  const DEFAULT_TIP = {
    line: '沿著對稱軸對摺會完全重疊 ✅，但轉 180° 不會重合 ❌，所以「只是線對稱」。',
    point: '對摺後對不起來 ❌，但轉半圈（180°）會完美重疊 ✅，所以「只是點對稱」喔！',
    both: '對摺會重疊 ✅，轉 180° 也會重合 ✅，所以「兩者皆是」！',
    none: '對摺對不起來 ❌，轉 180° 也對不上 ❌，所以「都不是」。'
  };
  function judgeQHtml(q) {
    const f = FIGS[q.fig], c = figCenter(f), ax = axisLine(f, f.axes[0]);
    return `${q.boss ? '<p><span class="sy-boss">👹 魔王題！</span></p>' : ''}<p class="sy-final" style="font-size:1.1rem;margin:4px 0">這個「${esc(f.name)}」是哪一種對稱？</p>
      ${figStage(f, axisSvg(ax) + `<circle class="sy-cdot" cx="${c[0]}" cy="${c[1]}" r=".14"/>`)}
      <p class="section-sub" style="margin:0">紅色虛線＝參考對摺軸，紫點＝中心（只是提示，不一定是對稱軸喔）</p>
      <div class="sy-ans">${ANS.map(a => `<button class="btn btn-soft" data-ans="${a[0]}">${a[1]}</button>`).join('')}</div>`;
  }
  function bindJudgeQ(q) {
    const f = FIGS[q.fig], svg = ctx.pane.querySelector('.sy-fig'), ln = axisLine(f, f.axes[0]);
    const demo = async () => {
      busy = true;
      resetFig(svg, f, ''); say('① 先沿著軸對摺……');
      const a = await foldFig(svg, f, ln, 1300); if (!a) { busy = false; return; }
      say(a.ok ? '① 對摺：完全重疊 ✅' : '① 對摺：對不起來 ❌（看紅色閃爍的線）', a.ok ? 'good' : 'bad');
      if (!(await wait(1600))) { busy = false; return; }
      resetFig(svg, f, ''); say('② 再用大頭針釘住中心，轉 180°……');
      const b = await rotateFig(svg, f, 1500); if (!b) { busy = false; return; }
      say(`① 對摺${a.ok ? '重疊 ✅' : '對不起來 ❌'}　② 轉 180° ${b.ok ? '重合 ✅' : '對不上 ❌'}`, '');
      busy = false;
    };
    ctx.pane.querySelectorAll('[data-ans]').forEach(b => b.addEventListener('click', async () => {
      if (busy || S.answered) return;
      const ok = b.dataset.ans === q.ans;
      mark(ok);
      ctx.pane.querySelectorAll('[data-ans]').forEach(x => { if (x.dataset.ans === q.ans) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const tip = `💡 ${esc(q.tip || DEFAULT_TIP[q.ans])}`;
      if (ok) { snd('cheer'); say(q.boss ? '👑 打敗魔王了！答對！' : '🎉 答對了！', 'good'); tipBox(tip); showNext(demo); return; }
      snd('wrong'); say('沒關係，我們一起來驗證！', 'bad');
      await wait(500);
      await demo();
      tipBox(tip);
      showNext(demo);
    }));
  }

  // ── ④ 對稱軸獵人 ──
  function candLines(q) {
    const f = FIGS[q.fig];
    return q.cands.map(spec => { const ln = axisLine(f, spec); return { ln, isAxis: isAxis(f, ln) }; });
  }
  function candSvg(q, sel, res, dim) {
    const f = FIGS[q.fig], P = figPts(f), L = candLines(q);
    let h = '';
    L.forEach((c, i) => {
      const { p, u } = c.ln, proj = P.map(o => (o[0] - p[0]) * u[0] + (o[1] - p[1]) * u[1]);
      const t0 = Math.min(...proj) - 0.9, t1 = Math.max(...proj) + 0.9;
      const a = [p[0] + u[0] * t0, p[1] + u[1] * t0], b = [p[0] + u[0] * t1, p[1] + u[1] * t1];
      let cl = 'sy-cand';
      if (res) cl += c.isAxis ? (sel.has(i) ? ' true' : ' miss') : (sel.has(i) ? ' on' : '');
      else if (sel.has(i)) cl += ' on';
      if (dim && dim !== i) cl += '" opacity=".15';
      h += `<line class="${cl}" x1="${R2(a[0])}" y1="${R2(a[1])}" x2="${R2(b[0])}" y2="${R2(b[1])}"/>`;
      if (!res) h += `<line class="sy-hit" data-cand="${i}" x1="${R2(a[0])}" y1="${R2(a[1])}" x2="${R2(b[0])}" y2="${R2(b[1])}"/>`;
      const bx = Math.max(-5.55, Math.min(5.55, b[0])), by = Math.max(-5.55, Math.min(5.55, b[1]));
      h += `<g class="sy-badge${sel.has(i) ? ' on' : ''}" data-cand="${i}"><circle cx="${R2(bx)}" cy="${R2(by)}" r=".42"/><text x="${R2(bx)}" y="${R2(by + 0.18)}" text-anchor="middle">${i + 1}</text></g>`;
    });
    return h;
  }
  function axesQHtml(q) {
    S.sel = new Set(); S.none = false;
    return `<p class="sy-final" style="font-size:1.1rem;margin:4px 0">「${esc(FIGS[q.fig].name)}」的對稱軸有哪些？點虛線（或數字）選出<b>全部</b>的對稱軸！</p>
      ${figStage(FIGS[q.fig], candSvg(q, S.sel))}
      <div class="sy-msg" id="syCount" style="color:#6a1b9a">你選了 0 條</div>
      <div class="sy-row"><button class="btn btn-soft" id="syNone">🚫 沒有對稱軸（0 條）</button><button class="btn btn-orange" id="syAxCheck">✅ 送出</button></div>`;
  }
  function bindAxesQ(q) {
    const f = FIGS[q.fig], svg = ctx.pane.querySelector('.sy-fig'), L = candLines(q);
    const repaint = () => { layer(svg, 'hint').innerHTML = candSvg(q, S.sel); $('#syCount').textContent = S.none ? '你選了：沒有對稱軸（0 條）' : `你選了 ${S.sel.size} 條`; $('#syNone').classList.toggle('btn-orange', S.none); };
    svg.addEventListener('click', ev => {
      if (busy || S.answered) return;
      const t = ev.target.closest && ev.target.closest('[data-cand]'); if (!t) return;
      const i = +t.dataset.cand;
      if (S.sel.has(i)) S.sel.delete(i); else S.sel.add(i);
      S.none = false; snd('click'); repaint();
    });
    $('#syNone').addEventListener('click', () => { if (busy || S.answered) return; S.none = !S.none; if (S.none) S.sel.clear(); snd('click'); repaint(); });
    const truth = new Set(L.map((c, i) => c.isAxis ? i : -1).filter(i => i >= 0));
    const teach = async () => {
      busy = true;
      const wrongPick = [...S.sel].find(i => !truth.has(i)), missed = [...truth].find(i => !S.sel.has(i));
      if (wrongPick != null) {
        resetFig(svg, f, candSvg(q, S.sel, false, wrongPick));
        say(`沿著第 ${wrongPick + 1} 條線對摺看看……`);
        const r = await foldFig(svg, f, L[wrongPick].ln, 1500); if (!r) { busy = false; return; }
        say(`沿著第 ${wrongPick + 1} 條摺，頂點錯開了（紅點閃爍），所以它不是對稱軸！`, 'bad');
        if (!(await wait(2200))) { busy = false; return; }
      }
      if (missed != null) {
        resetFig(svg, f, candSvg(q, S.sel, false, missed));
        say(`再看第 ${missed + 1} 條線……`);
        const r = await foldFig(svg, f, L[missed].ln, 1300); if (!r) { busy = false; return; }
        say(`第 ${missed + 1} 條摺起來完全重疊，你漏掉它了！`, 'good');
        if (!(await wait(2000))) { busy = false; return; }
      }
      resetFig(svg, f, candSvg(q, S.sel, true));
      busy = false;
    };
    $('#syAxCheck').addEventListener('click', async () => {
      if (busy || S.answered) return;
      if (!S.sel.size && !S.none) { say('點虛線選對稱軸；如果一條都沒有，就按「沒有對稱軸」。'); return; }
      const good = S.sel.size === truth.size && [...S.sel].every(i => truth.has(i));
      mark(good);
      const tip = `💡 答案：共有 <b>${truth.size}</b> 條對稱軸。${esc(q.tip || '')}`;
      if (good) { snd('cheer'); resetFig(svg, f, candSvg(q, S.sel, true)); say(truth.size ? `🎉 全部找到了！共有 ${truth.size} 條（綠色）。` : '🎉 答對了！它一條對稱軸都沒有。', 'good'); tipBox(tip); showNext(teach); return; }
      snd('wrong'); say('我們用對摺來檢查看看！', 'bad');
      await wait(400);
      await teach();
      say(`綠色＝對稱軸（共 ${truth.size} 條）；紅色閃爍＝你漏掉的。`, '');
      tipBox(tip);
      showNext(teach);
    });
  }

  // ── 成績 ──
  function finishStage() {
    S.done = true;
    const n = S.qs.length, stars = rating(S.right, n), lv = LEVELS[S.k];
    const sec = Math.max(1, Math.round((Date.now() - S.t0) / 1000));
    setBadge(S.st.id, stars);
    S.result = Object.assign({ rate: stars }, ctx.grant(Object.assign({}, lv, { stars }), sec, n - S.right));
    snd('cheer');
    renderEnd();
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.sy-root')); } catch (e) { /* 忽略 */ }
  }
  function renderEnd() {
    const r = S.result, n = S.qs.length, next = STAGES[S.k + 1];
    ctx.pane.innerHTML = `<div class="card-box pz-play sy-root">${barHtml(`${S.st.ico} ${esc(S.st.short)}`)}
      <div class="pz-result"><div class="pz-win">🏁 闖關完成！答對 ${S.right} / ${n} 題</div>
      <div class="sy-stars">${'⭐'.repeat(r.rate)}${'☆'.repeat(3 - r.rate)}</div>
      <div class="sy-final">稱號：${TITLES[r.rate]}${S.best >= 3 ? `　🔥 最高連對 ${S.best}` : ''}</div>
      <div class="ty-result-grid"><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>
      ${r.note ? `<p class="ty-note">${esc(r.note)}</p>` : ''}
      ${r.rate < 3 ? '<p class="section-sub">答對 85% 以上就是 3 顆星「大魔法師」，再挑戰一次吧！</p>' : ''}
      <div class="pz-result-btns"><button class="btn btn-soft" id="syAgain">🔁 再玩一次</button><button class="btn btn-soft pz-quit" id="syBack">${esc(ctx.backLabel || "🏠 回益智選單")}</button>${next ? `<button class="btn btn-orange" id="syGo">下一關：${esc(next.short)} ▶</button>` : ''}</div></div></div>`;
    bindBar();
    $('#syAgain').addEventListener('click', () => startStage(S.k));
    $('#syBack').addEventListener('click', leave);
    const g = $('#syGo'); if (g) g.addEventListener('click', () => startStage(S.k + 1));
  }

  // ════════════════════════════════════════════════════════════════════
  //  對外
  // ════════════════════════════════════════════════════════════════════
  const api = {
    attach(c) {
      ctx = c;
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
    },
    home(el) {
      injectCss();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-sy]').forEach(b => b.addEventListener('click', () => {
        const [a, v] = b.dataset.sy.split(':');
        snd('click');
        if (a === 'lab') open(v); else startStage(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'stage' && !!S && !S.done; },
    hide() { tok++; busy = false; },
    LEVELS,
    QUESTIONS_DB,
    _t: {
      FIGS, classify, findAxes, isPointSym, candLines, optionShapes, optKey, gExpect, gSide, startStage, open, state: () => S, view: () => view,
      checkAll() {
        const errs = [];
        QUESTIONS_DB.judge.forEach(q => { const c = classify(FIGS[q.fig]); if (c !== q.ans) errs.push(`judge ${q.fig}: ${c}≠${q.ans}`); });
        QUESTIONS_DB.axes.forEach(q => {
          const f = FIGS[q.fig], n = findAxes(f).length, L = candLines(q), nc = L.filter(c => c.isAxis).length;
          if (n !== q.count || nc !== q.count) errs.push(`axes ${q.fig}: ${n}/${nc}≠${q.count}`);
        });
        QUESTIONS_DB.mirror.forEach((q, i) => {
          if (q.given.some(([c, r]) => c < 0 || r < 0 || c >= GN || r >= GN || gSide(q.axis, c, r) === 1)) errs.push(`mirror ${i}: 格子放錯邊`);
          if (gExpect(q).size < 4) errs.push(`mirror ${i}: 太少格`);
        });
        QUESTIONS_DB.cut.forEach((q, i) => {
          const keys = ['ok'].concat(q.wrong).map(k => optKey(optionShapes(q.fold, q.cuts, k)));
          if (new Set(keys).size !== 4) errs.push(`cut ${i}: 選項有重複`);
        });
        if (QUESTIONS_DB.lab.length < 8 || !QUESTIONS_DB.lab.includes('slash')) errs.push('lab 圖形太少');
        // 關鍵幾何：斜線陣列只是點對稱、對照組只是線對稱、長方形對角線不是對稱軸、正三角形轉 180° 不重合
        if (classify(FIGS.slash) !== 'point' || classify(FIGS.slash2) !== 'line') errs.push('斜線陣列');
        if (isAxis(FIGS.rect, axisLine(FIGS.rect, [[-4, -2.5], [4, 2.5]])) || isPointSym(FIGS.eqTri)) errs.push('長方形對角線／正三角形');
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppySym = api;
})();
