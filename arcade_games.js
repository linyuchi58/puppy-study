// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》挑戰遊樂場 —— 🧺 分類、🔢 排順序、🔍 找單字（v3.103.0）
// 選單、人數、號碼、倒數、名次、獎勵都在 arcade.js；這裡只有三款遊戲自己的題目和玩法。
// 題目資料（分類、事情順序）加新的要「往後加」，不可以刪掉或換位置：同一個號碼要出一樣的題目。
(function () {
  'use strict';
  const { A } = window.PuppyArcade, shuffle = A.shuffle, esc = A.esc;
  const w = s => s.split(' ');
  const R = (rnd, a, b) => Math.floor(rnd() * (b - a + 1)) + a;
  // 拿 n 個不重複的：f 每次做一個，key 一樣就重做
  function uniq(n, f, key) { const out = [], seen = new Set(); for (let i = 0; out.length < n && i < 4000; i++) { const x = f(), k = key ? key(x) : x; if (!seen.has(k)) { seen.add(k); out.push(x); } } return out.length === n ? out : null; }
  // 每一塊畫面大小不同，字和按鈕都用 --u 當單位（寬度的 1/100，太矮就縮小）
  const unit = (g, W, HH, k) => g.style.setProperty('--u', (Math.min(W, HH * k) / 100).toFixed(2) + 'px');

  // ════ 🧺 分類：一次出現一個，拖進籃子，或直接點籃子 ════
  const SORT = {
    animal: { ask: '牠是哪一類動物？', b: [['🐶', '哺乳類'], ['🐦', '鳥類'], ['🐝', '昆蟲']], d: [w('狗 貓 兔子 牛 馬 大象 獅子 老虎 猴子 鯨魚 海豚 蝙蝠'), w('雞 鴨子 麻雀 老鷹 企鵝 貓頭鷹 鴿子 燕子 鸚鵡 天鵝'), w('螞蟻 蜜蜂 蝴蝶 蚊子 蜻蜓 瓢蟲 獨角仙 蟋蟀 蟬 螢火蟲')] },
    trash: { ask: '要丟到哪裡？', b: [['🔁', '資源回收'], ['🍎', '廚餘'], ['🎒', '一般垃圾']], d: [w('寶特瓶 鐵罐 鋁罐 報紙 紙箱 玻璃瓶 牛奶盒 舊課本 廢電池 鋁箔包'), w('果皮 菜葉 剩飯 剩菜 茶葉渣 過期麵包 咖啡渣 吃剩的麵'), w('用過的衛生紙 用過的口罩 紙尿褲 舊牙刷 橡皮擦屑 棉花棒 斷掉的原子筆 用過的貼紙')] },
    radical: { ask: '這個字是什麼部首？', b: [['💧', '水部'], ['🌳', '木部'], ['✋', '手部']], d: [w('河 海 湖 江 洗 流 波 游 淚 汗'), w('樹 林 松 柏 桌 椅 校 橋 村 根'), w('打 拍 推 拉 抱 提 指 掃 投 接')] },
    eng: { ask: '這個英文是哪一類？', b: [['🐱', '動物'], ['🍞', '食物'], ['🌈', '顏色']], d: [w('cat dog bird lion tiger rabbit monkey horse pig bear'), w('apple bread rice egg cake milk banana noodles soup pizza'), w('red blue green yellow black white pink purple brown gray')] },
    odd: { ask: '是奇數還是偶數？', b: [['☝️', '奇數'], ['✌️', '偶數']], f: rnd => { const n = R(rnd, 1, 99); return [String(n), n % 2 ? 0 : 1]; } },
    frac: { ask: '跟 ½ 比，比較大還是小？', b: [['⬇️', '比 ½ 小'], ['🟰', '等於 ½'], ['⬆️', '比 ½ 大']], f: rnd => { const k = R(rnd, 0, 2); if (k === 1) { const a = R(rnd, 1, 12); return [`${a}/${a * 2}`, 1]; } const d = R(rnd, 3, 12), a = R(rnd, 1, d - 1); return [`${a}/${d}`, a * 2 === d ? 1 : a * 2 < d ? 0 : 2]; } }
  };
  function sortMake(deck, size, rnd) {
    const D = SORT[deck];
    if (D.f) return uniq(size, () => D.f(rnd), x => x[0]);
    const pool = D.d.map(a => shuffle(a, rnd));               // 每個籃子的數量盡量一樣多
    return Array.from({ length: size }, (_, i) => { const k = i % pool.length, a = pool[k].length ? k : pool.findIndex(x => x.length); return [pool[a].pop(), a]; });
  }
  const cur = B => B.q[B.at];
  function sortShow(p, B) {
    const e = A.el(p, '.so-it'), x = cur(B); if (!e) return;
    e.style.transform = ''; e.classList.remove('go', 'in'); void e.offsetWidth; e.classList.add('in');
    e.textContent = x ? x[0] : '';
    e.style.fontSize = x ? `calc(var(--u) * ${Math.min(13, 40 / [...x[0]].reduce((s, c) => s + (c.charCodeAt(0) < 0x2000 ? 0.6 : 1), 0)).toFixed(1)})` : '';
    e.setAttribute('aria-label', x ? `${x[0]}，請選下面的籃子` : '');
    A.el(p, '.so-n').textContent = x ? `還有 ${B.q.length - B.at} 個` : '';
  }
  function sortAns(p, k) {
    const B = A.P(p).B, x = cur(B); if (!x || !A.live(p)) return 'ignored';
    const ok = x[1] === k, b = A.el(p, `[data-a="b${k}"]`);
    if (b) { b.classList.remove('hit', 'no'); void b.offsetWidth; b.classList.add(ok ? 'hit' : 'no'); }
    if (!ok) { const e = A.el(p, '.so-it'); if (e) e.style.transform = ''; return A.miss(p); }
    B.at += 1;
    const r = A.score(p);
    if (r === 'yes') sortShow(p, B);
    return r;
  }
  window.PuppyArcade.add({
    id: 'sort', icon: '🧺', name: '分類', unit: '個', done: '放好', missText: '放錯',
    how: '把東西拖進對的籃子，或直接點籃子。放錯要停一下！',
    decks: [
      { id: 'animal', icon: '🐶', name: '動物', desc: '哺乳類、鳥類、昆蟲' },
      { id: 'trash', icon: '🔁', name: '垃圾分類', desc: '回收、廚餘、一般' },
      { id: 'radical', icon: '📚', name: '部首', desc: '水、木、手' },
      { id: 'eng', icon: '🦉', name: '英語', desc: '動物、食物、顏色' },
      { id: 'odd', icon: '🧮', name: '奇數偶數', desc: '1～99' },
      { id: 'frac', icon: '🧮', name: '分數', desc: '跟 ½ 比大小' }
    ],
    sizes: [10, 15, 20],
    make: (deck, size, rnd) => { const q = sortMake(deck, size, rnd); return q && { deck, q }; },
    deal: (c, rnd) => ({ q: shuffle(c.q, rnd), at: 0 }),
    total: c => c.q.length,
    html: (p, B) => { const D = SORT[A.G() ? A.G().c.deck : 'animal']; return `<p class="so-ask">${D.ask}</p><div class="so-mid"><button type="button" class="so-it" data-a="it"></button><span class="so-n"></span></div>
      <div class="so-bs">${D.b.map((b, i) => `<button type="button" class="so-b b${i}" data-a="b${i}"><i aria-hidden="true">${b[0]}</i>${b[1]}</button>`).join('')}</div>`; },
    start: sortShow,
    down: (p, key, d) => (key[0] === 'b' ? sortAns(p, +key[1]) : d ? 'drag' : 'ignored'),
    move(p, d) { const e = A.el(p, '.so-it'), s = A.flipped(p) ? -1 : 1; if (!e) return; e.classList.add('go'); e.style.transform = `translate(${d.dx * s}px,${d.dy * s}px) scale(1.08)`; },
    up(p, d, cancel) {
      const e = A.el(p, '.so-it'); if (!e) return;
      const k = cancel ? '' : A.under(p, d.cx, d.cy);
      e.classList.remove('go');
      if (k[0] === 'b') sortAns(p, +k[1]); else e.style.transform = '';
    },
    fit(p, B, g, W, HH) { unit(g, W, HH, 1.45); },
    check(c, B, deck, size) {
      const D = SORT[deck];
      if (c.q.length !== size || B.q.length !== size || new Set(c.q.map(x => x[0])).size !== size) return '數量不對或重複';
      if (c.q.some(x => !D.b[x[1]])) return '沒有這個籃子';
      if (deck === 'odd' && c.q.some(x => (+x[0] % 2 ? 0 : 1) !== x[1])) return '奇偶錯';
      if (deck === 'frac' && c.q.some(x => { const [a, b] = x[0].split('/').map(Number); return (a / b < 0.5 ? 0 : a / b === 0.5 ? 1 : 2) !== x[1]; })) return '分數錯';
      if (D.d && new Set(D.d.flat()).size !== D.d.flat().length) return '同一個東西在兩個籃子';
      return '';
    },
    css: `
.g-sort .ar-g{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*2)}
.so-ask{margin:0;font-weight:900;font-size:max(15px,calc(var(--u)*5))}
.so-mid{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*1.5);width:100%}
.so-it{position:relative;z-index:2;min-width:calc(var(--u)*46);height:calc(var(--u)*24);padding:0 calc(var(--u)*3);border:calc(var(--u)*1) solid var(--k);border-radius:calc(var(--u)*5);background:#fff;color:#3b3229;font-weight:900;white-space:nowrap;box-shadow:0 5px 0 #0002;transition:transform .18s}
.so-it.go{transition:none;pointer-events:none}.so-it.in{animation:soIn .25s ease-out}@keyframes soIn{from{opacity:0;scale:.6}}
.so-n{font-weight:800;color:var(--k)}
.so-bs{flex:none;display:flex;gap:calc(var(--u)*2.5);width:100%;max-width:calc(var(--u)*150);justify-content:center}
.so-b{flex:1;min-width:0;min-height:calc(var(--u)*23);border:calc(var(--u)*1) solid #0002;border-top:calc(var(--u)*2.4) dashed #0003;border-radius:calc(var(--u)*2) calc(var(--u)*2) calc(var(--u)*8) calc(var(--u)*8);font-weight:900;font-size:max(14px,calc(var(--u)*5.4));color:#3b3229;padding:2px}
.so-b i{display:block;font-style:normal;font-size:1.7em;line-height:1.15}.so-b.b0{background:#a5d8ff}.so-b.b1{background:#ffd8a8}.so-b.b2{background:#b2f2bb}
.so-b.hit{animation:soHit .35s}.so-b.no{animation:soNo .4s}@keyframes soHit{40%{transform:scale(1.12) translateY(-6px)}}@keyframes soNo{0%,60%{background:#ff8787}}
@media (prefers-reduced-motion:reduce){.so-it{transition:none}.so-it.in,.so-b.hit{animation:none}}`,
    _t: { sortAns, SORT }
  });

  // ════ 🔢 排順序：照順序點卡片，一張一張排上去 ════
  const STORY = [
    ['蝴蝶的一生，從小到大', '卵 幼蟲 蛹 成蟲'], ['青蛙的一生，從小到大', '卵 蝌蚪 長後腳 長前腳 青蛙'], ['種子長大的順序', '種子 發芽 長葉 開花 結果'], ['人的一生，從小到大', '嬰兒 兒童 少年 成人 老人'],
    ['時間從短到長', '1秒 1分鐘 1小時 1天 1年'], ['長度從短到長', '1公釐 1公分 1公尺 1公里'], ['重量從輕到重', '1公克 1公斤 1公噸'], ['離太陽從近到遠', '水星 金星 地球 火星 木星'],
    ['洗手的步驟', '濕 搓 沖 捧 擦'], ['從 1 月到 12 月的節日', '元旦 兒童節 母親節 教師節 聖誕節'], ['臺灣的城市，從北到南', '臺北 臺中 臺南 高雄 屏東'], ['一天的順序', '清晨 中午 傍晚 深夜'],
    ['一年四季，從春天開始', '春 夏 秋 冬'], ['速度從慢到快', '蝸牛 走路 腳踏車 高鐵 飛機']
  ].map(([t, s]) => [t, s.split(' ')]);
  const asc = (a, b) => a - b;
  const NUM = {
    s: rnd => ['從小排到大', uniq(5, () => R(rnd, 1, 99)).sort(asc).map(String)],
    b: rnd => { const base = R(rnd, 1, 9) * 1000; return ['從小排到大', uniq(5, () => base + R(rnd, 0, 1) * 100 * R(rnd, 1, 9) + R(rnd, 1, 99)).sort(asc).map(String)]; },
    d: rnd => { const b = R(rnd, 0, 3); return ['從小排到大', uniq(5, () => (R(rnd, 0, 1) ? (b * 10 + R(rnd, 1, 14)) / 10 : (b * 100 + R(rnd, 1, 149)) / 100)).sort(asc).map(String)]; },
    r: rnd => ['從大排到小', uniq(5, () => R(rnd, 1, 999)).sort((a, b) => b - a).map(String)],
    abc: rnd => ['照英文字母的順序', uniq(5, () => R(rnd, 0, 25)).sort(asc).map(i => String.fromCharCode(65 + i))]
  };
  const step = B => B.r[B.at];
  function ordShow(p, B) {
    const r = step(B), g = A.el(p, '.or-w'); if (!g || !r) return;
    const cn = A.G().c[r.i], n = cn[1].length;
    const len = Math.max(...cn[1].map(t => [...t].reduce((s, c) => s + (c.charCodeAt(0) < 0x2000 ? 0.62 : 1), 0)));
    g.style.setProperty('--n', n); g.style.setProperty('--f', Math.min(9, 15.5 / Math.max(1, len > 3 && /[^\x00-\xff]/.test(cn[1].join('')) ? 2.6 : len)).toFixed(1));
    g.innerHTML = `<p class="or-t">第 ${B.at + 1} 題：${esc(cn[0])}</p><div class="or-s">${cn[1].map((_, i) => `<span data-s="${i}">${i + 1}</span>`).join('')}</div>
      <div class="or-c">${r.o.map(k => `<button type="button" data-a="c${k}">${esc(cn[1][k])}</button>`).join('')}</div>`;
    g.classList.remove('in'); void g.offsetWidth; g.classList.add('in');
  }
  function ordTap(p, k) {
    const B = A.P(p).B, r = step(B); if (!r || !A.live(p) || k < B.next) return 'ignored';
    const b = A.el(p, `[data-a="c${k}"]`);
    if (k !== B.next) { if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } return A.miss(p); }
    if (b) { b.classList.add('used'); b.disabled = true; }
    const s = A.el(p, `[data-s="${k}"]`); if (s) { s.textContent = A.G().c[r.i][1][k]; s.classList.add('on'); }
    B.next += 1;
    if (B.next < r.o.length) { A.tone('tap'); return 'one'; }
    const res = A.score(p);
    B.at += 1; B.next = 0;
    if (res === 'yes') B.timer = setTimeout(() => ordShow(p, B), 650);       // 讓學生看一眼排好的樣子
    return res;
  }
  window.PuppyArcade.add({
    id: 'order', icon: '🔢', name: '排順序', unit: '題', done: '完成', missText: '排錯',
    how: '看清楚題目，照順序一張一張點。點錯要停一下！',
    decks: [
      { id: 's', icon: '🧮', name: '數字', desc: '1～99，小到大' },
      { id: 'b', icon: '🧮', name: '大數字', desc: '四位數，小到大' },
      { id: 'd', icon: '🧮', name: '小數', desc: '一位和兩位小數' },
      { id: 'r', icon: '🧮', name: '倒著排', desc: '1～999，大到小' },
      { id: 'abc', icon: '🦉', name: '英文字母', desc: 'A 到 Z' },
      { id: 'story', icon: '📚', name: '事情順序', desc: '自然、生活、社會' }
    ],
    sizes: [3, 5, 8],
    make: (deck, size, rnd) => (deck === 'story' ? shuffle(STORY, rnd).slice(0, size) : uniq(size, () => NUM[deck](rnd), x => x[1].join())),
    deal: (c, rnd) => ({ at: 0, next: 0, timer: 0, r: c.map((x, i) => { const a = x[1].map((_, k) => k); let o = shuffle(a, rnd); if (o.join() === a.join()) o = o.reverse(); return { i, o }; }) }),
    total: c => c.length,
    html: () => '<div class="or-w"></div>',
    start: ordShow,
    down: (p, key) => ordTap(p, +key.slice(1)),
    stop: (p, B) => clearTimeout(B.timer),
    fit(p, B, g, W, HH) { unit(g, W, HH, 1.7); },
    check(c, B, deck, size) {
      if (c.length !== size) return '題數不對';
      const bad = c.find(x => new Set(x[1]).size !== x[1].length || x[1].length < 3 || x[1].length > 5 || (/^[sbd]$/.test(deck) && x[1].some((v, i) => i && +v <= +x[1][i - 1])) || (deck === 'r' && x[1].some((v, i) => i && +v >= +x[1][i - 1])) || (deck === 'abc' && x[1].some((v, i) => i && v <= x[1][i - 1])));
      if (bad) return '順序不對 ' + bad[1].join();
      return B.r.every(r => r.o.some((k, i) => k !== i)) ? '' : '一開始就排好了';
    },
    css: `
.g-order .ar-g{display:flex;align-items:center;justify-content:center}
.or-w{width:100%;display:grid;gap:calc(var(--u)*4);justify-items:center}.or-w.in{animation:soIn .25s ease-out}
.or-t{margin:0;font-weight:900;text-align:center;font-size:max(15px,calc(var(--u)*5.2))}
.or-s,.or-c{display:grid;grid-template-columns:repeat(var(--n),calc(var(--u)*17.6));gap:calc(var(--u)*2)}
.or-s span,.or-c button{height:calc(var(--u)*19);display:grid;place-items:center;border-radius:calc(var(--u)*3);font-weight:900;font-size:calc(var(--u)*var(--f));line-height:1.12;text-align:center;box-sizing:border-box;padding:0 calc(var(--u)*.6);overflow-wrap:anywhere}
.or-s span{border:calc(var(--u)*.8) dashed var(--k);color:#8a7a6a;background:#ffffffb0}.or-s .on{border-style:solid;background:#d9f5e1;border-color:#2fa86b;color:#1c5a38;animation:flPop .3s}
.or-c button{border:0;color:#3b3229;box-shadow:0 calc(var(--u)*1.2) 0 #0002}.or-c button:nth-child(5n+1){background:#ffd43b}.or-c button:nth-child(5n+2){background:#a5d8ff}.or-c button:nth-child(5n+3){background:#ffc9c9}.or-c button:nth-child(5n+4){background:#b2f2bb}.or-c button:nth-child(5n){background:#e5dbff}
.or-c button.used{opacity:.18;box-shadow:none}.or-c button.no{animation:soNo .4s}`,
    _t: { ordTap, STORY }
  });

  // ════ 🔍 找單字：從第一個字拖到最後一個字，或點頭、點尾 ════
  const DIR = { e: [[0, 1], [1, 0]], h: [[0, 1], [1, 0], [1, 1], [-1, 1]], i: [[0, 1], [1, 0]] };
  function findMake(deck, size, rnd) {
    const N = { 4: 7, 6: 8, 8: 9 }[size];
    let pool;
    if (deck === 'i') pool = (window.PuppyZhIdiom ? window.PuppyZhIdiom._t.D : []).map(x => [x.t, '']);
    else pool = A.words(false).filter(x => /^[a-z]{3,6}$/.test(x.w)).map(x => [x.w, x.z]);
    const seen = new Set(); pool = pool.filter(x => !seen.has(x[0]) && seen.add(x[0]));
    if (pool.length < size) return null;
    const ws = [];
    for (const x of shuffle(pool, rnd)) { if (ws.length < size && !ws.some(y => y[0].includes(x[0]) || x[0].includes(y[0]))) ws.push(x); }
    // 空格：英文只補子音，不會湊出奇怪的字；成語補其他成語裡的字
    const fill = deck === 'i' ? [...new Set(pool.map(x => x[0]).join(''))].filter(x => !ws.some(y => y[0].includes(x))) : [...'bcdfghjklmnpqrstvwxyz'];
    return ws.length < size ? null : { deck, N, ws, fill: fill.join('') };
  }
  // 每個人要找的字一樣、藏的位置不一樣，看對面的也沒有用
  function findDeal({ deck, N, ws, fill }, rnd) {
    const F = [...fill], o = shuffle(ws.map((_, i) => i), rnd);
    for (let t = 0; t < 500; t++) {
      const c = Array(N * N).fill('');
      const put = ([s]) => {
        for (let k = 0; k < 120; k++) {
          const [dr, dc] = DIR[deck][R(rnd, 0, DIR[deck].length - 1)], r = R(rnd, 0, N - 1), q = R(rnd, 0, N - 1), L = s.length - 1;
          if (r + dr * L < 0 || r + dr * L >= N || q + dc * L < 0 || q + dc * L >= N) continue;
          const at = [...s].map((_, i) => (r + dr * i) * N + q + dc * i);
          if (at.every((z, i) => !c[z] || c[z] === s[i])) { at.forEach((z, i) => { c[z] = s[i]; }); return true; }
        }
        return false;
      };
      if (ws.slice().sort((a, b) => b[0].length - a[0].length).every(put)) return { got: [], from: -1, sel: [], o, c: c.map(x => x || F[R(rnd, 0, F.length - 1)]) };
    }
    return { got: [], from: -1, sel: [], o, c: [] };        // 不會發生（自我測試會檢查）
  }
  // 兩格中間的一直線（橫、直、斜），不是直線就回傳 null
  function line(N, a, b) {
    const r = Math.floor(b / N) - Math.floor(a / N), c = b % N - a % N, L = Math.max(Math.abs(r), Math.abs(c));
    if (r && c && Math.abs(r) !== Math.abs(c)) return null;
    return Array.from({ length: L + 1 }, (_, i) => a + (Math.sign(r) * N + Math.sign(c)) * i);
  }
  const cell = (p, i) => A.el(p, `[data-a="${i}"]`);
  function mark(p, B, a) { (B.sel || []).forEach(i => cell(p, i).classList.remove('sel')); B.sel = a || []; B.sel.forEach(i => cell(p, i).classList.add('sel')); }
  function findTry(p, a, b) {
    const P = A.P(p), B = P.B, c = A.G().c, L = line(c.N, a, b);
    mark(p, B, null); B.from = -1;
    if (!L || L.length < 2 || !A.live(p)) return 'ignored';
    const s = L.map(i => B.c[i]).join(''), v = [...s].reverse().join('');
    const k = c.ws.findIndex((x, i) => !B.got.includes(i) && (x[0] === s || x[0] === v));
    if (k < 0) return A.miss(p, true);          // 拖歪了很平常，不用停
    B.got.push(k);
    L.forEach(i => cell(p, i).classList.add('ok', 'h' + (k % 4)));
    const li = A.el(p, `[data-w="${k}"]`); if (li) li.classList.add('ok');
    return A.score(p);
  }
  window.PuppyArcade.add({
    id: 'find', icon: '🔍', name: '找單字', unit: '個字', done: '找到', missText: '選錯',
    how: '從第一個字拖到最後一個字，把清單裡的字都找出來！',
    decks: [
      { id: 'e', icon: '🦉', name: '英語（簡單）', desc: '橫的、直的' },
      { id: 'h', icon: '🦉', name: '英語（挑戰）', desc: '加上斜的' },
      { id: 'i', icon: '📚', name: '成語', desc: '四字成語' }
    ],
    sizes: [4, 6, 8],
    // 格子不能小到按不準：手機 1 人、平板 2 人、大螢幕 4 人
    maxN: () => { const m = Math.min(window.innerWidth, window.innerHeight); return m >= 900 ? 4 : m >= 560 ? 2 : 1; },
    make: findMake,
    deal: findDeal,
    total: c => c.ws.length,
    html: (p, B) => { const c = A.G().c; return `<div class="fi-w">${B.o.map(k => `<span data-w="${k}">${esc(c.ws[k][0])}${c.ws[k][1] ? `<small>${esc(c.ws[k][1])}</small>` : ''}</span>`).join('')}</div>
      <div class="fi-b" style="--n:${c.N}">${B.c.map((x, i) => `<button type="button" data-a="${i}">${esc(x)}</button>`).join('')}</div>`; },
    down(p, key, d) {
      const B = A.P(p).B, i = +key;
      if (B.from >= 0 && B.from !== i) { const f = B.from; if (line(A.G().c.N, f, i)) return findTry(p, f, i); }
      const again = B.from === i;
      B.from = i; mark(p, B, [i]); A.tone('tap');
      if (again && !d) { B.from = -1; mark(p, B, null); }
      return 'drag';
    },
    move(p, d) {
      const B = A.P(p).B, k = A.under(p, d.cx, d.cy); if (k === '' || B.from < 0) return;
      const L = line(A.G().c.N, B.from, +k); if (L && L.join() !== B.sel.join()) { d.to = +k; mark(p, B, L); }
    },
    // 沒有拖動就放開＝先點了頭，等他再點尾巴
    up(p, d, cancel) { const B = A.P(p).B; if (B.from < 0) return; if (cancel) { mark(p, B, null); B.from = -1; } else if (d.to !== undefined && d.to !== B.from) findTry(p, B.from, d.to); },
    fit(p, B, g, W, HH) {
      const wide = W > HH * 1.15, N = A.G().c.N;
      g.classList.toggle('wide', wide);
      const L = g.querySelector('.fi-w'); L.style.width = wide ? Math.min(W * 0.36, 230) + 'px' : '';
      const s = Math.floor(Math.min((wide ? W - L.offsetWidth - 12 : W) / N, (wide ? HH : HH - L.offsetHeight - 8) / N, 84));
      g.querySelector('.fi-b').style.setProperty('--s', s + 'px');
    },
    check(c, B, deck, size) {
      if (c.ws.length !== size || B.c.length !== c.N * c.N || B.c.some(x => !x)) return '格子不對';
      const all = new Set();
      for (let a = 0; a < B.c.length; a++) for (let b = 0; b < B.c.length; b++) { const L = line(c.N, a, b); if (L && L.length > 2 && L.length < 7) all.add(L.map(i => B.c[i]).join('')); }
      const no = c.ws.find(x => !all.has(x[0]));
      return no ? '找不到 ' + no[0] : '';
    },
    css: `
.g-find .ar-g{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.g-find .ar-g.wide{flex-direction:row;gap:12px}
.fi-w{flex:none;display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-content:center}
.fi-w span{background:#fff;border:2px solid var(--k);border-radius:12px;padding:3px 10px;font-weight:900;font-size:1.05rem;line-height:1.25}.fi-w small{display:inline-block;margin-left:5px;font-size:.78rem;color:#6b5d50}
.fi-w .ok{background:#d9f5e1;border-color:#2fa86b;text-decoration:line-through;opacity:.65}
.fi-b{flex:none;display:grid;grid-template-columns:repeat(var(--n),var(--s));grid-auto-rows:var(--s);background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 0 0 4px var(--k)}
.fi-b button{border:1px solid #eadfd2;background:none;padding:0;font-weight:900;font-size:calc(var(--s)*.56);color:#3b3229;line-height:1}
.fi-b .h0{background:#ffec99}.fi-b .h1{background:#b2f2bb}.fi-b .h2{background:#a5d8ff}.fi-b .h3{background:#ffc9c9}.fi-b .ok{animation:flPop .3s}.fi-b .sel{background:var(--k);color:#fff}`,
    _t: { findTry, line }
  });
})();
