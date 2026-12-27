// 《汪汪小精靈 學習小伙伴》🖼 我的立牌：自己拍照或上傳圖片，放進立牌的相框（v3.53.0）
// 老師 12-09 要求：寵物圖鑑「我的立牌」在框框裡放「拍照」「上傳圖片」兩個按鈕，取代空的相框。
//   ・圖片裁成直的 4:5（320×400）、存成 JPEG，放在這台裝置的 localStorage（puppy_standee_img:雲端帳號）
//   ・不放進存檔：不會跟著搬家碼、雲端同步上傳（照片可能有學生的臉，只留在這台）
//   ・v3.53.1（老師 12-09）：照片只在「有輸入同步碼（雲端登入）」時出現、也只有那時能拍照上傳；
//     每組同步碼各存各的，登出就看不到（老師說不用考慮學生忘記登出）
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

  // 戴帽子時相框縮一點，留位置給帽子（才不會超出畫布）
  const HAT_K = 0.82;
  const hasHat = w => !!(w && w.head && w.head !== 'none');
  // v3.108.1：放了照片的立牌也能戴衣櫃的裝飾。原點＝相框底邊的中間；帽子戴在相框頂、眼鏡在照片中上（臉常在的地方）、圍巾在照片下面
  function wearAnchor(h) {
    const fh = h * 0.9, fw = fh * 0.8, u = fw * 0.45;
    return { hx: 0, top: -fh, u, ex: 0, ey: -fh * 0.6, gap: u * 0.75, nx: 0, ny: -fh * 0.24, dir: 0 };
  }

  // 畫出立牌：木框＋相片＋底座＋衣櫃裝飾。cx＝中心，bottom＝底座最下面，h＝整個立牌高度，wear＝{ head, face, neck }
  function draw(ctx, cx, bottom, h, tilt, wear) {
    sync();
    if (!img) return false;
    if (hasHat(wear)) h *= HAT_K;
    const baseH = h * 0.1, fh = h - baseH, fw = fh * 0.8;
    const pad = Math.max(2, fw * 0.07);
    ctx.save();
    ctx.translate(cx, bottom - baseH);
    if (tilt) ctx.rotate(tilt);
    // 影子
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.ellipse(0, baseH * 0.9, fw * 0.55, baseH * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    // 底座
    ctx.fillStyle = '#b07a45';
    ctx.beginPath();
    ctx.moveTo(-fw * 0.32, 0); ctx.lineTo(fw * 0.32, 0); ctx.lineTo(fw * 0.42, baseH); ctx.lineTo(-fw * 0.42, baseH); ctx.closePath();
    ctx.fill();
    // 木框
    const x = -fw / 2, y = -fh;
    ctx.fillStyle = '#d9a066';
    roundRect(ctx, x, y, fw, fh, fw * 0.08); ctx.fill();
    ctx.lineWidth = Math.max(1.5, fw * 0.025); ctx.strokeStyle = '#8a5a2b'; ctx.stroke();
    // 相片
    ctx.save();
    roundRect(ctx, x + pad, y + pad, fw - pad * 2, fh - pad * 2, fw * 0.04); ctx.clip();
    ctx.drawImage(img, x + pad, y + pad, fw - pad * 2, fh - pad * 2);
    ctx.restore();
    if (wear && window.PuppyWear) window.PuppyWear.draw(ctx, wear, wearAnchor(h));
    ctx.restore();
    return true;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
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
        const ready = () => { shot.disabled = false; msg.textContent = '把要拍的東西放進框框裡，按「📸 拍下來」。'; };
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
    ready: () => { sync(); return !!img; },
    image: () => img,
    draw,
    pick(mode, done) {
      done = done || (() => {});
      if (!this.canUse()) { done(false, '要先在「搬家碼／備份」輸入同步碼登入，才能放立牌照片喔！'); return; }
      (mode === 'camera' ? camera : f => filePicker(false, f))(done);
    },
    clear() { save(''); },
    onChange(fn) { listeners.push(fn); },
    _t: { putImg: im => { sync(); img = im; }, toDataUrl, save, fromFile, KEY, closeCam, keyNow, setAccount: fn => { accountOf = fn; loadedKey = null; sync(); } }
  };
})();
