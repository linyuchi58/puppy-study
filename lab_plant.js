// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：🌱 植物實驗室（v3.87.0，國小三～五年級自然・植物單元）
// 🧪 自由實驗 5 個：
//   A. 植物的身體：點根、莖、葉、花、果實、種子，看它們的功能
//   B. 種子發芽：兩個杯子各自調水、溫度、光，快轉 7 天比一比（發芽要水、空氣、適當溫度；不一定要光）
//   C. 葉子做養分：調陽光、水、二氧化碳，看葉子做出養分、放出氧氣（光合作用，畫面只講白話）
//   D. 水往上爬：白花插色水，看莖把水運上去；切開莖看運水的管子；葉子多寡影響快慢（蒸散作用）
//   E. 鳳仙花的一生：種子→發芽→長出本葉→長大→開花→結果→果實裂開彈出種子
// 🏆 任務挑戰 8 關：上面 5 個實驗各一個任務，再加 3 個挑戰遊戲：
//   小農夫種菜（每天看天氣決定澆水、施肥、搬位置、抓蟲）、植物分類快問快答、校園植物圖鑑（答對收集進圖鑑）
// 寫法跟其他實驗室一樣：attach(ctx)、home(el)、render()、isPlaying()、hide()、leave()；過關用 ctx.grant（會加益智遊戲時間）。
(function () {
  'use strict';

  const W = 800, H = 500;
  let ctx = null, view = null, S = null, timer = 0;
  const $ = s => ctx.pane.querySelector(s);
  const esc = s => ctx ? ctx.esc(s) : String(s);
  const rint = (a, b, r) => a + Math.floor((r || Math.random)() * (b - a + 1));
  function rng(seed) {   // 固定種子的亂數（小農夫的天氣）
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((r || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function mix(c1, c2, t) {   // 兩個 #rrggbb 顏色混合
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');
  }

  // ════════════════════════════════════════════════════════════════════
  //  資料
  // ════════════════════════════════════════════════════════════════════
  const PARTS = [
    { id: 'root', name: '根', ico: '🟫', fn: '把植物<b>固定</b>在土裡，從土壤<b>吸收水分和養分</b>。有的根還會儲存養分，例如紅蘿蔔、地瓜。', lab: [470, 450] },
    { id: 'stem', name: '莖', ico: '🟩', fn: '<b>支撐</b>植物，把根吸收的<b>水分往上運送</b>到葉子，也把葉子做的<b>養分運送</b>到全身。', lab: [455, 345] },
    { id: 'leaf', name: '葉', ico: '🍃', fn: '利用<b>陽光、水和二氧化碳製造養分</b>（光合作用），同時放出氧氣；水分也會從葉子變成水蒸氣散出去（蒸散作用）。', lab: [215, 250] },
    { id: 'flower', name: '花', ico: '🌸', fn: '用顏色和香味<b>吸引蜜蜂、蝴蝶</b>來幫忙傳送花粉；授粉以後，花會慢慢長成<b>果實</b>。', lab: [505, 70] },
    { id: 'fruit', name: '果實', ico: '🫘', fn: '由花長成，<b>保護裡面的種子</b>，也幫助種子<b>傳播</b>到別的地方（被動物吃、隨風飄、自己彈開）。', lab: [660, 165] },
    { id: 'seed', name: '種子', ico: '🟤', fn: '藏著小小的新生命，在<b>有水、有空氣、溫度適當</b>時會發芽，長成新的植物。', lab: [675, 300] }
  ];
  const PART = {}; PARTS.forEach(p => { PART[p.id] = p; });

  // 種子發芽的條件（每個杯子）
  const G_OPTS = {
    water: [['dry', '乾的棉花'], ['wet', '濕的棉花'], ['soak', '泡在水裡']],
    temp: [['warm', '溫暖（室溫）'], ['cold', '很冷（冰箱）']],
    light: [['light', '亮的地方'], ['dark', '暗的箱子裡']]
  };
  const G_ROUNDS = [
    { key: 'water', topic: '水', want: { water: 'dry' }, ans: '需要', expl: '乾的棉花沒有水，種子不會發芽。<b>種子發芽需要水</b>。' },
    { key: 'air', topic: '空氣', want: { water: 'soak' }, ans: '需要', expl: '整個泡在水裡的種子吸不到空氣，不會發芽。<b>種子發芽需要空氣</b>。' },
    { key: 'temp', topic: '溫度', want: { temp: 'cold' }, ans: '需要', expl: '放在冰箱太冷了，種子不會發芽。<b>種子發芽需要適當的溫度</b>。' },
    { key: 'light', topic: '光', want: { light: 'dark' }, ans: '不需要', expl: '暗的箱子裡種子<b>也會發芽</b>，所以<b>發芽不一定需要光</b>！不過長出來的芽黃黃白白、細細長長（豆芽菜就是這樣種的），要長大做養分還是需要陽光。' }
  ];
  // 一杯種子第 d 天長到哪裡：0 沒變、1 吸水膨脹、2 冒出根、3 莖彎彎冒出、4 子葉打開、5～7 越長越高
  function sproutStage(c, d) {
    if (d <= 0) return 0;
    if (c.water === 'dry') return 0;
    if (c.water === 'soak') return 1;            // 吸了水會膨脹，但沒有空氣，不會發芽
    if (c.temp === 'cold') return d >= 3 ? 1 : 0; // 太冷
    return Math.min(7, d);
  }
  const sprouted = (c, d) => sproutStage(c, d) >= 2;

  // 光合作用：陽光 0～3、水 有／沒有、二氧化碳 有／沒有
  const SUN = ['晚上（沒有陽光）', '陰天（陽光弱）', '晴天', '大太陽'];
  function photoRate(p) { return [0, 0.35, 0.7, 1][p.sun] * (p.water ? 1 : 0) * (p.co2 ? 1 : 0); }

  // 一生週期（鳳仙花）
  const LIFE = [
    { name: '種子', txt: '小小的種子藏著新生命，種在土裡，澆水保持濕潤。' },
    { name: '發芽', txt: '種子吸水膨脹，先長出<b>根</b>往下鑽，再長出<b>莖</b>，打開兩片圓圓的<b>子葉</b>。' },
    { name: '長出本葉', txt: '子葉中間長出真正的葉子，叫做<b>本葉</b>，形狀和子葉不一樣。子葉裡的養分用完後會慢慢枯掉。' },
    { name: '長大', txt: '莖越長越高、葉子越來越多，根也越長越多，吸收更多水分。' },
    { name: '開花', txt: '葉子和莖中間開出漂亮的花，吸引蜜蜂、蝴蝶來傳粉。' },
    { name: '結果', txt: '花謝了以後長出<b>果實</b>，鳳仙花的果實毛毛的，裡面有好多種子。' },
    { name: '果實裂開', txt: '成熟的果實一碰就<b>裂開捲起來</b>，把種子彈到遠遠的地方，種子又可以長成新的鳳仙花了！' }
  ];

  // 植物分類快問快答
  const QZ = [
    // 葉脈
    ...[['榕樹', 'net'], ['向日葵', 'net'], ['朱槿（扶桑）', 'net'], ['綠豆', 'net'], ['鳳仙花', 'net'], ['玉米', 'par'], ['稻子', 'par'], ['竹子', 'par'], ['韭菜', 'par'], ['甘蔗', 'par']].map(([n, t]) => ({
      cat: 'vein', pic: 'leaf:' + t, q: `${n}的葉子，葉脈是哪一種？`, ch: ['網狀脈', '平行脈'], a: t === 'net' ? 0 : 1,
      why: t === 'net' ? '葉脈像網子一樣分岔交錯，是<b>網狀脈</b>。' : '葉脈一條一條平行排列，是<b>平行脈</b>。' })),
    // 根
    ...[['稻子', 'fib'], ['玉米', 'fib'], ['蔥', 'fib'], ['韭菜', 'fib'], ['綠豆', 'tap'], ['鳳仙花', 'tap'], ['向日葵', 'tap'], ['紅蘿蔔', 'tap'], ['番茄', 'tap']].map(([n, t]) => ({
      cat: 'root', pic: 'root:' + t, q: `${n}的根是哪一種？`, ch: ['軸根（有一條粗粗的主根）', '鬚根（很多一樣粗細的根）'], a: t === 'tap' ? 0 : 1,
      why: t === 'tap' ? '有一條明顯粗大的主根，旁邊長出小側根，是<b>軸根</b>。' : '沒有明顯的主根，很多細細的根像鬍鬚一樣，是<b>鬚根</b>。' })),
    // 木本／草本
    ...[['榕樹', 'wood'], ['樟樹', 'wood'], ['杜鵑', 'wood'], ['芒果樹', 'wood'], ['茄苳', 'wood'], ['鳳仙花', 'herb'], ['向日葵', 'herb'], ['稻子', 'herb'], ['玉米', 'herb'], ['地瓜', 'herb']].map(([n, t]) => ({
      cat: 'stem', pic: t === 'wood' ? 'emo:🌳' : 'emo:🌿', q: `${n}是木本植物還是草本植物？`, ch: ['木本植物（莖又粗又硬）', '草本植物（莖比較軟）'], a: t === 'wood' ? 0 : 1,
      why: t === 'wood' ? '莖會長得粗粗硬硬的、是木頭，是<b>木本植物</b>。' : '莖比較柔軟、多汁，是<b>草本植物</b>。' })),
    // 莖的生長方式
    ...[['牽牛花', 1, '🌸', '莖會一圈一圈纏繞在竹竿上往上爬'], ['小黃瓜', 2, '🥒', '用捲捲的卷鬚抓住東西往上爬'], ['地瓜', 3, '🍠', '莖貼著地面往旁邊爬，節上長出根'], ['草莓', 3, '🍓', '長出走莖貼著地面爬，再長出新的小草莓苗'], ['向日葵', 0, '🌻', '莖直直的往上長']].map(([n, t, e, why]) => ({
      cat: 'grow', pic: 'emo:' + e, q: `${n}的莖是怎麼生長的？`, ch: ['直立莖', '纏繞莖', '攀緣莖', '匍匐莖'], a: t,
      why: `${why}，是<b>${['直立莖', '纏繞莖', '攀緣莖', '匍匐莖'][t]}</b>。` })),
    // 綜合
    { cat: 'mix', pic: 'leaf:par', q: '葉子是<b>平行脈</b>的植物，根通常是哪一種？', ch: ['軸根', '鬚根'], a: 1, why: '平行脈的植物（像稻子、玉米）通常是<b>鬚根</b>；網狀脈的植物通常是軸根。' },
    { cat: 'mix', pic: 'leaf:net', q: '葉子是<b>網狀脈</b>的植物，根通常是哪一種？', ch: ['軸根', '鬚根'], a: 0, why: '網狀脈的植物（像綠豆、向日葵）通常是<b>軸根</b>。' },
    { cat: 'mix', pic: 'emo:🌵', q: '仙人掌身上尖尖的刺，其實是什麼變成的？', ch: ['葉子', '花', '根'], a: 0, why: '仙人掌的<b>葉子變成刺</b>，可以減少水分散失；綠色肥厚的部分是莖，會儲存水分和做養分。' },
    { cat: 'mix', pic: 'emo:🥕', q: '我們吃的紅蘿蔔，是植物的哪個部位？', ch: ['根', '莖', '果實'], a: 0, why: '紅蘿蔔是儲存很多養分的<b>根</b>。' }
  ];
  const QZ_N = 10, QZ_PASS = 8;

  // 校園植物圖鑑
  const DEX = [
    { id: 'banyan', name: '榕樹', e: '🌳', clue: ['我是常綠的大樹，樹蔭又大又涼。', '我的枝幹會垂下很多鬚鬚，叫做<b>氣生根</b>。', '氣生根碰到地面會變粗，像多了一根柱子。'] },
    { id: 'mimosa', name: '含羞草', e: '🌿', clue: ['我是小小的植物，莖上有小刺。', '我開粉紅色、像毛球一樣的小花。', '我的葉子<b>一碰就合起來、垂下去</b>。'] },
    { id: 'sunflower', name: '向日葵', e: '🌻', clue: ['我是草本植物，可以長得比小朋友還高。', '我的花盤裡有很多種子，就是大家吃的瓜子。', '我開黃色的大花，小時候會<b>跟著太陽轉</b>。'] },
    { id: 'impatiens', name: '鳳仙花', e: '🌺', clue: ['我是三年級常常種的植物，莖粗粗的有點透明。', '我的花有紅、粉紅、白色，以前可以拿來染指甲。', '我的果實成熟後<b>一碰就裂開</b>，把種子彈出去。'] },
    { id: 'camphor', name: '樟樹', e: '🌳', clue: ['我是台灣很常見的大樹，以前台灣出產很多我做的東西。', '我的葉子揉一揉，有<b>清涼的香味</b>。', '我可以提煉<b>樟腦</b>，衣櫃防蟲會用到。'] },
    { id: 'hibiscus', name: '朱槿（扶桑）', e: '🌺', clue: ['我是常見的灌木，常常種成矮矮的圍籬。', '我一年四季都會開花，大大的花多半是紅色。', '我的花中間有一根<b>長長的花蕊伸出來</b>，小朋友喜歡吸我的花蜜。'] },
    { id: 'azalea', name: '杜鵑', e: '🌸', clue: ['我是灌木，校園花圃很常見。', '我的花像小喇叭，有粉紅、白、紅色。', '每年<b>春天</b>開得滿滿一片，很多大學的校園因為我很有名。'] },
    { id: 'flame', name: '鳳凰木', e: '🌳', clue: ['我的葉子像羽毛一樣，由很多小葉子組成。', '我的果實是長長、扁扁、硬硬的豆莢。', '我在<b>夏天畢業季</b>開出火紅色的花。'] },
    { id: 'cassia', name: '阿勃勒', e: '🌼', clue: ['我是大樹，果實像長長的黑色圓棒子。', '我在夏天開花，花是一串一串垂下來的。', '我的花是<b>黃色</b>的，開花時像下了一場<b>黃金雨</b>。'] },
    { id: 'palm', name: '大王椰子', e: '🌴', clue: ['我很高很高，常種在校門口或大道兩旁。', '我的葉子很大，全部長在樹的最上面。', '我的樹幹<b>又直又光滑、灰白色</b>，像一根水泥柱子。'] },
    { id: 'bamboo', name: '竹子', e: '🎋', clue: ['我長得很快，一天可以長高很多。', '我的新芽就是好吃的<b>竹筍</b>。', '我的莖<b>一節一節的，中間是空心的</b>。'] },
    { id: 'morning', name: '牽牛花', e: '🌸', clue: ['我常常爬在圍籬上。', '我的花像一個<b>小喇叭</b>，早上開、中午就謝了。', '我的莖會<b>纏繞</b>在竹竿上往上爬（纏繞莖）。'] },
    { id: 'oxalis', name: '酢漿草', e: '☘️', clue: ['我是草地上很矮的小草。', '我的果實成熟時也會把種子彈出去。', '我的葉子是<b>三片愛心形</b>的小葉組成的。'] },
    { id: 'cactus', name: '仙人掌', e: '🌵', clue: ['我住在很乾燥的地方也活得下去。', '我綠綠肥肥的莖可以儲存水分。', '我的葉子變成了<b>尖尖的刺</b>。'] },
    { id: 'lotus', name: '荷花（蓮）', e: '🌸', clue: ['我長在池塘裡。', '我的地下莖是<b>蓮藕</b>，種子是<b>蓮子</b>。', '我的葉子又大又圓，水滴在上面會<b>滾來滾去</b>。'] },
    { id: 'bischofia', name: '茄苳', e: '🌳', clue: ['我是台灣原生的大樹，很多地方有我的百年老樹。', '我的樹皮是紅褐色的，會一片一片剝落。', '我的葉子是<b>三片小葉一組</b>。'] },
    { id: 'blackboard', name: '黑板樹', e: '🌲', clue: ['我長得很快，常種在校園和路邊。', '我的葉子是<b>一圈一圈</b>長在枝條上的（輪生）。', '以前用我的木材做<b>黑板</b>，所以叫這個名字。'] }
  ];
  const DEX_N = 8, DEX_PASS = 6;
  function dexGot() { try { return JSON.parse(localStorage.getItem('puppy_lab_plant_dex') || '[]') || []; } catch (e) { return []; } }
  function dexAdd(id) { try { const a = dexGot(); if (a.indexOf(id) < 0) { a.push(id); localStorage.setItem('puppy_lab_plant_dex', JSON.stringify(a)); } } catch (e) { /* 忽略 */ } }

  // 小農夫種菜：每天的天氣、蟲（用固定種子產生），一天的結算規則
  const FARM_DAYS = 15, FARM_GOAL = 23, FARM_STAGE = [0, 2, 6, 11, 17, 23];
  const WEA = { sun: { ico: '☀️', name: '晴天' }, cloud: { ico: '☁️', name: '陰天' }, rain: { ico: '🌧️', name: '下雨' } };
  function farmNew(seed) {
    const r = rng(seed), days = [];
    for (let i = 0; i < FARM_DAYS; i++) {
      const x = r();
      days.push({ w: x < 0.45 ? 'sun' : x < 0.75 ? 'cloud' : 'rain', bug: i >= 3 && r() < 0.18 });
    }
    return { seed, days, day: 0, W: 5, N: 2, hp: 5, g: 0, bug: false, out: true, act: { water: false, fert: false, catch: false }, log: [], over: '' };
  }
  function farmStage(g) { let k = 0; FARM_STAGE.forEach((t, i) => { if (g >= t) k = i; }); return k; }
  // 結算一天（會改 f）；回傳這一天發生的事
  function farmStep(f) {
    const d = f.days[f.day], a = f.act, msg = [];
    if (d.bug) f.bug = true;
    if (a.catch && f.bug) { f.bug = false; msg.push('🐛 把蟲抓走了。'); }
    if (a.water) f.W += 3;
    if (a.fert) f.N += 3;
    if (f.out) f.W += d.w === 'sun' ? -3 : d.w === 'cloud' ? -2 : 3;
    else f.W -= 1;
    f.W = Math.max(0, Math.min(10, f.W));
    const light = f.out ? (d.w === 'sun' ? 3 : d.w === 'cloud' ? 2 : 1) : 1;
    const bad = [];
    if (f.W <= 1) bad.push('💧 土太乾了，葉子垂下來。');
    if (f.W >= 9) bad.push('🌊 水太多了，根泡在水裡不能呼吸，快爛掉了。');
    if (f.N >= 8) bad.push('🧪 肥料放太多，根被「燒」傷了。');
    if (f.bug) bad.push('🐛 蟲在偷吃葉子！');
    if (bad.length) { f.hp -= 1; msg.push(...bad); }
    else {
      const add = light * (f.N > 0 ? 1 : 0.5);
      f.g += add;
      if (f.hp < 5) f.hp += 1;
      msg.push(`🌱 長得很好！成長 +${add}${f.N > 0 ? '' : '（沒有肥料，只長一半）'}${light === 1 ? '（光線不夠，長得慢）' : ''}`);
    }
    f.N = Math.max(0, f.N - 1);
    f.day++;
    f.act = { water: false, fert: false, catch: false };
    if (f.hp <= 0) f.over = 'dead';
    else if (f.g >= FARM_GOAL) f.over = 'win';
    else if (f.day >= FARM_DAYS) f.over = 'late';
    f.log = msg;
    return msg;
  }
  // 很會照顧的玩法（只給自動檢查用）
  function farmSmart(f) {
    const d = f.days[f.day];
    f.act.catch = f.bug || d.bug;
    f.out = !(d.w === 'rain' && f.W >= 6);
    const delta = f.out ? (d.w === 'sun' ? -3 : d.w === 'cloud' ? -2 : 3) : -1;
    f.act.water = f.W + delta < 3 && f.W + delta + 3 < 9;
    f.act.fert = f.N <= 1;
  }

  // ════════════════════════════════════════════════════════════════════
  //  任務
  // ════════════════════════════════════════════════════════════════════
  const TASKS = [
    { id: 'plB', kind: 'body', ico: '🌿', short: '認識植物的身體', desc: '把 6 張名牌放到正確的部位', xp: 6,
      learn: '植物的身體有<b>根、莖、葉、花、果實、種子</b>。根吸水、莖運送、葉做養分；花長成果實，果實裡面有種子。' },
    { id: 'plG', kind: 'germ', ico: '🫘', short: '種子發芽偵探', desc: '設計公平的實驗，找出發芽的條件', xp: 8,
      learn: '種子發芽需要<b>水、空氣和適當的溫度</b>，不一定需要光。做實驗時<b>一次只改變一個條件</b>，其他都一樣，才是<b>公平的實驗</b>。' },
    { id: 'plP', kind: 'photo', ico: '🍃', short: '葉子做養分', desc: '讓葉子做出滿滿的養分', xp: 8,
      learn: '葉子裡有綠色的<b>葉綠素</b>，在陽光下把<b>水和二氧化碳</b>做成<b>養分</b>，同時放出<b>氧氣</b>，這叫做<b>光合作用</b>。我們呼吸的氧氣，很多就是植物做出來的！' },
    { id: 'plW', kind: 'water', ico: '💧', short: '水往上爬', desc: '白花插色水，猜一猜、看一看', xp: 8,
      learn: '根吸收的水，會經過<b>莖裡面細細的管子</b>運送到葉子和花。葉子會把水變成水蒸氣散到空氣中（<b>蒸散作用</b>），像吸管一樣把水往上拉，所以葉子多的水跑得比較快。' },
    { id: 'plL', kind: 'life', ico: '🔄', short: '鳳仙花的一生', desc: '把成長順序排好', xp: 6,
      learn: '植物的一生：<b>種子 → 發芽 → 長出本葉 → 長大 → 開花 → 結果</b>，果實裡的種子又會長成新的植物，一代接一代。' },
    { id: 'plF', kind: 'farm', ico: '🧑‍🌾', short: '小農夫種菜', desc: '看天氣照顧鳳仙花，15 天內結出果實', xp: 10,
      learn: '照顧植物：<b>土乾了才澆水</b>、下雨天就不要再澆；<b>肥料少量就好</b>；要有<b>充足的陽光</b>；看到<b>蟲</b>要趕快處理。水太多、肥料太多也會讓植物生病喔！' },
    { id: 'plC', kind: 'quiz', ico: '⚡', short: '分類快問快答', desc: `${QZ_N} 題答對 ${QZ_PASS} 題過關`, xp: 8,
      learn: '分類可以看<b>葉脈</b>（網狀脈／平行脈）、<b>根</b>（軸根／鬚根）、<b>莖</b>（木本／草本；直立、纏繞、攀緣、匍匐）。網狀脈的植物多半是軸根，平行脈的多半是鬚根。' },
    { id: 'plD', kind: 'dex', ico: '📖', short: '校園植物圖鑑', desc: `看提示猜植物，${DEX_N} 題答對 ${DEX_PASS} 題過關`, xp: 8,
      learn: '仔細觀察植物的<b>葉子、花、果實、莖和特別的地方</b>，就能認出它是誰。下課到校園找找看，你認得幾種？' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `植物・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }

  // ════════════════════════════════════════════════════════════════════
  //  畫圖
  // ════════════════════════════════════════════════════════════════════
  const leaf = (x, y, len, ang, w, fill, extra) => `<g transform="translate(${x} ${y}) rotate(${ang})"${extra || ''}><path d="M0 0 Q${len * 0.45} ${-w} ${len} 0 Q${len * 0.45} ${w} 0 0Z" fill="${fill}" stroke="#2e7d32" stroke-width="1.5"/><path d="M2 0 L${len - 4} 0" stroke="#2e7d32" stroke-width="1.2" opacity=".7"/></g>`;
  function flower5(x, y, r, col, ctr) {
    let h = '';
    for (let i = 0; i < 5; i++) { const a = i * 72 - 90, rad = a * Math.PI / 180; h += `<ellipse cx="${(x + Math.cos(rad) * r * 0.8).toFixed(1)}" cy="${(y + Math.sin(rad) * r * 0.8).toFixed(1)}" rx="${r * 0.62}" ry="${r * 0.5}" transform="rotate(${a} ${(x + Math.cos(rad) * r * 0.8).toFixed(1)} ${(y + Math.sin(rad) * r * 0.8).toFixed(1)})" fill="${col}" stroke="${mix(col, '#000000', 0.25)}" stroke-width="1"/>`; }
    return h + `<circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="${ctr || '#ffd54f'}"/>`;
  }
  // 鳳仙花的各個階段（原點＝土面，往上是負的）。o.wilt：枯萎下垂；o.yellow：發黃
  function impatiens(k, o) {
    o = o || {};
    const g = o.yellow ? '#c0ca33' : '#66bb6a', stem = o.yellow ? '#c5c27a' : '#9ccc65';
    const dr = o.wilt ? 28 : 0;
    if (k <= 0) return `<ellipse cx="0" cy="12" rx="8" ry="6" fill="#6d4c41" stroke="#3e2723" stroke-width="1.5"/>`;
    const sh = [0, 30, 55, 105, 115, 120, 120][k];
    let h = '';
    // 根
    const rl = 10 + k * 5;
    h += `<path d="M0 0 L0 ${rl} M0 ${rl * 0.35} l-${6 + k * 2} ${6 + k * 2} M0 ${rl * 0.6} l${6 + k * 2} ${5 + k * 2}" stroke="#efebe9" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    h += `<path d="M0 0 Q${k === 1 ? 6 : 3} ${-sh / 2} 0 ${-sh}" stroke="${stem}" stroke-width="${k < 3 ? 3 : 6}" fill="none" stroke-linecap="round"/>`;
    if (k === 1) h += `<ellipse cx="-10" cy="${-sh - 2}" rx="10" ry="6" fill="${g}" stroke="#2e7d32" transform="rotate(${-15 + dr} -10 ${-sh - 2})"/><ellipse cx="10" cy="${-sh - 2}" rx="10" ry="6" fill="${g}" stroke="#2e7d32" transform="rotate(${15 - dr} 10 ${-sh - 2})"/>`;
    if (k === 2) {
      h += `<ellipse cx="-9" cy="-22" rx="8" ry="5" fill="${mix(g, '#d4e157', 0.4)}" stroke="#2e7d32" transform="rotate(${-10 + dr} -9 -22)"/><ellipse cx="9" cy="-22" rx="8" ry="5" fill="${mix(g, '#d4e157', 0.4)}" stroke="#2e7d32" transform="rotate(${10 - dr} 9 -22)"/>`;
      h += leaf(0, -sh, 24, -140 + dr, 6, g) + leaf(0, -sh, 24, -40 - dr, 6, g);
    }
    if (k >= 3) {
      [-35, -60, -85, -105].forEach((y, i) => {
        const len = 34 - i * 4;
        h += leaf(0, y, len, (i % 2 ? -150 : -160) + dr, 7, g) + leaf(0, y, len, (i % 2 ? -30 : -20) - dr, 7, g);
      });
      h += leaf(0, -sh, 18, -110 + dr, 5, g) + leaf(0, -sh, 18, -70 - dr, 5, g);
    }
    const spots = [[-12, -62], [12, -88], [-12, -90], [12, -60], [0, -116]];
    if (k === 4) spots.forEach(([x, y], i) => { h += flower5(x, y, 8, ['#ec407a', '#f06292', '#e91e63', '#f48fb1', '#ec407a'][i], '#fff59d'); });
    if (k === 5) spots.forEach(([x, y], i) => {
      h += i % 2 ? flower5(x, y, 7, '#f06292', '#fff59d') : `<ellipse cx="${x}" cy="${y + 4}" rx="4.5" ry="11" fill="#9ccc65" stroke="#558b2f" stroke-width="1.2"/><path d="M${x - 4} ${y} l-3 -1 M${x + 4} ${y + 6} l3 -1 M${x - 4} ${y + 8} l-3 1" stroke="#558b2f" stroke-width="1"/>`;
    });
    if (k === 6) {
      [[-12, -62], [12, -60], [0, -116]].forEach(([x, y]) => { h += `<path d="M${x} ${y} q-8 -6 -4 -14 q4 -4 6 2 M${x} ${y} q8 -4 6 -12 q-3 -5 -6 1" stroke="#7cb342" stroke-width="3" fill="none"/>`; });
      [[-45, -120], [40, -135], [-60, -80], [62, -95], [-30, -150], [25, -160]].forEach(([x, y]) => { h += `<circle cx="${x}" cy="${y}" r="4" fill="#5d4037"/><path d="M${x * 0.3} ${y * 0.7} L${x * 0.85} ${y * 0.95}" stroke="#8d6e63" stroke-width="1.2" stroke-dasharray="3 4"/>`; });
    }
    return h;
  }
  const soil = (y, x0, x1) => `<rect x="${x0 || 0}" y="${y}" width="${(x1 || W) - (x0 || 0)}" height="${H - y}" fill="#8d6e63"/><path d="M${x0 || 0} ${y} H${x1 || W}" stroke="#5d4037" stroke-width="3"/>`;

  // ── A. 植物的身體 ──
  function bodySvg() {
    const s = S, sel = s.sel, task = s.task;
    const hl = id => sel === id ? ' class="pl-hl"' : '';
    const BX = 400, GY = 375;
    let h = `<rect width="${W}" height="${H}" fill="#e3f2fd"/>${soil(GY)}`;
    h += `<text x="40" y="60" font-size="44">☀️</text>`;
    // 根
    h += `<g data-part="root"${hl('root')}><path d="M${BX} ${GY} L${BX} 470 M${BX} 395 Q370 410 340 440 M${BX} 395 Q430 410 462 438 M${BX} 425 Q378 440 360 470 M${BX} 425 Q422 440 442 468 M${BX} 455 l-18 22 M${BX} 455 l18 22" stroke="#f5e6c8" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="320" y="${GY + 5}" width="160" height="${H - GY - 10}" fill="transparent"/></g>`;
    // 莖
    h += `<g data-part="stem"${hl('stem')}><path d="M${BX} ${GY} L${BX} 110" stroke="#7cb342" stroke-width="14" stroke-linecap="round"/><path d="M${BX} 215 Q470 200 560 175" stroke="#7cb342" stroke-width="8" fill="none" stroke-linecap="round"/>
      <rect x="${BX - 16}" y="110" width="32" height="${GY - 110}" fill="transparent"/></g>`;
    // 葉
    h += `<g data-part="leaf"${hl('leaf')}>${leaf(BX - 6, 300, 120, 200, 34, '#66bb6a')}${leaf(BX + 6, 300, 120, -20, 34, '#66bb6a')}${leaf(BX - 6, 225, 100, 205, 28, '#81c784')}${leaf(BX + 6, 160, 80, -25, 22, '#81c784')}</g>`;
    // 花
    h += `<g data-part="flower"${hl('flower')}><path d="M${BX} 112 l0 -8" stroke="#7cb342" stroke-width="6"/>${flower5(BX, 88, 30, '#f48fb1', '#ffd54f')}<circle cx="${BX}" cy="88" r="38" fill="transparent"/></g>`;
    // 果實（打開的豆莢）＋種子
    h += `<g data-part="fruit"${hl('fruit')}><path d="M548 178 Q600 165 660 205 Q700 240 690 285 Q640 270 600 240 Q560 210 548 178Z" fill="#aed581" stroke="#558b2f" stroke-width="3"/><path d="M556 182 Q610 190 640 228 Q665 258 684 278" stroke="#7cb342" stroke-width="2" fill="none"/></g>`;
    h += `<g data-part="seed"${hl('seed')}>${[[588, 200], [616, 220], [642, 243], [664, 264]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#c5e1a5" stroke="#33691e" stroke-width="2.5"/>`).join('')}</g>`;
    if (!task && s.bee) h += `<text x="470" y="80" font-size="30" class="pl-bob">🐝</text>`;
    // 名牌
    const show = task ? Object.keys(s.placed) : (s.names ? PARTS.map(p => p.id) : []);
    show.forEach(id => {
      const p = PART[id], [lx, ly] = p.lab;
      h += `<g class="pl-tag"><rect x="${lx - 34}" y="${ly - 20}" width="68" height="34" rx="10" fill="#fffde7" stroke="#f9a825" stroke-width="2.5"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="20" font-weight="900" fill="#5d4037">${p.name}</text></g>`;
    });
    return h;
  }

  // ── B. 種子發芽 ──
  function cupSvg(cx, c, day, label) {
    const st = sproutStage(c, day), top = 250, bot = 420;
    let h = '';
    if (c.temp === 'cold') h += `<rect x="${cx - 120}" y="150" width="240" height="300" rx="16" fill="#e1f5fe" stroke="#4fc3f7" stroke-width="4"/><text x="${cx - 100}" y="180" font-size="22">❄️</text><text x="${cx}" y="178" text-anchor="middle" font-size="16" font-weight="900" fill="#0277bd">冰箱裡</text>`;
    // 杯子
    h += `<path d="M${cx - 80} ${top} L${cx - 62} ${bot} L${cx + 62} ${bot} L${cx + 80} ${top}" fill="#ffffff" fill-opacity=".55" stroke="#90a4ae" stroke-width="4"/>`;
    const cot = c.water === 'dry' ? '#f5f5f5' : '#e3f2fd';
    h += `<path d="M${cx - 68} 360 L${cx - 63} 412 L${cx + 63} 412 L${cx + 68} 360 Q${cx} 348 ${cx - 68} 360Z" fill="${cot}" stroke="#cfd8dc" stroke-width="2"/>`;
    if (c.water === 'soak') h += `<path d="M${cx - 76} 270 L${cx - 63} 412 L${cx + 63} 412 L${cx + 76} 270Z" fill="#4fc3f7" fill-opacity=".45"/>`;
    // 三顆綠豆
    const dark = c.light === 'dark';
    [-40, 0, 40].forEach((dx, i) => {
      const x = cx + dx, y = 352, sw = st >= 1 ? 1.25 : 1;
      if (st >= 2) h += `<path d="M${x} ${y + 4} q${2 - i} 12 ${-2 + i} ${10 + st * 3}" stroke="#fafafa" stroke-width="3" fill="none" stroke-linecap="round"/>`;   // 根
      if (st >= 3) {
        const hgt = st === 3 ? 18 : 18 + (st - 3) * (dark ? 22 : 14);
        const sc = dark ? '#f5f5dc' : (st >= 4 ? '#8bc34a' : '#e6ee9c');
        if (st === 3) h += `<path d="M${x} ${y} q-2 -14 8 -16 q6 0 6 8" stroke="${sc}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
        else {
          h += `<path d="M${x} ${y} Q${x + (i - 1) * 4} ${y - hgt / 2} ${x} ${y - hgt}" stroke="${sc}" stroke-width="${dark ? 3 : 4}" fill="none" stroke-linecap="round"/>`;
          const lc = dark ? '#fff176' : '#66bb6a';
          h += `<ellipse cx="${x - 7}" cy="${y - hgt - 2}" rx="8" ry="5" fill="${lc}" stroke="${dark ? '#c0ca33' : '#2e7d32'}" transform="rotate(-20 ${x - 7} ${y - hgt - 2})"/><ellipse cx="${x + 7}" cy="${y - hgt - 2}" rx="8" ry="5" fill="${lc}" stroke="${dark ? '#c0ca33' : '#2e7d32'}" transform="rotate(20 ${x + 7} ${y - hgt - 2})"/>`;
        }
      }
      if (st < 4) h += `<ellipse cx="${x}" cy="${y}" rx="${9 * sw}" ry="${6 * sw}" fill="#558b2f" stroke="#33691e" stroke-width="1.5"/>`;
    });
    if (dark) h += `<rect x="${cx - 100}" y="196" width="200" height="236" rx="10" fill="#263238" fill-opacity=".45" stroke="#37474f" stroke-width="4" stroke-dasharray="10 6"/><text x="${cx}" y="222" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">📦 暗箱裡</text>`;
    h += `<text x="${cx}" y="460" text-anchor="middle" font-size="22" font-weight="900" fill="#37474f">${label}</text>`;
    const r = day <= 0 ? '' : st >= 2 ? '✅ 發芽了' : st === 1 ? '種子膨脹了，可是沒發芽' : '沒有發芽';
    h += `<text x="${cx}" y="488" text-anchor="middle" font-size="17" font-weight="800" fill="${st >= 2 ? '#2e7d32' : '#c62828'}">${r}</text>`;
    return h;
  }
  function germSvg() {
    const s = S;
    return `<rect width="${W}" height="${H}" fill="#fffaf0"/><rect x="0" y="430" width="${W}" height="70" fill="#d7ccc8"/>
      <text x="${W / 2}" y="40" text-anchor="middle" font-size="26" font-weight="900" fill="#5d4037">第 ${Math.floor(s.day)} 天</text>
      ${cupSvg(220, s.cups[0], Math.floor(s.day), 'A 杯')}${cupSvg(580, s.cups[1], Math.floor(s.day), 'B 杯')}`;
  }
  function condTxt(c) { return ['water', 'temp', 'light'].map(k => G_OPTS[k].find(o => o[0] === c[k])[1]).join('、'); }

  // ── C. 葉子做養分（光合作用） ──
  function photoSvg() {
    const s = S, p = s.p, rate = photoRate(p), t = s.t;
    const sky = ['#263238', '#90a4ae', '#81d4fa', '#4fc3f7'][p.sun];
    let h = `<rect width="${W}" height="${H}" fill="${sky}"/>`;
    if (p.sun === 0) h += `<text x="60" y="80" font-size="46">🌙</text><text x="160" y="60" font-size="18" fill="#fff">✦</text><text x="250" y="110" font-size="14" fill="#fff">✦</text>`;
    else h += `<circle cx="80" cy="80" r="${30 + p.sun * 8}" fill="#ffeb3b" opacity="${0.5 + p.sun * 0.17}"/>${p.sun === 1 ? '<text x="70" y="95" font-size="70">☁️</text>' : ''}`;
    // 盆子、土
    const dry = !p.water;
    h += `<path d="M300 410 L320 490 L480 490 L500 410Z" fill="#d84315"/><rect x="292" y="398" width="216" height="18" rx="5" fill="#bf360c"/><ellipse cx="400" cy="402" rx="100" ry="10" fill="${dry ? '#bcaaa4' : '#5d4037'}"/>`;
    if (dry) h += `<path d="M350 402 l10 -4 l8 6 M420 400 l12 4 l6 -5" stroke="#8d6e63" stroke-width="2" fill="none"/>`;
    // 莖、葉
    const lc = '#43a047';
    h += `<path d="M400 400 L400 170" stroke="#7cb342" stroke-width="12" stroke-linecap="round"/>`;
    h += `<g><path d="M400 260 Q300 150 170 190 Q240 330 400 260Z" fill="${lc}" stroke="#1b5e20" stroke-width="3"/><path d="M400 260 Q300 205 180 192" stroke="#1b5e20" stroke-width="2" fill="none"/>
      <text x="280" y="235" text-anchor="middle" font-size="17" font-weight="900" fill="#e8f5e9">葉綠素</text></g>`;
    h += leaf(400, 300, 120, -25, 34, '#66bb6a') + leaf(400, 180, 80, -60, 22, '#66bb6a') + leaf(400, 200, 80, -130, 22, '#66bb6a');
    // 罩子（沒有二氧化碳）
    if (!p.co2) h += `<path d="M150 400 L150 160 Q150 60 400 60 Q650 60 650 160 L650 400" fill="#e0f7fa" fill-opacity=".25" stroke="#80deea" stroke-width="4"/><text x="400" y="88" text-anchor="middle" font-size="16" font-weight="900" fill="#006064">罩子裡的二氧化碳被吸光了</text>`;
    // 動畫：陽光、水、二氧化碳進去；氧氣出來、養分往下送
    const ph = k => ((t * 0.6 + k) % 1);
    if (p.sun > 0) for (let i = 0; i < 3; i++) { const f = ph(i / 3); h += `<line x1="${110 + f * 120}" y1="${110 + f * 70}" x2="${130 + f * 120}" y2="${122 + f * 70}" stroke="#fff176" stroke-width="5" stroke-linecap="round" opacity="${p.sun / 3}"/>`; }
    if (p.water) for (let i = 0; i < 4; i++) { const f = ph(i / 4); h += `<circle cx="400" cy="${395 - f * 130}" r="5" fill="#29b6f6" stroke="#fff"/>`; }
    if (p.co2) for (let i = 0; i < 3; i++) { const f = ph(i / 3 + 0.1); h += `<g transform="translate(${60 + f * 150} ${300 - f * 60})"><circle r="15" fill="#eceff1" stroke="#78909c" stroke-width="2"/><text y="5" text-anchor="middle" font-size="11" font-weight="900" fill="#455a64">CO₂</text></g>`; }
    if (rate > 0) {
      for (let i = 0; i < 4; i++) { const f = ((t * (0.4 + rate * 0.5) + i / 4) % 1); h += `<g transform="translate(${470 + f * 230 + Math.sin((f + i) * 9) * 8} ${230 - f * 150})"><circle r="15" fill="#e1f5fe" stroke="#039be5" stroke-width="2"/><text y="5" text-anchor="middle" font-size="12" font-weight="900" fill="#01579b">O₂</text></g>`; }
      for (let i = 0; i < 2; i++) { const f = ((t * 0.5 + i / 2) % 1); h += `<rect x="${408}" y="${265 + f * 120}" width="12" height="12" rx="2" fill="#ffb74d" stroke="#e65100"/>`; }
    }
    // 養分倉庫
    const fill = Math.min(1, s.food / 100);
    h += `<g transform="translate(690 150)"><rect x="0" y="0" width="60" height="240" rx="12" fill="#fff" stroke="#6d4c41" stroke-width="3"/><rect x="4" y="${4 + 232 * (1 - fill)}" width="52" height="${232 * fill}" rx="9" fill="#ffb74d"/>
      <text x="30" y="-12" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" stroke="#4e342e" stroke-width="3" paint-order="stroke">養分</text><text x="30" y="125" text-anchor="middle" font-size="18" font-weight="900" fill="#4e342e">${Math.floor(s.food)}%</text></g>`;
    h += `<text x="400" y="30" text-anchor="middle" font-size="20" font-weight="900" fill="${p.sun ? '#1a237e' : '#fff'}">${rate > 0 ? '🍃 葉子正在做養分，放出氧氣！' : '😴 葉子沒辦法做養分'}</text>`;
    return h;
  }

  // ── D. 水往上爬 ──
  const WCOL = { blue: ['#1e88e5', '藍色'], red: ['#e53935', '紅色'], none: ['#b3e5fc', '清水'] };
  function vaseSvg(cx, col, prog, leaves, label) {
    const c = WCOL[col][0], tinted = col !== 'none';
    const stemTop = 120, base = 400, up = Math.min(1, prog / 0.6), pet = Math.max(0, (prog - 0.6) / 0.4);
    let h = `<path d="M${cx - 45} 330 L${cx - 38} 470 L${cx + 38} 470 L${cx + 45} 330Z" fill="#fff" fill-opacity=".5" stroke="#90a4ae" stroke-width="3"/>
      <path d="M${cx - 43} 360 L${cx - 38} 468 L${cx + 38} 468 L${cx + 43} 360Z" fill="${c}" fill-opacity="${tinted ? 0.75 : 0.5}"/>`;
    h += `<line x1="${cx}" y1="${base + 50}" x2="${cx}" y2="${stemTop}" stroke="#9ccc65" stroke-width="8" stroke-linecap="round"/>`;
    if (tinted && up > 0) h += `<line x1="${cx}" y1="${base + 50}" x2="${cx}" y2="${base + 50 - (base + 50 - stemTop) * up}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
    if (leaves) {
      const lf = mix('#66bb6a', c, tinted ? pet * 0.25 : 0);
      h += leaf(cx, 270, 60, 200, 16, lf) + leaf(cx, 230, 60, -20, 16, lf) + leaf(cx, 190, 50, 205, 14, lf);
      if (prog > 0.05) h += `<g class="pl-vapor"><text x="${cx - 72}" y="250" font-size="14" fill="#90a4ae">〰</text><text x="${cx + 52}" y="212" font-size="14" fill="#90a4ae">〰</text></g>`;
    }
    const pc = tinted ? mix('#ffffff', c, pet * 0.75) : '#ffffff';
    for (let i = 0; i < 10; i++) { const a = i * 36, r = a * Math.PI / 180; h += `<ellipse cx="${(cx + Math.cos(r) * 22).toFixed(1)}" cy="${(stemTop - 8 + Math.sin(r) * 16).toFixed(1)}" rx="20" ry="12" fill="${pc}" stroke="#bdbdbd" stroke-width="1.2" transform="rotate(${a} ${(cx + Math.cos(r) * 22).toFixed(1)} ${(stemTop - 8 + Math.sin(r) * 16).toFixed(1)})"/>`; }
    h += `<circle cx="${cx}" cy="${stemTop - 8}" r="12" fill="${pc}" stroke="#bdbdbd"/>`;
    if (label) h += `<text x="${cx}" y="494" text-anchor="middle" font-size="17" font-weight="900" fill="#37474f">${label}</text>`;
    return h;
  }
  function crossSvg(cx, cy, col, prog) {
    const c = WCOL[col][0], on = col !== 'none' && prog > 0.3;
    let h = `<circle cx="${cx}" cy="${cy}" r="70" fill="#dcedc8" stroke="#7cb342" stroke-width="5"/>`;
    for (let i = 0; i < 10; i++) { const r = i * 36 * Math.PI / 180; h += `<circle cx="${(cx + Math.cos(r) * 45).toFixed(1)}" cy="${(cy + Math.sin(r) * 45).toFixed(1)}" r="7" fill="${on ? c : '#aed581'}" stroke="#558b2f"/>`; }
    return h + `<text x="${cx}" y="${cy + 100}" text-anchor="middle" font-size="16" font-weight="900" fill="#33691e">✂️ 莖切開的樣子</text>`;
  }
  function waterSvg() {
    const s = S;
    let h = `<rect width="${W}" height="${H}" fill="#fafafa"/><rect x="0" y="470" width="${W}" height="30" fill="#d7ccc8"/>`;
    h += `<text x="${W / 2}" y="34" text-anchor="middle" font-size="22" font-weight="900" fill="#455a64">⏱ 經過 ${Math.round(s.prog * 24)} 小時</text>`;
    if (s.two) {
      h += vaseSvg(250, s.col, s.prog, true, '有葉子') + vaseSvg(550, s.col, s.prog * 0.55, false, '拔掉葉子');
    } else {
      h += vaseSvg(s.cut ? 260 : 400, s.col, s.prog, s.leaves, '');
      if (s.cut) h += crossSvg(580, 250, s.col, s.prog);
    }
    return h;
  }

  // ── E. 一生週期 ──
  function lifeSvg() {
    const s = S, k = s.k;
    let h = `<rect width="${W}" height="${H}" fill="#e8f5e9"/>${soil(380, 0, 520)}<rect x="520" y="0" width="280" height="${H}" fill="#f1f8e9"/>`;
    h += `<g transform="translate(260 380) scale(2.1)">${impatiens(k)}</g>`;
    if (k === 4) h += `<text x="330" y="150" font-size="30" class="pl-bob">🦋</text>`;
    h += `<text x="260" y="45" text-anchor="middle" font-size="28" font-weight="900" fill="#1b5e20">${k + 1}. ${LIFE[k].name}</text>`;
    if (s.task) return h;   // 任務時不畫循環圖（不然就看得到答案）
    // 右邊的循環圖
    const cx = 660, cy = 245, R = 112;
    h += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#a5d6a7" stroke-width="6" stroke-dasharray="4 10"/>`;
    LIFE.forEach((L, i) => {
      const a = (i / LIFE.length) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, on = i === k;
      h += `<g data-act="life" data-v="${i}" style="cursor:pointer"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 34 : 30}" fill="${on ? '#fff59d' : '#fff'}" stroke="${on ? '#f9a825' : '#81c784'}" stroke-width="${on ? 4 : 2}"/>
        <g transform="translate(${x.toFixed(1)} ${(y + (i === 0 ? -12 : 20)).toFixed(1)}) scale(${i === 0 ? 1.4 : 0.3})">${impatiens(i)}</g>
        <text x="${x.toFixed(1)}" y="${(y + (on ? 50 : 46)).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="900" fill="#33691e">${L.name}</text></g>`;
    });
    h += `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="16" font-weight="900" fill="#558b2f">🔄 一直循環</text>`;
    return h;
  }

  // ── 小農夫 ──
  function farmSvg() {
    const f = S.f, d = f.days[Math.min(f.day, FARM_DAYS - 1)], k = farmStage(f.g);
    const wilt = f.W <= 1 || f.hp <= 2, yellow = f.hp <= 2 || f.N >= 8;
    const sky = d.w === 'sun' ? '#81d4fa' : d.w === 'cloud' ? '#b0bec5' : '#78909c';
    let h = `<rect width="${W}" height="${H}" fill="${sky}"/>`;
    if (d.w === 'sun') h += `<circle cx="90" cy="80" r="44" fill="#ffeb3b"/>`;
    else h += `<text x="40" y="100" font-size="70">${d.w === 'cloud' ? '☁️' : '🌧️'}</text>`;
    if (d.w === 'rain' && f.over === '') for (let i = 0; i < 14; i++) h += `<line x1="${(i * 61) % W}" y1="${(i * 37) % 200 + 120}" x2="${(i * 61) % W - 6}" y2="${(i * 37) % 200 + 140}" stroke="#e3f2fd" stroke-width="3"/>`;
    h += `<rect x="0" y="420" width="${W}" height="80" fill="#a5d6a7"/>`;
    // 屋簷
    h += `<path d="M560 150 L800 110 L800 135 L560 170Z" fill="#8d6e63"/><rect x="560" y="170" width="240" height="250" fill="#ffecb3" opacity=".7"/><text x="680" y="205" text-anchor="middle" font-size="17" font-weight="900" fill="#6d4c41">屋簷下（淋不到雨、陽光少）</text>`;
    const px = f.out ? 300 : 680;
    const wet = f.W >= 7 ? '#4e342e' : f.W >= 3 ? '#6d4c41' : '#bcaaa4';
    h += `<path d="M${px - 70} 330 L${px - 55} 420 L${px + 55} 420 L${px + 70} 330Z" fill="#e64a19"/><rect x="${px - 76}" y="320" width="152" height="16" rx="5" fill="#bf360c"/><ellipse cx="${px}" cy="326" rx="70" ry="8" fill="${wet}"/>`;
    if (f.W >= 9) h += `<ellipse cx="${px}" cy="324" rx="60" ry="6" fill="#4fc3f7" opacity=".7"/>`;
    h += `<g transform="translate(${px} 326) scale(1.9)">${impatiens(k, { wilt, yellow })}</g>`;
    if (f.bug) h += `<text x="${px + 18}" y="${326 - 60 - k * 18}" font-size="30" class="pl-bob">🐛</text>`;
    if (f.over === 'dead') h += `<text x="${px}" y="250" text-anchor="middle" font-size="60">🥀</text>`;
    return h;
  }
  function bar(v, max, col, lo, hi) {
    const zone = lo != null ? `<span class="pl-zone" style="left:${lo / max * 100}%;width:${(hi - lo) / max * 100}%"></span>` : '';
    return `<span class="pl-meter">${zone}<span class="pl-fill" style="width:${Math.min(100, v / max * 100)}%;background:${col}"></span></span>`;
  }

  // 分類題的小圖
  function picSvg(pic) {
    const [k, v] = pic.split(':');
    if (k === 'emo') return `<svg viewBox="0 0 200 160" class="pl-pic"><text x="100" y="112" text-anchor="middle" font-size="90">${v}</text></svg>`;
    if (k === 'leaf') {
      let h = `<path d="M30 80 Q100 10 175 80 Q100 150 30 80Z" fill="#81c784" stroke="#2e7d32" stroke-width="3"/>`;
      if (v === 'net') {
        h += `<path d="M30 80 L175 80" stroke="#1b5e20" stroke-width="3"/>`;
        [55, 80, 105, 130].forEach(x => { h += `<path d="M${x} 80 Q${x + 10} 66 ${x + 16} ${x < 100 ? 56 : 52} M${x} 80 Q${x + 10} 94 ${x + 16} ${x < 100 ? 104 : 108}" stroke="#1b5e20" stroke-width="2" fill="none"/>`; });
        [[72, 66], [97, 62], [122, 64], [72, 94], [97, 98], [122, 96]].forEach(([x, y]) => { h += `<path d="M${x} ${y} l12 4 M${x + 4} ${y - 6} l4 10" stroke="#1b5e20" stroke-width="1" />`; });
      } else {
        h = `<path d="M100 150 Q86 80 100 8 Q114 80 100 150Z" fill="#81c784" stroke="#2e7d32" stroke-width="3"/>`;
        [-8, -4, 0, 4, 8].forEach(dx => { h += `<path d="M${100 + dx * 0.6} 148 Q${100 + dx * 1.4} 80 100 12" stroke="#1b5e20" stroke-width="1.6" fill="none"/>`; });
      }
      return `<svg viewBox="0 0 200 160" class="pl-pic">${h}</svg>`;
    }
    if (k === 'root') {
      let h = `<rect x="0" y="0" width="200" height="40" fill="#e8f5e9"/><rect x="0" y="40" width="200" height="120" fill="#a1887f"/><path d="M100 40 L100 0" stroke="#66bb6a" stroke-width="6"/>`;
      if (v === 'tap') h += `<path d="M100 40 L100 150" stroke="#fff8e1" stroke-width="9" stroke-linecap="round"/>` + [60, 80, 100, 120].map((y, i) => `<path d="M100 ${y} l${i % 2 ? 28 : -28} ${14}" stroke="#fff8e1" stroke-width="3" stroke-linecap="round"/>`).join('');
      else h += [-50, -32, -16, 0, 16, 32, 50].map(dx => `<path d="M100 42 Q${100 + dx * 0.7} 90 ${100 + dx} 135" stroke="#fff8e1" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('');
      return `<svg viewBox="0 0 200 160" class="pl-pic">${h}</svg>`;
    }
    return '';
  }

  // ════════════════════════════════════════════════════════════════════
  //  場景
  // ════════════════════════════════════════════════════════════════════
  const TITLE = { body: '🌿 植物的身體', germ: '🫘 種子發芽', photo: '🍃 葉子做養分（光合作用）', water: '💧 水往上爬', life: '🔄 鳳仙花的一生', farm: '🧑‍🌾 小農夫種菜', quiz: '⚡ 植物分類快問快答', dex: '📖 校園植物圖鑑', book: '📖 我的校園植物圖鑑' };
  function newScene(task, kind) {
    const s = { task, kind: task ? task.kind : kind, tries: 0, done: false, t0: Date.now() };
    if (s.kind === 'body') Object.assign(s, { sel: null, names: false, bee: true, placed: {}, pick: null });
    if (s.kind === 'germ') {
      Object.assign(s, { day: 0, run: false, cups: [{ water: 'wet', temp: 'warm', light: 'light' }, { water: 'dry', temp: 'cold', light: 'dark' }] });
      if (task) Object.assign(s, { round: 0, phase: 'set', fair: false });
    }
    if (s.kind === 'photo') Object.assign(s, { p: task ? { sun: 0, water: false, co2: false } : { sun: 2, water: true, co2: true }, t: 0, food: 0, phase: 'make', qi: 0 });
    if (s.kind === 'water') Object.assign(s, { col: task ? 'blue' : 'red', prog: 0, leaves: true, cut: false, two: false, run: false, step: 0 });
    if (s.kind === 'life') Object.assign(s, { k: 0, auto: false });
    if (task && s.kind === 'life') Object.assign(s, { order: shuffle(LIFE.slice(0, 6).map((_, i) => i)), got: 0 });
    if (s.kind === 'farm') s.f = farmNew((Date.now() & 0xffffff) ^ 0x5eed);
    if (s.kind === 'quiz') Object.assign(s, { qs: pickQuiz(), i: 0, right: 0, ans: null });
    if (s.kind === 'dex') Object.assign(s, { qs: pickDex(), i: 0, right: 0, ans: null, hint: 1, hints: 0, choices: [] });
    return s;
  }
  function pickQuiz(r) {   // 每種類型都抽到一些
    const by = {}; QZ.forEach(q => { (by[q.cat] = by[q.cat] || []).push(q); });
    const out = [];
    [['vein', 3], ['root', 2], ['stem', 2], ['grow', 2], ['mix', 1]].forEach(([c, n]) => { out.push(...shuffle(by[c], r).slice(0, n)); });
    return shuffle(out, r).map(q => { const order = q.ch.length === 4 ? [0, 1, 2, 3] : shuffle(q.ch.map((_, i) => i), r); return Object.assign({}, q, { order }); });
  }
  function pickDex(r) {
    const got = dexGot(), fresh = shuffle(DEX.filter(d => got.indexOf(d.id) < 0), r), old = shuffle(DEX.filter(d => got.indexOf(d.id) >= 0), r);
    return fresh.concat(old).slice(0, DEX_N).map(d => {
      const others = shuffle(DEX.filter(x => x.id !== d.id), r).slice(0, 3);
      return { d, choices: shuffle([d].concat(others), r).map(x => x.id) };
    });
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  function stopLoop() { if (timer) { clearInterval(timer); timer = 0; } }
  function loop(fn) { stopLoop(); let last = Date.now(); timer = setInterval(() => { const n = Date.now(), dt = Math.min(0.2, (n - last) / 1000); last = n; if (!view || !S) { stopLoop(); return; } fn(dt); }, 50); }
  function say(m, cls) { const e = $('#lbMsg'); if (e) { e.innerHTML = m || ''; e.className = 'lb-msg ' + (cls || ''); } }
  function paint() { const g = $('#plSvg'); if (g && S) g.innerHTML = drawStage(); }
  function drawStage() {
    switch (S.kind) {
      case 'body': return bodySvg();
      case 'germ': return germSvg();
      case 'photo': return photoSvg();
      case 'water': return waterSvg();
      case 'life': return lifeSvg();
      case 'farm': return farmSvg();
      default: return '';
    }
  }
  const seg = (act, list, cur) => `<span class="lb-seg pl-seg">${list.map(([v, t]) => `<button data-act="${act}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</span>`;

  function sideHtml() {
    const s = S, t = s.task;
    switch (s.kind) {
      case 'body':
        if (t) return `<h4>🏷️ 名牌</h4><p class="pl-small">點一下名牌，再點植物的部位（也可以直接拖過去）。</p><div class="pl-chips">${PARTS.map(p => s.placed[p.id] ? '' : `<button class="pl-chip${s.pick === p.id ? ' on' : ''}" data-chip="${p.id}">${p.name}</button>`).join('')}</div>
          <div class="lb-info">已經放好 ${Object.keys(s.placed).length}／6 張</div>`;
        return `<h4>👆 點植物的部位</h4>${s.sel ? `<div class="lb-info pl-part"><b class="pl-big">${PART[s.sel].name}</b><br>${PART[s.sel].fn}</div>` : '<div class="lb-info">點點看根、莖、葉、花、果實、種子，看看它們在做什麼。</div>'}
          <label class="lb-chk"><input type="checkbox" data-opt="names"${s.names ? ' checked' : ''}><span>顯示全部名稱</span></label>`;
      case 'germ': {
        const cupCtl = (i, lock) => `<div class="pl-cup"><b>${i ? 'B' : 'A'} 杯${lock ? '（固定）' : ''}</b>${['water', 'temp', 'light'].map(k => lock ? `<div class="pl-small">・${G_OPTS[k].find(o => o[0] === s.cups[i][k])[1]}</div>` : `<div class="pl-row">${seg('g' + i + k, G_OPTS[k], s.cups[i][k])}</div>`).join('')}</div>`;
        if (t) {
          const R = G_ROUNDS[s.round];
          return `<h4>🔍 第 ${s.round + 1}／4 題：發芽需不需要「${R.topic}」？</h4>${cupCtl(0, true)}${s.phase === 'set' ? cupCtl(1, false) : `<div class="pl-cup"><b>B 杯</b><div class="pl-small">${esc(condTxt(s.cups[1]))}</div></div>`}`;
        }
        return `<h4>🧪 設定兩個杯子</h4>${cupCtl(0, false)}${cupCtl(1, false)}<div class="lb-row"><button class="btn btn-orange" data-act="grow">${s.day >= 7 ? '🔁 再做一次' : s.run ? '⏳ 觀察中…' : '▶ 快轉 7 天'}</button></div>`;
      }
      case 'photo': {
        const p = s.p;
        return `<h4>🎛️ 調整條件</h4><div class="pl-small">☀️ 陽光</div><div class="pl-row">${seg('sun', SUN.map((n, i) => [i, ['🌙', '☁️', '🌤️', '☀️'][i]]), p.sun)}</div><div class="pl-small">${SUN[p.sun]}</div>
          <div class="pl-small">💧 水</div><div class="pl-row">${seg('pw', [[1, '有澆水'], [0, '土很乾']], p.water ? 1 : 0)}</div>
          <div class="pl-small">💨 空氣裡的二氧化碳</div><div class="pl-row">${seg('co2', [[1, '有'], [0, '罩起來吸光']], p.co2 ? 1 : 0)}</div>
          <div class="lb-info">做養分的速度：<b>${Math.round(photoRate(p) * 100)}%</b>${!t ? '' : '<br>目標：養分倉庫裝滿 100%'}</div>`;
      }
      case 'water':
        if (t) return `<h4>💧 第 ${Math.min(3, s.step + 1)}／3 題</h4><div class="lb-info">先猜猜看，再看實驗結果！</div>`;
        return `<h4>🎨 水的顏色</h4><div class="pl-row">${seg('col', Object.keys(WCOL).map(k => [k, WCOL[k][1]]), s.col)}</div>
          <label class="lb-chk"><input type="checkbox" data-opt="leaves"${s.leaves ? ' checked' : ''}${s.two ? ' disabled' : ''}><span>🍃 留著葉子</span></label>
          <label class="lb-chk"><input type="checkbox" data-opt="two"${s.two ? ' checked' : ''}><span>⚖️ 有葉子和沒葉子比一比</span></label>
          <label class="lb-chk"><input type="checkbox" data-opt="cut"${s.cut ? ' checked' : ''}${s.two ? ' disabled' : ''}><span>✂️ 切開莖看看</span></label>
          <div class="lb-row"><button class="btn btn-orange" data-act="wrun">${s.prog >= 1 ? '🔁 重新開始' : s.run ? '⏸ 暫停' : '▶ 快轉'}</button></div>`;
      case 'life':
        if (t) return `<h4>🔢 依照順序點</h4><p class="pl-small">從「種子」開始，照鳳仙花長大的順序點下面的卡片。</p><div class="lb-info">已經排好 ${s.got}／6</div>`;
        return `<h4>${s.k + 1}. ${LIFE[s.k].name}</h4><div class="lb-info">${LIFE[s.k].txt}</div>
          <div class="lb-row"><button class="btn btn-soft" data-act="lprev">◀ 上一步</button><button class="btn btn-orange" data-act="lnext">下一步 ▶</button></div>
          <label class="lb-chk"><input type="checkbox" data-opt="auto"${s.auto ? ' checked' : ''}><span>▶ 自動播放</span></label>`;
      case 'farm': {
        const f = s.f, d = f.days[Math.min(f.day, FARM_DAYS - 1)], k = farmStage(f.g), nx = FARM_STAGE[k + 1];
        const todayBug = f.bug || d.bug;
        return `<h4>📅 第 ${Math.min(f.day + 1, FARM_DAYS)}／${FARM_DAYS} 天　${WEA[d.w].ico} ${WEA[d.w].name}</h4>
          <div class="pl-stat">❤️ 健康 ${'❤️'.repeat(Math.max(0, f.hp))}${'🤍'.repeat(Math.max(0, 5 - f.hp))}</div>
          <div class="pl-stat">💧 土裡的水 ${bar(f.W, 10, f.W <= 1 || f.W >= 9 ? '#e53935' : '#29b6f6', 2, 9)}</div>
          <div class="pl-stat">🧪 肥料 ${bar(f.N, 10, f.N >= 8 ? '#e53935' : '#8d6e63', 1, 8)}</div>
          <div class="pl-stat">🌱 ${LIFE[Math.min(k, 5)].name}${nx ? `（下一階段還要 ${Math.max(0, nx - f.g).toFixed(1).replace('.0', '')}）` : ''} ${bar(f.g, FARM_GOAL, '#66bb6a')}</div>
          ${f.over ? '' : `<div class="pl-small">今天要做什麼？（可以選好幾個）</div>
          <div class="pl-acts"><button class="pl-act${f.act.water ? ' on' : ''}" data-act="fw">💧 澆水</button><button class="pl-act${f.act.fert ? ' on' : ''}" data-act="ff">🧪 施肥</button>
          <button class="pl-act${f.act.catch ? ' on' : ''}" data-act="fc"${todayBug ? '' : ' disabled'}>🐛 抓蟲</button><button class="pl-act" data-act="fm">${f.out ? '🏠 搬到屋簷下' : '☀️ 搬到外面'}</button></div>
          <div class="lb-row"><button class="btn btn-orange" data-act="fday">🌙 過一天 ▶</button></div>`}
          ${todayBug && !f.over ? '<div class="lb-info pl-warn">🐛 葉子上有蟲！</div>' : ''}`;
      }
      default: return '';
    }
  }
  function taskBox() {
    const s = S, t = s.task;
    if (!t) return '';
    const k = TASKS.indexOf(t);
    const txt = {
      body: '這株植物的名牌掉了！把<b>根、莖、葉、花、果實、種子</b> 6 張名牌放回正確的地方。',
      germ: '當個小小科學家：A 杯固定不動，把 <b>B 杯調成「只有一個條件和 A 杯不一樣」</b>，做一個<b>公平的實驗</b>，再判斷結果。',
      photo: '天黑了、土也乾了，植物還被罩子罩住！調整條件，讓葉子把<b>養分倉庫裝滿 100%</b>。',
      water: '白色的花插在有顏色的水裡會怎樣？<b>先猜猜看</b>，再快轉看實驗結果。',
      life: '鳳仙花的成長照片被打亂了！<b>照順序</b>把它們排好。',
      farm: '幫忙照顧一盆鳳仙花！每天看<b>天氣</b>，決定要不要<b>澆水、施肥、搬位置、抓蟲</b>，在 15 天內讓它<b>結出果實</b>。',
      quiz: `看圖回答植物分類的問題，<b>${QZ_N} 題答對 ${QZ_PASS} 題</b>就過關。`,
      dex: `看提示猜猜是哪一種校園植物，答對就收進圖鑑！<b>${DEX_N} 題答對 ${DEX_PASS} 題</b>過關（提示越少越厲害）。`
    }[t.kind];
    return `<div class="lb-task"><span class="lb-tno">任務 ${k + 1}</span>${txt}</div>`;
  }
  function renderPlay() {
    const s = S, t = s.task;
    const title = t ? `${t.ico} ${t.short}` : TITLE[s.kind];
    const hasStage = ['body', 'germ', 'photo', 'water', 'life', 'farm'].indexOf(s.kind) >= 0;
    let body;
    if (s.kind === 'quiz' || s.kind === 'dex') body = `<div class="pl-qwrap" id="plQ"></div>`;
    else if (s.kind === 'book') body = bookHtml();
    else body = `<div class="lb-wrap"><div class="lb-stage"><svg id="plSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"></svg></div><div class="lb-side" id="plSide"></div></div>`;
    ctx.pane.innerHTML = `<div class="card-box">${ctx.bar(esc(title), { reset: hasStage })}${taskBox()}${body}
      ${s.kind === 'life' && t ? '<div class="pl-cards" id="plCards"></div>' : ''}
      <div class="lb-msg" id="lbMsg"></div><div id="lbQuiz"></div><div id="lbActs"></div></div>`;
    ctx.bindBar({ reset: () => { const k = TASKS.indexOf(t); if (t) startTask(k); else startFree(s.kind); } });
    if (hasStage) { paint(); paintSide(); bindStage(); }
    if (s.kind === 'quiz') quizShow();
    if (s.kind === 'dex') dexShow();
    if (s.kind === 'book') bindBook();
    if (s.kind === 'life' && t) cardsShow();
    if (s.kind === 'germ' && t) germPrompt();
    if (s.kind === 'water' && t) waterStep();
    if (s.kind === 'photo') photoStart();
    if (s.kind === 'life' && !t && s.auto) lifeAuto();
    if (s.kind === 'body' && !t) say('👆 點一下植物的部位');
    if (s.kind === 'farm') farmIntro();
  }
  function paintSide() {
    const e = $('#plSide'); if (!e) return;
    e.innerHTML = sideHtml();
    e.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act, b.dataset.v)));
    e.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => opt(c.dataset.opt, c.checked)));
    e.querySelectorAll('[data-chip]').forEach(c => bindChip(c));
  }

  // ── 點畫面 ──
  function bindStage() {
    const svg = $('#plSvg'); if (!svg) return;
    svg.addEventListener('click', ev => {
      const a = ev.target.closest('[data-act]');
      if (a) { act(a.dataset.act, a.dataset.v); return; }
      const p = ev.target.closest('[data-part]');
      if (p && S.kind === 'body') partTap(p.dataset.part);
    });
  }
  function partTap(id) {
    const s = S;
    if (!s.task) { s.sel = id; s.bee = false; ctx.snd('tap'); paint(); paintSide(); say(`${PART[id].name}：${PART[id].fn}`); return; }
    if (!s.pick) { say('先點右邊的一張名牌，再點植物的部位喔！', 'warn'); return; }
    place(s.pick, id);
  }
  function place(chip, part) {
    const s = S;
    if (s.done || s.placed[chip]) return;
    if (chip === part) {
      s.placed[chip] = 1; s.pick = null; ctx.snd('hit');
      say(`✅ 對了！${PART[chip].name}：${PART[chip].fn}`, 'good');
      paint(); paintSide();
      if (Object.keys(s.placed).length === 6) { s.done = true; setTimeout(() => finish(s.tries === 0 ? 3 : s.tries <= 2 ? 2 : 1), 600); }
    } else {
      s.tries++; ctx.snd('bad');
      say(`❌ 這裡不是「${PART[chip].name}」，再想想看！（這裡是會${{ root: '吸水的地方', stem: '支撐和運送的地方', leaf: '做養分的地方', flower: '吸引蜜蜂的地方', fruit: '保護種子的地方', seed: '會發芽的地方' }[part]}）`, 'bad');
    }
  }
  // 名牌：點一下選起來；或按住拖到部位上放開
  function bindChip(el) {
    el.addEventListener('pointerdown', ev => {
      const id = el.dataset.chip, x0 = ev.clientX, y0 = ev.clientY;
      let ghost = null;
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      const move = e => {
        if (!ghost && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
          ghost = document.createElement('div'); ghost.className = 'pl-ghost'; ghost.textContent = PART[id].name; document.body.appendChild(ghost);
        }
        if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; e.preventDefault(); }
      };
      const up = e => {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (ghost) {
          ghost.remove();
          const hit = document.elementFromPoint(e.clientX, e.clientY), p = hit && hit.closest && hit.closest('[data-part]');
          if (p) place(id, p.dataset.part);
        } else { S.pick = S.pick === id ? null : id; ctx.snd('tap'); paintSide(); if (S.pick) say(`👉 現在點植物上的「${PART[id].name}」`); }
      };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }

  function opt(k, on) {
    const s = S;
    if (s.kind === 'body' && k === 'names') { s.names = on; paint(); }
    if (s.kind === 'water') { s[k] = on; if (k === 'two' && on) { s.cut = false; s.leaves = true; } paint(); paintSide(); }
    if (s.kind === 'life' && k === 'auto') { s.auto = on; if (on) lifeAuto(); else stopLoop(); }
  }

  function act(a, v) {
    const s = S; if (!s) return;
    // 種子發芽
    let m = /^g([01])(water|temp|light)$/.exec(a);
    if (m) {
      if (s.run) return;
      if (s.task && m[1] === '0') return;
      s.cups[+m[1]][m[2]] = v; s.day = 0; ctx.snd('tap'); paint(); paintSide();
      if (s.task) say('設定好了就按「✅ 開始實驗」。');
      return;
    }
    if (a === 'grow') { germRun(); return; }
    if (a === 'gstart') { germCheck(); return; }
    // 光合作用
    if (a === 'sun') { s.p.sun = +v; ctx.snd('tap'); paintSide(); paint(); return; }
    if (a === 'pw') { s.p.water = v === '1'; ctx.snd('tap'); paintSide(); paint(); return; }
    if (a === 'co2') { s.p.co2 = v === '1'; ctx.snd('tap'); paintSide(); paint(); return; }
    // 水往上爬
    if (a === 'col') { s.col = v; s.prog = 0; ctx.snd('tap'); paint(); paintSide(); return; }
    if (a === 'wrun') { if (s.prog >= 1) { s.prog = 0; s.run = false; } else s.run = !s.run; ctx.snd('tap'); if (s.run) waterRun(); else stopLoop(); paint(); paintSide(); return; }
    // 一生
    if (a === 'lnext' || a === 'lprev' || a === 'life') {
      if (s.task) return;
      s.k = a === 'life' ? +v : (s.k + (a === 'lnext' ? 1 : LIFE.length - 1)) % LIFE.length;
      ctx.snd('tap'); paint(); paintSide(); return;
    }
    // 小農夫
    if (s.kind === 'farm' && !s.f.over) {
      const f = s.f;
      if (a === 'fw') f.act.water = !f.act.water;
      if (a === 'ff') f.act.fert = !f.act.fert;
      if (a === 'fc') f.act.catch = !f.act.catch;
      if (a === 'fm') f.out = !f.out;
      if (a === 'fday') { farmDay(); return; }
      ctx.snd('tap'); paint(); paintSide();
    }
  }

  // ── B. 種子發芽 ──
  function germRun(after) {
    const s = S;
    if (s.run) return;
    if (s.day >= 7) { s.day = 0; }
    s.run = true; paintSide(); ctx.snd('tap');
    loop(dt => {
      s.day = Math.min(7, s.day + dt * 2);
      paint();
      if (s.day >= 7) {
        stopLoop(); s.run = false; paintSide();
        if (after) after();
        else say(`A 杯（${condTxt(s.cups[0])}）${sprouted(s.cups[0], 7) ? '發芽了' : '沒發芽'}；B 杯（${condTxt(s.cups[1])}）${sprouted(s.cups[1], 7) ? '發芽了' : '沒發芽'}。${s.cups.some(c => c.light === 'dark' && sprouted(c, 7)) ? '🔎 暗處長的芽黃黃白白、細細長長，就像豆芽菜！' : ''}`, 'good');
      }
    });
  }
  function germPrompt() {
    const s = S, R = G_ROUNDS[s.round];
    const acts = $('#lbActs');
    if (s.phase === 'set') { acts.innerHTML = '<div class="lb-row"><button class="btn btn-orange" data-act="gstart">✅ 開始實驗</button></div>'; say(`想知道「${R.topic}」會不會影響發芽：把 B 杯調成<b>只有${R.key === 'air' ? '「有沒有空氣」（提示：用水的選項）' : '「' + R.topic + '」'}和 A 杯不一樣</b>。`); }
    acts.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));
  }
  function germFair(round, c) {
    const R = G_ROUNDS[round], A = { water: 'wet', temp: 'warm', light: 'light' };
    const diff = Object.keys(A).filter(k => c[k] !== A[k]);
    const wk = Object.keys(R.want)[0];
    if (diff.length === 0) return 'same';
    if (diff.length > 1) return 'many';
    if (diff[0] !== wk) return 'other';
    if (c[wk] !== R.want[wk]) return 'wrongval';
    return 'ok';
  }
  function germCheck() {
    const s = S, R = G_ROUNDS[s.round];
    if (s.phase !== 'set' || s.run) return;
    const r = germFair(s.round, s.cups[1]);
    if (r !== 'ok') {
      s.tries++; ctx.snd('bad');
      say('❌ ' + ({
        same: 'B 杯和 A 杯完全一樣，這樣比不出差別喔！',
        many: 'B 杯有好幾個條件和 A 杯不一樣，就不知道是哪一個造成的。<b>一次只改一個條件</b>！',
        other: `改錯條件了！這一題要比的是「${R.topic}」。`,
        wrongval: R.key === 'water' ? '「泡在水裡」不只改變了水，也讓種子吸不到空氣，這樣就同時改了兩件事喔！要比「有沒有水」，用「乾的棉花」。' : '條件選得不對，再想想看。'
      })[r], 'bad');
      return;
    }
    s.phase = 'run'; s.day = 0; paintSide();
    $('#lbActs').innerHTML = '';
    say('✅ 這是公平的實驗！快轉 7 天看看……', 'good');
    germRun(() => {
      s.phase = 'ask';
      const a = sprouted(s.cups[1], 7);
      say(`結果：A 杯發芽了，B 杯${a ? '<b>也發芽了</b>' : '<b>沒有發芽</b>'}。`);
      const box = $('#lbQuiz');
      box.innerHTML = `<div class="pl-ask"><b>所以，種子發芽需不需要「${R.topic}」？</b><div class="lb-row"><button class="btn btn-soft pl-ans" data-a="需要">需要</button><button class="btn btn-soft pl-ans" data-a="不需要">不需要</button></div></div>`;
      box.querySelectorAll('.pl-ans').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.a !== R.ans) { s.tries++; ctx.snd('bad'); b.disabled = true; say('❌ 再看一次 A 杯和 B 杯的結果想想看！', 'bad'); return; }
        ctx.snd('hit'); box.innerHTML = `<div class="lb-learn">✅ ${R.expl}</div>`;
        if (s.round >= G_ROUNDS.length - 1) { s.done = true; setTimeout(() => finish(s.tries <= 1 ? 3 : s.tries <= 3 ? 2 : 1), 900); return; }
        box.innerHTML += '<div class="lb-row"><button class="btn btn-orange" id="plNextR">下一題 ▶</button></div>';
        $('#plNextR').addEventListener('click', () => {
          s.round++; s.phase = 'set'; s.day = 0;
          s.cups[1] = { water: ['wet', 'dry'][rint(0, 1)], temp: 'cold', light: 'dark' };
          if (germFair(s.round, s.cups[1]) === 'ok') s.cups[1].water = 'dry';
          box.innerHTML = ''; paint(); paintSide(); germPrompt();
        });
      }));
    });
  }

  // ── C. 光合作用 ──
  const PQ = [
    { q: '光合作用時，植物會放出哪一種氣體？', ch: ['氧氣', '二氧化碳', '水蒸氣'], a: 0, why: '植物吸進二氧化碳、放出<b>氧氣</b>。' },
    { q: '植物主要在哪個部位做養分？', ch: ['葉子', '根', '花'], a: 0, why: '<b>葉子</b>裡有葉綠素，是做養分的工廠。' },
    { q: '下面哪一個<b>不是</b>葉子做養分需要的？', ch: ['肥料', '陽光', '水'], a: 0, why: '做養分需要<b>陽光、水、二氧化碳</b>。肥料是幫助植物長得好的養分（礦物質），但不是光合作用的材料。' }
  ];
  function photoStart() {
    const s = S;
    loop(dt => {
      s.t += dt;
      const r = photoRate(s.p);
      if (s.phase === 'make' && r > 0) s.food = Math.min(100, s.food + dt * 14 * r);
      if (!s.task && s.food >= 100) s.food = 0;
      paint();
      if (s.task && s.phase === 'make' && s.food >= 100) { s.phase = 'quiz'; ctx.snd('hit'); say('🎉 養分裝滿了！再回答 3 個小問題。', 'good'); photoQuiz(); }
    });
    if (s.task) say('提示：葉子做養分需要三樣東西，缺一樣都不行！');
    else say('調調看右邊的條件，看看葉子什麼時候能做出養分。');
  }
  function photoQuiz() {
    const s = S, box = $('#lbQuiz');
    if (s.qi >= PQ.length) { s.done = true; finish(ctx.triesStars(s.tries + 1)); return; }
    const q = PQ[s.qi];
    box.innerHTML = `<div class="pl-ask"><b>❓ ${q.q}</b><div class="lb-row">${q.ch.map((c, i) => `<button class="btn btn-soft pl-ans" data-i="${i}">${c}</button>`).join('')}</div></div>`;
    box.querySelectorAll('.pl-ans').forEach(b => b.addEventListener('click', () => {
      if (+b.dataset.i !== q.a) { s.tries++; ctx.snd('bad'); b.disabled = true; say('❌ 不對喔，再想一想！', 'bad'); return; }
      ctx.snd('hit'); say('✅ ' + q.why, 'good'); s.qi++; setTimeout(() => { if (S === s) photoQuiz(); }, 900);
    }));
  }

  // ── D. 水往上爬 ──
  function waterRun(after, speed) {
    const s = S;
    s.run = true;
    loop(dt => {
      s.prog = Math.min(1, s.prog + dt * (speed || 0.18) * (s.two || s.leaves ? 1 : 0.55));
      paint();
      if (s.prog >= 1) { stopLoop(); s.run = false; paintSide(); if (after) after(); else say(s.col === 'none' ? '清水看不出來，換有顏色的水試試看！' : `花瓣慢慢變成${WCOL[s.col][1]}了！水從莖運送到花瓣。${s.cut ? '切開的莖裡，有顏色的小點點就是運水的管子。' : ''}`, 'good'); }
    });
  }
  const WQ = [
    { q: '白色的花插在<b>藍色的水</b>裡，過了一天，花瓣會變成什麼樣子？', ch: ['變成藍色', '還是白色', '變成紅色'], a: 0, why: '藍色的水被莖運送到花瓣，<b>花瓣變藍了</b>！', setup: s => { s.two = false; s.cut = false; s.leaves = true; s.prog = 0; } },
    { q: '把莖橫著切開，看到一圈<b>藍色的小點點</b>，那是什麼？', ch: ['運送水分的管子', '莖裡面的種子', '莖生病了'], a: 0, why: '莖裡有很多細細的<b>管子</b>，負責把水從根運到上面。', setup: s => { s.cut = true; s.prog = 1; } },
    { q: '一枝留著葉子、一枝把葉子拔掉，哪一枝的花會<b>比較快</b>變色？', ch: ['留著葉子的', '拔掉葉子的', '一樣快'], a: 0, why: '葉子會讓水變成水蒸氣散出去（<b>蒸散作用</b>），把水往上拉，所以<b>有葉子的比較快</b>。', setup: s => { s.cut = false; s.two = true; s.prog = 0; } }
  ];
  function waterStep() {
    const s = S, q = WQ[s.step], box = $('#lbQuiz');
    if (!q) { s.done = true; finish(ctx.triesStars(s.tries + 1)); return; }
    q.setup(s); paint(); paintSide();
    box.innerHTML = `<div class="pl-ask"><b>🤔 猜猜看：${q.q}</b><div class="lb-row">${q.ch.map((c, i) => `<button class="btn btn-soft pl-ans" data-i="${i}">${c}</button>`).join('')}</div></div>`;
    say('');
    box.querySelectorAll('.pl-ans').forEach(b => b.addEventListener('click', () => {
      if (+b.dataset.i !== q.a) { s.tries++; ctx.snd('bad'); b.disabled = true; say('❌ 再想想看！', 'bad'); return; }
      ctx.snd('hit'); box.innerHTML = '';
      const next = () => { if (S !== s) return; say('✅ ' + q.why, 'good'); box.innerHTML = '<div class="lb-row"><button class="btn btn-orange" id="plWn">下一題 ▶</button></div>'; $('#plWn').addEventListener('click', () => { s.step++; waterStep(); }); };
      if (s.prog < 1) { say('⏩ 快轉看結果……'); waterRun(next, 0.4); } else next();
    }));
  }

  // ── E. 一生 ──
  function lifeAuto() { const s = S; let acc = 0; loop(dt => { acc += dt; if (acc >= 2.2) { acc = 0; s.k = (s.k + 1) % LIFE.length; paint(); paintSide(); } }); }
  function cardsShow() {
    const s = S, el = $('#plCards'); if (!el) return;
    el.innerHTML = s.order.map(i => {
      const done = i < s.got;
      return `<button class="pl-card${done ? ' done' : ''}" data-c="${i}"${done ? ' disabled' : ''}><svg viewBox="-60 -150 120 175"><rect x="-60" y="0" width="120" height="25" fill="#a1887f"/><g transform="scale(${i === 0 ? 2.2 : 1})">${impatiens(i)}</g></svg><span>${done ? `${i + 1}. ${LIFE[i].name}` : '？'}</span></button>`;
    }).join('');
    el.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.c;
      if (i === s.got) {
        s.got++; s.k = i; ctx.snd('hit'); say(`✅ ${i + 1}. ${LIFE[i].name}：${LIFE[i].txt}`, 'good'); paint(); paintSide(); cardsShow();
        if (s.got === 6) { s.done = true; setTimeout(() => finish(ctx.triesStars(s.tries + 1)), 900); }
      } else { s.tries++; ctx.snd('bad'); b.classList.add('pl-shake'); setTimeout(() => b.classList.remove('pl-shake'), 400); say(`❌ 這張不是第 ${s.got + 1} 個階段喔！`, 'bad'); }
    }));
  }

  // ── 小農夫 ──
  function farmIntro() {
    const f = S.f;
    if (!S.task) return say('照顧看看！（自由模式也可以結果，但不會拿星星）');
    if (f.day === 0) say('🌱 小提示：每天先看天氣。<b>下雨</b>的話土會變濕；<b>晴天</b>土乾得快。藍色長條在<b>綠色範圍</b>裡最好。');
  }
  function farmDay() {
    const s = S, f = s.f;
    const msg = farmStep(f);
    ctx.snd(f.log.some(m => /^[💧🌊🧪🐛]/u.test(m) && !/抓走/.test(m)) ? 'bad' : 'tap');
    paint(); paintSide();
    if (f.over === 'win') { say('🎉 鳳仙花結出果實了！' + msg.join(' '), 'good'); if (s.task) { s.done = true; setTimeout(() => finish(f.hp >= 5 ? 3 : f.hp >= 3 ? 2 : 1), 900); } else farmEnd(); return; }
    if (f.over) { ctx.snd('bad'); say((f.over === 'dead' ? '🥀 植物枯死了……' : '🍂 15 天到了，還沒結出果實。') + ' ' + msg.join(' '), 'bad'); farmEnd(); return; }
    const nd = f.days[f.day];
    say(msg.join(' ') + `　☀️ 天亮了，第 ${f.day + 1} 天：${WEA[nd.w].ico} ${WEA[nd.w].name}${nd.bug || f.bug ? '，🐛 有蟲！' : ''}`, /長得很好/.test(msg.join('')) ? 'good' : 'warn');
  }
  function farmEnd() {
    const box = $('#lbQuiz');
    box.innerHTML = `<div class="lb-learn">📘 ${TASKS[5].learn}</div><div class="lb-row"><button class="btn btn-orange" id="plFarmAgain">🔁 再種一次</button></div>`;
    $('#plFarmAgain').addEventListener('click', () => { const t = S.task; if (t) startTask(TASKS.indexOf(t)); else startFree('farm'); });
  }

  // ── 分類快問快答 ──
  function quizShow() {
    const s = S, el = $('#plQ');
    if (s.i >= s.qs.length) {
      if (s.right >= QZ_PASS) { s.done = true; finish(s.right >= 10 ? 3 : s.right >= 9 ? 2 : 1); }
      else {
        el.innerHTML = `<div class="lb-result"><div class="lb-big">答對 ${s.right}／${QZ_N} 題</div><p>差一點點！答對 ${QZ_PASS} 題才過關，再挑戰一次吧！</p><div class="lb-row"><button class="btn btn-orange" id="plQa">🔁 再挑戰</button></div></div>`;
        $('#plQa').addEventListener('click', () => { if (s.task) startTask(TASKS.indexOf(s.task)); else startFree('quiz'); });
      }
      return;
    }
    const q = s.qs[s.i];
    el.innerHTML = `<div class="pl-qhead">第 ${s.i + 1}／${s.qs.length} 題　✅ 答對 ${s.right}</div>
      <div class="pl-qbox">${picSvg(q.pic)}<div class="pl-qq">${q.q}</div></div>
      <div class="pl-choices">${q.order.map(i => `<button class="pl-choice" data-i="${i}">${q.ch[i]}</button>`).join('')}</div>`;
    say('');
    el.querySelectorAll('.pl-choice').forEach(b => b.addEventListener('click', () => {
      if (s.ans != null) return;
      const i = +b.dataset.i, ok = i === q.a;
      s.ans = i;
      if (ok) { s.right++; ctx.snd('hit'); } else { s.tries++; ctx.snd('bad'); }
      el.querySelectorAll('.pl-choice').forEach(x => { const xi = +x.dataset.i; x.disabled = true; if (xi === q.a) x.classList.add('right'); else if (xi === i) x.classList.add('wrong'); });
      say((ok ? '✅ 答對了！' : `❌ 答案是「${q.ch[q.a]}」。`) + q.why, ok ? 'good' : 'bad');
      setTimeout(() => { if (S !== s) return; s.i++; s.ans = null; quizShow(); }, ok ? 1500 : 2600);
    }));
  }

  // ── 校園植物圖鑑 ──
  const DBY = {}; DEX.forEach(d => { DBY[d.id] = d; });
  function dexShow() {
    const s = S, el = $('#plQ');
    if (s.i >= s.qs.length) {
      if (s.right >= DEX_PASS) { s.done = true; finish(s.right >= DEX_N && s.hints <= 4 ? 3 : s.right >= DEX_N - 1 ? 2 : 1); }
      else {
        el.innerHTML = `<div class="lb-result"><div class="lb-big">答對 ${s.right}／${DEX_N} 題</div><p>答對的植物已經收進圖鑑了！答對 ${DEX_PASS} 題才過關，再試一次吧！</p><div class="lb-row"><button class="btn btn-orange" id="plQa">🔁 再挑戰</button></div></div>`;
        $('#plQa').addEventListener('click', () => { if (s.task) startTask(TASKS.indexOf(s.task)); else startFree('dex'); });
      }
      return;
    }
    const q = s.qs[s.i], d = q.d;
    el.innerHTML = `<div class="pl-qhead">第 ${s.i + 1}／${s.qs.length} 題　✅ 答對 ${s.right}　📖 圖鑑 ${dexGot().length}／${DEX.length}</div>
      <div class="pl-clues">${d.clue.slice(0, s.hint).map((c, i) => `<div class="pl-clue"><b>提示 ${i + 1}</b>　${c}</div>`).join('')}</div>
      ${s.hint < 3 && s.ans == null ? '<div class="lb-row"><button class="btn btn-soft" id="plHint">💡 再給一個提示</button></div>' : ''}
      <div class="pl-choices">${q.choices.map(id => `<button class="pl-choice" data-id="${id}">${DBY[id].e} ${DBY[id].name}</button>`).join('')}</div>`;
    const hb = $('#plHint'); if (hb) hb.addEventListener('click', () => { s.hint++; s.hints++; ctx.snd('tap'); dexShow(); });
    el.querySelectorAll('.pl-choice').forEach(b => b.addEventListener('click', () => {
      if (s.ans != null) return;
      const ok = b.dataset.id === d.id;
      s.ans = b.dataset.id;
      if (ok) { s.right++; dexAdd(d.id); ctx.snd('hit'); } else { s.tries++; ctx.snd('bad'); }
      el.querySelectorAll('.pl-choice').forEach(x => { x.disabled = true; if (x.dataset.id === d.id) x.classList.add('right'); else if (x.dataset.id === b.dataset.id) x.classList.add('wrong'); });
      say(ok ? `✅ 答對了！${d.e} <b>${d.name}</b> 收進圖鑑了！` : `❌ 答案是 ${d.e} <b>${d.name}</b>。`, ok ? 'good' : 'bad');
      const cl = el.querySelector('.pl-clues'); if (cl) cl.innerHTML = d.clue.map((c, i) => `<div class="pl-clue"><b>提示 ${i + 1}</b>　${c}</div>`).join('');
      const h2 = $('#plHint'); if (h2) h2.remove();
      const nx = document.createElement('div'); nx.className = 'lb-row'; nx.innerHTML = '<button class="btn btn-orange" id="plDn">下一題 ▶</button>'; el.appendChild(nx);
      $('#plDn').addEventListener('click', () => { s.i++; s.ans = null; s.hint = 1; dexShow(); });
    }));
  }
  function bookHtml() {
    const got = dexGot();
    return `<p class="section-sub">在「📖 校園植物圖鑑」任務答對就能收集。已經收集 <b>${got.length}／${DEX.length}</b> 種。</p>
      <div class="pl-book">${DEX.map(d => got.indexOf(d.id) >= 0
        ? `<div class="pl-dcard"><div class="pl-de">${d.e}</div><b>${d.name}</b><ul>${d.clue.map(c => `<li>${c}</li>`).join('')}</ul></div>`
        : `<div class="pl-dcard locked"><div class="pl-de">❓</div><b>？？？</b><div class="pl-small">還沒收集</div></div>`).join('')}</div>`;
  }
  function bindBook() { /* 圖鑑只有看，沒有按鈕 */ }

  // ── 過關 ──
  function finish(stars) {
    if (!S || !S.task || !view) return;
    const s = S, t = s.task, k = TASKS.indexOf(t), lv = LEVELS[k];
    s.done = true; stopLoop();
    stars = Math.max(1, Math.min(3, stars || 1));
    setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, s.tries);
    ctx.snd('win');
    const acts = $('#lbActs'); if (acts) acts.innerHTML = '';
    const box = $('#lbQuiz'), next = TASKS[k + 1];
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn: t.learn, next: next ? next.short : '' });
    ctx.confetti($('.card-box'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }

  function injectCss() {
    if (document.getElementById('plCss')) return;
    const st = document.createElement('style');
    st.id = 'plCss';
    st.textContent = `
.pl-hl{filter:drop-shadow(0 0 6px #ffeb3b) drop-shadow(0 0 3px #f57f17)}
[data-part]{cursor:pointer}
.pl-bob{animation:plBob 1.2s ease-in-out infinite alternate}
@keyframes plBob{from{transform:translateY(0)}to{transform:translateY(-8px)}}
.pl-vapor{animation:plVap 1.6s ease-out infinite}
@keyframes plVap{0%{transform:translateY(4px);opacity:.9}100%{transform:translateY(-16px);opacity:0}}
.pl-small{font-size:.9rem;color:#5d4037;font-weight:700;margin:6px 0 2px}
.pl-big{font-size:1.3rem;color:#2e7d32}
.pl-row{margin:3px 0}
.lb-seg.pl-seg{display:flex;flex-wrap:wrap;border-radius:12px;width:100%}
.pl-seg button{flex:1 1 auto;padding:7px 8px;font-size:.92rem;min-height:42px}
.pl-cup{background:#fff;border-radius:12px;padding:6px 8px;margin:6px 0;border:2px solid #e0f2f1}
.pl-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.pl-chip{font-family:inherit;font-size:1.2rem;font-weight:900;padding:10px 16px;border-radius:14px;border:3px solid #f9a825;background:#fffde7;color:#5d4037;cursor:grab;touch-action:none;min-height:50px}
.pl-chip.on{background:#ffca28;box-shadow:0 0 0 3px #fff176}
.pl-ghost{position:fixed;z-index:9999;pointer-events:none;transform:translate(-50%,-50%);font-size:1.3rem;font-weight:900;padding:8px 14px;border-radius:14px;border:3px solid #f9a825;background:#fff8e1;color:#5d4037;box-shadow:0 6px 16px rgba(0,0,0,.25)}
.pl-ask{background:#fff;border:2px solid #b2dfdb;border-radius:14px;padding:10px 12px;margin:8px auto;max-width:720px;text-align:center;font-size:1.08rem}
.pl-ask .btn{min-height:50px;font-size:1.05rem}
.pl-stat{font-weight:800;margin:6px 0;font-size:.95rem;color:#3e2723}
.pl-meter{display:block;position:relative;height:14px;background:#eceff1;border-radius:8px;overflow:hidden;margin-top:3px}
.pl-zone{position:absolute;top:0;bottom:0;background:#c8e6c9}
.pl-fill{position:absolute;left:0;top:3px;bottom:3px;border-radius:6px;opacity:.9}
.pl-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}
.pl-act{font-family:inherit;font-weight:900;font-size:1rem;min-height:50px;border-radius:12px;border:2px solid #a5d6a7;background:#fff;color:#2e7d32;cursor:pointer}
.pl-act.on{background:#43a047;color:#fff;border-color:#2e7d32}
.pl-act:disabled{opacity:.4;cursor:default}
.pl-warn{background:#fff3e0;color:#e65100}
.pl-cards{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:10px 0}
@media (max-width:700px){.pl-cards{grid-template-columns:repeat(3,1fr)}}
.pl-card{font-family:inherit;background:#fff;border:3px solid #a5d6a7;border-radius:14px;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-weight:900;color:#2e7d32;min-height:120px}
.pl-card svg{width:100%;height:90px}
.pl-card.done{background:#e8f5e9;border-color:#43a047;opacity:.75}
.pl-shake{animation:plShake .35s}
@keyframes plShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.pl-qwrap{max-width:760px;margin:0 auto}
.pl-qhead{font-weight:900;color:#0b6e61;margin:4px 0 8px}
.pl-qbox{display:flex;align-items:center;gap:14px;background:#fff;border:2px solid #d5ece8;border-radius:16px;padding:10px 14px;flex-wrap:wrap;justify-content:center}
.pl-pic{width:180px;height:144px;flex:0 0 auto}
.pl-qq{font-size:1.3rem;font-weight:900;color:#3b3229;flex:1 1 240px;text-align:left}
.pl-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0}
.pl-choice{font-family:inherit;font-size:1.15rem;font-weight:900;min-height:58px;border-radius:14px;border:3px solid #b2dfdb;background:#fff;color:#00695c;cursor:pointer;padding:8px}
.pl-choice:hover:not(:disabled){background:#e0f2f1}
.pl-choice.right{background:#c8e6c9;border-color:#2e7d32;color:#1b5e20}
.pl-choice.wrong{background:#ffcdd2;border-color:#c62828;color:#b71c1c}
.pl-clues{display:flex;flex-direction:column;gap:6px}
.pl-clue{background:#fffde7;border:2px solid #ffe082;border-radius:12px;padding:8px 12px;text-align:left;font-size:1.1rem;line-height:1.6}
.pl-book{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.pl-dcard{background:#fff;border:3px solid #81c784;border-radius:16px;padding:10px;text-align:left}
.pl-dcard b{font-size:1.15rem;color:#2e7d32}
.pl-dcard ul{margin:6px 0 0;padding-left:18px;font-size:.88rem;line-height:1.5;color:#4e342e}
.pl-dcard.locked{border-color:#cfd8dc;background:#fafafa;text-align:center}
.pl-de{font-size:2.4rem;text-align:center}
`;
    document.head.appendChild(st);
  }

  function startTask(k) { stopLoop(); S = newScene(TASKS[k]); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree(kind) { stopLoop(); S = newScene(null, kind); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) { injectCss(); renderPlay(); } }

  function homeHtml() {
    const b = bests(), got = dexGot().length;
    const free = [['body', '🌿 A. 植物的身體', '點根、莖、葉、花、果實、種子，看功能'], ['germ', '🫘 B. 種子發芽', '調水、溫度、光，快轉 7 天比一比'], ['photo', '🍃 C. 葉子做養分', '陽光＋水＋二氧化碳 → 養分＋氧氣'],
      ['water', '💧 D. 水往上爬', '白花插色水、切開莖看運水的管子'], ['life', '🔄 E. 鳳仙花的一生', '種子→發芽→開花→結果→種子'], ['farm', '🧑‍🌾 小農夫（自由種）', '沒有分數，練習照顧植物'], ['book', `📖 我的校園植物圖鑑（${got}／${DEX.length}）`, '看看收集到哪些植物']];
    const task = (t, k) => {
      const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
      return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${esc(t.short)}</span><span class="pz-lv-sub">${esc(t.desc)}</span>
        <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
    };
    return `<p class="section-sub" style="margin-top:0;">植物的身體有<b>根、莖、葉、花、果實、種子</b>。動手做實驗，看看植物怎麼喝水、做養分、發芽長大！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels">${free.map(([k, n, d]) => `<button class="pz-level" data-go="free:${k}"><span class="pz-lv-name">${n}</span><span class="pz-lv-sub">${d}</span></button>`).join('')}</div>
      <h4>🏆 任務挑戰：實驗任務</h4>
      <div class="pz-levels">${TASKS.slice(0, 5).map((t, k) => task(t, k)).join('')}</div>
      <h4>🎮 任務挑戰：植物遊戲</h4>
      <div class="pz-levels">${TASKS.slice(5).map((t, k) => task(t, k + 5)).join('')}</div>`;
  }

  // ════════════════════════════════════════════════════════════════════
  //  自動檢查（網頁自我測試用）
  // ════════════════════════════════════════════════════════════════════
  function checkAll() {
    const errs = [];
    // 種子發芽：只有「濕、溫暖」會發芽，亮暗都會；乾、泡水、冰箱都不會
    const ok = { water: 'wet', temp: 'warm', light: 'light' };
    if (!sprouted(ok, 7) || !sprouted(Object.assign({}, ok, { light: 'dark' }), 7)) errs.push('濕又溫暖要發芽（亮暗都會）');
    if (sprouted(Object.assign({}, ok, { water: 'dry' }), 7) || sprouted(Object.assign({}, ok, { water: 'soak' }), 7) || sprouted(Object.assign({}, ok, { temp: 'cold' }), 7)) errs.push('乾、泡水、太冷不能發芽');
    // 公平實驗：每一題的正確設定是公平的，結果和答案一致；改兩個條件不公平
    G_ROUNDS.forEach((R, i) => {
      const c = Object.assign({}, ok, R.want);
      if (germFair(i, c) !== 'ok') errs.push(`第 ${i + 1} 題正確設定`);
      if ((sprouted(c, 7) ? '不需要' : '需要') !== R.ans) errs.push(`第 ${i + 1} 題答案`);
      if (germFair(i, { water: 'dry', temp: 'cold', light: 'light' }) === 'ok') errs.push(`第 ${i + 1} 題改兩個也算公平`);
    });
    if (germFair(0, Object.assign({}, ok, { water: 'soak' })) === 'ok') errs.push('泡水不能當作「沒有水」');
    // 光合作用：缺一樣就不能做養分
    if (!(photoRate({ sun: 3, water: true, co2: true }) === 1 && photoRate({ sun: 0, water: true, co2: true }) === 0 && photoRate({ sun: 3, water: false, co2: true }) === 0 && photoRate({ sun: 3, water: true, co2: false }) === 0)) errs.push('光合作用條件');
    if (photoRate(newScene(TASKS[2]).p) !== 0) errs.push('光合作用任務一開始就能做養分');
    // 題目答案在選項裡
    QZ.concat(PQ, WQ).forEach((q, i) => { if (!(q.a >= 0 && q.a < q.ch.length)) errs.push('題目答案 ' + i); });
    const ids = {}; DEX.forEach(d => { if (ids[d.id] || d.clue.length !== 3) errs.push('圖鑑 ' + d.id); ids[d.id] = 1; });
    for (let n = 0; n < 20; n++) {
      const qs = pickQuiz(rng(n + 1)); if (qs.length !== QZ_N) errs.push('快問快答題數');
      const ds = pickDex(rng(n + 7)); if (ds.length !== DEX_N || ds.some(q => q.choices.length !== 4 || q.choices.indexOf(q.d.id) < 0)) errs.push('圖鑑題目');
    }
    // 小農夫：會照顧的玩法 100 種天氣都能在 15 天內結果；完全不管會失敗
    let win = 0, lazy = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const f = farmNew(seed * 7919);
      while (!f.over) { farmSmart(f); farmStep(f); }
      if (f.over === 'win') win++;
      const g = farmNew(seed * 7919);
      while (!g.over) farmStep(g);
      if (g.over === 'win') lazy++;
    }
    if (win < 100) errs.push(`小農夫會照顧只過 ${win}／100`);
    if (lazy > 0) errs.push(`小農夫不管也過 ${lazy}／100`);
    // 一生：6 個任務卡、7 個階段都畫得出來
    for (let k = 0; k < LIFE.length; k++) if (!impatiens(k)) errs.push('一生第 ' + k);
    if (LEVELS.length !== 8 || new Set(LEVELS.map(l => l.id)).size !== 8) errs.push('任務數');
    api._t.errs = errs;
    return !errs.length;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null; stopLoop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(v); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) S.run = false; },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: { checkAll, state: () => S, startTask, startFree, sproutStage, photoRate, farmNew, farmStep, farmSmart, germFair, QZ, DEX, act, place, partTap }
  };
  window.PuppyLabPlant = api;
})();
