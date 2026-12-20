// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🧲 電磁鐵實驗室（v3.59.0，國小六年級「電磁作用」，接在小小電路實驗室後面）
// 老師 2026-12-12 選的新實驗室。兩個實驗台：
//   🧭 電線與指北針（電流的磁效應）：俯看圖，電線南北方向放在指北針上面（或下面），通電後指北針會偏轉；
//        電流方向反過來、電線改放下面，偏轉方向就相反；電池越多偏越多；關掉電就轉回北方。
//        規則：電線在上面、電流往北 → N 極往西偏（右手定則，畫面上不講名稱）。
//   🧲 電磁鐵：鐵釘外面纏線圈，接電池和開關。通電才有磁性；磁力 ∝ 電池數（串聯）× 圈數 × 鐵心（鐵釘 1、木棒或空心 0.08）。
//        吸起的迴紋針＝ floor(0.2 × 電池數 × 圈數 × 鐵心)，最多 30 個；電池反過來，兩端的 N、S 極就對調（右邊的指北針看得出來）。
//   指北針的角度：地球磁場固定往北（強度 E），電磁鐵或電線的磁場往東或往西（強度 M），指針指向兩個加起來的方向 atan2(M, E)。
// 任務 5 個，代號 emE1-5，一次成功 3 星、第二次 2 星、之後 1 星。
(function () {
  'use strict';

  const W = 800, H = 530;
  const TURNS = [10, 20, 30, 40, 50];
  const CORES = { iron: { name: '鐵釘', ico: '🔩', k: 1 }, wood: { name: '木棒', ico: '🪵', k: 0.08 }, air: { name: '空心（沒有鐵心）', ico: '⭕', k: 0.08 } };
  const CLIP_MAX = 30;

  // ── 物理（純函式，自動測試也用） ──
  const power = c => c.on ? c.bat * c.turns * CORES[c.core].k : 0;            // 磁力（相對值）
  const clipsOf = c => Math.min(CLIP_MAX, Math.floor(0.2 * power(c) + 1e-9));
  // 右端是 N 還是 S（沒通電＝''）
  const rightPole = c => c.on ? (c.flip ? 'S' : 'N') : '';
  // 指北針角度（度，0＝指北，正＝往東偏）
  function emagNeedle(c) {
    const f = power(c); if (!f) return 0;
    const M = (rightPole(c) === 'N' ? 1 : -1) * f / 3;   // 右邊是 N：磁場往東（遠離 N 極）
    return Math.atan2(M, 1) * 180 / Math.PI;
  }
  // 電線與指北針：w＝{ on, bat, north（電流往北）, above（電線在上面） }
  function wireNeedle(w) {
    if (!w.on) return 0;
    const sign = (w.north ? -1 : 1) * (w.above ? 1 : -1);   // -1＝往西
    return sign * Math.atan2(w.bat * 1.5, 2) * 180 / Math.PI;
  }

  // ── 任務 ──
  const TASKS = [
    { id: 'emE1', bench: 'emag', ico: '1️⃣', short: '通電才有磁性', desc: '打開、關掉開關看看', xp: 5,
      text: '電磁鐵已經接好了。先<b>打開開關</b>讓它吸迴紋針，再<b>關掉開關</b>，看看迴紋針會怎樣？',
      start: { bat: 1, turns: 30, core: 'iron', flip: false, on: false }, lock: ['bat', 'turns', 'core', 'flip'],
      quiz: { q: '電磁鐵什麼時候有磁性？', opts: ['一直都有', '通電的時候才有', '關掉電才有'], ans: '通電的時候才有' },
      learn: '電磁鐵<b>通電才有磁性</b>，關掉電磁性就消失，迴紋針就掉下來。<br>這是電磁鐵比磁鐵好用的地方：<b>可以用開關控制</b>。資源回收場的電磁起重機，就是通電吸起廢鐵、斷電放下。' },
    { id: 'emE2', bench: 'emag', ico: '2️⃣', short: '剛好 12 個', desc: '2 顆電池，要繞幾圈？', xp: 6,
      text: '用 <b>2 顆電池</b>和鐵釘，要繞幾圈線圈，才能<b>剛好吸起 12 個</b>迴紋針？選好再按「✅ 通電檢查」。',
      start: { bat: 2, turns: 10, core: 'iron', flip: false, on: false }, lock: ['bat', 'core'], answer: { turns: 30 },
      learn: '線圈<b>圈數越多，磁力越強</b>：2 顆電池繞 10 圈吸 4 個、20 圈吸 8 個、<b>30 圈吸 12 個</b>。圈數變成 3 倍，吸起的迴紋針也差不多變成 3 倍。' },
    { id: 'emE3', bench: 'fair', ico: '⚖️', short: '公平的實驗', desc: '只能改變一個條件', xp: 8,
      text: '想知道「<b>圈數越多，磁力越強嗎？</b>」電磁鐵 A 已經設定好（1 顆電池、20 圈、鐵釘）。請設定電磁鐵 B，讓這個實驗<b>公平</b>，再按「✅ 通電檢查」。',
      start: { bat: 2, turns: 20, core: 'wood', flip: false, on: false }, A: { bat: 1, turns: 20, core: 'iron', flip: false }, answer: { bat: 1, turns: 40, core: 'iron' },
      learn: '公平的實驗要<b>只改變一個條件</b>（這次是圈數），其他條件（電池數、鐵心）都要一樣，這叫做<b>控制變因</b>。<br>如果同時改了電池和圈數，吸得比較多就不知道是誰的功勞了！' },
    { id: 'emE4', bench: 'emag', ico: '🧭', short: '變出 S 極', desc: '用指北針看磁極', xp: 6,
      text: '電磁鐵右邊放了一個指北針。現在通電時右端是 N 極。請讓<b>右端變成 S 極</b>（指北針紅色的 N 極會指向電磁鐵），再按「✅ 通電檢查」。',
      start: { bat: 2, turns: 30, core: 'iron', flip: false, on: false }, lock: ['core'], answer: { flip: true },
      learn: '電磁鐵也有 N 極和 S 極。<b>把電池的正負極反過來</b>（電流方向相反），兩端的磁極就對調。<br>指北針的 N 極會被 S 極吸過去、被 N 極推開，所以可以用指北針判斷磁極。（線圈纏繞的方向反過來，磁極也會對調。）' },
    { id: 'emE5', bench: 'wire', ico: '⚡', short: '指北針往東偏', desc: '讓 N 極往東轉', xp: 6,
      text: '一條電線南北方向放在指北針上面。通電時，指北針的 N 極會往西偏。請想辦法讓 <b>N 極往東（右邊）偏</b>，再按「✅ 通電檢查」。',
      wstart: { bat: 1, north: true, above: true, on: false }, answer: { north: false },
      learn: '電線通電時周圍會產生磁場，讓指北針偏轉，這叫做<b>電流的磁效應</b>。<br><b>電流方向反過來</b>，或把電線改放在指北針<b>下面</b>，偏轉的方向都會相反；電池越多（電流越大），偏得越多。' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `電磁鐵・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0;
  const OPT = { pole: true, count: true, compass: true, flow: true };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_emag_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_emag_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);

  // bench：'emag'｜'wire'｜'fair'
  function newScene(bench, task) {
    const s = { bench, task, tries: 0, done: false, phase: 'build', t0: Date.now(), msg: '', mcls: '', seenOn: false, seenOff: false };
    s.c = Object.assign({ bat: 1, turns: 20, core: 'iron', flip: false, on: false }, task && task.start ? task.start : {});
    s.w = Object.assign({ bat: 1, north: true, above: true, on: false }, task && task.wstart ? task.wstart : {});
    s.ndl = 0;        // 畫面上指針現在的角度（慢慢轉到目標）
    s.ndlV = 0;
    return s;
  }
  const targetNeedle = () => S.bench === 'wire' ? wireNeedle(S.w) : emagNeedle(S.c);

  // ════════════════════════════════════════════════════════════════════
  //  SVG
  // ════════════════════════════════════════════════════════════════════
  function compassSvg(cx, cy, r, ang) {
    let h = `<g><circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#cfd8dc" stroke="#546e7a" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fffdf6" stroke="#90a4ae" stroke-width="2"/>`;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, l = i % 4 ? 6 : 12;
      h += `<line x1="${(cx + (r - l) * Math.sin(a)).toFixed(1)}" y1="${(cy - (r - l) * Math.cos(a)).toFixed(1)}" x2="${(cx + r * Math.sin(a)).toFixed(1)}" y2="${(cy - r * Math.cos(a)).toFixed(1)}" stroke="#90a4ae" stroke-width="2"/>`;
    }
    const fs = Math.max(11, r * 0.22);
    [['北', 0], ['東', 90], ['南', 180], ['西', 270]].forEach(([t, d]) => {
      const a = d * Math.PI / 180, rr = r - 12 - fs * 0.6;
      h += `<text x="${(cx + rr * Math.sin(a)).toFixed(1)}" y="${(cy - rr * Math.cos(a) + fs * 0.36).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${t === '北' ? '#c62828' : '#607d8b'}">${t}</text>`;
    });
    const L = r * 0.78, w = r * 0.13;
    h += `<g transform="rotate(${ang.toFixed(2)} ${cx} ${cy})"><path d="M${cx} ${cy - L} L${cx + w} ${cy} L${cx - w} ${cy} Z" fill="#e53935" stroke="#7f0000" stroke-width="1.5"/>
      <path d="M${cx} ${cy + L} L${cx + w} ${cy} L${cx - w} ${cy} Z" fill="#eceff1" stroke="#455a64" stroke-width="1.5"/>
      <text x="${cx}" y="${cy - L * 0.45}" text-anchor="middle" font-size="${Math.max(10, r * 0.16)}" font-weight="900" fill="#fff">N</text></g>
      <circle cx="${cx}" cy="${cy}" r="${Math.max(4, r * 0.07)}" fill="#37474f"/></g>`;
    return h;
  }
  function batterySvg(x, y, n, flip, scale) {
    // 電池盒：n 顆串聯，左邊是（flip 時對調）＋極
    const bw = 58 * scale, bh = 30 * scale;
    let h = `<rect x="${x - 8 * scale}" y="${y - 8 * scale}" width="${n * bw + 16 * scale}" height="${bh + 16 * scale}" rx="${8 * scale}" fill="#eceff1" stroke="#78909c" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) {
      const bx = x + i * bw;
      h += `<rect x="${bx}" y="${y}" width="${bw - 6 * scale}" height="${bh}" rx="${5 * scale}" fill="#37474f"/>
        <rect x="${flip ? bx - 4 * scale : bx + bw - 6 * scale}" y="${y + bh * 0.3}" width="${4 * scale}" height="${bh * 0.4}" fill="#b0bec5"/>
        <rect x="${flip ? bx + (bw - 6 * scale) * 0.55 : bx}" y="${y}" width="${(bw - 6 * scale) * 0.45}" height="${bh}" rx="${5 * scale}" fill="#fbc02d"/>
        <text x="${bx + (bw - 6 * scale) * (flip ? 0.2 : 0.8)}" y="${y + bh * 0.68}" text-anchor="middle" font-size="${14 * scale}" font-weight="900" fill="#fff">＋</text>
        <text x="${bx + (bw - 6 * scale) * (flip ? 0.8 : 0.2)}" y="${y + bh * 0.68}" text-anchor="middle" font-size="${14 * scale}" font-weight="900" fill="#37474f">－</text>`;
    }
    return h;
  }
  function switchSvg(x, y, on, scale, clickable) {
    const L = 46 * scale, a = on ? 0 : -35;
    return `<g${clickable ? ' data-act="sw" style="cursor:pointer"' : ''}><rect x="${x - 10 * scale}" y="${y - 30 * scale}" width="${L + 20 * scale}" height="${46 * scale}" fill="transparent"/>
      <rect x="${x - 6 * scale}" y="${y + 4 * scale}" width="${L + 12 * scale}" height="${10 * scale}" rx="${4 * scale}" fill="#8d6e63"/>
      <circle cx="${x}" cy="${y}" r="${5 * scale}" fill="#455a64"/><circle cx="${x + L}" cy="${y}" r="${5 * scale}" fill="#455a64"/>
      <line x1="${x}" y1="${y}" x2="${(x + L * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(y + L * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="${on ? '#43a047' : '#e53935'}" stroke-width="${6 * scale}" stroke-linecap="round"/>
      <text x="${x + L / 2}" y="${y + 34 * scale}" text-anchor="middle" font-size="${13 * scale}" font-weight="900" fill="${on ? '#2e7d32' : '#c62828'}">${on ? '開關：開（通電）' : '開關：關'}</text></g>`;
  }
  function clipSvg(x, y, rot, scale) {
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale})"><path d="M-3 -9 L-3 7 A3 3 0 0 0 3 7 L3 -7 A2 2 0 0 0 -1 -7 L-1 5" fill="none" stroke="#78909c" stroke-width="1.6"/></g>`;
  }
  // 一整台電磁鐵（x,y＝鐵釘左端中心；sc＝縮放；c＝設定）
  function rigSvg(c, x, y, sc, opts) {
    opts = opts || {};
    const L = 300 * sc, nailH = 12 * sc, n = clipsOf(c), core = c.core;
    let h = '';
    // 迴紋針盤
    const trayY = y + 205 * sc;
    h += `<rect x="${x + 20 * sc}" y="${trayY}" width="${L - 40 * sc}" height="${18 * sc}" rx="${8 * sc}" fill="#e0e0e0" stroke="#9e9e9e" stroke-width="2"/>`;
    const left = 30 - n;
    for (let i = 0; i < Math.min(left, 30); i++) {
      const cx = x + 40 * sc + (i * 37 % (L - 80 * sc) / sc) * sc, cy = trayY - 4 * sc - (i % 3) * 5 * sc;
      h += clipSvg(cx, cy, (i * 47) % 180, sc);
    }
    // 鐵心
    if (core === 'iron') h += `<rect x="${x}" y="${y - nailH / 2}" width="${L}" height="${nailH}" fill="#90a4ae" stroke="#455a64" stroke-width="2"/><path d="M${x + L} ${y - nailH / 2} L${x + L + 22 * sc} ${y} L${x + L} ${y + nailH / 2} Z" fill="#90a4ae" stroke="#455a64" stroke-width="2"/><rect x="${x - 8 * sc}" y="${y - nailH * 1.4}" width="${8 * sc}" height="${nailH * 2.8}" rx="${2 * sc}" fill="#78909c" stroke="#455a64" stroke-width="2"/>`;
    else if (core === 'wood') h += `<rect x="${x}" y="${y - nailH / 2}" width="${L}" height="${nailH}" rx="${4 * sc}" fill="#d7a15a" stroke="#8d5a2b" stroke-width="2"/>`;
    else h += `<rect x="${x}" y="${y - nailH / 2}" width="${L}" height="${nailH}" fill="none" stroke="#b0bec5" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    // 線圈（畫的圈數跟真的圈數成比例）
    const loops = Math.round(c.turns * 0.6), cx0 = x + 40 * sc, span = L - 80 * sc;
    for (let i = 0; i < loops; i++) {
      const lx = cx0 + span * (i + 0.5) / loops;
      h += `<ellipse cx="${lx.toFixed(1)}" cy="${y}" rx="${Math.max(1.6, span / loops * 0.42).toFixed(1)}" ry="${(nailH * 1.25).toFixed(1)}" fill="none" stroke="${c.on ? '#ef6c00' : '#bf6b2c'}" stroke-width="${(2.2 * sc).toFixed(1)}"/>`;
    }
    // 吸起來的迴紋針（掛在鐵釘下面，數量多就一串一串）
    for (let i = 0; i < n; i++) {
      const col = i % 10, row = Math.floor(i / 10);
      h += clipSvg(x + 50 * sc + col * (span - 20 * sc) / 9, y + nailH + 12 * sc + row * 18 * sc, (i * 29) % 40 - 20, sc);
    }
    // 磁極
    if (opts.pole !== false && OPT.pole && c.on && power(c) >= 1) {
      const rp = rightPole(c), lp = rp === 'N' ? 'S' : 'N', col = p => p === 'N' ? '#e53935' : '#1e88e5';
      h += `<text x="${x - 26 * sc}" y="${y + 7 * sc}" text-anchor="middle" font-size="${22 * sc}" font-weight="900" fill="${col(lp)}">${lp}</text>
        <text x="${x + L + 40 * sc}" y="${y + 7 * sc}" text-anchor="middle" font-size="${22 * sc}" font-weight="900" fill="${col(rp)}">${rp}</text>`;
    }
    // 電線、電池、開關
    const by = y + 120 * sc, bx = x + 20 * sc;
    h += batterySvg(bx, by, c.bat, c.flip, sc);
    const bEnd = bx + c.bat * 58 * sc, swX = bEnd + 40 * sc;
    const wc = c.on ? '#e65100' : '#6d4c41';
    h += `<path d="M${cx0} ${y + nailH * 1.25} L${cx0} ${by + 15 * sc} L${bx - 8 * sc} ${by + 15 * sc}" fill="none" stroke="${wc}" stroke-width="${3 * sc}"/>
      <path d="M${bEnd + 8 * sc} ${by + 15 * sc} L${swX} ${by + 15 * sc}" fill="none" stroke="${wc}" stroke-width="${3 * sc}"/>
      <path d="M${swX + 46 * sc} ${by + 15 * sc} L${cx0 + span} ${by + 15 * sc} L${cx0 + span} ${y + nailH * 1.25}" fill="none" stroke="${wc}" stroke-width="${3 * sc}"/>`;
    h += switchSvg(swX, by + 15 * sc, c.on, sc, opts.clickable);
    if (OPT.count && opts.count !== false) h += `<text x="${x + L / 2}" y="${trayY + 40 * sc}" text-anchor="middle" font-size="${16 * sc}" font-weight="900" fill="#37474f">${c.on ? `吸起 ${n} 個迴紋針` : '（沒通電）'}</text>`;
    return h;
  }
  function emagSvg() {
    const s = S;
    let h = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>`;
    h += rigSvg(s.c, 150, 150, 1, { clickable: true });
    if (OPT.compass) h += compassSvg(670, 150, 62, s.ndl) + `<text x="670" y="240" text-anchor="middle" font-size="13" font-weight="900" fill="#546e7a">指北針（北在上面）</text>`;
    h += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="13" font-weight="800" fill="#6d8c86">點一下開關就能打開、關掉</text>`;
    return h;
  }
  function fairSvg() {
    const s = S, A = Object.assign({ on: s.c.on }, s.task.A);
    let h = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>
      <line x1="${W / 2}" y1="20" x2="${W / 2}" y2="${H - 20}" stroke="#d5ece8" stroke-width="3" stroke-dasharray="8 6"/>
      <text x="200" y="40" text-anchor="middle" font-size="20" font-weight="900" fill="#6d4c41">電磁鐵 A（設定好了）</text>
      <text x="600" y="40" text-anchor="middle" font-size="20" font-weight="900" fill="#c62828">電磁鐵 B（你來設定）</text>
      <text x="200" y="66" text-anchor="middle" font-size="14" font-weight="800" fill="#5a4a3c">🔋${A.bat} 顆　🌀${A.turns} 圈　${CORES[A.core].ico}${CORES[A.core].name}</text>
      <text x="600" y="66" text-anchor="middle" font-size="14" font-weight="800" fill="#5a4a3c">🔋${s.c.bat} 顆　🌀${s.c.turns} 圈　${CORES[s.c.core].ico}${CORES[s.c.core].name}</text>`;
    h += rigSvg(A, 70, 170, 0.82, { pole: false });
    h += rigSvg(s.c, 470, 170, 0.82, { pole: false });
    return h;
  }
  function wireSvg() {
    const s = S, w = s.w, cx = 400, cy = 210, r = 120;
    let h = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>
      <text x="${W - 20}" y="34" text-anchor="end" font-size="13" font-weight="900" fill="#546e7a">（從上面往下看）</text>
      <g font-size="15" font-weight="900" fill="#c62828"><text x="${W - 20}" y="58" text-anchor="end">⬆ 北</text></g>`;
    const wc = w.on ? '#e65100' : '#6d4c41';
    const wire = `<line x1="${cx}" y1="30" x2="${cx}" y2="${cy + r + 60}" stroke="${wc}" stroke-width="${w.above ? 9 : 7}" stroke-linecap="round"${w.above ? '' : ' opacity=".55"'}/>`;
    if (!w.above) h += wire;
    h += compassSvg(cx, cy, r, s.ndl);
    if (w.above) h += wire;
    h += `<text x="${cx + 16}" y="52" font-size="13" font-weight="900" fill="${wc}">${w.above ? '電線在指北針上面' : '電線在指北針下面（看起來比較淡）'}</text>`;
    // 電流箭頭
    if (w.on && OPT.flow) {
      const ay = w.north ? 0 : 1;
      [70, cy + r + 40].forEach(y => { h += `<text x="${cx - 24}" y="${y}" text-anchor="middle" font-size="26" font-weight="900" fill="#ff6f00">${ay ? '⬇' : '⬆'}</text>`; });
      h += `<text x="${cx - 44}" y="66" text-anchor="end" font-size="14" font-weight="900" fill="#ff6f00">電流往${w.north ? '北' : '南'}</text>`;
    }
    // 電池、開關（下面）：電線上端 → 左邊繞下來 → 電池 → 開關 → 電線下端
    const by = 440, bx = 130, bEnd = bx + w.bat * 58, swX = bEnd + 30;
    h += `<path d="M${cx} 30 L${cx} 22 L100 22 L100 ${by + 15} L${bx - 8} ${by + 15}" fill="none" stroke="${wc}" stroke-width="4"/>
      <path d="M${bEnd + 8} ${by + 15} L${swX} ${by + 15}" fill="none" stroke="${wc}" stroke-width="4"/>
      <path d="M${swX + 46} ${by + 15} L${cx} ${by + 15} L${cx} ${cy + r + 60}" fill="none" stroke="${wc}" stroke-width="4"/>`;
    h += batterySvg(bx, by, w.bat, !w.north, 1);
    h += switchSvg(swX, by + 15, w.on, 1, true);
    return h;
  }
  function paint() {
    const g = $('#lbDyn'); if (!g || !S) return;
    g.innerHTML = S.bench === 'wire' ? wireSvg() : S.bench === 'fair' ? fairSvg() : emagSvg();
  }
  function info() {
    const s = S;
    if (s.bench === 'wire') {
      const w = s.w, a = wireNeedle(w);
      return `<div>電池 <b>${w.bat}</b> 顆・電流往<b>${w.north ? '北' : '南'}</b>・電線在<b>${w.above ? '上面' : '下面'}</b></div>
        <div style="margin-top:4px">${w.on ? `🧭 N 極往<b style="color:${a > 0 ? '#2e7d32' : '#1565c0'}">${a > 0 ? '東' : '西'}</b>偏了約 ${Math.round(Math.abs(a))} 度` : '🧭 沒通電，指北針指著北方'}</div>`;
    }
    if (s.bench === 'fair') {
      const A = Object.assign({ on: s.c.on }, s.task.A), diff = ['bat', 'turns', 'core'].filter(k => A[k] !== s.c[k]);
      const nm = { bat: '電池數', turns: '圈數', core: '鐵心' };
      return `<div>A 和 B 不一樣的地方：<b>${diff.length ? diff.map(k => nm[k]).join('、') : '（全部一樣）'}</b></div>
        ${s.c.on ? `<div>A 吸起 <b>${clipsOf(A)}</b> 個，B 吸起 <b>${clipsOf(s.c)}</b> 個</div>` : ''}`;
    }
    const c = s.c, n = clipsOf(c), rp = rightPole(c);
    return `<div>🔋 ${c.bat} 顆電池${c.flip ? '（反過來）' : ''}</div><div>🌀 線圈 ${c.turns} 圈</div><div>${CORES[c.core].ico} ${CORES[c.core].name}</div>
      <div style="margin-top:4px">${c.on ? (n ? `🧲 吸起 <b>${n}</b> 個迴紋針${OPT.pole && power(c) >= 1 ? `，右端是 <b style="color:${rp === 'N' ? '#c62828' : '#1565c0'}">${rp}</b> 極` : ''}` : '🧲 磁力很弱，吸不起迴紋針（換鐵釘試試）') : '🔌 沒通電，沒有磁性'}</div>`;
  }
  function paintInfo() { const el = $('#lbInfo'); if (el && S) el.innerHTML = info(); }
  function say(m, cls) { S.msg = m; S.mcls = cls || ''; const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }

  // 指針像真的一樣晃一晃再停下來
  function loop() {
    raf = 0;
    if (!S || !view || !ctx.pane || !$('#lbDyn')) return;
    const tg = targetNeedle();
    S.ndlV += (tg - S.ndl) * 0.08; S.ndlV *= 0.86; S.ndl += S.ndlV;
    const still = Math.abs(tg - S.ndl) < 0.05 && Math.abs(S.ndlV) < 0.05;
    if (still) { S.ndl = tg; S.ndlV = 0; }
    paint();
    if (!still) raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf) raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function refresh() { paint(); paintInfo(); startLoop(); }

  // ── 控制按鈕 ──
  function ctlHtml() {
    const s = S, t = s.task, lock = (t && t.lock) || [];
    const btn = (on, attr, label, dis) => `<button class="btn ${on ? 'btn-orange' : 'btn-soft'}" ${attr}${dis ? ' disabled' : ''}>${label}</button>`;
    let h = '';
    if (s.bench === 'wire') {
      const w = s.w;
      h += `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">🔋 電池：</b>${[1, 2, 3].map(n => btn(w.bat === n, `data-wbat="${n}"`, `${n} 顆`)).join('')}</div>
        <div class="lb-row" style="margin:4px 0">${btn(false, 'data-wact="dir"', `🔄 電流方向（現在往${w.north ? '北' : '南'}）`)}${btn(false, 'data-wact="pos"', w.above ? '⬇ 電線移到指北針下面' : '⬆ 電線移到指北針上面')}${btn(w.on, 'data-act="sw"', w.on ? '🔌 關掉開關' : '🔌 打開開關')}</div>`;
      return h;
    }
    const c = s.c;
    h += `<div class="lb-row" style="margin:4px 0"><b style="align-self:center">🔋 電池：</b>${[1, 2, 3].map(n => btn(c.bat === n, `data-bat="${n}"`, `${n} 顆`, lock.indexOf('bat') >= 0 && c.bat !== n)).join('')}</div>
      <div class="lb-row" style="margin:4px 0"><b style="align-self:center">🌀 圈數：</b>${TURNS.map(n => btn(c.turns === n, `data-turns="${n}"`, `${n} 圈`, lock.indexOf('turns') >= 0 && c.turns !== n)).join('')}</div>
      <div class="lb-row" style="margin:4px 0"><b style="align-self:center">鐵心：</b>${Object.keys(CORES).map(k => btn(c.core === k, `data-core="${k}"`, `${CORES[k].ico} ${CORES[k].name}`, lock.indexOf('core') >= 0 && c.core !== k)).join('')}</div>
      <div class="lb-row" style="margin:4px 0">${s.bench === 'fair' ? '' : btn(c.flip, 'data-act="flip"', '🔄 電池反過來', lock.indexOf('flip') >= 0)}${btn(c.on, 'data-act="sw"', c.on ? '🔌 關掉開關' : '🔌 打開開關')}</div>`;
    return h;
  }
  function bindCtl() {
    const el = $('#lbCtl'); if (!el) return;
    el.innerHTML = ctlHtml();
    const busy = () => !S || S.done || S.phase !== 'build';
    const set = (k, v) => { if (busy()) return; S.c[k] = v; ctx.snd('place'); bindCtl(); refresh(); };
    el.querySelectorAll('[data-bat]').forEach(b => b.addEventListener('click', () => set('bat', +b.dataset.bat)));
    el.querySelectorAll('[data-turns]').forEach(b => b.addEventListener('click', () => set('turns', +b.dataset.turns)));
    el.querySelectorAll('[data-core]').forEach(b => b.addEventListener('click', () => set('core', b.dataset.core)));
    el.querySelectorAll('[data-wbat]').forEach(b => b.addEventListener('click', () => { if (busy()) return; S.w.bat = +b.dataset.wbat; ctx.snd('place'); bindCtl(); refresh(); }));
    el.querySelectorAll('[data-wact]').forEach(b => b.addEventListener('click', () => {
      if (busy()) return;
      if (b.dataset.wact === 'dir') S.w.north = !S.w.north; else S.w.above = !S.w.above;
      ctx.snd('rotate'); bindCtl(); refresh();
    }));
    el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));
  }
  function act(a) {
    if (!S || S.done || S.phase !== 'build') return;
    if (a === 'flip') { if (S.task && (S.task.lock || []).indexOf('flip') >= 0) return; S.c.flip = !S.c.flip; ctx.snd('rotate'); }
    if (a === 'sw') {
      const o = S.bench === 'wire' ? S.w : S.c;
      o.on = !o.on; ctx.snd(o.on ? 'hit' : 'remove');
      if (S.bench !== 'wire') {
        if (o.on) S.seenOn = true; else if (S.seenOn) S.seenOff = true;
        if (o.on && clipsOf(o)) say(`🧲 吸起 ${clipsOf(o)} 個迴紋針！`, 'good');
        else if (!o.on && S.seenOff) say('迴紋針掉下來了！', '');
      }
      if (S.task && S.task.quiz && S.seenOn && S.seenOff) { bindCtl(); refresh(); S.phase = 'quiz'; quiz(); return; }
    }
    bindCtl(); refresh();
  }

  // ── 任務判斷 ──
  function check() {
    const s = S, t = s.task;
    if (t.id === 'emE2') { const n = clipsOf(Object.assign({}, s.c, { on: true })); return n === 12 ? { ok: true } : { ok: false, why: `吸起了 ${n} 個，不是剛好 12 個。${n < 12 ? '磁力要<b>強一點</b>：圈數多一點。' : '磁力太強了：圈數少一點。'}` }; }
    if (t.id === 'emE3') {
      const A = t.A, diff = ['bat', 'turns', 'core'].filter(k => A[k] !== s.c[k]);
      if (diff.indexOf('turns') < 0) return { ok: false, why: '我們想知道「圈數」有沒有影響，所以 B 的<b>圈數要和 A 不一樣</b>。' };
      if (diff.length > 1) return { ok: false, why: `除了圈數，B 的${diff.filter(k => k !== 'turns').map(k => ({ bat: '電池數', core: '鐵心' })[k]).join('、')}也和 A 不一樣，這樣<b>不公平</b>！其他條件要一樣。` };
      return { ok: true };
    }
    if (t.id === 'emE4') return rightPole(Object.assign({}, s.c, { on: true })) === 'S' ? { ok: true } : { ok: false, why: '右端還是 N 極（指北針的 N 極被推開，指向東邊）。想想看：怎樣讓電流反過來？' };
    if (t.id === 'emE5') return wireNeedle(Object.assign({}, s.w, { on: true })) > 0 ? { ok: true } : { ok: false, why: 'N 極還是往西偏。試試看把電流反過來，或是把電線移到另一面。' };
    return { ok: false };
  }
  function test() {
    if (!S || S.done || S.phase !== 'build') return;
    const r = check();
    S.tries++;
    if (S.bench === 'wire') S.w.on = true; else S.c.on = true;
    bindCtl(); refresh(); ctx.snd('hit');
    S.phase = 'testing';
    say('通電囉……', '');
    const tk = S;
    setTimeout(() => {
      if (S !== tk || !view) return;
      if (r.ok) finish();
      else { S.phase = 'build'; ctx.snd('bad'); say(`❌ ${r.why}`, 'bad'); }
    }, 1200);
  }
  function quiz() {
    const q = S.task.quiz, box = $('#lbQuiz');
    say('你看到了嗎？回答一個問題就過關：', 'good');
    box.innerHTML = `<div class="lb-task">❓ ${q.q}</div><div class="lb-row">${q.opts.map((o, i) => `<button class="btn btn-soft" data-ans="${i}">${o}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-ans]').forEach(b => b.addEventListener('click', () => {
      if (S.phase !== 'quiz') return;
      if (q.opts[+b.dataset.ans] === q.ans) { ctx.snd('hit'); finish(); }
      else { S.tries++; ctx.snd('bad'); b.disabled = true; say('想想看：開關打開和關掉的時候，迴紋針怎麼了？', 'bad'); }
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
    if (acts) acts.style.display = 'none';
    if (ctl) ctl.style.display = 'none';
    let extra = '';
    if (t.id === 'emE3') { const A = Object.assign({ on: true }, t.A); extra = `<br>這次：A（20 圈）吸 <b>${clipsOf(A)}</b> 個、B（${s.c.turns} 圈）吸 <b>${clipsOf(s.c)}</b> 個。`; }
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn + extra, next: next ? next.short : '' });
    say('', '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }

  // ── 畫面 ──
  function sideHtml() {
    const s = S;
    const opts = s.bench === 'wire' ? ctx.chk('flow', '電流方向箭頭', OPT.flow)
      : ctx.chk('count', '數迴紋針', OPT.count) + (s.bench === 'fair' ? '' : ctx.chk('pole', '標出 N、S 極', OPT.pole) + ctx.chk('compass', '指北針', OPT.compass));
    return `<div class="lb-side"><h4>🔎 科學小提示</h4>${opts}<div class="lb-info" id="lbInfo"></div></div>`;
  }
  function renderPlay() {
    const s = S, t = s.task, k = t ? TASKS.indexOf(t) : -1;
    const title = t ? `🧲 任務 ${k + 1}：${ctx.esc(t.short)}` : (s.bench === 'wire' ? '🧭 電線與指北針・自由實驗' : '🧲 電磁鐵・自由實驗');
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : ''}
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="lbSvg"><g id="lbDyn"></g></svg></div>
        <div class="lb-msg" id="lbMsg"></div>
        <div id="lbCtl"></div>
        <div class="lb-row" id="lbActs">${t && !t.quiz ? '<button class="btn btn-orange" id="lbTest">✅ 通電檢查</button>' : ''}</div>
        <div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(s.bench, t); renderPlay(); } });
    $('#lbSvg').addEventListener('click', ev => { if (ev.target.closest('[data-act="sw"]')) act('sw'); });
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); refresh(); }));
    const tb = $('#lbTest'); if (tb) tb.addEventListener('click', test);
    bindCtl();
    const first = t ? (t.quiz ? '點一下開關，或按下面的「🔌 打開開關」。' : '調整好，再按「✅ 通電檢查」。')
      : (s.bench === 'wire' ? '打開開關，看指北針怎麼轉；再換電流方向、電線位置、電池數量試試看。' : '換電池、圈數、鐵心，打開開關看能吸起幾個迴紋針；把電池反過來看看指北針。');
    say(s.msg || first, s.mcls);
    S.ndl = targetNeedle();
    paint(); paintInfo();
  }

  function startTask(k) { const t = TASKS[k]; S = newScene(t.bench, t); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(bench) { S = newScene(bench, null); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) renderPlay(); }

  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;">電線通電時，周圍會產生<b>磁場</b>，讓指北針轉動。把電線繞成線圈、放進鐵釘，就變成可以用開關控制的<b>電磁鐵</b>！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free:wire"><span class="pz-lv-name">🧭 電線與指北針</span><span class="pz-lv-sub">通電、換電流方向、電線放上面或下面</span></button>
        <button class="pz-level" data-go="free:emag"><span class="pz-lv-name">🧲 電磁鐵</span><span class="pz-lv-sub">電池數、線圈圈數、鐵心，比比看吸幾個迴紋針</span></button></div>
      <h4>🏆 任務挑戰（第一次過關最多 3 ⭐）</h4>
      <div class="pz-levels">${TASKS.map((t, k) => {
        const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
        return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以挑戰（第一次過關最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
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
        if (a === 'free') startFree(v); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      power, clipsOf, rightPole, emagNeedle, wireNeedle, state: () => S, startTask, startFree, check, act,
      testNow() { const r = check(); S.tries++; if (r.ok) finish(); return r; },
      // 自動測試：物理規則、每個任務照答案做會過、一開始的樣子不會過
      checkAll() {
        const errs = [];
        const base = { bat: 1, turns: 20, core: 'iron', flip: false, on: true };
        const C = o => clipsOf(Object.assign({}, base, o));
        if (C({ on: false }) !== 0) errs.push('沒通電也有磁性');
        if (!(C({ turns: 40 }) > C({}) && C({ bat: 2 }) > C({}))) errs.push('圈數或電池變多，磁力沒變強');
        if (C({ core: 'wood' }) !== 0 || C({ core: 'air' }) !== 0) errs.push('木棒、空心不應該吸得起迴紋針');
        if (C({ bat: 3, turns: 50 }) !== 30) errs.push('最強應該 30 個');
        if (rightPole(base) !== 'N' || rightPole(Object.assign({}, base, { flip: true })) !== 'S') errs.push('電池反過來，磁極沒對調');
        if (!(emagNeedle(base) > 45) || !(emagNeedle(Object.assign({}, base, { flip: true })) < -45) || Math.abs(emagNeedle(Object.assign({}, base, { core: 'air' }))) > 30) errs.push('電磁鐵旁邊的指北針');
        const wb = { bat: 1, north: true, above: true, on: true };
        if (!(wireNeedle(wb) < 0) || !(wireNeedle(Object.assign({}, wb, { north: false })) > 0) || !(wireNeedle(Object.assign({}, wb, { above: false })) > 0) || wireNeedle(Object.assign({}, wb, { on: false })) !== 0) errs.push('電線與指北針的偏轉方向');
        if (!(Math.abs(wireNeedle(Object.assign({}, wb, { bat: 3 }))) > Math.abs(wireNeedle(wb)))) errs.push('電池多，偏轉沒變大');
        const save = S;
        TASKS.forEach(t => {
          if (t.quiz) { if (t.quiz.opts.indexOf(t.quiz.ans) < 0) errs.push(`${t.id} 答案不在選項裡`); return; }
          S = newScene(t.bench, t);
          if (check().ok) errs.push(`${t.id} 一開始就過關`);
          if (t.bench === 'wire') Object.assign(S.w, t.answer); else Object.assign(S.c, t.answer);
          if (!check().ok) errs.push(`${t.id} 照答案做不會過`);
          (t.lock || []).forEach(k => { if (t.answer[k] !== undefined && t.answer[k] !== t.start[k]) errs.push(`${t.id} 答案要改鎖住的 ${k}`); });
        });
        // emE2：只有 30 圈剛好 12 個（答案唯一）
        const ok12 = TURNS.filter(n => clipsOf({ bat: 2, turns: n, core: 'iron', on: true }) === 12);
        if (ok12.length !== 1) errs.push('emE2 答案不唯一');
        // emE3：同時改電池也不行
        S = newScene('fair', TASKS[2]); Object.assign(S.c, { bat: 2, turns: 40, core: 'iron' }); if (check().ok) errs.push('emE3 改兩個條件也過關');
        // emE5：電線移到下面也可以
        S = newScene('wire', TASKS[4]); S.w.above = false; if (!check().ok) errs.push('emE5 電線移到下面應該也算對');
        S = save;
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabEmag = api;
})();
