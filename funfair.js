// 《汪汪小精靈 學習小伙伴》🎡 來去遊樂場（v3.166.0，老師 2027-01-01）
// v3.169.0（老師 2027-01-01）：從「益智挑戰」第一個按鈕進來（visit.js 的 openFair），按了才下載這個檔。先到大門口的購票處選和誰去（汪汪、掃同學的 QR、輸入 5 碼），進去以後玩伴不會變。
//   時間＝益智挑戰的每日時間（playtime.js spend），只算設施開始到結束；中途用完也玩到結束，超過的不扣。不限張數。純粹好玩：不給星星、不算作客的時間，每天 TICKETS 張票。
// 一定有伴：預設和汪汪一起去，也可以換成自己的其他夥伴，或今天來作客過的同學寵物（state.fair.pals，只有寵物的樣子，沒有名字和照片）。
// v3.168.0 再加六種（老師 2027-01-01）：🗼 自由落體（看準煞車）、👻 爆笑鬼屋（手電筒照鬼）、🛶 激流獨木舟（左右閃）、☕ 咖啡杯（一直按）、🔨 打地鼠、🎡 摩天輪（點天空放煙火）。對話不要出現內褲之類的梗（老師 2027-01-01）。
// v3.170.0 再加四種要自己操控的（老師 2027-01-01）：🏎️ 瘋狂賽車（左右開、中間衝刺）、🚀 太空大作戰（火箭跟著手指，最後打大魔王）、🏔️ 雪山大逃亡（點一下跳、按住翻跟斗）、🪂 高空跳傘（穿圈圈、開傘、降落靶心）。選單分「自己操控」和「輕鬆坐著玩」兩組。
//   所有設施都會隨機出現誇張表情（react，頭突然變大）和整個畫面的大頭特寫（zoom，遊戲先停 1.2 秒；緊張的時候用 zoomOk 擋掉）。用詞一律用國小生平常會講的話，不要用老闆、加薪、罷工、保險公司這類大人的梗。
// 一開始的三種：🎢 雲霄飛車（按「舉手尖叫」）、🏴‍☠️ 海盜船（按「再高一點」，最後可以翻一圈）、🚗 碰碰車（按住哪裡就開去哪裡，方向鍵也可以）。
// 每次隨機出現搞笑事件（GAGS），看過的收進「搞笑圖鑑」；每種設施有 1 個（第 5 欄有寫祕訣的）要努力才看得到。
// 音樂、音效全部用 Web Audio 當場合成，沒有音檔。閃光都是慢慢亮、慢慢暗，而且每秒不超過 1 次（避免光敏感的孩子不舒服）。
// 紀錄 state.fair = { d: 日期, n: 今天用掉幾張票, g: { 事件代號: 1 }, pals: [{ d, look }] }
(function () {
  'use strict';
  const W = 960, H = 540, TAU = Math.PI * 2, SIN = Math.sin, COS = Math.cos;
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
    haunt: { bpm: 112, lead: 'triangle', k: 'x.......x..x....', s: '....x.......x...', h: '..x...x...x...x.', b: [40, 0, 0, 40, 0, 0, 43, 0, 42, 0, 0, 39, 0, 0, 0, 0, 40, 0, 0, 40, 0, 0, 46, 0, 45, 0, 43, 0, 39, 0, 0, 0], l: [76, 0, 0, 75, 76, 0, 79, 0, 0, 0, 70, 0, 71, 0, 0, 0, 76, 0, 0, 75, 76, 0, 82, 0, 81, 0, 79, 0, 75, 0, 0, 0] },
    flume: { bpm: 140, lead: 'square', k: 'x...x...x...x...', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', b: [43, 0, 43, 50, 0, 43, 50, 0, 48, 0, 48, 55, 0, 48, 55, 0, 45, 0, 45, 52, 0, 45, 52, 0, 50, 0, 50, 45, 0, 50, 42, 0], l: [79, 0, 83, 0, 86, 0, 83, 86, 88, 0, 84, 0, 79, 0, 76, 0, 81, 0, 84, 0, 88, 0, 84, 88, 86, 0, 81, 0, 78, 0, 74, 0], p: [[55, 59, 62], [57, 60, 64]] },
    cup: { bpm: 168, lead: 'triangle', k: 'x.....x.....x...', s: '..x.x...x.x...x.', h: 'x.x.x.x.x.x.x.x.', b: [41, 0, 0, 0, 0, 0, 48, 0, 0, 0, 0, 0, 41, 0, 45, 0, 46, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 48, 0, 36, 0], l: [77, 0, 81, 0, 84, 0, 89, 0, 88, 0, 84, 0, 81, 0, 84, 0, 82, 0, 86, 0, 89, 0, 94, 0, 91, 0, 88, 0, 84, 0, 82, 0], p: [[53, 57, 60], [58, 62, 65]] },
    kart: { bpm: 176, lead: 'sawtooth', k: 'x...x...x...x.x.', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.', b: [40, 40, 52, 40, 40, 52, 40, 52, 43, 43, 55, 43, 43, 55, 43, 55, 45, 45, 57, 45, 45, 57, 45, 57, 47, 47, 59, 47, 47, 59, 47, 59], l: [76, 0, 79, 83, 0, 79, 88, 0, 86, 0, 83, 79, 0, 83, 86, 0, 81, 0, 84, 88, 0, 84, 93, 0, 90, 0, 87, 83, 0, 87, 90, 95] },
    space: { bpm: 152, lead: 'square', k: 'x...x...x...x...', s: '....x..x....x...', h: '..x...x...x...x.', b: [38, 0, 38, 50, 0, 38, 50, 0, 38, 0, 38, 50, 0, 38, 50, 0, 34, 0, 34, 46, 0, 34, 46, 0, 36, 0, 36, 48, 0, 36, 48, 0], l: [74, 77, 81, 86, 81, 77, 74, 0, 74, 77, 81, 88, 86, 81, 77, 0, 70, 74, 77, 82, 77, 74, 70, 0, 72, 76, 79, 84, 88, 84, 79, 76] },
    ski: { bpm: 168, lead: 'square', k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: [45, 0, 45, 52, 0, 45, 52, 0, 41, 0, 41, 48, 0, 41, 48, 0, 43, 0, 43, 50, 0, 43, 50, 0, 40, 0, 40, 47, 0, 40, 47, 44], l: [81, 0, 0, 84, 0, 88, 86, 84, 81, 0, 0, 77, 0, 81, 84, 0, 83, 0, 0, 79, 0, 83, 86, 83, 80, 0, 83, 0, 88, 0, 83, 80] },
    dive: { bpm: 146, lead: 'sawtooth', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', b: [41, 0, 41, 0, 53, 0, 41, 0, 43, 0, 43, 0, 55, 0, 43, 0, 45, 0, 45, 0, 57, 0, 45, 0, 48, 0, 48, 0, 60, 0, 48, 0], l: [77, 0, 81, 0, 84, 0, 0, 89, 86, 0, 83, 0, 79, 0, 0, 83, 84, 0, 88, 0, 93, 0, 0, 91, 88, 0, 84, 0, 91, 0, 88, 84], p: [[53, 57, 60], [57, 60, 64]] },
    mole: { bpm: 150, lead: 'square', k: 'x...x...x...x.x.', s: '..x...x...x...xx', h: '................', b: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 57, 0, 55, 0, 43, 0, 48, 0, 55, 0, 52, 0, 45, 0, 50, 0, 43, 0, 48, 0, 0, 0], l: [72, 72, 0, 76, 0, 79, 0, 76, 77, 77, 0, 81, 79, 0, 0, 0, 84, 84, 0, 79, 0, 76, 0, 73, 74, 0, 77, 74, 72, 0, 84, 0] },
    wheel: { bpm: 88, lead: 'sine', k: 'x.......x.......', s: '................', h: '....x.......x...', b: [48, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0], l: [76, 0, 79, 0, 84, 0, 83, 79, 76, 0, 72, 0, 76, 0, 0, 0, 77, 0, 81, 0, 84, 0, 88, 86, 83, 0, 79, 0, 74, 0, 0, 0], p: [[60, 64, 67], [57, 60, 65]] },
    gate: { bpm: 132, lead: 'square', k: 'x...x...x...x...', s: '....x.......x.x.', h: 'x.x.x.x.x.x.x.x.', b: [48, 0, 43, 0, 48, 0, 43, 0, 53, 0, 48, 0, 53, 0, 48, 0, 55, 0, 50, 0, 55, 0, 50, 0, 48, 0, 43, 0, 48, 0, 0, 0], l: [79, 0, 79, 76, 72, 0, 76, 0, 81, 0, 81, 77, 72, 0, 77, 0, 83, 0, 83, 79, 74, 0, 79, 81, 84, 0, 79, 0, 84, 0, 0, 0], p: [[60, 64, 67], [60, 65, 69]] },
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
      else if (k === 'brake') { this.hiss(0.5, 0.5, 'bandpass', 5200, 1400, t); this.osc('sawtooth', 1500, 480, 0.45, 0.16, t, 4000); }
      else if (k === 'squeak') { this.osc('sine', 900, 1900, 0.09, 0.3, t); this.osc('sine', 1900, 1100, 0.14, 0.3, t + 0.09); }
      else if (k === 'quack') [0, 0.15].forEach(d => this.osc('sawtooth', 520, 300, 0.12, 0.3, t + d, 1500));
      else if (k === 'ghost') { this.osc('sine', 300, 720, 0.5, 0.4, t); this.osc('sine', 720, 240, 0.8, 0.4, t + 0.45); this.osc('triangle', 306, 730, 0.5, 0.2, t); }
      else if (k === 'bonk') { this.osc('square', 760, 240, 0.09, 0.28, t, 2600); this.osc('sine', 240, 70, 0.2, 0.8, t); }
      else if (k === 'pour') { this.hiss(1.8, 0.35, 'bandpass', 900, 1700, t); for (let i = 0; i < 9; i++) this.osc('sine', rnd(380, 640), rnd(700, 980), 0.1, 0.16, t + i * 0.18); }
      else if (k === 'firework') { this.osc('sine', 120, 34, 0.7, 0.75, t); this.hiss(0.5, 0.4, 'lowpass', 2400, 200, t); this.hiss(0.9, 0.14, 'highpass', 5000, 7000, t + 0.18); }
      else if (k === 'zap') this.osc('sine', 900, 1500, 0.05, 0.08, t);
      else if (k === 'zoom') { this.osc('sawtooth', 90, 720, 0.22, 0.3, t, 2200); this.osc('square', 720, 160, 0.5, 0.16, t + 0.2, 1800); this.hiss(0.3, 0.4, 'bandpass', 500, 3800, t); }   // 大頭特寫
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
    c4: ['coaster', '🐦', '小鳥搭便車', '小鳥：我可以坐這裡嗎？'], c5: ['coaster', '🦱', '飛來一頂假髮', '咦？我的頭髮怎麼變這樣？'], c6: ['coaster', '🌙', '月亮摀耳朵', '月亮：拜託小聲一點！', '尖叫衝到 100%'],
    p1: ['pirate', '🐙', '章魚船長', '章魚船長：抓住你們了！'], p2: ['pirate', '🐦', '海鷗的禮物', '噗滋！……那是什麼？'], p3: ['pirate', '💫', '轉到暈船', '我看到三個你……'],
    p4: ['pirate', '🌊', '超級大浪', '嘩啦！變成落湯雞！'], p5: ['pirate', '👟', '釣到破鞋子', '釣到大魚了！……咦？是鞋子？'], p6: ['pirate', '🙃', '翻一圈卡住', '卡……卡住了！口袋的東西都掉光了！', '海盜船盪到最高'],
    b1: ['bumper', '🍌', '滿地香蕉皮', '滑～～～轉轉轉！'], b2: ['bumper', '🎈', '車子變超大', '我變大了！讓開讓開！'], b3: ['bumper', '💨', '喇叭壞掉了', '噗～不是我啦！是喇叭！'],
    b4: ['bumper', '🐔', '一群雞過馬路', '咕咕咕！借過借過！'], b5: ['bumper', '💡', '突然停電', '誰踩到我的尾巴？！'], b6: ['bumper', '👑', '碰碰大王', '全場最會撞的就是你！', '一次撞到 30 下'],
    t1: ['tower', '✈️', '飛機路過', '飛機：這裡是天空，你們怎麼在這裡？'], t2: ['tower', '🥚', '小鳥下蛋了', '你的頭毛好軟，借我當鳥巢！'], t3: ['tower', '🍕', '披薩送到塔頂', '你的披薩來了！……啊，掉下去了。'], t4: ['tower', '🤧', '整座塔打噴嚏', '哈——啾！誰在搔我癢？'], t5: ['tower', '🎯', '煞車大師', '好險！差一點點就撞到地上了！', '停在離地 8 公尺以內'],
    h1: ['haunt', '🪥', '鬼在刷牙', '等一下啦！我還在刷牙！'], h2: ['haunt', '💀', '骷髏熱舞團', '動次動次！一起跳！'], h3: ['haunt', '🧻', '木乃伊沒衛生紙', '請問有人看到我的衛生紙嗎？'], h4: ['haunt', '🪞', '魔鏡魔鏡', '魔鏡：哇！你嚇到我了啦！'], h5: ['haunt', '👻', '換鬼怕你', '鬼：你好可怕，我們不玩了！', '嚇跑 15 隻鬼'],
    w1: ['flume', '🐊', '鱷魚搭便船', '鱷魚：我也要坐船！載我載我！'], w2: ['flume', '🐘', '大象幫你洗澡', '大象：我幫你洗香香！'], w3: ['flume', '🐢', '被烏龜超車', '烏龜：你們划船好慢喔～'], w4: ['flume', '🕳️', '船破洞了', '破洞了！快用尾巴塞住！'], w5: ['flume', '🦆', '鴨子大隊', '呱呱呱！我們跟定你了！', '撿到 10 隻小鴨'],
    u1: ['cup', '🫖', '真的倒奶茶', '等等！這杯裡面有人！'], u2: ['cup', '🧋', '珍珠雨', '下珍珠了！快張開嘴巴！'], u3: ['cup', '🦛', '河馬在泡澡', '河馬：不好意思，這杯有人了。'], u4: ['cup', '🌈', '吐彩虹', '轉太快，吐出彩虹了～'], u5: ['cup', '🛸', '轉到外太空', '太快了！咖啡杯起飛啦！', '轉速衝到 100%'],
    m1: ['mole', '⛑️', '地鼠戴安全帽', '嘿嘿，今天有準備！'], m2: ['mole', '🐹', '地鼠爸爸來了', '是誰在欺負我兒子？'], m3: ['mole', '🪧', '地鼠不玩了', '不要再打了！我們要休息！'], m4: ['mole', '🔨', '換地鼠打你', '每次都是你打我，換我打你！'], m5: ['mole', '🏳️', '地鼠說你贏了', '好啦好啦，你最厲害！', '一次打到 25 分'],
    f1: ['wheel', '🛸', '外星人問路', '請問地球的廁所在哪裡？'], f2: ['wheel', '🍦', '冰淇淋雲', '那朵雲……是冰淇淋吧？是吧？'], f3: ['wheel', '🍱', '小鳥敲窗戶', '叩叩！你們要吃便當嗎？'], f4: ['wheel', '🙀', '卡在半空中', '卡住了！……不過風景好漂亮。'], f5: ['wheel', '🎆', '夜空的大「汪」', '整個天空都在說：汪！', '放 30 發煙火'],
    k1: ['kart', '🦖', '恐龍追賽車', '恐龍：等等我！我也要玩！'], k2: ['kart', '🚽', '車子變馬桶', '咦？我的車怎麼變成馬桶了？'], k3: ['kart', '🍩', '甜甜圈輪胎', '輪胎好香喔！不可以吃！'], k4: ['kart', '🌪️', '龍捲風搭便車', '被捲上天了！轉轉轉～'], k5: ['kart', '🏆', '賽車第一名', '第一名！大家都追不上我！', '賽車跑第一名'],
    s1: ['space', '🐇', '月兔搗麻糬', '月兔：要不要吃麻糬？'], s2: ['space', '🚦', '外星人塞車', '外星人：紅燈啦！大家都不能動！'], s3: ['space', '💨', '火箭放屁', '噗～～火箭吃太多地瓜了！'], s4: ['space', '🍔', '石頭變漢堡', '哇！天上飛來好多漢堡！'], s5: ['space', '🐙', '打敗大魔王', '大魔王：嗚嗚，我要回家找媽媽！', '打敗太空大魔王'],
    n1: ['ski', '⛄', '雪人找鼻子', '雪人：把我的紅蘿蔔鼻子還給我！'], n2: ['ski', '🐧', '企鵝搭便車', '企鵝：載我們一程，謝謝！'], n3: ['ski', '🐻', '熊熊來擊掌', '熊熊：加油！快逃！'], n4: ['ski', '🧊', '凍成大冰塊', '好……好冷……變成冰塊了！'], n5: ['ski', '🌀', '翻跟斗大王', '翻了五圈！我是翻跟斗大王！', '一次滑雪翻滿 5 圈'],
    d1: ['dive', '🍕', '降落傘變披薩', '小鳥：送你們一個披薩降落傘！'], d2: ['dive', '🍭', '棉花糖雲', '這朵雲是甜的！吃一口！'], d3: ['dive', '🌬️', '臉被吹歪了', '風太大了！我的臉～～～'], d4: ['dive', '🐄', '天上有乳牛', '乳牛：哞～我也會飛喔！'], d5: ['dive', '⭕', '穿圈圈高手', '穿過 12 個圈圈！太厲害了！', '跳傘穿過 12 個圈圈']
  };
  // 每一種設施愛做的誇張表情；特寫時喊的話（都用小朋友平常會講的）
  const FACE = { coaster: ['scream', 'wind', 'pop', 'star'], pirate: ['dizzy', 'scream', 'cry'], bumper: ['mad', 'pop', 'star'], tower: ['scream', 'cry', 'pop'], haunt: ['scream', 'pop', 'cry'], flume: ['star', 'scream', 'wind'], cup: ['dizzy', 'pop', 'star'], mole: ['mad', 'star', 'pop'], wheel: ['star', 'pop'], kart: ['wind', 'mad', 'scream'], space: ['mad', 'scream', 'star'], ski: ['scream', 'wind', 'cry'], dive: ['wind', 'scream', 'pop'] };
  const YELL = { scream: ['啊啊啊啊！！', '救命啊！！', '哇～～！！'], dizzy: ['頭好暈～～', '轉轉轉～～'], cry: ['嗚嗚嗚！！', '我要媽媽！'], star: ['太好玩了！！', '好棒喔！！'], pop: ['嚇我一跳！！', '什麼！！'], mad: ['衝啊！！', '看我的！！'], wind: ['風好大～～', '臉歪掉了～～'] };
  const ACT = ['kart', 'space', 'ski', 'dive', 'bumper', 'flume', 'haunt', 'mole', 'tower'];   // 選單分兩組：自己操控的、輕鬆坐著玩的

  const PAD = m => `<span>◀ 左</span><span>${m}</span><span>右 ▶</span>`;
  const RIDES = {
    kart: { name: '瘋狂賽車', ico: '🏎️', pad: true, btn: PAD('🚀 衝刺'), hint: '超車！超車！按住大按鈕的左邊、右邊開車，撿到閃電按中間衝刺。鍵盤用方向鍵。', col: '#3a5a78' },
    space: { name: '太空大作戰', ico: '🚀', btn: '🌈 大絕招！', hint: '按住畫面，火箭就跟著手指飛，會自己發射泡泡。最後有大魔王！鍵盤用方向鍵。', col: '#4a2fb0' },
    ski: { name: '雪山大逃亡', ico: '🏔️', btn: '⬆ 跳！按住翻跟斗', hint: '大雪球在後面追你！按一下跳起來，按住不放就翻跟斗，快落地要放開。', col: '#1f86c9' },
    dive: { name: '高空跳傘', ico: '🪂', pad: true, btn: PAD('🪂 開傘'), hint: '左右飛，穿過圈圈。看到「快開傘」就按中間，再飛到靶心上面。鍵盤用方向鍵。', col: '#c2580f' },
    coaster: { name: '雲霄飛車', ico: '🎢', btn: '🙌 舉手尖叫！', hint: '一直按按鈕或空白鍵，看誰叫得最大聲！', col: '#e0457b' },
    pirate: { name: '海盜船', ico: '🏴‍☠️', btn: '⬆ 再高一點！', hint: '一直按按鈕或空白鍵，越盪越高！', col: '#1f7fb8' },
    bumper: { name: '碰碰車', ico: '🚗', btn: '📣 按喇叭', hint: '按住畫面，車子就往那裡開。鍵盤用方向鍵。', col: '#7a4fd0' },
    tower: { name: '自由落體', ico: '🗼', btn: '🛑 煞車！', hint: '掉到綠色的「煞車區」再按，停得離地面越近越厲害！', col: '#b3452f' },
    haunt: { name: '爆笑鬼屋', ico: '👻', btn: '😱 哇！嚇回去', hint: '手指帶著手電筒走，照到鬼，牠就嚇跑了。鍵盤用方向鍵。', col: '#4d3a8c' },
    flume: { name: '激流獨木舟', ico: '🛶', pad: true, btn: '<span>◀ 左</span><span>⬆ 跳</span><span>右 ▶</span>', hint: '撿小鴨、閃石頭！按住大按鈕的左邊、右邊划船，按中間跳起來。鍵盤用方向鍵。', col: '#14766e' },
    cup: { name: '旋轉咖啡杯', ico: '☕', btn: '🌀 轉快一點！', hint: '一直按按鈕或空白鍵，越轉越快！', col: '#c2417c' },
    mole: { name: '打地鼠', ico: '🔨', btn: '🔨 打最近的', hint: '直接點跑出來的地鼠，別打到夥伴！鍵盤用數字鍵。', col: '#8a5a1f' },
    wheel: { name: '摩天輪', ico: '🎡', btn: '🎆 放煙火', hint: '慢慢看夜景，點天空就會放煙火。', col: '#3b57b8' }
  };

  // ════════ 寵物 ════════
  // ════════ 🤪 誇張表情、大頭、特寫（v3.170.0，老師 2027-01-01：「表情誇張化，甚至瞬間放大頭部到很大，類似特寫」）════════
  // p.big = { k: 表情, t, dur, s: 頭放大幾倍 }：petDraw 畫完以後，把頭那一圈放大再畫一次，再蓋上誇張的五官。每一種設施都通用
  const MUG = ['scream', 'dizzy', 'cry', 'star', 'pop', 'mad', 'wind'];
  const headR = p => clamp(p.head[1] - p.top[1], 26, 46);
  function mug(c, k, t) {   // 畫在頭的中間（原點），頭的半徑當作 40
    const eye = (x, y, rx, ry, px, py, pr) => { c.fillStyle = '#fff'; c.strokeStyle = '#2b1c14'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.stroke(); if (pr) { c.fillStyle = '#2b1c14'; c.beginPath(); c.arc(x + px, y + py, pr, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + px - pr * 0.3, y + py - pr * 0.3, pr * 0.32, 0, TAU); c.fill(); } };
    const mouth = (y, rx, ry, tongue) => { c.fillStyle = '#7a1526'; c.strokeStyle = '#2b1c14'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, y, rx, ry, 0, 0, TAU); c.fill(); c.stroke(); c.save(); c.beginPath(); c.ellipse(0, y, rx - 1, ry - 1, 0, 0, TAU); c.clip(); c.fillStyle = '#ff7f96'; c.beginPath(); c.ellipse(0, y + ry * 0.75 + 2 * SIN(t * 22), rx * 0.8, ry * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-rx, y - ry, rx * 2, ry * 0.3); c.restore(); if (tongue) { const q = 6 * SIN(t * 13); c.strokeStyle = '#2b1c14'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(2, y + 4); c.quadraticCurveTo(tongue * 0.3, y + 34, tongue + q, y + 30 + q); c.stroke(); c.strokeStyle = '#ff7f96'; c.lineWidth = 10.5; c.stroke(); } };
    const j = 1.6 * SIN(t * 45);
    if (k === 'scream') { eye(-15, -10, 14, 17, j, j, 3.4); eye(15, -10, 14, 17, j, -j, 3.4); mouth(25, 13, 17 + 4 * SIN(t * 30)); c.fillStyle = '#7fd4f7'; [-1, 1].forEach(s => { const q = (t * 2) % 1; c.beginPath(); c.ellipse(s * (38 + q * 12), -22 + q * 10, 4, 6.5, s * 0.6, 0, TAU); c.fill(); }); } else if (k === 'dizzy') {
      [-15, 15].forEach((x, i) => { eye(x, -9, 14, 14, 0, 0, 0); c.strokeStyle = '#5a3a9a'; c.lineWidth = 2.6; c.beginPath(); for (let q = 0; q < 26; q++) { const a = q * 0.55 + t * (i ? 9 : -9), r = q * 0.44; c.lineTo(x + COS(a) * r, -9 + SIN(a) * r); } c.stroke(); }); mouth(20, 11, 7, 26);
    } else if (k === 'cry') {
      c.fillStyle = 'rgba(110,205,250,.92)'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 8, -6); c.quadraticCurveTo(s * 50, -22 + 3 * SIN(t * 20), s * 62, 46 + 5 * SIN(t * 17)); c.quadraticCurveTo(s * 34, 30, s * 22, 0); c.fill(); }); c.strokeStyle = '#2b1c14'; c.lineWidth = 4.6; c.lineCap = 'round'; c.lineJoin = 'round'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 25, -17); c.lineTo(s * 9, -9); c.lineTo(s * 25, -1); c.stroke(); }); mouth(22, 17, 13 + 3 * SIN(t * 24));
    } else if (k === 'star') {
      [-16, 16].forEach(x => { c.save(); c.translate(x, -9); c.rotate(0.15 * SIN(t * 9)); const r = 17 + 2 * SIN(t * 14); c.fillStyle = '#ffd23f'; c.strokeStyle = '#b9720c'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; c.lineTo(COS(a) * q, SIN(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore(); }); c.fillStyle = '#7a1526'; c.strokeStyle = '#2b1c14'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-23, 11); c.quadraticCurveTo(0, 17, 23, 11); c.quadraticCurveTo(19, 38, 0, 38); c.quadraticCurveTo(-19, 38, -23, 11); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-20, 13); c.quadraticCurveTo(0, 19, 20, 13); c.lineTo(18, 20); c.quadraticCurveTo(0, 25, -18, 20); c.fill();
    } else if (k === 'pop') {   // 眼睛彈出來
      const d = 20 + 16 * Math.abs(SIN(t * 9)); [-1, 1].forEach(s => { const x = s * (13 + d * 0.75), y = -12 - d * 0.5; c.strokeStyle = '#8a8a9a'; c.lineWidth = 3.4; c.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14; c.lineTo(mix(s * 11, x, q) + (i % 2 ? 4 : -4), mix(-8, y, q)); } c.stroke(); c.fillStyle = '#2b1c14'; c.beginPath(); c.arc(s * 11, -8, 8, 0, TAU); c.fill(); eye(x, y, 16, 16, j, j, 5.5); }); mouth(24, 15, 14, 0);
    } else if (k === 'mad') {
      c.fillStyle = 'rgba(255,60,40,.28)'; c.beginPath(); c.arc(0, 0, 41, 0, TAU); c.fill(); eye(-15, -7, 13, 12, 3, 3, 4.5); eye(15, -7, 13, 12, -3, 3, 4.5); c.fillStyle = '#2b1c14'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 30, -28); c.lineTo(s * 2, -13); c.lineTo(s * 4, -7); c.lineTo(s * 32, -20); c.fill(); }); c.fillStyle = '#fff'; c.strokeStyle = '#2b1c14'; c.lineWidth = 2.8; rr(c, -20 + j, 12, 40, 17, 6); c.fill(); c.stroke(); c.beginPath(); for (let i = -12; i < 20; i += 8) { c.moveTo(i + j, 12); c.lineTo(i + j, 29); } c.moveTo(-20 + j, 20.5); c.lineTo(20 + j, 20.5); c.stroke(); [-1, 1].forEach(s => { const q = (t * 2.2) % 1; c.fillStyle = `rgba(255,255,255,${0.9 * (1 - q)})`; c.beginPath(); c.arc(s * (42 + q * 26), -18 - q * 14, 7 + q * 9, 0, TAU); c.fill(); });
    } else if (k === 'wind') {   // 被風吹到變形
      c.strokeStyle = '#2b1c14'; c.lineWidth = 4; c.lineCap = 'round'; [-16, 16].forEach(x => { c.beginPath(); c.moveTo(x - 11, -8); c.quadraticCurveTo(x, -16 + j, x + 11, -6); c.stroke(); }); const q = 5 * SIN(t * 33); c.fillStyle = '#7a1526'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-38 - q, 6); c.quadraticCurveTo(0, 15, 38 + q, 6); c.quadraticCurveTo(44 + q, 30 + q, 20, 29); c.quadraticCurveTo(0, 34 - q, -20, 29); c.quadraticCurveTo(-44 - q, 30 - q, -38 - q, 6); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (let i = -3; i < 4; i++) { rr(c, i * 9 - 4, 11 - Math.abs(i) * 0.9, 8, 8, 2); c.fill(); } c.fillStyle = '#ff7f96'; c.beginPath(); c.ellipse(0, 27, 15, 4.5, 0, 0, TAU); c.fill();
    }
  }
  const BIGDUR = 1.5, blowup = q => { const a = q.t / 0.16, b = (q.dur - q.t) / 0.18; return 1 + (q.s - 1) * (a < 1 ? ease(a) * 1.18 : Math.min(1, b) * (1 + 0.05 * SIN(q.t * 16))); };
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
    const b = p.big; if (!b || p.raw) return;
    const k = blowup(b), R = headR(p), [hx, hy] = p.head; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sc, sc); c.translate(hx, hy - R * 0.55 * (k - 1)); c.scale(k, k);   // 往上長，才不會蓋住身體
    c.save(); c.beginPath(); c.arc(0, -R * 0.12, R * 1.38, 0, TAU); c.clip(); c.translate(-hx, -hy); p.raw = true; petDraw(c, p, 0, 0, 0, 1, dir); p.raw = false; c.restore();
    if (p.look.pid !== 'dog') c.translate(R * 0.3 * (d.dir < 0 ? -1 : 1), 0); mugAt(c, p, R, b.k, b.t); c.restore();
  }
  const mugAt = (c, p, R, k, t) => { const s = R / 40 * (p.look.pid.startsWith('dog') ? 1 : 1.2); c.scale(s, s); mug(c, k, t); };
  // 整個畫面都是牠的大頭：漫畫放射線＋一句大叫，1.2 秒
  function closeup(c, z, calm) {
    const p = z.p, k = z.t, q = ease(k * 7), out = ease((k - 1.05) * 6), S = 158 / headR(p) * (0.35 + 0.65 * q + (calm ? 0 : 0.16 * SIN(Math.min(1, k * 4) * Math.PI))) * (1 - out * 0.7), [a, b] = { scream: ['#ffe45e', '#ff8a3a'], dizzy: ['#d9c4ff', '#9a6cf0'], cry: ['#bfe9ff', '#4fb6f2'], star: ['#fff0a0', '#ff8ad0'], pop: ['#c9ffd9', '#3fc489'], mad: ['#ffc04a', '#e5322d'], wind: ['#e4f7ff', '#5fb4e8'] }[z.k];
    c.save(); c.globalAlpha = Math.min(1, q * 1.5) * (1 - out); c.fillStyle = a; c.fillRect(0, 0, W, H); c.translate(480, 285); c.fillStyle = b; for (let i = 0; i < 26; i++) { const g = i / 26 * TAU + (calm ? 0 : k * 0.5), w = 0.055 + 0.03 * SIN(i * 3.7); c.beginPath(); c.moveTo(COS(g) * 150, SIN(g) * 150); c.lineTo(COS(g - w) * 760, SIN(g - w) * 760); c.lineTo(COS(g + w) * 760, SIN(g + w) * 760); c.fill(); }
    c.rotate(z.a + (calm ? 0 : 0.03 * SIN(k * 40))); c.save(); c.scale(S, S); c.translate(-p.head[0], -p.head[1]); const was = p.big; p.raw = true; petDraw(c, p, 0, 0, 0, 1); p.raw = false; p.big = was; c.restore();
    c.save(); c.scale(S, S); if (!p.look.pid.startsWith('dog')) c.translate(headR(p) * 0.3 * (p.w.dog.dir < 0 ? -1 : 1), 0); mugAt(c, p, headR(p), z.k, k); c.restore(); c.restore();
    c.save(); c.globalAlpha = 1 - out; word(c, z.text, 480, 478, 92 * (1.5 - 0.5 * q), '#fff', -0.05, '#c2182f'); c.restore();
  }
  // 寵物身上的一點 → 畫面
  const onPet = (q, x, y, rot, sc) => [x + (q[0] * COS(rot) - q[1] * SIN(rot)) * sc, y + (q[0] * SIN(rot) + q[1] * COS(rot)) * sc];
  function bubble(c, t, x, y, col) {
    c.save(); c.font = `bold 24px ${TEXT}`; const w = c.measureText(t).width + 34; x = clamp(x, w / 2 + 8, W - w / 2 - 8); y = clamp(y, 30, H - 30);
    c.fillStyle = '#fffdf8'; c.strokeStyle = col || '#f0883e'; c.lineWidth = 4; rr(c, x - w / 2, y - 22, w, 44, 18); c.fill(); c.stroke(); c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1); c.restore();
  }
  // 黏在臉上、頭上的東西（雲霄飛車、照片共用）；已經移到寵物的座標：原點＝腳底
  function stick(c, id, p, t, dir) {
    const [hx, hy] = p.head, [tx, ty] = p.top;
    if (id === 'c1') {
      c.fillStyle = '#e0a458'; c.beginPath(); c.arc(hx + 4, hy, 33, 0, TAU); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, r = 31 + 5 * SIN(a * 7); c.lineTo(hx + 4 + COS(a) * r, hy + SIN(a) * r); } c.fill();
      [[-16, 30], [3, 40], [20, 26]].forEach(([x, l]) => { rr(c, hx + x, hy + 14, 9, l * clamp(t, 0.2, 1), 5); c.fill(); });
      c.fillStyle = '#4a3b32'; [-9, 15].forEach(x => { c.beginPath(); c.arc(hx + x, hy - 6, 4, 0, TAU); c.fill(); }); c.fillStyle = '#e8443e'; c.beginPath(); c.arc(hx + 3, hy + 4, 6, 0, TAU); c.fill();
    } else if (id === 'c2') em(c, '🐙', hx + 2, hy + 2 + 2 * SIN(t * 9), 78, 1, 0.1 * SIN(t * 7));
    else if (id === 'c3') { em(c, '🧦', hx + 4, hy, 62, 1, 0.5 + 0.1 * SIN(t * 8)); c.strokeStyle = 'rgba(120,170,40,.85)'; c.lineWidth = 4; c.lineCap = 'round'; [-30, 0, 30].forEach((x, i) => { c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(hx + x + 6 * SIN(k * 0.9 + t * 7 + i), hy - 34 - k * 5); c.stroke(); }); } else if (id === 'c4') em(c, '🐦', tx, ty - 14 + 3 * SIN(t * 9), 46, 1, 0.12 * SIN(t * 5));
    else if (id === 'c5') {   // 一頂蓬蓬的假髮
      const q = 3 * SIN(t * 10); c.fillStyle = '#7a3fc0'; for (let i = 0; i < 13; i++) { const a = Math.PI * (0.9 + i / 12 * 1.2); c.beginPath(); c.arc(tx + COS(a) * 44, ty + 20 + SIN(a) * 40 + (i % 2 ? q : -q), 19, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(tx, ty + 2, 42, 32, 0, 0, TAU); c.fill(); c.strokeStyle = '#b98af0'; c.lineWidth = 4; c.lineCap = 'round'; [-32, -11, 11, 32].forEach((d, i) => { c.beginPath(); c.arc(tx + d, ty - 8 + Math.abs(d) * 0.4, 9, i, i + 4.2); c.stroke(); });
    } else if (id === 't2') { c.fillStyle = '#9a6a3c'; c.beginPath(); c.ellipse(tx, ty + 4, 36, 13, 0, 0, TAU); c.fill(); c.strokeStyle = '#d9a45e'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(tx - 36 + i * 12, ty + 8); c.lineTo(tx - 24 + i * 12, ty - 4); c.stroke(); } em(c, '🥚', tx, ty - 14, 40, 1, 0.12 * SIN(t * 9)); } else if (id === 't3') { em(c, '🍕', hx + 4, hy - 4, 84, 1, 2.5 + 0.05 * SIN(t * 7)); } else if (id === 'h3') { c.fillStyle = '#fbf7ea'; c.strokeStyle = '#d5ccb4'; c.lineWidth = 2; c.beginPath(); const q = 6 * SIN(t * 5); c.moveTo(tx + 14, ty - 2); c.quadraticCurveTo(tx + 52, ty + 4, tx + 46 + q, ty + 60); c.quadraticCurveTo(tx + 40, ty + 90, tx + 54 + q, ty + 122); c.lineTo(tx + 30 + q, ty + 124); c.quadraticCurveTo(tx + 16, ty + 90, tx + 22 + q, ty + 60); c.quadraticCurveTo(tx + 26, ty + 22, tx - 4, ty + 16); c.fill(); c.stroke(); em(c, '🧻', tx - 2, ty - 10, 54, 1, 0.1 * SIN(t * 6)); } else if (id === 'w2') { c.fillStyle = '#6fd0f5'; for (let i = 0; i < 7; i++) { const k = (t * 1.2 + i / 7) % 1; c.beginPath(); c.ellipse(hx - 42 + i * 14, hy - 40 + k * 110, 4, 8, 0, 0, TAU); c.fill(); } em(c, '💦', tx + 34, ty + 6, 34); } else if (id === 'w5') em(c, '🦆', tx, ty - 14 + 2 * SIN(t * 6), 50); else if (id === 'u2') { c.fillStyle = '#3a2015'; [[-26, 6], [-12, -4], [4, -8], [19, -3], [30, 8], [-4, -22], [12, -20]].forEach(([x, y]) => { c.beginPath(); c.arc(tx + x, ty + y, 9, 0, TAU); c.fill(); }); c.fillStyle = 'rgba(255,255,255,.6)'; [[-26, 6], [-12, -4], [4, -8], [19, -3], [30, 8], [-4, -22], [12, -20]].forEach(([x, y]) => { c.beginPath(); c.arc(tx + x - 3, ty + y - 3, 2.4, 0, TAU); c.fill(); }); } else if (id === 'u4') { const d = dir || 1, k = clamp(t, 0.1, 1); ['#ff5f6d', '#ffb52e', '#ffe45e', '#54c46a', '#4fb6f2', '#9a6cf0'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = 7; c.lineCap = 'butt'; c.beginPath(); c.moveTo(hx + d * 20, hy + 6 + i * 2); c.quadraticCurveTo(hx + d * (20 + 70 * k), hy - 30 + i * 7, hx + d * (20 + (98 - i * 5) * k), hy + 10 + (80 + i * 2) * k); c.stroke(); }); } else if (id === 'm4') { c.fillStyle = '#ff6f7a'; c.beginPath(); c.ellipse(tx + 4, ty, 19, 22 + 2 * SIN(t * 8), 0, 0, TAU); c.fill(); c.fillStyle = '#ffd6da'; c.beginPath(); c.arc(tx - 2, ty - 8, 5, 0, TAU); c.fill(); em(c, '🩹', tx + 5, ty + 4, 28, 1, 0.5); [0, 1, 2].forEach(i => { const a = t * 4 + i * TAU / 3; em(c, '⭐', tx + COS(a) * 46, ty - 10 + SIN(a) * 13, 22); });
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
      this.faceAt = rnd(4.5, 7); this.zooms = 0;
    }
    zoomOk() { return !this.bell; }   // 正在緊張的時候（要煞車、要開傘）不要突然特寫
    hold() {}
    react(p, k, dur) { if (!p.big) p.big = { k, t: 0, dur: dur || BIGDUR, s: 2.1 }; }
    zoom(p, k, text) { if (this.zo) return; this.zo = { p, k, t: 0, text: text || any(YELL[k]), a: rnd(-0.12, 0.12) }; snd.fx('zoom'); if (k === 'scream' || k === 'wind') snd.fx('scream'); }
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
    clock(c, max, label) { c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, W - (label ? 200 : 130), 18, label ? 180 : 110, 46, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 24px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${label ? label + ' ' : ''}${Math.max(0, Math.ceil(max - this.t))} 秒`, W - (label ? 110 : 75), 42); }
    step(dt) {
      if (this.zo) { this.zo.t += dt; if (this.zo.t > 1.25) this.zo = null; return; }   // 大頭特寫的時候，遊戲先停一下
      if (this.t > this.faceAt && !this.over && this.zoomOk()) { const p = any([this.me, this.pal]), k = any(FACE[this.id]); if (this.zooms < 2 && (this.zooms === 0 || Math.random() < 0.5)) { this.zooms++; this.zoom(p, k); } else this.react(p, k); this.faceAt = this.t + rnd(6, 9); }
      this.dt = dt; this.base(dt); this.run(dt); [this.me, this.pal].forEach(p => window.PuppyStage.step(p.w, dt));
    }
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
    tap() { if (this.over) return; this.taps++; const go = this.s > TRACK.mark.drop; this.cry = Math.min(100, this.cry + (go ? 4 : 1)); snd.fx('scream'); const a = this.cry / 100; this.shout(go ? any(['啊啊啊～', '哇啊啊！', '救命啊～', '呀呼～！', '媽媽～～']) : any(['啊～', '抖抖抖', '哇～']), go ? rnd(300, 660) : rnd(620, 860), go ? rnd(70, 130) : rnd(360, 440), 30 + 34 * a, any(['#e0457b', '#f0883e', '#7a4fd0', '#1f7fb8'])); if (go) { [this.me, this.pal].forEach(p => mood(p, 'happy', 1.2)); this.quake = Math.max(this.quake, 0.3); } if (this.cry >= 100 && !this.moon) { this.moon = this.t; this.gag('c6'); } }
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
    score() { const n = Math.round(this.cry); return [`尖叫 ${n}%`, n >= 100 ? '連月亮都聽到了！' : n >= 60 ? '睡覺的狗狗都被你吵醒了！' : n >= 25 ? '叫得很大聲喔！' : '好安靜喔，你睡著了嗎？']; }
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
    score() { const h = Math.round(clamp((Math.max(this.A, this.best || 0) - 0.18) / 1.57, 0, 1) * 100); return this.full ? ['翻了一整圈！', '口袋的東西都掉光了！'] : [`盪了 ${this.taps} 下`, h && this.taps > 25 ? '手好痠喔！' : '差一點就翻過去了，再用力一點！']; }
  }

  // ════════ 🚗 碰碰車 ════════
  const CAR_T = 32, AR = { x0: 64, x1: W - 64, y0: 170, y1: H - 62 };
  class Bumper extends Ride {
    constructor(F) {
      super(F, 'bumper'); this.aimy = true; this.n = 0; this.gagAt = [5, 13, 21]; this.ev = null; this.keys = {}; this.aim = null; this.things = [];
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
    score() { return [`撞到 ${this.n} 下`, this.n >= 30 ? '碰碰大王就是你！' : this.n >= 12 ? '車子快要散掉了！' : '開得好小心喔！（這是碰碰車耶）']; }
  }
  // ════════ v3.168.0：六個新設施（老師 2027-01-01）════════
  const night = (c, t, a, b, d) => { c.fillStyle = grad(c, 0, H, a, b, d); c.fillRect(-60, -60, W + 120, H + 120); for (let i = 0; i < 50; i++) { c.globalAlpha = 0.35 + 0.6 * Math.abs(SIN(t * 1.4 + i)); c.fillStyle = '#fff'; c.beginPath(); c.arc((i * 173) % W, (i * 67) % 330, 1.1 + i % 3 * 0.6, 0, TAU); c.fill(); } c.globalAlpha = 1; };
  const scene = (t, hold) => ease(t * 2.4) * ease((hold - t) * 2.4);   // 事件的登場、退場

  // ════════ 🗼 自由落體：看準時間煞車，停得離地面越近越厲害 ════════
  const TOP = 60, PX = 26;   // 塔高 60 公尺，1 公尺畫 26 點
  class Tower extends Ride {
    constructor(F) { super(F, 'tower'); this.h = 0; this.v = 0; this.no = 0; this.best = 99; this.log = []; this.sq = 0; this.next(); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    next() { this.no++; this.ph = 'up'; this.pt = 0; this.brake = false; this.gagged = false; this.wait = rnd(0.5, 1.5); snd.play('climb'); this.say = [this.pal, any(['我們可以走樓梯下去嗎？', '下面的人變成螞蟻了……', '我的腳在發抖……', '是誰說要玩這個的？'])]; }
    tap() {
      if (this.over) return; this.taps++;
      if (this.ph === 'fall') { if (!this.brake) { this.brake = true; snd.fx('brake'); this.shout('煞車！！', 480, 150, 64, '#6ff0ff'); } } else if (this.ph === 'up' || this.ph === 'hold') { snd.fx('scream'); this.shout(any(['還沒啦！', '抖抖抖……', '不要往下看！', '媽媽～～']), rnd(260, 700), rnd(120, 220), 38); }
    }
    zoomOk() { return this.ph === 'up' && this.pt > 0.6; }
    land(m) {
      this.ph = 'end'; this.pt = 0; this.v = 0; this.log.push(m); this.best = Math.min(this.best, m === 0 ? 99 : m);
      if (m === 0) { snd.fx('boing'); snd.fx('boom'); this.sq = 1; this.quake = 1; this.shout('ㄉㄨㄞ～～～', 480, 220, 90, '#ffd23f'); this.burst(480, 440, 50, ['#ff8ad0', '#fff', '#ffe45e'], 480); [this.me, this.pal].forEach(p => mood(p, 'shake', 2)); } else {
        snd.fx(m <= 8 ? 'fan' : 'pop'); this.shout(`離地 ${m} 公尺！`, 480, 190, 64, m <= 8 ? '#ffd23f' : '#fff'); [this.me, this.pal].forEach(p => mood(p, 'happy', 2)); if (m <= 8) { this.gag('t5'); this.last = 't5'; this.burst(480, 300, 60, ['#ffe45e', '#6ff0ff', '#fff'], 460); }
      }
    }
    run(dt) {
      this.pt += dt; this.sq = Math.max(0, this.sq - dt * 0.55);
      if (this.ph === 'up') { const s = Math.min(1, this.pt / 1), up = this.no === 1 ? 17 : 24; this.h += up * s * dt; this.clk = (this.clk || 0) + dt; if (this.clk > 0.16) { this.clk = 0; snd.fx('click'); } if (this.h >= TOP) { this.h = TOP; this.ph = 'hold'; this.pt = 0; this.say = null; } } else if (this.ph === 'hold') {
        if (!this.gagged && this.pt > 0.35) { this.gagged = true; this.ev = { id: this.plan[this.no - 1], t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ t1: 'honk', t2: 'pop', t3: 'boing', t4: 'splat' }[this.ev.id]); if (this.ev.id === 't4') this.quake = 1; }
        if (this.pt > 2.5 + this.wait) { this.ph = 'fall'; this.pt = 0; this.v = 0; snd.play('coaster'); snd.fx('drop'); this.quake = 0.8; this.light(0.6); }
      } else if (this.ph === 'fall') {
        if (this.brake) this.v = Math.max(0, this.v - 190 * dt); else this.v = Math.min(52, this.v + 24 * dt);
        this.h -= this.v * dt; this.quake = Math.max(this.quake, this.v / 130);
        if (this.h <= 0) { this.h = 0; this.land(0); } else if (this.brake && this.v <= 0) this.land(Math.max(1, Math.round(this.h)));
      } else if (this.pt > 2.5) { if (this.no < 3) this.next(); else this.over = true; }
      if (this.ev) { this.ev.t += dt; if (this.ev.t > 3.6) this.ev = null; }
      snd.blow(this.ph === 'fall' ? clamp(this.v / 52, 0, 1) : this.h / TOP * 0.2);
    }
    draw(c) {
      const T = this.t, hi = this.h / TOP, cam = Math.max(0, this.h * PX - 170), Y = m => 470 - m * PX + cam, e = this.ev;   // Y(公尺)＝畫面高度
      night(c, T, hi > 0.6 ? '#0b0a35' : '#1a1250', '#4a2a90', '#ff8c7a'); c.save(); this.shake(c);
      em(c, '🌙', 800, 90 + cam * 0.05, 70);
      for (let i = 0; i < 9; i++) { const x = (i * 211 + T * 12) % 1160 - 100, y = Y(18 + i * 5.4); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(x, y, 80, 20, 0, 0, TAU); c.ellipse(x + 34, y - 14, 44, 22, 0, 0, TAU); c.fill(); }
      for (let i = 0; i < 12; i++) { const x = i * 84 - 20, hh = 90 + (i * 53) % 130, y = 470 + cam * 0.72; c.fillStyle = ['#2b1c66', '#35217a', '#241858'][i % 3]; c.fillRect(x, y - hh, 74, hh + 200); c.fillStyle = '#ffe9a0'; for (let k = 0; k < 9; k++) if ((i * 7 + k * 5) % 3) c.fillRect(x + 10 + k % 3 * 20, y - hh + 14 + Math.floor(k / 3) * 26, 10, 12); }
      // 塔、刻度、煞車區
      c.fillStyle = '#d9d2f2'; c.fillRect(424, Y(TOP + 5), 14, (TOP + 5) * PX); c.fillRect(522, Y(TOP + 5), 14, (TOP + 5) * PX); c.strokeStyle = '#a79bd0'; c.lineWidth = 5;
      for (let m = Math.max(0, Math.floor((cam - 120) / PX / 3) * 3); m < Math.min(TOP + 4, (cam + 560) / PX); m += 3) { c.beginPath(); c.moveTo(431, Y(m)); c.lineTo(529, Y(m + 3)); c.moveTo(529, Y(m)); c.lineTo(431, Y(m + 3)); c.stroke(); if (m % 6 === 0) { c.fillStyle = '#fff'; c.font = `bold 22px ${TEXT}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(`${m}`, 412, Y(m)); } c.fillStyle = ['#ffe45e', '#ff8ad0', '#6ff0ff'][(m / 3 + Math.floor(T * 5)) % 3]; c.beginPath(); c.arc(431, Y(m), 6, 0, TAU); c.arc(529, Y(m), 6, 0, TAU); c.fill(); }
      c.fillStyle = '#3ee08a'; c.fillRect(420, Y(16), 22, 8 * PX); c.fillRect(518, Y(16), 22, 8 * PX); [212, 748].forEach(x => word(c, '煞車區', x, Y(12), 32, '#16804a'));
      // 塔頂
      c.fillStyle = '#e0457b'; rr(c, 396, Y(TOP + 6.6), 168, 46, 14); c.fill(); word(c, '別往下看', 480, Y(TOP + 6.6) + 24, 26, '#fff', 0, '#a3204f');
      // 地面和大氣墊
      c.fillStyle = '#2f6b47'; c.fillRect(-60, Y(0) + 34, W + 120, 400); const q = this.sq * Math.abs(COS(this.sq * 20)); c.fillStyle = '#ff6fa8'; rr(c, 250, Y(0) + 6 + q * 24, 460, 46 - q * 20, 22); c.fill(); c.fillStyle = '#ffd0e4'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(290 + i * 63, Y(0) + 12 + q * 24, 24, 9, 0, 0, TAU); c.fill(); }
      // 座椅
      const gy = Y(this.h), fall = this.ph === 'fall' ? clamp(this.v / 40, 0, 1) : 0; c.fillStyle = '#7a4fd0'; rr(c, 330, gy - 128, 300, 30, 12); c.fill(); rr(c, 404, gy - 110, 152, 104, 12); c.fill();
      [[this.pal, 330, 1], [this.me, 630, -1]].forEach(([p, x, d], i) => {
        c.fillStyle = '#4a2f8f'; rr(c, x - 52, gy - 106, 104, 96, 18); c.fill(); const y = gy - 12 - fall * 10; c.save(); c.translate(x, y); c.scale(1 + this.sq * 0.35, (1 - this.sq * 0.4) * (1 + fall * 0.14)); petDraw(c, p, 0, 0, fall * SIN(T * 40) * 0.04, 0.8, d); if (e && (i === 1) === (this.no % 2 === 0) && (e.id === 't2' || e.id === 't3') && e.t > 0.7) { c.scale(0.8, 0.8); stick(c, e.id, p, e.t); } c.restore();
        c.fillStyle = '#ffd23f'; rr(c, x - 54, gy - 16, 108, 15, 7); c.fill(); c.strokeStyle = '#ffb52e'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 46, gy - 14); c.lineTo(x - 46, gy - 76); c.moveTo(x + 46, gy - 14); c.lineTo(x + 46, gy - 76); c.stroke();
      });
      if (fall > 0.2) { c.strokeStyle = `rgba(255,255,255,${0.5 * fall})`; c.lineWidth = 4; for (let i = 0; i < 16; i++) { const x = (i * 137) % W, y = (i * 211 - T * 1500) % 640; c.beginPath(); c.moveTo(x, (y + 640) % 640 - 50); c.lineTo(x, (y + 640) % 640 + 30); c.stroke(); } }
      if (e) { const k = scene(e.t, 3.6); if (e.id === 't1') { const x = mix(1150, -200, e.t / 3.4); em(c, '✈️', x, gy - 150, 190, 1, -2.3); bubble(c, '乘客：嗨～你們好嗎？', clamp(x, 480, 760), 50, '#1f7fb8'); } else if (e.id === 't2') em(c, '🐦', this.no % 2 ? 330 : 630, gy - 190 - 60 * (1 - k), 66); else if (e.id === 't3') { em(c, '🎈', 480, gy - 260 - 120 * (1 - k), 110); em(c, '🍕', 480, gy - 160 - 120 * (1 - k), 74); } else if (e.id === 't4') word(c, '哈——啾！', 480, gy - 190, 80 * k + 1, '#6ff0ff', 0.06 * SIN(T * 40), '#123a66'); }
      if (this.say && this.ph === 'up' && this.pt > 0.6 && this.pt < 3.2) bubble(c, this.say[1], 330, gy - 170, '#f0883e');
      if (this.ph === 'hold' && this.pt > 2) word(c, '要掉囉', 480, gy - 60, 40, '#fff', 0, '#4a2f8f');
      c.restore();
      this.meter(c, `第 ${this.no} 次／3　高度 ${Math.round(this.h)} 公尺`, hi, this.h < 16 && this.ph === 'fall' ? '#3ee08a' : '#ffd23f'); if (this.best < 99) { c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, W - 250, 18, 230, 46, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 22px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`最近：離地 ${this.best} 公尺`, W - 135, 42); } this.top(c);
    }
    score() { return this.best < 99 ? [`停在離地 ${this.best} 公尺`, this.best <= 8 ? '煞車好厲害！差一點點就撞到了！' : '再晚一點點煞車，會更刺激！'] : ['三次都撞上氣墊', '沒關係，氣墊說它很開心！']; }
  }

  // ════════ 👻 爆笑鬼屋：用手電筒找鬼，照到牠就被嚇跑 ════════
  const HAUNT_T = 32, SPOOK = ['👻', '🎃', '🦇', '👻', '💀', '👽'];
  class Haunt extends Ride {
    constructor(F) { super(F, 'haunt'); this.aimy = true; this.n = 0; this.lx = 560; this.ly = 250; this.keys = {}; this.g = []; this.re = 0.8; this.gagAt = [5, 14, 23]; this.cool = 0; snd.play('haunt'); [this.me, this.pal].forEach(p => mood(p, 'sit')); this.say = { p: this.pal, t: 0, s: '你……你走前面。' }; }
    tap() { if (this.over || this.cool > 0) return; this.taps++; this.cool = 0.9; snd.fx('scream'); this.shout('哇！！', 250, 250, 70, '#ffd23f'); mood(this.me, 'happy', 0.8); const q = this.g.filter(z => !z.run).sort((a, b) => b.t - a.t)[0]; if (q) this.scare(q); }
    down(x, y) { this.move(x, y); } move(x, y) { this.lx = clamp(x, 0, W); this.ly = clamp(y, 0, H); }
    key(k, on) { if (!/^Arrow/.test(k)) return false; this.keys[k] = on; return true; }
    scare(q) { q.run = 0.01; this.n++; snd.fx('squeak'); this.shout(any(['媽呀！', '嚇死我了！', '好亮！', '我不玩了！', '不要照我！']), q.x, q.y - 50, 34, '#9dff8a'); this.burst(q.x, q.y, 14, ['#c9b6ff', '#fff', '#9dff8a'], 260); if (this.n === 15) { this.gag('h5'); this.last = 'h5'; snd.fx('fan'); } }
    run(dt) {
      const K = this.keys, v = 620 * dt; this.lx = clamp(this.lx + ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) * v, 0, W); this.ly = clamp(this.ly + ((K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0)) * v, 0, H);
      this.cool = Math.max(0, this.cool - dt); this.re -= dt;
      if (this.re <= 0 && this.g.length < 4 && this.t < HAUNT_T - 2 && !(this.ev && this.ev.t < 3.4)) { this.re = rnd(0.5, 1.2); let x, y, k = 0; do { x = rnd(330, 900); y = rnd(110, 430); } while (k++ < 12 && this.g.some(q => Math.hypot(q.x - x, q.y - y) < 130)); this.g.push({ x, y, t: 0, lit: 0, ch: any(SPOOK), s: rnd(0, 6) }); }
      this.g.forEach(q => {
        q.t += dt; if (q.run) { q.run += dt; q.y -= 260 * dt; q.x += SIN(q.run * 20) * 6; return; }
        if (Math.hypot(q.x - this.lx, q.y - this.ly) < 92) { q.lit += dt; if (q.lit > 0.28) this.scare(q); }
        if (q.t > 5.5) { q.run = 0.01; q.boo = true; snd.fx('ghost'); this.quake = 0.6; this.shout('嚇到你了吧！', q.x, q.y, 46, '#c9b6ff'); [this.me, this.pal].forEach(p => mood(p, 'shake', 1)); this.say = { p: any([this.me, this.pal]), t: 0, s: any(['哇啊啊！', '我要媽媽……', '抱緊我！', '我沒有怕，是地在抖。']) }; }
      });
      this.g = this.g.filter(q => !(q.run > 0.8));
      if (this.gagAt.length && this.t > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; this.g = this.g.filter(q => Math.abs(q.x - 620) > 190); snd.fx({ h1: 'squeak', h2: 'boing', h3: 'pop', h4: 'ghost' }[this.ev.id]); }
      if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.2) this.ev = null; } if (this.say && typeof this.say === 'object') { this.say.t += dt; if (this.say.t > 2.2) this.say = null; }
      snd.blow(0.05); if (this.t > HAUNT_T) { if (!this.bell) { this.bell = this.t; snd.fx('fan'); this.shout('逃出來了！', 480, 240, 84, '#ffd23f'); this.g = []; } if (this.t - this.bell > 1.8) this.over = true; }
    }
    draw(c) {
      const T = this.t, e = this.ev, out = this.bell ? ease((T - this.bell) * 1.4) : 0, X = T * 90;
      c.fillStyle = grad(c, 0, H, '#3d2a63', '#5c3a78'); c.fillRect(0, 0, W, H); c.save(); this.shake(c);
      for (let i = -1; i < 8; i++) { const x = i * 150 - X % 150, k = Math.floor(X / 150) + i; c.fillStyle = '#54346e'; c.fillRect(x, 0, 74, 420); c.fillStyle = '#c9a24a'; if (k % 3 === 0) { rr(c, x + 82, 90, 62, 78, 6); c.fill(); em(c, ['👵', '🐱', '🧻'][Math.abs(k) % 3], x + 113, 130, 40); } else if (k % 3 === 1) em(c, '🕯️', x + 113, 150 + 2 * SIN(T * 6 + k), 46); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; if (k % 4 === 0) { [0, 1, 2].forEach(r => { c.beginPath(); c.arc(x, 0, 24 + r * 20, 0, Math.PI / 2); c.stroke(); }); em(c, '🕷️', x + 40, 60 + 22 * SIN(T * 2 + k), 30); } }
      c.fillStyle = '#2a1a3d'; c.fillRect(-60, 420, W + 120, 200); c.strokeStyle = '#8d7aa8'; c.lineWidth = 7; c.beginPath(); c.moveTo(-60, 478); c.lineTo(W + 60, 478); c.stroke(); for (let i = 0; i < 15; i++) { c.fillStyle = '#5e4630'; c.fillRect(i * 74 - X % 74, 482, 36, 11); }
      this.g.forEach(q => { const s = 84 * ease(q.t * 4) * (q.boo ? 1 + q.run * 1.6 : 1); if (s > 1) em(c, q.ch, q.x, q.y + 8 * SIN(T * 3 + q.s), s, q.run ? 1 - q.run / 0.8 : 1, 0.12 * SIN(T * 4 + q.s)); });
      if (e) this.skit(c, e);
      // 車子
      const by = Math.abs(SIN(T * 12)) * 3; c.save(); c.translate(0, -by); petDraw(c, this.pal, 104, 452, 0, 0.84, 1); petDraw(c, this.me, 206, 452, 0, 0.84, 1);
      c.fillStyle = '#8b3fd0'; c.beginPath(); c.moveTo(36, 420); c.quadraticCurveTo(160, 440, 282, 414); c.lineTo(266, 472); c.lineTo(52, 472); c.closePath(); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(272, 436, 9, 0, TAU); c.fill(); word(c, '不怕號', 156, 452, 22, '#fff', 0, '#5a2490'); c.fillStyle = '#1b1030'; [88, 230].forEach(x => { c.beginPath(); c.arc(x, 474, 14, 0, TAU); c.fill(); }); c.restore();
      // 黑暗：手電筒和車燈的地方挖洞（獨立一張畫布）
      const D = this.dk || (this.dk = Object.assign(document.createElement('canvas'), { width: W / 2, height: H / 2 })), g = D.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W / 2, H / 2); g.fillStyle = `rgba(8,4,24,${0.93 * (1 - out)})`; g.fillRect(0, 0, W / 2, H / 2); g.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => { const k = g.createRadialGradient(x / 2, y / 2, r / 6, x / 2, y / 2, r / 2); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(0.7, `rgba(0,0,0,${a * 0.9})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.beginPath(); g.arc(x / 2, y / 2, r / 2, 0, TAU); g.fill(); };
      hole(160, 390, 190, 0.85); hole(this.lx, this.ly, 135, 1); if (e) hole(620, 270, 280 * scene(e.t, 4.2) + 1, 0.96);
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,240,170,.07)'; c.restore(); c.drawImage(D, -60, -34, W + 120, H + 68);
      if (!out) { c.fillStyle = 'rgba(255,243,170,.13)'; c.beginPath(); c.moveTo(250, 400); const a = Math.atan2(this.ly - 400, this.lx - 250) + Math.PI / 2; c.lineTo(this.lx + COS(a) * 110, this.ly + SIN(a) * 110); c.lineTo(this.lx - COS(a) * 110, this.ly - SIN(a) * 110); c.fill(); }
      // 黑暗裡只看得到眼睛
      if (!out) this.g.forEach(q => { if (q.run || q.t < 0.4) return; const bl = (T * 0.6 + q.s) % 1 < 0.07 ? 0.12 : 1; c.fillStyle = '#fff27a'; [-13, 13].forEach(d => { c.beginPath(); c.ellipse(q.x + d, q.y - 4 + 8 * SIN(T * 3 + q.s), 8, 11 * bl, 0, 0, TAU); c.fill(); }); c.fillStyle = '#1b1030'; [-13, 13].forEach(d => { c.beginPath(); c.arc(q.x + d, q.y - 2 + 8 * SIN(T * 3 + q.s), 4 * bl, 0, TAU); c.fill(); }); });
      if (this.say && this.say.p) { const me = this.say.p === this.me; bubble(c, this.say.s, me ? 250 : 130, 452 + this.say.p.top[1] * 0.84 - 30, me ? '#2fa86b' : '#f0883e'); }
      c.restore(); this.meter(c, `嚇跑 ${this.n} 隻`, this.n / 15, '#9dff8a'); this.clock(c, HAUNT_T); this.top(c);
    }
    skit(c, e) {
      const k = scene(e.t, 4.2), T = this.t, x = 620, y = 300 + 260 * (1 - k);
      if (e.id === 'h1') { em(c, '👻', x, y, 190, 1, 0.05 * SIN(T * 9)); em(c, '🪥', x + 62 + 12 * SIN(T * 16), y + 22, 84, 1, -0.3); [0, 1, 2, 3].forEach(i => { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x + 20 + i * 14, y + 50 + 4 * SIN(T * 7 + i), 9, 0, TAU); c.fill(); }); } else if (e.id === 'h2') [-120, 0, 120].forEach((d, i) => { const a = SIN(T * 7 + i); em(c, '💀', x + d + a * 16, y - 50 - Math.abs(a) * 26, 92, 1, a * 0.3); c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; const q = y - 4 - Math.abs(a) * 26, X = x + d + a * 16; c.beginPath(); c.moveTo(X, q); c.lineTo(X, q + 66); c.moveTo(X - 36, q + 16 - a * 26); c.lineTo(X, q + 22); c.lineTo(X + 36, q + 16 + a * 26); c.moveTo(X - 22 - a * 9, q + 112); c.lineTo(X, q + 66); c.lineTo(X + 22 - a * 9, q + 112); c.stroke(); }); else if (e.id === 'h3') {
        c.fillStyle = '#fbf7ea'; c.strokeStyle = '#d5ccb4'; c.lineWidth = 3; rr(c, x - 56, y - 110, 112, 210, 46); c.fill(); c.stroke(); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x - 54, y - 84 + i * 24); c.lineTo(x + 54, y - 96 + i * 24 + 8 * (i % 2)); c.stroke(); } c.fillStyle = '#2b1c3d'; rr(c, x - 38, y - 78, 76, 26, 12); c.fill(); c.fillStyle = '#fff27a'; [-16, 16].forEach(d => { c.beginPath(); c.arc(x + d + 4 * SIN(T * 3), y - 65, 7, 0, TAU); c.fill(); }); em(c, '🧻', x - 104, y + 30, 74, 1, -0.2); c.strokeStyle = '#fbf7ea'; c.lineWidth = 16; c.beginPath(); c.moveTo(x + 50, y + 60); c.quadraticCurveTo(x + 120, y + 40 + 20 * SIN(T * 5), x + 190, y + 80); c.stroke();
      } else if (e.id === 'h4') { c.fillStyle = '#c9a24a'; rr(c, x - 104, y - 150, 208, 270, 100); c.fill(); c.fillStyle = '#a9dcf0'; rr(c, x - 86, y - 132, 172, 234, 84); c.fill(); c.save(); rr(c, x - 86, y - 132, 172, 234, 84); c.clip(); petDraw(c, this.me, x, y + 92, 0.05 * SIN(T * 8), 1.1, -1); c.restore(); em(c, '💦', x + 76, y - 92, 44); }
    }
    score() { return [`嚇跑 ${this.n} 隻`, this.n >= 15 ? '現在換鬼怕你了！' : this.n >= 7 ? '鬼說：他好兇喔！' : '鬼說：下次再來玩喔～']; }
  }

  // ════════ 🛶 激流獨木舟：左右閃石頭、撿小鴨，最後衝下大瀑布 ════════
  const FLUME_T = 25;
  class Flume extends Ride {
    constructor(F) { super(F, 'flume'); this.aimy = true; this.x = 0; this.vx = 0; this.aim = null; this.keys = {}; this.pads = {}; this.lean = 0; this.n = 0; this.ob = []; this.re = 0.6; this.gagAt = [4.5, 11.5, 18]; this.wet = 0; snd.play('flume'); snd.fx('splash'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    tap() { if (this.over) return; this.taps++; this.hop = this.hop > 0 ? this.hop : 0.75; snd.fx('boing'); }
    // 大按鈕（老師 2027-01-01）：左、右各三分之一按住划船，按鈕跟著往那邊斜；中間三分之一跳。一根手指划、另一根跳也可以
    pad(id, u, first) { if (u === null) { delete this.pads[id]; return; } const z = u < 1 / 3 ? -1 : u > 2 / 3 ? 1 : 0; this.pads[id] = z; if (first && (!z || this.fall !== undefined) && !(this.hop > 0)) this.tap(); }
    side() { const K = this.keys, v = Object.values(this.pads); return clamp((K.ArrowRight || v.includes(1) ? 1 : 0) - (K.ArrowLeft || v.includes(-1) ? 1 : 0), -1, 1); }
    down(x, y) { this.aim = x; if (this.fall !== undefined) this.tap(); } move(x) { if (this.aim !== null) this.aim = x; } up() { this.aim = null; }
    zoomOk() { return this.fall === undefined && !(this.hop > 0); }
    key(k, on) { if (!/^Arrow/.test(k)) return false; if (k === 'ArrowUp' && on && !(this.hop > 0)) this.tap(); this.keys[k] = on; return true; }
    run(dt) {
      const sd = this.side(); if (sd !== this.lean) { this.lean = sd; const b = F && F.el.querySelector('.big.pad'); if (b) { b.classList.toggle('l', sd < 0); b.classList.toggle('r', sd > 0); } }
      this.hop = Math.max(0, (this.hop || 0) - dt); this.wet = Math.max(0, this.wet - dt);
      if (this.fall !== undefined) {   // 大瀑布
        const was = this.fall; this.fall += dt; const f = this.fall, hit = (a, fn) => { if (was < a && f >= a) fn(); };
        hit(0.1, () => { snd.fx('rise'); this.shout('前面沒有路了！！', 480, 130, 56, '#ffd23f'); }); hit(1.9, () => { snd.fx('drop'); this.light(0.7); this.shout('哇啊啊啊～', 650, 90, 64, '#ffd23f'); [this.me, this.pal].forEach(p => mood(p, 'happy', 2)); });
        hit(3.1, () => { snd.fx('boom'); snd.fx('splash'); this.quake = 1; this.burst(560, 430, 130, ['#6fd0f5', '#c9f0ff', '#fff'], 760); this.shout('嘩啦啦！！', 500, 200, 100, '#6ff0ff'); this.wet = 9; snd.play('photo'); }); if (f > 5.4) this.over = true; snd.blow(f < 3.1 ? f / 3.1 : 0.1); return;
      }
      let d = sd; if (!d && this.aim !== null) d = clamp((this.aim - 480 - this.x) / 60, -1, 1);
      this.vx += d * 1900 * dt; this.vx *= Math.exp(-dt * 3.6); this.x = clamp(this.x + this.vx * dt, -290, 290);
      this.re -= dt; if (this.re <= 0 && this.t < FLUME_T - 1.5) { this.re = rnd(0.42, 0.72); const k = Math.random(); this.ob.push({ x: rnd(-290, 290), z: 0, k: k < 0.6 ? 'duck' : k < 0.92 ? 'rock' : 'log' }); }
      const v = 0.42 + this.t * 0.006; this.ob.forEach(q => {
        q.z += v * dt; if (q.hit || q.z < 0.9 || q.z > 1.03 || Math.abs(q.x - this.x) > (q.k === 'duck' ? 86 : 72)) return;
        if (q.k === 'duck') { q.hit = true; this.n++; snd.fx('quack'); this.shout(any(['呱！', '呱呱！', '+1']), 480 + this.x, 300, 40, '#ffd23f'); if (this.n === 10) { this.gag('w5'); this.last = 'w5'; snd.fx('fan'); } } else if (!(this.hop > 0.12)) { q.hit = true; snd.fx('hit'); snd.fx('splash'); this.quake = 0.8; this.vx = (this.x > q.x ? 1 : -1) * 420; this.shout(any(['唉唷！', '石頭說：看路！', '扣！']), 480 + this.x, 300, 48, '#ff8ad0'); this.burst(480 + this.x, 440, 24, ['#6fd0f5', '#fff'], 360); this.wet = 1.4; [this.me, this.pal].forEach(p => mood(p, 'shake', 0.9)); }
      }); this.ob = this.ob.filter(q => q.z < 1.35 && !(q.hit && q.k === 'duck'));
      if (this.gagAt.length && this.t > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ w1: 'honk', w2: 'splash', w3: 'rise', w4: 'pour' }[this.ev.id]); if (this.ev.id === 'w2') this.wet = 4; }
      if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.2) this.ev = null; } snd.blow(0.22); if (this.t > FLUME_T) { this.fall = 0; this.ob = []; this.ev = null; }
    }
    boat(c, x, y, rot, sc) {
      const e = this.ev; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
      const put = (p, dx, d) => { petDraw(c, p, dx, 8, 0, 0.84, d); if (this.wet > 0) { c.save(); c.translate(dx, 8); c.scale(0.84, 0.84); stick(c, 'w2', p, this.t); c.restore(); } }; put(this.pal, -58, 1); put(this.me, 62, 1); if (e && e.id === 'w1') em(c, '🐊', 176, -30 - 10 * SIN(this.t * 6), 108 * scene(e.t, 4.2) + 1);
      c.fillStyle = '#a8622f'; c.beginPath(); c.moveTo(-168, -34); c.quadraticCurveTo(-130, 48, -60, 50); c.lineTo(70, 50); c.quadraticCurveTo(150, 46, 178, -40); c.quadraticCurveTo(90, -8, 0, -8); c.quadraticCurveTo(-100, -8, -168, -34); c.fill(); c.strokeStyle = '#7a431c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-140, 8); c.quadraticCurveTo(0, 28, 150, 4); c.stroke(); word(c, '划船小高手', 2, 26, 24, '#fff', 0, '#7a431c');
      if (e && e.id === 'w4') { const k = scene(e.t, 4.2); c.fillStyle = '#6fd0f5'; [-100, -10, 90].forEach((d, i) => { c.beginPath(); c.moveTo(d - 7, 20); c.quadraticCurveTo(d - 40, -90 * k - 20 * SIN(this.t * 9 + i), d - 60, 10); c.quadraticCurveTo(d - 20, -60 * k, d + 7, 20); c.fill(); }); } c.restore();
    }
    draw(c) { c.save(); this.shake(c); if (this.fall !== undefined) this.drop(c); else this.river(c); c.restore(); this.meter(c, `撿到 ${this.n} 隻小鴨`, this.n / 10, '#ffd23f'); if (this.fall === undefined) this.clock(c, FLUME_T, '離瀑布'); this.top(c); }
    river(c) {
      const T = this.t, e = this.ev, sway = 46 * SIN(T * 0.7); c.fillStyle = grad(c, 0, 210, '#4fb8f0', '#c9f0ff'); c.fillRect(-60, -60, W + 120, 290); em(c, '☀️', 130, 130, 74);
      c.fillStyle = '#4e9a5c'; c.beginPath(); c.moveTo(-60, 220); for (let x = -60; x <= 1040; x += 40) c.lineTo(x, 168 + 30 * SIN(x * 0.013 + 1) - sway * 0.3); c.lineTo(1040, 230); c.fill(); c.fillStyle = '#3f8a4c'; c.fillRect(-60, 200, W + 120, 420);
      const S = z => 0.2 + 0.8 * z * z, P = (x, z) => [480 + x * S(z) * 1.05 + sway * (1 - z), 200 + 268 * (S(z) - 0.2) / 0.8];
      c.fillStyle = '#2f9ad8'; c.beginPath(); c.moveTo(...P(-400, 0)); c.lineTo(...P(-400, 1.4)); c.lineTo(...P(400, 1.4)); c.lineTo(...P(400, 0)); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 26; i++) { const z = ((i * 0.137 + T * 0.5) % 1.3), x = (i * 197) % 740 - 370, [a, b] = P(x, z); c.lineWidth = 5 * S(z); c.beginPath(); c.moveTo(a - 26 * S(z), b); c.quadraticCurveTo(a, b - 9 * S(z), a + 26 * S(z), b); c.stroke(); }
      for (let i = 0; i < 14; i++) { const z = ((i * 0.1 + T * 0.42) % 1.4), s = S(z), sd = i % 2 ? 1 : -1, [a, b] = P(sd * (480 + i % 3 * 50), z); em(c, ['🌴', '🌳', '🌲'][i % 3], a, b - 50 * s, 150 * s, ease(z * 6)); }
      const L = this.ob.map(q => [q.z, () => { const [a, b] = P(q.x, q.z), s = S(q.z); if (q.k === 'duck') em(c, '🦆', a, b - 16 * s + 4 * SIN(T * 6 + q.x), 76 * s); else if (q.k === 'rock') { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(a, b + 6 * s, 64 * s, 16 * s, 0, 0, TAU); c.fill(); em(c, '🪨', a, b - 20 * s, 104 * s); } else em(c, '🪵', a, b - 12 * s, 104 * s); }]);
      const up = this.hop > 0 ? SIN((0.75 - this.hop) / 0.75 * Math.PI) * 76 : 0, bx = 480 + this.x; L.push([0.98, () => { c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(bx, 462, 190 - up, 20, 0, 0, TAU); c.fill(); if (this.n >= 10) [0, 1, 2].forEach(i => em(c, '🦆', bx - 230 - i * 56, 446 + 5 * SIN(T * 6 + i), 50)); this.boat(c, bx, 436 + 5 * SIN(T * 5) - up, this.vx / 2600 + 0.03 * SIN(T * 3), 0.92); }]);
      if (e && e.id === 'w3') L.push([0.99, () => { const x = mix(-160, W + 200, e.t / 3.6); em(c, '🐢', x, 400 + 6 * SIN(T * 14), 130); em(c, '💨', x - 110, 410, 70); }]); L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
      if (e && e.id === 'w2') { const k = scene(e.t, 4.2); em(c, '🐘', 860 + 260 * (1 - k), 250, 230); if (e.t > 0.5 && e.t < 3.2) { c.strokeStyle = 'rgba(120,210,250,.9)'; c.lineCap = 'round'; c.lineWidth = 30; c.beginPath(); c.moveTo(760, 250); c.quadraticCurveTo(620, 120, bx, 330); c.stroke(); c.strokeStyle = '#e8fbff'; c.lineWidth = 9; c.stroke(); } }
    }
    drop(c) {   // 側面看：爬到頂，再衝下來
      const f = this.fall, T = this.t; c.fillStyle = grad(c, 0, H, '#3a8fd8', '#a9e6ff'); c.fillRect(-60, -60, W + 120, H + 120); [[120, 90], [760, 70], [520, 150]].forEach(([x, y]) => em(c, '☁️', x - f * 20, y, 110, 0.9));
      c.fillStyle = '#7a5a3a'; c.beginPath(); c.moveTo(-60, 210); c.lineTo(300, 200); c.quadraticCurveTo(380, 210, 420, 300); c.lineTo(520, 460); c.lineTo(520, 620); c.lineTo(-60, 620); c.fill(); c.strokeStyle = '#6fd0f5'; c.lineWidth = 34; c.beginPath(); c.moveTo(-60, 206); c.lineTo(300, 196); c.quadraticCurveTo(384, 206, 424, 296); c.lineTo(524, 462); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.setLineDash([40, 50]); c.lineDashOffset = -T * 500; c.stroke(); c.setLineDash([]);
      c.fillStyle = '#2f9ad8'; c.beginPath(); c.moveTo(440, 620); for (let x = 440; x <= 1030; x += 18) c.lineTo(x, 468 + 9 * SIN(x * 0.03 + T * 5)); c.lineTo(1030, 620); c.fill();
      let x, y, r; if (f < 1.9) { const k = ease(f / 1.9); x = mix(-160, 290, k); y = 166; r = 0.04 * SIN(T * 9) + ease((f - 1.5) * 2.5) * 0.35; } else if (f < 3.1) { const k = (f - 1.9) / 1.2; x = mix(290, 590, k); y = mix(166, 440, k * k); r = mix(0.35, 1, ease(k * 3)) * (1 - ease((k - 0.8) * 5)); } else { x = mix(590, 700, ease((f - 3.1) / 2)); y = 442 + 8 * SIN(T * 4); r = 0.05 * SIN(T * 3); }
      this.boat(c, x, y, r, 0.82); if (f > 3.1) { const k = f - 3.1; c.fillStyle = `rgba(200,240,255,${clamp(1 - k * 0.7, 0, 0.9)})`; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(590 + (i - 4) * 62 * (0.5 + k), 470, 34, 250 * SIN(clamp(k * 1.1, 0, 1) * Math.PI) * (1 - Math.abs(i - 4) / 6) + 1, (i - 4) * 0.16, 0, TAU); c.fill(); } }
    }
    score() { return [`撿到 ${this.n} 隻小鴨`, this.n >= 10 ? '小鴨們決定跟你回家！' : '全身濕透，但是很涼快！']; }
  }

  // ════════ ☕ 旋轉咖啡杯：一直按，越轉越快 ════════
  const CUP_T = 27;
  class Cups extends Ride {
    constructor(F) { super(F, 'cup'); this.v = 0.6; this.a = 0; this.max = 0; this.gagAt = [5, 12.5, 20]; snd.play('cup'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    tap() { if (this.over) return; this.taps++; this.v = Math.min(10, this.v + 0.52); snd.fx('swing'); if (this.taps % 7 === 0) this.shout(any(['轉！', '再快一點！', '哇嗚～', '咻咻咻！', '眼睛在轉圈圈']), any([rnd(150, 290), rnd(670, 810)]), rnd(120, 230), 28 + this.v * 2, any(['#e0457b', '#7a4fd0', '#1f7fb8'])); }
    run(dt) {
      const P = clamp(this.v / 9.4, 0, 1); this.max = Math.max(this.max, P); this.v += (0.6 - this.v) * (1 - Math.exp(-dt * (this.fly ? 0.1 : 0.34))); this.a += this.v * dt; snd.blow(P * 0.6); snd.pow = 0.8 + P * 0.3;
      if (P >= 1 && !this.fly && !this.flew && !this.ev) { this.fly = 0.01; this.gag('u5'); this.last = 'u5'; snd.fx('rise'); snd.fx('boom'); this.light(0.8); this.quake = 1; this.shout('起飛啦！！', 480, 200, 90, '#ffd23f'); }
      if (this.fly) { this.fly += dt; if (this.fly > 6) { this.fly = 0; this.flew = 1; this.v = 3; snd.fx('boing'); this.quake = 0.8; this.shout('碰！回來了！', 480, 220, 70, '#6ff0ff'); } }
      if (P > 0.7) [this.me, this.pal].forEach(p => { if (Math.random() < dt) mood(p, 'happy', 1); });
      if (this.gagAt.length && this.t > this.gagAt[0] && !this.fly && !this.ev) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ u1: 'pour', u2: 'pop', u3: 'splash', u4: 'splat' }[this.ev.id]); }
      if (this.ev) { const e = this.ev; e.t += dt; if (e.id === 'u2' && e.t < 2.6 && Math.random() < dt * 22) { this.bits.push({ x: rnd(300, 660), y: -10, vx: rnd(-30, 30), vy: 220, c: '#4a2a1a', r: rnd(8, 12), life: 1.5 }); if (Math.random() < 0.3) snd.fx('pop'); } if (e.t > 4.4) this.ev = null; }
      if (this.t > CUP_T && !this.fly && !this.ev) { if (!this.bell) { this.bell = this.t; snd.fx('fan'); this.shout('停——！', 480, 230, 90, '#ffd23f'); [this.me, this.pal].forEach(p => mood(p, 'shake', 3)); } this.v *= Math.exp(-dt * 2); if (this.t - this.bell > 2.2) this.over = true; }
    }
    one(c, x, y, s, col, a, mine) {   // 一個杯子
      const e = this.ev, T = this.t; c.save(); c.translate(x, y); c.scale(s, s); c.rotate(mine ? 0.05 * SIN(a * 2) * this.v / 4 : 0.04 * SIN(a * 3));
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 78, 190, 34, 0, 0, TAU); c.fill(); c.fillStyle = mixCol(col, 0.5); c.beginPath(); c.ellipse(0, 76, 150, 24, 0, 0, TAU); c.fill();
      const hx = COS(a) * 172, front = SIN(a) > 0, ear = () => { c.strokeStyle = mixCol(col, -0.15); c.lineWidth = 22; c.beginPath(); c.ellipse(hx, 6, 20 + 26 * Math.abs(COS(a)), 38, 0, 0, TAU); c.stroke(); }; if (!front) ear();
      c.fillStyle = mixCol(col, -0.4); c.beginPath(); c.ellipse(0, -62, 160, 34, 0, 0, TAU); c.fill();
      if (mine) {
        const Q = [[this.pal, a], [this.me, a + Math.PI]].map(([p, q]) => ({ p, x: COS(q) * 84, z: SIN(q), d: SIN(q) > 0 ? (COS(q) > 0 ? -1 : 1) : (COS(q) > 0 ? 1 : -1) })).sort((m, n) => m.z - n.z);
        if (e && e.id === 'u3') { const k = scene(e.t, 4.4); em(c, '🦛', 0, -110 + 130 * (1 - k), 170, 1, 0.05 * SIN(T * 6)); em(c, '🛁', 0, -230 - 20 * k, 0.1); }
        Q.forEach(q => { const sc = 0.86 + q.z * 0.08, px = q.x * (e && e.id === 'u3' ? 1.3 : 1), py = -6 + q.z * 10 - (e && e.id === 'u1' ? 46 * scene(e.t, 4.4) : 0); petDraw(c, q.p, px, py, this.v * 0.02 * (q.x > 0 ? 1 : -1), sc, q.d); c.save(); c.translate(px, py); c.scale(sc, sc); if (this.v > 7 || this.bell) stick(c, 'p3', q.p, T); if (e && e.id === 'u4' && e.t > 0.4) stick(c, 'u4', q.p, e.t, q.d); if (e && e.id === 'u2' && e.t > 1) stick(c, 'u2', q.p, e.t); c.restore(); });
        if (e && e.id === 'u1') { const k = scene(e.t, 4.4); c.fillStyle = '#c98f5a'; c.beginPath(); c.ellipse(0, -50 - 14 * k, 152 * k, 30 * k, 0, 0, TAU); c.fill(); c.fillStyle = '#f5e0c0'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-100 + i * 33, -56 - 12 * k + 5 * SIN(T * 7 + i), 9 * k, 0, TAU); c.fill(); } }
      }
      c.fillStyle = col; c.beginPath(); c.moveTo(-160, -62); c.quadraticCurveTo(-150, 74, -78, 82); c.lineTo(78, 82); c.quadraticCurveTo(150, 74, 160, -62); c.quadraticCurveTo(0, -4, -160, -62); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 9; c.beginPath(); c.moveTo(-160, -62); c.quadraticCurveTo(0, -4, 160, -62); c.stroke();
      for (let i = 0; i < 7; i++) { const b = a + i / 7 * TAU; if (SIN(b) > 0.1) em(c, mine ? '🌟' : '🌸', COS(b) * 136, 24 + SIN(b) * 12, 34 * SIN(b) + 8, 1); } if (front) ear(); c.restore();
    }
    draw(c) {
      const T = this.t, e = this.ev, f = this.fly, k = f ? ease(f / 1.4) * ease((6 - f) / 0.6) : 0, P = clamp(this.v / 9.4, 0, 1);
      c.fillStyle = grad(c, 0, H, '#ffd6e8', '#fff3d0', '#ffc9a8'); c.fillRect(-60, -60, W + 120, H + 120); c.save(); this.shake(c);
      const px = this.a * 110; for (let i = 0; i < 9; i++) { const x = ((i * 150 - px) % 1350 + 1350) % 1350 - 190; c.globalAlpha = 1; c.fillStyle = ['#ff8fb5', '#8fd6f5', '#ffd75e'][i % 3]; c.beginPath(); c.moveTo(x + 60, 130); c.lineTo(x + 130, 210); c.lineTo(x - 10, 210); c.fill(); c.fillStyle = '#fff'; c.fillRect(x, 210, 120, 110); c.fillStyle = ['#ff8fb5', '#8fd6f5', '#ffd75e'][i % 3]; for (let j = 0; j < 3; j++) c.fillRect(x + j * 40, 210, 20, 110); if (P > 0.35) { c.fillStyle = `rgba(255,255,255,${P * 0.3})`; c.fillRect(x - 60, 120, 240 * P, 200); } }
      c.fillStyle = '#b78ae8'; c.beginPath(); c.ellipse(480, 470, 620, 170, 0, 0, TAU); c.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - this.a * 0.35; c.fillStyle = i % 2 ? '#c9a4f2' : '#a877de'; c.beginPath(); c.moveTo(480, 470); c.lineTo(480 + COS(a) * 600, 470 + SIN(a) * 160); c.lineTo(480 + COS(a + TAU / 12) * 600, 470 + SIN(a + TAU / 12) * 160); c.fill(); }
      const ring = [0, 1, 2].map(i => { const a = this.a * 0.35 + i / 3 * TAU; return [SIN(a), 480 + COS(a) * 400, 350 + SIN(a) * 60, ['#4fc3f0', '#7bd66e', '#ffb52e'][i], i]; }); ring.filter(q => q[0] < 0.15).forEach(q => this.one(c, q[1], q[2], 0.5, q[3], -this.a + q[4], false));
      if (k > 0) { c.save(); c.globalAlpha = k; night(c, T, '#050418', '#1a1250', '#3a2580'); em(c, '🌍', 170, 440, 210, 1, T * 0.1); em(c, '🛸', 820 + 30 * SIN(T * 2), 120, 110, 1, 0.1 * SIN(T * 3)); em(c, '👽', 820, 220, 60); bubble(c, '外星人：還要喝嗎？', 760, 290, '#54c46a'); c.restore(); }
      this.one(c, 480, mix(400, 300 + 16 * SIN(T * 2), k), 1, '#ff6f9f', this.a * (f ? 1 : 1), true); if (k < 0.5) ring.filter(q => q[0] >= 0.15).forEach(q => this.one(c, q[1], q[2] + 60, 0.42, q[3], -this.a + q[4], false));
      if (e && e.id === 'u1') { const q = scene(e.t, 4.4), y = 90 - 160 * (1 - q); c.save(); c.translate(660, y); c.rotate(-0.5 * q); c.fillStyle = '#e8eef8'; c.strokeStyle = '#8aa0c8'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 96, 70, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-80, -10); c.lineTo(-150, -40); c.lineTo(-142, -8); c.lineTo(-84, 32); c.fill(); c.stroke(); c.beginPath(); c.ellipse(108, 0, 28, 38, 0, 0, TAU); c.stroke(); em(c, '😊', 0, 4, 64); c.restore(); if (e.t > 0.7 && e.t < 3.4) { c.strokeStyle = '#c98f5a'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.moveTo(512, y + 30); c.quadraticCurveTo(486, 190, 482, 330); c.stroke(); } }
      c.restore(); this.meter(c, this.fly ? '飛上外太空了！' : `轉速 ${Math.round(P * 100)}%`, P, P > 0.7 ? '#ff5f6d' : '#ff8ad0'); if (!this.fly) this.clock(c, CUP_T); this.top(c);
    }
    score() { return [`最快轉到 ${Math.round(this.max * 100)}%`, this.flew ? '咖啡灑滿整個銀河！' : this.max > 0.6 ? '走路變成 S 形了！' : '轉得好慢，咖啡都冷了！']; }
  }

  // ════════ 🔨 打地鼠 ════════
  const MOLE_T = 30, HOLE = i => [480 + (i % 3 - 1) * 178, 238 + Math.floor(i / 3) * 112];
  class Mole extends Ride {
    constructor(F) { super(F, 'mole'); this.aimy = true; this.n = 0; this.combo = 0; this.hole = Array(9).fill(null); this.re = 0.5; this.gagAt = [6, 14, 22]; this.hit = null; snd.play('mole'); mood(this.me, 'stand'); this.palT = 0; }
    pop(i, k, life) { this.hole[i] = { k, t: 0, life, hp: k === 'hat' ? 2 : 1, hurt: 0 }; }
    tap() { if (this.over || this.cool > 0) return; this.cool = 0.42; if (this.ev && this.ev.id === 'm2' && this.big > 0) { this.bonkBig(480, 270); return; } const i = this.hole.map((q, k) => [q && !q.hurt && q.t > 0.12 && q.k !== 'pal' ? q.t : -1, k]).sort((a, b) => b[0] - a[0])[0]; if (i[0] < 0) { this.swing(480, 350); this.shout('沒打到！', 480, 200, 36, '#8a7a9a'); } else this.whack(i[1]); }
    key(k, on) { if (!/^[1-9]$/.test(k)) return false; if (on) this.whack([6, 7, 8, 3, 4, 5, 0, 1, 2][+k - 1]); return true; }
    down(x, y) { if (this.over || this.bell) return; if (this.ev && this.ev.id === 'm2' && this.big > 0) { if (Math.hypot(x - 480, y - 300) < 230) this.bonkBig(x, y); return; } let b = -1, bd = 110; for (let i = 0; i < 9; i++) { const [hx, hy] = HOLE(i), d = Math.hypot(x - hx, (y - hy + 34) * 1.1); if (d < bd) { bd = d; b = i; } } if (b >= 0) this.whack(b); else this.swing(x, y); }
    swing(x, y) { this.hit = { x, y, t: 0 }; snd.fx('swing'); }
    zoomOk() { return !this.bell && !(this.ev && this.ev.id === 'm2'); }
    bonkBig(x, y) { this.swing(x, y); this.big--; snd.fx('bonk'); this.quake = 0.6; this.shout(any(['ㄎㄡ！', '不痛～', '好癢！']), x, y - 60, 52, '#ffd23f'); this.burst(x, y, 14, ['#ffe45e', '#fff'], 320); if (!this.big) { this.n += 5; snd.fx('boom'); this.shout('+5！', 480, 180, 90, '#6ff0ff'); this.ev.t = Math.max(this.ev.t, 5.2); } this.win(); }
    win() { if (this.n >= 25 && !this.king) { this.king = 1; this.gag('m5'); this.last = 'm5'; snd.fx('fan'); this.light(0.6); } }
    whack(i) {
      if (this.bell) return; if (this.ev && this.ev.id === 'm2' && this.big > 0) return this.bonkBig(480, 270);
      const [x, y] = HOLE(i), q = this.hole[i]; this.taps++; this.swing(x, y - 50); if (!q || q.hurt || q.t < 0.06) { this.combo = 0; return; }
      if (q.k === 'pal') { q.hurt = 0.01; this.combo = 0; snd.fx('scream'); this.shout('是我啦！！', x, y - 100, 44, '#f0883e'); mood(this.pal, 'shake', 1.4); return; }
      q.hp--; snd.fx('bonk'); this.quake = Math.max(this.quake, 0.25); this.burst(x, y - 50, 12, ['#ffe45e', '#fff', '#ff8ad0'], 300); if (q.hp > 0) { this.shout('鏘！', x, y - 100, 40, '#8ab8e8'); q.t = Math.min(q.t, 0.3); return; }
      q.hurt = 0.01; this.combo++; const g = q.k === 'gold' ? 3 : 1; this.n += g; snd.fx('squeak'); this.shout(g > 1 ? '金地鼠 +3' : this.combo >= 5 ? `連續 ${this.combo}！` : any(['ㄎㄡ！', '唉唷！', '好痛！', '又是我？']), x, y - 104, g > 1 || this.combo >= 5 ? 44 : 36, g > 1 ? '#ffd23f' : '#ff5f8a'); this.win();
    }
    run(dt) {
      const e = this.ev; this.cool = Math.max(0, (this.cool || 0) - dt); if (this.hit) { this.hit.t += dt; if (this.hit.t > 0.28) this.hit = null; } this.re -= dt; const sp = clamp(this.t / MOLE_T, 0, 1);
      this.hole.forEach((q, i) => { if (!q) return; if (q.hurt) { q.hurt += dt; if (q.hurt > 0.5) this.hole[i] = null; return; } q.t += dt; if (q.t > q.life) { this.hole[i] = null; if (q.k !== 'pal') this.combo = 0; } });
      const stop = e && (e.id === 'm2' || e.id === 'm3'); if (this.re <= 0 && !stop && !this.bell) { this.re = rnd(0.28, 0.72) * (1 - sp * 0.4); const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => !this.hole[i]), palUp = this.hole.some(q => q && q.k === 'pal'); if (free.length > 4) { const r = Math.random(); this.pop(any(free), e && e.id === 'm1' ? 'hat' : r < 0.1 && !palUp && this.t > 3 ? 'pal' : r < 0.22 ? 'gold' : r < 0.36 ? 'hat' : 'mole', rnd(1.25, 1.7) - sp * 0.45); } }
      if (this.gagAt.length && this.t > this.gagAt[0] && !e) { this.gagAt.shift(); const id = this.plan.shift(); this.ev = { id, t: 0 }; this.gag(id); this.last = id; if (id === 'm2') { this.big = 8; this.hole.fill(null); snd.fx('boom'); this.quake = 1; } if (id === 'm3') { this.hole.fill(null); snd.fx('honk'); } if (id === 'm1') snd.fx('pop'); if (id === 'm4') snd.fx('rise'); }
      if (e) { const was = e.t; e.t += dt; if (e.id === 'm4' && was < 1.5 && e.t >= 1.5) { snd.fx('bonk'); this.quake = 0.9; this.shout('ㄎㄡ！！', 170, 210, 56, '#ffd23f'); mood(this.me, 'shake', 2); this.ouch = 4; } if (e.t > (e.id === 'm2' ? 6 : e.id === 'm1' ? 5 : 4.2)) this.ev = null; } this.ouch = Math.max(0, (this.ouch || 0) - dt);
      snd.blow(0); if (this.t > MOLE_T && !this.ev) { if (!this.bell) { this.bell = this.t; snd.fx('fan'); this.shout('時間到！', 480, 260, 90, '#ffd23f'); } if (this.t - this.bell > 1.7) this.over = true; }
    }
    mole(c, x, y, s, q) {   // 自己畫的地鼠；(x, y)＝洞口
      const hurt = q.hurt > 0; c.save(); c.translate(x, y); c.scale(s, s); const col = q.k === 'gold' ? '#ffc933' : '#9a6a44'; c.fillStyle = col; c.beginPath(); c.moveTo(-44, 20); c.lineTo(-44, -56); c.quadraticCurveTo(-42, -102, 0, -102); c.quadraticCurveTo(42, -102, 44, -56); c.lineTo(44, 20); c.fill(); c.fillStyle = mixCol(col, 0.45); c.beginPath(); c.ellipse(0, -36, 28, 24, 0, 0, TAU); c.fill();
      c.strokeStyle = '#2b1c14'; c.fillStyle = '#2b1c14'; c.lineWidth = 5; c.lineCap = 'round'; [-17, 17].forEach(d => { if (hurt) { c.beginPath(); c.moveTo(d - 7, -72); c.lineTo(d + 7, -60); c.moveTo(d + 7, -72); c.lineTo(d - 7, -60); c.stroke(); } else { c.beginPath(); c.arc(d, -66, 6.5, 0, TAU); c.fill(); } }); c.fillStyle = '#ff8fa8'; c.beginPath(); c.ellipse(0, -52, 11, 8, 0, 0, TAU); c.fill(); c.strokeStyle = '#2b1c14'; c.lineWidth = 2.5; [-1, 1].forEach(d => [-3, 4].forEach(k => { c.beginPath(); c.moveTo(d * 16, -46 + k); c.lineTo(d * 38, -50 + k * 2.4); c.stroke(); })); c.fillStyle = '#fff'; c.fillRect(-7, -42, 14, 13); c.strokeRect(-7, -42, 7, 13);
      if (q.k === 'hat' && q.hp > 1) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -78, 42, Math.PI, 0); c.fill(); rr(c, -52, -82, 104, 11, 5); c.fill(); c.fillStyle = '#e09a1a'; rr(c, -6, -121, 12, 40, 4); c.fill(); } if (q.k === 'hat' && q.hp === 1 || hurt) { c.fillStyle = '#ff6f7a'; c.beginPath(); c.arc(10, -104, 14, 0, TAU); c.fill(); } if (q.sign) { c.strokeStyle = '#8a5a34'; c.lineWidth = 8; c.beginPath(); c.moveTo(40, -10); c.lineTo(40, -120); c.stroke(); c.fillStyle = '#fffdf0'; c.strokeStyle = '#8a5a34'; c.lineWidth = 4; rr(c, -24, -176, 128, 58, 8); c.fill(); c.stroke(); c.fillStyle = '#c8372f'; c.font = `900 25px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.sign, 40, -146); } c.restore();
    }
    draw(c) {
      const T = this.t, e = this.ev; c.fillStyle = grad(c, 0, H, '#7a4fd0', '#c060c8', '#ff9a76'); c.fillRect(0, 0, W, H); c.save(); this.shake(c); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff5f8a'; c.beginPath(); c.moveTo(i * 72 - 20, 0); c.lineTo(i * 72 + 52, 0); c.lineTo(i * 72 + 52, 84); c.arc(i * 72 + 16, 84, 36, 0, Math.PI); c.fill(); }
      c.fillStyle = '#4e9a5c'; rr(c, 196, 150, 568, 372, 40); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#63b06f'; rr(c, 216, 168, 528, 336, 28); c.fill(); for (let i = 0; i < 30; i++) { const a = i * 31.8; c.fillStyle = ['#fff', '#6ff0ff', '#ff8ad0'][(i + Math.floor(T * 4)) % 3]; const [x, y] = i < 15 ? [214 + i * 38, i % 2 ? 150 : 150] : [214 + (i - 15) * 38, 522]; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
      // 兩旁的夥伴
      petDraw(c, this.me, 108, 500, 0, 1, 1); if (this.ouch > 0) { c.save(); c.translate(108, 500); stick(c, 'm4', this.me, T); c.restore(); } if (!this.hole.some(q => q && q.k === 'pal')) petDraw(c, this.pal, 852, 500, 0, 1, -1); else bubble(c, '牠躲進洞裡了，別打到！', 820, 440, '#f0883e');
      if (this.king) em(c, '🏳️', 852, 300, 60);
      const big = e && e.id === 'm2' ? scene(e.t, 6) : 0, str = e && e.id === 'm3' ? scene(e.t, 4.2) : 0, SIGN = ['不玩了', '不要打！', '我要休息', '頭好痛', '好累喔', '想睡覺', '吃點心', '換人啦', '哼！'];
      for (let i = 0; i < 9; i++) {
        const [x, y] = HOLE(i), q = this.hole[i]; c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(x, y, 62, 22, 0, 0, TAU); c.fill();
        const z = str ? { k: 'mole', hp: 1, hurt: 0, sign: SIGN[i] } : q, up = str || (q ? (q.hurt ? 1 - ease(q.hurt * 2.2) : ease(q.t * 8) * ease((q.life - q.t) * 8)) : 0);
        if (z && up > 0.02) { c.save(); c.beginPath(); c.rect(x - 130, y - 200, 260, 200); c.ellipse(x, y, 62, 22, 0, 0, Math.PI); c.clip(); if (q && q.k === 'pal' && !str) petDraw(c, this.pal, x, y + 30 + 120 * (1 - up), 0, 0.84, 1); else this.mole(c, x, y + 14 + 116 * (1 - up), str ? 0.72 : 0.86, z); c.restore(); } c.strokeStyle = '#7a4a2a'; c.lineWidth = 9; c.beginPath(); c.ellipse(x, y, 62, 22, 0, 0, Math.PI); c.stroke();
      }
      if (big) { c.save(); c.beginPath(); c.rect(0, 0, W, 470); c.clip(); this.mole(c, 480, 470 + 330 * (1 - big), 3.1 + 0.1 * SIN(T * 9), { k: 'mole', hp: 1, hurt: this.big ? 0 : 1 }); c.restore(); }
      if (e && e.id === 'm4') { const k = scene(e.t, 4.2), a = e.t < 1.2 ? -0.7 : e.t < 1.6 ? mix(-0.7, 1, (e.t - 1.2) / 0.3) : 0.9; this.mole(c, 262, 420 + 200 * (1 - k), 1.15, { k: 'mole', hp: 1, hurt: 0 }); c.save(); c.translate(240, 350 + 200 * (1 - k)); c.scale(-1, 1); c.rotate(a); this.mallet(c); c.restore(); }
      if (this.hit) { const k = clamp(this.hit.t / 0.1, 0, 1); c.save(); c.translate(this.hit.x + 74, this.hit.y + 20); c.rotate(mix(0.5, -0.75, k)); this.mallet(c); c.restore(); } c.restore();
      this.meter(c, `打到 ${this.n} 分`, this.n / 25, '#ff8ad0'); this.clock(c, MOLE_T); this.top(c);
    }
    mallet(c) { c.strokeStyle = '#d9a45e'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 30); c.lineTo(0, -84); c.stroke(); c.fillStyle = '#ff5f6d'; rr(c, -52, -124, 104, 54, 16); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-38, -124, 11, 54); c.fillRect(27, -124, 11, 54); }
    score() { return [`得到 ${this.n} 分`, this.n >= 25 ? '地鼠說：你太厲害了！' : this.n >= 12 ? '地鼠們正在擦藥。' : '地鼠說：一點都不痛！']; }
  }

  // ════════ 🎡 摩天輪：慢慢看夜景，點天空放煙火 ════════
  const WHEEL_T = 36, BOOM = ['round', 'heart', 'star', 'bone', 'smile'], FCOL = ['#ffe45e', '#ff8ad0', '#6ff0ff', '#9dff8a', '#c9a4ff', '#ffb07a'];
  const SHAPE = (k, u) => { const a = u * TAU; if (k === 'heart') return [16 * Math.pow(SIN(a), 3) / 16, -(13 * COS(a) - 5 * COS(2 * a) - 2 * COS(3 * a) - COS(4 * a)) / 16]; if (k === 'star') { const r = Math.round(u * 40) % 8 < 4 ? 0.62 + 0.38 * Math.abs(4 - Math.round(u * 40) % 8) / 4 : 0.62 + 0.38 * (Math.round(u * 40) % 8 - 4) / 4; return [SIN(a) * r, -COS(a) * r]; } if (k === 'bone') { const q = Math.floor(u * 6), v = (u * 6 % 1) * TAU; return q < 4 ? [(q < 2 ? -0.78 : 0.78) + COS(v) * 0.24, (q % 2 ? 0.2 : -0.2) + SIN(v) * 0.24] : [mix(-0.6, 0.6, u * 6 % 1), q === 4 ? -0.13 : 0.13]; } if (k === 'smile') { if (u < 0.6) return [COS(u / 0.6 * TAU), SIN(u / 0.6 * TAU)]; if (u < 0.8) { const b = (u - 0.6) / 0.2 * Math.PI; return [COS(b) * 0.5, SIN(b) * 0.5 + 0.05]; } return [(u < 0.9 ? -0.35 : 0.35) + rnd(-0.03, 0.03), -0.3 + rnd(-0.1, 0.1)]; } return [COS(a), SIN(a)]; };
  class Wheel extends Ride {
    constructor(F) { super(F, 'wheel'); this.aimy = true; this.n = 0; this.fw = []; this.gagAt = [6, 15, 25]; this.a = 0; this.talk = { p: this.pal, t: 0, s: '哇～慢慢往上了！' }; this.nextTalk = 4; snd.play('wheel'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    tap() { this.fire(rnd(170, 790), rnd(80, 250)); } down(x, y) { if (y < 350) this.fire(x, y); else this.tap(); }
    fire(x, y) { if (this.over || this.fw.length > 7) return; this.taps++; this.fw.push({ x, y, t: 0, k: any(BOOM), c: any(FCOL), d: any(FCOL), r: rnd(80, 125) }); this.n++; snd.fx('swing'); if (this.n === 30) { this.gag('f5'); this.last = 'f5'; this.wan = 0.01; snd.fx('fan'); } }
    run(dt) {
      this.a = ease(this.t / WHEEL_T) * 0.15 + this.t / WHEEL_T * 0.85; if (this.ev && this.ev.id === 'f4') this.t -= dt * 0.8;
      this.fw.forEach(q => { const was = q.t; q.t += dt; if (was < 0.55 && q.t >= 0.55) snd.fx('firework'); }); this.fw = this.fw.filter(q => q.t < 2.5); if (this.wan) { this.wan += dt; if (this.wan > 5) this.wan = 0; }
      if (this.gagAt.length && this.t > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ f1: 'rise', f2: 'pop', f3: 'click', f4: 'off' }[this.ev.id]); if (this.ev.id === 'f4') this.quake = 0.8; }
      if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.6) { if (this.ev.id === 'f4') snd.fx('boing'); this.ev = null; } }
      if (this.talk) { this.talk.t += dt; if (this.talk.t > 2.8) this.talk = null; } this.nextTalk -= dt; if (this.nextTalk < 0 && !this.ev) { this.nextTalk = rnd(4, 6); this.talk = { p: any([this.me, this.pal]), t: 0, s: any(['我看到學校了！', '那邊是雲霄飛車耶！', '人都變成小芝麻了。', '今天好開心喔！', '下次也要一起來！', '你看你看，那顆好大！']) }; }
      snd.blow(0.04); if (this.t > WHEEL_T) { this.end = (this.end || 0) + dt; if (this.end > 1.2) this.over = true; }
    }
    draw(c) {
      const T = this.t, hh = SIN(clamp(this.a, 0, 1) * Math.PI), e = this.ev, tilt = (e && e.id === 'f4' ? 0.05 : 0.02) * SIN(T * (e && e.id === 'f4' ? 6 : 1.3)); night(c, T, '#0a0b38', '#3a2a8a', '#ff9a8a'); em(c, '🌙', 770, 100 + hh * 30, 90);
      // 夜景：越高看到越多
      const gy = mix(300, 420, hh); for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { const s = mix(1.5, 0.7, hh) * (0.6 + r * 0.3), x = (i * 97 + r * 41) % 1060 - 50, b = gy + r * 46 * s, h1 = (50 + (i * 47 + r * 23) % 90) * s; c.fillStyle = ['#241a5c', '#2e2172', '#1b1348'][r]; c.fillRect(x, b - h1, 62 * s, 400); c.fillStyle = ['#ffe9a0', '#ffd0e4', '#a9ecff'][(i + r) % 3]; for (let k = 0; k < 8; k++) if ((i * 5 + k * 3 + r) % 4) c.fillRect(x + (8 + k % 2 * 26) * s, b - h1 + (10 + (k >> 1) * 20) * s, 12 * s, 9 * s); }
      // 煙火
      this.fw.forEach(q => { if (q.t < 0.55) { const k = ease(q.t / 0.55); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, mix(440, q.y, k), 5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,190,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, mix(440, q.y, k)); c.lineTo(q.x, mix(440, q.y, k) + 34); c.stroke(); return; } const k = q.t - 0.55, R = q.r * (1 - Math.exp(-k * 4)), a = clamp(1.5 - k * 0.8, 0, 1), g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 1.5); g.addColorStop(0, 'rgba(255,240,200,.28)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, q.r * 1.5, 0, TAU); c.fill(); q.P = q.P || Array.from({ length: 48 }, (_, i) => SHAPE(q.k, i / 48)); q.P.forEach(([x, y], i) => { c.fillStyle = i % 3 ? q.c : q.d; c.beginPath(); c.arc(q.x + x * R, q.y + y * R + k * k * 16, 4.4 * a + 0.5, 0, TAU); c.fill(); if (q.k === 'round' && i % 2) { c.beginPath(); c.arc(q.x + x * R * 0.55, q.y + y * R * 0.55 + k * k * 16, 3.4 * a + 0.4, 0, TAU); c.fill(); } }); c.globalAlpha = 1; });
      if (this.wan) { const a = scene(this.wan, 5); c.save(); c.globalAlpha = a; word(c, '汪！', 480, 190, 210 * ease(this.wan * 2) + 1, FCOL[Math.floor(this.wan * 2) % 6], 0, '#fff'); c.restore(); }
      if (e) { const k = scene(e.t, 4.6); if (e.id === 'f1') { const x = mix(1060, 300, k), y = 180 + 20 * SIN(T * 3); em(c, '🛸', x, y, 200, 1, 0.08 * SIN(T * 4)); em(c, '👽', x, y - 84, 76); } else if (e.id === 'f2') { const x = mix(-220, 480, k); c.fillStyle = '#f0b25e'; c.beginPath(); c.moveTo(x - 74, 214); c.lineTo(x + 74, 214); c.lineTo(x, 372); c.fill(); c.strokeStyle = '#c9853a'; c.lineWidth = 4; [-1, 1].forEach(d => [0, 1, 2].forEach(i => { c.beginPath(); c.moveTo(x + d * (64 - i * 46), 218 + i * 2); c.lineTo(x + d * (-20 - i * 8), 330 - i * 42); c.stroke(); })); [['#ffd6e8', -50, 190], ['#fff', 50, 190], ['#d6f3ff', 0, 112]].forEach(([q, dx, y]) => { c.fillStyle = q; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.arc(x + dx + COS(a) * 42, y + SIN(a) * 34, 26, 0, TAU); c.fill(); } c.beginPath(); c.arc(x + dx, y, 46, 0, TAU); c.fill(); }); em(c, '🍒', x, 52, 48); c.fillStyle = '#4a3b32'; [-22, 22].forEach(d => { c.beginPath(); c.arc(x + d, 106, 7, 0, TAU); c.fill(); }); c.strokeStyle = '#4a3b32'; c.lineWidth = 5; c.beginPath(); c.arc(x, 114, 16, 0.2, 2.9); c.stroke(); } else if (e.id === 'f3') { em(c, '🐦', 480, 250 - 200 * (1 - k) + 6 * SIN(T * 12), 130); em(c, '🍱', 560, 290 - 200 * (1 - k), 70); } }
      // 車廂裡面：窗框、座椅、兩個夥伴
      c.save(); c.translate(W / 2, 0); c.rotate(tilt); c.translate(-W / 2, 0); c.fillStyle = '#e0457b'; c.fillRect(-80, 396, W + 160, 240); c.fillRect(-80, -80, W + 160, 92); c.fillRect(-80, -80, 130, 700); c.fillRect(W - 50, -80, 130, 700); c.fillStyle = '#ffd23f'; c.fillRect(-80, 390, W + 160, 12); for (let i = 0; i < 22; i++) { c.fillStyle = ['#ffe45e', '#fff', '#6ff0ff'][(i + Math.floor(T * 2)) % 3]; c.beginPath(); c.arc(36 + i * 42.5, 12, 6, 0, TAU); c.fill(); }
      [[this.pal, 270, 1], [this.me, 690, -1]].forEach(([p, x, d]) => { c.fillStyle = '#b3225b'; rr(c, x - 120, 376, 240, 130, 34); c.fill(); petDraw(c, p, x, 486, 0, 1.12, d); c.fillStyle = '#8f1a48'; rr(c, x - 126, 482, 252, 70, 20); c.fill(); if (this.talk && this.talk.p === p && !e) bubble(c, this.talk.s, x + d * 60, 486 + p.top[1] * 1.12 - 32, p === this.me ? '#2fa86b' : '#f0883e'); }); em(c, '🍿', 480, 470, 80); c.restore();
      this.meter(c, `高度 ${Math.round(hh * 100)} 公尺　煙火 ${this.n}`, hh, '#ffd23f'); this.top(c);
    }
    score() { return [`放了 ${this.n} 發煙火`, this.n >= 30 ? '整個城市都在拍手！' : '最棒的風景，就是有你一起看。']; }
  }
  // 左、中、右大按鈕（獨木舟、賽車、滑雪、跳傘共用）
  const padSet = (r, id, u, first) => { if (u === null) { delete r.pads[id]; return; } const z = u < 1 / 3 ? -1 : u > 2 / 3 ? 1 : 0; r.pads[id] = z; if (first && !z) r.tap(); };
  const padSide = r => { const K = r.keys, v = Object.values(r.pads); return (K.ArrowRight || v.includes(1) ? 1 : 0) - (K.ArrowLeft || v.includes(-1) ? 1 : 0); };
  const leanBtn = r => { const sd = padSide(r); if (sd !== r.lean) { r.lean = sd; const b = F && F.el.querySelector('.big.pad'); if (b) { b.classList.toggle('l', sd < 0); b.classList.toggle('r', sd > 0); } } return sd; };

  // ════════ v3.170.0：四種要自己操控的（老師 2027-01-01：「比較刺激的，還要操控，像玩遊戲」）════════
  // ════════ 🏁 瘋狂賽車 ════════
  const CARS = [['🐢', '#54c46a'], ['🐰', '#ff8ad0'], ['🐷', '#ffb07a'], ['🐸', '#3fae6a'], ['🐵', '#c98a4a'], ['🐔', '#ffd23f'], ['🦊', '#f0883e']], GOAL = 2300;
  const bend = z => (z < 90 ? 0 : SIN(z * 0.0082) * 0.75 + SIN(z * 0.021 + 1) * 0.45);
  class Kart extends Ride {
    constructor(F) { super(F, 'kart'); this.aimy = true; this.pads = {}; this.keys = {}; this.lean = 0; this.z = 0; this.v = 0; this.x = 0; this.vx = 0; this.boost = 0; this.nrg = 1; this.spin = 0; this.air = 0; this.aim = null; this.rank = 8; this.cd = 2.6; this.gagAt = [480, 1050, 1620]; this.riv = CARS.map((q, i) => ({ e: q[0], c: q[1], z: 10 + i * 13, x: (i % 3 - 1) * 0.55, v: 46 + i * 2, w: i })); this.it = []; for (let z = 110; z < GOAL - 60; z += rnd(24, 40)) { const r = Math.random(); this.it.push({ z, x: any([-0.62, 0, 0.62]), k: r < 0.48 ? 'e' : r < 0.78 ? 'b' : r < 0.9 ? 'r' : 'c' }); } snd.play('kart'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    zoomOk() { return this.cd <= 0 && !this.spin && !this.air && !this.end; }
    tap() { if (this.over || this.cd > 0) return; this.taps++; if (this.nrg >= 1 && !this.boost) { this.nrg--; this.boost = 2; snd.fx('drop'); this.light(0.4); this.shout('衝刺！！', 480, 190, 80, '#ffd23f'); if (Math.random() < 0.4) this.react(any([this.me, this.pal]), 'wind'); } else if (!this.boost) { snd.fx('honk'); this.shout('撿閃電才能衝刺！', 480, 200, 34, '#fff'); } }
    pad(id, u, first) { padSet(this, id, u, first); } side() { return padSide(this); }
    down(x) { this.aim = x; } move(x) { if (this.aim !== null) this.aim = x; } up() { this.aim = null; }
    key(k, on) { if (!/^Arrow/.test(k)) return false; if (k === 'ArrowUp' && on) this.tap(); this.keys[k] = on; return true; }
    run(dt) {
      if (this.cd > 0) { const a = Math.ceil(this.cd / 0.8); this.cd -= dt; const b = Math.ceil(this.cd / 0.8); if (b !== a && b < 3) { snd.fx(b > 0 ? 'click' : 'fan'); this.shout(b > 0 ? String(b) : '出發！', 480, 230, 130, b > 0 ? '#fff' : '#ffd23f'); } leanBtn(this); return; }
      const sd = leanBtn(this), d = sd || (this.aim === null ? 0 : clamp((this.aim - 480) / 160, -1, 1)), C = bend(this.z), off = Math.abs(this.x) > 1;
      this.boost = Math.max(0, this.boost - dt); this.spin = Math.max(0, this.spin - dt); if (this.air) { this.air += dt; if (this.air > 1.1) { this.air = 0; this.quake = 0.9; snd.fx('boom'); this.shout('碰！', 480, 330, 60, '#ffd23f'); } }
      const top = this.end ? 20 : this.spin ? 14 : this.boost ? 88 : off ? 26 : 56; this.v += (top - this.v) * Math.min(1, dt * (top > this.v ? 1.5 : 3)); this.z += this.v * dt;
      this.vx += (d * 5.4 - C * (this.v / 56) * 1.55) * dt * (this.air ? 0.3 : 1); this.vx *= Math.exp(-dt * 4); this.x = clamp(this.x + this.vx * dt * 1.5, -1.35, 1.35); if (off && !d) this.x -= Math.sign(this.x) * 0.5 * dt; if (off) { this.quake = Math.max(this.quake, 0.3); if (this.t - (this.offT || -9) > 3) { this.offT = this.t; this.shout('開到草地了！', 480, 210, 40, '#7bd66e'); } }
      this.it.forEach(q => {
        if (q.off || Math.abs(q.z - this.z - 4) > Math.max(1.6, this.v * dt) || Math.abs(q.x - this.x) > 0.3 || this.air) return; q.off = true;
        if (q.k === 'e') { this.nrg = Math.min(3, this.nrg + 1); snd.fx('pop'); this.shout('閃電 +1', 480, 290, 36, '#ffe45e'); } else if (q.k === 'r') { this.air = 0.01; snd.fx('boing'); this.shout('飛起來了！', 480, 190, 64, '#6ff0ff'); this.react(any([this.me, this.pal]), 'scream'); } else if (!this.boost) { this.spin = 1.1; snd.fx(q.k === 'b' ? 'swing' : 'hit'); this.quake = 0.7; this.shout(q.k === 'b' ? '踩到香蕉皮！' : '撞到了！', 480, 220, 54, '#ff8ad0'); this.react(any([this.me, this.pal]), 'dizzy'); } else { this.burst(480, 420, 20, ['#ffd23f', '#ff8a3a'], 400); snd.fx('hit'); }
      });
      this.riv.forEach(q => { const go = q.z > GOAL ? 18 : q.v + 5 * SIN(this.t * 0.7 + q.w) + clamp((this.z - q.z) * 0.14, -6, 16); q.z += go * dt; q.x = 0.62 * SIN(this.t * 0.45 + q.w * 1.7); q.bump = Math.max(0, (q.bump || 0) - dt); if (!q.bump && !this.air && Math.abs(q.z - this.z - 4) < 3 && Math.abs(q.x - this.x) < 0.34) { q.bump = 1; this.vx += (this.x > q.x ? 1 : -1) * 1.5; if (this.boost) { q.v -= 3; } else this.v *= 0.75; snd.fx('hit'); this.quake = 0.6; this.shout(any(['借過！', '讓開讓開！', '嘿！']), 480 + (q.x - this.x) * 200, 320, 40, '#ffd23f'); } });
      const r = 1 + this.riv.filter(q => q.z > this.z).length; if (!this.end) { if (r < this.rank && this.z > 60) { if (this.t - (this.rkT || -9) > 0.9) { this.rkT = this.t; snd.fx('rise'); this.shout(`第 ${r} 名！`, 740, 190, 54, '#6ff0ff'); } if (r === 1) this.react(this.me, 'star'); } this.rank = r; }
      if (this.gagAt.length && this.z > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ k1: 'ghost', k2: 'splash', k3: 'boing', k4: 'rise' }[this.ev.id]); if (this.ev.id === 'k4') { this.spin = 0; this.z += 30; } }
      if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.6) this.ev = null; }
      if ((this.z > GOAL || this.t > 50) && !this.end) { this.end = 0.01; snd.fx('fan'); this.light(0.8); this.shout(this.rank === 1 ? '第一名！！' : `第 ${this.rank} 名！`, 480, 220, 100, '#ffd23f'); this.burst(480, 300, 120, ['#ffe45e', '#ff8ad0', '#6ff0ff', '#fff'], 600); this.react(this.me, this.rank <= 3 ? 'star' : 'cry'); if (this.rank === 1) { this.gag('k5'); this.last = 'k5'; } } if (this.end) { this.end += dt; if (this.end > 2.8) this.over = true; }
      snd.blow(clamp(this.v / 88, 0, 1) * 0.7);
    }
    draw(c) {
      const T = this.t, e = this.ev, HZ0 = 206, S = d => 7 / (d + 3), cx = d => 480 + bend(this.z + d * 0.5) * 420 * Math.pow(1 - clamp(S(d), 0, 1), 2.2) - this.x * 400 * S(d), Y = d => HZ0 + 300 * S(d); c.fillStyle = grad(c, 0, 220, '#2fa3ee', '#bdeaff'); c.fillRect(-60, -60, W + 120, 300); const pan = -bend(this.z) * 90;
      c.save(); this.shake(c); em(c, '☀️', 760 + pan * 0.3, 70, 80); for (let i = 0; i < 9; i++) { c.fillStyle = ['#7ccf8a', '#69bd7a'][i % 2]; c.beginPath(); c.ellipse(i * 140 - 60 + pan, 214, 120, 46 + i % 3 * 18, 0, 0, TAU); c.fill(); } [[120, '🏰'], [420, '🎡'], [690, '🎪']].forEach(([x, q]) => em(c, q, x + pan, 176, 74));
      c.fillStyle = '#5cbf6e'; c.fillRect(-60, HZ0, W + 120, 400);
      const D = []; for (let i = 0; i <= 46; i++) D.push(Math.pow(i / 46, 2.1) * 170); for (let i = 45; i >= 0; i--) { const a = D[i], b = D[i + 1], ya = Y(a), yb = Y(b), xa = cx(a), xb = cx(b), sa = S(a), sb = S(b), band = Math.floor((this.z + a) / 7) % 2, q = (l, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(xa + l * 400 * sa, ya); c.lineTo(xa + r * 400 * sa, ya); c.lineTo(xb + r * 400 * sb, yb); c.lineTo(xb + l * 400 * sb, yb); c.fill(); }; c.fillStyle = band ? '#5cbf6e' : '#51b163'; c.fillRect(-60, yb, W + 120, ya - yb + 1); q(-1.14, 1.14, band ? '#ff5f6d' : '#fff'); q(-1, 1, band ? '#6a6a7c' : '#63637a'); if (band) { q(-0.35, -0.31, '#fff'); q(0.31, 0.35, '#fff'); } if (this.z + a <= GOAL && this.z + b > GOAL) for (let k = 0; k < 10; k++) q(-1 + k * 0.2, -0.8 + k * 0.2, k % 2 ? '#111' : '#fff'); }
      const L = []; const near = (z, fn) => { const d = z - this.z - 1; if (d > 0.2 && d < 165) L.push([d, () => fn(cx(d), Y(d), S(d))]); };
      for (let k = Math.ceil(this.z / 22); k < (this.z + 165) / 22; k++) { const s = k % 2 ? 1 : -1; near(k * 22, (x, y, q) => em(c, ['🌴', '🌳', '🍭', '🎈'][k % 4], x + s * 620 * q, y - 110 * q, 270 * q)); }
      if (GOAL - this.z < 165) near(GOAL, (x, y, q) => { c.fillStyle = '#e0457b'; c.fillRect(x - 470 * q, y - 420 * q, 30 * q, 420 * q); c.fillRect(x + 440 * q, y - 420 * q, 30 * q, 420 * q); c.fillStyle = '#ffd23f'; c.fillRect(x - 480 * q, y - 470 * q, 960 * q, 110 * q); if (q > 0.08) word(c, '終點', x, y - 412 * q, 90 * q, '#b3225b'); });
      this.it.forEach(q => { if (!q.off) near(q.z, (x, y, s) => { const X = x + q.x * 400 * s; if (q.k === 'e') em(c, '⚡', X, y - 60 * s - 10 * s * Math.abs(SIN(T * 5)), 120 * s); else if (q.k === 'b') em(c, '🍌', X, y - 24 * s, 110 * s); else if (q.k === 'c') em(c, '🚧', X, y - 44 * s, 130 * s); else { c.fillStyle = '#2fa9e0'; c.beginPath(); c.moveTo(X - 110 * s, y); c.lineTo(X + 110 * s, y); c.lineTo(X + 90 * s, y - 50 * s); c.lineTo(X - 90 * s, y - 50 * s); c.fill(); word(c, '⬆', X, y - 24 * s, 46 * s + 1, '#fff', 0, '#1a6fa0'); } }); });
      this.riv.forEach(q => near(q.z, (x, y, s) => { const X = x + q.x * 400 * s, sc = s * 1.05; c.save(); c.translate(X, y); c.scale(sc, sc); c.rotate(q.bump ? 0.14 * SIN(T * 30) : 0); this.body(c, q.c); em(c, q.e, 0, -118 - 4 * Math.abs(SIN(T * 9 + q.w)), 104); c.restore(); }));
      if (e && e.id === 'k1') L.push([9, () => { const k = scene(e.t, 4.6), x = 800 + 300 * (1 - k); em(c, '🦖', x, 300 - 18 * Math.abs(SIN(T * 11)), 330, 1, 0.07 * SIN(T * 11)); }]);
      L.sort((a, b) => b[0] - a[0]).forEach(q => q[1]());
      // 自己的車
      const fly = e && e.id === 'k4' ? scene(e.t, 3.2) : 0, up = (this.air ? SIN(this.air / 1.1 * Math.PI) * 130 : 0) + fly * 170, tilt = clamp(this.vx * 0.13, -0.24, 0.24) + (this.spin ? (1.1 - this.spin) / 1.1 * TAU * 2 : 0) + fly * T * 9;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(480, 498, 130 - up * 0.3, 16, 0, 0, TAU); c.fill(); if (fly) { c.save(); c.globalAlpha = fly; for (let i = 0; i < 9; i++) { c.strokeStyle = ['#b9b3d6', '#8f88b8'][i % 2]; c.lineWidth = 11; c.beginPath(); c.ellipse(480 + 14 * SIN(T * 9 + i), 500 - i * 46, 44 + i * 19, 12 + i * 3, 0, T * 9 + i, T * 9 + i + 4.6); c.stroke(); } c.restore(); }
      c.save(); c.translate(480, 452 - up); c.rotate(tilt); if (e && e.id === 'k2' && e.t > 0.2) { c.fillStyle = '#f4f8ff'; c.strokeStyle = '#a9b6c8'; c.lineWidth = 5; rr(c, -96, -190, 192, 160, 22); c.fill(); c.stroke(); rr(c, -108, -208, 216, 30, 12); c.fill(); c.stroke(); c.fillStyle = '#c3ccd9'; rr(c, 52, -168, 32, 12, 6); c.fill(); } petDraw(c, this.pal, -46, -8, 0, 0.86, 1); petDraw(c, this.me, 50, -8, 0, 0.86, -1); c.translate(0, 40); if (e && e.id === 'k2' && e.t > 0.2) { c.fillStyle = '#fff'; c.strokeStyle = '#a9b6c8'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -52, 122, 26, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-112, -44); c.quadraticCurveTo(-96, 20, -42, 30); c.lineTo(-52, 52); c.lineTo(52, 52); c.lineTo(42, 30); c.quadraticCurveTo(96, 20, 112, -44); c.quadraticCurveTo(0, -14, -112, -44); c.fill(); c.stroke(); em(c, '🧻', 128, -44, 50, 1, T * 6); } else this.body(c, '#e0457b', e && e.id === 'k3' && e.t > 0.2 ? T : 0); c.restore();
      if (this.boost) { [-62, 62].forEach(x => em(c, '🔥', 480 + x, 506 - up + 6 * SIN(T * 40), 62 + 10 * SIN(T * 33), 0.95, Math.PI)); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + i, r = 240 + (T * 900 + i * 130) % 340; c.beginPath(); c.moveTo(480 + COS(a) * r, 260 + SIN(a) * r); c.lineTo(480 + COS(a) * (r + 80), 260 + SIN(a) * (r + 80)); c.stroke(); } }
      c.restore(); this.meter(c, `第 ${this.rank} 名　閃電 ${'⚡'.repeat(this.nrg) || '沒有'}`, this.z / GOAL, '#ffd23f'); c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, W - 170, 18, 150, 46, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 24px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`時速 ${Math.round(this.v * 3.4)}`, W - 95, 42); this.top(c);
    }
    body(c, col, donut) { c.fillStyle = '#26223a'; if (donut) [-104, 104].forEach(x => em(c, '🍩', x, 26, 84, 1, donut * 12)); else [-108, 76].forEach(x => { rr(c, x, -14, 32, 66, 10); c.fill(); }); c.fillStyle = col; rr(c, -84, -52, 168, 84, 22); c.fill(); c.fillStyle = mixCol(col, -0.25); rr(c, -84, 4, 168, 28, 12); c.fill(); c.fillStyle = mixCol(col, 0.4); rr(c, -66, -42, 132, 16, 8); c.fill(); c.fillStyle = '#fff6a8'; [-64, 42].forEach(x => { rr(c, x, 8, 22, 14, 5); c.fill(); }); c.fillStyle = '#2c2540'; rr(c, -24, 12, 48, 12, 4); c.fill(); }
    score() { return [`跑第 ${this.rank} 名`, this.rank === 1 ? '沒有人追得上你！' : this.rank <= 3 ? '差一點點就第一了！' : '烏龜說：下次讓你先跑。']; }
  }
  // ════════ 🚀 太空大作戰：手指帶著火箭飛，自動發射泡泡，最後打大魔王 ════════
  const BOSS_T = 23, BOSS_HP = 40;
  class Space extends Ride {
    constructor(F) { super(F, 'space'); this.aimy = true; this.keys = {}; this.x = 190; this.y = 270; this.tx = 190; this.ty = 270; this.sh = []; this.ob = []; this.re = 0.8; this.fire = 0; this.n = 0; this.pw = 0; this.hurt = 0; this.gagAt = [4.5, 11, 17.5]; this.sock = []; snd.play('space'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    zoomOk() { return this.hurt <= 0 && !(this.boss && this.boss.dead); }
    tap() { if (this.over) return; this.taps++; if (this.pw < 1) { snd.fx('click'); this.shout('大絕招還沒好！', this.x + 60, this.y - 70, 30, '#fff'); return; } this.pw = 0; snd.fx('boom'); snd.fx('firework'); this.light(0.8); this.quake = 1; this.shout('彩虹大絕招！！', 480, 200, 84, '#ffd23f'); this.wave = 0.01; this.react(this.me, 'mad'); this.ob.forEach(q => { if (q.k !== 's') this.bang(q); }); this.ob = this.ob.filter(q => q.k === 's'); this.sock = []; if (this.boss && !this.boss.dead) this.hit(8); }
    down(x, y) { this.move(x, y); } move(x, y) { this.tx = clamp(x, 130, 760); this.ty = clamp(y, 130, 460); }
    key(k, on) { if (!/^Arrow/.test(k)) return false; this.keys[k] = on; return true; }
    bang(q) { this.n++; this.pw = Math.min(1, this.pw + 0.09); this.burst(q.x, q.y, 16, ['#ffe45e', '#ff8ad0', '#6ff0ff', '#fff'], 320); snd.fx('pop'); }
    hit(n) { const b = this.boss; b.hp -= n; b.ouch = Math.max(b.ouch, n > 1 ? 0.5 : 0.07); if (b.hp <= 0 && !b.dead) { b.dead = 0.01; this.n += 20; snd.fx('boom'); snd.fx('fan'); this.light(1); this.quake = 1; this.shout('打敗大魔王！！', 480, 210, 88, '#ffd23f'); this.burst(b.x, b.y, 130, ['#ffe45e', '#c9a4ff', '#6ff0ff', '#fff'], 640); this.gag('s5'); this.last = 's5'; this.react(this.me, 'star'); } }
    run(dt) {
      const K = this.keys, v = 520 * dt; this.tx = clamp(this.tx + ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) * v, 130, 760); this.ty = clamp(this.ty + ((K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0)) * v, 130, 460); const px = this.x; this.x = mix(this.x, this.tx, 1 - Math.exp(-dt * 11)); const oy = this.y; this.y = mix(this.y, this.ty, 1 - Math.exp(-dt * 11)); this.tilt = mix(this.tilt || 0, clamp((this.y - oy) / dt / 900, -0.35, 0.35), 0.2);
      this.hurt = Math.max(0, this.hurt - dt); if (this.wave) { this.wave += dt; if (this.wave > 1) this.wave = 0; } this.fire -= dt; if (this.fire <= 0 && !this.hurt) { this.fire = 0.19; this.sh.push({ x: this.x + 128, y: this.y + 18 }); if (Math.random() < 0.35) snd.fx('zap'); }
      this.sh.forEach(q => { q.x += 840 * dt; }); this.sh = this.sh.filter(q => q.x < 1000 && !q.off); const b = this.boss;
      this.re -= dt; if (this.re <= 0 && !b) { this.re = rnd(0.26, 0.55) * (1 - this.t / 70); const r = Math.random(), k = r < 0.5 ? 'm' : r < 0.8 ? 'u' : 's'; this.ob.push({ k, x: 1030, y: rnd(70, 490), v: rnd(190, 330) + this.t * 4, s: k === 'm' ? rnd(56, 104) : 66, hp: k === 'm' ? 2 : 1, a: rnd(0, 6), w: rnd(0, 6) }); }
      const burger = this.ev && this.ev.id === 's4'; this.ob.forEach(q => {
        q.x -= q.v * dt; q.a += dt * 2; if (q.k === 'u') q.y = clamp(q.y + 130 * SIN(this.t * 3 + q.w) * dt, 60, 490); if (q.off) return;
        if (q.k !== 's') this.sh.forEach(z => { if (!z.off && !q.off && Math.hypot(z.x - q.x, z.y - q.y) < q.s * 0.55) { z.off = true; q.hp--; q.ouch = 0.1; if (q.hp <= 0) { q.off = true; this.bang(q); if (burger) this.shout('好吃！', q.x, q.y, 30, '#ffd23f'); } } });
        if (!q.off && Math.hypot(q.x - this.x, (q.y - this.y) * 1.15) < q.s * 0.4 + 62) { if (q.k === 's') { q.off = true; this.n += 2; this.pw = Math.min(1, this.pw + 0.2); snd.fx('new'); this.shout('+2', q.x, q.y - 20, 36, '#ffe45e'); } else if (!this.hurt) { q.off = true; this.ouch(); } }
      }); this.ob = this.ob.filter(q => q.x > -90 && !q.off);
      if (!b && this.t > BOSS_T) { this.boss = { x: 1160, y: 270, hp: BOSS_HP, th: 1.6, t: 0, ouch: 0, dead: 0 }; snd.fx('boom'); this.quake = 1; this.shout('大魔王來了！！', 480, 180, 84, '#ff5f6d'); this.react(this.pal, 'scream', 1); }
      if (b) { b.t += dt; b.ouch = Math.max(0, b.ouch - dt); if (b.dead) { b.dead += dt; b.y += 90 * dt; if (b.dead > 2.6) this.over = true; } else { b.x = mix(b.x, b.t > 17 ? 1260 : 770, dt * 1.6); b.y = 270 + 120 * SIN(b.t * 1.1); b.th -= dt; if (b.th <= 0 && b.t > 1.4 && b.t < 17) { b.th = rnd(0.9, 1.4); snd.fx('honk'); this.sock.push({ x: b.x - 110, y: b.y, a: 0, vy: (this.y - b.y) * 0.5 }); } this.sh.forEach(z => { if (!z.off && Math.hypot(z.x - b.x, z.y - b.y) < 118) { z.off = true; this.hit(1); } }); if (b.t > 17 && !b.bye) { b.bye = 1; this.shout('大魔王：我肚子餓，回家吃飯了！', 480, 180, 42, '#ffd23f'); } if (b.t > 19.4) this.over = true; } }
      this.sock.forEach(q => { q.x -= 330 * dt; q.y += q.vy * dt; q.a += dt * 7; if (!q.off && !this.hurt && Math.hypot(q.x - this.x, q.y - this.y) < 62) { q.off = true; this.ouch('好臭！！'); } }); this.sock = this.sock.filter(q => q.x > -60 && !q.off);
      if (this.gagAt.length && this.t > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ s1: 'pop', s2: 'honk', s3: 'drop', s4: 'boing' }[this.ev.id]); } if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.6) this.ev = null; } snd.blow(0.16);
    }
    ouch(t) { this.hurt = 1.3; snd.fx('hit'); this.quake = 0.9; this.n = Math.max(0, this.n - 2); this.shout(t || any(['唉唷！', '撞到了！', '冒煙了！']), this.x, this.y - 90, 48, '#ff8ad0'); this.react(any([this.me, this.pal]), t ? 'pop' : 'cry'); }
    draw(c) {
      const T = this.t, e = this.ev, b = this.boss; c.fillStyle = grad(c, 0, H, '#090422', '#2a1266', '#571f8a'); c.fillRect(0, 0, W, H); c.save(); this.shake(c);
      for (let i = 0; i < 90; i++) { const d = 1 + i % 4, x = W - ((i * 137 + T * 60 * d) % (W + 20)); c.fillStyle = i % 9 ? '#fff' : '#ffe48a'; c.globalAlpha = 0.35 + d * 0.15; c.fillRect(x, (i * 71) % H, d * 2.4, 2 + d * 0.3); } c.globalAlpha = 1; em(c, '🌍', 1080 - T * 9, 430, 210); em(c, '🪐', 760 - T * 7, 110, 130);
      if (e && e.id === 's1') { const k = scene(e.t, 4.6); em(c, '🌕', 700, 560 - 190 * k, 330); em(c, '🐇', 700, 400 - 90 * k - 30 * Math.abs(SIN(T * 5)) * k, 110 * k + 1); em(c, '🍡', 770, 380 - 90 * k, 64 * k + 1); } if (e && e.id === 's2') { const k = scene(e.t, 4.6); [0, 1, 2, 3, 4].forEach(i => em(c, '🛸', 330 + i * 130, 76 - 130 * (1 - k) + 6 * SIN(T * 6 + i), 88)); em(c, '🚦', 250, 80 - 130 * (1 - k), 80); }
      this.ob.forEach(q => em(c, q.k === 's' ? '⭐' : q.k === 'u' ? '👾' : e && e.id === 's4' ? ['🍔', '🍕', '🌭'][Math.floor(q.w) % 3] : '🪨', q.x, q.y, q.s, 1, q.k === 'm' ? q.a : 0.15 * SIN(q.a * 2)));
      this.sh.forEach(q => { c.fillStyle = ['#ff8ad0', '#ffe45e', '#6ff0ff'][Math.floor(q.x / 60) % 3]; c.beginPath(); c.arc(q.x, q.y, 11, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(q.x - 3, q.y - 4, 3.6, 0, TAU); c.fill(); }); this.sock.forEach(q => em(c, '🧦', q.x, q.y, 68, 1, q.a));
      if (b) { const s = b.dead ? Math.max(0, 1 - b.dead * 0.3) : 1; c.save(); c.translate(b.x, b.y); c.rotate(b.dead ? b.dead * 4 : 0.06 * SIN(T * 4)); c.scale(s, s); for (let i = 0; i < 8; i++) { const a = i / 7 * Math.PI, q = 18 * SIN(T * 6 + i); c.strokeStyle = b.ouch ? '#ffb0c0' : '#8a3fd0'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(COS(a) * 70, 56); c.quadraticCurveTo(COS(a) * 130, 110 + q, COS(a) * 150 + q, 160 + 12 * SIN(T * 5 + i)); c.stroke(); } c.fillStyle = b.ouch ? '#ffc4d0' : '#a457ec'; c.beginPath(); c.ellipse(0, -10, 118, 108, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-44, -64, 36, 22, -0.6, 0, TAU); c.fill(); c.save(); c.scale(1.75, 1.75); mug(c, b.dead ? 'dizzy' : b.ouch ? 'pop' : 'mad', T); c.restore(); em(c, '👑', 0, -130, 84, 1, 0.1 * SIN(T * 3)); c.restore(); if (!b.dead && b.t < 17) { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, 560, 20, 380, 30, 15); c.fill(); c.fillStyle = '#ff5f6d'; rr(c, 564, 24, 372 * clamp(b.hp / BOSS_HP, 0.03, 1), 22, 11); c.fill(); word(c, '大魔王', 750, 36, 22, '#fff', 0, '#7a1526'); } }
      if (!(this.hurt && Math.floor(T * 14) % 2)) { const gas = e && e.id === 's3'; c.save(); c.translate(this.x, this.y); c.rotate(this.tilt || 0); c.scale(1.38, 1.38); em(c, '🔥', -108, 12 + 2 * SIN(T * 50), 56 + 14 * SIN(T * 37), 1, -Math.PI / 2); if (gas) [0, 1, 2].forEach(i => em(c, '💨', -150 - ((T * 190 + i * 50) % 150), 12 + 10 * SIN(T * 7 + i), 70)); petDraw(c, this.pal, -34, 2, 0, 0.56, 1); petDraw(c, this.me, 28, 2, 0, 0.56, 1); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-88, -14); c.lineTo(50, -14); c.quadraticCurveTo(104, -6, 116, 14); c.quadraticCurveTo(104, 36, 50, 42); c.lineTo(-88, 42); c.quadraticCurveTo(-100, 14, -88, -14); c.fill(); c.fillStyle = '#ff5f6d'; c.beginPath(); c.moveTo(66, -11); c.quadraticCurveTo(106, -4, 116, 14); c.quadraticCurveTo(106, 34, 66, 40); c.fill(); c.beginPath(); c.moveTo(-84, 30); c.lineTo(-126, 62); c.lineTo(-56, 42); c.fill(); c.beginPath(); c.moveTo(-84, -4); c.lineTo(-120, -32); c.lineTo(-62, -14); c.fill(); c.fillStyle = '#4fc3f0'; [-44, -4, 36].forEach(x => { c.beginPath(); c.arc(x, 15, 11, 0, TAU); c.fill(); }); c.restore(); }
      if (this.wave) { c.globalAlpha = 1 - this.wave; ['#ff5f6d', '#ffb52e', '#ffe45e', '#54c46a', '#4fb6f2', '#9a6cf0'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = 18; c.beginPath(); c.arc(this.x, this.y, Math.max(1, this.wave * 1000 - i * 20), 0, TAU); c.stroke(); }); c.globalAlpha = 1; }
      c.restore(); this.meter(c, `打中 ${this.n} 分　${this.pw >= 1 ? '大絕招好了！' : '大絕招'}`, this.pw, this.pw >= 1 ? '#ffd23f' : '#6ff0ff'); if (!b) this.clock(c, BOSS_T, '大魔王'); this.top(c);
    }
    score() { return [`得到 ${this.n} 分`, this.boss && this.boss.dead ? '大魔王哭著回家找媽媽！' : '大魔王說：明天再來打！']; }
  }

  // ════════ 🏔️ 雪山大逃亡：後面有大雪球，跳起來、按住翻跟斗 ════════
  const SKI_L = 14000, snow = x => x * 0.3 + 46 * SIN(x * 0.0052) + 26 * SIN(x * 0.013 + 1) - (x % 1500 > 1180 && x % 1500 < 1400 ? 74 * SIN((x % 1500 - 1180) / 220 * Math.PI / 2) ** 2 * (x % 1500 < 1390 ? 1 : 0) : 0), slope = x => Math.atan2(snow(x + 8) - snow(x - 8), 16);
  class Ski extends Ride {
    constructor(F) { super(F, 'ski'); this.x = 260; this.y = snow(260); this.v = 250; this.vy = 0; this.rot = slope(260); this.on = true; this.held = false; this.turn = 0; this.flip = 0; this.ball = -330; this.fell = 0; this.roll = 0; this.n = 0; this.gagAt = [1900, 6200, 10300]; this.ob = []; for (let x = 1000; x < SKI_L - 500; x += rnd(430, 720)) { if (x % 1500 > 1050) continue; this.ob.push({ x, k: any(['⛄', '🪨', '🪵']) }); } this.fish = []; for (let x = 700; x < SKI_L - 300; x += 210) this.fish.push({ x, h: any([40, 40, 150, 210]) }); snd.play('ski'); snd.fx('boom'); this.quake = 1; this.shout('大雪球來了！快逃！', 480, 180, 64, '#ff5f6d'); [this.me, this.pal].forEach(p => mood(p, 'sit')); }
    zoomOk() { return this.on && !this.fell && !this.roll && this.ball < this.x - 300; }
    hold(on) { this.held = on; }
    tap() { if (this.over || this.fell || this.roll || this.end) return; this.taps++; if (this.on) { this.on = false; this.vy = Math.min(this.vy, 0) - 540 + SIN(slope(this.x)) * this.v * 0.4; this.turn = 0; snd.fx('boing'); } }
    tumble(t) { this.fell = 1.2; this.v *= 0.35; this.quake = 0.8; snd.fx('hit'); snd.fx('splat'); this.shout(t, 420, 240, 54, '#ff8ad0'); this.burst(380, 380, 40, ['#fff', '#d8f0ff'], 420); this.react(any([this.me, this.pal]), any(['dizzy', 'pop'])); }
    run(dt) {
      if (this.roll) { this.roll += dt; this.x += 470 * dt; this.ball = this.x - 20; this.y = snow(this.x); if (this.roll > 2.4) { this.roll = 0; this.ball = this.x - 430; this.on = false; this.vy = -520; this.v = 460; this.turn = 0; this.rot = 0; snd.fx('pop'); this.shout('吐出來了！', 480, 210, 60, '#6ff0ff'); this.react(this.me, 'dizzy'); } snd.blow(0.5); return; }
      const g = 1150; this.fell = Math.max(0, this.fell - dt); const a = slope(this.x), top = this.end ? 0 : 330 + this.x * 0.016;
      if (this.on) { this.v += (SIN(a) * 620 + (top - this.v) * 1.5) * dt; this.v = clamp(this.v, this.end ? 0 : 130, 700); const nx = this.x + COS(a) * this.v * dt, gy = snow(nx), vy = (gy - this.y) / dt; if (vy - this.vy > 1300 * dt * 60 * 0.9 && !this.end && !this.fell && this.v > 220) { this.on = false; this.turn = 0; snd.fx('swing'); this.vy = Math.min(this.vy, -160) - 120; } else { this.vy = vy; this.y = gy; } this.x = nx; this.rot = mix(this.rot, this.fell ? a + (1.2 - this.fell) * 10 : a, this.fell ? 1 : Math.min(1, dt * 14)); } else {
        this.x += this.v * dt; this.vy += g * dt; this.y += this.vy * dt; if (this.held) { this.rot -= 7.4 * dt; this.turn += 7.4 * dt; } else this.rot += (slope(this.x) * 0.6 - Math.atan2(SIN(this.rot), COS(this.rot))) * Math.min(1, dt * 1.5);
        if (this.y >= snow(this.x) && this.vy > -60) { this.y = snow(this.x); this.on = true; const d = Math.atan2(SIN(this.rot - slope(this.x)), COS(this.rot - slope(this.x))), n = Math.round(this.turn / TAU); this.vy = 0; if (Math.abs(d) > 1.25) this.tumble('摔成一團！'); else { snd.fx('splash'); this.burst(330, 400, 16, ['#fff', '#d8f0ff'], 260); if (n > 0) { this.flip += n; this.n += n * 5; this.v += 130 * n; snd.fx('fan'); this.shout(n > 1 ? `連翻 ${n} 圈！！` : '翻一圈！', 480, 190, 70, '#ffd23f'); this.react(any([this.me, this.pal]), 'star'); if (this.flip >= 5 && !this.did) { this.did = 1; this.gag('n5'); this.last = 'n5'; } } } this.rot = slope(this.x); }
      }
      const h = snow(this.x) - this.y; this.ob.forEach(q => { if (!q.off && Math.abs(q.x - this.x) < 34 && h < 46 && !this.fell) { q.off = true; this.tumble(q.k === '⛄' ? '撞到雪人了！' : '絆倒了！'); } }); this.fish.forEach(q => { if (!q.off && Math.abs(q.x - this.x) < 44 && Math.abs(h + 40 - q.h) < 80) { q.off = true; this.n++; snd.fx('pop'); } });
      if (!this.end) { this.ball += (this.v > 300 ? Math.min(this.v * 0.96, 520) : 372 + this.x * 0.012) * dt; this.ball = Math.max(this.ball, this.x - 620); if (this.ball > this.x - 120) { this.roll = 0.01; snd.fx('boom'); this.quake = 1; this.shout('被雪球捲進去了！！', 480, 190, 62, '#ff5f6d'); } }
      if (this.gagAt.length && this.x > this.gagAt[0] && !this.fell) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ n1: 'honk', n2: 'quack', n3: 'boing', n4: 'click' }[this.ev.id]); } if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.4) this.ev = null; }
      if (this.x > SKI_L && !this.end) { this.end = 0.01; snd.fx('fan'); this.light(0.7); this.shout('逃出來了！！', 480, 200, 92, '#ffd23f'); this.react(this.me, 'star'); } if (this.end) { this.end += dt; if (this.end > 2.6) this.over = true; } snd.blow(clamp(this.v / 600, 0, 1) * 0.6);
    }
    draw(c) {
      const T = this.t, e = this.ev, camx = this.x - 340, camy = this.camy = mix(this.camy === undefined ? this.y - 350 : this.camy, Math.min(this.y + 30, snow(this.x + 120)) - 350, 0.16), X = x => x - camx, Y = y => y - camy; c.fillStyle = grad(c, 0, H, '#4aa8ee', '#bfe6ff', '#f2fbff'); c.fillRect(-60, -60, W + 120, H + 120); c.save(); this.shake(c); em(c, '☀️', 800, 84, 84);
      for (let i = 0; i < 7; i++) { const x = ((i * 260 - camx * 0.18) % 1820 + 1820) % 1820 - 300; c.fillStyle = '#9cc4e6'; c.beginPath(); c.moveTo(x - 210, 470); c.lineTo(x, 130 + i % 3 * 46); c.lineTo(x + 210, 470); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 58, 130 + i % 3 * 46 + 94); c.lineTo(x, 130 + i % 3 * 46); c.lineTo(x + 58, 130 + i % 3 * 46 + 94); c.lineTo(x + 24, 130 + i % 3 * 46 + 76); c.lineTo(x, 130 + i % 3 * 46 + 104); c.lineTo(x - 26, 130 + i % 3 * 46 + 76); c.fill(); }
      for (let k = Math.floor(camx / 190); k < camx / 190 + 7; k++) { const x = k * 190 + (k * 37) % 70; em(c, '🌲', X(x), Y(snow(x)) - 52, 130 + (k * 29) % 50); }
      if (this.x > SKI_L - 900) { c.fillStyle = '#e0457b'; c.fillRect(X(SKI_L) - 8, Y(snow(SKI_L)) - 250, 16, 250); c.fillStyle = '#ffd23f'; rr(c, X(SKI_L) - 90, Y(snow(SKI_L)) - 290, 180, 64, 14); c.fill(); word(c, '終點', X(SKI_L), Y(snow(SKI_L)) - 258, 40, '#b3225b'); }
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-80, 700); for (let x = -80; x <= W + 80; x += 12) c.lineTo(x, Y(snow(x + camx))); c.lineTo(W + 80, 700); c.fill(); c.strokeStyle = '#a9d8f5'; c.lineWidth = 7; c.beginPath(); for (let x = -80; x <= W + 80; x += 12) c.lineTo(x, Y(snow(x + camx)) + 3); c.stroke();
      this.fish.forEach(q => { if (!q.off && Math.abs(X(q.x) - 480) < 560) em(c, '🐟', X(q.x), Y(snow(q.x)) - q.h, 46, 1, 0.2 * SIN(T * 5 + q.x)); }); this.ob.forEach(q => { if (Math.abs(X(q.x) - 480) < 600) { if (q.off) em(c, '💫', X(q.x), Y(snow(q.x)) - 40, 50); else em(c, q.k, X(q.x), Y(snow(q.x)) - 30, 84); } });
      if (e && e.id === 'n1') { const k = scene(e.t, 4.4), x = this.x - 190 + 40 * SIN(T * 2); em(c, '⛄', X(x) - 260 * (1 - k), Y(snow(x)) - 62 - 22 * Math.abs(SIN(T * 10)), 170, 1, 0.12 * SIN(T * 10)); em(c, '🥕', X(this.x) + 70, Y(this.y) - 130, 62, k, 0.4 * SIN(T * 7)); } if (e && e.id === 'n3') { const k = scene(e.t, 4.4); em(c, '🐻', 800 + 260 * (1 - k), Y(snow(camx + 800)) - 110, 250, 1, 0.1 * SIN(T * 8)); em(c, '✋', 690 + 260 * (1 - k), Y(snow(camx + 800)) - 170, 92, 1, 0.5 * SIN(T * 12)); }
      // 大雪球
      const br = 150 + 10 * SIN(T * 3), bx = X(this.ball), by = Y(snow(this.ball)) - br + 20; if (bx > -br - 60) { c.save(); c.translate(bx, by); c.fillStyle = '#eef8ff'; c.strokeStyle = '#9fcfee'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, br, 0, TAU); c.fill(); c.stroke(); c.save(); c.rotate(T * 7); c.strokeStyle = '#c4e3f6'; c.lineWidth = 9; [0, 1, 2].forEach(i => { c.beginPath(); c.arc(0, 0, br * (0.35 + i * 0.22), i * 2, i * 2 + 2.4); c.stroke(); }); em(c, '🌲', br * 0.6, 0, 66, 1, 1); em(c, '⛄', -br * 0.5, br * 0.3, 70, 1, 2); if (this.roll) { c.save(); c.translate(0, -br * 0.72); petDraw(c, this.pal, -10, 30, 0, 0.8, 1); c.restore(); c.save(); c.rotate(Math.PI); c.translate(0, -br * 0.72); petDraw(c, this.me, 10, 30, 0, 0.8, -1); c.restore(); } c.restore(); if (!this.roll) { c.save(); c.scale(2.3, 2.3); mug(c, 'mad', T); c.restore(); } c.restore(); }
      if (!this.roll) { c.save(); c.translate(X(this.x), Y(this.y) - 8); c.rotate(this.rot); const ice = e && e.id === 'n4'; petDraw(c, this.pal, -32, -12, 0, 0.72, 1); petDraw(c, this.me, 32, -12, 0, 0.72, 1); if (e && e.id === 'n2') { const k = scene(e.t, 4.4); em(c, '🐧', -92, -46 - 10 * Math.abs(SIN(T * 7)), 74 * k + 1); em(c, '🐧', 92, -44 - 10 * Math.abs(SIN(T * 7 + 1)), 66 * k + 1); } c.fillStyle = '#c8452f'; rr(c, -86, -18, 172, 16, 8); c.fill(); c.strokeStyle = '#8a5a34'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-92, 6); c.lineTo(86, 6); c.quadraticCurveTo(118, 4, 112, -28); c.stroke(); c.beginPath(); [-50, 50].forEach(x => { c.moveTo(x, -4); c.lineTo(x, 6); }); c.stroke(); if (ice) { c.fillStyle = 'rgba(150,220,255,.5)'; c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, -84, -150, 168, 146, 16); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-62, -128); c.lineTo(-36, -102); c.moveTo(-64, -102); c.lineTo(-52, -90); c.stroke(); } c.restore(); }
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(((i * 97 - camx * 0.7 + 60 * SIN(T + i)) % 1000 + 1000) % 1000 - 20, (i * 61 + T * (70 + i % 4 * 30)) % 560, 2 + i % 3, 0, TAU); c.fill(); }
      c.restore(); const gap = Math.max(0, Math.round((this.x - this.ball - 120) / 12)); this.meter(c, `離雪球 ${gap} 公尺　翻 ${this.flip} 圈`, this.x / SKI_L, gap < 12 ? '#ff5f6d' : '#6ff0ff'); this.top(c);
    }
    score() { return [`吃到 ${this.n} 分，翻了 ${this.flip} 圈`, this.flip >= 5 ? '你是翻跟斗大王！' : '雪球說：別跑那麼快嘛！']; }
  }

  // ════════ 🪂 高空跳傘：穿過圈圈，看準時間開傘，降落在靶心 ════════
  const DIVE_T = 22;
  class Dive extends Ride {
    constructor(F) { super(F, 'dive'); this.aimy = true; this.pads = {}; this.keys = {}; this.lean = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.tx = null; this.n = 0; this.combo = 0; this.ob = []; this.re = 0.9; this.gagAt = [5, 11, 17]; this.ph = 'fall'; this.pt = 0; this.pts = 0; this.wx = 0; snd.play('dive'); snd.fx('drop'); this.shout('跳！！', 480, 200, 110, '#ffd23f'); [this.me, this.pal].forEach(p => mood(p, 'happy', 99)); }
    zoomOk() { return this.ph === 'fall' && this.t < DIVE_T - 2; }
    tap() { if (this.over) return; this.taps++; if (this.ph === 'open' && !this.ok) { this.open(true); } else if (this.ph === 'fall') { snd.fx('scream'); this.shout(any(['呀呼～！', '我會飛！', '哇啊啊！']), rnd(260, 700), rnd(110, 200), 44); } }
    open(me) { this.ok = 1; this.pt = 0; this.ph = 'glide'; snd.fx('boing'); this.quake = 0.8; this.shout(me ? '開傘成功！' : '小鳥幫你打開了！', 480, 190, 70, '#6ff0ff'); this.x = rnd(-200, 200); this.y = rnd(-60, 60); this.vx = this.vy = 0; this.tx = null; snd.play('wheel'); this.react(this.me, me ? 'star' : 'pop'); }
    pad(id, u, first) { padSet(this, id, u, first); } down(x, y) { this.tx = [x, y]; if (this.ph === 'open') this.tap(); } move(x, y) { if (this.tx) this.tx = [x, y]; } up() { this.tx = null; }
    key(k, on) { if (!/^Arrow/.test(k)) return false; this.keys[k] = on; return true; }
    run(dt) {
      const sd = leanBtn(this), K = this.keys; this.pt += dt; let ax = sd, ay = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (this.tx) { const g = this.ph === 'glide'; ax = clamp((this.tx[0] - 480 - (g ? 0 : this.x)) / (g ? 130 : 70), -1, 1); ay = clamp((this.tx[1] - (g ? 340 : 270 + this.y)) / (g ? 130 : 70), -1, 1); }
      const gl = this.ph === 'glide', P = gl ? 620 : 2100; this.vx += ax * P * dt; this.vy += ay * P * dt; if (gl) { this.wx = 120 * SIN(this.t * 0.9); this.vx += this.wx * dt; this.vy += 60 * COS(this.t * 0.7) * dt; } const f = Math.exp(-dt * (gl ? 1.6 : 3.6)); this.vx *= f; this.vy *= f; this.x = clamp(this.x + this.vx * dt, -360, 360); this.y = clamp(this.y + this.vy * dt, -150, 150);
      if (this.ph === 'fall') {
        this.re -= dt; if (this.re <= 0 && this.t < DIVE_T - 2.4) { this.re = rnd(0.75, 1.05); this.k = (this.k || 0) + 1; if (this.k % 4 === 0) this.ob.push({ k: any(['🐦', '⛈️', '🎈']), x: rnd(-260, 260), y: 0, z: 6 }); else { this.rx = clamp((this.rx || 0) + rnd(-210, 210), -260, 260); this.ob.push({ k: 'o', x: this.rx, y: 0, z: 6, g: this.k % 5 === 1 }); } }
        this.ob.forEach(q => { const was = q.z; q.z -= dt * (2.5 + this.t * 0.03); if (was > 1 && q.z <= 1) { const d = Math.abs(q.x - this.x), dy = Math.abs(q.y - this.y * 0.35); if (q.k === 'o') { if (d < 92 && dy < 90) { this.combo++; this.n++; this.pts += q.g ? 3 : 1; snd.fx(q.g ? 'new' : 'pop'); this.shout(this.combo > 2 ? `連續 ${this.combo}！` : q.g ? '金圈 +3' : '穿過去了！', 480 + this.x, 200, 42, q.g ? '#ffd23f' : '#6ff0ff'); this.burst(480 + this.x, 290, 14, ['#ffe45e', '#fff'], 300); if (this.n === 12) { this.gag('d5'); this.last = 'd5'; snd.fx('fan'); this.react(this.me, 'star'); } } else this.combo = 0; } else if (d < 80) { this.combo = 0; snd.fx(q.k === '🎈' ? 'pop' : 'hit'); this.quake = 0.8; this.vx += (this.x > q.x ? 1 : -1) * 620; this.shout(q.k === '⛈️' ? '被電到了！' : q.k === '🎈' ? '氣球破了！' : '小鳥：看路啊！', 480 + this.x, 190, 46, '#ff8ad0'); this.react(any([this.me, this.pal]), q.k === '⛈️' ? 'scream' : 'pop'); } } }); this.ob = this.ob.filter(q => q.z > 0.25);
        if (this.t > DIVE_T) { this.ph = 'open'; this.pt = 0; this.ob = []; snd.fx('rise'); }
      } else if (this.ph === 'open') { if (this.pt > 2.6) this.open(false); } else if (gl) { if (this.pt > 8) { this.ph = 'land'; this.pt = 0; const d = Math.hypot(this.x, this.y * 1.5), p = d < 42 ? 10 : d < 95 ? 6 : d < 160 ? 3 : 0; this.pts += p; this.got = p; snd.fx(p ? 'fan' : 'splat'); this.quake = 0.7; this.shout(p === 10 ? '正中靶心！！ +10' : p ? `降落！ +${p}` : '掉進泥巴了！', 480, 190, 70, p ? '#ffd23f' : '#c98a4a'); this.react(this.me, p === 10 ? 'star' : p ? 'wind' : 'cry'); } } else if (this.pt > 2.6) this.over = true;
      if (this.gagAt.length && this.t > this.gagAt[0]) { this.gagAt.shift(); this.ev = { id: this.plan.shift(), t: 0 }; this.gag(this.ev.id); this.last = this.ev.id; snd.fx({ d1: 'honk', d2: 'pop', d3: 'swing', d4: 'ghost' }[this.ev.id]); if (this.ev.id === 'd3') { this.react(this.me, 'wind', 3.4); this.react(this.pal, 'wind', 3.4); } } if (this.ev) { this.ev.t += dt; if (this.ev.t > 4.4) this.ev = null; } snd.blow(this.ph === 'fall' ? 0.85 : 0.15);
    }
    draw(c) {
      const T = this.t, e = this.ev, gl = this.ph === 'glide' || this.ph === 'land', k = this.ph === 'fall' ? T / DIVE_T * 0.35 : this.ph === 'open' ? 0.35 + this.pt * 0.03 : this.ph === 'glide' ? 0.45 + this.pt / 8 * 0.55 : 1, z = mix(0.2, 1, k * k), ox = 480 - (gl ? this.x : this.x * 0.3), oy = (gl ? 418 : 300) - (gl ? this.y * 1.0 : this.y * 0.3);
      c.fillStyle = '#7cc96f'; c.fillRect(0, 0, W, H); c.save(); this.shake(c); c.save(); c.translate(ox, oy); c.scale(z * 1.5, z * 1.5); for (let i = -7; i < 8; i++) for (let j = -5; j < 6; j++) { c.fillStyle = ['#8ed67c', '#6dbb63', '#e6d27a', '#a9dc86', '#7fc98f'][((i * 3 + j * 2) % 5 + 5) % 5]; c.fillRect(i * 190 + 3, j * 150 + 3, 184, 144); if ((i * 7 + j * 3) % 4 === 0 && (i || j)) em(c, ['🏠', '🌳', '🐄', '🎪'][(i % 4 + 4) % 4], i * 190 + 95, j * 150 + 75, 62); } c.strokeStyle = '#6fc4f2'; c.lineWidth = 46; c.beginPath(); c.moveTo(-1500, 260); c.bezierCurveTo(-500, 60, -300, 520, 1500, 210); c.stroke(); if (this.ph !== 'fall') [[160, '#ff5f6d'], [110, '#fff'], [64, '#ff5f6d'], [26, '#ffd23f']].forEach(([r, q]) => { c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, r, r * 0.72, 0, 0, TAU); c.fill(); }); c.restore();
      c.fillStyle = `rgba(150,215,255,${0.5 * (1 - k)})`; c.fillRect(-60, -60, W + 120, H + 120);
      if (this.ph === 'fall') { for (let i = 0; i < 9; i++) { const q = (i / 9 + T * 0.34) % 1, s = 0.2 + q * q * 3, a = i * 2.4, r = 90 + q * q * 620; em(c, '☁️', 480 + COS(a) * r, 270 + SIN(a) * r * 0.75, 90 * s, 0.8 * SIN(q * Math.PI)); } c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 4; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + i * 1.3, r = 150 + (T * 760 + i * 97) % 480; c.beginPath(); c.moveTo(480 + COS(a) * r, 270 + SIN(a) * r); c.lineTo(480 + COS(a) * (r + 60), 270 + SIN(a) * (r + 60)); c.stroke(); } }
      const px = 480 + (gl ? 0 : this.x), py = 300 + (gl ? 0 : this.y * 0.5), obs = q => { const s = 1 / q.z, X = 480 + q.x * s + this.x * 0 * s, Y = 290 + q.y * s; if (q.k === 'o') { c.lineWidth = 20 * s; c.strokeStyle = q.g ? '#ffd23f' : '#ff5fa2'; c.beginPath(); c.ellipse(X, Y, 112 * s, 92 * s, 0, 0, TAU); c.stroke(); c.lineWidth = 6 * s; c.strokeStyle = '#fff'; c.stroke(); } else em(c, q.k, X, Y, 130 * s, clamp(2.5 - s, 0, 1)); };
      this.ob.filter(q => q.z > 1).sort((a, b) => b.z - a.z).forEach(obs);
      if (gl) { const sw = 0.12 * SIN(T * 1.6) + this.vx * 0.0006, sc = this.ph === 'land' ? 1 - 0.1 * ease(this.pt * 3) : 1; c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(480, 420, 34 + 30 * k, 11 + 9 * k, 0, 0, TAU); c.fill(); c.save(); c.translate(px, py + 40); c.rotate(sw); c.scale(sc, sc); if (this.ph !== 'land') { const pz = this.seen.includes('d1'); c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-150 + i * 50, -170); c.lineTo(i < 3.5 ? -44 : 44, -50); c.stroke(); } if (pz) em(c, '🍕', 0, -215, 300, 1, Math.PI); else for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff5f6d', '#ffd23f', '#54c46a', '#4fb6f2', '#b07bf0', '#ff8ad0'][i]; c.beginPath(); c.moveTo(0, -300); c.quadraticCurveTo(-190 + i * 63, -292, -165 + i * 55, -170); c.quadraticCurveTo(-137 + i * 55, -192, -110 + i * 55, -170); c.quadraticCurveTo(-127 + i * 63, -292, 0, -300); c.fill(); } } petDraw(c, this.pal, -48, 78, 0, 0.78, 1); petDraw(c, this.me, 48, 78, 0, 0.78, -1); if (this.got === 0 && this.ph === 'land') { c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(0, 84, 150, 30, 0, 0, TAU); c.fill(); } c.restore(); } else {
        const fl = 5 * SIN(T * 26), tilt = this.vx * 0.0007; c.save(); c.translate(px, py); c.rotate(tilt); petDraw(c, this.pal, -62, 66 + fl, -0.5 + 0.05 * SIN(T * 31), 0.84, 1); petDraw(c, this.me, 62, 66 - fl, 0.5 + 0.05 * SIN(T * 29), 0.84, -1); if (e && e.id === 'd2') { const q = scene(e.t, 4.4); [-62, 62].forEach((x, i) => em(c, '🍭', x, 20 + 5 * SIN(T * 9 + i), 70 * q + 1)); em(c, '☁️', 0, 62, 260 * q + 1, 0.95); } c.restore(); }
      if (e && e.id === 'd1' && !gl) { const q = scene(e.t, 4.4); em(c, '🍕', 480, 130 - 220 * (1 - q), 210, 1, 0.2 * SIN(T * 5)); em(c, '🐦', 360, 120 - 220 * (1 - q), 80); em(c, '🐦', 600, 120 - 220 * (1 - q), 80); } if (e && e.id === 'd4') { const q = scene(e.t, 4.4), x = mix(-260, 1200, e.t / 4.4); em(c, '🐄', x, 170 + 20 * SIN(T * 4), 170 * q + 1, 1, 0.3 * SIN(T * 3)); em(c, '🎈', x - 30, 60 + 20 * SIN(T * 4), 90); em(c, '🎈', x + 40, 50 + 20 * SIN(T * 4), 90); }
      this.ob.filter(q => q.z <= 1).forEach(obs); if (this.ph === 'open') { const q = 1 + 0.08 * SIN(T * 20); word(c, '快開傘！', 480, 120, 96 * q, '#ff3f5f'); } if (this.ph === 'glide') { word(c, '飛到靶心上面！', 480, 500, 48, '#fff', 0, '#1f6fa8'); em(c, '💨', this.wx > 0 ? 130 : 830, 300, 70, Math.abs(this.wx) / 130, this.wx > 0 ? Math.PI : 0); }
      c.restore(); this.meter(c, `${this.pts} 分　穿過 ${this.n} 個圈圈`, this.n / 12, '#ffd23f'); if (this.ph === 'fall') this.clock(c, DIVE_T, '開傘'); else if (this.ph === 'glide') { c.fillStyle = 'rgba(25,15,50,.72)'; rr(c, W - 190, 18, 170, 46, 16); c.fill(); c.fillStyle = '#fff'; c.font = `bold 24px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`降落 ${Math.ceil(8 - this.pt)} 秒`, W - 105, 42); } this.top(c);
    }
    score() { return [`得到 ${this.pts} 分`, this.got === 10 ? '正中靶心，太神了！' : this.got === 0 ? '泥巴澡，洗得好開心！' : '穩穩降落，腳還在發抖！']; }
  }
  const PLAY = { kart: Kart, space: Space, ski: Ski, dive: Dive, coaster: Coaster, pirate: Pirate, bumper: Bumper, tower: Tower, haunt: Haunt, flume: Flume, cup: Cups, mole: Mole, wheel: Wheel };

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
    c.fillStyle = '#e0457b'; [330, 604].forEach(x => { rr(c, x, 200, 30, 224, 6); c.fill(); }); c.fillStyle = '#ffd23f'; rr(c, 300, 130, 364, 82, 24); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); word(c, '想玩哪一個？', 482, 172, 44, '#b3225b'); for (let i = 0; i < 16; i++) { c.fillStyle = ['#fff', '#ff5fa2', '#1fb6e8'][(i + Math.floor(t * 4)) % 3]; c.beginPath(); c.arc(316 + i * 22.2, i % 2 ? 139 : 203, 4.5, 0, TAU); c.fill(); }
    [[790, '#ff5f6d'], [70, '#4fb6f2']].forEach(([x, col]) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, 340); c.lineTo(x + 76, 396); c.lineTo(x - 76, 396); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : col; c.fillRect(x - 70 + i * 23.4, 396, 23.5, 56); } });
    [[300, 300, '🎈'], [668, 290, '🎈'], [876, 440, '🍿'], [60, 470, '🍦']].forEach(([x, y, ch], i) => em(c, ch, x, y + 6 * SIN(t * 2 + i), 46));
    c.fillStyle = 'rgba(40,20,10,.25)'; [380, 580].forEach(x => { c.beginPath(); c.ellipse(x, 506, 60, 10, 0, 0, TAU); c.fill(); });
    petDraw(c, F.me, 580, 504, 0, 1.08, -1); petDraw(c, F.pal, 380, 504, 0, 1.08, 1);
    if (F.line && F.lineT > 0) { const p = F.line[0], x = p === F.me ? 580 : 380; bubble(c, F.line[1], x + (p === F.me ? 40 : -40), 504 + p.top[1] * 1.08 - 34, p === F.me ? '#2fa86b' : '#f0883e'); }
  }

  // ════════ 🎪 大門口（v3.169.0，老師 2027-01-01：歡樂主題樂園的大門，有入口、購票處）════════
  const GX = 440;   // 大門中間
  const tower3 = (c, x, y, w, h, col, t, i) => {   // 糖果塔：條紋、尖屋頂、小旗子
    c.fillStyle = '#fff'; c.fillRect(x - w / 2, y - h, w, h); c.save(); c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.clip(); c.fillStyle = col; for (let k = -2; k < h / 26 + 2; k += 2) { c.beginPath(); c.moveTo(x - w / 2, y - k * 26); c.lineTo(x + w / 2, y - k * 26 - w * 0.7); c.lineTo(x + w / 2, y - k * 26 - w * 0.7 - 26); c.lineTo(x - w / 2, y - k * 26 - 26); c.fill(); } c.restore();
    c.fillStyle = mixCol(col, -0.15); c.beginPath(); c.moveTo(x - w / 2 - 12, y - h); c.lineTo(x, y - h - w * 1.35); c.lineTo(x + w / 2 + 12, y - h); c.fill(); c.strokeStyle = '#8a5a34'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - h - w * 1.35); c.lineTo(x, y - h - w * 1.35 - 34); c.stroke();
    const f = 5 * SIN(t * 6 + i); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(x, y - h - w * 1.35 - 34); c.quadraticCurveTo(x + 18, y - h - w * 1.35 - 34 + f, x + 36, y - h - w * 1.35 - 25); c.quadraticCurveTo(x + 18, y - h - w * 1.35 - 18 + f, x, y - h - w * 1.35 - 15); c.fill();
  };
  const flags = (c, x0, y0, x1, y1, sag, t) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke(); const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 34); for (let i = 1; i < n; i++) { const k = i / n, x = mix(mix(x0, (x0 + x1) / 2, k), mix((x0 + x1) / 2, x1, k), k), m = (y0 + y1) / 2 + sag * 2, y = mix(mix(y0, m, k), mix(m, y1, k), k), q = 3 * SIN(t * 4 + i); c.fillStyle = ['#ff5f8a', '#ffd23f', '#4fc3f0', '#7bd66e', '#b07bf0'][i % 5]; c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.lineTo(x + q, y + 24); c.fill(); } };
  function gate(c, F, t) {
    const inn = F.inT || 0, open = ease((inn - 0.9) * 1.6), walk = ease((inn - 1.3) / 1.7), sky = grad(c, 0, 430, '#38b6f1', '#a8e6ff', '#fff0c9'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.save(); c.translate(GX, 400); c.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(COS(a) * 900, SIN(a) * 900); c.lineTo(COS(a + 0.2) * 900, SIN(a + 0.2) * 900); c.fill(); } c.restore();
    [[90, 80], [330, 44], [860, 66]].forEach(([x, y], i) => em(c, '☁️', (x + t * 5 + i * 9) % 1100 - 60, y, 84, 0.95));
    // 遠處：摩天輪、雲霄飛車、城堡
    const fx = 120, fy = 232, fr = 118; c.strokeStyle = '#fff'; c.lineWidth = 11; c.beginPath(); c.moveTo(fx - 62, 420); c.lineTo(fx, fy); c.lineTo(fx + 62, 420); c.stroke(); c.lineWidth = 6; c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 0.3, x = fx + COS(a) * fr, y = fy + SIN(a) * fr; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(x, y); c.stroke(); c.fillStyle = ['#ff5f8a', '#ffb52e', '#2fa9e0', '#54c46a', '#9a6cf0'][i % 5]; rr(c, x - 16, y, 32, 28, 9); c.fill(); c.fillStyle = '#fff6d8'; c.fillRect(x - 10, y + 6, 20, 9); }
    const rail = x => 262 + 84 * SIN((x - 560) * 0.02 + 1) + 16 * SIN(x * 0.05); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; for (let x = 570; x < 980; x += 38) { c.beginPath(); c.moveTo(x, rail(x)); c.lineTo(x, 430); c.stroke(); } c.strokeStyle = '#ff4f7b'; c.lineWidth = 9; c.beginPath(); for (let x = 560; x <= 980; x += 8) c.lineTo(x, rail(x)); c.stroke(); { const x = 560 + ((t * 0.2) % 1) * 480; [0, 30, 60].forEach((d, i) => { const q = x - d; if (q > 560) { c.fillStyle = ['#ffd23f', '#2fa9e0', '#54c46a'][i]; rr(c, q - 13, rail(q) - 21, 26, 17, 6); c.fill(); } }); }
    [[372, 92, 38, '#9a6cf0'], [508, 92, 38, '#2fa9e0'], [440, 150, 58, '#ff7ab0']].forEach(([x, h, w, col], i) => tower3(c, x, 400, w, h + 90, col, t, i));
    c.fillStyle = '#58b368'; c.fillRect(0, 404, W, 140); c.fillStyle = '#6cc77b'; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(i * 90, 408, 62, 22, 0, 0, TAU); c.fill(); } c.fillStyle = '#ffe2b0'; c.beginPath(); c.moveTo(GX - 72, 404); c.lineTo(GX + 72, 404); c.lineTo(GX + 250, H); c.lineTo(GX - 250, H); c.fill(); c.strokeStyle = '#f3c988'; c.lineWidth = 3; for (let i = 1; i < 6; i++) { const y = 404 + i * i * 5.4; c.beginPath(); c.moveTo(GX - 72 - (y - 404) * 1.3, y); c.lineTo(GX + 72 + (y - 404) * 1.3, y); c.stroke(); }
    for (let i = 0; i < 9; i++) em(c, ['🌷', '🌼', '🌸'][i % 3], [20, 60, 104, 150, 196, 700, 920, 940, 660][i], [500, 522, 498, 520, 506, 528, 500, 526, 512][i], 30);
    for (let i = 0; i < 7; i++) { const k = (t * 0.06 + i * 0.143) % 1; em(c, '🎈', (i * 173 + 60) % W + 24 * SIN(t + i), 560 - k * 640, 40); }
    // 往裡面走的兩隻（在大門後面）
    const go = (p, x, side) => { const k = walk, y = mix(508, 420, k), s = mix(1.05, 0.5, k); c.globalAlpha = clamp((1 - k) * 6, 0, 1); petDraw(c, p, mix(x, GX + side * 26, k), y - Math.abs(SIN(inn * 11)) * 7 * (inn > 1.3 ? 1 : 0), 0, s, inn > 1.3 ? -side : side < 0 ? 1 : -1); c.globalAlpha = 1; };
    const behind = walk > 0.72; if (behind && F.pal) { go(F.pal, 330, -1); go(F.me, 560, 1); }
    // 大門：兩座塔、招牌、柵門
    const G = 104; c.fillStyle = '#ffb52e'; [-1, 1].forEach(s => { c.save(); c.translate(GX + s * G, 300); c.scale(mix(1, 0.22, open), 1); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ffd23f' : '#ff9f2e'; rr(c, -s * (i * 20 + 16) - 7, 4 + 14 * SIN(i), 14, 128 - 14 * SIN(i), 7); c.fill(); } c.fillStyle = '#e0457b'; c.fillRect(s > 0 ? -104 : 0, 50, 104, 11); c.fillRect(s > 0 ? -104 : 0, 104, 104, 11); c.restore(); });
    tower3(c, GX - G - 30, 436, 60, 190, '#ff4f7b', t, 3); tower3(c, GX + G + 30, 436, 60, 190, '#ff4f7b', t, 4);
    flags(c, 0, 60, GX - 170, 120, 46, t); flags(c, GX + 170, 120, W, 40, 52, t);
    c.fillStyle = '#7a2fb8'; c.beginPath(); c.moveTo(GX - 186, 250); c.quadraticCurveTo(GX, 96, GX + 186, 250); c.lineTo(GX + 186, 186); c.quadraticCurveTo(GX, 30, GX - 186, 186); c.fill(); c.fillStyle = '#ffd23f'; rr(c, GX - 176, 136, 352, 84, 28); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); word(c, '汪汪遊樂場', GX, 180, 52, '#c8265f'); for (let i = 0; i < 30; i++) { c.fillStyle = ['#fff', '#ff5fa2', '#23b0e6'][(i + Math.floor(t * 5)) % 3]; const k = i % 15; c.beginPath(); c.arc(GX - 161 + k * 23, i < 15 ? 146 : 211, 5, 0, TAU); c.fill(); }
    em(c, '⭐', GX, 86 + 4 * SIN(t * 3), 62, 1, 0.15 * SIN(t * 2)); c.fillStyle = '#23855a'; rr(c, GX - 62, 236, 124, 42, 14); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#fff'; c.font = `900 28px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('入　口', GX, 258);
    // 購票處
    const bx = 800; c.fillStyle = 'rgba(40,60,30,.25)'; c.beginPath(); c.ellipse(bx, 500, 118, 14, 0, 0, TAU); c.fill(); c.fillStyle = '#2fa9e0'; rr(c, bx - 104, 250, 208, 250, 12); c.fill(); c.fillStyle = '#5b3a7a'; rr(c, bx - 78, 290, 156, 118, 12); c.fill(); c.save(); rr(c, bx - 78, 290, 156, 118, 12); c.clip(); c.fillStyle = '#8a62b0'; c.fillRect(bx - 78, 290, 156, 40); petDraw(c, F.clerk, bx, 428, 0, 0.84, -1); em(c, '🎫', bx + 56, 320, 30); em(c, '🎫', bx - 58, 312, 24); c.restore();
    c.fillStyle = '#fff'; rr(c, bx - 116, 402, 232, 22, 8); c.fill(); c.fillStyle = '#ffd23f'; rr(c, bx - 90, 436, 180, 48, 12); c.fill(); word(c, '購票處', bx, 461, 34, '#c8265f'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff4f7b'; const x = bx - 124 + i * 31; c.beginPath(); c.moveTo(x + 6, 214); c.lineTo(x + 30, 214); c.lineTo(x + 31, 262); c.arc(x + 15.5, 262, 15.5, 0, Math.PI); c.fill(); }
    // 氣球攤、飄上天的氣球、彩紙
    [0, 1, 2, 3, 4].forEach(i => { const x = 252 + (i - 2) * 20, y = 330 - (i % 2) * 26 + 4 * SIN(t * 2 + i); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(252, 444); c.lineTo(x, y + 20); c.stroke(); c.fillStyle = ['#ff5f8a', '#ffd23f', '#4fc3f0', '#7bd66e', '#b07bf0'][i]; c.beginPath(); c.ellipse(x, y, 19, 23, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - 6, y - 8, 5, 7, 0.5, 0, TAU); c.fill(); });
    if (!F.calm) for (let i = 0; i < 46; i++) { const y = (i * 53 + t * (36 + i % 5 * 12)) % 560 - 10; c.save(); c.translate((i * 97 + 30 * SIN(t * 1.3 + i)) % W, y); c.rotate(t * 3 + i); c.fillStyle = ['#ff5f8a', '#ffd23f', '#fff', '#4fc3f0', '#b07bf0'][i % 5]; c.fillRect(-5, -3, 10, 6); c.restore(); }
    em(c, '🍿', 60, 452, 58); em(c, '🍦', 690, 478, 46);
    if (!behind) { c.fillStyle = 'rgba(60,40,10,.22)'; if (F.pal) { c.beginPath(); c.ellipse(330, 510, 56, 9, 0, 0, TAU); if (!walk) c.fill(); } if (!walk) { c.beginPath(); c.ellipse(560, 510, 56, 9, 0, 0, TAU); c.fill(); } if (F.pal) go(F.pal, mix(-120, 330, ease(inn * 1.4)), -1); go(F.me, 560, 1); }
    if (inn > 0.5 && inn < 1.5) { em(c, '🎫', 330, 350 - 40 * ease(inn - 0.5), 60, clamp((1.5 - inn) * 4, 0, 1)); em(c, '🎫', 560, 350 - 40 * ease(inn - 0.5), 60, clamp((1.5 - inn) * 4, 0, 1)); }
    if (F.line && F.lineT > 0) { const p = F.line[0]; if (p === F.clerk) bubble(c, F.line[1], 740, 236, '#2f7fb8'); else bubble(c, F.line[1], p === F.me ? 560 : 330, 508 + p.top[1] * 1.05 - 32, p === F.me ? '#2fa86b' : '#f0883e'); }
    const out = ease((inn - 2.9) * 2.6); if (out > 0) { c.fillStyle = '#1a1040'; c.beginPath(); c.rect(0, 0, W, H); c.arc(GX, 330, Math.max(0.1, 900 * (1 - out)), 0, TAU, true); c.fill(); }
  }

  // ════════ 搞笑照片 ════════
  const CAPTION = { coaster: ['今天最好笑的臉', '頭髮被風吹壞了', '笑到肚子好痛', '我不怕！（腿在發抖）'], pirate: ['船長，我想回家', '暈船了，不要搖！', '報告船長，鞋子不見了'], bumper: ['誰教你這樣開車的？', '這不是撞，是抱抱', '警察叔叔看了都搖頭'], tower: ['我的心還在上面', '頭髮全部站起來了', '腳軟了，走不動'], haunt: ['鬼看到我都跑掉了', '我不怕，是相機在抖', '今天叫得最大聲'], flume: ['洗澡免費，還送鴨子', '全身都濕透了', '衣服擰一擰，有一桶水'], cup: ['走路變成 S 形', '眼前有三個我', '地板一直在轉'], mole: ['地鼠看到我都躲起來', '我的手超快！', '槌子說：我好累'], wheel: ['全世界最好的位子', '爆米花快吃光了', '最好的朋友'], kart: ['開太快，臉歪掉了', '車子：我想休息', '風好大，眼睛睜不開'], space: ['外星人都認識我了', '太空裡沒有廁所', '我是太空英雄'], ski: ['屁股凍成冰塊了', '雪球：你別跑！', '鼻水結冰了'], dive: ['臉被風吹歪了', '我會飛！……才怪', '頭髮再也下不來了'] };
  const ON = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'p2', 'p3', 'p4', 'p5', 'b6', 't2', 't3', 'h3', 'w2', 'w5', 'u2', 'u4', 'm4']);   // stick 畫得出來的
  const POSE = { kart: ['c3', 'c4'], space: ['c1', 'u4'], ski: ['p4', 'c4'], dive: ['c3', 'c4', 't2'], coaster: ['c1', 'c3', 'c4'], pirate: ['p2', 'p3', 'p4'], bumper: ['p3', 'c3', 'c4'], tower: ['t2', 't3'], haunt: ['h3'], flume: ['w2', 'w5'], cup: ['p3', 'u2', 'u4'], mole: ['m4'], wheel: ['c4'] };
  function photo(c, F, t) {
    const R = F.res, col = RIDES[R.id].col, k = ease(t * 2.2);
    c.fillStyle = grad(c, 0, H, '#2a1560', col); c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.07)'; c.rotate(TAU / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(700, -60); c.lineTo(700, 60); c.fill(); } c.restore();
    R.conf.forEach(q => { c.fillStyle = q[3]; c.save(); c.translate((q[0] + 30 * SIN(t * 2 + q[1])) % W, (q[1] + t * q[2]) % (H + 20) - 10); c.rotate(t * 3 + q[0]); c.fillRect(-6, -3, 12, 6); c.restore(); });
    c.save(); c.translate(W / 2, mix(-360, 262, k)); c.rotate(-0.035); c.fillStyle = '#fffdf8'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; rr(c, -250, -222, 500, 440, 12); c.fill(); c.shadowBlur = 0;
    c.save(); rr(c, -226, -198, 452, 312, 6); c.clip(); c.fillStyle = grad(c, -198, 114, '#7fd0ff', '#ffe3a6'); c.fillRect(-226, -198, 452, 312); em(c, RIDES[R.id].ico, 150, -130, 84, 0.35); em(c, RIDES[R.id].ico, -160, -120, 64, 0.3);
    const fit = p => Math.min(1.6, 250 / Math.max(120, -p.top[1])), g = R.gag, two = g === 'p4' || g === 'w2';
    [[F.pal, -116, 1, 0.06], [F.me, 116, -1, -0.06]].forEach(([p, x, d, r], i) => { const sc = fit(p); petDraw(c, p, x, 120, r, sc, d); if (g && (two || (i === 1) === R.onMe)) { c.save(); c.translate(x, 120); c.rotate(r); c.scale(sc, sc); stick(c, g, p, 1 + t * 0.2, d); c.restore(); } });
    c.restore(); c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 32px ${TEXT}`; c.fillText(R.cap, 0, 146); c.font = `bold 21px ${TEXT}`; c.fillStyle = col; c.fillText(`${R.score[0]}　${R.score[1]}`, 0, 188, 470); c.restore();
  }

  // ════════ 畫面 ════════
  let F = null;
  const css = `
