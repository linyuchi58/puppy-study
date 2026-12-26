// 《汪汪小精靈 學習小伙伴》棋類共用框架（v3.98.0，西洋棋 chess.js、黑白棋 reversi.js 共用）
// 每一種棋只要寫「規則、教室關卡、畫法、狗狗怎麼想」，其他都在這裡：
//   第 1 步 📘 規則教室 → 第 2 步 🎯 技巧教室 → 第 3 步 🏁 練習賽 → 第 4 步 🐶 跟狗狗正式比賽；另外可以 👫 兩個人下
//   ・教室每一關都由 solve() 驗算「步數內一定過得了」（有對手會回手的關卡，要對手怎麼走都過得了）
//   ・💡 提示也是用 solve() 算，所以提示一定對
// PuppyBoardKit.make(S)：S 的內容看 chess.js 最下面。
(function () {
  'use strict';
  const UNDO_MAX = 3;

  function make(S) {
    const P = S.id;                                   // 代號開頭，例如 cs、rv
    const PARTS = S.PARTS;                            // [{ key, ico, name, lv, lessons, sub }]
    const BY_ID = {};
    S.PRACTICE.forEach(l => { l.prac = true; });
    S.LEVELS.concat(S.PRACTICE).forEach(l => { BY_ID[l.id] = l; });
    let ctx = null;
    let g = null;   // { mode:'tut'|'ai'|'two', lv, part, ln, st, hist:[{st,m}], sel, hint, used, undo, over, started, result, thinking, seen{} }

    // ── 教室進度（記在這台裝置；星星只給第一次，看帳號的紀錄）──
    const KEY = 'puppy_' + P + '_tut';
    function doneMap() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
    function doneList(pt) { const a = doneMap()[pt.key]; return Array.isArray(a) ? a.filter(i => i >= 0 && i < pt.lessons.length) : []; }
    function setDone(pt, i) { try { const o = doneMap(), a = doneList(pt); if (a.indexOf(i) < 0) a.push(i); o[pt.key] = a; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 忽略 */ } }
    function nextOf(pt) { const d = doneList(pt); for (let i = 0; i < pt.lessons.length; i++) if (d.indexOf(i) < 0) return i; return 0; }

    // ── 教室關卡：找一條一定過關的路，回傳第一步（沒有就 null）──
    function solve(st, L, left) {
      const ms = S.moves(st), later = [];
      for (const m of ms) { const s2 = S.play(st, m); if (S.lessonOk(s2, L, m, st)) return m; later.push([m, s2]); }
      if (left <= 1) return null;
      if (!L.foe) return solveFree(st, L, left);
      for (const [m, s2] of later) {
        if (S.over(s2)) continue;
        if (s2.turn === 1) { if (solve(s2, L, left - 1)) return m; continue; }   // 對手被跳過（黑白棋）
        const rs = S.moves(s2);
        if (rs.length && rs.every(r => { const s3 = S.play(s2, r); return !S.over(s3) && s3.turn === 1 && solve(s3, L, left - 1); })) return m;
      }
      return null;
    }
    // 對手不動的關卡：一層一層找最短的路
    function solveFree(st, L, left) {
      let layer = [[st, null]]; const seen = new Set();
      for (let d = 0; d < left; d++) {
        const nx = [];
        for (const [s, first] of layer) for (const m of S.moves(s)) {
          const s2 = S.play(s, m);
          if (S.lessonOk(s2, L, m, s)) return first || m;
          const s3 = S.skip(s2), k = S.key(s3);
          if (!seen.has(k)) { seen.add(k); nx.push([s3, first || m]); }
        }
        layer = nx;
      }
      return null;
    }

    function start(mode, id, part, ln) {
      const lv = id ? BY_ID[id] : null, pt = part != null ? PARTS[part] : null;
      const st = mode === 'tut' ? S.lessonInit(pt.lessons[ln]) : S.init(lv);
      g = { mode, lv, part, ln: ln || 0, st, hist: [], sel: -1, hint: null, used: 0, undo: 0, over: false, started: 0, result: null, thinking: false, seen: {}, slips: 0 };
      g.seen[S.key(st)] = 1;
      ctx.enter(api, lv && lv.id, mode === 'tut');
      render();
    }
    const lesson = () => (g && g.mode === 'tut' ? PARTS[g.part].lessons[g.ln] : null);

    // ── 首頁 ──
    function homeHtml() {
      const big = lv => {
        const w = ctx.wins(lv.id), left = ctx.dayLeft(lv);
        return `<button class="pz-level${w ? ' done' : ''}" data-bk="${lv.id}">
          <span class="pz-lv-top"><span class="pz-lv-name">🐶 跟狗狗下：${ctx.esc(lv.short)}</span></span>
          <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
          <span class="pz-lv-prize">贏了 ⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
          <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${w ? `｜贏過 ${w} 次` : ''}</span></button>`;
      };
      const prac = lv => { const w = ctx.wins(lv.id); return `<button class="pz-level ck-prac-card${w ? ' done' : ''}" data-bk="${lv.id}">
          <span class="pz-lv-top"><span class="pz-lv-name">🏁 ${ctx.esc(lv.short)}</span></span>
          <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
          <span class="pz-lv-prize">第一次贏 ⭐ ${lv.stars}</span>
          <span class="pz-lv-sub">${w ? `✅ 贏過 ${w} 次` : '還沒贏過'}</span></button>`; };
      const room = (pt, k) => {
        const d = doneList(pt), n = pt.lessons.length, all = d.length >= n;
        return `<h4 class="ck-step">${pt.ico} 第 ${k + 1} 步：${pt.name}${ctx.freeTag}</h4>
        <div class="bk-room">
          <button class="pz-level xq-tut-card${all ? ' done' : ''}" data-bkt="${k}">
            <span class="pz-lv-top"><span class="pz-lv-name">${pt.ico} ${all ? '再複習一次' : d.length ? `接著學第 ${nextOf(pt) + 1} 關` : '從這裡開始'}</span></span>
            <span class="pz-lv-sub">${pt.sub}</span>
            <span class="pz-lv-prize">全部學完 ⭐ ${pt.lv.stars}（第一次）</span>
            <span class="pz-lv-sub">${all ? '✅ 學完了' : `學會 ${d.length}／${n} 關`}</span></button>
          <div class="bk-chips">${pt.lessons.map((L, i) => `<button class="bk-chip${d.indexOf(i) >= 0 ? ' ok' : ''}" data-bkl="${k},${i}">${d.indexOf(i) >= 0 ? '✅' : i + 1 + '.'} ${ctx.esc(L.title)}</button>`).join('')}</div>
        </div>`;
      };
      const a = PARTS.length;
      return `<h3 class="pz-h3">${S.ico} ${S.name}</h3>
        <p class="section-sub" style="margin-top:0;">${S.intro}</p>
        ${ctx.freeNote}${PARTS.map(room).join('')}
        <h4 class="ck-step">🏁 第 ${a + 1} 步：練習賽（${S.pracNote}）</h4>
        <div class="pz-levels">${S.PRACTICE.map(prac).join('')}</div>
        <h4 class="ck-step">🐶 第 ${a + 2} 步：跟狗狗正式比賽</h4>
        <div class="pz-levels">${S.LEVELS.map(big).join('')}</div>
        <div class="pz-practice"><b>👫 跟同學下（同一台輪流下，沒有獎勵）：</b><button class="btn btn-soft" data-bk2="1">開始</button></div>`;
    }

    // ── 下棋畫面 ──
    function titleText() {
      if (g.mode === 'tut') { const pt = PARTS[g.part]; return `${pt.ico} ${pt.name} ${g.ln + 1}／${pt.lessons.length}：${lesson().title}`; }
      if (g.lv) return g.lv.prac ? `🏁 ${g.lv.name}` : `${S.ico} 跟狗狗下${S.name}（${g.lv.short}）`;
      return `${S.ico} 兩個人下${S.name}`;
    }
    function playHtml() {
      const L = lesson();
      return `<div class="card-box pz-play bk-play ${P}-play">
        <div class="pz-top"><b class="pz-title">${titleText()}</b>${lesson() ? ctx.freeTag : ''}
          ${L ? (L.limit ? `<span class="pz-stat">第 <span id="bkN">0</span>／${L.limit} 步</span>` : '') : '<span class="pz-stat">第 <span id="bkN">0</span> 手</span>'}
          <button class="btn btn-soft pz-quit" id="bkQuit">🏠 回益智選單</button></div>
        ${L ? `<div class="ck-lesson"><span class="ck-lesson-dog">🐶</span><div>${L.text.map(t => `<p>${t}</p>`).join('')}</div></div>` : ''}
        <div class="pz-msg" id="bkMsg" aria-live="polite"></div>
        <div class="bk-info" id="bkInfo"></div>
        <div class="bk-wrap"><svg class="bk-board" id="bkBoard" viewBox="${S.viewBox}"></svg>
          <div class="xq-check" id="bkFlash"></div><div class="bk-pick" id="bkPick" hidden></div></div>
        <div class="pz-tools">
          ${L ? `${g.ln > 0 ? '<button class="btn btn-soft" id="bkPrev">◀ 上一關</button>' : ''}${L.info ? '<button class="btn btn-orange" id="bkNext">我知道了 ▶</button>' : '<button class="btn btn-soft" id="bkRetry">🔁 再試一次</button><button class="btn btn-soft" id="bkHint">💡 提示</button>'}`
        : `<button class="btn btn-soft" id="bkUndo">↶ 悔棋${g.lv ? `（剩 <span id="bkUndoN">${UNDO_MAX}</span> 次）` : ''}</button>
          <button class="btn btn-soft" id="bkHint">💡 教我一步</button><button class="btn btn-soft" id="bkNew">🔁 重新開始</button>`}
          ${S.toolHtml ? S.toolHtml(g) : ''}
        </div>
        <div class="pz-result" id="bkResult" hidden></div></div>`;
    }
    const $ = sel => (ctx.pane ? ctx.pane.querySelector(sel) : null);
    function paint() {
      const svg = $('#bkBoard'); if (!svg || !g) return;
      svg.innerHTML = S.draw(g.st, { sel: g.sel, hint: g.hint, last: g.hist.length ? g.hist[g.hist.length - 1].m : null, L: lesson(), mine: canTap(), over: g.over, lv: g.lv });
      const n = $('#bkN'); if (n) n.textContent = lesson() ? g.used : g.hist.length;
      const f = $('#bkInfo'); if (f) f.innerHTML = lesson() && !S.lessonInfo ? '' : S.info(g.st, g.hist, g.lv);
      const u = $('#bkUndo'); if (u) u.disabled = g.over || g.thinking || !undoTo() || (!!g.lv && g.undo >= UNDO_MAX);
      const un = $('#bkUndoN'); if (un) un.textContent = UNDO_MAX - g.undo;
      const h = $('#bkHint'); if (h) h.disabled = g.over || g.thinking || !canTap();
    }
    function say(m, cls) { const el = $('#bkMsg'); if (el) { el.innerHTML = m; el.className = 'pz-msg' + (cls ? ' ' + cls : ''); } }
    function flash(t) { const el = $('#bkFlash'); if (el && t) { el.textContent = t; el.classList.remove('pop'); void el.getBoundingClientRect(); el.classList.add('pop'); } }
    function canTap() {
      if (!g || g.over || g.thinking) return false;
      const L = lesson(); if (L && (L.info || g.used >= L.limit)) return false;
      return g.mode === 'two' || g.st.turn === 1;
    }
    function turnMsg(extra) {
      if (!g || g.over) return;
      const L = lesson();
      let m = L ? (L.info ? '看完了就按「我知道了」。' : S.turnText(g.st, g.sel, 'tut')) : g.thinking ? '🐶 狗狗想一想……' : S.turnText(g.st, g.sel, g.mode);
      say((extra ? extra + '<br>' : '') + m, !L && S.alarm && S.alarm(g.st) && canTap() ? 'warn' : '');
    }
    function render() {
      const pane = ctx.pane; if (!pane || !g) return;
      pane.innerHTML = playHtml();
      paint(); turnMsg();
      const on = (sel, fn) => { const el = $(sel); if (el) el.addEventListener('click', fn); };
      on('#bkQuit', async () => { if (g && g.lv && g.hist.length && !g.over && !await PuppyAsk('要離開這一盤嗎？這一盤不會記錄。')) return; g = null; ctx.back(); });
      on('#bkNew', async () => { if (g.hist.length && !g.over && !await PuppyAsk('要重新開始嗎？')) return; start(g.mode, g.lv ? g.lv.id : null); });
      on('#bkUndo', undo);
      on('#bkHint', hint);
      on('#bkRetry', () => start('tut', null, g.part, g.ln));
      on('#bkPrev', () => start('tut', null, g.part, g.ln - 1));
      on('#bkNext', lessonDone);
      if (S.toolOn) S.toolOn(on, () => { paint(); });
      $('#bkBoard').addEventListener('click', ev => {
        const mt = $('#bkBoard').getScreenCTM(); if (!mt) return;
        const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(mt.inverse());
        const i = S.hit(p.x, p.y, g.st); if (i >= 0) tap(i);
      });
      if (g.over && g.result) showResult();
      ctx.focus();
    }

    // 點一格：S.tap 決定是「選起來」「下這一步」還是「說明為什麼不行」
    function tap(i) {
      if (!canTap()) return false;
      const r = S.tap(g.st, g.sel, i, g.mode);
      if (r.pick) { showPick(r.pick); return true; }
      if (r.move) { doMove(r.move); return true; }
      if ('sel' in r) { g.sel = r.sel; g.hint = null; paint(); }
      if (r.msg) say(r.msg, 'warn'); else turnMsg();
      return !r.msg;
    }
    function showPick(list) {   // 西洋棋：小兵升級成哪一種
      const box = $('#bkPick'); if (!box) return;
      const mine = g;
      box.hidden = false;
      box.innerHTML = `<b>小兵要升級成什麼？</b><div>${list.map((x, k) => `<button class="btn btn-soft" data-k="${k}">${x.label}</button>`).join('')}</div>`;
      box.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { box.hidden = true; if (g === mine && canTap()) doMove(list[+b.dataset.k].move); }));
    }
    function hidePick() { const box = $('#bkPick'); if (box) box.hidden = true; }

    function doMove(m) {
      const before = g.st;
      hidePick();
      g.st = S.play(before, m);
      g.hist.push({ st: before, m });
      if (!g.started) g.started = Date.now();
      g.sel = -1; g.hint = null;
      const L = lesson();
      if (L) { if (before.turn === 1) g.used++; afterLesson(L, m, before); return; }
      const k = S.key(g.st); g.seen[k] = (g.seen[k] || 0) + 1;
      const ov = S.over(g.st, g.seen[k], g.hist.length);
      if (ov) { finish(ov); return; }
      let extra = '';
      if (g.lv && before.turn === 2) extra = `🐶 狗狗${S.moveText(before, m, g.st)}`;
      else if (g.lv) { const c = S.coach ? S.coach(before, m, g.st, g.lv) : ''; if (c) { extra = c.msg; if (c.slip) g.slips++; } else extra = `👍 你${S.moveText(before, m, g.st)}`; }
      else extra = `${S.side(before.turn)}${S.moveText(before, m, g.st)}`;
      if (S.passText && g.st.turn === before.turn) extra += '　' + S.passText(3 - before.turn, !!g.lv);
      if (g.lv && g.st.turn === 1 && g.lv.key !== 'hard' && S.warn) { const w = S.warn(g.st); if (w) extra += '<br>' + w; }
      paint(); turnMsg(extra);
      flash(S.flash ? S.flash(g.st) : '');
      if (g.lv && g.st.turn === 2) aiTurn(extra);
    }
    function aiTurn(extra) {
      g.thinking = true; paint(); turnMsg(extra);
      const mine = g;
      setTimeout(() => {
        if (g !== mine || g.over) return;
        const m = S.ai(g.st, g.lv.key, g.seen);
        g.thinking = false;
        if (m) doMove(m);
      }, S.pause || 650);
    }
    function undoTo() {   // 悔棋要退到哪一手（跟狗狗下＝退到上一次輪到我）
      if (!g || !g.hist.length) return 0;
      if (!g.lv) return 1;
      for (let k = 1; k <= g.hist.length; k++) if (g.hist[g.hist.length - k].st.turn === 1) return k;
      return 0;
    }
    function undo() {
      const n = undoTo();
      if (!n || g.over || g.thinking || (g.lv && g.undo >= UNDO_MAX)) return;
      for (let k = 0; k < n; k++) { const kk = S.key(g.st); if (g.seen[kk]) g.seen[kk]--; g.st = g.hist.pop().st; }
      if (g.lv) g.undo++;
      g.sel = -1; g.hint = null; hidePick(); paint(); turnMsg();
    }
    function hint() {
      if (!canTap()) return;
      const L = lesson();
      const m = L ? solve(g.st, L, L.limit - g.used) : S.ai(g.st, 'hint', g.seen);
      if (!m) { say('從這裡已經過不了關了，按「🔁 再試一次」重來。', 'warn'); return; }
      g.hint = m; g.sel = S.selOf(m); paint();
      say('💡 ' + S.hintText(g.st, m, L), 'good');
    }

    // ── 教室 ──
    function afterLesson(L, m, before) {
      paint();
      if (before.turn === 1 && S.lessonOk(g.st, L, m, before)) { lessonDone(typeof L.win === 'function' ? L.win(before, m, g.st) : L.win); return; }
      if (before.turn === 1 && g.used >= L.limit) {
        const why = (L.bad && L.bad(before, m, g.st)) || S.lessonWhy(before, m, g.st, L) || `步數用完了（${L.limit} 步）。`;
        say(`${why}<br>沒關係，按「🔁 再試一次」，也可以按「💡 提示」。`, 'warn');
        const h = $('#bkHint'); if (h) h.disabled = false;
        return;
      }
      if (!L.foe) { g.st = S.skip(g.st); paint(); turnMsg('👍 繼續！'); return; }
      if (S.over(g.st)) { say('這盤已經結束了，可是還沒過關。按「🔁 再試一次」。', 'warn'); return; }
      if (g.st.turn === 2) {   // 對手回手
        g.thinking = true; paint(); say('🐶 換狗狗走……');
        const mine = g;
        setTimeout(() => { if (g !== mine || g.over) return; g.thinking = false; const r = S.ai(g.st, 'normal', {}); if (r) doMove(r); }, 700);
        return;
      }
      turnMsg(before.turn === 2 ? `🐶 狗狗${S.moveText(before, m, g.st)}` : '👍 再來！');
    }
    function lessonDone(win) {
      const pt = PARTS[g.part], L = lesson();
      const had = doneList(pt).length >= pt.lessons.length;
      setDone(pt, g.ln);
      const all = doneList(pt).length >= pt.lessons.length, last = g.ln + 1 >= pt.lessons.length;
      if (all && !had) {
        let r = { text: `🎓 ${S.name}「${pt.name}」全部學會了！`, win: true, tut: true, end: true };
        if (typeof win === 'string') r.say = win;
        if (ctx.wins(pt.lv.id) === 0) r = Object.assign(r, ctx.grant(pt.lv, 1, pt.lessons.length));
        g.over = true; g.result = r; showResult(); return;
      }
      if (L.info && !last) { start('tut', null, g.part, g.ln + 1); return; }
      g.over = true; paint();
      const left = pt.lessons.length - doneList(pt).length;
      g.result = { text: `👏 第 ${g.ln + 1} 關「${L.title}」過關！`, say: typeof win === 'string' ? win : '', tut: true, end: last, note: last ? (left > 0 ? `還有 ${left} 關沒學完，回選單點沒打勾的關卡。` : '複習完畢！星星只有第一次學完才有。') : '' };
      ctx.petSay(['汪！好厲害！', '你學會了！', '汪汪～下得好！'][g.ln % 3]);
      showResult();
    }

    // ── 結束 ──
    function finish(ov) {
      g.over = true; g.sel = -1; g.hint = null;
      const sec = Math.max(1, Math.round((Date.now() - (g.started || Date.now())) / 1000)), how = ov.how ? `（${ov.how}）` : '';
      if (!g.lv) g.result = { text: (ov.winner ? `${S.side(ov.winner)}贏了！` : '平手！') + how };
      else if (ov.winner === 1) {
        g.result = { text: `🎉 你贏了狗狗！${how}`, win: true };
        if (g.lv.prac && ctx.wins(g.lv.id) > 0) g.result.note = '這個練習賽以前贏過了，星星只有第一次有。';
        else Object.assign(g.result, ctx.grant(g.lv, sec, g.hist.length));
        if (g.lv.prac) { const k = S.PRACTICE.indexOf(g.lv); g.result.note = (g.result.note ? g.result.note + ' ' : '') + (k < S.PRACTICE.length - 1 ? `下一關：${S.PRACTICE[k + 1].short}！` : '練習賽全部過關！去跟狗狗正式比賽吧！'); }
      } else {
        g.result = { text: ov.winner === 2 ? `🐶 這一盤狗狗贏了${how}，再試一次！` : `🤝 平手！${how}`, lose: ov.winner === 2 };
        if (ov.winner === 2) ctx.petSay('汪！我贏了～再來一盤吧！');
      }
      if (g.lv && S.review) { const t = S.review(g); if (t) g.result.say = t; }
      paint(); showResult();
    }
    function showResult() {
      const box = $('#bkResult'), r = g.result; if (!box || !r) return;
      box.hidden = false;
      box.className = 'pz-result' + (r.lose ? ' lose' : '');
      const np = g.part != null ? PARTS[g.part + 1] : null;
      const btns = !r.tut ? '<button class="btn btn-soft pz-quit" id="bkHome">🏠 回益智選單</button><button class="btn btn-orange" id="bkAgain">🔁 再下一盤</button>'
        : !r.end ? '<button class="btn btn-soft" id="bkRe">🔁 再玩一次這關</button><button class="btn btn-orange" id="bkGo">下一關 ▶</button>'
        : `<button class="btn btn-soft pz-quit" id="bkHome">🏠 回益智選單</button><button class="btn btn-orange" id="bkPlay">${np ? np.ico + ' 接著學：' + np.name : '🏁 去練習賽'}</button>`;
      box.innerHTML = `<div class="pz-win">${r.text}</div>
        ${r.say ? `<p class="bk-say">${r.say}</p>` : ''}
        ${r.win && !r.tut ? `<div class="ty-result-grid"><div><b>${g.hist.length}</b><span>手數</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>` : ''}
        ${r.tut && r.stars ? `<p class="ty-note">得到 ⭐ ${r.stars}、✨ ${r.xp || 0} XP！</p>` : ''}
        ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}<div class="pz-result-btns">${btns}</div>`;
      const on = (sel, fn) => { const el = box.querySelector(sel); if (el) el.addEventListener('click', fn); };
      on('#bkHome', () => { g = null; ctx.back(); });
      on('#bkAgain', () => start(g.mode, g.lv ? g.lv.id : null));
      on('#bkRe', () => start('tut', null, g.part, g.ln));
      on('#bkGo', () => start('tut', null, g.part, g.ln + 1));
      on('#bkPlay', () => { if (np) start('tut', null, g.part + 1, nextOf(np)); else start('ai', S.PRACTICE[0].id); });
      say('');
      try { const b = box.getBoundingClientRect(); if (b.bottom > window.innerHeight - 70) box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
    }

    // ── 自我測試 ──
    function checkLessons() {
      const errs = [];
      PARTS.forEach(pt => pt.lessons.forEach((L, i) => {
        const who = `${pt.name}第 ${i + 1} 關「${L.title}」`;
        if (L.info) return;
        const st = S.lessonInit(L);
        if (!solve(st, L, L.limit)) errs.push(who + '過不了');
        if (L.limit > 1 && solve(st, L, L.limit - 1)) errs.push(who + '不用那麼多步');
        // 只有一步的關卡不可以「怎麼走都過關」（L.any 除外）
        if (L.limit === 1 && !L.any && S.moves(st).every(m => S.lessonOk(S.play(st, m), L, m, st))) errs.push(who + '怎麼走都會過');
      }));
      const ids = Object.keys(BY_ID).concat(PARTS.map(p => p.lv.id));
      if (new Set(ids).size !== ids.length) errs.push('關卡代號重複');
      return errs;
    }
    function selfPlay(k1, k2, lv, cap) {   // 電腦對電腦：k1＝我這邊、k2＝狗狗那邊
      let st = S.init(lv || null), n = 0; const seen = {};
      for (;;) {
        const m = S.ai(st, st.turn === 1 ? k1 : k2, seen);
        st = S.play(st, m); n++;
        const k = S.key(st); seen[k] = (seen[k] || 0) + 1;
        const ov = S.over(st, seen[k], n) || (n >= (cap || 400) ? { winner: 0, how: '太久' } : null);
        if (ov) return Object.assign({ n }, ov);
      }
    }

    const api = {
      attach(c) { ctx = c; },
      home(el) {
        el.innerHTML = homeHtml();
        el.querySelectorAll('[data-bk]').forEach(b => b.addEventListener('click', () => start('ai', b.dataset.bk)));
        el.querySelectorAll('[data-bk2]').forEach(b => b.addEventListener('click', () => start('two', null)));
        el.querySelectorAll('[data-bkt]').forEach(b => b.addEventListener('click', () => start('tut', null, +b.dataset.bkt, nextOf(PARTS[+b.dataset.bkt]))));
        el.querySelectorAll('[data-bkl]').forEach(b => b.addEventListener('click', () => { const [k, i] = b.dataset.bkl.split(',').map(Number); start('tut', null, k, i); }));
      },
      render() { if (g) render(); else ctx.back(); },
      isPlaying() { return !!g && !g.over && g.mode !== 'tut'; },
      isFree() { return !!g && g.mode === 'tut'; },   // v3.100.0：小教室不扣時間
      ROOMS: PARTS.map(p => p.name),
      learn(k) { start('tut', null, k || 0, nextOf(PARTS[k || 0])); },
      hide() { },
      LEVELS: S.LEVELS,
      PRACTICE: PARTS.map(p => p.lv).concat(S.PRACTICE),   // 給學習分析的關卡名稱用（教室也算一項）
      _t: { S, start, tap, doMove, solve, checkLessons, selfPlay, hint, undo, game: () => g, doneList, PARTS }
    };
    return api;
  }

  window.PuppyBoardKit = { make };
})();
