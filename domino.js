// 《汪汪小精靈 學習小伙伴》🧱 創意骨牌（v3.72.0 起，益智挑戰；老師 12-18：讓學生設計自己的創意骨牌，看推倒的過程，倒完酷炫地站回來）
// 參考真實的創意骨牌（Hevesh5 等骨牌藝術家的影片、Domino Rally 玩具）常見的技巧：直線、轉彎、分岔、螺旋、越來越大、鈴鐺、滾球、彩炮…
//   ・✏️ 畫一排：手指（滑鼠）在桌上畫，骨牌就沿著線一顆一顆排好，方向自動跟著線轉
//   ・☝️ 單顆、🔔 鈴鐺、⚽ 滾球、🌀 傳送門（A 進 B 出）、🎉 彩炮、🐶 小狗：點一下放；按住往某個方向拖一下＝決定方向
//   ・↻ 轉向、🧽 擦掉、👉 起點（按 ▶ 時先推哪一顆）、🖐 移動畫面；三種大小、9 種顏色＋🌈 彩虹
//   ・▶ 推倒！：鏡頭跟著骨牌跑（🎥 可換俯視／斜看），🐢 慢動作；倒完自動「✨ 站回來」（倒帶、跳起來轉一圈、閃亮亮）
//   ・作品存在這台裝置（localStorage，最多 12 個），不會上傳、不佔老師的試算表；🔗 作品碼可以複製給同學貼上
//   ・9 個小任務（連倒 20 顆、3 種機關、100 顆大連鎖；v3.109.0 加 6 個）：第一次完成給星星，之後只有經驗值；直接玩範例不算
// 3D 用 three.js（three.min.js，MIT），打開才載入；骨牌倒下用自己寫的簡單物理（繞著底邊轉、靠在下一顆身上），結果每次都一樣，可以自動測試。
(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════════════
  //  常數
  // ════════════════════════════════════════════════════════════════════
  const TW = 32, TD = 22;                      // 桌面大小（x：-16～16，z：-11～11）
  const SZ = [{ n: '小', h: 0.7 }, { n: '中', h: 1 }, { n: '大', h: 1.6 }];
  const COLS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#9775fa', '#f783ac', '#ffffff'];
  const COL_NAME = ['紅', '橘', '黃', '綠', '青', '藍', '紫', '粉紅', '白'];
  const MAX_D = 400, MAX_G = 40, MAX_SLOTS = 12, MAX_PAIRS = 3;
  const G = 26, PUSH_OM = 2.4, DT = 1 / 240;
  const GAD = {   // 機關：r＝碰撞半徑、h＝高度、block＝骨牌會不會靠在它身上
    bell: { ico: '🔔', name: '鈴鐺', r: 0.34, h: 0.75, block: false },
    ball: { ico: '⚽', name: '滾球', r: 0.28, h: 0.56, block: false },
    pa: { ico: '🌀', name: '傳送門', r: 0.55, h: 1.2, block: true },
    pb: { ico: '🌀', name: '傳送門出口', r: 0.55, h: 1.2, block: true },
    fire: { ico: '🎉', name: '彩炮', r: 0.4, h: 1.0, block: true },
    dog: { ico: '🐶', name: '小狗', r: 0.45, h: 1.0, block: true }
  };
  const TYPES = ['d', 'bell', 'ball', 'pa', 'pb', 'fire', 'dog'];
  const PAIR_COLS = ['#be4bdb', '#15aabf', '#fd7e14'];
  const BELL_NOTES = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
  const LS_KEY = 'puppy_domino_v1';
  const LEVELS = [
    { id: 'dm1', name: '創意骨牌：連倒 20 顆', short: '連倒 20 顆', desc: '一次推倒 20 顆以上', stars: 1, xp: 4, per: 1, need: r => r.fallen >= 20 },
    { id: 'dm2', name: '創意骨牌：機關高手', short: '機關高手', desc: '一次用上 3 種機關', stars: 2, xp: 8, per: 1, need: r => r.kinds >= 3 && r.fallen >= 10 },
    { id: 'dm3', name: '創意骨牌：百骨牌大連鎖', short: '百骨牌大連鎖', desc: '一次推倒 100 顆以上', stars: 3, xp: 12, per: 1, need: r => r.fallen >= 100 },
    // v3.109.0（老師 12-27：再加關卡）：bells＝敲響幾個鈴鐺、bySize＝［小, 中, 大］各倒幾顆、portals＝用到幾組傳送門
    { id: 'dm4', name: '創意骨牌：大中小接力', short: '大中小接力', desc: '小、中、大三種骨牌各倒 8 顆以上', stars: 2, xp: 8, per: 1, need: r => r.bySize.every(n => n >= 8) },
    { id: 'dm5', name: '創意骨牌：鈴鐺音樂會', short: '鈴鐺音樂會', desc: '一次敲響 6 個鈴鐺', stars: 2, xp: 8, per: 1, need: r => r.bells >= 6 && r.fallen >= 10 },
    { id: 'dm6', name: '創意骨牌：一顆都不剩', short: '一顆都不剩', desc: '桌上排 60 顆以上，全部倒光', stars: 3, xp: 10, per: 1, need: r => r.total >= 60 && r.fallen === r.total },
    { id: 'dm7', name: '創意骨牌：雙重傳送門', short: '雙重傳送門', desc: '一次穿過 2 組傳送門，倒 30 顆以上', stars: 3, xp: 12, per: 1, need: r => r.portals >= 2 && r.fallen >= 30 },
    { id: 'dm8', name: '創意骨牌：機關全明星', short: '機關全明星', desc: '5 種機關全部用上，倒 50 顆以上', stars: 4, xp: 15, per: 1, need: r => r.kinds >= 5 && r.fallen >= 50 },
    { id: 'dm9', name: '創意骨牌：兩百顆大工程', short: '兩百顆大工程', desc: '一次推倒 200 顆以上', stars: 4, xp: 15, per: 1, need: r => r.fallen >= 200 }
  ];

  const sizeOf = it => SZ[it.s] || SZ[1];
  const dimsOf = it => { const h = sizeOf(it).h; return { H: h, T: 0.17 * h, W: 0.5 * h }; };
  const spacingOf = s => (SZ[s] || SZ[1]).h * 0.55;
  const clampX = x => Math.max(-TW / 2 + 0.4, Math.min(TW / 2 - 0.4, x));
  const clampZ = z => Math.max(-TD / 2 + 0.4, Math.min(TD / 2 - 0.4, z));
  const r2 = n => Math.round(n * 100) / 100;

  // ════════════════════════════════════════════════════════════════════
  //  模擬（不用畫面也能跑，自動測試用同一套）
  // ════════════════════════════════════════════════════════════════════
  function makeRt(items) {
    const S = items.map(it => {
      const f = [Math.cos(it.a), Math.sin(it.a)];
      const o = { st: 0, phi: 0, om: 0, d: 1, lean: -1, tt: -1, f, w: [-f[1], f[0]] };
      if (it.t === 'd') Object.assign(o, dimsOf(it));
      return o;
    });
    const rt = { items, S, balls: [], t: 0, order: [], kinds: {}, fallen: 0, quiet: 0, started: false, done: false, ev: [], bellN: 0 };
    items.forEach((it, i) => { if (it.t === 'ball') rt.balls.push({ x: it.x, z: it.z, vx: 0, vz: 0, moving: false, item: i, cool: 0, x0: it.x, z0: it.z, roll: 0 }); });
    return rt;
  }
  function pairOf(items, i) {
    const it = items[i];
    return items.findIndex((x, k) => k !== i && x.p === it.p && x.t === (it.t === 'pa' ? 'pb' : 'pa'));
  }
  function emit(rt, k, i, extra) { rt.ev.push(Object.assign({ k, i, t: rt.t }, extra || {})); }
  // 推（觸發）第 j 個東西；dv＝推的方向（單位向量）；om＝骨牌的初速
  function trigger(rt, j, dv, om) {
    const it = rt.items[j], s = rt.S[j];
    if (!it) return;
    if (it.t === 'd') {
      if (s.st !== 0) return;
      s.st = 1; s.d = (dv[0] * s.f[0] + dv[1] * s.f[1]) >= 0 ? 1 : -1; s.om = Math.max(1.6, om || 1.6); s.tt = rt.t;
      rt.order.push(j); rt.fallen++; rt.started = true;
      emit(rt, 'tick', j);
    } else if (it.t === 'ball') {
      const b = rt.balls.find(x => x.item === j);
      if (!b) return;
      b.vx = dv[0] * 4.2; b.vz = dv[1] * 4.2; b.moving = true; rt.started = true;
      if (s.st === 0) { s.st = 2; s.tt = rt.t; rt.kinds.ball = 1; rt.order.push(j); emit(rt, 'ball', j); }
    } else {
      if (s.st !== 0) return;
      s.st = 2; s.tt = rt.t; rt.started = true; rt.order.push(j);
      const k = it.t === 'pb' ? 'pa' : it.t;
      rt.kinds[k] = 1;
      if (it.t === 'bell') { s.note = BELL_NOTES[rt.bellN++ % BELL_NOTES.length]; emit(rt, 'bell', j, { note: s.note }); }
      else if (it.t === 'pa') {
        const q = pairOf(rt.items, j);
        if (q >= 0) { const B = rt.items[q], fb = rt.S[q].f; spawnBall(rt, B.x + fb[0] * 0.75, B.z + fb[1] * 0.75, fb[0] * 4.2, fb[1] * 4.2, q); emit(rt, 'portal', j, { to: q }); }
        else emit(rt, 'portal', j, { to: -1 });
      } else emit(rt, it.t, j);
    }
  }
  function spawnBall(rt, x, z, vx, vz, from) {
    const b = { x, z, vx, vz, moving: true, item: -1, cool: 0.4, x0: x, z0: z, roll: 0, extra: true, from };
    rt.balls.push(b); rt.started = true;
    emit(rt, 'spawn', -1, { b });
    return b;
  }
  // 骨牌 i 最多能倒到幾度（靠在第 j 個東西身上）
  function leanLimit(rt, i) {
    const s = rt.S[i], j = s.lean, it = rt.items[i], o = rt.items[j], q = rt.S[j];
    const dv = [s.f[0] * s.d, s.f[1] * s.d];
    const dist = (o.x - it.x) * dv[0] + (o.z - it.z) * dv[1];
    let b, tj = 0;
    if (o.t === 'd') {
      b = dist - s.T / 2 - q.T / 2;
      const dj = [q.f[0] * q.d, q.f[1] * q.d], al = dv[0] * dj[0] + dv[1] * dj[1];
      if (q.st > 0 && al > 0) tj = Math.tan(Math.min(q.phi, 1.45));
      if (q.st > 0 && al <= 0) tj = 0;
    } else b = dist - s.T / 2 - GAD[o.t].r;
    b = Math.max(0.005, b);
    const H = s.H, F = p => H * Math.sin(p) - b - H * Math.cos(p) * tj;
    if (F(Math.PI / 2) <= 0) return Math.PI / 2;
    let lo = 0, hi = Math.PI / 2;
    for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (F(m) < 0) lo = m; else hi = m; }
    return lo;
  }
  // 倒下中的骨牌身上的取樣點（碰到別的東西用）
  function samples(rt, i) {
    const it = rt.items[i], s = rt.S[i], dv = [s.f[0] * s.d, s.f[1] * s.d], sp = Math.sin(s.phi), cp = Math.cos(s.phi), P = [];
    [[1, 0], [1, -0.45], [1, 0.45], [0.65, 0], [0.35, 0]].forEach(([k, l]) => {
      P.push([it.x + dv[0] * (k * s.H * sp) + s.w[0] * l * s.W, it.z + dv[1] * (k * s.H * sp) + s.w[1] * l * s.W, k * s.H * cp]);
    });
    return P;
  }
  function hitTest(rt, j, x, z, y, pad) {
    const it = rt.items[j], s = rt.S[j];
    if (it.t === 'd') {
      const vx = x - it.x, vz = z - it.z, lx = vx * s.f[0] + vz * s.f[1], lz = vx * s.w[0] + vz * s.w[1];
      return Math.abs(lx) <= s.T / 2 + pad && Math.abs(lz) <= s.W / 2 + pad && y <= s.H;
    }
    if (it.t === 'ball') return false;   // 球在 rt.balls 另外算
    const g = GAD[it.t];
    return Math.hypot(x - it.x, z - it.z) <= g.r + pad && y <= g.h;
  }
  function step(rt, dt) {
    rt.t += dt;
    const items = rt.items, S = rt.S;
    let active = false;
    for (let i = 0; i < items.length; i++) {
      const s = S[i];
      if (items[i].t !== 'd' || s.st !== 1) continue;
      active = true;
      // 靠著的那一顆往旁邊倒走了 → 放開，自己倒到地上
      if (s.lean >= 0) {
        const q = S[s.lean];
        if (items[s.lean].t === 'd' && q.st === 2 && (q.f[0] * q.d * s.f[0] * s.d + q.f[1] * q.d * s.f[1] * s.d) < 0.5) s.lean = -1;
      }
      const lim = s.lean >= 0 ? leanLimit(rt, i) : Math.PI / 2;
      s.om += (3 * G / (2 * s.H)) * Math.sin(Math.max(s.phi, 0.03)) * dt;
      s.phi += s.om * dt;
      if (s.phi >= lim) { s.phi = lim; s.om = 0; }
      // 碰到東西
      const dv = [s.f[0] * s.d, s.f[1] * s.d], it = items[i], reach = s.H + 1.3;
      const P = samples(rt, i);
      for (let j = 0; j < items.length; j++) {
        if (j === i) continue;
        const o = items[j];
        if (Math.abs(o.x - it.x) > reach || Math.abs(o.z - it.z) > reach) continue;
        if (o.t === 'ball' || S[j].st !== 0) continue;
        if (P.some(p => hitTest(rt, j, p[0], p[1], p[2], 0.02))) {
          trigger(rt, j, dv, s.om * 0.6 + 1.2);
          if (s.lean < 0 && (o.t === 'd' || GAD[o.t].block)) s.lean = j;
        }
      }
      rt.balls.forEach(b => {
        if (b.moving) return;
        if (P.some(p => Math.hypot(p[0] - b.x, p[1] - b.z) < 0.33 && p[2] < 0.62)) {
          if (b.item >= 0) trigger(rt, b.item, dv); else { b.vx = dv[0] * 4.2; b.vz = dv[1] * 4.2; b.moving = true; }
        }
      });
      const free = s.lean < 0 || items[s.lean].t !== 'd' || S[s.lean].st === 2;
      if (free && s.phi >= (s.lean >= 0 ? leanLimit(rt, i) : Math.PI / 2) - 1e-3) { s.st = 2; emit(rt, 'rest', i); }
    }
    // 滾球
    rt.balls.forEach(b => {
      if (!b.moving) return;
      active = true;
      b.cool = Math.max(0, b.cool - dt);
      const sp = Math.hypot(b.vx, b.vz), ns = Math.max(0, sp - 0.6 * dt);
      if (ns < 0.2) { b.moving = false; b.vx = b.vz = 0; return; }
      b.vx *= ns / sp; b.vz *= ns / sp;
      b.x += b.vx * dt; b.z += b.vz * dt; b.roll += ns * dt / 0.28;
      if (b.x < -TW / 2 + 0.3 || b.x > TW / 2 - 0.3) { b.vx = -b.vx * 0.5; b.x = Math.max(-TW / 2 + 0.3, Math.min(TW / 2 - 0.3, b.x)); }
      if (b.z < -TD / 2 + 0.3 || b.z > TD / 2 - 0.3) { b.vz = -b.vz * 0.5; b.z = Math.max(-TD / 2 + 0.3, Math.min(TD / 2 - 0.3, b.z)); }
      const dv = [b.vx / ns, b.vz / ns];
      for (let j = 0; j < items.length; j++) {
        const o = items[j], s = S[j];
        if (o.t === 'ball' || j === b.item) continue;
        if (Math.abs(o.x - b.x) > 2 || Math.abs(o.z - b.z) > 2) continue;
        if (o.t === 'pa' || o.t === 'pb') {
          if (b.cool > 0 || Math.hypot(o.x - b.x, o.z - b.z) > 0.5) continue;
          if (o.t === 'pa') {
            const q = pairOf(items, j);
            if (s.st === 0) { s.st = 2; s.tt = rt.t; rt.order.push(j); rt.kinds.pa = 1; }
            if (q >= 0) { const B = items[q], fb = S[q].f; b.x = B.x + fb[0] * 0.7; b.z = B.z + fb[1] * 0.7; b.vx = fb[0] * ns; b.vz = fb[1] * ns; b.cool = 0.5; emit(rt, 'portal', j, { to: q }); }
          }
          continue;
        }
        if (s.st !== 0) continue;
        if (hitTest(rt, j, b.x, b.z, 0.28, 0.28)) {
          trigger(rt, j, dv, 3);
          b.vx = -b.vx * 0.3; b.vz = -b.vz * 0.3;
          emit(rt, 'bump', j);
          break;
        }
      }
    });
    if (rt.started) {
      if (active) rt.quiet = 0; else rt.quiet += dt;
      if (rt.quiet > 0.6 || rt.t > 120) rt.done = true;
    }
  }
  function startIndex(items) {
    let k = items.findIndex(it => it.k);
    if (k < 0) k = items.findIndex(it => it.t === 'd');
    if (k < 0) k = items.findIndex(it => it.t === 'ball');
    return k;
  }
  function push(rt, i) {
    const it = rt.items[i];
    if (!it) return false;
    const f = [Math.cos(it.a), Math.sin(it.a)];
    trigger(rt, i, f, PUSH_OM);
    return true;
  }
  function summary(rt) {
    const hit = (it, i) => rt.S[i].st > 0, bySize = [0, 0, 0];
    rt.items.forEach((it, i) => { if (it.t === 'd' && hit(it, i)) bySize[it.s]++; });
    const bells = rt.items.filter((it, i) => it.t === 'bell' && hit(it, i)).length;
    const portals = rt.items.filter((it, i) => it.t === 'pa' && hit(it, i) && pairOf(rt.items, i) >= 0).length;
    return { bells, bySize, portals, fallen: rt.fallen, total: rt.items.filter(it => it.t === 'd').length, kinds: Object.keys(rt.kinds).length, kindList: Object.keys(rt.kinds), sec: Math.round(rt.t * 10) / 10 };
  }
  // 整段模擬（自動測試用）
  function simulate(items, startAt) {
    const rt = makeRt(items);
    const k = startAt === undefined ? startIndex(items) : startAt;
    if (k < 0) return summary(rt);
    push(rt, k);
    let n = 0;
    while (!rt.done && n++ < 240 * 130) step(rt, DT);
    return Object.assign(summary(rt), { rt });
  }

  // ════════════════════════════════════════════════════════════════════
  //  排骨牌的小工具（範例、自動測試）
  // ════════════════════════════════════════════════════════════════════
  function D(x, z, a, s, c) { return { t: 'd', x: r2(x), z: r2(z), a, s: s === undefined ? 1 : s, c: c === undefined ? 0 : c }; }
  function line(out, x0, z0, x1, z1, s, c, skipFirst) {
    const L = Math.hypot(x1 - x0, z1 - z0), sp = spacingOf(s), a = Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(L / sp));
    for (let k = skipFirst ? 1 : 0; k <= n; k++) out.push(D(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, a, s, typeof c === 'function' ? c(out.length) : c));
    return out;
  }
  function arc(out, cx, cz, r, a0, a1, s, c, skipFirst) {
    const sp = spacingOf(s), n = Math.max(1, Math.round(Math.abs(a1 - a0) * r / sp)), dir = a1 > a0 ? 1 : -1;
    for (let k = skipFirst ? 1 : 0; k <= n; k++) {
      const t = a0 + (a1 - a0) * k / n;
      out.push(D(cx + r * Math.cos(t), cz + r * Math.sin(t), t + dir * Math.PI / 2, s, typeof c === 'function' ? c(out.length) : c));
    }
    return out;
  }
  const G_ = (t, x, z, a, p) => { const o = { t, x: r2(x), z: r2(z), a: a || 0 }; if (p !== undefined) o.p = p; return o; };
  const rainbow = k => k % 7;
  const EXAMPLES = [
    { id: 'turn', name: '↪️ 轉彎與分岔', build() {
      const o = [];
      line(o, -13, 0, -5, 0, 1, 5);
      o[0].k = 1;
      // 分岔：一顆推兩顆，往上下兩邊走
      o.push(D(-4.45, -0.3, -0.35, 1, 5), D(-4.45, 0.3, 0.35, 1, 5));
      arc(o, -4.45, -4.3, 4, Math.PI / 2 - 0.0, 0.0, 1, 2, true);
      line(o, -0.45, -4.3, -0.45, -8, 1, 2, true);
      arc(o, -4.45, 4.3, 4, -Math.PI / 2, 0, 1, 7, true);
      line(o, -0.45, 4.3, -0.45, 8, 1, 7, true);
      o.push(G_('bell', -0.45, -8.75), G_('bell', -0.45, 8.75));
      return o;
    } },
    { id: 'spiral', name: '🌀 螺旋', build() {
      const o = [];
      let t = 0, r = 8;
      const sp = spacingOf(1), k = 1.35 / (2 * Math.PI);   // 每一圈間隔 1.35（比骨牌高，圈和圈不會互相推到）
      while (r > 1.7) {
        o.push(D(r * Math.cos(t), r * Math.sin(t), t - Math.PI / 2, 1, rainbow(o.length >> 3)));
        const dt = sp / r; t -= dt; r -= k * dt;
      }
      o[0].k = 1;
      const e = o[o.length - 1];
      o.push(G_('fire', e.x + Math.cos(e.a) * 0.8, e.z + Math.sin(e.a) * 0.8, 0));
      return o;
    } },
    { id: 'grow', name: '📈 越來越大', build() {
      const o = [];
      line(o, -13, 3, -6, 3, 0, 3);
      o[0].k = 1;
      line(o, -5.6, 3, 1, 3, 1, 5);
      line(o, 1.9, 3, 10, 3, 2, 6);
      o.push(G_('dog', 11.5, 3, Math.PI));
      return o;
    } },
    { id: 'gadget', name: '🎪 機關大集合', build() {
      const o = [];
      line(o, -14, -7, -8, -7, 1, 0);
      o[0].k = 1;
      o.push(G_('ball', -7.4, -7, 0));
      line(o, -2, -7, 4, -7, 1, 1);
      // 中間經過兩個鈴鐺
      o.push(G_('bell', 4.45, -7));
      line(o, 4.9, -7, 7, -7, 1, 1);
      arc(o, 7, -4, 3, -Math.PI / 2, 0, 1, 2, true);
      line(o, 10, -4, 10, -1.5, 1, 2, true);
      o.push(G_('pa', 10, -0.75, Math.PI / 2, 0));
      o.push(G_('pb', -12, 3, 0, 0));
      line(o, -9, 3, -2, 3, 1, 5);
      o.push(G_('bell', -1.55, 3));
      line(o, -1.1, 3, 3, 3, 1, 5);
      o.push(D(3.55, 2.7, -0.35, 1, 6), D(3.55, 3.3, 0.35, 1, 6));
      line(o, 4.1, 2.4, 8, 1, 1, 6, false);
      line(o, 4.1, 3.6, 8, 5, 1, 7, false);
      o.push(G_('fire', 8.6, 0.8, 0), G_('dog', 8.75, 5.25, Math.PI));
      return o;
    } },
    // v3.109.0：小任務「鈴鐺音樂會」「雙重傳送門」的參考
    { id: 'music', name: '🎵 鈴鐺音階', build() {
      const o = [];
      for (let k = 0; k < 8; k++) {
        const x = -13.5 + k * 3.3;
        line(o, x, 0, x + 2.2, 0, 1, rainbow(k));
        o.push(G_('bell', x + 2.75, 0));
      }
      o[0].k = 1;
      return o;
    } },
    { id: 'portal2', name: '🌀 雙重傳送門', build() {
      const o = [];
      line(o, -13, -7, -5, -7, 1, 5);
      o[0].k = 1;
      o.push(G_('pa', -4.2, -7, 0, 0), G_('pb', -13, 0, 0, 0));
      line(o, -10, 0, -2, 0, 1, 6);
      o.push(G_('pa', -1.2, 0, 0, 1), G_('pb', -13, 7, 0, 1));
      line(o, -10, 7, 2, 7, 1, 7);
      o.push(G_('fire', 2.8, 7, 0));
      return o;
    } }
  ];

  // ════════════════════════════════════════════════════════════════════
  //  存檔（只存在這台裝置）與作品碼
  // ════════════════════════════════════════════════════════════════════
  function pack(items) {
    return items.map(it => {
      const a = [TYPES.indexOf(it.t), r2(it.x), r2(it.z), Math.round(it.a * 180 / Math.PI) % 360];
      if (it.t === 'd') a.push(it.s, it.c); else a.push(0, 0);
      a.push(it.p === undefined ? -1 : it.p, it.k ? 1 : 0);
      return a;
    });
  }
  function unpack(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    arr.forEach(a => {
      if (!Array.isArray(a) || a.length < 4) return;
      const t = TYPES[a[0]];
      const x = +a[1], z = +a[2], deg = +a[3];
      if (!t || !isFinite(x) || !isFinite(z) || !isFinite(deg)) return;
      const it = { t, x: clampX(x), z: clampZ(z), a: deg * Math.PI / 180 };
      if (t === 'd') { it.s = [0, 1, 2].indexOf(+a[4]) >= 0 ? +a[4] : 1; it.c = (+a[5] >= 0 && +a[5] < COLS.length) ? +a[5] : 0; }
      if (t === 'pa' || t === 'pb') it.p = (+a[6] >= 0 && +a[6] < MAX_PAIRS) ? +a[6] : 0;
      if (a[7] === 1) it.k = 1;
      out.push(it);
    });
    let nd = 0, ng = 0;
    return out.filter(it => (it.t === 'd' ? ++nd <= MAX_D : ++ng <= MAX_G));
  }
  function loadStore() {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') o = {};
    if (!Array.isArray(o.slots)) o.slots = [];
    if (!Array.isArray(o.cur)) o.cur = [];
    return o;
  }
  function saveStore(o) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(str))); }
  function toCode(items, name) {
    return 'DM1:' + b64(JSON.stringify({ n: String(name || '').slice(0, 20), i: pack(items) })).replace(/=+$/, '');
  }
  function fromCode(code) {
    const m = String(code || '').replace(/\s+/g, '').match(/DM1:([A-Za-z0-9+/]+)/);
    if (!m) return null;
    try {
      let s = m[1]; while (s.length % 4) s += '=';
      const o = JSON.parse(unb64(s));
      const items = unpack(o && o.i);
      if (!items.length) return null;
      return { name: String((o && o.n) || '同學的作品').slice(0, 20), items };
    } catch (e) { return null; }
  }

  // ════════════════════════════════════════════════════════════════════
  //  聲音（WebAudio 合成，狗狗靜音時不出聲）
  // ════════════════════════════════════════════════════════════════════
  let ac = null, lastTick = 0;
  function actx() {
    if (window.PUPPY_SOUND_OFF) return null;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function note(f, t0, dur, type, vol) {
    const a = actx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SND = {
    tick() { const n = performance.now(); if (n - lastTick < 28) return; lastTick = n; note(1700 + Math.random() * 900, 0, 0.035, 'square', 0.035); },
    bell(f) { note(f, 0, 0.9, 'sine', 0.2); note(f * 2.01, 0, 0.5, 'sine', 0.06); },
    ball() { note(320, 0, 0.12, 'triangle', 0.12); },
    portal() { [400, 600, 900, 1300].forEach((f, i) => note(f, i * 0.05, 0.12, 'sine', 0.1)); },
    fire() { note(180, 0, 0.18, 'sawtooth', 0.12); [1046, 1318, 1568, 2093].forEach((f, i) => note(f, 0.12 + i * 0.07, 0.25, 'triangle', 0.08)); },
    dog() { note(700, 0, 0.09, 'square', 0.08); note(520, 0.1, 0.12, 'square', 0.08); },
    place() { note(880, 0, 0.05, 'triangle', 0.07); },
    bad() { note(220, 0, 0.15, 'sawtooth', 0.05); },
    rise(k) { const n = performance.now(); if (n - lastTick < 45) return; lastTick = n; note(500 + (k % 24) * 45, 0, 0.09, 'triangle', 0.07); },
    win() { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.3, 'triangle', 0.14)); }
  };

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null;
  let g = null;           // { items, undo, name, slot, tool, size, color, rb, mode:'edit'|'run'|'after'|'rise', rt, slow, view, fromEx, edits, result }
  let T3 = null;          // three.js 的東西
  let raf = 0, saveT = 0, riseT = 0;
  const esc = s => (ctx ? ctx.esc(s) : String(s));
  function loadJs(f, name) {
    if (window[name]) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'), me = document.querySelector('script[src*="domino.js"]'); s.src = './' + f + ((me && me.src.match(/\?.*/)) || [''])[0]; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('載入失敗')); }; document.head.appendChild(s); });
  }
  const countD = items => items.filter(it => it.t === 'd').length;
  const countG = items => items.length - countD(items);

  function homeHtml() {
    const st = loadStore();
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<div class="pz-level${wins ? ' done' : ''} dm-mission"><span class="pz-lv-top"><span class="pz-lv-name">${wins ? '✅ ' : '🎯 '}${esc(lv.short)}</span><span class="pz-lv-desc">${esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${wins ? '完成過了（再完成只有經驗值）' : left ? '自己設計的作品推倒就會檢查' : '今天的獎勵領完了'}</span></div>`;
    };
    return `<h3 class="pz-h3">🧱 創意骨牌（設計＋物理）</h3>
      <p class="section-sub" style="margin-top:0;">在桌上<b>畫出骨牌的路線</b>，加上<b>鈴鐺、滾球、傳送門、彩炮、小狗</b>這些機關，按「▶ 推倒！」看連鎖反應一路倒下去！倒完以後，骨牌會<b>酷炫地站回來</b>，可以一直改、一直玩。作品存在這台裝置裡。</p>
      <div class="dm-home-btns">
        <button class="btn btn-orange dm-big" data-dm="cur">🎨 ${st.cur.length ? '接著設計上次的作品' : '開始設計'}</button>
        <button class="btn btn-soft dm-big" data-dm="new">📄 新的空白桌面</button>
      </div>
      <div class="dm-home-sec"><b>📂 我的作品（存在這台裝置，${st.slots.length}／${MAX_SLOTS}）：</b>
        ${st.slots.length ? st.slots.map((s, k) => `<button class="btn btn-soft" data-dm-slot="${k}">${esc(s.n)}（${countD(unpack(s.i))} 顆）</button>`).join('') : '<span class="section-sub">還沒有存過作品，設計好按「💾 存檔」。</span>'}
      </div>
      <div class="dm-home-sec"><b>💡 看看範例（點了可以照著改）：</b>${EXAMPLES.map(e => `<button class="btn btn-soft" data-dm-ex="${e.id}">${esc(e.name)}</button>`).join('')}</div>
      <p class="section-sub" style="margin-bottom:4px;">🎯 小任務：用<b>自己設計（或改過）</b>的作品完成，第一次完成有星星。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }

  function newGame(items, name, slot, fromEx) {
    g = { items, undo: [], name: name || '我的骨牌', slot: slot === undefined ? -1 : slot, tool: 'line', size: 1, color: 5, rainbow: false, rb: 0, rot: 0,
      mode: 'edit', rt: null, slow: false, view: 'top', fromEx: !!fromEx, edits: 0, result: null, panel: '', autoRise: true, started: 0 };
    ctx.enter(api);
    render();
  }
  function start(kind, arg) {
    const st = loadStore();
    if (kind === 'new') newGame([], '我的骨牌');
    else if (kind === 'cur') newGame(unpack(st.cur), st.curName || '我的骨牌', typeof st.curSlot === 'number' ? st.curSlot : -1);
    else if (kind === 'slot') { const s = st.slots[arg]; if (s) newGame(unpack(s.i), s.n, arg); }
    else if (kind === 'ex') { const e = EXAMPLES.find(x => x.id === arg); if (e) newGame(e.build(), e.name.replace(/^\S+\s/, '') + '（範例）', -1, true); }
    else if (kind === 'items') newGame(arg.items, arg.name, -1);
  }

  const TOOLS = [
    { id: 'line', ico: '✏️', name: '畫一排' }, { id: 'one', ico: '☝️', name: '單顆' },
    { id: 'bell', ico: '🔔', name: '鈴鐺' }, { id: 'ball', ico: '⚽', name: '滾球' }, { id: 'portal', ico: '🌀', name: '傳送門' },
    { id: 'fire', ico: '🎉', name: '彩炮' }, { id: 'dog', ico: '🐶', name: '小狗' },
    { id: 'turn', ico: '↻', name: '轉向' }, { id: 'start', ico: '👉', name: '起點' }, { id: 'erase', ico: '🧽', name: '擦掉' }, { id: 'pan', ico: '🖐', name: '移動畫面' }
  ];
  const TIPS = {
    line: '✏️ 在桌上<b>畫線</b>，骨牌就沿著線排好。骨牌太遠（超過一顆的高度）就推不到下一顆喔！',
    one: '☝️ 點一下放一顆；<b>按住往某個方向拖</b>＝骨牌朝那個方向倒。',
    bell: '🔔 放在骨牌倒下的路上，碰到就「叮～」，每個鈴鐺音高不一樣，可以排成一首歌！',
    ball: '⚽ 骨牌推到球，球就往前滾，撞到下一排骨牌或機關。拖一下決定按 ▶ 時滾的方向。',
    portal: '🌀 先放入口 A，再放出口 B（拖一下決定出口朝哪邊）。東西碰到 A，球就從 B 滾出來！',
    fire: '🎉 放在最後面，被碰到就放彩炮慶祝！',
    dog: '🐶 被碰到會跳起來「汪！」',
    turn: '↻ 點一個東西，轉 45 度。',
    start: '👉 點一顆骨牌（或球），按 ▶ 時就從它開始推。',
    erase: '🧽 點或塗過去，就擦掉。',
    pan: '🖐 拖桌面移動畫面；兩根手指捏合或滑鼠滾輪可以放大縮小。'
  };
  function playHtml() {
    const run = g.mode !== 'edit';
    const tb = TOOLS.map(t => `<button class="btn btn-soft dm-tool${g.tool === t.id ? ' on' : ''}" data-tool="${t.id}" title="${t.name}">${t.ico}<small>${t.name}</small></button>`).join('');
    const sizes = SZ.map((s, k) => `<button class="btn btn-soft dm-size${g.size === k ? ' on' : ''}" data-size="${k}">${s.n}</button>`).join('');
    const cols = COLS.map((c, k) => `<button class="dm-col${!g.rainbow && g.color === k ? ' on' : ''}" data-col="${k}" style="background:${c}" title="${COL_NAME[k]}"></button>`).join('') +
      `<button class="dm-col dm-rb${g.rainbow ? ' on' : ''}" data-col="rb" title="彩虹">🌈</button>`;
    return `<div class="card-box pz-play dm-play">
      <div class="pz-top"><b class="pz-title">🧱 ${esc(g.name)}</b><span class="pz-stat" id="dmCount"></span><button class="btn btn-soft pz-quit" id="dmQuit">🏠 回益智選單</button></div>
      <div class="pz-msg" id="dmMsg">${run ? '' : TIPS[g.tool] || ''}</div>
      <div class="dm-stage" id="dmStage"><canvas id="dmCanvas"></canvas>
        <div class="dm-cam"><button class="btn btn-soft" id="dmView" title="換鏡頭">🎥</button><button class="btn btn-soft" id="dmZin" title="放大">＋</button><button class="btn btn-soft" id="dmZout" title="縮小">－</button></div>
        <div class="dm-load" id="dmLoad">3D 桌面準備中…</div></div>
      <div id="dmEdit" ${run ? 'hidden' : ''}>
        <div class="dm-row dm-tools">${tb}</div>
        <div class="dm-row"><span class="dm-lab">大小</span>${sizes}<span class="dm-lab">顏色</span>${cols}</div>
        <div class="dm-row">
          <button class="btn btn-orange dm-go" id="dmGo">▶ 推倒！</button>
          <button class="btn btn-soft" id="dmUndo">↶ 復原</button>
          <button class="btn btn-soft" id="dmClear">🗑️ 全部清掉</button>
          <button class="btn btn-soft" id="dmSave">💾 存檔</button>
          <button class="btn btn-soft" id="dmCode">🔗 作品碼</button>
        </div>
      </div>
      <div id="dmRun" class="dm-row" ${run ? '' : 'hidden'}>
        <button class="btn btn-soft" id="dmSlow">🐢 慢動作</button>
        <button class="btn btn-orange" id="dmRise" hidden>✨ 站回來！</button>
        <button class="btn btn-soft" id="dmBack">✏️ 回去設計</button>
      </div>
      <div class="dm-panel" id="dmPanel" hidden></div>
      <div class="pz-result" id="dmResult" hidden></div>
    </div>`;
  }
  function say(m) { const el = ctx.pane && ctx.pane.querySelector('#dmMsg'); if (el) el.innerHTML = m; }
  function paintUi() {
    const P = ctx.pane; if (!P || !g) return;
    const c = P.querySelector('#dmCount'); if (c) c.textContent = `🧱 ${countD(g.items)}／${MAX_D}`;
    const run = g.mode !== 'edit';
    P.querySelector('#dmEdit').hidden = run;
    P.querySelector('#dmRun').hidden = !run;
    P.querySelectorAll('.dm-tool').forEach(b => b.classList.toggle('on', b.dataset.tool === g.tool));
    P.querySelectorAll('.dm-size').forEach(b => b.classList.toggle('on', +b.dataset.size === g.size));
    P.querySelectorAll('.dm-col').forEach(b => b.classList.toggle('on', b.dataset.col === 'rb' ? g.rainbow : (!g.rainbow && +b.dataset.col === g.color)));
    const u = P.querySelector('#dmUndo'); if (u) u.disabled = !g.undo.length;
    const sl = P.querySelector('#dmSlow'); if (sl) { sl.classList.toggle('on', g.slow); sl.textContent = g.slow ? '🐢 慢動作（開）' : '🐢 慢動作'; }
    const ri = P.querySelector('#dmRise'); if (ri) ri.hidden = g.mode !== 'after';
    const bk = P.querySelector('#dmBack'); if (bk) bk.textContent = g.mode === 'run' ? '⏹ 停下來' : '✏️ 回去設計';
  }
  function render() {
    const P = ctx.pane;
    if (!P || !g) return;
    stopLoop();
    P.innerHTML = playHtml();
    P.querySelector('#dmQuit').addEventListener('click', quit);
    P.querySelectorAll('.dm-tool').forEach(b => b.addEventListener('click', () => { g.tool = b.dataset.tool; say(TIPS[g.tool] || ''); paintUi(); }));
    P.querySelectorAll('.dm-size').forEach(b => b.addEventListener('click', () => { g.size = +b.dataset.size; if (['line', 'one', 'turn', 'start', 'erase', 'pan'].indexOf(g.tool) >= 2) g.tool = 'line'; paintUi(); }));
    P.querySelectorAll('.dm-col').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.col === 'rb') g.rainbow = true; else { g.rainbow = false; g.color = +b.dataset.col; }
      if (['line', 'one'].indexOf(g.tool) < 0) g.tool = 'line';
      say(TIPS[g.tool]); paintUi();
    }));
    P.querySelector('#dmGo').addEventListener('click', go);
    P.querySelector('#dmUndo').addEventListener('click', undo);
    P.querySelector('#dmClear').addEventListener('click', () => panel('clear'));
    P.querySelector('#dmSave').addEventListener('click', () => panel('save'));
    P.querySelector('#dmCode').addEventListener('click', () => panel('code'));
    P.querySelector('#dmSlow').addEventListener('click', () => { g.slow = !g.slow; paintUi(); });
    P.querySelector('#dmRise').addEventListener('click', rise);
    P.querySelector('#dmBack').addEventListener('click', backToEdit);
    P.querySelector('#dmView').addEventListener('click', cycleView);
    P.querySelector('#dmZin').addEventListener('click', () => zoom(0.8));
    P.querySelector('#dmZout').addEventListener('click', () => zoom(1.25));
    paintUi();
    init3d();
    ctx.focus();
  }

  // ── 小面板：存檔、作品碼、全部清掉 ──
  function panel(kind) {
    const box = ctx.pane.querySelector('#dmPanel');
    if (!box) return;
    if (g.panel === kind) { g.panel = ''; box.hidden = true; return; }
    g.panel = kind; box.hidden = false;
    if (kind === 'clear') {
      box.innerHTML = `<b>要把桌上的 ${g.items.length} 個東西全部清掉嗎？</b>（清掉以後還可以按「↶ 復原」）
        <div class="dm-row"><button class="btn btn-orange" id="dmClearYes">🗑️ 全部清掉</button><button class="btn btn-soft" id="dmPx">算了</button></div>`;
      box.querySelector('#dmClearYes').addEventListener('click', () => { if (g.items.length) { pushUndo(); g.items = []; edited(); rebuild(); } closePanel(); });
    } else if (kind === 'save') {
      const st = loadStore();
      box.innerHTML = `<b>💾 存在這台裝置（最多 ${MAX_SLOTS} 個作品）</b>
        <div class="dm-row"><label>作品名稱 <input id="dmName" maxlength="20" value="${esc(g.name)}"></label>
        ${g.slot >= 0 && st.slots[g.slot] ? `<button class="btn btn-orange" id="dmSaveOver">存回「${esc(st.slots[g.slot].n)}」</button>` : ''}
        <button class="btn btn-${g.slot >= 0 ? 'soft' : 'orange'}" id="dmSaveNew">存成新作品</button><button class="btn btn-soft" id="dmPx">關閉</button></div>
        ${st.slots.length ? `<div class="dm-slots">${st.slots.map((s, k) => `<span class="dm-slot">${esc(s.n)}（${countD(unpack(s.i))} 顆）<button class="btn btn-soft" data-load="${k}">打開</button><button class="btn btn-soft" data-del="${k}">刪除</button></span>`).join('')}</div>` : ''}
        <p class="section-sub">作品只存在這台裝置的瀏覽器裡。換電腦、清除瀏覽紀錄就會不見；想留著或給同學，用「🔗 作品碼」複製下來。</p>`;
      const nameOf = () => (box.querySelector('#dmName').value || '').trim().slice(0, 20) || '我的骨牌';
      const ov = box.querySelector('#dmSaveOver');
      if (ov) ov.addEventListener('click', () => saveSlot(g.slot, nameOf()));
      box.querySelector('#dmSaveNew').addEventListener('click', () => saveSlot(-1, nameOf()));
      box.querySelectorAll('[data-load]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.load, s = loadStore().slots[k]; if (!s) return; pushUndo(); g.items = unpack(s.i); g.name = s.n; g.slot = k; g.fromEx = false; edited(true); rebuild(); closePanel(); say(`📂 打開「${esc(s.n)}」了。`); }));
      box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.del;
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '確定刪除？'; return; }
        const st2 = loadStore(); st2.slots.splice(k, 1);
        if (g.slot === k) g.slot = -1; else if (g.slot > k) g.slot--;
        if (typeof st2.curSlot === 'number') st2.curSlot = g.slot;
        saveStore(st2); g.panel = ''; panel('save');
      }));
    } else if (kind === 'code') {
      const code = toCode(g.items, g.name);
      box.innerHTML = `<b>🔗 作品碼</b>：把這串字複製起來（貼到 Classroom、LINE 或記事本），同學貼到下面就能打開你的作品。
        <textarea id="dmCodeOut" readonly rows="3">${esc(code)}</textarea>
        <div class="dm-row"><button class="btn btn-orange" id="dmCopy">📋 複製</button><button class="btn btn-soft" id="dmPx">關閉</button></div>
        <b>📥 打開同學的作品碼：</b><textarea id="dmCodeIn" rows="2" placeholder="把 DM1: 開頭的作品碼貼在這裡"></textarea>
        <div class="dm-row"><button class="btn btn-soft" id="dmOpen">打開這個作品</button></div>`;
      box.querySelector('#dmCopy').addEventListener('click', () => {
        const ta = box.querySelector('#dmCodeOut');
        ta.select();
        const done = () => say('📋 作品碼複製好了！');
        try { navigator.clipboard.writeText(code).then(done, () => { document.execCommand('copy'); done(); }); } catch (e) { try { document.execCommand('copy'); done(); } catch (e2) { /* 忽略 */ } }
      });
      box.querySelector('#dmOpen').addEventListener('click', () => {
        const r = fromCode(box.querySelector('#dmCodeIn').value);
        if (!r) { SND.bad(); say('這串作品碼看不懂，請確認有完整複製（DM1: 開頭）。'); return; }
        pushUndo(); g.items = r.items; g.name = r.name; g.slot = -1; g.fromEx = false; edited(true); rebuild(); closePanel();
        say(`📥 打開「${esc(r.name)}」了，可以改一改再存成自己的作品。`);
      });
    }
    const px = box.querySelector('#dmPx'); if (px) px.addEventListener('click', closePanel);
  }
  function closePanel() { g.panel = ''; const box = ctx.pane && ctx.pane.querySelector('#dmPanel'); if (box) box.hidden = true; }
  function saveSlot(k, name) {
    const st = loadStore(), rec = { n: name, t: Date.now(), i: pack(g.items) };
    if (k >= 0 && st.slots[k]) st.slots[k] = rec;
    else {
      if (st.slots.length >= MAX_SLOTS) { SND.bad(); say(`作品已經有 ${MAX_SLOTS} 個了，先刪掉一個舊的再存。`); return false; }
      st.slots.push(rec); k = st.slots.length - 1;
    }
    g.slot = k; g.name = name; g.fromEx = g.fromEx && g.edits === 0;
    st.cur = rec.i; st.curName = name; st.curSlot = k;
    if (!saveStore(st)) { SND.bad(); say('存檔失敗（瀏覽器的儲存空間可能滿了）。'); return false; }
    SND.place();
    const t = ctx.pane.querySelector('.pz-title'); if (t) t.textContent = '🧱 ' + name;
    closePanel();
    say(`💾 存好了：「${esc(name)}」（存在這台裝置）。`);
    return true;
  }
  function autosave() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { if (!g) return; const st = loadStore(); st.cur = pack(g.items); st.curName = g.name; st.curSlot = g.slot; saveStore(st); }, 400);
  }
  // _m 是 3D 物件（不能也不用存），存復原步驟時跳過
  const clean = items => JSON.stringify(items, (k, v) => (k === '_m' ? undefined : v));
  function pushUndo() { g.undo.push(clean(g.items)); if (g.undo.length > 60) g.undo.shift(); }
  function edited(load) { if (!load) { g.edits++; g.fromEx = false; } autosave(); paintUi(); }
  function undo() { if (!g || g.mode !== 'edit' || !g.undo.length) return; g.items = JSON.parse(g.undo.pop()); edited(); rebuild(); }

  // ── 放東西 ──
  function nearest(x, z, rad, filter) {
    let best = -1, bd = rad;
    g.items.forEach((it, i) => { if (filter && !filter(it)) return; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function colorNext() { return g.rainbow ? (g.rb++ % 7) : g.color; }
  function canPut(x, z, rad, ignore) {
    if (Math.abs(x) > TW / 2 - 0.4 || Math.abs(z) > TD / 2 - 0.4) return false;
    return !g.items.some((it, i) => (!ignore || ignore.indexOf(i) < 0) && Math.hypot(it.x - x, it.z - z) < rad);
  }
  function addDomino(x, z, a, ignore) {
    if (countD(g.items) >= MAX_D) { if (!g._maxSaid) { SND.bad(); say(`骨牌最多 ${MAX_D} 顆喔！`); g._maxSaid = 1; } return -1; }
    const s = g.size, sp = spacingOf(s);
    if (!canPut(x, z, sp * 0.62, ignore)) return -1;
    const it = { t: 'd', x: r2(x), z: r2(z), a, s, c: colorNext() };
    if (!g.items.some(o => o.t === 'd')) it.k = 1;
    g.items.push(it);
    addMesh(g.items.length - 1);
    return g.items.length - 1;
  }
  function addGadget(kind, x, z, a) {
    if (countG(g.items) >= MAX_G) { SND.bad(); say(`機關最多 ${MAX_G} 個喔！`); return false; }
    if (Math.abs(x) > TW / 2 - 0.4 || Math.abs(z) > TD / 2 - 0.4) { SND.bad(); say('要放在桌子上喔！'); return false; }
    if (!canPut(x, z, 0.55)) { SND.bad(); say('太擠了，換個空一點的地方。'); return false; }
    let t = kind, p;
    if (kind === 'portal') {
      const open = [0, 1, 2].find(q => g.items.some(o => o.t === 'pa' && o.p === q) && !g.items.some(o => o.t === 'pb' && o.p === q));
      if (open !== undefined) { t = 'pb'; p = open; }
      else {
        p = [0, 1, 2].find(q => !g.items.some(o => o.t === 'pa' && o.p === q));
        if (p === undefined) { SND.bad(); say(`傳送門最多 ${MAX_PAIRS} 對喔！`); return false; }
        t = 'pa';
      }
    }
    pushUndo();
    const it = { t, x: r2(x), z: r2(z), a };
    if (p !== undefined) it.p = p;
    g.items.push(it);
    addMesh(g.items.length - 1);
    SND.place(); edited();
    if (t === 'pa') say('🌀 入口 A 放好了！再點一下桌面放<b>出口 B</b>（按住拖一下＝出口朝那個方向）。');
    else if (t === 'pb') say('🌀 出口 B 放好了！碰到 A，球就會從 B 滾出來。');
    return true;
  }
  function eraseAt(x, z) {
    const k = nearest(x, z, 0.5);
    if (k < 0) return false;
    const it = g.items[k];
    const del = [k];
    if (it.t === 'pa' || it.t === 'pb') { const q = pairOf(g.items, k); if (q >= 0) del.push(q); }
    del.sort((a, b) => b - a).forEach(i => g.items.splice(i, 1));
    if (it.k) { const f = g.items.find(o => o.t === 'd'); if (f) f.k = 1; }
    rebuild();
    return true;
  }

  // ════════════════════════════════════════════════════════════════════
  //  3D（three.js）
  // ════════════════════════════════════════════════════════════════════
  async function init3d() {
    const stage = ctx.pane.querySelector('#dmStage'), load = ctx.pane.querySelector('#dmLoad');
    try {
      await loadJs('three.min.js', 'THREE');
    } catch (e) { if (load) load.textContent = '3D 元件載入失敗，請確認網路後再試一次。'; return; }
    if (!g || !stage || !stage.isConnected) return;
    const THREE = window.THREE, cv = stage.querySelector('#dmCanvas');
    let R;
    try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { if (load) load.textContent = '這台裝置不能顯示 3D 畫面（WebGL），沒辦法玩創意骨牌。'; return; }
    if (load) load.style.display = 'none';
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    const S = new THREE.Scene();
    S.background = new THREE.Color('#dff1ff');
    S.fog = new THREE.Fog('#dff1ff', 40, 80);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    S.add(new THREE.HemisphereLight('#ffffff', '#b6d7a8', 0.95));
    const sun = new THREE.DirectionalLight('#fff6e0', 0.8);
    sun.position.set(-8, 18, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 13, bottom: -13, near: 1, far: 50 });
    sun.shadow.bias = -0.0008;
    S.add(sun);
    // 桌面：淡綠色＋小圓點格子
    const tc = document.createElement('canvas'); tc.width = tc.height = 256;
    const tx = tc.getContext('2d');
    tx.fillStyle = '#e9f7e1'; tx.fillRect(0, 0, 256, 256);
    tx.fillStyle = '#cfe8c3'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { tx.beginPath(); tx.arc(32 + i * 64, 32 + j * 64, 4, 0, Math.PI * 2); tx.fill(); }
    const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(TW / 4, TD / 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(TW, TD), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
    const rimM = new THREE.MeshStandardMaterial({ color: '#f4c28b', roughness: 0.7 });
    [[0, -TD / 2 - 0.3, TW + 1.2, 0.6], [0, TD / 2 + 0.3, TW + 1.2, 0.6], [-TW / 2 - 0.3, 0, 0.6, TD], [TW / 2 + 0.3, 0, 0.6, TD]].forEach(([x, z, w, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), rimM); m.position.set(x, 0.25, z); m.receiveShadow = true; m.castShadow = true; S.add(m);
    });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#cfe6f7' }));
    under.rotation.x = -Math.PI / 2; under.position.y = -0.6; S.add(under);
    const world = new THREE.Group(); S.add(world);
    // 共用的形狀和材質
    const boxG = SZ.map(s => new THREE.BoxGeometry(0.17 * s.h, s.h, 0.5 * s.h));
    const colM = COLS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05 }));
    const dotM = new THREE.MeshBasicMaterial({ color: '#ffffff' }), dotDarkM = new THREE.MeshBasicMaterial({ color: '#555555' });
    const dotG = new THREE.CircleGeometry(1, 12);
    // 特效：彩色小點
    const NP = 900, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP);
    for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -50;
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false }));
    pts.frustumCulled = false; S.add(pts);
    const emoTex = {};
    const EMO_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif';
    function emojiTex(ch, bubble) {
      const key = ch + (bubble ? 'b' : '');
      if (emoTex[key]) return emoTex[key];
      const c = document.createElement('canvas'); c.width = bubble ? 256 : 128; c.height = 128;
      const x = c.getContext('2d');
      if (bubble) { x.fillStyle = '#fff'; x.strokeStyle = '#ff922b'; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 60, 118, 52, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = '#e8590c'; x.font = 'bold 64px "Microsoft JhengHei","PingFang TC",sans-serif'; }
      else x.font = '100px ' + EMO_FONT;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, bubble ? 128 : 64, bubble ? 62 : 70);
      const t = new THREE.CanvasTexture(c);
      return (emoTex[key] = t);
    }
    T3 = { THREE, R, S, cam, world, boxG, colM, dotM, dotDarkM, dotG, pts, pGeo, pPos, pCol, pVel, pLife, pNext: 0, emojiTex, cv, stage,
      cx: 0, cz: 0, dist: 30, tilt: 0.0, tcx: 0, tcz: 0, tdist: 30, ttilt: 0, startMark: null, extraBalls: [], last: performance.now() };
    fitView();
    T3.cx = T3.tcx; T3.cz = T3.tcz; T3.dist = T3.tdist; T3.tilt = T3.ttilt;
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
      Object.values(T3).forEach(() => {});
      T3.R.dispose(); try { T3.R.forceContextLoss(); } catch (e) { /* 忽略 */ }
    } catch (e) { /* 忽略 */ }
    T3 = null;
  }
  function resize() {
    if (!T3) return;
    const w = Math.max(200, T3.stage.clientWidth), h = Math.round(Math.max(300, Math.min(window.innerHeight * 0.62, w * 0.66)));
    T3.stage.style.height = h + 'px';
    T3.R.setSize(w, h, false);
    T3.cv.style.width = w + 'px'; T3.cv.style.height = h + 'px';
    T3.cam.aspect = w / h; T3.cam.updateProjectionMatrix();
    T3.dirty = true;
  }
  // 看整張桌子（或全部的東西）
  function fitView() {
    if (!T3) return;
    let x0 = -TW / 2, x1 = TW / 2, z0 = -TD / 2, z1 = TD / 2;
    if (g.items.length > 3) {
      x0 = Math.min(...g.items.map(i => i.x)) - 2; x1 = Math.max(...g.items.map(i => i.x)) + 2;
      z0 = Math.min(...g.items.map(i => i.z)) - 2; z1 = Math.max(...g.items.map(i => i.z)) + 2;
    }
    const w = Math.max(10, x1 - x0), d = Math.max(7, z1 - z0), asp = T3.cam.aspect || 1.5;
    T3.tcx = (x0 + x1) / 2; T3.tcz = (z0 + z1) / 2;
    const fov = 40 * Math.PI / 180;
    T3.tdist = Math.min(44, Math.max(8, Math.max(d, w / asp) / 2 / Math.tan(fov / 2) * 1.08));
    T3.ttilt = g.view === 'tilt' ? 0.9 : 0.0;
  }
  function cycleView() {
    if (!g || !T3) return;
    const order = g.mode === 'edit' ? ['top', 'tilt'] : ['follow', 'tilt', 'top'];
    const k = order.indexOf(g.view);
    g.view = order[(k + 1) % order.length];
    if (g.view === 'top') T3.ttilt = 0;
    else if (g.view === 'tilt') T3.ttilt = 0.9;
    else T3.ttilt = 1.0;
    say({ top: '🎥 俯視：從上面往下看（排骨牌最方便）', tilt: '🎥 斜看：看得出骨牌立體的樣子', follow: '🎥 跟拍：鏡頭跟著倒下的骨牌跑' }[g.view]);
  }
  function zoom(f) { if (!T3) return; T3.tdist = Math.max(5, Math.min(48, T3.tdist * f)); T3.userZoom = true; }
  function placeCam() {
    const c = T3.cam, t = T3.tilt;
    // tilt 0 ＝ 正上方往下看；1 ＝ 斜 55 度左右
    const el = Math.PI / 2 - 0.0001 - t * 0.95;
    c.position.set(T3.cx, Math.sin(el) * T3.dist, T3.cz + Math.cos(el) * T3.dist);
    c.up.set(0, t < 0.05 ? 0 : 1, t < 0.05 ? -1 : 0);
    c.lookAt(T3.cx, 0, T3.cz);
  }

  function makeMesh(it) {
    const { THREE } = T3;
    const outer = new THREE.Group();
    outer.position.set(it.x, 0, it.z);
    outer.rotation.y = -it.a;
    const m = { outer };
    if (it.t === 'd') {
      const sz = SZ[it.s] || SZ[1], H = sz.h, Tt = 0.17 * H, W = 0.5 * H;
      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(T3.boxG[it.s] || T3.boxG[1], T3.colM[it.c] || T3.colM[0]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      // 正面（倒下的那一面）畫兩顆點點，像真的骨牌
      const dm = it.c === 8 ? T3.dotDarkM : T3.dotM;
      [-1, 1].forEach(sg => {
        [0.25, -0.25].forEach(yy => {
          const d = new THREE.Mesh(T3.dotG, dm); d.scale.setScalar(W * 0.1);
          d.position.set(sg * (Tt / 2 + 0.002), yy * H, 0); d.rotation.y = sg * Math.PI / 2; mesh.add(d);
        });
      });
      pivot.add(mesh); outer.add(pivot);
      Object.assign(m, { pivot, mesh, H, T: Tt });
      setPivot(m, 1);
    } else if (it.t === 'bell') {
      const gold = new THREE.MeshStandardMaterial({ color: '#ffc532', metalness: 0.6, roughness: 0.3 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), new THREE.MeshStandardMaterial({ color: '#8d6e63' }));
      post.position.y = 0.375; outer.add(post);
      const swing = new THREE.Group(); swing.position.y = 0.72; outer.add(swing);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, 0.38, 16, 1, true), gold); bell.material.side = THREE.DoubleSide;
      bell.position.y = -0.19; bell.castShadow = true; swing.add(bell);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), gold); swing.add(top);
      const cl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#d9480f' })); cl.position.y = -0.36; swing.add(cl);
      m.swing = swing;
    } else if (it.t === 'ball') {
      const c = document.createElement('canvas'); c.width = 64; c.height = 32;
      const x = c.getContext('2d'); x.fillStyle = '#ff6b6b'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#fff'; x.fillRect(0, 12, 64, 8);
      const tx = new T3.THREE.CanvasTexture(c);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4 }));
      ball.position.y = 0.28; ball.castShadow = true; outer.add(ball);
      m.ball = ball;
    } else if (it.t === 'pa' || it.t === 'pb') {
      const col = PAIR_COLS[it.p || 0];
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 10, 28), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 }));
      ring.rotation.y = Math.PI / 2; ring.position.y = 0.6; ring.castShadow = true; outer.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
      disc.rotation.y = Math.PI / 2; disc.position.y = 0.6; outer.add(disc);
      const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: T3.emojiTex(it.t === 'pa' ? 'A' : 'B', true), depthTest: false }));
      lab.scale.set(0.7, 0.35, 1); lab.position.y = 1.35; outer.add(lab);
      if (it.t === 'pb') {
        const ar = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 12), new THREE.MeshStandardMaterial({ color: col }));
        ar.rotation.z = -Math.PI / 2; ar.position.set(0.45, 0.12, 0); outer.add(ar);
      }
      m.disc = disc; m.ring = ring;
    } else if (it.t === 'fire') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.25, 16), new THREE.MeshStandardMaterial({ color: '#4dabf7' }));
      base.position.y = 0.125; base.castShadow = true; outer.add(base);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 14), new THREE.MeshStandardMaterial({ color: '#f783ac' }));
      tube.position.y = 0.6; tube.castShadow = true; outer.add(tube);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd43b' })); cap.position.y = 1.0; outer.add(cap);
      m.cap = cap;
    } else if (it.t === 'dog') {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T3.emojiTex('🐶') }));
      sp.scale.set(1.1, 1.1, 1); sp.position.y = 0.55; outer.add(sp);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.15 }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; outer.add(sh);
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: T3.emojiTex('汪！', true), depthTest: false }));
      bub.scale.set(1.2, 0.6, 1); bub.position.set(0, 1.6, 0); bub.visible = false; outer.add(bub);
      m.dog = sp; m.bub = bub;
    }
    return m;
  }
  function setPivot(m, d) {
    m.pivot.position.set(d * m.T / 2, 0, 0);
    m.mesh.position.set(-d * m.T / 2, m.H / 2, 0);
    m.d = d;
  }
  function addMesh(i) {
    if (!T3) return;
    const it = g.items[i]; it._m = makeMesh(it); T3.world.add(it._m.outer);
    markStart(); T3.dirty = true;
  }
  function rebuild() {
    if (!T3) return;
    // 只清掉物件，不清共用材質
    while (T3.world.children.length) T3.world.remove(T3.world.children[0]);
    g.items.forEach((it, i) => { it._m = makeMesh(it); T3.world.add(it._m.outer); });
    markStart();
    T3.dirty = true;
    paintUi();
  }
  // 起點：紅色小箭頭
  function markStart() {
    if (!T3) return;
    const { THREE } = T3;
    if (!T3.startMark) {
      const gp = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 12), new THREE.MeshStandardMaterial({ color: '#fa5252', emissive: '#c92a2a', emissiveIntensity: 0.4 }));
      cone.rotation.z = -Math.PI / 2; gp.add(cone);
      T3.startMark = gp;
    }
    const k = startIndex(g.items);
    if (k < 0 || g.mode !== 'edit') { T3.startMark.visible = false; return; }
    const it = g.items[k], h = it.t === 'd' ? sizeOf(it).h : 0.6;
    if (T3.startMark.parent !== T3.world) T3.world.add(T3.startMark);
    T3.startMark.visible = true;
    T3.startMark.position.set(it.x - Math.cos(it.a) * 0.55, h * 0.75, it.z - Math.sin(it.a) * 0.55);
    T3.startMark.rotation.y = -it.a;
  }
  function burst(x, y, z, n, spd, cols, up) {
    if (!T3) return;
    const c = new T3.THREE.Color();
    for (let k = 0; k < n; k++) {
      const i = T3.pNext; T3.pNext = (T3.pNext + 1) % T3.pLife.length;
      T3.pPos[i * 3] = x; T3.pPos[i * 3 + 1] = y; T3.pPos[i * 3 + 2] = z;
      const th = Math.random() * Math.PI * 2, ph = up ? Math.random() * 0.6 : Math.random() * Math.PI, v = spd * (0.5 + Math.random() * 0.7);
      T3.pVel[i * 3] = Math.cos(th) * Math.sin(ph) * v; T3.pVel[i * 3 + 1] = (up ? Math.cos(ph) * v * 1.6 : Math.abs(Math.cos(ph)) * v + 1); T3.pVel[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * v;
      c.set(cols[k % cols.length]);
      T3.pCol[i * 3] = c.r; T3.pCol[i * 3 + 1] = c.g; T3.pCol[i * 3 + 2] = c.b;
      T3.pLife[i] = 1 + Math.random() * 0.8;
    }
    T3.pActive = true;
  }
  function stepParticles(dt) {
    if (!T3.pActive) return;
    let any = false;
    for (let i = 0; i < T3.pLife.length; i++) {
      if (T3.pLife[i] <= 0) continue;
      T3.pLife[i] -= dt;
      if (T3.pLife[i] <= 0) { T3.pPos[i * 3 + 1] = -50; continue; }
      any = true;
      T3.pVel[i * 3 + 1] -= 6 * dt;
      T3.pPos[i * 3] += T3.pVel[i * 3] * dt; T3.pPos[i * 3 + 1] = Math.max(0.03, T3.pPos[i * 3 + 1] + T3.pVel[i * 3 + 1] * dt); T3.pPos[i * 3 + 2] += T3.pVel[i * 3 + 2] * dt;
    }
    T3.pGeo.attributes.position.needsUpdate = true; T3.pGeo.attributes.color.needsUpdate = true;
    T3.pActive = any; T3.dirty = true;
  }

  // ── 主迴圈 ──
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function loop() {
    stopLoop();
    const tick = now => {
      raf = 0;
      if (!T3 || !g || !T3.cv.isConnected) return;
      const dt = Math.min(0.05, (now - T3.last) / 1000); T3.last = now;
      if (g.mode === 'run' && g.rt) runStep(dt);
      if (g.mode === 'rise') riseStep(dt);
      animGadgets(dt);
      stepParticles(dt);
      followCam(dt);
      if (T3.dirty) { placeCam(); T3.R.render(T3.S, T3.cam); T3.dirty = false; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function followCam(dt) {
    const k = 1 - Math.exp(-dt * 3.2);
    if (g.mode === 'run' && g.view === 'follow' && g.rt) {
      // 跟著正在倒的骨牌、正在滾的球
      let sx = 0, sz = 0, n = 0;
      g.rt.S.forEach((s, i) => { if (s.st === 1) { sx += g.items[i].x; sz += g.items[i].z; n++; } });
      g.rt.balls.forEach(b => { if (b.moving) { sx += b.x * 3; sz += b.z * 3; n += 3; } });
      if (n) { T3.tcx = sx / n; T3.tcz = sz / n; }
      if (!T3.userZoom) T3.tdist = 10;
      T3.ttilt = 1.0;
    }
    const keys = [['cx', 'tcx'], ['cz', 'tcz'], ['dist', 'tdist'], ['tilt', 'ttilt']];
    keys.forEach(([a, b]) => { const d = T3[b] - T3[a]; if (Math.abs(d) > 1e-4) { T3[a] += d * k; T3.dirty = true; } });
  }
  function runStep(dt) {
    const rt = g.rt;
    let left = dt * (g.slow ? 0.3 : 1);
    while (left > 1e-9 && !rt.done) { const h = Math.min(DT, left); step(rt, h); left -= h; }
    // 事件：聲音、特效
    rt.ev.splice(0).forEach(e => {
      const it = e.i >= 0 ? g.items[e.i] : null;
      if (e.k === 'tick') SND.tick();
      else if (e.k === 'bell') { SND.bell(e.note); it._m.ring = 1.6; burst(it.x, 0.9, it.z, 14, 1.4, ['#ffd43b', '#fff3bf']); }
      else if (e.k === 'ball') SND.ball();
      else if (e.k === 'portal') { SND.portal(); if (e.to >= 0) { const B = g.items[e.to]; burst(B.x, 0.6, B.z, 30, 2, [PAIR_COLS[B.p || 0], '#ffffff']); it._m.spin = 1; B._m.spin = 1; } }
      else if (e.k === 'fire') { SND.fire(); burst(it.x, 1.05, it.z, 160, 4.2, ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac'], true); it._m.pop = 1; try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.dm-stage')); } catch (er) { /* 忽略 */ } }
      else if (e.k === 'dog') { SND.dog(); it._m.jump = 1; }
      else if (e.k === 'spawn') addExtraBall(e.b);
      else if (e.k === 'bump') SND.ball();
    });
    paintRun();
    if (rt.done) finishRun();
  }
  function addExtraBall(b) {
    const { THREE } = T3;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12), new THREE.MeshStandardMaterial({ color: '#ffd43b', roughness: 0.35, emissive: '#f08c00', emissiveIntensity: 0.25 }));
    m.castShadow = true; m.position.set(b.x, 0.28, b.z); T3.world.add(m); b.mesh = m; T3.extraBalls.push(m);
  }
  function clearExtraBalls() { if (!T3) return; T3.extraBalls.forEach(m => { T3.world.remove(m); m.geometry.dispose(); m.material.dispose(); }); T3.extraBalls = []; }
  // 把模擬的結果畫到 3D 物件上
  function paintRun() {
    const rt = g.rt;
    g.items.forEach((it, i) => {
      const m = it._m, s = rt.S[i];
      if (!m) return;
      if (it.t === 'd' && s.st > 0) {
        if (m.d !== s.d) setPivot(m, s.d);
        m.pivot.rotation.z = -s.d * s.phi;
      }
    });
    rt.balls.forEach(b => {
      const mesh = b.item >= 0 ? g.items[b.item]._m.ball : b.mesh, it = b.item >= 0 ? g.items[b.item] : null;
      if (!mesh) return;
      if (it) {
        // 球的外框跟著物品轉過，所以把世界座標換回物品自己的座標
        const dx = b.x - it.x, dz = b.z - it.z, c = Math.cos(it.a), s = Math.sin(it.a);
        mesh.position.set(dx * c + dz * s, 0.28, -dx * s + dz * c);
      } else mesh.position.set(b.x, 0.28, b.z);
      mesh.rotation.z = -b.roll;
    });
    T3.dirty = true;
  }
  function animGadgets(dt) {
    g.items.forEach(it => {
      const m = it._m; if (!m) return;
      if (m.ring > 0) { m.ring = Math.max(0, m.ring - dt); m.swing.rotation.x = Math.sin(m.ring * 18) * 0.5 * m.ring / 1.6; T3.dirty = true; }
      if (m.spin > 0) { m.spin = Math.max(0, m.spin - dt); m.ring.rotation.x += dt * 12; m.disc.material.opacity = 0.35 + 0.5 * m.spin; T3.dirty = true; }
      if (m.pop > 0) { m.pop = Math.max(0, m.pop - dt * 1.5); m.cap.position.y = 1.0 + Math.sin((1 - m.pop) * Math.PI) * 1.2; m.cap.visible = m.pop > 0.05; T3.dirty = true; }
      if (m.jump > 0) {
        m.jump = Math.max(0, m.jump - dt * 0.8);
        const u = 1 - m.jump, hop = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 1.2;
        m.dog.position.y = 0.55 + hop; m.bub.visible = m.jump > 0.1; T3.dirty = true;
      }
    });
  }

  // ── 推倒、站回來 ──
  function go() {
    if (!g || g.mode !== 'edit') return;
    const k = startIndex(g.items);
    if (k < 0) { SND.bad(); say('桌上還沒有骨牌！先用 ✏️ 畫一排。'); return; }
    closePanel();
    g.mode = 'run'; g.rt = makeRt(g.items); g.view = 'follow'; T3 && (T3.userZoom = false);
    if (!g.started) g.started = Date.now();
    markStart();
    push(g.rt, k);
    say('👉 推！');
    paintUi();
  }
  function finishRun() {
    if (g.mode !== 'run') return;
    g.mode = 'after';
    const r = summary(g.rt);
    g.result = r;
    const kindNames = r.kindList.map(k => GAD[k].ico + GAD[k].name).join('、');
    let msg = `🧱 倒了 <b>${r.fallen}／${r.total}</b> 顆${r.kinds ? `，用到 ${kindNames}` : ''}，花了 ${r.sec} 秒。`;
    if (r.fallen < r.total) msg += ' 有些骨牌沒倒：看看是不是<b>離太遠</b>（超過一顆骨牌的高度就推不到了）。';
    // 小任務
    const got = [];
    if (!g.fromEx) {
      LEVELS.forEach(lv => {
        if (!lv.need(r)) return;
        if (ctx.dayLeft(lv) <= 0) return;
        const res = ctx.grant(lv, Math.max(1, Math.round((Date.now() - g.started) / 1000)), g.edits);
        got.push({ lv, res });
      });
    } else if (LEVELS.some(lv => lv.need(r))) msg += ' （範例不算小任務，改一改變成你自己的作品吧！）';
    say(msg);
    if (got.length) showResult(got);
    if (T3) { g.view = 'tilt'; T3.userZoom = false; fitView(); }
    paintUi();
    if (g.autoRise) { clearTimeout(riseT); riseT = setTimeout(() => { if (g && g.mode === 'after') rise(); }, 2200); }
  }
  function showResult(got) {
    const box = ctx.pane.querySelector('#dmResult');
    if (!box) return;
    SND.win();
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.dm-play')); } catch (e) { /* 忽略 */ }
    box.hidden = false;
    box.innerHTML = got.map(({ lv, res }) => `<div class="pz-win">🎯 完成小任務「${esc(lv.short)}」！</div>
      <div class="ty-result-grid"><div><b>${res.stars ? '+' + res.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${res.xp ? '+' + res.xp : '—'}</b><span>經驗值</span></div></div>
      ${res.note ? `<p class="ty-note">${esc(res.note)}</p>` : ''}`).join('') + '<div class="pz-result-btns"><button class="btn btn-soft" id="dmResX">好的</button></div>';
    box.querySelector('#dmResX').addEventListener('click', () => { box.hidden = true; });
  }
  // ✨ 站回來：最後倒的先站起來（像倒帶），跳一下、轉一圈、閃亮亮
  function rise() {
    if (!g || (g.mode !== 'after' && g.mode !== 'run')) return;
    clearTimeout(riseT);
    const rt = g.rt;
    const list = rt.order.filter(i => g.items[i].t === 'd' && rt.S[i].st > 0).reverse();
    const gap = list.length ? Math.min(0.06, 2.4 / list.length) : 0;
    g.rise = { t: 0, list: list.map((i, n) => ({ i, t0: n * gap, phi0: rt.S[i].phi, d: rt.S[i].d, done: false })), balls: rt.balls.map(b => ({ b, x1: b.x, z1: b.z })), end: list.length * gap + 0.9 };
    g.mode = 'rise';
    say('✨ 站回來！');
    paintUi();
  }
  function riseStep(dt) {
    const R_ = g.rise, D_ = 0.6;
    R_.t += dt * (g.slow ? 0.4 : 1);
    R_.list.forEach((e, n) => {
      const m = g.items[e.i]._m; if (!m) return;
      const u = Math.max(0, Math.min(1, (R_.t - e.t0) / D_));
      if (u <= 0) return;
      if (m.d !== e.d) setPivot(m, e.d);
      const ease = 1 - Math.pow(1 - u, 3);
      m.pivot.rotation.z = -e.d * e.phi0 * (1 - Math.min(1, u * 1.6));
      m.outer.position.y = Math.sin(u * Math.PI) * m.H * 0.9;
      m.outer.rotation.y = -g.items[e.i].a + ease * Math.PI * 2;
      const sc = 1 + Math.sin(u * Math.PI) * 0.18; m.outer.scale.set(sc, sc, sc);
      if (u >= 1 && !e.done) {
        e.done = true; m.outer.position.y = 0; m.outer.rotation.y = -g.items[e.i].a; m.outer.scale.set(1, 1, 1); m.pivot.rotation.z = 0;
        const it = g.items[e.i];
        burst(it.x, 0.1, it.z, 5, 1.6, [COLS[it.c] || '#fff', '#ffffff', '#fff3bf']);
        SND.rise(n);
      }
    });
    // 球滾回原來的地方；傳送門吐出來的球慢慢消失
    const u = Math.min(1, R_.t / Math.max(0.8, R_.end - 0.3));
    R_.balls.forEach(({ b, x1, z1 }) => {
      b.x = x1 + (b.x0 - x1) * u; b.z = z1 + (b.z0 - z1) * u;
      if (b.mesh) b.mesh.scale.setScalar(Math.max(0.01, 1 - u));
    });
    paintRunBallsOnly();
    T3.dirty = true;
    if (R_.t >= R_.end) {
      g.rise = null; clearExtraBalls();
      g.mode = 'edit'; g.rt = null; g.view = 'top'; fitView(); T3.userZoom = false;
      rebuild();
      SND.win();
      say('✨ 全部站回來了！可以繼續改，或再按一次「▶ 推倒！」');
      paintUi();
    }
  }
  function paintRunBallsOnly() {
    if (!g.rt) return;
    g.rt.balls.forEach(b => {
      const mesh = b.item >= 0 ? g.items[b.item]._m.ball : b.mesh, it = b.item >= 0 ? g.items[b.item] : null;
      if (!mesh) return;
      if (it) { const dx = b.x - it.x, dz = b.z - it.z, c = Math.cos(it.a), s = Math.sin(it.a); mesh.position.set(dx * c + dz * s, 0.28, -dx * s + dz * c); }
      else mesh.position.set(b.x, 0.28, b.z);
    });
  }
  function backToEdit() {
    if (!g) return;
    if (g.mode === 'run' || g.mode === 'after') { rise(); return; }
  }
  function quit() { clearTimeout(riseT); dispose3d(); g = null; ctx.back(); }

  // ── 手指／滑鼠 ──
  function groundAt(ev) {
    if (!T3) return null;
    const r = T3.cv.getBoundingClientRect();
    const v = new T3.THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    placeCam(); T3.cam.updateMatrixWorld();
    const rc = new T3.THREE.Raycaster(); rc.setFromCamera(v, T3.cam);
    const out = new T3.THREE.Vector3();
    const hit = rc.ray.intersectPlane(new T3.THREE.Plane(new T3.THREE.Vector3(0, 1, 0), 0), out);
    return hit ? { x: out.x, z: out.z } : null;
  }
  function bindPointer(cv) {
    const ptrs = new Map();
    let op = null;
    cv.addEventListener('wheel', ev => { ev.preventDefault(); zoom(ev.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
    cv.addEventListener('pointerdown', ev => {
      if (!g || !T3) return;
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (ptrs.size === 2) {   // 兩根手指：放大縮小
        const [a, b] = [...ptrs.values()];
        op = { k: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: T3.tdist };
        return;
      }
      if (ptrs.size > 2) return;
      const p = groundAt(ev);
      if (!p) return;
      if (g.mode !== 'edit') {
        // 推倒的時候點骨牌：也推它一下
        if (g.mode === 'run') { const k = nearest(p.x, p.z, 0.6); if (k >= 0 && g.rt.S[k].st === 0) push(g.rt, k); }
        return;
      }
      closePanel();
      const tool = g.tool;
      op = { k: tool, p0: p, sx: ev.clientX, sy: ev.clientY, last: null, stroke: [], moved: false };
      if (tool === 'line') {
        pushUndo();
        const k = addDomino(p.x, p.z, g.rot);
        op.last = { x: p.x, z: p.z }; op.first = k;
        if (k >= 0) { op.stroke.push(k); SND.place(); }
        op.rest = 0;
      } else if (tool === 'erase') {
        pushUndo(); op.n = eraseAt(p.x, p.z) ? 1 : 0;
      } else if (tool === 'pan') {
        op.c0 = { x: T3.tcx, z: T3.tcz };
      }
    });
    cv.addEventListener('pointermove', ev => {
      if (!ptrs.has(ev.pointerId)) return;
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (!op || !g || !T3) return;
      if (op.k === 'pinch') {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 10) { T3.tdist = Math.max(5, Math.min(48, op.z0 * op.d0 / d)); T3.userZoom = true; }
        return;
      }
      if (Math.hypot(ev.clientX - op.sx, ev.clientY - op.sy) > 8) op.moved = true;
      if (op.k === 'pan') {
        if (!op.moved) return;
        const r = T3.cv.getBoundingClientRect(), wpp = (2 * T3.dist * Math.tan(20 * Math.PI / 180)) / r.height;
        T3.tcx = Math.max(-TW / 2, Math.min(TW / 2, op.c0.x - (ev.clientX - op.sx) * wpp));
        T3.tcz = Math.max(-TD / 2, Math.min(TD / 2, op.c0.z - (ev.clientY - op.sy) * wpp / Math.max(0.4, Math.cos(T3.tilt * 0.95))));
        T3.cx = T3.tcx; T3.cz = T3.tcz; T3.dirty = true;
        return;
      }
      const p = groundAt(ev); if (!p) return;
      if (op.k === 'line') {
        const sp = spacingOf(g.size);
        let dx = p.x - op.last.x, dz = p.z - op.last.z, L = Math.hypot(dx, dz);
        while (L >= sp) {
          const a = Math.atan2(dz, dx), nx = op.last.x + dx / L * sp, nz = op.last.z + dz / L * sp;
          // 第一顆的方向，跟著畫的方向
          if (op.stroke.length === 1 && op.first >= 0 && op.stroke[0] === op.first) { g.items[op.first].a = a; refreshMesh(op.first); }
          const k = addDomino(nx, nz, a, op.stroke);
          if (k >= 0) { op.stroke.push(k); SND.place(); g.rot = a; }
          op.last = { x: nx, z: nz };
          dx = p.x - op.last.x; dz = p.z - op.last.z; L = Math.hypot(dx, dz);
        }
      } else if (op.k === 'erase') {
        if (eraseAt(p.x, p.z)) op.n++;
      }
    });
    const up = ev => {
      if (!ptrs.has(ev.pointerId)) return;
      ptrs.delete(ev.pointerId);
      if (!op || !g) return;
      if (op.k === 'pinch') { if (ptrs.size === 0) op = null; return; }
      const o = op; op = null;
      const p = groundAt(ev) || o.p0;
      if (o.k === 'line') {
        if (!o.stroke.length) { g.undo.pop(); SND.bad(); say('這裡放不下骨牌（太擠或超出桌面）。'); }
        else { edited(); say(`✏️ 排好 ${o.stroke.length} 顆。${TIPS.line}`); }
      } else if (o.k === 'erase') {
        if (!o.n) g.undo.pop(); else edited();
      } else if (o.k === 'one' || GAD[o.k] || o.k === 'portal') {
        const drag = Math.hypot(p.x - o.p0.x, p.z - o.p0.z) > 0.3;
        const a = drag ? Math.atan2(p.z - o.p0.z, p.x - o.p0.x) : g.rot;
        if (o.k === 'one') {
          pushUndo();
          const k = addDomino(o.p0.x, o.p0.z, a);
          if (k < 0) { g.undo.pop(); SND.bad(); say('這裡放不下骨牌（太擠或超出桌面）。'); }
          else { g.rot = a; SND.place(); edited(); }
        } else addGadget(o.k, o.p0.x, o.p0.z, a);
      } else if (o.k === 'turn') {
        const k = nearest(o.p0.x, o.p0.z, 0.6);
        if (k >= 0) { pushUndo(); g.items[k].a = (g.items[k].a + Math.PI / 4) % (Math.PI * 2); g.rot = g.items[k].a; refreshMesh(k); SND.place(); edited(); }
      } else if (o.k === 'start') {
        const k = nearest(o.p0.x, o.p0.z, 0.6, it => it.t === 'd' || it.t === 'ball');
        if (k >= 0) { pushUndo(); g.items.forEach(it => { delete it.k; }); g.items[k].k = 1; markStart(); SND.place(); edited(); say('👉 起點設好了！按「▶ 推倒！」就從這裡開始。'); T3.dirty = true; }
        else say('👉 要點在骨牌或球上。');
      }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }
  function refreshMesh(i) {
    if (!T3) return;
    const it = g.items[i];
    if (it._m) T3.world.remove(it._m.outer);
    it._m = makeMesh(it); T3.world.add(it._m.outer);
    markStart(); T3.dirty = true;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-dm]').forEach(b => b.addEventListener('click', () => start(b.dataset.dm)));
      el.querySelectorAll('[data-dm-slot]').forEach(b => b.addEventListener('click', () => start('slot', +b.dataset.dmSlot)));
      el.querySelectorAll('[data-dm-ex]').forEach(b => b.addEventListener('click', () => start('ex', b.dataset.dmEx)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g; },
    hide() { clearTimeout(riseT); dispose3d(); if (g && g.mode !== 'edit') { g.mode = 'edit'; g.rt = null; g.rise = null; } },
    LEVELS,
    _t: {
      makeRt, step, push, simulate, summary, startIndex, line, arc, D, EXAMPLES, pack, unpack, toCode, fromCode, spacingOf, LEVELS,
      game: () => g, start, rise, go, loadStore, saveStore, LS_KEY,
      checkAll() {
        const msgs = [];
        const ok = (c, m) => { if (!c) msgs.push(m); };
        // 1. 一直線 30 顆全部倒
        const a = line([], -10, 0, 6, 0, 1, 0); a.length = 30;
        const r1 = simulate(a); ok(r1.fallen === 30, '直線 30 顆沒有全倒：' + r1.fallen);
        // 2. 中間空太遠就停
        const b = line([], -10, 0, -5, 0, 1, 0); const nb = b.length; line(b, -3, 0, 2, 0, 1, 0);
        const r2 = simulate(b); ok(r2.fallen === nb, '中間空 2 格應該停在前半段：' + r2.fallen + '／' + nb);
        // 3. 每一個範例全部倒，而且用到該有的機關
        const want = { turn: ['bell'], spiral: ['fire'], grow: ['dog'], gadget: ['ball', 'bell', 'pa', 'fire', 'dog'], music: ['bell'], portal2: ['pa', 'fire'] };
        EXAMPLES.forEach(e => {
          const it = e.build(), r = simulate(it);
          ok(r.fallen === r.total, `範例「${e.name}」有骨牌沒倒：${r.fallen}／${r.total}`);
          (want[e.id] || []).forEach(k => ok(r.kindList.indexOf(k) >= 0, `範例「${e.name}」沒有觸發 ${k}`));
        });
        // 4. 倒的方向：從起點往前
        ok(r1.rt.S.every(s => s.d === 1), '直線骨牌應該都往前倒');
        // 5. 作品碼：存了再讀回來一樣
        const ex = EXAMPLES[3].build(), code = toCode(ex, '測試'), back = fromCode(code);
        ok(back && back.items.length === ex.length && back.name === '測試' && JSON.stringify(pack(back.items)) === JSON.stringify(pack(ex)), '作品碼讀回來不一樣');
        ok(fromCode('亂打的') === null && fromCode('DM1:@@@') === null, '亂打的作品碼要讀不出來');
        // 6. 小任務條件
        ok(LEVELS[0].need({ fallen: 20, kinds: 0 }) && !LEVELS[0].need({ fallen: 19, kinds: 0 }) && LEVELS[1].need({ fallen: 10, kinds: 3 }) && !LEVELS[2].need({ fallen: 99, kinds: 5 }), '小任務條件不對');
        // 7. 大骨牌推得倒小骨牌、小推得倒大
        const c = []; line(c, -10, 0, -6, 0, 2, 0); line(c, -5, 0, -2, 0, 0, 1, false); line(c, -1.6, 0, 2, 0, 1, 2, false);
        const r7 = simulate(c); ok(r7.fallen === r7.total, `大中小混合沒有全倒：${r7.fallen}／${r7.total}`);
        // 8. v3.109.0 的 6 個新任務：各擺一個做得到的作品實際推倒，再確認少一點就不算
        const need = (id, items) => LEVELS.find(l => l.id === id).need(simulate(items));
        const ex9 = id => EXAMPLES.find(e => e.id === id).build();
        const mix = line(line(line([], -12, 0, -8, 0, 0, 0), -7.6, 0, -2, 0, 1, 1), -1.1, 0, 8, 0, 2, 2);
        ok(need('dm4', mix) && !need('dm4', c), '大中小接力的條件不對');
        ok(need('dm5', ex9('music')) && !need('dm5', ex9('gadget')), '鈴鐺音樂會的條件不對');
        const snake = rows => { const o = []; for (let k = 0; k < rows; k++) { const z = -9 + k * 3, d = k % 2 ? -1 : 1; line(o, -12 * d, z, 12 * d, z, 1, k, k > 0); if (k < rows - 1) arc(o, 12 * d, z + 1.5, 1.5, -Math.PI / 2, d * Math.PI / 2 - (d < 0 ? Math.PI : 0), 1, k, true); } return o; };
        const s2 = snake(2), s5 = snake(5);
        ok(need('dm6', s2) && !need('dm6', s2.concat([D(0, 9, 0, 1, 0)])) && !need('dm6', a), '一顆都不剩的條件不對');
        ok(need('dm7', ex9('portal2')) && !need('dm7', ex9('gadget')), '雙重傳送門的條件不對');
        ok(need('dm8', ex9('gadget')) && !need('dm8', ex9('portal2')), '機關全明星的條件不對');
        ok(need('dm9', s5) && !need('dm9', s2), '兩百顆大工程的條件不對：' + simulate(s5).fallen);
        this.msgs = msgs;
        return msgs.length === 0;
      }
    }
  };
  window.PuppyDomino = api;
})();
