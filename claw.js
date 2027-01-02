// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🕹️ 汪汪夾夾樂（3D 夾娃娃機，v3.61.0）
// 老師 2026-12-16：「想增加一個類似夾娃娃機的…限制只能先完成一個英語學習關卡」「夾子幾乎只要夾住就一定會成功，不會中途掉落」
//   「完成一關英語改成夾3次」「老師的蓋章，多一種不加星星，但可以連夾娃娃機最多十次，夾到就停止再夾」
// v3.62.0 老師 2026-12-16 22:14：夾到後自己搖到出口、晃太大或太重會掉（大約 1/3～1/2）、秒數到自動歸位、角落視角、搖桿外觀、
//   新關卡 3 次（夾到就停）、舊關卡 1 次、每天最多 3 個盒子、最大獎 20⭐、高手帽要同一天夾到 3 個才有而且只能戴 2 天。
// v3.94.0 老師 2026-12-24 23:59（學生反應）：禮物已經進到出口卻彈回擺放區 → 只要掉進出口就算夾到（滑掉、撞下去的都算）；
//   參考 PuppySprite 的夾娃娃機（claw_machine.py）：搖桿中間是精準區、🐢 慢速開關（Z）、在機台上拖曳換角度、看上面、
//   夾子的影子落在最上層的盒子、夾著時看得到落點（在出口上面會變綠色）、天花板燈板、跑馬燈、取物口；成功率也提高一些。
// v3.107.2（學生回報 12-26）：搬到出口時盒子碰到框就滑進去、算夾到，不會再彈回來；爪子下降中還夾不到盒子時，多按一下不會提早收爪；電腦慢時爪子照正常速度下降。
// v3.112.0 老師 2026-12-28：蓋章給星星時可以「加送夾娃娃機 2 次」：額外贈送，2 次都能夾（夾到也不會提早結束）、不算進每天 DAY_MAX 個、也不算高手帽；夾子和平常一樣，不保證夾到。
//   記在 state.claw.tx = { 蓋章代號（日期，第 2 次蓋章加 #2，教師二加 @2）: 用掉幾次 }
// v3.110.1（學生回報 12-28「一直無法下抓」）：手指還按著搖桿也能按「下爪」；狗狗坐在按鈕後面不會再搶走那一下（pet_engine.js covers()）。
// v3.144.3（學生回報 12-29「爪子下垂了」）：上升到一半盒子滑掉時，爪子會先收回最上面才換下一次。
// 規則：
//   ‧ 次數是「一輪一輪」的：英語新關卡一輪 3 次、舊關卡一輪 1 次、老師蓋章一輪 10 次；每一輪夾到一個盒子就結束。先用老師送的，再用最早賺到的。14 天沒用完就過期。
//   ‧ 每天（不管哪種來源）最多夾到 DAY_MAX 個盒子，沒用完的次數留到明天。
//   ‧ 按「下爪」就算用掉一次。夾到以後自己用搖桿移到出口、按「放開」；時間到會自動移到出口放開。
//   ‧ 會不會掉：夾住時抽一個「這次能撐多少」（指數分布），再一直累加負擔：起吊（越重、夾越偏越多）＋甩動角度的平方（越重越多）＋時間一點點，超過就掉。
//     抓力條就是剩下多少，慢慢移動真的比較不會掉。係數在 DROP，v3.94.0 起夾住後大大約 4 次有 3 次送得到送得到。
//   ‧ 金盒（最大獎）20⭐，每人一天最多一次（AI 訂的，GOLD_DAYS）。
// 紀錄：state.claw = { rs: { 'YYYY-MM-DD#亂數+n/o': 用掉幾次 }, ts: { 蓋章日期: 用掉幾次 }（99＝結束）, days: { 日期: 夾到幾個 }, gold: 日期, n: 總共幾個, prev: 戴高手帽之前的帽子 }
//   數字都只會變多，雲端合併取大的，不會重複送。高手帽有沒有過期看 state.pets.closet.claw_master 的日期。
// 3D 用 three.js（three.min.js）、盒子碰撞用 cannon.js（cannon.min.js），都是 MIT 授權，打開夾娃娃機才載入。
(function () {
  'use strict';
  const ENG_PLAYS = 3, OLD_PLAYS = 1, TEACHER_TRIES = 10, EXTRA_PLAYS = 2, KEEP_DAYS = 14, GOLD_DAYS = 1, DAY_MAX = 3, HAT = 'claw_master', HAT_DAYS = 2;
  const DROP = { lift: .15, swing: 4, cap: .2, time: .002 };   // v3.94.0：調低，比較不會滑掉（原本 .33、7、.42、.004）
  // 盒子裡的獎品：[種類, 代號, 數量]。star＝星星、item＝狗狗道具（禮物盒的免費道具袋）、wear＝禮物盒限定裝飾
  const PRIZES = {
    s: [['item', 'can', 1], ['item', 'bone', 1], ['item', 'ball', 1], ['item', 'frisbee', 1], ['star', '', 1], ['star', '', 2]],
    m: [['item', 'bath', 1], ['item', 'yarn', 1], ['item', 'can', 1], ['star', '', 2], ['star', '', 3]],
    l: [['wear', '', 1], ['item', 'bone', 2], ['star', '', 4], ['star', '', 5]],
    g: [['star', 'gold', 20]]
  };
  let H = null, ov = null, M = null;
  const z2 = n => String(n).padStart(2, '0');
  function todayStr(off) { const d = new Date(); if (off) d.setDate(d.getDate() + off); return `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}`; }
  const int = v => Math.max(0, Math.floor(+v || 0));
  function data() {
    const st = H.getState();
    if (!st.claw || typeof st.claw !== 'object' || Array.isArray(st.claw)) st.claw = {};
    const D = st.claw;
    D.n = int(D.n);
    ['rs', 'ts', 'tx', 'days'].forEach(k => { if (!D[k] || typeof D[k] !== 'object' || Array.isArray(D[k])) D[k] = {}; });
    if (typeof D.prev !== 'string') D.prev = '';
    if (typeof D.gold !== 'string') D.gold = '';
    return D;
  }
  const alive = k => k.slice(0, 10) >= todayStr(-KEEP_DAYS);
  const cap = k => (k.slice(-1) === 'n' ? ENG_PLAYS : OLD_PLAYS);
  const rounds = () => { const D = data(); return Object.keys(D.rs).sort().filter(k => alive(k) && int(D.rs[k]) < cap(k)); };
  const teacherDays = () => { const D = data(); return Object.keys(D.ts).sort().filter(k => alive(k) && int(D.ts[k]) < TEACHER_TRIES); };
  const teacherDay = () => teacherDays()[0] || '';
  const famKey = () => /@f$/.test(teacherDay());   // v3.185.0：閩南語「我的家族」全部完成的大獎（規則和老師送的一樣）
  const teacherLeft = () => { const k = teacherDay(); return k ? TEACHER_TRIES - int(data().ts[k]) : 0; };
  // v3.112.0：老師蓋章「加送 2 次」還剩幾次（好幾次蓋章送的加在一起）
  const extraKey = () => { const D = data(); return Object.keys(D.tx).sort().find(k => alive(k) && int(D.tx[k]) < EXTRA_PLAYS) || ''; };
  const petCoin = () => /@v$/.test(extraKey());   // 下一次用的是寵物帶回來的代幣
  const extraLeft = () => { if (!H) return 0; const D = data(); return Object.keys(D.tx).filter(alive).reduce((s, k) => s + Math.max(0, EXTRA_PLAYS - int(D.tx[k])), 0); };
  const caught = () => int(data().days[todayStr()]);
  const full = () => caught() >= DAY_MAX;
  // 這一輪還可以夾幾次（今天已經夾滿就是 0）
  // v3.75.0：🤖 嗶波送的「保證夾到」娃娃機：rg＝送了（1）、rd＝夾到了（1），數字只會變大，雲端合併不會重送
  //   有這張券時：次數不限、不受每天 DAY_MAX 限制、夾子一定夾得到也不會滑掉，夾到一個盒子就用完
  const roboOn = () => { if (!H) return false; const D = data(); return int(D.rg) > 0 && !int(D.rd); };
  function roboGive() { if (!H) return false; const D = data(); if (int(D.rg) > 0) return false; D.rg = 1; H.save(); return true; }
  // v3.84.0：🎨 小畫家魔法學院通過超過 42 關送的娃娃機（老師 12-21）：pg＝送了（1）、pd＝夾到了（1），每個帳號只送一次
  //   有這張券時：次數不限、不受每天 DAY_MAX 限制，一直夾到夾中一個盒子為止（夾子和平常一樣，要自己夾到）
  const PAINT_NEED = 43;
  const paintOn = () => { if (!H) return false; const D = data(); return int(D.pg) > 0 && !int(D.pd); };
  function paintGive() { if (!H) return false; const D = data(); if (int(D.pg) > 0) return false; D.pg = 1; H.save(); return true; }
  // v3.101.0：🐞 回報的問題是真的（老師 12-25）：每件送 1 張「夾到為止」；bd＝用掉幾張
  const bugLeft = () => { if (!H) return 0; const b = H.getState().bug; return Math.max(0, Object.values((b && b.got) || {}).filter(v => int(v) === 1).length - int(data().bd)); };
  // v3.150.0：回報獎勵改成 3 次、夾到就停（老師 12-31，有些學生濫用回報）：got[編號]＝2 是新的獎勵；bu[編號]＝用了幾次（夾到直接記 3）。舊的（＝1）照舊規則玩完
  const BUG_TRIES = 3, bugKeys = () => { if (!H) return []; const b = H.getState().bug, u = data().bu || {}; return Object.keys((b && b.got) || {}).filter(k => int(b.got[k]) === 2 && int(u[k]) < BUG_TRIES).sort(); };
  const bug3 = () => { const k = bugKeys(); if (!k.length) return 0; const u = data().bu || {}; return BUG_TRIES - int(u[k.find(x => int(u[x]) > 0) || k[0]]); };   // 現在這一件還剩幾次（沒有＝0）
  const bugOn = () => bugLeft() > 0;
  const demoOn = () => !!H && !!(window.PuppyDemo && window.PuppyDemo.on());   // v3.151.0：👑 老師展示：不限次數，獎品只顯示、不寫進紀錄
  const freeOn = () => demoOn() || roboOn() || paintOn() || bugOn();   // 不限次數的券（嗶波優先）
  const left = () => { if (!H) return 0; if (freeOn()) return 99; if (bug3()) return bug3(); const x = extraLeft(); if (x) return x; if (full()) return 0; const k = rounds()[0]; return teacherLeft() || (k ? cap(k) - int(data().rs[k]) : 0); };
  const roundsLeft = () => rounds().length + teacherDays().length;
  const goldOk = () => { if (demoOn()) return true; const g = data().gold; return !g || g <= todayStr(-GOLD_DAYS); };
  function prune() { const D = data(), old = todayStr(-KEEP_DAYS * 4); ['rs', 'ts', 'tx', 'days'].forEach(g => Object.keys(D[g]).forEach(k => { if (k.slice(0, 10) < old) delete D[g][k]; })); }
  // 完成一關英語：多一輪（新關卡 3 次、舊關卡 1 次）。回傳這一輪有幾次
  function earn(isNew) {
    if (!H) return 0;
    const D = data(), z = String(Object.keys(D.rs).filter(k => k.startsWith(todayStr())).length).padStart(3, '0');
    prune();
    D.rs[`${todayStr()}#${z}${Math.floor(Math.random() * 46656).toString(36).padStart(3, '0')}${isNew ? 'n' : 'o'}`] = 0;
    H.save();
    return isNew ? ENG_PLAYS : OLD_PLAYS;
  }
  // 老師蓋章選「夾娃娃機」
  // key＝蓋章代號（同一天第 2 次蓋章是「日期#2」，不會和第 1 次混在一起）
  function teacherGive(key) { if (!H) return false; const D = data(), k = key || todayStr(); if (D.ts[k] === undefined) D.ts[k] = 0; prune(); H.save(); return true; }
  // v3.112.0：老師蓋章給星星，加送 2 次。v3.123.0：plays＝只送幾次（寵物作客帶回來的代幣 1 次，代號是「日期@v」）
  function extraGive(key, plays) { if (!H) return false; const D = data(), k = key || todayStr(); if (D.tx[k] === undefined) D.tx[k] = EXTRA_PLAYS - (plays || EXTRA_PLAYS); prune(); H.save(); return true; }
  // 用掉一次，回傳是哪一輪（'tx|代號'、'ts|代號' 或 'rs|代號'）
  function use() { if (demoOn()) return 'vip|1'; if (roboOn()) return 'rb|1'; if (paintOn()) return 'pt|1'; if (bugOn()) return 'bg|1'; if (bug3()) { const D = data(), k = bugKeys(); if (!D.bu || typeof D.bu !== 'object') D.bu = {}; const id = k.find(x => int(D.bu[x]) > 0) || k[0]; D.bu[id] = int(D.bu[id]) + 1; H.save(); return 'bn|' + id; } if (!left()) return ''; const D = data(), e = extraKey(); if (e) { D.tx[e] = int(D.tx[e]) + 1; H.save(); return 'tx|' + e; } const t = teacherDay(), g = t ? 'ts' : 'rs', k = t || rounds()[0]; D[g][k] = int(D[g][k]) + 1; H.save(); return g + '|' + k; }
  // 夾到了：發獎，這一輪結束；今天第 3 個再給高手帽。回傳獎品文字
  function win(pz, from) {
    const D = data(), [kind, code, n] = pz;
    const extra = !!from && (from.startsWith('tx|') || from.startsWith('bn|'));   // 老師加送的、回報問題送的：不算今天的個數，剩下的次數也留著
    let text;
    if (from && from.startsWith('vip|')) { const it = H.ITEMS[code] || ['🎁', code]; return `${kind === 'star' ? `${n} 顆星星` : kind === 'item' ? `${it[0]} 免費「${it[1]}」×${n}` : '🎀 限定裝飾'}！（${window.PuppyDemo.NOTE}）`; }
    if (from && from.startsWith('bn|')) { if (!D.bu || typeof D.bu !== 'object') D.bu = {}; D.bu[from.slice(3)] = BUG_TRIES; }   // 夾到就停
    D.n += 1; if (!extra) D.days[todayStr()] = caught() + 1;
    if (from && from.startsWith('rb|')) D.rd = 1;   // v3.75.0：嗶波的保證夾券用完了
    else if (from && from.startsWith('pt|')) D.pd = 1;   // v3.84.0：小畫家送的夾到為止券用完了
    else if (from && from.startsWith('bg|')) D.bd = int(D.bd) + 1;
    else if (from && !extra) { const i = from.indexOf('|'); D[from.slice(0, i)][from.slice(i + 1)] = 99; }
    if (kind === 'star') { if (code === 'gold') D.gold = todayStr(); H.addStars(n, `🕹️ ${code === 'gold' ? '夾到最大獎' : '夾娃娃機'}：+${n}⭐`); text = `${n} 顆星星！`; }
    else if (kind === 'item') { const it = H.ITEMS[code] || ['🎁', code]; window.PuppyGift.addItem(code, n); text = `${it[0]} 免費「${it[1]}」×${n}！放進道具袋了`; }
    else text = window.PuppyGift.addWear(m => H.addStars(m, `🕹️ 夾娃娃機：+${m}⭐`)).text;
    if (!extra && caught() === DAY_MAX) { giveHat(); text += ` 今天夾到 ${DAY_MAX} 個，得到「娃娃機高手帽」！已經戴上了，可以戴 ${HAT_DAYS} 天`; }
    H.save();
    return text;
  }

  // 高手帽：closet 的日期＝得到的那天，只能戴 HAT_DAYS 天（當天算第 1 天）；過期就收走、換回原本的帽子
  function giveHat() { const D = data(), w = (H.getState().pets || {}).wear || {}; if (w.head !== HAT) D.prev = w.head || 'none'; H.giveWear(HAT); }
  function hatLeft() { const d = ((H.getState().pets || {}).closet || {})[HAT]; if (!d) return 0; for (let i = 0; i < HAT_DAYS; i++) if (d >= todayStr(-i)) return HAT_DAYS - i; return 0; }
  let checking = false;
  function check() {
    if (!H || checking) return false;
    const st = H.getState(), P = st.pets || {};
    if ((st.vip && st.vip.on) || !P.closet || !P.closet[HAT] || hatLeft() > 0) return false;
    checking = true;
    try {
      delete P.closet[HAT];
      if (P.wear && P.wear.head === HAT) H.setHead(data().prev);
      H.save();
      H.say(`🕹️ 娃娃機高手帽的 ${HAT_DAYS} 天到囉！同一天再夾到 ${DAY_MAX} 個盒子，就可以再得到。`);
    } finally { checking = false; }
    return true;
  }

  // ── 入口：有次數就出現的小條，按了打開 ──
  function bannerHtml(always) {
    if (!H) return '';
    if (demoOn()) return `<div class="card-box cl-ban"><span class="cl-ban-i">👑</span><div><b>汪汪夾夾樂（老師展示）</b><br>不限次數，隨時可以夾。夾到的獎品只顯示，不加進紀錄。</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    if (roboOn()) return `<div class="card-box cl-ban"><span class="cl-ban-i">🤖</span><div><b>嗶波送的「保證夾到」娃娃機</b><br>不限次數，夾到一個盒子為止，夾子不會滑掉！</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    if (paintOn()) return `<div class="card-box cl-ban"><span class="cl-ban-i">🎨</span><div><b>小畫家魔法學院送的娃娃機</b><br>通過超過 42 關的獎勵：不限次數，一直夾到夾中一個盒子為止！（只送一次）</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    if (bugOn()) return `<div class="card-box cl-ban"><span class="cl-ban-i">🐞</span><div><b>回報問題送的娃娃機${bugLeft() > 1 ? `（${bugLeft()} 次）` : ''}</b><br>謝謝你幫忙找到問題！不限次數，一直夾到夾中一個盒子為止！</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    if (bug3()) return `<div class="card-box cl-ban"><span class="cl-ban-i">🐞</span><div><b>回報問題送的娃娃機</b><br>謝謝你幫忙找到問題！還可以夾 <b>${bug3()}</b> 次，夾到就結束${bugKeys().length > 1 ? `（後面還有 ${bugKeys().length - 1} 份）` : ''}</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    const x = extraLeft(), t = teacherLeft(), n = left(), m = roundsLeft();
    if (x) return `<div class="card-box cl-ban"><span class="cl-ban-i">🕹️</span><div><b>${petCoin() ? '寵物帶回來的娃娃機代幣' : '老師加送的夾娃娃機'}</b><br>還可以夾 <b>${x}</b> 次！這是額外送的，不算在每天 ${DAY_MAX} 個裡面${m ? `（後面還有 ${m} 輪）` : ''}</div><button type="button" class="btn btn-orange" data-claw-open>去夾！</button></div>`;
    if (!n && !always) return '';
    const cnt = `<br><small>今天夾到 ${caught()}／${DAY_MAX} 個${caught() < DAY_MAX ? `，夾滿 ${DAY_MAX} 個可以得到「娃娃機高手帽」` : ''}</small>`;
    return `<div class="card-box cl-ban"><span class="cl-ban-i">🕹️</span><div><b>汪汪夾夾樂</b><br>${full() ? `今天已經夾到 ${DAY_MAX} 個，明天再來！${m ? `（還有 ${m} 輪留著）` : ''}` : n ? `${t ? (famKey() ? '「我的家族」大獎！' : '老師送的') : ''}這一輪可以夾 <b>${n}</b> 次，夾到就結束${m > 1 ? `（後面還有 ${m - 1} 輪）` : ''}` : `外語教室答對 7 成以上：新關卡可以夾 ${ENG_PLAYS} 次，舊關卡 ${OLD_PLAYS} 次`}${cnt}</div><button type="button" class="btn btn-orange" data-claw-open>${n ? '去夾！' : '看看'}</button></div>`;
  }
  function loadJs(f, name) {
    if (window[name]) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'), me = document.querySelector('script[src*="claw.js"]'); s.src = './' + f + ((me && me.src.match(/\?.*/)) || [''])[0]; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('載入失敗')); }; document.head.appendChild(s); });
  }
  async function open() {
    if (!H || ov) return false;
    addStyle();
    ov = document.createElement('div');
    ov.className = 'cl-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '夾娃娃機');
    ov.innerHTML = `<div class="cl-cab">
      <div class="cl-sign"><span class="cl-name">${demoOn() ? '👑 老師展示' : roboOn() ? '🤖 嗶波保證夾' : paintOn() ? '🎨 小畫家獎勵' : bugOn() || bug3() ? '🐞 回報問題獎勵' : '汪汪夾夾樂'}</span><span class="cl-lcd">剩 <b id="cl-plays">${freeOn() ? '∞' : left()}</b> 次　<b id="cl-time">40</b> 秒</span><button type="button" class="cl-sm" id="cl-x">離開</button></div>
      <div class="cl-glass"><canvas id="cl-cv"></canvas><div class="cl-say" id="cl-say" role="status">機器開機中…</div>
        <div class="cl-grip" id="cl-grip" hidden>抓力<i><span id="cl-gbar"></span></i></div>
        <button type="button" class="cl-sm cl-eng" id="cl-eng" hidden>去外語教室</button>
        <div class="cl-win" id="cl-win" hidden><div><span id="cl-wsmall"></span><strong id="cl-wbig"></strong><button type="button" class="cl-sm" id="cl-wok">太棒了！</button></div></div></div>
      <div class="cl-out" aria-hidden="true"><span>取物口</span><i id="cl-box">🎁</i></div><div class="cl-deck"><div class="cl-stick" id="cl-stick" role="group" aria-label="搖桿，也可以用鍵盤方向鍵"><svg viewBox="0 0 140 140" aria-hidden="true">
          <defs><radialGradient id="clB" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#ffc2b5"/><stop offset=".3" stop-color="#f4523d"/><stop offset="1" stop-color="#8f1611"/></radialGradient><linearGradient id="clS"><stop offset="0" stop-color="#6d7a84"/><stop offset=".45" stop-color="#f4f8fa"/><stop offset="1" stop-color="#5b6670"/></linearGradient></defs>
          <rect x="8" y="44" width="124" height="92" rx="20" fill="#1f0a14"/><rect x="8" y="38" width="124" height="92" rx="20" fill="#4a2234"/><g fill="#b9a3ab"><circle cx="23" cy="53" r="4"/><circle cx="117" cy="53" r="4"/><circle cx="23" cy="115" r="4"/><circle cx="117" cy="115" r="4"/></g>
          <ellipse cx="70" cy="88" rx="40" ry="27" fill="#1f0a14"/><ellipse cx="70" cy="86" rx="36" ry="24" fill="#e5383b"/><ellipse cx="70" cy="86" rx="28" ry="18" fill="#ffb703"/><ellipse cx="70" cy="86" rx="19" ry="12" fill="#52b788"/><ellipse id="cl-boot" cx="70" cy="84" rx="11" ry="7" fill="#120509"/>
          <line id="cl-rod" x1="70" y1="85" x2="70" y2="38" stroke="url(#clS)" stroke-width="13" stroke-linecap="round"/><line id="cl-rod2" x1="70" y1="85" x2="70" y2="38" stroke="#dfe6ea" stroke-width="5" stroke-linecap="round"/>
          <circle id="cl-knob" cx="70" cy="34" r="27" fill="url(#clB)"/><ellipse id="cl-shine" cx="61" cy="24" rx="8" ry="5" fill="#fff" opacity=".75"/></svg></div>
        <div class="cl-mid"><button type="button" class="cl-sm" id="cl-slow" aria-pressed="false" title="鍵盤 Z">🐢 慢速：關</button><button type="button" class="cl-sm" id="cl-view">看角落</button><button type="button" class="cl-sm" id="cl-mute">聲音：開</button></div>
        <button type="button" class="cl-go" id="cl-go" disabled>下爪</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('#cl-x').addEventListener('click', close);
    ov.querySelector('#cl-eng').addEventListener('click', () => { close(); H.goEnglish(); });
    const me = ov;
    try {
      await Promise.all([loadJs('three.min.js', 'THREE'), loadJs('cannon.min.js', 'CANNON')]);
      await new Promise(r => setTimeout(r, 30));
      if (ov !== me) return false;
      M = machine();
    } catch (e) {
      if (ov === me) ov.querySelector('#cl-say').textContent = '這台裝置開不了 3D 夾娃娃機（' + (e && e.message || '') + '）。次數還留著，換一台裝置再玩。';
      return false;
    }
    return true;
  }
  function close() {
    if (!ov) return;
    if (M) { if (M.busy()) return; M.stop(); M = null; }
    ov.remove(); ov = null;
    if (H.refresh) H.refresh();
  }

  // ════ 機器（3D＋物理） ════
  function machine() {
  const $ = id => ov.querySelector('#cl-' + id);
  const THREE = window.THREE, C = window.CANNON, V = THREE.Vector3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const WX=3,WZ=2.5,TOP=5.6,L0=1.15,FL=.95,RO=1.0;           // 櫃子半寬、半深、軌道高、平常繩長、爪長、張開半徑
const CH={x0:-3,x1:-1.25,z0:.85,z1:2.5}, CC={x:-2.12,z:1.68}; // 出口
let muted=false;
/* ── 畫面 ── */
const R=new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputEncoding=THREE.sRGBEncoding;
const S=new THREE.Scene();S.background=new THREE.Color('#12929a');
const cam=new THREE.PerspectiveCamera(42,1,.1,60);
S.add(new THREE.HemisphereLight('#ffffff','#c98f6a',.6));
const sun=new THREE.DirectionalLight('#fff3dd',.62);sun.position.set(.05,11,.12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:16});sun.shadow.bias=-.0015;S.add(sun);
const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.65},o));
const metal=mat('#dfe5ea',{metalness:.55,roughness:.32}),dark=mat('#5b6670',{metalness:.5,roughness:.4});
const mesh=(g,m,x,y,z,sh)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!!sh;o.receiveShadow=true;S.add(o);return o};
const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t};
/* ── 物理世界 ── */
const W=new C.World();W.gravity.set(0,-9.82,0);W.broadphase=new C.NaiveBroadphase();W.solver.iterations=14;W.allowSleep=true;W.defaultContactMaterial.friction=.45;W.defaultContactMaterial.restitution=.08;
W.defaultContactMaterial.contactEquationStiffness=5e6;
function stat(w,h,d,x,y,z){const b=new C.Body({mass:0});b.addShape(new C.Box(new C.Vec3(w/2,h/2,d/2)));b.position.set(x,y,z);W.addBody(b);return b}
const floorM=mat('#f3cf8c',{roughness:.95});
[[WX-CH.x1,2*WZ,(WX+CH.x1)/2,0],[CH.x1+WX,CH.z0+WZ,(CH.x1-WX)/2,(CH.z0-WZ)/2]].forEach(([w,d,x,z])=>{stat(w,1,d,x,-.5,z);mesh(bx(w,1,d),floorM,x,-.5,z)});
[[.5,7,2*WZ+1,-WX-.25,0],[.5,7,2*WZ+1,WX+.25,0],[2*WX+1,7,.5,0,-WZ-.25],[2*WX+1,7,.5,0,WZ+.25]].forEach(([w,h,d,x,z])=>stat(w,h,d,x,2.5,z));
const cw=.75,acr=mat('#bff4ff',{transparent:true,opacity:.38,roughness:.1});
[[.06,CH.z1-CH.z0,CH.x1,(CH.z0+CH.z1)/2],[CH.x1-CH.x0,.06,(CH.x0+CH.x1)/2,CH.z0]].forEach(([w,d,x,z])=>{stat(w,cw,d,x,cw/2,z);mesh(bx(w,cw,d),acr,x,cw/2,z).receiveShadow=false;mesh(bx(w+.04,.05,d+.04),mat('#ffc933'),x,cw,z)});
/* v3.94.0 機台裝潢：出口發光框和「出口」牌、天花板燈板、後面兩根金屬柱和燈條 */
const glow=new THREE.Mesh(new THREE.BoxGeometry(CH.x1-CH.x0+.1,.07,.07),new THREE.MeshBasicMaterial({color:'#ffc933'}));glow.position.set((CH.x0+CH.x1)/2,cw+.04,CH.z0);S.add(glow);
{const g2=glow.clone();g2.scale.set((CH.z1-CH.z0)/(CH.x1-CH.x0+.1),1,1);g2.rotation.y=Math.PI/2;g2.position.set(CH.x1,cw+.04,(CH.z0+CH.z1)/2);S.add(g2);
 const lab=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.52),new THREE.MeshBasicMaterial({transparent:true,map:cnv(256,102,g=>{g.fillStyle='#e8412f';g.beginPath();if(g.roundRect)g.roundRect(4,4,248,94,26);else g.rect(4,4,248,94);g.fill();g.fillStyle='#fff';g.font='900 62px sans-serif';g.textAlign='center';g.fillText('▼ 出口',128,72)})}));lab.position.set(CC.x,.4,CH.z0-.05);lab.position.z=CH.z1-.04;S.add(lab);
 const lamp=new THREE.Mesh(new THREE.PlaneGeometry(2*WX-.6,2*WZ-.5),new THREE.MeshBasicMaterial({color:'#fffbe8'}));lamp.rotation.x=Math.PI/2;lamp.position.set(0,TOP+.42,0);S.add(lamp);
 for(const x of[-1,1])for(const z of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,6.6,12),new THREE.MeshStandardMaterial({color:'#e9eef2',metalness:.6,roughness:.25}));c.position.set(x*(WX-.05),2.7,z*(WZ-.05));if(z<0)S.add(c)}
 for(const x of[-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.05,6.2,.05),new THREE.MeshBasicMaterial({color:x<0?'#ff7ad9':'#7ad9ff'}));l.position.set(x*(WX-.22),2.7,-WZ+.06);S.add(l)}}
