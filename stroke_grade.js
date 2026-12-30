// 《汪汪小精靈 學習小伙伴》✍️ 筆順小教練：批改核心（v3.149.0 試作版）。只算數學，不碰畫面、不連網路、不用 AI。
// 座標一律 0～1024，y 往下。model＝正確的筆畫（骨架點），user＝學生寫的筆畫（點的陣列）。
(function () {
  'use strict';
  const N = 24, S = 1024, LIM = 0.42;
  const hyp = Math.hypot;
  function len(p) { let l = 0; for (let i = 1; i < p.length; i++) l += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
  function resample(p, n) {
    n = n || N; const L = len(p); if (p.length < 2 || L < 1e-6) return Array.from({ length: n }, () => [p[0][0], p[0][1]]);
    const out = [[p[0][0], p[0][1]]], st = L / (n - 1); let acc = 0, a = p[0];
    for (let i = 1; i < p.length;) { const b = p[i], d = hyp(b[0] - a[0], b[1] - a[1]); if (acc + d >= st && d > 0) { const t = (st - acc) / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); acc = 0; if (out.length >= n) break; } else { acc += d; a = b; i++; } }
    while (out.length < n) out.push([p[p.length - 1][0], p[p.length - 1][1]]); return out;
  }
  const prep = p => { const r = resample(p).map(q => [q[0] / S, q[1] / S]); let x = 0, y = 0; r.forEach(q => { x += q[0]; y += q[1]; }); return { r, c: [x / N, y / N], l: len(p) / S, v: [r[N - 1][0] - r[0][0], r[N - 1][1] - r[0][1]] }; };
  const rev = a => ({ r: a.r.slice().reverse(), c: a.c, l: a.l, v: [-a.v[0], -a.v[1]] });
  // 兩筆有多不像：位置＋形狀＋方向＋長短。0＝一模一樣
  function cost(u, m) {
    const pos = hyp(u.c[0] - m.c[0], u.c[1] - m.c[1]); let sh = 0; for (let i = 0; i < N; i++) sh += hyp(u.r[i][0] - u.c[0] - m.r[i][0] + m.c[0], u.r[i][1] - u.c[1] - m.r[i][1] + m.c[1]); sh /= N;
    let tan = 0; const K = 3; for (let i = K; i < N; i++) { const a = [u.r[i][0] - u.r[i - K][0], u.r[i][1] - u.r[i - K][1]], b = [m.r[i][0] - m.r[i - K][0], m.r[i][1] - m.r[i - K][1]], d = hyp(a[0], a[1]) * hyp(b[0], b[1]); tan += d > 1e-9 ? (a[0] * b[0] + a[1] * b[1]) / d : 0; } tan /= N - K;
    const short = m.l < 0.16 ? 0.6 : 1, ratio = Math.abs(Math.log(Math.max(u.l, 0.01) / Math.max(m.l, 0.01)));
    return pos * 1.3 + sh * 1.6 + (1 - tan) * 0.22 * short + Math.max(0, ratio - 0.25) * 0.13 * short;
  }
  // 轉折：把正確的筆畫拆成幾段直線，看學生有沒有依序往那幾個方向走。最後的小鉤不檢查（小朋友的鉤長短差很多）
  function rdp(p, e) { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], L = hyp(b[0] - a[0], b[1] - a[1]) || 1; let k = 0, d = 0; for (let i = 1; i < p.length - 1; i++) { const x = Math.abs((b[0] - a[0]) * (p[i][1] - a[1]) - (b[1] - a[1]) * (p[i][0] - a[0])) / L; if (x > d) { d = x; k = i; } } return d < e ? [a, b] : rdp(p.slice(0, k + 1), e).slice(0, -1).concat(rdp(p.slice(k), e)); }
  const ang = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
  function arms(m) {
    const q = rdp(m, 38), L = len(m), o = [], g = []; for (let i = 1; i < q.length; i++) { const x = q[i][0] - q[i - 1][0], y = q[i][1] - q[i - 1][1]; g.push([hyp(x, y), Math.atan2(y, x)]); }
    // 毛筆起筆的小頓角、最後的鉤，都不算轉折
    while (g.length > 1 && g[0][0] < Math.max(110, L * 0.33)) g.shift();
    while (g.length > 1 && (g[g.length - 1][0] < Math.max(75, L * 0.2) || (g[g.length - 1][0] < L * 0.36 && ang(g[g.length - 1][1], g[g.length - 2][1]) > 1.75))) g.pop();
    g.forEach(x => { if (x[0] >= 75 && !(o.length && ang(o[o.length - 1], x[1]) < 0.9)) o.push(x[1]); }); return o;
  }
  function folded(u, m) { const o = arms(m); if (o.length < 2) return true; const r = resample(u); let k = 0; for (let i = 3; i < N && k < o.length; i++) if (ang(Math.atan2(r[i][1] - r[i - 3][1], r[i][0] - r[i - 3][0]), o[k]) < 0.8) k++; return k >= o.length; }
  // 指派問題（匈牙利法），回傳每一列配到哪一欄
  function hungarian(a) {
    const n = a.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) { p[0] = i; let j0 = 0; const mv = Array(n + 1).fill(Infinity), us = Array(n + 1).fill(false); do { us[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0; for (let j = 1; j <= n; j++) if (!us[j]) { const c = a[i0 - 1][j - 1] - u[i0] - v[j]; if (c < mv[j]) { mv[j] = c; way[j] = j0; } if (mv[j] < d) { d = mv[j]; j1 = j; } } for (let j = 0; j <= n; j++) if (us[j]) { u[p[j]] += d; v[j] -= d; } else mv[j] -= d; j0 = j1; } while (p[j0] !== 0); do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0); }
    const r = Array(n); for (let j = 1; j <= n; j++) r[p[j] - 1] = j - 1; return r;
  }
  function box(ps) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; ps.forEach(p => p.forEach(q => { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); })); return [a, b, c, d]; }
  // 整個字寫得偏大、偏小、偏一邊都沒關係：先把整個字對齊
  function fit(us, ms) {
    const a = box(us), b = box(ms), cl = v => Math.max(0.55, Math.min(2.2, v)), w = cl((b[2] - b[0]) / Math.max(60, a[2] - a[0])), h = cl((b[3] - b[1]) / Math.max(60, a[3] - a[1])), ax = (a[0] + a[2]) / 2, ay = (a[1] + a[3]) / 2, bx = (b[0] + b[2]) / 2, by = (b[1] + b[3]) / 2;
    return us.map(p => p.map(q => [(q[0] - ax) * w + bx, (q[1] - ay) * h + by]));
  }
  function match(us, ms) {
    const U = us.map(prep), M = ms.map(prep), n = U.length, m = M.length, z = n + m, R = {}, a = Array.from({ length: z }, () => Array(z).fill(0));
    for (let i = 0; i < z; i++) for (let j = 0; j < z; j++) {
      if (i < n && j < m) { const c = cost(U[i], M[j]), r = cost(rev(U[i]), M[j]) + 0.06; R[i + ',' + j] = r < c; a[i][j] = Math.min(c, r) + 0.006 * Math.min(4, Math.abs(i - j)); if (a[i][j] > LIM) a[i][j] = 9; }
      else if (i < n || j < m) a[i][j] = LIM / 2;
    }
    const h = hungarian(a), to = []; let sum = 0; for (let i = 0; i < z; i++) { sum += a[i][h[i]]; if (i < n) to.push(h[i] < m ? h[i] : -1); }
    return { to, sum, rv: to.map((j, i) => j >= 0 && !!R[i + ',' + j]) };
  }
  // 最長遞增：找出「最少有幾筆」放錯順序
  function late(seq) { const n = seq.length, L = Array(n).fill(1), P = Array(n).fill(-1); let e = -1; for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) if (seq[j] < seq[i] && L[j] + 1 > L[i]) { L[i] = L[j] + 1; P[i] = j; } if (e < 0 || L[i] > L[e]) e = i; } const keep = new Set(); for (; e >= 0; e = P[e]) keep.add(e); return seq.map((_, i) => i).filter(i => !keep.has(i)); }
  // 測驗：整個字寫完再批改。回傳 { ok, errs:[{t, m:[正確筆畫編號], u:[學生筆畫編號], s:說明}], to, stars }
  function grade(us, ms) {
    us = us.filter(p => p && p.length); if (!us.length) return { ok: false, errs: [{ t: 'empty', m: [], u: [], s: '還沒有寫字' }], to: [], stars: 0 };
    let F = fit(us, ms), A = match(us, ms), B = match(F, ms); let R = B.sum < A.sum ? B : A, X = B.sum < A.sum ? F : us; const errs = [], to = R.to, M = ms.map(prep), uu = new Set(), mm = new Set();
    // 對好的那幾筆再對齊一次（少寫一筆時，外框會不準）
    const pi = to.map((j, i) => [i, j]).filter(x => x[1] >= 0); if (pi.length > 1 && pi.length < Math.max(us.length, ms.length)) { const a = box(pi.map(x => us[x[0]])), b = box(pi.map(x => ms[x[1]])), k = v => Math.max(0.55, Math.min(2.2, v)), w = k((b[2] - b[0]) / Math.max(60, a[2] - a[0])), h = k((b[3] - b[1]) / Math.max(60, a[3] - a[1])), Y = us.map(p => p.map(q => [(q[0] - (a[0] + a[2]) / 2) * w + (b[0] + b[2]) / 2, (q[1] - (a[1] + a[3]) / 2) * h + (b[1] + b[3]) / 2])), C = match(Y, ms); if (C.sum < R.sum) { R = C; X = Y; } }
    const T = R.to, add = (t, m, u, s) => { errs.push({ t, m, u, s }); m.forEach(x => mm.add(x)); u.forEach(x => uu.add(x)); }, miss = ms.map((_, j) => j).filter(j => !T.includes(j)), extra = T.map((j, i) => (j < 0 ? i : -1)).filter(i => i >= 0);
    const good = (p, m) => { const a = prep(p); return cost(a, m); };
    // 兩筆連成一筆
    miss.slice().forEach(j => { if (mm.has(j)) return; for (const k of [j - 1, j + 1]) { if (k < 0 || k >= ms.length || mm.has(k)) continue; const a = Math.min(j, k), cat = prep(ms[a].concat(ms[a + 1])), c = T.includes(k) ? [T.indexOf(k)] : extra; for (const i of c) if (!uu.has(i) && good(X[i], cat) < Math.min(LIM * 0.6, good(X[i], M[k]))) { add('join', [a, a + 1], [i], `第 ${a + 1} 筆和第 ${a + 2} 筆連在一起了，中間要提筆`); return; } } });
    // 一筆分成兩次寫
    extra.slice().forEach(i => { if (uu.has(i)) return; for (const k of [i - 1, i + 1]) { if (k < 0 || k >= us.length || uu.has(k)) continue; const a = Math.min(i, k), cat = X[a].concat(X[a + 1]), c = T[k] >= 0 ? [T[k]] : miss; for (const j of c) if (!mm.has(j) && good(cat, M[j]) < Math.min(LIM * 0.6, T[k] >= 0 ? good(X[k], M[j]) : 9)) { add('split', [j], [a, a + 1], `第 ${j + 1} 筆要一筆寫完，不要分成兩次`); return; } } });
    miss.forEach(j => { if (!mm.has(j)) { const i = extra.find(q => !uu.has(q) && Math.abs(q - j) < 2); if (i !== undefined) add('shape', [j], [i], `第 ${j + 1} 筆的形狀或位置不對`); else add('miss', [j], [], `少寫了第 ${j + 1} 筆`); } });
    extra.forEach(i => { if (!uu.has(i)) add('extra', [], [i], `你寫的第 ${i + 1} 筆是多出來的`); });
    R.rv.forEach((v, i) => { if (v && !uu.has(i)) add('rev', [T[i]], [i], `第 ${T[i] + 1} 筆的方向反了`); });
    T.forEach((j, i) => { if (j >= 0 && !uu.has(i) && !folded(X[i], ms[j])) add('fold', [j], [i], `第 ${j + 1} 筆要有轉折`); });
    const seq = T.map((j, i) => [j, i]).filter(x => x[0] >= 0), lt = late(seq.map(x => x[0])), done = new Set();
    lt.forEach(k => { const [j, i] = seq[k]; if (done.has(j)) return; const s = seq.findIndex(x => x[0] === j - 1), nx = seq.findIndex(x => x[0] === j + 1); const o = s === k + 1 ? j - 1 : nx >= 0 && nx === k - 1 ? j + 1 : -1; if (o >= 0 && !done.has(o)) { done.add(o); done.add(j); const a = Math.min(j, o); add('order', [a, a + 1], [seq.find(x => x[0] === a)[1], seq.find(x => x[0] === a + 1)[1]], `第 ${a + 1} 筆和第 ${a + 2} 筆的順序顛倒了`); } else { done.add(j); add('order', [j], [i], `第 ${j + 1} 筆的順序不對，你寫在第 ${i + 1} 筆`); } });
    return { ok: !errs.length, errs, to: T, stars: [3, 2, 1][errs.length] || 0 };
  }
  // 練習：一筆一筆看。k＝現在該寫第幾筆（從 0 開始）
  function one(p, ms, k) {
    if (!p || len(p) < 14) return { ok: false, t: 'tiny', s: '太短了，再寫一次' };
    const u = prep(p), M = ms.map(prep), c = cost(u, M[k]), r = cost(rev(u), M[k]); let b = -1, bc = 9; M.forEach((m, j) => { if (j > k) { const d = Math.min(cost(u, m), cost(rev(u), m) + 0.06); if (d < bc) { bc = d; b = j; } } });
    if (c < LIM * 0.86 && c <= r + 0.03 && c <= bc + 0.05 && !folded(p, ms[k])) return { ok: false, t: 'fold', s: '這一筆要有轉折，再試一次' };
    if (c < LIM * 0.86 && c <= r + 0.03 && c <= bc + 0.05) return { ok: true, c };
    if (r < LIM * 0.8 && r < c && r <= bc) return { ok: false, t: 'rev', s: '方向反了，從另一頭開始寫' };
    if (b >= 0 && bc < LIM * 0.8 && bc < c) return { ok: false, t: 'order', to: b, s: `這是第 ${b + 1} 筆，現在要先寫第 ${k + 1} 筆` };
    if (k + 1 < ms.length && cost(u, prep(ms[k].concat(ms[k + 1]))) < LIM * 0.6) return { ok: false, t: 'join', s: '寫太長了，中間要提筆' };
    return { ok: false, t: 'shape', s: '位置或形狀不太對，再試一次' };
  }
  window.PuppyStrokeGrade = { arms, folded, grade, one, resample, len, LIM };
})();
