// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》學生端 —— 📝 線上測驗（v3.63.0）
// 學生輸入老師給的 4 位數號碼（或掃 QR：index.html#quiz=1234）→ 作答 → 交卷。一定要用同步碼登入。
// 星星：老師按「一鍵發星星」後，這裡自動去領（qClaim）→ 加進存檔 → 回報雲端（ack）。
//   領過的記在 state.qz.got[作答鍵]＝星星數，同一筆不會加兩次。
// 作答到一半重新整理：答案暫存在 localStorage，輸入同一個號碼會接著做。
(function () {
  'use strict';
  const CFG = window.PUPPY_CLOUD || {};
  const SAVE = 'puppy_study_quiz_v1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let H = null, ov = null, Z = null, view = '', msg = '', busy = false, at = 0, timer = 0, lastClaim = 0, claiming = false, ack = [], pending = '';
  let post = async body => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), 30000);
    try {
      const r = await fetch(CFG.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  };
  const login = () => H && H.login();
  const call = (a, o) => { const m = login(); return post(Object.assign({ a, sub: m.sub, key: m.key }, o)); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const q$ = s => ov && ov.querySelector(s);
  function data() { const st = H.getState(); if (!st.qz || typeof st.qz !== 'object' || Array.isArray(st.qz)) st.qz = {}; if (!st.qz.got || typeof st.qz.got !== 'object' || Array.isArray(st.qz.got)) st.qz.got = {}; return st.qz; }

  // 每個人的順序不一樣（照帳號和測驗編號算，重新整理也不會變）。「以上皆是」這類選項不能打亂
  function order(n, seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const fixed = o => o.some(x => /以上|皆是|皆非|都對|都不|兩者|all of|none of|both/i.test(x) || /^[○✕×]/.test(x) || /^[（(]?[A-D甲乙丙丁][)）]?\s*[和與、&]/.test(x));
  function layout() { const s = login().sub + Z.id; Z.ord = Z.mix ? order(Z.qs.length, s) : Z.qs.map((_, i) => i); Z.opt = Z.qs.map((x, i) => (Z.mix && !fixed(x.o) ? order(x.o.length, s + i) : x.o.map((_, k) => k))); }
  const saveAns = () => { try { localStorage.setItem(SAVE, JSON.stringify({ k: login().sub + '|' + Z.id, ans: Z.ans })); } catch (e) { /* 忽略 */ } };
  const loadAns = () => { try { const x = JSON.parse(localStorage.getItem(SAVE) || 'null'); return x && x.k === login().sub + '|' + Z.id && x.ans.length === Z.qs.length ? x.ans : null; } catch (e) { return null; } };

  function cardHtml() {
    if (!CFG.scriptUrl || !H) return '';
    return `<div class="card-box qz-card"><span class="qz-i">📝</span><div><b>線上測驗</b><br>老師說開始時，輸入 4 位數號碼作答，答對有星星</div><button type="button" class="btn btn-orange" data-quiz-open>輸入號碼</button></div>`;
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
  }
  function close() {
    if (view === 'do' && !confirm('還沒交卷，要先離開嗎？答案會留著，輸入同一個號碼可以接著做。')) return;
    if (ov) ov.remove(); ov = null; if (view !== 'wait') { Z = null; view = ''; }
    clearTimeout(timer); H.refresh();
  }
  function render() {
    if (!ov) return;
    ov.innerHTML = `<div class="qz-box"><div class="qz-top"><b>${Z ? esc(Z.title) : '📝 線上測驗'}</b><button type="button" class="btn btn-soft" id="qzX">離開</button></div>${!login() ? needHtml() : view === 'do' ? doHtml() : view === 'wait' ? waitHtml() : view === 'end' ? endHtml() : codeHtml()}<p class="qz-msg" id="qzMsg" role="alert">${esc(msg)}</p></div>`;
    q$('#qzX').onclick = close;
    if (!login()) { q$('#qzLogin').onclick = () => { const p = pending; ov.remove(); ov = null; H.goLogin(); pending = p; }; return; }
    if (view === 'do') bindDo(); else if (view === 'code') bindCode(); else if (view === 'wait') bindWait(); else if (view === 'end') q$('#qzOk').onclick = close;
  }
  const needHtml = () => `<div class="qz-mid"><div class="qz-big">🔑</div><h2>先用同步碼登入</h2><p>登入以後才知道星星要給誰。登入好了再回來${pending ? `，會直接打開測驗 ${esc(pending)}` : '輸入號碼'}。</p><button type="button" class="btn btn-orange qz-go" id="qzLogin">去登入</button></div>`;
  const sel = (id, n, v, t) => `<select id="${id}" aria-label="${t}"><option value="">${t}</option>${Array.from({ length: n }, (_, i) => `<option ${+v === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>${t}`;
  function codeHtml() {
    const w = H.who();
    return `<div class="qz-mid"><label for="qzCode"><h2>老師給的 4 位數號碼</h2></label><input id="qzCode" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(pending)}">
      <p>你是：</p><div class="qz-who">${sel('qzG', 9, w.g, '年')} ${sel('qzC', 30, w.c, '班')} ${sel('qzS', 45, w.s, '號')}</div>
      <button type="button" class="btn btn-orange qz-go" id="qzGo" ${busy ? 'disabled' : ''}>${busy ? '⏳ 拿題目中…' : '開始作答'}</button></div>`;
  }
  function bindCode() {
    const inp = q$('#qzCode');
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, ''); pending = inp.value; };
    inp.onkeydown = e => { if (e.key === 'Enter') start(); };
    q$('#qzGo').onclick = start;
    if (!pending) try { inp.focus(); } catch (e) { /* 忽略 */ }
  }
  async function start() {
    if (busy) return;
    const w = { g: +q$('#qzG').value, c: +q$('#qzC').value, s: +q$('#qzS').value };
    if (w.g || w.c || w.s) H.setWho(w);
    if (!/^\d{4}$/.test(pending)) { msg = '請輸入 4 個數字。'; render(); return; }
    if (!w.g || !w.c || !w.s) { msg = '請選好年、班、座號，老師才知道是你。'; render(); return; }
    busy = true; msg = ''; render();
    let r = null;
    for (let i = 0; i < 3 && !r; i++) { try { r = await call('qGet', { code: pending }); if (r.err === 'server') r = null; } catch (e) { r = null; } if (!r && i < 2) await wait(800 + Math.random() * 2500); }
    busy = false;
    if (!ov) return;
    if (!r) msg = '📶 連不上，請確認網路後再按一次。';
    else if (!r.ok) msg = { no_quiz: '找不到這個號碼，請看清楚老師的號碼，或是測驗已經結束了。', auth: '登入過期了，請重新用同步碼登入。', bad_action: '老師的雲端還沒更新，現在不能用線上測驗。' }[r.err] || '⚠️ 雲端暫時不能用，請再按一次。';
    else {
      Z = { id: r.id, title: r.title, star: r.star, mix: r.mix, teacher: r.teacher, qs: r.qs };
      layout();
      if (r.done) { Z.right = r.done.right; view = 'wait'; watch(); }
      else { Z.ans = loadAns() || Z.qs.map(() => -1); at = Math.max(0, Z.ord.findIndex(i => Z.ans[i] < 0)); view = 'do'; }
    }
    render();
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
    if (busy || !confirm(left ? `還有 ${left} 題沒有作答，確定要交卷嗎？交了就不能改。` : '確定要交卷嗎？交了就不能改。')) return;
    busy = true; msg = ''; render();
    const w = H.who(); let r = null;
    // 全班同時交卷時雲端可能忙不過來：自動多試幾次，每次等久一點
    for (let i = 0; i < 5 && !r; i++) { try { r = await call('qSubmit', { id: Z.id, ans: Z.ans, who: `${w.g}-${w.c}-${w.s}` }); if (r.err === 'server') r = null; } catch (e) { r = null; } if (!r && i < 4) { msg = '雲端有點忙，自動再送一次…'; render(); await wait(1000 * (i + 1) + Math.random() * 2500); } }
    busy = false;
    if (!r) msg = '📶 還沒交出去！答案都留著，請確認網路後再按一次「交卷」。';
    else if (!r.ok) msg = { closed: '老師已經結束這次測驗，沒辦法交了。請告訴老師。', no_quiz: '這份測驗已經被老師刪掉了。', auth: '登入過期了，請重新用同步碼登入，再輸入號碼接著做。' }[r.err] || '⚠️ 雲端暫時不能用，請再按一次「交卷」。';
    else { Z.right = r.right; Z.marks = r.marks; try { localStorage.removeItem(SAVE); } catch (e) { /* 忽略 */ } msg = ''; view = 'wait'; watch(); }
    render();
  }
  const waitHtml = () => `<div class="qz-mid"><div class="qz-big">${Z.right === Z.qs.length ? '🏆' : '🎉'}</div><h2>交卷了！答對 ${Z.right}／${Z.qs.length} 題</h2>
      ${Z.marks ? `<div class="qz-marks">${Z.ord.map((k, n) => `<span class="${Z.marks[k] ? 'ok' : ''}">${n + 1}${Z.marks[k] ? ' ✓' : ' ✕'}</span>`).join('')}</div>` : ''}
      <p>預計可以拿到 <b>${Z.right * Z.star}</b> 顆星星。等${esc(Z.teacher)}發星星，這裡會自動收到，也會看到正確答案。<br>先離開也沒關係，下次打開一樣收得到。</p><button type="button" class="btn btn-orange" id="qzCheck" ${claiming ? 'disabled' : ''}>看看星星到了沒</button></div>`;
  function bindWait() { q$('#qzCheck').onclick = async () => { const n = await claim(true); if (ov && view === 'wait' && !n) { msg = '還沒到喔，再等一下。'; render(); } }; }
  // 等待時自動問：每 25～40 秒一次，最多 15 分鐘（全班錯開，不會塞車）
  function watch() {
    clearTimeout(timer); const end = Date.now() + 15 * 60e3;
    const go = () => { timer = setTimeout(async () => { if (!ov || view !== 'wait') return; if (!document.hidden) await claim(true); if (ov && view === 'wait' && Date.now() < end) go(); }, 25000 + Math.random() * 15000); };
    go();
  }
  // ── 領星星 ──
  async function claim(force) {
    if (!H || !CFG.scriptUrl || !login() || claiming || claim.off || (ov ? view !== 'wait' : H.busy()) || (!force && Date.now() - lastClaim < 120000)) return 0;
    claiming = true; lastClaim = Date.now();
    let n = 0;
    try {
      const me = login().sub, r = await call('qClaim', { ack });
      if (r.err === 'bad_action') { claim.off = true; return 0; }     // 雲端還是舊版：這次開網頁就不再問
      if (!r.ok || !login() || login().sub !== me) return 0;
      ack = [];
      const D = data(); let sum = 0, last = null;
      r.list.forEach(x => {
        ack.push(x.key);
        if (D.got[x.key] !== undefined) return;                       // 已經加過了，只要回報
        D.got[x.key] = x.give; n++; sum += x.give; last = x;
        H.award(x.give, x.title);
      });
      const ks = Object.keys(D.got); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => { delete D.got[k]; });
      if (ack.length) { H.save(); try { const k = await call('qClaim', { ack }); if (k.ok) ack = []; } catch (e) { /* 下次再回報 */ } }
      if (last) { claiming = false; Z = Object.assign({ list: last, sum, count: n }, { title: last.title }); view = 'end'; if (!ov) open2(); else render(); H.refresh(); }
    } catch (e) { /* 沒網路：下次再領 */ } finally { claiming = false; }
    return n;
  }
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
#qzCode{font-size:3rem;font-weight:900;letter-spacing:.25em;text-align:center;width:min(270px,90%);padding:6px 0 6px .25em;border:3px solid #5b9bd5;border-radius:18px;background:#fff;color:#1f5f99}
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
    onLogin() { lastClaim = 0; ack = []; let n = 0; const go = () => { if (!login() || n++ > 120) return; if (ov) { if (view === 'code') render(); return; } if (H.busy()) { setTimeout(go, 1000); return; } if (pending) open(pending); else claim(false); }; setTimeout(go, 900); },
    isOpen: () => !!ov, open, cardHtml, claim,
    _t: { set post(f) { post = f; }, order, fixed, data, get s() { return { view, Z, msg, ack, pending }; }, reset() { if (ov) ov.remove(); ov = null; Z = null; view = ''; ack = []; pending = ''; claim.off = false; lastClaim = 0; } }
  };
})();
