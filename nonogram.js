// 《汪汪小精靈 學習小伙伴》🎨 數字畫圖（v3.54.0，益智挑戰：邏輯＋畫圖）
// 每一列左邊、每一行上面的數字，告訴你那一排有幾段「連在一起的塗色格」。
// 例如「3 1」＝先有 3 格連在一起，中間至少空一格，再有 1 格。照數字推理，全部塗對就會出現一張小圖。
//   ・⬛ 塗色／✖ 打叉（標記「這格一定空白」）兩種筆，可以按住拖動一次塗一整排
//   ・那一排的數字都符合時，數字會變淡
//   ・💡 提示：把一格塗錯的改回來，沒有錯就幫你塗一格（每用一次少 1 顆星，最少 1 顆）
//   ・每一題都用程式檢查過：只靠「一排一排推理」就能解出唯一答案，不用亂猜（自我測試會再檢查一次）
(function () {
  'use strict';

  // [名字, 顏色, 圖（# 塗、. 空，每列用 / 分開）]
  const PICS = {
    5: [
      ['愛心', '#ef4444', '.#.#./#####/#####/.###./..#..'],
      ['小樹', '#16a34a', '..#../.###./#####/..#../.###.'],
      ['箭頭', '#2563eb', '..#../.###./#.#.#/..#../..#..'],
      ['小屋', '#b45309', '..#../.###./#####/#.#.#/#.###'],
      ['杯子', '#7c3aed', '####./#..##/#..#./#..#./.##..'],
      ['小鴨', '#eab308', '.##../###../.##.#/.####/..##.'],
      ['笑臉', '#f97316', '.###./#.#.#/#####/#.#.#/.###.'],
      // v3.74.0 新增
      ['小魚', '#0ea5e9', '...#./.####/#####/.####/...#.'],
      ['星星', '#d4a017', '..#../#####/.###./.#.#./#...#'],
      ['音符', '#7c3aed', '..###/..#.#/..#../###../###..']
    ],
    // v3.109.0（老師 12-27：再加關卡）：6×6
    6: [
      ['蘑菇', '#e11d48', '.####./######/######/..##../..##../.####.'],
      ['小房子', '#b45309', '..##../.####./######/.####./.#..#./.#..#.'],
      ['皇冠', '#d4a017', '#.##.#/#.##.#/######/######/######/.####.'],
      ['機器人', '#0ea5e9', '.####./##..##/######/.####./######/.#..#.'],
      ['鑰匙', '#ca8a04', '.###../.#.#../.###../..#.../..###./..##..'],
      ['鬱金香', '#db2777', '#.##.#/######/.####./..##../#.##.#/.####.']
    ],
    // v3.74.0：新的 7×7（5×5 和 8×8 中間的台階）
    7: [
      ['小貓', '#f59e0b', '#.....#/##...##/#######/#.###.#/#######/.#####./..###..'],
      ['雨滴', '#0284c7', '...#.../..###../.#####./#######/#######/.#####./..###..'],
      ['蝴蝶', '#db2777', '##...##/###.###/#######/..###../#######/###.###/##...##'],
      ['城堡', '#78716c', '#.#.#.#/#######/#.###.#/#######/##...##/##.#.##/##.#.##'],
      // v3.109.0 新增
      ['小鴨子', '#eab308', '..###../..#.##./..####./#..##../######./######./.####..'],
      ['冰淇淋', '#ec4899', '..###../.#####./.#####./#######/..#.#../..###../...#...'],
      ['小飛機', '#2563eb', '...#.../...#.../..###../#######/#######/...#.../..###..']
    ],
    8: [
      ['小狗', '#92400e', '#......#/##.##.##/.######./.#.##.#./.######./..#..#../..####../...##...'],
      ['小魚', '#0ea5e9', '......../..####.#/.######./##.#####/.######./..####.#/......../........'],
      ['火箭', '#dc2626', '...##.../..####../..#..#../..####../.#.##.#./########/#.####.#/...##...'],
      ['香菇', '#e11d48', '..####../.##..##./########/#..##..#/########/..#..#../..#..#../..####..'],
      ['骨頭', '#a8a29e', '.##..##./###..###/.######./..####../..####../.######./###..###/.##..##.'],
      ['小鳥', '#2563eb', '..###.../.#####../##.####./#######./.#######/..######/...###../...#.#..'],
      ['雪人', '#64748b', '...##.../..####../...##.../..####../.######./.######./.######./..####..'],
      ['禮物盒', '#dc2626', '..#..#../...##.../########/#...#..#/########/#...#..#/#...#..#/########']
    ],
    // v3.109.0（老師 12-27：再加關卡）：9×9
    9: [
      ['蝸牛', '#b45309', '..####.#./.######.#/##....###/##.##.###/##..#.###/.##...###/..#######/#########/.........'],
      ['小烏龜', '#16a34a', '........./..####.../.######../######.##/#########/########./.##..##../.##..##../.........'],
      ['鑽石', '#0891b2', '..#####../.##.#.##./##..#..##/#########/.##.#.##./..#.#.#../..#####../...###.../....#....'],
      ['小熊', '#92400e', '##.....##/#########/.#######./##.###.##/#########/###...###/###.#.###/.#######./..#####..'],
      ['狐狸', '#ea580c', '#.......#/##.....##/#########/##.###.##/#########/.###.###./.#######./..#####../...###...'],
      ['杯子蛋糕', '#db2777', '....#..../...###.../..#####../.#######./#########/#########/.#.#.#.#./.#.#.#.#./.#######.']
    ],
    10: [
      ['貓咪', '#f59e0b', '#........#/##......##/#.######.#/##########/#..####..#/##########/####..####/.###..###./..######../...####...'],
      ['雨傘', '#8b5cf6', '....##..../..######../.########./##########/#.#.#.#.##/....#...../....#...../....#...../.#..#...../..##......'],
      ['蘋果', '#ef4444', '.....#..../....#...../..##.###../.########./##########/##########/##########/.########./.########./..##..##..'],
      ['小船', '#0284c7', '....#...../....##..../....###.../....####../....#####./....#...../##########/.########./..######../##########'],
      ['兔子', '#ec4899', '..#....#../..##..##../..##..##../...####.../..######../.##.##.##./.########./..######../.###..###./.##....##.'],
      ['聖誕樹', '#15803d', '....##..../....##..../...####.../..######../...####.../..######../.########./##########/....##..../...####...'],
      ['鯨魚', '#1d4ed8', '........#./......#.#./.......#../..######../.########./##.#######/##########/.########./..######../..........']
    ],
    12: [
      ['汪汪', '#a16207', '##........##/###......###/###.####.###/############/##.##..##.##/##.##..##.##/############/#####..#####/.####..####./..###..###../...######.../....####....'],
      ['星星', '#d4a017', '.....##...../.....##...../....####..../############/.##########./..########../...######.../...######.../..###..###../..##....##../.##......##./.#........#.'],
      ['企鵝', '#334155', '....####..../..########../..##.##.##../..########../.####..####./.###.##.###./.##########./.##########./..########../..########../...######.../..###..###..'],
      ['大愛心', '#e11d48', '...##..##.../..########../.##########./############/############/############/.##########./..########../...######.../....####..../.....##...../............'],
      // v3.109.0 新增
      ['恐龍', '#15803d', '......#####./.....###.###/.....#######/.....#######/.....####.../#....######./#...#####.../##.######.../#########.../.#######..../..##..##..../..##..##....'],
      ['汽車', '#dc2626', '............/...######.../..##.##.##../.###.##.###./.##########./############/############/##.######.##/#...####...#/##.######.##/.##......##./............']
    ],
    // v3.109.0（老師 12-27：再加關卡）：14×14
    14: [
      ['火車', '#2563eb', '.###....######/..#.....#....#/..#..##.#.##.#/.###.##.#.##.#/#########....#/##############/##############/##############/#.############/##############/.###.###.####./.#.#.#.#.#..#./.###.###.####./..............'],
      ['貓頭鷹', '#92400e', '##..........##/####......####/##############/##...####...##/#.....##.....#/#..##.##.##..#/#..##.##.##..#/##...#..#...##/#####....#####/.#####..#####./.############./.############./..##########../...###..###...'],
      ['鳳梨', '#ca8a04', '...#..##..#.../....######..../...########.../.....####...../...########.../..##.####.##../.####.##.####./.############./.###.####.###./.############./.####.##.####./..##.####.##../...########.../.....####.....']
    ],
    // v3.74.0：新的 15×15 超級大師
    15: [
      ['小狗頭', '#92400e', '..##.......##../.####.....####./.#####...#####./.##############/..############./..##..###..##../..##..###..##../..############./...##########../...####..####../....###..###.../....########.../.....######..../......####...../...............'],
      ['帆船', '#0369a1', '.......#......./.......##....../.......###...../.......####..../.......#####.../.......######../.......#######./.......#......./.......#......./###############/.#############./..###########../...#########.../.###.###.###.../#...#...#...###'],
      // v3.109.0 新增
      ['太空船', '#7c3aed', '.......#......./......###....../.....#####...../....#######..../...##.....##.../...#..#.#..#.../...##.....##.../..###########../.#############./###.##.#.##.###/.#############./...#########.../....#.....#..../...##.....##.../..##.......##..'],
      ['生日蛋糕', '#db2777', '...#...#...#.../..###.###.###../...#...#...#.../...#...#...#.../.#############./.#############./.##.###.###.##./.#...#...#...#./###############/###############/#.##.##.##.##.#/###############/##.##.###.##.##/###############/.#############.']
    ]
  };
  const LEVELS = [
    { id: 'nn5', n: 5, name: '5×5 小圖', short: '🎨 5×5', desc: '先學會看數字', stars: 1, xp: 3, per: 3 },
    { id: 'nn6', n: 6, name: '6×6 小插畫', short: '🎨 6×6', desc: '5×5 會了就來這裡', stars: 1, xp: 4, per: 2 },
    { id: 'nn7', n: 7, name: '7×7 小畫家', short: '🎨 7×7', desc: '比 5×5 難一點點', stars: 2, xp: 5, per: 2 },
    { id: 'nn8', n: 8, name: '8×8 圖畫', short: '🎨 8×8', desc: '要一排一排推理', stars: 2, xp: 6, per: 2 },
    { id: 'nn9', n: 9, name: '9×9 動物和點心', short: '🎨 9×9', desc: '比 8×8 再難一點點', stars: 3, xp: 8, per: 2 },
    { id: 'nn10', n: 10, name: '10×10 圖畫', short: '🎨 10×10', desc: '行和列交叉想', stars: 3, xp: 10, per: 2 },
    { id: 'nn12', n: 12, name: '12×12 大師', short: '🎨 12×12', desc: '耐心大挑戰', stars: 4, xp: 15, per: 1 },
    { id: 'nn14', n: 14, name: '14×14 高手', short: '🎨 14×14', desc: '挑戰 15×15 之前先練這裡', stars: 5, xp: 18, per: 1 },
    { id: 'nn15', n: 15, name: '15×15 超級大師', short: '🎨 15×15', desc: '最大張的圖', stars: 5, xp: 20, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const fx = k => { try { window.PuppyFx && window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };

  function parse(str) { return str.split('/').map(r => [...r].map(c => (c === '#' ? 1 : 0))); }
  function clues(line) {
    const r = []; let c = 0;
    line.forEach(v => { if (v === 1) c++; else if (c) { r.push(c); c = 0; } });
    if (c) r.push(c);
    return r.length ? r : [0];
  }
  function cluesOf(m) {
    const n = m.length;
    return { rows: m.map(clues), cols: m[0].map((_, x) => clues(m.map(r => r[x]))), n };
  }
  // ── 一排一排推理的解題程式（-1 未知、0 空、1 塗）：給自我測試、提示用 ──
  function lineSolve(cl, cur) {
    const n = cur.length, blocks = cl[0] === 0 ? [] : cl;
    const can1 = new Array(n).fill(false), can0 = new Array(n).fill(false);
    let any = false;
    (function rec(i, pos, arr) {
      if (i === blocks.length) {
        for (let k = pos; k < n; k++) if (cur[k] === 1) return;
        any = true;
        for (let k = 0; k < n; k++) { if (k < arr.length && arr[k]) can1[k] = true; else can0[k] = true; }
        return;
      }
      const b = blocks[i];
      for (let s = pos; s + b <= n; s++) {
        let ok = true;
        for (let k = pos; k < s; k++) if (cur[k] === 1) { ok = false; break; }
        if (!ok) break;
        for (let k = s; k < s + b; k++) if (cur[k] === 0) { ok = false; break; }
        if (!ok || (s + b < n && cur[s + b] === 1)) continue;
        const a = arr.concat(new Array(s - pos).fill(0), new Array(b).fill(1));
        if (s + b < n) rec(i + 1, s + b + 1, a.concat([0])); else rec(i + 1, s + b, a);
      }
    })(0, 0, []);
    if (!any) return null;
    return cur.map((v, k) => (v !== -1 ? v : can1[k] && !can0[k] ? 1 : !can1[k] && can0[k] ? 0 : -1));
  }
  function solve(C) {
    const n = C.n, g = Array.from({ length: n }, () => new Array(n).fill(-1));
    let ch = true;
    while (ch) {
      ch = false;
      for (let y = 0; y < n; y++) { const r = lineSolve(C.rows[y], g[y]); if (!r) return null; r.forEach((v, x) => { if (v !== g[y][x]) { g[y][x] = v; ch = true; } }); }
      for (let x = 0; x < n; x++) { const c = lineSolve(C.cols[x], g.map(r => r[x])); if (!c) return null; c.forEach((v, y) => { if (v !== g[y][x]) { g[y][x] = v; ch = true; } }); }
    }
    return g;
  }

  let ctx = null;
  let g = null;   // { lv, pic:{name,color,m}, C, cells:[[0 空,1 塗,2 叉]], pen:1|2, hist, hints, started, done, result, msg, hint:[x,y] }
  let lastPic = {};

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    const list = PICS[lv.n];
    let k = Math.floor(Math.random() * list.length);
    if (list.length > 1 && k === lastPic[lv.n]) k = (k + 1) % list.length;
    lastPic[lv.n] = k;
    startPic(lv, k);
  }
  function startPic(lv, k) {
    const [name, color, str] = PICS[lv.n][k];
    const m = parse(str);
    g = { lv, pic: { name, color, m, k }, C: cluesOf(m), cells: m.map(r => r.map(() => 0)), pen: (g && g.pen) || 1, hist: [], hints: 0, started: 0, done: false, result: null, msg: '', hint: null };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-nono="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🎨 數字畫圖</h3>
      <p class="section-sub" style="margin-top:0;">左邊和上面的數字，告訴你那一排有<b>幾段連在一起的塗色格</b>。例如「<b>3 1</b>」＝先 3 格連在一起，<b>中間至少空一格</b>，再 1 格。
        照數字推理把格子塗滿，就會出現一張小圖！</p>
      <div class="nn-demo"><span class="nn-demo-clue">3 1</span>${[1, 1, 1, 0, 1].map(v => `<i class="${v ? 'f' : ''}"></i>`).join('')}<span class="nn-demo-clue">　5 格裡：⬛⬛⬛⬜⬛</span></div>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>
      <p class="section-sub">🔎 小祕訣：先找<b>數字很大</b>的那一排（例如 5 格裡的「5」、「4」），一定有幾格可以先塗；確定是空白的格子就用 ✖ 標起來。</p>`;
  }

  function cellPx() {
    const n = g.lv.n;
    const w = Math.max(260, Math.min((ctx.pane && ctx.pane.clientWidth) || 360, 720) - 28);
    const maxClue = Math.max(...g.C.rows.map(r => r.length));
    // 左邊數字欄大約 maxClue × 0.62 格寬
    const cs = Math.floor(w / (n + Math.max(1.3, maxClue * 0.62)));
    return Math.max(20, Math.min(n <= 5 ? 56 : 42, cs));
  }
  function playHtml() {
    return `
      <div class="card-box pz-play nn-play">
        <div class="pz-top">
          <b class="pz-title">🎨 數字畫圖：${ctx.esc(g.lv.name)}</b>
          <span class="pz-stat">⏱ <span id="nnTime">0 秒</span></span>
          <button class="btn btn-soft pz-quit" id="nnQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="nnMsg"></div>
        <div class="nn-wrap"><div class="nn-board" id="nnBoard"></div></div>
        <div class="pz-tools">
          <span class="nn-pens" role="group" aria-label="選筆">
            <button class="btn btn-soft nn-pen" data-pen="1">⬛ 塗色</button><button class="btn btn-soft nn-pen" data-pen="2">✖ 打叉</button>
          </span>
          <button class="btn btn-soft" id="nnUndo">↩ 上一步</button>
          <button class="btn btn-soft" id="nnHint">💡 提示</button>
          <button class="btn btn-soft" id="nnClear">🧽 全部擦掉</button>
          ${window.PuppyAnswer ? window.PuppyAnswer.btn('nnAns') : ''}
        </div>
        <p class="section-sub pz-tip">👆 點一格塗色，<b>按住拖動</b>可以一次塗一整排；再點一次就擦掉。</p>
        <div class="pz-result" id="nnResult" hidden></div>
      </div>`;
  }
  function lineOk(line, cl) { return clues(line.map(v => (v === 1 ? 1 : 0))).join() === cl.join(); }
  function paint() {
    const board = ctx.pane && ctx.pane.querySelector('#nnBoard');
    if (!board || !g) return;
    const n = g.lv.n, cs = cellPx();
    board.style.setProperty('--cs', cs + 'px');
    board.style.setProperty('--fill', g.done ? g.pic.color : '#3f3a52');
    board.style.gridTemplateColumns = `auto repeat(${n}, var(--cs))`;
    const rowOk = g.cells.map((r, y) => lineOk(r, g.C.rows[y]));
    const colOk = g.C.cols.map((cl, x) => lineOk(g.cells.map(r => r[x]), cl));
    let h = '<div class="nn-corner"></div>';
    g.C.cols.forEach((cl, x) => { h += `<div class="nn-cc${colOk[x] ? ' ok' : ''}${x % 5 === 4 && x < n - 1 ? ' b5' : ''}">${cl.map(v => `<span>${v}</span>`).join('')}</div>`; });
    g.cells.forEach((row, y) => {
      h += `<div class="nn-rc${rowOk[y] ? ' ok' : ''}${y % 5 === 4 && y < n - 1 ? ' b5' : ''}">${g.C.rows[y].map(v => `<span>${v}</span>`).join('')}</div>`;
      row.forEach((v, x) => {
        const hint = g.hint && g.hint[0] === x && g.hint[1] === y;
        h += `<div class="nn-c${v === 1 ? ' f' : v === 2 ? ' x' : ''}${x % 5 === 4 && x < n - 1 ? ' br' : ''}${y % 5 === 4 && y < n - 1 ? ' bb' : ''}${hint ? ' hint' : ''}" data-x="${x}" data-y="${y}"></div>`;
      });
    });
    board.innerHTML = h;
    // 手機上 12×12 的左邊數字比較長：放不下就把格子縮小一點（最小 18px）
    const wrap = board.parentElement;
    for (let k = 0, c = cs; k < 12 && wrap && board.scrollWidth > wrap.clientWidth && c > 18; k++) { c--; board.style.setProperty('--cs', c + 'px'); }
    ctx.pane.querySelectorAll('.nn-pen').forEach(b => b.classList.toggle('on', +b.dataset.pen === g.pen));
    const u = ctx.pane.querySelector('#nnUndo'); if (u) u.disabled = g.done || !g.hist.length;
    const hb = ctx.pane.querySelector('#nnHint'); if (hb) { if (g.done) hb.disabled = true; else window.PuppyHint.label('nnHint', g, hintMax()); }
    const cb = ctx.pane.querySelector('#nnClear'); if (cb) cb.disabled = g.done;
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#nnMsg');
    if (!m) return;
    m.textContent = t || (g.pen === 1 ? '⬛ 塗色筆：照數字把格子塗起來。' : '✖ 打叉筆：把「一定是空白」的格子標起來。');
    m.className = 'pz-msg' + (cls || (t && (t.startsWith('💡') || t.startsWith('⚠')) ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#nnTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }

  // ── 拖動塗色：第一格決定「要塗成什麼」，之後只沿著同一列或同一行 ──
  let drag = null;
  function cellAt(ev) {
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const c = el && el.closest && el.closest('.nn-c');
    return c ? [+c.dataset.x, +c.dataset.y] : null;
  }
  function setCell(x, y, v) {
    if (!g || g.done || g.cells[y][x] === v) return false;
    g.cells[y][x] = v;
    const el = ctx.pane.querySelector(`.nn-c[data-x="${x}"][data-y="${y}"]`);
    if (el) { el.classList.toggle('f', v === 1); el.classList.toggle('x', v === 2); el.classList.remove('hint'); }
    return true;
  }
  function onDown(ev) {
    if (!g || g.done) return;
    const p = cellAt(ev);
    if (!p) return;
    ev.preventDefault();
    const [x, y] = p, cur = g.cells[y][x];
    const to = cur === g.pen ? 0 : g.pen;
    if (!g.started) g.started = Date.now();
    g.hist.push(g.cells.map(r => r.slice()));
    if (g.hist.length > 200) g.hist.shift();
    g.hint = null; g.msg = '';
    drag = { id: ev.pointerId, x0: x, y0: y, to, axis: '' };
    setCell(x, y, to);
    fx(to === 1 ? 'place' : to === 2 ? 'tap' : 'remove');
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
  }
  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const p = cellAt(ev);
    if (!p) return;
    let [x, y] = p;
    if (!drag.axis && (x !== drag.x0 || y !== drag.y0)) drag.axis = Math.abs(x - drag.x0) >= Math.abs(y - drag.y0) ? 'h' : 'v';
    if (drag.axis === 'h') y = drag.y0; else if (drag.axis === 'v') x = drag.x0; else return;
    const a = drag.axis === 'h' ? [Math.min(x, drag.x0), Math.max(x, drag.x0)] : [Math.min(y, drag.y0), Math.max(y, drag.y0)];
    for (let i = a[0]; i <= a[1]; i++) {
      const cx = drag.axis === 'h' ? i : x, cy = drag.axis === 'h' ? y : i;
      // 拖動「塗色」時不蓋掉打叉；拖動擦掉只擦同一種
      const cur = g.cells[cy][cx];
      if (drag.to === 0 ? cur === g.pen : cur === 0) setCell(cx, cy, drag.to);
    }
  }
  function onUp(ev) {
    if (!drag || (ev && ev.pointerId !== undefined && ev.pointerId !== drag.id)) return;
    drag = null;
    if (g && g.hist.length && g.hist[g.hist.length - 1].every((r, y) => r.every((v, x) => v === g.cells[y][x]))) g.hist.pop();
    afterChange();
  }
  function afterChange() {
    if (!g || g.done) return;
    if (isSolved()) { finish(); return; }
    paint();
  }
  function isSolved() { return g.pic.m.every((r, y) => r.every((v, x) => (g.cells[y][x] === 1) === (v === 1))); }
  function tapCell(x, y) {   // 自我測試用：點一下
    if (!g || g.done) return;
    if (!g.started) g.started = Date.now();
    g.hist.push(g.cells.map(r => r.slice()));
    g.cells[y][x] = g.cells[y][x] === g.pen ? 0 : g.pen;
    afterChange();
  }
  function undo() {
    if (!g || g.done || !g.hist.length) return;
    g.cells = g.hist.pop(); g.hint = null; g.msg = '';
    fx('undo'); paint();
  }
  const hintMax = () => ({ 5: 2, 6: 2, 7: 2, 8: 3, 9: 3, 10: 4, 12: 5, 14: 6, 15: 6 }[g.lv.n] || 3);
  // v3.74.0：📖 解答：開一個小框顯示完成的圖，對照著自己塗（不直接塗到題目上）
  function answer() {
    if (!g || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    const n = g.lv.n, sz = n <= 8 ? 22 : n <= 12 ? 18 : 15;
    const cells = g.pic.m.map(r => r.map(v => `<span style="width:${sz}px;height:${sz}px;background:${v ? g.pic.color : '#f1f5f9'}"></span>`).join('')).join('');
    window.PuppyAnswer.show(`數字畫圖：${g.pic.name}`, `<p>完成的圖長這樣（有顏色＝要塗，灰色＝空白）。對照著把格子塗好：</p>
      <div class="ans-grid" style="grid-template-columns:repeat(${n},${sz}px)">${cells}</div>`);
    g.msg = '📖 看過解答了，對照著塗塗看！';
    paint();
  }
  function hint() {
    if (!g || g.done) return;
    const no = window.PuppyHint.why(g, hintMax());
    if (no) { g.msg = no; paint(); return; }
    const n = g.lv.n, m = g.pic.m;
    let pick = null;
    // 1. 有塗錯（不該塗卻塗了）或叉錯（該塗卻打叉）→ 指出來改掉
    for (let y = 0; y < n && !pick; y++) for (let x = 0; x < n && !pick; x++) {
      const v = g.cells[y][x];
      if ((v === 1 && !m[y][x]) || (v === 2 && m[y][x])) pick = [x, y, 'wrong'];
    }
    // 2. 沒錯 → 用推理找一格「現在就推得出來」的該塗格子
    if (!pick) {
      const cur = g.cells.map(r => r.map(v => (v === 1 ? 1 : v === 2 ? 0 : -1)));
      const step = [];
      for (let y = 0; y < n; y++) { const r = lineSolve(g.C.rows[y], cur[y]); if (r) r.forEach((v, x) => { if (v === 1 && cur[y][x] === -1) step.push([x, y]); }); }
      for (let x = 0; x < n; x++) { const c = lineSolve(g.C.cols[x], cur.map(r => r[x])); if (c) c.forEach((v, y) => { if (v === 1 && cur[y][x] === -1) step.push([x, y]); }); }
      const left = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] && g.cells[y][x] !== 1) left.push([x, y]);
      const c = step.length ? step[Math.floor(Math.random() * step.length)] : left[0];
      if (c) pick = [c[0], c[1], 'fill'];
    }
    if (!pick) return;
    if (!g.started) g.started = Date.now();
    g.hints++; window.PuppyHint.used(g);
    g.hist.push(g.cells.map(r => r.slice()));
    const [x, y, kind] = pick;
    g.cells[y][x] = kind === 'wrong' ? 0 : 1;
    g.hint = [x, y];
    g.msg = kind === 'wrong'
      ? `💡 第 ${y + 1} 列第 ${x + 1} 格${m[y][x] ? '應該要塗，不是空白' : '不應該塗'}，已經幫你擦掉了。`
      : `💡 看看第 ${y + 1} 列和第 ${x + 1} 行的數字：這一格一定要塗！`;
    fx('hit');
    if (isSolved()) { finish(); return; }
    paint();
  }
  function starsFor(lv, hints) { return Math.max(1, lv.stars - (hints || 0)); }
  function finish() {
    g.done = true; g.endAt = Date.now(); g.hint = null;
    // 叉叉收掉，圖片換成彩色
    g.cells = g.cells.map(r => r.map(v => (v === 2 ? 0 : v)));
    paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = starsFor(g.lv, g.hints);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.hints);
    g.result = Object.assign({ sec, hints: g.hints }, r);
    g.msg = `🎉 畫出來了，是「${g.pic.name}」！`;
    paint();
    fx('win');
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#nnResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 是「${ctx.esc(g.pic.name)}」！</div>
      <div class="ty-result-grid">
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.hints}</b><span>提示${r.hints ? '' : ' 🏅'}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="nnHome">🏠 回益智選單</button><button class="btn btn-orange" id="nnAgain">🔁 下一張圖</button></div>`;
    box.querySelector('#nnHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#nnAgain').addEventListener('click', () => start(g.lv.id));
    try { window.PuppyFx && window.PuppyFx.confetti(ctx.pane.querySelector('.nn-wrap')); } catch (e) { /* 忽略 */ }
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    drag = null;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    const board = pane.querySelector('#nnBoard');
    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('lostpointercapture', onUp);
    pane.querySelectorAll('.nn-pen').forEach(b => b.addEventListener('click', () => { g.pen = +b.dataset.pen; g.msg = ''; paint(); }));
    pane.querySelector('#nnUndo').addEventListener('click', undo);
    pane.querySelector('#nnHint').addEventListener('click', hint);
    const ans = pane.querySelector('#nnAns'); if (ans) ans.addEventListener('click', () => answer());
    pane.querySelector('#nnClear').addEventListener('click', async () => {
      if (!await PuppyAsk('要把格子全部擦掉嗎？（時間不會重算）')) return;
      g.hist.push(g.cells.map(r => r.slice()));
      g.cells = g.cells.map(r => r.map(() => 0)); g.hint = null; g.msg = ''; paint();
    });
    pane.querySelector('#nnQuit').addEventListener('click', async () => { if (g.started && !g.done && !await PuppyAsk('要離開這一張圖嗎？')) return; g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }

  let ticker = 0, resizeT = 0;
  const api = {
    attach(c) {
      ctx = c;
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
      window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (g && !drag && ctx.pane && ctx.pane.querySelector('#nnBoard')) paint(); }, 200); });
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-nono]').forEach(b => b.addEventListener('click', () => start(b.dataset.nono)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { drag = null; },
    LEVELS,
    PICS,
    _t: { parse, clues, cluesOf, lineSolve, solve, answer, start, startPic, tapCell, hint, undo, game: () => g, BY_ID, starsFor, setPen: p => { if (g) g.pen = p; } }
  };
  window.PuppyNono = api;
})();
