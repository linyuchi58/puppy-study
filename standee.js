// 《汪汪小精靈 學習小伙伴》🖼 我的立牌：自己拍照或上傳圖片，放進立牌的相框（v3.53.0）
// 老師 12-09 要求：寵物圖鑑「我的立牌」在框框裡放「拍照」「上傳圖片」兩個按鈕，取代空的相框。
//   ・圖片裁成直的 4:5（320×400）、存成 JPEG，放在這台裝置的 localStorage（puppy_standee_img:雲端帳號）
//   ・不放進存檔：不會跟著搬家碼、雲端同步上傳（照片可能有學生的臉，只留在這台）
//   ・v3.53.1（老師 12-09）：照片只在「有輸入同步碼（雲端登入）」時出現、也只有那時能拍照上傳；
//     每組同步碼各存各的，登出就看不到（老師說不用考慮學生忘記登出）
//   ・v3.114.0（老師 12-28）：10 款造型讓學生自己選（standee_skins.js），照片改成圓形或橢圓；沒放照片時圓圈裡是笑臉
//   ・v3.116.0（老師 12-28）：走來走去時手腳會動，跟著互動和才藝擺姿勢（Mover）；照片跟身體一起動、不變形
//   ・拍照：瀏覽器能開相機就開一個拍照視窗（可以換前後鏡頭）；不能的話改用系統的拍照／選圖
(function () {
  'use strict';
  const KEY = 'puppy_standee_img';
  const OUT_W = 320, OUT_H = 400;
  let img = null, url = '', loadedKey = null;
  const listeners = [];
  let accountOf = () => {
    try { const C = window.PuppyCloud; const m = C && C.signedIn() && C.meta(); return m && m.sub && !m.limited ? String(m.sub) : ''; } catch (e) { return ''; }
  };
  // v3.90.0：只打帳號登入的（m.limited）不算，同學猜到帳號也看不到照片
  // 這組同步碼的存放位置；沒登入＝''（不顯示、不能放照片）
  function keyNow() { const a = accountOf(); return a ? KEY + ':' + a : ''; }
  // 換了帳號（登入、登出、換人）就重新讀那個人的照片
  function sync() {
    const k = keyNow();
    if (k === loadedKey) return;
    loadedKey = k;
    let u = '';
    if (k) { try { u = localStorage.getItem(k) || ''; } catch (e) { /* 忽略 */ } }
    load(u);
  }

  function load(u) {
    url = u || '';
    img = null;
    if (!url) { setTimeout(fire, 0); return; }
    const im = new Image();
    im.onload = () => { img = im; fire(); };
    im.onerror = () => { img = null; };
    im.src = url;
  }
  function fire() { listeners.slice().forEach(fn => { try { fn(); } catch (e) { /* 忽略 */ } }); }
  function save(u) {
    sync();
    const k = loadedKey;
    if (!k) return false;
    try {
      if (u) localStorage.setItem(k, u); else localStorage.removeItem(k);
    } catch (e) {
      return false;   // 空間不夠
    }
    load(u);
    return true;
  }

  // 把圖片（img、video、canvas）從中間裁成 4:5，縮成 320×400 的 JPEG
  function toDataUrl(src, sw, sh) {
    const cv = document.createElement('canvas');
    cv.width = OUT_W; cv.height = OUT_H;
    const c = cv.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, OUT_W, OUT_H);
    const want = OUT_W / OUT_H;
    let w = sw, h = sh;
    if (w / h > want) w = h * want; else h = w / want;
    c.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, OUT_W, OUT_H);
    return cv.toDataURL('image/jpeg', 0.82);
  }

  // ── v3.114.0：10 款造型 ──
  const SK = window.PuppyStandeeSkins;
  const VW = 260, VH = 280, GROUND = 270, STAND = 260, BAKE = 1.5;   // 造型圖的大小；BAKE＝先畫好的那張放大幾倍
  let skinOf = () => SK.DEFAULT;                                      // app.js 接上存檔裡選的那一款
  let dressed = null;  // 寵物作客：正在畫指定造型的那一隻 { skin, plain }；plain＝不貼照片，只畫笑臉
  const skinNow = () => { const id = dressed ? dressed.skin : skinOf(); return SK.BY_ID[id] ? id : SK.DEFAULT; };
  const photoNow = () => (dressed && dressed.plain ? null : img);
  const art = {};      // 代號 → { back, front, left, bad }（向量圖載入後放這裡）
  let face = null;
  const baked = {};    // 代號 → { cv, src }（造型＋照片合成一張，走動時每一格只要貼一次圖）

  function svgImage(svg, done) {
    const im = new Image();
    im.onload = () => done(true);
    im.onerror = () => done(false);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return im;
  }
  function loadArt(id) {
    if (art[id]) return art[id];
    const a = art[id] = { left: 2, bad: false };
    const done = good => { if (!good) a.bad = true; if (--a.left <= 0) fire(); };
    a.back = svgImage(SK.layer(id, 'back', BAKE), done);
    a.front = svgImage(SK.layer(id, 'front', BAKE), done);
    if (!face) { a.left++; face = svgImage(SK.face(), done); }
    return a;
  }
  // 照片裁成橢圓放進相框
  function drawPhoto(c, id, src) {
    const [cx, cy, rx, ry] = SK.BY_ID[id].c;
    c.save();
    const ex = rx + 3, ey = ry + 3;   // 比圓框大一點點，邊邊才不會露出縫
    c.beginPath(); c.ellipse(cx, cy, ex, ey, 0, 0, Math.PI * 2); c.clip();
    const w = Math.max(ex * 2, ey * 2 * 0.8), h = w * 1.25;   // 4:5 的照片剛好蓋滿橢圓，稍微偏上（臉常在的地方）
    const y = Math.min(cy - ey, Math.max(cy + ey - h, cy - h * 0.475));
    c.drawImage(src, cx - w / 2, y, w, h);
    c.restore();
  }
  // 把造型和照片（或笑臉）合成一張；圖還沒載好就回傳 null
  function bake(id) {
    const a = loadArt(id);
    if (a.left > 0 || a.bad || !face.complete || !face.naturalWidth) return null;
    const src = photoNow() || face, slot = dressed && dressed.plain ? id + '~' : id;   // 客人的另外存，才不會和自己的搶同一張
    if (baked[slot] && baked[slot].src === src) return baked[slot].cv;
    const cv = baked[slot] ? baked[slot].cv : document.createElement('canvas');
    cv.width = VW * BAKE; cv.height = VH * BAKE;
    const c = cv.getContext('2d');
    c.scale(BAKE, BAKE);
    c.drawImage(a.back, 0, 0, VW, VH);
    drawPhoto(c, id, src);
    c.drawImage(a.front, 0, 0, VW, VH);
    baked[slot] = { cv, src };
    return cv;
  }

  // 戴帽子時整個縮一點，留位置給帽子（才不會超出畫布）
  const HAT_K = 0.82;
  const hasHat = w => !!(w && w.head && w.head !== 'none');
  // 衣櫃裝飾的位置（造型圖的座標）：帽子戴在造型頭頂、眼鏡在照片中間、圍巾項鍊在照片下緣
  function wearAnchor(id) {
    const d = SK.BY_ID[id], [cx, cy, rx, ry] = d.c;
    return { hx: cx, top: d.wear.top, u: rx * 0.8, ex: cx, ey: cy + 3, gap: rx * 0.6, nx: cx, ny: cy + ry, dir: 0 };
  }

  // 畫出立牌：cx＝中心，bottom＝腳底，h＝站高，wear＝{ head, face, neck }
  // opt.skin＝指定哪一款（選單用），opt.noShadow＝不畫影子（走動時引擎自己畫）
  // 回傳 false＝這台畫不出來（改用舊的圖示）；圖還在載入時先不畫，載好會通知重畫
  function draw(ctx, cx, bottom, h, tilt, wear, opt) {
    sync();
    opt = opt || {};
    const id = SK.BY_ID[opt.skin] ? opt.skin : skinNow();
    const cv = bake(id);
    if (!cv) return !art[id].bad;
    if (hasHat(wear)) h *= HAT_K;
    const k = h / STAND;
    ctx.save();
    ctx.translate(cx, bottom);
    if (!opt.noShadow) {
      ctx.fillStyle = 'rgba(60,40,20,0.14)';
      ctx.beginPath(); ctx.ellipse(0, 0, 88 * k, 8 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (tilt) ctx.rotate(tilt);
    ctx.scale(k, k);
    ctx.translate(-VW / 2, -GROUND);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cv, 0, 0, VW, VH);
    if (wear && window.PuppyWear) window.PuppyWear.draw(ctx, wear, wearAnchor(id));
    ctx.restore();
    return true;
  }

  // ── v3.116.0：手腳會動（老師 12-28）──
  // 每一款的零件（standee_skins.js 的 parts）各自做成小圖，依「姿勢」轉動、移動後一層一層貼上去。
  // 照片和身體永遠是同一張圖，只會跟著傾斜、移動，不會拉長或壓扁。
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, w) => a + (b - a) * w;
  const ramp = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const GROUND_J = { legL: 1, legR: 1, base: 1, wheel: 1, glow: 1 };   // 踩在地上的零件：身體蹲下時不跟著降

  // 把一張圖裁到只剩有畫東西的地方（省記憶體，也畫得快）
  function crop(im) {
    const W = Math.round(VW * BAKE), H = Math.round(VH * BAKE);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, W, H);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    try {
      const d = c.getImageData(0, 0, W, H).data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    } catch (e) { x1 = -1; }
    if (x1 < 0) return { im: cv, x: 0, y: 0, w: VW, h: VH };
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, -x0, -y0);
    return { im: out, x: x0 / BAKE, y: y0 / BAKE, w: out.width / BAKE, h: out.height / BAKE };
  }

  // 手臂的骨頭：肩膀→手肘→手掌的長度和不動時的角度（0＝往下、90＝往外、180＝往上）
  function bones(a, side) {
    const o = side === 'L' ? -1 : 1;
    const ang = (p, q) => { const g = Math.atan2((q[0] - p[0]) * o, q[1] - p[1]) / RAD; return g < -90 ? g + 360 : g; };
    const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { l1: len(a.s, a.c), l2: len(a.c, a.h), u: ang(a.s, a.c), f: ang(a.c, a.h) };
  }

  const rigs = {};   // 代號 → { list, left, bad, bone }（只有正在走動的那一款才做）
  function loadRig(id) {
    if (rigs[id]) return rigs[id];
    const d = SK.BY_ID[id], R = rigs[id] = { list: [], left: 1, bad: false, bone: {} };
    const done = good => { if (!good) R.bad = true; if (--R.left <= 0) fire(); };
    const pic = (body, cut) => {
      const o = { pic: null };
      R.left++;
      const im = svgImage(SK.sprite(id, body, BAKE), good => { if (good) o.pic = cut ? crop(im) : im; done(good); });
      return o;
    };
    if (d.arms) ['L', 'R'].forEach(k => {
      const a = d.arms[k];
      R.bone[k] = bones(a, k);
      R.bone[k].pics = a.bone ? [pic(a.bone, true), a.fore ? pic(a.fore, true) : null] : [pic(a.hand, true)];
    });
    // 連在一起的身體零件（含照片）合成一張
    let run = null;
    const flush = () => {
      if (!run) return;
      const r = run; run = null;
      if (r.photo) R.list.push({ j: 'body', back: r.back ? pic(r.back) : null, front: r.front ? pic(r.front) : null, photo: true });
      else R.list.push(Object.assign({ j: 'body' }, { p: pic(r.back, true) }));
    };
    d.parts.forEach(q => {
      if (q === SK.PHOTO || typeof q === 'string') {
        run = run || { back: '', front: '', photo: false };
        if (q === SK.PHOTO) run.photo = true; else run[run.photo ? 'front' : 'back'] += q;
        return;
      }
      flush();
      if (q.s) R.list.push({ j: q.j, at: q.at || d.at[q.j], p: pic(q.s, true) }); else R.list.push(q);
    });
    flush();
    done(true);
    return R;
  }
  // 身體＋照片那一張（換照片才重做）
  function bodyPic(id, q) {
    const src = photoNow() || face, had = q.pics && q.pics.find(e => e.src === src);
    if (had) return had.pic;
    const cv = document.createElement('canvas');
    cv.width = VW * BAKE; cv.height = VH * BAKE;
    const c = cv.getContext('2d');
    c.scale(BAKE, BAKE);
    if (q.back) c.drawImage(q.back.pic, 0, 0, VW, VH);
    drawPhoto(c, id, src);
    if (q.front) c.drawImage(q.front.pic, 0, 0, VW, VH);
    const pic = { im: cv, x: 0, y: 0, w: VW, h: VH };
    q.pics = [{ src, pic }].concat((q.pics || []).filter(e => e.src === face || e.src === img)).slice(0, 2);   // 最多留兩張：自己的照片、笑臉
    return pic;
  }

  // 姿勢的數字：hop 跳高、lean 整個傾斜、bx／by 身體移動、br 身體傾斜、sit 蹲坐（0～1）、
  // uL／fL 左上臂／左前臂角度、xL／yL／rL 左腳往外／抬高／外轉、tail／ear／head／top／ring／cape 其他零件、clasp 雙手合起來、lay 側躺
  const REST = { hop: 0, lean: 0, bx: 0, by: 0, br: 0, sit: 0, uL: 0, fL: 0, uR: 0, fR: 0, xL: 0, yL: 0, rL: 0, xR: 0, yR: 0, rR: 0, tail: 0, ear: 0, head: 0, top: 0, ring: 0, cape: 0, clasp: 0, lay: 0 };
  function restPose(id) {
    const p = Object.assign({}, REST), b = loadRig(id).bone;
    if (b.L) { p.uL = b.L.u; p.fL = b.L.f; p.uR = b.R.u; p.fR = b.R.f; } else { p.uL = p.uR = 45; p.fL = p.fR = 10; }
    return p;
  }

  const MOVES = {   // 狗狗大腦的狀態 → 立牌的動作
    walk: 'walk', return: 'run', run: 'run', fetch: 'run', chase_fly: 'fly', goto_bowl: 'run', chase_tail: 'chase_tail',
    sit: 'sit', lie: 'lie', sleep: 'sleep', paw: 'paw', play_paws: 'please', sniff_paws: 'please', downdog: 'stretch', yawn: 'stretch',
    roll: 'roll', dig: 'dig', dance: 'dance', split: 'split', copter: 'copter', belly_rub: 'tickle', belly_up: 'tickle', scratch: 'scratch',
    bark: 'bark', happy: 'happy', cuddle: 'happy', happy_bounce: 'happy', eat: 'eat', chew_bone: 'eat', bath: 'bath', shake: 'shake',
    angry: 'angry', jump: 'jump', land: 'land', held: 'held', fall: 'fall', sniff_bone: 'dig'
  };
  // 往哪一邊躺：有尾巴的往另一邊，尾巴才不會穿過地板
  const layDir = (d, dir) => d.at.tail ? -1 : dir;
  // 某個狀態、第 t 秒應該擺的姿勢。c＝一直往前走的時鐘、ph＝腳步（走多遠決定）、dir＝面向（1 右、-1 左）
  function poseFor(id, st, t, c, ph, dir, dur) {
    const d = SK.BY_ID[id], A = d.arms, p = restPose(id), mv = MOVES[st] || 'idle';
    const D = dir >= 0 ? 'R' : 'L', O = D === 'R' ? 'L' : 'R';   // D＝面向那一邊的手腳
    const hang = A ? A.hang : [45, 10], up = A ? A.up : [110, 150];
    const arm = (k, a, du, df) => { p['u' + k] = a[0] + (du || 0); p['f' + k] = a[1] + (df || 0); };
    const both = (a, du, df) => { arm('L', a, du, df); arm('R', a, du, df); };
    const leg = (k, x, y, r) => { p['x' + k] = x || 0; p['y' + k] = y || 0; p['r' + k] = r || 0; };
    const sin = Math.sin, abs = Math.abs;
    // 呼吸、尾巴、葉子一直輕輕動
    p.by = 0.9 * sin(c * TAU / 2.8);
    p.br = 0.7 * sin(c * TAU / 4.6);
    p.tail = 7 * sin(c * TAU / 1.8);
    p.cape = 2.5 * sin(c * TAU / 2.4);
    p.top = 4 * sin(c * TAU / 2.2);
    p.head = 1.5 * sin(c * TAU / 3.7);
    p.ear = 2 * sin(c * TAU / 2.1);
    p.uL += 3 * sin(c * TAU / 2.8); p.uR += 3 * sin(c * TAU / 2.8 + 0.6);
    p.fL += 4 * sin(c * TAU / 2.8 - 0.6); p.fR += 4 * sin(c * TAU / 2.8);
    if (mv === 'idle') {
      const u = c % 9;   // 站著發呆：每 9 秒揮揮手、換一次腳
      if (u > 2 && u < 4.2) { arm(D, up, 0, 20 * sin((u - 2) * 9)); p.br += 3 * (D === 'R' ? -1 : 1); p.head += 4; }
      if (u > 5.6 && u < 7) { leg(O, 0, 7 * abs(sin((u - 5.6) * 4.5)), 0); p.br += 2.5 * dir; }
    } else if (mv === 'walk' || mv === 'run' || mv === 'chase_tail' || mv === 'fly') {
      const R = mv !== 'walk', s = sin(ph), a = R ? 34 : 20;
      const h = R ? [hang[0] + 14, hang[1] + 55] : hang;
      arm('L', h, a * s, a * 0.8 * s); arm('R', h, -a * s, -a * 0.8 * s);
      leg('L', -dir * 7 * Math.cos(ph), (R ? 17 : 10) * Math.max(0, s), 10 * s);
      leg('R', dir * 7 * Math.cos(ph), (R ? 17 : 10) * Math.max(0, -s), -10 * s);
      p.by = -abs(Math.cos(ph)) * (R ? 5 : 3);
      p.br = (R ? 7 : 3) * dir + (R ? 3 : 3.5) * s;
      p.tail = 14 * s; p.cape = (R ? 12 : 6) * -dir + 4 * s; p.top = -8 * dir * (R ? 1 : 0.5) + 5 * s; p.ear = 10 * abs(s); p.head = -3 * s; p.ring = 6 * s;
      if (mv === 'chase_tail') { both([92, 95], 8 * sin(c * 9), 8 * sin(c * 9)); p.br = 12 * sin(t * 7.2); p.tail = 26 * sin(c * 14); p.ring = t * 200; }
      if (mv === 'fly') { arm('L', up, 14 * sin(c * 13), 30 * sin(c * 13)); arm('R', up, -14 * sin(c * 13), -30 * sin(c * 13)); p.br = 4 * dir; }
    } else if (mv === 'sit') {
      p.sit = 1; both(hang, 14, 6);
      const k = sin(c * 3.2); leg('L', 0, 3 * Math.max(0, k), 5 * k); leg('R', 0, 3 * Math.max(0, -k), -5 * k);
      p.br = 2.2 * sin(c * 1.6); p.tail = 12 * sin(c * 5);
    } else if (mv === 'lie' || mv === 'sleep') {
      const z = mv === 'sleep';
      p.lay = 1; p.br = 0; p.by = (z ? 2 : 1.2) * sin(c * TAU / 3.6);
      both(hang, z ? -8 : 20, z ? -4 : 20 + 6 * sin(c * 2));
      if (A && !A.hug) arm(layDir(d, dir) > 0 ? 'R' : 'L', [4, -6]);   // 壓在下面的那隻手收起來，才不會穿過地板
      if (!z) { leg('L', 0, 8 * Math.max(0, sin(c * 3)), 0); leg('R', 0, 8 * Math.max(0, -sin(c * 3)), 0); p.tail = 14 * sin(c * 4); }
      p.ear = z ? -8 : 0; p.top = z ? 0 : p.top; p.cape = 24 * layDir(d, dir);
    } else if (mv === 'paw') {   // 握手：面向那邊的手伸出去上下搖
      const k = sin(t * 9) * ramp(t, 0.3, 0.6);
      arm(D, [88, 92], 7 * k, 20 * k); arm(O, hang, 6, 4);
      p.br = 5 * dir + 1.2 * k; p.bx = 4 * dir; p.head = 3 * k; p.tail = 18 * sin(c * 9); leg(O, 0, 0, 8);
    } else if (mv === 'please') {   // 拜託拜託：雙手合起來拜（手太短的就舉高搖）
      const k = sin(t * 8);
      if (A && A.clasp) { p.clasp = 1; both(hang, 0, 6 * k); } else { arm('L', up, 6 * k, 14 * k); arm('R', up, 6 * k, 14 * k); }
      p.by = 5 + 4 * k; p.sit = 0.22; p.br = 2.5 * sin(t * 4); p.head = 4 * k; p.tail = 16 * sin(c * 8);
    } else if (mv === 'stretch') {   // 伸懶腰：先縮一下，再往上伸、左右彎
      const a = ramp(t, 0.35, 1), b = ramp(t, 0.1, 0.35) * (1 - a), end = 1 - ramp(t, (dur || 3.6) - 0.5, dur || 3.6);
      const w = a * end;
      ['L', 'R'].forEach(k => { p['u' + k] = mix(hang[0], up[0] + 10, w); p['f' + k] = mix(hang[1] + 30 * b, up[1] + 14, w); });
      p.sit = 0.5 * b; p.by = -7 * w; p.br = 9 * w * sin((t - 0.7) * 2.4); p.tail = 20 * w; p.top = 8 * w; p.ear = 10 * w; p.cape = 6 * w;
    } else if (mv === 'roll') {   // 翻滾：手腳縮起來轉一圈（轉的角度在 act 裡算，不能慢半拍）
      if (A && !A.hug) both([6, -8]); leg('L', -4, 10, 0); leg('R', -4, 10, 0); p.tail = 20;
    } else if (mv === 'dig') {
      const k = sin(t * 17);
      arm('L', [58, 40], 26 * k, 40 * k); arm('R', [58, 40], -26 * k, -40 * k);
      p.sit = 0.45; p.br = 10 * dir + 2 * k; p.bx = 3 * dir; p.by = 1.5 * k; p.tail = 20 * sin(c * 12); p.top = 8 * k; p.ear = 8 * k; p.ring = 5 * k;
    } else if (mv === 'dance') {   // 跳舞：兩手輪流舉高、扭腰、輪流踢腳
      const b = t * TAU * 1.05, k = sin(b), hi = 0.5 + 0.5 * k;
      const ar = (n, w) => { p['u' + n] = mix(hang[0] + 24, up[0], w); p['f' + n] = mix(hang[1] + 40, up[1], w) + 14 * sin(b * 2); };
      ar('L', hi); ar('R', 1 - hi);
      p.br = 9 * k; p.bx = 7 * k; p.hop = 7 * abs(sin(b)); p.head = -7 * k; p.sit = 0.12 * (1 - abs(k));
      leg(k > 0 ? 'L' : 'R', 14 * abs(k), 12 * abs(k), 16 * abs(k));
      p.tail = 24 * k; p.cape = -10 * k; p.top = 12 * k; p.ear = 14 * k; p.ring = 26 * k;
    } else if (mv === 'split') {   // 劈腿：兩腳往外滑到底、雙手舉高
      const w = ramp(t, 0, 0.5) * (1 - ramp(t, (dur || 3.6) - 0.4, dur || 3.6));
      p.sit = 1.12 * w; leg('L', 26 * w, 0, 16 * w); leg('R', 26 * w, 0, 16 * w);
      ['L', 'R'].forEach(k => { p['u' + k] = mix(hang[0], up[0], w); p['f' + k] = mix(hang[1], up[1], w) + 12 * w * sin(t * 7); });
      p.br = 3 * w * sin(t * 3.5); p.tail = 18 * sin(c * 6); p.ring = 18 * w; p.ear = 10 * w;
    } else if (mv === 'copter') {   // 螺旋槳：雙手張開快快拍，飛起來以後腳在空中踢
      const w = ramp(t, 0, 0.5) * (1 - ramp(t, (dur || 4.2) - 0.4, dur || 4.2));
      ['L', 'R'].forEach(k => { p['u' + k] = mix(hang[0], 96, w) + 30 * w * sin(t * 24); p['f' + k] = mix(hang[1], 100, w) + 46 * w * sin(t * 24 - 0.7); });
      p.sit = 0.5 * ramp(t, 0, 0.3) * (1 - ramp(t, 0.5, 0.75));
      const k = sin(t * 7); if (t > 0.7) { leg('L', -3 + 5 * k, -5, 8 * k); leg('R', -3 - 5 * k, -5, -8 * k); }
      p.br = 6 * sin(t * 3.5); p.ring = 560 * t * w; p.tail = 30 * sin(t * 26); p.cape = 14 * sin(t * 12); p.top = 14 * sin(t * 20); p.ear = 20 * abs(sin(t * 9));
    } else if (mv === 'tickle') {   // 被搔癢、翻肚肚：坐著扭、手腳亂踢
      const k = sin(t * 10), k2 = sin(t * 7.3);
      p.sit = 1; both(hang, 30 + 14 * k, 60 + 24 * k2); p.br = 6 * k2; p.head = 6 * k;
      leg('L', 0, 11 * Math.max(0, k), 14 * k); leg('R', 0, 11 * Math.max(0, -k), -14 * k); p.tail = 22 * k; p.ear = 10 * k;
    } else if (mv === 'scratch') {
      const k = sin(t * 20);
      arm(D, up, 6 * k, 34 + 14 * k); arm(O, hang); p.br = -5 * dir + 0.8 * k; p.head = 6 * dir + 2 * k; p.ear = 12 * abs(k);
    } else if (mv === 'bark') {   // 大喊：身體往前一挺、雙手張開
      const k = abs(sin(t * 7));
      both([84, 118], 12 * k, 18 * k); p.by = -5 * k; p.br = 4 * dir * k; p.head = -5 * k; p.top = 10 * k; p.ear = 12 * k; p.tail = 16 * sin(c * 10); p.sit = 0.15 * (1 - k);
    } else if (mv === 'happy') {   // 開心：跳起來、雙手歡呼、腳在空中踢開
      const b = t * 7.5, k = abs(sin(b));
      arm('L', up, 0, 14 * sin(t * 13)); arm('R', up, 0, -14 * sin(t * 13));
      p.hop = 17 * k; p.sit = 0.35 * Math.max(0, 1 - k * 3); leg('L', 7 * k, 0, 12 * k); leg('R', 7 * k, 0, 12 * k);
      p.br = 4 * sin(b); p.tail = 22 * sin(c * 12); p.top = 10 * sin(b); p.ear = 14 * k; p.cape = 8 * k; p.ring = 20 * sin(b);
    } else if (mv === 'eat') {
      const k = sin(t * 9);
      if (A && A.clasp) { p.clasp = 0.8; both(hang); } else arm(D, [100, 170], 0, 12 * k);
      p.br = 6 * dir + 2 * k; p.by = 3 + 2 * k; p.sit = 0.3; p.head = 5 * k; p.tail = 16 * sin(c * 8); p.ear = 5 * k;
    } else if (mv === 'bath') {   // 洗澡：兩手上上下下搓
      const k = sin(t * 9);
      arm('L', [78, 90], 26 * k, 44 * k); arm('R', [78, 90], -26 * k, -44 * k);
      p.br = 5 * sin(t * 4.5); leg(k > 0 ? 'L' : 'R', 0, 6 * abs(sin(t * 4.5)), 0); p.tail = 16 * k; p.ear = 8 * k; p.head = 4 * k;
    } else if (mv === 'shake') {   // 甩水
      const k = sin(t * 34);
      arm('L', [70, 60], 16 * k, 30 * k); arm('R', [70, 60], -16 * k, -30 * k);
      p.br = 5 * k; p.tail = 24 * k; p.ear = 18 * k; p.cape = 12 * k; p.top = 14 * k; p.ring = 16 * k; p.sit = 0.15;
    } else if (mv === 'angry') {   // 生氣：手叉腰、跺腳
      const k = abs(sin(t * 8));
      both(A && !A.hug ? [66, -30] : hang); leg(D, 0, 11 * k, 0); p.br = -3 * dir + 1.6 * sin(t * 16); p.head = 3 * sin(t * 8); p.tail = 5; p.ear = -10;
    } else if (mv === 'jump') {
      both(up, 0, 6 * sin(t * 12)); leg('L', 6, -3, 14); leg('R', 6, -3, 14); p.br = 9 * dir; p.tail = -16; p.cape = -10 * dir; p.ear = 14;
    } else if (mv === 'land') {   // 落地：膝蓋彎一下
      const k = sin(clamp(t / (dur || 0.35), 0, 1) * Math.PI);
      p.sit = 0.75 * k; both(hang, 40 * k, 60 * k); p.ear = 14 * k; p.top = 10 * k;
    } else if (mv === 'held') {   // 被拎起來：手腳垂著晃、踢一踢
      const k = sin(t * 6.5);
      both(hang, 12 + 8 * k, 6 - 12 * k); arm(O, hang, 12 - 8 * k, 6 + 12 * k);
      leg('L', 3 * k, -4 + 5 * Math.max(0, k), 12 * k); leg('R', -3 * k, -4 + 5 * Math.max(0, -k), -12 * k); p.tail = 18 * sin(c * 7); p.cape = 5 * k; p.ear = 6;
    } else if (mv === 'fall') {   // 慢慢飄下來：雙手舉高、腳輕輕踢
      const k = sin(t * 5);
      both(up, 0, 9 * k); leg('L', 3, -4, 10 * k); leg('R', 3, -4, -10 * k); p.br = 3 * sin(t * 4.2); p.tail = 14 * k; p.cape = 14 * sin(t * 6); p.ear = 20; p.top = 8 * k; p.ring = 10 * k;
    }
    if (A && A.hug) {   // 抱著照片的（柯基）：手沒有特別動作時就繼續抱著
      const b = loadRig(id).bone;
      ['L', 'R'].forEach(k => { if (p['u' + k] < 82 || p['u' + k] > 130 && p['u' + k] < 200) { p['u' + k] = b[k].u + clamp(p['u' + k] - hang[0], -20, 20) * 0.25; p['f' + k] = b[k].f; } });
    }
    return p;
  }

  // 依姿勢把一款立牌畫出來（座標＝造型圖 260×280，已經縮放好）
  function paintPose(ctx, id, p, c, wear) {
    const d = SK.BY_ID[id], R = loadRig(id), A = d.arms, at = d.at;
    const drop = p.sit * d.sit[0], out = p.sit * d.sit[1];
    const step = Math.min(1, d.sit[1] / 20);   // 腳短的（恐龍、冰淇淋、柯基）跨小步一點
    const [bx, by] = at.body, dx = p.bx, dy = p.by + drop;
    const turn = (x, y, r) => { ctx.translate(x, y); ctx.rotate(r * RAD); ctx.translate(-x, -y); };
    const inBody = () => { ctx.translate(dx, dy); turn(bx, by, p.br); };
    const bodyPt = (x, y) => { const a = p.br * RAD, X = x - bx, Y = y - by; return [bx + X * Math.cos(a) - Y * Math.sin(a) + dx, by + X * Math.sin(a) + Y * Math.cos(a) + dy]; };
    const put = q => ctx.drawImage(q.im, q.x, q.y, q.w, q.h);
    const line = (l, a, b, e) => {
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i += 2) { ctx.strokeStyle = l[i]; ctx.lineWidth = l[i + 1]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], e[0], e[1]); ctx.stroke(); }
    };
    // 手舉多高（沒有手的造型：葉子、緞帶、星星照這個動）
    const lift = k => (p['u' + k] + p['f' + k]) / 2 - 27;
    function joint(j) {
      const o = j.endsWith('L') ? -1 : 1, k = o < 0 ? 'L' : 'R';
      switch (j) {
        case 'legL': case 'legR': return { r: -o * (p['r' + k] + 24 * p.sit) * step, x: o * (p['x' + k] * step + out), y: -p['y' + k] };
        case 'tail': return { r: p.tail };
        case 'earL': case 'earR': return { r: o * p.ear };
        case 'head': return { r: p.head };
        case 'top': return { r: p.top, y: -Math.abs(p.top) * 0.35 };
        case 'ring': return { r: p.ring };
        case 'cape': return { r: p.cape };
        case 'leafL': case 'leafR': return { r: o * clamp(lift(k) * 0.3 + 4, -8, 34) };   // 往外張開（往上會被花瓣遮住）
        case 'lauL': case 'lauR': return { r: o * clamp(lift(k) * 0.09, -4, 11) };
        case 'ribL': case 'ribR': return { r: -o * (clamp(p['x' + k] * 0.7 + p['y' + k] * 1.6, -16, 24) + 12 * p.sit) + 4 * Math.sin(c * 2.3 + o) - p.br * 0.8 };
        case 'starL': case 'starR': case 'heartL': case 'heartR': {
          const h = lift(k), g = j[0] === 's' ? 1 : 0.55, w = c * 2.2 + (j[0] === 's' ? 0 : 1.7) + o;
          return { r: o * h * 0.35 * g + 7 * Math.sin(w), x: o * 2 * Math.cos(w), y: -clamp(h, -20, 110) * 0.28 * g + 3 * Math.sin(w), s: 1 + 0.05 * Math.sin(w * 1.7) };
        }
        case 'bee': { const w = c * 1.9, g = 1 + clamp(Math.abs(lift('R')) / 60, 0, 1.4); return { x: 9 * g * Math.sin(w) - 4, y: 6 * g * Math.sin(w * 2), r: 10 * Math.cos(w) }; }
        case 'wheel': return { r: (p.roll || 0) };
        case 'glow': return { r: 5 * Math.sin(c * 2), s: 1 + 0.07 * Math.sin(c * 3.4) };
        default: return {};
      }
    }
    const place = (j, piv) => {
      const up = d.up && d.up[j];
      if (up) place(up, at[up]);
      const m = joint(j);
      if (m.x || m.y) ctx.translate(m.x || 0, m.y || 0);
      if (m.r) turn(piv[0], piv[1], m.r);
      if (m.s) { ctx.translate(piv[0], piv[1]); ctx.scale(m.s, m.s); ctx.translate(-piv[0], -piv[1]); }
    };
    const front = [];
    function arm(k, only, late) {
      const a = A[k], b = R.bone[k], o = k === 'L' ? -1 : 1;
      const cl = A.clasp ? p.clasp : 0;
      if (cl > 0.5 && !late) { front.push([k, only]); return; }   // 雙手合在胸前：畫在身體前面
      const u = p['u' + k], f = p['f' + k];
      // 舉高、垂下時手臂長度不同；接近不動的樣子時就是原來的長度
      const dev = clamp((Math.abs(u - b.u) + Math.abs(f - b.f)) / 110, 0, 1);
      const len = mix(1, mix(A.k[0], A.k[1], clamp((f - 20) / 110, 0, 1)), dev);
      const go = (q, g, l) => [q[0] + o * Math.sin(g * RAD) * l, q[1] + Math.cos(g * RAD) * l];
      let e = go(a.s, u, b.l1 * len), h = go(e, f, b.l2 * len);
      if (cl) { const [ex, ey, hx, hy] = A.clasp, w = y => o < 0 ? y : VW - y; e = [mix(e[0], w(ex), cl), mix(e[1], ey, cl)]; h = [mix(h[0], w(hx), cl), mix(h[1], hy, cl)]; }
      if (p.lay < 0.3) h[1] = Math.min(h[1], 260 - dy);   // 蹲低時手不要伸到地板下面
      if (a.bone) {   // 硬的手臂（機甲、恐龍爪）：整塊轉
        ctx.save(); turn(a.s[0], a.s[1], -o * (u - b.u) * (cl && !a.fore ? 0 : 1) + (cl && !a.fore ? -o * -70 * cl : 0));
        if (!a.fore) { ctx.translate(a.s[0], a.s[1]); ctx.scale(len, len); ctx.translate(-a.s[0], -a.s[1]); }
        put(b.pics[0].pic);
        if (a.fore) { turn(a.c[0], a.c[1], -o * ((f - b.f) - (u - b.u))); put(b.pics[1].pic); }
        ctx.restore();
        return;
      }
      if (only !== 'hand') line(A.line, a.s, e, h);
      if (only !== 'hose') {
        const g = Math.atan2((h[0] - e[0]) * o, h[1] - e[1]) / RAD;
        ctx.save(); ctx.translate(h[0] - a.h[0], h[1] - a.h[1]); turn(a.h[0], a.h[1], -o * (g - b.f)); put(b.pics[0].pic); ctx.restore();
      }
    }
    R.list.forEach(q => {
      ctx.save();
      if (q.leg) {   // 用線畫的腿：腰跟著身體、腳踩在地上，中間膝蓋會彎
        const [x, y, x2, y2] = d.legs[q.leg], o = q.leg === 'L' ? -1 : 1, m = joint('leg' + q.leg);
        const a = bodyPt(x, y), e = [x2 + (m.x || 0), y2 + (m.y || 0)];
        const L = y2 - y, D = Math.hypot(e[0] - a[0], e[1] - a[1]), bend = D < L ? Math.sqrt(L * L - D * D) * 0.55 : 0;
        line(d.legs.line, a, [(a[0] + e[0]) / 2 + o * bend, (a[1] + e[1]) / 2 - bend * 0.25], e);
      } else if (q.arm) { inBody(); arm(q.arm, q.only); } else {
        if (!GROUND_J[q.j]) inBody();
        if (q.photo) put(bodyPic(id, q)); else { if (q.j !== 'body') place(q.j, q.at); put(q.p.pic); }
      }
      ctx.restore();
    });
    if (front.length) { ctx.save(); inBody(); front.forEach(q => arm(q[0], q[1], true)); ctx.restore(); }
    if (wear && window.PuppyWear) {
      ctx.save(); inBody();
      const an = wearAnchor(id);
      if (d.wearOn) {   // 帽子跟著頭一起歪
        window.PuppyWear.draw(ctx, Object.assign({}, wear, { head: 'none' }), an);
        place(d.wearOn, at[d.wearOn]);
        window.PuppyWear.draw(ctx, Object.assign({}, wear, { face: 'none', neck: 'none' }), an);
      } else window.PuppyWear.draw(ctx, wear, an);
      ctx.restore();
    }
  }

  // 走來走去的那一隻：記住上一格的姿勢，換動作時慢慢轉過去
  class Mover {
    constructor() { this.p = null; this.id = ''; this.st = ''; this.clock = 0; this.ph = 0; this.lastX = null; this.roll = 0; this.info = null; }
    // dog：{ state, state_t, dur, dir, x, y, hx, hy, fx, fy, th }；o：{ S, height, wear, floor }。回傳 null＝圖還沒好
    draw(ctx, dog, dt, o) {
      sync();
      const id = skinNow(), R = loadRig(id);
      if (!face) loadArt(id);
      if (R.left > 0 || R.bad || !face.complete || !face.naturalWidth) return null;
      dt = clamp(dt || 0.016, 0, 0.1);
      this.clock += dt;
      const st = dog.state, t = dog.state_t || 0, dir = dog.dir >= 0 ? 1 : -1, S = o.S || 1;
      const moved = this.lastX == null ? 0 : dog.x - this.lastX;
      this.lastX = dog.x;
      if (Math.abs(moved) < 60 * S) { this.ph += Math.abs(moved) / ((MOVES[st] === 'walk' ? 9.5 : 15) * S); this.roll += moved / S * 6; }
      const mv = st === 'sniff_bone' && Math.abs(moved) > 0.05 ? 'walk' : st;
      const want = poseFor(id, mv, t, this.clock, this.ph, dir, dog.dur);
      if (!this.p || this.id !== id) this.p = Object.assign({}, want);
      else {
        if (this.st !== st) while (this.p.ring > 180) this.p.ring -= 360;   // 花瓣轉完好幾圈，不要倒轉回來
        const k = 1 - Math.exp(-dt * 16), fast = 1 - Math.exp(-dt * 40);
        const quick = st === 'copter' || st === 'shake' || st === 'dig';
        Object.keys(want).forEach(n => { this.p[n] += (want[n] - this.p[n]) * (quick && n !== 'lay' && n !== 'sit' ? fast : n === 'lay' ? k * 0.45 : k); });
      }
      this.id = id; this.st = st;
      const p = this.p;
      p.roll = this.roll;
      const d = SK.BY_ID[id], h = (o.height || 108 * S) * (hasHat(o.wear) ? HAT_K : 1), z = h / STAND;
      const hung = st === 'held' || st === 'fall', solid = !!d.arms;
      // 躺下、翻滾：繞身體中間轉，下緣一直貼著地板；沒有手腳的（金牌、盆栽、壓克力）改成低下來，不倒下
      const spin = st === 'roll' ? 360 * ramp(t, 0, Math.max(0.3, dog.dur || 1.5)) * dir : 0;
      const A = (spin + (solid ? 78 : 16) * p.lay * layDir(d, dir)) * RAD;
      const half = d.hw || 96, mid = 122, low = Math.hypot((Math.cos(A) < 0 ? 144 : mid) * Math.cos(A), half * Math.sin(A)) + (spin ? 14 * Math.abs(Math.sin(2 * A)) : 0);
      const droop = solid ? 0 : p.lay;
      ctx.save();
      let ox, oy, tilt = 0;
      if (hung) {   // 抓著頭頂提起來
        ox = st === 'held' ? dog.hx : dog.fx; oy = st === 'held' ? dog.hy : dog.fy;
        tilt = clamp((dog.th || 0) * 0.8, -1, 1);
        if (st === 'fall' && o.floor) oy = Math.min(oy, o.floor - h * 0.94);
        ctx.translate(ox, oy); ctx.rotate(tilt); ctx.translate(0, h * 0.94);
      } else { ox = dog.x; oy = dog.y; ctx.translate(ox, oy); }
      ctx.scale(z, z);
      ctx.translate(-VW / 2, -GROUND - p.hop);
      if (A) {
        if (solid || spin) { ctx.translate(130, GROUND - low); ctx.rotate(A); ctx.translate(-130, -(GROUND - mid)); } else { ctx.translate(130, GROUND); ctx.rotate(A * 0.5); ctx.translate(-130, -GROUND); }
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      paintPose(ctx, id, droop > 0.01 ? Object.assign({}, p, { sit: p.sit + droop * 0.8 }) : p, this.clock, o.wear);
      ctx.restore();
      // 頭頂、照片中間、範圍（點到、摸頭、對話框用）
      const ph = GROUND - d.c[1], bottom = hung ? oy + h * 0.94 : oy - p.hop * z;
      const lying = solid ? clamp(p.lay, 0, 1) : 0;
      const hy = mix(bottom - ph * z, bottom - half * z, lying), hx = ox + (hung ? 0 : lying * layDir(d, dir) * (ph - mid) * z);
      const w = mix(half + 14, mid + 6, lying) * z, tall = mix(h, half * 2 * z, lying);
      this.info = { id, head: [hx, hy], headTop: [hx, bottom - tall], box: [ox - w, bottom - tall, ox + w, bottom] };
      return this.info;
    }
    hit(x, y, pad) {
      const b = this.info && this.info.box;
      return !!b && x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
    }
  }

  // ── 換造型的選單：10 款都用學生自己的照片和裝飾畫出來 ──
  let picker = null;
  function closePicker() {
    if (!picker) return;
    const i = listeners.indexOf(picker.paint);
    if (i >= 0) listeners.splice(i, 1);
    document.removeEventListener('keydown', picker.onKey);
    picker.box.remove();
    picker = null;
  }
  function openPicker(wear, onPick) {
    closePicker();
    const box = document.createElement('div');
    box.className = 'stn-pick';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', '選立牌的造型');
    box.innerHTML = `<div class="stn-pick-card">
        <div class="stn-pick-top"><div class="stn-pick-title">🎨 選一款立牌造型</div>
          <button type="button" class="btn btn-soft" data-stnclose="1">關閉</button></div>
        <div class="stn-pick-grid">${SK.LIST.map(d => `<button type="button" class="stn-skin" data-stnskin="${d.id}">
          <canvas width="260" height="280" aria-hidden="true"></canvas><span>${d.name}</span></button>`).join('')}</div></div>`;
    document.body.appendChild(box);
    const paint = () => {
      const now = skinNow();
      box.querySelectorAll('[data-stnskin]').forEach(b => {
        const on = b.dataset.stnskin === now;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        const cv = b.querySelector('canvas'), c = cv.getContext('2d');
        c.clearRect(0, 0, cv.width, cv.height);
        draw(c, 130, 270, 258, 0, wear, { skin: b.dataset.stnskin });
      });
    };
    const onKey = ev => { if (ev.key === 'Escape') closePicker(); };
    picker = { box, paint, onKey };
    listeners.push(paint);
    document.addEventListener('keydown', onKey);
    box.addEventListener('click', ev => {
      if (ev.target === box || ev.target.closest('[data-stnclose]')) { closePicker(); return; }
      const b = ev.target.closest('[data-stnskin]');
      if (!b) return;
      const d = SK.BY_ID[b.dataset.stnskin];
      closePicker();
      onPick(d.id, d.name);
    });
    paint();
  }

  // ── 選圖片／拍照 ──
  function fromFile(file, done) {
    if (!file || !/^image\//.test(file.type || 'image/')) { done(false, '這不是圖片檔喔，請選照片或圖片。'); return; }
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        let ok = false;
        try { ok = save(toDataUrl(im, im.naturalWidth, im.naturalHeight)); } catch (e) { ok = false; }
        done(ok, ok ? '' : '圖片存不進去（這台裝置的空間可能不夠）。');
      };
      im.onerror = () => done(false, '這張圖片打不開，換一張試試看。');
      im.src = fr.result;
    };
    fr.onerror = () => done(false, '讀不到這個檔案。');
    fr.readAsDataURL(file);
  }
  function filePicker(capture, done) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    if (capture) inp.setAttribute('capture', 'environment');
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (f) fromFile(f, done);
    });
    inp.click();
  }

  let cam = null;   // { box, video, stream, facing }
  function closeCam() {
    if (!cam) return;
    try { cam.stream && cam.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* 忽略 */ }
    cam.box.remove();
    cam = null;
  }
  function startStream(facing) {
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 960 }, height: { ideal: 1200 } }, audio: false });
  }
  function camera(done) {
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { filePicker(true, done); return; }
    closeCam();
    const box = document.createElement('div');
    box.className = 'stn-cam';
    box.innerHTML = `<div class="stn-cam-card">
        <div class="stn-cam-title">📷 拍一張放進立牌</div>
        <div class="stn-cam-view"><video playsinline muted autoplay></video><div class="stn-cam-frame"></div></div>
        <div class="stn-cam-msg">正在打開相機…（如果跳出「允許使用相機」，請按允許）</div>
        <div class="stn-cam-btns">
          <button type="button" class="btn btn-orange" data-cam="shot" disabled>📸 拍下來</button>
          <button type="button" class="btn btn-soft" data-cam="flip">🔄 換鏡頭</button>
          <button type="button" class="btn btn-soft" data-cam="cancel">取消</button>
        </div></div>`;
    document.body.appendChild(box);
    const video = box.querySelector('video'), msg = box.querySelector('.stn-cam-msg'), shot = box.querySelector('[data-cam="shot"]');
    cam = { box, video, stream: null, facing: 'environment' };
    const open = facing => {
      if (!cam) return;
      try { cam.stream && cam.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* 忽略 */ }
      shot.disabled = true;
      startStream(facing).then(st => {
        if (!cam) { st.getTracks().forEach(t => t.stop()); return; }
        cam.stream = st; cam.facing = facing;
        video.srcObject = st;
        video.classList.toggle('mirror', facing === 'user');
        const ready = () => { shot.disabled = false; msg.textContent = '把臉或要拍的東西放進圓圈裡，按「📸 拍下來」。'; };
        if (video.readyState >= 2) ready(); else video.onloadeddata = ready;
        try { video.play(); } catch (e) { /* 忽略 */ }
      }).catch(() => {
        // 打不開相機（沒有相機、被拒絕）：改用系統的拍照／選圖
        closeCam();
        filePicker(true, done);
      });
    };
    box.addEventListener('click', ev => {
      const b = ev.target.closest('[data-cam]');
      if (!b) return;
      const k = b.dataset.cam;
      if (k === 'cancel') closeCam();
      else if (k === 'flip') open(cam.facing === 'user' ? 'environment' : 'user');
      else if (k === 'shot') {
        const vw = video.videoWidth, vh = video.videoHeight;
        if (!vw || !vh) return;
        let u = '';
        try {
          if (cam.facing === 'user') {   // 前鏡頭畫面是鏡像，存起來也用鏡像（和學生看到的一樣）
            const cv = document.createElement('canvas'); cv.width = vw; cv.height = vh;
            const c = cv.getContext('2d'); c.translate(vw, 0); c.scale(-1, 1); c.drawImage(video, 0, 0);
            u = toDataUrl(cv, vw, vh);
          } else u = toDataUrl(video, vw, vh);
        } catch (e) { u = ''; }
        closeCam();
        const ok = !!u && save(u);
        done(ok, ok ? '' : '照片存不進去（這台裝置的空間可能不夠）。');
      }
    });
    open('environment');
  }

  // v3.165.1：電腦睡醒、顯示卡重開後，先畫好存著的圖會變成空白 → 全部丟掉重做
  function redraw() {
    [baked, rigs].forEach(o => Object.keys(o).forEach(k => delete o[k]));
    fire();
  }

  window.PuppyStandee = {
    redraw,
    canUse: () => { sync(); return !!loadedKey; },   // 有輸入同步碼（雲端登入）才可以
    has: () => { sync(); return !!url; },
    image: () => img,
    draw, Mover, openPicker, closePicker,
    skins: SK.LIST, skin: skinNow, isSkin: id => typeof id === 'string' && !!SK.BY_ID[id],
    setSkinSource(fn) { skinOf = fn; },
    dress(skin, plain, fn) { const was = dressed; dressed = { skin, plain }; try { return fn(); } finally { dressed = was; } },   // v3.119.0 寵物作客
    pick(mode, done) {
      done = done || (() => {});
      if (!this.canUse()) { done(false, '要先在「同步碼」那一頁登入，才能放立牌照片喔！'); return; }
      (mode === 'camera' ? camera : f => filePicker(false, f))(done);
    },
    clear() { save(''); },
    onChange(fn) { listeners.push(fn); },
    _t: { loadArt, loadRig, poseFor, restPose, paintPose, MOVES, bake, wearAnchor, putImg: im => { sync(); img = im; }, toDataUrl, save, fromFile, KEY, closeCam, keyNow, setAccount: fn => { accountOf = fn; loadedKey = null; sync(); } }
  };
})();
