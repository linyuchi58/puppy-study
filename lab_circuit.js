// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：💡 小小電路實驗室（v3.35.0，國小四年級「奇妙的電路」）
// 「網格接點」電路板：7×5 個接點，兩個相鄰接點之間（一條邊）可以放一個元件，不用對準。
//   元件：電池 1.5V、小燈泡、開關、電線，以及測試物（迴紋針、銅幣＝導體；橡皮擦、塑膠尺＝絕緣體）。
// 計算：每個元件當成電阻（電線、閉合的開關、導體很小；燈泡 5；電池 1.5V 加內電阻 0.2），
//   用節點電壓法解聯立方程式（程式裡算，畫面上不出現公式），得到每個元件的電流。
//   燈泡亮度＝燈泡的電功率 ÷「1 顆電池＋1 顆燈泡」時的電功率（1＝標準亮度）。
//   電池的電流超過 2（標準情況的 7 倍）就是「短路」：電池變紅發燙、冒煙、跳出警告。
// 這樣自然會得到：電池串聯更亮、電池並聯亮度差不多、燈泡串聯變暗且拔一顆全滅、燈泡並聯亮度差不多且互不影響。
(function () {
  'use strict';

  const COLS = 7, ROWS = 5, SP = 100, OX = 80, OY = 60, W = 760, H = 520;
  const V_BAT = 1.5, R_BAT = 0.2, R_BULB = 5, R_WIRE = 0.01, R_COND = 0.05;
  const P0 = Math.pow(V_BAT / (R_BAT + R_BULB), 2) * R_BULB;   // 標準亮度
  const SHORT_I = 2;
  const TYPES = {
    wire: { ico: '➖', name: '電線' },
    battery: { ico: '🔋', name: '電池' },
    bulb: { ico: '💡', name: '燈泡' },
    switch: { ico: '🔘', name: '開關' },
    clip: { ico: '📎', name: '迴紋針', cond: true },
    coin: { ico: '🪙', name: '銅幣', cond: true },
    eraser: { ico: '🧽', name: '橡皮擦', cond: false },
    ruler: { ico: '📏', name: '塑膠尺', cond: false }
  };
  const TOOL_ORDER = ['wire', 'battery', 'bulb', 'switch', 'clip', 'coin', 'eraser', 'ruler'];

  // ── 邊：「c,r,h」是 (c,r)→(c+1,r)，「c,r,v」是 (c,r)→(c,r+1) ──
  const nid = (c, r) => r * COLS + c;
  function ends(key) {
    const [c, r, o] = key.split(','), C = +c, R = +r;
    return o === 'h' ? [nid(C, R), nid(C + 1, R)] : [nid(C, R), nid(C, R + 1)];
  }
  const npos = id => ({ x: OX + (id % COLS) * SP, y: OY + Math.floor(id / COLS) * SP });
  function edgeKey(a, b) {
    if (a > b) [a, b] = [b, a];
    const ac = a % COLS, ar = Math.floor(a / COLS), bc = b % COLS, br = Math.floor(b / COLS);
    if (ar === br && bc === ac + 1) return `${ac},${ar},h`;
    if (ac === bc && br === ar + 1) return `${ac},${ar},v`;
    return null;
  }
  const ALL_EDGES = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c < COLS - 1) ALL_EDGES.push(`${c},${r},h`);
    if (r < ROWS - 1) ALL_EDGES.push(`${c},${r},v`);
  }

  // ════════════════════════════════════════════════════════════════════
  //  電路計算
  // ════════════════════════════════════════════════════════════════════
  // comps：{ 邊: { t, flip, on, out, fixed } }；skip：當作拿掉的邊（測試「拔掉燈泡」用）
  function resOf(cp) {
    if (cp.t === 'wire') return R_WIRE;
    if (cp.t === 'bulb') return cp.out ? 0 : R_BULB;
    if (cp.t === 'switch') return cp.on ? R_WIRE : 0;
    if (TYPES[cp.t] && TYPES[cp.t].cond === true) return R_COND;
    return 0;   // 0＝不通（絕緣體、打開的開關、拔掉的燈泡）
  }
  function solve(comps, skip) {
    const N = COLS * ROWS, G = [], I = new Array(N).fill(0);
    for (let i = 0; i < N; i++) { G.push(new Array(N).fill(0)); G[i][i] = 1e-9; }
    const add = (a, b, g) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
    Object.keys(comps).forEach(k => {
      if (skip && skip === k) return;
      const cp = comps[k], [a, b] = ends(k);
      if (cp.t === 'battery') {
        const plus = cp.flip ? a : b, minus = cp.flip ? b : a;
        add(a, b, 1 / R_BAT); I[plus] += V_BAT / R_BAT; I[minus] -= V_BAT / R_BAT;
      } else { const R = resOf(cp); if (R > 0) add(a, b, 1 / R); }
    });
    // 高斯消去法（部分選主元）
    const A = G.map((row, i) => row.concat([I[i]]));
    for (let col = 0; col < N; col++) {
      let piv = col;
      for (let r = col + 1; r < N; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      [A[col], A[piv]] = [A[piv], A[col]];
      const d = A[col][col];
      if (Math.abs(d) < 1e-15) continue;
      for (let r = 0; r < N; r++) {
        if (r === col || !A[r][col]) continue;
        const f = A[r][col] / d;
        for (let k = col; k <= N; k++) A[r][k] -= f * A[col][k];
      }
    }
    const v = A.map((row, i) => (Math.abs(row[i]) < 1e-15 ? 0 : row[N] / row[i]));
    // 每個元件的電流（正＝從 ends()[0] 流向 ends()[1]）與燈泡亮度
    const cur = {}, bright = {}, hot = {};
    let short = false;
    Object.keys(comps).forEach(k => {
      if (skip && skip === k) return;
      const cp = comps[k], [a, b] = ends(k);
      if (cp.t === 'battery') {
        const plus = cp.flip ? a : b, minus = cp.flip ? b : a;
        const i = (V_BAT - (v[plus] - v[minus])) / R_BAT;   // 電池裡面從－流到＋
        cur[k] = cp.flip ? -i : i;
        if (Math.abs(i) > SHORT_I) { short = true; hot[k] = true; }
      } else {
        const R = resOf(cp);
        cur[k] = R > 0 ? (v[a] - v[b]) / R : 0;
        if (cp.t === 'bulb') bright[k] = R > 0 ? cur[k] * cur[k] * R / P0 : 0;
      }
    });
    return { v, cur, bright, hot, short };
  }
  const LIT = 0.3;
  function status(comps, sol) {
    const bulbs = Object.keys(comps).filter(k => comps[k].t === 'bulb');
    if (sol.short) return 'short';
    if (bulbs.some(k => sol.bright[k] > LIT)) return 'closed';
    return 'open';
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  const LOOP = { // 任務 4 用的現成電路（下面中間空一格放測試物）
    '2,1,h': { t: 'battery' }, '4,1,h': { t: 'bulb' }, '1,1,h': { t: 'wire' }, '3,1,h': { t: 'wire' },
    '1,1,v': { t: 'wire' }, '1,2,v': { t: 'wire' }, '5,1,v': { t: 'wire' }, '5,2,v': { t: 'wire' },
    '1,3,h': { t: 'wire' }, '2,3,h': { t: 'wire' }, '4,3,h': { t: 'wire' }
  };
  const TASKS = [
    { id: 'lcC1', ico: '1️⃣', short: '點亮小燈泡', desc: '接出基本通路', xp: 5,
      text: '電路板上有 1 顆電池和 1 顆燈泡。用<b>電線</b>把它們接成一圈，讓燈泡亮起來！（選「➖ 電線」，在接點之間拖曳或點一下兩點中間）',
      pre: { '1,2,h': { t: 'battery' }, '4,1,h': { t: 'bulb' } }, tools: { wire: 40 },
      answer: { '2,2,h': 'wire', '3,2,h': 'wire', '4,2,h': 'wire', '5,1,v': 'wire', '1,1,v': 'wire', '1,1,h': 'wire', '2,1,h': 'wire', '3,1,h': 'wire' },
      check: (c, s) => s.short ? '⚠️ 短路了！電線把電池的兩頭直接連起來，電流沒有經過燈泡。' : Object.keys(s.bright).some(k => s.bright[k] > 0.5) ? '' : '燈泡還沒亮：電流要從電池＋極出發，經過燈泡，再回到電池－極，繞成一圈才行。',
      learn: '電流從電池的<b>＋極</b>出發，經過電線和燈泡，再回到<b>－極</b>，繞成一個完整的圈，叫做<b>通路</b>。中間斷掉了就是<b>斷路</b>，燈泡不會亮。' },
    { id: 'lcC2', ico: '2️⃣', short: '超級亮燈泡', desc: '兩顆電池怎麼接最亮', xp: 6,
      text: '給你 <b>2 顆電池</b>和電線。想辦法讓燈泡變得「<b>超級亮</b>」！（亮度要超過一般的 2.5 倍）',
      pre: { '4,1,h': { t: 'bulb' } }, tools: { battery: 2, wire: 40 },
      answer: { '1,2,h': 'battery', '2,2,h': 'battery', '3,2,h': 'wire', '4,2,h': 'wire', '5,1,v': 'wire', '1,1,v': 'wire', '1,1,h': 'wire', '2,1,h': 'wire', '3,1,h': 'wire' },
      check: (c, s) => {
        if (s.short) return '⚠️ 短路了！有電線直接連到電池的兩頭。';
        const b = Math.max(0, ...Object.values(s.bright));
        if (b > 2.5) return '';
        if (b > LIT) return `燈泡亮了，可是只有一般的 ${b.toFixed(1)} 倍。兩顆電池換個接法試試：一顆的＋極接另一顆的－極（頭接尾）。`;
        return '燈泡還沒亮，先接成通路吧！注意電池的＋－方向（用「✋ 操作」點電池可以轉方向）。';
      },
      learn: '兩顆電池<b>頭接尾（＋接－）</b>排成一串，叫做<b>電池串聯</b>，燈泡會變得更亮。如果兩顆電池並排（＋接＋、－接－），叫做<b>電池並聯</b>，亮度和一顆差不多，但可以用比較久。' },
    { id: 'lcC3', ico: '3️⃣', short: '拔掉也會亮', desc: '燈泡並聯', xp: 8,
      text: '給你 1 顆電池、<b>2 顆燈泡</b>。接出兩顆燈泡都會亮的電路，而且<b>拔掉其中 1 顆時，另一顆還要亮著</b>！（可以用「✋ 操作」點燈泡試著拔拔看）',
      pre: {}, tools: { battery: 1, bulb: 2, wire: 40 },
      answer: { '1,2,v': 'battery', '1,2,h': 'wire', '2,2,h': 'wire', '3,2,h': 'wire', '1,3,h': 'wire', '2,3,h': 'wire', '3,3,h': 'wire', '2,2,v': 'bulb', '4,2,v': 'bulb' },
      check: (c, s) => {
        if (s.short) return '⚠️ 短路了！';
        const bulbs = Object.keys(c).filter(k => c[k].t === 'bulb');
        if (bulbs.length < 2) return '兩顆燈泡都要放上去喔！';
        if (bulbs.some(k => c[k].out)) return '先把拔掉的燈泡裝回去（用「✋ 操作」再點一下）。';
        if (!bulbs.every(k => s.bright[k] > LIT)) return '兩顆燈泡都要亮。';
        for (const k of bulbs) { const s2 = solve(c, k); if (!bulbs.filter(x => x !== k).every(x => s2.bright[x] > LIT)) return '兩顆都亮了！可是拔掉一顆時另一顆也熄了，而且兩顆都比較暗——這是<b>串聯</b>。試試讓每顆燈泡各自有一條路連到電池。'; }
        return '';
      },
      learn: '每顆燈泡各自有一條路通到電池，叫做<b>燈泡並聯</b>：亮度和只接一顆差不多，拔掉一顆另一顆還會亮。家裡的電燈就是並聯，才能各自開關。<br>如果兩顆燈泡排成一串（<b>串聯</b>），兩顆都會變暗，而且壞一顆就全滅。' },
    { id: 'lcC4', ico: '4️⃣', short: '導體大考驗', desc: '哪些東西會導電？', xp: 6, quiz: true,
      text: '電路下面<b>空了一格</b>（虛線框）。把迴紋針、銅幣、橡皮擦、塑膠尺一個一個放進去測試，找出<b>哪兩個物品</b>可以讓電路變成通路，再勾選答案。',
      pre: LOOP, tools: { clip: 1, coin: 1, eraser: 1, ruler: 1 }, allow: ['3,3,h'], answerKeys: ['clip', 'coin'],
      learn: '<b>迴紋針（鐵）</b>和<b>銅幣（銅）</b>是金屬，電可以通過，叫做<b>導體</b>。<b>橡皮擦</b>和<b>塑膠尺</b>電過不去，叫做<b>絕緣體</b>。電線外面包塑膠，就是用絕緣體保護我們。' },
    { id: 'lcC5', ico: '5️⃣', short: '開關控制', desc: '按開關才會亮', xp: 6,
      text: '用 1 顆電池、1 顆燈泡、<b>1 個開關</b>和電線，接出「<b>開關打開時燈泡熄、開關按下時燈泡亮</b>」的電路。（用「✋ 操作」點開關可以切換）',
      pre: {}, tools: { battery: 1, bulb: 1, switch: 1, wire: 40 },
      answer: { '1,2,h': 'battery', '2,2,h': 'switch', '3,2,h': 'wire', '4,2,h': 'wire', '5,1,v': 'wire', '1,1,v': 'wire', '1,1,h': 'wire', '2,1,h': 'wire', '3,1,h': 'wire', '4,1,h': 'bulb' },
      check: (c, s) => {
        if (s.short) return '⚠️ 短路了！';
        const sw = Object.keys(c).find(k => c[k].t === 'switch'), bulb = Object.keys(c).find(k => c[k].t === 'bulb');
        if (!sw || !bulb) return '開關和燈泡都要放上去。';
        const on = JSON.parse(JSON.stringify(c)), off = JSON.parse(JSON.stringify(c));
        on[sw].on = true; off[sw].on = false; if (on[bulb]) on[bulb].out = false;
        const a = solve(on), b = solve(off);
        if (a.short) return '⚠️ 開關按下時會短路！';
        if (!(a.bright[bulb] > LIT)) return '開關按下時燈泡要亮：先接成通路，再把開關接在路上。';
        if (b.bright[bulb] > LIT) return '開關打開時燈泡還是亮的——開關沒有接在電流必經的路上喔！';
        return '';
      },
      learn: '開關接在電路上，按下（閉合）時電路是<b>通路</b>，燈泡亮；打開時電路變成<b>斷路</b>，燈泡就熄了。' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `電路・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0, phase = 0, lastT = 0;
  const OPT = { flow: true, sym: false, num: false };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_circuit_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_circuit_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);
  const clone = o => JSON.parse(JSON.stringify(o));

  function newScene(task) {
    const comps = {};
    if (task) Object.keys(task.pre).forEach(k => { comps[k] = Object.assign({ fixed: true }, task.pre[k]); });
    const s = { task, comps, tool: 'wire', left: task ? clone(task.tools) : null, tries: 0, done: false, sol: null, t0: Date.now(), warned: false, drawFrom: -1 };
    s.sol = solve(comps);
    return s;
  }
  function toolsOf() { return S.task ? Object.keys(S.task.tools) : TOOL_ORDER; }

  // ── 元件圖（水平方向畫，中心在 0,0；垂直的邊轉 90 度） ──
  function bodySvg(key, cp) {
    const sol = S.sol, b = (sol.bright[key] || 0), hot = sol.hot[key];
    const t = cp.t;
    if (OPT.sym) {
      if (t === 'wire') return '<line x1="-50" y1="0" x2="50" y2="0" stroke="#263238" stroke-width="4"/>';
      if (t === 'battery') {
        const s = cp.flip ? -1 : 1;   // ＋極在右邊（s＝1）
        return `<line x1="-50" y1="0" x2="${-6 * s}" y2="0" stroke="#263238" stroke-width="4"/><line x1="${6 * s}" y1="0" x2="50" y2="0" stroke="#263238" stroke-width="4"/>
          <line x1="${6 * s}" y1="-24" x2="${6 * s}" y2="24" stroke="${hot ? '#d50000' : '#263238'}" stroke-width="4"/><line x1="${-6 * s}" y1="-12" x2="${-6 * s}" y2="12" stroke="${hot ? '#d50000' : '#263238'}" stroke-width="8"/>
          <text x="${16 * s}" y="-14" text-anchor="middle" font-size="16" font-weight="900" fill="#c62828">＋</text>`;
      }
      if (t === 'bulb') {
        const g = Math.min(1, b / 3);
        return `<line x1="-50" y1="0" x2="-18" y2="0" stroke="#263238" stroke-width="4"/><line x1="18" y1="0" x2="50" y2="0" stroke="#263238" stroke-width="4"/>
          ${cp.out ? '<circle r="18" fill="#fff" stroke="#9e9e9e" stroke-width="3" stroke-dasharray="5 4"/>' : `<circle r="18" fill="${b > 0.05 ? `rgba(255,214,0,${0.25 + 0.75 * g})` : '#fff'}" stroke="#263238" stroke-width="3"/><path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#263238" stroke-width="3"/>`}`;
      }
      if (t === 'switch') return `<line x1="-50" y1="0" x2="-20" y2="0" stroke="#263238" stroke-width="4"/><line x1="20" y1="0" x2="50" y2="0" stroke="#263238" stroke-width="4"/>
          <circle cx="-20" r="4" fill="#263238"/><circle cx="20" r="4" fill="#263238"/><line x1="-20" y1="0" x2="${cp.on ? 20 : 14}" y2="${cp.on ? 0 : -20}" stroke="#263238" stroke-width="4"/>`;
      return `<line x1="-50" y1="0" x2="-22" y2="0" stroke="#263238" stroke-width="4"/><line x1="22" y1="0" x2="50" y2="0" stroke="#263238" stroke-width="4"/>
          <rect x="-22" y="-12" width="44" height="24" fill="#fff" stroke="#263238" stroke-width="3"/><text y="6" text-anchor="middle" font-size="16">${TYPES[t].ico}</text>`;
    }
    const lead = (x1, x2) => `<line x1="${x1}" y1="0" x2="${x2}" y2="0" stroke="#b0702c" stroke-width="5" stroke-linecap="round"/>`;
    if (t === 'wire') return '<line x1="-50" y1="0" x2="50" y2="0" stroke="#d84315" stroke-width="7" stroke-linecap="round"/><line x1="-50" y1="-1.5" x2="50" y2="-1.5" stroke="#ff8a65" stroke-width="2"/>';
    if (t === 'battery') {
      const s = cp.flip ? -1 : 1;
      return `${lead(-50, -32)}${lead(32, 50)}
        <rect x="-32" y="-15" width="64" height="30" rx="6" fill="${hot ? '#e53935' : '#2e7d32'}" stroke="#1b5e20" stroke-width="2"/>
        <rect x="${s > 0 ? -32 : 4}" y="-15" width="28" height="30" rx="${s > 0 ? 6 : 0}" fill="${hot ? '#b71c1c' : '#212121'}"/>
        <rect x="${s > 0 ? 32 : -38}" y="-6" width="6" height="12" rx="2" fill="#bdbdbd"/>
        <text x="${14 * s}" y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">＋</text>
        <text x="${-18 * s}" y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">－</text>
        ${hot ? '<g class="lc-smoke"><circle cx="-8" cy="-24" r="7"/><circle cx="6" cy="-30" r="9"/><circle cx="-2" cy="-42" r="8"/></g>' : ''}`;
    }
    if (t === 'bulb') {
      const g = Math.min(1, b / 3), lit = b > 0.05 && !cp.out;
      const rays = lit && b > 1.8 ? `<g class="lc-rays" stroke="#ffb300" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="${28 * Math.cos(a * Math.PI / 180)}" y1="${-22 + 28 * Math.sin(a * Math.PI / 180)}" x2="${40 * Math.cos(a * Math.PI / 180)}" y2="${-22 + 40 * Math.sin(a * Math.PI / 180)}"/>`).join('')}</g>` : '';
      return `${lead(-50, -10)}${lead(10, 50)}
        ${lit ? `<circle cy="-22" r="${18 + 22 * g}" fill="#ffeb3b" opacity="${0.15 + 0.45 * g}"/>` : ''}${rays}
        <rect x="-11" y="-6" width="22" height="16" rx="3" fill="#9e9e9e" stroke="#616161" stroke-width="2"/>
        ${cp.out ? '<text y="-14" text-anchor="middle" font-size="12" font-weight="900" fill="#757575">拔掉了</text>' : `<circle cy="-22" r="17" fill="${lit ? `rgb(255,${Math.round(255 - 40 * g)},${Math.round(160 - 140 * g)})` : '#eceff1'}" stroke="#90a4ae" stroke-width="2" opacity=".95"/>
        <path d="M-5 -8 L-5 -22 Q0 -30 5 -22 L5 -8" fill="none" stroke="${lit ? '#ff6f00' : '#78909c'}" stroke-width="2"/>`}`;
    }
    if (t === 'switch') return `${lead(-50, -24)}${lead(24, 50)}<rect x="-30" y="-6" width="60" height="14" rx="4" fill="#795548"/>
        <circle cx="-22" cy="0" r="5" fill="#ffd54f" stroke="#5d4037"/><circle cx="22" cy="0" r="5" fill="#ffd54f" stroke="#5d4037"/>
        <line x1="-22" y1="0" x2="${cp.on ? 24 : 12}" y2="${cp.on ? -2 : -26}" stroke="#90a4ae" stroke-width="6" stroke-linecap="round"/>
        <text y="26" text-anchor="middle" font-size="12" font-weight="900" fill="#5d4037">${cp.on ? '按下（通）' : '打開（斷）'}</text>`;
    const art = { clip: '📎', coin: '🪙', eraser: '', ruler: '📏' }[t];
    const body = t === 'eraser' ? '<rect x="-20" y="-12" width="40" height="24" rx="5" fill="#f8bbd0" stroke="#c2185b" stroke-width="2"/><rect x="-20" y="-12" width="14" height="24" rx="3" fill="#64b5f6"/>' : `<text y="10" text-anchor="middle" font-size="30">${art}</text>`;
    return `<line x1="-50" y1="0" x2="-22" y2="0" stroke="#d84315" stroke-width="5"/><line x1="22" y1="0" x2="50" y2="0" stroke="#d84315" stroke-width="5"/>
      <circle cx="-22" r="4" fill="#424242"/><circle cx="22" r="4" fill="#424242"/>${body}<text y="30" text-anchor="middle" font-size="12" font-weight="900" fill="#5d4037">${TYPES[t].name}</text>`;
  }
  function compSvg(key, cp) {
    const [a, b] = ends(key), pa = npos(a), pb = npos(b), mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
    const vert = key.endsWith('v');
    let h = `<g transform="translate(${mx} ${my}) rotate(${vert ? 90 : 0})">${bodySvg(key, cp)}</g>`;
    if (OPT.num && cp.t === 'bulb' && !cp.out) h += `<text x="${mx + (vert ? -14 : 0)}" y="${my + (vert ? 5 : 40)}" text-anchor="${vert ? 'end' : 'middle'}" font-size="13" font-weight="900" fill="#e65100">亮度 ${(S.sol.bright[key] || 0).toFixed(1)}</text>`;
    if (cp.fixed) h += `<text x="${mx + (vert ? -26 : 34)}" y="${my - (vert ? 30 : 18)}" font-size="12">📌</text>`;
    return h;
  }
  function boardSvg() {
    const s = S, allow = s.task && s.task.allow;
    let h = `<rect width="${W}" height="${H}" fill="#f6fbff"/>`;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const p = npos(nid(c, r)); h += `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#cfd8dc"/>`; }
    if (allow) allow.forEach(k => { const [a, b] = ends(k), pa = npos(a), pb = npos(b); h += `<rect x="${Math.min(pa.x, pb.x) + 12}" y="${Math.min(pa.y, pb.y) - 26}" width="${Math.abs(pb.x - pa.x) - 24 || 52}" height="${Math.abs(pb.y - pa.y) + 52 - (pa.y === pb.y ? 0 : 24)}" rx="10" fill="#fff8e1" stroke="#ff8f00" stroke-width="3" stroke-dasharray="8 6"/>`; });
    // 元件
    Object.keys(s.comps).forEach(k => { h += compSvg(k, s.comps[k]); });
    // 接點（有接東西的才畫螺絲）
    const used = new Set();
    Object.keys(s.comps).forEach(k => ends(k).forEach(n => used.add(n)));
    used.forEach(n => { const p = npos(n); h += `<circle cx="${p.x}" cy="${p.y}" r="7" fill="#ffd54f" stroke="#795548" stroke-width="2"/>`; });
    // 點擊範圍
    ALL_EDGES.forEach(k => {
      if (allow && allow.indexOf(k) < 0 && !s.comps[k]) return;
      const [a, b] = ends(k), pa = npos(a), pb = npos(b);
      h += `<line data-e="${k}" x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="transparent" stroke-width="40" style="cursor:pointer"/>`;
    });
    if (s.sol.short) h += `<g><rect x="${W / 2 - 230}" y="${H - 46}" width="460" height="38" rx="12" fill="#d50000"/><text x="${W / 2}" y="${H - 21}" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">⚠️ 短路！電池發燙了，快把短路的電線拿掉！</text></g>`;
    return h;
  }
  // 電流光點
  function dotsSvg() {
    if (!OPT.flow || S.sol.short) return '';
    let h = '';
    Object.keys(S.comps).forEach(k => {
      const i = S.sol.cur[k] || 0;
      if (Math.abs(i) < 0.02) return;
      const [a, b] = ends(k), pa = npos(a), pb = npos(b), dir = i > 0 ? 1 : -1;
      const sp = Math.min(1.6, Math.abs(i) * 3);
      for (let d = 0; d < SP; d += 25) {
        let t = ((d + phase * 40 * sp) % SP) / SP;
        if (dir < 0) t = 1 - t;
        h += `<circle cx="${pa.x + (pb.x - pa.x) * t}" cy="${pa.y + (pb.y - pa.y) * t}" r="4.5" fill="#ffee58" stroke="#f57f17" stroke-width="1.5"/>`;
      }
    });
    return h;
  }
  function paintBoard() { const g = $('#lcBoard'); if (g) g.innerHTML = boardSvg(); paintDots(); paintInfo(); }
  function paintDots() { const g = $('#lcDots'); if (g) g.innerHTML = dotsSvg(); }
  function loop(ts) {
    raf = 0;
    if (!S || !view || !$('#lcDots')) return;
    const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0; lastT = ts;
    phase += dt;
    paintDots();
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); } }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function paintInfo() {
    const el = $('#lbInfo'); if (!el) return;
    const st = status(S.comps, S.sol), bulbs = Object.keys(S.comps).filter(k => S.comps[k].t === 'bulb');
    const txt = st === 'short' ? '<b style="color:#d50000">⚠️ 短路</b>：電流沒有經過燈泡，直接從電池＋極回到－極，電池會發燙，很危險！'
      : st === 'closed' ? '<b style="color:#2e7d32">✅ 通路</b>：電流繞了一圈，燈泡亮了！' : '<b style="color:#757575">⭕ 斷路</b>：電流沒有繞成一圈，燈泡不會亮。';
    const br = bulbs.length ? `<div>${bulbs.map((k, i) => `💡${i + 1}：${S.comps[k].out ? '拔掉了' : (S.sol.bright[k] > 0.05 ? '亮度 ' + S.sol.bright[k].toFixed(1) : '不亮')}`).join('<br>')}</div>` : '';
    el.innerHTML = `${txt}${OPT.num ? br : ''}`;
  }
  function toolsHtml() {
    const list = toolsOf();
    const btn = (k, ico, name, n) => `<button class="lb-tool${S.tool === k ? ' on' : ''}" data-tool="${k}"><span>${ico}</span><b>${name}</b>${n != null ? `<small>剩 ${n}</small>` : ''}</button>`;
    return list.map(k => btn(k, TYPES[k].ico, TYPES[k].name, S.left && k !== 'wire' ? S.left[k] : null)).join('') +
      btn('hand', '✋', '操作', null) + btn('erase', '🧹', '擦掉', null);
  }
  function say(m, cls) { const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }
  function changed() {
    S.sol = solve(S.comps);
    if (S.sol.short && !S.warned) { S.warned = true; ctx.snd('bad'); say('⚠️ 短路！電池的兩頭被電線直接接在一起，電池會發燙、冒煙。真的做實驗千萬不要這樣接！', 'bad'); }
    if (!S.sol.short) S.warned = false;
    paintBoard();
  }

  // ── 放元件 ──
  function placeAt(k) {
    const s = S, cp = s.comps[k], tool = s.tool;
    if (s.done) return;
    if (tool === 'hand') {
      if (!cp) return;
      if (cp.t === 'switch') { cp.on = !cp.on; ctx.snd('place'); }
      else if (cp.t === 'battery') { cp.flip = !cp.flip; ctx.snd('rotate'); say('電池轉方向了（＋－對調）。'); }
      else if (cp.t === 'bulb') { cp.out = !cp.out; ctx.snd(cp.out ? 'remove' : 'place'); say(cp.out ? '把燈泡拔掉了，看看其他燈泡會怎樣？' : '燈泡裝回去了。'); }
      else return;
      changed(); return;
    }
    if (tool === 'erase') {
      if (!cp) return;
      if (cp.fixed) { say('📌 這個是題目給的，不能拿掉喔！', 'warn'); ctx.snd('bad'); return; }
      if (s.left && cp.t !== 'wire') s.left[cp.t] = (s.left[cp.t] || 0) + 1;
      delete s.comps[k]; ctx.snd('remove'); renderTools(); changed(); return;
    }
    if (s.task && s.task.allow && s.task.allow.indexOf(k) < 0) { say('這一題只要把測試物放進虛線框裡。', 'warn'); return; }
    if (cp && cp.fixed) { say('📌 這個是題目給的，不能換掉喔！', 'warn'); ctx.snd('bad'); return; }
    if (cp && cp.t === tool) { // 同一種：開關切換、電池轉向
      if (tool === 'switch') cp.on = !cp.on; else if (tool === 'battery') cp.flip = !cp.flip; else return;
      ctx.snd('rotate'); changed(); return;
    }
    if (s.left && tool !== 'wire' && !(s.left[tool] > 0)) { say(`${TYPES[tool].name}用完了！可以用「🧹 擦掉」拿下來再放。`, 'warn'); ctx.snd('bad'); return; }
    if (cp && s.left && cp.t !== 'wire') s.left[cp.t] = (s.left[cp.t] || 0) + 1;
    if (s.left && tool !== 'wire') s.left[tool]--;
    s.comps[k] = { t: tool, on: tool === 'switch' ? false : undefined };
    ctx.snd('place'); renderTools(); changed();
  }
  function nearNode(p) {
    const c = Math.round((p.x - OX) / SP), r = Math.round((p.y - OY) / SP);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
    const q = npos(nid(c, r));
    return Math.hypot(q.x - p.x, q.y - p.y) < 30 ? nid(c, r) : -1;
  }
  function bindBoard(svg) {
    svg.addEventListener('pointerdown', ev => {
      if (!S || S.done) return;
      const p = ctx.svgPt(svg, ev);
      if (S.tool === 'wire') {
        const n = nearNode(p);
        if (n >= 0) { S.drawFrom = n; S.drew = false; ev.preventDefault(); try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } return; }
      }
      const t = ev.target.closest('[data-e]');
      if (t) { ev.preventDefault(); placeAt(t.dataset.e); }
    });
    svg.addEventListener('pointermove', ev => {
      if (!S || S.drawFrom < 0) return;
      const n = nearNode(ctx.svgPt(svg, ev));
      if (n < 0 || n === S.drawFrom) return;
      const k = edgeKey(S.drawFrom, n);
      if (k) {
        if (!S.comps[k] && !(S.task && S.task.allow && S.task.allow.indexOf(k) < 0)) { S.comps[k] = { t: 'wire' }; ctx.snd('place'); changed(); }
        S.drawFrom = n; S.drew = true;
      }
    });
    const up = ev => {
      if (!S || S.drawFrom < 0) return;
      const drew = S.drew; S.drawFrom = -1;
      if (!drew) { const el = document.elementFromPoint(ev.clientX, ev.clientY), t = el && el.closest && el.closest('[data-e]'); if (t) placeAt(t.dataset.e); }
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', () => { if (S) S.drawFrom = -1; });
  }
  function renderTools() {
    const el = $('#lcTools'); if (!el) return;
    el.innerHTML = toolsHtml();
    el.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => {
      S.tool = b.dataset.tool; ctx.snd('tap'); renderTools();
      const tip = { wire: '在兩個接點之間<b>拖曳</b>就能拉電線，也可以點兩點中間。', hand: '點<b>開關</b>切換通斷、點<b>電池</b>轉方向、點<b>燈泡</b>拔掉／裝回。', erase: '點元件就拿下來。' }[S.tool];
      say(tip || `點兩個接點的中間，放上「${TYPES[S.tool].name}」。`);
    }));
  }

  function sideHtml() {
    return `<div class="lb-side"><h4>🔎 科學小提示</h4>
      ${ctx.chk('flow', '電流方向（光點流動）', OPT.flow)}${ctx.chk('sym', '電路圖符號', OPT.sym)}${ctx.chk('num', '燈泡亮度數字', OPT.num)}
      <div class="lb-info" id="lbInfo"></div>
      <div class="lb-info" style="font-weight:600;font-size:.85rem;color:#5a4a3c">光點從電池<b>＋極</b>出發，繞一圈回到<b>－極</b>（這是電流的方向）。</div></div>`;
  }
  function renderPlay() {
    const s = S, t = s.task, k = t ? TASKS.indexOf(t) : -1;
    const title = t ? `💡 任務 ${k + 1}：${ctx.esc(t.short)}` : '💡 小小電路實驗室・自由實驗';
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : ''}
      <div class="lc-tools" id="lcTools"></div>
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="lcSvg"><g id="lcBoard"></g><g id="lcDots" pointer-events="none"></g></svg></div>
        <div class="lb-msg" id="lbMsg"></div>
        <div class="lb-row" id="lbActs">${t ? (t.quiz ? '' : '<button class="btn btn-orange" id="lcCheck">✅ 檢查</button>') : ''}<button class="btn btn-soft" id="lcClear">🧹 清空電路板</button></div>
        <div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(t); renderPlay(); } });
    bindBoard($('#lcSvg'));
    renderTools();
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); paintBoard(); }));
    const cb = $('#lcCheck'); if (cb) cb.addEventListener('click', check);
    $('#lcClear').addEventListener('click', () => {
      if (S.done) return;
      Object.keys(S.comps).forEach(k2 => { const cp = S.comps[k2]; if (cp.fixed) return; if (S.left && cp.t !== 'wire') S.left[cp.t]++; delete S.comps[k2]; });
      ctx.snd('remove'); renderTools(); changed();
    });
    if (t && t.quiz) quizHtml();
    say(t ? '選上面的工具，在電路板上接接看！' : '選上面的工具，在電路板上接電路。用「✋ 操作」可以按開關、轉電池、拔燈泡。');
    if (t && t.tools && !t.tools.wire) S.tool = Object.keys(t.tools)[0];
    renderTools();
    paintBoard(); startLoop();
  }
  function quizHtml() {
    const q = $('#lbQuiz');
    q.innerHTML = `<div class="lb-task">✍️ 哪兩個物品可以讓燈泡亮？勾選兩個：</div>
      <div class="lb-row">${['clip', 'coin', 'eraser', 'ruler'].map(k => `<label class="lb-chk" style="border:2px solid #b9e3dc;border-radius:12px;padding:4px 10px"><input type="checkbox" data-ans="${k}"><span>${TYPES[k].ico} ${TYPES[k].name}</span></label>`).join('')}
      <button class="btn btn-orange" id="lcAns">✅ 送出答案</button></div>`;
    $('#lcAns').addEventListener('click', () => {
      if (S.done) return;
      const pick = [...q.querySelectorAll('[data-ans]')].filter(x => x.checked).map(x => x.dataset.ans).sort();
      if (pick.length !== 2) { say('要勾選剛好兩個喔！', 'warn'); return; }
      S.tries++;
      if (pick.join() === S.task.answerKeys.slice().sort().join()) finish();
      else { ctx.snd('bad'); say('❌ 不太對。把每個物品都放進虛線框測試看看，燈泡亮了才是可以導電的！', 'bad'); }
    });
  }
  function check() {
    if (S.done) return;
    const why = S.task.check(S.comps, S.sol);
    S.tries++;
    if (!why) finish();
    else { ctx.snd('bad'); say('❌ ' + why, 'bad'); }
  }
  function finish() {
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k];
    s.done = true;
    const stars = ctx.triesStars(s.tries);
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
    if (document.getElementById('lcCss')) return;
    const st = document.createElement('style');
    st.id = 'lcCss';
    st.textContent = `
.lc-tools{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 8px}
.lb-tool{display:flex;flex-direction:column;align-items:center;min-width:64px;padding:4px 8px;border:2px solid #f0d58a;border-radius:14px;background:#fffdf3;cursor:pointer;font-family:inherit;color:#5a4a3c}
.lb-tool span{font-size:1.5rem;line-height:1.2}.lb-tool b{font-size:.85rem}.lb-tool small{font-size:.72rem;color:#8a7a6a}
.lb-tool.on{background:#f2b705;border-color:#d39e00;color:#fff;box-shadow:0 4px 10px rgba(0,0,0,.15)}.lb-tool.on small{color:#fff}
.lc-smoke circle{fill:#9e9e9e;opacity:.6;animation:lcSmoke 1.2s ease-out infinite}
.lc-smoke circle:nth-child(2){animation-delay:.4s}.lc-smoke circle:nth-child(3){animation-delay:.8s}
@keyframes lcSmoke{0%{transform:translateY(6px);opacity:.7}100%{transform:translateY(-18px);opacity:0}}
.lc-rays{animation:lcRay .8s ease-in-out infinite alternate}
@keyframes lcRay{from{opacity:.4}to{opacity:1}}
`;
    document.head.appendChild(st);
  }

  function startTask(k) { S = newScene(TASKS[k]); view = 'play'; ctx.enter(api); render(); }
  function startFree() { S = newScene(null); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) { injectCss(); renderPlay(); } }

  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;">電路板上的<b>接點</b>排成格子，兩個接點中間可以放電池、燈泡、開關或電線。電流要從電池<b>＋極</b>繞一圈回到<b>－極</b>，燈泡才會亮！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free"><span class="pz-lv-name">💡 自由接電路</span><span class="pz-lv-sub">電池串聯並聯、燈泡串聯並聯、導體測試、短路警告</span></button></div>
      <h4>🏆 任務挑戰（一次成功 3 ⭐）</h4>
      <div class="pz-levels">${TASKS.map((t, k) => {
        const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
        return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
      }).join('')}</div>`;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null; stopLoop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) S.drawFrom = -1; },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      solve, status, ends, edgeKey, state: () => S, startTask, startFree, placeAt, check, P0,
      setTool: t => { S.tool = t; },
      // 自動測試：課本上的現象都要算得出來，每個任務的答案都會過關
      checkAll() {
        const errs = [];
        const mk = o => { const c = {}; Object.keys(o).forEach(k => { c[k] = typeof o[k] === 'string' ? { t: o[k], on: o[k] === 'switch' ? true : undefined } : Object.assign({}, o[k]); }); return c; };
        const loopWith = (top, extra) => mk(Object.assign({ '1,1,v': 'wire', '5,1,v': 'wire', '1,2,h': 'wire', '2,2,h': 'wire', '3,2,h': 'wire', '4,2,h': 'wire', '1,1,h': 'wire', '2,1,h': 'wire', '3,1,h': 'wire', '4,1,h': 'wire' }, top, extra || {}));
        const one = solve(loopWith({ '1,2,h': 'battery', '4,1,h': 'bulb' })), b1 = one.bright['4,1,h'];
        const two = solve(loopWith({ '1,2,h': 'battery', '2,2,h': 'battery', '4,1,h': 'bulb' })).bright['4,1,h'];
        const opp = solve(loopWith({ '1,2,h': 'battery', '2,2,h': { t: 'battery', flip: true }, '4,1,h': 'bulb' })).bright['4,1,h'];
        const ser = solve(loopWith({ '1,2,h': 'battery', '3,1,h': 'bulb', '4,1,h': 'bulb' }));
        if (!(b1 > 0.95 && b1 < 1.05)) errs.push('一顆電池一顆燈泡＝標準亮度');
        if (!(two > 3)) errs.push('電池串聯要更亮');
        if (!(opp < 0.01)) errs.push('電池反接抵消');
        if (!(ser.bright['3,1,h'] < 0.35 && ser.bright['3,1,h'] > 0.15)) errs.push('燈泡串聯變暗');
        if (solve(loopWith({ '1,2,h': 'battery', '3,1,h': 'bulb', '4,1,h': { t: 'bulb', out: true } })).bright['3,1,h'] > 0.01) errs.push('串聯拔一顆全滅');
        const sh = solve(loopWith({ '1,2,h': 'battery', '4,1,h': 'bulb' }, { '1,2,v': 'wire', '1,3,h': 'wire', '2,3,h': 'wire', '2,2,v': 'wire' }));
        if (!sh.short) errs.push('短路偵測');
        // 電池並聯：亮度跟一顆差不多
        const par = solve(loopWith({ '1,2,h': 'battery', '4,1,h': 'bulb' }, { '1,2,v': 'wire', '1,3,h': 'battery', '2,2,v': 'wire' }));
        if (par.short || Math.abs(par.bright['4,1,h'] - b1) > 0.15) errs.push('電池並聯亮度不變');
        // 每個任務的答案
        TASKS.forEach(t => {
          if (t.quiz) {
            TOOL_ORDER.slice(4).forEach(o => {
              const c = mk(Object.assign({}, t.pre)); c['3,3,h'] = { t: o };
              const lit = status(c, solve(c)) === 'closed';
              if (lit !== (t.answerKeys.indexOf(o) >= 0)) errs.push(`${t.id} ${o}`);
            });
            const c0 = mk(t.pre); if (status(c0, solve(c0)) !== 'open') errs.push(`${t.id} 一開始就亮`);
            return;
          }
          const c = mk(Object.assign({}, t.pre, t.answer));
          const why = t.check(c, solve(c));
          if (why) errs.push(`${t.id}：${why}`);
          if (!t.check(mk(t.pre), solve(mk(t.pre)))) errs.push(`${t.id} 一開始就過關`);
          const cnt = {}; Object.keys(t.answer).forEach(k => { const ty = t.answer[k]; if (ty !== 'wire') cnt[ty] = (cnt[ty] || 0) + 1; });
          Object.keys(cnt).forEach(ty => { if ((t.tools[ty] || 0) < cnt[ty]) errs.push(`${t.id} ${ty} 不夠`); });
        });
        // 燈泡串聯當任務 3 的答案不能過關
        const t3 = TASKS[2], bad3 = mk({ '1,2,h': 'battery', '3,1,h': 'bulb', '4,1,h': 'bulb', '2,2,h': 'wire', '3,2,h': 'wire', '4,2,h': 'wire', '5,1,v': 'wire', '1,1,v': 'wire', '1,1,h': 'wire', '2,1,h': 'wire' });
        if (!t3.check(bad3, solve(bad3))) errs.push('任務 3 串聯不能過關');
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabCircuit = api;
})();
