// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》小狗樂園（v3.66.0；v3.68.0 加字母鍵盤；v3.69.0 加注音打字）
// 老師 12-17：「給電腦課唯一的特殊學生…能讓學生自己主動想去操作，不需要我來從旁協助」「學生會亂按，常常出現 f12 的程式碼頁面」
// 原則：給智能障礙的孩子自己玩。不寫「特教」兩個字；沒有倒數、沒有叉叉、不扣分；全程語音；按錯時答案自己亮起來帶著做對。
//       不給真的星星、經驗值（完全不碰學習小伙伴的存檔），只有這裡才有的貼紙。研究依據：AI交接/特教小樂園研究_2026-12-17.md
// 亂按：全螢幕＋鎖鍵盤（Chrome／Edge），所有按鍵和右鍵都攔下來；不小心離開全螢幕時，出現一個大按鈕，自己點就能回來。
// 離開：先點左上角 ✕，再點右上角出現的 ✕（v3.66.1）。大人設定在那個提示裡，要答一題加法。
(function () {
  'use strict';
  const KEY = 'puppy_park_v1', $ = s => document.querySelector(s), app = $('#app');
  const pick = a => a[Math.floor(Math.random() * a.length)], shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  // ── 紀錄（只存在這台裝置）──
  const BASE = () => ({ num: {}, kr: { g: 'zh', n: {}, ok: {}, box: [], day: '', dish: 0, hid: 0 }, set: { voice: true, sfx: true, calm: false, mic: false }, find: { lv: 1, up: 0, down: 0, next: 4, act: [0, 1, 2, 3], ok: {} }, trace: { lv: 1, up: 0, down: 0, i: 0 }, keys: { lv: 1, up: 0, down: 0, next: 3, act: ['F', 'J', 'D'], ok: {} }, bpm: { lv: 1, up: 0, down: 0, next: 3, act: [0, 1, 2], ok: {} }, shop: { lv: 1, up: 0, down: 0 }, seq: { lv: 1, up: 0, down: 0 }, cnt: { lv: 1, up: 0, down: 0 }, beat: { lv: 1, up: 0, down: 0 }, ...Object.fromEntries('mimic move word face want hop clock sort day sign need phone shade blend size pat syl hear ten sch'.split(' ').map(k => [k, { lv: 1, up: 0, down: 0 }])), ew: { lv: 1, up: 0, down: 0, next: 3, act: [0, 1, 2], ok: {} }, emv: { lv: 1, up: 0, down: 0 }, ph: { lv: 1, up: 0, down: 0, next: 3, act: [0, 1, 2], ok: {} }, tab: { i: 0 }, th: { s: -1, l: -1, a: -1, k: 0 }, log: {}, stk: [], pics: [] });
  let S = BASE();
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') for (const k in S) if (o[k] && Array.isArray(o[k]) === Array.isArray(S[k])) S[k] = Array.isArray(S[k]) ? o[k] : Object.assign(S[k], o[k]); } catch (e) { /* 忽略 */ }
  if (S.kr.v !== 2) { S.kr.g = 'zh'; S.kr.v = 2; }   // v3.184.0：以前孩子按到語言鈕會一直停在「全部韓語」，所以全部先回到中文帶路；以後只有大人能改
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { S.pics = S.pics.slice(-3); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e2) { /* 忽略 */ } } }
  function day() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // 記一次：k＝活動、self＝有沒有自己做對（false＝看提示做對）
  function log(k, self) {
    const d = S.log[day()] = S.log[day()] || {}, r = d[k] = d[k] || [0, 0]; r[self ? 0 : 1]++;
    const ds = Object.keys(S.log).sort(); while (ds.length > 60) delete S.log[ds.shift()];
    save();
  }
  // ── 聲音 ──
  let ac = null;
  function note(f, t0, dur, type, vol) {
    if (!S.set.sfx) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* 忽略 */ }
  }
  const SC = [523, 587, 659, 784, 880, 1047];
  const snd = { pop: () => note(pick(SC), 0, 0.22, 'sine', 0.14), tap: () => note(440, 0, 0.1, 'triangle', 0.08), yes: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.12, 0.3, 'triangle')), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.15, 0.4, 'triangle')) };
  let lastSay = '', said = [];
  function say(t, keep) {
    if (!keep) lastSay = t;
    said.push(t); if (said.length > 50) said.shift();
    if (!S.set.voice || !('speechSynthesis' in window)) return;
    try {
      const sy = window.speechSynthesis; sy.cancel();
      const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; u.rate = 0.85; u.pitch = 1.1;
      const v = sy.getVoices().filter(x => /^zh[-_]TW/i.test(x.lang)); if (v.length) u.voice = v[0];
      sy.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  // ── 小狗（自己畫的 SVG）──
  const dog = (cls, face) => `<svg class="dog ${cls || ''}" viewBox="0 0 200 200" aria-hidden="true">
    <path class="tail" d="M150 152 q30 -6 30 -34 q-16 0 -34 22z" fill="#e8923a" stroke="#4a3826" stroke-width="4"/>
    <ellipse cx="102" cy="154" rx="52" ry="38" fill="#e8923a" stroke="#4a3826" stroke-width="4"/><ellipse cx="96" cy="160" rx="28" ry="28" fill="#fff"/>
    <ellipse cx="76" cy="188" rx="18" ry="9" fill="#fff" stroke="#4a3826" stroke-width="4"/><ellipse cx="122" cy="188" rx="18" ry="9" fill="#fff" stroke="#4a3826" stroke-width="4"/>
    <path d="M52 66 L40 12 L86 38z" fill="#e8923a" stroke="#4a3826" stroke-width="4" stroke-linejoin="round"/><path d="M144 66 L156 12 L110 38z" fill="#e8923a" stroke="#4a3826" stroke-width="4" stroke-linejoin="round"/>
    <path class="scf" d="M58 116 q40 26 80 0 l5 15 q-45 26 -90 0z M124 134 l22 26 l-20 4 l-12 -25z" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="98" cy="82" rx="58" ry="50" fill="#e8923a" stroke="#4a3826" stroke-width="4"/><path d="M98 34 q16 34 20 46 q34 6 30 26 q-16 24 -50 24 t-50 -24 q-4 -20 30 -26 q4 -12 20 -46z" fill="#fff"/>
    ${face === 'happy' ? '<path d="M66 78 q9 -12 18 0 M112 78 q9 -12 18 0" fill="none" stroke="#4a3826" stroke-width="6" stroke-linecap="round"/>' : '<circle cx="75" cy="76" r="8" fill="#4a3826"/><circle cx="121" cy="76" r="8" fill="#4a3826"/><circle cx="78" cy="73" r="2.6" fill="#fff"/><circle cx="124" cy="73" r="2.6" fill="#fff"/>'}
    <ellipse cx="98" cy="92" rx="10" ry="7" fill="#4a3826"/><path d="M98 98 v6 M82 104 q8 10 16 0 q8 10 16 0" fill="none" stroke="#4a3826" stroke-width="4" stroke-linecap="round"/>
    ${face === 'happy' ? '<path d="M90 110 q8 22 16 0z" fill="#ff7f8f" stroke="#4a3826" stroke-width="3"/>' : ''}<circle cx="56" cy="96" r="8" fill="#ffb3a7"/><circle cx="140" cy="96" r="8" fill="#ffb3a7"/></svg>`;
  // ── 我的顏色（v3.160.0，老師 2026-12-31：學生自己設定顏色、順便學配色，變成整個體驗版的風格）──
  //   每個顏色：[名稱, 天空用的淡色, 草地用的中間色, 圍巾和邊框用的深色]。S.th 的 s、l、a＝天空、草地、圍巾選第幾個，-1＝原來的樣子
  //   字都在白底上，背景只用淡色，換什麼顏色都看得清楚；提示和答對的顏色不跟著變
  const PAL = [['紅色', '#ffd9d6', '#f0948c', '#d93a32'], ['橘色', '#ffe4c4', '#f5b46b', '#f07d1a'], ['黃色', '#fff6c2', '#f2d75c', '#f2b705'], ['綠色', '#dcf5d0', '#a6db7c', '#3f9d3a'], ['藍色', '#cfeaff', '#7fbdf0', '#2b7de0'], ['紫色', '#e8dcfb', '#bda0ea', '#7d4fd0'], ['粉紅色', '#ffdcea', '#f7a8c8', '#e0559a'], ['咖啡色', '#f1e2d0', '#cda57c', '#8a5a32']];
  const NB = [[6, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 0], [1, 2]], OP = [3, 4, 5, 0, 1, 2, 3, 4];   // 好鄰居、亮晶晶（相反的顏色）
  // 三種配法：同一家、好鄰居、亮晶晶
  const SETS = i => [[i, i, i], [i, NB[i][1], NB[i][0]], [i, i, OP[i]]];
  const rel = (a, b) => (a === b ? 0 : NB[a].includes(b) || NB[b].includes(a) ? 1 : OP[a] === b || OP[b] === a ? 2 : 3), REL = ['同一家的顏色，好舒服！', '是好鄰居，好和氣！', '亮晶晶，好清楚！', '好特別！'];
  const relSay = (a, b) => (a === b ? `都是${PAL[a][0]}，${REL[0]}` : `${PAL[a][0]}配${PAL[b][0]}，${REL[rel(a, b)]}`);
  function theme() {
    const t = S.th, R = document.documentElement, on = [t.s, t.l, t.a].every(i => PAL[i]), v = on ? { sky: PAL[t.s][1], land: PAL[t.l][2], ac: PAL[t.a][3], sh: PAL[t.a][3] + '80' } : {};
    ['sky', 'land', 'ac', 'sh'].forEach(k => (v[k] ? R.style.setProperty('--' + k, v[k]) : R.style.removeProperty('--' + k)));
    document.body.classList.toggle('th', on); const m = $('meta[name="theme-color"]'); if (m) m.content = v.sky || '#bfe8ff';
  }
  const setTh = (a, k) => { S.th = { s: a[0], l: a[1], a: a[2], k: k || 0 }; save(); theme(); };
  // 配色頁：三排顏色，點了馬上看到；和天空很配的顏色有 ⭐，選別的也可以，沒有對錯
  function mix(said0) {
    cur = 'mix'; clear(); bar(0, 0); if (!PAL[S.th.s]) setTh([4, 3, 0]);
    const RW = [['s', '☁️', '天空'], ['l', '🌱', '草地'], ['a', '🧣', '圍巾']], d = document.createElement('div'); d.className = 'scr mix';
    d.innerHTML = `<div class="mxd">${dog('', 'happy')}<div class="mxs" id="mxs"></div></div><div class="mxr">${RW.map(r => `<div class="mr"><span><i>${r[1]}</i>${r[2]}</span>${PAL.map((p, i) => `<button class="sw" data-r="${r[0]}" data-i="${i}" aria-label="${r[2]}${p[0]}" style="--p:${p[r[0] === 's' ? 1 : r[0] === 'l' ? 2 : 3]};--q:${p[3]}"></button>`).join('')}</div>`).join('')}<div class="mr mb"><button class="big sm" id="mxR">🎲 幫我配</button><button class="big sm" id="mxO">↩️ 原來的</button><button class="big sm okb" id="mxK">✔ 好了</button></div></div>`;
    app.insertBefore(d, app.firstChild);
    const draw = () => { d.querySelectorAll('.sw').forEach(b => { const i = +b.dataset.i, r = b.dataset.r; b.classList.toggle('on', S.th[r] === i); b.textContent = r !== 's' && rel(S.th.s, i) < 3 ? '⭐' : ''; }); $('#mxs').textContent = ['🏠 同一家', '🤝 好鄰居', '✨ 亮晶晶', '🌈 好特別'][Math.max(rel(S.th.s, S.th.l), rel(S.th.s, S.th.a))]; };
    draw(); if (!said0) say('來配顏色！點一點，換天空、草地和小狗的圍巾。有星星的顏色很配喔！');
    d.querySelectorAll('.sw').forEach(b => tap(b, () => { const r = b.dataset.r, i = +b.dataset.i, t = S.th; note(SC[i % 6], 0, 0.2, 'triangle', 0.12); setTh([r === 's' ? i : t.s, r === 'l' ? i : t.l, r === 'a' ? i : t.a]); draw(); say(r === 's' ? `${PAL[i][0]}的天空！` : relSay(S.th.s, i), true); d.querySelector('.dog').classList.remove('hop'); void d.offsetWidth; d.querySelector('.dog').classList.add('hop'); }));
    tap($('#mxR'), () => { const i = Math.floor(Math.random() * PAL.length), k = Math.floor(Math.random() * 3), a = SETS(i)[k]; snd.pop(); setTh(a, k); draw(); say(relSay(a[0], k === 1 ? a[1] : a[2]), true); });
    tap($('#mxO'), () => { S.th = BASE().th; save(); theme(); snd.tap(); say('變回原來的顏色！', true); later(home, 900); });
    tap($('#mxK'), () => { snd.yes(); bits(innerWidth / 2, innerHeight / 2, 18); say('這是你配的顏色，好漂亮！', true); later(home, 1700); });
    idle(() => say('點一點顏色！配好了，按「好了」。', true), 14000);
  }
  theme();

  // ── 畫面管理 ──
  let timers = [], raf = 0, cur = 'start', onKey = null, gen = 0;
  const later = (fn, ms) => { const g = gen, t = setTimeout(() => { if (g === gen) fn(); }, ms); timers.push(t); return t; };
  let rep = null, offs = [];   // rep＝這個活動自己的「再聽一次」；offs＝離開畫面時要關的（麥克風）
  function clear() { rep = null; offs.splice(0).forEach(f => { try { f(); } catch (e) { /* 忽略 */ } }); try { if (window.PuppyZySound && !zyInst) window.PuppyZySound.stop(); } catch (e) { /* 忽略 */ } if (zyInst) { const z = zyInst; zyInst = null; z.destroy(); } gen++; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); onKey = null; app.innerHTML = ''; document.body.classList.toggle('calm', !!S.set.calm); }
  // 沒動靜就再提醒一次；間隔越來越長，不會一直吵
  let idleT = 0; function idle(fn, ms) { clearTimeout(idleT); let w = ms; idleT = later(function again() { fn(); w = Math.min(90000, w * 1.5); idleT = later(again, w); }, w); }
  function tap(el, fn) { el.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button > 0) return; fn(e); }); el.addEventListener('click', e => { if (e.detail === 0) fn(e); }); }
  function bar(n, done) {
    const b = document.createElement('div'); b.className = 'bar';
    b.innerHTML = `<button class="ib" id="bHome" aria-label="回去選別的">🏠</button><div class="dots">${n ? Array.from({ length: n }, (_, i) => `<b class="${i < done ? 'on' : ''}">${i < done ? '🦴' : ''}</b>`).join('') : ''}</div><button class="ib" id="bSay" aria-label="再聽一次" style="margin-right:70px">🔊</button>`;
    app.appendChild(b); tap(b.querySelector('#bHome'), () => { snd.tap(); home(); }); tap(b.querySelector('#bSay'), () => replay());
  }
  function bits(x, y, n) {
    if (S.set.calm) return;
    for (let i = 0; i < (n || 10); i++) { const s = document.createElement('i'); s.className = 'bit'; const a = Math.random() * 6.3, r = 10 + Math.random() * 16; s.style.cssText = `left:${x}px;top:${y}px;background:${pick(['#ff6b6b', '#ffcf3f', '#57c46a', '#4aa8ff', '#b57bff'])};--x:${Math.cos(a) * r}vmin;--y:${Math.sin(a) * r}vmin`; app.appendChild(s); setTimeout(() => s.remove(), 900); }
  }
  function flash(x, y, t) { const p = document.createElement('div'); p.className = 'pop'; p.textContent = t; p.style.left = x + 'px'; p.style.top = y + 'px'; app.appendChild(p); setTimeout(() => p.remove(), 1100); }

  // ── 開始、首頁 ──
  // 瀏覽器規定要先點一下（或按一個鍵）才能全螢幕，所以開始畫面點任何地方、按任何鍵都算
  let startGo = null;
  function start(again) {
    cur = 'start'; clear();
    app.innerHTML = `<div class="scr">${dog('', 'happy')}<button class="big go" id="bGo">▶ ${again ? '繼續玩' : '開始玩'}</button></div>`;
    const go = () => { snd.yes(); lock(); home(); };
    startGo = go; app.firstChild.addEventListener('click', go);   // 點哪裡都可以開始
  }
  const GAMES = [['bubble', '🫧', '點泡泡', '#4aa8ff'], ['draw', '🎨', '畫畫', '#ff8a5c'], ['trace', '✏️', '描一描', '#b57bff'], ['find', '🔍', '找一找', '#57c46a'], ['keys', '🔤', '字母鍵盤', '#ffb300'], ['zy', 'ㄅ', '注音打字', '#2b7de0']];
  function home() {
    cur = 'home'; clear(); const ti = Math.max(0, Math.min(TABS.length - 1, S.tab.i | 0)), L = TABS[ti][2].split(' ').map(k => GAMES.find(g => g[0] === k)).filter(Boolean), txt = g => ['zy', 'bpm', 'word', 'ph'].includes(g[0]);
    app.innerHTML = `<div class="pal">${PAL.map((p, i) => `<button class="pd2${S.th.s === i ? ' on' : ''}" data-p="${i}" aria-label="${p[0]}" style="--p:${p[3]}"></button>`).join('')}<button class="pd2 mk" id="bMix" aria-label="配顏色">🎨</button></div><div class="scr home2"><div class="tabs">${dog('', 'happy')}${TABS.map((t, i) => `<button class="tab${i === ti ? ' on' : ''}" data-t="${i}"><i>${t[0]}</i>${t[1]}</button>`).join('')}${KR ? '<button class="tab" id="bKr"><i>한</i>韓語</button>' : ''}<button class="tab" id="bWall"><i>🖼️</i>貼紙${S.stk.length ? ' ' + S.stk.length : ''}</button></div>
      <div class="cards c${L.length}">${L.map(g => `<button class="card" data-g="${g[0]}" style="--c:${g[3]}"><i${txt(g) ? ' class="zyi"' : ''}>${g[1]}</i>${g[2]}</button>`).join('')}</div></div>`;
    say(home.said ? TABS[ti][1] : '你想玩什麼？點一個！'); home.said = true;
    app.querySelectorAll('.card').forEach(c => tap(c, () => { snd.tap(); home.said = false; play(c.dataset.g); }));
    app.querySelectorAll('.tab[data-t]').forEach(t => tap(t, () => { snd.tap(); S.tab.i = +t.dataset.t; save(); home(); }));
    if (KR) tap($('#bKr'), () => { snd.tap(); home.said = false; KR.home(); });   // v3.178.0：한 韓語樂園（park_kr.js）
    tap($('#bWall'), () => { snd.tap(); wall(); });
    // 最上面的顏色圓點：點一下整個換色；再點同一顆，換一種配法（同一家 → 好鄰居 → 亮晶晶）
    app.querySelectorAll('.pd2[data-p]').forEach(b => tap(b, () => { const i = +b.dataset.p, n = S.th.s === i ? ((S.th.k | 0) + 1) % 3 : 0, a = SETS(i)[n]; note(SC[i % 6], 0, 0.25, 'triangle', 0.13); setTh(a, n); app.querySelectorAll('.pd2').forEach(x => x.classList.toggle('on', x === b)); const r = b.getBoundingClientRect(); bits(r.left + r.width / 2, r.top + r.height / 2, 8); say(n ? relSay(i, n === 1 ? a[1] : a[2]) : `${PAL[i][0]}！`, true); }));
    tap($('#bMix'), () => { snd.tap(); home.said = false; mix(); });
    let k = 0; idle(() => { const c = app.querySelectorAll('.card')[k++ % L.length]; c.classList.remove('look'); void c.offsetWidth; c.classList.add('look'); say(L[(k - 1) % L.length][2] + '，要玩嗎？'); }, 9000);
  }
  // v3.155.0：第二批活動（park_more.js）
  // v3.158.0：第三批活動（park_life.js）
  const HOOK = { S: () => S, app, pick, shuf, log, note, snd, say, seq: (...a) => seq(...a), dog, later, idle: (f, ms) => idle(f, ms), tap, bar, bits, flash, step: (...a) => step(...a), save, said, reward: () => reward(), enter: k => { cur = k; clear(); }, onKey: f => { onKey = f; }, replay: f => { rep = f; }, onLeave: f => offs.push(f), back: () => home(), gen: () => gen };
  const MORE = window.PuppyParkMore ? window.PuppyParkMore(HOOK) : { games: [], run: {}, levels: [] }, LIFE = window.PuppyParkLife ? window.PuppyParkLife(HOOK) : { games: [], run: {}, levels: [], names: {} };
  // v3.161.0：最基礎的四種（park_basic.js）
  if (LIFE.kit && window.PuppyParkBasic) { const B = window.PuppyParkBasic(HOOK, LIFE.kit); LIFE.basic = B; Object.assign(LIFE.run, B.run); Object.assign(LIFE.names, B.names); LIFE.games.push(...B.games); LIFE.levels.push(...B.levels); }
  // v3.183.0：音樂時間（park_num.js）
  const NUM = window.PuppyParkNum ? window.PuppyParkNum(HOOK) : { run: {}, games: [], names: {} };
  const KR = window.PuppyParkKr ? window.PuppyParkKr(HOOK) : null;
  Object.assign(LIFE.run, NUM.run); Object.assign(LIFE.names, NUM.names); LIFE.games.push(...NUM.games);
  Object.assign(MORE.run, LIFE.run); MORE.levels.push(...LIFE.levels);
  GAMES.push(...MORE.games, ...LIFE.games);
  // 首頁分四類，一次只看幾張大卡片
  const TABS = [['🎈', '玩一玩', 'bubble draw blend trace shade beat mimic move'], ['💬', '說話認字', 'find hear word syl bpm zy face want'], ['🔤', '英語', 'ew emv ph keys'], ['🔢', '數一數', 'size cnt ten pat hop shop clock'], ['🎼', '音樂時間', 'piano song echo clk2 dur stopw till'], ['🏠', '過生活', 'seq day sch sort sign need phone']];
  const play = g => (Object.assign({ bubble, draw, trace, find, keys, zy }, MORE.run))[g]();

  // ── 完成一輪：自己選一張貼紙 ──
  const STK = [['🐶', '小狗'], ['🐱', '小貓'], ['🐰', '兔子'], ['🐻', '熊'], ['🐼', '熊貓'], ['🦁', '獅子'], ['🐸', '青蛙'], ['🐥', '小雞'], ['🦋', '蝴蝶'], ['🐠', '小魚'], ['🐢', '烏龜'], ['🦖', '恐龍'], ['🚗', '車子'], ['🚒', '消防車'], ['🚂', '火車'], ['🚀', '火箭'], ['⚽', '足球'], ['🎈', '氣球'], ['🌈', '彩虹'], ['⭐', '星星'], ['🌻', '向日葵'], ['🍓', '草莓'], ['🍦', '冰淇淋'], ['🍩', '甜甜圈'], ['👑', '皇冠'], ['🎁', '禮物']];
  function reward() {
    cur = 'reward'; clear(); snd.win();
    app.innerHTML = `<div class="scr"><div style="display:flex;align-items:center;gap:4vmin">${dog('hop', 'happy')}<div class="big">好棒！選一張貼紙</div></div><div class="opts">${shuf(STK).slice(0, 3).map(s => `<button class="opt" data-s="${s[0]}"><i>${s[0]}</i></button>`).join('')}</div></div>`;
    say('好棒！送你一張貼紙，你喜歡哪一張？');
    bits(innerWidth / 2, innerHeight / 2, 26);
    let done = false;
    const btn = [...app.querySelectorAll('.opt')];
    btn.forEach(b => tap(b, () => {
      if (done) return; done = true; const s = b.dataset.s;
      S.stk.push(s); if (S.stk.length > 60) S.stk.shift(); save();
      btn.forEach(x => x.classList.add(x === b ? 'yes' : 'dim')); snd.yes(); say(STK.find(x => x[0] === s)[1] + '！貼起來！');
      later(() => wall(true), 1700);
    }));
    idle(() => { btn.forEach(b => b.classList.add('hint')); say('點一張你喜歡的貼紙！'); }, 8000);
  }
  function wall(isNew) {
    cur = 'wall'; clear(); bar();
    const d = document.createElement('div'); d.className = 'scr'; d.style.paddingTop = '15vmin';
    d.innerHTML = `<div class="wall">${S.pics.slice().reverse().slice(0, 6).map(p => `<button data-n="你畫的圖"><img alt="" src="${p}"></button>`).join('')}${S.stk.slice().reverse().map((s, i) => `<button data-n="${(STK.find(x => x[0] === s) || [0, ''])[1]}" class="${isNew && !i ? 'hop' : ''}">${s}</button>`).join('') || (S.pics.length ? '' : '<div style="font-size:7vmin;margin:auto">玩一玩，就會有貼紙！</div>')}</div>`;
    app.insertBefore(d, app.firstChild);
    say(isNew ? '這是你的貼紙牆！' : S.stk.length ? '你有好多貼紙！' : '玩一玩，就會有貼紙！');
    d.querySelectorAll('.wall button').forEach(b => tap(b, () => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); snd.pop(); say(b.dataset.n); }));
    if (isNew) later(home, 7000);
  }

  // ════ 1. 點泡泡：按了就有反應 → 按三下 → 等一等再按 ════
  const ANI = [['🐶', '小狗'], ['🐱', '小貓'], ['🐰', '兔子'], ['🐷', '小豬'], ['🐮', '牛'], ['🐸', '青蛙'], ['🐵', '猴子'], ['🐘', '大象'], ['🐟', '魚'], ['🦆', '鴨子']];
  function bubble() {
    cur = 'bubble'; clear(); bar(3, 0);
    const box = document.createElement('div'); box.className = 'play'; app.insertBefore(box, app.firstChild);
    let B = [], n = 0, sayT = 0; const NEED = 12;
    const add = y => { const a = pick(ANI), el = document.createElement('div'); el.className = 'bub'; el.style.setProperty('--c', pick(['#9ad8ff', '#ffc2dd', '#c9f29b', '#ffe08a', '#d9c2ff'])); el.textContent = a[0]; box.appendChild(el); B.push({ a, el, x: innerWidth * (0.1 + Math.random() * 0.8), y: y === undefined ? innerHeight * 1.1 : y, s: 0.5 + Math.random() * 0.5, p: Math.random() * 6 }); };
    for (let i = 0; i < 7; i++) add(innerHeight * (0.25 + Math.random() * 0.6));
    let last = performance.now();
    const step = t => {
      const dt = Math.min(60, t - last) / 1000; last = t;
      for (const b of B) { b.y -= innerHeight * 0.07 * b.s * dt * (S.set.calm ? 0.5 : 1); b.el.style.transform = `translate(${b.x + Math.sin(t / 900 + b.p) * 14}px,${b.y}px)`; if (b.y < -innerHeight * 0.15) b.y = innerHeight * 1.12; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const popAt = (x, y) => {
      if (!B.length || n >= NEED) return;
      const b = B.reduce((m, q) => Math.hypot(q.x - x, q.y - y) < Math.hypot(m.x - x, m.y - y) ? q : m);   // 沒點準也會破最近的那一顆
      const bx = b.x, by = Math.max(innerHeight * 0.15, Math.min(innerHeight * 0.9, b.y));
      B.splice(B.indexOf(b), 1); b.el.remove(); snd.pop(); bits(bx, by, 8); flash(bx, by, b.a[0]);
      if (performance.now() - sayT > 650) { sayT = performance.now(); say(b.a[1], true); }
      n++; log('bubble', true); add();
      if (n >= NEED) { snd.yes(); later(egg, 1300); } else idle(() => say('點一點泡泡！'), 8000);
    };
    tap(box, e => popAt(e.clientX, e.clientY));
    onKey = () => popAt(Math.random() * innerWidth, Math.random() * innerHeight);   // 亂按鍵盤也會破泡泡
    say('點一點泡泡！'); idle(() => say('點一點泡泡！'), 8000);
  }
  function egg() {
    clear(); cur = 'bubble'; bar(3, 1);
    const box = document.createElement('div'); box.className = 'scr'; app.insertBefore(box, app.firstChild);
    let k = 0, h = 0, busy = false;
    const draw = () => { box.innerHTML = '<button class="eggbox" id="egg">🥚</button>'; tap($('#egg'), hit); };
    const hit = () => {
      if (busy) return; const el = $('#egg'); k++; note(300 + k * 120, 0, 0.18, 'triangle'); el.classList.remove('sh'); void el.offsetWidth; el.classList.add('sh');
      if (k < 3) { say(['', '一', '二'][k], true); idle(() => say('再點一下！'), 5000); return; }
      busy = true; const a = pick([['🐣', '小雞'], ['🦆', '鴨子'], ['🐢', '烏龜'], ['🦖', '恐龍'], ['🐧', '企鵝']]);
      el.textContent = a[0]; snd.yes(); bits(innerWidth / 2, innerHeight / 2, 14); say('三！是' + a[1] + '！', true); log('bubble', true); h++;
      later(() => { k = 0; busy = false; if (h >= 3) peek(); else { draw(); say('再點三下！'); } }, 2300);
    };
    draw(); tap(box, e => { if (!e.target.closest('#egg')) hit(); }); onKey = hit;
    say('點三下，看看誰出來！'); idle(() => say('點一點蛋蛋！'), 6000);
  }
  function peek() {
    clear(); cur = 'bubble'; bar(3, 2);
    const box = document.createElement('div'); box.className = 'play';
    box.innerHTML = `<div class="bushes">${[0, 1, 2].map(i => `<button class="bush" data-i="${i}">${dog('', 'happy')}<span class="leaf"></span></button>`).join('')}</div>`;
    app.insertBefore(box, app.firstChild);
    const bs = [...box.querySelectorAll('.bush')]; let at = -1, n = 0, prev = -1, t0 = 0;
    const next = () => later(() => { do { at = Math.floor(Math.random() * 3); } while (at === prev); prev = at; t0 = performance.now(); bs[at].classList.add('up'); snd.tap(); say('小狗在這裡！', true); idle(() => { say('點一點小狗！'); if (at >= 0) { bs[at].classList.remove('up'); const a = at; later(() => bs[a].classList.add('up'), 500); } }, 6000); }, 1200 + Math.random() * 1300);
    bs.forEach((b, i) => tap(b, () => {
      if (i !== at) { snd.tap(); return; }
      const r = b.getBoundingClientRect(); at = -1; b.classList.remove('up'); snd.yes(); bits(r.left + r.width / 2, r.top + r.height / 3, 12); log('bubble', performance.now() - t0 < 6000); n++;
      if (n >= 5) { say('找到了！'); later(reward, 1100); } else { say('汪！找到了！', true); next(); }
    }));
    say('等小狗出來，再點牠！'); later(next, 1200);
  }

  // ════ 2. 畫畫：自由畫，小狗會請他用某個顏色（不照做也沒關係）════
  const COL = [['#e53935', '紅色'], ['#fb8c00', '橘色'], ['#fdd835', '黃色'], ['#43a047', '綠色'], ['#1e88e5', '藍色'], ['#8e24aa', '紫色'], ['#ff80ab', '粉紅色'], ['#3e2723', '黑色']];
  function paper(land) {   // 紙的位置：橫的螢幕工具放左右，直的螢幕工具放上下
    const v = Math.min(innerWidth, innerHeight) / 100, c = document.createElement('canvas'); c.className = 'paper';
    const L = land ? 27 * v : 3 * v, R = land ? 17 * v : 3 * v, T = 14 * v, D = land ? 3 * v : 32 * v, w = innerWidth - L - R, h = innerHeight - T - D, dpr = Math.min(2, window.devicePixelRatio || 1);
    c.style.cssText = `left:${L}px;top:${T}px;width:${w}px;height:${h}px`; c.width = w * dpr; c.height = h * dpr;
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.lineCap = x.lineJoin = 'round';
    return { c, x, w, h, v, L, T, pos: e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; } };
  }
  function draw() {
    cur = 'draw'; clear(); bar();
    const land = innerWidth > innerHeight, P = paper(land), x = P.x; app.appendChild(P.c);
    let col = 0, tool = 'pen', hue = 0, len = 0, used = 0, quest = null, ql = 0, asked = 0;
    const white = () => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, P.w, P.h); }; white();
    const cs = document.createElement('div'); cs.className = 'tools';
    cs.style.cssText = land ? `left:0;top:${P.T}px;width:${P.L}px;height:${P.h}px;display:grid;grid-template-columns:1fr 1fr;justify-items:center` : `left:0;right:0;bottom:${17 * P.v}px;height:13vmin;gap:1vmin`;
    cs.innerHTML = COL.map((c, i) => `<button class="col" data-c="${i}" aria-label="${c[1]}" style="background:${c[0]};${land ? '' : 'width:10vmin;height:10vmin;min-width:0;min-height:0'}"></button>`).join('');
    const ts = document.createElement('div'); ts.className = 'tools';
    ts.style.cssText = land ? `right:0;top:${P.T}px;width:${17 * P.v}px;height:${P.h}px;flex-direction:column` : `left:0;right:0;bottom:2vmin;height:14vmin`;
    ts.innerHTML = [['pen', '🖍️', '蠟筆'], ['rain', '🌈', '彩虹筆'], ['st1', '🐾', '小狗腳印'], ['st2', '🌸', '花'], ['new', '📄', '新的紙'], ['ok', '✔', '畫好了']].map(t => `<button class="tl ${t[0] === 'ok' ? 'ok' : ''}" data-t="${t[0]}" data-n="${t[2]}" aria-label="${t[2]}">${t[1]}</button>`).join('');
    app.append(cs, ts);
    const mark = () => { cs.querySelectorAll('.col').forEach((b, i) => b.classList.toggle('on', i === col && tool !== 'rain')); ts.querySelectorAll('.tl').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); }; mark();
    const ask = () => {   // 小狗請他用某個顏色
      if (asked >= 4) return; asked++; let q; do { q = Math.floor(Math.random() * 7); } while (q === col);
      quest = q; ql = 0; const o = app.querySelector('.quest'); if (o) o.remove();
      const d = document.createElement('div'); d.className = 'quest'; d.innerHTML = `🐶 用<s style="background:${COL[q][0]}"></s>${COL[q][1]}`; app.appendChild(d);
      say('用' + COL[q][1] + '畫畫看！'); const g = asked;
      later(() => { if (quest === q && g === asked) cs.querySelectorAll('.col')[q].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 900, iterations: 4 }); }, 5000);
    };
    cs.querySelectorAll('.col').forEach((b, i) => tap(b, () => { col = i; if (tool !== 'pen') tool = 'pen'; mark(); snd.tap(); say(COL[i][1], true); }));
    ts.querySelectorAll('.tl').forEach(b => tap(b, () => {
      const t = b.dataset.t; snd.tap();
      if (t === 'ok') return finish();
      if (t === 'new') { keep(); white(); len = 0; say('新的紙！', true); return; }
      tool = t; mark(); say(b.dataset.n, true);
    }));
    const keep = () => {   // 畫夠多才收到牆上（縮小存，最多 6 張）
      if (len < P.w * 0.4) return false;
      const k = document.createElement('canvas'); k.width = 240; k.height = Math.round(240 * P.h / P.w); k.getContext('2d').drawImage(P.c, 0, 0, k.width, k.height);
      S.pics.push(k.toDataURL('image/jpeg', 0.7)); while (S.pics.length > 6) S.pics.shift(); log('draw', true); return true;
    };
    const finish = () => { if (keep()) { say('好漂亮的圖！', true); reward(); } else say('先畫一畫，再按打勾！', true); };
    const ptr = new Map(); let stampAt = 0;
    const stamp = (px, py) => { x.font = `${13 * P.v}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = COL[col][0]; x.fillText(tool === 'st1' ? '🐾' : pick(['🌸', '🌻', '🌷', '🌼']), px, py); snd.pop(); len += P.w * 0.05; };
    P.c.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); try { P.c.setPointerCapture(e.pointerId); } catch (er) { /* 忽略 */ } const p = P.pos(e); ptr.set(e.pointerId, p); if (tool[0] === 's') stamp(p[0], p[1]); else line(p, [p[0] + 0.1, p[1]]); used = 1; });
    const line = (a, b) => { x.strokeStyle = tool === 'rain' ? `hsl(${hue = (hue + 5) % 360},90%,58%)` : COL[col][0]; x.lineWidth = 3.4 * P.v; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); };
    P.c.addEventListener('pointermove', e => {
      const a = ptr.get(e.pointerId); if (!a) return; const b = P.pos(e), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 2) return;
      if (tool[0] === 's') { if ((stampAt += d) > 14 * P.v) { stampAt = 0; stamp(b[0], b[1]); } } else { line(a, b); len += d; if (Math.random() < d / 260) note(pick(SC) / 2, 0, 0.18, 'sine', 0.05); }
      ptr.set(e.pointerId, b);
      if (quest !== null && tool === 'pen' && col === quest && (ql += d) > P.w * 0.35) { const q = quest; quest = null; snd.yes(); say('對！這是' + COL[q][1] + '！', true); log('color', true); const o = app.querySelector('.quest'); if (o) o.remove(); bits(innerWidth / 2, P.T, 16); later(ask, 9000); }
    });
    ['pointerup', 'pointercancel'].forEach(k => P.c.addEventListener(k, e => ptr.delete(e.pointerId)));
    say('來畫畫！想畫什麼都可以。'); later(ask, 12000);
    idle(() => { if (!used) say('用手指或滑鼠，在紙上畫畫看！'); used = 0; }, 12000);
    draw.t = { finish, len: () => len, quest: () => quest };
  }

  // ════ 3. 描一描：沿著路畫，會變成會動的東西（先線條、再圖形、最後是字）════
  const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const SH = [   // [名字, 會動的東西, 筆畫（0～100 的格子）]
    ['馬路', '🚗', [[[10, 50], [90, 50]]]], ['下雨', '💧', [[[50, 10], [50, 90]]]], ['溜滑梯', '🐥', [[[15, 15], [85, 85]]]], ['彩虹', '🌈', [arc(50, 75, 38, 180, 360, 24)]],
    ['太陽', '🌞', [arc(50, 50, 34, -90, 270, 36)]], ['海浪', '🐟', [Array.from({ length: 41 }, (_, i) => [10 + i * 2, 50 + 18 * Math.sin(i / 40 * Math.PI * 4)])]], ['山', '🐐', [[[10, 85], [50, 18], [90, 85]]]],
    ['禮物', '🎁', [[[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]]]], ['披薩', '🍕', [[[50, 15], [85, 82], [15, 82], [50, 15]]]], ['蝸牛', '🐌', [Array.from({ length: 61 }, (_, i) => { const a = i / 60 * Math.PI * 4; return [50 + (6 + i * 0.55) * Math.cos(a), 50 + (6 + i * 0.55) * Math.sin(a)]; })]],
    ['愛心', '❤️', [Array.from({ length: 49 }, (_, i) => { const t = i / 48 * Math.PI * 2; return [50 + 2.3 * 16 * Math.pow(Math.sin(t), 3), 46 - 2.3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; })]],
    ['一', '1️⃣', [[[12, 50], [88, 50]]]], ['二', '2️⃣', [[[25, 30], [75, 30]], [[12, 76], [88, 76]]]], ['三', '3️⃣', [[[22, 20], [78, 20]], [[28, 50], [72, 50]], [[12, 82], [88, 82]]]], ['十', '🔟', [[[12, 45], [88, 45]], [[50, 10], [50, 92]]]],
    ['人', '🧒', [[[52, 12], [46, 45], [14, 88]], [[49, 42], [62, 66], [88, 88]]]], ['大', '🐘', [[[14, 38], [86, 38]], [[50, 10], [47, 48], [16, 90]], [[50, 42], [62, 66], [88, 90]]]], ['口', '👄', [[[24, 24], [24, 80]], [[24, 24], [76, 24], [76, 80]], [[24, 78], [76, 78]]]], ['山', '⛰️', [[[50, 12], [50, 84]], [[18, 42], [18, 84], [82, 84]], [[82, 42], [82, 84]]]]
  ];
  const dense = pl => { const o = [pl[0]]; for (let i = 1; i < pl.length; i++) { const a = pl[i - 1], b = pl[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const TOL = [0, 17, 12, 8.5], FRESH = 4;   // 等級越高，要畫得越準
  let tDone = 0;
  function trace(n0) {
    cur = 'trace'; clear(); tDone = n0 || 0; bar(FRESH, tDone);
    const T = S.trace, sh = SH[T.i % SH.length], P = paper(innerWidth > innerHeight); P.c.style.left = '3vmin'; const v = P.v;
    const w = innerWidth - 6 * v, h = innerHeight - 17 * v, dpr = Math.min(2, window.devicePixelRatio || 1); P.c.style.width = w + 'px'; P.c.style.height = h + 'px'; P.c.width = w * dpr; P.c.height = h * dpr; const x = P.x; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = x.lineJoin = 'round';
    app.appendChild(P.c);
    const k = Math.min(w, h) / 108, ox = (w - 100 * k) / 2, oy = (h - 100 * k) / 2, X = p => [ox + p[0] * k, oy + p[1] * k];
    const wide = /馬路|溜滑梯|海浪/.test(sh[0]) ? Math.max(1, Math.min(1.7, w / h * 0.85)) : 1;   // 橫的螢幕把線拉長，比較好畫
    const st = sh[2].map(s => dense(s.map(q => [50 + (q[0] - 50) * wide, q[1]]))); let si = 0, hit = st.map(s => s.map(() => false)), on = 0, off = 0, demo = 0, helps = 0, fin = false, trail = [], mv = 0, lastP = null, gone = 0;
    const poly = (pts, c, lw, dash) => { x.strokeStyle = c; x.lineWidth = lw; x.setLineDash(dash || []); x.beginPath(); pts.forEach((p, i) => { const q = X(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke(); x.setLineDash([]); };
    const em = (t, p, sz, flip) => { x.font = `${sz * k}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a3826'; const q = X(p); if (flip) { x.save(); x.translate(q[0], q[1]); x.scale(-1, 1); x.fillText(t, 0, 0); x.restore(); } else x.fillText(t, q[0], q[1]); };
    const render = t => {
      x.clearRect(0, 0, w, h);
      st.forEach((s, i) => { poly(s, i === si || fin ? '#ffe9b8' : '#f3ece0', 15 * k); poly(s, '#e0b060', 1.2 * k, [2 * k, 4 * k]); });
      trail.forEach(g => { if (g.length > 1) poly(g, 'rgba(90,160,255,.35)', 5 * k); });
      st.forEach((s, i) => { let r = []; s.forEach((p, j) => { if (hit[i][j]) r.push(p); else { if (r.length > 1) poly(r, '#ff7043', 10 * k); r = []; } }); if (r.length > 1) poly(r, '#ff7043', 10 * k); });
      if (!fin && st[si]) {
        const a = st[si][0], q = X(a); x.fillStyle = '#43a047'; x.beginPath(); x.arc(q[0], q[1], (6 + Math.sin(t / 250) * 1.2) * k, 0, 7); x.fill();
        if (demo) { const f = Math.max(0, Math.min(1, (t - demo) / 1900)), p = st[si][Math.floor(f * (st[si].length - 1))]; em('👆', [p[0], p[1] + 8], 15); if (f >= 1) demo = 0; }
      }
      if (mv) { const all = st.flat(), f = Math.max(0, Math.min(1, (t - mv) / 2000)), p = all[Math.floor(f * (all.length - 1))]; em(sh[1], f < 1 ? p : [50, 50], f < 1 ? 20 : 46 + Math.sin(t / 200) * 3, f < 1 && /🚗|🐟|🐌|🐐|🐘/u.test(sh[1])); }   // 這些圖示臉朝左，往右走要翻面
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    const show = () => { demo = performance.now(); helps++; };
    const mark = p => {   // p＝0～100 的格子座標
      if (fin) return; if (lastP) { const d = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]); if (d < 25) gone += d; } lastP = p;
      const s = st[si], tol = TOL[T.lv] + Math.min(6, Math.max(0, helps - 2)) * 1.6; let near = false;   // 看了好幾次示範還沒畫完，就慢慢放寬，不會卡住
      s.forEach((q, j) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < tol) { near = true; hit[si][j] = true; } });
      near ? on++ : off++;
      if (hit[si].filter(Boolean).length >= s.length * 0.9) { hit[si] = s.map(() => true); si++; snd.yes(); if (si >= st.length) done(); else { show(); helps--; } }
    };
    const done = () => {
      fin = true; trail = []; mv = performance.now();
      const self = helps <= 1 && off <= on * 0.5 && gone <= st.reduce((m, q) => m + q.length * 2, 0) * 2.2;   // 沒有一直看示範、也不是整張亂塗（畫的總長度不能比路長太多）
      log('trace', self); step(T, self, 3, 3); T.i = (T.i + 1) % SH.length; save();
      say(sh[0] + '！你畫好了！', true); bits(innerWidth / 2, innerHeight / 2, 20);
      later(() => { tDone + 1 >= FRESH ? reward() : trace(tDone + 1); }, 4200);
    };
    const ptr = new Map(), G = e => { const q = P.pos(e); return [(q[0] - ox) / k, (q[1] - oy) / k]; };
    P.c.addEventListener('pointerdown', e => { if (e.button > 0 || fin) return; e.preventDefault(); demo = 0; try { P.c.setPointerCapture(e.pointerId); } catch (er) { /* 忽略 */ } const p = G(e); const g = [p]; trail.push(g); if (trail.length > 12) trail.shift(); ptr.set(e.pointerId, g); mark(p); wait(); });
    P.c.addEventListener('pointermove', e => { const g = ptr.get(e.pointerId); if (!g || fin) return; const p = G(e), a = g[g.length - 1], d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d < 1) return; for (let i = 1, m = Math.ceil(d / 3); i <= m; i++) mark([a[0] + (p[0] - a[0]) * i / m, a[1] + (p[1] - a[1]) * i / m]); g.push(p); if (g.length > 400) g.shift(); if (Math.random() < d / 60) note(pick(SC), 0, 0.12, 'sine', 0.04); wait(); });
    ['pointerup', 'pointercancel'].forEach(q => P.c.addEventListener(q, e => ptr.delete(e.pointerId)));
    const wait = () => idle(() => { if (!fin) { show(); say('從綠色的點開始，跟著手指畫。'); } }, 7000);
    say(tDone ? '再畫一個！' : '看小手怎麼畫，換你沿著路畫！'); later(show, 500); wait();
    trace.t = { mark, st, get si() { return si; }, sh, lv: () => T.lv, fin: () => fin };
  }
  // 升級：自己做對連續 up 次；退級：要幫忙連續 down 次
  function step(o, self, up, down, max) { max = max || 3; if (self) { o.down = 0; if (++o.up >= up) { o.up = 0; if (o.lv < max) o.lv++; } } else { o.up = 0; if (++o.down >= down) { o.down = 0; if (o.lv > 1) o.lv--; } } }

  // ════ 4. 找一找：聽到什麼就點什麼（先直接告訴答案，再慢慢晚一點提示）════
  const W = [['🍎', '蘋果'], ['🐶', '狗'], ['🚗', '車子'], ['🥛', '牛奶'], ['🍌', '香蕉'], ['🐱', '貓'], ['👟', '鞋子'], ['🍚', '飯'], ['🐟', '魚'], ['👕', '衣服'], ['⚽', '球'], ['🍞', '麵包'], ['🎒', '書包'], ['🚌', '公車'], ['🥚', '蛋'], ['🧦', '襪子'], ['📖', '書'], ['🥄', '湯匙'], ['🚽', '馬桶'], ['☂️', '雨傘'], ['✏️', '鉛筆'], ['🧼', '肥皂'], ['👖', '褲子'], ['🪑', '椅子'], ['🔑', '鑰匙'], ['🪥', '牙刷'], ['🚪', '門'], ['🛏️', '床'], ['🏠', '家'], ['🏫', '學校'], ['👮', '警察'], ['🚻', '廁所']];
  // n＝幾個選項、ms＝多久以後提示、f＝p 圖／w 圖加字／t 只有字
  const FL = [null, { n: 1, ms: 0, f: 'p', t: '一張圖，直接點' }, { n: 2, ms: 0, f: 'p', t: '兩張圖，馬上提示' }, { n: 2, ms: 4000, f: 'p', t: '兩張圖，4 秒後才提示' }, { n: 3, ms: 5000, f: 'p', t: '三張圖，5 秒後才提示' }, { n: 3, ms: 6000, f: 'w', t: '三張圖加上字' }, { n: 2, ms: 6000, f: 't', t: '兩個字卡，只看字' }, { n: 3, ms: 7000, f: 't', t: '三個字卡，只看字' }];
  let fLast = -1;
  function find(n0) {
    cur = 'find'; clear(); const n = n0 || 0, F = S.find, L = FL[F.lv]; bar(5, n);
    let pool = F.act.filter(i => i !== fLast); const known = Object.keys(F.ok).map(Number).filter(i => F.ok[i] >= 3 && i !== fLast);
    const ans = known.length && Math.random() < 0.2 ? pick(known) : pick(pool); fLast = ans;
    const ops = shuf([ans].concat(shuf([...new Set(F.act.concat(known))].filter(i => i !== ans)).slice(0, L.n - 1)));
    const d = document.createElement('div'); d.className = 'scr';
    d.innerHTML = `<div class="ask">${dog('')}<span>${L.f === 't' ? W[ans][0] + ' 在哪裡？' : W[ans][1] + '在哪裡？'}</span></div><div class="opts">${ops.map(i => `<button class="opt ${L.f === 'w' ? 'w' : L.f === 't' ? 't' : ''}" data-i="${i}" aria-label="${W[i][1]}">${L.f === 't' ? W[i][1] : `<i>${W[i][0]}</i>${L.f === 'w' ? W[i][1] : ''}`}</button>`).join('')}</div>`;
    app.insertBefore(d, app.firstChild);
    const bs = [...d.querySelectorAll('.opt')], good = bs.find(b => +b.dataset.i === ans); let helped = false, busy = false, over = false;
    const hint = () => { if (over) return; helped = true; good.classList.add('hint'); };
    const q = W[ans][1] + '在哪裡？'; say(L.n === 1 ? '這是' + W[ans][1] + '，點一點！' : q); later(hint, L.ms);
    bs.forEach(b => tap(b, () => {
      if (busy || over) return;
      if (b !== good) {   // 不說「錯」：告訴他這是什麼，再把答案亮起來
        busy = true; snd.tap(); b.classList.add('dim'); say('這是' + W[+b.dataset.i][1] + '。' + W[ans][1] + '在這裡！', true); hint(); later(() => { busy = false; }, 1500); return;
      }
      over = true; bs.forEach(o => { o.classList.remove('hint'); o.classList.add(o === good ? 'yes' : 'dim'); }); snd.yes(); const r = good.getBoundingClientRect(); bits(r.left + r.width / 2, r.top + r.height / 2, 14);
      say(pick(['對了！', '好棒！', '找到了！']) + W[ans][1] + '！', true);
      const self = !helped; log('find', self);
      if (F.lv <= 2) { if (++F.up >= 3) { F.up = 0; F.down = 0; F.lv++; } }   // 前兩級本來就有提示，做完 3 題就往上
      else {
        step(F, self, 4, 3, FL.length - 1);
        if (self) F.ok[ans] = (F.ok[ans] || 0) + 1; else if (F.ok[ans]) F.ok[ans] = Math.max(0, F.ok[ans] - 1);
        const at = F.act.indexOf(ans); if (at >= 0 && F.ok[ans] >= 3 && F.next < W.length) F.act[at] = F.next++;   // 這個會了，換一個新的進來
      }
      save(); later(() => { n + 1 >= 5 ? reward() : find(n + 1); }, 1900);
    }));
    idle(() => { if (!over) { hint(); say(q); } }, 9000);
    find.t = { ans, good, bs, L };
  }

  // ════ 5. 字母鍵盤（v3.68.0）：聽字母、看圖，在可愛的大鍵盤上找到同一個鍵；點螢幕或按真的鍵盤都可以 ════
  // 老師 12-18：「對英文字母已經很不熟，要去找到鍵盤上相同的按鍵更有難度…全螢幕上面可愛的虛擬鍵盤，按下指定的按鍵…藉由發音與音效」
  // 和其他活動一樣：不說錯。按到別的鍵就唸出那個字母，答案的鍵亮起來帶著按。字母從食指的 F、J 開始，一個會了才換新的。
  const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const ABC = { A: ['🍎', 'apple'], B: ['🐻', 'bear'], C: ['🐱', 'cat'], D: ['🐶', 'dog'], E: ['🥚', 'egg'], F: ['🐟', 'fish'], G: ['🍇', 'grapes'], H: ['🎩', 'hat'], I: ['🍦', 'ice cream'], J: ['🧃', 'juice'], K: ['🪁', 'kite'], L: ['🦁', 'lion'], M: ['🐵', 'monkey'], N: ['👃', 'nose'], O: ['🍊', 'orange'], P: ['🐷', 'pig'], Q: ['👸', 'queen'], R: ['🐰', 'rabbit'], S: ['☀️', 'sun'], T: ['🐯', 'tiger'], U: ['☂️', 'umbrella'], V: ['🎻', 'violin'], W: ['⌚', 'watch'], X: ['🦊', 'fox'], Y: ['🪀', 'yo-yo'], Z: ['🦓', 'zebra'] };
  const ORD = 'FJDKSLAGHEIRUTYWOQPVMCNBXZ'.split('');   // 先學食指、中間那一排，再往上下
  // 手指顏色（和打字練習一樣的分區）：左小、左無名、左中、左食、右食、右中、右無名、右小
  const FING = ['#ff9eb5', '#ffc46b', '#fff06b', '#9be28a', '#8fd3ff', '#c6a8ff', '#ffb38a', '#a8e6cf'];
  const fing = c => { for (const r of ROWS) { const i = r.indexOf(c); if (i >= 0) return Math.min(7, i < 4 ? i : i < 6 ? (i === 4 ? 3 : 4) : i - 2); } return 0; };
  const PEN = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];   // 每個鍵自己的音：越右邊越高
  const KL = [null, { ms: 0, only: true, card: true, t: '只有答案的鍵亮，其他變淡' }, { ms: 0, card: true, t: '全部看得到，答案馬上亮' }, { ms: 3000, card: true, t: '3 秒後答案才亮' }, { ms: 6000, card: true, t: '6 秒後答案才亮' }, { ms: 7000, card: false, t: '只聽聲音、看圖（卡片沒有字母）' }];
  // 英文唸字母，中文說話，一句一句接著唸
  let lastSeq = null;
  function seq(list, keep) {
    if (!keep) { lastSeq = list; lastSay = ''; }
    list.forEach(x => { said.push(x[0]); if (said.length > 50) said.shift(); });
    if (!S.set.voice || !('speechSynthesis' in window)) return;
    try {
      const sy = window.speechSynthesis, vs = sy.getVoices(); sy.cancel();
      list.forEach(([t, en]) => {
        const u = new SpeechSynthesisUtterance(t); u.lang = en ? 'en-US' : 'zh-TW'; u.rate = en ? 0.75 : 0.85; u.pitch = 1.1;
        const v = vs.filter(x => en ? /^en[-_]US/i.test(x.lang) : /^zh[-_]TW/i.test(x.lang)); if (v.length) u.voice = v.find(x => /Google|Microsoft/.test(x.name)) || v[0];
        sy.speak(u);
      });
    } catch (e) { /* 忽略 */ }
  }
  const replay = () => (rep ? rep() : lastSeq && !lastSay ? seq(lastSeq, true) : say(lastSay, true));
  let kLast = '';
  function keys(n0) {
    cur = 'keys'; clear(); const n = n0 || 0, K = S.keys, L = KL[K.lv]; bar(5, n);
    const known = Object.keys(K.ok).filter(c => K.ok[c] >= 3 && c !== kLast), pool = K.act.filter(c => c !== kLast);
    const ans = known.length && Math.random() < 0.25 ? pick(known) : pick(pool.length ? pool : K.act); kLast = ans;
    const d = document.createElement('div'); d.className = 'scr kscr';
    d.innerHTML = `<div class="ask kask">${dog('')}<div class="kcard">${L.card ? `<b>${ans}</b><small>${ans.toLowerCase()}</small>` : '<b class="q">?</b>'}<i>${ABC[ans][0]}</i></div></div>
      <div class="kb${L.only ? ' only' : ''}">${ROWS.map((r, ri) => `<div class="kr" style="--o:${ri * 0.45}">${r.split('').map(c => `<button class="key" data-k="${c}" style="--c:${FING[fing(c)]}" aria-label="${c}">${c}${c === 'F' || c === 'J' ? '<u></u>' : ''}</button>`).join('')}</div>`).join('')}</div>`;
    app.insertBefore(d, app.firstChild);
    const kb = d.querySelector('.kb'), btn = c => kb.querySelector(`[data-k="${c}"]`), good = btn(ans); good.classList.add('ans');
    let helped = false, over = false, quiet = 0;
    const hint = () => { if (over) return; if (K.lv > 2) helped = true; good.classList.add('hint'); };
    const ask = [[ans, 1], [ans + ' 在哪裡？', 0]];
    seq(n === 0 && K.lv <= 2 ? [[ans, 1], ['找到 ' + ans + '，按一下！', 0]] : ask); later(hint, L.ms);
    const press = c => {
      if (over || !ROWS.join('').includes(c)) return;
      const b = btn(c), col = ROWS.find(r => r.includes(c)).indexOf(c); b.classList.remove('down'); void b.offsetWidth; b.classList.add('down');
      note(PEN[col], 0, 0.28, 'triangle', 0.12);
      if (c !== ans) {   // 不說錯：唸出按到的字母，答案亮起來
        if (performance.now() < quiet) return; quiet = performance.now() + 1300;
        if (K.lv > 2) helped = true; good.classList.add('hint'); seq([[c, 1], [ans + ' 在這裡！', 0]], true); return;
      }
      over = true; good.classList.remove('hint'); good.classList.add('yes'); kb.classList.add('done');
      const r = good.getBoundingClientRect(); bits(r.left + r.width / 2, r.top + r.height / 2, 16); flash(r.left + r.width / 2, r.top - r.height, ABC[ans][0]);
      later(snd.yes, 150); seq([[ans + '! ' + ABC[ans][1] + '!', 1], [pick(['好棒！', '對了！', '找到了！']), 0]], true);
      const self = !helped; log('keys', self);
      if (K.lv <= 2) { if (++K.up >= 3) { K.up = 0; K.down = 0; K.lv++; } }   // 前兩級本來就有提示，做完 3 題就往上
      else step(K, self, 4, 3, KL.length - 1);
      if (self || K.lv <= 2) K.ok[ans] = (K.ok[ans] || 0) + (self ? 1 : 0.5); else if (K.ok[ans]) K.ok[ans] = Math.max(0, K.ok[ans] - 1);
      const at = K.act.indexOf(ans); if (at >= 0 && K.ok[ans] >= 3 && K.next < ORD.length) K.act[at] = ORD[K.next++];   // 這個會了，換一個新的字母進來
      save(); later(() => { n + 1 >= 5 ? reward() : keys(n + 1); }, 2200);
    };
    kb.querySelectorAll('.key').forEach(b => tap(b, () => press(b.dataset.k)));
    onKey = k => { if (k && k.length === 1) press(k.toUpperCase()); };   // 真的鍵盤也可以按
    idle(() => { if (!over) { hint(); seq(ask, true); } }, 9000);
    keys.t = { ans, good, kb, L, press };
  }

  // ════ 6. 注音打字（v3.69.0）：模擬微軟注音，一步一步學（zhuyin.js）。5 題一輪換貼紙（和其他活動一樣；不碰學習小伙伴的星星）════
  let zyInst = null;
  function zy() {
    cur = 'zy'; clear();
    if (!window.PuppyZhuyin) return home();
    const d = document.createElement('div'); d.className = 'zyhost'; app.appendChild(d);
    zyInst = window.PuppyZhuyin.mount(d, { mode: 'park', store: 'puppy_park_zy', voice: () => S.set.voice, sfx: () => S.set.sfx, padLeft: 62,
      fit: () => (innerHeight - 24) / 12.6,
      onHome: () => { zyInst = null; home(); },
      onRound: (id, self, n) => { log('zy', self / n >= 0.7); zyInst = null; reward(); return 'host'; } });   // 和其他活動一樣，做完一輪就選貼紙
  }

  // ── 亂按也不怕：鍵盤、右鍵、捲動、上一頁都攔下來 ──
  let locked = false, adultOpen = false;
  function lock() {
    locked = true; const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    try { const p = f && f.call(el); if (p && p.then) p.then(() => { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => {}); }).catch(() => {}); } catch (e) { /* 不支援全螢幕（iPhone）也能玩 */ }
    try { if (!history.state || !history.state.park) { history.pushState({ park: 1 }, ''); } } catch (e) { /* 忽略 */ }
  }
  // 第一下沒有成功變全螢幕的話，下一次點畫面再試
  const canFs = !!document.documentElement.requestFullscreen;
  document.addEventListener('pointerup', () => { if (locked && canFs && !adultOpen && !document.fullscreenElement && cur !== 'start') lock(); });
  let keyT = 0;
  ['keydown', 'keyup', 'keypress'].forEach(k => window.addEventListener(k, e => {
    if (adultOpen) { if (/^F\d+$/.test(e.key)) e.preventDefault(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    if (cur === 'start') { if (k === 'keydown' && !e.repeat && !/^(Escape|Control|Alt|Shift|Meta|Tab)$/.test(e.key)) startGo(); return; }
    if (cur === 'zy' && zyInst) { if (k !== 'keypress') zyInst.key(e, k); return; }
    if (k === 'keydown' && !e.repeat && onKey && performance.now() - keyT > 250) { keyT = performance.now(); onKey(e.key); }
  }, true));
  ['contextmenu', 'dragstart', 'selectstart', 'gesturestart', 'auxclick'].forEach(k => document.addEventListener(k, e => e.preventDefault()));
  ['wheel', 'touchmove'].forEach(k => document.addEventListener(k, e => { if (!adultOpen) e.preventDefault(); }, { passive: false }));
  window.addEventListener('mousedown', e => { if (e.button > 2) e.preventDefault(); }); window.addEventListener('mouseup', e => { if (e.button > 2) e.preventDefault(); });
  window.addEventListener('popstate', () => { if (locked) try { history.pushState({ park: 1 }, ''); } catch (e) { /* 忽略 */ } });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && locked && !adultOpen) start(true); });
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (adultOpen) return; if (cur === 'trace') trace(tDone); }, 350); });

  // ── 離開（老師 12-17 指定）：先點左上角 ✕ → 右上角才出現 ✕ 和提示 → 關掉這個分頁，回到原本的汪汪小精靈 ──
  let xT = 0; const xShow = v => { $('#xB').hidden = $('#xTip').hidden = !v; clearTimeout(xT); if (v) xT = setTimeout(() => xShow(false), 8000); };
  $('#xA').addEventListener('click', () => { snd.tap(); xShow(true); });
  $('#xB').addEventListener('click', leave);
  $('#xSet').addEventListener('click', () => { xShow(false); gate(); });
  function leave() {
    locked = false; adultOpen = true; save();
    try { if (window.PuppyZySound) window.PuppyZySound.stop(); window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* 忽略 */ }
    try { if (window.opener && !window.opener.closed) window.opener.focus(); } catch (e) { /* 忽略 */ }
    window.close();
    setTimeout(() => location.replace('./index.html'), 400);   // 直接打開網址進來的，瀏覽器不准關分頁，就換回汪汪小精靈
  }
  function panel(h) { let p = $('.panel'); if (p) p.remove(); p = document.createElement('div'); p.className = 'panel'; p.innerHTML = '<div class="in">' + h + '</div>'; document.body.appendChild(p); adultOpen = true; return p; }
  function closePanel() { const p = $('.panel'); if (p) p.remove(); adultOpen = false; document.body.classList.toggle('calm', !!S.set.calm); if (locked && document.documentElement.requestFullscreen && !document.fullscreenElement) start(true); }
  function gate() {
    try { if (window.PuppyZySound) window.PuppyZySound.stop(); window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
    const a = 6 + Math.floor(Math.random() * 4), b = 5 + Math.floor(Math.random() * 5), r = shuf([a + b, a + b + 2, a + b - 3, a + b + 5]);
    const p = panel(`<h2>請大人回答</h2><p style="font-size:26px">${a} ＋ ${b} ＝ ？</p>${r.map(x => `<button data-v="${x}" style="font-size:24px">${x}</button>`).join('')}<p><button id="gx">回去玩</button></p>`);
    p.dataset.ans = a + b; const t = setTimeout(() => { if ($('#gx')) closePanel(); }, 15000);   // 沒回答就自己回到遊戲
    p.querySelectorAll('[data-v]').forEach(q => q.addEventListener('click', () => { clearTimeout(t); +q.dataset.v === a + b ? adult() : closePanel(); }));
    $('#gx').addEventListener('click', () => { clearTimeout(t); closePanel(); });
  }
  const KN = { bubble: '點泡泡', draw: '畫畫（畫好幾張）', color: '照小狗說的顏色畫', trace: '描一描', find: '找一找', keys: '字母鍵盤', zy: '注音打字（一輪）', bpm: '認識注音', shop: '小狗商店', seq: '一步一步做', cnt: '數一數', beat: '打節奏', kr: '韓語樂園（答對幾次）', ...LIFE.names };
  function adult() {
    const ds = Object.keys(S.log).sort().reverse().slice(0, 10), F = S.find, good = Object.keys(F.ok).filter(i => F.ok[i] >= 3).map(i => W[i][1]);
    const p = panel(`<h2>給大人看的</h2><p>紀錄只存在這台裝置，換電腦或電腦重開會還原的話就看不到。這裡不會加星星，也不會動到學習小伙伴的紀錄。</p>
      <p><button class="p" id="aBack">繼續玩</button><button id="aExit">離開，回學習小伙伴</button></p>
      <h3>目前程度</h3><table><tr><th>找一找</th><td>第 ${F.lv} 級／共 ${FL.length - 1} 級（${FL[F.lv].t}）</td></tr><tr><th>已經會的詞</th><td>${good.join('、') || '還沒有'}</td></tr><tr><th>正在學的詞</th><td>${F.act.map(i => W[i][1]).join('、')}</td></tr><tr><th>描一描</th><td>第 ${S.trace.lv} 級／共 3 級（${['', '畫得很寬鬆也算', '要畫得比較準', '要畫得很準'][S.trace.lv]}），下一個：${SH[S.trace.i % SH.length][0]}</td></tr><tr><th>字母鍵盤</th><td>第 ${S.keys.lv} 級／共 ${KL.length - 1} 級（${KL[S.keys.lv].t}）</td></tr><tr><th>已經會的字母</th><td>${Object.keys(S.keys.ok).filter(c => S.keys.ok[c] >= 3).sort().join(' ') || '還沒有'}</td></tr><tr><th>正在學的字母</th><td>${S.keys.act.join(' ')}</td></tr>${window.PuppyZhuyin ? window.PuppyZhuyin.summary('puppy_park_zy').map(r => `<tr><th>注音・${r[0]}</th><td>${r[1]}</td></tr>`).join('') : ''}</table>
      ${KR ? `<h3>韓語樂園</h3><p>去過：${Object.keys(KR.T.PL).filter(k => S.kr.n[k]).map(k => `${KR.T.PL[k][2]} ${S.kr.n[k]} 次`).join('、') || '還沒有'}<br>比較熟的韓語（${Object.keys(S.kr.ok).filter(k => S.kr.ok[k] >= 3).length} 個）：${Object.keys(S.kr.ok).filter(k => S.kr.ok[k] >= 3).join('、') || '還沒有'}<br>還在練習：${Object.keys(S.kr.ok).filter(k => S.kr.ok[k] < 3).join('、') || '還沒有'}<br>說話方式：${[['zh', '中文帶路（建議）'], ['mix', '韓語為主，旁邊有中文'], ['ko', '全部韓語']].map(x => `<button data-kg="${x[0]}"${(S.kr.g || 'zh') === x[0] ? ' class="p"' : ''}>${x[1]}</button>`).join('')}</p>` : ''}
      <h3>最近 10 天（自己做對／看提示做對）</h3><table><tr><th>活動</th>${ds.map(d => `<th>${d.slice(5)}</th>`).join('')}</tr>${Object.keys(KN).filter(k => ds.some(d => S.log[d][k])).map(k => `<tr><td>${KN[k]}</td>${ds.map(d => { const r = S.log[d][k]; return `<td>${r ? (!['bubble', 'draw', 'color', 'move', 'want', 'emv'].includes(k) ? r[0] + '／' + r[1] : r[0] + r[1]) : ''}</td>`; }).join('')}</tr>`).join('') || '<tr><td>還沒有紀錄</td></tr>'}</table>
      <h3>設定</h3><p>${[['voice', '說話'], ['sfx', '音效'], ['calm', '動畫慢一點、少一點'], ['mic', '認識注音：錄音放給自己聽']].map(s => `<button data-s="${s[0]}">${s[1]}：${S.set[s[0]] ? '開' : '關'}</button>`).join('')}</p><p><button id="aLess">找一找降一級</button><button id="aMore">找一找升一級</button><button id="kLess">字母鍵盤降一級</button><button id="kMore">字母鍵盤升一級</button></p>${MORE.levels.map(v => `<p><b>${v[1]}</b>：${v[2]()} <button data-lv="${v[0]}" data-d="-1">降一級</button><button data-lv="${v[0]}" data-d="1">升一級</button></p>`).join('')}${LIFE.enInfo ? `<p>已經會的英文單字：${LIFE.enInfo()[0]}　正在學：${LIFE.enInfo()[1]}<br>已經會的字母開頭：${LIFE.enInfo()[2]}　正在學：${LIFE.enInfo()[3]}</p>` : ''}${MORE.bpmInfo ? `<p>已經會的注音：${MORE.bpmInfo()[0]}　正在學：${MORE.bpmInfo()[1]}</p>` : ''}<p><small>錄音預設是關的。打開後，瀏覽器會問可不可以用麥克風，請大人按「允許」。聲音只放給學生自己聽，不會存檔，也不會傳出去。</small></p><p><button id="aNew">換一位學生（全部重新開始）</button></p>`);
    p.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { S.set[b.dataset.s] = !S.set[b.dataset.s]; save(); adult(); }));
    p.querySelectorAll('[data-kg]').forEach(b => b.addEventListener('click', () => { S.kr.g = b.dataset.kg; save(); adult(); }));
    $('#aBack').addEventListener('click', () => { const fs = document.fullscreenElement || !document.documentElement.requestFullscreen; closePanel(); if (fs) home(); });
    $('#aExit').addEventListener('click', leave);
    const lv = k => () => { F.lv = Math.max(1, Math.min(FL.length - 1, F.lv + k)); F.up = F.down = 0; save(); adult(); };
    const kl = k => () => { const K = S.keys; K.lv = Math.max(1, Math.min(KL.length - 1, K.lv + k)); K.up = K.down = 0; save(); adult(); };
    p.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => { const v = MORE.levels.find(x => x[0] === b.dataset.lv), o = S[v[0]]; o.lv = Math.max(1, Math.min(v[3], o.lv + +b.dataset.d)); o.up = o.down = 0; save(); adult(); }));
    $('#kLess').addEventListener('click', kl(-1)); $('#kMore').addEventListener('click', kl(1));
    $('#aLess').addEventListener('click', lv(-1)); $('#aMore').addEventListener('click', lv(1));
    let sure = false; $('#aNew').addEventListener('click', e => { if (!sure) { sure = true; e.target.textContent = '貼紙、圖和紀錄都會清掉，再按一次確定'; return; } const set = S.set; S = BASE(); S.set = set; save(); try { localStorage.removeItem('puppy_park_zy'); } catch (e2) { /* 忽略 */ } adult(); });
  }
  if (/[?&]apptest=1/.test(location.search)) window.PARK = { NUM, get S() { return S; }, set S(v) { S = v; }, BASE, home, play, start, reward, wall, egg, peek, find, trace, draw, gate, adult, said, SH, W, FL, step, save, cur: () => cur, STK, dense, keys, KL, ABC, ORD, zy, mix, PAL, SETS, rel, setTh, theme, MORE, LIFE, KR, TABS, GAMES, get zyInst() { return zyInst; } };
  // v3.164.0：有新版時（update.js）：只在開始畫面和首頁提醒，停一下沒動就自己換；玩到一半不打擾
  if (window.PuppyUpdate) window.PuppyUpdate.host({ exam: () => cur !== 'start' && cur !== 'home', busy: () => false, auto: idle => idle > 30000, text: '按橘色的按鈕，就有新的可以玩！' });
  start();
})();
