// 《汪汪小精靈 學習小伙伴》🔴 跳棋（v3.71.0，益智挑戰：和五子棋放在一起）
// 台灣常見的「星星彈珠跳棋」兩人版：各 10 顆彈珠，先把自己的彈珠全部搬到對面的三角形就贏。
//   ・📘 跳棋小教室：一步一步學（走一步、跳一顆、連跳、搭橋、送進終點），第一次全部學完有星星
//   ・🐶 跟狗狗下：簡單／普通／困難，贏了照難度給星星（每天有次數上限）
//   ・👫 兩個人下：同一台平板輪流下，沒有獎勵
// 規則：走到旁邊的空位；或跳過旁邊的一顆彈珠（自己的、對方的都可以）落到正後方的空位，可以一直連跳。
//       彈珠進了終點三角形就不能再出來。對方的彈珠賴在終點不走，只要終點全部被佔滿、裡面有你的彈珠，也算你贏。
(function () {
  'use strict';

  const UNDO_MAX = 3;
  const MOVE_CAP = 400;   // 太久沒分出勝負：比誰進終點的多
  const LEVELS = [
    { id: 'ck1', key: 'easy', name: '跳棋（簡單）', short: '簡單', stars: 1, xp: 4, per: 2, desc: '狗狗剛學會，常常走錯路' },
    { id: 'ck2', key: 'normal', name: '跳棋（普通）', short: '普通', stars: 3, xp: 10, per: 2, desc: '會找最遠的跳法' },
    { id: 'ck3', key: 'hard', name: '跳棋（困難）', short: '困難', stars: 6, xp: 20, per: 1, desc: '會先想好下一步，還會擋你' }
  ];
  const TUT_LV = { id: 'ckt', name: '跳棋小教室', stars: 2, xp: 6, per: 1 };
  // v3.71.0（老師 12-18）：🏁 入門練習賽：小教室和正式對戰中間的階梯，彈珠少、比較快下完（第一次贏才有星星）
  const PRACTICE = [
    { id: 'ckp1', key: 'easy', n: 3, name: '跳棋練習賽 1：3 顆小賽跑', short: '3 顆小賽跑', stars: 1, xp: 3, per: 1, desc: '每邊 3 顆，誰先全部進終點' },
    { id: 'ckp2', key: 'easy', n: 6, name: '跳棋練習賽 2：6 顆賽跑', short: '6 顆賽跑', stars: 1, xp: 4, per: 1, desc: '每邊 6 顆，練習搭橋連跳' }
  ];
  PRACTICE.forEach(l => { l.prac = true; });
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  PRACTICE.forEach(l => { BY_ID[l.id] = l; });

  // ── 棋盤：六角座標（q, r），s = -q-r。兩個大三角形疊成六芒星，共 121 個洞 ──
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const CELLS = [];          // { q, r, x, y }
  const IDX = {};            // 'q,r' → 編號
  for (let r = -8; r <= 8; r++) for (let q = -8; q <= 8; q++) {
    const s = -q - r;
    const inA = q >= -4 && r >= -4 && s >= -4, inB = q <= 4 && r <= 4 && s <= 4;
    if (!inA && !inB) continue;
    IDX[q + ',' + r] = CELLS.length;
    CELLS.push({ q, r, x: q + r / 2, y: r * 0.8660254 });
  }
  const NC = CELLS.length;   // 121
  const NB = CELLS.map(c => DIRS.map(([dq, dr]) => { const k = IDX[(c.q + dq) + ',' + (c.r + dr)]; return k === undefined ? -1 : k; }));
  const ix = (q, r) => { const k = IDX[q + ',' + r]; return k === undefined ? -1 : k; };
  // 1 號（你，粉紅）從下面出發到上面；2 號（狗狗，薄荷藍）從上面到下面
  const inHome = (i, p) => p === 1 ? CELLS[i].r >= 5 : CELLS[i].r <= -5;
  const inGoal = (i, p) => inHome(i, p === 1 ? 2 : 1);
  const TIP = { 1: ix(4, -8), 2: ix(-4, 8) };
  const hexDist = (a, b) => { const A = CELLS[a], B = CELLS[b], dq = A.q - B.q, dr = A.r - B.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  const DIST = { 1: CELLS.map((c, i) => hexDist(i, TIP[1])), 2: CELLS.map((c, i) => hexDist(i, TIP[2])) };
  const HOME = { 1: [], 2: [] };
  CELLS.forEach((c, i) => { if (inHome(i, 1)) HOME[1].push(i); if (inHome(i, 2)) HOME[2].push(i); });

  // 某一顆彈珠可以走到哪裡：回傳 [{ to, path:[經過的洞…] }]
  function movesFrom(b, from) {
    const p = b[from], out = [], seen = new Set([from]);
    const lock = inGoal(from, p);   // 進了終點就不能出來
    NB[from].forEach(n => { if (n >= 0 && !b[n] && (!lock || inGoal(n, p))) out.push({ from, to: n, path: [from, n], jump: false }); });
    const q = [[from, [from]]];
    while (q.length) {
      const [c, path] = q.shift();
      for (let d = 0; d < 6; d++) {
        const m = NB[c][d];
        if (m < 0 || !b[m]) continue;
        const t = NB[m][d];
        if (t < 0 || b[t] || seen.has(t)) continue;
        seen.add(t);
        const np = path.concat(t);
        if (!lock || inGoal(t, p)) out.push({ from, to: t, path: np, jump: true });
        q.push([t, np]);
      }
    }
    return out;
  }
  function allMoves(b, p) {
    const out = [];
    for (let i = 0; i < NC; i++) if (b[i] === p) movesFrom(b, i).forEach(m => out.push(m));
    return out;
  }
  // 贏了沒：終點全部有彈珠，而且至少一顆是自己的；或自己 10 顆全部到終點
  function won(b, p) {
    const goal = HOME[p === 1 ? 2 : 1];
    let mine = 0, full = true, tot = 0;
    for (let i = 0; i < NC; i++) if (b[i] === p) tot++;
    for (const i of goal) { if (!b[i]) full = false; else if (b[i] === p) mine++; }
    return mine === tot || (tot === 10 && full && mine > 0);
  }
  function inGoalCount(b, p) { return HOME[p === 1 ? 2 : 1].filter(i => b[i] === p).length; }
  function total(b, p) { let s = 0; for (let i = 0; i < NC; i++) if (b[i] === p) s += DIST[p][i]; return s; }

  // ── 狗狗怎麼下 ──
  function gainOf(b, m) {
    const p = b[m.from], D = DIST[p];
    return D[m.from] - D[m.to];
  }
  function lagBonus(b, m) {
    // 落後最遠的那幾顆優先帶上來，不然最後會有一顆孤零零的
    const p = b[m.from], D = DIST[p];
    let far = 0;
    for (let i = 0; i < NC; i++) if (b[i] === p && D[i] > far) far = D[i];
    let s = 0;
    if (D[m.from] >= far - 1) s += 0.6;
    if (inHome(m.from, p)) s += 0.4;          // 先離開家
    if (inGoal(m.to, p) && !inGoal(m.from, p)) s += 0.3;
    return s;
  }
  function apply(b, m) { const p = b[m.from]; b[m.from] = 0; b[m.to] = p; return p; }
  function undoApply(b, m, p) { b[m.to] = 0; b[m.from] = p; }
  function aiMove(b, me, key) {
    const list = allMoves(b, me);
    if (!list.length) return null;
    const you = me === 1 ? 2 : 1;
    // 能直接贏就贏
    for (const m of list) { const p = apply(b, m); const w = won(b, me); undoApply(b, m, p); if (w) return m; }
    const scored = list.map(m => ({ m, s: gainOf(b, m) + lagBonus(b, m) + Math.random() * 0.05 }));
    scored.sort((a, c) => c.s - a.s);
    if (key === 'easy') {
      // 一半的時候亂走（只要不後退），而且常常只走一格
      const fwd = scored.filter(x => gainOf(b, x.m) >= 0);
      const pool = fwd.length ? fwd : scored;
      if (Math.random() < 0.55) {
        const small = pool.filter(x => !x.m.jump || x.m.path.length <= 2);
        const src = small.length ? small : pool;
        return src[Math.floor(Math.random() * src.length)].m;
      }
      const top = pool.slice(0, 4);
      return top[Math.floor(Math.random() * top.length)].m;
    }
    if (key === 'normal') return scored[0].m;
    // 困難：自己下一步能走多遠＋會不會讓對方跳很遠
    const oppBest = () => { let best = 0; for (const o of allMoves(b, you)) { const g = gainOf(b, o); if (g > best) best = g; } return best; };
    const base = oppBest();
    let best = null;
    scored.slice(0, 18).forEach(x => {
      const p = apply(b, x.m);
      let next = 0;
      for (const n of allMoves(b, me)) { const g = gainOf(b, n); if (g > next) next = g; }
      const opp = oppBest();
      undoApply(b, x.m, p);
      const v = x.s + next * 0.55 - Math.max(0, opp - base) * 0.35;
      if (!best || v > best.v) best = { m: x.m, v };
    });
    return best.m;
  }

  // ── 📘 跳棋小教室 ──
  // pieces: [q, r, 誰]；target: 要走到的洞（星星）；zone: 全部送進上面的終點；limit: 最多幾步
  const LESSONS = [
    { title: '認識棋盤', info: true,
      text: ['這是<b>星星跳棋盤</b>。你的彈珠是<b class="ck-c1">粉紅色</b>，從<b>下面的三角形</b>出發。', '狗狗的彈珠是<b class="ck-c2">薄荷藍</b>，從上面出發。', '誰先把<b>自己的 10 顆彈珠全部搬到對面的三角形</b>，誰就贏！'],
      pieces: HOME[1].map(i => [CELLS[i].q, CELLS[i].r, 1]).concat(HOME[2].map(i => [CELLS[i].q, CELLS[i].r, 2])) },
    { title: '走一步', text: ['彈珠可以往<b>六個方向</b>走到旁邊的空洞。', '👆 先點你的彈珠，會出現亮亮的點，再點<b>⭐ 星星</b>。'],
      pieces: [[0, 2, 1]], target: [[0, 1]], limit: 1 },
    { title: '跳一顆', text: ['旁邊有彈珠擋住的時候，可以<b>跳過去</b>，落在它<b>正後方的空洞</b>。', '自己的、狗狗的彈珠都可以跳。跳過去的彈珠<b>不會被吃掉</b>喔！'],
      pieces: [[0, 2, 1], [0, 1, 2]], target: [[0, 0]], limit: 1 },
    { title: '連續跳', text: ['跳完以後，如果還能跳，就可以<b>一直跳下去</b>，算同一步！', '這是跳棋最厲害的地方：一步跳很遠。直接點最遠的星星，彈珠會自己一路跳過去。'],
      pieces: [[0, 4, 1], [0, 3, 2], [0, 1, 2], [1, -1, 1]], target: [[2, -2]], limit: 1 },
    { title: '自己搭橋', text: ['旁邊沒有彈珠可以跳怎麼辦？<b>先移一顆過來當「橋」</b>！', '只能走 <b>2 步</b>，讓戴 👑 的彈珠到 ⭐。提示：先動右上那顆。'],
      pieces: [[0, 4, 1], [0, 3, 1], [1, 1, 1]], target: [[0, 0]], who: [0, 4], limit: 2 },
    { title: '送進終點', text: ['最後要把彈珠全部送進<b>上面的三角形</b>（終點）。', '這 3 顆彈珠，<b>5 步以內</b>全部送進終點。進了終點的彈珠<b>不能再出來</b>，可以在裡面往裡面走。'],
      pieces: [[0, -4, 1], [1, -4, 1], [0, -3, 1], [2, -3, 2]], zone: true, limit: 5 },
    { title: '小撇步', info: true,
      text: ['🌟 <b>多跳少走</b>：跳一次可以前進好幾格。', '🌉 <b>留一座橋</b>：彈珠排成一排，後面的就能一路跳上來。', '🐢 <b>不要留下落後的彈珠</b>：最後一顆最難上來。', '🏠 對方彈珠賴在你的終點不走？只要終點<b>全部被佔滿、裡面有你的彈珠</b>，也算你贏！'],
      pieces: [] }
  ];

  // ── 存檔（小教室學到哪裡）──
  const TUT_KEY = 'puppy_ck_tut';
  function tutDone() { try { return Math.max(0, parseInt(localStorage.getItem(TUT_KEY) || '0', 10) || 0); } catch (e) { return 0; } }
  function setTutDone(n) { try { if (n > tutDone()) localStorage.setItem(TUT_KEY, String(n)); } catch (e) { /* 忽略 */ } }

  let ctx = null;
  let g = null;   // { mode: 'ai'|'two'|'tut', lv, b[], ids[], turn, sel, hist[], undo, over, started, result, thinking, anim, ln, used }

  // n：每邊幾顆（練習賽用比較少的彈珠，放在三角形最裡面，像正式比賽一樣從家裡出發）
  function freshBoard(n) {
    const b = new Array(NC).fill(0);
    [1, 2].forEach(p => {
      const tip = TIP[p === 1 ? 2 : 1];   // 自己家的尖端
      const cells = HOME[p].slice().sort((a, c) => hexDist(a, tip) - hexDist(c, tip) || CELLS[a].q - CELLS[c].q);
      cells.slice(0, n || 10).forEach(i => { b[i] = p; });
    });
    return b;
  }
  function makeIds(b) { let n = 0; return b.map(v => v ? ++n : 0); }

  function start(mode, id, ln) {
    const lv = id ? BY_ID[id] : null;
    let b;
    if (mode === 'tut') {
      b = new Array(NC).fill(0);
      LESSONS[ln].pieces.forEach(([q, r, p]) => { b[ix(q, r)] = p; });
    } else b = freshBoard(lv && lv.n);
    const ids = makeIds(b);
    g = { mode, lv, b, ids, whoId: (mode === 'tut' && LESSONS[ln].who) ? ids[ix(LESSONS[ln].who[0], LESSONS[ln].who[1])] : 0, turn: 1, sel: -1, hist: [], undo: 0, over: false, started: 0, result: null, thinking: false, anim: false, ln: ln || 0, used: 0 };
    ctx.enter(api, lv && lv.id, mode === 'tut');   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  // ── 畫面 ──
  function homeHtml() {
    const done = tutDone();
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<button class="pz-level${wins ? ' done' : ''}" data-ck="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">🐶 跟狗狗下：${lv.short}</span></span>
        <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
        <span class="pz-lv-prize">贏了 ⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${wins ? `｜贏過 ${wins} 次` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🔴 跳棋</h3>
      <p class="section-sub" style="margin-top:0;">把你的 10 顆<b>粉紅彈珠</b>全部搬到<b>對面的三角形</b>就贏！可以走一格，也可以<b>跳過</b>旁邊的彈珠，還能<b>連續跳</b>。第一次玩？先上「跳棋小教室」。</p>
      <h4 class="ck-step">📘 第 1 步：從零開始學${ctx.freeTag}</h4>
      ${ctx.freeNote}
      <div class="pz-levels">
        <button class="pz-level ck-tut-card${done >= LESSONS.length ? ' done' : ''}" data-ckt="1">
          <span class="pz-lv-top"><span class="pz-lv-name">📘 跳棋小教室</span></span>
          <span class="pz-lv-sub">從零開始，${LESSONS.length} 小關一步一步學</span>
          <span class="pz-lv-prize">全部學完 ⭐ ${TUT_LV.stars}（第一次）</span>
          <span class="pz-lv-sub">${done >= LESSONS.length ? '✅ 學完了，可以再複習' : done ? `學到第 ${done + 1} 關` : '還沒開始'}</span>
        </button>
      </div>
      <h4 class="ck-step">🏁 第 2 步：入門練習賽（彈珠比較少，很快就能下完）</h4>
      <div class="pz-levels">${PRACTICE.map(lv => { const w = ctx.wins(lv.id); return `<button class="pz-level ck-prac-card${w ? ' done' : ''}" data-ck="${lv.id}">
          <span class="pz-lv-top"><span class="pz-lv-name">🏁 ${ctx.esc(lv.short)}</span></span>
          <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
          <span class="pz-lv-prize">第一次贏 ⭐ ${lv.stars}</span>
          <span class="pz-lv-sub">${w ? `✅ 贏過 ${w} 次` : '還沒贏過'}</span></button>`; }).join('')}</div>
      <h4 class="ck-step">🐶 第 3 步：跟狗狗正式比賽（每邊 10 顆）</h4>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>
      <div class="pz-practice"><b>👫 跟同學下（同一台輪流下，沒有獎勵）：</b><button class="btn btn-soft" data-ck2="1">開始</button></div>`;
  }
  function titleText() {
    if (g.mode === 'tut') return `📘 跳棋小教室 ${g.ln + 1}／${LESSONS.length}：${LESSONS[g.ln].title}`;
    if (g.lv && g.lv.prac) return `🏁 ${g.lv.name}`;
    return g.lv ? `🔴 跟狗狗下跳棋（${g.lv.short}）` : '🔴 兩個人下跳棋';
  }
  function playHtml() {
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    return `
      <div class="card-box pz-play ck-play">
        <div class="pz-top">
          <b class="pz-title">${titleText()}</b>${g.mode === 'tut' ? ctx.freeTag : ''}
          ${L ? (L.limit ? `<span class="pz-stat">第 <span id="ckN">0</span>／${L.limit} 步</span>` : '') : '<span class="pz-stat">第 <span id="ckN">0</span> 手</span><span class="pz-stat ck-score" id="ckScore"></span>'}
          <button class="btn btn-soft pz-quit" id="ckQuit">🏠 回益智選單</button>
        </div>
        ${L ? `<div class="ck-lesson"><span class="ck-lesson-dog">🐶</span><div>${L.text.map(t => `<p>${t}</p>`).join('')}</div></div>` : ''}
        <div class="pz-msg" id="ckMsg"></div>
        <svg class="ck-board" id="ckBoard" viewBox="-0.9 -7.9 17.8 15.8"></svg>
        <div class="pz-tools">
          ${L ? `${g.ln > 0 ? '<button class="btn btn-soft" id="ckPrev">◀ 上一關</button>' : ''}<button class="btn btn-soft" id="ckRetry">🔁 再試一次</button>${L.info ? '<button class="btn btn-orange" id="ckNext">我知道了 ▶</button>' : ''}`
    : `<button class="btn btn-soft" id="ckUndo">↶ 悔棋${g.lv ? `（剩 <span id="ckUndoN">${UNDO_MAX}</span> 次）` : ''}</button>
          <button class="btn btn-soft" id="ckHint">💡 教我一步</button>
          <button class="btn btn-soft" id="ckNew">🔁 重新開始</button>`}
        </div>
        <div class="pz-result" id="ckResult" hidden></div>
      </div>`;
  }
  const PX = i => (CELLS[i].x + 8).toFixed(3), PY = i => CELLS[i].y.toFixed(3);
  function boardStatic() {
    // 兩個三角形底色＋洞
    const tri = p => { const pts = p === 1 ? [ix(-4, 8), ix(-4, 5), ix(-1, 5)] : [ix(4, -8), ix(1, -5), ix(4, -5)]; return pts.map(i => `${PX(i)},${PY(i)}`).join(' '); };
    const holes = CELLS.map((c, i) => `<circle class="ck-hole${inHome(i, 1) ? ' h1' : inHome(i, 2) ? ' h2' : ''}" cx="${PX(i)}" cy="${PY(i)}" r="0.2"/>`).join('');
    const star = `${PX(ix(4, -8))},${PY(ix(4, -8))} ${PX(ix(4, -4))},${PY(ix(4, -4))} ${PX(ix(8, -4))},${PY(ix(8, -4))} ${PX(ix(4, 0))},${PY(ix(4, 0))} ${PX(ix(4, 4))},${PY(ix(4, 4))} ${PX(ix(0, 4))},${PY(ix(0, 4))} ${PX(ix(-4, 8))},${PY(ix(-4, 8))} ${PX(ix(-4, 4))},${PY(ix(-4, 4))} ${PX(ix(-8, 4))},${PY(ix(-8, 4))} ${PX(ix(-4, 0))},${PY(ix(-4, 0))} ${PX(ix(-4, -4))},${PY(ix(-4, -4))} ${PX(ix(0, -4))},${PY(ix(0, -4))}`;
    return `<defs>
        <radialGradient id="ckG1" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffe3ec"/><stop offset=".55" stop-color="#ff9fbd"/><stop offset="1" stop-color="#ef6f98"/></radialGradient>
        <radialGradient id="ckG2" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#e6fbf6"/><stop offset=".55" stop-color="#8fdcc8"/><stop offset="1" stop-color="#4fb9a3"/></radialGradient>
      </defs>
      <polygon class="ck-star" points="${star}" stroke-linejoin="round"/>
      <polygon class="ck-tri t1" points="${tri(1)}" stroke-linejoin="round"/>
      <polygon class="ck-tri t2" points="${tri(2)}" stroke-linejoin="round"/>
      <g>${holes}</g>
      <g id="ckMarks"></g><g id="ckPieces"></g><g id="ckDots"></g>`;
  }
  // 彈珠：圓圓的小臉
  function pieceSvg(p, id) {
    return `<g class="ck-pc p${p}" data-pid="${id}"><circle r="0.4" fill="url(#ckG${p})" class="ck-ball"/>
      <circle cx="-0.13" cy="-0.04" r="0.05" class="ck-eye"/><circle cx="0.13" cy="-0.04" r="0.05" class="ck-eye"/>
      <path d="M-0.08 0.09 Q0 0.16 0.08 0.09" class="ck-mouth"/>
      <ellipse cx="-0.24" cy="0.08" rx="0.07" ry="0.04" class="ck-blush"/><ellipse cx="0.24" cy="0.08" rx="0.07" ry="0.04" class="ck-blush"/><text class="ck-crown" y="-0.38">👑</text></g>`;
  }
  function paint() {
    const pane = ctx.pane, svg = pane && pane.querySelector('#ckBoard');
    if (!svg || !g) return;
    if (!svg.querySelector('#ckPieces')) svg.innerHTML = boardStatic();
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    // 星星、上一步
    const marks = [];
    if (L && L.target) L.target.forEach(([q, r]) => { const i = ix(q, r); marks.push(`<text class="ck-target" x="${PX(i)}" y="${PY(i)}">⭐</text>`); });
    const last = g.hist[g.hist.length - 1];
    if (last && !g.anim) {
      marks.push(`<polyline class="ck-trail" points="${last.path.map(i => PX(i) + ',' + PY(i)).join(' ')}"/>`);
      marks.push(`<circle class="ck-from" cx="${PX(last.from)}" cy="${PY(last.from)}" r="0.3"/>`);
    }
    svg.querySelector('#ckMarks').innerHTML = marks.join('');
    // 彈珠：同一顆用同一個元素，換位置會滑過去
    const layer = svg.querySelector('#ckPieces');
    const keep = new Set();
    g.b.forEach((p, i) => {
      if (!p) return;
      const id = g.ids[i];
      keep.add(String(id));
      let el = layer.querySelector(`[data-pid="${id}"]`);
      if (!el) { layer.insertAdjacentHTML('beforeend', pieceSvg(p, id)); el = layer.lastElementChild; }
      el.style.transform = `translate(${PX(i)}px, ${PY(i)}px)`;
      el.classList.toggle('sel', i === g.sel);
      el.classList.toggle('who', !!g.whoId && id === g.whoId);
    });
    layer.querySelectorAll('[data-pid]').forEach(el => { if (!keep.has(el.dataset.pid)) el.remove(); });
    // 可以走的點
    const dots = [];
    if (g.sel >= 0 && !g.anim) movesFrom(g.b, g.sel).forEach(m => dots.push(`<circle class="ck-dot${m.jump ? ' j' : ''}" data-to="${m.to}" cx="${PX(m.to)}" cy="${PY(m.to)}" r="0.24"/>`));
    if (g.hintMove && !g.anim) dots.push(`<circle class="ck-hint" cx="${PX(g.hintMove.to)}" cy="${PY(g.hintMove.to)}" r="0.42"/>`);
    svg.querySelector('#ckDots').innerHTML = dots.join('');
    const n = pane.querySelector('#ckN'); if (n) n.textContent = L ? g.used : g.hist.length;
    const sc = pane.querySelector('#ckScore');
    if (sc) sc.innerHTML = `<span class="ck-c1">● ${inGoalCount(g.b, 1)}</span>／<span class="ck-c2">● ${inGoalCount(g.b, 2)}</span> 顆進終點`;
    const u = pane.querySelector('#ckUndo');
    if (u) u.disabled = g.over || g.thinking || g.anim || !g.hist.length || (g.lv && (g.undo >= UNDO_MAX || g.hist.length < 2));
    const un = pane.querySelector('#ckUndoN'); if (un) un.textContent = UNDO_MAX - g.undo;
    const h = pane.querySelector('#ckHint'); if (h) h.disabled = g.over || g.thinking || g.anim || (g.lv && g.turn !== 1);
  }
  function say(m, cls) { const el = ctx.pane && ctx.pane.querySelector('#ckMsg'); if (el) { el.innerHTML = m; el.className = 'pz-msg' + (cls ? ' ' + cls : ''); } }
  function turnMsg() {
    if (!g || g.over) return;
    if (g.mode === 'tut') {
      const L = LESSONS[g.ln];
      if (L.info) say('看完了就按「我知道了」。');
      else say(g.sel >= 0 ? '點一個亮亮的點，彈珠就會走過去。' : '👆 先點一顆粉紅彈珠。');
      return;
    }
    if (g.lv) say(g.thinking ? '🐶 狗狗想一想……' : g.sel >= 0 ? '點亮亮的點走過去（<b>大的點＝跳過去</b>）；點別顆彈珠可以換一顆。' : '輪到你了，點一顆<b class="ck-c1">粉紅彈珠</b>。');
    else say(g.turn === 1 ? '輪到 <b class="ck-c1">● 粉紅</b>（從下面往上走）' : '輪到 <b class="ck-c2">● 薄荷藍</b>（從上面往下走）');
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); turnMsg();
    const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#ckQuit', async () => {
      if (g && g.lv && g.hist.length && !g.over && !await PuppyAsk('要離開這一盤嗎？這一盤不會記錄。')) return;
      g = null; ctx.back();
    });
    on('#ckNew', async () => { if (g.hist.length && !g.over && !await PuppyAsk('要重新開始嗎？')) return; start(g.mode, g.lv ? g.lv.id : null); });
    on('#ckUndo', undo);
    on('#ckHint', hint);
    on('#ckRetry', () => start('tut', null, g.ln));
    on('#ckPrev', () => start('tut', null, g.ln - 1));
    on('#ckNext', () => lessonDone());
    pane.querySelector('#ckBoard').addEventListener('click', onClick);
    if (g.over && g.result) showResult();
    ctx.focus();
  }

  // ── 點棋盤 ──
  function cellAt(ev) {
    const svg = ctx.pane.querySelector('#ckBoard'), m = svg.getScreenCTM();
    if (!m) return -1;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    let best = -1, bd = 0.5;
    CELLS.forEach((c, i) => { const d = Math.hypot(c.x + 8 - p.x, c.y - p.y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function onClick(ev) {
    if (!g || g.over || g.thinking || g.anim) return;
    const i = cellAt(ev);
    if (i < 0) return;
    tap(i);
  }
  function myColor() { return g.mode === 'two' ? g.turn : 1; }
  function tap(i) {
    if (!g || g.over || g.thinking || g.anim) return false;
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    if (L && L.info) return false;
    if (g.lv && g.turn !== 1) return false;
    const me = myColor();
    if (g.b[i] === me) {
      g.sel = (g.sel === i) ? -1 : i; g.hintMove = null;
      paint(); turnMsg();
      if (g.sel >= 0 && !movesFrom(g.b, i).length) say('這顆彈珠現在走不動，換一顆試試。', 'warn');
      return true;
    }
    if (g.sel >= 0) {
      const m = movesFrom(g.b, g.sel).find(x => x.to === i);
      if (m) { doMove(m); return true; }
      if (g.b[i]) say(g.b[i] === me ? '' : '那是對方的彈珠喔，點你自己的彈珠。', 'warn');
      else say(nearMsg(g.sel, i), 'warn');
      return false;
    }
    if (g.b[i]) say('那是對方的彈珠喔，點你自己的彈珠。', 'warn');
    return false;
  }
  function nearMsg(from, to) {
    if (inGoal(from, g.b[from]) && !inGoal(to, g.b[from])) return '進了終點的彈珠不能再出來喔！';
    const d = hexDist(from, to);
    if (d === 2) return '要跳過去，中間一定要有一顆彈珠，而且要落在正後方的空洞。';
    return '走不到那裡喔！只能走旁邊一格，或跳過彈珠。看看亮亮的點。';
  }
  // 播放一路跳過去
  function animate(m, done) {
    const pid = g.ids[m.from];
    g.anim = true; g.sel = -1; g.hintMove = null;
    const svg = ctx.pane && ctx.pane.querySelector('#ckBoard');
    const el = svg && svg.querySelector(`[data-pid="${pid}"]`);
    paint();
    let k = 1;
    const mine = g;
    const step = () => {
      if (g !== mine) return;
      if (k >= m.path.length || !el) { g.anim = false; done(); return; }
      const c = m.path[k++];
      el.style.transform = `translate(${PX(c)}px, ${PY(c)}px)`;
      el.classList.remove('hop'); void el.getBoundingClientRect(); el.classList.add('hop');
      setTimeout(step, 230);
    };
    if (ctx.pane && ctx.pane.getClientRects().length && el) step();
    else { g.anim = false; done(); }
  }
  function commit(m) {
    const p = g.b[m.from], id = g.ids[m.from];
    g.b[m.from] = 0; g.ids[m.from] = 0; g.b[m.to] = p; g.ids[m.to] = id;
    g.hist.push(m);
    if (!g.started) g.started = Date.now();
  }
  function doMove(m) {
    animate(m, () => {
      commit(m);
      if (g.mode === 'tut') { g.used++; paint(); checkLesson(); return; }
      afterMove();
    });
  }
  function afterMove() {
    const p = g.b[g.hist[g.hist.length - 1].to];
    if (won(g.b, p)) { finish(p); return; }
    if (g.hist.length >= MOVE_CAP) { const a = inGoalCount(g.b, 1), c = inGoalCount(g.b, 2); finish(a > c ? 1 : c > a ? 2 : 0); return; }
    g.turn = g.turn === 1 ? 2 : 1;
    if (!allMoves(g.b, g.turn).length) g.turn = g.turn === 1 ? 2 : 1;   // 走不動就跳過
    paint(); turnMsg();
    if (g.lv && g.turn === 2) aiTurn();
  }
  function aiTurn() {
    g.thinking = true; paint(); turnMsg();
    const mine = g;
    setTimeout(() => {
      if (g !== mine || g.over) return;
      const m = aiMove(g.b, 2, g.lv.key);
      g.thinking = false;
      if (!m) { g.turn = 1; paint(); turnMsg(); return; }
      doMove(m);
    }, 380);
  }
  function hint() {
    if (!g || g.over || g.thinking || g.anim) return;
    const me = myColor();
    const m = aiMove(g.b.slice(), me, 'normal');
    if (!m) return;
    g.sel = m.from; g.hintMove = m;
    paint();
    say(m.jump ? `💡 這顆可以<b>${m.path.length > 2 ? '連跳 ' + (m.path.length - 1) + ' 次' : '跳一次'}</b>，往前 ${gainOf(g.b, m)} 格！點有圈圈的地方。` : '💡 試試看把這顆往前走一格，幫後面的彈珠搭橋。', 'good');
  }
  function undo() {
    if (!g || g.over || g.thinking || g.anim || !g.hist.length) return;
    const n = g.lv ? 2 : 1;
    if (g.lv && (g.undo >= UNDO_MAX || g.hist.length < 2)) return;
    for (let k = 0; k < n; k++) {
      const m = g.hist.pop();
      const p = g.b[m.to], id = g.ids[m.to];
      g.b[m.to] = 0; g.ids[m.to] = 0; g.b[m.from] = p; g.ids[m.from] = id;
    }
    if (g.lv) g.undo++;
    else g.turn = g.turn === 1 ? 2 : 1;
    g.sel = -1; g.hintMove = null;
    paint(); turnMsg();
  }

  // ── 小教室：有沒有過關 ──
  function lessonOk(b, L, whoAt) {
    if (L.target) return L.target.every(([q, r]) => b[ix(q, r)] === 1) && (!L.who || whoAt === ix(L.target[0][0], L.target[0][1]));
    if (L.zone) return b.every((p, i) => p !== 1 || inGoal(i, 1));
    return false;
  }
  function checkLesson() {
    const L = LESSONS[g.ln];
    if (lessonOk(g.b, L, L.who ? g.ids.indexOf(g.whoId) : -1)) { lessonDone(); return; }
    if (L.who && g.ids[ix(L.target[0][0], L.target[0][1])] && g.b[ix(L.target[0][0], L.target[0][1])] === 1 && g.ids.indexOf(g.whoId) !== ix(L.target[0][0], L.target[0][1])) {
      say('要讓<b>最下面那顆</b>（有 👑 的）走到星星喔！按「🔁 再試一次」。', 'warn'); g.sel = -1; paint(); return;
    }
    if (L.limit && g.used >= L.limit) {
      say(`步數用完了（最多 ${L.limit} 步）。沒關係，按「🔁 再試一次」${L.title === '自己搭橋' ? '，記得先動右上那顆搭橋' : ''}！`, 'warn');
      g.sel = -1; paint();
      return;
    }
    turnMsg();
  }
  function lessonDone() {
    const next = g.ln + 1;
    setTutDone(next);
    if (next >= LESSONS.length) {
      g.over = true;
      let r = { text: '🎓 跳棋小教室全部學完了！', win: true, tut: true };
      if (ctx.wins(TUT_LV.id) === 0) r = Object.assign(r, ctx.grant(TUT_LV, 1, LESSONS.length));
      else r.note = '複習完畢！小教室的星星只有第一次學完才有。';
      g.result = r;
      showResult();
      return;
    }
    const L = LESSONS[g.ln];
    if (L.info) { start('tut', null, next); return; }
    g.over = true;
    g.result = { text: `👏 第 ${g.ln + 1} 關「${L.title}」過關！`, tut: true, next: true };
    ctx.petSay(['汪！好厲害！', '你學會了！', '汪汪～跳得好！'][g.ln % 3]);
    showResult();
  }

  function finish(winner) {
    g.over = true; g.sel = -1;
    const sec = Math.max(1, Math.round((Date.now() - (g.started || Date.now())) / 1000));
    if (!g.lv) {
      g.result = { text: winner === 1 ? '● 粉紅贏了！' : winner === 2 ? '● 薄荷藍贏了！' : '平手！' };
    } else if (winner === 1 && g.lv.prac && ctx.wins(g.lv.id) > 0) {
      g.result = { text: '🎉 你贏了狗狗！', win: true, note: '這個練習賽以前贏過了，星星只有第一次有。準備好就去「第 3 步」跟狗狗正式比賽吧！' };
    } else if (winner === 1) {
      const r = ctx.grant(g.lv, sec, g.hist.length);
      g.result = Object.assign({ text: '🎉 你贏了狗狗！', win: true }, r);
      if (g.lv.prac) g.result.note = (r.note ? r.note + ' ' : '') + (g.lv.id === 'ckp1' ? '下一關：6 顆賽跑！' : '你準備好了！去「第 3 步」跟狗狗正式比賽吧！');
    } else {
      g.result = { text: winner === 2 ? '🐶 這一盤狗狗先到了，再試一次！' : '平手！', lose: true };
      if (winner === 2) ctx.petSay('汪！這一盤我先到終點～再來一盤吧！');
    }
    paint();
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#ckResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.className = 'pz-result' + (r.lose ? ' lose' : '');
    const tutBtns = r.next
      ? '<button class="btn btn-soft" id="ckRe">🔁 再玩一次這關</button><button class="btn btn-orange" id="ckGo">下一關 ▶</button>'
      : r.tut ? '<button class="btn btn-soft pz-quit" id="ckHome">🏠 回益智選單</button><button class="btn btn-orange" id="ckPlay">🐶 跟狗狗下一盤</button>' : '';
    box.innerHTML = `
      <div class="pz-win">${r.text}</div>
      ${r.win && !r.tut ? `<div class="ty-result-grid"><div><b>${g.hist.length}</b><span>手數</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>` : ''}
      ${r.tut && r.stars ? `<p class="ty-note">得到 ⭐ ${r.stars}、✨ ${r.xp || 0} XP！</p>` : ''}
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns">
        ${tutBtns || `<button class="btn btn-soft pz-quit" id="ckHome">🏠 回益智選單</button>
        <button class="btn btn-orange" id="ckAgain">🔁 再下一盤</button>`}
      </div>`;
    const on = (sel, fn) => { const el = box.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#ckHome', () => { g = null; ctx.back(); });
    on('#ckAgain', () => start(g.mode, g.lv ? g.lv.id : null));
    on('#ckRe', () => start('tut', null, g.ln));
    on('#ckGo', () => start('tut', null, g.ln + 1));
    on('#ckPlay', () => start('ai', 'ck1'));
    say('');
  }

  // 自我測試：小教室每一關都過得了（在步數內），狗狗對狗狗一定下得完
  function solvable(L) {
    if (!L.limit) return true;
    const b0 = new Array(NC).fill(0);
    L.pieces.forEach(([q, r, p]) => { b0[ix(q, r)] = p; });
    const seen = new Set();
    let layer = [[b0, L.who ? ix(L.who[0], L.who[1]) : -1]];
    for (let d = 0; d < L.limit; d++) {
      const nx = [];
      for (const [b, w] of layer) for (const m of allMoves(b, 1)) {
        const c = b.slice(); apply(c, m);
        const w2 = m.from === w ? m.to : w;
        if (lessonOk(c, L, w2)) return true;
        const k = c.join('') + '|' + w2;
        if (!seen.has(k)) { seen.add(k); nx.push([c, w2]); }
      }
      layer = nx;
    }
    return false;
  }
  function selfPlay(k1, k2, n) {
    const b = freshBoard(n);
    let turn = 1;
    for (let n = 0; n < MOVE_CAP; n++) {
      const m = aiMove(b, turn, turn === 1 ? k1 : k2);
      if (m) { apply(b, m); if (won(b, turn)) return { winner: turn, n: n + 1 }; }
      turn = turn === 1 ? 2 : 1;
    }
    return { winner: 0, n: MOVE_CAP };
  }
  function checkAll() {
    const errs = [];
    if (NC !== 121) errs.push('洞的數量 ' + NC);
    if (HOME[1].length !== 10 || HOME[2].length !== 10) errs.push('三角形不是 10 個洞');
    // 連跳：一排間隔的彈珠可以一路跳
    const b = new Array(NC).fill(0); b[ix(0, 4)] = 1; b[ix(0, 3)] = 2; b[ix(0, 1)] = 2;
    const ms = movesFrom(b, ix(0, 4));
    if (!ms.some(m => m.to === ix(0, 0) && m.path.length === 3)) errs.push('連跳');
    if (ms.some(m => m.to === ix(0, 1))) errs.push('跳到有彈珠的洞');
    // 進終點不能出來
    const b2 = new Array(NC).fill(0); b2[ix(2, -5)] = 1;
    if (movesFrom(b2, ix(2, -5)).some(m => !inGoal(m.to, 1))) errs.push('出了終點');
    LESSONS.forEach((L, i) => { if (!solvable(L)) errs.push('小教室第 ' + (i + 1) + ' 關過不了'); });
    PRACTICE.forEach(lv => {
      const fb = freshBoard(lv.n);
      if (fb.filter(v => v === 1).length !== lv.n || fb.filter(v => v === 2).length !== lv.n) errs.push(lv.short + '彈珠數量');
      if (!selfPlay('normal', 'easy', lv.n).winner) errs.push(lv.short + '下不完');
    });
    checkAll.errs = errs;
    return !errs.length;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-ck]').forEach(b => b.addEventListener('click', () => start('ai', b.dataset.ck)));
      el.querySelectorAll('[data-ck2]').forEach(b => b.addEventListener('click', () => start('two', null)));
      el.querySelectorAll('[data-ckt]').forEach(b => b.addEventListener('click', () => start('tut', null, Math.min(tutDone(), LESSONS.length - 1))));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.over && g.mode !== 'tut'; },
    isFree() { return !!g && g.mode === 'tut'; },   // v3.100.0：小教室不扣時間
    ROOMS: ['小教室'],
    learn() { start('tut', null, Math.min(tutDone(), LESSONS.length - 1)); },
    hide() { },
    LEVELS, PRACTICE,
    _t: { start, tap, aiMove, movesFrom, allMoves, won, freshBoard, ix, CELLS, HOME, LESSONS, solvable, selfPlay, checkAll, game: () => g, inGoal, total }
  };
  window.PuppyCheckers = api;
})();
