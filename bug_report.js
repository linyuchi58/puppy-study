// 《汪汪小精靈 學習小伙伴》🐞 回報問題（v3.101.0，在「🌟 今天」分頁，今天的學習和玩耍紀錄上面）
// 老師 2026-12-25：學生用文字寫清楚哪個功能、哪一關、出現什麼 bug；測試後真的有問題，就送 30 顆星星＋夾娃娃機夾到一次＋扭蛋一次。
// v3.150.0（老師 12-31「有些學生濫用回報功能」）：獎勵改成 10 顆星＋夾娃娃機 3 次（夾到就停），沒有扭蛋。got[編號]＝1 是舊獎勵、2 是新獎勵。
//   ・要先登入（同步碼、信箱、帳號）才能送，獎勵才知道要給誰。
//   ・送到雲端（Code.gs 第 13 版 bugSend）→ 管理者收到信、後台看到紅字 → 按「確認有問題」→ 學生打開網頁自動領（bugMine）。
//   ・夾娃娃（夾到為止）和扭蛋的次數用「領過幾件」算：claw.js 的 bugOn、gacha.js 的 left 都看 state.bug.got。
// v3.108.0（老師 12-26）：每個關卡的標題列都有「🐞 回報」小按鈕（最下面 BARS 那張表），按了自動帶入功能、關卡、題目和畫面上的提示，獎勵一樣。
//   ・按鈕是統一補上去的，各關卡的程式不用改；做新關卡時，標題列用現有的 class（.pz-top、.lb-bar…）就會自動有，不然就在 BARS 加一行。
//   ・全班測驗、自己挑戰（打字）、小畫家檢定、線上測驗不放，避免考試時分心。
// 紀錄 state.bug = { got: { 回報編號: 1 }, sent: { 回報編號: 1 等老師看｜2 有結果了 } }，雲端合併取大的，不會重複領。
(function () {
  'use strict';
  const url = () => (window.PUPPY_CLOUD || {}).scriptUrl;      // cloud_config.js 比這個檔晚載入，要用的時候才讀
  const STARS = 10, MIN = 10;
  const WHERE = ['🌟 今天', '🌍 外語教室', '✅ 自我打卡', '🧮 數學教室', '📚 國語教室', '🎪 綜合教室', '🧩 益智挑戰', '🔬 實驗室', '🎨 電腦教室：小畫家', '🧩 電腦教室：Scratch', '⌨️ 電腦教室：打字練習', '📖 寵物圖鑑', '🐶 狗狗、裝飾、道具', '🕹️ 夾娃娃機', '🎰 國語扭蛋機', '🎪 挑戰遊樂場、雙人對戰', '📦 同步碼、登入', '❓ 其他'];
  const ST = { new: ['⏳', '老師還沒看'], ok: ['✅', '真的有問題，謝謝你！'], no: ['🔎', '測試後沒有發現問題'] };
  const ERR = {
    short: `請寫清楚一點：要選功能、寫哪一關，內容至少 ${MIN} 個字。`,
    open: '你有 3 件還在等老師看，等老師看完再回報新的喔！',
    day: '今天回報 5 件了，謝謝你！明天再來。',
    auth: '登入過期了，請到「同步碼」重新登入再送。',
    bad_action: '老師的雲端還沒更新，現在收不到。你寫的內容先幫你留著，過幾天再送一次。'
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  let H = null, open = false, busy = false, claiming = false, msg = '', cls = '', list = null, last = 0, repaint = () => { }, ack = [], win = null;
  const EMPTY = () => ({ where: '', level: '', text: '', id: '', auto: '' });   // auto＝從關卡按的時候自動記下的畫面內容
  let F = EMPTY();      // 寫到一半的內容（換分頁、重新整理也還在）
  const DKEY = 'puppy_bug_draft';
  try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (isObj(d)) Object.keys(F).forEach(k => { if (typeof d[k] === 'string') F[k] = d[k]; }); } catch (e) { /* 忽略 */ }
  const keep = () => { try { localStorage.setItem(DKEY, JSON.stringify(F)); } catch (e) { /* 忽略 */ } };
  let post = async body => {
    const c = typeof AbortController === 'function' ? new AbortController() : null, t = c && setTimeout(() => c.abort(), 30000);
    try { const r = await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: c ? c.signal : undefined }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  };
  function data() { const st = H.getState(); if (!isObj(st.bug)) st.bug = {}; ['got', 'sent'].forEach(k => { if (!isObj(st.bug[k])) st.bug[k] = {}; }); return st.bug; }
  const newId = () => 'b' + Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  const waiting = () => Object.values(data().sent).some(v => +v === 1);

  // ── 畫面 ──
  function cardHtml() {
    if (!H) return '';
    css();
    const btn = `<button class="btn bg-btn${open ? ' open' : ''}" id="bgBtn" type="button" aria-expanded="${open}"><span class="bg-main">🐞 發現問題？告訴老師！</span><span class="bg-sub">真的有問題就送 ⭐${STARS}＋🕹️ 夾娃娃機 3 次（夾到就停）　${open ? '收起 ▲' : '打開寫 ▼'}</span></button>`;
    if (!open) return btn;
    const m = H.login();
    const box = !m ? `<div class="bg-need"><b>🔑 要先登入才能回報</b><br>這樣老師才知道獎勵要送給誰。用<b>同步碼</b>或<b>信箱</b>登入都可以。<br><button class="btn btn-orange" id="bgLogin">去登入</button></div>`
      : `<p class="bg-tip">寫得越清楚，老師越容易找到問題！老師測試後<b>真的有這個問題</b>，就會送你獎勵。</p>
        <label>① 哪個功能？<select id="bgWhere"><option value="">請選一個</option>${WHERE.map(w => `<option${F.where === w ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
        <label>② 哪一關？或哪個地方？<input id="bgLevel" maxlength="60" autocomplete="off" placeholder="例如：西洋棋規則教室第 3 關" value="${esc(F.level)}"></label>
        <label>③ 發生什麼事？<textarea id="bgText" maxlength="1000" rows="5" placeholder="我做了什麼：我按了「提示」&#10;結果怎麼樣：棋子不見了，按什麼都沒反應&#10;本來應該：出現圈圈告訴我走哪裡">${esc(F.text)}</textarea></label>
        ${F.auto ? `<p class="bg-tip small bg-auto">📎 會一起送出（自動記下的畫面）：${esc(F.auto)}</p>` : ''}
        <p class="bg-tip small">不要寫名字、電話、密碼。老師會看到你登入用的信箱。</p>
        <button class="btn btn-green bg-send" id="bgSend"${busy ? ' disabled' : ''}>${busy ? '⏳ 送出中…' : '📨 送給老師'}</button>`;
    const mine = m && list && list.length ? `<h4>我回報過的</h4><ul class="bg-list">${list.map(x => { const s = ST[x.st] || ST.new; return `<li class="${esc(x.st)}"><b>${s[0]} ${s[1]}</b>${x.st === 'ok' ? `<span class="bg-got">${data().got[x.id] ? '🎁 獎勵領到了' : '🎁 獎勵準備中，等一下會自動送來'}</span>` : ''}<br>${esc(x.where)}／${esc(x.level)}<small>${esc(x.at)}</small>${x.reply ? `<div class="bg-reply">👩‍🏫 老師說：${esc(x.reply)}</div>` : ''}</li>`; }).join('')}</ul>` : '';
    return `${btn}<div class="bg-box">${box}<div class="bg-msg ${cls}" id="bgMsg" role="status">${msg}</div>${mine}</div>`;
  }
  function bind(pane, again) {
    repaint = again;
    const on = (id, ev, fn) => { const e = pane.querySelector('#' + id); if (e) e.addEventListener(ev, fn); };
    on('bgBtn', 'click', () => { open = !open; msg = ''; again(); if (open && H.login()) refresh(true); });
    on('bgLogin', 'click', () => H.goLogin());
    [['bgWhere', 'where', 'change'], ['bgLevel', 'level', 'input'], ['bgText', 'text', 'input']].forEach(([id, k, ev]) => on(id, ev, e => { F[k] = e.target.value; if (k !== 'text') F.auto = ''; keep(); if (k === 'where') again(); }));   // 自己改了功能或關卡：原本自動記的畫面就不算了
    on('bgSend', 'click', send);
  }
  const paint = () => { if (dlg) dlgPaint(); else repaint(); };
  function tell(t, c) { msg = t; cls = c || ''; paint(); }
  async function send() {
    const m = H.login();
    if (busy || !m) return;
    if (!F.where) { tell('請先選「哪個功能」。', 'bad'); return; }
    if (!F.level.trim()) { tell('請寫「哪一關」或「哪個地方」。', 'bad'); return; }
    if (!/^【[^】]+】/.test(F.text) && F.text.trim().length < MIN || (F.text + F.auto).trim().length < MIN) { tell(`「發生什麼事」請寫清楚一點，至少 ${MIN} 個字。`, 'bad'); return; }
    if (!F.id) { F.id = newId(); keep(); }                    // 網路斷掉再送一次，用同一個編號就不會重複
    busy = true; tell('');
    let r = null;
    try { r = await post({ a: 'bugSend', sub: m.sub, key: m.key, id: F.id, where: F.where, level: F.level, text: F.text.trim() + (F.auto ? `\n〔自動記下的畫面〕${F.auto}` : ''), dev: `${H.ver()}｜${window.innerWidth}×${window.innerHeight}${window.PuppyDiag ? window.PuppyDiag.text() : ''}｜${navigator.userAgent}` }); } catch (e) { /* 沒網路 */ }
    busy = false;
    const now = H.login();
    if (!now || now.sub !== m.sub) { paint(); return; }     // 送出的時候換人登入了
    if (r && r.ok) {
      data().sent[F.id] = Math.max(1, +data().sent[F.id] || 0); H.save();
      F = EMPTY(); keep();
      if (dlg) { list = null; dlgDone(); return; }               // 在關卡裡：不馬上查結果，免得領獎視窗打斷遊戲
      tell('✅ 送出去了，謝謝你！老師測試後會告訴你結果，獎勵也會自動送來。', 'good');
      H.say('🐞 收到你的回報了！老師會去測試看看，汪！');
      refresh(true);
    } else tell(r ? ERR[r.err] || '⚠️ 雲端暫時不能用，內容幫你留著，請等一下再送。' : '📶 連不上網路，內容幫你留著，請等一下再送。', 'bad');
  }

  // ── 關卡裡的「🐞 回報」小按鈕（v3.108.0）──
  const txt = (r, sel) => { const e = r && r.querySelector(sel); return e ? clean(e) : ''; };
  const clean = e => { const c = e.cloneNode(true); c.querySelectorAll('button, select, input, textarea, svg, style, [hidden], .bg-here').forEach(x => x.remove()); c.querySelectorAll('.lb-tno, .mk-tno, p').forEach(x => x.append(' ')); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
  const join = (a, b) => (!a || b.includes(a) ? b : !b ? a : `${a}：${b}`);
  const PZ = '🧩 益智挑戰', LAB = '🔬 實驗室', MATH = '🧮 數學教室', ZH = '📚 國語教室', TY = '⌨️ 電腦教室：打字練習', PT = '🎨 電腦教室：小畫家', GAME = '🎪 挑戰遊樂場、雙人對戰';
  function pzName(bar) {
    let hub = '', t = txt(bar, '.pz-title');
    try { const P = window.PuppyPuzzle._t; hub = P.view() === 'play' ? '魔術方塊' : P.hubName(); if (hub === '小遊戲') hub = ''; } catch (e) { /* 忽略 */ }
    if (bar.closest('.bb-play')) { try { const g = window.PuppyBubble._t.game(); t += ` 第 ${g.lv + 1} 關`; } catch (e) { /* 忽略 */ } }
    return join(hub, t);
  }
  function labInfo(bar) {
    const L = window.PuppyLab, id = L && L._t.sel(), l = id && L.LABS && L.LABS.find(x => x.id === id);
    const t = txt(bar, '.lb-title, .sy-title');
    return { where: id === 'sym' ? MATH : l && l.home === 'zh' ? ZH : LAB, level: join(l ? l.name : '', t) };
  }
  // 標題列 → 哪個功能、哪一關。b4＝按鈕放在誰前面（沒寫就放最後面）
  const BARS = [
    { sel: '.sk-top', b4: '#skX', quick: 1, kinds: ['我寫對了，卻判錯', '我寫錯了，卻判對', '示範的筆順不對', '注音或句子怪怪的', '按了沒反應', '其他問題'], info: () => (window.PuppyStroke ? window.PuppyStroke.bugInfo() : { where: ZH, level: '筆順小教練' }) },   // v3.150.0：練習、測驗每一頁都能回報
    { sel: '.pz-top', b4: '.pz-quit', info: b => ({ where: PZ, level: pzName(b) }) },
    { sel: '.lb-bar, .sy-bar', info: labInfo },
    { sel: '.mk-bar', info: b => ({ where: MATH, level: join('數學教具箱', txt(b, '.mk-title')) }) },
    { sel: '.ar-top', info: b => ({ where: MATH, level: join('複合圖形的面積', txt(b, 'h3')) }) },
    { sel: '.so-play', info: b => ({ where: MATH, level: join('柱體、錐體和球', txt(b, 'h3')) }) },
    { sel: '.mc-top', b4: '.mc-quit', info: b => ({ where: MATH, level: `${txt(b, 'b')} 第 ${b.querySelectorAll('.mc-dot.done').length + 1} 題` }) },
    { sel: '.ty-play:not(.testing) .ty-head', b4: '#tyQuit', info: b => ({ where: TY, level: txt(b, '.ty-title') }) },
    { sel: '.zy-top', b4: '[data-act="say"]', info: b => ({ where: TY, level: join('注音打字小教室', b.dataset.bug || '選單') }) },
    { sel: '.pc-play:not(.pc-exam) .pc-top', info: b => ({ where: b.closest('.sk-play') ? '🧩 電腦教室：Scratch' : PT, level: `${txt(b, 'h2')} ${txt(b, '.pc-chtag')}`.trim() }) },
    { sel: '.eq-top', info: b => ({ where: '🌍 外語教室', level: b.dataset.bug || '英語單字闖關' }) },
    { sel: '.ar2-top', info: b => ({ where: '🎪 綜合教室', level: b.dataset.bug || '綜合教室' }) },
    { sel: '.cl-sign', b4: '#cl-x', info: b => ({ where: '🕹️ 夾娃娃機', level: join('夾娃娃機', txt(b, '.cl-name')) }) },
    { sel: '.ga-head', info: () => ({ where: '🎰 國語扭蛋機', level: '國語扭蛋機' }) },
    { sel: '.ar-bar', b4: '[data-act="quit"]', info: b => ({ where: GAME, level: join('挑戰遊樂場', txt(b, 'span')) }) },
    { sel: '.du-mid:not(.res)', b4: '.du-quit', info: b => ({ where: GAME, level: join('雙人對戰', txt(b.parentElement, '.du-qn')) }) }
  ];
  const ALL = BARS.map(r => r.sel).join(', ');
  // 重畫後馬上補回去（MutationObserver 在畫面出現之前就會執行，不會閃）
  function scan() {
    document.querySelectorAll(ALL).forEach(bar => {
      if (bar.querySelector('.bg-here')) return;
      const r = BARS.find(x => bar.matches(x.sel)), b = document.createElement('button');
      b.type = 'button'; b.className = 'bg-here'; b.title = '這一關有問題？告訴老師，真的有問題就送獎勵'; b.setAttribute('aria-label', '回報這一關的問題'); b.innerHTML = '🐞<span> 回報</span>';
      const at = r.b4 && bar.querySelector(r.b4);
      if (at) at.before(b); else bar.appendChild(b);
    });
  }
  // 現在是哪一關、畫面上寫什麼
  const SEE = [['題目', '.lb-task, .mk-task, .mc-q, .gb-goal, .mk-goals, .ar-q, .quiz-prompt, .lk-prog, .zy-task, .ck-lesson, .du-q, .ty-text, .pc-guide'], ['畫面提示', '.pz-msg, .lb-msg, .mk-msg, .mc-msg, .ar-msg, .cl-say, .ga-note, .pz-result'], ['數字', '.pz-stat, .cl-lcd']];
  function look(bar) {
    const r = BARS.find(x => bar.matches(x.sel)), o = r.info(bar), box = bar.closest('.card-box, .cl-cab, .ga-panel, .zy, #arcadeBox, .du-box') || bar.parentElement;
    const auto = SEE.map(([n, sel]) => {
      const a = [...box.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(clean).filter(Boolean);
      return a.length ? `${n}：${a.slice(0, 5).join('、').slice(0, 110)}` : '';
    }).filter(Boolean).join('｜');
    return { where: o.where, level: (o.level || '').slice(0, 60) || '（這一關）', auto: o.auto || auto };
  }
  const KINDS = ['按了沒反應', '卡住，不能繼續', '題目或答案怪怪的', '畫面怪怪的', '沒有聲音', '沒有拿到星星'];
  let dlg = null, was = null;
  async function openHere(bar) {
    if (dlg || !H) return;
    const o = look(bar), R = BARS.find(x => bar.matches(x.sel)), KD = R.kinds || KINDS;
    if (busy) return;
    // 上次在別的地方寫到一半：先問，不要直接蓋掉
    if (F.text.trim() && (F.where !== o.where || F.level !== o.level) && !await PuppyAsk(`你上次寫的「${F.level || F.where}」還沒送出。要改成回報現在這一關嗎？（按「取消」會打開上次寫的）`)) { /* 按取消：打開上次寫的 */ }
    else F = Object.assign(EMPTY(), o, F.level === o.level && F.where === o.where ? { text: F.text, id: F.id } : {});
    if (dlg) return;
    keep(); msg = ''; cls = '';
    was = document.activeElement; if (was && was.blur) was.blur();
    dlg = document.createElement('div'); dlg.className = 'bg-ov bg-dlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', '回報這一關的問題');
    dlg.innerHTML = `<div class="bg-win bg-form"><h2>🐞 這一關有問題嗎？</h2>
      <p class="bg-what"><b>${esc(F.where)}</b><br>${esc(F.level)}</p>
      <p class="bg-tip">功能和關卡已經幫你填好了！老師測試後真的有問題，就送你 ⭐${STARS}＋🕹️ 夾娃娃機 3 次（夾到就停）。</p>
      <div class="bg-kinds">${KD.map(k => `<button type="button" data-kind="${k}">${k}</button>`).join('')}</div>
      <label>${R.quick ? '還想說什麼？（可以不寫）' : `發生什麼事？（至少 ${MIN} 個字）`}<textarea maxlength="650" rows="4" placeholder="我按了什麼？結果怎麼樣？本來應該怎麼樣？">${esc(F.text)}</textarea></label>
      ${F.auto ? '<p class="bg-tip small">📎 題目和畫面上的提示會自動一起送給老師。</p>' : ''}<p class="bg-tip small">不要寫名字、電話、密碼。</p>
      <div class="bg-msg" role="status"></div>
      <div class="bg-row"><button type="button" class="btn btn-soft" data-h="x">先不要，繼續玩</button><button type="button" class="btn btn-green" data-h="send">📨 送給老師</button></div></div>`;
    const ta = dlg.querySelector('textarea');
    ta.addEventListener('input', () => { F.text = ta.value; keep(); });
    dlg.addEventListener('click', ev => {
      const k = ev.target.closest('[data-kind]'), h = ev.target.closest('[data-h]');
      if (k) { const old = KD.find(x => ta.value.startsWith(`【${x}】`)); ta.value = `【${k.dataset.kind}】${old ? ta.value.slice(old.length + 2) : ta.value}`; F.text = ta.value; keep(); ta.focus(); dlgPaint(); }
      else if (h && h.dataset.h === 'x') shut();
      else if (h && h.dataset.h === 'send') {
        const pickd = R.quick && /^【[^】]+】/.test(F.text);
        if (R.quick && !pickd && F.text.trim().length < MIN) tell('請先按一個問題的種類。', 'bad');
        else if (!R.quick && F.text.replace(/^【[^】]*】/, '').trim().length < MIN) tell(`請寫清楚一點，至少 ${MIN} 個字，老師才找得到問題。`, 'bad');
        else if (H.login()) send();
        else if (R.quick) guest();
        else tell('🔑 要先登入，老師才知道獎勵要送給誰。你寫的會留著：可以先玩完這一關，登入後到「🌟 今天」按「發現問題？」就能送出。', 'bad');
      }
    });
    window.addEventListener('keydown', dlgKey, true);          // 打字時不要傳到後面的遊戲
    window.PuppyShell.layer().appendChild(dlg); PuppyAsk.open = true;   // 會一直動的遊戲先停下來等
    dlgPaint();
  }
  function dlgKey(ev) {
    if (!dlg || document.getElementById('puppyAsk')) return;
    ev.stopImmediatePropagation();
    if (ev.key === 'Escape' && !ev.isComposing) { ev.preventDefault(); shut(); return; }
    const fs = [...dlg.querySelectorAll('button:not(:disabled), textarea')], i = fs.indexOf(document.activeElement);
    if (ev.key === 'Tab') { ev.preventDefault(); fs[(i + (ev.shiftKey ? fs.length - 1 : 1)) % fs.length].focus(); }
    else if (i < 0) ev.preventDefault();
  }
  function dlgPaint() {
    const m = dlg.querySelector('.bg-msg'), s = dlg.querySelector('[data-h="send"]');
    if (m) { m.className = `bg-msg ${cls}`; m.textContent = msg; if (msg) m.scrollIntoView({ block: 'nearest' }); }
    if (s) { s.disabled = busy; s.textContent = busy ? '⏳ 送出中…' : '📨 送給老師'; }
    dlg.querySelectorAll('[data-kind]').forEach(b => b.classList.toggle('on', F.text.startsWith(`【${b.dataset.kind}】`)));
  }
  // v3.150.0：筆順小教練沒登入也能回報（隨堂測驗大多沒登入），跟成績走同一條路送給老師；沒有獎勵
  function guest() {
    const E = window.PuppyExams, d = new Date(), z = n => String(n).padStart(2, '0'); if (!E) return;
    if (E.shared()) { tell('這是分享版，不會送出去。請直接告訴老師。', 'bad'); return; }
    E.submit('bibug', { d: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`, qv: 1, lv: F.level, tx: F.text.trim() + (F.auto ? `\n〔自動記下的畫面〕${F.auto}` : ''), dev: `${H.ver()}｜${window.innerWidth}×${window.innerHeight}｜${navigator.userAgent}` }, true);
    F = EMPTY(); keep(); dlgDone(true);
  }
  function dlgDone(g) {
    const w = dlg.querySelector('.bg-win'); w.style.textAlign = 'center';
    w.innerHTML = `<div class="bg-big">📨</div><h2>送出去了，謝謝你！</h2><p>${g ? '你的回報會送給老師。沒有登入，所以這次沒有獎勵。' : '老師測試後真的有問題，獎勵會自動送來。<br>結果可以到「🌟 今天」的「發現問題？」看。'}</p><div class="bg-row"><button type="button" class="btn btn-orange" data-h="x">${g ? '繼續寫' : '繼續玩'}</button></div>`;
    dlg.querySelector('button').focus();
  }
  function shut() {
    if (!dlg) return;
    dlg.remove(); dlg = null; msg = ''; cls = ''; PuppyAsk.open = false;
    window.removeEventListener('keydown', dlgKey, true);
    if (was && was.isConnected && /^(INPUT|TEXTAREA)$/.test(was.tagName)) was.focus({ preventScroll: true });   // 回到原本打字的格子；不要停在按鈕上，不然按空白鍵又會打開
    was = null;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('.bg-here');
    if (b) { ev.stopPropagation(); ev.preventDefault(); openHere(b.parentElement); }
  }, true);

  // ── 看結果、領獎（只有「有回報過、還沒結果」或打開這張卡片時才連雲端）──
  async function refresh(force) {
    const m = H && H.login();
    if (!m || claiming || !url() || (!force && (!waiting() || Date.now() - last < 120000))) return 0;
    claiming = true; last = Date.now();
    let n = 0;
    try {
      const same = () => { const x = H.login(); return !!x && x.sub === m.sub; };
      const r = await post({ a: 'bugMine', sub: m.sub, key: m.key, ack });
      if (r.ok && same()) {
        const D = data(); list = r.list; ack = [];
        r.list.forEach(x => { D.sent[x.id] = x.st === 'new' || x.rw === 'sent' ? Math.max(1, +D.sent[x.id] || 0) : 2; });
        const got = r.give.filter(id => !D.got[id]);
        r.give.forEach(id => { D.got[id] = Math.max(+D.got[id] || 0, got.includes(id) ? 2 : 1); D.sent[id] = 2; });
        n = got.length;
        if (n) H.addStars(STARS * n, `🐞 回報的問題是真的，謝謝你！+${STARS * n}⭐`);
        if (r.list.length) H.save();
        if (r.give.length) {
          ack = r.give.slice();
          try { const b = await post({ a: 'bugMine', sub: m.sub, key: m.key, ack }); if (b.ok) ack = []; } catch (e) { /* 下次再回報 */ }
        }
        if (n) celebrate(n, r.list.filter(x => got.indexOf(x.id) >= 0));
      }
    } catch (e) { /* 沒網路：下次再看 */ }
    claiming = false;
    if (open && !(document.activeElement && /^bg(Where|Level|Text)$/.test(document.activeElement.id))) repaint();   // 正在打字就不要重畫
    return n;
  }
  function celebrate(n, xs) {
    css();
    if (win) win.remove();
    win = document.createElement('div'); win.className = 'bg-ov'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); win.setAttribute('aria-label', '回報問題的獎勵');
    win.innerHTML = `<div class="bg-win"><div class="bg-big">🏅</div><h2>你發現的問題是真的！</h2><p>謝謝你幫忙，學習小伙伴變得更好了！</p>${xs.map(x => `<p class="bg-what">${esc(x.where)}／${esc(x.level)}${x.reply ? `<br>👩‍🏫 老師說：${esc(x.reply)}` : ''}</p>`).join('')}
      <ul><li>⭐ 星星 ＋${STARS * n}</li><li>🕹️ 夾娃娃機 3 次，夾到就停${n > 1 ? ` ×${n}` : ''}</li></ul>
      <div class="bg-row"><button class="btn btn-orange" data-w="claw">🕹️ 去夾娃娃</button><button class="btn btn-soft" data-w="">等一下再玩</button></div><small>沒玩的會幫你留著：夾娃娃機在「🌟 今天」。</small></div>`;
    document.body.appendChild(win);
    win.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { const w = b.dataset.w; win.remove(); win = null; H.refresh(); if (w === 'claw') window.PuppyClaw.open(); if (w === 'gacha') window.PuppyGacha.open('spin'); }));
    if (window.PuppyFx) { window.PuppyFx.tone('win'); try { window.PuppyFx.confetti(win.querySelector('.bg-win')); } catch (e) { /* 忽略 */ } }
  }
  function css() {
    if (document.getElementById('bgCss')) return;
    const s = document.createElement('style'); s.id = 'bgCss';
    s.textContent = `.bg-btn{display:flex;width:100%;flex-direction:column;align-items:center;gap:2px;margin-top:10px;padding:12px 16px;min-height:64px;background:linear-gradient(135deg,#7048e8,#9c6bff);color:#fff;border-radius:18px}
.bg-main{font-size:1.2rem;font-weight:900}.bg-sub{font-size:.92rem;font-weight:700}
.bg-box{border:3px solid #9c6bff;border-radius:18px;background:#fbf9ff;padding:12px 14px;margin-top:8px;color:#3b3229}
.bg-box label{display:block;font-weight:800;margin:10px 0}.bg-box select,.bg-box input,.bg-box textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-size:1.05rem;font-weight:600;padding:10px 12px;border:2px solid #cbb9f5;border-radius:12px;background:#fff;color:#3b3229}
.bg-box textarea{resize:vertical;line-height:1.6}.bg-tip{margin:4px 0;line-height:1.6}.bg-tip.small{font-size:.9rem;color:#6d5f7d}.bg-send{font-size:1.1rem;min-height:50px;width:100%}
.bg-msg{font-weight:800;line-height:1.6;margin:8px 0 0}.bg-msg.bad{color:#c0392b}.bg-msg.good{color:#1f7a4c}
.bg-need{text-align:center;line-height:1.8}.bg-need .btn{margin-top:6px}
.bg-list{list-style:none;margin:0;padding:0}.bg-list li{border-radius:12px;background:#fff;border:2px solid #e3dbf5;padding:8px 12px;margin:6px 0;line-height:1.6;overflow-wrap:anywhere}.bg-list li.ok{border-color:#69c08a;background:#effaf2}.bg-list small{color:#7d6e8a;margin-left:8px}.bg-got{margin-left:8px;color:#b35900;font-weight:800}.bg-reply{font-weight:700;color:#5b3fb8}
.bg-ov{position:fixed;inset:0;z-index:9100;background:rgba(40,30,24,.55);display:flex;align-items:center;justify-content:center;padding:12px}.bg-win{background:#fffdf6;border:4px solid #ffc83d;border-radius:24px;max-width:480px;width:100%;max-height:94vh;overflow:auto;padding:16px;text-align:center;color:#3b3229;box-sizing:border-box}
.bg-here{flex:0 0 auto;min-height:38px;padding:4px 12px;border:2px solid #7048e8;border-radius:999px;background:#f3edff;color:#5b34c9;font:inherit;font-size:.95rem;font-weight:800;line-height:1.2;white-space:nowrap;cursor:pointer}.bg-here:active{transform:translateY(2px)}@media (max-width:480px){.cl-sign .bg-here,.zy-top .bg-here{min-width:44px;padding:4px 8px}.cl-sign .bg-here span,.zy-top .bg-here span{display:none}}
.bg-dlg{z-index:9200;align-items:safe center;overflow:auto}.bg-form{text-align:left;max-width:560px;max-height:none;margin:auto;border-color:#9c6bff}.bg-form h2{text-align:center;font-size:1.3rem;color:#5b34c9}.bg-form label{display:block;font-weight:800}.bg-form textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-size:1.05rem;line-height:1.5;padding:10px 12px;border:2px solid #cbb9f5;border-radius:12px;background:#fff;color:#3b3229;resize:vertical}
.bg-kinds{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.bg-kinds button{min-height:40px;padding:4px 12px;border:2px solid #cbb9f5;border-radius:999px;background:#fff;color:#5b34c9;font:inherit;font-weight:700;cursor:pointer}.bg-kinds button.on{background:#7048e8;border-color:#7048e8;color:#fff}.bg-auto{overflow-wrap:anywhere}
.bg-big{font-size:4.5rem;line-height:1.2}.bg-win h2{margin:4px 0;color:#d84315}.bg-win ul{list-style:none;margin:10px auto;padding:10px;background:#fff3cd;border-radius:16px;font-size:1.2rem;font-weight:900;line-height:1.9}.bg-what{background:#f1ecff;border-radius:12px;padding:6px 10px;overflow-wrap:anywhere}.bg-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}`;
    document.head.appendChild(s);
  }

  window.PuppyBug = {
    mount(h) {
      H = h;
      css(); scan();
      new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) scan(); }).observe(document.body, { childList: true, subtree: true });
      if (H.test) return;
      const go = () => { if (document.hidden) return; if (H.busy()) { setTimeout(go, 15000); return; } refresh(false); };
      setTimeout(go, 9000 + Math.random() * 9000);
      setInterval(go, 600000 + Math.random() * 120000);
    },
    cardHtml, bind, isOpen: () => !!win || !!dlg, writing: () => !!dlg, STARS,
    _t: { refresh, send, BARS, WHERE, scan, look, openHere, closeHere: shut, data, set post(f) { post = f; }, form: o => { F = Object.assign(EMPTY(), o); }, state: () => ({ F, msg, list, ack, open }), setOpen: v => { open = v; }, close: () => { if (win) win.remove(); win = null; }, reset: () => { list = null; ack = []; msg = ''; open = false; last = 0; } }
  };
})();
