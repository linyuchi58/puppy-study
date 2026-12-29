// 《汪汪小精靈 學習小伙伴》🧩 拼圖樂園（益智挑戰，v3.132.0）
// 主題：台灣縣市、臺中市各區、動物（12～100 片）、樂器（拼完可以聽、可以彈）、七大洲、自己的圖片
//   ・拖拼圖片到板子上，靠近正確位置放開就會吸住；也可以「點一片、再點位置」
//   ・放錯會自己飛回拼圖盒；同一片放錯 3 次，正確的位置會閃一下
//   ・拼到一半離開會記住（localStorage puppy_jig_save），下次接著拼
// 資料：jigsaw_maps.js（地圖）、jigsaw_pics.js（動物位置）、jigsaw_data.js（介紹文字）、jigsaw/（圖和聲音）
(function () {
  'use strict';
  const T = window.PuppyJigText, M = window.PuppyJigMaps, POS = window.PuppyJigPos;
  if (!T || !M || !POS) return;
  const DIR = './jigsaw/', IW = 1440, IH = 1080, SAVE = 'puppy_jig_save', TAB = 'puppy_jig_tab', HINT_MAX = { s: 2, m: 4, l: 8 };
  const PAL = ['#ff9f80', '#ffd166', '#8bd17c', '#74c0fc', '#c4a1ff', '#ffa8cf', '#7fdcc8', '#e0c08a'];
  const k = s => s.split(' ');

  // ── 關卡 ──
  const N1 = k('臺北市 新北市 基隆市 桃園市 新竹市 新竹縣 宜蘭縣'), N2 = k('苗栗縣 臺中市 彰化縣 南投縣 雲林縣'), N3 = k('嘉義市 嘉義縣 臺南市 高雄市 屏東縣'), N4 = k('花蓮縣 臺東縣 澎湖縣 金門縣 連江縣');
  const C1 = k('中區 東區 西區 南區 北區 北屯區 西屯區 南屯區'), C2 = k('大甲區 大安區 外埔區 清水區 沙鹿區 梧棲區 龍井區 大肚區'), C3 = k('豐原區 后里區 神岡區 潭子區 大雅區 石岡區 東勢區 新社區 和平區'), C4 = k('太平區 大里區 霧峰區 烏日區');
  const CORE = C1.slice(0, 5), ISL = N4.slice(2), SEA = ['太平洋', '大西洋', '印度洋', '南冰洋', '北冰洋'];
  const map = (id, set, ids, short, desc, stars, xp, o) => Object.assign({ id, kind: 'map', set, ids, short, desc, stars, xp, per: 1, n: ids.length }, o);
  const MAPS = [
    map('jgt1', 'tw', N1, '北部', '認識北部的 7 個縣市', 1, 5),
    map('jgt2', 'tw', N2, '中部', '認識中部的 5 個縣市', 1, 5),
    map('jgt3', 'tw', N3, '南部', '認識南部的 5 個縣市', 1, 5),
    map('jgt4', 'tw', N4, '東部和離島', '花蓮、臺東、澎湖、金門、馬祖', 1, 5, { full: 1 }),
    map('jgt5', 'tw', N1.concat(N2, N3, N4), '全台灣', '22 個縣市全部拼起來', 3, 15, { full: 1 }),
    map('jgt6', 'tw', N1.concat(N2, N3, N4), '全台灣（高手）', '沒有界線，靠記憶拼', 5, 25, { full: 1, hard: 1 }),
    map('jgc1', 'tc', C1, '市區', '市中心和三個「屯」', 1, 5),
    map('jgc2', 'tc', C2, '海線', '靠海這邊的 8 個區', 1, 5),
    map('jgc3', 'tc', C3, '山線', '靠山這邊的 9 個區', 1, 5),
    map('jgc4', 'tc', C4, '屯區', '太平、大里、霧峰、烏日', 1, 4),
    map('jgc5', 'tc', C1.concat(C2, C3, C4), '全臺中', '29 個區全部拼起來', 4, 20, { full: 1 }),
    map('jgc6', 'tc', C1.concat(C2, C3, C4), '全臺中（高手）', '沒有界線，靠記憶拼', 6, 30, { full: 1, hard: 1 }),
    map('jgw1', 'world', Object.keys(M.world), '七大洲', '把七大洲放回地球', 1, 5, { full: 1 }),
    map('jgw2', 'world', Object.keys(M.world).concat(SEA), '七大洲和五大洋', '洲和海洋一起找位置', 2, 10, { full: 1 })
  ];
  const SCENES = [['taiwan', '臺灣的野生動物'], ['savanna', '非洲草原'], ['ocean', '海洋世界'], ['rainforest', '熱帶雨林'], ['farm', '快樂農場'], ['garden', '花園小蟲蟲'], ['forest', '森林裡'], ['polar', '北極和南極'], ['journey', '高山、沙漠和澳洲']];
  const SIZES = [[12, 1, 4], [24, 2, 8], [48, 3, 15], [100, 6, 30]], GRID = { 12: [4, 3], 24: [6, 4], 48: [8, 6], 100: [10, 10] };
  const ANI = [];
  SCENES.forEach(([s, n]) => SIZES.forEach(([q, st, xp]) => ANI.push({ id: `jga_${s}_${q}`, kind: 'ani', pic: s, n: q, short: `${n} ${q} 片`, stars: st, xp, per: 1 })));
  const INST = Object.keys(T.inst).map(i => ({ id: 'jgi_' + i, kind: 'inst', pic: i, n: 12, short: T.inst[i].n, stars: 1, xp: 5, per: 1 }));
  const TOPIC = { tw: '台灣縣市', tc: '臺中市', world: '世界地圖' };
  const LEVELS = MAPS.concat(ANI, INST);
  const BY_ID = {};
  LEVELS.forEach(l => { l.name = `拼圖：${l.kind === 'map' ? TOPIC[l.set] + '－' : l.kind === 'inst' ? '樂器－' : ''}${l.short}`; BY_ID[l.id] = l; });
  const TABS = [['tw', '🗺️', '台灣縣市'], ['tc', '🏙️', '臺中市'], ['ani', '🐾', '動物'], ['inst', '🎻', '樂器'], ['world', '🌏', '世界'], ['own', '🖼️', '自己的圖']];

  let ctx = null, g = null, drag = null, tab = 'tw', rt = 0;
  try { tab = localStorage.getItem(TAB) || 'tw'; } catch (e) { /* 忽略 */ }
  const fx = t => { try { window.PuppyFx && window.PuppyFx.tone(t); } catch (e) { /* 忽略 */ } };
  const $ = s => ctx.pane && ctx.pane.querySelector(s);
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  // ── 拼到一半的紀錄 ──
  function saves() { try { const o = JSON.parse(localStorage.getItem(SAVE)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function putSave(id, v) {
    const o = saves(); delete o[id];
    if (v) o[id] = v;
    Object.keys(o).slice(0, -12).forEach(x => { delete o[x]; });   // 最多記 12 關
    try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch (e) { /* 忽略 */ }
  }
  function keep() { if (g && g.lv.id && !g.done && g.left() < g.P.length) putSave(g.lv.id, { p: g.P.filter(p => p.on).map(p => p.i), t: secs(), h: g.hints }); }

  // ── 做出拼圖片：每片 { i, path, x0,y0,x1,y1, cx,cy, name } ──
  function seeded(str) { let s = 7; for (const c of str) s = (s * 31 + c.charCodeAt(0)) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function mapScene(lv) {
    const src = M[lv.set], P = [], under = [], box = (ids, sel) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; ids.forEach(n => src[n].p.forEach(r => { for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } })); return [a, b, c, d]; };
    const all = Object.keys(src), color = paint(src, all);
    let W, H; const insets = [];
    // 把一群區域放進 (x,y,w,h)，回傳換算方法
    const fit = (ids, x, y, w, h) => { const [a, b, c, d] = box(ids), s = Math.min(w / (c - a), h / (d - b)), ox = x + (w - (c - a) * s) / 2 - a * s, oy = y + (h - (d - b) * s) / 2 - b * s; return { s, X: v => v * s + ox, Y: v => v * s + oy }; };
    const shape = (n, f) => {
      const path = new Path2D(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
      src[n].p.forEach(r => { for (let i = 0; i < r.length; i += 2) { const x = f.X(r[i]), y = f.Y(r[i + 1]); i ? path.lineTo(x, y) : path.moveTo(x, y); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } path.closePath(); });
      const q = src[n].c;
      return { name: n, path, x0: a, y0: b, x1: c, y1: d, color: color[n], lx: f.X(q[0]), ly: f.Y(q[1]), lr: q[2] * f.s };
    };
    const inset = (title, ids, x, y, w, h) => { insets.push([title, x, y, w, h]); const f = fit(ids, x + 12, y + 34, w - 24, h - 46); ids.forEach(n => { const q = put(n, f); if (ids.length === 1) { q.lx = x + w / 2; q.ly = y + h - 15; } }); };
    const put = (n, f) => { const s = shape(n, f); if (n === '嘉義縣') { s.lx += 34 * f.s / .2566; s.ly += 9 * f.s / .2566; } (lv.ids.indexOf(n) >= 0 ? P : under).push(s); return s; };   // 嘉義縣的名字往旁邊移，不要蓋到嘉義市
    if (lv.set === 'tw' && lv.full) {
      W = 780; H = 1000; const f = fit(all.filter(n => ISL.indexOf(n) < 0), 240, 16, 530, 968);
      all.forEach(n => { if (ISL.indexOf(n) < 0) put(n, f); });
      inset('連江（馬祖）', ['連江縣'], 14, 20, 210, 200); inset('金門', ['金門縣'], 14, 236, 210, 170); inset('澎湖', ['澎湖縣'], 14, 422, 190, 230);
    } else if (lv.set === 'tc' && lv.full) {
      W = 1000; H = 660; const f = fit(all, 8, 8, 984, 484), nw = all.filter(n => CORE.indexOf(n) < 0);
      nw.forEach(n => put(n, f));
      CORE.forEach(n => { const s = shape(n, f); s.dim = 1; under.push(s); });
      inset('市中心放大圖', CORE, 590, 356, 396, 296);
    } else if (lv.set === 'world') {
      W = 1000; H = 590; const f = fit(all, 8, 66, 984, 512);
      all.forEach(n => put(n, f));
      if (lv.ids.indexOf(SEA[0]) >= 0) [[400, 10, 300, 125], [1560, -330, 190, 100], [-800, 390, 215, 105], [250, 745, 300, 78], [330, -1055, 300, 78]].forEach(([x, y, a, b], i) => {
        const path = new Path2D(), X = f.X(x), Y = f.Y(y), rx = a * f.s, ry = b * f.s; path.ellipse(X, Y, rx, ry, 0, 0, 7);
        P.push({ name: SEA[i], path, x0: X - rx, y0: Y - ry, x1: X + rx, y1: Y + ry, color: '#4dabf7', lx: X, ly: Y, lr: ry * 1.1 });
      });
    } else {
      const [a, b, c, d] = box(lv.ids), r = (c - a) / (d - b); W = r > 1 ? 1000 : Math.max(620, 1000 * r); H = r > 1 ? Math.max(620, 1000 / r) : 1000;
      const f = fit(lv.ids, 45, 45, W - 90, H - 90);
      all.forEach(n => { if (!(lv.set === 'tw' && ISL.indexOf(n) >= 0)) put(n, f); });
    }
    return { W, H, P, under, insets };
  }
  // 相鄰的地方不同顏色（有共同的點＝相鄰）
  const PAINTED = {};
  function paint(src, all) {
    const key = all[0]; if (PAINTED[key]) return PAINTED[key];
    const pts = {}, near = {}, col = {};
    all.forEach(n => { near[n] = new Set(); src[n].p.forEach(r => { for (let i = 0; i < r.length; i += 2) { const q = r[i] + ',' + r[i + 1]; (pts[q] = pts[q] || new Set()).add(n); } }); });
    Object.values(pts).forEach(s => { if (s.size > 1) s.forEach(a => s.forEach(b => { if (a !== b) near[a].add(b); })); });
    all.forEach((n, j) => { for (let t = 0; t < PAL.length; t++) { const c = PAL[(j + t) % PAL.length]; if (![...near[n]].some(m => col[m] === c)) { col[n] = c; break; } } col[n] = col[n] || PAL[0]; });
    return (PAINTED[key] = col);
  }
  function picScene(lv, W, H, cols, rows) {
    const cw = W / cols, ch = H / rows, m = Math.min(cw, ch), rnd = seeded(lv.id || 'own'), P = [];
    // 一條邊：從 a 到 b，中間有一個凸出去的圓頭
    const edge = (ax, ay, bx, by) => {
      const s = rnd() < .5 ? 1 : -1, j = (rnd() - .5) * .08, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, h = m / L;
      const pt = (t, n) => { const c = .5 + (t - .5) * h * 1.12 + j; const tt = t === 0 || t === 1 ? t : c; return [ax + dx * tt - uy * n * s * m, ay + dy * tt + ux * n * s * m]; };
      return [[0, 0], [.25, -.05], [.44, -.04], [.40, .07], [.33, .16], [.40, .24], [.5, .24], [.60, .24], [.67, .16], [.60, .07], [.56, -.04], [.75, -.05], [1, 0]].map(q => pt(q[0], q[1]));
    };
    const line = (ax, ay, bx, by) => [[ax, ay], [bx, by]];
    const hz = [], vt = [];
    for (let r = 0; r <= rows; r++) { hz.push([]); for (let c = 0; c < cols; c++) hz[r].push((r === 0 || r === rows ? line : edge)(c * cw, r * ch, (c + 1) * cw, r * ch)); }
    for (let r = 0; r < rows; r++) { vt.push([]); for (let c = 0; c <= cols; c++) vt[r].push((c === 0 || c === cols ? line : edge)(c * cw, r * ch, c * cw, (r + 1) * ch)); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const path = new Path2D(), b = [1e9, 1e9, -1e9, -1e9]; path.moveTo(c * cw, r * ch);
      const go = e => { e.forEach(q => { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); if (e.length === 2) path.lineTo(e[1][0], e[1][1]); else for (let i = 1; i < 13; i += 3) path.bezierCurveTo(e[i][0], e[i][1], e[i + 1][0], e[i + 1][1], e[i + 2][0], e[i + 2][1]); };
      go(hz[r][c]); go(vt[r][c + 1]); go(hz[r + 1][c].slice().reverse()); go(vt[r][c].slice().reverse()); path.closePath();
      P.push({ path, x0: b[0], y0: b[1], x1: b[2], y1: b[3], edge: !r || !c || r === rows - 1 || c === cols - 1, ux: (c + .5) * cw, uy: (r + .5) * ch });
    }
    return { W, H, P, under: [], insets: [], cell: m };
  }
  function build(lv, img) {
    let s;
    if (lv.kind === 'map') s = mapScene(lv);
    else if (lv.kind === 'own') { const r = img.width / img.height, c = Math.max(2, Math.round(Math.sqrt(lv.n * r))); s = picScene(lv, img.width, img.height, c, Math.max(2, Math.round(lv.n / c))); }
    else { const [c, r] = GRID[lv.n]; s = picScene(lv, IW, IH, c, r); }
    s.P.forEach((p, i) => { p.i = i; p.cx = (p.x0 + p.x1) / 2; p.cy = (p.y0 + p.y1) / 2; });
    return s;
  }

  // ── 畫圖 ──
  function drawPiece(c, p, sc, img, ln) {   // sc＝一單位幾個 css 像素（決定線的粗細）
    if (img) {
      c.save(); c.clip(p.path); const kx = img.width / sc.W, ky = img.height / sc.H, x = Math.max(0, p.x0), y = Math.max(0, p.y0), w = Math.min(sc.W, p.x1) - x, h = Math.min(sc.H, p.y1) - y;
      c.drawImage(img, x * kx, y * ky, w * kx, h * ky, x, y, w, h); c.restore();
      if (ln) { c.lineWidth = 1.6 / sc.s; c.strokeStyle = 'rgba(40,30,20,.45)'; c.stroke(p.path); }
    } else { c.fillStyle = p.color; c.fill(p.path, 'evenodd'); c.lineWidth = 1.5 / sc.s; c.strokeStyle = '#5b4636'; c.lineJoin = 'round'; c.stroke(p.path); }
  }
  function label(c, p, s, min) {
    if (!p.name) return;
    let f = Math.min(p.lr * 2.1 / p.name.length, 30 / s); f = Math.max(f, (min || (g && g.S && g.S.W * s < 330 ? 9 : 11)) / s);
    c.font = `800 ${f}px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = f * .26; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.92)'; c.strokeText(p.name, p.lx, p.ly); c.fillStyle = '#33261a'; c.fillText(p.name, p.lx, p.ly);
  }
  function size(cv, w, h) { const d = dpr(); cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.scale(d, d); return c; }
  function drawBoard(cv, S, s, o) {
    const c = size(cv, S.W * s, S.H * s), sc = { s, W: S.W, H: S.H }, isMap = !o.img;
    c.scale(s, s);
    if (isMap) {
      c.fillStyle = '#d9f0fb'; c.fillRect(0, 0, S.W, S.H);
      S.insets.forEach(([t, x, y, w, h]) => { c.fillStyle = '#eef9ff'; c.strokeStyle = '#7fb2cc'; c.lineWidth = 2 / s; c.beginPath(); c.rect(x, y, w, h); c.fill(); c.setLineDash([8 / s, 5 / s]); c.stroke(); c.setLineDash([]); c.fillStyle = '#3f6b80'; c.font = `800 ${Math.max(19, 11 / s)}px sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(t, x + 9, y + 8); });
      S.under.forEach(p => { c.fillStyle = p.dim ? '#b9c7cf' : '#e9e6df'; c.fill(p.path, 'evenodd'); c.lineWidth = 1 / s; c.strokeStyle = p.dim ? '#b9c7cf' : '#c9c2b6'; c.stroke(p.path); });
      c.lineJoin = 'round';
      if (o.hard) S.P.forEach(p => { c.fillStyle = c.strokeStyle = '#fffdf6'; c.lineWidth = 1.5 / s; c.fill(p.path, 'evenodd'); c.stroke(p.path); });
      else S.P.forEach(p => { c.fillStyle = '#fffdf6'; c.fill(p.path, 'evenodd'); c.lineWidth = 1.6 / s; c.strokeStyle = '#a8947c'; c.setLineDash([5 / s, 3.5 / s]); c.stroke(p.path); c.setLineDash([]); });
    } else {
      c.fillStyle = '#f7f1e6'; c.fillRect(0, 0, S.W, S.H);
      if (o.ghost) { c.globalAlpha = .26; c.drawImage(o.img, 0, 0, S.W, S.H); c.globalAlpha = 1; }
      c.lineWidth = 1 / s; c.strokeStyle = 'rgba(120,95,70,.38)'; S.P.forEach(p => c.stroke(p.path));
    }
    S.P.forEach(p => { if (p.on) drawPiece(c, p, sc, o.img, true); });
    if (isMap) S.P.forEach(p => { if (p.on) label(c, p, s, o.min); });
    return c;
  }
  function thumb(cv, p, S, box, img, fitAll) {   // 拼圖盒裡的小圖：圖片拼圖大小一致；地圖一塊一塊放大到看得清楚
    const w = p.x1 - p.x0, h = p.y1 - p.y0, t = fitAll ? box / (Math.max(...S.P.map(q => Math.max(q.x1 - q.x0, q.y1 - q.y0)))) : box / Math.max(w, h);
    const c = size(cv, w * t + 4, h * t + 4); c.translate(2, 2); c.scale(t, t); c.translate(-p.x0, -p.y0); drawPiece(c, p, { s: t, W: S.W, H: S.H }, img, true);
  }
  const PICS = {};
  function pic(name) { return PICS[name] || (PICS[name] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete PICS[name]; no(new Error(name)); }; im.src = DIR + name + '.jpg'; })); }
  const picName = lv => (lv.kind === 'ani' ? 'a_' : 'i_') + lv.pic;

  // ── 開始 ──
  const secs = () => Math.round(g.t0 + (g.at ? (Date.now() - g.at) / 1000 : 0));
  function start(id, own) {
    const lv = own ? { id: '', kind: 'own', n: own.n, name: '自己的圖片拼圖', stars: 0, xp: 0 } : BY_ID[id];
    if (!lv) return;
    stopSound(); closeBox();
    const G = g = { lv, S: null, P: [], order: [], page: 0, sel: -1, ghost: true, edge: false, hints: 0, miss: {}, moves: 0, t0: 0, at: 0, done: false, result: null, img: own ? own.img : null, left: () => G.P.filter(p => !p.on).length };
    ctx.enter(api, lv.id);
    const ready = img => {
      if (g !== G) return;
      G.img = img || null; G.S = build(lv, img); G.P = G.S.P;
      G.order = G.P.map(p => p.i);
      for (let i = G.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.order[i], G.order[j]] = [G.order[j], G.order[i]]; }
      const sv = lv.id && saves()[lv.id];
      if (sv && Array.isArray(sv.p) && sv.p.length < G.P.length) { sv.p.forEach(i => { if (G.P[i]) G.P[i].on = true; }); G.t0 = +sv.t || 0; G.hints = +sv.h || 0; G.back = sv.p.length; }
      G.at = Date.now(); render();
    };
    if (lv.kind === 'map') ready(null);
    else if (own) ready(own.img);
    else { render(); pic(picName(lv)).then(ready, () => { if (g === G) { G.fail = true; render(); } }); }
  }
  function quit() { keep(); stopSound(); full(false); g = null; ctx.back(); }

  function render() {
    const pane = ctx.pane; if (!pane) return;
    if (!g) { ctx.back(); return; }
    cancelDrag();
    if (!g.S) {
      pane.innerHTML = `<div class="card-box pz-play"><div class="pz-msg">${g.fail ? '😢 圖片載不下來，請檢查網路再試一次。' : '🧩 拼圖準備中……'}</div><div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="jgQuit">🏠 回益智選單</button>${g.fail ? '<button class="btn btn-orange" id="jgRetry">🔁 再試一次</button>' : ''}</div></div>`;
      $('#jgQuit').addEventListener('click', quit); if (g.fail) $('#jgRetry').addEventListener('click', () => start(g.lv.id));
      return;
    }
    const lv = g.lv, isPic = lv.kind !== 'map';
    if (!g.done && !g.at) g.at = Date.now();   // 換到別的分頁時計時會停，回來再繼續
    pane.innerHTML = `<div class="card-box pz-play jg-play">
      <div class="pz-top"><b class="pz-title">🧩 ${ctx.esc(lv.name.replace('拼圖：', ''))}</b><span class="jg-bar" title="拼好幾片"><i id="jgBar"></i><b id="jgCount"></b></span><button class="btn btn-soft pz-quit" id="jgQuit">🏠 回益智選單</button></div>
      <div class="pz-msg" id="jgMsg" aria-live="polite"></div>
      <div class="pz-result" id="jgResult" hidden></div>
      <div class="jg-wrap" id="jgWrap">
        <div class="jg-main"><div class="jg-board" id="jgBoard"><canvas id="jgCv"></canvas><canvas id="jgTop"></canvas></div><div class="jg-info" id="jgInfo"></div></div>
        <div class="jg-aside"><div class="jg-tray" id="jgTray"><div class="jg-tray-head"><b>📦<span> 拼圖盒</span></b><div class="jg-nav"><button class="btn btn-soft" id="jgPrev" aria-label="上一頁">◀</button><span id="jgPage"></span><button class="btn btn-soft" id="jgNext" aria-label="下一頁">▶</button></div></div><div class="jg-slots" id="jgSlots"></div></div>
      <div class="jg-tools" id="jgTools">
        <button class="btn btn-soft" id="jgHint">💡 提示</button>
        ${isPic ? '<button class="btn btn-soft" id="jgSee">👀 看完成圖</button><button class="btn btn-soft" id="jgGhost"></button><button class="btn btn-soft" id="jgEdge"></button>' : ''}
        <button class="btn btn-soft" id="jgReset">🔄 重新拼</button>${lv.id && window.PuppyAnswer ? window.PuppyAnswer.btn('jgAns') : ''}
      </div></div></div>
    </div>`;
    const on = (s, f) => { const e = $(s); if (e) e.addEventListener('click', f); };
    on('#jgQuit', quit); on('#jgHint', hint); on('#jgAns', answer);
    on('#jgPrev', () => { g.page--; tray(); }); on('#jgNext', () => { g.page++; tray(); });
    on('#jgGhost', () => { g.ghost = !g.ghost; board(); tools(); });
    on('#jgEdge', () => { g.edge = !g.edge; g.page = 0; tray(); tools(); });
    on('#jgSee', () => { const b = openBox('👀 完成圖', '<canvas class="jg-full"></canvas>'); const cv = b.querySelector('canvas'), r = Math.min(1, 900 / g.img.width); cv.width = g.img.width * r; cv.height = g.img.height * r; cv.getContext('2d').drawImage(g.img, 0, 0, cv.width, cv.height); });
    on('#jgReset', async () => { if (g.left() < g.P.length && !await PuppyAsk('要全部拿下來重新拼嗎？')) return; again(); });
    $('#jgSlots').addEventListener('pointerdown', slotDown);
    $('#jgBoard').addEventListener('click', boardClick);
    layout(); tools();
    if (g.done) finished(); else if (g.back) { say(`👋 接著上次的拼：已經拼好 ${g.back} 片了！`, 'good'); g.back = 0; } else say(lv.hard ? '這次沒有界線，想一想每一塊在哪裡？' : '👆 把拼圖片拖到正確的位置，靠近就會吸住！');
    if (lv.kind === 'map' && !g.done) $('#jgInfo').innerHTML = '<p class="jg-hello">每放對一塊，這裡就會出現介紹。<br>不想用拖的，也可以先<b>點</b>一塊，再<b>點</b>地圖上的位置。</p>';
    ctx.focus();
  }
  function again() { const lv = g.lv, img = g.img; putSave(lv.id, null); start(lv.id, lv.kind === 'own' ? { img, n: lv.n } : null); }
  function say(m, cls) { const e = $('#jgMsg'); if (e) { e.textContent = m; e.className = 'pz-msg' + (cls ? ' ' + cls : ''); } }

  // 版面：寬的畫面拼圖盒在右邊，直的在下面；板子盡量大，但是整個看得到
  function layout() {
    const w = $('#jgWrap'); if (!w || !g || !g.S) return;
    full(true);
    const card = $('.jg-play'), W = card.clientWidth - 24, side = W >= 620 && W > window.innerHeight * .92, map = g.lv.kind === 'map';
    const free = card.clientHeight - (w.getBoundingClientRect().top - card.getBoundingClientRect().top) - 12, info = map ? 92 : 0, wide = side && W > 1000, sh = map ? 98 : 82;
    w.classList.toggle('side', side && !g.done); w.classList.toggle('wide', wide);
    const toolH = $('#jgTools') ? $('#jgTools').offsetHeight : 0, rest = toolH + 90;
    const rows = Math.max(free > 640 ? 2 : 1, Math.min(3, Math.floor((free - info - rest - (W - 8) * g.S.H / g.S.W) / sh)));   // 直的畫面：拼圖盒放一到三排，看剩多少位置
    w.classList.toggle('map', map);
    const bw = side ? W - (wide ? 354 : 244) : W - 8, bh = g.done ? window.innerHeight * .72 : Math.max(200, side ? free - info - 8 : free - info - (rows * sh + rest));
    if (side && !g.done) w.style.height = free + 'px'; else w.style.height = '';
    g.s = Math.max(.05, Math.min(bw / g.S.W, bh / g.S.H)); g.side = side;
    g.cols = side ? (map ? (wide ? 3 : 2) : wide ? 4 : 3) : Math.max(3, Math.floor((W - 14) / (map ? 88 : 80)));
    g.per = g.cols * (side ? Math.max(2, Math.min(7, Math.floor((free - toolH - 76) / sh))) : rows);
    $('#jgSlots') && ($('#jgSlots').style.gridTemplateColumns = `repeat(${g.cols}, minmax(0, 1fr))`);
    board(); tray();
  }
  function full(on) { document.body.classList.toggle('jg-on', on); }   // 玩的時候蓋滿整個畫面（只留最上面的遊戲時間），拼圖才夠大
  function board() {
    const cv = $('#jgCv'); if (!cv) return;
    g.c = drawBoard(cv, g.S, g.s, { img: g.img, ghost: g.ghost, hard: g.lv.hard });
    const t = size($('#jgTop'), g.S.W * g.s, g.S.H * g.s); t.scale(g.s, g.s); g.top = t;
    $('#jgBoard').style.width = g.S.W * g.s + 'px';
  }
  function list() { let l = g.order.filter(i => !g.P[i].on); if (g.edge) { const e = l.filter(i => g.P[i].edge); if (e.length) l = e; } return l; }
  function tray() {
    const box = $('#jgSlots'), n0 = g.P.length, d0 = n0 - g.left();
    $('#jgCount').textContent = `${d0}／${n0}`; $('#jgBar').style.width = d0 / n0 * 100 + '%';
    if (!box) return;
    const l = list(), pages = Math.max(1, Math.ceil(l.length / g.per)), isMap = g.lv.kind === 'map';
    g.page = Math.max(0, Math.min(pages - 1, g.page));
    box.innerHTML = '';
    l.slice(g.page * g.per, (g.page + 1) * g.per).forEach(i => {
      const p = g.P[i], b = document.createElement('button'), cv = document.createElement('canvas');
      b.className = 'jg-slot' + (g.sel === i ? ' on' : ''); b.dataset.i = i; b.type = 'button'; b.setAttribute('aria-label', p.name || `拼圖片 ${i + 1}`);
      thumb(cv, p, g.S, isMap ? 60 : 64, g.img, !isMap); b.appendChild(cv);
      if (p.name) { const s = document.createElement('small'); s.textContent = p.name; b.appendChild(s); }
      box.appendChild(b);
    });
    $('#jgPage').textContent = `${g.page + 1}／${pages}`;
    $('#jgPrev').disabled = g.page < 1; $('#jgNext').disabled = g.page >= pages - 1;
    $('#jgTray').querySelector('.jg-nav').style.visibility = pages < 2 ? 'hidden' : '';
    if (g.lv.id) { if (g.done) $('#jgHint').disabled = true; else window.PuppyHint.label('jgHint', g, hintMax()); }
  }
  function tools() {
    const a = $('#jgGhost'), b = $('#jgEdge');
    if (a) a.textContent = g.ghost ? '🖼️ 底圖：開' : '🖼️ 底圖：關';
    if (b) { b.textContent = g.edge ? '🔲 只看邊邊：開' : '🔲 只看邊邊：關'; b.hidden = g.P.length < 24; }
  }

  // ── 操作：拖、點 ──
  function slotDown(ev) {
    const b = ev.target.closest('.jg-slot'); if (!b || drag || !g || g.done || (ev.pointerType === 'mouse' && ev.button)) return;
    ev.preventDefault();
    drag = { i: +b.dataset.i, id: ev.pointerId, b, x0: ev.clientX, y0: ev.clientY, touch: ev.pointerType !== 'mouse', el: null };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  }
  function off() { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); }
  function cancelDrag() { if (!drag) return; off(); if (drag.el) drag.el.remove(); drag.b.classList.remove('gone'); drag = null; }
  function cancel(ev) { if (drag && ev.pointerId === drag.id) cancelDrag(); }
  function floatEl(p) {   // 拿起來的拼圖片：和板子上一樣大
    const el = document.createElement('div'), cv = document.createElement('canvas'), s = g.s, w = (p.x1 - p.x0) * s, h = (p.y1 - p.y0) * s;
    el.className = 'jg-fly'; const c = size(cv, w + 6, h + 6); c.translate(3, 3); c.scale(s, s); c.translate(-p.x0, -p.y0); drawPiece(c, p, { s, W: g.S.W, H: g.S.H }, g.img, true);
    el.appendChild(cv); if (p.name) { const t = document.createElement('b'); t.textContent = p.name; el.appendChild(t); }
    document.body.appendChild(el); return el;
  }
  const at = (el, x, y) => { el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; };
  function move(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    ev.preventDefault();
    if (!drag.el) {
      if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 7) return;
      const p = g.P[drag.i]; drag.el = floatEl(p); drag.b.classList.add('gone'); pick(-1);
      drag.lift = drag.touch ? Math.min(70, (p.y1 - p.y0) * g.s / 2 + 26) : 0;   // 用手指拖：往上抬一點，不會被手指擋住
      fx('tap');
    }
    drag.x = ev.clientX; drag.y = ev.clientY - drag.lift; at(drag.el, drag.x, drag.y);
  }
  function up(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; off(); drag = null;
    if (!d.el) { pick(g.sel === d.i ? -1 : d.i); return; }
    const r = $('#jgCv').getBoundingClientRect(), x = d.x - r.left, y = d.y - r.top, inside = x > -20 && y > -20 && x < r.width + 20 && y < r.height + 20;
    if (inside && near(d.i, x / g.s, y / g.s)) { const p = g.P[d.i]; at(d.el, r.left + p.cx * g.s, r.top + p.cy * g.s); d.el.classList.add('snap'); setTimeout(() => d.el.remove(), 130); put(d.i); return; }
    const b = d.b.getBoundingClientRect(); d.el.classList.add('back'); at(d.el, b.left + b.width / 2, b.top + b.height / 2);
    setTimeout(() => { d.el.remove(); d.b.classList.remove('gone'); }, 240);
    if (inside) wrong(d.i, x / g.s, y / g.s);
  }
  function pick(i) {
    g.sel = i; ctx.pane.querySelectorAll('.jg-slot').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
    $('#jgBoard').classList.toggle('aim', i >= 0);
    if (i >= 0) { fx('tap'); say(`選好了${g.P[i].name ? '「' + g.P[i].name + '」' : ''}！再點一下板子上要放的位置。`); }
  }
  function boardClick(ev) {
    if (!g || !g.S) return;
    const r = $('#jgCv').getBoundingClientRect(), x = (ev.clientX - r.left) / g.s, y = (ev.clientY - r.top) / g.s;
    if (g.sel >= 0 && !g.done) { const i = g.sel; if (inPath(g.P[i], x, y) || near(i, x, y)) { g.sel = -1; $('#jgBoard').classList.remove('aim'); put(i); } else wrong(i, x, y); return; }
    if (g.lv.kind === 'map') { const p = g.P.find(q => q.on && inPath(q, x, y)); if (p) { info(p.name); light(p); } }
  }
  function inPath(p, x, y) { const c = g.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const r = c.isPointInPath(p.path, x, y, 'evenodd'); c.restore(); return r; }
  // 夠近就算對：圖片拼圖＝半格；地圖看大小，小的區放寬到 30 像素
  function near(i, x, y) { const p = g.P[i], d = Math.hypot(x - p.cx, y - p.cy) * g.s, m = Math.sqrt((p.x1 - p.x0) * (p.y1 - p.y0)) * g.s; return d <= (g.S.cell ? Math.max(20, g.S.cell * g.s * .5) : Math.min(64, Math.max(30, m * .34))); }
  function put(i) {
    const p = g.P[i]; if (p.on || g.done) return;
    p.on = true; g.moves++;
    drawPiece(g.c, p, { s: g.s, W: g.S.W, H: g.S.H }, g.img, true);
    if (p.name) { g.P.forEach(q => { if (q.on) label(g.c, q, g.s); }); info(p.name); }
    clearLight(); fx('place'); keep();
    const n = g.left();
    if (!n) { finish(); return; }
    tray(); say(p.name ? `✅ ${p.name}放對了！還有 ${n} 塊。` : n % 10 === 0 || n < 6 ? `好棒！還有 ${n} 片就完成了。` : `✅ 放對了！還有 ${n} 片。`, 'good');
  }
  function wrong(i, x, y) {
    g.moves++; g.miss[i] = (g.miss[i] || 0) + 1; fx('bad');
    const p = g.P[i], o = g.lv.kind === 'map' && !g.lv.hard ? g.P.find(q => q !== p && inPath(q, x, y)) : null;
    if (g.miss[i] >= 3) { g.miss[i] = 0; light(p, 1); say('看！它的家在閃閃發光的地方。', 'warn'); return; }
    say(o ? `這裡是${o.name}的位置。再找找看${p.name}在哪裡！` : '差一點點！看看形狀，再試一次。', 'warn');
  }
  function clearLight() { clearTimeout(g.lt); if (g.top) g.top.clearRect(0, 0, g.S.W, g.S.H); const t = $('#jgTop'); if (t) t.classList.remove('blink'); }
  function light(p, blink) {
    clearLight(); const c = g.top, r = 24 / g.s; c.lineJoin = 'round'; c.lineWidth = 6 / g.s; c.strokeStyle = '#ff9800'; if (blink) { c.fillStyle = 'rgba(255,213,79,.6)'; c.fill(p.path, 'evenodd'); } c.stroke(p.path);
    if (blink && Math.max(p.x1 - p.x0, p.y1 - p.y0) * g.s < 34) { c.beginPath(); c.arc(p.cx, p.cy, r, 0, 7); c.lineWidth = 4 / g.s; c.stroke(); }   // 很小的區：多畫一個圈
    if (blink) $('#jgTop').classList.add('blink');
    g.lt = setTimeout(() => { if (g && g.S) clearLight(); }, blink ? 3000 : 1600);
  }
  // ── 提示、解答 ──
  const hintMax = () => (g.P.length >= 48 ? HINT_MAX.l : g.P.length >= 20 ? HINT_MAX.m : HINT_MAX.s);
  function hint() {
    if (!g || g.done || !g.S) return;
    if (g.lv.id) { const no = window.PuppyHint.why(g, hintMax()); if (no) { say(no); return; } g.hints++; window.PuppyHint.used(g); }
    const l = list(), i = g.sel >= 0 ? g.sel : l[g.page * g.per] !== undefined ? l[g.page * g.per] : l[0];
    pick(i); light(g.P[i], 1);
    say(`💡 ${g.P[i].name ? '「' + g.P[i].name + '」' : '框起來的這一片'}要放在閃閃發光的地方。${g.lv.id && g.lv.stars > 1 ? '（用了提示，這一關少一顆星）' : ''}`); keep();
    if (g.lv.id) window.PuppyHint.label('jgHint', g, hintMax());
  }
  async function answer() {
    if (!g || g.done || !window.PuppyAnswer) return;
    if (!await PuppyAsk('要直接拼好嗎？（這一局就不給星星了）')) return;
    window.PuppyAnswer.used(); solve();
  }
  function solve() { const l = g.P.filter(p => !p.on); l.slice(0, -1).forEach(p => { p.on = true; }); board(); put(l[l.length - 1].i); }

  // ── 完成 ──
  function finish() {
    g.done = true; const sec = Math.max(1, secs()); g.at = 0; g.t0 = sec; g.sel = -1; putSave(g.lv.id, null);
    if (g.lv.id) {
      const lv = g.hints ? Object.assign({}, g.lv, { stars: Math.max(1, g.lv.stars - 1) }) : g.lv;
      g.result = Object.assign({ sec, hints: g.hints }, ctx.grant(lv, sec, g.moves));
    } else g.result = { sec, stars: 0, xp: 0, note: '自己的圖片沒有星星和經驗值，但是可以拼很多次！' };
    if (g.lv.kind !== 'inst') fx('win');
    finished(); $('.jg-play').scrollTop = 0;
    try { window.PuppyFx && window.PuppyFx.confetti($('.pz-play')); } catch (e) { /* 忽略 */ }
    if (g.lv.kind === 'inst') { const G = g; setTimeout(() => { if (g === G) $('#jgPlay') ? $('#jgPlay').click() : tap(G.lv.pic, 0); }, 500); }
  }
  function finished() {
    const lv = g.lv, r = g.result, W = $('#jgWrap');
    $('#jgCount').textContent = `${g.P.length}／${g.P.length}`; $('#jgBar').style.width = '100%';
    if (lv.kind === 'ani' || lv.kind === 'inst') { W.innerHTML = ''; W.style.height = ''; (lv.kind === 'ani' ? aniPanel : instPanel)(W, lv.pic); say(lv.kind === 'ani' ? '👆 點一點圖上的動物，認識牠們！' : ''); }
    else { $('.jg-aside').remove(); layout(); say(lv.kind === 'map' ? '👆 點地圖上的每一塊，再看一次介紹！' : '完成了！'); }
    const L = lv.kind === 'map' ? MAPS.filter(x => x.set === lv.set) : lv.kind === 'ani' ? ANI.filter(x => x.pic === lv.pic) : lv.kind === 'inst' ? INST : [], next = L[L.indexOf(lv) + 1], box = $('#jgResult');
    box.hidden = false;
    box.innerHTML = `<div class="pz-win">🧩 拼好了！用了 ${ctx.fmtTime(r.sec)}</div>
      ${lv.id ? `<div class="ty-result-grid"><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.hints ? '（用了提示）' : ''}</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>` : ''}
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="jgHome">🏠 回益智選單</button><button class="btn btn-soft" id="jgAgain">🔁 再拼一次</button>${next ? `<button class="btn btn-orange" id="jgNextLv">下一關：${ctx.esc(next.short)} ▶</button>` : ''}</div>`;
    $('#jgHome').addEventListener('click', quit); $('#jgAgain').addEventListener('click', again); const nb = $('#jgNextLv'); if (nb) nb.addEventListener('click', () => start(next.id));
  }
  function speak(t) { try { if (window.PuppyZySound) window.PuppyZySound.speak([t], { rate: .9 }); } catch (e) { /* 忽略 */ } }
  function card(host, name, text, cv) {
    host.hidden = false; host.innerHTML = `<div class="jg-card"><div class="jg-card-pic"></div><div><b>${ctx.esc(name)}</b><p>${ctx.esc(text)}</p></div><button class="btn btn-soft" aria-label="唸給我聽">🔊<span> 唸給我聽</span></button></div>`;
    if (cv) host.querySelector('.jg-card-pic').appendChild(cv);
    host.querySelector('button').addEventListener('click', () => speak(name.replace(/（.*?）/g, '') + '。' + text));
  }
  function info(n) { card($('#jgInfo'), n, T[g.lv.set][n]); }

  // ── 動物圖鑑 ──
  function aniPanel(host, scene) {
    const seen = new Set(), ids = [...new Set(POS[scene].map(m => m[0]))];
    host.innerHTML = `<div class="jg-ani"><div class="jg-pic"><img src="${DIR}a_${scene}.jpg" alt="">${POS[scene].map(([a, x, y, w, h]) => `<button data-a="${a}" aria-label="${ctx.esc(T.ani[a][0])}" style="left:${x / IW * 100}%;top:${y / IH * 100}%;width:${w / IW * 100}%;height:${h / IH * 100}%"></button>`).join('')}</div><div class="jg-acard"></div><div class="jg-chips">${ids.map(a => `<button data-a="${a}">${ctx.esc(T.ani[a][0])}</button>`).join('')}</div></div>`;
    const show = a => {
      const [, x, y, w, h] = POS[scene].find(m => m[0] === a), cv = document.createElement('canvas'), im = host.querySelector('img'), q = Math.max(w, h) * 1.08;
      cv.width = cv.height = 220;
      const dr = () => { const c = cv.getContext('2d'), X = Math.max(0, Math.min(IW - q, x + w / 2 - q / 2)), Y = Math.max(0, Math.min(IH - q, y + h / 2 - q / 2)); c.drawImage(im, X, Y, q, q, 0, 0, 220, 220); };
      if (im.complete && im.naturalWidth) dr(); else im.addEventListener('load', dr);
      card(host.querySelector('.jg-acard'), T.ani[a][0], T.ani[a][1], cv); fx('tap'); seen.add(a);
      host.querySelectorAll('[data-a]').forEach(b => { b.classList.toggle('on', b.dataset.a === a); b.classList.toggle('seen', seen.has(b.dataset.a)); });
    };
    host.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => show(b.dataset.a)));
  }

  // ── 樂器：真的錄音（二胡、古箏是程式合成），音樂是學習內容，所以狗狗靜音時照樣出聲（和小狗木琴一樣）──
  let ac = null, playing = null; const BUF = {}, live = new Set(), SEMI = [0, 2, 4, 5, 7, 9, 11, 12], BASE = [['D', 2], ['G', 7], ['B', 11]], RING = new Set(['piano', 'guitar', 'harp', 'xylophone', 'triangle', 'drum', 'guzheng']);
  function audio() { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; ac = A ? new A() : null; } if (ac && ac.state !== 'running') ac.resume(); } catch (e) { /* 忽略 */ } return ac; }
  function load(name) {
    if (!BUF[name]) BUF[name] = fetch(DIR + 's_' + name + '.mp3').then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => audio().decodeAudioData(b, ok, no))).catch(e => { delete BUF[name]; throw e; });
    return BUF[name];
  }
  const files = id => { const t = T.inst[id]; return t.hits ? t.hits.map(h => id + '_' + h[0]) : BASE.map(b => `${id}_${b[0]}${t.oct}`); };
  function sound(id, d, when, dur) {   // d＝第幾個音（0～7）；打擊樂器＝第幾個敲法
    const a = audio(); if (!a) return Promise.reject(new Error('audio'));
    const t = T.inst[id]; let f, rate = 1;
    if (t.hits) f = id + '_' + t.hits[d][0]; else { const s = SEMI[d], b = BASE.reduce((x, y) => (Math.abs(y[1] - s) < Math.abs(x[1] - s) ? y : x)); f = `${id}_${b[0]}${t.oct}`; rate = Math.pow(2, (s - b[1]) / 12); }
    return load(f).then(buf => {
      const n = a.createBufferSource(), v = a.createGain(), at0 = Math.max(a.currentTime, when || 0), len = RING.has(id) ? 2.2 : (dur || .9);
      n.buffer = buf; n.playbackRate.value = rate; n.connect(v); v.connect(a.destination); v.gain.setValueAtTime(.85, at0); v.gain.setValueAtTime(.85, at0 + Math.max(.05, len - .12)); v.gain.linearRampToValueAtTime(.0001, at0 + len);
      n.start(at0); n.stop(at0 + len + .05); live.add(n); n.onended = () => live.delete(n);
    });
  }
  function tap(id, d) { return sound(id, d); }
  function stopSound() { if (playing) { playing.forEach(clearTimeout); playing = null; } live.forEach(n => { try { n.stop(); } catch (e) { /* 忽略 */ } }); live.clear(); }
  function notes(id) { const t = T.inst[id]; return t.hits ? '1- 1- 2 2 1- 3 3 2 2 1-'.split(' ').map(x => [+x[0] - 1, x[1] ? 2 : 1]) : T.song[t.song][1].split(' ').map(x => [+x[0] - 1, x[1] ? 2 : 1]); }
  function instPanel(host, id) {
    const t = T.inst[id], ks = t.hits ? t.hits.map(h => h[1]) : ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'], song = t.hits ? '一段節奏' : `《${T.song[t.song][0]}》`;
    host.innerHTML = `<div class="jg-inst"><img src="${DIR}i_${id}.jpg" alt="${ctx.esc(t.n)}"><div class="jg-itext"><h3>${ctx.esc(t.n)} <small>${ctx.esc(t.f)}</small></h3><p>${ctx.esc(t.s)}</p><p>🎶 <b>怎麼發出聲音？</b>${ctx.esc(t.how)}</p>
      <div class="jg-ibtns"><button class="btn btn-orange" id="jgPlay">▶ 聽${song}</button><button class="btn btn-soft" id="jgRead">🔊 唸給我聽</button></div>
      <p class="jg-try"><b>👇 換你彈彈看！</b></p><div class="jg-keys${t.hits ? ' hit' : ''}">${ks.map((x, i) => `<button data-k="${i}" style="--c:${['#e53935', '#fb8c00', '#f9a825', '#43a047', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60'][i]}">${ctx.esc(x)}</button>`).join('')}</div>
      <p class="section-sub jg-snote">${t.syn ? '這個聲音是電腦模擬的，和真的樂器有一點不一樣。' : ''}${window.PUPPY_SOUND_OFF ? '狗狗設定成靜音，但樂器還是會出聲喔。' : ''}</p></div></div>`;
    const key = i => host.querySelector(`[data-k="${i}"]`), bad = () => { const n = host.querySelector('.jg-snote'); if (n) n.textContent = '😢 聲音載不下來，請檢查網路再試一次。'; };
    const flash = i => { const b = key(i); if (!b) return; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 220); };
    const btn = host.querySelector('#jgPlay'), idle = () => { btn.textContent = `▶ 聽${song}`; };
    host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('pointerdown', ev => { ev.preventDefault(); if (playing) { stopSound(); idle(); } flash(+b.dataset.k); tap(id, +b.dataset.k).catch(bad); }));
    host.querySelectorAll('[data-k]').forEach(b => b.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); flash(+b.dataset.k); tap(id, +b.dataset.k).catch(bad); } }));
    btn.addEventListener('click', () => {
      if (playing) { stopSound(); idle(); return; }
      try { window.PuppyZySound && window.PuppyZySound.stop(); } catch (e) { /* 忽略 */ }
      const mine = playing = []; audio(); btn.textContent = '⏹ 停止';
      Promise.all(files(id).map(load)).then(() => {
        if (playing !== mine || !btn.isConnected) return;
        let x = .1; const B = .44, t0 = ac.currentTime;
        notes(id).forEach(([d, n]) => { sound(id, d, t0 + x, B * n * .96).catch(() => {}); mine.push(setTimeout(() => flash(d), x * 1000)); x += B * n; });
        mine.push(setTimeout(() => { if (playing === mine) { playing = null; idle(); } }, x * 1000 + 300));
      }).catch(() => { if (playing === mine) playing = null; idle(); bad(); });
    });
    host.querySelector('#jgRead').addEventListener('click', () => { stopSound(); idle(); speak(`${t.n}。${t.s}${t.how}`); });
    files(id).forEach(f => { if (ac) load(f).catch(() => {}); });
  }

  // ── 小視窗（看完成圖、圖鑑）──
  function closeBox() { const b = document.getElementById('jgBox'); if (b) { stopSound(); b.remove(); } }
  function openBox(title, html) {
    closeBox(); const b = document.createElement('div'); b.id = 'jgBox'; b.className = 'jg-mask';
    b.innerHTML = `<div class="jg-dlg" role="dialog" aria-label="${ctx.esc(title)}"><div class="jg-dlg-head"><b>${ctx.esc(title)}</b><button class="btn btn-soft" data-x>✕ 關閉</button></div><div class="jg-dlg-body">${html || ''}</div></div>`;
    b.addEventListener('click', e => { if (e.target === b || e.target.closest('[data-x]')) closeBox(); });
    document.body.appendChild(b); return b.querySelector('.jg-dlg-body');
  }

  // ── 首頁 ──
  function prize(lv) { return `⭐ ${lv.stars}　✨ ${lv.xp} XP`; }
  function homeBody(sv) {
    const half = lv => { const s = sv[lv.id]; return s ? `<span class="jg-half">⏸ 拼到 ${s.p.length}／${lv.n}，接著拼</span>` : ''; };
    if (tab === 'own') return `<div class="jg-own"><p>📷 選一張照片或圖片（自然課的植物、校外教學的照片、自己畫的圖……），馬上變成拼圖！</p><p class="section-sub">圖片只在這台機器上用，不會傳到網路，也不會存起來。沒有星星和經驗值。</p>
      <div class="jg-sizes">${SIZES.map((s, i) => `<button data-own="${s[0]}" class="${i ? '' : 'on'}">${s[0]} 片</button>`).join('')}</div><label class="btn btn-orange jg-file">🖼️ 選圖片<input type="file" accept="image/*" id="jgFile"></label><p class="pz-msg" id="jgOwnMsg"></p></div>`;
    if (tab === 'ani') return `<div class="jg-grid big">${SCENES.map(([s, n]) => { const L = ANI.filter(l => l.pic === s), won = L.some(l => ctx.wins(l.id)); return `<div class="jg-scene"><img src="${DIR}t_a_${s}.jpg" alt="" loading="lazy"><b>${ctx.esc(n)}</b><small>${new Set(POS[s].map(m => m[0])).size} 種動物</small><div class="jg-sizes">${L.map(l => `<button data-jg="${l.id}" class="${ctx.wins(l.id) ? 'done' : ''}${sv[l.id] ? ' half' : ''}" title="${prize(l)}">${ctx.wins(l.id) ? '✅ ' : sv[l.id] ? '⏸ ' : ''}${l.n} 片<small>⭐${l.stars}</small></button>`).join('')}</div>${won ? `<button class="btn btn-soft" data-book="${s}">📖 動物圖鑑</button>` : ''}</div>`; }).join('')}</div>`;
    if (tab === 'inst') return `<div class="jg-grid">${INST.map(l => `<div class="jg-scene${ctx.wins(l.id) ? ' done' : ''}"><img src="${DIR}t_i_${l.pic}.jpg" alt="" loading="lazy"><b>${ctx.wins(l.id) ? '✅ ' : ''}${ctx.esc(l.short)}</b><small>${ctx.esc(T.inst[l.pic].f)}</small><button class="btn btn-orange" data-jg="${l.id}">${sv[l.id] ? '⏸ 接著拼' : ctx.wins(l.id) ? '🧩 再拼一次' : '🧩 開始拼'}</button>${ctx.wins(l.id) ? `<button class="btn btn-soft" data-inst="${l.pic}">🎵 彈彈看</button>` : ''}</div>`).join('')}</div>`;
    return `<div class="jg-grid">${MAPS.filter(l => l.set === tab).map(l => `<button class="pz-level jg-map${ctx.wins(l.id) ? ' done' : ''}" data-jg="${l.id}"><canvas data-mini="${l.id}"></canvas><span class="pz-lv-name">${ctx.wins(l.id) ? '✅ ' : ''}${ctx.esc(l.short)}</span><span class="pz-lv-sub">${ctx.esc(l.desc)}（${l.n} 塊）</span><span class="pz-lv-prize">${prize(l)}</span>${half(l)}</button>`).join('')}</div>`;
  }
  const NOTE = { tw: '把縣市放回地圖上，每放對一塊就會看到介紹。', tc: '認識臺中市的 29 個區，每一區有什麼特色？', ani: '自己選片數，最多 100 片！拼完點動物，看看牠是誰。', inst: '拼完就能聽到樂器的聲音，還可以自己彈。', world: '七大洲、五大洋在哪裡？', own: '用自己的圖片來拼圖。' };
  function home(el) {
    if (!TABS.some(t => t[0] === tab)) tab = 'tw';
    el.innerHTML = `<h3 class="pz-h3">🧩 拼圖樂園</h3><div class="jg-tabs" role="tablist">${TABS.map(t => `<button role="tab" aria-selected="${t[0] === tab}" class="${t[0] === tab ? 'on' : ''}" data-tab="${t[0]}"><span>${t[1]}</span>${t[2]}</button>`).join('')}</div><p class="section-sub">${NOTE[tab]}</p>${homeBody(saves())}`;
    const each = (s, f) => el.querySelectorAll(s).forEach(f);
    each('[data-tab]', b => b.addEventListener('click', () => { tab = b.dataset.tab; try { localStorage.setItem(TAB, tab); } catch (e) { /* 忽略 */ } home(el); }));
    each('[data-jg]', b => b.addEventListener('click', () => start(b.dataset.jg)));
    each('[data-book]', b => b.addEventListener('click', () => aniPanel(openBox('📖 ' + SCENES.find(s => s[0] === b.dataset.book)[1]), b.dataset.book)));
    each('[data-inst]', b => b.addEventListener('click', () => { audio(); instPanel(openBox('🎵 ' + T.inst[b.dataset.inst].n), b.dataset.inst); }));
    each('[data-mini]', cv => { const S = build(BY_ID[cv.dataset.mini]); S.P.forEach(p => { p.on = !BY_ID[cv.dataset.mini].hard; }); const s = Math.min(150 / S.W, 110 / S.H), lb = S.P.map(p => p.name); S.P.forEach(p => { p.name = ''; }); drawMini(cv, S, s, BY_ID[cv.dataset.mini].hard); S.P.forEach((p, i) => { p.name = lb[i]; }); });
    let n = 12;
    each('[data-own]', b => b.addEventListener('click', () => { n = +b.dataset.own; each('[data-own]', x => x.classList.toggle('on', x === b)); }));
    const f = el.querySelector('#jgFile');
    if (f) f.addEventListener('change', () => { if (f.files[0]) ownPic(f.files[0], n, el.querySelector('#jgOwnMsg')); });
  }
  function drawMini(cv, S, s, hard) {
    const c = size(cv, S.W * s, S.H * s); c.scale(s, s);
    S.under.forEach(p => { c.fillStyle = '#e9e6df'; c.fill(p.path, 'evenodd'); });
    S.P.forEach(p => { c.fillStyle = hard ? '#8d9aa5' : p.color; c.fill(p.path, 'evenodd'); c.lineWidth = .8 / s; c.strokeStyle = hard ? '#8d9aa5' : '#fff'; c.stroke(p.path); });
  }
  function ownPic(file, n, msg) {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(u); const r = Math.min(1, 1440 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); let w = Math.round(im.naturalWidth * r), h = Math.round(im.naturalHeight * r);
      if (Math.min(w, h) < 40) { msg.textContent = '這張圖太小了，換一張看看。'; return; }
      const cw = Math.min(w, h * 2), ch = Math.min(h, w * 2);   // 太長的圖只留中間
      cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h); start('', { img: cv, n });
    };
    im.onerror = () => { URL.revokeObjectURL(u); msg.textContent = '這個檔案打不開，請換一張 JPG 或 PNG 圖片。'; };
    im.src = u;
  }

  const api = {
    attach(c) { ctx = c; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (g && g.S && !drag && $('#jgCv') && ctx.pane.getClientRects().length) layout(); }, 180); }); },
    home, render,
    isPlaying() { return !!g && !g.done; },
    hide() { full(false); cancelDrag(); if (g && !g.done && g.S) { g.t0 = secs(); g.at = 0; keep(); } stopSound(); closeBox(); try { window.PuppyZySound && window.PuppyZySound.stop(); } catch (e) { /* 忽略 */ } },
    LEVELS,
    _t: {
      start, solve, hint, hintMax, build, near: (i, x, y) => near(i, x, y), put, wrong, sound, files, notes, instPanel, aniPanel, BY_ID, MAPS, ANI, INST, SCENES, SAVE, saves, game: () => g, setTab: t => { tab = t; },
      // 自動測試：每一關都做得出來、塊數對、位置在板子裡、介紹都有
      checkAll() {
        const bad = [];
        LEVELS.forEach(l => {
          const S = build(l, l.kind === 'map' ? null : { width: IW, height: IH });
          if (S.P.length !== l.n) bad.push(l.id + ' 塊數 ' + S.P.length);
          S.P.forEach(p => { if (!(p.x0 > -1 && p.y0 > -1 && p.x1 < S.W + 1 && p.y1 < S.H + 1 && p.x1 - p.x0 > 4)) bad.push(l.id + ' 位置 ' + (p.name || p.i)); if (l.kind === 'map' && !(T[l.set][p.name] || '').length) bad.push('沒介紹 ' + p.name); });
        });
        Object.keys(POS).forEach(s => POS[s].forEach(m => { if (!T.ani[m[0]]) bad.push('沒介紹 ' + m[0]); }));
        INST.forEach(l => { if (!notes(l.pic).every(n => n[0] >= 0 && n[0] < (T.inst[l.pic].hits || SEMI).length)) bad.push('曲子 ' + l.pic); });
        return bad;
      }
    }
  };
  window.PuppyJigsaw = api;
})();
