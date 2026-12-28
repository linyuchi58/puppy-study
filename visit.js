// 《汪汪小精靈 學習小伙伴》🧳 寵物作客（試玩版，還沒放進網站）
// 學生甲秀出 QR Code → 學生乙掃了，甲的寵物就到乙的平板玩 30 秒 → 乙秀出「回家 QR」→ 甲掃回來，寵物說玩了什麼。
//   ・不用網路、不經過伺服器：要用的資料都在 QR 裡。
//   ・QR 只有寵物代號、顏色、造型、裝飾和一組隨機號碼；沒有姓名、座號、同步碼、照片。
//   ・⭐ 送星星（老師 12-29）：每人每天最多送出 1 顆、收下 1 顆，看 star = { n, sent: 日期, got: 日期 }；QR 只有當天有效。
//     沒有伺服器，擋不住「同一個 QR 給好幾個人掃」，但每個人一天還是只能收 1 顆。
//   ・收到的內容一律用名單核對，不認得就不收。
//   ・畫法和動作用 pet_engine.js 的 PuppyStage，所有夥伴都能去作客。
(function () {
  'use strict';
  const W = 640, H = 340, FLOOR = 306, S = 1.35, STAY = 30, DOOR = W - 104, MARK = 'PUPV1';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // 一起玩的項目：[代號, 圖示, 按鈕, 回家時說的話, 帶回來的紀念品]
  const ACTS = [
    ['b', '⚽', '傳皮球', '傳皮球', '⚽ 小皮球'],
    ['s', '🍪', '吃點心', '吃點心', '🍪 一片餅乾'],
    ['d', '🎵', '跳舞', '跳舞', '🎀 舞會彩帶'],
    ['f', '🙌', '擊掌', '擊掌', '🐾 掌印卡'],
    ['r', '💨', '追追跑', '玩追追跑', '🍃 一片葉子']
  ];
  const ACT = Object.fromEntries(ACTS.map(a => [a[0], a]));

  const today = () => { const d = new Date(Date.now() + dayShift * 864e5); return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };
  let dayShift = 0;   // 試玩用：假裝到了明天

  // ── QR 內容 ──
  // list：認得的寵物 { pid: { code, name, variants:[], outfits:{代號:位置} } }；wears：裝飾代號→位置；skins：立牌造型
  // 內容全部用英文和數字：中文會讓 QR 變密，有的讀取程式還會變亂碼。寵物用 code、顏色用「第幾個」（兩者用了就不要改）
  function makeCodec(list, wears, skins) {
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const byCode = {};
    Object.keys(list).forEach(k => { byCode[list[k].code] = k; });
    const pet = p => [list[p.pid].code, Math.max(0, list[p.pid].variants.indexOf(p.variant)), Object.values(p.outfits || {}).join(','),
      ['head', 'face', 'neck'].map(k => (p.wear && p.wear[k] && p.wear[k] !== 'none' ? p.wear[k] : '')).join(','), p.pid === 'standee' ? p.skin || '' : ''];
    function readPet(a) {
      const [code, vi, outs, wr, skin] = a, pid = has(byCode, code) ? byCode[code] : '', d = pid && list[pid];
      if (!d) return null;
      const outfits = {}, wear = { head: 'none', face: 'none', neck: 'none' };
      (outs || '').split(',').forEach(id => { if (has(d.outfits, id)) outfits[d.outfits[id]] = id; });
      (wr || '').split(',').forEach(id => { if (has(wears, id)) wear[wears[id]] = id; });
      return { pid, variant: d.variants[+vi] || d.variants[0] || '', outfits, wear, skin: skins.includes(skin) ? skin : (skins[0] || '') };
    }
    return {
      go: (id, p, star) => [MARK, 'G', id, today(), star ? 1 : 0].concat(pet(p)).join('|'),
      // star：1＝星星收下了，0＝沒收（今天已經收過，或沒有送）
      home: (id, host, acts, star) => [MARK, 'H', id, today(), star ? 1 : 0, list[host.pid].code, acts].join('|'),
      read(text) {
        const a = String(text || '').split('|');
        if (String(text).length > 400 || a[0] !== MARK || !/^[a-z0-9]{6}$/.test(a[2] || '')) return null;
        const old = a[3] !== today();
        if (a[1] === 'G' && a.length === 10) { const p = readPet(a.slice(5)); return p && { kind: 'go', id: a[2], old, star: a[4] === '1', pet: p }; }
        if (a[1] === 'H' && a.length === 7 && has(byCode, a[5])) return { kind: 'home', id: a[2], star: a[4] === '1', host: byCode[a[5]], acts: [...new Set(a[6])].filter(c => ACT[c]).join('') };
        return null;
      }
    };
  }
  function newId() {
    const b = new Uint8Array(6);
    crypto.getRandomValues(b);
    return [...b].map(x => (x % 36).toString(36)).join('');
  }
  function qrSvg(text) {
    const q = window.qrcode(0, 'M');   // M：螢幕反光、有點模糊也讀得到
    q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  }

  // ── 房間（背景只畫一次）──
  const ROOMS = {
    green: { wall: '#cfeedd', wall2: '#bfe5d0', floor: '#e9c79a', line: '#d3ab78', rug: '#f59a5b', rug2: '#ffd1a6', door: '#b8703a' },
    blue: { wall: '#cfe6fa', wall2: '#bedaf3', floor: '#e6cfa8', line: '#ceb185', rug: '#7a6bd1', rug2: '#cfc7f4', door: '#3d8fd6' }
  };
  function room(c, k) {
    const r = ROOMS[k];
    c.fillStyle = r.wall; c.fillRect(0, 0, W, H);
    c.fillStyle = r.wall2; for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 32, 238);
    c.fillStyle = r.floor; c.fillRect(0, 238, W, H - 238);
    c.strokeStyle = r.line; c.lineWidth = 2;
    [262, 292, 324].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); });
    c.fillStyle = '#fff'; c.fillRect(0, 230, W, 9);
    // 窗戶
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(64, 34, 150, 116, 10); c.fill();
    const g = c.createLinearGradient(0, 42, 0, 142); g.addColorStop(0, '#7cc6f5'); g.addColorStop(1, '#dff3ff');
    c.fillStyle = g; c.fillRect(73, 43, 132, 98);
    c.fillStyle = '#7ccf8f'; c.beginPath(); c.ellipse(110, 146, 60, 26, 0, Math.PI, TAU); c.ellipse(180, 146, 42, 34, 0, Math.PI, TAU); c.save(); c.clip(); c.fillRect(73, 43, 132, 98); c.restore();
    c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(178, 66, 12, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.fillRect(136, 43, 6, 98); c.fillRect(73, 89, 132, 6);
    // 畫
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(292, 52, 92, 72, 6); c.fill();
    c.fillStyle = r.rug2; c.fillRect(300, 60, 76, 56);
    c.fillStyle = r.rug; c.beginPath(); c.arc(338, 94, 13, 0, TAU); [[-16, -12], [-6, -20], [6, -20], [16, -12]].forEach(([x, y]) => { c.moveTo(344 + x, 94 + y); c.arc(338 + x, 94 + y, 6, 0, TAU); }); c.fill();
    // 地毯
    c.fillStyle = r.rug; c.beginPath(); c.ellipse(268, 300, 218, 28, 0, 0, TAU); c.fill();
    c.fillStyle = r.rug2; c.beginPath(); c.ellipse(268, 300, 192, 21, 0, 0, TAU); c.fill();
  }
  function door(c, k, open) {
    const r = ROOMS[k], x = DOOR - 50, y = 66, w = 100, h = 172;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 9, y - 9, w + 18, h + 9, [12, 12, 0, 0]); c.fill();
    c.fillStyle = '#ffe9a8'; c.fillRect(x, y, w, h);
    c.fillStyle = '#9ed7a5'; c.fillRect(x, y + 120, w, h - 120);
    const dw = w * (1 - 0.8 * open);
    c.fillStyle = r.door; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dw, y - 6 * open); c.lineTo(x + dw, y + h + 8 * open); c.lineTo(x, y + h); c.fill();
    if (open < 0.5) {
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x + 16, y + 18, dw - 32, 54, 6); c.roundRect(x + 16, y + 88, dw - 32, 62, 6); c.fill();
      c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(x + dw - 12, y + 92, 6, 0, TAU); c.fill();
    }
  }

  // ── 舞台：房間裡的 1～2 隻寵物 ──
  class Stage {
    constructor(cv, roomKey) {
      this.cv = cv; this.k = roomKey; this.ctx = cv.getContext('2d');
      const d = clamp(window.devicePixelRatio || 1, 1, 2);
      cv.width = W * d; cv.height = H * d; this.d = d;
      this.bg = document.createElement('canvas'); this.bg.width = cv.width; this.bg.height = cv.height;
      const b = this.bg.getContext('2d'); b.scale(d, d); room(b, roomKey);
      this.tmp = document.createElement('canvas'); this.tmp.width = cv.width; this.tmp.height = cv.height;
      this.open = 0; this.wantOpen = 0; this.host = null; this.guest = null; this.fx = []; this.ball = null; this.bowl = null; this.glow = 0; this.timers = []; this.t = 0;
    }
    pet(look, x, dir) {
      const p = { look, w: window.PuppyStage.newPet(W, H, FLOOR, S, x), alpha: 1, want: 1, say: '', sayT: 0 };
      p.w.dog.dir = dir;
      return p;
    }
    after(sec, fn) { this.timers.push([this.t + sec, fn]); }
    clear() { this.timers = []; this.ball = null; this.bowl = null; this.glow = 0; [this.host, this.guest].forEach(p => { if (p) p.w.bowl = null; }); }
    act(p, name, dur) { if (p) window.PuppyStage.act(p.w, name, dur); }
    go(p, x, run) { if (!p) return; this.act(p, run ? 'run' : 'walk', 8); p.w.dog.target = x; }
    face(p, x) { if (p) p.w.dog.dir = x >= p.w.dog.x ? 1 : -1; }
    say(p, text, sec = 2.6) { if (p) { p.say = text; p.sayT = sec; } }
    pop(ch, x, y, n = 1) { for (let i = 0; i < n; i++) this.fx.push({ ch, x: x + (Math.random() - 0.5) * 40 * (n > 1), y, vx: (Math.random() - 0.5) * 50, vy: -60 - Math.random() * 50, life: 1.3 }); }
    top(p) { const d = p.w.dog, q = d.qqTop; return q ? [q[0], q[1]] : [d.rendered.head[0], d.rendered.head[1] - 30 * S]; }
    step(dt) {
      this.t += dt;
      const due = this.timers.filter(x => x[0] <= this.t);
      this.timers = this.timers.filter(x => x[0] > this.t);
      due.forEach(x => x[1]());
      this.open += (this.wantOpen - this.open) * Math.min(1, dt * 7);
      [this.host, this.guest].forEach((p, i) => {
        if (!p) return;
        const o = i ? this.host : this.guest;
        p.w.mouse = o ? { x: o.w.dog.x, y: FLOOR - 60 * S } : { x: W / 2, y: FLOOR - 60 };   // 兩隻互相看
        window.PuppyStage.step(p.w, dt);
        p.alpha += clamp(p.want - p.alpha, -dt * 2.5, dt * 2.5);
        p.sayT = Math.max(0, p.sayT - dt);
        p.w.particles.forEach(q => { q.x += q.vx * dt * 60; q.y += q.vy * dt * 60; q.life -= dt; });
        p.w.particles = p.w.particles.filter(q => q.life > 0);
      });
      this.fx.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; });
      this.fx = this.fx.filter(q => q.life > 0);
      const b = this.ball;
      if (b && b.t < b.dur) { b.t = Math.min(b.dur, b.t + dt); if (b.t >= b.dur) b.done(); }
    }
    draw() {
      const c = this.ctx, d = this.d;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
      c.drawImage(this.bg, 0, 0);
      c.setTransform(d, 0, 0, d, 0, 0);
      door(c, this.k, this.open);
      if (this.glow > 0) {
        const cols = ['#ff7eb6', '#ffd84d', '#6fd3ff'];
        cols.forEach((col, i) => { c.fillStyle = col; c.globalAlpha = 0.2; const x = 270 + Math.sin(this.t * 2 + i * 2.1) * 130; c.beginPath(); c.moveTo(150 + i * 120, 0); c.lineTo(x - 70, FLOOR + 12); c.lineTo(x + 70, FLOOR + 12); c.fill(); });
        c.globalAlpha = 1;
      }
      [this.host, this.guest].forEach(p => {
        if (!p || p.alpha <= 0.01) return;
        if (p.alpha >= 0.99) { this.one(c, p); return; }
        const t = this.tmp.getContext('2d');
        t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.tmp.width, this.tmp.height); t.setTransform(d, 0, 0, d, 0, 0);
        this.one(t, p);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = p.alpha; c.drawImage(this.tmp, 0, 0); c.restore();
      });
      if (this.bowl) {
        const x = this.bowl.x, f = Math.max(0, ...[this.host, this.guest].map(p => (p && p.w.bowl ? p.w.bowl.food : 0)));
        c.fillStyle = '#b5793f'; c.beginPath(); c.ellipse(x, FLOOR - 15, 27, 13 * f + 0.1, 0, Math.PI, TAU); c.fill();
        c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(x - 36, FLOOR - 17); c.lineTo(x + 36, FLOOR - 17); c.lineTo(x + 27, FLOOR + 5); c.lineTo(x - 27, FLOOR + 5); c.fill();
      }
      const b = this.ball;
      if (b) {
        const k = b.t / b.dur, x = b.a + (b.b - b.a) * k, y = FLOOR - 50 - Math.sin(k * Math.PI) * 105;
        c.fillStyle = 'rgba(40,30,20,.16)'; c.beginPath(); c.ellipse(x, FLOOR + 2, 13, 4, 0, 0, TAU); c.fill();
        c.save(); c.translate(x, y); c.rotate(this.t * 7);
        c.fillStyle = '#ff5252'; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 16, -0.35, 0.35); c.arc(0, 0, 16, Math.PI - 0.35, Math.PI + 0.35); c.fill(); c.restore();
      }
      const FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif';
      const em = (ch, x, y, a, sz) => { c.globalAlpha = clamp(a, 0, 1); c.font = `${sz}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a3b32'; c.fillText(ch, x, y); c.globalAlpha = 1; };
      [this.host, this.guest].forEach(p => p && p.w.particles.forEach(q => em({ heart: '❤️', note: '🎵', zzz: '💤' }[q.kind] || '✨', q.x, q.y, q.life / q.maxLife, 22)));
      // 對話框：兩隻都在說話時一高一低，不會疊在一起
      const talk = [this.host, this.guest].filter(p => p && p.sayT > 0 && p.alpha > 0.5);
      talk.forEach((p, i) => {
        const [x0, y0] = this.top(p);
        c.font = 'bold 19px "Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif';
        const w = c.measureText(p.say).width + 30, x = clamp(x0, w / 2 + 8, W - w / 2 - 8), y = clamp(y0 - 32, 28 + (talk.length > 1 && i ? 44 : 0), 250);
        c.fillStyle = '#fffdf8'; c.strokeStyle = p === this.host ? '#2fa86b' : '#f0883e'; c.lineWidth = 3;
        c.beginPath(); c.roundRect(x - w / 2, y - 19, w, 38, 16); c.fill(); c.stroke();
        c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.say, x, y + 1);
      });
      this.fx.forEach(q => em(q.ch, q.x, q.y, q.life / 1.3, 28));
    }
    // 同一套 3D、立牌程式畫兩隻：畫之前換上這一隻的顏色、造型，畫完換回來
    one(c, p) {
      const old = window.PUPPY_3D, l = p.look;
      if (old) window.PUPPY_3D = Object.assign({}, old, { look: () => ({ variant: l.variant, outfits: l.outfits || {} }) });
      Stage.skin = l.skin;
      try { window.PuppyStage.draw(p.w, c, l.pid, l.wear); } finally { window.PUPPY_3D = old; }
    }
  }

  // ── 作客 30 秒的流程 ──
  class Party {
    constructor(st, guestLook, nameOf, gift, onEnd) {   // gift：'' 沒有、'ok' 收下星星、'full' 今天已經收過
      Object.assign(this, { st, onEnd, left: STAY, done: [], queue: [], busy: true, over: false });
      const g = st.guest = st.pet(guestLook, DOOR, -1), h = st.host;
      this.A = 180; this.B = 384;   // 兩隻平常站的位置
      g.alpha = 0; g.want = 0;
      st.clear(); st.wantOpen = 1;
      window.PuppyStage.tone('pop');
      st.act(h, 'idle', 99); st.face(h, W); st.say(h, '叮咚！有客人！', 1.8);
      st.after(0.7, () => { g.want = 1; });
      st.after(1.2, () => { st.go(g, this.B, false); st.say(g, `我是${nameOf(guestLook.pid)}，來玩囉！`, 2.6); });
      st.after(1.9, () => { st.go(h, this.A, true); });
      st.after(3.6, () => { st.wantOpen = 0; this.look(); st.act(h, 'happy', 1.6); st.act(g, 'happy', 1.6); st.pop('❤️', 280, 170, 3); window.PuppyStage.tone('yip'); });
      if (gift) st.after(4.8, () => { st.say(g, '這顆星星送給你！', 1.9); st.pop('⭐', 280, 190, gift === 'ok' ? 3 : 1); window.PuppyStage.tone('pop'); });
      if (gift) st.after(6.6, () => { st.say(h, gift === 'ok' ? '謝謝你！' : '今天收過了，心意收到！', 1.8); st.act(h, 'happy', 1.6); });
      st.after(gift ? 8.2 : 5.0, () => { this.busy = false; });
    }
    look() { const s = this.st; s.face(s.host, 280); s.face(s.guest, 0); s.host.w.dog.dir = 1; s.guest.w.dog.dir = -1; }
    want(code) { if (!this.over && ACT[code] && this.queue.length < 2) { this.queue.push(code); return true; } return false; }
    step(dt) {
      if (this.over) return;
      this.left = Math.max(0, this.left - dt);
      if (!this.bye && this.left <= 4.6) { this.leave(); return; }
      if (this.left <= 0) { this.over = true; this.st.guest = null; this.st.wantOpen = 0; this.onEnd(this.done.join('')); return; }
      if (this.busy || this.bye || this.left < 9) {   // 剩不到一個遊戲的時間就聊聊天，不要玩到一半走掉
        if (!this.busy && !this.bye && !this.chat) { this.chat = true; this.look(); this.st.say(this.st.host, '今天好開心！', 2.2); this.st.act(this.st.host, 'happy', 2.4); this.st.act(this.st.guest, 'happy', 2.4); }
        return;
      }
      // 沒有按按鈕就自己挑還沒玩過的
      const code = this.queue.shift() || ACTS.map(a => a[0]).filter(c => !this.done.includes(c))[0] || 'd';
      this.play(code);
    }
    play(code) {
      const s = this.st, h = s.host, g = s.guest, A = this.A, B = this.B;
      this.busy = true; this.now = code;
      const T = window.PuppyStage.tone;
      const end = sec => s.after(sec, () => { s.clear(); if (!this.done.includes(code)) this.done.push(code); this.now = ''; s.go(h, A, true); s.go(g, B, true); s.after(0.55, () => { this.look(); this.busy = false; }); });
      this.look();
      if (code === 'b') {
        s.go(h, 120, true); s.go(g, 440, true); s.say(h, '接住喔！', 1.4);
        const toss = n => {
          this.look();
          const right = n % 2 === 0, from = right ? h : g, to = right ? g : h;
          s.act(from, 'play_paws', 0.6); T('boing');
          const fx = from.w.dog.x, tx = to.w.dog.x, off = 46;
          s.ball = { a: fx + (right ? off : -off), b: tx + (right ? -off : off), t: 0, dur: 0.9, done: () => { s.act(to, 'happy', 0.5); T('pop'); if (n < 3) s.after(0.12, () => toss(n + 1)); else { s.pop('✨', tx, 190, 3); s.say(to, '接到了！', 1.2); } } };
        };
        s.after(0.9, () => toss(0)); end(5.6);
      } else if (code === 's') {
        const m = (A + B) / 2;
        s.bowl = { x: m }; T('pop'); s.say(h, '請你吃點心！', 1.6);
        s.go(h, m - 92, false); s.go(g, m + 92, false);
        s.after(0.7, () => { [h, g].forEach(p => { p.w.bowl = { kind: 'bowl', x: m, food: 1 }; }); this.look(); s.act(h, 'eat', 9); s.act(g, 'eat', 9); });
        s.after(3.4, () => s.say(g, '好好吃！', 1.4)); end(5.2);
      } else if (code === 'd') {
        s.glow = 1; s.act(h, 'dance', 4.6); s.act(g, 'dance', 4.6); s.say(g, '一起跳舞！', 1.6);
        for (let i = 0; i < 8; i++) s.after(0.3 + i * 0.5, () => { s.pop(i % 2 ? '🎵' : '🎶', i % 2 ? A : B, 150); T(i % 2 ? 'pop' : 'yip'); });
        end(4.8);
      } else if (code === 'f') {
        const m = (A + B) / 2, k = 68;
        s.go(h, m - k, false); s.go(g, m + k, false);
        [1.0, 2.0, 3.0].forEach((t, i) => s.after(t, () => { this.look(); s.act(h, 'paw', 0.8); s.act(g, 'paw', 0.8); s.after(0.35, () => { s.pop('💥', m, 200); s.pop('✨', m, 190, 3); T('pop'); }); s.say(i % 2 ? g : h, ['一！', '二！', '三！啪！'][i], 0.8); }));
        end(4.2);
      } else if (code === 'r') {
        s.say(g, '來追我呀！', 1.4);
        s.go(g, 520, true); s.after(0.3, () => s.go(h, 400, true));
        s.after(1.4, () => { s.go(g, 100, true); s.after(0.35, () => s.go(h, 220, true)); });
        s.after(3.0, () => { this.look(); s.say(h, '換你追我！', 1.2); s.go(h, 510, true); s.after(0.3, () => s.go(g, 380, true)); });
        end(4.6);
      }
    }
    leave() {
      const s = this.st;
      this.bye = true; s.clear(); s.wantOpen = 1; s.act(s.host, 'idle', 99);
      s.go(s.host, 330, false); s.go(s.guest, DOOR, false); s.say(s.guest, '我要回家了，謝謝你！', 2.4);
      s.after(2.5, () => { s.face(s.host, W); s.face(s.guest, 0); s.act(s.host, 'paw', 2); s.act(s.guest, 'paw', 1.2); s.say(s.host, '再見！下次再來！', 1.9); s.pop('👋', 420, 180, 2); });
      s.after(3.9, () => { if (s.guest) s.guest.want = 0; });
    }
  }

  // ── 一台平板的畫面 ──
  // o：{ codec, room, pet, nameOf(pid), scan()→Promise<文字|null>, onDepart }；換寵物用 setPet
  class App {
    constructor(el, o) {
      this.el = el; this.o = o;
      el.classList.add('vz');
      el.innerHTML = `<div class="vz-top"><b class="vz-title"></b><span class="vz-clock" hidden></span><span class="vz-star"></span></div>
        <div class="vz-stage"><canvas role="img" aria-label="寵物的房間"></canvas><div class="vz-note" hidden></div></div>
        <div class="vz-panel" aria-live="polite"></div>`;
      this.$ = q => el.querySelector(q);
      this.st = new Stage(this.$('canvas'), o.room);
      this.panel = this.$('.vz-panel');
      this.panel.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b && !b.disabled) this.click(b.dataset.v); });
      this.star = o.star;
      this.setPet(o.pet); this.stars();
    }
    stars() { this.$('.vz-star').textContent = '⭐ ' + this.star.n; if (this.o.onStar) this.o.onStar(this.star); }
    canGive() { return this.star.sent !== today(); }
    setPet(p) { this.my = p; this.st.clear(); this.st.fx = []; this.st.guest = null; this.party = null; this.trip = null; this.st.host = this.st.pet(p, 268, 1); this.home('想去同學的平板玩嗎？'); }
    name() { return this.o.nameOf(this.my.pid); }
    head(title) { this.$('.vz-title').textContent = title; }
    note(html) { const n = this.$('.vz-note'); n.hidden = !html; n.innerHTML = html || ''; }
    home(line) {
      this.mode = 'home'; this.head(`${this.name()}的家`); this.note(''); this.qr = '';
      this.$('.vz-clock').hidden = true;
      this.st.wantOpen = 0;
      if (line) this.st.say(this.st.host, line, 4);
      this.panel.innerHTML = `<div class="vz-row"><button type="button" class="vz-b go" data-v="send">🧳 送牠去作客</button><button type="button" class="vz-b in" data-v="scan">📷 掃同學的 QR Code</button></div><p class="vz-msg"></p>`;
    }
    show() { const r = this.el.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) this.el.scrollIntoView({ block: r.height > innerHeight ? 'end' : 'nearest', behavior: 'smooth' }); }
    msg(t) { const m = this.$('.vz-msg'); if (m) m.textContent = t; }
    async click(v) {
      if (v === 'send') this.send();
      else if (v === 'cancel') { this.trip = null; this.home('那下次再去！'); } else if (v === 'left') this.depart();
      else if (v === 'gift') this.gift();
      else if (v === 'scan') {
        if (this.scanning) return;
        this.scanning = true; this.msg('讀取中…');
        let t = null;
        try { t = await this.o.scan(this); } catch (e) { t = null; }
        this.scanning = false;
        if (t !== undefined) this.got(t); else this.msg('');
      } else if (v === 'back') this.back(null);
      else if (v === 'finish') this.home('好好玩！下次換我去！');
      else if (v.startsWith('a:') && this.party) { if (this.party.want(v.slice(2))) this.buttons(); }
    }
    send() {
      this.mode = 'send'; this.trip = { id: newId(), star: false };
      this.qr = this.o.codec.go(this.trip.id, this.my, false);
      this.head('請同學掃這個 QR Code'); this.st.act(this.st.host, 'happy', 3); this.st.say(this.st.host, '行李收好了，出發！', 3);
      this.panel.innerHTML = `<div class="vz-qrbox"><div class="vz-qr">${qrSvg(this.qr)}</div><div class="vz-side"><button type="button" class="vz-b gift" data-v="gift" aria-pressed="false"${this.canGive() ? '' : ' disabled'}>${this.canGive() ? '⭐ 順便送一顆星星' : '⭐ 今天已經送過了'}</button><p>同學的平板出現「${esc(this.name())}」以後，按這裡：</p><button type="button" class="vz-b go" data-v="left">牠過去了！</button><button type="button" class="vz-b soft" data-v="cancel">先不去</button></div></div>`;
      this.show();
    }
    gift() {   // 要不要帶星星去：QR 跟著換
      if (this.mode !== 'send' || !this.canGive()) return;
      this.trip.star = !this.trip.star;
      this.qr = this.o.codec.go(this.trip.id, this.my, this.trip.star);
      this.$('.vz-qr').innerHTML = qrSvg(this.qr);
      const b = this.panel.querySelector('[data-v=gift]');
      b.setAttribute('aria-pressed', this.trip.star); b.textContent = this.trip.star ? '⭐ 帶著一顆星星' : '⭐ 順便送一顆星星';
    }
    depart() {   // 甲：寵物出門
      if (this.mode !== 'send') return;
      const s = this.st;
      if (this.trip.star) { this.star.sent = today(); this.stars(); }   // 出門就算送了；對方今天已經收過的話，回家時還可以再送
      this.mode = 'away'; this.trip.until = Date.now() + STAY * 1000; this.qr = '';
      this.head(`${this.name()}去作客了`); s.wantOpen = 1; s.clear();
      s.go(s.host, DOOR, true); s.say(s.host, '我出門囉！', 1.6);
      const p = s.host;
      s.after(1.8, () => { p.want = 0; }); s.after(2.5, () => { s.wantOpen = 0; if (this.mode === 'away') this.note(`<b>${esc(this.name())}不在家</b><span>去同學的平板玩，等一下就回來</span>`); });
      this.panel.innerHTML = `<div class="vz-row"><button type="button" class="vz-b go" data-v="scan">📷 掃「回家 QR Code」接牠回來</button><button type="button" class="vz-b soft" data-v="back" disabled>直接叫牠回家</button></div><p class="vz-msg">同學那邊玩完，會出現回家的 QR Code。</p>`;
    }
    got(text) {
      const r = text && this.o.codec.read(text);
      if (!text) return this.msg('沒有讀到 QR Code，靠近一點、拿穩再拍一次。');
      if (!r) return this.msg('這不是寵物作客的 QR Code。');
      if (r.old && r.kind === 'go') return this.msg('這是以前的 QR Code，請同學重新開一個。');
      if (r.kind === 'home') {
        if (this.mode !== 'away') return this.msg('你的寵物在家裡，不用接喔。');
        if (r.id !== this.trip.id) return this.msg('這是別人家寵物的回家 QR Code，不是你的。');
        return this.back(r);
      }
      if (this.mode === 'away') return this.msg('這是作客的 QR Code，要掃「回家」的那一個。');
      if (this.mode !== 'home') return undefined;
      if (this.o.onArrive) this.o.onArrive();
      return this.welcome(r);
    }
    welcome(r) {   // 乙：客人來了
      this.mode = 'party'; this.note('');
      const gn = this.o.nameOf(r.pet.pid);
      this.head(`${gn}來玩了！`); this.$('.vz-clock').hidden = false;
      const gift = !r.star ? '' : this.star.got === today() ? 'full' : 'ok';
      if (gift === 'ok') { this.star.got = today(); this.star.n++; this.stars(); }
      this.party = new Party(this.st, r.pet, this.o.nameOf, gift, acts => {
        this.party = null; this.mode = 'bye'; this.$('.vz-clock').hidden = true;
        this.qr = this.o.codec.home(r.id, this.my, acts, gift === 'ok');
        this.head(`請同學掃這個，接${gn}回家`);
        this.panel.innerHTML = `<div class="vz-qrbox"><div class="vz-qr home">${qrSvg(this.qr)}</div><div class="vz-side"><p>這是${esc(gn)}的<b>回家 QR Code</b>。同學掃好以後按：</p><button type="button" class="vz-b in" data-v="finish">完成</button></div></div>`;
        this.show();
      });
      this.panel.innerHTML = `<div class="vz-acts">${ACTS.map(a => `<button type="button" class="vz-b act" data-v="a:${a[0]}"><span aria-hidden="true">${a[1]}</span>${a[2]}</button>`).join('')}</div><p class="vz-msg">點一下，選牠們接下來玩什麼。</p>`;
    }
    buttons() {
      const p = this.party; if (!p) return;
      const key = p.now + '/' + p.queue.join('') + '/' + p.done.join('') + (p.bye || p.left < 9 ? 'x' : '');
      if (key === this.key) return;
      this.key = key;
      this.panel.querySelectorAll('.act').forEach(b => {
        const c = b.dataset.v.slice(2);
        b.classList.toggle('now', p.now === c); b.classList.toggle('next', p.queue.includes(c)); b.classList.toggle('did', p.done.includes(c));
        b.disabled = !!p.bye || p.left < 9;
      });
      this.msg(p.bye || p.left < 9 ? '時間快到了，要說再見囉！' : p.queue.length ? `接下來：${p.queue.map(c => ACT[c][2]).join('、')}` : '點一下，選牠們接下來玩什麼。');
    }
    back(r) {   // 甲：寵物回家
      const s = this.st, p = s.host;
      this.mode = 'home'; this.note(''); s.clear(); s.wantOpen = 1;
      p.w.dog.x = DOOR; p.w.dog.dir = -1; p.alpha = 0; p.want = 1;
      s.after(0.5, () => { s.go(p, 268, true); s.say(p, '我回來了！', 1.8); window.PuppyStage.tone('yip'); });
      const acts = r ? [...r.acts] : [];
      s.after(2.2, () => {
        s.wantOpen = 0; s.act(p, 'happy', 3); s.pop('❤️', p.w.dog.x, 170, 4);
        s.say(p, acts.length ? `送你${ACT[acts[acts.length - 1]][4].replace(/^\S+ /, '')}！` : '還是家裡最舒服！', 3.5);
        if (acts.length) s.pop(ACT[acts[acts.length - 1]][1], p.w.dog.x, 150, 2);
      });
      const gave = this.trip.star;
      if (gave && r && !r.star) { this.star.sent = ''; this.stars(); }
      this.home('');
      this.trip = null;
      s.wantOpen = 1;
      if (r) {
        const d = document.createElement('div');
        d.className = 'vz-diary';
        d.innerHTML = `<b>作客日記</b><span>我去跟<b>${esc(this.o.nameOf(r.host))}</b>玩${acts.length ? '，我們一起' + esc(acts.map(c => ACT[c][3]).join('、')) : ''}。</span>${acts.length ? `<span>帶回來的紀念品：${esc(ACT[acts[acts.length - 1]][4])}</span>` : ''}${gave ? `<span>${r.star ? '⭐ 你送的星星，同學收下了！' : '⭐ 同學今天已經收過星星了，你今天還可以送給別人。'}</span>` : ''}`;
        this.panel.prepend(d);
      }
    }
    tick(dt) {
      if (this.party) {
        this.party.step(dt);
        if (this.party) { this.$('.vz-clock').textContent = `還有 ${Math.ceil(this.party.left)} 秒`; this.buttons(); }
      }
      if (this.mode === 'away') {
        const left = Math.ceil((this.trip.until - Date.now()) / 1000), b = this.panel.querySelector('[data-v=back]');
        this.$('.vz-clock').hidden = left <= 0; this.$('.vz-clock').textContent = `還有 ${left} 秒`;
        if (b && left <= 0) b.disabled = false;   // 同學的平板關掉了也接得回來，寵物不會不見
      }
      this.st.step(dt); this.st.draw();
    }
  }

  window.PuppyVisit = { App, Stage, Party, makeCodec, qrSvg, ACTS, STAY, today, nextDay() { dayShift++; } };
})();
