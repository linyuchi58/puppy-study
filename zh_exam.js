// 《汪汪小精靈 學習小伙伴》📚 閱讀島：📝 30 分鐘閱讀評量（試卷在 zh_exam_data.js）
// 作答時沒有朗讀、沒有提示；可以回頭看文章、可以改答案、可以跳題。計時從按「開始」算起，離開畫面時間照樣走，時間內回來可以接著做，時間到自動交卷。
// 紀錄放在 state.rdx.exam：hist（每次評量一筆，欄位和小畫家檢定一樣，多了 f＝第幾卷、a＝每題選了哪一個：0 是對的，1～3 是錯的選項，-1 沒作答）、live（作答中）、who（班級座號姓名）。
// 這是課堂用的教學評量，不是標準化測驗，所以成績單不寫「相當於幾年級」，也不排名。
(function () {
  'use strict';
  const X = window.PUPPY_READ_EXAM; if (!X) return;
  const { SKILL, PAPERS, KEYS, LAY, PTS, qs, MIN } = X, N = LAY.length, SEC = MIN * 60;
  const PART = [[0, 4, '一、詞語和句子'], [4, 11, '二、故事'], [11, 18, '三、說明和表格']];
    const HOW = { submit: '自己交卷', time: '時間到', leave: '沒做完就交卷' };

  const CSS = `
.rx-tile{background:#eef4ff;border:2px solid #b6ccf5;border-radius:18px;padding:12px 14px;margin:0 0 14px;text-align:left;color:#20304f}
.rx-tile h3{margin:0 0 6px;font-size:1.2rem;color:#1d4a9e}.rx-tile p{margin:0 0 8px;font-weight:700;line-height:1.6}
.rx-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.rx-box{max-width:860px;margin:0 auto;text-align:left;line-height:1.75;color:#20304f}
.rx-box h2,.rx-box h3{color:#1d4a9e}.rx-card{background:#fff;border:2px solid #cfdcf5;border-radius:18px;padding:12px 16px;margin:0 0 12px}
.rx-card ul{margin:4px 0;padding-left:1.3em;font-weight:700}
.rx-who{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-weight:800}.rx-who select,.rx-who input{font:inherit;min-height:44px;border:2px solid #b6ccf5;border-radius:10px;padding:2px 8px;background:#fff;color:#20304f}.rx-who input{width:9em}
.rx-err{color:#b02a1a;font-weight:800;min-height:1.6em}
.rx-top{background:#fff;border:2px solid #cfdcf5;border-radius:16px;padding:8px 12px;margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;color:#20304f}
.rx-time{font-weight:900;font-size:1.3rem;font-variant-numeric:tabular-nums;white-space:nowrap}.rx-time.low{color:#b02a1a}
.rx-nos{display:flex;flex-wrap:wrap;gap:4px;flex:1;min-width:240px}
.rx-nos button{font:800 1rem/1 inherit;font-family:inherit;min-width:32px;height:38px;border-radius:10px;border:2px solid #9fb6e0;background:#fff;color:#20304f;cursor:pointer;padding:0 4px}
.rx-nos button.done{background:#dbe7ff}.rx-nos button.on{background:#1d4a9e;border-color:#1d4a9e;color:#fff}.rx-nos button.flag{border-color:#e8590c;box-shadow:0 0 0 2px #ffc078}
.rx-nos i{width:3px}.rx-t2{display:none;float:right}
.rx .rd-art{max-height:calc(100vh - 210px);min-height:240px;overflow:auto;-webkit-overflow-scrolling:touch}
.rx .rd-ch button{font:inherit;font-weight:700;text-align:left;min-height:52px;border:2px solid #b6ccf5;border-radius:14px;background:#fff;color:#20304f;padding:8px 12px;cursor:pointer;line-height:1.5}
.rx .rd-ch button.sel{border-color:#1d4a9e;background:#dbe7ff;box-shadow:0 0 0 2px #1d4a9e inset}
.rx-nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;justify-content:space-between}
.rx-sk{display:grid;gap:8px;margin:6px 0}.rx-sk>div{display:grid;grid-template-columns:minmax(8.5em,auto) 1fr minmax(7em,auto);gap:10px;align-items:center;font-weight:800}
.rx-bar{height:16px;border-radius:8px;background:#e6ebf5;overflow:hidden}.rx-bar i{display:block;height:100%;background:#1d4a9e;border-radius:8px}
.rx-big{font-size:2.6rem;font-weight:900;color:#1d4a9e;line-height:1.1}.rx-note{font-size:.95rem;font-weight:700;color:#4a5875}
.rx-tb{width:100%;border-collapse:collapse;font-weight:700}.rx-tb td,.rx-tb th{border-bottom:1px solid #cfdcf5;padding:6px 8px;text-align:left}
.rx-ask{position:fixed;inset:0;z-index:99999;background:rgba(20,30,50,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.rx-ask>div{background:#fff;color:#20304f;border-radius:20px;padding:18px 20px;max-width:440px;font-size:1.15rem;font-weight:800;line-height:1.7;text-align:left}
@media (max-width:900px){.rx .rd-art{max-height:44vh;min-height:0}.rx-t2{display:inline}}
@media (max-width:700px){.rx-nos{order:9;flex:1 0 100%}.rx-nos i{display:none}.rx-top{justify-content:space-between}.rx-nos button{min-width:30px;height:34px}}
@media (max-width:560px){.rx-sk>div{grid-template-columns:1fr auto}.rx-bar{grid-column:1/-1;grid-row:2}}`;

  window.PUPPY_READ_EXAMS = function (T) {
    const { css, artHtml } = T;
    let ctx = null, view = 'intro', paper = 'midA', E = null, res = null, marks = {};
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const H = () => ctx.host(), z2 = n => String(n).padStart(2, '0');
    const mmss = s => `${Math.floor(s / 60)}:${z2(Math.floor(s % 60))}`;
    function data() {
      const st = H().getState();
      if (!st.rdx || typeof st.rdx !== 'object' || Array.isArray(st.rdx)) st.rdx = {};
      if (!st.rdx.exam || typeof st.rdx.exam !== 'object' || Array.isArray(st.rdx.exam)) st.rdx.exam = {};
      const e = st.rdx.exam; if (!Array.isArray(e.hist)) e.hist = [];
      if (!e.star || typeof e.star !== 'object' || Array.isArray(e.star)) e.star = {};
      return e;
    }
    const save = () => H().save();
    function inject() {
      [[css.id, css.text], ['rxCss', CSS]].forEach(([id, t]) => { if (!document.getElementById(id)) { const s = document.createElement('style'); s.id = id; s.textContent = t; document.head.appendChild(s); } });
    }
    // 用自己畫的視窗：瀏覽器內建的確認視窗會讓網頁離開全螢幕
    function ask(msg, yes, ok, no) {
      const old = document.getElementById('rxAsk'); if (old) old.remove();
      const d = document.createElement('div'); d.id = 'rxAsk'; d.className = 'rx-ask';
      d.innerHTML = `<div role="alertdialog" aria-modal="true">${msg}<div class="rx-row" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-soft" data-a="n">${no || '取消'}</button><button class="btn btn-orange" data-a="y">${ok || '確定'}</button></div></div>`;
      const key = ev => { if (!d.isConnected) { document.removeEventListener('keydown', key, true); return; } if (ev.key === 'Escape') { ev.preventDefault(); close(false); } ev.stopPropagation(); };
      const close = y => { d.remove(); document.removeEventListener('keydown', key, true); if (y) yes(); };
      d.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) close(b.dataset.a === 'y'); });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(d); d.querySelector('[data-a="n"]').focus();
    }

    // ── 班級、座號、姓名（和小畫家檢定同一種寫法：5年3班12號 王小明） ──
    function parseWho(w) {
      const m = /^\s*([1-6])\s*年\s*(\d{1,2})\s*班\s*(?:(\d{1,2})\s*號)?\s*(.*)$/.exec(String(w || ''));
      return m && +m[2] >= 1 && +m[2] <= 20 ? { g: +m[1], c: +m[2], s: +m[3] >= 1 && +m[3] <= 45 ? +m[3] : 0, n: m[4].trim() } : { g: 0, c: 0, s: 0, n: '' };
    }
    const makeWho = v => `${v.g}年${v.c}班${v.s}號 ${v.n}`.slice(0, 20);
    const missing = v => [[v.g >= 1 && v.g <= 6, '年級'], [v.c >= 1 && v.c <= 20, '班級'], [v.s >= 1 && v.s <= 45, '座號'], [/[^\d\s\p{P}\p{S}]/u.test(v.n), '姓名']].filter(x => !x[0]).map(x => x[1]);
    const EX = () => window.PuppyExams, guest = () => !!EX() && !EX().signedIn(), show = w => EX() ? EX().showWho(w) : String(w || '');
    // 沒登入：電腦可能是大家共用的，不帶出上一位的名字，歷次紀錄也只顯示班級座號
    function whoNow() { if (guest()) return ''; const st = H().getState(); return data().who || (st.paintc && st.paintc.exam && st.paintc.exam.who) || ''; }

    // ── 計分 ──
    const score = a => a.reduce((s, x, i) => s + (x === 0 ? PTS[i] : 0), 0);
    function skills(a) { const o = {}; Object.keys(SKILL).forEach(k => { o[k] = [0, 0]; }); LAY.forEach((k, i) => { o[k][1]++; if (a[i] === 0) o[k][0]++; }); return o; }
    // 選項的順序：每次評量、每一題都不一樣，但是同一次評量固定（回頭看時不會跳來跳去）
    function order(t0, i) { let h = (t0 % 1000003) * 31 + i * 7919 + 17; const o = [0, 1, 2, 3]; for (let k = 3; k > 0; k--) { h = (h * 48271 + 11) % 2147483647; const j = h % (k + 1); [o[k], o[j]] = [o[j], o[k]]; } return o; }

    function record(L, how, at) {
      const e = data(), a = L.a.map(x => x >= 0 && x <= 3 ? x : -1), d = new Date(at), s = skills(a), cats = {};
      LAY.forEach((k, i) => { cats[k] = (cats[k] || 0) + (a[i] === 0 ? PTS[i] : 0); });
      const rec = {
        d: `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())} ${z2(d.getHours())}:${z2(d.getMinutes())}`, score: score(a), sec: Math.max(0, Math.min(SEC, Math.round((at - L.t0) / 1000))), cats,
        ok: a.filter(x => x === 0).length, n: N, stars: 0, how, q: a.map((x, i) => x === 0 ? PTS[i] : 0), qt: L.qt.map(Math.round), qk: a.map((x, i) => x < 0 ? i : -1).filter(i => i >= 0),
        qv: X.VER, who: String(L.who || '').slice(0, 20), f: KEYS.indexOf(L.p), a
      };
      // 星星只看有沒有認真做完，不看分數：每一卷第一次全部作答就有 5 顆
      if (!e.star[L.p] && !rec.qk.length) { e.star[L.p] = 1; rec.stars = 5; }
      try { if (EX()) EX().submit('read', rec); } catch (x) { /* 送不出去時，成績還在學生進度裡 */ }
      e.hist.push(rec); e.hist = e.hist.slice(-30); e.liveDone = Math.max(+e.liveDone || 0, L.t0); delete e.live; save();
      if (rec.stars) H().award(0, rec.stars, 'puzzle', `閱讀評量${PAPERS[L.p].name}做完了`, `國語教室／閱讀島／閱讀評量／${PAPERS[L.p].name}`);
      if (!rec.qk.length) try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('zhex:' + L.p, `閱讀評量${PAPERS[L.p].name}`, { gr: 5 }); } catch (x) { /* 忽略 */ }   // v3.157.0：⏰ 也算學習，加益智遊戲時間
      return Object.assign({ skill: s }, rec);
    }
    // 有作答到一半的卷子：時間已經過了就補交；還有時間就讓學生接著做
    function live() {
      const e = data(), L = e.live; if (!L) return null;
      if (!PAPERS[L.p] || !Array.isArray(L.a) || L.a.length !== N || !(+L.t0 > (+e.liveDone || 0))) { delete e.live; save(); return null; }
      if (E && E.L.t0 === L.t0) return L;
      if (Date.now() >= L.t0 + SEC * 1000) { record(L, 'time', L.t0 + SEC * 1000); return null; }
      return L;
    }

    // ── 進入點：閱讀島選單上的一塊 ──
    function tile(el, band) {
      inject();
      const L = live(), ks = KEYS.filter(k => PAPERS[k].b === band), h = data().hist;
      if (L) {
        el.innerHTML = `<div class="rx-tile"><h3>📝 閱讀評量還沒做完</h3><p>${esc(show(L.who))}　${PAPERS[L.p].name}，還剩 ${mmss((L.t0 + SEC * 1000 - Date.now()) / 1000)}</p><div class="rx-row"><button class="btn btn-orange" id="rxBack">接著做 ▶</button><button class="btn btn-soft" id="rxNot">這不是我的，幫忙交卷</button></div></div>`;
        el.querySelector('#rxBack').addEventListener('click', () => { ctx.snd('tap'); go(L); });
        el.querySelector('#rxNot').addEventListener('click', () => ask('交卷以後就不能再改答案了。', () => { const l = live(); if (l) record(l, 'leave', Date.now()); tile(el, band); }, '交卷', '先不要'));
        return;
      }
      el.innerHTML = ks.length ? `<div class="rx-tile"><h3>📝 30 分鐘閱讀評量</h3><p>18 題，讀兩篇新文章。做完會告訴你哪裡讀得好、下一步練什麼。</p><div class="rx-row">${ks.map(k => { const n = h.filter(r => KEYS[r.f] === k).length; return `<button class="btn btn-orange" data-rx="${k}">${PAPERS[k].name}${n ? `（做過 ${n} 次）` : ''}</button>`; }).join('')}${h.length ? '<button class="btn btn-soft" id="rxHist">以前的成績單</button>' : ''}</div></div>` : '';
      el.querySelectorAll('[data-rx]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); paper = b.dataset.rx; view = 'intro'; res = null; ctx.enter(api); render(); }));
      const hb = el.querySelector('#rxHist'); if (hb) hb.addEventListener('click', () => { ctx.snd('tap'); view = 'hist'; ctx.enter(api); render(); });
    }

    function introHtml() {
      const P = PAPERS[paper], w = parseWho(whoNow()), sel = (id, l, max, v) => `<label><select id="${id}" aria-label="${l}"><option value="">選${l}</option>${Array.from({ length: max }, (_, i) => `<option${v === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> ${{ 年級: '年', 班級: '班', 座號: '號' }[l]}</label>`;
      return `<div class="rx-box"><h2>📝 閱讀評量　${P.name}</h2><div class="rx-card"><ul>
        <li>時間 ${MIN} 分鐘，一共 ${N} 題。時間到會自動交卷。</li>
        <li>先做詞語和句子（大約 3 分鐘），再讀兩篇文章（每篇大約 12 分鐘），最後留一點時間檢查。</li>
        <li>答題時<b>可以回頭看文章</b>，也可以改答案。不會的先跳過，點題號就能回來。</li>
        <li>沒有朗讀，也沒有提示。不會的可以猜，答錯不會扣分。</li>
        <li>不小心關掉網頁，在時間內回到閱讀島，可以接著做。</li></ul></div>
        <div class="rx-card"><b>先練習一次（不算分）</b><div class="rd-q" style="margin-top:6px">「小狗搖著尾巴跑過來。」是誰跑過來？<div class="rd-ch" id="rxTry"><button class="lk-c">小貓</button><button class="lk-c" data-y="1">小狗</button></div></div><div id="rxTryMsg" aria-live="polite" class="rx-note">點一個答案。點了以後還可以改。</div></div>
        <div class="rx-card"><b>填好班級、座號、姓名才能開始（會寫在成績單上）</b><div class="rx-who" style="margin-top:8px">${sel('rxG', '年級', 6, w.g)}${sel('rxC', '班級', 20, w.c)}${sel('rxS', '座號', 45, w.s)}<label>姓名 <input id="rxN" maxlength="10" autocomplete="off" value="${esc(w.n)}"></label></div><div class="rx-err" id="rxErr" aria-live="polite"></div>${guest() ? EX().note() : ''}</div>
        <div class="rx-row"><button class="btn btn-soft" id="rxQuit">← 回閱讀島</button><button class="btn btn-orange" id="rxGo">開始評量，計時 ${MIN} 分鐘 ▶</button></div></div>`;
    }
    function bindIntro(p) {
      const q = id => p.querySelector('#' + id);
      q('rxTry').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ctx.snd('tap'); q('rxTry').querySelectorAll('button').forEach(x => { x.classList.toggle('sel', x === b); x.style.background = x === b ? '#dbe7ff' : ''; }); q('rxTryMsg').textContent = b.dataset.y ? '對，就是這樣作答。填好下面的資料就可以開始。' : '再看一次句子，改點另一個答案。'; });
      p.querySelector('.rx-who').addEventListener('input', () => { q('rxErr').textContent = ''; });
      q('rxQuit').addEventListener('click', () => ctx.back());
      q('rxGo').addEventListener('click', () => {
        const v = { g: +q('rxG').value, c: +q('rxC').value, s: +q('rxS').value, n: q('rxN').value.replace(/\s+/g, ' ').trim() }, m = missing(v);
        if (m.length) { q('rxErr').textContent = `還沒填：${m.join('、')}`; return; }
        const nw = makeWho(v), old = whoNow(), start = () => { if (!guest()) data().who = nw; begin(nw); };
        if (old && old.replace(/\s/g, '') !== nw.replace(/\s/g, '')) ask(`上次填的是「${esc(old)}」，這次是「${esc(nw)}」。這樣對嗎？`, start, '對，開始評量', '我再看一下'); else start();
      });
    }

    // ── 作答 ──
    function begin(who) { const e = data(); e.live = { t0: Date.now(), p: paper, who, a: LAY.map(() => -1), qt: LAY.map(() => 0), fl: [], i: 0 }; save(); try { if (EX()) EX().readIp(); } catch (x) { /* 忽略 */ } go(e.live); }
    function go(L) { stop(); paper = L.p; marks = {}; E = { L, tick: 0, at: Date.now(), part: -1 }; view = 'exam'; ctx.enter(api); render(); E.tick = setInterval(tick, 500); }
    function stop() { if (E) { clearInterval(E.tick); E = null; } }
    const left = () => Math.max(0, (E.L.t0 + SEC * 1000 - Date.now()) / 1000);
    function spend() { const n = Date.now(); E.L.qt[E.L.i] = Math.min(SEC, (E.L.qt[E.L.i] || 0) + (n - E.at) / 1000); E.at = n; }
    function tick() {
      if (!E) return;
      // 同步進來的存檔會換掉整份狀態，作答內容以正在考的這一份為準
      const e = data(); if (e.live !== E.L && !(+e.liveDone >= E.L.t0)) e.live = E.L;
      const s = left(); if (s <= 0) { finish('time'); return; }
      if (ctx.pane) ctx.pane.querySelectorAll('.rx-time').forEach(t => { t.textContent = '⏰ ' + mmss(s); t.classList.toggle('low', s < 180); });
    }
    function finish(how) { if (!E) return; spend(); const L = E.L, at = Math.min(Date.now(), L.t0 + SEC * 1000); stop(); const old = document.getElementById('rxAsk'); if (old) old.remove(); res = record(L, how, at); view = 'result'; render(); }
    const partOf = i => PART.findIndex(p => i >= p[0] && i < p[1]);
    function draw(p) {
      const L = E.L, i = L.i, k = partOf(i), a = k ? PAPERS[L.p].parts[k - 1] : null;
      if (E.part !== k || !p.querySelector('.rx')) {
        E.part = k;
        p.innerHTML = `<div class="rx"><div class="rx-top"><span class="rx-time" id="rxTime" role="timer"></span><div class="rx-nos" id="rxNos" aria-label="題號"></div><button class="btn btn-soft" id="rxLeave">先離開</button><button class="btn btn-orange" id="rxSend">交卷</button></div>
          <div class="rd${a ? '' : ' solo'}">${a ? `<div class="rd-art" id="rxArt" tabindex="0">${artHtml(a, a.P.length, false)}</div>` : ''}<div id="rxSide"></div></div></div>`;
        const m = marks[k] = marks[k] || {}, art = p.querySelector('#rxArt');
        if (art) {
          const hit = s => { m[s.dataset.s] = !m[s.dataset.s]; s.classList.toggle('mk', m[s.dataset.s]); };
          art.querySelectorAll('.rd-s').forEach(s => s.classList.toggle('mk', !!m[s.dataset.s]));
          art.addEventListener('click', ev => { const s = ev.target.closest('.rd-s'); if (s) hit(s); });
          art.addEventListener('keydown', ev => { const s = ev.target.closest('.rd-s'); if (s && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); hit(s); } });
        }
        p.querySelector('#rxNos').addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (b) move(+b.dataset.n); });
        p.querySelector('#rxLeave').addEventListener('click', () => ask('時間會繼續走。時間內回到閱讀島，可以接著做。', () => ctx.back(), '先離開', '繼續作答'));
        p.querySelector('#rxSend').addEventListener('click', send);
        tick(); if (!E) return;
      }
      p.querySelector('#rxNos').innerHTML = LAY.map((_, n) => `${n && PART.some(x => x[0] === n) ? '<i></i>' : ''}<button data-n="${n}" class="${L.a[n] >= 0 ? 'done' : ''}${n === i ? ' on' : ''}${L.fl.includes(n) ? ' flag' : ''}" aria-label="第 ${n + 1} 題${L.a[n] >= 0 ? '，已作答' : '，還沒作答'}${L.fl.includes(n) ? '，要再檢查' : ''}"${n === i ? ' aria-current="true"' : ''}>${n + 1}</button>`).join('');
      const Q = qs(L.p)[i], o = order(L.t0, i), op = [Q[2]].concat(Q[3].map(x => x[0])), side = p.querySelector('#rxSide');
      side.innerHTML = `<div class="rd-q"><div class="rd-no">${PART[k][2]}　第 ${i + 1} 題<span class="rx-time rx-t2" aria-hidden="true">⏰ ${mmss(left())}</span></div><div>${Q[1]}</div><div class="rd-ch" role="radiogroup">${o.map((x, n) => `<button data-c="${x}" role="radio" aria-checked="${L.a[i] === x}" class="${L.a[i] === x ? 'sel' : ''}">${n + 1}. ${op[x]}</button>`).join('')}</div>
        <div class="rx-nav"><button class="btn btn-soft" id="rxPv"${i ? '' : ' disabled'}>◀ 上一題</button><button class="btn btn-soft" id="rxFl" aria-pressed="${L.fl.includes(i)}">${L.fl.includes(i) ? '🔖 取消記號' : '🔖 等一下再檢查'}</button>${i < N - 1 ? '<button class="btn btn-orange" id="rxNx">下一題 ▶</button>' : '<button class="btn btn-orange" id="rxEnd">做完了，檢查一下</button>'}</div></div>`;
      side.querySelector('.rd-ch').addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (!b || !E) return; ctx.snd('tap'); L.a[i] = +b.dataset.c; spend(); keep(); draw(p); });
      side.querySelector('#rxPv').addEventListener('click', () => move(i - 1));
      side.querySelector('#rxFl').addEventListener('click', () => { L.fl = L.fl.includes(i) ? L.fl.filter(x => x !== i) : L.fl.concat(i); keep(); draw(p); });
      const nx = side.querySelector('#rxNx'), en = side.querySelector('#rxEnd'); if (nx) nx.addEventListener('click', () => move(i + 1)); if (en) en.addEventListener('click', send);
    }
    function keep() { const e = data(); e.live = E.L; save(); }
    function move(n) { if (!E || n < 0 || n >= N) return; spend(); E.L.i = n; keep(); ctx.snd('tap'); draw(ctx.pane); }
    function send() {
      if (!E) return; const L = E.L, no = L.a.map((x, i) => x < 0 ? i + 1 : 0).filter(Boolean), fl = L.fl.map(x => x + 1).sort((a, b) => a - b), s = left();
      const go1 = no[0] || fl[0];
      ask(`${no.length ? `第 ${no.join('、')} 題還沒作答。<br>` : '每一題都作答了。<br>'}${fl.length ? `第 ${fl.join('、')} 題你做了記號。<br>` : ''}還有 ${mmss(s)}，${no.length || fl.length ? '要先回去看看嗎？' : '可以再檢查一次。'}交卷以後就不能改了。`, () => finish('submit'), '確定交卷', '回去檢查');
      const b = document.querySelector('#rxAsk [data-a="n"]'); if (b && go1) b.addEventListener('click', () => move(go1 - 1));
    }

    // ── 成績單 ──
    function resultHtml(r) {
      const s = r.skill || skills(r.a), P = PAPERS[KEYS[r.f]], ks = Object.keys(SKILL), rate = k => s[k][0] / s[k][1];
      const good = ks.filter(k => rate(k) >= .75), weak = ks.filter(k => rate(k) < .75).sort((a, b) => rate(a) - rate(b)).slice(0, 2), isl = T.ISL;
      const wr = r.a.map((x, i) => x !== 0 ? i + 1 : 0).filter(Boolean);
      return `<div class="rx-box"><h2>📝 閱讀評量成績單</h2><div class="rx-card"><div class="rx-row" style="justify-content:space-between"><div><b>${esc(r === res && r.skill ? r.who : show(r.who))}</b><div class="rx-note">${P.name}　${esc(r.d)}　用時 ${mmss(r.sec)}　${HOW[r.how] || ''}</div></div><div><span class="rx-big">${r.score}</span> 分　<b>答對 ${r.ok}／${r.n} 題</b></div></div></div>
        <div class="rx-card"><h3>五種閱讀能力</h3><div class="rx-sk">${ks.map(k => `<div><span>${SKILL[k][1]} ${SKILL[k][0]}</span><span class="rx-bar"><i style="width:${Math.round(rate(k) * 100)}%"></i></span><span>答對 ${s[k][0]}／${s[k][1]} 題</span></div>`).join('')}</div></div>
        <div class="rx-card"><h3>做得好的地方</h3><p>${good.length ? `「${good.map(k => SKILL[k][0]).join('」「')}」讀得很穩，繼續保持。` : r.qk.length > 4 ? '這次還有幾題沒寫到。下次先跳過不會的，把每一題都看一遍。' : '你把兩篇新文章都讀完了，這很不容易。接下來一次練一種能力就好。'}</p>
        <h3>下一步</h3>${weak.length ? `<p>先練「${weak.map(k => SKILL[k][0]).join('」和「')}」：</p><div class="rx-row">${[].concat(...weak.map(k => SKILL[k][2])).slice(0, 3).map(i => `<button class="btn btn-orange" data-isl="${i}">去${isl[i][0]}</button>`).join('')}</div>` : `<p>可以到閱讀島挑戰魔王長文${P.b === 'high' ? '' : '，或是試試高年級的關卡'}。</p>`}
        <p class="rx-note">${wr.length ? `沒有答對的是第 ${wr.join('、')} 題，老師會和大家一起討論。` : '全部答對！'}${r.stars ? `　認真做完，得到 ⭐×${r.stars}` : ''}</p></div>
        ${EX() ? EX().html(r) : ''}<p class="rx-note">這是課堂用的練習評量，每種能力只有幾題，結果只供參考，不代表你的程度，也不和別人比。</p>
        <div class="rx-row"><button class="btn btn-soft" id="rxQuit">← 回閱讀島</button><button class="btn btn-soft" id="rxH2">以前的成績單</button></div></div>`;
    }
    function histHtml() {
      const h = data().hist;
      return `<div class="rx-box"><h2>以前的成績單</h2><div class="rx-card"><table class="rx-tb"><tr><th>日期</th><th>試卷</th><th>姓名</th><th>分數</th><th></th></tr>${h.map((r, i) => PAPERS[KEYS[r.f]] ? `<tr><td>${esc(r.d)}</td><td>${PAPERS[KEYS[r.f]].name}</td><td>${esc(show(r.who))}</td><td>${r.score}</td><td><button class="btn btn-soft" data-r="${i}">打開</button></td></tr>` : '').reverse().join('')}</table></div><button class="btn btn-soft" id="rxQuit">← 回閱讀島</button></div>`;
    }

    function render() {
      const p = ctx.pane; if (!p) return; inject();
      if (view === 'exam' && E) { E.part = -1; draw(p); return; }
      if (view === 'intro') { const L = live(); if (L) { go(L); return; } }   // 切到別的分頁再回來：接著做
      p.innerHTML = `<div class="card-box">${view === 'result' && res ? resultHtml(res) : view === 'hist' ? histHtml() : introHtml()}</div>`;
      try { if (p.getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
      if (view === 'intro') { bindIntro(p); return; }
      p.querySelector('#rxQuit').addEventListener('click', () => ctx.back());
      const h2 = p.querySelector('#rxH2'); if (h2) h2.addEventListener('click', () => { view = 'hist'; render(); });
      p.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { res = data().hist[+b.dataset.r]; view = 'result'; render(); }));
      p.querySelectorAll('[data-isl]').forEach(b => b.addEventListener('click', () => { const bd = PAPERS[KEYS[res.f]].b; ctx.snd('tap'); T.setBand(bd); ctx.back(); const d = document.querySelector(`.rd-isl[data-isl="${b.dataset.isl}"]`); if (d) { document.querySelectorAll('.rd-isl').forEach(x => { x.open = x === d; }); try { d.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ } } }));
    }
    const pause = () => { if (E) { spend(); keep(); stop(); view = 'intro'; } const a = document.getElementById('rxAsk'); if (a) a.remove(); };
    // 自動檢查：每一卷 18 題、四個選項不重複、能力的順序和配分一樣、合計 100 分
    function errs() {
      const e = []; if (PTS.reduce((a, b) => a + b, 0) !== 100) e.push('評量配分不是 100');
      KEYS.forEach(k => { const Q = qs(k); if (Q.map(q => q[0]).join('') !== LAY.join('')) e.push(k + ' 能力順序'); Q.forEach((q, i) => { const o = [q[2]].concat(q[3].map(x => x[0])); if (q[3].length !== 3 || new Set(o).size !== 4 || !q[4]) e.push(`${k} 第${i + 1}題`); }); PAPERS[k].parts.forEach(p => { if (p.tb && p.tb.rows.some(r => r.length !== p.tb.head.length)) e.push(k + ' 表格'); }); });
      return e;
    }
    const api = {
      attach(c) { ctx = c; setTimeout(() => { try { live(); } catch (e) { /* 忽略 */ } }, 4000); }, tile, render, isPlaying: () => view === 'exam' && !!E, hide: pause, leave: pause,
      _t: { begin(p, who) { paper = p; begin(who); }, exam: () => E, live, record, finish, move, data, errs, order, score, skills, parseWho, makeWho, missing, view: () => view, res: () => res, tick }
    };
    return api;
  };
})();