mesh(bx(CH.x1-CH.x0,.1,CH.z1-CH.z0),mat('#2a0d14'),(CH.x0+CH.x1)/2,-1.1,(CH.z0+CH.z1)/2);
/* 背景牆：大太陽和骨頭 */
const wallT=cnv(1024,820,g=>{g.fillStyle='#17a0a6';g.fillRect(0,0,1024,820);g.translate(512,560);for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle=i%2?'#1fb3b4':'#17a0a6';g.beginPath();g.moveTo(0,0);g.lineTo(-135,-1000);g.lineTo(135,-1000);g.fill()}
 g.fillStyle='#ffe9bd';[[-330,-250,.5],[300,-330,-.4],[20,-400,.15],[370,-60,.7],[-390,10,-.5]].forEach(([x,y,a])=>{g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=.55;g.fillRect(-46,-13,92,26);[[-50,-15],[-50,15],[50,-15],[50,15]].forEach(p=>{g.beginPath();g.arc(p[0],p[1],20,0,7);g.fill()});g.restore()})});
const wall=new THREE.Mesh(new THREE.PlaneGeometry(2*WX,6.4),new THREE.MeshBasicMaterial({map:wallT}));wall.position.set(0,2.7,-WZ);S.add(wall);
[-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(2*WZ,6.4),new THREE.MeshBasicMaterial({color:'#12888f'}));p.position.set(s*WX,2.7,0);p.rotation.y=-s*Math.PI/2;S.add(p)});
/* 軌道 */
[-WZ+.15,WZ-.15].forEach(z=>mesh(bx(2*WX,.14,.14),dark,0,TOP+.22,z));
const beam=mesh(bx(.2,.16,2*WZ),metal,0,TOP+.1,0),cart=mesh(bx(.62,.34,.62),mat('#e8412f'),0,TOP,0);
/* ── 爪子 ── */
const cyl=(r,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,12),m);o.castShadow=true;S.add(o);return o},up=new V(0,1,0);
const link=(o,a,b)=>{const d=b.clone().sub(a),l=d.length()||1e-4;o.position.copy(a).addScaledVector(d,.5);o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(up,d.divideScalar(l))};
const rope=cyl(.035,mat('#3b1426')),hub=new THREE.Group();S.add(hub);
{const a=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,.42,24),mat('#ffc933',{metalness:.2,roughness:.35}));a.castShadow=true;hub.add(a);const b=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.1,24),metal);b.position.y=-.2;b.castShadow=true;hub.add(b);const c=new THREE.Mesh(new THREE.SphereGeometry(.2,20,12),metal);c.position.y=.22;hub.add(c)}
const ANG=[90,210,330].map(d=>d*Math.PI/180);
const fin=ANG.map(()=>({r:RO,want:RO,a:cyl(.06,metal),b:cyl(.052,metal),j:mesh(new THREE.SphereGeometry(.085,14,10),dark,0,0,0,1),t:mesh(new THREE.SphereGeometry(.075,14,10),mat('#e8412f'),0,0,0,1),body:null}));
fin.forEach(f=>{const b=f.body=new C.Body({mass:0,type:C.Body.KINEMATIC});b.addShape(new C.Sphere(.08));b.allowSleep=false;W.addBody(b)});
const palm=new C.Body({mass:0,type:C.Body.KINEMATIC});palm.addShape(new C.Sphere(.27));palm.allowSleep=false;W.addBody(palm);
const ring=new THREE.Mesh(new THREE.RingGeometry(.2,.28,32),new THREE.MeshBasicMaterial({color:'#ff2d55',transparent:true,opacity:.9,depthTest:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.renderOrder=9;S.add(ring);
const dot=new THREE.Mesh(new THREE.CircleGeometry(.07,20),ring.material);dot.rotation.x=-Math.PI/2;dot.renderOrder=9;S.add(dot);const rc=new THREE.Raycaster(),down=new V(0,-1,0);
const blob=new THREE.Mesh(new THREE.CircleGeometry(.44,32),new THREE.MeshBasicMaterial({color:'#2a0d14',transparent:true,opacity:.34,depthWrite:false}));blob.renderOrder=8;S.add(blob);   // 夾子的影子
const nrm=new V(),Z1=new V(0,0,1);
/* v3.94.0：影子和紅圈落在正下方最上面的盒子（斜的照著斜面畫）；夾著盒子時是「放開會掉在哪裡」，到出口上面變綠色 */
function aimRing(){const c=phase=='carry'&&hold,on=phase=='aim'||phase=='drop'||c;ring.visible=dot.visible=blob.visible=on;if(!on)return;
 const f=c?hold.o.b.position:p,ok=c&&overExit();rc.set(new V(f.x,p.y-(c?.9:0),f.z),down);const h=rc.intersectObjects(B.filter(o=>!(c&&o===hold.o)&&!o.late).map(o=>o.g.children[0]))[0];
 let y=h?h.point.y:0;if(h&&h.face)nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld);else nrm.set(0,1,0);if(f.x<CH.x1&&f.z>CH.z0&&!h)y=cw;
 for(const[o,e]of[[blob,.012],[ring,.02],[dot,.022]]){o.position.set(f.x,y,f.z).addScaledVector(nrm,e);o.quaternion.setFromUnitVectors(Z1,nrm)}
 ring.scale.setScalar(c?1.7:1);ring.material.color.set(ok?'#2bff6a':c?'#ffd23e':'#ff2d55');const g=$('go');if(g.classList.contains('ok')!==!!ok){g.classList.toggle('ok',!!ok);if(ok){tone(0);say('✅ 在出口上面了！按「放開」')}}
 glow.material.color.set(ok?'#2bff6a':'#ffc933')}
/* 擺：p 爪子位置、v 速度、T 吊車、L 繩長 */
const T={x:-.2,z:0,vx:0,vz:0},p=new V(-.2,TOP-L0,0),v=new V(),acc=new V(),q=new THREE.Quaternion();let L=L0;
const tipW=(i,r,y)=>new V(Math.cos(ANG[i])*r,y,Math.sin(ANG[i])*r).applyQuaternion(q).add(p);
function swing(dt,ax,az,vmax){                          // ax az：想要的速度
 const A=7.5;for(const k of['x','z']){const w=(k=='x'?ax:az)*vmax,d=w-T['v'+k];T['v'+k]+=clamp(d,-A*dt,A*dt);T[k]+=T['v'+k]*dt}
 const bxl=/carry|return|open/.test(phase)?2.2:2.0,bz=/carry|return|open/.test(phase)?1.75:1.5;
 if(Math.abs(T.x)>bxl){T.x=clamp(T.x,-bxl,bxl);T.vx=0}if(Math.abs(T.z)>bz){T.z=clamp(T.z,-bz,bz);T.vz=0}
 const n=4,h=dt/n,v0=v.clone();
 for(let i=0;i<n;i++){v.y-=9.82*h;v.multiplyScalar(1-.28*h);const o=p.clone();p.addScaledVector(v,h);
  const a=new V(T.x,TOP,T.z),d=p.clone().sub(a),l=d.length();p.copy(a).addScaledVector(d,L/l);           // 繩長固定
  p.x=clamp(p.x,-2.42,2.42);p.z=clamp(p.z,-1.95,1.95);
  v.copy(p).sub(o).divideScalar(h)}
 if(v.length()>7)v.setLength(7);
 acc.lerp(v.clone().sub(v0).divideScalar(dt),.15);
 q.setFromUnitVectors(up,new V(T.x,TOP,T.z).sub(p).normalize());
}
/* ── 盒子 ── */
const SZ={s:{w:.72,m:.8},m:{w:.95,m:1.5},l:{w:1.06,m:2.2},g:{w:.9,m:2.55}};
const PAL=[['#e8412f','#fff4dc'],['#1b6fd0','#ffd23e'],['#f7a1b5','#e8412f'],['#7a3fa0','#ffd23e'],['#fff4dc','#0d7f86'],['#ff8a1f','#fff4dc'],['#7cc043','#fff4dc']];
const wraps=PAL.map(([a,b],i)=>mat('#ffffff',{map:cnv(128,128,g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;g.globalAlpha=.5;if(i%3==0)for(let k=-128;k<128;k+=32){g.beginPath();g.moveTo(k,0);g.lineTo(k+12,0);g.lineTo(k+140,128);g.lineTo(k+128,128);g.fill()}else if(i%3==1)for(let x=0;x<4;x++)for(let y=0;y<4;y++){g.beginPath();g.arc(16+x*32,16+y*32,6,0,7);g.fill()}else for(let y=8;y<128;y+=24)g.fillRect(0,y,128,8)})}));
const gold=mat('#ffffff',{metalness:.35,roughness:.3,map:cnv(128,128,g=>{g.fillStyle='#ffbf1f';g.fillRect(0,0,128,128);g.fillStyle='#fff6c9';g.translate(64,64);for(const[x,y,s]of[[-34,-34,15],[34,-34,15],[-34,34,15],[34,34,15]]){g.beginPath();for(let i=0;i<10;i++){const r=i%2?s*.45:s,a=i*Math.PI/5-Math.PI/2;g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}g.fill()}})});
let B=[];
function addBox(k,x,y,z){const s=SZ[k],w=s.w,h=w*(k=='g'?.9:.78+Math.random()*.22),d=w*(.86+Math.random()*.14),pi=Math.floor(Math.random()*PAL.length),g=new THREE.Group();
 const m=new THREE.Mesh(bx(w,h,d),k=='g'?gold:wraps[pi]);m.castShadow=m.receiveShadow=true;g.add(m);
 const rm=mat(k=='g'?'#e8412f':PAL[pi][1],{roughness:.4});[[w*.16,h+.02,d+.02],[w+.02,h+.02,d*.16]].forEach(a=>g.add(new THREE.Mesh(bx(...a),rm)));
 [-1,1].forEach(e=>{const t=new THREE.Mesh(new THREE.TorusGeometry(w*.12,w*.035,8,16),rm);t.position.set(e*w*.12,h/2+w*.07,0);t.rotation.set(.5,0,e*.5);t.castShadow=true;g.add(t)});S.add(g);
 const b=new C.Body({mass:s.m,linearDamping:.05,angularDamping:.25});b.addShape(new C.Box(new C.Vec3(w/2,h/2,d/2)));b.position.set(x,y,z);b.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),Math.random()*6.3);b.sleepSpeedLimit=.12;b.sleepTimeLimit=.5;W.addBody(b);
 b.collisionFilterGroup=2;b.collisionFilterMask=3;B.push({k,w,h,d,g,b,ms:s.m,prize:PRIZES[k][Math.floor(Math.random()*PRIZES[k].length)]})}
