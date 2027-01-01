// 《汪汪小精靈 學習小伙伴》🔤 英語猜字（v3.49.0，益智挑戰）
// 猜一個英文單字，6 次內猜中。每猜一次，字母會變色：
//   🟩 綠色＝這個字母對、位置也對；🟨 黃色＝有這個字母，但位置不對；⬜ 灰色＝沒有這個字母
// 題目和可以猜的字，都來自英語闖關的單字庫（vocab_data.js，已經過 vocab_filter.js 過濾不適合的字）。
//   ・答案只出國小常用字（單字庫第 1～2 級的名詞、動詞、形容詞）
//   ・猜的字要在單字庫裡（才不會亂按字母）
//   ・猜中以後顯示中文意思，可以按 🔊 聽發音
(function () {
  'use strict';

  const LEVELS = [
    { id: 'wd3', len: 3, cn: true, name: '3 個字母（看中文）', short: '🐣 3 個字母', desc: '有中文提示，照中文猜英文', stars: 1, xp: 4, per: 3 },
    { id: 'wd4', len: 4, cn: false, name: '4 個字母', short: '🐥 4 個字母', desc: '6 次內猜中', stars: 2, xp: 8, per: 3 },
    { id: 'wd5', len: 5, cn: false, name: '5 個字母', short: '🦅 5 個字母', desc: '經典版，6 次內猜中', stars: 3, xp: 12, per: 3 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const MAX = 6;
  const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const FUNC = new Set(['art', 'prep', 'conj', 'pron', 'aux', 'det', 'int', 'interj']);
  // 不出當答案的字（可以猜，但不會是題目）：對小學生不合適或負面的字
  const NOT_ANSWER = new Set(['die', 'war', 'gun', 'kill', 'dead', 'drug', 'beer', 'wine', 'death', 'blood', 'shoot', 'wound', 'evil', 'ugly', 'fat',
    'hate', 'crime', 'smoke', 'cheat', 'thief', 'china', 'self', 'data', 'user', 'term', 'role', 'debt', 'tax', 'fee', 'eve', 'sir', 'guy', 'lie', 'ill', 'fool', 'rude', 'deaf', 'blind', 'pray', 'soul', 'fate', 'mass', 'firm', 'unit', 'male', 'media', 'legal', 'trial', 'judge', 'major', 'minor', 'liver', 'organ', 'nerve', 'marry']);

  // ── 單字庫 ──
  let BANK = null;   // { answers: {3:[字], …}, valid: Set, info: {字: {z, ph}} }
  function bank() {
    if (BANK) return BANK;
    const W = (window.VOCAB_CEEC && window.VOCAB_CEEC.words) || [];
    const answers = { 3: [], 4: [], 5: [] }, valid = new Set(), info = {};
    W.forEach(w => {
      const s = String(w.s || '').toLowerCase();
      if (!/^[a-z]{3,5}$/.test(s)) return;
      valid.add(s);
      if (!info[s]) info[s] = { z: w.z || '', ph: w.ph || '' };
      const pos = String(w.p || '').split('/')[0].replace(/[. ()]/g, '');
      // 答案：國小常用（1～2 級）、而且是名詞、動詞、形容詞；w.w 和 w.s 一樣（沒有 a/an、Mr./Mister 這種）
      if (w.l <= 2 && String(w.w || '').toLowerCase() === s && ['n', 'v', 'adj'].includes(pos) && !FUNC.has(pos) && !NOT_ANSWER.has(s)) answers[s.length].push(s);
    });
    Object.keys(answers).forEach(k => { answers[k] = Array.from(new Set(answers[k])); });
    BANK = { answers, valid, info };
    return BANK;
  }
  // 每一格的顏色（處理重複字母：先算綠色，再用剩下的字母算黃色）
  function grade(answer, guess) {
    const res = Array(guess.length).fill('no');
    const left = {};
    for (let i = 0; i < answer.length; i++) {
      if (guess[i] === answer[i]) res[i] = 'ok';
      else left[answer[i]] = (left[answer[i]] || 0) + 1;
    }
    for (let i = 0; i < guess.length; i++) {
      if (res[i] === 'ok') continue;
      if (left[guess[i]]) { res[i] = 'near'; left[guess[i]]--; }
    }
    return res;
  }
  function starsFor(lv, n, usedCn) {
    let s = n <= 4 ? lv.stars : lv.stars - 1;
    if (usedCn && !lv.cn) s--;
    return Math.max(1, s);
  }

  let ctx = null;
  let g = null;   // { lv, answer, cur, rows:[{w, r}], keys:{a:'ok'}, cn, started, done, won, result, msg }
  const lastAns = {};

  function start(id) {
    const lv = BY_ID[id];
    const B = bank();
    if (!lv || !B.answers[lv.len].length) return;
    const list = B.answers[lv.len];
    let a = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && a === lastAns[id]) a = list[(list.indexOf(a) + 1) % list.length];
    lastAns[id] = a;
    g = { lv, answer: a, cur: '', rows: [], keys: {}, cn: lv.cn, started: 0, done: false, won: false, result: null, msg: '' };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const B = bank();
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-wd="${lv.id}" ${B.answers[lv.len].length ? '' : 'disabled'}>
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🔤 英語猜字</h3>
      <p class="section-sub" style="margin-top:0;">猜一個英文單字，<b>6 次內</b>猜中！每猜一次字母會變色：
        <b class="wd-chip ok">綠</b> 字母對、位置也對　<b class="wd-chip near">黃</b> 有這個字母但位置不對　<b class="wd-chip no">灰</b> 沒有這個字母。
        猜的字要是真的英文單字（英語單字闖關單字庫裡的字），猜中以後會告訴你中文意思。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function playHtml() {
    const lv = g.lv;
    return `
      <div class="card-box pz-play wd-play">
        <div class="pz-top">
          <b class="pz-title">🔤 英語猜字：${ctx.esc(lv.name)}</b>
          <span class="pz-stat">⏱ <span id="wdTime">0 秒</span></span>
          <button class="btn btn-soft pz-quit" id="wdQuit">🏠 回益智選單</button>
        </div>
        <div class="wd-cn" id="wdCn"></div>
        <div class="pz-msg" id="wdMsg"></div>
        <div class="wd-grid" id="wdGrid" style="--n:${lv.len}"></div>
        <div class="wd-kb" id="wdKb"></div>
        <div class="pz-tools">
          ${lv.cn ? '' : '<button class="btn btn-soft" id="wdCnBtn">💡 看中文意思（少 1 顆星）</button>'}
        </div>
        <div class="pz-result" id="wdResult" hidden></div>
      </div>`;
  }
  function paint() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    const lv = g.lv, B = bank();
    const grid = pane.querySelector('#wdGrid');
    if (grid) {
      let h = '';
      for (let r = 0; r < MAX; r++) {
        const row = g.rows[r];
        const word = row ? row.w : (r === g.rows.length && !g.done ? g.cur : '');
        for (let i = 0; i < lv.len; i++) {
          const ch = word[i] || '';
          h += `<div class="wd-cell${row ? ' ' + row.r[i] : ch ? ' typed' : ''}">${ch.toUpperCase()}</div>`;
        }
      }
      grid.innerHTML = h;
    }
    const kb = pane.querySelector('#wdKb');
    if (kb) kb.innerHTML = ROWS.map((row, ri) => `<div class="wd-kb-row">${ri === 2 ? '<button class="wd-key wide" data-key="enter">送出</button>' : ''}${row.split('').map(c => `<button class="wd-key ${g.keys[c] || ''}" data-key="${c}">${c.toUpperCase()}</button>`).join('')}${ri === 2 ? '<button class="wd-key wide" data-key="back">⌫</button>' : ''}</div>`).join('');
    const cn = pane.querySelector('#wdCn');
    if (cn) cn.innerHTML = g.cn || g.done ? `📖 中文意思：<b>${ctx.esc((B.info[g.answer] || {}).z || '')}</b>` : '';
    const cb = pane.querySelector('#wdCnBtn'); if (cb) cb.disabled = g.done || g.cn;
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#wdMsg');
    if (!m) return;
    m.textContent = t || `打 ${g.lv.len} 個字母，按「送出」。還可以猜 ${MAX - g.rows.length} 次。`;
    m.className = 'pz-msg' + (cls || (t && t.startsWith('⚠') ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#wdTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    pane.querySelector('#wdKb').addEventListener('click', ev => { const b = ev.target.closest('[data-key]'); if (b) key(b.dataset.key); });
    const cb = pane.querySelector('#wdCnBtn');
    if (cb) cb.addEventListener('click', () => { if (g.done || g.cn) return; g.cn = true; g.usedCn = true; paint(); });
    pane.querySelector('#wdQuit').addEventListener('click', async () => { if (g.rows.length && !g.done && !await PuppyAsk('要離開這一局嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function key(k) {
    if (!g || g.done) return false;
    if (k === 'enter') return submit();
    if (k === 'back') { g.cur = g.cur.slice(0, -1); g.msg = ''; paint(); return true; }
    if (!/^[a-z]$/.test(k) || g.cur.length >= g.lv.len) return false;
    if (!g.started) g.started = Date.now();
    g.cur += k; g.msg = '';
    paint();
    return true;
  }
  function submit() {
    const lv = g.lv, B = bank(), w = g.cur;
    if (w.length !== lv.len) { g.msg = `⚠ 要打滿 ${lv.len} 個字母喔！`; paint(); return false; }
    if (!B.valid.has(w)) { g.msg = `⚠「${w.toUpperCase()}」不在單字庫裡，換一個真的英文單字試試。`; paint(); return false; }
    const r = grade(g.answer, w);
    g.rows.push({ w, r });
    const rank = { no: 1, near: 2, ok: 3 };
    w.split('').forEach((c, i) => { if (!g.keys[c] || rank[r[i]] > rank[g.keys[c]]) g.keys[c] = r[i]; });
    g.cur = ''; g.msg = '';
    if (w === g.answer) return finish(true);
    if (g.rows.length >= MAX) return finish(false);
    paint();
    return true;
  }
  function speak(w) {
    try {
      if (!window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(w);
      u.lang = 'en-US'; u.rate = 0.85;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* 沒有發音功能就算了 */ }
  }
  function finish(won) {
    g.done = true; g.won = won; g.endAt = Date.now(); paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    if (won) {
      const stars = starsFor(g.lv, g.rows.length, g.usedCn);
      const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.rows.length);
      g.result = Object.assign({ sec, n: g.rows.length }, r);
    } else g.result = { lost: true };
    paint();
    showResult();
    return true;
  }
  function showResult() {
    const box = ctx.pane.querySelector('#wdResult'), r = g.result, B = bank();
    if (!box || !r) return;
    const inf = B.info[g.answer] || {};
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">${r.lost ? '😵 6 次用完了' : '🎉 猜中了！'}</div>
      <p class="wd-ans"><b>${g.answer.toUpperCase()}</b> ${inf.ph ? `<span class="wd-ph">/${ctx.esc(inf.ph)}/</span>` : ''} <button class="btn btn-soft" id="wdSay">🔊 聽發音</button></p>
      <p>中文意思：<b>${ctx.esc(inf.z || '')}</b></p>
      ${r.lost ? '<p class="ty-note">沒關係！記住這個字，下次就會了。再挑戰一次吧！</p>' : `
      <div class="ty-result-grid">
        <div><b>${r.n}</b><span>猜了幾次</span></div>
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>`}
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="wdHome">🏠 回益智選單</button><button class="btn btn-orange" id="wdAgain">🔁 再猜一個</button></div>`;
    box.querySelector('#wdSay').addEventListener('click', () => speak(g.answer));
    box.querySelector('#wdHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#wdAgain').addEventListener('click', () => start(g.lv.id));
    say(r.lost ? `答案是 ${g.answer.toUpperCase()}。` : '🎉 太厲害了！', ' ');
    speak(g.answer);
  }
  function onKey(ev) {
    if (!g || g.done || !ctx.pane || !ctx.pane.querySelector('#wdKb') || !ctx.pane.getClientRects().length) return;
    if (ev.target && /input|textarea/i.test(ev.target.tagName)) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (/^[a-z]$/.test(k)) { ev.preventDefault(); key(k); }
    else if (ev.key === 'Backspace') { ev.preventDefault(); key('back'); }
    else if (ev.key === 'Enter') { ev.preventDefault(); key('enter'); }
  }

  let ticker = 0;
  const api = {
    attach(c) {
      ctx = c;
      window.addEventListener('keydown', onKey);
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-wd]').forEach(b => b.addEventListener('click', () => start(b.dataset.wd)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { },
    LEVELS,
    _t: { bank, grade, starsFor, start, key, submit, game: () => g, BY_ID }
  };
  window.PuppyWord = api;
})();
