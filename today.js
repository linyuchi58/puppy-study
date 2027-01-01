// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🌟「今天」分頁（v3.23.0 起）
// 把「每天回來要做的事」放在同一頁：錯題複習本（v3.23.0）、20 天成長地圖（v3.24.0）、每週學習小報告（v3.25.0）、雙人對戰入口（v3.26.0，duel.js）、每日三任務（v3.27.0）。之後的版本會再加成長地圖、每週報告、雙人對戰、每日任務。
// 這個檔案只負責畫面；存檔、獎勵都透過 app.js 給的 hooks（getState、save、award…），規則和其他分頁一樣。
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let pane = null, H = null;

  // ── 🗺️ 20 天成長地圖（v3.24.0）──
  // 累積學習天數（不用連續；有拿到經驗值的日子）走到第 N 天，就能在這裡領禮物。大約每 2 天一個。
  // [第幾天, 種類 star／wear, 數值（星星數／裝飾代號）]
  const MAP_STOPS = [
    [1, 'star', 3], [3, 'wear', 'map_clover'], [5, 'star', 5], [7, 'wear', 'map_compass'], [9, 'star', 5],
    [11, 'wear', 'map_rainbow'], [13, 'star', 8], [15, 'wear', 'map_star'], [17, 'star', 8], [20, 'wear', 'map_trophy']
  ];
  const MAP_LEN = 20;
  const MAP_PET = { 10: ['🐕', '三色柯基（累積學習 10 天）'] };   // 原本就有的夥伴解鎖，標在地圖上提醒
  function gmap() {
    const st = H.getState();
    if (!st.gmap || typeof st.gmap !== 'object' || Array.isArray(st.gmap)) st.gmap = {};
    if (!st.gmap.got || typeof st.gmap.got !== 'object' || Array.isArray(st.gmap.got)) st.gmap.got = {};
    return st.gmap;
  }
  function stopGift(stop) {
    if (stop[1] === 'star') return { icon: '⭐', name: `${stop[2]} 顆星星` };
    const r = H.wearOf(stop[2]) || [];
    return { icon: r[1] || '🎁', name: r[2] || '神秘禮物' };
  }
  function mapReady() {
    const days = H.learnDays(), got = gmap().got;
    return MAP_STOPS.filter(s => s[0] <= days && !got[s[0]]);
  }
  function claimStop(day) {
    const stop = MAP_STOPS.find(s => s[0] === day);
    const got = gmap().got;
    if (!stop || got[day] || H.learnDays() < day) return false;
    got[day] = todayStr();
    const g = stopGift(stop);
    if (stop[1] === 'star') {
      H.award(0, stop[2], null, `🗺️ 成長地圖第 ${day} 天的禮物`, `今天／成長地圖第 ${day} 天的禮物`);
    } else {
      H.giveWear(stop[2]);
      H.petSay(`🗺️ 走到成長地圖第 ${day} 天！得到「${g.icon} ${g.name}」，已經幫狗狗戴上了（衣櫃裡可以換）！`, 'happy');
    }
    H.save();
    return true;
  }
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  function mapHtml() {
    const days = H.learnDays(), got = gmap().got;
    const ready = mapReady();
    const next = MAP_STOPS.find(s => s[0] > days);
    const pos = Math.min(days, MAP_LEN);
    let tip;
    if (ready.length) tip = `🎁 有 ${ready.length} 份禮物可以領！按下面發亮的禮物。`;
    else if (next) { const g = stopGift(next); tip = `再學習 <b>${next[0] - days}</b> 天，就能拿到「${g.icon} ${esc(g.name)}」！`; }
    else tip = '🏆 你走完 20 天成長地圖了，是真正的小小探險家！繼續每天學習，狗狗會更愛你。';
    if (!H.learnedToday() && days < MAP_LEN) tip += ' <span class="td-map-today">今天還沒學習：完成一項學習就能往前走一格。</span>';
    const cells = [];
    for (let d = 1; d <= MAP_LEN; d++) {
      const stop = MAP_STOPS.find(s => s[0] === d);
      const reached = d <= days;
      let inner = `<span class="td-day">${d}</span>`, cls = 'td-cell';
      if (reached) cls += ' reached';
      if (d === pos) cls += ' here';
      if (stop) {
        const g = stopGift(stop);
        cls += ' stop';
        if (got[d]) { cls += ' got'; inner += `<span class="td-gift">${g.icon}</span><small>✓ 領過</small>`; }
        else if (reached) { cls += ' ready'; inner += `<span class="td-gift">${g.icon}</span><small>領取！</small>`; }
        else inner += `<span class="td-gift">🎁</span><small>${g.icon}</small>`;
      } else if (MAP_PET[d]) {
        inner += `<span class="td-gift">${MAP_PET[d][0]}</span><small>新夥伴</small>`;
        cls += ' pet';
      }
      if (d === pos) inner += '<span class="td-me" aria-label="你在這裡">🐾</span>';
      const tag = stop && reached && !got[d] ? 'button' : 'div';
      cells.push(`<${tag} class="${cls}" ${tag === 'button' ? `data-stop="${d}" type="button"` : ''} title="${stop ? '第 ' + d + ' 天：' + esc(stopGift(stop).name) : MAP_PET[d] ? esc(MAP_PET[d][1]) : '第 ' + d + ' 天'}">${inner}</${tag}>`);
    }
    // 蛇形：第 2、4 排倒過來，看起來像一條路
    const rows = [];
    for (let r = 0; r < 4; r++) { const row = cells.slice(r * 5, r * 5 + 5); rows.push(`<div class="td-map-row${r % 2 ? ' rev' : ''}">${(r % 2 ? row.reverse() : row).join('')}</div>`); }
    return `
      <div class="card-box td-card">
        <div class="section-title"><span>🗺️ 20 天成長地圖</span><span class="td-pill">已經學習 ${days} 天</span></div>
        <p class="section-sub">每天完成一項學習（英語、打字、心算、益智、打卡都算），就往前走一格，<b>不用連續</b>。大約每 2 天有一份禮物：星星，或只有地圖才拿得到的狗狗裝飾。</p>
        <div class="td-map-tip">${tip}</div>
        <div class="td-map">${rows.join('')}</div>
      </div>`;
  }

  // ── 📊 每週學習小報告（v3.25.0）──
  // 用已經存在裝置裡的紀錄（history、心算、打字、打卡、蓋章）整理成一週一頁，可以列印或截圖給家長看。
  // 不上傳、不另外存資料。一週＝星期一到星期日。
  let weekOff = 0;   // 0＝這一週，-1＝上一週……
  const WD = ['一', '二', '三', '四', '五', '六', '日'];
  function ymd(t) { const z = n => String(n).padStart(2, '0'); return `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}`; }
  function weekDays(off) {
    const t = new Date(); t.setHours(12, 0, 0, 0);
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 7 * (off || 0));   // 這一週的星期一
    const out = [];
    for (let i = 0; i < 7; i++) { out.push(ymd(t)); t.setDate(t.getDate() + 1); }
    return out;
  }
  const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
  function weekStats(off) {
    const st = H.getState(), days = weekDays(off), set = new Set(days);
    const hist = st.history || {}, mdays = (st.mathc && st.mathc.days) || {};
    const r = { days, xp: [], learned: 0, eng: 0, words: 0, math: 0, mathOk: 0, mathWrong: 0, rv: 0, ty: 0, tyMin: 0, tyOk: 0, tyMiss: 0, puzzle: 0, checks: 0, pstamp: 0, tstamp: 0, calm: 0 };
    days.forEach(d => {
      const h = hist[d] || {}, m = mdays[d] || {};
      const x = num(h.xp);
      r.xp.push(x);
      if (x > 0) r.learned += 1;
      r.eng += num(h.english); r.puzzle += num(h.puzzle); r.calm += num(h.calm);
      r.math += Object.values((m && m.plays) || {}).reduce((a, b) => a + num(b), 0);
      r.mathOk += num(m.ok); r.mathWrong += num(m.wrong); r.rv += num(m.rv);
      ['typing', 'zhuyin', 'chinese'].forEach(k => {
        const t = st[k] && st[k].days && st[k].days[d];
        if (t) { r.ty += num(t.lessons); r.tyMin += num(t.ms) / 60000; r.tyOk += num(t.ok); r.tyMiss += num(t.miss); }
      });
      r.checks += Object.keys((st.checkins && st.checkins[d]) || {}).length;
      if (st.parent && st.parent.stamps && st.parent.stamps[d]) r.pstamp += 1;
      if ([st.tstamp, st.tstamp2].some(t => t && t.stamps && t.stamps[d])) r.tstamp += 1;
    });
    Object.values((st.eng && st.eng.words) || {}).forEach(w => { if (w && set.has(w.u)) r.words += 1; });
    r.xpSum = r.xp.reduce((a, b) => a + b, 0);
    r.tyMin = Math.round(r.tyMin);
    return r;
  }
  function pct(a, b) { return a + b > 0 ? Math.round(a / (a + b) * 100) + '%' : '—'; }
  function trend(now, before) {
    if (now > before) return `<span class="td-up">▲ 比上週多 ${now - before}</span>`;
    if (now < before) return `<span class="td-down">▼ 比上週少 ${before - now}</span>`;
    return '<span class="td-same">和上週一樣</span>';
  }
  function dogWords(w, p) {
    if (!w.learned) return weekOff === 0 ? '這一週還沒開始學習，今天就從一小步開始吧！我會一直陪著你。' : '這一週休息了。休息也很重要，下週再一起加油！';
    if (w.learned >= 5) return `這一週學習了 ${w.learned} 天，好厲害！每天一點點，就會越來越強。`;
    if (w.xpSum > p.xpSum) return '比上一週更努力了，我看到你的進步！';
    return `這一週學習了 ${w.learned} 天。下週試試看多來 1 天，我們一起加油！`;
  }
  function reportHtml() {
    const w = weekStats(weekOff), p = weekStats(weekOff - 1);
    const max = Math.max(10, ...w.xp);
    const td = todayStr();
    const bars = w.days.map((d, i) => `<div class="td-bar${d === td ? ' today' : ''}${d > td ? ' future' : ''}">
        <span class="td-bar-v">${w.xp[i] || ''}</span>
        <span class="td-bar-fill" style="height:${Math.round(w.xp[i] / max * 100)}%"></span>
        <span class="td-bar-d">${WD[i]}<small>${mmdd(d)}</small></span></div>`).join('');
    const row = (icon, name, main, sub) => `<div class="td-rep-row"><span class="td-rep-ico">${icon}</span><b>${name}</b><span class="td-rep-main">${main}</span><small>${sub || ''}</small></div>`;
    const name = esc(H.petName ? H.petName() : '狗狗');
    return `
      <div class="card-box td-card td-report" id="tdReport">
        <div class="section-title"><span>📊 每週學習小報告</span>
          <span class="td-week-nav"><button class="chip-btn" id="tdWkPrev" type="button">‹ 上一週</button>
          <b>${mmdd(w.days[0])}～${mmdd(w.days[6])}</b>
          <button class="chip-btn" id="tdWkNext" type="button" ${weekOff >= 0 ? 'disabled' : ''}>下一週 ›</button></span></div>
        <div class="td-rep-top">
          <div><b>${w.learned}</b><span>學習天數（共 7 天）</span>${trend(w.learned, p.learned)}</div>
          <div><b>${w.xpSum}</b><span>經驗值</span>${trend(w.xpSum, p.xpSum)}</div>
        </div>
        <div class="td-bars" aria-label="每天的經驗值">${bars}</div>
        <div class="td-rep-list">
          ${row('🦉', '英語單字', `完成 ${w.eng} 關`, w.words ? `練過 ${w.words} 個單字` : '')}
          ${row('🧮', '心算', `${w.math} 回`, w.mathOk + w.mathWrong ? `答對 ${w.mathOk} 題，正確率 ${pct(w.mathOk, w.mathWrong)}` : '')}
          ${row('🔁', '錯題複習', `${w.rv} 次`, '')}
          ${row('⌨️', '打字', `${w.ty} 回`, w.tyMin || w.tyOk ? `${w.tyMin} 分鐘，正確率 ${pct(w.tyOk, w.tyMiss)}` : '')}
          ${row('🧩', '益智挑戰', `過關 ${w.puzzle} 次`, '')}
          ${row('✅', '自我打卡', `${w.checks} 項`, (w.pstamp || w.tstamp) ? `家長蓋章 ${w.pstamp} 天、老師蓋章 ${w.tstamp} 天` : '')}
        </div>
        <div class="td-rep-dog">🐶 ${name}說：${dogWords(w, p)}</div>
        <div class="td-rep-sign">家長看過了：＿＿＿＿＿＿＿＿　（簽名）</div>
        <div class="td-rep-btns"><button class="btn btn-soft" id="tdPrint" type="button">🖨️ 列印／存成 PDF</button>
          <span class="section-sub" style="margin:0;">也可以截圖傳給家長。這份報告只在這台裝置上，不會上傳。</span></div>
      </div>`;
  }

  function mmdd(day) { return day ? day.slice(5).replace('-', '/') : ''; }

  // ── ✅ 每日三任務（v3.27.0）──
  // 每天從下面的清單挑 3 項（依日期固定挑，同一天每個人都一樣；不是抽獎），三項都完成就能領固定獎勵。
  // 任務完成與否直接看當天的紀錄，不用另外打勾，所以學生沒辦法自己加任務、刷星星。
  // [代號, 圖示, 說明, 目標, 要去的分頁]
  const QUESTS = [
    ['eng', '🦉', '英語單字闖關完成 1 關', 1, 'english'],
    ['engrv', '💪', '英語「錯題複習」1 次', 1, 'english'],
    ['math', '🧮', '數學教室：心算完成 1 回', 1, 'math'],
    ['typing', '⌨️', '打字練習完成 1 回', 1, 'typing'],
    ['puzzle', '🧩', '益智挑戰過關 1 次', 1, 'puzzle'],
    ['checkin', '📝', '自我打卡完成 2 項', 2, 'checkin'],
    ['xp', '✨', '今天賺到 30 經驗值', 30, '']
  ];
  const QUEST_STARS = 3, QUEST_XP = 5;
  function dayIndex(day) { return Math.round(new Date(day + 'T12:00:00').getTime() / 86400000); }
  // 依日期固定挑 3 項：英語、心算／打字、其他各一類輪流，避免三項都同一科
  function questsOf(day) {
    const n = dayIndex(day);
    const A = ['eng', 'engrv'], B = ['math', 'typing'], C = ['puzzle', 'checkin', 'xp', 'math', 'typing'];
    const a = A[n % A.length], b = B[Math.floor(n / 2) % B.length];
    let c = C[n % C.length];
    if (c === b) c = C[(n + 1) % C.length] === b ? C[(n + 2) % C.length] : C[(n + 1) % C.length];
    return [a, b, c].map(id => QUESTS.find(q => q[0] === id));
  }
  function questProgress(id, day) {
    const st = H.getState();
    const h = (st.history || {})[day] || {};
    if (id === 'eng') return Math.max(0, num(h.english) - num(h.review) - num(h.lang));
    if (id === 'engrv') return num(h.review);
    if (id === 'math') { const m = (st.mathc && st.mathc.days && st.mathc.days[day]) || {}; return Object.values(m.plays || {}).reduce((x, y) => x + num(y), 0) + num(m.rv); }
    if (id === 'typing') return ['typing', 'zhuyin', 'chinese'].reduce((x, k) => x + num(st[k] && st[k].days && st[k].days[day] && st[k].days[day].lessons), 0);
    if (id === 'puzzle') return num(h.puzzle);
    if (id === 'checkin') return Object.keys((st.checkins && st.checkins[day]) || {}).length;
    if (id === 'xp') return num(h.xp);
    return 0;
  }
  function questData() {
    const st = H.getState();
    if (!st.quest || typeof st.quest !== 'object' || Array.isArray(st.quest)) st.quest = {};
    if (!st.quest.days || typeof st.quest.days !== 'object') st.quest.days = {};
    Object.keys(st.quest.days).sort().slice(0, -60).forEach(k => { delete st.quest.days[k]; });
    return st.quest;
  }
  function questStatus(day) {
    day = day || todayStr();
    const list = questsOf(day).map(q => { const p = questProgress(q[0], day); return { q, p: Math.min(p, q[3]), done: p >= q[3] }; });
    const all = list.every(x => x.done);
    const claimed = !!questData().days[day];
    return { day, list, all, claimed, ready: all && !claimed };
  }
  function claimQuest() {
    const s = questStatus();
    if (!s.ready) return false;
    const qd = questData();
    qd.days[s.day] = 1;
    qd.total = (qd.total || 0) + 1;
    H.award(QUEST_XP, QUEST_STARS, null, '✅ 今天的三個任務全部完成', '今天／三個任務全部完成');
    return true;
  }
  function questHtml() {
    const s = questStatus();
    const doneN = s.list.filter(x => x.done).length;
    const rows = s.list.map(({ q, p, done }) => `
      <div class="td-q-row${done ? ' done' : ''}">
        <span class="td-q-ico">${done ? '✔️' : q[1]}</span>
        <span class="td-q-txt">${esc(q[2])}${q[3] > 1 ? `<small>${p}／${q[3]}</small>` : ''}</span>
        ${done ? '<span class="td-q-ok">完成</span>' : q[4] ? `<button class="btn btn-soft td-q-go" type="button" data-qgo="${q[4]}">去做 ›</button>` : '<span class="td-q-wait">學什麼都算</span>'}
      </div>`).join('');
    let foot;
    if (s.claimed) foot = '<div class="td-q-claimed">🎉 今天的任務都完成了，也領過獎勵了！明天會換新的任務。</div>';
    else if (s.all) foot = `<button class="btn btn-orange td-q-claim" id="tdQuestClaim" type="button">🎁 領取獎勵：+${QUEST_STARS}⭐、+${QUEST_XP} 經驗值</button>`;
    else foot = `<div class="section-sub" style="margin:6px 0 0;">三項都完成就能領 +${QUEST_STARS}⭐、+${QUEST_XP} 經驗值。</div>`;
    return `
      <div class="card-box td-card td-quest">
        <div class="section-title"><span>✅ 今天的三個任務</span><span class="td-pill">${doneN}／3</span></div>
        ${rows}
        ${foot}
      </div>`;
  }

  // ── 🔁 錯題複習本（v3.23.0）──
  function reviewHtml() {
    const e = H.engReview ? H.engReview() : { due: 0, mistakes: 0 };
    const m = window.PuppyMath && window.PuppyMath.reviewStats ? window.PuppyMath.reviewStats() : { due: 0, total: 0, grad: 0, next: '' };
    const eDue = e.due + e.mistakes;
    const row = (icon, name, due, sub, id) => `
      <div class="td-rv-row${due ? ' due' : ''}">
        <span class="td-rv-ico">${icon}</span>
        <span class="td-rv-txt"><b>${name}</b><small>${sub}</small></span>
        ${due ? `<button class="btn btn-orange" id="${id}">複習 ${due} 題</button>` : '<span class="td-rv-ok">✔ 今天沒有</span>'}
      </div>`;
    const mSub = m.total
      ? `還有 ${m.total} 題在本子裡${m.grad ? `，已經畢業 ${m.grad} 題` : ''}${!m.due && m.next ? `，下一次 ${mmdd(m.next)}` : ''}`
      : '心算答錯的題目會自動收進來';
    const eSub = e.mistakes ? `剛答錯的 ${e.mistakes} 個字＋該複習的字` : '英語單字闖關答錯的字、快忘記的字';
    return `
      <div class="card-box td-card">
        <div class="section-title"><span>🔁 錯題複習本</span><span class="td-pill">${eDue + m.due ? `今天 ${eDue + m.due} 題` : '今天都複習完了'}</span></div>
        <p class="section-sub">答錯的題目隔 <b>1 天、3 天、7 天</b>再出一次，三次都一次答對就「畢業」，不會再出現。錯了沒關係，記起來最重要！</p>
        ${row('🧮', '心算', m.due, mSub, 'tdRvMath')}
        ${row('🦉', '英語單字', eDue, eSub, 'tdRvEng')}
      </div>`;
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.52.0 📋 今天拿到星星的紀錄（老師 12-09 要求：老師巡堂時看學生今天做了哪些項目、有沒有只在遊樂場）
  //  資料在 app.js 的 state.daylog（window.PuppyDayLog.today() 依時間排好）
  // ════════════════════════════════════════════════════════════════════
  let logOpen = false;
  function logItems() { try { return window.PuppyDayLog ? window.PuppyDayLog.today() : []; } catch (e) { return []; } }
  function hhmm(t) { const d = new Date(t || 0); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function logHtml() {
    const items = logItems();
    const learn = items.filter(x => x.k !== 'play'), play = items.filter(x => x.k === 'play');
    const total = learn.reduce((n, x) => n + (+x.s || 0), 0);
    const playN = play.reduce((n, x) => n + (+x.n || 1), 0), spent = play.reduce((n, x) => n + (+x.s || 0), 0);
    const sub = items.length ? `📚 學習 ${learn.length} 項・得 ⭐${total}　🎾 玩耍 ${playN} 次${spent ? `・花 ⭐${spent}` : ''}` : '今天還沒有';
    const btn = `<button class="btn td-log-btn${logOpen ? ' open' : ''}" id="tdLogBtn" type="button" aria-expanded="${logOpen}">
        <span class="td-log-btn-main">📋 今天的學習和玩耍紀錄</span>
        <span class="td-log-btn-sub">${sub}　${logOpen ? '收起 ▲' : '打開看 ▼'}</span></button>`;
    if (!logOpen) return btn;
    let i = 0;
    const rows = items.length ? items.map(x => x.k === 'play'
      ? `<li class="td-log-row play">
        <span class="td-log-n"></span>
        <span class="td-log-t">${hhmm(x.t)}</span>
        <span class="td-log-p"><span class="td-log-tag play">🎾 玩耍</span>${esc(x.p)}${(+x.n || 1) > 1 ? ` <b class="td-log-x">×${x.n}</b>` : ''}</span>
        <span class="td-log-s">${+x.s ? `−⭐${x.s}` : '免費'}</span></li>`
      : `<li class="td-log-row">
        <span class="td-log-n">${++i}</span>
        <span class="td-log-t">${hhmm(x.t)}</span>
        <span class="td-log-p"><span class="td-log-tag">📚 學習</span>${esc(x.p)}${(+x.a || 0) < (+x.s || 0) ? '<small>（以前就拿過這些星星，這次是複習，總星星沒有再加）</small>' : ''}</span>
        <span class="td-log-s">⭐${+x.s || 0}</span></li>`).join('')
      : '<li class="td-log-empty">今天還沒有紀錄。完成數學教室、英語、英打、益智挑戰、實驗室、好習慣打卡……拿到星星，或是陪夥伴玩耍，都會依時間記在這裡。</li>';
    return `${btn}<div class="td-log" id="tdLog"><ol class="td-log-list">${rows}</ol>
        <p class="td-log-tip">📚 學習＝拿到星星的項目（有編號）；🎾 玩耍＝陪夥伴玩耍、才藝、商店、衣櫃（灰藍色）。學習從 v3.52.0、玩耍從 v3.53.1 開始記錄。</p></div>`;
  }

  function render() {
    if (!pane || !H) return;
    pane.innerHTML = `
      <div class="td-head card-box">
        <div class="section-title"><span>🌟 今天</span><span class="td-pill">🔥 連續 ${(H.getState().streak || {}).n || 0} 天</span></div>
        <p class="section-sub">每天回來先看這一頁：今天的任務、該複習什麼、成長地圖走到哪裡，一眼就知道。</p>
        ${window.PuppyBug ? window.PuppyBug.cardHtml() : ''}
        ${logHtml()}
      </div>
      ${window.PuppyQuiz ? window.PuppyQuiz.cardHtml() : ''}
      ${window.PuppyClaw ? window.PuppyClaw.bannerHtml(true) : ''}
      ${window.PuppyStory ? window.PuppyStory.cardHtml() : ''}
      ${questHtml()}
      ${reviewHtml()}
      ${mapHtml()}
      ${window.PuppyDuel ? window.PuppyDuel.cardHtml() : ''}
      ${window.PuppyArcade ? window.PuppyArcade.cardHtml() : ''}
      <div class="card-box" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <div style="font-size:2.4rem;">🏡</div>
        <div style="flex:1;min-width:200px;"><div class="section-title">小狗樂園</div>
        <p class="section-sub" style="margin:0;">點泡泡、畫畫、描一描、找一找。聽聲音就會玩，慢慢來，沒有時間限制。（全螢幕；這裡不算星星）</p></div>
        <a class="btn btn-green" id="tdPark" href="./park.html" style="text-decoration:none;">進去玩</a>
      </div>
      ${reportHtml()}`;
    const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
    if (window.PuppyBug) window.PuppyBug.bind(pane, () => { if (pane.style.display !== 'none') render(); });
    on('#tdLogBtn', () => { logOpen = !logOpen; render(); });
    on('#tdPark', e => { if (window.PuppyParkOpen) { e.preventDefault(); window.PuppyParkOpen(); } });
    on('#tdRvMath', () => H.goMathReview());
    on('#tdRvEng', () => H.goEnglishReview());
    if (window.PuppyDuel) window.PuppyDuel.bindCard(pane, render);
    if (window.PuppyArcade) window.PuppyArcade.bindCard(pane, render);   // v3.103.0 🎪 挑戰遊樂場
    if (window.PuppyStory) window.PuppyStory.bindCard(pane, render);   // v3.43.0 📖 汪汪冒險故事
    pane.querySelectorAll('[data-qgo]').forEach(b => b.addEventListener('click', () => H.switchTab(b.dataset.qgo)));
    on('#tdQuestClaim', () => { if (claimQuest()) render(); });
    on('#tdWkPrev', () => { weekOff -= 1; render(); });
    on('#tdWkNext', () => { if (weekOff < 0) { weekOff += 1; render(); } });
    on('#tdPrint', () => {
      // 把報告複製一份放在 body 最外層，列印時只印這一份（其他全部藏起來）
      let box = document.getElementById('tdPrintBox');
      if (!box) { box = document.createElement('div'); box.id = 'tdPrintBox'; document.body.appendChild(box); }
      const rep = pane.querySelector('#tdReport');
      box.innerHTML = rep ? rep.outerHTML.replace('id="tdReport"', 'id="tdReportPrint"') : '';
      document.body.classList.add('td-printing');
      const done = () => { document.body.classList.remove('td-printing'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      try { window.print(); } catch (e) { /* 忽略 */ }
      setTimeout(done, 1500);
    });
    pane.querySelectorAll('[data-stop]').forEach(b => b.addEventListener('click', () => { if (claimStop(+b.dataset.stop)) render(); }));
  }

  // 底部導覽列「今天」上的小紅點：今天要複習的題數
  function badgeCount() {
    try {
      const e = H.engReview ? H.engReview() : { due: 0, mistakes: 0 };
      const m = window.PuppyMath && window.PuppyMath.reviewStats ? window.PuppyMath.reviewStats() : { due: 0 };
      return e.due + e.mistakes + m.due + mapReady().length + (questStatus().ready ? 1 : 0) + (window.PuppyStory ? window.PuppyStory.readyCount() : 0);
    } catch (err) { return 0; }
  }

  window.PuppyToday = {
    mount(el, hooks) { pane = el; H = hooks; },
    show() { render(); },
    badgeCount,
    _t: { render, logHtml, setLogOpen: v => { logOpen = !!v; }, QUESTS, questsOf, questProgress, questStatus, claimQuest, questData, weekDays, weekStats, setWeek: n => { weekOff = n; }, MAP_STOPS, mapReady, claimStop, gmap }
  };
})();