function drop(o){S.remove(o.g);W.remove(o.b);B=B.filter(x=>x!==o)}
/* v3.64.1（學生反應「一次夾好幾個、卡在洞口掉不下來」）：
   夾著的盒子（群組 4）不和別的盒子互推，就不會把旁邊的一起帶走；放進洞口時什麼都不會卡到。
   掉回盒子堆時，等它和別的盒子分開了才恢復碰撞，不會被彈飛。停在洞口上面的盒子會搬回機器裡。 */
W.bodies.forEach(b=>{b.collisionFilterMask=-1});   // 地板、牆、爪子：什麼盒子都碰得到
const ghost=(o,on)=>{o.b.collisionFilterGroup=on?4:2;o.b.collisionFilterMask=on?1:3;o.gh=on};
const rad=o=>Math.hypot(o.w,o.h,o.d)/2,near=(o,x,y,z,r)=>Math.hypot(o.b.position.x-x,o.b.position.y-y,o.b.position.z-z)<r;
function unghost(){for(const o of B)if(o.gh&&!o.late&&!(hold&&hold.o===o)&&o!==fall&&!B.some(q=>q!==o&&near(q,o.b.position.x,o.b.position.y,o.b.position.z,(rad(o)+rad(q))*.8)))ghost(o,false)}
function home(o){const b=o.b;for(let i=0;i<40;i++){const x=-.6+Math.random()*2.8,z=-1.7+Math.random()*2.2,y=2.2+i*.05;   // 找一個沒有盒子、也不在爪子旁邊的空位
  if(Math.hypot(x-p.x,z-p.z)<1.3&&i<30||B.some(q=>q!==o&&near(q,x,y,z,rad(o)+rad(q))))continue;b.position.set(x,y,z);break}
 ghost(o,false);b.collisionResponse=true;b.allowSleep=true;b.velocity.set(0,0,0);b.angularVelocity.set(0,0,0);b.wakeUp();o.on=0}
