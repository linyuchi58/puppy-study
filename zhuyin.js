// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》注音打字小教室（v3.69.0）
// 老師 12-18：「針對微軟注音的基本輸入…讓弱勢孩子慢慢學會的訓練過程…shift切換、滑鼠模擬點擊中英切換、esc清除全部錯誤輸入注音、
//   倒退鍵清除前一次輸入、體認按enter確認已完成選字的國字的重要性、向下鍵選字…注音位置的認識熟練、如何找到正確的注音並選字」
//   討論後：「兩邊都放入口／Windows 11／孩子可能不會拼／選字用 ↓、切中英用 Shift／先用一、二年級的常用字和詞／用玻、坡、摸、佛代替唸」
// 做法：網頁裡做一個「假的微軟注音」（虛線底線、候選字視窗、右下角中／英），用真的鍵盤或點螢幕上的鍵練習。
//   不說錯：按錯就唸出按到的是什麼，下一步該按的鍵亮起來（含「按倒退鍵」「按 Esc」）。提示慢慢變少，等級自動升降。
// 入口：小狗樂園（沒有星星，5 題換貼紙）、打字練習（七成以上自己做對才有星星）。
// 和外面的接點：window.PuppyZhuyin.mount(元素, 設定) → { destroy, key(e, 'keydown'|'keyup') }
(function () {
  'use strict';
  const D = window.PUPPY_ZY || { CH: {}, W: {}, WA: {}, S: [], C: {} };
  const pick = a => a[Math.floor(Math.random() * a.length)], shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ── 大千鍵盤：一直排就是注音歌的順序（ㄅㄆㄇㄈ、ㄉㄊㄋㄌ…）──
  const COLS = [['Digit1', 'KeyQ', 'KeyA', 'KeyZ'], ['Digit2', 'KeyW', 'KeyS', 'KeyX'], ['Digit3', 'KeyE', 'KeyD', 'KeyC'], ['Digit4', 'KeyR', 'KeyF', 'KeyV'], ['Digit5', 'KeyT', 'KeyG', 'KeyB'], ['Digit6', 'KeyY', 'KeyH', 'KeyN'], ['Digit7', 'KeyU', 'KeyJ', 'KeyM'], ['Digit8', 'KeyI', 'KeyK', 'Comma'], ['Digit9', 'KeyO', 'KeyL', 'Period'], ['Digit0', 'KeyP', 'Semicolon', 'Slash'], ['Minus']];
  const SYMS = ['ㄅㄆㄇㄈ', 'ㄉㄊㄋㄌ', 'ˇㄍㄎㄏ', 'ˋㄐㄑㄒ', 'ㄓㄔㄕㄖ', 'ˊㄗㄘㄙ', '˙ㄧㄨㄩ', 'ㄚㄛㄜㄝ', 'ㄞㄟㄠㄡ', 'ㄢㄣㄤㄥ', 'ㄦ'];
  const SYM = {}, CODE = {}, COLOF = {};
  COLS.forEach((c, i) => c.forEach((k, j) => { SYM[k] = SYMS[i][j]; CODE[SYMS[i][j]] = k; COLOF[k] = i; }));
  CODE[''] = 'Space';   // 一聲沒有符號，按空白鍵
  const LET = k => k.startsWith('Key') ? k.slice(3) : k.startsWith('Digit') ? k.slice(5) : ({ Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Minus: '-' })[k] || '';
  const INIT = 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ', MED = 'ㄧㄨㄩ', TONE = 'ˊˇˋ˙';
  const slot = s => INIT.includes(s) ? 0 : MED.includes(s) ? 1 : 2;
  const isTone = k => k === 'Space' || (SYM[k] && TONE.includes(SYM[k]));
  const toneOf = z => TONE.includes(z.slice(-1)) ? z.slice(-1) : '';
  const bodyOf = z => TONE.includes(z.slice(-1)) ? z.slice(0, -1) : z;
  const slotsOf = z => { const r = ['', '', '']; for (const s of bodyOf(z)) r[slot(s)] = s; return r; };
  // 電腦語音不太會唸單獨的注音，用一個字代替（老師同意）
  // v3.97.0：單獨的注音寫成「#ㄅ」，由 zh_sound.js 播教育部真人發音（以前用「玻、坡」代替，聽起來怪怪的）
  const PX = {}; 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ'.split('').forEach(c => { PX[c] = '#' + c; });
  const TN = { '': '一聲', 'ˊ': '二聲', 'ˇ': '三聲', 'ˋ': '四聲', '˙': '輕聲' };
  const TMARK = { '': '', 'ˊ': 'ˊ', 'ˇ': 'ˇ', 'ˋ': 'ˋ', '˙': '˙' };
  const ORD = SYMS.slice(0, 2).join('') + 'ㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';   // 照注音歌
  const COLOR = ['#ff9eb5', '#ffc46b', '#fff06b', '#9be28a', '#8fd3ff', '#c6a8ff', '#ffb38a', '#a8e6cf', '#f7b2e6', '#b8d8ff', '#ffd6a5'];

  // ── 字詞資料 ──
  const C = D.C;   // 音節 → 候選字（常用的在前面）
  const CHS = Object.keys(D.CH);   // 一、二年級常用字（讀音清楚的）
  const TOP = CHS.filter(c => C[D.CH[c]] && C[D.CH[c]][0] === c);   // 打出來就是它，不用選字
  const SELECT = CHS.filter(c => { const l = C[D.CH[c]]; return l && l[0] !== c && l.indexOf(c) > 0 && l.indexOf(c) < 6; });   // 要按 ↓ 選字
  const WORDS = Object.keys(D.W);
  const PH = [];   // 詞庫：打出這串注音，就自動變成這個詞（微軟注音會改掉前面的字）
  WORDS.forEach(w => { PH.push([D.W[w], w]); (D.WA[w] || []).forEach(a => PH.push([a, w])); });
  const ctxWord = c => WORDS.find(w => w.includes(c) && w.length === 2);

  // ════════════════════════════════════════════════════════════════════
  //  假的微軟注音
  // ════════════════════════════════════════════════════════════════════
  function newIme() { return { mode: 'zh', caps: false, note: '', comp: [], cur: 0, buf: ['', '', ''], ord: [], cand: null }; }
  const bufTxt = E => E.buf.join('');
  function convert(E) {
    const n = E.comp.length; let i = 0;
    while (i < n) {
      let hit = 0;
      for (const L of [3, 2]) {
        if (i + L > n || E.comp.slice(i, i + L).some(x => x.fix)) continue;
        const zs = E.comp.slice(i, i + L).map(x => x.z), m = PH.find(p => p[0].length === L && p[0].every((z, k) => z === zs[k]));
        if (m) { for (let k = 0; k < L; k++) E.comp[i + k].c = m[1][k]; hit = L; break; }
      }
      if (hit) { i += hit; continue; }
      if (!E.comp[i].fix) E.comp[i].c = C[E.comp[i].z][0];
      i++;
    }
  }
  const candPos = E => E.cur < E.comp.length ? E.cur : E.comp.length - 1;
  // 按一個鍵：回傳發生了什麼（sym／syl／bad／commit／bs／esc／cand／pick／move／toggle／caps／en／noop）
  function press(E, k, key, shift) {
    if (k === 'Shift' || k === 'IME') { if (E.mode === 'zh') { commit(E); E.mode = 'en'; } else E.mode = 'zh'; return 'toggle'; }
    if (k === 'CapsLock') { E.caps = !E.caps; return 'caps'; }
    if (E.mode === 'en' || E.caps) {   // 英文：直接打進去
      if (k === 'Backspace') { if (!E.note) return 'noop'; E.note = E.note.slice(0, -1); return 'bs'; }
      if (k === 'Space') { E.note += ' '; return 'en'; }
      if (k.startsWith('Key')) { const up = E.caps !== !!shift; E.note += up ? LET(k) : LET(k).toLowerCase(); return 'en'; }
      if (SYM[k]) { E.note += key && key.length === 1 ? key : LET(k); return 'en'; }
      return 'noop';
    }
    if (E.cand) {   // 候選字視窗開著
      const L = E.cand.list;
      if (k.startsWith('Digit') && +LET(k) >= 1 && +LET(k) <= L.length) { choose(E, L[+LET(k) - 1]); return 'pick'; }
      if (k === 'ArrowDown') { E.cand.hi = (E.cand.hi + 1) % L.length; return 'move'; }
      if (k === 'ArrowUp') { E.cand.hi = (E.cand.hi + L.length - 1) % L.length; return 'move'; }
      if (k === 'Enter' || k === 'Space') { choose(E, L[E.cand.hi]); return 'pick'; }
      if (k === 'Escape') { E.cand = null; return 'esc'; }
      return 'noop';
    }
    if (SYM[k] && !isTone(k)) { const s = SYM[k], i = slot(s); E.buf[i] = s; E.ord = E.ord.filter(x => x !== i).concat(i); return 'sym'; }
    if (isTone(k)) {
      if (!bufTxt(E)) return 'noop';
      const z = bufTxt(E) + (k === 'Space' ? '' : SYM[k]);
      if (!C[z]) return 'bad';
      E.comp.splice(E.cur, 0, { z, c: C[z][0], fix: false }); E.cur++; E.buf = ['', '', '']; E.ord = []; convert(E); return 'syl';
    }
    if (k === 'Enter') { if (bufTxt(E) || !E.comp.length) return 'noop'; commit(E); return 'commit'; }
    if (k === 'Backspace') {
      if (bufTxt(E)) { E.buf[E.ord.pop()] = ''; return 'bs'; }
      if (E.comp.length) { if (!E.cur) return 'noop'; E.comp.splice(E.cur - 1, 1); E.cur--; convert(E); return 'bs'; }
      if (E.note) { E.note = E.note.slice(0, -1); return 'bs'; }
      return 'noop';
    }
    if (k === 'Escape') { if (!bufTxt(E) && !E.comp.length) return 'noop'; E.buf = ['', '', '']; E.ord = []; E.comp = []; E.cur = 0; return 'esc'; }
    if (k === 'ArrowDown') {
      if (bufTxt(E) || !E.comp.length) return 'noop';
      const p = candPos(E), z = E.comp[p].z; E.cand = { p, list: C[z].slice(0, 9), hi: Math.max(0, C[z].indexOf(E.comp[p].c)) }; return 'cand';
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (bufTxt(E) || !E.comp.length) return 'noop'; E.cur = Math.max(0, Math.min(E.comp.length, E.cur + (k === 'ArrowLeft' ? -1 : 1))); return 'move'; }
    return 'noop';
  }
  function choose(E, c) { const x = E.comp[E.cand.p]; x.c = c; x.fix = true; E.cand = null; }
  function commit(E) { E.note += E.comp.map(x => x.c).join(''); E.comp = []; E.cur = 0; E.buf = ['', '', '']; E.ord = []; E.cand = null; }

  // ── 下一步該按哪個鍵（提示、判斷有沒有按錯都靠它）──
  // G＝{ t: 要打的字, acc: 每個字可以接受的注音 [[...],...], mouse: 用滑鼠點中英 }
  function plan(E, G) {
    if (E.caps) return 'CapsLock';
    if (E.mode === 'en') return G.mouse ? 'IME' : 'Shift';
    const T = G.t;
    if (!T.startsWith(E.note)) return 'Backspace';
    const off = E.note.length, R = T.slice(off), ok = (k, z) => k < R.length && G.acc[off + k].includes(z);
    if (E.cand) { const i = E.cand.list.indexOf(R[E.cand.p]); return i >= 0 ? 'Digit' + (i + 1) : 'Escape'; }
    const bad = E.comp.findIndex((x, k) => !ok(k, x.z));
    if (bad >= 0) {
      if (bufTxt(E)) return 'Backspace';
      if (E.comp.length >= 2 && E.comp.every((x, k) => !ok(k, x.z))) return 'Escape';   // 全部都錯才用 Esc（老師 12-18：不需要的時候不要一直說 Esc）
      return E.cur < E.comp.length ? 'ArrowRight' : 'Backspace';
    }
    const n = E.comp.length;
    if (bufTxt(E)) {
      if (n >= R.length) return 'Backspace';
      const fit = G.acc[off + n].find(z => slotsOf(z).every((s, i) => !E.buf[i] || E.buf[i] === s));
      if (!fit) return 'Backspace';
      if (E.cur < n) return 'ArrowRight';
      const sl = slotsOf(fit), miss = sl.findIndex((s, i) => s && !E.buf[i]);
      return miss >= 0 ? CODE[sl[miss]] : CODE[toneOf(fit)];
    }
    if (n < R.length) { if (E.cur < n) return 'ArrowRight'; const z = G.acc[off + n][0]; return CODE[slotsOf(z).find(s => s)]; }
    const w = E.comp.findIndex((x, k) => x.c !== R[k]);
    if (w >= 0) { const p = candPos(E); if (p === w) return 'ArrowDown'; return w === n - 1 ? 'ArrowRight' : (E.cur > w ? 'ArrowLeft' : 'ArrowRight'); }
    return n ? 'Enter' : null;
  }
  const FIX = ['Backspace', 'Escape', 'Shift', 'IME', 'CapsLock'];
  function goalOf(t) {   // 一串字 → 每個字可以接受的注音
    const acc = [];
    if (D.W[t]) { D.W[t].forEach((z, k) => acc.push([z].concat((D.WA[t] || []).map(a => a[k]).filter(z2 => z2 !== z)))); return { t, acc }; }
    const s = D.S.find(x => x[0] === t);
    if (s) {   // 句子：裡面的詞可以用別的讀法
      s[1].forEach(z => acc.push([z]));
      WORDS.forEach(w => { let i = t.indexOf(w); while (i >= 0) { (D.WA[w] || []).forEach(a => a.forEach((z, k) => { if (!acc[i + k].includes(z)) acc[i + k].push(z); })); i = t.indexOf(w, i + 1); } });
      return { t, acc };
    }
    for (const c of t) acc.push([D.CH[c]]);
    return { t, acc };
  }

  // ════════════════════════════════════════════════════════════════════
  //  關卡
  // ════════════════════════════════════════════════════════════════════
  // ms＝多久以後才提示（0＝馬上）、inert＝按錯的鍵不會動（只唸出來）、show＝題目卡顯示注音
  const ST = [
    { id: 'z1', ico: 'ㄅ', name: '注音在哪裡', sub: '照注音歌一排一排找', kind: 'key',
      L: [null, { ms: 0, only: true, t: '只有答案的鍵亮' }, { ms: 0, t: '答案馬上亮' }, { ms: 3000, t: '3 秒後提示' }, { ms: 6000, t: '6 秒後提示' }, { ms: 7000, hide: true, t: '只聽聲音' }] },
    { id: 'z2', ico: '🎵', name: '聲調鍵', sub: '一聲按空白鍵', kind: 'ime', auto: true,
      L: [null, { ms: 0, inert: true, show: true, t: '帶著按' }, { ms: 0, show: true, t: '答案馬上亮' }, { ms: 3000, show: true, t: '3 秒後提示' }, { ms: 6000, show: true, t: '6 秒後提示' }, { ms: 7000, show: true, noTone: true, t: '不寫聲調，用聽的' }] },
    { id: 'z3', ico: '👂', name: '聽聲音選注音', sub: '還不會拼也可以', kind: 'pick',
      L: [null, { ms: 0, n: 2, t: '兩個選一個，馬上提示' }, { ms: 4000, n: 2, t: '兩個選一個' }, { ms: 5000, n: 3, t: '三個選一個' }, { ms: 7000, n: 3, near: true, t: '三個很像的選一個' }] },
    { id: 'z4', ico: '✍️', name: '打一個字', sub: '拼出注音，字就出來', kind: 'ime', auto: true,
      L: [null, { ms: 0, inert: true, show: true, t: '一個鍵一個鍵帶著按' }, { ms: 0, show: true, t: '看注音，答案馬上亮' }, { ms: 4000, show: true, t: '看注音，4 秒後提示' }, { ms: 6000, show: false, t: '只看字、聽聲音' }, { ms: 8000, show: false, t: '只看字，8 秒後提示' }] },
    { id: 'z5', ico: '⏎', name: '按 Enter 才算數', sub: '虛線的字還沒放進去', kind: 'ime', demo: true,
      L: [null, { ms: 0, inert: true, show: true, pre: true, t: '小狗打好了，只要按 Enter' }, { ms: 0, show: true, t: '自己打，再按 Enter' }, { ms: 4000, show: true, t: '4 秒後提示' }, { ms: 6000, show: false, t: '只看字' }] },
    { id: 'z6', ico: '⌫', name: '倒退鍵和 Esc', sub: '打錯了怎麼擦', kind: 'ime', fix: true,
      L: [null, { ms: 0, inert: true, show: true, tell: true, t: '告訴你按哪個鍵' }, { ms: 0, show: true, tell: true, t: '答案馬上亮' }, { ms: 3000, show: true, t: '自己想，3 秒後提示' }, { ms: 6000, show: true, t: '6 秒後提示' }] },
    { id: 'z7', ico: '⬇️', name: '↓ 選字', sub: '同音的字要自己挑', kind: 'ime', sel: true,
      L: [null, { ms: 0, inert: true, show: true, t: '帶著按' }, { ms: 0, show: true, t: '答案馬上亮' }, { ms: 4000, show: true, t: '4 秒後提示' }, { ms: 7000, show: true, t: '7 秒後提示' }] },
    { id: 'z8', ico: '中', name: '中英切換', sub: '變英文了怎麼辦', kind: 'ime', sw: true,
      L: [null, { ms: 0, show: true, en: 'shift', t: '按 Shift 換回中文' }, { ms: 0, show: true, en: 'mouse', t: '用滑鼠點右下角的中／英' }, { ms: 3000, show: true, en: 'oops', t: '打到一半不小心換成英文' }, { ms: 3000, show: true, en: 'caps', t: '大寫鎖定開著' }, { ms: 6000, show: true, en: 'mix', t: '自己判斷' }] },
    { id: 'z9', ico: '詞', name: '打一個詞', sub: '前面的字會自己變對', kind: 'ime', word: true,
      L: [null, { ms: 0, show: true, t: '看注音，答案馬上亮' }, { ms: 4000, show: true, t: '看注音，4 秒後提示' }, { ms: 6000, show: false, t: '只看字、聽聲音' }] },
    { id: 'z10', ico: '📝', name: '打一句話', sub: '一句話打完再按 Enter', kind: 'ime', sent: true, n: 3,
      L: [null, { ms: 5000, show: true, t: '看注音' }, { ms: 8000, show: false, t: '只看字' }] },
    { id: 'z11', ico: '💻', name: '到真的電腦上打', sub: '在記事本打一次', kind: 'real', app: true, L: [null, { t: '照著步驟做' }] }
  ];

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  const CSS = `
.zy{position:relative;margin:0 auto;font-family:"Microsoft JhengHei UI","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;font-weight:800;color:#4a3826;-webkit-user-select:none;user-select:none}
.zy *,.zy{box-sizing:border-box}
.zy button{font:inherit;color:inherit;border:0;cursor:pointer;touch-action:manipulation}
.zy-top{display:flex;align-items:center;gap:calc(var(--u)*.2);min-height:calc(var(--u)*1);margin-bottom:calc(var(--u)*.15)}
.zy-ib{min-width:calc(var(--u)*.95);height:calc(var(--u)*.95);border-radius:calc(var(--u)*.25);background:#fff;box-shadow:0 3px 0 rgba(90,60,30,.2);font-size:calc(var(--u)*.5);padding:0 calc(var(--u)*.2)}
.zy-dots{flex:1;display:flex;justify-content:center;gap:calc(var(--u)*.15)}.zy-dots b{width:calc(var(--u)*.42);height:calc(var(--u)*.42);border-radius:50%;background:rgba(255,255,255,.8);border:3px solid #fff;font-size:calc(var(--u)*.26);display:grid;place-items:center}.zy-dots b.on{background:#ffcf3f}
.zy-title{font-size:calc(var(--u)*.5)}
.zy-task{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*.35);background:#fff;border-radius:calc(var(--u)*.35);padding:calc(var(--u)*.15) calc(var(--u)*.4);box-shadow:0 4px 0 rgba(90,60,30,.15);margin:0 auto calc(var(--u)*.2);max-width:max-content}
.zy-task .dg{font-size:calc(var(--u)*1.05);line-height:1}
.zy-big{font-size:calc(var(--u)*1.25);line-height:1.1;color:#1d4f91}.zy-zy{display:flex;gap:2px;align-items:center;white-space:nowrap;font-size:calc(var(--u)*.75);color:#c0392b}.zy-zy small{font-size:calc(var(--u)*.4);color:#7a6a5a;margin-left:4px}
.zy-zy.dim{opacity:.18}.zy-msg{font-size:calc(var(--u)*.36);max-width:calc(var(--u)*7.5);line-height:1.35}
.zy-note{position:relative;background:#fffdf6;border:3px solid #ead9bf;border-radius:calc(var(--u)*.25);min-height:calc(var(--u)*1.15);padding:calc(var(--u)*.12) calc(var(--u)*.3);font-size:calc(var(--u)*.72);display:flex;align-items:center;flex-wrap:wrap;margin:0 auto calc(var(--u)*.25);max-width:calc(var(--u)*13)}
.zy-note .lb{font-size:calc(var(--u)*.3);color:#a08c76;margin-right:calc(var(--u)*.25)}
.zy-note .cm{position:relative;border-bottom:3px dotted #2b7de0;margin:0 1px}.zy-note .cm.at{background:#dbeaff;border-radius:4px}
.zy-note .bf{color:#c0392b;border-bottom:3px dotted #c0392b;min-width:.4em}.zy-note .caret{display:inline-block;width:3px;height:1em;background:#2b7de0;animation:zyb 1s steps(1) infinite;vertical-align:middle}
.zy-note.shake{animation:zysh .35s}.zy-note .gone{animation:zygone 1.2s forwards}
.zy-cand{position:absolute;z-index:5;background:#fff;border:2px solid #9aa5b1;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.2);padding:4px;font-size:calc(var(--u)*.5);min-width:calc(var(--u)*2.2)}
.zy-cand div{display:flex;gap:10px;padding:1px 8px;border-radius:6px}.zy-cand div i{font-style:normal;color:#7a8794;font-size:.7em;align-self:center}.zy-cand div.hi{background:#cfe3ff}.zy-cand div.want{outline:3px solid #ff6d00}
.zy-kb{position:relative;background:#fff8ea;border-radius:calc(var(--u)*.3);padding:calc(var(--u)*.15);box-shadow:0 5px 0 rgba(90,60,30,.2);width:max-content;margin:0 auto}
.zy-row{display:flex;gap:calc(var(--u)*.08);margin-bottom:calc(var(--u)*.08)}
.zy-k{position:relative;width:calc(var(--u)*var(--w,1));height:calc(var(--u)*1);border-radius:calc(var(--u)*.16);background:var(--c,#eceff1);box-shadow:0 3px 0 rgba(90,60,30,.25);border:3px solid #fff;padding:0;display:grid;place-items:center;font-size:calc(var(--u)*.52);line-height:1;transition:opacity .25s}
.zy-k small{position:absolute;left:4px;top:2px;font-size:calc(var(--u)*.2);color:#6d5c50}.zy-k.fn{font-size:calc(var(--u)*.26);background:#e3e7ea}.zy-k.tone{color:#b71c1c}
.zy-k.dn{animation:zydn .22s}.zy-k.hint{border-color:#ff6d00;box-shadow:0 0 0 4px #ffcf3f,0 3px 0 rgba(90,60,30,.25);animation:zybr 1s ease-in-out infinite;z-index:2}.zy-k.col{box-shadow:0 0 0 3px rgba(255,160,0,.45)}
.zy-kb.only .zy-k:not(.ans){opacity:.25}
.zy-bar{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:calc(var(--u)*.12) auto 0;background:#202a33;color:#fff;border-radius:8px;padding:3px 10px;font-size:calc(var(--u)*.26);font-weight:600;width:max-content}
.zy-ime{min-width:calc(var(--u)*.62);height:calc(var(--u)*.55);border-radius:6px!important;background:#33414d!important;color:#fff!important;font-size:calc(var(--u)*.36)!important;font-weight:900!important}.zy-ime.hint{outline:4px solid #ffcf3f;animation:zybr 1s ease-in-out infinite}
.zy-menu{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--u)*3.3),1fr));gap:calc(var(--u)*.25)}
.zy-st{background:#fff;border-radius:calc(var(--u)*.3);box-shadow:0 4px 0 rgba(90,60,30,.2);padding:calc(var(--u)*.2);display:flex;flex-direction:column;align-items:center;gap:4px;border-bottom:6px solid var(--c)}
.zy-st i{font-style:normal;font-size:calc(var(--u)*.9);line-height:1.1}.zy-st b{font-size:calc(var(--u)*.4)}.zy-st small{font-size:calc(var(--u)*.24);color:#7a6a5a}.zy-st em{font-style:normal;font-size:calc(var(--u)*.24);color:#2e7d32}
.zy-opts{display:flex;justify-content:center;gap:calc(var(--u)*.4);flex-wrap:wrap;margin-top:calc(var(--u)*.3)}
.zy-opt{background:#fff;border-radius:calc(var(--u)*.3)!important;box-shadow:0 5px 0 rgba(90,60,30,.2);border:5px solid #fff!important;padding:calc(var(--u)*.25) calc(var(--u)*.5)!important;font-size:calc(var(--u)*1)!important;color:#c0392b!important;min-width:calc(var(--u)*2.6)}
.zy-opt.hint{border-color:#ff6d00!important;animation:zybr 1s ease-in-out infinite}.zy-opt.dim{opacity:.35}.zy-opt.yes{border-color:#4caf50!important}
.zy-real{background:#fff;border-radius:16px;padding:16px 20px;font-size:calc(var(--u)*.34);line-height:1.6;max-width:calc(var(--u)*12);margin:0 auto}.zy-real label{display:flex;gap:10px;align-items:flex-start;margin:8px 0}.zy-real input{width:26px;height:26px;flex:none;margin-top:4px}
.zy-res{text-align:center;background:#fff;border-radius:18px;padding:20px;max-width:560px;margin:10px auto;font-size:calc(var(--u)*.38)}.zy-res .btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}.zy-res .btns button{background:#ffcf3f;border-radius:12px;padding:10px 18px;box-shadow:0 3px 0 rgba(90,60,30,.25)}
.zy-bit{position:fixed;width:12px;height:12px;border-radius:50%;pointer-events:none;z-index:90;animation:zybit .7s ease-out forwards}
@keyframes zyb{50%{opacity:0}}@keyframes zysh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}@keyframes zydn{40%{transform:translateY(3px) scale(.93)}}@keyframes zybr{50%{transform:scale(1.07)}}
@keyframes zygone{to{opacity:0;transform:translateY(-40px) rotate(-12deg)}}@keyframes zybit{to{transform:translate(var(--x),var(--y)) scale(.3);opacity:0}}
`;
  // 鍵盤：14 格寬
  const KB = [
    [['Escape', 1, 'Esc'], ...COLS.slice(0, 10).map(c => [c[0], 1]), ['Minus', 1], ['Backspace', 2, '⌫ 倒退']],
    [['Tab', 1.5, '', 1], ...COLS.slice(0, 10).map(c => [c[1], 1]), ['_', 2.5, '', 1]],
    [['CapsLock', 1.8, 'Caps<br>Lock'], ...COLS.slice(0, 10).map(c => [c[2], 1]), ['Enter', 2.2, 'Enter ⏎']],
    [['Shift', 2.3, '⇧ Shift'], ...COLS.slice(0, 10).map(c => [c[3], 1]), ['Shift', 1.7, '⇧ Shift']],
    [['_', 3.6, '', 1], ['Space', 5.4, '空白鍵（一聲）'], ['_', .4, '', 1], ['ArrowLeft', 1, '←'], ['ArrowUp', 1, '↑'], ['ArrowDown', 1, '↓'], ['ArrowRight', 1, '→']]
  ];
  function kbHtml() {
    return `<div class="zy-kb">${KB.map(r => `<div class="zy-row">${r.map(([k, w, lab, blank]) => blank ? `<span style="width:calc(var(--u)*${w})"></span>`
      : SYM[k] ? `<button class="zy-k${TONE.includes(SYM[k]) ? ' tone' : ''}" data-k="${k}" style="--w:${w};--c:${COLOR[COLOF[k]]}"><small>${LET(k)}</small>${SYM[k]}</button>`
      : `<button class="zy-k fn" data-k="${k}" style="--w:${w}">${lab}</button>`).join('')}</div>`).join('')}</div>`;
  }

  const NEAR = [['ㄅ', 'ㄆ'], ['ㄅ', 'ㄉ'], ['ㄇ', 'ㄋ'], ['ㄉ', 'ㄊ'], ['ㄍ', 'ㄎ'], ['ㄐ', 'ㄑ'], ['ㄓ', 'ㄗ'], ['ㄔ', 'ㄘ'], ['ㄕ', 'ㄙ'], ['ㄢ', 'ㄤ'], ['ㄣ', 'ㄥ'], ['ㄛ', 'ㄜ'], ['ㄨ', 'ㄩ'], ['ㄞ', 'ㄟ'], ['ㄠ', 'ㄡ'], ['ㄌ', 'ㄋ'], ['ㄈ', 'ㄏ']];
  // 錯的選項要和答案很像（老師 12-18）：只換最上面的注音（聲母）或最下面的注音（韻母）；
  //   前面的等級換成長得不一樣的，後面的等級換成很像的（ㄅ／ㄉ、ㄢ／ㄤ…）或換聲調
  const FIN = 'ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
  function distract(z, n, near) {
    const sl = slotsOf(z), t = toneOf(z), ok = x => x !== z && C[x], pairOf = s => NEAR.filter(p => p.includes(s)).map(p => p[0] === s ? p[1] : p[0]);
    const top = sl.findIndex(x => x), bot = 2 - [...sl].reverse().findIndex(x => x), list = { near: [], far: [] };
    const put = (i, s2) => { const c = sl.slice(); c[i] = s2; const x = c.join('') + t; if (ok(x)) (pairOf(sl[i]).includes(s2) ? list.near : list.far).push(x); };
    [top, bot].filter((v, k, a) => a.indexOf(v) === k).forEach(i => (i === 0 ? INIT : i === 1 ? MED : FIN).split('').forEach(s2 => { if (s2 !== sl[i]) put(i, s2); }));
    ['', 'ˊ', 'ˇ', 'ˋ'].forEach(t2 => { const x = bodyOf(z) + t2; if (ok(x)) list.near.push(x); });
    const pickN = (a, k) => shuf([...new Set(a)]).slice(0, k);
    let out = near ? pickN(list.near, n - 1) : pickN(list.far, n - 1);
    if (out.length < n - 1) out = out.concat(pickN((near ? list.far : list.near).filter(x => !out.includes(x)), n - 1 - out.length));
    return out;
  }
  const distractT = distract;

  function mount(root, O) {
    O = Object.assign({ mode: 'app', store: 'puppy_zy_v1', voice: () => true, sfx: () => true, onHome: () => {}, onRound: null, padLeft: 0, fit: null }, O || {});
    if (!document.getElementById('zyCss')) { const st = document.createElement('style'); st.id = 'zyCss'; st.textContent = CSS; document.head.appendChild(st); }
    // ── 紀錄 ──
    let P = {};
    try { P = JSON.parse(localStorage.getItem(O.store) || '{}') || {}; } catch (e) { P = {}; }
    ST.forEach(s => { P[s.id] = Object.assign({ lv: 1, up: 0, down: 0, rounds: 0, done: false }, P[s.id] || {}); });
    P.z1 = Object.assign({ act: ORD.slice(0, 4).split(''), next: 4, ok: {} }, P.z1);
    P.log = P.log || {}; P.real = P.real || {};
    const save = () => { try { localStorage.setItem(O.store, JSON.stringify(P)); } catch (e) { /* 忽略 */ } };
    const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    // ── 聲音 ──
    let ac = null;
    function note(f, t0, dur, type, vol) {
      if (!O.sfx()) return;
      try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03); } catch (e) { /* 忽略 */ }
    }
    const snd = { key: k => note([262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 988][COLOF[k] || 0] || 440, 0, 0.18), yes: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.11, 0.3)), soft: () => note(330, 0, 0.15, 'sine', 0.06), boing: () => { note(300, 0, 0.12, 'sine'); note(220, 0.1, 0.18, 'sine'); } };
    let lastTalk = [], said = [];
    function talk(list, keep) {
      if (typeof list === 'string') list = [[list]];
      if (!keep) lastTalk = list;
      list.forEach(x => { said.push(x[0]); if (said.length > 60) said.shift(); });
      if (!O.voice()) return;
      if (window.PuppyZySound) { window.PuppyZySound.speak(list.map(x => x[0]), { rate: .85, pitch: 1.1 }); return; }   // v3.97.0：注音播教育部真人發音
      if (!('speechSynthesis' in window)) return;
      try {
        const sy = window.speechSynthesis, vs = sy.getVoices(); sy.cancel();
        list.forEach(([t]) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; u.rate = 0.85; u.pitch = 1.1; const v = vs.filter(x => /^zh[-_]TW/i.test(x.lang)); if (v.length) u.voice = v.find(x => /Google|Microsoft/.test(x.name)) || v[0]; sy.speak(u); });
      } catch (e) { /* 忽略 */ }
    }
    const zyTalk = z => bodyOf(z).split('').map(s => PX[s]).join('、') + '，' + TN[toneOf(z)];
    const keyTalk = (k, cand) => cand && k.startsWith('Digit') ? '按 ' + LET(k) + '，選這個字' : cand && k === 'Escape' ? '按 Esc，把選字的視窗關掉' : SYM[k] && !TONE.includes(SYM[k]) ? PX[SYM[k]] : isTone(k) ? TN[k === 'Space' ? '' : SYM[k]] + (k === 'Space' ? '，按空白鍵' : '') : ({ Enter: '按 Enter，放進本子', Backspace: '按倒退鍵，擦掉一個', Escape: '按 Esc，全部擦掉', ArrowDown: '按向下鍵，選字', ArrowLeft: '按向左鍵', ArrowRight: '按向右鍵', Shift: '按一下 Shift，換成中文', IME: '用滑鼠點右下角的「英」，換成中文', CapsLock: '按 Caps Lock，把大寫關掉' })[k] || '';
    function bits(el, n) { if (!el) return; const r = el.getBoundingClientRect(); for (let i = 0; i < (n || 12); i++) { const s = document.createElement('i'); s.className = 'zy-bit'; const a = Math.random() * 6.3, d = 40 + Math.random() * 70; s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${pick(['#ff6b6b', '#ffcf3f', '#57c46a', '#4aa8ff', '#b57bff'])};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px`; document.body.appendChild(s); setTimeout(() => s.remove(), 800); } }

    // ── 畫面管理 ──
    let timers = [], gen = 0, view = 'menu', R = null;
    const later = (fn, ms) => { const g = gen, t = setTimeout(() => { if (g === gen) fn(); }, ms); timers.push(t); return t; };
    const clearT = () => { gen++; timers.forEach(clearTimeout); timers = []; };
    const $ = s => root.querySelector(s);
    function sizeU() {
      const cs = getComputedStyle(root), w = Math.max(300, (root.clientWidth || 800) - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)), fit = O.fit ? O.fit() : 9999;
      root.style.setProperty('--u', Math.max(20, Math.min(w / 15.7, fit, 68)).toFixed(1) + 'px');
    }
    const onResize = () => { sizeU(); };
    window.addEventListener('resize', onResize);
    const stages = () => ST.filter(s => O.mode === 'app' || !s.app);
    function top(n, done) {
      return `<div class="zy-top" data-bug="${R ? esc(R.s.name) : ''}" style="padding-left:${O.padLeft}px"><button class="zy-ib" data-act="home" aria-label="回去">${view === 'menu' ? '🏠' : '⬅'}</button>${n ? `<div class="zy-dots">${Array.from({ length: n }, (_, i) => `<b class="${i < done ? 'on' : ''}">${i < done ? '⭐' : ''}</b>`).join('')}</div>` : `<div class="zy-dots"><span class="zy-title">ㄅ 注音打字小教室</span></div>`}<button class="zy-ib" data-act="say" aria-label="再聽一次">🔊</button></div>`;
    }
    function bindTop() {
      root.querySelectorAll('[data-act=home]').forEach(b => b.addEventListener('click', () => { snd.soft(); if (view === 'menu') { destroy(); O.onHome(); } else menu(); }));
      root.querySelectorAll('[data-act=say]').forEach(b => b.addEventListener('click', () => talk(lastTalk, true)));
    }
    function menu() {
      clearT(); view = 'menu'; R = null; sizeU();
      root.innerHTML = `<div class="zy">${top()}${O.note ? `<p style="font-size:calc(var(--u)*.3);margin:0 0 calc(var(--u)*.2);color:#5a4a3c">${O.note}</p>` : ''}<div class="zy-menu">${stages().map((s, i) => { const p = P[s.id], mx = s.L.length - 1; return `<button class="zy-st" data-s="${s.id}" style="--c:${COLOR[i % COLOR.length]}"><i>${s.ico}</i><b>${i + 1}. ${s.name}</b><small>${s.sub}</small><em>${p.done ? '✓ 學會了' : p.rounds ? '第 ' + p.lv + ' 級／' + mx : ''}</em></button>`; }).join('')}</div></div>`;
      bindTop(); talk('你想練哪一關？點一個！');
      root.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { snd.soft(); start(b.dataset.s); }));
    }

    // ── 一輪 5 題 ──
    // 認真練習的時間：按鍵和按鍵之間，最多算 15 秒（開著不動不算）
    const act = () => { if (!R) return; const now = Date.now(); if (R.lastAct) R.active += Math.min(now - R.lastAct, 15000); R.lastAct = now; };
    function start(id) { const s = ST.find(x => x.id === id); R = { s, n: 0, self: 0, N: s.n || 5, last: '', active: 0, lastAct: Date.now() }; if (s.kind === 'real') return real(); next(); }
    function next() {
      clearT(); view = 'play'; sizeU();
      const s = R.s, p = P[s.id], L = s.L[p.lv];
      R.L = L; R.helped = false; R.over = false; R.E = newIme(); R.goal = null; R.said9 = false;
      if (s.kind === 'key') return taskKey();
      if (s.kind === 'pick') return taskPick();
      return taskIme();
    }
    function finishTask() {
      if (R.over) return; R.over = true; clearT();
      const s = R.s, p = P[s.id], self = !R.helped; R.n++; if (self) R.self++;
      const d = P.log[day()] = P.log[day()] || {}, r = d[s.id] = d[s.id] || [0, 0]; r[self ? 0 : 1]++;
      const ds = Object.keys(P.log).sort(); while (ds.length > 60) delete P.log[ds.shift()];
      const mx = s.L.length - 1;
      if (p.lv <= 2) { if (++p.up >= 3) { p.up = 0; p.down = 0; if (p.lv < mx) p.lv++; } }
      else if (self) { p.down = 0; if (++p.up >= 4) { p.up = 0; if (p.lv < mx) p.lv++; } } else { p.up = 0; if (++p.down >= 3) { p.down = 0; if (p.lv > 1) p.lv--; } }
      save();
      later(() => (R.n >= R.N ? endRound() : next()), 1900);
    }
    function endRound() {
      const s = R.s, p = P[s.id], ok = R.self / R.N >= 0.7;
      p.rounds++; if (ok && p.lv === s.L.length - 1) p.done = true; save();
      let msg = '';
      if (O.onRound) { act(); const h = O.onRound(s.id, R.self, R.N, s.name, Math.round(R.active / 1000)); if (h === 'host') { destroy(); return; } if (typeof h === 'string') msg = h; }
      clearT(); view = 'res';
      root.innerHTML = `<div class="zy">${top()}<div class="zy-res"><div style="font-size:60px">${ok ? '🎉' : '💪'}</div><div>「${esc(s.name)}」做完 ${R.N} 題，自己做對 ${R.self} 題</div><div style="margin-top:6px">${msg}</div>
        <div class="btns"><button data-r="again">🔁 再玩一次</button><button data-r="menu">📚 回關卡</button></div></div></div>`;
      bindTop(); talk(ok ? '好棒！' + (s.n ? '' : '') + '你自己做對了 ' + R.self + ' 題！' : '做完了！再練一次，會越來越厲害！');
      root.querySelector('[data-r=again]').addEventListener('click', () => start(s.id));
      root.querySelector('[data-r=menu]').addEventListener('click', menu);
    }

    // ── 1. 注音在哪裡 ──
    function taskKey() {
      const p = P.z1, L = R.L, known = Object.keys(p.ok).filter(c => p.ok[c] >= 3 && c !== R.last), pool = p.act.filter(c => c !== R.last);
      const s = known.length && Math.random() < 0.25 ? pick(known) : pick(pool.length ? pool : p.act); R.last = s; R.ans = CODE[s];
      root.innerHTML = `<div class="zy">${top(R.N, R.n)}<div class="zy-task"><span class="dg">🐶</span>${L.hide ? '<span class="zy-big" style="color:#c9b8a6">?</span>' : `<span class="zy-zy" style="font-size:calc(var(--u)*1.3)">${s}</span>`}<span class="zy-msg">${L.hide ? '聽聲音，找出這個注音' : `「${PX[s]}」的${s}<br><small style="color:#7a6a5a">注音歌第 ${COLOF[R.ans] + 1} 排</small>`}</span></div>${kbHtml()}</div>`;
      bindTop(); bindKb();
      const kb = $('.zy-kb'); kb.querySelector(`[data-k="${R.ans}"]`).classList.add('ans'); if (L.only) kb.classList.add('only');
      if (p.lv <= 2) COLS[COLOF[R.ans]].forEach(k => { const b = kb.querySelector(`[data-k="${k}"]`); if (b) b.classList.add('col'); });
      talk([[PX[s] + '，在哪裡？']]);
      hintLater(L.ms);
      R.onKey = k => {
        flashKey(k); act();
        if (k === R.ans) {
          const b = kb.querySelector(`[data-k="${k}"]`); b.classList.remove('hint'); bits(b, 14); snd.yes(); talk(pick(['好棒！', '找到了！', '對了！']) + PX[s], true);
          if (!R.helped || p.lv <= 2) p.ok[s] = (p.ok[s] || 0) + 1; else if (p.ok[s]) p.ok[s] = Math.max(0, p.ok[s] - 1);
          const at = p.act.indexOf(s); if (at >= 0 && p.ok[s] >= 3 && p.next < ORD.length) p.act[at] = ORD[p.next++];
          return finishTask();
        }
        if (SYM[k] && !TONE.includes(SYM[k])) talk('這是' + PX[SYM[k]] + '。' + PX[s] + '在這裡！', true); else talk(PX[s] + '在這裡！', true);
        mistake();
      };
    }
    // ── 3. 聽聲音選注音 ──
    const zyHtml = (z, noTone) => `${bodyOf(z)}${noTone ? '' : TMARK[toneOf(z)]}`;
    function taskPick() {
      const L = R.L; let c; do { c = pick(TOP); } while (c === R.last); R.last = c; const z = D.CH[c];
      const ops = shuf([z].concat(distract(z, L.n, L.near)));
      root.innerHTML = `<div class="zy">${top(R.N, R.n)}<div class="zy-task"><span class="dg">🐶</span><span class="zy-big">${c}</span><span class="zy-msg">聽一聽，「${c}」的注音是哪一個？</span></div><div class="zy-opts">${ops.map(o => `<button class="zy-opt" data-z="${o}">${zyHtml(o)}</button>`).join('')}</div></div>`;
      bindTop();
      const bs = [...root.querySelectorAll('.zy-opt')], good = bs.find(b => b.dataset.z === z);
      R.hint = () => { good.classList.add('hint'); };
      talk([[c + '。' + (ctxWord(c) ? ctxWord(c) + '的' + c + '。' : '') + c + '的注音是哪一個？']]); hintLater(L.ms);
      let busy = false;
      bs.forEach(b => b.addEventListener('click', () => {
        if (R.over || busy) return; act();
        if (b !== good) { busy = true; b.classList.add('dim'); snd.soft(); talk('這是' + C[b.dataset.z][0] + '。' + c + '在這裡！', true); mistake(); later(() => { busy = false; }, 1200); return; }
        bs.forEach(o => o.classList.toggle('dim', o !== good)); good.classList.remove('hint'); good.classList.add('yes'); bits(good, 14); snd.yes(); talk(pick(['對了！', '好棒！']) + c, true); finishTask();
      }));
      R.onKey = () => {};
    }

    // ── 用輸入法的關卡 ──
    function taskIme() {
      const s = R.s, L = R.L, E = R.E; let t, intro = '', say1 = [];
      const lastOk = x => x !== R.last;
      if (s.id === 'z2') {   // 聲調：小狗先打好注音，孩子按聲調
        const want = pick(['', '', 'ˊ', 'ˇ', 'ˋ', 'ˊ', 'ˇ', 'ˋ', '˙']);
        const pool = want === '˙' ? Object.keys(C).filter(z => toneOf(z) === '˙' && ['的', '嗎', '呢', '吧'].includes(C[z][0])).map(z => C[z][0]) : TOP.filter(c => toneOf(D.CH[c]) === want);
        t = pick(pool.filter(lastOk).length ? pool.filter(lastOk) : pool);
        R.goal = { t, acc: [[t === '的' ? 'ㄉㄜ˙' : Object.keys(C).find(z => C[z][0] === t && (D.CH[t] ? z === D.CH[t] : toneOf(z) === '˙'))]] };
        const z = R.goal.acc[0][0]; slotsOf(z).forEach((x, i) => { if (x) { E.buf[i] = x; E.ord.push(i); } });
        intro = L.noTone ? `小狗拼好了注音，「${t}」是第幾聲？按聲調鍵！` : `小狗拼好了注音，按 <b>${TN[toneOf(z)]}</b> 的聲調鍵${toneOf(z) ? '' : '（空白鍵）'}！`;
        say1 = [[t + '。' + (L.noTone ? t + '是第幾聲？' : TN[toneOf(z)] + (toneOf(z) ? '' : '，按空白鍵'))]];
      } else if (s.id === 'z4' || s.id === 'z5' || s.id === 'z8') {
        t = pick(TOP.filter(lastOk)); if (s.id === 'z5' && P.z5.lv >= 3 && Math.random() < 0.4) t = pick(WORDS.filter(w => w.length === 2));
        R.goal = goalOf(t);
        intro = { z4: '拼出注音，再按聲調，字就跑出來了！', z5: '打好之後，字下面有<b>虛線</b>，表示還沒放進去。按 <b>Enter</b> 才算數！', z8: '' }[s.id];
        say1 = [[t + '。' + (ctxWord(t) && t.length === 1 ? ctxWord(t) + '的' + t + '。' : '') + (s.id === 'z5' ? '打好以後，要按 Enter 喔！' : '把' + t + '打出來！')]];
        if (s.id === 'z5' && L.pre) { R.goal.acc.forEach(a => E.comp.push({ z: a[0], c: '', fix: false })); E.cur = E.comp.length; convert(E); intro = '小狗打好了，字下面有<b>虛線</b>＝還沒放進去。按 <b>Enter</b>，字才會放進本子！'; say1 = [['小狗打好了' + t + '。字下面有虛線，表示還沒放進去。按 Enter！']]; }
        if (s.id === 'z8') {
          let en = L.en; if (en === 'mix') en = pick(['shift', 'mouse', 'oops', 'caps']);
          R.en = en; R.goal.mouse = en === 'mouse';
          if (en === 'shift' || en === 'mouse') { E.mode = 'en'; intro = en === 'shift' ? '右下角是「<b>英</b>」＝現在是英文。按一下 <b>Shift</b> 換成中文，再打字！' : '右下角是「<b>英</b>」＝現在是英文。用<b>滑鼠點一下「英」</b>，換成「中」，再打字！'; say1 = [[en === 'shift' ? '現在是英文，打出來會是英文字母。按一下 Shift，換成中文！' : '現在是英文。用滑鼠點一下右下角的英，換成中文！']]; }
          if (en === 'caps') { E.caps = true; intro = '大寫鎖定開著（右下角有 <b>A</b>），打出來都是大寫英文。先按 <b>Caps Lock</b> 關掉！'; say1 = [['大寫鎖定開著，打出來都是英文大寫。先按 Caps Lock 關掉！']]; }
          if (en === 'oops') { R.oops = true; intro = '把字打出來。小心，小狗會<b>不小心碰到 Shift</b>！'; say1 = [['把' + t + '打出來！']]; }
        }
      } else if (s.id === 'z6') {   // 擦掉：小狗打錯了
        const kind = pick(L.tell || P.z6.lv <= 2 ? ['bs', 'esc', 'bs2'] : ['bs', 'esc', 'bs2', 'bs']);
        if (kind === 'bs') {
          t = pick(TOP.filter(c => bodyOf(D.CH[c]).length >= 2 && lastOk(c))); R.goal = goalOf(t); const z = D.CH[t], sl = slotsOf(z), li = [2, 1, 0].find(i => sl[i]);
          const pairs = NEAR.filter(p => p.includes(sl[li])), wrong = pairs.length ? pick(pairs).find(x => x !== sl[li]) : (li === 2 ? 'ㄛ' : 'ㄧ');
          sl.forEach((x, i) => { if (x) { E.buf[i] = i === li ? wrong : x; E.ord.push(i); } });
          intro = L.tell ? `小狗打錯一個注音了（應該是 ${sl[li]}）。按<b>倒退鍵</b>擦掉一個，再打對的！` : '小狗打錯了，幫他改一改！';
          say1 = [[L.tell ? '小狗打錯一個注音了。按倒退鍵，擦掉一個，再打對的！' : '小狗打錯了，幫他改一改！']];
        } else if (kind === 'esc') {
          t = pick(TOP.filter(lastOk)); R.goal = goalOf(t); let w; do { w = pick(WORDS); } while (w.includes(t) || w.length > 3 || D.W[w][0] === D.CH[t]);
          D.W[w].forEach(z => E.comp.push({ z, c: '', fix: false })); E.cur = E.comp.length; convert(E);
          intro = L.tell ? `要打「${t}」，可是小狗打成「${w}」，全部都錯了。按 <b>Esc</b> 一次全部擦掉！` : '小狗打錯了，幫他改一改！';
          say1 = [[L.tell ? '全部都打錯了。按 Esc，一次全部擦掉！' : '小狗打錯了，幫他改一改！']];
        } else {
          t = pick(WORDS.filter(w => w.length === 2 && lastOk(w))); R.goal = goalOf(t); const z0 = D.W[t][0]; let z1; do { z1 = D.CH[pick(TOP)]; } while (z1 === D.W[t][1]);
          E.comp.push({ z: z0, c: '', fix: false }, { z: z1, c: '', fix: false }); E.cur = 2; convert(E);
          intro = L.tell ? `要打「${t}」，前面對了，<b>最後一個字錯了</b>。按<b>倒退鍵</b>擦掉一個字，再打對的！` : '小狗打錯了，幫他改一改！';
          say1 = [[L.tell ? '最後一個字錯了。按倒退鍵擦掉一個字，再打對的！' : '小狗打錯了，幫他改一改！']];
        }
      } else if (s.id === 'z7') {
        t = pick(SELECT.filter(lastOk)); R.goal = goalOf(t);
        intro = `打出來會先變成別的字，按 <b>↓</b> 打開候選字，再按數字選「${t}」，最後按 Enter！`;
        say1 = [[t + '。' + (ctxWord(t) ? ctxWord(t) + '的' + t + '。' : '') + '打出來以後，按向下鍵選字！']];
      } else if (s.id === 'z9') {
        const pool = WORDS.filter(w => w.length <= 3 && lastOk(w)); t = Math.random() < 0.6 ? pick(pool.filter(w => D.W[w].some((z, k) => C[z][0] !== w[k]))) : pick(pool); R.goal = goalOf(t);
        intro = '一個字一個字拼。前面的字<b>不對先不要急</b>，打完整個詞，它常常會自己變對！最後按 Enter。';
        say1 = [[t + '。把' + t + '打出來！']];
      } else if (s.id === 'z10') {
        t = pick(D.S.map(x => x[0]).filter(lastOk)); R.goal = goalOf(t);
        intro = '整句打完，看一看都對了，再按 Enter！'; say1 = [[t + '。']];
      }
      R.last = t;
      const zs = R.goal.acc.map(a => a[0]);
      const showZ = L.show !== false;
      root.innerHTML = `<div class="zy">${top(R.N, R.n)}<div class="zy-task"><span class="dg">🐶</span><span><span class="zy-big">${esc(t)}</span><span class="zy-zy${showZ ? '' : ' dim'}" id="zyZ">${zs.map(z => zyHtml(z, L.noTone)).join('　')}</span></span><span class="zy-msg">${intro}</span></div>
        <div class="zy-note" id="zyNote"></div>${kbHtml()}<div class="zy-bar">⌃　<button class="zy-ime" id="zyIme" aria-label="中英切換">中</button>🔊　📶　${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}</div></div>`;
      bindTop(); bindKb(); $('#zyIme').addEventListener('click', () => key('IME'));
      paintNote(); talk(say1);
      if (s.demo && P.z5.lv <= 2 && R.n === 0 && !R.demoed) { R.demoed = true; return demo(); }
      hintLater(L.ms);
      R.onKey = k => key(k);
    }
    // 第一次進「按 Enter」：示範沒按 Enter 的字會不見
    function demo() {
      const E = R.E, t = R.goal.t, save1 = JSON.stringify(E); R.lock = true;
      R.goal.acc.forEach(a => E.comp.push({ z: a[0], c: '', fix: false })); E.cur = E.comp.length; convert(E); paintNote();
      talk([['先看小狗。小狗打好了' + t + '，可是沒有按 Enter，就去收本子了。']]);
      later(() => { const cm = root.querySelectorAll('#zyNote .cm'); cm.forEach(x => x.classList.add('gone')); snd.boing(); }, 3800);
      later(() => { Object.assign(E, JSON.parse(save1)); paintNote(); talk([['字不見了！虛線的字還沒放進去，不算數。打好以後，一定要按 Enter！換你試試看！']]); R.lock = false; hintLater(R.L.ms); R.onKey = k => key(k); }, 5400);
    }
    function paintNote() {
      const E = R.E, el = $('#zyNote'); if (!el) return;
      const cm = E.comp.map((x, i) => `<span class="cm${E.cand && E.cand.p === i ? ' at' : ''}">${esc(x.c)}</span>`), bf = bufTxt(E) ? `<span class="bf">${E.buf.join('')}</span>` : '';
      cm.splice(E.cur, 0, bf + '<span class="caret"></span>');
      el.innerHTML = `<span class="lb">📒 小狗的本子</span><span>${esc(E.note)}</span>${cm.join('')}`;
      if (E.cand) {
        const at = el.querySelectorAll('.cm')[E.cand.p], want = R.goal && R.goal.t[E.note.length + E.cand.p];
        const box = document.createElement('div'); box.className = 'zy-cand';
        box.innerHTML = E.cand.list.map((c, i) => `<div class="${i === E.cand.hi ? 'hi' : ''}${R.hintOn && c === want ? ' want' : ''}"><i>${i + 1}</i>${esc(c)}</div>`).join('');
        el.appendChild(box); const r = at.getBoundingClientRect(), r0 = el.getBoundingClientRect(); box.style.left = (r.left - r0.left) + 'px'; box.style.top = (r.bottom - r0.top + 6) + 'px';
      }
      const ime = $('#zyIme'); if (ime) ime.textContent = E.caps ? 'A' : E.mode === 'zh' ? '中' : '英';
    }
    function bindKb() {
      root.querySelectorAll('.zy-k').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button > 0) return; if (R && R.onKey && !R.lock && !R.over) R.onKey(b.dataset.k, null, false, true); }));
    }
    function flashKey(k) { const b = root.querySelector(`.zy-k[data-k="${k === 'IME' ? '-' : k}"]`) || (k === 'Shift' ? root.querySelector('.zy-k[data-k="Shift"]') : null); if (b) { b.classList.remove('dn'); void b.offsetWidth; b.classList.add('dn'); } snd.key(k); }
    function clearHint() { R.hintOn = false; root.querySelectorAll('.hint').forEach(x => x.classList.remove('hint')); }
    function showHint(talkIt) {
      if (!R || R.over) return;
      const s = R.s;
      if (s.kind === 'key' || s.kind === 'pick') { if (s.kind === 'key') root.querySelector(`.zy-k[data-k="${R.ans}"]`).classList.add('hint'); else R.hint(); if (P[s.id].lv > 2) R.helped = true; if (talkIt) talk(lastTalk, true); return; }
      const k = plan(R.E, R.goal); clearHint(); if (!k) return;
      R.hintOn = true; if (P[s.id].lv > 2) R.helped = true;
      if (k === 'IME') $('#zyIme').classList.add('hint');
      else if (k === 'Shift') root.querySelectorAll('.zy-k[data-k="Shift"]').forEach(b => b.classList.add('hint'));
      else { const b = root.querySelector(`.zy-k[data-k="${k}"]`); if (b) b.classList.add('hint'); }
      if (R.E.cand) paintNote();
      const z = $('#zyZ'); if (z) z.classList.remove('dim');
      if (talkIt) talk(keyTalk(k, !!R.E.cand), true);
    }
    function hintLater(ms) { if (R.hintT) clearTimeout(R.hintT); R.hintT = later(() => showHint(ms > 0), ms); if (!ms) showHint(false); if (R.idle) clearTimeout(R.idle); R.idle = later(function again() { showHint(true); R.idle = later(again, 12000); }, ms + 9000); }
    function mistake() { R.helped = true; snd.soft(); if (R.s.kind === 'ime') showHint(false); else showHint(false); }
    function key(k, ev, shift) {
      if (!R || R.over || R.lock) return;
      const E = R.E, before = plan(E, R.goal), L = R.L;
      flashKey(k); act();
      if (L.inert && k !== before) {   // 第 1 級：按錯的鍵不會動，只唸出來
        if (SYM[k] && !TONE.includes(SYM[k]) && E.mode === 'zh' && !E.caps) talk('這是' + PX[SYM[k]] + '。' + keyTalk(before, !!E.cand), true); else talk(keyTalk(before, !!E.cand), true);
        R.helped = true; showHint(false); return;
      }
      const res = press(E, k, ev && ev.key, shift);
      // 不小心碰到 Shift（中英切換第 3 級）
      if (R.oops && res === 'sym' && bufTxt(E).length === 1) { R.oops = false; later(() => { E.mode = 'en'; E.buf = ['', '', '']; E.ord = []; paintNote(); snd.boing(); talk('哎呀！小狗不小心碰到 Shift，變成英文了！右下角變成英。', true); const h = R.helped; showHint(false); R.helped = h; }, 250); }
      const after = plan(E, R.goal);
      paintNote(); clearHint();
      if (res === 'bad') { const n = $('#zyNote'); n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake'); talk('這樣拼不出字。按倒退鍵改一改！', true); }
      const wrong = res === 'noop' || res === 'bad' || (FIX.includes(after) && !FIX.includes(before)) || (after === 'ArrowDown' && before !== 'ArrowDown' && k !== before && R.s.id !== 'z7' && R.s.id !== 'z9' && R.s.id !== 'z10');
      if (wrong && k !== before) { if (res === 'sym' && E.mode === 'zh') talk('這是' + PX[SYM[k]] + '。', true); mistake(); }
      if (R.s.id === 'z9' && !R.said9 && res === 'syl' && E.comp.length < R.goal.t.length && E.comp.some((x, i) => x.c !== R.goal.t[E.note.length + i])) { R.said9 = true; talk('前面的字不一樣，先不要急，打完下一個字看看！', true); }
      if (res === 'commit' || res === 'en' || res === 'bs') { /* 繼續看有沒有完成 */ }
      // 完成了嗎
      if (E.note === R.goal.t && !E.comp.length && !bufTxt(E) && E.mode === 'zh' && !E.caps) return success();
      if (R.s.auto && !bufTxt(E) && E.comp.length && E.comp.map(x => x.c).join('') === R.goal.t.slice(E.note.length)) { R.lock = true; talk('字出來了！小狗幫你按 Enter，放進本子。', true); later(() => { R.lock = false; press(E, 'Enter'); paintNote(); success(); }, 900); return; }
      if (res === 'commit' && E.note !== R.goal.t) { talk('放進去的字不對，按倒退鍵擦掉再打。', true); }
      if (!wrong) hintLater(R.L.ms); else hintLater(Math.max(R.L.ms, 0));
    }
    function success() {
      clearHint(); snd.yes(); const n = $('#zyNote'); bits(n, 16);
      talk(pick(['好棒！', '打對了！', '你好厲害！']) + R.goal.t, true); finishTask();
    }

    // ── 11. 到真的電腦上 ──
    const REAL = ['按鍵盤上的 <b>Windows 鍵</b>（⊞），打 <b>notepad</b>，按 Enter，打開「記事本」。', '看螢幕<b>右下角</b>：是「<b>中</b>」嗎？如果是「英」，按一下 <b>Shift</b>（或用滑鼠點它）。', '打 <b>ㄇㄚ</b>，再按<b>空白鍵</b>（一聲）。看到字下面有虛線。', '按 <b>Enter</b>，虛線不見了，字才真的打進去。', '打 <b>ㄊㄚ</b> 空白鍵，按 <b>↓</b>，選「她」，再按 Enter。', '打錯了？按<b>倒退鍵</b>擦一個，或按 <b>Esc</b> 全部擦掉。', '打自己的名字，按 Enter。做到了！'];
    function real() {
      clearT(); view = 'real';
      root.innerHTML = `<div class="zy">${top()}<div class="zy-real"><div style="font-size:1.2em;margin-bottom:6px">💻 到真的電腦上打（請老師或家長陪著）</div>${REAL.map((t, i) => `<label><input type="checkbox" data-i="${i}"${P.real[i] ? ' checked' : ''}><span>${i + 1}. ${t}</span></label>`).join('')}<p style="color:#7a6a5a;font-size:.8em">這一關沒有星星，練熟了再去打字練習的「中文打字」。</p></div></div>`;
      bindTop(); talk('到真的電腦上打打看！做完一步，就勾一個。');
      root.querySelectorAll('[data-i]').forEach(c => c.addEventListener('change', () => { P.real[c.dataset.i] = c.checked; if (REAL.every((_, i) => P.real[i])) { P.z11.done = true; snd.yes(); talk('全部做到了！好棒！'); } save(); }));
    }

    // ── 鍵盤事件（外面送進來）──
    let shDown = false, shUsed = false;
    function onEvent(e, type) {
      if (!R || view !== 'play' || !root.isConnected || !root.getClientRects().length) return false;
      if (e.ctrlKey || e.altKey || e.metaKey) return false;
      const k = e.code;
      if (k === 'ShiftLeft' || k === 'ShiftRight') { if (type === 'keydown') { if (!e.repeat) { shDown = true; shUsed = false; } } else if (shDown && !shUsed) { shDown = false; if (R.onKey && !R.lock) R.onKey('Shift'); } else shDown = false; return true; }
      if (type !== 'keydown') return true;
      if (shDown) shUsed = true;
      if (e.repeat) return true;
      if (!k) return false;
      if (R.onKey && !R.lock) R.onKey(k, e, e.shiftKey);
      return true;
    }
    const winKey = e => { if (onEvent(e, e.type)) { e.preventDefault(); } };
    if (O.mode === 'app') { window.addEventListener('keydown', winKey); window.addEventListener('keyup', winKey); }
    function destroy() { clearT(); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', winKey); window.removeEventListener('keyup', winKey); try { if (window.PuppyZySound) window.PuppyZySound.stop(); window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } R = null; view = 'gone'; }
    menu();
    const inst = { destroy, key: onEvent, menu, start, get R() { return R; }, get P() { return P; }, said, view: () => view, plan: () => R && R.goal && plan(R.E, R.goal) };
    return inst;
  }

  // ── 給大人看：目前程度 ──
  function summary(store) {
    let P = {}; try { P = JSON.parse(localStorage.getItem(store) || '{}') || {}; } catch (e) { /* 忽略 */ }
    return ST.filter(s => !s.app).map(s => { const p = P[s.id]; return [s.name, p ? `第 ${p.lv} 級／${s.L.length - 1}（${s.L[p.lv].t}）${p.done ? '✓' : ''}` : '還沒玩']; });
  }

  // ── 自動測試：照著「下一步」一直按，每一關都要能完成 ──
  function checkAll() {
    const errs = [], ck = (c, m) => { if (!c) errs.push(m); };
    ck(Object.keys(SYM).length === 41 && SYM.KeyA === 'ㄇ' && SYM.Slash === 'ㄥ' && SYM.Digit7 === '˙', '大千鍵盤');
    ck(TOP.length > 100 && SELECT.length > 30 && WORDS.length > 80 && D.S.length >= 10, '字詞資料');
    const run = (E, G, max) => { for (let i = 0; i < (max || 60); i++) { const k = plan(E, G); if (!k) return true; press(E, k); } return false; };
    const done = (E, t) => E.note === t && !E.comp.length && !bufTxt(E);
    TOP.forEach(c => { const E = newIme(); run(E, goalOf(c)); ck(done(E, c), '打一個字：' + c); });
    SELECT.forEach(c => { const E = newIme(); run(E, goalOf(c)); ck(done(E, c), '選字：' + c); });
    WORDS.forEach(w => { const E = newIme(); run(E, goalOf(w)); ck(done(E, w), '打詞：' + w); });
    D.S.forEach(([s]) => { const E = newIme(); run(E, goalOf(s), 120); ck(done(E, s), '打句子：' + s); });
    { const E = newIme(); ['KeyA', 'Digit8', 'Space'].forEach(k => press(E, k)); ck(E.comp.length === 1 && E.comp[0].z === 'ㄇㄚ', 'ㄇㄚ＋空白鍵'); press(E, 'Enter'); ck(E.note === C['ㄇㄚ'][0], 'Enter 放進去'); }
    { const E = newIme(); ['KeyA', 'KeyI'].forEach(k => press(E, k)); ck(plan(E, goalOf('媽')) === 'Backspace', '打錯注音要倒退'); press(E, 'Digit8'); ck(E.buf.join('') === 'ㄇㄚ', '同一類的注音會換掉'); }
    { const E = newIme(); ['KeyA', 'Digit8', 'Space', 'KeyA', 'Digit8', 'Space'].forEach(k => press(E, k)); ck(E.comp.map(x => x.c).join('') === '媽媽', '打完兩個字，前面的字自己變對'); press(E, 'Escape'); ck(!E.comp.length, 'Esc 全部擦掉'); }
    { const E = newIme(); E.mode = 'en'; ck(plan(E, goalOf('大')) === 'Shift', '英文模式要按 Shift'); press(E, 'KeyA'); ck(E.note === 'a', '英文模式打出英文'); ck(plan(E, goalOf('大')) === 'Shift', '先換回中文'); press(E, 'Shift'); ck(plan(E, goalOf('大')) === 'Backspace', '再擦掉英文'); E.caps = true; ck(plan(E, goalOf('大')) === 'CapsLock', '大寫鎖定'); }
    { const E = newIme(); ['KeyW', 'Digit8', 'Space'].forEach(k => press(E, k)); ck(E.comp[0].c === '他', 'ㄊㄚ先出來「他」'); ck(plan(E, goalOf('她')) === 'ArrowDown', '要選字'); press(E, 'ArrowDown'); ck(E.cand && plan(E, goalOf('她')) === 'Digit2', '按 2 選她'); press(E, 'Digit2'); ck(E.comp[0].c === '她' && plan(E, goalOf('她')) === 'Enter', '選好再按 Enter'); }
    ck(ST.every(s => s.L.length >= 2) && ST.length === 11, '11 個關卡');
    TOP.slice(0, 120).forEach(c => { const z = D.CH[c]; [false, true].forEach(nr => distractT(z, 3, nr).forEach(x => { const a = slotsOf(z), b = slotsOf(x), diff = [0, 1, 2].filter(i => a[i] !== b[i]).length + (toneOf(z) !== toneOf(x) ? 1 : 0); ck(diff === 1 && x !== z && !!C[x], '選項要和答案很像：' + z + '／' + x); })); });
    { const E = newIme(); ['KeyA', 'Digit8', 'Digit3', 'KeyA', 'Digit8', 'Space'].forEach(k => press(E, k)); ck(plan(E, goalOf('媽媽')) === 'Backspace', '只有一部分錯：用倒退鍵，不是 Esc'); }
    checkAll.errs = errs; return !errs.length;
  }

  window.PuppyZhuyin = { mount, summary, STAGES: ST, _t: { checkAll, plan, press, newIme, goalOf, convert, TOP, SELECT, WORDS, SYM, CODE, PX } };
})();
