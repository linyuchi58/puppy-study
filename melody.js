// 《汪汪小精靈 學習小伙伴》🎹 小狗木琴（v3.54.0，益智挑戰：音樂＋記憶）
// 狗狗先敲一段旋律，學生照著敲一樣的音。答對了旋律會多一個音，敲到目標長度就過關。
//   ・木琴的音：Do Re Mi Fa Sol La Si Do（C4～C5），每個音有自己的顏色
//   ・電腦鍵盤可以按 1～8（對應左到右的琴鍵）
//   ・「🔁 再聽一次」免費；敲錯會扣一顆 ❤️，再聽一次同一段；❤️ 用完這局就結束，可以重來
//   ・「只聽聲音」關：狗狗敲的時候琴鍵不會亮，要用耳朵分辨音高
//   ・「小星星」關：旋律是傳統兒歌《小星星》（公共領域），一次多一個音，敲完整首就過關
// 音樂是遊戲內容，所以就算狗狗靜音（PUPPY_SOUND_OFF）木琴照樣會出聲（畫面會提醒）
(function () {
  'use strict';

  const NOTES = [
    { n: 'Do', f: 261.63, c: '#ef4444' },
    { n: 'Re', f: 293.66, c: '#f97316' },
    { n: 'Mi', f: 329.63, c: '#eab308' },
    { n: 'Fa', f: 349.23, c: '#22c55e' },
    { n: 'Sol', f: 392.0, c: '#14b8a6' },
    { n: 'La', f: 440.0, c: '#3b82f6' },
    { n: 'Si', f: 493.88, c: '#8b5cf6' },
    { n: 'Do', f: 523.25, c: '#ec4899', hi: true }
  ];
  // 小星星（傳統兒歌，公共領域）：Do Do Sol Sol La La Sol｜Fa Fa Mi Mi Re Re Do
  const TWINKLE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];

  // keys：用到哪幾個琴鍵（NOTES 的編號）；goal：敲對幾個音就過關；dark：狗狗敲的時候琴鍵不亮；song：固定旋律
  const LEVELS = [
    { id: 'ml1', keys: [0, 2, 4], goal: 5, name: '3 個音暖身', short: '🎹 3 個音', desc: 'Do Mi Sol，敲對 5 個音', stars: 1, xp: 3, per: 3 },
    { id: 'ml2', keys: [0, 1, 2, 3, 4], goal: 6, name: '5 個音', short: '🎹 5 個音', desc: 'Do～Sol，敲對 6 個音', stars: 2, xp: 6, per: 2 },
    { id: 'ml3', keys: [0, 1, 2, 3, 4, 5, 6, 7], goal: 7, name: '8 個音', short: '🎹 整排木琴', desc: '8 個音，敲對 7 個音', stars: 3, xp: 10, per: 2 },
    { id: 'ml4', keys: [0, 1, 2, 3, 4, 5], goal: TWINKLE.length, song: TWINKLE, name: '兒歌小星星', short: '🌟 小星星', desc: '一次多一個音，敲完整首', stars: 3, xp: 10, per: 2 },
    { id: 'ml5', keys: [0, 2, 4, 7], goal: 5, dark: true, name: '只聽聲音', short: '👂 只聽聲音', desc: '琴鍵不會亮，用耳朵分高低', stars: 4, xp: 15, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const LIVES = 3;

  // ── 聲音：自己合成的木琴聲（基音＋高泛音，敲下去很快變小） ──
  let ac = null;
  function audio() {
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function ring(k, dur) {
    const a = audio(); if (!a) return;
    const f = NOTES[k].f, t = a.currentTime + 0.01, d = dur || 0.9;
    [[1, 0.32, 'sine'], [4, 0.06, 'sine'], [10, 0.025, 'triangle']].forEach(([m, v, type], i) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i ? d * 0.25 : d));
      o.connect(g); g.connect(a.destination);
      o.start(t); o.stop(t + d + 0.05);
    });
  }
  const fx = k => { try { window.PuppyFx && window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };

  // 隨機旋律：不會同一個音連三次，相鄰兩個音多半不跳太遠（比較像歌，也比較好記）
  function makeSeq(lv, len, rnd) {
    rnd = rnd || Math.random;
    if (lv.song) return lv.song.slice(0, len);
    const s = [];
    while (s.length < len) {
      let k = lv.keys[Math.floor(rnd() * lv.keys.length)];
      const n = s.length;
      if (n >= 2 && s[n - 1] === k && s[n - 2] === k) continue;
      if (n && lv.keys.length > 4 && Math.abs(lv.keys.indexOf(k) - lv.keys.indexOf(s[n - 1])) > 3 && rnd() < 0.6) continue;
      s.push(k);
    }
    return s;
  }
  function starsFor(lv, misses) { return Math.max(1, lv.stars - (misses >= 2 ? 2 : misses)); }
  function gap(len) { return Math.max(330, 560 - len * 25); }   // 越長敲得越快一點

  let ctx = null;
  let g = null;   // { lv, seq, len, pos, phase:'listen'|'play'|'over', lives, misses, started, done, result, msg }
  let timers = [];
  function clearTimers() { timers.forEach(t => clearTimeout(t)); timers = []; }
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    clearTimers();
    const len = 2;   // 從 2 個音開始，每答對一段多 1 個
    g = { lv, full: makeSeq(lv, lv.goal + 2), len, pos: 0, phase: 'ready', lives: LIVES, misses: 0, started: 0, done: false, result: null, msg: '', best: 0 };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-melody="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🎹 小狗木琴</h3>
      <p class="section-sub" style="margin-top:0;">狗狗先敲一段旋律，<b>仔細聽、仔細看</b>，再照著敲一樣的音。答對了旋律會<b>多一個音</b>，敲到目標長度就過關！
        敲錯會扣一顆 ❤️，可以按「🔁 再聽一次」。電腦可以按鍵盤 <b>1～8</b>。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>
      <p class="section-sub">🎼 小祕訣：把旋律在心裡<b>唱出來</b>（Do Mi Sol…）比只記顏色更好記。音越往右越高。</p>`;
  }
  function keysOf() { return g.lv.keys; }
  function playHtml() {
    const hearts = '❤️'.repeat(g.lives) + '🤍'.repeat(LIVES - g.lives);
    return `
      <div class="card-box pz-play ml-play">
        <div class="pz-top">
          <b class="pz-title">🎹 小狗木琴：${ctx.esc(g.lv.name)}</b>
          <span class="pz-stat">🎵 <span id="mlLen">${Math.min(g.len, g.lv.goal)}</span>／${g.lv.goal} 個音</span>
          <span class="pz-stat" id="mlLives">${hearts}</span>
          <button class="btn btn-soft pz-quit" id="mlQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="mlMsg"></div>
        <div class="ml-dots" id="mlDots"></div>
        <div class="ml-xylo${g.lv.dark ? ' dark' : ''}" id="mlXylo">${keysOf().map((k, i) => {
          const N = NOTES[k];
          return `<button class="ml-key" data-key="${k}" style="--c:${N.c};--h:${100 - k * 6}%" aria-label="${N.n}${N.hi ? '（高音）' : ''}"><span class="ml-pin"></span><b>${N.n}${N.hi ? '˙' : ''}</b><small>${i + 1}</small><span class="ml-pin"></span></button>`;
        }).join('')}</div>
        <div class="pz-tools">
          <button class="btn btn-orange" id="mlGo">▶ 開始聽</button>
          <button class="btn btn-soft" id="mlAgain">🔁 再聽一次</button>
        </div>
        ${window.PUPPY_SOUND_OFF ? '<p class="section-sub pz-tip">🔈 狗狗設定成靜音，但木琴是遊戲的一部分，還是會出聲喔（請把平板音量打開）。</p>' : '<p class="section-sub pz-tip">🔊 請把音量打開。</p>'}
        <div class="pz-result" id="mlResult" hidden></div>
      </div>`;
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#mlMsg');
    if (!m) return;
    m.textContent = t;
    m.className = 'pz-msg' + (cls ? ' ' + cls : '');
  }
  function paint() {
    const p = ctx.pane;
    if (!p || !g) return;
    const dots = p.querySelector('#mlDots');
    if (dots) {
      const len = Math.min(g.len, g.lv.goal);
      dots.innerHTML = Array.from({ length: len }, (_, i) => {
        const k = g.full[i];
        const shown = g.phase === 'play' && i < g.pos;
        return `<i class="${shown ? 'ok' : ''}" style="${shown ? 'background:' + NOTES[k].c : ''}"></i>`;
      }).join('');
    }
    const ln = p.querySelector('#mlLen'); if (ln) ln.textContent = Math.min(g.len, g.lv.goal);
    const lv = p.querySelector('#mlLives'); if (lv) lv.textContent = '❤️'.repeat(g.lives) + '🤍'.repeat(LIVES - g.lives);
    const go = p.querySelector('#mlGo'), ag = p.querySelector('#mlAgain');
    if (go) { go.style.display = (g.phase === 'ready' || g.phase === 'over') ? '' : 'none'; go.textContent = g.phase === 'over' ? '🔄 重來一局' : '▶ 開始聽'; }
    if (ag) { ag.style.display = (g.phase === 'ready' || g.phase === 'over' || g.done) ? 'none' : ''; ag.disabled = g.phase !== 'play'; }
    p.querySelectorAll('.ml-key').forEach(b => { b.disabled = g.phase !== 'play'; });
  }
  function flash(k, ms) {
    const b = ctx.pane && ctx.pane.querySelector(`.ml-key[data-key="${k}"]`);
    if (!b) return;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    later(() => b.classList.remove('on'), ms || 260);
  }

  // 狗狗敲旋律（listen 階段不能按）
  function listen() {
    if (!g || g.done) return;
    clearTimers();
    g.phase = 'listen'; g.pos = 0;
    paint();
    say(g.lv.dark ? '👂 仔細聽（琴鍵不會亮）…' : '👂 仔細聽、仔細看…');
    const len = Math.min(g.len, g.lv.goal), step = gap(len);
    for (let i = 0; i < len; i++) {
      later(() => { if (!g) return; ring(g.full[i]); if (!g.lv.dark) flash(g.full[i], step * 0.6); }, 450 + i * step);
    }
    later(() => { if (!g || g.done) return; g.phase = 'play'; g.pos = 0; paint(); say(`🎶 換你了！照著敲 ${len} 個音。`); }, 450 + len * step + 150);
  }
  function hit(k) {
    if (!g || g.phase !== 'play' || g.done) return false;
    ring(k, 0.7);
    flash(k, 200);
    if (!g.started) g.started = Date.now();
    const want = g.full[g.pos];
    if (k !== want) {
      g.lives--; g.misses++;
      fx('bad');
      if (g.lives <= 0) {
        clearTimers();
        g.phase = 'over'; paint();
        say(`😿 ❤️ 用完了。剛剛那一段是：${Array.from({ length: Math.min(g.len, g.lv.goal) }, (_, i) => NOTES[g.full[i]].n).join(' ')}。再試一次吧！`, 'warn');
        return false;
      }
      g.phase = 'wait'; paint();
      say(`⚠ 第 ${g.pos + 1} 個音是 ${NOTES[want].n}${NOTES[want].hi ? '（高音）' : ''}，你敲到 ${NOTES[k].n}。再聽一次同一段…`, 'warn');
      later(listen, 1500);
      return false;
    }
    g.pos++;
    paint();
    const len = Math.min(g.len, g.lv.goal);
    if (g.pos >= len) {
      g.best = Math.max(g.best, len);
      if (len >= g.lv.goal) { finish(); return true; }
      g.phase = 'wait';
      say(`👍 對了！下一段多一個音（${len + 1} 個）。`, 'good');
      g.len++;
      later(listen, 1100);
    }
    return true;
  }
  function finish() {
    if (!g || g.done) return;
    g.done = true; g.phase = 'done';
    const sec = Math.max(1, Math.round((Date.now() - (g.started || Date.now())) / 1000));
    const stars = starsFor(g.lv, g.misses);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.misses);
    g.result = Object.assign({ sec, misses: g.misses }, r);
    paint();
    // 過關獎勵：整段完整再敲一次
    if (g.lv.song) g.full.slice(0, g.lv.goal).forEach((k, i) => later(() => { ring(k, 0.6); flash(k, 200); }, i * 300)); else fx('win');
    showResult();
  }
  function showResult() {
    const box = ctx.pane && ctx.pane.querySelector('#mlResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 ${g.lv.song ? '整首小星星敲完了！' : '過關！耳朵好厲害！'}</div>
      <div class="ty-result-grid">
        <div><b>${g.lv.goal}</b><span>個音</span></div>
        <div><b>${r.misses}</b><span>敲錯${r.misses ? '' : ' 🏅'}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      <p class="ty-note">這一段旋律：${g.full.slice(0, g.lv.goal).map(k => NOTES[k].n).join(' ')}</p>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="mlHome">🏠 回益智選單</button><button class="btn btn-orange" id="mlRe">🔁 再玩一次</button></div>`;
    box.querySelector('#mlHome').addEventListener('click', () => { clearTimers(); g = null; ctx.back(); });
    box.querySelector('#mlRe').addEventListener('click', () => start(g.lv.id));
    say(r.misses ? '完成！下次試試看一次都不敲錯？' : '🏅 一次都沒敲錯！', 'good');
    try { window.PuppyFx && window.PuppyFx.confetti(box); } catch (e) { /* 忽略 */ }
  }
  function onKey(ev) {
    if (!g || g.phase !== 'play' || !ctx.pane || !ctx.pane.getClientRects().length) return;
    if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    const i = '12345678'.indexOf(ev.key);
    if (i < 0 || i >= g.lv.keys.length) return;
    ev.preventDefault();
    hit(g.lv.keys[i]);
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint();
    if (g.phase === 'ready') say('準備好了就按「▶ 開始聽」。');
    else if (g.phase === 'listen' || g.phase === 'wait') { clearTimers(); g.phase = 'ready'; paint(); say('按「▶ 開始聽」繼續。'); }
    else if (g.phase === 'play') say('換你敲！');
    pane.querySelector('#mlXylo').addEventListener('pointerdown', ev => {
      const b = ev.target.closest('.ml-key');
      if (!b || b.disabled) return;
      ev.preventDefault();
      hit(+b.dataset.key);
    });
    pane.querySelector('#mlGo').addEventListener('click', () => {
      audio();   // iPad：要在按下去的當下開聲音
      if (g.phase === 'over') { start(g.lv.id); listen(); return; }
      listen();
    });
    pane.querySelector('#mlAgain').addEventListener('click', () => { audio(); if (g.phase === 'play') listen(); });
    pane.querySelector('#mlQuit').addEventListener('click', async () => {
      if (g.started && !g.done && g.phase !== 'over' && !await PuppyAsk('要離開這一局嗎？')) return;
      clearTimers(); g = null; ctx.back();
    });
    if (g.done && g.result) showResult();
    ctx.focus();
  }

  let keyOn = false;
  const api = {
    attach(c) {
      ctx = c;
      if (!keyOn) { keyOn = true; window.addEventListener('keydown', onKey); }
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-melody]').forEach(b => b.addEventListener('click', () => { audio(); start(b.dataset.melody); }));
    },
    render() { if (g) render(); else ctx.back(); },
    // 「玩中」＝開了一局、還沒過關也還沒輸掉（每日遊戲時間只在玩中計算；閒置 30 秒會自動暫停，由 playtime.js 處理）
    isPlaying() { return !!g && !g.done && g.phase !== 'over'; },
    hide() { clearTimers(); if (g && (g.phase === 'listen' || g.phase === 'wait')) g.phase = 'ready'; },
    LEVELS,
    _t: { NOTES, TWINKLE, makeSeq, starsFor, start, hit, listen, game: () => g, BY_ID, clearTimers, setPhase: p => { if (g) { clearTimers(); g.phase = p; } } }
  };
  window.PuppyMelody = api;
})();