/* v3.94.0：壓在出口邊邊的盒子：正在玩就幫它滑進去（算夾到）；還沒開始玩才搬走 */
function clearHole(dt){for(const o of B.slice()){if((hold&&hold.o===o)||o===fall||o.late)continue;const b=o.b.position;   // 壓在洞口上超過 0.6 秒就搬走
  if(b.x<CH.x1+.1&&b.z>CH.z0-.1&&b.y>=.42){o.on=(o.on||0)+dt;if(o.on>.45){if(src&&!fall&&!hold&&!won){o.on=0;toFall(o);if(phase=='aim')setPhase('open')}else if(!src)home(o)}}else o.on=0}}
function restock(){for(const o of B)if(o.late){o.late=0;o.g.visible=true;o.b.type=C.Body.DYNAMIC;o.b.updateMassProperties();home(o)}}
function fill(){B.slice().forEach(drop);hold=null;fall=null;rim=null;src='';const list=['l','l','m',goldOk()?'g':'m','m','l','m','s','m','s','s','m','s','s','s','m','s','s'],pos=[];
 for(let y=0;y<3;y++)for(const[x,z]of[[-2.2,-1.6],[-.8,-1.7],[.6,-1.7],[2.1,-1.6],[-2.2,-.1],[-.5,0],[.9,-.1],[2.2,0],[.1,1.5],[1.4,1.5],[2.4,1.6]])pos.push([x,.7+y*1.15,z]);
 list.forEach((k,i)=>{const[x,y,z]=pos[i];addBox(k,x+(Math.random()-.5)*.15,y,z+(Math.random()-.5)*.15)});for(let i=0;i<180;i++)W.step(1/60)}
