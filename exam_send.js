// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》🎓 檢定共用：沒登入也能考、成績送到老師的雲端（老師 12-29）
// 老師原話：「能否讓沒有登入的學生，也可以直接參加小畫家、scratch以及未來類似性質的檢定測驗？」
// 用法：交卷後呼叫 PuppyExams.submit('paint'｜'scr'｜…, 紀錄)。
//   ・有登入：成績跟著學生的雲端進度走（和以前一樣），這裡只補上裝置代碼、電腦 IP。
//   ・沒登入：給一個成績編號（gid），放進這台的「待送匣」馬上送；沒送成功（沒網路、雲端還沒更新）會自動再送，雲端看編號，同一份不會記兩次。
// 電腦 IP：只有電腦教室設定過「允許本網站讀取內部 IP」的 Chrome／Edge 讀得到（教室電腦設定／允許檢定記錄電腦IP.reg）；
//   讀不到就空白，不影響考試。只送到老師自己的試算表，不經過別的網站。
// 直接連結：網址後面加 #exam=paint、#exam=scr、#exam=read（閱讀評量）、#exam=lib（圖書館點燈任務），打開就是檢定的填寫班級座號頁，不會先問登入。#go=lib 打開圖書館探險隊。
// 分享給別校（v3.143.0，老師 12-29 選「只顯示在螢幕，舊的檢測也一起改」）：網址有 ?share=1 就是分享版，沒登入的學生交卷只顯示在螢幕，不送、也不記 IP。
//   照原本網址來的（這位老師自己的學生）沒登入照舊會送。別校的人開到原本網址時，填資料那一頁有按鈕可以改成「只顯示在螢幕」。這個分頁關掉就恢復。說明頁：share.html。
(function () {
  'use strict';
  const KEY = 'puppyStudy.examOut', DEV = 'puppyStudy.paintDev', MAX = 80;
  const TEST = /[?&](selftest|apptest)=1/.test(location.search);
  const CFG = () => window.PUPPY_CLOUD || {};
  const signedIn = () => window.PuppyExams.signedIn();
  const real = () => { const C = window.PuppyCloud; return !!(C && C.signedIn && C.signedIn()); };
  const SHARE = 'puppyStudy.share';
  let shareOn = /[?&]share=1(&|$)/.test(location.search);
  try { if (shareOn) sessionStorage.setItem(SHARE, '1'); else shareOn = sessionStorage.getItem(SHARE) === '1'; } catch (e) { /* 忽略 */ }
  const shared = () => shareOn && !signedIn();       // 有登入的學生：成績跟著他自己的帳號，和分享版無關
  function setShare(v) { shareOn = !!v; try { if (v) sessionStorage.setItem(SHARE, '1'); else sessionStorage.removeItem(SHARE); } catch (e) { /* 忽略 */ } }
  const get = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(x => x && x.id && x.rec) : []; } catch (e) { return []; } };
  const put = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); return true; } catch (e) { return false; } };
  const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
  function dev() { try { let v = localStorage.getItem(DEV); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem(DEV, v); } return v; } catch (e) { return ''; } }

  // ── 電腦的內部 IP（瀏覽器平常會藏起來，藏起來就回空字串）──
  let ip = '', ipJob = null;
  function pickIp(list) {
    const v4 = list.filter(x => /^(\d{1,3}\.){3}\d{1,3}$/.test(x) && !/^(127|0|169\.254)\./.test(x));
    return v4.find(x => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x)) || v4[0] || '';
  }
  function readIp() {
    if (shared()) return Promise.resolve('');
    return ipJob || (ipJob = new Promise(res => {
      const R = window.RTCPeerConnection, got = []; let pc = null, end = false;
      const fin = () => { if (end) return; end = true; try { if (pc) pc.close(); } catch (e) { /* 忽略 */ } ip = pickIp(got); res(ip); };
      if (!R || TEST) { fin(); return; }
      try {
        pc = new R({ iceServers: [] });           // 沒有指定任何伺服器：不會連到外面，只問這台電腦自己
        pc.createDataChannel('x');
        pc.onicecandidate = e => { if (!e.candidate) { fin(); return; } const c = String(e.candidate.candidate || '').split(' '); if (c[7] === 'host') got.push(c[4]); };
        pc.createOffer().then(o => pc.setLocalDescription(o)).catch(fin);
        setTimeout(fin, 3000);
      } catch (e) { fin(); }
    }));
  }

  // ── 待送匣 ──
  let post = async body => {
    const c = typeof AbortController === 'function' ? new AbortController() : null, t = c && setTimeout(() => c.abort(), 30000);
    try {
      const o = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: c ? c.signal : undefined };
      if (document.visibilityState === 'hidden' && o.body.length < 60000) o.keepalive = true;   // 關網頁時也盡量送出去
      const r = await fetch(CFG().scriptUrl, o); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json();
    } finally { clearTimeout(t); }
  };
  const done = {};            // 這次打開網頁送成功的：{ 編號: 1 }；雲端不收的：-1
  let busy = false, timer = 0, wait = 0;
  const held = {};            // 雲端程式還沒更新、暫時不收的編號
  const on = () => !!CFG().scriptUrl && !TEST;
  function plan(ms) { clearTimeout(timer); timer = 0; if (get().length) timer = setTimeout(flush, ms); }
  async function flush() {
    if (busy || !on() || !get().length) return;
    if (navigator.onLine === false) { plan(60e3); return; }
    busy = true; clearTimeout(timer);
    let fail = '';
    for (const x of get()) {
      let r = null; try { r = await post({ a: 'exSubmit', id: x.id, t: x.t, rec: x.rec }); } catch (e) { fail = 'net'; break; }
      if (r && (r.ok || r.err === 'bad')) { done[x.id] = r.ok ? 1 : -1; put(get().filter(y => y.id !== x.id)); paint(); continue; }
      fail = (r && r.err) || 'net';                          // bad_action／bad_kind：雲端還沒更新，先留著；busy、server：晚一點再送
      if (/^bad_/.test(fail)) held[x.id] = 1;
      if (fail !== 'bad_kind') break;
    }
    busy = false; paint();
    if (!fail) { wait = 0; if (get().length) plan(1000); return; }
    // 全班同時交卷時不要一起重送：等待時間越來越長，再加一點隨機
    wait = /^bad_|busy/.test(fail) ? 600e3 : Math.min(600e3, wait ? wait * 2 : 8e3);
    plan(wait * (0.7 + Math.random() * 0.6));
  }
  function text(rec) {
    if (rec && rec.sh) return '📋 這個成績只顯示在畫面上，沒有送出去。請舉手，讓老師把分數抄下來。';
    if (!rec || !rec.gid) return '';
    if (done[rec.gid] === 1) return '📮 成績已經送給老師了。';
    if (done[rec.gid] === -1) return '⚠️ 這次的成績沒有送成功，請把這個畫面給老師看，或按「存成 PDF」。';
    if (held[rec.gid]) return '💾 成績先存在這台裝置。老師更新雲端以後，再打開網站就會自動送出去。老師也可以先抄畫面上的分數。';
    if (get().some(x => x.id === rec.gid)) return '⏳ 成績正在送給老師，請先不要關掉這個畫面……（沒送到的話，這台電腦下次打開網站會再送一次）';
    return '';
  }
  const html = rec => (rec && (rec.gid || rec.sh) ? `<p class="px-send" role="status"${rec.gid ? ` data-exsend="${rec.gid}"` : ''}>${text(rec)}</p>` : '');
  function paint() { document.querySelectorAll('[data-exsend]').forEach(e => { const t = text({ gid: e.dataset.exsend }); if (t) e.textContent = t; e.classList.toggle('ok', done[e.dataset.exsend] === 1); }); }

  // 交卷：在紀錄上補裝置代碼、IP；沒登入的放進待送匣
  // always：不管有沒有登入都用這裡送（圖書館點燈任務的成績不跟著學生進度走）
  function submit(kind, rec, always) {
    if (shared()) { rec.sh = 1; return rec; }        // 分享版：不送、不記裝置代碼和 IP
    rec.dv = dev(); if (ip) rec.ip = ip;
    if ((signedIn() && !always) || !CFG().scriptUrl) return rec;
    rec.gid = hex();
    const r = Object.assign({}, rec); delete r.gid; delete r.stars;
    put(get().concat({ id: rec.gid, t: kind, rec: r }));
    if (on()) setTimeout(flush, Math.random() * 1500);
    return rec;
  }
  // 沒登入時大家共用一台電腦：歷次紀錄只顯示班級座號，不顯示姓名
  const showWho = w => (signedIn() ? String(w || '') : String(w || '').replace(/號.*$/, '號'));

  // 填班級座號那一頁的說明（四種檢測共用）
  function note(always) {
    if (shared()) return '<p class="pc-note" data-exnote="1" style="margin:8px 0 0;font-weight:700">🏫 這是分享版：成績<b>只會顯示在螢幕上</b>，不會送出去。做完請讓老師抄分數。</p>';
    if (signedIn()) return always ? '<p class="pc-note" style="margin:8px 0 0;font-weight:700">📮 交卷以後，成績會送給老師。</p>' : '';
    return '<p class="pc-note" data-exnote="1" style="margin:8px 0 0;font-weight:700">🙂 沒有登入也可以考，成績一樣會送給這個網站的老師，所以班級、座號、姓名要填對喔！<br>🏫 別的學校來用的：<button type="button" class="btn btn-soft" data-exshare="1" style="min-height:44px">按這裡，成績只顯示在螢幕</button></p>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-exshare]'); if (!b) return; setShare(1); const n = b.closest('[data-exnote]'); if (n) n.outerHTML = note(); });

  // ── 直接連結 #exam=paint ──
  const want = () => { const m = /^#(?:exam|(go))=([a-z]+)$/.exec(location.hash); return m ? (m[1] ? 'go' : '') + m[2] : ''; };   // #go=lib → 'golib'
  function link(kind) { return location.origin + location.pathname + '#exam=' + kind; }

  window.PuppyExams = { submit, html, text, note, shared, setShare, signedIn: real, showWho, readIp, ip: () => ip, dev, flush, want, link, pending: () => get().length,
    _t: { held, pickIp, get, put, done, setPost: f => { post = f; }, KEY } };
  window.addEventListener('online', () => { wait = 0; flush(); });
  document.addEventListener('visibilitychange', () => { if (get().length) flush(); });
  setTimeout(flush, 4000 + Math.random() * 4000);
})();
