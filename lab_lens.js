// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🔍 透鏡放大鏡工坊（v3.37.0，國小基礎～國中八年級簡化版）
// A. 聚光與發散：左邊 5 道平行的太陽光，中間切換凸透鏡／凹透鏡。凸透鏡把光會聚在「焦點」，小紙片放在焦點會冒煙點燃；凹透鏡讓光散開。
// B. 成像觀察：拖蠟燭左右移動，右邊即時顯示像（大小、正立／倒立），還有可以拖的屏幕。
// 光路用「薄透鏡」畫法算：光通過透鏡時，往軸的方向（凸）或離開軸的方向（凹）彎，彎多少由焦距決定。
// 程式裡用到成像公式，畫面上完全不出現公式，只讓學生看「大／小、正立／倒立」。
(function () {
  'use strict';

  const W = 800, H = 500, AX = 250;      // 主軸的 y
  const sy = y => AX - y;                 // 數學座標（往上正）→ SVG
  // 一道光經過一個薄透鏡（在 x＝L、焦距 f；f<0 是凹透鏡）：y＝離主軸高度，s＝斜率（往上正）
  const bend = (y, s, f) => s - y / f;
  // 成像：物體在透鏡左邊距離 u（>0），回傳像的位置 v（>0 在右邊＝實像；<0 在左邊＝虛像）與放大率 m（負＝倒立）
  function image(u, f) {
    if (Math.abs(u - f) < 0.5) return { v: Infinity, m: Infinity };
    const v = 1 / (1 / f - 1 / u);
    return { v, m: -v / u };
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  const F_SUN = 150, F_IMG = 110;
  const EYE = { lens: 520, retina: 650, f: 110, glass: 430 };   // 近視眼：焦點落在視網膜前面
  const GLASSES = {};
  // 推導（只在程式裡）：戴凹透鏡後，平行光好像從透鏡左邊 d 的地方發出來；要讓眼睛把它成像在視網膜上
  GLASSES.concave = -(1 / (1 / EYE.f - 1 / (EYE.retina - EYE.lens)) - (EYE.lens - EYE.glass));
  GLASSES.convex = 300; GLASSES.plain = Infinity;

  const TASKS = [
    { id: 'leL1', ico: '🔥', short: '點燃營火', desc: '選對透鏡、移到對的位置', xp: 6, kind: 'fire',
      text: '露營的火堆熄了！<b>選一個能把陽光會聚的透鏡</b>，再<b>左右拖動透鏡</b>，讓光聚在火堆的木柴上，把它點燃 🔥',
      learn: '<b>凸透鏡</b>中間厚、邊緣薄，能把平行的陽光<b>會聚</b>在一點，叫做<b>焦點</b>。焦點的地方又亮又熱，所以能點燃東西。（千萬不要用放大鏡看太陽，也不要對著別人或易燃物玩喔！）' },
    { id: 'leL2', ico: '🕯️', short: '倒立放大的像', desc: '把像投在屏幕上', xp: 8, kind: 'screen',
      text: '拖動<b>蠟燭</b>和<b>屏幕</b>，在屏幕上投射出「<b>倒立而且放大</b>」的清楚影像，再按「✅ 檢查」。（勾選「焦點 F、2F」會比較好找）',
      learn: '蠟燭放在<b>F 和 2F 之間</b>時，屏幕上會出現<b>倒立、放大</b>的實像（投影機就是這樣）。放在 <b>2F 外面</b>時是倒立、縮小（相機、眼睛）；剛好在 <b>2F</b> 是倒立、一樣大。' },
    { id: 'leL3', ico: '🐜', short: '放大鏡看螞蟻', desc: '正立放大的像', xp: 6, kind: 'mag',
      text: '把凸透鏡當<b>放大鏡</b>：拖動小螞蟻，讓眼睛從透鏡右邊看過去，看到「<b>正立而且放大</b>」的螞蟻，再按「✅ 檢查」。',
      learn: '東西放在凸透鏡的<b>焦點以內</b>（比 F 更靠近透鏡）時，從另一邊看會看到<b>正立、放大</b>的像，這就是<b>放大鏡</b>！這個像不能投在屏幕上，叫做虛像。' },
    { id: 'leL4', ico: '👓', short: '小明的近視眼鏡', desc: '挑選合適的鏡片', xp: 8, kind: 'eye',
      text: '小明近視了：遠方來的光在眼睛裡<b>太早會聚</b>，落在視網膜前面，所以看不清楚。幫他挑一副眼鏡，讓光剛好聚在<b>視網膜</b>上！',
      learn: '近視眼的光會聚得太早，要戴<b>凹透鏡</b>先把光<b>發散</b>一點，光就能剛好聚在視網膜上。（遠視或老花眼則是戴凸透鏡。）' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `透鏡・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0, lastT = 0;
  const OPT = { focus: true, rays: true, ext: true };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_lens_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_lens_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);

  function newScene(task, tab) {
    const s = { task, tab: tab || 'sun', tries: 0, done: false, t0: Date.now(), drag: null,
      lensType: 'convex', lensX: 330, paper: { x: 600, y: -60 }, heat: 0,
      objX: 120, scrX: 700, glasses: null };
    if (task) {
      s.tab = { fire: 'sun', screen: 'img', mag: 'img', eye: 'eye' }[task.kind];
      if (task.kind === 'fire') { s.lensType = 'concave'; s.lensX = 260; s.paper = { x: 640, y: 0, fire: true }; }
      if (task.kind === 'screen') { s.objX = 120; s.scrX = 560; }
      if (task.kind === 'mag') { s.objX = 160; s.ant = true; }
    }
    return s;
  }

  function lensSvg(x, type, hh, drag) {
    const h = hh || 110, cls = drag ? ' data-h="lens" style="cursor:ew-resize"' : '';
    const path = type === 'convex'
      ? `M${x} ${AX - h} Q${x + 34} ${AX} ${x} ${AX + h} Q${x - 34} ${AX} ${x} ${AX - h} Z`
      : `M${x - 16} ${AX - h} L${x + 16} ${AX - h} Q${x + 3} ${AX} ${x + 16} ${AX + h} L${x - 16} ${AX + h} Q${x - 3} ${AX} ${x - 16} ${AX - h} Z`;
    return `<path d="${path}" fill="#b3e5fc" fill-opacity=".7" stroke="#0288d1" stroke-width="3"${cls}/>
      ${drag ? `<rect x="${x - 26}" y="${AX - h}" width="52" height="${h * 2}" fill="transparent" data-h="lens" style="cursor:ew-resize"/>` : ''}
      <text x="${x}" y="${AX + h + 22}" text-anchor="middle" font-size="14" font-weight="900" fill="#01579b">${type === 'convex' ? '凸透鏡' : '凹透鏡'}</text>`;
  }
  const axisSvg = () => `<line x1="0" y1="${AX}" x2="${W}" y2="${AX}" stroke="#90a4ae" stroke-width="1.5" stroke-dasharray="6 6"/>`;
  function fMarks(L, f, two) {
    let h = '';
    [[L - f, 'F'], [L + f, 'F']].concat(two ? [[L - 2 * f, '2F'], [L + 2 * f, '2F']] : []).forEach(([x, t]) => {
      if (x < 0 || x > W) return;
      h += `<circle cx="${x}" cy="${AX}" r="5" fill="${t === 'F' ? '#e53935' : '#8e24aa'}"/><text x="${x}" y="${AX + 22}" text-anchor="middle" font-size="15" font-weight="900" fill="${t === 'F' ? '#c62828' : '#6a1b9a'}">${t}</text>`;
    });
    return h;
  }
  const ray = (x1, y1, x2, y2, dash, col) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col || '#ffa000'}" stroke-width="${dash ? 2 : 3}" ${dash ? 'stroke-dasharray="6 6" opacity=".8"' : ''} stroke-linecap="round"/>`;

  // ── A. 聚光與發散 ──
  function sunSvg() {
    const s = S, L = s.lensX, f = s.lensType === 'convex' ? F_SUN : -F_SUN;
    let h = `<rect width="${W}" height="${H}" fill="#fffde7"/>${axisSvg()}<text x="34" y="${AX + 10}" text-anchor="middle" font-size="40">☀️</text>`;
    [-80, -40, 0, 40, 80].forEach(y0 => {
      h += ray(60, sy(y0), L, sy(y0));
      const s2 = bend(y0, 0, f), xe = W;
      h += ray(L, sy(y0), xe, sy(y0 + s2 * (xe - L)));
      if (f < 0 && OPT.ext && y0) h += ray(L, sy(y0), L - 2 * F_SUN, sy(y0 - s2 * 2 * F_SUN), true, '#ef6c00');
    });
    if (OPT.focus) h += fMarks(L, F_SUN, false) + `<text x="${L + (f > 0 ? F_SUN : -F_SUN)}" y="${AX - 14}" text-anchor="middle" font-size="13" font-weight="800" fill="#c62828">${f > 0 ? '焦點' : '（光好像從這裡散開）'}</text>`;
    h += lensSvg(L, s.lensType, 110, true);
    // 小紙片／火堆
    const p = s.paper, py = sy(p.y), lit = s.heat >= 1.8, smoke = s.heat > 0.5;
    if (p.fire) h += `<g data-h="${s.task ? '' : 'paper'}"><text x="${p.x}" y="${py + 34}" text-anchor="middle" font-size="40">🪵</text>${lit ? `<text x="${p.x}" y="${py + 6}" text-anchor="middle" font-size="46" class="le-fire">🔥</text>` : ''}</g>`;
    else h += `<g data-h="paper" style="cursor:move"><rect x="${p.x - 18}" y="${py - 24}" width="36" height="48" rx="3" fill="${lit ? '#3e2723' : '#fff'}" stroke="#8d6e63" stroke-width="2" transform="rotate(-8 ${p.x} ${py})"/>${lit ? `<text x="${p.x}" y="${py - 10}" text-anchor="middle" font-size="40" class="le-fire">🔥</text>` : ''}</g>`;
    if (smoke && !lit) h += `<g class="le-smoke"><circle cx="${p.x - 6}" cy="${py - 30}" r="8"/><circle cx="${p.x + 6}" cy="${py - 42}" r="10"/></g>`;
    if (s.heat > 0.05 && !lit) h += `<rect x="${p.x - 30}" y="${py + 44}" width="60" height="8" rx="4" fill="#ffe0b2"/><rect x="${p.x - 30}" y="${py + 44}" width="${60 * Math.min(1, s.heat / 1.8)}" height="8" rx="4" fill="#ff5722"/>`;
    return h;
  }
  function focusDist() { const s = S; if (s.lensType !== 'convex') return 1e9; return Math.hypot(s.paper.x - (s.lensX + F_SUN), s.paper.y); }

  // ── B. 成像 ──
  const OBJ_H = 60, L_IMG = 420;
  function imgSvg() {
    const s = S, L = L_IMG, f = F_IMG, u = L - s.objX, im = image(u, f), ant = !!s.ant;
    let h = `<rect width="${W}" height="${H}" fill="#f3f6ff"/>${axisSvg()}`;
    if (OPT.focus) h += fMarks(L, f, true);
    // 物體
    const ox = s.objX;
    h += ant ? `<g data-h="obj" style="cursor:ew-resize"><text x="${ox}" y="${AX - 4}" text-anchor="middle" font-size="30">🐜</text><rect x="${ox - 22}" y="${AX - 40}" width="44" height="44" fill="transparent"/></g>`
      : `<g data-h="obj" style="cursor:ew-resize"><rect x="${ox - 7}" y="${sy(OBJ_H - 12)}" width="14" height="${OBJ_H - 12}" fill="#fff3e0" stroke="#e65100" stroke-width="2"/><path d="M${ox} ${sy(OBJ_H + 8)} q8 10 0 20 q-8 -10 0 -20" fill="#ff9800"/><rect x="${ox - 22}" y="${sy(OBJ_H + 12)}" width="44" height="${OBJ_H + 16}" fill="transparent"/></g>`;
    const top = ant ? 22 : OBJ_H;
    // 光路（從物體頂端出發的兩條：平行光、通過中心的光）
    if (OPT.rays && isFinite(im.v)) {
      const s1 = bend(top, 0, f), sc = -top / u;
      if (im.v > 0) {
        const ix = L + im.v, iy = top * im.m;
        h += ray(ox, sy(top), L, sy(top)) + ray(L, sy(top), Math.min(W, ix + 60), sy(top + s1 * (Math.min(W, ix + 60) - L)));
        h += ray(ox, sy(top), Math.min(W, ix + 60), sy(top + sc * (Math.min(W, ix + 60) - ox)));
        void iy;
      } else {
        h += ray(ox, sy(top), L, sy(top)) + ray(L, sy(top), W, sy(top + s1 * (W - L)));
        h += ray(ox, sy(top), W, sy(top + sc * (W - ox)));
        if (OPT.ext) { const ix = L + im.v; h += ray(L, sy(top), ix, sy(top * im.m), true, '#7e57c2') + ray(ox, sy(top), ix, sy(top * im.m), true, '#7e57c2'); }
      }
    }
    h += lensSvg(L, 'convex', 130, false);
    // 像
    const info = imgInfo();
    if (isFinite(im.v) && Math.abs(im.m) < 8) {
      const ix = L + im.v, hh = top * im.m;
      if (ix > -40 && ix < W + 40) {
        if (ant) h += `<text x="${ix}" y="${AX - 4}" text-anchor="middle" font-size="${30 * Math.abs(im.m)}" opacity="${im.v < 0 ? .55 : 1}" transform="${im.m < 0 ? `rotate(180 ${ix} ${AX})` : ''}">🐜</text>`;
        else h += `<g opacity="${im.v < 0 ? .5 : 1}"><line x1="${ix}" y1="${AX}" x2="${ix}" y2="${sy(hh)}" stroke="${im.v < 0 ? '#7e57c2' : '#d84315'}" stroke-width="${Math.max(4, 12 * Math.abs(im.m) / 2)}" ${im.v < 0 ? 'stroke-dasharray="6 4"' : ''}/><circle cx="${ix}" cy="${sy(hh * 1.12)}" r="${Math.max(4, 8 * Math.abs(im.m))}" fill="#ff9800" opacity=".85"/></g>`;
        h += `<text x="${ix}" y="${im.m < 0 ? sy(hh) + 24 : sy(hh) - 12}" text-anchor="middle" font-size="13" font-weight="900" fill="${im.v < 0 ? '#5e35b1' : '#bf360c'}">${im.v < 0 ? '虛像（從右邊看）' : '像'}</text>`;
      }
    }
    // 屏幕（放大鏡任務不需要）
    if (!ant) {
      const x = s.scrX, sharp = im.v > 0 && isFinite(im.v) ? Math.abs(L + im.v - x) : 999;
      h += `<g data-h="scr" style="cursor:ew-resize"><rect x="${x - 5}" y="${AX - 150}" width="10" height="300" fill="#eceff1" stroke="#607d8b" stroke-width="2"/><rect x="${x - 22}" y="${AX - 150}" width="44" height="300" fill="transparent"/>
        <text x="${x}" y="${AX + 170}" text-anchor="middle" font-size="13" font-weight="900" fill="#455a64">屏幕</text></g>`;
      if (im.v > 0 && isFinite(im.v)) {
        const hh = OBJ_H * im.m, blur = Math.min(1, sharp / 60);
        h += `<g opacity="${Math.max(0.15, 1 - blur * 0.8)}"><rect x="${x - 3}" y="${Math.min(sy(hh), AX)}" width="6" height="${Math.abs(hh)}" fill="#ff7043" filter="${blur > 0.12 ? 'url(#leBlur)' : ''}"/></g>`;
        h += `<text x="${x + 10}" y="${AX - 158}" font-size="13" font-weight="900" fill="${sharp < 12 ? '#2e7d32' : '#9e9e9e'}">${sharp < 12 ? '✔ 清楚' : '模糊'}</text>`;
      }
    }
    h = `<defs><filter id="leBlur"><feGaussianBlur stdDeviation="6"/></filter></defs>` + h;
    h += `<text x="16" y="28" font-size="14" font-weight="800" fill="#37474f">👆 左右拖${ant ? '螞蟻' : '蠟燭和屏幕'}</text>`;
    void info;
    return h;
  }
  function imgInfo() {
    const s = S, u = L_IMG - s.objX, im = image(u, F_IMG), f = F_IMG;
    if (!isFinite(im.v)) return { txt: '蠟燭剛好在焦點上：光出來變成平行，<b>看不到像</b>。', kind: 'none' };
    const big = Math.abs(im.m) > 1.05 ? '放大' : Math.abs(im.m) < 0.95 ? '縮小' : '一樣大';
    const up = im.m > 0 ? '正立' : '倒立', real = im.v > 0;
    const where = u > 2 * f + 2 ? '2F 外面' : Math.abs(u - 2 * f) <= 2 ? '剛好在 2F' : u > f ? 'F 和 2F 之間' : '焦點 F 以內';
    return { txt: `物體在<b>${where}</b><br>像：<b>${up}、${big}</b><br>${real ? '實像：可以投在屏幕上' : '虛像：從透鏡右邊看過去才看得到（放大鏡）'}`, up, big, real, kind: real ? 'real' : 'virtual', m: im.m, v: im.v };
  }

  // ── 近視眼 ──
  function eyeSvg() {
    const s = S, E = EYE;
    let h = `<rect width="${W}" height="${H}" fill="#fff8f0"/>${axisSvg()}
      <ellipse cx="${(E.lens + E.retina) / 2 + 8}" cy="${AX}" rx="${(E.retina - E.lens) / 2 + 26}" ry="140" fill="#fff" stroke="#bcaaa4" stroke-width="4"/>
      <path d="M${E.retina} ${AX - 110} Q${E.retina + 22} ${AX} ${E.retina} ${AX + 110}" fill="none" stroke="#e91e63" stroke-width="6"/>
      <text x="${E.retina + 30}" y="${AX - 100}" font-size="14" font-weight="900" fill="#c2185b">視網膜</text>
      <text x="${E.lens}" y="${AX - 120}" text-anchor="middle" font-size="14" font-weight="900" fill="#01579b">水晶體</text>
      <text x="40" y="40" font-size="15" font-weight="900" fill="#5d4037">遠方來的光（平行光）→</text>`;
    const g = s.glasses, fg = g ? GLASSES[g] : Infinity;
    [-60, -30, 30, 60].forEach(y0 => {
      let y = y0, sl = 0;
      const x0 = 30;
      h += ray(x0, sy(y), E.glass, sy(y));
      if (isFinite(fg)) sl = bend(y, sl, fg);
      const yL = y + sl * (E.lens - E.glass);
      h += ray(E.glass, sy(y), E.lens, sy(yL));
      const s2 = bend(yL, sl, E.f);
      const cross = E.lens - yL / s2;   // 光碰到主軸的地方
      const xe = Math.min(E.retina + 4, Math.max(cross + 40, E.retina));
      h += ray(E.lens, sy(yL), xe, sy(yL + s2 * (xe - E.lens)));
      void cross;
    });
    // 焦點位置
    const fp = focusOnEye(g);
    h += `<circle cx="${fp}" cy="${AX}" r="7" fill="${Math.abs(fp - E.retina) < 6 ? '#43a047' : '#e53935'}"/><text x="${fp}" y="${AX + 26}" text-anchor="middle" font-size="13" font-weight="900" fill="${Math.abs(fp - E.retina) < 6 ? '#2e7d32' : '#c62828'}">光聚在這裡</text>`;
    h += `<path d="M${E.lens} ${AX - 70} Q${E.lens + 26} ${AX} ${E.lens} ${AX + 70} Q${E.lens - 26} ${AX} ${E.lens} ${AX - 70} Z" fill="#b3e5fc" fill-opacity=".8" stroke="#0288d1" stroke-width="2"/>`;
    if (g && g !== 'plain') h += lensSvg(E.glass, g, 80, false).replace(/<text[^>]*>[^<]*<\/text>/, `<text x="${E.glass}" y="${AX + 102}" text-anchor="middle" font-size="14" font-weight="900" fill="#01579b">眼鏡（${g === 'convex' ? '凸透鏡' : '凹透鏡'}）</text>`);
    if (g === 'plain') h += `<rect x="${E.glass - 5}" y="${AX - 80}" width="10" height="160" fill="#e1f5fe" stroke="#0288d1" stroke-width="2"/><text x="${E.glass}" y="${AX + 102}" text-anchor="middle" font-size="14" font-weight="900" fill="#01579b">平面玻璃</text>`;
    if (g) h += `<text x="${E.glass}" y="${AX - 92}" text-anchor="middle" font-size="26">👓</text>`;
    return h;
  }
  function focusOnEye(g) {   // 平行光戴上眼鏡後，在眼睛裡會聚的位置
    const E = EYE, fg = g ? GLASSES[g] : Infinity;
    let y = 10, sl = 0;
    if (isFinite(fg)) sl = bend(y, sl, fg);
    const yL = y + sl * (E.lens - E.glass), s2 = bend(yL, sl, E.f);
    return E.lens - yL / s2;
  }

  // ── 共用 ──
  function paint() {
    const svg = $('#leSvg'); if (!svg) return;
    svg.innerHTML = S.tab === 'sun' ? sunSvg() : S.tab === 'img' ? imgSvg() : eyeSvg();
    const el = $('#lbInfo'); if (!el) return;
    if (S.tab === 'sun') el.innerHTML = S.lensType === 'convex' ? '凸透鏡：中間厚，把平行光<b>會聚</b>到焦點。' + (S.heat >= 1.8 ? '<br>🔥 點燃了！' : focusDist() < 14 ? '<br>♨️ 在焦點上，越來越熱……' : '<br>把紙片拖到焦點試試看！') : '凹透鏡：中間薄，讓光<b>發散</b>開來，聚不起來，所以點不著。';
    else if (S.tab === 'img') el.innerHTML = imgInfo().txt;
    else { const fp = focusOnEye(S.glasses), E = EYE; el.innerHTML = Math.abs(fp - E.retina) < 6 ? '✅ 光剛好聚在視網膜上，看得清楚了！' : fp < E.retina ? '光聚在視網膜<b>前面</b>，看東西模糊（近視）。' : '光聚在視網膜<b>後面</b>，還是模糊。'; }
  }
  function loop(ts) {
    raf = 0;
    if (!S || !view || S.tab !== 'sun' || !$('#leSvg')) return;
    const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0; lastT = ts;
    const near = focusDist() < 14;
    const before = S.heat;
    if (S.heat < 1.8) S.heat = near ? S.heat + dt : Math.max(0, S.heat - dt * 0.6);
    if (before < 1.8 && S.heat >= 1.8) { ctx.snd('win'); if (S.task && !S.done) { S.done = true; setTimeout(finish, 700); } }
    if (S.heat !== before || near) paint();
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); } }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function bindDrag(svg) {
    svg.addEventListener('pointerdown', ev => {
      if (!S) return;
      const t = ev.target.closest('[data-h]');
      if (!t || !t.dataset.h) return;
      ev.preventDefault();
      const p = ctx.svgPt(svg, ev), h = t.dataset.h;
      S.drag = { h, ox: 0, oy: 0 };
      if (h === 'lens') S.drag.ox = S.lensX - p.x;
      if (h === 'paper') { S.drag.ox = S.paper.x - p.x; S.drag.oy = sy(S.paper.y) - p.y; }
      if (h === 'obj') S.drag.ox = S.objX - p.x;
      if (h === 'scr') S.drag.ox = S.scrX - p.x;
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ctx.snd('tap');
    });
    svg.addEventListener('pointermove', ev => {
      if (!S || !S.drag) return;
      ev.preventDefault();
      const p = ctx.svgPt(svg, ev), d = S.drag, cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (d.h === 'lens') { S.lensX = cl(Math.round(p.x + d.ox), 140, (S.paper.fire ? S.paper.x - 40 : 620)); }
      if (d.h === 'paper') { S.paper.x = cl(Math.round(p.x + d.ox), S.lensX + 30, W - 30); S.paper.y = cl(Math.round(AX - (p.y + d.oy)), -200, 200); }
      if (d.h === 'obj') { S.objX = cl(Math.round(p.x + d.ox), 20, L_IMG - 20); if (S.task) S.checked = false; }
      if (d.h === 'scr') { S.scrX = cl(Math.round(p.x + d.ox), L_IMG + 30, W - 10); }
      paint();
    });
    const up = () => { if (S) S.drag = null; };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }

  function sideHtml() {
    const t = S.tab;
    return `<div class="lb-side"><h4>🔎 科學小提示</h4>
      ${t !== 'eye' ? ctx.chk('focus', t === 'img' ? '焦點 F、兩倍焦距 2F' : '焦點 F', OPT.focus) : ''}
      ${t === 'img' ? ctx.chk('rays', '光路（兩條代表光線）', OPT.rays) : ''}
      ${t !== 'eye' ? ctx.chk('ext', '光路延長線（虛線）', OPT.ext) : ''}
      <div class="lb-info" id="lbInfo"></div></div>`;
  }
  function controlsHtml() {
    const s = S, t = s.task;
    if (s.tab === 'sun') return `<div class="lb-row" id="lbActs"><span class="lb-seg">${[['convex', '🔍 凸透鏡（中間厚）'], ['concave', '🔎 凹透鏡（中間薄）']].map(([k, n]) => `<button data-lt="${k}" class="${s.lensType === k ? 'on' : ''}">${n}</button>`).join('')}</span></div>`;
    if (s.tab === 'eye') return `<div class="lb-row" id="lbActs">${[['concave', '凹透鏡眼鏡'], ['convex', '凸透鏡眼鏡'], ['plain', '平面玻璃眼鏡']].map(([k, n]) => `<button class="btn btn-soft" data-gl="${k}">👓 ${n}</button>`).join('')}<button class="btn btn-soft" data-gl="">🙈 拿下眼鏡</button>${t ? '<button class="btn btn-orange" id="leCheck">✅ 就是這副！</button>' : ''}</div>`;
    return `<div class="lb-row" id="lbActs">${t ? '<button class="btn btn-orange" id="leCheck">✅ 檢查</button>' : ''}</div>`;
  }
  function renderPlay() {
    const s = S, t = s.task, k = t ? TASKS.indexOf(t) : -1;
    const title = t ? `🔍 任務 ${k + 1}：${ctx.esc(t.short)}` : '🔍 透鏡放大鏡工坊・自由實驗';
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${t.text}</div>` : `<div class="lb-row"><span class="lb-seg"><button data-tab="sun" class="${s.tab === 'sun' ? 'on' : ''}">☀️ A. 聚光與發散</button><button data-tab="img" class="${s.tab === 'img' ? 'on' : ''}">🕯️ B. 成像觀察</button><button data-tab="eye" class="${s.tab === 'eye' ? 'on' : ''}">👁️ 眼睛與眼鏡</button></span></div>`}
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="leSvg"></svg></div>
        <div class="lb-msg" id="lbMsg"></div>${controlsHtml()}<div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(t, s.tab); renderPlay(); } });
    bindDrag($('#leSvg'));
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => { OPT[c.dataset.opt] = c.checked; saveOpt(); ctx.snd('tap'); paint(); }));
    ctx.pane.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { S = newScene(null, b.dataset.tab); ctx.snd('tap'); renderPlay(); }));
    ctx.pane.querySelectorAll('[data-lt]').forEach(b => b.addEventListener('click', () => { S.lensType = b.dataset.lt; S.heat = 0; ctx.snd('rotate'); renderPlay(); }));
    ctx.pane.querySelectorAll('[data-gl]').forEach(b => b.addEventListener('click', () => { S.glasses = b.dataset.gl || null; ctx.snd('place'); paint(); say(S.glasses ? '戴上眼鏡了，看看光聚在哪裡？' : '拿下眼鏡了。'); }));
    const cb = $('#leCheck'); if (cb) cb.addEventListener('click', check);
    say(t ? '' : s.tab === 'sun' ? '左右拖透鏡，把白色小紙片拖到焦點上，等一下看看會怎樣！' : s.tab === 'img' ? '左右拖蠟燭，看看像怎麼變；也可以拖屏幕找到清楚的像。' : '近視眼的光聚在視網膜前面，試試戴上不同的眼鏡！');
    paint(); stopLoop(); if (s.tab === 'sun') startLoop();
  }
  function say(m, cls) { const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }
  function check() {
    if (!S || S.done) return;
    const t = S.task;
    S.tries++;
    let why = '';
    if (t.kind === 'screen') {
      const I = imgInfo();
      if (I.kind !== 'real') why = '現在沒有可以投在屏幕上的像（實像）。蠟燭要放在焦點 F 外面。';
      else if (!(I.m < -1.05)) why = `現在的像是「${I.up}、${I.big}」。要「倒立、放大」：蠟燭要靠近透鏡一點，但不能進到 F 裡面。`;
      else if (Math.abs(L_IMG + I.v - S.scrX) >= 12) why = '像的大小對了！可是屏幕上的影像還很模糊，左右拖屏幕找到最清楚的位置。';
    } else if (t.kind === 'mag') {
      const I = imgInfo();
      if (I.kind !== 'virtual') why = I.kind === 'none' ? '螞蟻剛好在焦點上，看不到像。再靠近透鏡一點。' : `現在看到的是「${I.up}、${I.big}」。放大鏡要把東西放在焦點 F 以內（更靠近透鏡）。`;
      else if (!(I.m > 1.2)) why = '是正立的，可是放大得不多，再離透鏡遠一點點（但不要超過 F）。';
    } else if (t.kind === 'eye') {
      if (S.glasses !== 'concave') why = !S.glasses ? '先選一副眼鏡戴上。' : S.glasses === 'convex' ? '凸透鏡讓光聚得更早，更模糊了！' : '平面玻璃不會改變光的方向，還是聚在視網膜前面。';
    }
    if (!why) { S.done = true; ctx.snd('hit'); finish(); }
    else { ctx.snd('bad'); say('❌ ' + why, 'bad'); }
  }
  function finish() {
    if (!S || !S.task || !view) return;
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k];
    s.done = true;
    const stars = t.kind === 'fire' ? (s.tries ? 2 : 3) : ctx.triesStars(s.tries);
    setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, s.tries);
    ctx.snd('win');
    const acts = $('#lbActs'); if (acts) acts.hidden = true;
    const box = $('#lbQuiz'), next = TASKS[k + 1];
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn, next: next ? next.short : '' });
    say('', '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }
  function injectCss() {
    if (document.getElementById('leCss')) return;
    const st = document.createElement('style');
    st.id = 'leCss';
    st.textContent = `
.le-smoke circle{fill:#9e9e9e;opacity:.6;animation:leSmoke 1.1s ease-out infinite}
.le-smoke circle:nth-child(2){animation-delay:.5s}
@keyframes leSmoke{0%{transform:translateY(6px);opacity:.7}100%{transform:translateY(-22px);opacity:0}}
.le-fire{animation:leFire .35s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
@keyframes leFire{from{transform:scale(1,1)}to{transform:scale(1.08,1.15)}}
`;
    document.head.appendChild(st);
  }

  function startTask(k) { S = newScene(TASKS[k]); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(tab) { S = newScene(null, tab); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) { injectCss(); renderPlay(); } }

  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;"><b>凸透鏡</b>中間厚、會把光會聚，可以當放大鏡；<b>凹透鏡</b>中間薄、會讓光發散，看東西會變小。</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free:sun"><span class="pz-lv-name">☀️ A. 聚光與發散</span><span class="pz-lv-sub">平行陽光＋凸／凹透鏡，焦點能點燃紙片</span></button>
        <button class="pz-level" data-go="free:img"><span class="pz-lv-name">🕯️ B. 成像觀察</span><span class="pz-lv-sub">拖蠟燭看像變大變小、正立倒立</span></button>
        <button class="pz-level" data-go="free:eye"><span class="pz-lv-name">👁️ 眼睛與眼鏡</span><span class="pz-lv-sub">近視眼戴什麼眼鏡？</span></button></div>
      <h4>🏆 任務挑戰</h4>
      <div class="pz-levels">${TASKS.map((t, k) => {
        const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
        return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
      }).join('')}</div>`;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null; stopLoop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(v); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) S.drag = null; },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      image, bend, focusOnEye, imgInfo, state: () => S, startTask, startFree, check, GLASSES, EYE,
      set: o => { Object.assign(S, o); paint(); },
      checkAll() {
        const errs = [], f = 100;
        // 平行光經過凸透鏡交在焦點；經過凹透鏡往外散
        if (Math.abs(40 + bend(40, 0, f) * f) > 1e-9 || !(bend(40, 0, -f) > 0)) errs.push('平行光');
        const at2 = image(2 * f, f), mid = image(1.5 * f, f), far = image(3 * f, f), near = image(0.5 * f, f);
        if (!(Math.abs(at2.v - 2 * f) < 1e-6 && Math.abs(at2.m + 1) < 1e-6)) errs.push('2F 成像一樣大');
        if (!(mid.v > 0 && mid.m < -1)) errs.push('F～2F 倒立放大');
        if (!(far.v > 0 && far.m < 0 && far.m > -1)) errs.push('2F 外倒立縮小');
        if (!(near.v < 0 && near.m > 1)) errs.push('F 以內正立放大虛像');
        // 近視眼：不戴、凸透鏡、平面玻璃都聚在視網膜前面；凹透鏡剛好聚在視網膜
        const E = EYE;
        if (!(focusOnEye(null) < E.retina - 10 && focusOnEye('convex') < focusOnEye(null) && Math.abs(focusOnEye('plain') - focusOnEye(null)) < 1e-6 && Math.abs(focusOnEye('concave') - E.retina) < 3)) errs.push('近視眼鏡');
        // 任務一開始不能已經過關
        const s0 = newScene(TASKS[1]); const u0 = L_IMG - s0.objX, i0 = image(u0, F_IMG); if (i0.m < -1.05) errs.push('任務 2 一開始就放大');
        const s1 = newScene(TASKS[2]); if (L_IMG - s1.objX < F_IMG) errs.push('任務 3 一開始就在焦點內');
        const s2 = newScene(TASKS[0]); if (s2.lensType === 'convex') errs.push('任務 1 一開始就是凸透鏡');
        if (!(s2.paper.x - 40 - F_SUN >= 140)) errs.push('任務 1 透鏡移不到');
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabLens = api;
})();
