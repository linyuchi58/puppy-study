// 《汪汪小精靈 學習小伙伴》♞ 西洋棋（v3.98.0，益智挑戰）
// 完整國際規則：王車易位、吃過路兵、小兵升級、逼和、三次重複、50 手、子力不足。
//   第 1 步 規則教室 → 第 2 步 技巧教室 → 第 3 步 練習賽（小兵大戰、讓子賽）→ 第 4 步 跟狗狗正式比賽；另外可以兩個人下
// 畫面和流程在 boardkit.js；這裡只有規則、教室關卡、棋子圖（自己畫的 SVG，不用濾鏡和 url(#…)，iPad 才畫得出來）、狗狗怎麼想。
(function () {
  'use strict';
  // 棋子：1 兵 2 騎士 3 主教 4 城堡 5 皇后 6 國王；正數＝白（你，在下面），負數＝黑（狗狗）
  const LET = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6 };
  const NM = ['', '小兵', '騎士', '主教', '城堡', '皇后', '國王'];
  const TAG = ['', '兵', '騎', '教', '堡', '后', '王'];
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PTS = [0, 1, 3, 3, 5, 9, 0];
  const FULL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
  const sq = s => (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
  const nameSq = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  const own = p => (p > 0 ? 1 : p < 0 ? 2 : 0);

  function fen(str, o) {   // 只用棋盤那一段；其他用 o 給
    const b = [];
    for (const ch of str) { if (ch === '/') continue; if (ch >= '1' && ch <= '8') for (let k = 0; k < +ch; k++) b.push(0); else b.push(LET[ch.toUpperCase()] * (ch === ch.toUpperCase() ? 1 : -1)); }
    return Object.assign({ b, turn: 1, c: 0, ep: -1, half: 0, pg: false }, o || {});
  }
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL8 = DIAG.concat(LINE);
  const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  // 先算好每一格往每個方向的格子，狗狗想得比較快
  const hop = ds => Array.from({ length: 64 }, (_, i) => ds.map(([y, x]) => [(i >> 3) + y, (i & 7) + x]).filter(([r, c]) => r >= 0 && r < 8 && c >= 0 && c < 8).map(([r, c]) => r * 8 + c));
  const ray = ds => Array.from({ length: 64 }, (_, i) => ds.map(([y, x]) => { const o = []; for (let r = (i >> 3) + y, c = (i & 7) + x; r >= 0 && r < 8 && c >= 0 && c < 8; r += y, c += x) o.push(r * 8 + c); return o; }));
  const TK = hop(ALL8), TN = hop(KN), RD = ray(DIAG), RL = ray(LINE);

  function hit(b, i, by) {   // 第 i 格會不會被 by 那一方吃到
    const s = by === 1 ? 1 : -1, r = i >> 3, c = i & 7, pr = r + s;
    if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === s) return true; if (c < 7 && b[pr * 8 + c + 1] === s) return true; }
    for (const t of TN[i]) if (b[t] === 2 * s) return true;
    for (const t of TK[i]) if (b[t] === 6 * s) return true;
    for (const L of RD[i]) for (const t of L) { const p = b[t]; if (p) { if (p === 3 * s || p === 5 * s) return true; break; } }
    for (const L of RL[i]) for (const t of L) { const p = b[t]; if (p) { if (p === 4 * s || p === 5 * s) return true; break; } }
    return false;
  }
  const king = (b, w) => b.indexOf(w === 1 ? 6 : -6);
  function inCheck(st, w) { const k = king(st.b, w); return k >= 0 && hit(st.b, k, 3 - w); }

  // 走法 { f, t, p 升級成, k: ''｜'ep'｜'K' 短易位｜'Q' 長易位 }；pseudo：還沒檢查自己的國王會不會被吃
  function pseudo(st, capsOnly) {
    const b = st.b, w = st.turn, s = w === 1 ? 1 : -1, out = [];
    const add = (f, t) => { const v = b[t] * s; if (v > 0) return false; if (v < 0 || !capsOnly) out.push({ f, t, p: 0, k: '' }); return v === 0; };
    for (let f = 0; f < 64; f++) {
      const p = b[f] * s; if (p <= 0) continue;
      if (p === 1) {
        const c = f & 7, t = f - 8 * s, last = (t >> 3) === (w === 1 ? 0 : 7);
        const put = (to, k) => { if (last) { [5, 2, 4, 3].forEach(q => { if (!capsOnly || q === 5) out.push({ f, t: to, p: q, k: '' }); }); } else out.push({ f, t: to, p: 0, k: k || '' }); };
        if (t < 0 || t > 63) continue;
        if (!b[t] && (!capsOnly || last)) { put(t); if (!capsOnly && (f >> 3) === (w === 1 ? 6 : 1) && !b[t - 8 * s]) out.push({ f, t: t - 8 * s, p: 0, k: '' }); }
        [-1, 1].forEach(d => { if (c + d < 0 || c + d > 7) return; const to = t + d; if (b[to] * s < 0) put(to); else if (to === st.ep && !b[to]) put(to, 'ep'); });
      } else if (p === 2) TN[f].forEach(t => add(f, t));
      else if (p === 6) {
        TK[f].forEach(t => add(f, t));
        if (!capsOnly && st.c && f === (w === 1 ? 60 : 4)) {
          const m = w === 1 ? 1 : 4, foe = 3 - w;
          if ((st.c & m) && b[f + 3] === 4 * s && !b[f + 1] && !b[f + 2] && !hit(b, f, foe) && !hit(b, f + 1, foe) && !hit(b, f + 2, foe)) out.push({ f, t: f + 2, p: 0, k: 'K' });
          if ((st.c & (m * 2)) && b[f - 4] === 4 * s && !b[f - 1] && !b[f - 2] && !b[f - 3] && !hit(b, f, foe) && !hit(b, f - 1, foe) && !hit(b, f - 2, foe)) out.push({ f, t: f - 2, p: 0, k: 'Q' });
        }
      } else {
        if (p !== 4) for (const L of RD[f]) for (const t of L) if (!add(f, t)) break;
        if (p !== 3) for (const L of RL[f]) for (const t of L) if (!add(f, t)) break;
      }
    }
    return out;
  }
  const CR = {}; CR[63] = 1; CR[56] = 2; CR[60] = 3; CR[7] = 4; CR[0] = 8; CR[4] = 12;
  function make(st, m) {   // 直接改 st，回傳還原要用的資料
    const b = st.b, p = b[m.f], s = p > 0 ? 1 : -1, u = { cap: b[m.t], c: st.c, ep: st.ep, half: st.half, p };
    b[m.f] = 0; b[m.t] = m.p ? m.p * s : p;
    if (m.k === 'ep') { u.cap = b[m.t + 8 * s]; b[m.t + 8 * s] = 0; }
    else if (m.k === 'K') { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = 0; }
    else if (m.k === 'Q') { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = 0; }
    if (st.c) st.c &= ~((CR[m.f] || 0) | (CR[m.t] || 0));
    st.ep = (p === s && Math.abs(m.t - m.f) === 16) ? (m.t + m.f) / 2 : -1;
    st.half = (p === s || u.cap) ? 0 : st.half + 1;
    st.turn = 3 - st.turn;
    return u;
  }
  function unmake(st, m, u) {
    const b = st.b, s = u.p > 0 ? 1 : -1;
    st.turn = 3 - st.turn; st.c = u.c; st.ep = u.ep; st.half = u.half;
    b[m.f] = u.p;
    if (m.k === 'ep') { b[m.t] = 0; b[m.t + 8 * s] = u.cap; } else b[m.t] = u.cap;
    if (m.k === 'K') { b[m.t + 1] = b[m.t - 1]; b[m.t - 1] = 0; }
    else if (m.k === 'Q') { b[m.t - 2] = b[m.t + 1]; b[m.t + 1] = 0; }
  }
  const copy = st => Object.assign({}, st, { b: st.b.slice() });
  function play(st, m) { const n = copy(st); make(n, m); return n; }
  function moves(st) {
    const w = st.turn, t = copy(st);
    return pseudo(t).filter(m => { const u = make(t, m), bad = inCheck(t, w); unmake(t, m, u); return !bad; });
  }
  const capOf = (st, m) => (m.k === 'ep' ? 1 : Math.abs(st.b[m.t]));
  const key = st => st.b.join(',') + '|' + st.turn + '|' + st.c + '|' + st.ep;
  function thin(b) { let n = 0; for (const p of b) { const a = Math.abs(p); if (a === 1 || a > 3 && a < 6) return false; if (a === 2 || a === 3) n++; } return n <= 1; }
  function over(st, rep, n) {
    if (st.pg) {   // 小兵大戰：先走到底的贏
      for (let c = 0; c < 8; c++) { if (st.b[c] > 0) return { winner: 1, how: '小兵走到底了' }; if (st.b[56 + c] < 0) return { winner: 2, how: '小兵走到底了' }; }
      if (!st.b.some(p => p < 0)) return { winner: 1, how: '小兵全部被吃光' };
      if (!st.b.some(p => p > 0)) return { winner: 2, how: '小兵全部被吃光' };
      return moves(st).length ? null : { winner: 0, how: '小兵都卡住了' };
    }
    if (!moves(st).length) return inCheck(st, st.turn) ? { winner: 3 - st.turn, how: '將死' } : { winner: 0, how: '逼和：沒有被將軍，可是沒有地方可以走' };
    if (king(st.b, 1) < 0 || king(st.b, 2) < 0) return null;
    if (rep >= 3) return { winner: 0, how: '同一個盤面出現三次' };
    if (st.half >= 100) return { winner: 0, how: '50 手都沒有吃子也沒有動兵' };
    if (thin(st.b)) return { winner: 0, how: '剩下的棋子太少，誰都沒辦法將死' };
    if (n >= 400) return { winner: 0, how: '下太久了' };
    return null;
  }

  // ── 狗狗怎麼想 ──
  // 位置分：中間比較好、兵往前比較好、國王開局躲旁邊、殘局走中間
  const CEN = Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7; return 6 - (Math.abs(r - 3.5) + Math.abs(c - 3.5)); });
  function evalW(st) {   // 白方的分數
    const b = st.b; let v = 0, big = 0, mw = 0, mb = 0;
    for (let i = 0; i < 64; i++) { const a = Math.abs(b[i]); if (a > 1 && a < 6) { big += VAL[a]; if (b[i] > 0) mw += VAL[a]; else mb += VAL[a]; } }
    const end = big < 2600;
    let kw = -1, kb = -1;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const w = p > 0, a = w ? p : -p, r = w ? i >> 3 : 7 - (i >> 3), c = i & 7, cen = CEN[i];   // r：0＝對方底線
      let x = VAL[a];
      if (a === 1) { const f = 6 - r; x += st.pg ? f * f * 14 : (end ? f * 12 : f * 4) + (c > 1 && c < 6 && r < 5 ? 14 : 0) + (r === 6 && (c === 3 || c === 4) ? -16 : 0); }
      else if (a === 2) x += cen * 9 - (r === 7 ? 12 : 0);
      else if (a === 3) x += cen * 5 - (r === 7 ? 12 : 0);
      else if (a === 4) x += (r === 1 ? 20 : 0) + (r === 7 && (c === 3 || c === 4) ? 8 : 0);
      else if (a === 5) x += cen * 2;
      else { if (w) kw = i; else kb = i; x += end ? cen * 8 : (r === 7 ? (c > 5 || c < 3 ? 32 : 0) : -28); }
      v += w ? x : -x;
    }
    // 大優勢時：把對方國王趕到邊邊、自己的國王靠過去（才會將死）
    if (kw >= 0 && kb >= 0 && end && Math.abs(mw - mb) >= 400) {
      const near = 14 - Math.abs((kw >> 3) - (kb >> 3)) - Math.abs((kw & 7) - (kb & 7));
      if (mw > mb) v += near * 6 - CEN[kb] * 14; else v -= near * 6 - CEN[kw] * 14;
    }
    return v;
  }
  const MATE = 100000;
  let nodes = 0, stopAt = 0, stopped = false;
  function order(st, ms, first) { for (const m of ms) { const cap = capOf(st, m); m.o = (cap ? VAL[cap] * 10 - Math.abs(st.b[m.f]) + 5000 : 0) + (m.p ? VAL[m.p] * 8 : 0) + (first && m.f === first.f && m.t === first.t && m.p === first.p ? 1e6 : 0); } return ms.sort((x, y) => y.o - x.o); }
  function pgEnd(st, ply) {   // 小兵大戰的輸贏（從現在要走的人看）
    for (let c = 0; c < 8; c++) if (st.b[c] > 0 || st.b[56 + c] < 0) return -MATE + ply;
    return 0;
  }
  function quiet(st, al, be, d) {
    nodes++;
    const s = st.turn === 1 ? 1 : -1, v0 = evalW(st) * s;
    if (v0 >= be || d <= 0) return v0;
    if (v0 > al) al = v0;
    const w = st.turn;
    for (const m of order(st, pseudo(st, true))) {
      const u = make(st, m);
      if (inCheck(st, w)) { unmake(st, m, u); continue; }
      const v = -quiet(st, -be, -al, d - 1);
      unmake(st, m, u);
      if (v >= be) return v;
      if (v > al) al = v;
    }
    return al;
  }
  function search(st, d, al, be, ply) {
    if ((++nodes & 511) === 0 && stopAt && Date.now() > stopAt) stopped = true;
    if (stopped) return 0;
    if (st.pg) { const e = pgEnd(st, ply); if (e) return e; }
    const w = st.turn, chk = !st.pg && inCheck(st, w);
    if (st.half >= 100) return 0;
    if (chk && ply < 12) d++;                              // 被將軍多想一步
    if (d <= 0) return quiet(st, al, be, 6);
    let any = false, best = -MATE * 2;
    for (const m of order(st, pseudo(st))) {
      const u = make(st, m);
      if (inCheck(st, w)) { unmake(st, m, u); continue; }
      any = true;
      const v = -search(st, d - 1, -be, -al, ply + 1);
      unmake(st, m, u);
      if (stopped) return 0;
      if (v > best) best = v;
      if (v > al) al = v;
      if (al >= be) break;
    }
    return any ? best : chk ? -MATE + ply : 0;
  }
  // k：easy 常常粗心｜normal 想 2 步｜hard 時間內想越多步越好｜hint 給學生的提示（想 3 步，不亂走）
  function ai(st0, k, seen) {
    const st = copy(st0); let ms = moves(st);
    if (!ms.length) return null;
    const rnd = n => (Math.random() - 0.5) * n;
    if (k === 'easy') {
      const s = st.turn === 1 ? 1 : -1;
      if (Math.random() < 0.3) return ms[Math.floor(Math.random() * ms.length)];
      const base = evalW(st) * s;
      return ms.map(m => { const cap = capOf(st, m), u = make(st, m); let v = evalW(st) * s - base + Math.random() * 130; unmake(st, m, u); if (cap && Math.random() < 0.4) v -= VAL[cap] * 0.8; return { m, v }; }).sort((x, y) => y.v - x.v)[0].m;
    }
    const seenN = m => { if (!seen) return 0; const u = make(st, m), n = seen[key(st)] || 0; unmake(st, m, u); return n; };
    const rep = ms.map(seenN); const repOf = new Map(ms.map((m, i) => [m, rep[i]]));
    const run = (d, noise) => {
      const out = []; let al = -MATE * 2;
      for (const m of ms) {
        const u = make(st, m), n = repOf.get(m);
        let v = n >= 2 ? 0 : -search(st, d - 1, -MATE * 2, noise ? MATE * 2 : -al, 1);
        unmake(st, m, u);
        if (stopped) return null;
        if (n === 1) v -= 40;
        v += noise ? rnd(noise) : 0;
        if (v > al) al = v;
        out.push({ m, v });
      }
      return out.sort((x, y) => y.v - x.v);
    };
    nodes = 0; stopped = false; stopAt = 0;
    if (k === 'normal') return run(2, 70)[0].m;
    order(st, ms);
    let r = run(2, k === 'hint' ? 0 : 10), best = r[0].m;
    stopAt = Date.now() + (k === 'hint' ? 900 : 1300);
    for (let d = 3; d <= (k === 'hint' ? 4 : 7); d++) {
      if (r[0].v > MATE / 2) break;                         // 已經看到將死
      ms = r.map(x => x.m);
      const q = run(d, 0); if (!q) break;
      r = q; best = r[0].m;
    }
    stopAt = 0; stopped = false;
    return best;
  }

  // ── 說明用的小幫手 ──
  // 哪些棋子會白白被吃：沒有保護、或被比較便宜的棋子吃（回傳最貴的那一格）
  function danger(st, w) {
    const b = st.b, foe = 3 - w; let bi = -1, bv = 0;
    const t = copy(st); t.turn = foe; t.ep = -1;
    const caps = pseudo(t, true).filter(m => { const u = make(t, m), bad = inCheck(t, foe); unmake(t, m, u); return !bad; });
    for (const m of caps) {
      const a = Math.abs(b[m.t]); if (!a || a === 6) continue;
      const u = make(t, m), back = pseudo(t, true).some(x => { if (x.t !== m.t) return false; const y = make(t, x), bad = inCheck(t, w); unmake(t, x, y); return !bad; }); unmake(t, m, u);
      const lose = VAL[a] - (back ? VAL[Math.abs(b[m.f])] : 0);
      if (lose > 60 && lose > bv) { bv = lose; bi = m.t; }
    }
    return bi;
  }
  const P = (st, i) => NM[Math.abs(st.b[i])];
  function moveText(st, m, s2) {
    if (m.k === 'K' || m.k === 'Q') return '做了<b>王車易位</b>。';
    const c = capOf(st, m), who = st.turn === 1 ? '狗狗的' : '你的';
    return `走了<b>${P(st, m.f)}</b>${c ? `，吃掉${who}<b>${NM[c]}</b>！` : '。'}${m.p ? `升級成<b>${NM[m.p]}</b>！` : ''}`;
  }
  function whyMove(st, m) {   // 提示時說「為什麼」
    const s2 = play(st, m), c = capOf(st, m), w = st.turn, ov = over(s2, 0, 0);
    if (ov && ov.winner === w) return st.pg ? '小兵走到底就贏了！' : '這樣就<b>將死</b>了！';
    const why = [], d0 = danger(st, w);
    if (inCheck(st, w)) why.push('先解除將軍');
    if (m.p) why.push('小兵升級');
    if (c) why.push(`可以吃掉${NM[c]}（${PTS[c]} 分）`);
    if (m.k === 'K' || m.k === 'Q') why.push('讓國王躲到安全的地方，城堡也出來了');
    if (inCheck(s2, 3 - w)) why.push('可以將軍');
    if (d0 >= 0 && !c && danger(s2, w) < 0) why.push(d0 === m.f ? `這顆${P(st, d0)}本來會被吃掉` : `可以保護${P(st, d0)}`);
    const t = danger(s2, 3 - w); if (!why.length && t >= 0) why.push(`下一步可以攻擊${P(s2, t)}`);
    const a = Math.abs(st.b[m.f]);
    if (!why.length && (a === 2 || a === 3) && (m.f >> 3) === (w === 1 ? 7 : 0)) why.push('把還在家裡的棋子走出來');
    if (!why.length && a === 1) why.push([3, 4].indexOf(m.t & 7) >= 0 ? '小兵站到中間，後面的棋子才出得來' : '小兵往前佔位置');
    return why.length ? why.join('，') + '。' : '這樣棋子會站到更有用的位置。';
  }
  function whyNot(st, f, t) {
    const b = st.b, a = Math.abs(b[f]), w = st.turn, s = w === 1 ? 1 : -1;
    const dr = (t >> 3) - (f >> 3), dc = (t & 7) - (f & 7), ar = Math.abs(dr), ac = Math.abs(dc);
    if (pseudo(st).some(m => m.f === f && m.t === t)) return inCheck(st, w) ? '你正在被將軍，這樣走國王還是會被吃掉。要<b>逃走、擋住，或吃掉</b>將軍的棋子。' : '不行喔！這樣走完，你的國王會被吃掉。';
    if (a === 1) {
      if (dr * s > 0) return '小兵不能後退喔！';
      if (!dc) return b[f - 8 * s] ? '小兵前面有棋子擋住了。小兵<b>直走不能吃子</b>，要吃斜前方的。' : ar === 2 ? '小兵只有<b>第一次走</b>才可以走兩格。' : '小兵一次只能往前走一格。';
      if (ac === 1 && dr * s === -1) return '小兵<b>斜斜走只有吃子才可以</b>，那裡沒有對方的棋子。';
      return '小兵往前直走一格；吃子的時候吃斜前方一格。';
    }
    if (a === 2) return '騎士走 <b>L 形</b>：先直走 2 格，再轉彎走 1 格。';
    if (a === 6) return (ac === 2 && !dr) ? '現在不能王車易位：國王和城堡要都沒動過、中間沒有棋子，而且國王不能被將軍、也不能經過會被吃的格子。' : '國王一次只能走 1 格（四面八方都可以）。';
    const line = !dr || !dc, dg = ar === ac;
    if (a === 4 && !line) return '城堡只能走<b>直線</b>（前後左右）。';
    if (a === 3 && !dg) return '主教只能走<b>斜線</b>。';
    if (a === 5 && !line && !dg) return '皇后可以走直線和斜線，但是不能走 L 形。';
    return `${NM[a]}不能跳過棋子喔！只有騎士會跳。`;
  }

  // ── 📘 規則教室 ──
  // goal：eat（吃掉這些格子）｜eatk（吃掉某一種黑棋）｜reach（走到星星）｜check｜mate｜promo｜castle｜ep｜safe（沒有棋子會白白被吃）｜any
  const RULES = [
    { title: '認識棋盤', info: true, fen: FULL,
      text: ['西洋棋（國際象棋）有<b>白、黑</b>兩邊，你是<b>白色</b>（下面），狗狗是<b>黑色</b>（上面）。<b>白色先走</b>，一人走一步。', '每一邊有 16 顆：<b>國王、皇后</b>各 1 顆，<b>城堡、主教、騎士</b>各 2 顆，<b>小兵</b> 8 顆。走到對方棋子的格子上，就是把它<b>吃掉</b>。', '目標：把對方的國王<b>「將死」</b>（下一步就要被吃掉，而且怎麼樣都逃不掉）！'] },
    { title: '城堡走直線', limit: 3, goal: 'eat', eat: ['a6', 'f6', 'f2'], fen: '8/8/p4p2/8/8/8/5p2/R7',
      text: ['🏰 <b>城堡</b>走<b>直線</b>，前後左右都可以，走幾格都行，但是<b>不能跳過棋子</b>。', '點一下城堡，會出現可以走的點；<b>紅圈</b>是可以吃的棋子。用 <b>3 步</b>吃掉 3 顆黑兵。'] },
    { title: '主教走斜線', limit: 3, goal: 'eat', eat: ['g5', 'e7', 'b4'], fen: '8/4p3/8/6p1/1p6/8/8/2B5',
      text: ['<b>主教</b>走<b>斜線</b>，走幾格都行，也不能跳過棋子。', '發現了嗎？主教站在深色格，就<b>永遠都在深色格</b>。用 <b>3 步</b>吃掉 3 顆黑兵。'] },
    { title: '皇后最厲害', limit: 3, goal: 'eat', eat: ['d5', 'g8', 'g3'], fen: '6n1/8/8/3p4/8/6p1/8/3Q4',
      text: ['👑 <b>皇后</b>＝城堡＋主教：<b>直線、斜線都可以走</b>，是最厲害的棋子！', '用 <b>3 步</b>吃掉 3 顆黑棋。（想一想要先吃哪一顆）'] },
    { title: '騎士會跳', limit: 3, goal: 'eat', eat: ['c3', 'e4', 'f6'], fen: '8/8/5p2/8/4p3/2p5/PPPP4/1N6',
      text: ['🐴 <b>騎士</b>走 <b>L 形</b>：直走 2 格，再轉彎走 1 格。', '騎士是<b>唯一可以跳過別人</b>的棋子！前面被小兵擋住也沒關係。用 <b>3 步</b>吃掉 3 顆黑兵。'] },
    { title: '國王走一格', limit: 3, goal: 'reach', to: ['d4'], who: 6, fen: '4r1k1/8/8/8/8/8/3P4/3K4',
      text: ['<b>國王</b>往四面八方都可以走，但是一次只能走 <b>1 格</b>。', '國王<b>不可以走到會被吃掉的地方</b>！黑城堡看著 e 那一整排，所以那一排不能走。用 <b>3 步</b>走到 ⭐。'] },
    { title: '小兵直走、斜吃', limit: 2, goal: 'eat', eat: ['d5'], fen: '8/8/8/3pp3/8/8/4P3/8',
      text: ['<b>小兵</b>只能<b>往前走 1 格</b>，不能後退；<b>第一次走</b>可以選擇走 2 格。', '小兵很特別：<b>走路走直的，吃子吃斜前方</b>。用 <b>2 步</b>吃掉 d5 的黑兵。'] },
    { title: '小兵升級', limit: 2, goal: 'promo', fen: '8/8/1P6/8/8/8/8/8',
      win: '小兵走到最後一排就能升級，通常會選最厲害的<b>皇后</b>。所以小兵也很重要喔！',
      text: ['小兵走到<b>最後一排</b>，可以<b>升級</b>成皇后、城堡、主教或騎士！', '用 <b>2 步</b>讓小兵走到底，再選要變成什麼。'] },
    { title: '將軍！', limit: 1, goal: 'check', fen: '4k3/3p1p2/8/8/8/8/5PPP/R5K1',
      text: ['下一步可以吃掉對方的國王，叫做<b>「將軍」</b>（英文 check）。', '走 <b>1 步</b>，用城堡把黑國王將軍。'] },
    { title: '被將軍怎麼辦', limit: 1, goal: 'any', any: true, fen: '4r1k1/5ppp/8/1B6/8/8/3P1P2/3QK1N1',
      win: (st, m) => `你用的是<b>「${capOf(st, m) ? '吃掉' : Math.abs(st.b[m.f]) === 6 ? '逃走' : '擋住'}」</b>！三個方法是：逃走、擋住、吃掉。按「再玩一次這關」，試試看別的方法。`,
      text: ['你的國王被黑城堡將軍了！被將軍就<b>一定要馬上解決</b>，有 3 個方法：', '① <b>逃走</b>：國王走到安全的格子　② <b>擋住</b>：放一顆棋子在中間　③ <b>吃掉</b>將軍的棋子。', '選一個方法解決它！（3 個方法這裡都做得到）'] },
    { title: '將死就贏了', limit: 1, goal: 'mate', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1',
      win: '這叫<b>「底線殺」</b>：國王被自己的小兵擋住，逃不出來。',
      text: ['被將軍，而且<b>逃走、擋住、吃掉都做不到</b>，就是<b>「將死」</b>（checkmate），比賽結束！', '黑國王被自己的 3 顆小兵擋住了。走 <b>1 步</b>把它將死！'] },
    { title: '小心變平手', limit: 1, goal: 'mate', fen: '7k/8/5K2/6Q1/8/8/8/8',
      bad: (st, m, s2) => { const o = over(s2); return o && !o.winner ? '😱 變成<b>「逼和」</b>了！黑國王沒有被將軍，可是沒有地方可以走，這樣算<b>平手</b>。' : '還沒有將死喔。'; },
      win: '快贏的時候，走之前要看一下：對方還有地方可以走嗎？',
      text: ['如果對方<b>沒有被將軍，可是沒有任何地方可以走</b>，叫<b>「逼和」</b>，算<b>平手</b>！快贏的時候最容易不小心。', '走 <b>1 步</b>把黑國王<b>將死</b>，不要變成平手。'] },
    { title: '王車易位', limit: 1, goal: 'castle', c: 1, fen: '4k3/8/8/8/8/8/5PPP/4K2R',
      win: '國王躲進角落、城堡也走出來了，一步做兩件事！',
      text: ['特別的一步：<b>國王往城堡走 2 格</b>，城堡跳到國王另一邊，叫<b>「王車易位」</b>，國王會變安全。', '條件：國王和那個城堡都<b>還沒動過</b>、中間沒有棋子、國王沒有被將軍、經過的格子不會被吃。', '點國王，再點往右 2 格的地方。'] },
    { title: '吃過路兵', limit: 1, goal: 'ep', ep: 'd6', last: ['d7', 'd5'], fen: '4k3/8/8/3pP3/8/8/8/4K3',
      win: '這是最少見的規則，只能<b>馬上</b>吃，下一步就不行了。',
      text: ['黑兵剛剛<b>一次走 2 格</b>，跑到你的小兵旁邊，想偷偷溜過去！', '這時候你可以<b>馬上</b>斜走到它後面，把它吃掉，叫<b>「吃過路兵」</b>。用白兵試試看。'] }
  ];
  // ── 🎯 技巧教室 ──（foe：狗狗會回手）
  const SKILLS = [
    { title: '棋子值幾分', limit: 1, goal: 'eatk', kind: 5, fen: '6k1/5ppp/5r2/2p3q1/4N3/8/5PPP/6K1',
      bad: (st, m) => (capOf(st, m) ? `吃到${NM[capOf(st, m)]}（${PTS[capOf(st, m)]} 分），可是有更值錢的！` : '這一步可以吃子喔，看看紅圈。'),
      text: ['每種棋子的價值：<b>小兵 1 分、騎士 3 分、主教 3 分、城堡 5 分、皇后 9 分</b>。國王不能丟，所以沒有分數。', '你的騎士可以吃好幾顆黑棋，吃<b>最值錢</b>的那一顆！'] },
    { title: '吃之前先看保護', limit: 1, goal: 'eat', eat: ['a7'], fen: '6k1/b4ppp/8/4p3/R2n4/8/5PPP/6K1',
      bad: (st, m) => (capOf(st, m) ? '吃了騎士，可是 e5 的小兵會<b>馬上把你的城堡吃回去</b>：用 5 分換 3 分，虧了！' : '這一步可以吃子喔。'),
      win: '主教沒有人保護，白白吃到 3 分！',
      text: ['吃子之前先問：<b>「那顆棋子有沒有人保護？」</b>有人保護，你吃完會被吃回去。', '城堡可以吃 a7 的主教，也可以吃 d4 的騎士。哪一顆<b>沒有人保護</b>？'] },
    { title: '救救我的棋子', limit: 1, goal: 'safe', fen: '6k1/5ppp/8/2p5/3Q4/8/5PPP/6K1',
      bad: () => '你的皇后還是會被吃掉喔！',
      text: ['每次狗狗走完，都要先看：<b>「牠要吃我哪一顆？」</b>', '黑兵下一步就要吃你的皇后了！把皇后走到<b>安全</b>的地方（能順便吃子更好）。'] },
    { title: '開局三件事', limit: 3, goal: 'castle', c: 15, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR',
      win: '這樣開局很棒：中間有小兵、騎士主教都出來了、國王也安全了！',
      text: ['開局記得三件事：① <b>小兵佔中間</b>　② <b>騎士、主教先出來</b>　③ <b>王車易位</b>，讓國王躲好。', '中間的小兵已經走好了。這次狗狗先不動，用 <b>3 步</b>完成王車易位（先把國王和城堡中間的騎士、主教走開）。'] },
    { title: '捉雙：一次攻擊兩個', limit: 2, goal: 'eatk', kind: 5, foe: true, fen: 'q3k3/5ppp/8/3N4/8/8/5PPP/6K1',
      win: '國王一定要先逃，皇后就來不及跑了！',
      text: ['<b>捉雙</b>：一顆棋子<b>同時攻擊兩顆</b>，對方只能救一顆！騎士最會捉雙。', '第 1 步用騎士<b>同時攻擊國王和皇后</b>，第 2 步吃掉皇后。（狗狗會回手喔）'] },
    { title: '牽制：讓它不敢動', limit: 2, goal: 'eatk', kind: 5, foe: true, fen: '4k3/3p1p2/4q3/8/8/8/3P1PPP/R4K2',
      win: '皇后後面就是國王，它不能離開這條線，跑不掉了。',
      text: ['<b>牽制</b>：對方的棋子後面是國王，它<b>一離開國王就會被吃</b>，所以動不了。', '黑皇后和黑國王排在同一條直線上。第 1 步把城堡走到<b>那一條線</b>，第 2 步吃掉皇后！'] },
    { title: '串打：前面閃開吃後面', limit: 2, goal: 'eatk', kind: 5, foe: true, fen: '4q3/8/8/4k3/8/8/5PPP/R5K1',
      win: '國王閃開，後面的皇后就露出來了！',
      text: ['<b>串打</b>：像串燒一樣！前面是國王、後面是皇后，將軍以後<b>國王一定要閃開</b>，後面的就會被吃。', '第 1 步用城堡將軍，第 2 步吃掉皇后。'] },
    { title: '底線殺', limit: 2, goal: 'mate', foe: true, fen: 'r2r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1',
      win: '兩顆棋子排在同一條線上幫忙，前面的吃掉，後面的補上。',
      text: ['還記得「底線殺」嗎？這次黑國王有<b>兩個城堡在守底線</b>。', '你的皇后和城堡排在同一條線上，互相幫忙。用 <b>2 步</b>將死！（第一步吃子就將軍）'] },
    { title: '兩個城堡爬樓梯', limit: 2, goal: 'mate', foe: true, fen: '8/4k3/R7/8/8/8/6PP/1R4K1',
      win: '兩個城堡輪流往前，像爬樓梯，國王就被趕到底線了。記住這一招，贏棋很好用！',
      text: ['快贏的時候要會<b>「收尾」</b>。兩個城堡輪流往前，一個<b>守住一排</b>，另一個<b>將軍</b>，把國王一排一排趕到底。', 'a6 的城堡已經守住第 6 排了。用 <b>2 步</b>將死！'] },
    { title: '皇后和國王合作', limit: 2, goal: 'mate', foe: true, fen: '7k/8/8/6K1/8/8/8/1Q6',
      win: '只剩皇后也能贏：國王走過去保護皇后，皇后靠到黑國王旁邊將死。',
      text: ['只剩一個皇后也能贏！但是皇后<b>自己一個做不到</b>，要<b>國王走過去幫忙</b>。', '用 <b>2 步</b>將死。小心不要變成「逼和」喔！'] },
    { title: '小撇步', info: true, fen: FULL,
      text: ['每走一步之前，問自己 3 個問題：', '① 👀 <b>狗狗剛剛那一步想做什麼？</b>牠要吃我哪一顆？', '② 🍖 <b>我可以吃什麼？可以將軍嗎？</b>那顆有沒有人保護？', '③ 🛡️ <b>我走到那裡，會不會被吃掉？</b>', '卡住的時候按「<b>💡 教我一步</b>」，會告訴你為什麼這樣走。去練習賽吧！'] }
  ];
  function lessonInit(L) { return fen(L.fen, { c: L.c || 0, ep: L.ep ? sq(L.ep) : -1 }); }
  function lessonOk(st, L, m, before) {
    switch (L.goal) {
      case 'eat': return L.eat.every(s => st.b[sq(s)] >= 0);
      case 'eatk': return !st.b.some(p => p === -L.kind);
      case 'reach': return L.to.some(s => st.b[sq(s)] === L.who);
      case 'promo': return !!m.p;
      case 'castle': return m.k === 'K' || m.k === 'Q';
      case 'ep': return m.k === 'ep';
      case 'check': return inCheck(st, 2);
      case 'mate': { const o = over(st); return !!o && o.winner === 1; }
      case 'safe': return danger(st, 1) < 0;
      case 'any': return true;
    }
    return false;
  }
  function lessonWhy(before, m, st, L) {
    if (L.goal === 'mate') { const o = over(st); if (o && !o.winner) return '😱 變成<b>「逼和」</b>了，這樣算平手！'; return inCheck(st, 2) ? '有將軍，可是黑國王還逃得掉。' : '這一步沒有將軍喔。'; }
    if (L.goal === 'check') return '這一步沒有將軍到黑國王。';
    return '';
  }

  // ── 棋子圖 ──（自己畫的簡單造型；100×100 座標，中心 0,0）
  const BASE = '<path d="M-27 40h54q5 0 5-6 0-8-10-9h-44q-10 1-10 9 0 6 5 6z"/>';
  const SHAPE = ['',
    '<path d="M-9-6Q-7 14-18 26H18Q7 14 9-6z"/><circle cy="-15" r="14"/>' + BASE,
    '<path d="M-17 27Q-17 12-3 3Q-10 6-17 11Q-25 14-29 6Q-30 0-24-7L-13-22L-12-37L-1-29Q23-24 24 4Q24 17 19 27z"/><circle class="e" cx="-9" cy="-14" r="3"/><path class="l" d="M7-25Q17-14 15 6"/>' + BASE,
    '<path d="M-12 26Q-7 16-10 10Q-21 0-13-13Q-8-22 0-32Q8-22 13-13Q21 0 10 10Q7 16 12 26z"/><circle cy="-37" r="5.5"/><path class="l" d="M2-19L9-8"/><path class="l" d="M-11 11H11"/>' + BASE,
    '<path d="M-23-35h11v8h7v-8h10v8h7v-8h11v18l-7 6 3 37h-38l3-37-7-6z"/><path class="l" d="M-15-11H15"/>' + BASE,
    '<path d="M-19 26L-29-18L-15-4L-11-29L0-7L11-29L15-4L29-18L19 26z"/><circle cx="-30" cy="-22" r="5"/><circle cx="-11" cy="-34" r="5"/><circle cx="11" cy="-34" r="5"/><circle cx="30" cy="-22" r="5"/><path class="l" d="M-20 15Q0 9 20 15"/>' + BASE,
    '<path d="M-4-44h8v7h7v7h-7v8h-8v-8h-7v-7h7z"/><path d="M-17 26Q-31 8-27-6Q-22-19-9-16Q-3-14 0-8Q3-14 9-16Q22-19 27-6Q31 8 17 26z"/><path class="l" d="M-20 15Q0 8 20 15"/>' + BASE];
  let tags = true;
  try { tags = localStorage.getItem('puppy_cs_tags') !== '0'; } catch (e) { /* 忽略 */ }
  function pieceSvg(p, i, sel, ghost) {
    const a = Math.abs(p);
    return `<g class="cs-pc ${p > 0 ? 'w' : 'b'}${sel ? ' sel' : ''}" transform="translate(${(i & 7) + 0.5},${(i >> 3) + 0.5})"><g transform="scale(.0098)${tags ? ' translate(0,-3)' : ''}">${SHAPE[a]}</g>${tags ? `<circle class="cs-tb" cx="0.33" cy="0.31" r="0.15"/><text class="cs-tag" x="0.33" y="0.315">${TAG[a]}</text>` : ''}</g>`;
  }
  let SQ = '';
  for (let i = 0; i < 64; i++) SQ += `<rect class="${((i >> 3) + (i & 7)) % 2 ? 'cs-d' : 'cs-l'}" x="${i & 7}" y="${i >> 3}" width="1.01" height="1.01"/>`;
  for (let k = 0; k < 8; k++) SQ += `<text class="cs-co" x="${k + 0.5}" y="8.27">${'abcdefgh'[k]}</text><text class="cs-co" x="-0.25" y="${k + 0.52}">${8 - k}</text>`;
  function draw(st, o) {
    const x = i => i & 7, y = i => i >> 3, out = ['<rect class="cs-bg" x="-0.5" y="-0.35" width="8.85" height="8.85" rx="0.3"/>', SQ];
    const box = (i, c) => out.push(`<rect class="${c}" x="${x(i)}" y="${y(i)}" width="1" height="1"/>`);
    const L = o.L, last = o.last || (L && L.last ? { f: sq(L.last[0]), t: sq(L.last[1]) } : null);
    if (last) { box(last.f, 'cs-last'); box(last.t, 'cs-last'); }
    if (o.sel >= 0) box(o.sel, 'cs-sel');
    if (!L || king(st.b, 1) >= 0 || king(st.b, 2) >= 0) [1, 2].forEach(w => { if (!st.pg && inCheck(st, w)) box(king(st.b, w), 'cs-chk'); });
    if (L && L.to) L.to.forEach(s => { const i = sq(s); out.push(`<text class="cs-star" x="${x(i) + 0.5}" y="${y(i) + 0.52}">⭐</text>`); });
    st.b.forEach((p, i) => { if (p) out.push(pieceSvg(p, i, i === o.sel)); });
    if (o.sel >= 0 && o.mine) { const done = {}; moves(st).forEach(m => { if (m.f !== o.sel || done[m.t]) return; done[m.t] = 1; out.push(capOf(st, m) ? `<circle class="xq-eat" cx="${x(m.t) + 0.5}" cy="${y(m.t) + 0.5}" r="0.44"/>` : `<circle class="xq-dot" cx="${x(m.t) + 0.5}" cy="${y(m.t) + 0.5}" r="0.15"/>`); }); }
    if (o.hint) out.push(`<circle class="xq-hint" cx="${x(o.hint.t) + 0.5}" cy="${y(o.hint.t) + 0.5}" r="0.45"/>`);
    return out.join('');
  }
  function info(st, hist, lv) {
    if (st.pg) return '';
    const got = [[], []];
    hist.forEach(h => { const c = capOf(h.st, h.m); if (c) got[h.st.turn - 1].push(c); });
    const side = [0, 0]; st.b.forEach(p => { if (p) side[p > 0 ? 0 : 1] += PTS[Math.abs(p)]; });
    const f = a => a.sort((x, y) => y - x).map(c => TAG[c]).join(' ') || '—', d = side[0] - side[1];
    return `<span>${lv ? '你' : '白方'}吃到：<b>${f(got[0])}</b></span><span>${lv ? '狗狗' : '黑方'}吃到：<b>${f(got[1])}</b></span><span class="bk-lead">${!d ? '棋子分數一樣' : `${d > 0 ? (lv ? '你' : '白方') : (lv ? '狗狗' : '黑方')}多 ${Math.abs(d)} 分`}</span>`;
  }

  function tap(st, sel, i, mode) {
    const b = st.b, w = st.turn, ms = moves(st);
    if (sel >= 0) {
      const to = ms.filter(m => m.f === sel && m.t === i);
      if (to.length > 1) return { pick: to.map(m => ({ move: m, label: NM[m.p] })) };
      if (to.length) return { move: to[0] };
    }
    if (own(b[i]) === w) {
      if (sel === i) return { sel: -1 };
      const r = { sel: i };
      if (!ms.some(m => m.f === i)) r.msg = inCheck(st, w) ? `你被將軍了，走這顆${NM[Math.abs(b[i])]}幫不上忙，換一顆試試。` : pseudo(st).some(m => m.f === i) ? `這顆${NM[Math.abs(b[i])]}現在不能動：一動，國王就會被吃掉！` : `這顆${NM[Math.abs(b[i])]}被擋住了，走不動，換一顆試試。`;
      return r;
    }
    if (sel < 0) return { msg: b[i] ? (mode === 'two' ? `現在輪到${side(w)}喔。` : '那是狗狗的黑棋，點你自己的白色棋子。') : '先點一顆自己的棋子，再點要走去的地方。' };
    return { sel, msg: whyNot(st, sel, i) };
  }
  const side = w => (w === 1 ? '⬜ 白方' : '⬛ 黑方');

  const S = {
    id: 'cs', ico: '♞', name: '西洋棋', viewBox: '-0.55 -0.4 8.95 8.95',
    intro: '全世界最多人下的棋！你是<b>白色</b>、先走，把狗狗的<b>國王「將死」</b>就贏了。<b>完全不會也沒關係</b>：從第 1 步開始，一種棋子一關，慢慢學就會。',
    pracNote: '一關比一關難，前面學的都用得到',
    PARTS: [
      { key: 'r', ico: '📘', name: '規則教室', sub: '每種棋子怎麼走、怎麼樣算贏', lessons: RULES, lv: { id: 'cst', name: '西洋棋規則教室', stars: 3, xp: 8, per: 1 } },
      { key: 's', ico: '🎯', name: '技巧教室', sub: '高手的招式：捉雙、牽制、串打、收尾', lessons: SKILLS, lv: { id: 'css', name: '西洋棋技巧教室', stars: 4, xp: 10, per: 1 } }
    ],
    PRACTICE: [
      { id: 'csp1', key: 'easy', name: '西洋棋練習賽 1：小兵大戰', short: '小兵大戰', stars: 1, xp: 4, per: 1, desc: '只有小兵！先走到最後一排就贏', fen: '8/pppppppp/8/8/8/8/PPPPPPPP/8', pg: true },
      { id: 'csp2', key: 'easy', name: '西洋棋練習賽 2：狗狗沒有皇后和城堡', short: '狗狗沒有皇后和城堡', stars: 1, xp: 5, per: 1, desc: '練習用皇后和城堡把國王將死', fen: '1nb1kbn1/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', c: 3 },
      { id: 'csp3', key: 'easy', name: '西洋棋練習賽 3：狗狗沒有皇后', short: '狗狗沒有皇后', stars: 1, xp: 5, per: 1, desc: '狗狗有城堡了，小心底線', fen: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', c: 15 },
      { id: 'csp4', key: 'normal', name: '西洋棋練習賽 4：狗狗少一個城堡', short: '狗狗少一個城堡，但是變聰明了', stars: 2, xp: 7, per: 1, desc: '狗狗會想 2 步，準備好就能正式比賽', fen: '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', c: 7 }
    ],
    LEVELS: [
      { id: 'cs1', key: 'easy', name: '西洋棋（簡單）', short: '簡單', stars: 2, xp: 6, per: 2, desc: '狗狗剛學會，常常粗心' },
      { id: 'cs2', key: 'normal', name: '西洋棋（普通）', short: '普通', stars: 5, xp: 14, per: 2, desc: '會吃子、也會保護自己' },
      { id: 'cs3', key: 'hard', name: '西洋棋（困難）', short: '困難', stars: 10, xp: 24, per: 1, desc: '會想好幾步，很厲害' }
    ],
    init(lv) { return lv && lv.fen ? fen(lv.fen, { c: lv.c || 0, pg: !!lv.pg }) : fen(FULL, { c: 15 }); },
    lessonInit, lessonOk, lessonWhy, moves, play, over, key, ai, draw, info, tap, side, moveText,
    skip(st) { const n = copy(st); if (n.turn === 2) { n.turn = 1; n.ep = -1; } return n; },
    selOf: m => m.f,
    hit(x, y) { const c = Math.floor(x), r = Math.floor(y); return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1; },
    alarm: st => !st.pg && inCheck(st, st.turn),
    flash: st => (!st.pg && inCheck(st, st.turn) ? '將軍！' : ''),
    turnText(st, sel, mode) {
      const chk = !st.pg && inCheck(st, st.turn);
      if (sel >= 0) return `這是<b>${P(st, sel)}</b>，點亮亮的點走過去（<b>紅圈</b>＝可以吃）。`;
      if (mode === 'two') return `輪到${side(st.turn)}${chk ? '，<b>被將軍了！</b>' : ''}`;
      if (mode === 'tut') return '👆 先點一顆白色棋子。';
      return chk ? '⚠️ <b>你被將軍了！</b>逃走、擋住，或吃掉將軍的棋子。' : '輪到你了，點一顆白色棋子。';
    },
    warn(st) { if (st.pg || inCheck(st, 1)) return ''; const d = danger(st, 1); return d >= 0 ? `⚠️ 小心！你的<b>${P(st, d)}</b>（${nameSq(d)}）可能會被吃掉。` : ''; },
    // 走完馬上說哪裡不好（簡單、普通才說）
    coach(st, m, s2, lv) {
      if (lv.key === 'hard' || st.pg || over(s2)) return null;
      const d = danger(s2, 1); if (d < 0) return null;
      const v = VAL[Math.abs(s2.b[d])], c = capOf(st, m);
      if (v < 300 || VAL[c] >= v) return null;
      return { slip: true, msg: `🤔 你${moveText(st, m, s2)}咦？你的<b>${P(s2, d)}</b>（${nameSq(d)}）好像會被吃掉……可以按「悔棋」再想想。` };
    },
    review(g) { return g.slips ? `📝 狗狗的小筆記：這一盤有 <b>${g.slips}</b> 次走完讓大棋子有危險。下次走之前先看「走到那裡會不會被吃掉」。` : (g.hist.length > 10 && g.lv.key !== 'hard' && !g.st.pg ? '📝 狗狗的小筆記：這一盤你都沒有讓大棋子白白被吃，很仔細！' : ''); },
    hintText(st, m, L) { return m.k === 'K' || m.k === 'Q' ? '國王往城堡走 2 格，做「王車易位」。' : `試試看：把<b>${P(st, m.f)}</b>走到圈圈的地方（${nameSq(m.t)}）。${L ? '' : whyMove(st, m)}`; },
    toolHtml: () => `<button class="btn btn-soft" id="csTag">🔤 棋子的字：${tags ? '開' : '關'}</button>`,
    toolOn(on, repaint) { on('#csTag', ev => { tags = !tags; try { localStorage.setItem('puppy_cs_tags', tags ? '1' : '0'); } catch (e) { /* 忽略 */ } ev.currentTarget.textContent = `🔤 棋子的字：${tags ? '開' : '關'}`; repaint(); }); }
  };
  const api = window.PuppyBoardKit.make(S);

  // ── 自我測試 ──
  function perft(st, d) { const ms = moves(st); if (d <= 1) return ms.length; let n = 0; ms.forEach(m => { n += perft(play(st, m), d - 1); }); return n; }
  function checkAll() {
    const errs = api._t.checkLessons();
    const pf = (nm, st, want) => want.forEach((w, i) => { const n = perft(st, i + 1); if (n !== w) errs.push(`${nm}走法數第 ${i + 1} 層 ${n}，應該 ${w}`); });
    pf('開局', S.init(), [20, 400, 8902]);
    pf('複雜盤面', fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R', { c: 15 }), [48, 2039]);   // 國際通用的驗算盤面：易位、過路兵、升級都有
    pf('殘局盤面', fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8'), [14, 191, 2812]);
    if (over(fen('7k/5K2/6Q1/8/8/8/8/8', { turn: 2 })).winner !== 0) errs.push('逼和');
    if (!thin(fen('4k3/8/8/8/8/8/8/4KB2').b) || thin(fen('4k3/8/8/8/8/8/8/4KR2').b)) errs.push('子力不足');
    ['normal', 'hint', 'hard'].forEach(k => { const st = fen('6k1/5ppp/8/8/8/8/5PPP/R5K1'), o = over(play(st, ai(st, k))); if (!o || o.winner !== 1) errs.push(k + ' 沒看到一步將死'); });
    const st = fen('6k1/5ppp/8/3q4/8/2N5/5PPP/6K1'); if (nameSq(ai(st, 'normal').t) !== 'd5') errs.push('普通級沒吃白送的皇后');
    const svg = draw(S.init(), { sel: -1 }); if (/filter|url\(#/.test(svg) || (svg.match(/cs-pc/g) || []).length !== 32) errs.push('棋子畫法');
    checkAll.errs = errs;
    return !errs.length;
  }
  Object.assign(api._t, { fen, perft, moves, play, over, ai, sq, nameSq, inCheck, danger, whyNot, whyMove, checkAll });
  window.PuppyChess = api;
})();
