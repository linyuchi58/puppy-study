// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》教師頁 —— ④ 📝 線上測驗（v3.63.0）
// 老師 2026-12-17：「題目可以在電腦或手機簡單編輯，都是選擇題。一次最多10題，每答對一題給1至2顆星星…直接貼上並解析…
//   測驗完畢後，老師可以調整加送的星星數，然後一鍵把星星加給每個學生。前提是這些學生都要輸入註冊碼登入。」
// 題目和作答都在雲端（Code.gs 第 6 版），所以電腦出題、手機開始都可以。老師身分＝老師蓋章的信箱驗證（PuppyTeacherStamp）。
// 沒存的草稿放在 localStorage（puppyStudy.tquiz.v1），關掉網頁也不會不見。
(function () {
  'use strict';
  const CFG = window.PUPPY_CLOUD || {};
  const TEST = /[?&]apptest=1/.test(location.search);
  const KEY = 'puppyStudy.tquiz.v1' + (TEST ? '.selftest' : '');
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX_Q = 10, MAX_O = 4, BONUS_MAX = 20, POLL = 6000;
  let keep = { draft: null, gem: '', tip: '' };
  try { keep = Object.assign(keep, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 忽略 */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch (e) { /* 忽略 */ } };
  let view = 'list', list = null, cur = null, rows = [], bonus = {}, msg = '', busy = false, timer = 0, shown = false;

  const T = () => (window.PuppyTeacherStamp ? window.PuppyTeacherStamp._t.st : {});
  const ready = () => !!(T().key && T().email);
  let post = async body => {
    const r = await fetch(CFG.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  const ERR = {
    bad_action: '⚠️ 雲端程式還是舊版，要先更新一次才能用線上測驗（把新的 Code.gs 貼到 Apps Script 再部署）。',
    auth: '⚠️ 這台的老師資料過期了，請到「③ 老師蓋章」重新用信箱驗證。', no_quiz: '⚠️ 找不到這份測驗，可能已經刪掉了。',
    bad_quiz: '⚠️ 題目還沒完成：每題要有題目、2～4 個選項、一個正確答案。', started: '⚠️ 這份測驗開始過了，不能再改題目。可以按「複製成新的一份」。',
    full: '⚠️ 已經存了 60 份測驗，請先刪掉一些舊的。', paid: '⚠️ 星星已經發出去了，不能再開始。', opened: '⚠️ 測驗進行中，請先結束作答再刪。'
  };
  async function call(a, o) {
    try {
      const r = await post(Object.assign({ a, email: T().email, key: T().key }, o));
      if (!r.ok) msg = ERR[r.err] || '⚠️ 雲端暫時不能用，請再按一次。';
      return r;
    } catch (e) { msg = '📶 連不上雲端，請確認網路後再按一次。'; return { ok: false, err: 'net' }; }
  }
  // 按鈕按下去到雲端回應之前，先擋住重複按
  async function run(text, fn) { if (busy) return; busy = true; msg = '⏳ ' + text; render(); try { await fn(); } finally { busy = false; render(); } }

  const blankQ = () => ({ q: '', o: ['', '', '', ''], a: -1, ex: '' });
  const newDraft = () => ({ id: '', title: '', star: 1, mix: true, qs: [], text: '' });
  const problems = d => d.qs.map((x, i) => {
    const o = x.o.filter(s => s.trim());
    return !x.q.trim() ? `第 ${i + 1} 題沒有題目` : o.length < 2 ? `第 ${i + 1} 題選項不夠` : x.a < 0 || !(x.o[x.a] || '').trim() ? `第 ${i + 1} 題還沒選正確答案` : '';
  }).filter(Boolean);
  // 送出前把空白選項拿掉，正解的位置跟著調整
  const pack = d => ({ id: d.id || undefined, title: d.title.trim() || '線上測驗', star: d.star, mix: d.mix, qs: d.qs.map(x => { const k = x.o.map((_, i) => i).filter(i => x.o[i].trim()); return { q: x.q.trim(), o: k.map(i => x.o[i].trim()), a: k.indexOf(x.a), ex: (x.ex || '').trim() }; }) });
  const whoText = w => (/^\d+-\d+-\d+$/.test(w) ? w.replace(/^(\d+)-(\d+)-(\d+)$/, '$1年$2班 $3號') : '沒填年班座號');
  const whoKey = w => (/^\d+-\d+-\d+$/.test(w) ? w.split('-').reduce((s, x) => s * 100 + +x, 0) : 1e9);
  const base = x => x.right * cur.star;

  function prompt4Gem() {
    return `請幫我出 10 題選擇題，給國小學生使用。\n主題：${keep.tip || '（請在這裡寫主題和年級）'}\n\n規則：\n1. 每題 4 個選項，只有一個正確答案，正確答案的位置要平均分散。\n2. 用台灣的繁體中文，題目簡短清楚。\n3. 只輸出題目，不要加開場白或結語，嚴格照下面的格式：\n\n標題：（測驗名稱）\n1. 題目\n(A) 選項\n(B) 選項\n(C) 選項\n(D) 選項\n答案：B\n解析：一句話說明`;
  }

  // ════ 畫面 ════
  function render() {
    const el = $('paneQuiz');
    if (!el) return;
    if (!CFG.scriptUrl && !TEST) { el.innerHTML = '<div class="card"><h2>📝 線上測驗</h2><p class="note">要先設定雲端同步（試算表）才能用。</p></div>'; return; }
    if (!ready()) {
      el.innerHTML = `<div class="card"><h2>📝 線上測驗</h2><p>第一次使用，請先到「③ 老師蓋章」用信箱驗證一次（電腦和手機各驗證一次）。驗證過就可以在這裡出題。</p><div class="row"><button class="main" id="tqGoStamp">去驗證 ▶</button></div></div>`;
      $('tqGoStamp').onclick = () => $('tabStamp').click();
      return;
    }
    const y = window.scrollY, f = document.activeElement && document.activeElement.id;
    el.innerHTML = (view === 'edit' ? editHtml() : view === 'run' ? runHtml() : listHtml());
    (view === 'edit' ? bindEdit : view === 'run' ? bindRun : bindList)();
    if (f && $(f) && /^(tqB|tq)/.test(f)) { try { $(f).focus({ preventScroll: true }); } catch (e) { /* 忽略 */ } }
    window.scrollTo(0, y);
  }
  const msgHtml = () => `<p class="tq-msg" id="tqMsg" role="status">${esc(msg)}</p>`;
  const dis = () => (busy ? 'disabled' : '');

  // ── 測驗清單 ──
  const ST = { draft: ['✏️ 還沒開始', ''], open: ['🟢 進行中', 'open'], closed: ['⏹ 已結束，還沒發星星', 'closed'], paid: ['⭐ 星星已發送', 'paid'] };
  function listHtml() {
    const items = (list || []).map(q => `<div class="tq-item ${ST[q.st][1]}"><div><b>${esc(q.title)}</b><br><small>${ST[q.st][0]}${q.st === 'open' ? `，號碼 ${esc(q.code)}` : ''}｜${q.n} 題｜每題 ${q.star}⭐｜${esc(String(q.updated).slice(5, 16))}</small></div>
      <div class="row"><button data-go="${esc(q.id)}" class="main" ${dis()}>${q.st === 'draft' ? '打開' : q.st === 'paid' ? '看結果' : '進去看'}</button><button data-copy="${esc(q.id)}" ${dis()}>複製成新的一份</button>${q.st === 'open' ? '' : `<button data-del="${esc(q.id)}" class="danger" ${dis()}>刪除</button>`}</div></div>`).join('');
    return `<div class="card"><h2>📝 線上測驗</h2>
      <ol class="note tq-how"><li>把出題工具做好的題目貼上來，會自動變成選擇題。</li><li>按「開始測驗」，學生輸入 4 位數號碼作答。</li><li>結束後調整加送，一鍵把星星發給每個人。</li></ol>
      <div class="row"><button class="main" id="tqNew" ${dis()}>＋ 新的測驗</button>${keep.draft ? `<button id="tqResume">✏️ 繼續編輯「${esc(keep.draft.title || '還沒取名')}」（${keep.draft.qs.length} 題）</button>` : ''}<button id="tqReload" ${dis()}>🔄 重新整理</button></div>
      ${msgHtml()}${list ? items || '<p class="note">還沒有測驗。</p>' : ''}</div>`;
  }
  function bindList() {
    $('tqNew').onclick = () => { if (keep.draft && keep.draft.qs.length && !confirm('上次編輯到一半的測驗還沒存，要丟掉重新開始嗎？')) return; keep.draft = newDraft(); store(); go('edit'); };
    if ($('tqResume')) $('tqResume').onclick = () => go('edit');
    $('tqReload').onclick = () => loadList();
    document.querySelectorAll('#paneQuiz [data-go]').forEach(b => b.onclick = () => openQuiz(b.dataset.go, false));
    document.querySelectorAll('#paneQuiz [data-copy]').forEach(b => b.onclick = () => openQuiz(b.dataset.copy, true));
    document.querySelectorAll('#paneQuiz [data-del]').forEach(b => b.onclick = () => { if (confirm('確定要刪掉這份測驗嗎？題目和作答結果會看不到，已經發出去的星星不受影響。')) run('刪除中…', async () => { const r = await call('tqDel', { id: b.dataset.del }); if (r.ok) { list = list.filter(x => x.id !== b.dataset.del); msg = '✅ 刪掉了'; } }); });
  }
  const loadList = () => run('讀取中…', async () => { const r = await call('tqList'); if (r.ok) { list = r.list; msg = ''; } });
  const openQuiz = (id, copy) => run('讀取中…', async () => {
    const r = await call('tqGet', { id });
    if (!r.ok) return;
    const z = r.quiz;
    if (copy || z.st === 'draft') {
      if (keep.draft && keep.draft.qs.length && keep.draft.id !== z.id && !confirm('上次編輯到一半的測驗還沒存，要丟掉嗎？')) { msg = ''; return; }
      keep.draft = { id: copy ? '' : z.id, title: z.title, star: z.star, mix: z.mix, qs: z.qs, text: '' }; store(); msg = copy ? '已經複製一份，可以直接改。' : ''; go('edit', true);
    } else { cur = z; rows = []; bonus = {}; msg = ''; go('run', true); await poll(); }
  });
  function go(v, quiet) { view = v; if (!quiet) msg = ''; render(); window.scrollTo(0, 0); tick(); }

  // ── 編輯 ──
  function qHtml(x, i) {
    return `<div class="tq-q" data-i="${i}"><div class="tq-qh"><b>第 ${i + 1} 題</b><span><button data-up aria-label="往上移" ${i ? '' : 'disabled'}>↑</button><button data-down aria-label="往下移" ${i < keep.draft.qs.length - 1 ? '' : 'disabled'}>↓</button><button data-rm class="danger" aria-label="刪掉第 ${i + 1} 題">✕</button></span></div>
      <textarea data-q rows="2" maxlength="400" placeholder="題目">${esc(x.q)}</textarea>
      ${x.o.map((o, k) => `<div class="tq-o ${x.a === k ? 'on' : ''}"><button data-a="${k}" aria-pressed="${x.a === k}" aria-label="設為正確答案">${x.a === k ? '✓' : 'ABCD'[k]}</button><input data-o="${k}" maxlength="120" value="${esc(o)}" placeholder="選項 ${'ABCD'[k]}"></div>`).join('')}
      <div class="row">${x.o.length < MAX_O ? '<button data-addo>＋ 選項</button>' : ''}<input data-ex maxlength="300" value="${esc(x.ex)}" placeholder="解析（可以不填，發星星後學生看得到）" style="flex:1;min-width:200px;"></div></div>`;
  }
  function editHtml() {
    const d = keep.draft || (keep.draft = newDraft());
    return `<div class="card"><div class="row"><button id="tqBack">← 測驗清單</button></div>
      <h2>① 貼上題目</h2>
      <textarea id="tqText" rows="6" placeholder="把題目整段貼在這裡，例如：
任務：尋找 10~29 的質數！
正確：11, 13, 17
錯誤：12, 14, 15
（一般考卷、表格也看得懂）">${esc(d.text || '')}</textarea>
      <div class="row"><button id="tqPaste" class="main">📋 從剪貼簿貼上</button><button id="tqParse">解析上面的文字</button></div>
      ${msgHtml()}
      <details ${d.qs.length ? '' : 'open'}><summary><b>還沒有題目？用出題工具或 AI 出題</b></summary>
      <div class="row"><input id="tqTip" maxlength="80" placeholder="主題和年級，例如：四年級自然 昆蟲" value="${esc(keep.tip)}" style="flex:1;min-width:220px;"><button id="tqCopyP">📋 複製出題指令</button></div>
      <div class="row"><input id="tqGem" type="url" placeholder="出題工具的網址（只要貼一次）" value="${esc(keep.gem)}" style="flex:1;min-width:220px;"><a class="tq-link" id="tqGemGo" target="_blank" rel="noopener" href="${esc(gemUrl())}" ${gemUrl() ? '' : 'hidden'}>打開出題工具 ↗</a></div>
      <p class="note">可以沿用<b>「阿集電腦教室」→「課堂桌遊題目生成器」</b>（打地鼠那一個），整段複製貼過來就好。要用別的 AI，就按「複製出題指令」。</p>
      </details></div>
      <div class="card"><h2>② 檢查題目（${d.qs.length}／${MAX_Q}）</h2>
      <div class="row"><label for="tqTitle">名稱</label><input id="tqTitle" maxlength="40" value="${esc(d.title)}" placeholder="例如：昆蟲小測驗" style="flex:1;min-width:180px;"></div>
      <div class="row"><b>每答對一題</b><button data-star="1" class="${d.star === 1 ? 'main' : ''}">1 ⭐</button><button data-star="2" class="${d.star === 2 ? 'main' : ''}">2 ⭐</button>
        <label class="ts-gift"><input type="checkbox" id="tqMix" ${d.mix ? 'checked' : ''}> 每個人的題目和選項順序不一樣</label></div>
      ${d.qs.map(qHtml).join('') || '<p class="note">貼上後，題目會出現在這裡。點選項左邊的字母可以改正確答案。</p>'}
      <div class="row">${d.qs.length < MAX_Q ? '<button id="tqAdd">＋ 自己加一題</button>' : ''}</div>
      <p class="warn" id="tqWarn">${esc(problems(d).join('；'))}</p>
      <div class="row"><button id="tqSave" ${dis()}>💾 先存起來</button><button id="tqStart" class="main" ${dis()}>▶ 開始測驗</button></div></div>`;
  }
  const gemUrl = () => (/^https:\/\/[^\s"'<>]+$/.test(keep.gem) ? keep.gem : '');
  function apply(text, quiet) {
    const d = keep.draft, r = window.PuppyQuizParse.parse(text);
    d.text = text;
    if (!r.qs.length) { msg = text.trim() ? '⚠️ 看不懂這段文字，找不到題目和選項。可以按「複製出題指令」給 AI，再貼一次。' : ''; store(); render(); return; }
    if (d.qs.length && !quiet && !confirm(`要用貼上的 ${r.qs.length} 題，換掉現在的 ${d.qs.length} 題嗎？`)) return;
    d.qs = r.qs.map(x => ({ q: x.q, o: x.o, a: x.a, ex: x.ex }));
    if (r.title && !d.title) d.title = r.title;
    msg = `✅ 解析出 ${r.qs.length} 題。${r.note.join(' ')}`;
    store(); render();
  }
  function bindEdit() {
    const d = keep.draft, soft = () => { store(); const w = $('tqWarn'); if (w) w.textContent = problems(d).join('；'); };
    $('tqBack').onclick = () => { go('list'); loadList(); };
    $('tqTip').oninput = e => { keep.tip = e.target.value; store(); };
    $('tqGem').onchange = e => { keep.gem = e.target.value.trim(); store(); $('tqGemGo').href = gemUrl(); $('tqGemGo').hidden = !gemUrl(); };
    $('tqCopyP').onclick = async () => { const t = prompt4Gem(); try { await navigator.clipboard.writeText(t); msg = '✅ 出題指令複製好了，貼給 AI 就可以。'; } catch (e) { d.text = t; msg = '這台不能自動複製，指令放在下面的框裡，請自己選取複製。'; } render(); };
    $('tqPaste').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { msg = '這台不能自動貼上，請在上面的框裡長按（或 Ctrl+V）貼上。'; render(); $('tqText').focus(); return; } apply(t); };
    $('tqText').addEventListener('paste', () => setTimeout(() => apply($('tqText').value), 30));
    $('tqText').oninput = e => { d.text = e.target.value; store(); };
    $('tqParse').onclick = () => apply($('tqText').value);
    $('tqTitle').oninput = e => { d.title = e.target.value; soft(); };
    $('tqMix').onchange = e => { d.mix = e.target.checked; soft(); };
    document.querySelectorAll('#paneQuiz [data-star]').forEach(b => b.onclick = () => { d.star = +b.dataset.star; store(); render(); });
    if ($('tqAdd')) $('tqAdd').onclick = () => { d.qs.push(blankQ()); store(); render(); const t = document.querySelectorAll('#paneQuiz [data-q]'); t[t.length - 1].focus(); };
    document.querySelectorAll('#paneQuiz .tq-q').forEach(box => {
      const i = +box.dataset.i, x = d.qs[i], on = (s, ev, f) => box.querySelectorAll(s).forEach(b => b.addEventListener(ev, () => f(b)));
      on('[data-q]', 'input', b => { x.q = b.value; soft(); });
      on('[data-ex]', 'input', b => { x.ex = b.value; soft(); });
      on('[data-o]', 'input', b => { x.o[+b.dataset.o] = b.value; soft(); });
      on('[data-a]', 'click', b => { x.a = +b.dataset.a; store(); render(); });
      on('[data-addo]', 'click', () => { x.o.push(''); store(); render(); });
      on('[data-rm]', 'click', () => { if (!x.q.trim() || confirm(`刪掉第 ${i + 1} 題？`)) { d.qs.splice(i, 1); store(); render(); } });
      on('[data-up]', 'click', () => { d.qs.splice(i - 1, 0, d.qs.splice(i, 1)[0]); store(); render(); });
      on('[data-down]', 'click', () => { d.qs.splice(i + 1, 0, d.qs.splice(i, 1)[0]); store(); render(); });
    });
    const check = () => { const p = problems(d); if (!d.qs.length) p.push('還沒有題目'); if (p.length) { msg = '⚠️ ' + p.join('；'); render(); window.scrollTo(0, 0); } return !p.length; };
    const saveIt = async () => { const r = await call('tqSave', { quiz: pack(d) }); if (r.ok) { d.id = r.quiz.id; store(); } else if (r.err === 'no_quiz') d.id = ''; return r; };
    $('tqSave').onclick = () => { if (check()) run('存檔中…', async () => { const r = await saveIt(); if (r.ok) { keep.draft = null; store(); msg = '✅ 存好了。電腦和手機都看得到。'; const l = await call('tqList'); if (l.ok) list = l.list; view = 'list'; } }); };
    $('tqStart').onclick = () => { if (check()) run('開始中…', async () => { const r = await saveIt(); if (!r.ok) return; const o = await call('tqSet', { id: r.quiz.id, st: 'open' }); if (!o.ok) return; keep.draft = null; store(); cur = o.quiz; rows = []; bonus = {}; msg = ''; view = 'run'; window.scrollTo(0, 0); tick(); }); };
  }

  // ── 進行中／結果 ──
  const joinUrl = () => new URL('./index.html', location.href).href.split(/[?#]/)[0] + '#quiz=' + cur.code;
  function qrSvg(t) { try { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } catch (e) { return ''; } }
  const bonusOf = x => (x.st ? x.bonus : bonus[x.sub] || 0);
  function runHtml() {
    const s = rows.slice().sort((a, b) => whoKey(a.who) - whoKey(b.who) || a.at - b.at), todo = s.filter(x => !x.st), paid = cur.st === 'paid';
    const sum = todo.reduce((t, x) => t + base(x) + bonusOf(x), 0);
    const rate = (cur.qs || []).map((q, i) => { const n = rows.filter(x => x.ans[i] === q.a).length, p = rows.length ? Math.round(100 * n / rows.length) : 0; return `<details class="tq-rate"><summary><span>第 ${i + 1} 題</span><i><u style="width:${p}%"></u></i><b>${p}%</b></summary><p>${esc(q.q)}<br>正確答案：<b>${esc(q.o[q.a])}</b>${q.ex ? `<br>${esc(q.ex)}` : ''}<br><small>${q.o.map((o, k) => `${esc(o)}：${rows.filter(x => x.ans[i] === k).length} 人`).join('｜')}</small></p></details>`; }).join('');
    const bad = s.filter((x, i) => /^\d/.test(x.who) && s.some((y, j) => j !== i && y.who === x.who)).length;
    return `<div class="card"><div class="row"><button id="tqBack">← 測驗清單</button><b>${esc(cur.title)}</b><span class="note">${cur.n} 題，每題 ${cur.star}⭐</span></div>
      ${cur.st === 'open' ? `<div class="tq-join"><div class="bigcode">${esc(cur.code)}</div><div class="tq-qr">${qrSvg(joinUrl())}</div></div>
        <p class="note">學生打開學習小伙伴 →「🌟 今天」→「📝 線上測驗」輸入號碼；手機、平板也可以掃 QR。<b>要先用同步碼登入</b>才能作答。</p>
        <div class="row"><b class="tq-count">已交卷 ${rows.length} 人</b><button id="tqClose" class="danger" ${dis()}>⏹ 結束作答</button><button id="tqNow" ${dis()}>🔄 現在更新</button></div>` : `<p class="tq-count">${ST[cur.st][0]}，共 ${rows.length} 人交卷</p>${cur.st === 'closed' ? `<div class="row"><button id="tqOpen" ${dis()}>▶ 再開放作答</button><button id="tqNow" ${dis()}>🔄 現在更新</button></div>` : `<div class="row"><button id="tqNow" ${dis()}>🔄 看誰領到了</button></div>`}`}
      ${msgHtml()}</div>
      <div class="card"><h2>⭐ 學生成績${paid ? '' : '與加送'}</h2>
      ${todo.length && !paid ? `<div class="row"><b>全部加送</b>${[0, 1, 2, 3, 5].map(n => `<button data-all="${n}">${n ? '+' + n : '清除'}</button>`).join('')}<button data-full>全對的 +2</button></div>` : ''}
      ${bad ? '<p class="warn">有人填了一樣的年班座號，請確認一下。</p>' : ''}
      <div class="tq-rows">${s.map(x => `<div class="tq-r ${x.right === x.n ? 'full' : ''}"><span class="tq-who">${esc(whoText(x.who))}</span><span>對 ${x.right}／${x.n}</span>
        ${x.st || paid ? `<span>加送 ${x.bonus}</span><b>${x.give}⭐</b><span class="note">${x.st === 'done' ? (x.give ? '✅ 已領取' : '—') : '📨 等學生打開網頁'}</span>` : `<span class="tq-step"><button data-b="-1" data-s="${esc(x.sub)}" aria-label="少送 1 顆">−</button><b>+${bonusOf(x)}</b><button data-b="1" data-s="${esc(x.sub)}" aria-label="多送 1 顆">＋</button></span><b>${base(x) + bonusOf(x)}⭐</b>`}</div>`).join('') || '<p class="note">還沒有人交卷。</p>'}</div>
      ${todo.length && !paid ? `<div class="row"><button id="tqAward" class="main tq-big" ${dis()}>🎁 一鍵發星星：${todo.length} 人，共 ${sum}⭐</button></div><p class="note">學生的網頁會自動領到；已經關掉的，下次打開、登入後就會收到。發送後不能再改。</p>` : ''}</div>
      ${rows.length ? `<div class="card"><h2>📊 每題答對率</h2>${rate}</div>` : ''}`;
  }
  function bindRun() {
    $('tqBack').onclick = () => { go('list'); loadList(); };
    const set = (st, t) => run(t, async () => { const r = await call('tqSet', { id: cur.id, st }); if (r.ok) { cur = r.quiz; msg = st === 'closed' ? '已經結束作答，可以調整加送、發星星了。' : ''; await poll(); } });
    if ($('tqClose')) $('tqClose').onclick = () => { if (confirm(`現在有 ${rows.length} 人交卷，要結束作答嗎？\n（正在交的 3 分鐘內還收得到）`)) set('closed', '結束中…'); };
    if ($('tqOpen')) $('tqOpen').onclick = () => set('open', '開放中…');
    if ($('tqNow')) $('tqNow').onclick = () => run('更新中…', async () => { msg = ''; await poll(); });
    document.querySelectorAll('#paneQuiz [data-b]').forEach(b => b.onclick = () => { const k = b.dataset.s; bonus[k] = Math.max(0, Math.min(BONUS_MAX, (bonus[k] || 0) + +b.dataset.b)); render(); });
    document.querySelectorAll('#paneQuiz [data-all]').forEach(b => b.onclick = () => { const n = +b.dataset.all; rows.forEach(x => { bonus[x.sub] = n ? Math.min(BONUS_MAX, (bonus[x.sub] || 0) + n) : 0; }); render(); });
    const f = document.querySelector('#paneQuiz [data-full]'); if (f) f.onclick = () => { rows.forEach(x => { if (x.right === x.n) bonus[x.sub] = Math.min(BONUS_MAX, (bonus[x.sub] || 0) + 2); }); render(); };
    if ($('tqAward')) $('tqAward').onclick = () => {
      if (!confirm(`要把星星發給 ${rows.filter(x => !x.st).length} 位學生嗎？發送後不能再改${cur.st === 'open' ? '，測驗也會結束' : ''}。`)) return;
      run('發送中…', async () => {
        const b = {}; rows.forEach(x => { if (bonus[x.sub]) b[x.sub] = bonus[x.sub]; });
        const r = await call('tqAward', { id: cur.id, bonus: b });
        if (r.ok) { cur = Object.assign(cur, { st: 'paid' }); await poll(); msg = r.n ? `🎉 發出去了！${r.n} 人，共 ${r.total}⭐。` : '星星之前就發過了，沒有重複發。'; }
      });
    };
  }
  async function poll() {
    if (!cur) return;
    const id = cur.id, r = await call('tqResult', { id, full: !cur.qs });
    if (!r.ok || !cur || cur.id !== id) return;
    rows = r.list; if (r.quiz.qs) cur = r.quiz; else cur.st = r.quiz.st;
    if (/^📶/.test(msg)) msg = '';
  }
  // 進行中：每 6 秒自動更新交卷名單（看得到這一頁時才更新；正在按按鈕時先不更新）
  function tick() {
    clearTimeout(timer);
    if (!shown || view !== 'run' || !cur || cur.st !== 'open') return;
    timer = setTimeout(async () => { if (!busy && !document.hidden) { const n = rows.length, st = cur.st; await poll(); if (!busy && view === 'run' && (rows.length !== n || cur.st !== st || msg)) render(); } tick(); }, POLL);
  }
  window.PuppyTeacherQuiz = {
    show(on) { shown = on; if (on) { render(); if (ready() && !list && view === 'list' && !TEST) loadList(); } tick(); },
    _t: { set post(f) { post = f; }, get s() { return { view, list, cur, rows, bonus, msg, keep, busy }; }, apply, pack, problems, newDraft, go, openQuiz, poll, loadList, reset() { keep = { draft: null, gem: '', tip: '' }; view = 'list'; list = null; cur = null; rows = []; bonus = {}; msg = ''; store(); } }
  };
})();
