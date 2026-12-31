// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 💻 電腦教室：🧩 Scratch 積木教室（v3.118.0，老師 12-28）
// 地圖（v3.129.0 起 12 章）→ 闖關（猜 → 看 → 修 → 自己玩）→ 🎨 小作品 → 🏠 到真的 Scratch 做一次，把 .sb3 拿回來檢查（只在學生自己的瀏覽器裡打開，不會上傳）
// 畫面掛在電腦教室分頁裡，由 paint_course.js 呼叫 K.course.render()；積木和舞台在 scratch_kit.js，關卡在 scratch_lessons.js。
// 獎勵：每關第一次完成 +4 經驗值 +2⭐（小作品 +8 經驗值 +4⭐，作品檢查站 +4 經驗值 +2⭐；v3.157.0 加倍）；用「跳過」的沒有星星；之後每天第一次 +2 經驗值。
// 紀錄：state.scr = { days:{日期:{關卡:次數}}, done:{關卡:次數}, star:{關卡:1}, work:{小作品關卡:程式 JSON} }（雲端合併：數字取大、程式取新的）
(function () {
  'use strict';
  const K = window.PuppyScratch; if (!K || !K.LESSONS) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const copy = o => JSON.parse(JSON.stringify(o));
  const PRAISE = ['完全正確！', '你修好了！', '太棒了！', '汪汪看得好開心！', '就是這樣！', '你想通了！'];
  const KEYNAME = { space: '空白鍵 發射', 'left arrow': '⬅ 向左', 'right arrow': '向右 ➡', 'up arrow': '⬆ 向上', 'down arrow': '⬇ 向下' };
  const KEYMAP = { ' ': 'space', ArrowLeft: 'left arrow', ArrowRight: 'right arrow', ArrowUp: 'up arrow', ArrowDown: 'down arrow' };

  let host = null, H = null, view = 'map', cur = null, ws = null, raf = 0, bound = false, slow = false;
  const drafts = {};                     // 這次打開網頁做到一半的程式（換關再回來還在）

  // ── 存檔、獎勵 ──
  function data() {
    const st = H.api.getState();
    if (!st.scr || typeof st.scr !== 'object' || Array.isArray(st.scr)) st.scr = {};
    ['days', 'done', 'star', 'work'].forEach(k => { if (!st.scr[k] || typeof st.scr[k] !== 'object' || Array.isArray(st.scr[k])) st.scr[k] = {}; });
    return st.scr;
  }
  function today() { const m = data(), d = window.PuppyPaint.util.todayStr(); if (!m.days[d]) m.days[d] = {}; Object.keys(m.days).sort().slice(0, -30).forEach(k => { delete m.days[k]; }); return m.days[d]; }
  function reward(id, title, big, skipped) {
    const m = data(), d = today(), n = +d[id] || 0, before = +m.done[id] || 0;
    d[id] = n + 1; m.done[id] = before + 1;
    let xp = 0, stars = 0, note;
    if (!m.star[id] && !skipped) { xp = big ? 8 : 4; stars = big ? 4 : 2; m.star[id] = 1; note = `第一次完成：+${xp} 經驗值、+${stars}⭐`; }
    else if (!n) { xp = 2; note = skipped ? '這一關是跳過的，只有 +2 經驗值。回來自己完成就有星星喔！' : '今天第一次再練習：+2 經驗值'; }
    else note = '再練一次，越來越熟了！';
    H.api.save();
    if (xp || stars) H.api.award(xp, stars, 'computer', `Scratch 積木教室：${title}`, `電腦教室／Scratch 積木教室／${title}`);
    try { if (window.PuppyPlaytime && !before && !skipped) window.PuppyPlaytime.earn('scr:' + id, `Scratch：${title}`, { gr: 5 }); } catch (e) { /* 忽略 */ }
    return { xp, stars, note };
  }

  // ── 首頁卡片、地圖 ──
  const UI = () => K.examUI;             // 🎓 能力檢測（scratch_exam_ui.js）
  K.course = {};
  K.course.hubHtml = function (api) {
    addStyle();
    const m = (api.getState().scr || {}).done || {}, n = K.LESSONS.filter(l => m[l.id]).length;
    return `<section class="pc-cat sk-cat" id="pcCatScratch"><h3 class="pc-cath">🧩 Scratch 程式設計</h3><div class="pc-cards">
      <button class="pc-card sk-card" data-go="scratch"><span class="pc-ci">🧩</span><b>Scratch 積木教室</b><small>先猜、再看、自己動手修！從認識舞台到廣播、分身、清單，再到動畫和遊戲，${K.CHAPTERS.length} 章 ${K.LESSONS.length} 關，最後做出自己的遊戲。</small><span class="pc-prog">已完成 ${n}／${K.LESSONS.length} 關</span></button>
      ${UI() ? UI().card(api) : ''}</div></section>`;
  };
  function mapHtml() {
    const m = data();
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-go="hub">← 電腦教室</button><h2>🧩 Scratch 積木教室</h2></div>
      <p class="section-sub">建議照順序闖關。每一關都是：先猜猜看，再看電腦怎麼做，最後換你把程式修好。綠色 ✔＝完成過，⭐＝拿到星星。</p>
      <div class="pc-map">${K.CHAPTERS.map(c => {
        const ls = K.LESSONS.filter(l => l.ch === c.n), dn = ls.filter(l => m.done[l.id]).length, r = 'real' + c.n;
        const mark = id => (m.star[id] ? '<span class="pc-ls-star">⭐</span>' : m.done[id] ? '<span class="pc-ls-ok">✔</span>' : '');
        return `<section class="pc-ch" style="--chc:${c.color}"><div class="pc-chh"><span class="pc-chi">${c.icon}</span><div><b>第 ${c.n} 章　${esc(c.name)}</b><small>${esc(c.desc)}</small></div><span class="pc-chp">${dn}／${ls.length}</span></div>
          <div class="pc-ls">${ls.map(l => `<button class="pc-l${m.done[l.id] ? ' done' : ''}${l.proj ? ' sk-proj' : ''}" data-sk="${l.id}"><span class="pc-li">${l.icon}</span><span class="pc-lt">${esc(l.t)}<small>${esc(l.goal)}</small></span>${mark(l.id)}</button>`).join('')}
          <button class="pc-l sk-real${m.done[r] ? ' done' : ''}" data-real="${c.n}"><span class="pc-li">🏠</span><span class="pc-lt">到真的 Scratch 做一次<small>${esc(K.REAL[c.n].t)}，做完把檔案拿回來檢查</small></span>${mark(r)}</button></div></section>`;
      }).join('')}</div>
      ${UI() ? UI().mapCard(H.api) : ''}
      <p class="pc-note">Scratch 是 Scratch 基金會的作品，可以在 scratch.mit.edu 免費使用。這裡是汪汪做的練習場，不是 Scratch 官方網站。</p></div>`;
  }

  // ── 闖關 ──
  function lessonHtml(L) {
    const ch = K.CHAPTERS[L.ch - 1], touchy = L.mouse || L.click;
    return `<div class="card-box pc-root pc-play sk-play"><div class="pc-top"><button class="btn btn-soft" data-go="scratch">← 地圖</button><h2>${L.icon} ${esc(L.t)}</h2><span class="pc-chtag" style="background:${ch.color}">第 ${L.ch} 章　${esc(ch.name)}</span></div>
      <div class="pc-guide" id="skGuide" aria-live="polite"></div>
      <div class="sk-main"><section class="sk-left"><div class="sk-tabs" id="skTabs"></div><div class="sk-ws" id="skWs"><p class="sk-load">積木載入中…</p></div></section>
      <section class="sk-right"><div class="sk-bar"><button class="btn sk-go" id="skGo">${L.noFlag ? '🔄 回到原位' : '⚑ 執行'}</button><button class="btn btn-soft" id="skStop">■ 停止</button><button class="btn btn-soft" id="skSlow"></button><button class="btn btn-orange" id="skCheck">✅ 檢查</button></div>
        <canvas class="sk-cv" id="skCv" width="960" height="720" role="img" aria-label="舞台"${touchy ? ' style="touch-action:none"' : ''}></canvas>
        ${L.keys ? `<div class="sk-keys">${L.keys.map(k => `<button type="button" class="btn btn-soft" data-key="${k}">${k === 'space' && L.space ? `空白鍵 ${L.space}` : KEYNAME[k]}</button>`).join('')}</div>` : ''}
        ${touchy ? `<p class="sk-tip">👆 ${esc(L.mouse || L.click)}</p>` : ''}
        <div class="sk-x" id="skX"></div></section></div></div>`;
  }
  function start(id) {
    const L = K.LESSONS.find(l => l.id === id); if (!L) return;
    leave();
    let code = drafts[id] && copy(drafts[id]);
    if (!code && L.proj) { try { const s = data().work[id]; if (s) code = JSON.parse(s); } catch (e) { code = null; } }
    if (!code) code = L.code();
    L.actors.forEach(a => { if (!Array.isArray(code[a.id])) code[a.id] = []; });
    cur = { L, code, actor: L.first || (L.actors.find(a => a.id === firstActor(L)) || L.actors[0]).id, phase: L.ask ? 'ask' : 'task', hints: 0, fails: 0, finished: false, mode: '', last: null, w: null, hi: {}, note: '' };
    view = 'lesson'; paint();
  }
  // 一開始先打開要改的那個角色：答案跟原來不一樣的第一個
  function firstActor(L) { const p = L.code(), q = L.sol(); const a = L.actors.find(x => JSON.stringify(p[x.id] || []) !== JSON.stringify(q[x.id] || [])); return L.proj ? L.actors[0].id : a && a.id; }
  function mount() {
    const L = cur.L, c0 = cur, $ = s => host.querySelector(s);
    slowTxt(); fresh(); guide(); tabs();
    $('#skGo').addEventListener('click', () => { if (cur.phase === 'ask') { shake('先猜猜看，再執行喔！'); return; } if (cur.phase === 'watch') cur.phase = 'task'; if (L.noFlag) { stopRun(); fresh(); return; } run('try'); guide(); });
    $('#skStop').addEventListener('click', () => { stopRun(); if (cur.phase === 'watch') reveal(); });
    $('#skSlow').addEventListener('click', () => { slow = !slow; slowTxt(); if (cur.w && cur.w.busy()) { const m = cur.mode; if (!L.noFlag) run(m); } });
    $('#skCheck').addEventListener('click', () => { if (cur.phase === 'ask') { shake('先猜猜看，再執行喔！'); return; } cur.phase = 'task'; judge(true); });
    host.querySelectorAll('[data-key]').forEach(b => {
      const k = b.dataset.key, off = () => { if (cur && cur.w) cur.w.held[k] = false; };
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); press(k); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, off));
      b.addEventListener('contextmenu', ev => ev.preventDefault());
    });
    const cv = $('#skCv'), at = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 480 - 240, 180 - (ev.clientY - r.top) / r.height * 360]; };
    const move = ev => { if (!cur || !cur.w) return; const [x, y] = at(ev), m = cur.w.mouse; m.x = Math.max(-240, Math.min(240, x)); m.y = Math.max(-180, Math.min(180, y)); cur.at = [Math.round(m.x), Math.round(m.y)]; };
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerdown', ev => { move(ev); if (cur && cur.w) { cur.w.mouse.down = true; cur.w.click(cur.w.mouse.x, cur.w.mouse.y); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cv.addEventListener(t, () => { if (cur && cur.w) cur.w.mouse.down = false; }));
    fit(); loop();
    K.load().then(() => { if (cur === c0 && host.contains($('#skWs'))) { mountWs(); fit(true); } })
      .catch(() => { const b = $('#skWs'); if (cur === c0 && b) { b.innerHTML = '<p class="sk-load">積木沒有載入成功，可能是網路不穩。<br><button class="btn btn-orange" id="skRetry">再試一次</button></p>'; b.querySelector('#skRetry').addEventListener('click', paint); } });
  }
  const slowTxt = () => { const b = host.querySelector('#skSlow'); if (b) { b.textContent = slow ? '🐢 慢慢看' : '🐇 正常速度'; b.setAttribute('aria-pressed', slow); b.title = '按一下換速度'; } };

  // ── 積木區 ──
  // 自由創作（L.pick）：學生換過的角色圖和背景，存在 code._set
  const dressed = () => K.dress(cur.L, cur.code);
  function names() {
    const L = cur.L, me = cur.actor, art = dressed().actors.find(a => a.id === me).art;
    K.setNames({ others: L.actors.filter(a => a.id !== me).map(a => [a.name, a.id]), msgs: L.msgs || [], vars: Object.keys(L.vars || {}), lists: Object.keys(L.lists || {}), proc: L.proc, cos: K.ARTS[art].names, backs: L.backs || [] });
  }
  function mountWs() {
    const B = window.Blockly, box = host.querySelector('#skWs'), small = window.innerWidth < 760;
    if (ws) { try { ws.dispose(); } catch (e) { /* 忽略 */ } ws = null; }
    box.innerHTML = ''; names();
    const theme = K.theme || (K.theme = B.Theme.defineTheme('puppy', { base: B.Themes.Zelos, startHats: true, fontStyle: { family: '"Microsoft JhengHei","PingFang TC",sans-serif', weight: 'bold', size: 12 }, componentStyles: { flyoutBackgroundColour: '#fff8ec', flyoutOpacity: 1, workspaceBackgroundColour: '#ffffff' } }));
    ws = B.inject(box, { renderer: 'zelos', theme, sounds: false, trashcan: false, media: 'data:,', horizontalLayout: small, modalInputs: true, toolbox: { kind: 'flyoutToolbox', contents: cur.L.tools().map(x => ({ kind: 'block', ...x })) }, zoom: { startScale: small ? 0.62 : 0.72, minScale: 0.4, maxScale: 1.2, wheel: false, pinch: true, controls: false }, move: { scrollbars: true, drag: true, wheel: true } });
    loadWs();
    ws.addChangeListener(e => { if (!e.isUiEvent && !cur.loading) stash(); });
  }
  function loadWs() {
    const B = window.Blockly; if (!ws) return;
    names(); cur.loading = true; B.Events.disable();
    try { B.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: copy(cur.code[cur.actor]) } }, ws); } finally { B.Events.enable(); cur.loading = false; }
    ws.scroll(0, 0); ws.clearUndo(); stash(true);
  }
  function stash(quiet) {
    if (!ws || !cur) return;
    const s = window.Blockly.serialization.workspaces.save(ws);
    cur.code[cur.actor] = (s.blocks && s.blocks.blocks) || [];
    if (!quiet) { drafts[cur.L.id] = copy(cur.code); cur.dirty = true; }
  }
  // 小作品的程式存進學生的紀錄，下次打開還在
  function keep() {
    if (!cur || !cur.L.proj || !cur.dirty) return;
    const s = JSON.stringify(cur.code, (k, v) => (k === 'id' && typeof v === 'string' ? undefined : v));
    if (s.length < 24000) { data().work[cur.L.id] = s; H.api.save(); }
    cur.dirty = false;
  }
  function tabs() {
    const L = dressed(), box = host.querySelector('#skTabs');
    box.innerHTML = `${L.actors.map(a => `<button type="button" class="${a.id === cur.actor ? 'on' : ''}" aria-pressed="${a.id === cur.actor}" data-actor="${a.id}"><img src="${K.artUrl(a.art)}" alt="">${esc(a.name)}</button>`).join('')}${L.pick ? '<button type="button" id="skPick" aria-expanded="false">🎨 換角色圖、背景</button>' : ''}<span class="sk-hint">不要的積木，拖回左邊就會刪掉</span>`;
    box.querySelectorAll('[data-actor]').forEach(b => b.addEventListener('click', () => { if (!ws) return; stash(true); cur.actor = b.dataset.actor; tabs(); loadWs(); fresh2(); }));
    const pk = box.querySelector('#skPick'); if (pk) pk.addEventListener('click', () => { if (box.querySelector('.sk-pick')) { tabs(); return; } picker(box); });
  }
  function picker(box) {
    const L = dressed(), me = L.actors.find(a => a.id === cur.actor), d = document.createElement('div'); d.className = 'sk-pick';
    d.innerHTML = `<b>「${esc(me.name)}」的圖</b><div>${cur.L.pick.map(k => `<button type="button" data-art="${k}" class="${k === me.art ? 'on' : ''}" aria-label="角色圖 ${k}"><img src="${K.artUrl(k)}" alt=""></button>`).join('')}</div><b>一開始的背景</b><div>${cur.L.backs.map(k => `<button type="button" data-back="${k}" class="${k === L.back ? 'on' : ''}"><img src="${K.backUrl(k)}" alt="">${K.BACKN[k]}</button>`).join('')}</div>`;
    box.appendChild(d); box.querySelector('#skPick').setAttribute('aria-expanded', 'true');
    d.querySelectorAll('[data-art],[data-back]').forEach(b => b.addEventListener('click', () => {
      if (!ws) return;
      stash(true); const t = cur.code._set = cur.code._set || { arts: {} };
      if (b.dataset.art) t.arts[cur.actor] = b.dataset.art; else t.back = b.dataset.back;
      drafts[cur.L.id] = copy(cur.code); cur.dirty = true; stopRun(); tabs(); loadWs(); fresh(); keep(); picker(host.querySelector('#skTabs'));
    }));
  }

  // ── 執行 ──
  function fresh() { cur.w = K.World(dressed(), cur.code, opts()); cur.t0 = 0; cur.shown = false; clearHi(); }
  const fresh2 = () => { if (cur.w && !cur.w.busy() && !cur.w.frame) fresh(); };
  const opts = vars => ({ slow, vars, sound: K.sound, mark: (a, id) => { cur.hi[a.id] = id; } });
  function run(mode) {
    const L = cur.L, keepV = L.keepVars && cur.w && cur.w.frame ? cur.w.vars : null, code = mode === 'goal' || (mode === 'watch' && L.noWatch) ? L.sol() : (stash(true), cur.code), m = cur.w ? cur.w.mouse : null;
    K.hush(); cur.mode = mode; cur.w = K.World(K.dress(L, code), code, mode === 'goal' ? { ...opts(), mark: null } : opts(keepV)); if (m) Object.assign(cur.w.mouse, { x: m.x, y: m.y });
    cur.shown = false; clearHi();
    const n = cur.w.flag();
    if (!n && !L.noFlag && mode === 'try') judge(false);
    if (!n && !L.noFlag && mode === 'watch') { const c0 = cur; setTimeout(() => { if (cur === c0) reveal(); }, 1500); }   // 什麼都沒發生，也讓學生看一下再說
  }
  function stopRun() { K.hush(); if (cur && cur.w) cur.w.stop(); clearHi(); }
  function press(k) { if (!cur || !cur.w) return; if (cur.phase === 'ask') { shake('先猜猜看，再試試看喔！'); return; } cur.w.held[k] = true; stash(true); cur.w.key(k); }
  const clearHi = () => { if (!cur) return; cur.hi = {}; light(''); };
  // 正在執行的積木加上紅框
  function light(id) {
    if (!host) return;
    host.querySelectorAll('.sk-lit').forEach(e => e.classList.remove('sk-lit'));
    const b = id && ws && ws.getBlockById(id); if (b && b.getSvgRoot) b.getSvgRoot().classList.add('sk-lit');
  }
  const auto = L => !L.mouse && !L.keys && !L.click;      // 不用學生操作的關卡，執行完自動檢查

  function loop() {
    cancelAnimationFrame(raf); let last = performance.now(), acc = 0, lit = '';
    const tick = t => {
      const cv = host && host.querySelector('#skCv'); if (!cur || view !== 'lesson' || !cv) return;
      raf = requestAnimationFrame(tick);
      acc = Math.min(200, acc + t - last); last = t;
      const w = cur.w, L = cur.L;
      while (acc >= 1000 / K.FPS) {
        acc -= 1000 / K.FPS;
        if (!w || cur.w !== w) break;
        const was = w.busy(); if (was) w.step(); else if (w.frame) w.frame++;      // 停下來以後廣播的圈圈還會散開
        if (!was) continue;
        const over = !w.busy(), late = w.frame > (L.show || 12) * K.FPS * (slow ? 3 : 1);
        if ((over || late) && !cur.shown && !L.noFlag) { cur.shown = true; ended(); }
        if (over) clearHi();
      }
      if (!cv.offsetParent) return;
      const h = w && w.busy() ? cur.hi[cur.actor] || '' : '';
      if (h !== lit && ws) { lit = h; light(h); }
      K.draw(cv, cur.w, L.pick ? dressed() : L, cur.actor, slow); xray();
    };
    raf = requestAnimationFrame(tick);
  }
  function ended() {
    if (cur.phase === 'watch') { reveal(); return; }
    if (cur.mode === 'try' && cur.phase === 'task' && auto(cur.L)) judge(false);
    if (cur.mode === 'goal' && cur.phase === 'task') guide();
  }
  function judge(byBtn) {
    stash(true); keep();
    const L = cur.L, r = K.judge(L, cur.code);
    cur.last = r;
    if (r.ok) { if (!cur.finished) { cur.finished = true; cur.res = reward(L.id, L.t, L.proj, false); try { if (window.PuppyFx && window.PuppyFx.confetti) window.PuppyFx.confetti(); } catch (e) { /* 忽略 */ } } cur.phase = 'done'; }
    else if (cur.phase !== 'done') cur.fails++;
    guide();
    if (byBtn && r.ok && L.noFlag !== true && cur.w && !cur.w.busy() && auto(L)) run('done');
  }

  // ── 透視鏡：把平常看不見的東西寫出來 ──
  let xs = '';
  function xray() {
    const w = cur.w, L = cur.L, box = host.querySelector('#skX'); if (!box || !w) return;
    const chip = (t, k) => `<span class="${k || ''}">${esc(t)}</span>`, rows = [];
    const line = (n, h) => rows.push(`<div class="sk-xr"><b>${n}</b>${h || chip('還沒開始', 'no')}</div>`), me = w.act(cur.actor), busy = w.busy();
    (L.xray || []).forEach(k => {
      if (k === 'pos' && me) line(esc(me.name), chip(`x: ${Math.round(me.x)}`) + chip(`y: ${Math.round(me.y)}`) + chip(`方向: ${Math.round(me.dir)} 度`) + (cur.at ? chip(`鼠標在 x: ${cur.at[0]} y: ${cur.at[1]}`, 'no') : ''));
      if (k === 'cond') line('條件檢查', Object.values(w.conds).filter(c => c.a === cur.actor).map((c, i, a) => `${a.length > 1 ? `<i>第 ${i + 1} 個</i>` : ''}` + chip(`看了 ${c.n} 次`) + chip(c.v ? '現在：成立 ✔' : '現在：不成立 ✘', c.v ? 'on' : 'no')).join(''));
      if (k === 'look' && me) line(esc(me.name), chip(`造型: ${K.ARTS[me.art].names[me.cos]}`) + chip(`尺寸: ${Math.round(me.size)}%`) + chip(`幻影: ${Math.round(me.fg)}${me.fg >= 100 ? '（完全看不見）' : ''}`, me.fg ? 'on' : '') + (me.fb ? chip(`亮度: ${Math.round(me.fb)}`, 'on') : '') + (me.fc ? chip(`顏色: ${Math.round(me.fc)}`, 'on') : ''));
      if (k === 'layer') line('從前面到後面', w.actors.filter(a => !a.clone).reverse().map(a => chip(a.name, a.id === cur.actor ? 'on' : '')).join('<i>➜</i>'));
      if (k === 'back') line('現在的背景', chip(K.BACKN[w.back], 'on'));
      if (k === 'sound') {       // 8 秒一頁，長條＝從什麼時候響到什麼時候
        const pg = Math.floor(Math.max(0, w.frame - 1) / 240) * 240, l = w.sounds.filter(q => q.f + q.d > pg && q.f < pg + 240).slice(-40), rowsN = []; 
        rows.push(`<div class="sk-xr sk-tl"><b>時間表</b>${l.length ? `<div>${l.map(q => { let r = rowsN.findIndex(e => e <= q.f); if (r < 0) r = rowsN.length; rowsN[r] = q.f + q.d; const p0 = Math.max(0, (q.f - pg) / 2.4), p1 = Math.min(100, (q.f + q.d - pg) / 2.4); return `<span class="${q.k}" style="left:${p0.toFixed(1)}%;width:${(p1 - p0).toFixed(1)}%;top:${r * 28}px" title="${esc(q.n)}">${esc(q.n)}</span>`; }).join('')}<u style="height:${rowsN.length * 28}px"></u></div><i>第 ${pg / 30} 秒到第 ${pg / 30 + 8} 秒</i>` : chip('還沒有聲音', 'no')}</div>`);
      }
      if (k === 'turn' && me) line('轉彎', chip(`畫了 ${w.lines.filter(q => !q.dot).length} 條線`) + chip(`一共轉了 ${Math.round(me.turned)} 度`, me.turned && me.turned % 360 === 0 ? 'on' : ''));
      if (k === 'cast') {
        line('廣播過', w.casts.slice(-4).map(c => chip(`📢 ${c.m}`, 'on')).join('') || chip('還沒有廣播', 'no'));
        line('誰在等', L.actors.map(a => { const m = [...new Set((cur.code[a.id] || []).filter(t => t.type === 'event_whenbroadcastreceived').map(t => t.fields.BROADCAST_OPTION))]; if (!m.length) return ''; const q = w.act(a.id), hit = q && q.ear != null && w.frame - q.ear < 60; return chip(`${a.name} 👂 ${m.join('、')}`, hit ? 'on' : w.casts.length && !m.some(x => w.casts.some(c => c.m === x)) ? 'bad' : ''); }).join('') || chip('沒有人在等', 'no'));
      }
      if (k === 'vars') Object.keys(w.vars).forEach(v => { const h = w.hist[v] || []; line(`📦 ${esc(v)}`, chip(w.vars[v] === '' ? '（空的）' : w.vars[v], 'big') + (h.length > 1 ? `<i>${esc(h.slice(-7).map(x => (x === '' ? '空' : x)).join(' → '))}</i>` : '')); });
      if (k === 'proc') { const p = L.proc; line(`📜 ${esc(p.name)}`, w.calls.slice(-4).map(c => chip(p.args.length ? `第 ${c.id} 次：${p.args.map((n, i) => `${n}＝${Math.round(+c.args[i] * 10) / 10 || 0}`).join('、')}` : `第 ${c.id} 次`, w.now === c.id ? 'on' : '')).join('') || chip('還沒有人叫它做事', 'no')); }
      if (k === 'clone') { const c = w.actors.filter(a => a.clone); line('👥 分身', chip(`變出過 ${w.made} 個`) + chip(`現在有 ${c.length} 個`, c.length ? 'on' : 'no') + (c.length ? `<i>${c.map(a => a.clone).sort((p, q) => p - q).slice(0, 12).join('、')} 號${c.length > 12 ? '…' : ''}</i>` : '')); }
      if (k === 'list') Object.keys(w.lists).forEach(n => { const l = w.lists[n]; line(`📋 ${esc(n)}`, l.length ? `<ol>${l.slice(0, 10).map((v, i) => `<li class="${busy && w.look[n] === i + 1 ? 'on' : ''}"><u>${i + 1}</u>${esc(v)}</li>`).join('')}</ol>` : chip('空的', 'no')); });
    });
    const h = rows.length ? `<h4>🔍 透視鏡：電腦現在知道什麼</h4>${rows.join('')}` : '';
    if (h !== xs || !box.firstChild) { xs = h; box.innerHTML = h; }
  }

  // ── 汪汪的說明 ──
  function guide() {
    const box = host && host.querySelector('#skGuide'); if (!box || !cur) return;
    const L = cur.L, last = cur.last, btn = (id, t, c) => `<button class="btn ${c || 'btn-soft'}" id="${id}">${t}</button>`;
    let h = '', cls = '';
    if (cur.phase === 'ask') h = `<div class="pc-stepn">① 先猜猜看</div><div class="pc-say">${L.ask}</div><div class="pc-acts sk-opts">${L.opt.map((o, i) => `<button class="btn btn-soft" data-opt="${i}">${esc(o)}</button>`).join('')}</div>`;
    else if (cur.phase === 'watch') h = `<div class="pc-stepn">② 看看電腦怎麼做</div><div class="pc-say">你猜「<b>${esc(L.opt[cur.pick])}</b>」。${auto(L) ? '注意看舞台…' : `${esc(L.mouse || L.click || '按舞台下面的按鈕')}，看看會怎樣。`}</div><div class="pc-acts">${btn('skTell', auto(L) ? '⏭️ 直接告訴我' : '👀 我看到了', auto(L) ? '' : 'btn-orange')}</div>`;
    else if (cur.phase === 'done') {
      const i = K.LESSONS.indexOf(L), nx = K.LESSONS[i + 1], r = cur.res || {}; cls = ' pc-fin';
      h = `<div class="pc-finbig">🎉 ${esc(cur.cheer || (cur.cheer = PRAISE[Math.floor(Math.random() * PRAISE.length)]))}${r.stars ? '⭐'.repeat(r.stars) : ''}</div><div>${esc(r.note || '')}</div><div class="pc-hint">✨ 再玩玩看：${L.more}</div>${last && !last.ok ? `<div class="pc-extra">現在的結果：${last.items ? itemsHtml(last.items) : esc(last.msg)}</div>` : ''}
        <div class="pc-acts">${nx ? btn('skNext', `${nx.ch !== L.ch ? `第 ${nx.ch} 章` : '下一關'}：${nx.icon} ${esc(nx.t)} ➜`, 'btn-orange') : ''}${L.proj ? btn('skReal', '🏠 到真的 Scratch 做一次') : ''}${btn('skAgain', '🔁 這一關重來')}</div>`;
    } else {
      const canSkip = cur.hints >= L.hints.length || cur.fails >= 3;
      h = `<div class="pc-stepn">${L.ask ? '③ 換你動手' : L.step || '🎨 自由設計'}</div>${cur.told ? `<div class="sk-why">${cur.pick === L.ans ? '✔ 猜對了！' : '跟你猜的不一樣喔。'}${L.why}</div>` : ''}<div class="pc-say">${L.task}</div>
        ${L.items ? itemsHtml(last && last.items ? last.items : L.items.map(i => [i[0], false])) : last && !last.ok ? `<div class="pc-extra warn">👀 ${esc(last.msg)}</div>` : ''}
        ${cur.hints ? `<div class="pc-hint">${L.hints.slice(0, cur.hints).map(t => `<div>💡 ${t}</div>`).join('')}</div>` : ''}
        <div class="pc-acts">${cur.hints < L.hints.length ? btn('skHint', `💡 提示${cur.hints ? `（還有 ${L.hints.length - cur.hints} 個）` : ''}`) : ''}${btn('skGoal', L.proj ? '👀 看一個範例' : '👀 看目標')}${btn('skAgain', '🔁 重來')}${canSkip && !L.proj ? btn('skSkip', '⏭️ 先跳過') : ''}<span class="pc-extra tip" id="skShake" hidden></span></div>`;
    }
    box.innerHTML = `<div class="pc-dog${cur.phase === 'done' ? ' pc-dog-happy' : ''}">🐶</div><div class="pc-bubble${cls}">${h}</div>`;
    const on = (id, fn) => { const e = box.querySelector('#' + id); if (e) e.addEventListener('click', fn); };
    box.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => { cur.pick = +b.dataset.opt; cur.phase = 'watch'; run('watch'); guide(); fit(); }));
    on('skTell', reveal);
    on('skHint', () => { cur.hints++; guide(); fit(); });
    on('skGoal', () => { run('goal'); shake(L.proj ? '這是一個做好的範例，你的可以不一樣！' : `這是做好的樣子。${auto(L) ? '' : '你也可以操作看看。'}`); });
    on('skAgain', () => { const c0 = cur; H.ask('要把積木恢復成原來的樣子，重新開始這一關嗎？', () => { if (cur !== c0) return; delete drafts[L.id]; if (L.proj) { delete data().work[L.id]; H.api.save(); } start(L.id); }, { ok: '重新開始', no: '繼續做' }); });
    on('skSkip', () => { const c0 = cur; H.ask('先跳過這一關嗎？跳過沒有星星，之後可以再回來完成。', () => { if (cur !== c0) return; reward(L.id, L.t, false, true); const nx = K.LESSONS[K.LESSONS.indexOf(L) + 1]; if (nx) start(nx.id); else go('map'); }, { ok: '跳過', no: '我再試試' }); });
    on('skNext', () => { H.fs(); start(K.LESSONS[K.LESSONS.indexOf(L) + 1].id); });
    on('skReal', () => { leave(); realNo = L.ch; realRes = null; go('real'); });
  }
  const itemsHtml = it => `<div class="pc-items">${it.map(([n, ok]) => `<span class="${ok ? 'on' : ''}">${ok ? '✅' : '⬜'} ${esc(n)}</span>`).join('')}</div>`;
  function reveal() { if (!cur || cur.phase !== 'watch') return; cur.phase = 'task'; cur.told = true; cur.mode = ''; if (cur.L.noWatch) { cur.w.stop(); } guide(); fit(); }
  function shake(t) {
    const s = host.querySelector('#skShake'), g = host.querySelector('#skGuide');
    if (s) { s.hidden = false; s.textContent = t; } else if (g) { g.classList.remove('sk-shake'); void g.offsetWidth; g.classList.add('sk-shake'); }
  }

  // 積木區的高度配合螢幕：說明、積木、舞台盡量一次看得到
  function fit() {
    const m = host && host.querySelector('.sk-main'), box = host && host.querySelector('#skWs'); if (!m || !box || !box.offsetParent) return;
    if (window.innerWidth < 900) box.style.height = '';
    else {
      const tb = document.querySelector('.topbar'), bn = document.querySelector('body:not(.nav-top) .bottom-nav'), card = host.querySelector('.sk-play');
      const top = tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0, bot = bn && getComputedStyle(bn).display !== 'none' ? bn.offsetHeight : 0;
      box.style.height = Math.max(380, Math.min(680, window.innerHeight - top - bot - (box.getBoundingClientRect().top - card.getBoundingClientRect().top) - 24)) + 'px';
    }
    if (ws) try { window.Blockly.svgResize(ws); } catch (e) { /* 忽略 */ }
  }

  // ── 🏠 到真的 Scratch 做一次＋作品檢查站 ──
  let realNo = 1, realRes = null;
  function realHtml() {
    const c = K.CHAPTERS[realNo - 1], R = K.REAL[realNo], r = realRes;
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-go="scratch">← 地圖</button><h2>🏠 到真的 Scratch 做一次</h2><span class="pc-chtag" style="background:${c.color}">第 ${realNo} 章　${esc(c.name)}</span></div>
      <div class="sk-real2"><section class="pc-exrule"><b>🎨 ${esc(R.t)}</b><ol>${R.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        <a class="btn btn-orange" href="https://scratch.mit.edu/projects/editor/" target="_blank" rel="noopener">打開 Scratch ↗</a>
        <p class="pc-note">介面是英文的話，按左上角的地球換成「繁體中文」。沒有帳號也可以做，做好按「檔案 → 下載到你的電腦」。</p></section>
      <section class="sk-station"><b>🔎 作品檢查站</b><p>選你剛剛下載的檔案（最後面是 .sb3）。檔案只在這台電腦裡打開，不會傳出去。</p>
        <label class="btn btn-orange sk-file">📂 選作品檔案<input type="file" id="skFile" accept=".sb3"></label>
        <div id="skRes" aria-live="polite">${r ? r.err ? `<div class="pc-extra warn">${esc(r.err)}</div>` : `<p>「${esc(r.name)}」：${r.ok ? '全部都有做到！🎉' : '還差一點點：'}</p>${itemsHtml(r.items)}${r.note ? `<div class="pc-hint">${esc(r.note)}</div>` : ''}<p class="pc-note">這裡只檢查有沒有用到這些積木。好不好玩，要請同學試玩看看喔！</p>` : `<p class="pc-note">會檢查：${R.chk.map(q => esc(q[0])).join('、')}。</p>`}</div></section></div></div>`;
  }
  // 打開 .sb3（其實是 zip），只看接在「開頭積木」下面、真的會執行的積木
  async function readSb3(file) {
    if (file.size > 60e6) throw new Error('檔案太大了，請選 Scratch 的作品檔。');
    if (!window.JSZip) await K.loadJs('jszip.min.js');
    let pj;
    try { const zip = await window.JSZip.loadAsync(file), f = zip.file('project.json'); pj = JSON.parse(await f.async('string')); } catch (e) { throw new Error('這個檔案打不開。請選從 Scratch 下載的 .sb3 檔。'); }
    return digest(pj);
  }
  function digest(pj) {
    if (!pj || !Array.isArray(pj.targets)) throw new Error('這不是 Scratch 3 的作品檔。');
    const HAT = /^(event_when|control_start_as_clone$|procedures_definition$)/, vars = [], lists = []; let listLen = 0;
    const T = pj.targets.map(t => {
      const bl = t.blocks || {}, list = [], seen = new Set();
      Object.values(t.variables || {}).forEach(v => vars.push(v[0])); Object.values(t.lists || {}).forEach(v => { lists.push(v[0]); listLen += (v[1] || []).length; });
      const go2 = (id, ups) => { for (let b = bl[id]; b && !seen.has(id); id = b.next, b = bl[id]) {
        seen.add(id); if (b.opcode) list.push([b.opcode, ups, b]);
        Object.values(b.inputs || {}).forEach(i => (Array.isArray(i) ? i.slice(1) : []).forEach(x => { if (typeof x === 'string') go2(x, ups.concat(b.opcode)); else if (Array.isArray(x) && x[0] === 12) list.push(['data_variable', ups, {}]); else if (Array.isArray(x) && x[0] === 11) list.push(['@msg', ups, { m: x[1] }]); }));
        if (!b.next) break;
      } };
      Object.keys(bl).forEach(id => { const b = bl[id]; if (b && b.topLevel && HAT.test(b.opcode || '') && b.next) go2(id, []); });
      return { stage: !!t.isStage, name: t.name, list, n: op => list.filter(q => q[0] === op).length };
    });
    const all = T.flatMap(t => t.list);
    return { sprites: T.filter(t => !t.stage), vars, lists, listLen, n: op => all.filter(q => q[0] === op).length, inside: (op, outs) => all.some(q => q[0] === op && q[1].some(u => outs.includes(u))),
      msgsOk() { const sent = all.filter(q => q[0] === '@msg').map(q => q[2].m), got = all.filter(q => q[0] === 'event_whenbroadcastreceived').map(q => ((q[2].fields || {}).BROADCAST_OPTION || [])[0]); const lc = s => String(s).toLowerCase(); return sent.length > 0 && sent.every(m => got.some(g => lc(g) === lc(m))); } };
  }
  const station = (no, S) => K.REAL[no].chk.map(([n, f]) => { let ok = false; try { ok = !!f(S); } catch (e) { console.error(e); } return [n, ok]; });
  function bindReal() {
    const no = realNo, inp = host.querySelector('#skFile');
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      host.querySelector('#skRes').innerHTML = '<p>檢查中…</p>';
      let r;
      try { const items = station(no, await readSb3(f)); r = { name: f.name, items, ok: items.every(i => i[1]), note: '' }; if (r.ok) r.note = reward('real' + no, `真的 Scratch：${K.REAL[no].t}`, false, false).note; } catch (e) { r = { err: e.message || '這個檔案打不開。' }; }
      if (realNo !== no) return;
      realRes = r; if (view === 'real' && H.shown()) paint();
    });
  }

  // ── 換畫面 ──
  function leave() {
    K.hush(); if (UI()) UI().stop('leave');
    if (cur) { if (ws) stash(true); if (view === 'lesson') keep(); }
    cancelAnimationFrame(raf); if (ws) { try { ws.dispose(); } catch (e) { /* 忽略 */ } ws = null; }
    const a = document.getElementById('skAsk'); if (a) a.remove(); cur = null; xs = '';
  }
  function go(v) { view = v; paint(); }
  function paint() {
    if (!host) return;
    addStyle();
    if (ws) { try { ws.dispose(); } catch (e) { /* 忽略 */ } ws = null; }
    if (view === 'exam' && UI()) { UI().render(host, H, { map: () => go('map'), lesson: id => start(id) }); H.sync(); return; }
    host.innerHTML = view === 'lesson' && cur ? lessonHtml(cur.L) : view === 'real' ? realHtml() : mapHtml();
    host.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { leave(); if (b.dataset.go === 'hub') { view = 'map'; H.back(); } else go('map'); }));
    host.querySelectorAll('[data-skexam]').forEach(b => b.addEventListener('click', () => { H.fs(); K.course.goExam(); paint(); }));
    host.querySelectorAll('[data-sk]').forEach(b => b.addEventListener('click', () => { H.fs(); start(b.dataset.sk); }));
    host.querySelectorAll('[data-real]').forEach(b => b.addEventListener('click', () => { realNo = +b.dataset.real; realRes = null; go('real'); }));
    H.sync();
    if (view === 'lesson' && cur) mount();
    if (view === 'real') bindReal();
    if (view !== 'map') { const c = host.querySelector('.card-box'), tb = document.querySelector('.topbar'); if (c) window.scrollBy(0, c.getBoundingClientRect().top - (tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0) - 6); }
  }
  // h：{ api, ask, fs（要求全螢幕）, back（回電腦教室）, sync（更新全螢幕樣式）, shown（畫面還在嗎） }
  K.course.render = function (el, h) {
    host = el; H = h;
    if (!bound) {
      bound = true;
      let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (cur && H.shown()) fit(); }, 150); });
      const key = (ev, dn) => {
        if (!cur || view !== 'lesson' || !H.shown() || !cur.L.keys || document.querySelector('.pc-ask')) return;
        const k = KEYMAP[ev.key], e = ev.target; if (!k || !cur.L.keys.includes(k) || (e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))) return;
        if (k === 'space' && e && e.tagName === 'BUTTON') return;      // 空白鍵按在按鈕上：照常按按鈕
        ev.preventDefault(); ev.stopPropagation();
        if (dn) press(k); else if (cur.w) cur.w.held[k] = false;
      };
      window.addEventListener('keydown', ev => key(ev, true), true); window.addEventListener('keyup', ev => key(ev, false), true);
      // 用滑鼠、手指按過「執行」以後，焦點會留在按鈕上，這時按空白鍵會變成再按一次按鈕（遊戲重來）。所以按完就放開
      window.addEventListener('click', ev => { const b = ev.detail && cur && view === 'lesson' && (cur.L.keys || []).includes('space') && ev.target.closest && ev.target.closest('.sk-play button'); if (b) b.blur(); });
      window.addEventListener('pagehide', () => { try { if (cur) { if (ws) stash(true); keep(); } } catch (e) { /* 忽略 */ } });
    }
    paint();
  };
  const testing = () => view === 'exam' && !!UI() && UI().playing();
  K.course.inLesson = () => (view === 'lesson' && !!cur) || testing();
  K.course.busy = () => (view === 'lesson' && !!cur && cur.phase !== 'done') || testing();
  K.course.inExam = testing;
  K.course.goExam = () => { if (testing()) return; leave(); view = 'exam'; UI().intro(); };
  K.course.recover = api => { if (UI()) UI().recover(api); };
  K.course.leave = () => { leave(); view = 'map'; };
  K.course.pause = () => { if (UI()) UI().stop('leave'); if (!cur) return; if (ws) stash(true); keep(); stopRun(); };
  K.course.resume = () => { if (cur && view === 'lesson') { loop(); fit(); } };
  K.course._t = { start, cur: () => cur, ws: () => ws, run, judge, reveal, reward, digest, station, data, go, stash, setSlow: v => { slow = v; }, setReal: n => { realNo = n; realRes = null; } };

  function addStyle() {
    if (document.getElementById('skStyle')) return;
    const st = document.createElement('style'); st.id = 'skStyle';
    st.textContent = `
.sk-cat .pc-cath{color:#b45a00;border-color:#ffb347}.sk-card{background:linear-gradient(135deg,#fff4e0,#ffe6c4)}.sk-card .pc-prog{color:#a85200}
.pc-l.sk-proj{border-color:#ffc56b}.pc-l.sk-real{background:rgba(255,255,255,.5);border:2px dashed #c9b7a0}.pc-l.sk-real.done{background:#f1fbef}
.sk-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:12px;align-items:start}
.sk-left,.sk-right{min-width:0}.sk-ws{height:460px;border:2px solid #ffe0b0;border-radius:14px;overflow:hidden;background:#fff;position:relative}.sk-load{padding:40px;text-align:center;font-size:1.1rem}
.sk-tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.sk-tabs button{display:flex;align-items:center;gap:6px;min-height:44px;border:2px solid #ead9c0;background:#fff;border-radius:12px;padding:4px 14px 4px 8px;font:inherit;font-weight:bold;color:#4a3a55;cursor:pointer}.sk-tabs button.on{background:#ffb347;border-color:#d98200;color:#3a2400}.sk-tabs img{width:38px;height:30px;object-fit:contain}.sk-hint{font-size:.85rem;color:#7a6a85}
.sk-bar{display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap}.sk-bar .btn{min-height:44px;padding:6px 14px;flex:1 1 auto;white-space:nowrap}.sk-go{background:#1f8a45;color:#fff}
.sk-cv{display:block;width:100%;aspect-ratio:4/3;height:auto;border:2px solid #ead9c0;border-radius:12px;background:#fff}
.sk-keys{display:flex;gap:8px;justify-content:center;margin-top:8px}.sk-keys .btn{min-height:50px;padding:6px 4px;font-size:.98rem;white-space:nowrap;flex:1;user-select:none;-webkit-user-select:none;touch-action:none}
.sk-tip{margin:6px 0 0;font-weight:bold;color:#8a4b00}
.sk-x h4{margin:10px 0 4px;font-size:1rem;color:#4a3a55}.sk-xr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#f6f2ff;border-radius:10px;padding:6px 10px;margin-bottom:6px;font-size:.98rem}.sk-xr b{color:#4a3a55}.sk-xr i{font-style:normal;color:#6a5a7a}
.sk-xr span{background:#fff;border:2px solid #cdbff0;border-radius:8px;padding:0 8px;font-variant-numeric:tabular-nums}.sk-xr span.on{background:#2a7a3f;border-color:#2a7a3f;color:#fff}.sk-xr span.no{border-style:dashed;color:#6a5a7a}.sk-xr span.bad{border-color:#d32f2f;color:#c62828}.sk-xr span.big{font-size:1.35rem;font-weight:bold;border-color:#db6e00}
.sk-xr ol{display:flex;flex-wrap:wrap;gap:4px;list-style:none;margin:0;padding:0}.sk-xr li{display:flex;flex-direction:column;align-items:center;min-width:52px;background:#fff;border:2px solid #e0520f;border-radius:8px;padding:0 8px 2px}.sk-xr li u{text-decoration:none;font-size:.78rem;color:#a83a08}.sk-xr li.on{background:#e0520f;color:#fff}.sk-xr li.on u{color:#fff}
.sk-tl{display:block}.sk-tl>div{position:relative;margin:4px 0}.sk-tl>div span{position:absolute;box-sizing:border-box;height:25px;overflow:hidden;white-space:nowrap;font-size:.85rem;line-height:21px;padding:0 4px;background:#f7d9f0;border-color:#b8479f}.sk-tl>div span.say{background:#e6f1ff;border-color:#4c97ff}.sk-tl>div span.note{padding:0 1px;text-align:center;font-size:.78rem;background:#d8f3e4;border-color:#0b8e69}.sk-tl u{display:block;text-decoration:none}
.sk-pick{flex-basis:100%;background:#fff8ec;border:2px solid #ffe0b0;border-radius:14px;padding:8px 12px}.sk-pick div{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.sk-tabs .sk-pick button{padding:4px 8px;min-width:52px;justify-content:center}
.sk-lit>.blocklyPath{stroke:#e5383b!important;stroke-width:4px!important}
.sk-why{background:#eef7ff;border-radius:10px;padding:6px 10px;margin:4px 0 8px;line-height:1.7}.sk-opts .btn{font-size:1.08rem;min-height:48px}
.sk-play .pc-guide{min-height:0}.sk-play .pc-bubble{min-width:0}
.sk-shake{animation:skShake .4s}@keyframes skShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.sk-in{font-size:1.6rem;width:100%;box-sizing:border-box;text-align:center;border:2px solid #cdbff0;border-radius:12px;padding:8px;margin-bottom:10px}.sk-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}.sk-pad button{min-height:52px;font-family:inherit;font-weight:bold;font-size:1.5rem;border:0;border-radius:12px;background:#f1ecf7;color:#2a2140;cursor:pointer}.sk-pad [data-n=x]{grid-column:1/-1;font-size:1.05rem}
.sk-real2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.sk-real2 ol{margin:8px 0 12px;padding-left:1.4em;line-height:1.9}.sk-station{background:#eef9ff;border:2px solid #bfe3f7;border-radius:18px;padding:12px 16px}.sk-file{display:inline-flex;align-items:center;min-height:46px;position:relative;cursor:pointer}.sk-file input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.blocklyWidgetDiv,.blocklyDropDownDiv,.blocklyTooltipDiv{z-index:9400!important}
@media (max-width:899px){.sk-main{grid-template-columns:minmax(0,1fr)}.sk-right{order:-1;max-width:470px;width:100%;margin:0 auto}.sk-ws{height:520px}}
@media (min-width:900px) and (max-width:1100px){.sk-main{grid-template-columns:minmax(0,1fr) minmax(0,380px)}}
@media (prefers-reduced-motion:reduce){.sk-shake{animation:none}}`;
    document.head.appendChild(st);
  }
})();
