// me.js（v3.135.0，老師 12-29）：🎓 學習等級＋「我的資料」說明視窗
//   ・寵物的等級叫「親密度 Lv」，每隻寵物分開算；使用者自己的等級叫「學習 N 級」，只看經驗值。兩個名稱故意不一樣，不要混用。
//   ・學習等級直接由 state.xp_total 算出來，不另外存檔：舊學生、換機器、雲端合併都不用處理。
//   ・第 n 級需要的經驗值＝25 × n × (n−1)：2 級 50、3 級 150、4 級 300、5 級 500……每升一級要多 50，沒有上限。
//   ・點左上角的等級，或右上角 🔥⭐✨ 那一區的任何位置，都會打開這個視窗（名牌和聖誕倒數有自己的功能，不算）。
(function () {
  'use strict';
  const STEP = 25;
  let api = null;

  const need = n => STEP * n * (n - 1);
  function level(xp) {
    xp = Math.max(0, Math.floor(+xp || 0));
    let n = Math.floor((1 + Math.sqrt(1 + 4 * xp / STEP)) / 2);
    while (need(n + 1) <= xp) n++;
    while (n > 1 && need(n) > xp) n--;
    return n;
  }
  function info(xp) {
    xp = Math.max(0, Math.floor(+xp || 0));
    const lv = level(xp), a = need(lv), b = need(lv + 1);
    return { lv, xp, next: b, left: b - xp, frac: (xp - a) / (b - a) };
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.max(0, Math.floor(+n || 0)).toLocaleString('en-US');

  function paint() {
    const e = document.getElementById('topLevel');
    if (e && api) e.textContent = level(api.getState().xp_total);
  }

  const bar = (f, color) => `<div class="bar-track"><div class="bar-fill" style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%;background:${color};"></div></div>`;
  const row = (k, icon, name, val, text) => `<section class="me-row" data-me="${k}"><div class="me-top"><b>${icon} ${name}</b><span class="me-val">${val}</span></div>${text}</section>`;

  function html() {
    const s = api.getState(), L = info(s.xp_total), p = api.pet(), top = api.topPet(), st = s.streak || {}, C = window.PuppyCloud;
    const signed = !!(C && C.on && C.signedIn()), days = Math.max(0, +st.n || 0), goXp = 200;
    const acct = !C || !C.on ? '' : signed ? `👤 ${esc(C._t.who())}` : '🔑 還沒登入，進度只記在這台機器';
    const lvs = [];
    for (let i = 2; i <= Math.max(10, L.lv + 3); i++) lvs.push(`<li${i <= L.lv ? ' class="on"' : ''}>${i} 級：${num(need(i))}</li>`);
    return `
      <div class="section-title">
        <span>🎓 我的資料</span>
        <button type="button" class="btn btn-soft" id="btnCloseModal" aria-label="關閉" style="min-height:44px;padding:4px 16px;">✕</button>
      </div>
      <p class="me-who">${[acct, esc(api.grade())].filter(Boolean).join('　')}</p>
      <div class="me-lv">
        <div class="me-top"><b>我的學習等級</b><span class="me-big">${L.lv} 級</span></div>
        ${bar(L.frac, '#2f9e5a')}
        <p>再 <b>${num(L.left)}</b> 經驗值，就升到 ${L.lv + 1} 級。</p>
        <p>這是<b>你自己</b>的等級，用經驗值算的。換寵物、花星星都不會變。</p>
      </div>
      ${row('xp', '✨', '經驗值（XP）', num(s.xp_total), `<p>你一共<b>學了多少</b>。完成學習就會增加，花星星不會變少。</p><p>${L.xp > goXp ? `超過 200 了，${signed || !(C && C.on) ? '' : '登入後就'}可以帶寵物去作客。` : `超過 200 就能帶寵物去作客，還差 ${goXp + 1 - L.xp}。`}</p>`)}
      ${row('star', '⭐', '星星', `${num(s.stars)} 顆`, '<p>像<b>零用錢</b>。過關、打卡會拿到，買食物、玩具、配件會花掉。</p>')}
      ${row('streak', '🔥', '連續學習', `${days} 天`, `<p>每天完成一個學習活動就多 1 天。中斷了，會從 1 重新算。</p><p>一共學習過 ${num(api.days())} 天，最高連續 ${num(Math.max(+st.best || 0, days))} 天${+st.freeze > 0 ? `，保護卡 ${num(st.freeze)} 張` : ''}。</p>`)}
      ${row('pet', '💕', '寵物親密度', `Lv${p.lv}`, `<p>${esc(p.icon)} <b>${esc(p.name)}</b>和你<b>有多要好</b>，不是你的等級。</p>${bar(p.frac, 'var(--pink)')}<p>${p.frac >= 1 ? '已經是最高的 Lv10 了！' : `再 ${num(p.need - p.cur)} 點親密度，就升到 Lv${p.lv + 1}（最高 Lv10）。`}</p><p>帶著牠學習就會升。每隻寵物分開算，換一隻就看到那一隻的。</p>${top.pid !== p.pid && top.lv > p.lv ? `<p>你最要好的是 ${esc(top.icon)} ${esc(top.name)}，Lv${top.lv}。</p>` : ''}`)}
      ${window.PuppyGrow ? window.PuppyGrow.html() : ''}
      <p class="me-key">💡 記住這一句：<b>星星拿來花，經驗值看你學了多少，親密度看寵物和你多要好。</b></p>
      <details class="me-more"><summary>每一級要多少經驗值？</summary><ul>${lvs.join('')}</ul></details>`;
  }

  function open() {
    if (!api || document.body.classList.contains('ty-exam')) return;
    api.openModal(html());
    const c = document.getElementById('modalCard'), b = document.getElementById('btnCloseModal');
    c.scrollTop = 0;
    b.addEventListener('click', api.closeModal);
    if (window.PuppyGrow) window.PuppyGrow.bind(c);
    b.focus({ preventScroll: true });
  }

  window.PuppyMe = {
    level, need, info, paint, open,
    mount(hooks) {
      api = hooks;
      const lv = document.getElementById('btnMyLevel'), pills = document.querySelector('.stats-pills');
      if (lv) lv.addEventListener('click', open);
      if (pills) pills.addEventListener('click', ev => { if (!ev.target.closest('.who-badge, .xm-chip')) open(); });
      window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.querySelector('#modalBackdrop.open .me-lv')) api.closeModal(); });
      paint();
    }
  };
})();
