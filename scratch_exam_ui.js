// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🎓 Scratch 能力檢測：作答畫面、成績單、PDF（老師 12-29）
// 題目和評分在 scratch_exam.js；畫面掛在 Scratch 積木教室裡（scratch_course.js 的 view 'exam'）；填班級座號、送成績跟小畫家檢定共用（paint_course.js 的 whoForm、exam_send.js）。
// 作答中不告訴學生對錯；題號只看得出有沒有作答，交卷前每一題都可以回來改。離開、換分頁、關網頁、時間到都自動交卷。
// 紀錄：state.scr.exam = { hist:[…最多 30 次], who, best, starGiven, starScore, live（作答中的進度，JSON 字串）, liveDone }
//   一次檢定 { d, score, sec, cats, ok, n, stars, how, q 每題得分, qt 每題秒數, qk 沒作答的題, qv 題目版本, f 卷別, a 錯在哪（-1 沒作答、0 對、n 第幾種常見的錯）, who, dv, ip, gid }
(function () {
  'use strict';
  const K = window.PuppyScratch; if (!K || !K.EXAM) return;
  const E = K.EXAM, T = E.tasks, N = T.length;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const copy = o => JSON.parse(JSON.stringify(o)), P = () => window.PuppyPaint, EX = () => window.PuppyExams, fmt = v => String(Math.round(v * 10) / 10);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, plain = h => String(h).replace(/<[^>]+>/g, '');
  const KEYNAME = { space: '空白鍵', 'left arrow': '⬅', 'right arrow': '➡', 'up arrow': '⬆', 'down arrow': '⬇' };
  const KEYMAP = { ' ': 'space', ArrowLeft: 'left arrow', ArrowRight: 'right arrow', ArrowUp: 'up arrow', ArrowDown: 'down arrow' };
  let host = null, H = null, nav = null, api = null, mode = 'intro', X = null, R = null;
  let ws = null, raf = 0, C = null, bound = false, saveT = 0;      // C：目前這一題程式題的執行狀態 { L, actor, w, vars }

  function data() {
    const st = api.getState(), O = (o, k) => { if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; return o[k]; };
    const e = O(O(st, 'scr'), 'exam'); if (!Array.isArray(e.hist)) e.hist = []; return e;
  }
  const guest = () => P().whoForm.guest();
  const best = e => (e.hist.length ? `最高 ${e.best || 0} 分・測過 ${e.hist.length} 次` : '還沒測驗過');

  // ══════════════ 卡片、說明頁 ══════════════
  const card = a => { api = a; style(); return `<button class="pc-card pc-c3" data-goexam="1"><span class="pc-ci">🎓</span><b>Scratch 能力檢測</b><small>${E.minutes} 分鐘、${N} 題、滿分 100 分。配對、點舞台、排順序、抓錯誤、動手寫程式，最後有學習診斷成績單。</small><span class="pc-prog">${best(data())}</span></button>`; };
  const mapCard = a => { api = a; style(); return `<button class="pc-examcard" data-skexam="1"><span class="pc-ci">🎓</span><span><b>最後關卡：Scratch 能力檢測</b><small>學完以後來挑戰！${E.minutes} 分鐘、滿分 100 分。第 9 章「清單」不會考。第一次檢測可以拿到「分數÷10」顆星星。</small></span><span class="pc-prog">${best(data())}</span></button>`; };
  function introHtml() {
    const e = data(), w = P().whoForm.parse(guest() ? '' : e.who || (api.getState().paintc && api.getState().paintc.exam && api.getState().paintc.exam.who) || '');
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-x="map">← 積木教室</button><h2>🎓 Scratch 能力檢測</h2></div><div class="pc-exintro">
      <div class="pc-exrule"><b>📋 檢測規則</b><ul>
        <li>⏰ 時間 <b>${E.minutes} 分鐘</b>，共 <b>${N} 題</b>，滿分 <b>100 分</b>。時間到會自動交卷。</li>
        <li>🧩 題型有：${Object.values(E.types).join('、')}。寫程式的題目，看<b>執行起來對不對</b>，積木排法跟別人不一樣沒關係。</li>
        <li>🔢 不會的先跳過，<b>點上面的題號</b>就能回來；交卷以前每一題都可以改。作答中不會告訴你對或錯。</li>
        <li>📚 會考第 1～8、10～12 章，<b>不考第 9 章「清單」</b>。題目有甲、乙、丙三卷，隔壁同學的題目可能跟你不一樣。</li>
        <li>⭐ <b>第一次</b>完成，可以拿到 <b>分數÷10</b> 顆星星；之後可以再測，但不會再加星星。${e.starGiven ? '<br><span class="pc-warn">你已經拿過第一次的星星了，這次只記錄分數。</span>' : ''}</li>
        <li>🚪 按離開、換到別的分頁、關掉網頁，都會<b>自動交卷</b>。</li></ul></div>
      <div class="pc-excats">${E.cats.map(c => `<div><span>${E.icons[c[0]]} ${c[1]}</span><b>${c[2]} 分</b></div>`).join('')}</div>
      ${P().whoForm.html(w)}
      <button class="btn btn-orange pc-exgo" id="pcExamGo">🚀 開始檢測（計時 ${E.minutes} 分鐘）</button><p class="pc-whotip" id="sxMsg" role="alert"></p>${histHtml()}</div></div>`;
  }
  function histHtml() {
    const h = data().hist; if (!h.length) return '';
    return `<details class="pc-hist"><summary>📚 歷次檢測紀錄（${h.length} 次）</summary><table><tr><th>日期時間</th><th>當時填的班級座號姓名</th><th>分數</th><th>用時</th><th>拿滿分的題數</th><th>星星</th></tr>${h.slice().reverse().map(r => `<tr><td>${esc(r.d)}</td><td>${esc((EX() ? EX().showWho(r.who) : r.who) || '—')}</td><td><b>${r.score}</b>${r.how === 'leave' ? '<small class="pc-leave">中途離開</small>' : ''}</td><td>${mmss(r.sec)}</td><td>${r.ok}／${r.n}</td><td>${r.stars ? '⭐' + r.stars : '—'}</td></tr>`).join('')}</table></details>`;
  }
  function bindIntro() {
    P().whoForm.bind(host, () => { const e = data(), h = e.hist; return (h.length && h[h.length - 1].who) || e.who || ''; }, who => {
      const m = host.querySelector('#sxMsg'), go = host.querySelector('#pcExamGo'); m.textContent = '積木準備中…'; go.disabled = true;
      // 積木都準備好才開始計時
      K.load().then(() => { if (mode !== 'intro' || !host.contains(m)) return; if (!guest()) data().who = who; begin(who); })
        .catch(() => { m.textContent = '積木沒有載入成功，可能是網路不穩，請再按一次。'; go.disabled = false; });
      H.fs();
    });
  }
  function begin(who, form) {
    const h = data().hist, last = h[h.length - 1];
    // 第一次隨機抽一卷；同一個帳號再考就換下一卷
    const f = form != null ? form : last && !guest() ? ((+last.f || 0) + 1) % 3 : Math.floor(Math.random() * 3);
    X = { f, t0: Date.now(), end: Date.now() + E.minutes * 60000, i: 0, ans: T.map(() => null), qt: T.map(() => 0), tt: 0, sd: 1 + Math.floor(Math.random() * 1e6), who: String(who || '').slice(0, 20), fin: false, timer: 0 };
    if (EX()) EX().readIp();
    mode = 'exam'; saveLive(true); paint(); H.sync();
  }

  // ══════════════ 作答 ══════════════
  const Q = k => (X.items = X.items || {})[k] || (X.items[k] = E.item(k, X.f));
  // 每位學生選項順序不同；同一場回來看還是一樣
  function mix(n, k) { let s = (X.sd * 7919 + k * 104729 + 17) % 2147483647; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; r(); r(); const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function answered(k) { const a = X.ans[k]; if (a == null) return 0; if (T[k].type === 'match') { const n = a.filter(v => v >= 0).length; return n === 0 ? 0 : n < a.length ? 1 : 2; } if (T[k].type === 'order') return a.length ? 2 : 0; if (T[k].type === 'code') return E.plain(a) === E.plain(Q(k).code()) ? 0 : 2; return 2; }
  const left = () => T.filter((_, k) => !answered(k)).length;
  function setAns(v) { X.ans[X.i] = v; saveLive(); dots(); }
  function examHtml() {
    return `<div class="card-box pc-root pc-play sk-play sx-play"><div class="pc-top"><button class="btn btn-soft" id="sxLeave">✖ 離開</button><h2>🎓 Scratch 能力檢測</h2><span class="sx-form">${E.forms[X.f]}卷</span><span class="pc-timer" id="sxTimer">⏰ --:--</span><span class="pc-qdots" id="sxDots" role="group" aria-label="題號（點一下換題）"></span><button class="btn btn-orange" id="sxDone">📤 交卷</button></div>
      <div class="pc-guide" id="sxGuide"></div><div id="sxBody"></div>
      <div class="sx-nav"><button class="btn btn-soft" id="sxPrev">← 上一題</button><button class="btn btn-soft" id="sxClear">↺ 這一題重來</button><button class="btn btn-orange" id="sxNext">下一題 →</button></div></div>`;
  }
  function mountExam() {
    const $ = s => host.querySelector(s), same = fn => { const x0 = X; return () => { if (X === x0 && !X.fin) fn(); }; };
    const n = () => { const l = left(); return l ? `還有 ${l} 題沒作答，` : ''; };
    $('#sxLeave').addEventListener('click', () => H.ask(`要交卷離開嗎？${n()}已經作答的會存成一次成績。`, same(() => finish('leave')), { ok: '交卷離開', no: '繼續作答' }));
    $('#sxDone').addEventListener('click', () => { keepCode(); H.ask(`確定交卷嗎？${n()}交卷以後就不能改了。`, same(() => finish(left() ? 'early' : 'submit')), { ok: '交卷', no: '再檢查一下' }); });
    $('#sxDots').addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (b) goto(+b.dataset.k); });
    $('#sxPrev').addEventListener('click', () => goto(X.i - 1)); $('#sxNext').addEventListener('click', () => goto(X.i + 1));
    $('#sxClear').addEventListener('click', () => H.ask('要清掉這一題的作答，重新開始嗎？', same(() => { endTask(); X.ans[X.i] = null; saveLive(); load(X.i); }), { ok: '重新開始', no: '取消' }));
    clearInterval(X.timer); X.timer = setInterval(tick, 500); tick(); load(X.i);
  }
  function tick() {
    if (!X || X.fin) return;
    const s = Math.max(0, (X.end - Date.now()) / 1000), el = host && host.querySelector('#sxTimer');
    if (el) { el.textContent = '⏰ ' + mmss(Math.ceil(s)); el.classList.toggle('low', s <= 180); }
    if (s <= 0) finish('time');
  }
  function dots() {
    const d = host && host.querySelector('#sxDots'); if (!d) return;
    d.innerHTML = T.map((_, k) => { const a = answered(k); return `<button type="button" data-k="${k}" class="${k === X.i ? 'now' : a === 2 ? 'sx-a' : a === 1 ? 'sk' : ''}"${k === X.i ? ' aria-current="true"' : ''} title="第 ${k + 1} 題${a === 2 ? '（已作答）' : a ? '（還沒做完）' : '（還沒作答）'}">${k + 1}</button>`; }).join('');
    host.querySelector('#sxPrev').disabled = X.i === 0; host.querySelector('#sxNext').disabled = X.i === N - 1;
  }
  function keepTime() { if (X.tt) { X.qt[X.i] += (Date.now() - X.tt) / 1000; X.tt = Date.now(); } }
  function endTask() { keepCode(); K.hush(); cancelAnimationFrame(raf); if (ws) { try { ws.dispose(); } catch (e) { /* 忽略 */ } ws = null; } C = null; }
  function goto(k) { if (!X || X.fin || k === X.i || !(k >= 0 && k < N)) return; endTask(); keepTime(); load(k); saveLive(); }
  function load(k) {
    X.i = k; X.tt = Date.now();
    const t = T[k], q = Q(k), cat = E.cats.find(c => c[0] === t.cat), body = host.querySelector('#sxBody');
    host.querySelector('#sxGuide').innerHTML = `<div class="pc-dog">🎓</div><div class="pc-bubble"><div class="pc-stepn">第 ${k + 1}／${N} 題　${E.icons[t.cat]} ${cat[1]}　${E.types[t.type]}　（${t.pts} 分）</div><div class="pc-say">${q.say}</div>${t.type === 'code' ? `<ul class="sx-items">${q.items.map(i => `<li>${esc(i[0])}（${i[1]} 分）</li>`).join('')}</ul>` : ''}</div>`;
    host.querySelector('.sx-play').classList.toggle('sx-code', t.type === 'code'); dots(); body.innerHTML = '';
    try { ({ match, spot, order, pick, tap, code })[t.type](body, q, k); } catch (e) { console.error(e); body.innerHTML = '<p class="pc-extra warn">這一題的畫面出錯了，請先做別題，再告訴老師。</p>'; }
    const c = host.querySelector('.card-box'), tb = document.querySelector('.topbar'); if (c) window.scrollBy(0, c.getBoundingClientRect().top - (tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0) - 6);
  }

  // ── 把積木畫成圖（用一個看不見的積木區畫好，再複製出來）──
  let draftWs = null, draftBox = null;
  const theme = () => K.theme || (K.theme = window.Blockly.Theme.defineTheme('puppy', { base: window.Blockly.Themes.Zelos, startHats: true, fontStyle: { family: '"Microsoft JhengHei","PingFang TC",sans-serif', weight: 'bold', size: 12 }, componentStyles: { flyoutBackgroundColour: '#fff8ec', flyoutOpacity: 1, workspaceBackgroundColour: '#ffffff' } }));
  function names(q, codes) { return { others: (q.others || []).concat((codes || []).map(c => [c.name, c.name])), vars: q.vars || [], proc: q.proc, cos: q.cos || ['造型1', '造型2'], backs: q.backs || [], msgs: q.msgs || [] }; }
  function blocks(tops, nm, scale) {
    const B = window.Blockly;
    if (!draftBox || !draftBox.isConnected) { draftBox = document.createElement('div'); draftBox.setAttribute('aria-hidden', 'true'); draftBox.style.cssText = 'position:fixed;left:-3000px;top:0;width:1400px;height:900px;visibility:hidden;pointer-events:none'; document.body.appendChild(draftBox); draftWs = B.inject(draftBox, { renderer: 'zelos', theme: theme(), sounds: false, trashcan: false, readOnly: true, media: 'data:,', zoom: { startScale: 1 }, move: { scrollbars: false, drag: false, wheel: false } }); }
    K.setNames(nm); B.Events.disable();
    try { draftWs.clear(); B.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: copy(tops) } }, draftWs); } finally { B.Events.enable(); }
    // 好幾段程式：緊緊排在一起，不要空一大塊
    let y = 0; draftWs.getTopBlocks(true).forEach((b, i) => { const p = b.getRelativeToSurfaceXY(); b.moveBy(-p.x, i ? y - p.y : 0); y = (i ? y : p.y) + b.getHeightWidth().height + 26; });
    draftWs.getAllBlocks(false).forEach(b => { if (!b.isShadow()) b.getSvgRoot().setAttribute('data-bt', b.type); });
    const cv = draftWs.getCanvas(), g = cv.cloneNode(true), r = cv.getBBox(), s = scale || 0.85; g.removeAttribute('transform');
    g.querySelectorAll('[tabindex]').forEach(e => e.removeAttribute('tabindex')); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const d = document.createElement('div'); d.className = 'sx-bl injectionDiv ' + [...draftBox.querySelector('.injectionDiv').classList].filter(c => /renderer|theme/.test(c)).join(' ');
    const w = r.width + 8, h = r.height + 8;
    d.innerHTML = `<svg class="blocklySvg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(tops.map(t => t.type).join(' '))}" viewBox="${r.x - 4} ${r.y - 4} ${w} ${h}" style="width:${Math.round(w * s)}px;aspect-ratio:${w}/${h};max-width:100%;height:auto"></svg>`;
    d.firstChild.appendChild(g); d.firstChild.setAttribute('aria-label', d.textContent.replace(/\s+/g, ' ').trim()); return d;
  }
  // 程式：每個角色一欄
  function codesBox(q) {
    const d = document.createElement('div'); d.className = 'sx-codes';
    q.codes.forEach(c => { const s = document.createElement('section'); s.innerHTML = `<h4><img src="${K.artUrl(c.art)}" alt="">${esc(c.name)}的程式</h4>`; s.appendChild(blocks(c.code, names(q, q.codes), 0.9)); d.appendChild(s); });
    return d;
  }

  // ── 🔗 配對 ──
  const PCOL = ['#1c7ed6', '#d6336c', '#2b8a3e', '#b35c00'];
  function match(el, q, k) {
    const n = q.pairs.length, right = mix(n + 1, k), leftO = mix(n, k + 50); let a = (X.ans[k] || q.pairs.map(() => -1)).slice(), sel = -1;
    el.innerHTML = '<div class="sx-match"><div class="sx-col" data-s="l"></div><div class="sx-col" data-s="r"></div></div>';
    const L = el.querySelector('[data-s=l]'), Rr = el.querySelector('[data-s=r]');
    leftO.forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sx-m'; b.dataset.l = i; b.appendChild(blocks([q.pairs[i][0]], names(q), 0.95)); b.insertAdjacentHTML('beforeend', '<i></i>'); L.appendChild(b); });
    right.forEach(j => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sx-m sx-mt'; b.dataset.r = j; b.innerHTML = `<i></i><span>${esc(j < n ? q.pairs[j][1] : q.extra)}</span>`; Rr.appendChild(b); });
    const show = () => {
      el.querySelectorAll('.sx-m').forEach(b => { const li = b.dataset.l != null ? +b.dataset.l : a.indexOf(+b.dataset.r), on = b.dataset.l != null ? a[li] >= 0 : li >= 0, no = leftO.indexOf(li); b.style.setProperty('--mc', on ? PCOL[no] : ''); b.classList.toggle('on', on); b.classList.toggle('sel', b.dataset.l != null && +b.dataset.l === sel); b.setAttribute('aria-pressed', on); b.querySelector('i').textContent = on ? no + 1 : ''; });
    };
    el.querySelector('.sx-match').addEventListener('click', ev => {
      const b = ev.target.closest('.sx-m'); if (!b) return;
      if (b.dataset.l != null) { const i = +b.dataset.l; if (sel === i && a[i] >= 0) { a[i] = -1; sel = -1; setAns(a.slice()); } else sel = sel === i ? -1 : i; show(); return; }
      if (sel < 0) { const m = el.querySelector('.sx-tip'); m.classList.remove('sk-shake'); void m.offsetWidth; m.classList.add('sk-shake'); return; }
      const j = +b.dataset.r; a = a.map(v => (v === j ? -1 : v)); a[sel] = j; sel = leftO.find(i => a[i] < 0); if (sel == null) sel = -1;
      setAns(a.slice()); show();
    });
    el.insertAdjacentHTML('beforeend', '<p class="sx-tip">👈 先點左邊的積木，再點右邊的說明。數字一樣的就是配成一對，可以重新配。</p>'); sel = leftO.find(i => a[i] < 0); if (sel == null) sel = -1; show();
  }
  // ── 📍 點舞台 ──
  // v3.138.1（老師 12-29）：圖釘的尖端和滑鼠位置對不起來、很難點準 → 改成準星，中心就是滑鼠的位置，自動對齊格線的交叉點；可以點、拖、按方向鍵。
  // 故意不顯示座標數字：這一題考的就是「會不會看座標」，寫出數字就變成對答案了；只拉出兩條線，讓學生自己對軸上的數字。答案都要在交叉點上（自動測試會檢查）
  const SNAP = 50, snap = (v, m) => Math.max(-m, Math.min(m, Math.round(v / SNAP) * SNAP)) || 0;
  function spot(el, q, k) {
    el.innerHTML = `<div class="sx-two sx-spot"><div class="sx-codeb"></div><div><div class="sx-stage"><canvas class="sk-cv" width="960" height="720" tabindex="0" role="application" aria-label="舞台，請點出位置，也可以用方向鍵移動"></canvas><svg class="sx-aim" viewBox="-240 -180 480 360" aria-hidden="true"><circle class="hov" r="9" hidden></circle><g class="on" hidden><path class="ln"></path><circle r="11"></circle><path class="cr" d="M-17 0H-5M5 0H17M0 -17V-5M0 5V17"></path><circle class="dot" r="2.6"></circle></g></svg></div><p class="sx-tip">點一下，準星會自動對齊格線的交叉點。也可以按住拖${matchMedia('(pointer: fine)').matches ? '，或按方向鍵移動' : ''}。</p></div></div>`;
    el.querySelector('.sx-codeb').appendChild(blocks(q.code, names(q), 1.1));
    const cv = el.querySelector('canvas'), S = el.querySelector('.sx-aim'), on = S.querySelector('.on'), hov = S.querySelector('.hov'), L = { back: q.back, grid: true, actors: q.actor ? [q.actor] : [] }, w = K.World(L, {}, {});
    const vis = (e, v) => { if (v) e.removeAttribute('hidden'); else e.setAttribute('hidden', ''); };
    const show = () => {
      const a = X && X.ans[k]; vis(on, !!a); if (!a) return;
      on.setAttribute('transform', `translate(${a[0]} ${-a[1]})`); on.querySelector('.ln').setAttribute('d', `M0 0H${-a[0]}M0 0V${a[1]}`);   // 兩條線拉到 x 軸、y 軸
    };
    const at = ev => { const r = S.getBoundingClientRect(); return [snap((ev.clientX - r.left) / r.width * 480 - 240, 200), snap(180 - (ev.clientY - r.top) / r.height * 360, 150)]; };
    const put = p => { const a = X.ans[k]; if (a && a[0] === p[0] && a[1] === p[1]) return; setAns(p); show(); };
    let n = 0, drag = false; const go = () => { if (!cv.isConnected) return; K.draw(cv, w, L); if (++n < 20) setTimeout(go, 100); }; go(); show();
    cv.addEventListener('pointerdown', ev => { if (ev.button) return; drag = true; try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } vis(hov, false); put(at(ev)); });
    cv.addEventListener('pointermove', ev => { const p = at(ev); if (drag) { put(p); return; } if (ev.pointerType !== 'mouse') return; hov.setAttribute('cx', p[0]); hov.setAttribute('cy', -p[1]); vis(hov, true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => cv.addEventListener(t, () => { drag = false; })); cv.addEventListener('pointerleave', () => vis(hov, false));
    cv.addEventListener('keydown', ev => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key]; if (!d) return; ev.preventDefault();
      const a = X.ans[k]; put(a ? [snap(a[0] + d[0] * SNAP, 200), snap(a[1] + d[1] * SNAP, 150)] : [0, 0]);
    });
  }

  // ── ↕️ 排順序 ──
  function order(el, q, k) {
    const all = q.list.concat(q.extra), pool = mix(all.length, k); let a = (X.ans[k] || []).slice();
    el.innerHTML = '<div class="sx-two sx-order"><section><h4>🧺 積木（點一下放到右邊）</h4><div class="sx-pool"></div></section><section><h4>📜 我排的程式（從上到下）</h4><ol class="sx-seq"></ol><p class="sx-tip">有一個積木是多的。用 ▲▼ 換順序，✖ 放回左邊。</p></section></div>';
    const A = el.querySelector('.sx-pool'), S = el.querySelector('.sx-seq'), pic = i => blocks([all[i]], names(q), 0.95);
    const set = v => { a = v; setAns(a.length ? a.slice() : null); show(); };
    function show() {
      A.innerHTML = ''; S.innerHTML = '';
      pool.filter(i => !a.includes(i)).forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sx-m'; b.appendChild(pic(i)); b.addEventListener('click', () => set(a.concat(i))); A.appendChild(b); });
      a.forEach((i, j) => {
        const li = document.createElement('li'); li.appendChild(pic(i)); const s = document.createElement('span'); s.className = 'sx-mv';
        [['▲', '往上移', () => { if (j) { const v = a.slice(); [v[j - 1], v[j]] = [v[j], v[j - 1]]; set(v); } }, !j], ['▼', '往下移', () => { if (j < a.length - 1) { const v = a.slice(); [v[j + 1], v[j]] = [v[j], v[j + 1]]; set(v); } }, j === a.length - 1], ['✖', '放回去', () => set(a.filter(x => x !== i)), false]].forEach(([t, n, fn, off]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = n; b.setAttribute('aria-label', n); b.disabled = off; b.addEventListener('click', fn); s.appendChild(b); });
        li.appendChild(s); S.appendChild(li);
      });
      if (!a.length) S.innerHTML = '<p class="sx-empty">還沒有積木</p>';
    }
    show();
  }

  // ── 👉 選答案 ──
  function pick(el, q, k) {
    const o = q.opts.map(x => (x.type ? { block: x } : x)), ord = mix(o.length, k), nm = names(q, q.codes);
    el.innerHTML = '<div class="sx-two"><div class="sx-codeb"></div><div class="sx-opts" role="radiogroup" aria-label="選項"></div></div>';
    el.querySelector('.sx-codeb').appendChild(codesBox(q)); const O = el.querySelector('.sx-opts');
    ord.forEach((i, j) => { const x = o[i], b = document.createElement('button'); b.type = 'button'; b.className = 'sx-m sx-o' + (x.pic ? ' sx-pic' : ''); b.dataset.o = i; b.setAttribute('role', 'radio'); b.innerHTML = `<i>${j + 1}</i>${x.pic ? `<span class="sx-svg">${x.pic}</span>` : ''}${x.t ? `<span>${esc(x.t)}</span>` : ''}`; if (x.block) b.appendChild(blocks([x.block], nm, 1)); b.addEventListener('click', () => { setAns(i); show(); }); O.appendChild(b); });
    if (o[0].pic) O.classList.add('g2');
    const show = () => O.querySelectorAll('[data-o]').forEach(b => { const on = X.ans[k] === +b.dataset.o; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); }); show();
  }

  // ── 🔎 點出錯的積木 ──
  function tap(el, q, k) {
    el.innerHTML = '<div class="sx-tapb"></div><p class="sx-tip">點一下積木，紅框就是你選的；點別的可以改。</p>';
    const b = el.querySelector('.sx-tapb'), qq = { ...q, codes: [{ name: q.name, art: q.art, code: q.code }] }; b.appendChild(codesBox(qq));
    const show = () => { b.querySelectorAll('.sk-lit').forEach(e => e.classList.remove('sk-lit')); const e = X.ans[k] && b.querySelector(`[data-bt="${X.ans[k]}"]`); if (e) e.classList.add('sk-lit'); };
    b.addEventListener('click', ev => { const e = ev.target.closest('[data-bt]'); if (!e) return; setAns(e.dataset.bt); show(); }); show();
  }

  // ── 🧩 寫程式 ──
  function code(el, q, k) {
    const L = q.L, keys = L.keys;
    el.innerHTML = `<div class="sk-main"><section class="sk-left"><div class="sk-tabs" id="sxTabs"></div><div class="sk-ws" id="sxWs"></div></section><section class="sk-right"><div class="sk-bar"><button class="btn sk-go" id="sxGo">⚑ 執行</button><button class="btn btn-soft" id="sxStop">■ 停止</button></div><canvas class="sk-cv" id="sxCv" width="960" height="720" role="img" aria-label="舞台"${L.click ? ' style="touch-action:none"' : ''}></canvas>
      ${keys ? `<div class="sk-keys">${keys.map(x => `<button type="button" class="btn btn-soft" data-key="${x}">${KEYNAME[x]}</button>`).join('')}</div>` : ''}<div class="sx-vars" id="sxVars"></div><p class="sx-tip">可以執行很多次試試看。${keys ? '鍵盤或上面的按鈕都可以用。' : ''}${L.click ? '可以用滑鼠或手指點角色。' : ''}</p></section></div>`;
    const cd = X.ans[k] ? copy(X.ans[k]) : q.code(); L.actors.forEach(a => { if (!Array.isArray(cd[a.id])) cd[a.id] = []; });
    C = { k, L, q, code: cd, actor: L.first || L.actors[0].id, w: null, vars: null, dirty: false };
    const $ = s => el.querySelector(s); reset(); tabs(); mountWs(); fit(); loop();
    $('#sxGo').addEventListener('click', run); $('#sxStop').addEventListener('click', () => { K.hush(); C.w.stop(); });
    el.querySelectorAll('[data-key]').forEach(b => {
      let t = 0; const key = b.dataset.key, off = () => { clearTimeout(t); clearInterval(t); if (C && C.w) C.w.held[key] = false; };
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); off(); press(key); t = setTimeout(() => { t = setInterval(() => { if (C && b.isConnected) press(key); else clearInterval(t); }, 100); }, 400); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => b.addEventListener(e, off)); b.addEventListener('contextmenu', ev => ev.preventDefault());
    });
    const cv = $('#sxCv'), move = ev => { if (!C || !C.w) return; const r = cv.getBoundingClientRect(), m = C.w.mouse; m.x = Math.max(-240, Math.min(240, (ev.clientX - r.left) / r.width * 480 - 240)); m.y = Math.max(-180, Math.min(180, 180 - (ev.clientY - r.top) / r.height * 360)); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', ev => { move(ev); if (C && C.w) { stash(); C.w.mouse.down = true; C.w.click(C.w.mouse.x, C.w.mouse.y); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cv.addEventListener(t, () => { if (C && C.w) C.w.mouse.down = false; }));
  }
  const world = vars => K.World(C.L, C.code, { vars, sound: K.sound });
  function reset() { C.w = world(C.vars); }
  // 和真的 Scratch 一樣：變數會留著上一次的值，沒有寫「設為」就不會自己歸零
  function run() { stash(); K.hush(); const m = C.w.mouse, v = C.w.vars; C.vars = v; C.w = world({ ...v }); Object.assign(C.w.mouse, { x: m.x, y: m.y }); C.w.flag(); }
  function press(key) { if (!C || !C.w) return; stash(); C.w.held[key] = true; C.w.key(key); }
  function tabs() {
    const box = host.querySelector('#sxTabs');
    box.innerHTML = C.L.actors.map(a => `<button type="button" class="${a.id === C.actor ? 'on' : ''}" aria-pressed="${a.id === C.actor}" data-actor="${a.id}"><img src="${K.artUrl(a.art)}" alt="">${esc(a.name)}</button>`).join('') + '<span class="sk-hint">不要的積木，拖回左邊就會刪掉</span>';
    box.querySelectorAll('[data-actor]').forEach(b => b.addEventListener('click', () => { stash(); const re = C.q.free; C.actor = b.dataset.actor; tabs(); if (re) mountWs(); else loadWs(); }));
  }
  const setNames = () => { const L = C.L, a = L.actors.find(x => x.id === C.actor); K.setNames({ others: L.actors.filter(x => x.id !== C.actor).map(x => [x.name, x.id]), msgs: L.msgs || [], vars: Object.keys(L.vars || {}), cos: K.ARTS[a.art].names, backs: L.backs || [] }); };
  function mountWs() {
    const B = window.Blockly, box = host.querySelector('#sxWs'), small = window.innerWidth < 760;
    if (ws) { try { ws.dispose(); } catch (e) { /* 忽略 */ } ws = null; }
    box.innerHTML = ''; setNames();
    ws = B.inject(box, { renderer: 'zelos', theme: theme(), sounds: false, trashcan: false, media: 'data:,', horizontalLayout: small, modalInputs: true, toolbox: { kind: 'flyoutToolbox', contents: C.L.tools(C.actor).map(x => ({ kind: 'block', ...x })) }, zoom: { startScale: small ? 0.62 : 0.72, minScale: 0.4, maxScale: 1.2, wheel: false, pinch: true, controls: false }, move: { scrollbars: true, drag: true, wheel: true } });
    loadWs(); const c0 = C; ws.addChangeListener(e => { if (!e.isUiEvent && C === c0 && !C.loading) { stash(); C.dirty = true; keepCode(true); } });
  }
  function loadWs() {
    const B = window.Blockly; setNames(); C.loading = true; B.Events.disable();
    try { B.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: copy(C.code[C.actor]) } }, ws); } finally { B.Events.enable(); C.loading = false; }
    ws.scroll(0, 0); ws.clearUndo();
  }
  function stash() { if (!ws || !C) return; const s = window.Blockly.serialization.workspaces.save(ws); C.code[C.actor] = (s.blocks && s.blocks.blocks) || []; }
  // 程式放進作答紀錄（不存積木的編號，省空間）
  function keepCode(soon) {
    if (!C || !X || X.fin) return; if (!C.dirty) return; if (!soon) stash();
    X.ans[C.k] = JSON.parse(JSON.stringify(C.code, (n, v) => (n === 'id' && typeof v === 'string' ? undefined : v))); dots(); saveLive();
  }
  function fit() {
    const box = host && host.querySelector('#sxWs'); if (!box || !box.offsetParent) return;
    if (window.innerWidth < 900) box.style.height = '';
    else { const tb = document.querySelector('.topbar'), bn = document.querySelector('body:not(.nav-top) .bottom-nav'), c = host.querySelector('.sx-play'), top = tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0, bot = bn && getComputedStyle(bn).display !== 'none' ? bn.offsetHeight : 0; box.style.height = Math.max(360, Math.min(640, window.innerHeight - top - bot - (box.getBoundingClientRect().top - c.getBoundingClientRect().top) - 80)) + 'px'; }
    if (ws) try { window.Blockly.svgResize(ws); } catch (e) { /* 忽略 */ }
  }
  function loop() {
    cancelAnimationFrame(raf); let last = performance.now(), acc = 0, vs = null; const c0 = C;
    const step = t => {
      const cv = host && host.querySelector('#sxCv'); if (C !== c0 || !cv) return; raf = requestAnimationFrame(step);
      acc = Math.min(200, acc + t - last); last = t;
      while (acc >= 1000 / K.FPS) { acc -= 1000 / K.FPS; if (C.w.busy()) C.w.step(); else if (C.w.frame) C.w.frame++; }
      if (!cv.offsetParent) return; K.draw(cv, C.w, C.L, C.actor);
      const v = Object.keys(C.w.vars).map(n => `<span>📦 ${esc(n)}<b>${esc(C.w.vars[n])}</b></span>`).join(''); if (v !== vs) { vs = v; host.querySelector('#sxVars').innerHTML = v; }
    };
    raf = requestAnimationFrame(step);
  }

  // ══════════════ 交卷、紀錄 ══════════════
  function saveLive(now) {
    clearTimeout(saveT); if (!X || X.fin) return;
    const x0 = X, go = () => { if (X !== x0 || X.fin) return; const q = X.qt.slice(); if (X.tt) q[X.i] += (Date.now() - X.tt) / 1000; data().live = JSON.stringify({ t0: X.t0, end: X.end, at: Date.now(), f: X.f, ans: X.ans, qt: q.map(Math.round), who: X.who, dev: EX() ? EX().dev() : '' }); api.save(); };
    if (now) go(); else saveT = setTimeout(go, 700);
  }
  function grade(f, ans) { return T.map((_, k) => { try { return E.score(k, f, ans[k]); } catch (e) { console.error(e); return { g: 0, a: -1 }; } }); }
  // 一次檢測 → 存進歷次紀錄（交卷和當機補交共用）。t0：開始時間，用來防止同一場交兩次
  function push(f, ans, qt, sec, how, who, d, t0) {
    const e = data(), r = grade(f, ans), q = r.map(x => Math.round(x.g * 10) / 10), score = Math.round(q.reduce((s, g) => s + g, 0)), cats = {};
    E.cats.forEach(c => { cats[c[0]] = 0; }); T.forEach((t, k) => { cats[t.cat] = Math.round((cats[t.cat] + q[k]) * 10) / 10; });
    let stars = 0; if (!e.starGiven) { stars = Math.floor(score / 10); e.starGiven = Math.max(1, stars); e.starScore = score; }
    const z = n => String(n).padStart(2, '0');
    const rec = { d: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`, score, sec, cats, ok: q.filter((g, k) => g >= T[k].pts).length, n: N, stars, how, q, qt: qt.map(Math.round), qk: r.map((x, k) => (x.a === -1 ? k : -1)).filter(k => k >= 0), qv: E.ver, f, a: r.map(x => x.a), who: String(who || '').slice(0, 20) };
    if (EX()) EX().submit('scr', rec);
    e.hist.push(rec); e.hist = e.hist.slice(-30); e.best = Math.max(+e.best || 0, score); e.liveDone = Math.max(+e.liveDone || 0, +t0 || 0); e.live = '';
    return rec;
  }
  function finish(how) {
    if (!X || X.fin) return;
    endTask(); keepTime(); clearInterval(X.timer); clearTimeout(saveT);
    const sec = Math.min(E.minutes * 60, Math.round((Date.now() - X.t0) / 1000));
    R = push(X.f, X.ans, X.qt, sec, how, X.who, new Date(), X.t0); X.fin = true;
    const scr = api.getState().scr, day = P().util.todayStr(); scr.days = scr.days || {}; const td = scr.days[day] = scr.days[day] || {}, first = !td.exam; td.exam = (+td.exam || 0) + 1;
    api.save();
    const xp = first ? Math.max(2, Math.round(R.score / 10)) : 0;
    if (xp || R.stars) api.award(xp, R.stars, 'computer', `Scratch 能力檢測 ${R.score} 分`, `電腦教室／Scratch 能力檢測／${R.score} 分`);
    if (R.score >= 60) try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('scr:exam', 'Scratch 能力檢測', { gr: 5 }); } catch (x) { /* 忽略 */ }   // v3.157.0：⏰ 也算學習，加益智遊戲時間
    X = null; mode = 'result'; if (H && H.shown() && host.isConnected) paint(); if (H) H.sync();
  }
  // 當機、沒交卷就關掉：下次打開補交一筆（別台正在考的不要搶）
  function recover(a) {
    api = a; const e = data(); if (typeof e.live !== 'string' || !e.live || (X && !X.fin)) return;
    let L = null; try { L = JSON.parse(e.live); } catch (err) { /* 忽略 */ }
    if (!L || !Array.isArray(L.ans) || !(+L.t0 > (+e.liveDone || 0))) { e.live = ''; api.save(); return; }
    if (L.dev !== (EX() ? EX().dev() : '') && Date.now() < +L.end) return;
    const at = Math.min(+L.at || +L.t0, +L.end || Infinity), rec = push(Math.max(0, Math.min(2, +L.f || 0)), T.map((_, k) => (L.ans[k] === undefined ? null : L.ans[k])), T.map((_, k) => +((L.qt || [])[k]) || 0), Math.min(E.minutes * 60, Math.max(0, Math.round((at - L.t0) / 1000))), 'leave', L.who || e.who, new Date(at), L.t0);
    api.save(); if (rec.stars) api.award(0, rec.stars, 'computer', `Scratch 能力檢測 ${rec.score} 分（中途離開，自動交卷）`, `電腦教室／Scratch 能力檢測／${rec.score} 分`);
  }

  // ══════════════ 成績單 ══════════════
  const HOW = { time: '（時間到自動交卷）', early: '（提早交卷）', leave: '（中途離開，自動交卷）' };
  const skSum = r => E.skills.map(s => { const ks = T.map((t, k) => k).filter(k => T[k].sk === s[0]), p = ks.reduce((n, k) => n + T[k].pts, 0), g = ks.reduce((n, k) => n + (r.q[k] || 0), 0); return { n: s[1], d: s[2], g, p, r: E.rate(g / p) }; });
  const catSum = r => E.cats.map(c => ({ id: c[0], n: c[1], ch: c[3], g: r.cats[c[0]] || 0, p: c[2], r: E.rate((r.cats[c[0]] || 0) / c[2]) }));
  const note = (r, k) => (r.a[k] === -1 ? '沒有作答' : r.q[k] >= T[k].pts ? '' : T[k].mis[r.a[k] - 1] || '');
  // 建議先練的關卡：最弱的主題排前面，最多 5 關
  function advise(r) { const c = catSum(r), seen = {}; return T.map((t, k) => ({ t, k, w: c.find(x => x.id === t.cat) })).filter(x => r.q[x.k] < x.t.pts).sort((a, b) => a.w.g / a.w.p - b.w.g / b.w.p || a.k - b.k).filter(x => !seen[x.t.go] && (seen[x.t.go] = 1)).slice(0, 5).map(x => K.LESSONS.find(l => l.id === x.t.go)); }
  function resultHtml() {
    const r = R, e = data(), lv = E.level(r.score), bar = x => `<div class="pc-bar"><span>${x.n}</span><i><em class="sx-${E.RATE[x.r][1]}" style="width:${Math.round(x.g / x.p * 100)}%"></em></i><b>${fmt(x.g)}／${x.p}</b><u class="sx-tag sx-${E.RATE[x.r][1]}">${E.RATE[x.r][0]}</u></div>`;
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-x="map">← 積木教室</button><h2>🎓 檢測成績單</h2><span class="pc-grow"></span><button class="btn btn-soft" id="sxPdf">📄 存成 PDF</button><button class="btn btn-orange" data-x="intro">🔁 再測一次</button></div>${EX() ? EX().html(r) : ''}
      <div class="pc-report"><div class="pc-rhead"><div><b>🧩 Scratch 能力檢測 成績單（${E.forms[r.f]}卷）</b><small>${esc(r.who || '（未填座號姓名）')}　｜　${esc(r.d)}　｜　用時 ${mmss(r.sec)}／${E.minutes}:00${HOW[r.how] || ''}</small></div><div class="pc-score"><span>${r.score}</span><small>／100 分</small></div></div>
        <div class="pc-rlevel">${lv[1]} ${lv[2]}　${r.stars ? `<b class="pc-gotstar">第一次檢測：獲得 ⭐×${r.stars}</b>` : `<span class="pc-nostar">（星星只有第一次會給；這次只記錄成績）</span>`}</div>
        <div class="sx-dia"><section><h4>💪 四種能力</h4><div class="pc-bars">${skSum(r).map(bar).join('')}</div></section><section><h4>📚 八個主題</h4><div class="pc-bars">${catSum(r).map(bar).join('')}</div></section></div>
        <p class="pc-note">精熟＝拿到八成以上，基礎＝五成以上，待加強＝不到五成。</p>
        ${advise(r).length ? `<div class="pc-advice"><b>📌 建議先回來練這幾關：</b><div class="sx-adv">${advise(r).map(l => `<button class="btn btn-soft" data-les="${l.id}">${l.icon} 第 ${l.ch} 章　${esc(l.t)}</button>`).join('')}</div></div>` : '<div class="pc-advice">🎉 每一題都拿到滿分！</div>'}
        <div class="sx-scroll"><table class="pc-rtab"><tr><th>題</th><th>考什麼</th><th>主題</th><th>能力</th><th>可能的原因</th><th>得分</th></tr>${T.map((t, k) => `<tr class="${r.q[k] >= t.pts ? 'ok' : r.q[k] > 0 ? 'part' : 'no'}"><td>${k + 1}</td><td>${esc(t.n)}</td><td>${E.cats.find(c => c[0] === t.cat)[1]}</td><td>${E.skills.find(s => s[0] === t.sk)[1]}</td><td>${esc(note(r, k))}</td><td>${fmt(r.q[k])}／${t.pts}</td></tr>`).join('')}</table></div></div>${histHtml()}</div>`;
  }
  const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans CJK TC","Noto Sans TC",sans-serif', RC = ['#e03131', '#e8a200', '#2f9e44'];
  function reportCanvas(r) {
    const PW = 1240, M = 80, cv = document.createElement('canvas'), g = cv.getContext('2d'), adv = advise(r);
    cv.width = PW; cv.height = Math.max(1754, 1330 + N * 34 + Math.ceil(adv.length / 2) * 34);
    g.fillStyle = '#fff'; g.fillRect(0, 0, PW, cv.height);
    const W = (t, x, y, s, c, b, a) => { g.font = `${b ? 'bold ' : ''}${s}px ${FONT}`; g.fillStyle = c || '#2b3445'; g.textAlign = a || 'left'; g.fillText(t, x, y); };
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, h / 2); else g.rect(x, y, w, h); g.fill(); };
    let y = M + 30; W(`🧩 Scratch 能力檢測 成績單（${E.forms[r.f]}卷）`, M, y, 42, '', true); W(String(r.score), PW - M - 130, y + 40, 110, '#c2570c', true, 'right'); W('／100 分', PW - M, y + 40, 30, '#7a6a85', false, 'right');
    y += 52; W(r.who || '（未填座號姓名）', M, y, 28, '', true); y += 40; W(`${r.d}　｜　用時 ${mmss(r.sec)}／${E.minutes}:00${HOW[r.how] || ''}`, M, y, 24, '#6a5a75');
    const lv = E.level(r.score); y += 50; W(`${lv[1]} ${lv[2]}`, M, y, 30, '', true); if (r.stars) W(`第一次檢測：獲得 ⭐×${r.stars}`, M + 400, y, 24, '#a86a00', true);
    y += 26; g.strokeStyle = '#eadfd0'; g.lineWidth = 3; g.beginPath(); g.moveTo(M, y); g.lineTo(PW - M, y); g.stroke();
    const bars = (t, list) => { y += 44; W(t, M, y, 27, '', true); list.forEach(x => { y += 38; W(x.n, M, y, 23); box(M + 290, y - 18, 470, 18, '#efeaf3'); if (x.g > 0) box(M + 290, y - 18, Math.max(18, 470 * x.g / x.p), 18, RC[x.r]); W(`${fmt(x.g)}／${x.p}`, M + 880, y, 23, '', true, 'right'); W(E.RATE[x.r][0], PW - M, y, 23, ['#c92a2a', '#8f6400', '#2b7a3d'][x.r], true, 'right'); }); };
    bars('四種能力', skSum(r)); bars('八個主題', catSum(r)); y += 32; W('精熟＝拿到八成以上，基礎＝五成以上，待加強＝不到五成', M, y, 19, '#7a6a85');
    y += 46; W('每一題的得分', M, y, 27, '', true); y += 34; g.fillStyle = '#fff4e0'; g.fillRect(M, y - 25, PW - M * 2, 34);
    [['題', 12], ['考什麼', 60], ['主題', 330], ['能力', 600], ['可能的原因', 730]].forEach(([t, x]) => W(t, M + x, y, 20, '#6a4a20', true)); W('得分', PW - M - 10, y, 20, '#6a4a20', true, 'right');
    T.forEach((t, k) => { y += 34; const full = r.q[k] >= t.pts; g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(M, y + 9); g.lineTo(PW - M, y + 9); g.stroke(); W(String(k + 1), M + 12, y, 20); W(t.n, M + 60, y, 20); W(E.cats.find(c => c[0] === t.cat)[1], M + 330, y, 20, '#5a4a65'); W(E.skills.find(s => s[0] === t.sk)[1], M + 600, y, 20, '#5a4a65'); W(note(r, k), M + 730, y, 18, '#8a4b00'); W(`${fmt(r.q[k])}／${t.pts}`, PW - M - 10, y, 20, full ? '#2b7a3d' : r.q[k] > 0 ? '#8f6400' : '#c92a2a', true, 'right'); });
    y += 56; W(adv.length ? '建議先練這幾關（電腦教室 → Scratch 積木教室）' : '🎉 每一題都拿到滿分！', M, y, 25, '', true);
    adv.forEach((l, i) => { if (i % 2 === 0) y += 34; W(`・第 ${l.ch} 章　${l.t}`, M + (i % 2) * 540, y, 22, '#4a3f5a'); });
    W('汪汪小精靈 學習小伙伴・電腦教室', PW - M, cv.height - 30, 18, '#9a90aa', false, 'right'); return cv;
  }
  function savePdf() {
    try {
      const b = P()._t.canvasToPdf(reportCanvas(R)), a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = `Scratch能力檢測成績單_${(R.who || '').replace(/[\\/:*?"<>|\s]+/g, '')}_${R.d.slice(0, 10)}_${R.score}分.pdf`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) { console.error(e); H.ask('存成 PDF 失敗了，請再試一次。', null, { only: true }); }
  }

  // ══════════════ 掛上畫面 ══════════════
  function paint() {
    style(); if (mode === 'exam' && !X) mode = 'intro'; if (mode === 'result' && !R) mode = 'intro';
    host.innerHTML = mode === 'exam' ? examHtml() : mode === 'result' ? resultHtml() : introHtml();
    host.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => { if (b.dataset.x === 'map') { mode = 'intro'; nav.map(); } else { mode = 'intro'; paint(); } }));
    host.querySelectorAll('[data-les]').forEach(b => b.addEventListener('click', () => nav.lesson(b.dataset.les)));
    if (mode === 'intro') bindIntro(); if (mode === 'exam') mountExam();
    const p = host.querySelector('#sxPdf'); if (p) p.addEventListener('click', savePdf);
    const c = host.querySelector('.card-box'), tb = document.querySelector('.topbar'); if (c) window.scrollBy(0, c.getBoundingClientRect().top - (tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0) - 6);
  }
  function render(el, h, n) {
    host = el; H = h; api = h.api; nav = n;
    if (!bound) {
      bound = true; let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (C && H.shown()) fit(); }, 150); });
      window.addEventListener('pagehide', () => { if (playing()) finish('leave'); });
      const key = (ev, dn) => {
        if (!C || !playing() || !H.shown() || !C.L.keys || document.querySelector('.pc-ask')) return;
        const k = KEYMAP[ev.key], e = ev.target; if (!k || !C.L.keys.includes(k) || (e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))) return;
        if (k === 'space' && e && e.tagName === 'BUTTON' && !e.closest('.sk-bar')) return;
        ev.preventDefault(); ev.stopPropagation(); if (dn) press(k); else if (C.w) C.w.held[k] = false;
      };
      window.addEventListener('keydown', ev => key(ev, true), true); window.addEventListener('keyup', ev => key(ev, false), true);
    }
    paint();
  }
  const playing = () => !!X && !X.fin && mode === 'exam';
  K.examUI = { card, mapCard, render, recover, playing, intro: () => { mode = 'intro'; }, stop: how => { if (playing()) finish(how); },
    _t: { begin: (w, f) => begin(w, f), X: () => X, C: () => C, ws: () => ws, R: () => R, goto, finish, setAns, stash, keepCode, answered, mix, saveLive, reportCanvas, result: r => { R = r; mode = 'result'; paint(); }, advise } };

  function style() {
    if (document.getElementById('sxStyle')) return;
    const st = document.createElement('style'); st.id = 'sxStyle';
    st.textContent = `
.sx-form{background:#fff1cc;color:#6a4a00;border-radius:10px;padding:3px 10px;font-weight:bold}
.sx-play .pc-qdots button.sx-a{background:#4c6ef5;border-color:#4c6ef5;color:#fff}.sx-play .pc-qdots{max-width:700px}.sx-play .pc-qdots button{width:29px;height:29px}
.sx-items{margin:4px 0 0;padding-left:1.3em;line-height:1.7;display:flex;flex-wrap:wrap;gap:0 28px}
.sx-nav{position:sticky;bottom:0;z-index:5;background:#fff;padding:8px 0 4px;box-shadow:0 12px 0 #fff;display:flex;gap:10px;justify-content:space-between;margin-top:12px}.sx-nav .btn{min-height:48px;min-width:130px}.sx-nav .btn:disabled{opacity:.4}
.sx-code .sx-nav{position:static;box-shadow:none}
.sx-tip{margin:8px 0 0;color:#6a5a7a;font-size:.95rem}
.sx-bl{display:block;position:static;height:auto;overflow:visible;line-height:0;min-width:0}.sx-bl .blocklySvg{position:static;background:none;border:0;display:block;overflow:visible}.sx-bl *{cursor:inherit!important}
.sx-m{display:flex;align-items:center;gap:12px;min-height:58px;width:100%;background:#fff;border:3px solid #e4dcef;border-radius:14px;padding:8px 14px;font:inherit;font-size:1.1rem;color:#2b3445;text-align:left;cursor:pointer}
.sx-m:hover{border-color:#b9a7e0}.sx-m i{flex:0 0 32px;height:32px;border-radius:50%;border:2px dashed #cbbfe0;display:grid;place-items:center;font-style:normal;font-weight:bold;color:#6a5a7a}
.sx-m .sx-bl{flex:0 1 auto}.sx-m.sel{border-color:#e07a00;background:#fff6e5;box-shadow:0 0 0 3px #ffd9a0}
.sx-match{display:grid;grid-template-columns:1fr 1fr;gap:12px 40px}.sx-col{display:flex;flex-direction:column;gap:10px}.sx-col .sx-m[data-l]{justify-content:space-between}
.sx-m.on{border-color:var(--mc)}.sx-m.on i{background:var(--mc);border:2px solid var(--mc);color:#fff}
.sx-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}
.sx-codeb,.sx-tapb,.sx-order>section{background:#faf8ff;border:2px solid #e4dcef;border-radius:16px;padding:14px;min-width:0;overflow-x:auto}
.sx-codes{display:flex;flex-wrap:wrap;gap:18px 30px}.sx-codes h4,.sx-order h4,.sx-dia h4{margin:0 0 10px;display:flex;align-items:center;gap:8px;font-size:1.05rem}.sx-codes h4 img{width:40px;height:32px;object-fit:contain}
.sx-opts{display:grid;gap:10px}.sx-opts.g2{grid-template-columns:1fr 1fr}.sx-o.sel i{background:#e07a00;border:2px solid #e07a00;color:#fff}.sx-pic{flex-direction:column;align-items:center;position:relative}.sx-pic i{width:32px;position:absolute;left:10px;top:10px}.sx-svg{width:150px;max-width:80%;display:flex;justify-content:center}.sx-svg svg{width:100%}
.sx-stage{position:relative}.sx-stage canvas{cursor:crosshair}.sx-stage canvas[tabindex]{touch-action:none}@media(max-width:599px){.sx-stage canvas[tabindex]{touch-action:pan-y}}.sx-aim{position:absolute;left:2px;top:2px;width:calc(100% - 4px);height:calc(100% - 4px);pointer-events:none;overflow:visible}.sx-aim [hidden]{display:none}.sx-aim .hov{fill:rgba(224,40,90,.15);stroke:#e0285a;stroke-width:1.5;stroke-dasharray:4 3}.sx-aim .on{fill:none;stroke:#e0285a;stroke-width:2.6}.sx-aim .on circle{fill:rgba(255,255,255,.55)}.sx-aim .on .dot{fill:#e0285a;stroke:none}.sx-aim .ln{stroke-width:1.8;stroke-dasharray:6 5;opacity:.75}
/* 整個舞台都要看得到，不要被下面的按鈕蓋住，也不用捲動 */
.sx-spot .sx-stage{width:clamp(300px,calc((100vh - 445px)*4/3),100%)}@media(min-width:600px){#tab-computer .sx-two.sx-spot{grid-template-columns:minmax(170px,1fr) minmax(0,1.5fr)}}
.sx-pool{display:flex;flex-direction:column;gap:8px}.sx-seq{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;counter-reset:n}.sx-seq li{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #cfe3ff;border-radius:12px;padding:6px 10px;counter-increment:n}.sx-seq li:before{content:counter(n);font-weight:bold;color:#2a6fb0}.sx-seq .sx-bl{flex:1}.sx-mv{display:flex;gap:4px}.sx-mv button{width:44px;height:44px;border-radius:10px;border:2px solid #d8cfe6;background:#fff;font-size:1rem;cursor:pointer}.sx-mv button:disabled{opacity:.3}.sx-empty{color:#7a6a85;border:2px dashed #cbbfe0;border-radius:12px;padding:20px;text-align:center;margin:0}
.sx-tapb [data-bt]{cursor:pointer!important}.sx-tapb [data-bt] *{cursor:pointer!important}
.sx-vars{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.sx-vars span{background:#fff3e3;border:2px solid #db6e00;border-radius:10px;padding:2px 12px;font-weight:bold;color:#7a3c00}.sx-vars b{margin-left:8px;font-size:1.3rem;color:#2b3445}
.sx-dia{display:grid;grid-template-columns:1fr 1fr;gap:10px 30px}.sx-dia .pc-bar{grid-template-columns:minmax(0,170px) 1fr 62px 62px}.pc-bar em.sx-low{background:#e03131}.pc-bar em.sx-mid{background:#e8a200}.pc-bar em.sx-top{background:#2f9e44}
.sx-tag{text-decoration:none;text-align:center;border-radius:8px;font-size:.85rem;font-weight:bold;padding:2px 0}.sx-tag.sx-low{background:#ffe3e3;color:#a61e1e}.sx-tag.sx-mid{background:#fff3cc;color:#6b4a00}.sx-tag.sx-top{background:#dcf5e1;color:#1f6b32}
.sx-adv{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.sx-scroll{overflow-x:auto}
@media (max-width:899px){.sx-two,.sx-dia{grid-template-columns:minmax(0,1fr)}.sx-match{gap:10px}.sx-m{padding:6px 8px;gap:8px;font-size:1rem}}`;
    document.head.appendChild(st);
  }
})();
