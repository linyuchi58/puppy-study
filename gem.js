// 《汪汪小精靈 學習小伙伴》💎 汪汪寶石畫（v3.180.0，益智挑戰，老師 2027-01-02）
// 玩法：每一格的底色＝應該放的顏色，但是寶石都放錯了。點一群同色的寶石，牠們會飛到「底色一樣的空格」，沒有空格就先放進盒子；
//   盒子裡的寶石，遇到剛空出來的同色格子會自己飛過去。全部歸位，圖案就完成。
//   ・永遠不會卡死：盒子滿的時候，空格要的顏色一定還在布上（自動檢查會驗證）；沒有輸，只記「用了幾步」
//   ・圖案：自己畫的暖身小圖（PICS）＋寵物圖案（和十字繡共用 stitch_data.js，太像的顏色會合併）
//   ・關卡代號 gm-…，是學生的紀錄，不能改。玩到一半存在 state.puzzle.gem
(function () {
  'use strict';
  const PAL = { r: '#e5383b', p: '#ff8fb8', y: '#ffd02e', g: '#37a84a', d: '#1f6f3a', b: '#2f78d8', c: '#63cdf0', w: '#ffffff', k: '#2f2a33', n: '#8a5330', o: '#ff8c2b', u: '#8b4fd0', e: '#9aa3b2' };
  const PICS = [
    ['ice', '三色冰棒', '.rrrr./rrrrrr/rrrrrr/yyyyyy/yyyyyy/bbbbbb/bbbbbb/..nn../..nn..'],
    ['heart', '彩虹愛心', '.rrr.rrr./rrrrrrrrr/ooooooooo/yyyyyyyyy/.ggggggg./..bbbbb../...uuu.../....u....'],
    ['flower', '小花', '..pp.pp../.ppppppp./.ppyyypp./..pyyyp../.ppyyypp./.ppppppp./..pp.pp../g...g...g/ggg.g.ggg/.ggggggg./....g....'],
    ['melon', '西瓜', 'grrrrrrrrrg/gwrrkrkrrwg/gwrrrrrrrwg/.gwrrkrrwg./..gwwrwwg../...ggggg...'],
    ['fish', '小魚', '...bbbb..../c.bbbbbbb../ccbyybbwkb./ccbyybbbbbo/ccbyybbbbb./c.bbbbbbb../...bbbb....'],
    ['house', '小房子', '....r..../...rrr.../..rrrrr../.rrrrrrr./rrrrrrrrr/.yyyyyyy./.ybbynny./.ybbynny./.yyyynny./ggggggggg'],
    ['cone', '冰淇淋', '...ppp.../..ppppp../.wwwwwww./.wwwwwww./ccccccccc/ccccccccc/.ononono./..nonon../...ono.../....n....'],
    ['rocket', '火箭', '....r..../...rrr.../...www.../..wwwww../..wcccw../..wcccw../..wwwww../.rwwwwwr./rrwwwwwrr/r.eeeee.r/...oyo.../....o....'],
    ['tree', '蘋果樹', '...ggggg.../..grggggg../.gggggrggg./ddgggggggdd/ddrdddddrdd/.ddddrdddd./...ddndd.../....nnn..../....nnn..../..ggnnngg..'],
    ['bfly', '蝴蝶', 'uu..k.k..uu/uuuu.k.uuuu/uoouukuuoou/uoouukuuoou/.uuuukuuuu./..pppkppp../.ppypkpypp./.pppp.pppp./..pp...pp..'],
    ['cake', '生日蛋糕', '..y..y..y../..r..b..r../..r..b..r../.wwwwwwwww./.pwpwpwpwp./.ppppppppp./wwwwwwwwwww/nnnnnnnnnnn/nnonnonnonn/nnnnnnnnnnn/eeeeeeeeeee'],
    ['boat', '小帆船', '....r....../....nw...../....nwww.../..yynwwww../.yyynwwwww./yyyynwwwwww/....n....../rrrrrrrrrrr/.rrwrwrwrr./bbbbbbbbbbb/cbcbcbcbcbc']
  ];
  const Z = { w: { n: '暖身', ico: '🌱', d: '小圖', stars: 1, xp: 6, tray: 7, blob: 4 }, s: { n: '大頭照', ico: '🐶', d: '寵物的臉', stars: 2, xp: 12, tray: 12, blob: 8 }, m: { n: '全身照', ico: '🐾', d: '格子更多', stars: 3, xp: 20, tray: 16, blob: 11 } };
  const rgb = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16)), dist = (a, b) => { const A = rgb(a), B = rgb(b), m = (A[0] + B[0]) / 2; return Math.sqrt((2 + m / 256) * (A[0] - B[0]) ** 2 + 4 * (A[1] - B[1]) ** 2 + (2 + (255 - m) / 256) * (A[2] - B[2]) ** 2); };
  const near = (w, h, i) => { const x = i % w, o = []; if (x) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (i >= w) o.push(i - w); if (i < w * (h - 1)) o.push(i + w); return o; };
  const LEVELS = [], BY_ID = {};
  function add(id, name, z, w, h, t, pal, pid) { const lv = { id, name: `寶石畫：${name}${z === 'w' ? '' : ' ' + Z[z].n}`, short: name, z, w, h, t, pal, pid: pid || '', total: t.reduce((a, v) => a + (v >= 0 ? 1 : 0), 0), nb: t.map((_, i) => near(w, h, i)), stars: Z[z].stars, xp: Z[z].xp, per: 1, desc: `${w}×${h}`, tray: Z[z].tray }; LEVELS.push(lv); BY_ID[id] = lv; return lv; }
  const fromRows = s => { const R = s.split('/'), K = [...new Set(s.replace(/[./]/g, ''))]; return { w: R[0].length, h: R.length, t: [...R.join('')].map(c => K.indexOf(c)), pal: K.map(c => PAL[c]) }; };
  PICS.forEach(([c, n, s]) => { const o = fromRows(s); add('gm-' + c, n, 'w', o.w, o.h, o.t, o.pal); });
  (window.PuppyStitchData || []).forEach(([code, pid, name, A]) => A.forEach(([z, w, h, ps, s]) => {
    if (z === 'l') return; const t = []; s.replace(/(\d*)([.a-p])/g, (_, n, c) => { for (let k = +n || 1; k--;) t.push('abcdefghijklmnop'.indexOf(c)); });
    const pal = ps.split(' ').map(x => '#' + x), cn = pal.map((_, k) => t.filter(v => v === k).length), to = pal.map((_, k) => k);
    for (let i = 1; i < pal.length; i++) { let b = -1, bd = 88; for (let j = 0; j < i; j++) if (to[j] === j && dist(pal[i], pal[j]) < bd) { bd = dist(pal[i], pal[j]); b = j; } if (b >= 0) to[i] = b; }   // 太像的顏色合在一起，才分得出來
    for (let i = pal.length - 1; i > 0; i--) if (to[i] === i && cn[i] + to.reduce((a, v, k) => a + (v === i && k !== i ? cn[k] : 0), 0) < 4) { let b = 0, bd = 1e9; for (let j = 0; j < pal.length; j++) if (j !== i && to[j] === j && dist(pal[i], pal[j]) < bd) { bd = dist(pal[i], pal[j]); b = j; } to.forEach((v, k) => { if (v === i) to[k] = b; }); }
    const keep = pal.map((_, k) => k).filter(k => to[k] === k); add(`gm-${code}-${z}`, name, z, w, h, t.map(v => (v < 0 ? -1 : keep.indexOf(to[v]))), keep.map(k => pal[k]), pid);
  }));

  // ════ 題目：把寶石一群一群放錯位置 ════
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function scramble(lv, seed) {
    const r = rng(seed), n = lv.pal.length, G = lv.t.map(v => (v < 0 ? -2 : -1)), left = Array(n).fill(0), sz = Z[lv.z].blob; lv.t.forEach(v => { if (v >= 0) left[v]++; });
    let free = lv.t.map((v, i) => i).filter(i => lv.t[i] >= 0);
    while (free.length) {
      const room = Array(n).fill(0); free.forEach(i => { for (let c = 0; c < n; c++) if (lv.t[i] !== c) room[c]++; });
      // 最難安排的顏色先放（剩下的寶石／能放的格子 最大），才不會最後擠在一起
      let c = -1, best = -1; for (let k = 0; k < n; k++) if (left[k]) { const v = (room[k] ? left[k] / room[k] : 0) * (.75 + r() * .5); if (room[k] && v > best) { best = v; c = k; } }
      if (c < 0) break; const ok = free.filter(i => lv.t[i] !== c), s0 = ok[Math.floor(r() * ok.length)], max = Math.min(left[c], 2 + Math.floor(r() * sz * 1.6)), Q = [s0], seen = new Set(Q), got = [];
      while (Q.length && got.length < max) { const i = Q.splice(Math.floor(r() * Math.min(3, Q.length)), 1)[0]; got.push(i); lv.nb[i].forEach(j => { if (!seen.has(j) && G[j] === -1 && lv.t[j] !== c) { seen.add(j); Q.push(j); } }); }
      got.forEach(i => { G[i] = c; }); left[c] -= got.length; free = free.filter(i => G[i] === -1);
    }
    free.forEach(i => { const c = lv.t[i]; if (left[c]) { G[i] = c; left[c]--; } });   // 剩下的只能放對的顏色：直接算歸位
    free.filter(i => G[i] === -1).forEach(i => { const c = left.findIndex(v => v > 0); G[i] = c; left[c]--; }); return G;
  }
  // ════ 規則：S＝{ G 每格的寶石（-2 沒格子、-1 空格）, tray 盒子裡的顏色, cap } ════
  const wrong = (lv, G, i) => G[i] >= 0 && G[i] !== lv.t[i];
  function group(lv, G, i) { if (!wrong(lv, G, i)) return []; const c = G[i], o = [i], seen = new Set(o); for (let k = 0; k < o.length; k++) lv.nb[o[k]].forEach(j => { if (!seen.has(j) && G[j] === c && wrong(lv, G, j)) { seen.add(j); o.push(j); } }); return o; }
  const doneColor = (lv, G, c) => lv.t.every((v, i) => v !== c || G[i] === c);
  const capOf = (lv, G) => lv.tray + 2 * lv.pal.filter((_, c) => doneColor(lv, G, c)).length;   // 一種顏色全部歸位，盒子多 2 格
  // 搬一群：回傳每一顆怎麼飛 [{ c, from:{i}|{k}, to:{i}|{k} }]；一顆都不能動就回傳空的
  function lift(lv, S, at) {
    const g = group(lv, S.G, at), c = S.G[at], F = [], empt = k => { let b = -1, bd = 1e9; lv.t.forEach((v, i) => { if (v === k && S.G[i] === -1) { const d = Math.hypot(i % lv.w - at % lv.w, Math.floor(i / lv.w) - Math.floor(at / lv.w)); if (d < bd) { bd = d; b = i; } } }); return b; };
    for (const i of g) {
      const e = empt(c); if (e >= 0) { S.G[i] = -1; S.G[e] = c; F.push({ c, f: i, t: e }); } else if (S.tray.length < S.cap) { S.G[i] = -1; S.tray.push(c); F.push({ c, f: i, t: -1, k: S.tray.length - 1 }); } else break;
      const d = lv.t[i], q = S.G[i] === -1 ? S.tray.lastIndexOf(d) : -1; if (q >= 0) { S.tray.splice(q, 1); S.G[i] = d; F.push({ c: d, f: -1, k: q, t: i }); }   // 盒子裡剛好有這一格要的顏色
      S.cap = capOf(lv, S.G);
    }
    return F;
  }
  const clone = S => ({ G: S.G.slice(), tray: S.tray.slice(), cap: S.cap }), solved = (lv, G) => lv.t.every((v, i) => v < 0 || G[i] === v), right = (lv, G) => lv.t.reduce((a, v, i) => a + (v >= 0 && G[i] === v ? 1 : 0), 0);
  // 電腦挑一步：看哪一群搬了以後歸位最多（提示、金牌步數都用它）
  function bestMove(lv, S) { const seen = new Set(), r0 = right(lv, S.G); let b = -1, bv = -1e9; lv.t.forEach((v, i) => { if (v < 0 || seen.has(i) || !wrong(lv, S.G, i)) return; group(lv, S.G, i).forEach(j => seen.add(j)); const T = clone(S), F = lift(lv, T, i); if (!F.length) return; const q = right(lv, T.G) - r0 - .35 * (T.tray.length - S.tray.length); if (q > bv) { bv = q; b = i; } }); return b; }
  function par(lv, G) { const S = { G: G.slice(), tray: [], cap: 0 }; S.cap = capOf(lv, S.G); let n = 0; while (!solved(lv, S.G) && n < 900) { const i = bestMove(lv, S); if (i < 0) return -1; lift(lv, S, i); n++; } return n; }

  // ════ 教學 ════
  const TUT = (() => { const o = fromRows('rrrbb/rrrbb/yyybb/yyybb'), lv = add('gm-tut', '教學', 'w', o.w, o.h, o.t, o.pal); LEVELS.pop(); delete BY_ID['gm-tut']; lv.id = ''; lv.tray = 6; return lv; })();
  const TG = () => { const m = { r: 0, b: 1, y: 2 }; return [...'yybrryybrrbbbrrbbbyy'].map(c => m[c]); };   // 每一格都放錯
  const STEPS = [
    { say: '<b>① 看底色</b>　每一格的<b>底色</b>，就是這一格該放的顏色。可是寶石都放錯了！先點一下<b>閃紅框</b>的寶石。', want: 0 },
    { say: '<b>② 盒子</b>　搬走的寶石先放在下面的<b>盒子</b>。空出來的格子是<b>紅色</b>的，所以要找<b>紅寶石</b>。點一下閃紅框的紅寶石！', want: 3 },
    { say: '<b>③ 自動歸位</b>　看到了嗎？紅寶石<b>自己飛到紅色的空格</b>。放對的寶石會變大、發亮，不用再動它。再點閃紅框的寶石試試看。', want: -1 },
    { say: '<b>④ 換你了</b>　看看空格是什麼顏色，就點那個顏色的寶石。盒子滿了也別怕，<b>先找空格要的顏色</b>，一定搬得動。把它全部排好吧！', want: -2 }
  ];

  let ctx = null, g = null, ticker = 0, tab = 'w', P = new Map(), pinch = null, drag = null, raf = 0;
  const box = () => { const p = ctx.data(); if (!p.gem || typeof p.gem !== 'object') p.gem = {}; return p.gem; }, AB = 'abcdefghijklmnop';
  const saved = id => { const o = box()[id], lv = BY_ID[id]; return lv && o && !o.x && typeof o.g === 'string' && o.g.length === lv.t.length ? o : null; };
  function store() { if (!g || g.tut !== undefined || g.won || !g.dirty) return; g.dirty = 0; box()[g.lv.id] = { u: Date.now(), g: g.S.G.map(v => (v === -2 ? '.' : v === -1 ? '_' : AB[v])).join(''), b: g.S.tray.map(v => AB[v]).join(''), n: g.n, t: Math.round(g.sec), p: g.par }; ctx.save(); }
  const mk = (lv, S, o) => { S.cap = capOf(lv, S.G); return Object.assign({ lv, S, n: 0, sec: 0, par: 0, undo: [], fly: [], zoom: 1, ox: 0, oy: 0, dirty: 0, hl: -1 }, o); };
  function start(id, again) {
    const lv = BY_ID[id]; if (!lv) return; if (!ctx.data().gmTut) return learn(id);
    const s = again ? null : saved(id); if (s) g = mk(lv, { G: [...s.g].map(c => (c === '.' ? -2 : c === '_' ? -1 : AB.indexOf(c))), tray: [...(s.b || '')].map(c => AB.indexOf(c)) }, { n: s.n || 0, sec: s.t || 0, par: s.p || 0 });
    else { const G = scramble(lv, 1 + Math.floor(Math.random() * 1e9)); g = mk(lv, { G, tray: [] }, { par: par(lv, G) }); }
    ctx.enter(api, id); render(); say((s ? '歡迎回來！接著上次的地方玩。' : '點一群寶石，把它們搬到底色一樣的格子。') + (g.zoom > 1 ? '手指拖曳可以移動，「🔎 看整張」看全圖。' : ''));
  }
  function learn(next) { g = mk(TUT, { G: TG(), tray: [] }, { tut: 0, next: next || '' }); ctx.enter(api, null, true); render(); tutPaint(); }
  function tutPaint() { const b = ctx.pane && ctx.pane.querySelector('#gmTut'), st = STEPS[g.tut]; if (b && st) b.innerHTML = `<small>教學 ${g.tut + 1}／${STEPS.length}</small><div>${st.say}</div>`; }
  function tutEnd() { const nx = g.next, lv = BY_ID[nx]; ctx.data().gmTut = 1; ctx.save(); const b = ctx.pane.querySelector('#gmTut'); b.innerHTML = `<div>🎉 <b>你學會了！</b>　不會輸，也沒有倒數。玩到一半離開會記住，下次接著玩。</div><button class="btn btn-green" id="gmGo" style="min-height:56px;margin-top:8px">${lv ? `💎 開始排${ctx.esc(lv.short)}` : '💎 去選一張圖'}</button>`; b.querySelector('#gmGo').addEventListener('click', () => { if (lv) start(nx); else { g = null; ctx.back(); } }); }
  const tutWant = () => { if (g.tut === undefined || g.won) return -1; const w = STEPS[g.tut].want; return w === -1 ? bestMove(g.lv, g.S) : w; };

  // ════ 搬 ════
  function move(i) {
    if (!g || g.won || i < 0) return false; const { lv, S } = g;
    if (S.G[i] < 0) { if (lv.t[i] >= 0 && S.G[i] === -1) say(`這一格要放${dot(lv.t[i])}的寶石，點點看那個顏色！`); return false; }
    if (S.G[i] === lv.t[i]) { say('這顆已經放對了，不用動它。', 'ok'); return false; }
    const w = tutWant(); if (w >= 0 && !group(lv, S.G, w).includes(i)) { say('先點閃紅框的那一群喔！', 'warn'); tone('no'); return false; }
    const before = clone(S), r0 = right(lv, S.G), cap0 = S.cap, F = lift(lv, S, i);
    if (!F.length) { const need = [...new Set(lv.t.filter((v, k) => v >= 0 && S.G[k] === -1))]; say(`盒子滿了！先找空格要的顏色：${need.map(dot).join(' ')}`, 'warn'); tone('no'); g.need = performance.now() + 1800; anim(); return false; }
    g.undo.push({ S: before, n: g.n }); if (g.undo.length > 30) g.undo.shift(); g.n++; g.dirty++; g.hl = -1; const t = performance.now(); F.forEach((f, k) => { f.t0 = t + Math.min(k * 34, 700); f.seq = k; }); g.fly = g.fly.concat(F); tone('move', F.length);
    const up = right(lv, S.G) - r0; say(up ? `✨ ${up} 顆歸位！` : '先放進盒子，再找空格要的顏色。', up ? 'ok' : ''); if (S.cap > cap0) { say('🎁 有一種顏色全部歸位了，盒子多了 2 格！', 'ok'); setTimeout(() => tone('good'), 350); }
    if (solved(lv, S.G)) win(); else { bar(); anim(); if (g.dirty >= 4) store(); } if (g && g.tut !== undefined && !g.won && g.tut < STEPS.length - 1) { g.tut++; tutPaint(); } return true;
  }
  const dot = c => `<i class="gm-dot" style="background:${g.lv.pal[c]}"></i>`;
  const medal = (n, p) => (!p || n <= p ? '🥇' : n <= Math.ceil(p * 1.35) ? '🥈' : '🥉');
  function win() {
    g.won = true; g.dirty = 0; const me = g; anim();
    setTimeout(() => { if (g !== me) return; tone('win'); if (g.tut !== undefined) return tutEnd(); const sec = Math.max(1, Math.round(g.sec)); box()[g.lv.id] = { u: Date.now(), x: 1 }; g.result = Object.assign({ sec }, ctx.grant(g.lv, sec, g.n)); g.fly = []; g.base = 0; render(); }, Math.min(1600, 500 + me.fly.length * 36));
  }
  function undo() { if (!g || g.won || !g.undo.length) { if (g && !g.won) say('還沒有上一步。', 'warn'); return; } const u = g.undo.pop(); g.S = u.S; g.n = u.n; g.fly = []; g.hl = -1; g.dirty++; bar(); draw(); say('↶ 退回上一步。'); }
  function hint() { if (!g || g.won) return; const i = bestMove(g.lv, g.S); if (i < 0) return; g.hl = i; const s = cs(), x = i % g.lv.w, y = Math.floor(i / g.lv.w); if (x * s + g.ox < 0 || (x + 1) * s + g.ox > g.vw || y * s + g.oy < 0 || (y + 1) * s + g.oy > g.bh) { g.ox = g.vw / 2 - (x + .5) * s; g.oy = g.bh / 2 - (y + .5) * s; clampPan(); } say(`💡 搬這一群${dot(g.S.G[i])}，可以讓最多寶石歸位！`, 'ok'); draw(); }

  // ════ 畫 ════
  const wide = () => window.innerWidth >= 740 && window.innerWidth > window.innerHeight, cs = () => g.base * g.zoom;
  function fit() { g.zoom = 1; g.ox = (g.vw - cs() * g.lv.w) / 2; g.oy = (g.bh - cs() * g.lv.h) / 2; }
  function clampPan() { const s = cs(), W = s * g.lv.w, H = s * g.lv.h, m = Math.min(50, s * 2), f = (o, v, L) => (L <= v ? (v - L) / 2 : Math.min(m, Math.max(v - L - m, o))); g.ox = f(g.ox, g.vw, W); g.oy = f(g.oy, g.bh, H); }
  function zoomTo(z, x, y) { const a = cs(); z = Math.min(Math.max(3, 46 / g.base), Math.max(1, z)); x = x === undefined ? g.vw / 2 : x; y = y === undefined ? g.bh / 2 : y; const u = (x - g.ox) / a, v = (y - g.oy) / a; g.zoom = z; g.ox = x - u * cs(); g.oy = y - v * cs(); clampPan(); draw(); }
  function size() {
    const cv = ctx.pane && ctx.pane.querySelector('#gmCv'); if (!cv || !g) return; const w = cv.parentElement.clientWidth; if (!w) return; const d = Math.min(2, window.devicePixelRatio || 1), side = wide(), T = g.tut !== undefined, tr = g.won && !T ? 0 : w < 440 ? 62 : 70, lim = side ? window.innerHeight - (T || g.won ? 262 : 296) : window.innerHeight * (T ? (w < 440 ? .36 : .42) : w < 440 ? .46 : .5), h = Math.round(Math.max(240, Math.min(w * 1.15 + tr, lim))), first = !g.base;
    g.vw = w; g.vh = h; g.th = tr; g.bh = h - tr; g.d = d; cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; g.base = Math.min((w - 14) / g.lv.w, (g.bh - 14) / g.lv.h, T ? 58 : 44); if (first) { fit(); if (!g.won && g.base < 15) { g.zoom = 21 / g.base; g.ox = (g.vw - cs() * g.lv.w) / 2; g.oy = (g.bh - cs() * g.lv.h) / 2; clampPan(); } } else clampPan();/* 格子太小：一開始就放大，手指才點得到 */ g.spr = {}; draw();
  }
  const mix = (h, t, a) => `rgb(${rgb(h).map(v => Math.round(v + (t - v) * a)).join()})`;
  // 一顆寶石：自己畫的八角形切面
  function gemPic(c, s) {
    const k = c + '|' + Math.round(s * g.d); if (g.spr[k]) return g.spr[k]; const q = document.createElement('canvas'), n = q.width = q.height = Math.max(2, Math.round(s * g.d)), x = q.getContext('2d'), col = g.lv.pal[c], a = n * .06, b = n - a, m = n * .29, e = n * .3, f = n * .7, poly = (pts, fl) => { x.beginPath(); pts.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fillStyle = fl; x.fill(); }, O = [[m, a], [n - m, a], [b, m], [b, n - m], [n - m, b], [m, b], [a, n - m], [a, m]];
    poly(O, col); if (n > 9) { poly([O[7], O[0], O[1], [f, e], [e, e], [e, f], O[6]], mix(col, 255, .42)); poly([O[2], O[3], O[4], O[5], [e, f], [f, f], [f, e]], mix(col, 0, .22)); poly([[e, e], [f, e], [f, f], [e, f]], mix(col, 255, .16)); poly([[e, e], [n * .5, e], [e, n * .5]], 'rgba(255,255,255,.55)'); } x.beginPath(); O.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.strokeStyle = mix(col, 0, .45); x.lineWidth = Math.max(1, n * .035); x.stroke(); return (g.spr[k] = q);
  }
  const slot = k => { const n = g.S.cap, r = n > 14 ? 2 : 1, per = Math.ceil(n / r), s = Math.min((g.vw - 20) / per, (g.th - 14) / r, 44), x0 = (g.vw - s * per) / 2, y0 = g.bh + (g.th - s * r) / 2 + 2; return [x0 + (k % per) * s, y0 + Math.floor(k / per) * s, s]; };
  function draw() {
    const cv = ctx && ctx.pane && ctx.pane.querySelector('#gmCv'); if (!cv || !g || !g.base) return; const c = cv.getContext('2d'), s = cs(), { lv, S } = g, t = performance.now(), hid = new Set(), hidT = new Set(); g.fly = g.fly.filter(f => t < f.t0 + 300); g.fly.forEach(f => { if (f.t >= 0) hid.add(f.t); });
    const fin = g.won && g.tut === undefined, blink = Math.floor(t / 350) % 2; c.setTransform(g.d, 0, 0, g.d, 0, 0); c.fillStyle = '#efe9fb'; c.fillRect(0, 0, g.vw, g.vh); c.save(); c.beginPath(); c.rect(0, 0, g.vw, g.bh); c.clip();
    const w0 = tutWant(), tip = w0 >= 0 ? new Set(group(lv, S.G, w0)) : g.hl >= 0 ? new Set(group(lv, S.G, g.hl)) : null, need = g.need > t && blink;
    lv.t.forEach((v, i) => {
      if (v < 0) return; const x = g.ox + i % lv.w * s, y = g.oy + Math.floor(i / lv.w) * s; if (x > g.vw || y > g.bh || x < -s || y < -s) return; const q = S.G[i], ok = q === v && !hid.has(i); c.fillStyle = ok ? mix(lv.pal[v], 0, .12) : mix(lv.pal[v], 255, .18); c.fillRect(x, y, s + .4, s + .4); if (!ok && s > 7) { c.strokeStyle = 'rgba(70,50,100,.35)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, s - 1, s - 1); }
      if (q === -1 || hid.has(i)) { if (q === -1) { c.fillStyle = need ? '#fff' : mix(lv.pal[v], 0, .18); c.beginPath(); c.arc(x + s / 2, y + s / 2, s * (need ? .34 : .2), 0, 7); c.fill(); } return; }
      const z = ok ? s : s * .74; c.drawImage(gemPic(q, z), x + (s - z) / 2, y + (s - z) / 2, z, z); if (tip && tip.has(i)) { c.strokeStyle = blink ? '#ff2d55' : '#fff'; c.lineWidth = Math.max(2, s * .1); c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); }
    });
    c.restore();
    if (g.th) { c.fillStyle = '#6b4fa3'; c.fillRect(0, g.bh, g.vw, g.th); c.fillStyle = '#8a6cc4'; c.fillRect(0, g.bh, g.vw, 4); const inT = g.fly.filter(f => f.t < 0).length; for (let k = 0; k < S.cap; k++) { const [x, y, z] = slot(k); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(x + z / 2, y + z / 2, z * .42, 0, 7); c.fill(); if (k < S.tray.length && !(inT && k >= S.tray.length - inT)) c.drawImage(gemPic(S.tray[k], z * .84), x + z * .08, y + z * .08, z * .84, z * .84); } }
    g.fly.forEach(f => { const p = Math.max(0, Math.min(1, (t - f.t0) / 300)), e = p * p * (3 - 2 * p), A = k => (k >= 0 ? [g.ox + k % lv.w * s, g.oy + Math.floor(k / lv.w) * s, s] : slot(Math.min(f.k, S.cap - 1))), a = A(f.f), b = A(f.t), z = a[2] + (b[2] - a[2]) * e; if (p === 0 && f.f < 0) return; c.drawImage(gemPic(f.c, 30), a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(p * Math.PI) * 26, z * .9, z * .9); });
    if (fin) { /* 完成：整張都是亮的 */ }
  }
  function anim() { cancelAnimationFrame(raf); const f = () => { if (!g || !ctx.pane) return; draw(); if (g.fly.length || g.need > performance.now()) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  function thumb(cv, lv, s, px) { const d = Math.min(2, window.devicePixelRatio || 1), z = px * d / Math.max(lv.w, lv.h), c = cv.getContext('2d'); cv.width = cv.height = px * d; cv.style.width = cv.style.height = px + 'px'; const X = (cv.width - z * lv.w) / 2, Y = (cv.height - z * lv.h) / 2, won = s === 1; lv.t.forEach((v, i) => { if (v < 0) return; const ok = won || (s && s.g[i] === AB[v]); c.globalAlpha = ok ? 1 : .3; c.fillStyle = lv.pal[v]; c.fillRect(X + i % lv.w * z, Y + Math.floor(i / lv.w) * z, z + .5, z + .5); }); }

  // ════ 手指、滑鼠：點＝搬，拖＝移動畫面，兩指＝放大 ════
  // 手指沒點準：附近（約 16 點以內）有放錯的寶石就算點到它
  const pick = (x, y) => { const k = at(x, y), G = g.S.G, t = g.lv.t; if (k >= 0 && wrong(g.lv, G, k)) return k; const s = cs(); if (y > g.bh || s > 32) return k; let b = -1, bd = 16; t.forEach((v, i) => { if (v < 0 || !wrong(g.lv, G, i)) return; const d = Math.hypot(Math.max(0, Math.abs(g.ox + (i % g.lv.w + .5) * s - x) - s / 2), Math.max(0, Math.abs(g.oy + (Math.floor(i / g.lv.w) + .5) * s - y) - s / 2)); if (d < bd) { bd = d; b = i; } }); return b >= 0 ? b : k; };
  const at = (x, y) => { if (y > g.bh) return -1; const s = cs(), a = Math.floor((x - g.ox) / s), b = Math.floor((y - g.oy) / s); return a < 0 || b < 0 || a >= g.lv.w || b >= g.lv.h ? -1 : b * g.lv.w + a; };
  function bind(cv) {
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => { if (!g || e.button > 0) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } const p = pos(e); P.set(e.pointerId, p); if (P.size === 2) { const [a, b] = [...P.values()]; drag = null; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: g.zoom, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; } if (P.size === 1) drag = { id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y, m: false }; });
    cv.addEventListener('pointermove', e => {
      if (!g || !P.has(e.pointerId)) return; const p = pos(e); P.set(e.pointerId, p); if (pinch && P.size === 2) { const [a, b] = [...P.values()], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; g.ox += x - pinch.x; g.oy += y - pinch.y; pinch.x = x; pinch.y = y; zoomTo(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, x, y); return; }
      if (!drag || drag.id !== e.pointerId) return; if (!drag.m && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 14) drag.m = true; if (drag.m) { g.ox += p.x - drag.x; g.oy += p.y - drag.y; clampPan(); draw(); } drag.x = p.x; drag.y = p.y;
    });
    const up = ok => e => { P.delete(e.pointerId); if (P.size < 2) pinch = null; const d = drag; if (d && d.id === e.pointerId) { drag = null; if (ok && !d.m && g) move(pick(d.x0, d.y0)); } }; cv.addEventListener('pointerup', up(true)); cv.addEventListener('pointercancel', up(false));
    cv.addEventListener('wheel', e => { if (!g) return; e.preventDefault(); const p = pos(e); zoomTo(g.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p.x, p.y); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  }
  let ac = null;
  function tone(k, n) { if (window.PUPPY_SOUND_OFF) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, S = [659, 784, 880, 988, 1175, 1319], L = k === 'move' ? Array.from({ length: Math.min(12, n) }, (_, i) => [S[i % 6], i * .045, .07, .05]) : { no: [[220, 0, .1, .07]], good: [[784, 0, .1, .1], [1047, .1, .2, .1]], win: [[523, 0, .14, .13], [659, .13, .14, .13], [784, .26, .14, .13], [1047, .39, .35, .13]] }[k]; L.forEach(([f, d, l, v]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sine'; o.frequency.value = f; q.gain.setValueAtTime(.0001, t + d); q.gain.exponentialRampToValueAtTime(v, t + d + .01); q.gain.exponentialRampToValueAtTime(.0001, t + d + l); o.connect(q); q.connect(ac.destination); o.start(t + d); o.stop(t + d + l + .02); }); } catch (e) { /* 忽略 */ } }

  // ════ 畫面 ════
  function css() {
    if (document.getElementById('gmCss')) return; const s = document.createElement('style'); s.id = 'gmCss';
    s.textContent = `.gm-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;align-items:center}.gm-row button.gm-t{min-height:48px;border:3px solid #cfc0ea;border-radius:16px;background:#fff;font:inherit;font-weight:900;color:#43305f;padding:4px 14px;cursor:pointer}.gm-t small{display:block;font-weight:700;color:#7d6c98;font-size:.78rem}.gm-row button.on{background:#6b4fa3;border-color:#6b4fa3;color:#fff}.gm-row button.on small{color:#e6dbfb}
.gm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;margin-top:8px}.gm-card{position:relative;background:#f7f3ff;border:3px solid #ddd0f3;border-radius:18px;padding:10px 6px 8px;font:inherit;cursor:pointer;text-align:center;color:#43305f;line-height:1.35}.gm-card b{display:block}.gm-card small{color:#7d6c98}.gm-card canvas{display:block;margin:0 auto 4px}.gm-card.ok{background:#fffdf3;border-color:#f2b632}.gm-card.go{border-color:#ff9f1c}.gm-card.me:before{content:"💖";position:absolute;right:6px;top:4px}
.pz-play.gm{scroll-margin-top:150px}.gm-cv{border:8px solid #6b4fa3;border-radius:20px;overflow:hidden;background:#efe9fb}.gm-cv canvas{display:block;width:100%;touch-action:none;cursor:pointer}.gm-main{display:flex;flex-direction:column;scroll-margin-top:202px}.gm-side{display:contents}.gm-main .gm-tut{order:1}.gm-main .gm-cv{order:2}.gm-main .pz-msg{order:3;min-height:1.7em;margin:6px 0}.gm-main .gm-tools,.gm-main .pz-result{order:4}
.gm-tut{background:#f3ecff;border:3px solid #b79be6;border-radius:18px;padding:10px 16px;margin:0 0 8px;font-size:1.12rem;line-height:1.6;color:#43305f}.gm-tut small{color:#8a6cc4;font-weight:900}.gm-bar{height:14px;border-radius:9px;background:#e4daf5;overflow:hidden;margin:8px 0}.gm-bar i{display:block;height:100%;background:linear-gradient(90deg,#b07cf0,#ff7fb0);transition:width .3s}.gm-dot{display:inline-block;width:1.15em;height:1.15em;border-radius:30%;border:2px solid #43305f;vertical-align:-.2em;margin:0 3px}
.gm-tools{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.gm-tools button{min-height:50px}@media(min-width:740px) and (orientation:landscape){.gm-main{flex-direction:row;gap:12px;align-items:flex-start}.gm-main .gm-cv{order:0;flex:1 1 auto;min-width:0}.gm-side{display:block;flex:0 0 300px;max-width:300px}.gm-tut{font-size:1.06rem;line-height:1.55;padding:8px 12px}.gm-tools{justify-content:flex-start;gap:6px}}`;
    document.head.appendChild(s);
  }
  const say = (t, k) => { const m = ctx.pane && ctx.pane.querySelector('#gmMsg'); if (m) { m.innerHTML = t; m.className = 'pz-msg' + (k ? ' ' + k : ''); } };
  function bar() { const p = ctx.pane, v = right(g.lv, g.S.G) / g.lv.total * 100, b = p.querySelector('#gmBar'), s = p.querySelector('#gmStep'); if (b) b.style.width = v + '%'; if (s) s.textContent = `${Math.floor(v)}%　${g.n} 步（🥇 ${g.par} 步以內）`; }
  function homeHtml() {
    const now = window.PuppyStitchPet ? window.PuppyStitchPet() : '', L = LEVELS.filter(l => l.z === tab).sort((a, b) => (b.pid && b.pid === now ? 1 : 0) - (a.pid && a.pid === now ? 1 : 0)), fin = LEVELS.filter(l => ctx.wins(l.id)).length, bm = ctx.data().bestm || {};
    return `<h3 class="pz-h3">💎 汪汪寶石畫</h3><p class="section-sub" style="margin-top:0">寶石都放錯位置了！<b>點一群寶石，把它們搬到底色一樣的格子</b>，全部歸位，圖案就會亮起來。不倒數、不會輸，想一想怎麼搬，步數可以更少。已經完成 <b>${fin}／${LEVELS.length}</b> 張。</p>
      <div class="gm-row"><button class="btn btn-green" data-gt style="min-height:52px">📗 教學：怎麼玩？</button>${ctx.freeTag}</div>
      <div class="gm-row">${Object.keys(Z).map(z => `<button type="button" class="gm-t${z === tab ? ' on' : ''}" data-gz="${z}">${Z[z].ico} ${Z[z].n}<small>${Z[z].d}　⭐${Z[z].stars}</small></button>`).join('')}</div>
      <div class="gm-list">${L.map(l => { const s = saved(l.id), w = ctx.wins(l.id); return `<button type="button" class="gm-card${w ? ' ok' : ''}${s ? ' go' : ''}${l.pid && l.pid === now ? ' me' : ''}" data-gm="${l.id}"><canvas></canvas><b>${ctx.esc(l.short)}</b><small>${s ? '💎 玩到一半' : w ? `✨ 最少 ${bm[l.id] || '—'} 步` : `${l.total} 顆・${l.pal.length} 色`}</small></button>`; }).join('')}</div>`;
  }
  function render() {
    const pane = ctx.pane; if (!pane || !g) return; css(); const T = g.tut !== undefined, L = g.lv, W = g.won && !T; P.clear(); drag = pinch = null;
    pane.innerHTML = `<div class="card-box pz-play gm"><div class="pz-top"><b class="pz-title">💎 ${T ? '寶石畫教學' : ctx.esc(L.short)}</b>${T || W ? '' : '<span class="pz-stat" id="gmStep"></span>'}<button class="btn btn-soft pz-quit" id="gmQuit">🏠 ${T ? '先不看了' : '回益智選單'}</button></div>${T || W ? '' : '<div class="gm-bar"><i id="gmBar"></i></div>'}
      <div class="gm-main"><div class="gm-cv"><canvas id="gmCv" aria-label="寶石畫的板子"></canvas></div><div class="gm-side">${T ? '<div class="gm-tut" id="gmTut" role="status"></div>' : ''}${W ? '<div class="pz-result" id="gmRes"></div>' : `<div class="pz-msg" id="gmMsg" role="status"></div><div class="gm-tools">${T ? '' : '<button class="btn btn-soft" data-b="hint">💡 提示</button><button class="btn btn-soft" data-b="undo">↶ 退一步</button><button class="btn btn-soft" data-b="in">🔍＋</button><button class="btn btn-soft" data-b="out">🔍－</button><button class="btn btn-soft" data-b="all">🔎 看整張</button><button class="btn btn-soft" data-b="help">📗 教學</button>'}</div>`}</div></div></div>`;
    bind(pane.querySelector('#gmCv')); const B = { hint, undo, all: () => { if (g.zoom > 1.01) { g.back = [g.zoom, g.ox, g.oy]; fit(); } else if (g.back) { [g.zoom, g.ox, g.oy] = g.back; clampPan(); } draw(); }, in: () => zoomTo(g.zoom * 1.4), out: () => zoomTo(g.zoom / 1.4), help: () => { const id = g.lv.id; g.dirty = g.dirty || (g.n ? 1 : 0); store(); learn(id); } };
    pane.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => { if (g) B[b.dataset.b](); }));
    pane.querySelector('#gmQuit').addEventListener('click', () => { if (g && g.tut !== undefined) { ctx.data().gmTut = 1; ctx.save(); const n = g.next; if (n && BY_ID[n]) { start(n); return; } } store(); g = null; ctx.back(); });
    size(); if (!T && !W) bar(); if (W) result(); if (T && !g.won) tutPaint(); ctx.focus();
    const top = () => { const k = ctx.pane && ctx.pane.querySelector(wide() ? '.gm' : '.gm-main'); if (k) k.scrollIntoView({ block: 'start' }); }; top(); setTimeout(top, 60);
  }
  function result() {
    const b = ctx.pane.querySelector('#gmRes'), r = g.result || {}, L = LEVELS.filter(l => l.z === g.lv.z), nx = L.slice(L.indexOf(g.lv) + 1).concat(L).find(l => !ctx.wins(l.id));
    b.innerHTML = `<div class="pz-win">🎉 ${ctx.esc(g.lv.short)}完成了！</div><div class="ty-result-grid"><div><b>${medal(g.n, g.par)} ${g.n}</b><span>步（🥇 ${g.par}）</span></div><div><b>${ctx.fmtTime(r.sec || 1)}</b><span>用時</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}<div class="pz-result-btns"><button class="btn btn-soft" id="gmList">🖼️ 選圖</button><button class="btn btn-soft" id="gmAgain">🔁 再玩一次</button>${nx ? `<button class="btn btn-orange" id="gmNext">💎 下一張：${ctx.esc(nx.short)}</button>` : ''}</div>`;
    b.querySelector('#gmList').addEventListener('click', () => { g = null; ctx.back(); }); b.querySelector('#gmAgain').addEventListener('click', () => start(g.lv.id, true)); if (nx) b.querySelector('#gmNext').addEventListener('click', () => start(nx.id));
  }
  const api = {
    saves: true,   // v3.180.0：會存進度 → 時間到只多給 2 分鐘（playtime.js）
    attach(c) { ctx = c; if (!ticker) ticker = setInterval(() => { if (!g || !ctx.pane || !ctx.pane.getClientRects().length || document.hidden) return; if (!g.won && g.tut === undefined) g.sec += .35; if (!g.won && (g.tut !== undefined || g.hl >= 0) && !g.fly.length) draw(); }, 350); let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (g && ctx.pane && ctx.pane.getClientRects().length) size(); }, 200); }); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); }); window.addEventListener('pagehide', store); },
    home(el) { css(); el.innerHTML = homeHtml(); el.querySelectorAll('[data-gm]').forEach(b => { const lv = BY_ID[b.dataset.gm]; thumb(b.querySelector('canvas'), lv, saved(lv.id) || (ctx.wins(lv.id) ? 1 : 0), 96); b.addEventListener('click', () => start(lv.id)); }); el.querySelectorAll('[data-gz]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.gz; api.home(el); })); el.querySelector('[data-gt]').addEventListener('click', () => learn()); },
    render() { if (g) render(); else ctx.back(); }, isPlaying() { return !!g && !g.won; }, isFree() { return !!g && g.tut !== undefined; }, hide() { store(); }, LEVELS,
    _t: { start, learn, move, hint, undo, scramble, lift, group, bestMove, par, capOf, solved, right, wrong, store, saved, BY_ID, STEPS, TUT, TG, game: () => g, cs: () => cs(), PICS }
  };
  window.PuppyGem = api;
})();
