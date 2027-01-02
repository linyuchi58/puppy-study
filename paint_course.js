// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 💻 電腦教室分頁（v3.80.0；v3.82.0 成績單存 PDF、工具列一排；v3.83.0 檢定記每一題得分／秒數，雲端試算表看得到）
// v3.104.0（老師 12-26）：首頁分成 🎨 小畫家、⌨️ 打字練習 兩類；打字的按鈕由 typing.js 的 cards() 提供，按下去走 api.goTyping()
// 分頁首頁 → 🎨 小畫家魔法學院（10 章地圖）→ 闖關（汪汪一步一步帶，做到就自動打勾）
//          → 🖼️ 自由畫布（不用闖關，可以下載成圖片）
// 獎勵：每一關第一次完成 +4 經驗值 +2⭐（綜合挑戰 +8 經驗值 +4⭐；v3.157.0 加倍）；有跳過步驟的那一次沒有星星；之後每天第一次 +2 經驗值。
// v3.84.0：檢定改 30 分鐘；通過超過 42 關（43 關以上）送一次「不限次數、夾到為止」的夾娃娃機，每個帳號只送一次（記在 state.claw.pg）
// v3.111.0（老師 12-28）：檢定可以點題號自由換題（跳過的可以回來做）；按離開、換分頁、關網頁、時間到都自動交卷存檔（how=leave）；
//   作答中把進度存在 paintc.exam.live，當機或沒交卷就關掉，下次打開補交一筆；開始前班級座號和上次不同會提醒；歷次紀錄顯示當時填的班級座號姓名。
// 紀錄：state.paintc = { days: { 日期: { 關卡: 次數 } }, done: { 關卡: 次數 }, star: { 關卡: 1 } }
(function () {
  'use strict';
  const P = window.PuppyPaint; if (!P) return;
  const U = P.util, esc = U.esc;
  const PRAISE = ['做得好！', '太棒了！', '完全正確！', '好厲害！', '你是小畫家！', '漂亮！', '一次就成功！', '汪汪給你拍拍手！'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  let host = null, api = null, view = 'hub', studio = null, cur = null, keyBound = false, visible = false;

  // ── 存檔、獎勵 ──
  function data() {
    const st = api.getState();
    if (!st.paintc || typeof st.paintc !== 'object' || Array.isArray(st.paintc)) st.paintc = {};
    const m = st.paintc;
    ['days', 'done', 'star'].forEach(k => { if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {}; });
    if (!m.exam || typeof m.exam !== 'object' || Array.isArray(m.exam)) m.exam = {};
    if (!Array.isArray(m.exam.hist)) m.exam.hist = [];
    return m;
  }
  function today() { const m = data(), d = U.todayStr(); if (!m.days[d] || typeof m.days[d] !== 'object') m.days[d] = {}; Object.keys(m.days).sort().slice(0, -30).forEach(k => { delete m.days[k]; }); return m.days[d]; }
  function reward(L, skipped) {
    const m = data(), d = today(), n = +d[L.id] || 0, before = +m.done[L.id] || 0, proj = L.ch === 10;
    d[L.id] = n + 1; m.done[L.id] = before + 1;
    let xp = 0, stars = 0, note;
    if (!m.star[L.id] && !skipped) { xp = proj ? 8 : 4; stars = proj ? 4 : 2; m.star[L.id] = 1; note = `第一次完成：+${xp} 經驗值、+${stars}⭐`; }
    else if (!n) { xp = 2; note = skipped && !m.star[L.id] ? '有跳過的步驟，這次只有 +2 經驗值。全部自己完成就有星星喔！' : '今天第一次再練習：+2 經驗值'; }
    else note = '再練一次，越畫越熟練了！';
    api.save();
    if (xp || stars) api.award(xp, stars, 'computer', `小畫家魔法學院：${L.title}`, `電腦教室／小畫家魔法學院／${L.title}`);
    try { if (window.PuppyPlaytime && !before) window.PuppyPlaytime.earn('paint:' + L.id, `小畫家：${L.title}`, { gr: 5 }); } catch (e) { /* 忽略 */ }
    return { xp, stars, note, claw: clawCheck() };
  }
  // ── v3.84.0：通過超過 42 關送夾娃娃機（只送一次；夾娃娃機那邊記著送過了，雲端同步也不會重送） ──
  const CLAW_NEED = 43;
  const passed = () => { const m = data(); return P.LESSONS.filter(l => m.done[l.id]).length; };
  function clawCheck() {
    const C = window.PuppyClaw;
    if (!C || !C.paintGive || passed() < CLAW_NEED) return false;
    try { return C.paintGive(); } catch (e) { return false; }
  }
  function clawHtml() {
    const C = window.PuppyClaw; if (!C || !C.paintOn) return '';
    if (C.paintOn()) return C.bannerHtml(false);
    const n = passed(), d = (api.getState().claw || {});
    if (+d.pg > 0) return `<p class="pc-note">🕹️ 小畫家魔法學院送的夾娃娃機已經夾到囉！（每人只送一次）</p>`;
    return `<p class="pc-note">🕹️ 通過超過 42 關（${CLAW_NEED} 關以上），送你一次夾娃娃機，不限次數夾到中為止！目前通過 <b>${n}</b> 關${n < CLAW_NEED ? `，還差 ${CLAW_NEED - n} 關` : ''}。</p>`;
  }

  // ── v3.89.0：全螢幕 ──
  // 瀏覽器內建的確認視窗（confirm／alert）一跳出來就會離開全螢幕，所以電腦教室一律用自己畫的 ask()。
  // 進入魔法學院、關卡、檢定、自由畫布時自動變全螢幕；學生自己按左上角「⤡ 縮小」就尊重他，v3.105.0 起重新打開網頁才恢復（PuppyShell.off）。
  // iPad／iPhone 不自動（iPad 的 Safari 全螢幕時手指往下滑會離開，畫圖常常往下畫）；從主畫面打開的本來就是全螢幕。
  const FS = {
    off: false,
    on: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
    can() {
      const de = document.documentElement, n = navigator;
      if (/iP(hone|ad|od)/.test(n.userAgent) || (/Mac/.test(n.platform || '') && n.maxTouchPoints > 1)) return false;
      if (n.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)) return false;
      return !!(de.requestFullscreen || de.webkitRequestFullscreen);
    },
    // 按 Esc（取消多邊形、結束文字）不要順便離開全螢幕；Chrome／Edge 要「按住」Esc 才會離開
    lock() { try { if (FS.on() && navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); } catch (e) { /* 忽略 */ } },
    unlock() { try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { /* 忽略 */ } },
    enter() {   // 一定要在按按鈕的時候呼叫，瀏覽器才會答應
      if (FS.on()) { FS.lock(); return; }
      if (FS.off || window.PuppyShell.off || !FS.can()) return;
      const de = document.documentElement;
      try { const r = (de.requestFullscreen || de.webkitRequestFullscreen).call(de); if (r && r.then) r.then(FS.lock).catch(() => {}); } catch (e) { /* 瀏覽器不讓：就不動 */ }
    }
  };
  // 全螢幕畫圖時（關卡、檢定、自由畫布）把最下面的分頁按鈕收起來，畫布才會大；回到地圖或離開全螢幕就回來
  const syncFull = () => document.body.classList.toggle('pc-full', visible && FS.on() && (['lesson', 'exam', 'free'].includes(view) || (view === 'scratch' && !!SC() && SC().inLesson())));
  function onFsChange() { syncFull(); if (visible && studio && host && host.isConnected) setTimeout(() => layout(true, true), 60); }
  function ask(msg, yes, opt) {
    opt = opt || {};
    const old = document.getElementById('pcAsk'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'pcAsk'; d.className = 'pc-ask';
    d.innerHTML = `<div class="pc-askbox" role="alertdialog" aria-modal="true"><div class="pc-askico">🐶</div><p>${esc(msg)}</p><div class="pc-askbtns">${opt.only ? '' : `<button class="btn btn-soft" data-a="n">${esc(opt.no || '取消')}</button>`}<button class="btn btn-orange" data-a="y">${esc(opt.ok || '確定')}</button></div></div>`;
    const close = ok => { d.remove(); document.removeEventListener('keydown', key, true); if (ok && yes) yes(); };
    // 視窗開著時鍵盤不會傳到畫布；Esc＝取消，Enter 按目前選到的按鈕
    const key = ev => { if (!d.isConnected) { document.removeEventListener('keydown', key, true); return; } if (ev.key === 'Escape') { ev.preventDefault(); close(false); } ev.stopPropagation(); };
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) close(b.dataset.a === 'y'); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(d); d.querySelector('[data-a="y"]').focus();
  }

  // ── 畫面 ──
  function typingHtml() {
    const T = window.PuppyTyping; if (!T || !T.cards || !api.goTyping) return '';
    return `<section class="pc-cat pc-cat-ty" id="pcCatType"><h3 class="pc-cath">⌨️ 打字練習</h3><div class="pc-cards">${T.cards().map(c => `<button class="pc-card pc-ty" data-ty="${c.k}"><span class="pc-ci">${c.ico}</span><b>${esc(c.name)}</b><small>${esc(c.desc)}</small><span class="pc-prog">${esc(c.prog)}</span></button>`).join('')}</div>
      <p class="pc-note">💡 打字練習要用真的鍵盤。用平板的話，請先接上鍵盤。</p></section>`;
  }
  // v3.118.0：🧩 Scratch 積木教室（scratch_course.js），畫面掛在這個分頁裡
  const SC = () => window.PuppyScratch && window.PuppyScratch.course;
  const scHooks = () => ({ api, ask, fs: () => FS.enter(), sync: syncFull, shown: () => visible && view === 'scratch' && !!host && host.isConnected, back: () => { view = 'hub'; render(); } });
  function hubHtml() {
    const m = data(), done = P.LESSONS.filter(l => m.done[l.id]).length;
    return `<div class="card-box pc-root">
      <div class="pc-hero"><div class="pc-hero-ico">💻</div><div><h2>電腦教室</h2><p>在網頁上就能練習電腦軟體！跟著汪汪老師一步一步學，做到就自動打勾。</p></div></div>
      <section class="pc-cat" id="pcCatPaint"><h3 class="pc-cath">🎨 小畫家</h3><div class="pc-cards">
        <button class="pc-card pc-c1" data-go="map"><span class="pc-ci">🎨</span><b>小畫家魔法學院</b><small>模擬 Windows 11 小畫家：筆刷、填色、形狀、多邊形、曲線、選取、文字、圖層……10 章闖關，最後畫出完整作品！</small><span class="pc-prog">已完成 ${done}／${P.LESSONS.length} 關</span></button>
        <button class="pc-card pc-c3" data-go="examIntro"><span class="pc-ci">🎓</span><b>小畫家能力檢定</b><small>${P.EXAM ? P.EXAM.minutes : 30} 分鐘、${P.EXAM ? P.EXAM.tasks.length : 24} 題、滿分 100 分。程式依照實際操作自動評分，最後有成績單。</small><span class="pc-prog">${examBestTxt()}</span></button>
        <button class="pc-card pc-c2" data-go="free"><span class="pc-ci">🖼️</span><b>自由畫布</b><small>不用闖關，想畫什麼就畫什麼，畫好可以下載成圖片。</small><span class="pc-prog">隨時都可以畫</span></button>
      </div>
      ${clawHtml()}</section>
      ${SC() ? SC().hubHtml(api) : ''}
      ${typingHtml()}
      <p class="pc-note">🎨 這裡的小畫家長得跟 Windows 11 的小畫家很像，在這裡學會了，到學校電腦上也會用！<br>🖥️ 進去以後會自動變成全螢幕；想變回來，按左上角的「⤡ 縮小」。</p>
    </div>`;
  }
  function mapHtml() {
    const m = data();
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-go="hub">← 電腦教室</button><h2>🎨 小畫家魔法學院</h2></div>
      <p class="section-sub">建議照順序闖關，每一章都會用到前面學過的技巧。綠色 ✔＝完成過，⭐＝拿到星星。</p>
      ${clawHtml()}
      <div class="pc-map">${P.CHAPTERS.map(c => {
        const ls = P.LESSONS.filter(l => l.ch === c.n), dn = ls.filter(l => m.done[l.id]).length;
        return `<section class="pc-ch" style="--chc:${c.color}"><div class="pc-chh"><span class="pc-chi">${c.icon}</span><div><b>第 ${c.n} 章　${esc(c.name)}</b><small>${esc(c.desc)}</small></div><span class="pc-chp">${dn}／${ls.length}</span></div>
          <div class="pc-ls">${ls.map(l => `<button class="pc-l${m.done[l.id] ? ' done' : ''}" data-l="${l.id}"><span class="pc-li">${l.icon}</span><span class="pc-lt">${esc(l.title)}<small>${esc(l.goal)}</small></span>${m.star[l.id] ? '<span class="pc-ls-star">⭐</span>' : m.done[l.id] ? '<span class="pc-ls-ok">✔</span>' : ''}</button>`).join('')}</div></section>`;
      }).join('')}</div>
      <button class="pc-examcard" data-go="examIntro"><span class="pc-ci">🎓</span><span><b>最後關卡：小畫家能力檢定</b><small>學完以後來挑戰！${P.EXAM ? P.EXAM.minutes : 30} 分鐘、滿分 100 分，第一次檢定可以拿到「分數÷10」顆星星。</small></span><span class="pc-prog">${examBestTxt()}</span></button></div>`;
  }
  function examBestTxt() { const e = data().exam; return e.hist.length ? `最高 ${e.best || 0} 分・測過 ${e.hist.length} 次` : '還沒測驗過'; }
  function lessonHtml(L) {
    const ch = P.CHAPTERS.find(c => c.n === L.ch);
    return `<div class="card-box pc-root pc-play"><div class="pc-top"><button class="btn btn-soft" data-go="map">← 地圖</button><h2>${L.icon} ${esc(L.title)}</h2><span class="pc-chtag" style="background:${ch.color}">第 ${L.ch} 章　${esc(ch.name)}</span><span class="pc-dots" id="pcDots"></span></div>
      <div class="pc-guide" id="pcGuide"></div>
      <div class="pc-studio" id="pcStudio"></div></div>`;
  }
  function freeHtml() {
    return `<div class="card-box pc-root pc-play"><div class="pc-top"><button class="btn btn-soft" data-go="hub">← 電腦教室</button><h2>🖼️ 自由畫布</h2>
      <span class="pc-grow"></span><button class="btn btn-soft" id="pcNew">🆕 新的畫布</button><button class="btn btn-orange" id="pcSave">💾 下載圖片</button></div>
      <div class="pc-studio" id="pcStudio"></div></div>`;
  }

  function render() {
    if (!host) return;
    addStyle(); syncFull();
    if (studio && view !== 'lesson' && view !== 'free') studio = null;
    if (view !== 'exam' && X && !X.finished) { clearInterval(X.timer); X = null; }
    if (view === 'scratch') { if (SC()) { SC().render(host, scHooks()); return; } view = 'hub'; }
    if (view === 'hub' || view === 'map') clawCheck();   // v3.84.0：更新前就已經通過 43 關的學生，打開也會補送一次
    host.innerHTML = view === 'map' ? mapHtml() : view === 'lesson' && cur ? lessonHtml(cur.L) : view === 'free' ? freeHtml() : view === 'examIntro' ? examIntroHtml() : view === 'exam' && X ? examHtml() : view === 'examResult' && X ? examResultHtml() : hubHtml();
    host.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
      const go = () => { if (b.dataset.go !== 'hub') FS.enter(); view = b.dataset.go; cur = null; render(); };
      if (b.dataset.go === 'map' && view === 'lesson' && cur && cur.i > 0 && !cur.finished) { const c0 = cur; ask('要離開這一關嗎？（進度不會保留）', () => { if (cur === c0) go(); }, { ok: '離開', no: '繼續畫' }); return; }
      if (view === 'exam' && X && !X.finished) { const x0 = X; ask('檢定還沒結束！離開的話這次檢定不算成績，確定要離開嗎？', () => { if (X === x0 && !X.finished) go(); }, { ok: '離開', no: '繼續檢定' }); return; }
      go(); }));
    host.querySelectorAll('[data-goexam]').forEach(b => b.addEventListener('click', () => { FS.enter(); P.openExam('scr'); }));
    host.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { FS.enter(); startLesson(b.dataset.l); }));
    host.querySelectorAll('[data-ty]').forEach(b => b.addEventListener('click', () => api.goTyping(b.dataset.ty)));
    if (view === 'free') mountFree();
    if (view === 'lesson' && cur) mountLesson();
    if (view === 'examIntro') bindIntro();
    if (view === 'exam' && X) mountExam();
    if (view === 'examResult' && X) bindResult();
  }

  // ══════════════ 🎓 小畫家能力檢定 ══════════════
  const EX = () => window.PuppyExams, guest = () => !!EX() && !EX().signedIn();   // v3.136.0：沒登入也能考，成績由 exam_send.js 送出去
  let X = null;   // { i, t0, end, got:[], C, timer, finished, res }
  const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function whoTxt() {
    if (guest()) return '';                                  // 沒登入：電腦可能是大家共用的，不要帶出上一位的名字
    const e = data().exam, st = api.getState(), w = st.typing && st.typing.who;
    return e.who || (w && w.g ? `${w.g} 年 ${w.c} 班 ${w.s} 號` : '');
  }
  // v3.89.0：年級、班級一定要用選的，姓名一定要打（老師 12-22）。v3.89.1 加座號（1～45，也要用選的）。存成一句「5年3班12號 王小明」，雲端試算表的「座號姓名」欄照舊，不用改 Code.gs。
  const CLS_MAX = 20, SEAT_MAX = 45;
  function parseWho(w) {
    const m = /^\s*([1-6])\s*年\s*(\d{1,2})\s*班\s*(?:(\d{1,2})\s*號)?\s*(.*)$/.exec(String(w || ''));
    if (!m || +m[2] < 1 || +m[2] > CLS_MAX) return { g: 0, c: 0, s: 0, n: '' };
    return { g: +m[1], c: +m[2], s: +m[3] >= 1 && +m[3] <= SEAT_MAX ? +m[3] : 0, n: m[4].trim() };
  }
  const makeWho = v => `${v.g}年${v.c}班${v.s}號 ${v.n}`.slice(0, 20);
  // 還沒填的項目：[欄位代號, 名稱]
  function whoMissing(v) {
    const m = [];
    if (!(v.g >= 1 && v.g <= 6)) m.push(['pcG', '年級']);
    if (!(v.c >= 1 && v.c <= CLS_MAX)) m.push(['pcC', '班級']);
    if (!(v.s >= 1 && v.s <= SEAT_MAX)) m.push(['pcS', '座號']);
    if (!/[^\d\s\p{P}\p{S}]/u.test(v.n)) m.push(['pcName', '姓名']);
    return m;
  }
  const selHtml = (id, label, max, val, unit) => `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${Array.from({ length: max }, (_, i) => `<option value="${i + 1}"${val === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> ${unit}`;
  const whoHtml = w => `<div class="pc-who"><b>✍️ 先填好才能開始（會印在成績單上）</b><div class="pc-whorow"><label>${selHtml('pcG', '選年級', 6, w.g, '年')}</label><label>${selHtml('pcC', '選班級', CLS_MAX, w.c, '班')}</label><label>${selHtml('pcS', '選座號', SEAT_MAX, w.s, '號')}</label><label>姓名 <input id="pcName" maxlength="10" autocomplete="off" value="${esc(w.n)}" placeholder="輸入姓名"></label></div><div class="pc-whotip" id="pcWhoTip" role="alert"></div>${guest() ? guestNote() : ''}<div class="pc-whotip" id="pcWhoIp" style="color:inherit"></div></div>`;
  function bindIntro() {
    bindWho(host, () => { const e = data().exam, h = e.hist; return (h.length && h[h.length - 1].who) || e.who || ''; }, nw => { if (!guest()) { data().exam.who = nw; api.save(); } FS.enter(); startExam(nw); });
  }
  // 各種檢定共用：填年級、班級、座號、姓名，都填好才能按開始（#pcExamGo）。prevWho() 這個帳號上次填的；ok(班級座號姓名)
  function bindWho(root, prevWho, ok) {
    const q = id => root.querySelector('#' + id), go = q('pcExamGo'); if (!go) return;
    const read = () => ({ g: +q('pcG').value, c: +q('pcC').value, s: +q('pcS').value, n: q('pcName').value.replace(/\s+/g, ' ').trim() });
    const check = show => {
      const v = read(), miss = whoMissing(v), t = q('pcWhoTip');
      go.classList.toggle('pc-off', miss.length > 0);
      if (!miss.length) t.textContent = ''; else if (show) t.textContent = `還沒填：${miss.map(x => x[1]).join('、')}，填好才能開始檢定喔！`;
      return miss.length ? null : v;
    };
    ['pcG', 'pcC', 'pcS'].forEach(id => q(id).addEventListener('change', () => check(false))); q('pcName').addEventListener('input', () => check(false));
    check(false);
    // 電腦教室設定過的電腦：直接寫出會記哪個 IP（學生知道、老師也能用來檢查設定有沒有成功）；讀不到就不顯示
    if (EX()) EX().readIp().then(ip => { const t = root.querySelector('#pcWhoIp'); if (ip && t) t.textContent = `🖥️ 這台電腦的內部 IP 是 ${ip}，會和成績一起記給老師。`; });
    go.addEventListener('click', () => {
      const v = check(true); if (!v) { q(whoMissing(read())[0][0]).focus(); return; }
      const nw = makeWho(v), prev = guest() ? '' : prevWho(), begin = () => ok(nw);
      // v3.111.0：同一個帳號和上次填的班級座號姓名不一樣 → 先確認，避免填錯（老師 12-28）
      if (prev && prev.replace(/\s+/g, '') !== nw.replace(/\s+/g, '')) { ask(`這個帳號上次檢定填的是「${prev}」，這次是「${nw}」。確定沒有填錯嗎？`, begin, { ok: '沒錯，開始檢定', no: '我再看一下' }); return; }
      begin();
    });
  }
  function examIntroHtml() {
    const E = P.EXAM, e = data().exam, w = parseWho(whoTxt());
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-go="map">← 魔法學院</button><h2>🎓 小畫家能力檢定</h2></div>
      <div class="pc-exintro">
        <div class="pc-exrule"><b>📋 檢定規則</b><ul>
          <li>⏰ 時間 <b>${E.minutes} 分鐘</b>，共 <b>${E.tasks.length} 題</b>，滿分 <b>100 分</b>。時間到會自動交卷。</li>
          <li>📝 每一題都看你<b>實際的操作</b>自動判定，做到就得分（不看畫得美不美）。</li>
          <li>🚫 檢定時<b>不會有按鈕發光提示</b>，要自己找工具。不會的題目可以先做別題，<b>點上面的題號</b>就能回來做；交卷時還沒做完的才是 0 分。</li>
          <li>🎨 最後一題是<b>組合創作</b>，看你用了哪些技巧。</li>
          <li>⭐ <b>第一次</b>完成檢定，可以拿到 <b>分數÷10</b> 顆星星（例如 87 分＝8 顆）。之後可以再測很多次練習，但<b>不會再加星星</b>。${e.starGiven ? `<br><span class="pc-warn">你已經用過「第一次檢定」的星星機會了（第一次 ${e.starScore || 0} 分），這次只會記錄分數。</span>` : ''}</li>
          <li>🚪 中途離開（按離開、換到別的分頁、關掉網頁）或時間到，都會<b>自動交卷存檔</b>，已經做完的題目照樣算分。</li>
        </ul></div>
        <div class="pc-excats">${E.cats.map(([k, n, p]) => `<div><span>${n}</span><b>${p} 分</b></div>`).join('')}</div>
        ${whoHtml(w)}
        <button class="btn btn-orange pc-exgo" id="pcExamGo">🚀 開始檢定（計時 ${E.minutes} 分鐘）</button>
        ${historyHtml()}
      </div></div>`;
  }
  const guestNote = () => EX().note();   // v3.143.0：說明和「只顯示在螢幕」都在 exam_send.js
  function historyHtml() {
    const h = data().exam.hist; if (!h.length) return '';
    return `<details class="pc-hist"><summary>📚 歷次檢定紀錄（${h.length} 次）</summary><table><tr><th>日期時間</th><th>當時填的班級座號姓名</th><th>分數</th><th>用時</th><th>完成題數</th><th>星星</th></tr>
      ${h.slice().reverse().map(r => `<tr><td>${esc(r.d)}</td><td>${esc((EX() ? EX().showWho(r.who) : r.who) || '—')}</td><td><b>${r.score}</b>${r.how === 'leave' ? '<small class="pc-leave">中途離開</small>' : ''}</td><td>${fmtT(r.sec)}</td><td>${r.ok}／${r.n}</td><td>${r.stars ? '⭐' + r.stars : '—'}</td></tr>`).join('')}</table></details>`;
  }
  function startExam(who) {
    const E = P.EXAM;
    clearInterval(X && X.timer);
    X = { i: 0, t0: Date.now(), end: Date.now() + E.minutes * 60000, got: E.tasks.map(() => null), C: {}, Cs: {}, freePng: '', finished: false, taskT: [], qt: E.tasks.map(() => 0), qk: [], who: (who || whoTxt()).slice(0, 20) };
    if (EX()) EX().readIp();
    saveLive();
    view = 'exam'; render();
  }
  function examHtml() {
    return `<div class="card-box pc-root pc-play pc-exam"><div class="pc-top"><button class="btn btn-soft" id="pcLeave">✖ 離開</button><h2>🎓 小畫家能力檢定</h2>
      <span class="pc-timer" id="pcTimer">⏰ --:--</span><span class="pc-qdots" id="pcDots" role="group" aria-label="題號（點一下換題）"></span><button class="btn btn-soft" id="pcEarly">📤 提早交卷</button></div>
      <div class="pc-guide" id="pcGuide"></div><div class="pc-studio" id="pcStudio"></div></div>`;
  }
  function mountExam() {
    makeStudio();
    studio.on(ev => onExamEvent(ev));
    host.querySelector('#pcEarly').addEventListener('click', () => { const x0 = X; ask(`確定要現在交卷嗎？${leftTxt()}還沒做的題目都是 0 分。`, () => { if (X === x0) finishExam('early'); }, { ok: '交卷', no: '繼續作答' }); });
    // v3.111.0：離開＝交卷（已做完的照樣算分），不會再整個作廢
    host.querySelector('#pcLeave').addEventListener('click', () => { const x0 = X; ask(`要交卷離開嗎？${leftTxt()}已經做完的題目會存成一次成績（中途離開）。`, () => { if (X === x0) finishExam('leave'); }, { ok: '交卷離開', no: '繼續作答' }); });
    // 點題號換題：只能換到還沒做完的題目
    host.querySelector('#pcDots').addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (b) goTask(+b.dataset.k); });
    clearInterval(X.timer); X.timer = setInterval(tick, 500); tick();
    loadTask(X.i);
  }
  function tick() {
    if (!X || X.finished) return;
    const left = Math.max(0, (X.end - Date.now()) / 1000), el = host && host.querySelector('#pcTimer');
    if (el) { el.textContent = '⏰ ' + fmtT(Math.ceil(left)); el.classList.toggle('low', left <= 180); }
    if (left <= 0) finishExam('time');
  }
  function loadTask(i) {
    const T = P.EXAM.tasks[i]; X.i = i; X.C = T.free ? (X.Cs[i] || {}) : {}; X.taskT[i] = Date.now();
    studio.commitAll(); studio.reset(800, 500); studio.defaults();
    if (T.start) { const g = studio.ctx(); g.save(); T.start(g); g.restore(); studio.redraw(); }
    // 回到創作題：把剛才畫的畫面貼回來（已經達成的技巧也保留在 X.Cs）
    if (T.free && X.freePng) { const im = new Image(), x0 = X; im.onload = () => { if (X === x0 && !X.finished && X.i === i) { studio.ctx().drawImage(im, 0, 0); studio.redraw(); } }; im.src = X.freePng; }
    studio.setGuides(T.guides || []); studio.highlight([]);
    paintExam();
    layout(false);
  }
  function paintExam(flash) {
    const box = host && host.querySelector('#pcGuide'); if (!box || !X) return;
    const E = P.EXAM, T = E.tasks[X.i], cat = E.cats.find(c => c[0] === T.cat);
    const dots = host.querySelector('#pcDots');
    if (dots) dots.innerHTML = E.tasks.map((_, k) => { const done = X.got[k] != null, sk = !done && X.qk.includes(k);
      return `<button type="button" class="${done ? 'ok' : k === X.i ? 'now' : sk ? 'sk' : ''}"${done ? ' disabled' : ` data-k="${k}"`} title="第 ${k + 1} 題${done ? '（做完了）' : sk ? '（先跳過，還沒做）' : ''}">${k + 1}</button>`; }).join('');
    const items = T.free ? `<div class="pc-items">${T.items.map(([n, f]) => `<span class="${f(X.C) ? 'on' : ''}">${f(X.C) ? '✅' : '⬜'} ${esc(n)}</span>`).join('')}</div>` : '';
    box.innerHTML = `<div class="pc-dog">🎓</div><div class="pc-bubble"><div class="pc-stepn">第 ${X.i + 1}／${E.tasks.length} 題　${cat ? cat[1] : ''}　（${T.pts} 分）</div><div class="pc-say">${P.icoText(T.say)}</div>${items}
      ${flash ? `<div class="pc-extra ok">${flash}</div>` : ''}
      <div class="pc-acts">${T.free ? '<button class="btn btn-orange" id="pcSubmit">✅ 交卷</button>' : '<button class="btn btn-soft" id="pcSkipQ">⏭️ 先做別題（之後可以點題號回來）</button>'}</div></div>`;
    const sk = box.querySelector('#pcSkipQ'); if (sk) sk.addEventListener('click', () => {
      const j = nextOpen(X.i); if (j < 0) { paintExam('只剩這一題還沒做囉！'); return; }
      if (!X.qk.includes(X.i)) X.qk.push(X.i); goTask(j);
    });
    const sb = box.querySelector('#pcSubmit'); if (sb) sb.addEventListener('click', () => { const x0 = X; ask(`確定交卷嗎？${leftTxt(true)}`, () => { if (X === x0) finishExam('submit'); }, { ok: '交卷', no: '再畫一下' }); });
  }
  function onExamEvent(ev) {
    if (!X || X.finished) return;
    const T = P.EXAM.tasks[X.i]; if (!T || X.got[X.i] != null) return;
    if (T.free) { T.collect(ev, X.C); paintExam(); return; }
    let ok = false; try { ok = !!T.check(ev, studio, X.C); } catch (e) { console.error(e); }
    if (ok) { X.got[X.i] = T.pts; saveLive(); paintExam('✔ 完成！'); const i0 = X.i; setTimeout(() => { if (X && !X.finished && X.i === i0) nextTask(); }, 700); }
  }
  // v3.111.0：自由換題。下一題＝往後找第一個還沒做完的（到最後再從頭找），都做完就交卷
  function nextOpen(from) { const n = P.EXAM.tasks.length; for (let d = 1; d < n; d++) { const j = (from + d) % n; if (X.got[j] == null) return j; } return -1; }
  function leftTxt(skipFree) { const n = X.got.filter((g, k) => g == null && !(skipFree && P.EXAM.tasks[k].free)).length; return n ? `還有 ${n} 題沒做完，` : ''; }
  function keepFree() { const T = P.EXAM.tasks[X.i]; if (T && T.free) { X.Cs[X.i] = X.C; try { X.freePng = studio.toDataURL(); } catch (e) { /* 忽略 */ } } }
  function goTask(k) {
    if (!X || X.finished || k === X.i || !(k >= 0 && k < P.EXAM.tasks.length) || X.got[k] != null) return;
    leaveTask(); keepFree(); loadTask(k); saveLive();
  }
  // 作答中的進度存在學生存檔裡（當機、沒交卷就關掉時，下次打開補交一筆）。dev：哪一台裝置在考，別台不會搶著補交
  const DEV_KEY = 'puppyStudy.paintDev';
  function devId() { try { let v = localStorage.getItem(DEV_KEY); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem(DEV_KEY, v); } return v; } catch (e) { return 'x'; } }
  function saveLive() {
    if (!X || X.finished) return;
    const q = X.qt.slice(), t = X.taskT[X.i]; if (t) q[X.i] += (Date.now() - t) / 1000;
    data().exam.live = { t0: X.t0, end: X.end, at: Date.now(), got: X.got.slice(), qt: q.map(Math.round), qk: X.qk.slice(), cs: JSON.parse(JSON.stringify(X.Cs[X.i] || X.C || {})), fi: X.i, who: X.who, dev: devId() };
    api.save();
  }
  function recoverLive() {
    if (!api) return;
    const e = data().exam, L = e.live; if (!L || typeof L !== 'object') return;
    if (X && !X.finished && X.t0 === L.t0) return;                                   // 這台正在考的就是這一份
    if (!(+L.t0 > (+e.liveDone || 0))) { delete e.live; api.save(); return; }          // 已經交過卷（別台合併回來的舊進度）
    if (L.dev !== devId() && Date.now() < +L.end) return;                               // 別台正在考，時間還沒到：不要搶
    const E = P.EXAM, got = E.tasks.map((T, k) => { const g = Array.isArray(L.got) ? L.got[k] : null; return g == null ? (T.free && L.cs ? scoreFree(T, L.cs) : 0) : +g || 0; });
    const qt = E.tasks.map((_, k) => Math.round(+((L.qt || [])[k]) || 0));
    const sec = Math.min(E.minutes * 60, Math.max(0, Math.round((Math.min(+L.at || L.t0, +L.end || Infinity) - L.t0) / 1000)));
    const rec = pushRecord(got, qt, (L.qk || []).filter(k => !(got[k] > 0)), sec, 'leave', String(L.who || e.who || ''), new Date(+L.at || Date.now()), L.t0);
    api.save();
    if (rec.stars) api.award(0, rec.stars, 'computer', `小畫家能力檢定 ${rec.score} 分（中途離開，自動交卷）`, `電腦教室／小畫家能力檢定／${rec.score} 分`);
  }
  // v3.83.0：每一題花了幾秒（離開這一題時加上去），給老師的雲端試算表看卡在哪一題
  function leaveTask() { const t = X.taskT[X.i]; if (t) { X.qt[X.i] += (Date.now() - t) / 1000; X.taskT[X.i] = 0; } }
  function nextTask() { const j = nextOpen(X.i); if (j < 0) { leaveTask(); finishExam('end'); return; } leaveTask(); keepFree(); loadTask(j); saveLive(); }
  function scoreFree(T, C) { C = C || X.C; return T.items.filter(([, f]) => { try { return f(C); } catch (e) { return false; } }).length * (T.pts / T.items.length); }
  function finishExam(how) {
    if (!X || X.finished) return;
    const E = P.EXAM;
    leaveTask(); keepFree();
    // 創作題：交卷、時間到或離開時，看用了哪些技巧（v3.111.0：換到別題再回來也算）
    E.tasks.forEach((T, k) => { if (T.free && X.got[k] == null) X.got[k] = X.Cs[k] ? scoreFree(T, X.Cs[k]) : 0; });
    X.got = X.got.map(g => g == null ? 0 : g);
    X.finished = true; clearInterval(X.timer);
    X.png = X.freePng || '';
    const sec = Math.min(E.minutes * 60, Math.round((Date.now() - X.t0) / 1000));
    const rec = pushRecord(X.got, X.qt, X.qk.filter(k => !(X.got[k] > 0)), sec, how, X.who || whoTxt(), new Date(), X.t0);
    const e = data().exam, stars = rec.stars, score = rec.score;
    const td = today(), first = !td.exam; td.exam = (+td.exam || 0) + 1;
    api.save();
    const xp = first ? Math.max(2, Math.round(score / 10)) : 0;
    if (xp || stars) api.award(xp, stars, 'computer', `小畫家能力檢定 ${score} 分`, `電腦教室／小畫家能力檢定／${score} 分`);
    if (score >= 60) try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('paint:exam', '小畫家能力檢定', { gr: 5 }); } catch (x) { /* 忽略 */ }   // v3.157.0：⏰ 也算學習，加益智遊戲時間
    X.res = Object.assign({ xp, firstStar: stars > 0 || (e.starGiven && e.starScore === score && e.hist.length === 1) }, rec);
    view = 'examResult'; if (visible) render(); else if (host) host.innerHTML = '';
  }
  // 一次檢定 → 存進歷次紀錄（交卷和當機補交共用）。t0：開始時間，用來防止同一場交兩次
  function pushRecord(got, qt, qk, sec, how, who, d, t0) {
    const E = P.EXAM, m = data(), e = m.exam;
    const score = Math.round(got.reduce((s, g) => s + g, 0));
    const cats = {}; E.cats.forEach(([k]) => { cats[k] = 0; }); E.tasks.forEach((T, k) => { cats[T.cat] += got[k]; });
    let stars = 0;
    if (!e.starGiven) { stars = Math.floor(score / 10); e.starGiven = Math.max(1, stars) ; e.starScore = score; }
    const z = n => String(n).padStart(2, '0');
    const rec = { d: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`, score, sec, cats, ok: got.filter((g, k) => g >= E.tasks[k].pts).length, n: E.tasks.length, stars, how,
      // v3.83.0：每一題得幾分（q）、花幾秒（qt）、跳過後到交卷都沒做的題目（qk，從 0 算）、題目版本（qv）、當時填的座號姓名 → 雲端試算表「小畫家檢定成績」
      q: got.map(g => Math.round(g * 10) / 10), qt: qt.map(t => Math.round(t)), qk: qk.slice(), qv: E.ver || 1, who: String(who || '').slice(0, 20) };
    if (EX()) EX().submit('paint', rec);
    e.hist.push(rec); e.hist = e.hist.slice(-30); e.best = Math.max(+e.best || 0, score);
    e.liveDone = Math.max(+e.liveDone || 0, +t0 || 0); delete e.live;
    return rec;
  }
  function examResultHtml() {
    const E = P.EXAM, r = X.res, e = data().exam;
    const lvl = r.score >= 90 ? ['🏆', '小畫家大師！'] : r.score >= 75 ? ['🥇', '非常熟練！'] : r.score >= 60 ? ['🥈', '大部分都會了！'] : r.score >= 40 ? ['🥉', '再多練習幾關！'] : ['🌱', '回魔法學院多練習吧！'];
    const miss = E.tasks.map((T, k) => [T, X.got[k]]).filter(([T, g]) => g < T.pts);
    return `<div class="card-box pc-root"><div class="pc-top pc-noprint"><button class="btn btn-soft" data-go="map">← 魔法學院</button><h2>🎓 檢定成績單</h2><span class="pc-grow"></span><button class="btn btn-soft" id="pcPdf">📄 存成 PDF</button><button class="btn btn-orange" data-go="examIntro">🔁 再測一次</button></div>
      ${EX() ? EX().html(r) : ''}<div class="pc-report">
        <div class="pc-rhead"><div><b>🎨 小畫家能力檢定 成績單</b><small>${esc(r.who || whoTxt() || '（未填座號姓名）')}　｜　${esc(r.d)}　｜　用時 ${fmtT(r.sec)}／${E.minutes}:00${HOWTXT[r.how] || ''}</small></div>
          <div class="pc-score"><span>${r.score}</span><small>／100 分</small></div></div>
        <div class="pc-rlevel">${lvl[0]} ${lvl[1]}　${r.stars ? `<b class="pc-gotstar">第一次檢定：獲得 ⭐×${r.stars}</b>` : `<span class="pc-nostar">（檢定星星只有第一次會給${e.starScore != null ? `，你第一次是 ${e.starScore} 分` : ''}；這次只記錄成績）</span>`}</div>
        <div class="pc-bars">${E.cats.map(([k, n, p]) => { const g = r.cats[k] || 0; return `<div class="pc-bar"><span>${n}</span><i><em style="width:${Math.round(g / p * 100)}%"></em></i><b>${fmt(g)}／${p}</b></div>`; }).join('')}</div>
        <table class="pc-rtab"><tr><th>題</th><th>技巧</th><th>題目</th><th>得分</th></tr>
          ${E.tasks.map((T, k) => `<tr class="${X.got[k] >= T.pts ? 'ok' : X.got[k] > 0 ? 'part' : 'no'}"><td>${k + 1}</td><td>${E.cats.find(c => c[0] === T.cat)[1]}</td><td>${T.say.replace(/<[^>]+>/g, '').replace(/（.*?）/g, '').slice(0, 46)}</td><td>${fmt(X.got[k])}／${T.pts}</td></tr>`).join('')}</table>
        ${miss.length ? `<div class="pc-advice"><b>📌 建議再練習：</b>${[...new Set(miss.map(([T]) => E.cats.find(c => c[0] === T.cat)[1]))].join('、')}（可以回魔法學院找對應的章節）</div>` : '<div class="pc-advice">🎉 每一題都拿到滿分！</div>'}
        ${X.png ? `<div class="pc-rimg"><b>🎨 組合創作作品</b><img src="${X.png}" alt="組合創作作品"></div>` : ''}
      </div>
      <div class="pc-noprint">${historyHtml()}</div></div>`;
  }
  const fmt = v => String(Math.round(v * 10) / 10);
  const HOWTXT = { time: '（時間到自動交卷）', early: '（提早交卷）', leave: '（中途離開，自動交卷）' };
  function bindResult() { reportCanvas.img = null; const b = host.querySelector('#pcPdf'); if (b) b.addEventListener('click', savePdf); }
  // ── 成績單存成 PDF（v3.82.0：老師說不要列印，只要存 PDF；自己畫成圖片再包成 PDF，不跳列印視窗） ──
  const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans CJK TC","Noto Sans TC",sans-serif';
  function reportCanvas() {
    const E = P.EXAM, r = X.res, e = data().exam, PW = 1240, M = 80;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const img = X.png ? reportCanvas.img : null;
    const imgH = img ? Math.round(Math.min(560, (PW - M * 2) * img.height / img.width)) : 0;
    cv.width = PW; cv.height = 760 + E.cats.length * 40 + E.tasks.length * 38 + 160 + (img ? imgH + 80 : 0);
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.textBaseline = 'alphabetic';
    const T = (t, x, y, size, col, bold, align) => { g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; g.fillStyle = col || '#2b3445'; g.textAlign = align || 'left'; g.fillText(t, x, y); };
    const fit = (t, size, maxW, bold) => { g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; let s = t; while (s.length > 1 && g.measureText(s).width > maxW) s = s.slice(0, -1); return s === t ? t : s.slice(0, -1) + '…'; };
    let y = M + 30;
    T('🎨 小畫家能力檢定 成績單', M, y, 44, '#2b3445', true);
    T(String(r.score), PW - M - 130, y + 30, 110, '#d0628a', true, 'right'); T('／100 分', PW - M, y + 30, 30, '#8a7a9a', false, 'right');
    y += 52; T(r.who || whoTxt() || '（未填座號姓名）', M, y, 28, '#4a3f5a', true);
    y += 40; T(`${r.d}　｜　用時 ${fmtT(r.sec)}／${E.minutes}:00${HOWTXT[r.how] || ''}`, M, y, 24, '#7a6a85');
    const lvl = r.score >= 90 ? '🏆 小畫家大師！' : r.score >= 75 ? '🥇 非常熟練！' : r.score >= 60 ? '🥈 大部分都會了！' : r.score >= 40 ? '🥉 再多練習幾關！' : '🌱 回魔法學院多練習吧！';
    y += 54; T(lvl, M, y, 30, '#2b3445', true);
    T(r.stars ? `第一次檢定：獲得 ⭐×${r.stars}` : `檢定星星只有第一次會給${e.starScore != null ? `（第一次 ${e.starScore} 分）` : ''}`, M + 380, y, 24, r.stars ? '#c98a00' : '#8a7a9a', !!r.stars);
    y += 30; g.strokeStyle = '#f0e6ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(M, y); g.lineTo(PW - M, y); g.stroke();
    y += 44; T('各類技巧得分', M, y, 28, '#2b3445', true); y += 16;
    E.cats.forEach(([k, n, p]) => {
      y += 40; const v = r.cats[k] || 0, bx = M + 260, bw = PW - M * 2 - 260 - 130;
      T(n, M, y, 24); g.fillStyle = '#f1ecf7'; g.beginPath(); g.roundRect ? g.roundRect(bx, y - 20, bw, 20, 10) : g.rect(bx, y - 20, bw, 20); g.fill();
      if (v > 0) { g.fillStyle = '#e48ab0'; g.beginPath(); g.roundRect ? g.roundRect(bx, y - 20, Math.max(20, bw * v / p), 20, 10) : g.rect(bx, y - 20, bw * v / p, 20); g.fill(); }
      T(`${fmt(v)}／${p}`, PW - M, y, 24, '#2b3445', true, 'right');
    });
    y += 64; T('每一題的得分', M, y, 28, '#2b3445', true);
    y += 40; g.fillStyle = '#f6f2ff'; g.fillRect(M, y - 28, PW - M * 2, 38);
    T('題', M + 12, y, 22, '#6a5f80', true); T('技巧', M + 70, y, 22, '#6a5f80', true); T('題目', M + 270, y, 22, '#6a5f80', true); T('得分', PW - M - 12, y, 22, '#6a5f80', true, 'right');
    E.tasks.forEach((Tk, k) => {
      y += 38; const got = X.got[k], col = got >= Tk.pts ? '#2e7d32' : got > 0 ? '#c98a00' : '#d32f2f';
      g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(M, y + 12); g.lineTo(PW - M, y + 12); g.stroke();
      T(String(k + 1), M + 12, y, 22); T(E.cats.find(c => c[0] === Tk.cat)[1], M + 70, y, 22);
      T(fit(Tk.say.replace(/<[^>]+>/g, '').replace(/（.*?）/g, ''), 22, PW - M * 2 - 270 - 120), M + 270, y, 22, '#4a3f5a');
      T(`${fmt(got)}／${Tk.pts}`, PW - M - 12, y, 22, col, true, 'right');
    });
    const miss = E.tasks.map((Tk, k) => [Tk, X.got[k]]).filter(([Tk, v]) => v < Tk.pts);
    y += 70; g.fillStyle = '#fff8e1'; g.fillRect(M, y - 36, PW - M * 2, 56);
    T(fit(miss.length ? `📌 建議再練習：${[...new Set(miss.map(([Tk]) => E.cats.find(c => c[0] === Tk.cat)[1]))].join('、')}` : '🎉 每一題都拿到滿分！', 24, PW - M * 2 - 30), M + 16, y, 24, '#6a4a00');
    if (img) { y += 80; T('🎨 組合創作作品', M, y, 28, '#2b3445', true); y += 20; const w = Math.round(imgH * img.width / img.height); g.drawImage(img, M, y, w, imgH); g.strokeStyle = '#ddd'; g.strokeRect(M, y, w, imgH); y += imgH; }
    T('汪汪小精靈 學習小伙伴・電腦教室', PW - M, cv.height - 30, 18, '#b0a6c0', false, 'right');
    return cv;
  }
  // 把畫好的長圖切成 A4 頁面，每頁一張 JPEG，包成最簡單的 PDF 檔
  function canvasToPdf(cv) {
    const PW = cv.width, PH = Math.round(PW * 297 / 210), pages = [];
    for (let top = 0; top < cv.height; top += PH) {
      const pc = document.createElement('canvas'); pc.width = PW; pc.height = PH; const g = pc.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH); g.drawImage(cv, 0, -top);
      const b64 = pc.toDataURL('image/jpeg', 0.9).split(',')[1], bin = atob(b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      pages.push({ u, w: PW, h: PH });
    }
    return buildPdf(pages);
  }
  function buildPdf(pages) {
    const parts = [], offs = []; let len = 0;
    const add = x => { const b = typeof x === 'string' ? new TextEncoder().encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n`); [].concat(body).forEach(add); add('\nendobj\n'); };
    const n = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[^\x00-\x7f]/g, '#'));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
    pages.forEach((p, i) => {
      const pg = 3 + i * 3, ct = pg + 1, im = pg + 2, cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      obj(pg, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
      obj(ct, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
      obj(im, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.u.length} >>\nstream\n`, p.u, '\nendstream']);
    });
    const total = 3 + n * 3, xref = len;
    add(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for (let i = 1; i < total; i++) add(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
    add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  function savePdf() {
    const go = () => {
      try {
        const blob = canvasToPdf(reportCanvas()), r = X.res, who = (r.who || whoTxt() || '').replace(/[\\/:*?"<>|\s]+/g, '');
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `小畫家檢定成績單_${who ? who + '_' : ''}${r.d.slice(0, 10)}_${r.score}分.pdf`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      } catch (err) { console.error(err); ask('存成 PDF 失敗了，請再試一次。', null, { only: true }); }
    };
    if (X.png && !reportCanvas.img) { const im = new Image(); im.onload = () => { reportCanvas.img = im; go(); }; im.onerror = go; im.src = X.png; } else go();
  }
  function makeStudio(easy) {
    const box = host.querySelector('#pcStudio');
    studio = new P.Studio(box, { w: 800, h: 500, toast: msg => say(msg, 'tip'), easyErase: !!easy, canResize: !!easy, exam: view === 'exam', onSave: download, onNew: easy ? newFree : null });   // easyErase：自由畫布的橡皮擦一定擦得乾淨（v3.180.1）
    layout(true);
    setTimeout(() => { try { layout(true, true); } catch (e) { /* 忽略 */ } }, 30);
    if (!layout.bound) { layout.bound = true; let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (visible && studio && host && host.isConnected) layout(true); }, 150); }); }
    return studio;
  }
  // v3.82.0：工具列一排＋畫布高度配合螢幕（上面的說明、工具列、畫布、下面的狀態列一次看得到，不用上下捲）
  function layout(refit, scroll) {
    if (!studio || !host) return;
    try {
      studio.fitRibbon();
      const card = host.querySelector('.pc-play'), sc = host.querySelector('.pt-scroll'), status = host.querySelector('.pt-status');
      if (!card || !sc || !card.offsetParent) return;
      const tb = document.querySelector('.topbar'), bn = document.querySelector('body:not(.nav-top) .bottom-nav');
      const topH = tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0;
      const botH = bn && getComputedStyle(bn).display !== 'none' ? Math.max(0, window.innerHeight - bn.getBoundingClientRect().top) : 0;
      const guide = host.querySelector('.pc-guide');
      const above = sc.getBoundingClientRect().top - card.getBoundingClientRect().top + (guide ? Math.max(0, 118 - guide.offsetHeight) : 0);
      const h = Math.max(220, Math.min(640, window.innerHeight - topH - botH - above - (status ? status.offsetHeight : 28) - 26));
      const old = parseFloat(sc.style.height) || 0;
      studio.setViewH(h);
      if (refit || Math.abs(old - h) > 24) studio.fitZoom();
      if (scroll) {
        const d = card.getBoundingClientRect().top - topH - 6;
        if (Math.abs(d) > 4) { let e = card.parentElement; while (e && e !== document.documentElement && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement; if (e && e !== document.documentElement) e.scrollTop += d; else window.scrollBy(0, d); }
      }
    } catch (e) { console.error(e); }
  }
  function mountFree() {
    makeStudio(true);
    host.querySelector('#pcSave').addEventListener('click', () => download());
    host.querySelector('#pcNew').addEventListener('click', newFree);
  }
  function newFree() {
    ask('要清空畫布、重新開始嗎？', () => { if (view === 'free' && studio) { studio.reset(800, 500); studio.fitZoom(); } }, { ok: '清空' });
  }
  function download() {
    if (!studio) return;
    studio.commitAll();
    const a = document.createElement('a'); a.href = studio.toDataURL(); a.download = `我的畫_${U.todayStr()}.png`; document.body.appendChild(a); a.click(); a.remove();
  }

  // ── 闖關 ──
  function startLesson(id) {
    const L = P.LESSONS.find(l => l.id === id); if (!L) return;
    cur = { L, i: 0, C: {}, hints: 0, skipped: 0, finished: false, wait: false, q: [], t0: Date.now() };
    view = 'lesson'; render();
  }
  function mountLesson() {
    const L = cur.L;
    makeStudio();
    studio.reset(800, 500); studio.defaults();
    if (L.start) { const g = studio.ctx(); g.save(); L.start(g); g.restore(); studio.redraw(); }
    studio.on(ev => onEvent(ev));
    applyStep();
  }
  function stepNow() { return cur && cur.L.steps[cur.i]; }
  function applyStep() {
    const s = stepNow(); if (!s) return;
    cur.C = {}; cur.hints = 0; cur.stepT = Date.now();
    studio.setGuides(s.guides || []);
    studio.highlight(s.hl || []);
    paintGuide();
    layout(false);
  }
  function paintGuide(extra) {
    const box = host && host.querySelector('#pcGuide'); if (!box || !cur) return;
    const L = cur.L, s = stepNow(), n = L.steps.length;
    const dots = host.querySelector('#pcDots');
    if (dots) dots.innerHTML = L.steps.map((_, i) => `<i class="${i < cur.i ? 'ok' : i === cur.i ? 'now' : ''}"></i>`).join('');
    if (cur.finished) { box.innerHTML = finishHtml(); bindFinish(); return; }
    box.innerHTML = `<div class="pc-dog">🐶</div><div class="pc-bubble"><div class="pc-stepn">第 ${cur.i + 1}／${n} 步</div><div class="pc-say">${P.icoText(s.say)}</div>
      ${cur.hints && s.hint ? `<div class="pc-hint">💡 ${s.hint}</div>` : ''}
      <div class="pc-acts">${s.free ? '<button class="btn btn-orange" id="pcDone">🎉 完成作品</button><button class="btn btn-soft" id="pcDl">💾 下載圖片</button>' : `${s.hint ? '<button class="btn btn-soft" id="pcHint">💡 提示</button>' : ''}<button class="btn btn-soft" id="pcAgain">🔁 這一關重來</button>${(cur.hints >= 1 || Date.now() - cur.stepT > 45000) ? '<button class="btn btn-soft pc-skip" id="pcSkip">⏭️ 跳過這一步</button>' : ''}`}${extra ? `<div class="pc-extra ${extra.cls || ''}">${extra.html}</div>` : ''}</div></div>`;
    const on = (id, fn) => { const el = box.querySelector('#' + id); if (el) el.addEventListener('click', fn); };
    on('pcHint', () => { cur.hints++; paintGuide(); });
    on('pcAgain', () => { const c0 = cur; ask('要從第一步重新開始這一關嗎？', () => { if (cur === c0) { FS.enter(); startLesson(L.id); } }, { ok: '重新開始', no: '繼續畫' }); });
    on('pcSkip', () => { cur.skipped++; next(); });
    on('pcDone', () => finish());
    on('pcDl', () => download());
    clearTimeout(cur.skipTimer);
    if (!s.free && !(cur.hints >= 1)) cur.skipTimer = setTimeout(() => { if (cur && stepNow() === s) paintGuide(extra); }, 46000);
  }
  function say(msg, cls) { if (view === 'lesson' && cur && !cur.finished) paintGuide({ html: msg, cls }); }
  function onEvent(ev) {
    if (!cur || cur.finished) return;
    // v3.89.0：打勾後 0.9 秒才換下一步，手快的學生這時做的動作先記著，換步驟後補檢查（以前會整個漏掉，畫好了卻不過關）
    if (cur.wait) { cur.q.push(ev); return; }
    const s = stepNow(); if (!s || s.free) return;
    let ok = false;
    try { ok = !!s.check(ev, studio, cur.C); } catch (e) { console.error(e); }
    if (ok) {
      const box = host.querySelector('#pcGuide'); if (box) box.classList.add('pc-pass');
      paintGuide({ html: '✔ ' + pick(PRAISE), cls: 'ok' });
      const c0 = cur, i0 = cur.i; cur.wait = true;
      setTimeout(() => { if (cur === c0 && cur.i === i0 && !cur.finished) { if (box) box.classList.remove('pc-pass'); next(); } }, 900);
    } else if (ev.type === 'fill' && ev.ratio > 0.55 && !/填滿|背景|天空|大海|夜空|畫布/.test(s.say)) {
      paintGuide({ html: '咦？顏色漏到整張畫布了！可能是線沒有接好。按 ↶ 復原再試一次。', cls: 'warn' });
    } else if (ev.type === 'fill' && s.parts) {
      const left = s.parts.filter(q => !cur.C[q.k]);
      paintGuide({ html: `${left.length < s.parts.length ? '👍 塗對了！' : ''}還要塗：${left.map(q => `<b>${esc(q.n)}</b>用<b>${esc(q.cn)}</b>`).join('、')}`, cls: 'tip' });
    }
  }
  function next() {
    const q = cur.q; cur.wait = false; cur.q = [];
    cur.i++;
    if (cur.i >= cur.L.steps.length) { finish(); return; }
    applyStep();
    q.forEach(onEvent);
  }
  function finish() {
    cur.finished = true; studio.highlight([]); studio.setGuides([]);
    cur.res = reward(cur.L, cur.skipped);
    paintGuide();
    try { if (window.PuppyFx && window.PuppyFx.confetti) window.PuppyFx.confetti(); } catch (e) { /* 忽略 */ }
  }
  function finishHtml() {
    const L = cur.L, idx = P.LESSONS.indexOf(L), nx = P.LESSONS[idx + 1], r = cur.res || {};
    return `<div class="pc-dog pc-dog-happy">🐶</div><div class="pc-bubble pc-fin"><div class="pc-finbig">🎉 「${esc(L.title)}」完成！${r.stars ? '⭐'.repeat(r.stars) : ''}</div>
      <div>${esc(r.note || '')}</div>${r.claw ? `<div class="pc-hint">🕹️ 你已經通過 ${CLAW_NEED} 關，超過 42 關了！送你一次夾娃娃機：不限次數，夾到中為止！<button class="btn btn-orange" data-claw-open>去夾！</button></div>` : ''}${cur.skipped ? `<div class="pc-hint">這一關跳過了 ${cur.skipped} 步，再挑戰一次全部自己完成吧！</div>` : ''}
      <div class="pc-acts">${nx ? `<button class="btn btn-orange" id="pcNext">下一關：${nx.icon} ${esc(nx.title)} ➜</button>` : ''}<button class="btn btn-soft" id="pcAgain2">🔁 再玩一次</button><button class="btn btn-soft" id="pcDl2">💾 下載這張圖</button><button class="btn btn-soft" id="pcMap">回地圖</button></div></div>`;
  }
  function bindFinish() {
    const box = host.querySelector('#pcGuide'), L = cur.L, nx = P.LESSONS[P.LESSONS.indexOf(L) + 1];
    const on = (id, fn) => { const el = box.querySelector('#' + id); if (el) el.addEventListener('click', fn); };
    on('pcNext', () => { FS.enter(); startLesson(nx.id); });
    on('pcAgain2', () => { FS.enter(); startLesson(L.id); });
    on('pcDl2', () => download());
    on('pcMap', () => { view = 'map'; cur = null; render(); });
  }

  function onKey(ev) {
    if (document.getElementById('pcAsk')) return;
    if (!visible || !studio || !host || !host.isConnected || host.offsetParent === null) return;
    if (studio.key(ev)) ev.preventDefault();
  }

  function addStyle() {
    if (document.getElementById('pcStyle')) return;
    const st = document.createElement('style'); st.id = 'pcStyle';
    st.textContent = `
.pc-root{max-width:1280px;margin:0 auto}
.pc-play .pc-guide{min-height:118px;box-sizing:border-box}
.pc-orderbox{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.pc-orderbox svg{flex:0 0 auto;background:#fff;border:2px solid #ffd6e6;border-radius:14px}
.nav-tab[data-tab="computer"]{--c:#d65d93;--cl:#fdebf3}
.pc-hero{display:flex;gap:16px;align-items:center;background:linear-gradient(135deg,#ffe8f1,#e6f4ff 60%,#eafbe7);border-radius:20px;padding:18px 20px;margin-bottom:14px}
.pc-hero h2{margin:0 0 4px}.pc-hero p{margin:0;color:#6d5c78}
.pc-hero-ico{font-size:3rem;background:#fff;border-radius:22px;width:76px;height:76px;display:grid;place-items:center;box-shadow:0 4px 14px rgba(120,90,160,.15)}
.pc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.pc-card{border:none;border-radius:22px;padding:18px;text-align:left;cursor:pointer;font:inherit;color:#4a3a55;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 18px rgba(120,90,160,.12);transition:transform .15s}
.pc-card:hover{transform:translateY(-3px)}.pc-c1{background:linear-gradient(135deg,#fff0f6,#ffe3f0)}.pc-c2{background:linear-gradient(135deg,#eef9ff,#dff1ff)}
.pc-card b{font-size:1.25rem}.pc-card small{line-height:1.6;color:#7a6a85}.pc-ci{font-size:2.6rem}.pc-prog{font-weight:bold;color:#d0628a}
.pc-cat{margin-top:18px}.pc-cat .pc-card{display:grid;grid-template-columns:auto 1fr;align-items:center;align-content:start;column-gap:12px;padding:14px 16px}.pc-cat .pc-card small,.pc-cat .pc-card .pc-prog{grid-column:1/-1}.pc-cath{margin:0 0 10px;font-size:1.3rem;color:#b8487a;border-left:7px solid #ff9cc2;padding-left:10px}.pc-cat-ty .pc-cath{color:#2b6cab;border-color:#7cbcf2}
.pc-ty{background:linear-gradient(135deg,#eef7ff,#dcedfd)}.pc-ty .pc-ci{font-weight:900;color:#2b6cab;line-height:1.25}.pc-ty .pc-prog{color:#2b6cab}.pc-cat-ty .pc-cards{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.pc-note{margin-top:14px;color:#8a7a9a;font-size:.92rem}
.pc-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.pc-top h2{margin:0;font-size:1.3rem}.pc-grow{flex:1}
.pc-chtag{border-radius:999px;padding:3px 12px;font-size:.85rem;color:#5a4a65}
.pc-dots{display:flex;gap:5px;margin-left:auto}.pc-dots i{width:12px;height:12px;border-radius:50%;background:#e8e2ef}.pc-dots i.ok{background:#7bd389}.pc-dots i.now{background:#ff8fb6;box-shadow:0 0 0 3px #ffd6e6}
.pc-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
.pc-ch{background:var(--chc);border-radius:20px;padding:12px}
.pc-chh{display:flex;gap:10px;align-items:center;margin-bottom:8px}.pc-chh small{display:block;color:#7a6a85;font-size:.82rem}.pc-chi{font-size:2rem}.pc-chp{margin-left:auto;font-weight:bold;color:#7a6a85}
.pc-ls{display:flex;flex-direction:column;gap:6px}
.pc-l{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.85);border:2px solid transparent;border-radius:14px;padding:8px 10px;cursor:pointer;font:inherit;color:#4a3a55;text-align:left}
.pc-l:hover{border-color:#ff8fb6}.pc-l.done{background:#f1fbef}.pc-li{font-size:1.5rem}.pc-lt{flex:1}.pc-lt small{display:block;color:#8a7a9a;font-size:.8rem}.pc-ls-star,.pc-ls-ok{font-size:1.1rem;color:#3c9a4c}
.pc-guide{display:flex;gap:12px;align-items:flex-start;margin-bottom:10px;transition:transform .2s}
.pc-guide.pc-pass{transform:scale(1.01)}
.pc-dog{font-size:2.6rem;background:#fff4d6;border-radius:50%;width:64px;height:64px;flex:0 0 64px;display:grid;place-items:center;box-shadow:0 4px 12px rgba(200,150,60,.25);animation:pcBob 2.4s ease-in-out infinite}
.pc-dog-happy{animation:pcJump .6s ease-in-out 3}
@keyframes pcBob{50%{transform:translateY(-4px)}}@keyframes pcJump{50%{transform:translateY(-14px) rotate(-6deg)}}
.pc-bubble{flex:1;background:#fff;border:2px solid #ffd6e6;border-radius:18px;padding:10px 14px;position:relative;box-shadow:0 4px 14px rgba(255,140,180,.12)}
.pc-bubble:before{content:'';position:absolute;left:-10px;top:22px;border:8px solid transparent;border-right-color:#ffd6e6}
.pc-stepn{font-size:.8rem;color:#d0628a;font-weight:bold}.pc-say{font-size:1.08rem;line-height:1.7}
.pc-extra{margin-top:6px;font-weight:bold;border-radius:10px;padding:6px 10px;background:#fff8e1}.pc-extra.ok{background:#e7f8e9;color:#2e7d32}.pc-extra.warn{background:#ffeef0;color:#c62828}
.pc-hint{margin-top:6px;background:#fff8e1;border-radius:10px;padding:6px 10px}
body.pc-full:not(.nav-top) .bottom-nav{display:none!important}
.pc-acts .pc-extra{margin-top:0;flex:1 1 260px;align-self:center}
.pc-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.pc-fin{border-color:#a5d6a7}.pc-finbig{font-size:1.3rem;font-weight:bold;color:#2e7d32;margin-bottom:4px}
.pc-c3{background:linear-gradient(135deg,#fff7e0,#ffeec2)}
.pc-examcard{margin-top:16px;width:100%;display:flex;gap:14px;align-items:center;border:3px dashed #f0b840;background:linear-gradient(135deg,#fffaf0,#fff1cc);border-radius:22px;padding:16px 20px;cursor:pointer;font:inherit;color:#5a4a30;text-align:left}
.pc-examcard small{display:block;color:#8a7a5a}.pc-examcard .pc-prog{margin-left:auto;white-space:nowrap}
.pc-exintro{display:flex;flex-direction:column;gap:12px}
.pc-exrule{background:#fffaf0;border:2px solid #ffe2a8;border-radius:18px;padding:12px 16px}.pc-exrule ul{margin:6px 0 0;padding-left:1.2em;line-height:1.9}
.pc-warn{color:#c0602a;font-weight:bold}
.pc-excats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.pc-excats div{background:#f6f2ff;border-radius:12px;padding:8px 10px;display:flex;justify-content:space-between}
.pc-who{background:#f6f2ff;border:2px solid #e0d6f5;border-radius:18px;padding:12px 16px}.pc-whorow{display:flex;flex-wrap:wrap;gap:12px 20px;margin-top:8px;align-items:center}
.pc-who input,.pc-who select{height:44px;border-radius:10px;border:2px solid #cdbff0;padding:0 10px;font:inherit;background:#fff}.pc-who input{width:200px}.pc-whotip{color:#c62828;font-weight:bold;margin-top:6px}.pc-whotip:empty{display:none}
.pc-exgo.pc-off{opacity:.5}
.pc-ask{position:fixed;inset:0;z-index:9500;background:rgba(40,30,60,.45);display:grid;place-items:center;padding:16px}
.pc-askbox{background:#fff;border-radius:22px;padding:20px 24px;max-width:420px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.25)}.pc-askico{font-size:2.6rem}.pc-askbox p{font-size:1.15rem;line-height:1.7;margin:6px 0 16px;color:#4a3a55}
.pc-askbtns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}.pc-askbtns .btn{min-width:120px;min-height:46px}
.pc-exgo{font-size:1.2rem;padding:12px 24px;align-self:flex-start}
.pc-timer{font-size:1.3rem;font-weight:bold;background:#eef7ff;color:#2a6fb0;border-radius:12px;padding:4px 12px;font-variant-numeric:tabular-nums}.pc-timer.low{background:#ffe5e5;color:#d32f2f;animation:ptGlow 1s infinite}
.pc-dots i.no{background:#ffb3b3}
.pc-qdots{display:flex;flex-wrap:wrap;gap:4px;margin-left:auto;max-width:560px}.pc-qdots button{width:26px;height:26px;border-radius:50%;border:2px solid #d8cfe6;background:#fff;color:#6a5a7a;font:bold 12px/1 inherit;padding:0;cursor:pointer}
.pc-qdots button.ok{background:#7bd389;border-color:#7bd389;color:#fff;cursor:default}.pc-qdots button.now{background:#ff8fb6;border-color:#ff8fb6;color:#fff;box-shadow:0 0 0 3px #ffd6e6}.pc-qdots button.sk{background:#fff3c4;border-color:#f0c64a}
.pc-qdots button:not(:disabled):hover{border-color:#ff8fb6}.pc-leave{display:inline-block;margin-left:6px;color:#b26a00;font-size:12px}
.pc-items{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.pc-items span{background:#f3f0f8;border-radius:999px;padding:3px 10px;font-size:.92rem}.pc-items span.on{background:#e3f6e5;color:#2e7d32;font-weight:bold}
.pc-hist{margin-top:6px}.pc-hist table,.pc-rtab{border-collapse:collapse;width:100%;margin-top:6px;font-size:.92rem}.pc-hist td,.pc-hist th,.pc-rtab td,.pc-rtab th{border-bottom:1px solid #eee;padding:5px 8px;text-align:left}
.px-send{background:#fff8e1;border-radius:12px;padding:10px 14px;font-weight:bold;margin:0 0 10px}.px-send.ok{background:#e7f8e9;color:#2e7d32}.px-send:empty{display:none}
.pc-report{background:#fff;border:2px solid #f0e6ff;border-radius:18px;padding:16px}
.pc-rhead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.pc-rhead b{font-size:1.25rem}.pc-rhead small{display:block;color:#7a6a85;margin-top:4px}
.pc-score{text-align:right}.pc-score span{font-size:3.2rem;font-weight:900;color:#d0628a;line-height:1}.pc-score small{color:#8a7a9a}
.pc-rlevel{font-size:1.15rem;margin:8px 0 12px}.pc-gotstar{color:#c98a00}.pc-nostar{font-size:.92rem;color:#8a7a9a}
.pc-bars{display:grid;gap:6px;margin-bottom:12px}.pc-bar{display:grid;grid-template-columns:150px 1fr 70px;align-items:center;gap:8px}.pc-bar i{height:14px;border-radius:999px;background:#f1ecf7;overflow:hidden}.pc-bar em{display:block;height:100%;background:linear-gradient(90deg,#ffb3d0,#d0628a);border-radius:999px}
.pc-rtab tr.ok td:last-child{color:#2e7d32;font-weight:bold}.pc-rtab tr.no td:last-child{color:#d32f2f}.pc-rtab tr.part td:last-child{color:#c98a00}
.pc-advice{margin-top:10px;background:#fff8e1;border-radius:12px;padding:8px 12px}
.pc-rimg{margin-top:12px}.pc-rimg img{display:block;max-width:420px;width:100%;border:1px solid #eee;border-radius:10px;margin-top:6px}
/* ── 模擬小畫家 ── */
.pt-app [hidden]{display:none!important}
.pt-app{position:relative;background:#f7f9fc;border:1px solid #e1e6ef;border-radius:14px;overflow:hidden;user-select:none;-webkit-user-select:none;font-size:13px;color:#2b3445}
.pt-ribbon{display:flex;align-items:stretch;gap:0;padding:6px 4px 2px;background:#fbfcfa;border-bottom:1px solid #e3e6ea;flex-wrap:nowrap;overflow:hidden}
.pt-grp{display:flex;flex-direction:column;align-items:center;padding:0 5px;border-right:1px solid #e3e6ea;flex:0 0 auto}
.pt-grp:last-child{border-right:none}
.pt-row{display:flex;gap:3px;align-items:center;flex:1}
.pt-col{display:flex;flex-direction:column;gap:3px}
.pt-gl{font-size:11px;color:#4b5563;margin-top:2px;white-space:nowrap}
.pt-b{border:1px solid transparent;background:transparent;border-radius:6px;min-width:32px;height:34px;padding:0 4px;cursor:pointer;font:inherit;color:#2b3445;display:inline-flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap}
.pt-b:hover{background:#eef2f6}.pt-b.on{background:#fff;border-color:#0067c0;box-shadow:inset 0 0 0 1px #0067c0}.pt-i{width:22px;height:22px;display:inline-block;flex:0 0 auto;vertical-align:-.25em}.pt-top0{display:flex;align-items:center;gap:2px;padding:2px 8px;background:#f4f6f3;border-bottom:1px solid #e3e6ea;font-size:13px}.pt-top0 .pt-b{height:30px;padding:0 9px}.pt-top0 b{font-size:13px;color:#0067c0;padding-right:6px}.pt-v{width:1px;height:18px;background:#d5d9de;margin:0 4px}.pt-split{display:flex;flex-direction:column;align-items:center}.pt-split .pt-b{min-width:44px}.pt-only{height:22px}.pt-brush{height:70px!important;flex-direction:column}.pt-wheel{display:inline-block;position:relative;width:28px;height:28px;border-radius:50%;background:radial-gradient(#fff,transparent 62%),conic-gradient(red,#ff0,#0c0,#0ff,#00f,#f0f,red)}.pt-wheel:after{content:"+";position:absolute;right:-5px;top:-5px;width:13px;height:13px;border-radius:50%;background:#fff;border:1px solid #555;font:700 12px/12px sans-serif;text-align:center;color:#333}.pt-wheel.s{width:18px;height:18px;vertical-align:-.25em}.pt-wheel.s:after{display:none}.pt-stage.grid .pt-top{background-image:linear-gradient(#0002 1px,transparent 1px),linear-gradient(90deg,#0002 1px,transparent 1px);background-size:20px 20px}.pt-h{position:absolute;width:10px;height:10px;background:#fff;border:1.5px solid #333;z-index:4;touch-action:none}.pt-h:after{content:"";position:absolute;inset:-14px}.pt-h.e{right:-11px;top:calc(50% - 5px);cursor:ew-resize}.pt-h.s{bottom:-11px;left:calc(50% - 5px);cursor:ns-resize}.pt-h.se{right:-11px;bottom:-11px;cursor:nwse-resize}.pt-stage.rs{outline:2px dashed #0067c0}
.pt-big{flex-direction:column;height:64px;min-width:44px;font-size:20px}.pt-big small{font-size:11px}
.pt-sel-ico{width:20px;height:16px;border:2px dashed #5a6a85;border-radius:2px}
.pt-dd:after{content:'';width:6px;height:6px;border:solid #555;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:-3px 2px 0 3px}
.pt-shgrid{display:grid;grid-template-columns:repeat(7,24px);gap:1px;max-height:78px;overflow-y:auto;padding:2px;background:#fff;border:1px solid #e4def2;border-radius:6px}
.pt-sh{min-width:24px;width:24px;height:24px;padding:0}.pt-sh img{width:20px;height:20px}
.pt-slots{display:flex;flex-direction:column;gap:2px}.pt-slot{border:0;background:transparent;border-radius:10px;padding:1px 3px;cursor:pointer;display:flex;gap:4px;align-items:center;font:inherit}
.pt-slot i{width:30px;height:30px;border-radius:50%;border:1px solid #9aa3ad;display:block;outline:2px solid transparent;outline-offset:2px;margin:3px}.pt-slot small{font-size:11px;color:#4b5563}.pt-slot.on i{outline-color:#0067c0}.pt-slot.on small{color:#0067c0;font-weight:800}
.pt-pal{display:grid;grid-template-columns:repeat(10,20px);gap:5px;margin:0 4px}
.pt-custom{display:contents}
.pt-no{background:transparent!important;pointer-events:none;border-color:#9aa3ad!important;box-sizing:border-box}.pt-sw{width:20px;height:20px;border-radius:50%;border:1px solid rgba(0,0,0,.3);cursor:pointer;padding:0}.pt-sw:hover{transform:scale(1.2)}
.pt-cname{position:absolute;z-index:25;pointer-events:none;display:flex;align-items:center;gap:10px;padding:8px 18px 8px 12px;background:#fff;border:3px solid #8b6fe0;border-radius:16px;box-shadow:0 8px 22px rgba(60,40,100,.28);white-space:nowrap}
.pt-cname i{width:36px;height:36px;border-radius:50%;border:2px solid rgba(0,0,0,.25);flex:0 0 auto}.pt-cname b{font-size:30px;line-height:1.2;color:#2b3445}
.pt-edit{position:relative;font-size:20px;overflow:hidden}.pt-edit input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.pt-textbar{display:flex;gap:6px;align-items:center;padding:4px 8px;background:#fff6fb;border-bottom:1px solid #f4d9e6;flex-wrap:wrap}
.pt-textbar select{height:28px;border-radius:6px;border:1px solid #ddd;font:inherit}
.pt-body{display:flex;min-height:0}
.pt-side{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 4px;background:#fbfaff;border-right:1px solid #ebe5f5;width:58px;flex:0 0 58px}
.pt-sl{display:flex;flex-direction:column;align-items:center;gap:4px;border-radius:12px;padding:4px}
.pt-sl input{writing-mode:vertical-lr;direction:rtl;height:130px;width:22px;accent-color:#0067c0}
.pt-sl b{font-size:11px;color:#6a5f80}
.pt-shift{flex-direction:column;height:46px;font-size:16px}.pt-shift small{font-size:10px}
.pt-scroll{flex:1;min-width:0;height:min(64vh,580px);overflow:auto;background:#e8edf4 repeating-conic-gradient(#e3e8f0 0 25%,#edf1f6 0 50%) 0 0/24px 24px;padding:14px}
.pt-stage{position:relative;margin:0 auto;box-shadow:0 2px 10px rgba(40,50,80,.18)}
.pt-cv{position:absolute;inset:0;width:100%;height:100%;image-rendering:auto}
.pt-top{touch-action:none}
.pt-ta{position:absolute;z-index:3;min-width:140px;min-height:1.6em;border:2px dashed #8b6fe0;background:transparent;outline:none;resize:both;padding:2px 4px;line-height:1.25;overflow:hidden}
.pt-layers{width:220px;flex:0 0 220px;background:#fbfaff;border-left:1px solid #ebe5f5;padding:8px;overflow:auto;height:min(64vh,580px)}
.pt-lyh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.pt-ly{display:flex;align-items:center;gap:6px;padding:5px;border-radius:10px;border:2px solid transparent;cursor:pointer;margin-bottom:4px;background:#fff}
.pt-ly.on{border-color:#8b6fe0;background:#f2edff}.pt-ly canvas{border:1px solid #ddd;border-radius:4px;background:#fff}.pt-ly span{flex:1;font-size:12px}
.pt-lybtns{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px}.pt-lybtns .pt-b{font-size:12px;background:#f2edff}
.pt-lytip{font-size:11px;color:#8a7f9e;line-height:1.5}
.pt-status{display:flex;gap:14px;align-items:center;padding:4px 10px;border-top:1px solid #e4def2;background:#fbfaff;color:#6a5f80;font-size:12px;flex-wrap:wrap}
.pt-grow{flex:1}.pt-gtog{display:flex;align-items:center;gap:4px;color:#d0628a}
.pt-menu{position:absolute;z-index:20;background:#fff;border:1px solid #e0d8f4;border-radius:12px;box-shadow:0 10px 26px rgba(60,40,100,.18);padding:6px;display:flex;flex-direction:column;min-width:170px}
.pt-mi{display:flex;align-items:center;gap:8px;border:none;background:transparent;padding:6px 10px;border-radius:8px;cursor:pointer;font:inherit;text-align:left}
.pt-mi:hover{background:#f2edff}.pt-mi.on{background:#e6dcff;font-weight:bold}
.pt-dlg{position:absolute;inset:0;z-index:30;background:rgba(40,30,60,.25);display:grid;place-items:center}
.pt-dlgbox{background:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.2);display:flex;flex-direction:column;gap:10px;min-width:300px}
.pt-dlgrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.pt-dlgrow input[type=number]{width:64px;height:28px;border-radius:6px;border:1px solid #ccc;text-align:center}
.pt-ok{background:#8b6fe0;color:#fff}
.pt-glow{position:relative;z-index:2;box-shadow:0 0 0 3px #ff6fae,0 0 14px 2px rgba(255,111,174,.8)!important;animation:ptGlow 1.1s ease-in-out infinite;border-radius:10px}
@keyframes ptGlow{50%{box-shadow:0 0 0 3px #ffb3d0,0 0 4px 1px rgba(255,111,174,.4)}}
@media (max-width:760px){.pt-layers{position:absolute;right:0;top:120px;z-index:15;height:auto;max-height:60vh;box-shadow:-6px 0 18px rgba(0,0,0,.15)}.pt-scroll{height:56vh}.pc-guide .pc-dog{display:none}}
`;
    document.head.appendChild(st);
  }

  P.mountTab = function (el, hooks) {
    host = el; api = hooks;
    if (!keyBound) { document.addEventListener('keydown', onKey); keyBound = true;
      document.addEventListener('fullscreenchange', onFsChange); document.addEventListener('webkitfullscreenchange', onFsChange);
      const fb = document.getElementById('btnFullscreen');   // 學生自己按「⤡ 縮小」：這次先不要再自動全螢幕
      if (fb) fb.addEventListener('click', () => { if (visible) FS.off = FS.on(); }, true);
      window.addEventListener('pagehide', () => { if (X && !X.finished && view === 'exam') finishExam('leave'); });   // v3.111.0：關網頁、重新整理＝交卷
    }
    try { recoverLive(); if (SC() && SC().recover) SC().recover(api); } catch (e) { console.error(e); }
  };
  P.show = function () { visible = true; try { recoverLive(); if (SC() && SC().recover) SC().recover(api); } catch (e) { console.error(e); } syncFull(); if (view !== 'hub') FS.lock(); if (host && (!host.firstChild || view === 'hub' || view === 'map' || (view === 'scratch' && !SC().inLesson()))) render(); else if (view === 'scratch') SC().resume();
    if (jump && view === 'hub') { const el = document.getElementById(jump); if (el) el.scrollIntoView({ block: 'start' }); }
    jump = ''; };
  // v3.104.0：回到電腦教室首頁，捲到指定的分類。畫圖、闖關、檢定做到一半時不動它（回傳 false）
  let jump = '';
  P.home = function (id) {
    if (view === 'free' || (view === 'lesson' && cur && !cur.finished) || (view === 'exam' && X && !X.finished) || (view === 'scratch' && SC().busy())) return false;
    if (view === 'scratch') SC().leave();
    view = 'hub'; cur = null; jump = id || ''; return true;
  };
  P.hide = function () { if (view === 'scratch') SC().pause();
    if (view === 'exam' && X && !X.finished) finishExam('leave');   // v3.111.0：換到別的分頁＝交卷
    visible = false; FS.off = false; FS.unlock(); syncFull(); const a = document.getElementById('pcAsk'); if (a) a.remove(); try { if (studio) studio.commitAll(); } catch (e) { /* 忽略 */ } };
  // v3.136.0：直接打開某一個檢定的填寫頁（首頁的登入視窗、#exam=paint 連結）；考到一半不會被打斷
  P.openExam = kind => {
    if (view === 'exam' && X && !X.finished) return false;
    if (kind === 'paint') { view = 'examIntro'; cur = null; } else if (kind === 'scr' && SC() && SC().goExam) { if (SC().busy()) return false; view = 'scratch'; cur = null; SC().goExam(); } else return false;
    render(); return true;
  };
  P.inExam = () => !!(view === 'exam' && X && !X.finished) || !!(SC() && SC().inExam && SC().inExam());   // 考試中不要跳出登入視窗
  P.isPlaying = () => visible && ((view === 'lesson' && cur && !cur.finished) || (view === 'exam' && X && !X.finished) || (view === 'scratch' && SC().busy()));
  P.whoForm = { html: whoHtml, bind: bindWho, parse: parseWho, guest };
  P._t = { reportCanvas, canvasToPdf, exam: () => X, startExam, finishExam, onExamEvent, nextTask, goTask, nextOpen, saveLive, recoverLive, devId, historyHtml, data, reward, startLesson, cur: () => cur, studio: () => studio, setView: v => { view = v; render(); }, onEvent, next, parseWho, makeWho, whoMissing, ask, FS };
})();
