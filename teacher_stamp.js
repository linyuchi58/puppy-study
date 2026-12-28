// 《汪汪小精靈 學習小伙伴》老師蓋章：收成績頁（teacher.html）的老師端（v3.11.0）
// 老師用信箱驗證（要在試算表「老師名單」上）→ 拿到老師代碼（投影給學生加入）和蓋章金鑰（只存在這支手機）。
// 掃學生「請老師蓋章」的 QR → 算出 3 位數，手機自動唸「D7，請輸入 四 七 二」（+1～+10 每一種星星數各有一組不重複的 3 位數，學生改不了）。
// v3.11.1：老師 11-25 決定從 6 位數改成 2 位數＋自動唸，學生一天最多試 3 次。
// v3.22.1：老師 11-28 決定改 3 位數（亂猜一次約 1/100），學生錯 5 次鎖 5 小時。
// v3.60.0：老師 12-16 決定星星改 +1～+15，可以勾選「加送抽一次禮物盒」（15×2＝30 組不重複的 3 位數；v3.61.0 再加第 31 組「夾娃娃機最多 10 次，不加星星」），學生 QR 改 PTS3。
//          勾選只記當天，隔天自動取消，避免忘記關。
// v3.69.3：老師 12-18 先在手機設定、再到電腦時卡住 → 設定頁加「已經在別的手機或電腦設定過？」說明（同一個信箱再驗證一次，代碼不變）。
// v3.69.4：老師 12-18 決定拿掉 4 位數「老師密碼」（看代碼、換代碼不用再輸入；換代碼還是會跳確認）。
// v3.112.0：老師 12-28 決定給星星時可以再勾「🕹️ 加送夾娃娃機 2 次」（可以和禮物盒一起勾，也只記當天），61 組不重複的數字；
//          同一位學生一天最多蓋 2 次，兩位老師合計最多 3 次（學生端擋；這裡的清單標「今天第 2 次」）。學生 QR 改 PTS4。
// v3.112.1：老師 12-28 決定數字從 3 個改成 4 個，學生 QR 改 PTS5（還沒更新的學生 PTS2～PTS4 一樣給 3 個）。
// 學生 QR：PTS5.（格式同 PTS2；v3.112.1 起，4 位數）
//          PTS4.（v3.112.0 的學生端，3 位數；過渡期還收）
//          PTS3.（v3.60.0～v3.111.0 的學生端：不能加送夾娃娃機 2 次；過渡期還收）
//          PTS2.<老師指紋>.<裝置>.<日期 yyMMdd>.<亂數>.<年-班-座號，可以空白>（3 位數）
//          PTS2 的學生端還沒更新：最多 +10、不能加送禮物盒；PTS1.…（v3.22.0 以前的學生端，一樣的格式，給 2 位數；過渡期還收）
(function () {
  'use strict';
  const TEST = /[?&]apptest=1/.test(location.search);
  const CFG = window.PUPPY_CLOUD || {};
  const STORE = 'puppyStudy.teacherStamp.v1' + (TEST ? '.selftest' : '');
  const S = window.PuppyStamp;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function load() { try { const x = JSON.parse(localStorage.getItem(STORE) || 'null'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
  const STAR_MAX = 15, DAY_MAX = 2;   // DAY_MAX：同一位學生一天最多蓋幾次（和 app.js 的 TSTAMP_DAY 一樣）
  let st = load();
  function save() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* 忽略 */ } }
  if (!(st.stars >= 1 && st.stars <= STAR_MAX)) st.stars = 3;
  if (!Array.isArray(st.log)) st.log = [];

  // 和學生端（app.js）同一套算法，兩邊要一起改
  const fpOf = key => S.code(key, 'tfp');
  // ver＝學生 QR 的版本。5（4 位數）、4（3 位數）：每 15 組一段（+1～+15）：只有星星、加送禮物盒、加送夾娃娃機 2 次、兩樣都送；第 61 組＝夾娃娃機最多 10 次；
  //   3：第 1～15 組＝+1～+15，第 16～30 組＝+1～+15 再加送禮物盒，第 31 組＝夾娃娃機；2：+1～+10（3 位數）；1：+1～+10（2 位數）
  // 每一組彼此不重複（重複就換下一組），知道其中一組也推不出別組
  function codesOf(key, dev, day, nonce, ver) {
    const L = ver === 1 ? 2 : ver >= 5 ? 4 : 3, tagName = ver === 1 ? 'tstamp2' : ver === 2 ? 'tstamp3' : ver === 3 ? 'tstamp4' : 'tstamp5';
    const out = [], total = ver === 1 || ver === 2 ? 10 : ver === 3 ? STAR_MAX * 2 + 1 : STAR_MAX * 4 + 1;
    for (let n = 1; n <= total; n++) for (let j = 0; ; j++) { const c = S.code(key, [tagName, dev, day, nonce, n, j].join('|')).slice(-L); if (!out.includes(c)) { out.push(c); break; } }
    return out;
  }
  const codeOf = (key, dev, day, nonce, n, ver, gift, claw2) => codesOf(key, dev, day, nonce, ver)[n - 1 + STAR_MAX * ((gift ? 1 : 0) + (claw2 ? 2 : 0))];
  const clawOn = () => st.clawDay === dayStr();   // 「夾娃娃機」也只記當天
  function setClaw(on) { st.clawDay = on ? dayStr() : ''; if (on) st.giftDay = st.claw2Day = ''; save(); }
  const giftOn = () => st.giftDay === dayStr();   // 「加送禮物盒」只記當天
  function setGift(on) { st.giftDay = on ? dayStr() : ''; if (on) st.clawDay = ''; save(); }
  const claw2On = () => st.claw2Day === dayStr();   // 「加送夾娃娃機 2 次」只記當天
  function setClaw2(on) { st.claw2Day = on ? dayStr() : ''; if (on) st.clawDay = ''; save(); }
  // 唸出來：「D7，請輸入 四 七 二」
  const ZH = '零一二三四五六七八九';
  if (typeof st.speak !== 'boolean') st.speak = true;
  function sayCode(row) {
    if (!st.speak || !row || !row.code || !window.speechSynthesis) return;
    try {
      const u = new SpeechSynthesisUtterance(String(row.tag || '').replace(/^\S+\s/, '') + '，請輸入 ' + row.code.split('').map(d => ZH[+d]).join(' '));
      u.lang = 'zh-TW'; u.rate = 0.9;
      const v = speechSynthesis.getVoices().find(x => /zh[-_](TW|Hant)/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^zh/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);        // 一次掃好幾位：會排隊一個一個唸
    } catch (e) { /* 這台不能唸：看畫面 */ }
  }
  // iPhone 要在按鈕按下去的那一刻先「唸」一次，之後才唸得出來
  function unlockSpeech() { try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) { /* 忽略 */ } }
  const tagOf = nonce => '🐶 ' + 'ABCDEFGHJKMNPQRSTUVWXYZ'[parseInt(nonce.slice(0, 2), 16) % 23] + (parseInt(nonce.slice(2, 4), 16) % 9 + 1);
  function dayStr(d) { d = d || new Date(); const z = n => String(n).padStart(2, '0'); return String(d.getFullYear()).slice(2) + z(d.getMonth() + 1) + z(d.getDate()); }
  const ready = () => !!(st.key && st.tcode);
  const online = () => !!CFG.scriptUrl;

  let api = async function (body) {
    const opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' };
    const r = await fetch(CFG.scriptUrl, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  const ERR = {
    not_teacher: '⚠️ 這個信箱還不是老師。請填老師邀請碼，或不填邀請碼直接按「寄驗證碼」送出申請。',
    requested: '📨 已經送出申請！管理者核准後，你會收到通知信，到時候再回來按「寄驗證碼」。（有老師邀請碼的話，填上就不用等）',
    pending: '⏳ 你的申請還在等管理者核准，核准後會收到通知信。（有老師邀請碼的話，填上就不用等）',
    bad_invite: '⚠️ 老師邀請碼不對。請再問一次給你邀請碼的老師；或把邀請碼清空，直接送出申請。',
    req_busy: '⚠️ 今天的申請太多了，請明天再試，或請管理者直接把你加進名單。',
    bad_email: '⚠️ 信箱格式不對', bad_code: '⚠️ 驗證碼不對', expired: '⚠️ 驗證碼過期或試太多次了，請重新寄一封',
    wait: '⚠️ 剛剛才寄過，請等一分鐘', too_many: '⚠️ 這一小時寄太多封了，請晚一點再試', quota: '⚠️ 今天的信已經寄完了，請明天再試',
    auth: '⚠️ 這一台的老師資料已經過期（可能在別的手機或電腦換過代碼）。請按「重新用信箱驗證」，用同一個信箱再驗證一次。'
  };
  let msg = '';
  function setMsg(s) { msg = s; const el = $('tsMsg'); if (el) el.textContent = s; }

  function adopt(r) {
    st.email = r.email; st.name = r.name; st.tcode = r.tcode; st.key = r.key; st.fp = fpOf(r.key);
    save();
  }

  // ── 畫面：③ 老師蓋章 分頁 ──
  function render() {
    const el = $('paneStamp');
    if (!el) return;
    if (!online()) { el.innerHTML = '<div class="card"><h2>👍 老師蓋章</h2><p class="note">老師蓋章要先設定雲端同步（試算表）才能用。</p></div>'; renderBar(); return; }
    if (!ready() || st.verifying) {
      el.innerHTML = `
        <div class="card">
          <h2>👍 老師蓋章：${ready() ? '重新驗證這一台' : '設定這一台手機或電腦'}</h2>
          <p class="note">驗證一次就好，之後這一台就能幫學生蓋章（不用網路）。<br>
            第一次使用：有<b>老師邀請碼</b>就填上，馬上可以用；沒有的話留空，按「寄驗證碼」會送出申請，等管理者核准。</p>
          <div class="ts-other" id="tsOther">
            <b>📱💻 已經在別的手機或電腦設定過了嗎？</b>
            <ol>
              <li>在下面填<b>同一個信箱</b>，邀請碼<b>不用填</b>，按「寄驗證碼」，再把信裡的 6 個數字打進去。</li>
              <li>這樣拿到的是<b>同一組老師代碼</b>，學生<b>不用重新加入</b>，兩台都可以蓋章。</li>
              <li>⚠️ 不要在這一台按「換新的老師代碼」，不然另一台和全班學生都要重新來一次。</li>
            </ol>
          </div>
          <div class="row"><input id="tsMail" type="email" placeholder="老師的信箱" value="${esc(st.email || '')}" style="flex:1;min-width:200px;"></div>
          <div class="row"><input id="tsName" placeholder="稱呼（例如 林老師）" value="${esc(st.askName || '')}" maxlength="20" style="flex:1;min-width:160px;">
            <input id="tsInvite" placeholder="老師邀請碼（有的話）" autocomplete="off" style="flex:1;min-width:140px;"></div>
          <div class="row"><button id="tsSend">寄驗證碼</button></div>
          <div class="row" id="tsCodeRow" ${st.verifying ? '' : 'hidden'}><input id="tsCode" inputmode="numeric" maxlength="6" placeholder="信裡的 6 個數字" style="flex:1;"><button class="main" id="tsVerify">確認</button></div>
          <p class="warn" id="tsMsg" style="color:#7a5200;">${esc(msg)}</p>
          ${ready() ? '<div class="row"><button id="tsCancel">取消</button></div>' : ''}
        </div>`;
      $('tsSend').onclick = sendCode;
      if ($('tsVerify')) $('tsVerify').onclick = verify;
      if ($('tsCancel')) $('tsCancel').onclick = () => { st.verifying = false; save(); setMsg(''); render(); };
      renderBar();
      return;
    }
    const today = dayStr();
    const todays = st.log.filter(x => x.day === today);
    el.innerHTML = `
      <div class="card">
        <h2>👍 老師蓋章（${esc(st.name || '老師')}）</h2>
        <ol class="note" style="margin:4px 0 8px 1.2em;padding:0;line-height:1.8;">
          <li>學生在「自我打卡」頁按「👍 請老師蓋章」，螢幕出現 QR 和號碼牌。</li>
          <li>這裡選好要給幾顆星，按「📷 開始掃描」，一次可以掃好幾台。</li>
          <li>手機會<b>唸出</b>「號碼牌，請輸入 4 個數字」，下面也會列出來，學生自己打進去。每位學生一天最多 2 次（學生加入兩位老師時，兩位合計最多 3 次）。</li>
        </ol>
        <div class="row" style="align-items:center;">
          <b>這次給：</b>
          <div class="ts-stars" id="tsStars">${Array.from({ length: STAR_MAX }, (_, i) => `<button data-n="${i + 1}" class="${!clawOn() && st.stars === i + 1 ? 'on' : ''}">+${i + 1}</button>`).join('')}</div>
          <span>⭐（會記住，下次一樣）</span>
        </div>
        <div class="row" style="align-items:center;">
          <button id="tsClaw" class="ts-claw ${clawOn() ? 'on' : ''}">🕹️ 改送夾娃娃機（不加星星）</button>
          <span class="note">最多夾 10 次，夾到一個就結束；明天會自動回到給星星。</span>
        </div>
        <div class="row" style="align-items:center;" ${clawOn() ? 'hidden' : ''}>
          <label class="ts-gift ${giftOn() ? 'on' : ''}"><input type="checkbox" id="tsGift" ${giftOn() ? 'checked' : ''}> 🎁 加送抽一次禮物盒</label>
          <label class="ts-gift ${claw2On() ? 'on' : ''}"><input type="checkbox" id="tsClaw2" ${claw2On() ? 'checked' : ''}> 🕹️ 加送夾娃娃機 2 次</label>
          <span class="note">勾了以後，接下來掃的每一位都會加送；明天會自動取消勾選。夾娃娃機是額外送的，不算在學生每天 3 個裡面，不保證夾到。</span>
        </div>
        <div class="row" style="align-items:center;"><button class="main" id="tsScan">📷 開始掃描</button>
          <label style="font-weight:800;"><input type="checkbox" id="tsSpeak" ${st.speak ? 'checked' : ''}> 🔊 自動唸出數字</label></div>
        <h2 style="margin-top:14px;">今天蓋的章（${todays.length}）</h2>
        <div class="ts-list" id="tsList">${listHtml(todays)}</div>
      </div>
      <div class="card noprint">
        <h2>🔑 老師代碼</h2>
        <p class="note">學生第一次要在「自我打卡」頁輸入老師代碼加入。</p>
        <div class="row">
          <button id="tsShow">👁 顯示老師代碼（可以投影）</button>
          <button id="tsRotate">🔄 換新的老師代碼</button>
        </div>
        <div class="bigcode" id="tsBig" hidden></div>
        <p class="note">換新代碼後，舊代碼立刻不能用，全班要重新輸入新代碼，<b>你其他的手機或電腦也要重新驗證</b>。</p>
        <p class="note ts-other-tip">📱💻 想在另一台手機或電腦也能蓋章：在那一台打開這一頁的「③ 老師蓋章」，填同一個信箱（${esc(st.email || '')}）收驗證碼就好，邀請碼不用填，也<b>不要</b>換新代碼。學生不用重新加入。</p>
        <div class="row"><button id="tsRe">重新用信箱驗證</button></div>
        <p class="warn" id="tsMsg" style="color:#7a5200;">${esc(msg)}</p>
      </div>`;
    el.querySelectorAll('#tsStars button').forEach(b => b.onclick = () => { st.stars = +b.dataset.n; setClaw(false); render(); });
    $('tsClaw').onclick = () => { setClaw(!clawOn()); render(); };
    $('tsGift').onchange = ev => { setGift(ev.target.checked); render(); };
    $('tsClaw2').onchange = ev => { setClaw2(ev.target.checked); render(); };
    $('tsScan').onclick = () => { unlockSpeech(); if (window.PuppyTeacherHooks && window.PuppyTeacherHooks.scan) window.PuppyTeacherHooks.scan(); };
    $('tsSpeak').onchange = ev => { st.speak = ev.target.checked; save(); if (st.speak) unlockSpeech(); };
    $('tsShow').onclick = () => {
      const big = $('tsBig');
      if (!big.hidden) { big.hidden = true; return; }
      big.textContent = st.tcode.slice(0, 3) + ' ' + st.tcode.slice(3);
      big.hidden = false;
    };
    $('tsRotate').onclick = rotate;
    $('tsRe').onclick = () => { st.verifying = true; save(); setMsg(''); render(); };
    renderBar();
  }
  function listHtml(items) {
    if (!items.length) return '<p class="note">還沒有。</p>';
    return items.slice().reverse().map(x => `
      <div class="ts-row ${x.bad ? 'bad' : ''}">
        <span class="ts-tag">${esc(x.tag || '')}</span>
        <span class="ts-who">${esc(x.who || '')}</span>
        ${x.bad ? `<span class="ts-bad">${esc(x.bad)}</span>` : `<span class="ts-code">${esc(x.code)}</span><span class="ts-n">${x.claw ? '🕹️ 夾娃娃機' : `+${x.n}⭐`}${x.gift ? '🎁' : ''}${x.claw2 ? '🕹️×2' : ''}</span>${x.no > 1 ? `<span class="${x.no > DAY_MAX ? 'ts-bad' : 'note'}">${x.no > DAY_MAX ? '⚠ ' : ''}今天第 ${x.no} 次</span>` : ''}${x.old ? '<span class="ts-bad">學生的網頁是舊版，沒有給到全部，請他重新整理</span>' : ''}`}
      </div>`).join('');
  }
  // 收成績分頁（相機那一頁）上方的小條：掃到的蓋章碼也顯示在這裡
  function renderBar() {
    const bar = $('stampBar');
    if (!bar) return;
    if (!online() || !ready()) { bar.hidden = true; return; }
    bar.hidden = false;
    const todays = st.log.filter(x => x.day === dayStr());
    bar.innerHTML = `<div class="row" style="align-items:center;margin:0;"><b>👍 老師蓋章：這次給</b>
      <select id="tsBarN">${Array.from({ length: STAR_MAX }, (_, i) => `<option value="${i + 1}" ${!clawOn() && st.stars === i + 1 ? 'selected' : ''}>+${i + 1} ⭐</option>`).join('')}<option value="0" ${clawOn() ? 'selected' : ''}>🕹️ 夾娃娃機</option></select>
      <label class="ts-gift ${giftOn() ? 'on' : ''}"><input type="checkbox" id="tsBarGift" ${giftOn() ? 'checked' : ''}> 🎁 加送禮物盒</label>
      <label class="ts-gift ${claw2On() ? 'on' : ''}"><input type="checkbox" id="tsBarClaw2" ${claw2On() ? 'checked' : ''}> 🕹️ 加送夾 2 次</label>
      <label style="font-weight:800;"><input type="checkbox" id="tsBarSpeak" ${st.speak ? 'checked' : ''}> 🔊 唸出</label>
      <span class="note">掃到學生的蓋章 QR，手機會唸出 4 個數字，也列在下面</span></div>
      <div class="ts-list">${listHtml(todays.slice(-8))}</div>`;
    $('tsBarN').onchange = ev => { const n = +ev.target.value; if (n) st.stars = n; setClaw(!n); render(); };
    $('tsBarGift').onchange = ev => { setGift(ev.target.checked); render(); };
    $('tsBarClaw2').onchange = ev => { setClaw2(ev.target.checked); render(); };
    $('tsBarSpeak').onchange = ev => { st.speak = ev.target.checked; save(); if (st.speak) unlockSpeech(); };
  }

  async function sendCode() {
    const email = $('tsMail').value.trim();
    if (!email) { setMsg('請先輸入信箱'); return; }
    st.email = email.toLowerCase(); st.askName = $('tsName').value.trim(); save();
    const invite = $('tsInvite').value.trim();
    setMsg('⏳ 寄信中…');
    let r;
    try { r = await api({ a: 'tSend', email, name: st.askName, invite }); } catch (e) { setMsg('📶 連不上雲端，請確認網路'); return; }
    if (!r.ok) { setMsg(ERR[r.err] || '⚠️ 雲端暫時不能用'); return; }
    st.verifying = true; save();
    setMsg('📧 驗證碼寄出了！收件匣沒有就看「垃圾郵件」。');
    render();
    try { $('tsCode').focus(); } catch (e) { /* 忽略 */ }
  }
  async function verify() {
    const code = $('tsCode').value.replace(/\D/g, '');
    if (code.length !== 6) { setMsg('驗證碼是 6 個數字'); return; }
    setMsg('⏳ 確認中…');
    let r;
    try { r = await api({ a: 'tVerify', email: st.email, code }); } catch (e) { setMsg('📶 連不上雲端，請確認網路'); return; }
    if (!r.ok) { setMsg(ERR[r.err] || '⚠️ 雲端暫時不能用'); return; }
    adopt(r); st.verifying = false; delete st.pin; save();
    setMsg('✅ 設定好了！學生還沒加入的話，按「顯示老師代碼」投影給學生加入；已經在別台設定過的話，老師代碼一樣，學生不用重新加入。');
    render();
  }
  async function rotate() {
    if (!confirm('確定要換新的老師代碼嗎？\n\n換了以後，舊代碼立刻不能用，全班學生都要重新輸入新代碼才能蓋章。')) return;
    setMsg('⏳ 換代碼中…');
    let r;
    try { r = await api({ a: 'tRotate', email: st.email, key: st.key }); } catch (e) { setMsg('📶 連不上雲端，請確認網路'); return; }
    if (!r.ok) { setMsg(ERR[r.err] || '⚠️ 雲端暫時不能用'); return; }
    adopt(r);
    setMsg('✅ 換好了！新的老師代碼已經顯示，請投影給學生重新加入。');
    render();
    const big = $('tsBig'); big.textContent = st.tcode.slice(0, 3) + ' ' + st.tcode.slice(3); big.hidden = false;
  }

  // ── 掃到 QR：是不是學生的蓋章 QR？是的話算出 4 位數（舊版學生 3 或 2 位數）、唸出來 ──
  // 回傳 null（不是蓋章 QR）或 [成功?, 訊息, 一列資料]
  function scan(text) {
    const p = String(text || '').split('.');
    const ver = { PTS1: 1, PTS2: 2, PTS3: 3, PTS4: 4, PTS5: 5 }[p[0]];
    if (!ver) return null;
    if (p.length !== 6 || !/^\d{6}$/.test(p[1]) || !/^[0-9a-f]{6}$/.test(p[2]) || !/^\d{6}$/.test(p[3]) || !/^[0-9a-f]{4}$/.test(p[4])) return [false, '這個蓋章 QR 讀不懂'];
    if (!ready()) return [false, '這支手機還沒設定老師蓋章（到「③ 老師蓋章」設定）'];
    const today = dayStr();
    const tag = tagOf(p[4]);
    const who = /^\d{1,2}-\d{1,2}-\d{1,2}$/.test(p[5]) ? p[5].replace(/^(\d+)-(\d+)-(\d+)$/, '$1 年 $2 班 $3 號') : '';
    let row = st.log.find(x => x.day === today && x.dev === p[2] && x.nonce === p[4] && (x.ver || 3) === ver);   // 學生更新網頁後同一個號碼牌要重算
    if (row) { if (!row.bad && (!row.said || Date.now() - row.said > 4000)) { row.said = Date.now(); sayCode(row); } return [true, `${tag} 已經掃過了：${row.bad || '請輸入 ' + row.code}`, row, 'dup']; }
    row = { day: today, dev: p[2], nonce: p[4], tag, who, ver, at: Date.now() };
    if (p[1] !== st.fp) row.bad = '⚠ 加入的不是你現在的老師代碼，請他重新加入';
    else if (p[3] !== today) row.bad = '⚠ 學生裝置的日期不是今天';
    else {
      const claw = clawOn(), gift = giftOn(), claw2 = claw2On();
      // 今天第幾次：同一台裝置或同一個座號、不同號碼牌的都算
      row.no = new Set(st.log.filter(x => x.day === today && !x.bad && x.nonce !== p[4] && (x.dev === p[2] || (who && x.who === who))).map(x => x.dev + x.nonce)).size + 1;
      row.n = ver >= 3 ? st.stars : Math.min(10, st.stars);
      row.gift = ver >= 3 && gift;
      row.claw2 = ver >= 4 && claw2;
      if ((ver < 3 && (st.stars > 10 || gift || claw)) || (ver < 4 && claw2)) row.old = true;   // 學生端還是舊版，給不了新的
      if (claw && ver >= 3) { row.claw = true; row.gift = row.claw2 = false; row.n = 0; row.code = codesOf(st.key, p[2], p[3], p[4], ver).pop(); }
      else row.code = codeOf(st.key, p[2], p[3], p[4], row.n, ver, row.gift, row.claw2);
    }
    st.log.push(row);
    st.log = st.log.filter(x => x.day >= dayStr(new Date(Date.now() - 7 * 864e5))).slice(-300);
    save();
    render();
    if (!row.bad) { row.said = Date.now(); sayCode(row); }
    return row.bad ? [false, `${tag} ${row.bad}`, row, 'bad'] : [true, `${tag}${who ? '（' + who + '）' : ''}：請輸入 ${row.code}（${row.claw ? '🕹️ 夾娃娃機' : `+${row.n}⭐`}${row.gift ? '＋🎁 禮物盒' : ''}${row.claw2 ? '＋🕹️ 夾 2 次' : ''}）${row.no > 1 ? `今天第 ${row.no} 次` : ''}${row.old ? '⚠ 學生的網頁是舊版，沒有給到全部' : ''}`, row, 'new'];
  }

  window.PuppyTeacherStamp = {
    mount() { render(); },
    render, scan,
    _t: { get st() { return st; }, set api(f) { api = f; }, STAR_MAX, clawOn, setClaw, giftOn, setGift, claw2On, setClaw2, fpOf, codeOf, codesOf, tagOf, unlockSpeech, dayStr, adopt, save, reset() { st = { stars: 3, log: [] }; save(); } }
  };
})();
