// 《汪汪小精靈 學習小伙伴》💣 踩地雷（v3.173.0，益智挑戰，老師 2027-01-02：「把早期 Windows 內建的那個踩地雷遊戲也加入」）
// 玩法照早期電腦的經典規則（灰色立體格子、紅色數字、中間的臉），圖案和程式都是自己做的。
//   ・點一下＝挖開；長按、按滑鼠右鍵、或切到「🚩 插旗」再點＝插旗子；點已經打開的數字＝旗子插夠了就把旁邊一次打開
//   ・第一下一定安全，而且一定會打開一片。開局後先用「電腦推理」檢查，盡量找「不用猜」的題目（高級找不到時才會有要猜的）
//   ・踩到地雷沒有處罰，可以再挑戰；💡 提示會說明「為什麼這一格安全」
(function () {
  'use strict';
  const LEVELS = [
    { id: 'ms1', w: 6, h: 6, n: 5, name: '踩地雷 暖身', short: '🌱 暖身', desc: '6×6，5 顆地雷', stars: 1, xp: 4, per: 1, hint: 3 },
    { id: 'ms2', w: 8, h: 8, n: 9, name: '踩地雷 小挑戰', short: '🌿 小挑戰', desc: '8×8，9 顆地雷', stars: 2, xp: 8, per: 1, hint: 3 },
    { id: 'ms3', w: 9, h: 9, n: 10, name: '踩地雷 初級', short: '🥉 初級', desc: '9×9，10 顆（早期電腦的初級）', stars: 3, xp: 12, per: 2, hint: 3 },
    { id: 'ms4', w: 12, h: 12, n: 22, name: '踩地雷 進階', short: '🏅 進階', desc: '12×12，22 顆地雷', stars: 4, xp: 18, per: 1, hint: 3 },
    { id: 'ms5', w: 16, h: 16, n: 40, name: '踩地雷 中級', short: '🥈 中級', desc: '16×16，40 顆（早期電腦的中級）', stars: 6, xp: 30, per: 1, hint: 4 },
    { id: 'ms6', w: 30, h: 16, n: 99, name: '踩地雷 高級', short: '🥇 高級', desc: '30×16，99 顆！平板橫放比較好玩', stars: 10, xp: 50, per: 1, hint: 5 }
  ];
  const BY_ID = {}; LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const HOLD = 330, TRY_MS = 800;
  // 小教室：* 地雷、. 安全沒打開、o 已經打開、F 已經插旗（底下是地雷）
  const LESSONS = [
    { t: '數字是什麼？', b: ['ooo', 'oo*', 'ooo'], want: 'flag', say: '數字會告訴你：<b>旁邊 8 格裡有幾顆地雷</b>。這裡的 1 旁邊只剩一格沒打開，地雷一定在那裡！', go: '<b>長按</b>那一格（或先按「🚩 插旗」再點它），插一面旗子。', ok: '答對了！旗子表示「這裡有地雷，不要踩」。' },
    { t: '哪裡可以放心挖？', b: ['Fo.', 'oo.', 'ooo'], want: 'open', say: '中間的 1 已經有一面旗子了，表示它旁邊的 1 顆地雷<b>找到了</b>，其他格子都安全！', go: '把右邊兩格挖開（點一下）。', ok: '對！「旗子數＝數字」，旁邊剩下的都可以放心挖。' },
    { t: '數字 2', b: ['ooo', '*o*', 'ooo'], want: 'flag', say: '中間的 2 表示旁邊有 <b>2 顆</b>地雷，剛好只剩 2 格沒打開。', go: '那兩格都插上旗子。', ok: '沒錯！「剩下的格子數＝數字」，全部都是地雷。' },
    { t: '1、2、1 的祕密', b: ['*.*', 'ooo'], want: 'open', say: '上面三格沒打開，下面是 1、2、1。左邊的 1 和右邊的 1，各自只能碰到 1 顆；中間的 2 要有 2 顆。', go: '想一想：哪一格一定<b>安全</b>？點它挖開。', ok: '太厲害了！地雷在兩邊，中間一定安全。這是高手常用的招式。' },
    { t: '快速打開', b: ['Fo..', 'ooo.', 'oooo'], want: 'chord', say: '數字旁邊的旗子插夠了，<b>直接點那個數字</b>，旁邊沒插旗的格子會一次全部打開，不用一格一格挖。', go: '點一下<b>會動的數字</b>試試看。', ok: '學會這一招，速度會快很多！但是旗子插錯就會踩到地雷，要小心。', at: 1 }
  ];

  let ctx = null, g = null, ticker = 0, press = null;
  const R = n => Math.floor(Math.random() * n);
  const near = (w, h, i) => { const x = i % w, y = (i - x) / w, o = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) o.push((y + b) * w + x + a); return o; };
  const NB = {}; const nbs = (w, h) => NB[w + 'x' + h] || (NB[w + 'x' + h] = Array.from({ length: w * h }, (_, i) => near(w, h, i)));
  const count = (N, mine) => N.map(a => a.reduce((s, j) => s + (mine[j] ? 1 : 0), 0));
  function lay(w, h, n, first) { const N = nbs(w, h), no = new Set(N[first].concat(first)), c = []; for (let i = 0; i < w * h; i++) if (!no.has(i)) c.push(i); const m = new Uint8Array(w * h); for (let k = 0; k < n; k++) { const j = k + R(c.length - k); [c[k], c[j]] = [c[j], c[k]]; m[c[k]] = 1; } return m; }
  function flood(N, num, open, i) { const st = [i], o = []; while (st.length) { const k = st.pop(); if (open[k]) continue; open[k] = 1; o.push(k); if (!num[k]) N[k].forEach(j => { if (!open[j]) st.push(j); }); } return o; }

  // ── 電腦推理 ──  只看得到打開的數字。回傳 { safe:[[格, 理由]], mine:Set }；理由＝{ c: 看哪些數字, k: 哪一招 }
  function deduce(N, num, open, n, all) {
    const T = N.length, mine = new Set(), safe = new Map(); let ch = true;
    const un = c => N[c].filter(j => !open[j] && !mine.has(j) && !safe.has(j)), left = c => num[c] - N[c].filter(j => mine.has(j)).length, F = []; for (let i = 0; i < T; i++) if (open[i] && num[i] && N[i].some(j => !open[j])) F.push(i);
    while (ch) {
      ch = false;
      for (const c of F) { const u = un(c), r = left(c); if (!u.length) continue; if (r === u.length) { u.forEach(j => mine.add(j)); ch = true; } else if (r === 0) { u.forEach(j => safe.set(j, { c: [c], k: 'full' })); ch = true; } }
      if (safe.size && !all) break;
      if (!ch) for (const a of F) {   // 兩個數字比一比：A 的格子全部包在 B 裡面
        const ua = un(a); if (!ua.length) continue; const ra = left(a), C = new Set(ua.flatMap(j => N[j]).filter(c => c !== a && open[c] && num[c]));
        for (const b of C) { const ub = un(b); if (ub.length <= ua.length || !ua.every(j => ub.includes(j))) { if (ub.length) { const ex = ub.filter(j => !ua.includes(j)), d = left(b) - ra; if (ex.length && d === ex.length) { ex.forEach(j => mine.add(j)); ua.filter(j => !ub.includes(j)).forEach(j => safe.set(j, { c: [a, b], k: 'two' })); ch = true; break; } } continue; } const ex = ub.filter(j => !ua.includes(j)), d = left(b) - ra; if (d === 0) { ex.forEach(j => safe.set(j, { c: [a, b], k: 'two' })); ch = true; break; } if (d === ex.length) { ex.forEach(j => mine.add(j)); ch = true; break; } }
        if (ch) break;
      }
      if (!ch) { const rest = []; for (let i = 0; i < T; i++) if (!open[i] && !mine.has(i) && !safe.has(i)) rest.push(i); if (rest.length && mine.size === n) { rest.forEach(j => safe.set(j, { c: [], k: 'all' })); ch = true; } else if (rest.length && n - mine.size === rest.length) { rest.forEach(j => mine.add(j)); ch = true; } }
    }
    return { safe: [...safe], mine };
  }
  function solvable(w, h, n, mine, first) { const N = nbs(w, h), num = count(N, mine), open = new Uint8Array(w * h); let k = flood(N, num, open, first).length; for (;;) { if (k === w * h - n) return true; const d = deduce(N, num, open, n, true); if (!d.safe.length) return false; d.safe.forEach(([j]) => { if (!open[j]) k += flood(N, num, open, j).length; }); } }
  // 第一下打開以後，最少還要再挖幾下（一整片空白算一下）。v3.178.1：學生遇到「第一下就全部打開、1 秒過關」，太少就重出
  const KEEP = 5;
  function steps(w, h, mine, first) { const N = nbs(w, h), num = count(N, mine), open = new Uint8Array(w * h); flood(N, num, open, first); let c = 0; for (let i = 0; i < w * h; i++) if (!open[i] && !mine[i] && !num[i]) { flood(N, num, open, i); c++; } for (let i = 0; i < w * h; i++) if (!open[i] && !mine[i]) c++; return c; }
  function make(lv, first) { const t = Date.now(); let m; for (let k = 0; k < 4000; k++) { m = lay(lv.w, lv.h, lv.n, first); if (steps(lv.w, lv.h, m, first) >= KEEP && solvable(lv.w, lv.h, lv.n, m, first)) return { m, fair: true }; if (Date.now() - t > TRY_MS) break; } return { m, fair: false }; }

  // ── 開局、動作 ──
  const fresh = (lv, extra) => Object.assign({ lv, w: lv.w, h: lv.h, n: lv.n, N: nbs(lv.w, lv.h), mine: null, num: null, open: new Uint8Array(lv.w * lv.h), flag: new Uint8Array(lv.w * lv.h), mode: 'dig', started: 0, done: false, won: false, hints: 0, result: null, moves: 0, fair: false }, extra);
  function start(id) { const lv = BY_ID[id]; if (!lv) return; g = fresh(lv); ctx.enter(api, lv.id); render(); }
  function learn(k) { const L = LESSONS[k || 0], w = L.b[0].length, h = L.b.length, s = L.b.join(''); g = fresh({ id: '', w, h, n: [...s].filter(c => /[*F]/.test(c)).length, name: '小教室', hint: 0 }, { tut: k || 0 }); g.mine = Uint8Array.from([...s], c => (/[*F]/.test(c) ? 1 : 0)); g.num = count(g.N, g.mine); [...s].forEach((c, i) => { if (c === 'o') g.open[i] = 1; if (c === 'F') g.flag[i] = 1; }); ctx.enter(api, null, true); render(); }
  const flags = () => g.flag.reduce((a, b) => a + b, 0);
  function dig(i) {
    if (!g || g.done || g.flag[i]) return false;
    if (g.open[i]) return chord(i);
    if (g.tut !== undefined) { if (LESSONS[g.tut].want !== 'open') { say('這一課先不用挖喔！' + LESSONS[g.tut].go, 'warn'); return false; } if (g.mine[i]) { say('這一格有地雷喔！再看看旁邊的數字。', 'warn'); return false; } }
    if (!g.mine) { const r = make(g.lv, i); g.mine = r.m; g.fair = r.fair; g.num = count(g.N, g.mine); g.started = Date.now(); say(g.fair ? '✨ 這一局不用猜，靠推理就能完成！' : '這一局有的地方可能要猜一下，加油！'); }
    g.moves++; if (g.mine[i]) { lose(i); return true; }
    tone('dig'); flood(g.N, g.num, g.open, i).forEach(k => { g.flag[k] = 0; }); paint(); check(); return true;
  }
  function flag(i) {
    if (!g || g.done || g.open[i]) return false;
    if (g.tut !== undefined) { if (LESSONS[g.tut].want !== 'flag') { say('這一課不用插旗。' + LESSONS[g.tut].go, 'warn'); return false; } if (!g.mine[i]) { say('這一格是安全的，不用插旗。再想想看！', 'warn'); return false; } }
    if (!g.mine && !g.tut && g.tut !== 0) { say('先挖開一格，第一下一定安全！', 'warn'); return false; }
    g.flag[i] = g.flag[i] ? 0 : 1; tone('flag'); try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* 忽略 */ } paint(); check(); return true;
  }
  function chord(i) {
    if (!g.num || !g.num[i]) return false; const a = g.N[i], f = a.filter(j => g.flag[j]).length, u = a.filter(j => !g.flag[j] && !g.open[j]); if (!u.length) return false;
    if (g.tut !== undefined && LESSONS[g.tut].want !== 'chord') return false;
    if (f !== g.num[i]) { say(f < g.num[i] ? `這個 ${g.num[i]} 的旁邊還差 ${g.num[i] - f} 面旗子，插夠了再點，才會一次打開。` : `這個 ${g.num[i]} 的旁邊插太多旗子了，檢查看看！`, 'warn'); return false; }
    const bad = u.filter(j => g.mine[j]); g.moves++; if (bad.length) { lose(bad[0]); return true; }
    tone('dig'); u.forEach(j => flood(g.N, g.num, g.open, j).forEach(k => { g.flag[k] = 0; })); paint(); check(); return true;
  }
  function check() {
    if (g.tut !== undefined) { const L = LESSONS[g.tut], ok = L.want === 'flag' ? g.mine.every((m, i) => !m || g.flag[i]) : g.mine.every((m, i) => m || g.open[i]); if (ok) { g.done = g.won = true; tone('win'); paint(); say(L.ok, 'ok'); tutNext(); } return; }
    let k = 0; for (let i = 0; i < g.open.length; i++) k += g.open[i]; if (k !== g.w * g.h - g.n) return;
    g.done = g.won = true; g.endAt = Date.now(); g.mine.forEach((m, i) => { if (m) g.flag[i] = 1; }); tone('win');
    const sec = Math.max(1, Math.round((g.endAt - g.started) / 1000)); g.result = Object.assign({ sec }, ctx.grant(g.lv, sec, g.moves)); paint(); showResult();
  }
  function lose(i) { g.done = true; g.won = false; g.boom = i; g.endAt = Date.now(); g.result = { lost: true }; tone('boom'); paint(); showResult(); }
  function hint() {
    if (!g || g.done || g.tut !== undefined) return; if (!g.mine) { say('💡 隨便挖一格就好，第一下一定安全！', 'warn'); return; }
    const no = window.PuppyHint.why(g, g.lv.hint); if (no) { say(no, 'warn'); return; }
    const wrong = g.flag.findIndex((f, i) => f && !g.mine[i]); if (wrong >= 0) { g.hl = { bad: [wrong] }; use('💡 有一面旗子插錯了！看看閃紅色的那一格。'); return; }
    const d = deduce(g.N, g.num, g.open, g.n, false), s = d.safe.find(x => x[1].k === 'full') || d.safe[0];
    if (!s) { const c = []; g.open.forEach((o, i) => { if (!o && !g.mine[i]) c.push(i); }); c.sort((a, b) => (g.N[b].some(j => g.open[j]) ? 1 : 0) - (g.N[a].some(j => g.open[j]) ? 1 : 0)); g.hl = { safe: [c[0]] }; use('💡 這裡光靠數字推不出來，偷偷告訴你：綠色那一格是安全的。'); return; }
    const all = d.safe.filter(x => x[1].c.join() === s[1].c.join()).map(x => x[0]), v = s[1].c.map(c => g.num[c]); g.hl = { safe: all, look: s[1].c };
    use(s[1].k === 'full' ? `💡 看黃色的 ${v[0]}：它旁邊的 ${v[0]} 顆地雷都推得出來在哪裡了，所以綠色的格子一定安全！` : s[1].k === 'two' ? `💡 把兩個黃色的數字（${v[0]} 和 ${v[1]}）放在一起比一比：地雷都在它們共同碰到的格子附近，所以綠色的格子一定安全！` : '💡 地雷全部都找到了，剩下的格子都安全！');
  }
  function use(t) { g.hints++; window.PuppyHint.used(g); say(t, 'warn'); paint(); window.PuppyHint.label('msHint', g, g.lv.hint); }

  // ── 畫面 ──
  let ac = null;
  function tone(k) { if (window.PUPPY_SOUND_OFF) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, P = { dig: [[520, 0, 0.05]], flag: [[880, 0, 0.06]], win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.25]], boom: [[160, 0, 0.3], [90, 0.08, 0.4]] }[k]; P.forEach(([f, d, l]) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = k === 'boom' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(f, t + d); if (k === 'boom') o.frequency.exponentialRampToValueAtTime(40, t + d + l); v.gain.setValueAtTime(0.0001, t + d); v.gain.exponentialRampToValueAtTime(0.15, t + d + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + d + l); o.connect(v); v.connect(ac.destination); o.start(t + d); o.stop(t + d + l + 0.02); }); } catch (e) { /* 忽略 */ } }
  const MINE = '<svg viewBox="0 0 20 20" aria-hidden="true"><g stroke="#222" stroke-width="1.8" stroke-linecap="round"><path d="M10 2v16M2 10h16M4.4 4.4l11.2 11.2M15.6 4.4L4.4 15.6"/></g><circle cx="10" cy="10" r="5.4" fill="#222"/><circle cx="8.2" cy="8.2" r="1.5" fill="#fff"/></svg>', FLAG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11 3v12" stroke="#222" stroke-width="1.7"/><path d="M11 3L4 6.6l7 3.6z" fill="#e02020"/><path d="M5 17h11M7 15h7" stroke="#222" stroke-width="1.8"/></svg>';
  function css() {
    if (document.getElementById('msCss')) return; const s = document.createElement('style'); s.id = 'msCss';
    s.textContent = `.ms-win{display:inline-block;max-width:100%;box-sizing:border-box;background:#c3c3c3;border:4px solid;border-color:#fff #808080 #808080 #fff;padding:8px;text-align:center;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ms-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;border:3px solid;border-color:#808080 #fff #fff #808080;padding:5px 7px;margin-bottom:8px}
.ms-led{background:#1a0000;color:#ff2b20;font:800 1.7rem/1.1 "Courier New",Consolas,monospace;letter-spacing:2px;padding:2px 6px;min-width:64px;text-align:right;border:2px solid;border-color:#808080 #fff #fff #808080}
.ms-face{width:52px;height:52px;font-size:1.9rem;line-height:1;padding:0;background:#c3c3c3;border:4px solid;border-color:#fff #808080 #808080 #fff;cursor:pointer}.ms-face:active{border-color:#808080 #fff #fff #808080}
.ms-sc{overflow:auto;max-width:100%;border:4px solid;border-color:#808080 #fff #fff #808080;-webkit-overflow-scrolling:touch}
.ms-g{display:grid;touch-action:pan-x pan-y;width:max-content;margin:0 auto}
.ms-c{width:var(--s);height:var(--s);box-sizing:border-box;padding:0;margin:0;background:#c3c3c3;border:calc(var(--s)*.1) solid;border-color:#fff #808080 #808080 #fff;font:900 calc(var(--s)*.66)/1 Verdana,Arial,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:0;color:#222;touch-action:pan-x pan-y}
.ms-c svg{width:92%;height:92%}.ms-c.o{border:1px solid #9a9a9a;background:#cfcfcf}.ms-c.p{border:1px solid #9a9a9a;background:#b9b9b9}.ms-c:focus-visible{outline:3px solid #ff9f1c;outline-offset:-3px}
.ms-c.boom{background:#ff3b30}.ms-c.x{background:#ffb3ae}.ms-c.safe{background:#8fe3a4;border-color:#d7ffe0 #2f9e4f #2f9e4f #d7ffe0}.ms-c.look{background:#ffe066}.ms-c.bad{background:#ff8a80;animation:msB .5s 4}.ms-c.tip{animation:msB .7s infinite;background:#ffe066}@keyframes msB{50%{transform:scale(.82)}}
#msResult{scroll-margin:120px}.ms-mode{display:flex;gap:8px;justify-content:center;margin:10px 0 2px}.ms-mode button{min-height:54px;min-width:128px;border-radius:16px;border:3px solid #b9a88f;background:#fff;font:inherit;font-size:1.1rem;font-weight:900;cursor:pointer;color:#4a3b2c}.ms-mode button.on{background:#2f6fb5;border-color:#2f6fb5;color:#fff}.ms-mode button.on[data-m=flag]{background:#d8352f;border-color:#d8352f}
.ms-les{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}@media(prefers-reduced-motion:reduce){.ms-c.bad,.ms-c.tip{animation:none}}`;
    document.head.appendChild(s);
  }
  const COL = ['', '#0000f0', '#007a00', '#e00000', '#00007b', '#7b0000', '#007b7b', '#000', '#6b6b6b'];
  function homeHtml() {
    const card = lv => { const left = ctx.dayLeft(lv), best = ctx.best(lv.id); return `<button class="pz-level${ctx.wins(lv.id) ? ' done' : ''}" data-ms="${lv.id}"><span class="pz-lv-top"><span class="pz-lv-name">${lv.short}</span><span class="pz-lv-desc">${lv.desc}</span></span><span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${best ? `｜最快 ${ctx.fmtTime(best)}` : ''}</span></button>`; };
    return `<h3 class="pz-h3">💣 踩地雷</h3><p class="section-sub" style="margin-top:0;">爸爸媽媽、老師小時候在電腦上玩的經典遊戲！<b>數字告訴你旁邊 8 格有幾顆地雷</b>，把安全的格子全部挖開就贏了。題目都先檢查過，<b>靠推理就能完成，不用亂猜</b>。踩到地雷沒關係，可以再挑戰。</p>
      <div class="ms-les"><button class="btn btn-green" data-mt="0">📗 小教室：5 招學會踩地雷</button>${ctx.freeTag}</div><div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  const say = (t, c) => { const m = ctx.pane && ctx.pane.querySelector('#msMsg'); if (m) { m.innerHTML = t; m.className = 'pz-msg' + (c ? ' ' + c : ''); } if (g) g.msg = [t, c]; };
  function size() { const p = ctx.pane, W = (p.querySelector('.pz-play') || p).clientWidth - 88, H = window.innerHeight * 0.66, big = g.tut !== undefined ? 64 : 46; return Math.max(g.w > 20 ? 27 : 28, Math.min(big, Math.floor(W / g.w), Math.max(30, Math.floor(H / g.h)))); }
  function render() {
    const pane = ctx.pane; if (!pane || !g) return; css(); const T = g.tut !== undefined, L = T ? LESSONS[g.tut] : null;
    pane.innerHTML = `<div class="card-box pz-play"><div class="pz-top"><b class="pz-title">💣 ${T ? `第 ${g.tut + 1} 招：${L.t}` : ctx.esc(g.lv.name)}</b><button class="btn btn-soft pz-quit" id="msQuit">🏠 回益智選單</button></div>
      ${T ? `<p class="section-sub" style="font-size:1.08rem;color:#4a3b2c">${L.say}<br>👉 ${L.go}</p>` : ''}
      <div class="ms-win"><div class="ms-bar"><span class="ms-led" id="msLeft" aria-label="還有幾顆地雷"></span><button type="button" class="ms-face" id="msFace" aria-label="重新開始"></button><span class="ms-led" id="msTime" aria-label="秒數"></span></div><div class="ms-sc"><div class="ms-g notranslate" translate="no" style="--s:${size()}px;grid-template-columns:repeat(${g.w},var(--s))">${Array.from({ length: g.w * g.h }, (_, i) => `<button type="button" class="ms-c" data-i="${i}"></button>`).join('')}</div></div></div>
      <div class="pz-msg" id="msMsg" role="status"></div>
      <div class="ms-mode"><button type="button" data-m="dig">⛏️ 挖開</button><button type="button" data-m="flag">🚩 插旗</button></div>
      ${T ? '<div class="pz-tools" id="msNext"></div>' : '<div class="pz-tools"><button class="btn btn-soft" id="msHint">💡 提示</button></div><p class="section-sub">長按格子也可以插旗（電腦按滑鼠右鍵）。數字旁邊的旗子插夠了，點數字會一次打開。</p>'}
      <div class="pz-result" id="msResult" hidden></div></div>`;
    const G = pane.querySelector('.ms-g'), at = ev => { const b = ev.target.closest && ev.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
    const end = () => { if (!press) return; clearTimeout(press.tm); const b = G.children[press.i]; if (b) b.classList.remove('p'); press = null; face(); };
    G.addEventListener('pointerdown', ev => { const i = at(ev); end(); if (i < 0 || !g || g.done || (ev.button && ev.button !== 2)) return; if (ev.button === 2) { flag(i); return; } press = { i, x: ev.clientX, y: ev.clientY, id: ev.pointerId, tm: setTimeout(() => { const p = press; end(); if (p) flag(i); }, HOLD) }; if (!g.open[i] && !g.flag[i]) G.children[i].classList.add('p'); face('😮'); });
    G.addEventListener('pointermove', ev => { if (press && ev.pointerId === press.id && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 12) end(); });
    ['pointercancel', 'pointerleave'].forEach(k => G.addEventListener(k, end));
    G.addEventListener('pointerup', ev => { if (!press || ev.pointerId !== press.id) return; const i = press.i; end(); act(i); });
    G.addEventListener('contextmenu', ev => ev.preventDefault());
    G.addEventListener('keydown', ev => { const i = at(ev); if (i < 0) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.w, ArrowDown: g.w }[ev.key]; if (d) { ev.preventDefault(); const b = G.children[i + d]; if (b && (Math.abs(d) > 1 || Math.floor(i / g.w) === Math.floor((i + d) / g.w))) b.focus(); } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(i); } else if (/^f$/i.test(ev.key)) flag(i); });
    pane.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { g.mode = b.dataset.m; modes(); }));
    pane.querySelector('#msFace').addEventListener('click', async () => { if (T) { learn(g.tut); return; } if (g.started && !g.done && !await window.PuppyAsk('要重新開始這一局嗎？')) return; if (g) start(g.lv.id); });
    pane.querySelector('#msQuit').addEventListener('click', async () => { if (g && g.started && !g.done && !await window.PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    const hb = pane.querySelector('#msHint'); if (hb) hb.addEventListener('click', hint);
    paint(); modes(); time(); if (g.msg) say(...g.msg); else if (!T) say('挖開第一格吧！第一下一定安全。'); if (g.done) { if (T) tutNext(); else showResult(); } ctx.focus();
  }
  const act = i => { if (!g || g.done) return; g.hl = null; if (g.mode === 'flag' && !g.open[i]) flag(i); else if (g.flag[i]) say('這一格插了旗子。想挖開，要先把旗子拿掉（再長按一次）。', 'warn'); else dig(i); };
  const modes = () => ctx.pane.querySelectorAll('[data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === g.mode); b.setAttribute('aria-pressed', b.dataset.m === g.mode); });
  const face = f => { const b = ctx.pane && ctx.pane.querySelector('#msFace'); if (b && g) b.textContent = g.done ? (g.won ? '😎' : '😵') : f || '🙂'; };
  const led = n => (n < 0 ? '-' + String(Math.min(99, -n)).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0'));
  function time() { const t = ctx.pane && ctx.pane.querySelector('#msTime'); if (t && g) t.textContent = led(g.started ? Math.floor(((g.endAt || Date.now()) - g.started) / 1000) : 0); }
  function paint() {
    const G = ctx.pane && ctx.pane.querySelector('.ms-g'); if (!G || !g) return; const H = g.hl || {}, L = g.tut !== undefined ? LESSONS[g.tut] : null;
    for (let i = 0; i < g.open.length; i++) {
      const b = G.children[i], o = g.open[i], m = g.mine && g.mine[i], f = g.flag[i], lost = g.done && !g.won, v = o ? (g.num[i] || '') : f ? (lost && !m ? 'X' : 'F') : lost && m ? 'M' : '', c = 'ms-c' + (o ? ' o' : '') + (lost && i === g.boom ? ' o boom' : lost && f && !m ? ' x' : '') + (H.safe && H.safe.includes(i) && !o ? ' safe' : '') + (H.look && H.look.includes(i) ? ' look' : '') + (H.bad && H.bad.includes(i) ? ' bad' : '') + (L && L.at === i && !g.done ? ' tip' : '');
      if (b.className !== c) b.className = c; const k = o + '|' + v; if (b.k !== k) { b.k = k; b.innerHTML = v === 'F' ? FLAG : v === 'M' || v === 'X' ? MINE : v; b.style.color = o ? COL[g.num[i]] : ''; }
      b.setAttribute('aria-label', `第 ${Math.floor(i / g.w) + 1} 排第 ${i % g.w + 1} 格，${o ? (g.num[i] ? '數字 ' + g.num[i] : '空的') : f ? '旗子' : '還沒打開'}`);
    }
    const l = ctx.pane.querySelector('#msLeft'); if (l) l.textContent = led(g.n - flags()); face(); const h = ctx.pane.querySelector('#msHint'); if (h) { if (g.done) h.disabled = true; else if (!h.dataset.ok) { h.dataset.ok = 1; window.PuppyHint.label('msHint', g, g.lv.hint); } }
  }
  function tutNext() { const b = ctx.pane.querySelector('#msNext'); if (!b) return; const last = g.tut === LESSONS.length - 1; b.innerHTML = `<button class="btn btn-green" data-nx style="min-height:54px">${last ? '🎉 學完了，去挑戰！' : '下一招 ▶'}</button>`; b.querySelector('[data-nx]').addEventListener('click', () => { if (last) { g = null; ctx.back(); } else learn(g.tut + 1); }); }
  function showResult() {
    const box = ctx.pane.querySelector('#msResult'), r = g.result; if (!box || !r) return; box.hidden = false;
    box.innerHTML = (r.lost ? '<div class="pz-win">💥 踩到地雷了！</div><p class="ty-note">沒關係！看看紅色那一格旁邊的數字，想想有沒有線索。粉紅色是插錯的旗子。</p>' : `<div class="pz-win">😎 全部找到了！</div><div class="ty-result-grid"><div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}`) + `<div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="msHome">🏠 回益智選單</button><button class="btn btn-orange" id="msAgain">🔁 再玩一局</button></div>`;
    box.querySelector('#msHome').addEventListener('click', () => { g = null; ctx.back(); }); box.querySelector('#msAgain').addEventListener('click', () => start(g.lv.id)); say(''); try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }

  const api = {
    attach(c) { ctx = c; if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) time(); }, 500); let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const G = g && ctx.pane && ctx.pane.querySelector('.ms-g'); if (G && ctx.pane.getClientRects().length) G.style.setProperty('--s', size() + 'px'); }, 200); }); },
    home(el) { css(); el.innerHTML = homeHtml(); el.querySelectorAll('[data-ms]').forEach(b => b.addEventListener('click', () => start(b.dataset.ms))); el.querySelectorAll('[data-mt]').forEach(b => b.addEventListener('click', () => learn(+b.dataset.mt))); },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    isFree() { return !!g && g.tut !== undefined; },
    hide() { }, LEVELS,
    _t: { start, learn, dig, flag, chord, hint, make, lay, steps, KEEP, solvable, deduce, count, nbs, LESSONS, BY_ID, game: () => g }
  };
  window.PuppyMines = api;
})();
