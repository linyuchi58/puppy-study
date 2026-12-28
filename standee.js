// 《汪汪小精靈 學習小伙伴》🖼 我的立牌：自己拍照或上傳圖片，放進立牌的相框（v3.53.0）
// 老師 12-09 要求：寵物圖鑑「我的立牌」在框框裡放「拍照」「上傳圖片」兩個按鈕，取代空的相框。
//   ・圖片裁成直的 4:5（320×400）、存成 JPEG，放在這台裝置的 localStorage（puppy_standee_img:雲端帳號）
//   ・不放進存檔：不會跟著搬家碼、雲端同步上傳（照片可能有學生的臉，只留在這台）
//   ・v3.53.1（老師 12-09）：照片只在「有輸入同步碼（雲端登入）」時出現、也只有那時能拍照上傳；
//     每組同步碼各存各的，登出就看不到（老師說不用考慮學生忘記登出）
//   ・v3.114.0（老師 12-28）：10 款造型讓學生自己選（standee_skins.js），照片改成圓形或橢圓；沒放照片時圓圈裡是笑臉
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
  const skinNow = () => { const id = skinOf(); return SK.BY_ID[id] ? id : SK.DEFAULT; };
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
  // 把造型和照片（或笑臉）合成一張；圖還沒載好就回傳 null
  function bake(id) {
    const a = loadArt(id);
    if (a.left > 0 || a.bad || !face.complete || !face.naturalWidth) return null;
    const src = img || face;
    if (baked[id] && baked[id].src === src) return baked[id].cv;
    const [cx, cy, rx, ry] = SK.BY_ID[id].c;
    const cv = baked[id] ? baked[id].cv : document.createElement('canvas');
    cv.width = VW * BAKE; cv.height = VH * BAKE;
    const c = cv.getContext('2d');
    c.scale(BAKE, BAKE);
    c.drawImage(a.back, 0, 0, VW, VH);
    c.save();
    const ex = rx + 3, ey = ry + 3;   // 比圓框大一點點，邊邊才不會露出縫
    c.beginPath(); c.ellipse(cx, cy, ex, ey, 0, 0, Math.PI * 2); c.clip();
    const w = Math.max(ex * 2, ey * 2 * 0.8), h = w * 1.25;   // 4:5 的照片剛好蓋滿橢圓，稍微偏上（臉常在的地方）
    const y = Math.min(cy - ey, Math.max(cy + ey - h, cy - h * 0.475));
    c.drawImage(src, cx - w / 2, y, w, h);
    c.restore();
    c.drawImage(a.front, 0, 0, VW, VH);
    baked[id] = { cv, src };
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

  window.PuppyStandee = {
    canUse: () => { sync(); return !!loadedKey; },   // 有輸入同步碼（雲端登入）才可以
    has: () => { sync(); return !!url; },
    image: () => img,
    draw, openPicker, closePicker,
    skins: SK.LIST, skin: skinNow, isSkin: id => typeof id === 'string' && !!SK.BY_ID[id],
    setSkinSource(fn) { skinOf = fn; },
    pick(mode, done) {
      done = done || (() => {});
      if (!this.canUse()) { done(false, '要先在「搬家碼／備份」輸入同步碼登入，才能放立牌照片喔！'); return; }
      (mode === 'camera' ? camera : f => filePicker(false, f))(done);
    },
    clear() { save(''); },
    onChange(fn) { listeners.push(fn); },
    _t: { loadArt, bake, wearAnchor, putImg: im => { sync(); img = im; }, toDataUrl, save, fromFile, KEY, closeCam, keyNow, setAccount: fn => { accountOf = fn; loadedKey = null; sync(); } }
  };
})();
