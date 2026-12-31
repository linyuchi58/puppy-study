// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》小狗樂園第三批活動（v3.158.0）：
//   原本建議的 8 種：看小狗做換你做、青蛙跳數線、生活字卡、跟小狗動一動、表情猜一猜、我想要……、分類小幫手、小狗的一天
//   時鐘＋生活基本能力 4 種：看時鐘、看標誌、該怎麼辦、打電話求救
// 老師 2026-12-31：「可以繼續把其他的都做出來。此外，時鐘部分、生活基本能力的訓練，也可以幫我研究看看能否加入什麼單元」
// 原則和 park.js、park_more.js 一樣：沒有倒數、沒有叉叉、不扣分；全程語音；先把答案亮給他看，會了才慢慢晚一點提示；按到別的就告訴他那是什麼，再帶著做對。
(function () {
  'use strict';
  window.PuppyParkLife = function (A) {
    const { app, pick, shuf, note, snd, say, dog, later, idle, tap, bar, bits, step } = A, S = () => A.S();
    const el = h => { const d = document.createElement('div'); d.className = 'scr'; d.innerHTML = h; app.insertBefore(d, app.firstChild); return d; };
    const begin = (k, n, done) => { A.enter(k); bar(n, done); };
    const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const NUM = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], CNT = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    const last = {}, pickNew = (k, n) => { let i; do { i = Math.floor(Math.random() * n); } while (n > 1 && i === last[k]); last[k] = i; return i; };
    // 記錄＋升降級：第 1 級（馬上提示）做滿 4 次就升；之後連續自己做對 4 次升、連續看提示 3 次降
    const adv = (k, self, max) => { const o = S()[k]; A.log(k, self); if (o.lv === 1 && max > 1) { if (++o.up >= 4) { o.up = o.down = 0; o.lv = 2; } } else step(o, self, 4, 3, max); A.save(); };
    const T = {};   // 自動測試用
    const talk = (x, keep) => (Array.isArray(x) ? A.seq(x, keep) : say(x, keep)), E = t => [t, 1], C = t => [t, 0];   // 陣列＝中英文接著唸

    // ── 共用：看題目，點一個 ──
    // o：{ k, n（第幾題）, N（一輪幾題）, head（上面的 HTML）, q（唸的題目）, tip（提示時再說的話）, ops [{ h, cls, no（按到這個時說的話） }]（第一個是答案）, ms, yes（答對說的話）, keep（不洗牌）, wait, next, max }
    function choose(o) {
      begin(o.k, o.N, o.n);
      const list = o.ops.map((x, i) => Object.assign({ i }, x)), ord = o.keep ? list.slice().sort((a, b) => a.at - b.at) : shuf(list);
      const d = el(`${o.head}<div class="opts ${o.row || ''}">${ord.map(x => `<button class="opt ${x.cls || ''}" data-i="${x.i}">${x.h}</button>`).join('')}</div>`), bs = [...d.querySelectorAll('.opts > .opt')], good = bs.find(b => b.dataset.i === '0');
      let helped = false, over = false, busy = false;
      const hint = () => { if (!over) { helped = true; good.classList.add('hint'); } };
      talk(o.q); later(hint, o.ms || 700);
      bs.forEach(b => tap(b, () => {
        if (busy || over) return;
        if (b !== good) { busy = true; snd.tap(); b.classList.add('dim'); talk(o.ops[+b.dataset.i].no, true); hint(); later(() => { busy = false; }, o.lag || 1700); return; }
        over = true; bs.forEach(x => { x.classList.remove('hint'); x.classList.add(x === good ? 'yes' : 'dim'); }); snd.yes(); bits(...mid(good), 14); talk(o.yes, true); if (o.done) o.done(d); if (o.learn) o.learn(!helped);
        adv(o.k, !helped, o.max); later(() => (o.n + 1 >= o.N ? A.reward() : o.next(o.n + 1)), o.wait || 3000);
      }));
      idle(() => { if (!over) { hint(); talk(o.tip || o.q, true); } }, 10000);
      T.cur = { k: o.k, good, bs, get over() { return over; } };
      return d;
    }
    const ask = (t, extra) => `<div class="ask">${dog('')}<span>${t}</span>${extra || ''}</div>`;

    // ════ 看時鐘 ════
    const DAYT = { 7: ['⏰', '起床'], 8: ['🏫', '上學'], 10: ['📖', '上課'], 12: ['🍱', '吃午餐'], 1: ['😴', '睡午覺'], 3: ['⚽', '下課玩'], 4: ['🏠', '回家'], 6: ['🍚', '吃晚餐'], 9: ['🛏️', '睡覺'] };
    const clockSvg = (h, m, hot) => {
      const P = (deg, r) => [100 + Math.sin(deg * Math.PI / 180) * r, 100 - Math.cos(deg * Math.PI / 180) * r], a = (h % 12) * 30 + m * 0.5, b = m * 6;
      const hand = (deg, r, w, c) => { const [x, y] = P(deg, r); return `<path d="M100 100L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; };
      return `<svg class="clk" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" fill="#fff" stroke="#4a3826" stroke-width="7"/>${Array.from({ length: 12 }, (_, i) => { const n = i + 1, [x, y] = P(n * 30, 74), on = hot && n === h; return `${on ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#ffcf3f"/>` : ''}<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="21" font-weight="900" fill="#4a3826">${n}</text>`; }).join('')}${hand(b, 62, 6, '#2b7de0')}${hand(a, 40, 11, '#e0433a')}<circle cx="100" cy="100" r="8" fill="#4a3826"/></svg>`;
    };
    const KT = [null, { n: 2, ms: 0, t: '整點，兩個選，馬上提示' }, { n: 2, ms: 5000, t: '整點，兩個選' }, { n: 3, ms: 6000, t: '整點，三個選' }, { n: 2, ms: 6000, half: 1, t: '幾點半，兩個選' }, { n: 3, ms: 8000, half: 2, t: '整點和幾點半，三個選' }, { set: 1, ms: 8000, t: '自己把時鐘撥到幾點' }];
    const tName = (h, m) => `${NUM[h]}點${m ? '半' : ''}`, tShow = (h, m) => `${h} 點${m ? '半' : ''}`;
    function clock(n0) {
      const n = n0 || 0, C = S().clock, L = KT[C.lv]; if (L.set) return setClock(n);
      const h = pickNew('clock', 12) + 1, m = L.half === 1 || (L.half === 2 && Math.random() < 0.5) ? 30 : 0, seen = new Set([h + '-' + m]), ops = [[h, m]];
      while (ops.length < L.n) { const x = L.half === 2 && Math.random() < 0.4 ? h : Math.floor(Math.random() * 12) + 1, y = L.half === 2 ? pick([0, 30]) : m; if (!seen.has(x + '-' + y)) { seen.add(x + '-' + y); ops.push([x, y]); } }
      const e = !m && DAYT[h], why = m ? `紅色短針走過 ${h} 一半，藍色長針指 6，是${tName(h, m)}` : `紅色短針指 ${h}，藍色長針指 12，是${tName(h, m)}`;
      choose({ k: 'clock', n, N: 5, max: KT.length - 1, ms: L.ms, next: clock, wait: 4200, q: '現在幾點？', tip: why + '。', yes: `對了！${why}。${e ? `${e[1]}的時間！` : ''}`, row: 'side',
        head: `<div class="clkw">${clockSvg(h, m, C.lv < 3 && !m)}<div class="ask"><span>現在幾點？<em id="ev"></em></span></div></div>`, done: d => { if (e) d.querySelector('#ev').textContent = ` ${e[0]} ${e[1]}`; },
        ops: ops.map(([x, y]) => ({ h: `<b class="tm">${tShow(x, y)}</b>`, cls: 't', no: `這是${tName(x, y)}。看紅色短針，是${tName(h, m)}！` })) });
      T.cur.h = h; T.cur.m = m;
    }
    function setClock(n) {
      begin('clock', 5, n); const h = pickNew('clock', 12) + 1, L = KT[S().clock.lv]; let c = (h + 6 + Math.floor(Math.random() * 3)) % 12 + 1, helped = false, over = false; if (c === h) c = h % 12 + 1;
      const d = el(`<div class="clkw"><div id="ck">${clockSvg(c, 0)}</div><div class="ask"><span>撥到 <b class="nb">${h}</b> 點</span></div></div><div class="cntw row"><button class="big" id="bk">◀ 往回</button><button class="big okb" id="ok">✔ 好了</button><button class="big" id="fw">往前 ▶</button></div>`), ck = d.querySelector('#ck'), ok = d.querySelector('#ok'), fw = d.querySelector('#fw'), bk = d.querySelector('#bk'), q = `把時鐘撥到${tName(h, 0)}。`;
      const way = () => (c === h ? ok : (h - c + 12) % 12 <= 6 ? fw : bk), glow = () => { [ok, fw, bk].forEach(b => b.classList.toggle('hint2', helped && !over && b === way())); }, hint = () => { if (!over) { helped = true; glow(); } };
      const mv = k => { if (over) return; c = (c - 1 + k + 12) % 12 + 1; ck.innerHTML = clockSvg(c, 0); note(500 + c * 20, 0, 0.14, 'triangle'); say(tName(c, 0), true); glow(); };
      say(q); later(hint, L.ms); tap(fw, () => mv(1)); tap(bk, () => mv(-1));
      tap(ok, () => { if (over) return; if (c !== h) { snd.tap(); say(`現在是${tName(c, 0)}，要撥到${tName(h, 0)}！`, true); hint(); return; } over = true; glow(); snd.yes(); bits(...mid(ck), 16); const e = DAYT[h]; say(`對了！${tName(h, 0)}！${e ? e[1] + '的時間！' : ''}`, true); adv('clock', !helped, KT.length - 1); later(() => (n + 1 >= 5 ? A.reward() : clock(n + 1)), 3300); });
      idle(() => { if (!over) { hint(); say(q, true); } }, 12000); T.cur = { k: 'clock', set: 1, way, get over() { return over; } };
    }

    // ════ 看標誌（自己畫的簡單標誌，不是官方圖）════
    const box = (bg, inner, r) => `<svg class="sgn" viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="${r || 14}" fill="${bg}"/>${inner}</svg>`;
    const man = (x, c, w) => `<circle cx="${x}" cy="27" r="9" fill="${c}"/>${w ? `<path d="M${x} 38l14 32h-28z" fill="${c}"/><path d="M${x - 5} 68v18M${x + 5} 68v18" stroke="${c}" stroke-width="6" stroke-linecap="round"/>` : `<rect x="${x - 9}" y="39" width="18" height="28" rx="6" fill="${c}"/><path d="M${x - 5} 64v22M${x + 5} 64v22" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`}`;
    const lamp = go => `<svg class="sgn" viewBox="0 0 100 100" aria-hidden="true"><rect x="24" y="3" width="52" height="94" rx="12" fill="#333"/><circle cx="50" cy="27" r="19" fill="${go ? '#5a2a28' : '#ff4038'}"/><circle cx="50" cy="73" r="19" fill="${go ? '#35d05a' : '#234a2c'}"/>${go ? '<circle cx="51" cy="62" r="4" fill="#fff"/><path d="M50 68v9M50 77l-6 9M50 77l6 9M44 73l12 -2" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"/>' : '<circle cx="50" cy="16" r="4" fill="#fff"/><path d="M50 22v12M46 34v6M54 34v6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'}</svg>`;
    // [名稱, 圖, 什麼時候要找它（問句）, 說明]
    const SG = [
      ['廁所', box('#2b7de0', man(30, '#fff') + '<path d="M50 14v72" stroke="#fff" stroke-width="3"/>' + man(71, '#fff', 1)), '想上廁所，要找哪一個？', '這裡可以上廁所'],
      ['紅燈', lamp(0), '看到哪一個要停下來？', '紅燈亮了，停下來等一等'],
      ['綠燈', lamp(1), '看到哪一個才可以過馬路？', '綠燈亮了，看看兩邊沒有車再走'],
      ['出口', box('#1f9d55', '<text x="50" y="38" text-anchor="middle" dominant-baseline="central" font-size="34" font-weight="900" fill="#fff">出口</text><path d="M20 72h48M56 60l14 12l-14 12" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'), '要出去，找哪一個？', '從這裡可以走出去'],
      ['垃圾桶', box('#2f7d4f', '<path d="M30 36h40l-5 46h-30z" fill="#fff"/><path d="M25 30h50M42 24h16" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'), '手上有垃圾，要找哪一個？', '垃圾丟在這裡'],
      ['禁止進入', '<svg class="sgn" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#e0332c"/><rect x="20" y="40" width="60" height="20" rx="3" fill="#fff"/></svg>', '哪一個告訴你不可以進去？', '不可以進去'],
      ['小心', '<svg class="sgn" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L95 90H5z" fill="#ffcf3f" stroke="#333" stroke-width="6" stroke-linejoin="round"/><path d="M50 36v26" stroke="#333" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="77" r="5.5" fill="#333"/></svg>', '哪一個告訴你要小心？', '這裡有危險，要小心'],
      ['醫院', box('#2468b8', '<text x="50" y="37" text-anchor="middle" dominant-baseline="central" font-size="48" font-weight="900" fill="#fff">H</text><text x="50" y="76" text-anchor="middle" dominant-baseline="central" font-size="25" font-weight="900" fill="#fff">醫院</text>'), '生病了，要去哪裡？', '醫生在這裡幫我們看病'],
      ['電梯', box('#5d7285', '<rect x="24" y="18" width="52" height="66" rx="5" fill="#fff"/><path d="M50 18v66" stroke="#5d7285" stroke-width="4"/><path d="M29 47l8 -13l8 13zM55 53l8 13l8 -13z" fill="#5d7285"/>'), '不想走樓梯，可以找哪一個？', '電梯可以帶你上樓、下樓'],
      ['公車站', box('#f08a24', '<rect x="20" y="22" width="60" height="46" rx="8" fill="#fff"/><rect x="27" y="30" width="46" height="18" rx="3" fill="#f08a24"/><circle cx="34" cy="73" r="8" fill="#333"/><circle cx="66" cy="73" r="8" fill="#333"/>'), '要坐公車，去哪裡等？', '在這裡等公車']
    ];
    const GL = [null, { n: 2, ms: 0, t: '聽名稱，兩個選，馬上提示' }, { n: 2, ms: 5000, t: '聽名稱，兩個選' }, { n: 3, ms: 6000, t: '聽名稱，三個選' }, { n: 2, ms: 7000, use: 1, t: '想一想要找哪一個，兩個選' }, { n: 3, ms: 9000, use: 1, t: '想一想要找哪一個，三個選' }];
    function sign(n0) {
      const n = n0 || 0, L = GL[S().sign.lv], i = pickNew('sign', S().sign.lv < 3 ? 6 : SG.length), g = SG[i], ot = shuf(SG.filter((_, j) => j !== i && !(L.use && ((i === 1 && j === 5) || (i === 5 && j === 1))))).slice(0, L.n - 1), q = L.use ? g[2] : `${g[0]}，在哪裡？`;
      choose({ k: 'sign', n, N: 5, max: GL.length - 1, ms: L.ms, next: sign, wait: 3800, q, tip: `${g[0]}！${g[3]}。`, yes: `對了！${g[0]}，${g[3]}。`, head: ask(L.use ? g[2] : g[0]), ops: [g].concat(ot).map(x => ({ h: `${x[1]}${L.use ? '' : `<span class="nm">${x[0]}</span>`}`, no: `這是${x[0]}。${g[0]}在這裡！` })) });
    }

    // ════ 該怎麼辦：遇到事情，要拿什麼、做什麼 ════
    const ND = [
      ['下雨了', '🌧️', '☂️', '雨傘', '撐雨傘，就不會淋濕'], ['好冷喔', '🥶', '🧥', '外套', '穿外套，身體就暖了'], ['口好渴', '😛', '🥤', '水', '喝水，就不渴了'], ['手髒髒', '✋', '🧼', '肥皂', '用肥皂洗手，手就乾淨了'], ['流鼻水', '🤧', '🧻', '衛生紙', '用衛生紙擦一擦，再丟垃圾桶'],
      ['手流血了', '🩸', '🩹', 'OK 繃', '跟大人說，貼上 OK 繃'], ['太陽好大', '☀️', '🧢', '帽子', '戴帽子，頭就不會太熱'], ['肚子好餓', '😋', '🍚', '飯', '吃飯，肚子就飽了'], ['房間好暗', '🌑', '💡', '電燈', '打開電燈，就看得到了'], ['地上有落葉', '🍂', '🧹', '掃把', '掃一掃，地上就乾淨了'],
      ['要睡覺了', '😴', '🛏️', '床', '躺在床上，蓋好被子'], ['門鎖住了', '🚪', '🔑', '鑰匙', '用鑰匙打開門'], ['牙齒髒髒', '🦷', '🪥', '牙刷', '用牙刷刷一刷']
    ];
    const NX = { 0: [6], 1: [6, 10], 3: [4, 5], 4: [3], 5: [3, 4], 6: [0], 9: [4] };   // 也說得通的答案，不要一起出現
    const NL = [null, { n: 2, ms: 0, t: '兩個選，馬上提示' }, { n: 2, ms: 5000, t: '兩個選，5 秒後才提示' }, { n: 3, ms: 6000, t: '三個選' }, { n: 3, ms: 9000, plain: 1, t: '三個選，只有圖沒有字' }];
    function need(n0) {
      const n = n0 || 0, L = NL[S().need.lv], i = pickNew('need', ND.length), g = ND[i], ot = shuf(ND.filter((_, j) => j !== i && !(NX[i] || []).includes(j))).slice(0, L.n - 1);
      choose({ k: 'need', n, N: 5, max: NL.length - 1, ms: L.ms, next: need, wait: 3900, q: `${g[0]}，要用什麼？`, tip: `${g[0]}，要用${g[3]}！`, yes: `對了！${g[4]}。`, head: `<div class="ask"><i class="bg">${g[1]}</i><span>${g[0]}，要用什麼？</span></div>`, ops: [g].concat(ot).map(x => ({ h: `<i>${x[2]}</i>${L.plain ? '' : x[3]}`, cls: L.plain ? '' : 'w', no: `這是${x[3]}。${g[0]}，要用${g[3]}！` })) });
    }

    // ════ 打電話求救：119、110（只是練習，不會真的打出去）════
    const PH = [['🔥', '失火了！', '119', '消防隊'], ['🤕', '有人受傷了，流很多血！', '119', '救護車'], ['🦹', '有壞人！', '110', '警察'], ['😵', '有人昏倒了！', '119', '救護車'], ['👣', '走丟了，找不到家人！', '110', '警察']];
    const HL = [null, { show: 1, ms: 0, t: '看著號碼打，一個一個亮' }, { show: 1, ms: 5000, t: '看著號碼打' }, { show: 0, ms: 5000, pre: 1, t: '先選號碼，再自己打' }];
    function phone(n0) {
      const n = n0 || 0, L = HL[S().phone.lv], i = pickNew('phone', PH.length), p = PH[i]; if (!L.pre) return dial(n, p, L, false);
      begin('phone', 3, n); const d = el(`<div class="ask"><i class="bg">${p[0]}</i><span>${p[1]}要打幾號？</span></div><div class="opts">${['119', '110'].map(x => `<button class="opt t" data-v="${x}"><b class="tm">${x}</b><small>${x === '119' ? '🚒🚑' : '🚓'}</small></button>`).join('')}</div>`), bs = [...d.querySelectorAll('.opt')], good = bs.find(b => b.dataset.v === p[2]); let helped = false, over = false, busy = false;
      const q = `${p[1]}要打幾號？`, hint = () => { if (!over) { helped = true; good.classList.add('hint'); } }; say(q); later(hint, L.ms);
      bs.forEach(b => tap(b, () => { if (busy || over) return; if (b !== good) { busy = true; snd.tap(); b.classList.add('dim'); say(`${p[1]}要找${p[3]}，打${numSay(p[2])}！`, true); hint(); later(() => { busy = false; }, 2000); return; } over = true; snd.yes(); good.classList.remove('hint'); good.classList.add('yes'); say(`對了！找${p[3]}！`, true); later(() => dial(n, p, L, helped), 2000); }));
      idle(() => { if (!over) { hint(); say(q, true); } }, 10000); T.cur = { k: 'phone', good, bs, get over() { return over; } };
    }
    const numSay = s => [...s].map(c => CNT[+c]).join('，');
    function dial(n, p, L, helped0) {
      begin('phone', 3, n); let at = 0, helped = helped0, over = false, hm = 0; const num = p[2];
      const d = el(`<div class="ask"><i class="bg">${p[0]}</i><span>${L.show ? p[1] : ''}打 ${L.show ? `<b class="nb">${num}</b>` : '電話'}</span></div><div class="phn"><div class="phs">${[...num].map(() => '<u></u>').join('')}</div><div class="phk">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => `<button data-v="${k}">${k}</button>`).join('')}</div></div>`), ks = [...d.querySelectorAll('.phk button')], us = [...d.querySelectorAll('.phs u')], key = () => ks.find(b => b.dataset.v === num[at]);
      const hint = () => { if (over) return; helped = true; ks.forEach(b => b.classList.toggle('hint2', b === key())); }, arm = () => { hm++; const my = hm; ks.forEach(b => b.classList.remove('hint2')); later(() => { if (my === hm) hint(); }, L.ms || 500); };
      say(L.show ? `${p[1]}打電話找${p[3]}，${numSay(num)}。` : `打${numSay(num)}。`); arm();
      const press = v => { if (over) return; note(500 + +v * 40, 0, 0.18, 'sine', 0.14); if (v !== num[at]) { say(`這是${CNT[+v]}，要按${CNT[+num[at]]}！`, true); hint(); return; } us[at].textContent = v; at++; say(CNT[+v], true); if (at < num.length) { arm(); return; } over = true; hm++; ks.forEach(b => b.classList.remove('hint2')); adv('phone', !helped, HL.length - 1); later(() => { snd.yes(); bits(innerWidth / 2, innerHeight / 2, 16); d.querySelector('.ask span').textContent = `${p[3]}來幫忙了！`; say(`打通了！要說你在哪裡、發生什麼事。${p[3]}來幫忙了！`, true); }, 900); later(() => { say('這是練習。真的有危險，才可以打這個電話喔！', true); }, 6800); later(() => (n + 1 >= 3 ? A.reward() : phone(n + 1)), 11500); };
      ks.forEach(b => tap(b, () => press(b.dataset.v))); A.onKey(k => { if (/^\d$/.test(k)) press(k); });
      idle(() => { if (!over) { hint(); say(`按${CNT[+num[at]]}！`, true); } }, 10000); T.cur = { k: 'phone', dial: 1, key, get over() { return over; } };
    }

    // ════ 看小狗做，換你做 ════
    const DO = [['🍌', '香蕉皮', '🗑️', '垃圾桶', '丟進'], ['📖', '書', '🎒', '書包', '放進'], ['🧸', '小熊', '📦', '箱子', '收進'], ['🍎', '蘋果', '🧺', '籃子', '放進'], ['🧦', '襪子', '👟', '鞋子旁邊', '放在'], ['💧', '水', '🌱', '小草', '澆'], ['🍚', '飯', '😋', '嘴巴', '送到'], ['✉️', '信', '📮', '郵筒', '投進'], ['🔑', '鑰匙', '🚪', '門', '插進'], ['🪙', '錢', '🐷', '小豬撲滿', '投進']];
    const doTxt = x => (x[4] === '澆' ? '幫小草澆水' : `把${x[1]}${x[4]}${x[3]}`);
    const DL = [null, { b: 1, ms: 0, t: '一個東西、一個地方，馬上提示' }, { b: 2, ms: 5000, t: '兩個地方選一個' }, { b: 3, ms: 7000, t: '三個地方選一個' }];
    function mimic(n0) {
      const n = n0 || 0, L = DL[S().mimic.lv], i = pickNew('mimic', DO.length), g = DO[i], bx = shuf([g].concat(shuf(DO.filter((_, j) => j !== i)).slice(0, L.b - 1))); begin('mimic', 5, n);
      const d = el(`${ask('看小狗做')}<div class="mmc"><div class="opts mbx">${bx.map(x => `<button class="opt w" data-g="${x === g ? 1 : 0}" data-n="${x[3]}"><i>${x[2]}</i>${x[3]}</button>`).join('')}</div><div class="mit"><button class="it" id="mi">${g[0]}</button></div></div><div class="hand" id="hd">🐾</div>`), it = d.querySelector('#mi'), hd = d.querySelector('#hd'), bs = [...d.querySelectorAll('.mbx .opt')], good = bs.find(b => b.dataset.g === '1'), tx = d.querySelector('.ask span');
      let turn = false, held = false, over = false, helped = false, dragOn = null;
      const mv = (x, y, anim) => { const r = it.getBoundingClientRect(), cur = it._p || [0, 0], bx0 = r.left + r.width / 2 - cur[0], by0 = r.top + r.height / 2 - cur[1]; it._p = [x - bx0, y - by0]; it.style.transition = anim ? `transform ${anim}ms ease-in-out` : 'none'; it.style.transform = `translate(${it._p[0]}px,${it._p[1]}px)`; };
      const back = () => { it._p = [0, 0]; it.style.transition = 'transform .4s'; it.style.transform = ''; };
      const show = () => { turn = false; held = false; bs.forEach(b => b.classList.remove('hint')); tx.textContent = '看小狗做'; say(`看小狗做！${doTxt(g)}。`); hd.style.display = 'block'; const a = mid(it); hd.style.transition = 'none'; hd.style.left = a[0] + 'px'; hd.style.top = a[1] + 'px'; later(() => { const b = mid(good); hd.style.transition = 'left 1.5s ease-in-out, top 1.5s ease-in-out'; hd.style.left = b[0] + 'px'; hd.style.top = b[1] + 'px'; mv(b[0], b[1], 1500); }, 1700); later(() => { snd.pop(); bits(...mid(good), 8); }, 3300); later(() => { hd.style.display = 'none'; back(); }, 4000); later(() => { turn = true; tx.textContent = '換你做！'; say(`換你做！${doTxt(g)}。`); later(hint, L.ms || 400); }, 4600); };
      const hint = () => { if (over || !turn) return; helped = true; it.classList.toggle('hint2', !held); good.classList.toggle('hint', held || !!dragOn); };
      const drop = b => { if (!turn || over) return; if (b !== good) { snd.tap(); say(`這是${b.dataset.n}。${doTxt(g)}！`, true); back(); held = false; it.classList.remove('hold'); hint(); return; } over = true; it.classList.remove('hint2', 'hold'); good.classList.remove('hint'); mv(...mid(good), 300); later(() => { it.style.visibility = 'hidden'; good.classList.add('yes'); snd.yes(); bits(...mid(good), 14); say(`${pick(['好棒！', '做得好！', '跟小狗一樣！'])}${doTxt(g)}了！`, true); }, 330); adv('mimic', !helped, DL.length - 1); later(() => (n + 1 >= 5 ? A.reward() : mimic(n + 1)), 3300); };
      // 拖過去，或是先點東西、再點地方，都可以
      it.addEventListener('pointerdown', e => { e.preventDefault(); if (!turn || over) return; dragOn = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; try { it.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } it.classList.add('hold'); note(600, 0, 0.1, 'triangle'); if (helped) hint(); });
      it.addEventListener('pointermove', e => { if (!dragOn || e.pointerId !== dragOn.id) return; if (Math.hypot(e.clientX - dragOn.x, e.clientY - dragOn.y) > 12) dragOn.far = true; if (dragOn.far) mv(e.clientX, e.clientY); });
      const up = e => { if (!dragOn || e.pointerId !== dragOn.id) return; const far = dragOn.far; dragOn = null; if (over) return; if (!far) { held = true; say(`${g[1]}，要${g[4]}哪裡？`, true); if (helped) hint(); return; } const h = bs.find(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left - 25 && e.clientX < r.right + 25 && e.clientY > r.top - 25 && e.clientY < r.bottom + 25; }); if (h) drop(h); else { back(); it.classList.remove('hold'); if (helped) hint(); } };
      it.addEventListener('pointerup', up); it.addEventListener('pointercancel', up);
      bs.forEach(b => tap(b, () => { if (!turn || over) return; if (!held) { say('先點下面的東西！', true); it.classList.add('hint2'); return; } drop(b); }));
      later(show, 300); idle(() => { if (turn && !over) { hint(); say(`${doTxt(g)}！`, true); } }, 12000);
      T.cur = { k: 'mimic', it, good, bs, get turn() { return turn; }, get over() { return over; } };
    }

    // ════ 青蛙跳數線 ════
    const FL = [null, { max: 5, s: [0], j: [1, 2, 3], ms: 0, t: '從 0 開始，跳 1～3 格，馬上提示' }, { max: 5, s: [0, 1, 2], j: [1, 2, 3], ms: 4000, t: '往前跳 1～3 格' }, { max: 10, s: [2, 3, 4, 5], j: [2, 3, 4], ms: 5000, t: '1～10，往前跳 2～4 格' }, { max: 10, s: [1, 2, 3, 4, 5], j: [2, 3, 4], guess: 1, ms: 9000, t: '先猜會跳到哪裡' }, { max: 10, s: [5, 6, 7, 8], j: [-1, -2, -3], ms: 6000, t: '往回跳 1～3 格' }];
    function hop(n0) {
      const n = n0 || 0, F = S().hop, L = FL[F.lv], s = pick(L.s), j = pick(L.j), to = s + j, dir = j > 0 ? 1 : -1, k = Math.abs(j); begin('hop', 5, n); let at = s, helped = false, over = false, busy = false, hm = 0;
      const d = el(`<div class="ask"><i class="bg">🐸</i><span>${L.guess ? `${s} 再跳 ${k} 格，會到哪裡？` : `${dir > 0 ? '往前' : '往回'}跳 <b class="nb">${k}</b> 格`}</span></div><div class="nl" style="--n:${L.max + 1}">${Array.from({ length: L.max + 1 }, (_, i) => `<button class="pd" data-i="${i}"><b>${i}</b></button>`).join('')}<div class="fg" id="fg">🐸</div></div><div class="jm" id="jm"></div>`), ps = [...d.querySelectorAll('.pd')], fg = d.querySelector('#fg'), q = L.guess ? `青蛙在${CNT[s]}，再跳${NUM[k]}格，會到哪裡？` : `青蛙在${CNT[s]}，${dir > 0 ? '往前' : '往回'}跳${NUM[k]}格！`;
      const put = () => { const p = ps[at]; fg.style.left = p.offsetLeft + p.offsetWidth / 2 + 'px'; fg.style.top = p.offsetTop + 'px'; }, want = () => ps[L.guess ? to : at + dir];
      const hint = () => { if (over) return; helped = true; ps.forEach(p => p.classList.toggle('hint2', p === want())); }, arm = () => { hm++; const my = hm; ps.forEach(p => p.classList.remove('hint2')); later(() => { if (my === hm) hint(); }, L.ms || 500); };
      const go = () => { at += dir; put(); fg.classList.remove('hop2'); void fg.offsetWidth; fg.classList.add('hop2'); note(440 + at * 45, 0, 0.18, 'triangle', 0.14); d.querySelector('#jm').textContent = '🟢'.repeat(Math.abs(at - s)); };
      const fin = () => { over = true; hm++; adv('hop', !helped, FL.length - 1); later(() => { snd.yes(); ps[to].classList.add('on'); bits(...mid(ps[to]), 14); say(dir > 0 ? `到了！${CNT[s]}加${CNT[k]}，是${CNT[to]}！` : `到了！${CNT[s]}減${CNT[k]}，是${CNT[to]}！`, true); }, 700); later(() => (n + 1 >= 5 ? A.reward() : hop(n + 1)), 4000); };
      later(put, 30); say(q); arm();
      ps.forEach((p, i) => tap(p, () => {
        if (over || busy) return;
        if (i !== +want().dataset.i) { snd.tap(); say(i === at ? '青蛙在這裡，換下一格！' : L.guess ? `一格一格數，再跳${NUM[k]}格，是${CNT[to]}！` : `一次跳一格，下一格是${CNT[at + dir]}！`, true); hint(); return; }
        if (L.guess) { busy = true; hm++; ps.forEach(x => x.classList.remove('hint2')); for (let x = 0; x < k; x++) later(() => { go(); say(CNT[x + 1], true); if (x === k - 1) fin(); }, 300 + x * 850); return; }
        go(); say(CNT[Math.abs(at - s)], true); if (at === to) fin(); else arm();
      }));
      const rs = () => put(); addEventListener('resize', rs); A.onLeave(() => removeEventListener('resize', rs));
      idle(() => { if (!over) { hint(); say(q, true); } }, 10000); T.cur = { k: 'hop', want, get over() { return over; }, get busy() { return busy; } };
    }

    // ════ 生活字卡 ════
    const WD = [['🚪', '門'], ['🚻', '廁所'], ['🍚', '飯'], ['💧', '水'], ['👕', '衣服'], ['👖', '褲子'], ['👟', '鞋子'], ['🎒', '書包'], ['🏫', '學校'], ['🏠', '家'], ['🚌', '公車'], ['🛑', '停'], ['⚠️', '小心'], ['🔥', '火'], ['🥛', '牛奶'], ['🍎', '蘋果'], ['🧼', '肥皂'], ['🏥', '醫院'], ['💊', '藥'], ['📞', '電話']];
    const WL = [null, { n: 2, ms: 0, m: 'same', t: '找一樣的字，馬上提示' }, { n: 2, ms: 5000, m: 'same', t: '找一樣的字' }, { n: 2, ms: 6000, m: 'pic', t: '看圖找字，兩個選' }, { n: 3, ms: 7000, m: 'pic', t: '看圖找字，三個選' }, { n: 3, ms: 9000, m: 'read', t: '看字找圖，三個選' }];
    function word(n0) {
      const n = n0 || 0, L = WL[S().word.lv], i = pickNew('word', S().word.lv < 3 ? 10 : WD.length), g = WD[i], ot = shuf(WD.filter((_, j) => j !== i)).slice(0, L.n - 1), rd = L.m === 'read', q = rd ? '這是什麼字？找一找圖。' : L.m === 'same' ? `${g[1]}。找一樣的字！` : `${g[1]}，是哪一個字？`;
      choose({ k: 'word', n, N: 5, max: WL.length - 1, ms: L.ms, next: word, q, tip: `${g[1]}在這裡！`, yes: `對了！${g[1]}！`, head: `<div class="ask">${rd ? '' : `<i class="bg">${g[0]}</i>`}<span class="${L.m === 'pic' ? '' : 'wd'}">${L.m === 'pic' ? '是哪一個字？' : g[1]}</span></div>`, ops: [g].concat(ot).map(x => ({ h: rd ? `<i>${x[0]}</i>` : `<b class="wd2">${x[1]}</b>`, cls: rd ? '' : 't', no: `這是${x[1]}。${g[1]}在這裡！` })) });
    }

    // ════ 跟小狗動一動 ════
    const MV = [['jump', '⬆️', '跳一跳', 700], ['spin', '🔄', '轉一圈', 1700], ['clap', '👏', '拍拍手', 650], ['reach', '🙌', '手舉高高', 1500], ['sway', '↔️', '左邊、右邊搖一搖', 1000], ['tread', '🦶', '踏踏步', 650], ['breath', '🌬️', '深呼吸', 3400], ['head', '✋', '摸摸頭', 900]];
    const ML = [null, { c: 3, t: '每個動作 3 下' }, { c: 5, t: '每個動作 5 下' }, { c: 8, t: '每個動作 8 下' }];
    function move(n0) {
      const n = n0 || 0, L = ML[S().move.lv], m = MV[pickNew('move', MV.length)], c = m[0] === 'spin' ? Math.min(2, L.c) : m[0] === 'breath' ? 3 : L.c; begin('move', 4, n); let at = 0, over = false, ready = false;
      const d = el(`<div class="ask"><i class="bg">${m[1]}</i><span>${m[2]}</span></div><div class="mv ${m[0]}" id="mv" style="--t:${m[3]}ms">${dog('', 'happy')}<em id="mc"></em></div><button class="big go2" id="go" style="visibility:hidden">👍 我做好了</button>`), mc = d.querySelector('#mc'), go = d.querySelector('#go'), bx = d.querySelector('#mv');
      say(`站起來，跟小狗一起${m[2]}！`); const run = () => { bx.classList.add('run'); at = 0; const beat = () => { if (over) return; at++; mc.textContent = at; mc.classList.remove('hop2'); void mc.offsetWidth; mc.classList.add('hop2'); note(at % 2 ? 392 : 523, 0, 0.2, 'triangle', 0.14); if (m[0] === 'breath') say('吸氣，吐氣', true); else say(CNT[at], true); if (at < c) later(beat, Math.max(1000, m[3])); else later(() => { bx.classList.remove('run'); ready = true; go.style.visibility = ''; go.classList.add('hint2'); say('做好了，點一下大按鈕！', true); }, Math.max(1100, m[3])); }; beat(); };
      later(run, 2800);
      const done = () => { if (!ready || over) return; over = true; go.classList.remove('hint2'); snd.yes(); bits(innerWidth / 2, innerHeight / 2, 18); d.querySelector('.dog').classList.add('hop'); say(pick(['好棒！身體動起來了！', '你好厲害！', '動一動，好舒服！']), true); const o = S().move; A.log('move', true); if (++o.up >= 8) { o.up = 0; o.lv = Math.min(ML.length - 1, o.lv + 1); } A.save(); later(() => (n + 1 >= 4 ? A.reward() : move(n + 1)), 2800); };
      tap(go, done); tap(bx, done); A.onKey(done); idle(() => { if (ready && !over) say('做好了，點一下大按鈕！', true); }, 14000); T.cur = { k: 'move', go, get ready() { return ready; }, get over() { return over; } };
    }

    // ════ 表情猜一猜 ════
    const FC = [['😀', '開心', ['收到禮物了', '跟朋友一起玩', '老師說你好棒'], '開心的時候，可以笑一笑，跟朋友說'], ['😢', '難過', ['冰淇淋掉在地上', '玩具壞掉了', '好朋友回家了'], '難過的時候，可以哭一哭，請大人抱抱'], ['😡', '生氣', ['玩具被搶走了', '有人推你', '積木被弄倒了'], '生氣的時候，先深呼吸，再說：我不喜歡'], ['😨', '害怕', ['打雷了，好大聲', '房間好暗', '看到大狗一直叫'], '害怕的時候，可以找大人陪你'], ['😴', '想睡覺', ['很晚了，一直打哈欠', '昨天太晚睡'], '想睡覺的時候，就去休息'], ['😲', '嚇一跳', ['氣球突然破掉', '有人從門後面跳出來'], '嚇一跳的時候，拍拍胸口，慢慢呼吸']];
    const EL = [null, { n: 2, ms: 0, m: 'same', t: '找一樣的臉，馬上提示' }, { n: 2, ms: 5000, m: 'name', t: '聽名稱找臉，兩個選' }, { n: 3, ms: 6000, m: 'name', t: '聽名稱找臉，三個選' }, { n: 2, ms: 8000, m: 'why', t: '聽事情猜心情，兩個選' }, { n: 3, ms: 9000, m: 'why', t: '聽事情猜心情，三個選' }];
    function face(n0) {
      const n = n0 || 0, L = EL[S().face.lv], i = pickNew('face', S().face.lv < 3 ? 4 : FC.length), g = FC[i], ot = shuf(FC.filter((_, j) => j !== i && !(L.m === 'why' && ([3, 5].includes(i) && [3, 5].includes(j) || [1, 2].includes(i) && [1, 2].includes(j))))).slice(0, L.n - 1), w = pick(g[2]), q = L.m === 'why' ? `${w}，小狗會覺得怎麼樣？` : L.m === 'same' ? `${g[1]}的臉。找一樣的！` : `${g[1]}的臉，是哪一個？`;
      choose({ k: 'face', n, N: 5, max: EL.length - 1, ms: L.ms, next: face, wait: 5200, q, tip: `會覺得${g[1]}！`, yes: `對了！${g[1]}！${g[3]}。`, head: L.m === 'same' ? `<div class="ask"><i class="bg">${g[0]}</i><span>${g[1]}</span></div>` : ask(L.m === 'why' ? w : g[1]), ops: [g].concat(ot).map(x => ({ h: `<i>${x[0]}</i>${x[1]}`, cls: 'w', no: `這是${x[1]}。${g[1]}在這裡！` })) });
    }

    // ════ 我想要……（圖卡說話，沒有對錯）════
    const WT = [['🥤', '喝水'], ['🚻', '上廁所'], ['🍪', '吃點心'], ['🙋', '請你幫忙'], ['😴', '休息一下'], ['⚽', '玩球'], ['🤒', '說我不舒服'], ['🎵', '聽音樂'], ['🏠', '回家'], ['📖', '看書'], ['🤫', '安靜一點'], ['🤗', '抱抱']], WH = [['🙂', '我'], ['✅', '想要'], ['🙅', '不想要']];
    const AL = [null, { n: 4, t: '點一張圖，小狗幫你說' }, { n: 6, me: 1, t: '先點「我想要」，再點圖' }, { n: 8, me: 1, no: 1, t: '想要、不想要，八張圖' }];
    function want(n0) {
      const n = n0 || 0, L = AL[S().want.lv]; begin('want', 3, n); const ops = shuf(WT.slice(0, Math.max(8, L.n))).slice(0, L.n); let who = L.me ? 0 : 1, it = null, over = false;
      const d = el(`<div class="strip" id="st"></div>${L.me ? `<div class="opts wm"><button class="opt w" data-w="1"><i>✅</i>我想要</button>${L.no ? '<button class="opt w" data-w="2"><i>🙅</i>我不想要</button>' : ''}</div>` : ''}<div class="opts wg n${L.n}">${ops.map(x => `<button class="opt w" data-i="${WT.indexOf(x)}"><i>${x[0]}</i>${x[1]}</button>`).join('')}</div>`), st = d.querySelector('#st'), all = [...d.querySelectorAll('.opt')];
      const draw = () => { st.innerHTML = `<span class="${who ? 'f' : ''}">${who ? `${WH[who][0]} 我${WH[who][1]}` : '？'}</span><span class="${it ? 'f' : ''}">${it ? `${it[0]} ${it[1]}` : '？'}</span><button class="big sm${who && it ? ' hint2' : ''}" id="sp">🔊 說出來</button>`; tap(st.querySelector('#sp'), speak); all.forEach(b => b.classList.toggle('yes', b.dataset.w ? +b.dataset.w === who : !!it && WT[+b.dataset.i] === it)); };
      const speak = () => { if (over) return; if (!who) { say('先點「我想要」！', true); d.querySelector('[data-w]').classList.add('hint'); return; } if (!it) { say('你想要什麼？點一張圖！', true); return; } over = true; all.forEach(b => b.classList.remove('hint')); snd.yes(); say(`我${WH[who][1]}${it[1]}！`, true); st.classList.add('hop2'); bits(...mid(st), 12); later(() => say(who === 2 ? '好，不想要可以說出來！' : '說得很清楚，好棒！', true), 2300); const o = S().want; A.log('want', true); if (++o.up >= 6) { o.up = 0; o.lv = Math.min(AL.length - 1, o.lv + 1); } A.save(); later(() => (n + 1 >= 3 ? A.reward() : want(n + 1)), 4800); };
      draw(); say(n ? '還想要什麼？' : '你想要什麼？點一點，小狗幫你說！');
      all.forEach(b => tap(b, () => { if (over) return; b.classList.remove('hint'); if (b.dataset.w) { who = +b.dataset.w; say(`我${WH[who][1]}`, true); } else { it = WT[+b.dataset.i]; say(it[1], true); } snd.pop(); draw(); if (who && it && !L.me) later(speak, 900); }));
      idle(() => { if (!over) say(who && it ? '點「說出來」！' : who ? '你想要什麼？點一張圖！' : '先點「我想要」！', true); }, 10000); T.cur = { k: 'want', d, get over() { return over; } };
    }

    // ════ 分類小幫手 ════
    const CT = [
      [['😋', '可以吃的', '🍎 蘋果,🍞 麵包,🍌 香蕉,🍪 餅乾,🥚 蛋'], ['👕', '穿的', '👕 衣服,👖 褲子,🧦 襪子,👟 鞋子,🧢 帽子']], [['🐾', '動物', '🐶 小狗,🐱 小貓,🐰 兔子,🐟 魚,🐘 大象'], ['🚗', '車子', '🚌 公車,🚒 消防車,🚲 腳踏車,🚕 計程車,🚛 卡車']],
      [['🍉', '水果', '🍎 蘋果,🍌 香蕉,🍉 西瓜,🍇 葡萄,🍓 草莓'], ['🎒', '上課用的', '✏️ 鉛筆,📖 書,📏 尺,✂️ 剪刀,🖍️ 蠟筆']], [['🥵', '熱熱的', '☀️ 太陽,🔥 火,🍜 熱湯麵,☕ 熱茶'], ['🥶', '冰冰的', '🧊 冰塊,🍦 冰淇淋,⛄ 雪人,🍧 剉冰']],
      [['✅', '安全的', '🎨 畫畫,📖 看書,⚽ 在操場玩球,🧼 洗手'], ['⛔', '危險的', '🔥 玩火,🔌 摸插座,💊 亂吃藥,🚗 在馬路上玩']], [['♻️', '回收', '🥫 鐵罐,📰 報紙,📦 紙箱,🧃 飲料盒'], ['🗑️', '垃圾', '🧻 用過的衛生紙,🩹 用過的 OK 繃,😷 用過的口罩,🖍️ 斷掉的蠟筆']]
    ].map(c => c.map(b => [b[0], b[1], b[2].split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; })]));
    const TL = [null, { c: [0, 1], ms: 0, t: '吃的穿的、動物車子，馬上提示' }, { c: [0, 1, 2], ms: 5000, t: '兩類，5 秒後才提示' }, { c: [3, 4, 5], ms: 7000, t: '冷熱、安全危險、回收垃圾' }];
    let srt = null;
    function sort(n0) {
      const n = n0 || 0, L = TL[S().sort.lv]; if (!n || !srt) { const c = CT[pick(L.c)]; srt = { c, q: shuf(shuf(c[0][2].slice()).slice(0, 3).map(x => [x, 0]).concat(shuf(c[1][2].slice()).slice(0, 3).map(x => [x, 1]))) }; }
      const [x, w] = srt.q[n], B = srt.c, g = B[w], o = B[1 - w], bn = b => `<i>${b[0]}</i>${b[1]}`, q = `${n ? '' : `分一分！${B[0][1]}，還是${B[1][1]}？`}${x[1]}，放哪裡？`;
      choose({ k: 'sort', n, N: 6, max: TL.length - 1, ms: L.ms, next: sort, keep: true, wait: 2700, q, tip: `${x[1]}是${g[1]}！`, yes: `對了！${x[1]}是${g[1]}！`, row: 'two', head: `<div class="opt srt" id="sx"><i>${x[0]}</i>${x[1]}</div>`, done: d => { const s = d.querySelector('#sx'), a = mid(s), b = mid(T.cur.good); s.style.transition = 'transform .5s'; s.style.transform = `translate(${b[0] - a[0]}px,${b[1] - a[1]}px) scale(.35)`; }, ops: [{ h: bn(g), cls: 'w bin', at: w, no: '' }, { h: bn(o), cls: 'w bin', at: 1 - w, no: `${x[1]}不是${o[1]}，是${g[1]}！` }] });
    }

    // ════ 小狗的一天 ════
    const DY = [['🌅', '⏰', '起床', '早上七點，起床了', '#ffe3b0'], ['🌅', '🪥', '刷牙洗臉', '刷刷牙，洗洗臉', '#ffe3b0'], ['🌅', '🍞', '吃早餐', '吃早餐，有力氣', '#ffe9b8'], ['☀️', '🏫', '去上學', '背書包，去上學', '#bfe8ff'], ['☀️', '🍱', '吃午餐', '中午十二點，吃午餐', '#a9dcff'], ['☀️', '⚽', '跟朋友玩', '下課了，跟朋友玩', '#a9dcff'], ['🌇', '🏠', '回家', '放學了，回家', '#ffc9a3'], ['🌇', '🍚', '吃晚餐', '晚上六點，吃晚餐', '#f2a98c'], ['🌙', '🛁', '洗澡', '洗香香', '#8f9ad8'], ['🌙', '🛏️', '睡覺', '晚上九點，晚安', '#5f6bb5']];
    const YL = [null, { p: [0, 3, 4, 9], n: 2, ms: 0, t: '一天 4 件事，馬上提示' }, { p: [0, 2, 3, 4, 6, 9], n: 2, ms: 5000, t: '一天 6 件事' }, { p: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], n: 3, ms: 7000, t: '一天 10 件事，三個選' }];
    let dayP = null;
    function day(n0) {
      const n = n0 || 0; if (!n || !dayP) dayP = YL[S().day.lv]; const L = dayP, N = L.p.length, x = DY[L.p[n]], fut = L.p.filter(i => Math.abs(i - L.p[n]) >= 3), ot = shuf(fut).slice(0, L.n - 1).map(i => DY[i]), prev = n ? DY[L.p[n - 1]] : null, q = n ? `${prev[2]}以後，做什麼？` : '新的一天！小狗早上先做什麼？';
      const d = choose({ k: 'day', n, N, max: YL.length - 1, ms: L.ms, next: day, wait: 3300, q, tip: `${x[3]}！`, yes: `${x[3]}！`, head: `<div class="tl2">${L.p.map((i, j) => `<u class="${j < n ? 'f' : j === n ? 'on' : ''}">${j < n ? DY[i][1] : DY[i][0]}</u>`).join('')}</div>${ask(n ? `${prev[2]}以後呢？` : '早上先做什麼？')}`, done: e => { const u = e.querySelectorAll('.tl2 u')[n]; u.textContent = x[1]; u.className = 'f'; }, ops: [x].concat(ot).map(y => ({ h: `<i>${y[1]}</i>${y[2]}`, cls: 'w', no: `${y[2]}，等一下再做。現在是${x[2]}！` })) });
      d.style.background = `linear-gradient(${x[4]} 0 62%, var(--land) 62% 100%)`;
    }

    // ════ 英語（v3.159.0，老師 2026-12-31 同意先做這三種）：聽的先、認字後；一次只學 3 個，會一個才換新的 ════
    // 會了幾次就換新的：o＝S().ew 或 S().ph
    const learn = (o, i, self, len) => { if (self) o.ok[i] = (o.ok[i] || 0) + 1; else o.ok[i] = o.lv === 1 ? Math.min(2, (o.ok[i] || 0) + 0.5) : Math.max(0, (o.ok[i] || 0) - 1); const at = o.act.indexOf(i); if (at >= 0 && o.ok[i] >= 3 && o.next < len) o.act[at] = o.next++; };
    const known = o => Object.keys(o.ok).map(Number).filter(i => o.ok[i] >= 3);
    // 這次考哪一個：正在學的為主，偶爾複習會的；不跟上一題一樣
    const turn3 = (k, o) => { const old = known(o).filter(i => i !== last[k] && !o.act.includes(i)), p = o.act.filter(i => i !== last[k]); return (last[k] = old.length && Math.random() < 0.25 ? pick(old) : pick(p.length ? p : o.act)); };
    // 1. 聽英文，點圖片
    const EW = [['🍎', 'apple', '蘋果'], ['🐶', 'dog', '狗'], ['💧', 'water', '水'], ['🐱', 'cat', '貓'], ['⚽', 'ball', '球'], ['📖', 'book', '書'], ['🍌', 'banana', '香蕉'], ['🐟', 'fish', '魚'], ['🥛', 'milk', '牛奶'], ['🚗', 'car', '車子'], ['🥚', 'egg', '蛋'], ['👕', 'shirt', '衣服'], ['🐰', 'rabbit', '兔子'], ['🍚', 'rice', '飯'], ['🚌', 'bus', '公車'], ['👟', 'shoes', '鞋子'], ['🎒', 'bag', '書包'], ['🐷', 'pig', '豬'], ['🍞', 'bread', '麵包'], ['☂️', 'umbrella', '雨傘'], ['🪑', 'chair', '椅子'], ['🏠', 'house', '房子'], ['✏️', 'pencil', '鉛筆'], ['🎩', 'hat', '帽子']];
    const EWL = [null, { n: 2, ms: 0, zh: 1, t: '有中文，兩張圖，馬上提示' }, { n: 2, ms: 4000, zh: 1, t: '有中文，兩張圖' }, { n: 2, ms: 6000, t: '只聽英文，兩張圖' }, { n: 3, ms: 7000, t: '只聽英文，三張圖' }, { n: 3, ms: 9000, w: 1, t: '只聽英文，三張圖加英文字' }];
    function ew(n0) {
      const n = n0 || 0, o = S().ew, L = EWL[o.lv], i = turn3('ew', o), g = EW[i], ot = shuf([...new Set(o.act.concat(known(o)))].filter(x => x !== i)).slice(0, L.n - 1).map(x => EW[x]);
      choose({ k: 'ew', n, N: 5, max: EWL.length - 1, ms: L.ms, next: ew, wait: 3800, lag: 1800, q: L.zh ? [E(g[1]), C(g[2]), E(g[1])] : [E(g[1]), E(g[1])], tip: [E(g[1]), C(`${g[2]}在這裡`)], yes: [C('對了！'), E(g[1]), E(g[1])], learn: self => learn(o, i, self, EW.length),
        head: ask(L.zh ? `<b class="en">${g[1]}</b> ${g[2]}` : L.w ? '聽一聽，點哪一個？' : `<b class="en">${g[1]}</b>`), ops: [g].concat(ot).map(x => ({ h: `<i>${x[0]}</i>${L.w ? `<b class="en">${x[1]}</b>` : ''}`, cls: L.w ? 'w' : '', no: [C('這是'), E(x[1]), C(`${x[2]}。`), E(g[1]), C('在這裡！')] })) });
    }
    // 2. 教室英語，動一動
    const EM = [['up', '🧍', 'Stand up', '站起來', 1300], ['sit', '🪑', 'Sit down', '坐下', 1500], ['clap', '👏', 'Clap your hands', '拍拍手', 700], ['jump', '🦘', 'Jump', '跳一跳', 800], ['spin', '🔄', 'Turn around', '轉一圈', 1800], ['reach', '🙌', 'Hands up', '手舉高', 1500], ['head', '👃', 'Touch your nose', '摸鼻子', 1000], ['sway', '👋', 'Wave your hand', '揮揮手', 900], ['tread', '🦶', 'Stomp your feet', '踏踏腳', 700], ['still', '🛑', 'Stop', '停下來', 1500]];
    const EML = [null, { zh: 1, t: '英文加中文，跟著小狗做' }, { t: '只說英文，跟著小狗做' }, { ch: 2, ms: 6000, t: '先聽英文選圖，再做動作，兩個選' }, { ch: 3, ms: 8000, t: '先聽英文選圖，再做動作，三個選' }];
    function emv(n0) {
      const n = n0 || 0, L = EML[S().emv.lv], i = pickNew('emv', S().emv.lv === 1 ? 6 : EM.length), m = EM[i]; if (!L.ch) return emDo(n, m, L, true);
      begin('emv', 4, n); const bad = [['up', 'reach', 'jump'], ['sit'], ['still']].find(a => a.includes(m[0])) || [], ops = shuf([m].concat(shuf(EM.filter(x => x !== m && !bad.includes(x[0]))).slice(0, L.ch - 1)));
      const d = el(`${ask('聽一聽，是哪一個？')}<div class="opts">${ops.map(x => `<button class="opt w" data-g="${x === m ? 1 : 0}" data-i="${EM.indexOf(x)}"><i>${x[1]}</i></button>`).join('')}</div>`), bs = [...d.querySelectorAll('.opt')], good = bs.find(b => b.dataset.g === '1'); let helped = false, over = false, busy = false; const hint = () => { if (!over) { helped = true; good.classList.add('hint'); } };
      A.seq([E(m[2] + '!'), E(m[2] + '!')]); later(hint, L.ms);
      bs.forEach(b => tap(b, () => { if (busy || over) return; if (b !== good) { busy = true; snd.tap(); b.classList.add('dim'); const x = EM[+b.dataset.i]; A.seq([C('這是'), E(x[2]), E(m[2]), C('在這裡！')], true); hint(); later(() => { busy = false; }, 1800); return; } over = true; good.classList.remove('hint'); good.classList.add('yes'); snd.yes(); A.seq([C(`對了！${m[3]}。`)], true); step(S().emv, !helped, 4, 3, EML.length - 1); A.save(); later(() => emDo(n, m, L, false), 2000); }));
      idle(() => { if (!over) { hint(); A.seq([E(m[2] + '!')], true); } }, 10000); T.cur = { k: 'emv', good, bs, get over() { return over; } };
    }
    function emDo(n, m, L, count) {
      begin('emv', 4, n); let ready = false, over = false; const d = el(`<div class="ask"><i class="bg">${m[1]}</i><span><b class="en">${m[2]}</b>${L.zh ? `<br>${m[3]}` : ''}</span></div><div class="mv ${m[0]}" id="mv" style="--t:${m[4]}ms">${dog('', 'happy')}</div><button class="big go2" id="go" style="visibility:hidden">👍 我做好了</button>`), go = d.querySelector('#go'), bx = d.querySelector('#mv');
      const cmd = L.zh ? [E(m[2] + '!'), C(m[3] + '！'), E(m[2] + '!')] : [E(m[2] + '!'), E(m[2] + '!')]; A.seq(cmd); later(() => bx.classList.add('run'), 900);
      later(() => { ready = true; go.style.visibility = ''; go.classList.add('hint2'); }, 5200);
      const done = () => { if (!ready || over) return; over = true; bx.classList.remove('run'); go.classList.remove('hint2'); snd.yes(); bits(innerWidth / 2, innerHeight / 2, 18); d.querySelector('.dog').classList.add('hop'); A.seq([E(pick(['Good job!', 'Great!', 'Very good!'])), C('做得好！')], true); A.log('emv', true); if (count) { const o = S().emv; if (++o.up >= 8) { o.up = 0; o.lv = Math.min(EML.length - 1, o.lv + 1); } } A.save(); later(() => (n + 1 >= 4 ? A.reward() : emv(n + 1)), 3000); };
      tap(go, done); tap(bx, done); A.onKey(done); idle(() => { if (!over) { A.seq(cmd, true); } }, 12000); T.cur = { k: 'emv', go, get ready() { return ready; }, get over() { return over; } };
    }
    // 3. 字母和聲音：聽單字，找開頭的字母（電腦語音唸不準單獨的字母音，所以用整個單字帶）
    const PHN = [['s', '☀️', 'sun', '太陽'], ['m', '🌙', 'moon', '月亮'], ['b', '⚽', 'ball', '球'], ['t', '🐯', 'tiger', '老虎'], ['f', '🐟', 'fish', '魚'], ['a', '🍎', 'apple', '蘋果'], ['p', '🐷', 'pig', '豬'], ['h', '🎩', 'hat', '帽子'], ['c', '🐱', 'cat', '貓'], ['r', '🐰', 'rabbit', '兔子'], ['l', '🦁', 'lion', '獅子'], ['o', '🐙', 'octopus', '章魚'], ['d', '🐶', 'dog', '狗'], ['g', '🐐', 'goat', '山羊'], ['e', '🥚', 'egg', '蛋'], ['n', '👃', 'nose', '鼻子'], ['w', '💧', 'water', '水'], ['k', '🔑', 'key', '鑰匙'], ['u', '☂️', 'umbrella', '雨傘'], ['j', '🧃', 'juice', '果汁'], ['i', '🐞', 'insect', '昆蟲'], ['v', '🚐', 'van', '廂型車'], ['y', '🪀', 'yo-yo', '溜溜球'], ['z', '🦓', 'zebra', '斑馬'], ['q', '👸', 'queen', '女王']];
    // 樣子或聲音太像的，不要同時當選項
    const NEAR = ['bdpq', 'mnwu', 'ck', 'gj', 'sz', 'ilj', 'fv', 'ae', 'ei', 'uvy', 'gq', 'ao'], near = (a, b) => a !== b && NEAR.some(x => x.includes(a) && x.includes(b));
    const PHL = [null, { n: 2, ms: 0, t: '兩個字母，馬上提示' }, { n: 2, ms: 5000, t: '兩個字母，5 秒後才提示' }, { n: 3, ms: 6000, t: '三個字母' }, { n: 3, ms: 8000, plain: 1, t: '三個字母，看不到英文單字' }], both = c => `<b class="en ab">${c.toUpperCase()}${c}</b>`;
    const colr = w => `<b class="en"><u>${w[0]}</u>${w.slice(1)}</b>`;
    function ph(n0) { const n = n0 || 0, o = S().ph; if (!n) { const p = o.act.filter(i => i !== last.ph0); last.ph0 = pick(p.length ? p : o.act); return phMeet(last.ph0); } phFind(n, n === 1 ? (last.ph = last.ph0) : turn3('ph', o)); }
    function phMeet(i) {
      begin('ph', 5, 0); const g = PHN[i], d = el(`<div class="ask">${dog('')}<span>聽一聽，點一點</span></div><div class="bpm"><button class="opt bz" id="bz">${both(g[0])}</button><button class="opt bp" id="bp"><i>${g[1]}</i>${colr(g[2])}</button></div>`), b = d.querySelector('#bz'); let k = 0;
      b.classList.add('hint'); A.seq([E(g[0].toUpperCase()), E(g[2]), C(g[3])]); const hit = () => { if (k >= 3) return; k++; b.classList.remove('hop2'); void b.offsetWidth; b.classList.add('hop2'); snd.pop(); bits(...mid(b), 6); A.seq([E(g[0].toUpperCase()), E(g[2])], true); if (k >= 3) { b.classList.remove('hint'); b.classList.add('yes'); A.log('ph', true); later(() => ph(1), 2600); } };
      tap(b, hit); tap(d.querySelector('#bp'), () => { snd.tap(); A.seq([E(g[2])], true); }); A.onKey(hit); idle(() => A.seq([C('點一點'), E(g[0].toUpperCase())], true), 9000); T.cur = { k: 'ph', meet: 1, hit, get over() { return k >= 3; } };
    }
    function phFind(n, i) {
      const o = S().ph, L = PHL[o.lv], g = PHN[i], pool = shuf([...new Set(o.act.concat(known(o)))].filter(x => x !== i && !near(PHN[x][0], g[0]))), ot = [];
      for (const x of pool.concat(shuf(PHN.map((_, j) => j)))) { if (ot.length >= L.n - 1) break; if (x !== i && !ot.includes(x) && !near(PHN[x][0], g[0]) && !ot.some(y => near(PHN[x][0], PHN[y][0]))) ot.push(x); }
      choose({ k: 'ph', n, N: 5, max: PHL.length - 1, ms: L.ms, next: ph, wait: 3900, lag: 1800, q: [E(g[2]), E(g[2]), C('是哪一個字母開頭？')], tip: [E(g[2]), C('開頭是'), E(g[0].toUpperCase())], yes: [C('對了！'), E(g[0].toUpperCase()), E(g[2])], learn: self => learn(o, i, self, PHN.length),
        head: `<div class="ask"><i class="bg">${g[1]}</i><span>${L.plain ? '哪個字母開頭？' : `<b class="en">＿${g[2].slice(1)}</b>`}</span></div>`, done: d => { d.querySelector('.ask span').innerHTML = colr(g[2]); }, ops: [i].concat(ot).map(x => ({ h: both(PHN[x][0]), cls: 't', no: [C('這是'), E(PHN[x][0].toUpperCase()), E(g[2]), C('的開頭是'), E(g[0].toUpperCase())] })) });
    }

    const row = (k, t, X) => [k, t, () => `第 ${S()[k].lv} 級／共 ${X.length - 1} 級（${X[S()[k].lv].t}）`, X.length - 1];
    return {
      T, kit: { adv, choose, begin, el, mid, ask, pickNew, T }, games: [['mimic', '🐾', '看我做', '#ff8a5c'], ['move', '🤸', '動一動', '#57c46a'], ['word', '字', '生活字卡', '#2b7de0'], ['face', '😀', '表情', '#ffb300'], ['want', '💬', '我想要', '#e0559a'], ['hop', '🐸', '青蛙跳', '#2fa37c'], ['clock', '🕒', '看時鐘', '#7a6ff0'], ['sort', '🧺', '分一分', '#d98324'], ['day', '🌞', '小狗的一天', '#f08a24'], ['sign', '🚦', '看標誌', '#1f9d55'], ['need', '🤔', '怎麼辦', '#4aa8ff'], ['phone', '📞', '打電話', '#e0433a'], ['ew', '🎧', '聽單字', '#4aa8ff'], ['emv', '🦘', '英語動一動', '#57c46a'], ['ph', 'Aa', '字母聲音', '#b57bff']],
      run: { mimic, move, word, face, want, hop, clock, sort, day, sign, need, phone, ew, emv, ph },
      enInfo: () => { const f = (o, X, j) => [known(o).map(i => X[i][j]).join('、') || '還沒有', o.act.map(i => X[i][j]).join('、')]; return f(S().ew, EW, 1).concat(f(S().ph, PHN, 0)); }, EW, PHN, near,
      levels: [row('mimic', '看小狗做換你做', DL), row('move', '跟小狗動一動', ML), row('word', '生活字卡', WL), row('face', '表情猜一猜', EL), row('want', '我想要……', AL), row('hop', '青蛙跳數線', FL), row('clock', '看時鐘', KT), row('sort', '分類小幫手', TL), row('day', '小狗的一天', YL), row('sign', '看標誌', GL), row('need', '該怎麼辦', NL), row('phone', '打電話求救', HL), row('ew', '聽英文點圖片', EWL), row('emv', '英語動一動', EML), row('ph', '字母和聲音', PHL)],
      names: { mimic: '看小狗做', move: '動一動', word: '生活字卡', face: '表情', want: '我想要', hop: '青蛙跳數線', clock: '看時鐘', sort: '分類', day: '小狗的一天', sign: '看標誌', need: '該怎麼辦', phone: '打電話求救', ew: '聽英文單字', emv: '英語動一動', ph: '字母和聲音' }
    };
  };
})();