/* ── 判斷夾得好不好：三根爪子往內收，各自碰到盒子哪裡 ── */
const toL=(o,w)=>{const r=new C.Vec3();o.b.pointToLocalFrame(new C.Vec3(w.x,w.y,w.z),r);return r};
const inBox=(o,w,e)=>{const r=toL(o,w);return Math.abs(r.x)<o.w/2+e&&Math.abs(r.y)<o.h/2+e&&Math.abs(r.z)<o.d/2+e};
function ray(o,a,b){const s=toL(o,a),t=toL(o,b);let lo=0,hi=1;for(const[k,e]of[['x',o.w/2],['y',o.h/2],['z',o.d/2]]){const d=t[k]-s[k];if(Math.abs(d)<1e-6){if(Math.abs(s[k])>e)return-1;continue}let u=(-e-s[k])/d,w=(e-s[k])/d;if(u>w)[u,w]=[w,u];lo=Math.max(lo,u);hi=Math.min(hi,w)}return lo<=hi?lo:-1}
const RS=[1,.92,1.08,.84,.76,.68,.6,.52,.44];
function flex(){let stuck=0;ANG.forEach((_,i)=>{const f=fin[i],free=x=>{const t=tipW(i,x,-FL);return !B.some(o=>inBox(o,t,.02))};if(free(f.want))return;const c=RS.filter(free).sort((a,b)=>Math.abs(a-f.want)-Math.abs(b-f.want))[0];if(c)f.want=c;else stuck++});return stuck}
function judge(){const ax=tipW(0,0,-FL),pl=tipW(0,0,-.34);let best=null;
 for(const o of B){const hit=ANG.map((_,i)=>ray(o,tipW(i,fin[i].r,-FL),ax)),n=hit.filter(h=>h>=0).length,off=Math.hypot(o.b.position.x-p.x,o.b.position.z-p.z),under=inBox(o,pl,.16);
  const top=o.b.position.y+o.h/2,near=off<.8&&top-ax.y>.04&&top<p.y;   // near：在三根爪子圍起來的範圍裡也算夾得到
  if(!under&&!near&&(n<2||top-ax.y<.12))continue;
  const Q=(under?1:0)+n/3-off;if(!best||Q>best.Q)best={o,Q,R:hit.map((h,i)=>h<0?Math.min(fin[i].r,o.w*.5+.05):fin[i].r*(1-h)+.03),off}}
 return best}
