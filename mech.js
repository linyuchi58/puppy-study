// 《汪汪小精靈 學習小伙伴》⚙️ 機關工坊（v3.86.0 起，益智挑戰；老師 12-21：類似創意力學立體組合的 3D 設計場）
// 學生把滑道、斜坡、漏斗、骨牌、蹺蹺板、鐘擺、木琴、鈴鐺…拼成一套連鎖機關，按「▶ 播放」看滾珠一路觸發下去。
//   ・系列規劃 6 個工坊＋終極大工坊；這一版先做最受歡迎的 3 個：🎱 滾珠工坊、💥 碰撞工坊、🎵 音樂表演工坊
//   ・每個工坊 6 個任務關（每關都用程式驗證過可以過關，見 _t.checkAll）；過關學會的零件可以在 🎨 自由創作裡用
//   ・鏡頭：拖空白處＝轉鏡頭、兩指捏合／滾輪＝放大縮小、兩指拖／右鍵拖＝移動、點兩下＝局部放大；🦅 俯瞰、📐 斜看、🏠 全景、🎥 跟著球
//   ・零件：點工具再點格子放；接在軌道出口旁邊會自動接好（方向、高度）；點零件可以轉向、升高降低、刪除、拖著移動
//   ・作品存在這台裝置（localStorage），可以用作品碼分享
// 3D 用 three.js、物理用 cannon.js（都是 MIT，打開才載入）；固定時間步長，同樣的作品每次結果一樣，可以自動測試。
(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════════════
  //  常數與小工具
  // ════════════════════════════════════════════════════════════════════
  const FW = 20, FD = 14;                       // 場地：x 格 -10～9、z 格 -7～6（每格 1）
  const X0 = -10, X1 = 9, Z0 = -7, Z1 = 6;
  const BR = 0.15;                              // 滾珠半徑
  const TH = 0.1, TW = 0.31, RH = 0.16;         // 軌道板厚、半寬、護欄高
  const DT = 1 / 120, MAX_T = 45;
  const MAX_PARTS = 160, MAX_SLOTS = 12;
  const LS_KEY = 'puppy_mech_v1';
  const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  const NOTE_NAME = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do˙'];
  const BAR_COL = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#9775fa', '#f783ac'];
  const GATE_COL = ['#fa5252', '#228be6', '#40c057'];
  const GATE_NAME = ['紅', '藍', '綠'];
  const r2 = n => Math.round(n * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 方向：0＝+x、1＝+z、2＝-x、3＝-z；rot 也用同一套（零件本身的 +x 轉到哪個方向）
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function rotXZ(lx, lz, d) { d = ((d % 4) + 4) % 4; for (let k = 0; k < d; k++) { const t = lx; lx = -lz; lz = t; } return [lx, lz]; }
  const yawOf = d => -d * Math.PI / 2;
  // 把「零件裡的座標」換成「場地座標」
  function l2w(p, lx, ly, lz) { const [a, b] = rotXZ(lx, lz, p.r); return [p.x + a, p.y + ly, p.z + b]; }
  function w2l(p, wx, wy, wz) { const [a, b] = rotXZ(wx - p.x, wz - p.z, 4 - p.r); return [a, wy - p.y, b]; }
  // 在段落座標（x 沿著前進方向、y 往上、z 往右）裡的一個點，先轉 pitch 再轉 yaw
  function segOff(yaw, pitch, ox, oy, oz) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = ox * cp - oy * sp, y1 = ox * sp + oy * cp;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [x1 * cy + oz * sy, y1, -x1 * sy + oz * cy];
  }

  // ════════════════════════════════════════════════════════════════════
  //  形狀（零件自己的座標；y＝0 是零件的高度）
  //  {k:'box', c:[x,y,z], h:[半長,半高,半寬], yaw, pitch, m:顏色代號}
  //  {k:'ball', c:[x,y,z], r, m}
  // ════════════════════════════════════════════════════════════════════
  function box(c, h, yaw, pitch, m) { return { k: 'box', c, h, yaw: yaw || 0, pitch: pitch || 0, m: m || 'wood' }; }
  // 從 a 到 b 的一塊板子（a、b 是板子「上表面」中線的兩端）
  function plank(a, b, half, th, m, ext) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const hl = Math.hypot(dx, dz), L = Math.hypot(hl, dy);
    const yaw = Math.atan2(-dz, dx), pitch = Math.atan2(dy, hl);
    const o = segOff(yaw, pitch, 0, -th / 2, 0);
    return box([(a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1], (a[2] + b[2]) / 2 + o[2]], [L / 2 + (ext === undefined ? 0.02 : ext), th / 2, half], yaw, pitch, m);
  }
  // 沿著中線 pts 鋪軌道：板子＋左右護欄（opt.noL／noR 不要護欄、opt.m 顏色）
  function trackAlong(pts, opt) {
    opt = opt || {};
    const out = [];
    for (let i = 0; i + 1 < pts.length; i++) out.push(plank(pts[i], pts[i + 1], TW, TH, opt.m || 'track'));
    // 每一點的左右方向（前進方向的水平垂直線）
    const side = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
      return [-dz / L, dx / L];   // 右手邊（+z 是前進 +x 的右邊）
    });
    [1, -1].forEach(sg => {
      if ((sg > 0 && opt.noR) || (sg < 0 && opt.noL)) return;
      const w = TW + 0.02;
      const q = pts.map((p, i) => [p[0] + side[i][0] * w * sg, p[1] + RH, p[2] + side[i][1] * w * sg]);
      for (let i = 0; i + 1 < q.length; i++) {
        if (opt.railSkip && opt.railSkip(i, sg)) continue;
        out.push(plank(q[i], q[i + 1], 0.025, RH + TH * 0.6, opt.rm || 'rail', 0.01));
      }
    });
    return out;
  }
  const straightPts = (y0, y1, n) => { const o = []; n = n || 1; for (let i = 0; i <= n; i++) o.push([-0.5 + i / n, y0 + (y1 - y0) * i / n, 0]); return o; };
  function curvePts(right, drop) {
    // 進：(-0.5,0,0) 往 +x；出：(0,-drop,∓0.5) 往 ∓z；圓心 (-0.5, ∓0.5)
    const s = right ? 1 : -1, o = [], N = 7;
    for (let i = 0; i <= N; i++) {
      const f = i / N, a = Math.PI / 2 * f;   // 0 → 90 度
      o.push([-0.5 + 0.5 * Math.sin(a), -drop * f, s * (0.5 - 0.5 * Math.cos(a))]);
    }
    return o;
  }

  // ════════════════════════════════════════════════════════════════════
  //  零件
  //  cells：佔的格子（零件座標）；ent：入口格；ex：出口 {c:格, d:方向, dy:下降}（接軌道用）
  //  shapes(p)：靜止的碰撞形狀；dyn：會動的東西；tick：播放時每一步做的事
  // ════════════════════════════════════════════════════════════════════
  const W_BALL = 'ball', W_HIT = 'hit', W_MUSIC = 'music';
  const WORKSHOPS = [
    { id: W_BALL, ico: '🎱', name: '滾珠工坊', sub: '球怎麼滾：斜坡、彎道、漏斗、跳台、分岔、釘板', col: '#4dabf7' },
    { id: W_HIT, ico: '💥', name: '碰撞工坊', sub: '一個推一個：骨牌、蹺蹺板、鐘擺、彈簧、閘門、牛頓擺', col: '#ff922b' },
    { id: W_MUSIC, ico: '🎵', name: '音樂表演工坊', sub: '叮叮咚咚：木琴、鈴鐺、小鼓、升旗、禮物、小藍龍', col: '#cc5de8' }
  ];
  const FUTURE = [
    { ico: '⚙️', name: '齒輪工坊', sub: '齒輪、輸送帶、電梯把球送回高處' },
    { ico: '💧', name: '水與風工坊', sub: '水車、翹翹杯、風扇、帆船' },
    { ico: '🪄', name: '魔法工坊', sub: '磁鐵、燒斷繩子、滑輪吊籃' },
    { ico: '🏆', name: '終極大工坊', sub: '所有零件混搭、超長連鎖挑戰' }
  ];

  const P = {};
  // ── 共用 ──
  P.start = {
    ico: '🔴', name: '放球台', w: W_BALL, base: true, defY: 2, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.05 },
    tip: '按 ▶ 播放時，球從這裡滾出去。點選它可以改「一次放幾顆球」。',
    opts: { n: { name: '球數', vals: [1, 2, 3], def: 1 } },
    shapes() { return trackAlong(straightPts(0, -0.05), { m: 'start' }).concat([box([-0.47, 0.15, 0], [0.03, 0.2, TW], 0, 0, 'start')]); }
  };
  P.straight = {
    ico: '➖', name: '直軌', w: W_BALL, base: true, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.05 }, tip: '幾乎平的軌道，球會慢慢往前滾。',
    shapes() { return trackAlong(straightPts(0, -0.05)); }
  };
  P.ramp = {
    ico: '📐', name: '斜坡', w: W_BALL, base: true, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.5 }, tip: '往下降半格高，球會越滾越快。',
    shapes() { return trackAlong(straightPts(0, -0.5, 2)); }
  };
  P.curveL = {
    ico: '↰', name: '左彎', w: W_BALL, base: true, cells: [[0, 0]], ex: { c: [0, 0], d: 3, dy: 0.1 }, tip: '球往左轉彎。',
    shapes() { return trackAlong(curvePts(false, 0.1)); }
  };
  P.curveR = {
    ico: '↱', name: '右彎', w: W_BALL, base: true, cells: [[0, 0]], ex: { c: [0, 0], d: 1, dy: 0.1 }, tip: '球往右轉彎。',
    shapes() { return trackAlong(curvePts(true, 0.1)); }
  };
  P.cup = {
    ico: '🏁', name: '終點杯', w: W_BALL, base: true, cells: [[0, 0]], tip: '球掉進杯子就算到達終點。',
    shapes() {
      const o = [box([0, 0.03, 0], [0.4, 0.03, 0.4], 0, 0, 'cup')], N = 12;
      for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, hi = (i === 0 || i === 1 || i === N - 1) ? 0.6 : 0.42;   // +x 那一側高一點，擋住飛太快的球
        o.push(box([Math.cos(a) * 0.4, hi / 2, -Math.sin(a) * 0.4], [0.03, hi / 2, 0.11], a, 0, 'cup'));
      }
      return o;
    },
    sensor: { c: [0, 0.2, 0], h: [0.37, 0.2, 0.37] }
  };
  P.block = {
    ico: '🟫', name: '積木', w: W_BALL, base: true, cells: [[0, 0]], tip: '一塊實心積木，可以當牆壁或墊高東西。',
    shapes() { return [box([0, -0.25, 0], [0.5, 0.25, 0.5], 0, 0, 'block')]; }
  };
  // ── 滾珠工坊 ──
  P.funnel = {
    ico: '🌀', name: '漏斗', w: W_BALL, cells: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], ent: [-1, -1],
    tip: '球沿著漏斗邊繞圈圈，最後從中間的洞掉下去（洞的正下方放杯子或軌道）。',
    shapes() {
      const o = [], N = 18, R0 = 0.2, R1 = 0.98, top = -0.14, bot = -0.62;
      // 入口小滑道：從 (-1.5,0,-1) 斜斜進到漏斗邊
      o.push(...trackAlong([[-1.5, 0, -1], [-0.9, -0.06, -0.9], [-0.45, -0.12, -0.8]], { noR: true }));
      for (let i = 0; i < N; i++) {
        const a = (i + 0.5) / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const pa = [ca * R0, bot, -sa * R0], pb = [ca * R1, top, -sa * R1];
        const half = Math.PI * R1 / N * 1.12;
        o.push(plank(pa, pb, half, 0.06, 'funnel', 0));
        // 外牆（入口那一段不要）
        const deg = (a * 180 / Math.PI) % 360;
        if (!(deg > 100 && deg < 150)) o.push(box([ca * (R1 + 0.03), top + 0.12, -sa * (R1 + 0.03)], [0.03, 0.2, half], a, 0, 'rim'));
      }
      return o;
    },
    hole: [0, -0.62, 0]
  };
  P.jump = {
    ico: '🛹', name: '跳台', w: W_BALL, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.3, air: true },
    tip: '先往下衝，再往上翹，讓球飛過缺口！前面空 1 格，落點要比較低。',
    shapes() { return trackAlong([[-0.5, 0, 0], [-0.25, -0.24, 0], [0, -0.36, 0], [0.25, -0.33, 0], [0.5, -0.2, 0]]); }
  };
  P.switch = {
    ico: '🔀', name: '分岔器', w: W_BALL, cells: [[0, 0]], ex: { c: [0, 0], d: 1, dy: 0.15, alt: 3 },
    tip: '球輪流往左、往右走：第一顆往右，第二顆往左…（左右兩邊都可以接軌道）。',
    shapes() {
      return [plank([-0.5, 0, 0], [0.1, -0.08, 0], TW + 0.15, TH, 'switch'), box([0.15, -0.12, 0], [0.35, TH / 2, 0.5], 0, 0, 'switch'),
        box([0.48, 0.05, 0], [0.03, 0.2, 0.5], 0, 0, 'rail'),
        box([-0.4, 0.05, -0.35], [0.1, 0.12, 0.02], 0, 0, 'rail'), box([-0.4, 0.05, 0.35], [0.1, 0.12, 0.02], 0, 0, 'rail')];
    }
  };
  P.pegs = {
    ico: '📍', name: '釘板', w: W_BALL, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 1.5 },
    tip: '球從上面掉進去，撞著一根根釘子彈來彈去，從下面滾出來（彈珠台！）。',
    shapes() {
      const o = [box([0, -0.75, -0.19], [0.42, 0.9, 0.02], 0, 0, 'glass'), box([0, -0.75, 0.19], [0.42, 0.9, 0.02], 0, 0, 'glass'),
        box([0.41, -0.325, 0], [0.03, 0.725, 0.2], 0, 0, 'frame'), box([-0.41, -0.85, 0], [0.03, 0.7, 0.2], 0, 0, 'frame'),
        plank([-0.44, -1.2, 0], [0.5, -1.5, 0], 0.18, TH, 'track')];
      const rows = [[0.01], [-0.3, 0.3], [-0.01]];
      rows.forEach((xs, k) => xs.forEach(x => o.push({ k: 'ball', c: [x, -0.36 - k * 0.3, 0], r: 0.045, m: 'peg' })));
      return o;
    }
  };
  // ── 碰撞工坊 ──
  P.domino = {
    ico: '🁢', name: '骨牌', w: W_HIT, cells: [[0, 0]], ex: p => ({ c: [0, 0], d: [0, 3, 1][opt(p, 'sh')], dy: 0, pass: true }),
    tip: '一格放 4 張骨牌，一張推倒下一張。點選可以改成「左轉」「右轉」的彎骨牌。',
    opts: { sh: { name: '形狀', vals: [0, 1, 2], def: 0, label: v => ['直的', '左轉', '右轉'][v] } },
    shapes() { return []; }
  };
  P.rest = {
    ico: '⚪', name: '等待球', w: W_HIT, cells: [[0, 0]], tip: '一顆靜靜等著的球，被撞到、被彈到才會動。',
    shapes() { return []; }
  };
  P.lever = {
    ico: '⚖️', name: '蹺蹺板', w: W_HIT, cells: [[-1, 0], [0, 0], [1, 0]],
    tip: '球掉在翹起來的那一頭（右邊），另一頭的東西就被彈飛到左上方！',
    shapes() { return [box([0, 0.15, 0], [0.08, 0.15, 0.18], 0, 0, 'frame'), box([-1.1, 0.04, 0], [0.12, 0.04, 0.25], 0, 0, 'frame'), box([1.1, 0.04, 0], [0.12, 0.04, 0.25], 0, 0, 'frame')]; }
  };
  P.pendulum = {
    ico: '🕰️', name: '鐘擺', w: W_HIT, cells: [[0, 0]],
    tip: '東西碰到左邊的觸發板，鐘擺就放開，往右邊盪過去撞東西。',
    shapes() {
      return [box([0, -0.02, 0], [0.48, 0.02, 0.4], 0, 0, 'frame'), box([0.12, 0.72, -0.36], [0.03, 0.72, 0.03], 0, 0, 'frame'), box([0.12, 0.72, 0.36], [0.03, 0.72, 0.03], 0, 0, 'frame'),
        box([0.12, 1.44, 0], [0.04, 0.04, 0.39], 0, 0, 'frame'), box([-0.12, 0.1, 0], [0.03, 0.08, 0.3], 0, 0, 'frame')];
    },
    sensor: { c: [-0.32, 0.18, 0], h: [0.16, 0.18, 0.3] }
  };
  P.spring = {
    ico: '🌸', name: '彈簧墊', w: W_HIT, cells: [[0, 0]], tip: '球滾上來就被往前上方彈出去，可以彈到高的地方！',
    shapes() { return [box([0, -0.03, 0], [0.45, 0.03, 0.4], 0, 0, 'spring')]; },
    sensor: { c: [0.05, 0.2, 0], h: [0.4, 0.22, 0.38] }
  };
  P.button = {
    ico: '🔘', name: '按鈕軌道', w: W_HIT, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.05 }, tip: '球壓過按鈕，同顏色的閘門就打開。',
    opts: { c: { name: '顏色', vals: [0, 1, 2], def: 0, label: v => GATE_NAME[v] } },
    shapes() { return trackAlong(straightPts(0, -0.05)); },
    sensor: { c: [0, 0.12, 0], h: [0.25, 0.14, 0.3] }
  };
  P.gate = {
    ico: '🚧', name: '閘門軌道', w: W_HIT, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.05 }, tip: '關著的閘門擋住球，要先壓同顏色的按鈕才會打開。',
    opts: { c: { name: '顏色', vals: [0, 1, 2], def: 0, label: v => GATE_NAME[v] } },
    shapes() { return trackAlong(straightPts(0, -0.05)).concat([box([0.1, 0.35, -0.36], [0.04, 0.35, 0.04], 0, 0, 'frame'), box([0.1, 0.35, 0.36], [0.04, 0.35, 0.04], 0, 0, 'frame'), box([0.1, 0.72, 0], [0.04, 0.04, 0.4], 0, 0, 'frame')]); }
  };
  P.cradle = {
    ico: '🎱', name: '牛頓擺', w: W_HIT, cells: [[0, 0]], ex: { c: [0, 0], d: 0, dy: 0.05 },
    tip: '球撞到左邊，力量穿過中間的球，右邊的球把前面的東西撞出去！',
    shapes() {
      return trackAlong(straightPts(0, -0.05)).concat([box([-0.1, 0.12, 0], [0.03, 0.12, 0.25], 0, 0, 'frame'),
        box([-0.42, 0.55, -0.36], [0.03, 0.55, 0.03], 0, 0, 'frame'), box([0.42, 0.55, -0.36], [0.03, 0.55, 0.03], 0, 0, 'frame'),
        box([-0.42, 0.55, 0.36], [0.03, 0.55, 0.03], 0, 0, 'frame'), box([0.42, 0.55, 0.36], [0.03, 0.55, 0.03], 0, 0, 'frame'),
        box([0, 1.1, -0.36], [0.45, 0.03, 0.03], 0, 0, 'frame'), box([0, 1.1, 0.36], [0.45, 0.03, 0.03], 0, 0, 'frame')]);
    }
  };
  // ── 音樂表演工坊 ──
  P.xylo = {
    ico: '🎹', name: '木琴軌道', w: W_MUSIC, cells: [[0, 0], [1, 0]], ex: { c: [1, 0], d: 0, dy: 0.4 },
    tip: '球滾過 8 根琴鍵，彈出 Do Re Mi Fa Sol La Si Do！點選可以改成「往下彈」。',
    opts: { dn: { name: '音階', vals: [0, 1], def: 0, label: v => v ? '往下 Do˙→Do' : '往上 Do→Do˙' } },
    shapes() { return trackAlong([[-0.5, 0, 0], [0.5, -0.2, 0], [1.5, -0.4, 0]], { m: 'xylo' }); }
  };
  P.bell = {
    ico: '🔔', name: '鈴鐺', w: W_MUSIC, cells: [[0, 0]], tip: '掛在軌道上方，球經過就「叮～」。點選可以換音高。',
    opts: { n: { name: '音高', vals: [0, 1, 2, 3, 4, 5, 6, 7], def: 4, label: v => NOTE_NAME[v] } },
    shapes() { return [box([0, 0.38, -0.4], [0.025, 0.38, 0.025], 0, 0, 'frame'), box([0, 0.38, 0.4], [0.025, 0.38, 0.025], 0, 0, 'frame'), box([0, 0.76, 0], [0.025, 0.025, 0.42], 0, 0, 'frame')]; },
    sensor: { c: [0, 0.2, 0], h: [0.35, 0.22, 0.32] }
  };
  P.drum = {
    ico: '🥁', name: '彈跳鼓', w: W_MUSIC, cells: [[0, 0]], tip: '咚！球掉在鼓面上會高高彈起來。',
    shapes() { return [box([0, 0.15, 0], [0.38, 0.15, 0.38], 0, 0, 'drumside')]; },
    bouncy: [box([0, 0.33, 0], [0.4, 0.03, 0.4], 0, 0, 'drumtop')],
    sensor: { c: [0, 0.45, 0], h: [0.42, 0.14, 0.42] }
  };
  P.flag = {
    ico: '🚩', name: '升旗台', w: W_MUSIC, cells: [[0, 0]], tip: '東西碰到旗台的踏板，旗子就升起來！',
    shapes() { return [box([0, 0.025, 0], [0.45, 0.025, 0.45], 0, 0, 'frame'), box([0.35, 0.8, 0.35], [0.03, 0.8, 0.03], 0, 0, 'pole')]; },
    sensor: { c: [-0.05, 0.2, -0.05], h: [0.4, 0.18, 0.4] }
  };
  P.gift = {
    ico: '🎁', name: '禮物盒', w: W_MUSIC, cells: [[0, 0]], tip: '撞到禮物盒，蓋子彈開，跳出驚喜！',
    shapes() { return [box([0, 0.22, 0], [0.24, 0.22, 0.24], 0, 0, 'gift')]; },
    sensor: { c: [0, 0.25, 0], h: [0.4, 0.4, 0.4] }
  };
  P.confetti = {
    ico: '🎉', name: '彩帶炮', w: W_MUSIC, cells: [[0, 0]], tip: '東西碰到踏板，砰！噴出滿天彩帶。',
    shapes() { return [box([0.15, 0.06, 0], [0.3, 0.06, 0.3], 0, 0, 'frame')]; },
    sensor: { c: [-0.2, 0.2, 0], h: [0.3, 0.2, 0.4] }
  };
  P.dragon = {
    ico: '🐉', name: '小藍龍舞台', w: W_MUSIC, cells: [[0, 0]], tip: '東西碰到舞台，小藍龍跳出來表演慶祝！放在機關的最後面。',
    shapes() { return [box([0, 0.08, 0], [0.48, 0.08, 0.48], 0, 0, 'stage')]; },
    sensor: { c: [0, 0.3, 0], h: [0.47, 0.22, 0.47] }
  };
  const ORDER = ['start', 'straight', 'ramp', 'curveL', 'curveR', 'cup', 'block', 'funnel', 'jump', 'switch', 'pegs',
    'domino', 'rest', 'lever', 'pendulum', 'spring', 'button', 'gate', 'cradle',
    'xylo', 'bell', 'drum', 'flag', 'gift', 'confetti', 'dragon'];
  ORDER.forEach(k => { P[k].id = k; });

  // ── 零件實例：{t, x, z, y, r, o:{選項}, lock:1(任務固定的)} ──
  function mk(t, x, z, y, r, o, lock) {
    const p = { t, x, z, y: r2(y === undefined ? (P[t].defY || 0) : y), r: r || 0 };
    const def = P[t].opts;
    if (def) { p.o = {}; Object.keys(def).forEach(k => { p.o[k] = def[k].def; }); }
    if (o) p.o = Object.assign(p.o || {}, o);
    if (lock) p.lock = 1;
    return p;
  }
  const opt = (p, k) => (p.o && p.o[k] !== undefined ? p.o[k] : (P[p.t].opts && P[p.t].opts[k] ? P[p.t].opts[k].def : 0));
  function cellsOf(p) { return P[p.t].cells.map(([i, j]) => { const [a, b] = rotXZ(i, j, p.r); return [p.x + a, p.z + b]; }); }
  function inField(p) { return cellsOf(p).every(([x, z]) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1); }
  function exDef(p) { const e = P[p.t].ex; return typeof e === 'function' ? e(p) : e; }
  // 出口接到哪一格、往哪個方向、高度多少
  function exitsOf(p) {
    const e = exDef(p); if (!e || e.air) return [];
    const list = [e.d].concat(e.alt !== undefined ? [e.alt] : []);
    const [ci, cj] = rotXZ(e.c[0], e.c[1], p.r);
    return list.map(d => { const wd = (d + p.r) % 4; return { x: p.x + ci + DIRS[wd][0], z: p.z + cj + DIRS[wd][1], d: wd, y: r2(p.y - e.dy) }; });
  }
  // 新零件 t 放在 (x,z)：如果剛好接在某個軌道出口，回傳 {x,z,y,r}
  function snapTo(parts, t, x, z, prefer) {
    const ent = P[t].ent || [0, 0];
    const cands = [];
    parts.forEach((q, k) => exitsOf(q).forEach(e => { if (e.x === x && e.z === z) cands.push({ e, k }); }));
    if (!cands.length) return null;
    cands.sort((a, b) => (b.k === prefer ? 1 : 0) - (a.k === prefer ? 1 : 0) || b.k - a.k);
    const e = cands[0].e, [a, b] = rotXZ(ent[0], ent[1], e.d);
    return { x: x - a, z: z - b, y: e.y, r: e.d };
  }
  // 這一格最上面的高度（放裝飾零件用）
  function topAt(parts, x, z, skip) {
    let best = null;
    parts.forEach(q => {
      if (q === skip) return;
      if (!cellsOf(q).some(([a, b]) => a === x && b === z)) return;
      const t = q.t, top = { block: 0, cup: null, start: -0.02, domino: null, rest: null }[t];
      const ex0 = exDef(q);
      let h = top === undefined ? (ex0 && !ex0.air && !ex0.pass ? -ex0.dy / 2 : (t === 'drum' ? 0.36 : t === 'dragon' || t === 'stage' ? 0.16 : null)) : top;
      if (h === null) return;
      if (['curveL', 'curveR', 'straight', 'ramp', 'button', 'gate', 'cradle', 'xylo', 'start'].indexOf(t) >= 0) {
        const [lx] = w2l(q, x, 0, z); const e = ex0; const len = P[t].cells.length; h = -e.dy * ((lx + 0.5) / len);
      }
      const v = q.y + h;
      if (best === null || v > best) best = v;
    });
    return best;
  }

  // ════════════════════════════════════════════════════════════════════
  //  物理模擬（cannon.js；不用畫面也能跑）
  // ════════════════════════════════════════════════════════════════════
  function yawQuat(C, yaw, pitch) {
    const q = new C.Quaternion(); q.setFromAxisAngle(new C.Vec3(0, 1, 0), yaw);
    if (pitch) { const q2 = new C.Quaternion(); q2.setFromAxisAngle(new C.Vec3(0, 0, 1), pitch); return q.mult(q2); }
    return q;
  }
  function addShapes(C, body, shapes) {
    shapes.forEach(s => {
      if (s.k === 'box') body.addShape(new C.Box(new C.Vec3(s.h[0], s.h[1], s.h[2])), new C.Vec3(s.c[0], s.c[1], s.c[2]), yawQuat(C, s.yaw, s.pitch));
      else body.addShape(new C.Sphere(s.r), new C.Vec3(s.c[0], s.c[1], s.c[2]));
    });
  }
  // 點在不在零件的感應區（零件座標的盒子）裡
  function inBox(p, pos, s, pad) {
    const [lx, ly, lz] = w2l(p, pos.x, pos.y, pos.z); pad = pad || 0;
    return Math.abs(lx - s.c[0]) <= s.h[0] + pad && Math.abs(ly - s.c[1]) <= s.h[1] + pad && Math.abs(lz - s.c[2]) <= s.h[2] + pad;
  }
  const DOM = { H: 0.5, T: 0.09, W: 0.32, M: 0.25 };
  // 骨牌的位置：直的一格 4 張；彎的沿著四分之一圓
  function dominoSpots(p) {
    const sh = opt(p, 'sh');
    if (!sh) return [0, 1, 2, 3].map(k => [-0.375 + k * DOM.M, 0, 0]);
    const sg = sh === 2 ? 1 : -1;
    return [0, 1, 2, 3].map(k => { const a = Math.PI / 2 * (k + 0.5) / 4; return [-0.5 + 0.5 * Math.sin(a), sg * (0.5 - 0.5 * Math.cos(a)), -sg * a]; });
  }
  // 骨牌擺到傾斜 phi 的樣子（以前緣底邊為轉軸）；v＝角速度（給 cannon 推球用）
  function poseDom(sim, o, v) {
    const C = sim.C, d = o.d, ph = o.phi * d;
    // 在骨牌自己的座標（x＝前方）：轉軸在 (d*T/2, 0)
    const cx = d * DOM.T / 2 - (d * DOM.T / 2) * Math.cos(ph) + (DOM.H / 2) * Math.sin(ph);
    const cy = (d * DOM.T / 2) * Math.sin(ph) + (DOM.H / 2) * Math.cos(ph);
    o.b.position.set(o.x + o.n[0] * cx, o.y + cy + 0.002, o.z + o.n[1] * cx);
    o.b.quaternion.copy(yawQuat(C, o.yaw, -ph));
    const ax = rotXZ(o.n[0], o.n[1], 1);   // 骨牌的橫向（轉軸方向）
    o.b.angularVelocity.set(-ax[0] * v * d, 0, -ax[1] * v * d);
    o.b.velocity.set(o.n[0] * Math.cos(ph) * v * DOM.H / 2 * d, -Math.sin(ph) * v * DOM.H / 2, o.n[1] * Math.cos(ph) * v * DOM.H / 2 * d);
  }
  // 往 d 方向倒下去，會碰到哪一張骨牌
  function findNext(sim, o) {
    let best = -1, bd = 9;
    const fx = o.n[0] * o.d, fz = o.n[1] * o.d;
    sim.doms.forEach((q, k) => {
      if (q === o || q.st === 2) return;
      const dx = q.x - o.x, dz = q.z - o.z, a = dx * fx + dz * fz, lat = Math.abs(-dx * fz + dz * fx);
      if (a > 0.05 && a < DOM.H * 0.92 && lat < DOM.W * 0.55 && Math.abs(q.y - o.y) < 0.12 && a < bd) { bd = a; best = k; }
    });
    return best;
  }
  function pushDom(sim, o, dirX, dirZ, om) {
    if (o.st !== 0) return;
    const dot = o.n[0] * dirX + o.n[1] * dirZ;
    o.d = dot >= 0 ? 1 : -1; o.st = 1; o.om = clamp(om, 1.2, 6); o.nx = findNext(sim, o);
  }
  function stepDoms(sim, dt) {
    const LIM = Math.PI / 2 - 0.12;
    sim.doms.forEach(o => {
      if (o.st === 0) {
        // 被球撞到
        sim.balls.map(bo => bo.alive ? [bo.b, BR] : null).concat(sim.bobs.map(b => [b, 0.17])).forEach(pr => {
          if (!pr || o.st !== 0) return;
          const b = pr[0], R = pr[1], dx = b.position.x - o.x, dz = b.position.z - o.z, y = b.position.y - o.y;
          const a = dx * o.n[0] + dz * o.n[1], lat = -dx * o.n[1] + dz * o.n[0];
          if (Math.abs(a) < DOM.T / 2 + R + 0.01 && Math.abs(lat) < DOM.W / 2 + R * 0.6 && y > -0.05 && y < DOM.H + R * 0.5) {
            const vn = b.velocity.x * o.n[0] + b.velocity.z * o.n[1];
            if (Math.abs(vn) < 0.15 && Math.abs(a) > DOM.T / 2 + R - 0.02) return;
            pushDom(sim, o, -a * o.n[0], -a * o.n[1], Math.abs(vn) * 2.2);
          }
        });
        return;
      }
      if (o.st === 2) return;
      const nx = o.nx >= 0 ? sim.doms[o.nx] : null;
      let lim = LIM;
      if (nx) {
        const dx = nx.x - o.x, dz = nx.z - o.z, dist = Math.abs(dx * o.n[0] * o.d + dz * o.n[1] * o.d) - DOM.T * 0.5;
        const touch = Math.asin(clamp(dist / DOM.H, 0, 1));
        if (o.phi >= touch - 0.001 && nx.st === 0) pushDom(sim, nx, o.n[0] * o.d, o.n[1] * o.d, o.om * 0.95 + 0.8);
        lim = Math.min(LIM, touch + (nx.st ? nx.phi : 0));
      }
      const al = 1.5 * 9.8 / DOM.H * Math.sin(Math.max(0.03, o.phi));
      let om = o.om + al * dt, ph = o.phi + om * dt;
      if (ph >= lim) { ph = lim; om = nx && nx.st === 1 ? Math.min(om, nx.om) : 0; }
      if (ph >= LIM - 0.001 && (!nx || nx.st !== 1)) { o.st = 2; om = 0; }
      o.om = om; o.phi = ph;
      // 倒下的骨牌推前面的球
      if (o.phi > 0.25) {
        const fx = o.n[0] * o.d, fz = o.n[1] * o.d, s = Math.sin(o.phi), c = Math.cos(o.phi);
        sim.balls.forEach(bo => {
          if (!bo.alive) return;
          const b = bo.b, dx = b.position.x - o.x, dz = b.position.z - o.z, y = b.position.y - o.y;
          const a = dx * fx + dz * fz - DOM.T / 2, lat = Math.abs(-dx * fz + dz * fx);
          if (lat > DOM.W / 2 + BR * 0.5 || a < 0) return;
          const t = clamp(a * s + y * c, 0, DOM.H), dist = Math.hypot(a - t * s, y - t * c);
          if (dist > BR + DOM.T / 2 + 0.03) return;
          const vf = b.velocity.x * fx + b.velocity.z * fz, want = 1.4 + o.om * 0.25;
          if (vf < want) { b.wakeUp(); b.velocity.set(b.velocity.x + fx * (want - vf), b.velocity.y, b.velocity.z + fz * (want - vf)); }
        });
      }
      if (!o.fallen && o.phi > 0.6) { o.fallen = 1; emit(sim, 'domino', o.part); }
      poseDom(sim, o, om);
    });
  }
  function makeSim(parts, C) {
    C = C || window.CANNON;
    const world = new C.World();
    world.gravity.set(0, -9.8, 0);
    world.broadphase = new C.SAPBroadphase(world);
    world.solver.iterations = 12;
    world.allowSleep = true;
    const mTrack = new C.Material('track'), mBall = new C.Material('ball'), mBounce = new C.Material('bounce'), mDom = new C.Material('dom');
    world.addContactMaterial(new C.ContactMaterial(mTrack, mBall, { friction: 0.08, restitution: 0.25 }));
    world.addContactMaterial(new C.ContactMaterial(mBounce, mBall, { friction: 0.1, restitution: 0.96 }));
    world.addContactMaterial(new C.ContactMaterial(mBall, mBall, { friction: 0.05, restitution: 0.6 }));
        world.addContactMaterial(new C.ContactMaterial(mTrack, mDom, { friction: 0.6, restitution: 0.05 }));
    world.addContactMaterial(new C.ContactMaterial(mBall, mDom, { friction: 0.2, restitution: 0.2 }));
    world.addContactMaterial(new C.ContactMaterial(mBounce, mDom, { friction: 0.3, restitution: 0.6 }));
    // 地板＋四周矮牆
    const floor = new C.Body({ mass: 0, material: mTrack });
    floor.addShape(new C.Box(new C.Vec3(FW / 2 + 1, 0.5, FD / 2 + 1)), new C.Vec3(-0.5, -0.5, -0.5));
    [[X0 - 0.5 - 0.1, -0.5, 0.1, FD / 2 + 0.6], [X1 + 0.5 + 0.1, -0.5, 0.1, FD / 2 + 0.6], [-0.5, Z0 - 0.5 - 0.1, FW / 2 + 0.6, 0.1], [-0.5, Z1 + 0.5 + 0.1, FW / 2 + 0.6, 0.1]].forEach(([x, z, hx, hz]) => {
      floor.addShape(new C.Box(new C.Vec3(hx, 0.25, hz)), new C.Vec3(x, 0.25, z === -0.5 ? -0.5 : z));
    });
    world.addBody(floor);
    const sim = { world, C, parts, t: 0, balls: [], doms: [], kin: [], ev: [], st: parts.map(() => ({})), mBall, mDom, mTrack,
      bobs: [], cups: {}, bells: {}, notes: 0, noteSeq: [], kinds: {}, flag: 0, gift: 0, dragon: 0, confetti: 0, drum: 0, gateOpen: {}, quiet: 0, done: false, goalT: -1 };
    parts.forEach((p, i) => {
      const def = P[p.t];
      const shapes = def.shapes(p);
      if (shapes.length) {
        const b = new C.Body({ mass: 0, material: mTrack });
        b.position.set(p.x, p.y, p.z); b.quaternion.copy(yawQuat(C, yawOf(p.r), 0));
        addShapes(C, b, shapes); world.addBody(b);
      }
      if (def.bouncy) {
        const b = new C.Body({ mass: 0, material: mBounce });
        b.position.set(p.x, p.y, p.z); b.quaternion.copy(yawQuat(C, yawOf(p.r), 0));
        addShapes(C, b, def.bouncy); world.addBody(b);
      }
      const S = sim.st[i];
      if (p.t === 'start') { S.left = opt(p, 'n'); S.next = 0.2; }
      if (p.t === 'domino') {
        dominoSpots(p).forEach(([lx, lz, la]) => {
          const [wx, wy, wz] = l2w(p, lx, 0, lz), a = yawOf(p.r) + la;
          const b = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mDom });
          b.addShape(new C.Box(new C.Vec3(DOM.T / 2, DOM.H / 2, DOM.W / 2)));
          world.addBody(b); sim.kin.push(b);
          // n：倒下的方向（零件的前方）；phi：傾斜角度
          const o = { b, part: i, x: wx, y: wy, z: wz, yaw: a, n: [Math.cos(a), -Math.sin(a)], phi: 0, om: 0, d: 1, st: 0, nx: -2 };
          sim.doms.push(o); poseDom(sim, o, 0);
        });
      }
      if (p.t === 'rest') { const b = addBall(sim, l2w(p, 0, BR + 0.001, 0), [0, 0, 0], i); b.sleep(); }
      if (p.t === 'lever') {
        // 板子：kinematic，左低右高（+0.26 弧度）；被壓到就翻成右低左高
        const b = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mTrack });
        b.addShape(new C.Box(new C.Vec3(1.25, 0.04, 0.24)));
        S.ang = 0.24; S.plank = b; S.fl = 0; placeLever(sim, p, S, 0);
        world.addBody(b); sim.kin.push(b);
      }
      if (p.t === 'pendulum') {
        const b = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mBall });
        b.addShape(new C.Sphere(0.17));
        S.th = -1.25; S.om = 0; S.bob = b; S.go = 0; placeBob(sim, p, S); sim.bobs.push(b);
        world.addBody(b); sim.kin.push(b);
      }
      if (p.t === 'gate') {
        const b = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mTrack });
        b.addShape(new C.Box(new C.Vec3(0.03, 0.27, 0.33)));
        S.door = b; S.lift = 0; placeDoor(sim, p, S);
        world.addBody(b); sim.kin.push(b);
      }
      if (p.t === 'switch') S.n = 0;
    });
    return sim;
  }
  function addBall(sim, pos, vel, from) {
    const C = sim.C, b = new C.Body({ mass: 1, material: sim.mBall });
    b.addShape(new C.Sphere(BR));
    b.position.set(pos[0], pos[1], pos[2]); b.velocity.set(vel[0], vel[1], vel[2]);
    b.linearDamping = 0.02; b.angularDamping = 0.1; b.allowSleep = true; b.sleepSpeedLimit = 0.03; b.sleepTimeLimit = 0.6;
    sim.world.addBody(b);
    sim.balls.push({ b, from, alive: true, id: sim.balls.length });
    return b;
  }
  function placeLever(sim, p, S, v) {
    const C = sim.C, [x, y, z] = l2w(p, 0, 0.34, 0);
    S.plank.position.set(x, y, z);
    S.plank.quaternion.copy(yawQuat(C, yawOf(p.r), S.ang));
    S.plank.angularVelocity.set(0, 0, 0);
    if (v) { const ax = rotXZ(0, 1, p.r); S.plank.angularVelocity.set(ax[0] * v, 0, ax[1] * v); }
  }
  const PEND = { py: 1.42, L: 1.0, px: 0.12 };
  function placeBob(sim, p, S) {
    const [x, y, z] = l2w(p, PEND.px + Math.sin(S.th) * PEND.L, PEND.py - Math.cos(S.th) * PEND.L, 0);
    const lvx = Math.cos(S.th) * PEND.L * S.om, lvy = Math.sin(S.th) * PEND.L * S.om, [vx, vz] = rotXZ(lvx, 0, p.r);
    S.bob.position.set(x, y, z); S.bob.velocity.set(vx, lvy, vz);
  }
  function placeDoor(sim, p, S) { const [x, y, z] = l2w(p, 0.1, 0.3 + S.lift, 0); S.door.position.set(x, y, z); S.door.quaternion.copy(yawQuat(sim.C, yawOf(p.r), 0)); }
  function emit(sim, k, i, extra) { sim.ev.push(Object.assign({ k, i, t: sim.t }, extra || {})); if (i >= 0) sim.kinds[sim.parts[i].t] = 1; }
  // 所有會動的東西（球＋骨牌）
  function movers(sim) { return sim.balls.filter(o => o.alive).map(o => o.b).concat(sim.doms.map(o => o.b)); }
  function stepSim(sim) {
    const C = sim.C, parts = sim.parts, dt = DT;
    parts.forEach((p, i) => {
      const S = sim.st[i], def = P[p.t];
      if (p.t === 'start' && S.left > 0) {
        S.next -= dt;
        if (S.next <= 0) {
          const [d0, d1] = rotXZ(1.1, 0, p.r);
          addBall(sim, l2w(p, -0.25, BR + 0.03, 0), [d0, 0, d1], i);
          S.left--; S.next = 1.6; emit(sim, 'start', i);
        }
      } else if (p.t === 'lever') {
        if (S.fl === 0) {
          // 右邊（翹起來那一頭）被東西壓到
          const hit = movers(sim).find(b => { const [lx, ly, lz] = w2l(p, b.position.x, b.position.y, b.position.z); return lx > 0.45 && lx < 1.35 && Math.abs(lz) < 0.35 && ly > 0.2 && ly < 1.0 && b.velocity.y < 0.5; });
          if (hit) { S.fl = 1; S.ft = 0; emit(sim, 'lever', i); }
        } else if (S.fl === 1) {
          S.ft += dt;
          const a0 = S.ang; S.ang = Math.max(-0.24, 0.24 - S.ft / 0.1 * 0.48);
          placeLever(sim, p, S, (S.ang - a0) / dt);
          // 左邊的東西彈飛：往上＋往左（翻轉的這一小段時間一直給它這個速度，板子才不會把它卡住）
          if (!S.launch) S.launch = sim.balls.filter(o => { if (!o.alive) return false; const [lx, ly, lz] = w2l(p, o.b.position.x, o.b.position.y, o.b.position.z); return lx < -0.35 && lx > -1.4 && Math.abs(lz) < 0.35 && ly > 0 && ly < 0.9; }).map(o => o.b);
          S.launch.forEach(b => { const [vx, vz] = rotXZ(-1.55, 0, p.r); b.wakeUp(); b.velocity.set(vx, 5.6, vz); b.angularVelocity.set(0, 0, 0); });
          if (S.ang <= -0.24) { S.fl = 2; placeLever(sim, p, S, 0); }
        }
      } else if (p.t === 'funnel') {
        sim.balls.forEach(o => {
          if (!o.alive || (o.fn && o.fn[i])) return;
          const [lx, ly, lz] = w2l(p, o.b.position.x, o.b.position.y, o.b.position.z);
          if (Math.hypot(lx, lz) < 0.3 && ly < -0.45 && ly > -1.2) { o.fn = o.fn || {}; o.fn[i] = 1; emit(sim, 'funnel', i); }
        });
      } else if (p.t === 'pendulum') {
        if (!S.go && movers(sim).some(b => inBox(p, b.position, def.sensor, BR))) { S.go = 1; S.goT = sim.t; emit(sim, 'pendulum', i); }
        if (S.go) { S.om += -9.8 / PEND.L * Math.sin(S.th) * dt; S.om *= 0.998; S.th += S.om * dt; }
        placeBob(sim, p, S);
      } else if (p.t === 'spring') {
        S.cool = Math.max(0, (S.cool || 0) - dt);
        sim.balls.forEach(o => {
          if (!o.alive || (o.spr && o.spr > sim.t)) return;
          if (inBox(p, o.b.position, def.sensor)) { const [vx, vz] = rotXZ(1.55, 0, p.r); o.b.velocity.set(vx, 5.2, vz); o.spr = sim.t + 0.5; S.pop = sim.t; emit(sim, 'spring', i); }
        });
      } else if (p.t === 'button') {
        if (!S.on && movers(sim).some(b => inBox(p, b.position, def.sensor))) { S.on = 1; sim.gateOpen[opt(p, 'c')] = 1; emit(sim, 'button', i, { c: opt(p, 'c') }); }
      } else if (p.t === 'gate') {
        if (sim.gateOpen[opt(p, 'c')] && S.lift < 0.62) { S.lift = Math.min(0.62, S.lift + dt * 2.2); if (!S.op) { S.op = 1; emit(sim, 'gate', i); } placeDoor(sim, p, S); S.door.velocity.set(0, 2.2, 0); } else S.door.velocity.set(0, 0, 0);
      } else if (p.t === 'switch') {
        sim.balls.forEach(o => {
          if (!o.alive || o.sw === sim.t || (o.swp && o.swp[i])) return;
          const [lx, ly, lz] = w2l(p, o.b.position.x, o.b.position.y, o.b.position.z);
          if (lx > -0.12 && lx < 0.2 && Math.abs(lz) < 0.3 && ly > -0.2 && ly < 0.4) {
            o.swp = o.swp || {}; o.swp[i] = 1;
            const side = S.n % 2 === 0 ? 1 : -1; S.n++;
            const [vx, vz] = rotXZ(clamp(-lx * 3, -0.4, 0.4), side * 1.3, p.r); o.b.velocity.set(vx, o.b.velocity.y, vz); o.b.angularVelocity.set(0, 0, 0);
            S.flip = side; emit(sim, 'switch', i, { side });
          }
        });
      } else if (p.t === 'cradle') {
        sim.balls.forEach(o => {
          if (!o.alive || (o.cr && o.cr[i])) return;
          const [lx, ly, lz] = w2l(p, o.b.position.x, o.b.position.y, o.b.position.z);
          if (lx > -0.5 && lx < -0.12 && Math.abs(lz) < 0.3 && ly > -0.1 && ly < 0.5) {
            const [vlx] = w2l({ x: 0, z: 0, y: 0, r: p.r }, o.b.velocity.x, 0, o.b.velocity.z);
            if (vlx < 0.15) return;
            o.cr = o.cr || {}; o.cr[i] = 1;
            o.b.velocity.set(0, 0, 0); S.kick = sim.t + 0.12; S.v = Math.max(1.6, vlx * 1.05); S.hit = sim.t; emit(sim, 'cradle', i);
          }
        });
        if (S.kick && sim.t >= S.kick) {
          S.kick = 0;
          movers(sim).forEach(b => {
            const [lx, ly, lz] = w2l(p, b.position.x, b.position.y, b.position.z);
            if (lx > 0.05 && lx < 1.25 && Math.abs(lz) < 0.35 && ly > -0.2 && ly < 0.6) { const [vx, vz] = rotXZ(S.v, 0, p.r); b.wakeUp(); b.velocity.set(vx, 0.1, vz); }
          });
        }
      } else if (p.t === 'xylo') {
        sim.balls.forEach(o => {
          if (!o.alive) return;
          const [lx, ly, lz] = w2l(p, o.b.position.x, o.b.position.y, o.b.position.z);
          if (Math.abs(lz) > 0.35 || lx < -0.5 || lx > 1.5) return;
          const surf = -0.2 * (lx + 0.5);
          if (ly - surf > 0.4) return;
          const k = Math.floor((lx + 0.5) / 0.25);
          o.xy = o.xy || {}; const key = i * 10 + k;
          if (k >= 0 && k < 8 && !o.xy[key]) { o.xy[key] = 1; const n = opt(p, 'dn') ? 7 - k : k; sim.notes++; sim.noteSeq.push(n); emit(sim, 'note', i, { n, bar: k }); }
        });
      } else if (p.t === 'bell') {
        movers(sim).forEach(b => {
          if (!inBox(p, b.position, def.sensor)) return;
          S.last = S.last || -9; if (sim.t - S.last < 0.4) return;
          S.last = sim.t; sim.bells[i] = 1; emit(sim, 'bell', i, { n: opt(p, 'n') });
        });
      } else if (p.t === 'drum') {
        sim.balls.forEach(o => {
          if (!o.alive || !inBox(p, o.b.position, def.sensor) || o.b.velocity.y < 0.5) return;
          if (o.dr && sim.t - o.dr < 0.25) return;
          o.dr = sim.t; sim.drum++; emit(sim, 'drum', i);
        });
      } else if (['flag', 'gift', 'confetti', 'dragon'].indexOf(p.t) >= 0) {
        if (!S.on && movers(sim).some(b => inBox(p, b.position, def.sensor, BR))) { S.on = 1; S.at = sim.t; sim[p.t]++; emit(sim, p.t, i); }
      }
    });
    stepDoms(sim, dt);
    sim.world.step(dt);
    sim.t += dt;
    // 球：掉出場地、掉進杯子
    sim.balls.forEach(o => {
      if (!o.alive) return;
      const b = o.b;
      if (b.position.y < -3 || Math.abs(b.position.x) > 30 || Math.abs(b.position.z) > 30) { o.alive = false; sim.world.remove(b); return; }
      // 在地板上慢慢滾：加一點滾動阻力，才會停下來
      if (b.position.y < BR + 0.03 && Math.abs(b.velocity.y) < 0.2) { b.velocity.x *= 0.995; b.velocity.z *= 0.995; }
      parts.forEach((p, i) => {
        if (p.t === 'cup' && !o.cup && inBox(p, b.position, P.cup.sensor)) { o.cup = i + 1; sim.cups[i] = (sim.cups[i] || 0) + 1; emit(sim, 'cup', i); }
      });
    });
    // 安靜多久了（全部停下來就結束）
    const busy = sim.balls.some(o => o.alive && o.b.sleepState !== 2 && o.b.velocity.lengthSquared() > 0.004) ||
      sim.doms.some(o => o.st === 1) ||
      sim.parts.some((p, i) => (p.t === 'start' && sim.st[i].left > 0) || (p.t === 'pendulum' && sim.st[i].go && sim.t - sim.st[i].goT < 3.5) || (p.t === 'lever' && sim.st[i].fl === 1));
    sim.quiet = busy ? 0 : sim.quiet + dt;
    if (sim.quiet > 1.2 || sim.t > MAX_T) sim.done = true;
  }
  function summary(sim) {
    const doms = sim.doms.length, fallen = sim.doms.filter(o => o.fallen).length;
    const cupsUsed = Object.keys(sim.cups).length, cupsAll = sim.parts.filter(p => p.t === 'cup').length;
    const bells = Object.keys(sim.bells).length;
    const kindList = Object.keys(sim.kinds).filter(k => k !== 'start');
    return { t: r2(sim.t), doms, fallen, cupBalls: Object.values(sim.cups).reduce((a, b) => a + b, 0), cupsUsed, cupsAll, bells, notes: sim.notes, flag: sim.flag, gift: sim.gift, dragon: sim.dragon, confetti: sim.confetti, drum: sim.drum, kinds: kindList.length, kindList, steps: sim.ev.filter(e => e.k !== 'start' && e.k !== 'note' && e.k !== 'domino').length + (fallen ? 1 : 0) };
  }
  function simulate(parts, C, until) {
    const sim = makeSim(parts, C);
    while (!sim.done) { stepSim(sim); if (until && until(sim)) break; }
    return Object.assign(summary(sim), { sim });
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務關（fix：題目放好的零件〔鎖住〕；inv：可以用的零件和數量；sol：一種解法〔自動測試用〕）
  //  goal：cup＝進杯子的球數、cupsAll＝每個杯子都有球、fallAll＝骨牌全倒、bells／notes／flag／gift／confetti／dragon／drum
  // ════════════════════════════════════════════════════════════════════
  const F = (t, x, z, y, r, o) => mk(t, x, z, y, r, o, 1);
  const S = (t, x, z, o) => ({ t, x, z, o });     // 解法：只給格子，高度和方向照「自動接軌道」算
  const MISSIONS = [
    // ── 🎱 滾珠工坊 ──
    { id: 'mkb1', w: W_BALL, name: '第一個斜坡', desc: '用斜坡讓球滾進杯子', teach: ['ramp'], stars: 1, xp: 5,
      tip: '點「📐 斜坡」，再點放球台右邊那一格，斜坡會自動接好。一直接到杯子前面！',
      goal: { cup: 1 }, inv: { ramp: 3 },
      fix: [F('start', -3, 0, 2), F('cup', 1, 0, 0)],
      sol: [S('ramp', -2, 0), S('ramp', -1, 0), S('ramp', 0, 0)] },
    { id: 'mkb2', w: W_BALL, name: '轉個彎', desc: '杯子不在正前方，要轉彎才到得了', teach: ['curveR', 'straight'], stars: 1, xp: 5,
      tip: '先接斜坡，再用「↱ 右彎」轉向杯子的方向。',
      goal: { cup: 1 }, inv: { ramp: 2, curveR: 1, straight: 1 },
      fix: [F('start', -3, -2, 2), F('cup', -1, 1, 0, 1)],
      sol: [S('ramp', -2, -2), S('curveR', -1, -2), S('ramp', -1, -1), S('straight', -1, 0)] },
    { id: 'mkb3', w: W_BALL, name: '繞圈圈的漏斗', desc: '讓球在漏斗裡繞圈，再掉進杯子', teach: ['funnel'], stars: 2, xp: 6,
      tip: '漏斗很大（3×3 格）。把它接在軌道出口，洞的正下方要放杯子。',
      goal: { cup: 1, kinds: ['funnel'] }, inv: { funnel: 1, cup: 1 },
      fix: [F('start', -4, -1, 2.1), F('straight', -3, -1, 2.05)],
      sol: [S('funnel', -2, -1), S('cup', -1, 0)] },
    { id: 'mkb4', w: W_BALL, name: '飛越缺口', desc: '軌道斷掉了！讓球飛過去', teach: ['jump'], stars: 2, xp: 6,
      tip: '「🛹 跳台」先往下衝再往上翹，球會飛起來。放在缺口前面那一格。',
      goal: { cup: 1 }, inv: { jump: 1 },
      fix: [F('start', -5, 0, 2.5), F('ramp', -4, 0, 2.45), F('ramp', -3, 0, 1.95), F('straight', 0, 0, 0.8), F('straight', 1, 0, 0.75), F('cup', 2, 0, 0)],
      sol: [S('jump', -2, 0)] },
    { id: 'mkb5', w: W_BALL, name: '一人一杯', desc: '放球台有 2 顆球，兩個杯子都要有球', teach: ['switch'], stars: 2, xp: 7,
      tip: '「🔀 分岔器」會讓球輪流往右、往左。它的兩個出口都要接斜坡。',
      goal: { cupsAll: 1 }, inv: { switch: 1, ramp: 2 },
      fix: [F('start', -4, 0, 2, 0, { n: 2 }), F('ramp', -3, 0, 1.95), F('straight', -2, 2, 0.8, 1), F('straight', -2, -2, 0.8, 3), F('cup', -2, 3, 0, 1), F('cup', -2, -3, 0, 3)],
      sol: [S('switch', -2, 0), S('ramp', -2, 1), S('ramp', -2, -1)] },
    { id: 'mkb6', w: W_BALL, name: '彈珠台', desc: '3 顆球都要穿過釘板、掉進杯子', teach: ['pegs'], stars: 2, xp: 7,
      tip: '「📍 釘板」很高，接在斜坡後面，球會從上面掉進去、從下面滾出來。',
      goal: { cup: 3 }, inv: { pegs: 1 },
      fix: [F('start', -4, 0, 2.5, 0, { n: 3 }), F('ramp', -3, 0, 2.45), F('straight', -1, 0, 0.45), F('cup', 0, 0, 0)],
      sol: [S('pegs', -2, 0)] },
    // ── 💥 碰撞工坊 ──
    { id: 'mkh1', w: W_HIT, name: '推倒骨牌', desc: '骨牌中間斷掉了，補起來讓全部倒下', teach: ['domino'], stars: 1, xp: 5,
      tip: '「🁢 骨牌」一格放 4 張。骨牌之間不能空太遠，不然推不到下一張。',
      goal: { fallAll: 1 }, inv: { domino: 2 },
      fix: [F('start', -5, 0, 1), F('ramp', -4, 0, 0.95), F('ramp', -3, 0, 0.45), F('domino', -2, 0, 0), F('domino', 1, 0, 0), F('domino', 2, 0, 0)],
      sol: [S('domino', -1, 0), S('domino', 0, 0)] },
    { id: 'mkh2', w: W_HIT, name: '骨牌轉彎', desc: '用彎骨牌把兩排骨牌接起來', teach: [], stars: 1, xp: 5,
      tip: '放一格骨牌，再點選它，把「形狀」改成「右轉」。',
      goal: { fallAll: 1 }, inv: { domino: 1 },
      fix: [F('start', -4, 0, 1), F('ramp', -3, 0, 0.95), F('ramp', -2, 0, 0.45), F('domino', -1, 0, 0), F('domino', 0, 1, 0, 1), F('domino', 0, 2, 0, 1), F('domino', 0, 3, 0, 1)],
      sol: [S('domino', 0, 0, { sh: 2 })] },
    { id: 'mkh3', w: W_HIT, name: '彈簧跳高', desc: '積木牆擋住了，讓球跳過去', teach: ['spring'], stars: 2, xp: 6,
      tip: '「🌸 彈簧墊」接在斜坡下面，球一踩上去就往前上方彈。',
      goal: { cup: 1 }, inv: { spring: 1 },
      fix: [F('start', -3, 0, 1), F('ramp', -2, 0, 0.95), F('ramp', -1, 0, 0.45), F('block', 1, 0, 0.5), F('straight', 2, 0, 0.6), F('cup', 3, 0, 0)],
      sol: [S('spring', 0, 0)] },
    { id: 'mkh4', w: W_HIT, name: '鐘擺敲骨牌', desc: '球碰到鐘擺的觸發板，鐘擺盪過去推倒骨牌', teach: ['pendulum'], stars: 2, xp: 6,
      tip: '「🕰️ 鐘擺」左邊有觸發板，球滾到那裡鐘擺就放開。',
      goal: { fallAll: 1 }, inv: { pendulum: 1 },
      fix: [F('start', -3, 0, 1), F('ramp', -2, 0, 0.95), F('ramp', -1, 0, 0.45), F('block', 1, 0, 0.25), F('block', 2, 0, 0.25), F('block', 3, 0, 0.25), F('domino', 1, 0, 0.25), F('domino', 2, 0, 0.25), F('domino', 3, 0, 0.25)],
      sol: [S('pendulum', 0, 0)] },
    { id: 'mkh5', w: W_HIT, name: '蹺蹺板彈射', desc: '球掉在蹺蹺板上，把另一顆球彈進杯子', teach: ['lever', 'rest'], stars: 2, xp: 7,
      tip: '「⚖️ 蹺蹺板」佔 3 格。右邊翹起來的那頭被打到，左邊的球就飛出去。',
      goal: { cup: 1, kinds: ['lever'] }, inv: { lever: 1 },
      fix: [F('start', 3, 0, 1.6, 2), F('straight', 2, 0, 1.55, 2), F('rest', -1, 0, 0.16), F('cup', -3, 0, 0, 2)],
      sol: [S('lever', 0, 0)], solY: 0 },
    { id: 'mkh6', w: W_HIT, name: '按鈕開閘門', desc: '閘門關著，先壓按鈕把它打開', teach: ['button', 'gate'], stars: 2, xp: 7,
      tip: '「🔘 按鈕軌道」和閘門要同一個顏色。球壓過按鈕，閘門就升起來。',
      goal: { cup: 1 }, inv: { button: 1 },
      fix: [F('start', -4, 0, 1.2), F('ramp', -3, 0, 1.15), F('straight', -1, 0, 0.6), F('gate', 0, 0, 0.55), F('straight', 1, 0, 0.5), F('cup', 2, 0, 0)],
      sol: [S('button', -2, 0)] },
    { id: 'mkh7', w: W_HIT, name: '牛頓擺接力', desc: '用牛頓擺把力量傳給前面的球', teach: ['cradle'], stars: 2, xp: 7,
      tip: '「🎱 牛頓擺」：左邊被撞，右邊的球就把前面的東西撞出去。',
      goal: { cup: 1, kinds: ['cradle'] }, inv: { cradle: 1 },
      fix: [F('start', -4, 0, 1.6), F('ramp', -3, 0, 1.55), F('ramp', -2, 0, 1.05), F('straight', 0, 0, 0.5), F('rest', 0, 0, 0.5), F('straight', 1, 0, 0.45), F('cup', 2, 0, 0)],
      sol: [S('cradle', -1, 0)] },
    // ── 🎵 音樂表演工坊 ──
    { id: 'mkm1', w: W_MUSIC, name: '木琴音階', desc: '讓球彈出 Do Re Mi Fa Sol La Si Do', teach: ['xylo'], stars: 1, xp: 5,
      tip: '「🎹 木琴軌道」佔 2 格，接在斜坡後面。',
      goal: { notes: 8, cup: 1 }, inv: { xylo: 1 },
      fix: [F('start', -4, 0, 1.6), F('ramp', -3, 0, 1.55), F('straight', 0, 0, 0.65), F('straight', 1, 0, 0.6), F('cup', 2, 0, 0)],
      sol: [S('xylo', -2, 0)] },
    { id: 'mkm2', w: W_MUSIC, name: '叮叮噹', desc: '讓球敲響 3 個鈴鐺', teach: ['bell'], stars: 1, xp: 5,
      tip: '「🔔 鈴鐺」放在軌道上面，球經過就會響。點選鈴鐺可以換音高！',
      goal: { bells: 3 }, inv: { bell: 3 },
      fix: [F('start', -4, 0, 1.6), F('ramp', -3, 0, 1.55), F('straight', -2, 0, 1.05), F('straight', -1, 0, 1.0), F('straight', 0, 0, 0.95), F('straight', 1, 0, 0.9), F('cup', 2, 0, 0)],
      sol: [S('bell', -2, 0, { n: 0 }), S('bell', -1, 0, { n: 2 }), S('bell', 0, 0, { n: 4 })] },
    { id: 'mkm3', w: W_MUSIC, name: '咚！彈跳鼓', desc: '球從高處掉下來，用鼓把它彈過牆', teach: ['drum'], stars: 2, xp: 6,
      tip: '「🥁 彈跳鼓」放在球掉下來的地方，咚一聲就彈起來。',
      goal: { drum: 1, cup: 1 }, inv: { drum: 1 },
      fix: [F('start', -4, 0, 2.1), F('ramp', -3, 0, 2.05), F('straight', -2, 0, 1.55), F('block', 1, 0, 0.5), F('block', 1, 1, 0.5), F('block', 1, -1, 0.5), F('cup', 2, 0, 0)],
      sol: [S('drum', 0, 0)], solY: 0 },
    { id: 'mkm4', w: W_MUSIC, name: '升旗典禮', desc: '骨牌倒下去，把旗子升起來', teach: ['flag'], stars: 2, xp: 6,
      tip: '「🚩 升旗台」的踏板被碰到，旗子就升起來。骨牌還少一格！',
      goal: { flag: 1 }, inv: { flag: 1, domino: 1 },
      fix: [F('start', -5, 0, 1), F('ramp', -4, 0, 0.95), F('ramp', -3, 0, 0.45), F('domino', -2, 0, 0), F('domino', -1, 0, 0)],
      sol: [S('domino', 0, 0), S('flag', 1, 0)] },
    { id: 'mkm5', w: W_MUSIC, name: '驚喜派對', desc: '一顆球打開禮物盒、一顆球發射彩帶炮', teach: ['gift', 'confetti'], stars: 2, xp: 7,
      tip: '分岔器讓球一左一右。在兩條路的盡頭放「🎁 禮物盒」和「🎉 彩帶炮」。',
      goal: { gift: 1, confetti: 1 }, inv: { gift: 1, confetti: 1 },
      fix: [F('start', -4, 0, 2, 0, { n: 2 }), F('ramp', -3, 0, 1.95), F('switch', -2, 0, 1.45), F('ramp', -2, 1, 1.3, 1), F('ramp', -2, -1, 1.3, 3), F('straight', -2, 2, 0.8, 1), F('straight', -2, -2, 0.8, 3)],
      sol: [S('gift', -2, 3), S('confetti', -2, -3)], solY: 0 },
    { id: 'mkm6', w: W_MUSIC, name: '小藍龍大慶祝', desc: '木琴、鈴鐺一路響，最後小藍龍出場', teach: ['dragon'], stars: 3, xp: 9,
      tip: '軌道還缺一段斜坡，最後面放「🐉 小藍龍舞台」。',
      goal: { dragon: 1, notes: 8, bells: 1 }, inv: { dragon: 1, ramp: 1 },
      fix: [F('start', -5, 0, 2.1), F('ramp', -4, 0, 2.05), F('xylo', -3, 0, 1.55), F('straight', -1, 0, 1.15), F('straight', 0, 0, 1.1), F('bell', 0, 0, 1.08, 0, { n: 7 }), F('straight', 2, 0, 0.55)],
      sol: [S('ramp', 1, 0), S('dragon', 3, 0)], solY: 0 }
  ];
  // 自由創作的小任務（自己設計的作品才算）
  const FREE_TASKS = [
    { id: 'mkc1', name: '機關工坊：五種零件連鎖', short: '五種零件連鎖', desc: '一次播放用到 5 種會動的零件', stars: 2, xp: 8, per: 1, need: r => r.kinds >= 5 },
    { id: 'mkc2', name: '機關工坊：音樂大表演', short: '音樂大表演', desc: '8 個音符＋2 個鈴鐺＋一個慶祝（旗子、禮物、彩帶或小藍龍）', stars: 3, xp: 10, per: 1, need: r => r.notes >= 8 && r.bells >= 2 && (r.flag + r.gift + r.confetti + r.dragon) >= 1 }
  ];
  MISSIONS.forEach(m => { m.per = 1; m.short = m.name; m.name = '機關工坊：' + m.name; });
  const LEVELS = MISSIONS.concat(FREE_TASKS);
  function goalMet(m, r) {
    const g = m.goal;
    if (g.cup && r.cupBalls < g.cup) return false;
    if (g.cupsAll && (r.cupsAll === 0 || r.cupsUsed < r.cupsAll)) return false;
    if (g.fallAll && (r.doms === 0 || r.fallen < r.doms)) return false;
    if (g.bells && r.bells < g.bells) return false;
    if (g.notes && r.notes < g.notes) return false;
    if (g.drum && r.drum < g.drum) return false;
    for (const k of ['flag', 'gift', 'confetti', 'dragon']) if (g[k] && r[k] < g[k]) return false;
    if (g.kinds && g.kinds.some(k => r.kindList.indexOf(k) < 0)) return false;
    return true;
  }
  function goalText(m) {
    const g = m.goal, o = [];
    if (g.cup) o.push(g.cup > 1 ? `🏁 ${g.cup} 顆球進杯子` : '🏁 球進杯子');
    if (g.cupsAll) o.push('🏁 每個杯子都有球');
    if (g.fallAll) o.push('🁢 骨牌全部倒下');
    if (g.notes) o.push(`🎵 彈出 ${g.notes} 個音`);
    if (g.bells) o.push(`🔔 敲響 ${g.bells} 個鈴鐺`);
    if (g.drum) o.push('🥁 打到鼓');
    if (g.flag) o.push('🚩 升旗');
    if (g.gift) o.push('🎁 打開禮物');
    if (g.confetti) o.push('🎉 發射彩帶');
    if (g.dragon) o.push('🐉 小藍龍出場');
    if (g.kinds) g.kinds.forEach(k => { if (['funnel', 'lever', 'cradle'].indexOf(k) >= 0) o.push(`要用到 ${P[k].ico} ${P[k].name}`); });
    return o;
  }
  // 照解法一步一步放（跟學生點格子一樣，用自動接軌道），回傳全部零件
  function buildSol(m) {
    const parts = m.fix.map(p => Object.assign({}, p));
    m.sol.forEach(s => parts.push(placeAt(parts, s.t, s.x, s.z, s.o, m.solY)));
    return parts;
  }
  // 學生在 (x,z) 放一個 t：能接軌道就接；不然放在這一格最上面
  function placeAt(parts, t, x, z, o, forceY) {
    const sn = snapTo(parts, t, x, z, parts.length - 1);
    const p = mk(t, x, z, 0, 0, o);
    const ground = P[t].ground || ['cup', 'block', 'gift', 'flag', 'confetti', 'dragon', 'drum', 'lever'].indexOf(t) >= 0;
    if (sn && !ground) { p.x = sn.x; p.z = sn.z; p.y = sn.y; p.r = sn.r; }
    else {
      if (sn) p.r = sn.r;
      const top = topAt(parts, x, z);
      p.y = forceY !== undefined && forceY !== null ? forceY : (P[t].defY && top === null ? P[t].defY : (top === null ? 0 : r2(top)));
      if (t === 'domino' || t === 'rest') p.y = top === null ? 0 : r2(top);
    }
    if (o && o.sh !== undefined && t === 'domino') p.o.sh = o.sh;
    return p;
  }

  // ════════════════════════════════════════════════════════════════════
  //  存檔、作品碼
  // ════════════════════════════════════════════════════════════════════
  function pack(parts) {
    return parts.filter(p => !p.lock).map(p => {
      const a = [ORDER.indexOf(p.t), p.x, p.z, Math.round(p.y * 100), p.r];
      if (p.o) Object.keys(P[p.t].opts || {}).forEach(k => a.push(p.o[k] === undefined ? 0 : p.o[k]));
      return a;
    });
  }
  function unpack(arr) {
    const out = [];
    (Array.isArray(arr) ? arr : []).forEach(a => {
      if (!Array.isArray(a) || a.length < 5) return;
      const t = ORDER[a[0]]; if (!t) return;
      const x = clamp(Math.round(+a[1] || 0), X0, X1), z = clamp(Math.round(+a[2] || 0), Z0, Z1), y = clamp((+a[3] || 0) / 100, -1, 8), r = ((Math.round(+a[4]) || 0) % 4 + 4) % 4;
      const p = mk(t, x, z, y, r);
      Object.keys(P[t].opts || {}).forEach((k, n) => { const v = a[5 + n], vals = P[t].opts[k].vals; if (vals.indexOf(v) >= 0) p.o[k] = v; });
      if (out.length < MAX_PARTS && inField(p)) out.push(p);
    });
    return out;
  }
  function loadStore() {
    try { const o = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); return { cur: Array.isArray(o.cur) ? o.cur : [], curName: o.curName || '', curSlot: typeof o.curSlot === 'number' ? o.curSlot : -1, slots: Array.isArray(o.slots) ? o.slots.slice(0, MAX_SLOTS) : [] }; } catch (e) { return { cur: [], curName: '', curSlot: -1, slots: [] }; }
  }
  function saveStore(o) { try { localStorage.setItem(LS_KEY, JSON.stringify(o)); } catch (e) { /* 忽略 */ } }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(str))); }
  function toCode(parts, name) { return 'MK1:' + b64(JSON.stringify({ n: String(name || '').slice(0, 20), i: pack(parts) })); }
  function fromCode(code) {
    try {
      const m = String(code || '').trim().match(/^MK1:([A-Za-z0-9+/=]+)$/); if (!m) return null;
      const o = JSON.parse(unb64(m[1])); if (!o || !Array.isArray(o.i)) return null;
      const parts = unpack(o.i); if (!parts.length) return null;
      return { name: String(o.n || '同學的作品').slice(0, 20), parts };
    } catch (e) { return null; }
  }

  // ── 範例作品（自由創作用；自動測試會檢查每個機關都有動）──
  const EXAMPLES = [
    { id: 'ex1', name: '🎵 小藍龍音樂會', kinds: ['xylo', 'bell', 'dragon', 'confetti'], build() {
      return [mk('start', -6, 0, 2.6), mk('ramp', -5, 0, 2.55), mk('xylo', -4, 0, 2.05), mk('straight', -2, 0, 1.65), mk('bell', -2, 0, 1.62, 0, { n: 4 }), mk('straight', -1, 0, 1.6), mk('bell', -1, 0, 1.57, 0, { n: 7 }),
        mk('ramp', 0, 0, 1.55), mk('ramp', 1, 0, 1.05), mk('curveR', 2, 0, 0.55), mk('straight', 2, 1, 0.45, 1), mk('dragon', 2, 2, 0, 1), mk('domino', 3, 2, 0), mk('confetti', 4, 2, 0)];
    } },
    { id: 'ex2', name: '💥 連鎖大接力', kinds: ['switch', 'domino', 'pendulum', 'flag', 'cradle'], build() {
      return [mk('start', -6, -1, 2.0, 0, { n: 2 }), mk('ramp', -5, -1, 1.95), mk('switch', -4, -1, 1.45), mk('ramp', -4, 0, 1.3, 1), mk('ramp', -4, 1, 0.8, 1), mk('curveL', -4, 2, 0.3, 1),
        mk('ramp', -4, -2, 1.3, 3), mk('curveR', -4, -3, 0.8, 3), mk('ramp', -3, -3, 0.7), mk('cradle', -2, -3, 0.2), mk('straight', -1, -3, 0.15), mk('rest', -1, -3, 0.15), mk('straight', 0, -3, 0.1), mk('cup', 1, -3, -0.35),
        mk('pendulum', -3, 2, 0.2), mk('block', -2, 2, 0.25), mk('block', -1, 2, 0.25), mk('domino', -2, 2, 0.25), mk('domino', -1, 2, 0.25), mk('flag', 0, 2, 0)];
    } }
  ];

  // ════════════════════════════════════════════════════════════════════
  //  聲音
  // ════════════════════════════════════════════════════════════════════
  let ac = null, lastTick = 0;
  function actx() {
    if (window.PUPPY_SOUND_OFF) return null;
    try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function note(f, t0, dur, type, vol) {
    const a = actx(); if (!a) return;
    const o = a.createOscillator(), gg = a.createGain(), t = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.value = f;
    gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gg); gg.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SND = {
    place() { note(880, 0, 0.05, 'triangle', 0.07); },
    bad() { note(220, 0, 0.15, 'sawtooth', 0.05); },
    tick() { const n = performance.now(); if (n - lastTick < 30) return; lastTick = n; note(1600 + Math.random() * 800, 0, 0.035, 'square', 0.03); },
    xylo(n) { const f = NOTES[n] || 523; note(f, 0, 0.5, 'triangle', 0.18); note(f * 4, 0, 0.08, 'sine', 0.04); },
    bell(n) { const f = (NOTES[n] || 784) * 1.5; note(f, 0, 1.2, 'sine', 0.16); note(f * 2.76, 0, 0.5, 'sine', 0.04); },
    drum() { note(110, 0, 0.3, 'sine', 0.35); note(70, 0.02, 0.35, 'triangle', 0.2); },
    spring() { [300, 500, 800].forEach((f, i) => note(f, i * 0.04, 0.12, 'sine', 0.1)); },
    click() { note(1200, 0, 0.04, 'square', 0.05); },
    gate() { note(400, 0, 0.2, 'sawtooth', 0.05); note(600, 0.1, 0.2, 'sawtooth', 0.05); },
    cup() { note(988, 0, 0.12, 'triangle', 0.12); note(1319, 0.1, 0.25, 'triangle', 0.12); },
    whoosh() { note(240, 0, 0.18, 'triangle', 0.08); note(480, 0.05, 0.2, 'sine', 0.06); },
    pop() { note(150, 0, 0.15, 'sawtooth', 0.14); [1046, 1318, 1568, 2093].forEach((f, i) => note(f, 0.1 + i * 0.06, 0.25, 'triangle', 0.08)); },
    fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.13, 0.28, 'square', 0.06)); },
    gift() { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.07, 0.3, 'triangle', 0.1)); },
    dragon() { [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.12, 0.25, 'triangle', 0.12)); note(196, 0, 0.6, 'sine', 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.3, 'triangle', 0.14)); }
  };

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, g = null, T3 = null, raf = 0, homeWs = '', saveT = 0;
  const esc = s => (ctx ? ctx.esc(s) : String(s));
  function loadJs(f, name) {
    if (window[name]) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'), me = document.querySelector('script[src*="mech.js"]'); s.src = './' + f + ((me && me.src.match(/\?.*/)) || [''])[0]; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('載入失敗')); }; document.head.appendChild(s); });
  }
  const passed = id => !!(ctx && ctx.wins(id));
  const wsMissions = w => MISSIONS.filter(m => m.w === w);
  const wsDone = w => wsMissions(w).filter(m => passed(m.id)).length;
  function wsOpen(w) { const k = WORKSHOPS.findIndex(x => x.id === w); return k <= 0 || wsDone(WORKSHOPS[k - 1].id) >= 2; }
  // 自由創作可以用的零件：基本零件＋過關學會的
  function unlocked() {
    const set = {};
    ORDER.forEach(k => { if (P[k].base) set[k] = 1; });
    MISSIONS.forEach(m => { if (passed(m.id)) m.teach.forEach(k => { set[k] = 1; }); });
    return ORDER.filter(k => set[k]);
  }

  function homeHtml() {
    if (homeWs) return wsHtml(homeWs);
    const st = loadStore(), un = unlocked();
    const card = w => {
      const open = wsOpen(w.id), n = wsMissions(w.id).length, d = wsDone(w.id);
      return `<button class="mk-ws${open ? '' : ' lock'}" data-mk-ws="${w.id}" style="--c:${w.col}"><span class="mk-ws-ico">${open ? w.ico : '🔒'}</span><b>${w.name}</b><small>${w.sub}</small>
        <span class="mk-ws-bar"><i style="width:${Math.round(d / n * 100)}%"></i></span><span class="mk-ws-n">${open ? `過關 ${d}／${n}` : '前一個工坊過 2 關就打開'}</span></button>`;
    };
    const task = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<div class="pz-level${wins ? ' done' : ''} mk-task"><span class="pz-lv-top"><span class="pz-lv-name">${wins ? '✅ ' : '🎯 '}${esc(lv.short)}</span><span class="pz-lv-desc">${esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${wins ? '完成過了（再完成只有經驗值）' : left ? '自由創作的作品播放時會檢查' : '今天的獎勵領完了'}</span></div>`;
    };
    return `<h3 class="pz-h3">⚙️ 機關工坊（3D 設計＋物理）</h3>
      <p class="section-sub" style="margin-top:0;">把<b>斜坡、漏斗、骨牌、蹺蹺板、鐘擺、木琴、鈴鐺</b>…拼成一套<b>連鎖機關</b>，按「▶ 播放」看滾珠一路觸發下去！可以<b>放大、旋轉、從上面俯瞰</b>。每個工坊先用任務關學會零件，學會的零件就能在自由創作裡用。</p>
      <div class="mk-wss">${WORKSHOPS.map(card).join('')}${FUTURE.map(f => `<div class="mk-ws soon"><span class="mk-ws-ico">${f.ico}</span><b>${f.name}</b><small>${f.sub}</small><span class="mk-ws-n">即將推出</span></div>`).join('')}</div>
      <div class="mk-free">
        <b>🎨 自由創作</b><span class="section-sub">（可以用 ${un.length} 種零件，過更多任務關會變多）</span>
        <div class="dm-home-btns">
          <button class="btn btn-orange dm-big" data-mk-free="cur">🎨 ${st.cur.length ? '接著設計上次的作品' : '開始自由創作'}</button>
          <button class="btn btn-soft dm-big" data-mk-free="new">📄 新的空白場地</button>
        </div>
        <div class="dm-home-sec"><b>📂 我的作品（${st.slots.length}／${MAX_SLOTS}）：</b>${st.slots.length ? st.slots.map((s, k) => `<button class="btn btn-soft" data-mk-slot="${k}">${esc(s.n)}</button>`).join('') : '<span class="section-sub">還沒有存過作品。</span>'}</div>
        <div class="dm-home-sec"><b>💡 範例（可以照著改）：</b>${EXAMPLES.map(e => `<button class="btn btn-soft" data-mk-ex="${e.id}">${esc(e.name)}</button>`).join('')}</div>
      </div>
      <p class="section-sub" style="margin-bottom:4px;">🎯 自由創作小任務（自己設計或改過的作品才算，第一次完成有星星）：</p>
      <div class="pz-levels">${FREE_TASKS.map(task).join('')}</div>`;
  }
  function wsHtml(w) {
    const W = WORKSHOPS.find(x => x.id === w);
    const ms = wsMissions(w);
    const cards = ms.map((m, k) => {
      const done = passed(m.id), prev = k === 0 || passed(ms[k - 1].id) || done;
      return `<button class="pz-level${done ? ' done' : ''}${prev ? '' : ' mk-later'}" data-mk-m="${m.id}"><span class="pz-lv-top"><span class="pz-lv-name">${done ? '✅' : '第 ' + (k + 1) + ' 關'} ${esc(m.short)}</span><span class="pz-lv-desc">${esc(m.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${m.stars}　✨ ${m.xp} XP</span><span class="pz-lv-sub">${m.teach.length ? '學會：' + m.teach.map(t => P[t].ico + P[t].name).join('、') : '進階用法'}</span></button>`;
    }).join('');
    return `<h3 class="pz-h3">${W.ico} ${W.name}</h3>
      <p class="section-sub" style="margin-top:0;">${W.sub}。一關一關學會零件的用法，過關的零件就能在自由創作裡用。</p>
      <div class="pz-levels">${cards}</div>
      <div class="dm-home-btns"><button class="btn btn-soft" data-mk-back>⬅️ 回機關工坊</button></div>`;
  }
  function bindHome(el) {
    el.querySelectorAll('[data-mk-ws]').forEach(b => b.addEventListener('click', () => {
      if (!wsOpen(b.dataset.mkWs)) { try { ctx.petSay('🔒 先把前一個工坊過 2 關，這個工坊就會打開喔！'); } catch (e) { /* 忽略 */ } return; }
      homeWs = b.dataset.mkWs; el.innerHTML = homeHtml(); bindHome(el);
    }));
    el.querySelectorAll('[data-mk-back]').forEach(b => b.addEventListener('click', () => { homeWs = ''; el.innerHTML = homeHtml(); bindHome(el); }));
    el.querySelectorAll('[data-mk-m]').forEach(b => b.addEventListener('click', () => startMission(b.dataset.mkM)));
    el.querySelectorAll('[data-mk-free]').forEach(b => b.addEventListener('click', () => startFree(b.dataset.mkFree)));
    el.querySelectorAll('[data-mk-slot]').forEach(b => b.addEventListener('click', () => startFree('slot', +b.dataset.mkSlot)));
    el.querySelectorAll('[data-mk-ex]').forEach(b => b.addEventListener('click', () => startFree('ex', b.dataset.mkEx)));
  }

  function newGame(o) {
    g = Object.assign({ mode: 'free', m: null, parts: [], undo: [], tool: 'sel', sel: -1, run: null, slow: false, follow: true, name: '我的機關', slot: -1, fromEx: false, edits: 0, started: 0, panel: '', won: false, hint: 0 }, o);
    ctx.enter(api, g.m ? g.m.id : undefined);
    render();
  }
  function startMission(id) {
    const m = MISSIONS.find(x => x.id === id); if (!m) return;
    newGame({ mode: 'mission', m, parts: m.fix.map(p => Object.assign({}, p, { o: p.o ? Object.assign({}, p.o) : undefined })), name: m.short, tool: Object.keys(m.inv)[0] });
  }
  function startFree(kind, arg) {
    const st = loadStore();
    if (kind === 'new') newGame({ parts: [], name: '我的機關' });
    else if (kind === 'cur') newGame({ parts: unpack(st.cur), name: st.curName || '我的機關', slot: st.curSlot });
    else if (kind === 'slot') { const s = st.slots[arg]; if (s) newGame({ parts: unpack(s.i), name: s.n, slot: arg }); }
    else if (kind === 'ex') { const e = EXAMPLES.find(x => x.id === arg); if (e) newGame({ parts: e.build(), name: e.name.replace(/^\S+\s/, '') + '（範例）', fromEx: true }); }
    else if (kind === 'parts') newGame({ parts: arg.parts, name: arg.name });
  }
  // 現在可以用的零件（任務：題目給的；自由：學會的）
  function toolList() {
    if (g.mode === 'mission') return Object.keys(g.m.inv);
    return unlocked();
  }
  function invLeft(t) {
    if (g.mode !== 'mission') return Infinity;
    return (g.m.inv[t] || 0) - g.parts.filter(p => !p.lock && p.t === t).length;
  }

  function playHtml() {
    const m = g.m, run = !!g.run;
    const goals = m ? goalText(m).map(s => `<span class="mk-goal">${s}</span>`).join('') : '';
    const tools = toolList().map(t => `<button class="btn btn-soft dm-tool mk-tool" data-tool="${t}" title="${esc(P[t].name)}">${P[t].ico}<small>${esc(P[t].name)}</small><i class="mk-cnt" data-cnt="${t}"></i></button>`).join('');
    return `<div class="card-box pz-play dm-play mk-play">
      <div class="pz-top"><b class="pz-title">${m ? '⚙️ ' + esc(m.short) : '🎨 ' + esc(g.name)}</b><span class="pz-stat" id="mkCount"></span><button class="btn btn-soft pz-quit" id="mkQuit">🏠 回機關工坊</button></div>
      ${m ? `<div class="mk-goals">🎯 目標：${goals}</div>` : ''}
      <div class="pz-msg" id="mkMsg"></div>
      <div class="dm-stage mk-stage" id="mkStage"><canvas id="mkCanvas"></canvas>
        <div class="dm-cam mk-cam">
          <button class="btn btn-soft" data-cam="in" title="放大">＋</button><button class="btn btn-soft" data-cam="out" title="縮小">－</button>
          <button class="btn btn-soft" data-cam="l" title="往左轉">⟲</button><button class="btn btn-soft" data-cam="r" title="往右轉">⟳</button>
          <button class="btn btn-soft" data-cam="top" title="從上面俯瞰">🦅</button><button class="btn btn-soft" data-cam="tilt" title="斜斜看">📐</button>
          <button class="btn btn-soft" data-cam="fit" title="看全部">🏠</button><button class="btn btn-soft" data-cam="follow" id="mkFollow" title="播放時鏡頭跟著球">🎥</button>
        </div>
        <div class="dm-load" id="mkLoad">3D 工坊準備中…</div></div>
      <div id="mkEdit" ${run ? 'hidden' : ''}>
        <div class="dm-row dm-tools mk-tools"><button class="btn btn-soft dm-tool" data-tool="sel" title="選取、移動">👆<small>選取</small></button>${tools}</div>
        <div class="dm-row mk-selrow" id="mkSel" hidden></div>
        <div class="dm-row">
          <button class="btn btn-orange dm-go" id="mkGo">▶ 播放</button>
          <button class="btn btn-soft" id="mkUndo">↶ 復原</button>
          ${m ? `<button class="btn btn-soft" id="mkHint">💡 提示</button>${window.PuppyAnswer ? window.PuppyAnswer.btn('mkAns', '📖 解答示範') : ''}<button class="btn btn-soft" id="mkReset">🔄 重來</button>`
    : '<button class="btn btn-soft" id="mkClear">🗑️ 全部清掉</button><button class="btn btn-soft" id="mkSave">💾 存檔</button><button class="btn btn-soft" id="mkCode">🔗 作品碼</button>'}
        </div>
      </div>
      <div id="mkRun" class="dm-row" ${run ? '' : 'hidden'}>
        <button class="btn btn-soft" id="mkSlow">🐢 慢動作</button>
        <button class="btn btn-orange" id="mkStop">⏹ 停下來，回去設計</button>
      </div>
      <p class="section-sub mk-help">🖱️ 拖空白處＝轉鏡頭　滾輪／兩指捏＝放大縮小　右鍵拖／兩指拖＝移動畫面　點兩下＝放大那裡</p>
      <div class="dm-panel" id="mkPanel" hidden></div>
      <div class="pz-result" id="mkResult" hidden></div>
    </div>`;
  }
  function say(h) { const el = ctx.pane && ctx.pane.querySelector('#mkMsg'); if (el) el.innerHTML = h; }
  function tipFor(t) {
    if (t === 'sel') return '👆 <b>點零件</b>可以轉向、升高降低、刪除；<b>按住零件拖</b>可以搬家。';
    const p = P[t]; return `${p.ico} <b>${esc(p.name)}</b>：${esc(p.tip)}<br><span class="mk-sub">點一格就放上去；放在軌道出口旁邊會自動接好。</span>`;
  }
  function paintUi() {
    const R = ctx.pane; if (!R || !g) return;
    const run = !!g.run;
    R.querySelector('#mkEdit').hidden = run; R.querySelector('#mkRun').hidden = !run;
    const c = R.querySelector('#mkCount'); if (c) c.textContent = g.mode === 'mission' ? '' : `⚙️ ${g.parts.length}／${MAX_PARTS}`;
    R.querySelectorAll('.dm-tool').forEach(b => b.classList.toggle('on', b.dataset.tool === g.tool));
    R.querySelectorAll('[data-cnt]').forEach(i => { const n = invLeft(i.dataset.cnt); i.textContent = n === Infinity ? '' : '×' + n; i.closest('.dm-tool').classList.toggle('mk-empty', n <= 0); });
    const u = R.querySelector('#mkUndo'); if (u) u.disabled = !g.undo.length;
    const sl = R.querySelector('#mkSlow'); if (sl) sl.classList.toggle('on', g.slow);
    const fo = R.querySelector('#mkFollow'); if (fo) fo.classList.toggle('on', g.follow);
    const sel = R.querySelector('#mkSel');
    const p = g.sel >= 0 ? g.parts[g.sel] : null;
    if (!p || run) { sel.hidden = true; sel.innerHTML = ''; }
    else {
      sel.hidden = false;
      const def = P[p.t];
      const opts = Object.keys(def.opts || {}).map(k => { const d = def.opts[k], v = opt(p, k); return `<button class="btn btn-soft" data-opt="${k}">${esc(d.name)}：${esc(d.label ? d.label(v) : String(v))} 🔁</button>`; }).join('');
      sel.innerHTML = p.lock ? `<span class="mk-selname">🔒 ${def.ico} ${esc(def.name)}（題目的零件，不能動）</span>`
        : `<span class="mk-selname">${def.ico} ${esc(def.name)}</span><button class="btn btn-soft" data-sel="rot">⟳ 轉向</button><button class="btn btn-soft" data-sel="up">▲ 升高</button><button class="btn btn-soft" data-sel="dn">▼ 降低</button><span class="mk-h">高度 ${p.y.toFixed(2)}</span>${opts}<button class="btn btn-soft" data-sel="del">🗑️ 刪除</button>`;
      sel.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => selOp(b.dataset.sel)));
      sel.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => selOpt(b.dataset.opt)));
    }
  }
  function render() {
    const R = ctx.pane; if (!R || !g) return;
    stopLoop();
    R.innerHTML = playHtml();
    R.querySelector('#mkQuit').addEventListener('click', quit);
    R.querySelectorAll('.dm-tool').forEach(b => b.addEventListener('click', () => { g.tool = b.dataset.tool; say(tipFor(g.tool)); paintUi(); }));
    R.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => camBtn(b.dataset.cam)));
    R.querySelector('#mkGo').addEventListener('click', go);
    R.querySelector('#mkUndo').addEventListener('click', undo);
    R.querySelector('#mkStop').addEventListener('click', stopRun);
    R.querySelector('#mkSlow').addEventListener('click', () => { g.slow = !g.slow; paintUi(); });
    const on = (id, f) => { const b = R.querySelector(id); if (b) b.addEventListener('click', f); };
    on('#mkHint', hint); on('#mkAns', answer); on('#mkReset', () => { if (g.run) return; pushUndo(); g.parts = g.parts.filter(p => p.lock); g.sel = -1; edited(); rebuild(); say('🔄 拿掉你放的零件了，重新來一次！'); });
    on('#mkClear', () => panel('clear')); on('#mkSave', () => panel('save')); on('#mkCode', () => panel('code'));
    if (g.m) say(`<b>${esc(g.m.desc)}</b>　💡 ${esc(g.m.tip)}`); else say(tipFor(g.tool));
    paintUi();
    init3d();
    ctx.focus();
  }
  function panel(kind) {
    const box = ctx.pane.querySelector('#mkPanel'); if (!box) return;
    if (g.panel === kind) { g.panel = ''; box.hidden = true; return; }
    g.panel = kind; box.hidden = false;
    if (kind === 'clear') {
      box.innerHTML = '<b>確定要把場地上的零件全部清掉嗎？</b> <button class="btn btn-orange" id="mkClrY">清掉</button> <button class="btn btn-soft" id="mkClrN">不要</button>';
      box.querySelector('#mkClrY').addEventListener('click', () => { pushUndo(); g.parts = []; g.sel = -1; edited(); rebuild(); closePanel(); });
      box.querySelector('#mkClrN').addEventListener('click', closePanel);
    } else if (kind === 'save') {
      const st = loadStore();
      box.innerHTML = `<label>作品名稱：<input id="mkName" maxlength="20" value="${esc(g.name)}"></label>
        <div class="dm-slots">${g.slot >= 0 && st.slots[g.slot] ? `<button class="btn btn-orange" id="mkSaveCur">💾 存回「${esc(st.slots[g.slot].n)}」</button>` : ''}
        ${st.slots.length < MAX_SLOTS ? '<button class="btn btn-soft" id="mkSaveNew">➕ 存成新作品</button>' : '<span class="section-sub">作品已經存滿 12 個了，先刪掉一個。</span>'}</div>
        <div class="dm-slots">${st.slots.map((s, k) => `<div class="dm-slot">📁 ${esc(s.n)} <button class="btn btn-soft" data-del="${k}">刪掉</button></div>`).join('')}</div>`;
      const nm = () => (box.querySelector('#mkName').value || '我的機關').trim().slice(0, 20);
      const sc = box.querySelector('#mkSaveCur'); if (sc) sc.addEventListener('click', () => saveSlot(g.slot, nm()));
      const sn = box.querySelector('#mkSaveNew'); if (sn) sn.addEventListener('click', () => saveSlot(-1, nm()));
      box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { const s2 = loadStore(); const k = +b.dataset.del; s2.slots.splice(k, 1); if (g.slot === k) g.slot = -1; else if (g.slot > k) g.slot--; s2.curSlot = g.slot; saveStore(s2); g.panel = ''; panel('save'); }));
    } else if (kind === 'code') {
      box.innerHTML = `<b>🔗 作品碼</b>：複製給同學，同學貼在下面按「讀取」就能玩你的機關。
        <textarea id="mkCodeOut" rows="3" readonly>${esc(toCode(g.parts, g.name))}</textarea>
        <button class="btn btn-soft" id="mkCopy">📋 複製</button>
        <textarea id="mkCodeIn" rows="2" placeholder="把同學的作品碼貼在這裡（MK1: 開頭）"></textarea>
        <button class="btn btn-orange" id="mkLoadCode">📥 讀取</button>`;
      box.querySelector('#mkCopy').addEventListener('click', () => { const t = box.querySelector('#mkCodeOut'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { try { document.execCommand('copy'); } catch (e2) { /* 忽略 */ } } say('📋 作品碼複製好了！'); });
      box.querySelector('#mkLoadCode').addEventListener('click', () => {
        const r = fromCode(box.querySelector('#mkCodeIn').value);
        if (!r) { SND.bad(); say('😅 這個作品碼讀不出來，檢查有沒有複製完整（要 MK1: 開頭）。'); return; }
        const okParts = r.parts.filter(p => unlocked().indexOf(p.t) >= 0);
        pushUndo(); g.parts = okParts; g.name = r.name; g.slot = -1; g.sel = -1; edited(); rebuild(); closePanel();
        say(`📥 讀到「${esc(r.name)}」！` + (okParts.length < r.parts.length ? `（有 ${r.parts.length - okParts.length} 個零件你還沒學會，先拿掉了）` : ''));
      });
    }
  }
  function closePanel() { g.panel = ''; const b = ctx.pane && ctx.pane.querySelector('#mkPanel'); if (b) b.hidden = true; }
  function saveSlot(k, name) {
    const st = loadStore(), item = { n: name, i: pack(g.parts) };
    if (k >= 0 && st.slots[k]) st.slots[k] = item; else { st.slots.push(item); k = st.slots.length - 1; }
    g.slot = k; g.name = name; st.cur = item.i; st.curName = name; st.curSlot = k; saveStore(st);
    const t = ctx.pane.querySelector('.pz-title'); if (t) t.textContent = '🎨 ' + name;
    closePanel(); SND.place(); say(`💾 存好了：「${esc(name)}」`);
  }
  function autosave() {
    if (!g || g.mode !== 'free') return;
    clearTimeout(saveT);
    saveT = setTimeout(() => { if (!g) return; const st = loadStore(); st.cur = pack(g.parts); st.curName = g.name; st.curSlot = g.slot; saveStore(st); }, 300);
  }
  function pushUndo() { g.undo.push(JSON.stringify(g.parts)); if (g.undo.length > 60) g.undo.shift(); }
  function edited() { g.edits++; g.fromEx = false; autosave(); paintUi(); }
  function undo() { if (!g || g.run || !g.undo.length) return; g.parts = JSON.parse(g.undo.pop()); g.sel = -1; g.edits++; autosave(); paintUi(); rebuild(); }

  // ── 放零件、選取 ──
  function placeTool(t, x, z) {
    if (invLeft(t) <= 0) { SND.bad(); say(`${P[t].ico} ${esc(P[t].name)}用完了。可以點選放好的零件來搬家或刪除。`); return; }
    if (g.parts.length >= MAX_PARTS) { SND.bad(); say('零件太多了（最多 ' + MAX_PARTS + ' 個）。'); return; }
    const p = placeAt(g.parts, t, x, z);
    if (!inField(p)) { SND.bad(); say('這裡放不下（超出場地了）。換個位置或轉個方向試試。'); return; }
    pushUndo();
    g.parts.push(p); g.sel = g.parts.length - 1;
    SND.place(); edited(); rebuild();
    const sn = snapTo(g.parts.slice(0, -1), t, x, z);
    say(sn && ['cup', 'block', 'gift', 'flag', 'confetti', 'dragon', 'drum', 'lever'].indexOf(t) < 0 ? `✨ ${P[t].ico} 自動接在軌道後面了！` : `${P[t].ico} 放好了。要調整就用下面的「⟳ 轉向」「▲ 升高」「▼ 降低」。`);
  }
  function selOp(k) {
    const p = g.parts[g.sel]; if (!p || p.lock || g.run) return;
    pushUndo();
    if (k === 'rot') { const r0 = p.r; p.r = (p.r + 1) % 4; if (!inField(p)) { p.r = r0; g.undo.pop(); SND.bad(); say('轉了會超出場地。'); return; } }
    else if (k === 'up') p.y = r2(Math.min(8, p.y + 0.5));
    else if (k === 'dn') p.y = r2(Math.max(-0.5, p.y - 0.5));
    else if (k === 'del') { g.parts.splice(g.sel, 1); g.sel = -1; }
    SND.click(); edited(); rebuild();
  }
  function selOpt(k) {
    const p = g.parts[g.sel]; if (!p || p.lock || g.run) return;
    const d = P[p.t].opts[k], i = d.vals.indexOf(opt(p, k));
    pushUndo(); p.o = p.o || {}; p.o[k] = d.vals[(i + 1) % d.vals.length];
    if (p.t === 'bell') SND.bell(p.o.n);
    else SND.click();
    edited(); rebuild();
  }
  // 💡 提示：把下一個要放的零件位置標出來
  function hint() {
    if (!g || g.run || !g.m) return;
    const sol = buildSol(g.m).slice(g.m.fix.length);
    const mine = g.parts.filter(p => !p.lock);
    const miss = sol.find(s => !mine.some(p => p.t === s.t && p.x === s.x && p.z === s.z && p.r === s.r && Math.abs(p.y - s.y) < 0.06 && JSON.stringify(p.o || {}) === JSON.stringify(s.o || {})));
    if (!miss) { say('💡 零件都放對位置了，按「▶ 播放」試試看！'); return; }
    g.hint = { x: miss.x, z: miss.z, t: miss.t, until: performance.now() + 6000 };
    const pos = P[miss.t];
    say(`💡 試試把 ${pos.ico} <b>${esc(pos.name)}</b> 放在閃黃光的那一格${miss.o && miss.o.sh ? '（形狀改成「' + ['', '左轉', '右轉'][miss.o.sh] + '」）' : ''}。`);
    if (T3) T3.dirty = true;
  }
  function answer() {
    if (!g || g.run || !g.m || !window.PuppyAnswer) return;
    window.PuppyAnswer.used(); g.peek = true;
    pushUndo(); g.parts = buildSol(g.m); g.sel = -1; edited(); rebuild();
    say('📖 解答的零件擺好了，看看機關怎麼動！');
    go();
  }

  // ════════════════════════════════════════════════════════════════════
  //  播放
  // ════════════════════════════════════════════════════════════════════
  function go() {
    if (!g || g.run) return;
    if (!window.CANNON) { say('物理元件還在載入，等一下再按一次。'); return; }
    if (!g.parts.some(p => p.t === 'start' || p.t === 'rest')) { SND.bad(); say('場地上還沒有球！先放一個 🔴 放球台。'); return; }
    closePanel();
    if (!g.started) g.started = Date.now();
    g.run = { sim: makeSim(g.parts), acc: 0, won: false, ended: false, seen: 0 };
    g.sel = -1; g.won = false;
    const res = ctx.pane.querySelector('#mkResult'); if (res) res.hidden = true;
    say('▶ 播放中…');
    paintUi(); syncDyn(); if (T3) { showSel(); T3.hover.visible = false; T3.dirty = true; }
  }
  function stopRun() {
    if (!g || !g.run) return;
    const owed = winDue(g.run.won, g.run.shown, 0, true);   // 已經成功、還沒跳出過關就按停：一樣算過關
    g.run = null; resetDyn(); paintUi();
    if (owed) { say('🎉 成功了！'); missionWin(); return; }
    say(g.m ? `<b>${esc(g.m.desc)}</b>　💡 ${esc(g.m.tip)}` : tipFor(g.tool));
  }
  // 達標後先讓學生看 1.6 秒機關，再跳出過關。
  // v3.108.3：骨牌倒完全部靜止時模擬大約 1.5 秒就結束，時間不會再往前走，所以「模擬結束了」也要跳出過關（學生回報：骨牌轉彎寫成功了卻沒有過關）
  const winDue = (won, shown, since, done) => !!won && !shown && (since > 1.6 || !!done);
  function stepRun(dt) {
    const R = g.run, sim = R.sim;
    if (R.ended) return;
    R.acc += Math.min(0.05, dt) * (g.slow ? 0.3 : 1);
    let n = 0;
    while (R.acc >= DT && n < 10 && !sim.done) { stepSim(sim); R.acc -= DT; n++; }
    // 事件：聲音、特效
    for (; R.seen < sim.ev.length; R.seen++) fxEvent(sim.ev[R.seen]);
    syncDyn();
    if (g.m && !R.won && goalMet(g.m, summary(sim))) { R.won = true; R.wonAt = sim.t; SND.win(); say('🎉 成功了！'); }
    if (winDue(R.won, R.shown, sim.t - R.wonAt, sim.done)) { R.shown = true; missionWin(); }
    if (sim.done && !R.ended) { R.ended = true; endRun(); }
  }
  function endRun() {
    const r = summary(g.run.sim);
    if (g.m) {
      if (!g.run.won) say(`這次沒有成功。${failHint(r)}　按「⏹ 停下來，回去設計」調整一下再試！`);
      return;
    }
    const kinds = r.kindList.map(k => P[k] ? P[k].ico : '').join('');
    let msg = `播放完畢！用到 ${r.kinds} 種會動的零件 ${kinds}` + (r.notes ? `，彈了 ${r.notes} 個音` : '') + (r.fallen ? `，倒了 ${r.fallen}／${r.doms} 張骨牌` : '') + '。';
    const got = [];
    if (!g.fromEx) FREE_TASKS.forEach(lv => { if (lv.need(r) && ctx.dayLeft(lv) > 0) got.push({ lv, res: ctx.grant(lv, Math.max(1, Math.round((Date.now() - g.started) / 1000)), g.edits) }); });
    else if (FREE_TASKS.some(lv => lv.need(r))) msg += '（範例不算小任務，改一改變成你自己的作品吧！）';
    say(msg);
    if (got.length) showResult(got.map(({ lv, res }) => resultHtml('🎯 完成小任務「' + lv.short + '」！', res)).join(''), [['好的', null]]);
  }
  function failHint(r) {
    const gl = g.m.goal;
    if ((gl.cup || gl.cupsAll) && !r.cupBalls) return '球沒有進杯子：看看軌道有沒有接好、高度對不對。';
    if (gl.fallAll && r.fallen < r.doms) return `骨牌倒了 ${r.fallen}／${r.doms} 張：中間是不是空太遠？`;
    if (gl.notes && r.notes < gl.notes) return `只彈到 ${r.notes} 個音。`;
    return '再想想看零件要放在哪裡。';
  }
  function resultHtml(title, res) {
    return `<div class="pz-win">${esc(title)}</div><div class="ty-result-grid"><div><b>${res.stars ? '+' + res.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${res.xp ? '+' + res.xp : '—'}</b><span>經驗值</span></div></div>${res.note ? `<p class="ty-note">${esc(res.note)}</p>` : ''}`;
  }
  function showResult(html, btns) {
    const box = ctx.pane.querySelector('#mkResult'); if (!box) return;
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.mk-play')); } catch (e) { /* 忽略 */ }
    box.hidden = false;
    box.innerHTML = html + '<div class="pz-result-btns">' + btns.map((b, k) => `<button class="btn ${k === 0 ? 'btn-orange' : 'btn-soft'}" data-rb="${k}">${esc(b[0])}</button>`).join('') + '</div>';
    box.querySelectorAll('[data-rb]').forEach(b => b.addEventListener('click', () => { box.hidden = true; const f = btns[+b.dataset.rb][1]; if (f) f(); }));
    try { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }   // 過關框在場地下面，螢幕矮時捲過去
  }
  function missionWin() {
    const m = g.m;
    const res = ctx.grant(m, Math.max(1, Math.round((Date.now() - g.started) / 1000)), g.edits);
    const ms = wsMissions(m.w), k = ms.indexOf(m), next = ms[k + 1];
    const taught = m.teach.length ? `<p class="mk-learn">🎓 學會了：${m.teach.map(t => P[t].ico + ' ' + P[t].name).join('、')}（自由創作可以用了）</p>` : '';
    const btns = [];
    if (next) btns.push(['➡️ 下一關：' + next.short, () => startMission(next.id)]);
    else btns.push(['🏠 回工坊', quit]);
    btns.push(['🔁 再看一次', () => { stopRun(); go(); }]);
    btns.push(['✏️ 回去改', stopRun]);
    showResult(resultHtml('🎉 過關！「' + m.short + '」', res) + taught + (!next ? `<p class="mk-learn">🏆 ${esc(WORKSHOPS.find(w => w.id === m.w).name)}全部過關了！</p>` : ''), btns);
  }
  function fxEvent(e) {
    const p = e.i >= 0 ? g.parts[e.i] : null;
    switch (e.k) {
      case 'note': SND.xylo(e.n); flashBar(e.i, e.bar); break;
      case 'bell': SND.bell(e.n); swing(e.i); break;
      case 'drum': SND.drum(); squash(e.i); break;
      case 'spring': SND.spring(); squash(e.i); break;
      case 'button': SND.click(); break;
      case 'gate': SND.gate(); break;
      case 'switch': SND.click(); break;
      case 'cradle': SND.click(); break;
      case 'lever': SND.whoosh(); break;
      case 'pendulum': SND.whoosh(); break;
      case 'domino': SND.tick(); break;
      case 'cup': SND.cup(); if (p) burst(p.x, p.y + 0.5, p.z, 40, 2, ['#ffd43b', '#69db7c', '#4dabf7'], true); break;
      case 'funnel': break;
      case 'flag': SND.fanfare(); break;
      case 'gift': SND.gift(); if (p) burst(p.x, p.y + 0.6, p.z, 80, 2.6, ['#ffd43b', '#f783ac', '#ffffff'], true); break;
      case 'confetti': SND.pop(); if (p) { const [dx, dz] = rotXZ(0.6, 0, p.r); burst(p.x + dx * 0.3, p.y + 0.5, p.z + dz * 0.3, 260, 4.2, ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac'], true); } break;
      case 'dragon': SND.dragon(); if (p) burst(p.x, p.y + 1, p.z, 200, 3.4, ['#4dabf7', '#74c0fc', '#ffd43b', '#ffffff'], true); try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.mk-stage')); } catch (er) { /* 忽略 */ } break;
      default: break;
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  3D（three.js）
  // ════════════════════════════════════════════════════════════════════
  const MATC = { track: '#f5b971', rail: '#e8590c', start: '#ff6b6b', cup: '#4dabf7', block: '#c8935a', funnel: '#b197fc', rim: '#7950f2', switch: '#38d9a9',
    glass: '#a5d8ff', frame: '#868e96', peg: '#495057', spring: '#f783ac', drumside: '#e03131', drumtop: '#fff3bf', pole: '#ced4da', gift: '#f06595', stage: '#748ffc', xylo: '#ffe8a3' };
  async function init3d() {
    const stage = ctx.pane.querySelector('#mkStage'), load = ctx.pane.querySelector('#mkLoad');
    try { await Promise.all([loadJs('three.min.js', 'THREE'), loadJs('cannon.min.js', 'CANNON')]); } catch (e) { if (load) load.textContent = '3D 元件載入失敗，請確認網路後再試一次。'; return; }
    if (!g || !stage || !stage.isConnected) return;
    const THREE = window.THREE, cv = stage.querySelector('#mkCanvas');
    let R;
    try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { if (load) load.textContent = '這台裝置不能顯示 3D 畫面（WebGL），沒辦法玩機關工坊。'; return; }
    if (load) load.style.display = 'none';
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    const S = new THREE.Scene();
    S.background = new THREE.Color('#e3f2ff');
    S.fog = new THREE.Fog('#e3f2ff', 30, 70);
    const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    S.add(new THREE.HemisphereLight('#ffffff', '#c3dba8', 0.9));
    const sun = new THREE.DirectionalLight('#fff6e0', 0.75);
    sun.position.set(-7, 16, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 45 });
    sun.shadow.bias = -0.0006; S.add(sun);
    // 場地：每格一個淡淡的方格
    const tc = document.createElement('canvas'); tc.width = tc.height = 128;
    const tx = tc.getContext('2d');
    tx.fillStyle = '#eef8e6'; tx.fillRect(0, 0, 128, 128); tx.strokeStyle = '#cfe5c2'; tx.lineWidth = 4; tx.strokeRect(2, 2, 124, 124);
    tx.fillStyle = '#dcedd1'; tx.beginPath(); tx.arc(64, 64, 5, 0, Math.PI * 2); tx.fill();
    const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(FW, FD);
    const cxF = (X0 + X1) / 2, czF = (Z0 + Z1) / 2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(cxF, 0, czF); floor.receiveShadow = true; S.add(floor);
    const rimM = new THREE.MeshStandardMaterial({ color: '#f4c28b', roughness: 0.7 });
    [[cxF, Z0 - 0.6, FW + 1.2, 0.2], [cxF, Z1 + 0.6, FW + 1.2, 0.2], [X0 - 0.6, czF, 0.2, FD], [X1 + 0.6, czF, 0.2, FD]].forEach(([x, z, w, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), rimM); m.position.set(x, 0.25, z); m.castShadow = m.receiveShadow = true; S.add(m);
    });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: '#d3e9f8' }));
    under.rotation.x = -Math.PI / 2; under.position.y = -0.05; S.add(under);
    const partsG = new THREE.Group(), dynG = new THREE.Group(), ballG = new THREE.Group(); S.add(partsG); S.add(dynG); S.add(ballG);
    const mats = {};
    Object.keys(MATC).forEach(k => { mats[k] = new THREE.MeshStandardMaterial({ color: MATC[k], roughness: 0.55, metalness: k === 'frame' || k === 'peg' || k === 'pole' ? 0.35 : 0.05, transparent: k === 'glass', opacity: k === 'glass' ? 0.28 : 1, depthWrite: k !== 'glass' }); });
    mats.lock = new THREE.MeshStandardMaterial({ color: '#dee2e6', roughness: 0.8 });
    const ballM = new THREE.MeshStandardMaterial({ color: '#ff6b6b', roughness: 0.25, metalness: 0.3 });
    const ballG0 = new THREE.SphereGeometry(BR, 20, 14);
    // 特效粒子
    const NP = 1200, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP);
    for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -50;
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, depthWrite: false }));
    pts.frustumCulled = false; S.add(pts);
    // 游標格、提示格、選取框
    const hover = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), new THREE.MeshBasicMaterial({ color: '#40c057', transparent: true, opacity: 0.35, depthWrite: false }));
    hover.rotation.x = -Math.PI / 2; hover.visible = false; S.add(hover);
    const hintM = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), new THREE.MeshBasicMaterial({ color: '#fcc419', transparent: true, opacity: 0.6, depthWrite: false }));
    hintM.rotation.x = -Math.PI / 2; hintM.visible = false; S.add(hintM);
    const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#fd7e14' }));
    selBox.visible = false; S.add(selBox);
    T3 = { THREE, R, S, cam, cv, stage, floor, partsG, dynG, ballG, mats, ballM, ballG0, pts, pGeo, pPos, pCol, pVel, pLife, pNext: 0, hover, hintM, selBox,
      c: { tx: 0, ty: 0.3, tz: 0, yaw: 0.5, pitch: 0.95, dist: 16 }, t: { tx: 0, ty: 0.3, tz: 0, yaw: 0.5, pitch: 0.95, dist: 16 }, dyn: [], domM: [], runBalls: [], anim: [], last: performance.now(), dirty: true };
    fitView(true);
    rebuild();
    resize();
    bindPointer(cv);
    T3.ro = window.ResizeObserver ? new ResizeObserver(() => resize()) : null;
    if (T3.ro) T3.ro.observe(stage);
    loop();
  }
  function dispose3d() {
    stopLoop();
    if (!T3) return;
    try {
      if (T3.ro) T3.ro.disconnect();
      T3.S.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
      T3.R.dispose(); try { T3.R.forceContextLoss(); } catch (e) { /* 忽略 */ }
    } catch (e) { /* 忽略 */ }
    T3 = null;
  }
  function resize() {
    if (!T3) return;
    const w = Math.max(200, T3.stage.clientWidth), h = Math.round(Math.max(320, Math.min(window.innerHeight * 0.64, w * 0.68)));
    T3.stage.style.height = h + 'px';
    T3.R.setSize(w, h, false); T3.cv.style.width = w + 'px'; T3.cv.style.height = h + 'px';
    T3.cam.aspect = w / h; T3.cam.updateProjectionMatrix(); T3.dirty = true;
  }
  // ── 鏡頭 ──
  function fitView(now) {
    if (!T3 || !g) return;
    let x0 = -4, x1 = 3, z0 = -3, z1 = 3;
    if (g.parts.length) {
      const cs = []; g.parts.forEach(p => cellsOf(p).forEach(c => cs.push(c)));
      x0 = Math.min(...cs.map(c => c[0])) - 1; x1 = Math.max(...cs.map(c => c[0])) + 1;
      z0 = Math.min(...cs.map(c => c[1])) - 1; z1 = Math.max(...cs.map(c => c[1])) + 1;
    }
    const t = T3.t; t.tx = (x0 + x1) / 2; t.tz = (z0 + z1) / 2;
    t.ty = g.parts.length ? clamp(g.parts.reduce((a, p) => a + Math.max(0, p.y), 0) / g.parts.length * 0.6, 0.2, 1.5) : 0.3;
    const span = Math.max(x1 - x0, (z1 - z0) * (T3.cam.aspect || 1.5));
    t.dist = clamp(span * 1.05 + 3, 7, 30);
    if (now) Object.assign(T3.c, t);
  }
  function camBtn(k) {
    if (!T3) return;
    const t = T3.t;
    if (k === 'in') t.dist = Math.max(3, t.dist * 0.8);
    else if (k === 'out') t.dist = Math.min(40, t.dist * 1.25);
    else if (k === 'l') t.yaw -= Math.PI / 4;
    else if (k === 'r') t.yaw += Math.PI / 4;
    else if (k === 'top') { t.pitch = 1.5; say('🦅 俯瞰：從正上方往下看，最好排軌道。'); }
    else if (k === 'tilt') { t.pitch = 0.75; say('📐 斜看：看得出高低和立體的樣子。'); }
    else if (k === 'fit') fitView();
    else if (k === 'follow') { g.follow = !g.follow; paintUi(); say(g.follow ? '🎥 播放時鏡頭會跟著球跑。' : '🎥 鏡頭不跟球了，可以自己轉。'); }
    T3.dirty = true;
  }
  function placeCam() {
    const c = T3.c, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    T3.cam.position.set(c.tx + c.dist * cp * Math.sin(c.yaw), c.dist * sp + (c.ty || 0.3), c.tz + c.dist * cp * Math.cos(c.yaw));
    T3.cam.lookAt(c.tx, c.ty || 0.3, c.tz);
  }

  // ── 零件的樣子 ──
  function geoOfShape(s) {
    const THREE = T3.THREE;
    let geo;
    if (s.k === 'box') geo = new THREE.BoxGeometry(s.h[0] * 2, s.h[1] * 2, s.h[2] * 2);
    else geo = new THREE.SphereGeometry(s.r, 10, 8);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.yaw || 0, s.pitch || 0, 'YZX'));
    m.compose(new THREE.Vector3(s.c[0], s.c[1], s.c[2]), q, new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    return geo.index ? geo.toNonIndexed() : geo;
  }
  function mergeGeos(list) {
    const THREE = T3.THREE;
    let n = 0; list.forEach(gm => { n += gm.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    list.forEach(gm => { pos.set(gm.attributes.position.array, o * 3); nor.set(gm.attributes.normal.array, o * 3); o += gm.attributes.position.count; gm.dispose(); });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  function meshFromShapes(shapes, lock, pi) {
    const THREE = T3.THREE, grp = new THREE.Group(), by = {};
    shapes.forEach(s => { (by[s.m] = by[s.m] || []).push(geoOfShape(s)); });
    Object.keys(by).forEach(k => {
      const mt = lock && k !== 'glass' && k !== 'rail' ? lockMat(k) : (T3.mats[k] || T3.mats.track);
      const m = new THREE.Mesh(mergeGeos(by[k]), mt); m.castShadow = k !== 'glass'; m.receiveShadow = true; m.userData.pi = pi; grp.add(m);
    });
    return grp;
  }
  // 題目固定的零件：顏色淡一點、偏灰
  function lockMat(k) {
    const key = 'L_' + k; if (T3.mats[key]) return T3.mats[key];
    const c = new T3.THREE.Color(MATC[k] || '#cccccc'); c.lerp(new T3.THREE.Color('#bfc7cf'), 0.35);
    return (T3.mats[key] = new T3.THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  }
  function mat(color, extra) { return new T3.THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.45 }, extra || {})); }
  function addMesh(grp, geo, m, x, y, z, pi) { const o = new T3.THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (pi !== undefined) o.userData.pi = pi; grp.add(o); return o; }
  function rebuild() {
    if (!T3 || !g) return;
    const THREE = T3.THREE;
    [T3.partsG, T3.dynG].forEach(G => { while (G.children.length) { const c = G.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } });
    clearRunBalls();
    T3.dyn = []; T3.domM = [];
    g.parts.forEach((p, i) => {
      const def = P[p.t];
      const grp = new THREE.Group(); grp.position.set(p.x, p.y, p.z); grp.rotation.y = yawOf(p.r); grp.userData.pi = i;
      const shapes = def.shapes(p).concat(def.bouncy || []);
      if (p.t !== 'drum') grp.add(meshFromShapes(shapes, p.lock, i));
      const d = { grp, p, i };
      decorate(p, i, grp, d);
      T3.partsG.add(grp);
      // 架高的零件：下面加柱子
      if (p.y > 0.15 && ['start', 'straight', 'ramp', 'curveL', 'curveR', 'jump', 'switch', 'button', 'gate', 'cradle', 'xylo', 'funnel', 'pegs', 'spring', 'drum', 'cup', 'bell', 'flag', 'gift', 'confetti', 'dragon', 'domino', 'rest', 'lever', 'pendulum'].indexOf(p.t) >= 0) {
        const top = p.t === 'pegs' ? p.y - 1.55 : p.t === 'funnel' ? p.y - 0.7 : p.y - 0.12;
        if (top > 0.05) cellsOf(p).slice(0, p.t === 'funnel' ? 0 : 3).forEach(([cx, cz]) => {
          const post = addMesh(T3.partsG, new THREE.CylinderGeometry(0.05, 0.07, top, 8), p.lock ? lockMat('pole') : T3.mats.pole, cx, top / 2, cz, i);
          post.castShadow = false;
        });
        if (p.t === 'funnel') [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([a, b]) => { const [wx, , wz] = l2w(p, a, 0, b); addMesh(T3.partsG, new THREE.CylinderGeometry(0.05, 0.07, Math.max(0.05, p.y - 0.3), 8), T3.mats.pole, wx, Math.max(0.05, p.y - 0.3) / 2, wz, i); });
      }
      T3.dyn[i] = d;
    });
    resetDyn();
    showSel();
    T3.dirty = true;
  }
  // 每種零件的裝飾和會動的部分
  function decorate(p, i, grp, d) {
    const THREE = T3.THREE, t = p.t;
    if (t === 'start') {
      d.ball = addMesh(grp, T3.ballG0, T3.ballM, -0.25, BR + 0.03, 0, i);
      const fl = addMesh(grp, new THREE.BoxGeometry(0.02, 0.5, 0.02), mat('#868e96'), -0.42, 0.45, -0.28, i);
      addMesh(grp, new THREE.BoxGeometry(0.02, 0.16, 0.24), mat('#ff6b6b'), -0.42, 0.62, -0.16, i);
      if (opt(p, 'n') > 1) for (let k = 1; k < opt(p, 'n'); k++) addMesh(grp, T3.ballG0, T3.ballM, -0.25 - k * 0.0001, BR + 0.03 + k * 0.3, 0, i);
      void fl;
    } else if (t === 'cup') {
      addMesh(grp, new THREE.CylinderGeometry(0.36, 0.36, 0.01, 20), mat('#1c7ed6'), 0, 0.07, 0, i);
      const f = addMesh(grp, new THREE.BoxGeometry(0.02, 0.5, 0.02), mat('#868e96'), 0.4, 0.85, 0.4, i);
      const tex = flagTex(); const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      fm.position.set(0.4, 1.0, 0.25); fm.rotation.y = Math.PI / 2; grp.add(fm); void f;
    } else if (t === 'domino') {
      dominoSpots(p).forEach(([lx, lz, la]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(DOM.T, DOM.H, DOM.W), mat(p.lock ? '#adb5bd' : BAR_COL[(T3.domM.length) % 8]));
        m.castShadow = true; m.userData.pi = i; T3.dynG.add(m);
        const [wx, wy, wz] = l2w(p, lx, 0, lz);
        T3.domM.push({ m, x: wx, y: wy, z: wz, yaw: yawOf(p.r) + la, pi: i });
      });
    } else if (t === 'rest') {
      d.ball = addMesh(grp, T3.ballG0, mat('#f1f3f5', { metalness: 0.4, roughness: 0.25 }), 0, BR + 0.001, 0, i);
    } else if (t === 'lever') {
      d.plank = addMesh(grp, new THREE.BoxGeometry(2.5, 0.08, 0.48), mat(p.lock ? '#ced4da' : '#ffa94d'), 0, 0.34, 0, i);
      const arr = addMesh(grp, new THREE.ConeGeometry(0.1, 0.25, 8), mat('#fa5252'), -1.1, 0.75, 0, i); arr.rotation.z = Math.PI / 2 + 0.6; void arr;
    } else if (t === 'pendulum') {
      d.arm = new THREE.Group(); d.arm.position.set(PEND.px, PEND.py, 0); grp.add(d.arm);
      addMesh(d.arm, new THREE.BoxGeometry(0.03, PEND.L, 0.03), mat('#495057'), 0, -PEND.L / 2, 0, i);
      addMesh(d.arm, new THREE.SphereGeometry(0.17, 16, 12), mat('#fab005', { metalness: 0.5, roughness: 0.3 }), 0, -PEND.L, 0, i);
      addMesh(grp, new THREE.BoxGeometry(0.28, 0.02, 0.56), mat('#fa5252'), -0.32, 0.01, 0, i);
    } else if (t === 'spring') {
      d.top = new THREE.Group(); grp.add(d.top);
      for (let k = 0; k < 4; k++) { const tor = addMesh(d.top, new THREE.TorusGeometry(0.16, 0.025, 6, 16), mat('#adb5bd', { metalness: 0.6 }), 0, 0.03 + k * 0.045, 0, i); tor.rotation.x = Math.PI / 2; }
      addMesh(d.top, new THREE.BoxGeometry(0.7, 0.04, 0.6), mat('#f783ac'), 0, 0.2, 0, i);
    } else if (t === 'button') {
      d.pad = addMesh(grp, new THREE.CylinderGeometry(0.16, 0.18, 0.05, 16), mat(GATE_COL[opt(p, 'c')]), 0, 0.0, 0, i);
    } else if (t === 'gate') {
      d.door = addMesh(grp, new THREE.BoxGeometry(0.06, 0.54, 0.66), mat(GATE_COL[opt(p, 'c')], { transparent: true, opacity: 0.85 }), 0.1, 0.3, 0, i);
    } else if (t === 'cradle') {
      d.balls = [];
      for (let k = 0; k < 5; k++) {
        const hg = new THREE.Group(); hg.position.set(-0.24 + k * 0.12, 1.1, 0); grp.add(hg);
        addMesh(hg, new THREE.BoxGeometry(0.01, 0.78, 0.01), mat('#495057'), 0, -0.39, 0, i);
        addMesh(hg, new THREE.SphereGeometry(0.06, 12, 8), mat('#dee2e6', { metalness: 0.8, roughness: 0.2 }), 0, -0.82, 0, i);
        d.balls.push(hg);
      }
    } else if (t === 'xylo') {
      d.bars = [];
      for (let k = 0; k < 8; k++) {
        const lx = -0.5 + (k + 0.5) * 0.25, y = -0.2 * (lx + 0.5) + 0.012, n = opt(p, 'dn') ? 7 - k : k;
        const b = addMesh(grp, new THREE.BoxGeometry(0.2, 0.03, 0.56 - n * 0.025), mat(BAR_COL[n], { emissive: '#000000' }), lx, y, 0, i);
        b.rotation.z = -Math.atan(0.2); d.bars.push(b);
      }
    } else if (t === 'bell') {
      d.bell = new THREE.Group(); d.bell.position.set(0, 0.76, 0); grp.add(d.bell);
      const n = opt(p, 'n'), sz = 1.15 - n * 0.05;
      const b = addMesh(d.bell, new THREE.CylinderGeometry(0.06 * sz, 0.16 * sz, 0.2 * sz, 16, 1, true), mat('#fcc419', { metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }), 0, -0.22, 0, i);
      addMesh(d.bell, new THREE.SphereGeometry(0.065 * sz, 10, 8), mat('#fcc419', { metalness: 0.7, roughness: 0.25 }), 0, -0.12, 0, i);
      addMesh(d.bell, new THREE.SphereGeometry(0.035, 8, 6), mat('#e67700'), 0, -0.33, 0, i);
      addMesh(d.bell, new THREE.BoxGeometry(0.01, 0.1, 0.01), mat('#495057'), 0, -0.05, 0, i); void b;
    } else if (t === 'drum') {
      d.top = new THREE.Group(); grp.add(d.top);
      addMesh(grp, new THREE.CylinderGeometry(0.4, 0.4, 0.3, 24), mat('#e03131'), 0, 0.15, 0, i);
      addMesh(grp, new THREE.TorusGeometry(0.4, 0.025, 6, 24), mat('#fcc419', { metalness: 0.6 }), 0, 0.3, 0, i).rotation.x = Math.PI / 2;
      addMesh(d.top, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 24), mat('#fff3bf'), 0, 0.33, 0, i);
    } else if (t === 'flag') {
      d.cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshStandardMaterial({ color: '#fa5252', side: THREE.DoubleSide, roughness: 0.8 }));
      d.cloth.castShadow = true; grp.add(d.cloth); d.cloth.userData.pi = i;
      addMesh(grp, new THREE.BoxGeometry(0.7, 0.03, 0.7), mat('#ffd43b'), -0.05, 0.05, -0.05, i);
    } else if (t === 'gift') {
      addMesh(grp, new THREE.BoxGeometry(0.5, 0.05, 0.1), mat('#ffd43b'), 0, 0.22, 0, i).scale.set(1, 9, 1);
      addMesh(grp, new THREE.BoxGeometry(0.1, 0.45, 0.5), mat('#ffd43b'), 0, 0.22, 0, i);
      d.lid = new THREE.Group(); d.lid.position.set(0, 0.46, 0); grp.add(d.lid);
      addMesh(d.lid, new THREE.BoxGeometry(0.56, 0.08, 0.56), mat('#e64980'), 0, 0, 0, i);
      addMesh(d.lid, new THREE.TorusGeometry(0.08, 0.03, 6, 12), mat('#ffd43b'), -0.06, 0.08, 0, i).rotation.y = 0.6;
      addMesh(d.lid, new THREE.TorusGeometry(0.08, 0.03, 6, 12), mat('#ffd43b'), 0.06, 0.08, 0, i).rotation.y = -0.6;
      d.star = addMesh(grp, new THREE.OctahedronGeometry(0.16), mat('#ffd43b', { emissive: '#f59f00', emissiveIntensity: 0.6, metalness: 0.3 }), 0, 0.3, 0, i);
      d.star.visible = false;
    } else if (t === 'confetti') {
      const tube = addMesh(grp, new THREE.CylinderGeometry(0.12, 0.16, 0.5, 14), mat('#7950f2'), 0.2, 0.35, 0, i); tube.rotation.z = -0.55;
      addMesh(grp, new THREE.TorusGeometry(0.12, 0.025, 6, 14), mat('#ffd43b'), 0.34, 0.56, 0, i).rotation.set(Math.PI / 2, 0.55, 0);
      addMesh(grp, new THREE.BoxGeometry(0.3, 0.02, 0.6), mat('#fa5252'), -0.2, 0.01, 0, i);
    } else if (t === 'dragon') {
      d.dragon = makeDragon(i); grp.add(d.dragon);
      addMesh(grp, new THREE.TorusGeometry(0.4, 0.04, 6, 24), mat('#ffd43b', { metalness: 0.5 }), 0, 0.17, 0, i).rotation.x = Math.PI / 2;
    }
  }
  let flagT = null;
  function flagTex() {
    if (flagT) return flagT;
    const c = document.createElement('canvas'); c.width = 64; c.height = 44; const x = c.getContext('2d');
    for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { x.fillStyle = (a + b) % 2 ? '#222' : '#fff'; x.fillRect(a * 8, b * 9, 8, 9); }
    flagT = new T3.THREE.CanvasTexture(c); return flagT;
  }
  // 小藍龍（用簡單形狀組合）
  function makeDragon(i) {
    const THREE = T3.THREE, D = new THREE.Group(), blue = mat('#4dabf7'), light = mat('#d0ebff'), dark = mat('#1c7ed6'), white = mat('#ffffff'), black = mat('#212529'), yel = mat('#ffd43b');
    const body = addMesh(D, new THREE.SphereGeometry(0.2, 16, 12), blue, 0, 0.24, 0, i); body.scale.set(1, 1.1, 0.95);
    addMesh(D, new THREE.SphereGeometry(0.14, 12, 10), light, 0.08, 0.22, 0, i).scale.set(0.6, 1, 0.9);
    const head = new THREE.Group(); head.position.set(0.04, 0.52, 0); D.add(head);
    addMesh(head, new THREE.SphereGeometry(0.17, 16, 12), blue, 0, 0, 0, i);
    addMesh(head, new THREE.SphereGeometry(0.09, 12, 8), light, 0.13, -0.04, 0, i).scale.set(1, 0.7, 1.1);
    [-1, 1].forEach(s => {
      addMesh(head, new THREE.SphereGeometry(0.045, 10, 8), white, 0.12, 0.05, s * 0.07, i);
      addMesh(head, new THREE.SphereGeometry(0.025, 8, 6), black, 0.155, 0.055, s * 0.075, i);
      const horn = addMesh(head, new THREE.ConeGeometry(0.035, 0.12, 8), yel, -0.04, 0.17, s * 0.08, i); horn.rotation.z = 0.3;
    });
    D.userData.wings = [-1, 1].map(s => {
      const w = new THREE.Group(); w.position.set(-0.08, 0.34, s * 0.14); D.add(w);
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(-0.12, 0.28); shape.lineTo(-0.3, 0.1); shape.lineTo(0, 0);
      const wm = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#74c0fc', side: THREE.DoubleSide })); wm.rotation.x = s * 0.4; wm.userData.pi = i; w.add(wm);
      return w;
    });
    const tail = addMesh(D, new THREE.ConeGeometry(0.07, 0.3, 10), dark, -0.24, 0.12, 0, i); tail.rotation.z = Math.PI / 2 + 0.5;
    [-1, 1].forEach(s => addMesh(D, new THREE.SphereGeometry(0.06, 8, 6), dark, 0.05, 0.04, s * 0.1, i));
    D.scale.setScalar(1.5);
    return D;
  }
  function showSel() {
    if (!T3) return;
    const p = g && g.sel >= 0 && !g.run ? g.parts[g.sel] : null;
    if (!p) { T3.selBox.visible = false; return; }
    const cs = cellsOf(p), xs = cs.map(c => c[0]), zs = cs.map(c => c[1]);
    const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, z0 = Math.min(...zs) - 0.5, z1 = Math.max(...zs) + 0.5;
    const yTop = p.y + (p.t === 'pendulum' ? 1.5 : p.t === 'pegs' ? 0.3 : 0.8), yBot = p.t === 'pegs' ? p.y - 1.6 : p.t === 'funnel' ? p.y - 0.7 : Math.max(0, p.y - 0.6);
    T3.selBox.scale.set(x1 - x0, yTop - yBot, z1 - z0); T3.selBox.position.set((x0 + x1) / 2, (yTop + yBot) / 2, (z0 + z1) / 2);
    T3.selBox.visible = true;
  }
  // ── 會動的東西：回到設計時的樣子 ──
  function resetDyn() {
    if (!T3 || !g) return;
    clearRunBalls();
    T3.anim = [];
    T3.domM.forEach(o => { o.m.position.set(o.x, o.y + DOM.H / 2 + 0.002, o.z); o.m.rotation.set(0, o.yaw, 0); });
    T3.dyn.forEach(d => {
      if (!d) return;
      const p = d.p;
      if (d.ball) d.ball.visible = true;
      if (d.plank) d.plank.rotation.z = 0.24;
      if (d.arm) d.arm.rotation.z = -1.25;
      if (d.door) d.door.position.y = 0.3;
      if (d.cloth) { d.cloth.position.set(0.15, 0.25, 0.35); }
      if (d.lid) { d.lid.position.set(0, 0.46, 0); d.lid.rotation.set(0, 0, 0); d.star.visible = false; }
      if (d.dragon) { d.dragon.position.set(0, -0.3, 0); d.dragon.rotation.set(0, Math.PI / 2, 0); d.dragon.visible = false; }
      if (d.bell) d.bell.rotation.set(0, 0, 0);
      if (d.top) d.top.scale.y = 1;
      if (d.bars) d.bars.forEach(b => b.material.emissive.set('#000000'));
      if (d.balls) d.balls.forEach(b => { b.rotation.z = 0; });
      void p;
    });
    T3.dirty = true;
  }
  function clearRunBalls() { if (!T3) return; T3.runBalls.forEach(m => T3.ballG.remove(m)); T3.runBalls = []; }
  // 播放中：照物理模擬擺好
  function syncDyn() {
    if (!T3 || !g || !g.run) return;
    const sim = g.run.sim, THREE = T3.THREE;
    T3.dyn.forEach(d => { if (d && d.ball) d.ball.visible = false; });
    sim.balls.forEach((o, k) => {
      let m = T3.runBalls[k];
      if (!m) {
        const from = g.parts[o.from], isRest = from && from.t === 'rest';
        m = new THREE.Mesh(T3.ballG0, isRest ? mat('#f1f3f5', { metalness: 0.4, roughness: 0.25 }) : T3.ballM); m.castShadow = true;
        T3.ballG.add(m); T3.runBalls[k] = m;
      }
      m.visible = o.alive;
      if (o.alive) { m.position.copy(o.b.position); m.quaternion.copy(o.b.quaternion); }
    });
    sim.doms.forEach((o, k) => { const dm = T3.domM[k]; if (dm) { dm.m.position.copy(o.b.position); dm.m.quaternion.copy(o.b.quaternion); } });
    sim.parts.forEach((p, i) => {
      const d = T3.dyn[i], S = sim.st[i]; if (!d) return;
      if (d.plank) d.plank.rotation.z = S.ang;
      if (d.arm) d.arm.rotation.z = S.th;
      if (d.door) d.door.position.y = 0.3 + S.lift;
      if (d.cloth && S.on) { const k = clamp((sim.t - S.at) / 1.6, 0, 1); d.cloth.position.y = 0.25 + k * 1.2; d.cloth.rotation.y = Math.sin(sim.t * 6) * 0.15; }
      if (d.lid && S.on) { const k = clamp((sim.t - S.at) / 0.5, 0, 1); d.lid.position.set(-0.3 * k, 0.46 + Math.sin(k * Math.PI) * 0.5 + k * 0.05, 0); d.lid.rotation.z = k * 1.3; d.star.visible = true; d.star.position.y = 0.3 + Math.min(1, (sim.t - S.at) * 1.5) * 0.7; d.star.rotation.y = sim.t * 4; }
      if (d.dragon && S.on) {
        const k = sim.t - S.at; d.dragon.visible = true;
        d.dragon.position.y = k < 0.5 ? -0.3 + k / 0.5 * 0.9 + Math.sin(k / 0.5 * Math.PI) * 0.4 : 0.6 + Math.abs(Math.sin(k * 5)) * 0.25;
        d.dragon.rotation.y = Math.PI / 2 + (k < 1.2 ? k / 1.2 * Math.PI * 2 : Math.sin(k * 3) * 0.4);
        d.dragon.userData.wings.forEach((w, s) => { w.rotation.x = (s ? -1 : 1) * (0.3 + Math.sin(k * 18) * 0.5); });
      }
      if (d.balls && S.hit) {
        const k = sim.t - S.hit;
        d.balls[0].rotation.z = k < 0.12 ? -0.5 * (1 - k / 0.12) : 0;
        d.balls[4].rotation.z = k > 0.12 && k < 0.6 ? 0.7 * Math.sin((k - 0.12) / 0.48 * Math.PI) : 0;
      }
    });
    T3.dirty = true;
  }
  function animOf(i, kind) { T3 && T3.anim.push({ i, kind, t0: performance.now() }); }
  function swing(i) { animOf(i, 'swing'); }
  function squash(i) { animOf(i, 'squash'); }
  function flashBar(i, k) { if (!T3 || !T3.dyn[i] || !T3.dyn[i].bars) return; const b = T3.dyn[i].bars[k]; if (b) { b.material.emissive.set('#ffffff'); b.material.emissiveIntensity = 0.6; animOf(i, 'bar' + k); } }
  function stepAnims() {
    const now = performance.now();
    T3.anim = T3.anim.filter(a => {
      const d = T3.dyn[a.i], k = (now - a.t0) / 1000; if (!d) return false;
      if (a.kind === 'swing' && d.bell) { d.bell.rotation.x = Math.sin(k * 14) * 0.5 * Math.max(0, 1 - k / 1.2); return k < 1.2; }
      if (a.kind === 'squash' && d.top) { d.top.scale.y = 1 - 0.45 * Math.max(0, Math.sin(Math.min(1, k / 0.25) * Math.PI)); return k < 0.3; }
      if (a.kind.indexOf('bar') === 0 && d.bars) { const b = d.bars[+a.kind.slice(3)]; if (k > 0.35) { b.material.emissive.set('#000000'); return false; } return true; }
      return false;
    });
  }
  // ── 特效粒子 ──
  function burst(x, y, z, n, spd, cols, up) {
    if (!T3) return;
    const c = new T3.THREE.Color();
    for (let k = 0; k < n; k++) {
      const i = T3.pNext; T3.pNext = (T3.pNext + 1) % T3.pLife.length;
      T3.pPos[i * 3] = x; T3.pPos[i * 3 + 1] = y; T3.pPos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2, e = up ? 0.4 + Math.random() * 0.9 : Math.random() * Math.PI - Math.PI / 2, s = spd * (0.4 + Math.random() * 0.6);
      T3.pVel[i * 3] = Math.cos(a) * Math.cos(e) * s; T3.pVel[i * 3 + 1] = Math.sin(e) * s + (up ? 1.2 : 0); T3.pVel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
      c.set(cols[k % cols.length]); T3.pCol[i * 3] = c.r; T3.pCol[i * 3 + 1] = c.g; T3.pCol[i * 3 + 2] = c.b;
      T3.pLife[i] = 1.6 + Math.random() * 0.8;
    }
    T3.pGeo.attributes.color.needsUpdate = true;
    T3.partsOn = true;
  }
  function stepParticles(dt) {
    if (!T3.partsOn) return;
    let any = false;
    for (let i = 0; i < T3.pLife.length; i++) {
      if (T3.pLife[i] <= 0) continue;
      any = true; T3.pLife[i] -= dt;
      T3.pVel[i * 3 + 1] -= 6 * dt; T3.pVel[i * 3] *= 0.985; T3.pVel[i * 3 + 2] *= 0.985;
      T3.pPos[i * 3] += T3.pVel[i * 3] * dt; T3.pPos[i * 3 + 1] += T3.pVel[i * 3 + 1] * dt; T3.pPos[i * 3 + 2] += T3.pVel[i * 3 + 2] * dt;
      if (T3.pPos[i * 3 + 1] < 0.02) { T3.pPos[i * 3 + 1] = 0.02; T3.pVel[i * 3] *= 0.5; T3.pVel[i * 3 + 2] *= 0.5; T3.pVel[i * 3 + 1] = 0; }
      if (T3.pLife[i] <= 0) T3.pPos[i * 3 + 1] = -50;
    }
    T3.pGeo.attributes.position.needsUpdate = true;
    T3.partsOn = any; T3.dirty = true;
  }
  // ── 主迴圈 ──
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!T3 || !g) return;
    const now = performance.now(), dt = Math.min(0.05, (now - T3.last) / 1000); T3.last = now;
    if (g.run) { stepRun(dt); followCam(); }
    stepParticles(dt);
    if (T3.anim.length) { stepAnims(); T3.dirty = true; }
    // 提示格閃爍
    if (g.hint && g.hint.until > now && !g.run) { T3.hintM.visible = true; T3.hintM.position.set(g.hint.x, 0.03 + topOr0(g.hint.x, g.hint.z), g.hint.z); T3.hintM.material.opacity = 0.35 + 0.3 * Math.sin(now / 150); T3.dirty = true; }
    else if (T3.hintM.visible) { T3.hintM.visible = false; T3.dirty = true; }
    // 鏡頭慢慢移過去
    const c = T3.c, t = T3.t, k = 1 - Math.pow(0.001, dt);
    let moving = false;
    ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist'].forEach(key => { const dv = t[key] - c[key]; if (Math.abs(dv) > 0.0005) { c[key] += dv * k; moving = true; } else c[key] = t[key]; });
    if (moving) T3.dirty = true;
    if (!T3.dirty) return;
    T3.dirty = false;
    placeCam();
    T3.R.render(T3.S, T3.cam);
  }
  function topOr0(x, z) { const v = topAt(g.parts, x, z); return v === null ? 0 : Math.max(0, v); }
  function followCam() {
    if (!g.follow || T3.drag) return;
    const sim = g.run.sim;
    const live = sim.balls.filter(o => o.alive && o.b.velocity.lengthSquared() > 0.05);
    let x, z;
    // 剛剛有慶祝（升旗、禮物、彩帶、小藍龍、進杯子）：鏡頭先看那裡
    const show = sim.ev.filter(e => ['dragon', 'flag', 'gift', 'confetti', 'cup'].indexOf(e.k) >= 0 && sim.t - e.t < 2.5).pop();
    if (show && g.parts[show.i]) { x = g.parts[show.i].x; z = g.parts[show.i].z; }
    else if (live.length) { x = live[live.length - 1].b.position.x; z = live[live.length - 1].b.position.z; }
    else { const fd = sim.doms.filter(o => o.st === 1); if (!fd.length) return; x = fd[fd.length - 1].x; z = fd[fd.length - 1].z; }
    T3.t.tx = x; T3.t.tz = z; T3.t.ty = 0.3; T3.t.dist = Math.min(T3.t.dist, 9);
  }

  // ── 手指、滑鼠 ──
  function rayHit(ev) {
    const THREE = T3.THREE, rc = T3.cv.getBoundingClientRect();
    const v = new THREE.Vector2(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(v, T3.cam);
    const hits = ray.intersectObjects([T3.partsG, T3.dynG], true).filter(h => h.object.userData.pi !== undefined && h.object.visible);
    const fl = ray.intersectObject(T3.floor, false)[0];
    const h = hits[0];
    const pt = h ? h.point : fl ? fl.point : null;
    return { pi: h ? h.object.userData.pi : -1, pt, ground: fl ? fl.point : null };
  }
  function cellOf(pt) { return pt ? { x: Math.round(pt.x), z: Math.round(pt.z) } : null; }
  function bindPointer(cv) {
    const ptrs = new Map();
    let op = null, lastTap = { t: 0, x: 0, y: 0 };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!T3) return; T3.t.dist = clamp(T3.t.dist * (e.deltaY > 0 ? 1.12 : 0.89), 3, 40); T3.dirty = true; }, { passive: false });
    cv.addEventListener('pointerdown', ev => {
      if (!T3 || !g) return;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        op = { k: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), dist0: T3.t.dist, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, tx: T3.t.tx, tz: T3.t.tz };
        T3.hover.visible = false; return;
      }
      if (ptrs.size > 2) return;
      const h = rayHit(ev);
      const pan = ev.button === 2 || ev.shiftKey || ev.ctrlKey;
      op = { k: 'tap', x0: ev.clientX, y0: ev.clientY, h, pan, yaw: T3.t.yaw, pitch: T3.t.pitch, tx: T3.t.tx, tz: T3.t.tz, moved: false };
      if (!pan && !g.run && g.tool === 'sel' && h.pi >= 0 && !g.parts[h.pi].lock) { op.part = h.pi; g.sel = h.pi; showSel(); paintUi(); T3.dirty = true; }
    });
    cv.addEventListener('pointermove', ev => {
      if (!T3 || !g) return;
      if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (!op) {
        // 滑鼠移過去：顯示會放在哪一格
        if (ev.pointerType === 'mouse' && g.tool !== 'sel' && !g.run) {
          const c = cellOf(rayHit(ev).pt);
          if (c && c.x >= X0 && c.x <= X1 && c.z >= Z0 && c.z <= Z1) {
            const sn = snapTo(g.parts, g.tool, c.x, c.z);
            T3.hover.visible = true; T3.hover.position.set(c.x, 0.03 + topOr0(c.x, c.z), c.z); T3.hover.material.color.set(sn ? '#40c057' : '#4dabf7');
          } else T3.hover.visible = false;
          T3.dirty = true;
        }
        return;
      }
      if (op.k === 'pinch') {
        if (ptrs.size < 2) return;
        const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        T3.t.dist = clamp(op.dist0 * op.d0 / Math.max(20, d), 3, 40);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; panBy(mx - op.mx, my - op.my, op);
        T3.dirty = true; return;
      }
      const dx = ev.clientX - op.x0, dy = ev.clientY - op.y0;
      if (!op.moved && Math.hypot(dx, dy) < 7) return;
      op.moved = true; T3.drag = true; T3.hover.visible = false;
      if (op.part !== undefined && op.part >= 0) {
        // 拖著零件搬家
        const h = rayHit(ev), c = cellOf(h.ground); if (!c) return;
        const p = g.parts[op.part];
        if (!op.undo) { pushUndo(); op.undo = true; op.dx = p.x - (op.h.pt ? Math.round(op.h.pt.x) : p.x); op.dz = p.z - (op.h.pt ? Math.round(op.h.pt.z) : p.z); }
        const nx = c.x + op.dx, nz = c.z + op.dz;
        if (nx === p.x && nz === p.z) return;
        const old = { x: p.x, z: p.z, y: p.y, r: p.r };
        p.x = nx; p.z = nz;
        const others = g.parts.filter((q, k) => k !== op.part), ent = P[p.t].ent || [0, 0], [ea, eb] = rotXZ(ent[0], ent[1], p.r);
        const sn = snapTo(others, p.t, p.x + ea, p.z + eb);
        if (sn && P[p.t].ex) { p.x = sn.x; p.z = sn.z; p.y = sn.y; p.r = sn.r; }
        if (!inField(p)) Object.assign(p, old);
        else { rebuild(); }
        return;
      }
      if (op.pan) { panBy(dx, dy, op); T3.dirty = true; return; }
      T3.t.yaw = op.yaw - dx * 0.008; T3.t.pitch = clamp(op.pitch + dy * 0.006, 0.15, 1.52); T3.dirty = true;
    });
    const up = ev => {
      if (!ptrs.has(ev.pointerId)) return;
      ptrs.delete(ev.pointerId);
      if (!op || !g) { op = null; return; }
      if (op.k === 'pinch') { if (ptrs.size === 0) op = null; T3.drag = false; return; }
      const o = op; op = null; T3.drag = false;
      if (o.moved) { if (o.undo) { edited(); SND.place(); } return; }
      // 點兩下：放大那裡
      const now = performance.now();
      if (now - lastTap.t < 320 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 30) {
        lastTap.t = 0;
        if (o.h.pt) { T3.t.tx = o.h.pt.x; T3.t.tz = o.h.pt.z; T3.t.dist = Math.max(3.5, T3.t.dist * 0.55); T3.dirty = true; say('🔍 放大這裡（再點「🏠」看全部）。'); }
        return;
      }
      lastTap = { t: now, x: ev.clientX, y: ev.clientY };
      if (g.run || o.pan) return;
      if (g.tool === 'sel') {
        g.sel = o.h.pi; showSel(); paintUi(); T3.dirty = true;
        if (o.h.pi >= 0) { const p = g.parts[o.h.pi]; say(p.lock ? '🔒 這是題目放好的零件，不能動。' : `${P[p.t].ico} ${esc(P[p.t].name)}：${esc(P[p.t].tip)}`); }
        return;
      }
      const c = cellOf(o.h.pt);
      if (!c || c.x < X0 || c.x > X1 || c.z < Z0 || c.z > Z1) { SND.bad(); return; }
      placeTool(g.tool, c.x, c.z);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { if (T3 && T3.hover.visible) { T3.hover.visible = false; T3.dirty = true; } });
  }
  function panBy(dx, dy, o) {
    const c = T3.c, s = c.dist / 520, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
    T3.t.tx = clamp(o.tx - (dx * cy + dy * sy / Math.max(0.3, Math.sin(c.pitch))) * s, X0 - 2, X1 + 2);
    T3.t.tz = clamp(o.tz - (-dx * sy + dy * cy / Math.max(0.3, Math.sin(c.pitch))) * s, Z0 - 2, Z1 + 2);
  }
  function quit() { stopLoop(); dispose3d(); g = null; ctx.back(); }

  // ════════════════════════════════════════════════════════════════════
  //  對外
  // ════════════════════════════════════════════════════════════════════
  const api = {
    attach(c) { ctx = c; },
    home(el) { el.innerHTML = homeHtml(); bindHome(el); },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g; },
    hide() { dispose3d(); if (g && g.run) g.run = null; },
    LEVELS,
    _t: {
      P, ORDER, MISSIONS, FREE_TASKS, EXAMPLES, WORKSHOPS, mk, makeSim, stepSim, summary, simulate, snapTo, exitsOf, cellsOf, topAt, placeAt, buildSol, goalMet, goalText, winDue,
      pack, unpack, toCode, fromCode, loadStore, saveStore, LS_KEY, l2w, w2l, rotXZ, dominoSpots,
      game: () => g, t3: () => T3, setParts(ps) { if (!g) return; g.parts = ps; g.sel = -1; rebuild(); fitView(true); paintUi(); }, startMission, startFree, go, stopRun, setWs: w => { homeWs = w; },
      // 自動測試：場地格子 (x,z,y) 在畫面上的位置
      cellPx(x, z, y) { if (!T3) return null; placeCam(); const v = new T3.THREE.Vector3(x, y || 0, z).project(T3.cam), rc = T3.cv.getBoundingClientRect(); return { x: rc.left + (v.x + 1) / 2 * rc.width, y: rc.top + (1 - v.y) / 2 * rc.height }; },
      // 自動測試：資料一定要檢查；有 cannon.js（物理）時再加跑每一關的解法
      checkAll(withPhysics) {
        const msgs = [], ok = (c, m) => { if (!c) msgs.push(m); };
        ok(ORDER.length === 26 && ORDER.every(k => P[k] && P[k].ico && P[k].name && P[k].tip), '零件資料不完整');
        ok(MISSIONS.length === 19 && WORKSHOPS.every(w => MISSIONS.filter(m => m.w === w.id).length >= 6), '任務關數量不對');
        const ids = {}; LEVELS.forEach(l => { ok(!ids[l.id], '關卡代號重複：' + l.id); ids[l.id] = 1; ok(l.per === 1 && l.stars > 0 && l.xp > 0, '關卡獎勵資料不完整：' + l.id); });
        MISSIONS.forEach(m => {
          const sol = buildSol(m), mine = sol.slice(m.fix.length);
          // 解法用到的零件都在可以用的清單裡，而且數量夠
          const cnt = {}; mine.forEach(p => { cnt[p.t] = (cnt[p.t] || 0) + 1; });
          ok(Object.keys(cnt).every(t => (m.inv[t] || 0) >= cnt[t]), `「${m.short}」解法用到的零件超過可以用的數量`);
          ok(sol.every(inField), `「${m.short}」有零件超出場地`);
          ok(goalText(m).length > 0, `「${m.short}」沒有目標說明`);
          m.teach.forEach(t => ok(!!P[t], `「${m.short}」教的零件不存在：${t}`));
        });
        // 自動接軌道：斜坡接在放球台後面
        const a = [mk('start', 0, 0, 2)], s1 = placeAt(a, 'ramp', 1, 0);
        ok(s1.x === 1 && s1.z === 0 && s1.y === 1.95 && s1.r === 0, '斜坡沒有自動接在放球台後面');
        const b = [mk('start', 0, 0, 2, 1)], s2 = placeAt(b, 'curveL', 0, 1);
        ok(s2.r === 1 && s2.y === 1.95, '轉向的軌道沒有自動接好方向');
        ok(exitsOf(mk('switch', 0, 0, 1)).length === 2, '分岔器應該有兩個出口');
        // 作品碼
        const ex = EXAMPLES[0].build(), code = toCode(ex, '測試'), back = fromCode(code);
        ok(back && back.name === '測試' && JSON.stringify(pack(back.parts)) === JSON.stringify(pack(ex)), '作品碼讀回來不一樣');
        ok(fromCode('亂打的') === null && fromCode('MK1:@@@') === null, '亂打的作品碼要讀不出來');
        ok(FREE_TASKS[0].need({ kinds: 5 }) && !FREE_TASKS[0].need({ kinds: 4 }) && FREE_TASKS[1].need({ notes: 8, bells: 2, flag: 0, gift: 0, confetti: 0, dragon: 1 }) && !FREE_TASKS[1].need({ notes: 8, bells: 1, flag: 1, gift: 0, confetti: 0, dragon: 0 }), '自由創作小任務條件不對');
        // 物理：每一關照解法放會過、只放題目的零件不會過；範例每個機關都有動
        if (withPhysics && (window.CANNON || (typeof require !== 'undefined'))) {
          const C = window.CANNON;
          MISSIONS.forEach(m => {
            const r = simulate(buildSol(m), C), r0 = simulate(m.fix.map(p => Object.assign({}, p)), C);
            ok(goalMet(m, r), `「${m.short}」照解法放沒有過關`);
            // v3.108.3：照播放時的判斷走一遍，每一關達標後都要真的跳出過關
            const s = makeSim(buildSol(m), C); let at = -1, shown = false;
            while (!s.done && !shown) { stepSim(s); if (at < 0 && goalMet(m, summary(s))) at = s.t; shown = winDue(at >= 0, false, s.t - at, s.done); }
            ok(shown, `「${m.short}」成功了卻不會跳出過關`);
            ok(!goalMet(m, r0), `「${m.short}」什麼都不放就過關了`);
          });
          EXAMPLES.forEach(e => { const r = simulate(e.build(), C); e.kinds.forEach(k => ok(r.kindList.indexOf(k) >= 0, `範例「${e.name}」的 ${k} 沒有動`)); });
        }
        this.msgs = msgs;
        return msgs.length === 0;
      }
    }
  };
  if (typeof window !== 'undefined') window.PuppyMech = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
