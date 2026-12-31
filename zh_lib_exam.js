// 《汪汪小精靈 學習小伙伴》📚 國語教室：🏛️ 圖書館探險隊的 30 分鐘檢測「圖書館點燈任務」（v3.143.0；題目在 zh_lib_data5.js）
// 5 個房間 × 4 題，每題 5 分。作答時不說對錯，可以回頭改；4 題都寫了，那個房間的燈就亮。低年級有注音和朗讀。
// 作答到一半的（live）和最近的成績（hist，只留班級座號，不留姓名）放在這台裝置（localStorage）；「做完送星星」記在學生進度 state.libx.star。
// 交卷：PuppyExams.submit('lib', 紀錄, true) → 照原本網址來的送給老師；從分享連結來的只顯示在螢幕（exam_send.js）。
// a（老師的試算表用）：選擇題＝選了哪一個（0 是對的）；分類、排順序＝錯了幾個；-1＝沒作答。
(function () {
  'use strict';
  window.PuppyLibExam = function (T) {
    const X = window.PUPPY_LIB.exam; if (!X) return null;
    const { z, art, V, voice, plain, zyOn } = T, BS = ['low', 'mid', 'high'], BN = { low: '低年級', mid: '中年級', high: '高年級' }, SEC = X.MIN * 60, N = 20, P = 5;
    const LIVE = 'puppyStudy.libLive', HIST = 'puppyStudy.libHist', LV = [[90, '🏆', '圖書館大師'], [75, '🌟', '探險高手'], [60, '🔦', '點燈小隊長'], [0, '🌱', '探險新隊員']];
    const CSS = `
.lx{max-width:900px;margin:0 auto;text-align:left;font-size:1.15rem;line-height:1.7;color:#3b3229}.lx.low{font-size:1.35rem;line-height:1.95}
.lx-tile{background:#fff6dc;border:3px solid #f0b429;border-radius:20px;padding:12px 18px;margin:14px 0;text-align:left;color:#3b3229}.lx-tile h3{margin:0 0 4px;font-size:1.3rem;color:#8a4b00}.lx-tile p{margin:0 0 8px;font-weight:700;line-height:1.6}
.lx-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.lx-row .btn{min-height:48px}
.lx-box{background:#fff;border:3px solid #ecd3a8;border-radius:20px;padding:12px 18px;margin:0 0 12px}.lx-box p{margin:0 0 6px;font-weight:700}
.lx-who{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-weight:800;font-size:1.1rem}.lx-who select,.lx-who input{font:inherit;min-height:46px;border:2px solid #d8b98a;border-radius:10px;padding:2px 8px;background:#fff;color:#3b3229}.lx-who input{width:9em}
.lx-err{color:#b02a1a;font-weight:800;min-height:1.6em;font-size:1.05rem}
.lx-top{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;background:#4a3528;color:#fff;border-radius:18px;padding:8px 14px;margin-bottom:10px;font-size:1.05rem;line-height:1.4}
.lx-time{font-weight:900;font-size:1.25rem;font-variant-numeric:tabular-nums}.lx-time.low5{color:#ffd8a8}
.lx-lamps{display:flex;gap:8px;flex:1;justify-content:center}.lx-lamps button{font:inherit;font-weight:900;font-size:.95rem;border:2px solid #7a685b;border-radius:14px;background:#5e4a3c;color:#fff;min-width:74px;min-height:62px;padding:2px 6px;cursor:pointer;line-height:1.35}.lx-lamps button>i{display:block;font-style:normal;font-size:1.5rem;filter:grayscale(1) brightness(.75)}
.lx-lamps button.lit{background:#fff3bf;color:#5b3a00;border-color:#ffd43b}.lx-lamps button.lit>i{filter:none}.lx-lamps button.on{box-shadow:0 0 0 4px #4dabf7}.lx-lamps .zc i{color:inherit}
.lx-nos{display:flex;gap:8px;margin:0 0 8px;align-items:center;font-weight:900}.lx-nos button{font-family:inherit;font-weight:900;font-size:1.15rem;line-height:1;width:46px;height:44px;border-radius:12px;border:2px solid #b98f68;background:#fff;color:#3b3229;cursor:pointer}.lx-nos button.done{background:#ffe8a3}.lx-nos button.on{background:#8a4b2a;border-color:#8a4b2a;color:#fff}
.lx-q{display:flex;gap:10px;align-items:center;font-weight:900;font-size:1.12em;margin:0 0 8px}.lx-pic{text-align:center;font-size:4rem;line-height:1.3;margin:0 0 8px;display:flex;justify-content:center}.lx-pic>*{max-width:100%}
.lx-rd{background:#fffdf2;border:2px solid #ecd3a8;border-radius:14px;padding:8px 16px;margin:0 0 10px}.lx-rd p{margin:0 0 2px}
.lx-hint{font-size:.95rem;font-weight:800;color:#6d5c50;margin:0 0 6px}
.lx-ch{display:grid;gap:10px}.lx-ch.t{grid-template-columns:repeat(4,minmax(0,1fr))}
.lx-ch button,.lx-od button{font:inherit;font-weight:800;text-align:left;border:3px solid #d8b98a;border-radius:16px;background:#fff;color:#3b3229;padding:8px 16px;min-height:58px;cursor:pointer;line-height:1.6}.lx-ch.t button{text-align:center;min-height:130px;padding:8px 6px}.lx-ch.t button>i{display:block;font-style:normal;font-size:2.8rem;line-height:1.3}
.lx-ch button.sel{border-color:#1c6fb5;background:#d9ecfb;box-shadow:0 0 0 2px #1c6fb5 inset}
.lx-so{display:grid;gap:8px}.lx-so>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;border:2px solid #ecd3a8;border-radius:16px;padding:6px 12px;font-weight:800}.lx-so>div.done{background:#fffaf0;border-color:#d8b98a}.lx-so>div>span>i{font-style:normal;font-size:1.6rem;margin-right:8px}
.lx-so>div>div{display:flex;gap:6px}.lx-so button{font:inherit;font-size:.86em;font-weight:900;border:2px solid #b98f68;border-radius:12px;background:#fff;color:#3b3229;min-height:50px;min-width:92px;padding:2px 10px;cursor:pointer;line-height:1.5}.lx-so button.sel{background:#1c6fb5;border-color:#1c6fb5;color:#fff}.lx-so button.sel .zc i{color:#fff}
.lx-od{display:grid;gap:8px}.lx-od button{display:flex;gap:14px;align-items:center}.lx-od button>b{flex:0 0 38px;height:38px;border-radius:50%;border:2px dashed #b98f68;display:flex;align-items:center;justify-content:center;font-size:1.1rem;line-height:1}.lx-od button.sel{border-color:#1c6fb5;background:#d9ecfb}.lx-od button.sel>b{background:#1c6fb5;border:0;color:#fff}
.lx-nav{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-top:14px}.lx-nav .btn{min-height:52px}
.lx-toast{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:99998;background:#fff3bf;border:4px solid #f0b429;border-radius:22px;padding:14px 26px;font-weight:900;font-size:1.4rem;color:#5b3a00;box-shadow:0 10px 30px rgba(0,0,0,.3);pointer-events:none;white-space:nowrap}
.lx-ask{position:fixed;inset:0;z-index:99999;background:rgba(40,28,18,.6);display:flex;align-items:center;justify-content:center;padding:16px}.lx-ask>div{background:#fff;color:#3b3229;border-radius:22px;padding:18px 22px;max-width:480px;font-size:1.2rem;font-weight:800;line-height:1.8;text-align:left}
.lx-score{display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center;justify-content:space-between}.lx-score .n{font-size:4rem;font-weight:900;line-height:1.1;color:#b03a0c}.lx-score .w{font-size:1.6rem;font-weight:900;line-height:1.4}
.lx-bars{display:grid;gap:8px}.lx-bars>div{display:grid;grid-template-columns:8.5em 1fr 5em;gap:10px;align-items:center;font-weight:800;font-size:1.05rem}.lx-bars span:last-child{text-align:right}.lx-bar{height:18px;border-radius:9px;background:#eee7de;overflow:hidden}.lx-bar i{display:block;height:100%;background:#f0a500;border-radius:9px}
.lx-rv{border-top:2px dashed #ecd3a8;padding:8px 0}.lx-rv p{margin:0}.lx-rv .a{color:#1b5e20}.lx-note{font-size:.98rem;font-weight:700;color:#5f5046}
.lx-tb{width:100%;border-collapse:collapse;font-weight:700;font-size:1.05rem}.lx-tb td,.lx-tb th{border-bottom:1px solid #ecd3a8;padding:6px 8px;text-align:left}
@media (max-width:760px){.lx-lamps{order:9;flex:1 0 100%;gap:4px}.lx-lamps button{min-width:0;flex:1;font-size:.8rem}.lx-ch.t{grid-template-columns:repeat(2,minmax(0,1fr))}.lx-so>div{grid-template-columns:1fr}.lx-so>div>div button{flex:1;min-width:0}.lx-bars>div{grid-template-columns:7em 1fr 4.4em}.lx.low{font-size:1.2rem}.lx-toast{white-space:normal;width:80vw;box-sizing:border-box}}`;

    let ctx = null, view = 'intro', band = 'low', E = null, res = null;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const z2 = n => String(n).padStart(2, '0'), mmss = s => `${Math.floor(s / 60)}:${z2(Math.floor(s % 60))}`;
    const H = () => ctx.host(), EX = () => window.PuppyExams, shared = () => !!(EX() && EX().shared && EX().shared());
    const RX = () => window.PuppyZhRead && window.PuppyZhRead._t.EX && window.PuppyZhRead._t.EX._t;   // 班級座號姓名的檢查和閱讀評量共用
    const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
    const wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 存不了時照樣可以考完 */ } };
    const hist = () => { const h = rd(HIST, []); return Array.isArray(h) ? h.filter(r => r && BS[r.f] && Array.isArray(r.q)) : []; };
    const seat = w => (EX() ? String(w || '').replace(/號.*$/, '號') : '');
    const t = s => (band === 'low' ? z(s) : s), U = () => X[band].ui, Q = (b, i) => X[b].qs[i];
    function inject() { if (!document.getElementById('lxCss')) { const s = document.createElement('style'); s.id = 'lxCss'; s.textContent = CSS; document.head.appendChild(s); } }

    // ── 計分 ──
    const full = (q, a) => q.k === 'c' || q.k === 't' ? a >= 0 : Array.isArray(a) && a.length === P && a.every(x => x != null && x !== -1);
    const some = (q, a) => q.k === 'c' || q.k === 't' ? a >= 0 : Array.isArray(a) && a.some(x => x != null && x !== -1);
    function pts(q, a) {
      if (q.k === 'c' || q.k === 't') return a === 0 ? P : 0;
      if (!Array.isArray(a)) return 0;
      return q.k === 's' ? q.items.filter((x, i) => a[i] === x[2]).length : a.filter((x, i) => x === i).length;
    }
    function calc(b, A) {
      const q = A.map((a, i) => pts(Q(b, i), a)), cats = {}; X.CATS.forEach((c, u) => { cats[c] = q.slice(u * 4, u * 4 + 4).reduce((s, x) => s + x, 0); });
      return { q, cats, score: q.reduce((s, x) => s + x, 0), ok: q.filter(x => x === P).length, qk: A.map((a, i) => some(Q(b, i), a) ? -1 : i).filter(i => i >= 0), a: A.map((a, i) => { const x = Q(b, i); return x.k === 'c' || x.k === 't' ? (a >= 0 ? a : -1) : some(x, a) ? P - q[i] : -1; }) };
    }
    // 選項的順序：每次檢測都不一樣，同一次檢測裡固定（回頭看不會跳來跳去）
    function order(t0, i, n) { let h = (t0 % 1000003) * 31 + i * 7919 + 17; const o = Array.from({ length: n }, (_, k) => k); for (let k = n - 1; k > 0; k--) { h = (h * 48271 + 11) % 2147483647; const j = h % (k + 1); [o[k], o[j]] = [o[j], o[k]]; } if (n === P && o.every((x, k) => x === k)) o.reverse(); return o; }

    function record(L, how, at) {
      const d = new Date(at), c = calc(L.b, L.a), all = L.a.every((a, i) => full(Q(L.b, i), a));
      const rec = Object.assign({ d: `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())} ${z2(d.getHours())}:${z2(d.getMinutes())}`, sec: Math.max(0, Math.min(SEC, Math.round((at - L.t0) / 1000))), n: N, stars: 0, how, qt: L.qt.map(Math.round), qv: X.VER, who: L.who, f: BS.indexOf(L.b) }, c);
      const st = H().getState(); if (!st.libx || typeof st.libx !== 'object' || Array.isArray(st.libx)) st.libx = {}; if (!st.libx.star || typeof st.libx.star !== 'object') st.libx.star = {};
      if (all && !st.libx.star[L.b]) { st.libx.star[L.b] = 1; rec.stars = 5; }   // 只看有沒有認真做完，不看分數
      try { if (EX()) EX().submit('lib', rec, true); } catch (e) { /* 送不出去時，成績還在畫面上 */ }
      wr(LIVE, null); wr(HIST, hist().concat(Object.assign({}, rec, { who: seat(L.who), A: L.a })).slice(-20)); H().save();
      if (rec.stars) H().award(0, rec.stars, 'puzzle', `圖書館點燈任務（${BN[L.b]}）做完了`, `國語教室／圖書館探險隊／點燈任務／${BN[L.b]}`);
      if (all) try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('libx:' + L.b, `圖書館點燈任務（${BN[L.b]}）`, { gr: 5 }); } catch (x) { /* 忽略 */ }   // v3.157.0：⏰ 也算學習，加益智遊戲時間
      return Object.assign({ A: L.a }, rec);
    }
    function live() {
      if (E) return E.L; const L = rd(LIVE, null); if (!L) return null;
      if (!X[L.b] || !Array.isArray(L.a) || L.a.length !== N || !Array.isArray(L.qt) || L.v !== X.VER || !(L.t0 > 0)) { wr(LIVE, null); return null; }
      if (Date.now() >= L.t0 + SEC * 1000) { record(L, 'time', L.t0 + SEC * 1000); return null; }
      return L;
    }

    // ── 選單上的一塊 ──
    function tile(el, b) {
      inject(); band = b; const L = live(), h = hist();
      el.innerHTML = L ? `<div class="lx-tile"><h3>🏮 點燈任務還沒做完</h3><p>${esc(seat(L.who))}　${BN[L.b]}，還剩 ${mmss((L.t0 + SEC * 1000 - Date.now()) / 1000)}</p><div class="lx-row"><button class="btn btn-orange" data-lx="back">接著做 ▶</button><button class="btn btn-soft" data-lx="not">這不是我的，幫忙交卷</button></div></div>`
        : `<div class="lx-tile"><h3>🏮 學完了嗎？來挑戰「圖書館點燈任務」</h3><p>30 分鐘成果檢測，${BN[b]} 20 題。五個房間都停電了，回答問題就能把燈點亮。做完馬上看到分數。</p><div class="lx-row"><button class="btn btn-orange" data-lx="go">${BN[b]}檢測 ▶</button>${h.length ? '<button class="btn btn-soft" data-lx="hist">這台裝置最近的成績</button>' : ''}</div></div>`;
      el.querySelectorAll('[data-lx]').forEach(x => x.addEventListener('click', () => {
        ctx.snd('tap'); const k = x.dataset.lx;
        if (k === 'back') { const l = live(); if (l) go(l); else tile(el, b); }
        else if (k === 'not') ask('交卷以後就不能再改答案了。', '先不要', '交卷', () => { const l = live(); if (l) record(l, 'leave', Date.now()); tile(el, b); });
        else open(b, k === 'hist' ? 'hist' : 'intro');
      }));
    }
    function open(b, v) { band = X[b] && b !== 'ui' ? b : 'mid'; if (E) return; const L = live(); if (L && v !== 'hist') { go(L); return; } view = v || 'intro'; res = null; ctx.enter(api); render(); }
    function ask(msg, no, yes, fn, onNo) {
      const d = document.createElement('div'); d.id = 'lxAsk'; d.className = 'lx-ask'; const old = document.getElementById('lxAsk'); if (old) old.remove();
      d.innerHTML = `<div role="alertdialog" aria-modal="true">${msg}<div class="lx-row" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-soft" data-a="n">${no}</button><button class="btn btn-orange" data-a="y">${yes}</button></div></div>`;
      const key = e => { if (!d.isConnected) { document.removeEventListener('keydown', key, true); return; } if (e.key === 'Escape') { e.preventDefault(); close(false); } e.stopPropagation(); };
      const close = y => { d.remove(); document.removeEventListener('keydown', key, true); if (y) fn(); else if (onNo) onNo(); };
      d.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) close(b.dataset.a === 'y'); }); document.addEventListener('keydown', key, true);
      document.body.appendChild(d); d.querySelector('[data-a="n"]').focus();
    }

    function introHtml() {
      const sel = (id, l, max, u) => `<label><select id="${id}" aria-label="${l}"><option value="">選${l}</option>${Array.from({ length: max }, (_, i) => `<option>${i + 1}</option>`).join('')}</select> ${u}</label>`;
      return `<div class="lx${band === 'low' ? ' low' : ''}"><h2 style="margin:0 0 8px;color:#8a4b00">🏮 圖書館點燈任務　${BN[band]}</h2><div class="lx-box"><div class="lx-row" style="flex-wrap:nowrap"><span style="font-size:3.6rem" aria-hidden="true">🦉</span><div>${U().hi.map(x => `<p>${t(x)}</p>`).join('')}</div>${V}</div></div>
        <div class="lx-box"><p>⏰ 時間 ${X.MIN} 分鐘，一共 ${N} 題，滿分 100 分。時間到會自動交卷，不小心離開也可以回來接著做。</p></div>
        <div class="lx-box"><p>先填好班級、座號、姓名</p><div class="lx-who">${sel('lxG', '年級', 6, '年')}${sel('lxC', '班級', 20, '班')}${sel('lxS', '座號', 45, '號')}<label>姓名 <input id="lxN" maxlength="10" autocomplete="off"></label></div><div class="lx-err" id="lxErr" aria-live="polite"></div>${EX() && EX().note ? EX().note(true) : ''}</div>
        <div class="lx-row"><button class="btn btn-soft" id="lxQuit">← 回探險隊</button><button class="btn btn-orange" id="lxGo">${t(U().go)} ▶</button></div></div>`;
    }
    function begin(who) { const L = { v: X.VER, t0: Date.now(), b: band, who, a: Array.from({ length: N }, (_, i) => /[ct]/.test(Q(band, i).k) ? -1 : Q(band, i).k === 's' ? [null, null, null, null, null] : []), qt: Array(N).fill(0), i: 0 }; wr(LIVE, L); try { if (EX()) EX().readIp(); } catch (e) { /* 忽略 */ } go(L); }
    function go(L) { stop(); band = L.b; E = { L, at: Date.now(), tick: 0 }; view = 'exam'; ctx.enter(api); render(); E.tick = setInterval(tick, 500); }
    function stop() { if (E) { clearInterval(E.tick); E = null; } const x = document.getElementById('lxToast'); if (x) x.remove(); }
    const left = () => Math.max(0, (E.L.t0 + SEC * 1000 - Date.now()) / 1000);
    function spend() { const n = Date.now(); E.L.qt[E.L.i] = Math.min(SEC, (E.L.qt[E.L.i] || 0) + (n - E.at) / 1000); E.at = n; }
    function tick() { if (!E) return; const s = left(), e = document.getElementById('lxTime'); if (s <= 0) { finish('time'); return; } if (e) { e.textContent = '⏰ ' + mmss(s); e.classList.toggle('low5', s < 300); } }
    function finish(how) { if (!E) return; spend(); const L = E.L, at = Math.min(Date.now(), L.t0 + SEC * 1000); stop(); const a = document.getElementById('lxAsk'); if (a) a.remove(); res = record(L, how, at); view = 'result'; render(); if (how !== 'leave') { ctx.snd('win'); try { ctx.confetti(); } catch (e) { /* 忽略 */ } } }
    const lit = u => [0, 1, 2, 3].every(k => full(Q(E.L.b, u * 4 + k), E.L.a[u * 4 + k]));
    function set(fn) { if (!E) return; const u = Math.floor(E.L.i / 4), was = lit(u); fn(); spend(); wr(LIVE, E.L); if (!was && lit(u)) toast(u); draw(); }
    function toast(u) { const o = document.getElementById('lxToast'); if (o) o.remove(); const d = document.createElement('div'); d.id = 'lxToast'; d.className = 'lx-toast'; d.setAttribute('role', 'status'); d.innerHTML = `🏮 ${t(U().rooms[u])}${t(U().lit)}`; document.body.appendChild(d); ctx.snd('win'); setTimeout(() => d.remove(), 1800); }
    function move(i) { if (!E || i < 0 || i >= N) return; ctx.snd('tap'); spend(); E.L.i = i; wr(LIVE, E.L); draw(); try { if (ctx.pane.getBoundingClientRect().top < 0) ctx.pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ } }
    function send() {
      const L = E.L, no = L.a.map((a, i) => full(Q(L.b, i), a) ? 0 : i + 1).filter(Boolean);
      ask(`${no.length ? `${t(U().no)}${no.join('、')}` : t(U().all)}<br>${t(U().sure)}`, t(U().back), t(U().send), () => finish('submit'), () => { if (E && no.length) move(no[0] - 1); });
    }
    const opt = (q, i) => (q.k === 't' ? q.cells.map(c => c[1]) : q.ch)[i];
    function draw() {
      const p = ctx.pane, L = E.L, i = L.i, u = Math.floor(i / 4), q = Q(L.b, i), a = L.a[i], ui = U(), n = q.k === 't' ? q.cells.length : q.k === 'c' ? q.ch.length : P, o = order(L.t0, i, n);
      const body = q.k === 'c' ? `<div class="lx-ch" role="radiogroup">${o.map(k => `<button data-c="${k}" role="radio" aria-checked="${a === k}" class="${a === k ? 'sel' : ''}">${t(q.ch[k])}</button>`).join('')}</div>`
        : q.k === 't' ? `<div class="lx-ch t" role="radiogroup">${o.map(k => `<button data-c="${k}" role="radio" aria-checked="${a === k}" class="${a === k ? 'sel' : ''}"><i aria-hidden="true">${q.cells[k][0]}</i>${t(q.cells[k][1])}</button>`).join('')}</div>`
        : q.k === 's' ? `<div class="lx-so">${o.map(k => `<div class="${a[k] ? 'done' : ''}"><span><i aria-hidden="true">${q.items[k][0]}</i>${t(q.items[k][1])}</span><div>${q.bins.map(b => `<button data-s="${k}|${b[0]}" aria-pressed="${a[k] === b[0]}" class="${a[k] === b[0] ? 'sel' : ''}">${b[1]} ${t(b[2])}</button>`).join('')}</div></div>`).join('')}</div>`
        : `<div class="lx-od">${o.map(k => { const w = a.indexOf(k); return `<button data-o="${k}" class="${w >= 0 ? 'sel' : ''}"><b>${w >= 0 ? w + 1 : ''}</b><span>${t(q.items[k])}</span></button>`; }).join('')}</div>`;
      p.innerHTML = `<div class="card-box"><div class="lx${L.b === 'low' ? ' low' : ''}"><div class="lx-top"><span class="lx-time" id="lxTime" role="timer"></span><div class="lx-lamps">${ui.rooms.map((r, k) => `<button data-u="${k}" class="${lit(k) ? 'lit' : ''}${k === u ? ' on' : ''}" aria-label="${r}${lit(k) ? '，燈亮了' : ''}"><i aria-hidden="true">🏮</i>${t(r)}</button>`).join('')}</div><button class="btn btn-orange" id="lxSend">${t(ui.send)}</button></div>
        <div class="lx-nos">${[0, 1, 2, 3].map(k => u * 4 + k).map(k => `<button data-n="${k}" class="${full(Q(L.b, k), L.a[k]) ? 'done' : ''}${k === i ? ' on' : ''}" aria-label="第 ${k + 1} 題"${k === i ? ' aria-current="true"' : ''}>${k + 1}</button>`).join('')}</div>
        ${q.pic ? `<div class="lx-pic">${art[q.pic] ? art[q.pic]() : `<span aria-hidden="true">${q.pic}</span>`}</div>` : ''}${q.read ? `<div class="lx-rd">${q.read.map(x => `<p>${t(x)}</p>`).join('')}</div>` : ''}
        <div class="lx-q">${V}<span>${t(q.q)}</span></div><div class="lx-hint">${t(q.k === 's' ? ui.sort : q.k === 'o' ? ui.order : ui.pick)}</div>${body}
        <div class="lx-nav"><button class="btn btn-soft" id="lxPv"${i ? '' : ' style="visibility:hidden"'}>◀ ${t(ui.prev)}</button>${q.k === 'o' && a.length ? `<button class="btn btn-soft" id="lxRe">↺ ${t(ui.redo)}</button>` : ''}<button class="btn btn-orange" id="lxNx">${t(i < N - 1 ? ui.next : ui.end)} ▶</button></div></div></div>`;
      tick(); if (!E) return;
      const talk = () => (q.read || []).concat(q.q, q.k === 's' ? q.items.map(x => x[1]) : o.map(k => q.k === 'o' ? q.items[k] : opt(q, k)));
      p.querySelector('.lq-v').addEventListener('click', () => { try { if (!ctx.mute) T.talk(talk().map(plain), .8); } catch (e) { /* 忽略 */ } });
      p.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); set(() => { L.a[i] = +b.dataset.c; }); }));
      p.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); const [k, id] = b.dataset.s.split('|'); set(() => { L.a[i][+k] = id; }); }));
      p.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); const k = +b.dataset.o; set(() => { const w = L.a[i].indexOf(k); if (w >= 0) L.a[i].splice(w); else L.a[i].push(k); }); }));
      p.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => move(+b.dataset.u * 4)));
      p.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => move(+b.dataset.n)));
      const re = p.querySelector('#lxRe'); if (re) re.addEventListener('click', () => { ctx.snd('tap'); set(() => { L.a[i] = []; }); });
      p.querySelector('#lxPv').addEventListener('click', () => move(i - 1)); p.querySelector('#lxNx').addEventListener('click', () => { if (i < N - 1) move(i + 1); else send(); }); p.querySelector('#lxSend').addEventListener('click', send);
    }

    // ── 成績單：老師可以直接抄 ──
    const said = (q, a) => q.k === 'c' || q.k === 't' ? (a >= 0 ? opt(q, a) : '（沒有作答）') : q.k === 's' ? `分對 ${pts(q, a)} 張` : a.length ? a.map(k => q.items[k]).join(' → ') : '（沒有作答）';
    const right = q => q.k === 'c' || q.k === 't' ? opt(q, 0) : q.k === 's' ? q.bins.map(b => `${b[2]}：${q.items.filter(x => x[2] === b[0]).map(x => x[1]).join('、')}`).join('；') : q.items.join(' → ');
    function resultHtml(r) {
      const b = BS[r.f], lv = LV.find(x => r.score >= x[0]), cs = X.CATS.map(c => r.cats[c] || 0), weak = cs.map((s, u) => [s, u]).filter(x => x[0] < 15).sort((m, n) => m[0] - n[0]).slice(0, 2), ls = [].concat(...weak.map(w => T.lessons(b, X.UNITS[w[1]]).slice(0, 2)));
      const wrong = r.q.map((x, i) => x < P ? i : -1).filter(i => i >= 0 && r.A);
      return `<div class="lx"><div class="lx-box" style="border-color:#f0b429;background:#fffaf0"><div class="lx-score"><div><div class="w">${esc(r.who)}</div><div class="lx-note">圖書館點燈任務　${BN[b]}　${esc(r.d)}　用時 ${mmss(r.sec)}${r.how === 'time' ? '　時間到' : ''}</div><div class="w">${lv[1]} ${lv[2]}</div></div><div><span class="n">${r.score}</span> <b>分</b></div></div>
        ${r.stars ? `<p>認真做完，得到 ⭐×${r.stars}</p>` : ''}${EX() ? EX().html(r) : ''}</div>
        <div class="lx-box"><p>🏮 五個房間（每個房間 20 分）</p><div class="lx-bars">${cs.map((s, u) => `<div><span>${X.UNITS[u]}</span><span class="lx-bar"><i style="width:${s * 5}%"></i></span><span>${s} 分</span></div>`).join('')}</div>
        ${ls.length ? `<p style="margin-top:10px">想更厲害，可以再玩：</p><div class="lx-row">${ls.map(l => `<button class="btn btn-soft" data-ls="${l.id}">${l.ico} ${l.short}</button>`).join('')}</div>` : '<p style="margin-top:10px">每個房間都很亮！可以把學到的方法，用在下一次借書和查資料。</p>'}</div>
        <div class="lx-box"><p>${wrong.length ? `📖 再看一次這 ${wrong.length} 題` : '🎉 全部答對！'}</p>${wrong.map(i => { const q = Q(b, i); return `<div class="lx-rv"><p>第 ${i + 1} 題　${q.q}　<span class="lx-note">${r.q[i]}／${P} 分</span></p><p class="lx-note">你的答案：${said(q, r.A[i])}</p><p class="a">✅ ${right(q)}</p><p class="lx-note">${q.why}</p></div>`; }).join('')}</div>
        <div class="lx-row"><button class="btn btn-soft" id="lxQuit">← 回探險隊</button><button class="btn btn-soft" id="lxH2">這台裝置最近的成績</button></div><p class="lx-note">這是課堂用的小檢測，每個房間只有 4 題，結果只供參考。</p></div>`;
    }
    const histHtml = () => `<div class="lx"><h2 style="color:#8a4b00">這台裝置最近的成績</h2><div class="lx-box"><table class="lx-tb"><tr><th>日期</th><th>年級</th><th>班級座號</th><th>分數</th><th></th></tr>${hist().map((r, i) => `<tr><td>${esc(r.d)}</td><td>${BN[BS[r.f]]}</td><td>${esc(r.who)}</td><td><b>${r.score}</b></td><td><button class="btn btn-soft" data-r="${i}">打開</button></td></tr>`).reverse().join('')}</table></div><p class="lx-note">只記在這台裝置，不寫姓名，最多留 20 次。</p><button class="btn btn-soft" id="lxQuit">← 回探險隊</button></div>`;
    function render() {
      const p = ctx.pane; if (!p) return; inject();
      if (view === 'exam' && E) { draw(); return; }
      if (view === 'exam' || view === 'intro') { const L = live(); if (L) { go(L); return; } if (view === 'exam') view = 'intro'; }
      p.innerHTML = `<div class="card-box">${view === 'result' && res ? resultHtml(res) : view === 'hist' ? histHtml() : introHtml()}</div>`;
      try { if (p.getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
      const q = s => p.querySelector(s);
      q('#lxQuit').addEventListener('click', () => ctx.back());
      const h2 = q('#lxH2'); if (h2) h2.addEventListener('click', () => { view = 'hist'; render(); });
      p.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { res = hist()[+b.dataset.r]; view = 'result'; render(); }));
      p.querySelectorAll('[data-ls]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); T.play(b.dataset.ls); }));
      if (view !== 'intro') return;
      p.querySelector('.lq-v').addEventListener('click', () => { try { if (!ctx.mute) T.talk(U().hi.map(plain), .8); } catch (e) { /* 忽略 */ } });
      q('.lx-who').addEventListener('input', () => { q('#lxErr').textContent = ''; });
      q('#lxGo').addEventListener('click', () => { const v = { g: +q('#lxG').value, c: +q('#lxC').value, s: +q('#lxS').value, n: q('#lxN').value.replace(/\s+/g, ' ').trim() }, m = RX().missing(v); if (m.length) { q('#lxErr').textContent = `還沒填：${m.join('、')}`; return; } ctx.snd('tap'); begin(RX().makeWho(v)); });
    }
    const pause = () => { if (E) { spend(); wr(LIVE, E.L); stop(); view = 'intro'; } const a = document.getElementById('lxAsk'); if (a) a.remove(); };
    // 自動檢查
    function errs(e) {
      const ids = s => new Set(s).size;
      BS.forEach(b => { const L = X[b].qs; if (L.length !== N) e.push(BN[b] + '檢測題數'); L.forEach((q, i) => { const bad = m => e.push(`${BN[b]}檢測第 ${i + 1} 題 ${m}`);
        if (!q.q || !q.why) bad('少說明');
        if (q.k === 'c' && (q.ch.length !== 3 || ids(q.ch) !== 3)) bad('選項'); else if (q.k === 't' && (q.cells.length !== 4 || ids(q.cells.map(c => c[1])) !== 4)) bad('地方');
        else if (q.k === 's' && (q.items.length !== P || q.items.some(x => !q.bins.some(y => y[0] === x[2])) || q.bins.some(y => !q.items.some(x => x[2] === y[0])))) bad('分類'); else if (q.k === 'o' && (q.items.length !== P || ids(q.items) !== P)) bad('順序');
        if (!/^[ctso]$/.test(q.k)) bad('題型'); if (q.pic && /^[a-z]/.test(q.pic) && !art[q.pic]) bad('圖'); });
      if (calc(b, best(b)).score !== 100) e.push(BN[b] + '檢測全對不是 100 分'); });
    }
    const best = b => X[b].qs.map(q => /[ct]/.test(q.k) ? 0 : q.k === 's' ? q.items.map(x => x[2]) : [0, 1, 2, 3, 4]);
    const api = { attach(c) { ctx = c; }, tile, open, render, isPlaying: () => view === 'exam' && !!E, hide: pause, leave: pause, _t: { errs, best, calc, live, record, begin: (b, w) => { band = b; begin(w); }, exam: () => E, finish, move, send, view: () => view, res: () => res, LIVE, HIST, hist } };
    return api;
  };
})();
