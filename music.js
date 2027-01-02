// 《汪汪小精靈 學習小伙伴》🎼 音樂創作（v3.174.0）：五線譜作曲
// 從老師的電腦版 PuppySprite「五線譜音樂工作站」搬過來，再加上：低音譜號、大譜表、表情和反覆記號、三連音、歌詞、小鋼琴、直笛指法、我的作品（跟著學生的進度存）。
// 歌譜格式、聲音在 music_core.js；範例歌在 music_songs.js。作品存 state.music.songs = { 代號: { u: 時間, d: 一行文字 } }，刪掉的留 { u, x:1 }，雲端合併時比時間。'_d' 是還沒存的草稿。
(function () {
  'use strict';
  const M = window.PuppyMusic, GL = M.GL;
  const COL = ['#e0464b', '#e67700', '#b98900', '#2b8a3e', '#0c8599', '#3b5bdb', '#8447c9'];
  const SOL = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], LETN = 'CDEFGAB';
  const PAPER = { cream: ['奶油紙', '#fffdf4', '#3d3550', '#b9a88c'], mint: ['薄荷紙', '#effcf4', '#22503a', '#7fb598'], pink: ['草莓紙', '#fff3f7', '#5c2b45', '#d79ab3'], board: ['黑板', '#24453b', '#f6f4e6', '#8fb8a7'] };
  const NOTE = { w: '全音符', h: '二分音符', q: '四分音符', e: '八分音符', s: '十六分音符' }, REST = { w: '全休止符', h: '二分休止符', q: '四分休止符', e: '八分休止符', s: '十六分休止符' };
  // 工具：id、名稱、說明（也是音樂小百科的內容）
  const T = {
    note: [
      ['w', '全音符', '空心、沒有尾巴，唱 4 拍。'], ['h', '二分音符', '空心、有符桿，唱 2 拍。'], ['h.', '附點二分', '多一個小點，就多一半的長度：2＋1＝3 拍。'], ['q', '四分音符', '實心、有符桿，唱 1 拍。走路的速度！'], ['q.', '附點四分', '1＋半拍＝1 拍半。後面常常跟著一個八分音符。'],
      ['e', '八分音符', '有 1 條小尾巴，唱半拍。兩個放在一起，尾巴會牽手。'], ['e.', '附點八分', '半拍再多一半。後面常跟十六分音符，聽起來像跳躍步。'], ['s', '十六分音符', '有 2 條小尾巴，4 個才 1 拍，跑得很快！'], ['ee', '兩個八分', '一次放兩個八分音符，合起來 1 拍。'], ['ssss', '四個十六分', '一次放四個十六分音符，合起來 1 拍。'], ['eet', '三連音', '把 1 拍平均分給 3 個音，可以唸「鳳梨酥」。']
    ],
    rest: [['rw', '全休止符', '像一塊黑磚掛在線的下面。整個小節都休息。'], ['rh', '二分休止符', '像一頂帽子坐在線的上面，安靜 2 拍。'], ['rq', '四分休止符', '安靜 1 拍。安靜也是音樂的一部分喔！'], ['re', '八分休止符', '安靜半拍。'], ['rs', '十六分休止符', '安靜四分之一拍。']],
    acc: [['^', '升記號', '按一個音，讓它高半音。同一小節、同一個位置後面的音也會一起升高。'], ['_', '降記號', '按一個音，讓它低半音。'], ['=', '還原記號', '把升高或降低的音變回原來的樣子。'], ['s', '斷奏', '音符上的小點點。唱得短短的、跳跳的。'], ['t', '持續音', '小橫線。把音唱好唱滿，穩穩的。'], ['a', '重音', '像小箭頭。這個音要特別用力。'], ['f', '延長記號', '像一隻眼睛。看到它，這個音可以唱久一點。'], ['b', '換氣記號', '像小逗點。在這裡偷偷吸一口氣。'], ['(', '連結線和圓滑線', '連到下一個音。一樣高的音接起來變長（連結線）；不一樣高的音唱得滑滑的（圓滑線）。']],
    dyn: [['pp', '很弱', '小聲到像在說悄悄話。'], ['p', '弱', '輕輕的，不要吵醒寶寶。'], ['mp', '中弱', '比「弱」大聲一點點。'], ['mf', '中強', '跟平常說話差不多大聲。'], ['f', '強', '大聲唱出來！'], ['ff', '很強', '全部人一起用力！'], ['<', '漸強', '從這個音開始，越來越大聲。'], ['>', '漸弱', '從這個音開始，越來越小聲。']],
    bar: [['rs', '反覆開始', '從這裡開始要唱兩次。'], ['re', '反覆結束', '看到兩個點點，就回到「反覆開始」的地方再唱一次。沒有寫開始，就回到最前面。'], ['e1', '第一結尾', '第一次唱這裡。最後一小節記得放「反覆結束」。'], ['e2', '第二結尾', '第二次跳過第一結尾，改唱這裡。'], ['fi', 'Fine 結束', '第二次唱到這裡就結束。'], ['dc', 'D.C. 從頭再來', '回到最前面，再唱到 Fine。'], ['ds', 'D.S. 回到記號', '回到 𝄋 記號那裡再唱。'], ['sg', '記號 𝄋', 'D.S. 會跳回來這裡。'], ['tc', '跳到尾奏', '第二次唱到這裡，直接跳到尾奏。'], ['cd', '尾奏 𝄌', '歌曲最後的一小段。']]
  };
  const TABS = [['note', '🎵 音符'], ['rest', '🤫 休止符'], ['acc', '✨ 升降和表情'], ['dyn', '📢 強弱'], ['bar', '🔁 反覆']];
  const TIP = {}; Object.keys(T).forEach(k => T[k].forEach(x => { TIP[k + x[0]] = x; }));
  // 英式直笛指法（高音直笛，低音 Do～高音 La）：拇指 T（h＝開一點點）＋七個洞
  const FING = { 60: 'T1234567', 62: 'T123456', 64: 'T12345', 65: 'T123467', 66: 'T12356', 67: 'T123', 69: 'T12', 70: 'T134', 71: 'T1', 72: 'T2', 73: '12', 74: '2', 76: 'h12345', 77: 'h12346', 78: 'h1235', 79: 'h123', 81: 'h12' };

  let who0 = null, api = null, pane = null, S = M.blank(12), id = '_d', undo = [], redo = [], sel = null, selBar = -1, tool = { g: 'note', v: 'q' }, tab = 'note', lay = null, pl = null, clip = null, saveT = 0, zoom = 1, paper = 'cream', color = true, keys = false, metro = false, dirty = false, drag = null, loadedOnce = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = q => pane.querySelector(q), r1 = v => Math.round(v * 10) / 10, cap = () => M.capOf(S.ts);
  const clefOf = pt => (S.clef === 'G' ? (pt ? 'B' : 'T') : S.clef), base = pt => (clefOf(pt) === 'B' ? -12 : 0);
  const store = () => { const s = api.getState(); if (!s.music || typeof s.music !== 'object' || Array.isArray(s.music)) s.music = {}; if (!s.music.songs || typeof s.music.songs !== 'object' || Array.isArray(s.music.songs)) s.music.songs = {}; return s.music.songs; };
  const mine = () => { const o = store(); return Object.keys(o).filter(k => k !== '_d' && o[k] && !o[k].x && typeof o[k].d === 'string').sort((a, b) => o[b].u - o[a].u); };
  const MAXSONG = 30;

  function css() {
    if (document.getElementById('muCss')) return; const s = document.createElement('style'); s.id = 'muCss';
    s.textContent = `.mu{--p:#d6568c;--pl:#ffe3ee;background:linear-gradient(180deg,#fff7fb,#f5f9ff);border:3px solid #ffd3e4;border-radius:28px;padding:12px;color:#3d3550}
.mu button,.mu select,.mu input{font:inherit}.mu-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.mu-b{min-height:46px;border-radius:999px;border:0;padding:4px 16px;font-weight:900!important;cursor:pointer;background:#fff;color:#5b4b6e;box-shadow:0 3px 0 rgba(90,60,120,.16);white-space:nowrap}.mu-b:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(90,60,120,.16)}.mu-b:disabled{opacity:.4;cursor:default}
.mu-b.go{background:#2fae66;color:#fff;box-shadow:0 4px 0 #1d7a45;font-size:1.12rem!important;min-width:112px}.mu-b.go.on{background:#e0464b;box-shadow:0 4px 0 #9c2a2e}.mu-b.p{background:var(--p);color:#fff;box-shadow:0 4px 0 #a33867}.mu-b.y{background:#ffd75e;color:#5a4300;box-shadow:0 4px 0 #d3a51f}.mu-b.b{background:#bfe3ff;color:#123f66;box-shadow:0 4px 0 #87b9dd}
.mu button:focus-visible,.mu select:focus-visible,.mu input:focus-visible{outline:3px solid #3d8fd6;outline-offset:2px}
.mu-t{flex:1;min-width:150px;min-height:46px;border-radius:18px;border:3px dashed #f3a9c6;background:#fff;padding:2px 14px;font-weight:900!important;font-size:1.2rem!important;color:#a33867}
.mu-chip{display:inline-flex;align-items:center;gap:4px;background:var(--c,#fff);border-radius:16px;padding:0 4px 0 10px;min-height:44px;font-weight:800;font-size:.95rem}.mu-chip select{border:0;background:transparent;min-height:44px;font-weight:900!important;color:inherit;cursor:pointer;max-width:132px}.mu-chip input[type=range]{width:96px;accent-color:var(--p)}
.mu-tabs{display:flex;gap:4px;overflow-x:auto;padding:0 6px}.mu-tabs button{border:0;background:#efe6f6;border-radius:16px 16px 0 0;padding:6px 14px;min-height:42px;font-weight:900!important;color:#6c5a80;cursor:pointer;white-space:nowrap}.mu-tabs button.on{background:#fff;color:#a33867;box-shadow:0 -3px 0 #f3a9c6 inset 0 0}
.mu-pal{background:#fff;border-radius:20px;padding:8px;display:flex;gap:6px;overflow-x:auto;touch-action:pan-x;box-shadow:0 3px 10px rgba(120,80,140,.12)}
.mu-k{flex:0 0 auto;width:74px;min-height:80px;border-radius:18px;border:3px solid transparent;background:#fbf6ff;cursor:grab;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;padding:2px;color:#4a3b62;touch-action:pan-x;user-select:none;-webkit-user-select:none}.mu-k small{font-size:.8rem;font-weight:800;line-height:1.15;white-space:nowrap}.mu-k.on{border-color:var(--p);background:var(--pl);animation:muw .35s}.mu-k svg{pointer-events:none}@keyframes muw{30%{transform:rotate(-5deg) scale(1.06)}70%{transform:rotate(4deg)}}
.mu-tip{display:flex;gap:10px;align-items:center;min-height:54px;padding:6px 12px;line-height:1.5;flex-wrap:wrap}.mu-tip .bub{background:#fff;border-radius:18px;padding:6px 14px;box-shadow:0 2px 6px rgba(120,80,140,.13);flex:1;min-width:210px}.mu-tip b{color:#a33867}
.mu-selb{display:flex;gap:6px;flex-wrap:wrap}.mu-selb button{min-width:46px;min-height:44px;border-radius:14px;border:2px solid #e6d6f0;background:#fff;font-weight:900!important;cursor:pointer;color:#5b4b6e;padding:2px 10px}.mu-selb button.on{background:var(--pl);border-color:var(--p)}
.mu-paper{border-radius:22px;border:3px solid #eadcf3;overflow:auto;max-height:max(330px,calc(100vh - 210px));position:relative;-webkit-overflow-scrolling:touch}.mu-paper svg{display:block;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.mu-n{transition:transform .12s;transform-box:fill-box;transform-origin:center}.mu-n.now{transform:scale(1.16)}.mu-h{touch-action:none;cursor:ns-resize}
.mu-keys{display:flex;position:relative;overflow-x:auto;background:#5b4b6e;border-radius:18px;padding:8px;margin-top:8px;touch-action:pan-x}.mu-keys .w{flex:1 0 38px;height:120px;border:1px solid #d8cbe2;border-radius:0 0 12px 12px;background:#fff;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;font-weight:900!important;font-size:.82rem;cursor:pointer;position:relative;touch-action:manipulation}.mu-keys .w:active,.mu-keys .w.on{background:#ffe3ee}.mu-keys .k{position:absolute;right:-13px;top:0;width:26px;height:72px;background:#3d3550;border-radius:0 0 9px 9px;z-index:2;border:0;cursor:pointer}.mu-keys .k:active{background:#a33867}
.mu-ov{--p:#d6568c;--pl:#ffe3ee;position:fixed;inset:0;z-index:9400;background:rgba(60,40,80,.45);display:grid;place-items:center;padding:12px}.mu-box{background:#fff;border-radius:28px;border:4px solid #ffd3e4;width:min(900px,100%);max-height:92vh;overflow:auto;padding:16px;color:#3d3550;position:relative}.mu-box h3{margin:0 0 8px;font-size:1.35rem;color:#a33867;padding-right:56px}.mu-x{position:absolute;right:12px;top:12px;width:46px;height:46px;border-radius:50%;border:0;background:#f3e8fa;font-size:1.2rem;cursor:pointer}
.mu-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:8px 0 14px}.mu-song{text-align:left;border:3px solid #f0e2f7;border-radius:20px;background:#fdfaff;padding:10px 12px;cursor:pointer;min-height:70px;color:inherit}.mu-song:hover{border-color:#f3a9c6}.mu-song b{display:block;font-size:1.1rem}.mu-song small{line-height:1.5;color:#6c5a80}
.mu-rec{display:inline-flex;align-items:center;gap:3px;background:#fff;border-radius:16px;padding:4px 10px;min-height:44px}.mu-dic{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.mu-dic div{display:flex;gap:8px;align-items:center;background:#fdfaff;border-radius:16px;padding:6px 8px;line-height:1.5}.mu-dic span{flex:0 0 62px;text-align:center}
.mu-fly{position:fixed;z-index:9500;pointer-events:none;transform:translate(-50%,-70%)}.mu-msg{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);background:#3d3550;color:#fff;border-radius:20px;padding:10px 20px;z-index:9600;font-weight:800;max-width:88vw;line-height:1.5;text-align:center}
@media(max-width:620px){.mu-l{flex-wrap:nowrap;overflow-x:auto;padding-bottom:5px}.mu-l>*{flex:0 0 auto}.mu{padding:8px;border-radius:20px}.mu-b{padding:4px 12px}.mu-chip select{max-width:118px}.mu-k{width:66px}.mu-paper{max-height:max(300px,calc(100vh - 250px))}}
@media(prefers-reduced-motion:reduce){.mu-k.on{animation:none}.mu-n{transition:none}}`;
    document.head.appendChild(s);
  }
  let msgT = 0;
  function msg(t) { let d = document.getElementById('muMsg'); if (!d) { d = document.createElement('div'); d.id = 'muMsg'; d.className = 'mu-msg'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = t; clearTimeout(msgT); msgT = setTimeout(() => d.remove(), 3200); }

  // ── 畫圖 ──
  const gl = (n, x, y, g, c, k) => `<path d="${GL[n][1]}" fill="${c}" transform="translate(${r1(x)} ${r1(y)}) scale(${(g / 250 * (k || 1)).toFixed(4)})"/>`;
  const gw = (n, g) => GL[n][0] / 250 * g;
  const line = (x1, y1, x2, y2, w, c, x) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${c}" stroke-width="${r1(w)}" ${x || ''}/>`;
  const DOG = g => `<g transform="scale(${(g / 12).toFixed(3)})"><ellipse cx="0" cy="-4" rx="13" ry="9" fill="#f2a65a"/><ellipse cx="0" cy="-2" rx="8" ry="6" fill="#fff"/><path d="M-10 -4 q-3 8 -1 10 M10 -4 q3 8 1 10" stroke="#f2a65a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-15 -27 L-13 -43 L-4 -33Z M15 -27 L13 -43 L4 -33Z" fill="#e08c3c"/><path d="M-13 -30 L-12 -38 L-7 -32Z M13 -30 L12 -38 L7 -32Z" fill="#ffc9b8"/><circle cx="0" cy="-22" r="14" fill="#f2a65a"/><path d="M0 -35 q-4 8 -8 16 q0 9 8 9 q8 0 8 -9 q-4 -8 -8 -16" fill="#fff"/><circle cx="-6" cy="-24" r="2.3" fill="#3a2a22"/><circle cx="6" cy="-24" r="2.3" fill="#3a2a22"/><circle cx="-10" cy="-18" r="2.4" fill="#ff9f9f" opacity=".7"/><circle cx="10" cy="-18" r="2.4" fill="#ff9f9f" opacity=".7"/><ellipse cx="0" cy="-20" rx="2.6" ry="1.9" fill="#3a2a22"/><ellipse class="mo" cx="0" cy="-14.5" rx="3" ry="2.6" fill="#a33a4a"/></g>`;
  function label(it, acc) {
    const d = M.degOf(it.p), o = M.octOf(it.p), A = acc > 0 ? '♯' : acc < 0 ? '♭' : '', dot = o - 4;
    if (S.label === 'solfege') return A + SOL[d] + (dot > 0 ? "'".repeat(dot) : ','.repeat(-dot));
    if (S.label === 'letter') return A + LETN[d] + o;
    if (S.label === 'numbered') return A + (d + 1) + (dot > 0 ? '̇' : dot < 0 ? '̣' : '');
    if (S.label === 'movable') { const t = M.KS[S.ks].tonic, k = (d - t + 7) % 7, df = acc - (M.KS[S.ks].map[d] || 0); return (df > 0 ? '♯' : df < 0 ? '♭' : '') + SOL[k]; }
    return '';
  }
  // 一小節裡每個拍點的橫向位置：大譜表兩行會對齊
  function slots(bi) {
    const ts = new Set([0]); let end = 0;
    S.parts.forEach(p => { let b = 0; p[bi].forEach(it => { b += M.beats(it, cap()); ts.add(+b.toFixed(4)); }); end = Math.max(end, b); });
    if (end < cap() - 1e-6) ts.add(cap());
    const a = [...ts].sort((x, y) => x - y), w = [0]; for (let i = 1; i < a.length; i++) w.push(w[i - 1] + Math.pow(Math.max(0.16, a[i] - a[i - 1]), 0.62));
    const tot = w[w.length - 1] || 1, map = {}; a.forEach((t, i) => { map[t.toFixed(4)] = w[i] / tot; }); return b => map[(+b.toFixed(4)).toFixed(4)] || 0;
  }
  // opt.print：匯出圖片用（不畫狗狗、按鈕、選取框）
  function draw(W, opt) {
    opt = opt || {}; const P = PAPER[opt.print ? (paper === 'board' ? 'cream' : paper) : paper], ink = P[2], soft = P[3];
    const g = opt.g || Math.max(8.5, Math.min(13.5, W / 74)) * (opt.print ? 1 : zoom), nb = S.parts[0].length, np = S.parts.length, K = M.KS[S.ks], left = (opt.print ? 14 : 48) + (np > 1 ? 16 : 0), x1 = W - 10;
    const headW = first => 3.5 * g + Math.abs(K.n) * 1.05 * g + 0.6 * g + (first && !opt.noTs ? 2.4 * g : 0), minBar = (cap() > 2.5 ? 9 : 7) * g;
    const lyr = S.parts.some(p => p.some(b => b.some(i => i.l))), fit = Math.max(1, Math.floor((x1 - left - headW(true)) / minBar));
    const mpr = Math.max(1, Math.min(S.mpr || 4, S.mpr ? Math.max(fit, Math.floor((x1 - left - headW(true)) / (6.2 * g))) : fit));
    const top = (opt.bare ? opt.up || 3.8 : 5.4) * g, gap = 8.2 * g, bot = (opt.bare ? opt.down || 4 : lyr ? 8 : 6.2) * g, sysH = top + 4 * g + (np > 1 ? gap + 4 * g : 0) + bot, y00 = opt.bare ? 2 : opt.print ? 54 : 6, rows = Math.ceil(nb / mpr), H = y00 + rows * sysH + 8;
    const o = [], hits = [], bars = [], R = [], heads = {};
    if (opt.print && !opt.bare) o.push(`<text x="${W / 2}" y="36" text-anchor="middle" font-size="26" font-weight="900" fill="${ink}">${esc(S.title)}</text><text x="${W - 14}" y="44" text-anchor="end" font-size="13" fill="${ink}">${M.term(S.bpm)[2]}（1 分鐘 ${S.bpm} 拍）</text>`);
    for (let r = 0; r < rows; r++) {
      const y0 = y00 + r * sysH + top, staffY = S.parts.map((_, pi) => y0 + pi * (4 * g + gap)), yb = staffY[np - 1] + 4 * g, mx0 = left + headW(r === 0), bw = (x1 - mx0) / mpr;
      R.push({ y0: y0 - top, staffY, yb, mx0, bw, from: r * mpr, n: Math.min(mpr, nb - r * mpr) });
      const xe = mx0 + bw * Math.min(mpr, nb - r * mpr);
      if (!opt.print) o.push(`<g data-row="${r}" style="cursor:pointer" role="button" tabindex="0" aria-label="播放第 ${r + 1} 列"><circle cx="24" cy="${r1((staffY[0] + yb) / 2)}" r="19" fill="#2fae66"/><path d="M18 ${r1((staffY[0] + yb) / 2 - 9)} l14 9 l-14 9z" fill="#fff"/></g>`);
      S.parts.forEach((_, pi) => {
        const y = staffY[pi], C = clefOf(pi);
        for (let l = 0; l < 5; l++) o.push(line(left, y + l * g, xe, y + l * g, Math.max(1, g * 0.1), ink, 'opacity=".75"'));
        o.push(gl(C === 'B' ? 'F' : 'G', left + 0.45 * g, C === 'B' ? y + g : y + 3 * g, g, ink));
        K.pos.forEach((q, i) => { const a = K.n > 0 ? 'sh' : 'fl', py = y + 4 * g - (C === 'B' ? q - 2 : q) * g / 2; o.push(gl(a, left + 3.55 * g + i * 1.05 * g, py, g, color ? '#d6568c' : ink)); });
        if (!r && !opt.noTs) S.ts.split('/').forEach((n, i) => { const nx = left + (K.n ? 4 : 3.7) * g + Math.abs(K.n) * 1.05 * g; o.push(gl('n' + n, nx, y + (i ? 3 : 1) * g, g, ink)); });
      });
      o.push(line(left, staffY[0], left, yb, g * 0.14, ink));
      if (np > 1) o.push(`<path d="M${r1(left - 0.3 * g)} ${r1(staffY[0])} q${r1(-1.5 * g)} ${r1((yb - staffY[0]) * .25)} ${r1(-0.6 * g)} ${r1((yb - staffY[0]) * .42)} q${r1(.3 * g)} ${r1((yb - staffY[0]) * .05)} ${r1(-.5 * g)} ${r1((yb - staffY[0]) * .08)} q${r1(.8 * g)} ${r1((yb - staffY[0]) * .03)} ${r1(.5 * g)} ${r1((yb - staffY[0]) * .08)} q${r1(-.9 * g)} ${r1((yb - staffY[0]) * .17)} ${r1(.6 * g)} ${r1((yb - staffY[0]) * .42)}" fill="none" stroke="${ink}" stroke-width="${r1(g * .28)}"/>`);
      for (let c = 0; c < R[r].n; c++) {
        const bi = r * mpr + c, bx = mx0 + c * bw, be = bx + bw, mk = S.marks[bi], last = bi === nb - 1;
        bars[bi] = { x: bx, w: bw, r };
        if (selBar === bi && !opt.print) o.push(`<rect x="${r1(bx + 1)}" y="${r1(staffY[0] - .5 * g)}" width="${r1(bw - 2)}" height="${r1(yb - staffY[0] + g)}" rx="10" fill="#ffd75e" opacity=".28"/>`);
        if (!opt.bare) o.push(`<g data-bar="${bi}" style="cursor:pointer"><rect x="${r1(bx)}" y="${r1(staffY[0] - 2.9 * g)}" width="${r1(3.2 * g)}" height="${r1(2.4 * g)}" fill="transparent"/><text x="${r1(bx + .4 * g)}" y="${r1(staffY[0] - .9 * g)}" font-size="${r1(g * 1.15)}" font-weight="800" fill="${selBar === bi && !opt.print ? '#d6568c' : soft}">${bi + 1}</text></g>`);
        // 小節線、反覆記號
        const dots = x => staffY.map(y => `<circle cx="${r1(x)}" cy="${r1(y + 1.5 * g)}" r="${r1(.22 * g)}" fill="${ink}"/><circle cx="${r1(x)}" cy="${r1(y + 2.5 * g)}" r="${r1(.22 * g)}" fill="${ink}"/>`).join('');
        if (mk.rs) o.push(line(bx + .25 * g, staffY[0], bx + .25 * g, yb, g * .5, ink), line(bx + .8 * g, staffY[0], bx + .8 * g, yb, g * .14, ink), dots(bx + 1.25 * g));
        if (mk.re) o.push(line(be - .25 * g, staffY[0], be - .25 * g, yb, g * .5, ink), line(be - .8 * g, staffY[0], be - .8 * g, yb, g * .14, ink), dots(be - 1.25 * g));
        else if (last) o.push(line(be - .25 * g, staffY[0], be - .25 * g, yb, g * .5, ink), line(be - .85 * g, staffY[0], be - .85 * g, yb, g * .14, ink));
        else if (mk.fi || mk.dc || mk.ds) o.push(line(be, staffY[0], be, yb, g * .14, ink), line(be - .4 * g, staffY[0], be - .4 * g, yb, g * .14, ink));
        else o.push(line(be, staffY[0], be, yb, g * .14, ink));
        const yt = staffY[0] - 3 * g;
        ['e1', 'e2'].forEach((e, i) => { if (mk[e]) o.push(`<path d="M${r1(bx + .3 * g)} ${r1(yt + 1.5 * g)} V${r1(yt - .6 * g)} H${r1(be - .3 * g)}" fill="none" stroke="${ink}" stroke-width="${r1(.16 * g)}"/><text x="${r1(bx + .8 * g)}" y="${r1(yt + .9 * g)}" font-size="${r1(1.35 * g)}" font-weight="900" fill="${ink}">${i + 1}.</text>`); });
        if (mk.sg) o.push(gl('sg', bx + 3.4 * g, yt + .8 * g, g, '#d6568c', .8)); if (mk.cd) o.push(gl('cd', bx + 3.2 * g, yt, g, '#d6568c', .8));
        [['fi', 'Fine'], ['dc', 'D.C.'], ['ds', 'D.S.'], ['tc', 'To Coda']].forEach(([m, t]) => { if (mk[m]) o.push(`<text x="${r1(be - .4 * g)}" y="${r1(yt + .5 * g)}" text-anchor="end" font-size="${r1(1.35 * g)}" font-weight="900" font-style="italic" fill="#d6568c">${t}</text>`); });
        const at = slots(bi), pad0 = (mk.rs ? 2.4 : 1.5) * g, use = bw - pad0 - (mk.re ? 1.4 : .5) * g;
        S.parts.forEach((p, pi) => drawBar(o, hits, heads, p[bi], pi, bi, b => bx + pad0 + use * at(b), staffY[pi], g, ink, be));
      }
    }
    curves(o, heads, g, ink, x1, left);
    if (opt.bare) opt.out = { g, rows: R, bars, heads, H };
    lay = opt.print ? lay : { g, rows: R, hits, bars, mpr, W, H, heads, sysH, np };
    const hid = opt.print ? '' : hits.map((h, i) => `<circle class="mu-h" data-h="${i}" cx="${r1(h.x)}" cy="${r1(h.y)}" r="${r1(Math.max(13, g * 1.25))}" fill="transparent"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${r1(H)}" viewBox="0 0 ${W} ${r1(H)}" font-family="'Microsoft JhengHei UI','PingFang TC','Noto Sans TC',sans-serif"><rect width="${W}" height="${r1(H)}" fill="${P[1]}"/>${o.join('')}${opt.print ? '' : `<g id="muGhost" opacity=".45" style="pointer-events:none"></g>${hid}<g id="muDog" style="display:none;pointer-events:none">${DOG(g)}</g>`}</svg>`;
  }
  const beatLen = () => (S.ts === '6/8' || S.ts === '3/8' ? 1.5 : 1);
  function drawBar(o, hits, heads, bar, pi, bi, X, y, g, ink, xEnd) {
    const A = M.accs(bar, S.ks), yb = y + 4 * g, bs = base(pi), lw = g * .13; let b = 0; const N = bar.map((it, i) => { const t = b; b += M.beats(it, cap()); return { it, i, t, x: X(t), pos: it.r ? 4 : it.p - bs, y: it.r ? y + 2 * g : yb - (it.p - bs) * g / 2, acc: A[i] }; });
    // 分組：同一拍裡相鄰的八分、十六分音符牽手
    const grp = []; let cur = null;
    N.forEach(n => { const k = !n.it.r && (n.it.k === 'e' || n.it.k === 's'); const key = n.it.t ? 't' + (n.i - n.it.t) : Math.floor(n.t / beatLen() + 1e-6); if (k && cur && cur.key === key) cur.a.push(n); else if (k) { cur = { key, a: [n] }; grp.push(cur); } else cur = null; });
    N.forEach(n => { n.up = n.pos < 4; }); grp.forEach(G => { if (G.a.length > 1) { const far = G.a.reduce((m, n) => (Math.abs(n.pos - 4) > Math.abs(m) ? n.pos - 4 : m), 0), up = far <= 0; G.a.forEach(n => { n.up = up; n.beam = G; }); } });
    const hw = gw('hq', g);
    N.forEach(n => {
      const it = n.it, c = it.r ? ink : color ? (paper === 'board' ? LIGHT[M.degOf(it.p)] : COL[M.degOf(it.p)]) : ink, q = [], key = `${pi}-${bi}-${n.i}`, on = sel && sel.pt === pi && sel.bar === bi && sel.i === n.i;
      if (on) q.push(`<circle cx="${r1(n.x + hw / 2)}" cy="${r1(n.y)}" r="${r1(1.5 * g)}" fill="#ffd75e" opacity=".75"/>`);
      if (it.r) { const gn = { w: 'rw', h: 'rh', q: 'rq', e: 'r8', s: 'r16' }[it.k], whole = it.k === 'w' && !it.d && bar.length === 1, rx = whole ? (n.x + xEnd) / 2 - g : n.x; n.x = rx; q.push(gl(gn, rx, it.k === 'w' ? y + g : y + 2 * g, g, ink)); if (it.d) q.push(`<circle cx="${r1(rx + gw(gn, g) + .5 * g)}" cy="${r1(y + 1.5 * g)}" r="${r1(.22 * g)}" fill="${ink}"/>`); }
      else {
        const w = it.k === 'w' ? gw('hw', g) : hw;
        for (let p = -2; p >= n.pos; p -= 2) q.push(line(n.x - .4 * g, yb - p * g / 2, n.x + w + .4 * g, yb - p * g / 2, g * .15, ink));
        for (let p = 10; p <= n.pos; p += 2) q.push(line(n.x - .4 * g, yb - p * g / 2, n.x + w + .4 * g, yb - p * g / 2, g * .15, ink));
        if (it.a !== null && it.a !== undefined) { const a = it.a > 0 ? 'sh' : it.a < 0 ? 'fl' : 'na'; q.push(gl(a, n.x - gw(a, g) - .22 * g, n.y, g, c)); }
        q.push(gl(it.k === 'w' ? 'hw' : it.k === 'h' ? 'hh' : 'hq', n.x, n.y, g, c));
        if (it.d) q.push(`<circle cx="${r1(n.x + w + .5 * g)}" cy="${r1(n.y - (n.pos % 2 ? 0 : g / 2))}" r="${r1(.22 * g)}" fill="${c}"/>`);
        n.sx = n.up ? n.x + hw - lw / 2 : n.x + lw / 2;
        if (it.k !== 'w' && !n.beam) {
          let L = 3.5 * g; if (n.up && n.pos < -3) L = Math.max(L, (4 - n.pos) * g / 2); if (!n.up && n.pos > 11) L = Math.max(L, (n.pos - 4) * g / 2);
          const ye = n.up ? n.y - L : n.y + L; n.ye = ye; q.push(line(n.sx, n.y + (n.up ? -.15 : .15) * g, n.sx, ye, lw, c));
          if (it.k === 'e' || it.k === 's') q.push(gl((it.k === 'e' ? 'f8' : 'f16') + (n.up ? 'u' : 'd'), n.sx - lw / 2, ye, g, c));
        }
        if (it.t && !n.beam && it.t === 2) q.push(`<text x="${r1(n.x)}" y="${r1(y - g)}" font-size="${r1(1.3 * g)}" font-style="italic" font-weight="900" fill="${ink}">3</text>`);
        const lb = label(it, n.acc), ly = Math.max(yb + 2.6 * g, n.y + 1.95 * g + (n.up ? .7 * g * ['s', 't', 'a'].filter(m => it.f.includes(m)).length : 0));
        if (lb) q.push(`<text x="${r1(n.x + w / 2)}" y="${r1(ly)}" text-anchor="middle" font-size="${r1((lb.length > 3 ? 1.02 : 1.16) * g)}" font-weight="900" fill="${c}">${esc(lb)}</text>`);
        if (it.l) q.push(`<text x="${r1(n.x + w / 2)}" y="${r1(yb + 7 * g)}" text-anchor="middle" font-size="${r1(1.5 * g)}" font-weight="700" fill="${ink}">${esc(it.l)}</text>`);
      }
      // 表情記號
      const cx = n.x + hw / 2; let ya = it.r ? y - .6 * g : n.up ? n.y + 1.05 * g : n.y - 1.05 * g; const sg = it.r ? -1 : n.up ? 1 : -1;
      if (!it.r) { if (it.f.includes('s')) { q.push(`<circle cx="${r1(cx)}" cy="${r1(ya)}" r="${r1(.24 * g)}" fill="${ink}"/>`); ya += sg * .7 * g; } if (it.f.includes('t')) { q.push(line(cx - .65 * g, ya, cx + .65 * g, ya, g * .2, ink)); ya += sg * .75 * g; } if (it.f.includes('a')) { q.push(gl('ac', cx - gw('ac', g) / 2, ya + (sg > 0 ? g * .7 : g * .2), g, ink)); ya += sg * 1.1 * g; } }
      const yup = Math.min(y - .9 * g, (it.r ? y : n.up ? (n.ye || n.y - 3.5 * g) : n.y) - 1.0 * g);
      if (it.f.includes('f')) q.push(gl('fe', cx - gw('fe', g) / 2, yup, g, '#d6568c'));
      if (it.f.includes('b')) q.push(gl('br', cx + 1.5 * g, y - .5 * g, g, '#d6568c', 1.3));
      const yd = Math.max(yb + 4.9 * g, n.y + 3.9 * g);
      if (it.y) { let dx = n.x - .2 * g; [...it.y].forEach(ch => { const k = { p: 'dp', m: 'dm', f: 'df' }[ch]; q.push(gl(k, dx, yd, g, '#d6568c')); dx += gw(k, g) * .93; }); n.dx = dx; }
      ['<', '>'].forEach(h => { if (it.f.includes(h)) { const hx0 = (it.y ? n.dx : n.x) + .6 * g, nx = N.slice(n.i + 1).find(m => m.it.y || /[<>]/.test(m.it.f)), hx1 = Math.max(hx0 + 2 * g, (nx ? nx.x : xEnd) - .8 * g), hh = .55 * g, hy = yd - .5 * g; q.push(h === '<' ? `<path d="M${r1(hx1)} ${r1(hy - hh)} L${r1(hx0)} ${r1(hy)} L${r1(hx1)} ${r1(hy + hh)}" fill="none" stroke="#d6568c" stroke-width="${r1(.17 * g)}"/>` : `<path d="M${r1(hx0)} ${r1(hy - hh)} L${r1(hx1)} ${r1(hy)} L${r1(hx0)} ${r1(hy + hh)}" fill="none" stroke="#d6568c" stroke-width="${r1(.17 * g)}"/>`); } });
      o.push(`<g class="mu-n" data-n="${key}">${q.join('')}</g>`);
      hits.push({ pt: pi, bar: bi, i: n.i, x: it.r ? n.x + .6 * g : cx, y: n.y, t: n.t }); heads[key] = { x: cx, y: n.y, up: n.up, top: y, c, hi: n.up && it.k !== 'w' && !it.r ? (n.ye || n.y - 3.6 * g) : n.y - .8 * g };
    });
    grp.forEach(G => {
      const a = G.a; if (a.length < 2) return; const up = a[0].up, s = up ? -1 : 1, f = a[0], l = a[a.length - 1]; let y0 = f.y + s * 3.3 * g, y1 = l.y + s * 3.3 * g; const mid = (y0 + y1) / 2, dy = M.clamp(y1 - y0, -1.1 * g, 1.1 * g); y0 = mid - dy / 2; y1 = mid + dy / 2;
      const at = x => y0 + (y1 - y0) * (x - f.sx) / ((l.sx - f.sx) || 1); let sh = 0; a.forEach(n => { const need = n.y + s * 2.7 * g, v = at(n.sx); sh = up ? Math.min(sh, need - v) : Math.max(sh, need - v); }); y0 += sh; y1 += sh; const th = .5 * g * -s;
      const beam = (xa, xb, k) => { const off = k * .78 * g * -s, ya = at(xa) + off, yz = at(xb) + off; return `<path d="M${r1(xa)} ${r1(ya)} L${r1(xb)} ${r1(yz)} V${r1(yz + th)} L${r1(xa)} ${r1(ya + th)}Z" fill="${ink}"/>`; };
      a.forEach((n, i) => { o.push(line(n.sx, n.y + s * .15 * g, n.sx, at(n.sx), lw, color ? heads[`${pi}-${bi}-${n.i}`].c : ink)); if (n.it.k === 's') { const nx = a[i + 1], pv = a[i - 1]; if (nx && nx.it.k === 's') o.push(beam(n.sx - lw / 2, nx.sx + lw / 2, 1)); else if (!pv || pv.it.k !== 's') o.push(pv ? beam(n.sx - 1.1 * g, n.sx + lw / 2, 1) : beam(n.sx - lw / 2, n.sx + 1.1 * g, 1)); } });
      o.push(beam(f.sx - lw / 2, l.sx + lw / 2, 0));
      if (a[0].it.t) o.push(`<text x="${r1((f.sx + l.sx) / 2)}" y="${r1(up ? Math.min(y0, y1) - .5 * g : Math.max(y0, y1) + 1.4 * g)}" text-anchor="middle" font-size="${r1(1.35 * g)}" font-style="italic" font-weight="900" fill="${ink}">3</text>`);
    });
  }
  const LIGHT = ['#ff9a9d', '#ffbe6b', '#ffe066', '#8ce99a', '#7fe3ee', '#a5bcff', '#dcb4ff'];
  // 連結線、圓滑線：連續有「(」的音畫成一條長的；換列時分兩段
  function curves(o, heads, g, ink, x1, left) {
    S.parts.forEach((p, pi) => {
      const seq = []; p.forEach((b, bi) => { const A = M.accs(b, S.ks); b.forEach((it, i) => seq.push({ it, k: `${pi}-${bi}-${i}`, m: it.r ? 0 : M.midiOf(it.p, A[i]) })); });
      const arc = (a, z, tie) => { const A = heads[a.k], Z = heads[z.k]; if (!A || !Z) return; const s = tie && A.up ? 1 : -1, one = (xa, ya, xb, yb) => { const h = s * Math.min(2.2 * g, .7 * g + (xb - xa) * .09), my = (s > 0 ? Math.max(ya, yb) : Math.min(ya, yb)) + h; o.push(`<path d="M${r1(xa)} ${r1(ya)} Q${r1((xa + xb) / 2)} ${r1(my + s * .5 * g)} ${r1(xb)} ${r1(yb)} Q${r1((xa + xb) / 2)} ${r1(my + s * .15 * g)} ${r1(xa)} ${r1(ya)}Z" fill="${ink}" stroke="${ink}" stroke-width="${r1(.07 * g)}"/>`); }; const ya = tie ? A.y + s * .95 * g : A.hi - .45 * g, yz = tie ? Z.y + s * .95 * g : Z.hi - .45 * g; if (Math.abs(A.top - Z.top) < 1) one(A.x, ya, Z.x, yz); else { one(A.x, ya, x1, ya); one(left + 4 * g, yz, Z.x, yz); } };
      let i = 0; while (i < seq.length - 1) { const a = seq[i]; if (!a.it.f.includes('(') || seq[i + 1].it.r) { i++; continue; } if (seq[i + 1].m === a.m) { arc(a, seq[i + 1], true); i++; continue; } let j = i; while (j < seq.length - 1 && seq[j].it.f.includes('(') && !seq[j + 1].it.r && seq[j + 1].m !== seq[j].m) j++; arc(a, seq[j]); i = j; }
    });
  }

  // ── 編輯 ──
  // 別的教室（樂理小教室）要畫一小段五線譜時用：回傳 { svg, lay }
  function mini(score, W, o) {
    const k = [S, sel, selBar, color, paper, lay], opt = Object.assign({ print: true, bare: true }, o); S = score; sel = null; selBar = -1; color = opt.color !== false; paper = 'cream'; let svg = '';
    try { svg = draw(W, opt); } finally { [S, sel, selBar, color, paper, lay] = k; } return { svg, lay: opt.out };
  }
  const snap = () => M.pack(S);
  function change(fn) { const b = snap(); if (fn() === false) return false; const a = snap(); if (a === b) { paint(); return true; } undo.push(b); if (undo.length > 80) undo.shift(); redo = []; dirty = true; later(); paint(); return true; }
  function back(from, to) { if (!from.length) return; stop(); to.push(snap()); S = M.unpack(from.pop()); sel = null; selBar = Math.min(selBar, S.parts[0].length - 1); dirty = true; later(); ui(); }
  function later() { clearTimeout(saveT); saveT = setTimeout(keep, 1500); }
  // 草稿：沒有按存檔，也會記住上次做到哪裡
  function keep() { clearTimeout(saveT); if (!dirty || !api || api.who() !== who0) return; const o = store(), d = snap(); dirty = false; if (d.length > 14000) return; o._d = { u: Date.now(), d, i: id === '_d' ? '' : id }; api.save(); }
  const grow = n => { const c = S.parts[0].length, k = Math.min(M.MAXBAR, c + n) - c; for (let i = 0; i < k; i++) { S.parts.forEach(p => p.push([])); S.marks.push({}); } return k > 0; };
  const mk = (v, p, r) => ({ k: v[0], d: v.includes('.') ? 1 : 0, r: r ? 1 : 0, p: r ? 0 : p, a: null, t: 0, f: '', y: '', l: '' });
  function items(p) {   // 目前的工具會放下哪些音符
    const v = tool.v; if (tool.g === 'rest') return [mk(v[1], 0, true)];
    if (v === 'ee' || v === 'ssss') return [...v].map(k => mk(k, p)); if (v === 'eet') return [1, 2, 3].map(t => Object.assign(mk('e', p), { t })); return [mk(v, p)];
  }
  const nice = v => { const n = Math.round(v * 100) / 100, w = Math.floor(n + 1e-6), f = n - w; return f < .01 ? String(w) : Math.abs(f - .5) < .01 ? (w ? w + ' 拍半' : '半拍') : String(n); };
  function room(pt, bi, its) {
    const bar = S.parts[pt][bi], used = M.sum(bar, cap()), c6 = S.ts === '6/8' || S.ts === '3/8' ? 2 : 1, need = its.length === 1 && its[0].r && its[0].k === 'w' ? (bar.length ? 99 : cap()) : M.sum(its, cap());
    if (used + need > cap() + 1e-6) { msg(bar.length && used > cap() - .01 ? `第 ${bi + 1} 小節已經滿了（${nice(cap() * c6)} 拍），放到別的小節吧！` : `放不下！第 ${bi + 1} 小節只剩 ${nice((cap() - used) * c6)}${/拍/.test(nice((cap() - used) * c6)) ? '' : ' 拍'}，換短一點的音符試試看。`); return false; } return true;
  }
  const hear = (it, bi, pt) => { if (it.r) return; const b = S.parts[pt][bi], i = b.indexOf(it); M.note(S.inst, M.midiOf(it.p, i >= 0 ? M.accs(b, S.ks)[i] : (M.KS[S.ks].map[M.degOf(it.p)] || 0)), .42); };
  function put(pt, bi, at, p, acc) {
    const its = items(M.clamp(p, base(pt) - 7, base(pt) + 15)); if (!room(pt, bi, its)) return false;
    return change(() => { const b = S.parts[pt][bi]; while (at > 0 && at < b.length && b[at].t > 1) at++; b.splice(at, 0, ...its); if (acc !== undefined && !its[0].r && M.accs(b, S.ks)[at] !== acc) its[0].a = acc; sel = { pt, bar: bi, i: at + its.length - 1 }; selBar = -1; hear(its[0], bi, pt); });
  }
  function del(s) { const b = S.parts[s.pt][s.bar], it = b[s.i]; change(() => { if (it.t) b.splice(s.i - it.t + 1, 3); else b.splice(s.i, 1); sel = null; }); }
  function mark(h) {   // 把升降、表情、強弱蓋在一個音上
    const it = S.parts[h.pt][h.bar][h.i], v = tool.v; sel = { pt: h.pt, bar: h.bar, i: h.i }; selBar = -1;
    change(() => {
      if (it.r && !'fb'.includes(v)) { msg('這是休止符，選一個音符喔！'); return false; }
      if (tool.g === 'acc' && '^_='.includes(v)) { const a = { '^': 1, _: -1, '=': 0 }[v]; it.a = it.a === a ? null : a; hear(it, h.bar, h.pt); return true; }
      if (tool.g === 'dyn' && M.DYN[v]) { it.y = it.y === v ? '' : v; return true; }
      it.f = it.f.includes(v) ? it.f.replace(v, '') : (v === '<' ? it.f.replace('>', '') : v === '>' ? it.f.replace('<', '') : it.f) + v; return true;
    });
  }
  function move(d) { if (!sel) return; const it = S.parts[sel.pt][sel.bar][sel.i]; if (it.r) return; const p = M.clamp(it.p + d, base(sel.pt) - 7, base(sel.pt) + 15); if (p !== it.p) change(() => { it.p = p; it.a = null; hear(it, sel.bar, sel.pt); }); }
  function barMark(bi) { const v = tool.v, m = S.marks[bi]; selBar = bi; sel = null; change(() => { if (m[v]) delete m[v]; else { m[v] = 1; if (v === 'e1') delete m.e2; if (v === 'e2') delete m.e1; if (v === 'dc') delete m.ds; if (v === 'ds') delete m.dc; } }); }
  // 小鋼琴：接在選到的音後面；滿了就放下一小節
  function press(midi) {
    const flat = M.KS[S.ks].n < 0, pc = midi % 12; let d = M.SEMI.indexOf(pc), acc = 0; if (d < 0) { acc = flat ? -1 : 1; d = M.SEMI.indexOf((pc - acc + 12) % 12); }
    const o = Math.floor((midi - acc) / 12) - 1, p = d - 2 + (o - 4) * 7, pt = sel ? sel.pt : S.clef === 'G' && midi < 60 ? 1 : 0;
    if (tool.g !== 'note') { tool = { g: 'note', v: 'q' }; tab = 'note'; pal(); }
    const its = items(p), need = M.sum(its, cap()); let bi = sel ? sel.bar : S.parts[pt].reduce((m, b, i) => (b.length ? i : m), 0), at = sel ? sel.i + 1 : S.parts[pt][bi].length;
    if (M.sum(S.parts[pt][bi], cap()) + need > cap() + 1e-6) { let j = bi + 1; if (j < S.parts[0].length && S.parts[pt][j].length && M.sum(S.parts[pt][j], cap()) + need > cap() + 1e-6) { M.note(S.inst, midi, .4); msg(`第 ${bi + 1} 小節放不下這個音了。`); return; } if (j >= S.parts[0].length && !grow(4)) { msg('這首歌已經很長囉！'); return; } bi = j; at = S.parts[pt][bi].length ? 0 : 0; }
    put(pt, bi, at, p, acc); show(bi);
  }
  // 換拍號：放不下就把整首重新分小節，太長的音用連結線接起來
  const LENS = [['w', 0, 4], ['h', 1, 3], ['h', 0, 2], ['q', 1, 1.5], ['q', 0, 1], ['e', 1, .75], ['e', 0, .5], ['s', 0, .25]];
  const split = n => { const a = []; LENS.forEach(l => { while (n >= l[2] - 1e-6) { a.push(l); n -= l[2]; } }); return a; };
  function setTs(ts) {
    const old = cap(), nc = M.capOf(ts);
    change(() => {
      if (S.parts.every(p => p.every(b => M.sum(b, old) <= nc + 1e-6))) { S.ts = ts; return; }
      S.parts = S.parts.map(p => { const out = [[]]; let u = 0; const nx = () => { out.push([]); u = 0; }; let end = p.reduce((m, b, i) => (b.length ? i : m), -1);
        p.slice(0, end + 1).forEach(b => b.forEach(it => { if (it.t) { if (it.t === 1 && u + 1 > nc + 1e-6) { split(nc - u).forEach(l => out[out.length - 1].push(Object.assign(mk(l[0], 0, true), { d: l[1] }))); nx(); } out[out.length - 1].push(it); u += 1 / 3; if (u > nc - 1e-4) nx(); return; }
          let n = M.beats(it, old), first = true; while (n > 1e-6) { const q = Math.min(n, nc - u), ls = split(q); ls.forEach((l, i) => { const more = n - q > 1e-6 || i < ls.length - 1; const c = Object.assign({}, it, { k: l[0], d: l[1] }); if (!first) { c.l = ''; c.y = ''; c.f = ''; } if (it.r) c.f = ''; else if (more && !c.f.includes('(')) c.f += '('; first = false; out[out.length - 1].push(c); }); u += q; n -= q; if (u > nc - 1e-6) nx(); } })); return out.slice(0, M.MAXBAR); });
      const n = Math.max(...S.parts.map(p => p.length)); S.parts.forEach(p => { while (p.length < n) p.push([]); }); S.marks = Array.from({ length: n }, () => ({})); S.ts = ts; sel = null; selBar = -1; msg('小節重新分好了！太長的音用連結線接起來。');
    }); ui();
  }
  async function setClef(c) {
    if (c === S.clef) return; const o = S.clef;
    if (o === 'G' && S.parts[c === 'T' ? 1 : 0].some(b => b.length) && !(await ask(`換成只有${c === 'T' ? '高' : '低'}音譜號，${c === 'T' ? '下' : '上'}面那一行會不見，可以嗎？`))) { ui(); return; }
    change(() => {
      const n = S.parts[0].length, emp = () => Array.from({ length: n }, () => []), sh = d => b => b.map(it => (it.r ? it : Object.assign({}, it, { p: M.clamp(it.p + d, M.PMIN, M.PMAX) })));
      if (c === 'G') S.parts = o === 'T' ? [S.parts[0], emp()] : [emp(), S.parts[0]];
      else if (o === 'G') S.parts = [S.parts[c === 'T' ? 0 : 1]];
      else S.parts = [S.parts[0].map(sh(c === 'B' ? -14 : 14))];
      S.clef = c; sel = null;
      if (o !== 'G' && c !== 'G' && S.parts[0].some(b => b.length)) msg(c === 'B' ? '低音譜號是低低的聲音，整首幫你降低兩個八度囉！' : '高音譜號是高高的聲音，整首幫你升高兩個八度囉！');
    }); ui();
  }
  const ask = m => (window.PuppyAsk ? window.PuppyAsk(m) : Promise.resolve(window.confirm(m)));   // eslint-disable-line no-alert
  // 靈感骰子：在空的小節放兩小節好聽的音（只用 Do Re Mi Sol La，怎麼放都不難聽）
  function dice() {
    const pt = 0, p0 = S.parts[pt]; let bi = p0.reduce((m, b, i) => (b.length ? i + 1 : m), 0); if (bi + 1 >= p0.length && !grow(4) && bi + 1 >= p0.length) { msg('這首歌已經很長囉！'); return; }
    const C = cap(), pats = { 4: ['q q q q', 'q e e q q', 'e e q e e q', 'q. e q q', 'h q q'], 3: S.ts === '6/8' ? ['q e q e', 'e e e q e', 'q. e e e'] : ['q q q', 'q e e q', 'h q', 'q. e q'], 2: ['q q', 'e e q', 'q e e', 'e e e e'], 1.5: ['q e', 'e e e'] }[C], fin = { 4: 'q q h', 3: S.ts === '6/8' ? 'q e q.' : 'q h', 2: 'h', 1.5: 'q.' }[C];
    const six = [0, 1, 2, 4, 5, 7, 8, 9], t = M.KS[S.ks].tonic, lo = base(pt) + (clefOf(pt) === 'B' ? -4 : -2), root = lo + ((t - M.degOf(lo)) % 7 + 7) % 7; let k = Math.floor(Math.random() * 5); const rnd = a => a[Math.floor(Math.random() * a.length)];
    change(() => { [rnd(pats), fin].forEach((pt2, j) => { const a = pt2.split(' '); p0[bi + j] = a.map((v, i) => { k = M.clamp(k + rnd([-2, -1, -1, 1, 1, 2]), 0, six.length - 1); const q = j && i === a.length - 1 ? rnd([0, 0, 4]) : six[k]; return mk(v, M.clamp(root + q, base(pt) - 5, base(pt) + 12)); }); }); sel = null; selBar = bi; });
    show(bi); play(bi, bi + 1);
  }

  // ── 播放 ──
  function stop() { if (pl) { const p = pl; pl = null; p.stop(); } }
  function play(from, to) {
    stop(); const key = {}; let act = '', hop = null, lastRow = -1;
    const svg = $('.mu-paper svg'), dog = svg.querySelector('#muDog'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const me = M.play(S, { from: from || 0, to, metro }, {
      frame(t, TL) {
        const sq = TL.bars.findIndex(b => t < b.t1); if (sq < 0 || t < 0) return; const E = key[sq] || (key[sq] = TL.ev.filter(e => e.seq === sq));
        const now = E.filter(e => e.t0 <= t && t < e.t1), a = now.map(e => `${e.part}-${e.bar}-${e.i}`).join();
        if (t < TL.lead) { tip(`<b>預備…</b> ${TL.clicks.filter(c => c.t <= t).length}`); return; }
        if (a !== act) {
          svg.querySelectorAll('.now').forEach(x => x.classList.remove('now')); now.forEach(e => { const x = svg.querySelector(`[data-n="${e.part}-${e.bar}-${e.i}"]`); if (x) x.classList.add('now'); }); act = a;
          const e = now.find(x => x.part === 0) || now[0]; if (e) { const h = lay.heads[`${e.part}-${e.bar}-${e.i}`], r = lay.bars[e.bar].r, to2 = { x: h.x, y: lay.rows[r].staffY[0] - .9 * lay.g }; hop = { a: hop && hop.r === r ? hop.b : to2, b: to2, r, t0: e.t0, sing: !!e.midi, len: Math.min(.22, e.t1 - e.t0) }; if (e.midi || e.tied) info(S.parts[e.part][e.bar][e.i], e.part, e.bar, e.i); if (r !== lastRow) { lastRow = r; show(e.bar, true); } }
        }
        if (hop) { const k = still ? 1 : M.clamp((t - hop.t0) / hop.len, 0, 1), x = hop.a.x + (hop.b.x - hop.a.x) * k, y = hop.a.y + (hop.b.y - hop.a.y) * k - (still ? 0 : Math.sin(k * Math.PI) * 1.6 * lay.g); dog.style.display = ''; dog.setAttribute('transform', `translate(${r1(x)} ${r1(y)})`); dog.querySelector('.mo').setAttribute('ry', hop.sing ? 4 : 1); }
      },
      end(done) { if (pl && pl !== me) return; pl = null; const s = $('.mu-paper svg'); if (s) { s.querySelectorAll('.now').forEach(x => x.classList.remove('now')); const d = s.querySelector('#muDog'); if (d) d.style.display = 'none'; } btns(); tipNow(); if (done && to === undefined && api.cheer) api.cheer(S.title); }
    });
    if (!me) { msg('還沒有音符喔！先選一個音符，再按五線譜。'); return; } pl = me; btns();
  }
  function show(bi, smooth) { const p = $('.mu-paper'), r = lay && lay.bars[bi] && lay.rows[lay.bars[bi].r]; if (!p || !r) return; const a = r.y0, z = a + lay.sysH; if (a < p.scrollTop || z > p.scrollTop + p.clientHeight) p.scrollTo({ top: Math.max(0, a - 6), behavior: smooth ? 'smooth' : 'auto' }); }

  // ── 畫面 ──
  const ICO = (g, v) => {   // 工具按鈕上的小圖
    const c = '#4a3b62', G = 9.5, w = 62, h = 52, b = (x, y, n) => gl(n, x, y, G, c), st = (x, y) => line(x + gw('hq', G) - .6, y, x + gw('hq', G) - .6, y - 3.3 * G, 1.3, c), dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${c}"/>`; let s = '';
    if (g === 'note') { const y = 43, x = 25; if (v === 'ee' || v === 'ssss' || v === 'eet') { const n = v === 'ee' ? 2 : v === 'eet' ? 3 : 4, d = v === 'ee' ? 20 : 14, x0 = 31 - (n - 1) * d / 2 - 5; for (let i = 0; i < n; i++) s += b(x0 + i * d, y, 'hq') + st(x0 + i * d, y); const xa = x0 + gw('hq', G) - 1.2, xb = xa + (n - 1) * d + 1.2; s += `<rect x="${r1(xa)}" y="11" width="${r1(xb - xa)}" height="4.6" fill="${c}"/>`; if (v === 'ssss') s += `<rect x="${r1(xa)}" y="18.5" width="${r1(xb - xa)}" height="4.6" fill="${c}"/>`; if (v === 'eet') s += `<text x="${r1((xa + xb) / 2)}" y="9" font-size="12" font-weight="900" font-style="italic" text-anchor="middle" fill="${c}">3</text>`; } else { s = b(x, y, v[0] === 'w' ? 'hw' : v[0] === 'h' ? 'hh' : 'hq'); if (v[0] !== 'w') s += st(x, y); if (v[0] === 'e' || v[0] === 's') s += b(x + gw('hq', G) - 1.2, y - 3.3 * G, v[0] === 'e' ? 'f8u' : 'f16u'); if (v[1]) s += dot(x + 17, y - 2); } }
    else if (g === 'rest') { const n = { w: 'rw', h: 'rh', q: 'rq', e: 'r8', s: 'r16' }[v[1]]; if ('wh'.includes(v[1])) s = line(14, v[1] === 'w' ? 24 : 32, 48, v[1] === 'w' ? 24 : 32, 1.3, c); s += gl(n, 31 - gw(n, 12) / 2, v[1] === 'w' ? 24 : v[1] === 'h' ? 32 : 28, 12, c); }
    else if (g === 'acc') { const n = { '^': 'sh', _: 'fl', '=': 'na' }[v]; if (n) s = gl(n, 31 - gw(n, 15) / 2, 30, 15, c); else if (v === '(') s = b(10, 26, 'hq') + b(40, 26, 'hq') + `<path d="M15 34 Q31 48 46 34 Q31 44 15 34Z" fill="${c}" stroke="${c}"/>`; else if (v === 'b') s = gl('br', 26, 32, 22, c); else if (v === 'f') s = gl('fe', 31 - gw('fe', 14) / 2, 34, 14, c); else s = b(25, 24, 'hq') + (v === 's' ? dot(31, 37) : v === 't' ? line(24, 38, 38, 38, 2.4, c) : b(31 - gw('ac', G) / 2, 44, 'ac')); }
    else if (g === 'dyn') { if (M.DYN[v]) { const a = [...v].map(x => ({ p: 'dp', m: 'dm', f: 'df' }[x])), W2 = a.reduce((q, x) => q + gw(x, 13) * .93, 0); let x = 31 - W2 / 2; a.forEach(k => { s += gl(k, x, 32, 13, c); x += gw(k, 13) * .93; }); } else s = `<path d="${v === '<' ? 'M52 16 L10 27 L52 38' : 'M10 16 L52 27 L10 38'}" fill="none" stroke="${c}" stroke-width="2.4"/>`; }
    else { const B = (x, w2) => `<rect x="${x}" y="10" width="${w2}" height="34" fill="${c}"/>`; if (v === 'rs') s = B(18, 6) + B(27, 1.8) + dot(35, 21) + dot(35, 33); else if (v === 're') s = B(38, 6) + B(33, 1.8) + dot(26, 21) + dot(26, 33); else if (v === 'e1' || v === 'e2') s = `<path d="M12 34 V14 H54" fill="none" stroke="${c}" stroke-width="2.4"/><text x="18" y="34" font-size="17" font-weight="900" fill="${c}">${v[1]}.</text>`; else if (v === 'sg' || v === 'cd') s = gl(v, 31 - gw(v, 11) / 2, v === 'sg' ? 42 : 42, 11, c); else s = `<text x="31" y="34" font-size="${v === 'tc' ? 13 : 19}" font-weight="900" font-style="italic" text-anchor="middle" fill="${c}">${{ fi: 'Fine', dc: 'D.C.', ds: 'D.S.', tc: 'To Coda' }[v]}</text>`; }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
  };
  const opts = (a, v) => a.map(x => `<option value="${x[0]}"${String(x[0]) === String(v) ? ' selected' : ''}>${x[1]}</option>`).join('');
  const chip = (ico, k, a, v, c, t) => `<label class="mu-chip" style="--c:${c}" title="${t}"><span aria-hidden="true">${ico}</span><select data-set="${k}" aria-label="${t}">${opts(a, v)}</select></label>`;
  function ui() {
    if (!pane) return; css();
    pane.innerHTML = `<div class="mu"><div class="mu-r ar2-top" data-bug="音樂創作"><button class="mu-b" data-a="home">◀ 綜合教室</button><input class="mu-t" maxlength="30" value="${esc(S.title)}" aria-label="歌名"><button class="mu-b go" data-a="play">▶ 播放</button><button class="mu-b" data-a="undo" aria-label="上一步">↩</button><button class="mu-b" data-a="redo" aria-label="下一步">↪</button></div>
      <div class="mu-r mu-l"><button class="mu-b p" data-a="songs">🎶 範例歌曲</button><button class="mu-b y" data-a="mine">📚 我的作品</button><button class="mu-b b" data-a="save">💾 存起來</button><button class="mu-b" data-a="dice">🎲 給我靈感</button><button class="mu-b" data-a="lyric">🎤 歌詞</button><button class="mu-b" data-a="dic">📖 音樂小百科</button><button class="mu-b" data-a="more">⋯ 更多</button></div>
      <div class="mu-r mu-l">${chip('', 'inst', M.INST.map(i => [i[0], `${i[1]} ${i[2]}`]), S.inst, '#ffe9c9', '樂器')}<span class="mu-chip" style="--c:#dff3ff"><select data-set="term" aria-label="速度">${opts(M.TERMS.map(t => [t[0], `${t[2]} ${t[1]}`]), M.term(S.bpm)[0])}</select><input type="range" min="40" max="200" value="${S.bpm}" data-bpm aria-label="每分鐘幾拍"><b data-bpmt style="min-width:2.2em">${S.bpm}</b></span>
        ${chip('', 'clef', [['T', '高音譜號'], ['B', '低音譜號'], ['G', '大譜表']], S.clef, '#ffe3ee', '譜號')}${chip('', 'ts', Object.keys(M.TS).map(t => [t, t + ' 拍']), S.ts, '#e9f7df', '拍號')}${chip('', 'ks', Object.keys(M.KS).map(k => [k, M.KS[k].name]), S.ks, '#efe6ff', '調號')}${chip('🔤', 'label', [['solfege', 'Do Re Mi'], ['numbered', '簡譜 1 2 3'], ['letter', '音名 C D E'], ['movable', '首調唱名'], ['none', '不寫，考自己']], S.label, '#fff6cf', '音符下面寫什麼')}${chip('📏', 'mpr', [[0, '一列自動'], [2, '2 小節'], [3, '3 小節'], [4, '4 小節'], [5, '5 小節'], [6, '6 小節'], [8, '8 小節']], S.mpr, '#e5f8f6', '一列幾小節')}<button class="mu-b" data-a="metro"></button></div>
      <div class="mu-tabs" role="tablist"></div><div class="mu-pal"></div><div class="mu-tip"></div><div class="mu-paper"></div><div class="mu-kb"></div>
      <div class="mu-r" style="margin:10px 0 0"><button class="mu-b" data-a="add">➕ 加 4 小節</button><button class="mu-b" data-a="keys">🎹 小鋼琴</button><button class="mu-b" data-a="zi">🔍 放大</button><button class="mu-b" data-a="zo">縮小</button><button class="mu-b" data-a="color"></button><span class="mu-chip" style="--c:#fff">🎨<select data-paper aria-label="紙張顏色">${opts(Object.keys(PAPER).map(k => [k, PAPER[k][0]]), paper)}</select></span></div></div>`;
    pane.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => act(b.dataset.a)));
    $('.mu-t').addEventListener('change', e => change(() => { S.title = e.target.value.replace(/[<>]/g, '').trim().slice(0, 30) || '我的曲子'; e.target.value = S.title; }));
    pane.querySelectorAll('[data-set]').forEach(x => x.addEventListener('change', () => { const k = x.dataset.set, v = x.value; stop(); if (k === 'ts') return setTs(v); if (k === 'clef') return setClef(v); change(() => { if (k === 'term') S.bpm = +v; else if (k === 'mpr') S.mpr = +v; else S[k] = v; }); if (k === 'term') { $('[data-bpm]').value = S.bpm; $('[data-bpmt]').textContent = S.bpm; } if (k === 'inst') M.note(S.inst, 72, .6); if (k === 'ks') tip(`<b>${M.KS[v].name}</b>　${M.KS[v].sub}`); if (k === 'term') tip(`<b>${M.term(S.bpm)[1]}</b> ${M.term(S.bpm)[2]}：1 分鐘 ${S.bpm} 拍`); return undefined; }));
    const bp = $('[data-bpm]'); bp.addEventListener('input', () => { $('[data-bpmt]').textContent = bp.value; $('[data-set=term]').value = M.term(+bp.value)[0]; }); bp.addEventListener('change', () => { stop(); change(() => { S.bpm = +bp.value; }); tip(`<b>${M.term(S.bpm)[1]}</b> ${M.term(S.bpm)[2]}：1 分鐘 ${S.bpm} 拍`); });
    $('[data-paper]').addEventListener('change', e => { paper = e.target.value; paint(); });
    pal(); paint(); btns(); kb(); tipNow();
  }
  function btns() {
    const p = $('[data-a=play]'); if (!p) return; p.textContent = pl ? '⏹ 停止' : '▶ 播放'; p.classList.toggle('on', !!pl); $('[data-a=undo]').disabled = !undo.length; $('[data-a=redo]').disabled = !redo.length;
    $('[data-a=metro]').textContent = metro ? '🥁 節拍器：開' : '🥁 節拍器：關'; $('[data-a=color]').textContent = color ? '🌈 彩色音符' : '⚫ 黑色音符'; $('[data-a=keys]').textContent = keys ? '🎹 收起小鋼琴' : '🎹 小鋼琴';
  }
  function pal() {
    $('.mu-tabs').innerHTML = TABS.map(t => `<button role="tab" aria-selected="${t[0] === tab}" class="${t[0] === tab ? 'on' : ''}" data-tb="${t[0]}">${t[1]}</button>`).join('');
    $('.mu-pal').innerHTML = `<button class="mu-k${tool.g === 'hand' ? ' on' : ''}" data-t="hand|hand"><span style="font-size:1.7rem">👆</span><small>只選音</small></button><button class="mu-k${tool.g === 'rub' ? ' on' : ''}" data-t="rub|rub"><span style="font-size:1.7rem">🧽</span><small>擦掉</small></button>` + T[tab].map(x => `<button class="mu-k${tool.g === tab && tool.v === x[0] ? ' on' : ''}" data-t="${tab}|${esc(x[0])}">${ICO(tab, x[0])}<small>${x[1]}</small></button>`).join('');
    pane.querySelectorAll('[data-tb]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tb; tool = { g: tab, v: T[tab][tab === 'note' ? 3 : tab === 'rest' ? 2 : tab === 'dyn' ? 3 : 0][0] }; pal(); tipNow(); }));
    pane.querySelectorAll('.mu-k').forEach(b => {
      const pick = () => { const [g, v] = b.dataset.t.split('|'); tool = { g, v }; pane.querySelectorAll('.mu-k').forEach(x => x.classList.toggle('on', x === b)); tipNow(); };
      b.addEventListener('click', pick);
      b.addEventListener('pointerdown', e => {   // 從工具列拖到五線譜
        if (e.button) return; const g0 = b.dataset.t.split('|')[0]; if (g0 === 'hand' || g0 === 'rub') return; const x0 = e.clientX, y0 = e.clientY; let fly = null; const id0 = e.pointerId;
        const mv = ev => { if (ev.pointerId !== id0) return; if (!fly && Math.abs(ev.clientY - y0) > 12 && (ev.pointerType === 'mouse' || Math.abs(ev.clientY - y0) > Math.abs(ev.clientX - x0))) { pick(); fly = document.createElement('div'); fly.className = 'mu-fly'; fly.innerHTML = ICO(tool.g, tool.v); document.body.append(fly); } if (fly) { fly.style.left = ev.clientX + 'px'; fly.style.top = ev.clientY + 'px'; ghost(ev); } };
        const up = ev => { if (ev.pointerId !== id0) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (fly) { fly.remove(); unghost(); if (ev.type === 'pointerup' && inPaper(ev)) tapAt(ev); } };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
    });
  }
  const tip = h => { const e = $('.mu-tip'); if (e) e.innerHTML = `<div class="bub">${h}</div>`; };
  function tipNow() {
    if (!$('.mu-tip') || pl) return; if (sel) { const it = (S.parts[sel.pt][sel.bar] || [])[sel.i]; if (it) { info(it, sel.pt, sel.bar, sel.i, true); return; } sel = null; }
    if (selBar >= 0) {
      const B = [['bplay', '▶ 從這裡播'], ['bcopy', '📋 複製'], ['bpaste', '📌 貼上'], ['bclear', '🧽 清空'], ['bins', '➕ 前面插入'], ['bdel', '✂️ 刪掉小節']];
      $('.mu-tip').innerHTML = `<div class="bub"><b>第 ${selBar + 1} 小節</b></div><div class="mu-selb">${B.map(b => `<button data-s="${b[0]}"${b[0] === 'bpaste' && !clip ? ' disabled' : ''}>${b[1]}</button>`).join('')}</div>`; $('.mu-tip').querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => barAct(b.dataset.s))); return;
    }
    if (tool.g === 'hand') return tip('👆 按一個音符選它，可以上下拖、換記號。按小節左上角的<b>數字</b>，可以複製或刪掉整個小節。'); if (tool.g === 'rub') return tip('🧽 按哪個音符，就擦掉哪個。');
    const x = TIP[tool.g + tool.v]; return tip(`<b>${x[1]}</b>　${x[2]}${tool.g === 'note' || tool.g === 'rest' ? ' <small>按五線譜就會放上去，也可以拖過去。</small>' : tool.g === 'bar' ? ' <small>按一個小節放上去，再按一次拿掉。</small>' : ' <small>按一個音符放上去，再按一次拿掉。</small>'}`);
  }
  function rec(midi) {
    const f = FING[midi]; if (!f || S.clef === 'B') return ''; const H = [1, 2, 3, 4, 5, 6, 7], on = c => f.includes(c);
    return `<span class="mu-rec" title="高音直笛（英式）指法"><small>直笛</small><svg width="176" height="26" viewBox="0 0 176 26" role="img" aria-label="直笛指法 ${f}"><rect x="26" y="5" width="146" height="16" rx="8" fill="#f2dfc2"/><circle cx="12" cy="13" r="8" fill="${on('T') ? '#3d3550' : '#fff'}" stroke="#3d3550" stroke-width="2"/>${on('h') ? '<path d="M4 13 a8 8 0 0 0 16 0z" fill="#3d3550"/>' : ''}${H.map(h => `<circle cx="${36 + (h - 1) * 20 + (h > 3 ? 6 : 0)}" cy="13" r="6.5" fill="${on(String(h)) ? '#3d3550' : '#fff'}" stroke="#3d3550" stroke-width="1.6"/>`).join('')}</svg></span>`;
  }
  let infoK = '';
  function info(it, pt, bi, i, edit) {
    const e = $('.mu-tip'); if (!e) return; const c6 = S.ts === '6/8' || S.ts === '3/8' ? 2 : 1, b = nice(M.beats(it, cap()) * c6), dur = it.t ? '三連音' : `${it.r ? REST[it.k] : (it.d ? '附點' : '') + NOTE[it.k]}・${/拍/.test(b) ? b : b + ' 拍'}`; let h;
    if (it.r) h = `<div class="bub">🤫 <b>${dur}</b></div>`; else { const A = M.accs(S.parts[pt][bi], S.ks)[i], d = M.degOf(it.p), m = M.midiOf(it.p, A), ac = A > 0 ? '升 ' : A < 0 ? '降 ' : ''; h = `<div class="bub"><b style="font-size:1.25rem;color:${COL[d]}">${ac}${SOL[d]}</b>　音名 ${LETN[d]}${A > 0 ? '♯' : A < 0 ? '♭' : ''}${M.octOf(it.p)}　簡譜 ${d + 1}　${dur}</div>${rec(m)}`; }
    if (edit) h += `<div class="mu-selb">${it.r ? '' : '<button data-s="up" aria-label="高一個音">⬆</button><button data-s="dn" aria-label="低一個音">⬇</button>' + [['^', '♯', 1], ['_', '♭', -1], ['=', '♮', 0]].map(x => `<button data-s="${x[0]}" class="${it.a === x[2] ? 'on' : ''}">${x[1]}</button>`).join('')}<button data-s="from">▶ 從這裡播</button><button data-s="del">🗑️</button></div>`;
    const k = h; if (!edit && k === infoK) return; infoK = k; e.innerHTML = h;
    if (edit) { infoK = ''; e.querySelectorAll('[data-s]').forEach(x => x.addEventListener('click', () => { const a = x.dataset.s; if (!sel) return; if (a === 'up') move(1); else if (a === 'dn') move(-1); else if (a === 'del') del(sel); else if (a === 'from') play(sel.bar); else { const t0 = tool; tool = { g: 'acc', v: a }; mark(sel); tool = t0; } })); }
  }
  function barAct(a) {
    const i = selBar; if (a === 'bplay') return play(i); if (a === 'bcopy') { clip = S.parts.map(p => JSON.stringify(p[i])); msg(`第 ${i + 1} 小節複製好了，選另一個小節再按「貼上」。`); return tipNow(); }
    return change(() => {
      if (a === 'bpaste') S.parts.forEach((p, k) => { const b = JSON.parse(clip[k] || clip[0]); if (k && !clip[k]) return; if (M.sum(b, cap()) <= cap() + 1e-6) p[i] = b; else msg('拍號不一樣，貼不進去。'); });
      if (a === 'bclear') { S.parts.forEach(p => { p[i] = []; }); S.marks[i] = {}; }
      if (a === 'bins') { if (S.parts[0].length >= M.MAXBAR) { msg('這首歌已經很長囉！'); return; } S.parts.forEach(p => p.splice(i, 0, [])); S.marks.splice(i, 0, {}); }
      if (a === 'bdel') { if (S.parts[0].length < 2) { msg('至少要留一個小節。'); return; } S.parts.forEach(p => p.splice(i, 1)); S.marks.splice(i, 1); selBar = Math.min(i, S.parts[0].length - 1); }
    });
  }
  function paint() {
    const P = $('.mu-paper'); if (!P) return; if (pl) stop(); const y = P.scrollTop, W = Math.max(300, P.clientWidth || 900); P.innerHTML = draw(W); P.scrollTop = y; btns(); tipNow();
    const svg = P.firstChild;
    svg.addEventListener('click', e => { if (drag) return; const r = e.target.closest('[data-row]'), b = e.target.closest('[data-bar]'); if (r) { const R = lay.rows[+r.dataset.row]; if (pl) stop(); else play(R.from, R.from + R.n - 1); return; } if (e.target.closest('[data-h]')) return; if (b && tool.g !== 'bar') { selBar = selBar === +b.dataset.bar ? -1 : +b.dataset.bar; sel = null; paint(); return; } tapAt(e); });
    svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !drag && !pl) ghost(e); }); svg.addEventListener('pointerleave', unghost);
    svg.addEventListener('pointerdown', down); svg.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  }
  const pt2 = e => { const r = $('.mu-paper svg').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const inPaper = e => { const r = $('.mu-paper').getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
  function where(e) {   // 游標在哪一列、哪一行、哪一小節、哪個高度
    const q = pt2(e), g = lay.g; let best = null; lay.rows.forEach((R, r) => R.staffY.forEach((y, pt) => { const d = Math.abs(q.y - (y + 2 * g)); if (!best || d < best.d) best = { d, r, pt, y }; })); if (!best) return null; const R = lay.rows[best.r], c = Math.floor((q.x - R.mx0) / R.bw); if (q.x < R.mx0 - 2 * g || c >= R.n) return null;
    const bi = R.from + Math.max(0, c), pos = M.clamp(Math.round((best.y + 4 * g - q.y) / (g / 2)), -7, 15), hs = lay.hits.filter(h => h.pt === best.pt && h.bar === bi); return { pt: best.pt, bar: bi, pos, p: pos + base(best.pt), at: hs.filter(h => h.x < q.x).length, x: q.x, y: best.y + 4 * g - pos * g / 2, r: best.r, hs, q };
  }
  function tapAt(e) {
    const w = where(e); if (!w || pl) { if (pl) stop(); return; }
    if (tool.g === 'bar') { barMark(w.bar); return; } if (tool.g === 'note' || tool.g === 'rest') { put(w.pt, w.bar, w.at, w.p); return; }
    const near = w.hs.slice().sort((a, b) => Math.abs(a.x - w.q.x) - Math.abs(b.x - w.q.x))[0];
    if (near && Math.abs(near.x - w.q.x) < lay.g * 2.2) { onHit(near); return; } sel = null; selBar = -1; paint();
  }
  function onHit(h) { if (tool.g === 'rub') { del(h); return; } if (tool.g === 'acc' || tool.g === 'dyn') { mark(h); return; } if (tool.g === 'bar') { barMark(h.bar); return; } sel = { pt: h.pt, bar: h.bar, i: h.i }; selBar = -1; hear(S.parts[h.pt][h.bar][h.i], h.bar, h.pt); paint(); }
  function down(e) {
    const c = e.target.closest('[data-h]'); if (!c || e.button) return; const h = lay.hits[+c.dataset.h], it = S.parts[h.pt][h.bar][h.i], y0 = e.clientY, p0 = it.p, b0 = snap(); if (pl) { stop(); return; }
    drag = { id: e.pointerId, moved: false }; const g = lay.g, can = !it.r && ['note', 'rest', 'hand'].includes(tool.g);
    const mv = ev => { if (!drag || ev.pointerId !== drag.id || !can) return; const d = Math.round((y0 - ev.clientY) / (g / 2)), p = M.clamp(p0 + d, base(h.pt) - 7, base(h.pt) + 15); if (!drag.moved && Math.abs(d) < 1) return; if (!drag.moved) { drag.moved = true; sel = { pt: h.pt, bar: h.bar, i: h.i }; selBar = -1; } if (p !== it.p) { it.p = p; it.a = null; hear(it, h.bar, h.pt); paintDrag(); } };
    const up = ev => { if (!drag || ev.pointerId !== drag.id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); const m = drag.moved; if (m) { if (snap() !== b0) { undo.push(b0); redo = []; dirty = true; later(); } paint(); } else if (ev.type === 'pointerup') onHit(h); setTimeout(() => { drag = null; }, 30); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  // 拖的時候只換裡面的圖，原本那個 svg 要留著，手指才不會斷掉
  function paintDrag() { const s = $('.mu-paper svg'), t = document.createElement('template'); t.innerHTML = draw(lay.W); const n = t.content.firstChild; s.querySelectorAll('.mu-n').forEach(x => x.remove()); const keep2 = s.querySelectorAll('[data-h]'); n.querySelectorAll('[data-h]').forEach((x, i) => { if (keep2[i]) { keep2[i].setAttribute('cx', x.getAttribute('cx')); keep2[i].setAttribute('cy', x.getAttribute('cy')); } x.remove(); }); [...s.childNodes].forEach(x => { if (!x.matches('[data-h],#muDog,#muGhost')) x.remove(); }); const first = s.firstChild; [...n.childNodes].forEach(x => { if (!x.matches('#muDog,#muGhost')) s.insertBefore(x, first); }); tipNow(); }
  function ghost(e) {
    const G = $('#muGhost'); if (!G || !lay) return; const w = inPaper(e) ? where(e) : null; if (!w || (tool.g !== 'note' && tool.g !== 'rest')) { G.innerHTML = ''; return; } const g = lay.g, c = '#d6568c', x = w.x - g * .6, v = tool.v[0]; let h = '';
    if (tool.g === 'rest') h = gl({ w: 'rw', h: 'rh', q: 'rq', e: 'r8', s: 'r16' }[tool.v[1]], x, w.y + w.pos * g / 2 - 2 * g, g, c); else { const yb = w.y + w.pos * g / 2; for (let p = -2; p >= w.pos; p -= 2) h += line(x - .4 * g, yb - p * g / 2, x + 1.6 * g, yb - p * g / 2, 1.5, c); for (let p = 10; p <= w.pos; p += 2) h += line(x - .4 * g, yb - p * g / 2, x + 1.6 * g, yb - p * g / 2, 1.5, c); h += gl(v === 'w' ? 'hw' : v === 'h' ? 'hh' : 'hq', x, w.y, g, c) + `<text x="${r1(x + 2 * g)}" y="${r1(w.y + .4 * g)}" font-size="${r1(1.3 * g)}" font-weight="900" fill="${c}">${SOL[M.degOf(w.p)]}</text>`; }
    G.innerHTML = h;
  }
  const unghost = () => { const G = $('#muGhost'); if (G) G.innerHTML = ''; };
  function kb() {
    const e = $('.mu-kb'); if (!e) return; if (!keys) { e.innerHTML = ''; return; } const lo = S.clef === 'B' ? 40 : S.clef === 'G' ? 48 : 60, hi = S.clef === 'B' ? 62 : S.clef === 'G' ? 81 : 81; let h = '';
    for (let m = lo; m <= hi; m++) { const d = M.SEMI.indexOf(m % 12); if (d < 0) continue; h += `<button class="w" data-m="${m}" style="color:${COL[d]}" aria-label="${SOL[d]}">${SOL[d]}${M.SEMI.indexOf((m + 1) % 12) < 0 && m < hi ? `<span class="k" role="button" data-m="${m + 1}" aria-label="黑鍵"></span>` : ''}</button>`; }
    e.innerHTML = `<div class="mu-keys">${h}</div><p style="margin:4px 6px;font-size:.92rem">按琴鍵，音符就會接在後面。先在上面選好音符的長短。</p>`; e.querySelector('.mu-keys').addEventListener('click', ev => { const k = ev.target.closest('[data-m]'); if (k) press(+k.dataset.m); });
  }

  // ── 彈出視窗 ──
  function modal(h, fn) { const d = document.createElement('div'); d.className = 'mu-ov'; d.innerHTML = `<div class="mu-box" role="dialog" aria-modal="true"><button class="mu-x" aria-label="關閉">✕</button>${h}</div>`; const bye = () => { d.remove(); document.removeEventListener('keydown', k); }, k = e => { if (e.key === 'Escape') bye(); }; d.addEventListener('click', e => { if (e.target === d) bye(); }); d.querySelector('.mu-x').addEventListener('click', bye); document.addEventListener('keydown', k); document.body.append(d); d.querySelector('.mu-x').focus(); if (fn) fn(d, bye); return bye; }
  const safe = async () => { const has = S.parts.some(p => p.some(b => b.length)), sv = id !== '_d' && store()[id] && store()[id].d === snap(); return !has || sv || sample === snap() || ask('現在這首還沒有存起來，要換成另一首嗎？'); };
  let sample = '';
  function setSong(N, nid, smp) { stop(); S = N; id = nid || '_d'; undo = []; redo = []; sel = null; selBar = -1; sample = smp ? snap() : ''; dirty = true; later(); ui(); const p = $('.mu-paper'); if (p) p.scrollTop = 0; }
  const fromSong = s => M.fix({ title: s.n, inst: s.i, bpm: s.b, mpr: 0, ts: s.ts, ks: s.ks, clef: s.c, label: S.label, x: s.x });
  function songs() {
    const L = window.PuppySongs; modal(`<h3>🎶 範例歌曲（${L.L.length} 首）</h3><p style="margin:0 0 6px;line-height:1.6">選一首來聽，也可以改成你自己的版本！</p>${L.G.map(g => `<b style="font-size:1.1rem">${g[1]} ${g[2]}</b><div class="mu-list">${L.L.filter(s => s.g === g[0]).map(s => `<button class="mu-song" data-id="${s.id}"><b>${s.n}</b><small>${s.s}</small><small style="display:block;font-weight:800">${s.ts} 拍・${M.KS[s.ks].name}${s.c === 'G' ? '・大譜表' : s.c === 'B' ? '・低音譜號' : ''}</small></button>`).join('')}</div>`).join('')}`, (d, bye) => d.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', async () => { if (!(await safe())) return; bye(); setSong(fromSong(L.L.find(s => s.id === b.dataset.id)), '_d', true); play(); })));
  }
  function myList() {
    const o = store(), ks = mine(); modal(`<h3>📚 我的作品（${ks.length}／${MAXSONG}）</h3>${ks.length ? `<div class="mu-list">${ks.map(k => { const s = M.unpack(o[k].d), t = new Date(o[k].u); return s ? `<div class="mu-song" style="cursor:default"><b>${esc(s.title)}</b><small>${s.ts} 拍・${t.getMonth() + 1} 月 ${t.getDate()} 日</small><div class="mu-selb" style="margin-top:6px"><button data-o="${k}">打開</button><button data-x="${k}" aria-label="刪掉">🗑️</button></div></div>` : ''; }).join('')}</div>` : '<p style="line-height:1.7">還沒有作品。做好一首歌，按「💾 存起來」就會出現在這裡。</p>'}<div class="mu-r"><button class="mu-b p" data-new>🆕 開一張新的譜</button></div>`, (d, bye) => {
      d.querySelector('[data-new]').addEventListener('click', async () => { if (!(await safe())) return; bye(); setSong(Object.assign(M.blank(12), { label: S.label }), '_d'); });
      d.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', async () => { if (!(await safe())) return; const s = M.unpack(store()[b.dataset.o].d); bye(); if (s) setSong(s, b.dataset.o); }));
      d.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', async () => { const s = M.unpack(store()[b.dataset.x].d); if (!(await ask(`要刪掉《${s ? s.title : ''}》嗎？刪掉就拿不回來了。`))) return; store()[b.dataset.x] = { u: Date.now(), x: 1 }; if (id === b.dataset.x) id = '_d'; api.save(); bye(); myList(); }));
    });
  }
  function save() {
    const o = store(), d = snap(); if (!S.parts.some(p => p.some(b => b.length))) { msg('還沒有音符喔！'); return false; } if (d.length > 14000) { msg('這首歌太長了，存不下。'); return false; }
    if (id === '_d') { if (mine().length >= MAXSONG) { msg(`作品已經有 ${MAXSONG} 首了，先刪掉一些再存。`); return false; } id = 'm' + Date.now().toString(36); }
    o[id] = { u: Date.now(), d }; sample = ''; dirty = true; keep(); api.save(); msg(`💾 《${S.title}》存好了！在「📚 我的作品」可以找到。`); return true;
  }
  function down2(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
  const fname = x => `${S.title.replace(/[\\/:*?"<>|]/g, '_')}_${x}`;
  function png() {
    const s0 = sel, b0 = selBar; sel = null; selBar = -1; const svg = draw(1100, { print: true }); sel = s0; selBar = b0; const im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    return new Promise(ok => { im.onload = () => { const c = document.createElement('canvas'), k = Math.min(2, 16000 / im.height); c.width = im.width * k; c.height = im.height * k; const x = c.getContext('2d'); x.scale(k, k); x.drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob(b => { ok(b); }, 'image/png'); }; im.onerror = () => { URL.revokeObjectURL(u); ok(null); }; im.src = u; });
  }
  function more() {
    modal(`<h3>⋯ 更多</h3><div class="mu-list"><button class="mu-song" data-m="new"><b>🆕 開新的譜</b><small>從空白的五線譜開始。</small></button><button class="mu-song" data-m="png"><b>🖼️ 存成圖片</b><small>可以列印出來，或貼在作業裡。</small></button><button class="mu-song" data-m="wav"><b>🎧 存成聲音檔</b><small>存成 WAV，可以放給大家聽。</small></button><button class="mu-song" data-m="out"><b>📤 存成編曲檔</b><small>存成 JSON 檔，電腦版汪汪小精靈也打得開。</small></button><button class="mu-song" data-m="in"><b>📥 打開編曲檔</b><small>打開以前存的檔，或電腦版汪汪小精靈存的五線譜。</small></button><button class="mu-song" data-m="up"><b>⬆️ 整首高一個音</b><small>每個音都往上一格。</small></button><button class="mu-song" data-m="dn"><b>⬇️ 整首低一個音</b><small>每個音都往下一格。</small></button><button class="mu-song" data-m="clr"><b>🧹 全部擦掉</b><small>只擦音符和記號，按 ↩ 可以救回來。</small></button></div>`, (d, bye) => d.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', async () => {
      const a = b.dataset.m; bye(); stop();
      if (a === 'new') { if (await safe()) setSong(Object.assign(M.blank(12), { label: S.label }), '_d'); }
      else if (a === 'png') { const x = await png(); if (x) down2(x, fname('樂譜.png')); else msg('圖片做不出來，再試一次。'); }
      else if (a === 'wav') { const TL = M.timeline(S, { metro }); if (!TL.ev.length) { msg('還沒有音符喔！'); return; } down2(M.wav(M.render(S, TL)), fname('音樂.wav')); }
      else if (a === 'out') { const x = M.toSprite(S); down2(new Blob([JSON.stringify(x.data, null, 2)], { type: 'application/json' }), fname('五線譜編曲.json')); if (x.lost.length) msg(`存好了！電腦版沒有這些，會看不到：${x.lost.join('、')}。在網頁版打開就都還在。`); }
      else if (a === 'in') openFile();
      else if (a === 'up' || a === 'dn') { const k = a === 'up' ? 1 : -1; change(() => { S.parts.forEach((p, pi) => p.forEach(x => x.forEach(it => { if (!it.r) it.p = M.clamp(it.p + k, base(pi) - 7, base(pi) + 15); }))); }); }
      else if (a === 'clr') change(() => { S.parts = S.parts.map(p => p.map(() => [])); S.marks = S.marks.map(() => ({})); sel = null; selBar = -1; });
    })));
  }
  function openFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.addEventListener('change', async () => { const f = i.files[0]; if (!f) return; let N = null; try { if (f.size < 2e6) N = M.fromSprite(JSON.parse(await f.text())); } catch (e) { N = null; } if (!N) { msg('這不是五線譜編曲檔，打不開。'); return; } if (!(await safe())) return; setSong(N, '_d'); msg(`📂 打開了《${S.title}》！按「▶ 播放」聽聽看。`); }); i.click(); }
  function lyric() {
    const pt = 0, ns = []; S.parts[pt].forEach(b => b.forEach(it => { if (!it.r) ns.push(it); })); if (!ns.length) { msg('先放一些音符，再來寫歌詞。'); return; }
    const old = ns.map(n => n.l || '-').join(''), cur = old.replace(/-+$/, ''); modal(`<h3>🎤 寫歌詞</h3><p style="line-height:1.7;margin:0 0 8px">一個字配一個音符，現在有 <b>${ns.length}</b> 個音符。想讓一個字唱長一點，就在後面打 <b>-</b>，下一個音符就不放字。</p><textarea maxlength="900" style="width:100%;min-height:130px;border-radius:18px;border:3px dashed #f3a9c6;padding:10px;font:inherit;font-size:1.25rem;line-height:1.7">${esc(cur)}</textarea><div class="mu-r" style="margin-top:10px"><button class="mu-b p" data-ok>放上去</button><button class="mu-b" data-no>拿掉歌詞</button></div>`, (d, bye) => { const set = t => { const a = [...t.replace(/[\s，。、！？,.!?；：「」<>&"'{}|]/g, '')]; change(() => ns.forEach((n, i) => { n.l = a[i] && a[i] !== '-' ? a[i] : ''; })); bye(); if (a.length > ns.length) msg(`歌詞多了 ${a.length - ns.length} 個字，後面的放不下。`); }; d.querySelector('[data-ok]').addEventListener('click', () => set(d.querySelector('textarea').value)); d.querySelector('[data-no]').addEventListener('click', () => set('')); });
  }
  function dic() {
    const big = (n, y) => `<svg width="58" height="62" viewBox="0 0 58 62" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => line(2, 15 + i * 8, 56, 15 + i * 8, 1, '#8a7a9c')).join('')}${gl(n, 18, y, 8, '#4a3b62')}</svg>`, row = (i, a, b) => `<div><span>${i}</span><p style="margin:0"><b>${a}</b><br>${b}</p></div>`;
    modal(`<h3>📖 音樂小百科</h3><b>🎼 譜號和五線譜</b><div class="mu-dic" style="margin:6px 0 14px">${row(big('G', 39), '高音譜號', '又叫 G 譜號，捲捲的地方圈住第二線，那條線就是 Sol。直笛、小提琴、唱歌都看它。')}${row(big('F', 23), '低音譜號', '又叫 F 譜號，兩個點夾住的那條線就是低音 Fa。大提琴、鋼琴左手看它。')}${row('<span style="font-size:2rem">🎹</span>', '大譜表', '高音、低音譜號疊在一起，兩行同時演奏。鋼琴譜就是這樣。')}${row('<b style="font-size:1.5rem">4/4</b>', '拍號', '下面的 4：四分音符當 1 拍。上面的 4：每小節有 4 拍。6/8 就是八分音符當 1 拍，每小節 6 拍。')}${row('<b style="font-size:1.9rem">♯♭</b>', '調號', '寫在譜號旁邊，整首歌的那個音都要升高或降低。')}${row('<b style="font-size:1.6rem">一</b>', '上加線、下加線', '五條線不夠用的時候，多畫一條短短的線。中央 Do 就在下加一線。')}</div>
      ${TABS.map(t => `<b>${t[1]}</b><div class="mu-dic" style="margin:6px 0 14px">${T[t[0]].map(x => row(ICO(t[0], x[0]), x[1], x[2])).join('')}</div>`).join('')}<b>⏱️ 速度</b><div class="mu-dic" style="margin-top:6px">${M.TERMS.map(t => row(`<b>${t[0]}</b>`, `${t[1]}　${t[2]}`, `大約 1 分鐘 ${t[0]} 拍`)).join('')}</div>`);
  }
  function act(a) {
    if (a === 'home') { keep(); stop(); api.home(); return; }
    if (a === 'play') { if (pl) stop(); else play(); return; }
    if (a === 'undo') back(undo, redo); else if (a === 'redo') back(redo, undo);
    else if (a === 'songs') songs(); else if (a === 'mine') myList(); else if (a === 'save') save(); else if (a === 'dice') dice(); else if (a === 'lyric') lyric(); else if (a === 'dic') dic(); else if (a === 'more') more();
    else if (a === 'metro') { metro = !metro; if (pl) stop(); btns(); } else if (a === 'color') { color = !color; paint(); } else if (a === 'keys') { keys = !keys; kb(); btns(); }
    else if (a === 'zi' || a === 'zo') { zoom = M.clamp(zoom * (a === 'zi' ? 1.2 : 1 / 1.2), .7, 2); paint(); } else if (a === 'add') { if (change(() => grow(4))) $('.mu-paper').scrollTop = 1e6; else msg('這首歌已經很長囉！'); }
  }
  function onKey(e) {
    if (!api || !api.active() || !pane || !$('.mu') || document.querySelector('.mu-ov,.ask-bg') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key;
    if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(k)) { e.preventDefault(); if (/y/i.test(k) || e.shiftKey) back(redo, undo); else back(undo, redo); return; }
    if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); act('play'); return; } if (!sel || pl) return; const b = S.parts[sel.pt][sel.bar];
    if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); move(k === 'ArrowUp' ? 1 : -1); } else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); del(sel); }
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); const d = k === 'ArrowRight' ? 1 : -1; let bi = sel.bar, i = sel.i + d; if (i < 0 || i >= b.length) { do bi += d; while (S.parts[0][bi] && !S.parts[sel.pt][bi].length); if (!S.parts[0][bi]) return; i = d > 0 ? 0 : S.parts[sel.pt][bi].length - 1; } sel = { pt: sel.pt, bar: bi, i }; hear(S.parts[sel.pt][bi][i], bi, sel.pt); paint(); show(bi); }
  }
  let rz = 0; const onSize = () => { clearTimeout(rz); rz = setTimeout(() => { if (pane && $('.mu-paper') && !pl && !drag && lay && Math.abs($('.mu-paper').clientWidth - lay.W) > 4) paint(); }, 180); };

  window.PuppyArtRooms.music = {
    open(el, a) {
      pane = el; api = a;
      if (!loadedOnce || who0 !== a.who()) { loadedOnce = true; who0 = a.who(); dirty = false; clearTimeout(saveT); const o = store(), d = o._d && typeof o._d.d === 'string' ? M.unpack(o._d.d) : null; undo = []; redo = []; sel = null; selBar = -1; if (d) { S = d; id = o._d.i && o[o._d.i] && !o[o._d.i].x ? o._d.i : '_d'; } else { S = fromSong(window.PuppySongs.L[0]); id = '_d'; sample = snap(); } }
      document.removeEventListener('keydown', onKey); document.addEventListener('keydown', onKey); window.removeEventListener('resize', onSize); window.addEventListener('resize', onSize); ui();
    },
    show() { if ($('.mu') && who0 === api.who()) { onSize(); } else window.PuppyArtRooms.music.open(pane, api); }, hide() { stop(); keep(); },
    close() { stop(); keep(); document.querySelectorAll('.mu-ov,.mu-fly,#muMsg').forEach(x => x.remove()); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onSize); },
    busy: () => !!pl, mini, ICO, T, rec, COL,
    _t: { S: () => S, set: setSong, fromSong, put, mark, barMark, press, setTs, setClef, draw, save, mine, del, tool: t => { tool = t; }, lay: () => lay, undo: () => back(undo, redo), png, dice, act, play, stop, pl: () => pl, keep, id: () => id, FING, sel: s => { sel = s; } }
  };
})();
