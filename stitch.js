// 《汪汪小精靈 學習小伙伴》🧵 汪汪十字繡（v3.179.0，益智挑戰，老師 2027-01-02：用我們現有的寵物圖案來刺繡、進去要有教學）
// 玩法：每一格有號碼，選一樣號碼的線，點一點或按住滑過去就繡上 ✕。不倒數、不扣分、不會輸；繡到一半會記住（登入就跟著帳號走）。
//   ・線軸可以寫號碼，也可以寫算式（加減、乘除）：算出來是多少，就去繡寫著那個數字的格子
//   ・第一次玩先進「教學」，一步一步跟著做；之後隨時可以再看
//   ・圖案在 stitch_data.js；關卡代號＝xs-寵物代號-大小，是學生的紀錄，不能改
(function () {
  'use strict';
  const AB = 'abcdefghijklmnop', Z = { s: { n: '小張', ico: '🌱', d: '大頭照', stars: 2, xp: 10 }, m: { n: '中張', ico: '🌿', d: '全身照', stars: 3, xp: 18 }, l: { n: '大張', ico: '🌳', d: '精細全身照', stars: 5, xp: 30 } };
  const MODES = [['num', '🔢 看號碼', '照號碼選線，最輕鬆'], ['add', '➕ 加減法', '線軸寫算式，像 8＋5'], ['mul', '✖️ 乘除法', '線軸寫算式，像 3×4']];
  const cells = s => { const o = []; s.replace(/(\d*)([.a-p])/g, (_, n, c) => { for (let k = +n || 1; k--;) o.push(AB.indexOf(c)); }); return Int8Array.from(o); };
  const LEVELS = [], BY_ID = {};
  (window.PuppyStitchData || []).forEach(([code, pid, name, A]) => A.forEach(([z, w, h, pal, s]) => { const g = cells(s), lv = { id: `xs-${code}-${z}`, name: `十字繡：${name} ${Z[z].n}`, pet: name, pid, z, w, h, g, pal: pal.split(' ').map(x => '#' + x), total: g.reduce((a, v) => a + (v >= 0 ? 1 : 0), 0), stars: Z[z].stars, xp: Z[z].xp, per: 1, desc: `${w}×${h}` }; LEVELS.push(lv); BY_ID[lv.id] = lv; }));
  let ctx = null, g = null, ticker = 0, tab = 's', P = new Map(), pinch = null, drag = null, raf = 0;

  // ── 教學用的兩張小圖 ──
  const mini = (rows, pal, N, F) => { const w = rows[0].length, gr = Int8Array.from([...rows.join('')].map(c => AB.indexOf(c))); return { id: '', name: '教學', w, h: rows.length, g: gr, pal, total: gr.reduce((a, v) => a + (v >= 0 ? 1 : 0), 0), N, F }; };
  const TUT = [mini(['.aa.aa.', 'abaaaaa', 'abaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], ['#e5484d', '#ffd9dc'], [1, 2], ['1', '2']), mini(['..b..', '.bab.', 'baaab', '.bab.', '..b..'], ['#ffb300', '#2f9e44'], [5, 8], ['2＋3', '10－2'])];
  const left = c => { let n = 0; for (let i = 0; i < g.lv.g.length; i++) if (g.lv.g[i] === c && !g.done[i]) n++; return n; };
  const STEPS = [
    { p: 0, say: '<b>① 選線</b>　這塊布的每一格都有號碼。先按一下<b>閃紅框</b>的 <b>1 號</b>線，紅色的。', ok: () => g.sel === 0, spool: 0 },
    { p: 0, say: '<b>② 點格子</b>　找到寫著 <b>1</b> 的格子，點一點，就會繡上一個 ✕。先繡 <b>3 格</b>看看！', ok: () => g.n >= 3, cell: 0 },
    { p: 0, say: '<b>③ 滑過去，繡得更快</b>　用手指（或滑鼠）<b>按住，在 1 的格子上滑過去</b>，會連續繡很多格。把 1 全部繡完！', ok: () => !left(0), cell: 0 },
    { p: 0, say: '<b>④ 換線</b>　紅色繡完了！換成 <b>2 號</b>粉紅色的線。', ok: () => g.sel === 1, spool: 1 },
    { p: 0, say: '<b>⑤ 找格子</b>　找不到的時候，按「<b>💡 找一找</b>」，還沒繡的格子會閃一閃。按按看！', ok: () => g.found, btn: 'find' },
    { p: 0, say: '把 <b>2</b> 的格子繡完吧！滑到別的號碼也沒關係，<b>不會扣分</b>。', ok: () => !left(1), cell: 1 },
    { p: 0, say: '<b>⑥ 放大</b>　愛心完成了！圖很大、格子太小的時候，按「<b>🔍＋</b>」放大。按一下看看。', ok: () => g.zoom > 1.05, btn: 'in' },
    { p: 0, say: '<b>⑦ 搬動布</b>　放大以後想看旁邊，先按「<b>✋ 搬動</b>」，再<b>拖一拖</b>這塊布。（平板也可以用兩根手指頭）', ok: () => g.panned, btn: 'hand' },
    { p: 1, say: '<b>⑧ 動腦版</b>　線軸也可以寫<b>算式</b>！先選 <b>2＋3</b>，算算看是多少，就去繡寫著那個數字的格子。', ok: () => !left(0), cell: -1 },
    { p: 1, say: '答對了，2＋3＝5！再換 <b>10－2</b>，把剩下的繡完。', ok: () => !left(1), cell: -1 }
  ];

  // ── 線軸上的字：號碼或算式（同一張圖每個顏色的答案都不一樣；用種子算，重開也一樣） ──
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function labels(n, mode, seed) {
    if (mode === 'num') return { N: Array.from({ length: n }, (_, i) => i + 1), F: Array.from({ length: n }, (_, i) => String(i + 1)) };
    const r = rng(seed), R = (a, b) => a + Math.floor(r() * (b - a + 1)), N = [], F = [];
    while (N.length < n) {
      let v, f;
      if (mode === 'add') { if (r() < 0.6) { const a = R(2, 9), b = R(2, 9); v = a + b; f = `${a}＋${b}`; } else { const b = R(2, 9); v = R(3, 15); f = `${v + b}－${b}`; } }
      else if (r() < 0.7) { const a = R(2, 9), b = R(2, 9); v = a * b; f = `${a}×${b}`; } else { const b = R(2, 9); v = R(2, 9); f = `${v * b}÷${b}`; }
      if (!N.includes(v)) { N.push(v); F.push(f); }
    }
    return { N, F };
  }

  // ── 存檔：state.puzzle.stch[關卡] = { u 時間, m 模式, sd 種子, t 秒數, b 繡好的格子 }；繡完＝{ u, x:1 } ──
  const box = () => { const p = ctx.data(); if (!p.stch || typeof p.stch !== 'object') p.stch = {}; return p.stch; };
  const pack = a => { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (a[i + k]) b |= 1 << k; s += String.fromCharCode(b); } return btoa(s); };
  const unpack = (b, n) => { const a = new Uint8Array(n); try { const s = atob(b || ''); for (let i = 0; i < n; i++) a[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (e) { /* 忽略 */ } return a; };
  const saved = id => { const o = box()[id]; return o && !o.x && o.b && BY_ID[id] ? o : null; };
  function store() { if (!g || g.tut !== undefined || g.won || !g.n || !g.dirty) return; g.dirty = 0; box()[g.lv.id] = { u: Date.now(), m: g.mode, sd: g.seed, t: Math.round(g.sec), b: pack(g.done) }; ctx.save(); }
  const mode = () => { try { const m = localStorage.getItem('puppy_stitch_mode'); return MODES.some(x => x[0] === m) ? m : 'num'; } catch (e) { return 'num'; } };

  // ── 開始 ──
  function fresh(lv, o) { const L = lv.N ? lv : labels(lv.pal.length, o.m, o.sd); return { lv, mode: o.m, seed: o.sd, N: L.N, F: L.F, done: o.b, n: o.b.reduce((a, v, i) => a + (v && lv.g[i] >= 0 ? 1 : 0), 0), sec: o.t || 0, sel: -1, zoom: 1, ox: 0, oy: 0, hand: false, flash: 0, ok: lv.pal.map(() => false), moves: 0, dirty: 0 }; }
  function start(id, again) {
    const lv = BY_ID[id]; if (!lv) return; if (!ctx.data().stTut) return learn(0, id);   // 第一次：先看教學
    const s = again ? null : saved(id); g = fresh(lv, s ? { m: s.m, sd: s.sd, t: s.t, b: unpack(s.b, lv.g.length) } : { m: mode(), sd: 1 + Math.floor(Math.random() * 1e9), b: new Uint8Array(lv.g.length) });
    lv.pal.forEach((_, c) => { g.ok[c] = lv.g.some((v, i) => v === c && g.done[i]); }); g.sel = g.mode === 'num' ? lv.pal.findIndex((_, c) => left(c)) : -1;
    ctx.enter(api, id); render(); say(s ? '歡迎回來！接著上次的地方繡。' : g.mode === 'num' ? '先繡 1 號！點一點，或按住滑過去。' : '先選一個算式，算出答案，再去繡寫著那個數字的格子。');
  }
  function learn(k, next) { const st = STEPS[k || 0]; g = Object.assign(fresh(TUT[st.p], { m: 'num', sd: 1, b: new Uint8Array(TUT[st.p].g.length) }), { tut: k || 0, next: next || '' }); ctx.enter(api, null, true); render(); tutPaint(); }
  function tutNext() {
    if (!g || g.tut === undefined || g.wait) return; const st = STEPS[g.tut]; if (!st || !st.ok()) return; g.wait = true; tone('good');
    const me = g; setTimeout(() => {
      if (g !== me) return; g.wait = false; const k = g.tut + 1; if (k >= STEPS.length) { g.tut = k; ctx.data().stTut = 1; ctx.save(); tutEnd(); return; }
      if (STEPS[k].p !== st.p) return learn(k, g.next); g.tut = k; tutPaint(); draw(); tutNext();
    }, 650);
  }
  function tutPaint() {
    const st = STEPS[g.tut], p = ctx.pane; if (!p || !st) return; const b = p.querySelector('#xsTut'); if (b) b.innerHTML = `<small>教學 ${g.tut + 1}／${STEPS.length}</small><div>${st.say}</div>`;
    p.querySelectorAll('.xs-tip').forEach(x => x.classList.remove('xs-tip')); const t = st.spool !== undefined ? p.querySelector(`[data-c="${st.spool}"]`) : st.btn ? p.querySelector(`[data-b="${st.btn}"]`) : null; if (t) t.classList.add('xs-tip');
  }
  function tutEnd() { tone('win'); const p = ctx.pane, nx = g.next; p.querySelector('#xsTut').innerHTML = `<div>🎉 <b>你學會了！</b>　繡到一半離開也沒關係，下次可以接著繡。</div><button class="btn btn-green" id="xsGo" style="min-height:56px;margin-top:8px">${nx && BY_ID[nx] ? `🧵 開始繡${ctx.esc(BY_ID[nx].pet)}` : '🧵 去選一張圖'}</button>`; p.querySelector('#xsGo').addEventListener('click', () => { if (nx && BY_ID[nx]) start(nx); else { g = null; ctx.back(); } }); }

  // ── 繡 ──
  function stitch(i, tapIt) {
    if (!g || g.won || i < 0) return false; const c = g.lv.g[i];
    if (c < 0 || g.done[i]) return false;
    if (g.sel < 0) { if (tapIt) { say('先選一個線軸喔！', 'warn'); bump(); } return false; }
    if (c !== g.sel) { if (tapIt) { g.moves++; say(g.F[g.sel] === String(g.N[g.sel]) ? `這一格是 ${g.N[c]} 號，你拿的是 ${g.N[g.sel]} 號線。` : `這一格是 ${g.N[c]}。再算算看，${g.F[g.sel]} 等於 ${g.N[c]} 嗎？`, 'warn'); tone('no'); } return false; }
    g.done[i] = 1; g.n++; g.dirty++; g.pop = g.pop || {}; g.pop[i] = performance.now(); tone('dot');
    if (!g.ok[c]) { g.ok[c] = true; spools(); if (g.F[c] !== String(g.N[c])) say(`👍 答對了！${g.F[c]}＝${g.N[c]}`, 'ok'); }
    const n = left(c); count(c, n); prog();
    if (!n) { colorDone(c); } else if (g.dirty >= 25) store();
    return true;
  }
  function colorDone(c) {
    if (g.n >= g.lv.total) { if (g.tut !== undefined) return; return win(); }
    tone('good'); store(); if (g.tut !== undefined) return; const k = g.lv.pal.length, rest = Array.from({ length: k }, (_, i) => (c + 1 + i) % k).filter(x => left(x));
    if (g.mode === 'num') { pickSpool(rest[0]); say(`✨ ${g.N[c]} 號繡完了！換 ${g.N[rest[0]]} 號。`, 'ok'); } else { g.sel = -1; spools(); say(`✨ 這個顏色繡完了！還有 ${rest.length} 個算式，選一個吧。`, 'ok'); }
  }
  function win() {
    g.won = true; g.dirty = 0; const sec = Math.max(1, Math.round(g.sec)); box()[g.lv.id] = { u: Date.now(), x: 1 }; g.result = Object.assign({ sec }, ctx.grant(g.lv, sec, g.moves)); tone('win'); g.hand = false; fit(); render();
  }
  function pickSpool(c) { if (!g || g.won || !left(c)) return; g.sel = c; spools(); draw(); tone('pick'); const b = ctx.pane.querySelector(`[data-c="${c}"]`); if (b && b.scrollIntoView) { const r = b.parentElement; r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' }); } }
  function find() {
    if (!g || g.won) return; if (g.sel < 0) { say('先選一個線軸，我才知道要找哪一種。', 'warn'); bump(); return; }
    if (!g.ok[g.sel] && g.F[g.sel] !== String(g.N[g.sel])) { say(`先算算看 ${g.F[g.sel]} 是多少，再去找那個數字。繡對一格以後，就可以用「找一找」。`, 'warn'); return; }
    const i = g.lv.g.findIndex((v, k) => v === g.sel && !g.done[k]); if (i < 0) return; g.found = true; g.flash = performance.now() + 2400;
    const x = i % g.lv.w, y = (i - x) / g.lv.w, s = cs(); if (x * s + g.ox < 0 || (x + 1) * s + g.ox > g.vw || y * s + g.oy < 0 || (y + 1) * s + g.oy > g.vh) { g.ox = g.vw / 2 - (x + .5) * s; g.oy = g.vh / 2 - (y + .5) * s; clampPan(); }
    say(`💡 閃一閃的就是還沒繡的 ${g.N[g.sel]}！還有 ${left(g.sel)} 格。`, 'ok'); anim();
  }
  const bump = () => { const b = ctx.pane.querySelector('.xs-sp'); if (b) { b.classList.remove('xs-bump'); void b.offsetWidth; b.classList.add('xs-bump'); } };

  // ── 畫布 ──
  const cs = () => g.base * g.zoom;
  function fit() { g.zoom = 1; g.ox = (g.vw - cs() * g.lv.w) / 2; g.oy = (g.vh - cs() * g.lv.h) / 2; }
  function clampPan() { const s = cs(), W = s * g.lv.w, H = s * g.lv.h, m = Math.min(60, s * 2), f = (o, v, L) => (L <= v ? (v - L) / 2 : Math.min(m, Math.max(v - L - m, o))); g.ox = f(g.ox, g.vw, W); g.oy = f(g.oy, g.vh, H); }
  function zoomTo(z, x, y) { const a = cs(), max = Math.max(3, 48 / g.base); z = Math.min(max, Math.max(1, z)); x = x === undefined ? g.vw / 2 : x; y = y === undefined ? g.vh / 2 : y; const u = (x - g.ox) / a, v = (y - g.oy) / a; g.zoom = z; g.ox = x - u * cs(); g.oy = y - v * cs(); clampPan(); draw(); }
  const wide = () => window.innerWidth >= 740 && window.innerWidth > window.innerHeight;   // 橫放：布在左邊、線軸在右邊，不用上下捲
  function size() {
    const cv = ctx.pane && ctx.pane.querySelector('#xsCv'); if (!cv || !g) return; const w = cv.parentElement.clientWidth; if (!w) return; const d = Math.min(2, window.devicePixelRatio || 1), side = wide(), h = Math.round(Math.max(195, Math.min(w * 1.05, side ? window.innerHeight - (g.tut !== undefined ? 262 : g.won ? 262 : 296) : window.innerHeight * (g.tut !== undefined ? (w < 440 ? .265 : .36) : w < 440 ? .4 : .44)))), first = !g.base;
    const z = g.zoom; g.vw = w; g.vh = h; cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; g.d = d; g.base = Math.min((w - 16) / g.lv.w, (h - 16) / g.lv.h, g.tut !== undefined ? 52 : 40);
    if (first) { fit(); if (g.base < 14 && !g.won) { g.zoom = Math.min(Math.max(3, 48 / g.base), 23 / g.base); const i = Math.max(0, g.lv.g.findIndex((v, k) => v >= 0 && !g.done[k])), x = i % g.lv.w; g.ox = g.vw / 2 - (x + .5) * cs(); g.oy = g.vh * .3 - ((i - x) / g.lv.w) * cs(); clampPan(); } } else { g.zoom = z; clampPan(); } draw();
  }
  const rgb = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16)), mix = (h, t, a) => { const c = rgb(h); return `rgb(${c.map(v => Math.round(v + (t - v) * a)).join()})`; };
  // 一個 ✕：兩條有光澤的線
  function cross(c, x, y, s, col, k) {
    if (s < 7) { c.fillStyle = col; c.fillRect(x + s * .04, y + s * .04, s * .92, s * .92); return; }
    const a = s * (.5 - .36 * (k || 1)), b = s - a; c.lineCap = 'round'; c.fillStyle = mix(col, 255, .55); c.fillRect(x + s * .03, y + s * .03, s * .94, s * .94);
    [[a, a, b, b], [b, a, a, b]].forEach(([p, q, r, t]) => { c.strokeStyle = mix(col, 0, .3); c.lineWidth = s * .36; c.beginPath(); c.moveTo(x + p, y + q); c.lineTo(x + r, y + t); c.stroke(); c.strokeStyle = col; c.lineWidth = s * .27; c.stroke(); c.strokeStyle = mix(col, 255, .4); c.lineWidth = s * .07; c.beginPath(); c.moveTo(x + p + s * .05, y + q - s * .02); c.lineTo(x + r + s * .05, y + t - s * .02); c.stroke(); });
  }
  function cloth(c, x, y, w, h, s, A) { c.fillStyle = '#f3ead8'; c.fillRect(x, y, w, h); if (s >= 9) { c.fillStyle = 'rgba(150,120,80,.28)'; for (let j = 0; j <= A.h; j++) for (let i = 0; i <= A.w; i++) c.fillRect(x + i * s - 1, y + j * s - 1, 2, 2); } }
  function draw() {
    const cv = ctx && ctx.pane && ctx.pane.querySelector('#xsCv'); if (!cv || !g || !g.base) return; const c = cv.getContext('2d'), s = cs(), L = g.lv, t = performance.now(), fl = g.flash > t && Math.floor((g.flash - t) / 300) % 2 === 1, st = g.tut !== undefined && !g.wait ? STEPS[g.tut] : null;
    c.setTransform(g.d, 0, 0, g.d, 0, 0); c.fillStyle = '#e4d6bc'; c.fillRect(0, 0, g.vw, g.vh); c.save(); c.beginPath(); c.rect(0, 0, g.vw, g.vh); c.clip(); cloth(c, g.ox, g.oy, L.w * s, L.h * s, s, L);
    const x0 = Math.max(0, Math.floor(-g.ox / s)), x1 = Math.min(L.w, Math.ceil((g.vw - g.ox) / s)), y0 = Math.max(0, Math.floor(-g.oy / s)), y1 = Math.min(L.h, Math.ceil((g.vh - g.oy) / s)); c.textAlign = 'center'; c.textBaseline = 'middle'; const fo = [.62, .5].map(k => `700 ${Math.max(7, s * k)}px Verdana,Arial,sans-serif`);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * L.w + x, k = L.g[i]; if (k < 0) continue; const X = g.ox + x * s, Y = g.oy + y * s;
      if (g.done[i]) { const p = g.pop && g.pop[i] ? Math.min(1, (t - g.pop[i]) / 160) : 1; cross(c, X, Y, s, L.pal[k], .3 + .7 * p); continue; }
      const on = k === g.sel && (g.ok[k] || g.F[k] === String(g.N[k])) && !g.won, tip = st && st.cell === k && Math.floor(t / 350) % 2; c.fillStyle = on && fl ? '#ff9f1c' : on ? '#ffe28a' : '#fffdf8'; c.fillRect(X + .5, Y + .5, s - 1, s - 1); c.strokeStyle = tip ? '#e5484d' : 'rgba(120,95,60,.45)'; c.lineWidth = tip ? 3 : 1; c.strokeRect(X + .5, Y + .5, s - 1, s - 1);
      if (s >= 12) { c.fillStyle = on ? '#5a3b00' : '#6b5a45'; c.font = fo[g.N[k] > 9 ? 1 : 0]; c.fillText(g.N[k], X + s / 2, Y + s / 2 + s * .03); }
    }
    c.restore();
  }
  function anim() { cancelAnimationFrame(raf); const f = () => { if (!g || !ctx.pane) return; draw(); const t = performance.now(); if (g.pop) Object.keys(g.pop).forEach(k => { if (t - g.pop[k] > 200) delete g.pop[k]; }); if (g.flash > t || (g.pop && Object.keys(g.pop).length)) raf = requestAnimationFrame(f); else draw(); }; raf = requestAnimationFrame(f); }
  // 縮圖：繡好的是彩色，還沒繡的淡淡的
  function thumb(cv, lv, done, px) { const d = Math.min(2, window.devicePixelRatio || 1), s = px * d / Math.max(lv.w, lv.h), c = cv.getContext('2d'); cv.width = cv.height = px * d; cv.style.width = cv.style.height = px + 'px'; const X = (cv.width - s * lv.w) / 2, Y = (cv.height - s * lv.h) / 2; lv.g.forEach((k, i) => { if (k < 0) return; c.globalAlpha = !done ? .28 : done === 1 || done[i] ? 1 : .2; c.fillStyle = lv.pal[k]; c.fillRect(X + (i % lv.w) * s, Y + Math.floor(i / lv.w) * s, s + .5, s + .5); }); }
  // 裱框的成品（存圖）
  function framed(lv) { const s = Math.floor(1000 / Math.max(lv.w, lv.h)), m = 90, cv = document.createElement('canvas'), c = cv.getContext('2d'), W = lv.w * s, H = lv.h * s; cv.width = W + m * 2 + 80; cv.height = H + m * 2 + 150; c.fillStyle = '#a9713c'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#c98d52'; c.fillRect(12, 12, cv.width - 24, cv.height - 24); c.fillStyle = '#8a5a2b'; c.fillRect(34, 34, cv.width - 68, cv.height - 68); c.fillStyle = '#f3ead8'; c.fillRect(40, 40, cv.width - 80, cv.height - 80); cloth(c, 40 + m, 40 + m, W, H, s, lv); lv.g.forEach((k, i) => { if (k >= 0) cross(c, 40 + m + (i % lv.w) * s, 40 + m + Math.floor(i / lv.w) * s, s, lv.pal[k], 1); }); c.fillStyle = '#6b4a2a'; c.textAlign = 'center'; c.font = '700 40px "Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif'; const t = new Date(); c.fillText(`${lv.pet}　${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()}　汪汪十字繡`, cv.width / 2, cv.height - 78); return cv; }

  // ── 手指、滑鼠 ──
  const at = (x, y) => { const s = cs(), a = Math.floor((x - g.ox) / s), b = Math.floor((y - g.oy) / s); return a < 0 || b < 0 || a >= g.lv.w || b >= g.lv.h ? -1 : b * g.lv.w + a; };
  function bind(cv) {
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => {
      if (!g || e.button > 0) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } const p = pos(e); P.set(e.pointerId, p);
      if (P.size === 2) { const [a, b] = [...P.values()]; drag = null; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: g.zoom, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; } if (P.size > 2) return;
      drag = { id: e.pointerId, x: p.x, y: p.y, pan: g.hand || g.won }; if (!drag.pan) { if (stitch(at(p.x, p.y), true)) after(); }
    });
    cv.addEventListener('pointermove', e => {
      if (!g || !P.has(e.pointerId)) return; const p = pos(e); P.set(e.pointerId, p);
      if (pinch && P.size === 2) { const [a, b] = [...P.values()], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; g.ox += x - pinch.x; g.oy += y - pinch.y; pinch.x = x; pinch.y = y; g.panned = true; zoomTo(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, x, y); return; }
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.pan) { const m = Math.hypot(p.x - drag.x, p.y - drag.y); g.ox += p.x - drag.x; g.oy += p.y - drag.y; drag.x = p.x; drag.y = p.y; drag.m = (drag.m || 0) + m; if (drag.m > 20) g.panned = true; clampPan(); draw(); return; }
      const n = Math.max(1, Math.ceil(Math.hypot(p.x - drag.x, p.y - drag.y) / (cs() * .4))); let any = false; const x0 = drag.x, y0 = drag.y;   /* v3.180.1：繡到一半可能換畫面（過關、教學），drag 會被清掉 */ for (let k = 1; k <= n; k++) if (g) if (stitch(at(x0 + (p.x - x0) * k / n, y0 + (p.y - y0) * k / n), false)) any = true; if (drag) { drag.x = p.x; drag.y = p.y; } if (any && g) after();
    });
    const up = e => { P.delete(e.pointerId); if (P.size < 2) pinch = null; if (drag && drag.id === e.pointerId) drag = null; tutNext(); }; ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, up));
    cv.addEventListener('wheel', e => { if (!g) return; e.preventDefault(); const p = pos(e); zoomTo(g.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p.x, p.y); tutNext(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  }
  function after() { if (!g.won) anim(); tutNext(); }

  // ── 聲音 ──
  let ac = null, lastDot = 0, pitch = 0;
  function tone(k) { if (window.PUPPY_SOUND_OFF) return; const now = performance.now(); if (k === 'dot') { if (now - lastDot < 45) return; pitch = now - lastDot < 400 ? (pitch + 1) % 8 : 0; lastDot = now; } try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, S = [523, 587, 659, 784, 880, 1047, 880, 784]; ({ dot: [[S[pitch], 0, .05, .05]], pick: [[440, 0, .07, .08]], no: [[220, 0, .1, .07]], good: [[659, 0, .1, .12], [880, .1, .16, .12]], win: [[523, 0, .14, .14], [659, .13, .14, .14], [784, .26, .14, .14], [1047, .39, .35, .14]] }[k]).forEach(([f, d, l, v]) => { const o = ac.createOscillator(), n = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; n.gain.setValueAtTime(.0001, t + d); n.gain.exponentialRampToValueAtTime(v, t + d + .01); n.gain.exponentialRampToValueAtTime(.0001, t + d + l); o.connect(n); n.connect(ac.destination); o.start(t + d); o.stop(t + d + l + .02); }); } catch (e) { /* 忽略 */ } }

  // ── 畫面 ──
  function css() {
    if (document.getElementById('xsCss')) return; const s = document.createElement('style'); s.id = 'xsCss';
    s.textContent = `.xs-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;align-items:center}.xs-row button.xs-t{min-height:48px;border:3px solid #d8c6a5;border-radius:16px;background:#fff;font:inherit;font-weight:900;color:#4a3b2c;padding:4px 14px;cursor:pointer}.xs-row button.xs-t small{display:block;font-weight:700;color:#8a7561;font-size:.78rem}.xs-row button.on{background:#8d5a2b;border-color:#8d5a2b;color:#fff}.xs-row button.on small{color:#ffe9cf}
.xs-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;margin-top:8px}.xs-card{position:relative;background:#fbf5ea;border:3px solid #e2d2b4;border-radius:18px;padding:10px 6px 8px;font:inherit;cursor:pointer;text-align:center;color:#4a3b2c;line-height:1.35}.xs-card b{display:block}.xs-card small{color:#8a7561}.xs-card canvas{display:block;margin:0 auto 4px}.xs-card.ok{background:#fffdf6;border:6px solid #b07a42;padding:7px 3px 5px}.xs-card.go{border-color:#ff9f1c}.xs-card.me:before{content:"💖";position:absolute;right:6px;top:4px}
.xs-cv{position:relative;border:10px solid #b07a42;border-radius:18px;overflow:hidden;background:#e4d6bc;box-shadow:inset 0 0 0 3px #8a5a2b}.xs-cv canvas{display:block;width:100%;touch-action:none;cursor:crosshair}.xs-cv.hand canvas{cursor:grab}
.xs-sp{display:flex;gap:8px;overflow-x:auto;padding:10px 4px 12px;-webkit-overflow-scrolling:touch}.xs-sp button{flex:0 0 auto;position:relative;min-width:66px;height:72px;border:4px solid #cdb995;border-radius:16px;background:#fff;font:inherit;cursor:pointer;padding:0 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#4a3b2c}.xs-sp button i{display:block;width:44px;height:26px;border-radius:6px;border:1px solid rgba(0,0,0,.35);background-image:repeating-linear-gradient(100deg,rgba(255,255,255,.28) 0 2px,transparent 2px 5px,rgba(0,0,0,.14) 5px 6px)}.xs-sp button b{font-size:1.12rem;line-height:1.1;white-space:nowrap}.xs-sp button small{font-size:.74rem;color:#8a7561;line-height:1}.xs-sp button.on{border-color:#ff8a00;background:#fff3d6;transform:translateY(-3px)}.xs-sp button.fin{opacity:.45}
.pz-play.xs{scroll-margin-top:150px}.xs-main{display:flex;flex-direction:column}.xs-main .pz-msg{min-height:1.6em;margin:4px 0;order:4}.xs-side{display:contents}.xs-main .xs-tut{order:1;margin:0 0 4px}.xs-main .xs-sp{order:2}.xs-main .xs-cv{order:3}.xs-main .xs-tools,.xs-main .pz-result{order:5}.xs-main{scroll-margin-top:202px}@media(min-width:740px) and (orientation:landscape){.xs-main{flex-direction:row;gap:12px;align-items:flex-start}.xs-main .xs-cv{order:0;flex:1 1 auto;min-width:0}.xs-side{display:block;flex:0 0 312px;max-width:312px}.xs-side .xs-sp{flex-wrap:wrap;overflow:auto;max-height:min(262px,calc(100vh - 420px));min-height:96px;gap:7px}.xs-side .xs-tut{margin-top:0;font-size:1.04rem;line-height:1.5;padding:8px 12px}.xs-tools{justify-content:flex-start;gap:6px}.xs-tools button{min-height:46px;padding:4px 11px}}
.xs-tip{animation:xsT .7s infinite alternate;border-color:#e5484d!important}@keyframes xsT{to{box-shadow:0 0 0 7px rgba(229,72,77,.45)}}.xs-bump{animation:xsB .35s}@keyframes xsB{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.xs-tut{background:#fff6dc;border:3px solid #ffc94d;border-radius:18px;padding:10px 16px;margin:8px 0;font-size:1.14rem;line-height:1.6;color:#4a3b2c}.xs-tut small{color:#a07c2c;font-weight:900}.xs-bar{height:14px;border-radius:9px;background:#eadfca;overflow:hidden;margin:8px 0}.xs-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffb54d,#ff7f50);transition:width .2s}
.xs-tools{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px}.xs-tools button{min-height:50px}.xs-tools button.on{background:#2f6fb5!important;color:#fff!important}@media(prefers-reduced-motion:reduce){.xs-tip,.xs-bump{animation:none;box-shadow:0 0 0 5px rgba(229,72,77,.45)}}`;
    document.head.appendChild(s);
  }
  const say = (t, k) => { const m = ctx.pane && ctx.pane.querySelector('#xsMsg'); if (m) { m.innerHTML = t; m.className = 'pz-msg' + (k ? ' ' + k : ''); } };
  const prog = () => { const b = ctx.pane.querySelector('#xsBar'); if (b) b.style.width = (g.n / g.lv.total * 100) + '%'; const t = ctx.pane.querySelector('#xsPct'); if (t) t.textContent = Math.floor(g.n / g.lv.total * 100) + '%'; };
  const count = (c, n) => { const b = ctx.pane.querySelector(`[data-c="${c}"]`); if (b) { b.querySelector('small').textContent = n ? `剩 ${n}` : '完成 ✔'; b.classList.toggle('fin', !n); } };
  function spools() { const b = ctx.pane && ctx.pane.querySelector('.xs-sp'); if (!b) return; [...b.children].forEach((e, c) => { e.classList.toggle('on', c === g.sel); e.setAttribute('aria-pressed', c === g.sel); e.querySelector('b').textContent = g.F[c] !== String(g.N[c]) && g.ok[c] ? `${g.F[c]}＝${g.N[c]}` : g.F[c]; count(c, left(c)); }); }
  function homeHtml() {
    const now = window.PuppyStitchPet ? window.PuppyStitchPet() : '', me = mode(), L = LEVELS.filter(l => l.z === tab).sort((a, b) => (b.pid === now) - (a.pid === now) || (saved(b.id) ? 1 : 0) - (saved(a.id) ? 1 : 0)), fin = LEVELS.filter(l => ctx.wins(l.id)).length;
    return `<h3 class="pz-h3">🧵 汪汪十字繡</h3><p class="section-sub" style="margin-top:0">照號碼選線，一格一格繡出你的寵物夥伴！<b>不倒數、不會輸，繡到一半會記住</b>，下次可以接著繡。已經完成 <b>${fin}／${LEVELS.length}</b> 張。</p>
      <div class="xs-row"><button class="btn btn-green" data-xt style="min-height:52px">📗 教學：怎麼玩？</button>${ctx.freeTag}</div>
      <div class="xs-row"><b>線軸上寫：</b>${MODES.map(m => `<button type="button" class="xs-t${m[0] === me ? ' on' : ''}" data-xm="${m[0]}">${m[1]}<small>${m[2]}</small></button>`).join('')}</div>
      <div class="xs-row"><b>大小：</b>${Object.keys(Z).map(z => `<button type="button" class="xs-t${z === tab ? ' on' : ''}" data-xz="${z}">${Z[z].ico} ${Z[z].n}<small>${Z[z].d}　⭐${Z[z].stars}</small></button>`).join('')}</div>
      <div class="xs-list">${L.map(l => { const s = saved(l.id), w = ctx.wins(l.id), p = s ? Math.floor(unpack(s.b, l.g.length).reduce((a, v, i) => a + (v && l.g[i] >= 0 ? 1 : 0), 0) / l.total * 100) : 0; return `<button type="button" class="xs-card${w ? ' ok' : ''}${s ? ' go' : ''}${l.pid === now ? ' me' : ''}" data-xs="${l.id}"><canvas></canvas><b>${ctx.esc(l.pet)}</b><small>${s ? `🧵 繡到 ${p}%` : w ? '🖼️ 完成了' : `${l.total} 針・${l.pal.length} 色`}</small></button>`; }).join('')}</div>`;
  }
  function render() {
    const pane = ctx.pane; if (!pane || !g) return; css(); const T = g.tut !== undefined, L = g.lv; g.base = g.won ? 0 : g.base; P.clear(); drag = pinch = null;
    pane.innerHTML = `<div class="card-box pz-play xs"><div class="pz-top"><b class="pz-title">🧵 ${T ? '十字繡教學' : ctx.esc(L.pet) + '　' + Z[L.z].n}</b>${T || g.won ? '' : '<span class="pz-stat" id="xsPct"></span>'}<button class="btn btn-soft pz-quit" id="xsQuit">🏠 ${T ? '先不看了' : '回益智選單'}</button></div>
      ${T || g.won ? '' : '<div class="xs-bar"><i id="xsBar"></i></div>'}
      <div class="xs-main"><div class="xs-cv${g.hand ? ' hand' : ''}"><canvas id="xsCv" aria-label="十字繡的布"></canvas></div>
      ${g.won ? '<div class="xs-side"><div class="pz-result" id="xsRes" hidden></div></div>' : `<div class="xs-side">${T ? '<div class="xs-tut" id="xsTut" role="status"></div>' : ''}<div class="xs-sp">${L.pal.map((c, i) => `<button type="button" data-c="${i}" aria-label="線軸 ${g.F[i]}"><i style="background-color:${c}"></i><b></b><small></small></button>`).join('')}</div>
      <div class="pz-msg" id="xsMsg" role="status"></div>
      <div class="xs-tools"><button class="btn btn-soft" data-b="find">💡 找一找</button><button class="btn btn-soft" data-b="in">🔍＋</button><button class="btn btn-soft" data-b="out">🔍－</button><button class="btn btn-soft" data-b="hand">✋ 搬動</button>${T ? '' : '<button class="btn btn-soft" data-b="help">📗 教學</button>'}</div></div>`}</div></div>`;
    bind(pane.querySelector('#xsCv')); pane.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { pickSpool(+b.dataset.c); tutNext(); }));
    const B = { find, in: () => zoomTo(g.zoom * 1.4), out: () => zoomTo(g.zoom / 1.4), hand: () => { g.hand = !g.hand; pane.querySelector('[data-b="hand"]').classList.toggle('on', g.hand); pane.querySelector('.xs-cv').classList.toggle('hand', g.hand); say(g.hand ? '✋ 拖一拖就可以搬動布。搬好了，再按一次「搬動」繼續繡。' : '🧵 可以繼續繡了！'); }, help: () => { const id = g.lv.id; store(); learn(0, id); } };
    pane.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => { if (!g) return; B[b.dataset.b](); tutNext(); }));
    pane.querySelector('#xsQuit').addEventListener('click', () => { if (g && g.tut !== undefined) { ctx.data().stTut = 1; ctx.save(); const n = g.next; if (n && BY_ID[n]) { start(n); return; } } store(); g = null; ctx.back(); });
    if (!g.won) { spools(); prog0(); } size(); if (g.won) result(); if (T && g.tut < STEPS.length) tutPaint(); ctx.focus();
    const top = () => { const k = ctx.pane && ctx.pane.querySelector(wide() ? '.xs' : '.xs-main'); if (k) k.scrollIntoView({ block: 'start' }); }; top(); setTimeout(top, 60);   // 一進來就看得到布和線軸
  }
  const prog0 = () => { if (g.tut === undefined) prog(); };
  function result() {
    const b = ctx.pane.querySelector('#xsRes'), r = g.result || {}; b.hidden = false;
    b.innerHTML = `<div class="pz-win">🎉 ${ctx.esc(g.lv.pet)}繡好了！</div><div class="ty-result-grid"><div><b>${g.lv.total}</b><span>針</span></div><div><b>${ctx.fmtTime(r.sec || 1)}</b><span>用時</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}<div class="pz-result-btns"><button class="btn btn-soft" id="xsPng">💾 存成圖片</button><button class="btn btn-soft" id="xsAgain">🔁 再繡一次</button><button class="btn btn-orange" id="xsNext">🧵 選下一張</button></div>`;
    b.querySelector('#xsNext').addEventListener('click', () => { g = null; ctx.back(); }); b.querySelector('#xsAgain').addEventListener('click', () => start(g.lv.id, true));
    b.querySelector('#xsPng').addEventListener('click', () => { const a = document.createElement('a'); a.href = framed(g.lv).toDataURL('image/png'); a.download = `十字繡_${g.lv.pet}.png`; a.click(); });
  }

  const api = {
    saves: true,   // v3.180.0：會存進度 → 時間到只多給 2 分鐘（playtime.js）
    attach(c) {
      ctx = c; if (!ticker) ticker = setInterval(() => { if (!g || !ctx.pane || !ctx.pane.getClientRects().length || document.hidden) return; if (!g.won && g.tut === undefined) g.sec += .5; if (g.tut !== undefined && !g.won && ctx.pane.querySelector('#xsCv')) draw(); }, 500);
      let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (g && ctx.pane && ctx.pane.getClientRects().length) size(); }, 200); }); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); }); window.addEventListener('pagehide', store);
    },
    home(el) {
      css(); el.innerHTML = homeHtml(); el.querySelectorAll('[data-xs]').forEach(b => { const lv = BY_ID[b.dataset.xs], s = saved(lv.id); thumb(b.querySelector('canvas'), lv, s ? unpack(s.b, lv.g.length) : ctx.wins(lv.id) ? 1 : 0, 96); b.addEventListener('click', () => start(lv.id)); });
      el.querySelectorAll('[data-xz]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.xz; api.home(el); })); el.querySelectorAll('[data-xm]').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('puppy_stitch_mode', b.dataset.xm); } catch (e) { /* 忽略 */ } api.home(el); })); el.querySelector('[data-xt]').addEventListener('click', () => learn(0));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.won; }, isFree() { return !!g && g.tut !== undefined; },
    hide() { store(); }, LEVELS,
    _t: { start, learn, stitch, pickSpool, find, labels, pack, unpack, store, saved, framed, STEPS, TUT, BY_ID, MODES, game: () => g, cs: () => cs(), left: c => left(c), setTab: z => { tab = z; } }
  };
  window.PuppyStitch = api;
})();
