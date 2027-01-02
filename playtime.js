// 《汪汪小精靈 學習小伙伴》⏰ 益智遊戲每日時間（v3.39.0，老師 11-30 決定）
//   ・益智挑戰每天基本 BASE_MIN 分鐘。
//   ・完成英語、心算、打字、實驗室的關卡：每關 +PER_LEVEL_MIN 分鐘；同一關每天只算一次；這部分每天最多 LEVEL_CAP_MIN 分鐘。
//   ・v3.40.0：親密度等級每升一級（所有夥伴裡最高的那一級），每天多 PER_LV_MIN 分鐘（Lv1 不加）；
//     v3.86.1（老師 12-21）：Lv2～Lv5 每級 +2 分，超過 Lv5 每級 +1 分；「基本＋親密度」合計最多 BOND_TOTAL_MAX 分鐘
//     （基本 8 分：Lv5＝16 分、Lv9＝20 分到頂），
//     避免等級高了就不想學習。時間條寫出「最高親密度 LvX（是哪一隻）」，不會以為只看狗狗。
//     基本＋等級＋學習加時合計每天最多 DAY_MAX_MIN 分鐘。
//   ・老師蓋章給的星星：1 顆星 ＝ STAR_MIN 分鐘，這部分可以超過每日上限。
//   ・沒用完的時間不留到隔天，每天重算。
//   ・只有「益智挑戰」分頁裡正在玩一局、而且畫面沒有切走時才扣時間；在選單看不扣。
//   ・v3.46.0（老師 12-01）：學生超過 IDLE_SEC 秒沒有任何操作（點、觸控、拖曳、滑鼠移動、按鍵、滾輪），
//     就暫停扣時間（可能被叫去做別的事），時間列顯示「⏸ 暫停中」；一有操作馬上恢復。遊戲自己的動畫不算操作。
//   ・時間用完時：正在玩的那一局可以玩完，玩完就鎖，狗狗提示「去學習區賺時間吧」。
//   ・v3.55.0（老師 12-11）：沒有輸入同步碼（沒註冊、在共用電腦上玩）的學生：
//     每天基本 GUEST_BASE_MIN 分鐘、親密度不加時間；只有 GUEST_MIN_GR 年級以上（高年級等級）的學習關卡才加時間。
//     有輸入同步碼的學生：照原本規則，但做「比自己程度簡單太多」的數學課（easy）不加時間。
//     earn(key, name, opt)：opt.gr＝這一關約幾年級（沒給＝不分年級，照舊算）、opt.easy＝對這位學生太簡單。
// 紀錄在 state.playtime.days['YYYY-MM-DD'] = { used: 已玩秒數, lv: { 關卡代號: 1 }, bonus: 老師星星換來的分鐘 }，只留 7 天。
// 雲端合併用 cloud_merge.js 原本的規則：數字取大的、關卡兩邊都留（同一天兩台裝置玩的秒數取大的，不會相加）。
(function () {
  'use strict';

  const BASE_MIN = 8;
  const PER_LEVEL_MIN = 2;
  const LEVEL_CAP_MIN = 20;
  const STAR_MIN = 1;
  const PER_LV_MIN = 2;       // v3.86.1：最高親密度 Lv2～Lv5 每升一級，每天多 2 分鐘（Lv1 不加；v3.40.0 原本 3 分）
  const SLOW_FROM_LV = 5;     // v3.86.1：超過 Lv5 之後……
  const PER_LV_MIN_HI = 1;    //          ……每升一級只多 1 分鐘
  const BOND_TOTAL_MAX = 20;  // v3.86.1：基本＋親密度加的時間，合計每天最多 20 分鐘（學習加時、老師星星另外算）
  const DAY_MAX_MIN = 60;     // v3.40.0：基本＋等級＋學習加時，每天最多 60 分鐘（老師星星可以超過）
  const KEEP_DAYS = 7;
  const SAVE_EVERY = 15;      // 玩的時候每 15 秒存一次
  const IDLE_SEC = 30;        // v3.46.0：超過 30 秒沒有操作就暫停扣時間
  const GUEST_BASE_MIN = 5;   // v3.55.0：沒輸入同步碼的學生，每天基本 5 分鐘
  const GUEST_MIN_GR = 5;     // v3.55.0：沒輸入同步碼的學生，5 年級以上的關卡才加時間
  let guestOverride = null;   // 自動測試用：true／false 強制當成訪客／已登入
  // 沒有輸入同步碼（沒註冊）＝訪客。這台沒有開雲端同步（例如自動測試、沒設定雲端）就照原本規則。
  function guest() {
    if (guestOverride !== null) return guestOverride;
    try {
      const C = window.PuppyCloud;
      if (!C || !C.on) return false;
      return !(C.signedIn && C.signedIn());
    } catch (e) { return false; }
  }

  let api = null;
  const WRAP = 120; let wrapT = 0;   // v3.180.0（老師 2027-01-02）：會存進度的遊戲（十字繡、寶石畫），時間到多給 2 分鐘收尾，再自動存檔離開
  let grace = false;          // 時間用完那一刻正在玩的那一局：可以玩完
  let wasPlaying = false;
  let unsaved = 0;
  let ticker = 0;
  let bar = null;
  let warned = {};            // 這一天已經提醒過的「剩 1 分鐘」等
  let lastInput = Date.now(); // v3.46.0：最後一次操作的時間
  let paused = false;         // v3.46.0：正在玩但閒置太久 → 暫停扣時間
  function poke() {
    lastInput = Date.now();
    if (paused) { paused = false; refresh(); }
  }
  function idle() { return Date.now() - lastInput > IDLE_SEC * 1000; }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }

  function data() {
    const st = api ? api.getState() : null;
    if (!st) return null;
    if (!st.playtime || typeof st.playtime !== 'object' || Array.isArray(st.playtime)) st.playtime = {};
    const p = st.playtime;
    if (!p.days || typeof p.days !== 'object' || Array.isArray(p.days)) p.days = {};
    return p;
  }
  function today() {
    const p = data();
    if (!p) return { used: 0, lv: {}, bonus: 0 };
    const td = todayStr();
    let d = p.days[td];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = p.days[td] = {};
    if (!d.lv || typeof d.lv !== 'object' || Array.isArray(d.lv)) d.lv = {};
    if (typeof d.used !== 'number' || !isFinite(d.used) || d.used < 0) d.used = 0;
    if (typeof d.bonus !== 'number' || !isFinite(d.bonus) || d.bonus < 0) d.bonus = 0;
    Object.keys(p.days).sort().slice(0, -KEEP_DAYS).forEach(k => { delete p.days[k]; });
    return d;
  }

  // v3.86.1：親密度 Lv 多幾分鐘（還沒套「基本＋親密度最多 20 分」）
  function bondMin(lv) {
    return Math.max(0, Math.min(lv, SLOW_FROM_LV) - 1) * PER_LV_MIN + Math.max(0, lv - SLOW_FROM_LV) * PER_LV_MIN_HI;
  }
  function nextLvMin(lv) { return lv < SLOW_FROM_LV ? PER_LV_MIN : PER_LV_MIN_HI; }
  // v3.86.1：最高親密度是哪一隻（拿不到就只寫等級）
  function topPetTxt() {
    try {
      const t = api && api.topPet ? api.topPet() : null;
      if (t && t.name) return `（${t.icon || ''}${esc(t.name)}）`;
    } catch (e) { /* 忽略 */ }
    return '';
  }
  function petLevel() {
    let lv = 1;
    try { if (api && api.level) lv = Math.max(1, Math.floor(+api.level() || 1)); } catch (e) { /* 忽略 */ }
    return lv;
  }
  // 今天的時間（單位：秒）
  function info() {
    const d = today();
    const levels = Object.keys(d.lv).length;
    const levelMin = Math.min(LEVEL_CAP_MIN, levels * PER_LEVEL_MIN);
    const bonusMin = d.bonus * STAR_MIN;
    const lv = petLevel();
    const g = guest();
    const base = g ? GUEST_BASE_MIN : BASE_MIN;
    const lvMinRaw = g ? 0 : bondMin(lv);   // v3.55.0：訪客在共用電腦上，親密度不加時間
    const lvCap = Math.max(0, BOND_TOTAL_MAX - base);             // v3.86.1：基本＋親密度最多 20 分
    const lvMin = Math.min(lvCap, lvMinRaw);
    const lvFull = !g && lvMinRaw >= lvCap;
    const capped = Math.min(DAY_MAX_MIN, base + lvMin + levelMin);
    const total = (capped + bonusMin) * 60;
    const left = Math.max(0, total - d.used);
    return { total, used: d.used, left, levels, levelMin, levelFull: levelMin >= LEVEL_CAP_MIN, bonusMin, lv, lvMin, lvFull, dayMax: capped >= DAY_MAX_MIN, guest: g, base };
  }
  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  function fmtMin(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return s ? `${m} 分 ${s} 秒` : `${m} 分鐘`;
  }

  function say(msg) { try { if (api && api.petSay) api.petSay(msg); } catch (e) { /* 忽略 */ } }
  function save() { unsaved = 0; try { if (api && api.save) api.save(); } catch (e) { /* 忽略 */ } }

  // 完成一個學習關卡（英語、心算、打字、實驗室）：同一關每天只算一次
  // 回傳加了幾分鐘（0＝今天這一關算過了，或今天關卡加時已經滿了，或這一關不算時間）
  // v3.55.0：opt.gr＝這一關約幾年級；opt.easy＝對這位學生太簡單（數學）
  let lastNo = 0;
  function noTime(msg) {
    // 同一則提醒 20 秒內不重複講
    if (Date.now() - lastNo < 20000) return 0;
    lastNo = Date.now();
    setTimeout(() => say(msg), 2600);
    return 0;
  }
  function counts(opt) {
    opt = opt || {};
    const gr = +opt.gr;
    if (guest()) {
      if (!(gr >= GUEST_MIN_GR)) return 'guest';
    } else if (opt.easy) return 'easy';
    return '';
  }
  function earn(key, name, opt) {
    if (!api || !key) return 0;
    const why = counts(opt);
    if (why === 'guest') return noTime(`⏰ 還沒輸入同步碼，要完成 ${GUEST_MIN_GR} 年級以上的關卡，益智遊戲時間才會增加喔！`);
    if (why === 'easy') return noTime('⏰ 這門課對你來說太簡單了，不會增加益智遊戲時間。挑戰難一點的課程吧！');
    const d = today();
    key = String(key);
    if (d.lv[key]) return 0;
    const before = info();
    d.lv[key] = 1;
    const after = info();
    const add = Math.round((after.levelMin - before.levelMin));
    save();
    refresh();
    if (add > 0) {
      setTimeout(() => say(`⏰ ${name ? '完成「' + name + '」，' : ''}益智遊戲時間 +${add} 分鐘！今天還可以玩 ${fmtMin(after.left)}。`), 2600);
    }
    return add;
  }
  // 老師蓋章給的星星：1 顆星 = 1 分鐘（可以超過每日上限）
  function addBonus(stars) {
    stars = Math.max(0, Math.round(+stars || 0));
    if (!api || !stars) return 0;
    const d = today();
    d.bonus += stars;
    save();
    refresh();
    const add = stars * STAR_MIN;
    setTimeout(() => say(`⏰ 老師給的 ${stars}⭐，益智遊戲時間也 +${add} 分鐘！`), 2600);
    return add;
  }

  // v3.169.0：🎡 遊樂場玩設施的時間也算在這裡（funfair.js）。超過的不扣：用掉的最多到剛好用完，之後學習賺的時間不會被吃掉
  function spend(sec) {
    if (!api || !(sec > 0)) return;
    const left = info().left, n = Math.min(sec, left);
    if (n <= 0) return;
    today().used += n; unsaved += n;
    if (n >= left || unsaved >= SAVE_EVERY) save();
    refresh();
  }

  function pz() { return window.PuppyPuzzle || null; }
  function puzzleShown() {
    const el = document.getElementById('tab-puzzle');
    return !!el && el.style.display !== 'none' && !!el.getClientRects().length;
  }
  function locked() { return info().left <= 0; }
  function wraps() { const P = pz(); return !!(P && P.canResume && P.canResume()); }

  // 每秒：正在玩就扣時間；時間到了就處理鎖定
  function tick() {
    if (!api) return;
    const P = pz();
    const before0 = info().left;   // 這一秒開始的時候還有沒有時間
    const playing = !!(P && P.isPlaying && P.isPlaying()) && !(P.isFree && P.isFree());   // v3.180.0：教學不扣時間（踩地雷、十字繡的教學以前會扣）
    const shown = puzzleShown();
    // v3.46.0：剛開始玩的那一刻算一次操作（從選單點進去）
    if (playing && !wasPlaying) lastInput = Math.max(lastInput, Date.now() - 1000);
    paused = !!(playing && shown && !document.hidden && idle());
    const writing = !!(window.PuppyBug && window.PuppyBug.writing());   // v3.108.0：正在寫問題回報，不扣遊戲時間
    if (playing && shown && !document.hidden && !paused && !writing) {
      const before = info().left;
      const d = today();
      d.used += 1;
      unsaved++;
      const left = before - 1;
      if (before > 0 && left <= 0) {
        // 剛剛用完：這一局可以玩完
        grace = true; wrapT = 0;
        save();
        say(wraps() ? '⏰ 今天的益智遊戲時間用完了！再給你 2 分鐘收尾，時間到會自動存檔，下次可以接著做。' : '⏰ 今天的益智遊戲時間用完了！這一局可以玩完，玩完就去學習區賺時間吧！');
      } else if (left === 60 && !warned['1m' + todayStr()]) {
        warned['1m' + todayStr()] = 1;
        say('⏰ 益智遊戲時間只剩 1 分鐘囉！');
      }
      if (unsaved >= SAVE_EVERY) save();
    }
    // 時間用完、這一局玩完了 → 鎖起來
    if (locked()) {
      if (!playing) {
        if (wasPlaying || grace) { grace = false; save(); }
        // 這一局玩完回到選單 → 換成休息卡（看結果畫面時先不打擾）
        if (shown && P && P.atHome && P.atHome() && !document.querySelector('#tab-puzzle .pt-lock')) P.show();
      } else if (grace && shown && !document.hidden && wraps() && before0 <= 0 && ++wrapT >= WRAP) {
        grace = false; if (P.stop) P.stop();   // 離開前遊戲會自己存檔
        say('💾 幫你存好了！下次有遊戲時間，再接著做。現在去學習區賺時間吧！');
      } else if (grace && wraps() && wrapT === WRAP - 30 && !warned['w' + todayStr()]) {
        warned['w' + todayStr()] = 1; say('⏰ 再 30 秒就要存檔離開囉！');
      } else if (!grace && shown) {
        // 時間已經用完還開新的一局：回到休息卡
        if (P && P.stop) P.stop();
        say('⏰ 今天的益智遊戲時間用完了，去學習區賺時間吧！完成英語、心算、打字、實驗室的關卡，每關 +2 分鐘。');
      }
    } else {
      grace = false;
    }
    wasPlaying = playing;
    refresh();
  }

  // ── 畫面最上面的時間列 ──
  let more = null;
  function ensureBar() {
    if (bar && bar.isConnected) return bar;
    const pane = document.getElementById('tab-puzzle');
    if (!pane || !pane.parentNode) return null;
    bar = document.getElementById('ptBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ptBar';
      bar.className = 'pt-bar pt-top';
      bar.setAttribute('role', 'status');
      pane.parentNode.insertBefore(bar, pane);
      more = document.createElement('div');
      more.id = 'ptMore';
      more.className = 'pt-bar pt-more';
      pane.parentNode.insertBefore(more, pane);
    }
    return bar;
  }
  function barHtml() {
    const t = info();
    const P = pz();
    if (P && P.isFree && P.isFree()) return `<span class="pt-ico">📗</span><span class="pt-main"><b>小教室不扣時間，放心慢慢學！</b></span><span class="pt-keep">⏸ 遊戲時間停在 <b>${fmt(t.left)}</b></span>@@`;
    const wl = grace && wraps() ? WRAP - wrapT : 0;
    if (wl > 0) return `<span class="pt-ico">💾</span><span class="pt-main">收尾時間 <b class="pt-left low">${fmt(wl)}</b></span>　會自動存檔@@`;
    const pct = t.total ? Math.max(0, Math.min(100, Math.round(t.left / t.total * 100))) : 0;
    const lvTxt = t.levelFull ? `學習加時已滿 ${LEVEL_CAP_MIN} 分` : `學習加時 ${t.levelMin}／${LEVEL_CAP_MIN} 分`;
    const lvLine = t.guest
      ? `<span class="pt-lv pt-guest">🔑 還沒輸入同步碼：每天基本 <b>${GUEST_BASE_MIN} 分鐘</b>，要完成 <b>${GUEST_MIN_GR} 年級以上</b>的關卡才會加時間（輸入同步碼就照一般規則）</span>`
      : `<span class="pt-lv">💕 最高親密度 <b>Lv${t.lv}</b>${topPetTxt()}：每天多 <b>${t.lvMin} 分鐘</b>${t.lvFull ? `　已加滿（基本＋親密度最多 ${BOND_TOTAL_MAX} 分），多學習還能再賺時間！` : `　升到 Lv${t.lv + 1} 再多 ${nextLvMin(t.lv)} 分鐘！`}<small class="pt-lv-note">　看所有寵物裡最高的那隻，換帶別隻不會變少</small></span>`;
    return `<span class="pt-ico">⏰</span>
      <span class="pt-main">今天還可以玩 <b class="pt-left${t.left <= 60 ? ' low' : ''}">${t.left > 0 ? fmt(t.left) : '0:00'}</b></span>${paused ? `<span class="pt-pause">⏸ 暫停中（${IDLE_SEC} 秒沒有操作，不扣時間；點一下就繼續）</span>` : ''}
      <span class="pt-meter"><i style="width:${pct}%"></i></span>@@<span class="pt-sub">基本 ${t.base} 分｜${lvTxt}${t.bonusMin ? `｜老師星星 +${t.bonusMin} 分` : ''}${t.dayMax ? `｜已達每天最多 ${DAY_MAX_MIN} 分` : ''}</span>
      ${lvLine}`;
  }
  let lastHtml = '';
  function refresh() {
    const b = ensureBar();
    if (!b) return;
    const show = puzzleShown();
    b.style.display = show ? '' : 'none';
    if (more) more.style.display = b.style.display;
    if (!show) return;
    const h = barHtml();
    if (h !== lastHtml) { const [top, rest] = h.split('@@'); b.innerHTML = top; if (more) more.innerHTML = rest; lastHtml = h; }
    const tb = document.querySelector('.topbar');
    b.style.top = (tb ? tb.offsetHeight : 0) + 'px';
    const P = pz(), free = !!(P && P.isFree && P.isFree());
    b.classList.toggle('pt-free', free);
    b.classList.toggle('pt-out', !free && info().left <= 0);
    b.classList.toggle('pt-paused', paused);
  }

  // 益智挑戰首頁：時間用完時換成這張休息卡
  function lockHtml() {
    const t = info();
    const canEarn = !t.levelFull;
    return `
      <div class="card-box pt-lock">
        <div class="pt-lock-dog">🐶💤</div>
        <h3>今天的益智遊戲時間用完了！</h3>
        <p>${canEarn && t.guest
          ? `還沒輸入同步碼，要完成 <b>${GUEST_MIN_GR} 年級以上</b>的關卡才會加時間：例如數學教室 5、6 年級的課程、實驗室的槓桿／光線／透鏡／對稱、英語的國中程度、中文打字和打字總複習。每一關 <b>+${PER_LEVEL_MIN} 分鐘</b>（同一關每天算一次）。`
          : canEarn
          ? `去學習區賺時間吧！完成<b>英語、數學、打字、國語、實驗室、電腦教室</b>的關卡，每一關 <b>+${PER_LEVEL_MIN} 分鐘</b>（同一關每天算一次，今天還可以再賺 <b>${LEVEL_CAP_MIN - t.levelMin} 分鐘</b>）。`
          : `今天學習加時已經賺滿 ${LEVEL_CAP_MIN} 分鐘了，好厲害！明天再來玩吧。老師蓋章的星星還可以再加時間喔！`}</p>
        <div class="pt-lock-go">
          <button class="btn btn-orange" data-pt-go="lang">🌍 外語教室</button>
          <button class="btn btn-orange" data-pt-go="math">🧮 心算</button>
          <button class="btn btn-orange" data-pt-go="typing">⌨️ 打字</button>
          <button class="btn btn-orange" data-pt-go="mandarin">📚 國語教室</button>
          <button class="btn btn-orange" data-pt-go="lab">🔬 實驗室</button>
        </div>
        ${roomsHtml()}
        <p class="section-sub">${t.guest
          ? `還沒輸入同步碼：每天基本 ${GUEST_BASE_MIN} 分鐘，親密度不加時間。到「同步碼」那一頁登入，就是每天基本 ${BASE_MIN} 分鐘，最高親密度 Lv5 以前每升一級多 ${PER_LV_MIN} 分鐘、之後每級多 ${PER_LV_MIN_HI} 分鐘（基本＋親密度最多 ${BOND_TOTAL_MAX} 分）`
          : `每天基本 ${BASE_MIN} 分鐘；所有寵物裡最高的親密度，Lv5 以前每升一級每天多 ${PER_LV_MIN} 分鐘、之後每級多 ${PER_LV_MIN_HI} 分鐘，基本＋親密度最多 ${BOND_TOTAL_MAX} 分（現在最高是 Lv${t.lv}${topPetTxt()}，多 ${t.lvMin} 分）`}；沒用完的時間不會留到明天。</p>
      </div>`;
  }
  // v3.100.0：時間用完還是可以學的棋類小教室（按鈕由 puzzle.js 接）
  function roomsHtml() {
    const P = pz(), L = P && P.rooms ? P.rooms() : [];
    if (!L.length) return '';
    return `<div class="pt-rooms"><h4>📗 時間用完了也可以學：棋類小教室（不扣時間）</h4><div class="pt-lock-go">${L.map(h => h.list.map((n, k) => `<button class="btn btn-green" data-room="${h.id},${k}">${h.ico} ${h.name}${n}</button>`).join('')).join('')}</div></div>`;
  }
  function bindLock(el) {
    if (!el) return;
    el.querySelectorAll('[data-pt-go]').forEach(b => b.addEventListener('click', () => {
      try { if (api && api.switchTab) api.switchTab(b.dataset.ptGo); } catch (e) { /* 忽略 */ }
    }));
  }

  function injectCss() {
    if (document.getElementById('ptCss')) return;
    const st = document.createElement('style');
    st.id = 'ptCss';
    st.textContent = `
.pt-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0 0 10px;padding:8px 14px;border-radius:14px;background:#fff7e6;border:2px solid #ffd27a;color:#5b4300;font-size:1rem}
/* v3.64.1：固定在上面的只留「還可以玩多久」這一行，其他說明跟著捲走，不會蓋住題目 */
.pt-bar.pt-top{position:sticky;top:0;z-index:5;margin:0 0 6px;padding:5px 14px}
.pt-bar.pt-more{border-width:0;padding:0 4px;background:none!important}
.pt-bar .pt-ico{font-size:1.3rem}
.pt-bar .pt-left{font-size:1.35rem;color:#d35400;font-variant-numeric:tabular-nums}
.pt-bar .pt-left.low{color:#c0392b}
.pt-bar .pt-meter{flex:1 1 90px;min-width:80px;height:10px;border-radius:6px;background:#ffe7b3;overflow:hidden}
.pt-bar .pt-meter i{display:block;height:100%;background:linear-gradient(90deg,#ffb347,#ff7a00);border-radius:6px}
.pt-bar .pt-sub{font-size:.85rem;color:#8a6d1f;width:100%}
.pt-bar .pt-lv{width:100%;font-size:.95rem;color:#b03a7a;background:#fff0f7;border-radius:10px;padding:3px 10px}
.pt-bar .pt-lv b{color:#d6336c}
.pt-bar .pt-lv .pt-lv-note{font-size:.8rem;color:#8a6d7d;font-weight:normal}
.pt-bar .pt-lv.pt-guest{color:#5b4300;background:#fff3cd}
.pt-bar .pt-lv.pt-guest b{color:#d35400}
.pt-bar .pt-pause{font-size:.95rem;font-weight:bold;color:#1565c0;background:#e3f2fd;border-radius:10px;padding:2px 10px}
.pt-bar.pt-paused{background:#eef6ff;border-color:#90caf9}
.pt-bar.pt-free{background:#d8f5e1;border:3px solid #2f9e5a;color:#14532d}
.pt-bar.pt-free .pt-main{font-size:1.2rem;flex:1 1 auto}
.pt-bar .pt-keep{background:#fff;border-radius:10px;padding:2px 10px;font-weight:bold}
.pt-rooms{background:#e9f9ee;border:3px solid #2f9e5a;border-radius:18px;padding:10px 12px;margin:12px 0}.pt-rooms h4{margin:0;color:#14532d;font-size:1.15rem}
.pt-bar.pt-out{background:#fdecea;border-color:#f5a8a0}
.pt-lock{text-align:center;padding:22px 16px}
.pt-lock .pt-lock-dog{font-size:3rem;line-height:1.2}
.pt-lock h3{margin:6px 0 8px;color:#c0392b}
.pt-lock p{line-height:1.7}
.pt-lock-go{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0}
.pt-lock-go .btn{min-width:120px;font-size:1.05rem}
`;
    document.head.appendChild(st);
  }

  window.PuppyPlaytime = {
    BASE_MIN, PER_LEVEL_MIN, LEVEL_CAP_MIN, STAR_MIN, PER_LV_MIN, DAY_MAX_MIN, GUEST_BASE_MIN, GUEST_MIN_GR,
    guest, counts,
    mount(hooks) {
      api = hooks;
      injectCss();
      today();
      if (!ticker) ticker = setInterval(tick, 1000);
      document.addEventListener('visibilitychange', () => { if (document.hidden && unsaved) save(); });
      // v3.46.0：任何操作都算「學生還在」（capture 階段，遊戲自己擋掉事件也收得到）
      ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'mousedown', 'mousemove', 'keydown', 'wheel'].forEach(ev =>
        window.addEventListener(ev, poke, { capture: true, passive: true }));
      refresh();
    },
    earn, addBonus, info, locked, refresh, spend, flush: () => { if (unsaved) save(); },
    isGrace: () => grace, wrapLeft: () => (grace && wraps() ? WRAP - wrapT : 0),
    isPaused: () => paused,
    lockHtml, bindLock,
    _t: { setGuest: g => { guestOverride = (g === null || g === undefined) ? null : !!g; lastNo = 0; }, setLevel: f => { if (api) api.level = f; }, tick, today, data, fmt, barHtml, setGrace: g => { grace = !!g; }, reset: () => { lastNo = 0; grace = false; wasPlaying = false; warned = {}; lastInput = Date.now(); paused = false; }, idleFor: sec => { lastInput = Date.now() - sec * 1000; }, poke }
  };
})();
