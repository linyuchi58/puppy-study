// 《汪汪小精靈 學習小伙伴》🥌 冰壺大師（v3.148.0，數學教室的獎勵遊戲）
// 老師 2026-12-30 23:56：「在數學教室上方新增一個冰壺大師獎勵遊戲，針對數學教室努力學習多個關卡，且時間超過…就贈送一次；用觸控或滑鼠拖曳來推冰壺，
//   看看可以停在哪個星星數量上，0─8 個都有可能，推太遠掉落、沒有在靶心範圍內也是 0 分；畫面及音效要夠生動，可以加上搞笑音效或讚嘆。」23:59「照建議做」。
// 規則：
//   ‧ 同一天完成 NEED_N 門不同的課（心算、教具、面積、對稱工坊都算），而且在數學教室認真做滿 NEED_MIN 分鐘 → 送 1 次，每天最多 1 次，留 KEEP 天。
//     太簡單的課、答太快的回合不算；時間只算正在做題、60 秒內有點按或打字的時候。
//   ‧ v3.150.0（老師 06:53「冰壺的獎勵條件加上要從寫生字這裡拿到二顆星星」）：再加上國語教室「筆順小教練」的 NEED_W 顆星。可以好幾天慢慢存，送一次冰壺就用掉 2 顆的額度（星星本身不會被扣）。
//   ‧ v3.185.0（老師 2027-01-02 20:39「閩南語教室或英語以外的外語教室完成 3 課，就送冰壺挑戰（同數學教室）」）：同一天在這些教室一共完成 NEED_L 課（兩關都過關；以前過的課，今天要兩關都再過一次才算）→ 也送 1 次。
//     和數學教室共用「每天最多 1 次」，不看分鐘，也不用寫字的星星。紀錄：days[日期].l＝完成的課、lq＝過的關、f[日期]＝1 是語言教室送的。
//   ‧ 每一次機會：先試推 1 次（不算分），再正式連推 PUSH 次，分數累加（v3.152.0，老師 12-31 07:30「冰壺不容易，改成每次可以測試一次，連推三次，得分一樣繼續推並累加」）。停在正中心 8⭐，往外 7、6…1，圈外、掉下去、推不動都是 0。
//   ‧ 正式推「放手的那一刻」就記成用掉 1 推，重新整理也不能重來；中途離開，剩下的下次接著推。
//   ‧ 不藏亂數：今天的冰面（偏滑／普通／偏澀、會往哪邊彎）依日期決定，全班一樣，推之前就看得到。其他全看推的速度、方向和刷冰。
// 紀錄 state.curl = { days: { 日期: { k: { 關卡: 1 }, ms } }, t: { 日期: 0 還沒推／1 試推過／2 用掉了 }, u: { 日期: 正式推了幾次 }, us: { 日期: 這次機會累計幾顆星 }, n: 總次數, best: 最高, sum: 總星星, w: 已經換過冰壺的寫字星星 }（雲端合併：數字取大、關卡兩邊都留）
// 網址 #curl=demo：老師試玩，不給星星、不用機會。畫面和聲音都是自己畫、自己合成的。
(function () {
  'use strict';
  const NEED_L = 3, NEED_N = 3, NEED_MIN = 10, NEED_W = 2, PUSH = 3, KEEP = 14, IDLE = 60000;
  const Y0 = -2.6, YC = 26, YE = 30.6, XW = 3.6, BAND = 0.4, A0 = 1.9, V0 = Math.sqrt(2 * A0 * YC), SW = 0.82, SR = 0.42;
  const COL = ['#ffd43b', '#ff6b6b', '#ffffff', '#4dabf7', '#ffffff', '#69db7c', '#ffffff', '#b197fc'];   // 從中心往外：8、7…1
  let api = null, ov = null, G = null, lastAct = 0, sinceSave = 0, toastT = 0;
  const pad = n => String(n).padStart(2, '0'), dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => dstr(new Date());
  const ago = s => Math.round((new Date(today() + 'T12:00:00') - new Date(String(s).slice(0, 10) + 'T12:00:00')) / 864e5);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // ── 紀錄 ──
  function data() {
    const s = api.getState(), o = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!o(s.curl)) s.curl = {};
    const c = s.curl; if (!o(c.days)) c.days = {}; if (!o(c.t)) c.t = {}; if (!o(c.u)) c.u = {}; if (!o(c.us)) c.us = {}; if (!o(c.f)) c.f = {};
    Object.keys(c.days).forEach(d => { if (!(ago(d) < 3)) delete c.days[d]; }); Object.keys(c.t).forEach(d => { if (!(ago(d) < KEEP + 7)) { delete c.t[d]; delete c.u[d]; delete c.us[d]; delete c.f[d]; } });
    return c;
  }
  function day() { const c = data(), d = today(); const x = c.days[d] = c.days[d] || { k: {}, ms: 0 }; if (!x.k) x.k = {}; x.ms = +x.ms || 0; return x; }
  const tickets = () => { const t = data().t; return Object.keys(t).filter(d => ago(d) < KEEP && t[d] < 2).sort(); };
  const wrote = () => { const b = api.getState().bi, c = data(); return Math.max(0, (b && +b.s || 0) - (+c.w || 0)); };
  const need = () => { const d = day(); return { w: Math.min(NEED_W, wrote()), n: Math.min(NEED_N, Object.keys(d.k).length), min: Math.min(NEED_MIN, Math.floor(d.ms / 60000)), got: data().t[today()] !== undefined }; };
  function check() {
    if (showOn()) return false; const x = need(); if (x.got || x.n < NEED_N || x.min < NEED_MIN || x.w < NEED_W) return false;
    data().t[today()] = 0; data().w = (+data().w || 0) + NEED_W; api.save(); toast(); refresh(); return true;
  }
  // 完成一關：math.js、mathkit.js、area.js、lab.js（對稱工坊）呼叫
  function learn(key, opt) {
    if (!api || !key || (opt && (opt.easy || opt.fast))) return;
    day().k[String(key)] = 1; api.save(); check(); refresh();
  }
  // 語言教室過一關：lang.js 呼叫。id＝教室:課、lv＝a／b、isNew＝第一次過這一關、both＝這一課兩關都過了
  function lesson(id, lv, isNew, both) {
    if (!api || showOn()) return false; const d = day(); if (!d.l) d.l = {}; if (!d.lq) d.lq = {}; d.lq[id + lv] = 1;
    if (both && (isNew || (d.lq[id + 'a'] && d.lq[id + 'b']))) d.l[id] = 1;
    let won = false; if (data().t[today()] === undefined && langN() >= NEED_L) { data().t[today()] = 0; data().f[today()] = 1; won = true; toast(1); }
    api.save(); refresh(); return won;
  }
  // v3.185.0：大獎另外送的 1 次（代號「日期#名字」），不算進每天最多 1 次
  function give(tag) { if (!api) return false; const k = today() + '#' + tag, c = data(); if (c.t[k] !== undefined) return false; c.t[k] = 0; c.f[k] = 1; api.save(); refresh(); return true; }
  const langN = () => Math.min(NEED_L, Object.keys(day().l || {}).length);
  const working = () => { if (showOn()) return false; const t = document.getElementById('tab-math'), M = window.PuppyMath; return !document.hidden && !!t && t.offsetParent !== null && !!M && M._t && !['home', 'result'].includes(M._t.view()) && Date.now() - lastAct < IDLE; };
  function tick() {
    if (!api || ov || !working()) return;
    const d = day(); if (data().t[today()] !== undefined) return;
    d.ms += 1000; sinceSave++; if (sinceSave >= 60) { sinceSave = 0; api.save(); } check();
  }
  function toast(lang) {
    try { document.querySelectorAll('.cu-toast').forEach(e => e.remove()); } catch (e) { /* 忽略 */ }
    addStyle(); const b = document.createElement('button'); b.type = 'button'; b.className = 'cu-toast'; b.innerHTML = '🥌 <b>太認真了！送你一次冰壺大師！</b><br><small>' + (lang ? '完成 3 課了！按「🥌 推冰壺」就可以玩' : '先把這一題做完，再到數學教室最上面推冰壺') + '</small>';
    b.onclick = () => b.remove(); document.body.appendChild(b); snd.fanfare(); clearTimeout(toastT); toastT = setTimeout(() => b.remove(), 7000);
  }
  const showOn = () => !!(window.PuppyDemo && window.PuppyDemo.on());   // v3.151.0：👑 老師展示：不限次數，不給星星、不寫進紀錄
  function bannerHtml() {
    if (!api) return ''; addStyle();
    if (showOn()) return `<div class="cu-ban"><span class="cu-ico" aria-hidden="true">🥌</span><div class="cu-tx"><b>冰壺大師（👑 老師展示）</b>　不限次數，隨時可以推。星星只顯示，不加進紀錄。<small class="cu-rule">學生的條件：① 同一天在數學教室完成 ${NEED_N} 門不同的課　② 認真做滿 ${NEED_MIN} 分鐘　③ 國語教室「筆順小教練」得到 ${NEED_W} 顆星（可以分好幾天存）。每天最多 1 次，${KEEP} 天內要用掉。</small></div><button type="button" class="btn btn-orange cu-go" data-curl-open>🥌 推冰壺！</button></div>`;
    const x = need(), n = tickets().length;
    const best = data().n ? `<small>推過 ${data().n} 次，最高 ${data().best || 0}⭐</small>` : '';
    const go = n ? `<button type="button" class="btn btn-orange cu-go" data-curl-open>🥌 推冰壺！${n > 1 ? `（還有 ${n} 次）` : ''}</button>` : '';
    const bar = (v, m, t) => `<span class="cu-pg${v >= m ? ' ok' : ''}"><i style="width:${v / m * 100}%"></i><b>${t} ${v}／${m}${v >= m ? ' ✔' : ''}</b></span>`;
    const left = [x.n < NEED_N ? `再完成 ${NEED_N - x.n} 門不同的課` : '', x.min < NEED_MIN ? `再認真做 ${NEED_MIN - x.min} 分鐘` : '', x.w < NEED_W ? `到國語教室「筆順小教練」再得 ${NEED_W - x.w} 顆星` : ''].filter(Boolean).join('、');
    return `<div class="cu-ban"><span class="cu-ico" aria-hidden="true">🥌</span><div class="cu-tx"><b>冰壺大師</b>　${x.got ? (n ? `你得到推冰壺的機會了！先試推 1 次，再正式推 ${PUSH} 次，分數加起來（每推 0～8⭐）。` : '今天的機會已經用掉了，明天再來！') : `今天${left}，就能玩一次冰壺（連推 ${PUSH} 次，每推 0～8⭐）`}${x.got ? '' : `<div class="cu-bars">${bar(x.n, NEED_N, '📚 不同的課')}${bar(x.min, NEED_MIN, '⏱️ 分鐘')}${bar(x.w, NEED_W, '✍️ 寫字的星星')}</div>`}<small class="cu-rule">條件：① 同一天在數學教室完成 ${NEED_N} 門不同的課　② 認真做滿 ${NEED_MIN} 分鐘　③ 國語教室「筆順小教練」得到 ${NEED_W} 顆星（可以分好幾天存）。每天最多 1 次，${KEEP} 天內要用掉。</small>${best}</div>${go}</div>`;
  }
  // v3.185.0：語言教室（閩南語、日、韓、越、泰）最上面的那一條
  function langBanner() {
    if (!api) return ''; addStyle(); const show = showOn(), n = show ? 1 : tickets().length, k = langN(), got = data().t[today()] !== undefined, rule = `<small class="cu-rule">同一天在閩南語、日語、韓語、越南語、泰語教室一共完成 ${NEED_L} 課就送 1 次（每課兩關都要過，可以混著算）。和數學教室合起來，每天最多 1 次，${KEEP} 天內要用掉。</small>`;
    const tx = show ? '（👑 老師展示）　不限次數，星星只顯示，不加進紀錄。' : n ? `　你有推冰壺的機會！先試推 1 次，再正式推 ${PUSH} 次，分數加起來（每推 0～8⭐）。` : got ? '　今天的機會已經用掉了，明天再來！' : `　今天再完成 ${NEED_L - k} 課，就能玩一次冰壺（連推 ${PUSH} 次，每推 0～8⭐）`;
    return `<div class="cu-ban" data-lang="1"><span class="cu-ico" aria-hidden="true">🥌</span><div class="cu-tx"><b>冰壺大師</b>${tx}${show || n || got ? '' : `<div class="cu-bars"><span class="cu-pg"><i style="width:${k / NEED_L * 100}%"></i><b>📚 今天完成的課 ${k}／${NEED_L}</b></span></div>`}${rule}</div>${n ? `<button type="button" class="btn btn-orange cu-go" data-curl-open>🥌 推冰壺！${!show && n > 1 ? `（還有 ${n} 次）` : ''}</button>` : ''}</div>`;
  }
  function refresh() { document.querySelectorAll('.cu-ban').forEach(b => { b.outerHTML = b.dataset.lang ? langBanner() : bannerHtml(); }); }   // 數學教室和國語教室（v3.150.1）最上面各有一條

  // ── 聲音（全部用 WebAudio 合成；狗狗靜音時不出聲）──
  let ac = null, nb = null, glide = null;
  const quiet = () => !!window.PUPPY_SOUND_OFF;
  function actx() { if (quiet()) return null; try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
  function osc(f0, f1, t0, dur, type, vol, vib) {
    const a = actx(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0; o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3)); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(a) { if (!nb) { nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(); s.buffer = nb; s.loop = true; return s; }
  function hiss(t0, dur, f, q, vol, f1) {
    const a = actx(); if (!a) return; const s = noise(a), b = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur); b.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const snd = {
    push: () => { hiss(0, 0.35, 500, 0.8, 0.35, 1800); osc(150, 70, 0, 0.2, 'sine', 0.25); },
    sweep: () => hiss(0, 0.09, 3200 + Math.random() * 1500, 1.2, 0.22),
    beat: () => { osc(75, 45, 0, 0.13, 'sine', 0.5); osc(68, 42, 0.2, 0.13, 'sine', 0.35); },
    ooh: () => [0, 1, 2, 3].forEach(i => osc(230 + i * 47, 330 + i * 60, i * 0.03, 1.5, 'triangle', 0.045, [5, 5])),
    aww: () => [0, 1, 2].forEach(i => osc(360 + i * 50, 200 + i * 28, i * 0.04, 1.1, 'triangle', 0.055, [5, 6])),
    clap: n => { for (let i = 0; i < n; i++) hiss(i * 0.055 + Math.random() * 0.04, 0.07, 1100 + Math.random() * 1500, 0.9, 0.16); },
    cheer: () => { hiss(0, 2.6, 1300, 0.5, 0.3, 1700); snd.clap(34); [0.2, 0.8, 1.5].forEach(t => { osc(1500, 2600, t, 0.22, 'sine', 0.05); osc(2600, 1900, t + 0.22, 0.25, 'sine', 0.05); }); },
    fanfare: () => [[523, 0], [523, 0.13], [523, 0.26], [784, 0.39], [659, 0.62], [784, 0.76]].forEach((n, i) => osc(n[0], n[0], n[1], i > 4 ? 0.6 : 0.14, 'square', 0.06)),
    good: () => [523, 659, 784, 1047].forEach((f, i) => osc(f, f, i * 0.1, 0.25, 'triangle', 0.14)),
    slip: () => { osc(1300, 260, 0, 0.5, 'sine', 0.13); osc(95, 60, 0.5, 0.2, 'square', 0.12); osc(300, 700, 0.62, 0.12, 'triangle', 0.1); osc(300, 600, 0.78, 0.1, 'triangle', 0.07); },
    fall: () => osc(1500, 180, 0, 0.95, 'sine', 0.13, [7, 25]),
    splash: () => { hiss(0, 0.8, 900, 0.5, 0.5, 300); [0.45, 0.6, 0.72, 0.9].forEach(t => osc(300 + Math.random() * 200, 800, t, 0.08, 'sine', 0.1)); },
    sad: () => [[311, 0], [294, 0.32], [277, 0.64], [262, 0.96]].forEach((n, i) => osc(n[0], i === 3 ? n[0] * 0.9 : n[0], n[1], i === 3 ? 0.9 : 0.28, 'sawtooth', 0.06, i === 3 ? [6, 9] : null)),
    crow: () => [0, 0.75].forEach(t => [0, 0.02].forEach(k => osc(620 - k * 2000, 430, t + k, 0.42, 'sawtooth', 0.06, [38, 90])))
  };
  function glideSnd(v) {
    const a = v > 0 ? actx() : ac;
    if (!a || v <= 0 || quiet()) { if (glide) { try { glide.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); glide.s.stop(ac.currentTime + 0.3); } catch (e) { /* 忽略 */ } glide = null; } return; }
    if (!glide) { const s = noise(a), b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; b.Q.value = 0.7; g.gain.value = 0.0001; s.connect(b); b.connect(g); g.connect(a.destination); s.start(); glide = { s, b, g }; }
    glide.b.frequency.setTargetAtTime(240 + v * 75, a.currentTime, 0.05); glide.g.gain.setTargetAtTime(clamp(v / 10, 0.03, 1) * 0.22, a.currentTime, 0.05);
  }
  function speak(t, rate, pitch) { if (quiet() || !('speechSynthesis' in window)) return; try { const s = window.speechSynthesis, u = new SpeechSynthesisUtterance(t), v = s.getVoices().find(x => /^zh[-_](TW|Hant)/i.test(x.lang)); s.cancel(); u.lang = 'zh-TW'; if (v) u.voice = v; u.rate = rate || 1.05; u.pitch = pitch || 1.4; s.speak(u); } catch (e) { /* 忽略 */ } }

  // ── 冰面和物理 ──
  function iceOf(d) { let h = 7; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = [[0.94, '偏滑', '輕一點推'], [1, '普通', '正常推'], [1.06, '偏澀', '用力一點推']][h % 3], k = [-1, 0, 1][(h >>> 5) % 3]; return { a: a[0], name: a[1], tip: a[2], k, curve: k ? `會慢慢往${k < 0 ? '左' : '右'}彎` : '不會轉彎' }; }
  // 手指速度（每秒推過幾個畫面高）→ 冰壺速度。開 0.3 次方：手稍微不穩，不會差太遠
  const speedOf = s => (s <= 0.02 ? 0 : clamp(V0 * Math.pow(s / 1.8, 0.3), 2, 15));
  const scoreOf = (x, y) => { const d = Math.hypot(x, y - YC); return d >= BAND * 8 ? 0 : 8 - Math.floor(d / BAND); };
  function step(p, dt, ice, sweep) {
    const v = Math.hypot(p.vx, p.vy); if (v < 0.02) { p.vx = p.vy = 0; return false; }
    const on = sweep && p.y > 6, a = A0 * ice.a * (on ? SW : 1), nv = Math.max(0, v - a * dt), k = nv / v;
    p.vx = p.vx * k + ice.k * 0.035 * (on ? 0.4 : 1) * dt * (nv > 0 ? 1 : 0); p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * (0.5 + v * 0.12);
    return nv > 0;
  }
  const off = p => p.y > YE || Math.abs(p.x) > XW;
  function sim(x, vx, vy, ice, sweep) { const p = { x, y: 0, vx, vy, a: 0 }; let n = 0; while (n++ < 5000 && step(p, 1 / 120, ice, sweep)) if (off(p)) return { fall: true, score: 0, x: p.x, y: p.y }; return { fall: false, score: scoreOf(p.x, p.y), x: p.x, y: p.y }; }

  // ── 畫面 ──
  function game(cv, ice, cb) {
    const c = cv.getContext('2d'), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, F = 0, dpr = 1, raf = 0, T = 0, last = 0, dead = false;
    const g = { st: 'aim', p: { x: 0, y: Y0, vx: 0, vy: 0, a: 0 }, z: 0, vz: 0, drag: null, sweep: 0, swN: 0, marks: [], trail: [], bits: [], cheer: 0, slip: 0, t: 0, cam: 0, pop: null, float: 0, crow: -1, power: 0, slow: 1 };
    const cam = { y: 0, h: 0, hor: 0 };
    function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(200, r.height); cv.width = W * dpr; cv.height = H * dpr; F = Math.min(H * 0.95, W * 1.12); }
    function setCam() { const t = g.cam; cam.y = mix(Math.max(Y0, g.p.y - (g.st === 'aim' ? g.p.y - Y0 : 0)) - 5.6, Math.min(YC - 11, g.p.y - 8.8), t); cam.h = mix(clamp(0.56 * H * 5.6 / F, 3.2, 6.5), 12, t); cam.hor = mix(H * 0.2, H * 0.55 - 1.09 * F, t); }
    const P = (x, y, z) => { const d = Math.max(0.7, y - cam.y), s = F / d; return [W / 2 + x * s, cam.hor + (cam.h - (z || 0)) * s, s]; };
    const poly = (pts, col) => { c.beginPath(); pts.forEach((q, i) => { const r = P(q[0], q[1], q[2]); if (i) c.lineTo(r[0], r[1]); else c.moveTo(r[0], r[1]); }); c.closePath(); c.fillStyle = col; c.fill(); };
    const ring = (r, col, x0, y0) => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = P((x0 || 0) + Math.cos(a) * r, (y0 === undefined ? YC : y0) + Math.sin(a) * r); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.fillStyle = col; c.fill(); };
    const ell = (x, y, rx, ry, col, rot) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot || 0, 0, 7); c.fillStyle = col; c.fill(); };
    function penguin(x, y, i) {
      const j = g.cheer > 0 ? Math.abs(Math.sin(T * 9 + i * 1.7)) * 0.5 : Math.max(0, Math.sin(T * 2 + i)) * 0.05, q = P(x, y, j), s = q[2]; if (q[0] < -s || q[0] > W + s || y - cam.y < 1.5) return;
      const X = q[0], Y = q[1], hue = ['#e03131', '#1971c2', '#f08c00', '#2f9e44', '#9c36b5'][i % 5], up = g.cheer > 0;
      ell(X, Y, 0.34 * s, 0.07 * s, 'rgba(20,50,90,.18)'); c.save(); c.translate(X, Y); c.scale(s, s);
      ell(-0.36, up ? -0.85 : -0.45, 0.09, 0.26, '#212b45', up ? -0.5 : 0.35); ell(0.36, up ? -0.85 : -0.45, 0.09, 0.26, '#212b45', up ? 0.5 : -0.35);
      ell(0, -0.52, 0.36, 0.52, '#212b45'); ell(0, -0.44, 0.24, 0.38, '#fff'); ell(-0.1, -0.8, 0.045, 0.055, '#111'); ell(0.1, -0.8, 0.045, 0.055, '#111'); ell(0, -0.7, 0.08, up ? 0.07 : 0.035, '#ff922b'); ell(-0.13, -0.02, 0.11, 0.045, '#ff922b'); ell(0.13, -0.02, 0.11, 0.045, '#ff922b');
      c.fillStyle = hue; c.fillRect(-0.3, -0.63, 0.6, 0.1); c.fillRect(0.12, -0.6, 0.11, 0.3); c.restore();
    }
    function dog() {
      const sw = g.sweep > 0, d = g.st === 'aim' ? 1.5 : 1.25, X0 = g.p.x + 1.15, y = Math.min(YE - 0.6, g.p.y + d + (g.st === 'aim' ? 1.2 : 0)), q = P(clamp(X0, -3, 3.2), y), s = q[2] * 1.15; if (g.st === 'fall' && g.p.y > YE - 1) return;
      const run = g.st === 'slide' && Math.hypot(g.p.vx, g.p.vy) > 0.3, b = run ? Math.sin(T * 16) * 0.05 : Math.sin(T * 3) * 0.02, br = Math.sin(T * (sw ? 34 : run ? 12 : 1.5)) * (sw ? 0.4 : 0.12), fall = clamp(g.slip * 2.2, 0, 1);
      c.save(); c.translate(q[0], q[1]); c.scale(s, s); ell(0, 0, 0.5, 0.1, 'rgba(20,50,90,.2)');
      if (fall) { c.translate(0.1 * fall, -0.12 * fall); c.rotate(fall * 1.5); }
      c.lineCap = 'round'; c.strokeStyle = '#a0522d'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.1, -0.75); c.lineTo(-0.95 + br, -0.06); c.stroke(); c.fillStyle = '#ffd43b'; c.fillRect(-1.2 + br, -0.12, 0.5, 0.13); c.fillStyle = '#f08c00'; c.fillRect(-1.2 + br, -0.15, 0.5, 0.05);
      const leg = run ? Math.sin(T * 18) * 0.12 : 0; ell(-0.14 + leg, -0.1, 0.1, 0.15, '#fff'); ell(0.16 - leg, -0.1, 0.1, 0.15, '#fff');
      ell(0.42, -0.5 + b, 0.1, 0.16, '#e8a24f', 0.6 + Math.sin(T * 14) * 0.4); ell(0, -0.46 + b, 0.34, 0.36, '#e8a24f'); ell(0, -0.4 + b, 0.22, 0.27, '#fff'); c.fillStyle = '#e03131'; c.fillRect(-0.29, -0.8 + b, 0.58, 0.12);
      c.beginPath(); c.moveTo(-0.34, -1.08 + b); c.lineTo(-0.3, -1.5 + b); c.lineTo(-0.06, -1.24 + b); c.closePath(); c.moveTo(0.34, -1.08 + b); c.lineTo(0.3, -1.5 + b); c.lineTo(0.06, -1.24 + b); c.closePath(); c.fillStyle = '#d98b36'; c.fill();
      ell(0, -1.03 + b, 0.37, 0.31, '#e8a24f'); ell(0, -0.93 + b, 0.21, 0.19, '#fff'); ell(0, -1.2 + b, 0.06, 0.13, '#fff'); ell(-0.16, -1.07 + b, 0.05, 0.065, '#2b1a10'); ell(0.16, -1.07 + b, 0.05, 0.065, '#2b1a10'); ell(0, -0.98 + b, 0.065, 0.045, '#2b1a10');
      if (sw || g.cheer > 0) ell(0.03, -0.84 + b, 0.06, 0.09, '#ff6b81'); c.restore();
    }
    function stone(z) {
      const p = g.p, q = P(p.x, p.y, z), s = q[2], tilt = clamp(cam.h / Math.max(2, p.y - cam.y), 0.3, 1.2), ry = SR * clamp(tilt * 0.8, 0.28, 0.9), hh = 0.3 * (1.2 - tilt * 0.55);
      c.save(); c.translate(q[0], q[1]); c.scale(s, s);
      if (g.float) { const b = Math.sin(T * 3) * 0.06; c.translate(0, b); c.rotate(Math.sin(T * 2) * 0.12); ell(0, 0.02, 0.78, 0.36, '#ff6b6b'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ell(Math.cos(a) * 0.62, Math.sin(a) * 0.27, 0.14, 0.1, '#fff'); } }
      else if (!z) ell(0.05, 0.05, SR * 1.12, ry * 1.12, 'rgba(20,50,90,.25)');
      ell(0, 0, SR, ry, '#6c757d'); c.fillStyle = '#868e96'; c.fillRect(-SR, -hh, SR * 2, hh); ell(0, -hh, SR, ry, '#adb5bd'); ell(0, -hh, SR * 0.8, ry * 0.8, '#e03131'); ell(-0.1, -hh - ry * 0.25, SR * 0.4, ry * 0.25, 'rgba(255,255,255,.28)');
      c.lineCap = 'round'; c.strokeStyle = '#ffd43b'; c.lineWidth = 0.13; const hx = Math.cos(p.a) * 0.22, hy = Math.sin(p.a) * 0.22 * (ry / SR); c.beginPath(); c.moveTo(-hx, -hh - 0.13 - hy); c.lineTo(hx, -hh - 0.13 + hy); c.stroke();
      ell(-0.09, -hh - 0.03 + ry * 0.45, 0.035, 0.045, '#fff'); ell(0.09, -hh - 0.03 + ry * 0.45, 0.035, 0.045, '#fff'); c.restore();
    }
    function draw() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); const sh = g.shake > 0 && !calm ? g.shake * 8 : 0; if (sh) c.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
      const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1b2a6b'); sky.addColorStop(0.35, '#4c6ef5'); sky.addColorStop(1, '#a5d8ff'); c.fillStyle = sky; c.fillRect(-20, -20, W + 40, H + 40);
      if (cam.hor > 0) { for (let i = 0; i < 7; i++) { const a = Math.sin(T * 0.6 + i) * 0.3; c.save(); c.globalAlpha = 0.13; c.translate(W * (i + 0.5) / 7, -10); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(-W * 0.07, H * 0.6); c.lineTo(W * 0.07, H * 0.6); c.closePath(); c.fillStyle = ['#fff', '#ffec99', '#ffc9c9'][i % 3]; c.fill(); c.restore(); } }
      const far = P(0, YE + 40), wy = Math.max(-20, far[1]); const sea = c.createLinearGradient(0, wy, 0, H); sea.addColorStop(0, '#74c0fc'); sea.addColorStop(1, '#1971c2'); c.fillStyle = sea; c.fillRect(-20, wy, W + 40, H + 40 - wy);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = cam.y + 2 + i * 1.7, x = ((i * 37) % 17) - 8 + Math.sin(T + i) * 0.4, q = P(x, y, -0.7); c.beginPath(); c.arc(q[0], q[1], 0.35 * q[2], 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
      if ((g.st === 'fall' || g.float) && g.p.y > YE - 0.1) stone(g.z);
      const y1 = cam.y + 0.8; [-1, 1].forEach(k => { poly([[k * 4.3, y1], [k * 7.4, y1], [k * 7.4, YE + 1], [k * 4.3, YE + 1]], '#f1f7ff'); });
      for (let i = 15; i >= 0; i--) { const y = 1 + i * 2; penguin(-5.2, y, i); penguin(5.2, y + 1, i + 3); penguin(-6.4, y + 0.9, i + 6); penguin(6.4, y, i + 9); }
      poly([[-XW, YE], [XW, YE], [XW, YE, -0.5], [-XW, YE, -0.5]], '#a5d8ff'); [-1, 1].forEach(k => poly([[k * XW, y1], [k * XW, YE], [k * XW, YE, -0.5], [k * XW, y1, -0.5]], '#91c9f5'));
      poly([[-XW, y1], [XW, y1], [XW, YE], [-XW, YE]], '#eef8ff'); poly([[-XW, y1], [-XW + 0.12, y1], [-XW + 0.12, YE], [-XW, YE]], '#ff8787'); poly([[XW, y1], [XW - 0.12, y1], [XW - 0.12, YE], [XW, YE]], '#ff8787'); poly([[-XW, YE - 0.15], [XW, YE - 0.15], [XW, YE], [-XW, YE]], '#ff8787');
      for (let i = 1; i < 7; i++) if (i * 4 - 0.05 > cam.y + 1) poly([[-XW, i * 3.4], [XW, i * 3.4], [XW, i * 3.4 + 0.05], [-XW, i * 3.4 + 0.05]], '#d0e8fb');
      if (0 > cam.y + 1) poly([[-XW, 0], [XW, 0], [XW, 0.18], [-XW, 0.18]], '#e03131');
      for (let i = 8; i >= 1; i--) ring(BAND * i, COL[i - 1]);
      const ns = P(0, YC)[2]; if (ns * BAND > 13) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${ns * 0.3}px system-ui,sans-serif`; for (let i = 0; i < 8; i++) { const q = P(0, YC - (i ? BAND * (i + 0.5) : 0)); c.fillStyle = [2, 4, 6].includes(i) ? '#495057' : '#1f2937'; c.fillText(8 - i, q[0], q[1]); } }
      if (g.trail.length > 1) { c.strokeStyle = 'rgba(120,180,230,.55)'; g.trail.forEach((t, i) => { if (!i) return; const a = P(g.trail[i - 1][0], g.trail[i - 1][1]), b = P(t[0], t[1]); if (t[1] < cam.y + 1.2) return; c.lineWidth = 0.35 * b[2]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); }
      g.marks.forEach(mk => { const q = P(mk.x, mk.y); c.strokeStyle = '#212529'; c.lineWidth = Math.max(2, q[2] * 0.06); const r = q[2] * 0.16; c.beginPath(); c.moveTo(q[0] - r, q[1] - r); c.lineTo(q[0] + r, q[1] + r); c.moveTo(q[0] + r, q[1] - r); c.lineTo(q[0] - r, q[1] + r); c.stroke(); });
      if (g.st === 'aim' && !g.drag) { const k = (T * 1.1) % 1, q = P(g.p.x, Y0 + 0.9 + k * 2.4), s = q[2] * 0.35; c.globalAlpha = 1 - k; c.fillStyle = '#f08c00'; c.beginPath(); c.moveTo(q[0], q[1] - s); c.lineTo(q[0] - s, q[1] + s * 0.5); c.lineTo(q[0] + s, q[1] + s * 0.5); c.closePath(); c.fill(); c.globalAlpha = 1; }
      dog(); if (!((g.st === 'fall' || g.float) && g.p.y > YE - 0.1)) stone(g.z);
      g.bits.forEach(b => { c.globalAlpha = clamp(b.l, 0, 1); if (b.r) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.c; c.fillRect(-b.s, -b.s / 2, b.s * 2, b.s); c.restore(); } else ell(b.x, b.y, b.s, b.s, b.c); }); c.globalAlpha = 1;
      if (g.crow >= 0) { const x = W * (1.1 - g.crow * 0.5), y = H * 0.33 + Math.sin(T * 5) * 10, f = Math.sin(T * 14) * 16; c.strokeStyle = '#212529'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 34, y - f); c.quadraticCurveTo(x - 12, y - 8, x, y); c.quadraticCurveTo(x + 12, y - 8, x + 34, y - f); c.stroke(); ell(x, y + 3, 15, 10, '#212529'); c.fillStyle = '#212529'; c.font = '900 24px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText('嘎……嘎……', x + 40, y + 2); }
      map();
      if (g.pop) { const t = clamp((T - g.pop.t) * 3.5, 0, 1), s = t < 0.7 ? t / 0.7 * 1.25 : mix(1.25, 1, (t - 0.7) / 0.3); c.save(); c.translate(W / 2, H * 0.19); c.scale(s, s); c.rotate(-0.04); c.textAlign = 'center'; c.textBaseline = 'middle'; const z = Math.min(W / Math.max(4, g.pop.s.length) * 0.95, H * 0.15, 110); c.font = `900 ${z}px system-ui,"Microsoft JhengHei",sans-serif`; c.lineJoin = 'round'; c.lineWidth = z * 0.2; c.strokeStyle = '#fff'; c.strokeText(g.pop.s, 0, 0); c.lineWidth = z * 0.08; c.strokeStyle = '#3b1426'; c.strokeText(g.pop.s, 0, 0); c.fillStyle = g.pop.c; c.fillText(g.pop.s, 0, 0); c.restore(); }
    }
    // 右邊的小地圖：冰壺在哪裡、試推停在哪裡
    function map() {
      if (g.cam > 0.6) return; const h = Math.min(H * 0.5, 300), w = h * 0.25, x = W - w - 12, y = H * 0.16, k = h / 34, m = (a, b) => [x + w / 2 + a * k, y + h - (b + 3) * k];
      c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = '#1971c2'; c.lineWidth = 3; c.beginPath(); c.rect(x, y, w, h); c.fill(); c.stroke(); for (let i = 8; i >= 1; i--) { const q = m(0, YC); ell(q[0], q[1], BAND * i * k, BAND * i * k, COL[i - 1]); }
      g.marks.forEach(mk => { const q = m(mk.x, mk.y); c.fillStyle = '#212529'; c.font = '900 14px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✕', q[0], q[1]); }); const q = m(g.p.x, g.p.y); ell(q[0], q[1], 6, 6, '#e03131'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    }
    const bit = (x, y, n, o) => { for (let i = 0; i < n; i++) g.bits.push({ x, y, vx: (Math.random() - 0.5) * o.v, vy: -Math.random() * o.v * (o.up || 0.5), l: o.l + Math.random() * 0.4, s: o.s * (0.5 + Math.random()), c: o.c[i % o.c.length], g: o.g, r: o.r, a: Math.random() * 6 }); if (g.bits.length > 500) g.bits.splice(0, g.bits.length - 500); };
    const RB = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#b197fc', '#ffffff'];
    const say = (s, col) => { g.pop = { s, c: col, t: T }; };
    function finish(fell) {
      const p = g.p, sc = fell ? 0 : scoreOf(p.x, p.y); g.st = 'done'; g.t = 0; g.score = sc; glideSnd(0); let msg, voice;
      if (fell) { msg = '噗通！'; voice = '啊！冰壺掉下去了！'; say(msg, '#4dabf7'); snd.splash(); setTimeout(() => !dead && snd.sad(), 700); }
      else if (!sc && p.y < 12) { g.crow = 0; msg = '推不動'; voice = '嗯……再用力一點點嘛！'; say(msg, '#adb5bd'); snd.crow(); }
      else if (!sc) { msg = '圈外！'; voice = p.y < YC ? '哎呀，差一點就進去了！' : '哎呀，太用力了！'; say(msg, '#adb5bd'); snd.aww(); setTimeout(() => !dead && snd.sad(), 800); g.slip = 0.01; }
      else if (sc === 8) { msg = '太神啦！8⭐'; voice = '太神啦！正中紅心！'; say(msg, '#ffd43b'); snd.cheer(); snd.fanfare(); g.cheer = 6; g.shake = 1; g.fire = 5; }
      else if (sc >= 6) { msg = `超厲害！${sc}⭐`; voice = `哇！${sc} 顆星！超厲害！`; say(msg, '#ffd43b'); snd.cheer(); snd.good(); g.cheer = 4; g.fire = 1; }
      else if (sc >= 4) { msg = `好球！${sc}⭐`; voice = `好球！${sc} 顆星！`; say(msg, '#ffa94d'); snd.good(); snd.clap(22); g.cheer = 2.2; }
      else { msg = `差一點點！${sc}⭐`; voice = `差一點點！${sc} 顆星！`; say(msg, '#ff8787'); snd.aww(); setTimeout(() => !dead && snd.slip(), 500); g.slip = 0.01; }
      if (sc >= 4) bit(W / 2, H * 0.35, sc * 14, { v: 620, up: 1, l: 1.6, s: 7, c: RB, g: 520, r: 1 });
      setTimeout(() => !dead && speak(voice), fell ? 500 : 250); cb.stop({ score: sc, fell, x: p.x, y: p.y }); setTimeout(() => !dead && cb.done({ score: sc, fell, x: p.x, y: p.y }), sc === 8 ? 3000 : 2300);
    }
    function upd(dt) {
      T += dt; const p = g.p;
      if (g.st === 'slide') {
        const v = Math.hypot(p.vx, p.vy), inH = Math.hypot(p.x, p.y - YC) < 4.2; g.slow = inH && v < 2.4 && v > 0.02 ? mix(g.slow, 0.5, 0.15) : mix(g.slow, 1, 0.2);
        let left = dt * g.slow, go = true; while (left > 0 && go && !off(p)) { const h = Math.min(1 / 120, left); go = step(p, h, ice, g.sweep > 0); left -= h; }
        g.sweep = Math.max(0, g.sweep - dt); glideSnd(go ? v : 0); if (T - (g.tt || 0) > 0.05) { g.tt = T; g.trail.push([p.x, p.y]); }
        if (p.y > 15 && !g.oo) { g.oo = 1; snd.ooh(); } if (inH && v < 2.6 && T - (g.bt || 0) > 0.62) { g.bt = T; snd.beat(); }
        if (g.sweep > 0) { const q = P(p.x - 0.2, p.y + 1); if (Math.random() < 0.7) bit(q[0], q[1], 2, { v: 140, l: 0.3, s: 3, c: ['#fff', '#d0ebff'], g: 200 }); }
        if (off(p)) { g.st = 'fall'; g.vz = 0; glideSnd(0); snd.fall(); say('啊～～～', '#ff8787'); } else if (!go) finish(false);
      } else if (g.st === 'fall') {
        g.vz -= 9 * dt; g.z += g.vz * dt; p.x += p.vx * dt * 0.7; p.y += p.vy * dt * 0.7; if (g.z < -0.9) { g.z = -0.7; g.float = 1; if (Math.abs(p.x) > XW) p.x = Math.sign(p.x) * Math.max(4, Math.abs(p.x)); else p.y = Math.max(p.y, YE + 1.1); const q = P(p.x, p.y, -0.7); bit(q[0], q[1], 40, { v: 420, up: 1.2, l: 0.7, s: 6, c: ['#fff', '#a5d8ff', '#4dabf7'], g: 900 }); finish(true); }
      }
      const want = g.st === 'aim' ? 0 : smooth((p.y - 13) / 9); g.cam = g.st === 'aim' ? 0 : Math.max(g.cam, mix(g.cam, want, 0.12)); setCam();
      g.cheer = Math.max(0, g.cheer - dt); g.shake = Math.max(0, (g.shake || 0) - dt * 1.4); if (g.slip) g.slip = Math.min(1, g.slip + dt); if (g.crow >= 0) g.crow += dt;
      if (g.fire > 0 && T - (g.ft || 0) > 0.35) { g.ft = T; g.fire--; bit(W * (0.2 + Math.random() * 0.6), H * (0.15 + Math.random() * 0.3), 46, { v: 520, up: 0.7, l: 1, s: 4, c: RB, g: 260 }); hiss(0, 0.4, 700, 0.6, 0.25, 200); }
      g.bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.g || 0) * dt; b.l -= dt; b.a += dt * 6; }); g.bits = g.bits.filter(b => b.l > 0);
    }
    function loop(t) { if (dead) return; raf = requestAnimationFrame(loop); const dt = clamp((t - last) / 1000 || 0, 0, 0.05); last = t; if (cv.clientWidth && (Math.abs(cv.clientWidth - W) > 1 || Math.abs(cv.clientHeight - H) > 1)) size(); upd(dt); draw(); }
    // 手指／滑鼠
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const ground = (sx, sy) => { const s = Math.max(0.05 * F, sy - cam.hor) / cam.h; return [(sx - W / 2) / s, cam.y + F / s]; };
    function launch(s, side) { const v = speedOf(s); if (!v) return false; const p = g.p; p.y = Math.max(p.y, Y0); p.vy = v; p.vx = clamp(side * 0.16, -0.16, 0.16) * v; g.drag = null; g.st = 'slide'; g.power = Math.round(v / 15 * 100); snd.push(); cb.push(g.power); return true; }
    function down(e) {
      if (g.st === 'slide') { g.sw = { x: pos(e), id: e.pointerId, d: 0 }; return; }
      if (g.st !== 'aim' || g.drag) return; const a = pos(e), q = P(g.p.x, g.p.y, 0.2); if (Math.hypot(a[0] - q[0], a[1] - q[1]) > Math.max(70, q[2] * 1.1)) return;
      e.preventDefault(); actx(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } const w = ground(a[0], a[1]); g.drag = { id: e.pointerId, ox: g.p.x - w[0], oy: g.p.y - w[1], h: [[e.timeStamp, a[0], a[1]]] };
    }
    function move(e) {
      const a = pos(e);
      if (g.st === 'slide') { const b = g.sw && g.sw.id === e.pointerId ? g.sw : (g.sw = { x: a, id: e.pointerId, d: 0 }); b.d += Math.hypot(a[0] - b.x[0], a[1] - b.x[1]) / Math.min(W, H); b.x = a; if (b.d > 0.1) { b.d = 0; if (g.p.y > 6) { g.sweep = 0.28; g.swN++; if (performance.now() - (g.st0 || 0) > 85) { g.st0 = performance.now(); snd.sweep(); } } } return; }
      const d = g.drag; if (!d || d.id !== e.pointerId) return; e.preventDefault(); d.h.push([e.timeStamp, a[0], a[1]]); if (d.h.length > 40) d.h.shift(); const w = ground(a[0], a[1]); g.p.x = clamp(w[0] + d.ox, -1.6, 1.6); g.p.y = clamp(w[1] + d.oy, Y0, 0); if (w[1] + d.oy >= 0) release(e.timeStamp);
    }
    function release(now) {   // 用事件自己的時間算速度，電腦卡一下也不會算錯
     
      const d = g.drag; if (!d) return; const z = d.h[d.h.length - 1]; let a = d.h[0]; for (const q of d.h) if (now - q[0] <= 110) { a = q; break; }
      const dt = Math.max(0.03, (now - a[0]) / 1000), up = (a[2] - z[2]) / H / dt, side = (z[1] - a[1]) / Math.max(20, a[2] - z[2]); g.drag = null; if (!(up > 0.05 && a !== z && launch(up, side))) { g.p.y = Y0; cb.weak(); }
    }
    const upH = e => { if (g.drag && g.drag.id === e.pointerId) release(e.timeStamp); };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', upH); cv.addEventListener('pointercancel', e => { if (g.drag && g.drag.id === e.pointerId) { g.drag = null; g.p.y = Y0; } });
    size(); setCam(); draw(); raf = requestAnimationFrame(t => { last = t; loop(t); });
    return { g, launch, upd, draw, W: () => W, H: () => H, P, reset(mark) { Object.assign(g, { st: 'aim', p: { x: 0, y: Y0, vx: 0, vy: 0, a: 0 }, z: 0, vz: 0, drag: null, sweep: 0, trail: [], bits: [], cheer: 0, slip: 0, cam: 0, pop: null, float: 0, crow: -1, oo: 0, fire: 0, sw: null, slow: 1, marks: mark ? g.marks.concat(mark) : g.marks }); setCam(); }, stop() { dead = true; cancelAnimationFrame(raf); glideSnd(0); } };
  }

  // ── 視窗 ──
  function close() { if (!ov) return; if (G) G.stop(); G = null; ov.remove(); ov = null; document.body.classList.remove('cu-on'); try { window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } refresh(); }
  // demo＝true：網址 #curl=demo，一直試推；'show'：老師展示，試推、正式推都和學生一樣，只是不寫紀錄
  function open(demo) {
    if (!api || ov) return false; if (!demo && showOn()) demo = 'show'; const show = demo === 'show', tk = demo ? null : tickets()[0]; if (!demo && !tk) return false;
    addStyle(); const ice = iceOf(today()), D = data(); let real = !demo && D.t[tk] >= 1, k = (!demo && +D.u[tk]) || 0, sum = (!demo && +D.us[tk]) || 0; const got = [];   // k＝正式推了幾次、sum＝累計
    ov = document.createElement('div'); ov.className = 'cu-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '冰壺大師');
    ov.innerHTML = '<canvas class="cu-cv" id="cuCv"></canvas><div class="cu-top"><b class="cu-name">🥌 冰壺大師</b><span class="cu-ice" id="cuIce"></span><button type="button" class="cu-x" id="cuX">✕ 離開</button></div><div class="cu-say" id="cuSay" role="status"></div><div class="cu-end" id="cuEnd" hidden></div>';
    document.body.appendChild(ov); document.body.classList.add('cu-on'); const q = s => ov.querySelector(s), me = ov, say = h => { if (ov === me) q('#cuSay').innerHTML = h; };
    q('#cuIce').innerHTML = `今天的冰面：<b>${ice.name}</b>（${ice.tip}），${ice.curve}`; q('#cuX').onclick = close;
    const aim = () => say(`${real ? `<b class="cu-real">正式第 ${k + 1}／${PUSH} 推</b>${k ? `累計 <b>${sum}⭐</b>　` : ''}` : `<b class="cu-try">${demo && !show ? '老師試玩，不給星星' : '試推，不算分'}</b>`} 按住冰壺<b>往前推，放開</b>！推得越快，滑得越遠。`);
    const cb = {
      weak: () => say('按住冰壺，<b>快快往前推</b>再放開！'),
      push(pw) { if (!demo) { const d = data(); if (real) { d.u[tk] = Math.max(+d.u[tk] || 0, k + 1); if (k + 1 >= PUSH) d.t[tk] = 2; d.n = (d.n || 0) + 1; } else d.t[tk] = Math.max(1, d.t[tk] || 0); api.save(); } say(`力道 <b>${pw}</b>　🧹 用手指<b>左右快速刷</b>，冰壺會滑得更遠、更直！`); },
      stop(r) { if (real) { k++; sum += r.score; got.push(r.score); } if (real && !demo) { const d = data(); d.us[tk] = Math.max(+d.us[tk] || 0, sum); d.best = Math.max(d.best || 0, r.score); d.sum = (d.sum || 0) + r.score; if (r.score) api.award(0, r.score, d.f[tk] ? '' : 'math', `冰壺大師第 ${k} 推：${r.score}⭐`, d.f[tk] ? '語言教室／冰壺大師' : '數學教室／冰壺大師'); api.save(); } say(''); },
      done(r) {
        const dy = r.y - YC, far = Math.abs(dy) < 0.35 ? '前後剛剛好' : dy < 0 ? `短了 ${Math.abs(dy).toFixed(1)} 公尺，要<b>推快一點</b>或多刷冰` : `多了 ${dy.toFixed(1)} 公尺，要<b>推慢一點</b>`, side = Math.abs(r.x) < 0.35 || r.y < 0 ? '' : `，偏${r.x < 0 ? '左' : '右'} ${Math.abs(r.x).toFixed(1)} 公尺`;
        const e = q('#cuEnd'); e.hidden = false; const last = real && k >= PUSH, more = demo ? 1 : tickets().length;
        e.innerHTML = real ? `<div class="cu-big">${r.score ? '⭐'.repeat(r.score) : r.fell ? '🛟' : '💨'}</div><h3>第 ${k} 推：${r.score ? `得到 ${r.score} 顆星！` : r.fell ? '冰壺掉進海裡，0 分' : '沒有停在圈圈裡，0 分'}</h3><p>${r.score === 8 ? '正中紅心！你就是冰壺大師！' : far + side}</p><div class="cu-sum">${last ? `🏁 ${PUSH} 推完成！一共` : '累計'} <b>${sum}⭐</b>${got.length > 1 && got.length === k ? `<small>（${got.join('＋')}）</small>` : ''}${show ? '<small>老師展示，不加進紀錄</small>' : ''}</div><div class="cu-row">${!last ? `<button type="button" class="cu-b" id="cuNext">推第 ${k + 1} 次 🥌</button>` : `${more ? '<button type="button" class="cu-b" id="cuNext">再玩一次 🥌</button>' : ''}<button type="button" class="cu-b soft" id="cuOk">${show ? '結束展示' : sum ? '收下星星' : '回去'}</button>`}</div>` : `<h3>試推：${r.fell ? '掉下去了！' : r.score ? `如果是正式的，就是 ${r.score}⭐` : '停在圈外'}</h3><p>${r.fell ? (Math.abs(r.x) > XW ? '從旁邊掉下去了，要<b>推直一點</b>' : '太用力了，要<b>推慢一點</b>') : far + side}</p><div class="cu-row"><button type="button" class="cu-b" id="cuNext">${demo && !show ? '再試一次' : '正式推！'} 🥌</button></div>`;
        const nx = q('#cuNext'), ok = q('#cuOk'); if (ok) ok.onclick = close; if (nx) { nx.onclick = () => { if (last) { close(); open(show ? 'show' : undefined); return; } if (!demo || show) real = true; e.hidden = true; G.reset(r.fell ? null : { x: r.x, y: r.y }); aim(); }; nx.focus(); }
      }
    };
    G = game(q('#cuCv'), ice, cb); aim(); return true;
  }
  function addStyle() {
    if (document.getElementById('cuCss')) return; const s = document.createElement('style'); s.id = 'cuCss';
    s.textContent = `.cu-ov{position:fixed;inset:0;z-index:9000;background:#1b2a6b;overflow:hidden;overscroll-behavior:contain;font-weight:700}.cu-cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.cu-top{position:absolute;left:10px;right:10px;top:calc(8px + env(safe-area-inset-top));display:flex;gap:10px;align-items:center;flex-wrap:wrap;pointer-events:none}.cu-name{background:#fff;color:#1b2a6b;border-radius:14px;padding:6px 14px;font-size:1.15rem}.cu-ice{background:rgba(255,255,255,.92);color:#1b2a6b;border-radius:14px;padding:6px 12px;font-size:.95rem}.cu-x{margin-left:auto;pointer-events:auto;font:inherit;border:0;border-radius:14px;min-height:44px;padding:6px 16px;background:#3b1426;color:#fff;cursor:pointer}
.cu-say{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:94vw;box-sizing:border-box;background:rgba(255,255,255,.94);color:#24304f;border-radius:16px;padding:9px 16px;text-align:center;font-size:1.05rem;pointer-events:none}.cu-say:empty{display:none}.cu-real,.cu-try{border-radius:10px;padding:2px 10px;color:#fff;background:#c2255c;margin-right:4px}.cu-try{background:#0b7285}
.cu-end{position:absolute;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,92vw);box-sizing:border-box;background:#fff;color:#24304f;border-radius:24px;padding:18px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.35)}.cu-end h3{margin:4px 0;font-size:1.4rem}.cu-end p{margin:6px 0 12px;line-height:1.6}.cu-big{font-size:1.9rem;line-height:1.3}.cu-sum{background:#fff3bf;border-radius:14px;padding:6px 12px;margin:0 0 12px;font-size:1.15rem}.cu-sum b{font-size:1.5rem}.cu-sum small{display:block}.cu-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.cu-b{font:inherit;font-size:1.1rem;border:0;border-radius:16px;min-height:52px;padding:8px 22px;background:#e8590c;color:#fff;cursor:pointer}.cu-b.soft{background:#e7ecf5;color:#24304f}
.cu-ban{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(100deg,#d0ebff,#fff 60%,#ffe3e3);border:3px solid #74c0fc;border-radius:18px;padding:10px 14px;margin:0 0 12px;color:#24304f}.cu-ico{font-size:2.1rem}.cu-tx{flex:1 1 240px;line-height:1.55}.cu-tx small{display:block}.cu-go{min-height:52px;font-size:1.1rem}.cu-bars{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.cu-pg{position:relative;flex:1 1 150px;max-width:260px;height:28px;border-radius:14px;background:#fff;border:2px solid #a5d8ff;overflow:hidden}.cu-pg i{position:absolute;inset:0 auto 0 0;background:#a5d8ff}.cu-pg.ok i{background:#b2f2bb}.cu-pg b{position:relative;display:block;text-align:center;font-size:.9rem;line-height:24px}
.cu-toast{position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:8800;font:inherit;background:#fff;color:#24304f;border:4px solid #4dabf7;border-radius:20px;padding:12px 22px;box-shadow:0 10px 30px rgba(0,0,0,.3);cursor:pointer;max-width:92vw}
@media (max-width:600px){.cu-ice{order:3;font-size:.85rem}.cu-say{font-size:.95rem}}`; document.head.appendChild(s);
  }

  function mount(h) {
    api = h; const act = () => { lastAct = Date.now(); };
    ['pointerdown', 'keydown'].forEach(k => document.addEventListener(k, act, true)); document.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') act(); }, { capture: true, passive: true });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-curl-open]'); if (b) open(); }); setInterval(tick, 1000);
  }
  const want = () => location.hash === '#curl=demo';
  window.PuppyCurl = {
    mount, learn, check: () => !!api && check(), bannerHtml, langBanner, lesson, give, langN, open, close, isOpen: () => !!ov, want, tickets,
    _t: { data, day, tick, check, need, iceOf, speedOf, scoreOf, sim, game: () => G, act: () => { lastAct = Date.now(); }, V0, K: { NEED_N, NEED_MIN, KEEP, PUSH, YC, YE, XW, BAND },
      checkAll() {
        const e = [], ice = { a: 1, k: 0 }, seen = new Set(); for (let v = 5; v < 15; v += 0.02) { const r = sim(0, 0, v, ice); seen.add(r.score); if (r.fall) seen.add('fall'); }
        for (let i = 0; i <= 8; i++) if (!seen.has(i)) e.push('推不出 ' + i); if (!seen.has('fall')) e.push('不會掉下去'); if (sim(0, 0, V0, ice).score !== 8) e.push('中心'); if (!(sim(0, 0, 8.5, ice, true).y > sim(0, 0, 8.5, ice).y + 1)) e.push('刷冰沒有變遠'); if (!sim(0, 1.6, 12, ice).fall) e.push('不會從旁邊掉'); if (speedOf(0) !== 0 || Math.abs(speedOf(1.8) - V0) > 1e-9) e.push('力道'); return e;
      } }
  };
})();
