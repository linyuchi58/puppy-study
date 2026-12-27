// 《汪汪小精靈 學習小伙伴》🏀 拋物線投籃（v3.54.0，益智挑戰：物理＋動態操作）
// 從狗狗旁邊把球往後拉（像彈弓），放開就投出去。球會受重力畫出「拋物線」，碰到牆會反彈。
//   ・拉的方向決定「角度」，拉多長決定「力量」；也可以用 ◀ ▶ 按鈕一度一度微調，再按「🚀 投出去」
//   ・前幾關有虛線幫你預測軌跡，後面的關卡虛線越來越短，最後要靠自己想
//   ・後面有「風」（會把球往旁邊推）和「會移動的籃框」
//   ・上一球的路線會留下淡淡的點點，方便比較「角度大一點／力量小一點」會怎樣
//   ・自己寫的小小 2D 物理（重力、風、圓球和線段碰撞反彈），不用外部函式庫
(function () {
  'use strict';
  const W = 16, H = 10, R = 0.32, G = 9.8, VMAX = 14, DT = 1 / 240;
  const LAUNCH = [1.6, 1.4];
  const BASKET_W = 1.5, BASKET_D = 1.0;
  const REST = 0.55;   // 反彈係數

  // walls：[x, y, w, h]（左下角、寬、高）；basket：[x 中心, 籃框高度]；move：[左右振幅, 週期秒]；wind：水平加速度（正＝往右）；guide：虛線預測幾秒（0＝沒有）；sol：一組會進的［角度, 力量］（自我測試用，籃框會動的關是剛開始那一刻投）
  const LEVELS = [
    { id: 'tb1', sol: [76, 80], name: '第一次投籃', short: '🏀 第 1 關', desc: '有虛線幫你看', basket: [11, 1.4], walls: [], wind: 0, guide: 2.5, stars: 1, xp: 3, per: 3 },
    { id: 'tb2', sol: [67, 88], name: '越過高牆', short: '🏀 第 2 關', desc: '要投高一點', basket: [12.5, 1.4], walls: [[7, 0, 0.6, 5.2]], wind: 0, guide: 2.5, stars: 1, xp: 3, per: 3 },
    { id: 'tb3', sol: [61, 89], name: '高台上的籃框', short: '🏀 第 3 關', desc: '虛線變短了', basket: [12.2, 4.8], walls: [[10.9, 0, 2.6, 3.6]], wind: 0, guide: 0.6, stars: 2, xp: 6, per: 2 },
    { id: 'tb4', sol: [33, 83], name: '低低的屋頂', short: '🏀 第 4 關', desc: '不能投太高', basket: [13.2, 1.4], walls: [[4.5, 5, 6.5, 5]], wind: 0, guide: 0.6, stars: 2, xp: 6, per: 2 },
    { id: 'tb5', sol: [49, 84], name: '逆風投籃', short: '🌬️ 第 5 關', desc: '風會把球往回吹', basket: [12, 1.4], walls: [[8, 0, 0.6, 3]], wind: -2.2, guide: 0.35, stars: 3, xp: 10, per: 2 },
    { id: 'tb6', sol: [27, 86], name: '會跑的籃框', short: '🎯 第 6 關', desc: '籃框左右移動＋順風', basket: [11.5, 1.4], move: [2.2, 4], walls: [], wind: 1.2, guide: 0, stars: 4, xp: 15, per: 1 },
    // v3.74.0（老師 12-18：再加關卡）：每一關都用 simulate 把所有角度／力量試過一遍，確定投得進（能進的組合比前面少＝比較難）
    { id: 'tb7', sol: [43, 74], name: '穿過窗戶', short: '🪟 第 7 關', desc: '從牆上的洞穿過去', basket: [12.5, 1.4], walls: [[7, 0, 0.6, 3.2], [7, 5.2, 0.6, 4.8]], wind: 0, guide: 0.35, stars: 3, xp: 10, per: 2 },
    { id: 'tb8', sol: [58, 96], name: '牆後的籃框', short: '🧱 第 8 關', desc: '籃框躲在高牆後面', basket: [14.6, 1.4], walls: [[12.6, 0, 0.5, 5.5]], wind: 0, guide: 0.3, stars: 3, xp: 10, per: 2 },
    { id: 'tb9', sol: [61, 96], name: '高樓籃框', short: '🏢 第 9 關', desc: '籃框在高高的大樓上', basket: [13.6, 6.2], walls: [[12.4, 0, 2.4, 5.0]], wind: 0, guide: 0, stars: 4, xp: 12, per: 2 },
    { id: 'tb10', sol: [27, 86], name: '山洞投籃', short: '⛰️ 第 10 關', desc: '低低的山洞＋小石頭', basket: [13.5, 1.4], walls: [[4, 3.6, 8, 6.4], [9, 0, 0.5, 1.2]], wind: 0, guide: 0.3, stars: 4, xp: 12, per: 2 },
    { id: 'tb11', sol: [46, 82], name: '強風來了', short: '🌪️ 第 11 關', desc: '超強逆風，要用力', basket: [10, 1.4], walls: [[6, 0, 0.5, 4]], wind: -3.5, guide: 0, stars: 4, xp: 14, per: 1 },
    { id: 'tb12', sol: [58, 84], name: '跑跑籃框逆風', short: '🎯 第 12 關', desc: '籃框會跑＋逆風＋矮牆', basket: [12, 1.4], move: [1.8, 3.5], walls: [[8, 0, 0.5, 3.4]], wind: -1.4, guide: 0, stars: 5, xp: 18, per: 1 },
    // v3.109.0（老師 12-27：再加關卡）：一樣用 simulate 找過所有角度／力量；sol 選「差一兩度也會進」的那一組
    { id: 'tb13', sol: [55, 84], name: '煙囪投籃', short: '🔥 第 13 關', desc: '籃框夾在兩道高牆中間', basket: [12, 1.4], walls: [[10.6, 0, 0.4, 4.4], [13, 0, 0.4, 4.4]], wind: 0, guide: 0.35, stars: 4, xp: 12, per: 2 },
    { id: 'tb14', sol: [49, 96], name: '兩道高牆', short: '🧱 第 14 關', desc: '一次飛過兩道牆', basket: [13.4, 1.4], walls: [[5.5, 0, 0.5, 4.2], [9.5, 0, 0.5, 5.6]], wind: 0, guide: 0.3, stars: 4, xp: 12, per: 2 },
    { id: 'tb15', sol: [51, 83], name: '屋簷下的籃框', short: '🏠 第 15 關', desc: '太高會撞到屋簷', basket: [13.4, 3.4], walls: [[11.8, 0, 3.2, 2.2], [12, 5.6, 4, 0.5]], wind: 0, guide: 0.3, stars: 4, xp: 12, per: 2 },
    { id: 'tb16', sol: [61, 69], name: '鑽過門縫', short: '🚪 第 16 關', desc: '讓球在地上彈一下鑽過去', basket: [13.6, 1.4], walls: [[10.2, 2.6, 0.5, 7.4]], wind: 0, guide: 0.3, stars: 4, xp: 14, per: 2 },
    { id: 'tb17', sol: [71, 92], name: '順風上高樓', short: '🌬️ 第 17 關', desc: '投高高，讓風幫忙推', basket: [13.2, 6.4], walls: [[7, 0, 0.5, 4.4], [12, 0, 2.4, 5.2]], wind: 1.8, guide: 0, stars: 5, xp: 16, per: 1 },
    { id: 'tb18', sol: [46, 80], name: '終極神射手', short: '👑 第 18 關', desc: '窗戶＋逆風＋會跑的籃框', basket: [12, 1.4], move: [1.6, 3.2], walls: [[7, 0, 0.5, 3], [7, 5.8, 0.5, 4.2]], wind: -1.4, guide: 0, stars: 5, xp: 20, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const fx = k => { try { window.PuppyFx && window.PuppyFx.tone(k); } catch (e) { /* 忽略 */ } };

  // ── 物理 ──
  function basketX(lv, t) { return lv.move ? lv.basket[0] + lv.move[0] * Math.sin(2 * Math.PI * t / lv.move[1]) : lv.basket[0]; }
  // 所有會碰到的線段：地板、左右牆、題目的牆、籃框（左右兩邊＋底）
  function segments(lv, bx) {
    const S = [[-1, 0, W + 1, 0], [0, 0, 0, H * 3], [W, 0, W, H * 3]];
    lv.walls.forEach(([x, y, w, h]) => { S.push([x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]); });
    const by = lv.basket[1], hw = BASKET_W / 2;
    S.push([bx - hw, by, bx - hw + 0.12, by - BASKET_D], [bx + hw, by, bx + hw - 0.12, by - BASKET_D], [bx - hw + 0.12, by - BASKET_D, bx + hw - 0.12, by - BASKET_D]);
    return S;
  }
  function collide(b, S) {
    let hit = false;
    for (let k = 0; k < S.length; k++) {
      const [x1, y1, x2, y2] = S[k];
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
      let u = L2 ? ((b.x - x1) * dx + (b.y - y1) * dy) / L2 : 0;
      u = Math.max(0, Math.min(1, u));
      const cx = x1 + u * dx, cy = y1 + u * dy;
      let nx = b.x - cx, ny = b.y - cy;
      const d = Math.hypot(nx, ny);
      if (d >= R || d === 0) continue;
      nx /= d; ny /= d;
      b.x = cx + nx * R; b.y = cy + ny * R;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
        const vn2 = -vn * REST, vt2 = vt * 0.97;
        b.vx = vn2 * nx + vt2 * tx; b.vy = vn2 * ny + vt2 * ty;
        if (-vn > 1.2) hit = true;
      }
    }
    return hit;
  }
  function inBasket(lv, b, bx) {
    const by = lv.basket[1];
    return Math.abs(b.x - bx) < BASKET_W / 2 - 0.12 && b.y < by - 0.05 && b.y > by - BASKET_D - 0.1;
  }
  function velocity(angle, power) {
    const a = angle * Math.PI / 180, v = VMAX * power / 100;
    return [v * Math.cos(a), v * Math.sin(a)];
  }
  // 一顆球往前算一步（dt），回傳 'in'｜'out'｜'' 和有沒有撞到
  function stepBall(lv, b, t) {
    b.vx += lv.wind * DT; b.vy -= G * DT;
    b.x += b.vx * DT; b.y += b.vy * DT;
    const bx = basketX(lv, t);
    const hit = collide(b, segments(lv, bx));
    if (inBasket(lv, b, bx)) return { res: 'in', hit };
    if (b.x < -2 || b.x > W + 2 || b.y < -2) return { res: 'out', hit };
    const sp = Math.hypot(b.vx, b.vy);
    b.slow = sp < 0.35 ? (b.slow || 0) + DT : 0;
    if (b.slow > 0.4 || b.age > 9) return { res: 'out', hit };
    return { res: '', hit };
  }
  // 整球模擬（自我測試、找答案用）：phase＝投出去時籃框的時間
  function simulate(lv, angle, power, phase) {
    const [vx, vy] = velocity(angle, power);
    const b = { x: LAUNCH[0], y: LAUNCH[1], vx, vy, age: 0 };
    let t = phase || 0;
    for (let i = 0; i < 240 * 10; i++) {
      b.age += DT; t += DT;
      const r = stepBall(lv, b, t);
      if (r.res) return r.res;
    }
    return 'out';
  }
  function findShot(lv, phase) {
    for (let p = 30; p <= 100; p += 2) for (let a = 10; a <= 85; a += 1) if (simulate(lv, a, p, phase) === 'in') return [a, p];
    return null;
  }
  function starsFor(lv, throws) { return Math.max(1, lv.stars - (throws <= 2 ? 0 : throws <= 4 ? 1 : 2)); }

  let ctx = null;
  let g = null;   // { lv, angle, power, throws, ball, trail, last, t0, flying, started, done, result, msg }
  let raf = 0, lastT = 0;

  function start(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    g = { lv, angle: 45, power: 60, throws: 0, ball: null, trail: [], last: [], t: 0, started: 0, done: false, result: null, msg: '', scoredAt: 0 };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), b = ctx.best(lv.id);
      return `<button class="pz-level${wins ? ' done' : ''}" data-toss="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${b ? `｜最快 ${ctx.fmtTime(b)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🏀 拋物線投籃</h3>
      <p class="section-sub" style="margin-top:0;">從狗狗手上的球<b>往後拉</b>（像彈弓），放開就投出去！<b>拉的方向</b>決定角度，<b>拉多長</b>決定力量。
        球會受<b>重力</b>往下掉，畫出一條彎彎的「拋物線」。投進籃框就過關，投越少次星星越多。</p>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>
      <p class="section-sub">🔬 想一想：力量一樣時，角度 30° 和 60° 哪一個飛比較遠？（試試看，答案可能會讓你嚇一跳）</p>`;
  }
  function playHtml() {
    const lv = g.lv;
    return `
      <div class="card-box pz-play tb-play">
        <div class="pz-top">
          <b class="pz-title">🏀 拋物線投籃：${ctx.esc(lv.name)}</b>
          <span class="pz-stat">🏀 投了 <span id="tbThrows">0</span> 次</span>
          ${lv.wind ? `<span class="pz-stat tb-wind">🌬️ ${lv.wind < 0 ? '← 逆風' : '順風 →'} ${Math.abs(lv.wind)}</span>` : ''}
          <button class="btn btn-soft pz-quit" id="tbQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="tbMsg"></div>
        <div class="tb-stage"><canvas id="tbCanvas" aria-label="投籃場地：往後拉球再放開"></canvas></div>
        <div class="tb-aim">
          <span class="tb-ctl"><button class="btn btn-soft" data-aim="a-">◀</button><span>角度 <b id="tbAngle">45</b>°</span><button class="btn btn-soft" data-aim="a+">▶</button></span>
          <span class="tb-ctl"><button class="btn btn-soft" data-aim="p-">◀</button><span>力量 <b id="tbPower">60</b>%</span><button class="btn btn-soft" data-aim="p+">▶</button></span>
          <button class="btn btn-orange" id="tbGo">🚀 投出去</button>
          ${window.PuppyAnswer ? window.PuppyAnswer.btn('tbAns', '📖 解答示範') : ''}
        </div>
        <p class="section-sub pz-tip">👆 <b>在場地上按住往左下拉</b>，放開就投；或用 ◀ ▶ 一點一點調，再按「🚀 投出去」。</p>
        <div class="pz-result" id="tbResult" hidden></div>
      </div>`;
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#tbMsg');
    if (!m) return;
    m.textContent = t;
    m.className = 'pz-msg' + (cls ? ' ' + cls : '');
  }
  function paintAim() {
    const p = ctx.pane; if (!p || !g) return;
    const a = p.querySelector('#tbAngle'), w = p.querySelector('#tbPower'), n = p.querySelector('#tbThrows');
    if (a) a.textContent = g.angle; if (w) w.textContent = g.power; if (n) n.textContent = g.throws;
    const busy = !!g.ball || g.done;
    p.querySelectorAll('[data-aim], #tbGo').forEach(b => { b.disabled = busy; });
  }

  // ── 畫面 ──
  let cv = null, c2 = null, scale = 40;
  function fit() {
    if (!cv) return;
    const wrap = cv.parentElement;
    // 寬度：不超過 760，也不要高到把下面的按鈕擠出畫面（電腦螢幕比較矮）
    const byH = ((window.innerHeight || 800) - 470) * W / H;
    const w = Math.max(280, Math.min(wrap.clientWidth || 600, 760, Math.max(420, byH)));
    const h = Math.round(w * H / W);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    scale = w / W;
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const X = x => x * scale, Y = y => (H - y) * scale;
  function draw() {
    if (!cv || !g) return;
    const lv = g.lv, cw = W * scale, ch = H * scale;
    c2.clearRect(0, 0, cw, ch);
    const sky = c2.createLinearGradient(0, 0, 0, ch); sky.addColorStop(0, '#dff3ff'); sky.addColorStop(1, '#fffaf0');
    c2.fillStyle = sky; c2.fillRect(0, 0, cw, ch);
    // 格線（每 1 公尺淡淡一條，讓學生比較距離）
    c2.strokeStyle = 'rgba(80,110,140,.08)'; c2.lineWidth = 1;
    for (let x = 1; x < W; x++) { c2.beginPath(); c2.moveTo(X(x), 0); c2.lineTo(X(x), ch); c2.stroke(); }
    for (let y = 1; y < H; y++) { c2.beginPath(); c2.moveTo(0, Y(y)); c2.lineTo(cw, Y(y)); c2.stroke(); }
    // 地板
    c2.fillStyle = '#8bc34a'; c2.fillRect(0, Y(0) - 4, cw, 8);
    // 牆
    lv.walls.forEach(([x, y, w, h]) => {
      c2.fillStyle = '#c08457'; c2.fillRect(X(x), Y(y + h), w * scale, h * scale);
      c2.strokeStyle = '#8a5a35'; c2.lineWidth = 2; c2.strokeRect(X(x), Y(y + h), w * scale, h * scale);
      c2.strokeStyle = 'rgba(0,0,0,.12)'; c2.lineWidth = 1;
      for (let yy = y + 0.5; yy < y + h; yy += 0.5) { c2.beginPath(); c2.moveTo(X(x), Y(yy)); c2.lineTo(X(x + w), Y(yy)); c2.stroke(); }
    });
    // 風
    if (lv.wind) {
      c2.fillStyle = 'rgba(70,130,200,.35)'; c2.font = `${Math.round(scale * 0.55)}px sans-serif`;
      const off = ((g.t * 1.6 * Math.sign(lv.wind)) % 3 + 3) % 3;
      for (let k = 0; k < 6; k++) { const xx = ((k * 3 + off) % 16), yy = 8.6 - (k % 3) * 0.7; c2.fillText(lv.wind < 0 ? '⟵' : '⟶', X(xx), Y(yy)); }
    }
    // 籃框
    const bx = basketX(lv, g.t), by = lv.basket[1], hw = BASKET_W / 2;
    c2.strokeStyle = 'rgba(255,255,255,.9)'; c2.lineWidth = 1.5;
    for (let k = 0; k <= 4; k++) { const u = k / 4; c2.beginPath(); c2.moveTo(X(bx - hw + u * BASKET_W), Y(by)); c2.lineTo(X(bx - hw + 0.12 + u * (BASKET_W - 0.24)), Y(by - BASKET_D)); c2.stroke(); }
    c2.strokeStyle = '#e11d48'; c2.lineWidth = Math.max(3, scale * 0.12); c2.lineCap = 'round';
    c2.beginPath(); c2.moveTo(X(bx - hw), Y(by)); c2.lineTo(X(bx - hw + 0.12), Y(by - BASKET_D)); c2.lineTo(X(bx + hw - 0.12), Y(by - BASKET_D)); c2.lineTo(X(bx + hw), Y(by)); c2.stroke();
    c2.lineCap = 'butt';
    // 上一球的路線
    c2.fillStyle = 'rgba(234,88,12,.28)';
    g.last.forEach(([x, y]) => { c2.beginPath(); c2.arc(X(x), Y(y), 2, 0, 7); c2.fill(); });
    // 預測虛線
    if (!g.ball && !g.done && lv.guide) {
      const [vx, vy] = velocity(g.angle, g.power);
      c2.fillStyle = 'rgba(37,99,235,.55)';
      for (let s = 0.08; s <= lv.guide; s += 0.08) {
        const x = LAUNCH[0] + vx * s + 0.5 * lv.wind * s * s, y = LAUNCH[1] + vy * s - 0.5 * G * s * s;
        if (y < 0 || x > W) break;
        c2.beginPath(); c2.arc(X(x), Y(y), 2.6, 0, 7); c2.fill();
      }
    }
    // 瞄準的箭頭
    if (!g.ball && !g.done) {
      const a = g.angle * Math.PI / 180, L = 0.6 + 1.8 * g.power / 100;
      c2.strokeStyle = '#2563eb'; c2.lineWidth = 3;
      c2.beginPath(); c2.moveTo(X(LAUNCH[0]), Y(LAUNCH[1])); c2.lineTo(X(LAUNCH[0] + Math.cos(a) * L), Y(LAUNCH[1] + Math.sin(a) * L)); c2.stroke();
      // 拉的橡皮筋
      if (drag) {
        c2.strokeStyle = 'rgba(120,53,15,.6)'; c2.lineWidth = 2;
        c2.beginPath(); c2.moveTo(X(LAUNCH[0]), Y(LAUNCH[1])); c2.lineTo(X(LAUNCH[0] - Math.cos(a) * L), Y(LAUNCH[1] - Math.sin(a) * L)); c2.stroke();
      }
      // 角度弧
      c2.strokeStyle = 'rgba(37,99,235,.35)'; c2.lineWidth = 1.5;
      c2.beginPath(); c2.arc(X(LAUNCH[0]), Y(LAUNCH[1]), scale * 0.9, -a, 0); c2.stroke();
      c2.fillStyle = '#1e3a8a'; c2.font = `bold ${Math.max(11, Math.round(scale * 0.34))}px sans-serif`;
      c2.fillText(g.angle + '°', X(LAUNCH[0] + 1.0), Y(LAUNCH[1] + 0.12));
    }
    // 狗狗
    c2.font = `${Math.round(scale * 1.1)}px sans-serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.fillText('🐶', X(0.75), Y(0.65));
    c2.textAlign = 'start'; c2.textBaseline = 'alphabetic';
    // 球
    const b = g.ball || (g.done ? null : { x: LAUNCH[0], y: LAUNCH[1] });
    if (b) {
      c2.fillStyle = '#f97316'; c2.beginPath(); c2.arc(X(b.x), Y(b.y), R * scale, 0, 7); c2.fill();
      c2.strokeStyle = '#7c2d12'; c2.lineWidth = 1.5; c2.stroke();
      c2.beginPath(); c2.moveTo(X(b.x - R), Y(b.y)); c2.lineTo(X(b.x + R), Y(b.y)); c2.stroke();
      c2.beginPath(); c2.arc(X(b.x), Y(b.y), R * scale, -Math.PI / 2 - 0.5, Math.PI / 2 + 0.5, true); c2.stroke();
    }
  }
  function loop(now) {
    raf = 0;
    if (!g || !cv || !cv.isConnected) return;
    const dt = Math.min(0.05, Math.max(0, (now - (lastT || now)) / 1000));
    lastT = now;
    g.t += dt;
    if (g.ball) {
      const n = Math.round(dt / DT);
      for (let i = 0; i < n && g.ball; i++) {
        const b = g.ball;
        b.age += DT;
        const r = stepBall(g.lv, b, g.t - dt + i * DT);
        if (i % 12 === 0) g.trail.push([b.x, b.y]);
        if (r.hit) fx('bounce');
        if (r.res) { land(r.res); break; }
      }
    }
    draw();
    // 籃框會動、或球在飛才一直畫；其他時候停下來省電
    if (g && (g.ball || g.lv.move || g.lv.wind)) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); } }

  function shoot() {
    if (!g || g.ball || g.done) return false;
    if (!g.started) g.started = Date.now();
    g.throws++;
    const [vx, vy] = velocity(g.angle, g.power);
    g.ball = { x: LAUNCH[0], y: LAUNCH[1], vx, vy, age: 0 };
    g.trail = [];
    fx('tap');
    say(`🏀 第 ${g.throws} 球：角度 ${g.angle}°、力量 ${g.power}%`);
    paintAim();
    kick();
    return true;
  }
  // v3.74.0：📖 解答示範：把角度、力量調成會進的數字並投一次給你看（籃框會動的關卡，照「現在這一刻」重新算）
  function answer() {
    if (!g || g.ball || g.done || !window.PuppyAnswer) return;
    window.PuppyAnswer.used();
    const shot = g.lv.move ? findShot(g.lv, g.t) : g.lv.sol;
    if (!shot) { say('這一刻算不出來，等一下再按一次。'); return; }
    g.angle = shot[0]; g.power = shot[1];
    lastT = 0;   // 算答案花的時間不算進籃框移動
    shoot();
    say(`📖 解答：角度 ${shot[0]}°、力量 ${shot[1]}%${g.lv.move ? '（籃框會動，要抓好時間）' : ''}。看球怎麼飛！`);
  }
  function land(res) {
    g.last = g.trail; g.trail = [];
    g.ball = null;
    if (res === 'in') { finish(); return; }
    const tips = ['差一點！看看淡淡的點點，想想要投高一點還是遠一點？', '調整一下角度或力量再試試！', '小祕訣：一次只改一樣（只改角度、或只改力量），比較容易找到答案。'];
    say('😮 沒進！' + tips[(g.throws - 1) % tips.length], 'warn');
    fx('bad');
    paintAim();
    draw();
  }
  function finish() {
    g.done = true; g.endAt = Date.now();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = starsFor(g.lv, g.throws);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.throws);
    g.result = Object.assign({ sec, throws: g.throws, angle: g.angle, power: g.power }, r);
    fx('win');
    paintAim(); draw();
    showResult();
  }
  function showResult() {
    const box = ctx.pane && ctx.pane.querySelector('#tbResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 進球了！</div>
      <div class="ty-result-grid">
        <div><b>${r.throws}</b><span>投了幾次${r.throws === 1 ? ' 🏅' : ''}</span></div>
        <div><b>${r.angle}° / ${r.power}%</b><span>進球的角度／力量</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="tbHome">🏠 回益智選單</button><button class="btn btn-orange" id="tbAgain">🔁 再玩一次</button></div>`;
    box.querySelector('#tbHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#tbAgain').addEventListener('click', () => start(g.lv.id));
    say(r.throws === 1 ? '🏅 一球就進，神準！' : `完成！記下來：角度 ${r.angle}°、力量 ${r.power}% 會進。`, 'good');
    try { window.PuppyFx && window.PuppyFx.confetti(box); } catch (e) { /* 忽略 */ }
  }

  // ── 拉彈弓 ──
  let drag = null;
  function toWorld(ev) {
    const r = cv.getBoundingClientRect();
    return [(ev.clientX - r.left) / scale, H - (ev.clientY - r.top) / scale];
  }
  function aimFrom(ev) {
    const [x, y] = toWorld(ev);
    const dx = drag.x0 - x, dy = drag.y0 - y;   // 往後拉 → 往前投
    const len = Math.hypot(dx, dy);
    if (len < 0.25) return false;
    let ang = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
    g.angle = Math.max(5, Math.min(85, ang));
    g.power = Math.max(10, Math.min(100, Math.round(len / 4.2 * 100)));
    return true;
  }
  function onDown(ev) {
    if (!g || g.ball || g.done) return;
    ev.preventDefault();
    const [x, y] = toWorld(ev);
    drag = { id: ev.pointerId, x0: x, y0: y, moved: false };
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
  }
  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    ev.preventDefault();
    if (aimFrom(ev)) { drag.moved = true; paintAim(); draw(); }
  }
  function onUp(ev) {
    if (!drag || (ev && ev.pointerId !== undefined && ev.pointerId !== drag.id)) return;
    const moved = drag.moved;
    drag = null;
    if (moved && ev && ev.type === 'pointerup') shoot(); else draw();
  }
  function nudge(k) {
    if (!g || g.ball || g.done) return;
    if (k === 'a-') g.angle = Math.max(5, g.angle - 1);
    if (k === 'a+') g.angle = Math.min(85, g.angle + 1);
    if (k === 'p-') g.power = Math.max(10, g.power - 1);
    if (k === 'p+') g.power = Math.min(100, g.power + 1);
    paintAim(); draw();
  }

  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    drag = null;
    pane.innerHTML = playHtml();
    cv = pane.querySelector('#tbCanvas'); c2 = cv.getContext('2d');
    fit();
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    // 按住 ◀ ▶ 會一直調
    pane.querySelectorAll('[data-aim]').forEach(b => {
      let rep = 0, wait = 0;
      const stop = () => { clearTimeout(wait); clearInterval(rep); };
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); nudge(b.dataset.aim); stop(); wait = setTimeout(() => { rep = setInterval(() => nudge(b.dataset.aim), 70); }, 380); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, stop));
    });
    pane.querySelector('#tbGo').addEventListener('click', shoot);
    const ans = pane.querySelector('#tbAns'); if (ans) ans.addEventListener('click', answer);
    pane.querySelector('#tbQuit').addEventListener('click', async () => { if (g.throws && !g.done && !await PuppyAsk('要離開這一關嗎？')) return; g = null; ctx.back(); });
    paintAim();
    if (g.done && g.result) showResult();
    else if (!g.throws) say(g.lv.guide ? '按住場地往左下拉，看藍色虛線，放開就投！' : '沒有虛線了，靠自己想：角度和力量要多少？');
    draw();
    kick();
    ctx.focus();
  }

  let resizeT = 0;
  const api = {
    attach(c) {
      ctx = c;
      window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (g && cv && cv.isConnected && !drag) { fit(); draw(); } }, 200); });
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-toss]').forEach(b => b.addEventListener('click', () => start(b.dataset.toss)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { drag = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (g && g.ball) { g.ball = null; g.trail = []; } },
    LEVELS,
    _t: { simulate, findShot, velocity, starsFor, basketX, start, shoot, game: () => g, BY_ID, setAim: (a, p) => { if (g) { g.angle = a; g.power = p; paintAim(); draw(); } } }
  };
  window.PuppyToss = api;
})();
