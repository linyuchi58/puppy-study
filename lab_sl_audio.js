// 《汪汪小精靈 學習小伙伴》🔊 聲光探險館的聲音（v3.163.0）
// 真實錄音：snd 資料夾 30 段（全部是 CC0 公眾領域，來源寫在 CREDITS.md），用到才下載；下載不到就安靜，不影響操作。
// 會跟著操作改變的聲音用物理公式即時算：橡皮筋（拉多長、彈性弦的泛音衰減）、直尺（懸臂樑：頻率和伸出長度的平方成反比）、人的聲音（聲帶脈衝＋共振腔）、警報器和倒車聲（照實際的頻率）。
// 介質：空氣、水裡（悶悶的）、貼著固體（低音變多、比較大聲）、沒有空氣（聽不到）用濾波器模擬。
(function () {
  'use strict';
  const FILES = 'drum drum_s string string_s tri gong glass bell chime clap whistle door table dog rooster cat cricket bird thunder firework police horn clock tick baby laugh rain drop wash motor'.split(' ');
  const V = 1, SR = 32000;   // V：換了錄音檔就加 1
  let ac = null, out = null, an = null, muted = () => false; const buf = {}, wait = {}, live = new Set();
  function ctx() {
    if (window.PUPPY_SOUND_OFF || muted()) return null;
    try {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C();
        const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12;   // 不會突然爆音
        out = ac.createGain(); out.gain.value = .8; an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; out.connect(lim); lim.connect(an); an.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume(); return ac;
    } catch (e) { return null; }
  }
  // 解碼用離線的 AudioContext，不必等使用者點畫面
  function decode(ab) { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, 1, 44100); return new Promise((ok, no) => { const p = o.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); }
  function load(names) {
    return Promise.all([].concat(names).filter(n => FILES.includes(n)).map(n => {
      if (buf[n]) return true; if (wait[n]) return wait[n];
      const go = k => fetch(`./snd/${n}.mp3?s=${V}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(decode).then(b => { buf[n] = b; return true; }).catch(() => k > 0 ? new Promise(r => setTimeout(r, 900 * (3 - k) + Math.random() * 600)).then(() => go(k - 1)) : false);
      return wait[n] = go(2).then(r => { delete wait[n]; return r; });
    }));
  }
  function mk(sec, fn) { const n = Math.floor(sec * SR), d = new Float32Array(n); fn(d, n); let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; const b = new O(1, 1, SR).createBuffer(1, n, SR), c = b.getChannelData(0), k = .8 / m, f = SR * .012; for (let i = 0; i < n; i++) c[i] = d[i] * k * Math.min(1, (n - i) / f); return b; }
  const W = 2 * Math.PI / SR;
  // 橡皮筋：被拉長的彈性弦。拉越長 → 張力變化越大 → 剛放開時音高往下滑、高的泛音越多
  function rubber(cm, len) {
    const f0 = 150 + (len || 0) * 12, bend = .015 * cm;
    return mk(1.1, (d, n) => { for (let k = 1; k <= 18; k++) { const a = Math.sin(k * Math.PI * .5 + k * .35) / Math.pow(k, 1.7 - cm * .09), dec = 4.2 + k * k * .11; let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += W * f0 * k * (1 + bend * Math.exp(-t * 9)); d[i] += a * Math.sin(ph) * Math.exp(-dec * t); } } for (let i = 0; i < 260; i++) d[i] += (Math.random() - .5) * .5 * (1 - i / 260); });
  }
  // 直尺：一端壓在桌上的懸臂樑，頻率＝.64／長度²（壓克力尺、厚約 2.5 mm）；每振動一次就拍到桌邊一下，所以有「噠噠噠」的聲音
  const rulerHz = cm => .64 / Math.pow(cm / 100, 2);
  function ruler(cm, force) {
    const f = rulerHz(cm);
    return mk(1.3, (d, n) => { let ph = 0, y1 = 0, y2 = 0; const r = .985, w = W * 900, c1 = 2 * r * Math.cos(w), c2 = -r * r; for (let i = 0; i < n; i++) { const t = i / SR, e = Math.exp(-t * 4.2); const p0 = ph; ph += f / SR * (1 + .05 * force * Math.exp(-t * 10)); let x = 0; if (Math.floor(ph) !== Math.floor(p0)) x = e * (1 + Math.random() * .2); const y = x + c1 * y1 + c2 * y2; y2 = y1; y1 = y; d[i] = y * .5 + e * (Math.sin(2 * Math.PI * ph) + .35 * Math.sin(4 * Math.PI * ph) + .2 * Math.sin(6 * Math.PI * ph)) * (f > 40 ? .9 : .4); } });
  }
  // 人的聲音：聲帶一開一合的脈衝，經過喉嚨和嘴巴的共振腔（母音「啊」「嗚」）
  function voice(sec, f0, vow) {
    const F = vow === 'u' ? [[370, 70, 1], [900, 90, .35], [2900, 200, .06]] : [[950, 90, 1], [1500, 110, .7], [2900, 170, .35], [3900, 250, .15]];
    return mk(sec, (d, n) => { const s = F.map(() => [0, 0]); let ph = 0, g1 = 0; for (let i = 0; i < n; i++) { const t = i / SR, env = Math.min(1, t * 12) * Math.min(1, (sec - t) * 8), vib = 1 + .012 * Math.sin(t * 34) + (Math.random() - .5) * .006; ph += f0 * vib * (1 + .08 * Math.sin(Math.PI * t / sec)) / SR; const p = ph % 1, g = p < .6 ? .5 * (1 - Math.cos(Math.PI * p / .6)) : p < .75 ? Math.cos(Math.PI / 2 * (p - .6) / .15) : 0, x = (g - g1 + (Math.random() - .5) * .008) * env; g1 = g; F.forEach((q, k) => { const r = Math.exp(-Math.PI * q[1] / SR), y = x * q[2] + 2 * r * Math.cos(W * q[0]) * s[k][0] - r * r * s[k][1]; s[k][1] = s[k][0]; s[k][0] = y; d[i] += y; }); } });
  }
  const reed = (ph, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.sin(ph * i) / i; return s; };
  const SY = {
    aa: () => voice(1.6, 245), uu: () => voice(1.4, 230, 'u'),
    wei: () => { const a = voice(.42, 250, 'u').getChannelData(0), b = voice(.7, 265).getChannelData(0); return mk(1.05, d => { a.forEach((x, i) => { d[i] += x * .8; }); b.forEach((x, i) => { if (i + 10400 < d.length) d[i + 10400] += x; }); }); },
    amb: () => mk(2.9, (d, n) => { let p = 0; for (let i = 0; i < n; i++) { p += W * (Math.floor(i / SR / .72) % 2 ? 770 : 960); d[i] = reed(p, 7); } }),   // 救護車：一高一低
    smoke: () => mk(2.6, (d, n) => { for (let i = 0; i < n; i++) { const t = i / SR % 1.9; if (t < 1.5 && t % .5 < .28) d[i] = Math.sin(W * 3100 * i) + .3 * Math.sin(W * 6200 * i); } }),   // 火災警報器：嗶嗶嗶、停
    back: () => mk(2.4, (d, n) => { for (let i = 0; i < n; i++) { const t = i / SR % .8; if (t < .42) d[i] = Math.sin(W * 1250 * i) + .35 * Math.sin(W * 2500 * i) + .15 * Math.sin(W * 3750 * i); } }),   // 倒車
    cicada: () => mk(2.4, (d, n) => { let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const t = i / SR, a = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 170 * t)), 6) * (.7 + .3 * Math.sin(2 * Math.PI * 5 * t)) * Math.min(1, t * 3), x = (Math.random() - .5) * a, r = .97, y = x + 2 * r * Math.cos(W * 4600) * y1 - r * r * y2; y2 = y1; y1 = y; d[i] = y; } }),
    school: () => mk(4.4, (d, n) => { [659, 523, 587, 392].forEach((f, j) => { const s = Math.floor(j * .75 * SR); for (let i = s; i < n; i++) { const t = (i - s) / SR; d[i] += (Math.sin(W * f * (i - s)) + .5 * Math.sin(W * f * 2.01 * (i - s)) * Math.exp(-t * 2) + .25 * Math.sin(W * f * 2.99 * (i - s)) * Math.exp(-t * 4)) * Math.exp(-t * 1.6); } }); })
  };
  const syn = k => buf['~' + k] || (buf['~' + k] = SY[k]());
  const get = x => typeof x !== 'string' ? x : SY[x] ? syn(x) : buf[x];
  // 介質的濾波器
  const MED = {
    air: { g: 1 }, near: { g: 1 }, far: { g: .22, f: [['lowpass', 3200]] },
    water: { g: .8, f: [['lowpass', 1100], ['lowpass', 1500], ['peaking', 420, 6]] },
    solid: { g: 1.5, f: [['lowpass', 2400], ['lowshelf', 320, 9], ['peaking', 170, 5]] },
    wall: { g: .16, f: [['lowpass', 500], ['lowpass', 900]] },
    string: { g: 1, f: [['highpass', 260], ['peaking', 1400, 7], ['lowpass', 3000]] },
    inside: { g: 1, f: [['lowshelf', 420, 10], ['lowpass', 5200]] },
    vac: { g: 0 }
  };
  // o：{ g 音量, rate 播放速度, med 介質, at 幾秒後, loop }，回傳 { stop(), g }
  function play(x, o) {
    o = o || {}; const a = ctx(), b = get(x), t0 = Date.now() + (o.at || 0) * 1000, m = MED[o.med || 'air'], vol = (o.g == null ? 1 : o.g) * m.g, rate = o.rate || 1;
    const h = { b, t0, rate, vol, loop: !!o.loop, dead: 0, gain(v) { h.vol = v * m.g; if (h.node) h.node.gain.setTargetAtTime(h.vol, ac.currentTime, .04); }, stop(ms) { if (h.dead) return; h.dead = Date.now(); live.delete(h); if (h.s) try { h.node.gain.setTargetAtTime(0, ac.currentTime, (ms || 60) / 3000); h.s.stop(ac.currentTime + (ms || 60) / 1000 + .02); } catch (e) { /* 忽略 */ } } };
    live.add(h); if (b && !o.loop) setTimeout(() => live.delete(h), ((o.at || 0) + b.duration / rate) * 1000 + 100);
    if (!b) { if (typeof x === 'string') load(x); return h; }
    if (!a) return h;
    try { const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = rate; g.gain.value = vol; let last = s; (m.f || []).forEach(f => { const q = a.createBiquadFilter(); q.type = f[0]; q.frequency.value = f[1]; if (f[2]) q.gain.value = f[2]; last.connect(q); last = q; }); last.connect(g); g.connect(out); s.start(a.currentTime + (o.at || 0)); h.s = s; h.node = g; } catch (e) { /* 忽略 */ }
    return h;
  }
  // 現在這個聲音的大小 0～1（直接看錄音的波形，關掉音效時動畫一樣會動）
  function level(h) {
    if (!h || !h.b || h.dead) return 0; let t = (Date.now() - h.t0) / 1000 * h.rate; if (t < 0) return 0; if (h.loop) t %= h.b.duration; else if (t > h.b.duration) return 0;
    const d = h.b.getChannelData(0), i = Math.floor(t * h.b.sampleRate), n = Math.min(d.length, i + 900); let s = 0; for (let k = i; k < n; k += 3) s = Math.max(s, Math.abs(d[k])); return Math.min(1, s * 1.25);
  }
  // 現在的波形：n 個點，-1～1
  function wave(h, n, span) {
    const o = new Array(n).fill(0); if (!h || !h.b || h.dead) return o; let t = (Date.now() - h.t0) / 1000 * h.rate; if (t < 0 || (!h.loop && t > h.b.duration)) return o; if (h.loop) t %= h.b.duration;
    const d = h.b.getChannelData(0), L = Math.floor((span || .02) * h.b.sampleRate); let i = Math.floor(t * h.b.sampleRate); for (let k = 0; k < 1500 && i + 1 < d.length; k++, i++) if (d[i] <= 0 && d[i + 1] > 0) break;   // 從往上穿過 0 的地方開始，畫面比較穩
    for (let k = 0; k < n; k++) o[k] = d[i + Math.floor(k * L / n)] || 0; return o;
  }
  function stopAll() { [...live].forEach(h => h.stop(40)); live.clear(); }
  window.PuppySL = { FILES, SY: Object.keys(SY), MED, load, play, level, wave, stopAll, rubber, ruler, rulerHz, get, get ac() { return ctx(); }, get out() { return out; }, has: n => !!buf[n], set muted(f) { muted = f; }, _t: { syn, live } };
})();
