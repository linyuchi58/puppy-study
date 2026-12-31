// 《汪汪小精靈 學習小伙伴》✍️ 筆順小教練（v3.150.0 正式版；v3.149.0 是 10 個字的試作版）
// 老師 2026-12-31 06:33「老師試玩版測試很厲害耶，可以正式做了」；06:34「不要浮濫」；06:35「一邊看完練習，立刻測驗那個字，其實不準，會容易忘記」；06:37「連續6個字都正確就給一顆星星，只要有一個字出現錯誤就重新計算」。
// 規則：
//   ‧ 練習：一筆一筆看，先有底字，再自己寫。練習沒有星星；當天練過（或看過示範）的字，隔天才能測。
//   ‧ 測驗：看注音和句子寫國字，不顯示答案。第一次寫對＝🌱 發芽；隔 GAP 天以上再寫對＝🌳 真的學會，以後不再考（所以不能一直寫同一個字換星星）。
//   ‧ 寫錯：發芽的退回去，隔天才能再測。連續 RUN 個字寫對給 1⭐，錯 1 個從 0 算起；整課都真的學會再加 1⭐（一課一次）；每天最多 MAX⭐（老師 06:46「照建議」）。
//   ‧ 隨堂測驗（老師選範圍，網址 #bi=h4a.7.8-10）：不管有沒有練過都能寫，不給星星、不影響發芽；成績送給老師，會註明當天練過的字。
// 紀錄 state.bi = { c: { 字: { p 最近練習日, a 發芽日, x 最近寫錯日, m 學會日, n 測驗次數, w 寫錯次數, e: { 錯的地方: 次數 } } }, ok 寫對總數, base 上次歸零時的寫對總數, s 一共得到幾顆星（冰壺大師的條件用）, L: { 課: 1 已領整課獎勵 }, day: { 日期: 星星 } }
//   （雲端合併：日期取晚的、數字取大的；連續幾個字＝ok－base，兩個都只會變大，所以合併不會把「歸零」蓋掉）
// 批改在 stroke_grade.js；筆畫資料 v3.153.0 起一課一個檔（bi/課.js，約 25 KB），練習或測驗那一課才下載，全班一起測驗才不會塞車。資料由 tools/zi/build_zi.py 產生。
(function () {
  'use strict';
  const G = window.PuppyStrokeGrade, ZA = window.PuppyZi; if (!G || !ZA) return;
  const Z = ZA._t, LS = Z.LS, C = Z.C, B = Z.B, LBY = {}; LS.forEach(l => { LBY[l.k] = l; });
  const GAP = 3, RUN = 6, MAX = 5, VER = 1, NS = 'http://www.w3.org/2000/svg', ALL = Z.ALL, les = Z.les;
  let ctx = null, ov = null, st = null, homeEl = null, ac = null, link = null;
  const D = () => window.PUPPY_STROKES || {}, pad = n => String(n).padStart(2, '0'), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => dstr(new Date()), since = s => Math.round((new Date(today() + 'T12:00:00') - new Date(s + 'T12:00:00')) / 864e5);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x), get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } };
  const UL = LS.map(l => ({ id: l.k, has: new Set(l.c) }));
  const load = cs => Promise.all([Z.need(cs)].concat(Z.cover(cs.filter(c => !D()[c]), UL).map(k => Z.loadJs(`bi/${k}.js`))));
  const loadAll = () => Z.loadAll().then(() => Promise.all(LS.map(l => Z.loadJs(`bi/${l.k}.js`))));   // 自動檢查用
  const note = t => { const e = document.getElementById('skErr'); if (e) e.textContent = t; };

  // ── 紀錄 ──
  const H = () => ctx.host();
  function data() { const s = H().getState(); if (!obj(s.bi)) s.bi = {}; const d = s.bi; if (!obj(d.c)) d.c = {}; if (!obj(d.day)) d.day = {}; if (!obj(d.L)) d.L = {}; d.ok = +d.ok || 0; d.base = +d.base || 0; Object.keys(d.day).forEach(k => { if (!(since(k) < 8)) delete d.day[k]; }); return d; }
  const rec = c => { const d = data(); return obj(d.c[c]) ? d.c[c] : (d.c[c] = {}); }, peek = c => { const r = data().c[c]; return obj(r) ? r : {}; };
  const streak = () => { const d = data(); return Math.max(0, d.ok - d.base); };
  // 0 還沒開始／1 發芽／2 真的學會
  const stage = c => { const r = peek(c); return r.m ? 2 : r.a && (!r.x || r.a > r.x) ? 1 : 0; };
  // 今天能不能測：'' 可以；其他＝原因
  function lock(c) { const r = peek(c), s = stage(c), t = today(); if (s === 2) return 'done'; if (r.x === t) return 'wrong'; if (r.p === t) return 'today'; if (s === 1 && since(r.a) < GAP) return 'wait'; return ''; }
  const ready = cs => { const a = [...new Set(cs)].filter(c => !lock(c)); return shuffle(a.filter(c => stage(c) === 1)).concat(shuffle(a.filter(c => stage(c) !== 1))); };
  const dues = () => Object.keys(data().c).filter(c => ALL.has(c) && stage(c) === 1 && !lock(c));
  const weak = () => Object.keys(data().c).filter(c => ALL.has(c) && stage(c) !== 2 && peek(c).w > 0).sort((a, b) => peek(b).w - peek(a).w);
  function practised(c) { const r = rec(c); if (r.p !== today()) { r.p = today(); H().save(); } }
  // 整課都學會了：一課加 1 顆（今天領滿了就等明天打開時再給）
  function pay() {
    const d = data(), t = today(), got = [], used = new Set([].concat(...LS.filter(l => d.L[l.k] === 1).map(l => l.c)));
    LS.forEach(l => { if (!d.L[l.k] && l.c.every(c => stage(c) === 2)) { if (l.c.filter(c => !used.has(c)).length * 2 < l.c.length) { d.L[l.k] = 2; return; }   // v3.153.0：三家課本的字會重複，超過一半是別課已經給過星星的字，就只蓋章、不再給星星
      if ((d.day[t] || 0) >= MAX) return; l.c.forEach(c => used.add(c)); d.L[l.k] = 1; d.s = (+d.s || 0) + 1; d.day[t] = (d.day[t] || 0) + 1; got.push(l); } });
    got.forEach(l => H().award(0, 1, 'puzzle', `筆順小教練：《${l.t}》整課學會`, '國語教室／筆順小教練')); if (got.length) H().save(); return got;
  }
  // 一個字測完：回傳 { up: 0／1／2, star, streak }
  function mark(c, ok, errs) {
    const d = data(), r = rec(c), t = today(); let up = 0, star = 0; if (lock(c)) return { up, star, streak: streak() };
    r.n = (+r.n || 0) + 1;
    if (ok) { if (stage(c) === 1) { r.m = t; up = 2; } else { r.a = t; up = 1; } d.ok++; if (d.ok - d.base >= RUN && (d.day[t] || 0) < MAX) { d.base = d.ok; d.s = (+d.s || 0) + 1; d.day[t] = (d.day[t] || 0) + 1; star = 1; } }
    else { r.w = (+r.w || 0) + 1; r.x = t; d.base = d.ok; if (!obj(r.e)) r.e = {}; (errs || []).slice(0, 3).forEach(e => { if (r.e[e] || Object.keys(r.e).length < 6) r.e[e] = (r.e[e] || 0) + 1; }); }
    if (star) try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('bi:' + d.day[t], `筆順小教練：連續 ${RUN} 個字寫對`, { gr: 4 }); } catch (e) { /* 忽略 */ }   // v3.157.0：⏰ 寫字也加益智遊戲時間
    if (star) H().award(8, 1, 'puzzle', `筆順小教練：連續 ${RUN} 個字寫對`, '國語教室／筆順小教練'); H().save(); const les = up === 2 ? pay() : []; if ((star || les.length) && window.PuppyCurl) try { window.PuppyCurl.check(); } catch (e) { /* 忽略 */ } return { up, star, les, streak: star ? RUN : streak() };
  }

  // ── 批改 ──
  const model = c => D()[c].m.map(m => m.map(p => [p[0], 900 - p[1]]));
  function judge(us, c) {
    const M = model(c), t = D()[c].t; let r = G.grade(us, M);
    if (!r.ok && t) { const W = M.slice(); [W[t[0]], W[t[1]]] = [W[t[1]], W[t[0]]]; const q = G.grade(us, W); if (q.errs.length < r.errs.length) r = q; }
    const far = r.errs.filter(e => ['miss', 'extra', 'shape'].includes(e.t)).length; r.other = !r.ok && far >= Math.max(3, Math.ceil(M.length * 0.5)); return r;
  }
  const code = e => (e.t === 'extra' ? '多寫一筆' : `第${e.m.map(x => x + 1).join('、')}筆${{ order: '順序', rev: '方向', miss: '少寫', shape: '形狀', fold: '轉折', join: '連在一起', split: '分成兩次' }[e.t] || '不對'}`);
  const codes = r => (r.other ? ['寫成別的字'] : r.errs.map(code));

  // ── 小工具 ──
  const $ = s => ov.querySelector(s), quiet = () => !!window.PUPPY_SOUND_OFF;
  function beep(fs, type, vol) { if (quiet()) return; try { const A = window.AudioContext || window.webkitAudioContext; ac = ac || new A(); if (ac.state === 'suspended') ac.resume(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.1; o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2); }); } catch (e) { /* 忽略 */ } }
  const WIN = [523, 659, 784, 1047], el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const pts = p => p.map(q => q[0].toFixed(0) + ',' + q[1].toFixed(0)).join(' '), wipe = id => { const g = $('#' + id); while (g.firstChild) g.firstChild.remove(); return g; };
  const say = (h, k) => { const e = $('#skSay'); e.innerHTML = h; e.className = 'sk-say ' + (k || ''); };
  const outline = (g, c, i, fill) => el('path', { d: D()[c].s[i], transform: 'translate(0,900) scale(1,-1)', fill }, g);
  const ink = (p, col) => (p.length > 1 && G.len(p) > 2 ? el('polyline', { points: pts(p), fill: 'none', stroke: col, 'stroke-width': 34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, $('#skInk')) : el('circle', { cx: p[0][0], cy: p[0][1], r: 17, fill: col }, $('#skInk')));
  const prompt = c => Z.fill(c, `<span class="zi-z">${Z.zv(C[c][0])}</span>`);
  // 示範：照骨架把外形一筆一筆刷出來
  function demo(c, list, done) {
    const run = ++st.run, g = wipe('skDemo'), M = model(c); let n = 0;
    const next = () => {
      if (!ov || run !== st.run) return; if (n >= list.length) { setTimeout(() => { if (ov && run === st.run) { wipe('skDemo'); if (done) done(); } }, 800); return; }
      const i = list[n++], id = 'skClip' + i; outline(el('clipPath', { id }, g), c, i, '#000');
      const L = G.len(M[i]) + 60, p = el('polyline', { points: pts(M[i]), fill: 'none', stroke: '#1c7ed6', 'stroke-width': 150, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'clip-path': `url(#${id})`, 'stroke-dasharray': L, 'stroke-dashoffset': L }, g);
      const dot = el('circle', { cx: M[i][0][0], cy: M[i][0][1], r: 26, fill: '#e8590c' }, g), ms = Math.max(list.length > 12 ? 260 : 420, L * (list.length > 12 ? 0.8 : 1.15)), t0 = performance.now();
      const f = t => { if (!ov || run !== st.run) return; const k = Math.max(0, Math.min(1, (t - t0) / ms)); p.setAttribute('stroke-dashoffset', L * (1 - k)); if (k < 1) requestAnimationFrame(f); else { dot.remove(); setTimeout(next, 130); } }; requestAnimationFrame(f);
    }; next();
  }
  const stopDemo = () => { st.run++; wipe('skDemo'); };

  // ── 寫字的格子 ──
  function board(onStroke, can) {
    const b = $('#skPad'); let cur = null, id = null, pen = false, line = null;
    const pos = e => { const r = b.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 1024]; };
    b.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') pen = true; else if (pen && e.pointerType === 'touch') return;   // 用觸控筆時，手掌碰到不算
      if (cur && e.pointerType === 'pen') { if (line) line.remove(); cur = null; }
      if (cur || !can() || (e.button !== 0 && e.pointerType === 'mouse')) return; e.preventDefault(); stopDemo(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } id = e.pointerId; cur = [pos(e)]; line = el('polyline', { points: pts(cur), fill: 'none', stroke: '#24304f', 'stroke-width': 34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, $('#skInk'));
    });
    b.addEventListener('pointermove', e => { if (!cur || e.pointerId !== id) return; e.preventDefault(); const es = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (es.length ? es : [e]).forEach(x => { const q = pos(x), z = cur[cur.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) > 3) cur.push(q); }); line.setAttribute('points', pts(cur)); });
    const end = ok => e => { if (!cur || e.pointerId !== id) return; const p = cur; cur = null; if (line) line.remove(); if (ok) onStroke(p); };
    b.addEventListener('pointerup', end(true)); b.addEventListener('pointercancel', end(false)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  const PAD = '<svg id="skPad" class="sk-pad" viewBox="0 0 1024 1024" aria-label="寫字的格子"><rect width="1024" height="1024" fill="#fffdf7"/><path d="M512 0V1024M0 512H1024" stroke="#ffc9c9" stroke-width="5" stroke-dasharray="22 16"/><g id="skGuide"/><g id="skDone"/><g id="skDemo"/><g id="skInk"/><g id="skNum"/><rect x="5" y="5" width="1014" height="1014" fill="none" stroke="#e03131" stroke-width="10"/></svg>';
  const btn = (id, t, k) => `<button type="button" class="sk-b ${k || ''}" id="${id}">${t}</button>`;
  function shell(title, tag, side, tools) {
    css(); if (ov) ov.remove(); ov = document.createElement('div'); ov.className = 'sk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
    ov.innerHTML = `<div class="sk-top"><b>${title}</b><span class="sk-tag">${tag}</span>${btn('skX', '✕ 離開', 'dark')}</div><div class="sk-main">${side ? `<div class="sk-side">${side}</div>` : ''}<div class="sk-center"><div class="sk-ask" id="skAsk" hidden></div><div class="sk-say" id="skSay" role="status"></div>${PAD}<div class="sk-row sk-tools">${tools}</div><div class="sk-src">筆畫資料：AnimCJK、Make Me a Hanzi（<a href="./ARPHICPL.txt" target="_blank" rel="noopener">Arphic Public License</a>）</div></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('sk-on');
  }
  // 🐞 回報時自動附上：哪個字、怎麼判的、學生的筆跡（每筆 6 點，每點兩個字元 0～63）。視窗裡不顯示，免得測驗洩漏答案
  const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', enc = us => us.map(p => G.resample(p, 6).map(q => q.map(v => A64[Math.max(0, Math.min(63, Math.round(v / 1023 * 63)))]).join('')).join('')).join('.');
  function bugInfo() {
    const o = { where: '📚 國語教室', level: '筆順小教練', auto: '' }; if (!st) return o;
    if (st.mode === 'learn') { o.level = `筆順練習「${st.c}」`; o.auto = `字：${st.c}｜寫到第 ${st.k + 1} 筆${st.bad ? `｜上一次判：第 ${st.bad.k + 1} 筆 ${st.bad.s}｜筆跡:${enc([st.bad.p])}` : ''}`; }
    else if (st.rec || st.i >= st.cs.length) { o.level = '筆順測驗的結果'; o.auto = st.log.map(x => x.c + (x.ok ? '對' : `錯（${x.why.join('、')}）`)).join(' ').slice(0, 500); }
    else { const c = st.cs[st.i], g = st.log[st.i]; o.level = `筆順測驗 第 ${st.i + 1} 個字`; o.auto = `字：${c}｜${g ? (g.ok ? '判對' : '判錯：' + g.why.join('、')) : '還沒批改'}${st.us.length ? `｜筆跡:${enc(st.us)}` : ''}`; }
    return o;
  }
  function close() { if (!ov) return; if (st) st.run++; ov.remove(); ov = null; st = null; document.body.classList.remove('sk-on'); home(homeEl); }
  const fail = () => note('📶 筆順沒有下載成功，請檢查網路，再按一次。');

  // ── 練習 ──
  const ICO = ['', '🌱', '🌳'], face = c => ICO[stage(c)] || (lock(c) === 'wrong' || lock(c) === 'today' ? '🌙' : '');
  function practise(cs, title) {
    note('⏳ 下載筆順中…'); load(cs).then(() => {
      note(''); if (ov || !cs.length) return; st = { mode: 'learn', cs, c: cs[0], run: 0 };
      shell('✏️ 筆順練習', esc(title), `<div class="sk-chars">${cs.map(c => `<button type="button" data-c="${c}"><span>${c}</span><small></small></button>`).join('')}</div>`, btn('skDemoB', '▶️ 看示範') + btn('skHint', '💡 提示這一筆') + btn('skGuideB', '') + btn('skAgain', '🔄 重寫') + btn('skNext', '下一個字 ▶', 'go') + '<a class="sk-b" id="skMoe" target="_blank" rel="noopener">🔎 教育部筆順</a>');
      board(pStroke, () => st.k < model(st.c).length); $('#skX').onclick = close; ov.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => pStart(b.dataset.c, true); });
      $('#skDemoB').onclick = () => demo(st.c, D()[st.c].s.map((_, i) => i)); $('#skHint').onclick = () => { if (st.k < model(st.c).length) demo(st.c, [st.k]); }; $('#skGuideB').onclick = () => pStart(st.c, !st.guide); $('#skAgain').onclick = () => pStart(st.c, st.guide); $('#skNext').onclick = () => pStart(st.cs[(st.cs.indexOf(st.c) + 1) % st.cs.length], true);
      pStart(cs[0], true); demo(st.c, D()[st.c].s.map((_, i) => i));
    }, fail);
  }
  function pStart(c, guide) { st.run++; st.bad = null; st.c = c; st.guide = guide; st.k = 0; st.miss = 0; wipe('skDemo'); practised(c); pPaint(); say(guide ? `照順序描「<b>${c}</b>」：第 1 筆` : `不看底字，自己寫「<b>${c}</b>」`); }
  function pPaint() {
    const n = model(st.c).length, g = wipe('skGuide'), d = wipe('skDone'); wipe('skInk'); if (st.guide) for (let i = 0; i < n; i++) outline(g, st.c, i, '#dfe4ea'); for (let i = 0; i < st.k; i++) outline(d, st.c, i, '#24304f');
    ov.querySelectorAll('[data-c]').forEach(b => { b.classList.toggle('on', b.dataset.c === st.c); b.querySelector('small').textContent = face(b.dataset.c) || model(b.dataset.c).length + '畫'; });
    $('#skGuideB').textContent = st.guide ? '🙈 不看底字' : '👀 看底字'; $('#skNext').hidden = st.cs.length < 2; $('#skHint').hidden = st.k >= n; $('#skMoe').href = 'https://stroke-order.learningweb.moe.edu.tw/dictView.jsp?ID=' + st.c.codePointAt(0);
  }
  function pStroke(p) {
    const M = model(st.c), t = D()[st.c].t; let r = G.one(p, M, st.k);
    if (!r.ok && t && st.k === t[0] && !st.sw) { const W = M.slice(); [W[t[0]], W[t[1]]] = [W[t[1]], W[t[0]]]; const q = G.one(p, W, st.k); if (q.ok) { r = q; say('對了！', 'ok'); } }
    if (r.ok) {
      st.k++; st.miss = 0; pPaint(); if (st.k < M.length) { say(`對了！接著寫第 ${st.k + 1} 筆`, 'ok'); beep([784], 'sine'); return; }
      beep(WIN); if (st.guide) { say(`🎉 描對了！換你<b>不看底字</b>寫一次`, 'ok'); const c = st.c, run = ++st.run; setTimeout(() => { if (ov && st && st.run === run && st.c === c) pStart(c, false); }, 1300); } else say(`🎉 「<b>${st.c}</b>」練好了！${stage(st.c) === 2 ? '' : '明天來測驗，看看還記不記得。'}`, 'ok'); return;
    }
    st.bad = { k: st.k, s: r.s, p }; if (r.t !== 'tiny') st.miss++; pPaint(); const e = ink(p, '#ff8787'); setTimeout(() => e.remove(), 700); say('✋ ' + r.s, 'no'); beep([240, 200], 'sawtooth', 0.05); if (st.miss >= 2) demo(st.c, [st.k]);
  }

  // ── 測驗（klass＝老師的隨堂測驗）──
  function test(cs, title, klass) {
    note('⏳ 下載題目中…'); load(cs).then(() => {
      note(''); if (ov || !cs.length) return; st = { mode: 'test', cs, i: 0, run: 0, res: null, us: [], log: [], klass, t0: Date.now() };
      shell(klass ? '📝 隨堂測驗' : '📝 筆順測驗', esc(title), '', btn('skOk', '✅ 寫完了', 'go') + btn('skUndo', '↩️ 擦掉上一筆') + btn('skAgain', '🔄 重寫') + btn('skVoice', '🔊 唸給我聽') + btn('skNo', '🤔 我不會寫') + btn('skDemoB', '▶️ 看正確筆順') + btn('skNext', '下一個字 ▶', 'go'));
      board(p => { if (G.len(p) >= 14) st.us.push(p); tPaint(); }, () => !st.res);
      $('#skX').onclick = () => { if (klass && !st.sent && !window.confirm('離開以後，這次的測驗就不算了。確定要離開嗎？')) return; close(); };
      $('#skOk').onclick = () => tDone(false); $('#skNo').onclick = () => tDone(true); $('#skUndo').onclick = () => { st.us.pop(); tPaint(); }; $('#skAgain').onclick = () => { st.us = []; tPaint(); };
      $('#skVoice').onclick = () => window.PuppyLabKit.talk(Z.fill(st.cs[st.i], st.cs[st.i]), .85);
      $('#skDemoB').onclick = tShow; $('#skNext').onclick = () => { st.i++; if (st.i < st.cs.length) tNext(); else tEnd(); }; tNext();
    }, fail);
  }
  const lamps = n => `<span class="sk-lamps" aria-label="連續寫對 ${n} 個字">${Array.from({ length: RUN }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function tNext() { st.run++; st.res = null; st.us = []; wipe('skDemo'); $('#skInk').style.opacity = 1; $('#skNum').style.opacity = 1; const c = st.cs[st.i]; $('#skAsk').hidden = false; $('#skAsk').innerHTML = `<small>第 ${st.i + 1}／${st.cs.length} 個字　看注音，把國字寫在格子裡</small><div class="zi-s">${prompt(c)}</div>`; say(st.klass ? '照筆順寫，寫好按「寫完了」' : `連續寫對 ${lamps(streak())}`); tPaint(); }
  function tPaint() {
    wipe('skInk'); wipe('skNum'); const R = st.res, h = $('#skNum');
    st.us.forEach((p, i) => { ink(p, R ? (R.bad.has(i) ? '#e03131' : '#2f9e44') : '#24304f'); });
    if (R) st.us.forEach((p, i) => { if (!R.bad.has(i)) return; const x = Math.max(45, Math.min(979, p[0][0])), y = Math.max(45, Math.min(979, p[0][1])); el('circle', { cx: x, cy: y, r: 38, fill: '#e03131', stroke: '#fff', 'stroke-width': 6 }, h); el('text', { x, y: y + 17, 'text-anchor': 'middle', 'font-size': 48, 'font-weight': 900, fill: '#fff' }, h).textContent = i + 1; });
    ['skOk', 'skUndo', 'skAgain'].forEach(k => { $('#' + k).hidden = !!R || !st.us.length; }); $('#skVoice').hidden = !!R; $('#skNo').hidden = !!R || !!st.us.length; $('#skDemoB').hidden = !R || R.ok; $('#skNext').hidden = !R; $('#skNext').textContent = st.i + 1 < st.cs.length ? '下一個字 ▶' : '看結果 ▶';
  }
  function tShow() { const c = st.cs[st.i]; $('#skInk').style.opacity = .12; $('#skNum').style.opacity = .12; demo(c, D()[c].s.map((_, i) => i), () => { $('#skInk').style.opacity = 1; $('#skNum').style.opacity = 1; }); }
  function tDone(no) {
    const c = st.cs[st.i], r = no ? { ok: false, errs: [], other: false } : judge(st.us, c), bad = new Set(), why = no ? ['不會寫'] : codes(r); if (st.res) return;
    if (r.other) st.us.forEach((_, i) => bad.add(i)); else r.errs.forEach(e => e.u.forEach(u => bad.add(u))); st.res = { bad, ok: r.ok };
    const m = st.klass ? { up: 0, star: 0 } : mark(c, r.ok, why); st.log.push({ c, ok: r.ok, why, up: m.up, star: m.star + (m.les || []).length, p: peek(c).p === today() ? 1 : 0 }); tPaint();
    const ans = `<span class="zi-c">${c}</span>`; $('#skAsk').innerHTML = `<small>第 ${st.i + 1}／${st.cs.length} 個字</small><div class="zi-s">${Z.fill(c, `<b class="zi-a">${c}</b>`)}</div>`;
    if (r.ok) { beep(WIN); say(`${ans} 寫對了！${m.up === 2 ? '🌳 <b>真的學會了！</b>' : m.up === 1 ? `🌱 發芽了，${GAP} 天後再測一次` : ''}${st.klass ? '' : `<br>連續寫對 ${lamps(m.streak)}${m.star ? '　<b>得到 1⭐！</b>' : ''}${(m.les || []).map(l => `<br>💮 <b>《${l.t}》整課學會，再加 1⭐！</b>`).join('')}`}`, 'ok'); if ((m.star || (m.les || []).length) && window.PuppyFx) try { window.PuppyFx.confetti($('.sk-center')); } catch (e) { /* 忽略 */ } }
    else { beep([392, 330]); say(`${ans} ${no ? '沒關係，看一次正確的筆順。' : r.other ? '好像寫成別的字了，看看正確的寫法。' : r.errs.slice(0, 3).map(e => e.s).join('；') + (r.errs.length > 3 ? `；還有 ${r.errs.length - 3} 個地方` : '')}${st.klass ? '' : '<br>練習一下，明天再來測。'}`, 'no'); tShow(); }
  }
  function tEnd() {
    const L = st.log, ok = L.filter(x => x.ok).length, bad = L.filter(x => !x.ok), star = L.reduce((s, x) => s + x.star, 0), up = L.filter(x => x.up === 2).length, sp = L.filter(x => x.up === 1).length; let send = '';
    if (st.klass) { st.sent = 1; const d = new Date(), r = { d: `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}`, who: st.klass.who, how: 'end', sec: Math.round((Date.now() - st.t0) / 1000), qv: VER, r: st.klass.range, l: L.map(x => [x.c, x.ok ? 1 : 0, x.p, x.why.slice(0, 3).join('、')]) }; st.rec = r; if (st.klass.who && window.PuppyExams) { try { window.PuppyExams.submit('bi', r, true); send = window.PuppyExams.html(r); } catch (e) { /* 送不出去時，成績還在畫面上 */ } } }
    st.run++; $('.sk-main').innerHTML = `<div class="sk-card"><h3>${st.klass && st.klass.who ? esc(st.klass.who) + '<br>' : ''}${L.length} 個字，寫對 ${ok} 個${ok === L.length ? '，太厲害了！' : ''}</h3>${st.klass ? '' : `<p>${sp ? `🌱 發芽 ${sp} 個　` : ''}${up ? `🌳 真的學會 ${up} 個　` : ''}${star ? `⭐ 得到 ${star} 顆星` : ''}</p>`}${bad.length ? `<table><tr><th>再加油的字</th><th>錯在哪裡</th></tr>${bad.map(x => `<tr><td class="z">${x.c}</td><td>${x.why.join('、')}</td></tr>`).join('')}</table>` : ''}${send}<div class="sk-row">${bad.length ? btn('skFix', '✏️ 練習寫錯的字', 'go') : ''}${btn('skBack', '回筆順小教練')}</div></div>`;
    $('#skBack').onclick = close; if (bad.length) $('#skFix').onclick = () => { close(); practise(bad.map(x => x.c), '寫錯的字'); };
  }

  // ── 老師的隨堂測驗 ──
  const RX = () => window.PuppyZhRead && window.PuppyZhRead._t.EX && window.PuppyZhRead._t.EX._t;
  const rangeOf = ls => B.map(b => [b.id, ls.filter(k => LBY[k].b === b).map(k => LBY[k].no)]).filter(x => x[1].length).map(x => x[0] + '.' + x[1].join('.')).join('_');
  const url = s => `${location.origin}${location.pathname}#bi=${rangeOf(s.ls)}-${s.n}`;
  function parse(h) { const m = /^#bi=([a-z0-9._]+)-(\d+)$/.exec(h || ''); if (!m || ![5, 10, 15, 20].includes(+m[2])) return null; const ls = []; m[1].split('_').forEach(p => { const a = p.split('.'); a.slice(1).forEach(n => { if (LBY[a[0] + n]) ls.push(a[0] + n); }); }); return ls.length ? { ls: [...new Set(ls)], n: +m[2] } : null; }
  const charsOf = ls => [...new Set([].concat(...ls.map(k => LBY[k].c)))], nameOf = ls => ls.map(k => `${LBY[k].b.p} ${LBY[k].b.g}${les(LBY[k])}`).join('、');
  const pick = s => shuffle(charsOf(s.ls)).slice(0, s.n);
  function begin(s, who, cs) { test(cs || pick(s), who || '老師試寫，不送成績', { who: who || '', range: rangeOf(s.ls) }); }
  function setup(root) {
    const s = get('puppy_bi_test', null) || { ls: ['h4a1'], n: 10 }; s.ls = (s.ls || []).filter(k => LBY[k]);
    const draw = () => {
      const b = Z.curB(), oth = s.ls.filter(k => LBY[k].b !== b), n = charsOf(s.ls).length, one = (on, d, t) => `<button type="button" class="sk-b${on ? ' on' : ''}" aria-pressed="${on}" ${d}>${t}</button>`;
      root.innerHTML = `<div class="sk-home"><h3>👩‍🏫 隨堂測驗（老師用）</h3><p>選範圍，學生掃 QR Code、打短網址或輸入測驗碼就能測。今天練過的字也會考，成績裡會註明。這裡不給星星。</p><h4>課本</h4>${Z.bookSel(b, 'bkB')}<h4>考哪幾課</h4><div class="sk-row l">${LS.filter(l => l.b === b).map(l => one(s.ls.includes(l.k), `data-l="${l.k}"`, `${les(l)}<small>${l.t}</small>`)).join('')}</div>${oth.length ? `<p>還選了別本：${esc(nameOf(oth))}　${btn('bkClr', '清掉別本的')}</p>` : ''}<h4>考幾個字</h4><div class="sk-row l">${[5, 10, 15, 20].map(x => one(s.n === x, `data-n="${x}"`, x + ' 個字')).join('')}</div><p>選了 ${s.ls.length} 課，一共 ${n} 個字，每個學生隨機抽 ${Math.min(n, s.n)} 個。</p><div class="sk-row l">${n ? btn('bkQr', '📱 給學生的網址、QR Code、測驗碼', 'go') + btn('bkTry', '老師先試寫') : ''}${btn('bkBack', '← 回筆順小教練')}</div><div id="bkOut"></div><p id="skErr" class="sk-err" role="status"></p></div>`;
      const $r = q => root.querySelector(q); root.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { const k = b.dataset.l; s.ls = s.ls.includes(k) ? s.ls.filter(x => x !== k) : s.ls.concat(k); put('puppy_bi_test', s); draw(); }; }); root.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { s.n = +b.dataset.n; put('puppy_bi_test', s); draw(); }; });
      $r('#bkBack').onclick = () => home(root); $r('#bkB').onchange = e => { Z.setB(e.target.value); draw(); }; if (oth.length) $r('#bkClr').onclick = () => { s.ls = s.ls.filter(k => LBY[k].b === b); put('puppy_bi_test', s); draw(); }; if (!n) return; $r('#bkTry').onclick = () => begin(s, '');
      $r('#bkQr').onclick = () => { const o = $r('#bkOut'), u = url(s); o.innerHTML = window.PuppyTestCode.box(u.slice(u.indexOf('#'))); window.PuppyTestCode.bind(o); o.scrollIntoView({ block: 'nearest' }); };
    }; draw();
  }
  function whoForm(root, s) {
    const cs = pick(s); setTimeout(() => load(cs).catch(() => 0), Math.random() * 2500);   // 填班級座號的時候就先下載，而且全班錯開
    const X = RX(), EX = window.PuppyExams, w = X && EX && EX.signedIn() ? X.parseWho((H().getState().rdx && H().getState().rdx.exam && H().getState().rdx.exam.who) || '') : { g: 0, c: 0, s: 0, n: '' };
    const sel = (id, t, m, v) => `<label><select id="${id}" aria-label="${t}"><option value="">選${t}</option>${Array.from({ length: m }, (_, i) => `<option${v === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> ${{ 年級: '年', 班級: '班', 座號: '號' }[t]}</label>`;
    root.innerHTML = `<div class="sk-home"><h3>📝 筆順隨堂測驗</h3><p>${esc(nameOf(s.ls))}，考 ${Math.min(s.n, charsOf(s.ls).length)} 個字。看注音寫國字，要照筆順寫。</p><div class="sk-row l sk-who">${sel('bkG', '年級', 6, w.g)}${sel('bkC', '班級', 20, w.c)}${sel('bkS', '座號', 45, w.s)}<label>姓名 <input id="bkN" maxlength="10" autocomplete="off" value="${esc(w.n || '')}"></label></div><p class="sk-err" id="skErr" role="status"></p>${EX ? EX.note(true) : ''}<div class="sk-row l">${btn('bkGo', '開始測驗 ▶', 'go')}${btn('bkBack', '不測了')}</div></div>`;
    const q = x => root.querySelector(x); q('#bkBack').onclick = () => { link = null; home(root); };
    q('#bkGo').onclick = () => { const v = { g: +q('#bkG').value, c: +q('#bkC').value, s: +q('#bkS').value, n: q('#bkN').value.replace(/\s+/g, ' ').trim() }, m = X.missing(v); if (m.length) { q('#skErr').textContent = '還沒填：' + m.join('、'); return; } link = null; begin(s, X.makeWho(v), cs); };
  }

  // ── 選單 ──
  function home(root) {
    if (!root || !root.isConnected) return; homeEl = root; css(); pay(); if (link) { whoForm(root, link); return; }
    const b = Z.curB(); let l = LBY[get('puppy_bi_ls', '')]; if (!l || l.b !== b) l = LS.find(x => x.b === b); const cs = l.c, R = ready(cs), n = k => cs.filter(c => stage(c) === k).length, D0 = data(), du = dues(), wk = weak(), t = today(), all = [...ALL].filter(c => stage(c) === 2).length;
    const wait = cs.filter(c => ['today', 'wrong'].includes(lock(c))).length, soon = cs.filter(c => lock(c) === 'wait').length;
    root.innerHTML = `<div class="sk-home"><div class="sk-sum"><span>連續寫對 ${lamps(Math.min(RUN, streak()))}</span><span>⭐ 今天 ${D0.day[t] || 0}／${MAX}</span><span>🌳 真的學會 ${all} 個字</span></div>
<div class="sk-row l">${Z.bookSel(b, 'bkB')}<label class="sk-pick"><select id="bkL" aria-label="選一課">${LS.filter(x => x.b === b).map(x => `<option value="${x.k}"${x === l ? ' selected' : ''}>${les(x)}　${x.t}</option>`).join('')}</select></label></div>
<div class="sk-les"><p><b>${l.t}</b>　${cs.length} 個字　🌱 ${n(1)}　🌳 ${n(2)}${n(2) === cs.length ? '　<b class="sk-seal">💮 整課學會</b>' : ''}</p><div class="sk-bar"><i style="width:${n(2) / cs.length * 100}%"></i><i class="s" style="width:${n(1) / cs.length * 100}%"></i></div>
<div class="sk-row l">${btn('bkTest', R.length ? `📝 測驗（今天可以測 ${R.length} 個字）` : '📝 今天沒有可以測的字', 'go')}${btn('bkLearn', '✏️ 練習')}</div>${wait ? `<p>🌙 有 ${wait} 個字今天練過或寫錯，明天再來測。</p>` : ''}${soon ? `<p>🌱 有 ${soon} 個字發芽了，過幾天再測一次。</p>` : ''}</div>
<div class="sk-row l">${du.length ? btn('bkDue', `🌱 該再測一次的字：${du.length} 個`, 'go') : ''}${wk.length ? btn('bkWeak', `💪 常寫錯的字：${wk.length} 個`) : ''}${btn('bkRep', '📋 我的評量表')}${btn('bkCls', '👩‍🏫 隨堂測驗（老師用）')}</div>
<div class="sk-rule"><p>📝 <b>測驗</b>看注音寫國字，筆順也要對。<b>連續寫對 ${RUN} 個字得 1⭐</b>，錯一個就從頭算。整課都真的學會，再加 1⭐。每天最多 ${MAX}⭐。</p><p>🌱 第一次寫對會發芽，隔 ${GAP} 天再寫對，才是 🌳 真的學會。</p><p>✏️ 練習沒有星星。今天練過的字，明天才能測，這樣才知道有沒有真的記住。本來就會寫的，可以直接測。</p></div><p id="skErr" class="sk-err" role="status"></p></div>`;
    const q = x => root.querySelector(x), nm = `${l.b.p} ${l.b.g} ${les(l)}`; q('#bkB').onchange = e => { Z.setB(e.target.value); home(root); }; q('#bkL').onchange = e => { put('puppy_bi_ls', e.target.value); home(root); }; q('#bkTest').disabled = !R.length; q('#bkTest').onclick = () => test(ready(cs).slice(0, 12), nm); q('#bkLearn').onclick = () => practise(cs, nm);
    if (du.length) q('#bkDue').onclick = () => test(shuffle(dues()).slice(0, 12), '該再測一次的字'); if (wk.length) q('#bkWeak').onclick = () => practise(weak().slice(0, 20), '常寫錯的字'); q('#bkRep').onclick = () => report(root); q('#bkCls').onclick = () => setup(root);
  }
  function report(root) {
    const has = c => Object.keys(peek(c)).length > 0, b = Z.curB(), mine = LS.filter(l => l.b === b && l.c.some(has)), inB = new Set([].concat(...mine.map(l => l.c))), rest = [...ALL].filter(c => has(c) && !inB.has(c)), zs = cs => cs.map(c => `<span class="sk-z s${stage(c)}">${c}<small>${ICO[stage(c)] || (peek(c).w ? '💪' : '')}</small></span>`).join(''), rows = [...ALL].filter(c => peek(c).w > 0).sort((a, b) => peek(b).w - peek(a).w), top = c => { const e = peek(c).e || {}; return Object.keys(e).sort((a, b) => e[b] - e[a]).slice(0, 3).map(k => esc(k) + (e[k] > 1 ? ` ×${+e[k]}` : '')).join('、'); };
    root.innerHTML = `<div class="sk-home"><h3>📋 我的評量表</h3>${mine.map(l => `<div class="sk-les"><p><b>${l.b.p} ${l.b.g} ${les(l)}　${l.t}</b>　🌳 ${l.c.filter(c => stage(c) === 2).length}／${l.c.length}</p><div class="sk-row l">${zs(l.c)}</div></div>`).join('') + (rest.length ? `<div class="sk-les"><p><b>別本課本練過的字</b></p><div class="sk-row l">${zs(rest)}</div></div>` : '') || '<p>還沒有紀錄。先去測驗或練習，再回來看。</p>'}${rows.length ? `<h4>寫錯過的字</h4><div class="sk-tw"><table><tr><th>字</th><th>測驗</th><th>寫錯</th><th>錯在哪裡</th><th>現在</th></tr>${rows.map(c => `<tr><td class="z">${c}</td><td>${+peek(c).n || 0} 次</td><td>${+peek(c).w} 次</td><td>${top(c)}</td><td>${['再練習', '🌱 發芽', '🌳 學會'][stage(c)]}</td></tr>`).join('')}</table></div>` : ''}<div class="sk-row l">${btn('bkBack', '← 回筆順小教練')}</div></div>`;
    root.querySelector('#bkBack').onclick = () => home(root);
  }
  function css() {
    if (document.getElementById('skCss')) return; const s = document.createElement('style'); s.id = 'skCss';
    s.textContent = Z.CSS + `.sk-ov{position:fixed;inset:0;z-index:9000;background:#e7f5ff;color:#24304f;overflow:auto;font-weight:700;padding:calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom));box-sizing:border-box;-webkit-user-select:none;user-select:none}.sk-on{overflow:hidden}.sk-ov *,.sk-home *{box-sizing:border-box}.sk-ov [hidden]{display:none!important}
.sk-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.sk-top b{font-size:1.25rem}.sk-tag{background:#0b7285;color:#fff;border-radius:10px;padding:3px 10px;font-size:.9rem;margin-right:auto}
.sk-b{font:inherit;font-weight:800;font-size:1rem;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:6px 14px;border-radius:14px;border:3px solid #a5d8ff;background:#fff;color:#24304f;cursor:pointer;text-decoration:none}.sk-b small{margin-left:6px;opacity:.8}.sk-b.on{background:#1971c2;border-color:#1971c2;color:#fff}.sk-b.go{background:#d9480f;border-color:#d9480f;color:#fff}.sk-b.dark{background:#3b1426;border-color:#3b1426;color:#fff}.sk-b:disabled{background:#e9ecef;border-color:#ced4da;color:#495057;cursor:default}
.sk-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.sk-row.l{justify-content:flex-start;margin:8px 0}.sk-main{display:flex;gap:16px;justify-content:center;margin-top:8px}.sk-side{width:200px;flex:none;max-height:calc(100dvh - 80px);overflow:auto}.sk-chars{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.sk-chars button{font:inherit;border:3px solid #a5d8ff;border-radius:14px;background:#fff;color:#24304f;min-height:60px;padding:2px;cursor:pointer}.sk-chars span{display:block;font-size:1.6rem;line-height:1.2;font-family:"BiauKai","DFKai-SB","標楷體",serif}.sk-chars small{color:#8a4600}.sk-chars .on{border-color:#d9480f;background:#fff4e6}
.sk-center{width:min(100%,calc(100dvh - 250px),700px);min-width:300px}.sk-center:has(.sk-ask:not([hidden])){width:min(100%,calc(100dvh - 330px),700px)}.sk-pad{display:block;width:100%;aspect-ratio:1;touch-action:none;cursor:crosshair;border-radius:12px;margin:8px 0}.sk-ask{background:#fff;border-radius:14px;padding:6px 14px;text-align:center;margin-bottom:8px}.sk-ask .zi-s{margin:0;line-height:1.6;font-size:1.5rem}.sk-say{background:#fff;border-radius:14px;padding:8px 14px;text-align:center;font-size:1.05rem;line-height:1.5;min-height:46px}.sk-say .zi-c{font-size:1.7rem}.sk-say.ok{background:#d3f9d8}.sk-say.no{background:#ffe3e3}.sk-src{text-align:center;font-size:.8rem;margin-top:8px;font-weight:400}
.sk-lamps{display:inline-flex;gap:5px;vertical-align:middle}.sk-lamps i{width:20px;height:20px;border-radius:50%;border:3px solid #e8a200;background:#fff}.sk-lamps i.on{background:#ffd43b}
.sk-card{background:#fff;border-radius:20px;padding:16px;width:min(620px,100%);text-align:center}.sk-card h3{margin:0 0 8px;line-height:1.5}.sk-card table,.sk-tw table{width:100%;border-collapse:collapse;margin:8px 0}.sk-card td,.sk-card th,.sk-tw td,.sk-tw th{border-bottom:2px solid #e7ecf5;padding:6px;text-align:left}.sk-tw{overflow-x:auto}.z,.sk-z{font-size:1.6rem;font-family:"BiauKai","DFKai-SB","標楷體",serif}
.sk-home{font-weight:700;color:#24304f;line-height:1.7}.sk-home h3,.sk-home h4{margin:10px 0 4px}.sk-home p{margin:4px 0}.sk-sum{display:flex;flex-wrap:wrap;gap:6px 22px;background:#fff8db;border:3px solid #ffe066;border-radius:16px;padding:8px 14px}.sk-pick{display:block;margin:12px 0 6px}.sk-pick select,.sk-who select,.sk-who input{font:inherit;min-height:48px;border-radius:12px;border:3px solid #74c0fc;background:#fff;color:#24304f;padding:4px 10px;max-width:100%}.sk-who input{width:8em}
.sk-les{border:3px solid #a5d8ff;border-radius:18px;padding:10px 14px;margin:8px 0;background:#f8fbff}.sk-bar{display:flex;height:16px;border-radius:9px;background:#dee7f0;overflow:hidden;margin:6px 0}.sk-bar i{background:#2b8a3e}.sk-bar i.s{background:#a9e34b}.sk-rule{background:#f1f3f5;border-radius:16px;padding:8px 14px;margin-top:8px}.sk-err{color:#c92a2a;min-height:1.2em}.sk-z{display:inline-flex;flex-direction:column;align-items:center;min-width:46px;border-radius:12px;background:#eef1f5;padding:2px 6px;line-height:1.25}.sk-z small{font-size:.85rem;min-height:1.25em}.sk-z.s1{background:#e9fac8}.sk-z.s2{background:#b2f2bb}
.sk-qr{width:min(280px,70vw);margin:8px 0}.sk-qr svg{width:100%;height:auto;display:block}.sk-u{font:inherit;width:100%;padding:8px;border:2px solid #cfd8dc;border-radius:10px}
@media (max-width:760px){.sk-main{flex-direction:column;align-items:center;gap:8px}.sk-side{width:100%;max-height:none}.sk-chars{display:flex;overflow-x:auto;gap:5px;padding-bottom:4px}.sk-chars button{flex:0 0 54px;min-height:56px}.sk-center,.sk-center:has(.sk-ask:not([hidden])){width:min(100%,calc(100dvh - 300px),640px)}}
@media (max-width:480px){.sk-tag{font-size:.8rem;order:9}.sk-top b{margin-right:auto;font-size:1.1rem}.sk-b{padding:6px 10px;font-size:.95rem}.sk-ask .zi-s{font-size:1.25rem}}`; document.head.appendChild(s);
  }

  window.PuppyStroke = {
    LEVELS: [], attach(c) { ctx = c; }, home(root) { home(root); }, render() { if (homeEl) home(homeEl); }, isPlaying: () => !!ov, isOpen: () => !!ov, hide() { /* 視窗蓋在最上面，離開分頁前要先關 */ }, leave() { homeEl = null; },
    progress: () => { const a = [...new Set([].concat(...LS.filter(l => l.b === Z.curB()).map(l => l.c)))]; return { n: a.filter(c => stage(c) === 2).length, all: a.length, text: `🌳 ${Z.curB().p} ${Z.curB().g}學會` }; },
    want: () => location.hash === '#stroke=demo' || !!parse(location.hash), fromLink() { link = parse(location.hash); }, close, bugInfo,
    _t: { GAP, RUN, MAX, data, stage, lock, ready, mark, streak, dues, weak, practised, judge, codes, model, load, loadAll, pay, parse, url, rangeOf, charsOf, test, practise, report, setup, begin, st: () => st, D,
      checkAll() {
        const e = [], cs = [...ALL]; cs.forEach(c => { const o = D()[c]; if (!o || o.s.length !== o.m.length || o.s.length < 2 && !'一乙'.includes(c)) { e.push('資料 ' + c); return; } const m = model(c), n = m.length; if (!G.grade(m, m).ok) e.push(c + '全對'); if (!m.every((p, i) => G.one(p, m, i).ok)) e.push(c + '練習'); const i = c.codePointAt(0) % (n - 1), w = m.slice(); w[i] = m[i + 1]; w[i + 1] = m[i]; const same = o.t && o.t[0] === i; if (judge(w, c).ok !== !!same) e.push(c + '順序'); const r = m.slice(); r[i] = m[i].slice().reverse(); if (judge(r, c).ok) e.push(c + '方向'); const d = m.slice(); d.splice(i, 1); if (judge(d, c).ok) e.push(c + '少一筆'); });
        if (Object.keys(D()).length !== cs.length) e.push('字數'); const s = { ls: ['h4a7', 'n5a12'], n: 15 }; if (JSON.stringify(parse('#' + url(s).split('#')[1])) !== JSON.stringify(s) || parse('#bi=x.1-10') || parse('#bi=h4a.7-3')) e.push('網址'); return e;
      } }
  };
})();
