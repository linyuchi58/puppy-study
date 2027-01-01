// 《汪汪小精靈 學習小伙伴》🎡 來去遊樂場（v3.166.0，老師 2027-01-01）
// 從「寵物作客」第一個畫面進來（visit.js 的 data-v="fair"），按了才下載這個檔。純粹好玩：不給星星、不算作客的時間，每天 TICKETS 張票。
// 一定有伴：預設和汪汪一起去，也可以換成自己的其他夥伴，或今天來作客過的同學寵物（state.fair.pals，只有寵物的樣子，沒有名字和照片）。
// 三種設施：🎢 雲霄飛車（按「舉手尖叫」）、🏴‍☠️ 海盜船（按「再高一點」，最後可以翻一圈）、🚗 碰碰車（按住哪裡就開去哪裡，方向鍵也可以）。
// 每次隨機出現搞笑事件（GAGS），看過的收進「搞笑圖鑑」；每種設施有 1 個要努力才看得到的。
// 音樂、音效全部用 Web Audio 當場合成，沒有音檔。閃光都是慢慢亮、慢慢暗，而且每秒不超過 1 次（避免光敏感的孩子不舒服）。
// 紀錄 state.fair = { d: 日期, n: 今天用掉幾張票, g: { 事件代號: 1 }, pals: [{ d, look }] }
(function () {
  'use strict';
  const W = 960, H = 540, TAU = Math.PI * 2, SIN = Math.sin, COS = Math.cos, TICKETS = 5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1), rnd = (a, b) => a + Math.random() * (b - a);
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, any = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif', TEXT = '"Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif';
  const today = () => { const d = new Date(); return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };
  const em = (c, ch, x, y, sz, a, rot) => { c.save(); c.globalAlpha *= clamp(a == null ? 1 : a, 0, 1); c.translate(x, y); if (rot) c.rotate(rot); c.font = `${sz}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a3b32'; c.fillText(ch, 0, 0); c.restore(); };
  const word = (c, t, x, y, sz, col, rot, edge) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.font = `900 ${sz}px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = sz / 4; c.lineJoin = 'round'; c.strokeStyle = edge || '#fff'; c.strokeText(t, 0, 0); c.fillStyle = col || '#4a3b32'; c.fillText(t, 0, 0); c.restore(); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const grad = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };

  // ════════ 🔊 聲音：音樂＋音效 ════════
  const HZ = n => 440 * Math.pow(2, (n - 69) / 12);
  // 每首 2 小節 × 16 格：k 大鼓、s 小鼓、h 鈸、b 低音、l 主旋律、p 和弦（數字＝MIDI 音高，0＝休息）
  const SONG = {
    lobby: { bpm: 132, lead: 'triangle', k: 'x...x...x...x...', s: '..x...x...x...x.', h: '................', b: [48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 48, 0, 0, 0, 55, 0, 0, 0, 43, 0, 0, 0], l: [76, 0, 79, 76, 84, 0, 83, 84, 79, 0, 76, 79, 72, 0, 0, 0, 77, 0, 81, 77, 84, 0, 81, 84, 83, 0, 79, 74, 79, 0, 0, 0] },
    climb: { bpm: 92, lead: 'sine', k: 'x.......x.......', s: '................', h: '..x...x...x...x.', b: [36, 0, 0, 0, 36, 0, 0, 0, 37, 0, 0, 0, 37, 0, 0, 0, 38, 0, 0, 0, 38, 0, 0, 0, 39, 0, 0, 0, 39, 0, 39, 39], l: [0, 0, 60, 0, 0, 0, 63, 0, 0, 0, 61, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0, 65, 0, 0, 0, 63, 0, 66, 0, 67, 68] },
    coaster: { bpm: 156, lead: 'sawtooth', k: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', b: [33, 0, 33, 33, 0, 33, 45, 33, 33, 0, 33, 33, 0, 45, 33, 43, 29, 0, 29, 29, 0, 29, 41, 29, 31, 0, 31, 31, 0, 43, 31, 32], l: [69, 0, 0, 72, 0, 0, 76, 0, 81, 0, 79, 0, 76, 0, 72, 0, 77, 0, 0, 81, 0, 0, 77, 0, 79, 0, 83, 0, 79, 0, 74, 76], p: [[57, 60, 64], [53, 57, 60, 1]] },
    pirate: { bpm: 138, lead: 'square', k: 'x..x..x.x..x..x.', s: '......x.......x.', h: 'x.x.x.x.x.x.x.x.', b: [38, 0, 0, 38, 0, 0, 45, 0, 38, 0, 0, 38, 0, 0, 41, 0, 36, 0, 0, 36, 0, 0, 43, 0, 33, 0, 0, 33, 0, 0, 37, 0], l: [74, 0, 0, 69, 0, 74, 77, 0, 76, 0, 74, 0, 72, 0, 69, 0, 72, 0, 0, 67, 0, 72, 76, 0, 73, 0, 76, 0, 81, 0, 79, 0], p: [[50, 53, 57], [48, 52, 55]] },
    bumper: { bpm: 144, lead: 'square', k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', b: [40, 0, 40, 0, 43, 40, 0, 45, 0, 40, 46, 45, 43, 0, 40, 38, 45, 0, 45, 0, 48, 45, 0, 50, 47, 0, 47, 50, 45, 43, 42, 41], l: [76, 79, 0, 76, 0, 82, 81, 79, 0, 76, 0, 79, 76, 74, 76, 0, 81, 84, 0, 81, 0, 86, 84, 81, 83, 0, 86, 83, 79, 78, 77, 76] },
    photo: { bpm: 126, lead: 'triangle', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: [48, 0, 48, 0, 52, 0, 55, 0, 53, 0, 53, 0, 55, 0, 43, 0, 48, 0, 48, 0, 52, 0, 55, 0, 53, 0, 55, 0, 48, 0, 0, 0], l: [72, 76, 79, 0, 84, 0, 79, 0, 81, 0, 77, 0, 79, 0, 0, 0, 72, 76, 79, 0, 88, 0, 84, 0, 83, 0, 86, 0, 84, 0, 0, 0] }
  };
  const snd = {
    on: true, ctx: null, out: null, song: '', step: 0, at: 0, noise: null, wind: null, pow: 1,
    start() {
      if (this.ctx || window.PUPPY_SOUND_OFF) return;
      try {
        const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), cp = A.createDynamicsCompressor();
        cp.threshold.value = -16; cp.ratio.value = 8; cp.connect(A.destination);   // 壓住最大聲，低音再重也不會破音
        this.out = A.createGain(); this.out.gain.value = this.on ? 0.8 : 0; this.out.connect(cp);
        this.mus = A.createGain(); this.mus.gain.value = 0.5; this.mus.connect(this.out);
        const n = this.noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const w = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); w.buffer = n; w.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; g.gain.value = 0; w.connect(f); f.connect(g); g.connect(this.out); w.start(); this.wind = { f, g };
      } catch (e) { this.ctx = null; }
    },
    toggle() { this.on = !this.on; if (this.out) this.out.gain.setTargetAtTime(this.on ? 0.8 : 0, this.ctx.currentTime, 0.03); },
    stop() { const A = this.ctx; this.ctx = null; this.song = ''; if (A) try { A.close(); } catch (e) { /* 忽略 */ } },
    play(s) { if (this.song === s) return; this.song = s; this.step = 0; if (this.ctx) this.at = this.ctx.currentTime + 0.05; },
    blow(v) { if (this.ctx) { const t = this.ctx.currentTime; this.wind.g.gain.setTargetAtTime(v * 0.5, t, 0.08); this.wind.f.frequency.setTargetAtTime(300 + v * 1500, t, 0.08); } },   // 風聲：越快越大、越尖
    // 一個音：from → to 滑音，dur 秒
    osc(type, from, to, dur, vol, t, cut, bus) {
      const A = this.ctx; if (!A) return; t = t || A.currentTime;
      const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      let q = o; if (cut) { q = A.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); }
      q.connect(g); g.connect(bus || this.out); o.start(t); o.stop(t + dur + 0.03);
    },
    hiss(dur, vol, type, f0, f1, t, bus) {
      const A = this.ctx; if (!A) return; t = t || A.currentTime;
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(bus || this.out); s.start(t, Math.random()); s.stop(t + dur + 0.03);
    },
    fx(k) {
      if (!this.ctx) return; const t = this.ctx.currentTime;
      if (k === 'boom') { this.osc('sine', 150, 28, 1.3, 1, t); this.hiss(0.9, 0.6, 'lowpass', 1800, 80, t); }                          // 重低音爆炸
      else if (k === 'drop') { this.osc('sine', 190, 26, 1.8, 1, t); this.osc('sawtooth', 900, 60, 1.5, 0.22, t, 1800); this.hiss(1.5, 0.5, 'bandpass', 400, 4200, t); }   // 俯衝
      else if (k === 'rise') { this.osc('sawtooth', 110, 880, 1.7, 0.16, t, 2600); this.hiss(1.7, 0.25, 'highpass', 500, 6000, t); }
      else if (k === 'click') { this.osc('square', 1100, 300, 0.035, 0.2, t); this.hiss(0.04, 0.35, 'highpass', 3000, 2500, t); }        // 爬坡的鏈條
      else if (k === 'scream') { const f = rnd(560, 820); this.osc('sawtooth', f, f * 1.7, 0.16, 0.16, t, 3000); this.osc('sawtooth', f * 1.7, f * 0.9, 0.5, 0.16, t + 0.14, 3000); this.osc('triangle', f * 1.26, f * 1.9, 0.5, 0.12, t + 0.05); }
      else if (k === 'splat') { this.hiss(0.22, 0.8, 'lowpass', 2600, 200, t); this.osc('sine', 320, 70, 0.2, 0.6, t); }
      else if (k === 'boing') { this.osc('sine', 150, 620, 0.16, 0.5, t); this.osc('sine', 620, 240, 0.2, 0.35, t + 0.14); }
      else if (k === 'hit') { this.osc('sine', 170, 42, 0.32, 0.95, t); this.hiss(0.16, 0.7, 'lowpass', 3200, 300, t); this.osc('square', 420, 120, 0.1, 0.12, t); }
      else if (k === 'honk') { this.osc('square', 370, 370, 0.16, 0.2, t, 1800); this.osc('square', 466, 466, 0.16, 0.2, t, 1800); this.osc('square', 370, 370, 0.3, 0.2, t + 0.22, 1800); this.osc('square', 466, 466, 0.3, 0.2, t + 0.22, 1800); }
      else if (k === 'fart') { this.osc('sawtooth', 120, 62, 0.45, 0.6, t, 500); this.osc('square', 96, 50, 0.4, 0.35, t + 0.03, 380); }
      else if (k === 'thunder') { this.hiss(2, 0.9, 'lowpass', 900, 50, t); this.osc('sine', 80, 26, 1.9, 0.9, t); }
      else if (k === 'splash') { this.hiss(0.8, 0.6, 'bandpass', 900, 3200, t); this.hiss(0.5, 0.4, 'lowpass', 1200, 200, t); }
      else if (k === 'swing') this.hiss(0.9, 0.35, 'bandpass', 260, 1100, t);
      else if (k === 'off') { this.osc('sawtooth', 400, 30, 1, 0.3, t, 1200); }
      else if (k === 'snap') { this.hiss(0.06, 0.8, 'highpass', 5000, 4000, t); this.hiss(0.09, 0.6, 'highpass', 3000, 2000, t + 0.09); }
      else if (k === 'new') [72, 76, 79, 84, 88].forEach((n, i) => this.osc('triangle', HZ(n), HZ(n), 0.24, 0.3, t + i * 0.07));
      else if (k === 'fan') [[60, 64, 67], [60, 64, 67], [67, 72, 76], [72, 76, 84]].forEach((c, i) => c.forEach(n => this.osc('sawtooth', HZ(n), HZ(n), i === 3 ? 0.9 : 0.16, 0.13, t + [0, 0.15, 0.3, 0.5][i], 3200)));
      else if (k === 'pop') this.osc('sine', 380, 860, 0.09, 0.3, t);
    },
    tick() {   // 先排好接下來 0.15 秒的音
      const A = this.ctx, q = SONG[this.song]; if (!A || !q) return;
      if (A.state === 'suspended') A.resume();
      if (this.at < A.currentTime - 0.3) this.at = A.currentTime + 0.05;
      const d = 60 / q.bpm / 4, B = this.mus, hi = this.pow;
      while (this.at < A.currentTime + 0.15) {
        const i = this.step % 32, j = i % 16, t = this.at;
        if (q.k[j] === 'x') { this.osc('sine', 165, 42, 0.26, 1, t, 0, B); this.osc('triangle', 900, 200, 0.02, 0.3, t, 0, B); }
        if (q.s[j] === 'x') { this.hiss(0.16, 0.5 * hi, 'highpass', 1500, 1200, t, B); this.osc('triangle', 220, 150, 0.1, 0.35 * hi, t, 0, B); }
        if (q.h[j] === 'x') this.hiss(0.04, 0.18 * hi, 'highpass', 8000, 7000, t, B);
        if (q.b[i]) { this.osc('sawtooth', HZ(q.b[i]), HZ(q.b[i]), d * 1.7, 0.5, t, 620, B); this.osc('sine', HZ(q.b[i]), HZ(q.b[i]), d * 1.9, 0.5, t, 0, B); }
        if (q.l[i]) { this.osc(q.lead, HZ(q.l[i]), HZ(q.l[i]), d * 2.1, 0.16 * hi, t, 3400, B); if (q.lead !== 'sine') this.osc(q.lead, HZ(q.l[i]) * 1.006, HZ(q.l[i]) * 1.006, d * 2.1, 0.1 * hi, t, 3400, B); }
        if (q.p && j % 4 === 2) q.p[i < 16 ? 0 : 1].forEach(n => n > 9 && this.osc('sawtooth', HZ(n), HZ(n), d * 1.5, 0.1 * hi, t, 2000, B));
        this.step++; this.at += d;
      }
    }
  };

  // ════════ 搞笑事件：代號存在紀錄裡，用了就不要改 ════════
  const GAGS = {
    c1: ['coaster', '🥧', '天降奶油派', '啪！派糊在臉上了！'], c2: ['coaster', '🐙', '章魚抱臉', '誰關燈了？！'], c3: ['coaster', '🧦', '飛來臭襪子', '好臭好臭好臭！'],
    c4: ['coaster', '🐦', '小鳥搭便車', '請問這裡有人坐嗎？'], c5: ['coaster', '👖', '誰的大內褲', '哇！誰的內褲？！'], c6: ['coaster', '🌙', '月亮摀耳朵', '月亮：拜託小聲一點！', '尖叫衝到 100%'],
    p1: ['pirate', '🐙', '章魚船長', '章魚船長：抓住你們了！'], p2: ['pirate', '🐦', '海鷗的禮物', '噗滋！……那是什麼？'], p3: ['pirate', '💫', '轉到暈船', '我看到三個你……'],
    p4: ['pirate', '🌊', '超級大浪', '嘩啦！變成落湯雞！'], p5: ['pirate', '👟', '釣到破鞋子', '大魚上鉤了！……咦？'], p6: ['pirate', '🙃', '翻一圈卡住', '卡……卡住了！口袋的東西都掉光了！', '海盜船盪到最高'],
    b1: ['bumper', '🍌', '滿地香蕉皮', '滑～～～轉轉轉！'], b2: ['bumper', '🎈', '車子變超大', '我變大了！讓開讓開！'], b3: ['bumper', '💨', '喇叭壞掉了', '噗～不是我啦！是喇叭！'],
    b4: ['bumper', '🐔', '一群雞過馬路', '咕咕咕！借過借過！'], b5: ['bumper', '💡', '突然停電', '誰踩到我的尾巴？！'], b6: ['bumper', '👑', '碰碰大王', '全場最會撞的就是你！', '一次撞到 30 下']
  };
  const RIDES = {
    coaster: { name: '雲霄飛車', ico: '🎢', btn: '🙌 舉手尖叫！', hint: '一直按按鈕或空白鍵，看誰叫得最大聲！', col: '#e0457b' },
    pirate: { name: '海盜船', ico: '🏴‍☠️', btn: '⬆ 再高一點！', hint: '一直按按鈕或空白鍵，越盪越高！', col: '#1f7fb8' },
    bumper: { name: '碰碰車', ico: '🚗', btn: '📣 按喇叭', hint: '按住畫面，車子就往那裡開。鍵盤用方向鍵。', col: '#7a4fd0' }
  };

  // ════════ 寵物 ════════
  const PW = 400, PF = 300;   // 每隻自己的小世界；腳底在 (200, 300)
  function makePet(look, name) { return { look, name, w: window.PuppyStage.newPet(PW, PW, PF, 1.35, 200), say: '', sayT: 0, top: [0, -150], head: [0, -95] }; }
  const mood = (p, st, sec) => window.PuppyStage.act(p.w, st, sec || 99);
  function petDraw(c, p, x, y, rot, sc, dir) {   // 腳底放在 (x, y)
    const l = p.look, old = window.PUPPY_3D, d = p.w.dog, run = () => window.PuppyStage.draw(p.w, c, l.pid, l.wear);
    if (dir) d.dir = dir;
    p.w.noShadow = true;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sc, sc); c.translate(-d.x, -PF);
    if (old) window.PUPPY_3D = Object.assign({}, old, { look: () => ({ variant: l.variant, outfits: l.outfits || {} }) });
    try { if (l.pid === 'standee' && window.PuppyStandee) window.PuppyStandee.dress(l.skin, !!l.guest, run); else run(); } finally { window.PUPPY_3D = old; c.restore(); }
    const h = d.qqHead || d.rendered.head || [d.x, PF - 95], t = d.qqTop || [h[0], h[1] - 40];
    p.head = [h[0] - d.x, h[1] - PF]; p.top = [t[0] - d.x, t[1] - PF];
  }
  // 寵物身上的一點 → 畫面
  const onPet = (q, x, y, rot, sc) => [x + (q[0] * COS(rot) - q[1] * SIN(rot)) * sc, y + (q[0] * SIN(rot) + q[1] * COS(rot)) * sc];
  function bubble(c, t, x, y, col) {
    c.save(); c.font = `bold 24px ${TEXT}`; const w = c.measureText(t).width + 34; x = clamp(x, w / 2 + 8, W - w / 2 - 8); y = clamp(y, 30, H - 30);
    c.fillStyle = '#fffdf8'; c.strokeStyle = col || '#f0883e'; c.lineWidth = 4; rr(c, x - w / 2, y - 22, w, 44, 18); c.fill(); c.stroke(); c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1); c.restore();
  }
  // 黏在臉上、頭上的東西（雲霄飛車、照片共用）；已經移到寵物的座標：原點＝腳底
  function stick(c, id, p, t) {
    const [hx, hy] = p.head, [tx, ty] = p.top;
    if (id === 'c1') {
      c.fillStyle = '#e0a458'; c.beginPath(); c.arc(hx + 4, hy, 33, 0, TAU); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, r = 31 + 5 * SIN(a * 7); c.lineTo(hx + 4 + COS(a) * r, hy + SIN(a) * r); } c.fill();
      [[-16, 30], [3, 40], [20, 26]].forEach(([x, l]) => { rr(c, hx + x, hy + 14, 9, l * clamp(t, 0.2, 1), 5); c.fill(); });
      c.fillStyle = '#4a3b32'; [-9, 15].forEach(x => { c.beginPath(); c.arc(hx + x, hy - 6, 4, 0, TAU); c.fill(); }); c.fillStyle = '#e8443e'; c.beginPath(); c.arc(hx + 3, hy + 4, 6, 0, TAU); c.fill();
    } else if (id === 'c2') em(c, '🐙', hx + 2, hy + 2 + 2 * SIN(t * 9), 78, 1, 0.1 * SIN(t * 7));
    else if (id === 'c3') { em(c, '🧦', hx + 4, hy, 62, 1, 0.5 + 0.1 * SIN(t * 8)); c.strokeStyle = 'rgba(120,170,40,.85)'; c.lineWidth = 4; c.lineCap = 'round'; [-30, 0, 30].forEach((x, i) => { c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(hx + x + 6 * SIN(k * 0.9 + t * 7 + i), hy - 34 - k * 5); c.stroke(); }); } else if (id === 'c4') em(c, '🐦', tx, ty - 14 + 3 * SIN(t * 9), 46, 1, 0.12 * SIN(t * 5));
    else if (id === 'c5') {
      c.save(); c.translate(hx + 2, hy - 20); c.rotate(0.08 * SIN(t * 10)); c.fillStyle = '#fff'; c.strokeStyle = '#4a7fd0'; c.lineWidth = 4; c.beginPath(); c.moveTo(-42, -16); c.lineTo(42, -16); c.lineTo(38, 20); c.quadraticCurveTo(20, 16, 8, 38); c.lineTo(-8, 38); c.quadraticCurveTo(-20, 16, -38, 20); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ff6b8b'; [[-24, 0], [0, 6], [24, 0], [-12, -6], [13, -7]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); }); c.fillStyle = '#4a7fd0'; c.fillRect(-42, -20, 84, 8); c.restore();
    } else if (id === 'p2') { c.fillStyle = '#fbfbf5'; c.strokeStyle = '#cfd2c4'; c.lineWidth = 2; c.beginPath(); c.ellipse(tx, ty + 4, 25, 10, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(tx, ty - 5, 15, 9, 0, 0, TAU); c.fill(); c.stroke(); rr(c, tx + 10, ty + 2, 8, 30 * clamp(t, 0.2, 1), 4); c.fill(); c.stroke(); } else if (id === 'p3') [0, 1, 2].forEach(i => { const a = t * 4 + i * TAU / 3; em(c, '💫', tx + COS(a) * 42, ty - 6 + SIN(a) * 13, 28); });
    else if (id === 'p4') { c.fillStyle = '#6fd0f5'; for (let i = 0; i < 6; i++) { const k = (t * 1.3 + i / 6) % 1; c.beginPath(); c.ellipse(hx - 36 + i * 14, hy - 36 + k * 100, 4, 7, 0, 0, TAU); c.fill(); } em(c, '🐟', tx + 2, ty - 8, 42, 1, 0.3 * SIN(t * 14)); } else if (id === 'p5') em(c, '👟', hx + 4, hy - 4, 56, 1, -0.3);
    else if (id === 'b6') em(c, '👑', tx, ty - 10, 52);
  }

  // ════════ 共用：一場遊戲 ════════
  class Ride {
    constructor(F, id) {
      Object.assign(this, { F, id, me: F.me, pal: F.pal, t: 0, over: false, seen: [], texts: [], bits: [], flash: 0, quake: 0, taps: 0, say: null });
      const all = Object.keys(GAGS).filter(k => GAGS[k][0] === id && !GAGS[k][4]), got = F.store().g;   // 隨機 3 件，還沒看過的先出現
      this.plan = all.map(k => [got[k] ? 1 : 0, Math.random(), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 2).map(x => x[2]);
      this.plan.push(any(all.filter(k => !this.plan.includes(k)))); this.plan.sort(() => Math.random() - 0.5);
    }
    gag(id) { if (this.seen.includes(id)) return; this.seen.push(id); const fresh = this.F.collect(id); this.cap = { t: 0, text: GAGS[id][3], fresh }; if (fresh) snd.fx('new'); }
    shout(t, x, y, sz, col) { this.texts.push({ t, x, y, sz: sz || 40, col: col || '#e0457b', life: 1, rot: rnd(-0.25, 0.25), vy: -70 }); if (this.texts.length > 5) this.texts.shift(); }
    burst(x, y, n, cols, pow) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(0.3, 1) * (pow || 320); this.bits.push({ x, y, vx: COS(a) * v, vy: SIN(a) * v, c: any(cols), r: rnd(3, 7), life: 1 }); } if (this.bits.length > 240) this.bits.splice(0, this.bits.length - 240); }
    light(a) { if (this.t - (this.lightT || -9) < 1) return; this.lightT = this.t; this.flash = a; }   // 每秒最多亮一次
    base(dt) {
      this.t += dt; this.flash = Math.max(0, this.flash - dt * 1.6); this.quake = Math.max(0, this.quake - dt * 2.2); if (this.cap) { this.cap.t += dt; if (this.cap.t > 3.4) this.cap = null; }
      this.texts.forEach(q => { q.y += q.vy * dt; q.life -= dt * 0.9; }); this.texts = this.texts.filter(q => q.life > 0);
      this.bits.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; q.life -= dt * 0.9; }); this.bits = this.bits.filter(q => q.life > 0);
    }
    shake(c) { const q = this.quake * (this.F.calm ? 0 : 12); if (q > 0.1) c.translate(SIN(this.t * 71) * q, COS(this.t * 83) * q); }
    top(c) {   // 最上層：碎片、狀聲詞、事件字幕
      this.bits.forEach(q => { c.globalAlpha = clamp(q.life * 1.5, 0, 1); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
      this.texts.forEach(q => { c.save(); c.globalAlpha = clamp(q.life * 2, 0, 1); word(c, q.t, q.x, q.y, q.sz * (1.25 - 0.25 * q.life), q.col, q.rot); c.restore(); });
      if (this.flash > 0) { c.fillStyle = `rgba(255,255,255,${this.flash * 0.45})`; c.fillRect(-60, -60, W + 120, H + 120); }
      if (this.cap) { const k = ease(this.cap.t * 5) * ease((3.4 - this.cap.t) * 4); c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(40,20,70,.82)'; rr(c, W / 2 - 330, H - 84, 660, 62, 20); c.fill(); c.fillStyle = '#fff'; c.font = `bold 30px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.cap.text, W / 2, H - 52, 630); if (this.cap.fresh) { c.fillStyle = '#ffd23f'; rr(c, W / 2 - 88, H - 118, 176, 36, 18); c.fill(); c.fillStyle = '#5a3a00'; c.font = `bold 20px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('搞笑圖鑑 +1', W / 2, H - 99); } c.restore(); }
    }
    meter(c, label, k, col) {
      c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, 20, 18, 300, 54, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 20px ${TEXT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, 36, 34);
      c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, 36, 48, 268, 14, 7); c.fill(); if (k > 0.02) { c.fillStyle = col; rr(c, 36, 48, 268 * clamp(k, 0, 1), 14, 7); c.fill(); }
    }
    step(dt) { this.dt = dt; this.base(dt); this.run(dt); [this.me, this.pal].forEach(p => window.PuppyStage.step(p.w, dt)); }
    down() {} move() {} up() {} key() {}
  }

  // ════════ 🎢 雲霄飛車 ════════
  const TRACK = (() => {   // 先把軌道算成一串點（x, y, 走了多長），y 越小越高；地面 y＝0
    const P = []; let x = 0, y = -30; const mark = {};
    const put = (a, b) => P.push([a, b]);
    const flat = n => { for (let i = 0; i < n / 10; i++) put(x += 10, y); };
    const hill = (dx, ny) => { const x0 = x, y0 = y, n = Math.ceil(Math.hypot(dx, ny - y0) / 10); for (let i = 1; i <= n; i++) { const k = i / n; put(x = x0 + dx * k, y = y0 + (ny - y0) * (1 - COS(k * Math.PI)) / 2); } };
    const loop = R => { const x0 = x, y0 = y; for (let i = 1; i <= 110; i++) { const a = i / 110 * TAU; put(x = x0 + SIN(a) * R + i / 110 * 90, y = y0 - R + COS(a) * R); } };
    flat(320); mark.climb = P.length; hill(1000, -760); flat(150); mark.drop = P.length; hill(420, -40); flat(120); hill(420, -430); hill(430, -50); flat(160); mark.loop = P.length; loop(185); mark.loopEnd = P.length; flat(140); hill(300, -300); hill(300, -60); hill(260, -250); hill(300, -45); flat(120); mark.loop2 = P.length; loop(150); flat(260); mark.end = P.length; flat(900);
    let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); p[2] = s; });
    Object.keys(mark).forEach(k => { mark[k] = P[mark[k]][2]; });
    return { P, mark, len: s };
  })();
  function onTrack(s) { const P = TRACK.P; let a = 0, b = P.length - 1; s = clamp(s, 0, TRACK.len - 1); while (b - a > 1) { const m = (a + b) >> 1; if (P[m][2] <= s) a = m; else b = m; } const p = P[a], q = P[b], k = (s - p[2]) / Math.max(0.01, q[2] - p[2]); return [mix(p[0], q[0], k), mix(p[1], q[1], k), Math.atan2(q[1] - p[1], q[0] - p[0])]; }
  class Coaster extends Ride {
    constructor(F) { super(F, 'coaster'); this.s = 230; this.v = 0; this.cry = 0; this.cam = null; this.face = null; this.clickS = 0; this.gagAt = [TRACK.mark.drop + 900, TRACK.mark.loopEnd + 60, TRACK.mark.loop2 - 260]; snd.play('climb'); snd.pow = 1; [this.me, this.pal].forEach(p => mood(p, 'sit')); this.line(this.pal, '好……好高喔……', 2.6, 1.2); this.line(this.me, '不要怕，有我在！', 2.4, 4.2); this.line(this.pal, '我可以下車嗎？', 2, 7); }
    line(p, t, dur, at) { (this.lines = this.lines || []).push({ p, t, a: at, b: at + dur }); }
    tap() { if (this.over) return; this.taps++; const go = this.s > TRACK.mark.drop; this.cry = Math.min(100, this.cry + (go ? 4 : 1)); snd.fx('scream'); const a = this.cry / 100; this.shout(go ? any(['啊啊啊～', '哇啊啊！', '救命啊～', '呀呼～！', '媽媽～～']) : any(['啊……', '抖抖抖', '哇……']), go ? rnd(300, 660) : rnd(620, 860), go ? rnd(70, 130) : rnd(360, 440), 30 + 34 * a, any(['#e0457b', '#f0883e', '#7a4fd0', '#1f7fb8'])); if (go) { [this.me, this.pal].forEach(p => mood(p, 'happy', 1.2)); this.quake = Math.max(this.quake, 0.3); } if (this.cry >= 100 && !this.moon) { this.moon = this.t; this.gag('c6'); } }
    run(dt) {
      const M = TRACK.mark, [, y] = onTrack(this.s), was = this.s;
      let v;
      if (this.s < M.drop - 20) { v = this.t < 1.4 ? 40 : this.s < M.climb ? 150 : 205; if (this.s > M.climb && this.s - this.clickS > 42) { this.clickS = this.s; snd.fx('click'); } if (this.s > M.drop - 150) v = 75; } else v = Math.sqrt(Math.max(330 * 330, 2 * 720 * (y + 760) + 120 * 120));
      if (this.s > M.end) { v = Math.max(0, 900 * (1 - (this.s - M.end) / 520)); if (v < 60) v = 0; }
      this.v += (v - this.v) * Math.min(1, dt * 5); this.s += this.v * dt;
      const cross = m => was < m && this.s >= m;
      if (cross(M.drop - 330)) snd.fx('rise');
      if (cross(M.drop)) { snd.play('coaster'); snd.fx('drop'); this.light(1); this.quake = 1; this.shout('衝啊啊啊！', 480, 170, 84, '#ffd23f'); [this.me, this.pal].forEach(p => mood(p, 'happy', 2)); }
      if (cross(M.loop) || cross(M.loop2)) { snd.fx('boom'); this.quake = 0.9; this.light(0.7); this.shout(cross(M.loop) ? '天旋地轉！' : '再來一圈！', 480, 160, 70, '#6ff0ff'); }
      if (cross(M.end)) { snd.fx('fan'); snd.play('photo'); this.light(0.8); }
      snd.blow(this.s > M.drop ? clamp(this.v / 1100, 0, 1) * 0.9 : 0.06);
      if (this.gagAt.length && this.s >= this.gagAt[0]) { this.gagAt.shift(); const id = this.plan.shift(), p = this.gagAt.length % 2 ? this.me : this.pal; this.face = { id, p, t: 0 }; }
      if (this.face) { const f = this.face; f.t += dt; if (!f.hit && f.t > 0.45) { f.hit = true; snd.fx('splat'); this.quake = 0.5; mood(f.p, 'shake', 1.2); this.gag(f.id); this.last = f.id; } if (f.t > 3.6) this.face = null; }
      if (this.s > M.end && this.v < 5) { this.wait = (this.wait || 0) + dt; if (this.wait > 1.1) this.over = true; }
      if (this.cap) this.quiet = 1;
    }
    car(c, s, p, col, z) {
      const [x, y, r] = onTrack(s);
      c.save(); c.translate(x, y); c.rotate(r);
      const g = this.face, bump = this.s > TRACK.mark.drop ? SIN(this.t * 31 + z) * 1.5 : 0;
      c.fillStyle = mixCol(col, -0.35); rr(c, -58, -74, 20, 62, 8); c.fill();   // 椅背
      petDraw(c, p, -2, -18 + bump, 0, 0.66, 1);
      if (g && g.p === p && g.hit) { c.save(); c.translate(-2, -18 + bump); c.scale(0.66, 0.66); stick(c, g.id, p, g.t); c.restore(); }
      c.fillStyle = col; c.beginPath(); c.moveTo(-60, -46); c.lineTo(28, -40); c.quadraticCurveTo(66, -36, 64, -8); c.lineTo(-60, -8); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -52, -40, 72, 8, 4); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(52, -24, 7, 0, TAU); c.fill();
      c.strokeStyle = '#ffe9a0'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -44); c.lineTo(22, -56); c.stroke();
      c.fillStyle = '#2c2540'; [-36, 34].forEach(q => { c.beginPath(); c.arc(q, -5, 11, 0, TAU); c.fill(); }); c.fillStyle = '#c9c4dd'; [-36, 34].forEach(q => { c.beginPath(); c.arc(q, -5, 4.5, 0, TAU); c.fill(); });
      c.restore();
    }
    draw(c) {
      const [x, y] = onTrack(this.s - 60), go = this.s > TRACK.mark.drop, fast = clamp(this.v / 1000, 0, 1), z = 1.02 - 0.17 * fast;
      const tx = x + 90 + fast * 120, ty = Math.min(-170, y - 30); this.cam = this.cam ? [mix(this.cam[0], tx, 1 - Math.exp(-this.dt * 14)), mix(this.cam[1], ty, 1 - Math.exp(-this.dt * 11))] : [tx, ty];
      const [X, Y] = this.cam;
      c.fillStyle = grad(c, 0, H, '#150b3d', '#5a1f86', '#ff6d8a', '#ffb55e'); c.fillRect(0, 0, W, H);
      c.save(); this.shake(c);
      for (let i = 0; i < 60; i++) { c.globalAlpha = 0.5 + 0.5 * Math.abs(SIN(this.t * 1.5 + i)); c.fillStyle = '#fff'; c.beginPath(); c.arc((i * 173 - X * 0.03 + 9600) % W, (i * 71) % 300 - Y * 0.04 - 20, 1.2 + i % 3 * 0.6, 0, TAU); c.fill(); } c.globalAlpha = 1;
      const mx = 760 - X * 0.012, my = 96 - Y * 0.03; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(mx, my, 52, 0, TAU); c.fill(); c.fillStyle = '#4a3b32';
      if (this.moon) { const a = 3 * SIN(this.t * 20); c.fillStyle = '#ffdd80'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(mx + s * 52, my + a, 14, 20, 0, 0, TAU); c.fill(); }); c.strokeStyle = '#4a3b32'; c.lineWidth = 4; c.lineCap = 'round'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(mx + s * 24, my - 12); c.lineTo(mx + s * 12, my - 4); c.lineTo(mx + s * 24, my + 2); c.stroke(); }); c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(mx - 16 + i * 4, my + 22 + (i % 2 ? 4 : -2)); c.stroke(); } else { [-16, 16].forEach(s => { c.beginPath(); c.arc(mx + s, my - 4, 4.5, 0, TAU); c.fill(); }); c.strokeStyle = '#4a3b32'; c.lineWidth = 4; c.beginPath(); c.arc(mx, my + 8, 12, 0.2, Math.PI - 0.2); c.stroke(); }
      // 遠處的城市、遊樂場燈光
      [[0.12, '#3a1a66', 90, 70], [0.28, '#2a1150', 70, 110]].forEach(([k, col, gap, top], n) => { const o = -((X * k) % gap) - gap; c.fillStyle = col; for (let i = 0; i < W / gap + 3; i++) { const id = Math.floor(X * k / gap) + i, h = top + ((id * 73 + n * 31) % 5 + 5) % 5 * 32, bx = o + i * gap, by = H - 40 - Y * k * 0.25 - h; c.fillStyle = col; c.fillRect(bx, by, gap - 10, h + 500); c.fillStyle = '#ffd98a'; for (let q = 0; q < 4; q++) if ((id + q) % 3) c.fillRect(bx + 12 + (q % 2) * 26, by + 16 + (q >> 1) * 30, 12, 14); } });
      c.translate(W * 0.42, H * 0.56); c.scale(z, z); c.translate(-X, -Y);
      c.fillStyle = '#1d3b3a'; c.fillRect(X - 900, 0, 1800, 700); c.fillStyle = '#2c5b4c'; c.fillRect(X - 900, 0, 1800, 14);
      // 支柱＋軌道＋霓虹燈
      const P = TRACK.P, L = X - 700, R = X + 900; let i0 = 0; while (i0 < P.length - 1 && P[i0 + 1][0] < L - 400) i0++;
      c.strokeStyle = 'rgba(200,190,240,.55)'; c.lineWidth = 7; for (let i = i0 - i0 % 14; i < P.length && P[i][0] < R + 400; i += 14) if (!(P[i][2] > TRACK.mark.loop && P[i][2] < TRACK.mark.loopEnd) && P[i][0] > L) { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i][0], 4); c.stroke(); }
      const path = dy => { c.beginPath(); for (let i = i0; i < P.length && P[i][0] < R + 400; i += 2) c.lineTo(P[i][0], P[i][1] + dy); };
      c.lineJoin = 'round'; c.strokeStyle = '#2b1a52'; c.lineWidth = 16; path(8); c.stroke(); c.strokeStyle = '#ff5fa2'; c.lineWidth = 7; path(2); c.stroke(); c.strokeStyle = '#ffd6e8'; c.lineWidth = 2.5; path(1); c.stroke();
      for (let i = i0 - i0 % 5; i < P.length && P[i][0] < R + 400; i += 5) { if (i < 0) continue; c.fillStyle = ['#ffe45e', '#6ff0ff', '#ff8ad0'][(Math.floor(i / 5) + Math.floor(this.t * 5)) % 3]; c.beginPath(); c.arc(P[i][0], P[i][1] + 12, 4, 0, TAU); c.fill(); }
      this.car(c, this.s - 128, this.pal, '#35b6e8', 2); this.car(c, this.s, this.me, '#ff4f6d', 0);
      const f = this.face;
      if (f && !f.hit) { const [hx, hy, hr] = onTrack(f.p === this.me ? this.s : this.s - 128), q = onPet([f.p.head[0], f.p.head[1]], hx, hy - 18, hr, 0.66), k = f.t / 0.45, ch = { c1: '🥧', c2: '🐙', c3: '🧦', c4: '🐦' }[f.id]; const gx = mix(q[0] + 620, q[0], k), gy = mix(q[1] - 260, q[1], k); if (ch) em(c, ch, gx, gy, 70, 1, k * 9); else { c.fillStyle = '#fff'; c.strokeStyle = '#4a7fd0'; c.lineWidth = 4; rr(c, gx - 34, gy - 20, 68, 40, 10); c.fill(); c.stroke(); } }
      c.restore();
      if (fast > 0.45 && go && !this.F.calm) { c.strokeStyle = `rgba(255,255,255,${(fast - 0.45) * 0.9})`; c.lineWidth = 3; for (let i = 0; i < 22; i++) { const k = ((i * 0.37 + this.t * (2.2 + i % 4 * 0.5)) % 1), ly = (i * 97) % H; c.beginPath(); c.moveTo(W * (1.2 - k * 1.5), ly); c.lineTo(W * (1.2 - k * 1.5) + 120 * fast, ly); c.stroke(); } }
      (this.lines || []).forEach(q => { if (this.t > q.a && this.t < q.b && this.s < TRACK.mark.drop) bubble(c, q.t, q.p === this.me ? 590 : 360, 130, q.p === this.me ? '#2fa86b' : '#f0883e'); });
      this.meter(c, `尖叫 ${Math.round(this.cry)}%`, this.cry / 100, '#ff5fa2'); this.top(c);
    }
    score() { const n = Math.round(this.cry); return [`尖叫 ${n}%`, n >= 100 ? '連月亮都聽到了！' : n >= 60 ? '隔壁鎮的狗都醒了！' : n >= 25 ? '嗓門不小喔！' : '坐得好優雅，像在喝下午茶。']; }
  }
  function mixCol(h, k) { const n = parseInt(h.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }

  // ════════ 🏴‍☠️ 海盜船 ════════
  const SHIP_T = 27, PIV = [480, 78], ARM = 300;
  class Pirate extends Ride {
    constructor(F) { super(F, 'pirate'); this.a = 0; this.ph = 0; this.A = 0.2; this.full = 0; this.gagAt = [6, 13, 20]; this.ev = null; this.loot = []; snd.play('pirate'); snd.pow = 0.5; [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    tap() { if (this.over || this.full) return; this.taps++; this.A = Math.min(1.75, this.A + 0.045); snd.fx('pop'); if (this.A > 0.8 && this.taps % 3 === 0) { snd.fx('scream'); [this.me, this.pal].forEach(p => mood(p, 'happy', 1)); } this.shout(any(['嘿咻！', '再高一點！', '衝啊！', '呀呼！', '飛起來了！']), any([rnd(110, 230), rnd(730, 850)]), rnd(170, 300), 28 + this.A * 12, any(['#e0457b', '#1f7fb8', '#d9820a'])); if (this.A >= 1.74 && this.t > 7) this.flip(); }
    flip() { this.full = 0.001; this.fa = this.a; snd.fx('rise'); this.shout('要翻過去了！！', 480, 250, 64, '#ffd23f'); }
    run(dt) {
      snd.pow = clamp(0.4 + this.A * 0.6, 0.4, 1.1);
      if (this.full) {   // 翻一圈：上去 → 頭下腳上卡住 → 轉完
        const was = this.full; this.full += dt; const f = this.full;
        this.a = f < 1.1 ? mix(this.fa, Math.PI, ease(f / 1.1)) : f < 3.9 ? Math.PI + 0.03 * SIN(f * 22) : f < 5 ? mix(Math.PI, TAU, ease((f - 3.9) / 1.1)) : 0.5 * Math.exp(-(f - 5)) * SIN((f - 5) * 3);
        if (was < 1.1 && f >= 1.1) { snd.fx('boom'); this.quake = 1; this.light(1); this.gag('p6'); [this.me, this.pal].forEach(p => mood(p, 'split')); }
        if (f > 1.3 && f < 3.6 && Math.random() < dt * 13) { this.loot.push({ ch: any(['🦴', '🧦', '🔑', '🪙', '🍬', '🧸', '🦀', '🍩', '⭐']), x: rnd(360, 600), y: 170, vy: 0, r: rnd(0, 6) }); snd.fx('pop'); }
        if (was < 3.9 && f >= 3.9) { snd.fx('drop'); this.shout('轉～～～！', 480, 260, 80, '#6ff0ff'); }
        if (f > 6.6 && !this.ev) this.over = true;
      } else {
        const was = this.ph; this.ph += dt * 2.35; this.A = Math.max(0.18, this.A - dt * 0.05); this.a = this.A * SIN(this.ph);
        if (Math.floor(was / Math.PI + 0.5) !== Math.floor(this.ph / Math.PI + 0.5)) { if (this.A > 1.1) { this.quake = 0.35; snd.fx('boom'); } } else if (Math.floor(was / Math.PI) !== Math.floor(this.ph / Math.PI)) snd.fx('swing');
        if (this.t > SHIP_T && !this.ev) { this.A -= dt * 0.9; if (this.A <= 0.2) this.over = true; }
      }
      snd.blow(Math.abs(COS(this.ph)) * clamp(this.A / 1.8, 0, 1) * 0.5);
      if (this.gagAt.length && this.t > this.gagAt[0] && !this.full && !this.ev) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0, p: this.gagAt.length % 2 ? this.pal : this.me }; if (this.ev.id === 'p1') snd.fx('thunder'); }
      const e = this.ev;
      if (e) {
        const was = e.t; e.t += dt; const hit = { p1: 1, p2: 0.9, p3: 0.1, p4: 0.9, p5: 1.2 }[e.id];
        if (was < hit && e.t >= hit) { this.gag(e.id); this.last = e.id; if (e.id === 'p2') snd.fx('splat'); else if (e.id === 'p4' || e.id === 'p1') { snd.fx('splash'); this.quake = 0.9; this.burst(480, 420, 70, ['#6fd0f5', '#c9f0ff', '#fff'], 520); } else snd.fx('boing'); (e.id === 'p1' || e.id === 'p4' ? [this.me, this.pal] : [e.p]).forEach(p => mood(p, 'shake', 1.3)); }
        if (e.t > 4.4) this.ev = null;
      }
      if (this.A > 1 && this.t - (this.lightT || 0) > 5) { this.light(0.8); snd.fx('thunder'); }
      this.loot.forEach(q => { q.vy += 900 * dt; q.y += q.vy * dt; q.r += dt * 6; if (q.y > 470 && !q.hit) { q.hit = 1; q.vy *= -0.4; } }); this.loot = this.loot.filter(q => q.y < 620);
    }
    draw(c) {
      const storm = clamp(this.A / 1.5, 0, 1), T = this.t, e = this.ev;
      c.fillStyle = grad(c, 0, H, '#0d1b4a', '#234a8c', storm > 0.5 ? '#6a4a9a' : '#5fa8d8'); c.fillRect(0, 0, W, H);
      c.save(); this.shake(c);
      c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(820, 90, 40, 0, TAU); c.fill(); c.fillStyle = 'rgba(20,25,70,.55)'; for (let i = 0; i < 6; i++) { const x = (i * 210 + T * (14 + storm * 40)) % 1200 - 120; c.beginPath(); c.ellipse(x, 60 + i % 3 * 34, 110, 30, 0, 0, TAU); c.ellipse(x + 50, 44 + i % 3 * 34, 64, 30, 0, 0, TAU); c.fill(); }
      if (this.flash > 0.25) { c.strokeStyle = `rgba(255,250,190,${this.flash})`; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 0); [[180, 70], [140, 90], [190, 180], [150, 195], [205, 300]].forEach(q => c.lineTo(...q)); c.stroke(); }
      const sea = (y, col, a, v) => { c.fillStyle = col; c.beginPath(); c.moveTo(-40, H + 40); for (let x = -40; x <= W + 40; x += 20) c.lineTo(x, y + SIN(x * 0.016 + T * v) * a + SIN(x * 0.037 - T * v * 1.3) * a * 0.4); c.lineTo(W + 40, H + 40); c.fill(); };
      sea(440, '#1d5f9a', 10 + storm * 10, 1.6);
      if (e && e.id === 'p1') { const k = ease(e.t) * ease((4.4 - e.t) * 1.5); em(c, '🐙', 790, 560 - 250 * k, 250, 1, 0.08 * SIN(T * 5)); em(c, '🎩', 790, 430 - 250 * k, 96, 1, 0.08 * SIN(T * 5)); }
      // 盪高時鏡頭拉遠；要翻過去時把軸心往下移，頭下腳上才看得到整艘船
      const f = this.full, zk = f ? ease(f / 1) * ease((6.2 - f) / 1) : 0, zs = mix(mix(1, 0.8, (this.A - 1) / 0.75), 0.6, zk), py = mix(PIV[1], 318, zk);
      c.save(); c.translate(PIV[0], py); c.scale(zs, zs); c.translate(-PIV[0], -PIV[1]);
      // 架子
      c.strokeStyle = '#c9a24a'; c.lineWidth = 18; c.lineCap = 'round'; [[-230, 1], [230, 1]].forEach(([d]) => { c.beginPath(); c.moveTo(PIV[0], PIV[1]); c.lineTo(PIV[0] + d * 1.35, H + 90); c.stroke(); });
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / 13; c.fillStyle = ['#ffe45e', '#ff8ad0', '#6ff0ff'][(i + Math.floor(T * 4)) % 3]; c.beginPath(); c.arc(PIV[0] + s * 230 * k, PIV[1] + (H - 40 - PIV[1]) * k, 6, 0, TAU); c.fill(); }
      // 船：殘影＋本體
      c.save(); c.translate(...PIV); c.rotate(-this.a); this.ship(c); c.restore();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(PIV[0], PIV[1], 24, 0, TAU); c.fill(); c.fillStyle = '#4a2a1a'; c.beginPath(); c.arc(PIV[0], PIV[1], 9, 0, TAU); c.fill();
      c.restore(); this.loot.forEach(q => em(c, q.ch, q.x, q.y, 42, 1, q.r));
      if (e && e.id === 'p2' && e.t < 2) em(c, '🐦', mix(-60, W + 60, e.t / 2), 60, 64);
      sea(480, '#2b86c5', 12 + storm * 14, 2.1);
      if (e && e.id === 'p4') { const k = e.t / 1.8; c.fillStyle = 'rgba(95,200,245,.9)'; c.beginPath(); const x = mix(-500, W + 300, k); c.moveTo(x - 300, H + 20); c.quadraticCurveTo(x, 40, x + 200, 130); c.quadraticCurveTo(x + 90, 190, x + 190, H + 20); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(x + 200 - i * 24, 130 - SIN(i) * 14 - i * 3, 20, 0, TAU); c.fill(); } }
      sea(515, '#3fa4dc', 9, 2.6);
      c.restore();
      this.meter(c, this.full ? '翻過去了！！' : `高度 ${Math.round(clamp((this.A - 0.18) / 1.57, 0, 1) * 100)}%`, this.full ? 1 : (this.A - 0.18) / 1.57, '#ffd23f'); this.top(c);
    }
    ship(c) {
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 12; c.beginPath(); c.moveTo(-150, ARM - 40); c.lineTo(0, 0); c.lineTo(150, ARM - 40); c.stroke();
      c.strokeStyle = '#8a5a34'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, ARM); c.lineTo(0, ARM - 190); c.stroke(); c.fillStyle = '#20182e'; c.beginPath(); const w = SIN(this.t * 6) * 8; c.moveTo(4, ARM - 190); c.quadraticCurveTo(40, ARM - 205 + w, 78, ARM - 186); c.lineTo(78, ARM - 138); c.quadraticCurveTo(40, ARM - 155 + w, 4, ARM - 138); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(40, ARM - 172 + w / 3, 11, 0, TAU); c.fill(); c.fillRect(33, ARM - 164 + w / 3, 14, 7); c.fillStyle = '#20182e'; [36, 44].forEach(x => { c.beginPath(); c.arc(x, ARM - 173 + w / 3, 2.6, 0, TAU); c.fill(); });
      const seat = (p, x, d, r) => { const sc = 0.8, y = ARM - 12; petDraw(c, p, x, y, r, sc, d); const e = this.ev; if (e && e.t > 0.9 && (e.p === p ? ['p2', 'p3', 'p4'] : ['p4']).includes(e.id)) { c.save(); c.translate(x, y); c.rotate(r); c.scale(sc, sc); stick(c, e.id, p, e.t - 0.9); c.restore(); } };
      seat(this.pal, -112, 1, 0.08); seat(this.me, 112, -1, -0.08);
      c.fillStyle = '#b5622f'; c.beginPath(); c.moveTo(-232, ARM - 46); c.quadraticCurveTo(-196, ARM + 62, -100, ARM + 66); c.lineTo(100, ARM + 66); c.quadraticCurveTo(196, ARM + 62, 232, ARM - 46); c.quadraticCurveTo(150, ARM - 4, 0, ARM - 4); c.quadraticCurveTo(-150, ARM - 4, -232, ARM - 46); c.fill();
      c.strokeStyle = '#8a4420'; c.lineWidth = 4; [18, 40].forEach(y => { c.beginPath(); c.moveTo(-196, ARM + y - 8); c.quadraticCurveTo(0, ARM + y + 12, 196, ARM + y - 8); c.stroke(); }); c.strokeStyle = '#ffd23f'; c.lineWidth = 8; c.beginPath(); c.moveTo(-232, ARM - 46); c.quadraticCurveTo(-150, ARM - 4, 0, ARM - 4); c.quadraticCurveTo(150, ARM - 4, 232, ARM - 46); c.stroke();
      [-120, -60, 0, 60, 120].forEach((x, i) => { c.fillStyle = ['#6ff0ff', '#ffe45e', '#ff8ad0'][(i + Math.floor(this.t * 4)) % 3]; c.beginPath(); c.arc(x, ARM + 26, 9, 0, TAU); c.fill(); });
      const e = this.ev; if (e && e.id === 'p5') { const k = ease(e.t / 1.2), l = mix(150, 60, k); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, ARM - 90); c.lineTo(250, ARM - 130); c.lineTo(250, ARM - 130 + l); c.stroke(); if (e.t > 0.6) em(c, '👟', 250, ARM - 110 + l, 58, 1, 0.2 * SIN(this.t * 6)); }
    }
    score() { const h = Math.round(clamp((Math.max(this.A, this.best || 0) - 0.18) / 1.57, 0, 1) * 100); return this.full ? ['翻了一整圈！', '口袋空空，但是心滿滿！'] : [`盪了 ${this.taps} 下`, h && this.taps > 25 ? '手臂都要抽筋了！' : '差一點就翻過去了，再用力一點！']; }
  }

  // ════════ 🚗 碰碰車 ════════
  const CAR_T = 32, AR = { x0: 64, x1: W - 64, y0: 170, y1: H - 62 };
  class Bumper extends Ride {
    constructor(F) {
      super(F, 'bumper'); this.n = 0; this.gagAt = [5, 13, 21]; this.ev = null; this.keys = {}; this.aim = null; this.things = [];
      const car = (k, x, y, col, p, ch) => ({ k, x, y, vx: 0, vy: 0, col, p, ch, r: 46, dir: x < 480 ? 1 : -1, sp: 0, tx: x, ty: y, re: 0 });
      this.cars = [car('me', 260, 400, '#ff4f6d', this.me), car('pal', 700, 400, '#35b6e8', this.pal), car('a', 300, 240, '#ffb52e', null, '🐷'), car('b', 660, 240, '#54c46a', null, '🐸'), car('d', 480, 320, '#9a6cf0', null, '🤖')];
      snd.play('bumper'); snd.pow = 1; snd.fx('honk'); [this.me, this.pal].forEach(p => mood(p, 'sit'));
    }
    tap() { if (this.over) return; this.taps++; snd.fx(this.horn ? 'fart' : 'honk'); const m = this.cars[0]; this.shout(this.horn ? '噗～' : '叭叭！', m.x, m.y - 100, 40, '#d9820a'); this.cars.slice(1).forEach(q => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < 190) { q.vx += (q.x - m.x) / d * 200; q.vy += (q.y - m.y) / d * 200; } }); }
    down(x, y) { this.aim = [x, y]; } move(x, y) { if (this.aim) this.aim = [x, y]; } up() { this.aim = null; }
    key(k, on) { if (!/^Arrow/.test(k)) return false; this.keys[k] = on; return true; }
    run(dt) {
      const C = this.cars, m = C[0], ice = this.ev && this.ev.id === 'b1', big = this.ev && this.ev.id === 'b2';
      C.forEach((q, i) => {
        let ax = 0, ay = 0;
        if (!i) { const K = this.keys; ax = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); ay = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (!ax && !ay && this.aim) { ax = this.aim[0] - q.x; ay = this.aim[1] - q.y; if (Math.hypot(ax, ay) < 18) ax = ay = 0; } } else { q.re -= dt; if (q.re <= 0) { q.re = rnd(0.7, 1.7); const o = Math.random() < 0.5 ? m : any(C.filter(z => z !== q)); q.tx = o.x + rnd(-40, 40); q.ty = o.y + rnd(-30, 30); } ax = q.tx - q.x; ay = q.ty - q.y; }
        const l = Math.hypot(ax, ay) || 1, f = (i ? 560 : 1150) * (ax || ay ? 1 : 0); q.vx += ax / l * f * dt; q.vy += ay / l * f * dt;
        const dr = Math.exp(-dt * (ice ? 0.5 : 2.1)); q.vx *= dr; q.vy *= dr; const v = Math.hypot(q.vx, q.vy), mx = i ? 420 : 560; if (v > mx) { q.vx *= mx / v; q.vy *= mx / v; }
        q.x += q.vx * dt; q.y += q.vy * dt; if (Math.abs(q.vx) > 30) q.dir = q.vx > 0 ? 1 : -1; q.sp = Math.max(0, q.sp - dt); q.r += ((big && !i ? 84 : 46) - q.r) * Math.min(1, dt * 5);
        const hitWall = () => { if (!i && v > 190) { snd.fx('boing'); this.quake = Math.max(this.quake, 0.25); } };
        if (q.x < AR.x0 + q.r - 20) { q.x = AR.x0 + q.r - 20; q.vx = Math.abs(q.vx) * 0.8; hitWall(); } if (q.x > AR.x1 - q.r + 20) { q.x = AR.x1 - q.r + 20; q.vx = -Math.abs(q.vx) * 0.8; hitWall(); } if (q.y < AR.y0) { q.y = AR.y0; q.vy = Math.abs(q.vy) * 0.8; hitWall(); } if (q.y > AR.y1) { q.y = AR.y1; q.vy = -Math.abs(q.vy) * 0.8; hitWall(); }
      });
      for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
        const a = C[i], b = C[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.35, d = Math.hypot(dx, dy) || 1, R = a.r + b.r; if (d >= R) continue;
        const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, k = (R - d) / 2; a.x -= nx * k; b.x += nx * k; a.y -= ny * k * 0.7; b.y += ny * k * 0.7;
        if (rel <= 0) continue; const J = rel * 0.95 + 130, wa = i === 0 && big ? 0.3 : 1; a.vx -= nx * J * wa; a.vy -= ny * J * wa; b.vx += nx * J * (2 - wa); b.vy += ny * J * (2 - wa);
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 - 30;
        if (rel > 110) {
          a.sp = b.sp = 0.5; if (i === 0) { this.n++; snd.fx(this.horn ? 'fart' : 'hit'); this.quake = Math.min(1, 0.35 + rel / 900); this.shout(this.horn ? any(['噗～', '噗噗！', '噗滋～']) : any(['碰！', 'ㄉㄨㄞ～', '唉唷！', '砰！', '哎呀呀！']), x, y - 50, 46 + Math.min(40, rel / 12), any(['#ffd23f', '#ff5fa2', '#6ff0ff'])); this.burst(x, y, 18, ['#ffe45e', '#fff', '#ff8ad0', '#6ff0ff'], 380); if (b.p) mood(b.p, 'shake', 0.9); mood(this.me, 'happy', 0.9); if (this.n === 30) { this.gag('b6'); this.light(0.8); snd.fx('fan'); this.last = 'b6'; } } else { this.burst(x, y, 6, ['#ffe45e', '#fff'], 240); if (rel > 260) snd.fx('boing'); }
        }
      }
      if (this.gagAt.length && this.t > this.gagAt[0] && !this.ev) { this.gagAt.shift(); const id = this.plan.shift(); this.ev = { id, t: 0 }; this.gag(id); this.last = id; snd.fx({ b1: 'boing', b2: 'rise', b3: 'fart', b4: 'honk', b5: 'off' }[id]); if (id === 'b3') this.horn = true; if (id === 'b1') { C.forEach(q => { q.sp = 2.6; q.vx += rnd(-420, 420); q.vy += rnd(-300, 300); }); this.things = Array.from({ length: 12 }, () => [rnd(100, W - 100), rnd(200, H - 80), rnd(0, 6)]); } }
      const e = this.ev; if (e) { e.t += dt; if (e.id === 'b4') C.forEach(q => [0, 1, 2, 3, 4].forEach(k => { const x = -80 + e.t * 290 - k * 74, y = 330 + SIN(k * 2) * 46; if (Math.hypot(q.x - x, q.y - y) < 60) { q.vy += (q.y > y ? 1 : -1) * 900 * dt; } })); if (e.t > (e.id === 'b5' ? 3.4 : 5)) { if (e.id === 'b5') { snd.fx('fan'); this.light(0.6); } if (e.id === 'b3') this.horn = false; this.ev = null; } }
      snd.blow(0); if (this.t > CAR_T && !this.ev) { if (!this.bell) { this.bell = this.t; snd.fx('fan'); this.shout('時間到！', 480, 260, 90, '#ffd23f'); } this.aim = null; if (this.t - this.bell > 1.6) this.over = true; }
    }
    draw(c) {
      const T = this.t, e = this.ev, dark = e && e.id === 'b5' ? ease(e.t * 5) * ease((3.4 - e.t) * 4) : 0;
      c.fillStyle = '#1b1140'; c.fillRect(0, 0, W, H); c.save(); this.shake(c);
      // 天花板燈、觀眾、霓虹地板
      c.fillStyle = grad(c, 0, 150, '#2b1766', '#4a248f'); c.fillRect(-40, -40, W + 80, 170); for (let i = 0; i < 13; i++) { c.fillStyle = ['#6a3fb0', '#5a349c'][i % 2]; const y = 112 - Math.abs(SIN(T * 5 + i * 1.3)) * 14; c.beginPath(); c.arc(38 + i * 74, y, 26, 0, TAU); c.fill(); c.fillRect(12 + i * 74, y + 12, 52, 60); c.fillStyle = '#fff'; [-8, 8].forEach(q => { c.beginPath(); c.arc(38 + i * 74 + q, y - 4, 4, 0, TAU); c.fill(); }); }
      c.save(); c.beginPath(); c.rect(-40, 128, W + 80, H); c.clip(); const S = 80; for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 13; gx++) { const h = (gx * 47 + gy * 83 + Math.floor(T * 1.5) * 40) % 360; c.fillStyle = `hsl(${230 + h * 0.3} 46% ${(gx + gy + Math.floor(T * 2)) % 3 ? 25 : 38}%)`; c.fillRect(gx * S - 40, 128 + gy * S, S, S); } c.restore();
      c.strokeStyle = '#ff5fa2'; c.lineWidth = 16; rr(c, 14, 128, W - 28, H - 142, 34); c.stroke(); c.strokeStyle = '#ffd6e8'; c.lineWidth = 4; rr(c, 14, 128, W - 28, H - 142, 34); c.stroke();
      if (e && e.id === 'b1') this.things.forEach(q => em(c, '🍌', q[0], q[1], 40, 1, q[2]));
      if (this.aim) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(this.aim[0], this.aim[1], 16 + 4 * SIN(T * 10), 0, TAU); c.stroke(); }
      const L = this.cars.map(q => [q.y, () => this.car(c, q)]); if (e && e.id === 'b4') [0, 1, 2, 3, 4].forEach(k => { const y = 330 + SIN(k * 2) * 46; L.push([y, () => em(c, '🐔', -80 + e.t * 290 - k * 74, y - 20 - Math.abs(SIN(e.t * 11 + k)) * 16, 62)]); }); L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
      if (dark > 0) { c.fillStyle = `rgba(5,3,18,${0.94 * dark})`; c.fillRect(-60, -60, W + 120, H + 120); c.globalAlpha = dark; this.cars.forEach((q, i) => { const bl = (T * 0.7 + i * 0.3) % 1 < 0.08 ? 0.15 : 1; c.fillStyle = '#fff'; [-12, 12].forEach(d => { c.beginPath(); c.ellipse(q.x + d, q.y - 62, 10, 13 * bl, 0, 0, TAU); c.fill(); }); c.fillStyle = '#1b1140'; [-12, 12].forEach(d => { c.beginPath(); c.arc(q.x + d + q.dir * 3, q.y - 62, 5 * bl, 0, TAU); c.fill(); }); }); c.globalAlpha = 1; }
      c.restore();
      this.meter(c, `撞到 ${this.n} 下`, this.n / 30, '#6ff0ff'); c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, W - 130, 18, 110, 46, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 24px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${Math.max(0, Math.ceil(CAR_T - T))} 秒`, W - 75, 42); this.top(c);
    }
    car(c, q) {
      const k = q.r / 46, hop = q.sp > 0 ? SIN(q.sp * 30) * 5 : 0, spin = this.ev && this.ev.id === 'b1' && q.sp > 0 ? q.sp * 7 : 0;
      c.save(); c.translate(q.x, q.y - Math.abs(hop)); c.scale(k, k); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 16, 62, 22, 0, 0, TAU); c.fill();
      c.strokeStyle = '#c9c4dd'; c.lineWidth = 4; c.beginPath(); c.moveTo(-q.dir * 44, -16); c.lineTo(-q.dir * 50, -150); c.stroke(); c.fillStyle = ['#ffe45e', '#6ff0ff'][Math.floor(this.t * 6) % 2]; c.beginPath(); c.arc(-q.dir * 50, -152, 7, 0, TAU); c.fill();
      c.fillStyle = mixCol(q.col, -0.3); c.beginPath(); c.ellipse(0, -8, 52, 24, 0, 0, TAU); c.fill();
      const sd = spin ? (SIN(spin) > 0 ? 1 : -1) : q.dir;
      if (q.p) { petDraw(c, q.p, 0, 2, hop * 0.02, 0.66, sd); if (q.k === 'me' && this.n >= 30) { c.save(); c.translate(0, 2); c.scale(0.66, 0.66); stick(c, 'b6', q.p, 0); c.restore(); } } else { c.save(); c.scale(sd, 1); em(c, q.ch, 0, -42, 66, 1, hop * 0.03); c.restore(); }
      c.fillStyle = q.col; c.beginPath(); c.moveTo(-52, -16); c.quadraticCurveTo(0, 4, 52, -16); c.lineTo(50, 12); c.quadraticCurveTo(0, 30, -50, 12); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-16, 0, 20, 5, 0.12, 0, TAU); c.fill();
      c.strokeStyle = '#2c2540'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(-58, 8); c.quadraticCurveTo(0, 36, 58, 8); c.stroke(); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(sd * 32, 9, 7, 0, TAU); c.fill(); c.restore();
      if (q.k === 'me') { c.fillStyle = '#fff'; c.strokeStyle = '#ff4f6d'; c.lineWidth = 3; const y = q.y - 152 * k + 5 * SIN(this.t * 6); c.beginPath(); c.moveTo(q.x - 13, y); c.lineTo(q.x + 13, y); c.lineTo(q.x, y + 17); c.closePath(); c.fill(); c.stroke(); }
    }
    score() { return [`撞到 ${this.n} 下`, this.n >= 30 ? '碰碰大王就是你！' : this.n >= 12 ? '保險桿都快掉了！' : '安全駕駛模範生（咦？這是碰碰車耶）']; }
  }
  const PLAY = { coaster: Coaster, pirate: Pirate, bumper: Bumper };

  // ════════ 大門口 ════════
  function lobby(c, F, t) {
    c.fillStyle = grad(c, 0, H, '#1a1250', '#5b2a92', '#ff8c7a', '#ffc978'); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { c.globalAlpha = 0.4 + 0.6 * Math.abs(SIN(t + i)); c.fillStyle = '#fff'; c.beginPath(); c.arc((i * 131) % W, (i * 47) % 200, 1.6, 0, TAU); c.fill(); } c.globalAlpha = 1;
    F.fire.forEach(q => { const k = q.t / 1.5; c.globalAlpha = 1 - k; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; c.fillStyle = i % 2 ? q.c : '#fff'; c.beginPath(); c.arc(q.x + COS(a) * 110 * ease(k * 1.3), q.y + SIN(a) * 110 * ease(k * 1.3) + k * k * 40, 4 * (1 - k) + 1, 0, TAU); c.fill(); } }); c.globalAlpha = 1;
    // 摩天輪
    const fx = 180, fy = 235, fr = 140; c.strokeStyle = '#e8d8ff'; c.lineWidth = 12; c.beginPath(); c.moveTo(fx - 70, 430); c.lineTo(fx, fy); c.lineTo(fx + 70, 430); c.stroke(); c.lineWidth = 6; c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.stroke(); c.lineWidth = 3;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 0.25, x = fx + COS(a) * fr, y = fy + SIN(a) * fr; c.strokeStyle = 'rgba(232,216,255,.7)'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(x, y); c.stroke(); c.fillStyle = ['#ff5f8a', '#ffc53e', '#4fc3f0', '#7bd66e', '#b07bf0'][i % 5]; rr(c, x - 17, y, 34, 30, 9); c.fill(); c.fillStyle = '#fff6d8'; c.fillRect(x - 11, y + 6, 22, 10); }
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; c.fillStyle = ['#ffe45e', '#ff8ad0', '#6ff0ff'][(i + Math.floor(t * 4)) % 3]; c.beginPath(); c.arc(fx + COS(a) * fr, fy + SIN(a) * fr, 4, 0, TAU); c.fill(); }
    // 遠處的軌道和海盜船
    c.strokeStyle = '#ff5fa2'; c.lineWidth = 8; c.beginPath(); for (let x = 620; x <= 980; x += 8) c.lineTo(x, 250 + 90 * SIN((x - 620) * 0.022) + 20 * SIN(x * 0.05)); c.stroke(); c.strokeStyle = 'rgba(255,214,232,.5)'; c.lineWidth = 4; for (let x = 640; x < 980; x += 44) { c.beginPath(); c.moveTo(x, 250 + 90 * SIN((x - 620) * 0.022) + 20 * SIN(x * 0.05)); c.lineTo(x, 430); c.stroke(); }
    { const k = (t * 0.16) % 1, x = 620 + k * 360, y = z => 250 + 90 * SIN((z - 620) * 0.022) + 20 * SIN(z * 0.05); [0, 26, 52].forEach((d, i) => { const q = x - d; if (q > 620) { c.fillStyle = ['#ffe45e', '#4fc3f0', '#ff5f6d'][i]; rr(c, q - 11, y(q) - 18, 22, 15, 5); c.fill(); } }); }
    c.fillStyle = '#3d7a52'; c.fillRect(0, 420, W, 120); c.fillStyle = '#e9c79a'; c.beginPath(); c.moveTo(380, 420); c.lineTo(580, 420); c.lineTo(760, H); c.lineTo(200, H); c.fill();
    // 大門
    c.fillStyle = '#e0457b'; [330, 604].forEach(x => { rr(c, x, 200, 30, 224, 6); c.fill(); }); c.fillStyle = '#ffd23f'; rr(c, 300, 130, 364, 82, 24); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); word(c, '汪汪遊樂場', 482, 172, 44, '#b3225b'); for (let i = 0; i < 16; i++) { c.fillStyle = ['#fff', '#ff5fa2', '#1fb6e8'][(i + Math.floor(t * 4)) % 3]; c.beginPath(); c.arc(316 + i * 22.2, i % 2 ? 139 : 203, 4.5, 0, TAU); c.fill(); }
    [[790, '#ff5f6d'], [70, '#4fb6f2']].forEach(([x, col]) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, 340); c.lineTo(x + 76, 396); c.lineTo(x - 76, 396); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : col; c.fillRect(x - 70 + i * 23.4, 396, 23.5, 56); } });
    [[300, 300, '🎈'], [668, 290, '🎈'], [876, 440, '🍿'], [60, 470, '🍦']].forEach(([x, y, ch], i) => em(c, ch, x, y + 6 * SIN(t * 2 + i), 46));
    c.fillStyle = 'rgba(40,20,10,.25)'; [380, 580].forEach(x => { c.beginPath(); c.ellipse(x, 506, 60, 10, 0, 0, TAU); c.fill(); });
    petDraw(c, F.me, 580, 504, 0, 1.08, -1); petDraw(c, F.pal, 380, 504, 0, 1.08, 1);
    if (F.line && F.lineT > 0) { const p = F.line[0], x = p === F.me ? 580 : 380; bubble(c, F.line[1], x + (p === F.me ? 40 : -40), 504 + p.top[1] * 1.08 - 34, p === F.me ? '#2fa86b' : '#f0883e'); }
  }

  // ════════ 搞笑照片 ════════
  const CAPTION = { coaster: ['本日最佳表情', '髮型：龍捲風牌', '笑到假牙飛走', '看起來很冷靜，其實腿軟'], pirate: ['船長，我想回家', '海上男子漢（暈船中）', '今天的午餐差點見面', '報告船長，鞋子不見了'], bumper: ['駕照是用蘿蔔換的', '保險公司不敢接電話', '這不是撞，是擁抱', '交通警察看了直搖頭'] };
  function photo(c, F, t) {
    const R = F.res, col = RIDES[R.id].col, k = ease(t * 2.2);
    c.fillStyle = grad(c, 0, H, '#2a1560', col); c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.07)'; c.rotate(TAU / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(700, -60); c.lineTo(700, 60); c.fill(); } c.restore();
    R.conf.forEach(q => { c.fillStyle = q[3]; c.save(); c.translate((q[0] + 30 * SIN(t * 2 + q[1])) % W, (q[1] + t * q[2]) % (H + 20) - 10); c.rotate(t * 3 + q[0]); c.fillRect(-6, -3, 12, 6); c.restore(); });
    c.save(); c.translate(W / 2, mix(-360, 262, k)); c.rotate(-0.035); c.fillStyle = '#fffdf8'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; rr(c, -250, -222, 500, 440, 12); c.fill(); c.shadowBlur = 0;
    c.save(); rr(c, -226, -198, 452, 312, 6); c.clip(); c.fillStyle = grad(c, -198, 114, '#7fd0ff', '#ffe3a6'); c.fillRect(-226, -198, 452, 312); em(c, RIDES[R.id].ico, 150, -130, 84, 0.35); em(c, RIDES[R.id].ico, -160, -120, 64, 0.3);
    const fit = p => Math.min(1.6, 250 / Math.max(120, -p.top[1])), g = R.gag, two = ['p4'].includes(g);
    [[F.pal, -116, 1, 0.06], [F.me, 116, -1, -0.06]].forEach(([p, x, d, r], i) => { const sc = fit(p); petDraw(c, p, x, 120, r, sc, d); if (g && (two || (i === 1) === R.onMe)) { c.save(); c.translate(x, 120); c.rotate(r); c.scale(sc, sc); stick(c, g, p, 1 + t * 0.2); c.restore(); } });
    c.restore(); c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 32px ${TEXT}`; c.fillText(R.cap, 0, 146); c.font = `bold 21px ${TEXT}`; c.fillStyle = col; c.fillText(`${R.score[0]}　${R.score[1]}`, 0, 188, 470); c.restore();
  }

  // ════════ 畫面 ════════
  let F = null;
  const css = `
.ff{position:fixed;inset:0;z-index:9050;background:#1a1040;color:#fff;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;font:17px/1.5 "Microsoft JhengHei UI","PingFang TC","Noto Sans TC","PuppyEmoji",sans-serif}
.ff-bar{display:flex;align-items:center;gap:10px;padding:8px 14px;padding-top:max(8px,env(safe-area-inset-top));background:#2b1766}.ff-bar b{flex:1;font-size:20px}.ff-tk{background:#ffd23f;color:#4a2f00;border-radius:999px;padding:4px 14px;font-weight:700;white-space:nowrap}
.ff button{font-family:inherit;font-weight:700;border:0;border-radius:16px;min-height:48px;padding:8px 16px;font-size:17px;line-height:1.3;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;background:#fff;color:#3a2560}.ff button:focus-visible{outline:4px solid #6ff0ff;outline-offset:2px}.ff button:disabled{opacity:.5;cursor:default}
.ff canvas{display:block;margin:0 auto;width:min(100%,calc(64vh*960/540));aspect-ratio:960/540;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.ff-p{width:min(100%,1060px);margin:0 auto;padding:12px 14px 20px;box-sizing:border-box}.ff-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}.ff-row>*{flex:1 1 180px}
.ff .ride{color:#fff;min-height:76px;font-size:21px;box-shadow:0 5px 0 rgba(0,0,0,.35)}.ff .ride:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}.ff .ride small{display:block;font-size:14.5px;font-weight:400}
.ff .big{width:100%;min-height:84px;font-size:30px;color:#4a2f00;background:linear-gradient(#ffe45e,#ffb52e);box-shadow:0 6px 0 #b9720c}.ff .big:active{transform:translateY(4px);box-shadow:0 2px 0 #b9720c}
.ff p{margin:8px 2px;text-align:center}.ff-pals{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0 2px;align-items:center}.ff .pal{min-height:44px;padding:4px 14px;font-size:16px;background:#4a2f8f;color:#fff}.ff .pal[aria-pressed=true]{background:#6ff0ff;color:#1a1040}
.ff-book{margin-top:12px;background:#2b1766;border-radius:16px;padding:10px 14px}.ff-book summary{cursor:pointer;font-weight:700;min-height:32px}.ff-book ul{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.ff-book li{background:#3d2780;border-radius:12px;padding:8px 10px;display:flex;gap:10px;align-items:center}.ff-book li i{font-style:normal;font-size:28px;width:36px;text-align:center}.ff-book small{display:block;font-size:14px;color:#d9ccff}
.ff-bar b,.ff-bar button{white-space:nowrap}@media(max-width:520px){.ff-bar span span,.ff-bar b span,.ff-bar button span{display:none}}
@media(max-height:520px){.ff canvas{width:min(100%,calc(58vh*960/540))}.ff .big{min-height:56px;font-size:23px}.ff-p{padding:8px 12px}.ff-bar{padding:4px 12px}}`;

  // o：{ me: 樣子, name, pals: [{ key, name, look }], vip(), state(), save(), onClose() }
  function open(o) {
    if (F) return;
    if (!document.getElementById('ffCss')) { const s = document.createElement('style'); s.id = 'ffCss'; s.textContent = css; document.head.append(s); }
    const el = document.createElement('div'); el.className = 'ff'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '遊樂場');
    el.innerHTML = '<div class="ff-bar"><b>🎡<span> 汪汪遊樂場</span></b><span class="ff-tk"></span><button type="button" data-f="snd"></button><button type="button" data-f="bye">回家</button></div><canvas></canvas><div class="ff-p"></div>';
    document.body.append(el);
    const cv = el.querySelector('canvas'), d = clamp(window.devicePixelRatio || 1, 1, 1.5); cv.width = W * d; cv.height = H * d;
    const c = cv.getContext('2d'), P = el.querySelector('.ff-p'), $ = q => el.querySelector(q);
    F = {
      o, el, mode: 'lobby', ride: null, res: null, t: 0, fire: [], line: null, lineT: 0, calm: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      me: makePet(o.me, o.name), pal: null, palKey: '',
      store() { const S = o.state(); if (!S.fair || typeof S.fair !== 'object' || Array.isArray(S.fair)) S.fair = {}; const q = S.fair; if (!q.g || typeof q.g !== 'object' || Array.isArray(q.g)) q.g = {}; if (q.d !== today()) { q.d = today(); q.n = 0; } if (typeof q.n !== 'number' || !(q.n >= 0)) q.n = 0; return q; },
      left() { return o.vip() ? 99 : Math.max(0, TICKETS - this.store().n); },
      collect(id) { const q = this.store(); if (q.g[id]) return false; if (!o.vip()) { q.g[id] = 1; o.save(); } return true; },
      setPal(k) { const q = o.pals.find(x => x.key === k) || o.pals[0]; this.palKey = q.key; this.pal = makePet(q.look, q.name); mood(this.pal, 'happy', 2); this.talk(this.pal, any([`我是${q.name}，出發！`, '耶！遊樂場！', '我要坐第一排！'])); },
      talk(p, t) { this.line = [p, t]; this.lineT = 2.8; }
    };
    const top = () => { $('.ff-tk').textContent = o.vip() ? '🎫 老師展示' : `🎫 今天剩 ${F.left()} 張`; $('[data-f=snd]').textContent = ''; $('[data-f=snd]').innerHTML = snd.on ? '🔊<span> 聲音開</span>' : '🔇<span> 聲音關</span>'; $('[data-f=snd]').setAttribute('aria-label', snd.on ? '聲音：開' : '聲音：關'); };
    const book = () => { const g = F.store().g, ids = Object.keys(GAGS), n = ids.filter(k => g[k]).length; return `<details class="ff-book"><summary>📒 搞笑圖鑑 ${n}／${ids.length}</summary><ul>${ids.map(k => { const q = GAGS[k]; return `<li><i>${g[k] ? q[1] : '❓'}</i><div><b>${g[k] ? q[2] : '還沒遇到'}</b><small>${RIDES[q[0]].ico} ${g[k] ? q[3] : q[4] ? '祕訣：' + q[4] : RIDES[q[0]].name + '，隨機出現'}</small></div></li>`; }).join('')}</ul></details>`; };
    const menu = () => {
      F.mode = 'lobby'; F.ride = null; F.res = null; snd.play('lobby'); snd.pow = 1; snd.blow(0); top(); const no = F.left() < 1;
      P.innerHTML = `<div class="ff-row">${Object.entries(RIDES).map(([k, r]) => `<button type="button" class="ride" style="background:${r.col}" data-f="go:${k}"${no ? ' disabled' : ''}>${r.ico} ${r.name}<small>${r.hint}</small></button>`).join('')}</div>
        ${no ? '<p><b>今天的票用完了，明天再來玩！</b></p>' : ''}<div class="ff-pals"><span>和誰一起去：</span>${o.pals.map(q => `<button type="button" class="pal" data-f="p:${esc(q.key)}" aria-pressed="${q.key === F.palKey}">${esc(q.name)}</button>`).join('')}</div>${book()}`;
    };
    const go = id => {
      if (!PLAY[id] || F.left() < 1) return; const q = F.store(); if (!o.vip()) { q.n += 1; o.save(); }
      F.mode = 'ride'; F.t = 0; F.ride = new PLAY[id](F); top(); el.scrollTop = 0;
      P.innerHTML = `<button type="button" class="big" data-f="tap">${RIDES[id].btn}</button><p>${RIDES[id].hint}</p>`; P.querySelector('.big').focus({ preventScroll: true });
    };
    const end = () => {
      const r = F.ride, last = r.last && !['b1', 'b2', 'b3', 'b4', 'b5', 'p1', 'p6', 'c6'].includes(r.last) ? r.last : r.n >= 30 ? 'b6' : any(['c1', 'c3', 'c4', 'p3']);
      F.res = { id: r.id, score: r.score(), cap: any(CAPTION[r.id]), gag: last, onMe: last === 'b6' || Math.random() < 0.5, conf: Array.from({ length: 70 }, () => [rnd(0, W), rnd(0, H), rnd(40, 120), any(['#ffe45e', '#ff8ad0', '#6ff0ff', '#7bd66e', '#fff'])]) };
      F.mode = 'photo'; F.t = 0; F.ride = null; snd.blow(0); snd.pow = 1; snd.fx('snap'); snd.play('photo'); [F.me, F.pal].forEach(p => mood(p, 'happy', 99));
      P.innerHTML = `<div class="ff-row">${F.left() > 0 ? `<button type="button" class="ride" style="background:${RIDES[r.id].col}" data-f="go:${r.id}">🔁 再玩一次</button>` : ''}<button type="button" class="ride" style="background:#23855a" data-f="menu">🎡 玩別的</button></div>${book()}`; P.querySelector('button').focus({ preventScroll: true });
    };
    F.go = go; F.end = end; F.menu = menu;
    const tap = () => { if (F && F.ride) F.ride.tap(); };
    const at = ev => { const q = cv.getBoundingClientRect(); return [(ev.clientX - q.left) / q.width * W, (ev.clientY - q.top) / q.height * H]; };
    el.addEventListener('pointerdown', ev => { snd.start(); if (ev.target.closest('.big')) { ev.preventDefault(); tap(); } });
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-f]'); if (!b || b.disabled) return; const v = b.dataset.f; snd.start();
      if (v === 'tap') { if (ev.detail === 0) tap(); return; }   // 滑鼠、手指在 pointerdown 就算了；這裡只接鍵盤
      snd.fx('pop');
      if (v === 'bye') close(); else if (v === 'snd') { snd.toggle(); top(); } else if (v === 'menu') menu(); else if (v.startsWith('go:')) go(v.slice(3)); else if (v.startsWith('p:')) { F.setPal(v.slice(2)); menu(); }
    });
    cv.addEventListener('pointerdown', ev => { const [x, y] = at(ev); if (F.ride) { if (F.ride.id === 'bumper') { try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } F.ride.down(x, y); } else tap(); } else if (F.mode === 'lobby' && y > 300) { const p = x > 480 ? F.me : F.pal; if (Math.abs(x - (p === F.me ? 580 : 380)) < 90) { mood(p, any(['happy', 'dance', 'split']), 2.2); F.talk(p, any(['嘿嘿，走吧走吧！', '我不怕！……應該啦。', '先玩哪一個好呢？', '等一下要吃冰淇淋！'])); snd.fx('boing'); } } });
    cv.addEventListener('pointermove', ev => { if (F.ride) F.ride.move(...at(ev)); }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { if (F && F.ride) F.ride.up(); }));
    F.key = ev => { if (!F) return; const dn = ev.type === 'keydown'; if (F.ride && F.ride.key(ev.key, dn)) { ev.preventDefault(); ev.stopPropagation(); return; } if (!dn) return; if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (F.mode === 'lobby') close(); else menu(); } else if (F.ride && ev.code === 'Space') { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) tap(); } };
    document.addEventListener('keydown', F.key, true); document.addEventListener('keyup', F.key, true);
    F.step = dt => {
      F.t += dt; snd.tick();
      if (F.ride) { F.ride.step(dt); if (F.ride.over) end(); } else { [F.me, F.pal].forEach(p => window.PuppyStage.step(p.w, dt)); if (F.mode === 'lobby') { F.lineT -= dt; if (Math.random() < dt * 0.55) F.fire.push({ x: rnd(260, 900), y: rnd(50, 150), t: 0, c: any(['#ffe45e', '#ff8ad0', '#6ff0ff', '#9dff8a']) }); F.fire.forEach(q => { q.t += dt; }); F.fire = F.fire.filter(q => q.t < 1.5); } }
      if (!F) return; c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.globalAlpha = 1;
      if (F.ride) F.ride.draw(c); else if (F.mode === 'photo') photo(c, F, F.t); else lobby(c, F, F.t);
    };
    const mine = F; F.last = performance.now();
    const loop = now => { if (F !== mine) return; const dt = clamp((now - F.last) / 1000, 0, 0.05); F.last = now; if (!document.hidden) F.step(dt); if (F === mine) F.raf = requestAnimationFrame(loop); };
    F.hide = () => { if (snd.ctx) { if (document.hidden) snd.ctx.suspend(); else snd.ctx.resume(); } }; document.addEventListener('visibilitychange', F.hide);
    F.setPal(o.pals[0].key); snd.start(); menu(); F.raf = requestAnimationFrame(loop); P.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }
  function close() {
    if (!F) return; const f = F; F = null; cancelAnimationFrame(f.raf); document.removeEventListener('keydown', f.key, true); document.removeEventListener('keyup', f.key, true); document.removeEventListener('visibilitychange', f.hide); snd.stop(); f.el.remove(); if (f.o.onClose) f.o.onClose();
  }
  window.PuppyFair = { open, close, isOpen: () => !!F, GAGS, RIDES, TICKETS, _t: { F: () => F, snd, TRACK, SONG } };
})();
