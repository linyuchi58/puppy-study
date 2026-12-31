// 《汪汪小精靈 學習小伙伴》🆕 有新版時告訴使用者，按一下就更新（v3.164.0）
// 老師 2026-12-31：「學生把網頁加到桌面，或是平板一直沒關，或是電腦網頁一直沒重整，就容易發生不知道已經更新改版的狀況」
// 以前只有重新打開網頁時才會發現新版；現在開著的頁面自己每 10 分鐘左右問一次，從別的畫面切回來、網路恢復時也問一次。
//   ・沒在忙：下面跳出卡片「有新版本了」→ 按「現在更新」；完全沒人在用（或切到別的畫面）就自己換。
//   ・正在玩、正在練習：只在上面放一個小標籤，不打斷；玩完才跳出卡片。考試中什麼都不出現。
// 各頁面用 PuppyUpdate.host({ busy, exam, auto(閒置幾毫秒；切到別的畫面時是 1e9), slot, text }) 告訴它現在忙不忙；沒說就當作在忙，只放小標籤。
// 問的是 sw.js 裡的建置編號（沒改過時伺服器只回「沒有變」，幾乎不花流量）。
(function () {
  'use strict';
  const src = (document.currentScript && document.currentScript.src) || '', BUILD = (/[?&]v=(\d{8}-\d+)/.exec(src) || [])[1] || '', KEY = 'puppy_upd';
  const num = b => { const m = /^(\d{8})-(\d+)$/.exec(b || ''); return m ? +m[1] * 1000 + +m[2] : 0; };
  const test = /[?&](selftest|apptest)=1/.test(location.search);
  let H = { busy: () => true }, found = '', lastAsk = 0, lastUse = Date.now(), snooze = 0, hidAt = 0, tick = 0, going = false, card = null, pill = null;
  const call = (k, d, a) => { try { return H[k] ? H[k](a) : d; } catch (e) { return d; } };
  const ss = v => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) { /* 忽略 */ } return null; };

  function css() {
    if (document.getElementById('upCss')) return; const s = document.createElement('style'); s.id = 'upCss';
    s.textContent = `#upCard{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20001;width:min(560px,calc(100vw - 20px));box-sizing:border-box;background:#fff;border:4px solid #0f9d8a;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.28);padding:14px 16px;font:700 18px/1.5 "Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif;color:#3b3229;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;animation:upIn .35s ease-out}
#upCard .up-i{font-size:44px;line-height:1}#upCard .up-t{flex:1 1 210px}#upCard .up-t b{display:block;font-size:21px;color:#0b6e61}
#upCard button{font:inherit;font-weight:900;border-radius:14px;min-height:52px;padding:8px 18px;cursor:pointer;touch-action:manipulation}#upCard .up-go{background:#e07a2e;color:#fff;border:0;font-size:20px;flex:1 1 170px}#upCard .up-no{background:#fff;color:#6d5c50;border:2px solid #d9cdbd;flex:0 1 auto}
#upCard.ok{border-color:#43a047;width:max-content;max-width:calc(100vw - 20px);padding:10px 20px}
.up-pill{font:900 15px/1.2 "Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif;background:#e07a2e;color:#fff;border:0;border-radius:999px;padding:8px 12px;min-height:36px;white-space:nowrap;cursor:pointer;animation:upPu 2s ease-in-out 5;touch-action:manipulation}
.up-pill.fly{position:fixed;left:8px;bottom:calc(98px + env(safe-area-inset-bottom));z-index:19999;box-shadow:0 4px 12px rgba(0,0,0,.25)}
@keyframes upIn{from{opacity:0;transform:translate(-50%,30px)}}@keyframes upPu{50%{transform:scale(1.08)}}@media print{#upCard,.up-pill{display:none!important}}@media (prefers-reduced-motion:reduce){#upCard,.up-pill{animation:none}}`;
    document.head.appendChild(s);
  }
  const layer = () => { const f = document.fullscreenElement || document.webkitFullscreenElement; return f && f !== document.documentElement ? f : document.body; };   // 某一塊畫面自己放到最大時，放在外面會看不到
  const drop = () => { if (card) card.remove(); card = null; };
  function show(mid) {   // mid＝正在玩的時候自己按了標籤
    css(); drop(); card = document.createElement('div'); card.id = 'upCard'; card.setAttribute('role', 'alert');
    card.innerHTML = `<span class="up-i">🆕</span><span class="up-t"><b>有新版本了！</b>${mid ? '現在更新的話，正在玩的這一局要重新開始。星星和紀錄都還在。' : H.text || '按一下就更新，星星和紀錄都還在。'}</span><button type="button" class="up-go">🔄 現在更新</button><button type="button" class="up-no">${mid ? '玩完再更新' : '等一下'}</button>`;
    card.querySelector('.up-go').addEventListener('click', go); card.querySelector('.up-no').addEventListener('click', () => { snooze = Date.now() + 10 * 60000; drop(); draw(); });
    layer().appendChild(card);
  }
  function label(on) {
    if (!on) { if (pill) pill.remove(); pill = null; return; }
    if (pill && pill.isConnected) return; css(); pill = document.createElement('button'); pill.type = 'button'; pill.className = 'up-pill'; pill.textContent = '🆕 按我更新'; pill.title = '有新版本，按一下就更新'; pill.addEventListener('click', () => show(call('busy', true)));
    const s = call('slot', null); if (s) s.appendChild(pill); else { pill.classList.add('fly'); document.body.appendChild(pill); }
  }
  function go() {
    if (going) return; going = true; const b = card && card.querySelector('.up-go'); if (b) b.textContent = '更新中…';
    const w = ss(); ss({ to: found, n: w && w.to === found ? (w.n || 0) + 1 : 1, at: Date.now() }); location.reload();
  }
  // 有新版之後，每 3 秒看一次現在適合怎麼提醒
  function draw() {
    if (!found || going) return; const now = Date.now(), exam = !!call('exam', false), busy = exam || !!call('busy', true);
    if (exam) { drop(); label(false); return; }
    const w = ss(), stuck = w && w.to === found && now - w.at < 4 * 60000;   // 剛更新過還是舊的（網站還在換版）：等幾分鐘再說
    if (stuck) return;
    if (!busy && !(w && w.to === found && w.n > 2) && (!document.hidden || now - hidAt > 4000) && call('auto', false, document.hidden ? 1e9 : now - lastUse)) { go(); return; }
    if (document.hidden) return;
    if (!busy && now > snooze) { if (!card || !card.isConnected) show(false); label(false); } else { if (busy && card && !card.dataset.keep && !/玩完/.test(card.textContent)) drop(); if (!card) label(true); }
  }
  function news(b) { if (num(b) <= num(BUILD) || !BUILD) return false; if (num(b) > num(found)) { found = b; snooze = 0; } if (!tick) tick = setInterval(draw, 3000); draw(); return true; }
  function ask() {
    lastAsk = Date.now(); if (navigator.onLine === false) return Promise.resolve(false);
    return fetch('./sw.js', { cache: 'no-cache' }).then(r => (r.ok ? r.text() : '')).then(t => news((/puppy-study-web-v[\d.]+-(\d{8}-\d+)/.exec(t) || [])[1])).catch(() => false);
  }
  const soon = () => { if (!document.hidden && Date.now() - lastAsk > 60000) { lastAsk = Date.now(); setTimeout(ask, Math.random() * 3000); } };   // 全班同時打開時錯開
  function done() {   // 剛按完更新
    const w = ss(); if (!w) return; if (num(BUILD) < num(w.to)) return; ss(null); css(); drop(); card = document.createElement('div'); card.id = 'upCard'; card.className = 'ok'; card.setAttribute('role', 'status'); card.innerHTML = '<span>✅ 更新好了，現在是最新版！</span>'; document.body.appendChild(card); const c = card; card = null; setTimeout(() => c.remove(), 3500);
  }
  ['pointerdown', 'keydown'].forEach(k => window.addEventListener(k, () => { lastUse = Date.now(); }, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidAt = Date.now(); else { lastUse = Date.now(); if (found) draw(); soon(); } });
  if (!test) {
    window.addEventListener('load', () => { setTimeout(done, 600); setTimeout(ask, 60000 + Math.random() * 60000); });
    ['focus', 'online', 'pageshow'].forEach(k => window.addEventListener(k, () => { if (lastAsk) soon(); }));
    (function next() { setTimeout(() => { if (!document.hidden) ask(); next(); }, (9 + Math.random() * 3) * 60000); })();
  }
  // 沒有自己回答版本的頁面（老師頁、體驗版、學習分析），由這裡回答 sw.js，才不會用到一半被重新整理
  if (!window.PuppyDiag && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { if (!ev.data || !ev.data.puppyBuild) return; if (ev.ports[0]) ev.ports[0].postMessage({ build: BUILD }); if (!test) news(ev.data.puppyBuild); });
  window.PuppyUpdate = { build: BUILD, host(h) { H = h; }, news, ask, _t: { num, draw, done, reset() { found = ''; snooze = 0; going = false; drop(); label(false); clearInterval(tick); tick = 0; }, setGo(f) { go = f; }, get card() { return card; }, get pill() { return pill; }, set use(v) { lastUse = v; } } };
})();
