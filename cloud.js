// 《汪汪小精靈 學習小伙伴》雲端同步（v3.9.0，學生自由選擇）
// 學生按「用 Google 登入」後，進度會自動存到老師的試算表；換一台裝置登入就拿回同一份進度。
// 沒登入的學生完全照舊：紀錄只存在自己的裝置。
// 設定在 cloud_config.js；沒設定就什麼都不出現、也不會連到 Google。
(function () {
  'use strict';
  const CFG = window.PUPPY_CLOUD || {};
  const TEST = /[?&](selftest|apptest)=1/.test(location.search);
  const ON = !!CFG.scriptUrl && !TEST;          // 有 scriptUrl 就開；clientId 有填才多一顆 Google 登入    // 自動測試時不連真的 Google 和老師的試算表
  const META_KEY = 'puppy_study_cloud_v1' + (TEST ? '_selftest' : '');
  const SESS_KEY = META_KEY + '.sess';
  const PUSH_DELAY = 15000;       // 有新進度後 15 秒自動上傳（期間一直有新進度，最多 60 秒也會傳）
  const PUSH_MAX_WAIT = 60000;
  const PULL_GAP = 120000;        // 離開超過 2 分鐘再回來，就檢查雲端有沒有比較新的
  const GIS_SRC = 'https://accounts.google.com/gsi/client';

  let meta = readMeta();          // { sub, email, key, rev, dirty, shared, sess, last }
  let status = '';                // 畫面上那一行狀態
  let busy = false;
  let timer = 0, firstDirtyAt = 0, retryMs = 30000, hiddenAt = 0;
  let suppress = 0;               // 套用雲端進度時，不要把它當成「新進度」再傳回去
  let changeN = 0;                // 上傳途中又有新進度時，傳完還是要再傳一次
  let box = null;                 // 「搬家碼／備份」頁裡的雲端區塊
  let gisReady = null;
  const SKIP_KEY = META_KEY + '.skip';   // v3.107.0：這個分頁今天按過「先玩」，不再問
  const AWAY = 30 * 60000;        // 離開超過 30 分鐘再回來，再顯示一次現在是誰
  let acctOn = null;              // v3.90.0：雲端有沒有「只打帳號登入」（老師還沒更新 Code.gs 就不顯示）

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 忽略 */ } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* 忽略 */ } }
  function readMeta() { try { const m = JSON.parse(lsGet(META_KEY) || 'null'); return m && m.sub && m.key ? m : null; } catch (e) { return null; } }
  function saveMeta() { if (meta) lsSet(META_KEY, JSON.stringify(meta)); else lsDel(META_KEY); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function app() { return window.PuppyApp; }
  function inExam() { return !!(window.PuppyTyping && window.PuppyTyping.isExam && window.PuppyTyping.isExam()); }
  const inTest = () => { const P = window.PuppyPaint; const R = window.PuppyZhRead; return inExam() || !!(P && P.inExam && P.inExam()) || !!(R && R._t.EX && R._t.EX.isPlaying()) || !!(window.PuppyZhLib && window.PuppyZhLib.EXM && window.PuppyZhLib.EXM.isPlaying()); };   // v3.136.0：小畫家、Scratch 檢定中也不跳出登入
  // 畫面上只顯示信箱的第一個字（同步碼給別人時，別人看不到完整信箱）
  function maskEmail(e) { const m = String(e || '').match(/^(.)[^@]*(@.+)$/); return m ? m[1] + '***' + m[2] : String(e || ''); }
  function hhmm(d) { const z = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`; }

  async function api(body, keepalive) {
    const opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' };
    if (keepalive && opt.body.length < 60000) opt.keepalive = true;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctl) { opt.signal = ctl.signal; setTimeout(() => ctl.abort(), 30000); }
    const r = await fetch(CFG.scriptUrl, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function setStatus(s) { status = s; paintStatus(); }
  function paintStatus() {
    const el = box && box.querySelector('#cloudStatus'); if (el) el.textContent = status;
    const g = document.getElementById('gateMsg'); if (g) g.textContent = status;
  }

  // ── 有新進度（app.js 的 saveState 每次存檔都會呼叫）──
  function changed() {
    if (!ON || !meta || suppress || meta.hold) return;
    changeN++;
    if (!meta.dirty) { meta.dirty = true; saveMeta(); }
    if (!firstDirtyAt) firstDirtyAt = Date.now();
    clearTimeout(timer);
    const wait = Math.max(0, Math.min(PUSH_DELAY, firstDirtyAt + PUSH_MAX_WAIT - Date.now()));
    timer = setTimeout(() => push(false), wait);
    if (!status || /已同步/.test(status)) setStatus('☁️ 有新進度，等一下會自動存到雲端');
  }

  function summaryOf(obj) { return { stars: (obj && obj.stars) || 0, xp: (obj && obj.xp_total) || 0 }; }

  async function push(keepalive, force) {
    if (!meta || busy || meta.hold) return;
    if (!meta.dirty && !force) return;
    clearTimeout(timer);
    busy = true;
    const n0 = changeN, m = meta;
    try {
      const r = await api({ a: 'push', sub: meta.sub, key: meta.key, baseRev: meta.rev, data: app().cloudCopy(), force: !!force }, keepalive);
      if (meta !== m) return;                                 // 等雲端回應時換人登入了：這個回應是上一位的
      if (r.ok) {
        meta.rev = r.cloud.rev; meta.last = Date.now();
        if (changeN === n0) { meta.dirty = false; firstDirtyAt = 0; }
        saveMeta(); retryMs = 30000;
        setStatus(`✅ 已同步（${hhmm(new Date())}）`);
        if (meta.dirty) timer = setTimeout(() => push(false), PUSH_DELAY);
      } else if (r.err === 'conflict') {
        busy = false;
        return autoMerge(r.cloud, r.data);                    // true＝合併好了，要再存一次
      } else if (r.err === 'auth') {
        lostLogin();
      } else {
        setStatus('⚠️ 雲端暫時存不進去，等一下會再試');
        retryLater();
      }
    } catch (e) {
      if (meta !== m) return;
      setStatus('📶 連不上網路，進度先存在這台裝置，等一下會再試');
      retryLater();
    } finally {
      busy = false;
      if (meta && meta !== m && meta.dirty && !meta.hold) { clearTimeout(timer); timer = setTimeout(() => push(false), 1000); }   // 換人登入時被擋下的那一次補傳
    }
  }
  function retryLater() { clearTimeout(timer); timer = setTimeout(() => push(false), retryMs); retryMs = Math.min(retryMs * 2, 10 * 60000); }

  // 打開網頁、或離開一陣子回來：看雲端有沒有比較新的（例如在家裡玩過）
  async function pull() {
    if (!meta || busy || meta.hold) return;
    busy = true;
    const m = meta;
    try {
      const r = await api({ a: 'pull', sub: m.sub, key: m.key, ifRev: m.rev });
      busy = false;
      if (meta !== m) return;
      if (!r.ok) { if (r.err === 'auth') lostLogin(); else setStatus('⚠️ 雲端暫時讀不到，等一下會再試'); return; }
      if (r.same) { setStatus(meta.dirty ? '☁️ 有新進度，等一下會自動存到雲端' : `✅ 已同步（${hhmm(new Date())}）`); if (meta.dirty) push(false); return; }
      if (!meta.dirty) adopt(r.data, r.cloud, '🔄 已經換成雲端上最新的進度囉！');
      else autoMerge(r.cloud, r.data);
    } catch (e) {
      busy = false;
      setStatus('📶 連不上網路，進度先存在這台裝置');
    }
  }

  function adopt(dataText, cloud, say, stash) {
    if (inExam()) { setStatus('⏸ 全班測驗中，測驗結束後再同步'); return false; }
    let obj = null;
    try { obj = JSON.parse(dataText); } catch (e) { obj = null; }
    suppress++;
    let okk = false;
    try { okk = app().adoptCloud(obj, !!stash); } finally { suppress--; }
    if (!okk) { setStatus('⚠️ 雲端的進度沒有通過檢查，先保留這台裝置的進度'); return false; }
    meta.rev = cloud.rev; meta.dirty = false; meta.last = Date.now(); firstDirtyAt = 0; saveMeta();
    setStatus(`✅ 已同步（${hhmm(new Date())}）`);
    if (say) app().say(say);
    return true;
  }

  // ── 兩邊都有新進度：自動合併（對學生最有利，東西只會變多），再把合併後的存上去 ──
  // guest＝這台的是「忘了登入時玩的」：年級、夥伴這些設定用帳號原本的，不要被全新的預設值蓋掉（v3.107.0）
  function autoMerge(cloud, dataText, guest) {
    if (inExam()) { setStatus('⏸ 全班測驗中，測驗結束後再同步'); return false; }
    let obj = null;
    try { obj = JSON.parse(dataText); } catch (e) { obj = null; }
    suppress++;
    let okk = false;
    try { okk = app().mergeCloud(obj, !!guest); } finally { suppress--; }
    if (!okk) { setStatus('⚠️ 雲端的進度沒有通過檢查，先保留這台裝置的進度'); return false; }
    meta.rev = cloud.rev; meta.dirty = true; firstDirtyAt = Date.now(); saveMeta();
    setStatus('🔄 已經把兩邊的進度合在一起，正在存到雲端…');
    app().say(guest ? '🔄 剛剛玩的進度，已經加進你的帳號囉！' : '🔄 已經把你在別的地方玩的進度合在一起囉！');
    setTimeout(() => push(false), 50);
    return true;
  }

  // 登入時這台已經有進度：問是不是自己的（只問這一次；之後兩邊不一樣都自動合併）
  function askOwner(here, mine, notMine) {
    showOverlay(`
      <div style="font-weight:900;font-size:1.2rem;margin-bottom:8px;">☁️ 這台裝置上原本的進度是你的嗎？</div>
      <p style="margin:0 0 12px;color:#5c4b3b;">這台裝置上現在有：⭐ ${here.stars || 0}　經驗值 ${here.xp_total || 0}。<br>
        是你的，就會和你雲端上的進度<b>合在一起</b>（兩邊的都留著）。<br>
        如果是<b>別的同學</b>的（例如電腦教室的共用電腦），選「不是我的」，它會先收起來，你登出後再放回去。</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-green" data-a="mine">是我的，合在一起</button>
        <button class="btn btn-soft" data-a="not">不是我的，先收起來</button>
      </div>`, el => {
      el.querySelector('[data-a=mine]').onclick = () => { hideOverlay(); mine(); };
      el.querySelector('[data-a=not]').onclick = () => { hideOverlay(); notMine(); };
    });
  }

  function showOverlay(html, bind) {
    hideOverlay();
    const d = document.createElement('div');
    d.id = 'cloudOverlay';
    d.style.cssText = 'position:fixed;inset:0;background:rgba(40,30,20,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    d.innerHTML = `<div style="background:#fffaf2;border-radius:22px;max-width:560px;width:100%;max-height:100%;overflow:auto;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.25);">${html}</div>`;
    document.body.appendChild(d);
    if (bind) bind(d);
  }
  function hideOverlay() { const d = document.getElementById('cloudOverlay'); if (d) d.remove(); }

  // ── 登入 ──
  function loadGis() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
    if (gisReady) return gisReady;
    gisReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = GIS_SRC; s.async = true;
      s.onload = () => res(); s.onerror = () => { gisReady = null; rej(new Error('gis')); };
      document.head.appendChild(s);
    });
    return gisReady;
  }

  // ── 三種登入：Google、同步碼、信箱（v3 起信裡直接寄同步碼）──
  const ERR = {
    bad_token: '⚠️ Google 登入沒有成功，請再試一次',
    bad_sync: '⚠️ 找不到這組同步碼，請再檢查一次（8 個字，像 7KQM-2XPA）',
    busy: '⚠️ 現在太多人打錯，請過幾分鐘再試',
    bad_acct: '⚠️ 找不到這個帳號。第一次要先用同步碼登入一次，之後才能只打帳號',
    acct_dup: '⚠️ 這個帳號和別人重複，不能只打帳號登入，請改用同步碼',
    bad_email: '⚠️ 信箱格式不對，請再檢查一次',
    wait: '⏳ 剛剛寄過了，請等一分鐘再按',
    too_many: '⚠️ 這個信箱這一小時寄太多次了，請過一陣子再試',
    quota: '⚠️ 今天的信已經寄完了，請明天再試（已經有同步碼的人可以直接用同步碼登入）',
    bad_code: '⚠️ 驗證碼不對，請再看一次信裡的 6 個數字',
    expired: '⚠️ 驗證碼過期或試太多次了，請重新寄一封'
  };
  let logging = false;                                 // 登入中：連按兩下不會登入兩次
  function sharedChecked() { return !!(box && box.querySelector('#cloudShared') && box.querySelector('#cloudShared').checked); }
  async function tryLogin(body, sh) {
    if (logging || meta) return false;
    const shared = sh === undefined ? sharedChecked() : sh;
    setStatus('⏳ 登入中…');
    let r;
    logging = true;
    try { r = await api(body); } catch (e) { setStatus('📶 連不上雲端，請確認網路後再試一次'); return false; } finally { logging = false; }
    if (!r.ok) { setStatus(ERR[r.err] || '⚠️ 雲端暫時不能用，請稍後再試'); return false; }
    hideOverlay();
    await afterLogin(r, shared, body.acct);
    return true;
  }
  function onCredential(resp) { return tryLogin({ a: 'login', idToken: resp && resp.credential }); }
  function codeLogin(code, sh) { return tryLogin({ a: 'codeLogin', syncCode: code }, sh); }
  function acctLogin(acct, sh) { return tryLogin({ a: 'acctLogin', acct }, sh); }
  // v3.90.0 沒登入：雲端有這個功能才顯示那一格
  async function showAcctBox() {
    if (acctOn === null) { try { const r = await api({ a: 'acctInfo' }); acctOn = !!(r.ok && r.on); } catch (e) { return; } }
    const el = box && box.querySelector('#cloudAcctBox');
    if (el && acctOn) el.style.display = 'block';
  }
  // 用同步碼登入的：自己的帳號、開關、還原舊進度
  async function showAcctPanel() {
    const m = meta;
    if (!m || m.limited) return;
    let r;
    try { r = await api({ a: 'acctInfo', sub: m.sub, key: m.key }); } catch (e) { return; }
    const el = box && box.querySelector('#cloudAcctPanel');
    if (!r.ok || !el || meta !== m) return;
    el.style.display = 'block';
    const how = r.dup ? `你的帳號 <b>${esc(r.acct)}</b> 和別人重複，不能只打帳號登入，請用上面的同步碼。`
      : r.off ? '你已經關掉「只打帳號登入」，只能用同步碼登入。'
        : `不想記同步碼？下次只要輸入帳號 <b style="font-size:1.2rem;">${esc(r.acct)}</b>（信箱 @ 前面那一段）就能登入。<br>知道你帳號的同學也登得進來，不放心可以關掉。`;
    el.innerHTML = `<div style="font-weight:900;margin-bottom:4px;">🙋 只打帳號登入</div>
      <div class="section-sub" style="margin:0 0 8px;">${how}</div>
      ${r.dup ? '' : `<button class="btn btn-soft" id="cloudAcctToggle">${r.off ? '打開' : '關掉'}只打帳號登入</button>`}
      ${(r.bk || []).length ? `<div style="font-weight:900;margin:12px 0 4px;">🕘 進度被別人弄亂了？換回舊的進度</div>
      ${r.bk.map((b, i) => `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px;"><span>${esc(b.t)}：⭐ ${+b.stars}　經驗值 ${+b.xp}</span><button class="btn btn-soft" data-bk="${i}" style="min-height:38px;padding:4px 14px;">換回這份</button></div>`).join('')}` : ''}`;
    const t = el.querySelector('#cloudAcctToggle');
    if (t) t.onclick = async () => {
      t.disabled = true;
      try { const x = await api({ a: 'acctSet', sub: m.sub, key: m.key, on: !!r.off }); if (!x.ok) throw new Error(x.err); setStatus(x.off ? '✅ 關掉了，以後只能用同步碼登入' : '✅ 打開了，以後可以只打帳號登入'); } catch (e) { setStatus('⚠️ 沒有改成功，請稍後再試'); }
      showAcctPanel();
    };
    el.querySelectorAll('[data-bk]').forEach(b => { b.onclick = () => restoreOld(r.bk[+b.dataset.bk]); });
  }
  async function restoreOld(b) {
    if (!await PuppyAsk(`要換回 ${b.t} 的進度嗎？\n\n⭐ ${b.stars}、經驗值 ${b.xp}\n\n現在的進度也會留一份，選錯了可以再換回來。`) || !meta) return;
    if (inExam()) { setStatus('⏸ 全班測驗中，測驗結束後再換'); return; }
    setStatus('⏳ 換回舊的進度…');
    if (meta.dirty) await push(false);                      // 現在的先存上去，雲端才會留到
    if (!meta) return;
    if (meta.dirty || busy) { setStatus('⚠️ 現在的進度還沒存好，請等一下再試'); return; }
    busy = true;
    try {
      const r = await api({ a: 'bkRestore', sub: meta.sub, key: meta.key, rev: b.rev });
      if (!r.ok) { if (r.err === 'auth') lostLogin(); else setStatus('⚠️ 沒有換成功，請稍後再試'); return; }
      if (adopt(r.data, r.cloud, '🕘 已經換回舊的進度囉！')) render(box);
    } catch (e) { setStatus('📶 連不上網路，請稍後再試'); } finally { busy = false; }
  }
  function verifyEmail(email, code) { return tryLogin({ a: 'verifyCode', email, code }); }
  async function sendCode(email) {
    setStatus('⏳ 寄信中…');
    let r;
    try { r = await api({ a: 'sendCode', email }); } catch (e) { setStatus('📶 連不上雲端，請確認網路後再試一次'); return false; }
    if (!r.ok) { setStatus(ERR[r.err] || '⚠️ 雲端暫時不能用，請稍後再試'); return false; }
    // v3.10.1：新版雲端（v3）把同步碼直接寄到信裡；舊版雲端還是寄 6 位數驗證碼
    if (r.mode === 'sync') { setStatus('📧 同步碼寄出了！打開信，把同步碼填到上面「🔑 我已經有同步碼」'); return 'sync'; }
    setStatus('📧 驗證信寄出了！收件匣沒有就看「垃圾郵件」');
    return 'code';
  }

  async function afterLogin(r, shared, acct) {
    // hold：還沒決定這台原本的進度是誰的。決定以前不上傳、不下載，才不會蓋掉帳號裡的進度（v3.107.0）
    meta = { hold: true, has: !!r.hasData, acct: String(acct || r.email || '').normalize('NFKC').trim().toLowerCase().split('@')[0], sub: r.sub, email: r.email, sync: r.syncCode || '', key: r.key, rev: r.cloud.rev, dirty: false, limited: !!r.limited, shared, sess: '', last: 0 };
    if (shared) { meta.sess = String(Date.now()) + Math.random().toString(36).slice(2); ssSet(SESS_KEY, meta.sess); }
    saveMeta();
    status = '✅ 登入成功';
    render(box);
    await settle();
    render(box);
    if (window.PuppyQuiz) window.PuppyQuiz.onLogin();   // v3.63.0：有等著的測驗號碼就打開；看有沒有老師發的星星
  }

  // 登入後決定這台原本的進度怎麼辦。還沒選就關掉網頁、或剛好斷網：下次打開再從這裡接著問
  async function settle() {
    const m = meta;
    if (!m || !m.hold) return;
    clearTimeout(timer);
    const again = () => { if (meta === m) { clearTimeout(timer); timer = setTimeout(settle, 20000); } };
    if (inExam()) { setStatus('⏸ 全班測驗中，測驗結束後再同步'); again(); return; }
    let p = null;
    if (m.has) {
      try { p = await api({ a: 'pull', sub: m.sub, key: m.key }); } catch (e) { p = null; }
      if (meta !== m) return;
      if (p && p.err === 'auth') { lostLogin(); return; }
      if (!p || !p.ok) { setStatus('📶 還沒拿到雲端上的進度，等一下會再試'); again(); return; }
    }
    const here = app().getState();
    const hereHas = (here.xp_total || 0) > 0 || (here.stars || 0) > 0;
    // 做完才放開；沒成功（例如雲端那一份沒通過檢查）就繼續不上傳，不會蓋掉雲端
    const fin = f => () => { if (meta !== m) return; if (f() === false) return again(); delete m.hold; delete m.has; saveMeta(); badge(); if (m.dirty) push(false); };
    // v3.121.0：沒登入時輸入過超級 VIP 的進度是老師展示用的，不可以合併進學生的帳號 → 直接先收起來，登出後放回去
    const demo = hereHas && !!(here.vip && here.vip.on), DEMO = '☁️ 登入成功！這台剛剛是老師的展示進度，已經先收起來，沒有加進你的帳號。';
    const fresh = say => () => { m.dirty = true; app().say(say); };
    if (m.has) {
      if (!hereHas) fin(() => adopt(p.data, p.cloud, '☁️ 登入成功，已經拿回雲端上的進度囉！'))();
      else if (demo) fin(() => adopt(p.data, p.cloud, DEMO, true))();
      else askOwner(here, fin(() => autoMerge(p.cloud, p.data, true)), fin(() => adopt(p.data, p.cloud, '☁️ 登入成功！這台原本的進度先收起來，登出後會放回去。', true)));
    } else if (demo) {
      fin(() => { suppress++; try { app().resetLocal(true); } finally { suppress--; } fresh(DEMO)(); })();
    } else if (hereHas) {
      // 雲端還沒有進度：問這台上的進度是不是自己的（共用電腦上可能是別的同學的）
      askOwner(here, fin(fresh('☁️ 登入成功！之後的進度會自動存到雲端。')),
        fin(() => { suppress++; try { app().resetLocal(true); } finally { suppress--; } fresh('☁️ 登入成功！這台原本的進度先收起來，登出後會放回去。')(); }));
    } else fin(fresh('☁️ 登入成功！之後的進度會自動存到雲端。'))();
  }

  function lostLogin() {
    meta = null; saveMeta();
    setStatus('');
    app().say('☁️ 雲端登入已經失效（可能在別的地方刪除了資料，或登入太多台裝置），請重新登入。');
    render(box);
    gate();
  }

  async function logout(clearLocal) {
    if (!meta) return;
    if (meta.dirty) {
      setStatus('⏳ 先把最新進度存到雲端…');
      for (let i = 0; i < 3 && meta && meta.dirty; i++) if (await push(false) !== true) break;   // 兩邊都有新進度時：合併後再存一次
      if (!meta) return;
      // 沒存上去時不清掉，避免進度不見（對學生最有利）
      if (meta && meta.dirty && !await PuppyAsk('最新的進度還沒存到雲端（可能沒有網路）。\n\n建議先不要登出，等有網路再按一次「登出」。\n\n一定要現在登出嗎？還沒存上去的進度會留在這台裝置。')) return;
      if (meta && meta.dirty) clearLocal = false;
    }
    const m = meta;
    if (m.hold) clearLocal = false;                  // 還沒決定這台的進度是誰的：留著，不要清掉
    try { await api({ a: 'logout', sub: m.sub, key: m.key }); } catch (e) { /* 沒網路也照樣登出 */ }
    meta = null; saveMeta(); clearTimeout(timer); firstDirtyAt = 0;
    if (clearLocal) {
      suppress++; try { app().resetLocal(false); } finally { suppress--; }
      try { if (window.PuppySEL) window.PuppySEL.forget(m.sub); } catch (e) { /* 忽略 */ }   // v3.12.0：這個帳號的心情日記也清掉
    }
    setStatus('');
    app().say(clearLocal ? '👋 已經登出，這台裝置上的進度也清掉了（雲端上還在）。' : '👋 已經登出。');
    render(box);
  }

  async function deleteCloud() {
    if (!meta) return;
    if (!await PuppyAsk('確定要刪除你在雲端上的進度嗎？\n\n刪除後沒辦法復原。這台裝置上的進度會保留。') || !meta) return;
    try {
      const r = await api({ a: 'delete', sub: meta.sub, key: meta.key });
      if (!r.ok && r.err !== 'auth') { PuppyAsk.tell('現在刪不了，請稍後再試。'); return; }
    } catch (e) { PuppyAsk.tell('連不上網路，現在刪不了，請稍後再試。'); return; }
    meta = null; saveMeta(); clearTimeout(timer);
    setStatus('');
    app().say('🗑 雲端上的進度已經刪除了。');
    render(box);
  }

  // ── v3.107.0 打開先問帳號（可以先玩）、上方名牌（老師 12-26：學生會忘記登入，當天的進度就漏掉）──
  // 同一班的帳號開頭常常一樣，所以名牌顯示第一個字和最後三個字
  function who() {
    const a = meta && meta.acct || '';
    if (a && !a.includes('*')) return a.length <= 4 ? a : a[0] + '…' + a.slice(-3);
    return maskEmail(meta && meta.email).split('@')[0];
  }
  function badge() {
    const b = document.getElementById('whoBadge');
    if (!b) return;
    b.hidden = !ON;
    b.classList.toggle('off', !meta);
    b.textContent = meta ? '👤 ' + who() : '🔑 還沒登入';
    b.title = meta ? '現在記在這個帳號。按一下可以登出、換人' : '按一下登入，進度才會記在你的帳號';
    b.onclick = () => { if (inTest()) return; if (meta) { if (meta.hold) settle(); else whoMenu(); } else gate(true); };
    const A = window.PuppyA2HS;
    if (A && A.refresh) A.refresh();                 // iPad「加到主畫面」登入後才出現
  }
  const today = () => new Date().toDateString();
  // v3.136.0（老師 12-29）：來考檢定的不用登入，直接進去填班級座號
  const examBtns = () => (window.PuppyExams ? `<div style="margin-top:14px;padding-top:12px;border-top:2px dashed #e6d8c8;"><div style="font-weight:900;margin-bottom:8px;">🎓 今天是來考檢定的？不用登入，直接考！</div><div style="display:flex;gap:10px;flex-wrap:wrap;"><button class="btn btn-orange" data-gexam="paint" style="min-height:48px;">🎨 小畫家檢定</button><button class="btn btn-orange" data-gexam="scr" style="min-height:48px;">🧩 Scratch 檢測</button><button class="btn btn-orange" data-gexam="read" style="min-height:48px;">📖 閱讀評量</button><button class="btn btn-orange" data-gexam="lib" style="min-height:48px;">🏮 圖書館檢測</button></div><form data-gcode="1" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;"><b>🔢 老師給的測驗碼</b><input inputmode="numeric" maxlength="11" autocomplete="off" aria-label="老師給的測驗碼" style="width:9em;font-size:1.3rem;padding:6px 10px;border-radius:12px;border:3px solid #74c0fc;"><button class="btn btn-orange" style="min-height:48px;">開始測驗</button><span role="status" style="font-weight:800;color:#b3421f;"></span></form></div>` : '');
  // force＝學生自己按的；不然今天按過「先玩」、沒網路、測驗中都不問
  function gate(force) {
    if (!ON || meta || inTest() || document.getElementById('cloudOverlay')) return;
    if (!force && window.PuppyExams && window.PuppyExams.shared()) return;   // v3.143.0：從分享連結來的別校學生，不問登入
    if (!force && (ssGet(SKIP_KEY) === today() || navigator.onLine === false || document.querySelector('#modalBackdrop.open'))) return;
    status = '';
    showOverlay(`
      <div style="font-weight:900;font-size:1.5rem;margin-bottom:6px;">👋 你是誰？</div>
      <p style="margin:0 0 10px;font-size:1.1rem;line-height:1.7;">輸入<b>同步碼</b>或<b>帳號</b>，用哪一個都可以，今天的進度才會記下來。</p>
      <form id="gateForm" style="display:flex;gap:10px;flex-wrap:wrap;">
        <input id="gateIn" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="同步碼或帳號" aria-describedby="gateDiff" placeholder="同步碼或帳號"
          style="flex:1;min-width:180px;font-size:1.5rem;padding:10px 14px;border-radius:14px;border:3px solid #2fa86b;">
        <button class="btn btn-green" id="gateGo" style="min-height:58px;font-size:1.2rem;">登入</button>
      </form>
      <label style="display:flex;align-items:center;gap:8px;font-weight:700;margin:10px 0 0;cursor:pointer;"><input type="checkbox" id="gateShared" style="width:22px;height:22px;"> 這是電腦教室的電腦，關掉網頁就自動登出</label>
      <p id="gateMsg" role="status" style="min-height:1.6em;margin:8px 0;font-weight:800;color:#b3421f;"></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-soft" id="gateSkip" style="min-height:48px;">🎮 先玩，等一下再登入</button>
        <button class="btn btn-soft" id="gateHelp" style="min-height:48px;">🔑 第一次用，或忘記了</button>
      </div>${examBtns()}
      <div id="gateDiff" class="gate-diff">
        <div><b>🔑 用同步碼</b><small>像 7KQM-2XPA</small><span>✅ 進度會存起來</span><span>✅ 可以放立牌照片</span><span>✅ 可以換回舊進度</span></div>
        <div><b>🙋 用帳號</b><small>信箱 @ 前面，像 110234</small><span>✅ 進度一樣會存起來</span><span>❌ 不能放立牌照片</span><span>❌ 不能換回舊進度</span></div>
      </div>`, el => {
      const q = i => el.querySelector(i);
      const leave = () => { ssSet(SKIP_KEY, today()); hideOverlay(); };
      q('#gateForm').onsubmit = async ev => {
        ev.preventDefault();
        const v = q('#gateIn').value.normalize('NFKC').replace(/[‐-―−]/g, '-').trim(), go = q('#gateGo');
        if (!v) { setStatus('請先輸入同步碼或帳號'); q('#gateIn').focus(); return; }
        if (go.disabled) return;
        go.disabled = true;
        // v3.131.1 同一格可以打同步碼或帳號：長得像同步碼的（8 個字，沒有 0 1 I L O）先當同步碼，
        // 登入後功能才完整；找不到、又沒有「-」的，再當帳號
        const sh = q('#gateShared').checked, code = /^[2-9a-hjkmnp-z]{4}[-\s]*[2-9a-hjkmnp-z]{4}$/i.test(v), dash = /[-\s]/.test(v);
        if (!code) await acctLogin(v, sh);
        else if (!await codeLogin(v, sh) && !dash && !meta && status === ERR.bad_sync) await acctLogin(v, sh);
        if (!meta && /^⚠️ 找不到/.test(status)) setStatus('⚠️ 找不到這組同步碼或帳號。請再檢查一次；第一次用請按下面的「🔑 第一次用，或忘記了」');
        go.disabled = false;
      };
      q('#gateSkip').onclick = leave;
      q('#gateHelp').onclick = () => { leave(); app().openLogin(); };
      el.querySelectorAll('[data-gcode]').forEach(f => { f.onsubmit = e => { e.preventDefault(); const T = window.PuppyTestCode, i = f.querySelector('input'), c = i.value.replace(/[\s-]/g, ''), Q = window.PuppyQuiz; if (T && T.decode(c)) { leave(); T.go(c); } else if (/^\d{4}$/.test(c) && Q && Q.open) { leave(); Q.open(c); } else f.querySelector('span').textContent = '數字不對，請再看一次老師的測驗碼。'; }; });   // v3.153.0
      el.querySelectorAll('[data-gexam]').forEach(b => { b.onclick = () => { leave(); app().openExam(b.dataset.gexam); }; });
      setTimeout(() => { if (q('#gateIn').isConnected && !/iP(hone|ad|od)|Android/.test(navigator.userAgent)) q('#gateIn').focus(); }, 50);
    });
  }
  // 登入中按名牌：看是誰、換人
  function whoMenu() {
    showOverlay(`
      <div style="font-weight:900;font-size:1.4rem;margin-bottom:6px;">👤 現在是 ${esc(who())} 的進度</div>
      <p style="margin:0 0 14px;font-size:1.1rem;">不是你嗎？先換人，才不會記到別人的帳號。</p>
      <p id="gateMsg" role="status" style="margin:0 0 8px;font-weight:800;"></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-green" id="whoOk" style="min-height:52px;">✅ 是我，繼續</button>
        <button class="btn btn-soft" id="whoSwap" style="min-height:52px;">👋 不是我，換人</button>
      </div>`, el => {
      el.querySelector('#whoOk').onclick = hideOverlay;
      el.querySelector('#whoSwap').onclick = async ev => {
        ev.currentTarget.disabled = true;
        await logout(true);                          // 先把上一位的進度存好，再從這台清掉
        hideOverlay();
        if (!meta) gate(true);
      };
    });
  }
  // 打開時顯示幾秒「現在是誰的進度」。按「是我沒錯！」馬上關掉；不按也會自己消失（v3.114.1）
  function greet() {
    const old = document.getElementById('whoToast'); if (old) old.remove();
    if (!meta || meta.hold || inTest() || document.getElementById('cloudOverlay')) return;
    const d = document.createElement('div');
    d.id = 'whoToast'; d.className = 'who-toast'; d.setAttribute('role', 'status');
    d.innerHTML = `<span>👤 現在是 <b>${esc(who())}</b> 的進度</span><span class="who-btns"><button type="button" class="btn btn-green" data-w="ok">是我沒錯！</button><button type="button" class="btn btn-soft" data-w="no">不是我，換人</button></span>`;
    d.querySelector('[data-w=ok]').onclick = () => d.remove();
    d.querySelector('[data-w=no]').onclick = () => { d.remove(); if (meta && !inExam()) whoMenu(); };
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 8000);
  }

  // ── 「搬家碼／備份」頁裡的區塊 ──
  function render(el) {
    badge();
    box = el || box;
    if (!box) return;
    if (!ON) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (meta) {
      box.innerHTML = `
        <div class="card-box">
          <div class="section-title"><span>☁️ 雲端同步（已登入）</span></div>
          <p class="section-sub" style="margin-bottom:6px;">帳號：<b>${esc(maskEmail(meta.email))}</b>${meta.shared ? '（共用電腦：關掉網頁後會自動登出）' : ''}</p>
          ${meta.sync ? `<div style="background:#fff4c2;border-radius:14px;padding:10px 14px;margin:6px 0 10px;">
            <div style="font-weight:800;">🔑 你的同步碼</div>
            <div id="cloudSyncCode" style="font-size:1.8rem;font-weight:900;letter-spacing:.12em;font-family:monospace;">${esc(meta.sync)}</div>
            <div class="section-sub" style="margin:0;">在別的電腦、平板輸入這組就能接著玩。請抄下來或拍照留著；忘記了可以用信箱找回。</div>
          </div>` : ''}
          ${meta.limited ? '<p class="section-sub" style="margin-bottom:6px;">你是只打帳號登入的。要看同步碼、換回舊進度、放立牌照片或刪除雲端資料，請登出後改用同步碼登入。</p>'
          : '<div id="cloudAcctPanel" style="display:none;background:#eef6ff;border:2px solid #bcd9f5;border-radius:14px;padding:10px 14px;margin:0 0 10px;"></div>'}
          <p class="section-sub" id="cloudStatus" style="font-weight:800;margin-bottom:10px;">${esc(status || (meta.dirty ? '☁️ 有新進度，等一下會自動存到雲端' : '✅ 已同步'))}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-green" id="cloudSyncNow">🔄 立刻同步</button>
            <button class="btn btn-soft" id="cloudLogout">👋 登出</button>
          </div>
          <p class="section-sub" style="margin-top:8px;font-size:.85rem;">登出後，這台裝置會回到你登入前的樣子；你的進度留在雲端，下次登入就拿回來。</p>
          <p class="section-sub" style="margin-top:12px;font-size:.85rem;">
            進度存在老師的 Google 試算表，有帳號編號、信箱和學習進度（考過小畫家、Scratch 檢定、閱讀評量的，也有當時填的年班、座號、姓名）。
            ${meta.limited ? '' : '<a href="#" id="cloudDelete" style="color:#c0392b;">刪除我的雲端資料</a>'}
          </p>
        </div>`;
      showAcctPanel();
      box.querySelector('#cloudSyncNow').onclick = async () => { setStatus('⏳ 同步中…'); if (meta.dirty) await push(false); else await pull(); };
      // v3.10.2：只有一個登出鈕，一律清掉這台裝置上這個帳號的進度（老師 11-24 決定），進度在雲端
      box.querySelector('#cloudLogout').onclick = async () => {
        if (meta && meta.sync && !await PuppyAsk('確定要登出嗎？\n\n你的同步碼是：' + meta.sync + '\n（信箱裡的信也有）下次輸入同步碼，就能拿回進度。')) return;
        logout(true);
      };
      const del = box.querySelector('#cloudDelete');
      if (del) del.onclick = ev => { ev.preventDefault(); deleteCloud(); };
    } else {
      box.innerHTML = `
        <div class="card-box">
          <div class="section-title"><span>☁️ 在學校、家裡都玩同一份進度（自由選擇）</span></div>
          <p class="section-sub">
            登入後進度會自動存到雲端，換一台電腦或平板登入就能接著玩。<b>不登入也完全沒關係</b>，進度會照常存在這台裝置。
            會存的只有：信箱、學習進度（星星、經驗值、練習紀錄、狗狗；考過小畫家、Scratch 檢定、閱讀評量的，還有當時填的年班、座號、姓名），隨時可以刪除。
            <a href="./privacy.html" target="_blank" rel="noopener">隱私權政策</a>
          </p>
          <label style="display:flex;align-items:center;gap:8px;font-weight:800;margin:8px 0 12px;cursor:pointer;">
            <input type="checkbox" id="cloudShared" style="width:22px;height:22px;"> 這是共用電腦（電腦教室），關掉網頁就自動登出
          </label>
          <div style="display:grid;gap:12px;">
            <div id="cloudAcctBox" style="display:none;background:#eef6ff;border:2px solid #bcd9f5;border-radius:16px;padding:12px 14px;">
              <div style="font-weight:900;margin-bottom:6px;">🙋 只打帳號登入（信箱 @ 前面那一段）</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="cloudAcctIn" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="例如 110234"
                  style="flex:1;min-width:160px;font-size:1.3rem;padding:8px 12px;border-radius:12px;border:2px solid #d8c8b4;">
                <button class="btn btn-green" id="cloudAcctGo">登入</button>
              </div>
              <div class="section-sub" style="margin:6px 0 0;font-size:.85rem;">第一次要先用下面的同步碼登入一次。只能登入自己的帳號喔！</div>
            </div>
            <div id="cloudSyncBox" style="background:#fffaf2;border:2px solid #e6d9c8;border-radius:16px;padding:12px 14px;">
              <div style="font-weight:900;margin-bottom:6px;">🔑 我已經有同步碼</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="cloudSyncIn" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 7KQM-2XPA"
                  style="flex:1;min-width:160px;font-size:1.3rem;letter-spacing:.1em;padding:8px 12px;border-radius:12px;border:2px solid #d8c8b4;font-family:monospace;text-transform:uppercase;">
                <button class="btn btn-green" id="cloudSyncGo">登入</button>
              </div>
            </div>
            <div style="background:#fffaf2;border:2px solid #e6d9c8;border-radius:16px;padding:12px 14px;">
              <div style="font-weight:900;margin-bottom:6px;">📧 第一次使用，或忘記同步碼：把同步碼寄到信箱</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="cloudMailIn" type="email" autocomplete="email" placeholder="你的信箱（學校信箱也可以）"
                  style="flex:1;min-width:200px;font-size:1.05rem;padding:8px 12px;border-radius:12px;border:2px solid #d8c8b4;">
                <button class="btn btn-soft" id="cloudMailGo">寄同步碼</button>
              </div>
              <div class="section-sub" style="margin:6px 0 0;font-size:.85rem;">⚠️ 信常常會被放進「垃圾郵件」，收件匣沒看到請去那裡找。收到的信請留著，忘記同步碼時回來找。</div>
              <div id="cloudSpamTip" style="display:none;margin-top:10px;background:#fff1d6;border:3px solid #f08c00;border-radius:16px;padding:12px 14px;">
                <div style="font-weight:900;font-size:1.15rem;color:#b35900;">📬 信寄出了！收件匣找不到，請一定要看「垃圾郵件」！</div>
                <div style="margin-top:6px;line-height:1.7;">
                  ・寄件人：<b>汪汪小精靈 學習小伙伴</b><br>
                  ・主旨：<b id="cloudMailSubj">【汪汪小精靈 學習小伙伴】你的同步碼：XXXX-XXXX</b><br>
                  ・Gmail：左邊選單按「<b>更多</b>」→「<b>垃圾郵件</b>」。找到後按「<b>回報為非垃圾郵件</b>」，下次就會進收件匣。<br>
                  ・信可能要等 1～2 分鐘才會到。
                </div>
                <div id="cloudSyncHow" style="margin-top:8px;font-weight:900;font-size:1.05rem;color:#1f7a4c;">👆 收到信後，把信裡的同步碼填到上面「🔑 我已經有同步碼」，按「登入」。<br>⭐ 這封信請留著，不要刪掉；也可以把同步碼抄在聯絡簿。</div>
              </div>
              <div id="cloudCodeRow" style="display:none;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <input id="cloudCodeIn" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="信裡的 6 個數字"
                  style="flex:1;min-width:160px;font-size:1.3rem;letter-spacing:.2em;padding:8px 12px;border-radius:12px;border:2px solid #d8c8b4;">
                <button class="btn btn-green" id="cloudCodeGo">確認</button>
              </div>
            </div>
            ${CFG.clientId ? `<div style="padding:0 4px;"><div class="section-sub" style="margin-bottom:6px;">有私人 Gmail 也可以直接：</div><div id="cloudBtn" style="min-height:44px;"></div></div>` : ''}
          </div>
          <p class="section-sub" id="cloudStatus" style="font-weight:800;margin-top:10px;">${esc(status)}</p>
        </div>`;
      const q = id => box.querySelector(id);
      showAcctBox();
      q('#cloudAcctGo').onclick = () => { const v = q('#cloudAcctIn').value.normalize('NFKC').trim(); if (v) acctLogin(v); else setStatus('請先輸入帳號（信箱 @ 前面那一段）'); };
      q('#cloudAcctIn').onkeydown = ev => { if (ev.key === 'Enter') q('#cloudAcctGo').click(); };
      q('#cloudSyncGo').onclick = () => { const v = q('#cloudSyncIn').value.trim(); if (v) codeLogin(v); else setStatus('請先輸入同步碼'); };
      q('#cloudSyncIn').onkeydown = ev => { if (ev.key === 'Enter') q('#cloudSyncGo').click(); };
      q('#cloudMailGo').onclick = async () => {
        const email = q('#cloudMailIn').value.trim();
        if (!email) { setStatus('請先輸入信箱'); return; }
        const b = q('#cloudMailGo'); b.disabled = true;
        const sent = await sendCode(email);
        if (sent) q('#cloudSpamTip').style.display = 'block';
        if (sent === 'sync') {
          const sb = q('#cloudSyncBox'); sb.style.border = '3px solid #2fa86a'; sb.style.background = '#effaf3';
          q('#cloudSyncIn').focus();
        } else if (sent) {   // 舊版雲端：還是輸入 6 位數驗證碼
          q('#cloudMailSubj').textContent = '【汪汪小精靈 學習小伙伴】你的驗證碼：六個數字';
          q('#cloudSyncHow').style.display = 'none';
          q('#cloudCodeRow').style.display = 'flex'; q('#cloudCodeIn').focus();
        }
        let left = sent ? 60 : 0;
        const tick = () => { if (!b.isConnected) return; if (left > 0) { b.textContent = `再寄一次（${left}）`; left--; setTimeout(tick, 1000); } else { b.disabled = false; b.textContent = sent ? '再寄一次' : '寄同步碼'; } };
        tick();
      };
      q('#cloudMailIn').onkeydown = ev => { if (ev.key === 'Enter') q('#cloudMailGo').click(); };
      q('#cloudCodeGo').onclick = () => {
        const code = q('#cloudCodeIn').value.replace(/\D/g, '');
        if (code.length !== 6) { setStatus('驗證碼是 6 個數字'); return; }
        verifyEmail(q('#cloudMailIn').value.trim(), code);
      };
      q('#cloudCodeIn').onkeydown = ev => { if (ev.key === 'Enter') q('#cloudCodeGo').click(); };
      const target = q('#cloudBtn');
      if (target) {
        loadGis().then(() => {
          const g = window.google.accounts.id;
          g.initialize({ client_id: CFG.clientId, callback: onCredential, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
          g.renderButton(target, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'zh-TW' });
        }).catch(() => { target.innerHTML = '<span class="section-sub">連不上 Google 登入（可能沒有網路，或學校網路擋住了）。</span>'; });
      }
    }
    paintStatus();
  }

  // ── 共用電腦：上一位同學關掉網頁後，下一次打開時先把他的進度存上去、再登出、清掉 ──
  function sameSessionAlive() {
    return new Promise(res => {
      if (!meta || !meta.sess) return res(false);
      if (ssGet(SESS_KEY) === meta.sess) return res(true);
      if (typeof BroadcastChannel !== 'function') return res(false);
      const ch = new BroadcastChannel(META_KEY);
      let done = false;
      ch.onmessage = ev => { if (ev.data && ev.data.sess === meta.sess) { done = true; ssSet(SESS_KEY, meta.sess); ch.close(); res(true); } };
      ch.postMessage({ q: 'sess?' });
      setTimeout(() => { if (!done) { ch.close(); res(false); } }, 500);
    });
  }
  function answerSessionPings() {
    if (typeof BroadcastChannel !== 'function') return;
    const ch = new BroadcastChannel(META_KEY);
    ch.onmessage = ev => { if (ev.data && ev.data.q === 'sess?' && meta && meta.shared && ssGet(SESS_KEY) === meta.sess) ch.postMessage({ sess: meta.sess }); };
  }

  async function start() {
    if (!ON) return;
    answerSessionPings();
    listen();
    badge();
    if (meta && meta.shared && !(await sameSessionAlive())) {
      // 上一位同學的共用電腦登入：先存上去（他最後玩的就在這台），再登出、清掉
      const m = meta;
      if (m.dirty) { try { await api({ a: 'push', sub: m.sub, key: m.key, baseRev: m.rev, data: app().cloudCopy(), force: true }); } catch (e) { /* 沒網路：保留，下次再試 */ return; } }
      try { await api({ a: 'logout', sub: m.sub, key: m.key }); } catch (e) { /* 忽略 */ }
      meta = null; saveMeta();
      suppress++; try { app().resetLocal(false); } finally { suppress--; }
      return;
    }
    if (meta && meta.hold) await settle(); else if (meta) pull();
  }
  function listen() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (meta && meta.dirty) push(true); return; }
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      if (!meta) { gate(); return; }                 // 隔天再打開同一個分頁：再問一次
      if (away > PULL_GAP) pull();
      if (away > AWAY) greet();
    });
    window.addEventListener('pagehide', () => { if (meta && meta.dirty) push(true); });
  }

  window.PuppyCloud = {
    on: ON, changed, render, start,
    login: v => (/^A:/.test(v) ? acctLogin(v.slice(2)) : codeLogin(v)),   // v3.106.0：從 iPad 主畫面圖示第一次打開時自動登入；A:＝只打帳號登入的
    gate, greet, hello: () => { if (meta) greet(); else gate(); },
    skip: () => ssSet(SKIP_KEY, today()),   // v3.136.0：從檢定連結打開的，這次不問登入
    signedIn: () => !!meta, meta: () => meta, status: () => status,
    _t: { push, pull, onCredential, codeLogin, acctLogin, sendCode, verifyEmail, logout, deleteCloud, autoMerge, adopt, settle, who, whoMenu }
  };
})();
