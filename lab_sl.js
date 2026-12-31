// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🔊 聲光探險館（v3.163.0，國小四年級自然「聲音與光」單元）
// 🧪 自由實驗 12 個：聲音工作檯、橡皮筋和直尺、聲音跑跑看、閃電和雷聲、紙杯電話、我的聲音、暗房手電筒、影子劇場、鏡子反射台、萬花筒、神奇遙控器、聲光小筆記
// 🏆 任務 13 關（分四組）：聲音怎麼來、聲音怎麼跑、光的祕密、生活中的聲與光，最後快問快答
// 內容照課綱規劃，不分出版社；圖、題目、文字都是自己做的。聲音在 lab_sl_audio.js（真實錄音＋物理合成）。畫面框架在 lab_kit.js。
(function () {
  'use strict';
  const K = window.PuppyLabKit, A = window.PuppySL; if (!K || !A) return;
  const { rint, shuffle, starsBy } = K, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = d => d * Math.PI / 180;
  const range = (id, lab, min, max, step, v) => `<div class="lk-lab"><span>${lab}</span><b id="${id}V"></b></div><input type="range" class="lk-range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${lab}">`;
  const btns = (at, list, on) => `<div class="lk-btns">${list.map(x => `<button class="lk-b${x[0] === on ? ' on' : ''}" data-${at}="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const pick1 = (g, at, fn) => g.qa(`[data-${at}]`).forEach(b => b.addEventListener('click', () => { g.qa(`[data-${at}]`).forEach(x => x.classList.toggle('on', x === b)); g.snd('tap'); fn(b.getAttribute('data-' + at)); }));
  // 進入每個活動：靜音跟著實驗室的開關走；離開時聲音全部停掉
  function open(g, names) { A.muted = () => { try { return localStorage.getItem('puppy_lab_mute') === '1'; } catch (e) { return false; } }; A.stopAll(); g.offs.push(() => A.stopAll()); if (names) A.load(names); }
  const T = (x, y, s, t, o) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" text-anchor="${(o && o.a) || 'middle'}" fill="${(o && o.c) || '#37474f'}"${o && o.h ? ` stroke="${o.h}" stroke-width="4" paint-order="stroke"` : ''}>${t}</text>`;
  const waveLine = (h, x, y, w, amp, c, sw, span) => { const v = A.wave(h, 90, span); return `<path d="M${v.map((q, i) => `${(x + i * w / 89).toFixed(1)} ${(y - clamp(q, -1, 1) * amp).toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-width="${sw || 4}" stroke-linejoin="round"/>`; };

  // ════════════════════════════════════════════════════════════════════
  //  1. 聲音工作檯
  // ════════════════════════════════════════════════════════════════════
  // draw(v, t, sz)：v＝現在振動多大（0～1），t＝時間
  const wob = (t, f) => Math.sin(t * (f || 55));
  const hands = '<path d="M-26 -50 q-6 -34 6 -36 q9 0 9 24 q1 -40 12 -40 q11 0 9 40 q4 -30 13 -28 q9 2 3 40 q-2 26 -14 34 h-26 q-10 -8 -12 -34z" fill="#ffd9b3" stroke="#b9794c" stroke-width="4"/>';
  const OBJ = {
    drum: { n: '鼓', ico: '🥁', s: ['drum_s', 'drum'], part: '鼓面', d: (v, t) => { const a = wob(t) * v * 20; let r = ''; for (let i = 0; i < 13; i++) { const x = 190 + i * 18, j = Math.abs(Math.sin(t * (9 + i % 4) + i * 2)) * v * 90; r += `<ellipse cx="${x}" cy="${186 - j - 3}" rx="6" ry="4" fill="#fff" stroke="#b0a090" stroke-width="1.5" transform="rotate(${j * 5} ${x} ${186 - j})"/>`; } return `<path d="M160 190 V320 Q300 372 440 320 V190Z" fill="#d84a3a" stroke="#7a2318" stroke-width="5"/><path d="M160 214 L230 338 L300 226 L370 338 L440 214" fill="none" stroke="#ffd9a0" stroke-width="5"/><ellipse cx="300" cy="190" rx="142" ry="34" fill="#f1e4c8" stroke="#7a2318" stroke-width="5"/><path d="M172 190 Q300 ${190 + a} 428 190" fill="none" stroke="#c9b083" stroke-width="5"/><path d="M172 190 Q300 ${190 - a} 428 190" fill="none" stroke="#c9b083" stroke-width="3" opacity=".6"/>${r}`; }, tip: '鼓面上的米粒會跳起來！' },
    string: { n: '弦樂器', ico: '🎸', s: ['string_s', 'string'], part: '弦', d: (v, t) => { const a = wob(t, 70) * v * 24; return `<path d="M70 236 Q60 150 150 160 Q200 168 250 180 H520 V260 H250 Q200 272 150 280 Q60 292 70 236Z" fill="#c98a4b" stroke="#6d4322" stroke-width="5"/><circle cx="170" cy="220" r="34" fill="#4a2c14"/><rect x="92" y="190" width="12" height="60" fill="#4a2c14"/><rect x="500" y="176" width="46" height="88" rx="8" fill="#8d5a2b" stroke="#6d4322" stroke-width="4"/>${[200, 240].map(y => `<path d="M98 ${y} H508" stroke="#eceff1" stroke-width="3"/>`).join('')}<path d="M98 220 Q300 ${220 + a} 508 220" fill="none" stroke="#fff" stroke-width="5"/><path d="M98 220 Q300 ${220 - a} 508 220" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>`; }, tip: '弦晃得太快，看起來變成一片模糊。' },
    tri: { n: '三角鐵', ico: '🔺', s: ['tri', 'tri'], part: '金屬棒', d: (v, t) => { const a = wob(t, 95) * v * 7; return `<path d="M300 40 V96" stroke="#8d6e63" stroke-width="5"/>${[a, -a].map((q, i) => `<path d="M210 ${304 + q} H396 L302 ${112 + q} L200 ${296 + q}" fill="none" stroke="${i ? '#cfd8dc' : '#90a4ae'}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity="${i ? .55 : 1}" transform="translate(${q} 0)"/>`).join('')}<path d="M470 210 L372 262" stroke="#607d8b" stroke-width="9" stroke-linecap="round" transform="translate(${v > .7 ? 0 : 26} ${v > .7 ? 0 : -16})"/>`; }, tip: '摸摸看會麻麻的。用手握住，聲音馬上停。' },
    gong: { n: '銅鑼', ico: '🟡', s: ['gong', 'gong'], part: '銅鑼的面', d: (v, t) => { const a = wob(t, 40) * v * 12; return `<path d="M130 340 V60 H470 V340" fill="none" stroke="#a5402d" stroke-width="16" stroke-linejoin="round"/><path d="M230 66 V110 M370 66 V110" stroke="#6d4c41" stroke-width="5"/><ellipse cx="${300 + a}" cy="206" rx="${112}" ry="112" fill="#d9a62e" stroke="#8a6414" stroke-width="7"/><ellipse cx="${300 - a}" cy="206" rx="112" ry="112" fill="none" stroke="#f3d37a" stroke-width="4" opacity=".7"/><circle cx="${300 + a}" cy="206" r="${64 + v * 12 * Math.abs(wob(t, 30))}" fill="none" stroke="#b98a1e" stroke-width="5"/><circle cx="${300 + a * 1.4}" cy="206" r="28" fill="#f0c650" stroke="#8a6414" stroke-width="4"/>`; }, tip: '銅鑼很大片，振動可以持續很久。' },
    chime: { n: '音叉', ico: '🎼', s: ['chime', 'chime'], part: '音叉的兩根叉子', d: (v, t) => { const a = wob(t, 60) * v * 10; let r = ''; for (let i = 0; i < 9; i++) { const j = v * (40 + i % 3 * 26) * Math.abs(Math.sin(t * 11 + i)); r += `<circle cx="${230 + i * 17}" cy="${286 - j}" r="${v > .06 ? 5 : 0}" fill="#4fc3f7"/>`; } return `<rect x="180" y="270" width="240" height="90" rx="12" fill="#b3e5fc" stroke="#4a90b8" stroke-width="5"/><path d="M184 288 ${Array.from({ length: 12 }, (_, i) => `q10 ${(i % 2 ? 1 : -1) * (4 + v * 26)} 19.4 0`).join(' ')}" fill="none" stroke="#0288d1" stroke-width="4"/>${r}<path d="M300 30 V96" stroke="#78909c" stroke-width="16" stroke-linecap="round"/><path d="M${270 - a} 292 L270 130 Q270 98 300 98 Q330 98 330 130 L${330 + a} 292" fill="none" stroke="#90a4ae" stroke-width="15" stroke-linecap="round"/>`; }, tip: '叉子碰到水面，水花就濺出來了。' },
    glass: { n: '唱歌的玻璃杯', ico: '🍷', s: ['glass', 'glass'], part: '玻璃杯的杯口', d: (v, t) => { const a = wob(t, 60) * v * 9; return `<path d="M${218 - a} 90 Q220 230 300 236 Q380 230 ${382 + a} 90" fill="#e3f4fb" stroke="#78a8bf" stroke-width="5"/><ellipse cx="300" cy="90" rx="${82 + a}" ry="18" fill="#f4fbfe" stroke="#78a8bf" stroke-width="5"/><path d="M226 150 ${Array.from({ length: 8 }, (_, i) => `q9 ${(i % 2 ? 1 : -1) * (2 + v * 20)} 18.5 0`).join(' ')} Q366 226 300 230 Q234 226 226 150Z" fill="#81d4fa" opacity=".8"/><path d="M300 236 V326 M246 334 H354" stroke="#78a8bf" stroke-width="9" stroke-linecap="round"/><g transform="translate(${300 + Math.cos(t * 3) * (v > .02 ? 78 : 60)} ${92 + Math.sin(t * 3) * 14}) scale(.55) rotate(180)">${hands}</g>`; }, tip: '手指沾水，沿著杯口慢慢摩擦，杯子就會唱歌。' },
    table: { n: '桌子', ico: '🪵', s: ['table', 'table'], part: '桌面', d: (v, t) => { const a = wob(t, 60) * v * 9; let r = ''; for (let i = 0; i < 8; i++) { const j = Math.abs(Math.sin(t * 13 + i * 1.7)) * v * 60; r += `<rect x="${330 + i * 20}" y="${200 - j - 8}" width="9" height="7" fill="${['#e53935', '#1e88e5', '#43a047', '#fdd835'][i % 4]}" transform="rotate(${j * 6} ${334 + i * 20} ${196 - j})"/>`; } return `<path d="M100 200 V356 M500 200 V356" stroke="#8d5a2b" stroke-width="18"/><path d="M70 200 Q300 ${200 + a} 530 200 V222 Q300 ${222 + a} 70 222Z" fill="#c98a4b" stroke="#6d4322" stroke-width="5"/>${r}<g transform="translate(200 ${v > .5 ? 200 : 168}) rotate(8)"><rect x="-34" y="-46" width="68" height="44" rx="18" fill="#ffd9b3" stroke="#b9794c" stroke-width="4"/><path d="M-16 -44 v20 M2 -45 v20 M19 -43 v18" stroke="#b9794c" stroke-width="3"/><path d="M-6 -44 L-30 -130" stroke="#42a5f5" stroke-width="40" stroke-linecap="round"/></g>`; }, tip: '桌上的小紙片會跳動，證明桌面也在振動。' },
    aa: { n: '我的喉嚨', ico: '🗣️', s: ['aa', 'aa'], part: '喉嚨裡的聲帶', syn: 1, d: (v, t) => { const a = wob(t, 60) * v * 7; return `<path d="M210 370 Q214 304 262 292 V256 H338 V292 Q390 304 394 370Z" fill="#66bb6a" stroke="#33691e" stroke-width="4"/><path d="M262 296 V240 H338 V296 Q300 314 262 296Z" fill="#ffd9b3"/><circle cx="300" cy="160" r="92" fill="#ffd9b3" stroke="#b9794c" stroke-width="4"/><path d="M208 156 A92 92 0 0 1 392 156 Q340 96 300 112 Q250 92 208 156Z" fill="#4e342e"/><circle cx="268" cy="160" r="8"/><circle cx="332" cy="160" r="8"/><ellipse cx="300" cy="208" rx="${16 + v * 8}" ry="${3 + v * 20}" fill="#8e2f2f"/><g transform="translate(300 276)"><path d="M${-9 - a} -16 q${7 + a} 16 0 32 M${9 + a} -16 q${-7 - a} 16 0 32" stroke="#e53935" stroke-width="7" fill="none" stroke-linecap="round"/></g><g transform="translate(${398 + a} 300) rotate(-72) scale(.8)">${hands}</g>`; }, tip: '說「啊——」，手輕輕放在喉嚨兩旁，會覺得麻麻的。' }
  };
  // 敲擊聲一下子就變小，畫面的振動放慢一點消失，才看得清楚；聲音停了（按住）就馬上停
  const slow = () => { let v = 0; return (h, dt) => { const l = h && !h.dead ? Math.pow(A.level(h), .6) : 0; v = !h || h.dead ? 0 : Math.max(l, v - dt * .75); return v; }; };
  function playBench(g, only) {
    const vis = slow();
    let id = 'drum', big = 1, h = null, t = 0, hold = false; open(g, only || ['drum', 'drum_s', 'string', 'string_s', 'tri', 'gong', 'chime', 'glass', 'table']);
    g.layout('<svg id="slB" viewBox="0 0 600 470"></svg>', `<h4>選一個東西</h4>${btns('o', Object.keys(OBJ).map(k => [k, `${OBJ[k].ico} ${OBJ[k].n}`]), id)}<h4>用多大的力？</h4>${btns('f', [['0', '🪶 輕輕的'], ['1', '💪 用力']], '1')}<div class="lk-btns"><button class="lk-b" id="slStop" style="background:#ffe0b2;border-color:#ef6c00;color:#bf360c">✋ 用手按住</button></div><div class="lb-info" id="slI"></div>`);
    const hit = () => { if (h) h.stop(30); hold = false; const o = OBJ[id], x = o.s[big]; const soft = o.s[0] === o.s[1]; h = A.play(x, { g: big ? 1 : soft ? .2 : .3 }); h.k = big ? 1 : .32; };
    const info = () => { g.q('#slI').innerHTML = `<b>正在振動的是：${OBJ[id].part}</b><br>${OBJ[id].tip}${OBJ[id].syn ? '<br><small>（這個聲音是電腦合成的）</small>' : ''}`; };
    pick1(g, 'o', v => { id = v; if (h) h.stop(30); h = null; info(); hit(); }); pick1(g, 'f', v => { big = +v; hit(); });
    g.q('#slStop').addEventListener('click', () => { if (h) h.stop(70); h = null; hold = true; g.say('✋ 按住 → 不能振動了 → 聲音也停了！', 'good'); });
    g.q('#slB').addEventListener('pointerdown', hit); info();
    g.loop(dt => { t += dt; const v = vis(h, dt) * (h ? h.k || 1 : 1); g.q('#slB').innerHTML = `<rect width="600" height="470" fill="#fffaf0"/>${OBJ[id].d(v, t)}${hold ? `<g transform="translate(300 215) scale(1.3)">${hands}</g>` : ''}<rect x="16" y="384" width="568" height="74" rx="12" fill="#1b2a33"/>${waveLine(h, 28, 421, 544, 32 * (h ? h.k || 1 : 1), '#69f0ae')}<text x="28" y="402" font-size="13" font-weight="800" fill="#b0bec5">聲音的樣子（振動越大，線的高低差越大）</text>`; });
    g.say('👆 點一點圖，讓它發出聲音。仔細看：是哪裡在動？');
  }

  // ════════════════════════════════════════════════════════════════════
  //  2. 橡皮筋和直尺
  // ════════════════════════════════════════════════════════════════════
  // tool(g, o)：o.onShot(cm, 種類)；回傳目前狀態。拉的距離 0～5 公分
  function puller(g, svg, o) {
    let kind = o.kind || 'band', cm = 0, held = false, h = null, amp = 0, t = 0, len = 14; const X0 = 90, X1 = 510, PX = 44;
    const shot = v => { if (v < .25) { g.say('再拉遠一點點，放手才會有聲音。', 'warn'); return; } if (h) h.stop(20); h = A.play(kind === 'band' ? A.rubber(v) : A.ruler(len, v / 5), { g: Math.pow(v / 5, 1.35) * 1.1 }); amp = v; if (o.onShot) o.onShot(Math.round(v * 10) / 10, kind); };
    g.track(svg, (p, s) => { if (s === 'hover') return; if (s === 'down') { held = true; if (h) h.stop(20); h = null; } if (!held) return; const y0 = kind === 'band' ? 120 : 200; const v = clamp((p.y - y0) / PX, 0, 5); if (s === 'up') { held = false; const c = cm; cm = 0; shot(c); return; } cm = v; });
    g.loop(dt => {
      t += dt; const lv = A.level(h), a = Math.sin(t * 60) * lv * amp * PX * .42; let s = `<rect width="600" height="430" fill="#f3f8ff"/>`;
      const y0 = kind === 'band' ? 120 : 200;
      for (let i = 0; i <= 5; i++) s += `<path d="M40 ${y0 + i * PX} H62" stroke="#546e7a" stroke-width="3"/>${T(28, y0 + i * PX + 6, 16, i)}`; s += T(34, y0 - 18, 13, '公分');
      if (kind === 'band') s += `<rect x="${X0 - 18}" y="96" width="456" height="290" rx="6" fill="#90caf9" stroke="#5c8fbe" stroke-width="3" opacity=".55"/>${[X0, X1].map(x => `<path d="M${x - 16} 92 H${x + 16} L${x + 9} 128 H${x - 9}Z" fill="#37474f"/>`).join('')}${held ? `<path d="M${X0} 120 L300 ${120 + cm * PX} L${X1} 120" fill="none" stroke="#e53935" stroke-width="7" stroke-linejoin="round"/><path d="M62 ${120 + cm * PX} H300" stroke="#e53935" stroke-width="2.5" stroke-dasharray="7 6"/><g transform="translate(300 ${120 + cm * PX + 92}) scale(.9)">${hands}</g>` : `${lv > .01 ? [1, .5, -.5, -1].map(k => `<path d="M${X0} 120 Q300 ${120 + k * lv * amp * PX * .8} ${X1} 120" fill="none" stroke="#e53935" stroke-width="3" opacity=".28"/>`).join('') : ''}<path d="M${X0} 120 Q300 ${120 + a * 2} ${X1} 120" fill="none" stroke="#e53935" stroke-width="7"/>`}`;
      else { const L = len * 17, bx = 260, y = held ? cm * PX : a * 1.7; s += `<rect x="60" y="212" width="200" height="190" fill="#c98a4b" stroke="#6d4322" stroke-width="4"/><path d="M120 200 H${bx} Q${bx + L * .5} ${200 + y * .28} ${bx + L} ${200 + y}" fill="none" stroke="#4dd0e1" stroke-width="14"/><path d="M120 200 H${bx} Q${bx + L * .5} ${200 + y * .28} ${bx + L} ${200 + y}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 14"/>${!held && lv > .01 ? [1, -1].map(k => `<path d="M${bx} 200 Q${bx + L * .5} ${200 + k * lv * amp * 14} ${bx + L} ${200 + k * lv * amp * PX * .7}" fill="none" stroke="#4dd0e1" stroke-width="8" opacity=".3"/>`).join('') : ''}<g transform="translate(205 196) rotate(180) scale(.8)">${hands}</g>${T(bx + L / 2, 170, 17, `伸出桌邊 ${len} 公分`)}`; }
      s += `<rect x="350" y="318" width="236" height="98" rx="12" fill="#1b2a33"/>${waveLine(h, 360, 372, 216, 40 * Math.pow(amp / 5, 1.1), '#69f0ae', 4, kind === 'band' ? .03 : .06)}${T(360, 336, 13, '聲音的樣子', { a: 'start', c: '#b0bec5' })}`; svg.innerHTML = s;
    });
    return { kind(k) { kind = k; cm = 0; if (h) h.stop(20); h = null; }, len(v) { len = v; }, shot };
  }
  function playPull(g) {
    open(g); const rec = [];
    g.layout('<svg id="slP" viewBox="0 0 600 430"></svg>', `${btns('k', [['band', '➰ 橡皮筋'], ['ruler', '📏 直尺']], 'band')}<div id="slLen" hidden>${range('slL', '尺伸出桌邊', 6, 18, 1, 14)}</div><h4>📋 我的紀錄</h4><div class="lb-info" id="slR">還沒有紀錄。</div><p class="lk-note">⚠️ 真的做實驗時，不可以朝著人彈橡皮筋，也不要拉太長，會斷掉。</p>`);
    const pl = puller(g, g.q('#slP'), { onShot: (v, k) => { rec.unshift([k === 'band' ? '橡皮筋' : '直尺', v]); rec.length = Math.min(rec.length, 5); g.q('#slR').innerHTML = `<table style="width:100%;text-align:center"><tr><th></th><th>拉幾公分</th><th>振動</th><th>聲音</th></tr>${rec.map(r => { const w = r[1] < 1.7 ? '小' : r[1] < 3.4 ? '中' : '大'; return `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${w}</td><td>${'🔊'.repeat(w === '小' ? 1 : w === '中' ? 2 : 3)}</td></tr>`; }).join('')}</table>`; g.say(v > 3.4 ? '拉得長 → 用的力大 → 振動大 → 聲音大！' : v < 1.7 ? '拉得短 → 用的力小 → 振動小 → 聲音小。' : '不大也不小。再拉長一點、短一點，比比看！', 'good'); } });
    pick1(g, 'k', k => { pl.kind(k); g.q('#slLen').hidden = k !== 'ruler'; g.say(k === 'ruler' ? '👇 按住尺往下壓，再放手。換換看伸出的長度，聲音的高低也會變喔！' : '👇 按住橡皮筋往下拉，再放手。'); });
    const f = () => { const v = +g.q('#slL').value; g.q('#slLV').textContent = v + ' 公分'; pl.len(v); }; g.q('#slL').addEventListener('input', f); f(); g.say('👇 按住橡皮筋往下拉，再放手。先拉 1 公分，再拉 4 公分，聽聽看有什麼不同！');
  }

  // ════════════════════════════════════════════════════════════════════
  //  3. 聲音跑跑看（空氣、水、木頭、抽掉空氣）
  // ════════════════════════════════════════════════════════════════════
  const MD = {
    air: { n: '空氣', ico: '🎈', v: 340, col: '#7e9bb5', bg: '#eef6fc', gx: 23, gy: 5, r: 5, med: 'air', t: '空氣（氣體）的小粒子離得很遠，一個推一個，把振動傳過去。每秒大約跑 340 公尺。', q: '平常說話、聽音樂，都是靠空氣把聲音傳過來。' },
    water: { n: '水', ico: '💧', v: 1500, col: '#1e88e5', bg: '#d8efff', gx: 32, gy: 7, r: 6, med: 'water', t: '水（液體）的小粒子比較擠，傳得更快，每秒大約 1500 公尺，是空氣的 4 倍多。', q: '在水裡聽聲音會悶悶的，海豚卻能靠聲音找到同伴。' },
    solid: { n: '木頭', ico: '🚪', v: 4000, col: '#a1662f', bg: '#f6e3c8', gx: 42, gy: 9, r: 7, med: 'solid', t: '木頭（固體）的小粒子排得很緊，傳得最快，每秒大約 4000 公尺。', q: '耳朵貼在桌面或門板上，聲音變得又大又清楚。' }
  };
  const EAR = (x, y, s, on) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 44 Q-30 34 -26 0 Q-24 -40 8 -42 Q38 -40 36 -8 Q34 10 20 20 Q14 28 12 38 Q6 52 -6 44Z" fill="${on ? '#ffca9b' : '#ffd9b3'}" stroke="#b9794c" stroke-width="5"/><path d="M-8 22 Q-14 -24 10 -24 Q24 -22 18 -4 Q10 6 4 14" fill="none" stroke="#b9794c" stroke-width="4"/></g>`;
  // 粒子圖：f＝波前跑到哪（0～1），左右晃動（縱波）
  function lane(m, y, h, f, t, live, x0, x1) {
    let s = `<rect x="${x0 - 8}" y="${y}" width="${x1 - x0 + 16}" height="${h}" rx="10" fill="${m.bg}" stroke="${m.col}" stroke-width="3"/>`; const w = x1 - x0;
    for (let i = 0; i < m.gx; i++) for (let j = 0; j < m.gy; j++) { const jit = m === MD.solid ? 0 : ((i * 7 + j * 13) % 5 - 2) * (m === MD.air ? 2.4 : 1.2), px = x0 + (i + .5) * w / m.gx, py = y + 8 + (j + .5) * (h - 16) / m.gy, k = (i + .5) / m.gx, on = live && k < f, dx = on ? Math.sin(t * 16 - k * 26) * Math.min(1, (f - k) * 6) * live * 8 : 0; s += `<circle cx="${(px + dx + jit).toFixed(1)}" cy="${(py + jit).toFixed(1)}" r="${m.r}" fill="${m.col}" opacity="${on ? .95 : .45}"/>`; }
    return s;
  }
  function playMedia(g) {
    let tab = 'race', src = 'clock', h = null, t = 0, f = 9, air = 100, med = 'air'; open(g, ['clock', 'chime', 'table', 'dog']);
    g.layout('<svg id="slM" viewBox="0 0 640 430"></svg>', '');
    const SRC = [['clock', '⏰ 鬧鐘'], ['table', '✊ 敲一敲'], ['dog', '🐶 狗叫']];
    const go = () => { if (h) h.stop(30); f = 0; h = null; g.snd('tap'); };
    const side = () => {
      g.side(`${btns('t', [['race', '🏁 三種東西比賽'], ['ear', '👂 用耳朵聽'], ['jar', '🫙 把空氣抽掉']], tab)}${tab === 'race' ? '<div class="lk-btns"><button class="lk-b on" id="slGo">🔔 一起出發</button></div><div class="lb-info">聲音要靠<b>東西</b>傳過去。小粒子只在原地<b>來回振動</b>，沒有從左邊跑到右邊喔！</div><p class="lk-note">比賽用慢動作播放。真正的聲音，在空氣裡一秒就能跑 340 公尺。</p>'
        : tab === 'ear' ? `<h4>聲音從哪裡傳過來？</h4>${btns('m', Object.keys(MD).map(k => [k, `${MD[k].ico} ${MD[k].n}`]), med)}<h4>是什麼聲音？</h4>${btns('s', SRC, src)}<div class="lb-info">${MD[med].t}<br><b>${MD[med].q}</b></div>`
        : `${range('slA', '罩子裡的空氣', 0, 100, 5, air)}<div class="lb-info" id="slJ"></div><p class="lk-note">太空裡沒有空氣，所以太空人就算面對面大喊也聽不到，要用無線電才能說話。</p>`}`);
      pick1(g, 't', v => { tab = v; if (h) h.stop(30); h = null; f = 9; side(); if (tab === 'jar') h = A.play('clock', { loop: true, g: air / 100 }); g.say({ race: '按「一起出發」，看誰先傳到耳朵！', ear: '換換看空氣、水、木頭，聲音聽起來哪裡不一樣？', jar: '慢慢把空氣抽掉，鬧鐘還在振動，聲音卻……？' }[v]); });
      if (tab === 'race') g.q('#slGo').addEventListener('click', go);
      if (tab === 'ear') { pick1(g, 'm', v => { med = v; go(); side(); }); pick1(g, 's', v => { src = v; go(); }); }
      if (tab === 'jar') { const u = () => { air = +g.q('#slA').value; g.q('#slAV').textContent = air + '%'; if (h) h.gain(Math.pow(air / 100, 1.2)); g.q('#slJ').innerHTML = air > 60 ? '空氣很多，聽得很清楚。' : air > 5 ? '空氣變少，聲音變小了。' : '<b>幾乎沒有空氣，聽不到了！</b>鬧鐘其實還在振動。'; }; g.q('#slA').addEventListener('input', u); u(); }
    };
    side(); const ar = {};
    g.loop(dt => {
      t += dt; let s = '';
      if (tab === 'race') {
        f += dt * .13; s = '<rect width="640" height="430" fill="#fff"/>'; Object.keys(MD).forEach((k, i) => { const m = MD[k], y = 34 + i * 132, q = f > 8 ? 0 : Math.min(1.2, f * Math.pow(m.v / 340, .8)); if (f < 8 && q >= 1 && !ar[k]) { ar[k] = 1; A.play('chime', { rate: [.8, 1, 1.26][i], g: .7 }); if (k === 'air') { g.say('🏁 木頭第一、水第二、空氣第三！小粒子排得越緊，通常傳得越快。', 'good'); } } if (q < 1) ar[k] = 0; s += lane(m, y, 100, q, t, f < 8 ? 1 : 0, 100, 540) + `<g transform="translate(52 ${y + 50}) rotate(${f < 8 ? Math.sin(t * 40) * 8 : 0})">${T(0, 14, 40, '🔔')}</g>${EAR(592, y + 50, .8, q >= 1)}${T(100, y - 8, 19, `${m.ico} ${m.n}`, { a: 'start' })}${q >= 1 ? T(592, y + 8, 22, '🎵') : ''}`; });
      } else if (tab === 'ear') {
        const m = MD[med]; if (f < 1) { f = Math.min(1, f + dt * 1.1 * Math.pow(m.v / 340, .4)); if (f >= 1) h = A.play(src, { med: m.med, g: med === 'air' ? .35 : 1 }); }
        const lv = f < 1 ? 1 : A.level(h); s = `<rect width="640" height="430" fill="#fff"/>${lane(m, 120, 190, f, t, lv > .02 ? Math.max(.35, lv) : 0, 130, 510)}<g transform="translate(66 215) rotate(${Math.sin(t * 40) * lv * 9})">${T(0, 18, 56, { clock: '⏰', table: '✊', dog: '🐶' }[src])}</g>${EAR(574, 215, 1.5, f >= 1 && lv > .03)}${T(320, 76, 26, `${m.ico} 聲音透過「${m.n}」傳到耳朵`)}<rect x="130" y="338" width="380" height="74" rx="12" fill="#1b2a33"/>${waveLine(f >= 1 ? h : null, 142, 375, 356, med === 'air' ? 14 : 30, '#69f0ae')}`;
      } else {
        const lv = A.level(h), sh = Math.sin(t * 46) * 7; let p = ''; for (let i = 0; i < Math.round(air * .7); i++) { const x = 190 + (i * 61 % 260), y = 110 + (i * 97 % 230), d = Math.hypot(x - 320, y - 240); if (d < 58 || Math.hypot((x - 320) / 150, (y - 220) / 140) > .95) continue; p += `<circle cx="${(x + Math.sin(t * 20 - d * .08) * 5 * lv).toFixed(1)}" cy="${y}" r="5" fill="#7e9bb5" opacity=".7"/>`; }
        s = `<rect width="640" height="430" fill="#f7f3ff"/><path d="M160 340 V200 Q160 60 320 60 Q480 60 480 200 V340Z" fill="#eaf6fd" stroke="#78a8bf" stroke-width="6"/>${p}<rect x="130" y="338" width="380" height="26" rx="8" fill="#6d4c41"/><path d="M440 364 V396 H560" stroke="#455a64" stroke-width="12" fill="none"/><rect x="540" y="352" width="76" height="62" rx="8" fill="#546e7a"/>${T(578, 390, 17, '抽氣機', { c: '#fff' })}<g transform="translate(${320 + sh * .5} 250) rotate(${sh})">${T(0, 30, 96, '⏰')}</g>${T(320, 40, 22, air > 5 ? `空氣 ${air}%` : '沒有空氣')}${EAR(70, 220, 1.2, air > 20)}${T(70, 310, 24, '🎵'.repeat(air > 60 ? 3 : air > 25 ? 2 : air > 5 ? 1 : 0) || '……')}`;
      }
      g.q('#slM').innerHTML = s;
    });
    g.say('按「一起出發」，看誰先傳到耳朵！');
  }

  // ════════════════════════════════════════════════════════════════════
  //  4. 閃電和雷聲
  // ════════════════════════════════════════════════════════════════════
  function playThunder(g) {
    let km = 1, t0 = -1, t = 0, fl = 0, done = true, h = null, seed = 1; open(g, ['thunder', 'rain']); let r = A.play('rain', { loop: true, g: .1 }); A.load('rain').then(() => { if (!g.dead && !r.s) { r.stop(); r = A.play('rain', { loop: true, g: .1 }); } });
    g.layout('<svg id="slT" viewBox="0 0 640 400"></svg>', `${range('slK', '閃電離我多遠', .3, 5, .1, 1)}<div class="lk-btns"><button class="lk-b on" id="slZ">⚡ 打一道閃電</button></div><div class="lb-info" id="slI">光跑得非常快，一下子就看到了；聲音慢慢跑，過一會兒才聽到。</div><p class="lk-note">從看到閃電開始數秒，<b>每 3 秒大約是 1 公里</b>。<br>🏠 聽到雷聲，就表示閃電離你不遠，要趕快進屋子裡，不要躲在樹下！</p>`);
    const f = () => { km = +g.q('#slK').value; g.q('#slKV').textContent = km.toFixed(1) + ' 公里'; }; g.q('#slK').addEventListener('input', f); f();
    g.q('#slZ').addEventListener('click', () => { if (!done) return; t0 = 0; fl = 1; done = false; seed = Math.random() * 99; g.say('⚡ 看到閃電了！開始數：1、2、3……'); });
    g.loop(dt => {
      t += dt; fl = Math.max(0, fl - dt * 2.2); if (t0 >= 0 && !done) { t0 += dt; if (t0 >= km / .34) { done = true; h = A.play('thunder', { g: clamp(1.25 / Math.pow(km + .4, .8), .16, 1), med: km > 2 ? 'far' : 'air' }); if (km > 2) h.gain(clamp(3.2 / km, .5, 1.6)); g.q('#slI').innerHTML = `過了 <b>${t0.toFixed(1)} 秒</b>才聽到雷聲<br>${t0.toFixed(1)} ÷ 3 ≈ <b>${(t0 / 3).toFixed(1)} 公里</b>`; g.say('💥 轟隆隆！雷聲和閃電是同時發生的，只是聲音跑得比較慢。', 'good'); } }
      const lx = 160 + km * 86, sc = clamp(1.5 / (km + .5), .35, 1.4), lv = A.level(h), sk = fl > .1; let z = `M${lx} 70`; let x = lx, y = 70; for (let i = 0; i < 8; i++) { x += Math.sin(seed + i * 2.3) * 26 * sc; y += (300 - 70) / 8; z += ` L${x.toFixed(0)} ${y.toFixed(0)}`; }
      let rn = ''; for (let i = 0; i < 40; i++) { const rx = (i * 97 + t * 60) % 660, ry = (i * 53 + t * 520) % 330; rn += `M${rx.toFixed(0)} ${ry.toFixed(0)} l-5 17 `; }
      const w = t0 >= 0 ? (done ? 1 : t0 / (km / .34)) : 0; g.q('#slT').innerHTML = `<rect width="640" height="400" fill="${sk ? '#c5d3f2' : '#2c3a5a'}"/><path d="M0 300 Q160 268 320 300 T640 290 V400 H0Z" fill="#33502f"/>${[0, 1, 2, 3].map(i => `<ellipse cx="${lx - 90 + i * 60}" cy="${56 + i % 2 * 14}" rx="62" ry="32" fill="${sk ? '#8c97b8' : '#4b5674'}"/>`).join('')}${fl > .02 ? `<path d="${z}" fill="none" stroke="#fffde7" stroke-width="${9 * sc}" opacity="${Math.min(1, fl * 1.6)}"/><path d="${z}" fill="none" stroke="#ffd54f" stroke-width="${3.5 * sc}" opacity="${Math.min(1, fl * 2)}"/>` : ''}<path d="${rn}" stroke="#9fb4dd" stroke-width="2" opacity=".6"/>
        <g transform="translate(74 330) translate(${Math.sin(t * 50) * lv * 5} 0)"><path d="M-52 0 V-58 L0 -98 L52 -58 V0Z" fill="#ffcc80" stroke="#6d4c41" stroke-width="4"/><rect x="-20" y="-48" width="40" height="34" fill="#fff59d" stroke="#6d4c41" stroke-width="4"/><circle cx="0" cy="-28" r="11" fill="#ffd9b3"/><circle cx="-4" cy="-30" r="1.8"/><circle cx="4" cy="-30" r="1.8"/></g>${t0 >= 0 && !done ? Array.from({ length: 4 }, (_, i) => `<path d="M${lx - w * (lx - 126) + i * 13} ${300 - i * 9} q-12 ${22 + i * 9} 0 ${44 + i * 18}" fill="none" stroke="#fff" stroke-width="4" opacity="${1 - i * .22}"/>`).join('') : ''}<path d="M126 372 H${lx}" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>${T((126 + lx) / 2, 392, 16, km.toFixed(1) + ' 公里', { c: '#fff' })}<rect x="480" y="336" width="144" height="54" rx="12" fill="#1b2a33"/>${T(552, 372, 28, (t0 < 0 ? 0 : t0).toFixed(1) + ' 秒', { c: '#69f0ae' })}`;
    });
    g.say('按「打一道閃電」，看到閃電就開始數秒！');
  }

  // ════════════════════════════════════════════════════════════════════
  //  5. 紙杯電話
  // ════════════════════════════════════════════════════════════════════
  const YARN = { cotton: ['🧵 棉線', .85, '#fff'], wool: ['🧶 毛線', .3, '#f48fb1'], fish: ['🎣 釣魚線', 1, '#b2ebf2'] };
  function phoneSvg(t, o) {   // o：tight、pinch、lv、yarn、loose cup
    const sag = o.tight ? 4 : 84, a = o.lv * (o.tight && !o.pinch ? 1 : 0) * 9; let p = 'M168 190'; const N = 44; for (let i = 0; i <= N; i++) { const k = i / N, x = 168 + k * 304, blk = o.pinch && k > .5 ? 0 : 1, y = 190 + Math.sin(k * Math.PI) * sag + Math.sin(k * 40 - t * 34) * (o.pinch && !blk ? 0 : a || (o.pinch ? o.lv * 7 : o.lv * 3 * (1 - k)) * blk) * Math.sin(Math.min(1, k * 8) * Math.PI / 2); p += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
    const kid = (x, f, c, talk) => `<g transform="translate(${x} 200) scale(${f} 1)"><path d="M-58 200 Q-56 104 -6 100 Q44 104 46 200Z" fill="${c}"/><circle cx="-8" cy="38" r="60" fill="#ffd9b3" stroke="#b9794c" stroke-width="4"/><path d="M-68 34 A60 60 0 0 1 52 30 Q10 -12 -30 4 Q-52 10 -68 34Z" fill="#4e342e"/><circle cx="12" cy="34" r="6"/>${talk ? `<ellipse cx="34" cy="62" rx="8" ry="${4 + o.lv * 13}" fill="#8e2f2f"/>` : '<path d="M16 66 q12 8 22 -2" stroke="#8e2f2f" stroke-width="4" fill="none"/>'}</g>`;
    return `<rect width="640" height="400" fill="#e8f5e9"/><rect y="330" width="640" height="70" fill="#a5d6a7"/>${kid(78, 1, '#42a5f5', 1)}${kid(562, -1, '#ef6c80', 0)}<path d="${p}" fill="none" stroke="#6d4c41" stroke-width="7"/><path d="${p}" fill="none" stroke="${YARN[o.yarn][2]}" stroke-width="4"/><path d="M118 156 L168 170 V212 L118 228Z" fill="#fff" stroke="#90a4ae" stroke-width="5"/><path d="M522 156 L472 170 V212 L522 228Z" fill="#fff" stroke="#90a4ae" stroke-width="5"/>${o.pinch ? `<g transform="translate(320 ${188 + sag}) scale(.8) rotate(180) translate(0 74)">${hands}</g>` : ''}${o.heard > .02 ? T(566, 126, 34, '🎵'.repeat(o.heard > .6 ? 3 : o.heard > .25 ? 2 : 1)) : ''}`;
  }
  const phoneG = o => (o.pinch ? .015 : o.tight ? YARN[o.yarn][1] : .04);
  function playPhone(g) {
    let t = 0, h = null; const o = { tight: false, pinch: false, yarn: 'cotton', lv: 0 }; let src = 'wei'; open(g, ['chime', 'table', 'dog']);
    g.layout('<svg id="slF" viewBox="0 0 640 400"></svg>', `<h4>線的樣子</h4>${btns('t', [['0', '〰️ 鬆鬆的'], ['1', '➖ 拉直']], '0')}<label class="lb-chk"><input type="checkbox" id="slN"><span>🤏 用手捏住線</span></label><h4>用什麼線？</h4>${btns('y', Object.keys(YARN).map(k => [k, YARN[k][0]]), 'cotton')}<h4>對著杯子……</h4>${btns('s', [['wei', '🗣️ 說「喂～」'], ['dog', '🐶 狗叫'], ['tune', '🎵 音樂盒']], '')}<div class="lb-info" id="slI"></div>`);
    const info = () => { g.q('#slI').innerHTML = o.pinch ? '線被捏住，<b>不能振動</b>，聲音傳不過去。' : !o.tight ? '線鬆鬆的，振動傳到一半就不見了。' : o.yarn === 'wool' ? '毛線軟軟毛毛的，會把振動<b>吃掉</b>一些。' : '線拉直了！<b>杯底 → 線 → 另一個杯底</b>，一路振動過去。'; };
    const say = () => { if (h) h.stop(20); const G = phoneG(o); if (src === 'tune') { h = null; [0, 0, 7, 7, 9, 9, 7].forEach((n, i) => { const q = A.play('chime', { rate: Math.pow(2, n / 12), at: i * .38, g: G * .8, med: 'string' }); if (!i) h = q; g.after(i * 380, () => { h = q; }); }); } else h = A.play(src, { g: G, med: 'string' }); if (!A.has(src) && src === 'dog') A.load('dog'); };
    pick1(g, 't', v => { o.tight = v === '1'; info(); say(); }); pick1(g, 'y', v => { o.yarn = v; info(); say(); }); g.q('#slN').addEventListener('change', e => { o.pinch = e.target.checked; info(); say(); }); g.qa('[data-s]').forEach(b => b.addEventListener('click', () => { src = b.dataset.s; g.qa('[data-s]').forEach(x => x.classList.toggle('on', x === b)); say(); }));
    info(); g.loop(dt => { t += dt; o.lv = A.level(h); o.heard = o.lv > .03 ? phoneG(o) : 0; g.q('#slF').innerHTML = phoneSvg(t, o); }); g.say('先按「說喂～」，聽得到嗎？再試試把線拉直！');
  }

  // ════════════════════════════════════════════════════════════════════
  //  6. 我的聲音（要用麥克風；只在這台裝置上播放，不存檔、不上傳）
  // ════════════════════════════════════════════════════════════════════
  function playSelf(g) {
    open(g); let st = null, an = null, rec = null, me = null, h = null, busy = false; const D = new Uint8Array(1024);
    g.layout('<svg id="slS" viewBox="0 0 640 360"></svg>', `<div class="lk-btns"><button class="lk-b on" id="slMic">🎤 打開麥克風</button></div><div class="lk-btns"><button class="lk-b" id="slRec" disabled>⏺ 錄 3 秒</button></div><h4>錄好以後聽聽看</h4><div class="lk-btns"><button class="lk-b" id="slOut" disabled>👂 別人聽到的我</button><button class="lk-b" id="slIn" disabled>🧠 自己聽到的我（模擬）</button></div><div class="lb-info">說話時，自己會聽到<b>兩條路</b>傳來的聲音：一條經過<b>空氣</b>，一條經過<b>頭骨</b>。頭骨那條低音比較多。<br>錄音只有空氣那條，所以會覺得「這是我嗎？」</div><p class="lk-note">🔒 聲音只在這台電腦播放，不會存檔，也不會傳出去。離開就消失。</p>`);
    const stopMic = () => { try { if (st) st.getTracks().forEach(x => x.stop()); } catch (e) { /* 忽略 */ } st = null; an = null; }; g.offs.push(stopMic);
    g.q('#slMic').addEventListener('click', () => { const a = A.ac; if (!a) { g.say('請先打開右上角的音效。', 'warn'); return; } if (!navigator.mediaDevices) { g.say('這台裝置不能用麥克風。', 'warn'); return; } navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }).then(s => { if (g.dead) { s.getTracks().forEach(x => x.stop()); return; } st = s; an = a.createAnalyser(); an.fftSize = 1024; a.createMediaStreamSource(s).connect(an); g.q('#slRec').disabled = false; g.say('🎤 開好了！大聲說「啊——」、小聲說「啊——」，看看線有什麼不同。', 'good'); }).catch(() => g.say('沒有麥克風，或是沒有按「允許」。可以請老師幫忙，或先玩別的實驗。', 'warn')); });
    g.q('#slRec').addEventListener('click', () => { if (!st || busy) return; try { rec = new MediaRecorder(st); } catch (e) { g.say('這個瀏覽器不能錄音。', 'warn'); return; } busy = true; const ch = []; rec.ondataavailable = e => ch.push(e.data); rec.onstop = () => { busy = false; new Blob(ch).arrayBuffer().then(b => new Promise((ok, no) => { const a = A.ac, p = a.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); })).then(b => { me = b; ['#slOut', '#slIn'].forEach(q => { g.q(q).disabled = false; }); g.say('錄好了！先聽「別人聽到的」，再聽「自己聽到的」，哪一個比較像你平常聽到的？', 'good'); }).catch(() => g.say('沒有錄成功，再試一次。', 'warn')); }; rec.start(); g.say('⏺ 錄音中……說說你的名字！'); g.after(3000, () => { try { rec.stop(); } catch (e) { /* 忽略 */ } }); });
    const pl = med => () => { if (h) h.stop(20); if (me) h = A.play(me, { med }); }; g.q('#slOut').addEventListener('click', pl('air')); g.q('#slIn').addEventListener('click', pl('inside'));
    g.loop(() => { let p = '', mx = 0; if (an) { an.getByteTimeDomainData(D); for (let i = 0; i < 256; i++) { const v = (D[i * 3] - 128) / 128; mx = Math.max(mx, Math.abs(v)); p += `${i ? 'L' : 'M'}${(30 + i * 580 / 255).toFixed(1)} ${(150 - v * 125).toFixed(1)}`; } } else p = 'M30 150 H610'; g.q('#slS').innerHTML = `<rect width="640" height="360" fill="#1b2a33"/><path d="M30 150 H610" stroke="#37505d" stroke-width="2"/><path d="${p}" fill="none" stroke="${busy ? '#ff8a80' : '#69f0ae'}" stroke-width="4"/>${T(320, 330, 22, an ? (mx > .5 ? '聲音很大！線的高低差很大' : mx > .08 ? '聽到你的聲音了' : '說說話，或拍拍手') : '打開麥克風，看看自己聲音的樣子', { c: '#fff' })}<rect x="30" y="290" width="${(580 * Math.min(1, mx)).toFixed(0)}" height="12" rx="6" fill="${mx > .6 ? '#ff7043' : '#ffd54f'}"/>`; });
    g.say('要用麥克風。瀏覽器會問可不可以用，請按「允許」。');
  }

  // ════════════════════════════════════════════════════════════════════
  //  7. 暗房手電筒
  // ════════════════════════════════════════════════════════════════════
  const IT = [   // [名稱, 圖, x, y, 大小, 會自己發光的顏色]
    ['書', '📕', 90, 300, 58], ['貓', '🐱', 210, 312, 62], ['蠟燭', '🕯️', 330, 296, 62, '#ffb74d'], ['平板電腦', '', 470, 300, 60, '#81d4fa'], ['蘋果', '🍎', 575, 306, 52], ['時鐘', '', 120, 120, 60], ['螢火蟲', '', 300, 110, 30, '#c6ff00'], ['鏡子', '🪞', 440, 130, 74], ['帽子', '🧢', 565, 140, 56]
  ];
  const itSvg = (i, t) => { const [n, e, x, y, s] = i; if (n === '平板電腦') return `<rect x="${x - 46}" y="${y - 34}" width="92" height="66" rx="8" fill="#263238"/><rect x="${x - 38}" y="${y - 27}" width="76" height="52" fill="#81d4fa"/><circle cx="${x}" cy="${y - 2}" r="14" fill="#fff59d"/>`; if (n === '時鐘') return `<circle cx="${x}" cy="${y}" r="34" fill="#fff" stroke="#6d4c41" stroke-width="7"/><path d="M${x} ${y} V${y - 22} M${x} ${y} H${x + 15}" stroke="#333" stroke-width="5" stroke-linecap="round"/>`; if (n === '螢火蟲') { const px = x + Math.sin(t * .8) * 40, py = y + Math.sin(t * 1.7) * 18; return `<g transform="translate(${px} ${py})"><ellipse cx="0" cy="-8" rx="8" ry="11" fill="#4e342e"/><ellipse cx="0" cy="8" rx="9" ry="12" fill="#d4ff3a"/><path d="M-6 -8 q-20 -14 -22 2 M6 -8 q20 -14 22 2" fill="#cfd8dc" stroke="#90a4ae"/></g>`; } return `<text x="${x}" y="${y + s * .36}" font-size="${s}" text-anchor="middle">${e}</text>`; };
  function playDark(g) {
    let lamp = false, torch = true, x = 210, y = 300, t = 0; const own = { 蠟燭: 1, 平板電腦: 1, 螢火蟲: 1 }; open(g);
    g.layout('<svg id="slD" viewBox="0 0 640 400" style="cursor:none"></svg>', `<label class="lb-chk"><input type="checkbox" id="slLp"><span>💡 房間的電燈</span></label><label class="lb-chk"><input type="checkbox" id="slTo" checked><span>🔦 手電筒</span></label><h4>這些自己會發光</h4>${Object.keys(own).map(k => `<label class="lb-chk"><input type="checkbox" data-w="${k}" checked><span>${k}</span></label>`).join('')}<div class="lb-info" id="slI"></div>`);
    const info = () => { const n = Object.keys(own).filter(k => own[k]).length; g.q('#slI').innerHTML = lamp ? '有光照在東西上，<b>每一樣都看得見</b>。' : !torch && !n ? '<b>一點光都沒有，什麼都看不見！</b>' : `看得見東西有兩種原因：<br>① 它<b>自己會發光</b>（光源）<br>② 有<b>光照在它身上</b>`; };
    g.q('#slLp').addEventListener('change', e => { lamp = e.target.checked; g.snd('tap'); info(); }); g.q('#slTo').addEventListener('change', e => { torch = e.target.checked; g.snd('tap'); info(); }); g.qa('[data-w]').forEach(c => c.addEventListener('change', () => { own[c.dataset.w] = c.checked ? 1 : 0; info(); }));
    g.track(g.q('#slD'), p => { x = clamp(p.x, 0, 640); y = clamp(p.y, 0, 400); }); info();
    g.loop(dt => {
      t += dt; const all = IT.map(i => (i[5] && !own[i[0]] ? (i[0] === '蠟燭' ? `<rect x="${i[2] - 9}" y="${i[3] - 14}" width="18" height="42" fill="#fff8e1" stroke="#d7c9a0"/>` : i[0] === '平板電腦' ? `<rect x="${i[2] - 46}" y="${i[3] - 34}" width="92" height="66" rx="8" fill="#263238"/>` : '') : itSvg(i, t))).join(''), hm = Math.hypot(x - 440, y - 130) < 78 && torch;
      const holes = IT.filter(i => i[5] && own[i[0]]).map(i => { const px = i[0] === '螢火蟲' ? i[2] + Math.sin(t * .8) * 40 : i[2], py = i[0] === '螢火蟲' ? i[3] + 8 + Math.sin(t * 1.7) * 18 : i[3] - 6, r = { 蠟燭: 92 + Math.sin(t * 9) * 3, 平板電腦: 66, 螢火蟲: 26 }[i[0]]; return `<circle cx="${px}" cy="${py}" r="${r}" fill="url(#slG2)"/>`; }).join('');
      g.q('#slD').innerHTML = `<defs><radialGradient id="slG1"><stop offset="0" stop-color="#000"/><stop offset=".72" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><radialGradient id="slG2"><stop offset="0" stop-color="#000"/><stop offset=".45" stop-color="#222"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="slK1"><rect width="640" height="400" fill="#fff"/>${holes ? `<g style="mix-blend-mode:darken">${holes}</g>` : ''}${torch ? `<circle cx="${x}" cy="${y}" r="84" fill="url(#slG1)" style="mix-blend-mode:darken"/>` : ''}${hm ? '<path d="M440 130 L250 10 L330 -10Z" fill="#555" style="mix-blend-mode:darken"/>' : ''}</mask></defs>
        <rect width="640" height="400" fill="#ffe9c7"/><rect y="346" width="640" height="54" fill="#b98a5a"/><path d="M40 190 H610" stroke="#d9bd8f" stroke-width="10"/>${all}${lamp ? '' : '<rect width="640" height="400" fill="#05060d" mask="url(#slK1)"/>'}${torch ? `<g transform="translate(${x + 60} ${y + 74}) rotate(-52)"><rect x="-14" y="-10" width="70" height="26" rx="6" fill="#455a64"/><path d="M-14 -16 L-34 -24 V30 L-14 22Z" fill="#ffca28"/></g>` : ''}${hm ? T(440, 200, 17, '✨ 鏡子把光反射出去了', { c: '#fff', h: '#000' }) : ''}`;
    });
    g.say('🔦 移動手電筒，找找看房間裡有哪 9 樣東西。再把手電筒關掉，還看得到什麼？');
  }

  // ════════════════════════════════════════════════════════════════════
  //  8. 影子劇場
  // ════════════════════════════════════════════════════════════════════
  const SHP = { cat: '<path d="M-30 50 Q-44 6 -24 -14 L-28 -50 L-8 -32 H12 L30 -50 L28 -14 Q46 6 32 50Z"/>', ball: '<circle r="46"/>', bird: '<path d="M-50 10 Q-30 -30 -6 -8 Q0 -50 36 -46 Q14 -30 18 -10 Q40 -12 50 4 Q30 6 22 22 Q0 46 -24 26 Q-40 26 -50 10Z"/>', tree: '<path d="M-8 50 V14 H-40 L-14 -14 H-30 L0 -50 L30 -14 H14 L40 14 H8 V50Z"/>', star: '<path d="M0 -50 L13 -16 L49 -15 L20 7 L31 42 L0 21 L-31 42 L-20 7 L-49 -15 L-13 -16Z"/>' };
  const MAT = { card: ['📦 厚紙板', .86, '#8d6e63', '光穿不過去，影子又黑又清楚。'], wax: ['📄 描圖紙', .36, '#eceff1', '光只穿過一部分，影子淡淡的。'], glass: ['🪟 透明片', .08, '#e1f5fe', '光幾乎都穿過去了，影子很淡、快看不見。'] };
  const SW = 560, shScale = (xl, xo) => (SW - xl) / Math.max(20, xo - xl);
  function shadowSvg(o) {   // o：xl 光源、xo 物體、shape、mat、on、goal
    const s = shScale(o.xl, o.xo), h = 26, H = h * s, y = 150, op = MAT[o.mat][1]; const wall = (cx, cy, k, extra) => `<g transform="translate(${cx} ${cy}) scale(${k})" ${extra}>${SHP[o.shape]}</g>`;
    return `<rect width="640" height="470" fill="#2b2f45"/><rect y="290" width="640" height="180" fill="#23263a"/>${o.on ? `<path d="M${o.xl} ${y} L${SW} ${y - 126} V${y + 126}Z" fill="#fff3b0" opacity=".32"/><path d="M${o.xo} ${y - h} L${SW} ${y - H} V${y + H} L${o.xo} ${y + h}Z" fill="#14162a" opacity="${op * .8}"/><path d="M${o.xl} ${y} L${SW} ${y - H} M${o.xl} ${y} L${SW} ${y + H}" stroke="#ffd54f" stroke-width="2.5" stroke-dasharray="8 6"/>` : ''}
      <rect x="${SW}" y="16" width="14" height="272" fill="#eceff1"/>${T(SW - 6, 34, 16, '螢幕', { a: 'end', c: '#cfd8dc' })}<g transform="translate(${o.xl} ${y})"><rect x="-62" y="-13" width="50" height="26" rx="6" fill="#546e7a"/><path d="M-12 -16 L6 -24 V24 L-12 16Z" fill="#ffca28"/></g>${T(o.xl - 24, y + 44, 15, '光源', { c: '#ffe082' })}
      <g transform="translate(${o.xo} ${y}) scale(${h / 50})" fill="${MAT[o.mat][2]}" stroke="#fff" stroke-width="4">${SHP[o.shape]}</g><path d="M${o.xo} ${y + 28} V244" stroke="#8d6e63" stroke-width="5"/>${T(o.xo, 262, 15, '東西', { c: '#ffe0b2' })}<path d="M40 276 H${SW}" stroke="#5a6080" stroke-width="4"/>
      <g transform="translate(320 380)"><rect x="-190" y="-84" width="380" height="168" rx="10" fill="${o.on ? '#fff8dc' : '#4a4f66'}"/><clipPath id="slC"><rect x="-190" y="-84" width="380" height="168" rx="10"/></clipPath><g clip-path="url(#slC)">${o.goal ? wall(0, 0, o.goal * .5, 'fill="none" stroke="#e53935" stroke-width="' + (6 / (o.goal * .5) / 2) + '" stroke-dasharray="7 5"') : ''}${o.on ? wall(0, 0, s * .5, `fill="#1c1e2e" opacity="${op}"`) : ''}</g></g>${T(84, 380, 17, '從正面看', { c: '#cfd8dc' })}${T(84, 402, 17, '螢幕上', { c: '#cfd8dc' })}`;
  }
  const dragSh = (g, svg, o, draw) => { let w = null; g.track(svg, (p, s) => { if (s === 'down') w = p.y > 292 ? null : Math.abs(p.x - o.xl + 20) < Math.abs(p.x - o.xo) ? 'l' : 'o'; if ((s === 'down' || s === 'move') && w) { if (w === 'l') o.xl = clamp(p.x + 10, 70, o.xo - 45); else o.xo = clamp(p.x, o.xl + 45, 535); draw(s); } if (s === 'up') { w = null; draw('up'); } }); };
  function playShadow(g) {
    const o = { xl: 110, xo: 330, shape: 'cat', mat: 'card', on: true }; open(g);
    g.layout('<svg id="slH" viewBox="0 0 640 470"></svg>', `<label class="lb-chk"><input type="checkbox" id="slOn" checked><span>🔦 開燈</span></label><h4>放什麼東西？</h4>${btns('p', [['cat', '🐱'], ['bird', '🐦'], ['ball', '⚽'], ['tree', '🌲'], ['star', '⭐']], 'cat')}<h4>用什麼做的？</h4>${btns('m', Object.keys(MAT).map(k => [k, MAT[k][0]]), 'card')}<div class="lb-info" id="slI"></div>`);
    const draw = () => { g.q('#slH').innerHTML = shadowSvg(o); g.q('#slI').innerHTML = `影子是東西的 <b>${shScale(o.xl, o.xo).toFixed(1)} 倍</b>大<br>${MAT[o.mat][3]}`; };
    dragSh(g, g.q('#slH'), o, draw); g.q('#slOn').addEventListener('change', e => { o.on = e.target.checked; draw(); }); pick1(g, 'p', v => { o.shape = v; draw(); }); pick1(g, 'm', v => { o.mat = v; draw(); });
    draw(); g.say('👆 左右拖動「光源」和「東西」。影子什麼時候變大？什麼時候變小？');
  }

  // ════════════════════════════════════════════════════════════════════
  //  9. 鏡子反射台
  // ════════════════════════════════════════════════════════════════════
  const MX = 320, MY = 78;
  const SUR = { mirror: ['🪞 鏡子', '#b3e5fc', '光照到平平亮亮的鏡面，會<b>朝同一個方向</b>反射出去。'], foil: ['🥡 揉皺的鋁箔', '#cfd8dc', '表面皺皺的，光被反射到<b>很多方向</b>，所以亮亮的卻照不出清楚的影像。'], paper: ['📄 白紙', '#fafafa', '紙的表面看起來平，其實很粗糙，光<b>散向四面八方</b>。看不到集中的光點，但因此從哪裡都看得到這張紙。'] };
  // 光從 (lx,ly) 射向鏡心；mir＝鏡子轉的角度（0＝鏡面朝正下方）。回傳反射方向（單位向量）
  function refl(lx, ly, mir) { const d = Math.hypot(MX - lx, MY - ly), dx = (MX - lx) / d, dy = (MY - ly) / d, nx = Math.sin(rad(mir)), ny = Math.cos(rad(mir)), k = dx * nx + dy * ny; if (k >= -.02) return null; return [dx - 2 * k * nx, dy - 2 * k * ny]; }
  function hitEdge(r) { const ts = []; if (r[0] > .001) ts.push((632 - MX) / r[0]); if (r[0] < -.001) ts.push((8 - MX) / r[0]); if (r[1] > .001) ts.push((392 - MY) / r[1]); if (r[1] < -.001) ts.push((8 - MY) / r[1]); const t = Math.min(...ts.filter(x => x > 0)); return [MX + r[0] * t, MY + r[1] * t]; }
  function mirSvg(o) {   // o：lx, mir, on, smoke, sur, box（目標 x）, ang, guess
    const r = refl(o.lx, 372, o.mir), beam = (x1, y1, x2, y2, op, w) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#ff1744" stroke-width="${w || 5}" opacity="${op}"/>`; let s = `<rect width="640" height="400" fill="#f5f2ea"/>${o.smoke ? '<rect width="640" height="400" fill="#cfd8dc" opacity=".55"/>' : ''}`;
    (o.box || []).forEach((b, i) => { s += `<rect x="${b - 26}" y="368" width="52" height="28" rx="6" fill="${o.lit === i ? '#ffeb3b' : '#fff'}" stroke="#5d4037" stroke-width="4"/>${T(b, 389, 18, o.lab ? o.lab[i] : '①②③④'[i])}`; });
    if (o.ang) s += `<path d="M${MX} ${MY} l${Math.sin(rad(o.mir)) * 190} ${Math.cos(rad(o.mir)) * 190}" stroke="#5c6bc0" stroke-width="3" stroke-dasharray="9 7"/>`;
    if (o.on) { const op = o.smoke ? .95 : .08; s += beam(o.lx, 372, MX, MY, op); if (r) { const n = o.sur === 'mirror' ? [0] : o.sur === 'foil' ? [-46, -29, -13, 4, 17, 34, 52] : [-70, -58, -46, -34, -22, -10, 2, 14, 26, 38, 50, 62, 74]; n.forEach(a => { const nb = Math.atan2(Math.sin(rad(o.mir)), Math.cos(rad(o.mir))), base = o.sur === 'paper' ? nb : Math.atan2(r[0], r[1]), q = base + rad(a), v = [Math.sin(q), Math.cos(q)]; if (v[0] * Math.sin(nb) + v[1] * Math.cos(nb) < .08) return; const e = hitEdge(v); s += beam(MX, MY, e[0], e[1], o.sur === 'mirror' ? op : o.sur === 'foil' ? op * .45 : op * .2, o.sur === 'mirror' ? 5 : 4); if (o.sur !== 'paper') s += `<circle cx="${e[0]}" cy="${e[1]}" r="${o.sur === 'mirror' ? 9 : 5}" fill="#ff1744" opacity="${o.sur === 'mirror' ? 1 : .5}"/>`; }); if (o.sur === 'paper') s += `<circle cx="${MX}" cy="${MY}" r="12" fill="#ff1744" opacity=".5"/>`; } }
    s += `<g transform="rotate(${-o.mir} ${MX} ${MY})"><rect x="${MX - 84}" y="${MY - 20}" width="168" height="16" fill="#8d6e63"/>${o.sur === 'foil' ? `<path d="M${MX - 84} ${MY - 4} ${Array.from({ length: 14 }, (_, i) => `l6 ${i % 2 ? -7 : 7} l6 ${i % 3 ? 4 : -4}`).join(' ')}" fill="none" stroke="#90a4ae" stroke-width="7"/>` : `<rect x="${MX - 84}" y="${MY - 7}" width="168" height="9" fill="${SUR[o.sur][1]}" stroke="#78909c" stroke-width="2"/>`}</g><circle cx="${MX}" cy="${MY - 12}" r="7" fill="#ffb300" stroke="#5d4037" stroke-width="3"/>`;
    const a = Math.atan2(MX - o.lx, 372 - MY) * 180 / Math.PI; s += `<g transform="translate(${o.lx} 372) rotate(${a})"><rect x="-10" y="-14" width="20" height="50" rx="6" fill="#c62828" stroke="#6d1414" stroke-width="3"/><rect x="-6" y="-22" width="12" height="10" fill="#424242"/></g>`; return s;
  }
  function playMirror(g) {
    const o = { lx: 150, mir: 0, on: true, smoke: true, sur: 'mirror', ang: false }; open(g);
    g.layout('<svg id="slN" viewBox="0 0 640 400"></svg>', `<label class="lb-chk"><input type="checkbox" id="slOn" checked><span>🔴 打開雷射筆</span></label><label class="lb-chk"><input type="checkbox" id="slSm" checked><span>💨 放煙，看得到光走的路</span></label>${range('slA', '轉動鏡子', -35, 35, 1, 0)}<h4>換一種表面</h4>${btns('u', Object.keys(SUR).map(k => [k, SUR[k][0]]), 'mirror')}<label class="lb-chk"><input type="checkbox" id="slAg"><span>📐 畫出和鏡面垂直的線</span></label><div class="lb-info" id="slI"></div><p class="lk-note">⚠️ 真的雷射筆絕對不可以照眼睛！</p>`);
    const draw = () => { g.q('#slN').innerHTML = mirSvg(o); g.q('#slAV').textContent = o.mir + '°'; g.q('#slI').innerHTML = (o.smoke || !o.on ? '' : '沒有煙的時候，只看到牆上的光點，看不到中間的路。<br>') + SUR[o.sur][2] + (o.ang ? '<br>虛線兩邊的角度<b>一樣大</b>！' : ''); };
    g.q('#slOn').addEventListener('change', e => { o.on = e.target.checked; draw(); }); g.q('#slSm').addEventListener('change', e => { o.smoke = e.target.checked; draw(); }); g.q('#slAg').addEventListener('change', e => { o.ang = e.target.checked; draw(); }); g.q('#slA').addEventListener('input', e => { o.mir = +e.target.value; draw(); }); pick1(g, 'u', v => { o.sur = v; draw(); });
    g.track(g.q('#slN'), (p, s) => { if (s === 'down' || s === 'move') { o.lx = clamp(p.x, 40, 600); if (Math.abs(o.lx - MX) < 1) o.lx = MX + 1; draw(); } }); draw(); g.say('👆 左右拖動雷射筆，再轉動鏡子，看看光會跑到哪裡。');
  }

  // ════════════════════════════════════════════════════════════════════
  //  10. 萬花筒
  // ════════════════════════════════════════════════════════════════════
  const KA = [180, 90, 60, 45, 36, 30], imgs = a => 360 / a - 1;
  function kalDraw(c, a, ink, obj) {   // 兩面鏡子的夾角 a：一格真的、一格鏡像，輪流排一圈
    const x = c.getContext('2d'), W2 = c.width, R = W2 / 2, n = Math.round(360 / a); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fdf6ff'; x.fillRect(0, 0, W2, W2);
    for (let i = 0; i < n; i++) {
      x.save(); x.translate(R, R); x.rotate(rad(90) - rad(a) / 2 + rad(a) * i); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * .97, 0, rad(a)); x.closePath(); x.fillStyle = i ? (i % 2 ? '#ece3f7' : '#f7f0fd') : '#fffde7'; x.fill(); x.clip(); x.rotate(rad(a) / 2); if (i % 2) x.scale(1, -1); if (i) x.globalAlpha = .88;
      if (obj) { x.save(); x.translate(R * .62, 0); x.rotate(-Math.PI / 2 * 1); x.font = `900 ${Math.min(R * .3, R * .62 * 2 * Math.tan(rad(Math.min(a, 90)) / 2) * .72)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(obj, 0, 0); x.restore(); }
      ink.forEach(s => { x.strokeStyle = s.c; x.lineWidth = R * .035; x.lineCap = x.lineJoin = 'round'; x.beginPath(); s.p.forEach((q, k) => (k ? x.lineTo(q[0] * R, q[1] * R) : x.moveTo(q[0] * R, q[1] * R))); if (s.p.length === 1) x.lineTo(s.p[0][0] * R + .1, s.p[0][1] * R); x.stroke(); }); x.restore();
    }
    x.save(); x.translate(R, R); x.strokeStyle = '#5e35b1'; x.lineWidth = R * .028; [-1, 1].forEach(k => { x.beginPath(); x.moveTo(0, 0); const q = rad(90) + k * rad(a) / 2; x.lineTo(Math.cos(q) * R * .97, Math.sin(q) * R * .97); x.stroke(); }); x.restore();
  }
  function kalPt(p, c, a) { const R = c.width / 2, dx = p.x - R, dy = p.y - R; let th = Math.atan2(dy, dx) - rad(90), r = Math.hypot(dx, dy) / R; if (r > .96) return null; let k = Math.round(th / rad(a)); th -= k * rad(a); if (k % 2) th = -th; return [Math.cos(th) * r, Math.sin(th) * r]; }   // 畫在哪一格都折回真的那一格
  function playKal(g) {
    let a = 60, ink = [], obj = '🌸', col = '#e53935', cur = null; open(g);
    g.layout('<canvas id="slC" class="lk-cv" width="640" height="640" style="max-width:560px"></canvas>', `${range('slA', '兩面鏡子張開幾度', 0, 5, 1, 2)}<h4>放在鏡子中間</h4>${btns('b', [['🌸', '🌸'], ['🐶', '🐶'], ['🧸', '🧸'], ['', '不放']], '🌸')}<h4>在上面畫畫</h4>${btns('c', [['#e53935', '🔴 紅'], ['#1e88e5', '🔵 藍'], ['#43a047', '🟢 綠'], ['#fb8c00', '🟠 橘']], '#e53935')}<div class="lk-btns"><button class="lk-b" id="slX">🧽 擦掉</button></div><div class="lb-info" id="slI"></div>`);
    const c = g.q('#slC'), draw = () => { kalDraw(c, a, ink, obj); g.q('#slAV').textContent = a + '°'; g.q('#slI').innerHTML = `下面黃色那一格是<b>真的</b>，其他都是<b>鏡子裡的影像</b>。<br>影像有 <b>${imgs(a)}</b> 個${a === 180 ? '（兩面鏡子排成一直線，就像一面鏡子）' : ''}`; };
    g.q('#slA').addEventListener('input', e => { a = KA[+e.target.value]; draw(); }); pick1(g, 'b', v => { obj = v; draw(); }); pick1(g, 'c', v => { col = v; }); g.q('#slX').addEventListener('click', () => { ink = []; g.snd('tap'); draw(); });
    g.track(c, (p, s) => { if (s === 'down') { const q = kalPt(p, c, a); if (q) { cur = { c: col, p: [q] }; ink.push(cur); } } else if (s === 'move' && cur) { const q = kalPt(p, c, a), l = cur.p[cur.p.length - 1]; if (q) { if (Math.hypot(q[0] - l[0], q[1] - l[1]) > .25) { cur = { c: col, p: [q] }; ink.push(cur); } else cur.p.push(q); } } else if (s === 'up') cur = null; if (s !== 'hover') draw(); });
    draw(); g.say('把兩面鏡子越靠越近，影像會變多還是變少？也可以用手指在上面畫圖案！');
  }

  // ════════════════════════════════════════════════════════════════════
  //  11. 神奇遙控器
  // ════════════════════════════════════════════════════════════════════
  const RM = { aim: ['🎯 對準電視', 1, '紅外線直直走到電視的接收器，成功！'], away: ['↩️ 對著天花板', 0, '沒有對準接收器，電視收不到。'], wall: ['🧱 對著白牆壁', 1, '紅外線碰到牆壁反射，有一部分反彈到電視，也成功了！'], book: ['📕 中間放一本書', 0, '紅外線是直直走的，被書擋住了。'], glass: ['🪟 中間放透明玻璃', 1, '紅外線可以穿過透明玻璃，成功！'] };
  function playRemote(g) {
    let m = 'aim', on = false, k = -1, cam = false, t = 0; open(g, ['chime']);
    g.layout('<svg id="slE" viewBox="0 0 640 400"></svg>', `<h4>先猜猜看，再按按看</h4>${btns('m', Object.keys(RM).map(x => [x, RM[x][0]]), m)}<div class="lk-btns"><button class="lk-b on" id="slGo">🔘 按下遙控器</button></div><label class="lb-chk"><input type="checkbox" id="slCa"><span>📱 用手機的相機看</span></label><div class="lb-info" id="slI">遙控器前面有一顆小燈，會發出<b>紅外線</b>。紅外線也是一種光，只是人的眼睛<b>看不見</b>。</div>`);
    pick1(g, 'm', v => { m = v; k = -1; g.say('猜猜看：這樣按，電視會有反應嗎？'); }); g.q('#slCa').addEventListener('change', e => { cam = e.target.checked; g.say(cam ? '📱 有些手機的相機看得到紅外線，拍起來是紫白色的亮點！' : ''); }); g.q('#slGo').addEventListener('click', () => { k = 0; g.snd('tap'); });
    const path = { aim: [[190, 270], [500, 190]], glass: [[190, 270], [500, 190]], book: [[190, 270], [345, 230]], away: [[190, 270], [330, 20]], wall: [[190, 270], [400, 390], [512, 200]] };
    g.loop(dt => {
      t += dt; if (k >= 0 && k < 1) { k = Math.min(1, k + dt * 1.4); if (k >= 1) { if (RM[m][1]) { on = !on; A.play('chime', { rate: on ? 1.5 : .9, g: .6 }); } g.q('#slI').innerHTML = RM[m][2]; g.say(RM[m][1] ? `📺 電視${on ? '打開' : '關掉'}了！` : '📺 電視沒有反應。', RM[m][1] ? 'good' : 'warn'); g.after(900, () => { k = -1; }); } }
      const P = path[m], L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); tot += d; } let left = tot * Math.max(0, k), d = `M${P[0]}`; for (let i = 0; i < L.length && left > 0; i++) { const q = Math.min(1, left / L[i]); d += ` L${P[i][0] + (P[i + 1][0] - P[i][0]) * q} ${P[i][1] + (P[i + 1][1] - P[i][1]) * q}`; left -= L[i]; }
      g.q('#slE').innerHTML = `<rect width="640" height="400" fill="#fdf1e3"/><rect y="352" width="640" height="48" fill="#c9a27a"/>${m === 'wall' ? '<rect x="330" y="384" width="140" height="16" fill="#fff" stroke="#90a4ae" stroke-width="3"/>' + T(400, 374, 14, '白色牆壁（從上面看）') : ''}<rect x="500" y="110" width="26" height="190" rx="6" fill="#263238"/><rect x="526" y="100" width="96" height="210" rx="8" fill="${on ? '#4fc3f7' : '#37474f'}" stroke="#212121" stroke-width="6"/>${on ? `<circle cx="574" cy="${190 + Math.sin(t * 4) * 20}" r="24" fill="#ffeb3b"/>${T(574, 280, 22, '🎵')}` : ''}<circle cx="506" cy="192" r="8" fill="${on ? '#69f0ae' : '#d50000'}"/>
        <g transform="translate(110 270)"><circle cx="-20" cy="-78" r="46" fill="#ffd9b3" stroke="#b9794c" stroke-width="4"/><path d="M-66 -82 A46 46 0 0 1 26 -86 Q-14 -112 -66 -82" fill="#4e342e"/><circle cx="-6" cy="-78" r="5"/><path d="M-10 -58 q10 6 18 -2" stroke="#8e2f2f" stroke-width="4" fill="none"/><path d="M-64 80 Q-62 -26 -20 -28 Q22 -26 24 80Z" fill="#ab47bc"/><path d="M-6 -10 L56 2" stroke="#ab47bc" stroke-width="24" stroke-linecap="round"/><g transform="rotate(${m === 'away' ? -56 : m === 'wall' ? 26 : -12} 62 2)"><rect x="40" y="-13" width="50" height="24" rx="6" fill="#263238"/><circle cx="54" cy="-1" r="4" fill="#e53935"/><circle cx="66" cy="-1" r="3" fill="#90a4ae"/><circle cx="91" cy="-1" r="${k >= 0 && cam ? 9 : 4}" fill="${k >= 0 && cam ? '#e1bee7' : '#546e7a'}"/></g></g>${m === 'book' ? '<rect x="345" y="150" width="26" height="150" rx="4" fill="#c62828" stroke="#6d1414" stroke-width="4"/>' : m === 'glass' ? '<rect x="345" y="140" width="14" height="170" fill="#b3e5fc" opacity=".7" stroke="#78a8bf" stroke-width="3"/>' : ''}${k >= 0 ? `<path d="${d}" fill="none" stroke="${cam ? '#ba68c8' : '#ff8a80'}" stroke-width="6" stroke-dasharray="4 11" stroke-linecap="round"/>` : ''}${k >= 0 ? T(320, 40, 17, '（虛線是畫出來的，真的紅外線看不見）', { c: '#8d6e63' }) : ''}`;
    });
    g.say('猜猜看：這樣按，電視會有反應嗎？');
  }

  // ════════════════════════════════════════════════════════════════════
  //  12. 聲光小筆記
  // ════════════════════════════════════════════════════════════════════
  const NOTE = [['🥁', '聲音怎麼來', '東西<b>振動</b>，就會發出聲音。停止振動，聲音就停了。', 'drum'], ['💪', '聲音的大小', '越用力 → 振動越大 → 聲音越大。', 'string'], ['🌬️', '聲音怎麼傳', '聲音可以透過<b>空氣（氣體）、水（液體）、木頭（固體）</b>傳播。沒有東西可以傳，就聽不到。', 'door'], ['🕯️', '為什麼看得見', '東西<b>自己會發光</b>，或是<b>有光照到它</b>，我們才看得見。自己會發光的叫做<b>光源</b>。'], ['📏', '光怎麼走', '光走<b>直線</b>。'], ['👤', '影子', '光被東西擋住，在<b>另一邊</b>形成影子。東西離光源越近，影子越大。'], ['🪞', '反射', '光照到鏡子會<b>改變方向</b>，反射後還是走直線。鏡子轉動，反射的方向也跟著變。'], ['🚦', '用在生活裡', '聲音和光可以用來<b>警告、指示、裝飾、娛樂</b>。', 'amb']];
  function playNote(g) { open(g, ['drum', 'string', 'door']); g.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px">${NOTE.map((n, i) => `<div class="lb-info" style="margin:0;border:2px solid #b2dfdb;font-size:1.05rem"><span style="font-size:2rem">${n[0]}</span> <b style="font-size:1.2rem;color:#0b6e61">${i + 1}. ${n[1]}</b><br>${n[2]}${n[3] ? `<div class="lk-btns"><button class="lk-b" data-s="${n[3]}">▶ 聽聽看</button></div>` : ''}</div>`).join('')}</div>`; g.qa('[data-s]').forEach(b => b.addEventListener('click', () => { A.stopAll(); A.play(b.dataset.s, { g: .8 }); })); }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  // slV 振動偵探：點出正在振動的地方，最後按住三角鐵讓它停
  const VQ = [
    { id: 'drum', s: 'drum', q: '敲鼓的時候，是哪裡振動發出聲音？', sp: [[300, 190, '鼓面', 1], [300, 300, '鼓身的線', 0], [470, 120, '鼓棒', 0]], ex: '<path d="M520 60 L400 170" stroke="#8d5a2b" stroke-width="12" stroke-linecap="round"/><circle cx="396" cy="174" r="11" fill="#8d5a2b"/>' },
    { id: 'string', s: 'string', q: '撥一下，是哪裡振動發出聲音？', sp: [[400, 220, '弦', 1], [545, 220, '琴頭', 0], [100, 300, '琴身的邊邊', 0]] },
    { id: 'aa', s: 'aa', q: '說「啊——」的時候，是哪裡先振動？', sp: [[300, 276, '喉嚨裡的聲帶', 1], [212, 170, '耳朵', 0], [300, 90, '頭髮', 0]] },
    { id: 'cricket', s: 'cricket', q: '雄蟋蟀唱歌，是哪裡振動？', sp: [[330, 178, '互相摩擦的翅膀', 1], [140, 120, '觸角', 0], [420, 316, '後腳', 0]] },
    { id: 'chime', s: 'chime', q: '敲音叉以後，是哪裡振動？', sp: [[330, 200, '兩根叉子', 1], [300, 340, '水杯', 0]] }
  ];
  const cricket = (v, t) => { const a = wob(t, 50) * v * 9; return `<path d="M176 208 Q120 150 96 90 M184 200 Q150 130 170 70" stroke="#3e2723" stroke-width="5" fill="none"/><path d="M360 250 L430 170 L462 330 M300 262 L280 330 M250 258 L220 326" stroke="#4e342e" stroke-width="12" fill="none" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="310" cy="236" rx="120" ry="38" fill="#5d4037"/><circle cx="192" cy="226" r="36" fill="#4e342e"/><circle cx="180" cy="218" r="7" fill="#fff"/><g transform="rotate(${-14 + a} 240 210)"><path d="M236 208 Q330 130 420 190 Q340 224 236 208Z" fill="#a1887f" stroke="#5d4037" stroke-width="4" opacity=".92"/></g><g transform="rotate(${-26 - a} 240 210)"><path d="M236 208 Q330 130 410 186 Q340 218 236 208Z" fill="#d7ccc8" stroke="#5d4037" stroke-width="4" opacity=".85"/></g>`; };
  function taskV(g) {
    const list = shuffle(VQ), vis = slow(); let i = 0, h = null, t = 0, lock = false; open(g, ['drum', 'string', 'cricket', 'chime', 'tri']);
    const draw = (q, v) => (q.id === 'cricket' ? cricket(v, t) : OBJ[q.id].d(v, t)) + (q.ex || '');
    const hold = () => {
      g.body.innerHTML = '<div class="lb-stage" style="max-width:720px;margin:auto"><svg id="slB" viewBox="0 0 600 380"></svg></div><div class="lb-row"><button class="btn btn-orange" id="slHit">🔔 敲三角鐵</button><button class="btn btn-soft" id="slHd">✋ 用手握住</button></div>'; let held = false, ok = false; g.say('最後一步：先敲三角鐵，趁它還在響，馬上<b>用手握住</b>！'); h = null;
      g.q('#slHit').addEventListener('click', () => { if (h) h.stop(20); held = false; h = A.play('tri'); h.at = Date.now(); }); g.q('#slHd').addEventListener('click', () => { if (ok) return; if (!h || Date.now() - h.at > 2600) { g.say('要趁它還在響的時候握住喔！再敲一次。', 'warn'); return; } h.stop(60); held = ok = true; g.good('握住以後不能振動，聲音馬上就停了！'); g.after(1500, () => g.finish(starsBy(g.misses, 0, 2))); });
      g.loop(dt => { t += dt; g.q('#slB').innerHTML = `<rect width="600" height="380" fill="#fffaf0"/>${OBJ.tri.d(vis(h, dt), t)}${held ? `<g transform="translate(300 240) scale(1.4)">${hands}</g>` : ''}`; });
    };
    const next = () => {
      if (i >= list.length) { hold(); return; } const q = list[i]; lock = false;
      g.body.innerHTML = `<div class="lk-prog">第 ${i + 1}／${list.length + 1} 個</div><div class="lb-stage" style="max-width:720px;margin:auto"><svg id="slB" viewBox="0 0 600 380"></svg></div><div class="lb-row"><button class="btn btn-soft" id="slAg">▶ 再聽一次</button></div>`; g.say(q.q + ' 點一點圖上的圈圈。'); const go = () => { if (h) h.stop(20); h = A.play(q.s); }; go(); A.load(q.s).then(() => { if (!g.dead && list[i] === q && h && !h.b) go(); }); g.q('#slAg').addEventListener('click', go);
      const mark = q.sp.map((s, k) => `<g data-hit="${k}"><circle cx="${s[0]}" cy="${s[1]}" r="27" fill="#fff" fill-opacity=".72" stroke="#0f9d8a" stroke-width="6"/>${T(s[0], s[1] + 9, 26, '①②③'[k], { c: '#0b6e61' })}</g>`).join('');
      g.on(g.q('#slB'), 'click', '[data-hit]', e => { if (lock) return; const s = q.sp[+e.dataset.hit]; if (s[3]) { lock = true; go(); g.good(`對！是<b>${s[2]}</b>在振動。`); i++; g.after(1900, next); } else g.miss(`「${s[2]}」不是發出聲音的地方，再看看哪裡抖得最厲害！`); });
      g.q('#slB').innerHTML = '<g id="slB1"></g><g>' + mark + '</g>'; g.loop(dt => { t += dt; const e = g.q('#slB1'); if (e) e.innerHTML = `<rect width="600" height="380" fill="#fffaf0"/>${draw(q, vis(h, dt))}`; });
    };
    next();
  }
  // slE 耳朵大考驗
  const EQ = [['dog', '🐶 小狗'], ['rooster', '🐓 公雞'], ['cat', '🐱 小貓'], ['cricket', '🦗 蟋蟀'], ['bird', '🐦 小鳥'], ['thunder', '⛈️ 打雷'], ['firework', '🎆 煙火'], ['police', '🚓 警車'], ['horn', '🚗 汽車喇叭'], ['clock', '⏰ 老式鬧鐘'], ['tick', '🕰️ 時鐘滴答'], ['baby', '👶 小嬰兒'], ['laugh', '😆 小朋友笑'], ['rain', '🌧️ 下雨'], ['drop', '💧 滴水'], ['motor', '🏍️ 摩托車'], ['drum', '🥁 鼓'], ['tri', '🔺 三角鐵'], ['gong', '🟡 銅鑼'], ['whistle', '📯 哨子'], ['door', '🚪 敲門'], ['clap', '👏 拍手']];
  const EN = { cricket: ['bird'], clock: ['tri'], firework: ['drum', 'thunder', 'door'], thunder: ['firework', 'drum', 'rain'], drum: ['door', 'firework', 'thunder'], door: ['drum', 'firework'], tick: ['drop', 'clap'], drop: ['tick', 'clap'], clap: ['tick', 'drop', 'door'], tri: ['clock'], bird: ['cricket', 'whistle'], whistle: ['bird'], rain: ['thunder', 'motor'], motor: ['rain'], gong: ['drum'] };   // 太像的不要一起出現
  function taskE(g) {
    const qs = shuffle(EQ).slice(0, 8); open(g, qs.map(q => q[0])); let i = 0, right = 0; g.body.innerHTML = '<div id="slQ"></div>';
    const next = () => { if (i >= qs.length) { if (right >= 5) g.finish(right >= 8 ? 3 : right >= 6 ? 2 : 1); else { g.body.innerHTML = `<div class="lb-result"><div class="lb-big">猜對 ${right}／8 個</div><p>猜對 5 個才過關，戴上耳機或把聲音開大一點，再聽一次！</p></div>`; } return; }
      const q = qs[i], ot = shuffle(EQ.filter(x => x[0] !== q[0] && !(EN[q[0]] || []).includes(x[0]))).slice(0, 3); let h = null; const go = () => { if (h) h.stop(20); h = A.play(q[0]); };
      g.ask({ q: `🎧 這是什麼聲音？<div class="lk-btns" style="justify-content:center"><button class="lk-b" id="slPl" style="flex:0 1 220px;font-size:1.3rem">▶ 再聽一次</button></div>`, ch: [q[1]].concat(ot.map(x => x[1])), why: `答對了，是${q[1]}！` }, ok => { if (h) h.stop(20); if (ok) right++; i++; next(); }, { el: g.q('#slQ'), head: `第 ${i + 1}／8 個`, once: true }); g.q('#slPl').addEventListener('click', go); A.load(q[0]).then(() => { if (!g.dead && qs[i] === q) go(); });
    }; next();
  }
  // slD 大小聲實驗員（公平實驗）
  function taskD(g) {
    open(g); const rec = {};
    g.ask({ q: '小狗想知道：<b>「用的力不同，聲音的大小會不會不同？」</b><br>兩次實驗，哪一個要<b>不一樣</b>？', ch: ['拉橡皮筋的長度', '用不同的橡皮筋', '在不同的教室做'], why: '拉得長，用的力就大。其他的都要一樣，才是公平的實驗！', bad: [, '換了橡皮筋，就不知道是力還是橡皮筋造成的。', '教室不一樣，吵不吵也不一樣，就不公平了。'] }, () => {
      g.layout('<svg id="slP" viewBox="0 0 600 430"></svg>', '<h4>📋 實驗紀錄</h4><div class="lb-info" id="slR"></div>'); const tab = () => { g.q('#slR').innerHTML = `<table style="width:100%;text-align:center"><tr><th>拉的長度</th><th>結果</th></tr><tr><td>1 公分</td><td>${rec[1] ? '✅' : '還沒做'}</td></tr><tr><td>4 公分</td><td>${rec[4] ? '✅' : '還沒做'}</td></tr></table>`; }; tab(); g.say('按住橡皮筋，拉到 <b>1 公分</b>的地方放手；再做一次 <b>4 公分</b>。');
      let gone = false; puller(g, g.q('#slP'), { onShot: v => { const k = Math.abs(v - 1) <= .45 ? 1 : Math.abs(v - 4) <= .45 ? 4 : 0; if (!k) { g.say(`這次拉了 ${v} 公分。要拉到 1 公分或 4 公分附近喔！`, 'warn'); return; } rec[k] = 1; tab(); g.good(`記下來了：拉 ${k} 公分。`); if (rec[1] && rec[4] && !gone) { gone = true; g.after(1500, () => g.next('做好了，來看結果 ▶', fin)); } } });
    });
    const fin = () => g.asks([{ q: '拉 4 公分和拉 1 公分比起來，橡皮筋的振動？', ch: ['4 公分的振動比較大', '1 公分的振動比較大', '兩個一樣大'], why: '拉得越長，放手後晃得越厲害。' }, { q: '聲音呢？', ch: ['4 公分的聲音比較大', '1 公分的聲音比較大', '兩個一樣大'], why: '振動大，聲音就大。' }, { q: '這個實驗告訴我們什麼？', ch: ['用的力越大，振動越大，聲音越大', '橡皮筋越舊，聲音越大', '聲音大小和振動沒有關係'], why: '力 → 振動 → 聲音，三個一起變大。' }], () => g.finish(starsBy(g.misses, 0, 2)));
  }
  // slO 大小聲排排站（分貝：美國疾病管制與預防中心 CDC 的參考值，離得遠近不同會差很多）
  const DB = [['tick', '🕰️ 手錶滴答', 20, .06], ['wh', '🤫 說悄悄話', 30, .1], ['aa', '🗣️ 平常說話', 60, .3], ['wash', '🧺 洗衣機', 70, .42], ['motor', '🏍️ 摩托車', 95, .75], ['police', '🚓 警笛就在旁邊', 120, 1]];
  function taskO(g) {
    open(g, ['tick', 'wash', 'motor', 'police']); const left = shuffle(DB), got = []; let h = null;
    const ply = d => { if (h) h.stop(20); h = A.play(d[0] === 'wh' ? 'uu' : d[0], { g: d[3], med: d[0] === 'wh' ? 'far' : 'air' }); };
    const draw = () => { g.body.innerHTML = `<div class="lk-prog">從<b>最小聲</b>開始，一個一個點（點 ▶ 可以先聽）</div><div class="lk-items">${left.map(d => `<div style="display:flex;gap:4px"><button class="lk-b" data-p="${d[0]}" style="flex:0 0 52px">▶</button><button class="lk-it" data-i="${d[0]}">${d[1]}</button></div>`).join('')}</div><div style="display:flex;gap:8px;align-items:flex-end;justify-content:center;min-height:230px;max-width:760px;margin:auto">${DB.map((d, i) => { const x = got[i]; return `<div style="flex:1;text-align:center;font-weight:900;font-size:.95rem">${x ? `<div style="height:${x[2] * 1.5}px;background:${x[2] >= 85 ? '#ef5350' : x[2] >= 60 ? '#ffb74d' : '#81c784'};border-radius:10px 10px 0 0;color:#fff;padding-top:4px">${x[2]}</div>${x[1]}` : `<div style="height:26px;border:3px dashed #b0bec5;border-radius:10px"></div>${i + 1}`}</div>`; }).join('')}</div><p class="lk-note" style="text-align:center">數字是「分貝」，大約的值；離得越遠聽起來越小聲。</p>`;
      g.qa('[data-p]').forEach(b => b.addEventListener('click', () => ply(DB.find(d => d[0] === b.dataset.p)))); g.qa('[data-i]').forEach(b => b.addEventListener('click', () => { const w = DB[got.length]; const d = DB.find(x => x[0] === b.dataset.i); if (d === w) { left.splice(left.indexOf(d), 1); got.push(d); g.good(`${d[1]}，大約 ${d[2]} 分貝。`); ply(d); draw(); if (!left.length) g.after(1400, end); } else g.miss('還有更小聲的，按 ▶ 聽聽看！'); })); };
    const end = () => { if (h) h.stop(60); g.asks([{ q: '很大的聲音聽太久，會怎麼樣？', ch: ['耳朵會受傷，而且可能好不了', '耳朵會變得更靈敏', '不會怎麼樣'], why: '大約 85 分貝以上聽久了，聽力就可能受傷。' }, { q: '戴耳機聽音樂，怎麼做比較好？', ch: ['音量調小，聽一陣子就休息', '開到最大聲，才聽得清楚', '睡覺時也一直戴著'], why: '別人在旁邊說話你還聽得到，音量就差不多了。' }], () => g.finish(starsBy(g.misses, 1, 4))); }; draw(); g.say('哪一個最小聲？');
  }
  // slR 聲音的旅行
  function taskR(g) {
    open(g, ['drum', 'door', 'dog']); const S4 = [['a', '🥁 敲鼓，鼓面振動'], ['b', '🌬️ 旁邊的空氣跟著振動'], ['c', '〰️ 振動在空氣裡一直傳出去'], ['d', '👂 傳到耳朵，聽到了！']]; let n = 0; const ord = shuffle(S4);
    g.body.innerHTML = `<div class="lk-ask">把「聽到鼓聲」的經過，照<b>先後順序</b>點出來<div class="lk-ch">${ord.map(x => `<button class="lk-c" data-x="${x[0]}">${x[1]}</button>`).join('')}</div></div>`;
    g.qa('[data-x]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; if (b.dataset.x === S4[n][0]) { b.disabled = true; b.classList.add('right'); b.insertAdjacentHTML('afterbegin', `<b>${'①②③④'[n]}</b> `); n++; g.good(''); if (n === 4) { A.play('drum'); g.good('咚！振動一路從鼓面傳到耳朵。'); g.after(1700, two); } } else { g.miss('想想看，哪一件事先發生？'); } }));
    const two = () => { g.body.innerHTML = '<div id="slW"></div>'; g.say('聲音是透過什麼傳過來的？點左邊，再點右邊。'); g.pairs(g.q('#slW'), [{ id: 'g', a: '📣 在操場聽到同學喊加油', b: '空氣（氣體）', why: '周圍都是空氣，聲音就這樣傳過來。' }, { id: 'l', a: '🩰 跳水上芭蕾的人，在水裡聽到音樂', b: '水（液體）', why: '水也能傳聲音，所以在水裡也聽得到。' }, { id: 's', a: '🚪 耳朵貼著門，聽到外面說話', b: '木門（固體）', why: '門板振動，把聲音傳到耳朵。' }, { id: 'v', a: '🌕 在月球上，對著隊友大喊', b: '沒有東西可以傳，聽不到', why: '月球上幾乎沒有空氣，要用無線電說話。' }], three); };
    const three = () => g.asks([{ q: '拍一下手，空氣的小粒子會怎麼動？', ch: ['在原地附近來回振動，一個傳一個', '從手一路飛到耳朵裡', '完全不動'], why: '就像排隊的人一個推一個，振動傳過去了，人還在原地。' }, { q: '打雷時，為什麼先看到閃電，才聽到雷聲？', ch: ['光跑得比聲音快很多', '閃電先發生，過一會兒才打雷', '眼睛比耳朵先醒來'], why: '閃電和雷聲同時發生，但是光快得多。' }, { q: '把耳朵貼在桌面，請同學在桌子另一頭輕輕敲，會聽到？', ch: ['比在空氣中聽更清楚、更大聲', '完全聽不到', '變成別的聲音'], why: '桌子是固體，很會傳聲音。回家試試看！' }], () => g.finish(starsBy(g.misses, 0, 3))); g.say('先後順序是什麼？');
  }
  // slP 紙杯電話維修站
  function taskP(g) {
    open(g, ['chime']); let i = 0, t = 0, h = null, o = { tight: false, pinch: false, yarn: 'cotton', lv: 0 };
    const CS = [{ o: { tight: false, pinch: false, yarn: 'cotton' }, q: '「喂～聽不清楚！」線垂下來了，怎麼修？', ch: ['兩個人站遠一點，把線拉直', '把線放得更鬆', '換大一點的杯子'], fix: { tight: true }, why: '線拉直，振動才能傳過去。' }, { o: { tight: true, pinch: true, yarn: 'cotton' }, q: '線已經拉直了，還是聽不到。哪裡有問題？', ch: ['有人用手捏住線，要放開', '線太直了，要放鬆', '要關燈才聽得到'], fix: { pinch: false }, why: '線被捏住就不能振動。' }, { o: { tight: true, pinch: false, yarn: 'wool' }, q: '用毛線做的，聲音好小。怎麼改？', ch: ['換成棉線或釣魚線', '換成更粗、更毛的毛線', '把線綁上棉花'], fix: { yarn: 'fish' }, why: '軟軟毛毛的線會把振動吃掉，換細又結實的線比較好。' }];
    g.body.innerHTML = '<div class="lb-stage" style="max-width:760px;margin:auto"><svg id="slF" viewBox="0 0 640 400"></svg></div>'; const say = () => { if (h) h.stop(20); h = A.play('wei', { g: phoneG(o), med: 'string' }); };
    g.loop(dt => { t += dt; o.lv = A.level(h); o.heard = o.lv > .03 ? phoneG(o) : 0; const e = g.q('#slF'); if (e) e.innerHTML = phoneSvg(t, o); });
    const next = () => { if (i >= CS.length) { g.asks([{ q: '紙杯電話的聲音，是靠什麼傳過去的？', ch: ['拉直的線在振動', '線裡面有電', '線是空心的，聲音從裡面流過去'], why: '線是固體，靠振動把聲音傳過去，不用電。' }], () => g.finish(starsBy(g.misses, 0, 2))); return; } const c = CS[i]; o = Object.assign({ lv: 0 }, c.o); g.after(300, say); g.ask({ q: c.q, ch: c.ch, why: c.why }, () => { i++; next(); }, { head: `第 ${i + 1}／3 支電話`, last: '修下一支 ▶' }); const wt = () => { if (g.box.querySelector('.lk-c.right')) { Object.assign(o, c.fix); g.after(500, say); } else g.after(200, wt); }; g.after(200, wt); }; next();
  }
  // slL 光源點點名
  const LS = [['太陽', '☀️', 1], ['點燃的蠟燭', '🕯️', 1], ['打開的手電筒', '🔦', 1], ['螢火蟲', '✨', 1], ['開著的電視', '📺', 1], ['營火', '🔥', 1], ['月亮', '🌕', 0, '月亮不會自己發光，是反射太陽的光。'], ['鏡子', '🪞', 0, '鏡子只是把別的光反射過來。'], ['反光背心', '🦺', 0, '反光背心要有車燈照到，才會亮。'], ['白紙', '📄', 0], ['閃亮的湯匙', '🥄', 0, '湯匙亮亮的，是反射燈光。'], ['書本', '📕', 0]];
  function taskL(g) { open(g); g.body.innerHTML = '<div id="slW"></div>'; const its = shuffle(LS.slice(0, 6)).slice(0, 5).concat(shuffle(LS.slice(6)).slice(0, 5)).map((x, i) => ({ id: 'i' + i, name: `${x[1]} ${x[0]}`, bin: x[2] ? 'y' : 'n', why: x[2] ? `${x[0]}自己會發光，是光源。` : x[3] || `${x[0]}不會自己發光。`, hint: x[2] ? `想像一個很黑的房間，看得到「${x[0]}」嗎？` : x[3] || `想像一個很黑的房間，看得到「${x[0]}」嗎？` })); g.sorter(g.q('#slW'), its, [{ id: 'y', name: '🌟 光源', sub: '自己會發光', color: '#f57f17' }, { id: 'n', name: '🌑 不是光源', sub: '要有光照到才看得見', color: '#455a64' }], () => g.asks([{ q: '晚上停電，房間全黑，哪一個看得最清楚？', ch: ['開著的平板電腦', '白色的牆壁', '亮亮的鏡子'], why: '平板的螢幕自己會發光。鏡子再亮，沒有光也反射不了。' }], () => g.finish(starsBy(g.misses, 1, 4)))); g.say('關掉所有的燈，誰還會亮？'); }
  // slS 影子大小師
  function taskS(g) {
    open(g); const RD = [{ shape: 'cat', goal: 3.2, xl: 110, xo: 420, q: '把貓咪的影子變<b>大</b>，剛好貼合紅色虛線！' }, { shape: 'bird', goal: 1.45, xl: 120, xo: 280, q: '把小鳥的影子變<b>小</b>，剛好貼合紅色虛線！' }, { shape: 'tree', goal: 2.2, xl: 230, xo: 300, q: '讓小樹的影子剛剛好！' }]; let i = 0;
    const next = () => { if (i >= RD.length) { ask(); return; } const r = RD[i], o = { xl: r.xl, xo: r.xo, shape: r.shape, mat: 'card', on: true, goal: r.goal }; let ok = false; g.body.innerHTML = `<div class="lk-prog">第 ${i + 1}／3 個影子</div><div class="lb-stage" style="max-width:760px;margin:auto"><svg id="slH" viewBox="0 0 640 470"></svg></div>`; g.say(r.q + ' 拖動光源或東西。'); const draw = s => { g.q('#slH').innerHTML = shadowSvg(o); if (s === 'up' && !ok) { const k = shScale(o.xl, o.xo) / r.goal; if (Math.abs(k - 1) < .08) { ok = true; g.good('剛剛好！'); i++; g.after(1300, next); } else g.say(k > 1 ? '影子太大了，讓東西離光源<b>遠</b>一點。' : '影子太小了，讓東西離光源<b>近</b>一點。', 'warn'); } }; dragSh(g, g.q('#slH'), o, draw); draw(); };
    const ask = () => g.asks([{ q: '燈在左邊，影子會在哪一邊？', ch: ['右邊', '左邊', '燈的上面'], why: '光被擋住，影子就在光源的另一邊。' }, { q: '東西越靠近燈，影子會？', ch: ['變大', '變小', '不變'], why: '靠近燈，擋住的光比較多，影子就變大。' }, { q: '為什麼會有影子？', ch: ['光走直線，不會轉彎繞過東西', '東西的顏色掉到地上', '光碰到東西會變成黑色'], why: '光直直前進，被擋住的地方照不到，就變暗了。' }], () => g.finish(starsBy(g.misses, 0, 2))); next();
  }
  // slM 反射神射手：先猜，再轉鏡子
  function taskM(g) {
    open(g); const BX = [70, 195, 445, 570]; let i = 0; const gx = (lx, mir) => { const r = refl(lx, 372, mir); return r ? hitEdge(r) : null; }, at = (lx, mir) => { const e = gx(lx, mir); return e && e[1] > 360 ? BX.findIndex(b => Math.abs(b - e[0]) < 28) : -1; };
    const G1 = [{ lx: 195, mir: 0 }, { lx: 570, mir: 0 }], G2 = [{ lx: 120, want: 1 }, { lx: 470, want: 3 }, { lx: 380, want: 0 }];
    const guess = () => { if (i >= G1.length) { i = 0; turn(); return; } const r = G1[i], a = at(r.lx, r.mir), o = { lx: r.lx, mir: r.mir, on: false, smoke: true, sur: 'mirror', box: BX, ang: true }; g.body.innerHTML = `<div class="lk-prog">先猜再開燈（${i + 1}／2）</div><div class="lb-stage" style="max-width:760px;margin:auto"><svg id="slN" viewBox="0 0 640 400">${mirSvg(o)}</svg></div><div class="lb-row">${BX.map((_, k) => (Math.abs(BX[k] - r.lx) < 30 ? '' : `<button class="btn btn-soft" data-g="${k}">射到 ${'①②③④'[k]}</button>`)).join('')}</div>`; let ov = false; g.say('打開雷射筆以後，光會射到哪個盒子？'); g.qa('[data-g]').forEach(b => b.addEventListener('click', () => { if (ov) return; ov = true; o.on = true; o.lit = a; g.q('#slN').innerHTML = mirSvg(o); if (+b.dataset.g === a) g.good('猜中了！虛線兩邊的角度一樣大。'); else g.miss(`是 ${'①②③④'[a]}。看看虛線：兩邊的角度一樣大。`); i++; g.after(2300, guess); })); };
    const turn = () => { if (i >= G2.length) { g.asks([{ q: '光照到鏡子以後，會怎麼走？', ch: ['改變方向，還是走直線', '彎彎地繞過鏡子', '停在鏡子上不見了'], why: '反射後方向變了，但仍然是直線。' }, { q: '雷射筆不動，只轉動鏡子，反射的光會？', ch: ['跟著改變方向', '不會變', '變成別的顏色'], why: '鏡子的角度變了，反射的方向也會變。' }], () => g.finish(starsBy(g.misses, 0, 2))); return; }
      const r = G2[i], o = { lx: r.lx, mir: r.lx < MX ? -30 : 30, on: true, smoke: true, sur: 'mirror', box: BX }; let ok = false, hold = 0; g.body.innerHTML = `<div class="lk-prog">轉動鏡子（${i + 1}／3）</div><div class="lb-stage" style="max-width:760px;margin:auto"><svg id="slN" viewBox="0 0 640 400"></svg></div><div style="max-width:600px;margin:auto">${range('slA', '轉動鏡子', -40, 40, 1, o.mir)}</div>`; g.say(`把光射進 <b>${'①②③④'[r.want]}</b> 號盒子！`); const draw = () => { o.lit = at(o.lx, o.mir); g.q('#slN').innerHTML = mirSvg(o); g.q('#slAV').textContent = o.mir + '°'; }; draw(); g.q('#slA').addEventListener('input', e => { if (ok) return; o.mir = +e.target.value; draw(); clearTimeout(hold); if (o.lit === r.want) { hold = g.after(500, () => { if (o.lit === r.want && !ok) { ok = true; g.good('射中了！'); i++; g.after(1200, turn); } }); } }); }; guess();
  }
  // slK 萬花筒設計師
  function taskK(g) {
    open(g); const RD = shuffle([[3, 90], [5, 60], [7, 45], [11, 30]]).slice(0, 3); let i = 0, a = 180;
    const next = () => { if (i >= RD.length) { g.asks([{ q: '兩面鏡子越靠近（夾角越小），看到的影像會？', ch: ['越來越多', '越來越少', '一樣多'], why: '光在兩面鏡子之間來回反射更多次，影像就更多。' }, { q: '萬花筒的漂亮圖案，是利用光的什麼現象？', ch: ['反射', '影子', '發光'], why: '裡面有鏡子，把幾顆小珠子變成一大圈花樣。' }], () => g.finish(starsBy(g.misses, 0, 2))); return; } const r = RD[i]; a = 180; let idx = 0; g.body.innerHTML = `<div class="lk-prog">第 ${i + 1}／3 個萬花筒</div><canvas id="slC" class="lk-cv" width="560" height="560" style="max-width:420px"></canvas><div style="max-width:520px;margin:auto">${range('slA', '兩面鏡子張開幾度', 0, 5, 1, 0)}</div><div class="lb-row"><button class="btn btn-orange" id="slOk">✔ 就是這個</button></div>`; g.say(`客人想要鏡子裡有 <b>${r[0]}</b> 朵花的影像（黃色那朵是真的，不算）！`); const d = () => { a = KA[idx]; kalDraw(g.q('#slC'), a, [], ['🌸', '🌻', '🌹'][i]); g.q('#slAV').textContent = a + '°'; }; d(); g.q('#slA').addEventListener('input', e => { idx = +e.target.value; d(); }); let ok = false; g.q('#slOk').addEventListener('click', () => { if (ok) return; if (imgs(a) === r[0]) { ok = true; g.good(`對了！張開 ${a} 度，有 ${r[0]} 個影像。`); i++; g.after(1400, next); } else g.miss(`現在有 ${imgs(a)} 個影像，要 ${r[0]} 個。${imgs(a) < r[0] ? '鏡子再靠近一點！' : '鏡子再打開一點！'}`); }); }; next();
  }
  // slA 馬路安全設計師
  function taskA(g) {
    open(g, ['horn', 'bell']); g.body.innerHTML = '<div id="slW"></div>'; g.say('幫每個地方選一個好幫手。點左邊，再點右邊。');
    g.pairs(g.q('#slW'), [{ id: 'c', a: '🏠 巷口轉角，看不到另一邊的車', b: '🔴 圓圓凸凸的反光鏡', why: '反光鏡把轉角另一邊的光反射過來，就看得到了。' }, { id: 'b', a: '🚲 晚上騎腳踏車，怕後面的車沒看到', b: '✨ 車尾的反光板', why: '後面的車燈照過來，反光板會把光反射回去給駕駛看。' }, { id: 'v', a: '🧹 清晨在路邊掃地的人', b: '🦺 反光背心', why: '有車燈照到就很亮，遠遠就看得到。' }, { id: 'm', a: '🚗 開車的人想看後面', b: '🪞 後視鏡', why: '光從後面照到鏡子，再反射到駕駛的眼睛。' }, { id: 'p', a: '🛣️ 晚上的彎路，怕車子開出去', b: '🚧 路邊的反光柱', why: '一排反光柱被車燈照亮，就知道路往哪裡彎。' }], () => { A.play('bell', { rate: 1.3 }); A.play('bell', { rate: 1.3, at: .22 }); g.asks([{ q: '這些好幫手都是利用光的什麼？', ch: ['反射', '影子', '自己發光'], why: '它們自己不發光，是把照過來的光反射出去。' }, { q: '晚上走在路邊，穿什麼比較安全？', ch: ['淺色衣服，加上反光貼紙', '全身黑色', '什麼都可以，司機一定看得到'], why: '黑色幾乎不反射光，司機很難看到你。' }, { q: '反光背心在<b>完全沒有光</b>的地方會亮嗎？', ch: ['不會，要有光照到才會亮', '會，它自己會發光', '下雨天才會亮'], why: '它不是光源，只會反射。' }], () => g.finish(starsBy(g.misses, 1, 3))); });
  }
  // slU 聲光任務分類
  const US = [['smoke', '🚨 火災警報器嗶嗶叫', 'w'], ['amb', '🚑 救護車的聲音和閃燈', 'w'], ['back', '🚛 大卡車倒車的嗶嗶聲', 'w'], ['bell', '🔔 腳踏車鈴「叮鈴」', 'w'], ['', '🚦 紅綠燈', 'g'], ['school', '🏫 上課鐘聲', 'g'], ['', '🗼 海邊的燈塔', 'g'], ['', '🎄 聖誕樹的小燈泡', 'd'], ['', '🏮 廟會的花燈', 'd'], ['', '🎂 生日派對牆上的星星燈', 'd'], ['string', '🎸 演唱會的音樂和燈光', 'f'], ['', '🎬 看電影', 'f'], ['chime', '🎵 音樂盒', 'f']];
  const UB = [{ id: 'w', name: '⚠️ 警告', sub: '提醒大家有危險、快讓開', color: '#d32f2f' }, { id: 'g', name: '👉 指示', sub: '告訴大家該做什麼、往哪裡走', color: '#1976d2' }, { id: 'd', name: '🎀 裝飾', sub: '讓環境更漂亮', color: '#c2185b' }, { id: 'f', name: '🎉 娛樂', sub: '好聽、好看、好玩', color: '#7b1fa2' }];
  function taskU(g) { open(g, ['bell', 'string', 'chime']); g.body.innerHTML = '<div id="slW"></div>'; const by = k => shuffle(US.filter(x => x[2] === k)); const its = by('w').slice(0, 3).concat(by('g').slice(0, 2), by('d').slice(0, 2), by('f').slice(0, 2)).map((x, i) => ({ id: 'u' + i, name: x[1], bin: x[2], s: x[0], why: `「${x[1].slice(2).trim()}」主要用來${UB.find(b => b.id === x[2]).name.slice(2).trim()}。`, hint: '想想看，它最主要是要做什麼？' })); let h = null; const E2 = g.q('#slW'); E2.addEventListener('click', e => { const b = e.target.closest('[data-it]'); if (!b) return; const it = its.find(x => x.id === b.dataset.it); if (it && it.s) { if (h) h.stop(30); h = A.play(it.s, { g: .55 }); } }, true); g.sorter(E2, its, UB, () => g.asks([{ q: '聽到火災警報器一直響，要怎麼做？', ch: ['跟著大人離開，火場外集合', '捂住耳朵繼續玩', '躲進衣櫃'], why: '警報聲就是在說：有危險，快離開！' }, { q: '看不見的人過馬路，紅綠燈要加上什麼比較好？', ch: ['會發出聲音的提示', '更亮的燈', '更大的字'], why: '用聽的也能知道可不可以走，這叫做有聲號誌。' }], () => g.finish(starsBy(g.misses, 1, 4))), { tip: '點一張卡會先放聲音（有些沒有聲音），再點它的用途' }); g.say('每一種聲音和光，是用來做什麼的？'); }
  // slQ 快問快答
  const Q = (k, q, ch, why) => ({ k, q, ch, why });
  const BANK = [
    Q(1, '聲音是怎麼產生的？', ['東西振動', '東西發熱', '東西變色'], '東西振動，就會發出聲音。'), Q(1, '說話時摸喉嚨，會覺得？', ['麻麻的，在振動', '變得很冷', '完全沒有感覺'], '聲帶在振動。'), Q(1, '鼓還在響，用手按住鼓面，會怎麼樣？', ['聲音停止', '聲音變大', '聲音變成鈴聲'], '不能振動，就沒有聲音。'), Q(1, '鼓面上放米粒，敲鼓時米粒會跳，因為？', ['鼓面在振動', '米粒是活的', '鼓很熱'], '看不清楚的振動，可以用小東西幫忙看。'), Q(1, '雄蟋蟀怎麼發出聲音？', ['摩擦翅膀', '用嘴巴唱歌', '拍打肚子'], '翅膀互相摩擦，產生振動。'),
    Q(2, '想讓鼓聲變大，要怎麼做？', ['用力敲', '輕輕敲', '用眼睛看'], '用力敲，振動大，聲音就大。'), Q(2, '彈橡皮筋，哪一次聲音最小？', ['拉 1 公分', '拉 3 公分', '拉 5 公分'], '拉得少，振動小，聲音小。'), Q(2, '比較用力和輕輕敲桌子的聲音，哪件事要保持一樣？', ['敲同一張桌子', '敲的力氣', '聲音的大小'], '只改變力氣，其他都一樣，才公平。'), Q(2, '桌上放一杯水，用力敲桌子，水面會？', ['晃得比較厲害', '完全不動', '變少'], '桌面振動大，水面也晃得大。'),
    Q(3, '哪一個地方<b>聽不到</b>別人說話？', ['沒有空氣的太空', '游泳池邊', '圖書館'], '沒有東西可以傳聲音。'), Q(3, '聲音可以在什麼裡面傳播？', ['空氣、水、木頭都可以', '只有空氣', '只有水'], '氣體、液體、固體都能傳聲音。'), Q(3, '耳朵貼在門上聽到外面的聲音，是靠什麼傳來的？', ['門板（固體）', '門的顏色', '光'], '固體也能傳聲音。'), Q(3, '海豚在海裡互相溝通，聲音是透過什麼傳的？', ['海水', '沙子', '陽光'], '水是液體，也能傳聲音。'), Q(3, '紙杯電話的線要怎麼樣，才聽得清楚？', ['拉直', '垂下來', '用手捏住'], '線拉直才能好好振動。'), Q(3, '看到閃電後過了 6 秒才聽到雷聲，閃電大約離多遠？', ['2 公里', '6 公里', '60 公里'], '每 3 秒大約 1 公里。'), Q(3, '錄音裡自己的聲音怪怪的，因為平常還會聽到？', ['從頭骨傳來的聲音', '別人的聲音', '心跳聲'], '自己說話時，頭骨也會把聲音傳進耳朵。'),
    Q(4, '下面哪一個是光源？', ['點燃的蠟燭', '月亮', '鏡子'], '蠟燭自己會發光。月亮和鏡子都是反射別的光。'), Q(4, '在完全沒有光的房間裡，看得到白貓嗎？', ['看不到', '看得到，因為牠是白色', '看得到，只是比較小'], '沒有光照到牠，就看不見。'), Q(4, '為什麼白天看得到桌子？', ['有光照在桌子上', '桌子會發光', '眼睛會發光'], '光照到桌子再進到眼睛。'), Q(4, '停電時，哪一個還看得清楚？', ['開著的手機螢幕', '紅色的書', '玻璃杯'], '手機螢幕自己會發光。'),
    Q(5, '光是怎麼前進的？', ['直直地走', '彎彎曲曲', '繞著圈圈'], '光走直線。'), Q(5, '影子是怎麼形成的？', ['光被東西擋住', '東西掉色', '地板變髒'], '光走直線，被擋住的地方就暗。'), Q(5, '太陽在你的前面，影子在？', ['後面', '前面', '頭上'], '影子在光源的另一邊。'), Q(5, '想讓牆上的手影變大，手要？', ['靠近手電筒', '靠近牆壁', '握緊一點'], '離光源越近，影子越大。'), Q(5, '透明塑膠片的影子為什麼很淡？', ['大部分的光穿過去了', '它太輕了', '它會發光'], '光穿得過去，影子就淡。'), Q(5, '從彎曲的吸管看不到前面的東西，因為？', ['光走直線，不會轉彎', '吸管太短', '吸管有顏色'], '光被彎曲的地方擋住了。'),
    Q(6, '光照到鏡子，會發生什麼事？', ['反射', '消失', '變成聲音'], '光改變方向，這叫做反射。'), Q(6, '哪一種表面最容易照出清楚的影像？', ['又平又亮的金屬', '揉皺的鋁箔', '毛巾'], '表面平滑光亮，光才會整齊地反射。'), Q(6, '雷射筆固定，把鏡子轉一點點，光點會？', ['跑到別的地方', '不動', '不見'], '鏡子角度變，反射方向也變。'), Q(6, '玩雷射筆，哪一個<b>絕對不可以</b>？', ['照別人的眼睛', '照白紙', '照地板'], '雷射光會傷害眼睛。'), Q(6, '兩面鏡子中間放一塊橡皮擦，看到好多塊，因為？', ['光反射了很多次', '橡皮擦會分身', '鏡子裡藏了橡皮擦'], '影像在兩面鏡子之間反射來、反射去。'),
    Q(7, '救護車的聲音和閃燈，是用來？', ['警告，請大家讓路', '裝飾車子', '讓病人聽音樂'], '用聲音和光提醒大家注意。'), Q(7, '反光背心什麼時候會很亮？', ['有燈光照到的時候', '沒有光的時候', '下雨的時候'], '它會反射光，不是光源。'), Q(7, '巷口的凸面鏡，讓人看到？', ['轉角另一邊的車子', '自己的家', '明天的天氣'], '利用光的反射。'), Q(7, '電視遙控器發出的是？', ['看不見的紅外線', '聽不見的聲音', '很細的電線'], '紅外線是眼睛看不見的光。'), Q(7, '耳機開很大聲、聽很久，會？', ['傷害聽力', '讓耳朵變大', '沒有影響'], '保護耳朵：小聲一點，常常休息。')
  ];

  const mod = K.make({
    pre: '聲光', freeH: '🧪 自由實驗（沒有分數，老師上課示範也好用；想聽清楚可以戴耳機）',
    intro: '敲一敲、拉一拉、照一照，發現聲音和光的祕密！聲音大部分是<b>真的錄音</b>，會跟著你的動作改變。<br>建議順序：<b>聲音怎麼來 → 聲音怎麼跑 → 光的祕密 → 生活中的聲與光 → 快問快答</b>',
    frees: [
      { id: 'bench', name: '🥁 聲音工作檯', desc: '8 種東西，敲一敲、撥一撥，看是哪裡在振動', play: g => playBench(g) },
      { id: 'pull', name: '➰ 橡皮筋和直尺', desc: '拉多長、用多大的力，聲音就有多大', play: playPull },
      { id: 'media', name: '🏁 聲音跑跑看', desc: '空氣、水、木頭誰傳得快？把空氣抽掉呢？', play: playMedia },
      { id: 'thunder', name: '⛈️ 閃電和雷聲', desc: '從看到閃電開始數秒，算出它離你多遠', play: playThunder },
      { id: 'phone', name: '📞 紙杯電話', desc: '拉直、放鬆、捏住、換線，聽聽看', play: playPhone },
      { id: 'self', name: '🎤 我的聲音', desc: '為什麼錄音裡的自己聽起來怪怪的？（要用麥克風）', play: playSelf },
      { id: 'dark', name: '🔦 暗房手電筒', desc: '關燈以後，還看得到什麼？', play: playDark },
      { id: 'shadow', name: '🐱 影子劇場', desc: '移動光源和東西，影子變大變小', play: playShadow },
      { id: 'mirror', name: '🪞 鏡子反射台', desc: '轉鏡子、放煙看光路，再換成鋁箔和白紙', play: playMirror },
      { id: 'kal', name: '🌸 萬花筒', desc: '兩面鏡子變出好多影像，還可以畫圖案', play: playKal },
      { id: 'remote', name: '📺 神奇遙控器', desc: '看不見的紅外線，擋得住嗎？會反射嗎？', play: playRemote },
      { id: 'note', name: '📒 聲光小筆記', desc: '8 個重點，考試前看一看', play: playNote }
    ],
    groups: [{ h: '🥁 一、聲音怎麼來', ids: ['slV', 'slE', 'slD', 'slO'] }, { h: '🏁 二、聲音怎麼跑', ids: ['slR', 'slP'] }, { h: '🔦 三、光的祕密', ids: ['slL', 'slS', 'slM', 'slK'] }, { h: '🚦 四、生活中的聲與光', ids: ['slA', 'slU', 'slQ'] }],
    tasks: [
      { id: 'slV', ico: '🔎', short: '振動偵探', desc: '找出是哪裡在振動，再讓聲音停下來', learn: '東西<b>振動</b>就會發出聲音；停止振動，聲音就停止。', xp: 8, play: taskV },
      { id: 'slE', ico: '🎧', short: '耳朵大考驗', desc: '聽真實的聲音，猜猜是什麼', learn: '不同的東西振動的樣子不同，發出的聲音也不同，所以用聽的就能分辨。', xp: 8, play: taskE },
      { id: 'slD', ico: '🧪', short: '大小聲實驗員', desc: '做一個公平的實驗：力氣和聲音的關係', learn: '用的力越大 → 振動越大 → 聲音越大。做實驗時，一次只改變<b>一件事</b>。', xp: 10, play: taskD },
      { id: 'slO', ico: '📶', short: '大小聲排排站', desc: '從悄悄話排到警笛，學會保護耳朵', learn: '聲音的大小可以用<b>分貝</b>表示。大約 85 分貝以上聽太久，聽力會受傷。', xp: 8, play: taskO },
      { id: 'slR', ico: '🧭', short: '聲音的旅行', desc: '聲音怎麼跑到耳朵裡？', learn: '振動會透過<b>氣體、液體、固體</b>傳出去；沒有東西可以傳，就聽不到。', xp: 8, play: taskR },
      { id: 'slP', ico: '📞', short: '紙杯電話維修站', desc: '3 支壞掉的電話，請你修好', learn: '線（固體）<b>拉直</b>又沒有被捏住，才能好好振動，把聲音傳過去。', xp: 8, play: taskP },
      { id: 'slL', ico: '🌟', short: '光源點點名', desc: '誰自己會發光？誰只是反光？', learn: '自己會發光的叫做<b>光源</b>。月亮、鏡子不是光源，它們反射別的光。', xp: 8, play: taskL },
      { id: 'slS', ico: '🐱', short: '影子大小師', desc: '調整距離，讓影子剛剛好', learn: '光走<b>直線</b>，被擋住就在另一邊形成<b>影子</b>。東西離光源越近，影子越大。', xp: 10, play: taskS },
      { id: 'slM', ico: '🎯', short: '反射神射手', desc: '先猜光會去哪裡，再轉鏡子射中目標', learn: '光照到鏡子會<b>反射</b>、改變方向，反射後還是走直線；鏡子轉動，方向也跟著變。', xp: 10, play: taskM },
      { id: 'slK', ico: '🌸', short: '萬花筒設計師', desc: '調整兩面鏡子，做出客人要的影像', learn: '兩面鏡子的夾角越小，光反射越多次，影像就<b>越多</b>。', xp: 8, play: taskK },
      { id: 'slA', ico: '🦺', short: '馬路安全設計師', desc: '用反光的好幫手，讓馬路更安全', learn: '反光鏡、反光板、反光背心都是利用光的<b>反射</b>，要有光照到才會亮。', xp: 8, play: taskA },
      { id: 'slU', ico: '🚦', short: '聲光任務分類', desc: '警告、指示、裝飾、娛樂，分一分', learn: '聲音和光可以用來<b>警告、指示、裝飾、娛樂</b>。', xp: 8, play: taskU },
      { id: 'slQ', ico: '⚡', short: '聲光快問快答', desc: '10 題總複習，答對 7 題過關', learn: '你已經是聲光小達人了！可以翻開「聲光小筆記」再看一次重點。', xp: 12, play: g => { open(g); g.quiz(BANK, 10, 7); } }
    ],
    check(e) {
      K.checkBank('聲光題庫', BANK, e); if (BANK.length < 30) e.push('題庫太少');
      // 反射：入射角＝反射角（和鏡面垂直的線兩邊一樣大）
      [[120, 0], [200, 10], [500, -15]].forEach(([lx, m]) => { const r = refl(lx, 372, m), n = [Math.sin(rad(m)), Math.cos(rad(m))], d = Math.hypot(MX - lx, MY - 372), i = [(lx - MX) / d, (372 - MY) / d]; if (!r || Math.abs((r[0] * n[0] + r[1] * n[1]) - (i[0] * n[0] + i[1] * n[1])) > 1e-9) e.push('反射角度不對'); });
      if (!(shScale(110, 200) > shScale(110, 400)) || Math.abs(shScale(60, 310) - 2) > 1e-9) e.push('影子大小不對');
      if (KA.map(imgs).join() !== '1,3,5,7,9,11') e.push('萬花筒影像數不對');
      if (!(MD.solid.v > MD.water.v && MD.water.v > MD.air.v)) e.push('聲音速度順序不對');
      if (!(A.rulerHz(8) > A.rulerHz(16)) || Math.abs(A.rulerHz(8) / A.rulerHz(16) - 4) > 1e-6) e.push('直尺的高低不對');
      DB.forEach((d, i) => { if (i && d[2] <= DB[i - 1][2]) e.push('分貝順序不對'); });
      const all = A.FILES.concat(A.SY); EQ.forEach(q => { if (!all.includes(q[0])) e.push('沒有這個聲音：' + q[0]); }); US.forEach(q => { if (q[0] && !all.includes(q[0])) e.push('沒有這個聲音：' + q[0]); }); Object.keys(EN).forEach(k => { if (EQ.length - 1 - EN[k].length < 3) e.push('選項不夠'); });
      VQ.forEach(q => { if (q.sp.filter(s => s[3]).length !== 1) e.push('振動偵探答案不是一個'); });
    }
  });
  mod._t.sl = { refl, hitEdge, shScale, VQ, EQ, BANK, KA };
  window.PuppyLabSL = mod;
})();
