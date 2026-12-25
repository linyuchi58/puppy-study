// 《汪汪小精靈 學習小伙伴》📐 第四招：等底等高 —— 拖頂點、推小球、剪一剪（v3.96.0，老師指定）
//   放在「數學教室／複合圖形的面積／學方法／第四招」裡（area.js 開啟）。
//   1 drag  課本圖：三個三角形的頂點都可以拖，還能疊在一起比
//   2 push  小圓球（或紙條）一排一排往旁邊滑，每排數量不變
//   3 cut   剪一半轉下來、再搬過去，每個三角形都拼成同一個長方形
//   4 find  頂點可以往上往下拖：高變了球數就變；找出面積一樣的位置
//   5 trap  梯形題：紅點拖到紫點，兩塊藍色合成一個大三角形
//   6 chal  闖關（5 題）
// 小球：直徑 BALL＝0.25，每排高 0.25、同一排球碰球（v3.97.1 老師指定：小一點、多一點、不要留空白）。
//   拖頂點時整排平移（剪切變形），所以每排的顆數和疏密都不變。面積 1 平方公分＝16 顆。
(function () {
  'use strict';
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mix = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(0, i);[r[i], r[j]] = [r[j], r[i]]; } return r; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const half = v => Math.round(v * 2) / 2;
  const f1 = v => String(Math.round(v * 10) / 10);
  const f2 = v => String(Math.round(v * 100) / 100);
  const COL = ['#fdf0b8', '#cfe8a9', '#f9d0c4'], DOT = { o: ['#ffb733', '#ffcb66', '#c98200'], b: ['#2f86dc', '#5aa5ea', '#155a9c'], g: ['#9fdcff', '#c2eaff', '#4fa3d1'] };   // 單排、雙排、外框

  // ══════════ 幾何 ══════════
  // 底從 (bx,by) 起、寬 b；頂點 (ax, by＋h)，h 可以是負的（頂點在下面）
  const BALL = 0.25;
  const evenRound = v => { const f = Math.floor(v + 1e-9); return Math.abs(v - f - 0.5) < 1e-6 ? f + f % 2 : Math.round(v); };   // 剛好一半時往偶數靠，總數才不會越加越多
  function rows(bx, b, ax, h, by, ks, sz) {   // ks：指定每排幾顆（梯形題用，兩塊合起來剛好等於大三角形的球數）
    const d = sz || BALL, n = Math.round(Math.abs(h) / d), out = [];
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, w = b * (1 - f), k = ks ? ks[i] : w < d * 0.5 + 1e-9 ? 0 : Math.max(1, evenRound(w / d)), x0 = bx + (ax - bx) * f, r = [];
      for (let j = 0; j < k; j++) r.push([x0 + w * (j + 0.5) / k, by + h * f]);
      out.push({ x0, w, f, y: by + h * f, balls: r });
    }
    return out;
  }
  const count = (b, h) => rows(0, b, 0, h, 0).reduce((s, r) => s + r.balls.length, 0);
  function trapKs(a, b, h) {   // 上邊被頂點分成 a、b 兩段：左塊、右塊每排的球數
    const L = rows(0, a, 0, h, 0).map(r => r.balls.length), T = rows(0, a + b, 0, h, 0).map(r => r.balls.length);
    return [L, T.map((t, i) => t - L[i])];
  }
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  function clipX(poly, lim, keepLess) {
    const out = [], ins = q => keepLess ? q[0] <= lim + 1e-9 : q[0] >= lim - 1e-9;
    poly.forEach((P, i) => {
      const Q = poly[(i + 1) % poly.length], a = ins(P), c = ins(Q);
      if (a) out.push(P);
      if (a !== c) { const t = (lim - P[0]) / (Q[0] - P[0]); out.push([lim, P[1] + t * (Q[1] - P[1])]); }
    });
    return out;
  }
  // 剪拼：底 0～4、頂點 (p,5)。回傳下半（梯形）、上半（三角形）、轉軸、轉好後的每一小片（k＝要往左搬幾個底）
  function cutPieces(p) {
    const M = [p / 2, 2.5], N = [(p + 4) / 2, 2.5], low = [[0, 0], [4, 0], N, M], top = [M, N, [p, 5]];
    const turned = top.map(q => [2 * N[0] - q[0], 2 * N[1] - q[1]]), parts = [];
    [[low, 0], [turned, 1]].forEach(([poly, c]) => {
      for (let k = -3; k <= 3; k++) { const q = clipX(clipX(poly, k * 4, false), k * 4 + 4, true); if (q.length > 2 && area(q) > 1e-6) parts.push({ poly: q, k, c }); }
    });
    return { low, top, N, parts };
  }

  // ══════════ 可以拖的圖板 ══════════
  const U = 40;
  function board(el, o) {
    const W = o.w * U, H = o.h * U, X = x => (x + (o.ox || 0)) * U, Y = y => (o.top - y) * U;
    const S = {
      X, Y,
      poly: (p, fill, extra) => `<polygon points="${p.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' ')}" fill="${fill}" ${extra || 'stroke="#333" stroke-width="2.5" stroke-linejoin="round"'}/>`,
      line: (a, b, col, w, dash) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${col}" stroke-width="${w || 2}" ${dash ? 'stroke-dasharray="9 7"' : ''}/>`,
      text: (x, y, s, size, col) => `<text class="ar-tx" x="${X(x)}" y="${Y(y)}" style="font-size:${size || 26}px" fill="${col || '#333'}">${s}</text>`,
      balls: (rs, col) => rs.map((r, i) => `<g fill="${col[i % 2]}" stroke="${col[2]}" stroke-width="0.9">${r.balls.map(b => `<circle cx="${X(b[0]).toFixed(1)}" cy="${Y(b[1]).toFixed(1)}" r="${BALL * U / 2 - 0.45}"/>`).join('')}</g>`).join(''),
      right: (x, y, dx, dy) => `<path d="M${X(x + dx)} ${Y(y)}V${Y(y + dy)}H${X(x)}" fill="none" stroke="#c2185b" stroke-width="2"/>`,
      grid: (x0, y0, x1, y1) => { let s = ''; for (let x = x0; x <= x1 + 0.01; x++) s += S.line([x, y0], [x, y1], '#dfe6ee', 1.2); for (let y = y0; y <= y1 + 0.01; y++) s += S.line([x0, y], [x1, y], '#dfe6ee', 1.2); return s; }
    };
    el.innerHTML = `<svg class="tr-svg" viewBox="0 0 ${W} ${H}"><g class="tr-dyn"></g>${(o.handles || []).map((h, i) => `<g class="tr-h" data-i="${i}" tabindex="0" role="slider" aria-label="${h.label || '可以拖的頂點'}"><circle r="${o.hit || 50}" fill="transparent"/><circle class="tr-knob" r="${o.knob || 19}" fill="${h.col || '#ff7a00'}" stroke="#fff" stroke-width="4"/><path d="M-6 -5L-11 0L-6 5M6 -5L11 0L6 5" stroke="#fff" stroke-width="3" fill="none"/></g>`).join('')}</svg>`;
    const svg = el.firstChild, dyn = svg.querySelector('.tr-dyn'), hs = [...svg.querySelectorAll('.tr-h')];
    let drag = null;
    const redraw = () => {
      dyn.innerHTML = o.draw(S);
      hs.forEach((g, i) => { const q = o.handles[i].at(); g.style.display = q ? '' : 'none'; if (q) g.setAttribute('transform', `translate(${X(q[0])} ${Y(q[1])})`); });
    };
    const pt = ev => { const m = svg.getScreenCTM().inverse(); return [(ev.clientX * m.a + m.e) / U - (o.ox || 0), o.top - (ev.clientY * m.d + m.f) / U]; };
    hs.forEach((g, i) => {
      const h = o.handles[i];
      g.addEventListener('pointerdown', ev => { if (drag) return; ev.preventDefault(); const q = h.at(), m = pt(ev); drag = { id: ev.pointerId, i, d: [q[0] - m[0], q[1] - m[1]] }; try { g.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } g.classList.add('on'); if (h.start) h.start(); });
      g.addEventListener('pointermove', ev => { if (!drag || drag.id !== ev.pointerId) return; const m = pt(ev); h.move(m[0] + drag.d[0], m[1] + drag.d[1]); redraw(); if (o.after) o.after(); });
      const up = ev => { if (!drag || drag.id !== ev.pointerId) return; drag = null; g.classList.remove('on'); if (h.end) h.end(); redraw(); if (o.after) o.after(); };
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      g.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
      g.addEventListener('touchmove', ev => ev.preventDefault(), { passive: false });
      g.addEventListener('keydown', ev => {
        const k = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[ev.key]; if (!k) return;
        ev.preventDefault(); const q = h.at(); if (h.start) h.start(); h.move(q[0] + k[0], q[1] + k[1]); if (h.end) h.end(); redraw(); if (o.after) o.after();
      });
    });
    redraw();
    return { redraw, svg };
  }

  // ══════════ 畫面共用 ══════════
  const ACTS = [
    { id: 'drag', icon: '👆', name: '拖一拖', sub: '課本的三個三角形，抓住<b>頂點</b>左右拖，看什麼變、什麼不變。' },
    { id: 'push', icon: '🔵', name: '推推看', sub: '三角形裡鋪滿<b>小圓球</b>，拖頂點時球會不會變多？' },
    { id: 'cut', icon: '✂️', name: '剪剪看', sub: '不同樣子的三角形，剪開以後都能拼成<b>同一個長方形</b>。' },
    { id: 'find', icon: '🔍', name: '找一找', sub: '這次頂點可以<b>往上、往下</b>拖，找出面積一樣的地方。' },
    { id: 'trap', icon: '🎯', name: '紅點拖到紫點', sub: '課本梯形題：兩塊藍色怎麼變成<b>一個大三角形</b>？' },
    { id: 'chal', icon: '🏆', name: '闖關', sub: '5 題，每次數字都不一樣。' }
  ];
  const BY = {}; ACTS.forEach(a => { BY[a.id] = a; });
  let pane = null, hk = null, cur = null, A = null, timer = 0;

  function addStyle() {
    if (document.getElementById('trStyle')) return;
    const st = document.createElement('style'); st.id = 'trStyle';
    st.textContent = `
.tr-svg{width:100%;height:auto;display:block;user-select:none;-webkit-user-select:none}
.tr-h{cursor:grab;touch-action:none;outline:none}.tr-h.on{cursor:grabbing}
.tr-h:focus-visible .tr-knob{stroke:#1565c0}
.tr-h .tr-knob{filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.tr-steps{list-style:none;margin:0 0 10px;padding:0;line-height:1.8}
.tr-steps li.ok{color:#2e7d32;font-weight:bold}
.tr-live{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px;margin-bottom:10px}
.tr-live div{border-radius:10px;padding:6px 8px;background:#eef8ee;text-align:center;font-size:.85rem;color:#2e7d32}
.tr-live div.ch{background:#f3f4f7;color:#667}
.tr-live b{display:block;font-size:1.25rem}
.tr-fig{position:static!important}
.tr-side .ar-btnrow{margin:0 0 10px}
`;
    document.head.appendChild(st);
  }
  const cell = (label, v, changes) => `<div class="${changes ? 'ch' : ''}">${label}<b>${v}</b></div>`;
  const $ = s => pane && pane.querySelector(s);
  function shell(title, intro) {
    pane.innerHTML = `<div class="card-box ar-root tr-root"><div class="ar-top"><button class="btn btn-soft" id="trBack">← 回第四招</button><h3>${title}</h3></div>
      <p class="ar-mbox" style="margin-top:0">${intro}</p>
      <div class="ar-split"><div class="ar-fig tr-fig" id="trFig"></div><div class="tr-side"><ul class="tr-steps" id="trSteps"></ul><div class="tr-live" id="trLive"></div><div class="ar-btnrow" id="trBtns"></div><div id="trQ"></div></div></div></div>`;
    $('#trBack').addEventListener('click', leave);
  }
  function leave() { clearInterval(timer); const b = hk.back; pane = null; cur = null; b(); }
  function steps(list) {
    $('#trSteps').innerHTML = list.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✅' : '⬜'} ${t}</li>`).join('');
    if (list.every(x => x[0]) && !A.asked) { A.asked = true; ask(QS[cur]); }
  }
  // 選擇題：opts 第一個是正確答案，畫面會打亂
  const QS = {
    drag: { q: '說說看：這三個三角形的面積都相等嗎？為什麼？', opts: ['相等，因為底都是 4 公分、高都是 5 公分', '不相等，越斜的越大', '不相等，旁邊的邊比較長，面積就比較大', '相等，因為三個形狀一模一樣'], why: '底 4、高 5 都沒有變，面積都是 4×5÷2＝10 平方公分。旁邊的邊變長、形狀變斜，都不影響面積！' },
    push: { q: '頂點往旁邊拖的時候，小球的總數為什麼不變？', opts: ['每一排只是往旁邊滑，每排的球數都沒變', '球偷偷變小了，所以還裝得下', '球擠得更緊了', '剛好碰巧一樣'], why: '每一排的球數一樣多，球和球之間的小縫也一樣，只是整排往旁邊滑。佔的地方一樣大，面積就一樣大！' },
    cut: { q: '三角形面積為什麼可以用「底×高÷2」？', opts: ['剪開後拼成長方形：長和底一樣，寬是高的一半', '因為三角形有兩條斜邊', '因為剪了兩刀', '因為長方形比三角形大 2 倍'], why: '每個三角形都拼成 4×2.5 的長方形，2.5 就是高 5 的一半，所以是 4×5÷2＝10。' },
    find: { q: '面積一樣的頂點，排成什麼樣子？', opts: ['一條和底平行的直線，因為高都一樣', '一個圓形', '一條越來越高的斜線', '沒有規則，到處都有'], why: '頂點在這條平行線上，高都是 5，面積就都是 10。離開這條線，高變了，面積也變了。' },
    trap: { q: '藍色部分的面積是多少平方公分？', opts: ['12×5÷2＝30', '（12＋6）×5÷2＝45', '6×5÷2＝15', '12×5＝60'], why: '兩塊藍色合成粉紅框的大三角形：底 12、高 5，12×5÷2＝30。用梯形減白色三角形檢查：45－15＝30，一樣！' }
  };
  function ask(q) {
    const el = $('#trQ'), ord = mix(q.opts.map((t, i) => i));
    el.innerHTML = `<div class="ar-step"><div class="ar-q">💬 ${q.q}</div><div class="ar-ways">${ord.map(i => `<button class="btn btn-soft" data-o="${i}">${q.opts[i]}</button>`).join('')}</div><div class="ar-msg" id="trMsg"></div></div>`;
    el.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => {
      if (A.done) return;
      if (+b.dataset.o) { b.disabled = true; $('#trMsg').className = 'ar-msg bad'; $('#trMsg').textContent = '再想一想，也可以再拖拖看左邊的圖。'; return; }
      A.done = true;
      const note = hk.rewardOnce('t:' + cur, BY[cur].name), nx = ACTS[ACTS.findIndex(a => a.id === cur) + 1];
      el.innerHTML = `<div class="ar-done"><div class="ar-big">🎉 答對了！</div>${q.why}<br><small>${note}</small><div class="ar-btnrow"><button class="btn btn-orange" id="trNext">下一個：${nx.icon} ${nx.name} ➜</button></div></div>`;
      $('#trNext').addEventListener('click', () => start(nx.id));
    }));
    try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }
  function anim(fn, done, ms) {   // 用時間算進度，切到背景也不會卡住
    clearInterval(timer); const t0 = Date.now(), p = pane; A.busy = true;
    timer = setInterval(() => {
      if (!pane || pane !== p) { clearInterval(timer); return; }
      const t = Math.min(1, (Date.now() - t0) / (ms || 900)); fn(t * t * (3 - 2 * t));
      if (t >= 1) { clearInterval(timer); A.busy = false; if (done) done(); }
    }, 16);
  }

  // ══════════ 活動 ══════════
  const RUN = {
    drag() {
      shell('👆 拖一拖：面積會變嗎？', '兩條虛線<b>平行</b>，距離 5 公分；三個三角形的底都是 4 公分。抓住<b>橘色圓點</b>左右拖拖看！');
      const home = [2, 9, 16], p0 = [-0.7, 0.2, 3];
      A = { p: p0.slice(), mv: [0, 0, 0], bx: home.slice(), on: 0, st: false, hist: false };
      const top = i => [A.bx[i] + A.p[i], 5];
      A.b = board($('#trFig'), {
        w: 22, h: 7.6, top: 6.1, hit: 62, knob: 24,
        handles: [0, 1, 2].map(i => ({ at: () => top(i), label: `第 ${i + 1} 個三角形的頂點`, start() { A.on = i; }, move(x) { if (A.busy) return; A.p[i] = clamp(x, 0.7, 21.3) - A.bx[i]; if (Math.abs(A.p[i] - p0[i]) >= 1.5) A.mv[i] = 1; } })),
        draw(S) {
          let s = S.line([0, 5], [22, 5], '#888', 2.5, 1) + S.line([0, 0], [22, 0], '#888', 2.5, 1);
          [0, 1, 2].filter(i => i !== A.on).concat(A.on).forEach(i => {
            const b = A.bx[i];
            s += S.poly([[b, 0], [b + 4, 0], top(i)], COL[i], 'fill-opacity=".8" stroke="#333" stroke-width="3" stroke-linejoin="round"');
          });
          const t = top(A.on);
          s += S.line(t, [t[0], 0], '#d32f2f', 3.5, 1) + S.right(t[0], 0, 0.5, 0.5) + S.text(clamp(t[0] + 1.4, 1.4, 20.6), 2.6, '高 5', 34, '#d32f2f');
          if (A.st) s += S.text(11, -0.8, '底都是 4', 34); else [0, 1, 2].forEach(i => { s += S.text(A.bx[i] + 2, -0.8, '底 4', 34); });
          return s;
        },
        after: ui
      });
      const btn = () => {
        $('#trBtns').innerHTML = `<button class="btn btn-purple" id="trSt">${A.st ? '↔ 分開' : '📚 疊在一起比比看'}</button>`;
        $('#trSt').addEventListener('click', () => {
          if (A.busy) return; const from = A.bx.slice(), to = A.st ? home : [9, 9, 9]; A.st = !A.st; A.hist = true;
          const pf = A.p.slice(), pt2 = pf.map((p, i) => clamp(to[i] + p, 0.7, 21.3) - to[i]);
          anim(t => { A.bx = from.map((v, i) => v + (to[i] - v) * t); A.p = pf.map((v, i) => v + (pt2[i] - v) * t); A.b.redraw(); }, ui); btn();
        });
      };
      function ui() {
        const p = A.p[A.on], n = A.mv.reduce((a, b) => a + b, 0);
        $('#trLive').innerHTML = cell('底', '4') + cell('高', '5') + cell('面積 4×5÷2', '10') + cell('左邊的邊', f1(Math.hypot(p, 5)), 1) + cell('右邊的邊', f1(Math.hypot(p - 4, 5)), 1);
        steps([[n === 3, `三個頂點都拖拖看（${n}／3）`], [A.hist, '按「疊在一起」，看看底和高']]);
      }
      btn(); ui();
    },
    push() {
      shell('🔵 推推看：球會變多嗎？', '三角形裡鋪滿一排一排的小球，球碰球。把頂點拖到<b>最左邊</b>、再拖到<b>最右邊</b>，注意看<b>每一排</b>怎麼動。');
      A = { p: 1.5, l: 0, r: 0, paper: false, seen: 0 };
      const N = count(4, 5);
      A.b = board($('#trFig'), {
        w: 18, h: 7.4, top: 6, hit: 54,
        handles: [{ at: () => [7 + A.p, 5], move(x) { A.p = clamp(x, 0.6, 17.4) - 7; if (A.p <= -4) A.l = 1; if (A.p >= 8) A.r = 1; } }],
        draw(S) {
          const rs = rows(7, 4, 7 + A.p, 5, 0, null, A.paper ? 0.5 : BALL), t = [7 + A.p, 5];
          let s = S.line([0, 5], [18, 5], '#888', 2, 1) + S.line([0, 0], [18, 0], '#888', 2, 1);
          if (A.paper) s += rs.map((r, i) => `<rect x="${S.X(r.x0)}" y="${S.Y(r.y + 0.25)}" width="${r.w * U}" height="${U / 2}" fill="${i % 2 ? '#ffe08a' : '#ffb74d'}" stroke="#a86b00" stroke-width="1"/>`).join('') + S.poly([[7, 0], [11, 0], t], 'none', 'stroke="#777" stroke-width="1.5" stroke-dasharray="5 4"');
          else s += S.poly([[7, 0], [11, 0], t], '#ffd98a') + S.balls(rs, DOT.o);
          return s + S.text(9, -0.8, '底 4', 26);
        },
        after: ui
      });
      function ui() {
        $('#trLive').innerHTML = (A.paper ? cell('紙條', '10 條') + cell('每條長度', '沒變') : cell('小球總數', N + ' 顆') + cell('最下面一排', rows(0, 4, 0, 5, 0)[0].balls.length + ' 顆')) + cell('面積', '10');
        steps([[A.l, '頂點拖到最左邊'], [A.r, '頂點拖到最右邊'], [A.seen, '換成紙條，再推推看']]);
      }
      const btn = () => {
        $('#trBtns').innerHTML = `<button class="btn btn-purple" id="trPp">${A.paper ? '🔵 換成小球' : '📄 換成紙條'}</button>`;
        $('#trPp').addEventListener('click', () => { A.paper = !A.paper; A.seen = 1; btn(); A.b.redraw(); ui(); });
      };
      btn(); ui();
    },
    cut() {
      shell('✂️ 剪剪看：拼成長方形', '先拖頂點，選一個你喜歡的三角形，再動手剪開、拼拼看。');
      A = { p: 3, ph: 0, a: 0, got: [] };
      A.b = board($('#trFig'), {
        w: 18, h: 9.2, top: 7.2, hit: 54,
        handles: [{ at: () => A.ph || A.busy ? null : [7 + A.p, 5], move(x) { A.p = clamp(half(x), 1, 17) - 7; } }],
        draw(S) {
          const c = cutPieces(A.p), sh = (q, d) => q.map(v => [v[0] + 7 + (d || 0), v[1]]), F = ['#cfe6f7', '#f7b6c8'];
          let s = S.grid(0, -1, 18, 6);
          if (A.ph === 0 && !A.a) s += S.poly(sh([[0, 0], [4, 0], [A.p, 5]]), F[0]) + S.line([7 + A.p / 2 - 0.4, 2.5], [7 + (A.p + 4) / 2 + 0.4, 2.5], '#d32f2f', 3, 1) + S.text(clamp(7 + (A.p + 4) / 2 + 2.3, 2, 16), 2.5, '高的一半', 24, '#d32f2f');
          else if (A.ph === 0 || (A.ph === 1 && !A.a)) {
            const an = -Math.PI * (A.ph ? 1 : A.a), co = Math.cos(an), si = Math.sin(an), t = c.top.map(q => { const x = q[0] - c.N[0], y = q[1] - c.N[1]; return [c.N[0] + x * co - y * si, c.N[1] + x * si + y * co]; });
            s += S.poly(sh(c.low), F[0]) + S.poly(sh(t), F[1]);
          } else {
            const t = A.ph === 1 ? A.a : 1; c.parts.forEach(q => { s += S.poly(sh(q.poly, -4 * q.k * t), F[q.c]); });
            if (A.ph === 2) s += S.poly([[7, 0], [11, 0], [11, 2.5], [7, 2.5]], 'none', 'stroke="#c2185b" stroke-width="5"') + [8, 9, 10].map(x => S.line([x, 0], [x, 2.5], '#90a4ae', 1.2)).join('') + [1, 2].map(y => S.line([7, y], [11, y], '#90a4ae', 1.2)).join('') + S.text(12.2, 1.25, '2.5', 28, '#c2185b');
          }
          return s + S.text(9, -0.6, '底 4', 26);
        },
        after: ui
      });
      const go = () => {
        if (A.busy) return;
        if (A.ph === 2) { A.ph = 0; A.b.redraw(); ui(); return; }
        anim(t => { A.a = t; A.b.redraw(); }, () => { A.ph++; A.a = 0; if (A.ph === 2 && !A.got.some(v => Math.abs(v - A.p) < 2)) A.got.push(A.p); A.b.redraw(); ui(); }, 1200); ui();
      };
      function ui() {
        $('#trLive').innerHTML = A.ph === 2 ? cell('長（＝底）', '4') + cell('寬（高的一半）', '2.5') + cell('面積 4×2.5', '10') : cell('底', '4') + cell('高', '5') + cell('面積', '？', 1);
        $('#trBtns').innerHTML = `<button class="btn btn-orange" id="trGo" ${A.busy ? 'disabled' : ''}>${['✂️ 從高的一半剪開，轉下來', '🚚 凸出去的剪掉，搬過來補', '🔁 換一個三角形'][A.ph]}</button>`;
        $('#trGo').addEventListener('click', go);
        steps([[A.got.length > 0, '把一個三角形拼成長方形'], [A.got.length > 1, '換一個很不一樣的三角形，再拼一次']]);
      }
      A.go = go; ui();
    },
    find() {
      shell('🔍 找一找：哪裡的面積一樣大？', '這次頂點可以<b>往上、往下、往左右</b>拖。面積剛好是 <b>10</b> 的時候放手，就會留下一顆星。');
      A = { x: 9, y: 3, s: [], up: 0, dn: 0 };
      const N0 = count(4, 5);
      A.b = board($('#trFig'), {
        w: 18, h: 9.6, top: 8.2, hit: 54,
        handles: [{ at: () => [A.x, A.y], move(x, y) { A.x = clamp(half(x), 0.5, 17.5); A.y = clamp(half(y), 1, 7.5); if (A.y > 5) A.up = 1; if (A.y < 5) A.dn = 1; }, end() { if (A.y === 5 && A.s.length < 5 && !A.s.some(v => Math.abs(v - A.x) < 1.5)) A.s.push(A.x); } }],
        draw(S) {
          let s = S.grid(0, 0, 18, 8);
          if (A.s.length >= 5) s += S.line([0, 5], [18, 5], '#c2185b', 5);
          s += S.poly([[7, 0], [11, 0], [A.x, A.y]], '#a9d3f5') + S.balls(rows(7, 4, A.x, A.y, 0), DOT.b) + S.line([A.x, A.y], [A.x, 0], '#d32f2f', 2.5, 1);
          A.s.forEach(x => { s += `<text x="${S.X(x)}" y="${S.Y(5)}" text-anchor="middle" dominant-baseline="central" style="font-size:38px" fill="#ffb300" stroke="#a86b00">★</text>`; });
          return s + S.text(9, -0.7, '底 4', 26);
        },
        after: ui
      });
      function ui() {
        const n = count(4, A.y), d = n - N0;
        $('#trLive').innerHTML = cell('底', '4') + cell('高', f1(A.y), 1) + cell(`面積 4×${f1(A.y)}÷2`, f1(2 * A.y), A.y !== 5) + cell('小球', n + ' 顆', A.y !== 5);
        $('#trBtns').innerHTML = `<div class="ar-msg ${d ? 'bad' : 'ok'}" style="margin:0">${d > 0 ? `往上拉，高變大：要多放 ${d} 顆球才鋪得滿！` : d < 0 ? `往下壓，高變小：${-d} 顆球放不下了！` : `面積剛好是 10，球也剛好 ${N0} 顆！`}</div>`;
        steps([[A.up, '把頂點拉到比 5 高，看看球數'], [A.dn, '把頂點壓到比 5 低，看看球數'], [A.s.length >= 5, `找出 5 個面積是 10 的位置（${A.s.length}／5）`]]);
      }
      ui();
    },
    trap() {
      shell('🎯 紅點拖到紫點：兩塊藍色變一塊', '梯形上底 12、下底 6、高 5（公分）。求<b>兩塊藍色</b>的面積。<br>抓住<b>紅色頂點</b>，沿著下邊拖到<b>紫色頂點</b>，看看會發生什麼事！');
      A = { x: 9, hit: 0 };
      const AP = 5.5, K = trapKs(AP, 12 - AP, 5), sum = a => a.reduce((x, y) => x + y, 0), n1 = sum(K[0]), n2 = sum(K[1]);
      A.b = board($('#trFig'), {
        w: 14, ox: 1, h: 8.2, top: 6.7, hit: 52, knob: 20,
        handles: [{ col: '#e53935', label: '紅色頂點', at: () => [A.x, 0], move(x) { A.x = clamp(x, 3, 9); if (A.x < 3.25) { A.x = 3; A.hit = 1; } } }],
        draw(S) {
          const m = A.x === 3, L = [[0, 5], [AP, 5], [3, 0]], R = [[AP, 5], [12, 5], [A.x, 0]];
          let s = S.poly([[0, 5], [12, 5], [9, 0], [3, 0]], '#fff');
          if (!m) s += S.poly([[AP, 5], [12, 5], [9, 0]], 'none', 'stroke="#aaa" stroke-width="2" stroke-dasharray="6 6"');
          s += S.poly(L, '#a9d3f5', m ? 'stroke="none"' : '') + S.poly(R, '#b5e4ff', m ? 'stroke="none"' : '');
          s += S.balls(rows(0, AP, 3, -5, 5, K[0]), DOT.b) + S.balls(rows(AP, 12 - AP, A.x, -5, 5, K[1]), DOT.g);
          if (m) s += S.poly([[0, 5], [12, 5], [3, 0]], 'none', 'stroke="#d63fc4" stroke-width="7" stroke-linejoin="round"');
          s += S.line([A.x, 0], [A.x, 5], '#d32f2f', 3, 1) + S.right(A.x, 5, 0.45, -0.45) + S.text(A.x + 0.65, 2.1, '5', 32, '#d32f2f');
          s += `<circle cx="${S.X(3)}" cy="${S.Y(0)}" r="27" fill="none" stroke="#6a3fc9" stroke-width="6"/>`;
          return s + S.text(6, 5.9, '12', 34, m ? '#c2185b' : '#333') + S.text(6, -0.95, '6', 32);
        },
        after: ui
      });
      function ui() {
        const m = A.x === 3;
        $('#trLive').innerHTML = m ? cell('大三角形的底', '12') + cell('高', '5') + cell('小球合起來', n1 + n2 + ' 顆') : cell('右邊藍色的底', '沒變') + cell('高', '5') + cell('深藍的球', n1 + ' 顆') + cell('淺藍的球', n2 + ' 顆');
        steps([[A.hit, '把紅點拖到紫點']]);
      }
      ui();
    },
    chal() { A = { i: 0, ok: 0, res: [], list: mix(Object.keys(GEN)).map(k => GEN[k]()) }; chalQ(); }
  };

  // ══════════ 闖關題 ══════════
  const uniq = (right, others) => { const r = [right]; others.forEach(v => { if (v > 0 && !r.includes(v)) r.push(v); }); let k = 1; while (r.length < 4) { if (!r.includes(right + k)) r.push(right + k); k++; } return r.slice(0, 4).map(v => f2(v) + ' 平方公分'); };
  const GEN = {
    odd() {
      const b = rnd(3, 4), od = b === 3 ? pick([4, 5]) : pick([3, 5]), wh = rnd(0, 2), bs = [0, 1, 2].map(i => i === wh ? od : b), h = 5, nm = ['甲', '乙', '丙'];
      let x = 1.5; const T = bs.map(w => { const t = { x, w, a: x + pick([-1, 0.5, w / 2, w + 1]) }; x += w + 2.6; return t; });
      return { k: 'odd', h, T, w: x - 0.6, q: '三個三角形都在兩條平行線中間，<b>哪一個的面積和別人不一樣</b>？', opts: [nm[wh], ...nm.filter((v, i) => i !== wh)], why: `高都一樣，${nm[wh]}的底是 ${od}，別人的底是 ${b}，所以只有${nm[wh]}不一樣。`,
        draw: S => S.line([0, h], [x, h], '#888', 2.5, 1) + S.line([0, 0], [x, 0], '#888', 2.5, 1) + T.map((t, i) => S.poly([[t.x, 0], [t.x + t.w, 0], [t.a, h]], COL[i]) + S.text((2 * t.x + t.w + t.a) / 3, h / 3, nm[i], 38) + S.text(t.x + t.w / 2, -0.85, '底 ' + t.w, 34)).join('') };
    },
    slide() {
      const b = rnd(3, 8), h = b % 2 ? pick([4, 6]) : rnd(3, 6), d = rnd(2, 5), a = b * h / 2;
      return { k: 'slide', b, h, a, w: b + d + 4, q: `三角形的底 ${b} 公分、高 ${h} 公分。把頂點沿著平行線往右滑 ${d} 公分，<b>面積變成多少</b>？`, opts: uniq(a, [(b + d) * h / 2, b * h, a + d]), why: `底和高都沒變：${b}×${h}÷2＝${f2(a)}。`,
        draw: S => S.line([0, h], [b + d + 4, h], '#888', 2, 1) + S.line([0, 0], [b + d + 4, 0], '#888', 2, 1) + S.poly([[1, 0], [1 + b, 0], [2, h]], 'none', 'stroke="#999" stroke-width="2.5" stroke-dasharray="7 6"') + S.poly([[1, 0], [1 + b, 0], [2 + d, h]], 'rgba(253,240,184,.85)') + S.line([2.2, h + 0.4], [1.8 + d, h + 0.4], '#d32f2f', 4) + S.text(2 + d / 2, h + 0.95, `滑 ${d}`, 28, '#d32f2f') + S.text(1 + b / 2, -0.8, '底 ' + b, 28) };
    },
    high() {
      const b = rnd(3, 5), same = Math.random() < 0.4, h1 = rnd(3, 5), h2 = same ? h1 : h1 + pick([-1, 1]), right = same ? '一樣大' : h1 > h2 ? '甲' : '乙';
      return { k: 'high', b, h1, h2, w: 19, q: '甲、乙的底一樣長（看格子），<b>哪一個面積比較大</b>？', opts: [right, ...['甲', '乙', '一樣大'].filter(v => v !== right)], why: same ? `底一樣、高都是 ${h1}，斜不斜沒關係，面積一樣大。` : `底一樣，甲的高 ${h1}、乙的高 ${h2}，高比較大的面積比較大。`, grid: 1,
        draw: S => S.grid(0, 0, 19, 6) + S.poly([[2, 0], [2 + b, 0], [2 + b / 2, h1]], COL[0]) + S.text(2 + b / 2, h1 / 3, '甲', 32) + S.poly([[9, 0], [9 + b, 0], [9 + b + 4, h2]], COL[1]) + S.text(9 + (2 * b + 4) / 3 + 0.1, h2 / 3, '乙', 32) };
    },
    match() {
      const b = rnd(3, 5), h = rnd(3, 6), y0 = h > 4 ? 2 : 7;
      return { k: 'match', b, h, y0, w: 18, q: '拖紅色三角形的頂點，讓它的面積<b>和藍色一樣大</b>。底一樣長，形狀要和藍色<b>不一樣</b>喔！', why: `底一樣，所以高也要一樣：都是 ${h} 格。左右在哪裡都可以！` };
    },
    trap() {
      const h = pick([4, 6]), bt = rnd(4, 7), tp = bt + rnd(3, 6), ap = rnd(3, tp - 3), l = Math.floor((tp - bt) / 2), a = tp * h / 2;
      return { k: 'trap', h, bt, tp, ap, a, w: tp + 2, q: `梯形上底 ${tp}、下底 ${bt}、高 ${h}（公分），<b>兩塊藍色合起來</b>是多少？`, opts: uniq(a, [(tp + bt) * h / 2, bt * h / 2, tp * h]), why: `把右下角的頂點拖到左下角，合成底 ${tp}、高 ${h} 的大三角形：${tp}×${h}÷2＝${a}。`,
        draw: S => S.poly([[1, h], [1 + tp, h], [1 + l + bt, 0], [1 + l, 0]], '#fff') + S.poly([[1, h], [1 + ap, h], [1 + l, 0]], '#cfe6f7') + S.poly([[1 + ap, h], [1 + tp, h], [1 + l + bt, 0]], '#cfe6f7') + S.line([1 + ap, h], [1 + ap, 0], '#d32f2f', 2.5, 1) + S.text(1.55 + ap, h * 0.42, h, 28, '#d32f2f') + S.text(1 + tp / 2, h + 0.6, tp, 30) + S.text(1 + l + bt / 2, -0.7, bt, 30) };
    }
  };
  function chalQ() {
    const p = A.list[A.i]; A.lock = false;
    shell(`🏆 闖關：第 ${A.i + 1}／5 題`, p.q);
    $('#trSteps').outerHTML = `<div class="ar-chal-dots" style="margin-bottom:10px">${A.list.map((x, i) => `<span class="${A.res[i] || ''}${i === A.i ? ' cur' : ''}"></span>`).join('')}</div>`;
    const end = ok => {
      if (A.lock) return; A.lock = true; A.res[A.i] = ok ? 'ok' : 'help'; if (ok) A.ok++;
      $('#trBtns').innerHTML = '';
      $('#trQ').innerHTML = `<div class="ar-done" ${ok ? '' : 'style="border-color:#ffcc80;background:#fff8e1"'}><div class="ar-big" ${ok ? '' : 'style="color:#d84315"'}>${ok ? '🎉 答對了！' : '差一點！看看為什麼：'}</div>${p.why}<div class="ar-btnrow"><button class="btn btn-orange" id="trNext">${A.i < 4 ? '下一題 ➜' : '看成績 ➜'}</button></div></div>`;
      $('#trNext').addEventListener('click', () => { if (++A.i < 5) chalQ(); else chalDone(); });
    };
    A.answer = end;
    if (p.k === 'match') {
      const q = A.q = { x: 10 + p.b / 2, y: p.y0 };
      board($('#trFig'), { w: 18, h: 9, top: 7.9, hit: 54, handles: [{ col: '#e53935', at: () => [q.x, q.y], move(x, y) { q.x = clamp(half(x), 0.5, 17.5); q.y = clamp(half(y), 1, 7.5); } }],
        draw: S => S.grid(0, 0, 18, 7) + S.poly([[2, 0], [2 + p.b, 0], [2, p.h]], '#cfe6f7') + S.poly([[10, 0], [10 + p.b, 0], [q.x, q.y]], 'rgba(247,182,200,.8)') });
      $('#trBtns').innerHTML = '<button class="btn btn-orange" id="trOk">✔ 就是這裡</button>';
      $('#trOk').addEventListener('click', () => { if (q.y === p.h && q.x === 10) { $('#trQ').innerHTML = '<div class="ar-msg bad">面積對了，但是形狀和藍色一樣。再左右拖一下！</div>'; return; } end(q.y === p.h); });
    } else {
      const h = p.h || 6;
      board($('#trFig'), { w: p.w, h: h + 3, top: h + 1.5, draw: p.draw });
      const ord = mix(p.opts.map((v, i) => i));
      $('#trQ').innerHTML = `<div class="ar-ways">${ord.map(i => `<button class="btn btn-soft" data-o="${i}">${p.opts[i]}</button>`).join('')}</div>`;
      $('#trQ').querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => end(b.dataset.o === '0')));
    }
  }
  function chalDone() {
    const note = hk.rewardChal({ k: 't:chal', name: '等底等高闖關', star: 1 }, A.ok);
    pane.innerHTML = `<div class="card-box ar-root tr-root ty-result"><div class="ar-top"><button class="btn btn-soft" id="trBack">← 回第四招</button><h3>🏆 闖關完成！</h3></div><div class="ty-stars-big">${A.res.map(r => r === 'ok' ? '🟢' : '🟠').join('')}</div><p style="font-size:1.2rem">答對 <b>${A.ok}</b>／5 題</p><p class="section-sub">${note}</p><div class="ar-btnrow" style="justify-content:center"><button class="btn btn-orange" id="trAgain">🔁 再玩一次</button></div></div>`;
    $('#trBack').addEventListener('click', leave); $('#trAgain').addEventListener('click', () => start('chal'));
  }
  function start(id) { clearInterval(timer); cur = id; RUN[id](); try { pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ } }

  // ══════════ 自我檢查 ══════════
  function checkAll(n) {
    const err = [];
    const base = rows(0, 4, 0, 5, 0).map(r => r.balls.length).join();
    if (count(4, 5) !== 160) err.push('小球不是 160 顆');
    for (let h = 1; h <= 7.5; h += 0.5) if (Math.abs(count(4, h) - 32 * h) > 0) err.push(`高 ${h}：球數 ${count(4, h)} 和面積不成比例`);
const tk = trapKs(5.5, 6.5, 5), ts = tk[0].concat(tk[1]).reduce((x, y) => x + y, 0);
    if (ts !== count(12, 5) || tk[1].some(v => v < 0)) err.push(`梯形球數 ${ts}≠${count(12, 5)}`);
    for (let p = -6; p <= 10; p += 0.5) {
      const rs = rows(0, 4, p, 5, 0);
      if (rs.map(r => r.balls.length).join() !== base) err.push('頂點 ' + p + '：每排球數變了');
      if (Math.abs(rows(0, 4, p, 5, 0, null, 0.5).reduce((s, r) => s + r.w * 0.5, 0) - 10) > 1e-9) err.push('頂點 ' + p + '：紙條面積不是 10');
      const c = cutPieces(p), put = c.parts.map(q => q.poly.map(v => [v[0] - 4 * q.k, v[1]]));
      if (Math.abs(put.reduce((s, q) => s + area(q), 0) - 10) > 1e-6) err.push('頂點 ' + p + '：剪拼面積不是 10');
      const inP = (q, x, y) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
      for (let x = 0.0537; x < 4; x += 0.31) for (let y = 0.0411; y < 2.5; y += 0.27) if (put.filter(q => inP(q, x, y)).length !== 1) { err.push(`頂點 ${p}：長方形 (${x.toFixed(2)},${y.toFixed(2)}) 沒有剛好蓋一層`); x = 9; break; }
    }
    for (let i = 0; i < (n || 200); i++) Object.keys(GEN).forEach(k => {
      const g = GEN[k](), bad = m => err.push(k + '：' + m);
      if (g.opts && new Set(g.opts).size !== g.opts.length) bad('選項重複');
      if (k === 'slide' && parseFloat(g.opts[0]) !== area([[0, 0], [g.b, 0], [3, g.h]])) bad('答案錯');
      if (k === 'trap' && Math.abs(g.a - area([[0, g.h], [g.ap, g.h], [1, 0]]) - area([[g.ap, g.h], [g.tp, g.h], [1 + g.bt, 0]])) > 1e-9) bad('答案錯');
      if (k === 'odd') { const s = g.T.map(t => area([[t.x, 0], [t.x + t.w, 0], [t.a, g.h]])), o = '甲乙丙'.indexOf(g.opts[0]); if (s.some((v, j) => j !== o && Math.abs(v - s[o]) < 0.1)) bad('答案錯'); }
    });
    return [...new Set(err)];
  }

  window.PuppyTri = {
    ACTS,
    cardsHtml(done) { return `<div class="ar-cards">${ACTS.map((a, i) => `<button class="ar-card" data-tri="${a.id}"><span class="ar-ci">${a.icon}</span><b>${i + 1}. ${a.name}</b><small>${a.sub}</small><span class="ar-prog">${done['t:' + a.id] ? '✔ 完成過了' : '還沒玩'}</span></button>`).join('')}</div>`; },
    open(el, id, hooks) { addStyle(); pane = el; hk = hooks; start(id); },
    _t: { checkAll, count, cutPieces, GEN, A: () => A, cur: () => cur, start, leave }
  };
})();