/* ── 流程 ── */
let hgt=0,hgtT=0;
let phase='aim',tm=40,wt=0,fallT=0,hold=null,fall=null,lastB=null,closeR=null,inp={x:0,z:0},won=null,rim=null,side=0,sideT=0,src='';
const say=t=>{$('say').textContent=t};
const wait=()=>wt<4&&lastB&&B.includes(lastB)&&!lastB.late&&lastB.b.position.y>-1&&inHole(lastB,.5)&&lastB.b.sleepState!==2;   // 剛剛夾的盒子還在出口旁邊滾，等它停好再換下一次
const BUSY=()=>phase!='aim'&&phase!='show';
function setPhase(n){phase=n;wt=0;const b=$('go');b.textContent={drop:'下降中',aim:'下爪',carry:'放開'}[n]||'…';b.disabled=!(n=='drop'||n=='carry'||(n=='aim'&&left()>0));$('x').disabled=BUSY()}
function ready(){tm=40;fin.forEach(f=>f.want=RO);setPhase('aim');count();const t=teacherLeft(),x=extraLeft();$('eng').hidden=left()>0;
 if(full())$('eng').hidden=true;
 say(demoOn()?'👑 老師展示：不限次數。移到盒子上面按「下爪」':bugOn()&&!roboOn()&&!paintOn()?'🐞 回報問題的獎勵：不限次數，一直夾到夾中一個盒子為止！移到盒子上面按「下爪」':roboOn()?'🤖 嗶波的保證夾娃娃機：不限次數，夾到一個為止！移到盒子上面按「下爪」':paintOn()?'🎨 小畫家魔法學院送的：不限次數，一直夾到夾中為止！對準紅圈按「下爪」':bug3()?`🐞 回報問題的獎勵：還可以夾 ${bug3()} 次，夾到就結束。對準紅圈按「下爪」`:x?`${petCoin()?'寵物帶回來的代幣':'老師加送的'}：還可以夾 ${x} 次，不算在每天 ${DAY_MAX} 個裡面。對準紅圈按「下爪」`:full()?`今天已經夾到 ${DAY_MAX} 個盒子，明天再來！`:t?`${famKey()?'「我的家族」大獎':'老師送的'}：還可以夾 ${t} 次，夾到就結束`:left()?`這一輪還可以夾 ${left()} 次，對準紅圈按「下爪」`:`次數用完了！英語新關卡答對 7 成以上，可以再夾 ${ENG_PLAYS} 次`)}
function count(){$('plays').textContent=freeOn()?'∞':left()}
function press(){if(phase=='aim'&&left()>0){tone(0);src=use();rim=null;count();fin.forEach(f=>f.want=RO);solid(false);setPhase('drop');say('爪子下降中…')}
 else if(phase=='drop'){if(judge())shut();else say('爪子還在下降，等一下喔！')}   // 學生回報「按了沒有動，再按一次卻說沒抓到」：還夾不到盒子的時候，多按不會提早收爪
 else if(phase=='carry'&&wt>.25)letGo()}
const overExit=()=>hold&&touchExit(hold.o);
/* 學生回報「掉到洞口會彈出來」：v3.107.2：以前盒子的中心要進到出口才算，壓到框的盒子會彈回去。
   現在搬過來的盒子（rim）只要有一部分在出口上面，就會滑進去、算夾到。 */
const touchExit=o=>inHole(o,Math.max(.38,Math.min(o.w,o.d)/2));
function rimFall(){if(!rim||fall||hold||won||!src)return;if(!B.includes(rim)||rim.late){rim=null;return}
 if(rim.b.position.y>cw&&touchExit(rim)){const o=rim;rim=null;toFall(o);say('碰到出口，滑進去了！')}}
/* v3.94.0：盒子的中心在出口範圍裡（e＝放寬多少） */
const inHole=(o,e)=>o.b.position.x<CH.x1+e&&o.b.position.z>CH.z0-e;
function toFall(o){fall=o;ghost(o,true);o.b.collisionResponse=false;o.b.allowSleep=false;o.b.wakeUp()}   // 開始往洞裡掉：不會再卡到或彈開
function letGo(){const ok=overExit();if(ok)toFall(hold.o);else rim=hold.o;say(ok?'放開！':'放開了，可是不在出口上面…');rel();setPhase('open')}
/* v3.75.0 嗶波的保證夾：沒夾到任何盒子時，用「磁力」把最近的盒子吸到爪子中間 */
function magnet(){let o=null,bd=1e9;for(const q of B){if(q===fall)continue;const d=Math.hypot(q.b.position.x-p.x,q.b.position.z-p.z);if(d<bd){bd=d;o=q}}if(!o)return null;
 const pl=tipW(0,0,-.34),b=o.b;b.position.set(pl.x,pl.y-o.h/2+.08,pl.z);b.velocity.set(0,0,0);b.angularVelocity.set(0,0,0);b.quaternion.set(0,0,0,1);const r=o.w*.5+.05;return{o,Q:0,R:[r,r,r],off:0,mag:true}}
function shut(){let g=judge();if(!g&&roboOn())g=magnet();setPhase('close');tone(1);
 if(g){const m=g.o.ms;hold={o:g.o,can:roboOn()?1e9:-Math.log(1-Math.random()*.9999),dmg:0,sh:0,w:.62+.29*m,off:Math.min(1,g.off/.5)};closeR=g.R;say(g.mag?'🤖 嗶波磁力啟動！吸住一個盒子了，慢慢升上來…':roboOn()?'夾到了！嗶波保證不會掉，慢慢升上來…':'夾到了！慢慢升上來…');grab()}
 else{closeR=[.14,.14,.14];solid(true);say('沒有夾到，爪子推了一下')}}
function grab(){lastB=hold.o;const b=hold.o.b;ghost(hold.o,true);b.wakeUp();b.allowSleep=false;const iq=q.clone().conjugate();hold.at=new V(b.position.x,b.position.y,b.position.z).sub(p).applyQuaternion(iq);
 hold.q=iq.multiply(new THREE.Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w));solid(false)}
const solid=o=>fin.map(f=>f.body).concat(palm).forEach(b=>b.collisionResponse=o);
function rel(){if(!hold)return;if(hold.o!==fall)hold.o.b.allowSleep=true;hold=null;tone(1)}
/* 負擔：輕輕晃不算；甩動角度（爪子偏離吊車正下方多少）平方（很大時增加得慢一點，亂晃也還有機會）＋固定量，乘上重量；超過這次撐得住的量就掉 */
const CARRY=25;
function strain(dt,base){if(!hold)return;const a2=((p.x-T.x)**2+(p.z-T.z)**2)/(L*L),sw=Math.max(0,a2-.012);const add=phase=='lift'?0:Math.min(DROP.cap-hold.sh,DROP.swing*sw/(1+18*sw)*dt);hold.sh+=add;hold.dmg+=(base*dt+add)*hold.w;   // 甩動最多加到 cap，再怎麼晃也還有機會
 $('gbar').style.width=100*clamp(1-hold.dmg/hold.can,0,1)+'%';
 if(hold.dmg>=hold.can){const o=hold.o,b=o.b,lucky=overExit();if(lucky)toFall(o);else if(phase!='lift')rim=o;say(lucky?'滑掉了…剛好掉進出口！':Math.sqrt(a2)>.22?'晃太大，掉下去了！':'滑掉了…');rel();b.velocity.set(lucky?0:v.x*.8,Math.min(0,v.y),lucky?0:v.z*.8);setPhase('open')}}
