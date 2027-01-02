// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 💻 電腦教室：🎨 小畫家魔法學院（v3.80.0）
// 老師 2026-12-20：「小畫家功能的逐步教學練習、特殊技巧的引導教學（多邊形、曲線的多種技巧）……詳盡完整的逐步引導學生熟練所有工具，
//   而且要有趣……最後提供複合技巧的許多組合練習……畫面也要清新可愛」（網頁模擬 Windows 11 新版小畫家、5～6 年級）
// 這個檔案是「模擬小畫家」本體（PuppyPaint.Studio）＋電腦教室分頁；關卡內容在 paint_lessons.js（PuppyPaint.LESSONS）。
// 小畫家本體：選取（矩形／任意形狀、全選、複製貼上、刪除、透明選取）、影像（裁剪、調整大小與傾斜、旋轉、翻轉）、
//   工具（鉛筆、填滿、文字、橡皮擦、色彩選擇器、放大鏡）、9 種筆刷、23 種形狀（直線、曲線、多邊形…）、外框／填滿、
//   粗細＋透明度滑桿、色彩 1／色彩 2、編輯色彩、圖層（新增、隱藏、上下、刪除、向下合併）、復原／重做、縮放。
// 每做一個動作都會 emit 一個事件（給關卡檢查用），例如 { type:'shape', kind:'oval', x, y, w, h, outline, fill, c1, c2, shift }。
// 紀錄：state.paintc = { days: { 日期: { 關卡代號: 次數 } }, done: { 關卡代號: 累積次數 } }（雲端合併數字取大）
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  const hex2rgb = h => { const m = String(h).replace('#', ''); const n = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const colorDist = (a, b) => { const x = typeof a === 'string' ? hex2rgb(a) : a, y = typeof b === 'string' ? hex2rgb(b) : b; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

  const PALETTE = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
    '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7'];
  const COLOR_NAMES = { '#000000': '黑色', '#7f7f7f': '灰色', '#880015': '深紅色', '#ed1c24': '紅色', '#ff7f27': '橘色', '#fff200': '黃色', '#22b14c': '綠色', '#00a2e8': '藍色', '#3f48cc': '靛藍色', '#a349a4': '紫色',
    '#ffffff': '白色', '#c3c3c3': '淺灰色', '#b97a57': '咖啡色', '#ffaec9': '粉紅色', '#ffc90e': '金色', '#efe4b0': '米色', '#b5e61d': '萊姆綠', '#99d9ea': '淺藍色', '#7092be': '藍灰色', '#c8bfe7': '淡紫色' };
  const BRUSHES = [['brush', '筆刷'], ['calli1', '書法筆 1'], ['calli2', '書法筆 2'], ['air', '噴槍'], ['oil', '油畫筆刷'], ['crayon', '蠟筆'], ['marker', '麥克筆'], ['npencil', '自然鉛筆'], ['water', '水彩筆刷']];
  const SHAPES = [['line', '直線'], ['curve', '曲線'], ['oval', '橢圓形'], ['rect', '矩形'], ['rrect', '圓角矩形'], ['polygon', '多邊形'], ['tri', '三角形'], ['rtri', '直角三角形'],
    ['diamond', '菱形'], ['pent', '五邊形'], ['hex', '六邊形'], ['arrR', '向右箭號'], ['arrL', '向左箭號'], ['arrU', '向上箭號'], ['arrD', '向下箭號'],
    ['star4', '四角星形'], ['star5', '五角星形'], ['star6', '六角星形'], ['callR', '圓角矩形圖說文字'], ['callO', '橢圓形圖說文字'], ['callC', '雲朵圖說文字'], ['heart', '愛心'], ['bolt', '閃電']];
  const SHAPE_NAME = {}; SHAPES.forEach(([k, n]) => { SHAPE_NAME[k] = n; });
  const BRUSH_NAME = {}; BRUSHES.forEach(([k, n]) => { BRUSH_NAME[k] = n; });
  const TOOL_NAME = { rsel: '矩形選取', fsel: '任意形狀選取', pencil: '鉛筆', fill: '填滿', text: '文字', eraser: '橡皮擦', picker: '色彩選擇器', zoom: '放大鏡', brush: '筆刷', shape: '形狀' };

  // ══════════════ 形狀的路徑（x, y 左上角，w, h 寬高） ══════════════
  function starPts(n, cx, cy, rx, ry, inner) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? inner : 1; p.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
    return p;
  }
  function regPts(n, cx, cy, rx, ry, rot) { const p = []; for (let i = 0; i < n; i++) { const a = (rot || -Math.PI / 2) + i * 2 * Math.PI / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function polyPathTo(P, pts) { pts.forEach((q, i) => (i ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1]))); P.closePath(); }
  function shapePts(kind, x, y, w, h) {
    const cx = x + w / 2, cy = y + h / 2;
    switch (kind) {
      case 'tri': return [[cx, y], [x + w, y + h], [x, y + h]];
      case 'rtri': return [[x, y], [x + w, y + h], [x, y + h]];
      case 'diamond': return [[cx, y], [x + w, cy], [cx, y + h], [x, cy]];
      case 'pent': return regPts(5, cx, y + h * 0.53, w / 2 / Math.cos(Math.PI / 10), h * 0.53).map(q => [q[0], Math.min(q[1], y + h)]);
      case 'hex': return [[x + w * 0.25, y], [x + w * 0.75, y], [x + w, cy], [x + w * 0.75, y + h], [x + w * 0.25, y + h], [x, cy]];
      case 'arrR': return [[x, y + h * 0.3], [x + w * 0.6, y + h * 0.3], [x + w * 0.6, y], [x + w, cy], [x + w * 0.6, y + h], [x + w * 0.6, y + h * 0.7], [x, y + h * 0.7]];
      case 'arrL': return [[x + w, y + h * 0.3], [x + w * 0.4, y + h * 0.3], [x + w * 0.4, y], [x, cy], [x + w * 0.4, y + h], [x + w * 0.4, y + h * 0.7], [x + w, y + h * 0.7]];
      case 'arrU': return [[x + w * 0.3, y + h], [x + w * 0.3, y + h * 0.4], [x, y + h * 0.4], [cx, y], [x + w, y + h * 0.4], [x + w * 0.7, y + h * 0.4], [x + w * 0.7, y + h]];
      case 'arrD': return [[x + w * 0.3, y], [x + w * 0.3, y + h * 0.6], [x, y + h * 0.6], [cx, y + h], [x + w, y + h * 0.6], [x + w * 0.7, y + h * 0.6], [x + w * 0.7, y]];
      case 'star4': return starPts(4, cx, cy, w / 2, h / 2, 0.38);
      case 'star5': return starPts(5, cx, y + h * 0.53, w / 2, h * 0.53, 0.42).map(q => [q[0], Math.min(q[1], y + h)]);
      case 'star6': return starPts(6, cx, cy, w / 2, h / 2, 0.55);
      case 'bolt': return [[x + w * 0.38, y], [x + w * 0.78, y], [x + w * 0.56, y + h * 0.38], [x + w * 0.9, y + h * 0.38], [x + w * 0.2, y + h], [x + w * 0.42, y + h * 0.52], [x + w * 0.1, y + h * 0.52]];
      default: return null;
    }
  }
  function shapePath(kind, x, y, w, h) {
    const P = new Path2D(), cx = x + w / 2, cy = y + h / 2;
    const pts = shapePts(kind, x, y, w, h);
    if (pts) { polyPathTo(P, pts); return P; }
    if (kind === 'oval') { P.ellipse(cx, cy, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2); return P; }
    if (kind === 'rect') { P.rect(x, y, w, h); return P; }
    if (kind === 'rrect') { const r = Math.min(w, h) * 0.18; rr(P, x, y, w, h, r); return P; }
    if (kind === 'callR') { const r = Math.min(w, h * 0.75) * 0.15, hh = h * 0.75; P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + hh - r); P.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh); P.lineTo(x + w * 0.42, y + hh); P.lineTo(x + w * 0.2, y + h); P.lineTo(x + w * 0.27, y + hh); P.lineTo(x + r, y + hh); P.quadraticCurveTo(x, y + hh, x, y + hh - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); P.closePath(); return P; }
    if (kind === 'callO') { const hh = h * 0.78, ecx = cx, ecy = y + hh / 2, rx = w / 2, ry = hh / 2; const a1 = Math.PI * 0.62, a2 = Math.PI * 0.75; P.ellipse(ecx, ecy, rx, ry, 0, a2, a1 + Math.PI * 2, false); P.lineTo(x + w * 0.15, y + h); P.closePath(); return P; }
    if (kind === 'callC') { const hh = h * 0.78; const bumps = [[0.22, 0.32, 0.2], [0.45, 0.2, 0.24], [0.7, 0.28, 0.22], [0.82, 0.55, 0.18], [0.6, 0.72, 0.2], [0.32, 0.72, 0.2], [0.16, 0.55, 0.18]];
      bumps.forEach(([bx, by, br]) => { P.moveTo(x + w * bx + w * br, y + hh * by); P.ellipse(x + w * bx, y + hh * by, w * br, hh * br * 1.3, 0, 0, Math.PI * 2); });
      P.moveTo(x + w * 0.2 + w * 0.05, y + hh * 0.98); P.ellipse(x + w * 0.2, y + hh * 0.98, w * 0.05, h * 0.05, 0, 0, Math.PI * 2);
      P.moveTo(x + w * 0.1 + w * 0.03, y + h * 0.96); P.ellipse(x + w * 0.1, y + h * 0.96, w * 0.03, h * 0.035, 0, 0, Math.PI * 2); return P; }
    if (kind === 'heart') { P.moveTo(cx, y + h); P.bezierCurveTo(x - w * 0.05, y + h * 0.6, x, y + h * 0.05, x + w * 0.28, y + h * 0.04); P.bezierCurveTo(x + w * 0.42, y + h * 0.02, cx, y + h * 0.14, cx, y + h * 0.28);
      P.bezierCurveTo(cx, y + h * 0.14, x + w * 0.58, y + h * 0.02, x + w * 0.72, y + h * 0.04); P.bezierCurveTo(x + w, y + h * 0.05, x + w * 1.05, y + h * 0.6, cx, y + h); P.closePath(); return P; }
    P.rect(x, y, w, h); return P;
  }
  function rr(P, x, y, w, h, r) { P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + h - r); P.quadraticCurveTo(x + w, y + h, x + w - r, y + h); P.lineTo(x + r, y + h); P.quadraticCurveTo(x, y + h, x, y + h - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); P.closePath(); }
  const bez = (p0, c1, c2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]; };
  const norm = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) });
  function iou(a, b) {
    const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    const I = Math.max(0, x2 - x1) * Math.max(0, y2 - y1), U = a.w * a.h + b.w * b.h - I;
    return U > 0 ? I / U : 0;
  }
  // 點到折線（很多點）的最短距離
  function distToPath(p, pts) { let m = Infinity; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, distSeg(p, pts[i], pts[i + 1])); return m; }
  function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = clamp(t, 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function pointInPoly(p, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  const curvePts = (c, n) => { const out = []; for (let i = 0; i <= (n || 40); i++) out.push(bez(c[0], c[1], c[2], c[3], i / (n || 40))); return out; };

  // 小圖示（用同一套路徑畫，不用微軟的圖）
  function shapeIcon(kind) {
    const s = 22, cv = document.createElement('canvas'); cv.width = s * 2; cv.height = s * 2;
    const g = cv.getContext('2d'); g.scale(2, 2); g.lineWidth = 1.3; g.strokeStyle = '#333'; g.lineJoin = 'round'; g.lineCap = 'round';
    if (kind === 'line') { g.beginPath(); g.moveTo(4, 18); g.lineTo(18, 4); g.stroke(); }
    else if (kind === 'curve') { g.beginPath(); g.moveTo(3, 16); g.bezierCurveTo(7, 0, 13, 22, 19, 6); g.stroke(); }
    else if (kind === 'polygon') { g.beginPath(); polyPathTo(g, [[9.5, 4], [17, 4], [12.5, 11], [17, 11], [17, 18], [4, 18]]); g.stroke(); }   // v3.82.0：照 Win11 的多邊形圖示
    else g.stroke(shapePath(kind, 3, 3, 16, 16));
    return cv.toDataURL();
  }


  // ══════════════ 圖示（v3.182.0：自己畫的線條圖，樣子接近 Windows 11 小畫家，老師 2027-01-02）══════════════
  const K0 = '#3b3b3b', B0 = '#0067c0', svg = (b, w) => `<svg class="pt-i" viewBox="0 0 24 24" ${w ? `style="width:${w}px;height:${w}px" ` : ''}fill="none" stroke="${K0}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
  const ICON = {
    rsel: '<rect x="3.5" y="4.5" width="17" height="15" stroke-dasharray="2.6 2.2"/>', fsel: '<path d="M6 17C1 13 4 5 11 4.5S23 9 20 14s-7 2-9 4.5-2 3-5 1.5" stroke-dasharray="2.6 2.2"/>',
    crop: '<path d="M7 2.500V17h14.500M2.5 7H17v14.5"/>', rmbg: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20.500c0-5 3-7 7-7s7 2 7 7"/><path d="M2.5 9l5-5.500M2.5 15L6 11M17 5l2.5-2.500M18.5 10l3-3.500M19.5 15l2-2.5" stroke="#0067c0"/>',
    resize: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6" stroke-dasharray="2.6 2"/><rect x="3" y="11" width="10" height="10" rx="1.5" stroke="#0067c0"/><path d="M4 19l3-3.5 2.5 2.5 1-1 2 2" stroke="#0067c0"/><path d="M14 10l5-5M15.5 4.800H19.200V8.5" stroke="#0067c0"/>',
    rot: '<path d="M4 8.500h11.500a4 4 0 0 1 0 8H14"/><path d="M7.5 5L4 8.5 7.5 12"/><path d="M3.5 20.500h9v-5z" fill="#0067c0" stroke="#0067c0"/>'.replace('M4 8.500h11.500a4 4 0 0 1 0 8H14', 'M20 7.500H9a4.5 4.5 0 0 0-4.5 4.5').replace('M7.5 5L4 8.5 7.5 12', 'M16.5 4L20 7.5 16.5 11').replace('M3.5 20.500h9v-5z', 'M5 20.500h14v-6z'), flip: '<path d="M20 4.500v6H7z"/><path d="M20 19.500v-6H7z" fill="#0067c0" stroke="#0067c0"/><path d="M2.5 12h3"/>',
    pencil: '<path d="M4 20l1.2-4.600L16.4 4.200a1.9 1.9 0 0 1 2.7 0l.700.700a1.9 1.9 0 0 1 0 2.700L8.6 18.800z" fill="#ffd65c"/><path d="M14.4 6.200l3.4 3.400M4 20l1.2-4.6 3.4 3.400z"/><path d="M4 20l.5-2 1.5 1.500z" fill="#3b3b3b"/>',
    eraser: '<path d="M9.5 19.500L3.8 13.800a1.5 1.5 0 0 1 0-2.100L11.7 3.800a1.5 1.5 0 0 1 2.1 0l6.4 6.400a1.5 1.5 0 0 1 0 2.100l-7.2 7.200z" fill="#fff"/><path d="M8 7.500L16.5 16l-3.5 3.500H9.500L3.8 13.800a1.5 1.5 0 0 1 0-2.100z" fill="#f4a3a8"/><path d="M9 20.500h11"/>',
    fill: '<path d="M4 11.500L11.5 4l7.3 7.3-6.3 6.300a1.7 1.7 0 0 1-2.4 0L4 13a1 1 0 0 1 0-1.500z" fill="#fff"/><path d="M4.5 11.300h14.300l-6.3 6.300a1.7 1.7 0 0 1-2.4 0z" fill="#0067c0" stroke="#0067c0"/><path d="M4 11.500L11.5 4l7.3 7.300M9 1.800l2.5 2.200v4"/><path d="M20.5 14.500c1.3 2 1.8 2.8 1.8 3.800a1.8 1.8 0 0 1-3.6 0c0-1 .5-1.8 1.8-3.800z" fill="#e8590c" stroke="#e8590c"/>',
    picker: '<path d="M12.5 7.500l4 4-8.7 8.700H3.800v-4z" fill="#bfe0fa"/><path d="M14.5 5.500l2-2a2.3 2.3 0 0 1 3.3 0l.700.700a2.3 2.3 0 0 1 0 3.300l-2 2" fill="#0067c0" stroke="#0067c0"/><path d="M11.5 4.500l8 8" stroke="#0067c0" stroke-width="2.2"/>', text: '<path d="M5 20L12 3.5 19 20M7.6 14h8.8"/>',
    zoom: '<circle cx="10" cy="10" r="6.5" fill="#fff"/><path d="M15 15l6 6"/><path d="M10 7v6M7 10h6" stroke="#0067c0"/>', brush: '<path d="M7 2.500h10v10H7z" fill="#fff"/><path d="M9.5 2.500V7M12 2.500V6M14.5 2.500V7"/><path d="M7 9.500h10v3l-2 2.500c-.5 3-1.5 5-3 6.5-1.5-1.5-2.5-3.5-3-6.500l-2-2.500z" fill="#7a7a7a"/>',
    out: '<path d="M13 4.500H4.500v15h15V12"/><path d="M10 14l.6-2.6 8-8 2 2-8 8z" fill="#9fd0f7" stroke="#0067c0"/>', shfill: '<path d="M4.5 9.500v10h15v-7"/><path d="M8 8l4.5-4.5 5 5-4 4a1.2 1.2 0 0 1-1.7 0z" fill="#9fd0f7" stroke="#0067c0"/>', lines: '<path d="M3 6.500c3-2.5 6 1.5 9 0s5-1.5 9-.5" stroke-width="1"/><path d="M3 12c3-2.5 6 1.5 9 0s5-1.5 9-.5" stroke-width="2.2"/><path d="M3 18c3-2.5 6 1.5 9 0s5-1.5 9-.5" stroke-width="3.6"/>',
    layers: '<path d="M12 3.500l9 5-9 5-9-5z" fill="#fff"/><path d="M3 12.500l9 5 9-5M3 16.200l9 5 9-5"/>', save: '<path d="M4 4h13l3 3v13H4z"/><path d="M8 4v5h7V4M7.5 20v-6.500h9V20"/>', undo: '<path d="M8 4L3.5 8.5 8 13"/><path d="M3.5 8.500H14a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M16 4l4.5 4.500L16 13"/><path d="M20.5 8.500H10a6 6 0 0 0 0 12h3"/>',
    copy: '<rect x="8" y="3.5" width="12" height="14" rx="1.5" fill="#fff"/><path d="M5 7v12.500a1.5 1.5 0 0 0 1.5 1.500H16"/>', paste: '<rect x="4" y="4.5" width="13" height="16" rx="1.5"/><path d="M8 4.500V3h5v1.5"/><rect x="11" y="10" width="9.5" height="11" rx="1" fill="#fff" stroke="#0067c0"/>', transp: '<rect x="3.5" y="4.5" width="17" height="15" stroke-dasharray="2.6 2.2"/><path d="M12 8c2.5 3 3.5 4.2 3.5 5.800a3.5 3.5 0 0 1-7 0C8.5 12.2 9.5 11 12 8z" stroke="#0067c0"/>', drop: '<path d="M12 3c4.5 5.5 6.5 8 6.5 11.200a6.5 6.5 0 0 1-13 0C5.5 11 7.5 8.5 12 3z"/><path d="M5.5 14h13a6.5 6.5 0 0 1-13 .2z" fill="#3b3b3b"/>'
  };
  const ico = (k, w) => svg(ICON[k], w);
  // 課文、考題裡的小圖示，換成和按鈕一樣的圖
  const TXT = [['✏️', 'pencil', '鉛筆'], ['🧽', 'eraser', '橡皮擦'], ['🪣', 'fill', '填滿'], ['💉', 'picker', '色彩選擇器'], ['🅰️', 'text', '文字'], ['🔍', 'zoom', '放大鏡'], ['🖌️', 'brush', '筆刷'], ['✂️', 'crop', '裁剪'], ['↔️', 'resize', '調整'], ['🔄', 'rot', '旋轉'], ['🪞', 'flip', '翻轉'], ['✍️⬚', 'fsel', '任意'], ['⬚', 'rsel', '(?:矩形)?選取'], ['◻️', 'transp', '透明'], ['📚', 'layers', '圖層'], ['↶', 'undo', '復原'], ['↷', 'redo', '重做'], ['📄', 'copy', '複製'], ['📋', 'paste', '貼上']].map(([e, k, w]) => [new RegExp(e + '\\s*(?=' + w + ')', 'g'), ico(k, 20) + ' ']);
  const icoText = h => TXT.reduce((s, [r, i]) => s.replace(r, i), String(h || '')).replace(/🌈\s*(?=編輯色彩)/g, '<i class="pt-wheel s"></i> ');

  // ══════════════ 筆刷 ══════════════
  function strokeSeg(g, brush, a, b, size, color, seed) {
    const d = dist(a, b), steps = Math.max(1, Math.ceil(d / Math.max(1, size / 4)));
    g.fillStyle = color; g.strokeStyle = color;
    if (brush === 'pencil' || brush === 'brush' || brush === 'marker' || brush === 'water' || brush === 'eraser') {
      g.lineCap = brush === 'marker' ? 'square' : 'round'; g.lineJoin = 'round'; g.lineWidth = brush === 'pencil' ? Math.max(1, size) : size;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.01, b[1] + 0.01); g.stroke(); return;
    }
    if (brush === 'calli1' || brush === 'calli2') {
      const k = brush === 'calli1' ? 1 : -1, nx = Math.SQRT1_2 * size / 2, ny = -k * Math.SQRT1_2 * size / 2;
      g.beginPath(); g.moveTo(a[0] - nx, a[1] - ny); g.lineTo(a[0] + nx, a[1] + ny); g.lineTo(b[0] + nx, b[1] + ny); g.lineTo(b[0] - nx, b[1] - ny); g.closePath(); g.fill();
      g.lineWidth = 1; g.stroke(); return;
    }
    let r = seed.r;
    const rand = () => { r = (r * 9301 + 49297) % 233280; seed.r = r; return r / 233280; };
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      if (brush === 'air') { for (let j = 0; j < Math.max(4, size * 0.8); j++) { const an = rand() * Math.PI * 2, rr2 = Math.sqrt(rand()) * size; g.fillRect(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2, 1.2, 1.2); } }
      else if (brush === 'oil') { for (let j = 0; j < 5; j++) { g.globalAlpha = 0.35 + rand() * 0.4; const o = (j - 2) * size / 6; g.beginPath(); g.arc(x + o * 0.3, y + o, size / 4 + rand() * size / 6, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
      else if (brush === 'crayon') { for (let j = 0; j < size * 1.5; j++) { if (rand() < 0.35) continue; g.fillRect(x + (rand() - 0.5) * size, y + (rand() - 0.5) * size, 1.6, 1.6); } }
      else if (brush === 'npencil') { for (let j = 0; j < Math.max(3, size); j++) { g.globalAlpha = 0.25 + rand() * 0.5; g.fillRect(x + (rand() - 0.5) * size * 0.5, y + (rand() - 0.5) * size * 0.5, 1.3, 1.3); } g.globalAlpha = 1; }
    }
  }
  const BRUSH_ALPHA = { marker: 0.55, water: 0.32 };

  // ══════════════ 填滿（油漆桶） ══════════════
  function floodFill(img, x, y, rgba, tol) {
    const W = img.width, H = img.height, d = img.data;
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    const i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const same = i => Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol && Math.abs(d[i + 3] - t[3]) <= tol;
    if (Math.abs(t[0] - rgba[0]) < 2 && Math.abs(t[1] - rgba[1]) < 2 && Math.abs(t[2] - rgba[2]) < 2 && Math.abs(t[3] - rgba[3]) < 2) return 0;
    const seen = new Uint8Array(W * H), stack = [x, y]; let n = 0;
    while (stack.length) {
      const yy = stack.pop(), xx0 = stack.pop();
      let xx = xx0;
      while (xx >= 0 && !seen[yy * W + xx] && same((yy * W + xx) * 4)) xx--;
      xx++;
      let up = false, dn = false;
      while (xx < W && !seen[yy * W + xx] && same((yy * W + xx) * 4)) {
        const k = yy * W + xx, i = k * 4; seen[k] = 1; n++;
        d[i] = rgba[0]; d[i + 1] = rgba[1]; d[i + 2] = rgba[2]; d[i + 3] = rgba[3];
        if (yy > 0) { const u = (yy - 1) * W + xx; if (!seen[u] && same(u * 4)) { if (!up) { stack.push(xx, yy - 1); up = true; } } else up = false; }
        if (yy < H - 1) { const v = (yy + 1) * W + xx; if (!seen[v] && same(v * 4)) { if (!dn) { stack.push(xx, yy + 1); dn = true; } } else dn = false; }
        xx++;
      }
    }
    return n;
  }

  // ══════════════ 小畫家本體 ══════════════
  function Studio(host, opts) {
    opts = opts || {};
    const S = this;
    const listeners = [];
    S.on = fn => listeners.push(fn);
    const emit = (type, data) => { const ev = Object.assign({ type }, data || {}); S.lastEvents.push(ev); if (S.lastEvents.length > 200) S.lastEvents.shift(); listeners.forEach(fn => { try { fn(ev); } catch (e) { console.error(e); } }); };
    S.lastEvents = [];
    let W = opts.w || 800, H = opts.h || 500;
    S.st = { tool: 'pencil', brush: 'brush', shape: 'oval', outline: 'solid', fill: 'none', size: 4, alpha: 100, c1: '#000000', c2: '#ffffff', slot: 1, zoom: 1, shiftLock: false, transparentSel: false, font: 'Microsoft JhengHei', fsize: 28, bold: false, italic: false, underline: false, textBg: false, custom: [] };
    const st = S.st;
    let layers = [], active = 0, layerSeq = 1;
    let undo = [], redo = [];
    let act = null;          // 正在編輯的形狀／直線／曲線／多邊形
    let sel = null;          // 選取範圍
    let drag = null;         // 正在拖的東西
    let stroke = null;       // 正在畫的筆畫
    let textBox = null;
    let guides = [], guideOn = true;
    let clip = null;         // 剪貼簿
    let lastClickT = 0;

    host.innerHTML = `
      <div class="pt-app">
        <div class="pt-top0"><button class="pt-b pt-mb" data-k="filemenu">檔案</button><button class="pt-b pt-mb" data-k="editmenu">編輯</button><button class="pt-b pt-mb" data-k="viewmenu">檢視</button><i class="pt-v"></i><button class="pt-b" data-k="save" title="存檔（下載圖片）">${ico('save')}</button><i class="pt-v"></i><button class="pt-b" data-k="undo" title="復原 (Ctrl+Z)">${ico('undo')}</button><button class="pt-b" data-k="redo" title="重做 (Ctrl+Y)">${ico('redo')}</button><span class="pt-grow"></span><b id="ptNow"></b></div>
        <div class="pt-ribbon">
          <div class="pt-grp" data-g="sel"><div class="pt-row"><div class="pt-split"><button class="pt-b" data-k="tool:rsel" title="選取">${ico('rsel', 30)}</button><button class="pt-b pt-dd pt-only" data-k="selmenu" title="選取項目的其他功能"></button></div></div><div class="pt-gl">選取項目</div></div>
          <div class="pt-grp" data-g="img"><div class="pt-row">
            <div class="pt-col"><button class="pt-b" data-k="crop" title="裁剪（剪成選取的範圍）">${ico('crop')}</button><button class="pt-b" data-k="rmbg" title="移除背景（先選取，再按）">${ico('rmbg')}</button></div>
            <div class="pt-col"><button class="pt-b pt-dd" data-k="rotmenu" title="旋轉">${ico('rot')}</button><button class="pt-b pt-dd" data-k="flipmenu" title="翻轉">${ico('flip')}</button></div>
            <button class="pt-b pt-big" data-k="resize" title="調整大小與傾斜">${ico('resize', 30)}</button>
          </div><div class="pt-gl">影像</div></div>
          <div class="pt-grp" data-g="tools"><div class="pt-row">
            <div class="pt-col"><button class="pt-b" data-k="tool:pencil" title="鉛筆">${ico('pencil')}</button><button class="pt-b" data-k="tool:eraser" title="橡皮擦">${ico('eraser')}</button></div>
            <div class="pt-col"><button class="pt-b" data-k="tool:fill" title="填滿（油漆桶）">${ico('fill')}</button><button class="pt-b" data-k="tool:picker" title="色彩選擇器（滴管）">${ico('picker')}</button></div>
            <div class="pt-col"><button class="pt-b" data-k="tool:text" title="文字">${ico('text')}</button><button class="pt-b" data-k="tool:zoom" title="放大鏡（左鍵放大、右鍵縮小）">${ico('zoom')}</button></div>
          </div><div class="pt-gl">工具</div></div>
          <div class="pt-grp" data-g="brush"><div class="pt-row"><button class="pt-b pt-big pt-dd pt-brush" data-k="brushmenu" title="筆刷">${ico('brush', 30)}<small id="ptBrushName" hidden>筆刷</small></button></div><div class="pt-gl">筆刷</div></div>
          <div class="pt-grp pt-shapes" data-g="shape"><div class="pt-row"><div class="pt-shgrid">${SHAPES.map(([k, n]) => `<button class="pt-b pt-sh" data-k="shape:${k}" title="${n}"><img alt="${n}" data-ico="${k}"></button>`).join('')}</div>
            <div class="pt-col"><button class="pt-b pt-dd" data-k="outmenu" title="外框">${ico('out')}<small></small></button><button class="pt-b pt-dd" data-k="fillmenu" title="填滿">${ico('shfill')}<small></small></button></div>
            <div class="pt-split"><button class="pt-b pt-big pt-dd pt-brush" data-k="sizemenu" title="大小（線條粗細）">${ico('lines', 28)}</button></div></div><div class="pt-gl">形狀</div></div>
          <div class="pt-grp" data-g="color"><div class="pt-row">
            <div class="pt-slots"><button class="pt-slot" data-k="slot:1" title="色彩 1（左鍵、外框）"><i id="ptC1"></i><small>色彩1</small></button><button class="pt-slot" data-k="slot:2" title="色彩 2（右鍵、填滿、橡皮擦）"><i id="ptC2"></i><small>色彩2</small></button></div>
            <div class="pt-pal">${PALETTE.map(c => `<button class="pt-sw" data-k="pal:${c}" style="background:${c}" aria-label="${COLOR_NAMES[c] || c}"></button>`).join('')}<span class="pt-custom" id="ptCustom"></span></div>
            <label class="pt-b pt-edit" data-k="editcolor" title="編輯色彩"><i class="pt-wheel"></i><input type="color" id="ptPick" value="#ff8800"></label>
          </div><div class="pt-gl">色彩</div></div>
          <div class="pt-grp" data-g="layer"><div class="pt-row"><button class="pt-b pt-big" data-k="layers" title="圖層">${ico('layers', 30)}</button></div><div class="pt-gl">圖層</div></div>
        </div>
        <div class="pt-textbar" id="ptTextbar" hidden>
          <select id="ptFont"><option value="Microsoft JhengHei">微軟正黑體</option><option value="DFKai-SB, BiauKai, KaiTi, serif">標楷體</option><option value="Arial">Arial</option><option value="Comic Sans MS, cursive">Comic Sans</option></select>
          <select id="ptFsize">${[12, 16, 20, 24, 28, 36, 48, 60, 72].map(n => `<option ${n === 28 ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <button class="pt-b pt-tog" data-k="tb:bold"><b>B</b></button><button class="pt-b pt-tog" data-k="tb:italic"><i>I</i></button><button class="pt-b pt-tog" data-k="tb:underline"><u>U</u></button>
          <button class="pt-b pt-tog" data-k="tb:bg" title="背景用色彩 2 填滿（不透明）">背景：透明</button>
          <button class="pt-b" data-k="tb:done">✔ 完成文字</button>
        </div>
        <div class="pt-body">
          <div class="pt-side">
            <div class="pt-sl"><span title="粗細">${ico('lines', 20)}</span><input type="range" id="ptSize" min="1" max="50" value="4" orient="vertical"><b id="ptSizeV">4</b></div>
            <div class="pt-sl"><span title="透明度">${ico('drop', 20)}</span><input type="range" id="ptAlpha" min="10" max="100" value="100" orient="vertical"><b id="ptAlphaV">100%</b></div>
            <button class="pt-b pt-tog pt-shift" data-k="shiftlock" title="平板沒有鍵盤時，按這裡等於按住 Shift">⇧<small>Shift</small></button>
          </div>
          <div class="pt-scroll" id="ptScroll"><div class="pt-stage" id="ptStage">
            <canvas class="pt-cv" id="ptView"></canvas><canvas class="pt-cv" id="ptGuide"></canvas><canvas class="pt-cv pt-top" id="ptOver"></canvas>${opts.canResize ? '<i class="pt-h e" data-h="e"></i><i class="pt-h s" data-h="s"></i><i class="pt-h se" data-h="se"></i>' : ''}
          </div></div>
          <div class="pt-layers" id="ptLayers" hidden></div>
        </div>
        <div class="pt-status"><span id="ptPos">📍 0, 0 px</span><span id="ptSelSz"></span><span id="ptCvSz"></span><span class="pt-grow"></span>
          <label class="pt-gtog"><input type="checkbox" id="ptGuideTog" checked> 顯示描描看虛線</label>
          <button class="pt-b" data-k="zoomout">－</button><span id="ptZoomV">100%</span><button class="pt-b" data-k="zoomin">＋</button><button class="pt-b" data-k="zoomfit">符合視窗</button>
        </div>
        <div class="pt-menu" id="ptMenu" hidden></div>
        <div class="pt-cname" id="ptCname" aria-hidden="true" hidden><i></i><b></b></div>
        <div class="pt-dlg" id="ptDlg" hidden></div>
      </div>`;
    const $ = id => host.querySelector('#' + id);
    const view = $('ptView'), gcv = $('ptGuide'), over = $('ptOver'), stage = $('ptStage');
    const vctx = view.getContext('2d'), gctx = gcv.getContext('2d'), octx = over.getContext('2d');
    host.querySelectorAll('img[data-ico]').forEach(im => { im.src = shapeIcon(im.dataset.ico); });

    function newLayer(name) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return { id: layerSeq++, name: name || ('圖層 ' + layerSeq), cv, ctx: cv.getContext('2d', { willReadFrequently: true }), visible: true }; }
    function setSize(w, h) {
      W = w; H = h;
      [view, gcv, over].forEach(c => { c.width = W; c.height = H; });
      applyZoom();
      $('ptCvSz').textContent = `${W} × ${H} px`;
    }
    S.reset = function (w, h) {
      commitAll(true);
      setSize(w || W, h || H);
      layerSeq = 1;
      layers = [newLayer('背景')]; layers[0].ctx.fillStyle = '#ffffff'; layers[0].ctx.fillRect(0, 0, W, H);
      active = 0; undo = []; redo = []; act = null; sel = null; stroke = null;
      render(); renderLayers(); drawGuides();
    };
    const L = () => layers[active];
    S.size = () => ({ w: W, h: H });

    // ── 畫面 ──
    function render() {
      vctx.clearRect(0, 0, W, H);
      layers.forEach((ly, i) => { if (ly.visible) vctx.drawImage(ly.cv, 0, 0); });
      renderOver();
    }
    function renderOver(cursor) {
      octx.clearRect(0, 0, W, H);
      if (stroke && stroke.cv) { octx.globalAlpha = stroke.alpha; octx.drawImage(stroke.cv, 0, 0); octx.globalAlpha = 1; }
      if (act) { drawAct(octx, act, true); drawHandles(act); }
      if (sel) {
        octx.save();
        if (sel.img) { octx.globalAlpha = 1; octx.drawImage(sel.img, sel.x, sel.y, sel.w, sel.h); }
        octx.setLineDash([5, 4]); octx.strokeStyle = '#1a73e8'; octx.lineWidth = 1 / st.zoom;
        octx.strokeRect(sel.x + 0.5, sel.y + 0.5, sel.w, sel.h);
        octx.restore();
        handlesFor(sel).forEach(h => dot(h[0], h[1]));
      }
      if (drag && (drag.kind === 'rsel' || drag.kind === 'zoombox')) { octx.save(); octx.setLineDash([5, 4]); octx.strokeStyle = '#1a73e8'; const r = norm(drag.a, drag.b); octx.strokeRect(r.x + 0.5, r.y + 0.5, r.w, r.h); octx.restore(); }
      if (drag && drag.kind === 'fsel') { octx.save(); octx.setLineDash([4, 3]); octx.strokeStyle = '#1a73e8'; octx.beginPath(); drag.pts.forEach((p, i) => (i ? octx.lineTo(p[0], p[1]) : octx.moveTo(p[0], p[1]))); octx.stroke(); octx.restore(); }
      if (act && act.kind === 'polygon' && !act.closed && cursor) { octx.save(); octx.strokeStyle = st.c1; octx.lineWidth = st.size; octx.globalAlpha = 0.6; const lp = act.pts[act.pts.length - 1]; octx.beginPath(); octx.moveTo(lp[0], lp[1]); octx.lineTo(cursor[0], cursor[1]); octx.stroke(); octx.restore(); if (act.pts.length >= 3 && dist(cursor, act.pts[0]) < 14) { octx.beginPath(); octx.arc(act.pts[0][0], act.pts[0][1], 9, 0, Math.PI * 2); octx.strokeStyle = '#ff6a00'; octx.lineWidth = 2; octx.stroke(); } }
    }
    function dot(x, y) { const r = 4 / st.zoom; octx.fillStyle = '#fff'; octx.strokeStyle = '#1a73e8'; octx.lineWidth = 1.2 / st.zoom; octx.beginPath(); octx.rect(x - r, y - r, r * 2, r * 2); octx.fill(); octx.stroke(); }
    function handlesFor(b) { const x = b.x, y = b.y, w = b.w, h = b.h; return [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]]; }
    function actBox(a) {
      if (a.kind === 'line') return norm(a.p0, a.p1);
      if (a.kind === 'curve') { const b = bboxPts(curvePts([a.p0, a.c1, a.c2, a.p3], 30)); return b; }
      if (a.kind === 'polygon') return bboxPts(a.pts);
      return norm(a.a, a.b);
    }
    function bboxPts(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
    function drawHandles(a) {
      if (a.kind === 'line') { dot(a.p0[0], a.p0[1]); dot(a.p1[0], a.p1[1]); return; }
      if (a.kind === 'curve') { dot(a.p0[0], a.p0[1]); dot(a.p3[0], a.p3[1]); return; }
      if (a.kind === 'polygon' && !a.closed) { a.pts.forEach(p => dot(p[0], p[1])); return; }
      const b = actBox(a); octx.save(); octx.setLineDash([4, 3]); octx.strokeStyle = '#1a73e8'; octx.lineWidth = 1 / st.zoom; octx.strokeRect(b.x, b.y, b.w, b.h); octx.restore();
      handlesFor(b).forEach(h => dot(h[0], h[1]));
    }
    function drawAct(g, a, preview) {
      g.save(); g.globalAlpha = a.alpha; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = a.size; g.strokeStyle = a.c1; g.fillStyle = a.c2;
      if (a.kind === 'line') { g.beginPath(); g.moveTo(a.p0[0], a.p0[1]); g.lineTo(a.p1[0], a.p1[1]); g.stroke(); }
      else if (a.kind === 'curve') { g.beginPath(); g.moveTo(a.p0[0], a.p0[1]); g.bezierCurveTo(a.c1[0], a.c1[1], a.c2[0], a.c2[1], a.p3[0], a.p3[1]); g.stroke(); }
      else if (a.kind === 'polygon') {
        g.beginPath(); a.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        if (a.closed) { g.closePath(); if (a.fill === 'solid') g.fill('evenodd'); if (a.outline === 'solid') g.stroke(); } else g.stroke();
      } else {
        const b = norm(a.a, a.b), P = shapePath(a.kind, b.x, b.y, b.w, b.h);
        if (a.fill === 'solid') g.fill(P);
        if (a.outline === 'solid' || a.fill !== 'solid') { if (a.outline !== 'solid') { g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeStyle = '#999'; if (!preview) { g.restore(); return; } } g.stroke(P); }
      }
      g.restore();
    }

    // ── 歷史 ──
    function snap(kind) {
      if (kind === 'all') return { kind: 'all', W, H, active, layers: layers.map(l => ({ id: l.id, name: l.name, visible: l.visible, cv: cloneCv(l.cv) })) };
      return { kind: 'px', id: L().id, cv: cloneCv(L().cv) };
    }
    function cloneCv(c) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; }
    function pushUndo(kind) { undo.push(snap(kind)); if (undo.length > 25) undo.shift(); redo = []; }
    function restore(s) {
      if (s.kind === 'all') {
        const cur = snap('all');
        setSize(s.W, s.H);
        layers = s.layers.map(l => { const ly = newLayer(l.name); ly.id = l.id; ly.visible = l.visible; ly.ctx.drawImage(l.cv, 0, 0); return ly; });
        layerSeq = Math.max(...layers.map(l => l.id)) + 1; active = clamp(s.active, 0, layers.length - 1);
        return cur;
      }
      const ly = layers.find(l => l.id === s.id); if (!ly) return null;
      const cur = { kind: 'px', id: ly.id, cv: cloneCv(ly.cv) };
      ly.ctx.clearRect(0, 0, W, H); ly.ctx.drawImage(s.cv, 0, 0);
      return cur;
    }
    S.undo = function () { commitAll(); const s = undo.pop(); if (!s) { emit('undo', { empty: true }); return; } const cur = restore(s); if (cur) redo.push(cur); render(); renderLayers(); emit('undo'); };
    S.redo = function () { commitAll(); const s = redo.pop(); if (!s) { emit('redo', { empty: true }); return; } const cur = restore(s); if (cur) undo.push(cur); render(); renderLayers(); emit('redo'); };

    // ── 送出（形狀、選取、文字、曲線） ──
    function commitAct() {
      if (!act) return;
      const a = act; act = null;
      if (a.kind === 'polygon' && (!a.closed && a.pts.length < 2)) { renderOver(); return; }
      if (a.kind === 'curve' && a.phase === 0) { renderOver(); return; }
      pushUndo('px');
      drawAct(L().ctx, a, false);
      render(); renderLayers();
      const base = { c1: a.c1, c2: a.c2, size: a.size, alpha: a.alpha, layer: active, layerId: L().id, edits: a.edits || 0, resized: !!a.resized, moved: !!a.moved };
      if (a.kind === 'line') emit('line', Object.assign(base, { p0: a.p0, p1: a.p1, len: dist(a.p0, a.p1), angle: Math.atan2(a.p1[1] - a.p0[1], a.p1[0] - a.p0[0]) * 180 / Math.PI, shift: !!a.shift }));
      else if (a.kind === 'curve') emit('curve', Object.assign(base, { p0: a.p0, c1: a.c1, c2: a.c2, p3: a.p3, bends: a.bends, pts: curvePts([a.p0, a.c1, a.c2, a.p3], 40) }));
      else if (a.kind === 'polygon') emit('polygon', Object.assign(base, { pts: a.pts.slice(), n: a.pts.length, closed: !!a.closed, outline: a.outline, fill: a.fill, box: bboxPts(a.pts) }));
      else { const b = norm(a.a, a.b); emit('shape', Object.assign(base, { kind: a.kind, x: b.x, y: b.y, w: b.w, h: b.h, outline: a.outline, fill: a.fill, shift: !!a.shift })); }
    }
    function liftSel(r, path) {
      const ly = L(), img = document.createElement('canvas'); img.width = Math.max(1, r.w); img.height = Math.max(1, r.h);
      const g = img.getContext('2d');
      if (path) { g.save(); g.translate(-r.x, -r.y); g.beginPath(); path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip(); g.drawImage(ly.cv, 0, 0); g.restore(); }
      else g.drawImage(ly.cv, -r.x, -r.y);
      pushUndo('px');
      // 原來的地方：背景圖層補上色彩 2，其他圖層變透明
      ly.ctx.save();
      if (path) { ly.ctx.beginPath(); path.forEach((p, i) => (i ? ly.ctx.lineTo(p[0], p[1]) : ly.ctx.moveTo(p[0], p[1]))); ly.ctx.closePath(); ly.ctx.clip(); }
      if (active === 0) { ly.ctx.fillStyle = st.c2; ly.ctx.fillRect(r.x, r.y, r.w, r.h); } else ly.ctx.clearRect(r.x, r.y, r.w, r.h);
      ly.ctx.restore();
      sel = { x: r.x, y: r.y, w: r.w, h: r.h, img, src: { x: r.x, y: r.y, w: r.w, h: r.h }, path: path || null, moved: false, transformed: false };
      if (st.transparentSel) makeTransparent(sel);
      render();
      emit('select', { free: !!path, x: r.x, y: r.y, w: r.w, h: r.h });
      updateStatus();
    }
    function makeTransparent(s) {
      const g = s.img.getContext('2d'), d = g.getImageData(0, 0, s.img.width, s.img.height), c = hex2rgb(st.c2);
      for (let i = 0; i < d.data.length; i += 4) if (Math.abs(d.data[i] - c[0]) < 24 && Math.abs(d.data[i + 1] - c[1]) < 24 && Math.abs(d.data[i + 2] - c[2]) < 24) d.data[i + 3] = 0;
      g.putImageData(d, 0, 0); s.transparent = true;
    }
    function commitSel() {
      if (!sel) return;
      const s = sel; sel = null;
      if (s.img && !s.deleted) L().ctx.drawImage(s.img, s.x, s.y, s.w, s.h);
      render(); renderLayers(); updateStatus();
      emit('selCommit', { moved: s.moved, dx: s.x - s.src.x, dy: s.y - s.src.y, transparent: !!s.transparent, x: s.x, y: s.y, w: s.w, h: s.h, pasted: !!s.pasted, scaled: s.w !== s.src.w || s.h !== s.src.h });
    }
    function commitText() {
      if (!textBox) return;
      const tb = textBox; textBox = null;
      const txt = tb.el.value; tb.el.remove(); $('ptTextbar').hidden = true;
      if (!txt.trim()) { renderOver(); return; }
      pushUndo('px');
      const g = L().ctx, fs = st.fsize;
      g.save(); g.globalAlpha = st.alpha / 100;
      g.font = `${st.italic ? 'italic ' : ''}${st.bold ? 'bold ' : ''}${fs}px ${st.font}`; g.textBaseline = 'top';
      const lines = txt.split('\n'), lh = fs * 1.25, wmax = Math.max(...lines.map(l => g.measureText(l).width));
      if (st.textBg) { g.fillStyle = st.c2; g.fillRect(tb.x, tb.y, wmax + 8, lines.length * lh + 6); }
      g.fillStyle = st.c1;
      lines.forEach((l, i) => { g.fillText(l, tb.x + 4, tb.y + 3 + i * lh); if (st.underline) g.fillRect(tb.x + 4, tb.y + 3 + i * lh + fs * 1.05, g.measureText(l).width, Math.max(1, fs / 14)); });
      g.restore();
      render(); renderLayers();
      emit('text', { text: txt, x: tb.x, y: tb.y, size: fs, c1: st.c1, bold: st.bold, italic: st.italic, underline: st.underline, font: st.font, bg: st.textBg, layer: active });
    }
    function commitAll(silent) { if (stroke) endStroke(); commitText(); commitAct(); commitSel(); }
    S.commitAll = commitAll;

    // ── 工具切換 ──
    function setTool(t, sub) {
      if (t !== 'shape' || (act && sub && act.kind !== sub && !(act.kind !== 'line' && act.kind !== 'curve' && act.kind !== 'polygon' && sub !== 'line' && sub !== 'curve' && sub !== 'polygon'))) commitAct();
      if (t !== 'text') commitText();
      if (t !== 'rsel' && t !== 'fsel') commitSel();
      // v3.180.1：自由畫布的橡皮擦自己記粗細（一開始 24，不然 4 點細細的很難擦），換回別的工具就恢復原來的粗細
      if (opts.easyErase && (t === 'eraser') !== (st.tool === 'eraser')) { if (t === 'eraser') { st.penSize = st.size; st.size = st.erSize || 24; } else { st.erSize = st.size; st.size = st.penSize || 4; } }
      st.tool = t;
      if (t === 'brush' && sub) st.brush = sub;
      if (t === 'shape' && sub) { st.shape = sub; if (act && act.kind !== 'line' && act.kind !== 'curve' && act.kind !== 'polygon' && sub !== 'line' && sub !== 'curve' && sub !== 'polygon') { act.kind = sub; renderOver(); } }
      $('ptTextbar').hidden = t !== 'text';
      paintUI();
      emit('tool', { tool: t, brush: st.brush, shape: st.shape });
    }
    S.setTool = setTool;
    function setColor(slot, c, how) {
      if (slot === 2) st.c2 = c; else st.c1 = c;
      if (act) { if (slot === 2) act.c2 = c; else act.c1 = c; act.edits = (act.edits || 0) + 1; renderOver(); }
      paintUI();
      emit('color', { slot, color: c, how: how || 'palette' });
    }
    S.setColor = setColor;
    // v3.182.0（學生回報：換了顏色還是黑色）：點到色彩 2 再選顏色，鉛筆用的色彩 1 不會變。自由畫布直接幫他換到色彩 1；闖關只提醒
    function slotFor() {
      if (st.slot === 1 || !['pencil', 'brush', 'text'].includes(st.tool)) return st.slot;
      if (opts.easyErase) { st.slot = 1; toast('鉛筆和筆刷用的是「色彩 1」，已經幫你換好了！'); return 1; }
      if (!opts.exam) toast('你現在換的是「色彩 2」。鉛筆和筆刷用的是「色彩 1」，要先點色彩 1 再選顏色喔。'); return 2;
    }

    // ── 介面狀態 ──
    function paintUI() {
      host.querySelectorAll('[data-k^="tool:"]').forEach(b => b.classList.toggle('on', b.dataset.k === 'tool:' + st.tool));
      host.querySelectorAll('[data-k^="shape:"]').forEach(b => b.classList.toggle('on', st.tool === 'shape' && b.dataset.k === 'shape:' + st.shape));
      const bm = host.querySelector('[data-k="brushmenu"]'); bm.classList.toggle('on', st.tool === 'brush'); $('ptBrushName').textContent = BRUSH_NAME[st.brush];
      $('ptC1').style.background = st.c1; $('ptC2').style.background = st.c2;
      host.querySelector('[data-k="slot:1"]').classList.toggle('on', st.slot === 1); host.querySelector('[data-k="slot:2"]').classList.toggle('on', st.slot === 2);
      host.querySelector('[data-k="shiftlock"]').classList.toggle('on', st.shiftLock);
      host.querySelector('[data-k="outmenu"]').querySelector('small').textContent = '外框：' + (st.outline === 'solid' ? '純色' : '無');
      host.querySelector('[data-k="fillmenu"]').querySelector('small').textContent = '填滿：' + (st.fill === 'solid' ? '純色' : '無');
      $('ptNow').textContent = `現在：${st.tool === 'brush' ? BRUSH_NAME[st.brush] : TOOL_NAME[st.tool]}`;   // v3.180.1：看得到手上是哪個工具
      $('ptSize').value = st.size; $('ptSizeV').textContent = st.size; $('ptAlpha').value = st.alpha; $('ptAlphaV').textContent = st.alpha + '%';
      ['bold', 'italic', 'underline'].forEach(k => host.querySelector(`[data-k="tb:${k}"]`).classList.toggle('on', st[k]));
      const bg = host.querySelector('[data-k="tb:bg"]'); bg.classList.toggle('on', st.textBg); bg.textContent = '背景：' + (st.textBg ? '不透明' : '透明');
      $('ptCustom').innerHTML = st.custom.map(c => `<button class="pt-sw" data-k="pal:${c}" style="background:${c}" aria-label="自訂色彩 ${c}"></button>`).join('') + '<i class="pt-sw pt-no"></i>'.repeat(Math.max(0, 10 - st.custom.length));
      $('ptSize').style.setProperty('--v', (st.size - 1) / 49 * 100 + '%'); $('ptAlpha').style.setProperty('--v', (st.alpha - 10) / 90 * 100 + '%');
      over.style.cursor = { pencil: 'crosshair', brush: 'crosshair', eraser: 'cell', fill: 'copy', picker: 'crosshair', text: 'text', zoom: 'zoom-in', shape: 'crosshair', rsel: 'crosshair', fsel: 'crosshair' }[st.tool] || 'default';
    }
    function updateStatus() { $('ptSelSz').textContent = sel ? `⬚ ${Math.round(sel.w)} × ${Math.round(sel.h)} px` : ''; }
    function applyZoom() { stage.style.width = (W * st.zoom) + 'px'; stage.style.height = (H * st.zoom) + 'px'; $('ptZoomV').textContent = Math.round(st.zoom * 100) + '%'; }
    function setZoom(z, at) { const old = st.zoom; st.zoom = clamp(Math.round(z * 100) / 100, 0.25, 8); applyZoom(); if (at) { const sc = $('ptScroll'); sc.scrollLeft = at[0] * st.zoom - sc.clientWidth / 2; sc.scrollTop = at[1] * st.zoom - sc.clientHeight / 2; } renderOver(); if (old !== st.zoom) emit('zoom', { zoom: st.zoom }); }
    S.setZoom = setZoom;
    function fitZoom() { const sc = $('ptScroll'); const z = Math.min((sc.clientWidth - 24) / W, (sc.clientHeight - 24) / H); setZoom(clamp(Math.floor(z * 20) / 20, 0.25, 2)); }
    S.fitZoom = fitZoom;
    // v3.82.0：工具列永遠排成一排（像 Win11 小畫家）；畫面太窄時整排等比例縮小，不換行
    S.fitRibbon = function () {
      const rb = host.querySelector('.pt-ribbon'); if (!rb) return 1;
      rb.style.zoom = ''; const need = rb.scrollWidth, have = rb.clientWidth;
      const z = need > have + 1 && have > 0 ? Math.max(0.5, Math.floor(have / need * 1000) / 1000) : 1;
      if (z < 1) rb.style.zoom = String(z);
      return z;
    };
    // 畫布區的高度（配合螢幕，讓整個小畫家不用上下捲）
    S.setViewH = function (h) {
      const v = Math.round(h) + 'px'; $('ptScroll').style.height = v; $('ptLayers').style.height = v;
      // 左邊的粗細／透明度拉桿跟著變矮，才不會把整個小畫家撐高
      const sl = Math.round(clamp((h - 200) / 2, 50, 130)) + 'px'; host.querySelectorAll('.pt-sl input').forEach(i => { i.style.height = sl; });
    };

    // ── 圖層面板 ──
    function renderLayers() {
      const box = $('ptLayers'); if (box.hidden) return;
      box.innerHTML = `<div class="pt-lyh"><b>📚 圖層</b><button class="pt-b" data-k="ly:add" title="新增圖層">＋ 新增</button></div>
        ${layers.slice().reverse().map(ly => { const i = layers.indexOf(ly); return `<div class="pt-ly${i === active ? ' on' : ''}" data-ly="${i}"><canvas width="72" height="45" data-th="${i}"></canvas><span>${esc(ly.name)}</span>
          <button class="pt-b pt-eye" data-k="ly:eye:${i}" title="${ly.visible ? '隱藏圖層' : '顯示圖層'}">${ly.visible ? '👁️' : '🚫'}</button></div>`; }).join('')}
        <div class="pt-lybtns"><button class="pt-b" data-k="ly:up" title="往上移">⬆️ 上移</button><button class="pt-b" data-k="ly:down" title="往下移">⬇️ 下移</button><button class="pt-b" data-k="ly:merge" title="向下合併">⤵️ 合併</button><button class="pt-b" data-k="ly:del" title="刪除圖層">🗑️ 刪除</button></div>
        <p class="pt-lytip">上面的圖層會蓋住下面的。點一個圖層，之後畫的東西就畫在那一層。</p>`;
      box.querySelectorAll('canvas[data-th]').forEach(c => { const ly = layers[+c.dataset.th], g = c.getContext('2d'); g.fillStyle = '#eee'; for (let y = 0; y < 45; y += 6) for (let x = 0; x < 72; x += 6) if ((x + y) / 6 % 2 === 0) g.fillRect(x, y, 6, 6); g.drawImage(ly.cv, 0, 0, 72, 45); });
      box.querySelectorAll('.pt-ly').forEach(el => el.addEventListener('click', ev => { if (ev.target.closest('[data-k]')) return; commitAll(); active = +el.dataset.ly; renderLayers(); emit('layerSelect', { index: active, count: layers.length }); }));
    }
    function layerOp(op, i) {
      commitAll();
      if (op === 'add') { pushUndo('all'); const ly = newLayer('圖層 ' + (layers.length + 1)); layers.splice(active + 1, 0, ly); active = active + 1; emit('layerAdd', { index: active, count: layers.length }); }
      else if (op === 'eye') { layers[i].visible = !layers[i].visible; emit('layerEye', { index: i, visible: layers[i].visible }); }
      else if (op === 'up' && active < layers.length - 1) { pushUndo('all'); const t = layers[active]; layers[active] = layers[active + 1]; layers[active + 1] = t; active++; emit('layerMove', { dir: 'up', index: active }); }
      else if (op === 'down' && active > 0) { pushUndo('all'); const t = layers[active]; layers[active] = layers[active - 1]; layers[active - 1] = t; active--; emit('layerMove', { dir: 'down', index: active }); }
      else if (op === 'del' && layers.length > 1) { pushUndo('all'); layers.splice(active, 1); active = Math.max(0, active - 1); emit('layerDel', { count: layers.length }); }
      else if (op === 'merge' && active > 0) { pushUndo('all'); const top = layers[active]; if (top.visible) layers[active - 1].ctx.drawImage(top.cv, 0, 0); layers.splice(active, 1); active--; emit('layerMerge', { count: layers.length }); }
      render(); renderLayers();
    }
    S.layerOp = layerOp;

    // ── 選單（筆刷、外框、填滿、旋轉、翻轉） ──
    function openMenu(k, btn) {
      const m = $('ptMenu'), r = btn.getBoundingClientRect(), hr = host.querySelector('.pt-app').getBoundingClientRect();
      let items = [];
      if (k === 'brushmenu') items = BRUSHES.map(([b, n]) => [`brush:${b}`, `${n}`, st.tool === 'brush' && st.brush === b]);
      if (k === 'outmenu') items = [['out:solid', '純色（用色彩 1）', st.outline === 'solid'], ['out:none', '無外框', st.outline === 'none']];
      if (k === 'fillmenu') items = [['fill:none', '不填滿', st.fill === 'none'], ['fill:solid', '純色（用色彩 2）', st.fill === 'solid']];
      if (k === 'rotmenu') items = [['rot:90', '向右旋轉 90°'], ['rot:-90', '向左旋轉 90°'], ['rot:180', '旋轉 180°']];
      // v3.182.0：功能表（位置照 Windows 11）
      if (k === 'selmenu') items = [['tool:rsel', '矩形', st.tool === 'rsel'], ['tool:fsel', '任意形狀', st.tool === 'fsel'], ['selall', '全選　Ctrl+A'], ['selinv', '反轉選取'], ['del', '刪除　Delete'], ['transp', '透明選取', st.transparentSel]];
      if (k === 'filemenu') items = [...(opts.onNew ? [['newcv', '開新檔案']] : []), ['save', '另存圖片（下載）']];
      if (k === 'editmenu') items = [['cut', '剪下　Ctrl+X'], ['copy', '複製　Ctrl+C'], ['paste', '貼上　Ctrl+V']];
      if (k === 'viewmenu') items = [['zoomin', '放大'], ['zoomout', '縮小'], ['zoom100', '100%'], ['zoomfit', '符合視窗'], ['grid', '格線', stage.classList.contains('grid')]];
      if (k === 'sizemenu') items = [1, 3, 5, 8].map(n => [`sz:${n}`, `${n} px`, st.size === n]);
      if (k === 'flipmenu') items = [['flip:h', '水平翻轉（左右顛倒）'], ['flip:v', '垂直翻轉（上下顛倒）']];
      m.innerHTML = items.map(([kk, n, on]) => `<button class="pt-mi${on ? ' on' : ''}" data-k="${kk}">${k === 'brushmenu' ? `<canvas width="90" height="22" data-bp="${kk.slice(6)}"></canvas>` : k === 'sizemenu' ? `<i style="display:block;width:90px;height:${kk.slice(3)}px;background:#222"></i>` : ''}${esc(n)}</button>`).join('');
      m.querySelectorAll('canvas[data-bp]').forEach(c => { const g = c.getContext('2d'), sd = { r: 7 }; g.globalAlpha = BRUSH_ALPHA[c.dataset.bp] || 1; let p = [6, 14]; for (let x = 10; x < 86; x += 4) { const q = [x, 11 + Math.sin(x / 9) * 6]; strokeSeg(g, c.dataset.bp, p, q, 6, '#3d6fd6', sd); p = q; } });
      m.querySelectorAll('[data-k]').forEach(e => e.classList.toggle('pt-glow', glow.includes(e.dataset.k)));
      m.style.left = clamp(r.left - hr.left, 0, Math.max(0, hr.width - 190)) + 'px'; m.style.top = (r.bottom - hr.top + 4) + 'px';
      m.hidden = false; m.dataset.for = k;
    }
    let glow = [];   // 這一步要框起來的按鈕；收在功能表裡的，打開前先框功能表
    const INMENU = { 'tool:fsel': 'selmenu', selall: 'selmenu', selinv: 'selmenu', del: 'selmenu', transp: 'selmenu', copy: 'editmenu', paste: 'editmenu', cut: 'editmenu' };
    function closeMenu() { $('ptMenu').hidden = true; }

    // ── 影像：旋轉、翻轉、裁剪、調整大小 ──
    function transformCanvas(src, op) {
      const sw = src.width, sh = src.height, swap = op === 'rot:90' || op === 'rot:-90';
      const out = document.createElement('canvas'); out.width = swap ? sh : sw; out.height = swap ? sw : sh;
      const g = out.getContext('2d'); g.save();
      if (op === 'rot:90') { g.translate(sh, 0); g.rotate(Math.PI / 2); }
      else if (op === 'rot:-90') { g.translate(0, sw); g.rotate(-Math.PI / 2); }
      else if (op === 'rot:180') { g.translate(sw, sh); g.rotate(Math.PI); }
      else if (op === 'flip:h') { g.translate(sw, 0); g.scale(-1, 1); }
      else if (op === 'flip:v') { g.translate(0, sh); g.scale(1, -1); }
      g.drawImage(src, 0, 0); g.restore(); return out;
    }
    function imageOp(op) {
      commitAct(); commitText();
      if (sel) {
        const cx = sel.x + sel.w / 2, cy = sel.y + sel.h / 2;
        const img = document.createElement('canvas'); img.width = Math.max(1, Math.round(sel.w)); img.height = Math.max(1, Math.round(sel.h)); img.getContext('2d').drawImage(sel.img, 0, 0, img.width, img.height);
        sel.img = transformCanvas(img, op); sel.w = sel.img.width; sel.h = sel.img.height; sel.x = Math.round(cx - sel.w / 2); sel.y = Math.round(cy - sel.h / 2); sel.transformed = true;
        renderOver(); updateStatus();
      } else {
        pushUndo('all');
        layers.forEach(ly => { const n = transformCanvas(ly.cv, op); ly.cv.width = n.width; ly.cv.height = n.height; ly.ctx.drawImage(n, 0, 0); });
        setSize(layers[0].cv.width, layers[0].cv.height); render(); renderLayers();
      }
      emit(op.startsWith('rot') ? 'rotate' : 'flip', { op, onSel: !!sel });
    }
    S.imageOp = imageOp;
    function crop() {
      if (!sel) { toast('先用「選取」框出要留下來的範圍，再按裁剪。'); emit('crop', { ok: false }); return; }
      const r = { x: Math.round(sel.x), y: Math.round(sel.y), w: Math.round(sel.w), h: Math.round(sel.h) };
      commitSel();
      pushUndo('all');
      layers.forEach(ly => { const n = document.createElement('canvas'); n.width = r.w; n.height = r.h; n.getContext('2d').drawImage(ly.cv, -r.x, -r.y); ly.cv.width = r.w; ly.cv.height = r.h; ly.ctx.drawImage(n, 0, 0); });
      setSize(r.w, r.h); render(); renderLayers();
      emit('crop', { ok: true, w: r.w, h: r.h });
    }
    function resizeDlg() {
      const d = $('ptDlg'), target = sel ? '選取範圍' : '整張圖';
      d.innerHTML = `<div class="pt-dlgbox"><b>↔️ 調整大小與傾斜（${target}）</b>
        <div class="pt-dlgrow">水平 <input type="number" id="ptRh" value="100" min="10" max="400"> %　垂直 <input type="number" id="ptRv" value="100" min="10" max="400"> %</div>
        <label class="pt-dlgrow"><input type="checkbox" id="ptRk" checked> 維持外觀比例（長寬一起變）</label>
        <div class="pt-dlgrow">傾斜：水平 <input type="number" id="ptSh" value="0" min="-60" max="60"> 度　垂直 <input type="number" id="ptSv" value="0" min="-60" max="60"> 度</div>
        <div class="pt-dlgrow"><button class="pt-b pt-ok" data-k="dlg:ok">確定</button><button class="pt-b" data-k="dlg:cancel">取消</button></div></div>`;
      d.hidden = false;
      const h = d.querySelector('#ptRh'), v = d.querySelector('#ptRv'), k = d.querySelector('#ptRk');
      h.addEventListener('input', () => { if (k.checked) v.value = h.value; });
      v.addEventListener('input', () => { if (k.checked) h.value = v.value; });
    }
    function applyResize(ph, pv, sh, sv) {
      const tf = src => {
        const sw = src.width * ph / 100, shh = src.height * pv / 100, kx = Math.tan(sh * Math.PI / 180), ky = Math.tan(sv * Math.PI / 180);
        const ow = Math.max(1, Math.round(sw + Math.abs(kx) * shh)), oh = Math.max(1, Math.round(shh + Math.abs(ky) * sw));
        const out = document.createElement('canvas'); out.width = ow; out.height = oh; const g = out.getContext('2d');
        g.setTransform(sw / src.width, ky * sw / src.width, kx * shh / src.height, shh / src.height, kx < 0 ? -kx * shh : 0, ky < 0 ? -ky * sw : 0);
        g.drawImage(src, 0, 0); return out;
      };
      if (sel) { const n = tf(sel.img); sel.img = n; sel.w = n.width; sel.h = n.height; sel.transformed = true; renderOver(); updateStatus(); }
      else {
        pushUndo('all');
        const bg = layers[0]; const nb = tf(bg.cv);
        layers.forEach((ly, i) => { const n = i === 0 ? nb : tf(ly.cv); ly.cv.width = nb.width; ly.cv.height = nb.height; if (i === 0) { ly.ctx.fillStyle = '#fff'; ly.ctx.fillRect(0, 0, nb.width, nb.height); } ly.ctx.drawImage(n, 0, 0); });
        setSize(nb.width, nb.height); render(); renderLayers();
      }
      emit('resize', { ph, pv, sh, sv, onSel: !!sel });
    }
    S.applyResize = applyResize;

    // ── 複製、貼上、全選、刪除 ──
    function copySel() { if (!sel) { toast('先選取一個範圍，才能複製喔。'); return false; } clip = cloneCv(sel.img); clip._w = sel.w; clip._h = sel.h; emit('copy', { w: sel.w, h: sel.h }); toast('📄 已複製！按「貼上」（Ctrl+V）就會多一份。'); return true; }
    function pasteClip() {
      if (!clip) { toast('剪貼簿是空的，先複製一個選取範圍。'); return false; }
      commitAll(); if (st.tool !== 'rsel' && st.tool !== 'fsel') { st.tool = 'rsel'; paintUI(); }
      const sc = $('ptScroll'), x = clamp(Math.round(sc.scrollLeft / st.zoom) + 10, 0, W - 10), y = clamp(Math.round(sc.scrollTop / st.zoom) + 10, 0, H - 10);
      pushUndo('px');
      sel = { x, y, w: clip._w || clip.width, h: clip._h || clip.height, img: cloneCv(clip), src: { x, y, w: clip._w || clip.width, h: clip._h || clip.height }, moved: false, pasted: true };
      renderOver(); updateStatus(); emit('paste', { x, y, w: sel.w, h: sel.h }); return true;
    }
    function selAll() { commitAll(); st.tool = 'rsel'; paintUI(); liftSel({ x: 0, y: 0, w: W, h: H }); emit('selAll'); }
    // 反轉選取：選到「原本沒選的地方」
    function invSel() {
      if (!sel) { toast('先選取一個範圍，才能反轉喔。'); return; } const s = sel; commitSel(); pushUndo('px'); const ly = L(), c = cloneCv(ly.cv), g = c.getContext('2d'); g.clearRect(s.src.x, s.src.y, s.src.w, s.src.h);
      const ci = ly.ctx.getImageData(s.src.x, s.src.y, Math.max(1, s.src.w), Math.max(1, s.src.h)); ly.ctx.clearRect(0, 0, W, H); if (active === 0) { ly.ctx.fillStyle = st.c2; ly.ctx.fillRect(0, 0, W, H); } ly.ctx.putImageData(ci, s.src.x, s.src.y);
      sel = { x: 0, y: 0, w: W, h: H, img: c, src: { x: 0, y: 0, w: W, h: H }, moved: false }; render(); renderOver(); updateStatus(); emit('selInv', {});
    }
    // 移除背景（簡單版）：從選取範圍的四邊開始，把和邊邊一樣顏色、連在一起的地方變透明
    function removeBg() {
      if (!sel) { toast('先用「選取」把要留下來的東西框起來，再按移除背景。'); return; } const c = sel.img, g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = d.data, Q = [], seen = new Uint8Array(w * h), near = (i, j) => Math.abs(a[i * 4] - a[j * 4]) + Math.abs(a[i * 4 + 1] - a[j * 4 + 1]) + Math.abs(a[i * 4 + 2] - a[j * 4 + 2]) < 40; let n = 0;
      const ps = i => { if (!seen[i]) { seen[i] = 1; Q.push(i); } }; for (let x = 0; x < w; x++) { ps(x); ps((h - 1) * w + x); } for (let y = 0; y < h; y++) { ps(y * w); ps(y * w + w - 1); } const edge = Q.length, cnt = {}; Q.forEach(i => { const k = [a[i * 4] >> 4, a[i * 4 + 1] >> 4, a[i * 4 + 2] >> 4].join(); (cnt[k] = cnt[k] || []).push(i); }); const best = Object.values(cnt).sort((p, q) => q.length - p.length)[0]; if (!edge || !best) return; seen.fill(0); Q.length = 0; best.forEach(ps);
      const ref = best[0]; while (Q.length) { const i = Q.pop(), x = i % w, y = (i / w) | 0; if (!near(i, ref)) continue; a[i * 4 + 3] = 0; n++; if (x) ps(i - 1); if (x < w - 1) ps(i + 1); if (y) ps(i - w); if (y < h - 1) ps(i + w); }
      g.putImageData(d, 0, 0); sel.transparent = true; sel.transformed = true; renderOver(); toast('背景變透明了！把它拖到別的地方看看。'); emit('rmbg', { n });
    }
    // 拉畫布邊邊的小方塊：改畫布大小（自由畫布才有）
    host.querySelectorAll('.pt-h').forEach(el => { let d = null; el.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); commitAll(); try { el.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } d = { x: ev.clientX, y: ev.clientY, w: W, h: H }; });
      el.addEventListener('pointermove', ev => { if (!d) return; const k = el.dataset.h; if (k !== 's') d.w = clamp(Math.round(W + (ev.clientX - d.x) / st.zoom), 100, 1600); if (k !== 'e') d.h = clamp(Math.round(H + (ev.clientY - d.y) / st.zoom), 100, 1200); stage.style.width = d.w * st.zoom + 'px'; stage.style.height = d.h * st.zoom + 'px'; stage.classList.add('rs'); $('ptCvSz').textContent = `${d.w} × ${d.h} px`; });
      const up = () => { if (!d) return; const { w, h } = d; d = null; stage.classList.remove('rs'); if (w === W && h === H) { applyZoom(); return; } pushUndo('all'); layers.forEach((ly, i) => { const c = cloneCv(ly.cv); ly.cv.width = w; ly.cv.height = h; if (!i) { ly.ctx.fillStyle = '#ffffff'; ly.ctx.fillRect(0, 0, w, h); } ly.ctx.drawImage(c, 0, 0); }); setSize(w, h); render(); renderLayers(); emit('canvas', { w, h }); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); });
    function delSel() { if (!sel) return; sel.deleted = true; const s = sel; commitSel(); emit('delete', { w: s.w, h: s.h }); }

    // ── 滑鼠／觸控 ──
    function pos(ev) { const r = over.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; }
    const isShift = ev => !!(ev.shiftKey || st.shiftLock);
    function hitHandle(b, p) { const hs = handlesFor(b), tol = 8 / st.zoom; for (let i = 0; i < hs.length; i++) if (Math.abs(hs[i][0] - p[0]) <= tol && Math.abs(hs[i][1] - p[1]) <= tol) return i; return -1; }
    const inBox = (b, p, pad) => p[0] >= b.x - (pad || 0) && p[0] <= b.x + b.w + (pad || 0) && p[1] >= b.y - (pad || 0) && p[1] <= b.y + b.h + (pad || 0);
    function resizeBox(b, hi, p) {
      let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
      if ([0, 6, 7].includes(hi)) x0 = p[0]; if ([2, 3, 4].includes(hi)) x1 = p[0];
      if ([0, 1, 2].includes(hi)) y0 = p[1]; if ([4, 5, 6].includes(hi)) y1 = p[1];
      return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.max(2, Math.abs(x1 - x0)), h: Math.max(2, Math.abs(y1 - y0)) };
    }
    function constrainLine(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy); return [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len]; }
    function constrainBox(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.max(Math.abs(dx), Math.abs(dy)); return [a[0] + Math.sign(dx || 1) * m, a[1] + Math.sign(dy || 1) * m]; }

    function startStroke(p, ev, tool) {
      const right = ev.button === 2;
      const easy = opts.easyErase && tool === 'eraser';   // v3.180.1：自由畫布一律擦成白色、擦乾淨（闖關和檢定照 Windows：用色彩 2）
      const color = easy ? '#ffffff' : tool === 'eraser' ? st.c2 : right ? st.c2 : st.c1;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const brush = tool === 'brush' ? st.brush : tool;
      const g = cv.getContext('2d');
      stroke = { tool, brush, cv, g, color, pts: [p], len: 0, right, size: st.size, alpha: easy ? 1 : (st.alpha / 100) * (BRUSH_ALPHA[brush] || 1), seed: { r: 7 + Math.floor(Math.random() * 1000) }, erase: tool === 'eraser' && active > 0 };
      if (stroke.erase) { stroke.color = '#ff00ff'; }
      strokeSeg(g, brush, p, p, stroke.size, stroke.color, stroke.seed);
      renderOver();
    }
    function moveStroke(p) {
      const last = stroke.pts[stroke.pts.length - 1];
      strokeSeg(stroke.g, stroke.brush, last, p, stroke.size, stroke.color, stroke.seed);
      stroke.len += dist(last, p); stroke.pts.push(p);
      renderOver();
    }
    function endStroke() {
      const s = stroke; stroke = null; if (!s) return;
      pushUndo('px');
      const g = L().ctx; g.save();
      if (s.erase) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; }
      else g.globalAlpha = s.alpha;
      g.drawImage(s.cv, 0, 0); g.restore();
      render(); renderLayers();
      emit('stroke', { tool: s.tool, brush: s.brush, color: s.tool === 'eraser' ? st.c2 : s.color, right: s.right, size: s.size, rawSize: st.size, alpha: st.alpha, len: s.len, pts: s.pts, box: bboxPts(s.pts), layer: active, layerId: L().id });
    }

    over.addEventListener('contextmenu', ev => ev.preventDefault());
    over.addEventListener('pointerdown', ev => {
      closeMenu();
      if (ev.button === 1) return;
      const p = pos(ev);
      try { over.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      const t = st.tool;
      if (textBox && t === 'text') { commitText(); return; }
      if (t === 'pencil' || t === 'brush' || t === 'eraser') { commitAct(); commitSel(); startStroke(p, ev, t); drag = { kind: 'stroke' }; return; }
      if (t === 'fill') {
        commitAct(); commitSel();
        const ly = L(), img = ly.ctx.getImageData(0, 0, W, H), c = hex2rgb(ev.button === 2 ? st.c2 : st.c1), a = Math.round(255 * st.alpha / 100);
        const before = ly.ctx.getImageData(Math.floor(p[0]), Math.floor(p[1]), 1, 1).data;
        pushUndo('px');
        const n = floodFill(img, p[0], p[1], [c[0], c[1], c[2], 255], 40);
        if (st.alpha < 100 && n) { const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(img, 0, 0); ly.ctx.globalAlpha = a / 255; ly.ctx.drawImage(tmp, 0, 0); ly.ctx.globalAlpha = 1; }
        else ly.ctx.putImageData(img, 0, 0);
        if (!n) undo.pop();
        render(); renderLayers();
        emit('fill', { x: p[0], y: p[1], color: ev.button === 2 ? st.c2 : st.c1, right: ev.button === 2, area: n, ratio: n / (W * H), before: rgb2hex(before[0], before[1], before[2]), layer: active });
        return;
      }
      if (t === 'picker') {
        const d = vctx.getImageData(clamp(Math.floor(p[0]), 0, W - 1), clamp(Math.floor(p[1]), 0, H - 1), 1, 1).data, c = rgb2hex(d[0], d[1], d[2]);
        setColor(ev.button === 2 ? 2 : 1, c, 'picker');
        emit('pick', { color: c, slot: ev.button === 2 ? 2 : 1, x: p[0], y: p[1] });
        return;
      }
      if (t === 'zoom') { setZoom(ev.button === 2 ? st.zoom / 2 : st.zoom * 2, p); return; }
      if (t === 'text') {
        commitAct(); commitSel();
        const ta = document.createElement('textarea'); ta.className = 'pt-ta';
        ta.style.left = (p[0] * st.zoom) + 'px'; ta.style.top = (p[1] * st.zoom) + 'px';
        ta.style.font = `${st.italic ? 'italic ' : ''}${st.bold ? 'bold ' : ''}${st.fsize * st.zoom}px ${st.font}`; ta.style.color = st.c1; ta.style.textDecoration = st.underline ? 'underline' : 'none';
        if (st.textBg) ta.style.background = st.c2;
        stage.appendChild(ta); textBox = { el: ta, x: p[0], y: p[1] };
        setTimeout(() => ta.focus(), 20); emit('textStart', { x: p[0], y: p[1] });
        return;
      }
      if (t === 'rsel' || t === 'fsel') {
        if (sel) {
          const hi = hitHandle(sel, p);
          if (hi >= 0) { drag = { kind: 'selResize', hi, start: Object.assign({}, sel) }; return; }
          if (inBox(sel, p)) { drag = { kind: 'selMove', off: [p[0] - sel.x, p[1] - sel.y] }; return; }
          commitSel();
        }
        drag = t === 'rsel' ? { kind: 'rsel', a: p, b: p } : { kind: 'fsel', pts: [p] };
        return;
      }
      if (t === 'shape') {
        const sh = st.shape;
        // 正在編輯的形狀：拉控制點、搬家
        if (act && act.kind === 'curve' && act.phase > 0) { drag = { kind: 'curveBend', phase: act.phase }; bendCurve(p); return; }
        if (act && act.kind === 'polygon' && !act.closed) {
          const now = Date.now(), dbl = now - lastClickT < 320; lastClickT = now;
          let q = isShift(ev) ? constrainLine(act.pts[act.pts.length - 1], p) : p;
          if ((act.pts.length >= 3 && dist(q, act.pts[0]) < 14) || (dbl && act.pts.length >= 3)) { act.closed = true; act.shift = act.shift || isShift(ev); renderOver(); emit('polyClose', { n: act.pts.length }); return; }
          act.pts.push(q); act.shift = act.shift || isShift(ev); renderOver(p); emit('polyPoint', { n: act.pts.length, p: q });
          return;
        }
        if (act) {
          if (act.kind === 'line') {
            if (dist(p, act.p0) < 9 / st.zoom) { drag = { kind: 'lineEnd', which: 0 }; return; }
            if (dist(p, act.p1) < 9 / st.zoom) { drag = { kind: 'lineEnd', which: 1 }; return; }
            if (distSeg(p, act.p0, act.p1) < 8) { drag = { kind: 'actMove', last: p }; return; }
          } else if (act.kind !== 'curve' || act.phase === 3) {
            const b = actBox(act), hi = hitHandle(b, p);
            if (hi >= 0) { drag = { kind: 'actResize', hi, start: b, src: JSON.parse(JSON.stringify(act)) }; return; }
            if (inBox(b, p)) { drag = { kind: 'actMove', last: p }; return; }
          }
          commitAct(); return;   // 在外面點一下＝蓋章完成（不會順便開始畫新的）
        }
        commitSel();
        const base = { c1: ev.button === 2 ? st.c2 : st.c1, c2: ev.button === 2 ? st.c1 : st.c2, size: st.size, alpha: st.alpha / 100, outline: st.outline, fill: st.fill, edits: 0 };
        if (sh === 'line') act = Object.assign(base, { kind: 'line', p0: p, p1: p });
        else if (sh === 'curve') act = Object.assign(base, { kind: 'curve', p0: p, p3: p, c1: p, c2: p, phase: 0, bends: 0 });
        else if (sh === 'polygon') { act = Object.assign(base, { kind: 'polygon', pts: [p], closed: false, first: true }); lastClickT = Date.now(); }
        else act = Object.assign(base, { kind: sh, a: p, b: p });
        drag = { kind: 'newShape', start: p };
        return;
      }
    });
    function bendCurve(p) {
      if (act.phase === 1) { act.c1 = p; act.c2 = p; } else if (act.phase === 2) act.c2 = p;
      renderOver();
    }
    over.addEventListener('pointermove', ev => {
      const p = pos(ev);
      $('ptPos').textContent = `📍 ${Math.round(p[0])}, ${Math.round(p[1])} px`;
      if (!drag) { if (act && act.kind === 'polygon' && !act.closed) renderOver(isShift(ev) ? constrainLine(act.pts[act.pts.length - 1], p) : p); return; }
      const k = drag.kind;
      if (k === 'stroke') { moveStroke(p); return; }
      if (k === 'rsel') { drag.b = p; renderOver(); return; }
      if (k === 'fsel') { drag.pts.push(p); renderOver(); return; }
      if (k === 'selMove') { sel.x = Math.round(p[0] - drag.off[0]); sel.y = Math.round(p[1] - drag.off[1]); sel.moved = true; renderOver(); return; }
      if (k === 'selResize') { const b = resizeBox(drag.start, drag.hi, p); Object.assign(sel, b); renderOver(); updateStatus(); return; }
      if (k === 'newShape') {
        if (act.kind === 'line') act.p1 = isShift(ev) ? constrainLine(act.p0, p) : p, act.shift = isShift(ev);
        else if (act.kind === 'curve') { act.p3 = isShift(ev) ? constrainLine(act.p0, p) : p; act.c1 = [act.p0[0] + (act.p3[0] - act.p0[0]) / 3, act.p0[1] + (act.p3[1] - act.p0[1]) / 3]; act.c2 = [act.p0[0] + (act.p3[0] - act.p0[0]) * 2 / 3, act.p0[1] + (act.p3[1] - act.p0[1]) * 2 / 3]; }
        else if (act.kind === 'polygon') { const q = isShift(ev) ? constrainLine(act.pts[0], p) : p; act.pts[1] = q; act.shift = isShift(ev); }
        else { act.b = isShift(ev) ? constrainBox(act.a, p) : p; act.shift = isShift(ev); }
        renderOver(); return;
      }
      if (k === 'curveBend') { bendCurve(p); return; }
      if (k === 'lineEnd') { const o = drag.which ? act.p0 : act.p1; const q = isShift(ev) ? constrainLine(o, p) : p; if (drag.which) act.p1 = q; else act.p0 = q; act.edits++; act.resized = true; renderOver(); return; }
      if (k === 'actMove') {
        const dx = p[0] - drag.last[0], dy = p[1] - drag.last[1]; drag.last = p; act.moved = true;
        const mv = q => [q[0] + dx, q[1] + dy];
        if (act.kind === 'line') { act.p0 = mv(act.p0); act.p1 = mv(act.p1); }
        else if (act.kind === 'curve') { act.p0 = mv(act.p0); act.p3 = mv(act.p3); act.c1 = mv(act.c1); act.c2 = mv(act.c2); }
        else if (act.kind === 'polygon') act.pts = act.pts.map(mv);
        else { act.a = mv(act.a); act.b = mv(act.b); }
        renderOver(); return;
      }
      if (k === 'actResize') {
        let nb = resizeBox(drag.start, drag.hi, p);
        if (isShift(ev)) { const m = Math.max(nb.w, nb.h); nb = { x: nb.x, y: nb.y, w: m, h: m }; }
        const sb = drag.start, sx = nb.w / (sb.w || 1), sy = nb.h / (sb.h || 1), T = q => [nb.x + (q[0] - sb.x) * sx, nb.y + (q[1] - sb.y) * sy];
        const src = drag.src;
        if (act.kind === 'polygon') act.pts = src.pts.map(T);
        else if (act.kind === 'curve') { act.p0 = T(src.p0); act.p3 = T(src.p3); act.c1 = T(src.c1); act.c2 = T(src.c2); }
        else { act.a = [nb.x, nb.y]; act.b = [nb.x + nb.w, nb.y + nb.h]; }
        act.resized = true; renderOver(); return;
      }
    });
    function endDrag(ev) {
      if (!drag) return;
      const d = drag; drag = null;
      const p = ev ? pos(ev) : null;
      if (d.kind === 'stroke') { endStroke(); return; }
      if (d.kind === 'rsel') { const r = norm(d.a, d.b); r.x = Math.round(clamp(r.x, 0, W)); r.y = Math.round(clamp(r.y, 0, H)); r.w = Math.round(Math.min(r.w, W - r.x)); r.h = Math.round(Math.min(r.h, H - r.y)); if (r.w > 3 && r.h > 3) liftSel(r); else renderOver(); return; }
      if (d.kind === 'fsel') { const pts = d.pts; if (pts.length > 4) { const b = bboxPts(pts), r = { x: Math.floor(clamp(b.x, 0, W)), y: Math.floor(clamp(b.y, 0, H)), w: Math.ceil(Math.min(b.w, W)), h: Math.ceil(Math.min(b.h, H)) }; if (r.w > 3 && r.h > 3) liftSel(r, pts); else renderOver(); } else renderOver(); return; }
      if (d.kind === 'selMove') { emit('selMove', { dx: sel.x - sel.src.x, dy: sel.y - sel.src.y }); return; }
      if (d.kind === 'selResize') { sel.transformed = true; emit('selResize', { w: sel.w, h: sel.h }); return; }
      if (d.kind === 'newShape') {
        if (act.kind === 'curve') { if (dist(act.p0, act.p3) < 4) { act = null; renderOver(); return; } act.phase = 1; renderOver(); emit('curveLine', {}); return; }
        if (act.kind === 'polygon') { if (act.pts.length < 2 || dist(act.pts[0], act.pts[1]) < 4) { act.pts = [act.pts[0]]; } renderOver(p); emit('polyPoint', { n: act.pts.length }); return; }
        if (act.kind === 'line') { if (dist(act.p0, act.p1) < 3) { act = null; renderOver(); } else emit('shapeDrawn', { kind: 'line' }); return; }
        const b = norm(act.a, act.b); if (b.w < 3 || b.h < 3) { act = null; renderOver(); return; }
        emit('shapeDrawn', { kind: act.kind, x: b.x, y: b.y, w: b.w, h: b.h, shift: !!act.shift });
        return;
      }
      if (d.kind === 'curveBend') { act.bends = act.phase; if (act.phase >= 2) { act.phase = 3; emit('curveBend', { bends: 2 }); commitAct(); } else { act.phase = 2; emit('curveBend', { bends: 1 }); renderOver(); } return; }
      if (d.kind === 'actMove') { emit('shapeEdit', { how: 'move' }); return; }
      if (d.kind === 'actResize' || d.kind === 'lineEnd') { emit('shapeEdit', { how: 'resize' }); return; }
    }
    over.addEventListener('pointerup', endDrag);
    over.addEventListener('pointercancel', endDrag);
    over.addEventListener('dblclick', () => { if (act && act.kind === 'polygon' && !act.closed && act.pts.length >= 3) { act.closed = true; renderOver(); emit('polyClose', { n: act.pts.length }); } });

    // ── 顏色名稱牌（v3.112.2）：瀏覽器內建的小提示不能放大，又會被游標擋住，所以自己畫 ──
    const pal = host.querySelector('.pt-pal');
    let cnameT = 0;
    function hideCname() { clearTimeout(cnameT); $('ptCname').hidden = true; }
    function showCname(b) {
      clearTimeout(cnameT);
      const box = $('ptCname'), app = host.querySelector('.pt-app').getBoundingClientRect(), p = pal.getBoundingClientRect(), r = b.getBoundingClientRect();
      box.querySelector('i').style.background = b.dataset.k.slice(4);
      box.querySelector('b').textContent = b.getAttribute('aria-label');
      box.hidden = false;
      // 放在整個色盤的下面（不是單一顏色的下面），游標停在最下排也擋不到；左右不超出小畫家
      box.style.top = (p.bottom - app.top + 34) + 'px';
      box.style.left = clamp(r.left + r.width / 2 - app.left - box.offsetWidth / 2, 6, Math.max(6, app.width - box.offsetWidth - 8)) + 'px';
    }
    pal.addEventListener('pointerover', ev => { const b = ev.target.closest('.pt-sw'); if (b && ev.pointerType !== 'touch') showCname(b); });
    pal.addEventListener('pointerleave', ev => { if (ev.pointerType !== 'touch') hideCname(); });
    let palTouch = false;   // 舊的 iPad 的 click 沒有 pointerType，用 pointerdown 記
    pal.addEventListener('pointerdown', ev => { palTouch = ev.pointerType === 'touch'; });
    pal.addEventListener('click', ev => { const b = ev.target.closest('.pt-sw'); if (b && palTouch) { showCname(b); cnameT = setTimeout(hideCname, 1600); } });   // 平板沒有「移過去」，點了才顯示一下

    // ── 按鈕 ──
    host.querySelector('.pt-app').addEventListener('click', ev => {
      const b = ev.target.closest('[data-k]'); if (!b || b.tagName === 'LABEL') return;
      const k = b.dataset.k;
      if (/menu$/.test(k)) { if (!$('ptMenu').hidden && $('ptMenu').dataset.for === k) closeMenu(); else openMenu(k, b); return; }
      closeMenu();
      const [a, v, w] = k.split(':');
      if (a === 'tool') setTool(v);
      else if (a === 'brush') setTool('brush', v);
      else if (a === 'shape') setTool('shape', v);
      else if (a === 'out') { st.outline = v; if (act) { act.outline = v; act.edits++; renderOver(); } paintUI(); emit('outline', { value: v }); }
      else if (a === 'fill') { st.fill = v; if (act) { act.fill = v; act.edits++; renderOver(); } paintUI(); emit('fillMode', { value: v }); }
      else if (a === 'slot') { st.slot = +v; paintUI(); emit('slot', { slot: st.slot }); }
      else if (a === 'pal') { setColor(slotFor(), v, 'palette'); }
      else if (a === 'sz') { st.size = +v; if (act) { act.size = st.size; act.edits++; renderOver(); } paintUI(); emit('size', { size: st.size }); }
      else if (k === 'save') { if (opts.onSave) opts.onSave(); }
      else if (k === 'newcv') opts.onNew();
      else if (k === 'cut') { if (copySel()) delSel(); }
      else if (k === 'selinv') invSel();
      else if (k === 'rmbg') removeBg();
      else if (k === 'zoom100') setZoom(1);
      else if (k === 'grid') stage.classList.toggle('grid');
      else if (a === 'rot' || a === 'flip') imageOp(k);
      else if (k === 'crop') crop();
      else if (k === 'resize') resizeDlg();
      else if (k === 'dlg:ok') { const d = $('ptDlg'); const ph = clamp(+d.querySelector('#ptRh').value || 100, 10, 400), pv = clamp(+d.querySelector('#ptRv').value || 100, 10, 400), sh = clamp(+d.querySelector('#ptSh').value || 0, -60, 60), sv = clamp(+d.querySelector('#ptSv').value || 0, -60, 60); d.hidden = true; applyResize(ph, pv, sh, sv); }
      else if (k === 'dlg:cancel') $('ptDlg').hidden = true;
      else if (k === 'selall') selAll();
      else if (k === 'copy') copySel();
      else if (k === 'paste') pasteClip();
      else if (k === 'del') delSel();
      else if (k === 'transp') { st.transparentSel = !st.transparentSel; if (sel && st.transparentSel && !sel.transparent) { makeTransparent(sel); renderOver(); } paintUI(); emit('transp', { on: st.transparentSel }); }
      else if (k === 'layers') { const box = $('ptLayers'); box.hidden = !box.hidden; renderLayers(); emit('layersPanel', { open: !box.hidden }); }
      else if (a === 'ly') layerOp(v, +w);
      else if (k === 'undo') S.undo();
      else if (k === 'redo') S.redo();
      else if (k === 'zoomin') setZoom(st.zoom * 1.25);
      else if (k === 'zoomout') setZoom(st.zoom / 1.25);
      else if (k === 'zoomfit') fitZoom();
      else if (k === 'shiftlock') { st.shiftLock = !st.shiftLock; paintUI(); emit('shiftlock', { on: st.shiftLock }); }
      else if (a === 'tb') {
        if (v === 'done') { commitText(); return; }
        if (v === 'bg') st.textBg = !st.textBg; else st[v] = !st[v];
        if (textBox) { const ta = textBox.el; ta.style.font = `${st.italic ? 'italic ' : ''}${st.bold ? 'bold ' : ''}${st.fsize * st.zoom}px ${st.font}`; ta.style.textDecoration = st.underline ? 'underline' : 'none'; ta.style.background = st.textBg ? st.c2 : 'transparent'; ta.focus(); }
        paintUI();
      }
    });
    host.querySelector('.pt-app').addEventListener('contextmenu', ev => { const b = ev.target.closest('[data-k^="pal:"]'); if (b) { ev.preventDefault(); setColor(2, b.dataset.k.slice(4), 'palette-right'); } });
    $('ptPick').addEventListener('input', ev => { const c = ev.target.value; setColor(slotFor(), c, 'edit'); });
    $('ptPick').addEventListener('change', ev => { const c = ev.target.value; if (!st.custom.includes(c)) { st.custom.unshift(c); st.custom = st.custom.slice(0, 10); } paintUI(); emit('editColor', { color: c }); });
    $('ptSize').addEventListener('input', ev => { st.size = +ev.target.value; if (act) { act.size = st.size; act.edits++; renderOver(); } $('ptSizeV').textContent = st.size; });
    $('ptSize').addEventListener('change', () => emit('size', { size: st.size }));
    $('ptAlpha').addEventListener('input', ev => { st.alpha = +ev.target.value; if (act) { act.alpha = st.alpha / 100; renderOver(); } $('ptAlphaV').textContent = st.alpha + '%'; });
    $('ptAlpha').addEventListener('change', () => emit('alpha', { alpha: st.alpha }));
    $('ptFont').addEventListener('change', ev => { st.font = ev.target.value; if (textBox) textBox.el.style.fontFamily = st.font; });
    $('ptFsize').addEventListener('change', ev => { st.fsize = +ev.target.value; if (textBox) textBox.el.style.fontSize = (st.fsize * st.zoom) + 'px'; emit('fsize', { size: st.fsize }); });
    $('ptGuideTog').addEventListener('change', ev => { guideOn = ev.target.checked; drawGuides(); });

    // ── 鍵盤 ──
    S.key = function (ev) {
      if (textBox && ev.target === textBox.el) { if (ev.key === 'Escape') commitText(); return false; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((ev.target && ev.target.tagName) || '')) return false;
      const c = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase();
      if (c && k === 'z') { S.undo(); return true; }
      if (c && k === 'y') { S.redo(); return true; }
      if (c && k === 'c') { copySel(); return true; }
      if (c && k === 'x') { if (copySel()) delSel(); return true; }
      if (c && k === 'v') { pasteClip(); return true; }
      if (c && k === 'a') { selAll(); return true; }
      if (k === 'delete' || k === 'backspace') { if (sel) { delSel(); return true; } }
      if (k === 'escape' && !$('ptMenu').hidden) { closeMenu(); return true; }
      if (k === 'escape' || k === 'enter') { if (act && act.kind === 'polygon' && !act.closed && act.pts.length >= 3 && k === 'enter') { act.closed = true; renderOver(); emit('polyClose', { n: act.pts.length }); return true; } commitAll(); return true; }
      return false;
    };

    // ── 描描看虛線 ──
    function drawGuides() {
      gctx.clearRect(0, 0, W, H);
      if (!guideOn) return;
      gctx.save(); gctx.setLineDash([7, 6]); gctx.lineWidth = 2.5; gctx.strokeStyle = 'rgba(255,92,160,.75)'; gctx.fillStyle = 'rgba(255,92,160,.85)'; gctx.lineCap = 'round';
      guides.forEach(gd => {
        gctx.save(); if (gd.color) { gctx.strokeStyle = gd.color; gctx.fillStyle = gd.color; }
        if (gd.kind === 'poly') { gctx.beginPath(); polyPathTo(gctx, gd.pts); if (gd.open) { gctx.beginPath(); gd.pts.forEach((q, i) => (i ? gctx.lineTo(q[0], q[1]) : gctx.moveTo(q[0], q[1]))); } gctx.stroke(); gd.pts.forEach((q, i) => { gctx.setLineDash([]); gctx.beginPath(); gctx.arc(q[0], q[1], 4.5, 0, Math.PI * 2); gctx.fill(); if (gd.nums) { gctx.font = 'bold 14px sans-serif'; gctx.fillText(String(i + 1), q[0] + 7, q[1] - 7); } gctx.setLineDash([7, 6]); }); }
        else if (gd.kind === 'curve') { gctx.beginPath(); gctx.moveTo(gd.c[0][0], gd.c[0][1]); gctx.bezierCurveTo(gd.c[1][0], gd.c[1][1], gd.c[2][0], gd.c[2][1], gd.c[3][0], gd.c[3][1]); gctx.stroke(); [gd.c[0], gd.c[3]].forEach(q => { gctx.setLineDash([]); gctx.beginPath(); gctx.arc(q[0], q[1], 5, 0, Math.PI * 2); gctx.fill(); gctx.setLineDash([7, 6]); }); }
        if (gd.kind === 'curve' && gd.keys) drawCurveKeys(gd);
        else if (gd.kind === 'line') { gctx.beginPath(); gctx.moveTo(gd.a[0], gd.a[1]); gctx.lineTo(gd.b[0], gd.b[1]); gctx.stroke(); [gd.a, gd.b].forEach(q => { gctx.setLineDash([]); gctx.beginPath(); gctx.arc(q[0], q[1], 5, 0, Math.PI * 2); gctx.fill(); gctx.setLineDash([7, 6]); }); }
        else if (gd.kind === 'dot') { gctx.setLineDash([]); gctx.beginPath(); gctx.arc(gd.p[0], gd.p[1], gd.r || 7, 0, Math.PI * 2); gctx.stroke(); }
        else if (gd.kind === 'text') { gctx.setLineDash([]); gctx.font = `bold ${gd.size || 18}px sans-serif`; gctx.fillText(gd.t, gd.p[0], gd.p[1]); }
        else if (gd.kind === 'area') { gctx.setLineDash([4, 4]); gctx.strokeRect(gd.x, gd.y, gd.w, gd.h); }
        else { gctx.stroke(shapePath(gd.kind, gd.x, gd.y, gd.w, gd.h)); }
        gctx.restore();
      });
      gctx.restore();
    }
    // v3.82.0：曲線的關鍵點：①起點 ②終點 ③第一次拖到這裡 ④第二次拖到這裡（gd.one：只拖一次，再原地點一下）＋箭頭
    function drawCurveKeys(gd) {
      const c = gd.c, g = gctx, cl = q => [clamp(q[0], 16, W - 16), clamp(q[1], 16, H - 16)];
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      g.save(); g.setLineDash([]);
      const tag = (q, txt, col, dx, dy) => {
        g.font = 'bold 16px "Microsoft JhengHei", sans-serif'; g.textAlign = dx < 0 ? 'right' : 'left'; g.textBaseline = 'middle';
        const x = clamp(q[0] + dx, 4, W - 4), y = clamp(q[1] + dy, 10, H - 10), w = g.measureText(txt).width;
        const bx = dx < 0 ? x - w - 4 : x - 4; if (bx + w + 8 > W) g.textAlign = 'right';
        g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(txt, g.textAlign === 'right' ? Math.min(x, W - 4) : x, y); g.fillStyle = col; g.fillText(txt, g.textAlign === 'right' ? Math.min(x, W - 4) : x, y);
      };
      const badge = (q, n, col) => { g.beginPath(); g.arc(q[0], q[1], 11, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, q[0], q[1] + 0.5); };
      const arrow = (a, b, col) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 30) return;
        const e = lerp(a, b, (L - 15) / L), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.5; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(e[0] - Math.cos(an - 0.45) * 12, e[1] - Math.sin(an - 0.45) * 12); g.lineTo(e[0] - Math.cos(an + 0.45) * 12, e[1] - Math.sin(an + 0.45) * 12); g.closePath(); g.fill();
        g.beginPath(); g.arc(a[0], a[1], 4, 0, Math.PI * 2); g.fill();
      };
      const side = q => (q[0] > W - 170 ? -16 : 16);
      const p0 = c[0], p3 = c[3], same = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) < 30;
      const marks = [];
      if (gd.one) { const m = bez(c[0], c[1], c[2], c[3], 0.5); marks.push([[(m[0] - (p0[0] + p3[0]) / 8) * 4 / 3, (m[1] - (p0[1] + p3[1]) / 8) * 4 / 3], '3', '③ 拖到這裡放開，再原地點一下', '#3d8bfd', 0.5]); }
      else { marks.push([c[1], '3', '③ 第一次拖到這裡', '#3d8bfd', 1 / 3]); marks.push([c[2], '4', '④ 第二次拖到這裡', '#9c5cf0', 2 / 3]); }
      marks.forEach(([q, n, txt, col, t]) => { const qq = cl(q), out = qq[0] !== q[0] || qq[1] !== q[1]; arrow(same ? p0 : lerp(p0, p3, t), qq, col); badge(qq, n, col); tag(qq, txt + (out ? '（再往外一點）' : ''), col, side(qq), qq[1] < 40 ? 20 : -20); });
      if (same) { badge(p0, '1', '#ff5c9f'); tag(p0, '①② 起點＝終點（拉很短的線）', '#d0407f', side(p0), 22); }
      else { badge(p0, '1', '#ff5c9f'); tag(p0, '① 起點', '#d0407f', side(p0), p0[1] > H - 40 ? -20 : 20); badge(p3, '2', '#ff5c9f'); tag(p3, '② 終點', '#d0407f', side(p3), p3[1] > H - 40 ? -20 : 20); }
      g.restore();
    }
    S.setGuides = list => { guides = list || []; drawGuides(); };
    S.getGuides = () => guides;

    // ── 給關卡用 ──
    S.ctx = () => L().ctx;
    S.layerCtx = i => layers[i] && layers[i].ctx;
    S.layers = () => layers.map((l, i) => ({ id: l.id, name: l.name, visible: l.visible, index: i }));
    S.active = () => active;
    S.redraw = () => { render(); renderLayers(); };
    S.pixel = (x, y) => { const d = vctx.getImageData(clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(y), 0, H - 1), 1, 1).data; return rgb2hex(d[0], d[1], d[2]); };
    S.layerPixel = (i, x, y) => { const d = layers[i].ctx.getImageData(clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(y), 0, H - 1), 1, 1).data; return { hex: rgb2hex(d[0], d[1], d[2]), a: d[3] }; };
    S.countColor = (hex, tol, box) => { const b = box || { x: 0, y: 0, w: W, h: H }; const d = vctx.getImageData(b.x, b.y, b.w, b.h).data, c = hex2rgb(hex); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) <= tol && Math.abs(d[i + 1] - c[1]) <= tol && Math.abs(d[i + 2] - c[2]) <= tol) n++; return n; };
    S.inkCount = box => { const b = box || { x: 0, y: 0, w: W, h: H }; const d = vctx.getImageData(Math.max(0, Math.round(b.x)), Math.max(0, Math.round(b.y)), Math.max(1, Math.round(b.w)), Math.max(1, Math.round(b.h))).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) n++; return n; };
    S.toDataURL = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); layers.forEach(l => { if (l.visible) g.drawImage(l.cv, 0, 0); }); return c.toDataURL('image/png'); };
    S.highlight = keys => { host.querySelectorAll('.pt-glow').forEach(e => e.classList.remove('pt-glow')); glow = (keys || []).slice(); glow.forEach(k => { if (k.startsWith('ly:') && $('ptLayers').hidden) host.querySelector('[data-k="layers"]').classList.add('pt-glow'); if (INMENU[k]) host.querySelector(`[data-k="${INMENU[k]}"]`).classList.add('pt-glow'); host.querySelectorAll(`[data-k="${k}"]`).forEach(e => e.classList.add('pt-glow')); if (k === 'size') host.querySelector('#ptSize').closest('.pt-sl').classList.add('pt-glow'); if (k === 'alpha') host.querySelector('#ptAlpha').closest('.pt-sl').classList.add('pt-glow'); if (k === 'editcolor') host.querySelector('.pt-edit').classList.add('pt-glow'); }); };
    S.state = () => ({ tool: st.tool, brush: st.brush, shape: st.shape, outline: st.outline, fill: st.fill, size: st.size, alpha: st.alpha, c1: st.c1, c2: st.c2, zoom: st.zoom, layers: layers.length, active, hasSel: !!sel, act: act ? act.kind : null, actPhase: act ? act.phase : null });
    S.set = o => { Object.assign(st, o); paintUI(); };
    // 回到預設設定（每一關、每一題開始時用，讓大家起點一樣）
    S.defaults = () => { Object.assign(st, { tool: 'pencil', brush: 'brush', shape: 'oval', outline: 'solid', fill: 'none', size: 4, alpha: 100, c1: '#000000', c2: '#ffffff', slot: 1, shiftLock: false, transparentSel: false, fsize: 28, bold: false, italic: false, underline: false, textBg: false }); $('ptLayers').hidden = true; $('ptTextbar').hidden = true; paintUI(); };
    S.emitTest = emit;
    function toast(msg) { if (opts.toast) opts.toast(msg); }

    // 測試用：直接畫（自我測試會用到）
    S._t = { pos, actBox, get act() { return act; }, get sel() { return sel; }, commitAct, commitSel, liftSel, endDrag, floodFill, copySel, pasteClip, crop, layerOp, imageOp };

    S.reset(W, H);
    paintUI();
  }

  // ══════════════ 匯出 ══════════════
  window.PuppyPaint = Object.assign(window.PuppyPaint || {}, {
    ico, icoText, Studio, PALETTE, COLOR_NAMES, BRUSHES, SHAPES, SHAPE_NAME, BRUSH_NAME, TOOL_NAME,
    util: { shapePath, shapePts, bez, curvePts, norm, iou, dist, distToPath, distSeg, pointInPoly, colorDist, hex2rgb, rgb2hex, bboxPts: pts => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }, todayStr, esc, clamp, floodFill }
  });
})();
