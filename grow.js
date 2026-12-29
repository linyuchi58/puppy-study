// grow.js（v3.137.0，老師 12-29）：🌳 網頁外觀跟著努力成長
//   ・累積學習天數（learnDays，不用連續，不會退步）→ 森林：第 1、3、7、15、30、60、100 天各長大一次。
//   ・學習等級（me.js 用經驗值算的）→ 背景、名字外框、稱號：1、5、10、20 級。門檻都在 STEPS、RANKS，不另外存檔。
//   ・電腦寬螢幕（1500 以上）森林在兩旁；平板、小筆電在「今天」最上面；手機不放森林，其他照樣有。
//   ・學生可以在「我的資料」關掉（state.settings.plain，跟著帳號走）。
//   ・圖都是不會動的 SVG，等級或天數變了才重畫；放在內容後面（z-index:-1），不擋按鈕。.layout 不能加 z-index，不然全螢幕遊戲和測驗會被工作列蓋住。
//   ・聖誕期間（season.js 的 body.xmas）背景讓給聖誕，森林和外框照常。
(function () {
  'use strict';
  let api = null, last = '';
  const RANKS = [   // [幾級起, 代號, 圖示, 稱號, 背景, 背景名稱, 外框名稱]
    [1, 'wood', '🧭', '小小探險家', 'meadow', '草原', '木框'],
    [5, 'silver', '⛵', '銀色航海家', 'sea', '海邊', '銀框'],
    [10, 'gold', '🏆', '黃金學者', 'cloud', '雲端', '金框'],
    [20, 'rainbow', '🌈', '彩虹大師', 'star', '星空', '彩虹框']
  ];
  const STEPS = [[1, '草地'], [3, '小花'], [7, '小樹苗和蝴蝶'], [15, '大樹和小鳥'], [30, '松樹、兔子和狐狸'], [60, '樹屋、果樹和小鹿'], [100, '彩虹']];
  const rankOf = lv => { let i = 0; RANKS.forEach((r, k) => { if (lv >= r[0]) i = k; }); return i; };
  const nextStep = d => STEPS.find(s => s[0] > d) || null;
  const g = (x, y, s, h) => `<g transform="translate(${x} ${y}) scale(${s})">${h}</g>`;
  // 每個圖案都以底部中央為原點
  const A = {
    grass: c => `<path d="M-9 0q-2-10-7-14q9 3 10 14zM-3 0q0-14 3-20q3 8 1 20zM4 0q2-9 9-13q-3 7-4 13z" fill="${c || '#6dbb6a'}"/>`,
    flower: c => `<path d="M0 0V-20" stroke="#4f9d58" stroke-width="3"/><path d="M0-6q8-8 11-3q-3 6-11 5z" fill="#6dbb6a"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-7" r="5.5" fill="${c}" transform="translate(0 -24) rotate(${a})"/>`).join('')}<circle cy="-24" r="4.5" fill="#ffd65c"/>`,
    sprout: () => `<path d="M0 0V-32" stroke="#8a5f3c" stroke-width="4"/><path d="M0-22q-20-2-20-18q18 0 20 18zM0-28q18-2 20-20q-19 1-20 20z" fill="#79c56f"/>`,
    tree: (a, b) => `<path d="M-9 0q5-30 2-62h14q-3 32 3 62z" fill="#9a6b45"/><path d="M0-40l18-18M0-52l-16-14" stroke="#9a6b45" stroke-width="5"/><g fill="${a}"><circle cx="-26" cy="-84" r="28"/><circle cx="27" cy="-82" r="29"/><circle cy="-110" r="34"/></g><g fill="${b}"><circle cx="-10" cy="-118" r="17"/><circle cx="-32" cy="-90" r="12"/><circle cx="24" cy="-92" r="14"/></g>`,
    pine: () => `<rect x="-6" y="-24" width="12" height="24" fill="#8a5f3c"/><path d="M-38-20L0-78L38-20zM-31-54L0-106L31-54zM-23-86L0-132L23-86z" fill="#4d9b72" stroke="#4d9b72" stroke-width="6" stroke-linejoin="round"/><path d="M-20-54L0-88L4-54zM-14-86L0-114L3-86z" fill="#68b588"/>`,
    fruit: () => [[-30, -78], [18, -72], [-6, -98], [34, -96], [4, -126]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#ec6a5e"/>`).join(''),
    bunny: () => `<ellipse cx="0" cy="-14" rx="17" ry="14" fill="#fff"/><circle cx="-17" cy="-10" r="6" fill="#f3e9e2"/><circle cx="14" cy="-30" r="11" fill="#fff"/><path d="M9-38q-8-22 0-26q7 6 6 25zM17-39q0-22 9-24q4 9-3 26z" fill="#fff" stroke="#ecd9cf"/><path d="M11-42q-4-13 0-17q3 5 2 16z" fill="#f9c3cd"/><circle cx="18" cy="-32" r="1.9" fill="#4a3b32"/><circle cx="24" cy="-28" r="1.7" fill="#ef8fa0"/><path d="M-8 0h12M6 0h10" stroke="#ecd9cf" stroke-width="4" stroke-linecap="round"/>`,
    fox: () => `<path d="M-14-8q-30 6-32-18q12 10 30 4z" fill="#ec8b45"/><path d="M-46-26q0 8 6 13l5-7q-6-1-11-6z" fill="#fff"/><ellipse cy="-15" rx="20" ry="14" fill="#ec8b45"/><path d="M8-46l3 12h-9zM28-46l-1 12h-8z" fill="#c96a2b"/><path d="M4-34q12-8 25 0q2 10-9 18q-13-6-16-18z" fill="#ec8b45"/><path d="M20-16q-8-3-12-11q8 1 12 4q5-3 9-4q-2 7-9 11z" fill="#fff"/><circle cx="13" cy="-29" r="1.9" fill="#4a3b32"/><circle cx="24" cy="-29" r="1.9" fill="#4a3b32"/><circle cx="20" cy="-17" r="2.2" fill="#4a3b32"/><path d="M-10 0v-6M10 0v-6" stroke="#c96a2b" stroke-width="6" stroke-linecap="round"/>`,
    deer: () => `<path d="M-20 0v-28M-11 0v-24M12 0v-24M20 0v-28" stroke="#b97f4d" stroke-width="5" stroke-linecap="round"/><ellipse cy="-36" rx="28" ry="15" fill="#d09a63"/><path d="M14-40l10-32h13l-6 34z" fill="#d09a63"/><ellipse cx="35" cy="-74" rx="14" ry="9" fill="#d09a63"/><path d="M26-80l-9-6l10-1zM30-82q-10-12-6-24M27-95l-9-4M35-82q0-14 8-22M38-94l9-2" stroke="#8a5f3c" stroke-width="3" fill="none"/><circle cx="37" cy="-76" r="2" fill="#4a3b32"/><circle cx="48" cy="-73" r="2.6" fill="#4a3b32"/><g fill="#fbe9d2"><circle cx="-12" cy="-41" r="3"/><circle cx="-1" cy="-44" r="3"/><circle cx="8" cy="-38" r="2.6"/><circle cx="-19" cy="-34" r="2.4"/></g>`,
    bird: c => `<ellipse cy="-9" rx="12" ry="9" fill="${c}"/><circle cx="10" cy="-17" r="7" fill="${c}"/><path d="M16-18l8 2l-8 3z" fill="#f5a623"/><circle cx="12" cy="-18" r="1.6" fill="#4a3b32"/><path d="M-10-10l-13-5l3 9z" fill="${c}"/><path d="M-6-12q8-2 10 4q-8 5-10-4z" fill="#fff" opacity=".55"/>`,
    butterfly: c => `<g fill="${c}"><ellipse cx="-7" cy="-5" rx="7" ry="8" transform="rotate(-25)"/><ellipse cx="7" cy="-5" rx="7" ry="8" transform="rotate(25)"/></g><path d="M0-11V5" stroke="#6b5344" stroke-width="2.4" stroke-linecap="round"/>`,
    house: () => `<path d="M-20 0q12-90 4-200h34q-8 110 6 200z" fill="#9a6b45"/><path d="M0-150l54-34M-4-160l-52-30" stroke="#9a6b45" stroke-width="12"/><g fill="#63b06b"><circle cx="-62" cy="-222" r="42"/><circle cx="62" cy="-218" r="44"/><circle cx="-30" cy="-262" r="46"/><circle cx="34" cy="-266" r="48"/></g><g fill="#83c985"><circle cx="-40" cy="-274" r="22"/><circle cx="36" cy="-282" r="22"/><circle cx="-70" cy="-230" r="16"/></g><rect x="-62" y="-140" width="124" height="11" rx="4" fill="#7d5434"/><rect x="-40" y="-196" width="80" height="58" fill="#e9bd83"/><path d="M-54-192L0-236L54-192z" fill="#d9694f"/><path d="M-13-138v-28a13 13 0 0 1 26 0v28z" fill="#8a5f3c"/><rect x="19" y="-180" width="15" height="15" rx="2" fill="#fff3b8"/><rect x="-34" y="-180" width="15" height="15" rx="2" fill="#fff3b8"/><path d="M-32-130V0M-50-130V0" stroke="#7d5434" stroke-width="4"/>${[-20, -42, -64, -86, -108].map(y => `<path d="M-50 ${y}h18" stroke="#7d5434" stroke-width="4"/>`).join('')}`,
    rainbow: () => ['#f39a8f', '#f8c480', '#f8e58e', '#a5dba0', '#9cc9f0', '#c6b1ec'].map((c, i) => `<circle r="${170 - i * 12}" fill="none" stroke="${c}" stroke-width="12"/>`).join('')
  };
  // 森林：累積學習天數
  const has = (d, n) => d >= n;
  function side(d, right) {
    let h = '';
    if (has(d, 100)) h += `<g opacity=".8" clip-path="inset(0)">${g(200, 690, 1, A.rainbow())}</g>`;
    if (has(d, 15)) h += `<path d="M0 760q90-90 210-40t190-30V900H0z" fill="#bfe3b8"/>`;
    h += `<path d="M0 ${has(d, 7) ? 800 : 845}q120-46 220-14t180-16V900H0z" fill="#a5d89d"/>`;
    if (has(d, 60)) h += right ? g(110, 790, 1.15, A.pine()) + g(300, 780, 1.5, A.tree('#63b06b', '#83c985')) + g(300, 780, 1.5, A.fruit()) : g(195, 806, 1.35, A.house());
    if (has(d, 15)) h += right ? g(180, 822, 1.7, A.tree('#69b870', '#8bd08b')) : g(has(d, 60) ? 345 : 270, 815, has(d, 60) ? 1.1 : 1.7, A.tree('#69b870', '#8bd08b'));
    if (has(d, 30)) h += right ? g(50, 826, 1.1, A.pine()) + g(340, 836, 1.05, A.pine()) : g(55, 822, 1.25, A.pine());
    if (has(d, 7) && !has(d, 15)) h += g(right ? 150 : 250, 830, 1.9, A.sprout()) + g(right ? 290 : 110, 845, 1.3, A.sprout());
    h += `<path d="M0 860q130-34 230-8t170-10V900H0z" fill="#8acb84"/>`;
    [30, 120, 210, 300, 375].forEach((x, i) => h += g(x, 868 + i % 2 * 12, 1.2, A.grass()));
    const F = ['#f7a1b8', '#fff', '#f9b86a', '#b9a3ec', '#f7a1b8', '#8fc4f2'];
    if (has(d, 3)) [[70, 884], [255, 886], [340, 872]].concat(has(d, 15) ? [[160, 890], [205, 866], [385, 890], [20, 890]] : []).forEach((p, i) => h += g(right ? 400 - p[0] : p[0], p[1], 1.25, A.flower(F[i % 6])));
    if (has(d, 30)) h += right ? g(275, 874, 1.35, A.fox()) : g(120, 880, 1.35, A.bunny());
    if (has(d, 60)) h += right ? g(95, 886, 1.2, A.deer()) : g(300, 884, 1.2, A.bunny());
    if (has(d, 15)) h += g(right ? 130 : 310, right ? 560 : has(d, 60) ? 640 : 555, 1.3, A.bird('#74b4e8'));
    if (has(d, 7)) h += g(right ? 330 : 90, 700, 1.5, A.butterfly('#f7b267')) + (has(d, 100) ? g(right ? 60 : 350, 560, 1.4, A.butterfly('#e79ad0')) : '');
    return `<svg viewBox="0 0 400 900" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${h}</svg>`;
  }
  const cloud = (x, y, s, o) => g(x, y, s, `<path d="M-60 0a26 26 0 0 1 6-51a38 38 0 0 1 70-8a30 30 0 0 1 44 59z" fill="#fff" opacity="${o}"/>`);
  const MINI = {
    meadow: `<circle cx="930" cy="34" r="17" fill="#ffe08a"/>` + cloud(700, 50, .42, .95),
    sea: `<circle cx="930" cy="34" r="20" fill="#ffd97a"/><path d="M0 66q50-9 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0V130H0z" fill="#8fcfeb"/>` + g(640, 74, .5, '<path d="M-40 0h80l-14 22h-52z" fill="#e59a6c"/><path d="M0-4V-72L38-10z" fill="#fff"/><path d="M-5-8V-58L-32-12z" fill="#ffd9c4"/>'),
    cloud: cloud(390, 45, .5, .95) + cloud(620, 60, .7, .95) + cloud(850, 42, .6, .95) + cloud(980, 80, .7, .95),
    star: '<path transform="translate(925 48) scale(.4)" d="M20-60a62 62 0 1 0 34 92a50 50 0 1 1-34-92z" fill="#fff0a8"/>' + [[330, 20, 1], [390, 46, .6], [600, 18, .9], [660, 40, .6], [735, 22, 1.1], [800, 48, .7], [860, 20, .8], [985, 26, .9], [285, 46, .7]].map(p => `<path transform="translate(${p[0]} ${p[1]}) scale(${p[2] * .8})" d="M0-10L2.6-3L10 0L2.6 3L0 10L-2.6 3L-10 0L-2.6-3z" fill="#fff"/>`).join('')
  };
  function band(d, k) {
    let h = k ? MINI[k] : '', R = (n, f) => { if (has(d, n)) h += f(); };
    R(100, () => `<g opacity=".8">${g(500, 150, .82, A.rainbow())}</g>`);
    R(15, () => `<path d="M0 92q180-46 360-14t330-12t310 6V130H0z" fill="#bfe3b8"/>`);
    h += `<path d="M0 104q220-26 480-6t520-6V130H0z" fill="#a5d89d"/>`;
    R(60, () => g(150, 112, .4, A.house()) + g(880, 110, .72, A.tree('#63b06b', '#83c985')) + g(880, 110, .72, A.fruit()));
    R(30, () => g(60, 110, .62, A.pine()) + g(800, 110, .6, A.pine()) + g(950, 112, .66, A.pine()) + g(255, 110, .55, A.pine()));
    R(15, () => g(330, 112, .68, A.tree('#69b870', '#8bd08b')) + g(700, 112, .7, A.tree('#69b870', '#8bd08b')));
    if (has(d, 7) && !has(d, 15)) h += g(300, 114, 1.1, A.sprout()) + g(720, 112, 1, A.sprout());
    h += `<path d="M0 118q250-16 500-4t500-4V130H0z" fill="#8acb84"/>`;
    for (let x = 25; x < 1000; x += 75) h += g(x, 122, .7, A.grass());
    const F = ['#f7a1b8', '#fff', '#f9b86a', '#b9a3ec', '#8fc4f2'];
    R(3, () => [110, 420, 640, 860].concat(has(d, 15) ? [30, 210, 480, 560, 760, 970] : []).map((x, i) => g(x, 124, .85, A.flower(F[i % 5]))).join(''));
    R(30, () => g(400, 122, .8, A.bunny()) + g(610, 122, .75, A.fox()));
    R(60, () => g(520, 122, .75, A.deer()) + g(232, 123, .7, A.bunny()));
    R(15, () => g(450, 50, .9, A.bird('#74b4e8')));
    R(7, () => g(605, 52, .9, A.butterfly('#f7b267')));
    return `<svg viewBox="0 0 1000 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${h}</svg>`;
  }
  // 背景：學習等級（全部很淡）
  const SKY = {
    meadow: '<rect width="1600" height="900" fill="url(#gwGrad)"/>' + cloud(180, 190, 1, .9) + cloud(1420, 250, 1.2, .9),
    sea: '<rect width="1600" height="900" fill="url(#gwGrad)"/><circle cx="1440" cy="190" r="56" fill="#ffe9a8"/>' + cloud(170, 210, 1.1, .95) + '<path d="M0 520q100-22 200 0t200 0t200 0t200 0t200 0t200 0t200 0t200 0V900H0z" fill="#bfe4f3"/><path d="M0 580q100-22 200 0t200 0t200 0t200 0t200 0t200 0t200 0t200 0V900H0z" fill="#aedcf0"/>' + g(1450, 545, 1.3, '<path d="M-40 0h80l-14 22h-52z" fill="#e59a6c"/><path d="M0-4V-72L38-10z" fill="#fff"/><path d="M-5-8V-58L-32-12z" fill="#ffd9c4"/>') + g(120, 560, 1, '<path d="M-34 0h68l-12 18h-44z" fill="#d98f8f"/><path d="M0-4V-60L30-10z" fill="#fff"/>'),
    cloud: '<rect width="1600" height="900" fill="url(#gwGrad)"/>' + [[150, 230, 1.5], [1450, 180, 1.4], [60, 420, 1.7], [1540, 430, 1.9], [240, 560, 1.4], [1360, 590, 1.5], [800, 860, 2.4], [500, 760, 2], [1120, 780, 2]].map(c => cloud(c[0], c[1], c[2], .92)).join('') + g(1450, 330, 1.2, '<ellipse cy="-50" rx="30" ry="36" fill="#f3a0a0"/><path d="M-10-85q-18 34 0 70h20q18-36 0-70z" fill="#ffe0a3"/><path d="M-14-16l6 20M14-16l-6 20" stroke="#a87a55" stroke-width="2"/><rect x="-10" y="4" width="20" height="14" rx="3" fill="#c08a5b"/>'),
    star: '<rect width="1600" height="900" fill="url(#gwGrad)"/>' + Array.from({ length: 70 }, (_, i) => { const rnd = k => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }, x = Math.round((i % 2 ? rnd(1) * 420 : 1600 - rnd(1) * 420)), y = Math.round(80 + rnd(2) * 520), r = 3 + rnd(3) * 7; return `<path transform="translate(${x} ${y}) scale(${r / 5})" d="M0-10L2.6-3L10 0L2.6 3L0 10L-2.6 3L-10 0L-2.6-3z" fill="${i % 3 ? '#f2c94c' : '#fff'}"/>`; }).join('') + g(1450, 230, 1, '<path d="M20-60a62 62 0 1 0 34 92a50 50 0 1 1-34-92z" fill="#ffe08a"/>') + g(150, 260, 1, '<circle r="34" fill="#f4b9a7"/><ellipse rx="62" ry="13" fill="none" stroke="#e6cf94" stroke-width="8" transform="rotate(-18)"/>') 
  };
  const GRAD = { meadow: ['#f1f8f6', '#fdfbf0', '#f1f8ea'], sea: ['#d9f0fb', '#fdf6e6', '#cfeaf5'], cloud: ['#bcd9f8', '#fbdfe8', '#d9e8fb'], star: ['#b9b6ee', '#d8ccf5', '#f7dbe8'] };
  function sky(k) { const c = GRAD[k]; return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gwGrad" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset=".6" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>${SKY[k]}</svg>`; }
  const CSS = `
.gw-sky,.gw-side{position:fixed;z-index:-1;pointer-events:none}
.gw-sky{inset:0}.gw-sky svg{width:100%;height:100%;display:block}
.gw-side{bottom:0;top:0;width:calc((100vw - 1080px)/2 - 10px);display:none}
.gw-side svg{position:absolute;left:0;bottom:0;width:100%;height:100%}
.gw-l{left:0}.gw-r{right:0}
.gw-l svg{-webkit-mask:linear-gradient(90deg,#000 88%,transparent);mask:linear-gradient(90deg,#000 88%,transparent)}
.gw-r svg{-webkit-mask:linear-gradient(270deg,#000 88%,transparent);mask:linear-gradient(270deg,#000 88%,transparent)}
.gw-tag{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;background:rgba(255,255,255,.94);border-radius:999px;padding:3px 12px;font-weight:800;font-size:.9rem;color:#2f5a33;white-space:nowrap}
.gw-band{grid-column:1/-1;display:none;width:100%;height:136px;padding:0;font:inherit;border-radius:20px;overflow:hidden;border:2px solid var(--line);position:relative;cursor:pointer;background:#e6f4fa}
.gw-band svg{width:100%;height:100%;display:block}
.gw-band b{position:absolute;left:10px;top:8px;background:rgba(255,255,255,.94);border-radius:999px;padding:2px 12px;font-size:.92rem;color:#2f5a33}
body[data-gwtab=today] .gw-band{display:block}
[data-gw=sea] .gw-band{background:linear-gradient(#cdeaf9,#fdf1d6)}[data-gw=cloud] .gw-band{background:linear-gradient(#a9cdf6,#fbd9e4)}[data-gw=star] .gw-band{background:linear-gradient(#7f79d0,#c9a9e6)}
@media (min-width:1500px){.gw-side{display:block}body[data-gwtab] .gw-band{display:none}}
@media (max-width:600px){body[data-gwtab] .gw-band{display:none}}
body[data-gw=meadow]:not(.xmas) .topbar{background:#fbfdf5}body[data-gw=sea]:not(.xmas) .topbar{background:#e6f5fc}body[data-gw=cloud]:not(.xmas) .topbar{background:#fdeaf1}body[data-gw=star]:not(.xmas) .topbar{background:#e9e5fb}
body.xmas .gw-sky,body.ty-exam .gw-sky,body.ty-exam .gw-side,body.du-on .gw-side{display:none}
body[data-gw] .pt-bar .pt-sub,body[data-gw] #visitCount{background:rgba(255,255,255,.88);border-radius:8px;padding:1px 8px;color:#5f4a12}
body[data-gw] .site-foot{opacity:1}
body[data-gw] #tab-transfer>.section-sub{width:fit-content;margin-left:auto;margin-right:auto;background:rgba(255,255,255,.88);border-radius:8px;padding:1px 10px;color:#5b4a3e}
.gw-plate{display:flex;width:100%;font:inherit;cursor:pointer;align-items:center;justify-content:center;gap:8px;margin:-4px 0 10px;padding:6px 10px;border-radius:14px;font-weight:900;line-height:1.25;border:4px solid;color:#4a3b32;text-align:left}
.gw-plate i{font-style:normal;font-size:1.7rem}.gw-plate span{font-size:1.05rem}.gw-plate small{display:block;font-size:.85rem;font-weight:800;color:#6b5344}
.gw-plate u{text-decoration:none;display:block;font-size:.95rem;letter-spacing:2px;color:#d29400}.gw-plate em{font-style:normal;color:#d9cfc4}
.gw-plate:focus-visible,.gw-band:focus-visible{outline:3px solid #1d5f9e;outline-offset:2px}
.gw-wood{border-color:#b98555;background:#fdf3e6}
.gw-silver{border-width:5px;border-color:#a9b6c4;background:linear-gradient(135deg,#fff,#e9eff5 45%,#fff 60%,#e3eaf1);box-shadow:0 0 0 2px #dfe6ed}
.gw-gold{border-width:5px;border-color:#e3ab1c;background:linear-gradient(135deg,#fffaf0,#ffedb0 45%,#fffbe8 60%,#ffe9a0);box-shadow:0 0 0 2px #fbe3a0}.gw-gold i{font-size:2rem}
.gw-rainbow{border-width:7px;border-color:transparent;background:linear-gradient(#fffdf8,#fff7fb) padding-box,linear-gradient(90deg,#ee6d6d,#f5a742,#e9cf3c,#5fbf73,#56a5e8,#a27be0) border-box;box-shadow:0 0 10px rgba(162,123,224,.45)}.gw-rainbow i{font-size:2.2rem}
[data-gwr=wood] .pet-stage{border:3px solid #cfa67c}[data-gwr=silver] .pet-stage{border:4px solid #a9b6c4}[data-gwr=gold] .pet-stage{border:5px solid #e8b52f;box-shadow:0 0 18px rgba(232,181,47,.45)}
[data-gwr=rainbow] .pet-stage{border:6px solid transparent;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(160deg,#ee6d6d,#f5a742,#e9cf3c,#5fbf73,#56a5e8,#a27be0) border-box;box-shadow:0 0 22px rgba(162,123,224,.5)}
[data-gwr=wood] .lv-chip{border-color:#b98555;background:#fdf3e6;color:#4a3b32}[data-gwr=silver] .lv-chip{border-color:#94a3b3;background:linear-gradient(135deg,#fff,#e3eaf1);color:#33404d}[data-gwr=gold] .lv-chip{border-color:#d79f10;background:linear-gradient(135deg,#fffaf0,#ffe9a0);color:#553d00}
[data-gwr=rainbow] .lv-chip{border-color:transparent;background:linear-gradient(#fffdf8,#fff7fb) padding-box,linear-gradient(90deg,#ee6d6d,#f5a742,#e9cf3c,#5fbf73,#56a5e8,#a27be0) border-box;color:#4a3b32}
@media print{.gw-sky,.gw-side,.gw-band{display:none!important}}`;

  const off = () => !!(api && api.getState().settings && api.getState().settings.plain);
  const now = () => { const s = api.getState(), lv = window.PuppyMe.level(s.xp_total); return { lv, xp: s.xp_total, days: api.days(), r: rankOf(lv) }; };
  function add(p, tag, cls, h) {
    const e = document.createElement(tag); e.className = 'gw ' + cls; e.innerHTML = h;
    if (tag === 'button') { e.type = 'button'; e.addEventListener('click', () => window.PuppyMe.open()); }
    p.prepend(e); return e;
  }
  function clear() {
    document.querySelectorAll('.gw').forEach(e => e.remove());
    ['gw', 'gwr'].forEach(k => delete document.body.dataset[k]);
  }
  // 每次存檔、換分頁都會叫到：沒有變就什麼都不做
  function paint() {
    if (!api || !window.PuppyMe) return;
    document.body.dataset.gwtab = api.tab();
    const n = now(), who = api.who(), key = off() ? 'off' : [n.lv, n.days, who].join('|');
    if (key === last) return;
    last = key; clear();
    if (key === 'off') return;
    const R = RANKS[n.r], nx = nextStep(n.days), more = nx ? `再 ${nx[0] - n.days} 天長大` : '';
    document.body.dataset.gw = R[4]; document.body.dataset.gwr = R[1];
    const st = document.createElement('style'); st.className = 'gw'; st.textContent = CSS; document.head.append(st);
    add(document.body, 'div', 'gw-side gw-l', side(n.days, false) + `<span class="gw-tag">🌱 學習 ${n.days} 天</span>`);
    add(document.body, 'div', 'gw-side gw-r', side(n.days, true) + `<span class="gw-tag">${more || '🌈 森林長成了'}</span>`);
    add(document.body, 'div', 'gw-sky', sky(R[4]));
    add(document.querySelector('.layout'), 'button', 'gw-band', band(n.days, R[4]) + `<b>🌱 我的森林：學習 ${n.days} 天${more ? '，' + more : ''}</b>`);
    const pl = add(document.querySelector('.pet-stage'), 'button', 'gw-plate gw-' + R[1], `<i>${R[2]}</i><span><span class="gw-who"></span><small>學習 ${n.lv} 級・${R[3]}</small><u aria-hidden="true">${'★'.repeat(n.r + 1)}<em>${'★'.repeat(3 - n.r)}</em></u></span>`);
    pl.querySelector('.gw-who').textContent = who;
  }
  // 「我的資料」視窗裡的一段（me.js 會放進去）
  function html() {
    if (!api) return '';
    const n = now(), R = RANKS[n.r], N = RANKS[n.r + 1], nx = nextStep(n.days), o = off();
    return `<section class="me-row" data-me="grow"><div class="me-top"><b>🌳 我的外觀</b><span class="me-val">${R[2]} ${R[3]}</span></div>
      <p>背景和名字外框看<b>學習等級</b>：現在是${R[5]}、${R[6]}。${N ? `到 ${N[0]} 級會變成${N[5]}、${N[6]}，還差 ${(window.PuppyMe.need(N[0]) - n.xp).toLocaleString('en-US')} 經驗值。` : '已經是最高的一種了！'}</p>
      <p>森林看<b>一共學習幾天</b>（不用連續）：現在 ${n.days} 天。${nx ? `再 ${nx[0] - n.days} 天會有${nx[1]}。` : '森林全部長成了！'}</p>
      <p><button type="button" class="btn btn-soft" data-gwoff style="min-height:44px">${o ? '🌳 打開成長外觀' : '換回簡單版'}</button></p></section>`;
  }
  function bind(card) {
    const b = card.querySelector('[data-gwoff]');
    if (b) b.addEventListener('click', () => { const s = api.getState(); s.settings.plain = !off(); api.save(); paint(); window.PuppyMe.open(); });
  }
  window.PuppyGrow = { paint, html, bind, mount(hooks) { api = hooks; paint(); }, _t: { RANKS, STEPS, rankOf, nextStep, side, band, sky } };
})();
