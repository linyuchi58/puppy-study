// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 📦 柱體、錐體和球：畫面和流程（v3.154.0，約 5 年級）
// 老師 2026-12-31：「完整製作出讓學生自我操作，逐步學會每頁教材題目。也包含您特別設計的闖關挑戰……
//   展開圖要能方便的用滑鼠拖曳來控制觀察的左右或上下角度，或是拉近旋轉，也要很方便的操作展開、縮合、可以控制全自動慢慢展開；
//   對面、相鄰、透視感覺都希望可以讓學生藉由操作來完整理解。」
// 三個部分：📘 一步一步學（題目在 solid_data.js）、🔬 展開圖實驗室（自由玩）、🏆 闖關挑戰（每關 5 題）。3D 在 solid3d.js。
// 這三個檔打開單元才下載（math.js 的 openSolid），不影響其他頁面。
// 紀錄：state.solid = { days: { 日期: { 代號: 次數 } }, done: { 代號: 次數 }, star: { 代號: 1 }, best: { 代號: 最多答對幾題 } }。雲端合併：數字取大。
// 獎勵：每一課第一次完成 +4 經驗值，一次就答對 7 成以上 +1⭐（沒拿到可以再練再拿，一課只有一次）；
//       闖關每關第一次過關（5 題答對 4 題以上）+1⭐；之後每天第一次過關 +1⭐（一天最多 1 顆）。
(function () {
  'use strict';
  const S = window.PuppySolid3D, D = window.PuppySolidData, { SEC, LES, CH, GQ, GZ, VN, BASE, SIDE, HOT, C2, nm, isC, isR, cnt, sc, relIds, boxNet, shuf, pick } = D, PI = Math.PI;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function todayStr() { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  const QN = 5, PASS = 4, LBY = {}; LES.forEach(l => { LBY[l.id] = l; });
  let pane = null, api = null, onBack = null, view = 'home', run = null, V = null, ctx = null, seq = 0, lastG = 's1', spd = 7, lb = { k: 'cube', m: 'opp' };
  const $ = q => pane && pane.querySelector(q), $$ = q => (pane ? [...pane.querySelectorAll(q)] : []);

  // ══════════════════════ 紀錄和獎勵 ══════════════════════
  function data() { const st = api.getState(); if (!st.solid || typeof st.solid !== 'object' || Array.isArray(st.solid)) st.solid = {}; const m = st.solid; ['days', 'done', 'star', 'best'].forEach(k => { if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {}; }); return m; }
  function today() { const m = data(), d = todayStr(); if (!m.days[d] || typeof m.days[d] !== 'object') m.days[d] = {}; Object.keys(m.days).sort().slice(0, -30).forEach(k => { delete m.days[k]; }); return m.days[d]; }
  // 6 年級以上來做 5 年級的課：照樣有星星；只有「程度高兩級以上」才沒有（和其他數學課一樣）
  function easy() { const PT = window.PuppyPlaytime, g = !!(PT && PT.guest && PT.guest()); let mine = 0; try { mine = window.PuppyMath && window.PuppyMath.myGrade ? window.PuppyMath.myGrade() : 0; } catch (e) { /* 忽略 */ } return !g && !!(mine && 5 <= mine - 2); }
  function give(key, name, xp, stars, first) {
    api.save();
    if (xp || stars) api.award(xp, stars, 'math', `柱體、錐體和球：${name}`, `數學教室／柱體、錐體和球／${name}`);
    try { if (window.PuppyCurl) window.PuppyCurl.learn('solid:' + key, { easy: easy() }); } catch (e) { /* 忽略 */ }
    try { if (window.PuppyPlaytime && first) window.PuppyPlaytime.earn('solid:' + key, `柱體、錐體和球：${name}`, { gr: 5, easy: easy() }); } catch (e) { /* 忽略 */ }
  }
  function rewardLesson(l, ok, all) {
    const d = today(), m = data(), k = l.id, n = +d[k] || 0, before = +m.done[k] || 0, good = !all || ok / all >= 0.7, had = !!m.star[k];
    d[k] = n + 1; m.done[k] = before + 1; if (good) m.star[k] = 1;
    const star = good && !had && !easy() ? 1 : 0, xp = !before ? 4 : !n ? 2 : 0; give(k, l.name, xp, star, !before);
    return `${xp ? `+${xp} 經驗值` : '今天這一課的經驗值拿過了'}${star ? '、+1⭐' : !good && !had ? '。一次就答對 7 成以上才有星星，再練一次就拿得到！' : ''}`;
  }
  function rewardChal(c, ok) {
    const d = today(), m = data(), k = c[0], pass = ok >= PASS, n = +d[k] || 0; d[k] = n + 1; m.best[k] = Math.max(+m.best[k] || 0, ok); if (pass) m.done[k] = (+m.done[k] || 0) + 1;
    const first = pass && !m.star[k], daily = pass && !first && !d.gs; if (first) m.star[k] = 1; if (daily) d.gs = 1;
    const star = (first || daily) && !easy() ? 1 : 0, xp = !n ? 6 : n <= 2 ? 3 : 0; give(k, '闖關／' + c[2], xp, star, first);
    return `${xp ? `+${xp} 經驗值` : '這一關今天的經驗值拿完了'}${star ? `、+1⭐${daily ? '（今天的闖關星星）' : ''}` : pass ? '' : `。答對 ${PASS} 題以上就過關，再試一次！`}`;
  }

  // ══════════════════════ 樣式 ══════════════════════
  function css() {
    if (document.getElementById('soStyle')) return; const s = document.createElement('style'); s.id = 'soStyle';
    s.textContent = `
.so-root{max-width:1180px;margin:0 auto}.so-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.so-top h3{margin:0;font-size:1.15rem;flex:1;min-width:140px}
.so-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:8px 0 14px}
.so-card{border:2px solid #e3e8f0;border-radius:16px;padding:12px;background:#fff;text-align:left;cursor:pointer;font:inherit;color:inherit;display:flex;gap:10px;align-items:center}.so-card:hover{border-color:#8ecae6}
.so-card i{font-style:normal;font-size:1.8rem}.so-card b{display:block;font-size:1.05rem}.so-card small{color:#5b6672;line-height:1.5;display:block}.so-card.ok{background:#f1fbf1;border-color:#a5d6a7}.so-card.big{border-color:#ffc83d;background:#fffaf0}
.so-sec summary{cursor:pointer;font-weight:800;font-size:1.08rem;padding:10px 4px}.so-sec summary small{font-weight:400;color:#5b6672;margin-left:8px}
.so-split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px;align-items:start}.so-split.one{grid-template-columns:minmax(0,1fr);max-width:760px;margin:0 auto}
@media (max-width:820px){.so-split{grid-template-columns:minmax(0,1fr)}.so-play+.so-split .so-step{order:-1}}
.so-view{position:relative;height:min(46vh,460px);min-height:270px;border:2px solid #dbe5ee;border-radius:16px;overflow:hidden;background:linear-gradient(#f3f9fd,#fbfdf8);box-sizing:border-box}@media (max-width:820px){.so-view{height:40vh}}
.so-cv{width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline-offset:-3px}.so-cv:active{cursor:grabbing}.so-tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.so-tag{position:absolute;left:0;top:0;font-weight:800;font-size:1.05rem;color:#1d2b36;background:rgba(255,255,255,.88);border-radius:8px;padding:0 6px;white-space:nowrap}.so-tag.q{background:#c92a2a;color:#fff;border-radius:999px;padding:2px 10px}.so-tag.warn{background:#ffe3e3;color:#b02525}
.so-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}.so-b{flex:0 0 auto;white-space:nowrap;min-height:40px;padding:4px 12px;border:2px solid #cfd8e3;border-radius:12px;background:#fff;color:#33424f;font:inherit;font-weight:700;cursor:pointer}.so-b:hover{border-color:#8ecae6}.so-b.on{background:#1864ab;border-color:#1864ab;color:#fff}.so-b:disabled{opacity:.45;cursor:default}.so-b.go{background:#fff3bf;border-color:#ffc83d}
.so-fold{background:#fffaf0;border:2px solid #ffe08a;border-radius:14px;padding:8px 12px;margin-top:8px}.so-fold .so-bar{margin-top:6px}.so-sl{display:flex;align-items:center;gap:8px;font-weight:800}
.so-fold input[type=range],.so-ex input[type=range]{flex:1;min-width:120px;height:32px;accent-color:#ff9800;cursor:pointer}
.so-ex{margin-top:8px}.so-ex label{display:flex;align-items:center;gap:8px;font-weight:700;margin:4px 0;flex-wrap:wrap}.so-live{font-weight:800;color:#b3134f;line-height:1.6;min-height:1.6em}
.so-step{border:2px solid #cfe3ff;background:#f5f9ff;border-radius:16px;padding:14px}.so-n{display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap}.so-n span{width:12px;height:12px;border-radius:50%;background:#d5dde6}.so-n .ok{background:#66bb6a}.so-n .help{background:#ffb74d}.so-n .cur{outline:2px solid #ff9800;outline-offset:1px}
.so-q{font-size:1.15rem;line-height:1.7;margin-bottom:10px}.so-opts{display:grid;gap:8px}.so-opts.wide{grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}
.so-opt{min-height:50px;padding:8px 14px;border:2px solid #b8c7d6;border-radius:14px;background:#fff;color:#22303c;font:inherit;font-size:1.08rem;font-weight:700;text-align:left;cursor:pointer}.so-opt:hover{border-color:#1971c2}.so-opt.no{opacity:.6;border-color:#ffa8a8;background:#fff5f5}.so-opt.yes{border-color:#40c057;background:#ebfbee}.wide .so-opt{text-align:center}
.so-svg{display:block;max-width:100%;height:auto;margin:0 auto}.so-st{font-size:17px;font-weight:800;text-anchor:middle;dominant-baseline:central;fill:#1d2b36;stroke:none}.so-pic{max-width:260px;margin:0 auto 10px}.so-pic svg{width:100%}
.so-msg{min-height:1.5em;margin-top:10px;font-weight:800;line-height:1.6}.so-msg.ok{color:#237032}.so-msg.bad{color:#c2410c}.so-msg span{color:#22303c;font-weight:600}
.so-hint{background:#fff8e1;border-radius:12px;padding:8px 12px;line-height:1.7;margin-top:8px}.so-todo{background:#fff;border:2px dashed #ffb74d;border-radius:12px;padding:8px 12px;font-weight:800;line-height:1.6}.so-todo.ok{border:2px solid #69db7c;color:#237032}
.so-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}.so-f{display:flex;align-items:center;gap:8px;font-weight:700;margin:6px 0;flex-wrap:wrap}
.so-in{width:86px;font:inherit;font-size:1.3rem;font-weight:800;text-align:center;padding:4px;border:2px solid #90a4ae;border-radius:10px;background:#fff;color:#22303c;box-sizing:border-box}.so-in.bad{border-color:#fa5252;background:#fff5f5}.so-in.ok{border-color:#40c057;background:#ebfbee}
.so-tabw{overflow-x:auto}.so-tab{border-collapse:collapse;width:100%;min-width:330px;background:#fff}.so-tab td,.so-tab th{border:1px solid #cdd7e1;padding:4px;text-align:center;font-size:1rem}.so-tab .so-in{width:52px;font-size:1.1rem}.so-tab th svg{width:62px}
.so-item{border:3px solid #ffc83d;border-radius:16px;background:#fff;padding:8px;text-align:center;font-weight:800;max-width:200px;margin:0 auto 10px}
.so-bins{display:grid;grid-template-columns:1fr 1fr;gap:10px}.so-bin{border:2px dashed #90a4ae;border-radius:16px;background:#fff;padding:8px;min-height:110px;font:inherit;font-weight:800;font-size:1.1rem;cursor:pointer;color:#22303c}.so-bin:hover{border-color:#1971c2;background:#f0f8ff}.so-bin div{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.so-bin div svg{width:52px;margin:0}
.so-match{display:grid;grid-template-columns:1.2fr 1fr;gap:6px 14px}.so-m{min-height:62px;border:2px solid #b8c7d6;border-radius:12px;background:#fff;font:inherit;font-weight:800;font-size:1.05rem;cursor:pointer;color:#22303c;padding:2px 8px}.so-m svg{height:66px;width:auto}.so-m.sel{border-color:#ff9800;background:#fff8e1}.so-m.ok{border-color:#40c057;background:#ebfbee}.so-m.bad{border-color:#fa5252}
.so-thumbs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.so-thumbs button{width:72px;border:2px solid #cfd8e3;border-radius:10px;background:#fff;padding:2px;cursor:pointer}.so-thumbs button.seen{border-color:#69db7c}.so-thumbs button.on{border-color:#ff9800;background:#fff8e1}
.so-cnt{font-size:1.5rem;font-weight:900;color:#c92a2a}.so-mini{position:absolute;right:8px;bottom:8px;background:rgba(255,255,255,.92);border-radius:12px;padding:6px 8px;text-align:center;font-size:.85rem;font-weight:800;pointer-events:none}.so-load{padding:40px 16px;text-align:center;font-weight:800}
.so-done{border:2px solid #a5d6a7;background:#f1fbf1;border-radius:16px;padding:18px;text-align:center;line-height:1.9;max-width:620px;margin:0 auto}.so-done b.big{font-size:1.5rem;color:#237032;display:block}.so-spot{cursor:pointer}.so-spot:hover rect,.so-spot:focus rect{fill:#fff3bf}`;
    document.head.appendChild(s);
  }

  // ══════════════════════ 選單 ══════════════════════
  const top = (t, back) => `<div class="so-top"><button class="btn btn-soft" id="soBack">← ${esc(back)}</button><h3>${t}</h3></div>`;
  function homeHtml() {
    const m = data(), n = LES.filter(l => m.done[l.id]).length;
    return `<div class="card-box so-root">${top('📦 柱體、錐體和球（約 5 年級）', '回數學教室')}
      <p class="section-sub">每個形體都可以<b>轉一轉、拉近看、打開、摺回去</b>。照順序一課一課做，做完就去闖關！<br><small>依照教育部數學課綱（S-5-6、S-5-7）設計，用哪個版本的課本都適合。</small></p>
      <div class="so-cards"><button class="so-card big" data-go="lab"><i>🔬</i><span><b>展開圖實驗室</b><small>想玩哪個形體就玩哪個：展開、縮合、透視、找對面。老師上課示範也很好用。</small></span></button>
      <button class="so-card big" data-go="chal"><i>🏆</i><span><b>闖關挑戰</b><small>${CH.length} 個關卡，每次題目都不一樣。已過 ${CH.filter(c => m.star[c[0]]).length}／${CH.length} 關</small></span></button></div>
      <div class="so-q" style="margin:0"><b>📘 一步一步學</b>（完成 ${n}／${LES.length} 課）</div>
      ${SEC.map(([s, t, d]) => { const L = LES.filter(l => l.sec === s); return `<details class="so-sec" data-s="${s}"${lastG === s ? ' open' : ''}><summary>${t}<small>${d}　${L.filter(l => m.done[l.id]).length}／${L.length}</small></summary><div class="so-cards">${L.map(l => `<button class="so-card${m.done[l.id] ? ' ok' : ''}" data-l="${l.id}"><i>${l.icon}</i><span><b>${l.name}</b><small>${m.star[l.id] ? '⭐ 拿到了' : m.done[l.id] ? '做過了，再練可以拿 ⭐' : '還沒做'}</small></span></button>`).join('')}</div></details>`; }).join('')}</div>`;
  }
  function chalHtml() { const m = data(), d = today(); return `<div class="card-box so-root">${top('🏆 闖關挑戰', '回單元')}<p class="section-sub">每關 ${QN} 題，答對 ${PASS} 題以上就過關。每一關第一次過關有 1 顆 ⭐；以後每天第一次過關也有 1 顆 ⭐${d.gs ? '（今天拿過了）' : ''}。沒有限時，慢慢想！</p><div class="so-cards">${CH.map(c => `<button class="so-card${m.star[c[0]] ? ' ok' : ''}" data-c="${c[0]}"><i>${c[1]}</i><span><b>${c[2]}</b><small>${c[3]}<br>${m.best[c[0]] != null ? `最佳 ${m.best[c[0]]}／${QN}` : '還沒挑戰'}</small></span></button>`).join('')}</div></div>`; }

  // ══════════════════════ 3D 區塊和按鈕 ══════════════════════
  const viewHtml = () => `<div id="soView"><div class="so-load">3D 畫面準備中…</div></div><div id="soFold"></div><div class="so-ex" id="soEx"></div><div class="so-bar" id="soLook">
    ${[['top', '上面看'], ['front', '前面看'], ['side', '旁邊看'], ['under', '底下看'], ['home', '斜斜看'], ['in', '＋'], ['out', '－'], ['spin', '自動轉'], ['glass', '透視']].map(([k, t]) => `<button class="so-b" data-lk="${k}"${k === 'in' ? ' aria-label="拉近"' : k === 'out' ? ' aria-label="拉遠"' : ''}>${t}</button>`).join('')}</div>`;
  function endView() { if (V) { V.destroy(); V = null; } ctx = null; }
  // 3D 準備好了回傳 true；失敗會在畫面上說明
  async function openView(my) {
    if (V) return true; const bad = t => { const l = $('.so-load'); if (l) l.textContent = t; return false; };
    try { await S.load(); } catch (e) { return my === seq && bad('3D 畫面沒有下載成功，請檢查網路，再按左上角回去重新打開。'); }
    if (my !== seq || !$('#soView')) return false;
    try { V = S.View($('#soView'), {}); } catch (e) { return bad('這台裝置不能顯示 3D 畫面，請換一台電腦或平板試試。'); }
    $$('#soLook [data-lk]').forEach(b => { b.onclick = () => {
      if (!V) return; const k = b.dataset.lk, L = { top: [0, 88], front: [0, 3], side: [90, 3], under: [0, -80], home: [28, 26] };
      if (L[k]) { V.spin = false; V.look(...L[k]); V.moved += 90; } else if (k === 'in') V.zoomBy(1.2); else if (k === 'out') V.zoomBy(1 / 1.2); else if (k === 'spin') { V.spin = !V.spin; V.moved += 100; V.kick(); } else if (ctx && ctx.it) ctx.it.setGlass(!ctx.it.glass);
      looks();
    }; });
    return true;
  }
  function looks() { const a = $('[data-lk="spin"]'), g = $('[data-lk="glass"]'); if (a) a.classList.toggle('on', !!(V && V.spin)); if (g) { g.classList.toggle('on', !!(ctx && ctx.it && ctx.it.glass)); g.hidden = !(ctx && ctx.it); } }
  // 展開、縮合的控制列
  function foldBar(it, o) {
    const box = $('#soFold'); if (!box) return; if (!o.fold) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="so-fold"><label class="so-sl">縮合 <input type="range" id="soOpen" min="0" max="100" value="${it.open * 100}" aria-label="展開多少，左邊是盒子，右邊是攤平"> 展開</label><div class="so-bar"><button class="so-b go" id="soUn">▶ 慢慢展開</button><button class="so-b go" id="soFo">◀ 慢慢摺回</button><button class="so-b" id="soPa">停</button><span>速度</span>${[['慢', 12], ['中', 7], ['快', 3]].map(([t, v]) => `<button class="so-b${spd === v ? ' on' : ''}" data-sp="${v}">${t}</button>`).join('')}${it.net.steps > 1 ? `<button class="so-b${it.seq ? ' on' : ''}" id="soSeq">一面一面</button>` : ''}${o.ways || o.reshuf ? '<button class="so-b" id="soWay">換一種剪法</button>' : ''}</div><small id="soLock" hidden>先回答問題，答完就可以摺摺看。</small></div>`;
    const c = ctx, sl = $('#soOpen');
    it.onOpen = v => { sl.value = v * 100; if (v > 0.985) { if (c.wasShut) c.reopen = 1; c.wasOpen = 1; } if (v < 0.015) c.wasShut = 1; if (c.more) c.more(v); if (c.tick) c.tick(); };
    c.lock = v => { box.querySelectorAll('input, button').forEach(e => { e.disabled = v; }); $('#soLock').hidden = !v; }; if (o.lock) c.lock(true);
    sl.oninput = () => { it.play(null); it.setOpen(sl.value / 100); };
    const go = to => { if (Math.abs(it.open - to) < 0.02) it.setOpen(1 - to); it.play(to, spd); };
    $('#soUn').onclick = () => go(1); $('#soFo').onclick = () => go(0); $('#soPa').onclick = () => it.play(null);
    box.querySelectorAll('[data-sp]').forEach(b => { b.onclick = () => { spd = +b.dataset.sp; box.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); if (it.anim) it.play(it.anim.to, spd); }; });
    const sq = $('#soSeq'); if (sq) sq.onclick = () => { it.setSeq(!it.seq); sq.classList.toggle('on', it.seq); };
    const w = $('#soWay'); if (w) w.onclick = () => { c.n = (c.n || 0) + 1; c.w = c.w === 'star' ? 'row' : 'star'; const nx = o.reshuf ? boxNet(o.reshuf) : S.defNet(it.net.sol, c.w), q = { open: it.open, seq: it.seq, glass: it.glass, colors: it.cols }; it.remove(); c.it = V.add(nx, q); foldBar(c.it, o); if (c.reset) c.reset(); if (c.tick) c.tick(); };
  }
  const curve = (net, id) => (net.by[id] && net.by[id].smooth ? net.faces.filter(f => f.smooth).map(f => f.id) : [id]);   // 曲面算同一面
  const mats = (...m) => { const M = new window.THREE.Matrix4(); m.forEach(x => M.multiply(x)); return M; }, M4 = () => new window.THREE.Matrix4();
  const Tm = (x, y, z) => M4().makeTranslation(x, y, z), Rx = a => M4().makeRotationX(a), Ry = a => M4().makeRotationY(a), Rz = a => M4().makeRotationZ(a);
  const setM = (it, m) => { it.g.matrix.copy(m); it.g.matrixWorldNeedsUpdate = true; };
  function slider(o) { const c = ctx, l = document.createElement('label'); l.innerHTML = `${o.l} <input type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.v}">${o.r ? ` ${o.r}` : ''}`; $('#soEx').appendChild(l); const i = l.querySelector('input'); i.oninput = () => { o.on(+i.value); if (c.tick) c.tick(); }; o.on(+o.v); }
  const liveBox = () => { const e = document.createElement('div'); e.className = 'so-live'; $('#soEx').appendChild(e); return e; };
  // 把一個頂點或一條邊塗紅
  function mark(it, w, d) {
    const T = window.THREE, mt = new T.MeshBasicMaterial({ color: '#e03131', transparent: true, depthTest: !it.glass }), m = w === 'V' ? new T.Mesh(new T.SphereGeometry(0.075, 18, 14), mt) : new T.Mesh(S.tube([d], it.r * 2.2), mt);
    if (w === 'V') m.position.set(...d); m.renderOrder = 7; it.g.add(m); V.kick(); return m;
  }
  // 點的位置附近，最靠近的頂點／邊（躲在後面的比較不優先）
  function nearPart(it, w, p) {
    const pr = S.parts(it.net), X = pr.V.map(v => V.toScreen(it.world(v))), dz = X.map(s => s[2]), z0 = Math.min(...dz), zr = Math.max(...dz) - z0 || 1; let best = -1, bd = 1e9;
    const see = (d, z, lim, i) => { if (d < lim) { const k = d + (z - z0) / zr * 14; if (k < bd) { bd = k; best = i; } } };
    if (w === 'V') X.forEach((s, i) => see(Math.hypot(s[0] - p[0], s[1] - p[1]), s[2], 28, i));
    else pr.E.forEach(([a, b], i) => { const A = X[a], B = X[b], dx = B[0] - A[0], dy = B[1] - A[1], t = Math.max(0.06, Math.min(0.94, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); see(Math.hypot(A[0] + t * dx - p[0], A[1] + t * dy - p[1]), A[2] + t * (B[2] - A[2]), 22, i); });
    return best;
  }
  // 剪開以後還連著哪些面？ lost＝有面掉了；tree＝剛好可以攤平
  function cutState(net, pr, cuts) {
    const G = S.folded(net), nr = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3, own = pr.E.map(([a, b]) => net.faces.filter(f => G[f.id].pts.some(p => nr(p, pr.V[a])) && G[f.id].pts.some(p => nr(p, pr.V[b]))).map(f => f.id));
    const par = {}, q = ['D'], s = new Set(q); while (q.length) { const a = q.shift(); own.forEach((o, i) => { if (cuts.has(i) || !o.includes(a)) return; const b = o.find(x => x !== a); if (!s.has(b)) { s.add(b); par[b] = a; q.push(b); } }); }
    return { lost: s.size < 6, tree: s.size === 6 && cuts.size === 7, par };
  }

  // ══════════════════════ 依照題目擺好 3D 場景 ══════════════════════
  function stage(o) {
    V.clear(); V.onTap = null; V.spin = false; V.noGrid = false; V.moved = 0; V.lo = V.hi = 0; $('#soFold').innerHTML = ''; $('#soEx').innerHTML = ''; $$('.so-mini').forEach(e => e.remove());
    const T = window.THREE, c = ctx = {}; let look = [28, 26];
    const add = (k, q) => V.add(k.faces ? k : S.defNet(S.make(k, q && q.dim), (q && q.w) || 'row'), q);
    const ball = (r, col) => { const g = new T.Group(), sg = new T.SphereGeometry(r, 40, 28); g.add(new T.Mesh(sg, new T.MeshLambertMaterial({ color: col }))); g.add(new T.Mesh(new T.SphereGeometry(r * 1.025, 40, 28), new T.MeshBasicMaterial({ color: '#22303c', side: T.BackSide }))); g.children.forEach(m => { m.renderOrder = -1; }); return g; };
    const still = { still: 1 };
    if (o.s || o.net) {
      const q = Object.assign({}, o, { open: o.open || 0, glass: !!o.glass }); if (o.lie) q.pose = mats(Rz(o.lie), Tm(0, 0, 1), Rx(PI / 2), Tm(0, 0, -0.85));
      const it = c.it = add(o.net || o.s, q); c.w = o.w || 'row'; foldBar(it, o); if (o.top) look = [0, 82]; if (o.lie) look = [30, 24]; if (o.yaw != null) look = [o.yaw, o.pitch];
      if (o.names) Object.keys(VN).forEach(k => { const d = it.net.sol.dims, p = VN[k]; V.tag(() => it.world([p[0] * d[0] / 2 * 1.1, p[1] * d[1] / 2 * 1.1, p[2] * d[2] + (p[2] ? 0.12 : -0.12)]), k); });
      if (o.mark) markPart(it, o.mark);
      if (o.rim) it.edges(rims(it.net));
      if (o.explore) V.onTap = h => {
        if (!h || h.it !== it) return; const net = it.net, a = h.face, m = {}; if (c.last !== a) c.n = (c.n || 0) + 1; c.last = a;
        if (o.explore === 'adj') { m[a] = BASE; relIds(net, a, 'adj').forEach(x => { m[x] = '#5fb3e6'; }); }
        else { const b = S.opposite(net, a); if (o.keep) { c.pairs = c.pairs || new Set(); c.pairs.add([a, b].sort().join()); [...c.pairs].forEach((p, i) => p.split(',').forEach(x => { m[x] = [BASE, SIDE, '#f4a6b7'][i]; })); } else m[a] = m[b] = BASE; }
        it.light(m); if (c.tick) c.tick();
      };
    } else if (o.two) { o.two.forEach((k, i) => add(k, { colors: C2, pose: Tm(i ? 1.4 : -1.4, 0, 0) })); look = [0, 16]; }
    else if (o.base2) {   // 把上面的底面拿下來比一比
      const it = c.it = add(o.base2, { colors: C2, glass: true }), h = it.net.sol.h, P2 = S.folded(it.net).U.pts.map(p => [p[0], p[1]]), f = { id: 'x', role: 'base', poly: P2 }, cap = V.add({ faces: [f], by: { x: f }, steps: 1, sol: { h: 1.7 } }, Object.assign({ colors: { all: HOT }, pose: M4() }, still));
      slider({ l: '把上面的面拿下來', min: 0, max: 1, step: 0.01, v: 0, on: v => { c.sl = v; setM(cap, Tm(0, -Math.sin(v * PI) * 2.5, (h + 0.02) * (1 - v) + 0.02 * v)); V.kick(); } }); V.fixed = { c: [0, 0.8, 0.45], r: 1.9 }; look = [20, 28];
    } else if (o.grow) {
      c.seen = new Set(); const info = liveBox();
      slider({ l: '底面有幾條邊', min: 3, max: 8, v: 3, on: n => { if (c.it) c.it.remove(); const k = o.grow + n; c.it = add(k, { colors: C2, glass: true }); c.seen.add(n); info.innerHTML = `${nm(k)}：底面 ${n} 條邊 → 頂點 ${cnt(k, 'V')} 個、面 ${cnt(k, 'F')} 個、邊 ${cnt(k, 'E')} 條`; looks(); } });
    } else if (o.wall != null) {   // 用正方體檢查板子有沒有和地面垂直
      const s = 1.3, th = 0.06, hx = 0.75, k = s / 1.7, info = liveBox(); V.noGrid = true; add('box:3.6x2.2x0.05', Object.assign({ colors: { all: '#e9dcc3' }, pose: Tm(-0.2, 0, -0.05) }, still));
      const cu = add('cube', Object.assign({ colors: { all: '#a8dba8' }, pose: M4() }, still)), wall = add(`box:${th}x2.2x1.9`, Object.assign({ colors: { all: '#c9b6f2' }, pose: M4() }, still)), gap = V.tag(() => c.gp && V.root.localToWorld(new T.Vector3(...c.gp)), '空隙', 'warn');
      const set = v => {
        const a = v * PI / 180, off = s / Math.tan(a), ok = Math.abs(v - 90) <= 1; c.v = v; if (v < 82) c.lo = 1; if (v > 98) c.hi = 1; if (ok) c.mid = 1;
        setM(wall, mats(Tm(hx, 0, 0), Ry(a - PI / 2), Tm(th / 2, 0, 0))); setM(cu, mats(Tm(hx - s / 2 - (v < 90 && !ok ? off : 0), 0, 0), M4().makeScale(k, k, k)));
        c.gp = ok ? null : v < 90 ? [hx - off * 0.55, -1.05, s * 0.18] : [hx - off * 0.45, -1.05, s * 0.86]; gap.el.style.visibility = ok ? 'hidden' : '';
        if (!o.fix) info.textContent = ok ? '剛好貼緊，沒有空隙 → 互相垂直！' : v < 90 ? '板子往內倒，下面有空隙 → 沒有垂直' : '板子往外倒，上面有空隙 → 沒有垂直'; V.kick();
      };
      if (o.fix) set(o.wall); else slider({ l: '往內倒', r: '往外倒', min: 60, max: 120, v: o.wall, on: set }); V.fixed = { c: [0, 0.8, 0], r: 1.9 }; look = [16, 14];
    } else if (o.push) {   // 把盒子推到側面旁邊
      const it = c.it = add(o.push, { colors: C2 }), ap = Math.cos(PI / it.net.sol.n), b = add('box:1.2x1x1.3', Object.assign({ colors: { all: '#a8dba8' }, pose: M4() }, still)), info = liveBox(), ko = isC(o.push);
      slider({ l: '把盒子推過去', min: 0, max: 1, step: 0.01, v: 0, on: v => { c.sl = v; setM(b, Tm(0, -ap - 0.5 - (1 - v) * 1.6, 0)); info.textContent = v < 0.98 ? '' : ko ? '下面碰到了，上面還有空隙！' : '整面都貼緊了！'; V.kick(); } }); V.fixed = { c: [0, 0.85, 0.7], r: 2.2 }; look = [84, 10];
    } else if (o.shelf) {
      const W = 3, H = 2.2, De = 0.9, t = 0.09, B = { h0: H - t, h1: H / 2, h2: 0, v0: -W / 2 + t / 2, v1: 0, v2: W / 2 - t / 2 };
      Object.keys(B).forEach(k => { const hor = k[0] === 'h', j = o.shelf.indexOf(k), it = add('box:' + (hor ? [W, De, t] : [t, De * 0.98, H - 2 * t]).join('x'), Object.assign({ colors: { all: j >= 0 ? HOT : '#e3c69b' }, pose: hor ? Tm(0, 0, B[k]) : Tm(B[k], 0, t), line: 0.01 }, still)); if (j >= 0) V.tag(() => it.world([hor ? (j ? -0.75 : 0.75) : 0, -De / 2, hor ? t / 2 : H * 0.75]), GZ[j]); }); look = [24, 18];
    } else if (o.eleven) {
      c.seen = new Set(); const box = $('#soEx'); box.innerHTML = `<div class="so-thumbs">${S.CUBE11.map((C, i) => `<button data-i="${i}" aria-label="第 ${i + 1} 種展開圖">${S.netSvg(S.cellNet(C), { w: 80, h: 70, fill: '#ffe3b8' })}</button>`).join('')}</div>`; const B = [...box.querySelectorAll('button')];
      const show = i => { if (c.it) c.it.remove(); c.it = add(S.cellNet(S.CUBE11[i], 1), { open: 1, colors: { all: '#ffd9a0' } }); c.more = v => { if (v < 0.03 && !c.seen.has(i)) { c.seen.add(i); B[i].classList.add('seen'); } }; foldBar(c.it, { fold: 1 }); B.forEach((b, j) => b.classList.toggle('on', j === i)); looks(); };
      B.forEach((b, i) => { b.onclick = () => { show(i); c.it.play(0, spd / 2); }; }); show(0); look = [20, 52];
    } else if (o.cut) {   // 自己當剪刀手
      const it = c.it = add('cube', { w: 'star', colors: { all: '#ffd9a0' } }), pr = S.parts(it.net), info = liveBox(), mk = {}; c.cuts = new Set(); info.textContent = '還沒剪';
      V.onTap = (h, p) => {
        if (c.done) return; const i = nearPart(it, 'E', p); if (i < 0) { info.textContent = '點在盒子的邊上，才剪得開喔！'; return; }
        if (c.cuts.has(i)) { c.cuts.delete(i); it.g.remove(mk[i]); } else { c.cuts.add(i); mk[i] = mark(it, 'E', pr.E[i].map(v => pr.V[v])); }
        const r = cutState(it.net, pr, c.cuts); info.textContent = r.lost ? '啊！有一面會掉下來。再點一次紅色的邊，把它黏回去。' : r.tree ? '可以攤平了！' : `剪了 ${c.cuts.size} 條，還攤不平，再剪！`; V.kick();
        if (r.tree) { c.done = 1; setTimeout(() => { if (ctx !== c || !V) return; it.remove(); c.it = add(S.makeNet(S.make('cube'), r.par, 'D'), { colors: { all: '#ffd9a0' } }); foldBar(c.it, { fold: 1 }); c.it.play(1, 5); c.cutOk = 1; if (c.tick) c.tick(); }, 700); }
      };
    } else if (o.trio) {
      add('cyl', { colors: C2, pose: Tm(-2.1, 0, 0) }); add('cone', { colors: C2, pose: M4() }); V.put(ball(0.85, '#ffa94d')).position.set(2.1, 0, 0.85); V.fixed = { c: [0, 0.85, 0], r: 3 }; look = [0, 12];
    } else if (o.ball) cutBall(o.ball, c, T), look = [22, 24];
    else if (o.rays) {
      const R = 1.2, g = V.put(new T.Group()), basic = q => new T.MeshBasicMaterial({ color: q }), dot = (r, q, p) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), basic(q)); m.position.set(...p); g.add(m); }; V.noGrid = true; g.position.z = R;
      const m = new T.Mesh(new T.SphereGeometry(R, 48, 32), new T.MeshLambertMaterial({ color: '#7fc4e8', transparent: true, opacity: 0.35, depthWrite: false })); m.renderOrder = 3; g.add(m); dot(0.08, '#1864ab', [0, 0, 0]);
      [[0, 90], [20, 10], [110, 25], [200, -20], [290, 35], [330, -50], [80, -45]].forEach(([a, b]) => { a *= PI / 180; b *= PI / 180; const e = [R * Math.cos(a) * Math.cos(b), R * Math.sin(a) * Math.cos(b), R * Math.sin(b)]; g.add(new T.Mesh(S.tube([[[0, 0, 0], e]], 0.022), basic('#2b8a3e'))); dot(0.05, '#e03131', e); });
      [0, 1].forEach(k => { const f = j => { const t = 2 * PI * j / 48, x = R * Math.cos(t), y = R * Math.sin(t); return k ? [x, 0, y] : [x, y, 0]; }; g.add(new T.Mesh(S.tube(Array.from({ length: 48 }, (_, j) => [f(j), f(j + 1)]), 0.008), basic('#4d7f99'))); }); V.fixed = { c: [0, 1.2, 0], r: 1.45 };
    } else if (o.tube) {
      const n = o.tube, r = 0.5, h = n; c.it = add('cyl', { dim: { r: r * 1.02, h }, glass: true, colors: { all: '#cfe6f7' }, line: 0.018 }); const B = Array.from({ length: n }, (_, i) => { const b = V.put(ball(r * 0.985, '#c5e84d')); b.position.set(0, 0, r + i); return b; });
      if (!o.full) { const info = liveBox(); slider({ l: '放幾顆球', min: 0, max: n, v: 0, on: v => { c.sl = v; B.forEach((b, i) => { b.visible = i < v; }); info.textContent = `放了 ${v} 顆${v === n ? '，剛剛好裝滿！' : ''}`; V.kick(); } }); }
      V.tag(() => new T.Vector3(r + 0.4, h / 2, 0), '高'); V.tag(() => new T.Vector3(0, h + 0.35, 0), '底面的直徑'); V.fixed = { c: [0, h / 2, 0], r: h * 0.62 }; look = [24, 16];
    } else if (o.row) {
      const [n, m] = o.row, r = 0.5; c.it = add(`box:${n}x${m}x1`, { glass: true, colors: { all: '#cfe6f7' }, line: 0.02 }); for (let i = 0; i < n; i++) V.put(ball(r * 0.985, '#ffd43b')).position.set(i + 0.5 - n / 2, m / 2 - 0.5, r);
      const w = p => () => c.it && c.it.world(p); V.tag(w([0, -m / 2 - 0.3, 0]), m > 1 ? `這一邊剛好 ${n} 顆` : '長'); if (m === 1) { V.tag(w([n / 2 + 0.35, 0, 0]), '寬'); V.tag(w([-n / 2 - 0.3, -m / 2, 0.5]), '高'); } look = [24, 36];
    }
    V.look(look[0], look[1], 1, true); V.kick(); looks(); return c;
  }
  // 圓周和側面上會貼著圓周的邊
  const rims = net => { const E = []; net.faces.forEach(f => f.poly.forEach((_, i) => { if (f.role === 'base' || (f.smooth && (i === 0 || (f.poly.length === 4 && i === 2)))) E.push([f.id, i, '#e03131']); })); return E; };
  function markPart(it, m) {
    const p = S.parts(it.net), score = v => v[0] - v[1] + (v[2] > 0.5 ? 9 : 0); let at;
    if (m.f) { it.light(Object.fromEntries(curve(it.net, m.f).map(i => [i, HOT]))); at = () => it.faceAt(m.f); }
    else if (m.v != null) { const q = m.v === 'top' ? p.V.reduce((a, b) => (b[2] > a[2] ? b : a)) : p.V.reduce((a, b) => (score(b) > score(a) ? b : a)); mark(it, 'V', q); at = () => it.world([q[0], q[1], q[2] + 0.22]); }
    else { const E = p.E.map(([a, b]) => [p.V[a], p.V[b]]).filter(([a, b]) => Math.abs(a[2] - b[2]) > 0.5).reduce((a, b) => (score(b[0]) + score(b[1]) > score(a[0]) + score(a[1]) ? b : a)); mark(it, 'E', E); at = () => it.world(E[0].map((v, i) => (v + E[1][i]) / 2)); }
    V.tag(at, '？', 'q');
  }
  // 切球：換位置、打開、斜斜切
  function cutBall(q, c, T) {
    const R = 1.2, g = V.put(new T.Group()), mini = document.createElement('div'); let at = q.at || 0, gap = q.g || 0, tl = 0; V.noGrid = true; c.cuts = new Set(); mini.className = 'so-mini'; $('#soView').appendChild(mini);
    const basic = col => new T.MeshBasicMaterial({ color: col, side: T.DoubleSide });
    const draw = () => {
      while (g.children.length) { const m = g.children[0]; g.remove(m); m.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
      const h = at * R, a = Math.acos(at), r = Math.sqrt(R * R - h * h), d = gap * R * 0.75, rim = Array.from({ length: 56 }, (_, j) => [j, j + 1].map(i => [r * Math.cos(2 * PI * i / 56), r * Math.sin(2 * PI * i / 56), h]));
      [[0, a, d], [a, PI - a, -d]].forEach(([s, l, z], i) => {
        const k = new T.Group(); k.position.z = z; const m = new T.Mesh(new T.SphereGeometry(R, 56, 28, 0, 2 * PI, s, l), new T.MeshLambertMaterial({ color: '#7fc4e8', side: T.DoubleSide })); m.rotation.x = PI / 2; k.add(m);
        const f = new T.Mesh(new T.CircleGeometry(r, 56), basic('#fff3bf')); f.position.z = h; k.add(f); k.add(new T.Mesh(S.tube(rim, 0.014), basic('#22303c')));
        if (i && q.lines) { const z2 = h + 0.02, ln = (A, B, col) => k.add(new T.Mesh(S.tube([[A, B]], 0.028), basic(col))); ln([-r, 0, z2], [r, 0, z2], '#e03131'); ln([0, 0, z2 + 0.02], [r * 0.5, -r * 0.866, z2 + 0.02], '#2b8a3e'); const p = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), basic('#1864ab')); p.position.z = z2; k.add(p); }
        g.add(k);
      });
      g.rotation.y = tl * PI / 180; g.position.z = R; mini.innerHTML = `切面<svg width="86" height="86" viewBox="-45 -45 90 90" style="display:block" aria-hidden="true"><circle r="42" fill="none" stroke="#adb5bd" stroke-dasharray="3 3"/><circle r="${(42 * r / R).toFixed(1)}" fill="#fff3bf" stroke="#22303c" stroke-width="2"/></svg>${q.lines ? '通過球心' : `直徑約 ${(r / R * 20).toFixed(1)} 公分`}`; V.kick();
    };
    draw();
    if (!q.lock) slider({ l: '切的位置：下面', r: '上面', min: -0.9, max: 0.9, step: 0.01, v: at, on: v => { at = c.v = Math.abs(v) < 0.045 ? 0 : v; c.cuts.add(Math.round(at * 5)); draw(); } });
    if (q.gap) slider({ l: '把切開的球打開', min: 0, max: 1, step: 0.01, v: gap, on: v => { gap = v; if (v > 0.6) c.opened = 1; draw(); } });
    if (q.tilt) slider({ l: '刀子斜斜的', min: 0, max: 60, v: 0, on: v => { tl = c.tl = v; draw(); } });
    if (q.lines) [['球心', 0, 0.2], ['直徑', -0.7, 0.14], ['半徑', 0.5, -0.5]].forEach(([t, x, y]) => V.tag(() => { if (gap < 0.35) return null; g.updateMatrixWorld(true); return g.localToWorld(new T.Vector3(x * R, y * R, -gap * R * 0.75 + 0.05)); }, t));
    V.fixed = { c: [0, 1.2, 0], r: q.gap || q.g ? 2.1 : 1.6 };
  }

  // ══════════════════════ 一課（或一關）的流程 ══════════════════════
  function start(list, meta) { endView(); run = Object.assign({ list, i: 0, res: list.map(() => null), wrong: 0 }, meta); view = 'run'; render(); }
  const runHtml = () => `<div class="card-box so-root"><div class="so-top so-play"><button class="btn btn-soft" id="soBack">← ${run.chal ? '回闖關' : '回單元'}</button><h3>${run.icon} ${run.name}</h3></div><div class="so-split" id="soSplit"><div id="soL">${viewHtml()}</div><div class="so-step" id="soStep"></div></div></div>`;
  const FLAT = ['sort', 'match', 'table', 'spot'];
  // 這一步要不要顯示 3D：自己有場景，或沿用上一步的
  function needs3d() { const s = run.list[run.i]; if (s.sc || s.k === 'fold') return true; if (s.pic || s.noV || FLAT.includes(s.k)) return false; return !!V; }
  async function showStep() {
    const my = ++seq, s = run.list[run.i]; run.wrong = 0; run.lock = run.gave = false; const k = needs3d(); if (!$('#soL')) return;
    $('#soL').hidden = !k; $('#soSplit').classList.toggle('one', !k); if (!k) endView(); sideHtml(s);
    if (k) { if (!(await openView(my)) || my !== seq) return; if (s.k === 'fold') stage({ net: s.net || S.cellNet(s.cells, 1), open: 1, fold: 1, lock: 1, top: 1, colors: { all: s.box ? '#cfe6f7' : '#ffe3b8' } }); else if (s.sc) stage(s.sc); else if (ctx) { ctx.tick = null; V.onTap = null; } }
    wire(s);
  }
  const dots = () => `<div class="so-n" aria-label="第 ${run.i + 1} 步，共 ${run.list.length} 步">${run.list.map((_, i) => `<span class="${i === run.i ? 'cur ' : ''}${run.res[i] === 1 ? 'ok' : run.res[i] === 0 ? 'help' : ''}"></span>`).join('')}</div>`;
  const okBtn = t => `<div class="so-row"><button class="btn btn-orange" id="soOk">✔ ${t || '確定'}</button></div>`;
  function sideHtml(s) {
    let b = '';
    if (s.k === 'pick' || s.k === 'fold') { const O = s.k === 'fold' ? ['可以', '不可以'] : s.opts, I = O.map((_, i) => i), w = s.wide || s.keep || s.k === 'fold'; b = `<div class="so-opts${w ? ' wide' : ''}">${(s.keep || s.k === 'fold' ? I : shuf(I)).map(i => `<button class="so-opt" data-o="${i}">${O[i]}</button>`).join('')}</div>`; }
    else if (s.k === 'num') b = s.f.map((f, i) => `<label class="so-f">${f.l} <input class="so-in" data-f="${i}" inputmode="decimal" autocomplete="off"> ${f.u}</label>`).join('') + okBtn();
    else if (s.k === 'table') b = `<div class="so-tabw"><table class="so-tab"><tr><th></th>${s.head.map(h => `<th>${h.h}<br>${h.t}</th>`).join('')}</tr>${s.rows.map((r, i) => `<tr><th>${r.t}</th>${r.a.map((_, j) => `<td><input class="so-in" data-r="${i}" data-c="${j}" inputmode="numeric" autocomplete="off" aria-label="${s.head[j].t}的${r.t}">${r.sh ? '<br><small>邊形</small>' : ''}</td>`).join('')}</tr>`).join('')}</table></div>${okBtn('對答案')}`;
    else if (s.k === 'do') b = s.todo ? `<div class="so-todo" id="soTodo">👉 ${s.todo}</div>` : '';
    else if (s.k === 'tap') b = `<div class="so-todo">👉 點圖上的面來選，再點一次就取消。已選 <b id="soSel">0</b> 個面</div>${okBtn()}`;
    else if (s.k === 'count') b = `<div class="so-todo">已經數到 <span class="so-cnt" id="soCnt">0</span> ${s.part === 'E' ? '條' : '個'}</div>`;
    else if (s.k === 'slide') b = okBtn('就是這裡');
    else if (s.k === 'cut') b = '<div class="so-todo">👉 點盒子的邊來剪</div>';
    else b = '<div id="soPlay"></div>';
    $('#soStep').innerHTML = `${dots()}${s.pic ? `<div class="so-pic">${s.pic}</div>` : ''}<div class="so-q">${s.q} <button class="so-b" id="soSay" aria-label="唸給我聽" style="min-height:34px;padding:0 8px">🔊</button></div>${b}<div class="so-msg" id="soMsg" role="status"></div><div class="so-hint" id="soHint" hidden></div><div class="so-row" id="soNav">${s.hint ? '<button class="btn btn-soft" id="soTip">💡 提示</button>' : ''}</div>`;
    const tip = $('#soTip'); if (tip) tip.onclick = () => showHint(s); $('#soSay').onclick = () => speak(s.q);
  }
  function speak(h) { try { if (!('speechSynthesis' in window) || window.PUPPY_SOUND_OFF) return; const d = document.createElement('div'); d.innerHTML = h.replace(/<br>/g, '。'); const sy = window.speechSynthesis, u = new window.SpeechSynthesisUtterance(d.textContent); sy.cancel(); u.lang = 'zh-TW'; u.rate = 0.9; const v = sy.getVoices().find(x => /^zh[-_](TW|Hant)/i.test(x.lang)); if (v) u.voice = v; sy.speak(u); } catch (e) { /* 忽略 */ } }
  const hush = () => { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } };
  const showHint = s => { const h = $('#soHint'); if (h && s.hint) { h.hidden = false; h.innerHTML = '💡 ' + s.hint; } };
  const say = (t, ok) => { const m = $('#soMsg'); if (m) { m.innerHTML = t; m.className = 'so-msg ' + (ok ? 'ok' : 'bad'); } };
  const fx = k => { try { if (window.PuppyFx) window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };
  // 答對（或看完）：這一步結束
  function win(s, msg) {
    if (run.lock) return; run.lock = true; const did = s.k === 'do'; run.res[run.i] = did || !(run.wrong || run.gave) ? 1 : 0; fx(run.gave ? 'tap' : 'ok');
    say(`${run.gave ? '' : did ? '做到了！' : pick(['答對了！', '太棒了！', '好厲害！', '沒錯！'])}${msg ? ' ' + msg : ''}${s.after ? `<br><span>${s.after}</span>` : ''}`, !run.gave || !run.chal);
    const st = $('.so-n'); if (st) st.outerHTML = dots(); if (ctx && ctx.lock) ctx.lock(false);
    $('#soNav').innerHTML = `<button class="btn btn-orange" id="soNext">${run.i + 1 < run.list.length ? '下一步 ➜' : '完成'}</button>`; $('#soNext').onclick = next;
  }
  // v3.158.0：只看文字就能算的填數字題，做錯的那一格放進數學教室的錯題複習本
  function toReview(s) {
    if (s.k !== 'num' || !s.noV || s.sc || !window.PuppyMath || !window.PuppyMath.addWrong) return;
    const el = $$('[data-f]').find(i => String(i.value).trim() !== String(s.f[+i.dataset.f].a)), f = el && s.f[+el.dataset.f]; if (!f) return;
    const q = s.q.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/[：]$/, '').replace(/^再一題：/, ''), u = f.u || '';
    window.PuppyMath.addWrong({ cid: 'solid', q: s.f.length < 2 ? q : /有$/.test(q) ? `${q}幾${u}${f.l}？` : `${q}${/[。？]$/.test(q) ? '' : '，'}${f.l}${/是$/.test(f.l) ? '' : '是'}多少${u.replace(/（.*/, '')}？`, a: f.a, hint: String(s.hint || '').replace(/<br>/g, '；').replace(/<[^>]+>/g, ''), hs: ['想一想這個形體的樣子，可以拿紙畫畫看', String(s.hint || '').replace(/<br>/g, '；').replace(/<[^>]+>/g, '') || '慢慢數一次', String(s.hint || '').replace(/<br>/g, '；').replace(/<[^>]+>/g, '') || '慢慢數一次'] });
  }
  function lose(s, msg) {
    run.wrong++; fx('no'); if (run.wrong === 1) toReview(s); if (run.chal) { run.gave = true; showHint(s); reveal(s, '答錯了，沒關係。'); return; }
    say(msg || '還不對，再想一想！', false); showHint(s);
    if (run.wrong >= 3 && !$('#soGive')) { const b = document.createElement('button'); b.className = 'btn btn-soft'; b.id = 'soGive'; b.textContent = '看答案'; b.onclick = () => { run.gave = true; reveal(s); }; $('#soNav').appendChild(b); }
  }
  const ansOf = (s, i) => (s.k === 'num' ? s.f[+i.dataset.f].a : s.rows[+i.dataset.r].a[+i.dataset.c]);
  function reveal(s, pre) {
    let t = '';
    if (s.k === 'pick') { $$('.so-opt').forEach(b => { b.classList.toggle('yes', s.a.includes(+b.dataset.o)); b.disabled = true; }); t = '綠色的才是正確答案。'; }
    else if (s.k === 'num' || s.k === 'table') { $$('#soStep .so-in').forEach(i => { i.value = ansOf(s, i); i.className = 'so-in ok'; i.disabled = true; }); t = '正確答案填在上面了，對照提示看看怎麼算的。'; }
    else if (s.k === 'tap') { const m = {}; wantOf(s).forEach(id => { m[id] = '#69db7c'; }); ctx.it.light(m); V.onTap = null; t = '綠色的就是答案。轉轉看！'; }
    else if (s.k === 'spot') { $$('.so-spot rect').forEach((r, i) => { if (s.ok[i]) r.setAttribute('fill', '#8ce99a'); }); t = '綠色的格子才能摺成盒子。'; }
    win(s, (pre || '') + t);
  }
  const wantOf = s => (s.want === 'base' ? ctx.it.net.faces.filter(f => f.role === 'base').map(f => f.id) : s.want);
  const numOf = v => { v = String(v).replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).trim(); return v === '' ? NaN : Number(v); };
  const WIRE = {
    pick(s) { $$('.so-opt').forEach(b => { b.onclick = () => { if (run.lock) return; if (s.a.includes(+b.dataset.o)) { b.classList.add('yes'); win(s); return; } b.classList.add('no'); b.disabled = true; if (!run.chal && $$('.so-opt:not(:disabled)').length <= 1) { run.wrong++; run.gave = true; fx('no'); showHint(s); reveal(s); } else lose(s); }; }); },
    fold(s) { $$('.so-opt').forEach(b => { b.onclick = () => {
      if (run.lock || !ctx || !ctx.it) return; const right = (+b.dataset.o === 0) === !!s.a, it = ctx.it, c = ctx, ov = S.overlaps(it.net); b.classList.add(right ? 'yes' : 'no'); $$('.so-opt').forEach(x => { x.disabled = true; }); if (!right) { run.wrong = 1; run.gave = true; fx('no'); }
      win(s, `${right ? '' : '答錯了，沒關係！'}這張圖${s.a ? '<b>可以</b>摺成盒子，看！' : '<b>不能</b>摺成盒子：' + (ov.length ? '紅色的面會疊在一起，另外一邊就缺一面。' : '邊的長短接不起來，會有洞。')}`);
      V.look(24, 38); it.play(0, 3.5); if (it.anim) it.anim.end = () => { if (ctx === c && !s.a) { const m = {}; ov.forEach(p => p.forEach(x => { m[x] = '#ff4d4d'; })); it.light(m); it.setGlass(true); looks(); } };
    }; }); },
    num(s) {
      const I = $$('#soStep .so-in'), ok = $('#soOk'); I.forEach((i, j) => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (j + 1 < I.length) I[j + 1].focus(); else ok.click(); } }));
      ok.onclick = () => { if (run.lock) return; if (I.some(i => isNaN(numOf(i.value)))) { say('還有空格沒有填數字喔！', false); return; } let bad = 0; I.forEach(i => { const y = Math.abs(numOf(i.value) - ansOf(s, i)) < 1e-6; i.className = 'so-in ' + (y ? 'ok' : 'bad'); if (!y) bad++; }); if (bad) lose(s, `有 ${bad} 格不對（紅色的），再想想看！`); else win(s); };
    },
    do(s) {
      if (!s.need) { $('#soNav').innerHTML = '<button class="btn btn-orange" id="soNext">說好了 ➜</button>'; $('#soNext').onclick = () => win(s); return; }
      const my = seq, chk = () => { if (my !== seq || !run || run.lock || !V || !s.need(V, ctx || {})) return; const t = $('#soTodo'); if (t) { t.className = 'so-todo ok'; t.textContent = '✔ ' + s.todo; } win(s); }; if (ctx) ctx.tick = chk;
      const t = setInterval(() => { if (my !== seq || !run || run.lock) clearInterval(t); else chk(); }, 300);
    },
    tap(s) {
      const it = ctx.it, net = it.net, sel = new Set(), base = (s.sc && s.sc.colors) || {}; V.onTap = h => { if (run.lock || !h || h.it !== it || base[h.face]) return; const G = curve(net, h.face), on = sel.has(G[0]); G.forEach(i => (on ? sel.delete(i) : sel.add(i))); const m = {}; sel.forEach(i => { m[i] = '#ff922b'; }); it.light(m); $('#soSel').textContent = new Set([...sel].map(i => (net.by[i].smooth ? 's' : i))).size; };
      $('#soOk').onclick = () => { if (run.lock) return; if (!sel.size) { say('先點圖上的面，選好再按確定。', false); return; } const W = wantOf(s), bad = [...sel].some(i => !W.includes(i)); if (!bad && W.length === sel.size) win(s, s.sc && s.sc.fold ? '可以摺起來看看！' : ''); else lose(s, bad ? '有選到不對的面，再看看！' : `選的都對，可是還少 ${W.length - sel.size} 個！`); };
    },
    count(s) {
      const it = ctx.it, pr = S.parts(it.net), all = s.part === 'V' ? pr.V.length : s.part === 'E' ? pr.E.length : it.net.faces.length, got = new Set(), hl = {};
      V.onTap = (h, p) => { if (run.lock) return; let i; if (s.part === 'F') { if (!h) return; i = h.face; } else { i = nearPart(it, s.part, p); if (i < 0) { say(`點在${s.part === 'V' ? '尖尖的角' : '線'}上面喔！`, false); return; } } if (got.has(i)) { say('這個數過了，找還沒變紅的！', false); return; } got.add(i); fx('tap'); if (s.part === 'F') { hl[i] = '#ff922b'; it.light(hl); } else mark(it, s.part, s.part === 'V' ? pr.V[i] : pr.E[i].map(v => pr.V[v])); $('#soCnt').textContent = got.size; say(''); if (got.size === all) win(s, `一共 ${all} ${s.part === 'E' ? '條' : '個'}。`); };
    },
    slide(s) { $('#soOk').onclick = () => { if (run.lock) return; if (s.ok(ctx.v)) win(s); else lose(s); }; },
    cut(s) { ctx.tick = () => { if (ctx.cutOk && !run.lock) win(s, '你剪了 7 條邊，做出一張展開圖！可以摺回去看看。'); }; },
    sort(s) {
      let i = 0; const put = s.bins.map(() => []), el = $('#soPlay');
      const draw = () => { const x = s.items[i]; el.innerHTML = `${x ? `<div class="so-item">${x.h}${x.t ? `<div>${x.t}</div>` : ''}<small>還有 ${s.items.length - i} 個</small></div>` : ''}<div class="so-bins">${s.bins.map((b, j) => `<button class="so-bin" data-j="${j}">${b}<div>${put[j].map(y => y.h).join('')}</div></button>`).join('')}</div>`; el.querySelectorAll('.so-bin').forEach(b => { b.onclick = () => { if (run.lock || !x) return; const j = +b.dataset.j; if (x.a !== j) { run.wrong++; fx('no'); say('不是這一堆喔，再看一次！', false); showHint(s); return; } put[j].push(x); i++; fx('tap'); say(i < s.items.length ? '對！下一個。' : '', true); draw(); if (i >= s.items.length) win(s, '全部分好了！'); }; }); }; draw();
    },
    match(s) {
      const el = $('#soPlay'), R = shuf(s.R.map((h, i) => ({ h, i }))); let a = null, n = 0; el.innerHTML = `<div class="so-match">${s.L.map((h, k) => `<button class="so-m" data-s="L" data-i="${k}">${h}</button><button class="so-m" data-s="R" data-i="${R[k].i}">${R[k].h}</button>`).join('')}</div>`; const B = [...el.querySelectorAll('.so-m')], clr = () => B.forEach(b => b.classList.remove('sel', 'bad'));
      B.forEach(b => { b.onclick = () => { if (run.lock || b.classList.contains('ok')) return; if (!a || a.dataset.s === b.dataset.s) { clr(); a = b; b.classList.add('sel'); return; } const x = a; a = null; clr(); if (x.dataset.i === b.dataset.i) { x.classList.add('ok'); b.classList.add('ok'); fx('tap'); if (++n === s.L.length) win(s, '全部連對了！'); } else { x.classList.add('bad'); b.classList.add('bad'); run.wrong++; fx('no'); say('這兩個不是一對，再看看！', false); showHint(s); } }; });
    },
    spot(s) {
      const A = s.five.concat(s.spots), xs = A.map(p => p[0]), ys = A.map(p => p[1]), x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0 + 1, h = y1 - Math.min(...ys) + 1, u = 56, R = (p, f, d) => `<rect x="${(p[0] - x0) * u + 4}" y="${(y1 - p[1]) * u + 4}" width="${u}" height="${u}" fill="${f}" stroke="${d ? '#e8590c' : '#22303c'}" stroke-width="2.5"${d ? ' stroke-dasharray="6 5"' : ''}/>`;
      $('#soPlay').innerHTML = `<svg class="so-svg" style="width:${w * u + 8}px" viewBox="0 0 ${w * u + 8} ${h * u + 8}">${s.spots.map((p, i) => `<g class="so-spot" data-i="${i}" tabindex="0" role="button" aria-label="接在第 ${i + 1} 個位置">${R(p, '#fff', 1)}<text x="${(p[0] - x0 + 0.5) * u + 4}" y="${(y1 - p[1] + 0.5) * u + 4}" class="so-st">＋</text></g>`).join('')}${s.five.map(p => R(p, '#ffe3b8')).join('')}</svg>`;
      $$('.so-spot').forEach(g => { const go = () => { if (run.lock) return; const i = +g.dataset.i, y = s.ok[i]; if (y) { g.querySelector('rect').setAttribute('fill', '#8ce99a'); win(s, '摺起來看看！'); } else { g.querySelector('rect').setAttribute('fill', '#ffa8a8'); lose(s, '接在這裡會重疊，摺不成盒子。'); } if (run.lock) demoSpot(s); }; g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    }
  };
  WIRE.table = WIRE.num;
  const wire = s => WIRE[s.k](s);
  // 補一面：答完把正確的摺給他看
  async function demoSpot(s) { const my = seq; $('#soL').hidden = false; $('#soSplit').classList.remove('one'); if (!(await openView(my)) || my !== seq) return; const net = S.cellNet(s.five.concat([s.spots[s.ok.indexOf(true)]]), 1); stage({ net, open: 1, fold: 1, colors: { all: '#ffe3b8', f5: '#8ce99a' }, yaw: 20, pitch: 46 }); ctx.it.play(0, 4); }
  function next() {
    hush(); if (run.i + 1 < run.list.length) { run.i++; showStep(); const t = $('.so-top'); if (t && window.matchMedia('(max-width:820px)').matches) t.scrollIntoView({ block: 'start' }); return; }
    const q = run.list.map((s, i) => [s, run.res[i]]).filter(([s]) => s.k !== 'do'), ok = q.filter(x => x[1] === 1).length; run.score = [ok, q.length];
    run.note = run.chal ? rewardChal(run.chal, ok) : rewardLesson(run.les, ok, q.length); seq++; view = 'done'; render();
  }
  function doneHtml() {
    const [ok, n] = run.score, nx = run.les && LES[LES.indexOf(run.les) + 1];
    return `<div class="card-box so-root">${top(`${run.icon} ${run.name}`, run.chal ? '回闖關' : '回單元')}<div class="so-done"><b class="big">${run.chal ? ok >= PASS ? '🏆 過關！' : '差一點點！' : '🎉 這一課完成了！'}</b>一次就答對：<b>${ok}／${n}</b> 題<br>${run.note}<div class="so-row" style="justify-content:center"><button class="btn btn-purple" id="soAgain">再來一次（換新題目）</button>${nx ? `<button class="btn btn-orange" id="soNx">下一課：${nx.name} ➜</button>` : ''}</div></div></div>`;
  }

  // ══════════════════════ 🔬 展開圖實驗室（自由玩） ══════════════════════
  const LABK = ['cube', 'box:2.4x1.5x1', 'prism3', 'prism4', 'prism5', 'prism6', 'prism8', 'pyr3', 'pyr4', 'pyr5', 'pyr6', 'pyr8', 'cyl', 'cone'], LABM = [['opp', '它的對面'], ['adj', '相鄰的面'], ['perp', '垂直的面'], ['glue', '會黏在一起的邊']];
  const labHtml = () => `<div class="card-box so-root"><div class="so-top so-play"><button class="btn btn-soft" id="soBack">← 回單元</button><h3>🔬 展開圖實驗室</h3></div><div class="so-split"><div id="soL">${viewHtml()}</div><div class="so-step"><div class="so-q">1. 選一個形體</div><div class="so-bar" style="margin:0 0 12px">${LABK.map(k => `<button class="so-b${lb.k === k ? ' on' : ''}" data-k="${k}">${nm(k)}</button>`).join('')}</div><div class="so-q">2. 點任何一個面，看看：</div><div class="so-bar" style="margin:0 0 12px">${LABM.map(([k, t]) => `<button class="so-b${lb.m === k ? ' on' : ''}" data-m="${k}">${t}</button>`).join('')}<button class="so-b${lb.abc ? ' on' : ''}" id="lbAbc">寫上名字</button></div><div class="so-msg ok" id="lbMsg" role="status"></div></div></div></div>`;
  async function labGo() {
    const my = ++seq; if (!(await openView(my)) || my !== seq || view !== 'lab') return;
    const bx = lb.k === 'cube' || lb.k[0] === 'b', c = stage(sc(lb.k, { fold: 1, colors: bx ? { all: '#ffd9a0' } : C2, ways: !bx && !isR(lb.k), reshuf: lb.k === 'cube' ? [1.7, 1.7, 1.7] : bx ? [2.4, 1.5, 1] : null })), msg = t => { $('#lbMsg').innerHTML = t; }; let names = {};
    const PALE = '甲乙丙丁戊己庚辛壬癸';
    const glueShow = () => { const net = c.it.net, cur = net.faces.some(f => f.smooth), P2 = ['#e03131', '#1971c2', '#2b8a3e', '#f08c00', '#9c36b5', '#0c8599', '#e64980', '#5c940d', '#495057', '#862e9c', '#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#5f3dc4'], E = []; S.glue(net).forEach(([a, b], i) => { if (cur && !(net.by[a.f].smooth && net.by[b.f].smooth)) return; const col = cur ? '#1971c2' : P2[i % P2.length]; E.push([a.f, a.i, col], [b.f, b.i, col]); }); c.it.edges(cur ? E.concat(rims(net)) : E); msg(cur ? '一樣顏色的邊，摺起來會黏在一起。紅色的圓周和側面紅色的邊一樣長！' : '一樣顏色的兩條邊，摺起來會黏在一起，所以一定一樣長。'); };
    const reset = c.reset = () => { names = {}; c.it.net.faces.filter(x => !x.smooth || x.id === 's0').forEach((x, i) => { names[x.id] = x.smooth ? '側' : PALE[i]; }); c.it.label(lb.abc ? names : {}); c.it.light({}); c.it.edges([]); if (lb.m === 'glue') glueShow(); else msg('點一個面試試看！'); }; reset();
    V.onTap = h => {
      if (!h || h.it !== c.it || lb.m === 'glue') return; const net = c.it.net, a = h.face, cu = !!net.by[a].smooth, m = {}; curve(net, a).forEach(x => { m[x] = '#ff922b'; });
      const B = lb.m === 'opp' ? [cu ? null : S.opposite(net, a)].filter(Boolean) : cu ? net.faces.filter(f => f.role === 'base' && (lb.m === 'adj' || S.rel(net, 's0', f.id).perp)).map(f => f.id) : relIds(net, a, lb.m); B.forEach(x => { m[x] = '#4dabf7'; }); c.it.light(m);
      const k = new Set(B.map(x => (net.by[x].smooth ? 's' : x))).size, who = cu ? '你點的是側面，它是曲面。' : bx ? '' : `你點的是${net.by[a].role === 'base' ? '底面' : '側面'}。`;
      msg(who + (lb.m === 'opp' ? k ? '藍色的是它的<b>對面</b>，兩個面互相平行。' : '它<b>沒有</b>互相平行的對面。' : lb.m === 'adj' ? `和它共用一條邊（相鄰）的有 <b>${k}</b> 個，就是藍色的面。` : k ? `和它互相垂直的有 <b>${k}</b> 個，就是藍色的面。` : '<b>沒有</b>和它互相垂直的面。'));
    };
    const pickOn = (q, b) => $$(q).forEach(x => x.classList.toggle('on', x === b));
    $$('[data-m]').forEach(b => { b.onclick = () => { lb.m = b.dataset.m; pickOn('[data-m]', b); reset(); }; }); $$('[data-k]').forEach(b => { b.onclick = () => { lb.k = b.dataset.k; pickOn('[data-k]', b); labGo(); }; });
    $('#lbAbc').onclick = e => { lb.abc = !lb.abc; e.target.classList.toggle('on', lb.abc); c.it.label(lb.abc ? names : {}); };
  }

  // ══════════════════════ 換頁 ══════════════════════
  const startLesson = id => { const l = LBY[id]; lastG = l.sec; start(l.steps(), { les: l, name: l.name, icon: l.icon }); };
  const startChal = id => { const c = CH.find(x => x[0] === id); start(Array.from({ length: QN }, () => GQ[id]()), { chal: c, name: c[2], icon: c[1] }); };
  function render() {
    if (!pane) return; endView(); pane.innerHTML = view === 'home' ? homeHtml() : view === 'chal' ? chalHtml() : view === 'lab' ? labHtml() : view === 'done' ? doneHtml() : runHtml();
    $('#soBack').onclick = async () => {
      if (view === 'home') { const b = onBack; close(); if (b) b(); return; }
      if (view === 'run' && run.res.some(x => x != null) && window.PuppyAsk && !(await window.PuppyAsk('要離開嗎？這一次做到一半的不會記錄。'))) return;
      hush(); seq++; const to = (view === 'run' || view === 'done') && run.chal ? 'chal' : 'home'; run = null; view = to; render();
    };
    $$('[data-go]').forEach(b => { b.onclick = () => { view = b.dataset.go; render(); }; }); $$('[data-l]').forEach(b => { b.onclick = () => startLesson(b.dataset.l); }); $$('.so-card[data-c]').forEach(b => { b.onclick = () => startChal(b.dataset.c); });
    $$('.so-sec').forEach(d => d.addEventListener('toggle', () => { if (d.open) lastG = d.dataset.s; }));
    const ag = $('#soAgain'), nx = $('#soNx'); if (ag) ag.onclick = () => (run.chal ? startChal(run.chal[0]) : startLesson(run.les.id)); if (nx) nx.onclick = () => startLesson(LES[LES.indexOf(run.les) + 1].id);
    if (view === 'run') showStep(); if (view === 'lab') labGo();
    try { if (api.focus) api.focus(); } catch (e) { /* 忽略 */ }   // 作答時狗狗到角落，不擋按鍵
  }
  function close() { hush(); seq++; endView(); run = null; pane = null; }

  window.PuppySolid = {
    mount(h) { api = h; }, open(el, back) { pane = el; onBack = back; css(); view = 'home'; run = null; render(); }, isOpen: () => !!pane && !!pane.querySelector('.so-root'), isPlaying: () => (view === 'run' || view === 'lab') && !!pane && !!pane.querySelector('.so-root'), hide() { hush(); if (V) V.spin = false; },
    LES, CH, _t: { checkAll: D.checkAll, data, today, rewardLesson, rewardChal, startLesson, startChal, start, run: () => run, V: () => V, ctx: () => ctx, next, setView: v => { seq++; view = v; render(); }, cutState, close, nearPart, wantOf }
  };
})();
