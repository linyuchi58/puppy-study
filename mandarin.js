// 《汪汪小精靈 學習小伙伴》📚 國語教室（v3.95.0）
// 大廳：ㄅ 注音王國（zh_bpmf.js）、🐉 成語學堂（zh_idiom.js）、🔍 生字小偵探（zh_zi.js，v3.147.0）、🎨 修辭學堂（zh_rhetoric.js，v3.126.0）、📖 閱讀島（zh_read.js，v3.127.0）、🏛️ 圖書館探險隊（zh_lib.js，v3.139.0）、⌨️ 注音打字小教室（連到電腦教室的打字練習）。
// 課程畫面借用互動實驗室的框架（PuppyLab.openIn），星星和經驗值也一起用。以後加新主題：在 lab.js 的 LABS 加一筆 home: 'zh'。
(function () {
  'use strict';
  let pane = null, api = null, cur = null;
  const list = () => window.PuppyLab.LABS.filter(l => l.home === 'zh' && window[l.mod]);
  function css() {
    if (document.getElementById('mdCss')) return;
    const s = document.createElement('style'); s.id = 'mdCss';
    s.textContent = `.nav-tab[data-tab="mandarin"]{--c:#d6336c;--cl:#ffe6ef}
.md-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin:14px 0}
.md-cards .lb-card{min-height:210px}.md-cards .lb-card .lb-ico{font-size:3.4rem;font-weight:900;color:var(--lc)}
.md-bar{height:12px;border-radius:9px;background:#eee;overflow:hidden;margin-top:auto}.md-bar i{display:block;height:100%;background:var(--lc)}
.md-more{display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:#e6f1fc;border-radius:16px;padding:10px 14px;font-weight:800;line-height:1.6}`;
    document.head.appendChild(s);
  }
  function home() {
    cur = null; css();
    const wins = window.PuppyLab.ctx.wins;
    pane.innerHTML = `<div class="card-box">${window.PuppyCurl ? window.PuppyCurl.bannerHtml() : ''}<div class="lb-hall-head"><h2 style="color:#b4235a">📚 國語教室</h2><span class="section-sub" style="margin:0">先學一學，再闖關拿星星！</span></div>
      <div class="md-cards">${list().map(l => { const L = window[l.mod].LEVELS, P = window[l.mod].progress ? window[l.mod].progress() : { n: L.filter(v => wins(v.id) > 0).length, all: L.length, text: '🏆 闖關' }; return `<button class="lb-card" data-md="${l.id}" style="--lc:${l.color};--lcl:${l.color}22"><span class="lb-ico">${l.ico}</span><b>${l.name}</b><span class="lb-grade">${l.grade}</span><small>${l.sub}</small><span class="lb-prog">${P.text} ${P.n}／${P.all}${window[l.mod].progress ? ' 個字' : ' 完成'}</span><span class="md-bar"><i style="width:${P.n / P.all * 100}%"></i></span></button>`; }).join('')}</div>
      ${window.PuppyGacha ? window.PuppyGacha.cardHtml() : ''}
      <div class="md-more">⌨️ 注音都認識了嗎？到「電腦教室」的<b>注音打字小教室</b>，學用鍵盤打出國字。<button class="btn btn-soft" id="mdType">去注音打字小教室</button></div></div>`;
    pane.querySelectorAll('[data-md]').forEach(b => b.addEventListener('click', () => open(b.dataset.md)));
    pane.querySelector('#mdType').addEventListener('click', () => api.goZy());
  }
  function open(id) { cur = id; window.PuppyLab.openIn(pane, id, home, '國語教室'); }
  window.PuppyMandarin = {
    mount(el, a) { pane = el; api = a; css(); },
    show() { if (cur && window.PuppyLab.hostedIn(pane)) window.PuppyLab.resume(); else home(); },
    hide() { if (window.PuppyLab.hostedIn(pane)) window.PuppyLab.hide(); },
    open, home, atHome: () => !cur, isPlaying: () => !!cur && window.PuppyLab.hostedIn(pane) && window.PuppyLab.isPlaying()
  };
})();
