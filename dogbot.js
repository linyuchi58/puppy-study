// 《汪汪小精靈 學習小伙伴》🤖 小狗程式迷宮（v3.49.0，益智挑戰）
// 不用打字的程式設計：把指令積木排好，按「▶ 執行」，狗狗就照著做，要撿到全部的骨頭 🦴。
//   指令：⬆ 前進一格、↰ 左轉、↱ 右轉、🦴 撿骨頭（要站在骨頭上）、🔁 小程式（執行一次「小程式」裡的指令）
//   ・第 6 關開始有「小程式」：主程式的格子不夠，要把重複的動作放進小程式，再呼叫好幾次（＝程式裡的函式、迴圈）
//   ・狗狗走到沒有路的地方會掉下去；程式跑完還有骨頭沒撿，也不算過關 → 找出哪裡錯（除錯）再改
//   ・指令數 ≤ 建議數量（par）拿全部星星
// 每一關都有參考答案，自動測試會照答案跑一次確認能過關。
(function () {
  'use strict';

  // map：S＝起點、B＝骨頭、.＝路、空白＝沒有路；dir：0 上、1 右、2 下、3 左
  const STAGES = [
    { id: 'db1', name: '第 1 關：往前走', map: ['S...B'], dir: 1, main: 8, proc: 0, par: 5, sol: { m: 'FFFFB', p: '' }, stars: 1, xp: 3 },
    { id: 'db2', name: '第 2 關：轉個彎', map: ['S..', '  .', '  B'], dir: 1, main: 8, proc: 0, par: 6, sol: { m: 'FFRFFB', p: '' }, stars: 1, xp: 3 },
    { id: 'db3', name: '第 3 關：兩根骨頭', map: ['S.B.B'], dir: 1, main: 8, proc: 0, par: 6, sol: { m: 'FFBFFB', p: '' }, stars: 1, xp: 3 },
    { id: 'db4', name: '第 4 關：之字形', map: ['S.', ' ..', '  .B'], dir: 1, main: 12, proc: 0, par: 10, sol: { m: 'FRFLFRFLFB', p: '' }, stars: 2, xp: 6 },
    { id: 'db5', name: '第 5 關：繞一圈', map: ['B..B', '.  .', 'S..B'], dir: 0, main: 14, proc: 0, par: 12, sol: { m: 'FFBRFFFBRFFB', p: '' }, stars: 2, xp: 6 },
    { id: 'db6', name: '第 6 關：小程式登場', map: ['S.B.B.B.B'], dir: 1, main: 5, proc: 3, par: 7, sol: { m: 'PPPP', p: 'FFB' }, stars: 3, xp: 10 },
    { id: 'db7', name: '第 7 關：下樓梯', map: ['S.', ' B.', '  B.', '   B.', '    B'], dir: 1, main: 5, proc: 5, par: 9, sol: { m: 'PPPP', p: 'FRFBL' }, stars: 3, xp: 10 },
    { id: 'db8', name: '第 8 關：四個角落', map: ['B..B', '.  .', '.  .', 'S..B'], dir: 0, main: 4, proc: 5, par: 8, sol: { m: 'PPP', p: 'FFFBR' }, stars: 3, xp: 12 },
    { id: 'db9', name: '第 9 關：來回撿', map: ['S.B.B.B', '      .', 'B.B.B..'], dir: 1, main: 10, proc: 3, par: 13, sol: { m: 'PPPRFFRPPP', p: 'FFB' }, stars: 3, xp: 12 },
    // v3.74.0（老師 12-18：再加關卡）：每一關的 par 和參考答案都由程式把「所有小程式 × 最短主程式」找過一遍算出來（最少指令數），
    //   自動測試會照答案跑一次確認能過關、而且放得進格子裡。
    { id: 'db10', name: '第 10 關：來回走', map: ['B.B.S.B.B'], dir: 1, main: 11, proc: 3, par: 13, sol: { m: 'FFPLLPFFPP', p: 'FFB' }, stars: 3, xp: 12 },
    { id: 'db11', name: '第 11 關：十字路口', map: ['  B  ', '  .  ', 'B.S.B', '  .  ', '  B  '], dir: 0, main: 12, proc: 5, par: 16, sol: { m: 'PFFPFFLPFFP', p: 'FFLLB' }, stars: 3, xp: 12 },
    { id: 'db12', name: '第 12 關：蛇行小路', map: ['S.B.B', '    .', 'B.B..', '.    ', '..B.B'], dir: 1, main: 15, proc: 3, par: 17, sol: { m: 'PPRFFRPPLFFLPP', p: 'FFB' }, stars: 4, xp: 15 },
    { id: 'db13', name: '第 13 關：方框巡邏', map: ['.B.B.', 'B   B', '.   .', 'B   B', 'S.B.B'], dir: 0, main: 13, proc: 3, par: 15, sol: { m: 'PPRPPRPPRBFP', p: 'FBF' }, stars: 4, xp: 15 },
    { id: 'db14', name: '第 14 關：螺旋', map: ['B...B.', '.    .', '. B..B', '.    .', 'S.....'], dir: 0, main: 13, proc: 4, par: 16, sol: { m: 'FFPRFFPFRPRFP', p: 'FFB' }, stars: 5, xp: 18 }
  ];
  const LEVELS = STAGES.map(s => Object.assign({ per: 2, short: s.name.replace('：', ' '), desc: s.proc ? '要用小程式' : '排好指令' }, s));
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const CMDS = { F: { ico: '⬆', name: '前進' }, L: { ico: '↰', name: '左轉' }, R: { ico: '↱', name: '右轉' }, B: { ico: '🦴', name: '撿骨頭' }, P: { ico: '🔁', name: '小程式' } };
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

  function parse(lv) {
    const cells = {}, bones = [];
    let sx = 0, sy = 0, w = 0;
    lv.map.forEach((row, y) => {
      w = Math.max(w, row.length);
      row.split('').forEach((ch, x) => {
        if (ch === ' ') return;
        cells[x + ',' + y] = true;
        if (ch === 'S') { sx = x; sy = y; }
        if (ch === 'B') bones.push(x + ',' + y);
      });
    });
    return { cells, bones, sx, sy, w, h: lv.map.length };
  }
  // 照程式一步一步跑：回傳每一步的狀態，最後 result＝ok／fall／nobone／left（還有骨頭）／loop（跑太久）
  function run(lv, prog) {
    const P = parse(lv);
    let x = P.sx, y = P.sy, d = lv.dir;
    const left = new Set(P.bones);
    const steps = [];
    const stack = [{ list: prog.m, i: 0, where: 'm' }];
    let n = 0;
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i >= top.list.length) { stack.pop(); continue; }
      const c = top.list[top.i];
      const at = { where: top.where, i: top.i };
      top.i++;
      if (++n > 300 || stack.length > 50) return { steps, result: 'loop' };
      if (c === 'P') { stack.push({ list: prog.p || '', i: 0, where: 'p' }); steps.push({ x, y, d, c, at, left: new Set(left) }); continue; }
      if (c === 'L') d = (d + 3) % 4;
      else if (c === 'R') d = (d + 1) % 4;
      else if (c === 'F') {
        x += DX[d]; y += DY[d];
        if (!P.cells[x + ',' + y]) { steps.push({ x, y, d, c, at, left: new Set(left), fall: true }); return { steps, result: 'fall' }; }
      } else if (c === 'B') {
        const k = x + ',' + y;
        if (!left.has(k)) { steps.push({ x, y, d, c, at, left: new Set(left), bad: true }); return { steps, result: 'nobone' }; }
        left.delete(k);
      }
      steps.push({ x, y, d, c, at, left: new Set(left) });
    }
    return { steps, result: left.size ? 'left' : 'ok' };
  }

  let ctx = null;
  let g = null;   // { lv, P, prog:{m:'', p:''}, tab:'m', running, timer, view, result, done, started, msg }

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    stop();
    g = { lv, P: parse(lv), prog: { m: '', p: '' }, tab: 'm', running: false, timer: 0, view: null, done: false, result: null, started: 0, msg: '', tries: 0 };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }
  function stop() { if (g && g.timer) { clearInterval(g.timer); g.timer = 0; } if (g) g.running = false; }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<button class="pz-level${wins ? ' done' : ''}" data-db="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🤖 小狗程式迷宮</h3>
      <p class="section-sub" style="margin-top:0;">幫狗狗<b>排程式</b>：點下面的指令積木（⬆ 前進、↰ 左轉、↱ 右轉、🦴 撿骨頭），排好以後按 <b>▶ 執行</b>，
        狗狗會照著做。要撿到<b>全部的骨頭</b>！走錯了沒關係，找出哪一步錯了再改（這就是工程師說的「除錯」）。第 6 關開始會用到 <b>🔁 小程式</b>。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>`;
  }
  function slotsHtml(key, max) {
    const list = g.prog[key];
    let h = '';
    for (let i = 0; i < max; i++) {
      const c = list[i];
      const now = g.view && g.view.at && g.view.at.where === key && g.view.at.i === i;
      // 空格子也不要 disabled：點空格子＝選這個程式框（disabled 的按鈕點了沒反應，小朋友會以為壞掉）
      h += `<button class="db-slot${c ? ' on' : ''}${now ? ' now' : ''}" data-slot="${key}:${i}" title="${c ? '點一下拿掉' : ''}">${c ? CMDS[c].ico : ''}</button>`;
    }
    return h;
  }
  function playHtml() {
    const lv = g.lv;
    return `
      <div class="card-box pz-play db-play">
        <div class="pz-top">
          <b class="pz-title">🤖 ${ctx.esc(lv.name)}</b>
          <span class="pz-stat">🦴 <span id="dbBones">0</span> / ${g.P.bones.length}</span>
          <span class="pz-stat">🧩 建議 ${lv.par} 個指令以內</span>
          <button class="btn btn-soft pz-quit" id="dbQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="dbMsg"></div>
        <div class="db-main">
          <div class="db-board" id="dbBoard" style="--w:${g.P.w};--h:${g.P.h}"></div>
          <div class="db-code">
            <div class="db-prog${g.tab === 'm' ? ' sel' : ''}" data-tab="m"><b>主程式</b>（${lv.main} 格）<div class="db-slots" id="dbMain"></div></div>
            ${lv.proc ? `<div class="db-prog${g.tab === 'p' ? ' sel' : ''}" data-tab="p"><b>🔁 小程式</b>（${lv.proc} 格）<div class="db-slots" id="dbProc"></div></div>` : ''}
            <div class="db-palette" id="dbPal">${Object.keys(CMDS).filter(k => k !== 'P' || lv.proc).map(k => `<button class="db-cmd" data-cmd="${k}"><span>${CMDS[k].ico}</span>${CMDS[k].name}</button>`).join('')}</div>
            <div class="pz-tools">
              <button class="btn btn-orange" id="dbRun">▶ 執行</button>
              <button class="btn btn-soft" id="dbReset">⏹ 狗狗回起點</button>
              <button class="btn btn-soft" id="dbClear">🗑 清空程式</button>
              <button class="btn btn-soft" id="dbHint">💡 提示</button>
              ${window.PuppyAnswer ? window.PuppyAnswer.btn('dbAns') : ''}
            </div>
          </div>
        </div>
        <div class="pz-result" id="dbResult" hidden></div>
      </div>`;
  }
  function paint() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    const P = g.P, v = g.view || { x: P.sx, y: P.sy, d: g.lv.dir, left: new Set(P.bones) };
    const board = pane.querySelector('#dbBoard');
    if (board) {
      let h = '';
      for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
        const k = x + ',' + y;
        if (!P.cells[k]) { h += '<div class="db-cell void"></div>'; continue; }
        h += `<div class="db-cell${k === P.sx + ',' + P.sy ? ' start' : ''}">${v.left.has(k) ? '<span class="db-bone">🦴</span>' : ''}</div>`;
      }
      h += `<div class="db-dog${v.fall ? ' fall' : ''}${v.bad ? ' bad' : ''}" style="left:${v.x / P.w * 100}%;top:${v.y / P.h * 100}%;width:${100 / P.w}%;height:${100 / P.h}%"><span class="db-face">🐶</span><span class="db-arrow" style="transform:rotate(${v.d * 90}deg)">▲</span></div>`;
      board.innerHTML = h;
      const bn = pane.querySelector('#dbBones'); if (bn) bn.textContent = P.bones.length - v.left.size;
    }
    const m = pane.querySelector('#dbMain'); if (m) m.innerHTML = slotsHtml('m', g.lv.main);
    const p = pane.querySelector('#dbProc'); if (p) p.innerHTML = slotsHtml('p', g.lv.proc);
    pane.querySelectorAll('.db-prog').forEach(el => el.classList.toggle('sel', el.dataset.tab === g.tab));
    pane.querySelectorAll('.db-cmd').forEach(b => { b.disabled = g.running || g.done; });
    const run = pane.querySelector('#dbRun'); if (run) run.disabled = g.running || g.done || !g.prog.m.length;
    const rs = pane.querySelector('#dbReset'); if (rs) rs.disabled = g.running || g.done || !g.view;
    const cl = pane.querySelector('#dbClear'); if (cl) cl.disabled = g.running || g.done || !(g.prog.m.length || g.prog.p.length);
    if (g.running || g.done) { const hb = pane.querySelector('#dbHint'); if (hb) hb.disabled = true; } else window.PuppyHint.label('dbHint', g, HINT_MAX);
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#dbMsg');
    if (!m) return;
    m.textContent = t || (g.lv.proc ? `點指令積木放進「${g.tab === 'm' ? '主程式' : '小程式'}」（點上面的框可以切換）。點程式裡的積木可以拿掉。` : '點指令積木排程式，點程式裡的積木可以拿掉。');
    m.className = 'pz-msg' + (cls || (t && t.startsWith('⚠') ? ' warn' : ''));
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint();
    pane.querySelector('#dbPal').addEventListener('click', ev => { const b = ev.target.closest('[data-cmd]'); if (b) add(b.dataset.cmd); });
    pane.querySelectorAll('.db-prog').forEach(el => el.addEventListener('click', ev => {
      if (g.running || g.done) return;
      const s = ev.target.closest('[data-slot]');
      if (s) { const [k, i] = s.dataset.slot.split(':'); if (g.prog[k][+i]) { remove(k, +i); return; } }
      g.tab = el.dataset.tab; g.msg = ''; paint();
    }));
    pane.querySelector('#dbRun').addEventListener('click', () => execute());
    pane.querySelector('#dbReset').addEventListener('click', () => { stop(); g.view = null; g.msg = ''; paint(); });
    pane.querySelector('#dbClear').addEventListener('click', () => { stop(); g.prog = { m: '', p: '' }; g.view = null; g.msg = ''; paint(); });
    pane.querySelector('#dbQuit').addEventListener('click', () => { stop(); g = null; ctx.back(); });
    const ans = pane.querySelector('#dbAns'); if (ans) ans.addEventListener('click', () => answer());
    pane.querySelector('#dbHint').addEventListener('click', hint);
    if (g.done && g.result) showResult();
    ctx.focus();
  }
  function add(c) {
    if (!g || g.running || g.done || !CMDS[c]) return false;
    if (c === 'P' && !g.lv.proc) return false;
    const key = g.lv.proc ? g.tab : 'm', max = key === 'm' ? g.lv.main : g.lv.proc;
    if (g.prog[key].length >= max) { g.msg = `⚠ ${key === 'm' ? '主程式' : '小程式'}滿了！${g.lv.proc && key === 'm' ? '把重複的動作放進「小程式」，再用 🔁 呼叫它。' : ''}`; paint(); return false; }
    if (!g.started) g.started = Date.now();
    g.prog[key] += c;
    g.view = null; g.msg = '';
    paint();
    return true;
  }
  function remove(key, i) {
    if (!g || g.running || g.done) return;
    g.prog[key] = g.prog[key].slice(0, i) + g.prog[key].slice(i + 1);
    g.view = null; g.msg = '';
    paint();
  }
  function execute(fast) {
    if (!g || g.running || g.done || !g.prog.m.length) return null;
    if (!g.started) g.started = Date.now();
    g.tries++;
    const r = run(g.lv, g.prog);
    if (fast) { g.view = r.steps[r.steps.length - 1] || null; outcome(r); return r; }
    g.running = true;
    let k = 0;
    g.view = null;
    paint();
    g.timer = setInterval(() => {
      if (!g || !ctx.pane || !ctx.pane.querySelector('#dbBoard')) { stop(); return; }
      if (k >= r.steps.length) { stop(); outcome(r); return; }
      g.view = r.steps[k++];
      paint();
    }, 380);
    return r;
  }
  // v3.74.0：📖 解答：把參考答案排進程式框（最少指令數），按 ▶ 執行就能看狗狗走一次
  function answer() {
    if (!g || g.running || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    stop();
    g.prog = { m: g.lv.sol.m, p: g.lv.sol.p || '' };
    g.view = null;
    if (!g.started) g.started = Date.now();
    g.msg = `📖 參考答案已經排好了（共 ${g.lv.sol.m.length + (g.lv.sol.p || '').length} 個指令${g.lv.sol.p ? '，🔁 小程式負責重複的動作' : ''}），按「▶ 執行」看狗狗怎麼走。`;
    paint();
  }
  // v3.78.0（老師 12-20：卡關的學生要有協助）：💡 提示＝照參考答案幫你排好一部分程式，一局最多 HINT_MAX 次，用了少一顆星
  //   有小程式的關卡：第 1 次先寫好「小程式」（最難想的部分），第 2 次再排好主程式的前一半；沒有小程式：主程式的前 1/3、前 2/3
  const HINT_MAX = 2;
  function hint() {
    if (!g || g.running || g.done) return;
    const no = window.PuppyHint.why(g, HINT_MAX);
    if (no) { g.msg = no; paint(); return; }
    const sol = g.lv.sol, sp = sol.p || '';
    stop(); g.view = null;
    g.hints = (g.hints || 0) + 1;
    window.PuppyHint.used(g);
    if (!g.started) g.started = Date.now();
    if (g.lv.proc && g.prog.p !== sp && !g.hintMain) {
      g.prog.p = sp;
      g.msg = `💡 「🔁 小程式」幫你寫好了（用了提示，這一關少一顆星）。想想看：主程式要呼叫它幾次、中間要不要轉彎？`;
    } else {
      g.hintMain = (g.hintMain || 0) + 1;
      const n = Math.max(1, Math.ceil(sol.m.length * (g.lv.proc ? 0.5 : g.hintMain / 3)));
      g.prog = { m: sol.m.slice(0, n), p: sp };
      g.msg = `💡 主程式的前 ${n} 個指令幫你排好了${g.hints === 1 ? '（用了提示，這一關少一顆星）' : ''}。後面接下去自己排排看！`;
    }
    paint();
  }
  function outcome(r) {
    g.running = false;
    const msgs = {
      fall: '⚠ 哎呀，狗狗走到沒有路的地方了！看看是哪一步走錯了。',
      nobone: '⚠ 這裡沒有骨頭喔！「🦴 撿骨頭」要站在骨頭上才可以。',
      left: '⚠ 程式跑完了，可是還有骨頭沒撿到。再加幾個指令試試看！',
      loop: '⚠ 程式一直跑停不下來（小程式裡又呼叫了小程式），改一改吧！'
    };
    if (r.result !== 'ok') { g.msg = msgs[r.result]; paint(); return; }
    finish();
  }
  function finish() {
    g.done = true;
    const used = g.prog.m.length + g.prog.p.length;
    const sec = Math.max(1, Math.round((Date.now() - (g.started || Date.now())) / 1000));
    const stars = Math.max(1, (used <= g.lv.par ? g.lv.stars : g.lv.stars - 1) - (g.hints ? 1 : 0));   // v3.78.0：用了提示再少一顆星
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, used);
    g.result = Object.assign({ sec, used }, r);
    paint();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#dbResult'), r = g.result;
    if (!box || !r) return;
    const idx = LEVELS.findIndex(l => l.id === g.lv.id), next = LEVELS[idx + 1];
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 骨頭全部撿到了！</div>
      <div class="ty-result-grid">
        <div><b>${r.used}</b><span>用了幾個指令（建議 ${g.lv.par}）${r.used <= g.lv.par ? '🏅' : ''}</span></div>
        <div><b>${g.tries}</b><span>執行了幾次</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${g.hints ? '（用了提示）' : r.stars && r.stars < g.lv.stars ? '（指令再少一點會更多）' : ''}</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="dbHome">🏠 回益智選單</button><button class="btn btn-soft" id="dbAgain">🔁 再玩一次</button>${next ? '<button class="btn btn-orange" id="dbNext">➡ 下一關</button>' : ''}</div>`;
    box.querySelector('#dbHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#dbAgain').addEventListener('click', () => start(g.lv.id));
    const nb = box.querySelector('#dbNext'); if (nb) nb.addEventListener('click', () => start(next.id));
    say('🎉 過關！', ' ');
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      stop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-db]').forEach(b => b.addEventListener('click', () => start(b.dataset.db)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done && (g.prog.m.length > 0); },
    hide() { stop(); },
    LEVELS,
    _t: { parse, run, start, add, execute, answer, hint, HINT_MAX, game: () => g, BY_ID, STAGES }
  };
  window.PuppyBot = api;
})();
