// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 💻 電腦教室分頁（v3.80.0）
// 分頁首頁 → 🎨 小畫家魔法學院（10 章地圖）→ 闖關（汪汪一步一步帶，做到就自動打勾）
//          → 🖼️ 自由畫布（不用闖關，可以下載成圖片）
// 獎勵：每一關第一次完成 +4 經驗值 +1⭐（綜合挑戰 +8 經驗值 +2⭐）；有跳過步驟的那一次沒有星星；之後每天第一次 +2 經驗值。
// 紀錄：state.paintc = { days: { 日期: { 關卡: 次數 } }, done: { 關卡: 次數 }, star: { 關卡: 1 } }
(function () {
  'use strict';
  const P = window.PuppyPaint; if (!P) return;
  const U = P.util, esc = U.esc;
  const PRAISE = ['做得好！', '太棒了！', '完全正確！', '好厲害！', '你是小畫家！', '漂亮！', '一次就成功！', '汪汪給你拍拍手！'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  let host = null, api = null, view = 'hub', studio = null, cur = null, keyBound = false, visible = false;

  // ── 存檔、獎勵 ──
  function data() {
    const st = api.getState();
    if (!st.paintc || typeof st.paintc !== 'object' || Array.isArray(st.paintc)) st.paintc = {};
    const m = st.paintc;
    ['days', 'done', 'star'].forEach(k => { if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {}; });
    return m;
  }
  function today() { const m = data(), d = U.todayStr(); if (!m.days[d] || typeof m.days[d] !== 'object') m.days[d] = {}; Object.keys(m.days).sort().slice(0, -30).forEach(k => { delete m.days[k]; }); return m.days[d]; }
  function reward(L, skipped) {
    const m = data(), d = today(), n = +d[L.id] || 0, before = +m.done[L.id] || 0, proj = L.ch === 10;
    d[L.id] = n + 1; m.done[L.id] = before + 1;
    let xp = 0, stars = 0, note;
    if (!m.star[L.id] && !skipped) { xp = proj ? 8 : 4; stars = proj ? 2 : 1; m.star[L.id] = 1; note = `第一次完成：+${xp} 經驗值、+${stars}⭐`; }
    else if (!n) { xp = 2; note = skipped && !m.star[L.id] ? '有跳過的步驟，這次只有 +2 經驗值。全部自己完成就有星星喔！' : '今天第一次再練習：+2 經驗值'; }
    else note = '再練一次，越畫越熟練了！';
    api.save();
    if (xp || stars) api.award(xp, stars, 'computer', `小畫家魔法學院：${L.title}`, `電腦教室／小畫家魔法學院／${L.title}`);
    try { if (window.PuppyPlaytime && !before) window.PuppyPlaytime.earn('paint:' + L.id, `小畫家：${L.title}`, { gr: 5 }); } catch (e) { /* 忽略 */ }
    return { xp, stars, note };
  }

  // ── 畫面 ──
  function hubHtml() {
    const m = data(), done = P.LESSONS.filter(l => m.done[l.id]).length;
    return `<div class="card-box pc-root">
      <div class="pc-hero"><div class="pc-hero-ico">💻</div><div><h2>電腦教室</h2><p>在網頁上就能練習電腦軟體！跟著汪汪老師一步一步學，做到就自動打勾。</p></div></div>
      <div class="pc-cards">
        <button class="pc-card pc-c1" data-go="map"><span class="pc-ci">🎨</span><b>小畫家魔法學院</b><small>模擬 Windows 11 小畫家：筆刷、填色、形狀、多邊形、曲線、選取、文字、圖層……10 章闖關，最後畫出完整作品！</small><span class="pc-prog">已完成 ${done}／${P.LESSONS.length} 關</span></button>
        <button class="pc-card pc-c2" data-go="free"><span class="pc-ci">🖼️</span><b>自由畫布</b><small>不用闖關，想畫什麼就畫什麼，畫好可以下載成圖片。</small><span class="pc-prog">隨時都可以畫</span></button>
      </div>
      <p class="pc-note">💡 這裡的小畫家長得跟 Windows 11 的小畫家很像，在這裡學會了，到學校電腦上也會用！</p>
    </div>`;
  }
  function mapHtml() {
    const m = data();
    return `<div class="card-box pc-root"><div class="pc-top"><button class="btn btn-soft" data-go="hub">← 電腦教室</button><h2>🎨 小畫家魔法學院</h2></div>
      <p class="section-sub">建議照順序闖關，每一章都會用到前面學過的技巧。綠色 ✔＝完成過，⭐＝拿到星星。</p>
      <div class="pc-map">${P.CHAPTERS.map(c => {
        const ls = P.LESSONS.filter(l => l.ch === c.n), dn = ls.filter(l => m.done[l.id]).length;
        return `<section class="pc-ch" style="--chc:${c.color}"><div class="pc-chh"><span class="pc-chi">${c.icon}</span><div><b>第 ${c.n} 章　${esc(c.name)}</b><small>${esc(c.desc)}</small></div><span class="pc-chp">${dn}／${ls.length}</span></div>
          <div class="pc-ls">${ls.map(l => `<button class="pc-l${m.done[l.id] ? ' done' : ''}" data-l="${l.id}"><span class="pc-li">${l.icon}</span><span class="pc-lt">${esc(l.title)}<small>${esc(l.goal)}</small></span>${m.star[l.id] ? '<span class="pc-ls-star">⭐</span>' : m.done[l.id] ? '<span class="pc-ls-ok">✔</span>' : ''}</button>`).join('')}</div></section>`;
      }).join('')}</div></div>`;
  }
  function lessonHtml(L) {
    const ch = P.CHAPTERS.find(c => c.n === L.ch);
    return `<div class="card-box pc-root pc-play"><div class="pc-top"><button class="btn btn-soft" data-go="map">← 地圖</button><h2>${L.icon} ${esc(L.title)}</h2><span class="pc-chtag" style="background:${ch.color}">第 ${L.ch} 章　${esc(ch.name)}</span><span class="pc-dots" id="pcDots"></span></div>
      <div class="pc-guide" id="pcGuide"></div>
      <div class="pc-studio" id="pcStudio"></div></div>`;
  }
  function freeHtml() {
    return `<div class="card-box pc-root pc-play"><div class="pc-top"><button class="btn btn-soft" data-go="hub">← 電腦教室</button><h2>🖼️ 自由畫布</h2>
      <span class="pc-grow"></span><button class="btn btn-soft" id="pcNew">🆕 新的畫布</button><button class="btn btn-orange" id="pcSave">💾 下載圖片</button></div>
      <div class="pc-studio" id="pcStudio"></div></div>`;
  }

  function render() {
    if (!host) return;
    addStyle();
    if (studio && view !== 'lesson' && view !== 'free') studio = null;
    host.innerHTML = view === 'map' ? mapHtml() : view === 'lesson' && cur ? lessonHtml(cur.L) : view === 'free' ? freeHtml() : hubHtml();
    host.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { if (b.dataset.go === 'map' && view === 'lesson' && cur && cur.i > 0 && !cur.finished && !confirm('要離開這一關嗎？（進度不會保留）')) return; view = b.dataset.go; cur = null; render(); }));
    host.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => startLesson(b.dataset.l)));
    if (view === 'free') mountFree();
    if (view === 'lesson' && cur) mountLesson();
  }
  function makeStudio() {
    const box = host.querySelector('#pcStudio');
    studio = new P.Studio(box, { w: 800, h: 500, toast: msg => say(msg, 'tip') });
    setTimeout(() => { try { studio.fitZoom(); } catch (e) { /* 忽略 */ } }, 30);
    return studio;
  }
  function mountFree() {
    makeStudio();
    host.querySelector('#pcSave').addEventListener('click', () => download());
    host.querySelector('#pcNew').addEventListener('click', () => { if (confirm('要清空畫布、重新開始嗎？')) { studio.reset(800, 500); studio.fitZoom(); } });
  }
  function download() {
    if (!studio) return;
    studio.commitAll();
    const a = document.createElement('a'); a.href = studio.toDataURL(); a.download = `我的畫_${U.todayStr()}.png`; document.body.appendChild(a); a.click(); a.remove();
  }

  // ── 闖關 ──
  function startLesson(id) {
    const L = P.LESSONS.find(l => l.id === id); if (!L) return;
    cur = { L, i: 0, C: {}, hints: 0, skipped: 0, finished: false, t0: Date.now() };
    view = 'lesson'; render();
  }
  function mountLesson() {
    const L = cur.L;
    makeStudio();
    studio.reset(800, 500);
    if (L.start) { const g = studio.ctx(); g.save(); L.start(g); g.restore(); studio.redraw(); }
    studio.on(ev => onEvent(ev));
    applyStep();
  }
  function stepNow() { return cur && cur.L.steps[cur.i]; }
  function applyStep() {
    const s = stepNow(); if (!s) return;
    cur.C = {}; cur.hints = 0; cur.stepT = Date.now();
    studio.setGuides(s.guides || []);
    studio.highlight(s.hl || []);
    paintGuide();
  }
  function paintGuide(extra) {
    const box = host && host.querySelector('#pcGuide'); if (!box || !cur) return;
    const L = cur.L, s = stepNow(), n = L.steps.length;
    const dots = host.querySelector('#pcDots');
    if (dots) dots.innerHTML = L.steps.map((_, i) => `<i class="${i < cur.i ? 'ok' : i === cur.i ? 'now' : ''}"></i>`).join('');
    if (cur.finished) { box.innerHTML = finishHtml(); bindFinish(); return; }
    box.innerHTML = `<div class="pc-dog">🐶</div><div class="pc-bubble"><div class="pc-stepn">第 ${cur.i + 1}／${n} 步</div><div class="pc-say">${s.say}</div>
      ${extra ? `<div class="pc-extra ${extra.cls || ''}">${extra.html}</div>` : ''}
      ${cur.hints && s.hint ? `<div class="pc-hint">💡 ${s.hint}</div>` : ''}
      <div class="pc-acts">${s.free ? '<button class="btn btn-orange" id="pcDone">🎉 完成作品</button><button class="btn btn-soft" id="pcDl">💾 下載圖片</button>' : `${s.hint ? '<button class="btn btn-soft" id="pcHint">💡 提示</button>' : ''}<button class="btn btn-soft" id="pcAgain">🔁 這一關重來</button>${(cur.hints >= 1 || Date.now() - cur.stepT > 45000) ? '<button class="btn btn-soft pc-skip" id="pcSkip">⏭️ 跳過這一步</button>' : ''}`}</div></div>`;
    const on = (id, fn) => { const el = box.querySelector('#' + id); if (el) el.addEventListener('click', fn); };
    on('pcHint', () => { cur.hints++; paintGuide(); });
    on('pcAgain', () => { if (confirm('要從第一步重新開始這一關嗎？')) startLesson(L.id); });
    on('pcSkip', () => { cur.skipped++; next(); });
    on('pcDone', () => finish());
    on('pcDl', () => download());
    clearTimeout(cur.skipTimer);
    if (!s.free && !(cur.hints >= 1)) cur.skipTimer = setTimeout(() => { if (cur && stepNow() === s) paintGuide(extra); }, 46000);
  }
  function say(msg, cls) { if (view === 'lesson' && cur && !cur.finished) paintGuide({ html: msg, cls }); }
  function onEvent(ev) {
    if (!cur || cur.finished) return;
    const s = stepNow(); if (!s || s.free) return;
    let ok = false;
    try { ok = !!s.check(ev, studio, cur.C); } catch (e) { console.error(e); }
    if (ok) {
      const box = host.querySelector('#pcGuide'); if (box) box.classList.add('pc-pass');
      paintGuide({ html: '✔ ' + pick(PRAISE), cls: 'ok' });
      const i0 = cur.i;
      setTimeout(() => { if (cur && cur.i === i0) { if (box) box.classList.remove('pc-pass'); next(); } }, 900);
    } else if (ev.type === 'fill' && ev.ratio > 0.55 && !/填滿|背景|天空|大海|夜空|畫布/.test(s.say)) {
      paintGuide({ html: '咦？顏色漏到整張畫布了！可能是線沒有接好。按 ↶ 復原再試一次。', cls: 'warn' });
    }
  }
  function next() {
    cur.i++;
    if (cur.i >= cur.L.steps.length) { finish(); return; }
    applyStep();
  }
  function finish() {
    cur.finished = true; studio.highlight([]); studio.setGuides([]);
    cur.res = reward(cur.L, cur.skipped);
    paintGuide();
    try { if (window.PuppyFx && window.PuppyFx.confetti) window.PuppyFx.confetti(); } catch (e) { /* 忽略 */ }
  }
  function finishHtml() {
    const L = cur.L, idx = P.LESSONS.indexOf(L), nx = P.LESSONS[idx + 1], r = cur.res || {};
    return `<div class="pc-dog pc-dog-happy">🐶</div><div class="pc-bubble pc-fin"><div class="pc-finbig">🎉 「${esc(L.title)}」完成！${r.stars ? '⭐'.repeat(r.stars) : ''}</div>
      <div>${esc(r.note || '')}</div>${cur.skipped ? `<div class="pc-hint">這一關跳過了 ${cur.skipped} 步，再挑戰一次全部自己完成吧！</div>` : ''}
      <div class="pc-acts">${nx ? `<button class="btn btn-orange" id="pcNext">下一關：${nx.icon} ${esc(nx.title)} ➜</button>` : ''}<button class="btn btn-soft" id="pcAgain2">🔁 再玩一次</button><button class="btn btn-soft" id="pcDl2">💾 下載這張圖</button><button class="btn btn-soft" id="pcMap">回地圖</button></div></div>`;
  }
  function bindFinish() {
    const box = host.querySelector('#pcGuide'), L = cur.L, nx = P.LESSONS[P.LESSONS.indexOf(L) + 1];
    const on = (id, fn) => { const el = box.querySelector('#' + id); if (el) el.addEventListener('click', fn); };
    on('pcNext', () => startLesson(nx.id));
    on('pcAgain2', () => startLesson(L.id));
    on('pcDl2', () => download());
    on('pcMap', () => { view = 'map'; cur = null; render(); });
  }

  function onKey(ev) {
    if (!visible || !studio || !host || !host.isConnected || host.offsetParent === null) return;
    if (studio.key(ev)) ev.preventDefault();
  }

  function addStyle() {
    if (document.getElementById('pcStyle')) return;
    const st = document.createElement('style'); st.id = 'pcStyle';
    st.textContent = `
.pc-root{max-width:1280px;margin:0 auto}
.nav-tab[data-tab="computer"]{--c:#d65d93;--cl:#fdebf3}
.pc-hero{display:flex;gap:16px;align-items:center;background:linear-gradient(135deg,#ffe8f1,#e6f4ff 60%,#eafbe7);border-radius:20px;padding:18px 20px;margin-bottom:14px}
.pc-hero h2{margin:0 0 4px}.pc-hero p{margin:0;color:#6d5c78}
.pc-hero-ico{font-size:3rem;background:#fff;border-radius:22px;width:76px;height:76px;display:grid;place-items:center;box-shadow:0 4px 14px rgba(120,90,160,.15)}
.pc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.pc-card{border:none;border-radius:22px;padding:18px;text-align:left;cursor:pointer;font:inherit;color:#4a3a55;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 18px rgba(120,90,160,.12);transition:transform .15s}
.pc-card:hover{transform:translateY(-3px)}.pc-c1{background:linear-gradient(135deg,#fff0f6,#ffe3f0)}.pc-c2{background:linear-gradient(135deg,#eef9ff,#dff1ff)}
.pc-card b{font-size:1.25rem}.pc-card small{line-height:1.6;color:#7a6a85}.pc-ci{font-size:2.6rem}.pc-prog{font-weight:bold;color:#d0628a}
.pc-note{margin-top:14px;color:#8a7a9a;font-size:.92rem}
.pc-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.pc-top h2{margin:0;font-size:1.3rem}.pc-grow{flex:1}
.pc-chtag{border-radius:999px;padding:3px 12px;font-size:.85rem;color:#5a4a65}
.pc-dots{display:flex;gap:5px;margin-left:auto}.pc-dots i{width:12px;height:12px;border-radius:50%;background:#e8e2ef}.pc-dots i.ok{background:#7bd389}.pc-dots i.now{background:#ff8fb6;box-shadow:0 0 0 3px #ffd6e6}
.pc-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
.pc-ch{background:var(--chc);border-radius:20px;padding:12px}
.pc-chh{display:flex;gap:10px;align-items:center;margin-bottom:8px}.pc-chh small{display:block;color:#7a6a85;font-size:.82rem}.pc-chi{font-size:2rem}.pc-chp{margin-left:auto;font-weight:bold;color:#7a6a85}
.pc-ls{display:flex;flex-direction:column;gap:6px}
.pc-l{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.85);border:2px solid transparent;border-radius:14px;padding:8px 10px;cursor:pointer;font:inherit;color:#4a3a55;text-align:left}
.pc-l:hover{border-color:#ff8fb6}.pc-l.done{background:#f1fbef}.pc-li{font-size:1.5rem}.pc-lt{flex:1}.pc-lt small{display:block;color:#8a7a9a;font-size:.8rem}.pc-ls-star,.pc-ls-ok{font-size:1.1rem;color:#3c9a4c}
.pc-guide{display:flex;gap:12px;align-items:flex-start;margin-bottom:10px;transition:transform .2s}
.pc-guide.pc-pass{transform:scale(1.01)}
.pc-dog{font-size:2.6rem;background:#fff4d6;border-radius:50%;width:64px;height:64px;flex:0 0 64px;display:grid;place-items:center;box-shadow:0 4px 12px rgba(200,150,60,.25);animation:pcBob 2.4s ease-in-out infinite}
.pc-dog-happy{animation:pcJump .6s ease-in-out 3}
@keyframes pcBob{50%{transform:translateY(-4px)}}@keyframes pcJump{50%{transform:translateY(-14px) rotate(-6deg)}}
.pc-bubble{flex:1;background:#fff;border:2px solid #ffd6e6;border-radius:18px;padding:10px 14px;position:relative;box-shadow:0 4px 14px rgba(255,140,180,.12)}
.pc-bubble:before{content:'';position:absolute;left:-10px;top:22px;border:8px solid transparent;border-right-color:#ffd6e6}
.pc-stepn{font-size:.8rem;color:#d0628a;font-weight:bold}.pc-say{font-size:1.08rem;line-height:1.7}
.pc-extra{margin-top:6px;font-weight:bold;border-radius:10px;padding:6px 10px;background:#fff8e1}.pc-extra.ok{background:#e7f8e9;color:#2e7d32}.pc-extra.warn{background:#ffeef0;color:#c62828}
.pc-hint{margin-top:6px;background:#fff8e1;border-radius:10px;padding:6px 10px}
.pc-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.pc-fin{border-color:#a5d6a7}.pc-finbig{font-size:1.3rem;font-weight:bold;color:#2e7d32;margin-bottom:4px}
/* ── 模擬小畫家 ── */
.pt-app [hidden]{display:none!important}
.pt-app{position:relative;background:#f7f9fc;border:1px solid #e1e6ef;border-radius:14px;overflow:hidden;user-select:none;-webkit-user-select:none;font-size:13px;color:#2b3445}
.pt-ribbon{display:flex;align-items:stretch;gap:2px;padding:6px 6px 2px;background:linear-gradient(#fdfbff,#f3f0fb);border-bottom:1px solid #e4def2;flex-wrap:wrap;row-gap:6px}
.pt-grp{display:flex;flex-direction:column;align-items:center;padding:0 8px;border-right:1px solid #ebe5f5}
.pt-grp:last-child{border-right:none}
.pt-row{display:flex;gap:3px;align-items:center;flex:1}
.pt-col{display:flex;flex-direction:column;gap:3px}
.pt-gl{font-size:11px;color:#8a7f9e;margin-top:2px;white-space:nowrap}
.pt-b{border:1px solid transparent;background:transparent;border-radius:8px;min-width:30px;height:30px;padding:0 6px;cursor:pointer;font:inherit;color:#2b3445;display:inline-flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap}
.pt-b:hover{background:#ece6fb}.pt-b.on{background:#dcd2fb;border-color:#a998e6}
.pt-big{flex-direction:column;height:64px;min-width:50px;font-size:20px}.pt-big small{font-size:11px}
.pt-sel-ico{width:20px;height:16px;border:2px dashed #5a6a85;border-radius:2px}
.pt-dd:after{content:'▾';font-size:10px;color:#8a7f9e}
.pt-shgrid{display:grid;grid-template-columns:repeat(8,26px);gap:1px;max-height:84px;overflow-y:auto;padding:2px;background:#fff;border:1px solid #e4def2;border-radius:6px}
.pt-sh{min-width:26px;width:26px;height:26px;padding:0}.pt-sh img{width:20px;height:20px}
.pt-slots{display:flex;gap:4px}.pt-slot{border:2px solid transparent;background:transparent;border-radius:10px;padding:3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font:inherit}
.pt-slot i{width:30px;height:30px;border-radius:50%;border:2px solid #c9c2dc;display:block}.pt-slot small{font-size:10px;color:#6a5f80}.pt-slot.on{border-color:#a998e6;background:#efe9ff}
.pt-pal{display:grid;grid-template-columns:repeat(10,18px);gap:3px;margin:0 4px}
.pt-custom{display:contents}
.pt-sw{width:18px;height:18px;border-radius:50%;border:1px solid rgba(0,0,0,.18);cursor:pointer;padding:0}.pt-sw:hover{transform:scale(1.2)}
.pt-edit{position:relative;font-size:20px;overflow:hidden}.pt-edit input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.pt-textbar{display:flex;gap:6px;align-items:center;padding:4px 8px;background:#fff6fb;border-bottom:1px solid #f4d9e6;flex-wrap:wrap}
.pt-textbar select{height:28px;border-radius:6px;border:1px solid #ddd;font:inherit}
.pt-body{display:flex;min-height:0}
.pt-side{display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 4px;background:#fbfaff;border-right:1px solid #ebe5f5;width:58px;flex:0 0 58px}
.pt-sl{display:flex;flex-direction:column;align-items:center;gap:4px;border-radius:12px;padding:4px}
.pt-sl input{writing-mode:vertical-lr;direction:rtl;height:130px;width:22px;accent-color:#8b6fe0}
.pt-sl b{font-size:11px;color:#6a5f80}
.pt-shift{flex-direction:column;height:46px;font-size:16px}.pt-shift small{font-size:10px}
.pt-scroll{flex:1;min-width:0;height:min(64vh,580px);overflow:auto;background:#e8edf4 repeating-conic-gradient(#e3e8f0 0 25%,#edf1f6 0 50%) 0 0/24px 24px;padding:14px}
.pt-stage{position:relative;margin:0 auto;box-shadow:0 2px 10px rgba(40,50,80,.18)}
.pt-cv{position:absolute;inset:0;width:100%;height:100%;image-rendering:auto}
.pt-top{touch-action:none}
.pt-ta{position:absolute;z-index:3;min-width:140px;min-height:1.6em;border:2px dashed #8b6fe0;background:transparent;outline:none;resize:both;padding:2px 4px;line-height:1.25;overflow:hidden}
.pt-layers{width:220px;flex:0 0 220px;background:#fbfaff;border-left:1px solid #ebe5f5;padding:8px;overflow:auto;height:min(64vh,580px)}
.pt-lyh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.pt-ly{display:flex;align-items:center;gap:6px;padding:5px;border-radius:10px;border:2px solid transparent;cursor:pointer;margin-bottom:4px;background:#fff}
.pt-ly.on{border-color:#8b6fe0;background:#f2edff}.pt-ly canvas{border:1px solid #ddd;border-radius:4px;background:#fff}.pt-ly span{flex:1;font-size:12px}
.pt-lybtns{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px}.pt-lybtns .pt-b{font-size:12px;background:#f2edff}
.pt-lytip{font-size:11px;color:#8a7f9e;line-height:1.5}
.pt-status{display:flex;gap:14px;align-items:center;padding:4px 10px;border-top:1px solid #e4def2;background:#fbfaff;color:#6a5f80;font-size:12px;flex-wrap:wrap}
.pt-grow{flex:1}.pt-gtog{display:flex;align-items:center;gap:4px;color:#d0628a}
.pt-menu{position:absolute;z-index:20;background:#fff;border:1px solid #e0d8f4;border-radius:12px;box-shadow:0 10px 26px rgba(60,40,100,.18);padding:6px;display:flex;flex-direction:column;min-width:170px}
.pt-mi{display:flex;align-items:center;gap:8px;border:none;background:transparent;padding:6px 10px;border-radius:8px;cursor:pointer;font:inherit;text-align:left}
.pt-mi:hover{background:#f2edff}.pt-mi.on{background:#e6dcff;font-weight:bold}
.pt-dlg{position:absolute;inset:0;z-index:30;background:rgba(40,30,60,.25);display:grid;place-items:center}
.pt-dlgbox{background:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.2);display:flex;flex-direction:column;gap:10px;min-width:300px}
.pt-dlgrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.pt-dlgrow input[type=number]{width:64px;height:28px;border-radius:6px;border:1px solid #ccc;text-align:center}
.pt-ok{background:#8b6fe0;color:#fff}
.pt-glow{position:relative;z-index:2;box-shadow:0 0 0 3px #ff6fae,0 0 14px 2px rgba(255,111,174,.8)!important;animation:ptGlow 1.1s ease-in-out infinite;border-radius:10px}
@keyframes ptGlow{50%{box-shadow:0 0 0 3px #ffb3d0,0 0 4px 1px rgba(255,111,174,.4)}}
@media (max-width:760px){.pt-layers{position:absolute;right:0;top:120px;z-index:15;height:auto;max-height:60vh;box-shadow:-6px 0 18px rgba(0,0,0,.15)}.pt-scroll{height:56vh}.pc-guide .pc-dog{display:none}}
`;
    document.head.appendChild(st);
  }

  P.mountTab = function (el, hooks) {
    host = el; api = hooks;
    if (!keyBound) { document.addEventListener('keydown', onKey); keyBound = true; }
  };
  P.show = function () { visible = true; if (host && (!host.firstChild || view === 'hub' || view === 'map')) render(); };
  P.hide = function () { visible = false; try { if (studio) studio.commitAll(); } catch (e) { /* 忽略 */ } };
  P.isPlaying = () => visible && view === 'lesson' && cur && !cur.finished;
  P._t = { data, reward, startLesson, cur: () => cur, studio: () => studio, setView: v => { view = v; render(); }, onEvent, next };
})();
