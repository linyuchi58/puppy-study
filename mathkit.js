// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🧱 數學教具箱（v3.42.0）
// 老師 2026-12-01：「數學教具箱（位值積木、會轉的時鐘、分數條）」
// 放在「🧮 數學教室」分頁最上面的入口。三個教具都有「自由玩」和「任務挑戰」：
//   🧱 位值積木（1～3 年級）：百格片、十條、一個；10 個換 1 條、10 條換 1 片，也可以拆開（看懂進位、退位）
//   🕒 會轉的時鐘（1～3 年級）：拖長針、短針（長針轉一圈，短針走一格），撥到指定的時間、算經過多久
//   🍫 分數條（3～5 年級）：1、1/2…1/12 疊成分數牆，點格子塗色，看等值分數、比大小
// 任務一回 5 題，完成後：每一關每天第一次 +6 經驗值 +1⭐、之後再 2 次 +3 經驗值；也算「益智遊戲時間」的學習關卡。
// 紀錄：state.mathkit = { days: { 日期: { 關卡代號: 完成次數 } }, done: { 關卡代號: 累積次數 } }（只留 30 天，雲端合併數字取大）
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }

  const TASK_N = 5;
  const FIRST_XP = 6, FIRST_STAR = 1, AGAIN_XP = 3, AGAIN_TIMES = 2;

  const TOOLS = [
    { id: 'pv', icon: '🧱', name: '位值積木', gr: '1～3 年級', desc: '用百格片、十條、一個拼出數字。10 個換 1 條、10 條換 1 片，進位、退位一看就懂。',
      levels: [['pv1', '拼出兩位數', '1 年級'], ['pv2', '拼三位數＋整理積木', '2 年級'], ['pv3', '拿走積木（要拆開借位）', '2～3 年級']] },
    { id: 'ck', icon: '🕒', name: '會轉的時鐘', gr: '1～3 年級', desc: '拖長針和短針，看長針轉一圈、短針走一格。撥到指定的時間，算經過多久。',
      levels: [['ck1', '整點和半點', '1 年級'], ['ck2', '幾點幾分', '2 年級'], ['ck3', '經過多久以後', '3 年級']] },
    { id: 'fr', icon: '🍫', name: '分數條', gr: '3～5 年級', desc: '把 1 條巧克力切成 2、3、4…12 等份疊在一起，塗一塗就看得出哪些分數一樣大、誰比較大。',
      levels: [['fr1', '塗出分數', '3 年級'], ['fr2', '找一樣大的分數', '4 年級'], ['fr3', '分數比大小', '3～5 年級']] }
  ];
  const LEVEL = {};
  TOOLS.forEach(t => t.levels.forEach(([k, name, gr]) => { LEVEL[k] = { k, name, gr, tool: t }; }));

  let pane = null, api = null, onBack = null;
  let tool = '';          // '' 選單；pv／ck／fr
  let task = null;        // { k, i, qs, q, wrong, done }
  let msg = '', msgCls = '', hint = '';
  let mute = false;

  // ── 存檔 ──
  function data() {
    const st = api.getState();
    if (!st.mathkit || typeof st.mathkit !== 'object' || Array.isArray(st.mathkit)) st.mathkit = {};
    const m = st.mathkit;
    ['days', 'done'].forEach(k => { if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {}; });
    return m;
  }
  function today() {
    const m = data(), d = todayStr();
    if (!m.days[d] || typeof m.days[d] !== 'object') m.days[d] = {};
    Object.keys(m.days).sort().slice(0, -30).forEach(k => { delete m.days[k]; });
    return m.days[d];
  }
  // 完成一回任務：回傳 { xp, stars, note }
  function reward(k) {
    const lv = LEVEL[k];
    if (!lv) return { xp: 0, stars: 0, note: '' };
    const d = today(), m = data();
    const n = (+d[k] || 0);
    d[k] = n + 1;
    const doneBefore = (+m.done[k] || 0);   // v3.57.0：以前完成過幾次（只有第一次過關給星星）
    m.done[k] = doneBefore + 1;
    let xp = 0, stars = 0, note;
    // v3.55.0：這一關約幾年級（取最高的數字）；有輸入同步碼的學生做比自己程度低 2 個年級以上的關卡＝太簡單：沒有星星、不加遊戲時間
    const gr = Math.max(0, ...(String(lv.gr).match(/\d+/g) || ['0']).map(Number));
    const PT = window.PuppyPlaytime;
    const guest = !!(PT && PT.guest && PT.guest());
    let mine = 0;
    try { mine = window.PuppyMath && window.PuppyMath.myGrade ? window.PuppyMath.myGrade() : 0; } catch (e) { /* 忽略 */ }
    const easy = !!(gr && mine && gr <= mine - 2);
    if (n === 0) {
      xp = FIRST_XP; stars = ((easy && !guest) || doneBefore > 0) ? 0 : FIRST_STAR;
      note = stars ? `第一次完成這一關：+${xp} 經驗值、+${stars}⭐`
        : doneBefore > 0 ? `今天第一次完成這一關：+${xp} 經驗值（以前已經過關了，重玩沒有星星；挑戰還沒過的關卡才有星星喔）`
        : `今天第一次完成這一關：+${xp} 經驗值（這一關比你的程度簡單很多，沒有星星，也不加益智遊戲時間）`;
    }
    else if (n <= AGAIN_TIMES) { xp = AGAIN_XP; note = `再練一次：+${xp} 經驗值（這一關今天還有 ${AGAIN_TIMES - n} 次有經驗值）`; }
    else note = '這一關今天的經驗值拿完了，換一關試試看，或明天再來！';
    api.save();
    if (xp || stars) api.award(xp, stars, 'math', `數學教具箱：${lv.tool.name}「${lv.name}」`, `數學教室／數學教具箱／${lv.tool.name}／${lv.name}`);
    else if (api.petSay) api.petSay(`🎉 ${lv.tool.name}「${lv.name}」5 題都完成了！`);
    try { if (window.PuppyCurl) window.PuppyCurl.learn('kit:' + k, { easy }); } catch (e) { /* 忽略 */ }   // v3.148.0：🥌 冰壺大師
    try { if (window.PuppyPlaytime) window.PuppyPlaytime.earn('kit:' + k, `數學教具箱：${lv.name}`, { gr, easy }); } catch (e) { /* 忽略 */ }
    return { xp, stars, note };
  }

  function snd(k) { if (!mute && window.PuppyFx) window.PuppyFx.tone(k); }
  function setMsg(t, c, h) { msg = t || ''; msgCls = c || ''; hint = h || ''; }

  // ════════════════════════════════════════════════════════════════════
  //  🧱 位值積木
  // ════════════════════════════════════════════════════════════════════
  const PV_MAX = 19;               // 每一格最多放幾個（超過 9 就要換一換）
  const pv = { h: 0, t: 0, o: 0, lock: false };
  const pvVal = () => pv.h * 100 + pv.t * 10 + pv.o;
  const pvTidy = () => pv.h <= 9 && pv.t <= 9 && pv.o <= 9;
  function pvSet(h, t, o) { pv.h = h; pv.t = t; pv.o = o; }
  // 回傳 true＝有動到
  function pvDo(act) {
    const before = pv.h + ',' + pv.t + ',' + pv.o;
    if (act === 'h+') { if (pv.h >= 9) setMsg('百位最多放 9 片（10 片就是 1000 了）！', 'warn'); else pv.h++; }
    else if (act === 't+') { if (pv.t >= PV_MAX) setMsg('十條太多了，先把 10 條換成 1 片吧！', 'warn'); else pv.t++; }
    else if (act === 'o+') { if (pv.o >= PV_MAX) setMsg('一個太多了，先把 10 個換成 1 條吧！', 'warn'); else pv.o++; }
    else if (act === 'h-') { if (pv.h > 0) pv.h--; }
    else if (act === 't-') { if (pv.t > 0) pv.t--; else setMsg('十位沒有十條了。要拿走十條，先把 1 片拆成 10 條！', 'warn'); }
    else if (act === 'o-') { if (pv.o > 0) pv.o--; else setMsg('個位沒有了。要拿走一個，先把 1 條拆成 10 個！', 'warn'); }
    else if (act === 'o>t') { if (pv.o >= 10) { pv.o -= 10; pv.t++; setMsg('🔁 10 個一換成 1 條十！', 'good'); } }
    else if (act === 't>h') { if (pv.t >= 10 && pv.h < 9) { pv.t -= 10; pv.h++; setMsg('🔁 10 條十換成 1 片百！', 'good'); } }
    else if (act === 't>o') { if (pv.t >= 1 && pv.o <= PV_MAX - 10) { pv.t--; pv.o += 10; setMsg('🔨 1 條十拆成 10 個一！', 'good'); } }
    else if (act === 'h>t') { if (pv.h >= 1 && pv.t <= PV_MAX - 10) { pv.h--; pv.t += 10; setMsg('🔨 1 片百拆成 10 條十！', 'good'); } }
    else if (act === 'clear') { pvSet(0, 0, 0); }
    const moved = before !== pv.h + ',' + pv.t + ',' + pv.o;
    if (moved) snd(act.includes('>') ? 'place' : act.endsWith('-') ? 'remove' : 'tap');
    return moved;
  }
  function pvBlocks(kind, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      if (kind === 'h') s += '<span class="mk-b100">' + '<i></i>'.repeat(100) + '</span>';
      else if (kind === 't') s += '<span class="mk-b10">' + '<i></i>'.repeat(10) + '</span>';
      else s += '<span class="mk-b1"></span>';
    }
    return s;
  }
  function pvHtml() {
    const col = (k, name, unit, plus, minus, up, down) => {
      const n = pv[k], over = n > 9;
      return `<div class="mk-pvcol mk-pv-${k}${over ? ' over' : ''}">
        <div class="mk-pvhead">${name}</div>
        <div class="mk-pvbox">${pvBlocks(k, n)}</div>
        <div class="mk-pvn${over ? ' over' : ''}">${n}<small>${unit}</small></div>
        <div class="mk-pvbtn"><button class="btn btn-soft" data-pv="${minus}" aria-label="拿走一${unit}">－</button><button class="btn btn-green" data-pv="${plus}" aria-label="放一${unit}">＋</button></div>
        <div class="mk-pvex">${up ? `<button class="btn btn-orange mk-ex" data-pv="${up[0]}" ${up[2] ? '' : 'disabled'}>${up[1]}</button>` : ''}${down ? `<button class="btn btn-soft mk-ex" data-pv="${down[0]}" ${down[2] ? '' : 'disabled'}>${down[1]}</button>` : ''}</div>
      </div>`;
    };
    const v = pvVal();
    return `<div class="mk-pv">
      ${col('h', '百位', '片', 'h+', 'h-', null, ['h>t', '⬇ 1 片拆成 10 條', pv.h >= 1 && pv.t <= PV_MAX - 10])}
      ${col('t', '十位', '條', 't+', 't-', ['t>h', '⬆ 10 條換 1 片', pv.t >= 10 && pv.h < 9], ['t>o', '⬇ 1 條拆成 10 個', pv.t >= 1 && pv.o <= PV_MAX - 10])}
      ${col('o', '個位', '個', 'o+', 'o-', ['o>t', '⬆ 10 個換 1 條', pv.o >= 10], null)}
    </div>
    <div class="mk-pvsum">${pv.h} 個百、${pv.t} 個十、${pv.o} 個一 ＝ <b>${v}</b>${pvTidy() ? '' : '<div class="mk-warn">有一格超過 9 個了：要「換一換」，才寫得成一個數字喔！</div>'}</div>`;
  }
  function pvTask(k) {
    if (k === 'pv1') {
      const t = rnd(11, 99);
      return { start: [0, 0, 0], target: t, text: `用積木拼出 <b class="mk-big">${t}</b>` };
    }
    if (k === 'pv2') {
      if (Math.random() < 0.5) {
        const t = rnd(101, 999);
        return { start: [0, 0, 0], target: t, text: `用積木拼出 <b class="mk-big">${t}</b>` };
      }
      // 整理：一開始就有超過 9 個的格子，要換一換
      let h, t, o;
      do { h = rnd(0, 7); t = rnd(3, 14); o = rnd(10, 18); } while (h * 100 + t * 10 + o > 999 || (t <= 9 && o <= 9));
      return { start: [h, t, o], target: h * 100 + t * 10 + o, text: `桌上的積木亂七八糟！把它們<b>換一換</b>，每一格都不超過 9 個，看看是多少？` };
    }
    // pv3：拿走（要借位）
    let a, b;
    do { a = rnd(102, 905); b = rnd(3, 89); } while (a - b < 10 || (a % 10) >= (b % 10));
    const ah = Math.floor(a / 100), at = Math.floor(a / 10) % 10, ao = a % 10;
    return { start: [ah, at, ao], target: a - b, a, b, text: `桌上有 <b>${a}</b>，要拿走 <b class="mk-big">${b}</b>（${b >= 10 ? `${Math.floor(b / 10)} 條十和 ` : ''}${b % 10} 個一）。個位不夠拿，先拆開再拿！剩下多少？` };
  }
  function pvCheck() {
    const q = task.q, v = pvVal();
    if (v === q.target && pvTidy()) return [true, `答對了！${q.target} 就是 ${pv.h} 個百、${pv.t} 個十、${pv.o} 個一。`];
    if (v === q.target) return [false, '數量對了！可是有一格超過 9 個，再「換一換」整理好。'];
    if (task.k === 'pv3') return [false, `現在是 ${v}，應該剩 ${q.target}。`, `個位不夠拿，就按「⬇ 1 條拆成 10 個」跟十位借；再按「－」一個一個拿走。（${q.a} － ${q.b} ＝ ?）`];
    return [false, `現在是 ${v}，要的是 ${q.target}。${v < q.target ? '還要再加一些' : '太多了，拿走一些'}。`, `${q.target} ＝ ${Math.floor(q.target / 100)} 個百、${Math.floor(q.target / 10) % 10} 個十、${q.target % 10} 個一`];
  }

  // ════════════════════════════════════════════════════════════════════
  //  🕒 會轉的時鐘
  // ════════════════════════════════════════════════════════════════════
  const ck = { t: 180, snap: 5, digital: true };   // t：0～719 分鐘（12 小時制）
  const norm = t => ((t % 720) + 720) % 720;
  const hourOf = t => { const h = Math.floor(norm(t) / 60); return h === 0 ? 12 : h; };
  const minOf = t => norm(t) % 60;
  const timeZh = t => { const m = minOf(t); return `${hourOf(t)} 點${m === 0 ? '整' : m === 30 ? '半' : ` ${m} 分`}`; };
  const timeDig = t => `${hourOf(t)}:${String(minOf(t)).padStart(2, '0')}`;
  function ckSvg() {
    const C = 150, t = norm(ck.t);
    const ma = minOf(t) * 6, ha = (t / 60) * 30;
    let s = `<svg class="mk-clock" viewBox="0 0 300 300" role="img" aria-label="時鐘，現在 ${timeZh(t)}">
      <circle cx="${C}" cy="${C}" r="142" fill="#fffdf6" stroke="#f0a040" stroke-width="8"/>`;
    for (let i = 0; i < 60; i++) {
      const a = i * 6 * Math.PI / 180, big = i % 5 === 0;
      const r1 = big ? 118 : 126, r2 = 134;
      s += `<line x1="${(C + r1 * Math.sin(a)).toFixed(1)}" y1="${(C - r1 * Math.cos(a)).toFixed(1)}" x2="${(C + r2 * Math.sin(a)).toFixed(1)}" y2="${(C - r2 * Math.cos(a)).toFixed(1)}" stroke="${big ? '#5d4037' : '#bcaaa4'}" stroke-width="${big ? 4 : 2}" stroke-linecap="round"/>`;
    }
    for (let i = 1; i <= 12; i++) {
      const a = i * 30 * Math.PI / 180;
      s += `<text x="${(C + 98 * Math.sin(a)).toFixed(1)}" y="${(C - 98 * Math.cos(a) + 9).toFixed(1)}" text-anchor="middle" font-size="26" font-weight="900" fill="#4a3b32">${i}</text>`;
    }
    const hand = (ang, len, w, col, cls) => {
      const a = ang * Math.PI / 180;
      const x = C + len * Math.sin(a), y = C - len * Math.cos(a);
      return `<g class="${cls}"><line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${w + 5}" fill="${col}" opacity=".25"/></g>`;
    };
    s += hand(ha, 70, 10, '#e53935', 'mk-hh') + hand(ma, 112, 6, '#1e88e5', 'mk-mh');
    s += `<circle cx="${C}" cy="${C}" r="10" fill="#4a3b32"/></svg>`;
    return s;
  }
  function ckHtml() {
    const q = task && task.q;
    return `<div class="mk-ckwrap">
      <div class="mk-ckface" id="mkClock">${ckSvg()}</div>
      <div class="mk-ckside">
        ${q && q.from != null ? `<div class="mk-cknow">一開始：<b>${timeZh(q.from)}</b>（${timeDig(q.from)}）</div>` : ''}
        <div class="mk-ckread" id="mkCkRead">${ck.digital || !task ? `<div class="mk-dig">${timeDig(ck.t)}</div><div>${timeZh(ck.t)}</div>` : '<div class="mk-dig">?:??</div><div>自己看時鐘讀讀看</div>'}</div>
        <div class="mk-row">
          <button class="btn btn-soft" data-ck="-60">－1 小時</button><button class="btn btn-soft" data-ck="60">＋1 小時</button>
        </div>
        <div class="mk-row">
          <button class="btn btn-soft" data-ck="-5">－5 分</button><button class="btn btn-soft" data-ck="5">＋5 分</button>
          <button class="btn btn-soft" data-ck="-1">－1 分</button><button class="btn btn-soft" data-ck="1">＋1 分</button>
        </div>
        ${task ? '' : `<label class="mk-chk"><input type="checkbox" id="mkCkDig" ${ck.digital ? 'checked' : ''}> 顯示幾點幾分</label>`}
        <p class="section-sub mk-tip">🔵 <b>長針</b>（分針）轉一圈是 60 分鐘，短針就走一大格（1 小時）。<br>🔴 <b>短針</b>（時針）指著「幾點」。用手指拖拖看！</p>
      </div>
    </div>`;
  }
  function ckPaint() {
    if (!pane) return;
    const f = pane.querySelector('#mkClock'); if (f) f.innerHTML = ckSvg();
    const r = pane.querySelector('#mkCkRead');
    if (r) r.innerHTML = ck.digital || !task ? `<div class="mk-dig">${timeDig(ck.t)}</div><div>${timeZh(ck.t)}</div>` : '<div class="mk-dig">?:??</div><div>自己看時鐘讀讀看</div>';
  }
  function ckBind() {
    const f = pane && pane.querySelector('#mkClock');
    if (!f) return;
    let drag = null;   // 'm' 或 'h'
    const angOf = ev => {
      const svg = f.querySelector('svg'); const b = svg.getBoundingClientRect();
      const x = (ev.clientX - b.left) / b.width * 300 - 150, y = (ev.clientY - b.top) / b.height * 300 - 150;
      let a = Math.atan2(x, -y) * 180 / Math.PI; if (a < 0) a += 360;
      return { a, r: Math.hypot(x, y) };
    };
    const diff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
    f.addEventListener('pointerdown', ev => {
      const p = angOf(ev);
      if (p.r > 150) return;
      const t = norm(ck.t), ma = minOf(t) * 6, ha = (t / 60) * 30;
      const dm = diff(p.a, ma), dh = diff(p.a, ha);
      drag = (p.r < 85 && dh < 30 && dh <= dm) || (dh + 12 < dm && p.r < 100) ? 'h' : 'm';
      try { f.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ev.preventDefault();
      move(ev);
    });
    const move = ev => {
      if (!drag) return;
      const p = angOf(ev);
      if (drag === 'm') {
        const sn = ck.snap;
        const m2 = (Math.round(p.a / 6 / sn) * sn) % 60;
        let d = m2 - minOf(ck.t);
        if (d > 30) d -= 60; if (d < -30) d += 60;
        if (d) { ck.t = norm(ck.t + d); snd('rotate'); ckPaint(); }
      } else {
        const t2 = norm(Math.round(p.a * 2 / 5) * 5);   // 短針 1 度＝2 分鐘
        if (t2 !== norm(ck.t)) { ck.t = t2; snd('rotate'); ckPaint(); }
      }
    };
    f.addEventListener('pointermove', move);
    const up = () => { drag = null; };
    f.addEventListener('pointerup', up);
    f.addEventListener('pointercancel', up);
  }
  function ckTask(k) {
    if (k === 'ck1') {
      const h = rnd(1, 12), m = pick([0, 30]);
      return { target: h * 60 % 720 + m, text: `把時鐘撥到 <b class="mk-big">${h} 點${m ? '半' : '整'}</b>` };
    }
    if (k === 'ck2') {
      const h = rnd(1, 12), m = rnd(1, 11) * 5;
      const t = h * 60 % 720 + m;
      return { target: t, text: Math.random() < 0.5 ? `把時鐘撥到 <b class="mk-big">${h} 點 ${m} 分</b>` : `把時鐘撥到 <b class="mk-big">${timeDig(t)}</b>` };
    }
    const from = rnd(1, 12) * 60 % 720 + rnd(0, 11) * 5;
    const d = pick([10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100, 120, 135, 150]);
    const dTxt = d >= 60 ? `${Math.floor(d / 60)} 小時${d % 60 ? ` ${d % 60} 分鐘` : ''}` : `${d} 分鐘`;
    return { from, target: norm(from + d), d, text: `現在是 <b>${timeZh(from)}</b>，再過 <b class="mk-big">${dTxt}</b> 是幾點幾分？把時鐘撥給我看！` };
  }
  function ckCheck() {
    const q = task.q, t = norm(ck.t);
    if (t === q.target) return [true, `答對了！${task.k === 'ck3' ? `再過這麼久就是 ` : ''}${timeZh(q.target)}（${timeDig(q.target)}）。`];
    const m = minOf(q.target);
    let h;
    if (hourOf(t) === hourOf(q.target)) h = `短針對了！長針要指著 ${m === 0 ? 12 : m / 5}（${m ? `${m} 分` : '整點'}）。`;
    else if (minOf(t) === m) h = '長針對了！再看看短針要指在哪裡。';
    else h = `現在是 ${timeZh(t)}，還不對喔。`;
    let tip = `${m ? `${m} 分：長針指著 ${m / 5}（一大格 5 分鐘）` : '整點：長針指著 12'}；${m === 0 ? '短針剛好指著數字' : m === 30 ? '半點時，短針在兩個數字的正中間' : `短針在 ${hourOf(q.target)} 和 ${hourOf(q.target) % 12 + 1} 中間`}。`;
    if (task.k === 'ck3') tip = `從 ${timeZh(q.from)} 開始，長針轉一圈是 1 小時，一大格是 5 分鐘。可以先加整小時，再加分鐘。`;
    return [false, h, tip];
  }

  // ════════════════════════════════════════════════════════════════════
  //  🍫 分數條（分數牆）
  // ════════════════════════════════════════════════════════════════════
  const DENS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  const fr = { n: {}, lock: {}, rows: DENS.slice(), line: null };
  const frac = (a, b) => b === 1 ? String(a) : `<span class="mk-frac"><i>${a}</i><i>${b}</i></span>`;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function frReset() { fr.n = {}; fr.lock = {}; fr.rows = DENS.slice(); }
  function frTap(d, i) {
    if (fr.lock[d]) { setMsg('這一條是題目給的，不能改喔！', 'warn'); return false; }
    const cur = fr.n[d] || 0;
    fr.n[d] = cur === i + 1 ? i : i + 1;   // 點一格＝塗到這一格；再點最後一格＝少一格
    snd(fr.n[d] > cur ? 'place' : 'remove');
    return true;
  }
  function frHtml() {
    const ans = task && task.q.ask;
    if (!fr.rows.length) return ans ? `<div class="mk-row mk-choices">${ans.map((c, i) => `<button class="btn btn-purple mk-choice" data-ans="${i}">${c[1]}</button>`).join('')}</div>` : '';
    return `<div class="mk-frwall" id="mkWall">
      ${fr.rows.map(d => {
        const n = fr.n[d] || 0, lk = fr.lock[d];
        const dim = task && task.q.rows && !task.q.rows.includes(d);
        return `<div class="mk-frrow${lk ? ' lock' : ''}${dim ? ' dim' : ''}${task && task.q.d === d ? ' focus' : ''}">
          <span class="mk-frlbl">${d === 1 ? '1 整條' : `${frac(1, d)} 一格`}</span>
          <span class="mk-frbar">${Array.from({ length: d }, (_, i) => `<button class="mk-frseg${i < n ? ' on' : ''}" data-fr="${d}:${i}" aria-label="${d} 等份的第 ${i + 1} 格">${d <= 6 ? (d === 1 ? '1' : frac(1, d)) : ''}</button>`).join('')}</span>
          <span class="mk-frval">${n ? frac(n, d) : '0'}</span>
        </div>`;
      }).join('')}
      <div class="mk-frline" id="mkLine" hidden></div>
    </div>
    ${ans ? `<div class="mk-row mk-choices">${ans.map((c, i) => `<button class="btn btn-purple mk-choice" data-ans="${i}">${c[1]}</button>`).join('')}</div>` : ''}
    <p class="section-sub mk-tip">點一格，就塗到那一格；再點最後一格，少塗一格。手指在牆上移動，會出現一條<b>對齊線</b>，看看哪些分數一樣長。</p>`;
  }
  function frBindLine() {
    const wall = pane && pane.querySelector('#mkWall'), line = pane && pane.querySelector('#mkLine');
    if (!wall || !line) return;
    const show = ev => {
      const b = wall.getBoundingClientRect(), bar = wall.querySelector('.mk-frbar');
      if (!bar) return;
      const bb = bar.getBoundingClientRect();
      const x = ev.clientX;
      if (x < bb.left || x > bb.right) { line.hidden = true; return; }
      line.hidden = false; line.style.left = (x - b.left) + 'px';
    };
    wall.addEventListener('pointermove', show);
    wall.addEventListener('pointerleave', () => { line.hidden = true; });
  }
  function frTask(k) {
    frReset();
    if (k === 'fr1') {
      const d = pick([2, 3, 4, 5, 6, 8, 10]), a = rnd(1, d - 1);
      return { d, a, text: `在「${frac(1, d)} 一格」那一條，塗出 <b class="mk-big">${frac(a, d)}</b>` };
    }
    if (k === 'fr2') {
      const pairs = [];
      DENS.forEach(b => DENS.forEach(d => { if (b > 1 && d > 1 && b !== d) for (let a = 1; a < b; a++) if ((a * d) % b === 0 && gcd(a, b) === 1) pairs.push([a, b, d]); }));
      const [a, b, d] = pick(pairs);
      fr.n[b] = a; fr.lock[b] = true;
      return { d, a: a * d / b, given: [a, b], rows: [b, d], text: `${frac(a, b)} 已經塗好了。在「${frac(1, d)} 一格」那一條，塗出<b>一樣長</b>的分數。` };
    }
    // fr3：比大小
    let a, b, c, d;
    const kind = rnd(0, 2);
    do {
      if (kind === 0) { b = d = pick([3, 4, 5, 6, 8, 10, 12]); a = rnd(1, b - 1); c = rnd(1, d - 1); }
      else if (kind === 1) { b = pick([2, 3, 4, 5, 6, 8]); d = pick([2, 3, 4, 5, 6, 8].filter(x => x !== b)); a = c = rnd(1, Math.min(b, d) - 1); }
      else { b = pick([2, 3, 4, 5, 6]); d = pick(DENS.filter(x => x > 1 && x !== b)); a = rnd(1, b - 1); c = rnd(1, d - 1); }
    } while ((a === c && b === d) || (kind === 2 && Math.random() < 0.6 && a * d === c * b));
    const rows = [b, d];
    if (b === d) fr.rows = [];          // 分母一樣：只看下面的對照條
    else { fr.n[b] = a; fr.n[d] = c; fr.lock[b] = true; fr.lock[d] = true; }
    const cmp = Math.sign(a * d - c * b);
    const ask = [[1, frac(a, b) + ' 比較大'], [-1, frac(c, d) + ' 比較大'], [0, '一樣大']];
    return { cmp, ask, rows, same: b === d, a, b, c, d, text: `${frac(a, b)} 和 ${frac(c, d)}，哪一個比較大？${b === d ? '（分母一樣：一格一樣大，數數幾格）' : '看看塗色的長度！'}` };
  }
  function frPrepSame(q) {
    // 分母一樣：牆上只有一條，用兩條同分母的列顯示不出來，所以題目改用「下面的對照條」
    if (!q.same) return '';
    return `<div class="mk-frpair">
      <div class="mk-frrow lock"><span class="mk-frlbl">${frac(q.a, q.b)}</span><span class="mk-frbar">${Array.from({ length: q.b }, (_, i) => `<span class="mk-frseg${i < q.a ? ' on' : ''}"></span>`).join('')}</span></div>
      <div class="mk-frrow lock"><span class="mk-frlbl">${frac(q.c, q.d)}</span><span class="mk-frbar">${Array.from({ length: q.d }, (_, i) => `<span class="mk-frseg on2${i < q.c ? ' on' : ''}"></span>`).join('')}</span></div>
    </div>`;
  }
  function frCheck(choice) {
    const q = task.q;
    if (task.k === 'fr3') {
      const pickCmp = q.ask[choice] ? q.ask[choice][0] : null;
      if (pickCmp === q.cmp) return [true, '答對了！' + (q.cmp === 0 ? '它們一樣長，是等值分數。' : '塗色比較長的比較大。')];
      return [false, '再看一次塗色的長度！', q.same ? '分母一樣，每一格一樣大，分子（塗幾格）大的比較大。' : (q.a === q.c ? '分子一樣時，分母越大、每一格越小，所以分母小的比較大。' : '把對齊線移到兩條塗色的尾巴，看誰比較長。')];
    }
    const n = fr.n[q.d] || 0;
    if (n === q.a) return [true, task.k === 'fr2' ? `答對了！${frac(q.given[0], q.given[1])} ＝ ${frac(q.a, q.d)}，一樣長。` : `答對了！${frac(q.a, q.d)} 就是 ${q.d} 格裡塗 ${q.a} 格。`];
    if (task.k === 'fr2') return [false, `現在塗了 ${frac(n, q.d)}，${n < q.a ? '還不夠長' : '太長了'}。`, '用對齊線對準上面塗好那一條的尾巴，看看要塗到第幾格。'];
    return [false, `現在塗了 ${frac(n, q.d)}，要的是 ${frac(q.a, q.d)}。`, `${frac(q.a, q.d)} 的意思：1 條平分成 ${q.d} 格，塗其中 ${q.a} 格。`];
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務流程
  // ════════════════════════════════════════════════════════════════════
  function newQ() {
    const k = task.k;
    if (k.startsWith('pv')) { task.q = pvTask(k); pvSet(...task.q.start); }
    else if (k.startsWith('ck')) {
      task.q = ckTask(k);
      ck.t = task.q.from != null ? task.q.from : norm(task.q.target + pick([-1, 1]) * rnd(2, 20) * 15);
      if (ck.t === task.q.target) ck.t = norm(ck.t + 60);
      ck.snap = 5;
    } else task.q = frTask(k);
    setMsg('', '', '');
  }
  function startTask(k) {
    if (!LEVEL[k]) return false;
    tool = LEVEL[k].tool.id;
    task = { k, i: 0, wrong: 0, firstOk: 0, tried: false, done: null };
    newQ();
    render();
    return true;
  }
  // 回傳 true／false（答對或答錯）；null＝沒在任務中
  function check(choice) {
    if (!task || task.done) return null;
    const k = task.k;
    const [good, m, h] = k.startsWith('pv') ? pvCheck() : k.startsWith('ck') ? ckCheck() : frCheck(choice);
    if (good) {
      if (!task.tried) task.firstOk++;
      setMsg('✅ ' + m, 'good');
      snd('hit');
      task.i++;
      task.tried = false;
      if (task.i >= TASK_N) {
        const r = reward(k);
        task.done = r;
        snd('win');
        try { if (window.PuppyFx && window.PuppyFx.confetti) window.PuppyFx.confetti(); } catch (e) { /* 忽略 */ }
        render();
      } else {
        render();
        const q0 = task.q;
        setTimeout(() => { if (task && task.q === q0 && !task.done) { newQ(); render(); } }, 1100);
      }
      return true;
    }
    task.tried = true;
    task.wrong++;
    setMsg('🤔 ' + m, 'bad', h || '');
    snd('bad');
    render();
    return false;
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  function menuHtml() {
    const d = today();
    return `<div class="card-box mk-menu">
      <div class="section-title"><span>🧱 數學教具箱</span><button class="btn btn-soft pz-quit" id="mkBack">🏠 回數學教室</button></div>
      <p class="section-sub">看得見、摸得到的數學！先「自由玩」，再挑一關「任務挑戰」（一回 ${TASK_N} 題）。每一關每天第一次完成 +${FIRST_XP} 經驗值、+${FIRST_STAR}⭐，也能賺益智遊戲時間。</p>
      <div class="mk-cards">${TOOLS.map(t => `
        <div class="mk-card">
          <div class="mk-cico">${t.icon}</div>
          <div class="mk-cname">${t.name}<small>約 ${t.gr}</small></div>
          <p>${t.desc}</p>
          <button class="btn btn-green" data-tool="${t.id}">✋ 自由玩</button>
          <div class="mk-lvls">${t.levels.map(([k, name, gr]) => `<button class="btn btn-soft mk-lv${d[k] ? ' done' : ''}" data-lv="${k}">${d[k] ? '✅' : '🎯'} ${name}<small>${gr}${d[k] ? `・今天 ${d[k]} 次` : ''}</small></button>`).join('')}</div>
        </div>`).join('')}
      </div>
    </div>`;
  }
  function toolHtml() {
    const T = TOOLS.find(t => t.id === tool);
    const lv = task && LEVEL[task.k];
    let top;
    if (task && task.done) {
      const r = task.done;
      return `<div class="card-box mk-done">
        <h2>${T.icon} ${esc(lv.name)}：${TASK_N} 題都完成了！</h2>
        <div class="mk-stars">${'🌟'.repeat(Math.max(1, Math.min(5, task.firstOk)))}</div>
        <p>一次就答對 <b>${task.firstOk}</b> 題，${task.wrong ? `答錯後訂正 <b>${task.wrong}</b> 次` : '<b>全部一次答對</b>，太厲害了'}！</p>
        <p class="section-sub">${esc(r.note)}</p>
        <div class="mk-row"><button class="btn btn-orange" data-lv="${task.k}">🔁 再一回</button><button class="btn btn-soft" id="mkFree">✋ 自由玩</button><button class="btn btn-soft" id="mkMenu">🧱 回教具箱</button></div>
      </div>`;
    }
    if (task) {
      top = `<div class="mk-task"><span class="mk-tno">第 ${Math.min(task.i + 1, TASK_N)}／${TASK_N} 題</span> ${task.q.text}</div>`;
    } else {
      top = `<div class="mk-task free">✋ <b>自由玩</b>：想怎麼玩都可以。準備好了，就選下面的任務挑戰！
        <div class="mk-row">${T.levels.map(([k, name, gr]) => `<button class="btn btn-soft mk-lv" data-lv="${k}">🎯 ${name}<small>${gr}</small></button>`).join('')}</div></div>`;
    }
    const body = tool === 'pv' ? pvHtml() : tool === 'ck' ? ckHtml() : (task && task.q.same ? frPrepSame(task.q) + frHtml() : frHtml());
    const checkBtn = task && !(task.k === 'fr3') ? `<button class="btn btn-orange mk-check" id="mkCheck">✔ 檢查</button>` : '';
    return `<div class="card-box mk-tool">
      <div class="mk-bar">
        <button class="btn btn-soft pz-quit" id="mkMenu">🧱 回教具箱</button>
        <b class="mk-title">${T.icon} ${T.name}${lv ? `・${esc(lv.name)}` : ''}</b>
        ${task ? '<button class="btn btn-soft" id="mkFree">✋ 改成自由玩</button>' : `<button class="btn btn-soft" id="mkClear">🧹 清空</button>`}
        <button class="btn btn-soft" id="mkMute">${mute ? '🔇' : '🔊'}</button>
      </div>
      ${top}
      ${body}
      <div class="mk-msg ${msgCls}" id="mkMsg">${msg}</div>
      ${hint ? `<div class="mk-hint">💡 ${hint}</div>` : ''}
      ${checkBtn ? `<div class="mk-row">${checkBtn}</div>` : ''}
    </div>`;
  }
  function render() {
    if (!pane) return;
    addStyle();
    pane.innerHTML = tool ? toolHtml() : menuHtml();
    const on = (sel, fn) => pane.querySelectorAll(sel).forEach(el => el.addEventListener('click', fn));
    on('#mkBack', () => { tool = ''; task = null; if (onBack) onBack(); });
    on('#mkMenu', () => { tool = ''; task = null; setMsg(); render(); });
    on('[data-tool]', ev => openTool(ev.currentTarget.dataset.tool));
    on('[data-lv]', ev => startTask(ev.currentTarget.dataset.lv));
    on('#mkFree', () => { task = null; setMsg(); if (tool === 'fr') frReset(); render(); });
    on('#mkClear', () => { if (tool === 'pv') pvDo('clear'); if (tool === 'fr') frReset(); if (tool === 'ck') ck.t = 0; setMsg(); render(); });
    on('#mkMute', () => { mute = !mute; render(); });
    on('#mkCheck', () => check());
    on('[data-ans]', ev => check(+ev.currentTarget.dataset.ans));
    on('[data-pv]', ev => { setMsg(); pvDo(ev.currentTarget.dataset.pv); render(); });
    on('[data-ck]', ev => { ck.t = norm(ck.t + (+ev.currentTarget.dataset.ck)); snd('rotate'); ckPaint(); });
    on('[data-fr]', ev => { const [d, i] = ev.currentTarget.dataset.fr.split(':').map(Number); setMsg(); if (task && task.k === 'fr3') { setMsg('這一題是比大小：按下面的答案按鈕！', 'warn'); render(); return; } frTap(d, i); render(); });
    const dig = pane.querySelector('#mkCkDig'); if (dig) dig.addEventListener('change', () => { ck.digital = dig.checked; ckPaint(); });
    if (tool === 'ck') ckBind();
    if (tool === 'fr') frBindLine();
  }
  function openTool(id) {
    if (!TOOLS.some(t => t.id === id)) return false;
    tool = id; task = null; setMsg();
    if (id === 'fr') frReset();
    if (id === 'pv') pvSet(0, 0, 0);
    if (id === 'ck') { ck.t = 180; ck.digital = true; }
    render();
    return true;
  }

  function addStyle() {
    if (document.getElementById('mathkitStyle')) return;
    const st = document.createElement('style');
    st.id = 'mathkitStyle';
    st.textContent = `
.mk-entry{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(90deg,#fff3e0,#e8f5e9);border:2px solid #ffcc80;border-radius:16px;padding:10px 14px;margin:0 0 10px;font-weight:800;color:#5d4037}
.mk-entry .mk-ei{font-size:1.9rem}
.mk-entry-sym{background:linear-gradient(90deg,#ede7f6,#e3f2fd);border-color:#b39ddb;color:#4527a0}
.mc-subhead{font-weight:900;color:#5d4037;margin:14px 0 2px;font-size:1.08rem}.mk-entry span{flex:1 1 200px;line-height:1.5}
.mk-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:8px}
.mk-card{background:#fffdf8;border:2px solid #f0e2cc;border-radius:18px;padding:12px;text-align:center}
.mk-cico{font-size:2.6rem}.mk-cname{font-size:1.2rem;font-weight:900;color:#4a3b32}.mk-cname small{display:block;font-size:.85rem;color:#8a6d5a;font-weight:700}
.mk-card p{font-size:.92rem;line-height:1.6;color:#5d4a3c;margin:6px 0 10px;min-height:3.2em}
.mk-lvls{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.mk-lv{min-height:46px;display:flex;flex-direction:column;align-items:center;line-height:1.25}.mk-lv small{font-size:.78rem;color:#8a6d5a;font-weight:700}
.mk-lv.done{border-color:#81c784!important;background:#f1f8e9!important}
.mk-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.mk-title{flex:1 1 160px;font-size:1.1rem;color:#4a3b32}
.mk-task{background:#fff8e1;border:2px solid #ffe082;border-radius:14px;padding:8px 12px;margin:0 auto 10px;font-weight:800;line-height:1.7;font-size:1.05rem}
.mk-task.free{background:#f1f8e9;border-color:#c5e1a5}
.mk-tno{display:inline-block;background:#ff8f00;color:#fff;border-radius:999px;padding:1px 10px;margin-right:6px;font-size:.92rem}
.mk-big{font-size:1.45rem;color:#d84315}
.mk-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}.mk-row .btn{min-height:46px}
.mk-check{min-width:160px;font-size:1.1rem}
.mk-msg{min-height:2.8em;line-height:1.4em;display:flex;align-items:center;justify-content:center;font-weight:900;margin:8px 0 4px;font-size:1.08rem;text-align:center;color:#3b3229}
.mk-msg.good{color:#2e7d32}.mk-msg.bad{color:#c62828}.mk-msg.warn{color:#e65100}
.mk-hint{background:#e3f2fd;border:2px solid #90caf9;border-radius:12px;padding:6px 12px;max-width:680px;margin:4px auto;font-weight:700;line-height:1.6}
.mk-tip{text-align:left;margin:8px 0 0}
.mk-done{text-align:center}.mk-done h2{color:#2e7d32}.mk-stars{font-size:2.2rem;letter-spacing:4px}
.mk-chk{display:flex;align-items:center;gap:8px;font-weight:800;justify-content:center;min-height:40px}.mk-chk input{width:22px;height:22px}
/* 位值積木 */
.mk-pv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mk-pvcol{background:#fff;border:3px solid #d7ccc8;border-radius:16px;padding:6px;display:flex;flex-direction:column;align-items:center;min-width:0}
.mk-pv-h{border-color:#90caf9}.mk-pv-t{border-color:#a5d6a7}.mk-pv-o{border-color:#ffcc80}.mk-pvcol.over{border-color:#e53935;box-shadow:0 0 0 3px #ffcdd2}
.mk-pvhead{font-weight:900;font-size:1.05rem;color:#4a3b32}
.mk-pvbox{min-height:150px;width:100%;display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start;justify-content:center;padding:4px 0}
.mk-b100{display:grid;grid-template-columns:repeat(10,1fr);width:58px;height:58px;border:2px solid #1565c0;background:#1565c0;gap:1px}
.mk-b100 i{background:#64b5f6}
.mk-b10{display:grid;grid-template-rows:repeat(10,1fr);width:10px;height:62px;border:2px solid #2e7d32;background:#2e7d32;gap:1px}
.mk-b10 i{background:#81c784}
.mk-b1{width:12px;height:12px;background:#ffb74d;border:2px solid #e65100;border-radius:2px}
.mk-pvn{font-size:2rem;font-weight:900;color:#4a3b32}.mk-pvn small{font-size:.9rem;margin-left:2px}.mk-pvn.over{color:#e53935}
.mk-pvbtn{display:flex;gap:6px;width:100%;justify-content:center}.mk-pvbtn .btn{flex:0 1 64px;min-width:0;padding:4px 0;min-height:48px;font-size:1.4rem;font-weight:900}
.mk-pvex{display:flex;flex-direction:column;gap:4px;margin-top:6px;width:100%}.mk-ex{min-height:40px;font-size:.9rem;padding:4px 6px}
.mk-ex:disabled{opacity:.35}
.mk-pvsum{text-align:center;font-weight:800;font-size:1.1rem;margin-top:10px}.mk-pvsum b{font-size:1.8rem;color:#d84315}
.mk-warn{color:#c62828;font-size:.95rem;margin-top:4px}
@media (max-width:560px){.mk-b100{width:42px;height:42px}.mk-b10{height:46px;width:8px}.mk-b1{width:10px;height:10px}.mk-pvbox{min-height:110px}.mk-ex{font-size:.78rem}}
/* 時鐘 */
.mk-ckwrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:12px;align-items:center}
@media (max-width:720px){.mk-ckwrap{grid-template-columns:1fr}}
.mk-ckface{max-width:400px;width:100%;margin:0 auto}
.mk-clock{display:block;width:100%;height:auto;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
.mk-ckread{background:#fff;border:2px solid #f0e2cc;border-radius:14px;padding:8px;text-align:center;font-weight:800;font-size:1.1rem}
.mk-dig{font-size:2.4rem;font-weight:900;font-family:"Consolas","Courier New",monospace;color:#1e88e5;letter-spacing:2px}
.mk-cknow{background:#ede7f6;border-radius:12px;padding:6px 10px;font-weight:800;margin-bottom:8px;text-align:center}
/* 分數條 */
.mk-frwall{position:relative;background:#fff;border:2px solid #f0e2cc;border-radius:16px;padding:8px;touch-action:pan-y}
.mk-frrow{display:grid;grid-template-columns:76px minmax(0,1fr) 54px;gap:6px;align-items:center;margin:3px 0}
.mk-frrow.dim{opacity:.35}.mk-frrow.focus .mk-frbar{box-shadow:0 0 0 3px #ffb300}
.mk-frlbl{font-weight:800;font-size:.88rem;color:#5d4a3c;text-align:right;white-space:nowrap}
.mk-frbar{display:flex;height:38px;border:2px solid #6d4c41;border-radius:6px;overflow:hidden;background:#fff}
.mk-frseg{flex:1 1 0;min-width:0;border:0;border-right:2px solid #6d4c41;background:#fff8ee;color:#a1887f;font-size:.72rem;font-weight:800;padding:0;cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center}
.mk-frseg:last-child{border-right:0}
.mk-frseg.on{background:#8d5524;color:#fff}.mk-frseg.on2.on{background:#7e57c2}
.mk-frrow.lock .mk-frseg.on{background:#ef6c00}
.mk-frval{font-weight:900;font-size:1.05rem;color:#4a3b32;text-align:center}
.mk-frline{position:absolute;top:4px;bottom:4px;width:0;border-left:3px dashed #e53935;pointer-events:none}
.mk-frpair{background:#ede7f6;border-radius:14px;padding:8px;margin-bottom:8px}
.mk-frac{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1;margin:0 2px;font-style:normal}
.mk-frac i{font-style:normal;padding:0 2px}.mk-frac i:first-child{border-bottom:2px solid currentColor;padding-bottom:1px}
.mk-choice{min-width:120px;font-size:1.1rem}
@media (max-width:560px){.mk-frrow{grid-template-columns:58px minmax(0,1fr) 40px}.mk-frlbl{font-size:.75rem}.mk-frbar{height:32px}}
`;
    document.head.appendChild(st);
  }

  window.PuppyMathKit = {
    mount(hooks) { api = hooks; },
    // 數學教室首頁上面的入口卡
    entryHtml() {
      return `<div class="mk-entry"><span class="mk-ei">🧱🕒🍫</span><span><b>數學教具箱</b>：位值積木、會轉的時鐘、分數條。看得見、摸得到的數學！</span><button class="btn btn-orange" id="mcKit">打開教具箱</button></div>`;
    },
    // 在 el 裡畫教具箱；back：按「回數學教室」時呼叫
    open(el, back, toolId) { pane = el; onBack = back; addStyle(); tool = ''; task = null; setMsg(); if (toolId) openTool(toolId); else render(); },
    isOpen() { return !!pane && !!pane.querySelector('.mk-menu, .mk-tool, .mk-done'); },
    TOOLS, LEVEL,
    _t: { pv, pvDo, pvVal, pvTidy, pvTask, ck, norm, timeZh, timeDig, ckTask, fr, frTap, frTask, startTask, check, task: () => task, newQ, reward, data, today, openTool, setTool: t => { tool = t; }, TASK_N }
  };
  try { addStyle(); } catch (e) { /* 忽略 */ }
})();
