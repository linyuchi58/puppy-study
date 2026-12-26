// shell.js（v3.105.1）：整個網頁共用的外框
//   1. 主按鈕：電腦、平板橫放時搬進最上方工作列；手機、平板直放留在下方（<body class="nav-top"> 表示在上面）
//   2. 全螢幕：電腦第一次點畫面就自動全螢幕（瀏覽器規定一定要先點一下）。學生自己縮小後就不再自動，重新打開網頁才恢復
//      iPad／iPhone／Android 不自動（老師 12-26 決定只有電腦自動）
//      iPad 手指往下滑就會離開全螢幕：這是 Safari 自己的手勢，網頁擋不住（WebKit 原始碼查過）。v3.105.1：學生按過「全螢幕」的話，
//      被滑掉後下次點按鈕就自動放回去；要完全不會被滑掉，只能從主畫面圖示打開
//   3. PuppyAsk：畫在網頁裡的確認視窗。瀏覽器內建的 confirm／alert 會讓全螢幕跳掉，學生的頁面一律用這個：
//        if (!await PuppyAsk('要離開嗎？')) return;      PuppyAsk.tell('只有一個確定按鈕的訊息');
//      PuppyAsk.open＝視窗正開著（會一直動的遊戲要停下來等）
(function () {
  'use strict';
  const de = document.documentElement, body = document.body;

  // ── 1. 主按鈕的位置 ──
  const nav = document.querySelector('.bottom-nav'), brand = document.querySelector('.topbar .brand');
  const home = document.createComment('主按鈕在下方時的位置');
  nav.after(home);
  const wide = window.matchMedia('(min-width: 1000px) and (orientation: landscape)');
  function place() {
    if (body.classList.contains('nav-top') === wide.matches) return;
    if (wide.matches) brand.after(nav); else home.before(nav);
    body.classList.toggle('nav-top', wide.matches);
  }
  place();
  window.addEventListener('resize', place);       // 比其他程式早登記：別人量畫面高度時，按鈕已經在對的位置

  // ── 2. 全螢幕 ──
  const el = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const n = navigator;
  const ios = /iP(hone|ad|od)/.test(n.userAgent) || (/Mac/.test(n.platform || '') && n.maxTouchPoints > 1);
  const standalone = !!(n.standalone || window.matchMedia('(display-mode: standalone)').matches);
  const canAuto = !ios && !standalone && !/Android/.test(n.userAgent) && !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const S = {
    off: false,                                   // 學生自己縮小了：不要再自動
    auto: () => canAuto && !S.off,
    want: false,                                  // 學生自己按過「全螢幕」
    again: () => ios && S.want && !S.off,         // iPad 被滑掉了：可以放回去
    // 蓋在最上面的東西要放進哪裡：某一塊畫面自己放到最大時，放在外面會看不到
    layer: () => { const f = el(); return f && f !== de ? f : body; },
    enter() {
      try { const r = (de.requestFullscreen || de.webkitRequestFullscreen).call(de); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 瀏覽器不讓：下次點再試 */ }
    }
  };
  // 放在最外層、最後才輪到：原本按的按鈕先做完它的事（開新分頁、選檔案都要用到這一下）
  window.addEventListener('click', ev => {
    if (!ev.isTrusted || !(S.auto() || S.again()) || el() || body.classList.contains('ty-exam')) return;
    if (n.userActivation && !n.userActivation.isActive) return;
    const t = ev.target;
    if (t && t.closest && t.closest('select, a[href], label, input[type="file"], #btnFullscreen')) return;
    // iPad：放回去不到 20 秒又被滑掉＝正在玩要往下拖的遊戲。先不放，換分頁、離開遊戲或過一分鐘再放（v3.105.2）
    const move = !!(t && t.closest && t.closest('.nav-tab, button[id$="Quit"], button[id$="Back"], button[id$="Home"], [data-ask="y"], [data-a="y"], [data-go="hub"], [data-go="map"]'));
    if (ios && Date.now() < holdTo && !move) return;
    // iPad：畫圖、玩遊戲的畫面和打字的格子不算，不然往下畫一筆就離開、點一下又放大，會一直閃
    if (ios && t && t.closest && (t.closest('canvas, svg, input, textarea') || [...document.querySelectorAll('.pt-scroll')].some(e => e.offsetParent))) return;
    if (ios) { backAt = Date.now(); holdTo = 0; }
    S.enter();
  });
  let backAt = 0, holdTo = 0;                     // iPad：上次自動放回去的時間、先不要放到什麼時候
  function onChange() {
    if (ios && !el() && backAt && Date.now() - backAt < 20000) holdTo = Date.now() + 60000;
    body.classList.toggle('fs-ios', ios && !!el());     // iPad 全螢幕時左上角有系統的 ✕ 和時間，要讓開
    if (el() || ios) return;
    // 不是按「縮小」離開的：開新分頁、選檔案、列印不算；人還在這一頁＝按了 Esc，尊重他
    setTimeout(() => { if (!el() && !document.hidden && document.hasFocus() && !body.classList.contains('ty-exam')) S.off = true; }, 500);
  }
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);
  window.PuppyShell = S;

  // ── iPad 沒有全螢幕時，畫面比較矮：遊戲一打開（或全螢幕被滑掉），自動捲到整個棋盤都看得到（v3.105.2） ──
  // 所有遊戲、實驗的畫面都包在 .pz-play 裡。只在「剛打開」和「畫面大小變了」時捲，學生自己捲過就不管
  let playing = false, fitT = 0;
  function fitPlay(again) {
    const card = [...document.querySelectorAll('.pz-play')].find(e => e.offsetParent);
    if (!card || body.classList.contains('ty-exam')) return;
    const H = window.innerHeight, tb = document.querySelector('.topbar'), pt = [...document.querySelectorAll('.pt-bar.pt-top')].find(e => e.offsetParent);
    const top = tb.offsetHeight + (pt ? pt.offsetHeight : 0) + 4, bot = nav.closest('.topbar') ? H : nav.getBoundingClientRect().top;
    let board = null, size = 0;
    card.querySelectorAll('canvas, svg, [class*="board"], [class*="grid"], [class*="wrap"], [class*="stage"], [class*="Board"], [id$="Grid"]').forEach(e => {
      const r = e.getBoundingClientRect();
      if (r.height > 150 && r.width * r.height > size) { size = r.width * r.height; board = r; }
    });
    const c = card.getBoundingClientRect();
    let by = c.bottom <= bot ? 0 : Math.max(0, Math.min(c.top - top, c.bottom - bot + 6));   // 先把遊戲卡片推到時間條下面
    if (board && board.bottom - by > bot - 6) by = Math.max(by, Math.min(board.bottom - bot + 6, board.top - top));   // 棋盤還是超出去：標題可以先藏起來
    if (by > 4) body.scrollBy(0, by);
    if (!again) { const y = body.scrollTop; setTimeout(() => { if (Math.abs(body.scrollTop - y) < 3) fitPlay(true); }, 900); }   // 3D 的畫面比較晚才畫出來，再看一次
  }
  if (ios) {
    window.addEventListener('click', () => setTimeout(() => {
      const now = [...document.querySelectorAll('.pz-play')].some(e => e.offsetParent);
      if (now && !playing) fitPlay();
      playing = now;
    }, 250));
    window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => fitPlay(), 250); });
  }

  // ── 3. 確認視窗（一次一個，後來的排隊） ──
  let line = Promise.resolve();
  function show(msg, only) {
    return new Promise(done => {
      const back = document.activeElement, d = document.createElement('div');
      d.id = 'puppyAsk'; d.className = 'ask-bg';
      d.innerHTML = `<div class="ask-box" role="alertdialog" aria-modal="true" aria-labelledby="puppyAskMsg"><div class="ask-ico" aria-hidden="true">🐶</div><p id="puppyAskMsg"></p><div class="ask-btns">${only ? '' : '<button type="button" class="btn btn-soft" data-ask="n">取消</button>'}<button type="button" class="btn btn-orange" data-ask="y">確定</button></div></div>`;
      d.querySelector('p').textContent = msg;
      const close = yes => {
        d.remove(); window.removeEventListener('keydown', key, true); PuppyAsk.open = false;
        try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
        done(yes);
      };
      const btns = [...d.querySelectorAll('button')];
      const key = ev => {                         // 視窗開著時，鍵盤不會傳到後面的遊戲
        ev.stopImmediatePropagation();
        if (ev.key === 'Escape') { ev.preventDefault(); close(false); }
        else if (ev.key === 'Tab') { ev.preventDefault(); btns[(btns.indexOf(document.activeElement) + 1) % btns.length].focus(); }
        else if (!btns.includes(document.activeElement)) { ev.preventDefault(); btns[btns.length - 1].focus(); }
      };
      d.addEventListener('click', ev => { const b = ev.target.closest('[data-ask]'); if (b) close(b.dataset.ask === 'y'); });
      window.addEventListener('keydown', key, true);
      S.layer().appendChild(d); PuppyAsk.open = true; btns[btns.length - 1].focus();
    });
  }
  function PuppyAsk(msg) { const p = line.then(() => show(msg, false)); line = p; return p; }
  PuppyAsk.tell = msg => { const p = line.then(() => show(msg, true)); line = p; return p; };
  PuppyAsk.open = false;
  window.PuppyAsk = PuppyAsk;
})();