.ff{position:fixed;inset:0;z-index:9050;background:#1a1040;color:#fff;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;font:17px/1.5 "Microsoft JhengHei UI","PingFang TC","Noto Sans TC","PuppyEmoji",sans-serif}
.ff-bar{display:flex;align-items:center;gap:10px;padding:8px 14px;padding-top:max(8px,env(safe-area-inset-top));background:#2b1766}.ff-bar b{flex:1;font-size:20px}.ff-tk{background:#ffd23f;color:#4a2f00;border-radius:999px;padding:4px 14px;font-weight:700;white-space:nowrap}
.ff button{font-family:inherit;font-weight:700;border:0;border-radius:16px;min-height:48px;padding:8px 16px;font-size:17px;line-height:1.3;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;background:#fff;color:#3a2560}.ff button:focus-visible{outline:4px solid #6ff0ff;outline-offset:2px}.ff button:disabled{opacity:.5;cursor:default}
.ff canvas{display:block;margin:0 auto;width:min(100%,calc(64vh*960/540));aspect-ratio:960/540;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.ff.home canvas{width:min(100%,calc(46vh*960/540))}
.ff-p{width:min(100%,1060px);margin:0 auto;padding:12px 14px 20px;box-sizing:border-box}.ff-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}.ff-row>*{flex:1 1 180px}
.ff-rides{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}@media(max-width:700px){.ff-rides{grid-template-columns:repeat(2,1fr);gap:10px}}
.ff .ride{color:#fff;min-height:76px;font-size:21px;box-shadow:0 5px 0 rgba(0,0,0,.35)}.ff .ride:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}.ff .ride small{display:block;font-size:14.5px;font-weight:400}
.ff .big{width:100%;min-height:84px;font-size:30px;color:#4a2f00;background:linear-gradient(#ffe45e,#ffb52e);box-shadow:0 6px 0 #b9720c}.ff .big:active{transform:translateY(4px);box-shadow:0 2px 0 #b9720c}
.ff .big.pad{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;padding-left:0;padding-right:0;min-height:112px;margin:14px 0 26px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .12s}.ff .big.pad span{pointer-events:none}.ff .big.pad span+span{border-left:3px dashed rgba(74,47,0,.35)}.ff .big.pad.l,.ff .big.pad.l:active{transform:rotate(-5deg) translateY(4px)}.ff .big.pad.r,.ff .big.pad.r:active{transform:rotate(5deg) translateY(4px)}
@media(min-width:700px){.ff .big.pad.l,.ff .big.pad.l:active{transform:rotate(-3deg) translateY(4px)}.ff .big.pad.r,.ff .big.pad.r:active{transform:rotate(3deg) translateY(4px)}}
.ff p{margin:8px 2px;text-align:center}.ff-pals{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0 2px;align-items:center}.ff .pal{min-height:44px;padding:4px 14px;font-size:16px;background:#4a2f8f;color:#fff}.ff .pal[aria-pressed=true]{background:#6ff0ff;color:#1a1040}
.ff-rides.g{grid-template-columns:repeat(auto-fit,minmax(min(220px,46%),1fr))}.ff h3{margin:2px 0 10px;text-align:center;font-size:21px}.ff h3.n{margin-top:20px}.ff-out{background:#fff3c9;color:#4a2f00;border-radius:16px;padding:12px 16px}.ff-msg{min-height:1.5em;font-weight:700;color:#ffe45e}.ff-share{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:18px;align-items:center;max-width:820px;margin:0 auto}.ff-qr{background:#fff;border-radius:16px;overflow:hidden;max-width:min(300px,38vh);margin:0 auto;width:100%;min-height:120px}.ff-qr svg{display:block;width:100%;height:auto}.ff-code{display:block;text-align:center;font:700 52px/1.15 Consolas,Menlo,"Roboto Mono",monospace;letter-spacing:.14em;color:#ffe45e}@media(max-width:640px){.ff-share{grid-template-columns:minmax(0,1fr)}}
.ff-typed{display:flex;gap:8px;justify-content:center;margin:6px 0}.ff-typed i{font:700 30px/52px Consolas,Menlo,"Roboto Mono",monospace;width:46px;height:52px;text-align:center;border-radius:12px;background:#fff6d6;color:#3a2560}.ff-keys{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;max-width:520px;margin:0 auto 12px}.ff-keys button{min-height:54px;font-size:24px;padding:2px}
.ff-book{margin-top:12px;background:#2b1766;border-radius:16px;padding:10px 14px}.ff-book summary{cursor:pointer;font-weight:700;min-height:32px}.ff-book ul{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.ff-book li{background:#3d2780;border-radius:12px;padding:8px 10px;display:flex;gap:10px;align-items:center}.ff-book li i{font-style:normal;font-size:28px;width:36px;text-align:center}.ff-book small{display:block;font-size:14px;color:#d9ccff}
.ff-bar b,.ff-bar button{white-space:nowrap}@media(max-width:520px){.ff-bar span span,.ff-bar b span,.ff-bar button span{display:none}}
@media(max-height:520px){.ff canvas{width:min(100%,calc(58vh*960/540))}.ff .big{min-height:56px;font-size:23px}.ff .big.pad{min-height:72px;margin:6px 0 14px}.ff-p{padding:8px 12px}.ff-bar{padding:4px 12px}}`;

  // o：{ me: 樣子, name, clerk: 售票員的樣子, pals() → [{ key, name, look, kind: 'w'汪汪｜'g'同學｜'o'自己的夥伴 }], time: { left() 秒, spend(秒), flush() }, inv: 邀請（visit.js fairInvite）, vip(), state(), save(), onClose() }
  function open(o) {
    if (F) return;
    if (!document.getElementById('ffCss')) { const s = document.createElement('style'); s.id = 'ffCss'; s.textContent = css; document.head.append(s); }
    const el = document.createElement('div'); el.className = 'ff'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '遊樂場');
    el.innerHTML = '<div class="ff-bar"><b>🎡<span> 汪汪遊樂場</span></b><span class="ff-tk"></span><button type="button" data-f="snd"></button><button type="button" data-f="bye">回家</button></div><canvas></canvas><div class="ff-p"></div>';
    document.body.append(el);
    const cv = el.querySelector('canvas'), d = clamp(window.devicePixelRatio || 1, 1, 1.5); cv.width = W * d; cv.height = H * d;
    const c = cv.getContext('2d'), P = el.querySelector('.ff-p'), $ = q => el.querySelector(q);
    F = {
      o, el, mode: 'gate', inT: 0, acc: 0, page: '', typed: '', ride: null, res: null, t: 0, fire: [], line: null, lineT: 0, calm: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      me: makePet(o.me, o.name), clerk: makePet(o.clerk, '售票員'), pal: null, palKey: '',
      store() { const S = o.state(); if (!S.fair || typeof S.fair !== 'object' || Array.isArray(S.fair)) S.fair = {}; const q = S.fair; if (!q.g || typeof q.g !== 'object' || Array.isArray(q.g)) q.g = {}; return q; },
      left() { return o.vip() ? 999 : o.time.left(); },
      use(s) {   // 玩設施才算時間；用完了也讓這一項玩到結束
        if (o.vip()) return; this.acc += s; const n = Math.floor(this.acc); if (n < 1) return; this.acc -= n; const was = this.left(); o.time.spend(n); top();
        if (was > 0 && this.left() <= 0 && this.ride) this.ride.shout('時間到！這一項玩完再回家', 480, 110, 40, '#fff');
      },
      collect(id) { const q = this.store(); if (q.g[id]) return false; if (!o.vip()) { q.g[id] = 1; o.save(); } return true; },
      setPal(q) { this.palKey = q.key; this.pal = makePet(q.look, q.name); mood(this.pal, 'happy', 2); this.talk(this.pal, any([`我是${q.name}，出發！`, '耶！遊樂場！', '我要坐第一排！'])); },
      talk(p, t) { this.line = [p, t]; this.lineT = 2.8; }
    };
    const top = () => { $('.ff-tk').textContent = o.vip() ? '🎫 老師展示' : (F.left() > 0 ? `⏰ 還可以玩 ${Math.floor(F.left() / 60)}:${String(Math.floor(F.left() % 60)).padStart(2, '0')}` : '⏰ 時間用完了'); $('[data-f=snd]').textContent = ''; $('[data-f=snd]').innerHTML = snd.on ? '🔊<span> 聲音開</span>' : '🔇<span> 聲音關</span>'; $('[data-f=snd]').setAttribute('aria-label', snd.on ? '聲音：開' : '聲音：關'); };
    const book = () => { const g = F.store().g, ids = Object.keys(GAGS), n = ids.filter(k => g[k]).length; return `<details class="ff-book"><summary>📒 搞笑圖鑑 ${n}／${ids.length}</summary><ul>${ids.map(k => { const q = GAGS[k]; return `<li><i>${g[k] ? q[1] : '❓'}</i><div><b>${g[k] ? q[2] : '還沒遇到'}</b><small>${RIDES[q[0]].ico} ${g[k] ? q[3] : q[4] ? '祕訣：' + q[4] : RIDES[q[0]].name + '，隨機出現'}</small></div></li>`; }).join('')}</ul></details>`; };
    const out = '<p class="ff-out"><b>今天的遊戲時間用完了！</b><br>去學習區完成關卡，每一關多 2 分鐘，就可以再來玩。</p>';
    // ── 大門口、購票處 ──
    const row = (f, ico, t, sub, col) => `<button type="button" class="ride" style="background:${col}" data-f="${f}">${ico} ${t}<small>${sub}</small></button>`;
    const gatePage = line => {
      F.mode = 'gate'; F.page = ''; F.inT = 0; F.pal = null; F.palKey = ''; F.ride = null; F.res = null; el.classList.add('home'); snd.play('gate'); snd.pow = 1; snd.blow(0); top(); o.inv.stop();
      if (line !== '') F.talk(F.clerk, line || any(['歡迎光臨！今天和誰一起玩？', '歡迎來到汪汪遊樂場！', '你好！要幾張票？']));
      const L = o.pals(), pal = k => L.filter(q => q.kind === k);
      P.innerHTML = F.left() <= 0 ? out + book() : `<h3>🎫 購票處：今天和誰一起玩？</h3><div class="ff-rides g">${pal('w').map(q => row('p:' + q.key, '🐶', '跟汪汪一起去', '一個人在家也能玩', '#c8501e')).join('')}${pal('g').map(q => row('p:' + q.key, '🤝', `跟${esc(q.name)}一起去`, '今天來找過你', '#23855a')).join('')}${row('scan', '📷', '掃同學的 QR Code', '邀請同學的寵物', '#1f7fb8')}${row('type', '⌨️', '輸入同學的代碼', '5 個數字', '#1f7fb8')}${row('share', '🎫', '我的代碼', '讓同學邀請我的寵物', '#7a4fd0')}</div>
        ${pal('o').length ? `<div class="ff-pals"><span>或是帶自己的夥伴：</span>${pal('o').map(q => `<button type="button" class="pal" data-f="p:${esc(q.key)}">${esc(q.name)}</button>`).join('')}</div>` : ''}<p class="ff-msg" role="status"></p>${book()}`;
    };
    const note = t => { const m = $('.ff-msg'); if (m) { m.textContent = t; m.scrollIntoView({ block: 'nearest' }); } };
    const enter = q => {   // 拿票、走進大門
      if (F.mode !== 'gate' || F.inT || F.left() <= 0) return; o.inv.stop(); F.page = 'in'; F.setPal(q); F.inT = 0.001; F.lineT = 1.4; snd.fx('fan'); el.scrollTop = 0;
      P.innerHTML = `<p><b>🎫 兩張票拿好了，和${esc(q.name)}一起出發！</b></p>`;
    };
    const share = () => {   // 我的代碼：同學掃了或打了，我的寵物就會出現在他的遊樂場。自己的這一隻不會不見，也不扣作客時間
      F.page = 'share'; F.talk(F.clerk, '把代碼給同學看！'); P.innerHTML = '<div class="ff-share"><div class="ff-qr"></div><div><p>同學在他的遊樂場，掃這個 QR Code 或輸入代碼：</p><b class="ff-code">·····</b><p class="ff-small"></p><p>想一起玩，你也要輸入<b>同學的</b>代碼喔！</p><div class="ff-row"><button type="button" data-f="type">⌨️ 輸入同學的代碼</button><button type="button" data-f="gate">回購票處</button></div></div></div>';
      o.inv.share(o.me, (svg, code, full) => { if (!F || F.page !== 'share') return; $('.ff-qr').innerHTML = svg; $('.ff-code').textContent = code || '·····'; $('.ff-small').textContent = !code ? '號碼準備中……' : full ? '' : '帽子、配件要掃 QR Code 才會跟著去'; });
    };
    const typing = () => { F.page = 'type'; F.typed = ''; F.ask = 0; o.inv.stop(); P.innerHTML = `<h3>輸入同學畫面上的代碼（5 個數字）</h3><div class="ff-typed" aria-live="polite"></div><p class="ff-msg" role="status"></p><div class="ff-keys">${[...'1234567890'].map(k => `<button type="button" data-f="k:${k}">${k}</button>`).join('')}</div><div class="ff-row"><button type="button" data-f="k:<">退一格</button><button type="button" data-f="gate">回購票處</button></div>`; typed(); };
    const typed = () => { const e = $('.ff-typed'); if (e) e.innerHTML = Array.from({ length: 5 }, (_, i) => `<i>${F.typed[i] || ''}</i>`).join(''); };
    const come = r => { if (r && r.pal) enter(r.pal); else note(r ? r.err : ''); };
    const digit = async k => {
      if (F.page !== 'type' || F.ask) return; if (k === '<') { F.typed = F.typed.slice(0, -1); typed(); return; } if (F.typed.length > 4) return; F.typed += k; typed(); snd.fx('click');
      if (F.typed.length === 5) { const me = F; F.ask = 1; note('正在找同學的寵物……'); const r = await o.inv.code(F.typed); if (F !== me || F.page !== 'type') return; F.ask = 0; come(r); }
    };
    const scan = async () => { const me = F; if (F.page) return; F.page = 'scan'; const r = await o.inv.scan(); if (F !== me) return; F.page = ''; if (r) come(r); };
    const menu = () => {
      if (!F.pal) { gatePage(); return; }
      F.mode = 'lobby'; el.classList.add('home'); [F.me, F.pal].forEach(p => { p.big = null; }); F.ride = null; F.res = null; snd.play('lobby'); snd.pow = 1; snd.blow(0); top(); o.time.flush(); const no = F.left() <= 0; F.page = ''; F.inT = 0;
      const list = f => `<div class="ff-rides">${Object.entries(RIDES).filter(([k]) => ACT.includes(k) === f).map(([k, r]) => `<button type="button" class="ride" style="background:${r.col}" data-f="go:${k}"${no ? ' disabled' : ''}>${r.ico} ${r.name}<small>${r.hint}</small></button>`).join('')}</div>`; P.innerHTML = `<h3>🎮 自己操控，最刺激！</h3>${list(true)}<h3 class="n">🎢 輕鬆坐著玩</h3>${list(false)}
        ${no ? out : ''}<div class="ff-pals"><span>今天和<b>${esc(F.pal.name)}</b>一起玩</span><button type="button" class="pal" data-f="gate">🎪 回大門口換玩伴</button></div>${book()}`;
    };
    const go = id => {
      if (!PLAY[id] || !F.pal || F.left() <= 0) return; F.acc = 0;
      F.mode = 'ride'; el.classList.remove('home'); F.t = 0; [F.me, F.pal].forEach(p => { p.big = null; }); F.ride = new PLAY[id](F); top(); el.scrollTop = 0;
      P.innerHTML = `<button type="button" class="big${RIDES[id].pad ? ' pad' : ''}" data-f="tap">${RIDES[id].btn}</button><p>${RIDES[id].hint}</p>`; P.querySelector('.big').focus({ preventScroll: true });
    };
    const end = () => {
      const r = F.ride, last = r.id === 'bumper' && r.n >= 30 ? 'b6' : ON.has(r.last) ? r.last : any(POSE[r.id]);
      F.res = { id: r.id, score: r.score(), cap: any(CAPTION[r.id]), gag: last, onMe: last === 'b6' || Math.random() < 0.5, conf: Array.from({ length: 70 }, () => [rnd(0, W), rnd(0, H), rnd(40, 120), any(['#ffe45e', '#ff8ad0', '#6ff0ff', '#7bd66e', '#fff'])]) };
      F.mode = 'photo'; F.t = 0; F.ride = null; snd.blow(0); snd.pow = 1; snd.fx('snap'); snd.play('photo'); o.time.flush(); top(); [F.me, F.pal].forEach((p, i) => { mood(p, 'happy', 99); p.big = last !== 'p4' && last !== 'w2' && last && (i === 0) === F.res.onMe ? null : { k: any(FACE[r.id]), t: 0, dur: 1e9, s: 1.5 }; });   // 照片裡一定有一隻做鬼臉
      P.innerHTML = `${F.left() > 0 ? '' : out}<div class="ff-row">${F.left() > 0 ? `<button type="button" class="ride" style="background:${RIDES[r.id].col}" data-f="go:${r.id}">🔁 再玩一次</button>` : ''}<button type="button" class="ride" style="background:#23855a" data-f="${F.left() > 0 ? 'menu">🎡 玩別的' : 'bye">🏠 回家'}</button></div>${book()}`; P.querySelector('button').focus({ preventScroll: true });
    };
    F.go = go; F.end = end; F.menu = menu; F.gate = gatePage; F.enter = enter; F.digit = digit;
    const tap = () => { if (F && F.ride && !F.ride.zo) F.ride.tap(); }, hold = on => { if (F && F.ride) F.ride.hold(on); };
    const at = ev => { const q = cv.getBoundingClientRect(); return [(ev.clientX - q.left) / q.width * W, (ev.clientY - q.top) / q.height * H]; };
    el.addEventListener('pointerdown', ev => { snd.start(); const b = ev.target.closest('.big'); if (!b) return; ev.preventDefault(); if (F.ride && F.ride.pad && b.classList.contains('pad')) { try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } F.ride.pad(ev.pointerId, padU(b, ev), true); } else { try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } tap(); hold(true); } });
    const padU = (b, ev) => { const q = b.parentNode.getBoundingClientRect(); return (ev.clientX - q.left - q.width / 2) / b.offsetWidth + 0.5; };   // 按在按鈕的哪裡：0＝最左、1＝最右（按鈕傾斜也不影響）
    el.addEventListener('pointermove', ev => { if (F && F.ride && F.ride.pads && ev.pointerId in F.ride.pads) { const b = el.querySelector('.big.pad'); if (b) F.ride.pad(ev.pointerId, padU(b, ev)); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => el.addEventListener(k, ev => { if (F && F.ride && F.ride.pads) F.ride.pad(ev.pointerId, null); hold(false); }));
    el.addEventListener('contextmenu', ev => { if (ev.target.closest('.big')) ev.preventDefault(); });   // 平板長按不要跳出選單
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-f]'); if (!b || b.disabled) return; const v = b.dataset.f; snd.start();
      if (v === 'tap') { if (ev.detail === 0) tap(); return; }   // 滑鼠、手指在 pointerdown 就算了；這裡只接鍵盤
      snd.fx('pop');
      if (v === 'bye') close(); else if (v === 'snd') { snd.toggle(); top(); } else if (v === 'menu') menu(); else if (v.startsWith('go:')) go(v.slice(3)); else if (v === 'gate') gatePage(); else if (v === 'scan') scan(); else if (v === 'type') typing(); else if (v === 'share') share(); else if (v.startsWith('k:')) digit(v.slice(2)); else if (v.startsWith('p:')) { const q = o.pals().find(x => x.key === v.slice(2)); if (q) enter(q); }
    });
    cv.addEventListener('pointerdown', ev => { const [x, y] = at(ev); if (F.ride) { if (F.ride.aimy) { try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } F.ride.down(x, y); } else { try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } tap(); hold(true); } } else if (F.mode === 'gate') { if (F.inT) return; snd.fx('boing'); if (x > 690 && y > 200) { mood(F.clerk, 'happy', 2); F.talk(F.clerk, any(['票都免費，開心就好！', '先選一個玩伴，再進去玩喔！', '今天的鬼屋很好笑喔！'])); } else if (Math.abs(x - 560) < 80 && y > 330) { mood(F.me, any(['happy', 'dance', 'split']), 2.2); F.talk(F.me, any(['快點快點，我等不及了！', '我想先坐雲霄飛車！', '好香的爆米花！'])); } else if (Math.abs(x - GX) < 110 && y > 230) F.talk(F.clerk, '先在購票處選玩伴喔！'); } else if (F.mode === 'lobby' && y > 300) { const p = x > 480 ? F.me : F.pal; if (Math.abs(x - (p === F.me ? 580 : 380)) < 90) { mood(p, any(['happy', 'dance', 'split']), 2.2); F.talk(p, any(['嘿嘿，走吧走吧！', '我不怕！……應該啦。', '先玩哪一個好呢？', '等一下要吃冰淇淋！', '鬼屋你走前面喔。', '今天要玩幾個？全部！'])); snd.fx('boing'); } } });
    cv.addEventListener('pointermove', ev => { if (F.ride) F.ride.move(...at(ev)); }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { if (F && F.ride) F.ride.up(); }));
    F.key = ev => { if (!F || document.querySelector('.vz-cam')) return; const dn = ev.type === 'keydown'; if (F.ride && F.ride.key(ev.key, dn)) { ev.preventDefault(); ev.stopPropagation(); return; } if (!dn) { if (ev.code === 'Space') hold(false); return; } if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (F.mode === 'gate') { if (F.page === 'share' || F.page === 'type') gatePage(); else if (!F.inT) close(); } else if (F.mode === 'lobby') gatePage(); else menu(); } else if (F.page === 'type' && /^(\d|Backspace)$/.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); digit(ev.key === 'Backspace' ? '<' : ev.key); } else if (F.ride && ev.code === 'Space') { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) { tap(); hold(true); } } };
    document.addEventListener('keydown', F.key, true); document.addEventListener('keyup', F.key, true);
    F.step = dt => {
      F.t += dt; snd.tick(); [F.me, F.pal].forEach(p => { if (p && p.big) { p.big.t += dt; if (p.big.t > p.big.dur) p.big = null; } });
      if (F.ride) { F.ride.step(dt); if (F.ride.over) end(); } else { [F.me, F.pal, F.mode === 'gate' && F.clerk].forEach(p => { if (p) window.PuppyStage.step(p.w, dt); }); if (F.mode === 'gate') { F.lineT -= dt; if (F.inT) { F.inT += dt; if (F.inT > (F.calm ? 1.2 : 3.4)) menu(); } } if (F.mode === 'lobby') { F.lineT -= dt; if (Math.random() < dt * 0.55) F.fire.push({ x: rnd(260, 900), y: rnd(50, 150), t: 0, c: any(['#ffe45e', '#ff8ad0', '#6ff0ff', '#9dff8a']) }); F.fire.forEach(q => { q.t += dt; }); F.fire = F.fire.filter(q => q.t < 1.5); } }
      if (!F) return; c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.globalAlpha = 1;
      if (F.ride) { F.ride.draw(c); if (F.ride && F.ride.zo) closeup(c, F.ride.zo, F.calm); } else if (F.mode === 'photo') photo(c, F, F.t); else if (F.mode === 'gate') gate(c, F, F.t); else lobby(c, F, F.t);
    };
    const mine = F; F.last = performance.now();
    const loop = now => { if (F !== mine) return; const raw = (now - F.last) / 1000, dt = clamp(raw, 0, 0.05); F.last = now; if (!document.hidden) { if (F.ride && !(window.PuppyBug && window.PuppyBug.writing())) F.use(clamp(raw, 0, 1)); F.step(dt); } if (F === mine) F.raf = requestAnimationFrame(loop); };
    F.hide = () => { if (snd.ctx) { if (document.hidden) snd.ctx.suspend(); else snd.ctx.resume(); } }; document.addEventListener('visibilitychange', F.hide);
    snd.start(); gatePage(); F.raf = requestAnimationFrame(loop); P.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }
  function close() {
    if (!F) return; const f = F; F = null; cancelAnimationFrame(f.raf); document.removeEventListener('keydown', f.key, true); document.removeEventListener('keyup', f.key, true); document.removeEventListener('visibilitychange', f.hide); snd.stop(); f.o.inv.stop(); f.o.time.flush(); f.el.remove(); if (f.o.onClose) f.o.onClose();
  }
  window.PuppyFair = { open, close, isOpen: () => !!F, GAGS, RIDES, _t: { F: () => F, snd, TRACK, SONG, PLAY, CAPTION, FACE, ACT, closeup, stick, POSE, ON, makePet, petDraw, mug, MUG } };
})();