function step(dt){wt+=dt;let x=0,z=0,s=2.3;
 if(phase=='aim'){x=inp.x;z=inp.z;if(left()>0&&(x||z||tm<40))tm-=dt;if(tm<=0){tm=0;press()}}
 if(phase=='drop'){L+=2.3*dt;let hit=false;flex();const pl=tipW(0,0,-.3);
  if(ANG.some((_,i)=>tipW(i,fin[i].r,-FL).y<.09))hit=true;if(B.some(o=>inBox(o,pl,.04)))hit=true;
  if(p.x<CH.x1+.6&&p.z>CH.z0-.6&&p.y-FL<cw+.1)hit=true;if(hit)shut();else $('go').textContent=judge()?'收爪':'下降中'}
 if(phase=='close'&&wt>.75)setPhase('lift');
 if(phase=='lift'){L=Math.max(L0,L-1.9*dt);if(hold)strain(dt,DROP.lift*(1+.5*hold.off)/2);if(phase=='lift'&&L==L0){if(hold){tm=CARRY;setPhase('carry');say('搖到出口上面，圈圈變綠色就按「放開」。慢慢移，晃太大會掉喔！')}else setPhase('open')}}
 /* 學生回報「爪子下垂了」（2026-12-29）：上升到一半盒子滑掉、或下降時別的盒子掉進出口，都會直接跳到 open，繩子就停在半路。不在下降、合爪、上升時，一律收回最上面 */
 if(!/drop|close|lift/.test(phase))L=Math.max(L0,L-1.9*dt);
 if(phase=='carry'){x=inp.x;z=inp.z;tm-=dt;strain(dt,DROP.time);if(tm<=0&&hold){tm=0;setPhase('return');say('時間到！自動送到出口…')}}
 if(phase=='return'){const dx=CC.x-T.x,dz=CC.z-T.z,d=Math.hypot(dx,dz);s=1.6;strain(dt,DROP.time);if(d>.03){const k=Math.min(1,d*1.6);x=dx/d*k;z=dz/d*k;wt=Math.min(wt,.3)}
  else if(hold&&wt>.8&&(wt>2.4||Math.hypot(v.x,v.z)<.35))letGo()}
 if(fall){const b=fall.b;b.velocity.x=(CC.x-b.position.x)*6;b.velocity.z=(CC.z-b.position.z)*6;if(b.velocity.y>0)b.velocity.y=0;fallT+=dt}else fallT=0;
 if(phase=='open'){
  if(fall&&fallT>3)fall.b.position.set(CC.x,-1,CC.z);   // 保險：放進洞口了就一定拿得到
if(wt>.8&&!fall)solid(true);
  if(wt>1.5&&!fall){if(won){const o=won;won=null;setPhase('show');$('wsmall').textContent={s:'小盒子',m:'中盒子',l:'大盒子',g:'金色大獎'}[o.k]+'打開是…';$('wbig').textContent=o.text;$('win').hidden=false;try{$('wok').focus({preventScroll:true})}catch(e){/* 忽略 */}tone(2)}
   else if(L>L0);   // 先把爪子收上去，再移回中間、換下一次
   else if(Math.hypot(T.x+.2,T.z)>.05){const dx=-.2-T.x,dz=-T.z,d=Math.hypot(dx,dz);x=dx/d*Math.min(1,d*2);z=dz/d*Math.min(1,d*2)}else if(!wait()){restock();ready()}}}
 const was=fin.map((f,i)=>tipW(i,f.r,-FL)),wp=p.clone();
 swing(dt,x,z,s);
 fin.forEach((f,i)=>{const g=/close|lift|carry|return/.test(phase)?closeR[i]:phase=='drop'?f.want:RO;f.r+=clamp(g-f.r,-2.4*dt,2.6*dt);const n=tipW(i,f.r,-FL);
  f.body.position.set(was[i].x,was[i].y,was[i].z);f.body.velocity.set((n.x-was[i].x)/dt,(n.y-was[i].y)/dt,(n.z-was[i].z)/dt)});
 palm.position.set(wp.x,wp.y,wp.z);palm.velocity.set((p.x-wp.x)/dt,(p.y-wp.y)/dt,(p.z-wp.z)/dt);
 if(hold){const cq=Math.min(1,2.6*dt),r0=hold.o.w*.5+.05;hold.at.x-=hold.at.x*cq;hold.at.z-=hold.at.z*cq;closeR=closeR.map(r=>r+(r0-r)*cq);   // v3.94.0：夾偏的盒子慢慢滑到爪子正中間（參考 PuppySprite），看到的爪子在哪、盒子就在哪
  const b=hold.o.b,t=hold.at.clone();t.y-=.3*clamp(hold.dmg/hold.can,0,1)**2;t.applyQuaternion(q).add(p);   // 盒子跟著爪子走，快掉時會往下滑
  const k=new V(t.x-b.position.x,t.y-b.position.y,t.z-b.position.z).multiplyScalar(18);if(k.length()>9)k.setLength(9);b.velocity.set(v.x*.7+k.x,k.y+v.y*.7,v.z*.7+k.z);
  const w=q.clone().multiply(hold.q),c=new THREE.Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w).conjugate(),r=w.multiply(c);if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);b.angularVelocity.set(r.x*16,r.y*16,r.z*16)}
 W.step(dt);
 for(const o of B.slice()){const b=o.b.position;if(o.late)continue;if(inHole(o,0)&&b.y<.5&&(!hold||hold.o!==o)){o.b.collisionResponse=false;
   if(!fall&&!hold&&!won&&src)toFall(o);   // v3.94.0：玩的時候掉進出口的盒子都算夾到（滑掉滾進去的、被爪子撞下去的）
   if(b.y<-.9){if(o===fall){fall=null;o.text=win(o.prize,src);src='';won=o;drop(o);count();{const e=$('box');e.classList.remove('in');void e.offsetWidth;e.classList.add('in')}if(phase=='aim'||phase=='drop'||(phase=='close'&&!hold))setPhase('open')}
    else{o.late=1;o.g.visible=false;o.b.type=C.Body.STATIC;o.b.velocity.set(0,0,0);o.b.position.set(CC.x,-20,CC.z)}}}   // 同時多掉的那個先收起來，等一下補貨，不會當場彈回去
  else if(b.y<-3||Math.abs(b.x)>WX+1||Math.abs(b.z)>WZ+1)home(o)}
 unghost();rimFall();clearHole(dt);
}
function draw(){for(const o of B){o.g.position.copy(o.b.position);o.g.quaternion.copy(o.b.quaternion)}
 beam.position.x=T.x;cart.position.set(T.x,TOP,T.z);hub.position.copy(p);hub.quaternion.copy(q);link(rope,new V(T.x,TOP,T.z),p);
 fin.forEach((f,i)=>{const a=tipW(i,.22,-.18),e=tipW(i,.22+.5*f.r,-.42),t=tipW(i,f.r,-FL);link(f.a,a,e);link(f.b,e,t);f.j.position.copy(e);f.t.position.copy(t)});
 side+=(sideT-side)*.12;const a=side*Math.PI/2*.94,asp=cam.aspect,D=Math.max(10.4,9.6/Math.min(asp,1.25))+(asp<1?.6:0);
 hgt+=(hgtT-hgt)*.12;const D2=D+1.3*Math.sin(2*a),up2=hgt*1.02,cs=Math.cos(up2);cam.position.set(Math.sin(a)*D2*cs,4.6+.5*Math.sin(2*a)+Math.sin(up2)*D2*.93,Math.cos(a)*D2*cs);cam.lookAt(0,2.2-1.4*Math.max(0,hgt),0);aimRing();$('grip').hidden=!hold;
 wallSide(side>.2);R.render(S,cam);$('time').textContent=Math.ceil(tm)}
const sideWalls=S.children.filter(o=>o.geometry&&o.geometry.type=='PlaneGeometry'&&o!==wall);
function wallSide(sw){sideWalls[1].visible=!sw}
/* ── 操作 ── */
const st=$('stick');let pid=null,keys={},joy={x:0,y:0};
const mix=()=>{let x=joy.x+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),y=joy.y+(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
 const m=Math.min(1,l),kf=(m<.08?0:Math.pow((m-.08)/.92,1.6)/m)*(slow?.4:1);   // v3.94.0：中間推一點點＝很慢（精準區），推到外圈才快；慢速開關再乘 0.4
 const a=sideT*Math.PI/2;inp={x:(x*Math.cos(a)+y*Math.sin(a))*kf,z:(-x*Math.sin(a)+y*Math.cos(a))*kf};   // 推哪邊，畫面上就往哪邊
 const kx=70+x*30,ky=34+y*20,at=(i,o)=>{for(const k in o)$(i).setAttribute(k,o[k])};at('knob',{cx:kx,cy:ky,r:27+y*2});at('shine',{cx:kx-9,cy:ky-10});at('rod',{x2:kx,y2:ky+4});at('rod2',{x2:kx,y2:ky+4});at('boot',{cx:70+x*4,cy:84+y*3})};
const mv=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.38),y=(e.clientY-r.top-r.height/2)/(r.height*.38);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy={x,y};mix()};
st.addEventListener('pointerdown',e=>{pid=e.pointerId;st.setPointerCapture(pid);mv(e);e.preventDefault();au()});st.addEventListener('pointermove',e=>{if(e.pointerId===pid)mv(e)});
for(const n of['pointerup','pointercancel','lostpointercapture'])st.addEventListener(n,()=>{pid=null;joy={x:0,y:0};mix()});
const kd=e=>{if(e.target.tagName=='INPUT')return;if(e.key=='Escape'&&!BUSY()){close();return}if((e.key=='z'||e.key=='Z')&&!e.repeat){setSlow();return}if(/^Arrow/.test(e.key)){keys[e.key]=1;mix();e.preventDefault()}else if(e.code=='Space'&&e.target.tagName!='BUTTON'){if(!e.repeat)press();e.preventDefault()}};
const ku=e=>{if(keys[e.key]){keys[e.key]=0;mix()}},bl=()=>{keys={};joy={x:0,y:0};mix()};
addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',bl);
/* 學生回報「一直無法下抓」（2026-12-28）：另一隻手指還按著搖桿時，平板不會送出 click，所以手指一碰到按鈕就算；後面跟著來的 click 不重複算 */
let tapT=-1e9;const tapped=e=>{if(e.pointerType!='mouse')tapT=performance.now()};
$('go').addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'||$('go').disabled)return;tapped(e);au();press()});
for(const n of['pointerup','pointercancel'])$('go').addEventListener(n,tapped);
$('go').addEventListener('click',e=>{au();if(e.detail&&performance.now()-tapT<700)return;press()});
const VW=[['看正面',0,0],['看角落',.5,0],['看側面',1,0],['看上面',0,1]];let vi=0;
$('view').addEventListener('click',()=>{vi=(vi+1)%4;sideT=VW[vi][1];hgtT=VW[vi][2];$('view').textContent=VW[(vi+1)%4][0];mix()});
/* v3.94.0：在機台上按住拖曳：左右轉角度、上下改高低（參考 PuppySprite） */
{const cv=$('cv');let d=null;cv.addEventListener('pointerdown',e=>{d={x:e.clientX,y:e.clientY,s:sideT,h:hgtT,id:e.pointerId};try{cv.setPointerCapture(e.pointerId)}catch(x){/* 忽略 */}au()});
 cv.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;sideT=clamp(d.s-(e.clientX-d.x)/cv.clientWidth*1.4,0,1);hgtT=clamp(d.h+(e.clientY-d.y)/cv.clientHeight*1.5,-.12,1);mix()});
 for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{d=null})}
