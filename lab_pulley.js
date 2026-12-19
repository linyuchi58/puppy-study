// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：⚙️ 滑輪齒輪工坊（v3.58.0，國小六年級「簡單機械」，接在槓桿平衡工坊後面）
// 老師 2026-12-12 選的新實驗室。分成兩半：
//   🪝 滑輪：定滑輪（不省力、改變方向）、動滑輪（省一半力、繩子要拉兩倍長、往上拉）、滑輪組（撐住重物的繩子有幾段，力就變成幾分之一）。
//        學生用手拖彈簧秤拉繩子，彈簧秤顯示要出多少「公克重」，旁邊的尺量手拉了幾公分、重物升高幾公分。
//        物理只用理想狀況（不算滑輪本身的重量和摩擦）：力 ＝ 重物 ÷ 段數；重物升高 ＝ 手拉的長度 ÷ 段數。
//   ⚙️ 齒輪：咬在一起的齒輪轉的方向相反；中間多一個齒輪方向又反過來；用鏈條連接方向一樣（腳踏車）。
//        圈數比：小齒輪轉的圈數 × 小齒輪齒數 ＝ 大齒輪轉的圈數 × 大齒輪齒數（每咬一齒就前進一齒）。
//        學生可以用手指轉馬達齒輪，或按「▶ 轉 1 圈」，每個齒輪上有紅點和圈數計數。
// 任務 6 個（滑輪 3、齒輪 3），一次成功 3 星、第二次 2 星、之後 1 星。關卡代號 pgP1-3、pgG1-3。
(function () {
  'use strict';

  const W = 800, H = 530;
  const PX_CM = 10;                       // 10 點＝1 公分
  const LIFT_CM = 6;                      // 任務：重物要升高 6 公分（到虛線）
  const TEETH = [8, 12, 16, 24, 36];
  const R_PER_TOOTH = 3;                  // 齒輪節圓半徑＝齒數 × 3
  const GY = 250;                         // 齒輪中心的高度

  // ── 滑輪的裝法 ── n＝撐住重物的繩子段數；up＝手要往上拉
  const RIGS = {
    fixed: { name: '定滑輪', n: 1, up: false, ico: '⬇️' },
    movable: { name: '動滑輪', n: 2, up: true, ico: '⬆️' },
    block2: { name: '滑輪組（2 段）', n: 2, up: false, ico: '⬇️' },
    block3: { name: '滑輪組（3 段）', n: 3, up: false, ico: '⬇️' },
    block4: { name: '滑輪組（4 段）', n: 4, up: false, ico: '⬇️' }
  };
  const LOADS = [50, 100, 200, 300, 400];

  // ── 任務 ──
  // 滑輪：rigs＝可以選的裝法、load＝重物、hand＝手最多出多少公克重（0＝不限）、quiz＝拉上去以後的問題、answer＝自動測試用
  // 齒輪：A＝馬達齒輪齒數、pick＝學生要選的那個齒輪、turns＝測試時馬達轉幾圈
  const TASKS = [
    { id: 'pgP1', kind: 'pulley', ico: '1️⃣', short: '升旗的定滑輪', desc: '定滑輪省力嗎？', xp: 5,
      text: '旗桿頂端有一個<b>定滑輪</b>。往下拉繩子，把 <b>200 公克</b>的水桶拉到虛線那麼高，再看看彈簧秤：要出多少力？',
      rigs: ['fixed'], load: 200, hand: 0, answer: 'fixed',
      quiz: { q: '用定滑輪拉 200 公克的水桶，彈簧秤是多少公克重？', opts: [100, 200, 400], ans: 200, unit: '公克重' },
      learn: '定滑輪<b>不省力</b>：重物 200 公克，手也要出 200 公克重。<br>但它可以<b>改變施力的方向</b>：手往下拉，水桶往上升。升旗、窗簾就是用定滑輪！' },
    { id: 'pgP2', kind: 'pulley', ico: '2️⃣', short: '小力氣動滑輪', desc: '手只有 120 公克重的力', xp: 6,
      text: '你的手最多只能出 <b>120 公克重</b>的力，水桶有 <b>200 公克</b>。選一種滑輪，把水桶拉到虛線！',
      rigs: ['fixed', 'movable'], load: 200, hand: 120, answer: 'movable',
      quiz: { q: '水桶升高了 6 公分，你的手拉了幾公分的繩子？', opts: [3, 6, 12], ans: 12, unit: '公分' },
      learn: '動滑輪跟著重物一起上升，有 <b>2 段繩子</b>一起撐住重物，所以只要出<b>一半的力</b>（100 公克重）。<br>可是繩子要拉<b>兩倍長</b>：水桶升高 6 公分，手要拉 12 公分。<b>省力就會費距離</b>，力氣和距離不能同時都省！' },
    { id: 'pgP3', kind: 'pulley', ico: '3️⃣', short: '滑輪組大力士', desc: '最少要幾段繩子？', xp: 8,
      text: '手最多出 <b>100 公克重</b>，石頭有 <b>350 公克</b>。要選哪一種滑輪組才拉得動？（越少段越好，但要拉得動）',
      rigs: ['fixed', 'movable', 'block3', 'block4'], load: 350, hand: 100, answer: 'block4',
      learn: '撐住重物的繩子有幾段，力就變成幾分之一：350 ÷ 3 ≈ 117（拉不動），350 ÷ 4 ≈ 88（拉得動）。<br>段數越多越省力，但手要拉的繩子也越長（升高 6 公分要拉 24 公分）。工地的起重機就是用很多段繩子的滑輪組！' },
    { id: 'pgG1', kind: 'gear', ico: '4️⃣', short: '慢慢轉的大齒輪', desc: '馬達 3 圈、大齒輪 1 圈', xp: 6, layout: 'mesh2', A: 12, turns: 3, answer: { B: 36 },
      text: '馬達上是 <b>12 齒</b>的小齒輪。幫它配一個齒輪，讓<b>馬達轉 3 圈的時候，這個齒輪剛好轉 1 圈</b>。',
      learn: '每咬一齒就前進一齒：馬達轉 3 圈＝走了 12 × 3 ＝ 36 齒，所以 <b>36 齒</b>的齒輪剛好轉 1 圈。<br>大齒輪轉得慢、但是轉起來<b>比較有力</b>；時鐘裡的時針就是靠很多大小齒輪變慢的。' },
    { id: 'pgG2', kind: 'gear', ico: '5️⃣', short: '風車同方向', desc: '方向一樣，而且更快', xp: 8, layout: 'mesh3opt', A: 24, turns: 1, answer: { idler: true, C: 12 },
      text: '馬達是 <b>24 齒</b>，要帶動風車的齒輪。請讓風車<b>和馬達轉的方向一樣</b>，而且<b>轉得比馬達快</b>！（可以在中間加一個齒輪）',
      learn: '兩個齒輪咬在一起，<b>轉的方向相反</b>；中間再加一個齒輪，方向又反過來，所以第一個和第三個<b>方向一樣</b>。<br>風車齒輪比馬達小（齒數少），就轉得比較快。有趣的是：<b>中間那個齒輪不管多大，都不會改變快慢</b>，只會改變方向！' },
    { id: 'pgG3', kind: 'gear', ico: '🚲', short: '腳踏車變速', desc: '踩 1 圈、輪子轉 3 圈', xp: 8, layout: 'bike', A: 36, turns: 1, answer: { B: 12 },
      text: '腳踏車的前齒盤有 <b>36 齒</b>，用鏈條連到後輪的飛輪。選一個飛輪，讓<b>踩踏板 1 圈，後輪剛好轉 3 圈</b>。',
      learn: '鏈條每走一齒，兩個齒輪都轉一齒：前面 36 齒轉 1 圈，鏈條走 36 齒，後面 <b>12 齒</b>的飛輪就轉 36 ÷ 12 ＝ 3 圈。<br>用鏈條連接的兩個齒輪<b>轉的方向一樣</b>。騎上坡換成大的飛輪比較省力，平路換小的飛輪騎得快！' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `滑輪齒輪・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ── 物理（純函式，自動測試也用） ──
  const force = (load, n) => load / n;                         // 公克重
  const liftOf = (pull, n) => pull / n;                        // 重物升高（跟手拉的長度同單位）
  const gearR = t => t * R_PER_TOOTH;
  // gears：[{ t, link:'mesh'|'chain' }]，第 0 個是馬達；回傳每個齒輪「馬達轉 1 圈時轉幾圈」（正＝同方向）
  function ratios(gears) {
    const out = [1];
    for (let i = 1; i < gears.length; i++) {
      const sign = gears[i].link === 'chain' ? 1 : -1;
      out.push(out[i - 1] * sign * gears[i - 1].t / gears[i].t);
    }
    return out;
  }

  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0;
  const OPT = { force: true, dist: true, seg: true, turns: true, dir: true, teeth: true };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_pulley_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_pulley_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);
  const fmt = (x, d) => { const v = Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0); return String(v); };

  // kind：'pulley'｜'gear'；task 可以是 null（自由實驗）
  function newScene(kind, task) {
    const s = { kind, task, tries: 0, done: false, phase: 'build', t0: Date.now(), msg: '', mcls: '', drag: null };
    if (kind === 'pulley') {
      s.rig = task ? task.rigs[0] : 'fixed';
      s.load = task ? task.load : 200;
      s.hand = task ? task.hand : 0;
      s.pull = 0;            // 手拉了多長（點）
      s.stretch = 0;         // 拉不動時彈簧拉長的樣子
      s.stuckRig = '';       // 這個裝法已經算過一次失敗
    } else {
      s.layout = task ? task.layout : 'mesh2';
      s.A = task ? task.A : 12;
      s.B = task && task.layout === 'bike' ? 24 : (task ? 16 : 24);
      s.C = 16;
      s.idler = false;
      s.mode = 'mesh';       // 自由實驗：mesh／chain
      s.three = false;       // 自由實驗：加第三個齒輪
      s.ang = 0;             // 馬達轉了幾度（累計）
      s.anim = null;         // { to, speed, then }
    }
    return s;
  }

  // ════════════════════════════════════════════════════════════════════
  //  🪝 滑輪
  // ════════════════════════════════════════════════════════════════════
  const FLOOR = 470, LOAD_H = 50, LOAD_W = 74, LOAD_TOP0 = FLOOR - LOAD_H, CEIL = 34;
  const TARGET_TOP = LOAD_TOP0 - LIFT_CM * PX_CM;
  const HAND_UP0 = 260;                        // 動滑輪：彈簧秤一開始的高度（往上拉）
  const handDown0 = rig => Math.min(250, 369 - maxPull(rig));   // 往下拉：段數多的要拉很長，起點放高一點，才不會拉出畫面
  function maxPull(rig) { const r = RIGS[rig]; return r.n * (LIFT_CM + 0.5) * PX_CM; }
  function pulleyState() {
    const s = S, r = RIGS[s.rig], F = force(s.load, r.n);
    const stuck = s.hand > 0 && F > s.hand + 1e-9;
    const lift = stuck ? 0 : liftOf(s.pull, r.n);
    return { r, F, stuck, lift, loadTop: LOAD_TOP0 - lift };
  }
  function scaleSvg(x, y, reading, max, stuck, up) {
    // 彈簧秤：上面（或下面）是手，指針位置照讀數
    const full = Math.max(max, 1), k = Math.min(1, reading / full);
    const handY = up ? y - 34 : y + 96;
    return `<g data-drag="hand" style="cursor:grab">
      <rect x="${x - 40}" y="${y - 46}" width="80" height="188" fill="transparent"/>
      <rect x="${x - 15}" y="${y}" width="30" height="80" rx="7" fill="#eceff1" stroke="#455a64" stroke-width="2.5"/>
      <rect x="${x - 6}" y="${y + 8}" width="12" height="64" fill="#fff" stroke="#b0bec5"/>
      <rect x="${x - 6}" y="${y + 8 + (up ? 64 - 64 * k : 0)}" width="12" height="${64 * k}" fill="${stuck ? '#e53935' : '#26a69a'}"/>
      ${OPT.force ? `<rect x="${x + 20}" y="${y + 26}" width="${stuck ? 132 : 104}" height="28" rx="8" fill="${stuck ? '#ffebee' : '#e0f2f1'}" stroke="${stuck ? '#e53935' : '#26a69a'}" stroke-width="2"/>
      <text x="${x + 28}" y="${y + 46}" font-size="15" font-weight="900" fill="${stuck ? '#c62828' : '#00695c'}">${fmt(reading, 1)} 公克重${stuck ? ' 😣' : ''}</text>` : ''}
      <text x="${x}" y="${handY}" text-anchor="middle" font-size="34">${up ? '✊' : '✊'}</text>
      <text x="${x}" y="${up ? handY - 30 : handY + 22}" text-anchor="middle" font-size="12" font-weight="900" fill="#e65100">${up ? '⬆ 往上拉' : '⬇ 往下拉'}</text></g>`;
  }
  function wheel(cx, cy, r, fill) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill || '#b0bec5'}" stroke="#37474f" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${r - 7}" fill="none" stroke="#78909c" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="4" fill="#37474f"/>`;
  }
  function loadSvg(cx, top) {
    const t = S.task, isRock = t && t.load === 350;
    return `<g><line x1="${cx}" y1="${top - 14}" x2="${cx}" y2="${top}" stroke="#555" stroke-width="3"/>
      <rect x="${cx - LOAD_W / 2}" y="${top}" width="${LOAD_W}" height="${LOAD_H}" rx="${isRock ? 20 : 8}" fill="${isRock ? '#9e9e9e' : '#42a5f5'}" stroke="${isRock ? '#424242' : '#1565c0'}" stroke-width="3"/>
      <text x="${cx}" y="${top + 22}" text-anchor="middle" font-size="18">${isRock ? '🪨' : '🪣'}</text>
      <text x="${cx}" y="${top + 42}" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">${S.load}g</text></g>`;
  }
  function pulleySvg() {
    const s = S, st = pulleyState(), r = st.r, n = r.n;
    let h = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>
      <rect x="120" y="${CEIL - 16}" width="560" height="16" fill="#8d6e63"/><path d="${Array.from({ length: 28 }, (_, i) => `M${124 + i * 20} ${CEIL - 16} l-10 -12`).join('')}" stroke="#8d6e63" stroke-width="2"/>
      <rect x="40" y="${FLOOR}" width="720" height="12" rx="6" fill="#a1887f"/>`;
    // 目標虛線（任務才有）
    if (s.task) {
      const ok = st.loadTop <= TARGET_TOP + 0.5;
      h += `<line x1="150" y1="${TARGET_TOP}" x2="660" y2="${TARGET_TOP}" stroke="${ok ? '#43a047' : '#ff7043'}" stroke-width="2.5" stroke-dasharray="10 7"/>
        <text x="152" y="${TARGET_TOP - 6}" font-size="13" font-weight="900" fill="${ok ? '#2e7d32' : '#e64a19'}">🚩 拉到這裡（升高 ${LIFT_CM} 公分）</text>`;
    }
    const segCol = OPT.seg ? '#e65100' : '#5d4037', rope = '#5d4037';
    const lt = st.loadTop;
    let handX, handY;
    if (s.rig === 'fixed') {
      const wx = 400, wy = 80, wr = 40;
      h += `<line x1="${wx}" y1="${CEIL}" x2="${wx}" y2="${wy}" stroke="#555" stroke-width="5"/>`;
      handX = wx + wr; handY = handDown0(s.rig) + (st.stuck ? s.stretch : s.pull);
      h += `<line x1="${wx - wr}" y1="${wy}" x2="${wx - wr}" y2="${lt - 14}" stroke="${segCol}" stroke-width="4"/>
        <line x1="${handX}" y1="${wy}" x2="${handX}" y2="${handY}" stroke="${rope}" stroke-width="4"/>
        <path d="M${wx - wr} ${wy} A${wr} ${wr} 0 0 1 ${wx + wr} ${wy}" fill="none" stroke="${rope}" stroke-width="4"/>`;
      h += wheel(wx, wy, wr);
      if (OPT.seg) h += `<text x="${wx - wr - 10}" y="${(wy + lt) / 2}" text-anchor="end" font-size="13" font-weight="900" fill="${segCol}">撐住重物 1 段</text>`;
      h += loadSvg(wx - wr, lt);
      if (OPT.seg) h += `<text x="${wx + wr + 12}" y="${wy - 8}" font-size="12" font-weight="800" fill="#546e7a">定滑輪（固定不動）</text>`;
      h += scaleSvg(handX, handY, st.stuck ? s.hand : st.F, Math.max(s.hand || 0, s.load, 200), st.stuck, false);
    } else if (s.rig === 'movable') {
      const wr = 28, wx = 400, wy = lt - 42;
      const ax = wx - wr, hx = wx + wr;
      handX = hx; handY = HAND_UP0 - (st.stuck ? s.stretch : s.pull);
      h += `<rect x="${ax - 10}" y="${CEIL}" width="20" height="8" fill="#5d4037"/>
        <line x1="${ax}" y1="${CEIL + 8}" x2="${ax}" y2="${wy}" stroke="${segCol}" stroke-width="4"/>
        <line x1="${hx}" y1="${wy}" x2="${hx}" y2="${handY + 80}" stroke="${segCol}" stroke-width="4"/>
        <path d="M${ax} ${wy} A${wr} ${wr} 0 0 0 ${hx} ${wy}" fill="none" stroke="${rope}" stroke-width="4"/>`;
      h += wheel(wx, wy, wr, '#ffcc80');
      h += `<line x1="${wx}" y1="${wy}" x2="${wx}" y2="${lt}" stroke="#555" stroke-width="4"/>`;
      if (OPT.seg) h += `<text x="${ax - 10}" y="${(CEIL + wy) / 2 + 30}" text-anchor="end" font-size="13" font-weight="900" fill="${segCol}">① 段</text><text x="${hx + 50}" y="${wy - 20}" font-size="13" font-weight="900" fill="${segCol}">② 段</text>
        <text x="${ax - 10}" y="${wy + 4}" text-anchor="end" font-size="12" font-weight="800" fill="#e65100">動滑輪（跟著重物動）</text>`;
      h += loadSvg(wx, lt);
      h += scaleSvg(handX, handY, st.stuck ? s.hand : st.F, Math.max(s.hand || 0, s.load, 200), st.stuck, true);
    } else {
      // 滑輪組：上面一組定滑輪、下面一組動滑輪，中間 n 段繩子撐住重物；拉的繩子從右邊的導輪往下
      const cx = 360, topY = 80, botY = lt - 44, gap = 24, x0 = cx - (n - 1) * gap / 2;
      h += `<line x1="${cx}" y1="${CEIL}" x2="${cx}" y2="${topY - 30}" stroke="#555" stroke-width="5"/>
        <rect x="${x0 - 24}" y="${topY - 30}" width="${(n - 1) * gap + 48}" height="52" rx="22" fill="#b0bec5" stroke="#37474f" stroke-width="3"/>
        <rect x="${x0 - 24}" y="${botY - 22}" width="${(n - 1) * gap + 48}" height="52" rx="22" fill="#ffcc80" stroke="#8d5a2b" stroke-width="3"/>`;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * gap;
        h += `<line x1="${x}" y1="${topY}" x2="${x}" y2="${botY}" stroke="${segCol}" stroke-width="4"/>`;
        if (OPT.seg) h += `<circle cx="${x}" cy="${(topY + botY) / 2}" r="10" fill="#fff" stroke="${segCol}" stroke-width="2"/><text x="${x}" y="${(topY + botY) / 2 + 5}" text-anchor="middle" font-size="12" font-weight="900" fill="${segCol}">${i + 1}</text>`;
      }
      const px = 560, py = topY - 4, pr = 20;
      handX = px + pr; handY = handDown0(s.rig) + (st.stuck ? s.stretch : s.pull);
      h += `<line x1="${x0 + (n - 1) * gap}" y1="${topY - 24}" x2="${px}" y2="${py - pr}" stroke="${rope}" stroke-width="4"/>
        <line x1="${px}" y1="${CEIL}" x2="${px}" y2="${py}" stroke="#555" stroke-width="4"/>
        <path d="M${px} ${py - pr} A${pr} ${pr} 0 0 1 ${px + pr} ${py}" fill="none" stroke="${rope}" stroke-width="4"/>
        <line x1="${handX}" y1="${py}" x2="${handX}" y2="${handY}" stroke="${rope}" stroke-width="4"/>`;
      h += wheel(px, py, pr);
      h += `<text x="${cx}" y="${topY + 2}" text-anchor="middle" font-size="12" font-weight="900" fill="#263238">定滑輪</text>
        <text x="${cx}" y="${botY + 10}" text-anchor="middle" font-size="12" font-weight="900" fill="#5d4037">動滑輪</text>
        <line x1="${cx}" y1="${botY + 30}" x2="${cx}" y2="${lt - 14}" stroke="#555" stroke-width="4"/>`;
      if (OPT.seg) h += `<text x="${x0 - 30}" y="${(topY + botY) / 2 + 5}" text-anchor="end" font-size="13" font-weight="900" fill="${segCol}">撐住重物 ${n} 段</text>`;
      h += loadSvg(cx, lt);
      h += scaleSvg(handX, handY, st.stuck ? s.hand : st.F, Math.max(s.hand || 0, s.load, 200), st.stuck, false);
    }
    // 尺：手拉了幾公分、重物升高幾公分
    if (OPT.dist) {
      const pullCm = (st.stuck ? 0 : s.pull) / PX_CM, liftCm = st.lift / PX_CM;
      h += `<g font-weight="900"><rect x="130" y="50" width="150" height="70" rx="12" fill="#fff" stroke="#b9e3dc" stroke-width="2"/>
        <text x="142" y="76" font-size="14" fill="#e65100">✊ 手拉 ${fmt(pullCm, 1)} 公分</text>
        <text x="142" y="104" font-size="14" fill="#1565c0">${S.task && S.task.load === 350 ? '🪨' : '🪣'} 升高 ${fmt(liftCm, 1)} 公分</text></g>`;
      // 重物旁邊的小尺
      h += `<g><line x1="100" y1="${LOAD_TOP0}" x2="100" y2="${LOAD_TOP0 - 90}" stroke="#90a4ae" stroke-width="2"/>`;
      for (let c = 0; c <= 9; c++) h += `<line x1="${c % 5 ? 95 : 90}" y1="${LOAD_TOP0 - c * PX_CM}" x2="100" y2="${LOAD_TOP0 - c * PX_CM}" stroke="#90a4ae" stroke-width="2"/>${c % 5 ? '' : `<text x="86" y="${LOAD_TOP0 - c * PX_CM + 4}" text-anchor="end" font-size="11" fill="#78909c">${c}</text>`}`;
      h += `<text x="100" y="${LOAD_TOP0 - 98}" text-anchor="middle" font-size="11" font-weight="800" fill="#78909c">公分</text>
        <polygon points="103,${st.loadTop} 113,${st.loadTop - 5} 113,${st.loadTop + 5}" fill="#1565c0"/></g>`;
    }
    if (s.hand) h += `<text x="${W - 16}" y="${H - 16}" text-anchor="end" font-size="13" font-weight="900" fill="#6d4c41">💪 你的手最多出 ${s.hand} 公克重</text>`;
    return h;
  }
  function pulleyInfo() {
    const s = S, st = pulleyState(), n = st.r.n;
    let v;
    if (st.stuck) v = `😣 <b style="color:#c62828">拉不動！</b>要出 ${fmt(st.F, 1)} 公克重，比你的 ${s.hand} 公克重還大。換一種滑輪試試。`;
    else if (!s.pull) v = st.r.up ? '把彈簧秤<b>往上</b>拖，拉起重物！' : '把彈簧秤<b>往下</b>拖，拉起重物！';
    else v = `重物升高了 ${fmt(st.lift / PX_CM, 1)} 公分。`;
    const calc = OPT.force ? `<div>重物 ${s.load}g ÷ ${n} 段 ＝ <b>${fmt(st.F, 1)} 公克重</b></div>` : '<div style="color:#888">勾選「彈簧秤讀數」可以看要出多少力</div>';
    return `<div>裝法：<b>${st.r.name}</b></div>${calc}${OPT.dist && s.pull && !st.stuck ? `<div>手拉 ${fmt(s.pull / PX_CM, 1)} ＝ 升高 ${fmt(st.lift / PX_CM, 1)} × ${n}</div>` : ''}<div style="margin-top:4px">${v}</div>`;
  }
  function pulleyCtl() {
    const s = S, t = s.task;
    const rigs = t ? t.rigs : Object.keys(RIGS);
    let h = `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">🪝 裝法：</b>${rigs.map(k => `<button class="btn ${s.rig === k ? 'btn-orange' : 'btn-soft'}" data-rig="${k}">${RIGS[k].ico} ${RIGS[k].name}</button>`).join('')}</div>`;
    if (!t) h += `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">🪣 重物：</b>${LOADS.map(g => `<button class="btn ${s.load === g ? 'btn-orange' : 'btn-soft'}" data-load="${g}">${g}g</button>`).join('')}</div>`;
    return h;
  }

  // ════════════════════════════════════════════════════════════════════
  //  ⚙️ 齒輪
  // ════════════════════════════════════════════════════════════════════
  // 回傳 [{ t, x, y, link, role, label }]，第 0 個是馬達
  function gearList() {
    const s = S, L = s.layout;
    let g;
    if (L === 'bike') g = [{ t: s.A, link: '', label: '前齒盤' }, { t: s.B, link: 'chain', label: '後飛輪' }];
    else if (L === 'mesh3opt') g = s.idler ? [{ t: s.A, link: '', label: '馬達' }, { t: 16, link: 'mesh', label: '中間齒輪' }, { t: s.C, link: 'mesh', label: '風車' }] : [{ t: s.A, link: '', label: '馬達' }, { t: s.C, link: 'mesh', label: '風車' }];
    else if (L === 'mesh2') g = [{ t: s.A, link: '', label: '馬達' }, { t: s.B, link: 'mesh', label: '齒輪' }];
    else {   // free
      if (s.mode === 'chain') g = [{ t: s.A, link: '', label: 'A（馬達）' }, { t: s.B, link: 'chain', label: 'B' }];
      else { g = [{ t: s.A, link: '', label: 'A（馬達）' }, { t: s.B, link: 'mesh', label: 'B' }]; if (s.three) g.push({ t: s.C, link: 'mesh', label: 'C' }); }
    }
    // 位置：咬合的緊貼在一起；鏈條的分開
    let x = 0;
    g.forEach((it, i) => {
      it.r = gearR(it.t);
      if (i) x += it.link === 'chain' ? Math.max(260, g[i - 1].r + it.r + 90) : g[i - 1].r + it.r;
      it.x = x; it.y = GY;
    });
    const minX = g[0].x - g[0].r, maxX = g[g.length - 1].x + g[g.length - 1].r, off = W / 2 - (minX + maxX) / 2 + (L === 'bike' ? 30 : 0);
    g.forEach(it => { it.x += off; });
    const rt = ratios(g);
    g.forEach((it, i) => { it.ratio = rt[i]; it.ang = s.ang * rt[i]; });
    return g;
  }
  function gearPath(t, r) {
    const ro = r + 4.5, ri = r - 4.5, step = Math.PI * 2 / t;
    let d = '';
    for (let i = 0; i < t; i++) {
      const a = i * step;
      const pts = [[ri, a], [ro, a + step * 0.18], [ro, a + step * 0.5], [ri, a + step * 0.68]];
      pts.forEach(([rr, aa], k) => { d += `${i || k ? 'L' : 'M'}${(rr * Math.cos(aa)).toFixed(1)} ${(rr * Math.sin(aa)).toFixed(1)}`; });
    }
    return d + 'Z';
  }
  const COLS = ['#ef6c00', '#1e88e5', '#43a047'];
  function gearSvg(g, i, drv) {
    const c = COLS[i % 3], hub = Math.max(6, g.r * 0.18);
    const spokes = [0, 60, 120].map(a => `<line x1="${(-g.r * 0.62 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y1="${(-g.r * 0.62 * Math.sin(a * Math.PI / 180)).toFixed(1)}" x2="${(g.r * 0.62 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(g.r * 0.62 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#fff" stroke-width="3" opacity=".6"/>`).join('');
    // 咬合時第二個齒輪要錯開半齒才會看起來咬住
    const phase = i && g.link === 'mesh' && (i % 2) ? 180 / g.t : 0;
    return `<g transform="translate(${g.x.toFixed(1)} ${g.y})"${drv ? ' data-drag="gear" style="cursor:grab"' : ''}>
      <g transform="rotate(${(g.ang + phase).toFixed(2)})"><path d="${gearPath(g.t, g.r)}" fill="${c}" stroke="#263238" stroke-width="2"/>${spokes}
      <circle cx="0" cy="0" r="${hub}" fill="#eceff1" stroke="#263238" stroke-width="2"/>
      <circle cx="${(g.r * 0.72).toFixed(1)}" cy="0" r="${Math.max(4, g.r * 0.1).toFixed(1)}" fill="#e53935" stroke="#fff" stroke-width="2"/></g>
      ${drv ? `<circle cx="0" cy="0" r="${g.r + 6}" fill="transparent"/>` : ''}</g>`;
  }
  function tangents(a, b) {
    const d = b.x - a.x, th = Math.acos(Math.max(-1, Math.min(1, (a.r - b.r) / d)));
    const ra = a.r + 4, rb = b.r + 4;
    return [[a.x + ra * Math.cos(th), a.y - ra * Math.sin(th), b.x + rb * Math.cos(th), b.y - rb * Math.sin(th)],
      [a.x + ra * Math.cos(th), a.y + ra * Math.sin(th), b.x + rb * Math.cos(th), b.y + rb * Math.sin(th)]];
  }
  function gearSceneSvg() {
    const s = S, g = gearList();
    let h = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>`;
    // 腳踏車：後輪
    if (s.layout === 'bike') {
      const b = g[1], R = 150;
      h += `<g transform="translate(${b.x} ${b.y}) rotate(${b.ang.toFixed(2)})"><circle r="${R}" fill="none" stroke="#424242" stroke-width="12"/><circle r="${R - 8}" fill="none" stroke="#9e9e9e" stroke-width="2"/>
        ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="0" x2="${(R * Math.cos(i * Math.PI / 6)).toFixed(1)}" y2="${(R * Math.sin(i * Math.PI / 6)).toFixed(1)}" stroke="#bdbdbd" stroke-width="2"/>`).join('')}
        <circle cx="${R - 6}" cy="0" r="9" fill="#fdd835" stroke="#424242" stroke-width="2"/></g>`;
    }
    // 鏈條
    g.forEach((it, i) => {
      if (i && it.link === 'chain') {
        const tg = tangents(g[i - 1], it), off = (-(s.ang * g[i - 1].r * Math.PI / 180) % 16).toFixed(1);
        tg.forEach(l => { h += `<line x1="${l[0].toFixed(1)}" y1="${l[1].toFixed(1)}" x2="${l[2].toFixed(1)}" y2="${l[3].toFixed(1)}" stroke="#37474f" stroke-width="6" stroke-dasharray="9 7" stroke-dashoffset="${off}"/>`; });
        [g[i - 1], it].forEach(c => { h += `<circle cx="${c.x}" cy="${c.y}" r="${c.r + 4}" fill="none" stroke="#37474f" stroke-width="6" stroke-dasharray="9 7" stroke-dashoffset="${off}"/>`; });
      }
    });
    g.forEach((it, i) => { h += gearSvg(it, i, i === 0); });
    // 腳踏車踏板
    if (s.layout === 'bike') {
      const a = g[0], rad = a.ang * Math.PI / 180, L = a.r + 30;
      h += `<g><line x1="${a.x}" y1="${a.y}" x2="${(a.x + L * Math.cos(rad)).toFixed(1)}" y2="${(a.y + L * Math.sin(rad)).toFixed(1)}" stroke="#212121" stroke-width="9" stroke-linecap="round"/>
        <rect x="${(a.x + L * Math.cos(rad) - 16).toFixed(1)}" y="${(a.y + L * Math.sin(rad) - 6).toFixed(1)}" width="32" height="12" rx="4" fill="#616161"/></g>`;
    }
    // 風車
    if (s.layout === 'mesh3opt') {
      const w = g[g.length - 1];
      h += `<g transform="translate(${w.x} ${w.y - w.r - 70}) rotate(${(w.ang * 1).toFixed(2)})">${[0, 90, 180, 270].map(a => `<path d="M0 0 L${(46 * Math.cos((a - 12) * Math.PI / 180)).toFixed(1)} ${(46 * Math.sin((a - 12) * Math.PI / 180)).toFixed(1)} L${(46 * Math.cos((a + 12) * Math.PI / 180)).toFixed(1)} ${(46 * Math.sin((a + 12) * Math.PI / 180)).toFixed(1)}Z" fill="#81d4fa" stroke="#0277bd" stroke-width="2"/>`).join('')}<circle r="6" fill="#0277bd"/></g>
        <line x1="${w.x}" y1="${w.y}" x2="${w.x}" y2="${w.y - w.r - 70}" stroke="#90a4ae" stroke-width="4" stroke-dasharray="4 4"/>`;
    }
    // 標籤：齒數、圈數、轉向
    g.forEach((it, i) => {
      const ty = s.layout === 'bike' && i === 1 ? GY + 175 : GY + it.r + 26;
      const turns = Math.abs(it.ang) / 360, dir = it.ratio > 0 ? '↻' : '↺';
      h += `<g font-weight="900" text-anchor="middle"><text x="${it.x}" y="${ty}" font-size="14" fill="${COLS[i % 3]}">${it.label}${OPT.teeth ? `・${it.t} 齒` : ''}</text>`;
      if (OPT.turns) h += `<text x="${it.x}" y="${ty + 20}" font-size="15" fill="#37474f">轉了 ${fmt(turns, 2)} 圈</text>`;
      if (OPT.dir && (s.ang !== 0 || s.anim)) h += `<text x="${it.x}" y="${GY - it.r - 12 - (s.layout === 'mesh3opt' && i === g.length - 1 ? 128 : 0)}" font-size="22" fill="${COLS[i % 3]}">${(s.anim ? s.anim.dirSign : Math.sign(s.ang || 1)) * it.ratio > 0 ? '↻' : '↺'}</text>`;
      h += '</g>';
      void dir;
    });
    h += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="13" font-weight="800" fill="#6d8c86">用手指按住${s.layout === 'bike' ? '前齒盤（踏板）' : '馬達齒輪'}轉一轉，或按下面的按鈕</text>`;
    return h;
  }
  function gearInfo() {
    const g = gearList(), last = g[g.length - 1];
    const same = last.ratio > 0;
    let h = `<div>${g.map(it => `${it.label} ${it.t} 齒`).join('→')}</div>`;
    if (OPT.turns) h += `<div>${g[0].label}轉 1 圈，${last.label}轉 <b>${fmt(Math.abs(last.ratio), 2)}</b> 圈</div>`;
    if (OPT.dir) h += `<div>方向：${last.label}和${g[0].label}<b style="color:${same ? '#2e7d32' : '#c62828'}">${same ? '一樣' : '相反'}</b></div>`;
    if (OPT.teeth && g.length >= 2) h += `<div style="color:#5a4a3c">${g[0].t} 齒 × 1 圈 ＝ ${last.t} 齒 × ${fmt(Math.abs(last.ratio), 2)} 圈</div>`;
    return h;
  }
  function gearCtl() {
    const s = S, L = s.layout, t = s.task;
    const pick = (key, label, list) => `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">${label}</b>${list.map(n => `<button class="btn ${s[key] === n ? 'btn-orange' : 'btn-soft'}" data-teeth="${key}:${n}">${n} 齒</button>`).join('')}</div>`;
    let h = '';
    if (L === 'free') {
      h += pick('A', '⚙️ A（馬達）：', TEETH) + pick('B', '⚙️ B：', TEETH);
      h += `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">連接：</b><button class="btn ${s.mode === 'mesh' ? 'btn-orange' : 'btn-soft'}" data-mode="mesh">⚙️ 齒輪咬合</button><button class="btn ${s.mode === 'chain' ? 'btn-orange' : 'btn-soft'}" data-mode="chain">⛓ 鏈條</button>
        ${s.mode === 'mesh' ? `<button class="btn ${s.three ? 'btn-orange' : 'btn-soft'}" data-three="1">${s.three ? '✅' : '➕'} 第三個齒輪 C</button>` : ''}</div>`;
      if (s.mode === 'mesh' && s.three) h += pick('C', '⚙️ C：', TEETH);
    } else if (L === 'mesh2') h += pick('B', '⚙️ 選齒輪：', TEETH);
    else if (L === 'bike') h += pick('B', '🚲 選後飛輪：', TEETH);
    else if (L === 'mesh3opt') {
      h += `<div class="lb-row" style="margin:4px 0"><button class="btn ${s.idler ? 'btn-orange' : 'btn-soft'}" data-idler="1">${s.idler ? '✅ 中間有齒輪（按一下拿掉）' : '➕ 在中間加一個齒輪'}</button></div>`;
      h += pick('C', '🌬 風車齒輪：', TEETH);
    }
    void t;
    return h;
  }

  // ════════════════════════════════════════════════════════════════════
  //  共用：畫、動畫、拖曳
  // ════════════════════════════════════════════════════════════════════
  function paint() {
    const g = $('#lbDyn'); if (!g || !S) return;
    g.innerHTML = S.kind === 'pulley' ? pulleySvg() : gearSceneSvg();
  }
  function paintInfo() { const el = $('#lbInfo'); if (el && S) el.innerHTML = S.kind === 'pulley' ? pulleyInfo() : gearInfo(); }
  function say(m, cls) { S.msg = m; S.mcls = cls || ''; const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }

  function loop() {
    raf = 0;
    if (!S || !view || !ctx.pane || !$('#lbDyn')) return;
    let more = false;
    if (S.kind === 'gear' && S.anim) {
      const a = S.anim, step = a.speed * Math.sign(a.to - S.ang);
      if (Math.abs(a.to - S.ang) <= Math.abs(step)) {
        S.ang = a.to; const then = a.then; S.anim = null;
        if (then) then();
      } else { S.ang += step; more = true; if (Math.floor(S.ang / 90) !== Math.floor((S.ang - step) / 90)) ctx.snd('roll'); }
    }
    if (S && S.kind === 'pulley' && !S.drag && S.stretch > 0) { S.stretch = Math.max(0, S.stretch - 3); more = true; }
    paint(); paintInfo();
    if (more) raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf) raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function bindDrag(svg) {
    const down = ev => {
      if (!S || S.done || S.phase !== 'build') return;
      const t = ev.target.closest('[data-drag]');
      if (!t) return;
      ev.preventDefault();
      const p = ctx.svgPt(svg, ev);
      if (S.kind === 'pulley') {
        S.drag = { y0: p.y, pull0: S.pull };
      } else {
        if (S.anim) return;
        const g0 = gearList()[0];
        S.drag = { a: Math.atan2(p.y - g0.y, p.x - g0.x) * 180 / Math.PI, cx: g0.x, cy: g0.y };
      }
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ctx.snd('tap');
    };
    const move = ev => {
      if (!S || !S.drag) return;
      ev.preventDefault();
      const p = ctx.svgPt(svg, ev);
      if (S.kind === 'pulley') {
        const r = RIGS[S.rig], dy = (p.y - S.drag.y0) * (r.up ? -1 : 1);
        const st = pulleyState();
        if (st.stuck) {
          S.stretch = Math.max(0, Math.min(14, dy));
          if (S.stretch >= 12 && S.stuckRig !== S.rig) {
            S.stuckRig = S.rig;
            if (S.task) S.tries++;
            ctx.snd('bad');
            say(`😣 拉不動！要出 ${fmt(st.F, 1)} 公克重，你最多只有 ${S.hand} 公克重。換一種滑輪試試看。`, 'bad');
          }
        } else {
          const before = S.pull;
          S.pull = Math.max(0, Math.min(maxPull(S.rig), S.drag.pull0 + dy));
          if (Math.floor(S.pull / PX_CM) !== Math.floor(before / PX_CM)) ctx.snd('roll');
          if (S.task && pulleyState().loadTop <= TARGET_TOP + 0.5) { S.pull = LIFT_CM * PX_CM * r.n; S.drag = null; paint(); paintInfo(); reached(); return; }
        }
      } else {
        const a = Math.atan2(p.y - S.drag.cy, p.x - S.drag.cx) * 180 / Math.PI;
        let d = a - S.drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
        S.drag.a = a; S.ang += d;
        if (Math.floor(S.ang / 90) !== Math.floor((S.ang - d) / 90)) ctx.snd('roll');
      }
      paint(); paintInfo();
    };
    const up = () => { if (!S || !S.drag) return; S.drag = null; startLoop(); };
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }

  // ── 畫面 ──
  function sideHtml() {
    const P = S.kind === 'pulley';
    return `<div class="lb-side"><h4>🔎 科學小提示</h4>
      ${P ? ctx.chk('force', '彈簧秤讀數', OPT.force) + ctx.chk('dist', '量距離（手拉多長、升多高）', OPT.dist) + ctx.chk('seg', '數繩子段數', OPT.seg)
        : ctx.chk('teeth', '齒數', OPT.teeth) + ctx.chk('turns', '圈數計數', OPT.turns) + ctx.chk('dir', '轉動方向', OPT.dir)}
      <div class="lb-info" id="lbInfo"></div></div>`;
  }
  function actsHtml() {
    const s = S, t = s.task;
    if (s.kind === 'pulley') return `<button class="btn btn-soft" id="lbDrop">⬇ 放下重物（重來）</button>`;
    if (t) return `<button class="btn btn-orange" id="lbTest">✅ 測試：${s.layout === 'bike' ? '踩' : '馬達轉'} ${t.turns} 圈</button><button class="btn btn-soft" id="lbZero">↺ 圈數歸零</button>`;
    return `<button class="btn btn-orange" data-spin="1">▶ 轉 1 圈</button><button class="btn btn-soft" data-spin="3">▶ 轉 3 圈</button><button class="btn btn-soft" data-spin="-1">◀ 倒轉 1 圈</button><button class="btn btn-soft" id="lbZero">↺ 圈數歸零</button>`;
  }
  function renderPlay() {
    const s = S, t = s.task;
    const k = t ? TASKS.indexOf(t) : -1;
    const title = t ? `⚙️ 任務 ${k + 1}：${ctx.esc(t.short)}` : (s.kind === 'pulley' ? '🪝 滑輪・自由實驗' : '⚙️ 齒輪・自由實驗');
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : ''}
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="lbSvg"><g id="lbDyn"></g></svg></div>
        <div class="lb-msg" id="lbMsg"></div>
        <div id="lbCtl"></div>
        <div class="lb-row" id="lbActs">${actsHtml()}</div>
        <div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(s.kind, t); if (!t) S.layout = s.kind === 'gear' ? 'free' : S.layout; renderPlay(); } });
    bindDrag($('#lbSvg'));
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); paint(); paintInfo(); }));
    const dr = $('#lbDrop'); if (dr) dr.addEventListener('click', () => { if (S.done || S.phase !== 'build') return; S.pull = 0; S.stretch = 0; ctx.snd('remove'); say(''); paint(); paintInfo(); });
    const ts = $('#lbTest'); if (ts) ts.addEventListener('click', testGear);
    const zr = $('#lbZero'); if (zr) zr.addEventListener('click', () => { if (S.anim || S.phase !== 'build') return; S.ang = 0; ctx.snd('undo'); paint(); paintInfo(); });
    ctx.pane.querySelectorAll('[data-spin]').forEach(b => b.addEventListener('click', () => spin(+b.dataset.spin)));
    renderCtl();
    const first = t ? (s.kind === 'pulley' ? (RIGS[s.rig].up ? '選好滑輪，把彈簧秤往上拖。' : '選好滑輪，把彈簧秤往下拖，拉起重物。') : '選好齒輪，按「✅ 測試」看看！')
      : (s.kind === 'pulley' ? '換不同的滑輪和重物，拖彈簧秤拉拉看，比較要出多少力、手要拉多長。' : '換不同的齒輪，轉轉看：誰轉得快？方向一樣嗎？');
    say(s.msg || first, s.mcls);
    paint(); paintInfo();
  }
  function renderCtl() {
    const el = $('#lbCtl'); if (!el) return;
    el.innerHTML = S.kind === 'pulley' ? pulleyCtl() : gearCtl();
    el.querySelectorAll('[data-rig]').forEach(b => b.addEventListener('click', () => {
      if (S.done || S.phase !== 'build') return;
      S.rig = b.dataset.rig; S.pull = 0; S.stretch = 0; ctx.snd('place');
      say(RIGS[S.rig].up ? '動滑輪要把彈簧秤<b>往上</b>拉喔！' : '把彈簧秤往下拖，拉起重物。');
      renderCtl(); paint(); paintInfo();
    }));
    el.querySelectorAll('[data-load]').forEach(b => b.addEventListener('click', () => { S.load = +b.dataset.load; S.pull = 0; ctx.snd('place'); renderCtl(); paint(); paintInfo(); }));
    el.querySelectorAll('[data-teeth]').forEach(b => b.addEventListener('click', () => {
      if (S.done || S.phase !== 'build' || S.anim) return;
      const [k, n] = b.dataset.teeth.split(':'); S[k] = +n; S.ang = 0; ctx.snd('place'); renderCtl(); paint(); paintInfo();
    }));
    el.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { if (S.anim) return; S.mode = b.dataset.mode; S.ang = 0; ctx.snd('place'); renderCtl(); paint(); paintInfo(); }));
    el.querySelectorAll('[data-three]').forEach(b => b.addEventListener('click', () => { if (S.anim) return; S.three = !S.three; S.ang = 0; ctx.snd('place'); renderCtl(); paint(); paintInfo(); }));
    el.querySelectorAll('[data-idler]').forEach(b => b.addEventListener('click', () => { if (S.done || S.phase !== 'build' || S.anim) return; S.idler = !S.idler; S.ang = 0; ctx.snd('place'); renderCtl(); paint(); paintInfo(); }));
  }
  function spin(n) {
    if (!S || S.anim) return;
    S.anim = { to: S.ang + 360 * n, speed: 6, dirSign: Math.sign(n) };
    ctx.snd('rotate'); startLoop();
  }

  // ── 任務判斷 ──
  function checkPulley() {
    const st = pulleyState();
    if (st.stuck) return { ok: false, why: '拉不動' };
    return { ok: st.loadTop <= TARGET_TOP + 0.5 };
  }
  function checkGear() {
    const s = S, t = s.task, g = gearList(), last = g[g.length - 1], turns = last.ratio * t.turns;
    if (t.id === 'pgG1') return Math.abs(Math.abs(turns) - 1) < 1e-9 ? { ok: true } : { ok: false, why: `馬達轉 3 圈，這個齒輪轉了 ${fmt(Math.abs(turns), 2)} 圈，不是剛好 1 圈。${Math.abs(turns) > 1 ? '要換齒數<b>多一點</b>的齒輪（轉得比較慢）。' : '要換齒數<b>少一點</b>的齒輪。'}` };
    if (t.id === 'pgG2') {
      if (turns < 0) return { ok: false, why: '風車和馬達<b>轉的方向相反</b>！想想看：怎樣讓方向再反過來一次？' };
      if (turns <= 1 + 1e-9) return { ok: false, why: `方向一樣了！可是馬達轉 1 圈，風車只轉 ${fmt(turns, 2)} 圈，<b>沒有比較快</b>。` };
      return { ok: true };
    }
    if (t.id === 'pgG3') return Math.abs(turns - 3) < 1e-9 ? { ok: true } : { ok: false, why: `踩 1 圈，後輪轉了 ${fmt(turns, 2)} 圈，不是 3 圈。${turns > 3 ? '飛輪要<b>大一點</b>。' : '飛輪要<b>小一點</b>。'}` };
    return { ok: false };
  }
  function reached() {
    if (!S.task || S.phase !== 'build') return;
    ctx.snd('hit');
    if (S.task.quiz) { S.phase = 'quiz'; quiz(); } else finish();
  }
  function testGear() {
    if (!S || S.done || S.phase !== 'build' || S.anim) return;
    const t = S.task, r = checkGear();
    S.tries++; S.phase = 'testing'; S.ang = 0;
    say(`${S.layout === 'bike' ? '踩' : '馬達轉'} ${t.turns} 圈……`, '');
    const tk = S;
    S.anim = { to: 360 * t.turns, speed: t.turns > 1 ? 8 : 5, dirSign: 1, then: () => {
      if (S !== tk || !view) return;
      if (r.ok) finish();
      else { S.phase = 'build'; ctx.snd('bad'); say(`❌ ${r.why}`, 'bad'); }
    } };
    ctx.snd('rotate'); startLoop();
  }
  function quiz() {
    const q = S.task.quiz, box = $('#lbQuiz');
    say('🎉 拉到虛線了！回答一個問題就過關：', 'good');
    box.innerHTML = `<div class="lb-task">❓ ${q.q}</div><div class="lb-row">${q.opts.map(o => `<button class="btn btn-soft" data-ans="${o}">${o} ${q.unit}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-ans]').forEach(b => b.addEventListener('click', () => {
      if (S.phase !== 'quiz') return;
      if (+b.dataset.ans === q.ans) { ctx.snd('hit'); finish(); }
      else { S.tries++; ctx.snd('bad'); b.disabled = true; say(OPT.force || OPT.dist ? '再看看彈簧秤和右邊的尺，數字寫在那裡喔！' : '把右邊的「彈簧秤讀數」「量距離」勾起來看看！', 'bad'); }
    }));
  }
  function finish() {
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k];
    s.done = true; s.phase = 'done';
    const stars = ctx.triesStars(Math.max(1, s.tries));
    setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, Math.max(1, s.tries));
    ctx.snd('win');
    const next = TASKS[k + 1], box = $('#lbQuiz'), acts = $('#lbActs'), ctl = $('#lbCtl');
    if (acts) acts.style.display = 'none';   // .lb-row 是 flex，hidden 屬性蓋不掉
    if (ctl) ctl.style.display = 'none';
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn, next: next ? next.short : '' });
    say('', '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }

  function startTask(k) { const t = TASKS[k]; S = newScene(t.kind, t); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(kind) { S = newScene(kind, null); if (kind === 'gear') { S.layout = 'free'; S.A = 12; S.B = 24; } view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) renderPlay(); }

  function homeHtml() {
    const b = bests();
    const card = (t, k) => {
      const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
      return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
        <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以挑戰（第一次過關最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
    };
    return `<p class="section-sub" style="margin-top:0;">槓桿之外，<b>滑輪</b>和<b>齒輪</b>也是簡單機械。滑輪可以<b>改變方向</b>或<b>省力</b>；齒輪可以改變<b>快慢</b>和<b>方向</b>。動手拉一拉、轉一轉就知道！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free:pulley"><span class="pz-lv-name">🪝 滑輪自由拉</span><span class="pz-lv-sub">定滑輪、動滑輪、滑輪組，比比看要出多少力</span></button>
        <button class="pz-level" data-go="free:gear"><span class="pz-lv-name">⚙️ 齒輪自由轉</span><span class="pz-lv-sub">大小齒輪、三個齒輪、鏈條，看快慢和方向</span></button></div>
      <h4>🏆 滑輪任務</h4>
      <div class="pz-levels">${TASKS.map((t, k) => t.kind === 'pulley' ? card(t, k) : '').join('')}</div>
      <h4>🏆 齒輪任務</h4>
      <div class="pz-levels">${TASKS.map((t, k) => t.kind === 'gear' ? card(t, k) : '').join('')}</div>`;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null; stopLoop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(v); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) { S.drag = null; if (S.anim) { S.ang = S.anim.to; S.anim = null; if (S.phase === 'testing') S.phase = 'build'; } } },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      force, liftOf, ratios, gearR, state: () => S, startTask, startFree, checkPulley, checkGear, pulleyState, gearList, maxPull,
      // 不等動畫：直接把齒輪轉到測試結束的樣子再判斷
      testNow() { const t = S.task, r = checkGear(); S.tries++; S.ang = 360 * t.turns; if (r.ok) finish(); return r; },
      pullTo(cm) { S.pull = Math.min(maxPull(S.rig), cm * PX_CM * RIGS[S.rig].n); const st = pulleyState(); if (S.task && !st.stuck && st.loadTop <= TARGET_TOP + 0.5) reached(); return st; },
      // 自動測試：物理正確、每個任務照答案做會過、錯的裝法不會過
      checkAll() {
        const errs = [];
        if (force(200, 1) !== 200 || force(200, 2) !== 100 || Math.abs(force(350, 4) - 87.5) > 1e-9 || liftOf(120, 2) !== 60) errs.push('滑輪公式');
        const r2 = ratios([{ t: 12 }, { t: 36, link: 'mesh' }]);
        if (Math.abs(r2[1] + 1 / 3) > 1e-9) errs.push('兩個齒輪：12→36 應該反方向 1/3 圈');
        const r3 = ratios([{ t: 24 }, { t: 8, link: 'mesh' }, { t: 12, link: 'mesh' }]);
        if (Math.abs(r3[2] - 2) > 1e-9) errs.push('三個齒輪：中間齒輪不影響快慢、方向一樣');
        const rc = ratios([{ t: 36 }, { t: 12, link: 'chain' }]);
        if (Math.abs(rc[1] - 3) > 1e-9) errs.push('鏈條：同方向 3 圈');
        TASKS.forEach(t => {
          if (t.kind === 'pulley') {
            const n = RIGS[t.answer].n, F = force(t.load, n);
            if (t.hand && F > t.hand) errs.push(`${t.id} 答案拉不動`);
            if (t.rigs.indexOf(t.answer) < 0) errs.push(`${t.id} 答案不在選項裡`);
            if (t.hand) t.rigs.forEach(k => { if (k !== t.answer && RIGS[k].n < n && force(t.load, RIGS[k].n) <= t.hand) errs.push(`${t.id} 有更少段的裝法也拉得動`); });
            if (t.hand && !t.rigs.some(k => force(t.load, RIGS[k].n) > t.hand)) errs.push(`${t.id} 每種都拉得動，沒有挑戰`);
            if (maxPull(t.answer) < LIFT_CM * PX_CM * n) errs.push(`${t.id} 繩子不夠長`);
            if (t.quiz) {
              const want = t.id === 'pgP1' ? F : LIFT_CM * n;
              if (t.quiz.ans !== want || t.quiz.opts.indexOf(want) < 0) errs.push(`${t.id} 問題答案不對`);
            }
          } else {
            const save = S;
            S = newScene('gear', t);
            Object.assign(S, t.answer);
            if (!checkGear().ok) errs.push(`${t.id} 照答案做不會過`);
            // 一開始的樣子不能就過關
            S = newScene('gear', t);
            if (checkGear().ok) errs.push(`${t.id} 一開始就過關`);
            if (t.id === 'pgG2') { S.idler = false; S.C = 12; if (checkGear().ok) errs.push('pgG2 沒加中間齒輪也過關'); S.idler = true; S.C = 36; if (checkGear().ok) errs.push('pgG2 比較慢也過關'); }
            S = save;
          }
        });
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabPulley = api;
})();
