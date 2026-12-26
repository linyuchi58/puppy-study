// 《汪汪小精靈 學習小伙伴》v3.38.0：「加到主畫面」小幫手（學生端 index.html、教師端 teacher.html 共用）
//   - 偵測現在是不是從主畫面圖示打開（全螢幕 App 模式）；是的話什麼都不顯示。
//   - 不是的話，顯示「加到主畫面」卡片：
//       Android／電腦的 Chrome、Edge：有「一鍵加到主畫面」按鈕（瀏覽器的 beforeinstallprompt）。
//       iPad／iPhone：Safari 不能一鍵，改顯示圖解步驟（分享 → 加入主畫面）。
//       LINE、FB 等 App 裡開的網頁：提醒改用 Chrome／Safari 打開。
//   用法：PuppyA2HS.render(放卡片的元素, 'student' 或 'teacher')
(function () {
  'use strict';
  let deferred = null;           // 瀏覽器給的「安裝」事件，按按鈕時用
  let installed = false;
  const boxes = [];              // 畫過卡片的地方（事件來了要重畫）

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();          // 先不要跳出瀏覽器自己的小橫幅，等學生按我們的按鈕
    deferred = e;
    redraw();
  });
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; redraw(); });

  const INFO = {
    student: { name: '汪汪學習', icon: './icons/student-192.png', who: '學生' },
    teacher: { name: '汪汪教師', icon: './icons/teacher-192.png', who: '老師' }
  };

  // v3.105.0：網頁自己變全螢幕時 display-mode 也是 fullscreen，那不算從主畫面圖示打開
  function isStandalone() {
    try {
      const mm = q => window.matchMedia && window.matchMedia(q).matches;
      if (mm('(display-mode: standalone)') || (mm('(display-mode: fullscreen)') && !document.fullscreenElement) || mm('(display-mode: minimal-ui)') || mm('(display-mode: window-controls-overlay)')) return true;
    } catch (e) { /* 忽略 */ }
    return window.navigator.standalone === true;
  }

  function platform() {
    const ua = navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);   // iPadOS 會假裝成 Mac
    const inApp = /Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(ua);
    const android = /Android/i.test(ua);
    const samsung = /SamsungBrowser/i.test(ua);
    return { ios, inApp, android, samsung };
  }

  // 圖示：iOS 分享鈕（方框＋向上箭頭）、加入主畫面（方框＋加號）、Android 三個點
  const SVG_SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="#1a73e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17.5 10H16" fill="none" stroke="#1a73e8" stroke-width="2" stroke-linecap="round"/></svg>';
  const SVG_ADD = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#333" stroke-width="2"/><path d="M12 8.5v7M8.5 12h7" stroke="#333" stroke-width="2" stroke-linecap="round"/></svg>';
  const SVG_DOTS = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="#333"/><circle cx="12" cy="12" r="2" fill="#333"/><circle cx="12" cy="19" r="2" fill="#333"/></svg>';

  function css() {
    if (document.getElementById('a2hsCss')) return;
    const s = document.createElement('style');
    s.id = 'a2hsCss';
    s.textContent = `
      .a2hs-card{background:#fff;border:2px solid #f0d9c4;border-radius:18px;padding:16px;margin:14px 0;color:#4a3b32;}
      .a2hs-head{display:flex;align-items:center;gap:14px;}
      .a2hs-head img{width:64px;height:64px;border-radius:16px;box-shadow:0 2px 8px rgba(0,0,0,.18);flex:none;}
      .a2hs-title{font-weight:800;font-size:1.08rem;}
      .a2hs-sub{color:#7d6e62;font-size:.92rem;margin-top:2px;}
      .a2hs-go{display:inline-flex;align-items:center;gap:8px;margin-top:12px;border:none;border-radius:14px;padding:12px 20px;font-size:1.05rem;font-weight:800;color:#fff;background:linear-gradient(#ff9b3d,#f07a22);cursor:pointer;min-height:48px;}
      .a2hs-go.t{background:linear-gradient(#6c8cff,#3e4fd6);}
      .a2hs-card.stu{border:3px solid #f0a35a;background:#fffaf2;margin-top:0;}
      .a2hs-picks{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;}
      .a2hs-pick{flex:1 1 280px;display:flex;align-items:center;gap:12px;text-align:left;border:3px solid #cdbfae;border-radius:18px;padding:12px 16px;min-height:72px;background:#fff;color:#4a3b32;font-family:inherit;cursor:pointer;}
      .a2hs-pick .i{font-size:2rem;}
      .a2hs-pick b{display:block;font-size:1.15rem;} .a2hs-pick small{font-size:.92rem;font-weight:700;}
      .a2hs-pick.ios.me{background:#1f6fc4;border-color:#1f6fc4;color:#fff;} .a2hs-pick.android.me{background:#1f7a4f;border-color:#1f7a4f;color:#fff;}
      .a2hs-steps.big .a2hs-step{font-size:1.1rem;border-style:solid;background:#fff;}
      .a2hs-steps{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;}
      .a2hs-step{flex:1 1 150px;background:#fffaf4;border:2px dashed #f0d9c4;border-radius:14px;padding:10px 12px;font-size:.95rem;line-height:1.5;}
      .a2hs-step b.n{display:inline-block;width:24px;height:24px;border-radius:50%;background:#2fa86b;color:#fff;text-align:center;line-height:24px;margin-right:6px;font-size:.85rem;}
      .a2hs-key{display:inline-flex;align-items:center;gap:4px;background:#fff;border:1.5px solid #ccc;border-radius:8px;padding:1px 8px;vertical-align:middle;font-weight:700;}
      .a2hs-note{color:#7d6e62;font-size:.85rem;margin:10px 0 0;}
      .a2hs-ok{color:#1f7a4f;font-weight:800;margin-top:10px;}
    `;
    document.head.appendChild(s);
  }

  function stepsHtml(p, name) {
    const step = (n, html) => `<div class="a2hs-step"><b class="n">${n}</b>${html}</div>`;
    if (p.inApp) {
      return step(1, `這個網頁是在 LINE／FB 裡面打開的，沒辦法加到主畫面。`) +
        step(2, `請按右上角 <span class="a2hs-key">${SVG_DOTS}</span> 或「⋯」，選「<b>用瀏覽器開啟</b>」（iPad 用 Safari、Android 用 Chrome）。`) +
        step(3, `打開後，回到這裡照著做就可以了。`);
    }
    if (p.ios) {
      return step(1, `按畫面最上面、網址旁邊的「<b>分享</b>」<span class="a2hs-key">${SVG_SHARE}</span>（iPhone 在最下面；找不到就先按「⋯」）`) +
        step(2, `往下滑，按「<b>加入主畫面</b>」<span class="a2hs-key">${SVG_ADD}</span>`) +
        step(3, `名字會是「<b>${name}</b>」，按右上角「<b>新增</b>」就完成了。`);
    }
    if (p.android) {
      return step(1, `按 Chrome 右上角 <span class="a2hs-key">${SVG_DOTS}</span>`) +
        step(2, `選「<b>加到主畫面</b>」或「<b>安裝應用程式</b>」`) +
        step(3, `選「<b>安裝</b>」，桌面就會出現「<b>${name}</b>」圖示。`);
    }
    return step(1, `用 Chrome 或 Edge 打開這個網頁。`) +
      step(2, `按網址列最右邊的「安裝」小圖示 <span class="a2hs-key">⊕</span>；找不到的話，按右上角 <span class="a2hs-key">⋮</span>，在選單裡找「<b>安裝</b>」。`) +
      step(3, `電腦桌面和開始功能表就會出現「<b>${name}</b>」。`);
  }

  // v3.106.0：學生頁放在「搬家碼」最上方，iPad 和 Android 各一個大按鈕
  //   Android（Chrome）：瀏覽器准許時，按一下就跳出安裝視窗。iPad：Safari 不讓網頁自己加，按下去顯示圖解，同時把紀錄準備好（見 app.js 的 handoff）
  let open = '';                 // 現在打開哪一種步驟：'ios'、'android'
  let ready = '';                // iPad：紀錄準備好了的說明
  function studentHtml() {
    const p = platform(), mine = p.ios ? 'ios' : p.android ? 'android' : '', name = INFO.student.name;
    const btn = (k, ico, t, sub) => `<button type="button" class="a2hs-pick ${k}${mine === k ? ' me' : ''}" data-a2hs-pick="${k}" aria-expanded="${open === k}"><span class="i" aria-hidden="true">${ico}</span><span><b>${t}</b><small>${mine === k ? '👈 你用的是這一種。' : ''}${sub}</small></span></button>`;
    // v3.107.0：圖示和 Safari 的紀錄是分開的，先登入才加，兩邊才會自動合在一起
    const C = window.PuppyCloud, need = !!(C && C.on && !C.signedIn());
    const bs = need ? [btn('android', '🤖', 'Android 平板／手機 加到主畫面', deferred && p.android ? '按一下就好' : '照著步驟做'),
      '<button type="button" class="a2hs-pick ios" data-a2hs-login><span class="i" aria-hidden="true">🍎</span><span><b>iPad／iPhone：請先登入</b><small>登入以後才能加到主畫面，進度才會跟過去。按這裡登入</small></span></button>']
      : [btn('ios', '🍎', 'iPad／iPhone 加到主畫面', '照著 3 個步驟做'), btn('android', '🤖', 'Android 平板／手機 加到主畫面', deferred && p.android ? '按一下就好' : '照著步驟做')];
    if (mine === 'android' !== need) bs.reverse();
    const steps = !open || (need && open === 'ios') ? '' : `<div class="a2hs-steps big">${stepsHtml({ ios: open === 'ios', android: open === 'android', inApp: p.inApp }, name)}</div>
      ${open === 'ios' && mine === 'ios' && !p.inApp && ready ? `<p class="a2hs-ok">${ready}</p>` : ''}
      ${open !== mine ? `<p class="a2hs-note">請在${open === 'ios' ? ' iPad 或 iPhone ' : ' Android 平板或手機'}上打開這個網站，再照著做。</p>` : ''}`;
    return `<div class="a2hs-card stu" data-a2hs-card="student">
      <div class="a2hs-head"><img src="${INFO.student.icon}" alt="${name} 圖示">
        <div><div class="a2hs-title">📲 把「${name}」加到主畫面</div>
        <div class="a2hs-sub">從圖示打開就是大畫面，手指往下滑也不會跳掉。</div></div></div>
      ${installed ? `<div class="a2hs-ok">✅ 已經加好了！以後請從主畫面的「${name}」圖示打開。</div>` : `<div class="a2hs-picks">${bs.join('')}</div>${steps}`}
      ${!mine && deferred && !installed ? '<button type="button" class="a2hs-go" data-a2hs-go>💻 加到這台電腦</button>' : ''}
    </div>`;
  }
  async function pick(k) {
    const p = platform();
    if (k === 'android' && p.android && deferred) { await install(); if (installed) return; }
    open = open === k && !(k === 'ios' && p.ios) ? '' : k;
    if (k === 'ios' && p.ios && !p.inApp) {
      const S = window.PuppyShell, fs = document.fullscreenElement || document.webkitFullscreenElement;
      try { ready = window.PuppyApp.handoff(); } catch (e) { ready = ''; }
      if (fs) { if (S) S.want = false; try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* 忽略 */ } }   // 全螢幕時看不到分享按鈕
    }
    redraw();
  }
  async function install() {
    const ev = deferred;
    if (!ev) return;
    try {
      ev.prompt();
      const r = await ev.userChoice;
      deferred = null;                       // 一個事件只能用一次
      if (r && r.outcome === 'accepted') installed = true;
    } catch (e) { deferred = null; }
    redraw();
  }

  function cardHtml(kind) {
    if (kind !== 'teacher') return studentHtml();
    const info = INFO[kind];
    const p = platform();
    let body;
    if (installed) {
      body = `<div class="a2hs-ok">✅ 已經加好了！以後請從主畫面的「${info.name}」圖示打開。</div>`;
    } else if (deferred) {
      body = `<button type="button" class="a2hs-go${kind === 'teacher' ? ' t' : ''}" data-a2hs-go>📲 一鍵加到主畫面</button>
        <p class="a2hs-note">按下去後，再按瀏覽器跳出來的「安裝」就完成了。</p>`;
    } else {
      body = `<div class="a2hs-steps">${stepsHtml(p, info.name)}</div>`;
    }
    return `<div class="a2hs-card" data-a2hs-card="${kind}">
      <div class="a2hs-head">
        <img src="${info.icon}" alt="${info.name} 圖示">
        <div><div class="a2hs-title">📲 把「${info.name}」加到主畫面</div>
        <div class="a2hs-sub">加好後，從主畫面點圖示打開就是全螢幕，不會有網址列，${p.ios ? '手指往下滑也不會跳掉，' : ''}${info.who}找起來也比較快。</div></div>
      </div>
      ${body}
      ${p.ios && !p.inApp ? '<p class="a2hs-note"><b>主畫面圖示和 Safari 的紀錄是分開的</b>，第一次從圖示打開時，要重新登入。</p>' : ''}
      <p class="a2hs-note">如果主畫面上已經有舊的捷徑（圖示角落有 Chrome 小圓圈），加好新的之後可以把舊的刪掉${p.ios ? '' : '；學習紀錄不會不見'}。</p>
    </div>`;
  }

  function draw(el, kind) {
    if (!el) return;
    if (isStandalone()) { el.innerHTML = ''; el.hidden = true; return; }
    css();
    el.hidden = false;
    el.innerHTML = cardHtml(kind);
    const go = el.querySelector('[data-a2hs-go]');
    if (go) {
      go.addEventListener('click', install);
    }
    const li = el.querySelector('[data-a2hs-login]');
    if (li) li.addEventListener('click', () => window.PuppyCloud.gate(true));
    el.querySelectorAll('[data-a2hs-pick]').forEach(b => b.addEventListener('click', () => pick(b.dataset.a2hsPick)));
  }

  function redraw() {
    for (let i = boxes.length - 1; i >= 0; i -= 1) {
      const b = boxes[i];
      if (!b.el.isConnected) { boxes.splice(i, 1); continue; }
      draw(b.el, b.kind);
    }
  }

  function render(el, kind) {
    if (!el) return;
    kind = kind === 'teacher' ? 'teacher' : 'student';
    if (!boxes.some(b => b.el === el)) boxes.push({ el, kind });
    draw(el, kind);
  }

  window.PuppyA2HS = {
    render,
    refresh: redraw,
    isStandalone,
    isIconIOS: () => platform().ios && isStandalone(),
    canOneClick: () => !!deferred,
    _t: { platform, cardHtml, stepsHtml, setDeferred: v => { deferred = v; redraw(); } }
  };
})();
