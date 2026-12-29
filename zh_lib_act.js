// 《汪汪小精靈 學習小伙伴》📚 國語教室：🏛️ 圖書館探險隊的共用玩法和「先學會」教材頁（v3.139.1）
// 每一種玩法：(g, el, R, t, o, done)　g＝PuppyLabKit 的一局、el＝畫在哪裡、R＝這堂課的紀錄（R.one(第一次就對？)）、t＝加注音（低年級）、o＝內容、done＝做完
// 每次畫完都把「下一個該點的地方」放在 R.key（CSS 選擇器），自動測試照著點就能走完整堂課。
// 內容寫在 zh_lib_data.js、zh_lib_data2.js…，這裡只管玩法。
(function () {
  'use strict';
  window.PuppyLibActCss = `
.lq-sd{background:#fff;border:3px solid #ecd3a8;border-radius:20px;padding:14px 18px}
.lq-sd h4{display:flex;align-items:center;gap:10px;margin:0 0 6px;font-size:1.25em;color:#7a3e16;line-height:1.7}.lq-sd p{margin:0 0 6px;font-weight:700}
.lq-sd{position:relative}.lq-sd b{color:#b03a0c;font-weight:900}.lq-art{padding:0 34px}.btn-orange .zc i{color:#fff}
.lq-dots{position:absolute;right:12px;top:8px;font-size:.95rem;font-weight:900;color:#6d5c50}
.lq-art{display:flex;justify-content:center;align-items:center;font-size:4.2rem;line-height:1.25;margin:0 0 8px;text-align:center}.lq-art>*{max-width:100%}
.lq-ex{display:grid;gap:6px;margin:8px 0 0}.lq-ex div{display:flex;gap:10px;align-items:center;border-radius:12px;padding:6px 12px;font-weight:700;background:#eef7ee}.lq-ex div.no{background:#fdeeee}.lq-ex b{flex:0 0 auto}
.lq-dm{margin:10px 0 0;border:2px dashed #1f6f8b;border-radius:14px;padding:8px 14px;background:#f2f9fb}.lq-dm>b{color:#14556c}.lq-dm ol{margin:4px 0 0;padding-left:1.5em}.lq-dm li{font-weight:700;padding:3px 0}
.lq-card1{background:#fff;border:3px solid #ffa94d;border-radius:20px;padding:12px 18px;margin:8px auto;max-width:640px;min-height:84px;display:flex;gap:14px;align-items:center;justify-content:center;font-weight:900;cursor:grab;touch-action:none;font-family:inherit;font-size:1.05em;line-height:1.7;color:inherit;width:100%;box-sizing:border-box;user-select:none;-webkit-user-select:none}.lq-card1>i{font-style:normal;font-size:2.6rem;line-height:1.2;flex:0 0 auto}.lq-card1>span{text-align:left}
.lq-bins{display:grid;gap:10px;margin:10px 0}.lq-bin{border:3px solid var(--c);background:#fff;border-radius:16px;min-height:76px;padding:8px 8px;font-family:inherit;font-weight:900;font-size:1em;line-height:1.5;color:#3b3229;cursor:pointer}.lq-bin>i{display:block;font-style:normal;font-size:1.8rem;line-height:1.25}.lq-bin small{display:block;font-size:.76em;font-weight:700}.lq-bin.ok{background:#e6f6e6;border-color:#2e7d32}.lq-bin.no{background:#fdeeee}.lq-bin:hover{filter:brightness(.97)}
.lq-od{display:grid;gap:8px;margin:8px 0}.lq-od>div{display:flex;gap:12px;align-items:center;min-height:52px;border:3px dashed #d8b98a;border-radius:14px;padding:4px 14px;font-weight:800;background:#fffdf7}.lq-od>div.ok{border:3px solid #69b56b;background:#eef9ee}.lq-od b{flex:0 0 34px;height:34px;border-radius:50%;background:#8a4b2a;color:#fff;text-align:center;line-height:34px;font-size:1.1rem}
.lq-o2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.lq-o2 .lq-pool{grid-template-columns:1fr}
.lq-pool{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:8px 0}.lq-pool button,.lq-mt button{border:3px solid #ffa94d;border-radius:16px;background:#fff;font-family:inherit;font-weight:800;font-size:1em;line-height:1.6;color:#3b3229;padding:8px 12px;min-height:58px;cursor:pointer;text-align:left}.lq-pool button.no{border-color:#c62828;background:#fdeeee}
.lq-pool button>i,.lq-od>div>i{font-style:normal;font-size:1.7rem;margin-right:8px}
.lq-mt{display:grid;gap:10px;margin:8px 0}.lq-mt button{text-align:center;border-color:#74b3c7}.lq-mt button>i{display:block;font-style:normal;font-size:2.2rem;line-height:1.25}.lq-mt button.on{background:#fff3bf}.lq-mt button.seen::after{content:'✓ 看過了';display:block;font-size:.8rem;color:#2e7d32}
.lq-plan{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;background:#efe3d0;border:6px solid #8a5a3a;border-radius:18px;padding:12px;margin:8px 0}.lq-plan button{border:3px solid #b98f68;border-radius:14px;background:#fffaf0;min-height:104px;font-family:inherit;font-weight:900;font-size:.9em;color:#3b3229;cursor:pointer;line-height:1.5;padding:6px 4px}.lq-plan button>i{display:block;font-style:normal;font-size:2.3rem;line-height:1.25}.lq-plan button.on{background:#fff3bf;border-color:#e8590c}.lq-plan button.ok{background:#d9f2d9;border-color:#2e7d32}.lq-plan button.no{background:#fdeeee;border-color:#c62828}.lq-plan button.seen{border-color:#2e7d32}.lq-plan .wide{grid-column:span 2}
.lq-op{border:4px solid #1f6f8b;border-radius:18px;background:#f4fafc;padding:12px 16px;margin:8px 0}.lq-op .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0;font-weight:900}.lq-op .r button,.lq-chip{border:2px solid #1f6f8b;border-radius:99px;background:#fff;font-family:inherit;font-weight:900;font-size:1.05rem;min-height:46px;padding:4px 16px;cursor:pointer;color:#14556c;line-height:1.4}.lq-op .r button.on,.lq-chip.on{background:#1f6f8b;color:#fff}
.lq-op .q{background:#fff;border:2px solid #9cc3d0;border-radius:10px;padding:6px 12px;font-weight:800;min-height:30px}
.lq-rs{display:grid;gap:8px;margin:8px 0}.lq-rs>button,.lq-rs>div{display:block;width:100%;box-sizing:border-box;text-align:left;border:2px solid #9cc3d0;border-radius:12px;background:#fff;font-family:inherit;font-weight:800;font-size:1.05rem;line-height:1.55;padding:8px 14px;color:#22323f}.lq-rs>button{cursor:pointer}.lq-rs small{display:block;font-weight:700;font-size:.95rem;color:#4a5b66}.lq-rs .g{border-color:#69b56b;background:#eef9ee}.lq-rs .b{border-color:#f0a07a;background:#fff4ec}
.lq-dt{width:100%;border-collapse:collapse;background:#fff}.lq-dt td,.lq-dt th{border:1px solid #9cc3d0;padding:6px 12px;font-weight:800;text-align:left;font-size:1.05rem}.lq-dt th{width:7em;background:#e4f1f5;color:#14556c}
.lq-sea{background:linear-gradient(#bfe6f5,#4aa3c7);border-radius:18px;padding:12px 16px;margin:8px 0}.lq-sea .n{font-weight:900;font-size:1.25rem;color:#0b3e52}
.lq-wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin:10px 0}.lq-wk button{border:3px solid #9775fa;border-radius:14px;background:#fff;font-family:inherit;font-weight:900;font-size:1rem;line-height:1.45;min-height:132px;padding:6px 4px;color:#3b3229;cursor:pointer}.lq-wk small{display:block;font-size:.88rem;font-weight:700}.lq-wk i{display:block;font-style:normal;font-size:1.8rem;line-height:1.4;min-height:1.4em}.lq-wk .p{background:#e5dbff}.lq-wk .c{background:#fff3bf}
.lq-mat{display:block;width:100%;max-width:600px;margin:8px auto;border:0;background:none;padding:0;cursor:pointer;font-family:inherit}.lq-mat>div{display:flex;justify-content:center;gap:10px;min-height:150px;align-items:center;border-radius:20px;padding:12px;box-sizing:border-box}.lq-mat span.ch{display:flex;align-items:center;justify-content:center;width:84px;height:112px;font-weight:900;font-size:2.1rem;border-radius:8px;box-sizing:border-box;color:#3b2a1a;white-space:nowrap}
@media (max-width:760px){.lq-o2{grid-template-columns:1fr;gap:4px}.lq-plan{grid-template-columns:repeat(2,minmax(0,1fr))}.lq-wk{grid-template-columns:repeat(2,minmax(0,1fr))}.lq-wk button{min-height:96px}.lq-mat span.ch{width:62px;height:90px;font-size:1.5rem}.lq-bins.many{grid-template-columns:repeat(2,minmax(0,1fr))!important}.lq-mt{grid-template-columns:repeat(2,minmax(0,1fr))!important}.lq-sd{padding:12px}}`;

  window.PuppyLibAct = function (H) {
    const { btn, voice, V, asks, shuffle, art, U } = H;
    const pic = (p, t) => art[p] ? art[p](t) : `<span aria-hidden="true">${p}</span>`;
    const head = (t, s) => `<div class="lq-h">${V}<span>${t(s)}</span></div>`;
    const A = {};

    // ── 先學會：一張一張的說明卡，可以往回看；dm 是示範，一步一步出現 ──
    A.teach = (g, el, R, t, o, done) => {
      let i = 0; const seen = {};
      const draw = () => {
        const s = o[i], n = s.dm ? (seen[i] || 1) : 0, more = s.dm && n < s.dm.length;
        el.innerHTML = `<div class="lq-sd"><span class="lq-dots">${i + 1}／${o.length}</span>${s.pic ? `<div class="lq-art">${pic(s.pic, t)}</div>` : ''}<h4>${V}<span>${t(s.h)}</span></h4>${(s.t || []).map(x => `<p>${t(x)}</p>`).join('')}${s.ex ? `<div class="lq-ex">${s.ex.map(x => `<div class="${x[0] ? '' : 'no'}"><b>${x[0] ? '✅' : '❌'}</b><span>${t(x[1])}</span></div>`).join('')}</div>` : ''}${s.dm ? `<div class="lq-dm"><b>👀 ${t(U.demo)}</b><ol>${s.dm.slice(0, n).map(x => `<li>${t(x)}</li>`).join('')}</ol></div>` : ''}</div>
          <div class="lb-row">${i ? `<button class="btn btn-soft" data-pv="1">◀ ${t(U.prev)}</button>` : ''}<button class="btn btn-orange" data-nx="1">${more ? t(U.more) + ' ▼' : i + 1 < o.length ? t(U.next) + ' ▶' : t(U.toPlay) + ' ▶'}</button></div>`;
        voice(el, g, [s.h].concat(s.t || [], (s.ex || []).filter(x => x[0]).map(x => x[1]), s.dm ? s.dm.slice(0, n) : []));
        const pv = el.querySelector('[data-pv]'); if (pv) pv.addEventListener('click', () => { g.ctx.snd('tap'); i--; draw(); });
        el.querySelector('[data-nx]').addEventListener('click', () => { g.ctx.snd('tap'); if (more) { seen[i] = n + 1; draw(); g.talk(H.plain(s.dm[n]), .85); return; } i++; if (i < o.length) draw(); else done(); });
        try { el.querySelector('.lb-row').scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
      };
      draw();
    };
    A.qs = (g, el, R, t, o, done) => { R.key = () => '.lk-c[data-i="0"]'; asks(g, el, o.list, R, t, done); };

    // ── 分類：一次一張卡，點籃子或拖過去 ──
    A.sort = (g, el, R, t, o, done) => {
      const L = o.keep ? o.items : shuffle(o.items), score = o.score !== false && R.step >= 3; let i = 0;
      const nx = () => {
        if (i >= L.length) { done(); return; }
        const [e, txt, bin, why, hint] = L[i++]; let clean = true, over = false;
        const n = o.bins.length, many = n > 5;
        el.innerHTML = `${head(t, o.h)}<div class="lk-prog">${i}／${L.length}</div><button class="lq-card1"><i aria-hidden="true">${e}</i><span>${t(txt)}</span></button><div class="lq-bins${n > 3 ? ' many' : ''}" style="grid-template-columns:repeat(${many ? (o.bins.length > 6 ? 5 : 3) : o.bins.length},minmax(0,1fr))">${o.bins.map(b => `<button class="lq-bin" data-b="${b[0]}" style="--c:${b[3] || '#1f6f8b'}"><i aria-hidden="true">${b[1]}</i>${t(b[2])}${b[4] ? `<small>${t(b[4])}</small>` : ''}</button>`).join('')}</div>`;
        voice(el, g, [o.h, txt]);
        const put = b => {
          if (over) return; const id = b.dataset.b;
          if (id === bin) { over = true; b.classList.add('ok'); if (score) R.one(clean); g.good(t(why)); if (t !== H.same) g.talk(H.plain(why), .85); btn(el, t(U.go) + ' ▶', nx, g); }
          else { clean = false; b.classList.add('no', 'lk-shake'); g.after(600, () => b.classList.remove('no', 'lk-shake')); g.miss(t((hint && (typeof hint === 'string' ? hint : hint[id])) || o.bad || U.again)); }
        };
        el.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', () => put(b)));
        g.drag(el.querySelector('.lq-card1'), '[data-b]', put, () => g.talk(H.plain(txt), .85));
        R.key = () => `[data-b="${bin}"]`;
      };
      nx();
    };

    // ── 排順序：照順序點 ──
    A.order = (g, el, R, t, o, done) => {
      const pool = shuffle(o.items.map((_, k) => k)); let n = 0, clean = true;
      const draw = () => {
        el.innerHTML = `${head(t, o.h)}<div class="lq-o2"><div class="lq-pool">${pool.map(k => `<button data-o="${k}"><i aria-hidden="true">${o.items[k][0]}</i>${t(o.items[k][1])}</button>`).join('')}</div><div class="lq-od">${o.items.map((x, k) => `<div class="${k < n ? 'ok' : ''}"><b>${k + 1}</b>${k < n ? `<i aria-hidden="true">${x[0]}</i><span>${t(x[1])}</span>` : ''}</div>`).join('')}</div></div>`;
        voice(el, g, [o.h].concat(pool.map(k => o.items[k][1])));
        el.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => {
          const k = +b.dataset.o;
          if (k === n) { n++; pool.splice(pool.indexOf(k), 1); const w = o.items[k][2]; draw(); g.good(w ? t(w) : t(o.items[k][1])); if (t !== H.same) g.talk(H.plain(w || o.items[k][1]), .85); if (n === o.items.length) { if (R.step >= 3) R.one(clean); btn(el, t(U.go) + ' ▶', done, g); } }
          else { clean = false; b.classList.add('no', 'lk-shake'); g.after(600, () => b.classList.remove('no', 'lk-shake')); g.miss(t(o.bad || U.again)); }
        }));
      };
      R.key = () => `[data-o="${n}"]`; draw();
    };

    // ── 認識一群東西：每一張都點點看 ──
    A.meet = (g, el, R, t, o, done) => {
      const seen = {}; let fin = false;
      el.innerHTML = `${head(t, o.h)}<div class="lq-mt" style="grid-template-columns:repeat(${o.cols || 3},minmax(0,1fr))">${o.cards.map((c, i) => `<button data-m="${i}"><i aria-hidden="true">${c[0]}</i>${t(c[1])}</button>`).join('')}</div><div class="lq-tip" data-ex="1">👆 ${t(o.tip || U.tapAll)}</div><div></div>`;
      voice(el, g, o.h);
      el.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.m; g.ctx.snd('tap'); el.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); b.classList.add('seen'); seen[i] = 1;
        el.querySelector('[data-ex]').innerHTML = `<b>${t(o.cards[i][1])}</b><br>${t(o.cards[i][2])}`; g.talk(H.plain(o.cards[i][2]), .85);
        if (!fin && Object.keys(seen).length === o.cards.length) { fin = true; btn(el.lastElementChild, t(U.go) + ' ▶', done, g); }
      }));
      R.key = () => '[data-m]:not(.seen)';
    };

    // ── 圖書館地圖：先逛一圈（walk），再幫客人帶路（qs：[客人, 問題, [地方…], 說明]）──
    A.map = (g, el, R, t, o, done) => {
      const P = o.places, ids = Object.keys(P); let i = 0;
      const map = () => `<div class="lq-plan">${ids.map(k => `<button data-p="${k}" class="${P[k][3] || ''}"><i aria-hidden="true">${P[k][0]}</i>${t(P[k][1])}</button>`).join('')}</div>`;
      if (o.walk) {
        const seen = {}; let fin = false; el.innerHTML = `${head(t, o.h)}<div class="lq-tip" data-ex="1">👇 ${t(U.tapAll)}</div>${map()}<div></div>`; voice(el, g, o.h);
        el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.p; g.ctx.snd('tap'); el.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); b.classList.add('seen'); seen[k] = 1; el.querySelector('[data-ex]').innerHTML = `<b>${P[k][0]} ${t(P[k][1])}</b><br>${t(P[k][2])}`; g.talk(H.plain(P[k][2]), .85); if (!fin && Object.keys(seen).length === ids.length) { fin = true; btn(el.lastElementChild, t(U.go) + ' ▶', done, g); } }));
        R.key = () => '[data-p]:not(.seen)'; return;
      }
      const nx = () => {
        if (i >= o.qs.length) { done(); return; }
        const [ico, q, ans, why] = o.qs[i++]; let clean = true, over = false;
        el.innerHTML = `${head(t, o.h)}<div class="lk-prog">${i}／${o.qs.length}</div><div class="lq-guest"><span aria-hidden="true">${ico}</span><div>${t(q)}</div></div>${map()}<div></div>`; voice(el, g, [q]);
        el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => {
          if (over) return; const k = b.dataset.p;
          if (ans.includes(k)) { over = true; if (R.step >= 3) R.one(clean); b.classList.add('ok'); g.good(t(why)); g.talk(H.plain(why), .85); btn(el.lastElementChild, t(U.go) + ' ▶', nx, g); }
          else { clean = false; b.classList.add('no'); g.after(700, () => b.classList.remove('no')); g.miss(t(P[k][2])); }
        }));
        R.key = () => `[data-p="${ans[0]}"]`;
      };
      nx();
    };

    // ── 照著畫面做：一步一個畫面，點對的按鈕 ──　steps：{ h, body:[…], b:[[按鈕, 1 對／0 不對, 說明]] }
    A.sim = (g, el, R, t, o, done) => {
      let i = 0; const score = R.step >= 3;
      const nx = () => {
        if (i >= o.steps.length) { done(); return; }
        const s = o.steps[i++], bs = o.keep ? s.b.map((_, k) => k) : shuffle(s.b.map((_, k) => k)); let clean = true, over = false;
        el.innerHTML = `${head(t, o.h)}<div class="lk-prog">${i}／${o.steps.length}</div><div class="lq-op"><div class="r">${o.frame}</div><div class="q">${t(s.h)}</div><div style="padding:6px 4px;font-weight:700">${(s.body || []).map(x => `<div>${t(x)}</div>`).join('')}</div><div class="lq-rs">${bs.map(k => `<button data-s="${k}">${t(s.b[k][0])}</button>`).join('')}</div></div><div></div>`; voice(el, g, [s.h].concat(s.body || []));
        el.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { if (over || b.disabled) return; const x = s.b[+b.dataset.s]; if (x[1]) { over = true; b.classList.add('g'); if (score) R.one(clean); g.good(t(x[2])); btn(el.lastElementChild, t(U.go) + ' ▶', nx, g); } else { clean = false; b.disabled = true; b.classList.add('b'); g.miss(t(x[2])); } }));
        R.key = () => `[data-s="${s.b.findIndex(x => x[1])}"]`;
      };
      nx();
    };

    // ── 模擬的圖書館查詢機 ──　books：id → [書名, 作者, 索書號, [主題], 狀態, 地點]；qs：{ e, say, kw:[關鍵字], ok, f 建議欄位, k 建議關鍵字, act, why }
    const FD = ['書名', '作者', '主題'];
    const STAT = { in: '在架上', out: '已借出', ref: '限館內閱覽' };
    const ACTS = { get: '🚶 照索書號去書架拿', res: '🔔 按「預約」，書還回來會通知', ref: '📖 在圖書館裡看，不能帶回家' };
    A.opac = (g, el, R, t, o, done) => {
      let i = 0; const score = R.step >= 3, B = o.books;
      const nx = () => {
        if (i >= o.qs.length) { done(); return; }
        const q = o.qs[i++]; let f = -1, kw = '', clean = true, over = false; const chips = shuffle(q.kw);
        el.innerHTML = `<div class="lq-h">🖥️ ${o.h}　${i}／${o.qs.length}</div><div class="lq-guest"><span aria-hidden="true">${q.e}</span><div>${q.say}</div></div><div class="lq-op"><div class="r"><span>① 查什麼：</span>${FD.map((x, k) => `<button data-f="${k}">${x}</button>`).join('')}</div><div class="r"><span>② 關鍵字：</span>${chips.map((x, k) => `<button data-k="${k}">${x}</button>`).join('')}</div><div class="r"><button data-go="1" style="background:#ffec99">🔍 查詢</button></div><div data-out="1"></div></div><div></div>`;
        const out = el.querySelector('[data-out]');
        const mark = () => { el.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', +b.dataset.f === f)); el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', chips[+b.dataset.k] === kw)); };
        el.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { if (over) return; f = +b.dataset.f; g.ctx.snd('tap'); mark(); }));
        el.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { if (over) return; kw = chips[+b.dataset.k]; g.ctx.snd('tap'); mark(); }));
        const hits = () => Object.keys(B).filter(id => { const x = B[id]; return f === 0 ? x[0].includes(kw) : f === 1 ? x[1] === kw : x[3].includes(kw); });
        el.querySelector('[data-go]').addEventListener('click', () => {
          if (over) return; if (f < 0 || !kw) { g.say('先選「查什麼」，再選一個關鍵字。', 'warn'); return; }
          const h = hits(); g.ctx.snd('tap'); g.say('');
          out.innerHTML = `<b>${FD[f]}有「${kw}」：找到 ${h.length} 筆</b><div class="lq-rs">${h.map(id => `<button data-bo="${id}">${B[id][0]}<small>作者：${B[id][1]}　主題：${B[id][3].join('、')}</small></button>`).join('')}</div>`;
          if (!h.length) g.say(`查不到。「${kw}」是${FD[f]}嗎？換一個查法，或換一個關鍵字。`, 'warn');
          out.querySelectorAll('[data-bo]').forEach(b => b.addEventListener('click', () => {
            if (over) return; const id = b.dataset.bo;
            if (id !== q.ok) { clean = false; b.classList.add('b'); g.miss((q.bad && q.bad[id]) || '這本不是客人要的，再讀一次他說的話。'); return; }
            over = true; if (score) R.one(clean); g.good('找到了！再看看這本書現在的狀態。'); detail(id);
          }));
          try { out.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
        });
        const detail = id => {
          const x = B[id]; let cl = true, ov = false;
          out.innerHTML = `<table class="lq-dt"><tr><th>書名</th><td>${x[0]}</td></tr><tr><th>作者</th><td>${x[1]}</td></tr><tr><th>索書號</th><td>${x[2]}</td></tr><tr><th>放在哪裡</th><td>${x[5]}</td></tr><tr><th>狀態</th><td>${STAT[x[4]]}${x[4] === 'out' ? `（${x[6]} 到期）` : ''}</td></tr></table><b style="display:block;margin-top:8px">接下來，請客人怎麼做？</b><div class="lq-rs">${Object.keys(ACTS).map(k => `<button data-a="${k}">${ACTS[k]}</button>`).join('')}</div>`;
          const ans = { in: 'get', out: 'res', ref: 'ref' }[x[4]];
          out.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { if (ov || b.disabled) return; if (b.dataset.a === ans) { ov = true; b.classList.add('g'); if (score) R.one(cl); g.good(q.why); btn(el.lastElementChild, '繼續 ▶', nx, g); } else { cl = false; b.disabled = true; b.classList.add('b'); g.miss(`看「狀態」那一格：這本書${STAT[x[4]]}。`); } }));
          R.key = () => `[data-a="${ans}"]`;
          try { out.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
        };
        R.key = () => out.querySelector(`[data-bo="${q.ok}"]`) ? `[data-bo="${q.ok}"]` : f !== q.f ? `[data-f="${q.f}"]` : kw !== q.k ? `[data-k="${chips.indexOf(q.k)}"]` : '[data-go]';
      };
      nx();
    };

    // ── 關鍵字釣魚 ──　rounds：{ want, words, docs:[[標題, [標籤], 1 要的／0 不要的]], ok:[…], max, why, few, many }
    A.fish = (g, el, R, t, o, done) => {
      let i = 0; const score = R.step >= 3;
      const nx = () => {
        if (i >= o.rounds.length) { done(); return; }
        const r = o.rounds[i++], W = shuffle(r.words); let on = [], tries = 0, over = false;
        el.innerHTML = `<div class="lq-h">🎣 ${o.h}　${i}／${o.rounds.length}</div><div class="lq-guest"><span aria-hidden="true">${r.e || '🙋'}</span><div>${r.want}</div></div><div class="lq-tip">選 1 到 3 個關鍵字當魚餌，再下竿。目標：釣到 1 到 ${r.max || 4} 條，而且都是你要的。</div><div class="lq-op"><div class="r">${W.map((w, k) => `<button data-w="${k}">${w}</button>`).join('')}</div><div class="r"><button data-go="1" style="background:#ffec99">🎣 下竿（搜尋）</button></div></div><div data-out="1"></div><div></div>`;
        const out = el.querySelector('[data-out]'), bs = el.querySelectorAll('[data-w]');
        bs.forEach(b => b.addEventListener('click', () => { if (over) return; const w = W[+b.dataset.w]; if (on.includes(w)) on = on.filter(x => x !== w); else if (on.length < 3) on.push(w); else { g.say('最多選 3 個。先點掉一個再換。', 'warn'); return; } g.ctx.snd('tap'); bs.forEach(x => x.classList.toggle('on', on.includes(W[+x.dataset.w]))); }));
        el.querySelector('[data-go]').addEventListener('click', () => {
          if (over) return; if (!on.length) { g.say('先選一個關鍵字。', 'warn'); return; }
          const h = r.docs.filter(d => on.every(w => d[1].includes(w))), good = h.filter(d => d[2]).length, big = on.length === 1 && r.big && r.big[on[0]], n = big || h.length; tries++;
          out.innerHTML = `<div class="lq-sea"><div class="n">搜尋「${on.join('　')}」：${n} 條魚${big ? '，實在太多了！' : ''}</div><div class="lq-rs">${h.slice(0, 6).map(d => `<div class="${d[2] ? 'g' : 'b'}">${d[2] ? '🐟' : '🥾'} ${d[0]}</div>`).join('')}${big ? '<div>⋯⋯還有好多好多</div>' : ''}</div></div>`;
          if (!big && h.length && good === h.length && h.length <= (r.max || 4)) { over = true; if (score) R.one(tries === 1); g.good(r.why); btn(el.lastElementChild, '繼續 ▶', nx, g); }
          else g.miss(!h.length ? (r.few || '一條都沒有。少放一個字，或換一個別人也會用的說法。') : (r.many || '太多了，還混進不要的。再加一個關鍵字，把範圍縮小。'));
          try { out.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
        });
        R.key = () => { const k = W.findIndex(w => r.ok.includes(w) !== on.includes(w)); return k < 0 ? '[data-go]' : `[data-w="${k}"]`; };
      };
      nx();
    };

    // ── 安排一週：點一下換一種（空白 → 練習 → 檢查）──
    A.week = (g, el, R, t, o, done) => {
      const st = o.days.map(() => 0), IC = ['', '📘', '🔍'], NM = ['（空白）', '練習', '檢查']; let clean = true, over = false;
      el.innerHTML = `<div class="lq-h">📅 ${o.h}</div>${o.rule.map(x => `<div class="lq-tip">${x}</div>`).join('')}<div class="lq-wk">${o.days.map((d, k) => `<button data-d="${k}"></button>`).join('')}</div><div class="lb-row"><button class="btn btn-soft" data-ck="1">✅ 看看這樣行不行</button></div><div></div>`;
      const bs = el.querySelectorAll('[data-d]'), draw = () => bs.forEach((b, k) => { b.className = ['', 'p', 'c'][st[k]]; b.innerHTML = `${o.days[k][0]}<small>${o.days[k][1]}</small><i>${IC[st[k]]}</i><small>${NM[st[k]]}</small>`; });
      bs.forEach((b, k) => b.addEventListener('click', () => { if (over) return; st[k] = (st[k] + 1) % 3; g.ctx.snd('tap'); draw(); })); draw();
      el.querySelector('[data-ck]').addEventListener('click', () => {
        if (over) return; const p = st.map((x, k) => x === 1 ? k : -1).filter(k => k >= 0), c = st.map((x, k) => x === 2 ? k : -1).filter(k => k >= 0), busy = st.findIndex((x, k) => x && o.days[k][2]);
        const e = busy >= 0 ? `${o.days[busy][0]}「${o.days[busy][1]}」，那天很難做到，換一天吧。` : p.length < o.need ? `現在有 ${p.length} 天練習，還差 ${o.need - p.length} 天。` : p.length > o.need ? `${p.length} 天練習太多了，會很累。${o.need} 天就夠。` : c.length !== 1 ? '還要留 1 天「檢查」，看看自己學得怎麼樣。' : c[0] < p[p.length - 1] ? '檢查要放在最後一次練習的後面，才知道有沒有學會。' : '';
        if (e) { clean = false; g.miss(e); return; }
        over = true; if (R.step >= 3) R.one(clean); g.good(o.why); btn(el.lastElementChild, '繼續 ▶', done, g);
      });
      R.key = () => { const k = o.ok.findIndex((x, j) => x !== st[j]); return k < 0 ? '[data-ck]' : `[data-d="${k}"]`; };
    };

    // ── 書的演變：在不同的材料上寫同一句話 ──　mats：[圖, 名字, 每個字要點幾下, 說明, 底色, 字框]
    A.write = (g, el, R, t, o, done) => {
      let i = 0;
      const nx = () => {
        if (i >= o.mats.length) { done(); return; }
        const m = o.mats[i++], N = o.txt.length, need = m[2] ? m[2] * N : 1; let k = 0;
        el.innerHTML = `${head(t, o.h)}<div class="lk-prog">${i}／${o.mats.length}</div><div class="lq-guest"><span aria-hidden="true">${m[0]}</span><div>${t(m[1])}</div></div><button class="lq-mat" data-wr="1" aria-label="在這裡寫字"><div style="background:${m[4]}"></div></button><div class="lq-tip">👆 ${t(m[5])}</div><div></div>`; voice(el, g, [o.h, m[5]]);
        const box = el.querySelector('.lq-mat>div'), draw = () => { box.innerHTML = o.txt.split('').map((c, j) => { const p = m[2] ? Math.max(0, Math.min(1, (k - j * m[2]) / m[2])) : k; return `<span class="ch" style="${m[6]}"><span style="opacity:${p}">${c}</span></span>`; }).join(''); }; draw();
        el.querySelector('[data-wr]').addEventListener('click', () => { if (k >= need) return; k++; g.ctx.snd('tap'); draw(); if (k === need) { g.good(t(m[3])); g.talk(H.plain(m[3]), .85); btn(el.lastElementChild, t(U.go) + ' ▶', nx, g); } });
        R.key = () => '[data-wr]';
      };
      nx();
    };
    return A;
  };
})();
