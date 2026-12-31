// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》小狗樂園第二批活動（v3.155.0）：注音小教室、小狗商店、一步一步做、數一數放一放、跟我打節奏
// 老師 2026-12-31：「希望也可以針對特殊生，製作簡易的注音符號認識，甚至引導學生發音」「關於給低成就的孩子，就照建議」
// 原則和 park.js 一樣：沒有倒數、沒有叉叉、不扣分；全程語音；按到別的就告訴他那是什麼，答案自己亮起來帶著做對。
// 做法：先把答案直接亮給他看，會了以後才慢慢晚一點提示（時間延遲提示）；每次只難一點點；一次只學 3 個，會一個才換新的。
// 錄音：預設關（大人設定裡打開）。只在這台電腦上放給自己聽，不存檔、不上傳、不打分數。
(function () {
  'use strict';
  window.PuppyParkMore = function (A) {
    const { app, pick, shuf, note, snd, say, dog, later, idle, tap, bar, bits, flash, step } = A, S = () => A.S();
    const el = (h, c) => { const d = document.createElement('div'); d.className = c || 'scr'; d.innerHTML = h; app.insertBefore(d, app.firstChild); return d; };
    const begin = (k, n, done) => { A.enter(k); bar(n, done); };
    const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

    // ════ 7. 注音小教室：看一看、聽一聽、跟著唸、找一找 ════
    // [注音, 圖, 詞, 嘴型, 怎麼發音]。先學嘴巴看得到動作的（ㄚㄇㄅㄧㄨ），樣子像的分開學
    const Z = [
      ['ㄚ', '🍵', '茶', 'open', '嘴巴張大大'], ['ㄇ', '🐱', '貓', 'shut', '嘴巴閉起來，用鼻子出聲'], ['ㄅ', '🎒', '包包', 'shut', '嘴巴先閉起來，再打開'], ['ㄧ', '👕', '衣服', 'wide', '嘴巴笑笑的，拉平平'], ['ㄨ', '🏠', '屋子', 'round', '嘴巴圓圓小小，像吹蠟燭'],
      ['ㄆ', '🍎', '蘋果', 'puff', '嘴巴閉起來，用力吹一口氣'], ['ㄈ', '✈️', '飛機', 'lip', '上面的牙齒輕輕碰下嘴唇，吹氣'], ['ㄛ', '👵', '婆婆', 'oval', '嘴巴圓圓的'], ['ㄉ', '🥚', '蛋', 'tip', '舌頭頂在牙齒後面，放開'], ['ㄜ', '🦢', '天鵝', 'half', '嘴巴打開一點點，扁扁的'],
      ['ㄌ', '🐯', '老虎', 'tip', '舌頭尖尖往上頂，再放下來'], ['ㄞ', '👒', '戴帽子的戴', 'open', '嘴巴先張大，再慢慢合起來'], ['ㄊ', '🐰', '兔子', 'tip', '舌頭頂住，用力吹一口氣'], ['ㄠ', '🐱', '貓', 'open', '嘴巴先張大，再變圓圓的'], ['ㄍ', '🐶', '狗', 'half', '舌頭後面抬高，再放開'],
      ['ㄋ', '🐮', '牛', 'tip', '舌頭頂住，用鼻子出聲'], ['ㄟ', '🥤', '杯子', 'wide', '嘴巴扁扁的，慢慢笑開'], ['ㄏ', '🐵', '猴子', 'half', '嘴巴打開，哈一口氣'], ['ㄡ', '🐶', '狗', 'oval', '嘴巴圓圓的，越來越小'], ['ㄎ', '🥤', '可樂', 'half', '舌頭後面抬高，用力吹氣'],
      ['ㄙ', '3️⃣', '三', 'teeth', '牙齒合起來，輕輕吹氣'], ['ㄩ', '🐟', '魚', 'round', '嘴巴嘟起來'], ['ㄐ', '🐔', '雞', 'wide', '嘴巴笑笑的，舌頭貼上去，放開'], ['ㄢ', '⛰️', '山', 'open', '嘴巴張開，最後用鼻子出聲'], ['ㄒ', '🍉', '西瓜', 'wide', '嘴巴笑笑的，輕輕吹氣'],
      ['ㄗ', '👄', '嘴巴', 'teeth', '牙齒合起來，舌頭頂一下，放開'], ['ㄑ', '🎈', '氣球', 'wide', '嘴巴笑笑的，用力吹氣'], ['ㄤ', '🍬', '糖果', 'open', '嘴巴張大，聲音跑到鼻子'], ['ㄓ', '🕷️', '蜘蛛', 'curl', '舌頭尖尖往上翹，頂住，放開'], ['ㄣ', '🚪', '門', 'half', '嘴巴打開一點，最後用鼻子出聲'],
      ['ㄘ', '🌱', '草', 'teeth', '牙齒合起來，用力吹氣'], ['ㄕ', '🦁', '獅子', 'curl', '舌頭往上翹，輕輕吹氣'], ['ㄥ', '💡', '電燈', 'half', '嘴巴打開，聲音跑到鼻子'], ['ㄔ', '🚗', '車子', 'curl', '舌頭往上翹，用力吹氣'], ['ㄝ', '🍃', '葉子', 'wide', '嘴巴扁扁的，打開一半'],
      ['ㄖ', '☀️', '日', 'curl', '舌頭往上翹，喉嚨出聲'], ['ㄦ', '👂', '耳朵', 'curl', '嘴巴打開，舌頭往上捲']
    ];
    // 嘴型圖：自己畫的簡單示意（a＝準備的樣子、b＝出聲的樣子），兩張輪流
    const LIP = '#e8697d', DARK = '#7a2333', TON = '#ff9aa8';
    const mouths = {
      shut: ['<path d="M30 60q30 -14 60 0q-30 16 -60 0z" fill="L"/><path d="M30 60h60" stroke="D" stroke-width="3"/>', '<ellipse cx="60" cy="62" rx="28" ry="17" fill="L"/><ellipse cx="60" cy="62" rx="19" ry="9" fill="D"/>'],
      puff: ['<path d="M30 60q30 -14 60 0q-30 16 -60 0z" fill="L"/><path d="M30 60h60" stroke="D" stroke-width="3"/>', '<ellipse cx="54" cy="62" rx="24" ry="16" fill="L"/><ellipse cx="54" cy="62" rx="14" ry="8" fill="D"/><path d="M84 48q12 -4 24 0M86 62h26M84 76q12 4 24 0" stroke="#4aa8ff" stroke-width="5" fill="none" stroke-linecap="round"/>'],
      open: ['<ellipse cx="60" cy="60" rx="28" ry="18" fill="L"/><ellipse cx="60" cy="60" rx="19" ry="10" fill="D"/>', '<ellipse cx="60" cy="62" rx="32" ry="36" fill="L"/><ellipse cx="60" cy="62" rx="23" ry="27" fill="D"/><ellipse cx="60" cy="80" rx="15" ry="8" fill="T"/>'],
      wide: ['<ellipse cx="60" cy="60" rx="26" ry="14" fill="L"/><ellipse cx="60" cy="60" rx="18" ry="6" fill="D"/>', '<path d="M18 54q42 -10 84 0q-14 30 -42 30t-42 -30z" fill="L"/><path d="M28 58q32 -6 64 0q-12 17 -32 17t-32 -17z" fill="#fff" stroke="D" stroke-width="2"/><path d="M30 65h60" stroke="D" stroke-width="2"/>'],
      round: ['<ellipse cx="60" cy="60" rx="24" ry="20" fill="L"/><ellipse cx="60" cy="60" rx="14" ry="11" fill="D"/>', '<circle cx="60" cy="60" r="18" fill="L"/><circle cx="60" cy="60" r="7" fill="D"/><path d="M84 52h16M86 62h18" stroke="#4aa8ff" stroke-width="4" stroke-linecap="round"/>'],
      oval: ['<ellipse cx="60" cy="60" rx="28" ry="18" fill="L"/><ellipse cx="60" cy="60" rx="18" ry="9" fill="D"/>', '<ellipse cx="60" cy="60" rx="24" ry="28" fill="L"/><ellipse cx="60" cy="60" rx="14" ry="18" fill="D"/>'],
      half: ['<ellipse cx="60" cy="60" rx="28" ry="14" fill="L"/><ellipse cx="60" cy="60" rx="19" ry="6" fill="D"/>', '<ellipse cx="60" cy="60" rx="32" ry="22" fill="L"/><ellipse cx="60" cy="60" rx="23" ry="13" fill="D"/><ellipse cx="60" cy="68" rx="14" ry="5" fill="T"/>'],
      lip: ['<ellipse cx="60" cy="60" rx="28" ry="16" fill="L"/><ellipse cx="60" cy="60" rx="19" ry="8" fill="D"/>', '<path d="M30 54q30 -18 60 0v4h-60z" fill="L"/><path d="M40 56h40v12h-40z" fill="#fff" stroke="D" stroke-width="2"/><path d="M50 56v12M60 56v12M70 56v12" stroke="D" stroke-width="1.5"/><path d="M32 68h56q-28 22 -56 0z" fill="L"/>'],
      tip: ['<ellipse cx="60" cy="62" rx="32" ry="26" fill="L"/><ellipse cx="60" cy="62" rx="23" ry="18" fill="D"/><path d="M42 48h36v8h-36z" fill="#fff"/><path d="M48 80q2 -26 12 -26t12 26z" fill="T"/>', '<ellipse cx="60" cy="62" rx="32" ry="26" fill="L"/><ellipse cx="60" cy="62" rx="23" ry="18" fill="D"/><path d="M42 48h36v7h-36z" fill="#fff"/><ellipse cx="60" cy="76" rx="16" ry="6" fill="T"/>'],
      teeth: ['<ellipse cx="60" cy="60" rx="34" ry="18" fill="L"/><rect x="36" y="50" width="48" height="20" rx="8" fill="#fff" stroke="D" stroke-width="2"/><path d="M36 60h48M48 50v20M60 50v20M72 50v20" stroke="D" stroke-width="1.5"/>', '<ellipse cx="54" cy="60" rx="34" ry="20" fill="L"/><rect x="30" y="49" width="48" height="22" rx="8" fill="#fff" stroke="D" stroke-width="2"/><path d="M30 60h48M42 49v22M54 49v22M66 49v22" stroke="D" stroke-width="1.5"/><path d="M94 54h16M94 66h16" stroke="#4aa8ff" stroke-width="4" stroke-linecap="round"/>'],
      curl: ['<ellipse cx="60" cy="62" rx="32" ry="26" fill="L"/><ellipse cx="60" cy="62" rx="23" ry="18" fill="D"/><path d="M42 48h36v6h-36z" fill="#fff"/><ellipse cx="60" cy="76" rx="16" ry="6" fill="T"/>', '<ellipse cx="60" cy="62" rx="32" ry="26" fill="L"/><ellipse cx="60" cy="62" rx="23" ry="18" fill="D"/><path d="M42 48h36v6h-36z" fill="#fff"/><path d="M44 78q4 -10 8 -18q8 -8 14 2q-4 2 -6 6q6 4 14 10z" fill="T"/>']
    };
    const face = m => `<svg class="mth" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="57" fill="#ffe0c2" stroke="#d9a877" stroke-width="3"/>${mouths[m].map((g, i) => `<g class="m${i}">${g.replace(/"L"/g, `"${LIP}"`).replace(/"D"/g, `"${DARK}"`).replace(/"T"/g, `"${TON}"`)}</g>`).join('')}</svg>`;
    // 唸注音要用真人的聲音（zh_sound.js：教育部的發音），電腦語音唸不準
    function spk(list) { A.replay(() => spk(list)); list.forEach(x => A.said.push(x)); if (!S().set.voice) return; try { window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } if (window.PuppyZySound) window.PuppyZySound.speak(list); else say(list.join('').replace(/#./g, m => (Z.find(z => z[0] === m[1]) || [0, 0, ''])[2]), true); }
    const BL = [null, { n: 2, ms: 0, t: '兩個選，馬上提示' }, { n: 2, ms: 4000, t: '兩個選，4 秒後才提示' }, { n: 3, ms: 5000, t: '三個選，5 秒後才提示' }, { n: 4, ms: 7000, t: '四個選，7 秒後才提示' }];
    let bNow = 0, bLast = -1;
    function bpm(n0) {
      const n = n0 || 0, B = S().bpm; if (!n) { const p = B.act.filter(i => i !== bLast); bNow = pick(p.length ? p : B.act); bLast = bNow; }
      n === 0 ? meet() : n === 1 ? mouth() : hunt(n);
    }
    // 第 1 步：認識（點三下，每一下都唸給他聽）
    function meet() {
      begin('bpm', 5, 0); const z = Z[bNow], d = el(`<div class="ask">${dog('')}<span>聽一聽，點一點</span></div><div class="bpm"><button class="opt bz" id="bz">${z[0]}</button><button class="opt bp" id="bp"><i>${z[1]}</i>${z[2]}</button></div>`);
      let k = 0; const b = d.querySelector('#bz'); b.classList.add('hint'); spk(['#' + z[0], z[2]]);
      const hit = () => { if (k >= 3) return; k++; b.classList.remove('hop2'); void b.offsetWidth; b.classList.add('hop2'); snd.pop(); bits(...mid(b), 6); spk(['#' + z[0]]); if (k >= 3) { b.classList.remove('hint'); b.classList.add('yes'); A.log('bpm', true); later(() => bpm(1), 1900); } };
      tap(b, hit); tap(d.querySelector('#bp'), () => { snd.tap(); spk([z[2]]); }); A.onKey(hit); idle(() => spk(['點一點', '#' + z[0]]), 8000);
      bpm.t = { step: 0, z, hit };
    }
    // 第 2 步：看嘴巴，跟著唸兩次
    function mouth() {
      begin('bpm', 5, 1); const z = Z[bNow], mic = S().set.mic && !noMic && navigator.mediaDevices && window.MediaRecorder;
      const d = el(`<div class="bpm"><div class="opt bz" id="bz">${z[0]}</div><div class="opt mo" id="mo">${face(z[3])}</div></div><div class="tip2">${z[4]}</div><button class="big go2" id="go">${mic ? '🎤 換我唸' : '👍 我唸了'}</button>`), go = d.querySelector('#go'); let k = 0, busy = true;
      const model = () => { busy = true; go.classList.remove('hint2'); d.querySelector('#mo').classList.add('talk'); spk(k ? ['#' + z[0]] : [z[4], '#' + z[0]]); later(() => { d.querySelector('#mo').classList.remove('talk'); busy = false; go.classList.add('hint2'); say('換你唸唸看！', true); }, k ? 2200 : 5200); };
      const did = heard => { k++; snd.yes(); bits(...mid(d.querySelector('#bz')), 12); A.log('bpm', true); if (k >= 2) { spk([pick(['好棒！', '唸得很好！', '真厲害！']), '#' + z[0]]); later(() => bpm(2), 2600); } else { say(heard === false ? '再大聲一點，再唸一次！' : '好棒！再唸一次！', true); later(model, 2200); } };
      const press = () => { if (busy || k >= 2) return; busy = true; go.classList.remove('hint2'); if (!mic || noMic) { did(); return; } record(d, z).then(h => { if (h == null) { go.textContent = '👍 我唸了'; busy = false; go.classList.add('hint2'); return; } did(h); }); };
      tap(go, press); tap(d.querySelector('#bz'), () => { if (!busy) model(); }); tap(d.querySelector('#mo'), () => { if (!busy) model(); }); A.onKey(press); model(); idle(() => { if (!busy) { say('跟著唸，再點一下大按鈕！', true); go.classList.add('hint2'); } }, 14000);
      bpm.t = { step: 1, z, press, get busy() { return busy; } };
    }
    // 錄 2.5 秒，放給自己聽；聲音大小讓小狗跳。不存檔、不上傳
    let noMic = false;
    async function record(d, z) {
      let st; const g = A.gen(); try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { noMic = true; return null; }
      const end = () => st.getTracks().forEach(t => t.stop()); if (g !== A.gen()) { end(); return new Promise(() => {}); } A.onLeave(end);
      const box = document.createElement('div'); box.className = 'recd'; box.innerHTML = dog('', 'happy') + '<b><u></u></b>'; d.appendChild(box); let peak = 0;
      try {
        const C = new (window.AudioContext || window.webkitAudioContext)(), an = C.createAnalyser(), a = new Uint8Array(512), R = new window.MediaRecorder(st), ch = []; an.fftSize = 512; C.createMediaStreamSource(st).connect(an); R.ondataavailable = e => { if (e.data.size) ch.push(e.data); }; R.start();
        const t0 = performance.now(); await new Promise(ok => { const f = () => { if (g !== A.gen()) return ok(); an.getByteTimeDomainData(a); let m = 0; a.forEach(v => { m = Math.max(m, Math.abs(v - 128)); }); const v = Math.min(1, m / 60); peak = Math.max(peak, v); box.firstChild.style.transform = `translateY(${-v * 7}vmin)`; box.querySelector('u').style.width = v * 100 + '%'; performance.now() - t0 > 2500 ? ok() : requestAnimationFrame(f); }; f(); });
        await new Promise(ok => { R.onstop = ok; R.stop(); }); end(); C.close(); if (g !== A.gen()) return new Promise(() => {});
        if (peak > 0.12) { say('你聽，這是你的聲音！', true); await new Promise(r => setTimeout(r, 1900)); if (g === A.gen()) { const u = URL.createObjectURL(new Blob(ch, { type: R.mimeType })), au = new Audio(u); await au.play().catch(() => {}); await new Promise(r => setTimeout(r, 2700)); URL.revokeObjectURL(u); } }
      } catch (e) { end(); }
      box.remove(); return g === A.gen() ? peak > 0.12 : new Promise(() => {});
    }
    // 第 3～5 步：聽聲音，找注音
    function hunt(n) {
      begin('bpm', 5, n); const B = S().bpm, L = BL[B.lv], known = Object.keys(B.ok).map(Number).filter(i => B.ok[i] >= 3), a = n === 3 && known.length ? pick(known) : bNow, ops = shuf([a].concat(shuf([...new Set(B.act.concat(known))].filter(i => i !== a)).slice(0, L.n - 1))), q = ['#' + Z[a][0], '在哪裡？'];
      const d = el(`<div class="ask">${dog('')}<span>聽一聽，點哪一個？</span><button class="big sm" id="ag">🔊</button></div><div class="opts">${ops.map(i => `<button class="opt t bz2" data-i="${i}">${Z[i][0]}</button>`).join('')}</div>`), bs = [...d.querySelectorAll('.bz2')], good = bs.find(b => +b.dataset.i === a); let helped = false, over = false, busy = false;
      const hint = () => { if (!over) { helped = true; good.classList.add('hint'); } }; spk(q); later(hint, L.ms || 600); tap(d.querySelector('#ag'), () => spk(q));
      bs.forEach(b => tap(b, () => {
        if (busy || over) return; if (b !== good) { busy = true; snd.tap(); b.classList.add('dim'); spk(['這是', '#' + Z[+b.dataset.i][0], '，', '#' + Z[a][0], '在這裡']); hint(); later(() => { busy = false; }, 1500); return; }
        over = true; bs.forEach(o => { o.classList.remove('hint'); o.classList.add(o === good ? 'yes' : 'dim'); }); snd.yes(); bits(...mid(good), 14); flash(mid(good)[0], mid(good)[1] - 60, Z[a][1]); spk(['對了！', '#' + Z[a][0], '，' + Z[a][2]]);
        const self = !helped; A.log('bpm', self); if (B.lv === 1) { if (++B.up >= 6) { B.up = B.down = 0; B.lv = 2; } } else step(B, self, 5, 3, BL.length - 1);
        if (self) B.ok[a] = (B.ok[a] || 0) + 1; else if (B.lv === 1) B.ok[a] = Math.min(2, (B.ok[a] || 0) + 0.5); else if (B.ok[a]) B.ok[a] = Math.max(0, B.ok[a] - 1);
        const at = B.act.indexOf(a); if (at >= 0 && B.ok[a] >= 3 && B.next < Z.length) B.act[at] = B.next++; A.save(); later(() => (n >= 4 ? A.reward() : bpm(n + 1)), 2600);
      })); idle(() => { if (!over) { hint(); spk(q); } }, 9000); bpm.t = { step: n, good, bs };
    }

    // ════ 8. 小狗商店：把剛好的錢放到盤子裡 ════
    const GD = [['🍎', '蘋果'], ['🍌', '香蕉'], ['🍞', '麵包'], ['🥛', '牛奶'], ['🍪', '餅乾'], ['⚽', '球'], ['✏️', '鉛筆'], ['🧦', '襪子'], ['🥚', '蛋'], ['🍦', '冰淇淋'], ['📖', '書'], ['🧸', '小熊']];
    const SL = [null, { c: [1], p: () => pick([1, 2, 3]), ms: 0, t: '1 元，1～3 元，馬上提示' }, { c: [1], p: () => pick([2, 3, 4, 5]), ms: 4000, t: '1 元，2～5 元，4 秒後提示' }, { c: [10], p: () => pick([10, 20, 30]), ms: 4000, t: '10 元，10～30 元' }, { c: [5, 1], p: () => pick([5, 6, 7, 8]), ms: 5000, t: '5 元和 1 元，5～8 元' }, { c: [10, 5, 1], p: () => pick([11, 12, 15, 16, 21, 25]), ms: 7000, t: '三種錢，11～25 元' }, { c: [50, 10, 5], p: () => pick([55, 60, 65, 70, 80]), ms: 8000, t: '50、10、5 元，55～80 元' }];
    const coin = v => { const c = { 1: ['#d99a5b', '#b87333', 62], 5: ['#dfe4e8', '#9aa5ad', 70], 10: ['#e8ecef', '#8f9aa3', 80], 50: ['#f2cf63', '#c79a22', 86] }[v]; return `<svg class="coin" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${c[2] / 2 + 5}" fill="${c[1]}"/><circle cx="50" cy="50" r="${c[2] / 2}" fill="${c[0]}"/><text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="${v > 9 ? 34 : 38}" font-weight="900" fill="#4a3826">${v}</text></svg>`; };
    let gLast = -1;
    function shop(n0) {
      const n = n0 || 0, H = S().shop, L = SL[H.lv]; begin('shop', 5, n); let gi; do { gi = Math.floor(Math.random() * GD.length); } while (gi === gLast); gLast = gi; const g = GD[gi], price = L.p(); let sum = 0, helped = false, over = false;
      const d = el(`<div class="shop"><div class="opt good"><i>${g[0]}</i><b>${price} 元</b></div><div class="dish" id="dish"><span id="sum">放錢的盤子</span><div></div></div></div><div class="opts coins">${L.c.map(v => `<button class="cb" data-v="${v}" aria-label="${v} 元">${coin(v)}</button>`).join('')}</div>`), bs = [...d.querySelectorAll('.cb')], q = `${g[1]}，${price} 元。`;
      const best = () => bs.find(b => +b.dataset.v <= price - sum), hint = () => { if (over) return; helped = true; bs.forEach(b => b.classList.toggle('hint2', b === best())); };
      let hm = 0; const arm = () => { hm++; const my = hm; bs.forEach(b => b.classList.remove('hint2')); later(() => { if (my === hm) hint(); }, L.ms || 500); };
      say(`你要買${q}把錢放到盤子裡！`); arm(); const dish = d.querySelector('#dish div');
      bs.forEach(b => tap(b, () => {
        if (over) return; const v = +b.dataset.v; if (sum + v > price) { snd.tap(); say(sum ? `太多了，再放 ${price - sum} 元就好！` : `${v} 元太多了，換小一點的！`, true); hint(); return; }
        sum += v; const c = document.createElement('button'); c.className = 'cb in'; c.innerHTML = coin(v); dish.appendChild(c); note(700 + v * 6, 0, 0.16, 'triangle', 0.14); d.querySelector('#sum').textContent = `${sum} 元`; say(`${sum} 元`, true);
        if (sum < price) { arm(); return; } over = true; hm++; bs.forEach(x => x.classList.remove('hint2')); later(() => { snd.yes(); bits(innerWidth / 2, innerHeight / 2, 16); d.querySelector('.good').classList.add('yes', 'hop2'); say(`剛剛好！${g[1]}給你！`, true); }, 900);
        const self = !helped; A.log('shop', self); if (H.lv === 1) { if (++H.up >= 4) { H.up = H.down = 0; H.lv = 2; } } else step(H, self, 4, 3, SL.length - 1); A.save(); later(() => (n + 1 >= 5 ? A.reward() : shop(n + 1)), 3300);
      })); idle(() => { if (!over) { hint(); say(`${q}還要放 ${price - sum} 元！`, true); } }, 9000);
      shop.t = { price, bs, L, get sum() { return sum; }, best };
    }

    // ════ 9. 一步一步做：生活裡的事，照順序排 ════
    const SQ = [['洗手', ['🚰', '打開水'], ['🧼', '抹肥皂'], ['💦', '沖乾淨'], ['🧻', '擦乾手']], ['刷牙', ['🪥', '拿牙刷'], ['🦷', '刷牙齒'], ['🥛', '漱漱口'], ['😁', '牙齒乾淨了']], ['吃飯', ['🧼', '先洗手'], ['🍚', '吃飯'], ['🍽️', '收碗盤'], ['🧽', '擦桌子']], ['去上學', ['👕', '穿衣服'], ['👟', '穿鞋子'], ['🎒', '背書包'], ['🏫', '到學校']], ['過馬路', ['🛑', '停下來'], ['👀', '看左邊、看右邊'], ['🚶', '走過去'], ['👍', '安全了']], ['去睡覺', ['🛁', '洗澡'], ['🪥', '刷牙'], ['🛏️', '躺在床上'], ['😴', '睡著了']], ['種花', ['🌱', '種下去'], ['💧', '澆水'], ['☀️', '曬太陽'], ['🌷', '開花了']], ['下雨天', ['🌧️', '下雨了'], ['☂️', '打開雨傘'], ['🚶', '走路'], ['🏠', '回到家']], ['煎蛋', ['🥚', '拿一顆蛋'], ['🍳', '煎一煎'], ['🍽️', '放盤子上'], ['😋', '吃掉它']], ['上廁所', ['🚽', '上廁所'], ['🧻', '用衛生紙'], ['🌀', '沖水'], ['🧼', '洗手']]];
    const QL = [null, { n: 2, ms: 0, t: '兩個步驟，馬上提示' }, { n: 2, ms: 4000, t: '兩個步驟，4 秒後提示' }, { n: 3, ms: 5000, t: '三個步驟' }, { n: 4, ms: 7000, t: '四個步驟' }]; let qLast = -1;
    function seqs(n0) {
      const n = n0 || 0, Q = S().seq, L = QL[Q.lv]; begin('seq', 3, n); let qi; do { qi = Math.floor(Math.random() * SQ.length); } while (qi === qLast); qLast = qi; const s = SQ[qi], P = s.slice(1, 1 + L.n), OD = ['第一步', '第二步', '第三步', '第四步']; let at = 0, helped = false, busy = false, hm = 0;
      const d = el(`<div class="ask">${dog('')}<span>${s[0]}，先做什麼？</span></div><div class="slots">${P.map((_, i) => `<div class="slot"><small>${i + 1}</small></div>`).join('')}</div><div class="opts sq">${shuf(P.map((_, i) => i)).map(i => `<button class="opt w" data-i="${i}"><i>${P[i][0]}</i>${P[i][1]}</button>`).join('')}</div>`), bs = [...d.querySelectorAll('.opt')], sl = [...d.querySelectorAll('.slot')], good = () => bs.find(b => +b.dataset.i === at);
      const hint = () => { if (at < P.length) { helped = true; good().classList.add('hint'); } }, ask = () => { hm++; const my = hm; sl.forEach((x, i) => x.classList.toggle('on', i === at)); later(() => { if (my === hm) hint(); }, L.ms || 600); };
      say(`${s[0]}，第一步做什麼？`); ask();
      bs.forEach(b => tap(b, () => {
        const i = +b.dataset.i; if (busy || i < at) return; if (i !== at) { busy = true; snd.tap(); say(`${P[i][1]}，等一下再做。${OD[at]}是${P[at][1]}！`, true); hint(); later(() => { busy = false; }, 1600); return; }
        snd.yes(); b.classList.remove('hint'); b.classList.add('gone'); sl[at].innerHTML = `<small>${at + 1}</small><i>${P[i][0]}</i><span>${P[i][1]}</span>`; bits(...mid(sl[at]), 8); say(P[i][1] + '！', true); at++;
        if (at < P.length) { later(() => { say(`${OD[at]}呢？`, true); ask(); }, 1500); return; }
        hm++; sl.forEach(x => x.classList.remove('on')); const self = !helped; A.log('seq', self); if (Q.lv === 1) { if (++Q.up >= 3) { Q.up = Q.down = 0; Q.lv = 2; } } else step(Q, self, 3, 3, QL.length - 1); A.save();
        d.querySelector('.ask span').textContent = s[0] + '，做好了！'; P.forEach((p, j) => later(() => { sl.forEach((x, y) => x.classList.toggle('on', y === j)); say(p[1], true); note(523 + j * 110, 0, 0.25, 'triangle'); }, 1700 + j * 1700)); later(() => (n + 1 >= 3 ? A.reward() : seqs(n + 1)), 2600 + P.length * 1700);
      })); idle(() => { if (at < P.length) { hint(); say(`${OD[at]}是${P[at][1]}！`, true); } }, 10000);
      seqs.t = { good, bs, get at() { return at; }, P };
    }

    // ════ 10. 數一數放一放：放幾個給小狗 ════
    const FD = [['🦴', '根骨頭'], ['🍪', '塊餅乾'], ['⚽', '顆球'], ['🍎', '顆蘋果'], ['🐟', '條魚']];
    const CL = [null, { p: [1, 2, 3], dot: 1, ms: 0, t: '1～3，有虛線圈圈' }, { p: [2, 3, 4, 5], dot: 1, ms: 5000, t: '2～5，有虛線圈圈' }, { p: [1, 2, 3], ok: 1, ms: 6000, t: '1～3，自己按「好了」' }, { p: [3, 4, 5], ok: 1, ms: 6000, t: '3～5，自己按「好了」' }, { p: [5, 6, 7, 8, 9, 10], ok: 1, ms: 9000, t: '5～10，自己按「好了」' }]; let cLast = 0;
    function count(n0) {
      const n = n0 || 0, C = S().cnt, L = CL[C.lv]; begin('cnt', 5, n); let t; do { t = pick(L.p); } while (t === cLast && L.p.length > 1); cLast = t; const f = pick(FD), sp = L.ok ? Math.min(12, t + 3) : t; let k = 0, helped = false, over = false, hm = 0;
      const d = el(`<div class="ask">${dog('')}<span>放 <b class="nb">${t}</b> ${f[1]}</span></div><div class="cntw"><button class="bowl" id="bowl"><div>${L.dot ? '<u></u>'.repeat(t) : ''}</div></button>${L.ok ? '<button class="big okb" id="ok">✔ 好了</button>' : ''}</div><div class="pile${sp > 8 ? ' many' : ''}">${`<button class="it">${f[0]}</button>`.repeat(sp)}</div>`), pile = [...d.querySelectorAll('.it')], bowl = d.querySelector('#bowl div'), ok = d.querySelector('#ok');
      const hint = () => { if (over) return; helped = true; if (k < t) pile.find(x => !x.classList.contains('gone')).classList.add('hint2'); else if (ok) ok.classList.add('hint2'); }, arm = () => { hm++; const my = hm; d.querySelectorAll('.hint2').forEach(x => x.classList.remove('hint2')); if (L.ms || !k) later(() => { if (my === hm) hint(); }, L.ms || 600); else hint(); };
      const q = `放${t === 2 ? '兩' : NUM[t]}${f[1]}給小狗！`; say(q); arm();
      const draw = () => { bowl.innerHTML = L.dot ? Array.from({ length: t }, (_, i) => `<u class="${i < k ? 'f' : ''}">${i < k ? f[0] : ''}</u>`).join('') : `<s>${f[0]}</s>`.repeat(k); };
      const fin = () => { over = true; hm++; const self = !helped; A.log('cnt', self); if (C.lv === 1) { if (++C.up >= 5) { C.up = C.down = 0; C.lv = 2; } } else step(C, self, 4, 3, CL.length - 1); A.save(); later(() => { snd.yes(); bits(...mid(d.querySelector('#bowl')), 18); d.querySelector('.ask .dog').classList.add('hop'); say(`${NUM[t]}！剛剛好，謝謝你！`, true); }, 800); later(() => (n + 1 >= 5 ? A.reward() : count(n + 1)), 3300); };
      pile.forEach(b => tap(b, () => { if (over || b.classList.contains('gone')) return; b.classList.remove('hint2'); b.classList.add('gone'); k++; draw(); note(440 + k * 45, 0, 0.18, 'triangle', 0.13); say(NUM[k] || String(k), true); if (!ok && k >= t) fin(); else arm(); }));
      tap(d.querySelector('#bowl'), () => { if (over || !ok || !k) return; k--; pile.find(x => x.classList.contains('gone')).classList.remove('gone'); draw(); snd.tap(); say(k ? `剩下${NUM[k]}個` : '拿出來了', true); arm(); });
      if (ok) tap(ok, () => { if (over) return; ok.classList.remove('hint2'); if (k === t) { fin(); return; } helped = true; snd.tap(); say(k < t ? `現在有${NUM[k]}個，再放${NUM[t - k]}個就好了！` : `現在有${NUM[k]}個，太多了，點碗拿出來${NUM[k - t]}個！`, true); if (k > t) d.querySelector('#bowl').classList.add('hint2'); else hint(); });
      idle(() => { if (!over) { say(q, true); hint(); } }, 10000); count.t = { t, pile, ok, get k() { return k; }, L };
    }

    // ════ 11. 跟我打節奏：小狗打一次，換你打 ════
    const PD = [['🥁', '#ff8a5c', 150, 'square'], ['🔔', '#ffcf3f', 880, 'sine'], ['🎹', '#4aa8ff', 440, 'triangle'], ['👏', '#57c46a', 260, 'sawtooth']];
    const TL = [null, { p: 1, n: 2, t: '一種鼓，打 2 下' }, { p: 2, n: 1, t: '兩種，打 1 下' }, { p: 2, n: 2, t: '兩種，打 2 下' }, { p: 3, n: 2, t: '三種，打 2 下' }, { p: 3, n: 3, t: '三種，打 3 下' }, { p: 4, n: 4, t: '四種，打 4 下' }];
    function beat(n0) {
      const n = n0 || 0, T = S().beat, L = TL[T.lv]; begin('beat', 5, n); const R = Array.from({ length: L.n }, () => Math.floor(Math.random() * L.p)); let at = 0, turn = false, guide = T.lv <= 2, tries = 0, over = false;
      const d = el(`<div class="ask">${dog('')}<span id="bs">聽一聽</span><button class="big sm" id="ag">🔊</button></div><div class="seqd">${R.map(() => '<u></u>').join('')}</div><div class="opts pads">${PD.slice(0, L.p).map((p, i) => `<button class="pad" data-i="${i}" style="--c:${p[1]}">${p[0]}</button>`).join('')}</div>`), bs = [...d.querySelectorAll('.pad')], ds = [...d.querySelectorAll('.seqd u')], tx = d.querySelector('#bs');
      const hitS = i => { const p = PD[i], b = bs[i]; note(p[2], 0, 0.28, p[3], 0.16); if (p[3] === 'square') note(80, 0, 0.2, 'sine', 0.3); b.classList.remove('hop2'); void b.offsetWidth; b.classList.add('hop2'); };
      const glow = () => bs.forEach((b, i) => b.classList.toggle('hint2', turn && guide && i === R[at]));
      const show = () => { turn = false; at = 0; glow(); ds.forEach(u => { u.className = ''; }); tx.textContent = '聽一聽'; d.querySelector('.ask .dog').classList.remove('hop'); R.forEach((r, j) => later(() => { hitS(r); ds[j].className = 'on'; ds[j].style.background = PD[r][1]; }, 1300 + j * 850)); later(() => { ds.forEach(u => { u.className = ''; u.style.background = ''; }); turn = true; tx.textContent = '換你打！'; say('換你打！', true); glow(); }, 1700 + R.length * 850); };
      say('聽小狗打一次，再換你打！'); later(show, 1500); tap(d.querySelector('#ag'), () => { if (turn && !over) show(); });
      const press = i => {
        if (over || !turn || i >= L.p) { if (!over && i < L.p) snd.tap(); return; } hitS(i);
        if (i !== R[at]) { tries++; guide = true; turn = false; later(() => { say('再聽一次，跟著亮亮的打！', true); }, 350); later(show, 2200); return; }
        ds[at].className = 'on'; ds[at].style.background = PD[i][1]; at++; glow(); if (at < R.length) return;
        over = true; bs.forEach(b => b.classList.remove('hint2')); const self = !tries && T.lv > 2; A.log('beat', self); if (T.lv <= 2) { if (++T.up >= 4) { T.up = T.down = 0; T.lv++; } } else step(T, self, 4, 3, TL.length - 1); A.save();
        later(() => { snd.yes(); d.querySelector('.ask .dog').classList.add('hop'); bits(innerWidth / 2, innerHeight / 2, 18); say(pick(['一樣耶！好棒！', '打得好好聽！', '你好會打節奏！']), true); }, 600); later(() => (n + 1 >= 5 ? A.reward() : beat(n + 1)), 3000);
      };
      bs.forEach((b, i) => tap(b, () => press(i))); A.onKey(k => { const i = '1234'.indexOf(k); press(i >= 0 ? i : L.p === 1 ? 0 : 9); }); idle(() => { if (turn && !over) { guide = true; glow(); say('點亮亮的那一個！', true); } }, 10000);
      beat.t = { R, press, get turn() { return turn; }, get at() { return at; } };
    }

    const lvRow = (k, t, T) => [k, t, () => `第 ${S()[k].lv} 級／共 ${T.length - 1} 級（${T[S()[k].lv].t}）`, T.length - 1];
    return {
      games: [['bpm', 'ㄚ', '認識注音', '#e8697d'], ['shop', '🛒', '小狗商店', '#2fa37c'], ['seq', '👣', '一步一步', '#7a6ff0'], ['cnt', '🦴', '數一數', '#d98324'], ['beat', '🥁', '打節奏', '#e0559a']], run: { bpm, shop, seq: seqs, cnt: count, beat },
      levels: [lvRow('bpm', '認識注音', BL), lvRow('shop', '小狗商店', SL), lvRow('seq', '一步一步做', QL), lvRow('cnt', '數一數', CL), lvRow('beat', '打節奏', TL)],
      bpmInfo: () => [Object.keys(S().bpm.ok).filter(i => S().bpm.ok[i] >= 3).map(i => Z[i][0]).join(' ') || '還沒有', S().bpm.act.map(i => Z[i][0]).join(' ')],
      Z, SQ, SL, CL, TL, BL, QL, mouths, coin, GD
    };
  };
})();
