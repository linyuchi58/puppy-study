// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》學生端 —— 📝 線上測驗（v3.63.0）
// 打開就列出老師正在開放的測驗，點一下開始（每 8～12 秒自動更新）；也可以輸入 4 位數號碼或掃 QR（index.html#quiz=1234）。
// v3.153.0：同一格也收 7～9 位的測驗碼（生字、筆順隨堂測驗，見 test_code.js），打開對應的測驗。
// v3.64.0 老師 2026-12-17：「不輸入註冊碼也可以…測驗頁面會主動列出目前可以測驗的清單來配合老師說點選按鈕後開始測驗」
//   有登入（同步碼或 Google）→ 用帳號交卷，星星進帳號。
//   沒登入 → 用這台裝置的隨機鑰匙（localStorage puppy_study_quiz_guest 的 gk）＋年班座號交卷，星星領到這台裝置的進度。
//   沒登入時交的卷，後來這台有人登入了：先問「是不是你的」再領，共用電腦才不會領錯。
// 星星：老師按「一鍵發星星」後，這裡自動去領（qClaim）→ 加進存檔 → 回報雲端（ack）。
//   領過的記在 state.qz.got[作答鍵]＝星星數，同一筆不會加兩次。
// 作答到一半重新整理：答案暫存在 localStorage，輸入同一個號碼會接著做。
(function () {
  'use strict';
  const CFG = window.PUPPY_CLOUD || {};
  const SAVE = 'puppy_study_quiz_v1', GKEY = 'puppy_study_quiz_guest', GUEST_DAYS = 30;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let list = null, listErr = '', lt = 0;
  let H = null, ov = null, Z = null, view = '', msg = '', busy = false, at = 0, timer = 0, lastClaim = 0, claiming = false, back = false, ack = {}, pending = '';
  let post = async body => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), 30000);
    try {
      const r = await fetch(CFG.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  };
  const login = () => H && H.login();
  // 沒登入的人：這台裝置的鑰匙、交過但還沒領星星的 [{ id: 測驗, w: 年班座號, t: 時間, no: 說過「不是我的」的帳號 }]
  function guest() {
    let g = null; try { g = JSON.parse(localStorage.getItem(GKEY) || 'null'); } catch (e) { /* 忽略 */ }
    if (!g || !/^[0-9a-f]{32}$/.test(g.gk)) g = { gk: Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''), pend: [] };
    g.pend = (Array.isArray(g.pend) ? g.pend : []).filter(x => x && x.t > Date.now() - GUEST_DAYS * 864e5).slice(-30);
    return g;
  }
  const putGuest = g => { try { localStorage.setItem(GKEY, JSON.stringify(g)); } catch (e) { /* 忽略 */ } };
  const whoStr = () => { const w = H.who(); return `${w.g || 0}-${w.c || 0}-${w.s || 0}`; };
  // 現在用什麼身分：開始作答後就固定（Z.me），中途登入也不會換人
  const me = () => { const m = login(); if (m) return { id: m.sub, p: { sub: m.sub, key: m.key } }; const g = guest(); putGuest(g); return { id: 'g' + g.gk + whoStr(), guest: true, w: whoStr(), p: { gk: g.gk, who: whoStr() } }; };
  const call = (a, o, m) => post(Object.assign({ a }, (m || me()).p, o));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const q$ = s => ov && ov.querySelector(s);
  function data() { const st = H.getState(); if (!st.qz || typeof st.qz !== 'object' || Array.isArray(st.qz)) st.qz = {}; if (!st.qz.got || typeof st.qz.got !== 'object' || Array.isArray(st.qz.got)) st.qz.got = {}; return st.qz; }

  // 每個人的順序不一樣（照帳號和測驗編號算，重新整理也不會變）。「以上皆是」這類選項不能打亂
  function order(n, seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const fixed = o => o.some(x => /以上|皆是|皆非|都對|都不|兩者|all of|none of|both/i.test(x) || /^[○✕×]/.test(x) || /^[（(]?[A-D甲乙丙丁][)）]?\s*[和與、&]/.test(x));
  function layout() { const s = Z.me.id + Z.id; Z.ord = Z.mix ? order(Z.qs.length, s) : Z.qs.map((_, i) => i); Z.opt = Z.qs.map((x, i) => (Z.mix && !fixed(x.o) ? order(x.o.length, s + i) : x.o.map((_, k) => k))); }
  const saveAns = () => { try { localStorage.setItem(SAVE, JSON.stringify({ k: Z.me.id + '|' + Z.id, ans: Z.ans })); } catch (e) { /* 忽略 */ } };
  const loadAns = () => { try { const x = JSON.parse(localStorage.getItem(SAVE) || 'null'); return x && x.k === Z.me.id + '|' + Z.id && x.ans.length === Z.qs.length ? x.ans : null; } catch (e) { return null; } };

  function cardHtml() {
    if (!CFG.scriptUrl || !H || (window.PuppyExams && window.PuppyExams.shared())) return '';   // 分享版不放：線上測驗會送到這位老師的試算表
    return `<div class="card-box qz-card"><span class="qz-i">📝</span><div><b>線上測驗</b><br>老師說開始時，點進來作答，答對有星星</div><button type="button" class="btn btn-orange" data-quiz-open>看測驗</button></div>`;
  }

  // ════ 畫面 ════
  function open(code) {
    if (!H) return;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'qz-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '線上測驗');
      document.body.appendChild(ov);
    }
    pending = /^\d{4}$/.test(code || '') ? code : pending;
    if (!Z || view === 'end') { Z = null; view = 'code'; }
    msg = ''; render();
    if (view === 'code') loadList();
  }
  async function close() {
    if (view === 'do' && !await PuppyAsk('還沒交卷，要先離開嗎？答案會留著，輸入同一個號碼可以接著做。')) return;
    if (ov) ov.remove(); ov = null; if (view !== 'wait') { Z = null; view = ''; }
    clearTimeout(timer); clearTimeout(lt); H.refresh();
  }
  function render() {
    if (!ov) return;
    ov.innerHTML = `<div class="qz-box"><div class="qz-top"><b>${Z ? esc(Z.title) : '📝 線上測驗'}</b><button type="button" class="btn btn-soft" id="qzX">離開</button></div>${view === 'do' ? doHtml() : view === 'wait' ? waitHtml() : view === 'end' ? endHtml() : codeHtml()}<p class="qz-msg" id="qzMsg" role="alert">${esc(msg)}</p></div>`;
    q$('#qzX').onclick = close;
    if (view === 'do') bindDo(); else if (view === 'code') bindCode(); else if (view === 'wait') bindWait(); else if (view === 'end') q$('#qzOk').onclick = close;
  }
  const sel = (id, n, v, t) => `<select id="${id}" aria-label="${t}"><option value="">${t}</option>${Array.from({ length: n }, (_, i) => `<option ${+v === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>${t}`;
  const listHtml = () => (list && list.length ? list.map(x => `<button type="button" class="qz-it ${x.mine ? 'mine' : ''}" data-id="${esc(x.id)}" ${busy ? 'disabled' : ''}><span><b>${esc(x.title)}</b><br><small>${esc(x.teacher)}｜${x.n} 題｜每題 ${x.star}⭐</small></span><i>開始 ▶</i></button>`).join('')
    : `<p class="qz-none">${listErr || (list ? '現在沒有開放的測驗。<br>老師按開始後，這裡會自動出現，不用重新整理。' : '⏳ 看看有沒有測驗…')}</p>`);
  function codeHtml() {
    const w = H.who(), on = login();
    return `<div class="qz-mid"><h2>① 你是誰？</h2><div class="qz-who">${sel('qzG', 9, w.g, '年')} ${sel('qzC', 30, w.c, '班')} ${sel('qzS', 45, w.s, '號')}</div>
      <h2>② 點老師說的測驗</h2><div class="qz-list" id="qzList">${listHtml()}</div>
      <details class="qz-code" open><summary>老師給了數字？在這裡輸入測驗碼</summary><div><input id="qzCode" inputmode="numeric" maxlength="11" autocomplete="off" aria-label="測驗碼" value="${esc(pending)}"><button type="button" class="btn btn-orange" id="qzGo" ${busy ? 'disabled' : ''}>開始作答</button></div></details>
      <p class="qz-who-note">${on ? '✅ 已經登入，星星會存到你的帳號。' : '沒有登入也可以作答，星星會存在<b>這台裝置</b>。想換裝置也看得到，<button type="button" class="qz-link" id="qzLogin">先登入</button>（同步碼或 Google）。'}</p></div>`;
  }
  const bindList = () => ov.querySelectorAll('[data-id]').forEach(b => b.onclick = () => start(b.dataset.id));
  function bindCode() {
    const inp = q$('#qzCode'), keepWho = () => { const w = pickWho(); if (w.g || w.c || w.s) H.setWho(w); };
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, ''); pending = inp.value; };
    inp.onkeydown = e => { if (e.key === 'Enter') start(); };
    ['#qzG', '#qzC', '#qzS'].forEach(i => { q$(i).onchange = keepWho; });
    q$('#qzGo').onclick = () => start();
    if (q$('#qzLogin')) q$('#qzLogin').onclick = () => { const p = pending; clearTimeout(lt); ov.remove(); ov = null; H.goLogin(); pending = p; back = true; };
    bindList();
  }
  const pickWho = () => ({ g: +q$('#qzG').value, c: +q$('#qzC').value, s: +q$('#qzS').value });
  // 清單：打開這一頁時每 8～12 秒更新一次。只換清單那一塊，正在打字、選座號不會被打斷
  async function loadList() {
    clearTimeout(lt);
    if (!ov || view !== 'code') return;
    if (!document.hidden && !busy) {
      try { const r = await post({ a: 'qList', tcode: H.tcode() || undefined }); if (r.ok) { list = r.list; listErr = ''; } else listErr = r.err === 'bad_action' ? '老師的雲端還沒更新，請用下面的號碼。' : '⚠️ 雲端暫時不能用，等一下會再試。'; }
      catch (e) { listErr = '📶 連不上網路，等一下會再試。'; if (!list) list = null; }
      const el = q$('#qzList'); if (el && view === 'code' && !busy) { const h = listHtml(); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; bindList(); } }
    }
    clearTimeout(lt); if (ov && view === 'code') lt = setTimeout(loadList, 8000 + Math.random() * 4000);
  }
  async function start(id) {
    if (busy) return;
    const w = pickWho(), TC = window.PuppyTestCode;
    if (w.g || w.c || w.s) H.setWho(w);
    if (!id && TC && TC.decode(pending)) { const p = pending; pending = ''; clearTimeout(lt); ov.remove(); ov = null; view = ''; TC.go(p); return; }   // v3.153.0
    if (!id && !/^\d{4}$/.test(pending)) { msg = pending ? '數字不對，請再看一次老師的測驗碼。' : '請輸入老師給的數字。'; render(); return; }
    if (!w.g || !w.c || !w.s) { msg = '請選好年、班、座號，老師才知道是你。'; render(); return; }
    const who = me();
    busy = true; msg = '⏳ 拿題目中…'; render();
    let r = null;
    for (let i = 0; i < 3 && !r; i++) { try { r = await call('qGet', id ? { id } : { code: pending }, who); if (r.err === 'server') r = null; } catch (e) { r = null; } if (!r && i < 2) await wait(800 + Math.random() * 2500); }
    busy = false; msg = '';
    if (!ov) return;
    if (!r) msg = '📶 連不上，請確認網路後再按一次。';
    else if (!r.ok) msg = { no_quiz: '找不到這份測驗，可能已經結束了，或是號碼打錯了。', auth: '登入過期了，請重新登入，或先登出再作答。', bad_action: '老師的雲端還沒更新，現在不能用線上測驗。' }[r.err] || '⚠️ 雲端暫時不能用，請再按一次。';
    else {
      pending = '';
      Z = { me: who, id: r.id, title: r.title, star: r.star, mix: r.mix, teacher: r.teacher, qs: r.qs };
      layout();
      if (r.done) { Z.right = r.done.right; view = 'wait'; watch(); }
      else { Z.ans = loadAns() || Z.qs.map(() => -1); at = Math.max(0, Z.ord.findIndex(i => Z.ans[i] < 0)); view = 'do'; }
    }
    render();
    if (view === 'code') loadList();
  }
  function doHtml() {
    const i = Z.ord[at], x = Z.qs[i], left = Z.ans.filter(a => a < 0).length;
    return `<div class="qz-dots">${Z.ord.map((k, n) => `<button type="button" data-n="${n}" class="${n === at ? 'on' : ''} ${Z.ans[k] >= 0 ? 'ok' : ''}" aria-label="第 ${n + 1} 題${Z.ans[k] >= 0 ? '，已作答' : ''}">${n + 1}</button>`).join('')}</div>
      <div class="qz-q">${esc(x.q)}</div>
      <div class="qz-os">${Z.opt[i].map((k, n) => `<button type="button" data-k="${k}" class="${Z.ans[i] === k ? 'on' : ''}" aria-pressed="${Z.ans[i] === k}"><b>${'ABCD'[n]}</b><span>${esc(x.o[k])}</span></button>`).join('')}</div>
      <div class="qz-nav"><button type="button" class="btn btn-soft" id="qzPrev" ${at ? '' : 'disabled'}>← 上一題</button>${at < Z.qs.length - 1 ? '<button type="button" class="btn btn-soft" id="qzNext">下一題 →</button>' : ''}<button type="button" class="btn ${left ? 'btn-soft' : 'btn-green'}" id="qzSend" ${busy ? 'disabled' : ''}>${busy ? '⏳ 交卷中…' : left ? `交卷（還有 ${left} 題）` : '✅ 交卷'}</button></div>`;
  }
  function bindDo() {
    const to = n => { if (busy) return; at = n; msg = ''; render(); };
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => to(+b.dataset.n));
    ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (busy) return; Z.ans[Z.ord[at]] = +b.dataset.k; saveAns(); msg = ''; render(); });
    q$('#qzPrev').onclick = () => to(at - 1);
    if (q$('#qzNext')) q$('#qzNext').onclick = () => to(at + 1);
    q$('#qzSend').onclick = send;
  }
  async function send() {
    const left = Z.ans.filter(a => a < 0).length;
    if (busy || !await PuppyAsk(left ? `還有 ${left} 題沒有作答，確定要交卷嗎？交了就不能改。` : '確定要交卷嗎？交了就不能改。') || busy || view !== 'do') return;
    busy = true; msg = ''; render();
    const w = H.who(); let r = null;
    // 沒登入：先記下「這台交過這份」，就算交完馬上關掉，下次也領得到
    if (Z.me.guest) { const g = guest(); if (!g.pend.some(x => x.id === Z.id && x.w === Z.me.w)) g.pend.push({ id: Z.id, w: Z.me.w, t: Date.now() }); putGuest(g); }
    // 全班同時交卷時雲端可能忙不過來：自動多試幾次，每次等久一點
    for (let i = 0; i < 5 && !r; i++) { try { r = await call('qSubmit', { id: Z.id, ans: Z.ans, who: Z.me.w || `${w.g}-${w.c}-${w.s}` }, Z.me); if (r.err === 'server') r = null; } catch (e) { r = null; } if (!r && i < 4) { msg = '雲端有點忙，自動再送一次…'; render(); await wait(1000 * (i + 1) + Math.random() * 2500); } }
    busy = false;
    if (!r) msg = '📶 還沒交出去！答案都留著，請確認網路後再按一次「交卷」。';
    else if (!r.ok) msg = { closed: '老師已經結束這次測驗，沒辦法交了。請告訴老師。', no_quiz: '這份測驗已經被老師刪掉了。', full: '這份測驗收滿了，請告訴老師。', auth: '登入過期了，請重新登入，再點同一份測驗接著做。' }[r.err] || '⚠️ 雲端暫時不能用，請再按一次「交卷」。';
    else { Z.right = r.right; Z.marks = r.marks; try { localStorage.removeItem(SAVE); } catch (e) { /* 忽略 */ } msg = ''; view = 'wait'; watch(); }
    render();
  }
  const waitHtml = () => `<div class="qz-mid"><div class="qz-big">${Z.right === Z.qs.length ? '🏆' : '🎉'}</div><h2>交卷了！答對 ${Z.right}／${Z.qs.length} 題</h2>
      ${Z.marks ? `<div class="qz-marks">${Z.ord.map((k, n) => `<span class="${Z.marks[k] ? 'ok' : ''}">${n + 1}${Z.marks[k] ? ' ✓' : ' ✕'}</span>`).join('')}</div>` : ''}
      <p>預計可以拿到 <b>${Z.right * Z.star}</b> 顆星星。等${esc(Z.teacher)}發星星，這裡會自動收到。<br>先離開也沒關係，下次${Z.me.guest ? '用<b>同一台裝置</b>' : ''}打開一樣收得到。</p><button type="button" class="btn btn-orange" id="qzCheck" ${claiming ? 'disabled' : ''}>看看星星到了沒</button></div>`;
  function bindWait() { q$('#qzCheck').onclick = async () => { const n = await claim(true); if (ov && view === 'wait' && !n) { msg = '還沒到喔，再等一下。'; render(); } }; }
  // 等待時自動問：每 25～40 秒一次，最多 15 分鐘（全班錯開，不會塞車）
  function watch() {
    clearTimeout(timer); const end = Date.now() + 15 * 60e3;
    const go = () => { timer = setTimeout(async () => { if (!ov || view !== 'wait') return; if (!document.hidden) await claim(true); if (ov && view === 'wait' && Date.now() < end) go(); }, 25000 + Math.random() * 15000); };
    go();
  }
  // ── 領星星 ──
  // 有登入：領帳號的；這台有沒登入時交的卷：也去看看（有人登入時先問是不是他的）
  async function claim(force) {
    if (!H || !CFG.scriptUrl || claiming || claim.off || (ov ? view !== 'wait' : H.busy()) || (!force && Date.now() - lastClaim < 120000)) return 0;
    const on = login(), pend = guest().pend.filter(x => !on || x.no !== on.sub);
    if (!on && !pend.length) return 0;
    claiming = true; lastClaim = Date.now();
    const got = [];
    try {
      if (on) got.push(...await take({ sub: on.sub, key: on.key }, on.sub, null));
      if (pend.length && !claim.off) got.push(...await take({ gk: guest().gk, whos: [...new Set(pend.map(x => x.w))] }, 'guest', on));
    } catch (e) { /* 沒網路：下次再領 */ }
    claiming = false;
    if (got.length) { const last = got[got.length - 1]; Z = { list: last, sum: got.reduce((s, x) => s + x.give, 0), count: got.length, title: last.title }; view = 'end'; if (!ov) open2(); else render(); H.refresh(); }
    return got.length;
  }
  async function take(p, k, ask) {
    const same = () => { const m = login(); return k === 'guest' ? (m ? m.sub : '') === (ask ? ask.sub : '') : !!m && m.sub === k; };   // 等雲端回應時換人登入就先不加
    const r = await post(Object.assign({ a: 'qClaim', ack: ack[k] || [] }, p));
    if (r.err === 'bad_action') { claim.off = true; return []; }      // 雲端還是舊版：這次開網頁就不再問
    if (!r.ok || !same()) return [];
    ack[k] = [];
    if (!r.list.length) return [];
    if (ask && !await PuppyAsk(`這台裝置上有「${[...new Set(r.list.map(x => whoName(x.who)))].join('、')}」沒登入時做的測驗，老師發了 ${r.list.reduce((s, x) => s + x.give, 0)} 顆星星。\n\n是你做的嗎？按「確定」就存到你的帳號。`)) { const g = guest(); g.pend.forEach(x => { if (r.list.some(y => y.who === x.w)) x.no = ask.sub; }); putGuest(g); return []; }
    if (!same()) return [];      // 問的時候換人登入了
    const D = data(), got = [];
    r.list.forEach(x => {
      ack[k].push(x.key);
      if (D.got[x.key] !== undefined) return;                         // 已經加過了，只要回報
      D.got[x.key] = x.give; got.push(x); H.award(x.give, x.title);
    });
    const ks = Object.keys(D.got); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(i => { delete D.got[i]; });
    H.save();
    try {
      const b = await post(Object.assign({ a: 'qClaim', ack: ack[k] }, p));
      if (b.ok) { if (k === 'guest') { const g = guest(); g.pend = g.pend.filter(x => !r.list.some(y => y.key.startsWith(x.id + '|') && y.who === x.w)); putGuest(g); } ack[k] = []; }
    } catch (e) { /* 下次再回報 */ }
    return got;
  }
  const whoName = w => String(w || '').replace(/^(\d+)-(\d+)-(\d+)$/, '$1年$2班$3號');
  function open2() { ov = document.createElement('div'); ov.className = 'qz-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '線上測驗結果'); document.body.appendChild(ov); render(); }
  function endHtml() {
    const x = Z.list;
    return `<div class="qz-mid"><div class="qz-big">⭐</div><h2>老師發星星了！+${Z.sum}⭐</h2><p>答對 ${x.right}／${x.n} 題${x.bonus ? `，老師加送 ${x.bonus} 顆` : ''}${Z.count > 1 ? `（這次一起收到 ${Z.count} 份測驗的星星）` : ''}</p><button type="button" class="btn btn-orange qz-go" id="qzOk">太棒了！</button></div>
      ${x.qs.length ? `<h3>看看正確答案</h3><div class="qz-rev">${x.qs.map((q, i) => { const ok = x.ans[i] === q.a; return `<div class="${ok ? 'ok' : ''}"><b>${ok ? '✓' : '✕'} ${esc(q.q)}</b><br>正確答案：${esc(q.o[q.a])}${ok ? '' : `<br><span class="qz-my">你選的：${x.ans[i] >= 0 ? esc(q.o[x.ans[i]]) : '沒有作答'}</span>`}${q.ex ? `<br><small>${esc(q.ex)}</small>` : ''}</div>`; }).join('')}</div>` : ''}`;
  }
  function addStyle() {
    if (document.getElementById('quizStyle')) return;
    const s = document.createElement('style'); s.id = 'quizStyle';
    s.textContent = `
.qz-card{display:flex;align-items:center;gap:12px;background:#e8f3ff;border-color:#8bbce8!important;line-height:1.5}.qz-card>div{flex:1;min-width:0}.qz-i{font-size:2rem}.qz-card .btn{flex:none;min-height:48px}
.qz-ov{position:fixed;inset:0;z-index:8900;background:#eaf4ff;overflow:auto;overscroll-behavior:contain;color:#2c3e50}
.qz-box{max-width:760px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top)) 16px 32px}
.qz-top{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:1.15rem;margin-bottom:12px}
.qz-mid{text-align:center;display:grid;gap:12px;justify-items:center;padding:10px 0}.qz-mid h2,.qz-mid p{margin:0}.qz-big{font-size:4rem;line-height:1.1}

.qz-mid h2{font-size:1.25rem}.qz-list{display:grid;gap:10px;width:100%}.qz-it{display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;width:100%;min-height:72px;padding:12px 16px;border:3px solid #8bbce8;border-radius:18px;background:#fff;color:#2c3e50;font:inherit;font-size:1.15rem;cursor:pointer}.qz-it span{min-width:0;overflow-wrap:anywhere}.qz-it i{flex:none;font-style:normal;font-weight:900;background:#f08a3c;color:#fff;border-radius:14px;padding:10px 14px}.qz-it.mine{border-color:#f0a800;background:#fffbe8}.qz-it:disabled{opacity:.6}
.qz-none{background:#fff;border-radius:16px;padding:18px;width:100%;line-height:1.8}.qz-code{width:100%}.qz-code summary{cursor:pointer;font-weight:800;padding:10px;min-height:44px}.qz-code>div{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}.qz-who-note{font-size:.95rem;line-height:1.7}.qz-link{font:inherit;font-weight:800;color:#1f5f99;background:none;border:0;text-decoration:underline;cursor:pointer;padding:8px 2px}
#qzCode{font-size:2.2rem;font-weight:900;letter-spacing:.25em;text-align:center;width:200px;padding:6px 0 6px .25em;border:3px solid #5b9bd5;border-radius:18px;background:#fff;color:#1f5f99}
.qz-who{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;font-weight:800;font-size:1.1rem}.qz-who select{font:inherit;min-height:48px;padding:4px 8px;border:2px solid #9cc3e6;border-radius:12px;background:#fff}
.qz-go{min-height:56px;font-size:1.2rem;min-width:200px}
.qz-dots{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px}.qz-dots button{width:44px;height:44px;border-radius:50%;border:2px solid #9cc3e6;background:#fff;color:#2c3e50;font:inherit;font-weight:800;cursor:pointer}.qz-dots .ok{background:#bfe3c8;border-color:#57a86c}.qz-dots .on{outline:4px solid #1f5f99;outline-offset:1px}
.qz-q{background:#fff;border-radius:18px;padding:18px;font-size:clamp(1.25rem,4.2vw,1.6rem);font-weight:800;line-height:1.5;margin-bottom:12px;overflow-wrap:anywhere}
.qz-os{display:grid;gap:10px}.qz-os button{display:flex;align-items:center;gap:12px;text-align:left;min-height:60px;padding:10px 14px;border:3px solid #c5dcf0;border-radius:16px;background:#fff;color:#2c3e50;font:inherit;font-size:1.2rem;font-weight:700;cursor:pointer}.qz-os b{flex:none;width:38px;height:38px;border-radius:50%;background:#dcebf8;display:grid;place-items:center}.qz-os span{min-width:0;overflow-wrap:anywhere}.qz-os .on{border-color:#1f5f99;background:#d5e9fb}.qz-os .on b{background:#1f5f99;color:#fff}
.qz-nav{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;margin-top:16px}.qz-nav .btn{flex:1 1 140px;min-height:54px}
.qz-msg{text-align:center;font-weight:800;color:#b03a2e;min-height:1.6em}
.qz-marks{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.qz-marks span{padding:4px 12px;border-radius:12px;background:#f9d9d5;font-weight:800}.qz-marks .ok{background:#bfe3c8}
.qz-rev{display:grid;gap:8px}.qz-rev>div{background:#fdeceA;border-radius:14px;padding:10px 14px;line-height:1.6;overflow-wrap:anywhere}.qz-rev .ok{background:#e2f4e6}.qz-my{color:#b03a2e}
.qz-ov :focus-visible{outline:4px solid #f0a800;outline-offset:2px}`;
    document.head.appendChild(s);
  }
  function fromHash() { const m = location.hash.match(/^#quiz=(\d{4})$/); if (!m) return false; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ } open(m[1]); return true; }
  window.PuppyQuiz = {
    mount(hooks) {
      H = hooks; addStyle();
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-quiz-open]')) open(); });
      window.addEventListener('hashchange', fromHash);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => claim(false), 1500 + Math.random() * 4000); });
      if (!H.test) { setTimeout(fromHash, 400); setTimeout(() => claim(false), 4000 + Math.random() * 5000); setInterval(() => { if (!document.hidden) claim(false); }, 180000 + Math.random() * 60000); }
    },
    // 登入成功後：有等著的號碼就打開測驗；順便看有沒有星星可以領
    // （登入時可能正在問「這台的進度是不是你的」，等那個視窗關掉再說）
    onLogin() { lastClaim = 0; ack = {}; let n = 0; const go = () => { if (!login() || n++ > 120) return; if (ov) { if (view === 'code') render(); return; } if (H.busy()) { setTimeout(go, 1000); return; } if (pending || back) { back = false; open(pending); } else claim(false); }; setTimeout(go, 900); },
    isOpen: () => !!ov, open, cardHtml, claim,
    _t: { set post(f) { post = f; }, order, fixed, data, get s() { return { view, Z, msg, ack, pending, list }; }, reset() { if (ov) ov.remove(); ov = null; Z = null; view = ''; ack = {}; pending = ''; list = null; claim.off = false; lastClaim = 0; } }
  };
})();
