// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：💡 小小電路實驗室（v3.67.0 整個重寫；國小四年級「奇妙的電路」）
// 老師 12-17：「燈泡的設計是誤導學生的…電流從燈泡下方的金屬接點進入燈泡內再從另外一側出來的路線很重要，
//   不能讓學生以為電線都接到燈泡底部的金屬區就會亮（那樣根本是短路）。」
// 做法：
//   ・物件自由擺放；用導電筆畫電線，放開後兩端自動剝皮露出銅線，只有兩端的銅線會導電（中間是塑膠皮，交叉不會通）。
//   ・每一塊金屬是一個節點：電池＋極、－極；燈泡的「底部接點」和「螺旋側邊」是兩塊不同的金屬，中間有黑色絕緣環，只靠燈絲相連。
//     兩條電線碰到同一塊金屬，算出來就是短路。物件的金屬互相碰到也會通。
//   ・計算：節點電壓法。燈絲用溫度模擬：R＝R0×(T/300)^1.2，發熱＝V²/R，散熱＝k×T⁴；太熱就燒斷（鎢絲熔點約 3700K）。
//     1 顆電池 1 顆燈泡約 2000K、0.28A（標準亮度 1）；3 顆串聯約 20 秒燒斷，4 顆串聯一兩秒就燒斷。
//   ・短路：電池只剩內電阻，電流四安培多，電線發燙冒煙，大約 3 秒燒斷。電池會用完（時間加快很多倍，畫面上有說明）。
(function () {
  'use strict';

  const W = 1000, H = 620;
  const V_BAT = 1.5, R_BAT = 0.3, R_WIRE = 0.02, R_COND = 0.04, R_SW = 0.02, R_MOTOR = 9;
  const T_AMB = 300, T_STD = 2000, R_HOT = 5, R0 = R_HOT / Math.pow(T_STD / T_AMB, 1.2);
  const V_STD = V_BAT * R_HOT / (R_HOT + R_BAT + 2 * R_WIRE), P_STD = V_STD * V_STD / R_HOT;   // 標準：1 顆電池 1 顆燈泡
  const K_RAD = P_STD / (Math.pow(T_STD, 4) - Math.pow(T_AMB, 4)), C_FIL = 2.2e-4;
  const T_BURN = 3389, W_BURN = 130;      // 燒斷的快慢：每秒用掉 exp((T－T_BURN)/W_BURN) 的壽命
  const SHORT_I = 2.2, CAP = 170;         // 電池電流超過這個算短路；CAP＝電池容量（安培×秒，比真的小很多，才看得到用完）
  const LIT = 0.12;
  const fil = T => R0 * Math.pow(Math.max(T, T_AMB) / T_AMB, 1.2);

  // ════════════════════════════════════════════════════════════════════
  //  物件：pads＝金屬接點（n＝節點名字；c 圓、r 長方形、l 折線銅片；root＝電流進出物件裡面的位置）
  // ════════════════════════════════════════════════════════════════════
  const TYPES = {
    battery: { ico: '🔋', name: '電池', hw: 76, hh: 28, pads: [{ n: 'P', label: '＋極', r: [61, -11, 75, 11], root: [66, 0] }, { n: 'M', label: '－極', r: [-76, -20, -66, 20], root: [-70, 0] }] },
    bulb: { ico: '💡', name: '燈泡', hw: 36, hh: 74, oy: -20, pads: [
      { n: 'T', label: '底部接點', c: [0, 34, 8], l: [[0, 34], [0, 50], [-52, 50]], root: [0, 34] },
      { n: 'S', label: '螺旋側邊', r: [-18, -16, 18, 20], l: [[18, 4], [30, 4], [30, 32], [54, 32]], root: [18, 4] }] },
    switch: { ico: '🔘', name: '開關', hw: 62, hh: 26, pads: [{ n: 'A', label: '接點', r: [-64, -9, -38, 9], root: [-40, 0] }, { n: 'B', label: '接點', r: [38, -9, 64, 9], root: [40, 0] }] },
    motor: { ico: '🌀', name: '小馬達', hw: 58, hh: 44, pads: [{ n: 'A', label: '銅片', l: [[-30, 22], [-58, 22]], root: [-30, 22] }, { n: 'B', label: '銅片', l: [[30, 22], [58, 22]], root: [30, 22] }] },
    clip: { ico: '📎', name: '迴紋針', hw: 48, hh: 18, cond: true },
    coin: { ico: '🪙', name: '銅幣', hw: 46, hh: 46, cond: true },
    eraser: { ico: '🧽', name: '橡皮擦', hw: 48, hh: 24, cond: false },
    ruler: { ico: '📏', name: '塑膠尺', hw: 62, hh: 18, cond: false },
    gap: { ico: '', name: '測試座', hw: 78, hh: 22, pads: [{ n: 'A', label: '銅片', r: [-78, -12, -32, 12], root: [-55, 0] }, { n: 'B', label: '銅片', r: [32, -12, 78, 12], root: [55, 0] }] }
  };
  ['clip', 'coin', 'eraser', 'ruler'].forEach(k => {
    const t = TYPES[k], w = t.hw, h = Math.min(t.hh, 16); t.obj = true;
    t.pads = [{ n: 'A', label: t.name, r: [-w, -h, -w * 0.3, h], root: [-w * 0.5, 0] }, { n: 'B', label: t.name, r: [w * 0.3, -h, w, h], root: [w * 0.5, 0] }];
  });
  const PALETTE = ['battery', 'bulb', 'switch', 'motor', 'clip', 'coin', 'eraser', 'ruler'];

  // ── 幾何 ──
  const hyp = Math.hypot;
  function segNear(p, a, b) {   // p 到線段的最近點
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
    return [a[0] + dx * t, a[1] + dy * t];
  }
  const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
  function toW(o, q) { const c = COS[o.rot & 3], s = SIN[o.rot & 3]; return [o.x + q[0] * c - q[1] * s, o.y + q[0] * s + q[1] * c]; }
  function toL(o, p) { const c = COS[o.rot & 3], s = SIN[o.rot & 3], x = p[0] - o.x, y = p[1] - o.y; return [x * c + y * s, -x * s + y * c]; }
  function padNear(pad, q) {   // 物件座標裡，pad 上離 q 最近的點和距離
    let best = null;
    const tryP = p => { const d = hyp(p[0] - q[0], p[1] - q[1]); if (!best || d < best.d) best = { d, p }; };
    if (pad.c) { const d = hyp(q[0] - pad.c[0], q[1] - pad.c[1]); if (d <= pad.c[2]) tryP(q.slice()); else tryP([pad.c[0] + (q[0] - pad.c[0]) / d * pad.c[2], pad.c[1] + (q[1] - pad.c[1]) / d * pad.c[2]]); }
    if (pad.r) tryP([Math.max(pad.r[0], Math.min(pad.r[2], q[0])), Math.max(pad.r[1], Math.min(pad.r[3], q[1]))]);
    if (pad.l) for (let i = 1; i < pad.l.length; i++) tryP(segNear(q, pad.l[i - 1], pad.l[i]));
    return best;
  }
  function padSamples(pad) {   // 判斷「物件碰物件」用的取樣點
    if (pad.smp) return pad.smp;
    const o = [];
    if (pad.c) for (let k = 0; k < 8; k++) o.push([pad.c[0] + pad.c[2] * Math.cos(k * Math.PI / 4), pad.c[1] + pad.c[2] * Math.sin(k * Math.PI / 4)]);
    if (pad.r) { const [a, b, c, d] = pad.r, nx = Math.max(1, Math.round((c - a) / 9)), ny = Math.max(1, Math.round((d - b) / 9)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) if (!i || !j || i === nx || j === ny) o.push([a + (c - a) * i / nx, b + (d - b) * j / ny]); }
    if (pad.l) for (let i = 1; i < pad.l.length; i++) { const a = pad.l[i - 1], b = pad.l[i], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 8)); for (let k = 0; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    return (pad.smp = o);
  }
  // 電流從碰到的地方走到 root 的路（銅片要沿著銅片走）
  function padRoute(pad, q) {
    if (pad.l) {
      let bi = -1, bd = 1e9, bp = null;
      for (let i = 1; i < pad.l.length; i++) { const p = segNear(q, pad.l[i - 1], pad.l[i]), d = hyp(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bi = i; bp = p; } }
      const inBody = (pad.r && padNear({ r: pad.r }, q).d < bd) || (pad.c && padNear({ c: pad.c }, q).d < bd);
      if (!inBody) { const o = [q, bp]; for (let i = bi - 1; i >= 0; i--) o.push(pad.l[i]); return o.concat([pad.root]); }
    }
    return [q, pad.root];
  }

  // ════════════════════════════════════════════════════════════════════
  //  電路計算
  // ════════════════════════════════════════════════════════════════════
  // scene：{ parts:[{id,t,x,y,rot,on,out,burnt,T,life,q,fixed}], wires:[{id,pts,a,b,burnt,heat,fixed}] }
  //   a、b＝兩端接到哪：null（沒接到）｜{ p:物件 id, n:節點, q:[物件座標] }｜{ w:電線 id, e:'a'|'b' }
  const padOf = (o, n) => TYPES[o.t].pads.find(p => p.n === n);
  function buildNet(sc) {
    const up = {}, find = k => { let r = k; while (up[r] !== undefined && up[r] !== r) r = up[r]; return r; };
    const add = k => { if (up[k] === undefined) up[k] = k; }, uni = (a, b) => { add(a); add(b); const x = find(a), y = find(b); if (x !== y) up[x] = y; };
    sc.parts.forEach(o => TYPES[o.t].pads.forEach(p => add(o.id + '.' + p.n)));
    sc.wires.forEach(w => ['a', 'b'].forEach(e => { const k = w.id + '.' + e; add(k); const t = w[e]; if (t) uni(k, t.p ? t.p + '.' + t.n : t.w + '.' + t.e); }));
    contacts(sc).forEach(c => uni(c.a + '.' + c.an, c.b + '.' + c.bn));
    const els = [];
    sc.parts.forEach(o => {
      const A = n => find(o.id + '.' + n);
      if (o.t === 'battery') els.push({ o, k: 'bat', a: A('M'), b: A('P'), R: R_BAT + (1 - o.q) * 0.5, V: V_BAT * Math.min(1, Math.sqrt(Math.max(0, o.q) / 0.12)) });
      else if (o.t === 'bulb') { if (!o.out && !o.burnt) els.push({ o, k: 'bulb', a: A('T'), b: A('S'), R: fil(o.T) }); }
      else if (o.t === 'switch') { if (o.on) els.push({ o, k: 'sw', a: A('A'), b: A('B'), R: R_SW }); }
      else if (o.t === 'motor') els.push({ o, k: 'motor', a: A('A'), b: A('B'), R: R_MOTOR });
      else if (TYPES[o.t].cond) els.push({ o, k: 'obj', a: A('A'), b: A('B'), R: R_COND });
    });
    sc.wires.forEach(w => { if (!w.burnt) els.push({ o: w, k: 'wire', a: find(w.id + '.a'), b: find(w.id + '.b'), R: R_WIRE }); });
    return { els, find };
  }
  // 兩個物件的金屬碰在一起（電池頭接尾、燈泡直接坐在電池上、測試物放到測試座上）
  function contacts(sc) {
    const out = [], P = sc.parts;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j]; if (hyp(a.x - b.x, a.y - b.y) > 190) continue;
      TYPES[a.t].pads.forEach(pa => TYPES[b.t].pads.forEach(pb => {
        let m = 1e9, at = null;
        for (const s of padSamples(pa)) { const w = toW(a, s), r = padNear(pb, toL(b, w)); if (r.d < m) { m = r.d; at = w; } }
        if (m <= 9) out.push({ a: a.id, an: pa.n, b: b.id, bn: pb.n, at });
      }));
    }
    return out;
  }
  function solveNet(net) {
    const ix = {}, els = net.els; let N = 0;
    els.forEach(e => { if (ix[e.a] === undefined) ix[e.a] = N++; if (ix[e.b] === undefined) ix[e.b] = N++; });
    const A = Array.from({ length: N }, (_, i) => { const r = new Float64Array(N + 1); r[i] = 1e-9; return r; });
    els.forEach(e => {
      const a = ix[e.a], b = ix[e.b]; if (a === b) return; const g = 1 / e.R;
      A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g;
      if (e.V) { A[b][N] += e.V * g; A[a][N] -= e.V * g; }
    });
    for (let c = 0; c < N; c++) {
      let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (p !== c) { const t = A[c]; A[c] = A[p]; A[p] = t; }
      const d = A[c][c]; if (Math.abs(d) < 1e-14) continue;
      for (let r = c + 1; r < N; r++) { const f = A[r][c] / d; if (!f) continue; for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k]; }
    }
    const v = new Float64Array(N);
    for (let r = N - 1; r >= 0; r--) { let s = A[r][N]; for (let k = r + 1; k < N; k++) s -= A[r][k] * v[k]; v[r] = Math.abs(A[r][r]) < 1e-14 ? 0 : s / A[r][r]; }
    // i：從 a 流到 b（電池＝在電池裡面從－流到＋）
    els.forEach(e => { const va = v[ix[e.a]], vb = v[ix[e.b]]; e.i = e.a === e.b ? (e.V ? e.V / e.R : 0) : ((e.V || 0) + va - vb) / e.R; e.dv = va - vb; if (Math.abs(e.i) < 1e-5) e.i = 0; });
    return els;
  }
  // 往前模擬 dt 秒。live＝false：只讓燈絲溫度穩定，不燒斷、不耗電（檢查任務用）
  function stepSim(sc, dt, live, net) {
    net = net || buildNet(sc);
    net.els.forEach(e => { if (e.k === 'bulb') e.R = fil(e.o.T); if (e.k === 'bat') { e.R = R_BAT + (1 - e.o.q) * 0.5; e.V = V_BAT * Math.min(1, Math.sqrt(Math.max(0, e.o.q) / 0.12)); } });
    const els = solveNet(net), ev = [], on = new Set();
    els.forEach(e => {
      const o = e.o; o.i = e.i; on.add(o);
      if (e.k === 'bulb') heat(o, e.dv, dt, live, ev);
      else if (e.k === 'bat') {
        o.avg = (o.avg || 0) + (Math.abs(e.i) - (o.avg || 0)) * Math.min(1, dt * 4);
        o.heat = Math.max(0, Math.min(1, (o.heat || 0) + ((o.avg > SHORT_I ? 0.35 : 0) - 0.15 * (o.heat || 0)) * dt));
        if (live && e.i > 0) { const q0 = o.q; o.q = Math.max(0, o.q - e.i * dt / CAP); if (q0 > 0.02 && o.q <= 0.02) ev.push({ k: 'flat', o }); }
      } else if (e.k === 'wire') {
        o.heat = Math.max(0, (o.heat || 0) + (e.i * e.i * 0.03 * (o.kf || 1) - 0.35 * (o.heat || 0)) * dt);
        if (live && o.heat >= 1) { o.burnt = true; o.i = 0; ev.push({ k: 'wire', o }); }
      } else if (e.k === 'motor') o.ang = (o.ang || 0) + e.i * dt * 70;
    });
    sc.parts.forEach(o => { if (!on.has(o)) { o.i = 0; if (o.t === 'bulb') heat(o, 0, dt, live, ev); } });
    sc.wires.forEach(w => { if (!on.has(w)) { w.i = 0; w.heat = Math.max(0, (w.heat || 0) * (1 - 0.35 * dt)); } });
    return { els, ev };
  }
  function heat(o, dv, dt, live, ev) {
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const P = o.burnt || o.out ? 0 : dv * dv / fil(o.T);
      o.P = P; o.T = Math.max(T_AMB, o.T + (P - K_RAD * (Math.pow(o.T, 4) - Math.pow(T_AMB, 4))) / C_FIL * h);
    }
    if (live && !o.burnt && o.T > 2750) {
      o.life = (o.life === undefined ? 1 : o.life) - Math.exp((o.T - T_BURN) / W_BURN) * dt;
      if (o.life < 0.12) o.T += 900 * dt * 8;   // 斷掉前變細的地方更熱：瞬間超亮
      if (o.life <= 0) { o.burnt = true; o.flash = 1; o.i = 0; ev.push({ k: 'burn', o }); }
    }
  }
  const bright = o => (o.burnt || o.out ? 0 : (o.P || 0) / P_STD);
  // 穩定下來以後的樣子（不會真的燒斷）
  function settle(sc) {
    const c = { parts: sc.parts.map(o => Object.assign({}, o, { T: Math.max(o.T, 900), avg: 0 })), wires: sc.wires.map(w => Object.assign({}, w)) };
    const net = buildNet(c); let r = null;
    for (let k = 0; k < 90; k++) r = stepSim(c, 1 / 30, false, net);
    const by = {}; c.parts.forEach(o => { by[o.id] = o; });
    return { by, parts: c.parts, wires: c.wires, net, els: r.els, short: r.els.some(e => e.k === 'bat' && Math.abs(e.i) > SHORT_I), bulbs: c.parts.filter(o => o.t === 'bulb') };
  }
  // 看得懂的說明
  function diagnose(sc, st) {
    const d = diagnose0(sc, st); if (d.k !== 'short' && d.k !== 'closed' && sc.wires.some(w => w.burnt)) return { k: 'open', m: '有一條電線燒斷了，電流過不去。用「✂️ 拿掉」拿走燒斷的電線，想一想怎麼接才不會短路。' }; return d;
  }
  function diagnose0(sc, st) {
    st = st || settle(sc);
    const bulbs = sc.parts.filter(o => o.t === 'bulb'), bats = sc.parts.filter(o => o.t === 'battery');
    const touch = o => { const s = { T: 0, S: 0 }; sc.wires.forEach(w => { if (!w.burnt) ['a', 'b'].forEach(e => { if (w[e] && w[e].p === o.id) s[w[e].n]++; }); }); contacts(sc).forEach(c => { if (c.a === o.id) s[c.an]++; if (c.b === o.id) s[c.bn]++; }); return s; };
    if (st.short) {
      const same = bulbs.find(o => { const s = touch(o); return (s.T >= 2 && !s.S) || (s.S >= 2 && !s.T); });
      if (same) return { k: 'short', same: same.id, m: `兩條電線都碰到燈泡的<b>${touch(same).T ? '底部接點' : '螺旋側邊'}</b>（同一塊金屬），電流直接走過去，沒有進到燈絲。要一條接底部、一條接側邊才會亮。` };
      return { k: 'short', m: '電池的＋極和－極之間有一條<b>不用經過燈泡的近路</b>，電流全部從那裡衝過去，電線和電池都會發燙。' };
    }
    const lit = st.bulbs.filter(o => bright(o) > LIT);
    if (lit.length || st.els.some(e => e.k === 'motor' && Math.abs(e.i) > 0.03)) return { k: 'closed', m: lit.length ? '電流繞了一圈，從燈泡的一塊金屬進去、走過燈絲、再從另一塊金屬出來。' : '電流繞了一圈，馬達轉動了。' };
    if (bulbs.some(o => o.burnt)) return { k: 'open', m: '燈絲燒斷了，電流過不去，整條路都斷了。點燈泡可以換新的。' };
    if (bats.length && bats.every(o => o.q <= 0.02)) return { k: 'open', m: '電池沒電了。點電池可以換新的。' };
    if (bats.length >= 2 && st.els.some(e => e.k === 'wire') && bulbs.length && st.net.els.filter(e => e.k === 'bat').length >= 2 && bulbs.some(o => { const s = touch(o); return s.T && s.S; })) {
      const el = st.els.filter(e => e.k === 'bulb'); if (el.length && el.every(e => Math.abs(e.i) < 0.02) && loopHasTwoBats(st)) return { k: 'open', m: '兩顆電池的方向相反，力量互相抵消了。把其中一顆轉過來試試。' };
    }
    const one = bulbs.find(o => { const s = touch(o); return !s.T !== !s.S; });
    if (one) return { k: 'open', m: `燈泡只有<b>${touch(one).T ? '底部接點' : '螺旋側邊'}</b>接到東西，另一塊金屬（${touch(one).T ? '螺旋側邊' : '底部接點'}）還沒接。路只接了一半，電流就不會流動。` };
    if (sc.wires.some(w => w.burnt)) return { k: 'open', m: '有電線燒斷了，路不通。把它拿掉，重新畫一條。' };
    if (sc.wires.some(w => !w.a || !w.b)) return { k: 'open', m: '有電線的銅線頭沒有碰到金屬（灰色圈圈的地方）。' };
    return { k: 'open', m: '電流還沒有路可以從電池＋極走一圈回到－極。' };
  }
  function loopHasTwoBats(st) {   // 把電池都當成同方向以後會不會亮
    const els = st.net.els.map(e => Object.assign({}, e)); const f = els.filter(e => e.k === 'bat');
    for (let k = 0; k < f.length; k++) { const c = els.map(e => Object.assign({}, e)); c[els.indexOf(f[k])].V *= -1; solveNet({ els: c }); if (c.some(e => e.k === 'bulb' && Math.abs(e.i) > 0.1)) return true; }
    return false;
  }

  // ════════════════════════════════════════════════════════════════════
  //  擺電路用的小工具（示範電路、任務、自動測試都用這個）
  // ════════════════════════════════════════════════════════════════════
  let uid = 1;
  const mkPart = (t, x, y, rot, extra) => Object.assign({ id: 'p' + uid++, t, x, y, rot: rot || 0, i: 0 }, t === 'battery' ? { q: 1 } : t === 'bulb' ? { T: T_AMB, life: 1 } : t === 'switch' ? { on: false } : {}, extra || {});
  const wireCol = (sc, w) => { const b = e => { const t = w[e]; if (!t || !t.p) return 0; const o = sc.parts.find(x => x.id === t.p); return o && o.t === 'battery' ? t.n : 0; }; const p = [b('a'), b('b')]; return p.includes('P') && !p.includes('M') ? 'red' : p.includes('M') && !p.includes('P') ? 'black' : p.includes('P') ? 'red' : 'blue'; };
  const tipQ = pad => pad.l ? pad.l[pad.l.length - 1] : pad.r ? (Math.abs(pad.r[0]) > Math.abs(pad.r[2]) ? [pad.r[0], (pad.r[1] + pad.r[3]) / 2] : [pad.r[2], (pad.r[1] + pad.r[3]) / 2]) : [pad.c[0], pad.c[1]];
  function curve(P) {   // 通過每個點的平滑曲線
    if (P.length < 3) { const [a, b] = P, n = Math.max(2, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 10)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.round(hyp(c[0] - b[0], c[1] - b[1]) / 10));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
    }
    o.push(P[P.length - 1].slice()); return o;
  }
  // end：[物件, 節點, 碰到的位置（可省略）]；mids：中間經過的點
  function link(sc, A, B, mids, extra) {
    const E = ([o, n, q]) => { const pad = padOf(o, n); q = q || tipQ(pad); return { att: { p: o.id, n, q: q.slice() }, w: toW(o, q) }; };
    const a = E(A), b = E(B), w = Object.assign({ id: 'w' + uid++, pts: curve([a.w].concat(mids || [], [b.w])), a: a.att, b: b.att, i: 0, heat: 0, ph: 0, kf: 0.92 + Math.random() * 0.16 }, extra || {});
    sc.wires.push(w); w.col = wireCol(sc, w); return w;
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫圖（燈泡、電池都畫得出裡面的樣子）
  // ════════════════════════════════════════════════════════════════════
  const OPT = { flow: true, ele: false, inside: true, num: false, sym: false, dark: false };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_circuit_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_circuit_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))));
  const rgb = (c, a) => a === undefined ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a})`;
  const HOT = [[700, [120, 126, 135]], [900, [130, 40, 25]], [1300, [225, 70, 25]], [1700, [255, 150, 50]], [2200, [255, 214, 125]], [2800, [255, 244, 215]], [3400, [255, 255, 255]]];
  function hotCol(T) { if (T <= HOT[0][0]) return HOT[0][1]; for (let i = 1; i < HOT.length; i++) if (T < HOT[i][0]) return mix(HOT[i - 1][1], HOT[i][1], (T - HOT[i - 1][0]) / (HOT[i][0] - HOT[i - 1][0])); return [255, 255, 255]; }
  // 燈絲（螺旋）和燈泡裡面電流走的路
  const FIL = Array.from({ length: 65 }, (_, i) => { const u = i / 64; return [-16 + 32 * u, -60 - 7 * Math.sin(Math.PI * u) + 3.6 * Math.sin(u * Math.PI * 2 * 8)]; });
  const IN = {
    bulb: [[0, 34], [0, 12], [-4, -12], [-5, -32], [-16, -60]].concat(FIL.filter((_, i) => i % 8 === 0).map(p => [p[0], -60 - 7 * Math.sin(Math.PI * (p[0] + 16) / 32)]), [[16, -60], [5, -32], [5, -14], [17, -9], [18, 4]]),
    battery: [[-70, 0], [-54, 15], [40, 15], [66, 0]], switch: [[-40, 0], [40, 0]], motor: [[-30, 22], [-12, 8], [12, 8], [30, 22]], obj: null
  };
  const SYMP = { battery: [[-70, 0], [66, 0]], bulb: [[0, 34], [0, 2], [17, -5], [30, -22], [30, 4]], motor: [[-30, 22], [-20, 4], [20, 4], [30, 22]] };
  const innerPath = o => (OPT.sym && SYMP[o.t]) || IN[o.t] || [TYPES[o.t].pads[0].root, TYPES[o.t].pads[1].root];
  function line(g, pts, col, w, dash) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function txt(g, t, x, y, sz, col, al) { g.font = `900 ${sz}px "Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif`; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); }
  const COPPER = '#c77a35', COPPER2 = '#f0b27a';
  function copperStrip(g, l) { line(g, l, '#7d4a1c', 8); line(g, l, COPPER, 6); line(g, l, COPPER2, 2); }

  function drawBulb(g, o) {
    const br = bright(o), T = o.T, c = hotCol(T), lit = T > 800 && !o.burnt, pads = TYPES.bulb.pads;
    pads.forEach(p => copperStrip(g, p.l));
    g.save();
    if (o.out) { g.translate(3, -26); g.rotate(0.09); }
    if (lit || o.flash > 0) {   // 光暈
      const a = o.flash > 0 ? o.flash : Math.min(0.92, 0.12 + 0.42 * Math.sqrt(br)), R = 44 + 78 * Math.min(1.7, Math.sqrt(br)) + (o.flash || 0) * 120, gr = g.createRadialGradient(0, -60, 4, 0, -60, R);
      gr.addColorStop(0, rgb(mix(c, [255, 255, 255], 0.3), a)); gr.addColorStop(0.35, rgb(mix(c, [255, 225, 90], 0.5), a * 0.6)); gr.addColorStop(1, rgb([255, 220, 80], 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, -60, R, 0, 7); g.fill();
    }
    const glass = () => { g.beginPath(); g.moveTo(-13, -14); g.bezierCurveTo(-14, -30, -34, -36, -34, -60); g.arc(0, -60, 34, Math.PI, 0); g.bezierCurveTo(34, -36, 14, -30, 13, -14); g.closePath(); };
    glass(); g.fillStyle = o.burnt ? 'rgba(90,90,96,.42)' : lit ? rgb(mix([214, 236, 248], c, Math.min(0.75, br * 0.4)), 0.5) : 'rgba(206,230,244,.42)'; g.fill();
    // 中間的支撐線和玻璃珠
    line(g, [[0, 30], [0, 12], [-4, -12], [-5, -32], [-16, -60]], '#5f6f7c', 2.6); line(g, [[16, -60], [5, -32], [5, -14], [17, -9]], '#5f6f7c', 2.6);
    g.fillStyle = 'rgba(150,190,215,.95)'; rr(g, -9, -37, 18, 8, 4); g.fill();
    // 燈絲
    if (o.burnt) { line(g, FIL.slice(0, 25), '#4a4a4a', 2.4); const e = FIL.slice(44).map(p => [p[0], p[1]]); line(g, e, '#4a4a4a', 2.4); line(g, [FIL[24], [FIL[24][0] + 2, FIL[24][1] + 9]], '#4a4a4a', 2.2); line(g, [e[0], [e[0][0] - 1, e[0][1] + 12]], '#4a4a4a', 2.2); }
    else { if (lit) { g.save(); g.shadowColor = rgb(c); g.shadowBlur = 14; line(g, FIL, rgb(c, 0.6), 6); g.restore(); } line(g, FIL, rgb(c), lit ? 3.4 : 2.4); }
    glass(); g.strokeStyle = '#7fa3b8'; g.lineWidth = 2; g.stroke(); line(g, [[-24, -70], [-19, -80], [-11, -86]], 'rgba(255,255,255,.9)', 4);
    // 螺旋側邊（金屬）：左半邊切開，看得到中間的線沒有碰到它
    const gr = g.createLinearGradient(-18, 0, 18, 0); gr.addColorStop(0, '#8f979e'); gr.addColorStop(0.35, '#eef2f5'); gr.addColorStop(1, '#858d94');
    g.globalAlpha = OPT.inside ? 0.62 : 1; g.fillStyle = gr; g.beginPath(); g.moveTo(-15, -16); for (let y = -16, k = 0; y < 20; y += 6, k++) { g.lineTo(-18, y + 3); g.lineTo(-15, y + 6); } for (let y = 20; y > -16; y -= 6) { g.lineTo(18, y - 3); g.lineTo(15, y - 6); } g.closePath(); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#646c73'; g.lineWidth = 1.6; g.stroke(); for (let y = -11; y < 20; y += 6) line(g, [[-16, y], [16, y + 2.5]], 'rgba(80,88,95,.5)', 1.4);
    if (OPT.inside) line(g, [[0, 30], [0, 12], [-4, -12]], '#37474f', 2.4);
    g.fillStyle = '#23272b'; g.beginPath(); g.moveTo(-15, 20); g.lineTo(15, 20); g.lineTo(8, 29); g.lineTo(-8, 29); g.closePath(); g.fill();   // 絕緣環
    g.fillStyle = '#cfd5da'; g.beginPath(); g.ellipse(0, 31, 8, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#646c73'; g.lineWidth = 1.5; g.stroke();
    g.restore();
  }
  function drawBattery(g, o, t) {
    const q = o.q, i = o.i || 0, see = OPT.inside, hot = o.heat || 0;
    g.fillStyle = '#d9dee2'; rr(g, 58, -11, 17, 22, 4); g.fill(); g.strokeStyle = '#6b747b'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#aab4bb'; rr(g, -76, -21, 12, 42, 3); g.fill(); g.stroke();
    const body = () => rr(g, -67, -28, 128, 56, 7);
    if (see) {
      const z = 1.5 + 6 * q;   // 鋅皮：用越多越薄
      body(); g.fillStyle = '#9fb0bb'; g.fill();
      g.fillStyle = rgb(mix([150, 132, 104], [62, 54, 48], q)); rr(g, -67 + z, -28 + z, 128 - z - 4, 56 - 2 * z, 4); g.fill();
      for (let k = 0; k < 26; k++) { const a = k * 2.399, px = -52 + (k * 37 % 104), py = ((k * 53) % 36) - 18; if (Math.abs(py) > 8) { g.fillStyle = `rgba(0,0,0,${0.12 + 0.1 * Math.sin(a)})`; g.beginPath(); g.arc(px, py, 2.2, 0, 7); g.fill(); } }
      g.fillStyle = '#17191b'; rr(g, -46, -6, 106, 12, 3); g.fill(); line(g, [[-44, -3], [56, -3]], 'rgba(255,255,255,.18)', 1.5);   // 碳棒
      const sp = Math.min(3, Math.abs(i) * 3);
      if (q > 0.02) for (let k = 0; k < 12; k++) {   // 藥糊裡的離子：從鋅皮往碳棒移動
        const u = (k * 0.31 + (i > 0.004 ? t * sp * 0.35 : 0)) % 1, up = k % 2 ? 1 : -1, x = -44 + k * 8.4, y = up * (21 - 12 * u);
        g.globalAlpha = i > 0.004 ? Math.sin(Math.PI * u) : 0.35; g.fillStyle = '#b9f6ca'; g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill(); g.globalAlpha = 1;
      }
      if (OPT.ele) for (let k = 0; k < 16; k++) {   // 鋅皮上的電子往－極跑
        const u = (k / 16 + (i > 0.004 ? t * sp * 0.25 : 0)) % 1; if (k / 16 > 0.15 + q) continue; eDot(g, 54 - 116 * u, k % 2 ? 25 : -25, 3.4);
      }
      body(); g.strokeStyle = '#2d6f86'; g.lineWidth = 3; g.stroke();
      g.save(); body(); g.clip(); g.fillStyle = 'rgba(242,150,30,.5)'; g.fillRect(34, -28, 30, 56); g.fillStyle = 'rgba(25,118,170,.22)'; g.fillRect(-67, -28, 101, 56); g.restore();
    } else { const gr = g.createLinearGradient(0, -28, 0, 28); gr.addColorStop(0, '#0d5f8a'); gr.addColorStop(0.35, '#3aa0d0'); gr.addColorStop(1, '#0a4a6c'); body(); g.fillStyle = gr; g.fill(); g.save(); body(); g.clip(); g.fillStyle = '#f2961e'; g.fillRect(30, -28, 34, 56); g.restore(); body(); g.strokeStyle = '#0a3c57'; g.lineWidth = 2; g.stroke(); }
    if (hot > 0.05) { body(); g.fillStyle = `rgba(230,30,10,${hot * 0.55})`; g.fill(); }
    [[46, true], [-50, false]].forEach(([x, p]) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 0, 11, 0, 7); g.fill(); g.strokeStyle = p ? '#c62828' : '#263238'; g.lineWidth = 1.5; g.stroke(); line(g, [[x - 6, 0], [x + 6, 0]].map(a => (COS[o.rot & 3] ? a : p ? a : [x, a[0] - x])), p ? '#c62828' : '#263238', 3.4); if (p) line(g, [[x, -6], [x, 6]], '#c62828', 3.4); });
  }
  function eDot(g, x, y, r) { g.fillStyle = '#1e88e5'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#0d47a1'; g.lineWidth = 1; g.stroke(); if (r > 3) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r * 0.5, y); g.lineTo(x + r * 0.5, y); g.stroke(); } }
  function drawOther(g, o) {
    const t = o.t;
    if (t === 'switch') {
      g.fillStyle = '#6d8ea0'; rr(g, -58, -24, 116, 48, 10); g.fill(); g.strokeStyle = '#455a64'; g.lineWidth = 2; g.stroke();
      [[-64, -38], [38, 64]].forEach(([a, b]) => { g.fillStyle = COPPER; rr(g, a, -9, b - a, 18, 4); g.fill(); g.strokeStyle = '#7d4a1c'; g.stroke(); });
      const e = o.on ? [40, 0] : [26, -44]; line(g, [[-40, 0], e], '#7d4a1c', 12); line(g, [[-40, 0], e], COPPER2, 8); g.fillStyle = '#d32f2f'; g.beginPath(); g.arc(e[0] - (o.on ? 12 : 4), e[1] + (o.on ? 0 : 8), 9, 0, 7); g.fill(); g.fillStyle = '#5d4037'; g.beginPath(); g.arc(-40, 0, 5, 0, 7); g.fill();
    } else if (t === 'motor') {
      TYPES.motor.pads.forEach(p => copperStrip(g, p.l)); g.fillStyle = '#90a4ae'; g.beginPath(); g.arc(0, 4, 33, 0, 7); g.fill(); g.strokeStyle = '#455a64'; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(0, 4); g.rotate(o.ang || 0); for (let k = 0; k < 3; k++) { g.rotate(Math.PI * 2 / 3); g.fillStyle = ['#ef5350', '#ffca28', '#42a5f5'][k]; g.beginPath(); g.ellipse(0, -24, 10, 22, 0.35, 0, 7); g.fill(); } g.fillStyle = '#37474f'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore();
    } else if (t === 'gap') {
      g.fillStyle = '#efe3cf'; rr(g, -86, -22, 172, 44, 8); g.fill(); g.strokeStyle = '#a1887f'; g.lineWidth = 2; g.stroke();
      [[-78, -32], [32, 78]].forEach(([a, b]) => { g.fillStyle = COPPER; rr(g, a, -12, b - a, 24, 4); g.fill(); g.strokeStyle = '#7d4a1c'; g.stroke(); }); line(g, [[-26, 0], [26, 0]], '#a1887f', 2, [5, 6]);
    } else if (t === 'clip') { const P = [[-46, -10], [34, -10], [46, 0], [34, 12], [-30, 12], [-40, 5], [-30, -3], [26, -3]]; line(g, P, '#58636b', 7); line(g, P, '#cfd8dc', 4); }
    else if (t === 'coin') { const gr = g.createRadialGradient(-14, -14, 4, 0, 0, 46); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(0.6, '#d08a45'); gr.addColorStop(1, '#9c5d22'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.strokeStyle = '#7d4a1c'; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(0, 0, 36, 0, 7); g.lineWidth = 2; g.stroke(); txt(g, '銅', 0, 2, 30, '#7d4a1c'); }
    else if (t === 'eraser') { g.fillStyle = '#f8bbd0'; rr(g, -48, -22, 96, 44, 8); g.fill(); g.strokeStyle = '#c2185b'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#64b5f6'; g.fillRect(-22, -21, 44, 42); txt(g, '橡皮擦', 0, 1, 13, '#fff'); }
    else if (t === 'ruler') { g.fillStyle = 'rgba(255,241,150,.88)'; rr(g, -62, -17, 124, 34, 3); g.fill(); g.strokeStyle = '#b8860b'; g.lineWidth = 2; g.stroke(); for (let k = 0; k <= 11; k++) line(g, [[-56 + k * 10, -17], [-56 + k * 10, k % 5 ? -10 : -5]], '#8d6e00', 1.4); txt(g, '塑膠尺', 0, 6, 12, '#8d6e00'); }
  }
  function drawSym(g, o) {
    const K = '#1f2a30', br = bright(o);
    if (o.t === 'battery') { line(g, [[-76, 0], [-7, 0]], K, 4); line(g, [[7, 0], [75, 0]], K, 4); line(g, [[7, -26], [7, 26]], o.heat > 0.1 ? '#d50000' : K, 4); line(g, [[-7, -13], [-7, 13]], o.heat > 0.1 ? '#d50000' : K, 9); line(g, [[20, -18], [30, -18]], '#c62828', 3); line(g, [[25, -23], [25, -13]], '#c62828', 3); }
    else if (o.t === 'bulb') { line(g, [[-52, 50], [0, 50], [0, 2]], K, 4); line(g, [[54, 32], [30, 32], [30, -22], [24, -22]], K, 4); g.beginPath(); g.arc(0, -22, 24, 0, 7); g.fillStyle = br > 0.02 ? `rgba(255,214,0,${Math.min(1, 0.2 + 0.35 * Math.sqrt(br))})` : '#fff'; if (!o.out) g.fill(); g.strokeStyle = o.out ? '#9e9e9e' : K; g.lineWidth = 4; g.setLineDash(o.out ? [6, 5] : []); g.stroke(); g.setLineDash([]); if (!o.out) { line(g, [[-17, -39], [17, -5]], o.burnt ? '#d50000' : K, 4); line(g, [[17, -39], [-17, -5]], o.burnt ? '#d50000' : K, 4); } if (o.burnt) txt(g, '燒斷', 0, -58, 14, '#d50000'); }
    else if (o.t === 'switch') { line(g, [[-64, 0], [-30, 0]], K, 4); line(g, [[30, 0], [64, 0]], K, 4); line(g, [[-30, 0], o.on ? [30, 0] : [22, -30]], K, 4); [-30, 30].forEach(x => { g.fillStyle = K; g.beginPath(); g.arc(x, 0, 6, 0, 7); g.fill(); }); }
    else if (o.t === 'motor') { TYPES.motor.pads.forEach(p => line(g, p.l, K, 4)); g.beginPath(); g.arc(0, 4, 30, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = K; g.lineWidth = 4; g.stroke(); txt(g, 'M', 0, 5, 28, K); }
    else drawOther(g, o);
  }
  function drawPart(g, o, t) { g.save(); g.translate(o.x, o.y); g.rotate((o.rot & 3) * Math.PI / 2); if (OPT.sym) drawSym(g, o); else if (o.t === 'bulb') drawBulb(g, o); else if (o.t === 'battery') drawBattery(g, o, t); else drawOther(g, o); g.restore(); }

  const WC = { red: ['#e53935', '#8e1b18'], black: ['#4a5157', '#20262a'], blue: ['#1e88e5', '#0d4d8c'] };
  const lenOf = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  function cutPts(pts, s0, s1) {   // 取出沿線 s0～s1 的一段
    const o = []; let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = hyp(b[0] - a[0], b[1] - a[1]); if (!d) continue; const at = x => [a[0] + (b[0] - a[0]) * (x - s) / d, a[1] + (b[1] - a[1]) * (x - s) / d];
      if (s + d >= s0 && s <= s1) { if (!o.length) o.push(at(Math.max(s0, s))); o.push(at(Math.min(s1, s + d))); }
      s += d;
    }
    return o;
  }
  function drawWire(g, w) {
    const L = lenOf(w.pts), h = w.heat || 0;
    if (OPT.sym) { line(g, w.pts, w.burnt ? '#bbb' : '#1f2a30', 4, w.burnt ? [6, 8] : []); return; }
    const st = Math.min(20, L * 0.28), c = WC[w.col] || WC.blue, segs = w.burnt ? [[0, L * 0.5 - 9], [L * 0.5 + 9, L]] : [[0, L]];
    segs.forEach(([a, b]) => {
      const cu = cutPts(w.pts, a, b); if (cu.length < 2) return;
      if (h > 0.25) { g.save(); g.shadowColor = '#ff3d00'; g.shadowBlur = 16 * h; line(g, cu, '#ff7043', 5); g.restore(); }
      line(g, cu, '#7d4a1c', 5.5); line(g, cu, h > 0.3 ? rgb(mix([199, 122, 53], [255, 200, 90], h)) : COPPER, 4); line(g, cu, COPPER2, 1.3);
      const ins = cutPts(w.pts, Math.max(a, st) + (w.burnt && a ? 7 : 0), Math.min(b, L - st) - (w.burnt && !a ? 7 : 0));   // 兩端剝皮
      if (ins.length > 1) { g.lineCap = 'butt'; const k = w.burnt ? 0.75 : Math.max(0, h - 0.2); const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); line(g, ins, rgb(mix(hex(c[1]), [30, 22, 18], k)), 11); line(g, ins, rgb(mix(hex(c[0]), [62, 42, 32], k)), 8); line(g, ins, 'rgba(255,255,255,.25)', 2); }
    });
  }
  // 一個元件上電流走的整條路（世界座標）
  function flowPath(sc, e) {
    if (e.k === 'wire') {
      const w = e.o, ends = ['a', 'b'].map(k => { const t = w[k]; if (!t || !t.p) return []; const o = sc.parts.find(p => p.id === t.p); return o ? padRoute(padOf(o, t.n), t.q).map(q => toW(o, q)) : []; });
      return ends[0].slice().reverse().concat(w.pts, ends[1]);
    }
    return innerPath(e.o).map(q => toW(e.o, q));
  }
  const speed = i => Math.sign(i) * Math.min(620, 210 * Math.pow(Math.abs(i), 0.8));
  function drawFlow(g, pts, ph, i, scale, still) {   // 在一條路上畫會跑的光點
    scale = scale || 1; const gap = 27 * scale, L = lenOf(pts); if (L < 4) return;
    const dir = OPT.ele ? -1 : 1, fast = Math.abs(i) > 2; let s = 0, next = (((ph * dir) % gap) + gap) % gap;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], d = hyp(b[0] - a[0], b[1] - a[1]); if (!d) continue;
      while (next <= s + d) {
        const u = (next - s) / d, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, sg = Math.sign(i) * dir || 1, ux = (b[0] - a[0]) / d * sg, uy = (b[1] - a[1]) / d * sg;
        if (fast) line(g, [[x - ux * 16 * scale, y - uy * 16 * scale], [x, y]], OPT.ele ? 'rgba(30,136,229,.45)' : 'rgba(255,193,7,.55)', 4 * scale);
        if (OPT.ele) { g.globalAlpha = still ? 0.55 : 1; eDot(g, x, y, 4.6 * scale); g.globalAlpha = 1; }
        else { g.fillStyle = '#ffe93b'; g.strokeStyle = '#e65100'; g.lineWidth = 1.4 * scale; g.beginPath(); g.moveTo(x + ux * 6.5 * scale, y + uy * 6.5 * scale); g.lineTo(x - ux * 4.5 * scale - uy * 5 * scale, y - uy * 4.5 * scale + ux * 5 * scale); g.lineTo(x - ux * 4.5 * scale + uy * 5 * scale, y - uy * 4.5 * scale - ux * 5 * scale); g.closePath(); g.fill(); g.stroke(); }
        next += gap;
      }
      s += d;
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  示範電路（自由實驗可以直接叫出來，老師上課用）
  // ════════════════════════════════════════════════════════════════════
  const put = (sc, ...a) => { const o = mkPart(...a); sc.parts.push(o); return o; };
  function one(sc) { const b = put(sc, 'battery', 500, 500, 2), l = put(sc, 'bulb', 500, 210); link(sc, [b, 'P'], [l, 'T'], [[330, 470], [340, 290]]); link(sc, [l, 'S'], [b, 'M'], [[660, 290], [670, 460]]); return { b, l }; }
  function batRow(sc, n) { const x0 = 500 - (n - 1) * 76, B = []; for (let i = 0; i < n; i++) B.push(put(sc, 'battery', x0 + i * 152, 520, 2)); const l = put(sc, 'bulb', 500, 230), a = x0 - 76, z = x0 + (n - 1) * 152 + 76; link(sc, [B[0], 'P'], [l, 'T'], [[a - 70, 470], [a - 10 + n * 14, 320]]); link(sc, [l, 'S'], [B[n - 1], 'M'], [[z + 10 - n * 14, 300], [z + 70, 460]]); return { B, l }; }
  const DEMO = [
    ['one', '一顆電池、一顆燈泡', sc => one(sc)],
    ['bs', '電池串聯（2 顆）', sc => batRow(sc, 2)],
    ['bp', '電池並聯（2 顆）', sc => { const { b, l } = one(sc); b.y = 450; sc.wires.length = 0; link(sc, [b, 'P'], [l, 'T'], [[350, 430], [350, 290]]); link(sc, [l, 'S'], [b, 'M'], [[650, 280], [660, 420]]); const c = put(sc, 'battery', 500, 555, 2); link(sc, [b, 'P', [75, 8]], [c, 'P'], [[385, 505]]); link(sc, [b, 'M', [-76, 10]], [c, 'M'], [[615, 505]]); }],
    ['ls', '燈泡串聯（2 顆）', sc => { const b = put(sc, 'battery', 500, 500, 2), p = put(sc, 'bulb', 350, 220), q = put(sc, 'bulb', 650, 220); link(sc, [b, 'P'], [p, 'T'], [[250, 480], [200, 330]]); link(sc, [p, 'S'], [q, 'T'], [[500, 300]]); link(sc, [q, 'S'], [b, 'M'], [[800, 320], [760, 480]]); }],
    ['lp', '燈泡並聯（2 顆）', sc => { const b = put(sc, 'battery', 500, 560, 2), p = put(sc, 'bulb', 500, 120), q = put(sc, 'bulb', 500, 340); link(sc, [b, 'P'], [p, 'T'], [[270, 520], [230, 320], [310, 180]]); link(sc, [p, 'S'], [b, 'M'], [[700, 180], [780, 330], [730, 520]]); link(sc, [b, 'P', [75, -8]], [q, 'T'], [[370, 500], [360, 410]]); link(sc, [q, 'S'], [b, 'M', [-76, -10]], [[640, 400], [630, 500]]); }],
    ['b3', '3 顆電池串聯（過一會兒燈絲會燒斷）', sc => batRow(sc, 3)],
    ['b4', '4 顆電池串聯（瞬間超亮就燒斷）', sc => batRow(sc, 4)],
    ['sh', '短路：多一條近路', sc => { const { b } = one(sc); link(sc, [b, 'P', [75, -8]], [b, 'M', [-76, -10]], [[420, 420], [580, 420]]); }],
    ['w1', '錯誤接法：兩條線都接到底部', sc => { const b = put(sc, 'battery', 500, 520, 2), l = put(sc, 'bulb', 500, 230); link(sc, [b, 'P'], [l, 'T'], [[320, 480], [340, 320]]); link(sc, [l, 'T', [0, 42]], [b, 'M'], [[600, 330], [680, 460]]); }],
    ['w2', '錯誤接法：兩條線都接到側邊', sc => { const b = put(sc, 'battery', 500, 520, 2), l = put(sc, 'bulb', 500, 230); link(sc, [b, 'P'], [l, 'S', [-18, 2]], [[320, 480], [330, 260]]); link(sc, [l, 'S'], [b, 'M'], [[670, 290], [680, 460]]); }],
    ['w0', '只用一條電線：燈泡坐在電池上', sc => { const b = put(sc, 'battery', 480, 440, 3), l = put(sc, 'bulb', 480, 315); link(sc, [l, 'S'], [b, 'M'], [[640, 400], [620, 560]]); }]
  ];

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  const by = (sc, t) => sc.parts.filter(o => o.t === t);
  const fix = { fixed: true };
  const TASKS = [
    { id: 'lcC1', ico: '1️⃣', short: '點亮小燈泡', desc: '電要怎麼走過燈絲', xp: 5,
      text: '選「✏️ 導電筆」，從電池的金屬<b>拖曳畫線</b>到燈泡的金屬，放開就變成電線。用 2 條電線讓燈泡亮起來！（燈泡有<b>兩塊不同的金屬</b>：底部接點和螺旋側邊）',
      pre: sc => { put(sc, 'battery', 260, 380, 3, fix); put(sc, 'bulb', 660, 320, 0, fix); }, tools: {},
      sol: sc => { const b = by(sc, 'battery')[0], l = by(sc, 'bulb')[0]; link(sc, [b, 'P'], [l, 'T']); link(sc, [l, 'S'], [b, 'M'], [[700, 560]]); },
      check: (sc, st) => st.short ? diagnose(sc, st).m : st.bulbs.some(o => bright(o) > 0.5) ? '' : diagnose(sc, st).m,
      learn: '電流從電池的＋極出發，從燈泡的<b>一塊金屬</b>進去，走過細細的<b>燈絲</b>，再從<b>另一塊金屬</b>出來，回到－極，繞成一圈，叫做<b>通路</b>。燈絲很熱才會發光。只要有一個地方斷掉就是<b>斷路</b>，燈泡不會亮。' },
    { id: 'lcC6', ico: '2️⃣', short: '燈泡偵探', desc: '先猜哪一個會亮', xp: 6, quiz: 'one', hold: true, nopen: true,
      text: '甲、乙、丙、丁四種接法，現在<b>還沒通電</b>。仔細看電線碰到燈泡的<b>哪一塊金屬</b>，猜猜看只有哪一個會亮？送出答案就會通電！',
      labels: [['甲', 40, 40], ['乙', 540, 40], ['丙', 40, 350], ['丁', 540, 350]],
      pre: sc => {
        const cell = (x, y, f) => { const b = put(sc, 'battery', x + 250, y + 245, 2, fix), l = put(sc, 'bulb', x + 250, y + 120, 0, fix); f(b, l, x, y); };
        cell(0, 0, (b, l, x, y) => { link(sc, [b, 'P'], [l, 'T', [0, 42]], [[x + 120, y + 215], [x + 170, y + 160]], fix); link(sc, [l, 'T', [-40, 50]], [b, 'M'], [[x + 150, y + 200], [x + 330, y + 200], [x + 370, y + 225]], fix); });
        cell(500, 0, (b, l, x, y) => { link(sc, [b, 'P'], [l, 'S', [-18, 2]], [[x + 110, y + 215], [x + 150, y + 120]], fix); link(sc, [l, 'S'], [b, 'M'], [[x + 370, y + 160], [x + 385, y + 220]], fix); });
        cell(0, 310, (b, l, x, y) => { link(sc, [b, 'P'], [l, 'T'], [[x + 110, y + 220], [x + 140, y + 180]], fix); link(sc, [l, 'S'], [b, 'M'], [[x + 370, y + 160], [x + 385, y + 220]], fix); });
        cell(500, 310, (b, l, x, y) => { link(sc, [b, 'P'], [l, 'T'], [[x + 110, y + 220], [x + 140, y + 180]], fix); });
      }, tools: {}, opts: [['甲', '甲'], ['乙', '乙'], ['丙', '丙'], ['丁', '丁']], answerKeys: ['丙'],
      why: '看清楚：一條要接<b>底部接點</b>，另一條要接<b>螺旋側邊</b>，電流才會走過中間的燈絲。',
      learn: '丙：一條接底部、一條接側邊，電流走過燈絲，燈泡亮了。<br>甲、乙：兩條電線都碰到<b>同一塊金屬</b>，電流直接走過去，沒有進到燈絲，這是<b>短路</b>，電線會發燙燒斷。丁：只接一條，沒有繞成一圈。' },
    { id: 'lcC2', ico: '3️⃣', short: '超級亮燈泡', desc: '兩顆電池怎麼接最亮', xp: 6,
      text: '給你 <b>2 顆電池</b>。想辦法讓燈泡變得「<b>超級亮</b>」！（亮度要超過一顆電池時的 2 倍）電池頭尾的金屬碰在一起也會通喔。',
      pre: sc => { put(sc, 'bulb', 500, 200, 0, fix); }, tools: { battery: 2 },
      sol: sc => { const l = by(sc, 'bulb')[0], a = put(sc, 'battery', 424, 500, 2), b = put(sc, 'battery', 576, 500, 2); link(sc, [a, 'P'], [l, 'T']); link(sc, [l, 'S'], [b, 'M']); },
      check: (sc, st) => {
        if (st.short) return diagnose(sc, st).m;
        const b = Math.max(0, ...st.bulbs.map(bright));
        if (b > 2) return '';
        return b > LIT ? `燈泡亮了，可是只有 ${b.toFixed(1)} 倍。兩顆電池換個接法試試：一顆的＋極接另一顆的－極（頭接尾）。` : diagnose(sc, st).m;
      },
      learn: '兩顆電池<b>頭接尾（＋接－）</b>排成一串，叫做<b>電池串聯</b>，推動電流的力量變大，燈絲更熱、更亮。兩顆電池並排（＋接＋、－接－）叫做<b>電池並聯</b>，亮度和一顆差不多，但是每顆電池出的力比較少，可以用比較久。' },
    { id: 'lcC3', ico: '4️⃣', short: '拔掉也會亮', desc: '燈泡並聯', xp: 8,
      text: '給你 1 顆電池、<b>2 顆燈泡</b>。接出兩顆燈泡都會亮的電路，而且把<b>其中 1 顆轉鬆，另一顆還要亮著</b>！（點燈泡，再按「轉鬆」試試看）',
      pre: () => {}, tools: { battery: 1, bulb: 2 },
      sol: sc => DEMO.find(d => d[0] === 'lp')[2](sc),
      check: (sc, st) => {
        if (st.short) return diagnose(sc, st).m;
        const L = by(sc, 'bulb');
        if (L.length < 2) return '兩顆燈泡都要放上去喔！';
        if (L.some(o => o.out)) return '先把轉鬆的燈泡轉緊。';
        if (!st.bulbs.every(o => bright(o) > LIT)) return '兩顆燈泡都要亮。' + diagnose(sc, st).m;
        for (const x of L) { const c = { parts: sc.parts.map(o => o === x ? Object.assign({}, o, { out: true }) : o), wires: sc.wires }, s2 = settle(c); if (!s2.bulbs.filter(o => o.id !== x.id).every(o => bright(o) > LIT)) return '兩顆都亮了！可是轉鬆一顆時另一顆也熄了，而且兩顆都比較暗，這是<b>串聯</b>。試試讓每顆燈泡各自有一條路連到電池。'; }
        return '';
      },
      learn: '每顆燈泡各自有一條路通到電池，叫做<b>燈泡並聯</b>：亮度和只接一顆差不多，一顆壞了另一顆還會亮。家裡的電燈就是並聯。<br>兩顆燈泡排成一串是<b>燈泡串聯</b>：電流要連續走過兩條燈絲，兩顆都變暗，壞一顆就全滅。' },
    { id: 'lcC4', ico: '5️⃣', short: '導體大考驗', desc: '哪些東西會導電？', xp: 6, quiz: 'two', nopen: true,
      text: '電路中間有一個<b>測試座</b>，兩片銅片沒有相連。把迴紋針、銅幣、橡皮擦、塑膠尺一個一個<b>拖到測試座上</b>，找出<b>哪兩個物品</b>可以讓燈泡亮，再勾選答案。',
      pre: sc => {
        const b = put(sc, 'battery', 260, 160, 2, fix), l = put(sc, 'bulb', 620, 170, 0, fix), g = put(sc, 'gap', 430, 400, 0, fix);
        link(sc, [b, 'M'], [l, 'T'], [[450, 180]], fix); link(sc, [l, 'S'], [g, 'B'], [[740, 280], [640, 400]], fix); link(sc, [g, 'A'], [b, 'P'], [[220, 400], [110, 270]], fix);
        put(sc, 'clip', 160, 550); put(sc, 'coin', 370, 550); put(sc, 'eraser', 580, 550); put(sc, 'ruler', 800, 550);
      }, tools: {}, opts: ['clip', 'coin', 'eraser', 'ruler'].map(k => [k, TYPES[k].name]), answerKeys: ['clip', 'coin'],
      why: '把每個物品都放到測試座上試試看，燈泡亮了才是可以導電的！',
      learn: '<b>迴紋針（鐵）</b>和<b>銅幣（銅）</b>是金屬，電可以通過，叫做<b>導體</b>。<b>橡皮擦</b>和<b>塑膠尺</b>電過不去，叫做<b>絕緣體</b>。電線外面包塑膠皮，就是用絕緣體保護我們；要接的地方才剝掉皮、露出銅線。' },
    { id: 'lcC5', ico: '6️⃣', short: '開關控制', desc: '按開關才會亮', xp: 6,
      text: '用 1 顆電池、1 顆燈泡、<b>1 個開關</b>和電線，接出「<b>開關打開時燈泡熄、開關按下時燈泡亮</b>」的電路。（點開關可以切換）',
      pre: () => {}, tools: { battery: 1, bulb: 1, switch: 1 },
      sol: sc => { const b = put(sc, 'battery', 350, 500, 2), s = put(sc, 'switch', 640, 500), l = put(sc, 'bulb', 500, 210); link(sc, [b, 'P'], [l, 'T'], [[200, 400]]); link(sc, [l, 'S'], [s, 'B'], [[760, 380]]); link(sc, [s, 'A'], [b, 'M']); },
      check: sc => {
        const sw = by(sc, 'switch')[0], l = by(sc, 'bulb')[0];
        if (!sw || !l) return '開關和燈泡都要放上去。';
        const f = on => settle({ parts: sc.parts.map(o => o.t === 'switch' ? Object.assign({}, o, { on }) : o.t === 'bulb' ? Object.assign({}, o, { out: false }) : o), wires: sc.wires }), a = f(true), b = f(false);
        if (a.short) return '開關按下時會短路！電流沒有走過燈泡。';
        if (b.short) return diagnose(sc, b).m;
        if (!a.bulbs.some(o => bright(o) > LIT)) return '開關按下時燈泡要亮：先接成通路，再把開關接在路上。';
        if (b.bulbs.some(o => bright(o) > LIT)) return '開關打開時燈泡還是亮的，開關沒有接在電流必經的路上喔！';
        return '';
      },
      learn: '開關接在電路上，按下（閉合）時金屬片碰在一起，電路是<b>通路</b>，燈泡亮；打開時金屬片分開，電路變成<b>斷路</b>，燈泡就熄了。' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `電路・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ════════════════════════════════════════════════════════════════════
  //  操作
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0, lastT = 0, clock = 0, infoT = 0;
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);
  function newScene(task, demo) {
    const sc = { parts: [], wires: [] };
    if (task) task.pre(sc); else { const d = DEMO.find(x => x[0] === demo); if (d) d[2](sc); }
    return { task, sc, demo: demo || '', tool: task && task.nopen ? 'hand' : 'pen', sel: null, drag: null, left: task ? Object.assign({}, task.tools) : null, tries: 0, done: false, hold: !!(task && task.hold), t0: Date.now(), hist: [], fx: [], net: null, warned: false };
  }
  const part = id => S.sc.parts.find(o => o.id === id), wire = id => S.sc.wires.find(w => w.id === id);
  const dirty = () => { S.net = null; };
  function snap() { S.hist.push(JSON.stringify({ sc: S.sc, left: S.left })); if (S.hist.length > 30) S.hist.shift(); }
  function undo() { const h = S.hist.pop(); if (!h || S.done) return; const o = JSON.parse(h); S.sc = o.sc; S.left = o.left; S.sel = null; S.warned = false; dirty(); ctx.snd('undo'); renderTools(); renderSel(); }
  // 電線的頭跟著接到的金屬走，中間的線跟著彎
  function syncWires() {
    for (let k = 0; k < 4; k++) {
      let mv = false;
      S.sc.wires.forEach(w => {
        const n = w.pts.length, want = e => { const t = w[e]; if (!t) return null; if (t.p) { const o = part(t.p); return o ? toW(o, t.q) : null; } const x = wire(t.w); return x ? (t.e === 'a' ? x.pts[0] : x.pts[x.pts.length - 1]) : null; };
        const A = want('a') || w.pts[0], B = want('b') || w.pts[n - 1], da = [A[0] - w.pts[0][0], A[1] - w.pts[0][1]], db = [B[0] - w.pts[n - 1][0], B[1] - w.pts[n - 1][1]];
        if (hyp(...da) + hyp(...db) < 0.01) return; mv = true; bend(w, da, db);
      });
      if (!mv) break;
    }
  }
  function bend(w, da, db) { const L = lenOf(w.pts) || 1; let s = 0, last = w.pts[0]; w.pts = w.pts.map(p => { s += hyp(p[0] - last[0], p[1] - last[1]); last = p; const u = s / L; return [p[0] + da[0] * (1 - u) + db[0] * u, p[1] + da[1] * (1 - u) + db[1] * u]; }); }
  const clampP = o => { o.x = Math.max(60, Math.min(W - 60, o.x)); o.y = Math.max(o.t === 'bulb' && !(o.rot & 3) ? 100 : 50, Math.min(H - 50, o.y)); };
  const boxW = (o, m) => { const t = TYPES[o.t], r = o.rot & 1, c = toW(o, [0, t.oy || 0]); return [c[0] - (r ? t.hh : t.hw) - m, c[1] - (r ? t.hw : t.hh) - m, c[0] + (r ? t.hh : t.hw) + m, c[1] + (r ? t.hw : t.hh) + m]; };
  function freeSpot(o) {
    const L = [[200, 480], [420, 480], [640, 480], [820, 480], [250, 200], [500, 200], [750, 200], [880, 330], [120, 330], [500, 340], [320, 340], [680, 340]];
    for (const [x, y] of L) { o.x = x; o.y = y; const a = boxW(o, 14); if (!S.sc.parts.some(q => { if (q === o) return false; const b = boxW(q, 0); return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; })) return; }
    o.x = 150 + Math.random() * 700; o.y = 180 + Math.random() * 350;
  }
  function addPart(t, at) {
    if (S.done) return null;
    if (S.left && !(S.left[t] > 0)) { say(`${TYPES[t].name}用完了！`, 'warn'); ctx.snd('bad'); return null; }
    snap(); const o = mkPart(t, 0, 0, t === 'battery' ? 2 : 0); if (at) { o.x = at[0]; o.y = at[1]; } else freeSpot(o); clampP(o);
    S.sc.parts.push(o); if (S.left) S.left[t]--; S.sel = { p: o.id }; if (at) stick(o); dirty(); ctx.snd('place'); renderTools(); renderSel();
    say(`放上${TYPES[t].name}了。可以拖曳移動；用「✏️ 導電筆」從金屬的地方開始畫電線。`); return o;
  }
  // 放開時，兩塊金屬很靠近就吸在一起
  function stick(o) {
    if (TYPES[o.t].obj) { const g = S.sc.parts.find(q => q.t === 'gap' && hyp(q.x - o.x, q.y - o.y) < 85); if (g) { S.sc.parts.forEach(q => { if (q !== o && TYPES[q.t].obj && hyp(q.x - g.x, q.y - g.y) < 85) { freeSpot(q); } }); o.x = g.x; o.y = g.y - 8; o.rot = 0; syncWires(); return true; } }
    let m = null;
    S.sc.parts.forEach(q => { if (q === o || hyp(q.x - o.x, q.y - o.y) > 200) return; TYPES[o.t].pads.forEach(pa => TYPES[q.t].pads.forEach(pb => padSamples(pa).forEach(s => { const w = toW(o, s), r = padNear(pb, toL(q, w)); if (!m || r.d < m.d) { const t = toW(q, r.p); m = { d: r.d, v: [t[0] - w[0], t[1] - w[1]] }; } }))); });
    if (m && m.d > 0.5 && m.d < 22) { o.x += m.v[0]; o.y += m.v[1]; syncWires(); return true; }
    return !!(m && m.d <= 0.5);
  }
  function remove(sel) {
    if (!sel || S.done) return; const o = sel.p ? part(sel.p) : wire(sel.w); if (!o) return;
    if (o.fixed || (S.task && S.task.nopen)) { say('📌 這個是題目給的，不能拿掉喔！', 'warn'); ctx.snd('bad'); return; }
    snap();
    if (sel.p) { S.sc.parts.splice(S.sc.parts.indexOf(o), 1); if (S.left) S.left[o.t] = (S.left[o.t] || 0) + 1; } else S.sc.wires.splice(S.sc.wires.indexOf(o), 1);
    S.sc.wires.forEach(w => ['a', 'b'].forEach(e => { if (w[e] && (w[e].p === o.id || w[e].w === o.id)) w[e] = null; }));
    S.sel = null; dirty(); ctx.snd('remove'); renderTools(); renderSel();
  }
  function act(k) {
    const o = S.sel && S.sel.p && part(S.sel.p); if (k === 'del') return remove(S.sel); if (!o || S.done) return;
    if (k === 'rot') { if (o.fixed) return say('📌 題目給的不能轉，可以換個地方接電線。', 'warn'); snap(); o.rot = (o.rot + 1) & 3; clampP(o); syncWires(); stick(o); ctx.snd('rotate'); }
    if (k === 'out') { snap(); o.out = !o.out; ctx.snd(o.out ? 'remove' : 'place'); say(o.out ? '燈泡轉鬆了，底部碰不到銅片，這裡就斷路。看看其他燈泡會怎樣？' : '燈泡轉緊了。'); }
    if (k === 'new') { snap(); if (o.t === 'bulb') { o.burnt = false; o.T = T_AMB; o.life = 1; o.flash = 0; say('換上新的燈泡。'); } else { o.q = 1; o.heat = 0; say('換上新的電池。'); } ctx.snd('place'); }
    dirty(); renderSel();
  }
  function toggle(o) { snap(); o.on = !o.on; ctx.snd('place'); dirty(); }

  // ── 找游標碰到什麼 ──
  function hitPad(p, r) { let m = null; S.sc.parts.forEach(o => { if (hyp(o.x - p[0], o.y - p[1]) > 130) return; const q = toL(o, p); TYPES[o.t].pads.forEach(pad => { const n = padNear(pad, q); if (n.d <= r && (!m || n.d < m.d)) m = { d: n.d, o, n: pad.n, q: n.p }; }); }); return m; }
  function hitEnd(p, r, skip) { let m = null; S.sc.wires.forEach(w => { if (w === skip || w.burnt) return; ['a', 'b'].forEach(e => { const q = e === 'a' ? w.pts[0] : w.pts[w.pts.length - 1], d = hyp(q[0] - p[0], q[1] - p[1]); if (d <= r && (!m || d < m.d)) m = { d, w, e, q }; }); }); return m; }
  function hitBody(p) { for (let i = S.sc.parts.length - 1; i >= 0; i--) { const o = S.sc.parts[i], t = TYPES[o.t]; if (t === TYPES.gap) continue; const q = toL(o, p); if (Math.abs(q[0]) <= t.hw + 6 && Math.abs(q[1] - (t.oy || 0)) <= t.hh + 4) return o; } return null; }
  function hitWire(p, r) { let m = null; S.sc.wires.forEach(w => { for (let i = 1; i < w.pts.length; i++) { const q = segNear(p, w.pts[i - 1], w.pts[i]), d = hyp(q[0] - p[0], q[1] - p[1]); if (d <= r && (!m || d < m.d)) m = { d, w }; } }); return m && m.w; }
  // 電線頭要接到哪裡：先看別條電線的銅線頭，再看金屬
  function snapEnd(p, skip, r) { const e = hitEnd(p, r * 0.7, skip), d = hitPad(p, r); if (d && (!e || d.d <= e.d + 4)) return { att: { p: d.o.id, n: d.n, q: d.q }, w: toW(d.o, d.q) }; if (e) { const t = e.w[e.e]; return t && t.p ? { att: { p: t.p, n: t.n, q: t.q.slice() }, w: e.q.slice() } : { att: { w: e.w.id, e: e.e }, w: e.q.slice() }; } return null; }
  function tapped(p) {
    const o = hitBody(p), w = !o && hitWire(p, 14);
    if (S.tool === 'cut') { if (o) remove({ p: o.id }); else if (w) remove({ w: w.id }); return; }
    if (o && o.t === 'switch') { toggle(o); S.sel = { p: o.id }; }
    else if (o) S.sel = { p: o.id }; else S.sel = w ? { w: w.id } : null;
    if (o && ((o.t === 'bulb' && o.burnt) || (o.t === 'battery' && o.q <= 0.02))) act('new');
    renderSel();
  }
  function bindBoard(cv) {
    const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; };
    cv.addEventListener('pointerdown', ev => {
      if (!S || S.done || S.drag || ev.button > 0) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      const p = pos(ev), d = { id: ev.pointerId, p0: p, p, k: 'tap' }; S.drag = d; if (S.tool === 'cut' || S.hold) return;
      const tch = d.tch = ev.pointerType === 'touch' ? Math.max(1.5, Math.min(3, 1.5 * 700 / (cv.clientWidth || 700))) : 1, o = hitBody(p);
      if (S.tool === 'pen') {
        const s = snapEnd(p, null, 12 * tch);
        if (s) { d.k = 'pen'; d.pts = [s.w]; d.from = s.att; } else if (o) { d.k = 'part'; d.o = o; d.off = [o.x - p[0], o.y - p[1]]; } else { d.k = 'pen'; d.pts = [p]; d.from = null; }
      } else {
        const e = hitEnd(p, 18 * tch); if (e && !e.w.fixed) { d.k = 'end'; d.w = e.w; d.e = e.e; } else if (o) { d.k = 'part'; d.o = o; d.off = [o.x - p[0], o.y - p[1]]; }
      }
    });
    cv.addEventListener('pointermove', ev => {
      if (!S) return; const p = pos(ev); S.hover = p; const d = S.drag; if (!d || d.id !== ev.pointerId) return; d.p = p; const far = hyp(p[0] - d.p0[0], p[1] - d.p0[1]) > 7; if (far) d.moved = true; if (!d.moved) return;
      if (d.k === 'pen') { const l = d.pts[d.pts.length - 1]; if (hyp(p[0] - l[0], p[1] - l[1]) > 6) d.pts.push(p); }
      else if (d.k === 'part') { if (d.o.fixed) { if (!d.said) { d.said = 1; say('📌 這個是題目給的，位置不能動。', 'warn'); } return; } if (!d.snap) { snap(); d.snap = 1; S.sel = { p: d.o.id }; } d.o.x = p[0] + d.off[0]; d.o.y = p[1] + d.off[1]; clampP(d.o); syncWires(); dirty(); }
      else if (d.k === 'end') { if (!d.snap) { snap(); d.snap = 1; S.sel = { w: d.w.id }; } d.w[d.e] = null; const q = d.e === 'a' ? d.w.pts[0] : d.w.pts[d.w.pts.length - 1], v = [p[0] - q[0], p[1] - q[1]]; bend(d.w, d.e === 'a' ? v : [0, 0], d.e === 'a' ? [0, 0] : v); syncWires(); dirty(); }
    });
    const up = ev => {
      if (!S || !S.drag || S.drag.id !== ev.pointerId) return; const d = S.drag, p = d.p; S.drag = null; if (ev.type === 'pointercancel') { dirty(); return; }
      if (!d.moved) return tapped(d.p0);
      if (d.k === 'pen') finishWire(d, p);
      else if (d.k === 'part' && d.snap) { if (stick(d.o)) ctx.snd('hit'); dirty(); renderSel(); }
      else if (d.k === 'end') { const s = snapEnd(p, d.w, Math.max(26, 14 * (d.tch || 1))); if (s) { d.w[d.e] = s.att; ctx.snd('hit'); } syncWires(); d.w.col = wireCol(S.sc, d.w); dirty(); renderSel(); }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  const sameMetal = (a, b) => a && b && (a.p ? a.p === b.p && a.n === b.n : a.w === b.w && a.e === b.e);
  function finishWire(d, p) {
    if (lenOf(d.pts) < 26) return null;
    const s = snapEnd(p, null, Math.max(26, 14 * (d.tch || 1)));
    if (s && sameMetal(d.from, s.att)) { say('這條線的兩頭在同一塊金屬上，換一塊金屬試試。', 'warn'); return null; }
    snap(); const pts = d.pts.slice(); pts.push(s ? s.w : p);
    const sm = pts.map((q, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + q[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + q[1] * 2 + pts[i + 1][1]) / 4] : q);   // 手抖的地方修順一點
    const w = { id: 'w' + uid++, pts: sm, a: d.from, b: s ? s.att : null, i: 0, heat: 0, ph: 0, kf: 0.92 + Math.random() * 0.16, born: clock };
    S.sc.wires.push(w); w.col = wireCol(S.sc, w); S.sel = { w: w.id }; dirty(); renderSel(); ctx.snd(w.a && w.b ? 'place' : 'tap');
    if (!w.a || !w.b) say('兩頭的塑膠皮剝掉、露出銅線了，可是有一頭<b>沒有碰到金屬</b>（灰色圈圈）。用「✋ 移動」把它拖到金屬上。', 'warn');
    else { const r = settle(S.sc), g = diagnose(S.sc, r); if (g.k !== 'short') say(g.k === 'closed' ? '✅ 通路！' + g.m : '電線接好了，兩頭露出銅線。' + g.m, g.k === 'closed' ? 'good' : ''); }
    return w;
  }

  // ════════════════════════════════════════════════════════════════════
  //  每一格畫面
  // ════════════════════════════════════════════════════════════════════
  function frame(ts) {
    raf = 0; const cv = view && S && $('#lcCv'); if (!cv) return;
    const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0; lastT = ts; clock += dt;
    if (!S.hold) tick(dt);
    paint(cv); if (clock - infoT > 0.25) { infoT = clock; paintInfo(); }
    raf = requestAnimationFrame(frame);
  }
  function tick(dt) {
    if (!dt) return;
    if (!S.net) S.net = buildNet(S.sc);
    const r = stepSim(S.sc, dt, true, S.net);
    r.els.forEach(e => { e.o.ph = (e.o.ph || 0) + speed(e.i) * dt; });
    S.sc.parts.forEach(o => { if (o.flash > 0) o.flash = Math.max(0, o.flash - dt * 2.2); });
    const hot = (x, y, n) => { if (Math.random() < n * dt) S.fx.push({ x: x + (Math.random() - 0.5) * 20, y, t: 0, r: 6 + Math.random() * 7 }); };
    S.sc.wires.forEach(w => { if (w.heat > 0.35) { const p = w.pts[Math.floor(Math.random() * w.pts.length)]; hot(p[0], p[1], w.heat * 16); } });
    S.sc.parts.forEach(o => { if (o.t === 'battery' && o.heat > 0.3) hot(o.x, o.y - 24, o.heat * 10); });
    S.fx.forEach(f => { f.t += dt; f.y -= 34 * dt; }); S.fx = S.fx.filter(f => f.t < 1.3).slice(-90);
    r.ev.forEach(e => {
      dirty(); ctx.snd('bad'); if (S.done && e.k !== 'wire') return;
      if (e.k === 'burn') say('💥 電流太大，燈絲太熱，<b>瞬間超亮就燒斷了</b>！燈絲斷掉，整條路變成斷路。點燈泡可以換新的。', 'bad');
      if (e.k === 'wire') { const p = cutPts(e.o.pts, lenOf(e.o.pts) / 2 - 1, lenOf(e.o.pts) / 2 + 1)[0] || e.o.pts[0]; for (let k = 0; k < 14; k++) S.fx.push({ x: p[0] + (Math.random() - 0.5) * 24, y: p[1] + (Math.random() - 0.5) * 14, t: 0, r: 8 + Math.random() * 8, hot: k < 6 }); say('🔥 短路的電流太大，<b>電線燒斷了</b>！真的做實驗時，電線和電池會燙傷人，絕對不要這樣接。', 'bad'); }
      if (e.k === 'flat') say('🪫 電池沒電了：外面的鋅皮用掉了。點電池可以換新的。', 'warn');
      renderSel();
    });
    const sh = S.sc.parts.some(o => o.t === 'battery' && o.avg > SHORT_I);
    if (sh && !S.warned && !S.done) { S.warned = true; ctx.snd('bad'); say('⚠️ <b>短路！</b>' + diagnose(S.sc).m, 'bad'); } if (!sh) S.warned = false;
  }
  function paint(cv) {
    const r = cv.clientWidth || 700, dpr = Math.min(2.5, window.devicePixelRatio || 1), k = r * dpr / W, pw = Math.round(W * k), ph = Math.round(H * k); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const g = cv.getContext('2d'), sc = S.sc, d = S.drag; g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = OPT.dark ? '#1b2430' : '#eef4fa'; g.fillRect(0, 0, W, H); g.strokeStyle = OPT.dark ? 'rgba(255,255,255,.04)' : 'rgba(60,100,140,.07)'; g.lineWidth = 1; g.beginPath(); for (let x = 50; x < W; x += 50) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 50; y < H; y += 50) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    if (S.task && S.task.labels) { line(g, [[500, 10], [500, H - 10]], '#90a4ae', 2, [8, 8]); line(g, [[10, 310], [W - 10, 310]], '#90a4ae', 2, [8, 8]); S.task.labels.forEach(l => { g.fillStyle = '#0b6e61'; g.beginPath(); g.arc(l[1], l[2], 24, 0, 7); g.fill(); txt(g, l[0], l[1], l[2] + 1, 26, '#fff'); }); }
    const sel = S.sel;
    sc.parts.slice().sort((a, b) => (a.t === 'gap' ? -1 : 0) - (b.t === 'gap' ? -1 : 0)).forEach(o => {
      if (sel && sel.p === o.id) { const b = boxW(o, 8); g.setLineDash([8, 6]); g.strokeStyle = '#0f9d8a'; g.lineWidth = 2.5; rr(g, b[0], b[1], b[2] - b[0], b[3] - b[1], 12); g.stroke(); g.setLineDash([]); }
      drawPart(g, o, clock);
    });
    sc.wires.forEach(w => { if (sel && sel.w === w.id) line(g, w.pts, 'rgba(15,157,138,.35)', 20); drawWire(g, w); });
    contacts(sc).forEach(c => { g.fillStyle = 'rgba(255,193,7,.9)'; g.beginPath(); g.arc(c.at[0], c.at[1], 4.5, 0, 7); g.fill(); });
    // 還沒碰到金屬的電線頭
    sc.wires.forEach(w => { if (!w.burnt) ['a', 'b'].forEach(e => { if (!w[e] && !(sc.wires.some(x => x !== w && ['a', 'b'].some(f => x[f] && x[f].w === w.id && x[f].e === e)))) { const p = e === 'a' ? w.pts[0] : w.pts[w.pts.length - 1]; g.setLineDash([5, 5]); g.strokeStyle = OPT.dark ? '#cfd8dc' : '#78909c'; g.lineWidth = 2.5; g.beginPath(); g.arc(p[0], p[1], 14 + Math.sin(clock * 5) * 2, 0, 7); g.stroke(); g.setLineDash([]); } }); });
    if (OPT.flow && !S.hold) flows(g, sc);
    // 畫線中：金屬的地方會發亮，告訴學生哪裡可以接
    if (S.tool === 'pen' && !S.done && !S.hold) sc.parts.forEach(o => { const near = d && d.k === 'pen' ? 1 : S.hover && hyp(o.x - S.hover[0], o.y - S.hover[1]) < 130 ? 0.6 : 0; if (near) TYPES[o.t].pads.forEach(p => { g.save(); g.translate(o.x, o.y); g.rotate((o.rot & 3) * Math.PI / 2); g.globalAlpha = near * (0.5 + 0.25 * Math.sin(clock * 6)); g.strokeStyle = '#00c853'; g.lineWidth = 3; if (p.r) { rr(g, p.r[0] - 2, p.r[1] - 2, p.r[2] - p.r[0] + 4, p.r[3] - p.r[1] + 4, 4); g.stroke(); } if (p.c) { g.beginPath(); g.arc(p.c[0], p.c[1], p.c[2] + 2, 0, 7); g.stroke(); } if (p.l) line(g, p.l, '#00c853', 11); g.restore(); }); });
    if (d && d.k === 'pen' && d.moved) { line(g, d.pts, '#5d666d', 8); pen(g, d.p); }
    S.fx.forEach(f => { const u = f.t / 1.3; g.globalAlpha = (1 - u) * 0.55; g.fillStyle = f.hot ? '#ff9100' : OPT.dark ? '#b0bec5' : '#78828a'; g.beginPath(); g.arc(f.x, f.y, f.r * (1 + u), 0, 7); g.fill(); g.globalAlpha = 1; });
    if (OPT.num) sc.parts.forEach(o => { const c = boxW(o, 0), ink = OPT.dark ? '#fff' : '#bf360c'; if (o.t === 'bulb') txt(g, o.burnt ? '燒斷了' : o.out ? '轉鬆了' : `亮度 ${bright(o).toFixed(1)}`, o.x, Math.max(12, c[1] - 12), 17, ink); if (o.t === 'battery') txt(g, `剩 ${Math.round(o.q * 100)}%`, (c[0] + c[2]) / 2, c[3] + 14, 16, OPT.dark ? '#fff' : '#37474f'); });
    if (S.sc.parts.some(o => o.t === 'battery' && o.avg > SHORT_I)) { g.fillStyle = '#d50000'; rr(g, 330, 10, 340, 42, 14); g.fill(); txt(g, '⚠ 短路！電池和電線發燙', 500, 32, 21, '#fff'); }
    zoom();
  }
  function flows(g, sc) {
    const els = S.net ? S.net.els : [], on = new Set();
    els.forEach(e => {
      const o = e.o; on.add(o); if (OPT.ele && e.k === 'bat') return;
      if (Math.abs(e.i || 0) < 0.004) { if (OPT.ele && e.k === 'wire') drawFlow(g, o.pts, 0, 0, 1, true); return; }
      drawFlow(g, flowPath(sc, e), o.ph || 0, e.i);
    });
  }
  function pen(g, p) { g.save(); g.translate(p[0], p[1]); g.rotate(0.75); g.fillStyle = '#37474f'; g.fillRect(0, -3, 16, 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(16, -5); g.lineTo(38, -12); g.lineTo(38, 12); g.lineTo(16, 5); g.fill(); g.fillStyle = '#0f9d8a'; g.fillRect(38, -13, 14, 26); g.fillStyle = '#263238'; g.fillRect(52, -13, 92, 26); txt(g, '導電筆', 98, 1, 15, '#fff'); g.restore(); }

  // ── 放大鏡：選到的燈泡或電池，看裡面 ──
  function zoom() {
    const cv = $('#lcZoom'); if (!cv) return; let o = S.sel && S.sel.p && part(S.sel.p); if (!o || (o.t !== 'bulb' && o.t !== 'battery')) o = by(S.sc, 'bulb')[0] || by(S.sc, 'battery')[0];
    const ZW = 330, ZH = o && o.t === 'battery' ? 210 : 330, r = cv.clientWidth || 220, dpr = Math.min(2.5, window.devicePixelRatio || 1), k = r * dpr / ZW, pw = Math.round(ZW * k), ph = Math.round(ZH * k); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = OPT.dark ? '#1b2430' : '#fbfdff'; g.fillRect(0, 0, ZW, ZH); const ink = OPT.dark ? '#eceff1' : '#3b3229';
    if (!o) { txt(g, '放上燈泡，這裡會放大給你看', ZW / 2, ZH / 2, 17, ink); return; }
    const e = S.net && S.net.els.find(x => x.o === o), i = S.hold || !e ? 0 : e.i, lab = (t, a, b, al) => { line(g, [a, b], OPT.dark ? '#90a4ae' : '#78909c', 1.5); g.fillStyle = '#e53935'; g.beginPath(); g.arc(b[0], b[1], 3, 0, 7); g.fill(); txt(g, t, a[0] + (al === 'right' ? -4 : 4), a[1], 14.5, ink, al || 'left'); };
    g.save();
    if (o.t === 'bulb') {
      const z = 1.95, X = p => [150 + p[0] * z, 205 + p[1] * z]; g.translate(150, 205); g.scale(z, z); drawBulb(g, o);
      if (OPT.flow && Math.abs(i) > 0.004) { const a = [[-52, 50], [0, 50]].concat(IN.bulb, [[30, 4], [30, 32], [54, 32]]); drawFlow(g, a, (o.ph || 0) * 0.6, i, 0.62); }
      g.restore();
      lab('燈絲', [262, 70], X([14, -64])); lab('玻璃', [262, 112], X([30, -46])); lab('螺旋側邊', [246, 172], X([18, -6])); txt(g, '（金屬）', 250, 190, 12.5, ink, 'left'); lab('絕緣環', [66, 226], X([-11, 25]), 'right'); lab('底部接點', [80, 262], X([-5, 33]), 'right'); txt(g, '（金屬）', 76, 279, 12.5, ink, 'right');
    } else {
      const z = 1.75; g.translate(168, 100); g.scale(z, z); const rot = o.rot; o.rot = 0; drawBattery(g, o, clock); if (OPT.flow && !OPT.ele && Math.abs(i) > 0.004) drawFlow(g, IN.battery, (o.ph || 0) * 0.6, i, 0.62); o.rot = rot; g.restore();
      lab('碳棒（＋）', [236, 24], [226, 92]); lab('鋅皮（－）', [70, 24], [84, 53], 'left'); lab('黑色藥糊', [140, 184], [150, 126], 'left'); txt(g, `剩下 ${Math.round(o.q * 100)}%`, 10, 184, 14.5, ink, 'left');
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  版面
  // ════════════════════════════════════════════════════════════════════
  function say(m, cls) { const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }
  function paintInfo() {
    const el = $('#lbInfo'); if (!el) return;
    if (S.hold) { el.innerHTML = '🔌 還沒通電，先猜猜看！'; return; }
    const live = { short: S.sc.parts.some(o => o.t === 'battery' && o.avg > SHORT_I), bulbs: by(S.sc, 'bulb'), els: S.net ? S.net.els : [], net: S.net || { els: [] } }, g = diagnose(S.sc, live);
    el.innerHTML = (g.k === 'short' ? '<b style="color:#d50000">⚠️ 短路</b>：' : g.k === 'closed' ? '<b style="color:#2e7d32">✅ 通路</b>：' : '<b style="color:#757575">⭕ 斷路</b>：') + g.m;
  }
  function renderTools() {
    const el = $('#lcTools'); if (!el) return; const t = S.task, list = t ? Object.keys(t.tools) : PALETTE;
    const mode = (k, ico, n) => `<button class="lb-tool${S.tool === k ? ' on' : ''}" data-mode="${k}"><span>${ico}</span><b>${n}</b></button>`;
    el.innerHTML = (t && t.hold ? '' : `<div class="lc-grp">${t && t.nopen ? '' : mode('pen', '✏️', '導電筆')}${mode('hand', '✋', '移動')}${t && t.nopen ? '' : mode('cut', '✂️', '拿掉')}</div>`) +
      (list.length ? `<div class="lc-grp"><small class="lc-cap">點一下或拖進去：</small>${list.map(k => `<button class="lb-tool lc-add" data-add="${k}"${S.left && !(S.left[k] > 0) ? ' disabled' : ''}><span>${TYPES[k].ico}</span><b>${TYPES[k].name}</b>${S.left ? `<small>剩 ${S.left[k] || 0}</small>` : ''}</button>`).join('')}</div>` : '');
    el.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.tool = b.dataset.mode; ctx.snd('tap'); renderTools(); say({ pen: '從<b>金屬的地方</b>拖曳畫線到另一塊金屬，放開就變成電線，兩頭會自動剝皮。', hand: '拖曳物件或電線頭可以移動；點開關可以切換。', cut: '點一下要拿掉的物件或電線。' }[S.tool]); }));
    el.querySelectorAll('[data-add]').forEach(b => {
      b.addEventListener('pointerdown', ev => {
        if (b.disabled || ev.button > 0) return; ev.preventDefault(); const k = b.dataset.add;
        const up = e2 => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (e2.type === 'pointercancel' || !S) return; const cv = $('#lcCv'), r = cv.getBoundingClientRect(), x = (e2.clientX - r.left) * W / r.width, y = (e2.clientY - r.top) * H / r.height; addPart(k, x > 0 && y > 0 && x < W && y < H ? [x, y] : null); };
        window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      b.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); addPart(b.dataset.add); } });
    });
  }
  function renderSel() {
    const el = $('#lcSel'); if (!el) return; const o = S.sel && (S.sel.p ? part(S.sel.p) : wire(S.sel.w)), b = (k, t) => `<button class="btn btn-soft" data-act="${k}">${t}</button>`;
    if (!o || S.done || S.hold) { el.innerHTML = '<span class="lc-cap">點一下物件或電線，這裡會出現可以做的事。</span>'; return; }
    el.innerHTML = `<b>${S.sel.p ? TYPES[o.t].name : '電線'}</b>` + (S.sel.p && !o.fixed ? b('rot', '↻ 轉方向') : '') + (o.t === 'bulb' && !o.burnt ? b('out', o.out ? '🔩 轉緊' : '🔩 轉鬆') : '') + (o.t === 'bulb' && o.burnt ? b('new', '💡 換新燈泡') : '') + (o.t === 'battery' && o.q < 0.95 ? b('new', '🔋 換新電池') : '') + (o.fixed || (S.task && S.task.nopen) ? '<span class="lc-cap">📌 題目給的</span>' : b('del', '🗑️ 拿掉'));
    el.querySelectorAll('[data-act]').forEach(x => x.addEventListener('click', () => act(x.dataset.act)));
  }
  function sideHtml() {
    return `<div class="lb-side"><h4>🔍 放大鏡</h4><canvas id="lcZoom" class="lc-zoom"></canvas>
      <div class="lb-info" id="lbInfo"></div>
      <h4>🔎 看什麼</h4>
      ${ctx.chk('flow', '看得到流動', OPT.flow)}
      <div class="lb-seg lc-dir"><button data-dir="0" class="${OPT.ele ? '' : 'on'}">電流 ＋→－</button><button data-dir="1" class="${OPT.ele ? 'on' : ''}">電子 －→＋</button></div>
      ${ctx.chk('inside', '看電池、燈泡裡面', OPT.inside)}${ctx.chk('num', '亮度和電量數字', OPT.num)}${ctx.chk('dark', '關燈（看得出亮暗）', OPT.dark)}${ctx.chk('sym', '電路圖符號', OPT.sym)}
      <div class="lb-info" style="font-weight:600;font-size:.82rem;color:#5a4a3c" id="lcNote"></div></div>`;
  }
  function note() { const el = $('#lcNote'); if (el) el.innerHTML = OPT.ele ? '電線裡本來就有很多<b>電子</b>（藍色）。接成通路時，它們從電池<b>－極</b>往<b>＋極</b>移動，方向和課本說的電流相反。<br>為了看清楚，時間加快了：真的電池可以用好幾個小時，真的電子也走得很慢。' : '黃色箭頭是課本說的<b>電流方向</b>：從電池<b>＋極</b>出發，繞一圈回到<b>－極</b>，再從電池裡面回到＋極。跑得越快表示電流越大。<br>為了看清楚，電池用完、電線燒斷的時間都加快了。'; }
  function renderPlay() {
    const s = S, t = s.task, k = t ? TASKS.indexOf(t) : -1;
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(t ? `💡 任務 ${k + 1}：${ctx.esc(t.short)}` : '💡 小小電路實驗室・自由實驗', { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : `<div class="lb-row" style="margin:0 0 8px"><label class="lc-cap">📚 示範電路：<select id="lcDemo"><option value="">（自己接）</option>${DEMO.map(d => `<option value="${d[0]}"${s.demo === d[0] ? ' selected' : ''}>${ctx.esc(d[1])}</option>`).join('')}</select></label></div>`}
      <div class="lc-tools" id="lcTools"></div>
      <div class="lb-wrap lc-wrap"><div><div class="lb-stage"><canvas id="lcCv" class="lc-cv" aria-label="電路桌"></canvas></div>
        <div class="lb-msg" id="lbMsg"></div><div class="lb-row lc-sel" id="lcSel"></div>
        <div class="lb-row" id="lbActs">${t && !t.quiz ? '<button class="btn btn-orange" id="lcCheck">✅ 檢查</button>' : ''}${t && t.hold ? '' : '<button class="btn btn-soft" id="lcUndo">↩ 上一步</button>'}${t && t.nopen ? '' : '<button class="btn btn-soft" id="lcClear">🧹 清空</button>'}</div>
        <div id="lbQuiz"></div></div>${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(t, s.demo); renderPlay(); } });
    bindBoard($('#lcCv')); renderTools(); renderSel(); note();
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); }));
    ctx.pane.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => { OPT.ele = b.dataset.dir === '1'; saveOpt(); ctx.snd('tap'); ctx.pane.querySelectorAll('[data-dir]').forEach(x => x.classList.toggle('on', x === b)); note(); }));
    const on = (q, f) => { const el = $(q); if (el) el.addEventListener('click', f); };
    on('#lcCheck', check); on('#lcUndo', undo);
    on('#lcClear', () => { if (S.done) return; snap(); const keep = S.sc.parts.filter(o => o.fixed); if (S.left) S.sc.parts.forEach(o => { if (!o.fixed) S.left[o.t]++; }); S.sc.parts = keep; S.sc.wires = S.sc.wires.filter(w => w.fixed); S.sc.wires.forEach(w => ['a', 'b'].forEach(e => { if (w[e] && w[e].p && !part(w[e].p)) w[e] = null; })); S.sel = null; dirty(); ctx.snd('remove'); renderTools(); renderSel(); });
    const dm = $('#lcDemo'); if (dm) dm.addEventListener('change', () => { S = newScene(null, dm.value); ctx.snd('tap'); renderPlay(); });
    if (t && t.quiz) quizHtml();
    say(t ? (t.hold ? '看清楚電線的銅線頭碰到哪一塊金屬。' : t.nopen ? '把物品拖到測試座上試試看！' : '從金屬的地方拖曳畫線，放開就變成電線。') : s.demo ? '示範電路接好了，可以自己改改看！' : '先點上面的電池和燈泡放上來，再用「✏️ 導電筆」從金屬的地方拖曳畫電線。');
    infoT = -1; startLoop();
  }
  function quizHtml() {
    const q = $('#lbQuiz'), n = S.task.answerKeys.length;
    q.innerHTML = `<div class="lb-task">✍️ ${n === 1 ? '哪一個會亮？選一個：' : '哪兩個物品可以讓燈泡亮？勾選兩個：'}</div><div class="lb-row">${S.task.opts.map(o => `<label class="lb-chk" style="border:2px solid #b9e3dc;border-radius:12px;padding:4px 14px"><input type="${n === 1 ? 'radio' : 'checkbox'}" name="lcq" data-ans="${o[0]}"><span>${o[1]}</span></label>`).join('')}<button class="btn btn-orange" id="lcAns">✅ 送出答案</button></div>`;
    $('#lcAns').addEventListener('click', () => {
      if (S.done) return; const pick = [...q.querySelectorAll('[data-ans]')].filter(x => x.checked).map(x => x.dataset.ans).sort();
      if (pick.length !== n) { say(n === 1 ? '先選一個答案！' : '要勾選剛好兩個喔！', 'warn'); return; }
      S.tries++; if (pick.join() === S.task.answerKeys.slice().sort().join()) finish(); else { ctx.snd('bad'); say('❌ 不太對。' + S.task.why, 'bad'); }
    });
  }
  function check() { if (S.done) return; const why = S.task.check(S.sc, settle(S.sc)); S.tries++; if (!why) finish(); else { ctx.snd('bad'); say('❌ ' + why, 'bad'); } }
  function finish() {
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k]; s.done = true; s.hold = false; s.sel = null;
    const stars = ctx.triesStars(s.tries); setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, s.tries); ctx.snd('win');
    const acts = $('#lbActs'); if (acts) acts.hidden = true; $('#lcSel').innerHTML = '';
    const box = $('#lbQuiz'), next = TASKS[k + 1];
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn, next: next ? next.short : '' }); say(t.hold ? '🔌 通電了！看看四個燈泡有什麼不同。' : '', t.hold ? 'good' : '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k)); $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    if (!t.hold) try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }
  function injectCss() {
    if (document.getElementById('lcCss')) return; const st = document.createElement('style'); st.id = 'lcCss';
    st.textContent = `
.lc-tools{display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:center;margin:0 0 8px}.lc-grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}
.lc-cap{font-size:.9rem;font-weight:800;color:#6d5c50}.lc-cap select{min-height:44px;border:2px solid #b9e3dc;border-radius:12px;padding:4px 8px;font:inherit;background:#fff;max-width:100%}
.lb-tool{display:flex;flex-direction:column;align-items:center;min-width:62px;min-height:56px;padding:4px 8px;border:2px solid #f0d58a;border-radius:14px;background:#fffdf3;cursor:pointer;font-family:inherit;color:#5a4a3c}
.lb-tool span{font-size:1.5rem;line-height:1.2}.lb-tool b{font-size:.85rem}.lb-tool small{font-size:.72rem;color:#8a7a6a}.lb-tool:disabled{opacity:.4;cursor:default}
.lb-tool.on{background:#f2b705;border-color:#d39e00;color:#3b2c00;box-shadow:0 4px 10px rgba(0,0,0,.15)}.lc-add{touch-action:none;border-color:#b9e3dc;background:#f4fbfa}
.lc-cv,.lc-zoom{display:block;width:100%;height:auto}.lc-cv{aspect-ratio:1000/620;touch-action:none;cursor:crosshair}.lc-zoom{border:2px solid #d5ece8;border-radius:14px}
.lc-wrap{grid-template-columns:minmax(0,1fr) 270px}.lc-dir{display:flex;margin:2px 0 6px}.lc-dir button{flex:1;padding:6px 4px;font-size:.86rem;white-space:nowrap}.lc-sel{min-height:48px;align-items:center}
@media (max-width:820px){.lc-wrap{grid-template-columns:1fr}.lc-zoom{max-width:330px;margin:0 auto}}
.lb-fs .lc-cv{max-height:calc(100vh - 250px);width:auto;max-width:100%;margin:0 auto}
`;
    document.head.appendChild(st);
  }
  function startLoop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function startTask(k) { S = newScene(TASKS[k]); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(demo) { S = newScene(null, demo || ''); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) { injectCss(); renderPlay(); } }
  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;">用<b>導電筆</b>自己畫電線，把電池和燈泡接起來。燈泡有<b>兩塊不同的金屬</b>（底部接點、螺旋側邊），電流要從一塊進去、走過<b>燈絲</b>、再從另一塊出來，才會亮！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free:"><span class="pz-lv-name">💡 自由接電路</span><span class="pz-lv-sub">電池、燈泡、開關、馬達、導體測試；有 ${DEMO.length} 個示範電路可以直接叫出來</span></button>
        <button class="pz-level" data-go="free:b4"><span class="pz-lv-name">💥 燈絲為什麼會燒斷</span><span class="pz-lv-sub">4 顆電池串聯，看燈絲瞬間超亮</span></button>
        <button class="pz-level" data-go="free:w1"><span class="pz-lv-name">⚠️ 接錯會怎樣</span><span class="pz-lv-sub">兩條電線都接到燈泡的同一塊金屬</span></button></div>
      <h4>🏆 任務挑戰（一次成功 3 ⭐）</h4>
      <div class="pz-levels">${TASKS.map((t, k) => { const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv); return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`; }).join('')}</div>`;
  }
  const api = {
    attach(c) { ctx = c; },
    home(el) { view = null; S = null; stopLoop(); el.innerHTML = homeHtml(); el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); const [a, v] = b.dataset.go.split(':'); if (a === 'free') startFree(v); else startTask(+v); })); },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) S.drag = null; },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      settle, stepSim, buildNet, diagnose, bright, mkPart, link, toW, DEMO, TYPES, OPT, W, H, state: () => S, startTask, startFree, check, addPart, act, tick, finishWire,
      checkAll() {   // 自動測試：課本上的現象都要算得出來，每個任務照答案接都過關
        const errs = [], ck = (c, m) => { if (!c) errs.push(m); };
        const mk = k => { const sc = { parts: [], wires: [] }; DEMO.find(d => d[0] === k)[2](sc); return sc; }, st = k => settle(mk(k)), B = k => st(k).bulbs.map(bright);
        const run = (k, T) => { const sc = mk(k); let t = 0; while (t < T) { const r = stepSim(sc, 1 / 30, true); t += 1 / 30; if (r.ev.length) return [r.ev[0].k, t]; } return ['', T]; };
        const b1 = B('one')[0];
        ck(Math.abs(b1 - 1) < 0.03, '一顆電池一顆燈泡＝1'); ck(B('bs')[0] > 2.4, '電池串聯更亮'); ck(Math.abs(B('bp')[0] - b1) < 0.15, '電池並聯亮度差不多');
        { const s = B('ls'); ck(s.length === 2 && s.every(x => x < 0.45 && x > LIT), '燈泡串聯變暗'); const p = B('lp'); ck(p.length === 2 && p.every(x => x > 0.8), '燈泡並聯亮度差不多'); }
        ck(['sh', 'w1', 'w2'].every(k => st(k).short), '短路偵測'); ck(st('w1').bulbs.every(o => bright(o) < 0.01) && st('w2').bulbs.every(o => bright(o) < 0.01), '兩條線接到同一塊金屬不會亮'); ck(/同一塊金屬/.test(diagnose(mk('w1')).m), '說得出接到同一塊金屬');
        ck(!st('w0').short && B('w0')[0] > 0.9, '燈泡坐在電池上用一條線就會亮');
        { const a = run('b4', 8), b = run('b3', 40), c = run('bs', 60), d = run('sh', 10); ck(a[0] === 'burn' && a[1] < 4, '4 顆電池燈絲馬上燒斷'); ck(b[0] === 'burn' && b[1] > 8, '3 顆電池過一會兒燒斷'); ck(!c[0], '2 顆電池不會燒斷'); ck(d[0] === 'wire' && d[1] < 6, '短路燒斷電線'); }
        { const sc = mk('bs'); sc.parts[0].rot ^= 2; sc.wires.length = 0; const [x, y, l] = sc.parts; x.x -= 60; y.x += 60; link(sc, [x, 'P'], [y, 'P']); link(sc, [x, 'M'], [l, 'T']); link(sc, [l, 'S'], [y, 'M']); ck(settle(sc).bulbs.every(o => bright(o) < 0.02), '電池反接抵消'); ck(/相反/.test(diagnose(sc).m), '說得出電池方向相反'); }
        TASKS.forEach(t => {
          const sc = { parts: [], wires: [] }; t.pre(sc);
          if (t.id === 'lcC6') { const lit = settle(sc).bulbs.map(o => bright(o) > LIT); ck(lit.join() === 'false,false,true,false', '燈泡偵探只有丙會亮：' + lit); return; }
          if (t.id === 'lcC4') { ck(settle(sc).bulbs.every(o => bright(o) < LIT), 'lcC4 一開始就亮'); const g = by(sc, 'gap')[0]; t.opts.forEach(([k]) => { const o = by(sc, k)[0], x = o.x, y = o.y; o.x = g.x; o.y = g.y - 8; ck((bright(settle(sc).bulbs[0]) > LIT) === (t.answerKeys.indexOf(k) >= 0), 'lcC4 ' + k); o.x = x; o.y = y; }); return; }
          ck(!!t.check(sc, settle(sc)), t.id + ' 一開始就過關'); t.sol(sc); const w = t.check(sc, settle(sc)); ck(!w, t.id + '：' + w);
          const cnt = {}; sc.parts.forEach(o => { if (!o.fixed) cnt[o.t] = (cnt[o.t] || 0) + 1; }); Object.keys(cnt).forEach(k => ck((t.tools[k] || 0) >= cnt[k], t.id + ' ' + k + ' 不夠'));
        });
        { const t = TASKS.find(x => x.id === 'lcC3'), sc = mk('ls'); ck(/串聯/.test(t.check(sc, settle(sc))), '任務「拔掉也會亮」串聯不能過關'); }
        DEMO.forEach(d => { const sc = mk(d[0]); sc.parts.forEach(o => { const b = boxW(o, 0); ck(b[0] > 0 && b[1] > 0 && b[2] < W && b[3] < H, d[0] + ' 物件超出畫面'); }); sc.wires.forEach(w => ck(w.pts.every(p => p[0] > 4 && p[1] > 4 && p[0] < W - 4 && p[1] < H - 4), d[0] + ' 電線超出畫面')); });
        api._t.errs = errs; return !errs.length;
      }
    }
  };
  window.PuppyLabCircuit = api;
})();
