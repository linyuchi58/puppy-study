// 《汪汪小精靈 學習小伙伴》✍️ 筆順小教練（v3.149.0 試作版，只有老師用網址 #stroke=demo 打得開，不給星星、不存進學生紀錄）
// 老師 2026-12-31：「分析筆順，做成資料庫，用來檢測學生筆順，可以給星星及評量」→「好」先做 10 個字的試作版。
// 練習：一筆一筆看，錯了當場說；測驗：整個字寫完再批改。批改在 stroke_grade.js，筆畫資料在 stroke_data.js。
(function () {
  'use strict';
  const D = window.PUPPY_STROKES || {}, G = window.PuppyStrokeGrade, CH = Object.keys(D), NS = 'http://www.w3.org/2000/svg';
  const model = c => D[c].m.map(m => m.map(p => [p[0], 900 - p[1]]));
  let ov = null, st = null;
  const $ = s => ov.querySelector(s), quiet = () => !!window.PUPPY_SOUND_OFF;
  let ac = null;
  function beep(fs, type, vol) { if (quiet()) return; try { const A = window.AudioContext || window.webkitAudioContext; ac = ac || new A(); if (ac.state === 'suspended') ac.resume(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.1; o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2); }); } catch (e) { /* 忽略 */ } }
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const pts = p => p.map(q => q[0].toFixed(0) + ',' + q[1].toFixed(0)).join(' ');
  const say = (h, k) => { const e = $('#skSay'); e.innerHTML = h; e.className = 'sk-say ' + (k || ''); };
  const layer = id => $('#' + id), wipe = id => { const g = layer(id); while (g.firstChild) g.firstChild.remove(); return g; };
  const outline = (g, i, fill) => el('path', { d: D[st.c].s[i], transform: 'translate(0,900) scale(1,-1)', fill }, g);

  // 示範：照骨架把外形一筆一筆刷出來
  function demo(list, done) {
    const run = ++st.run, g = wipe('skDemo'), M = model(st.c); let n = 0;
    const next = () => {
      if (!ov || run !== st.run) return; if (n >= list.length) { setTimeout(() => { if (ov && run === st.run) { wipe('skDemo'); done && done(); } }, 700); return; }
      const i = list[n++], id = 'skClip' + i, cp = el('clipPath', { id }, g); outline(cp, i, '#000');
      const L = G.len(M[i]) + 60, p = el('polyline', { points: pts(M[i]), fill: 'none', stroke: '#1c7ed6', 'stroke-width': 150, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'clip-path': `url(#${id})`, 'stroke-dasharray': L, 'stroke-dashoffset': L }, g);
      const dot = el('circle', { cx: M[i][0][0], cy: M[i][0][1], r: 26, fill: '#e8590c' }, g), ms = Math.max(420, L * 1.15), t0 = performance.now();
      const f = t => { if (!ov || run !== st.run) return; const k = Math.min(1, (t - t0) / ms); p.setAttribute('stroke-dashoffset', L * (1 - k)); if (k < 1) requestAnimationFrame(f); else { dot.remove(); setTimeout(next, 160); } }; requestAnimationFrame(f);
    }; next();
  }
  const stopDemo = () => { st.run++; wipe('skDemo'); };

  function paint() {
    const n = D[st.c].s.length, test = st.mode === 'test', g = wipe('skGuide'), d = wipe('skDone'); wipe('skInk'); wipe('skNum');
    if (!test && st.guide) for (let i = 0; i < n; i++) outline(g, i, '#dfe4ea');
    if (!test) for (let i = 0; i < st.k; i++) outline(d, i, '#24304f');
    if (test) st.us.forEach((p, i) => ink(p, st.res ? (st.res.bad.has(i) ? '#e03131' : '#2f9e44') : '#24304f'));
    if (test && st.res) st.us.forEach((p, i) => { if (!st.res.bad.has(i)) return; const x = Math.max(45, Math.min(979, p[0][0])), y = Math.max(45, Math.min(979, p[0][1])), h = layer('skNum'); el('circle', { cx: x, cy: y, r: 38, fill: '#e03131', stroke: '#fff', 'stroke-width': 6 }, h); const t = el('text', { x, y: y + 17, 'text-anchor': 'middle', 'font-size': 48, 'font-weight': 900, fill: '#fff' }, h); t.textContent = i + 1; });
    ov.querySelectorAll('[data-c]').forEach(b => { const c = b.dataset.c, r = st.log[c]; b.classList.toggle('on', c === st.c); b.querySelector('small').textContent = r ? '★'.repeat(r.best) || '再練' : D[c].s.length + '畫'; });
    ov.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === st.mode));
    $('#skGuideB').hidden = test; $('#skGuideB').textContent = st.guide ? '🙈 不看底字' : '👀 看底字'; $('#skHint').hidden = test; $('#skDemoB').hidden = test && !st.res; $('#skUndo').hidden = !test || !!st.res; $('#skOk').hidden = !test || !!st.res || !st.us.length;
    $('#skWrong').hidden = !(test ? st.res : st.last); $('#skNext').hidden = !(test ? st.res : st.k >= n); $('#skMoe').href = 'https://stroke-order.learningweb.moe.edu.tw/dictView.jsp?ID=' + st.c.codePointAt(0);
  }
  function ink(p, col) { return p.length > 1 && G.len(p) > 2 ? el('polyline', { points: pts(p), fill: 'none', stroke: col, 'stroke-width': 34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, layer('skInk')) : el('circle', { cx: p[0][0], cy: p[0][1], r: 17, fill: col }, layer('skInk')); }
  function start(c, m) {
    st.run++; st.c = c || st.c; st.mode = m || st.mode; st.k = 0; st.us = []; st.res = null; st.miss = 0; st.last = null; st.flag = false; wipe('skDemo'); paint();
    say(st.mode === 'test' ? `在格子裡寫「<b>${st.c}</b>」，寫好按「✅ 寫完了」` : `照順序寫「<b>${st.c}</b>」：第 1 筆`);
  }
  function stroke(p) {
    if (st.mode === 'test') { if (G.len(p) < 14) { paint(); return; } st.us.push(p); paint(); return; }
    const M = model(st.c); if (st.k >= M.length) return; const r = G.one(p, M, st.k); st.last = { c: st.c, k: st.k, p: p.map(q => q.map(Math.round)), ok: r.ok, t: r.t || 'ok' }; st.flag = false;
    if (r.ok) { st.k++; st.miss = 0; paint(); if (st.k >= M.length) { say(`🎉 「<b>${st.c}</b>」寫對了！換「測驗」試試看`, 'ok'); beep([523, 659, 784, 1047]); } else { say(`對了！接著寫第 ${st.k + 1} 筆`, 'ok'); beep([784], 'sine'); } return; }
    if (r.t !== 'tiny') st.miss++; paint(); const e = ink(p, '#ff8787'); setTimeout(() => e.remove(), 700); say('✋ ' + r.s, 'no'); beep([240, 200], 'sawtooth', 0.05); if (st.miss >= 2) demo([st.k]);
  }
  function finish() {
    const r = G.grade(st.us, model(st.c)), bad = new Set(); r.errs.forEach(e => e.u.forEach(u => bad.add(u))); st.res = { bad, r }; const L = st.log[st.c] = st.log[st.c] || { n: 0, best: 0, errs: [] }; L.n++; L.best = Math.max(L.best, r.stars); L.errs.push(r.errs.map(e => e.s)); paint();
    say(r.ok ? '⭐⭐⭐ 筆順全對！' : `${'⭐'.repeat(r.stars) || '再練習一次'}　${r.errs.slice(0, 4).map(e => e.s).join('；')}${r.errs.length > 4 ? `；還有 ${r.errs.length - 4} 個地方` : ''}`, r.ok ? 'ok' : 'no');
    if (r.ok) beep([523, 659, 784, 1047]); else beep([392, 330], 'triangle');
  }
  const report = () => JSON.stringify({ v: 1, ua: navigator.userAgent.slice(0, 90), tests: st.log, wrong: st.wrong });
  function table() {
    const rows = CH.filter(c => st.log[c]).map(c => { const l = st.log[c], e = l.errs.flat(), cnt = {}; e.forEach(x => cnt[x] = (cnt[x] || 0) + 1); return `<tr><td class="z">${c}</td><td>${l.n}</td><td>${'⭐'.repeat(l.best) || '－'}</td><td>${Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map(x => x + (cnt[x] > 1 ? ` ×${cnt[x]}` : '')).join('<br>') || '沒有錯'}</td></tr>`; }).join('');
    const e = $('#skRep'); e.hidden = false; e.innerHTML = `<div class="sk-card"><h3>📋 評量表（樣子）</h3>${rows ? `<table><tr><th>字</th><th>次數</th><th>最好</th><th>錯在哪裡</th></tr>${rows}</table>` : '<p>還沒有測驗過。先選「測驗」寫幾個字。</p>'}<p>您按「判錯了」的有 <b>${st.wrong.length}</b> 次。按下面的按鈕把紀錄複製起來，貼給 Claude 調整。</p><textarea readonly id="skTxt" aria-label="試寫紀錄"></textarea><div class="sk-row"><button type="button" class="sk-b go" id="skCopy">📎 複製紀錄</button><button type="button" class="sk-b" id="skBack">回去寫字</button></div></div>`;
    $('#skTxt').value = report(); $('#skBack').onclick = () => { e.hidden = true; }; $('#skCopy').onclick = async () => { const t = $('#skTxt'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch (x) { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch (y) { /* 忽略 */ } } $('#skCopy').textContent = ok ? '✔ 複製好了' : '請長按上面的文字複製'; };
  }

  function board() {
    const b = $('#skPad'); let cur = null, id = null, pen = false, line = null;
    const pos = e => { const r = b.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 1024]; };
    b.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') pen = true; else if (pen && e.pointerType === 'touch') return;   // 用觸控筆時，手掌碰到不算
      if (cur && e.pointerType === 'pen') { if (line) line.remove(); cur = null; }
      if (cur || (st.mode === 'test' && st.res) || (e.button !== 0 && e.pointerType === 'mouse')) return; e.preventDefault(); stopDemo(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } id = e.pointerId; cur = [pos(e)]; line = el('polyline', { points: pts(cur), fill: 'none', stroke: '#24304f', 'stroke-width': 34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, layer('skInk'));
    });
    b.addEventListener('pointermove', e => { if (!cur || e.pointerId !== id) return; e.preventDefault(); const es = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (es.length ? es : [e]).forEach(x => { const q = pos(x), z = cur[cur.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) > 3) cur.push(q); }); line.setAttribute('points', pts(cur)); });
    const end = ok => e => { if (!cur || e.pointerId !== id) return; const p = cur; cur = null; if (line) line.remove(); if (ok) stroke(p); };
    b.addEventListener('pointerup', end(true)); b.addEventListener('pointercancel', end(false)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  function close() { if (!ov) return; st.run++; ov.remove(); ov = null; if (location.hash === '#stroke=demo') try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ } }
  function open() {
    if (ov || !G || !CH.length) return false; css(); st = { c: CH[0], mode: 'learn', guide: true, k: 0, us: [], res: null, miss: 0, run: 0, log: {}, wrong: [], last: null };
    ov = document.createElement('div'); ov.className = 'sk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '筆順小教練');
    ov.innerHTML = `<div class="sk-top"><b>✍️ 筆順小教練</b><span class="sk-tag">老師試作版，不給星星</span><button type="button" class="sk-b" id="skRepB">📋 評量表</button><button type="button" class="sk-b dark" id="skX">✕ 離開</button></div>
<div class="sk-main"><div class="sk-side"><div class="sk-row"><button type="button" class="sk-b" data-m="learn">✏️ 練習</button><button type="button" class="sk-b" data-m="test">📝 測驗</button></div><div class="sk-chars">${CH.map(c => `<button type="button" data-c="${c}"><span>${c}</span><small></small></button>`).join('')}</div></div>
<div class="sk-center"><div class="sk-say" id="skSay" role="status"></div><svg id="skPad" class="sk-pad" viewBox="0 0 1024 1024" aria-label="寫字的格子"><rect width="1024" height="1024" fill="#fffdf7"/><path d="M512 0V1024M0 512H1024" stroke="#ffc9c9" stroke-width="5" stroke-dasharray="22 16"/><g id="skGuide"/><g id="skDone"/><g id="skDemo"/><g id="skInk"/><g id="skNum"/><rect x="5" y="5" width="1014" height="1014" fill="none" stroke="#e03131" stroke-width="10"/></svg>
<div class="sk-row sk-tools"><button type="button" class="sk-b go" id="skOk">✅ 寫完了</button><button type="button" class="sk-b" id="skUndo">↩️ 擦掉上一筆</button><button type="button" class="sk-b" id="skDemoB">▶️ 看示範</button><button type="button" class="sk-b" id="skHint">💡 提示這一筆</button><button type="button" class="sk-b" id="skGuideB"></button><button type="button" class="sk-b" id="skAgain">🔄 重寫</button><button type="button" class="sk-b go" id="skNext">下一個字</button><button type="button" class="sk-b warn" id="skWrong">🚩 判錯了</button><a class="sk-b" id="skMoe" target="_blank" rel="noopener">🔎 對照教育部</a></div>
<div class="sk-src">筆畫資料：AnimCJK 台灣版（<a href="./ARPHICPL.txt" target="_blank" rel="noopener">Arphic Public License</a>）</div></div></div><div class="sk-rep" id="skRep" hidden></div>`;
    document.body.appendChild(ov); board();
    ov.querySelectorAll('[data-c]').forEach(b => b.onclick = () => start(b.dataset.c)); ov.querySelectorAll('[data-m]').forEach(b => b.onclick = () => start(null, b.dataset.m));
    $('#skX').onclick = close; $('#skRepB').onclick = table; $('#skAgain').onclick = () => start(); $('#skOk').onclick = finish; $('#skUndo').onclick = () => { st.us.pop(); paint(); }; $('#skGuideB').onclick = () => { st.guide = !st.guide; paint(); };
    $('#skDemoB').onclick = () => { if (st.mode === 'test') { layer('skInk').style.opacity = .15; layer('skNum').style.opacity = .15; } demo(D[st.c].s.map((_, i) => i), () => { layer('skInk').style.opacity = 1; layer('skNum').style.opacity = 1; }); }; $('#skHint').onclick = () => { if (st.k < D[st.c].s.length) demo([st.k]); };
    $('#skNext').onclick = () => start(CH[(CH.indexOf(st.c) + 1) % CH.length]);
    $('#skWrong').onclick = () => { if (st.flag) return; st.flag = true; st.wrong.push(st.mode === 'test' ? { c: st.c, test: 1, said: st.res.r.errs.map(e => e.s), us: st.us.map(p => G.resample(p, 16).map(q => q.map(Math.round))) } : st.last); say('🚩 記下來了，等一下在「評量表」裡一起複製給 Claude'); };
    start(); demo(D[st.c].s.map((_, i) => i)); return true;
  }
  function css() {
    if (document.getElementById('skCss')) return; const s = document.createElement('style'); s.id = 'skCss';
    s.textContent = `.sk-ov{position:fixed;inset:0;z-index:9000;background:#e7f5ff;color:#24304f;overflow:auto;font-weight:700;padding:calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom));box-sizing:border-box;-webkit-user-select:none;user-select:none}.sk-ov *{box-sizing:border-box}.sk-ov [hidden]{display:none!important}
.sk-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.sk-top b{font-size:1.25rem}.sk-tag{background:#0b7285;color:#fff;border-radius:10px;padding:3px 10px;font-size:.9rem;margin-right:auto}
.sk-b{font:inherit;font-size:1rem;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:6px 14px;border-radius:14px;border:3px solid #a5d8ff;background:#fff;color:#24304f;cursor:pointer;text-decoration:none}.sk-b.on{background:#1971c2;border-color:#1971c2;color:#fff}.sk-b.go{background:#d9480f;border-color:#d9480f;color:#fff}.sk-b.dark{background:#3b1426;border-color:#3b1426;color:#fff}.sk-b.warn{border-color:#ffa8a8;color:#c92a2a}
.sk-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.sk-main{display:flex;gap:16px;justify-content:center;margin-top:8px}.sk-side{width:190px;flex:none}.sk-chars{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.sk-chars button{font:inherit;border:3px solid #a5d8ff;border-radius:14px;background:#fff;color:#24304f;min-height:62px;padding:2px;cursor:pointer}.sk-chars span{display:block;font-size:1.7rem;line-height:1.2;font-family:"BiauKai","DFKai-SB","標楷體",serif}.sk-chars small{color:#b35900}.sk-chars .on{border-color:#d9480f;background:#fff4e6}
.sk-center{width:min(100%,calc(100dvh - 260px),700px);min-width:300px}.sk-pad{display:block;width:100%;aspect-ratio:1;touch-action:none;cursor:crosshair;border-radius:12px;margin:8px 0}.sk-say{background:#fff;border-radius:14px;padding:8px 14px;text-align:center;font-size:1.1rem;line-height:1.5;min-height:48px}.sk-say.ok{background:#d3f9d8}.sk-say.no{background:#ffe3e3}.sk-src{text-align:center;font-size:.8rem;margin-top:8px;font-weight:400}
.sk-rep{position:fixed;inset:0;background:rgba(27,42,107,.5);display:flex;align-items:center;justify-content:center;padding:12px;z-index:2}.sk-card{background:#fff;border-radius:20px;padding:16px;width:min(620px,100%);max-height:92dvh;overflow:auto}.sk-card h3{margin:0 0 8px}.sk-card table{width:100%;border-collapse:collapse}.sk-card td,.sk-card th{border-bottom:2px solid #e7ecf5;padding:6px;text-align:left}.sk-card .z{font-size:1.6rem}.sk-card textarea{width:100%;height:64px;font-size:.75rem;-webkit-user-select:text;user-select:text}
@media (max-width:760px){.sk-main{flex-direction:column;align-items:center;gap:8px}.sk-side{width:100%}.sk-chars{grid-template-columns:repeat(10,1fr);gap:5px;margin-top:8px}.sk-center{width:min(100%,640px)}.sk-chars button{min-height:56px}}
@media (max-width:480px){.sk-chars{grid-template-columns:repeat(5,1fr)}.sk-tag{font-size:.8rem;order:9}.sk-top b{margin-right:auto}.sk-top b{font-size:1.1rem}.sk-b{padding:6px 10px;font-size:.95rem}}`; document.head.appendChild(s);
  }
  window.PuppyStroke = { open, close, isOpen: () => !!ov, want: () => location.hash === '#stroke=demo', _t: { st: () => st, model, CH, finish, start, stroke,
    checkAll() { const e = []; CH.forEach(c => { const m = model(c), n = m.length; if (D[c].s.length !== n) e.push(c + '筆數'); if (!G.grade(m, m).ok) e.push(c + '全對'); m.forEach((p, i) => { if (!G.one(p, m, i).ok) e.push(c + i + '練習'); const r = m.slice(); r[i] = p.slice().reverse(); if (G.grade(r, m).ok) e.push(c + i + '反'); const d = m.slice(); d.splice(i, 1); if (G.grade(d, m).ok) e.push(c + i + '少'); if (i < n - 1) { const w = m.slice(); w[i] = m[i + 1]; w[i + 1] = m[i]; const g = G.grade(w, m); if (g.errs.length !== 1 || g.errs[0].t !== 'order') e.push(c + i + '順序'); } }); }); return e; } } };
})();