let slow=false;const setSlow=()=>{slow=!slow;$('slow').setAttribute('aria-pressed',slow);$('slow').textContent=slow?'🐢 慢速：開':'🐢 慢速：關';mix()};$('slow').addEventListener('click',setSlow);
$('wok').addEventListener('click',()=>{$('win').hidden=true;$('box').classList.remove('in');if(B.length<9)fill();restock();setPhase('open');wt=1.6});
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent='聲音：'+(muted?'關':'開')});
/* ── 聲音 ── */
let A=null,hum=null;function au(){if(A){if(A.state!='running'&&A.resume)A.resume().catch(()=>{});return}try{A=new(window.AudioContext||webkitAudioContext)();const o=A.createOscillator(),f=A.createBiquadFilter();hum=A.createGain();o.type='sawtooth';o.frequency.value=74;f.frequency.value=330;hum.gain.value=0;o.connect(f).connect(hum).connect(A.destination);o.start()}catch(e){A=null}}
function tone(k){if(!A||muted||window.PUPPY_SOUND_OFF)return;(k==2?[523,659,784,1047]:k?[190,120]:[420]).forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain(),t=A.currentTime+i*(k==2?.11:.06);o.type=k==2?'triangle':'square';o.frequency.value=f;g.gain.setValueAtTime(k==2?.16:.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(A.destination);o.start(t);o.stop(t+.22)})}
/* ── 主迴圈 ── */
const size=()=>{const c=$('cv').parentElement,w=c.clientWidth,h=c.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};const ro=new ResizeObserver(size);ro.observe($('cv').parentElement);size();
fill();ready();let last=0,ac=0,run=true,dead=false;
function loop(t){if(dead)return;if(run&&!PuppyAsk.open){ac+=Math.min(.25,(t-last)/1000||0);last=t;let n=0;while(ac>=1/60&&n++<15)   /* 電腦很慢時一次多算幾步，爪子才不會像沒有動 */{step(1/60);ac-=1/60}if(hum)hum.gain.setTargetAtTime(!muted&&!window.PUPPY_SOUND_OFF&&(Math.hypot(T.vx,T.vz)>.15||phase=='drop'||phase=='lift')?.035:0,A.currentTime,.05);draw()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
  function stop(){dead=true;ro.disconnect();removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',bl);if(A)try{A.close()}catch(e){/* 忽略 */}
    S.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});R.dispose();try{R.forceContextLoss()}catch(e){/* 忽略 */}}
  return { stop, busy: BUSY, _t: { step, draw, press, fill, ready, T, p, v, set run(x) { run = x; }, inp: (x, z) => { inp = { x, z }; }, get s() { return { phase, L, hold, B, won, tm }; } } };
  }

  function addStyle() {
    if (document.getElementById('clawStyle')) return;
    const s = document.createElement('style');
    s.id = 'clawStyle';
    s.textContent = `
.cl-ov{position:fixed;inset:0;z-index:9000;background:#ffc933;color:#3b1426;display:flex;justify-content:center;overflow:auto;overscroll-behavior:contain}
.cl-ov [hidden]{display:none!important}
.cl-cab{width:min(900px,100%);min-height:100%;display:flex;flex-direction:column;gap:10px;background:#e8412f;padding:calc(10px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom));box-shadow:inset 8px 0 0 #b92a22,inset -8px 0 0 #b92a22}
.cl-sign{display:flex;align-items:center;gap:10px;color:#fff4dc;padding:0 6px}
.cl-name{font-size:clamp(20px,5.4vw,36px);font-weight:900;line-height:1.1;flex:1}
.cl-lcd{background:#2a0d14;color:#ffd95a;border-radius:10px;padding:4px 10px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}.cl-lcd b{font-size:22px}
.cl-sm{min-height:44px;border:2px solid #3b1426;border-radius:12px;background:#fff;color:#3b1426;font:inherit;font-weight:800;padding:6px 14px;cursor:pointer}.cl-sm:disabled{opacity:.45;cursor:default}
.cl-glass{position:relative;flex:1 1 300px;min-height:240px;border:7px solid #fff4dc;border-radius:16px;overflow:hidden;background:#12929a}
.cl-glass canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cl-say{position:absolute;left:8px;right:8px;top:8px;text-align:center;font-weight:800;font-size:1.05rem;color:#fff;text-shadow:0 1px 4px #00343a,0 0 10px #00343a,0 0 3px #00343a;pointer-events:none}
.cl-eng{position:absolute;left:50%;top:52px;transform:translateX(-50%);background:#ffc933}
.cl-win{position:absolute;inset:0;display:grid;place-items:center;background:#0a3d42cc}
.cl-win>div{background:#fff4dc;border-radius:22px;padding:18px 24px;text-align:center;max-width:90%}.cl-win strong{display:block;font-size:1.6rem;line-height:1.35}.cl-win button{margin-top:12px;background:#ffc933}
.cl-deck{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;background:#fff4dc;border-radius:18px;padding:10px 16px 14px}
.cl-stick{width:168px;height:168px;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}.cl-stick:active{cursor:grabbing}.cl-stick svg{display:block;width:100%;height:100%;pointer-events:none}
.cl-grip{position:absolute;left:12px;bottom:10px;width:150px;color:#fff;font-size:.85rem;font-weight:800;text-shadow:0 1px 3px #00343a;pointer-events:none}.cl-grip i{display:block;height:13px;border-radius:7px;background:#00343a;overflow:hidden}.cl-grip span{display:block;height:100%;width:100%;background:#ffd23e}
.cl-mid{display:grid;gap:8px;justify-items:center}
.cl-go{width:116px;height:116px;border-radius:50%;border:7px solid #3b1426;background:#ffc933;color:#3b1426;font:inherit;font-size:22px;font-weight:900;cursor:pointer;box-shadow:0 6px 0 #3b1426;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.cl-go:active{transform:translateY(4px);box-shadow:0 2px 0 #3b1426}.cl-go:disabled{background:#d8c8b0;cursor:default}
.cl-ov :focus-visible{outline:4px solid #1b6fd0;outline-offset:2px}
@media(max-width:520px),(max-height:560px){.cl-deck{gap:6px;padding:8px 10px 12px}.cl-stick{width:134px;height:134px}.cl-go{width:94px;height:94px;font-size:18px}.cl-sm{padding:4px 9px;font-size:.92rem}.cl-lcd{padding:3px 8px;font-size:.85rem}.cl-lcd b{font-size:18px}}
.cl-sign{position:relative;padding:12px 8px 12px!important;border-radius:12px;background:#b92a22;background-image:radial-gradient(circle,#fff3b0 0 3px,transparent 3.6px),radial-gradient(circle,#fff3b0 0 3px,transparent 3.6px);background-size:22px 8px,22px 8px;background-repeat:repeat-x;background-position:0 1px,11px calc(100% - 1px);animation:clBulb .9s steps(2) infinite}
@keyframes clBulb{to{background-position:22px 1px,-11px calc(100% - 1px)}}
.cl-out{position:relative;height:38px;margin:-4px 0 -2px 10px;width:min(34%,190px);background:#1f0a14;border:4px solid #fff4dc;border-radius:10px;overflow:hidden;box-shadow:inset 0 9px 14px #000}
.cl-out span{position:absolute;left:8px;top:50%;transform:translateY(-50%);color:#ffd95a;font-weight:800;font-size:.85rem}
.cl-out i{position:absolute;right:16px;top:-42px;font-size:1.5rem;font-style:normal}.cl-out i.in{animation:clBox .7s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes clBox{to{top:-1px}}
.cl-go.ok{background:#2ecc55!important;color:#fff;animation:clOk .5s infinite alternate}
@keyframes clOk{to{transform:scale(1.07)}}
.cl-sm[aria-pressed="true"]{background:#52b788;color:#fff}
.cl-glass canvas{touch-action:none;cursor:grab}
@media(prefers-reduced-motion:reduce){.cl-sign,.cl-go.ok{animation:none}}
.cl-ban{display:flex;align-items:center;gap:12px;background:#fff1c9;border-color:#f0b429!important;line-height:1.5}.cl-ban>div{flex:1;min-width:0}.cl-ban small{color:#7a5200}.cl-ban-i{font-size:2rem}.cl-ban .btn{flex:none;min-height:48px}
`;
    document.head.appendChild(s);
  }

  window.PuppyClaw = {
    mount(hooks) {
      H = hooks; addStyle();
      check(); setInterval(() => { if (check()) H.refresh(); }, 60000);
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-claw-open]')) open(); });
    },
    isOpen: () => !!ov, open, close, earn, teacherGive, extraGive, extraLeft, roboGive, roboOn, paintGive, paintOn, bugOn, bugLeft, bug3, demoOn, PAINT_NEED, left, teacherLeft, roundsLeft, caught, check, hatLeft, bannerHtml,
    ENG_PLAYS, OLD_PLAYS, TEACHER_TRIES, EXTRA_PLAYS, DAY_MAX, DROP,
    _t: { data, rounds, teacherDay, use, win, goldOk, todayStr, PRIZES, get m() { return M && M._t; } }
  };
})();
