// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🌏 地震防災實驗室（v3.93.0，國小自然「地震與防災」「地景保育」單元）
// 🧪 自由實驗 6 個：地震產生器（震源、震波）、震度體驗屋、臺灣震度地圖、抗震大樓、地層年代尺、地質公園地圖
// 🏆 任務 13 關：地震小字典、小小氣象官、震度體驗屋、追蹤震央、趴下掩護穩住、找出危險家具、緊急避難包、校園逃生路線、家庭防災計畫、抗震大樓設計師、地景保育小尖兵、地層年代的祕密、快問快答
// 震度分級、名詞照課本；避難動作依消防署「趴下、掩護、穩住」。震度地圖是「簡化模型」，不是真的預測。畫面框架在 lab_kit.js。
(function () {
  'use strict';
  const K = window.PuppyLabKit; if (!K) return;
  const { rint, shuffle, starsBy } = K;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches ? .25 : 1; } catch (e) { return 1; } };

  // ── 震度 10 級 ──
  const LV = [
    { n: '0級', t: '無感', c: '#b0bec5', d: '人沒有感覺。' },
    { n: '1級', t: '微震', c: '#a5c8b0', d: '靜止不動或在高樓層的人，會感覺到微微的搖晃。' },
    { n: '2級', t: '輕震', c: '#66bb6a', d: '大多數人感覺到搖晃，屋裡的電燈輕輕晃動。' },
    { n: '3級', t: '弱震', c: '#c0ca33', d: '幾乎所有人都感覺到搖晃，房屋震動。' },
    { n: '4級', t: '中震', c: '#fb8c00', d: '睡著的人會驚醒，房屋搖得很厲害。' },
    { n: '5弱', t: '強震', c: '#e53935', d: '很難走動，部分沒有固定的東西倒下來。' },
    { n: '5強', t: '強震', c: '#c62828', d: '家具移動、翻倒，部分門窗變形。' },
    { n: '6弱', t: '烈震', c: '#8e2430', d: '站都站不穩，耐震能力差的房屋可能倒塌。' },
    { n: '6強', t: '烈震', c: '#7b1fa2', d: '搖得沒辦法走動，連耐震能力強的房屋也可能受損。' },
    { n: '7級', t: '劇震', c: '#4527a0', d: '幾乎所有家具都翻倒，耐震的建築也可能損壞倒塌，停電、停水、通訊中斷。' }
  ];
  // 簡化模型：規模大、離震源近 → 震度大（用課本第 88 頁那次地震的各地震度調過）
  function level(M, dist, dep) { const R = Math.sqrt(dist * dist + dep * dep + 625); return Math.max(0, Math.min(9, Math.round(7.4 + 2 * (M - 7.1) - 5.9 * Math.log10(R / 40)))); }
  const pill = (i, big) => `<span style="display:inline-block;background:${LV[i].c};color:#fff;border-radius:99px;padding:2px 12px;font-weight:900;${big ? 'font-size:1.3rem' : ''}">${LV[i].n}</span>`;

  // ── 臺灣地圖（自己描的簡化海岸線：經度、緯度） ──
  const COAST = [[121.54, 25.3], [121.75, 25.16], [121.93, 25.12], [122, 25.01], [121.86, 24.9], [121.82, 24.78], [121.87, 24.58], [121.77, 24.42], [121.75, 24.3], [121.64, 24.12], [121.62, 23.97], [121.53, 23.72], [121.48, 23.45], [121.38, 23.2], [121.32, 23.06], [121.19, 22.8], [121.03, 22.62], [120.93, 22.38], [120.88, 22.1], [120.86, 21.91], [120.74, 21.94], [120.71, 22.1], [120.64, 22.32], [120.48, 22.46], [120.34, 22.52], [120.26, 22.64], [120.18, 22.82], [120.06, 23.02], [120.05, 23.14], [120.13, 23.36], [120.13, 23.56], [120.18, 23.78], [120.31, 23.96], [120.43, 24.12], [120.53, 24.3], [120.66, 24.52], [120.78, 24.68], [120.92, 24.84], [121.03, 25.02], [121.18, 25.11], [121.35, 25.12], [121.42, 25.22]];
  const X = lon => (lon - 118.1) * 91.6 + 6, Y = lat => (26.45 - lat) * 100 + 6;
  const kmOf = (a, b) => Math.hypot((a[0] - b[0]) * 101.8, (a[1] - b[1]) * 111);
  const ST = [['臺北', 121.51, 25.04], ['基隆', 121.74, 25.12], ['桃園', 121.3, 24.95], ['新竹', 120.98, 24.8], ['苗栗', 120.84, 24.55], ['臺中', 120.68, 24.18], ['彰化', 120.52, 24.0], ['南投', 120.9, 23.85], ['雲林', 120.4, 23.71], ['嘉義', 120.45, 23.45], ['臺南', 120.25, 23.05], ['高雄', 120.38, 22.7], ['屏東', 120.63, 22.5], ['臺東', 121.1, 22.8], ['花蓮', 121.53, 23.95], ['宜蘭', 121.7, 24.7], ['澎湖', 119.57, 23.57], ['金門', 118.36, 24.44], ['馬祖', 119.95, 26.16]];
  const star = (x, y, r, c) => `<path transform="translate(${x} ${y})" d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; return (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(1) + ' ' + (q * Math.sin(a)).toFixed(1); }).join('')}Z" fill="${c || '#e53935'}" stroke="#fff" stroke-width="2.5"/>`;
  function mapBase(inner) {
    return `<rect x="-300" y="-60" width="980" height="560" fill="#cfe8f5"/><path d="M${COAST.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' L')}Z" fill="#dcedc8" stroke="#7cb342" stroke-width="2.5" stroke-linejoin="round"/><path d="M${[[121.55, 24.9], [121.3, 24.4], [121.15, 23.9], [120.95, 23.45], [120.8, 22.9], [120.75, 22.5]].map(p => X(p[0]) + ' ' + Y(p[1])).join(' L')}" fill="none" stroke="#aed581" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
      <g fill="#dcedc8" stroke="#7cb342" stroke-width="2"><circle cx="${X(119.57)}" cy="${Y(23.57)}" r="7"/><circle cx="${X(119.95)}" cy="${Y(26.16)}" r="5"/><circle cx="${X(118.36)}" cy="${Y(24.44)}" r="6"/><circle cx="${X(121.5)}" cy="${Y(22.66)}" r="3"/><circle cx="${X(121.55)}" cy="${Y(22.05)}" r="4"/></g>${inner || ''}`;
  }
  const OFF = { 臺北: [-6, -4, 1], 基隆: [16, -14], 桃園: [-12, 8, -1], 花蓮: [-4, -22], 南投: [6, 0, 1], 新竹: [-6, 6], 彰化: [-8, 0], 臺東: [0, 6] };   // 地圖上太擠的測站，圓圈稍微移開（第 3 個數字＝名字放右邊 1／左邊 -1）
  const dots = lv => ST.map(s => { const i = lv(s); if (i == null) return ''; const o = OFF[s[0]] || [0, 0], rt = o[2] ? o[2] > 0 : s[1] > 121; return `<g transform="translate(${X(s[1]) + o[0]} ${Y(s[2]) + o[1]})"><circle r="14" fill="${LV[i].c}" stroke="#fff" stroke-width="2"/><text text-anchor="middle" y="4.5" font-size="${i > 4 && i < 9 ? 11 : 14}" font-weight="900" fill="#fff">${LV[i].n.replace('級', '')}</text><text x="${rt ? 17 : -17}" text-anchor="${rt ? 'start' : 'end'}" y="5" font-size="12.5" font-weight="900" fill="#37474f" stroke="#fff" stroke-width="3" paint-order="stroke">${s[0]}</text></g>`; }).join('');
  const range = (id, lab, min, max, step, v) => `<div class="lk-lab"><span>${lab}</span><b id="${id}V"></b></div><input type="range" class="lk-range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${lab}">`;

  // ════════════════════════════════════════════════════════════════════
  //  自由實驗
  // ════════════════════════════════════════════════════════════════════
  // 地下剖面圖：4 px＝1 公里
  function sect(o) {
    const { sx, sy, rp, rs, M, lab } = o, H = [60, 180, 300, 420, 540], dep = (sy - 120) / 4;
    let s = `<defs><clipPath id="qkG"><path d="M0 120 H640 V430 H0Z"/></clipPath><linearGradient id="qkE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c49a6c"/><stop offset="1" stop-color="#7a4b2a"/></linearGradient></defs><rect width="640" height="430" fill="#d6effb"/><path d="M0 120 H640 V430 H0Z" fill="url(#qkE)"/><path d="M0 120 H640" stroke="#7cb342" stroke-width="10"/><path d="M${sx - 150} 430 L${sx + 60} 126" stroke="#4e342e" stroke-width="4" stroke-dasharray="12 7" opacity=".55"/>`;
    s += '<g clip-path="url(#qkG)">';
    if (rp > 0) s += `<circle cx="${sx}" cy="${sy}" r="${rp}" fill="none" stroke="#fff59d" stroke-width="4" stroke-dasharray="9 7"/>`;
    if (rs > 0) for (let i = 0; i < 4; i++) if (rs - i * 12 > 0) s += `<circle cx="${sx}" cy="${sy}" r="${rs - i * 12}" fill="none" stroke="#ff5252" stroke-width="${5 - i}" opacity="${1 - i * .22}"/>`;
    s += '</g>';
    if (lab) s += `<path d="M${sx} ${sy} V120" stroke="#fff" stroke-width="4" stroke-dasharray="3 6"/>`;
    H.forEach((x, i) => {
      const d = Math.hypot(x - sx, sy - 120), hit = rs > d, lv = M ? level(M, Math.abs(x - sx) / 4, dep) : 0, a = hit ? Math.max(0, 1 - (rs - d) / 330) * [0, .4, 1, 2, 3.5, 5, 7, 9, 11, 14][lv] * calm() : 0, w = Math.sin(o.t * 34 + i) * a;
      s += `<g transform="translate(${x} 116) skewX(${(w * 1.2).toFixed(2)})"><rect x="-22" y="-46" width="44" height="46" fill="${['#ffcc80', '#ef9a9a', '#90caf9', '#ce93d8', '#a5d6a7'][i]}" stroke="#6d4c41" stroke-width="2.5"/><path d="M-28 -45 L0 -70 L28 -45Z" fill="#8d6e63"/><rect x="-7" y="-20" width="14" height="20" fill="#6d4c41"/></g>${hit ? `<g transform="translate(${x} 26)"><rect x="-27" y="-17" width="54" height="26" rx="13" fill="${LV[lv].c}"/><text text-anchor="middle" y="3" font-size="17" font-weight="900" fill="#fff">${LV[lv].n}</text></g>` : ''}`;
    });
    s += star(sx, sy, 17, '#d50000') + (lab ? `<circle cx="${sx}" cy="120" r="8" fill="#ffeb3b" stroke="#d50000" stroke-width="4"/><g font-size="19" font-weight="900" stroke="#fff" stroke-width="4" paint-order="stroke" fill="#b71c1c"><text x="${sx + 22}" y="${sy + 7}">震源</text><text x="${sx + 12}" y="146">震央</text><text x="${sx - 12}" y="${(sy + 128) / 2}" text-anchor="end">深度 ${Math.round(dep)} 公里</text></g>` : '');
    return s;
  }
  function playWave(g) {
    let sx = 250, sy = 260, M = 6, run = false, rp = 0, rs = 0, t = 0;
    g.layout('<svg id="qkW" viewBox="0 0 640 430"></svg>', `<h4>設定地震</h4>${range('qkM', '芮氏規模（放出的能量）', 3, 8, .1, 6)}<div class="lk-btns"><button class="lk-b on" id="qkGo">💥 發生地震</button></div><div class="lb-info"><span style="color:#c9a400">┅ 黃色</span>：P 波，跑得快、搖得小<br><span style="color:#e53935">━ 紅色</span>：S 波，跑得慢、搖得大</div><p class="lk-note">拖曳紅色星星可以改變<b>震源</b>的位置和深度。一次地震只有<b>一個規模</b>，但各地的<b>震度</b>不一樣！</p>`);
    const draw = () => { g.q('#qkW').innerHTML = sect({ sx, sy, rp, rs, M, t, lab: true }); };
    const f = () => { M = +g.q('#qkM').value; g.q('#qkMV').textContent = M.toFixed(1); }; g.q('#qkM').addEventListener('input', () => { f(); rp = rs = 0; g.unloop(); run = false; draw(); }); f();
    g.track(g.q('#qkW'), (p, s) => { if (s === 'hover' || s === 'up') return; if (run) { run = false; g.unloop(); } rp = rs = 0; sx = Math.max(30, Math.min(610, p.x)); sy = Math.max(140, Math.min(400, p.y)); draw(); });
    g.q('#qkGo').addEventListener('click', () => { rp = rs = .1; run = true; g.snd('roll'); g.loop(dt => { t += dt; rp += dt * 170; rs += dt * 100; draw(); if (rs > 900) { g.unloop(); run = false; g.say('離震央愈近，通常震度愈大。把震源拉深一點、規模調大一點，再試試看！', 'good'); } }); g.say('震波從震源往四面八方傳出去……'); });
    draw(); g.say('👆 拖曳星星決定震源在哪裡，再按「發生地震」。');
  }

  // 震度體驗屋：lv 0～9、t 時間
  function kid(pose) {
    const skin = '#ffd9b3', sh = '#42a5f5', hair = '#4e342e';
    if (pose === 'stand') return `<g><rect x="-13" y="-62" width="26" height="38" rx="9" fill="${sh}"/><path d="M-7 -24 V0 M7 -24 V0" stroke="#37474f" stroke-width="10" stroke-linecap="round"/><path d="M-13 -54 L-26 -34 M13 -54 L26 -34" stroke="${skin}" stroke-width="8" stroke-linecap="round"/><circle cy="-80" r="19" fill="${skin}"/><path d="M-19 -82 A19 19 0 0 1 19 -82 Q0 -92 -19 -82" fill="${hair}"/><circle cx="-6" cy="-78" r="2.4"/><circle cx="6" cy="-78" r="2.4"/><path d="M-5 -69 q5 -5 10 0" stroke="#000" stroke-width="2" fill="none"/></g>`;
    // 趴下／躲桌下／抓桌腳：跪趴姿勢
    return `<g><path d="M26 -8 H-4" stroke="#37474f" stroke-width="13" stroke-linecap="round"/><path d="M24 -10 Q18 -40 -14 -30 L-14 -10Z" fill="${sh}"/><circle cx="-26" cy="-26" r="17" fill="${skin}"/><path d="M-41 -34 A17 17 0 0 1 -10 -30 Q-24 -30 -41 -34" fill="${hair}"/><circle cx="-33" cy="-24" r="2.2"/>${pose === 'hold' ? `<path d="M-14 -20 L-50 -22 M-14 -14 L-50 -10" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>` : pose === 'cover' ? `<path d="M-12 -24 Q-24 -52 -38 -36" stroke="${skin}" stroke-width="7" fill="none" stroke-linecap="round"/>` : `<path d="M-14 -14 L-24 -2" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>`}</g>`;
  }
  const AMP = [0, .6, 1.8, 4, 7, 10, 13, 17, 21, 26];
  function room(lv, t, f) {   // f：東西倒下的程度 0～1
    const a = AMP[lv] * calm(), dx = Math.sin(t * 19) * a * .6 + Math.sin(t * 31) * a * .4, dy = Math.sin(t * 27) * a * .22, sw = Math.sin(t * 5.5) * Math.min(58, AMP[lv] * 3.4);
    const drop = lv >= 5 ? f : 0, shelf = lv >= 6 ? Math.min(1, f * 1.2) : 0, crk = lv >= 8 ? f : 0;
    return `<rect width="600" height="380" fill="#37474f"/><g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})"><rect x="24" y="16" width="552" height="290" fill="#fff3e0"/><rect x="24" y="306" width="552" height="58" fill="#bc8f62"/>
      <g ${lv >= 6 ? `transform="rotate(${(f * 5).toFixed(1)} 470 120)"` : ''}><rect x="410" y="60" width="120" height="110" fill="#b3e5fc" stroke="#8d6e63" stroke-width="8"/><path d="M470 60 V170 M410 115 H530" stroke="#8d6e63" stroke-width="5"/>${lv >= 7 && f > .5 ? '<path d="M420 70 L460 110 L440 150 M520 80 L490 120 L525 160" stroke="#546e7a" stroke-width="3" fill="none"/>' : ''}</g>
      <g transform="rotate(${sw.toFixed(1)} 270 16)"><path d="M270 16 V74" stroke="#5d4037" stroke-width="4"/><path d="M236 100 L304 100 L286 72 H254Z" fill="#ffb300"/><circle cx="270" cy="104" r="11" fill="${lv === 9 && f > .5 ? '#90a4ae' : '#fff59d'}"/></g>
      ${crk ? `<path d="M340 16 l14 40 l-20 34 l26 44 l-14 ${40 * crk}" stroke="#6d4c41" stroke-width="${3 + crk * 3}" fill="none"/>` : ''}
      <g transform="rotate(${(shelf * 68).toFixed(1)} 160 306)"><rect x="60" y="106" width="100" height="200" fill="#a1764a" stroke="#6d4c41" stroke-width="5"/>${[0, 1, 2].map(r => `<path d="M62 ${170 + r * 62} H158" stroke="#6d4c41" stroke-width="5"/>${[0, 1, 2, 3, 4].map(c => { const out = drop * (r === 0 || lv >= 6 ? 1 : 0) * (c % 2 ? 1 : .55); return `<rect x="${68 + c * 17 + out * 66}" y="${124 + r * 62 + out * (150 - r * 50) * (shelf ? .2 : 1)}" width="13" height="44" fill="${['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa'][c]}" transform="rotate(${out * 74} ${75 + c * 17 + out * 66} ${146 + r * 62})"/>`; }).join('')}`).join('')}</g>
      <rect x="350" y="236" width="170" height="13" fill="#8d6e63"/><path d="M364 249 V306 M506 249 V306" stroke="#8d6e63" stroke-width="10"/><g transform="translate(${430 + drop * 50} ${236 + drop * 64}) rotate(${drop * 95})"><rect x="-9" y="-26" width="18" height="26" rx="4" fill="#4dd0e1"/></g>
      <g transform="translate(290 306) rotate(${(lv >= 7 ? Math.sin(t * 9) * 16 : lv >= 4 ? Math.sin(t * 9) * 6 : 0).toFixed(1)})">${kid(lv >= 7 ? 'drop' : 'stand')}</g></g>`;
  }
  function shaker(g, el, get) { let t = 0, f = 0, last = -1; g.loop(dt => { const lv = get(); if (lv !== last) { last = lv; f = 0; } t += dt; f = Math.min(1, f + dt * 1.1); const e = typeof el === 'function' ? el() : el; if (e) e.innerHTML = room(lv, t, f); }); }
  function playRoom(g) {
    let lv = 3;
    g.layout('<svg id="qkR" viewBox="0 0 600 380"></svg>', '');
    const side = () => { g.side(`<h4>震度分級（10 級）</h4><div class="lk-btns">${LV.map((l, i) => `<button class="lk-b" data-l="${i}" style="flex:1 0 30%;background:${i === lv ? l.c : '#fff'};color:${i === lv ? '#fff' : l.c};border-color:${l.c}">${l.n}</button>`).join('')}</div><div class="lb-info">${pill(lv, 1)} <b>${LV[lv].t}</b><br>${LV[lv].d}</div><p class="lk-note"><b>震度</b>是地表搖晃的程度，數字愈大搖得愈厲害。</p>`); g.qa('[data-l]').forEach(b => b.addEventListener('click', () => { lv = +b.dataset.l; g.snd('tap'); side(); })); };
    side(); shaker(g, g.q('#qkR'), () => lv); g.say('按按看不同的震度，屋子裡會怎麼樣？');
  }
  function playMap(g) {
    let e = [121.57, 23.88];
    g.layout('<svg id="qkMp" viewBox="0 0 380 470" style="max-height:640px"></svg>', `<h4>設定地震</h4>${range('qkM', '芮氏規模', 4, 8, .1, 7.1)}${range('qkD', '地震深度（公里）', 5, 150, 5, 20)}<div class="lb-info" id="qkI"></div><p class="lk-note">⚠️ 這是<b>簡化模型</b>，只看規模、距離和深度。真正的震度還會受到地質、盆地的影響，要看中央氣象署的地震報告。</p>`);
    const draw = () => { const M = +g.q('#qkM').value, D = +g.q('#qkD').value; g.q('#qkMV').textContent = M.toFixed(1); g.q('#qkDV').textContent = D; const f = s => level(M, kmOf(e, [s[1], s[2]]), D); g.q('#qkMp').innerHTML = mapBase(dots(f) + star(X(e[0]), Y(e[1]), 15)); const mx = ST.map(s => [s[0], f(s)]).sort((a, b) => b[1] - a[1]); g.q('#qkI').innerHTML = `搖最大：<b>${mx[0][0]}</b> ${pill(mx[0][1])}<br>搖最小：<b>${mx[18][0]}</b> ${pill(mx[18][1])}`; };
    g.q('#qkM').addEventListener('input', draw); g.q('#qkD').addEventListener('input', draw);
    g.track(g.q('#qkMp'), (p, s) => { if (s === 'hover') return; e = [118.1 + (Math.max(8, Math.min(372, p.x)) - 6) / 91.6, 26.45 - (Math.max(8, Math.min(462, p.y)) - 6) / 100]; draw(); });
    draw(); g.say('👆 拖曳紅色星星（震央），看看各地震度怎麼變。');
  }

  // 抗震大樓
  const PART = { brace: ['斜撐', '📐', 3, '像大叉叉一樣撐住柱子和梁'], iso: ['隔震墊', '🛞', 5, '裝在房子底下，像穿了避震鞋'], damp: ['阻尼器', '⏱️', 4, '吸收搖晃的能量，像台北 101 的大球'], light: ['屋頂減重', '🪶', 1, '把屋頂的重物搬走'] };
  const JOB = [
    { n: 2, name: '兩層樓的教室', dem: 1.3, bud: 4, per: .32, eff: { brace: .4, iso: .4, damp: .85, light: .85 }, tip: '矮房子搖得又快又急，把柱子和梁撐牢最有用。' },
    { n: 6, name: '六層樓的公寓', dem: 2.2, bud: 8, per: .5, eff: { brace: .55, iso: .4, damp: .65, light: .85 }, tip: '只用一種不夠！讓搖晃「傳不上來」，再把房子撐牢。' },
    { n: 12, name: '十二層的高樓', dem: 2.4, bud: 8, per: 1.1, eff: { brace: .7, iso: .75, damp: .35, light: .85 }, tip: '高樓搖得慢、搖得大，要想辦法把搖晃的能量「吸收」掉。' }
  ];
  const dmg = (J, on) => Object.keys(on).reduce((s, k) => on[k] ? s * J.eff[k] : s, J.dem), pcost = on => Object.keys(on).reduce((s, k) => s + (on[k] ? PART[k][2] : 0), 0);
  function tower(n, on, amp, t, per, state) {   // state：fall 倒塌、crack 受損
    const H = Math.min(46, 330 / n), W = n > 8 ? 110 : 150, base = 390, gx = Math.sin(t * 6.28 / per) * amp * 7;
    let s = `<rect width="600" height="430" fill="#e1f5fe"/><g transform="translate(${gx.toFixed(1)} 0)"><rect x="60" y="${base}" width="480" height="40" fill="#a1887f"/><path d="M60 ${base} H540" stroke="#7cb342" stroke-width="8"/></g>`;
    const b = on.iso ? gx * .25 : gx, iy = on.iso ? 12 : 0;
    if (on.iso) s += [-1, 0, 1].map(k => `<path d="M${300 + k * 50 + gx - 14} ${base} L${300 + k * 50 + b - 14} ${base - 12} h28 L${300 + k * 50 + gx + 14} ${base}Z" fill="#212121"/>`).join('');
    const off = i => b + Math.sin(t * 6.28 / per - .5 - i * .06) * amp * 24 * Math.pow(i / n, 1.4) + (state === 'fall' ? Math.pow(i / n, 1.6) * 150 * Math.min(1, t * .5) : 0);
    for (let i = 0; i < n; i++) { const x0 = 300 + off(i), x1 = 300 + off(i + 1), y0 = base - iy - i * H * (state === 'fall' ? 1 - .3 * Math.min(1, t * .5) : 1), y1 = base - iy - (i + 1) * H * (state === 'fall' ? 1 - .3 * Math.min(1, t * .5) : 1); s += `<path d="M${x0 - W / 2} ${y0} L${x1 - W / 2} ${y1} H${x1 + W / 2} L${x0 + W / 2} ${y0}Z" fill="${i % 2 ? '#ffe0b2' : '#ffd08a'}" stroke="#6d4c41" stroke-width="4"/>${on.brace ? `<path d="M${x0 - W / 2} ${y0} L${x1 + W / 2} ${y1} M${x0 + W / 2} ${y0} L${x1 - W / 2} ${y1}" stroke="#1565c0" stroke-width="5"/>` : [-1, 0, 1].map(k => `<rect x="${(x0 + x1) / 2 + k * W * .29 - 9}" y="${y1 + H * .25}" width="18" height="${H * .5}" fill="#81d4fa" stroke="#6d4c41"/>`).join('')}${state && (i < 2 || state === 'fall') ? `<path d="M${x0 - 20} ${y0} l14 ${-H * .4} l-12 ${-H * .2} l20 ${-H * .35}" stroke="#4e342e" stroke-width="3.5" fill="none"/>` : ''}`; }
    const tx = 300 + off(n), ty = base - iy - n * H * (state === 'fall' ? 1 - .3 * Math.min(1, t * .5) : 1);
    if (!on.light) s += `<g transform="translate(${tx} ${ty})"><rect x="-30" y="-26" width="26" height="26" rx="5" fill="#90a4ae"/><rect x="4" y="-26" width="26" height="26" rx="5" fill="#90a4ae"/></g>`;
    if (on.damp) s += `<g transform="translate(${tx} ${ty + 6}) rotate(${(-Math.sin(t * 6.28 / per - .5) * amp * 20).toFixed(1)})"><path d="M0 0 V${H * .55}" stroke="#37474f" stroke-width="4"/><circle cy="${H * .55}" r="${Math.min(17, H * .4)}" fill="#fbc02d" stroke="#f57f17" stroke-width="3"/></g>`;
    return s;
  }
  function playTower(g) {
    const on = {}; let n = 6, per = .6, t = 0;
    const T0 = () => .1 * n * (on.brace ? .75 : 1), amp = () => { const r = T0() / per, z = on.damp ? .4 : .13; let a = 1 / Math.sqrt((1 - r * r) * (1 - r * r) + 4 * z * z * r * r); if (on.iso) a *= .35; return Math.min(3.2, a * .8) * calm(); };
    g.layout('<svg id="qkT" viewBox="0 0 600 430"></svg>', `${range('qkN', '🏢 樓層', 1, 12, 1, 6)}${range('qkP', '〰️ 搖晃的快慢（秒／次）', .2, 1.4, .05, .6)}<h4>加裝</h4>${Object.keys(PART).filter(k => k !== 'light').map(k => `<label class="lb-chk"><input type="checkbox" data-p="${k}"><span>${PART[k][1]} ${PART[k][0]}</span></label>`).join('')}<div class="lb-info" id="qkI"></div>`);
    const f = () => { n = +g.q('#qkN').value; per = +g.q('#qkP').value; g.q('#qkNV').textContent = n + ' 樓'; g.q('#qkPV').textContent = per.toFixed(2); g.q('#qkI').innerHTML = Math.abs(T0() - per) < .12 ? '⚠️ <b>共振！</b>搖晃的節奏和房子一樣，愈搖愈大！' : '房子的節奏和搖晃不一樣，搖得比較小。'; };
    g.q('#qkN').addEventListener('input', f); g.q('#qkP').addEventListener('input', f); g.qa('[data-p]').forEach(c => c.addEventListener('change', () => { on[c.dataset.p] = c.checked; f(); }));
    f(); g.loop(dt => { t += dt; g.q('#qkT').innerHTML = tower(n, on, amp(), t, per); }); g.say('矮房子怕快快搖、高樓怕慢慢搖。找出每種樓房搖最大的節奏！');
  }

  // 地層年代
  const ERA = [
    { id: 'pa', name: '古生代', c: '#f8bbd0', dc: '#ad1457', y: '5 億 4,100 萬年前～2 億 5,200 萬年前', f: '三葉蟲', e: 'tri' },
    { id: 'me', name: '中生代', c: '#b3e5fc', dc: '#0277bd', y: '2 億 5,200 萬年前～6,600 萬年前', f: '恐龍、菊石', e: 'dino' },
    { id: 'ce', name: '新生代', c: '#dcedc8', dc: '#558b2f', y: '6,600 萬年前～現在', f: '哺乳動物（例如猛獁象）', e: 'mam' }
  ];
  const FO = {   // 化石小圖（-40～40）
    tri: '<ellipse rx="22" ry="32" fill="#8d6e63"/><path d="M-22 -12 Q0 -44 22 -12Z" fill="#6d4c41"/><path d="M-20 -4 H20 M-21 4 H21 M-20 12 H20 M-16 20 H16 M-6 -14 V30 M6 -14 V30" stroke="#4e342e" stroke-width="2.4"/><circle cx="-10" cy="-18" r="3" fill="#fff"/><circle cx="10" cy="-18" r="3" fill="#fff"/>',
    dino: '<path d="M-38 14 Q-22 -4 -6 -4 Q8 -8 14 -26 Q22 -34 34 -26 L36 -18 L22 -14 Q20 6 8 12 L10 32 H2 L-2 14 L-10 14 L-8 32 H-16 L-18 12 Q-28 10 -38 14Z" fill="#78909c" stroke="#455a64" stroke-width="2"/><circle cx="26" cy="-24" r="2.4" fill="#fff"/><path d="M-12 -2 L-10 10 M-5 -3 L-3 10 M2 -6 L5 8" stroke="#eceff1" stroke-width="2.5"/>',
    egg: '<ellipse rx="22" ry="29" fill="#cfd8dc" stroke="#607d8b" stroke-width="3"/><path d="M-10 -16 l6 8 l-6 8 l9 7 M8 6 l5 8" stroke="#607d8b" stroke-width="2.5" fill="none"/>',
    amm: '<circle r="28" fill="#d7a86e" stroke="#6d4c41" stroke-width="3"/><path d="M4 0 a4 4 0 0 0 -8 0 a8 8 0 0 0 16 0 a14 14 0 0 0 -28 0 a20 20 0 0 0 38 6" fill="none" stroke="#6d4c41" stroke-width="3"/>',
    mam: '<path d="M-34 8 Q-32 -20 -6 -20 Q4 -34 18 -26 Q28 -20 26 -4 Q28 14 36 12 Q30 22 21 10 L18 0 L10 4 V30 H1 V10 H-18 V30 H-27 V8Z" fill="#8d6e63" stroke="#4e342e" stroke-width="2"/><path d="M20 2 Q24 24 38 16" stroke="#fff8e1" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="17" cy="-15" r="2.4" fill="#fff"/>',
    tusk: '<path d="M-30 22 Q-22 -26 28 -22" stroke="#4e342e" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M-30 22 Q-22 -26 28 -22" stroke="#fff3d6" stroke-width="11" fill="none" stroke-linecap="round"/>',
    cor: '<path d="M0 32 V0 M0 14 Q-20 8 -20 -18 M0 6 Q20 2 20 -22 M0 2 Q-6 -14 2 -32 M-18 0 Q-32 -4 -32 -20 M18 -6 Q32 -8 32 -22" stroke="#ff8a65" stroke-width="8" fill="none" stroke-linecap="round"/>'
  };
  const fo = (k, w) => `<svg viewBox="-42 -42 84 84" width="${w || 90}" style="display:block;margin:0 auto">${FO[k]}</svg>`;
  function playEra(g) {
    let k = 2;
    const draw = () => { g.layout(`<svg viewBox="0 0 600 400"><rect width="600" height="400" fill="#e1f5fe"/><path d="M0 60 H600" stroke="#7cb342" stroke-width="12"/><text x="300" y="40" text-anchor="middle" font-size="18" font-weight="900" fill="#33691e">地面（愈上面愈年輕）</text>${ERA.slice().reverse().map((e, i) => { const j = 2 - i; return `<g data-hit="1" data-e="${j}"><path d="M0 ${66 + i * 112} Q150 ${56 + i * 112} 300 ${66 + i * 112} T600 ${66 + i * 112} V${178 + i * 112} H0Z" fill="${e.c}" stroke="${j === k ? '#f9a825' : '#8d6e63'}" stroke-width="${j === k ? 7 : 2}"/><text x="24" y="${132 + i * 112}" font-size="25" font-weight="900" fill="${e.dc}">${e.name}</text><g transform="translate(330 ${122 + i * 112})">${FO[e.e]}</g><g transform="translate(470 ${122 + i * 112})">${FO[['cor', 'amm', 'tusk'][j]]}</g></g>`; }).join('')}</svg>`, `<h4>點一層地層</h4><div class="lb-info" style="border-left:8px solid ${ERA[k].dc}"><b style="font-size:1.2rem;color:${ERA[k].dc}">${ERA[k].name}</b><br>📅 ${ERA[k].y}<br>🦴 代表化石：${ERA[k].f}</div><div class="lb-info"><b>化石告訴我們：</b><br>① 不同地方的地層有相同的特殊化石群 → 年代相同<br>② 過去生命的紀錄<br>③ 過去的生活環境（珊瑚 → 淺海）</div>`); g.on(g.q('svg'), 'click', '[data-e]', t => { k = +t.dataset.e; g.snd('tap'); draw(); }); };
    draw(); g.say('沒有被翻動過的地層，愈下面愈古老。');
  }

  // 地質公園
  const PARK = [
    { id: 1, name: '馬祖地質公園', p: [119.95, 26.16], e: '🏯', f: '以花岡岩為主的海岸，利用堅硬的岩石打造了軍事坑道', s: '南竿官帽山、大漢據點' },
    { id: 2, name: '澎湖海洋地質公園', p: [119.57, 23.57], e: '🏛️', f: '一根根六角形的柱狀玄武岩，整齊排列像屏風', s: '大菓葉柱狀玄武岩' },
    { id: 3, name: '陽明山國家公園', p: [121.55, 25.18], e: '♨️', f: '火山地形，看得到冒煙的硫氣孔，溫泉很豐富', s: '小油坑' },
    { id: 4, name: '金瓜石地質公園', p: [121.86, 25.09], e: '⛏️', f: '過去是金礦礦區，現在是野外的地質教室', s: '本山礦場' },
    { id: 5, name: '東部海岸富岡地質公園', p: [121.2, 22.8], e: '🐢', f: '岩石被海浪侵蝕，排得像一隻隻烏龜', s: '小野柳的龜陣岩' }
  ];
  const parkMap = (cur, ok) => mapBase(PARK.map(q => { const x = X(q.p[0]) + (q.id === 4 ? 16 : q.id === 3 ? -8 : 0), y = Y(q.p[1]) + (q.id === 4 ? 14 : 0); return `<g data-hit="1" data-k="${q.id}" transform="translate(${x} ${y})"><circle r="24" fill="transparent"/><path d="M0 0 C-6 -14 -18 -18 -18 -32 A18 18 0 0 1 18 -32 C18 -18 6 -14 0 0Z" fill="${ok && ok[q.id] ? '#43a047' : cur === q.id ? '#f9a825' : '#e53935'}" stroke="#fff" stroke-width="2.5"/><text text-anchor="middle" y="-25" font-size="18" font-weight="900" fill="#fff">${ok && ok[q.id] ? '✓' : q.id}</text></g>`; }).join(''));
  function playPark(g) {
    let k = 1;
    const draw = () => { const q = PARK[k - 1]; g.layout(`<svg viewBox="0 -28 380 498" style="max-height:620px">${parkMap(k)}</svg>`, `<div class="lb-info"><span style="font-size:3rem">${q.e}</span><br><b style="font-size:1.2rem">${k}. ${q.name}</b><br>📍 ${q.s}<br>${q.f}。</div><div class="lb-info"><b>地質公園 4 大核心價值</b><br>① 地景保育　② 環境教育<br>③ 地景旅遊　④ 社區參與</div>`); g.on(g.q('svg'), 'click', '[data-k]', t => { k = +t.dataset.k; g.snd('tap'); draw(); }); };
    draw(); g.say('👆 點地圖上的圖釘，看看臺灣的特殊地景。');
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  // 1. 地震小字典
  function tWord(g) {
    const N = { a: ['震央', '震源垂直往上，和地表的交點'], b: ['震源', '地震錯動開始的地方'], c: ['地震深度', '震源到震央的垂直距離'] }, sp = { a: [430, 70], b: [430, 330], c: [196, 208] }, got = {}; let pick = null;
    g.layout('<svg id="qkS" viewBox="0 0 640 430"></svg>', '');
    const draw = () => {
      g.q('#qkS').innerHTML = `${sect({ sx: 300, sy: 320, rp: 0, rs: 60, t: 0 })}<path d="M300 320 V122" stroke="#fff" stroke-width="5" stroke-dasharray="4 7"/><circle cx="300" cy="120" r="10" fill="#ffeb3b" stroke="#d50000" stroke-width="4"/>${Object.keys(sp).map(k => `<g data-hit="1" data-s="${k}"><path d="M${sp[k][0]} ${sp[k][1]} L${{ a: '312 118', b: '320 322', c: '296 212' }[k]}" stroke="#fff" stroke-width="3"/><rect x="${sp[k][0] - 68}" y="${sp[k][1] - 25}" width="136" height="50" rx="14" fill="${got[k] ? '#2e7d32' : '#fffde7'}" stroke="#f9a825" stroke-width="4" ${got[k] ? '' : 'stroke-dasharray="8 6"'}/><text x="${sp[k][0]}" y="${sp[k][1] + 8}" text-anchor="middle" font-size="22" font-weight="900" fill="${got[k] ? '#fff' : '#bf360c'}">${got[k] ? N[k][0] : '？'}</text></g>`).join('')}`;
      g.side(`<h4>把名牌放到正確的位置</h4><div class="lk-items">${Object.keys(N).filter(k => !got[k]).map(k => `<button class="lk-it${pick === k ? ' on' : ''}" data-it="w${k}" data-w="${k}">${N[k][0]}<br><small>${N[k][1]}</small></button>`).join('')}</div>`);
      g.qa('[data-w]').forEach(b => g.drag(b, '[data-s]', h => put(b.dataset.w, h.dataset.s), () => { pick = b.dataset.w; g.snd('tap'); draw(); g.say('👉 再點圖上的「？」'); }));
    };
    const put = (w, s) => { if (got[s]) return; if (w !== s) { g.miss(`「${N[w][0]}」是${N[w][1]}，再找找看。`); return; } got[s] = 1; pick = null; g.good(`<b>${N[w][0]}</b>：${N[w][1]}。`); draw(); if (Object.keys(got).length === 3) g.next('下一步：規模和震度 ▶', () => g.asks([
      { q: '「芮氏<b>規模</b>」是用什麼來決定的？', ch: ['地震釋放出來的能量大小', '自己家裡搖晃的程度', '離震央的遠近'], why: '<b>規模</b>看的是地震釋放的<b>能量</b>。' },
      { q: '「<b>震度</b>」是指什麼？', ch: ['地表搖晃的程度', '地震釋放的總能量', '震源的深淺'], why: '<b>震度</b>是<b>地表搖晃的程度</b>，每個地方可能不一樣。' },
      { q: '花蓮外海發生一次地震，花蓮震度 5 弱、高雄震度 2 級。這次地震有幾個「規模」？', ch: ['1 個', '2 個', '每個縣市都有 1 個'], why: '一次地震只有<b>一個規模</b>，但各地的<b>震度不同</b>。就像一顆燈泡亮度固定，站得愈近愈亮。' }
    ], () => g.finish(starsBy(g.misses, 0, 3)), { el: g.body })); };
    g.on(g.q('#qkS'), 'click', '[data-s]', t => { if (!pick) { g.say('先點一張名牌喔！', 'warn'); return; } put(pick, t.dataset.s); }); draw();
  }
  // 2. 小小氣象官：第一份是課本第 88 頁那次地震，第二份是隨機的
  const REAL = { no: '113019', date: '113 年 4 月 3 日', time: '7 時 58 分', M: 7.1, dep: 19.7, e: [121.57, 23.88], place: '花蓮縣壽豐鄉', lv: { 花蓮: 7, 宜蘭: 6, 臺北: 5, 桃園: 5, 彰化: 5, 臺中: 4, 新竹: 4, 嘉義: 4, 基隆: 4, 臺東: 3, 臺南: 3, 高雄: 3, 屏東: 3, 澎湖: 3, 馬祖: 2, 金門: 1 } };
  const EPI = [['宜蘭縣外海', [121.98, 24.62]], ['嘉義縣山區', [120.6, 23.38]], ['臺東縣外海', [121.38, 22.82]], ['南投縣山區', [120.98, 23.85]], ['高雄市山區', [120.62, 22.95]], ['花蓮縣外海', [121.75, 24.05]]];
  function fakeRep() {
    for (let k = 0; k < 60; k++) { const E = shuffle(EPI)[0], M = rint(55, 66) / 10, dep = rint(8, 40), lv = {}; ST.forEach(s => { lv[s[0]] = level(M, kmOf(E[1], [s[1], s[2]]), dep); }); const v = Object.keys(lv).sort((a, b) => lv[b] - lv[a]); if (lv[v[0]] > lv[v[1]] && lv[v[0]] >= 4) return { no: '（練習）', date: '練習用的假報告', time: `${rint(1, 23)} 時 ${rint(1, 59)} 分`, M, dep, e: E[1], place: E[0], lv, max: v }; }
    return null;
  }
  const repHtml = R => `<div class="lb-wrap"><div class="lb-stage"><svg viewBox="0 0 380 470" style="max-height:480px">${mapBase(dots(s => R.lv[s[0]]) + star(X(R.e[0]), Y(R.e[1]), 13))}</svg></div><div class="lb-side"><h4>📄 地震報告</h4><div class="lb-info">編號：${R.no}<br>日期：${R.date}<br>時間：${R.time}<br>位置：<b>${R.place}</b><br>地震深度：<b>${R.dep} 公里</b><br>芮氏規模：<b>${R.M}</b><br>★：震央<br>圓圈數字：各地震度</div></div></div><div id="qkRq"></div>`;
  function repQs(R, k) {
    const n = (v, f) => [v, f(1), f(-1), f(2)].map(String), lv = i => `${LV[i].n}（${LV[i].t}）`;
    if (k === 0) return [
      { q: '這次地震的「<b>芮氏規模</b>」是多少？', ch: ['7.1', '19.7', '6 弱'], why: '規模 <b>7.1</b>。19.7 是深度（公里），6 弱是花蓮的震度。' },
      { q: '圖上的紅色星星 ★ 代表什麼？', ch: ['震央的位置', '搖得最輕的地方', '氣象署的位置'], why: '★ 表示<b>震央</b>位置。' },
      { q: '<b>臺北</b>這次的震度是幾級？', ch: [lv(5), lv(3), lv(7)], why: '看臺北的圓圈，是 <b>5 弱</b>。' },
      { q: '從地圖上看，震度和離震央的遠近有什麼關係？', ch: ['靠近震央的地方，通常震度比較大', '離震央愈遠，震度愈大', '每個地方的震度都一樣'], why: '靠近震央的地方通常搖得比較厲害；愈遠搖得愈小。' }];
    const a = R.max[0], q = shuffle(ST.map(s => s[0]).filter(s => s !== a && R.lv[s] >= 2))[0] || '臺中', w = shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter(i => i !== R.lv[q])).slice(0, 2);
    return [
      { q: '這次地震，哪個地方<b>搖得最厲害</b>？', ch: [a].concat(shuffle(R.max.slice(3, 12)).slice(0, 3)), why: `${a}的震度最大，是 ${LV[R.lv[a]].n}。` },
      { q: `<b>${q}</b>的震度是多少？`, ch: [lv(R.lv[q])].concat(w.map(lv)), why: `${q}是 ${lv(R.lv[q])}。` },
      { q: '震源離地面有多深？', ch: n(R.dep, d => R.dep + d * 11 + (d === -1 ? 24 : 0)).map(s => s + ' 公里'), why: `地震深度是 <b>${R.dep} 公里</b>。` }];
  }
  function tReport(g) {
    let k = 0; const reps = [REAL, fakeRep() || REAL];
    const go = () => { g.body.innerHTML = repHtml(reps[k]); g.asks(repQs(reps[k], k), () => { k++; if (k < 2) { g.say('📢 又收到一份新的（練習用）地震報告！'); go(); } else g.finish(starsBy(g.misses, 1, 3)); }, { el: g.q('#qkRq') }); g.say(k ? '📢 這是練習用的假報告，看仔細喔！' : '📢 這是課本裡的地震報告（113 年 4 月 3 日）。'); };
    go();
  }
  // 3. 震度體驗屋
  function tRoom(g) {
    const list = shuffle([shuffle([0, 1])[0], 2, 4, 5, shuffle([6, 7])[0], 9]); let i = 0;
    const nx = () => {
      const lv = list[i], far = shuffle(LV.map((_, k) => k).filter(k => Math.abs(k - lv) >= 2)).slice(0, 3);
      g.body.innerHTML = '<div class="lb-stage" style="max-width:640px;margin:0 auto"><svg id="qkR" viewBox="0 0 600 380"></svg></div><div id="qkRq"></div>';
      shaker(g, () => g.$('#qkR'), () => lv);
      g.ask({ q: `📝 觀察：${LV[lv].d}<br>這是震度幾級？`, ch: [lv].concat(far).map(k => `${pill(k)} ${LV[k].t}`), why: `震度 <b>${LV[lv].n}</b>，${LV[lv].t}。`, bad: [] }, () => { i++; if (i < list.length) nx(); else g.finish(starsBy(g.misses, 0, 2)); }, { el: g.q('#qkRq'), head: `第 ${i + 1}／${list.length} 間屋子` });
    }; nx(); g.say('看看屋子搖得多厲害，再對照人的感受！');
  }
  // 4. 追蹤震央（三個圓）
  const TRI = [{ s: ['臺北', '臺中', '花蓮'], e: [121.75, 24.4] }, { s: ['臺南', '臺中', '臺東'], e: [120.75, 23.4] }, { s: ['宜蘭', '高雄', '花蓮'], e: [121.55, 23.2] }];
  const stOf = n => { const s = ST.find(x => x[0] === n); return [s[1], s[2]]; };
  function tFind(g) {
    let i = 0, e, shown;
    const go = () => { e = [120.95, 24.6 - i * .5]; shown = {}; g.layout('<svg id="qkF" viewBox="0 0 380 470" style="max-height:640px"></svg>', ''); g.track(g.q('#qkF'), (p, s) => { if (s === 'hover' || Object.keys(shown).length < 3 || g.st.w) return; e = [118.1 + (Math.max(8, Math.min(372, p.x)) - 6) / 91.6, 26.45 - (Math.max(8, Math.min(462, p.y)) - 6) / 100]; draw(); }); side(); draw(); g.say('先按 3 個測站的「讀地震波」。'); };
    const sec = n => Math.max(1, Math.round(kmOf(stOf(n), TRI[i].e) / 8));
    const draw = () => { const Q = TRI[i], C = ['#1e88e5', '#8e24aa', '#ef6c00']; g.q('#qkF').innerHTML = mapBase(Q.s.map((n, k) => { const p = stOf(n), r = kmOf(p, Q.e); return `${shown[n] ? `<ellipse cx="${X(p[0])}" cy="${Y(p[1])}" rx="${r * 91.6 / 101.8}" ry="${r * 100 / 111}" fill="${C[k]}18" stroke="${C[k]}" stroke-width="4"/>` : ''}<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="8" fill="${C[k]}" stroke="#fff" stroke-width="2"/><text x="${X(p[0]) + 11}" y="${Y(p[1]) - 7}" font-size="15" font-weight="900" fill="${C[k]}" stroke="#fff" stroke-width="4" paint-order="stroke">${n}</text>`; }).join('') + (Object.keys(shown).length === 3 ? star(X(e[0]), Y(e[1]), 15) : '')); };
    const wave = s => { let d = 'M0 24'; const a = 30, b = a + s * 5.5; for (let x = 2; x <= 190; x += 2) { const A = x < a ? .6 : x < b ? 5 : 19 * Math.exp(-(x - b) / 55); d += ` L${x} ${(24 + Math.sin(x * 1.9) * A).toFixed(1)}`; } return `<svg viewBox="0 0 190 48" style="width:100%"><rect width="190" height="48" fill="#fff"/><path d="M${a} 2 V46 M${b} 2 V46" stroke="#e53935" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="#263238" stroke-width="1.6"/><text x="${a - 11}" y="12" font-size="11" font-weight="900" fill="#e53935">P</text><text x="${b - 11}" y="12" font-size="11" font-weight="900" fill="#e53935">S</text></svg>`; };
    const side = () => {
      g.side(`<div class="lb-info">第 ${i + 1}／3 次地震<br><span class="lk-note">P 波先到、S 波後到。<b>差愈多秒，離震央愈遠</b>：差 1 秒大約 8 公里。</span></div>${TRI[i].s.map(n => `<div class="lb-info"><b>${n}</b>${shown[n] ? `${wave(sec(n))}差 ${sec(n)} 秒 × 8 ≈ <b>${sec(n) * 8} 公里</b>` : `<div class="lk-btns">${`<button class="lk-b" data-n="${n}">📈 讀地震波</button>`}</div>`}</div>`).join('')}${Object.keys(shown).length === 3 ? '<div class="lk-btns"><button class="lk-b on" id="qkOk">📍 震央在這裡！</button></div>' : ''}`);
      g.qa('[data-n]').forEach(b => b.addEventListener('click', () => { shown[b.dataset.n] = 1; g.snd('place'); side(); draw(); if (Object.keys(shown).length === 3) g.say('把紅色星星拖到<b>三個圓一起碰到</b>的地方！'); }));
      const o = g.$('#qkOk'); if (o) o.addEventListener('click', () => { if (g.st.w) return; const d = kmOf(e, TRI[i].e); if (d > 16) { g.miss(d > 60 ? '還差很遠，要找三個圓的線都經過的那一點。' : '很接近了！再對準一點。'); return; } g.st.w = 1; g.good('找到震央了！至少要 <b>3 個測站</b>，才能確定震央在哪裡。'); g.next(i === 2 ? '完成 ▶' : '下一次地震 ▶', () => { g.st.w = 0; i++; if (i < 3) go(); else g.finish(starsBy(g.misses, 0, 3)); }); });
    };
    g.st.set = p => { e = p; draw(); }; g.st.ans = () => TRI[i].e;
    go();
  }
  // 5. 趴下、掩護、穩住
  function drillSvg(pose, a, t) {
    const dx = Math.sin(t * 21) * a, un = pose === 'cover' || pose === 'hold';
    return `<rect width="600" height="330" fill="#37474f"/><g transform="translate(${dx.toFixed(1)} ${(Math.sin(t * 29) * a * .3).toFixed(1)})"><rect x="14" y="10" width="572" height="250" fill="#e8f5e9"/><rect x="14" y="260" width="572" height="60" fill="#c8a27a"/><rect x="60" y="40" width="220" height="100" fill="#2e7d32" stroke="#8d6e63" stroke-width="8"/><text x="170" y="100" text-anchor="middle" font-size="26" font-weight="900" fill="#fff">地震避難演練</text><g transform="rotate(${(Math.sin(t * 6) * a * 2.4).toFixed(1)} 430 10)"><path d="M430 10 V50" stroke="#555" stroke-width="4"/><rect x="380" y="50" width="100" height="13" fill="#fff59d" stroke="#aaa"/></g>
      ${un ? `<g transform="translate(330 268)">${kid(pose)}</g>` : ''}<rect x="250" y="172" width="170" height="15" rx="4" fill="#a1764a"/><path d="M270 187 V268 M402 187 V268" stroke="#6d4c41" stroke-width="10"/>${un ? '' : `<g transform="translate(${pose === 'drop' ? 200 : 190} 268)">${kid(pose)}</g>`}</g>`;
  }
  const SCN = [
    { q: '🛏️ 半夜在<b>床上</b>睡覺，突然搖得很厲害！', ch: ['留在床上，趴著用枕頭保護頭和脖子', '馬上跳下床往門口跑', '站起來開燈找手機'], why: '黑暗中下床容易踩到玻璃、被東西砸到。<b>留在床上，用枕頭保護頭頸部</b>。' },
    { q: '⚽ 在<b>操場中間</b>玩，地震來了！', ch: ['留在空曠的地方，蹲低保護頭部', '趕快跑進教室躲桌子下', '跑到圍牆邊靠著'], why: '在戶外不要衝進屋裡，也要<b>遠離圍牆、招牌、電線桿</b>。' },
    { q: '🛗 正在搭<b>電梯</b>，突然搖晃！', ch: ['按下每一層樓的按鈕，停在最近的樓層就出去', '留在電梯裡跳一跳', '按最高樓層'], why: '讓電梯停在<b>最近的樓層</b>趕快離開。地震後逃生要走樓梯，<b>不可以搭電梯</b>。' },
    { q: '🏖️ 在<b>海邊</b>玩沙，感覺到很強的地震！', ch: ['搖晃停止後，馬上離開海邊往高處走', '留下來看海水會不會退', '躲到海邊的礁石後面'], why: '強震可能引起<b>海嘯</b>，要趕快離開海邊、往<b>高處</b>避難。' },
    { q: '📚 在<b>圖書館</b>的高書架旁邊，地震來了！', ch: ['離開書架，到桌子下趴下、掩護、穩住', '用手扶住書架不讓它倒', '靠著書架坐下來'], why: '書架可能倒下來。快到旁邊的<b>桌子下</b>；沒有桌子就到牆角蹲低，保護頭頸部。' },
    { q: '🚽 在<b>廁所</b>裡，開始搖晃！', ch: ['壓低身體，用手或書包保護頭頸部，等搖晃停止', '急忙衝出去', '站到馬桶上'], why: '慌亂衝出去容易受傷。<b>壓低身體、保護頭頸部</b>，等停了再離開。' },
    { q: '🚗 坐在爸爸開的<b>車子</b>上，路面在晃！', ch: ['請爸爸慢慢減速，開警示燈，停在路邊空曠處', '請爸爸緊急煞車停在路中間', '請爸爸加速衝過去'], why: '<b>慢慢減速、靠路邊空曠處停車</b>，不要停在橋上或高架橋下。' },
    { q: '🏫 搖晃<b>停止</b>了，老師要大家到操場集合。該怎麼走？', ch: ['用書包保護頭，走樓梯，不推、不跑、不語', '大家一起搭電梯比較快', '趕快用跑的，第一個到最安全'], why: '走<b>安全的逃生路線</b>，保護頭部，<b>不推、不跑、不語</b>。' },
    { q: '🔥 地震停了，家裡<b>聞到瓦斯味</b>！', ch: ['打開門窗、不碰電器開關，到外面再求救', '開燈看看哪裡漏氣', '開電風扇把味道吹走'], why: '開關電器會產生火花，可能<b>爆炸</b>。先通風、不碰開關，離開後再打電話。' }
  ];
  function tDrill(g) {
    const ST3 = [['drop', '🙇 趴下', '蹲低趴下，才不會跌倒'], ['cover', '🛡️ 掩護', '躲到堅固的桌子下，保護頭和脖子'], ['hold', '✊ 穩住', '抓住桌腳，跟著桌子一起移動']]; let k = 0, pose = 'stand', t = 0, amp = 9, held = 0, hold = false, fin = false;
    g.layout('<svg id="qkDr" viewBox="0 0 600 330"></svg>', '');
    const side = () => {
      g.side(`<h4>📢 嗶──嗶──地震！</h4><p class="lk-note">依照正確的順序做動作：</p><div class="lk-btns" style="flex-direction:column">${g.st.o.map(i => `<button class="lk-b${i < k ? ' on' : ''}" style="min-height:58px;touch-action:none;-webkit-user-select:none;user-select:none" data-a="${i}"${i < k ? ' disabled' : ''}>${ST3[i][1]}${i === 2 && k === 2 ? '（按住不放！）' : ''}</button>`).join('')}</div><div class="lb-info"><div style="height:16px;background:#eceff1;border-radius:9px;overflow:hidden"><div id="qkH" style="height:100%;width:0;background:#43a047"></div></div><span class="lk-note">穩住，直到搖晃停止</span></div>`);
      g.qa('[data-a]').forEach(b => {
        const i = +b.dataset.a;
        b.addEventListener('pointerdown', e => { if (fin) return; if (i !== k) { g.miss(['先降低身體，才不會被搖倒！', '還沒保護頭頸部，快躲到桌子下！', '最後要抓緊桌腳！'][k]); return; } if (i < 2) { pose = ST3[i][0]; k++; g.good(ST3[i][2] + '！'); side(); } else { try { b.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } hold = true; pose = 'hold'; g.say('✊ 抓緊桌腳，不要放開！', 'good'); } });
        const up = () => { if (hold && !fin) { hold = false; g.say('還在搖！再按住「穩住」，等搖晃停止。', 'warn'); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        b.addEventListener('contextmenu', e => e.preventDefault());
        b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !fin) { e.preventDefault(); if (i !== k) { g.miss('順序不對喔！'); return; } if (i < 2) { pose = ST3[i][0]; k++; g.good(ST3[i][2] + '！'); side(); } else { hold = true; pose = 'hold'; } } }); b.addEventListener('keyup', up);
      });
    };
    g.st.o = shuffle([0, 1, 2]); side();
    g.loop(dt => { t += dt; if (hold) held += dt; amp = 9 * (1 - Math.min(1, held / 3.2)) * calm(); g.q('#qkDr').innerHTML = drillSvg(pose, amp, t); const h = g.$('#qkH'); if (h) h.style.width = Math.min(100, held / 3.2 * 100) + '%'; if (held >= 3.2 && !fin) { fin = true; g.unloop(); g.good('搖晃停止了，你安全了！<b>趴下、掩護、穩住</b>就是保命三步驟。'); g.next('不同地方怎麼辦？ ▶', () => g.asks(shuffle(SCN.slice(0, 7)).slice(0, 4).concat(SCN[7], SCN[8]), () => g.finish(starsBy(g.misses, 1, 4)), { el: g.body })); } });
    g.say('地震來了！三個動作的順序是什麼？');
  }
  // 6. 找出危險家具
  const HAZ = [
    { id: 'shelf', x: 92, y: 200, n: '高書櫃', fix: '用 L 型鐵片固定在牆上', bad: ['在上面多放幾本書壓住', '換個漂亮的顏色'], why: '高的家具容易翻倒，要<b>固定在牆上</b>。' },
    { id: 'box', x: 92, y: 62, n: '櫃子上的重箱子', fix: '把重的東西移到下層', bad: ['再疊一個箱子上去', '用布蓋起來'], why: '重物放在高處，地震時會砸下來。<b>重的放下面</b>。' },
    { id: 'pic', x: 268, y: 92, n: '床頭上方的大畫框', fix: '移到不會砸到人的地方，並且掛牢', bad: ['換成更大的畫框', '把釘子拿掉用膠帶黏'], why: '床頭上方<b>不要掛重物</b>。' },
    { id: 'lamp', x: 400, y: 60, n: '搖搖晃晃的吊燈', fix: '加裝固定鏈條或換成吸頂燈', bad: ['在吊燈上掛裝飾品', '把燈泡關掉就好'], why: '吊燈會大力擺動、掉下來，要<b>固定好</b>。' },
    { id: 'tv', x: 520, y: 208, n: '沒固定的電視', fix: '用固定帶綁好、鋪防滑墊', bad: ['推到桌子邊緣比較好看', '在電視上放花瓶'], why: '電視很重，會滑落。要<b>綁好或加防滑墊</b>。' },
    { id: 'win', x: 520, y: 92, n: '大玻璃窗', fix: '貼上防止玻璃飛散的膠膜', bad: ['在窗邊放玻璃瓶', '把床搬到窗戶旁邊'], why: '玻璃破掉會割傷人，貼<b>防爆膜</b>可以減少碎片飛散。' },
    { id: 'door', x: 640, y: 250, n: '堆在門口的雜物', fix: '搬走，讓逃生的路保持暢通', bad: ['堆整齊一點就好', '再放一個鞋櫃'], why: '<b>出入口要保持暢通</b>，才逃得出去。' }
  ];
  function hazSvg(ok, t, a, all) {
    const s = id => ok[id], fl = all ? 0 : Math.min(1, t * .8), dx = Math.sin(t * 20) * a, hit = h => `<g data-hit="1" data-h="${h.id}"><circle cx="${h.x}" cy="${h.y}" r="40" fill="transparent"/>${s(h.id) ? `<circle cx="${h.x + 26}" cy="${h.y - 26}" r="15" fill="#2e7d32"/><text x="${h.x + 26}" y="${h.y - 20}" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">✓</text>` : ''}</g>`;
    const r = (id, x, y, d) => a && !s(id) ? `transform="rotate(${d * fl} ${x} ${y})"` : '';
    return `<rect width="700" height="370" fill="#455a64"/><g transform="translate(${dx.toFixed(1)} 0)"><rect x="12" y="12" width="676" height="280" fill="#fce4ec"/><rect x="12" y="292" width="676" height="66" fill="#c8a27a"/>
      <g ${r('shelf', 142, 292, 62)}><rect x="42" y="100" width="100" height="192" fill="#a1764a" stroke="#6d4c41" stroke-width="5"/><path d="M42 160 H142 M42 224 H142" stroke="#6d4c41" stroke-width="5"/>${[0, 1, 2].map(k => [0, 1, 2, 3].map(c => `<rect x="${50 + c * 20}" y="${[114, 178, 242][k]}" width="15" height="44" fill="${['#ef5350', '#42a5f5', '#66bb6a', '#ffca28'][(c + k) % 4]}"/>`).join('')).join('')}${s('shelf') ? '<path d="M40 104 h-20 v18 M144 104 h16 v-14" stroke="#1565c0" stroke-width="7" fill="none"/>' : ''}</g>
      ${s('box') ? '<rect x="160" y="246" width="62" height="46" fill="#ffb74d" stroke="#8d6e63" stroke-width="4"/>' : `<g ${a ? `transform="translate(${fl * 90} ${fl * 200})"` : ''}><rect x="54" y="48" width="74" height="50" fill="#ffb74d" stroke="#8d6e63" stroke-width="4"/><path d="M54 66 H128" stroke="#8d6e63" stroke-width="4"/></g>`}
      <rect x="196" y="226" width="190" height="40" rx="8" fill="#90caf9"/><rect x="190" y="180" width="14" height="112" fill="#8d6e63"/><rect x="380" y="220" width="12" height="72" fill="#8d6e63"/><rect x="206" y="206" width="54" height="24" rx="10" fill="#fff"/><rect x="196" y="262" width="190" height="14" fill="#8d6e63"/>
      ${s('pic') ? '<rect x="330" y="120" width="56" height="44" fill="#fff59d" stroke="#6d4c41" stroke-width="5"/>' : `<g ${a ? `transform="translate(0 ${fl * 112}) rotate(${fl * 24} 268 92)"` : ''}><rect x="222" y="58" width="92" height="66" fill="#fff59d" stroke="#6d4c41" stroke-width="7"/><path d="M230 116 l24 -30 l18 18 l14 -12 l20 24Z" fill="#66bb6a"/></g>`}
      ${s('lamp') ? '<rect x="362" y="12" width="76" height="16" rx="6" fill="#ffecb3" stroke="#bf9000" stroke-width="3"/>' : `<g transform="translate(0 ${a ? fl * 190 : 0}) rotate(${a ? Math.sin(t * 7) * 30 : 0} 400 12)"><path d="M400 12 V46" stroke="#555" stroke-width="4"/><path d="M366 78 H434 L418 46 H382Z" fill="#ffb300"/></g>`}
      <rect x="466" y="40" width="112" height="100" fill="#b3e5fc" stroke="#8d6e63" stroke-width="7"/><path d="M522 40 V140" stroke="#8d6e63" stroke-width="5"/>${s('win') ? '<path d="M472 128 L510 46 M530 132 L572 50" stroke="#fff" stroke-width="5" opacity=".9"/>' : a && fl > .5 ? '<path d="M476 60 L510 100 L486 132 M560 50 L536 90 L570 128" stroke="#455a64" stroke-width="4" fill="none"/><path d="M480 292 l10 -14 l8 14Z M520 292 l9 -12 l12 12Z M556 292 l8 -14 l8 14Z" fill="#81d4fa" stroke="#455a64"/>' : ''}
      <rect x="456" y="240" width="130" height="52" fill="#8d6e63"/><g ${a && !s('tv') ? `transform="translate(${fl * -74} ${fl * 44}) rotate(${fl * -80} 520 208)"` : ''}><rect x="470" y="176" width="100" height="60" rx="5" fill="#263238"/><rect x="478" y="183" width="84" height="45" fill="#4fc3f7"/>${s('tv') ? '<path d="M470 180 L456 246 M570 180 L586 246" stroke="#1565c0" stroke-width="5"/>' : ''}</g>
      <rect x="608" y="112" width="66" height="180" fill="#bcaaa4" stroke="#6d4c41" stroke-width="5"/><circle cx="620" cy="206" r="5" fill="#6d4c41"/>${s('door') ? '<text x="641" y="180" text-anchor="middle" font-size="30">🚪</text>' : '<rect x="604" y="248" width="46" height="44" fill="#ffcc80" stroke="#8d6e63" stroke-width="4"/><rect x="634" y="222" width="40" height="70" fill="#ce93d8" stroke="#6a1b9a" stroke-width="4"/>'}
      ${HAZ.map(hit).join('')}</g>`;
  }
  function tHaz(g) {
    const ok = {}; let busy = false;
    g.layout('<svg id="qkZ" viewBox="0 0 700 370"></svg>', '');
    const draw = (t, a, all) => { g.q('#qkZ').innerHTML = hazSvg(ok, t || 0, a || 0, all); };
    const side = () => { const n = Object.keys(ok).length; g.side(`<h4>🔍 哪裡有危險？</h4><div class="lb-info">找到並改善：<b>${n}</b>／${HAZ.length}<br>${HAZ.map(h => ok[h.id] ? `<span style="color:#2e7d32">✅ ${h.n}</span>` : '⬜ ？？？').join('<br>')}</div><div class="lk-btns"><button class="lk-b" id="qkQk">🌀 地震測試</button></div><p class="lk-note">點房間裡會倒、會掉、會擋路的東西。</p>`); g.$('#qkQk').addEventListener('click', () => test(false)); };
    const test = last => { if (busy) return; busy = true; let t = 0; g.snd('roll'); g.loop(dt => { t += dt; draw(t, 8 * calm() * Math.max(.05, 1 - t / 3), last); if (t > 3) { g.unloop(); if (last) { busy = false; g.good('東西都沒有掉下來，房間變安全了！'); g.next('完成 ▶', () => g.finish(starsBy(g.misses, 0, 3))); } else { g.say(`掉下來好多東西！還有 ${HAZ.length - Object.keys(ok).length} 個危險沒改善。`, 'warn'); g.after(900, () => { busy = false; draw(); }); } } }); };
    g.on(g.q('#qkZ'), 'click', '[data-h]', el => { const h = HAZ.find(z => z.id === el.dataset.h); if (busy || ok[h.id] || g.done) return; g.snd('tap'); g.ask({ q: `找到了：<b>${h.n}</b>！怎麼改善？`, ch: [h.fix].concat(h.bad), why: h.why }, () => { ok[h.id] = 1; draw(); side(); if (Object.keys(ok).length === HAZ.length) { g.say('全部改善了！來測試看看……'); g.after(500, () => test(true)); } }, { last: '改善好了 ▶' }); });
    side(); draw(); g.say('睡覺前檢查房間：地震時，哪些東西會倒、會掉、會擋路？');
  }
  // 7. 緊急避難包
  const BAG = [
    ['water', '💧 飲用水', 3, 1], ['food', '🍫 餅乾、乾糧', 1, 1], ['aid', '🩹 急救用品和常備藥', 1, 1], ['torch', '🔦 手電筒和電池', 1, 1], ['whis', '📯 哨子', 0.5, 1], ['radio', '📻 收音機', 1, 1], ['warm', '🧥 保暖外套、輕便雨衣', 1.5, 1], ['id', '🪪 證件影本、零錢、防災卡', 0.5, 1],
    ['toy', '🧸 超大玩具熊', 3, 0], ['game', '🎮 電視遊樂器', 2.5, 0], ['melon', '🍉 大西瓜', 4, 0], ['comic', '📚 一整套漫畫', 4, 0], ['ice', '🍦 冰淇淋', 1, 0], ['glass', '🍾 玻璃瓶汽水', 2, 0]
  ], BMAX = 10;
  const DAYS = [['water', '第 1 天：停水了，口好渴……', '有乾淨的水喝！', '沒有水喝，非常難受。每人要準備 3 天的飲用水。'], ['torch', '第 1 天晚上：停電了，什麼都看不到。', '手電筒照亮了路！', '黑暗中跌倒了。要帶手電筒和電池。'], ['food', '第 2 天早上：肚子咕嚕咕嚕叫。', '有乾糧，不用餓肚子！', '沒有東西吃，沒力氣。要帶不用煮、不容易壞的食物。'], ['aid', '第 2 天：弟弟的膝蓋擦傷了。', '馬上消毒包紮！', '傷口沒辦法處理。要帶急救用品。'], ['warm', '第 2 天晚上：下雨又好冷。', '穿上外套和雨衣，好溫暖！', '冷得發抖。要帶保暖的衣物。'], ['radio', '第 3 天：手機沒電了，不知道外面的消息。', '收音機播報了救災消息！', '不知道發生什麼事。要帶收音機。'], ['whis', '第 3 天：需要讓救難人員知道你在哪裡。', '吹哨子，救難人員聽到了！', '喊到沒聲音了。哨子比較省力。'], ['id', '第 3 天：在避難所要登記、聯絡家人。', '拿出證件和防災卡，順利聯絡到家人！', '記不得電話和資料。要帶證件影本和防災卡。']];
  function tBag(g) {
    const inn = {}; const wt = () => BAG.reduce((s, b) => s + (inn[b[0]] ? b[2] : 0), 0), ord = shuffle(BAG);
    const draw = () => {
      const w = wt();
      g.body.innerHTML = `<div class="lk-prog">🎒 重量 ${w}／${BMAX} 公斤</div><div style="height:18px;background:#eceff1;border-radius:9px;overflow:hidden;max-width:600px;margin:0 auto 8px"><div style="height:100%;width:${Math.min(100, w / BMAX * 100)}%;background:${w > BMAX ? '#c62828' : '#43a047'}"></div></div><div class="lk-ch" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">${ord.map(b => `<button class="lk-c${inn[b[0]] ? ' right' : ''}" data-b="${b[0]}">${inn[b[0]] ? '✅ ' : ''}${b[1]}<br><small>${b[2]} 公斤</small></button>`).join('')}</div><div class="lb-row"><button class="btn btn-orange" id="qkGo">🎒 背起來，出發！</button></div>`;
      g.qa('[data-b]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.b; inn[k] = !inn[k]; g.snd(inn[k] ? 'place' : 'remove'); draw(); if (wt() > BMAX) g.say('太重了，背不動！拿掉一些不需要的東西。', 'warn'); else g.say(''); }));
      g.$('#qkGo').addEventListener('click', () => { if (wt() > BMAX) { g.miss('太重了，背不動！'); return; } if (wt() < 3) { g.say('背包幾乎是空的喔！', 'warn'); return; } sim(); });
    };
    const sim = () => {
      let i = 0, hp = 8; const log = [];
      const step = () => {
        const D = DAYS[i], have = !!inn[D[0]]; if (!have) hp--; log.push(`<div style="text-align:left">${have ? '✅' : '💔'} <b>${D[1]}</b> ${have ? D[2] : `<span style="color:#c62828">${D[3]}</span>`}</div>`); g.snd(have ? 'hit' : 'bad');
        g.body.innerHTML = `<div class="lk-ask"><div class="lk-prog">避難生活模擬　${'💚'.repeat(hp)}${'🤍'.repeat(8 - hp)}</div>${log.join('')}</div>`; i++;
        if (i < DAYS.length) g.after(750, step); else if (hp >= 7) { g.say('🎉 平安撐過 3 天！', 'good'); g.next('完成 ▶', () => g.finish(starsBy(g.misses + (8 - hp), 0, 2))); } else { g.miss('準備得還不夠！看看少了什麼，再整理一次。'); g.next('🎒 重新整理背包 ▶', draw); }
      }; step();
    };
    draw(); g.say('災害發生時，要靠這個背包撐過 <b>3 天</b>。選哪些東西？');
  }
  // 8. 校園逃生路線
  const SCH = [
    { n: '從一樓教室出發', m: ['#########', '#S#R#R#.#', '#.......#', '#.#R#R#.#', '#.#R#R#.#', '#.......G', '#########'], tip: '沿著走廊走，不要停下來。' },
    { n: '從二樓教室出發，東邊走廊有掉落的玻璃', m: ['##########', '#R#S#R#R##', '#T.....XE#', '#T#R#R####', '#...XX...G', '#.#R#R#.##', '#.......##', '##########'], tip: '🪜 樓梯可以走，🛗 電梯不能搭；避開 ⚠️ 掉落物。' },
    { n: '從圖書室出發，靠近圍牆的地方很危險', m: ['##########', '#S..#..E##', '##.R#.R###', '#T.....X##', '#T##W#.###', '#....X...G', '#.WW##.W##', '#......X##', '##########'], tip: '🧱 圍牆邊不能靠近，找一條安全的路。' }
  ];
  const CELL = { '#': ['#90a4ae', ''], R: ['#ffe0b2', '🪑'], '.': ['#f1f8e9', ''], S: ['#fff59d', ''], G: ['#aed581', '🏃'], X: ['#ffcdd2', '⚠️'], W: ['#ffccbc', '🧱'], E: ['#e1bee7', '🛗'], T: ['#b2dfdb', '🪜'] }, WALK = '.SGT';
  function solve(m) { let s; m.forEach((r, y) => { const x = r.indexOf('S'); if (x >= 0) s = [x, y]; }); const q = [[s[0], s[1], 0]], seen = { [s]: 1 }; while (q.length) { const [x, y, d] = q.shift(); if (m[y][x] === 'G') return d; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const c = (m[y + b] || '')[x + a]; if (c && WALK.indexOf(c) >= 0 && !seen[[x + a, y + b]]) { seen[[x + a, y + b]] = 1; q.push([x + a, y + b, d + 1]); } }); } return -1; }
  function tEsc(g) {
    let i = 0, path, hits = {};
    const C = 64;
    const go = () => {
      const S = SCH[i], m = S.m, w = m[0].length, h = m.length; path = []; m.forEach((r, y) => { const x = r.indexOf('S'); if (x >= 0) path = [[x, y]]; }); hits = {};
      g.layout(`<svg id="qkX" viewBox="0 0 ${w * C} ${h * C}" style="max-height:600px"></svg>`, `<div class="lb-info">第 ${i + 1}／3 關<br><b>${S.n}</b></div><div class="lk-btns">${[['up', '⬆️'], ['left', '⬅️'], ['right', '➡️'], ['down', '⬇️']].map(d => `<button class="lk-b" data-d="${d[0]}">${d[1]}</button>`).join('')}<button class="lk-b" id="qkBk">↩️ 退一步</button></div><p class="lk-note">從小朋友開始<b>一格一格拖</b>，走到操場 🏃（也可以按方向鍵）。<br>${S.tip}</p>`);
      const draw = () => { let s = ''; m.forEach((r, y) => r.split('').forEach((c, x) => { s += `<g transform="translate(${x * C} ${y * C})"><rect width="${C}" height="${C}" fill="${CELL[c][0]}" stroke="${c === '#' ? '#78909c' : '#cfd8dc'}" stroke-width="2"/>${CELL[c][1] ? `<text x="${C / 2}" y="${C / 2 + 13}" text-anchor="middle" font-size="36">${CELL[c][1]}</text>` : ''}${c === 'G' ? `<text x="${C / 2}" y="${C - 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#33691e">操場</text>` : ''}</g>`; })); const P = path.map(p => `${p[0] * C + C / 2},${p[1] * C + C / 2}`), l = path[path.length - 1]; s += `<polyline points="${P.join(' ')}" fill="none" stroke="#e53935" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 17"/><g transform="translate(${l[0] * C + C / 2} ${l[1] * C + C - 4}) scale(.56)">${kid('stand')}<rect x="-25" y="-112" width="50" height="17" rx="5" fill="#ef5350"/></g>`; g.q('#qkX').innerHTML = s; };
      const mv = (x, y) => {
        if (g.st.w) return; const l = path[path.length - 1]; if (Math.abs(l[0] - x) + Math.abs(l[1] - y) !== 1) return;
        const p = path[path.length - 2]; if (p && p[0] === x && p[1] === y) { path.pop(); draw(); return; }
        const c = (m[y] || '')[x]; if (!c || c === '#' || c === 'R') return;
        if (WALK.indexOf(c) < 0) { if (!hits[[x, y]]) { hits[[x, y]] = 1; g.miss({ X: '這裡有掉落的玻璃和東西，要繞路！', E: '地震後不能搭電梯，可能會停電被困住！', W: '不要靠近圍牆，可能會倒塌！' }[c]); } return; }
        path.push([x, y]); g.snd('roll'); draw();
        if (c === 'G') { const best = solve(m), ex = path.length - 1 - best; g.st.w = 1; g.good(ex > 0 ? `安全到達操場！（還有更短的路，可以少走 ${ex} 格）` : '走最短又安全的路到達操場！'); g.next(i === 2 ? '再想一想 ▶' : '下一關 ▶', () => { g.st.w = 0; i++; if (i < 3) go(); else g.asks([{ q: '為什麼平時要規劃、演練逃生路線？', ch: ['人很多的時候有方向可以走，不會推擠', '這樣就不用上課', '可以比賽誰跑得快'], why: '熟悉路線，才能<b>正確逃到出口或安全的地方</b>，不會互相推擠。' }, { q: '到操場集合以後，第一件事是什麼？', ch: ['安靜排好，讓老師點名', '回教室拿水壺', '自己先走回家'], why: '老師要確認<b>每個人都平安</b>。' }], () => g.finish(starsBy(g.misses, 1, 4)), { el: g.body }); }); }
      };
      g.track(g.q('#qkX'), (p, s) => { if (s !== 'move' && s !== 'down') return; const x = Math.floor(p.x / C), y = Math.floor(p.y / C), l = path[path.length - 1]; if (x !== l[0] && y !== l[1]) return; let n = 0; while (n++ < 12) { const c = path[path.length - 1]; if (c[0] === x && c[1] === y) break; const len = path.length; mv(c[0] + Math.sign(x - c[0]), c[1] + Math.sign(y - c[1])); if (path.length === len || g.st.w) break; } });
      const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, dir = k => { const l = path[path.length - 1]; mv(l[0] + D[k][0], l[1] + D[k][1]); };
      g.qa('[data-d]').forEach(b => b.addEventListener('click', () => dir(b.dataset.d))); g.q('#qkBk').addEventListener('click', () => { if (path.length > 1 && !g.st.w) { path.pop(); draw(); } }); g.st.dir = dir; draw(); g.say('🔔 搖晃停止了，戴好頭套，走到操場集合！');
    };
    const kd = e => { const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (k && i < 3 && g.$('#qkX')) { e.preventDefault(); g.st.dir(k); } };
    document.addEventListener('keydown', kd); g.offs.push(() => document.removeEventListener('keydown', kd)); go();
  }
  // 9. 家庭防災計畫
  const EXIT = [['main', '大門', 78, 300, 1], ['balc', '陽台（有逃生梯）', 560, 90, 1], ['lift', '電梯', 78, 200, 0], ['bath', '浴室小窗', 330, 52, 0], ['clos', '衣櫃', 560, 306, 0]];
  function planSvg(got) {
    return `<rect width="640" height="370" fill="#eceff1"/><rect x="120" y="50" width="400" height="280" fill="#fffde7" stroke="#455a64" stroke-width="9"/><path d="M280 50 V170 H120 M400 50 V170 H520 M280 230 V330 M280 230 H120 M400 330 V230 H520" stroke="#455a64" stroke-width="6" fill="none"/><rect x="520" y="56" width="76" height="68" fill="#c8e6c9" stroke="#455a64" stroke-width="5"/><rect x="36" y="168" width="80" height="64" fill="#d1c4e9" stroke="#455a64" stroke-width="5"/>
      <g font-size="17" font-weight="900" fill="#5d4037" text-anchor="middle"><text x="200" y="120">我的房間 🛏️</text><text x="340" y="130">浴室 🛁</text><text x="460" y="150">爸媽房間</text><text x="340" y="212">客廳 🛋️</text><text x="200" y="270">玄關</text><text x="460" y="290">儲藏室 📦</text></g>
      ${got.main ? '<path d="M200 160 V205 H250 V285 H140" stroke="#ef6c00" stroke-width="7" fill="none" stroke-dasharray="12 7"/>' : ''}${got.balc ? '<path d="M200 160 V198 H440 V90 H520" stroke="#1e88e5" stroke-width="7" fill="none" stroke-dasharray="12 7"/>' : ''}
      ${EXIT.map(e => `<g data-hit="1" data-x="${e[0]}" transform="translate(${e[2]} ${e[3]})"><rect x="-66" y="-19" width="132" height="38" rx="12" fill="${got[e[0]] ? '#2e7d32' : '#fff'}" stroke="#f9a825" stroke-width="4"/><text text-anchor="middle" y="6" font-size="${e[1].length > 5 ? 13 : 17}" font-weight="900" fill="${got[e[0]] ? '#fff' : '#bf360c'}">${e[1]}</text></g>`).join('')}`;
  }
  function tFam(g) {
    const got = {};
    g.layout('<svg id="qkP" viewBox="0 0 640 370"></svg>', '<h4>步驟 1：畫逃生計畫</h4><div class="lb-info">從「我的房間」出發，點出 <b>2 個不同方向</b>的逃生出口。</div>');
    const draw = () => { g.q('#qkP').innerHTML = planSvg(got); }; draw();
    g.on(g.q('#qkP'), 'click', '[data-x]', t => { const e = EXIT.find(q => q[0] === t.dataset.x); if (got[e[0]]) return; if (!e[4]) { g.miss({ lift: '地震後不能搭電梯！', bath: '窗戶太小，也太危險，不能從這裡出去。', clos: '衣櫃沒有出口，會被困住。' }[e[0]]); return; } got[e[0]] = 1; g.good(`${e[1]}可以逃生！`); draw(); if (Object.keys(got).length === 2) g.next('步驟 2：約定集合地點 ▶', step2); });
    const step2 = () => g.asks([
      { q: '地震後全家要在哪裡集合？', ch: ['🌳 附近的公園空地', '🏪 掛滿招牌的騎樓', '🅿️ 地下停車場'], why: '要選<b>空曠、不會有東西掉下來</b>的地方，而且全家都知道。' },
      { q: '災害時電話很難打通，可以打哪一支<b>報平安留言專線</b>？', ch: ['1991', '119', '165'], why: '<b>1991</b> 是報平安留言平台，全家約定同一支電話號碼來留言、聽留言。119 是救火救護、165 是反詐騙。' },
      { q: '家庭逃生計畫多久要演練一次？', ch: ['每 6 個月', '每 10 年', '地震來了再說'], why: '每 <b>6 個月</b>演練一次，真的發生時才不會慌張。' }
    ], () => g.sorter(g.body, [['a', '👩 媽媽的電話', 1], ['b', '👵 住在別縣市的阿姨電話', 1], ['c', '🏫 就讀學校', 1], ['d', '🌳 約定集合地點', 1], ['e', '🎮 遊戲帳號和密碼', 0], ['f', '🏦 提款卡密碼', 0], ['h', '👤 只在網路上認識的網友', 0]].map(q => ({ id: q[0], name: q[1], bin: q[2] ? 'y' : 'n', why: q[2] ? '這個要寫在防災卡上。' : '這個不要寫，會有危險！', hint: q[2] ? '想想看：走散時，靠它可以找到家人。' : '想想看：卡片掉了被別人撿到，會怎樣？' })), [{ id: 'y', name: '✅ 寫在家庭防災卡', color: '#2e7d32', sub: '緊急聯絡人至少寫 2 位' }, { id: 'n', name: '🚫 不要寫', color: '#c62828' }], () => g.finish(starsBy(g.misses, 1, 4)), { tip: '步驟 3：哪些要寫在防災卡上？點卡片再點籃子' }), { el: g.body });
    g.say('回家後，記得和家人一起做一張真的喔！');
  }
  // 10. 抗震大樓設計師
  function tTower(g) {
    let i = 0, on = {}, busy = false;
    const go = () => {
      const J = JOB[i]; on = {}; busy = false;
      g.layout('<svg id="qkT" viewBox="0 0 600 430"></svg>', '');
      const draw = () => { g.q('#qkT').innerHTML = tower(J.n, on, 0, 0, 1); };
      const side = () => { g.side(`<div class="lb-info">🏗️ 訂單 ${i + 1}／3<br><b>${J.name}</b><br>💰 經費：${pcost(on)}／${J.bud}</div>${Object.keys(PART).map(k => `<button class="lk-b${on[k] ? ' on' : ''}" style="width:100%;margin:3px 0;text-align:left" data-p="${k}">${PART[k][1]} ${PART[k][0]}　💰${PART[k][2]}<br><small>${PART[k][3]}</small></button>`).join('')}<div class="lk-btns"><button class="lk-b" style="background:#ff8f00;color:#fff;border-color:#ff8f00" id="qkQ">🌀 地震測試</button></div>`); g.qa('[data-p]').forEach(b => b.addEventListener('click', () => { if (busy) return; const k = b.dataset.p; on[k] = !on[k]; if (pcost(on) > J.bud) { on[k] = false; g.say('經費不夠了！先拿掉一種再試。', 'warn'); } else g.snd('place'); side(); draw(); })); g.$('#qkQ').addEventListener('click', test); };
      const test = () => {
        if (busy) return; busy = true; const d = dmg(J, on), st = d > 1 ? 'fall' : d > .6 ? 'crack' : ''; let t = 0; g.snd('roll'); g.say('🌀 強烈地震來了……');
        g.loop(dt => { t += dt; g.q('#qkT').innerHTML = tower(J.n, on, Math.min(2.4, d) * calm() * (t > 3.2 ? Math.max(0, 1 - (t - 3.2)) : 1), Math.max(0, t - (st ? 1.4 : 0)) || .01, J.per, t > 1.4 ? st : ''); if (t > 4.4) { g.unloop(); if (st) { g.miss((st === 'fall' ? '房子倒了！' : '房子裂開了，不能住人。') + J.tip); g.after(1400, () => { busy = false; draw(); }); } else { g.good('房子平安無事！' + J.tip); g.next(i === 2 ? '完成 ▶' : '下一張訂單 ▶', () => { i++; if (i < 3) go(); else g.finish(starsBy(g.misses, 1, 4)); }); } } });
      };
      side(); draw(); g.say(`幫「${J.name}」加強耐震能力，再按地震測試。`);
    }; go();
  }
  // 11. 地景保育
  function tPark(g) {
    const ord = shuffle(PARK), ok = {}; let i = 0;
    g.layout('<svg id="qkK" viewBox="0 -28 380 498" style="max-height:600px"></svg>', '');
    const draw = () => { g.q('#qkK').innerHTML = parkMap(0, ok); const q = ord[i]; g.side(q ? `<h4>📮 明信片 ${i + 1}／5</h4><div class="lb-info"><span style="font-size:3.2rem">${q.e}</span><br>${q.f}。<br>📍 ${q.s}</div><p class="lk-note">這張明信片是從哪裡寄來的？點地圖上的圖釘！</p><div class="lb-info lk-note">1 馬祖　2 澎湖　3 陽明山<br>4 金瓜石　5 臺東富岡</div>` : ''); };
    g.on(g.q('#qkK'), 'click', '[data-k]', t => { const k = +t.dataset.k; if (ok[k] || !ord[i]) return; if (k !== ord[i].id) { g.miss(`那裡是${PARK[k - 1].name}，再想想看！`); return; } ok[k] = 1; g.good(`是<b>${ord[i].name}</b>！`); i++; draw(); if (i === 5) g.next('參觀時要注意什麼？ ▶', two); });
    const two = () => g.sorter(g.body, [['a', '📷 用相機拍照留念', 1], ['b', '🥾 走在步道上', 1], ['c', '🗑️ 把垃圾帶走', 1], ['d', '🧑‍🏫 聽解說員介紹', 1], ['e', '✏️ 在岩石上刻名字', 0], ['f', '🪨 撿漂亮的石頭帶回家', 0], ['h', '🧗 爬到奇岩上拍照', 0], ['j', '🌿 摘花、折樹枝', 0]].map(q => ({ id: q[0], name: q[1], bin: q[2] ? 'y' : 'n', why: q[2] ? '很棒的遊客！' : '地景被破壞就沒辦法回復原來的樣子了。', hint: '想想看：這樣做，下一個來的人還看得到原來的樣子嗎？' })), [{ id: 'y', name: '👍 可以這樣做', color: '#2e7d32' }, { id: 'n', name: '🚫 不可以', color: '#c62828' }], three);
    const three = () => g.asks([{ q: '天然災害無法避免，保護地景我們可以先從哪裡做起？', ch: ['減少人為的破壞', '阻止颱風和地震', '把岩石全部搬進室內'], why: '從<b>減少人為破壞</b>做起。' }, { q: '下面哪一組是<b>地質公園的 4 大核心價值</b>？', ch: ['地景保育、環境教育、地景旅遊、社區參與', '地景保育、開採礦石、蓋飯店、賣石頭', '環境教育、比賽爬山、養動物、蓋工廠'], why: '<b>地景保育、環境教育、地景旅遊、社區參與</b>。' }], () => g.finish(starsBy(g.misses, 1, 4)), { el: g.body });
    draw(); g.say('五張明信片，猜猜是哪裡的風景。');
  }
  // 12. 地層年代的祕密
  function tEra(g) {
    const L = [['B', 'tri', '三葉蟲', 0], ['A', 'egg', '恐龍蛋', 1], ['C', 'tusk', '象牙', 2]], put = [];
    const one = () => {
      g.layout(`<svg viewBox="0 0 500 380"><rect width="500" height="380" fill="#e1f5fe"/><path d="M30 350 H470" stroke="#5d4037" stroke-width="14"/>${put.map((k, i) => `<g transform="translate(0 ${262 - i * 84})"><rect x="50" width="400" height="80" fill="${ERA[k].c}" stroke="#8d6e63" stroke-width="3"/><text x="70" y="50" font-size="24" font-weight="900" fill="${ERA[k].dc}">${L[k][0]} 地層</text><g transform="translate(300 40) scale(.9)">${FO[L[k][1]]}</g></g>`).join('')}${put.length < 3 ? `<rect x="50" y="${262 - put.length * 84}" width="400" height="80" fill="none" stroke="#f9a825" stroke-width="5" stroke-dasharray="12 8"/><text x="250" y="${308 - put.length * 84}" text-anchor="middle" font-size="19" font-weight="900" fill="#f57f17">${put.length ? '接下來是哪一層？' : '最古老的地層'}</text>` : ''}</svg>`, `<h4>化石採集隊的發現</h4>${g.st.o.map(k => `<button class="lk-b${put.indexOf(k) >= 0 ? ' on' : ''}" style="width:100%;margin:4px 0" data-k="${k}"${put.indexOf(k) >= 0 ? ' disabled' : ''}>${fo(L[k][1], 70)}${L[k][0]} 地層：${L[k][2]}</button>`).join('')}`);
      g.qa('[data-k]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.k; if (k !== put.length) { g.miss('想想看：三葉蟲、恐龍、猛獁象，誰出現得最早？'); return; } put.push(k); g.good(`${L[k][2]}是<b>${ERA[k].name}</b>的化石（${ERA[k].y}）。`); one(); if (put.length === 3) g.next('下一步：比對地層 ▶', two); }));
    };
    const two = () => {
      const A = ['amm', 'mam', 'cor'], cols = { 甲: ['mam', 'amm', 'tri'], 乙: ['tusk', 'cor', 'amm'] };
      g.body.innerHTML = `<div class="lk-ask"><div style="display:flex;justify-content:center;gap:40px;flex-wrap:wrap">${Object.keys(cols).map(c => `<div><b>${c}地</b><svg viewBox="0 0 220 300" width="200" style="display:block">${cols[c].map((f, i) => `<rect x="4" y="${4 + i * 97}" width="212" height="95" fill="${['#dcedc8', '#d7ccc8', '#b0bec5'][(i + (c === '乙' ? 1 : 0)) % 3]}" stroke="#6d4c41" stroke-width="4"/><g transform="translate(140 ${52 + i * 97})">${FO[f]}</g><text x="18" y="${58 + i * 97}" font-size="17" font-weight="900" fill="#4e342e">${c}${i + 1}層</text>`).join('')}</svg></div>`).join('')}</div></div><div id="qkEq"></div>`;
      g.asks([
        { q: '甲地和乙地，哪兩層的年代是<b>相同</b>的？（找一樣的化石）', ch: ['甲2 層和乙3 層', '甲1 層和乙2 層', '甲3 層和乙1 層'], why: '兩層都有<b>菊石</b>。含有相同的特殊化石群，可以證明年代相同。' },
        { q: '乙2 層發現了<b>珊瑚</b>化石。這裡以前可能是什麼環境？', ch: ['淺淺的海', '高高的雪山', '乾燥的沙漠'], why: '珊瑚固定生長在<b>淺海</b>，所以那裡以前是近岸的淺海環境。' },
        { q: '發現了<b>菊石</b>化石，代表以前可能是什麼環境？', ch: ['開闊的海域', '熱帶雨林', '河邊的草地'], why: '菊石會在海裡自由游泳，所以是<b>開闊海域</b>。' },
        { q: '恐龍生活在哪一個年代？', ch: ['中生代', '新生代', '古生代'], why: '出現恐龍化石的地層是<b>中生代</b>。' }
      ], () => g.finish(starsBy(g.misses, 0, 3)), { el: g.q('#qkEq') });
    };
    g.st.o = shuffle([0, 1, 2]); one(); g.say('把三個地層從<b>最古老</b>（最下面）開始疊上去！');
  }
  // 13. 綜合
  const QZ = [
    { k: 1, q: '震源垂直往上，和地表的交點叫做什麼？', ch: ['震央', '震度', '斷層'], why: '這個交點叫<b>震央</b>。' },
    { k: 1, q: '地震錯動開始的地方叫做什麼？', ch: ['震源', '震央', '規模'], why: '地震錯動的起始點叫<b>震源</b>。' },
    { k: 1, q: '芮氏規模和震度，哪一個<b>每個地方都可能不一樣</b>？', ch: ['震度', '芮氏規模', '兩個都一樣'], why: '一次地震只有一個規模，但<b>各地震度不同</b>。' },
    { k: 1, q: '臺灣為什麼常常發生地震？', ch: ['臺灣位在地震帶上', '臺灣四面都是海', '臺灣的房子太多'], why: '臺灣處於<b>地震帶</b>上，常常感覺得到地震。' },
    { k: 2, q: '中央氣象署把震度分成幾個等級？', ch: ['10 個', '7 個', '100 個'], why: '0、1、2、3、4、5 弱、5 強、6 弱、6 強、7，共 <b>10 個等級</b>。' },
    { k: 2, q: '下面哪一個震度搖得<b>最厲害</b>？', ch: ['6 強', '6 弱', '5 強'], why: '<b>6 強</b>比 6 弱、5 強更大。' },
    { k: 2, q: '「幾乎所有人都感覺到搖晃，房屋震動」大約是幾級？', ch: ['3 級', '0 級', '7 級'], why: '這是 <b>3 級（弱震）</b>。' },
    { k: 3, q: '地震時保護自己的三個動作是什麼？', ch: ['趴下、掩護、穩住', '快跑、大叫、跳窗', '站好、看手機、拍影片'], why: '<b>趴下、掩護、穩住</b>。' },
    { k: 3, q: '地震時躲在桌子下，手要做什麼？', ch: ['抓住桌腳', '伸到桌子外面', '把桌子推開'], why: '<b>抓住桌腳</b>，才能跟著桌子一起移動。' },
    { k: 3, q: '地震搖晃時，最先要保護哪裡？', ch: ['頭部和頸部', '書包', '膝蓋'], why: '最重要的是<b>頭部和頸部</b>。' },
    { k: 3, q: '地震後逃生，應該怎麼下樓？', ch: ['走樓梯', '搭電梯', '從窗戶跳下去'], why: '電梯可能停電受困，要<b>走樓梯</b>。' },
    { k: 4, q: '緊急避難包裡，最好準備幾天份的水和食物？', ch: ['3 天', '1 小時', '1 年'], why: '大約準備 <b>3 天</b>份，等待救援。' },
    { k: 4, q: '災害時，家人走散、通訊中斷，什麼東西可以幫忙找到彼此？', ch: ['家庭防災卡', '悠遊卡', '遊戲點數卡'], why: '<b>家庭防災卡</b>上有聯絡人和約定的集合地點。' },
    { k: 4, q: '家庭逃生計畫要標出幾個不同方向的出口？', ch: ['2 個', '不用標', '10 個'], why: '標示 <b>2 個不同方向</b>的逃生出口和動線。' },
    { k: 5, q: '澎湖的柱狀玄武岩大多是什麼形狀？', ch: ['六角形', '圓球形', '星星形'], why: '柱狀玄武岩常見均勻的<b>六角形</b>。' },
    { k: 5, q: '小油坑看得到冒煙的硫氣孔，是哪一種地質特色？', ch: ['火山', '珊瑚礁', '沙漠'], why: '陽明山的小油坑有<b>火山</b>地質特色。' },
    { k: 5, q: '參觀特殊地景時，應該怎麼做？', ch: ['維護自然景觀的原貌', '帶一塊石頭回家', '在岩石上簽名'], why: '要<b>維護原貌</b>，不任意破壞。' },
    { k: 6, q: '三葉蟲化石出現在哪一個年代的地層？', ch: ['古生代', '中生代', '新生代'], why: '三葉蟲是<b>古生代</b>的代表。' },
    { k: 6, q: '猛獁象化石出現在哪一個年代的地層？', ch: ['新生代', '中生代', '古生代'], why: '哺乳動物化石出現在<b>新生代</b>。' },
    { k: 6, q: '不同地方的地層有相同的特殊化石群，代表什麼？', ch: ['地層的年代相同', '兩個地方距離很近', '化石是人放的'], why: '化石群可以當作<b>地層對比</b>的工具。' }
  ];

  const TASKS = [
    { id: 'qkN', ico: '📖', short: '地震小字典', desc: '震央、震源、深度、規模、震度', learn: '<b>震源</b>是錯動的起始點，正上方的地表是<b>震央</b>，兩者的距離是<b>深度</b>。<b>規模</b>看能量，<b>震度</b>看搖晃程度。', play: tWord },
    { id: 'qkR', ico: '📢', short: '小小氣象官', desc: '看懂中央氣象署的地震報告', learn: '地震報告有<b>時間、位置、深度、規模和各地震度</b>。靠近震央的地方，通常震度比較大。', play: tReport },
    { id: 'qkI', ico: '🏠', short: '震度體驗屋', desc: '看屋子搖多大，判斷震度幾級', learn: '震度分 <b>10 級</b>：0、1、2、3、4、5弱、5強、6弱、6強、7。數字愈大，搖晃愈劇烈。', play: tRoom },
    { id: 'qkE', ico: '📍', short: '追蹤震央', desc: '讀三個測站的地震波，找出震央（延伸）', learn: '地震的 P 波跑得快、S 波跑得慢，<b>時間差愈大，離震央愈遠</b>。畫出三個圓，交會的地方就是震央！', play: tFind, xp: 10 },
    { id: 'qkD', ico: '🙇', short: '趴下、掩護、穩住', desc: '地震來了！做對動作保護自己', learn: '地震時<b>趴下、掩護、穩住</b>，保護頭部和頸部；搖晃停止後再疏散，<b>不搭電梯</b>。', play: tDrill },
    { id: 'qkH', ico: '🔍', short: '找出危險家具', desc: '房間裡藏了 7 個危險，把它們改善好', learn: '平時就要<b>固定家具、重物放低、保持出入口暢通</b>。回家找找看，你的房間安全嗎？', play: tHaz },
    { id: 'qkB', ico: '🎒', short: '緊急避難包', desc: '10 公斤以內，撐過 3 天', learn: '避難包要有<b>水、食物、急救藥品、手電筒、哨子、收音機、保暖衣物、證件影本</b>，每半年檢查一次。', play: tBag },
    { id: 'qkM', ico: '🏫', short: '校園逃生路線', desc: '避開危險，走到操場集合', learn: '平時熟悉<b>逃生路線</b>並常常演練，發生地震時才能迅速應變。', play: tEsc },
    { id: 'qkF', ico: '👨‍👩‍👧', short: '家庭防災計畫', desc: '逃生出口、集合地點、家庭防災卡', learn: '標出 <b>2 個</b>不同方向的出口、約定<b>集合地點</b>、寫好<b>家庭防災卡</b>，每 6 個月演練一次。', play: tFam },
    { id: 'qkT', ico: '🏗️', short: '抗震大樓設計師', desc: '用有限的經費，讓房子撐過強震（延伸）', learn: '工程師用<b>斜撐</b>撐牢、<b>隔震</b>讓搖晃傳不上來、<b>阻尼器</b>吸收能量。不同高度的房子，適合的方法不同。', play: tTower, xp: 10 },
    { id: 'qkG', ico: '🏞️', short: '地景保育小尖兵', desc: '臺灣 5 個特殊地景，認識並保護它們', learn: '特殊地景要千百萬年才形成，破壞了就<b>無法回復</b>。國家公園、自然保留區、地質公園都在保護它們。', play: tPark },
    { id: 'qkL', ico: '🦕', short: '地層年代的祕密', desc: '用化石找出地層的先後順序', learn: '<b>古生代</b>三葉蟲 →<b>中生代</b>恐龍、菊石 →<b>新生代</b>哺乳動物。化石可以比對地層、記錄生命、指示環境。', play: tEra },
    { id: 'qkQ', ico: '⚡', short: '防災快問快答', desc: '10 題答對 8 題過關', learn: '恭喜你成為防災小達人！地震沒辦法預測，但可以<b>事先準備</b>。把學到的教給家人吧！', play: g => g.quiz(QZ, 10, 8) }
  ];
  const FREES = [
    { id: 'wave', name: '💥 A. 地震產生器', desc: '拖曳震源、調規模，看震波傳出去', play: playWave },
    { id: 'room', name: '🏠 B. 震度體驗屋', desc: '從 0 級到 7 級，屋子裡會怎樣', play: playRoom },
    { id: 'map', name: '🗺️ C. 臺灣震度地圖', desc: '移動震央，看各縣市震度', play: playMap },
    { id: 'tower', name: '🏢 D. 搖晃樓房', desc: '樓層高低和搖晃快慢的關係（共振）', play: playTower },
    { id: 'era', name: '🦕 E. 地層年代尺', desc: '古生代、中生代、新生代的化石', play: playEra },
    { id: 'park', name: '🏞️ F. 特殊地景地圖', desc: '馬祖、澎湖、陽明山、金瓜石、富岡', play: playPark }
  ];
  function check(e) {
    K.checkBank('防災題庫', QZ, e); K.checkBank('情境題', SCN, e);
    if (LV.length !== 10) e.push('震度 10 級');
    // 模型：和課本那次地震的各地震度差不多（最多差 1 級）；近的比遠的大、規模大震度大
    Object.keys(REAL.lv).forEach(n => { const v = level(REAL.M, kmOf(REAL.e, stOf(n)), REAL.dep); if (Math.abs(v - REAL.lv[n]) > 1) e.push(`${n}震度模型 ${v}`); });
    if (!(level(6, 10, 10) > level(6, 100, 10) && level(7, 50, 10) > level(5, 50, 10) && level(6, 10, 10) > level(6, 10, 100))) e.push('震度規則');
    for (let i = 0; i < 40; i++) { const R = fakeRep(); if (!R) { e.push('練習報告產生失敗'); break; } repQs(R, 1).concat(repQs(REAL, 0)).forEach(q => { if (new Set(q.ch).size !== q.ch.length) e.push('報告題選項重複：' + q.q); }); }
    // 抗震：每張訂單在經費內有解，什麼都不做一定不行
    JOB.forEach((J, i) => { let ok = 0; for (let n = 0; n < 16; n++) { const on = {}; Object.keys(PART).forEach((k, b) => { on[k] = !!(n >> b & 1); }); if (pcost(on) <= J.bud && dmg(J, on) <= .6) ok++; } if (!ok || ok > 4 || dmg(J, {}) <= 1) e.push(`抗震訂單 ${i + 1} 解法 ${ok}`); });
    SCH.forEach((S, i) => { if (solve(S.m) < 5 || S.m.some(r => r.length !== S.m[0].length)) e.push(`逃生第 ${i + 1} 關`); });
    if (BAG.filter(b => b[3]).reduce((s, b) => s + b[2], 0) > BMAX) e.push('避難包必需品超重'); if (DAYS.some(d => !BAG.find(b => b[0] === d[0] && b[3]))) e.push('避難包事件');
  }
  const api = K.make({
    pre: '地震防災', tasks: TASKS, frees: FREES, check,
    intro: '臺灣在地震帶上，地震沒辦法預測，但我們可以<b>認識它、準備好、保護自己</b>。先做實驗看看地震是怎麼搖的，再挑戰防災任務！',
    groups: [{ h: '🏆 任務挑戰：認識地震', ids: ['qkN', 'qkR', 'qkI', 'qkE'] }, { h: '🛡️ 任務挑戰：防災準備', ids: ['qkD', 'qkH', 'qkB', 'qkM', 'qkF', 'qkT'] }, { h: '🏞️ 任務挑戰：地景與地層', ids: ['qkG', 'qkL', 'qkQ'] }]
  });
  Object.assign(api._t, { level, SCH, solve, JOB, dmg, REAL });
  window.PuppyLabQuake = api;
})();
