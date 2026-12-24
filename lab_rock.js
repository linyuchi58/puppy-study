// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🪨 岩石礦物實驗室（v3.92.0，國小自然「岩石、礦物與土壤」單元）
// 🧪 自由實驗 8 個：岩石標本桌（放大鏡）、岩石變變變（岩石循環）、礦物觀察盒（看、摸、聞）、硬度刻劃台、鉛筆工廠、風化時光機、化石怎麼形成、科學家故事
// 🏆 任務 10 關：岩石觀察員、三大岩類、岩石變變變、礦物大偵探、誰比較硬、岩礦的用途、從岩石到土壤、保護土壤、化石挖掘隊、綜合快問快答
// 岩石和礦物的圖都是程式畫的（沒有用課本照片）。畫面框架在 lab_kit.js。
(function () {
  'use strict';
  const K = window.PuppyLabKit; if (!K) return;
  const { rint, shuffle, starsBy } = K;

  // ════════════════════════════════════════════════════════════════════
  //  資料
  // ════════════════════════════════════════════════════════════════════
  const TYPE = {
    sed: { name: '沉積岩', color: '#558b2f', sub: '岩石碎屑和土壤一直堆積、壓緊形成，看得到一層一層的「層理」' },
    ign: { name: '火成岩', color: '#d84315', sub: '岩漿在地表或地殼內部冷卻、凝固形成' },
    met: { name: '變質岩', color: '#5e35b1', sub: '岩石被埋到地底下，長期受到高溫和高壓形成' }
  };
  const ROCKS = [
    { id: 'sand', name: '砂岩', t: 'sed', see: '黃褐色，看得到一粒一粒的沙', touch: '摸起來粗粗的，有顆粒的感覺', how: '沙粒一層層堆積，被壓緊、黏在一起', use: '鋪步道、做擋土牆' },
    { id: 'lime', name: '石灰岩', t: 'sed', see: '灰白色，顆粒很細', touch: '表面細細的，不太光滑', how: '貝殼、珊瑚等生物的碎屑堆積、壓緊形成（主要礦物是方解石）', use: '製造水泥的主要原料' },
    { id: 'shale', name: '頁岩', t: 'sed', see: '灰黑色，一層一層像書頁', touch: '薄薄的，容易一片片剝開', how: '很細的泥一層層堆積、壓緊', use: '燒磚、做瓦的原料' },
    { id: 'and', name: '安山岩', t: 'ign', see: '灰黑色，有許多大小不同的斑點', touch: '硬硬的，表面有點粗', how: '岩漿噴到地表附近，冷卻凝固', use: '廟宇的龍柱、石獅子和牆壁石雕' },
    { id: 'bas', name: '玄武岩', t: 'ign', see: '深灰黑色，常有小小的氣孔', touch: '很硬，有些地方有小洞', how: '岩漿流到地表，很快冷卻凝固；澎湖的柱狀玄武岩很有名', use: '鋪路、做石牆' },
    { id: 'gra', name: '花岡岩', t: 'ign', see: '粉紅、白、黑的顆粒混在一起', touch: '很硬，顆粒看得很清楚', how: '岩漿在地底下慢慢冷卻，礦物長得比較大顆（長石、石英、黑雲母）', use: '外牆、室外地板' },
    { id: 'mar', name: '大理岩', t: 'met', see: '白色，表面有不規則的紋路', touch: '磨光以後很光滑', how: '石灰岩在地底下受到高溫、高壓變成', use: '藝品、家具、雕刻' },
    { id: 'slate', name: '板岩', t: 'met', see: '黑灰色，可以劈成平平的薄板', touch: '平平滑滑的石板', how: '頁岩在地底下受到高溫、高壓變成', use: '原住民族的石板屋' },
    { id: 'gne', name: '花岡片麻岩', t: 'met', see: '黑白相間、彎彎曲曲的條紋', touch: '硬硬的，條紋很明顯', how: '花岡岩在地底下受到高溫、高壓變成', use: '建築石材、造景' }
  ];
  const RK = {}; ROCKS.forEach(r => { RK[r.id] = r; });
  const MINS = [
    { id: 'talc', name: '滑石', h: 1, see: '白色或淺灰色，表面有一點柔柔的光', touch: '滑滑的，手上會留下白色粉末', smell: '沒有特別的味道', use: '磨成粉，用在造紙、塗料、耐火和絕緣材料', task: 1 },
    { id: 'gyp', name: '石膏', h: 2, see: '白色半透明，有一條條直直的紋路', touch: '不太硬，指甲就能刻出痕跡', smell: '沒有特別的味道', use: '做成石膏板，蓋房子用的建材', task: 1 },
    { id: 'cal', name: '方解石', h: 3, see: '透明或白色，像歪歪斜斜的方塊', touch: '平平滑滑，指甲刻不動、硬幣刻得動', smell: '沒有特別的味道', use: '石灰岩和大理岩裡的主要礦物', task: 1 },
    { id: 'flu', name: '螢石', h: 4, see: '紫色或綠色，像小方塊', touch: '硬硬的', smell: '沒有特別的味道', use: '煉鐵、做鏡片的材料' },
    { id: 'apa', name: '磷灰石', h: 5, see: '藍綠色柱子', touch: '硬硬的', smell: '沒有特別的味道', use: '做肥料的原料' },
    { id: 'ort', name: '正長石', h: 6, see: '淡粉紅色', touch: '很硬', smell: '沒有特別的味道', use: '做陶瓷的原料' },
    { id: 'qua', name: '石英', h: 7, see: '透明閃亮，像六角形的柱子（透明又結晶良好的叫水晶）', touch: '很硬，硬幣也刻不動它', smell: '沒有特別的味道', use: '做成飾品', task: 1 },
    { id: 'top', name: '黃玉', h: 8, see: '橘黃色，亮晶晶', touch: '非常硬', smell: '沒有特別的味道', use: '做成寶石' },
    { id: 'cor', name: '剛玉', h: 9, see: '紅色的叫紅寶石、藍色的叫藍寶石', touch: '非常硬', smell: '沒有特別的味道', use: '做成寶石、磨東西的砂紙' },
    { id: 'dia', name: '鑽石', h: 10, see: '透明，會閃閃發光', touch: '自然界最硬的礦物', smell: '沒有特別的味道', use: '做成鑽石刀頭切割玻璃' },
    { id: 'gph', name: '石墨', h: 1.5, see: '黑灰色，有金屬一樣的光澤', touch: '滑滑的，手上會留下黑色粉末', smell: '沒有特別的味道', use: '和黏土混合，做成鉛筆的筆芯', task: 1, extra: 1 },
    { id: 'sul', name: '硫黃', h: 2, see: '鮮豔的黃色', touch: '有點脆，會掉黃色的粉', smell: '有特別的刺鼻味道', use: '容易燃燒，是製造火藥、煙火的原料之一', task: 1, extra: 1 }
  ];
  const MN = {}; MINS.forEach(m => { MN[m.id] = m; });
  const MOHS = MINS.filter(m => !m.extra);
  const COIN = 3.5;   // 壹圓硬幣（銅合金）約 3～3.5：刻得動方解石，刻不動石英

  // ════════════════════════════════════════════════════════════════════
  //  用程式畫岩石：每個點算顏色（雜訊＋顆粒），再加上立體的光影
  // ════════════════════════════════════════════════════════════════════
  const hash = (x, y, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function noise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17;
  function cell(x, y, s) {   // 最近的顆粒：[編號亂數, 距離, 到邊界的距離]
    const xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, dx = cx + hash(cx, cy, s) - x, dy = cy + hash(cx, cy, s + 7) - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = hash(cx, cy, s + 13); } else if (d < d2) d2 = d; }
    return [id, Math.sqrt(d1), Math.sqrt(d2) - Math.sqrt(d1)];
  }
  const C = (r, g, b, k) => [r * k, g * k, b * k];
  // 每種岩石在 (x, y)（單位約 1 公分＝40）的顏色
  const TEX = {
    gra(x, y) { const c = cell(x / 9, y / 9, 3), k = .9 + .2 * noise(x / 2, y / 2, 5); const e = c[2] < .08 ? .82 : 1; if (c[0] < .42) return C(214, 150, 132, k * e); if (c[0] < .72) return C(226, 220, 212, k * e); if (c[0] < .84) return C(188, 178, 172, k * e); return C(48, 42, 44, k); },
    and(x, y) { const n = .85 + .3 * fbm(x / 6, y / 6, 11); const c = cell(x / 17, y / 17, 21), d = cell(x / 6, y / 6, 29); if (c[0] > .5 && c[1] < .16 + .28 * (c[0] - .5) * 2) return C(222, 222, 228, .86 + .2 * noise(x / 2, y / 2, 4)); if (d[0] > .72 && d[1] < .3) return C(190, 190, 200, n); if (d[0] < .12 && d[1] < .35) return C(30, 30, 38, 1); return C(92, 92, 106, n); },
    bas(x, y) { const n = .8 + .4 * fbm(x / 5, y / 5, 31), c = cell(x / 14, y / 14, 37); if (c[0] > .62 && c[1] < .2) return C(26, 28, 32, .8 + c[1]); return C(82, 88, 94, n); },
    sand(x, y) { const g = cell(x / 2.6, y / 2.6, 41), b = .9 + .16 * Math.sin((y + 9 * fbm(x / 40, y / 40, 43)) / 9); const k = (.72 + .5 * g[0]) * b * (g[2] < .12 ? .86 : 1); return C(188, 158, 104, k); },
    lime(x, y) { const n = .88 + .2 * fbm(x / 9, y / 9, 51), c = cell(x / 15, y / 15, 53); if (c[0] > .8 && c[1] > .22 && c[1] < .34) return C(228, 226, 218, 1); return C(182, 180, 174, n); },
    shale(x, y) { const w = y + 5 * noise(x / 40, y / 22, 61), l = hash(Math.floor(w / 5), 3, 67), f = (w / 5) % 1; return C(74, 70, 70, (.72 + .5 * l) * (f < .16 ? .55 : 1) * (.9 + .2 * noise(x / 5, y / 2, 63))); },
    mar(x, y) { const v = Math.abs(Math.sin((x * .5 + y * .9) / 17 + 5 * fbm(x / 34, y / 34, 71))), t = v < .16 ? .58 + v * 2.2 : .95; const n = .95 + .08 * noise(x / 3, y / 3, 73); return C(236, 232, 232, t * n); },
    slate(x, y) { const w = (x * .32 + y), l = hash(Math.floor(w / 22), 5, 81); return C(66, 68, 76, (.82 + .36 * l) * (.94 + .12 * fbm(x / 12, y / 4, 83)) * (((w / 22) % 1 + 1) % 1 < .05 ? .6 : 1)); },
    gne(x, y) { const w = y + 11 * Math.sin(x / 26 + 3 * noise(x / 50, y / 50, 91)) + 6 * fbm(x / 14, y / 14, 93), b = Math.sin(w / 4.6), n = .82 + .36 * noise(x / 2.4, y / 2.4, 95); return b > .1 ? C(208, 206, 202, n) : b > -.25 ? C(140, 136, 134, n) : C(44, 44, 48, n); },
    // 礦物（整塊的）
    talc(x, y) { return C(226, 232, 228, .86 + .2 * fbm(x / 16, y / 9, 101)); },
    gyp(x, y) { return C(224, 230, 222, .8 + .16 * noise(x / 3.2, y / 70, 111) + .12 * fbm(x / 30, y / 30, 113)); },
    ort(x, y) { return C(226, 182, 160, .84 + .2 * fbm(x / 14, y / 8, 121)); },
    gph(x, y) { const n = fbm(x / 13, y / 6, 131); return C(84, 88, 94, .55 + n * .9 + (noise(x / 5, y / 3, 133) > .82 ? .5 : 0)); },
    sul(x, y) { return C(226, 214, 46, .72 + .42 * fbm(x / 10, y / 10, 141)); },
    cor(x, y) { return C(196, 40, 88, .7 + .5 * fbm(x / 16, y / 16, 151)); },
    top(x, y) { return C(232, 150, 54, .75 + .4 * fbm(x / 18, y / 14, 161)); }
  };
  const SHAPE = { sand: [1.05, .8, 5], lime: [1, .86, 9], shale: [1.12, .58, 14], and: [1.05, .82, 23], bas: [.92, .95, 31], gra: [.98, .9, 38], mar: [1.15, .68, 47], slate: [1.16, .56, 52], gne: [1.05, .78, 66], talc: [1, .72, 71], gyp: [.72, .98, 76], ort: [.95, .8, 83], gph: [1, .85, 88], sul: [1.02, .85, 95], cor: [.85, .85, 99], top: [.8, .95, 104] };
  function radius(id, a) {   // 有稜有角的石頭外形
    const s = SHAPE[id][2], N = 9, t = ((a / 6.28318 + 1) % 1) * N, i = Math.floor(t), f = t - i;
    const p = j => { const k = (j + N) % N; return .82 + .26 * hash(k, 1, s); };
    return p(i) * (1 - f) + p(i + 1) * f + .025 * noise(t * 5, 2, s);
  }
  // 把岩石畫到 ImageData：中心在 (cx, cy)，R＝半徑，zoom＝紋理放大
  function shade(id, px, py, w, h) {   // 回傳 [r,g,b] 或 null（在石頭外面）；px,py 是標本桌座標（寬 w 高 h）
    const S = SHAPE[id], R = Math.min(w / 2 / 1.22, h / 2 / 1.02), dx = (px - w / 2) / (R * S[0]), dy = (py - h / 2) / (R * S[1]);
    const d = Math.sqrt(dx * dx + dy * dy), r = radius(id, Math.atan2(dy, dx)), q = d / r;
    if (q > 1) return null;
    const u = 200 / w, c = TEX[id](px * u + 100, py * u + 100);
    const f = cell(dx * 1.7 + 5, dy * 1.7 + 5, S[2]);                 // 石頭的平面（稜角）
    let k = 1.1 - .34 * (dx * .45 + dy * .75) + (f[0] - .5) * .3 * Math.min(1, f[2] * 7) + (noise(dx * 2.4 + 9, dy * 2.4 + 9, S[2]) - .5) * .22;
    if (q > .8) k *= 1 - (q - .8) * (dx + dy > 0 ? 2.1 : .5);
    return [c[0] * k, c[1] * k, c[2] * k];
  }
  const cache = {};
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rockCanvas(id, w, h) {
    const key = id + w; if (cache[key]) return cache[key];
    const cv = canvas(w, h), x = cv.getContext('2d');
    if (!TEX[id]) { crystal(x, id, w, h); cache[key] = cv; return cv; }
    const im = x.createImageData(w, h), D = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = shade(id, i, j, w, h); if (!c) continue; const o = (j * w + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
    x.putImageData(im, 0, 0); cache[key] = cv; return cv;
  }
  // 結晶形狀的礦物用幾個平面畫
  function crystal(x, id, w, h) {
    x.save(); x.translate(w / 2, h / 2); const s = Math.min(w, h) / 200; x.scale(s, s); x.lineJoin = 'round';
    const f = (pts, col) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.6; x.stroke(); };
    if (id === 'cal') { f([[-78, -30], [22, -58], [78, -22], [-20, 10]], '#f4f6f7'); f([[-78, -30], [-20, 10], [-14, 68], [-72, 26]], '#d3dadd'); f([[-20, 10], [78, -22], [82, 34], [-14, 68]], '#e3e9eb'); x.strokeStyle = 'rgba(120,140,150,.45)'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(-20 + i * 24, 10 - i * 8); x.lineTo(-14 + i * 24, 68 - i * 8.5); x.stroke(); } }
    else if (id === 'qua') { const P = (dx, r, k) => { x.save(); x.translate(dx, 0); x.rotate(r); x.scale(k, k); f([[-26, -46], [-8, -84], [-8, 76], [-26, 62]], '#cfdde4'); f([[-8, -84], [14, -50], [14, 80], [-8, 76]], '#f7fbfd'); f([[-26, -46], [-8, -84], [14, -50], [-8, -38]], '#ffffff'); f([[14, -50], [28, -40], [28, 64], [14, 80]], '#b5c8d1'); x.restore(); }; P(-34, -.42, .75); P(38, .4, .7); P(2, .03, 1); }
    else if (id === 'flu') { const cu = (a, b, k, c1, c2, c3) => { x.save(); x.translate(a, b); x.scale(k, k); f([[-40, -24], [0, -44], [40, -24], [0, -4]], c1); f([[-40, -24], [0, -4], [0, 44], [-40, 22]], c2); f([[0, -4], [40, -24], [40, 22], [0, 44]], c3); x.restore(); }; cu(-32, -14, 1, '#d9b8ee', '#8e5bb5', '#b184d6'); cu(34, 0, .9, '#cdeedd', '#5fa98a', '#8fcfb3'); cu(-4, 34, .8, '#e2c8f3', '#9a68c0', '#bd94de'); }
    else if (id === 'apa') { f([[-20, -72], [0, -82], [20, -72], [0, -62]], '#a5e0dc'); f([[-20, -72], [0, -62], [0, 84], [-20, 72]], '#2f8f8b'); f([[0, -62], [20, -72], [20, 72], [0, 84]], '#58bdb6'); f([[20, -72], [32, -60], [32, 62], [20, 72]], '#23736f'); }
    else if (id === 'dia') { f([[-44, -46], [44, -46], [72, -14], [-72, -14]], '#e9f6fb'); f([[-72, -14], [-24, -14], [0, 74]], '#b9dbe8'); f([[-24, -14], [24, -14], [0, 74]], '#f8fdff'); f([[24, -14], [72, -14], [0, 74]], '#a4cbdc'); f([[-44, -46], [-24, -14], [0, -46]], '#ffffff'); f([[0, -46], [24, -14], [44, -46]], '#cfe8f2'); x.fillStyle = '#fff'; x.font = '26px sans-serif'; x.fillText('✦', 48, -48); }
    else if (id === 'bio') { for (let i = 5; i >= 0; i--) f([[-64 + i * 3, 10 + i * 7], [-20, -34 + i * 7], [62 - i * 2, -14 + i * 7], [24, 30 + i * 7]], i % 2 ? '#2b2522' : '#4b413b'); }
    x.restore();
  }
  const urls = {};
  function img(id, w) { w = w || 200; const k = id + w; if (!urls[k]) urls[k] = rockCanvas(id, w, Math.round(w * .82)).toDataURL('image/png'); return urls[k]; }
  function zoomUrl(id) {   // 圓形放大圖（看紋理用）
    const k = 'z' + id; if (urls[k]) return urls[k];
    const cv = canvas(120, 120), x = cv.getContext('2d'), im = x.createImageData(120, 120), D = im.data;
    for (let j = 0; j < 120; j++) for (let i = 0; i < 120; i++) { if ((i - 60) * (i - 60) + (j - 60) * (j - 60) > 3300) continue; const c = TEX[id](i / 2.6 + 170, j / 2.6 + 170), o = (j * 120 + i) * 4; D[o] = c[0] * 1.08; D[o + 1] = c[1] * 1.08; D[o + 2] = c[2] * 1.08; D[o + 3] = 255; }
    x.putImageData(im, 0, 0); x.strokeStyle = '#6d4c41'; x.lineWidth = 5; x.beginPath(); x.arc(60, 60, 57, 0, 7); x.stroke();
    return (urls[k] = cv.toDataURL());
  }
  const pic = (id, w) => `<img src="${img(id)}" width="${w || 150}" alt="">`;
  const btn = (k, v, t, on) => `<button class="lk-b${on ? ' on' : ''}" data-${k}="${v}">${t}</button>`;

  // ════════════════════════════════════════════════════════════════════
  //  自由實驗
  // ════════════════════════════════════════════════════════════════════
  // A. 標本桌：拿著放大鏡在石頭上移動
  function playTable(g) {
    let cur = 'mar'; const W = 560, H = 440;
    g.layout(`<canvas class="lk-cv" id="rkCv" width="${W}" height="${H}"></canvas>`, '');
    const cv = g.q('#rkCv'), x = cv.getContext('2d'); let p = { x: 330, y: 200 };
    const draw = () => {
      x.fillStyle = '#efe6d8'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(90,60,30,.18)'; x.beginPath(); x.ellipse(W / 2, H - 40, 200, 20, 0, 0, 7); x.fill();
      x.drawImage(rockCanvas(cur, W, H), 0, 0);
      const r = 78, im = x.getImageData(Math.round(p.x) - r, Math.round(p.y) - r, r * 2, r * 2), D = im.data, z = 3;
      for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const a = i - r, b = j - r; if (a * a + b * b > r * r) continue; const o = (j * r * 2 + i) * 4, c = shade(cur, p.x + a / z, p.y + b / z, W, H) || [239, 230, 216]; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
      x.putImageData(im, Math.round(p.x) - r, Math.round(p.y) - r);
      x.strokeStyle = '#5d4037'; x.lineWidth = 9; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x + r * .75, p.y + r * .75); x.lineTo(p.x + r * 1.35, p.y + r * 1.35); x.stroke();
    };
    const side = () => {
      const R = RK[cur], T = TYPE[R.t];
      const e = g.side(`<div class="lk-pics">${ROCKS.map(r => `<button class="lk-p${r.id === cur ? ' on' : ''}" data-r="${r.id}"><img src="${img(r.id)}" alt="">${r.name}</button>`).join('')}</div>
        <div class="lb-info"><b style="font-size:1.2rem">${R.name}</b>　<span style="background:${T.color};color:#fff;border-radius:99px;padding:2px 10px">${T.name}</span><br>👀 ${R.see}<br>✋ ${R.touch}<br>🌋 ${R.how}<br>🏠 用途：${R.use}</div>`);
      e.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.r; g.snd('tap'); side(); draw(); }));
    };
    g.track(cv, (q) => { p = { x: Math.max(82, Math.min(W - 82, q.x)), y: Math.max(82, Math.min(H - 82, q.y)) }; draw(); });
    side(); draw(); g.say('🔍 按住放大鏡，在石頭上移來移去看紋路！');
  }

  // B. 岩石循環
  const CY = { magma: ['岩漿', '🌋'], and: ['安山岩'], gra: ['花岡岩'], bits: ['碎屑和泥沙', '⏳'], shell: ['貝殼、珊瑚碎屑', '🐚'], sand: ['砂岩'], shale: ['頁岩'], lime: ['石灰岩'], gne: ['花岡片麻岩'], slate: ['板岩'], mar: ['大理岩'], qzt: ['石英岩', '🪨'], amet: ['變質的安山岩', '🪨'] };
  const ACTS = [['fast', '❄️ 在地表很快冷卻'], ['slow', '🧊 在地底慢慢冷卻'], ['wea', '🌧️ 風化、搬運'], ['psand', '🏖️ 沙粒堆積、壓緊'], ['pmud', '🟫 細泥堆積、壓緊'], ['press', '🗜️ 深埋：高溫＋高壓'], ['melt', '🔥 熔化']];
  const ROCKY = ['and', 'gra', 'sand', 'shale', 'lime', 'gne', 'slate', 'mar', 'qzt', 'amet'];
  function cyc(s, a) {
    if (a === 'fast') return s === 'magma' ? 'and' : null;
    if (a === 'slow') return s === 'magma' ? 'gra' : null;
    if (a === 'wea') return ROCKY.indexOf(s) >= 0 ? 'bits' : null;
    if (a === 'psand') return s === 'bits' ? 'sand' : s === 'shell' ? 'lime' : null;
    if (a === 'pmud') return s === 'bits' ? 'shale' : s === 'shell' ? 'lime' : null;
    if (a === 'melt') return ROCKY.indexOf(s) >= 0 ? 'magma' : null;
    if (a === 'press') return { gra: 'gne', sand: 'qzt', shale: 'slate', lime: 'mar', and: 'amet', gne: 'gne', slate: 'slate', mar: 'mar', qzt: 'qzt', amet: 'amet' }[s] || null;
    return null;
  }
  const CWHY = { fast: '岩漿噴到地表很快冷卻，變成<b>安山岩</b>（火成岩）。', slow: '岩漿在地底慢慢冷卻，礦物長得比較大顆，變成<b>花岡岩</b>（火成岩）。', wea: '風吹、雨打、日曬，岩石碎成小碎屑，被水帶到低處。', psand: '一層一層堆積、壓緊，變成<b>沉積岩</b>。', pmud: '一層一層堆積、壓緊，變成<b>沉積岩</b>。', press: '埋到很深的地方，長期受到高溫和高壓，變成<b>變質岩</b>。', melt: '溫度太高了，岩石熔化成<b>岩漿</b>！' };
  function cycBad(s, a) {
    if (a === 'fast' || a === 'slow') return '只有<b>岩漿</b>才需要冷卻凝固喔！';
    if (a === 'psand' || a === 'pmud') return s === 'magma' ? '岩漿是冷卻凝固，不是堆積壓緊。' : '要先變成<b>碎屑</b>，才能堆積、壓緊。';
    if (a === 'wea') return s === 'magma' ? '岩漿在地底下，還沒變成岩石，吹不到風、淋不到雨。' : '已經是碎屑了，下一步可以堆積、壓緊。';
    return s === 'magma' ? '岩漿已經是熔化的了，先讓它冷卻看看。' : '碎屑要先堆積、壓緊變成岩石。';
  }
  const CPOS = { magma: [150, 372], and: [178, 118], gra: [250, 318], bits: [430, 206], shell: [560, 236], sand: [520, 300], shale: [590, 300], lime: [560, 300], gne: [400, 392], slate: [560, 392], mar: [600, 392], qzt: [500, 392], amet: [360, 392] };
  function cycSvg(s, goal) {
    const [px, py] = CPOS[s], T = CY[s];
    return `<svg viewBox="0 0 760 450" role="img" aria-label="岩石循環"><defs><linearGradient id="rkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8f5"/><stop offset="1" stop-color="#e8f7ff"/></linearGradient><linearGradient id="rkDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a1887f"/><stop offset=".6" stop-color="#8d5a45"/><stop offset="1" stop-color="#d1492b"/></linearGradient></defs>
      <rect width="760" height="450" fill="url(#rkSky)"/><circle cx="690" cy="58" r="30" fill="#ffd54f"/>
      <path d="M0 200 L70 150 L150 70 L206 70 L280 160 L350 175 L440 215 L500 240 L760 240 L760 450 L0 450Z" fill="url(#rkDeep)"/>
      <path d="M0 200 L70 150 L150 70 L206 70 L280 160 L350 175 L440 215 L500 240" fill="none" stroke="#6b8e4e" stroke-width="11" stroke-linejoin="round"/>
      <path d="M497 240 L760 240 L760 266 L540 266Z" fill="#4fa7d8"/><path d="M497 238 H760" stroke="#e1f5fe" stroke-width="4"/>
      <path d="M520 266 H760 V280 H534Z" fill="#d7b87c"/><path d="M534 280 H760 V296 H552Z" fill="#b08f5f"/><path d="M552 296 H760 V314 H572Z" fill="#8f7a63"/>
      <path d="M160 70 Q178 84 196 70 L190 200 Q196 290 252 316 Q300 360 230 408 Q140 440 86 400 Q50 356 116 318 Q168 280 168 200Z" fill="#ff7043"/><path d="M168 78 Q178 86 188 78 L183 210 Q190 300 236 330 Q262 362 214 392 Q146 416 104 386 Q84 356 128 330 Q176 294 175 210Z" fill="#ffca28"/>
      <path d="M160 70 Q150 40 172 34 Q168 12 196 20 Q222 14 214 42 Q226 60 196 70Z" fill="#cfd8dc" opacity=".85"/>
      <path d="M290 165 Q360 190 430 220 T505 246" stroke="#64b5f6" stroke-width="6" fill="none"/>
      <g font-size="15" font-weight="800" fill="#3e2723"><text x="26" y="300" fill="#fff">地底下</text><text x="640" y="232" fill="#01579b">海</text><text x="330" y="160">🌧️ 河流搬運</text><text x="640" y="345" fill="#fff">沉積層</text><text x="420" y="438" fill="#fff">深處：又熱又擠</text></g>
      <g transform="translate(${px} ${py})"><circle r="46" fill="#fffde7" stroke="#f9a825" stroke-width="5"/>${T[1] ? `<text text-anchor="middle" y="14" font-size="42">${T[1]}</text>` : `<image href="${img(s)}" x="-42" y="-35" width="84" height="69"/>`}<g transform="translate(0 62)"><rect x="-68" y="-15" width="136" height="26" rx="13" fill="#5d4037"/><text text-anchor="middle" y="4" font-size="16" font-weight="900" fill="#fff">${T[0]}</text></g></g></svg>`;
  }
  const GOALS = [
    { s: 'magma', t: 'gra', n: 1 }, { s: 'gra', t: 'sand', n: 2 }, { s: 'shell', t: 'mar', n: 2 }, { s: 'and', t: 'slate', n: 3 }, { s: 'sand', t: 'and', n: 2 }
  ];
  function cycSolve(s, t) { let q = [[s, 0]], seen = { [s]: 1 }; while (q.length) { const [a, d] = q.shift(); if (a === t) return d; ACTS.forEach(A => { const b = cyc(a, A[0]); if (b && !seen[b]) { seen[b] = 1; q.push([b, d + 1]); } }); } return -1; }
  function playCycle(g) {
    let i = 0, s = g.task ? GOALS[0].s : 'magma', steps = 0, extra = 0;
    const draw = () => {
      const G = g.task && GOALS[i];
      g.layout(cycSvg(s), `${G ? `<div class="lb-info">🎯 第 ${i + 1}／${GOALS.length} 個<br>把 <b>${CY[G.s][0]}</b> 變成 <b style="color:#d84315">${CY[G.t][0]}</b><br><span class="lk-note">最快 ${G.n} 步，已經走 ${steps} 步</span></div>` : '<h4>接下來發生什麼事？</h4>'}<div class="lk-btns">${ACTS.map(a => btn('a', a[0], a[1])).join('')}</div>${G ? '' : `<div class="lk-btns">${btn('new', 'magma', '🌋 從岩漿開始')}${btn('new', 'shell', '🐚 從貝殼碎屑開始')}</div>`}`);
      g.qa('[data-a]').forEach(b => b.addEventListener('click', () => act(b.dataset.a)));
      g.qa('[data-new]').forEach(b => b.addEventListener('click', () => { s = b.dataset.new; g.snd('tap'); draw(); g.say(''); }));
    };
    const act = a => {
      if (g.done || g.st.lock) return;
      const n = cyc(s, a);
      if (!n) { g.miss(cycBad(s, a)); return; }
      s = n; steps++; g.snd('place'); draw(); g.say(`${CWHY[a]}　現在是 <b>${CY[s][0]}</b>。`, 'good');
      if (g.task && s === GOALS[i].t) {
        g.st.lock = true; extra += steps - GOALS[i].n;
        g.after(900, () => {
          if (i === GOALS.length - 1) { g.finish(starsBy(g.misses + extra, 2, 6)); return; }
          g.say(`🎉 做出${CY[s][0]}了！`, 'good'); g.next('下一個目標 ▶', () => { i++; s = GOALS[i].s; steps = 0; g.st.lock = false; draw(); });
        });
      } else if (g.task && steps >= 8) g.say('繞太遠了嗎？按上面的「🔄 重置」可以重來。', 'warn');
    };
    draw(); g.say(g.task ? '想一想：岩石要經過什麼事，才會變成目標？' : '按按看，岩石會一直變來變去，這就是「岩石循環」！');
  }

  // C. 礦物觀察盒
  function playSense(g) {
    let cur = 'talc', how = 'see'; const list = MINS.filter(m => m.task);
    const fx = m => how === 'see' ? `<text x="280" y="70" font-size="46">✨</text>` : how === 'touch' ? `<text x="300" y="330" font-size="86">🖐️</text>${m.id === 'talc' || m.id === 'gph' || m.id === 'sul' ? Array.from({ length: 26 }, (_, i) => `<circle cx="${318 + i * 37 % 70}" cy="${262 + i * 23 % 70}" r="${2 + i % 3}" fill="${{ talc: '#fff', gph: '#37474f', sul: '#fbc02d' }[m.id]}" stroke="#90a4ae" stroke-width=".5"/>`).join('') : ''}` : `<text x="330" y="190" font-size="70">👃</text>${m.id === 'sul' ? '<path d="M260 120 q15 -20 0 -40 q-15 -20 0 -40 M290 130 q15 -20 0 -40 q-15 -20 0 -40" stroke="#c0b400" stroke-width="6" fill="none" stroke-linecap="round"/>' : ''}`;
    const draw = () => {
      const m = MN[cur];
      g.layout(`<svg viewBox="0 0 460 370"><rect width="460" height="370" fill="#eef3f6"/><rect x="40" y="300" width="380" height="26" rx="10" fill="#a1887f"/><image href="${img(cur, 300)}" x="70" y="70" width="290" height="238"/>${fx(m)}</svg>`,
        `<div class="lk-pics">${list.map(r => `<button class="lk-p${r.id === cur ? ' on' : ''}" data-r="${r.id}"><img src="${img(r.id)}" alt="">${r.name}</button>`).join('')}</div>
        <div class="lk-btns">${btn('h', 'see', '👀 看', how === 'see')}${btn('h', 'touch', '✋ 摸', how === 'touch')}${btn('h', 'smell', '👃 聞', how === 'smell')}</div>
        <div class="lb-info"><b style="font-size:1.15rem">${m.name}</b><br>${{ see: '👀 ', touch: '✋ ', smell: '👃 ' }[how]}${m[how]}<br>🏠 ${m.use}</div>
        <p class="lk-note">⚠️ 觀察真的礦物：不要用嘴巴嚐；聞的時候用手輕輕搧過來；摸完要洗手。</p>`);
      g.qa('[data-r]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.r; g.snd('tap'); draw(); }));
      g.qa('[data-h]').forEach(b => b.addEventListener('click', () => { how = b.dataset.h; g.snd('tap'); draw(); }));
    };
    draw(); g.say('用眼睛看、用手摸、用鼻子聞，找出每種礦物的特徵。');
  }

  // D. 硬度刻劃台：抓著工具在礦物上來回刻
  const TOOLS = { nail: { name: '指甲', h: 2.5, e: '💅' }, coin: { name: '壹圓硬幣', h: COIN, e: '🪙', svg: '<circle r="33" fill="#b9793f"/><circle r="33" fill="none" stroke="#7d4a1e" stroke-width="3"/><circle r="26" fill="none" stroke="#e0a868" stroke-width="2"/><text text-anchor="middle" y="12" font-size="34" font-weight="900" fill="#5d3413">1</text>' } };
  const hOf = id => (TOOLS[id] || MN[id]).h, nOf = id => (TOOLS[id] || MN[id]).name;
  function scratchBoard(g, a, b, done) {   // 在 g.q('#rkSc') 這個 svg 上：a（工具）刻 b
    const sv = g.q('#rkSc'); let p = { x: 430, y: 90 }, path = [], len = 0, over = false;
    const hard = hOf(a), soft = hOf(b), win = hard > soft;
    const draw = () => {
      sv.innerHTML = `<rect width="560" height="360" fill="#eceff1"/><rect x="30" y="314" width="500" height="20" rx="9" fill="#a1887f"/>
        ${TOOLS[b] ? `<text x="230" y="250" text-anchor="middle" font-size="170">${TOOLS[b].e}</text>` : `<image href="${img(b, 300)}" x="70" y="62" width="310" height="254"/>`}
        ${path.length > 1 ? `<polyline points="${path.map(q => q.x.toFixed(0) + ',' + q.y.toFixed(0)).join(' ')}" fill="none" stroke="${win ? '#455a64' : '#ffffff'}" stroke-width="${win ? 7 : 4}" opacity="${win ? .85 : .55}" stroke-linecap="round" stroke-linejoin="round"/>${win ? `<polyline points="${path.map(q => (q.x + 2).toFixed(0) + ',' + (q.y + 3).toFixed(0)).join(' ')}" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>` : ''}` : ''}
        <g transform="translate(${p.x} ${p.y})" style="cursor:grab">${TOOLS[a] ? TOOLS[a].svg ? `<g transform="translate(0 -32)">${TOOLS[a].svg}</g>` : `<text text-anchor="middle" y="4" font-size="78">${TOOLS[a].e}</text>` : `<image href="${img(a)}" x="-52" y="-84" width="110" height="90"/>`}<circle r="7" fill="#f9a825" stroke="#fff" stroke-width="2"/></g>
        <text x="225" y="350" text-anchor="middle" font-size="19" font-weight="900" fill="#3e2723">${nOf(b)}</text><text x="${Math.min(500, p.x)}" y="${Math.max(24, p.y - 92)}" text-anchor="middle" font-size="19" font-weight="900" fill="#bf360c">${nOf(a)}</text>`;
    };
    const end = () => { over = true; g.snd(win ? 'remove' : 'bounce'); g.say(win ? `「${nOf(b)}」被刻出痕跡了！所以 <b>${nOf(a)} 比較硬</b>。` : hard === soft ? '兩個一樣硬，互相都只有一點點痕跡。' : `「${nOf(b)}」沒有刻痕，反而是「${nOf(a)}」被磨掉了粉末。所以 <b>${nOf(b)} 比較硬</b>。`, 'good'); if (done) done(win); };
    const add = q => { const l = path[path.length - 1]; if (q.x < 95 || q.x > 355 || q.y < 95 || q.y > 285) return; if (l) len += Math.hypot(q.x - l.x, q.y - l.y); path.push(q); if (path.length > 160) path.shift(); if (!over && len > 260) end(); };
    if (g.st.off) g.st.off();
    const f = (q, st) => { if (st === 'hover') return; p = { x: q.x, y: q.y }; if (st === 'move') add(p); draw(); };
    g.st.sc = f; if (!sv.dataset.t) { sv.dataset.t = 1; g.track(sv, (q, st) => g.st.sc(q, st)); }
    g.st.auto = () => { if (over) return; let k = 0; const it = () => { k++; p = { x: 225 + 95 * Math.sin(k * .55), y: 190 + 18 * Math.cos(k * .3) }; add(p); draw(); if (!over && k < 60) g.after(28, it); }; it(); };
    draw();
  }
  const scSvg = '<svg id="rkSc" viewBox="0 0 560 360"></svg>';
  function mohsWheel(cur) {
    return `<svg viewBox="0 0 320 210">${MOHS.map((m, i) => { const a = Math.PI + (i + .5) * Math.PI / 10, a0 = Math.PI + i * Math.PI / 10, a1 = a0 + Math.PI / 10, P = (r, t) => `${(160 + r * Math.cos(t)).toFixed(1)} ${(190 + r * Math.sin(t)).toFixed(1)}`; return `<path d="M${P(50, a0)} L${P(150, a0)} A150 150 0 0 1 ${P(150, a1)} L${P(50, a1)} A50 50 0 0 0 ${P(50, a0)}" fill="hsl(${175 + i * 5} ${38 + i * 3}% ${70 - i * 3}%)" stroke="#fff" stroke-width="3"/><text x="${160 + 128 * Math.cos(a)}" y="${190 + 128 * Math.sin(a)}" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">${m.h}</text><image href="${img(m.id)}" x="${160 + 88 * Math.cos(a) - 17}" y="${190 + 88 * Math.sin(a) - 14}" width="34" height="28"/>`; }).join('')}<text x="160" y="180" text-anchor="middle" font-size="15" font-weight="900" fill="#00695c">摩氏硬度表</text><text x="160" y="203" text-anchor="middle" font-size="12" font-weight="800" fill="#5d4037">數字愈大愈硬</text></svg>`;
  }
  function playScratch(g) {
    let a = 'coin', b = 'cal'; const all = ['nail', 'coin'].concat(MOHS.map(m => m.id));
    const opt = v => all.map(i => `<option value="${i}"${i === v ? ' selected' : ''}>${nOf(i)}</option>`).join('');
    g.layout(scSvg, `<h4>拿誰去刻誰？</h4><div class="lk-lab">拿著（工具）</div><select id="rkA" class="lk-b" style="width:100%">${opt(a)}</select><div class="lk-lab">被刻的</div><select id="rkB" class="lk-b" style="width:100%">${MOHS.map(m => `<option value="${m.id}"${m.id === b ? ' selected' : ''}>${m.name}</option>`).join('')}</select><div class="lk-btns"><button class="lk-b on" id="rkAuto">✋ 幫我刻</button></div>${mohsWheel()}<p class="lk-note">鑽石最硬，可以做成刀頭切玻璃；滑石最軟，常磨成粉使用。</p>`);
    const go = () => { a = g.q('#rkA').value; b = g.q('#rkB').value; g.say('按住工具，在礦物上來回刻劃！'); scratchBoard(g, a, b); };
    g.q('#rkA').addEventListener('change', go); g.q('#rkB').addEventListener('change', go); g.q('#rkAuto').addEventListener('click', () => { go(); g.st.auto(); }); go();
  }

  // E. 鉛筆工廠
  const PEN = [['4H', 30], ['2H', 42], ['HB', 55], ['2B', 68], ['4B', 78], ['6B', 88]];
  const penName = v => PEN.reduce((p, c) => Math.abs(c[1] - v) < Math.abs(p[1] - v) ? c : p)[0];
  function penSvg(v) {
    const d = (v - 25) / 65, col = `rgba(30,30,34,${(.16 + d * .8).toFixed(2)})`, w = 2.5 + d * 9;
    return `<rect width="560" height="330" fill="#fffdf6"/>${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${60 + i * 42} H560" stroke="#e3f2fd" stroke-width="2"/>`).join('')}
      <path d="M50 250 C90 60 130 60 160 200 S230 300 270 170 S340 70 400 180" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>
      <path d="M60 285 q15 -26 30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="${col}" stroke-width="${w * .8}"/>
      <g transform="translate(400 180) rotate(-48)"><path d="M0 0 L34 -13 V13Z" fill="#f0c896"/><path d="M0 0 L13 -5 V5Z" fill="rgb(${70 - d * 50},${70 - d * 50},${76 - d * 50})"/><rect x="34" y="-13" width="190" height="26" fill="#f9a825"/><rect x="34" y="-4" width="190" height="8" fill="#ffc947"/><text x="70" y="6" font-size="16" font-weight="900" fill="#4e342e">${penName(v)}</text></g>`;
  }
  function pencil(g, start, onMove) {
    g.layout(`<svg id="rkPen" viewBox="0 0 560 330">${penSvg(start)}</svg>`, `<h4>調配筆芯</h4><div class="lk-lab"><span>🟫 黏土 <b id="rkCl"></b></span><span>⚫ 石墨 <b id="rkGr"></b></span></div><input type="range" class="lk-range" id="rkR" min="25" max="90" value="${start}" aria-label="石墨比例"><div class="lb-info" id="rkPi"></div><div id="rkPx"></div>`);
    const f = () => { const v = +g.q('#rkR').value; g.q('#rkGr').textContent = v + '%'; g.q('#rkCl').textContent = (100 - v) + '%'; g.q('#rkPen').innerHTML = penSvg(v); g.q('#rkPi').innerHTML = `這支筆大約是 <b>${penName(v)}</b><br>${v > 62 ? '石墨多 → 筆芯<b>軟</b>、顏色<b>黑</b>' : v < 48 ? '黏土多 → 筆芯<b>硬</b>、顏色<b>淡</b>' : '不軟不硬，寫字剛剛好'}`; if (onMove) onMove(v); };
    g.q('#rkR').addEventListener('input', f); f();
  }

  // F. 風化時光機
  const WEA = { root: ['🌳', '樹根撐裂', '植物的根在裂縫裡長粗，把岩石撐開。'], heat: ['☀️', '日曬夜冷', '岩石熱脹冷縮反覆交替，表面一片片剝落。'], rain: ['🌧️', '雨水滲入', '水流進裂縫，慢慢把岩石溶蝕、帶走。'], wind: ['💨', '風吹襲', '風帶著沙子打在岩石上，把表面磨掉。'], ani: ['🐾', '動物挖洞', '穿山甲等動物挖洞，破壞比較鬆散的岩石。'] };
  function weaSvg(on, t) {   // t：0～1
    const n = Object.keys(on).filter(k => on[k]).length, k = Math.min(1, t * (.25 + n * .2)), R = K.rng(8), life = on.root || on.ani;
    let cr = '', bits = '', soil = 8 + k * 62;
    for (let i = 0; i < 16; i++) { let x = 190 + R() * 220, y = 130 + R() * 120, d = `M${x.toFixed(0)} ${y.toFixed(0)}`; for (let j = 0; j < 4; j++) { x += (R() - .5) * 52; y += 10 + R() * 18; d += ` L${x.toFixed(0)} ${Math.min(292, y).toFixed(0)}`; } if (i / 16 < k * 1.15) cr += `<path d="${d}" stroke="#3e2723" stroke-width="${(1.5 + k * 4.5).toFixed(1)}" fill="none" opacity=".8"/>`; }
    for (let i = 0; i < 70; i++) { const x = 60 + R() * 480, y = 300 - R() * 26 * k, r = 2 + R() * (11 - k * 6); if (i / 70 < k) bits += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(1)}" ry="${(r * .7).toFixed(1)}" fill="${['#a1887f', '#8d6e63', '#bcaaa4', '#6d4c41'][i % 4]}"/>`; }
    const sc = 1 - k * .42;
    return `<rect width="600" height="380" fill="${on.heat ? '#ffe9b8' : '#cfe8f5'}"/>${on.heat ? '<circle cx="530" cy="60" r="34" fill="#ffb300"/>' : ''}
      <rect y="300" width="600" height="80" fill="#8a8078"/><path d="M0 ${300 - soil * .25} Q300 ${296 - soil * .5} 600 ${300 - soil * .25} V${300 + soil * .5} H0Z" fill="${life ? '#5d4030' : '#a58a6d'}" opacity="${Math.min(1, k * 2)}"/>
      <g transform="translate(300 300) scale(${sc.toFixed(3)}) translate(-300 -300)"><path d="M150 300 L162 210 L200 140 L270 96 L350 104 L416 160 L446 232 L452 300Z" fill="#9e9e9e"/><path d="M150 300 L162 210 L200 140 L270 96 L262 190 L300 300Z" fill="#b5b5b5"/><path d="M350 104 L416 160 L446 232 L452 300 L380 300 L360 190Z" fill="#858585"/>${cr}
      ${on.root ? `<path d="M300 98 q-6 40 6 70 q10 40 -4 ${20 + k * 90} M306 160 q30 20 34 ${30 + k * 50} M302 150 q-34 24 -40 ${20 + k * 60}" stroke="#6d4c41" stroke-width="${4 + k * 9}" fill="none" stroke-linecap="round"/><path d="M296 100 q-4 -30 2 -52" stroke="#6d4c41" stroke-width="12" fill="none"/><circle cx="286" cy="34" r="26" fill="#43a047"/><circle cx="316" cy="28" r="28" fill="#2e7d32"/><circle cx="300" cy="8" r="22" fill="#66bb6a"/>` : ''}</g>${bits}
      ${on.ani ? `<ellipse cx="478" cy="306" rx="34" ry="16" fill="#3e2723"/><text x="450" y="312" font-size="46">🦔</text>` : ''}
      ${on.rain ? Array.from({ length: 30 }, (_, i) => `<path d="M${(i * 83 + t * 900) % 600} ${(i * 47 + t * 3000) % 290} l-5 16" stroke="#42a5f5" stroke-width="3" stroke-linecap="round"/>`).join('') : ''}${on.wind ? [70, 130, 200].map((y, i) => `<path d="M${(t * 900 + i * 190) % 700 - 130} ${y} q40 -16 80 0 t80 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>`).join('') : ''}
      ${life && k > .7 ? '<text x="70" y="294" font-size="34">🌱</text><text x="150" y="298" font-size="30">🌿</text><text x="520" y="352" font-size="26">🪱</text>' : ''}`;
  }
  function playWeather(g) {
    const on = { root: false, heat: true, rain: true, wind: false, ani: false }; let t = 0, run = false;
    g.layout('<svg id="rkW" viewBox="0 0 600 380"></svg>', '');
    const draw = () => { g.q('#rkW').innerHTML = weaSvg(on, t); const y = g.$('#rkYr'); if (y) y.textContent = t === 0 ? '現在' : `大約 ${Math.round(t * 100)} 萬年後`; };
    const side = () => {
      const e = g.side(`<h4>選幾種力量</h4>${Object.keys(WEA).map(k => `<label class="lb-chk"><input type="checkbox" data-w="${k}"${on[k] ? ' checked' : ''}><span>${WEA[k][0]} ${WEA[k][1]}</span></label>`).join('')}<div class="lk-btns"><button class="lk-b on" id="rkGo">⏩ 快轉時間</button></div><div class="lb-info">⏳ <b id="rkYr"></b></div><p class="lk-note">岩石風化的碎屑＋生物腐化分解的<b>腐植質</b>，經過很長的時間才形成<b>土壤</b>。真正的時間長短會因為岩石和氣候不同。</p>`);
      e.querySelectorAll('[data-w]').forEach(c => c.addEventListener('change', () => { on[c.dataset.w] = c.checked; g.say(c.checked ? WEA[c.dataset.w].join(' ').replace(/ (\S+)$/, '：$1') : ''); draw(); }));
      g.$('#rkGo').addEventListener('click', () => { if (run) return; if (t >= 1) t = 0; run = true; g.snd('tap'); g.loop(dt => { t = Math.min(1, t + dt / 6); draw(); if (t >= 1) { g.unloop(); run = false; const n = Object.keys(on).filter(k => on[k]).length; g.say(!n ? '沒有外力作用，岩石幾乎沒變。' : on.root || on.ani ? '🌱 岩石碎屑加上生物留下的腐植質，形成了肥沃的土壤！' : '岩石碎成沙石了。再加上植物或動物，有了腐植質才會變成肥沃的土壤喔！', 'good'); } }); });
    };
    side(); draw();
  }

  // G. 化石怎麼形成
  const FSTEP = [['生物死亡', '菊石死掉後沉到海底。'], ['被泥沙埋住', '泥沙很快把牠蓋起來，肉腐爛了，硬的殼留下來。'], ['愈埋愈深', '泥沙一層層堆積、壓緊變成沉積岩，殼的形狀被保存在岩石裡。'], ['地殼抬升', '經過很長的時間，地殼變動把岩層抬高，海底變成了陸地。'], ['露出地表', '風化和侵蝕把上面的岩石慢慢帶走，化石露出來，被人發現了！']];
  const ammo = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="26" fill="#d7a86e" stroke="#6d4c41" stroke-width="4"/><path d="M0 0 m-3 0 a3 3 0 0 1 8 0 a8 8 0 0 1 -16 0 a13 13 0 0 1 26 0 a18 18 0 0 1 -34 6" fill="none" stroke="#6d4c41" stroke-width="3.4"/></g>`;
  function fosSvg(k) {
    const lay = [['#d7b87c', 0], ['#b08f5f', 1], ['#8f7a63', 2], ['#c9a36a', 3]], n = k === 0 ? 0 : k === 1 ? 1 : 4, sea = k < 3, base = 300, top = base - n * 34;
    let s = `<rect width="600" height="380" fill="${sea ? '#bfe6f7' : '#d8effb'}"/>`;
    if (sea) s += `<rect y="70" width="600" height="310" fill="#4fa7d8" opacity=".75"/><text x="80" y="140" font-size="34">🐟</text><text x="480" y="120" font-size="30">🐠</text>`; else s += '<circle cx="530" cy="56" r="30" fill="#ffca28"/>';
    const up = k >= 3 ? 40 : 0;
    s += `<rect y="${base - up}" width="600" height="${380 - base + up}" fill="#7d6b5d"/>`;
    const cut = k === 4 ? 'M0 0 H600 V400 H0Z M170 0 L250 268 H360 L440 0Z' : 'M0 0 H600 V400 H0Z';
    s += `<clipPath id="rkCut"><path d="${cut}" clip-rule="evenodd"/></clipPath><g clip-path="url(#rkCut)">`;
    for (let i = 0; i < n; i++) s += `<rect y="${base - up - (i + 1) * 34}" width="600" height="35" fill="${lay[i][0]}" stroke="#6d4c41" stroke-opacity=".35"/>`;
    s += '</g>' + ammo(305, base - up - 16, k === 0 ? 1 : .8);
    if (k === 0) s += '<path d="M305 200 v50 m-9 -12 l9 14 l9 -14" stroke="#fff" stroke-width="5" fill="none"/>';
    if (k === 3) s += '<path d="M80 250 v-70 m-14 18 l14 -20 l14 20 M520 250 v-70 m-14 18 l14 -20 l14 20" stroke="#e53935" stroke-width="8" fill="none"/>';
    if (k === 4) s += '<text x="350" y="262" font-size="54">🧑‍🔬</text>';
    return s;
  }
  function playForm(g) {
    let k = 0;
    const draw = () => {
      g.layout(`<svg viewBox="0 0 600 380">${fosSvg(k)}</svg>`, `<h4>化石的形成</h4>${FSTEP.map((f, i) => `<button class="lk-b${i === k ? ' on' : ''}" style="width:100%;margin:3px 0;text-align:left" data-k="${i}">${i + 1}. ${f[0]}</button>`).join('')}<div class="lb-info">${FSTEP[k][1]}</div>`);
      g.qa('[data-k]').forEach(b => b.addEventListener('click', () => { k = +b.dataset.k; g.snd('tap'); draw(); }));
    }; draw(); g.say('化石保存的可能是生物的<b>遺骸</b>、<b>印模</b>，或是活動留下的<b>痕跡</b>。');
  }
  function playStory(g) {
    const S = [['1910 年', '👶', '林朝棨出生。後來他對地質和古生物很有興趣。'], ['1931 年', '🎓', '進入臺北帝國大學讀地質，是研究古生物的教室裡唯一的學生。'], ['1947 年起', '⛰️', '在臺灣大學教書，走遍臺灣全島和澎湖，探勘第四紀的地層，寫下《臺灣地形》。'], ['臺東長濱', '🪨', '在長濱找到臺灣第一個舊石器時代遺址，證明很久以前就有人住在臺灣。'], ['翡翠水庫', '💧', '擔任地質顧問，幫忙確認水庫的地質安全，守護大臺北的用水。'], ['1985 年', '🌟', '過世。大家尊稱他是「臺灣第四紀之父」。']];
    g.body.innerHTML = `<div class="lk-ask" style="text-align:left"><h3 style="margin:4px 0;color:#0b6e61">👨‍🔬 臺灣第四紀之父——林朝棨</h3><p class="lk-note">第四紀：從大約 260 萬年前一直到現在，是地質年代裡最新的一個紀。</p>${S.map(s => `<div style="display:flex;gap:12px;align-items:flex-start;border-left:5px solid #0f9d8a;padding:6px 12px;margin:8px 0"><span style="font-size:2rem">${s[1]}</span><span><b style="color:#d84315">${s[0]}</b><br>${s[2]}</span></div>`).join('')}</div>`;
    g.say('科學家的祕訣：帶著問題，親自走到現場仔細觀察。');
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  // 1. 岩石觀察員
  const CLUE = { mar: '白色的岩石，表面有不規則的紋路。', sand: '摸起來粗粗的，有一粒一粒沙子的感覺。', and: '整體是灰黑色，可以看到許多大小不同的斑點。', shale: '灰黑色，一層一層薄薄的，好像書頁。', gra: '粉紅、白、黑的顆粒混在一起，看得很清楚。', gne: '黑白相間的條紋，彎彎曲曲的。', bas: '深灰黑色，表面有一些小小的氣孔。', lime: '灰白色，顆粒很細，沒有明顯花紋。' };
  function lookQs() {
    return shuffle(Object.keys(CLUE)).slice(0, 6).map(id => {
      const bad = shuffle(ROCKS.filter(r => r.id !== id && !(id === 'shale' && r.id === 'slate'))).slice(0, 3).map(r => r.id);
      return { q: `🔎 觀察紀錄：「${CLUE[id]}」<br>是哪一塊岩石？`, ch: [id].concat(bad).map(i => `<span style="display:flex;align-items:center;justify-content:center;gap:4px"><img src="${img(i)}" width="104" style="margin:0" alt="岩石圖"><img src="${zoomUrl(i)}" width="66" style="margin:0" alt="放大圖"></span>`), why: `這是<b>${RK[id].name}</b>：${RK[id].see}；${RK[id].touch}。` };
    });
  }
  function tLook(g) { g.asks(lookQs(), () => g.finish(starsBy(g.misses, 1, 4)), { el: g.body, pics: true }); g.say('圓圈裡是放大鏡看到的樣子。'); }
  // 2. 三大岩類
  function tType(g) { g.sorter(g.body, ROCKS.map(r => ({ id: r.id, name: r.name, img: img(r.id), bin: r.t, why: `<b>${r.name}</b>是${TYPE[r.t].name}：${r.how}。`, hint: `想想看「${r.name}」怎麼來的：${r.how.replace(/變成$/, '形成')}。` })), Object.keys(TYPE).map(k => ({ id: k, name: TYPE[k].name, sub: TYPE[k].sub, color: TYPE[k].color })), () => g.finish(starsBy(g.misses, 1, 4))); }
  // 4. 礦物大偵探
  function tDetect(g) {
    const pool = MINS.filter(m => m.task).map(m => m.id), list = shuffle(pool).slice(0, 5); let i = 0;
    const T = { see: '👀 看', touch: '✋ 摸', smell: '👃 聞', nail: '💅 用指甲刻', coin: '🟤 用硬幣刻' };
    const res = (m, k) => k === 'nail' ? (m.h < 2.5 ? '指甲刻得出痕跡 → 硬度比 2.5 小' : '指甲刻不動') : k === 'coin' ? (m.h < COIN ? '硬幣刻得出痕跡' : '硬幣刻不動，好硬！') : m[k].replace(/（.*?）/g, '');
    const round = () => {
      const m = MN[list[i]], used = {}, opts = shuffle([m.id].concat(shuffle(pool.filter(x => x !== m.id)).slice(0, 3)));
      const draw = () => {
        g.body.innerHTML = `<div class="lk-prog">神祕礦物 ${i + 1}／${list.length}</div><div class="lk-ask"><div style="font-size:3.4rem">📦❓</div>箱子裡有一種礦物，用下面的方法檢查它：<div class="lk-btns" style="justify-content:center">${Object.keys(T).map(k => `<button class="lk-b${used[k] ? ' on' : ''}" style="flex:0 1 auto" data-t="${k}">${T[k]}</button>`).join('')}</div><div style="text-align:left;max-width:560px;margin:0 auto;min-height:3.2em">${Object.keys(used).map(k => `<div>${T[k]}：${res(m, k)}</div>`).join('') || '<span class="lk-note">還沒檢查。至少檢查 2 種再猜！</span>'}</div>
          <div class="lk-ch pic">${opts.map(o => `<button class="lk-c" data-o="${o}">${pic(o, 110)}${MN[o].name}</button>`).join('')}</div></div>`;
        g.qa('[data-t]').forEach(b => b.addEventListener('click', () => { used[b.dataset.t] = 1; g.snd('tap'); draw(); }));
        g.qa('[data-o]').forEach(b => b.addEventListener('click', () => {
          if (g.st.w) return;
          if (Object.keys(used).length < 2) { g.say('偵探要有證據！先檢查至少 2 種特徵。', 'warn'); return; }
          if (b.dataset.o !== m.id) { b.disabled = true; b.classList.add('wrong'); g.miss(`不是${MN[b.dataset.o].name}喔，再多檢查一種特徵看看！`); return; }
          g.st.w = 1; b.classList.add('right'); g.good(`是<b>${m.name}</b>！${m.use}。`);
          g.next(i === list.length - 1 ? '完成 ▶' : '下一個礦物 ▶', () => { g.st.w = 0; i++; if (i >= list.length) g.finish(starsBy(g.misses, 0, 3)); else round(); });
        }));
      }; draw();
    }; round();
  }
  // 5. 誰比較硬
  function tHard(g) {
    const PAIR = [['talc', 'cal'], ['cal', 'qua'], ['coin', 'cal'], ['coin', 'qua']]; let i = 0; const log = [];
    const order = () => {
      const right = ['talc', 'cal', 'coin', 'qua'], pickd = [];
      const draw = () => {
        g.body.innerHTML = `<div class="lk-ask">根據剛才的刻劃結果，從<b>最軟</b>的開始，照順序點到<b>最硬</b>：<div style="text-align:left;max-width:460px;margin:6px auto" class="lk-note">${log.map(l => '📝 ' + l).join('<br>')}</div><div class="lk-ch pic">${g.st.ord.map(o => `<button class="lk-c${pickd.indexOf(o) >= 0 ? ' right' : ''}" data-o="${o}">${TOOLS[o] ? `<svg viewBox="-40 -40 80 80" width="92" style="display:block;margin:0 auto">${TOOLS[o].svg}</svg>` : pic(o, 110)}${pickd.indexOf(o) >= 0 ? (pickd.indexOf(o) + 1) + '. ' : ''}${nOf(o)}</button>`).join('')}</div></div>`;
        g.qa('[data-o]').forEach(b => b.addEventListener('click', () => { const o = b.dataset.o; if (pickd.indexOf(o) >= 0) return; if (right[pickd.length] !== o) { g.miss('看看紀錄：被刻出痕跡的比較軟。'); return; } pickd.push(o); g.good(); draw(); if (pickd.length === 4) { g.say('✅ 滑石 ＜ 方解石 ＜ 壹圓硬幣 ＜ 石英！', 'good'); g.next('再來看摩氏硬度表 ▶', mohs); } }));
      }; g.st.ord = shuffle(right); draw();
    };
    const mohs = () => {
      g.body.innerHTML = `<div style="max-width:460px;margin:0 auto">${mohsWheel()}</div><div id="rkMq"></div>`;
      g.asks([
        { q: '有一種礦物，<b>方解石（3）刻不動它</b>，但<b>磷灰石（5）刻得動它</b>。它可能是哪一種？', ch: ['螢石（4）', '石膏（2）', '石英（7）'], why: '它比 3 硬、比 5 軟，所以是硬度 4 的<b>螢石</b>。' },
        { q: '玻璃的硬度大約 5.5。想切割玻璃，用哪一種做刀頭最好？', ch: ['鑽石（10）', '方解石（3）', '滑石（1）'], why: '<b>鑽石</b>是自然界最硬的礦物，可以切割玻璃。' },
        { q: '石英和滑石互相刻劃，誰會被刻出痕跡？', ch: ['滑石', '石英', '兩個都不會'], why: '受損的礦物硬度比較小。<b>滑石（1）</b>比石英（7）軟很多。' }
      ], () => g.finish(starsBy(g.misses, 1, 3)), { el: g.q('#rkMq') });
    };
    const round = () => {
      const [a, b] = PAIR[i];
      g.layout(scSvg, `<div class="lb-info">第 ${i + 1}／4 次刻劃<br>拿 <b>${nOf(a)}</b> 刻 <b>${nOf(b)}</b></div><div class="lk-btns"><button class="lk-b on" id="rkAuto">✋ 幫我刻</button></div><div class="lb-info lk-note">硬度：礦物抵抗磨損的能力。互相刻劃時，<b>受損的那個硬度比較小</b>。</div><div class="lk-note">${log.map(l => '📝 ' + l).join('<br>')}</div>`);
      g.say('按住工具，在礦物上來回刻劃！');
      scratchBoard(g, a, b, win => { log.push(win ? `${nOf(b)}被${nOf(a)}刻出痕跡` : `${nOf(a)}刻不動${nOf(b)}，自己反而磨損`);
        g.box.innerHTML = '<div id="rkHq"></div>';
        g.ask({ q: `所以，誰比較<b>硬</b>？`, ch: win ? [nOf(a), nOf(b), '一樣硬'] : [nOf(b), nOf(a), '一樣硬'], why: `${win ? nOf(b) : nOf(a)}受損了，所以 <b>${win ? nOf(a) : nOf(b)}</b> 比較硬。` }, () => { i++; if (i < PAIR.length) round(); else order(); }, { el: g.$('#rkHq') });
      });
      g.q('#rkAuto').addEventListener('click', () => g.st.auto());
    }; round();
  }
  // 6. 用途
  const USE1 = [['mar', '🏺', '容易雕刻、紋理漂亮，做成藝品和家具'], ['and', '🐉', '質地堅硬，做成廟宇的龍柱和石獅子'], ['lime', '🏗️', '製造水泥的主要原料'], ['gra', '🏢', '質地堅硬，做外牆和室外地板']];
  const USE2 = [['gyp', '🧱', '石膏板的主要原料，是一種建材'], ['qua', '📿', '透明又結晶良好的叫水晶，做成飾品'], ['gph', '✏️', '和黏土混合，做成鉛筆的筆芯'], ['sul', '🎆', '容易燃燒，是煙火的原料之一']];
  const mkP = l => l.map(u => ({ id: u[0], a: pic(u[0], 96) + (RK[u[0]] || MN[u[0]]).name, b: `<span style="font-size:2.2rem">${u[1]}</span><br>${u[2]}`, why: `${(RK[u[0]] || MN[u[0]]).name}：${u[2]}。` }));
  function tUse(g) {
    const pens = [['畫素描，要又<b>黑</b>又<b>軟</b>的筆', v => v >= 83, '石墨要多一點！'], ['畫設計圖，要<b>硬</b>一點、線條<b>淡</b>一點的筆', v => v <= 45, '黏土要多一點！'], ['平常寫作業的 <b>HB</b> 鉛筆', v => penName(v) === 'HB', '石墨和黏土差不多各一半。']]; let i = 0;
    const pen = () => {
      pencil(g, i === 0 ? 50 : 70); g.$('#rkPx').innerHTML = `<div class="lb-info">🧾 訂單 ${i + 1}／3：${pens[i][0]}</div><div class="lk-btns"><button class="lk-b on" id="rkOk">✅ 做好了</button></div>`;
      g.$('#rkOk').addEventListener('click', () => { if (g.st.w) return; const v = +g.$('#rkR').value; if (!pens[i][1](v)) { g.miss('客人說不對。' + pens[i][2]); return; } g.st.w = 1; g.good('就是這支！石墨比例愈高，筆芯愈軟、顏色愈黑。'); g.next(i === 2 ? '完成 ▶' : '下一張訂單 ▶', () => { g.st.w = 0; i++; if (i < 3) pen(); else g.finish(starsBy(g.misses, 1, 4)); }); });
    };
    g.say('先點岩石，再點它的用途。');
    g.pairs(g.body, mkP(USE1), () => g.next('換礦物配對 ▶', () => g.pairs(g.body, mkP(USE2), () => g.next('到鉛筆工廠 ▶', pen))));
  }
  // 7. 從岩石到土壤
  function tSoil(g) {
    const v = (o, t) => () => `<svg viewBox="0 0 600 380" width="340" style="border-radius:14px;max-width:100%">${weaSvg(Object.assign({}, o), t)}</svg>`;
    const Q = [
      { pic: v({ root: 1 }, .8), q: '這塊岩石為什麼裂開了？', ch: ['樹根在裂縫裡長大，把岩石撐裂', '被螞蟻咬裂的', '樹葉太重把它壓裂了'], why: '植物根系生長，使裂縫擴大，岩石破壞分裂。' },
      { pic: v({ heat: 1 }, .9), q: '白天被太陽曬得很熱，晚上又變冷。岩石外層為什麼會剝落？', ch: ['表面和內部受熱不均，反覆熱脹冷縮', '晚上的露水把岩石黏起來', '太陽光把岩石的顏色曬掉了'], why: '反覆的<b>熱脹冷縮</b>，讓岩石外層崩解、剝落。' },
      { pic: v({ ani: 1 }, .7), q: '穿山甲挖洞，跟岩石風化有什麼關係？', ch: ['會破壞比較鬆散的岩石，讓岩石露出來、加速風化', '會把泥土壓得更緊，岩石就不會風化', '只有植物才會影響岩石，動物不會'], why: '生物的活動也會<b>加速風化</b>。' },
      { q: '岩石受到水、空氣、生物或溫度作用，慢慢變得破碎、疏鬆，叫做什麼？', ch: ['風化', '沉積', '熔化'], why: '這個過程叫做<b>風化</b>。' }
    ];
    const soil = () => { g.sorter(g.body, [{ id: 'a', name: '🪨 岩石風化後的碎屑', bin: 'y' }, { id: 'b', name: '🍂 落葉腐爛後的腐植質', bin: 'y' }, { id: 'c', name: '🪱 生物遺體分解的物質', bin: 'y' }, { id: 'd', name: '🥤 塑膠杯', bin: 'n' }, { id: 'e', name: '🔋 廢電池', bin: 'n' }, { id: 'f', name: '🧪 倒掉的油漆', bin: 'n' }].map(x => Object.assign(x, { why: x.bin === 'y' ? '這是形成土壤的材料。' : '這會汙染土壤，不能丟進土裡！', hint: '土壤是「岩石碎屑」加上「生物腐化分解的腐植質」，經過很長的時間形成的。' })), [{ id: 'y', name: '🌱 會形成土壤', color: '#558b2f' }, { id: 'n', name: '🚫 會汙染土壤', color: '#c62828' }], () => g.finish(starsBy(g.misses, 1, 3))); };
    g.asks(Q, () => soil(), { el: g.body });
  }
  // 8. 保護土壤：六塊坡地，選種樹、草皮、石頭護坡
  const PLOT = [1, 3, 2, 4, 2, 1], COVER = { none: ['🟫', '不處理', 0, 1], grass: ['🌿', '種草', 1, .62], tree: ['🌳', '種樹', 2, .3], wall: ['🧱', '石頭護坡', 3, .1] }, BUD = 9, LIM = 45;   // [圖, 名稱, 花費, 流失倍率]；坡度愈陡流失愈多
  const loss = a => Math.round(a.reduce((s, c, i) => s + PLOT[i] * COVER[c][3], 0) / PLOT.reduce((s, v) => s + v, 0) * 100), cost = a => a.reduce((s, c) => s + COVER[c][2], 0);
  function slopeSvg(a, rain, L) {
    let x = 20, y = 90, s = `<rect width="640" height="400" fill="${rain ? '#b0bec5' : '#cfeaf8'}"/>`, pts = [[x, y]]; const w = 95;
    PLOT.forEach(p => { x += w; y += p * 19; pts.push([x, y]); });
    s += `<path d="M0 400 L0 90 L${pts.map(p => p.join(' ')).join(' L')} L640 ${y} L640 400Z" fill="#8d6e63"/><path d="M590 ${y} H640 V${y + 22} H590Z" fill="${L > 60 && rain ? '#8d6e63' : L > LIM && rain ? '#a58d6f' : '#4fa7d8'}"/><text x="592" y="${y - 6}" font-size="26">🏞️</text>`;
    PLOT.forEach((p, i) => { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, c = a[i]; s += `<g data-hit="1" data-p="${i}"><path d="M${x0} ${y0} L${x1} ${y1} L${x1} ${y1 + 70} L${x0} ${y0 + 70}Z" fill="${c === 'none' ? '#a1745a' : '#7a5a44'}" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/><path d="M${x0} ${y0} L${x1} ${y1}" stroke="${c === 'none' ? '#d7a77f' : c === 'wall' ? '#78909c' : '#558b2f'}" stroke-width="12"/><text x="${mx}" y="${my - 2}" text-anchor="middle" font-size="${c === 'tree' ? 46 : 32}">${c === 'none' ? '' : c === 'grass' ? '🌿🌿' : c === 'wall' ? '🧱🧱' : '🌳'}</text><text x="${mx}" y="${my + 46}" text-anchor="middle" font-size="15" font-weight="900" fill="#fff">${['', '緩坡', '斜坡', '陡坡', '很陡'][p]}</text></g>`; });
    if (rain) { for (let i = 0; i < 46; i++) s += `<path d="M${(i * 71) % 640} ${(i * 43 + rain * 420) % 330} l-6 18" stroke="#1e88e5" stroke-width="3" opacity=".8"/>`; for (let i = 0; i < L / 3; i++) { const u = ((i * .137 + rain * .6) % 1) * 6, k = Math.floor(u), f = u - k; s += `<circle cx="${pts[k][0] + w * f}" cy="${pts[k][1] + PLOT[k] * 19 * f - 6 - i % 4}" r="${4 + i % 4}" fill="#6d4c41"/>`; } }
    return s;
  }
  function tSlope(g) {
    const a = PLOT.map(() => 'none'); let c = 'tree', busy = false;
    g.layout('<svg id="rkS" viewBox="0 0 640 400"></svg>', '');
    const draw = (r, L) => { g.q('#rkS').innerHTML = slopeSvg(a, r, L); };
    const side = () => { g.side(`<h4>1. 選一種方法</h4><div class="lk-btns">${Object.keys(COVER).map(k => btn('c', k, `${COVER[k][0]} ${COVER[k][1]}<br><small>💰${COVER[k][2]}</small>`, k === c)).join('')}</div><h4>2. 點圖上的坡地</h4><div class="lb-info">💰 經費：已用 <b>${cost(a)}</b>／${BUD}</div><div class="lk-btns"><button class="lk-b on" id="rkRain">🌧️ 下大雨測試</button></div><p class="lk-note">目標：大雨後土壤流失在 <b>${LIM}%</b> 以下。</p>`); g.qa('[data-c]').forEach(b => b.addEventListener('click', () => { c = b.dataset.c; g.snd('tap'); side(); })); g.$('#rkRain').addEventListener('click', rain); };
    const set = i => { if (busy || g.done) return; const o = a[i]; a[i] = c; if (cost(a) > BUD) { a[i] = o; g.say('經費不夠了！換便宜一點的，或先把別塊改成「不處理」。', 'warn'); return; } g.snd('place'); draw(); side(); };
    const rain = () => {
      if (busy) return; busy = true; const L = loss(a); let t = 0; g.snd('roll'); g.say('🌧️ 大雨來了……');
      g.loop(dt => { t += dt; draw(t * .8 + .01, L); if (t > 2.6) { g.unloop(); draw(); busy = false; if (L > LIM) g.miss(`流失了 ${L}% 的土壤，河水都變混濁了。${a[3] === 'none' || a[1] === 'none' ? '哪裡最陡？陡的地方最容易被沖走！' : '再調整看看，把經費用在最需要的地方。'}`); else { g.good(`只流失 ${L}%！植物的根和石頭護坡把土壤留住了。`); g.next('再想一想 ▶', () => g.asks(SQ, () => g.finish(starsBy(g.misses, 1, 4)), { el: g.body })); } } });
    };
    g.on(g.q('#rkS'), 'click', '[data-p]', t => set(+t.dataset.p)); side(); draw(); g.say('先按「下大雨測試」，看看什麼都不做會怎樣。');
  }
  const SQ = [
    { q: '原本有植物覆蓋的土地，因為乾旱和人類開發，變成寸草不生，叫做什麼？', ch: ['土地沙漠化', '土壤液化', '土地重劃'], why: '這叫<b>土地沙漠化</b>，土壤的生產力會愈來愈差。' },
    { q: '肥料用得愈多愈好嗎？', ch: ['不好，施肥不當會破壞土壤的酸鹼性', '很好，愈多土壤就愈肥沃', '沒有差別，土壤不會受影響'], why: '<b>不當施肥</b>會破壞土壤的酸鹼性，土地反而不能耕種。' },
    { q: '要開發山坡地，可能影響環境和生態。依照法律應該先做什麼？', ch: ['環境影響評估', '先把房子蓋好再檢查', '先把山坡的樹砍掉整平'], why: '要依《環境影響評估法》先<b>評估</b>，減少對土地的破壞。' }
  ];
  // 9. 化石挖掘
  const FOS = [
    { id: 'amber', name: '琥珀裡的蚊子', t: 'body', why: '蚊子的身體完整保存在琥珀裡，是<b>遺骸</b>。' },
    { id: 'urchin', name: '海膽化石', t: 'body', why: '海膽的殼保存下來，是<b>遺骸</b>。' },
    { id: 'tusk', name: '猛獁象的象牙', t: 'body', why: '象牙是身體的一部分，是<b>遺骸</b>。' },
    { id: 'shell', name: '貝殼的印子', t: 'mold', why: '貝殼不見了，只留下外形的凹印，是<b>印模</b>。' },
    { id: 'leaf', name: '樹葉的印子', t: 'mold', why: '葉子不見了，留下葉脈和外形，是<b>印模</b>。' },
    { id: 'foot', name: '恐龍腳印', t: 'trace', why: '是恐龍走路活動留下的，叫<b>痕跡</b>。' },
    { id: 'burrow', name: '蟲爬過的洞和路', t: 'trace', why: '是生物活動留下的，叫<b>痕跡</b>。' }
  ];
  const FT = { body: ['遺骸', '身體的構造沒有被破壞，保存下來'], mold: ['印模', '身體不見了，只留下形狀和構造的印子'], trace: ['痕跡', '生物活動留下來的，像腳印、爬痕'] };
  function drawFos(x, id, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineCap = 'round'; x.lineJoin = 'round';
    const E = (a, b, r, q, c) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 7); x.fillStyle = c; x.fill(); };
    const line = (d, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(new Path2D(d)); };
    if (id === 'amber') { x.fillStyle = '#e69a1c'; x.fill(new Path2D('M-62 -20 L-30 -58 L32 -54 L66 -8 L44 50 L-28 56Z')); x.fillStyle = 'rgba(255,236,150,.55)'; x.fill(new Path2D('M-46 -20 L-24 -44 L16 -42 L-10 6Z')); E(0, 2, 6, 15, '#3e2723'); E(0, -16, 6, 6, '#3e2723'); line('M-4 -4 L-26 -14 M-4 2 L-28 6 M-4 8 L-22 26 M4 -4 L26 -14 M4 2 L28 6 M4 8 L22 26 M0 -22 L0 -34', '#3e2723', 2.4); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill(new Path2D('M2 -4 Q30 4 18 28 Q6 20 2 -4 M-2 -4 Q-30 4 -18 28 Q-6 20 -2 -4')); }
    if (id === 'urchin') { E(0, 0, 58, 50, '#d9b27c'); E(-10, -10, 40, 32, '#e8c896'); for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * 1.2566); E(0, -24, 7, 19, '#a9793f'); E(0, -24, 3, 14, '#e8c896'); x.restore(); } for (let i = 0; i < 26; i++) E(50 * Math.cos(i * .2417), 43 * Math.sin(i * .2417), 2.2, 2.2, '#8a6236'); }
    if (id === 'tusk') { line('M-58 40 Q-40 -50 40 -46', '#8d6e4a', 30); line('M-58 40 Q-40 -50 40 -46', '#efe0c2', 23); line('M-44 24 Q-28 -34 30 -40', '#cdb68c', 3); }
    if (id === 'shell') { x.fillStyle = '#7d6a52'; x.fill(new Path2D('M0 48 Q-66 24 -54 -18 Q-40 -56 0 -56 Q40 -56 54 -18 Q66 24 0 48Z')); for (let i = -4; i <= 4; i++) line(`M0 44 Q${i * 11} 6 ${i * 12.5} ${-50 + Math.abs(i) * 6}`, '#a8926f', 3.5); line('M-54 -18 Q-40 -56 0 -56 Q40 -56 54 -18', '#54452f', 4); }
    if (id === 'leaf') { x.fillStyle = '#7b6a4d'; x.fill(new Path2D('M-60 40 Q-50 -40 56 -52 Q50 40 -60 40Z')); line('M-66 46 L54 -50', '#4e402a', 4); for (let i = 0; i < 5; i++) { const a = -40 + i * 19, b = 25 - i * 15; line(`M${a} ${b} L${a + 2} ${b - 24 + i * 2} M${a} ${b} L${a + 26 - i * 2} ${b + 4}`, '#5c4c33', 2.6); } }
    if (id === 'foot') { const ft = (a, b, r) => { x.save(); x.translate(a, b); x.rotate(r); E(0, 14, 13, 16, '#6b553c'); [[-15, -8, -.45], [0, -16, 0], [15, -8, .45]].forEach(t => { x.save(); x.translate(t[0], t[1]); x.rotate(t[2]); E(0, 0, 6, 17, '#6b553c'); x.restore(); }); x.restore(); }; ft(-32, 28, .3); ft(26, -22, .35); }
    if (id === 'burrow') { line('M-60 34 Q-30 -30 -8 14 T40 4 T60 -40', '#5e4a33', 15); line('M-60 34 Q-30 -30 -8 14 T40 4 T60 -40', '#8a7251', 7); E(-60, 34, 11, 9, '#3c2e1e'); }
    x.restore();
  }
  function tDig(g) {
    const list = shuffle([shuffle(FOS.filter(f => f.t === 'body'))[0], shuffle(FOS.filter(f => f.t === 'mold'))[0], shuffle(FOS.filter(f => f.t === 'trace'))[0], null].map((f, i, a) => f || shuffle(FOS.filter(x => a.indexOf(x) < 0))[0])); let i = 0;
    const W = 600, H = 380;
    const round = () => {
      const f = list[i], cx = rint(190, 410), cy = rint(140, 240), S = 1.5, dirt = canvas(W, H), dx = dirt.getContext('2d'); let tool = 'big', clean = 0, hurt = 0, found = false, last = null;
      g.layout(`<canvas class="lk-cv" id="rkD" width="${W}" height="${H}"></canvas>`, '');
      const cv = g.q('#rkD'), x = cv.getContext('2d'), R = K.rng(i * 77 + 5), rock = canvas(W, H), rx = rock.getContext('2d');
      rx.fillStyle = '#b9a07a'; rx.fillRect(0, 0, W, H); for (let k = 0; k < 9; k++) { rx.fillStyle = `rgba(110,85,50,${.05 + R() * .1})`; rx.fillRect(0, k * 44 + R() * 14, W, 16); } drawFos(rx, f.id, cx, cy, S);
      dx.fillStyle = '#7a5638'; dx.fillRect(0, 0, W, H); for (let k = 0; k < 900; k++) { dx.fillStyle = ['#6b4a2e', '#8c6746', '#5b3d25', '#a07a55'][k % 4]; dx.beginPath(); dx.arc(R() * W, R() * H, 1 + R() * 5, 0, 7); dx.fill(); }
      const pts = []; for (let a = -5; a <= 5; a++) for (let b = -4; b <= 4; b++) pts.push([cx + a * 15, cy + b * 17, 0]);
      const draw = q => { x.drawImage(rock, 0, 0); x.drawImage(dirt, 0, 0); if (q) { x.font = '44px sans-serif'; x.fillText(tool === 'big' ? '⛏️' : '🖌️', q.x - 6, q.y + 6); } };
      const side = () => { g.side(`<div class="lk-prog">挖掘點 ${i + 1}／${list.length}</div><h4>選工具</h4><div class="lk-btns">${btn('t', 'big', '⛏️ 鏟子（快）', tool === 'big')}${btn('t', 'small', '🖌️ 刷子（輕）', tool === 'small')}</div><div class="lb-info">清乾淨 <b id="rkPc">${Math.round(clean * 100)}</b>%<br>化石受損 <b id="rkHu">${hurt}</b></div><p class="lk-note">先用鏟子找出化石在哪裡，看到化石就<b>換刷子</b>慢慢清，不然會弄壞它！</p>`); g.qa('[data-t]').forEach(b => b.addEventListener('click', () => { tool = b.dataset.t; g.snd('tap'); side(); })); };
      const dig = q => {
        const r = tool === 'big' ? 34 : 24; dx.globalCompositeOperation = 'destination-out'; dx.beginPath(); dx.arc(q.x, q.y, r, 0, 7); if (last) { dx.lineWidth = r * 2; dx.lineCap = 'round'; dx.moveTo(last.x, last.y); dx.lineTo(q.x, q.y); dx.stroke(); } dx.fill(); dx.globalCompositeOperation = 'source-over';
        const seg = last ? Math.max(1, Math.ceil(Math.hypot(q.x - last.x, q.y - last.y) / 12)) : 1;
        for (let s = 1; s <= seg; s++) { const a = last ? last.x + (q.x - last.x) * s / seg : q.x, b = last ? last.y + (q.y - last.y) * s / seg : q.y; pts.forEach(p => { if (Math.hypot(p[0] - a, p[1] - b) < r) p[2] = 1; }); }
        const c = pts.filter(p => p[2]).length / pts.length;
        if (tool === 'big' && found && Math.hypot(q.x - cx, q.y - cy) < 80) { const n = Date.now(); if (n - (g.st.h || 0) > 700) { g.st.h = n; hurt++; g.miss('小心！鏟子敲到化石了，換 🖌️ 刷子。'); const e = g.$('#rkHu'); if (e) e.textContent = hurt; } }
        if (!found && c > .12) { found = true; g.st.h = Date.now() + 500; g.snd('hit'); g.say('👀 看到化石了！換 🖌️ 刷子慢慢清。', 'good'); }
        clean = c; const e = g.$('#rkPc'); if (e) e.textContent = Math.round(c * 100); last = q;
      };
      let over = false;
      g.track(cv, (q, st) => { if (over) return; if (st === 'down' || st === 'move') dig(q); if (st === 'up') last = null; draw(q); if (clean > .9) { over = true; dx.clearRect(0, 0, W, H); draw(); ask(); } });
      const ask = () => { g.ask({ q: `挖到<b>${f.name}</b>了！這是哪一種化石？`, ch: [f.t].concat(Object.keys(FT).filter(k => k !== f.t)).map(k => `<b>${FT[k][0]}</b><br><small>${FT[k][1]}</small>`), why: f.why }, () => { i++; if (i < list.length) round(); else g.finish(starsBy(g.misses, 1, 4)); }, { last: i === list.length - 1 ? '完成 ▶' : '下一個挖掘點 ▶' }); };
      side(); draw(); g.say('按住滑鼠或手指，在泥土上來回挖！');
      g.st.dig = (a, b) => { dig({ x: a, y: b }); if (clean > .9 && !over) { over = true; ask(); } };   // 自動測試用
      g.st.pos = () => ({ cx, cy }); g.st.tool = t => { tool = t; };
    }; round();
  }
  // 10. 綜合
  const QZ = [
    { k: 1, q: '岩石可以分成哪三大類？', ch: ['沉積岩、火成岩、變質岩', '大理岩、花岡岩、砂岩', '石英、長石、黑雲母'], why: '依照形成的方式分成<b>沉積岩、火成岩、變質岩</b>。' },
    { k: 1, q: '具有一層一層「層理」的岩石，是哪一類？', ch: ['沉積岩', '火成岩', '礦物'], why: '碎屑和土壤一層層堆積、壓緊，所以<b>沉積岩</b>有層理。' },
    { k: 1, q: '岩漿冷卻凝固後會形成哪一類岩石？', ch: ['火成岩', '沉積岩', '土壤'], why: '岩漿在地表或地殼內部冷卻凝固，形成<b>火成岩</b>。' },
    { k: 1, q: '下面哪一種是變質岩？', ch: ['大理岩', '玄武岩', '砂岩'], why: '<b>大理岩</b>是石灰岩受到高溫、高壓變成的。' },
    { k: 1, q: '岩石被埋入地底下，長期受到什麼作用會變成變質岩？', ch: ['高溫和高壓', '風吹和日曬', '流水和海浪'], why: '長期受到<b>高溫及高壓</b>，形成變質岩。' },
    { k: 2, q: '岩石和礦物有什麼關係？', ch: ['岩石由一種或多種礦物組成', '礦物由岩石組成', '兩個完全沒有關係'], why: '岩石中不同大小、顏色的顆粒，可能是不同的<b>礦物</b>。' },
    { k: 2, q: '花岡岩主要由哪些礦物組成？', ch: ['長石、石英、黑雲母', '硫黃、石墨、滑石', '鑽石、剛玉、黃玉'], why: '花岡岩主要由<b>長石、石英、黑雲母</b>等組成。' },
    { k: 2, q: '石灰岩主要由哪一種礦物組成？', ch: ['方解石', '石英', '石墨'], why: '石灰岩主要由<b>方解石</b>組成。' },
    { k: 2, q: '哪一種礦物是黃色的，還有特別的味道？', ch: ['硫黃', '石膏', '滑石'], why: '<b>硫黃</b>是黃色的，有特別的刺鼻味道。' },
    { k: 2, q: '摸了會在手上留下黑色粉末的是哪一種？', ch: ['石墨', '石英', '方解石'], why: '<b>石墨</b>很軟，會留下黑色粉末，所以拿來做鉛筆。' },
    { k: 3, q: '兩種礦物互相刻劃，被刻出痕跡的那一個硬度怎樣？', ch: ['比較小', '比較大', '一樣大'], why: '受損的礦物<b>硬度比較小</b>。' },
    { k: 3, q: '摩氏硬度表中最硬的是哪一種？', ch: ['鑽石（金剛石）', '石英', '滑石'], why: '<b>鑽石</b>硬度 10，是自然界最硬的礦物。' },
    { k: 3, q: '用壹圓硬幣可以在哪一種礦物上刻出痕跡？', ch: ['滑石', '石英', '鑽石'], why: '<b>滑石</b>硬度只有 1，比硬幣軟。' },
    { k: 4, q: '水泥的主要原料是什麼？', ch: ['石灰岩', '花岡岩', '玄武岩'], why: '<b>石灰岩</b>是製造水泥的主要原料。' },
    { k: 4, q: '廟宇的龍柱、石獅子常用哪一種堅硬的岩石？', ch: ['安山岩', '頁岩', '石膏'], why: '<b>安山岩</b>材質堅硬，常用來做龍柱、石獅子。' },
    { k: 4, q: '鉛筆芯的石墨比例愈高，會怎麼樣？', ch: ['愈軟、顏色愈黑', '愈硬、顏色愈淡', '愈脆、愈容易斷'], why: '石墨比例愈高，筆芯<b>愈軟且愈黑</b>。' },
    { k: 5, q: '土壤是怎麼形成的？', ch: ['岩石風化的碎屑加上腐植質，經過很長的時間', '岩漿冷卻以後馬上變成的', '海水曬乾以後留下來的'], why: '岩石風化後的殘餘物質＋生物的<b>腐植質</b>，長時間作用形成土壤。' },
    { k: 5, q: '下面哪一個<b>不會</b>造成岩石風化？', ch: ['把岩石收在盒子裡', '樹根撐裂', '日曬和風吹'], why: '水、空氣、生物、溫度的作用才會讓岩石風化。' },
    { k: 5, q: '在坡地種樹、堆砌石頭護坡，主要是為了什麼？', ch: ['減少土壤被沖蝕流失', '讓土壤的顏色變漂亮', '讓岩石更快風化'], why: '樹根和護坡可以<b>固著土壤、減少流失</b>。' },
    { k: 6, q: '恐龍的腳印化石屬於哪一種？', ch: ['痕跡', '遺骸', '不是化石'], why: '腳印是生物<b>活動留下的痕跡</b>，也是化石。' },
    { k: 6, q: '我們可以從化石知道什麼？', ch: ['古代的生物、牠們的生活環境和地層的年代', '現在的氣溫和風向', '下一次地震的時間'], why: '化石可以推測<b>當時的生物、生存環境和地層年代</b>。' },
    { k: 6, q: '被尊稱為「臺灣第四紀之父」的科學家是誰？', ch: ['林朝棨', '馬偕', '八田與一'], why: '<b>林朝棨</b>走遍臺灣探勘第四紀地層。' },
    { k: 6, q: '保存在琥珀裡的蚊子，是哪一種化石？', ch: ['遺骸', '印模', '痕跡'], why: '蚊子的身體保存下來，是<b>遺骸</b>。' }
  ];

  // ════════════════════════════════════════════════════════════════════
  const TASKS = [
    { id: 'rkO', ico: '🔎', short: '岩石觀察員', desc: '看觀察紀錄，找出是哪一塊岩石', learn: '觀察岩石可以看<b>顏色、紋路、顆粒大小</b>，摸摸看<b>粗糙還是光滑</b>。', play: tLook },
    { id: 'rkT', ico: '🗂️', short: '三大岩類分一分', desc: '把 9 種岩石分成沉積岩、火成岩、變質岩', learn: '<b>沉積岩</b>是堆積壓緊、<b>火成岩</b>是岩漿冷卻、<b>變質岩</b>是受到高溫高壓。', play: tType },
    { id: 'rkY', ico: '🔄', short: '岩石變變變', desc: '選對作用，把岩石變成目標', learn: '岩石會一直變來變去：冷卻、風化、堆積、高溫高壓、熔化……這叫做<b>岩石循環</b>。', play: playCycle, xp: 10 },
    { id: 'rkM', ico: '🕵️', short: '礦物大偵探', desc: '看、摸、聞、刻，找出 5 種神祕礦物', learn: '辨認礦物可以用<b>視覺、觸覺、嗅覺</b>，還可以比較<b>硬度</b>。', play: tDetect },
    { id: 'rkH', ico: '💎', short: '誰比較硬', desc: '動手刻劃，排出硬度的順序', learn: '<b>滑石 ＜ 方解石 ＜ 壹圓硬幣 ＜ 石英</b>。硬度是礦物抵抗磨損的能力，<b>摩氏硬度</b>分 1～10 級，數字愈大愈硬。', play: tHard, xp: 10 },
    { id: 'rkU', ico: '🏠', short: '岩礦的用途', desc: '配對用途，再到鉛筆工廠接訂單', learn: '大理岩做藝品、安山岩做石雕、石灰岩做水泥、花岡岩做地板；石膏做建材、石英做飾品、石墨做筆芯、硫黃做煙火。', play: tUse },
    { id: 'rkW', ico: '🌱', short: '從岩石到土壤', desc: '找出風化的力量，挑出土壤的材料', learn: '岩石受到<b>水、空氣、生物、溫度</b>作用慢慢破碎叫<b>風化</b>；加上<b>腐植質</b>，經過很長的時間才形成<b>土壤</b>。', play: tSoil },
    { id: 'rkC', ico: '⛰️', short: '保護土壤大作戰', desc: '用有限的經費，不讓土壤被大雨沖走', learn: '<b>種樹造林</b>和<b>石頭護坡</b>可以固著土壤、減少流失。土壤形成要很久，流失卻很快，要好好保護！', play: tSlope, xp: 10 },
    { id: 'rkF', ico: '🦴', short: '化石挖掘隊', desc: '挖出 4 個化石，判斷是遺骸、印模還是痕跡', learn: '化石有<b>遺骸、印模、痕跡</b>三種。從化石可以推測古代的生物、生存環境和地層的年代。', play: tDig, xp: 10 },
    { id: 'rkS', ico: '⚡', short: '岩礦快問快答', desc: '10 題答對 8 題過關', learn: '你已經是岩石和礦物的小專家了！下次去海邊、山上，記得仔細看看腳下的石頭（觀察就好，不要帶走喔）。', play: g => g.quiz(QZ, 10, 8) }
  ];
  const FREES = [
    { id: 'table', name: '🔍 A. 岩石標本桌', desc: '拿放大鏡看 9 種岩石', play: playTable },
    { id: 'cycle', name: '🔄 B. 岩石循環', desc: '冷卻、風化、堆積、高溫高壓，看岩石變身', play: playCycle },
    { id: 'sense', name: '✨ C. 礦物觀察盒', desc: '看、摸、聞 6 種礦物', play: playSense },
    { id: 'scratch', name: '💎 D. 硬度刻劃台', desc: '互相刻劃比硬度、摩氏硬度表', play: playScratch },
    { id: 'pencil', name: '✏️ E. 鉛筆工廠', desc: '調石墨和黏土，做出 4H～6B', play: g => { pencil(g, 55); g.say('拉一拉，看看筆芯的顏色怎麼變。'); } },
    { id: 'weather', name: '⏳ F. 風化時光機', desc: '樹根、日曬、雨、風、動物，讓岩石變土壤', play: playWeather },
    { id: 'form', name: '🐚 G. 化石怎麼形成', desc: '從海底到地面的 5 個步驟', play: playForm },
    { id: 'story', name: '👨‍🔬 科學家故事', desc: '臺灣第四紀之父林朝棨', play: playStory }
  ];
  function check(e) {
    K.checkBank('岩礦題庫', QZ, e); K.checkBank('土壤題', SQ, e);
    GOALS.forEach((G, i) => { if (cycSolve(G.s, G.t) !== G.n) e.push(`岩石循環第 ${i + 1} 個最快步數應為 ${cycSolve(G.s, G.t)}`); });
    if (cyc('magma', 'wea') || cyc('bits', 'press') || cyc('lime', 'press') !== 'mar' || cyc('shale', 'press') !== 'slate' || cyc('gra', 'press') !== 'gne') e.push('岩石循環規則');
    if (MOHS.length !== 10 || MOHS.some((m, i) => m.h !== i + 1)) e.push('摩氏硬度 1～10');
    if (!(MN.talc.h < MN.cal.h && MN.cal.h < COIN && COIN < MN.qua.h)) e.push('滑石＜方解石＜硬幣＜石英');
    if (['sed', 'ign', 'met'].some(t => ROCKS.filter(r => r.t === t).length !== 3)) e.push('三大岩類各 3 種');
    // 保護土壤：在經費內有解，但不是隨便放都會過
    const ks = Object.keys(COVER); let ok = 0, all = 0;
    for (let n = 0; n < 4096; n++) { const a = PLOT.map((_, i) => ks[(n >> (i * 2)) & 3]); if (cost(a) > BUD) continue; all++; if (loss(a) <= LIM) ok++; }
    if (ok < 3 || ok > all * .2) e.push(`保護土壤解法 ${ok}／${all}`); api._t.slope = [ok, all];
    if (lookQs().length !== 6) e.push('觀察題'); if (penName(88) !== '6B' || penName(55) !== 'HB') e.push('鉛筆');
  }
  const api = K.make({
    pre: '岩礦', tasks: TASKS, frees: FREES, check,
    intro: '腳下的石頭從哪裡來？拿起放大鏡觀察<b>岩石</b>、刻刻看<b>礦物</b>硬不硬，再看看岩石怎麼變成<b>土壤</b>、化石怎麼被挖出來！',
    groups: [{ h: '🏆 任務挑戰：岩石和礦物', ids: ['rkO', 'rkT', 'rkY', 'rkM', 'rkH', 'rkU'] }, { h: '🌱 任務挑戰：土壤和化石', ids: ['rkW', 'rkC', 'rkF', 'rkS'] }]
  });
  Object.assign(api._t, { GOALS, cyc, cycSolve, ACTS, PLOT, COVER, loss, cost, img });
  window.PuppyLabRock = api;
})();
