// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 💻 電腦教室：🎨 小畫家魔法學院的關卡＋畫面（v3.80.0）
// 每一關：{ id, ch, title, icon, goal, start(g) 畫起始圖, steps:[{ say, hl, guides, check(ev, A, C) }] }
//   say：汪汪說的話（可以有 <b>）；hl：要發光的按鈕（data-k）；guides：粉紅色「描描看」虛線；check：事件符合就過這一步。
// 第 1～9 章教工具和技巧，第 10 章是綜合挑戰（一步步畫出作品，最後自由裝飾）。
(function () {
  'use strict';
  const P = window.PuppyPaint; if (!P) return;
  const U = P.util, esc = U.esc;

  // ══════════════ 檢查用的小幫手 ══════════════
  const RED = '#ed1c24', YEL = '#fff200', BLU = '#00a2e8', GRN = '#22b14c', ORG = '#ff7f27', PNK = '#ffaec9', BLK = '#000000', WHT = '#ffffff', BRN = '#b97a57', PUR = '#a349a4', GLD = '#ffc90e', LBL = '#99d9ea', LIM = '#b5e61d', GRY = '#7f7f7f', NAVY = '#3f48cc';
  // v3.89.0：老師 12-22「過關的標準請稍微再放寬（前提是工具有用正確）」
  //   魔法學院的關卡檢查時 ease＝true，位置、大小、描線的標準放寬；工具、筆刷、形狀種類、外框／填滿、Shift 的要求都不變。能力檢定要打分數，維持原本標準。
  let ease = false;
  const loose = (t, k) => (ease ? t * (k || 1.35) : t);
  const IOU = (a, b) => Math.min(1, U.iou(a, b) * (ease ? 1.25 : 1));
  const near = (a, b, t) => U.colorDist(a, b) <= (t || 60);
  const isTool = (ev, tool, sub) => ev.type === 'tool' && ev.tool === tool && (!sub || (tool === 'brush' ? ev.brush : ev.shape) === sub);
  const box = (x, y, w, h) => ({ x, y, w, h });
  const inBox = (p, b, pad) => p[0] >= b.x - (pad || 0) && p[0] <= b.x + b.w + (pad || 0) && p[1] >= b.y - (pad || 0) && p[1] <= b.y + b.h + (pad || 0);
  const center = b => [b.x + b.w / 2, b.y + b.h / 2];
  const shapeOk = (ev, kinds, b, minIou) => ev.type === 'shape' && [].concat(kinds).includes(ev.kind) && IOU(ev, b) >= (minIou || 0.45);
  const G = (kind, x, y, w, h, o) => Object.assign({ kind, x, y, w, h }, o || {});
  const GP = (pts, o) => Object.assign({ kind: 'poly', pts }, o || {});
  const GC = (c, o) => Object.assign({ kind: 'curve', c, keys: true }, o || {});   // v3.82.0：教學關卡的曲線虛線都標出 ①起點 ②終點 ③④ 拖曳點
  const GX = (c, o) => Object.assign({ kind: 'curve', c }, o || {});               // 檢定用：只有虛線，不標拖曳點
  const NK = { keys: false };
  const GL = (a, b, o) => Object.assign({ kind: 'line', a, b }, o || {});
  const GT = (p, t, o) => Object.assign({ kind: 'text', p, t }, o || {});
  const GA = (x, y, w, h, o) => Object.assign({ kind: 'area', x, y, w, h }, o || {});
  // v3.82.0：曲線判定放寬成「看起來八成像就算過」（老師 12-20：弧線要完全重疊太難）
  //   虛線上 8 成的點離學生的曲線不遠，學生的曲線也有 8 成貼近虛線，就算通過；「不遠」＝ 曲線大小的 12%（至少 tol×1.5）。
  function curveOk(ev, c, tol) {
    if (ev.type !== 'curve') return false;
    tol = tol || 24;
    const gp = U.curvePts(c, 30), bb = U.bboxPts(gp), T = loose(Math.max(tol * 1.5, Math.hypot(bb.w, bb.h) * 0.12), 1.2), need = ease ? 0.72 : 0.8;
    const ep = ev.pts && ev.pts.length > 2 ? ev.pts : U.curvePts([ev.p0, ev.c1, ev.c2, ev.p3], 30);
    const a = gp.filter(p => U.distToPath(p, ep) <= T).length / gp.length;
    const b = ep.filter(p => U.distToPath(p, gp) <= T).length / ep.length;
    return a >= need && b >= need;
  }
  // 一筆畫星星：多邊形 5 個點，要照「隔一個點連」的順序（虛線上的 1→2→3→4→5 就是這個順序），最後回到起點
  function starOk(ev, pts, tol) {
    if (ev.type !== 'polygon' || !ev.closed) return false;
    tol = loose(tol || 32, 1.3);
    const seq = [];
    for (const q of ev.pts) {
      let bi = -1, bd = Infinity; pts.forEach((g, i) => { const d = U.dist(g, q); if (d < bd) { bd = d; bi = i; } });
      if (bd > tol) return false;
      if (seq[seq.length - 1] !== bi) seq.push(bi);
    }
    if (seq.length > 1 && seq[0] === seq[seq.length - 1]) seq.pop();
    if (seq.length !== pts.length || new Set(seq).size !== pts.length) return false;
    const n = pts.length, fw = seq.every((v, i) => (seq[(i + 1) % n] - v + n) % n === 1), bw = seq.every((v, i) => (v - seq[(i + 1) % n] + n) % n === 1);
    return fw || bw;
  }
  // 一筆畫星星的順序圖（小圖，放在汪汪說的話裡）
  function starOrderSvg() {
    const C = [60, 62], R0 = 48, cw = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [C[0] + Math.cos(a) * R0, C[1] + Math.sin(a) * R0]; });
    const ord = [0, 2, 4, 1, 3].map(i => cw[i]), col = ['#ff5c9f', '#ff9a3c', '#2fb36d', '#3d8bfd', '#9c5cf0'];
    let h = '<svg class="pc-order" viewBox="0 0 120 120" width="124" height="124" aria-label="一筆畫星星的順序圖"><defs>' + col.map((c, i) => `<marker id="pcAr${i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="${c}"/></marker>`).join('') + '</defs>';
    ord.forEach((p, i) => { const q = ord[(i + 1) % 5], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), k = 9 / L; h += `<line x1="${(p[0] + dx * k).toFixed(1)}" y1="${(p[1] + dy * k).toFixed(1)}" x2="${(q[0] - dx * k).toFixed(1)}" y2="${(q[1] - dy * k).toFixed(1)}" stroke="${col[i]}" stroke-width="2.6" marker-end="url(#pcAr${i})"/>`; });
    ord.forEach((p, i) => { h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="8" fill="#fff" stroke="#d0628a" stroke-width="2"/><text x="${p[0].toFixed(1)}" y="${(p[1] + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="bold" fill="#d0628a">${i + 1}</text>`; });
    return h + '</svg>';
  }
  const starOrd = (cx, cy, r) => [0, 2, 4, 1, 3].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]; });
  function polyOk(ev, pts, tol) {
    if (ev.type !== 'polygon' || !ev.closed) return false;
    tol = loose(tol || 26, 1.3);
    return pts.every(g => ev.pts.some(q => U.dist(g, q) <= tol)) && ev.n <= pts.length + 4;
  }
  function strokeNear(ev, pts, tol, frac) {
    if (ev.type !== 'stroke' || ev.len < 60) return false;
    const n = ev.pts.filter(p => U.distToPath(p, pts) <= loose(tol || 26)).length;
    return n / ev.pts.length >= (frac || 0.7) - (ease ? 0.1 : 0);
  }
  const strokeIn = (ev, b) => ev.type === 'stroke' && inBox(center(ev.box), b, 10) && ev.len > 30;
  // 填滿判定（v3.89.0 改）：以前只認區域中間的一小塊，點到屋頂旁邊、已經整片塗紅了卻不過關；而且已經是紅色再點一次也不算。
  //   現在：點在 b 裡面，或「塗完以後 pts 那一點真的變成這個顏色」（沒有漏到整張畫布）都算；已經是這個顏色再點一次也算。
  const DRED = '#880015';   // 調色盤的深紅色就在紅色旁邊，塗紅色時也算對
  const isCol = (c, want, tol) => near(c, want, tol || 70) || (want === RED && near(c, DRED, 40));
  function fillAt(ev, b, color, tol, A, pts) {
    if (ev.type !== 'fill' || (color && !isCol(ev.color, color, tol))) return false;
    if (inBox([ev.x, ev.y], b) && (ev.area > 0 || (ev.before && near(ev.before, ev.color, 30)))) return true;
    return !!(A && pts) && ev.ratio < 0.55 && pts.some(q => near(A.pixel(q[0], q[1]), ev.color, 30));
  }
  // 一步要塗好幾個地方：part(代號, 名稱, 顏色名稱, 色碼, 點哪裡算, 檢查點)。看畫布現在的顏色，先塗好的也算，順序不拘；還沒塗的會告訴學生。
  const part = (k, n, cn, c, b, pts) => ({ k, n, cn, c, b, pts });
  const fillParts = parts => ({ parts, check: (ev, A, C) => {
    if (ev.type !== 'fill') return false;
    parts.forEach(q => { if (fillAt(ev, q.b, q.c, 0, A, q.pts) || (ev.ratio < 0.9 && q.pts.some(t => isCol(A.pixel(t[0], t[1]), q.c)))) C[q.k] = 1; });
    return parts.every(q => C[q.k]);
  } });
  const lineOk = (ev, a, b, tol) => { const T = loose(tol || 26); return ev.type === 'line' && ((U.dist(ev.p0, a) <= T && U.dist(ev.p1, b) <= T) || (U.dist(ev.p0, b) <= T && U.dist(ev.p1, a) <= T)); };
  const ovalPts = (cx, cy, rx, ry, n) => { const o = []; for (let i = 0; i <= (n || 36); i++) { const a = i / (n || 36) * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
  const wave = (x0, y, w, amp) => { const o = []; for (let x = 0; x <= w; x += 6) o.push([x0 + x, y + Math.sin(x / w * Math.PI * 4) * amp]); return o; };

  // 起始圖的小幫手（畫在背景圖層）
  function outline(g, f, lw) { g.save(); g.strokeStyle = '#222'; g.lineWidth = lw || 3; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); f(g); g.stroke(); g.restore(); }
  function label(g, t, x, y, size, col) { g.save(); g.font = `bold ${size || 18}px "Microsoft JhengHei", sans-serif`; g.fillStyle = col || '#8a7a9a'; g.textAlign = 'center'; g.fillText(t, x, y); g.restore(); }
  function apple(g, cx, cy, r) { g.save(); g.fillStyle = '#ed1c24'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#7a3b1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy - r + 4); g.lineTo(cx + 4, cy - r - 14); g.stroke(); g.fillStyle = '#22b14c'; g.beginPath(); g.ellipse(cx + 16, cy - r - 8, 12, 6, -0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(cx - r * 0.4, cy - r * 0.35, r * 0.18, r * 0.28, -0.5, 0, Math.PI * 2); g.fill(); g.restore(); }
  function fish(g, cx, cy, s, col) { g.save(); g.fillStyle = col || '#ff7f27'; g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, 36 * s, 22 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx - 30 * s, cy); g.lineTo(cx - 58 * s, cy - 18 * s); g.lineTo(cx - 58 * s, cy + 18 * s); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + 18 * s, cy - 6 * s, 6 * s, 0, Math.PI * 2); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(cx + 19 * s, cy - 6 * s, 3 * s, 0, Math.PI * 2); g.fill(); g.restore(); }
  function starAt(g, cx, cy, r, col, stroke) { const pts = U.shapePts('star5', cx - r, cy - r, r * 2, r * 2); g.save(); g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); } g.restore(); }

  const L = [];
  const lesson = o => { L.push(o); return o; };
  const CH = [
    { n: 1, icon: '🖍️', name: '畫筆初體驗', color: '#ffd6e0', desc: '鉛筆、色彩 1／2、粗細、透明度、復原、橡皮擦' },
    { n: 2, icon: '🖌️', name: '九種魔法筆刷', color: '#ffe9c7', desc: '每一種筆刷畫起來都不一樣！' },
    { n: 3, icon: '🪣', name: '填色與吸色', color: '#fff5b8', desc: '油漆桶、小心缺口、滴管吸色、編輯色彩' },
    { n: 4, icon: '🔷', name: '基本形狀', color: '#d8f3dc', desc: 'Shift 畫正圓、外框和填滿、拉控制點' },
    { n: 5, icon: '⭐', name: '多邊形大師', color: '#d4f1f4', desc: '點點連線、回到起點、Shift 角度' },
    { n: 6, icon: '〰️', name: '曲線魔法', color: '#dbe7ff', desc: 'C 形、S 形、水滴、波浪、愛心' },
    { n: 7, icon: '✂️', name: '選取變身術', color: '#e8dcff', desc: '搬家、複製貼上、透明、旋轉翻轉、裁剪' },
    { n: 8, icon: '🔤', name: '文字與放大鏡', color: '#ffe0f0', desc: '寫字、字型大小、放大看細節' },
    { n: 9, icon: '📚', name: '圖層魔法', color: '#e0f5e9', desc: '新增圖層、隱藏、上下順序' },
    { n: 10, icon: '🏆', name: '綜合挑戰', color: '#fff0d6', desc: '用學過的技巧，一步步畫出完整作品！' }
  ];

  // ══════════════ 第 1 章：畫筆初體驗 ══════════════
  const wv1 = wave(120, 250, 360, 50);
  lesson({ id: 'c1a', ch: 1, icon: '✏️', title: '第一筆：鉛筆', goal: '學會選鉛筆、畫線、換顏色',
    steps: [
      { say: '哈囉！我是汪汪老師 🐶 今天我們來當小畫家！<br>先在上面的<b>「工具」</b>區，點一下<b>✏️ 鉛筆</b>。', hl: ['tool:pencil'], check: ev => isTool(ev, 'pencil') },
      { say: '按住滑鼠左鍵不放，<b>沿著粉紅色虛線</b>畫出一條波浪～畫完再放開。', guides: [GP(wv1, { open: true })], check: ev => ev.tool === 'pencil' && strokeNear(ev, wv1, 30, 0.6), hint: '慢慢畫沒關係，畫歪了可以再畫一次。' },
      { say: '換個顏色！到右邊<b>「色彩」</b>區點一下<b>紅色</b>。', hl: ['pal:#ed1c24'], check: ev => ev.type === 'color' && near(ev.color, RED, 40) && ev.slot === 1 },
      { say: '用紅色鉛筆，在右邊的虛線圓圈上<b>描一個圈圈</b>。', guides: [G('oval', 560, 170, 160, 160)], check: ev => ev.type === 'stroke' && near(ev.color, RED, 60) && IOU(ev.box, box(560, 170, 160, 160)) > 0.35, hint: '起點和終點接在一起，就是一個圈圈。' }
    ] });
  lesson({ id: 'c1b', ch: 1, icon: '🎨', title: '色彩 1 和色彩 2', goal: '知道左鍵用色彩 1、右鍵用色彩 2',
    start: g => { label(g, '左鍵區（藍色）', 200, 70); label(g, '右鍵區（黃色）', 600, 70); g.strokeStyle = '#eee'; g.lineWidth = 2; g.beginPath(); g.moveTo(400, 90); g.lineTo(400, 470); g.stroke(); },
    steps: [
      { say: '小畫家有兩個顏色格子：<b>色彩 1</b> 和 <b>色彩 2</b>。<br>先點一下<b>「色彩2」</b>的格子。', hl: ['slot:2'], check: ev => ev.type === 'slot' && ev.slot === 2 },
      { say: '現在點<b>黃色</b>，它會變成色彩 2 的顏色。', hl: ['pal:#fff200'], check: ev => ev.type === 'color' && ev.slot === 2 && near(ev.color, YEL, 50) },
      { say: '再點<b>「色彩1」</b>格子，然後點<b>藍色</b>。', hl: ['slot:1', 'pal:#00a2e8'], check: ev => ev.type === 'color' && ev.slot === 1 && near(ev.color, BLU, 50) },
      { say: '選✏️ 鉛筆，用<b>左鍵</b>在左邊畫一畫。左鍵畫出來是<b>色彩 1（藍色）</b>。', hl: ['tool:pencil'], guides: [GA(40, 100, 320, 360)], check: ev => ev.type === 'stroke' && !ev.right && near(ev.color, BLU, 60) && ev.box.x + ev.box.w / 2 < 400 },
      { say: '這次用<b>右鍵</b>按住，在右邊畫一畫。右鍵畫出來是<b>色彩 2（黃色）</b>！<br><small>（平板沒有右鍵：把色彩 1 也換成黃色再畫，也算過關）</small>', guides: [GA(440, 100, 320, 360)], check: ev => ev.type === 'stroke' && near(ev.color, YEL, 60) && ev.box.x + ev.box.w / 2 > 400 }
    ] });
  lesson({ id: 'c1c', ch: 1, icon: '🎚️', title: '粗細與透明度', goal: '用左邊的兩個滑桿改變線條',
    steps: [
      { say: '左邊有兩個滑桿：<b>●</b> 是<b>粗細</b>，<b>◐</b> 是<b>透明度</b>。<br>選🖌️ 筆刷，然後把<b>粗細</b>拉到 <b>20 以上</b>。', hl: ['brushmenu', 'size'], check: (ev, A) => A.state().size >= 20 && (ev.type === 'size' || ev.type === 'tool') },
      { say: '用綠色畫一條<b>超粗的線</b>，沿著虛線畫過去！', hl: ['pal:#22b14c'], guides: [GL([120, 200], [680, 200])], check: ev => ev.type === 'stroke' && ev.rawSize >= 20 && ev.len > 250 },
      { say: '把<b>透明度</b>拉到 <b>50% 以下</b>，顏色就會變得像玻璃一樣透明。', hl: ['alpha'], check: (ev, A) => A.state().alpha <= 50 && ev.type === 'alpha' },
      { say: '換<b>紅色</b>，畫一條線<b>壓過</b>綠色的線，看看兩個顏色疊在一起的樣子！', hl: ['pal:#ed1c24'], guides: [GL([400, 90], [400, 330])], check: ev => ev.type === 'stroke' && ev.alpha <= 50 && ev.box.y < 190 && ev.box.y + ev.box.h > 210 },
      { say: '最後把透明度拉回 <b>100%</b>，粗細拉回 <b>5 左右</b>，下一次畫畫才不會奇怪喔！', hl: ['alpha', 'size'], check: (ev, A) => A.state().alpha >= 95 && A.state().size <= 10 && (ev.type === 'alpha' || ev.type === 'size') }
    ] });
  const spots = [[180, 160], [420, 330], [640, 190]];
  lesson({ id: 'c1d', ch: 1, icon: '🧽', title: '復原、重做、橡皮擦', goal: '畫錯了也不怕！',
    start: g => { g.fillStyle = '#333'; spots.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x + 14, y + 8, 6, 0, Math.PI * 2); g.fill(); }); label(g, '畫布上有 3 個黑色污點', 400, 470, 16); },
    steps: [
      { say: '先選✏️ 鉛筆，隨便<b>畫一筆</b>。', hl: ['tool:pencil'], check: ev => ev.type === 'stroke' && ev.tool === 'pencil' },
      { say: '哎呀畫錯了！按左上角的 <b>↶ 復原</b>（或鍵盤 <b>Ctrl＋Z</b>），剛才那一筆就不見了。', hl: ['undo'], check: ev => ev.type === 'undo' && !ev.empty },
      { say: '後悔了想要回來？按 <b>↷ 重做</b>（<b>Ctrl＋Y</b>）就回來了！', hl: ['redo'], check: ev => ev.type === 'redo' && !ev.empty },
      { say: '再按一次 ↶ 復原，把那一筆收起來。', hl: ['undo'], check: ev => ev.type === 'undo' && !ev.empty },
      { say: '選<b>🧽 橡皮擦</b>，把粗細拉大一點，把 <b>3 個黑色污點</b>都擦乾淨！<br><small>橡皮擦其實是用「色彩 2」（白色）蓋過去喔。</small>', hl: ['tool:eraser', 'size'], guides: spots.map(([x, y]) => G('oval', x - 26, y - 22, 54, 50)),
        check: (ev, A) => ev.type === 'stroke' && ev.tool === 'eraser' && spots.every(([x, y]) => [[x, y], [x + 14, y + 8]].every(q => U.colorDist(A.pixel(q[0], q[1]), WHT) < 90)), hint: '每一個污點都要擦到看不見，可以多擦幾次。' }
    ] });

  // ══════════════ 第 2 章：九種魔法筆刷 ══════════════
  function brushLesson(id, title, list, icon) {
    const n = list.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2;
    const bw = 740 / cols, bh = rows === 1 ? 380 : 210;
    const areas = list.map((b, i) => box(30 + (i % cols) * bw + 6, 70 + Math.floor(i / cols) * (bh + 12), bw - 12, bh));
    return lesson({ id, ch: 2, icon, title, goal: '把每一種筆刷都試畫看看',
      start: g => { list.forEach(([b, name], i) => label(g, name, areas[i].x + areas[i].w / 2, areas[i].y - 8, 16)); },
      steps: [
        { say: '點上面的<b>🖌️ 筆刷</b>按鈕，會打開一個選單，裡面有 9 種筆刷！先選<b>「' + list[0][1] + '」</b>。', hl: ['brushmenu'], guides: areas.map(a => GA(a.x, a.y, a.w, a.h)), check: ev => isTool(ev, 'brush', list[0][0]) }
      ].concat(list.map(([b, name, tip], i) => ({
        say: (i ? `再打開🖌️ 筆刷選單，換成<b>「${name}」</b>，` : '') + `在<b>「${name}」</b>的格子裡畫一畫。<br><small>${tip}</small>`,
        hl: ['brushmenu'], guides: areas.map(a => GA(a.x, a.y, a.w, a.h)),
        check: ev => ev.type === 'stroke' && ev.tool === 'brush' && ev.brush === b && inBox(center(ev.box), areas[i], 10)
      }))) });
  }
  brushLesson('c2a', '筆刷家族（上）', [['brush', '筆刷', '最常用的圓頭筆刷，線條很平滑。'], ['calli1', '書法筆 1', '筆尖是斜的，往不同方向畫，粗細會不一樣！'], ['calli2', '書法筆 2', '跟書法筆 1 斜的方向相反，畫一個圈圈看看。'], ['air', '噴槍', '像噴漆一樣一點一點的，停在同一個地方會越噴越濃（多畫幾次）。']], '🖌️');
  brushLesson('c2b', '筆刷家族（下）', [['oil', '油畫筆刷', '顏色有深有淺，像真的油畫顏料。'], ['crayon', '蠟筆', '有顆粒的感覺，很適合畫草地和小朋友的畫。'], ['marker', '麥克筆', '有一點透明，畫兩次重疊的地方會變深。'], ['npencil', '自然鉛筆', '像真的鉛筆，淡淡的有筆觸。'], ['water', '水彩筆刷', '很透明，重疊好幾次顏色才會變深，像水彩一樣。']], '🖍️');
  lesson({ id: 'c2c', ch: 2, icon: '🎆', title: '筆刷小畫：夜空煙火', goal: '用不同筆刷畫出一幅夜景',
    start: g => { g.fillStyle = '#1b2350'; g.fillRect(0, 0, 800, 500); g.fillStyle = '#2a3a2a'; g.fillRect(0, 430, 800, 70); },
    steps: [
      { say: '晚上的天空好漂亮！選<b>🖌️ 筆刷 →「噴槍」</b>，顏色選<b>黃色</b>，在左邊的圓圈裡噴出一朵煙火！', hl: ['brushmenu', 'pal:#fff200'], guides: [G('oval', 120, 80, 200, 200)], check: ev => ev.type === 'stroke' && ev.brush === 'air' && near(ev.color, YEL, 70) && IOU(ev.box, box(120, 80, 200, 200)) > 0.15 },
      { say: '換<b>粉紅色</b>噴槍，在右邊的圓圈噴第二朵煙火。', hl: ['pal:#ffaec9'], guides: [G('oval', 470, 60, 220, 220)], check: ev => ev.type === 'stroke' && ev.brush === 'air' && near(ev.color, PNK, 70) && IOU(ev.box, box(470, 60, 220, 220)) > 0.15 },
      { say: '換<b>「麥克筆」</b>、<b>淺藍色</b>，從煙火的中心往外畫幾條光線。', hl: ['brushmenu', 'pal:#99d9ea'], check: ev => ev.type === 'stroke' && ev.brush === 'marker' && near(ev.color, LBL, 70) },
      { say: '換<b>「蠟筆」</b>、<b>萊姆綠</b>，在最下面畫一片草地（來回塗）。', hl: ['brushmenu', 'pal:#b5e61d'], guides: [GA(0, 420, 800, 80)], check: ev => ev.type === 'stroke' && ev.brush === 'crayon' && ev.box.y + ev.box.h > 410 && ev.len > 200 },
      { say: '最後用<b>「水彩筆刷」</b>、<b>金色</b>，在虛線圈畫一個月亮（可以塗好幾次讓它變濃）。完成你的夜空啦！🌙', hl: ['brushmenu', 'pal:#ffc90e'], guides: [G('oval', 340, 300, 90, 90)], check: ev => ev.type === 'stroke' && ev.brush === 'water' && IOU(ev.box, box(340, 300, 90, 90)) > 0.15 }
    ] });

  // ══════════════ 第 3 章：填色與吸色 ══════════════
  const houseR = { roof: box(250, 90, 300, 110), wall: box(280, 210, 240, 200), door: box(375, 300, 50, 110), sun: box(630, 60, 100, 100), sky: box(20, 20, 150, 150) };
  lesson({ id: 'c3a', ch: 3, icon: '🪣', title: '油漆桶填色', goal: '把封閉的區域一次塗滿',
    start: g => outline(g, gg => { gg.moveTo(250, 200); gg.lineTo(400, 90); gg.lineTo(550, 200); gg.closePath(); gg.rect(280, 200, 240, 210); gg.rect(375, 300, 50, 110); gg.moveTo(730, 110); gg.arc(680, 110, 50, 0, Math.PI * 2); gg.moveTo(0, 410); gg.lineTo(800, 410); }),
    steps: [
      { say: '線條畫好了，我們來上色！點<b>🪣 填滿</b>（油漆桶）。', hl: ['tool:fill'], check: ev => isTool(ev, 'fill') },
      { say: '選<b>紅色</b>，在<b>屋頂</b>裡面點一下，整個屋頂就一次變紅色！', hl: ['pal:#ed1c24'], guides: [GT([385, 170], '1')], ...fillParts([part('roof', '屋頂', '紅色', RED, box(330, 140, 140, 55), [[400, 170]])]) },
      { say: '選<b>黃色</b>，點<b>牆壁</b>。', hl: ['pal:#fff200'], guides: [GT([300, 260], '2')], ...fillParts([part('wall', '牆壁', '黃色', YEL, box(285, 205, 230, 90), [[320, 300], [480, 300]])]) },
      { say: '<b>咖啡色</b>塗<b>門</b>，<b>橘色</b>塗<b>太陽</b>。', hl: ['pal:#b97a57', 'pal:#ff7f27'], guides: [GT([392, 360], '3'), GT([672, 118], '4')],
        ...fillParts([part('door', '門', '咖啡色', BRN, houseR.door, [[400, 350]]), part('sun', '太陽', '橘色', ORG, box(640, 70, 80, 80), [[680, 110]])]) },
      { say: '最後選<b>淺藍色</b>，點屋子外面的<b>天空</b>，再用<b>綠色</b>點最下面的<b>草地</b>！', hl: ['pal:#99d9ea', 'pal:#22b14c'],
        ...fillParts([part('sky', '天空', '淺藍色', LBL, houseR.sky, [[100, 80], [100, 300]]), part('grass', '草地', '綠色', GRN, box(10, 415, 780, 80), [[100, 460]])]) }
    ] });
  lesson({ id: 'c3b', ch: 3, icon: '💦', title: '小心漏出去！', goal: '知道填滿只能塗「封閉」的地方',
    start: g => { outline(g, gg => { gg.arc(400, 250, 130, 0.25, Math.PI * 2 - 0.05); }, 4); label(g, '這個圓有一個小缺口（右邊）', 400, 450, 16); },
    steps: [
      { say: '選<b>🪣 填滿</b>、<b>藍色</b>，在圓圈<b>裡面</b>點一下……', hl: ['tool:fill', 'pal:#00a2e8'], check: ev => ev.type === 'fill' && near(ev.color, BLU, 70) && U.dist([ev.x, ev.y], [400, 250]) < 125 && ev.ratio > 0.3 },
      { say: '哎呀！整張畫布都變藍色了 😱 因為圓圈有<b>缺口</b>，顏色就從缺口<b>漏出去</b>了。<br>先按 <b>↶ 復原</b>。', hl: ['undo'], check: ev => ev.type === 'undo' && !ev.empty },
      { say: '選✏️ 鉛筆、<b>黑色</b>，粗細大一點，把右邊的<b>缺口補起來</b>（粉紅圈的地方）。', hl: ['tool:pencil', 'pal:#000000'], guides: [G('oval', 499, 233, 60, 60)], check: ev => ev.type === 'stroke' && near(ev.color, BLK, 80) && U.dist(center(ev.box), [529, 263]) < 45 },
      { say: '再用<b>🪣 填滿、藍色</b>點圓圈裡面。這次沒有漏出去了吧！🎉<br><small>記住：要填色的地方，邊線一定要<b>完全接起來</b>。</small>', hl: ['tool:fill', 'pal:#00a2e8'], check: ev => ev.type === 'fill' && near(ev.color, BLU, 70) && U.dist([ev.x, ev.y], [400, 250]) < 125 && ev.ratio < 0.25 && ev.area > 20000, hint: '如果還是漏出去，表示缺口還沒補好，先復原，再把缺口補粗一點。' }
    ] });
  const sw = [['#6fc2b0', '薄荷綠'], ['#f4a3c0', '櫻花粉'], ['#b39ddb', '薰衣草紫']];
  lesson({ id: 'c3c', ch: 3, icon: '💉', title: '滴管吸色', goal: '用色彩選擇器吸出畫面上的顏色',
    start: g => { sw.forEach(([c, n], i) => { g.fillStyle = c; g.fillRect(110 + i * 220, 60, 140, 90); label(g, n, 180 + i * 220, 175, 16); }); outline(g, gg => { [0, 1, 2].forEach(i => { gg.moveTo(240 + i * 220, 320); gg.arc(180 + i * 220, 320, 60, 0, Math.PI * 2); }); }); label(g, '調色盤裡沒有這些顏色，要用滴管「吸」！', 400, 450, 16); },
    steps: sw.map(([c, n], i) => [
      { say: (i ? '' : '上面三個顏色，調色盤裡都找不到！點<b>💉 色彩選擇器</b>（滴管），') + `在<b>「${n}」</b>色塊上點一下，把顏色吸起來。`, hl: ['tool:picker'], check: ev => ev.type === 'pick' && near(ev.color, c, 25) },
      { say: `選<b>🪣 填滿</b>，把<b>下面第 ${i + 1} 個圓</b>塗成${n}。`, hl: ['tool:fill'], guides: [G('oval', 120 + i * 220, 260, 120, 120)], check: (ev, A) => fillAt(ev, box(130 + i * 220, 270, 100, 100), c, 25, A, [[180 + i * 220, 320]]) }
    ]).flat() });
  lesson({ id: 'c3d', ch: 3, icon: '🌈', title: '編輯色彩，調出自己的顏色', goal: '用「編輯色彩」做出獨一無二的顏色',
    start: g => { outline(g, gg => { gg.rect(100, 120, 260, 260); gg.moveTo(700, 250); gg.arc(570, 250, 130, 0, Math.PI * 2); }); },
    steps: [
      { say: '調色盤只有 20 個顏色，不夠用怎麼辦？點<b>🌈 編輯色彩</b>，在跳出來的色盤裡<b>挑一個調色盤沒有的顏色</b>（例如淡淡的湖水藍），按確定。', hl: ['editcolor'], check: ev => ev.type === 'editColor' && P.PALETTE.every(c => U.colorDist(c, ev.color) > 30) },
      { say: '你調的顏色會出現在調色盤旁邊（自訂色彩）。用<b>🪣 填滿</b>把<b>左邊的正方形</b>塗成這個顏色！', hl: ['tool:fill'], check: (ev, A) => fillAt(ev, box(110, 130, 240, 240), null, 0, A, [[230, 250]]) && P.PALETTE.every(c => U.colorDist(c, ev.color) > 30) },
      { say: '再調<b>另一個</b>自己的顏色，把<b>右邊的圓</b>塗起來。你是調色大師！🎨', hl: ['editcolor', 'tool:fill'], check: (ev, A, C) => fillAt(ev, box(470, 150, 200, 200), null, 0, A, [[570, 250]]) && P.PALETTE.every(c => U.colorDist(c, ev.color) > 30) }
    ] });

  // ══════════════ 第 4 章：基本形狀 ══════════════
  lesson({ id: 'c4a', ch: 4, icon: '⭕', title: '橢圓形和正圓', goal: '按住 Shift 畫出正正的圓',
    steps: [
      { say: '<b>「形狀」</b>區有好多圖形！點<b>⬭ 橢圓形</b>。', hl: ['shape:oval'], check: ev => isTool(ev, 'shape', 'oval') },
      { say: '從虛線的<b>左上角</b>按住，拉到<b>右下角</b>放開，畫出一個<b>橢圓</b>。<br>畫完後旁邊有藍色小方塊＝還可以修改；<b>在空白的地方點一下</b>就完成了。', guides: [G('oval', 80, 120, 300, 180)], check: ev => shapeOk(ev, 'oval', box(80, 120, 300, 180), 0.5), hint: '形狀要等「在別的地方點一下」才算畫好喔。' },
      { say: '這次<b>按住鍵盤的 Shift</b>（平板可以按左邊的 <b>⇧Shift</b> 按鈕）再拉，就會變成<b>正圓</b>！在右邊的虛線圓畫一個。', hl: ['shiftlock'], guides: [G('oval', 500, 110, 220, 220)], check: ev => shapeOk(ev, 'oval', box(500, 110, 220, 220), 0.45) && Math.abs(ev.w - ev.h) <= 3, hint: '先按住 Shift，再用滑鼠拉；放開滑鼠後才放開 Shift。' }
    ] });
  lesson({ id: 'c4b', ch: 4, icon: '⬜', title: '矩形、正方形、圓角矩形', goal: '三種方方的形狀',
    steps: [
      { say: '點<b>▭ 矩形</b>，沿著虛線畫一個<b>長方形</b>。畫完記得在空白處點一下。', hl: ['shape:rect'], guides: [G('rect', 60, 80, 260, 140)], check: ev => shapeOk(ev, 'rect', box(60, 80, 260, 140), 0.5) },
      { say: '還是矩形，這次<b>按住 Shift</b> 畫<b>正方形</b>。', hl: ['shape:rect', 'shiftlock'], guides: [G('rect', 420, 70, 180, 180)], check: ev => shapeOk(ev, 'rect', box(420, 70, 180, 180), 0.45) && Math.abs(ev.w - ev.h) <= 3 },
      { say: '換<b>▢ 圓角矩形</b>，畫在下面的虛線上。角是圓圓的，很適合畫按鈕和手機！', hl: ['shape:rrect'], guides: [G('rrect', 150, 300, 500, 150)], check: ev => shapeOk(ev, 'rrect', box(150, 300, 500, 150), 0.5) }
    ] });
  lesson({ id: 'c4c', ch: 4, icon: '🧡', title: '外框和填滿', goal: '形狀可以只有外框、只有顏色、或兩個都有',
    steps: [
      { say: '形狀的<b>外框</b>用<b>色彩 1</b>，裡面的<b>填滿</b>用<b>色彩 2</b>。<br>先把<b>「外框」改成「無」</b>，<b>「填滿」改成「純色」</b>。', hl: ['outmenu', 'fillmenu'], check: (ev, A) => A.state().outline === 'none' && A.state().fill === 'solid' && (ev.type === 'outline' || ev.type === 'fillMode') },
      { say: '點<b>「色彩2」</b>格子，選<b>金色</b>（填滿會用這個顏色）。', hl: ['slot:2', 'pal:#ffc90e'], check: ev => ev.type === 'color' && ev.slot === 2 && near(ev.color, GLD, 50) },
      { say: '選<b>☆ 五角星形</b>，畫一顆<b>沒有外框的金色星星</b>。', hl: ['shape:star5'], guides: [G('star5', 70, 90, 220, 220)], check: ev => shapeOk(ev, 'star5', box(70, 90, 220, 220), 0.45) && ev.outline === 'none' && ev.fill === 'solid' && near(ev.c2, GLD, 60) },
      { say: '把<b>外框改回「純色」</b>，粗細調到 <b>8</b> 左右。色彩 1 選<b>紅色</b>、色彩 2 選<b>粉紅色</b>，畫一個<b>♡ 愛心</b>：紅色外框、粉紅色裡面！', hl: ['outmenu', 'size', 'shape:heart'], guides: [G('heart', 440, 90, 260, 240)], check: ev => shapeOk(ev, 'heart', box(440, 90, 260, 240), 0.45) && ev.outline === 'solid' && ev.fill === 'solid' && near(ev.c1, RED, 70) && near(ev.c2, PNK, 70), hint: '色彩 1＝外框、色彩 2＝填滿。先點色彩1格子選紅色，再點色彩2格子選粉紅色。' }
    ] });
  lesson({ id: 'c4d', ch: 4, icon: '🔧', title: '畫完還能改：控制點', goal: '在蓋章之前改大小、搬位置、換顏色',
    steps: [
      { say: '選<b>⬡ 六邊形</b>，在左上角隨便畫一個。<b>先不要</b>在空白處點！', hl: ['shape:hex'], check: ev => ev.type === 'shapeDrawn' && ev.kind === 'hex' },
      { say: '看到旁邊的<b>藍色小方塊</b>了嗎？那是<b>控制點</b>。拉一拉<b>角落的控制點</b>，把六邊形變大。', check: ev => ev.type === 'shapeEdit' && ev.how === 'resize' },
      { say: '把滑鼠放在形狀<b>裡面</b>按住拖，可以<b>搬家</b>！把它搬到右邊的虛線框裡。', guides: [G('hex', 480, 150, 240, 200)], check: ev => ev.type === 'shapeEdit' && ev.how === 'move' },
      { say: '還沒蓋章前，換顏色、換粗細也會跟著變！點一個<b>喜歡的顏色</b>試試看。', check: ev => ev.type === 'color' },
      { say: '最後把它<b>對準虛線框</b>，在空白的地方點一下<b>蓋章</b>完成！<br><small>蓋章以後就不能再這樣改了（只能復原或用選取）。</small>', guides: [G('hex', 480, 150, 240, 200)], check: ev => shapeOk(ev, 'hex', box(480, 150, 240, 200), 0.45) }
    ] });
  lesson({ id: 'c4e', ch: 4, icon: '📏', title: '直線和 Shift', goal: '畫出水平、垂直、45 度的直線',
    steps: [
      { say: '點<b>╱ 直線</b>，從一個粉紅點拉到另一個粉紅點，畫一條<b>斜線</b>。', hl: ['shape:line'], guides: [GL([80, 420], [330, 120])], check: ev => lineOk(ev, [80, 420], [330, 120], 30) },
      { say: '按住 <b>Shift</b> 再拉，線會自動變成<b>水平、垂直或 45 度</b>，非常整齊！畫一條<b>水平線</b>。', hl: ['shiftlock'], guides: [GL([420, 120], [720, 120])], check: ev => ev.type === 'line' && Math.abs(Math.sin(ev.angle * Math.PI / 180)) < 0.02 && ev.len > 200 && Math.abs(ev.p0[1] - 120) < 30 },
      { say: '再按住 Shift 畫一條<b>垂直線</b>。', guides: [GL([570, 180], [570, 450])], check: ev => ev.type === 'line' && Math.abs(Math.cos(ev.angle * Math.PI / 180)) < 0.02 && ev.len > 180 },
      { say: '最後按住 Shift 畫一條 <b>45 度</b>的斜線。直線畫完一樣可以拉兩端的控制點調整喔！', guides: [GL([380, 450], [520, 310])], check: ev => ev.type === 'line' && Math.abs(Math.abs(Math.cos(ev.angle * Math.PI / 180)) - Math.SQRT1_2) < 0.02 && ev.len > 120 }
    ] });

  // ══════════════ 第 5 章：多邊形大師 ══════════════
  const triP = [[400, 80], [600, 400], [200, 400]];
  lesson({ id: 'c5a', ch: 5, icon: '🔺', title: '多邊形三步驟', goal: '拖第一條邊 → 點下一個點 → 回到起點',
    steps: [
      { say: '多邊形可以畫出<b>任何有角的形狀</b>！點形狀區的<b>⬠ 多邊形</b>。', hl: ['shape:polygon'], check: ev => isTool(ev, 'shape', 'polygon') },
      { say: '<b>① 按住</b>粉紅點 1，<b>拖到</b>點 2 再放開（第一條邊）。', guides: [GP(triP, { nums: true })], check: ev => ev.type === 'polyPoint' && ev.n >= 2 },
      { say: '<b>② 不用拖</b>，直接在點 3 <b>點一下</b>。', guides: [GP(triP, { nums: true })], check: ev => ev.type === 'polyPoint' && ev.n >= 3 },
      { say: '<b>③ 最後回到點 1 再點一下</b>（滑鼠靠近時會出現橘色圈圈），形狀就封閉了！然後在空白處點一下蓋章。', guides: [GP(triP, { nums: true })], check: ev => polyOk(ev, triP, 28), hint: '也可以在最後一個點「連點兩下」，或按 Enter，形狀會自動接回起點。' }
    ] });
  const boltP = [[330, 40], [500, 40], [430, 190], [540, 190], [300, 470], [370, 270], [260, 270]];
  lesson({ id: 'c5b', ch: 5, icon: '⚡', title: '很多個點：閃電', goal: '照著順序一個點一個點點',
    steps: [
      { say: '選<b>⬠ 多邊形</b>，把<b>填滿改成純色</b>、色彩 2 選<b>黃色</b>，外框黑色。', hl: ['shape:polygon', 'fillmenu', 'slot:2', 'pal:#fff200'], check: (ev, A) => A.state().fill === 'solid' && near(A.state().c2, YEL, 50) && A.state().tool === 'shape' && A.state().shape === 'polygon' },
      { say: '從<b>點 1 拖到點 2</b>，再照順序點 3、4、5、6、7，最後<b>回到點 1</b>。完成一道閃電！⚡', guides: [GP(boltP, { nums: true })], check: ev => polyOk(ev, boltP, 30) && ev.fill === 'solid', hint: '點錯了沒關係，直接按 ↶ 復原，再重畫一次。' }
    ] });
  const houseP = [[220, 430], [220, 230], [400, 80], [580, 230], [580, 430]];
  lesson({ id: 'c5c', ch: 5, icon: '🏠', title: 'Shift 讓邊又直又整齊', goal: '畫多邊形時按住 Shift，邊會對齊',
    steps: [
      { say: '畫多邊形時<b>按住 Shift</b>（或開啟左邊的 ⇧Shift），每條邊都會變成<b>水平、垂直或 45 度</b>。<br>選多邊形，打開 <b>Shift</b>。', hl: ['shape:polygon', 'shiftlock'], check: (ev, A) => A.state().tool === 'shape' && A.state().shape === 'polygon' && (ev.type === 'shiftlock' && ev.on || ev.type === 'tool') },
      { say: '照著點 1→2→3→4→5 畫出房子的外形，最後回到點 1。房子的牆會<b>直直的</b>！', guides: [GP(houseP, { nums: true })], check: ev => polyOk(ev, houseP, 34) },
      { say: '再用<b>多邊形</b>畫一個<b>門</b>（4 個點的長方形）在房子下面中間。畫完記得把 Shift 關掉。', guides: [GP([[360, 430], [360, 320], [440, 320], [440, 430]], { nums: true })], check: ev => polyOk(ev, [[360, 430], [360, 320], [440, 320], [440, 430]], 30) }
    ] });
  const mountP = [[40, 440], [180, 200], [280, 320], [420, 120], [560, 300], [650, 210], [760, 440]];
  const starP = U.shapePts('star5', 560, 40, 150, 150);
  lesson({ id: 'c5d', ch: 5, icon: '🏔️', title: '填滿的多邊形：高山和星星', goal: '用多邊形畫出有顏色的大形狀',
    steps: [
      { say: '選<b>多邊形</b>，<b>外框：無、填滿：純色</b>，色彩 2 選<b>綠色</b>。照著 1～7 點畫出<b>一整排高山</b>！', hl: ['shape:polygon', 'outmenu', 'fillmenu', 'pal:#22b14c'], guides: [GP(mountP, { nums: true })], check: ev => polyOk(ev, mountP, 34) && ev.fill === 'solid' && near(ev.c2, GRN, 70) },
      { say: '星星也可以用多邊形畫！色彩 2 換<b>金色</b>，照著 10 個點畫一顆星星。<br><small>（形狀區其實就有☆五角星形，但多邊形可以畫出任何你想要的星星！）</small>', hl: ['pal:#ffc90e'], guides: [GP(starP, { nums: true })], check: ev => polyOk(ev, starP, 26) && ev.fill === 'solid' }
    ] });

  const star1P = starOrd(400, 262, 215);
  lesson({ id: 'c5e', ch: 5, icon: '🌟', title: '一筆畫星星', goal: '5 個點「隔一個點連」，一筆畫出中間空心的星星',
    steps: [
      { say: '多邊形還有一個超酷的技巧：<b>一筆畫星星</b>！只要 5 個點，中間還會變成<b>空心</b>的。<br>先選<b>多邊形</b>，<b>填滿改成純色</b>，<b>色彩 2</b> 選<b>粉紅色</b>（外框想要藍色，就把色彩 1 換成藍色）。', hl: ['shape:polygon', 'fillmenu', 'slot:2', 'pal:#ffaec9'], check: (ev, A) => A.state().tool === 'shape' && A.state().shape === 'polygon' && A.state().fill === 'solid' && near(A.state().c2, PNK, 60) },
      { say: `<div class="pc-orderbox">${starOrderSvg()}<div><b>照著順序圖畫：</b><br>① 從<b>點 1</b> 按住，<b>拖到點 2</b> 放開（第一條邊）<br>② 再<b>點一下</b>點 3、點 4、點 5<br>③ 最後<b>回到點 1</b> 點一下，星星就封閉了！<br><small>祕訣：每次都<b>跳過旁邊的點</b>，連到「隔一個」的點。</small></div></div>`, guides: [GP(star1P, { nums: true })], check: ev => starOk(ev, star1P, 34) && ev.fill === 'solid', hint: '畫歪了沒關係，直接按 ↶ 復原再畫一次。點 1 在最上面，點 2 在右下，點 3 在左邊，點 4 在右邊，點 5 在左下。' },
      { say: '看！星星的<b>中間是空心的</b>（小畫家的多邊形填滿，線交叉的地方會空出來）。<br>最後用<b>🪣 填滿</b>：先點<b>色彩 1</b>、換成<b>金色</b>，再點一下<b>中間的五邊形</b>，就變成一顆實心星星！⭐', hl: ['tool:fill', 'slot:1', 'pal:#ffc90e'], check: ev => ev.type === 'fill' && near(ev.color, GLD, 70) && U.dist([ev.x, ev.y], [400, 270]) < 80 && ev.ratio < 0.2 }
    ] });

  // ══════════════ 第 6 章：曲線魔法 ══════════════
  const cC = [[150, 380], [150, 100], [650, 100], [650, 380]];
  lesson({ id: 'c6a', ch: 6, icon: '🌈', title: '曲線三步驟：C 形', goal: '先拉直線 → 拖一次彎 → 再點一下完成',
    steps: [
      { say: '曲線是小畫家最神奇的工具！點<b>∿ 曲線</b>，粗細調到 <b>8</b>。', hl: ['shape:curve', 'size'], check: ev => isTool(ev, 'shape', 'curve') },
      { say: '<b>① 先拉直線：</b>從左邊粉紅點按住，拖到右邊粉紅點放開。', guides: [GC(cC, { one: true })], check: ev => ev.type === 'curveLine' },
      { say: '<b>② 拖一次彎：</b>在線的中間按住，<b>往上拖到藍色的 ③</b> 再放開，線會像彩虹一樣彎起來！', guides: [GC(cC, { one: true })], check: ev => ev.type === 'curveBend' && ev.bends === 1 },
      { say: '<b>③ 完成：</b>在<b>同一個地方再點一下</b>（第二次彎曲），曲線就畫好了！', guides: [GC(cC, { one: true })], check: ev => curveOk(ev, cC, 30), hint: '曲線要「彎兩次」才會完成。如果只想彎一次，第二次就在原地點一下。' }
    ] });
  const sC = [[120, 250], [300, -20], [500, 520], [680, 250]];
  lesson({ id: 'c6b', ch: 6, icon: '🐍', title: 'S 形曲線：往兩邊彎', goal: '第一次往上彎、第二次往下彎',
    steps: [
      { say: '選<b>∿ 曲線</b>，從左邊的點拉一條直線到右邊的點。', hl: ['shape:curve'], guides: [GC(sC)], check: ev => ev.type === 'curveLine' },
      { say: '<b>第一次彎：</b>在左半邊按住，往<b>上</b>拖到藍色的 <b>③</b> 放開。', guides: [GC(sC)], check: ev => ev.type === 'curveBend' && ev.bends === 1 },
      { say: '<b>第二次彎：</b>在右半邊按住，往<b>下</b>拖到紫色的 <b>④</b> 放開，就變成一條 <b>S 形</b>的蛇！🐍', guides: [GC(sC)], check: ev => curveOk(ev, sC, 34) && ev.bends === 2, hint: '第一次拖的位置管左邊的彎、第二次管右邊的彎。拖得越遠，彎得越大。' }
    ] });
  const dropC = [[400, 430], [180, 140], [620, 140], [400, 430]];
  const loopC = [[150, 420], [700, 60], [100, 60], [650, 420]];
  lesson({ id: 'c6c', ch: 6, icon: '💧', title: '水滴和圈圈', goal: '把兩端拉在一起，再往外拖，變出封閉的形狀',
    steps: [
      { say: '曲線的祕密技巧：<b>起點和終點靠在一起</b>！選曲線，從粉紅點拉一條<b>很短很短</b>的線（幾乎原地）。', hl: ['shape:curve'], guides: [GC(dropC)], check: ev => ev.type === 'curveLine' },
      { say: '第一次彎往<b>左上</b>拖，第二次往<b>右上</b>拖，就變成一顆<b>倒過來的水滴</b>！💧', guides: [GC(dropC)], check: ev => ev.type === 'curve' && U.dist(ev.p0, ev.p3) < 50 && U.bboxPts(ev.pts).h > 150 && curveOk(ev, dropC, 40), hint: '兩次都要拖到離起點很遠的地方，水滴才會胖胖的。' },
      { say: '再挑戰<b>打一個圈</b>：從左下的點拉到右下的點，第一次往<b>右上</b>拖、第二次往<b>左上</b>拖（交叉！），線會繞出一個圈圈。', guides: [GC(loopC)], check: ev => curveOk(ev, loopC, 45) }
    ] });
  const w1 = [[80, 260], [140, 140], [220, 140], [280, 260]], w2 = [[280, 260], [340, 380], [420, 380], [480, 260]], w3 = [[480, 260], [540, 140], [620, 140], [680, 260]];
  lesson({ id: 'c6d', ch: 6, icon: '🌊', title: '波浪接龍', goal: '好幾條曲線頭尾接起來',
    steps: [
      { say: '一條曲線最多彎兩次，那長長的波浪怎麼辦？答案：<b>一段一段接起來</b>！<br>選曲線，先畫<b>第一段</b>（往上彎），第二次彎在原地點一下。', hl: ['shape:curve', 'size'], guides: [GC(w1, { one: true }), GC(w2, NK), GC(w3, NK)], check: ev => curveOk(ev, w1, 26) },
      { say: '第二段：從<b>上一段的終點</b>開始，這次往<b>下</b>彎。', guides: [GC(w1, NK), GC(w2, { one: true }), GC(w3, NK)], check: ev => curveOk(ev, w2, 26) },
      { say: '第三段再往上彎，一條<b>波浪</b>就完成了！🌊 頭尾要接好，看起來才像一條線。', guides: [GC(w1, NK), GC(w2, NK), GC(w3, { one: true })], check: ev => curveOk(ev, w3, 26) }
    ] });
  const hL = [[400, 430], [150, 250], [180, 60], [400, 160]], hR = [[400, 160], [620, 60], [650, 250], [400, 430]];
  lesson({ id: 'c6e', ch: 6, icon: '💖', title: '兩條曲線畫愛心', goal: '左半邊＋右半邊，再用填滿上色',
    steps: [
      { say: '用曲線畫一顆<b>愛心</b>！粗細 6、<b>紅色</b>。先畫<b>左半邊</b>：從 <b>① 起點</b>拉到 <b>② 終點</b>，再<b>第一次拖到 ③</b>、<b>第二次拖到 ④</b>，就彎成圓弧了。<br><small>不用跟虛線完全重疊，看起來差不多就過關！</small>', hl: ['shape:curve', 'pal:#ed1c24'], guides: [GC(hL), GC(hR, NK)], check: ev => curveOk(ev, hL, 32) },
      { say: '再畫<b>右半邊</b>：從 ① 拉到 ②，第一次拖到 ③、第二次拖到 ④。兩條線要接好！', guides: [GC(hL, NK), GC(hR)], check: ev => curveOk(ev, hR, 32) },
      { say: '用<b>🪣 填滿</b>、<b>粉紅色</b>點愛心裡面。如果漏出去了，就是線沒接好——復原後用鉛筆補一下！💖', hl: ['tool:fill', 'pal:#ffaec9'], check: ev => ev.type === 'fill' && near(ev.color, PNK, 70) && U.dist([ev.x, ev.y], [400, 260]) < 140 && ev.ratio < 0.3 && ev.area > 8000 }
    ] });
  const smile = [[300, 300], [340, 380], [460, 380], [500, 300]];
  lesson({ id: 'c6f', ch: 6, icon: '😊', title: '曲線笑臉', goal: '用曲線畫嘴巴、眉毛',
    start: g => { g.save(); g.fillStyle = '#ffe9a8'; g.strokeStyle = '#222'; g.lineWidth = 4; g.beginPath(); g.arc(400, 250, 190, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(330, 220, 18, 26, 0, 0, Math.PI * 2); g.ellipse(470, 220, 18, 26, 0, 0, Math.PI * 2); g.fill(); g.restore(); },
    steps: [
      { say: '這張臉還沒有嘴巴！選<b>曲線</b>、粗細 8，畫一個<b>微笑的嘴巴</b>（往下彎）。', hl: ['shape:curve'], guides: [GC(smile)], check: ev => curveOk(ev, smile, 30) },
      { say: '再用曲線畫<b>兩道眉毛</b>（往上彎的小弧線），一邊一條。', guides: [GC([[290, 170], [305, 140], [355, 140], [370, 165]]), GC([[430, 165], [445, 140], [495, 140], [510, 170]])],
        check: (ev, A, C) => { if (curveOk(ev, [[290, 170], [305, 140], [355, 140], [370, 165]], 30)) C.l = 1; if (curveOk(ev, [[430, 165], [445, 140], [495, 140], [510, 170]], 30)) C.r = 1; return C.l && C.r; } },
      { say: '最後選<b>橢圓形</b>（外框無、填滿粉紅），在兩邊畫<b>腮紅</b>。好可愛！😊', hl: ['shape:oval', 'outmenu', 'fillmenu'], guides: [G('oval', 245, 270, 60, 36), G('oval', 495, 270, 60, 36)], check: (ev, A, C) => { if (shapeOk(ev, 'oval', box(245, 270, 60, 36), 0.3)) C.a = 1; if (shapeOk(ev, 'oval', box(495, 270, 60, 36), 0.3)) C.b = 1; return C.a && C.b; } }
    ] });

  // ══════════════ 第 7 章：選取變身術 ══════════════
  lesson({ id: 'c7a', ch: 7, icon: '🍎', title: '選取：幫蘋果搬家', goal: '框起來 → 拖過去',
    start: g => { apple(g, 170, 270, 70); label(g, '把蘋果搬到右邊的盤子上', 400, 470, 16); g.save(); g.fillStyle = '#e8e8f0'; g.beginPath(); g.ellipse(600, 350, 130, 30, 0, 0, Math.PI * 2); g.fill(); g.restore(); },
    steps: [
      { say: '點最左邊的<b>⬚ 選取</b>。', hl: ['tool:rsel'], check: ev => isTool(ev, 'rsel') },
      { say: '從蘋果的<b>左上方</b>按住，拉到<b>右下方</b>，把整顆蘋果（連葉子）<b>框起來</b>。', guides: [GA(80, 160, 180, 190)], check: ev => ev.type === 'select' && ev.x < 110 && ev.y < 185 && ev.x + ev.w > 240 && ev.y + ev.h > 335, hint: '框要大一點，蘋果的葉子和梗也要框進去。' },
      { say: '把滑鼠放在<b>藍色虛線框裡面</b>，按住拖到右邊的盤子上方！', guides: [G('oval', 520, 230, 160, 130)], check: (ev, A) => ev.type === 'selMove' && ev.dx > 330 },
      { say: '在空白的地方點一下，蘋果就放好了！🍎 注意看：原來的地方會變成白色（色彩 2）。', check: ev => ev.type === 'selCommit' && ev.moved }
    ] });
  lesson({ id: 'c7b', ch: 7, icon: '🐟', title: '複製貼上：一群小魚', goal: 'Ctrl＋C、Ctrl＋V 變出好多隻',
    start: g => { g.fillStyle = '#d6f0ff'; g.fillRect(0, 0, 800, 500); fish(g, 150, 150, 1.2); },
    steps: [
      { say: '用<b>⬚ 選取</b>把小魚框起來。', hl: ['tool:rsel'], check: ev => ev.type === 'select' && ev.x < 90 && ev.x + ev.w > 200 && ev.y < 130 && ev.y + ev.h > 172 },
      { say: '點左上角的<b>「編輯」</b>，再選 <b>📄 複製</b>（或按 <b>Ctrl＋C</b>）。', hl: ['copy'], check: ev => ev.type === 'copy' },
      { say: '再點<b>「編輯」</b>，選 <b>📋 貼上</b>（或按 <b>Ctrl＋V</b>），會跑出一隻新的魚！把牠<b>拖到下面</b>去。', hl: ['paste'], check: (ev, A, C) => { if (ev.type === 'paste') C.p = (C.p || 0) + 1; return ev.type === 'selMove' && C.p >= 1; } },
      { say: '再<b>貼上兩次</b>，把新的魚拖到不同地方。變成一群小魚啦！🐟🐟🐟', hl: ['paste'], check: (ev, A, C) => { if (ev.type === 'paste') C.q = (C.q || 0) + 1; if (ev.type === 'selMove' && C.q >= 1) C.m = (C.m || 0) + 1; return C.q >= 2 && C.m >= 2; } }
    ] });
  lesson({ id: 'c7c', ch: 7, icon: '🫥', title: '透明選取：去掉白色方塊', goal: '搬東西時，白色背景不要跟著過去',
    start: g => { g.fillStyle = '#fff5b8'; g.fillRect(400, 0, 400, 500); starAt(g, 180, 240, 90, '#ff7f27', '#222'); label(g, '黃色的地方', 600, 470, 16, '#b0a050'); },
    steps: [
      { say: '用<b>⬚ 選取</b>把左邊的星星框起來，搬到右邊黃色的地方，然後在空白處點一下。', hl: ['tool:rsel'], check: ev => ev.type === 'selCommit' && ev.moved && ev.dx > 200 && !ev.transparent },
      { say: '咦？星星後面多了一塊<b>白色方塊</b>，好醜！先按<b>↶ 復原</b>，回到搬家前。', hl: ['undo'], check: (ev, A) => ev.type === 'undo' && A.pixel(180, 240) !== '#ffffff' && U.colorDist(A.pixel(600, 240), '#fff5b8') < 30 },
      { say: '點「選取」<b>下面的小箭頭</b>，選<b>◻️ 透明選取</b>。這樣選取時，<b>色彩 2（白色）的地方會變透明</b>。', hl: ['transp'], check: ev => ev.type === 'transp' && ev.on },
      { say: '再選取星星、搬到黃色的地方。這次沒有白色方塊了！✨', hl: ['tool:rsel'], check: ev => ev.type === 'selCommit' && ev.moved && ev.dx > 200 && ev.transparent },
      { say: '記得再點小箭頭，按一次<b>◻️ 透明選取</b>把它關掉，免得之後搞混。', hl: ['transp'], check: ev => ev.type === 'transp' && !ev.on }
    ] });
  lesson({ id: 'c7d', ch: 7, icon: '🔄', title: '旋轉和翻轉', goal: '讓選取的東西轉方向、左右顛倒',
    start: g => { g.save(); g.fillStyle = '#00a2e8'; const pts = U.shapePts('arrR', 80, 160, 220, 140); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); g.restore(); fish(g, 600, 230, 1.6, '#a349a4'); label(g, '箭頭', 190, 340, 16); label(g, '小魚往右游', 600, 330, 16); },
    steps: [
      { say: '用<b>⬚ 選取</b>把<b>藍色箭頭</b>框起來。', hl: ['tool:rsel'], check: ev => ev.type === 'select' && ev.x < 100 && ev.x + ev.w > 280 && ev.y < 175 && ev.y + ev.h > 285 },
      { say: '點<b>「影像」區的 🔄 旋轉</b>，選<b>「向左旋轉 90°」</b>，箭頭就朝上了！', hl: ['rotmenu'], check: ev => ev.type === 'rotate' && ev.op === 'rot:-90' && ev.onSel },
      { say: '在空白處點一下放好。再用選取把<b>紫色小魚</b>框起來。', hl: ['tool:rsel'], check: ev => ev.type === 'select' && ev.x > 450 && ev.x < 520 && ev.x + ev.w > 670 },
      { say: '點 <b>🪞 翻轉 →「水平翻轉」</b>，小魚就掉頭往左游了！🐟', hl: ['flipmenu'], check: ev => ev.type === 'flip' && ev.op === 'flip:h' && ev.onSel }
    ] });
  lesson({ id: 'c7e', ch: 7, icon: '↔️', title: '調整大小與傾斜', goal: '把選取的東西放大、縮小、斜斜的',
    start: g => { starAt(g, 160, 200, 60, '#ffc90e', '#222'); g.save(); g.font = 'bold 48px "Microsoft JhengHei"'; g.fillStyle = '#3f48cc'; g.fillText('加油！', 470, 230); g.restore(); },
    steps: [
      { say: '用選取把<b>星星</b>框起來，點<b>「影像」區的 ↔️ 調整大小與傾斜</b>，把水平和垂直都改成 <b>200%</b>，按確定。', hl: ['tool:rsel', 'resize'], check: ev => ev.type === 'resize' && ev.onSel && ev.ph >= 180 && ev.pv >= 180 },
      { say: '星星變兩倍大了！也可以直接<b>拉選取框角落的控制點</b>改大小。在空白處點一下放好。', check: ev => ev.type === 'selCommit' },
      { say: '把<b>「加油！」</b>三個字框起來，打開調整大小與傾斜，<b>水平傾斜 20 度</b>，字就斜斜的像在跑步！🏃', hl: ['resize'], check: ev => ev.type === 'resize' && ev.onSel && ev.sh !== 0 }
    ] });
  lesson({ id: 'c7f', ch: 7, icon: '✍️', title: '任意形狀選取和裁剪', goal: '沿著形狀選取、把圖剪成需要的大小',
    start: g => { g.fillStyle = '#e9f7e1'; g.fillRect(0, 0, 800, 500); g.save(); g.fillStyle = '#ff7fa8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(160 + Math.cos(i * Math.PI / 3) * 34, 180 + Math.sin(i * Math.PI / 3) * 34, 26, 18, i * Math.PI / 3, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#ffc90e'; g.beginPath(); g.arc(160, 180, 20, 0, Math.PI * 2); g.fill(); g.restore(); fish(g, 560, 330, 1.3, '#00a2e8'); },
    steps: [
      { say: '點「選取」<b>下面的小箭頭</b>，選<b>✍️⬚ 任意形狀</b>，按住沿著<b>花朵的外圍畫一圈</b>（像用剪刀剪下來）。', hl: ['tool:fsel'], check: ev => ev.type === 'select' && ev.free && ev.x < 120 && ev.x + ev.w > 200 },
      { say: '把花朵拖到別的地方放好。任意形狀選取只會帶走圈起來的部分喔！🌸', check: ev => ev.type === 'selCommit' && ev.moved },
      { say: '換<b>⬚ 矩形選取</b>，只框住<b>小魚</b>的範圍。', hl: ['tool:rsel'], check: ev => ev.type === 'select' && !ev.free && ev.x > 440 && ev.x + ev.w > 640 },
      { say: '按<b>「影像」區的 ✂️ 裁剪</b>，整張圖就只剩下小魚那一塊！（畫布變小了，看看下面的大小）', hl: ['crop'], check: ev => ev.type === 'crop' && ev.ok }
    ] });

  // ══════════════ 第 8 章：文字與放大鏡 ══════════════
  lesson({ id: 'c8a', ch: 8, icon: '🅰️', title: '文字工具', goal: '在畫面上寫字、換字型大小顏色',
    start: g => { g.save(); g.fillStyle = '#fff0f6'; g.fillRect(60, 60, 680, 380); g.strokeStyle = '#ff8fb6'; g.lineWidth = 6; g.strokeRect(60, 60, 680, 380); g.restore(); label(g, '我的小卡片', 400, 110, 26, '#d0628a'); },
    steps: [
      { say: '點<b>🅰️ 文字</b>，上面會多一排<b>文字工具列</b>（字型、大小、B、I、U）。', hl: ['tool:text'], check: ev => isTool(ev, 'text') },
      { say: '先在文字工具列把<b>大小改成 48</b>，色彩選<b>紫色</b>。', hl: ['pal:#a349a4'], check: (ev, A) => ev.type === 'fsize' && ev.size >= 36 || (ev.type === 'color' && near(ev.color, PUR, 60)) },
      { say: '在卡片中間點一下，打出<b>「我愛畫畫」</b>，再按<b>✔ 完成文字</b>（或在別的地方點一下）。', guides: [GA(160, 200, 480, 120)], check: ev => ev.type === 'text' && /畫/.test(ev.text) && ev.size >= 36, hint: '如果打不出中文，切換輸入法再試試；打英文也可以，只要有「畫」這個字。' }
    ] });
  lesson({ id: 'c8b', ch: 8, icon: '🔠', title: '文字變變變', goal: '粗體、斜體、底線、背景色',
    start: g => { g.fillStyle = '#d6f0ff'; g.fillRect(0, 0, 800, 500); },
    steps: [
      { say: '選<b>🅰️ 文字</b>，按下 <b>B（粗體）</b>和 <b>U（底線）</b>，在左上角寫<b>「汪汪」</b>。', hl: ['tool:text', 'tb:bold', 'tb:underline'], check: ev => ev.type === 'text' && ev.bold && ev.underline },
      { say: '關掉粗體、底線，按 <b>I（斜體）</b>，寫一句你喜歡的話。', hl: ['tb:italic'], check: ev => ev.type === 'text' && ev.italic && !ev.bold },
      { say: '把<b>背景</b>改成<b>「不透明」</b>，色彩 2 選<b>黃色</b>，再寫一行字：字的後面會有<b>黃色的底</b>，像便利貼一樣！', hl: ['tb:bg', 'slot:2'], check: ev => ev.type === 'text' && ev.bg }
    ] });
  lesson({ id: 'c8c', ch: 8, icon: '🔍', title: '放大鏡找祕密', goal: '放大看細節、畫細細的地方',
    start: g => { g.fillStyle = '#f4fbef'; g.fillRect(0, 0, 800, 500); g.save(); g.font = '7px sans-serif'; g.fillStyle = '#666'; g.fillText('汪汪最棒', 612, 402); g.fillStyle = '#ed1c24'; g.beginPath(); g.arc(200, 120, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = '#000'; g.fillRect(199, 116, 2, 8); g.restore(); label(g, '畫布上藏著一隻小瓢蟲和一行很小的字……', 400, 470, 16); },
    steps: [
      { say: '點<b>🔍 放大鏡</b>，在畫布<b>右下方</b>點一下（左鍵放大），再點一次放得更大。', hl: ['tool:zoom'], check: (ev, A) => ev.type === 'zoom' && ev.zoom >= 3 },
      { say: '找到那行很小的字了嗎？下面也可以用<b>＋ －</b>和<b>「符合視窗」</b>調整。現在按<b>「符合視窗」</b>回到一般大小。', hl: ['zoomfit'], check: ev => ev.type === 'zoom' && ev.zoom <= 1.5 },
      { say: '左上方有一隻<b>小瓢蟲</b> 🐞！用放大鏡放大到 <b>200% 以上</b>，再用<b>鉛筆</b>（粗細小一點）在牠旁邊畫一個小圈圈。放大以後畫細細的地方很好畫！', hl: ['tool:zoom', 'tool:pencil'], check: (ev, A) => ev.type === 'stroke' && A.state().zoom >= 2 && U.dist(center(ev.box), [200, 120]) < 40 }
    ] });

  // ══════════════ 第 9 章：圖層魔法 ══════════════
  lesson({ id: 'c9a', ch: 9, icon: '📚', title: '新增圖層，畫在上面一層', goal: '每一層像一張透明投影片',
    start: g => { const gr = g.createLinearGradient(0, 0, 0, 500); gr.addColorStop(0, '#9ed8ff'); gr.addColorStop(1, '#e6f7ff'); g.fillStyle = gr; g.fillRect(0, 0, 800, 380); g.fillStyle = '#8fd16a'; g.fillRect(0, 380, 800, 120); },
    steps: [
      { say: '圖層就像一疊<b>透明的投影片</b>，每一張可以分開畫。點右上方的<b>📚 圖層</b>打開圖層面板。', hl: ['layers'], check: ev => ev.type === 'layersPanel' && ev.open },
      { say: '按<b>「＋ 新增」</b>，多一張新的透明圖層（藍色框框＝現在畫在這一層）。', hl: ['ly:add'], check: ev => ev.type === 'layerAdd' },
      { say: '在新圖層上，用<b>橢圓形（填滿：純色、色彩 2 橘色）</b>畫一個<b>太陽</b>。', hl: ['shape:oval', 'fillmenu'], guides: [G('oval', 580, 50, 140, 140)], check: ev => ev.type === 'shape' && ev.kind === 'oval' && ev.layer > 0 },
      { say: '按太陽那一層的<b>👁️ 眼睛</b>，太陽就<b>藏起來</b>了！背景完全沒受影響。再按一次讓它出現。', check: (ev, A, C) => { if (ev.type === 'layerEye' && !ev.visible) C.h = 1; return C.h && ev.type === 'layerEye' && ev.visible; } }
    ] });
  lesson({ id: 'c9b', ch: 9, icon: '🥞', title: '圖層的上下順序', goal: '上面的圖層會蓋住下面的',
    steps: [
      { say: '打開<b>📚 圖層</b>，<b>新增</b>一個圖層，在上面用<b>橢圓形（填滿純色、黃色）</b>畫一個大圓。', hl: ['layers', 'ly:add', 'shape:oval'], guides: [G('oval', 200, 100, 260, 260)], check: ev => ev.type === 'shape' && ev.kind === 'oval' && ev.layer >= 1 && ev.fill === 'solid' },
      { say: '再<b>新增</b>一個圖層，用<b>矩形（填滿純色、藍色）</b>畫一個長方形，<b>壓在圓的上面</b>。', hl: ['ly:add', 'shape:rect'], guides: [G('rect', 330, 180, 300, 200)], check: (ev, A) => ev.type === 'shape' && ev.kind === 'rect' && ev.layer >= 2 && ev.fill === 'solid' },
      { say: '現在藍色長方形蓋住了黃色的圓。選著長方形那一層，按<b>「⬇️ 下移」</b>，看看發生什麼事！', hl: ['ly:down'], check: ev => ev.type === 'layerMove' && ev.dir === 'down' },
      { say: '黃色的圓跑到上面了！🎉 最上面的圖層永遠蓋住下面的。最後按<b>「⤵️ 合併」</b>把它跟下面那層合在一起試試。', hl: ['ly:merge'], check: ev => ev.type === 'layerMerge' }
    ] });
  lesson({ id: 'c9c', ch: 9, icon: '🧹', title: '在圖層上擦，不會擦到背景', goal: '分圖層畫，修改更安全',
    start: g => { g.fillStyle = '#ffd6e8'; g.fillRect(0, 0, 800, 500); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ffb3d1'; g.beginPath(); g.arc(20 + (i * 97) % 780, 20 + (i * 53) % 460, 10, 0, Math.PI * 2); g.fill(); } },
    steps: [
      { say: '背景有漂亮的點點。打開<b>📚 圖層</b>，<b>新增</b>一個圖層，用<b>筆刷</b>（粗一點、紫色）在中間寫一個大大的名字或畫一隻動物。', hl: ['layers', 'ly:add', 'brushmenu'], check: ev => ev.type === 'stroke' && ev.layer >= 1 && ev.len > 150 },
      { say: '選<b>🧽 橡皮擦</b>，在剛才畫的線上擦一擦。看！擦掉的地方<b>露出背景的點點</b>，背景一點都沒被擦掉！', hl: ['tool:eraser'], check: (ev, A) => ev.type === 'stroke' && ev.tool === 'eraser' && ev.layer >= 1 },
      { say: '如果在<b>背景圖層</b>上擦，會變成白色（色彩 2）。點面板最下面的<b>「背景」</b>圖層，擦一下比比看。<br><small>所以：重要的背景放在下面一層，修改上面的就不怕弄壞了！</small>', check: ev => ev.type === 'stroke' && ev.tool === 'eraser' && ev.layer === 0 }
    ] });

  // ══════════════ 第 10 章：綜合挑戰 ══════════════
  const PRJ_FREE = { say: '主要的部分完成了！🎉 現在<b>自由裝飾</b>：加顏色、加圖案、寫上名字都可以。<br>畫好了按右邊的<b>「🎉 完成作品」</b>。', free: true, check: () => false };
  lesson({ id: 'p1', ch: 10, icon: '⛄', title: '雪人', goal: '正圓、填滿、多邊形、直線、矩形',
    steps: [
      { say: '先畫背景：<b>🪣 填滿</b>、<b>淺藍色</b>，點一下畫布，變成冬天的天空。', hl: ['tool:fill', 'pal:#99d9ea'], check: ev => ev.type === 'fill' && near(ev.color, LBL, 70) && ev.ratio > 0.5 },
      { say: '雪人的身體：<b>橢圓形</b>、按住 <b>Shift</b>、<b>填滿純色＋色彩 2 白色</b>，畫一個<b>大正圓</b>。', hl: ['shape:oval', 'shiftlock', 'fillmenu'], guides: [G('oval', 290, 240, 220, 220)], check: ev => shapeOk(ev, 'oval', box(290, 240, 220, 220), 0.4) && ev.fill === 'solid' && Math.abs(ev.w - ev.h) <= 4 },
      { say: '在上面再畫一個<b>小一點的正圓</b>當頭。', guides: [G('oval', 325, 100, 150, 150)], check: ev => shapeOk(ev, 'oval', box(325, 100, 150, 150), 0.4) && Math.abs(ev.w - ev.h) <= 4 },
      { say: '帽子：<b>矩形</b>、填滿<b>黑色</b>（色彩 2 選黑），畫一個高高的帽子和一條帽沿。', hl: ['shape:rect'], guides: [G('rect', 345, 40, 110, 70), G('rect', 315, 104, 170, 16)], check: (ev, A, C) => { if (shapeOk(ev, 'rect', box(345, 40, 110, 70), 0.35)) C.a = 1; if (shapeOk(ev, 'rect', box(315, 104, 170, 16), 0.25)) C.b = 1; return C.a && C.b; } },
      { say: '鼻子：<b>多邊形</b>、填滿<b>橘色</b>，畫一根三角形的<b>紅蘿蔔</b>（3 個點）。', hl: ['shape:polygon', 'pal:#ff7f27'], guides: [GP([[395, 165], [395, 190], [460, 182]], { nums: true })], check: ev => polyOk(ev, [[395, 165], [395, 190], [460, 182]], 24) },
      { say: '手臂：<b>直線</b>、<b>咖啡色</b>、粗細 8，從身體兩邊各畫一根樹枝。', hl: ['shape:line', 'pal:#b97a57'], guides: [GL([300, 320], [180, 230]), GL([500, 320], [620, 230])], check: (ev, A, C) => { if (lineOk(ev, [300, 320], [180, 230], 40)) C.l = 1; if (lineOk(ev, [500, 320], [620, 230], 40)) C.r = 1; return C.l && C.r; } },
      { say: '眼睛和釦子：<b>橢圓形（填滿黑色）</b>小小的圓，畫 2 個眼睛、3 顆釦子。', hl: ['shape:oval'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'oval' && ev.w < 40 && ev.fill === 'solid') C.n = (C.n || 0) + 1; return C.n >= 5; } },
      PRJ_FREE
    ] });
  lesson({ id: 'p2', ch: 10, icon: '🏡', title: '房子和太陽', goal: '多邊形、矩形、Shift 直線、填滿、雲朵',
    steps: [
      { say: '用<b>多邊形</b>（開 Shift）照著點畫出<b>房子的外形</b>。', hl: ['shape:polygon', 'shiftlock'], guides: [GP(houseP, { nums: true })], check: ev => polyOk(ev, houseP, 34) },
      { say: '用<b>直線＋Shift</b> 在屋頂下面畫一條橫線，把<b>屋頂</b>和<b>牆壁</b>分開（這樣才能分開填色）。', hl: ['shape:line', 'shiftlock'], guides: [GL([220, 230], [580, 230])], check: ev => lineOk(ev, [220, 230], [580, 230], 26) },
      { say: '用<b>矩形</b>畫一扇<b>門</b>和一扇<b>窗戶</b>。', hl: ['shape:rect'], guides: [G('rect', 360, 330, 80, 100), G('rect', 260, 260, 80, 70)], check: (ev, A, C) => { if (shapeOk(ev, 'rect', box(360, 330, 80, 100), 0.35)) C.d = 1; if (shapeOk(ev, 'rect', box(260, 260, 80, 70), 0.35)) C.w = 1; return C.d && C.w; } },
      { say: '窗戶加十字：<b>直線＋Shift</b>，畫一條橫線、一條直線。', hl: ['shape:line', 'shiftlock'], guides: [GL([260, 295], [340, 295]), GL([300, 260], [300, 330])], check: (ev, A, C) => { if (lineOk(ev, [260, 295], [340, 295], 22)) C.h = 1; if (lineOk(ev, [300, 260], [300, 330], 22)) C.v = 1; return C.h && C.v; } },
      { say: '<b>🪣 填滿</b>上色：屋頂紅色、牆壁黃色、門咖啡色。', hl: ['tool:fill'], ...fillParts([part('r', '屋頂', '紅色', RED, box(330, 150, 140, 70), [[400, 170]]), part('y', '牆壁', '黃色', YEL, box(450, 260, 120, 160), [[510, 330], [290, 390]]), part('b', '門', '咖啡色', BRN, box(365, 335, 70, 90), [[400, 380]])]) },
      { say: '右上角畫<b>太陽</b>：橢圓形＋Shift、填滿橘色。再用<b>直線</b>畫幾條光芒。', hl: ['shape:oval', 'shape:line'], guides: [G('oval', 640, 40, 100, 100)], check: (ev, A, C) => { if (shapeOk(ev, 'oval', box(640, 40, 100, 100), 0.35)) C.s = 1; if (ev.type === 'line' && ev.p0[0] > 560) C.n = (C.n || 0) + 1; return C.s && C.n >= 3; } },
      { say: '天空加一朵雲：<b>雲朵圖說文字</b>形狀（外框無、填滿白色），或用好幾個橢圓疊成雲。', hl: ['shape:callC', 'shape:oval'], check: ev => ev.type === 'shape' && (ev.kind === 'callC' || ev.kind === 'oval') && ev.y < 200 && ev.x < 560 },
      PRJ_FREE
    ] });
  const weed = [[120, 480], [60, 380], [180, 300], [110, 200]];
  lesson({ id: 'p3', ch: 10, icon: '🐠', title: '海底世界', goal: '填滿、橢圓、多邊形尾巴、複製貼上泡泡、S 形海草',
    steps: [
      { say: '<b>🪣 填滿</b>、<b>藍色</b>點一下畫布，變成大海！', hl: ['tool:fill', 'pal:#00a2e8'], check: ev => ev.type === 'fill' && near(ev.color, BLU, 70) && ev.ratio > 0.5 },
      { say: '魚的身體：<b>橢圓形</b>、填滿<b>橘色</b>。', hl: ['shape:oval', 'pal:#ff7f27'], guides: [G('oval', 330, 180, 220, 130)], check: ev => shapeOk(ev, 'oval', box(330, 180, 220, 130), 0.4) },
      { say: '魚尾巴：<b>多邊形</b>畫一個三角形，接在身體左邊。', hl: ['shape:polygon'], guides: [GP([[340, 245], [250, 180], [250, 310]], { nums: true })], check: ev => polyOk(ev, [[340, 245], [250, 180], [250, 310]], 28) },
      { say: '眼睛：白色正圓＋黑色小正圓。', hl: ['shape:oval'], guides: [G('oval', 480, 210, 34, 34)], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'oval' && U.dist(center(ev), [497, 227]) < 30 && ev.w < 50) C.n = (C.n || 0) + 1; return C.n >= 2; } },
      { say: '泡泡：畫一個<b>正圓泡泡</b>（外框白色、不填滿），用<b>選取＋複製貼上</b>變出 3 個以上！', hl: ['tool:rsel', 'copy', 'paste'], check: (ev, A, C) => { if (ev.type === 'paste') C.p = (C.p || 0) + 1; return C.p >= 2; } },
      { say: '海草：<b>曲線</b>、<b>綠色</b>、粗細 12，畫一條 <b>S 形</b>的海草（第一次往左彎、第二次往右彎）。', hl: ['shape:curve', 'pal:#22b14c'], guides: [GC(weed)], check: ev => curveOk(ev, weed, 40) },
      { say: '海底的沙：<b>蠟筆</b>、<b>米色</b>，在最下面塗一塗。', hl: ['brushmenu', 'pal:#efe4b0'], check: ev => ev.type === 'stroke' && ev.brush === 'crayon' && ev.box.y > 380 },
      PRJ_FREE
    ] });
  const stem = [[400, 470], [360, 400], [440, 330], [400, 250]], leaf = [[400, 400], [560, 340], [480, 440], [400, 400]];
  lesson({ id: 'p4', ch: 10, icon: '🌷', title: '花園', goal: '複製＋旋轉花瓣、曲線花莖、水滴葉子',
    steps: [
      { say: '花瓣：<b>橢圓形</b>、填滿<b>粉紅色</b>，在花心的上面畫一片<b>直直的花瓣</b>。', hl: ['shape:oval', 'pal:#ffaec9'], guides: [G('oval', 375, 70, 50, 100)], check: ev => shapeOk(ev, 'oval', box(375, 70, 50, 100), 0.35) },
      { say: '用<b>選取</b>框住花瓣 → <b>複製 → 貼上</b> → <b>🔄 旋轉 90°</b>，拖到花心的右邊。', hl: ['tool:rsel', 'copy', 'paste', 'rotmenu'], check: (ev, A, C) => { if (ev.type === 'paste') C.p = 1; return C.p && ev.type === 'rotate' && ev.onSel; } },
      { say: '再貼上、旋轉，把<b>下面、左邊</b>的花瓣也補齊（至少 4 片）。', hl: ['paste', 'rotmenu'], check: (ev, A, C) => { if (ev.type === 'paste') C.q = (C.q || 0) + 1; return C.q >= 2 && ev.type === 'selCommit'; } },
      { say: '花心：<b>正圓</b>、填滿<b>金色</b>，畫在中間。', hl: ['shape:oval', 'pal:#ffc90e'], guides: [G('oval', 370, 165, 60, 60)], check: ev => shapeOk(ev, 'oval', box(370, 165, 60, 60), 0.3) },
      { say: '花莖：<b>曲線</b>、<b>綠色</b>、粗細 10，畫一條<b>微微 S 形</b>的花莖。', hl: ['shape:curve', 'pal:#22b14c'], guides: [GC(stem)], check: ev => curveOk(ev, stem, 36) },
      { say: '葉子：用曲線的<b>水滴技巧</b>（起點和終點同一點，往外拖兩次）畫一片葉子，再用<b>填滿</b>塗綠色。', hl: ['shape:curve', 'tool:fill'], guides: [GC(leaf)], check: (ev, A, C) => { if (ev.type === 'curve' && U.dist(ev.p0, ev.p3) < 50) C.l = 1; return C.l && ev.type === 'fill' && near(ev.color, GRN, 80) && ev.ratio < 0.2; } },
      PRJ_FREE
    ] });
  lesson({ id: 'p5', ch: 10, icon: '🎂', title: '生日卡片', goal: '圓角矩形、填滿、曲線火焰、文字、愛心',
    start: g => { g.fillStyle = '#fff6fb'; g.fillRect(0, 0, 800, 500); },
    steps: [
      { say: '蛋糕底層：<b>圓角矩形</b>、填滿<b>咖啡色</b>。', hl: ['shape:rrect', 'pal:#b97a57'], guides: [G('rrect', 220, 320, 360, 120)], check: ev => shapeOk(ev, 'rrect', box(220, 320, 360, 120), 0.4) },
      { say: '蛋糕上層：<b>圓角矩形</b>、填滿<b>粉紅色</b>，疊在上面。', hl: ['pal:#ffaec9'], guides: [G('rrect', 270, 230, 260, 100)], check: ev => shapeOk(ev, ['rrect', 'rect'], box(270, 230, 260, 100), 0.4) },
      { say: '蠟燭：<b>矩形</b>、填滿<b>淺藍色</b>，畫 3 根（可以畫一根再複製貼上！）。', hl: ['shape:rect', 'copy', 'paste'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'rect' && ev.h > ev.w * 1.5 && ev.y + ev.h < 250) C.n = (C.n || 0) + 1; if (ev.type === 'paste') C.n = (C.n || 0) + 1; return C.n >= 3; } },
      { say: '火焰：<b>曲線的水滴技巧</b>，在蠟燭上面畫小火焰，用<b>填滿</b>塗<b>橘色或金色</b>。', hl: ['shape:curve', 'tool:fill'], check: (ev, A, C) => { if (ev.type === 'curve' && U.dist(ev.p0, ev.p3) < 40 && ev.pts[0][1] < 240) C.f = 1; return C.f && ev.type === 'fill' && (near(ev.color, ORG, 80) || near(ev.color, GLD, 80) || near(ev.color, YEL, 80)); } },
      { say: '<b>🅰️ 文字</b>：大小 48、粗體，在上面寫<b>「生日快樂」</b>。', hl: ['tool:text', 'tb:bold'], check: ev => ev.type === 'text' && /生日|快樂|Happy|HAPPY|happy/.test(ev.text) && ev.size >= 36 },
      { say: '加幾顆<b>♡ 愛心</b>形狀（填滿紅色）在旁邊裝飾！', hl: ['shape:heart'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'heart') C.h = (C.h || 0) + 1; return C.h >= 2; } },
      PRJ_FREE
    ] });
  lesson({ id: 'p6', ch: 10, icon: '🚀', title: '星空火箭', goal: '深色背景、星星複製、多邊形、筆刷火焰、行星光環',
    steps: [
      { say: '<b>🪣 填滿</b>、<b>靛藍色</b>，把畫布變成夜空。', hl: ['tool:fill', 'pal:#3f48cc'], check: ev => ev.type === 'fill' && near(ev.color, NAVY, 70) && ev.ratio > 0.5 },
      { say: '<b>☆ 五角星形</b>（外框無、填滿黃色）畫一顆小星星，再用<b>選取 → 複製 → 貼上</b>，灑滿整片天空（至少 3 次貼上）。<br><small>記得開<b>透明選取</b>，星星才不會帶著方塊喔！</small>', hl: ['shape:star5', 'transp', 'paste'], check: (ev, A, C) => { if (ev.type === 'paste') C.p = (C.p || 0) + 1; return C.p >= 3; } },
      { say: '火箭身體：<b>圓角矩形</b>、填滿<b>白色</b>（直直的長方形）。', hl: ['shape:rrect'], guides: [G('rrect', 350, 150, 100, 220)], check: ev => shapeOk(ev, ['rrect', 'rect'], box(350, 150, 100, 220), 0.4) },
      { say: '火箭頭：<b>多邊形</b>三角形、填滿<b>紅色</b>。', hl: ['shape:polygon', 'pal:#ed1c24'], guides: [GP([[350, 155], [400, 60], [450, 155]], { nums: true })], check: ev => polyOk(ev, [[350, 155], [400, 60], [450, 155]], 28) },
      { say: '窗戶：正圓、填滿<b>淺藍色</b>。', hl: ['shape:oval', 'pal:#99d9ea'], guides: [G('oval', 370, 190, 60, 60)], check: ev => shapeOk(ev, 'oval', box(370, 190, 60, 60), 0.3) },
      { say: '火焰：用<b>油畫筆刷</b>或<b>噴槍</b>，橘色和黃色在火箭下面畫噴出來的火！🔥', hl: ['brushmenu'], check: ev => ev.type === 'stroke' && (ev.brush === 'oil' || ev.brush === 'air') && ev.box.y > 340 },
      { say: '左上角畫一顆<b>行星</b>（正圓填紫色），再用<b>曲線</b>畫一圈<b>光環</b>（從左拉到右，往下彎）。', hl: ['shape:oval', 'shape:curve'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'oval' && ev.x < 300 && ev.y < 250) C.o = 1; if (ev.type === 'curve' && ev.p0[0] < 320) C.c = 1; return C.o && C.c; } },
      PRJ_FREE
    ] });
  lesson({ id: 'p7', ch: 10, icon: '🤖', title: '機器人（用圖層）', goal: '圖層分工、矩形、翻轉複製、曲線嘴巴',
    steps: [
      { say: '這次用<b>圖層</b>來畫！打開<b>📚 圖層</b>，<b>新增</b>一個圖層，在上面畫機器人的<b>身體</b>（矩形，填滿灰色）。', hl: ['layers', 'ly:add', 'shape:rect'], guides: [G('rect', 310, 220, 180, 170)], check: ev => ev.type === 'shape' && ['rect', 'rrect'].includes(ev.kind) && ev.layer >= 1 && IOU(ev, box(310, 220, 180, 170)) > 0.35 },
      { say: '頭：<b>圓角矩形</b>，畫在身體上面。', hl: ['shape:rrect'], guides: [G('rrect', 330, 90, 140, 120)], check: ev => shapeOk(ev, ['rrect', 'rect'], box(330, 90, 140, 120), 0.4) },
      { say: '天線：<b>直線＋Shift</b> 往上畫，頂端加一個<b>小正圓</b>。', hl: ['shape:line', 'shape:oval'], check: (ev, A, C) => { if (ev.type === 'line' && Math.abs(Math.cos(ev.angle * Math.PI / 180)) < 0.05 && Math.min(ev.p0[1], ev.p1[1]) < 100) C.l = 1; if (ev.type === 'shape' && ev.kind === 'oval' && ev.y < 80) C.o = 1; return C.l && C.o; } },
      { say: '<b>再新增一個圖層</b>畫臉：兩個眼睛（正圓）、<b>曲線</b>畫微笑的嘴巴。', hl: ['ly:add', 'shape:curve'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'oval' && ev.layer >= 2) C.e = (C.e || 0) + 1; if (ev.type === 'curve' && ev.layer >= 2) C.m = 1; return C.e >= 2 && C.m; } },
      { say: '手臂：回到身體那一層，畫<b>左手</b>（矩形），然後<b>選取 → 複製 → 貼上 → 水平翻轉</b>，拖到右邊變成右手！', hl: ['tool:rsel', 'copy', 'paste', 'flipmenu'], check: (ev, A, C) => { if (ev.type === 'paste') C.p = 1; return C.p && ev.type === 'flip' && ev.onSel; } },
      { say: '試試看：把臉那一層的<b>👁️ 藏起來</b>，再打開。分圖層畫，改哪一部分都很方便！', check: (ev, A, C) => { if (ev.type === 'layerEye' && !ev.visible) C.h = 1; return C.h && ev.type === 'layerEye' && ev.visible; } },
      PRJ_FREE
    ] });
  const earL = [[309, 150], [190, 90], [170, 330], [275, 290]], earR = [[491, 150], [610, 90], [630, 330], [525, 290]];
  const mouthL = [[400, 330], [390, 370], [350, 370], [340, 345]], mouthR = [[400, 330], [410, 370], [450, 370], [460, 345]];
  lesson({ id: 'p8', ch: 10, icon: '🐶', title: '汪汪頭像', goal: '橢圓、曲線耳朵和嘴巴、填滿、筆刷腮紅',
    steps: [
      { say: '最後一個挑戰：畫我！🐶 先用<b>橢圓形</b>畫<b>頭</b>（外框黑、填滿米色）。', hl: ['shape:oval', 'pal:#efe4b0'], guides: [G('oval', 270, 110, 260, 280)], check: ev => shapeOk(ev, 'oval', box(270, 110, 260, 280), 0.45) },
      { say: '耳朵：<b>曲線</b>，從頭頂旁邊拉到臉頰，往外拖兩次彎成<b>垂下來的耳朵</b>，左右各一個。', hl: ['shape:curve'], guides: [GC(earL), GC(earR)], check: (ev, A, C) => { if (curveOk(ev, earL, 36)) C.l = 1; if (curveOk(ev, earR, 36)) C.r = 1; return C.l && C.r; } },
      { say: '用<b>🪣 填滿</b>、<b>咖啡色</b>把兩隻耳朵塗起來（漏出去就復原、補線）。', hl: ['tool:fill', 'pal:#b97a57'], check: (ev, A, C) => { if (fillAt(ev, box(175, 150, 100, 140), BRN, 0, A, [[240, 215]])) C.l = 1; if (fillAt(ev, box(525, 150, 100, 140), BRN, 0, A, [[560, 215]])) C.r = 1; return C.l && C.r; } },
      { say: '眼睛：兩個<b>黑色小橢圓</b>；鼻子：一個<b>黑色橢圓</b>放中間。', hl: ['shape:oval'], check: (ev, A, C) => { if (ev.type === 'shape' && ev.kind === 'oval' && ev.w < 60 && ev.fill === 'solid' && ev.y > 180 && ev.y < 330) C.n = (C.n || 0) + 1; return C.n >= 3; } },
      { say: '嘴巴：兩條小<b>曲線</b>，從鼻子下面往兩邊彎，像一個「ω」。', hl: ['shape:curve'], guides: [GC(mouthL), GC(mouthR)], check: (ev, A, C) => { if (curveOk(ev, mouthL, 26)) C.l = 1; if (curveOk(ev, mouthR, 26)) C.r = 1; return C.l && C.r; } },
      { say: '腮紅：<b>噴槍</b>或<b>水彩筆刷</b>、<b>粉紅色</b>，在臉頰輕輕畫兩團。', hl: ['brushmenu', 'pal:#ffaec9'], check: (ev, A, C) => { if (ev.type === 'stroke' && (ev.brush === 'air' || ev.brush === 'water') && near(ev.color, PNK, 70)) C.n = (C.n || 0) + 1; return C.n >= 2; } },
      PRJ_FREE
    ] });


  // ══════════════ 🎓 小畫家能力檢定（老師 12-20 15:39：20 分鐘、滿分 100、星星＝總分÷10、每個帳號只給一次；v3.84.0 老師 12-21 改成 30 分鐘） ══════════════
  // 每一題都由程式依照學生「實際的操作」判定（不看畫得美不美），所以每次評分標準都一樣、很客觀。
  // 題目和教學關卡一樣有虛線目標，但「不會發光提示按鈕、沒有提示」，要靠自己找工具。
  const EX_CATS = [
    ['basic', '🖍️ 基本工具', 15], ['fill', '🪣 填色與吸色', 12], ['shape', '🔷 形狀', 15], ['poly', '⭐ 多邊形', 12],
    ['curve', '〰️ 曲線', 14], ['sel', '✂️ 選取', 12], ['text', '🔤 文字與圖層', 8], ['make', '🎨 組合創作', 12]
  ];
  const exSpots = [[200, 200], [400, 300], [600, 200]];
  const exWave = wave(120, 250, 560, 45);
  const exBolt = [[340, 40], [500, 40], [430, 190], [540, 190], [300, 470], [370, 270], [260, 270]];
  const exStar = starOrd(400, 262, 210);
  const exMount = [[60, 440], [200, 220], [300, 330], [430, 130], [570, 310], [660, 220], [740, 440]];
  const exC = [[150, 390], [150, 110], [650, 110], [650, 390]], exS = [[120, 250], [300, -20], [500, 520], [680, 250]], exDrop = [[400, 440], [170, 150], [630, 150], [400, 440]];
  const EXAM = { minutes: 30, ver: 2, cats: EX_CATS, tasks: [
    { cat: 'basic', pts: 3, n: '鉛筆紅色波浪', say: '用<b>鉛筆</b>、<b>紅色</b>，沿著虛線畫出波浪。', guides: [GP(exWave, { open: true })], check: ev => ev.type === 'stroke' && ev.tool === 'pencil' && near(ev.color, RED, 60) && strokeNear(ev, exWave, 32, 0.6) },
    { cat: 'basic', pts: 3, n: '色彩2黃色', say: '把<b>色彩 2</b> 設成<b>黃色</b>，用色彩 2（右鍵）在虛線框裡畫一筆。<small>（平板：色彩 1 也換黃色再畫也可以）</small>', guides: [GA(450, 120, 300, 280)], check: ev => ev.type === 'stroke' && near(ev.color, YEL, 60) && inBox(center(ev.box), box(450, 120, 300, 280), 10) },
    { cat: 'basic', pts: 3, n: '噴槍粗細20', say: '用<b>噴槍</b>筆刷，<b>粗細 20 以上</b>，在虛線框裡噴一噴。', guides: [GA(250, 120, 300, 260)], check: ev => ev.type === 'stroke' && ev.brush === 'air' && ev.rawSize >= 20 && inBox(center(ev.box), box(250, 120, 300, 260), 20) },
    { cat: 'basic', pts: 3, n: '橡皮擦擦黑點', say: '用<b>橡皮擦</b>把 3 個黑點全部擦乾淨。', start: g => { g.fillStyle = '#333'; exSpots.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fill(); }); },
      check: (ev, A) => ev.type === 'stroke' && ev.tool === 'eraser' && exSpots.every(([x, y]) => U.colorDist(A.pixel(x, y), WHT) < 90) },
    { cat: 'basic', pts: 3, n: '復原', say: '隨便畫一筆，然後用<b>復原</b>把它收回去。', check: (ev, A, C) => { if (ev.type === 'stroke') C.s = 1; return C.s && ev.type === 'undo' && !ev.empty; } },
    { cat: 'fill', pts: 4, n: '填滿屋頂牆壁', say: '用<b>填滿</b>把<b>屋頂塗紅色</b>、<b>牆壁塗黃色</b>。', start: g => outline(g, gg => { gg.moveTo(250, 200); gg.lineTo(400, 90); gg.lineTo(550, 200); gg.closePath(); gg.rect(280, 200, 240, 210); }),
      ...fillParts([part('r', '屋頂', '紅色', RED, box(330, 140, 140, 55), [[400, 170]]), part('y', '牆壁', '黃色', YEL, box(290, 210, 220, 190), [[400, 300]])]) },
    { cat: 'fill', pts: 4, n: '補缺口再填色', say: '這個圓有<b>缺口</b>（右邊）。先把缺口<b>補起來</b>，再把圓的裡面塗成<b>藍色</b>（不能漏出去）。', start: g => outline(g, gg => { gg.arc(400, 250, 130, 0.25, Math.PI * 2 - 0.05); }, 4),
      check: ev => ev.type === 'fill' && near(ev.color, BLU, 70) && U.dist([ev.x, ev.y], [400, 250]) < 125 && ev.ratio < 0.25 && ev.area > 20000 },
    { cat: 'fill', pts: 4, n: '色彩選擇器吸色', say: '用<b>色彩選擇器</b>吸出上面色塊的顏色，再把下面的圓塗成<b>一模一樣的顏色</b>。', start: g => { g.fillStyle = '#5bb8a6'; g.fillRect(320, 60, 160, 90); outline(g, gg => { gg.arc(400, 320, 80, 0, Math.PI * 2); }); },
      check: (ev, A, C) => { if (ev.type === 'pick' && near(ev.color, '#5bb8a6', 25)) C.p = 1; return C.p && fillAt(ev, box(340, 260, 120, 120), '#5bb8a6', 25, A, [[400, 320]]); } },
    { cat: 'shape', pts: 4, n: 'Shift正圓', say: '按住 <b>Shift</b>，在虛線上畫一個<b>正圓</b>（記得在空白處點一下完成）。', guides: [G('oval', 290, 110, 220, 220)], check: ev => shapeOk(ev, 'oval', box(290, 110, 220, 220), 0.45) && Math.abs(ev.w - ev.h) <= 3 },
    { cat: 'shape', pts: 4, n: '無外框金色星形', say: '畫一顆<b>沒有外框</b>、裡面是<b>金色</b>的<b>五角星形</b>。', guides: [G('star5', 290, 110, 220, 220)], check: ev => shapeOk(ev, 'star5', box(290, 110, 220, 220), 0.45) && ev.outline === 'none' && ev.fill === 'solid' && near(ev.c2, GLD, 60) },
    { cat: 'shape', pts: 3, n: '紅框粉紅愛心', say: '畫一顆<b>紅色外框、粉紅色裡面</b>的<b>愛心</b>。', guides: [G('heart', 280, 100, 240, 230)], check: ev => shapeOk(ev, 'heart', box(280, 100, 240, 230), 0.45) && ev.outline === 'solid' && ev.fill === 'solid' && near(ev.c1, RED, 70) && near(ev.c2, PNK, 70) },
    { cat: 'shape', pts: 4, n: 'Shift水平直線', say: '用<b>直線</b>＋<b>Shift</b>，畫一條<b>完全水平</b>的線，從左邊的點到右邊的點。', guides: [GL([150, 250], [650, 250])], check: ev => ev.type === 'line' && Math.abs(Math.sin(ev.angle * Math.PI / 180)) < 0.02 && ev.len > 380 && Math.abs(ev.p0[1] - 250) < 30 },
    { cat: 'poly', pts: 5, n: '多邊形閃電', say: '用<b>多邊形</b>照著 1～7 的點畫出<b>閃電</b>，最後回到點 1 封閉。', guides: [GP(exBolt, { nums: true })], check: ev => polyOk(ev, exBolt, 30) },
    { cat: 'poly', pts: 4, n: '多邊形綠色高山', say: '用<b>多邊形</b>畫出<b>沒有外框、填滿綠色</b>的一排高山（照 1～7 點）。', guides: [GP(exMount, { nums: true })], check: ev => polyOk(ev, exMount, 34) && ev.fill === 'solid' && ev.outline === 'none' && near(ev.c2, GRN, 70) },
    { cat: 'poly', pts: 3, n: '一筆畫星星', say: '用<b>多邊形</b>「<b>一筆畫星星</b>」：照 1→2→3→4→5 的順序點，最後回到點 1（只用 5 個點，中間會是空心的）。', guides: [GP(exStar, { nums: true })], check: ev => starOk(ev, exStar, 34) },
    { cat: 'curve', pts: 4, n: '曲線C形', say: '用<b>曲線</b>畫出和虛線一樣的 <b>C 形（彩虹）</b>。', guides: [GX(exC)], check: ev => curveOk(ev, exC, 30) },
    { cat: 'curve', pts: 5, n: '曲線S形', say: '用<b>曲線</b>畫出和虛線一樣的 <b>S 形</b>。', guides: [GX(exS)], check: ev => curveOk(ev, exS, 34) && ev.bends === 2 },
    { cat: 'curve', pts: 5, n: '曲線水滴', say: '用<b>曲線</b>畫出和虛線一樣的<b>水滴</b>（起點和終點在同一個地方）。', guides: [GX(exDrop)], check: ev => ev.type === 'curve' && U.dist(ev.p0, ev.p3) < 50 && curveOk(ev, exDrop, 40) },
    { cat: 'sel', pts: 4, n: '選取搬蘋果', say: '用<b>選取</b>把蘋果<b>搬到</b>右邊的盤子上，放好。', start: g => { apple(g, 170, 270, 70); g.save(); g.fillStyle = '#e8e8f0'; g.beginPath(); g.ellipse(600, 350, 130, 30, 0, 0, Math.PI * 2); g.fill(); g.restore(); },
      check: ev => ev.type === 'selCommit' && ev.moved && ev.dx > 330 },
    { cat: 'sel', pts: 4, n: '複製貼上3隻魚', say: '用<b>複製、貼上</b>把小魚變成 <b>3 隻</b>（貼上 2 次，各拖到不同地方）。', start: g => { g.fillStyle = '#d6f0ff'; g.fillRect(0, 0, 800, 500); fish(g, 150, 150, 1.2); },
      check: (ev, A, C) => { if (ev.type === 'copy') C.c = 1; if (ev.type === 'paste' && C.c) C.p = (C.p || 0) + 1; if (ev.type === 'selMove' && C.p) C.m = (C.m || 0) + 1; return C.p >= 2 && C.m >= 2; } },
    { cat: 'sel', pts: 4, n: '翻轉小魚', say: '把小魚<b>選取</b>起來，用<b>翻轉</b>讓牠<b>往左游</b>（左右顛倒）。', start: g => fish(g, 400, 250, 1.8, '#a349a4'),
      check: ev => ev.type === 'flip' && ev.op === 'flip:h' && ev.onSel },
    { cat: 'text', pts: 4, n: '文字36以上', say: '用<b>文字</b>工具，<b>大小 36 以上</b>，在畫布上寫出<b>「小畫家」</b>三個字。', check: ev => ev.type === 'text' && /小畫家/.test(ev.text) && ev.size >= 36 },
    { cat: 'text', pts: 4, n: '新增圖層畫形狀', say: '打開<b>圖層</b>，<b>新增一個圖層</b>，在新圖層上畫一個<b>任何形狀</b>。', start: g => { g.fillStyle = '#e9f7e1'; g.fillRect(0, 0, 800, 500); }, check: ev => (ev.type === 'shape' || ev.type === 'polygon') && ev.layer >= 1 },
    { cat: 'make', pts: 12, n: '組合創作', free: true, say: '🎨 <b>組合創作：我的小天地</b>（最後一題）<br>用學過的工具畫一幅畫，題目自由（例如公園、房間、海邊）。這一題看你<b>用了哪些技巧</b>，每用到一項得 2 分：<br>① 3 種以上的形狀　② 多邊形　③ 曲線　④ 填滿上色　⑤ 文字　⑥ 複製貼上或圖層<br>完成後按<b>「✅ 交卷」</b>。',
      items: [['3 種以上的形狀', C => (C.kinds || []).length >= 3], ['多邊形', C => !!C.poly], ['曲線', C => !!C.curve], ['填滿上色', C => !!C.fill], ['文字', C => !!C.text], ['複製貼上或圖層', C => !!C.copy]],
      collect: (ev, C) => {
        if (ev.type === 'shape') { C.kinds = C.kinds || []; if (!C.kinds.includes(ev.kind)) C.kinds.push(ev.kind); }
        if (ev.type === 'line') { C.kinds = C.kinds || []; if (!C.kinds.includes('line')) C.kinds.push('line'); }
        if (ev.type === 'polygon' && ev.closed) C.poly = 1;
        if (ev.type === 'curve' && ev.bends >= 1) C.curve = 1;
        if (ev.type === 'fill' && ev.area > 300) C.fill = 1;
        if (ev.type === 'text' && ev.text.trim()) C.text = 1;
        if (ev.type === 'paste' || (ev.layer >= 1 && /shape|stroke|polygon|curve|line|text/.test(ev.type))) C.copy = 1;
      } }
  ] };
  // v3.83.0：每題 n＝短名稱（雲端試算表「小畫家檢定成績」的欄位名稱，要和 雲端同步/Code.gs 的 PAINT_EXAM_Q 一樣）；ver＝題目版本（換題目時加 1）
  // 自我檢查：配分合計 100、每一類加起來等於那一類的分數
  EXAM.check = () => { const tot = EXAM.tasks.reduce((s, t) => s + t.pts, 0); const bad = EX_CATS.filter(([k, , p]) => EXAM.tasks.filter(t => t.cat === k).reduce((s, t) => s + t.pts, 0) !== p); return tot === 100 && !bad.length && EXAM.tasks.filter(t => t.free).every(t => t.items.length * 2 === t.pts); };
  P.EXAM = EXAM;
  // v3.89.0：只有魔法學院的關卡用放寬的標準（檢定用原本的）
  L.forEach(l => l.steps.forEach(st => { const f = st.check; st.check = (ev, A, C) => { ease = true; try { return f(ev, A, C); } finally { ease = false; } }; }));
  P.LESSONS = L; P.CHAPTERS = CH;
  P.LESSON_HELPERS = { curveOk, starOk, starOrd, polyOk, shapeOk, strokeNear, fillAt, lineOk, box };
})();
