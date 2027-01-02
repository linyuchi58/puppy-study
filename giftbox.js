// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🎁 連續登入禮物盒（v3.44.0；v3.45.1 同步後重新檢查＋往回推天數＋見面禮）
// 老師 2026-12-01：「只要連續進來，就主動在第二天出現禮物盒，可以旋轉抽禮物，都是屬於解鎖狗狗相關的，
//                   以道具為主，也提供加星星的抽中，最多5顆」
// 規則（AI 先訂的預設，等老師確認）：
//   ‧ 「進來」＝當天打開網站（不用先學習）。昨天也有進來 → 連續天數 +1；中間斷一天以上 → 從 1 天重新算。
//   ‧ 連續第 2 天起，每天第一次打開網站，禮物盒會自己跳出來（一天一次）。如果正在作答，會等空下來再出現。
//   ‧ 打開禮物盒 → 轉盤轉一次。12 格一樣大：8 格是狗狗道具（2 格「限定裝飾」＋6 格免費道具），4 格是星星（1、2、3、5 顆）。
//   ‧ 限定裝飾：只有禮物盒抽得到的 6 樣狗狗配件，抽到就永久擁有並幫狗狗戴上；6 樣都有了，改送 3⭐。
//   ‧ 免費道具：放進「禮物盒道具袋」，在餵食／玩具按鈕上顯示「🎁 免費 ×N」，用的時候先用免費的，不扣星星。
//   ‧ 這和「🎡 連續學習轉盤」（昨天有學習、今天學習後才出現、固定給星星）是兩件事，可能同一天都出現。
//   ‧ v3.60.0：老師蓋章可以加送一次（老師 2026-12-16）。和每天那一次分開算；tgot＝老師送過幾次、tused＝抽掉幾次
//     （兩個都只會變多，雲端合併取大的也不會重複送）、tday＝最近一次是哪天送的。沒抽就關掉網頁，下次打開會再出現。
// 紀錄：state.login = { last, n, best, box, opens, inv: { 道具代號: 數量 }, log: [[日期, 獎品代號], …] }
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function todayStr(off) { const d = new Date(); if (off) d.setDate(d.getDate() + off); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  function daysBetween(a, b) { const t = s => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 86400000); }

  // 轉盤 12 格（一樣大、機會一樣）：[代號, 圖示, 名稱, 顏色, 種類, 數值]
  //   wear：限定裝飾；item：免費道具（數值＝幾個）；star：星星
  const SLICES = [
    ['wear1', '🎀', '限定裝飾', '#f7a6b8', 'wear', 1],
    ['can', '🥫', '罐頭', '#fbcf9c', 'item', 1],
    ['star1', '⭐', '1 顆星', '#fff3b0', 'star', 1],
    ['bone', '🦴', '潔牙骨×2', '#d4ccf5', 'item', 2],
    ['ball', '⚽', '皮球×2', '#b9e4a8', 'item', 2],
    ['star3', '🌟', '3 顆星', '#ffe082', 'star', 3],
    ['wear2', '🎀', '限定裝飾', '#f6c6e7', 'wear', 1],
    ['frisbee', '🥏', '飛盤×2', '#a9d6f2', 'item', 2],
    ['star2', '⭐', '2 顆星', '#fff3b0', 'star', 2],
    ['bath', '🛁', '洗香香', '#c6e9e3', 'item', 1],
    ['yarn', '🧶', '毛線球×2', '#fbe0c4', 'item', 2],
    ['star5', '💫', '5 顆星', '#ffd54f', 'star', 5]
  ];
  const STAR_MAX = 5;
  // 只有禮物盒抽得到的裝飾（pet_wear.js 的 CATALOG 裡，解鎖方式 'gift'）
  const GIFT_WEAR = ['gift_bone', 'gift_sunflower', 'gift_berry', 'gift_bell', 'gift_paw', 'gift_bandana'];
  const WEAR_ALL_STARS = 3;   // 限定裝飾都有了，改送幾顆星

  let H = null, ov = null, spinning = false, timer = 0, teacherBox = false;

  function data() {
    const st = H.getState();
    if (!st.login || typeof st.login !== 'object' || Array.isArray(st.login)) st.login = {};
    const L = st.login;
    if (typeof L.last !== 'string') L.last = '';
    if (typeof L.box !== 'string') L.box = '';
    ['n', 'best', 'opens', 'tgot', 'tused'].forEach(k => { L[k] = Math.max(0, parseInt(L[k], 10) || 0); });
    if (!L.inv || typeof L.inv !== 'object' || Array.isArray(L.inv)) L.inv = {};
    if (!Array.isArray(L.log)) L.log = [];
    return L;
  }
  // 打開網站（或換日）時呼叫：更新連續天數。回傳今天是連續第幾天
  function touch(day) {
    const L = data(), td = day || todayStr();
    if (L.last === td) return L.n;
    const diff = L.last ? daysBetween(L.last, td) : 0;
    if (L.last && diff === 1) L.n += 1;
    else if (L.last && diff <= 0) return L.n;   // 時鐘被調回去：不動
    else L.n = 1;
    L.last = td;
    L.best = Math.max(L.best, L.n);
    H.save();
    return L.n;
  }
  function due() {
    const L = data(), td = todayStr();
    return L.last === td && (L.n >= 2 || (WELCOME && L.first === td)) && L.box !== td;
  }
  // 老師加送、還沒抽的次數
  function extra() { if (!H) return 0; const L = data(); return Math.max(0, L.tgot - L.tused); }
  function extraToday() { return !!H && data().tday === todayStr(); }
  function addExtra(delay) {
    if (!H) return false;
    const L = data();
    L.tgot = Math.max(L.tgot, L.tused) + 1; L.tday = todayStr();
    H.save();
    soon(delay || 1500);
    return true;
  }
  const waiting = () => due() || extra() > 0;
  // v3.45.1 老師 2026-12-01：「我第三天進來也沒出現抽獎」——v3.44.0 以前網站沒有記「哪天有進來」，
  //   所以第一次升級時，用以前留下的學習紀錄（有學習、打卡、英打、遊戲時間的日子）往回推連續天數；
  //   而且以前就用過的學生，第一次看到這個功能直接送一次「見面禮」。只做一次（L.v = 2）。
  const BACKFILL = true;   // false＝不往回推，從今天重新算
  const WELCOME = true;    // false＝不送見面禮
  function activeDays(st) {
    const set = {};
    const add = d => { if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) set[d] = 1; };
    const keysOf = o => (o && typeof o === 'object' && !Array.isArray(o)) ? Object.keys(o) : [];
    keysOf(st.history).forEach(d => { const h = st.history[d]; if (h && (+h.xp > 0 || +h.stars > 0)) add(d); });
    keysOf(st.checkins).forEach(d => { if (keysOf(st.checkins[d]).length) add(d); });
    ['typing', 'playtime', 'mathkit', 'mathc'].forEach(k => keysOf(st[k] && st[k].days).forEach(add));
    if (st.streak) add(st.streak.last);
    return set;
  }
  function migrate() {
    const L = data();
    if (L.v === 2) return false;
    const st = H.getState(), td = todayStr(), days = activeDays(st);
    if (L.last && L.last !== td) days[L.last] = 1;
    const had = Object.keys(days).some(d => d < td);
    if (BACKFILL) {
      let k = 0;
      while (days[todayStr(-(k + 1))]) k++;
      if (k > 0) {
        if (L.last === td) L.n = Math.max(L.n, k + 1);
        else { L.n = k; L.last = todayStr(-1); }   // 接下來 touch() 會把今天算進去
        L.best = Math.max(L.best, L.n);
      }
    }
    if (WELCOME && had && L.box !== td && !L.opens) L.first = td;
    L.v = 2;
    return true;
  }
  // 任何同步（轉移碼、雲端、匯入、還原備份）存檔後都會呼叫：重新算今天、該出現就跳出來
  let checking = false;
  function check() {
    if (!H || checking) return;
    checking = true;
    try {
      const changed = migrate();
      if (data().last !== todayStr()) touch();
      else if (changed) H.save();
      soon(1500);
    } catch (e) { /* 禮物盒出錯不影響存檔 */ }
    checking = false;
  }
  function inv(kind) { try { return H ? Math.max(0, +data().inv[kind] || 0) : 0; } catch (e) { return 0; } }
  // v3.61.0 夾娃娃機也會送道具、限定裝飾
  function addItem(code, n) { const L = data(); L.inv[code] = (+L.inv[code] || 0) + n; }
  function addWear(addStars) {
    const miss = missingWear();
    if (!miss.length) { addStars(WEAR_ALL_STARS); return { text: `限定裝飾你全部都有了！改送 ${WEAR_ALL_STARS} 顆星星` }; }
    const id = miss[Math.floor(Math.random() * miss.length)], r = H.wearOf(id);
    H.giveWear(id);
    return { text: `${r[1]} 限定裝飾「${r[2]}」！已經幫狗狗戴上了`, id };
  }
  // 用掉一個免費道具。回傳 true＝有用到
  function useFree(kind) {
    const L = data();
    if (!(+L.inv[kind] > 0)) return false;
    L.inv[kind] = +L.inv[kind] - 1;
    if (!L.inv[kind]) delete L.inv[kind];
    return true;
  }
  function missingWear() {
    const closet = (H.getState().pets || {}).closet || {};
    return GIFT_WEAR.filter(id => !closet[id] && H.wearOf(id));
  }

  // 抽一格（12 格機會一樣）。rnd：0～1 的亂數（測試可以指定）
  function draw(rnd) {
    const r = typeof rnd === 'number' ? rnd : Math.random();
    return Math.min(SLICES.length - 1, Math.floor(r * SLICES.length));
  }
  // 發獎：回傳 { icon, text }
  function grant(idx, pickWear, fromTeacher) {
    const L = data(), s = SLICES[idx], td = todayStr();
    const [code, icon, , , kind, val] = s;
    let out;
    if (kind === 'star') {
      const n = Math.min(STAR_MAX, val);
      H.addStars(n, fromTeacher ? `🎁 加送的禮物盒：+${n}⭐` : L.n >= 2 ? `🎁 連續來 ${L.n} 天的禮物盒：+${n}⭐` : `🎁 見面禮物盒：+${n}⭐`);
      out = { icon, text: `${n} 顆星星！`, code };
    } else if (kind === 'item') {
      L.inv[code] = (+L.inv[code] || 0) + val;
      const it = H.ITEMS[code] || [icon, code];
      out = { icon: it[0], text: `免費「${it[1]}」×${val}！放進道具袋了，餵狗狗、陪牠玩的時候先用免費的，不扣星星。`, code };
    } else {
      const miss = missingWear();
      if (!miss.length) {
        H.addStars(WEAR_ALL_STARS, `🎁 限定裝飾都收集齊了：+${WEAR_ALL_STARS}⭐`);
        out = { icon: '🌟', text: `限定裝飾你全部都有了！改送 ${WEAR_ALL_STARS} 顆星星。`, code: 'wear_star' };
      } else {
        const id = typeof pickWear === 'number' ? miss[pickWear % miss.length] : miss[Math.floor(Math.random() * miss.length)];
        const r = H.wearOf(id);
        H.giveWear(id);
        out = { icon: r[1], text: `限定裝飾「${r[2]}」！已經幫狗狗戴上了（衣櫃裡可以換），永遠是你的。`, code: 'wear:' + id };
      }
    }
    if (fromTeacher) L.tused += 1; else L.box = td;
    L.opens += 1;
    L.log = L.log.concat([[td, out.code]]).slice(-30);
    H.save();
    return out;
  }

  // ── 畫面 ──
  function wheelSvg() {
    const N = SLICES.length, R = 140, C = 150;
    let s = `<svg class="gb-wheel" viewBox="0 0 300 300" aria-hidden="true"><g class="gb-rot">`;
    SLICES.forEach(([, icon, name, col], i) => {
      const a0 = (i / N) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2;
      const x0 = C + R * Math.cos(a0), y0 = C + R * Math.sin(a0), x1 = C + R * Math.cos(a1), y1 = C + R * Math.sin(a1);
      s += `<path d="M${C},${C} L${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${col}" stroke="#fff" stroke-width="3"/>`;
      const am = (a0 + a1) / 2, deg = am * 180 / Math.PI + 90;
      const tx = C + R * 0.68 * Math.cos(am), ty = C + R * 0.68 * Math.sin(am);
      s += `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) rotate(${deg.toFixed(1)})"><text y="-4" text-anchor="middle" font-size="22">${icon}</text><text y="16" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a3b32">${esc(name)}</text></g>`;
    });
    s += `</g><circle cx="${C}" cy="${C}" r="24" fill="#fff" stroke="#e3d6c3" stroke-width="4"/><text x="${C}" y="${C + 8}" text-anchor="middle" font-size="24">🎁</text></svg>`;
    return s;
  }
  function show() {
    if (!H || ov || !waiting()) return false;
    const L = data();
    teacherBox = !due();   // 兩種都有：先開每天那一次，再開老師送的
    ov = document.createElement('div');
    ov.className = 'gb-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="gb-panel">
      ${teacherBox ? `<div class="gb-title">🎁 加送的禮物盒！</div>
      <div class="gb-sub">你表現得很棒，多送你一次${extra() > 1 ? `（還有 ${extra()} 次）` : ''}！打開禮物盒，轉轉看會抽到什麼～</div>` : L.n >= 2 ? `<div class="gb-title">🎁 連續來 <b>${L.n}</b> 天的禮物盒！</div>
      <div class="gb-sub">謝謝你每天都來找${esc(H.petName())}！打開禮物盒，轉轉看會抽到什麼～</div>` : `<div class="gb-title">🎁 新功能見面禮！</div>
      <div class="gb-sub">${esc(H.petName())}準備了禮物盒送你！以後只要連續每天都來，從第 2 天起每天都有一次～</div>`}
      <button class="gb-box" id="gbBox" aria-label="打開禮物盒"><span class="gb-lid">🎀</span><span class="gb-body">🎁</span><span class="gb-tap">點我打開！</span></button>
      <div class="gb-spin" id="gbSpin" hidden>
        <div class="gb-wrap"><div class="gb-pin">▼</div>${wheelSvg()}</div>
        <button class="btn btn-orange gb-go" id="gbGo">🎯 轉一下！</button>
      </div>
      <div class="gb-res" id="gbRes" hidden></div>
      ${teacherBox ? '' : `<p class="gb-foot">明天再來，連續天數會變成 ${L.n + 1} 天，禮物盒還會再出現喔！</p>`}
    </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => { if (ov) ov.classList.add('on'); });
    ov.querySelector('#gbBox').addEventListener('click', () => {
      const box = ov.querySelector('#gbBox');
      box.classList.add('open');
      if (window.PuppyFx) window.PuppyFx.tone('bounce');
      setTimeout(() => { if (!ov) return; box.hidden = true; ov.querySelector('#gbSpin').hidden = false; }, 450);
    });
    ov.querySelector('#gbGo').addEventListener('click', spin);
    return true;
  }
  function spin() {
    if (!ov || spinning || !(teacherBox ? extra() > 0 : due())) return;
    spinning = true;
    const go = ov.querySelector('#gbGo');
    go.disabled = true; go.textContent = '轉呀轉…';
    const idx = draw();
    const N = SLICES.length;
    const jitter = (Math.random() - 0.5) * (360 / N) * 0.6;
    const deg = 360 * 5 + (360 - (idx + 0.5) * (360 / N)) + jitter;   // 指針在正上方
    const rot = ov.querySelector('.gb-rot');
    rot.style.transition = 'transform 3.6s cubic-bezier(.17,.67,.2,1)';
    rot.style.transformOrigin = '150px 150px';
    rot.style.transform = `rotate(${deg}deg)`;
    let ticks = 0;
    const tk = setInterval(() => { if (window.PuppyFx && ticks++ < 24) window.PuppyFx.tone('roll'); }, 140);
    setTimeout(() => {
      clearInterval(tk);
      spinning = false;
      if (!ov) return;
      const res = grant(idx, undefined, teacherBox);
      if (window.PuppyFx) { window.PuppyFx.tone('win'); try { window.PuppyFx.confetti(); } catch (e) { /* 忽略 */ } }
      try { H.dog('pat'); } catch (e) { /* 忽略 */ }
      const box = ov.querySelector('#gbRes');
      box.hidden = false;
      box.innerHTML = `<div class="gb-prize">${esc(res.icon)}</div><div class="gb-ptext">${esc(res.text)}</div><button class="btn btn-green" id="gbOk">太棒了，謝謝！</button>`;
      go.hidden = true;
      box.querySelector('#gbOk').addEventListener('click', close);
      if (H.refresh) H.refresh();
    }, 3800);
  }
  function close() {
    if (!ov) return;
    const el = ov; ov = null;
    el.classList.remove('on');
    setTimeout(() => el.remove(), 250);
    if (H && H.refresh) H.refresh();
    soon(1200);   // 還有老師送的：接著出現
  }
  // 等空下來（沒有在作答、沒有其他視窗）再跳出來
  function soon(delay) {
    if (!H || timer || !waiting() || H.noPopup) return;
    timer = setTimeout(function tryShow() {
      timer = 0;
      if (!waiting() || ov) return;
      if (H.busy && H.busy()) { timer = setTimeout(tryShow, 3000); return; }
      show();
    }, delay == null ? 2500 : delay);
  }

  function addStyle() {
    if (document.getElementById('giftboxStyle')) return;
    const st = document.createElement('style');
    st.id = 'giftboxStyle';
    st.textContent = `
.gb-ov{position:fixed;inset:0;z-index:9000;background:rgba(40,30,24,.5);display:flex;align-items:center;justify-content:center;padding:12px;opacity:0;transition:opacity .25s}
.gb-ov.on{opacity:1}
.gb-panel [hidden]{display:none!important}
.gb-panel{background:#fffdf6;border-radius:24px;max-width:460px;width:100%;max-height:96vh;overflow:auto;padding:16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.3)}
.gb-title{font-size:1.35rem;font-weight:900;color:#d84315}.gb-title b{font-size:1.7rem}
.gb-sub{font-weight:700;color:#6d4c41;margin:4px 0 8px;line-height:1.6}
.gb-box{position:relative;border:0;background:none;cursor:pointer;width:200px;height:200px;margin:4px auto;display:block;font-family:inherit;animation:gbShake 1.6s ease-in-out infinite}
.gb-body{font-size:130px;line-height:1;display:block}
.gb-lid{position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:58px;transition:transform .45s,opacity .45s}
.gb-box.open .gb-lid{transform:translate(-50%,-90px) rotate(-30deg);opacity:0}
.gb-box.open{animation:none;transform:scale(1.1)}
.gb-tap{position:absolute;bottom:-4px;left:0;right:0;font-weight:900;color:#fff;background:#ff7043;border-radius:999px;padding:4px 0;font-size:1.05rem}
@keyframes gbShake{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-7deg)}80%{transform:rotate(7deg)}90%{transform:rotate(-4deg)}}
.gb-wrap{position:relative;width:min(300px,78vw);margin:0 auto}
.gb-wheel{display:block;width:100%;height:auto}
.gb-pin{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:30px;color:#e53935;z-index:2;text-shadow:0 2px 0 #fff}
.gb-go{min-height:50px;font-size:1.15rem;margin-top:10px;min-width:180px}
.gb-prize{font-size:4rem;animation:gbPop .5s ease-out}
@keyframes gbPop{from{transform:scale(.3);opacity:0}}
.gb-ptext{font-weight:800;font-size:1.1rem;line-height:1.7;margin:4px 0 10px;color:#3b3229}
.gb-res .btn{min-height:48px;font-size:1.05rem}
.gb-foot{color:#8a6d5a;font-weight:700;font-size:.9rem;margin:10px 0 0}
`;
    document.head.appendChild(st);
  }

  window.PuppyGift = {
    mount(hooks) {
      H = hooks; addStyle();
      checking = true;
      try { const m = migrate(); const was = data().last; touch(); if (m && was === data().last) H.save(); } finally { checking = false; }
      soon(4500);
      // 網頁開著過了半夜、或從背景切回來：換日就重新算
      document.addEventListener('visibilitychange', () => { if (!document.hidden && H) { if (data().last !== todayStr()) { touch(); if (H.refresh) H.refresh(); } soon(1500); } });
    },
    isOpen: () => !!ov,
    inv, useFree, addItem, addWear, extra, extraToday, addExtra, due, show, soon, check,
    SLICES, GIFT_WEAR, STAR_MAX,
    _t: { data, touch, migrate, activeDays, BACKFILL, WELCOME, draw, grant, missingWear, daysBetween, todayStr, close }
  };
})();
