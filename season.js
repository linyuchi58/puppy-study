// 《汪汪小精靈 學習小伙伴》節慶裝飾（v3.73.0 起）
//
// 聖誕節：每年 12/1～12/25（看學生裝置的日期）自動換上聖誕裝飾，12/26 起自動恢復平常的樣子。
//   只加「裝飾」：頂端小彩燈、背景慢慢飄的雪花、狗狗卡片的白雪、導覽列的拐杖糖條紋、聖誕倒數小標籤。
//   全部 pointer-events:none、放在內容後面，不會擋到任何按鈕，也不改學習和遊戲的畫面（棋盤、3D、畫布都不動）。
//   不在節日期間時，這個檔案什麼都不做（不加樣式、不加元素）。
//
// 老師預覽：網址後面加 ?xmas=1 強制打開、?xmas=0 強制關掉（只對這一次打開有效）。
// 學生可以按頂端的「🎄 再 ○ 天」小標籤關掉／打開雪花（存在這台裝置）。
// 想改期間：改下面的 XMAS_FROM、XMAS_TO（月-日，含頭尾）。
(function () {
  'use strict';

  const XMAS_FROM = '12-01';
  const XMAS_TO = '12-25';
  const SNOW_KEY = 'puppy_xmas_snow';   // 'off' ＝ 學生關掉雪花
  const HI_KEY = 'puppy_xmas_hi';       // 今天打過招呼了（日期）

  const pad = n => (n < 10 ? '0' : '') + n;
  const md = d => pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  // 是不是聖誕期間（d 是 Date，預設今天）
  function isXmas(d) {
    const k = md(d || new Date());
    return k >= XMAS_FROM && k <= XMAS_TO;
  }

  // 網址強制開關：'1' 打開、'0' 關掉、null 照日期
  function forced() {
    try {
      const v = new URLSearchParams(location.search).get('xmas');
      return v === '1' || v === '0' ? v : null;
    } catch (e) { return null; }
  }

  function shouldShow(d) {
    const f = forced();
    if (f) return f === '1';
    return isXmas(d);
  }

  // 倒數文字
  function countdown(d) {
    d = d || new Date();
    const left = 25 - d.getDate();
    if (d.getMonth() !== 11 || left < 0) return '🎄 聖誕快樂';
    if (left === 0) return '🎅 聖誕快樂！';
    if (left === 1) return '🎄 今天平安夜';
    return '🎄 再 ' + left + ' 天聖誕節';
  }

  const CSS = `
body.xmas { background: linear-gradient(180deg, #e9f4fb 0%, #f6f9f8 38%, var(--bg, #fffaf4) 100%) fixed; }
.xm-snow { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
body.xmas .layout, body.xmas .site-foot { position: relative; z-index: 1; }
.xm-snow i { position: absolute; top: -6vh; display: block; border-radius: 50%; background: #fff;
  box-shadow: 0 0 3px rgba(110, 160, 205, .75); will-change: transform; animation: xmFall linear infinite; }
.xm-snow i.flake { background: none; box-shadow: none; border-radius: 0; color: #a9cde8; line-height: 1;
  font-family: "Segoe UI Symbol", "Noto Sans Symbols", "Noto Sans Symbols 2", sans-serif; text-shadow: 0 0 2px #fff; }
@keyframes xmFall {
  0% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(var(--dx, 20px), 56vh, 0); }
  100% { transform: translate3d(0, 112vh, 0); }
}
body.xm-nosnow .xm-snow { display: none; }

.xm-lights { position: absolute; left: 0; right: 0; top: 100%; height: 20px; pointer-events: none; display: flex;
  justify-content: space-around; padding: 0 10px; overflow: hidden; }
.xm-lights::before { content: ''; position: absolute; left: 0; right: 0; top: -6px; height: 12px;
  background: radial-gradient(ellipse 26px 8px at 50% 0, transparent 92%, #4f6b55 94%, #4f6b55 100%, transparent 104%) repeat-x;
  background-size: 44px 12px; opacity: .55; }
.xm-lights b { position: relative; width: 9px; height: 13px; margin-top: 1px; border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%;
  background: var(--c); box-shadow: 0 0 6px var(--c); animation: xmTw 2.4s ease-in-out infinite; }
.xm-lights b::before { content: ''; position: absolute; left: 2px; top: -3px; width: 5px; height: 4px; border-radius: 1px; background: #6b7a6e; }
@keyframes xmTw { 0%, 100% { opacity: 1; } 50% { opacity: .45; box-shadow: none; } }

body.xmas .brand > span:first-of-type::after { content: ' 🎄'; }
.xm-chip { cursor: pointer; font-family: inherit; color: #b03a2e; border-color: #f2c4bd !important;
  background: linear-gradient(#fff, #fff4f2) !important; }
.xm-chip:focus-visible { outline: 3px solid #3d8fd6; outline-offset: 2px; }

body.xmas .pet-stage { border-color: #f1cfc8; }
body.xmas .pet-canvas-wrap::before, body.xmas .pet-canvas-wrap::after { position: absolute; bottom: 6px; line-height: 1; pointer-events: none;
  filter: drop-shadow(0 2px 1px rgba(0, 0, 0, .12)); }
body.xmas .pet-canvas-wrap::before { content: '🎄'; left: 4px; left: max(4px, calc(50% - 165px)); font-size: 40px; }
body.xmas .pet-canvas-wrap::after { content: '🎁'; right: 8px; right: max(8px, calc(50% - 160px)); font-size: 28px; }

body.xmas .bottom-nav::before { content: ''; position: absolute; left: 22px; right: 22px; top: 0; height: 4px; border-radius: 0 0 4px 4px;
  pointer-events: none; background: repeating-linear-gradient(-45deg, #d84a3c 0 8px, #fff 8px 16px, #2f9b62 16px 24px, #fff 24px 32px); opacity: .9; }

.xm-toast { position: fixed; left: 50%; top: 74px; transform: translateX(-50%); z-index: 90; background: #fff; color: #4a3b32;
  border: 2px solid #f2c4bd; border-radius: 999px; padding: 6px 16px; font-weight: 800; font-size: .95rem;
  box-shadow: 0 6px 16px rgba(74, 59, 50, .15); pointer-events: none; transition: opacity .3s; }

body.ty-exam .xm-snow, body.ty-exam .xm-lights, body.du-on .xm-snow { display: none !important; }

@media (prefers-reduced-motion: reduce) {
  .xm-snow { display: none; }
  .xm-lights b { animation: none; }
}
@media print { .xm-snow, .xm-lights, .xm-chip { display: none !important; } }
`;

  // 小狗樂園（park.html）沒有 style.css，只放雪花
  const PARK_CSS = `
body.xmas #app { z-index: 1; }
.xm-snow { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.xm-snow i { position: absolute; top: -6vh; display: block; border-radius: 50%; background: #fff;
  box-shadow: 0 0 3px rgba(110, 160, 205, .6); will-change: transform; animation: xmFall linear infinite; }
@keyframes xmFall {
  0% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(var(--dx, 20px), 56vh, 0); }
  100% { transform: translate3d(0, 112vh, 0); }
}
@media (prefers-reduced-motion: reduce) { .xm-snow { display: none; } }
`;

  const COLORS = ['#e5534b', '#f5b301', '#2fa86b', '#3d8fd6', '#e5679a'];
  let on = false;
  let styleEl = null, snowEl = null, lightsEl = null, chipEl = null, timer = 0, resizeT = 0;

  const isPark = () => !!document.getElementById('app') && !document.querySelector('.topbar');

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function makeSnow(count, flakes, big) {
    const box = document.createElement('div');
    box.className = 'xm-snow';
    box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const s = document.createElement('i');
      const dur = rnd(11, 22);
      if (flakes && i % 4 === 0) {
        s.className = 'flake';
        s.textContent = '\u2744\uFE0E';
        s.style.fontSize = rnd(12, 20).toFixed(0) + 'px';
      } else {
        const sz = (big ? rnd(8, 16) : rnd(4, 9)).toFixed(1) + 'px';
        s.style.width = sz; s.style.height = sz;
      }
      s.style.left = rnd(0, 100).toFixed(1) + '%';
      s.style.opacity = rnd(0.55, 0.95).toFixed(2);
      s.style.setProperty('--dx', rnd(-40, 40).toFixed(0) + 'px');
      s.style.animationDuration = dur.toFixed(1) + 's';
      s.style.animationDelay = (-rnd(0, dur)).toFixed(1) + 's';
      box.appendChild(s);
    }
    return box;
  }

  function fillLights() {
    if (!lightsEl) return;
    const w = lightsEl.parentNode ? lightsEl.parentNode.clientWidth : 800;
    const n = Math.max(8, Math.min(40, Math.floor(w / 44)));
    lightsEl.textContent = '';
    for (let i = 0; i < n; i++) {
      const b = document.createElement('b');
      b.style.setProperty('--c', COLORS[i % COLORS.length]);
      b.style.animationDelay = ((i % 5) * 0.48).toFixed(2) + 's';
      lightsEl.appendChild(b);
    }
  }

  function snowOff() { try { return localStorage.getItem(SNOW_KEY) === 'off'; } catch (e) { return false; } }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'xm-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; }, 1800);
    setTimeout(() => { t.remove(); }, 2200);
  }

  function toggleSnow() {
    const off = !document.body.classList.contains('xm-nosnow');
    document.body.classList.toggle('xm-nosnow', off);
    try { localStorage.setItem(SNOW_KEY, off ? 'off' : 'on'); } catch (e) { /* 忽略 */ }
    toast(off ? '❄️ 雪花先停一下（再按一次會再下雪）' : '❄️ 下雪囉！');
  }

  function greet() {
    const bub = document.getElementById('petBubble');
    if (!bub) return;
    const d = new Date();
    const today = d.getFullYear() + '-' + md(d);
    try {
      if (localStorage.getItem(HI_KEY) === today) return;
      localStorage.setItem(HI_KEY, today);
    } catch (e) { return; }
    bub.textContent = d.getMonth() === 11 && d.getDate() === 25
      ? '🎅 聖誕快樂！今天也一起學習吧～有學習的話，衣櫃的聖誕帽可以免費領喔！'
      : '🎄 汪！聖誕節快到了～今天有學習的話，寵物圖鑑衣櫃裡的聖誕帽可以免費領喔！';
  }

  function apply() {
    if (on || !document.body) return;
    on = true;
    const park = isPark();
    styleEl = document.createElement('style');
    styleEl.id = 'xmasStyle';
    styleEl.textContent = park ? PARK_CSS : CSS;
    document.head.appendChild(styleEl);
    document.body.classList.add('xmas');
    if (snowOff()) document.body.classList.add('xm-nosnow');
    const small = Math.min(window.innerWidth || 800, window.innerHeight || 600) < 500;
    snowEl = makeSnow(park ? 22 : (small ? 16 : 26), !park, park);
    document.body.insertBefore(snowEl, document.body.firstChild);
    if (park) return;

    const bar = document.querySelector('.topbar');
    if (bar) {
      lightsEl = document.createElement('div');
      lightsEl.className = 'xm-lights';
      lightsEl.setAttribute('aria-hidden', 'true');
      bar.appendChild(lightsEl);
      fillLights();
      window.addEventListener('resize', onResize);
    }
    const pills = document.querySelector('.stats-pills');
    if (pills) {
      chipEl = document.createElement('button');
      chipEl.type = 'button';
      chipEl.className = 'stat-badge xm-chip';
      chipEl.title = '聖誕倒數（按一下可以關掉／打開雪花）';
      chipEl.textContent = countdown();
      chipEl.addEventListener('click', toggleSnow);
      pills.insertBefore(chipEl, pills.firstChild);
    }
    setTimeout(greet, 2500);
  }

  function onResize() {
    clearTimeout(resizeT);
    resizeT = setTimeout(fillLights, 200);
  }

  function remove() {
    if (!on) return;
    on = false;
    [styleEl, snowEl, lightsEl, chipEl].forEach(el => { if (el && el.parentNode) el.parentNode.removeChild(el); });
    styleEl = snowEl = lightsEl = chipEl = null;
    document.body.classList.remove('xmas', 'xm-nosnow');
    window.removeEventListener('resize', onResize);
  }

  // 頁面一直開著跨過 12/25 午夜 → 自動拿掉；倒數每天更新
  function tick() {
    if (shouldShow()) { apply(); if (chipEl) chipEl.textContent = countdown(); }
    else remove();
  }

  function start() {
    tick();
    clearInterval(timer);
    timer = setInterval(tick, 10 * 60 * 1000);
  }

  window.PuppySeason = { isXmas, countdown, shouldShow, apply, remove, isOn: () => on, XMAS_FROM, XMAS_TO };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
