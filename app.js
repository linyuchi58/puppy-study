// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》平板／網頁版核心 (v3.3.0：學習換陪玩——道具花星星、才藝依親密度解鎖)
(function () {
  'use strict';

  const APP_VERSION = 'v3.185.0';
  const APP_BUILD = '20270102-17';
  window.PUPPY_VERSION = APP_VERSION + '（' + APP_BUILD + '）';   // v3.8.1：測驗準備畫面顯示版本，方便老師確認全班同一版
  // 網址加 ?selftest=1 或 ?apptest=1 是自動測試：用另一個存檔位置，不會動到學生真正的紀錄
  const SELFTEST = /[?&](selftest|apptest)=1/.test(location.search);
  const STORAGE_KEY = 'puppy_study_save_v2' + (SELFTEST ? '_selftest' : '');
  const BOND_LV = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500];
  const SPECIALTY_BONUS = 0.25;
  const HEART_MAX = 5;   // v3.64.2 起沒有愛心限制，只留著讓新存檔的格式和桌面版一樣
  const BOX_DAYS = [0, 1, 2, 4, 7, 15];

  const SUBJECTS = {
    english: ['🦉', '英語'],
    math: ['🔢', '數學'],   // v3.47.1：網頁版分頁叫「數學教室」
    focus: ['⏱', '專注讀書'],
    homework: ['✅', '自我打卡'],
    cards: ['🃏', '閃卡'],
    games: ['🎮', '挑戰包'],
    calm: ['🌈', '照顧心情'],
    typing: ['⌨️', '打字練習'],
    lab: ['🔬', '實驗室'],     // v3.165.0：試管三兄弟（做互動實驗室的任務）
    zh: ['📚', '國語教室']      // v3.165.0：書帽小子
  };

  const DOG_COAT = {
    '威爾斯柯基': ['#e3893b', '#fffaf2'],
    '黑頭三色柯基': ['#383532', '#fffaf2'],
    '奶油柯基': ['#f3d9a4', '#ffffff'],
    '柴犬': ['#cf5f2a', '#fbf1e3'],
    '米格魯': ['#c88644', '#ffffff'],
    '哈士奇': ['#8a8f99', '#f2f2f2'],
    '大麥町': ['#f4f1ea', '#ffffff'],
    '巧克力拉布拉多': ['#7b4a2a', '#a8714a']
  };

  const DOG_ACC = [
    ['none', '✨', '無配件', 1],
    ['grad_cap', '🎓', '博士帽', 2],
    ['sunglasses', '🕶', '酷墨鏡', 3],
    ['scarf', '🧣', '紅領巾', 4],
    ['crown', '👑', '小皇冠', 6]
  ];

  const PETS = [
    ['dog:威爾斯柯基', '🐕', '威爾斯柯基', 'english', 'free', '一開始就是你的好夥伴', 0],
    ['c3d:QQ龍.json', '🐲', 'QQ龍', ['english', 'math'], 'qqlv', '先把狗狗養大：任一隻夥伴的親密度升到 Lv2', 2],   // v3.47.0：林老師原創 3D 角色
    ['c3d:虎斑喵.json', '🐱', '虎斑喵', 'typing', 'bondlv2', '先把夥伴養大：任一隻夥伴的親密度升到 Lv2', 2],   // v3.50.0：融合造型（桌面版 v2.36.0）
    ['c3d:麻糬龍.json', '🍡', '麻糬龍', 'homework', 'bondlv3', '再養大一點：任一隻夥伴的親密度升到 Lv3', 3],   // v3.50.0：融合造型（林老師原創）
    ['dog:奶油柯基', '🐕', '奶油柯基', 'homework', 'focus1', '完成 1 次專注讀書或打卡', 1],
    ['dog:黑頭三色柯基', '🐕', '三色柯基', 'homework', 'days10', '累積學習 10 天（不用連續）', 10],   // v3.7.2：原本「挑戰包過 3 關」
    ['dog:柴犬', '🐕', '柴犬', 'english', 'eng5', '英語單字闖關完成 5 關', 5],
    ['dog:米格魯', '🐕', '米格魯', 'english', 'streak3', '連續學習 3 天', 3],
    ['dog:哈士奇', '🐕', '哈士奇', 'typing', 'math150', '心算一次就答對 150 題，或打字練習完成 30 回', 30],   // v3.10.0：網頁版有心算了
    ['dog:大麥町', '🐕', '大麥町', 'homework', 'hw15', '自我打卡累積 15 項', 15],
    ['dog:巧克力拉布拉多', '🐕', '拉布拉多', 'typing', 'focus300', '打字練習累積 60 分鐘（電腦版專注讀書 300 分鐘也可以）', 60],   // v3.9.0：網頁版沒有專注計時
    ['c3d:小熊可可.json', '🧸', '小熊可可', 'homework', 'streak7', '連續學習 7 天', 7],
    ['c3d:小藍龍.json', '🐲', '小藍龍', 'english', 'eng30', '英語單字闖關完成 30 關', 30],
    ['c3d:汪汪_新.json', '🐶', '汪汪（新）', 'homework', 'tstamp6', '老師蓋章超過 5 次', 6],   // v3.70.0：四腳走路＋專屬動作（桌面版 v2.48.0）；v3.75.0 老師 12-19 改成老師蓋章
    ['c3d:微笑酷卡.json', '🦘', '微笑酷卡', 'math', 'mathrun21', '12/19 起數學教室關卡玩超過 20 次（有拿到星星才算）', 21],   // v3.70.0；v3.75.0 老師 12-19 改成數學關卡（即日起算）
    ['c3d:嗶波.json', '🤖', '嗶波', ['math', 'typing'], 'lab5x3', '互動實驗室：5 個實驗室各完成 3 個任務（解鎖送「保證夾到」娃娃機）', 5],   // v3.75.0：Claude 設計的機器人夥伴
    ['c3d:可樂瓶小子.json', '🥤', '可樂瓶小子', 'math', 'mathhi10', '數學教室 5、6 年級的課完成 10 次（有拿到星星才算，v3.77.0 起算）', 10],   // v3.77.0：老師 12-19
    ['c3d:小雲朵.json', '☁️', '小雲朵', 'english', 'eng7d', '連續 7 天，每天都完成 1 個英語單字闖關（中斷就重算）', 7],   // v3.77.0：老師 12-19
    ['c3d:樹懶慢慢.json', '🦥', '樹懶慢慢', 'typing', 'zhty7d', '連續 7 天，每天都練習中文打字（中文打字或注音鍵位有拿到星星；中斷就重算）', 7],   // v3.77.0：老師 12-19
    // v3.115.0：🏰 戰車與城堡（老師 12-28 從 10 組棋子精靈選的 C）：會下棋的獎勵，一次送兩隻
    ['c3d:衝衝戰車.json', '🚗', '衝衝戰車', ['math', 'homework'], 'chess2', '跳棋、象棋、西洋棋至少 2 種：小教室全部學完，正式比賽也贏狗狗 2 次以上（和守護城堡一起來）', 2],
    ['c3d:守護城堡.json', '🏰', '守護城堡', ['math', 'english'], 'chess2', '跳棋、象棋、西洋棋至少 2 種：小教室全部學完，正式比賽也贏狗狗 2 次以上（和衝衝戰車一起來）', 2],
    // v3.165.0：老師 2027-01-01 從 20 個設計挑的（實驗室燒瓶 9 號、國語書本 8 號）
    ['c3d:試管三兄弟.json', '🧪', '試管三兄弟', 'lab', 'lab8x3', '互動實驗室：8 個實驗室各完成 3 個任務', 8],
    ['c3d:書帽小子.json', '📘', '書帽小子', 'zh', 'zhday10', '國語教室：有 10 天拿到星星（不用連續，同一天只算一次）', 10],
    ['standee', '🖼', '我的立牌', 'english', 'stars150', '累積賺到 150 顆星星', 150]
  ];

  // ── v3.47.0：🐲 QQ龍（林老師原創 3D 角色，畫法在 pet3d.js、角色資料在 qq_dragon.js）──
  // 解鎖：任一隻夥伴的親密度到 QQ_NEED_LV（Lv1 是一開始的等級，所以 2＝「先陪狗狗學習、升過第一級」）
  //   老師想讓學生一開始就能選，把 QQ_NEED_LV 改成 1 就好。
  // 顏色、造型：看 QQ龍「自己」的親密度等級解鎖，照原本的成長方式慢慢收集（換夥伴不會歸零）
  const QQ_PID = 'c3d:QQ龍.json';
  const QQ_MODEL = 'QQ龍';
  const QQ_NEED_LV = 2;
  const QQ_COLORS = [   // [顏色名稱（角色檔 variants 的名字）, 需要的 QQ龍 親密度等級]
    ['森林墨綠', 1], ['經典翠綠', 2], ['薄荷蘇打', 3], ['粉藍甜心', 4], ['奶油蛋黃', 5], ['夢幻紫羅蘭', 6], ['熱血紅藍', 7]
  ];
  const QQ_OUTFIT_LV = {   // 角色檔 outfits 的代號：需要的 QQ龍 親密度等級（不要改代號，存檔用）
    round_glasses: 1, strawberry_ice_cream: 1, straw_drink_cup: 1,
    santa_hat: 2, santa_coat: 2, christmas_gift: 2, summer_straw_hat: 2,
    blue_hoodie: 3, explorer_backpack: 3, smartphone: 3, colorful_candy_bag: 3,
    city_headphones: 4, soccer_jersey: 4, soccer_ball: 4, bamboo_chopsticks: 4,
    pirate_hat: 5, pirate_outfit: 5, pirate_sword: 5,
    aviator_helmet: 6, boba_coffee_cup: 6, mini_violin: 6,
    bear_hood: 7, yellow_dot_dress: 7, polka_dot_dress: 7, red_apple_pie: 7
  };

  // ── v3.50.0：🫧 融合造型夥伴（桌面版《汪汪小精靈》v2.36.0 的角色，畫法在 pet3d.js、角色資料在 pet_fusion.js）──
  // 3D 夥伴（QQ龍、虎斑喵、麻糬龍）共用同一套：圖鑑卡、頭像、走來走去、造型室。
  //   save：存檔裡的名字（state.pets.<save>，不要改）；解鎖條件寫在上面 PETS 那一行（bondlv2＝任一隻夥伴的親密度到 Lv2）
  //   colors：[顏色名稱, 需要「牠自己」的親密度等級]（第一個是原色）；outfitLv：角色檔 outfits 代號 → 需要的等級（不要改代號，存檔用）
  const C3D_PETS = {
    [QQ_PID]: { save: 'qq', model: QQ_MODEL, name: 'QQ龍', icon: '🐲', bg: '#eefaf4', colors: QQ_COLORS, outfitLv: QQ_OUTFIT_LV },
    'c3d:虎斑喵.json': {
      save: 'tiger', model: '虎斑喵', name: '虎斑喵', icon: '🐱', bg: '#fff3e0',
      colors: [['橘子虎斑', 1], ['灰虎斑', 2], ['奶茶虎斑', 3], ['棕虎斑', 4], ['銀白虎斑', 5], ['薄荷喵', 6]],   // 橘子虎斑＝角色檔的原色
      outfitLv: { bell_collar: 1, fish_hat: 3, yarn_ball: 5 }
    },
    'c3d:麻糬龍.json': {
      save: 'mochi', model: '麻糬龍', name: '麻糬龍', icon: '🍡', bg: '#eefaf4',
      colors: [['薄荷蘇打', 1], ['經典翠綠', 2], ['奶油蛋黃', 3], ['粉藍甜心', 4], ['草莓奶昔', 5], ['夢幻紫羅蘭', 6]],
      outfitLv: { pink_pacifier: 1, double_ice_cream: 3, eggshell_cradle: 5 }
    },
    // v3.51.0：小熊可可、小藍龍原本是 emoji 圖示，改成桌面版 v2.36.0 的融合 3D（解鎖條件、拿手科目照舊）
    'c3d:小熊可可.json': {
      save: 'coco', model: '小熊可可', name: '小熊可可', icon: '🧸', bg: '#fff3e0',
      colors: [['可可棕', 1], ['牛奶', 2], ['草莓', 3], ['薄荷', 4], ['可可亞', 5]],   // 可可棕＝角色檔的原色
      outfitLv: { bear_bowtie: 1, coco_bag: 2, honey_pot: 3, bear_beret: 4 }
    },
    'c3d:小藍龍.json': {
      save: 'blue', model: '小藍龍', name: '小藍龍', icon: '🐲', bg: '#eaf6fb',
      colors: [['天空藍', 1], ['薄荷綠龍', 2], ['蜜桃粉龍', 3], ['奶油黃龍', 4]],   // 天空藍＝角色檔的原色
      outfitLv: { scarf_and_star: 1, polka_beanie: 2, wing_backpack: 3 }
    },
    // v3.70.0：四腳走路的夥伴（資料在 pet_quad.js，用 tools/make_pet_quad.py 從桌面版角色檔產生）
    //   牠們還有自己的「才藝」動作和「點心」，會出現在遊戲場（acts／foods 寫在角色檔裡）
    'c3d:汪汪_新.json': {
      save: 'wangnew', model: '汪汪新', name: '汪汪（新）', icon: '🐶', bg: '#fff3e0',
      colors: [['經典柯基', 1], ['奶油柯基', 2], ['柴犬', 3], ['黑頭三色', 4], ['哈士奇', 5], ['巧克力', 6], ['草莓牛奶', 7]],   // 經典柯基＝角色檔的原色
      outfitLv: { dog_bandana: 1, bone_clip: 2, sailor_hat: 3, frisbee: 4 }
    },
    'c3d:微笑酷卡.json': {
      save: 'koka', model: '微笑酷卡', name: '微笑酷卡', icon: '🦘', bg: '#eefaf4',
      colors: [['奶茶酷卡', 1], ['暖陽蜂蜜', 2], ['海鹽拿鐵', 3], ['森林抹茶', 4]],   // 奶茶酷卡＝角色檔的原色
      outfitLv: { pouch_empty: 1, leaf_sprout: 1, pouch_baby: 2, daisy_face: 2, pouch_leaf: 3, straw_hat: 3,
        round_glasses: 4, eucalyptus_branch: 4, pouch_color: 5, berry_cup: 5, camp_pack: 6, wood_guitar: 6 }
    },
    // v3.75.0：🤖 機器人夥伴「嗶波」（資料在 pet_robot.js，用 tools/make_pet_robot.py 產生；顏色、配件的等級也寫在那裡）
    'c3d:嗶波.json': {
      save: 'bibo', model: '嗶波', name: '嗶波', icon: '🤖', bg: '#eaf6fb',
      colors: (window.PUPPY_ROBOT_LV && window.PUPPY_ROBOT_LV.colors) || [['星光白', 1]],
      outfitLv: (window.PUPPY_ROBOT_LV && window.PUPPY_ROBOT_LV.outfitLv) || {}
    },
    // v3.77.0：寵物圖鑑新夥伴（資料在 pet_extra.js，用 tools/make_pet_quad.py --extra 從「自訂角色」的角色檔產生）
    //   colors 第一個是角色檔的原色（不在 variants 裡的名字＝原色）
    'c3d:可樂瓶小子.json': {
      save: 'cola', model: '可樂瓶小子', name: '可樂瓶小子', icon: '🥤', bg: '#fdeeee',
      colors: [['經典可樂', 1], ['檸檬汽水', 2], ['葡萄汽水', 3], ['哈密瓜蘇打', 4], ['海洋蘇打', 5], ['草莓牛奶', 6]],
      outfitLv: { straw: 1, bowtie: 1, lemon_hat: 2, star_shades: 2, foam_stache: 3, bolt_label: 3,
        umbrella: 4, ice_cream: 4, popcorn: 5, bubble_wand: 5, ice_bucket: 6, fizz_jet: 6 }
    },
    'c3d:小雲朵.json': {
      save: 'cloud', model: '小雲朵', name: '小雲朵', icon: '☁️', bg: '#eaf6fb',
      colors: [['晴天白雲', 1], ['雨雲灰', 2], ['夕陽雲', 3], ['棉花糖雲', 4], ['雷雨雲', 5]],
      outfitLv: { rainbow_scarf: 1, sun_top: 1, snow_sticker: 2, drop_neck: 2, rainbow: 3, umbrella: 3,
        snowflake: 4, kite: 4, bolt_sticker: 5, pinwheel: 5, thermo: 6, star_pack: 6 }
    },
    'c3d:樹懶慢慢.json': {
      save: 'sloth', model: '樹懶慢慢', name: '樹懶慢慢', icon: '🦥', bg: '#eefaf4',
      colors: [['森林樹懶', 1], ['抹茶苔蘚', 2], ['奶茶拿鐵', 3], ['可可巧克', 4], ['雲朵灰', 5]],
      outfitLv: { nightcap: 1, cozy_scarf: 1, leaf_hat: 2, sleep_mask: 2, hug_branch: 3, leaf_snack: 3,
        round_glasses: 4, cocoa_cup: 4, flower_crown: 5, snail_pal: 5, baby_back: 6, pillow_pack: 6 }
    },
    // v3.115.0：🏰 戰車與城堡（資料在 pet_rooks.js，用 tools/make_pet_rooks.py 產生；顏色、配件的等級也寫在那裡）
    //   棋盤雙俠（帥帥象、騎士小馬，pet_chess.js）老師沒選，不公開：網頁不載入，檔案和 tools/make_pet_chess.py 留著
    'c3d:衝衝戰車.json': Object.assign({ save: 'xqcar', model: '衝衝戰車', name: '衝衝戰車', icon: '🚗', bg: '#e9f6ef', colors: [['翡翠戰車', 1]], outfitLv: {} }, (window.PUPPY_ROOKS_LV || {})['衝衝戰車']),
    'c3d:守護城堡.json': Object.assign({ save: 'csrook', model: '守護城堡', name: '守護城堡', icon: '🏰', bg: '#eaf0fb', colors: [['石頭城堡', 1]], outfitLv: {} }, (window.PUPPY_ROOKS_LV || {})['守護城堡']),
    // v3.165.0：資料在 pet_study.js，用 tools/make_pet_study.js 產生（顏色、配件的等級也寫在那裡）
    'c3d:試管三兄弟.json': Object.assign({ save: 'flask', model: '試管三兄弟', name: '試管三兄弟', icon: '🧪', bg: '#eaf6fb', colors: [['海洋藍', 1]], outfitLv: {} }, (window.PUPPY_STUDY_LV || {})['試管三兄弟']),
    'c3d:書帽小子.json': Object.assign({ save: 'bookkid', model: '書帽小子', name: '書帽小子', icon: '📘', bg: '#fff3e0', colors: [['天空藍', 1]], outfitLv: {} }, (window.PUPPY_STUDY_LV || {})['書帽小子'])
  };
  // v3.113.0 解鎖條件（老師 12-28）：3 種棋至少 2 種「小教室全部學完＋正式比賽贏狗狗 2 次」。
  //   都看 state.puzzle.wins（登入帳號就會同步）；練習賽、讓子賽、兩個人下不算；以前的紀錄也算。
  const CHESS_PIDS = ['c3d:衝衝戰車.json', 'c3d:守護城堡.json'];
  const CHESS_NEED = 2, CHESS_WINS = 2;
  const CHESS_GAMES = [
    { id: 'checkers', ico: '🔴', name: '跳棋', tut: ['ckt'], lv: ['ck1', 'ck2', 'ck3'] },
    { id: 'xiangqi', ico: '🐘', name: '象棋', tut: ['xqt'], lv: ['xq1', 'xq2', 'xq3'] },
    { id: 'chess', ico: '🐴', name: '西洋棋', tut: ['cst', 'css'], lv: ['cs1', 'cs2', 'cs3'] }   // 規則教室＋技巧教室
  ];
  function chessStatus() {
    const w = (state.puzzle && state.puzzle.wins) || {};
    return CHESS_GAMES.map(c => {
      const tut = c.tut.filter(k => (+w[k] || 0) > 0).length, wins = c.lv.reduce((n, k) => n + (+w[k] || 0), 0);
      return { id: c.id, ico: c.ico, name: c.name, tut, tutAll: c.tut.length, wins, ok: tut >= c.tut.length && wins >= CHESS_WINS };
    });
  }
  // 三種棋的進度（圖鑑卡、三種棋的首頁都用這個）
  function chessStatusHtml() {
    return `<div class="cduo-st">${chessStatus().map(c => `<div class="cduo-row${c.ok ? ' ok' : ''}"><b>${c.ico} ${c.name}</b><span>${c.tut >= c.tutAll ? '✅' : '⬜'} 小教室${c.tutAll > 1 ? ` ${c.tut}/${c.tutAll}` : ''}</span><span>${c.wins >= CHESS_WINS ? '✅' : '⬜'} 贏 ${Math.min(CHESS_WINS, c.wins)}/${CHESS_WINS}</span></div>`).join('')}</div>`;
  }
  function chessCardHtml(hub) {
    if (!CHESS_GAMES.some(c => c.id === hub)) return '';
    const got = CHESS_PIDS.every(isPetUnlocked);
    return `<div class="cduo-card"><canvas id="cduoCv" width="300" height="180" aria-hidden="true"></canvas><div class="cduo-body"><b class="cduo-t">🏆 戰車與城堡：衝衝戰車＋守護城堡</b>
      <p>${got ? '你已經是棋類高手了！牠們在「📖 寵物圖鑑」等你。' : `三種棋<b>至少 2 種</b>：小教室全部學完，再到正式比賽贏狗狗 ${CHESS_WINS} 次，就把牠們兩隻都帶回家！<small>（練習賽、讓子賽、兩個人下不算）</small>`}</p>${got ? '' : chessStatusHtml()}</div></div>`;
  }
  function drawChessDuo(cv, t, happy) {   // 棋盤地板＋兩隻站一起
    if (!cv || !window.Puppy3D || !window.Puppy3D.has('衝衝戰車')) return;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, h = H * 0.8, top = H * 0.8;
    x.clearRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {   // 往遠方變小的棋盤格
      const y0 = top + (H - top) * r / 3, y1 = top + (H - top) * (r + 1) / 3, k0 = 0.78 + 0.22 * r / 3, k1 = 0.78 + 0.22 * (r + 1) / 3, px = (i, k) => W / 2 + (i / 10 - 0.5) * W * k;
      x.fillStyle = c < 5 ? ((r + c) % 2 ? '#E3A95F' : '#FFE9BF') : ((r + c) % 2 ? '#33405F' : '#F4F6FC');
      x.beginPath(); x.moveTo(px(c, k0), y0); x.lineTo(px(c + 1, k0), y0); x.lineTo(px(c + 1, k1), y1); x.lineTo(px(c, k1), y1); x.fill();
    }
    const o = { bottom: H * 0.94, height: h, expr: happy ? 'happy' : 'normal', pose: happy ? 'happy' : null, t };
    try {
      window.Puppy3D.drawStatic(x, '守護城堡', Object.assign({ cx: W * 0.74, yaw: -16 }, o));
      window.Puppy3D.drawStatic(x, '衝衝戰車', Object.assign({ cx: W * 0.27, yaw: 16 }, o));
    } catch (e) { /* 忽略 */ }
  }
  // v3.77.0 解鎖條件（老師 12-19）
  const COLA_HI_NEED = 10;    // 數學教室 5、6 年級（gr ≥ COLA_HI_GR）的課完成一回（有星星）算 1 次；state.totals.math_hi_runs 從 v3.77.0 起記
  const COLA_HI_GR = 5;
  const DAY_STREAK_NEED = 7;  // 小雲朵（eng）、樹懶慢慢（zhty）：連續幾天；state.daystk[key] = { last: 'YYYY-MM-DD', n: 現在連續幾天, best: 最多連續幾天 }
  // 每天做到一次就記一天（同一天做很多次只算一天）；昨天也有做就 +1，中間斷掉就從 1 重算
  function dayStreak(key) {
    if (!state.daystk || typeof state.daystk !== 'object' || Array.isArray(state.daystk)) state.daystk = {};
    const r = state.daystk[key] && typeof state.daystk[key] === 'object' ? state.daystk[key] : (state.daystk[key] = { last: '', n: 0, best: 0 });
    const td = todayStr();
    if (r.last === td) return;
    r.n = r.last && daysBetween(r.last, td) === 1 ? (r.n || 0) + 1 : 1;
    r.last = td;
    r.best = Math.max(r.best || 0, r.n);
    checkNewUnlocks();
  }
  // 完成一回數學關卡（有拿到星星）：微笑酷卡算全部、可樂瓶小子只算 5、6 年級的課
  function mathRunCount(gr) {
    state.totals.math_runs = (state.totals.math_runs || 0) + 1;
    if (+gr >= COLA_HI_GR) state.totals.math_hi_runs = (state.totals.math_hi_runs || 0) + 1;
    checkNewUnlocks();
  }
  // 進度條：還連著的話顯示現在連續幾天（昨天或今天有做），斷掉就是 0；達成過（best ≥ 7）就算滿
  function dayStreakProgress(key) {
    const r = (state.daystk && state.daystk[key]) || {};
    if ((r.best || 0) >= DAY_STREAK_NEED) return [DAY_STREAK_NEED, DAY_STREAK_NEED];
    const alive = r.last && daysBetween(r.last, todayStr()) <= 1;
    return [Math.min(DAY_STREAK_NEED, alive ? (r.n || 0) : 0), DAY_STREAK_NEED];
  }
  // v3.75.0 解鎖條件（老師 12-19）：微笑酷卡＝12/19 起的數學關卡次數、汪汪（新）＝老師蓋章次數、嗶波＝實驗室任務
  const KOKA_MATH_NEED = 21;    // 「超過 20 次」＝第 21 次解鎖；state.totals.math_runs 是 v3.75.0 才開始記，所以自然從 12/19 起算
  const WANGNEW_STAMP_NEED = 6; // 「超過 5 次」＝第 6 次解鎖；state.totals.teacher_stamps（以前蓋的也算）
  const ROBOT_LABS = 5, ROBOT_TASKS = 3;   // 5 個實驗室，每個完成 3 個任務
  const ROBOT_PID = 'c3d:嗶波.json';
  // v3.165.0：試管三兄弟＝8 個實驗室各 3 個任務；書帽小子＝國語教室有 10 天拿到星星（state.zhdays = { 'YYYY-MM-DD': 1 }，兩台裝置合併時兩邊的日子都留）
  const FLASK_LABS = 8, ZH_DAYS_NEED = 10;
  const isZhPath = p => /^國語教室／/.test(String(p || ''));
  function zhDays() {   // 已經記下的日子＋最近 3 天的星星紀錄（這一版以前做的也算得到）
    const d = Object.assign({}, state.zhdays && typeof state.zhdays === 'object' && !Array.isArray(state.zhdays) ? state.zhdays : {});
    Object.entries(state.daylog && typeof state.daylog === 'object' ? state.daylog : {}).forEach(([k, l]) => { if (Array.isArray(l) && l.some(r => r && r.k !== 'play' && r.s > 0 && isZhPath(r.p))) d[k] = 1; });
    return d;
  }
  function zhDayCount() {
    const d = zhDays(), keys = Object.keys(d).sort();
    if (keys.length) state.zhdays = Object.fromEntries(keys.slice(0, ZH_DAYS_NEED).map(k => [k, 1]));
  }
  // 每個實驗室完成了幾個任務（任務紀錄借用益智挑戰的 state.puzzle.wins）
  function labTaskCounts() {
    const L = window.PuppyLab, wins = (state.puzzle && state.puzzle.wins) || {};
    if (!L || !L.LABS) return [];
    return L.LABS.filter(l => l.home !== 'zh').map(l => { const m = window[l.mod];   // v3.95.0：國語教室不算實驗室
      return { id: l.id, name: l.name, ico: l.ico, done: m && m.LEVELS ? m.LEVELS.filter(lv => (+wins[lv.id] || 0) > 0).length : 0, total: m && m.LEVELS ? m.LEVELS.length : 0 }; });
  }

  // v3.47.1：拿手科目可以是一科（字串）或好幾科（陣列，例如 QQ龍的英語＋數學）
  function favSubjects(row) {
    const k = row && row[3];
    return Array.isArray(k) ? k : [k];
  }
  function subjLabel(row, fallback) {   // 回傳 [圖示, 名稱]，好幾科時用「、」連起來
    const list = favSubjects(row).map(k => SUBJECTS[k]).filter(Boolean);
    if (!list.length) return fallback;
    return [list.map(x => x[0]).join(''), list.map(x => x[1]).join('、')];
  }

  const SHOP = [
    ['can', '🥫', '特級罐頭', 6, '肚子最飽、最開心（飽足 +45，親密度 +2）'],
    ['bowl', '🥣', '一碗飼料', 4, '填飽肚子（飽足 +30，親密度 +2）'],
    ['bone', '🦴', '潔牙骨', 3, '啃得好開心（飽足 +20，親密度 +2）'],
    ['ball', '⚽', '皮球', 2, '陪牠玩接球（親密度 +2）'],
    ['yarn', '🧶', '毛線球', 2, '滾來滾去（親密度 +2）'],
    ['frisbee', '🥏', '飛盤', 3, '跑跳運動（親密度 +2）'],
    ['bath', '🛁', '洗香香', 3, '乾乾淨淨（親密度 +2）'],
    ['cake', '🍰', '親密度蛋糕', 8, '目前的夥伴親密度直接 +15！'],
    ['freeze', '🧊', '連續天數保護卡', 20, '有一天忘記學習，連續天數也不會歸零（最多 2 張）']
  ];

  // ── v3.3.0「學習換陪玩」────────────────────────────────────────────
  // 價錢和桌面版 study_buddy.SHOP／GATE_EXTRA 一樣；才藝等級和 study_pets.TRICK_LV 一樣（兩邊要一起改）
  const ITEMS = {
    // 代號: [圖示, 名稱, 星星, 飽足度變化, 分類]
    can: ['🥫', '特級罐頭', 6, 45, 'food'],
    bowl: ['🥣', '一碗飼料', 4, 30, 'food'],
    bone: ['🦴', '潔牙骨', 3, 20, 'food'],
    bury: ['🕳️', '藏骨頭尋寶', 2, 10, 'toy'],
    ball: ['⚽', '皮球', 2, -3, 'toy'],
    yarn: ['🧶', '毛線球', 2, -3, 'toy'],
    frisbee: ['🥏', '飛盤', 3, -3, 'toy'],
    fly: ['🪰', '放蒼蠅', 1, -3, 'toy'],
    bath: ['🛁', '洗香香', 3, 0, 'toy']
  };
  const TRICKS = [
    // 代號, 圖示, 名稱, 需要的親密度等級（看所有夥伴裡最高的那一隻）, 表演時說的話
    ['come', '🐕', '過來', 1, '🐕 我來了我來了！'],          // v3.15.0：電腦版「指令把戲」也有（不用等級）
    ['bark', '🗯', '叫一聲', 1, '🗯 汪汪！'],
    ['sit', '💺', '坐下', 1, '💺 坐好了！我很乖吧？'],
    ['lie', '🛏', '趴下', 1, '🛏 趴下來休息一下～'],
    ['sleep', '💤', '睡覺', 1, '💤 呼嚕嚕…小睡一下～'],
    ['paw', '🐾', '握手', 1, '🐾 來，跟你握握手！'],
    ['belly_rub', '💕', '翻肚肚', 1, '💕 翻肚肚給你摸～好舒服喔！'],
    ['play_paws', '🙌', '拜託拜託', 2, '🙌 拜託拜託～再陪我學一課嘛！'],
    ['downdog', '🧘', '伸懶腰', 2, '🧘 伸個大懶腰，精神百倍！'],
    ['roll', '🤸', '翻滾', 3, '🤸 咕嚕咕嚕翻滾一圈！'],
    ['dig', '⛏', '挖洞', 3, '⛏ 挖呀挖～看我挖到什麼！'],
    ['chase_tail', '🌀', '追尾巴', 4, '🌀 咦？我的尾巴怎麼一直跑！'],
    ['dance', '💃', '跳舞', 5, '💃 啦啦啦～開心地跳支舞！'],
    ['split', '🦵', '劈腿', 6, '🦵 看我的軟 Q 劈腿特技！'],
    ['copter', '🚁', '螺旋槳飛天', 7, '🚁 尾巴螺旋槳啟動！飛起來啦～']
  ];
  const TRICK_LV = {};
  TRICKS.forEach(t => { TRICK_LV[t[0]] = t[3]; });
  const TIRED_BELOW = 15;          // 飽足度低於這個數字：沒力氣玩玩具、表演才藝（摸摸、坐下、睡覺不受影響）
  const TRICK_COST = 2;            // Lv2 以上的才藝每表演一次消耗的飽足度
  const TRICK_COOLDOWN_MS = 2500;  // 才藝按鈕的冷卻時間
  const FULL_DECAY_PER_HOUR = 4;   // 飽足度每小時自然下降（約一天從飽到餓）
  const TOY_THROWS = 6;            // 買一次玩具，可以用手丟幾次
  const CHECKIN_XP = 3;            // 自我打卡每項的經驗值（重點放在連續天數，不讓「只打卡不學習」也能衝親密度）
  const CHECKIN_STAR_CAP = 2;      // v3.157.0（老師 2026-12-31）：4 → 2
  const REVIEW_STAR_TIMES = 3;     // 每天前 3 次複習有星星，之後只有經驗值
  const ENG_REPLAY_STARS = 3;      // v3.57.0：已經過關的舊關卡重玩，每天前 3 次有 1⭐，之後只有經驗值
  // v3.4.0 家長蓋章（規則和桌面版 study_checkin.py 一樣，驗證碼算法在 stamp.js）
  const STAMP_STARS = 3;
  const STAMP_XP = 5;
  const STAMP_TRIES = 5;           // 一天最多可以輸入幾次蓋章碼
  const REPAIR_WAIT_DAYS = 3;      // 換一支手機重新配對後，要等幾天才能蓋章
  // 家長頁的網址。空字串＝自動用「這個網頁版旁邊的 parent.html」（網頁版要放在網路上才有效）
  let PARENT_PAGE_URL = '';

  const DEFAULT_HABITS = [
    { id: 'hw_today', icon: '📚', title: '今日學校功課全部完成' },
    { id: 'review_today', icon: '📖', title: '複習今天上課的重點 10 分鐘' },
    { id: 'pack_bag', icon: '🎒', title: '自己整理好明天的書包與學用品' },
    { id: 'chores', icon: '🧹', title: '主動幫忙做一件家事' },
    { id: 'parent_ask', icon: '💛', title: '開心地完成爸媽或老師交代的事' },
    { id: 'early_prep', icon: '🌙', title: '睡前收好平板、準備準時休息' }
  ];

  const TRACKS = [
    ['kid', '🐣', '國小入門', 'Level 1 最常用的 300 字', 'kid'],
    ['jh1', '📗', '國小進階', 'Level 1・約 1,000 字・升國中前先學', 1],
    ['jh2', '📘', '國中單字', 'Level 2・約英檢初級・會考', 2],
    ['sh3', '📙', '高中 Level 3', '約英檢中級・學測', 3],
    ['sh4', '📕', '高中 Level 4', '約英檢中級・學測', 4],
    ['sh5', '📓', '高中 Level 5', '約英檢中高級・學測', 5],
    ['sh6', '📔', '高中 Level 6', '約英檢中高級・分科', 6]
  ];

  const KID_STOP = new Set(('be do have get go make can will may must shall should would could might there here then than very ' +
    'just so not also too only even still such much many more most some any all each every other another own same both ' +
    'either neither none no yes ok okay well really quite rather almost already yet ever never often always sometimes ' +
    'usually maybe perhaps however though although because since while until unless whether if when where why how what ' +
    'which who whom whose that this these those it its they them their he him his she her we us our you your me my mine ' +
    'god business national public service case power order point mean set let lot sure').split(/\s+/));

  const FUNC_POS = new Set(['art', 'prep', 'conj', 'pron', 'aux', 'det']);

  function todayStr(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function daysBetween(a, b) {
    if (!a || !b) return 0;
    const ta = new Date(a + 'T00:00:00').getTime();
    const tb = new Date(b + 'T00:00:00').getTime();
    return Math.round((tb - ta) / 86400000);
  }

  function defaultData() {
    return {
      format: 'puppy-study/2',
      grade: 'mid',
      stars: 0,
      xp_total: 0,
      streak: { n: 0, last: '', best: 0, freeze: 0 },
      daily: {},
      goal_xp: 0,
      history: {},
      totals: { welcomed: 1 },
      badges: {},
      settings: { feed_cost: true, tts: true, sound: true, nudge: true, tts_rate: 0 },
      focus: { min: 25, brk: 5, auto_break: true, subject: '' },
      homework: [],
      custom_habits: [],
      checkins: {}, // { 'YYYY-MM-DD': { hw_today: true, ... } }
      decks: [],
      math: { best: {}, weak: {}, last: {} },
      eng: { track: 'kid', prog: {}, words: {}, hearts: HEART_MAX, hearts_ts: 0, mistakes: [], best_rush: 0 },
      shop_log: [],
      packs: {},
      pets: {
        current: 'dog:威爾斯柯基',
        acc: 'none',
        wear: { head: 'none', face: 'none', neck: 'none' },
        closet: {},
        fullness: 85,
        full_ts: 0,
        unlocked: { 'dog:威爾斯柯基': todayStr() },
        bond: { 'dog:威爾斯柯基': 0 },
        acc_seen: {}
      },
      parent: { key: '', dev: '', paired: '', stamps: {}, tries: {} },
      tstamp: { name: '', tcode: '', key: '', fp: '', dev: '', joined: '', invalid: false, checked: '', stamps: {}, tries: {}, nonces: {}, fails: 0, lock: 0, pending: null },
      tstamp2: {}   // v3.112.0：教師二（欄位和 tstamp 一樣，normalizeData 會補齊）
    };
  }

  // ── 存檔簽章：和桌面版 study_buddy._sig() 完全一樣（SHA-256），所以兩邊的 study_save.json 可以互相匯入 ──
  const SIG_KEYS = ['stars', 'xp_total', 'totals', 'streak', 'pets', 'badges'];
  const SIG_SALT = 'puppy-study-buddy-2026/wangwang';
  const BAK_KEY = STORAGE_KEY + '.bak';
  const SIG_ON_KEY = STORAGE_KEY + '.sig_on';

  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [];
    let n = 2, i = 0;
    const frac = x => ((x - Math.floor(x)) * 4294967296) | 0;
    const H = [];
    while (i < 64) {
      let prime = true;
      for (let f = 2; f * f <= n; f++) if (n % f === 0) { prime = false; break; }
      if (prime) {
        if (i < 8) H[i] = frac(Math.pow(n, 1 / 2));
        K[i++] = frac(Math.pow(n, 1 / 3));
      }
      n++;
    }
    const len = bytes.length;
    const total = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(len / 536870912));
    dv.setUint32(total - 4, (len * 8) >>> 0);
    const w = new Int32Array(64);
    const rotr = (x, r) => (x >>> r) | (x << (32 - r));
    for (let off = 0; off < total; off += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getInt32(off + t * 4);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      let [A, B, C, D, E, F, G, HH] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
        const ch = (E & F) ^ (~E & G);
        const t1 = (HH + S1 + ch + K[t] + w[t]) | 0;
        const S0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
        const mj = (A & B) ^ (A & C) ^ (B & C);
        const t2 = (S0 + mj) | 0;
        HH = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
      }
      H[0] = (H[0] + A) | 0; H[1] = (H[1] + B) | 0; H[2] = (H[2] + C) | 0; H[3] = (H[3] + D) | 0;
      H[4] = (H[4] + E) | 0; H[5] = (H[5] + F) | 0; H[6] = (H[6] + G) | 0; H[7] = (H[7] + HH) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  // 照 Python json.dumps(sort_keys=True, ensure_ascii=False) 的寫法輸出（逗號和冒號後面各有一個空白）
  function pyDumps(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return isFinite(v) ? String(v) : 'null';
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(pyDumps).join(', ') + ']';
    return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ': ' + pyDumps(v[k])).join(', ') + '}';
  }

  function sigOf(d) {
    const o = {};
    SIG_KEYS.forEach(k => { o[k] = d[k] === undefined ? null : d[k]; });
    return sha256Hex(SIG_SALT + pyDumps(o)).slice(0, 20);
  }

  // 桌面版的單字紀錄用 b／d／n／x／u；舊的網頁版存檔用 box／due，這裡轉成和桌面版一樣
  function normalizeData(base) {
    if (!base.pets || typeof base.pets !== 'object') base.pets = defaultData().pets;
    if (!base.pets.current) base.pets.current = 'dog:威爾斯柯基';
    if (!base.pets.acc) base.pets.acc = 'none';
    if (window.PuppyWear) window.PuppyWear.normalize(base.pets);   // v3.22.0：衣櫃（頭上／臉上／脖子）
    if (typeof base.pets.fullness !== 'number' || !isFinite(base.pets.fullness)) base.pets.fullness = 85;
    if (!base.pets.unlocked || typeof base.pets.unlocked !== 'object') base.pets.unlocked = {};
    if (!base.pets.unlocked['dog:威爾斯柯基']) base.pets.unlocked['dog:威爾斯柯基'] = todayStr();
    if (!base.pets.bond || typeof base.pets.bond !== 'object') base.pets.bond = {};
    normalizeQQ(base.pets);   // v3.47.0：QQ龍的顏色和造型
    if (window.PuppyStandee && !window.PuppyStandee.isSkin(base.pets.standee)) delete base.pets.standee;   // v3.114.0：立牌造型（沒選過就用預設款）
    if (!base.eng || typeof base.eng !== 'object') base.eng = defaultData().eng;
    if (!base.eng.words || typeof base.eng.words !== 'object') base.eng.words = {};
    if (!Array.isArray(base.eng.mistakes)) base.eng.mistakes = [];
    if (!base.eng.prog || typeof base.eng.prog !== 'object') base.eng.prog = {};
    Object.keys(base.eng.words).forEach(k => {
      const r = base.eng.words[k] || {};
      if ('box' in r || 'due' in r) {
        base.eng.words[k] = { b: r.box || 0, d: r.due || '', n: r.n || 0, x: r.x || 0, u: r.u || '' };
      }
    });
    if (!base.parent || typeof base.parent !== 'object' || Array.isArray(base.parent)) base.parent = {};
    ['key', 'dev', 'paired'].forEach(k => { if (typeof base.parent[k] !== 'string') base.parent[k] = ''; });
    ['stamps', 'tries'].forEach(k => { if (!base.parent[k] || typeof base.parent[k] !== 'object') base.parent[k] = {}; });
    // v3.11.0：老師蓋章
    ['tstamp', 'tstamp2'].forEach(g => {   // v3.112.0：tstamp2＝教師二
      if (!base[g] || typeof base[g] !== 'object' || Array.isArray(base[g])) base[g] = {};
      ['name', 'tcode', 'key', 'fp', 'dev', 'joined', 'checked'].forEach(k => { if (typeof base[g][k] !== 'string') base[g][k] = ''; });
      ['stamps', 'tries', 'nonces'].forEach(k => { if (!base[g][k] || typeof base[g][k] !== 'object' || Array.isArray(base[g][k])) base[g][k] = {}; });
      base[g].invalid = !!base[g].invalid;
      ['fails', 'lock'].forEach(k => { const v = Number(base[g][k]); base[g][k] = isFinite(v) && v > 0 ? v : 0; });
      if (!base[g].pending || typeof base[g].pending !== 'object') base[g].pending = null;
    });
    // v3.12.0 SEL：只記每天拿過幾次星星（沒有心情內容；心情日記在 sel.js 另外存，不上雲端）
    if (!base.selc || typeof base.selc !== 'object' || Array.isArray(base.selc)) base.selc = { days: {} };
    if (!base.selc.days || typeof base.selc.days !== 'object') base.selc.days = {};
    if (!Array.isArray(base.custom_habits)) base.custom_habits = [];
    if (!base.checkins || typeof base.checkins !== 'object') base.checkins = {};
    if (!base.totals || typeof base.totals !== 'object') base.totals = {};
    if (!base.streak || typeof base.streak !== 'object') base.streak = { n: 0, last: '', best: 0, freeze: 0 };
    // v3.13.0 連續學習轉盤：記下哪一天轉過（一天一次）
    if (!base.wheel || typeof base.wheel !== 'object' || Array.isArray(base.wheel)) base.wheel = { last: '', spins: 0 };
    if (typeof base.wheel.last !== 'string') base.wheel.last = '';
    if (!base.history || typeof base.history !== 'object') base.history = {};
    base.stars = Math.max(0, parseInt(base.stars, 10) || 0);
    base.xp_total = Math.max(0, parseInt(base.xp_total, 10) || 0);
    return base;
  }

  function mergeData(parsed) {
    const base = defaultData();
    Object.keys(parsed).forEach(k => {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && parsed[k] && typeof parsed[k] === 'object' && !Array.isArray(parsed[k])) {
        Object.assign(base[k], parsed[k]);
      } else {
        base[k] = parsed[k];
      }
    });
    return normalizeData(base);
  }

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  // 回傳 'ok'（簽章正確）、'unsigned'（沒有簽章的舊存檔）、'bad'（被改過或壞掉）
  function checkSig(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 'bad';
    if (!obj.sig) return 'unsigned';
    return obj.sig === sigOf(obj) ? 'ok' : 'bad';
  }

  let saveWarning = '';     // 開啟時要跟學生說的話（例如：紀錄被改過，已經還原）
  let state = loadState();
  let vocabDB = null;
  let activeTab = 'english';
  let currentQuiz = null;
  let petAnim = { bounce: 0, mood: 'normal', hearts: [], act: null, mover: null };   // act＝左邊「我的立牌」正在表演的動作 { st, t0, dur }
  window.PUPPY_GET_STATE = () => state;

  function readSlot(key) {
    const raw = lsGet(key);
    if (!raw) return [null, 'none'];
    try {
      const obj = JSON.parse(raw);
      let st = checkSig(obj);
      // 沒有簽章的存檔，只有「這台裝置還沒開始簽章」時才接受（v3.3.0 以前的舊存檔）
      if (st === 'unsigned' && lsGet(SIG_ON_KEY)) st = 'bad';
      return [obj, st];
    } catch (e) {
      return [null, 'bad'];
    }
  }

  // ── v3.3.2 每日自動備份：每天留一份，保留 7 天（存在這台裝置的瀏覽器裡，不上傳）──
  const DAILY_PREFIX = STORAGE_KEY + '.day.';
  const BACKUP_KEEP = 7;
  const DAILY_MIN_GAP_MS = 5 * 60 * 1000;   // 同一天裡最多每 5 分鐘更新一次當天的備份
  let lastDailyAt = 0;

  function dailyKeys() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(DAILY_PREFIX) && /^\d{4}-\d{2}-\d{2}$/.test(k.slice(DAILY_PREFIX.length))) out.push(k);
      }
    } catch (e) { /* 忽略 */ }
    return out.sort();
  }

  function dailySnapshot(txt, force) {
    const now = Date.now();
    const key = DAILY_PREFIX + todayStr();
    if (!force && lsGet(key) && now - lastDailyAt < DAILY_MIN_GAP_MS) return;
    lastDailyAt = now;
    if (!lsSet(key, txt)) {
      // 空間不夠：先刪掉最舊的一份再試一次
      const ks = dailyKeys().filter(k => k !== key);
      if (ks.length) {
        try { localStorage.removeItem(ks[0]); } catch (e) { /* 忽略 */ }
        lsSet(key, txt);
      }
    }
    const all = dailyKeys();
    all.slice(0, Math.max(0, all.length - BACKUP_KEEP)).forEach(k => {
      try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ }
    });
  }

  // 可以還原的備份（簽章正確的才列出來），新的在前面
  function listDailyBackups() {
    const out = [];
    dailyKeys().forEach(k => {
      try {
        const obj = JSON.parse(lsGet(k));
        if (checkSig(obj) === 'ok') {
          out.push({ day: k.slice(DAILY_PREFIX.length), key: k, stars: obj.stars || 0, xp: obj.xp_total || 0,
            streak: (obj.streak && obj.streak.n) || 0 });
        }
      } catch (e) { /* 壞掉的備份不列 */ }
    });
    return out.reverse();
  }

  function restoreDaily(day) {
    let obj = null;
    try { obj = JSON.parse(lsGet(DAILY_PREFIX + day)); } catch (e) { obj = null; }
    if (checkSig(obj) !== 'ok') return false;
    const cur = lsGet(STORAGE_KEY);
    if (cur) lsSet(STORAGE_KEY + '.before_restore', cur);    // 還原前的紀錄另外留一份
    state = mergeData(obj);
    saveState();
    return true;
  }

  function loadState() {
    const [main, mst] = readSlot(STORAGE_KEY);
    if (main && mst !== 'bad') return mergeData(main);
    if (mst === 'bad') {
      const [bak, bst] = readSlot(BAK_KEY);
      if (bak && bst !== 'bad') {
        saveWarning = '🐾 學習紀錄好像被別的程式改過了，我已經幫你恢復成上一次的紀錄。';
        return mergeData(bak);
      }
      saveWarning = '🐾 學習紀錄讀不出來，所以先重新開始。請到「同步碼」登入拿回進度，或在那一頁最下面的「備份與還原」還原。';
    }
    return normalizeData(defaultData());
  }

  // v3.9.0：登入雲端時，記下「這台裝置賺到的」星星和經驗值，兩台合併時兩邊賺的都算進去
  function deviceId() {
    let id = lsGet('puppy_study_device');
    if (!id) { id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); lsSet('puppy_study_device', id); }
    return id;
  }
  // v3.107.0：沒登入時賺的也要記，不然第二次忘記登入，合併後總數不會增加。
  //   每一段「沒登入的進度」用自己的名字（guest_key，跟著進度走），同一段合併兩次也不會重複加。
  function ledgerAdd(stars, xp) {
    const C = window.PuppyCloud;
    if (!C || !C.on && !SELFTEST) return;
    const on = !!(C.signedIn && C.signedIn() && !(C.meta() || {}).hold);
    if (on) delete state.guest_key;
    else if (!state.guest_key) state.guest_key = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const id = on ? deviceId() : state.guest_key;
    if (!state.cloud_ledger || typeof state.cloud_ledger !== 'object' || Array.isArray(state.cloud_ledger)) state.cloud_ledger = {};
    const me = state.cloud_ledger[id] || (state.cloud_ledger[id] = { s: 0, x: 0 });
    me.s += Math.max(0, +stars || 0); me.x += Math.max(0, +xp || 0);
  }

  // v3.9.0：共用電腦上登入雲端時，不留每日備份（避免下一位同學看到）
  function cloudShared() { try { const m = window.PuppyCloud && window.PuppyCloud.meta(); return !!(m && m.shared); } catch (e) { return false; } }

  function saveState() {
    state.format = 'puppy-study/2';
    state.saved_at = Date.now();
    state.pets.fullness = Math.round(Math.max(0, Math.min(100, state.pets.fullness)) * 10) / 10;
    state.sig = sigOf(state);
    const txt = JSON.stringify(state);
    const prev = lsGet(STORAGE_KEY);
    if (lsSet(STORAGE_KEY, txt)) {
      lsSet(SIG_ON_KEY, '1');
      // 備份只留「簽章正確」的上一份，主存檔壞掉或被改時用它還原
      if (prev) {
        try { if (checkSig(JSON.parse(prev)) === 'ok') lsSet(BAK_KEY, prev); } catch (e) { /* 忽略 */ }
      } else {
        lsSet(BAK_KEY, txt);
      }
      if (!cloudShared()) dailySnapshot(txt, false);
    }
    if (window.PuppyCloud) { try { window.PuppyCloud.changed(); } catch (e) { /* 雲端出錯不影響存檔 */ } }
    // v3.45.1 轉移碼、雲端同步、匯入、還原都會整份換掉 state 再存檔 → 每次存檔後讓禮物盒重新檢查今天
    if (window.PuppyGift && window.PuppyGift.check) window.PuppyGift.check();
    if (window.PuppyClaw) window.PuppyClaw.check();   // 高手帽過期
    updateTopBar();
    updatePetSidebar();
    renderPlayground();
  }

  // ── 飽足度：隨時間慢慢下降；餓了只會沒力氣玩，不會有任何處罰 ──
  function tickFullness() {
    const p = state.pets;
    const now = Date.now();
    if (!p.full_ts || p.full_ts > now) { p.full_ts = now; return p.fullness; }
    const hrs = (now - p.full_ts) / 3600000;
    if (hrs >= 0.02) {
      p.fullness = Math.max(0, p.fullness - hrs * FULL_DECAY_PER_HOUR);
      p.full_ts = now;
    }
    return p.fullness;
  }

  function addFullness(n) {
    tickFullness();
    state.pets.fullness = Math.max(0, Math.min(100, state.pets.fullness + n));
  }

  function isTired() {
    return tickFullness() < TIRED_BELOW;
  }

  // ── 詞庫整理（與 study_english.py 邏輯完全一致） ──
  function initVocab() {
    const rawWords = (window.VOCAB_CEEC && window.VOCAB_CEEC.words) ? window.VOCAB_CEEC.words : [];
    const byid = {};
    rawWords.forEach(w => { byid[w.id] = w; });
    const tracks = {};

    function posMain(w) {
      return (w.p || '').split('/')[0].replace(/[. ()]/g, '').trim();
    }
    function isFunc(w) {
      return FUNC_POS.has(posMain(w));
    }

    TRACKS.forEach(([tid, , , , flt]) => {
      if (flt === 'kid') {
        const pool = rawWords.filter(w =>
          w.l === 1 &&
          ['n', 'adj', 'v'].includes(posMain(w)) &&
          !KID_STOP.has((w.s || '').toLowerCase()) &&
          (w.s || '').length >= 3 &&
          /^[a-zA-Z]+$/.test(w.s || '')
        );
        pool.sort((a, b) => (b.f || 0) - (a.f || 0));
        tracks[tid] = pool.slice(0, 300).map(w => w.id);
      } else {
        const lv = rawWords.filter(w => w.l === flt);
        lv.sort((a, b) => {
          const fa = isFunc(a) ? 1 : 0;
          const fb = isFunc(b) ? 1 : 0;
          if (fa !== fb) return fa - fb;
          return (b.f || 0) - (a.f || 0);
        });
        tracks[tid] = lv.map(w => w.id);
      }
    });

    vocabDB = { words: rawWords, byid, tracks };
  }

  // ── 發音（iPad Safari / Chrome 皆由點擊觸發） ──
  function speakWord(text) {
    if (!state.settings.tts || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).split('/')[0].replace(/\(.*?\)/g, '').trim());
      u.lang = 'en-US';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ── 親密度與解鎖條件計算 ──
  function bondLevel(pts) {
    let lv = 1;
    BOND_LV.forEach((need, i) => {
      if (pts >= need) lv = i + 1;
    });
    return lv;
  }

  function bondProgress(pts) {
    const lv = bondLevel(pts);
    if (lv >= BOND_LV.length) return { lv, frac: 1, cur: pts, need: pts };
    const a = BOND_LV[lv - 1];
    const b = BOND_LV[lv];
    return { lv, frac: (pts - a) / (b - a), cur: pts, need: b };
  }

  function maxDogLevel() {
    let best = 1;
    Object.entries(state.pets.bond || {}).forEach(([pid, pts]) => {
      if (pid.startsWith('dog:')) best = Math.max(best, bondLevel(pts));
    });
    return best;
  }

  // 才藝看「所有夥伴裡最高的親密度」：換夥伴不會忘記已經學會的才藝
  function maxBondPts() {
    let best = 0;
    Object.values(state.pets.bond || {}).forEach(pts => { best = Math.max(best, parseInt(pts, 10) || 0); });
    return best;
  }

  function maxBondLevel() {
    return bondLevel(maxBondPts());
  }

  // v3.86.1：親密度最高的是哪一隻（一樣高時先算現在帶著的那隻）→ { pid, icon, name, lv }，給益智挑戰時間條顯示
  function maxBondPet() {
    const bond = state.pets.bond || {};
    const cur = state.pets.current || PETS[0][0];
    let best = cur, bestPts = parseInt(bond[cur], 10) || 0;
    Object.keys(bond).forEach(pid => {
      const pts = parseInt(bond[pid], 10) || 0;
      if (pts > bestPts) { best = pid; bestPts = pts; }
    });
    const row = PETS.find(p => p[0] === best);
    return { pid: best, icon: row ? row[1] : '🐾', name: row ? row[2] : '夥伴', lv: bondLevel(bestPts) };
  }

  function trickOk(cmd) {
    return maxBondLevel() >= (TRICK_LV[cmd] || 1);
  }

  // 加親密度；回傳 { oldLv, newLv, newTricks }（newTricks＝這次升級學會的才藝）
  function addBond(n, pid) {
    pid = pid || state.pets.current || 'dog:威爾斯柯基';
    const before = maxBondLevel();
    const oldPts = parseInt(state.pets.bond[pid], 10) || 0;
    const oldLv = bondLevel(oldPts);
    state.pets.bond[pid] = oldPts + Math.max(0, Math.round(n));
    const newLv = bondLevel(state.pets.bond[pid]);
    const after = maxBondLevel();
    const newTricks = TRICKS.filter(t => t[3] > before && t[3] <= after);
    dexBond(pid, newLv !== oldLv);
    return { oldLv, newLv, newTricks };
  }

  // v3.168.2（學生回報 2027-01-01「升到 2 級了，圖鑑還顯示 1 級」）：人在圖鑑頁時餵食、玩玩具，卡片上的親密度也要馬上跟著變
  function dexBond(pid, lvUp) {
    if (activeTab !== 'dex') return;
    try {
      if (lvUp) { const y = document.body.scrollTop; renderDexTab(); document.body.scrollTop = y; return; }   // 升級：可以用的顏色、造型也會變，整頁重畫
      const el = [...document.querySelectorAll('#tab-dex [data-bond]')].find(e => e.dataset.bond === pid);
      if (el) el.textContent = bondText(state.pets.bond[pid]);
    } catch (e) { /* 忽略 */ }
  }
  const bondText = pts => `💕 親密度 Lv${bondLevel(pts || 0)} (${pts || 0} pt)`;

  function announceBond(res, petName, more) {
    if (res.newLv <= res.oldLv) return false;
    let msg = `💕 太棒了！${petName} 的親密度升到 Lv${res.newLv} 了！`;
    if (res.newTricks.length) {
      msg += ` 🎓 學會新才藝：${res.newTricks.map(t => t[1] + t[2]).join('、')}！`;
      const first = res.newTricks[0][0];
      setTimeout(() => { if (window.PuppyInteractive) window.PuppyInteractive.command(first); }, 900);
    }
    petSay(msg + (more || ''), 'normal');
    return true;
  }

  // 三種打字（英打、注音、中文）一般練習加起來：完成幾回、練了幾分鐘
  function typingTotals() {
    let rounds = 0, ms = 0;
    ['typing', 'zhuyin', 'chinese'].forEach(k => {
      const days = state[k] && state[k].days;
      if (days && typeof days === 'object') Object.values(days).forEach(d => { rounds += +(d && d.lessons) || 0; ms += +(d && d.ms) || 0; });
    });
    return { rounds, minutes: Math.floor(ms / 60000) };
  }

  function condProgress(cond) {
    const t = state.totals || {};
    switch (cond) {
      case 'free': return [1, 1];
      case 'focus1': return [Math.min(1, (t.focus_sessions || 0) + (t.hw_done || 0)), 1];
      case 'stage3': return [Math.min(3, t.stage_pass || 0), 3];
      case 'days10': {
        const days = learnDays();
        return [Math.min(10, Math.max(days, (state.streak && state.streak.best) || 0)), 10];
      }
      case 'eng5': return [Math.min(5, t.eng_lessons || 0), 5];
      case 'streak3': return [Math.min(3, (state.streak && state.streak.best) || 0), 3];
      // v3.9.0：網頁版沒有算術和專注計時，改用打字練習（從電腦版搬來的算術、專注紀錄也照樣算）
      case 'math150': {
        const r = typingTotals().rounds;
        return (t.math_correct || 0) >= 150 ? [30, 30] : [Math.min(30, Math.max(r, Math.floor((t.math_correct || 0) / 5))), 30];   // 心算每 5 題算 1 回
      }
      case 'hw15': return [Math.min(15, t.hw_done || 0), 15];
      case 'focus300': {
        const m = typingTotals().minutes;
        return (t.focus_min || 0) >= 300 ? [60, 60] : [Math.min(60, Math.max(m, Math.floor((t.focus_min || 0) / 5))), 60];
      }
      case 'streak7': return [Math.min(7, (state.streak && state.streak.best) || 0), 7];
      case 'streak14': return [Math.min(14, (state.streak && state.streak.best) || 0), 14];   // v3.70.0：微笑酷卡（v3.75.0 起不用了）
      case 'mathrun21': return [Math.min(KOKA_MATH_NEED, t.math_runs || 0), KOKA_MATH_NEED];   // v3.75.0：微笑酷卡
      case 'tstamp6': return [Math.min(WANGNEW_STAMP_NEED, t.teacher_stamps || 0), WANGNEW_STAMP_NEED];   // v3.75.0：汪汪（新）
      case 'mathhi10': return [Math.min(COLA_HI_NEED, t.math_hi_runs || 0), COLA_HI_NEED];   // v3.77.0：可樂瓶小子
      case 'eng7d': return dayStreakProgress('eng');    // v3.77.0：小雲朵
      case 'zhty7d': return dayStreakProgress('zhty');  // v3.77.0：樹懶慢慢
      case 'lab5x3': return [Math.min(ROBOT_LABS, labTaskCounts().filter(x => x.done >= ROBOT_TASKS).length), ROBOT_LABS];   // v3.75.0：嗶波
      case 'lab8x3': return [Math.min(FLASK_LABS, labTaskCounts().filter(x => x.done >= ROBOT_TASKS).length), FLASK_LABS];   // v3.165.0：試管三兄弟
      case 'zhday10': return [Math.min(ZH_DAYS_NEED, Object.keys(zhDays()).length), ZH_DAYS_NEED];   // v3.165.0：書帽小子
      case 'chess2': return [Math.min(CHESS_NEED, chessStatus().filter(c => c.ok).length), CHESS_NEED];   // v3.113.0：戰車與城堡
      case 'eng30': return [Math.min(30, t.eng_lessons || 0), 30];
      case 'stars150': return [Math.min(150, t.stars_earned || 0), 150];
      case 'qqlv': return [Math.min(QQ_NEED_LV, maxBondLevel()), QQ_NEED_LV];   // v3.47.0：QQ龍
      default: {
        const mlv = /^bondlv(\d+)$/.exec(cond || '');   // v3.50.0：任一隻夥伴的親密度到 Lv○（虎斑喵、麻糬龍）
        if (mlv) { const need = parseInt(mlv[1], 10); return [Math.min(need, maxBondLevel()), need]; }
        return [0, 1];
      }
    }
  }

  // 累積學習天數（不用連續）：有拿到經驗值的日子
  function learnDays() {
    return Object.keys(state.history || {}).filter(k => state.history[k] && state.history[k].xp > 0).length;
  }

  function isPetUnlocked(pid) {
    if (state.pets.unlocked && state.pets.unlocked[pid]) return true;
    const row = PETS.find(p => p[0] === pid);
    if (!row) return false;
    const [got, need] = condProgress(row[4]);
    return got >= need;
  }

  function checkNewUnlocks() {
    const newly = [];
    PETS.forEach(p => {
      const pid = p[0];
      if (!state.pets.unlocked[pid] && isPetUnlocked(pid)) {
        state.pets.unlocked[pid] = todayStr();
        newly.push(p);
      }
    });
    if (newly.length > 0) {
      const last = newly[newly.length - 1];
      petSay(`🎉 新夥伴解鎖：${last[1]} ${last[2]}！可以到「寵物圖鑑」換上牠喔！`, 'happy');
    }
    // v3.75.0：嗶波解鎖的那一刻，送一台「保證夾到」的娃娃機（無限次，夾到一個為止）
    if (newly.some(p => p[0] === ROBOT_PID)) robotGift();
    // v3.115.0：戰車與城堡一起解鎖 → 跳出領獎畫面（等一下再跳，先讓學生看到「你贏了」）
    if (newly.some(p => CHESS_PIDS.includes(p[0]))) { if (SELFTEST) chessGift(); else setTimeout(chessGift, 1200); }
  }
  function chessGift() {
    if (document.getElementById('chessGiftBox')) return;
    const box = document.createElement('div');
    box.id = 'chessGiftBox';
    box.className = 'robo-gift cduo-gift';
    const good = chessStatus().filter(c => c.ok).map(c => c.name).join('、');
    box.innerHTML = `<div class="robo-gift-card" role="dialog" aria-modal="true" aria-labelledby="chessGiftT">
      <div class="robo-gift-rays"></div>
      <canvas id="chessGiftCv" width="720" height="460"></canvas>
      <h3 id="chessGiftT">🏆 棋類高手！戰車與城堡報到！</h3>
      <p>${good ? `你學會了<b>${good}</b>，還贏了狗狗好幾次，真的懂規則了！` : '你是真正懂規則的棋類高手！'}</p>
      <p class="robo-gift-big">🚗 <b>衝衝戰車</b>＋🏰 <b>守護城堡</b><br><small>兩隻都加入你的寵物圖鑑了，先帶誰出門呢？</small></p>
      <div class="robo-gift-btns"><button class="btn btn-orange" data-duo="0">🚗 帶衝衝戰車</button><button class="btn btn-purple" data-duo="1">🏰 帶守護城堡</button><button class="btn" data-duo="">等一下再選</button></div></div>`;
    document.body.appendChild(box);
    const cv = document.getElementById('chessGiftCv'), t0 = performance.now();
    const tick = now => { if (!document.body.contains(cv)) return; drawChessDuo(cv, (now - t0) / 1000, true); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    try { if (window.PuppyFx) window.PuppyFx.confetti(box); } catch (e) { /* 忽略 */ }
    box.querySelectorAll('[data-duo]').forEach(b => b.addEventListener('click', () => {
      box.remove();
      if (b.dataset.duo !== '') usePet(CHESS_PIDS[+b.dataset.duo]);
    }));
  }
  function robotGift() {
    const C = window.PuppyClaw;
    const given = !!(C && C.roboGive && C.roboGive());
    if (!given || document.getElementById('roboGiftBox')) return;
    const box = document.createElement('div');
    box.id = 'roboGiftBox';
    box.className = 'robo-gift';
    box.innerHTML = `<div class="robo-gift-card" role="dialog" aria-modal="true" aria-labelledby="roboGiftT">
      <div class="robo-gift-rays"></div>
      <canvas id="roboGiftCv" width="220" height="230"></canvas>
      <h3 id="roboGiftT">🤖 嗶波上線了！</h3>
      <p>你完成了 ${ROBOT_LABS} 個實驗室的任務，機器人夥伴「嗶波」加入你的寵物圖鑑！</p>
      <p class="robo-gift-big">🎁 嗶波送你一台<b>「保證夾到」娃娃機</b>！<br><small>不限次數，一直夾到一個盒子為止，夾子不會滑掉喔！</small></p>
      <div class="robo-gift-btns"><button class="btn btn-orange" id="roboGiftGo">🕹️ 馬上去夾！</button><button class="btn" id="roboGiftLater">等一下再夾</button></div>
      <small class="robo-gift-tip">等一下再夾也沒關係，在「🎡 遊戲場」或「🌟 今天」看得到娃娃機。</small></div>`;
    document.body.appendChild(box);
    try {
      const cv = document.getElementById('roboGiftCv'), cx = cv.getContext('2d');
      let t0 = performance.now();
      const tick = now => {
        if (!document.body.contains(cv)) return;
        cx.clearRect(0, 0, cv.width, cv.height);
        window.Puppy3D.drawStatic(cx, '嗶波', { cx: 110, bottom: 222, height: 200, expr: 'happy', pose: 'happy', t: (now - t0) / 1000 });
        requestAnimationFrame(tick);
      };
      if (window.Puppy3D && window.Puppy3D.has('嗶波')) requestAnimationFrame(tick);
      if (window.PuppyFx) window.PuppyFx.confetti(box);
    } catch (e) { /* 忽略 */ }
    const close = () => { box.remove(); try { renderPlayground(); } catch (e) { /* 忽略 */ } };
    document.getElementById('roboGiftLater').onclick = close;
    document.getElementById('roboGiftGo').onclick = () => { close(); try { C.open(); } catch (e) { /* 忽略 */ } };
  }

  // ── 經驗值、星星、連續天數與拿手科目加成 ──
  function touchStreak() {
    const td = todayStr();
    const st = state.streak;
    if (st.last === td) return;
    const diff = st.last ? daysBetween(st.last, td) : 0;
    if (!st.last) {
      st.n = 1;
    } else if (diff === 1) {
      st.n += 1;
    } else if (diff === 2 && st.freeze > 0) {
      st.freeze -= 1;
      st.n += 1;
      petSay('🧊 連續天數保護卡發動！保住了你的連續學習紀錄！', 'happy');
    } else if (diff > 1) {
      st.n = 1;
    }
    st.last = td;
    st.best = Math.max(st.best || 0, st.n);
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.52.0 📋 今天拿到星星的紀錄（老師 12-09 要求：看學生今天做了哪些項目）
  //  state.daylog = { 'YYYY-MM-DD': [{ t: 時間, p: '數學教室／減法／100 減多少（湊百）', s: 這次的星星, a: 實際加進總數的星星 }] }
  //  只留最近 3 天；兩台裝置合併時同一天的紀錄兩邊都留（cloud_merge 陣列聯集）
  // ════════════════════════════════════════════════════════════════════
  const DAYLOG_SUBJ = { english: '英語學習', homework: '好習慣打卡', math: '數學教室', typing: '英打練習', puzzle: '益智挑戰', calm: '心情小站', duel: '雙人對戰', arcade: '挑戰遊樂場' };
  function dayLogPath(subj, text) {
    const t = String(text || '').replace(/[（(]\+\d+⭐[)）]/g, '').replace(/^[\s\p{Extended_Pictographic}\uFE0F\u200D]+/u, '').trim();
    return (DAYLOG_SUBJ[subj] || '其他') + (t ? '／' + t : '');
  }
  function dayLogAdd(path, s, add) {
    s = Math.max(0, Math.round(+s || 0));
    if (!s) return;
    const td = todayStr();
    if (!state.daylog || typeof state.daylog !== 'object' || Array.isArray(state.daylog)) state.daylog = {};
    const L = state.daylog;
    const list = Array.isArray(L[td]) ? L[td] : (L[td] = []);
    list.push({ t: Date.now(), p: String(path || '').slice(0, 120), s, a: add == null ? s : Math.max(0, Math.round(+add || 0)) });
    if (list.length > 400) list.splice(0, list.length - 400);
    Object.keys(L).sort().slice(0, -3).forEach(k => { delete L[k]; });
  }
  // v3.53.1：🎾 遊樂場（陪夥伴玩耍、才藝、商店、衣櫃）也記下來，和學習分開標示（老師 12-09）
  //  k:'play'、s：花掉的星星（0＝免費）、n：連續做同一件事幾次（5 分鐘內同一件合成一筆）
  function dayLogPlay(path, cost) {
    const td = todayStr();
    if (!state.daylog || typeof state.daylog !== 'object' || Array.isArray(state.daylog)) state.daylog = {};
    const L = state.daylog;
    const list = Array.isArray(L[td]) ? L[td] : (L[td] = []);
    const now = Date.now(), last = list[list.length - 1];
    cost = Math.max(0, Math.round(+cost || 0));
    if (last && last.k === 'play' && last.p === path && now - (last.t2 || last.t) < 5 * 60000) {
      last.n = (last.n || 1) + 1; last.s = (last.s || 0) + cost; last.t2 = now;
    } else list.push({ t: now, k: 'play', p: String(path || '').slice(0, 120), s: cost, n: 1 });
    if (list.length > 400) list.splice(0, list.length - 400);
    Object.keys(L).sort().slice(0, -3).forEach(k => { delete L[k]; });
  }
  function dayLogToday() {
    const L = state.daylog && state.daylog[todayStr()];
    return Array.isArray(L) ? L.slice().sort((x, y) => (x.t || 0) - (y.t || 0)) : [];
  }
  window.PuppyDayLog = { add: (path, s, add) => dayLogAdd(path, s, add), play: (path, cost) => dayLogPlay(path, cost), today: () => dayLogToday() };

  // v3.157.0：這次的獎勵是不是「學習」（打卡、心情、益智遊戲、對戰、遊樂場、老師發的都不算）→ 今天的連續學習轉盤才會掉下來
  function isLearn(subj, path) {
    if (['english', 'math', 'typing', 'computer', 'music', 'taigi'].includes(subj)) return true;
    return subj === 'puzzle' && /^(國語教室|數學教室|電腦教室|互動實驗室|實驗室)／/.test(String(path || ''));
  }
  // v3.157.0：心算、打字滿 3 顆星的課再認真做好，合計每天最多 REDO_CAP 顆（次數記在 mathc.days、typing.days 的 rs）
  const REDO_CAP = 2;
  window.PuppyRedo = { CAP: REDO_CAP, left: () => { const t = todayStr(), r = k => +((((state[k] || {}).days || {})[t] || {}).rs) || 0; return Math.max(0, REDO_CAP - r('mathc') - r('typing')); } };

  // path：今天紀錄要顯示的完整路徑（v3.52.0）；false＝呼叫的模組自己記過了
  function award(xp, stars, subjectKey, reasonText, path) {
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const favSubj = favSubjects(petRow);   // v3.47.1：可能有兩科
    let bonusXp = 0;
    let bonusNote = '';

    // v3.165.0：實驗室、國語教室的獎勵都是用「益智」記的，看路徑分開（試管三兄弟、書帽小子的拿手科目）
    const favKey = subjectKey === 'puzzle' ? (isZhPath(path) ? 'zh' : /^(互動實驗室|實驗室)／/.test(String(path || '')) ? 'lab' : subjectKey) : subjectKey;
    if (xp > 0 && favKey && favSubj.includes(favKey)) {
      bonusXp = Math.max(1, Math.round(xp * SPECIALTY_BONUS));
      bonusNote = `（${petRow[2]}拿手科目 +${bonusXp} XP、親密度 ×2！）`;
    }

    const totalXp = xp + bonusXp;
    const bondAdd = totalXp * (bonusXp > 0 ? 2 : 1);

    const lv0 = window.PuppyMe ? window.PuppyMe.level(state.xp_total) : 1;
    state.xp_total = (state.xp_total || 0) + totalXp;
    const lv1 = window.PuppyMe ? window.PuppyMe.level(state.xp_total) : 1, lvUp = lv1 > lv0 ? ` 🎓 你的學習等級升到 ${lv1} 級了！` : '';
    state.stars = (state.stars || 0) + stars;
    state.totals.stars_earned = (state.totals.stars_earned || 0) + Math.max(0, stars);
    ledgerAdd(stars, totalXp);
    if (stars > 0 && path !== false) dayLogAdd(path || dayLogPath(subjectKey, reasonText), stars, stars);
    if (stars > 0 && isZhPath(path)) zhDayCount();   // v3.165.0：書帽小子

    const bondRes = addBond(bondAdd, pid);

    const td = todayStr();
    if (!state.history[td]) state.history[td] = {};
    state.history[td].xp = (state.history[td].xp || 0) + totalXp;
    if (subjectKey) state.history[td][subjectKey] = (state.history[td][subjectKey] || 0) + 1;

    touchStreak();
    if (isLearn(subjectKey, path)) state.wheel.ld = td;
    checkNewUnlocks();
    saveState();

    if (!announceBond(bondRes, petRow[2], lvUp)) {
      petSay(`✨ ${reasonText}：獲得 +${totalXp} XP${stars > 0 ? `、+${stars}⭐` : ''} ${bonusNote}${lvUp}`, 'happy');
    }
    wheelSoon();
    if (totalXp > 0 && window.PuppyStory) { window.PuppyStory.onLearn(); updateTodayBadge(); }   // v3.43.0：今天學習後提醒看故事
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.13.0 🎡 連續學習轉盤（老師 11-25 決定，方式 A）
  //  昨天有學習、今天完成一項學習（只有打卡、玩遊戲不算，v3.157.0）→ 轉盤掉下來（一天一次）。
  //  獎勵固定：第 2 天 2⭐、之後每天 3⭐、每滿 7 天 5⭐（v3.157.0，原本最多 7⭐）；轉盤只決定狗狗的驚喜表演，每一格價值一樣。
  // ════════════════════════════════════════════════════════════════════
  function wheelDue() {
    const td = todayStr(), st = state.streak, w = state.wheel || {};
    return st.last === td && (st.n || 0) >= 2 && w.last !== td && w.ld === td;
  }
  // 正在練習、考試、看其他視窗時先不要打擾，等空下來再掉下來
  function wheelBusy() { return document.hidden || busyNow(); }
  function busyNow() {
    if (document.body.classList.contains('ty-exam') || document.body.classList.contains('ty-playing')) return true;
    if (window.PuppyTyping && window.PuppyTyping.isPlaying && window.PuppyTyping.isPlaying()) return true;
    if (window.PuppyMath && window.PuppyMath.isPlaying && window.PuppyMath.isPlaying()) return true;
    if (window.PuppyMandarin && window.PuppyMandarin.isPlaying()) return true;   // v3.95.0
    if (window.PuppyPuzzle && window.PuppyPuzzle.isPlaying && window.PuppyPuzzle.isPlaying()) return true;
    if ((currentQuiz || (window.PuppyLang && window.PuppyLang.isPlaying())) && activeTab === 'english') return true;
    if (window.PuppyLang && window.PuppyLang.isPlaying('art') && activeTab === 'art') return true;   // v3.184.1：綜合教室的閩南語闖關
    if (window.PuppySEL && window.PuppySEL.isOpen && window.PuppySEL.isOpen()) return true;
    if (window.PuppyDuel && window.PuppyDuel.isOpen()) return true;
    if (window.PuppyArcade && window.PuppyArcade.isOpen()) return true;   // v3.103.0
    if (window.PuppyStory && window.PuppyStory.isOpen()) return true;
    if (window.PuppyGift && window.PuppyGift.isOpen()) return true;
    if (window.PuppyClaw && window.PuppyClaw.isOpen()) return true;
    if (window.PuppyCurl && window.PuppyCurl.isOpen()) return true;   // v3.148.0
    if (window.PuppyStroke && window.PuppyStroke.isOpen()) return true;   // v3.149.0
    if (window.PuppyVisit && window.PuppyVisit.isOpen()) return true;   // v3.119.0
    if (window.PuppyGacha && window.PuppyGacha.isOpen()) return true;   // v3.99.0
    if (window.PuppyBug && window.PuppyBug.isOpen()) return true;   // v3.101.0
    if (window.PuppyQuiz && window.PuppyQuiz.isOpen()) return true;
    const bd = document.getElementById('modalBackdrop');
    if (bd && bd.classList.contains('open')) return true;
    return false;
  }
  let wheelTimer = 0;
  function wheelSoon(delay) {
    if (SELFTEST || !window.PuppyWheel || wheelTimer || !wheelDue()) return;
    wheelTimer = setTimeout(function tryShow() {
      wheelTimer = 0;
      if (!wheelDue() || window.PuppyWheel.isOpen()) return;
      if (wheelBusy()) { wheelTimer = setTimeout(tryShow, 2500); return; }
      const n = state.streak.n, td = todayStr();
      window.PuppyWheel.show(n, () => {
        state.wheel.last = td;
        state.wheel.spins = (state.wheel.spins || 0) + 1;
        award(0, window.PuppyWheel.starsFor(n), null, `🔥 連續學習 ${n} 天`, `連續學習轉盤（連續 ${n} 天）`);
      });
    }, delay == null ? 1800 : delay);
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.3.0 學習換陪玩：道具要用星星、才藝依親密度解鎖
  // ════════════════════════════════════════════════════════════════════
  let lastTrickAt = 0;
  let playTab = window.PuppyPetPlay ? 'pet' : 'food';

  const isVip = () => !!(state.vip && state.vip.on);   // 超級 VIP（老師展示用）：道具免費、不看飽不飽
  // 用掉一個道具（餵食或玩具）。回傳 true＝成功
  function useItem(kind) {
    if (petAway()) return awaySay();
    const it = ITEMS[kind];
    if (!it) return false;
    const [icon, name, cost, fullDelta, cat] = it;
    const full = tickFullness();
    if (cat === 'food' && full >= 95 && !isVip()) {
      petSay('😋 我現在好飽，吃不下了～晚一點再餵我吧！（星星幫你留著）', 'normal');
      return false;
    }
    if (cat === 'toy' && kind !== 'bath' && kind !== 'bury' && full < TIRED_BELOW && !isVip()) {
      petSay('🥺 肚子好餓，沒有力氣玩了…先餵我吃點東西好嗎？', 'normal');
      return false;
    }
    // v3.44.0：禮物盒抽到的免費道具先用
    const free = isVip() || !!(window.PuppyGift && window.PuppyGift.inv(kind) > 0);
    if (!free && (state.stars || 0) < cost) {
      petSay(`⭐ ${name}要 ${cost} 顆星星，你現在有 ${state.stars || 0} 顆。到外語教室過一關，或是自我打卡，就能賺到喔！`, 'normal');
      return false;
    }
    if (free) { if (!isVip()) window.PuppyGift.useFree(kind); } else state.stars -= cost;
    state.shop_log = (state.shop_log || []).slice(-40).concat([[todayStr(), free ? 'gift:' + kind : kind]]);
    state.totals.shop = (state.totals.shop || 0) + 1;
    dayLogPlay(`陪夥伴玩耍／${icon} ${name}${free ? '（免費道具）' : ''}`, free ? 0 : cost);
    addFullness(fullDelta);
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const res = addBond(2, pid);
    const lines = {
      can: '🥫 哇！是特級罐頭！謝謝你用努力換來的大餐！',
      bowl: '🥣 開飯囉！謝謝你用努力換來的飼料！',
      bone: '🦴 潔牙骨！我要慢慢啃～',
      bury: '🕳️ 嗅嗅…地上有寶藏的味道！看我把骨頭挖出來！',
      ball: '⚽ 汪！我去接皮球！也可以用手指抓球再丟出去喔！',
      yarn: '🧶 毛線球滾來滾去～好好玩！',
      frisbee: '🥏 飛盤來了！看我接住它！',
      fly: '🪰 咦？有隻嗡嗡叫的小蒼蠅！看我跳起來抓牠！',
      bath: '🛁 洗香香泡泡浴～洗完還會甩水喔！'
    };
    saveState();
    if (!announceBond(res, petRow[2])) petSay(`${lines[kind] || icon + ' 謝謝你！'}（${isVip() ? '👑 免費' : free ? `🎁 用了免費道具，還剩 ${window.PuppyGift.inv(kind)} 個` : `−${cost}⭐`}、親密度 +2）`, 'normal');
    const pi = window.PuppyInteractive;
    if (pi) {
      if (kind === 'can' || kind === 'bowl') pi.feedBowl(kind);
      else if (kind === 'bone') pi.throwToy('dental_bone');
      else if (kind === 'ball' || kind === 'yarn' || kind === 'frisbee') pi.throwToy(kind);
      else if (kind === 'bury') pi.buryBone();
      else if (kind === 'fly') pi.spawnFly();
      else if (kind === 'bath') pi.command('bath');
    }
    return true;
  }

  // 表演才藝。回傳 true＝有表演
  function doTrick(cmd) {
    if (petAway()) return awaySay();
    const row = TRICKS.find(t => t[0] === cmd);
    if (!row) return false;
    const need = row[3];
    const lv = maxBondLevel();
    if (lv < need) {
      const lack = Math.max(1, BOND_LV[need - 1] - maxBondPts());
      petSay(`🔒 「${row[2]}」要親密度 Lv${need} 才學得會（現在 Lv${lv}，還差 ${lack} 點）。一起學習，我就會越來越厲害！`, 'normal');
      return false;
    }
    const now = Date.now();
    if (now - lastTrickAt < TRICK_COOLDOWN_MS) return false;
    if (need >= 2 && isTired()) {
      petSay('🥺 肚子好餓，沒有力氣表演了…先餵我吃點東西好嗎？', 'normal');
      return false;
    }
    lastTrickAt = now;
    dayLogPlay(`陪夥伴玩耍／才藝表演：${row[2]}`, 0);
    if (need >= 2) addFullness(-TRICK_COST);
    petSay(row[4], 'normal');
    standeeAct(cmd === 'come' ? 'happy' : cmd);
    if (window.PuppyInteractive) window.PuppyInteractive.command(cmd);
    saveState();
    return true;
  }

  // 給 pet_engine.js 用：狗狗自己閒晃時只會做「已經學會」的才藝；餓了就懶洋洋
  window.PUPPY_TRICK_OK = cmd => trickOk(cmd);
  window.PUPPY_IS_TIRED = () => isTired();
  // 用手把地上的玩具丟出去：每丟一次消耗一點飽足度，丟滿 TOY_THROWS 次或餓了就收起來
  window.PUPPY_ON_TOY_THROW = toy => {
    if (isTired()) {
      petSay('🥺 我餓得跑不動了…玩具先收起來，餵我吃點東西再玩好嗎？', 'normal');
      return false;
    }
    toy.throws = (toy.throws || 0) + 1;
    if (toy.throws > TOY_THROWS) {
      petSay('🧺 這個玩具玩夠了，先收起來！想再玩可以到百寶箱再拿一個。', 'normal');
      return false;
    }
    addFullness(-1);
    return true;
  };

  // ── v3.70.0：3D 夥伴自己的才藝和點心（汪汪新、微笑酷卡；資料在 pet_quad.js）──
  const escapeHtml = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const OWN_FOOD_COST = 3;   // 專屬點心一份幾顆星星
  const OWN_ACT_COST = 1;    // 專屬才藝表演一次消耗的飽足度
  function ownModel() {
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const cf = C3D_PETS[pid];
    return cf && window.Puppy3D && window.Puppy3D.has(cf.model) ? cf.model : null;
  }
  function ownActs() { const m = ownModel(); return m ? window.Puppy3D.actsOf(m) : []; }
  function ownFoods() { const m = ownModel(); return m ? window.Puppy3D.foodsOf(m) : []; }
  window.PUPPY_OWN_ACTS = () => ownActs().map(a => a.id);
  window.PUPPY_ACT_DUR = cmd => {
    const m = ownModel();
    if (!m) return 3.5;
    if (cmd.startsWith('eat3d:')) return Math.max(3.5, window.Puppy3D.clipDur(m, 'eat') || 4.2);
    const a = window.Puppy3D.actsOf(m).find(x => x.id === cmd.slice(4));
    const d = a ? Math.max(...a.clips.map(c => window.Puppy3D.clipDur(m, c) || 0)) : 0;
    return Math.min(8, Math.max(3.2, d || 3.5));   // 一直重複的動作（拍手、害羞）至少做 3 秒多
  };
  function doOwnAct(id) {
    if (petAway()) return awaySay();
    const a = ownActs().find(x => x.id === id);
    if (!a) return false;
    const now = Date.now();
    if (now - lastTrickAt < TRICK_COOLDOWN_MS) return false;
    if (isTired()) { petSay('🥺 肚子好餓，沒有力氣表演了…先餵我吃點東西好嗎？', 'normal'); return false; }
    lastTrickAt = now;
    dayLogPlay(`陪夥伴玩耍／專屬才藝：${a.name}`, 0);
    addFullness(-OWN_ACT_COST);
    const lines = a.lines && a.lines.length ? a.lines : ['看我的！'];
    petSay(`${a.icon} ${lines[Math.floor(Math.random() * lines.length)]}`, 'happy');
    if (window.PuppyInteractive) window.PuppyInteractive.command('act:' + a.id);
    saveState();
    return true;
  }
  function useOwnFood(id) {
    if (petAway()) return awaySay();
    const m = ownModel();
    const f = ownFoods().find(x => x.id === id);
    if (!m || !f) return false;
    const full = tickFullness();
    if (full >= 95 && !isVip()) { petSay('😋 我現在好飽，吃不下了～晚一點再餵我吧！（星星幫你留著）', 'normal'); return false; }
    const foodCost = isVip() ? 0 : OWN_FOOD_COST;
    if ((state.stars || 0) < foodCost) {
      petSay(`⭐ ${f.name}要 ${OWN_FOOD_COST} 顆星星，你現在有 ${state.stars || 0} 顆。到外語教室過一關，或是自我打卡，就能賺到喔！`, 'normal');
      return false;
    }
    state.stars -= foodCost;
    state.shop_log = (state.shop_log || []).slice(-40).concat([[todayStr(), 'food3d:' + id]]);
    state.totals.shop = (state.totals.shop || 0) + 1;
    dayLogPlay(`陪夥伴玩耍／${f.emoji} ${f.name}`, foodCost);
    addFullness(Math.max(5, Math.min(45, f.satiety || 20)));
    const pid = state.pets.current;
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const liked = window.Puppy3D.likesOf(m).includes(id);
    const res = addBond(liked ? 3 : 2, pid);
    saveState();
    if (!announceBond(res, petRow[2])) petSay(`${f.emoji} ${liked ? `是我最愛的${f.name}！好開心！` : `${f.name}，好好吃！`}（${isVip() ? '👑 免費' : `−${OWN_FOOD_COST}⭐`}、親密度 +${liked ? 3 : 2}）`, liked ? 'happy' : 'normal');
    if (window.PuppyInteractive) window.PuppyInteractive.command('eat3d:' + id);
    return true;
  }

  function renderPlayground() {
    const box = document.getElementById('playgroundBody');
    if (!box) return;
    const lv = maxBondLevel();
    const stars = state.stars || 0;
    const learned = TRICKS.filter(t => t[3] <= lv).length;
    const open = state.settings.play_open !== false;
    const oActs = ownActs(), oFoods = ownFoods();
    const tabs = [['food', '🍖 餵食'], ['toy', '🎾 玩具'], ['trick', `🎓 才藝 ${learned}/${TRICKS.length}${oActs.length ? `＋${oActs.length}` : ''}`]];
    if (window.PuppySEL) tabs.push(['tease', '😜 惡作劇']);   // v3.12.0 SEL
    const pp = window.PuppyPetPlay;   // v3.15.0：🐾 寵物互動（電腦版同款，在 petplay.js）
    if (pp) { tabs.unshift(['pet', '🐾 互動']); try { pp.apply(); } catch (e) { /* 忽略 */ } }
    let grid = '';
    if (playTab === 'pet' && pp) {
      grid = pp.grid();
    } else if (playTab === 'tease' && window.PuppySEL) {
      grid = window.PuppySEL.TEASES.map(([k, icon, name]) => `<button class="chip-btn" data-tease="${k}">${icon} ${name}</button>`).join('') +
        '<button class="chip-btn chip-mood" data-mood="1">🌈 心情小站</button>';
    } else if (playTab === 'trick') {
      grid = TRICKS.map(([cmd, icon, name, need]) => need <= lv
        ? `<button class="chip-btn" data-trick="${cmd}">${icon} ${name}</button>`
        : `<button class="chip-btn chip-locked" data-trick="${cmd}" aria-label="${name}，親密度 Lv${need} 解鎖">🔒 ${name}<small>Lv${need}</small></button>`
      ).join('');
      // v3.70.0：這隻夥伴自己的才藝（不用等級）
      if (oActs.length) grid += `<div class="chip-sep">✨ 專屬才藝</div>` + oActs.map(a => `<button class="chip-btn chip-own" data-act="${escapeHtml(a.id)}">${escapeHtml(a.icon)} ${escapeHtml(a.name)}</button>`).join('');
    } else {
      grid = Object.keys(ITEMS).filter(k => ITEMS[k][4] === playTab).map(k => {
        const [icon, name, cost] = ITEMS[k];
        const fr = window.PuppyGift ? window.PuppyGift.inv(k) : 0;   // v3.44.0：禮物盒的免費道具
        return `<button class="chip-btn ${!fr && stars < cost ? 'chip-poor' : ''}" data-item="${k}">${icon} ${name}<small>${isVip() ? '👑 免費' : fr ? `🎁 免費×${fr}` : `⭐ ${cost}`}</small></button>`;
      }).join('');
      // v3.70.0：這隻夥伴的專屬點心（❤＝牠最愛吃的）
      if (playTab === 'food' && oFoods.length) {
        const likes = window.Puppy3D.likesOf(ownModel());
        grid += `<div class="chip-sep">✨ 專屬點心</div>` + oFoods.map(f => `<button class="chip-btn chip-own ${stars < OWN_FOOD_COST ? 'chip-poor' : ''}" data-food3d="${escapeHtml(f.id)}">${escapeHtml(f.emoji)} ${escapeHtml(f.name)}${likes.includes(f.id) ? ' ❤' : ''}<small>${isVip() ? '👑 免費' : `⭐ ${OWN_FOOD_COST}`}</small></button>`).join('');
      }
    }
    const nextTrick = TRICKS.find(t => t[3] > lv);
    const tip = playTab === 'pet' && pp ? pp.tip() : playTab === 'tease' ? '小小捉弄一下沒關係，但一直捉弄，夥伴會委屈、生氣喔。捉弄不會拿到星星，照顧心情才會。'
      : playTab === 'trick'
      ? (nextTrick ? `下一個才藝：Lv${nextTrick[3]} ${nextTrick[1]}${nextTrick[2]}（還差 ${Math.max(1, BOND_LV[nextTrick[3] - 1] - maxBondPts())} 點親密度）` : '全部才藝都學會了，太厲害了！')
      : (playTab === 'food' ? '用學習賺到的星星請夥伴吃東西。吃飽了才有力氣玩和表演。' : '買一次玩具可以用手指丟好幾次。直接摸頭、抓起來放開都免費。');
    box.innerHTML = `
      <button class="playground-toggle" id="btnPlayToggle" aria-expanded="${open}">
        <span>🎒 百寶箱 <small>⭐ ${stars}　💕 Lv${lv}</small></span><span>${open ? '▲ 收起' : '▼ 打開'}</span>
      </button>
      <div class="playground-inner" ${open ? '' : 'hidden'}>
        <div class="play-tabs">
          ${tabs.map(([k, t]) => `<button class="play-tab ${k === playTab ? 'active' : ''}" data-playtab="${k}">${t}</button>`).join('')}
        </div>
        <div class="chip-grid">${grid}</div>
        <div class="playground-tip">${tip}</div>
      </div>`;
  }

  function initPlayground() {
    const box = document.getElementById('playgroundBody');
    if (!box) return;
    if (state.settings.play_open === undefined && window.innerWidth <= 820) state.settings.play_open = false;
    box.addEventListener('click', ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.id === 'btnPlayToggle') {
        state.settings.play_open = state.settings.play_open === false;
        saveState();
        // 收起、打開後按鈕會換位置，狗狗剛好站在上面就請牠走開，才看得到字
        const q = box.getBoundingClientRect(), PI = window.PuppyInteractive;
        if (PI && PI.stepAside) PI.stepAside(q.left, q.right);
      } else if (btn.dataset.playtab) {
        playTab = btn.dataset.playtab;
        if (window.PuppyPetPlay) window.PuppyPetPlay.reset();
        renderPlayground();
      } else if (btn.dataset.pp && window.PuppyPetPlay) {
        if (window.PuppyPetPlay.click(btn.dataset.pp)) renderPlayground();
      } else if (btn.dataset.item) {
        useItem(btn.dataset.item);
      } else if (btn.dataset.trick) {
        doTrick(btn.dataset.trick);
      } else if (btn.dataset.act) {
        doOwnAct(btn.dataset.act);
      } else if (btn.dataset.food3d) {
        if (useOwnFood(btn.dataset.food3d)) renderPlayground();
      } else if (btn.dataset.tease && window.PuppySEL) {
        window.PuppySEL.tease(btn.dataset.tease);
      } else if (btn.dataset.mood && window.PuppySEL) {
        window.PuppySEL.station();
      }
    });
    renderPlayground();
  }

  // ── 寵物互動與記憶招呼 ──
  function petSay(msg, mood = 'normal') {
    const el = document.getElementById('petBubble');
    if (el) el.textContent = msg;
    petAnim.mood = mood;
    petAnim.bounce = 14;
    if (mood === 'happy') {
      standeeAct('happy');
      for (let i = 0; i < 4; i++) {
        petAnim.hearts.push({
          x: 75 + Math.random() * 70,
          y: 70 + Math.random() * 20,
          vy: 1.2 + Math.random(),
          alpha: 1
        });
      }
    }
    drawPetStage();
    if (window.PuppyInteractive) {
      window.PuppyInteractive.say(msg, mood, mood === 'sad' ? '#e5534b' : '#2fa86b');
    }
  }

  function greetWithMemory() {
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const yd = todayStr(-1);
    const td = todayStr();
    const yHist = state.history[yd];
    const tHist = state.history[td];

    if (yHist && (yHist.xp || 0) > 0) {
      const did = [];
      if (yHist.english) did.push('外語教室');
      if (yHist.homework) did.push('自我打卡');
      const didStr = did.length ? did.join('和') : `獲得了 ${yHist.xp} 經驗值`;
      petSay(`${petRow[1]} 嗨！我是${petRow[2]}，我記得你昨天完成了${didStr}，今天也一起加油吧！`, 'happy');
    } else if (tHist && (tHist.xp || 0) > 0) {
      petSay(`${petRow[1]} 今天已經累積了 ${tHist.xp} XP 囉！${petRow[2]}在旁邊陪你繼續闖關！`, 'normal');
    } else {
      petSay(`${petRow[1]} 歡迎回來！我是${petRow[2]}，今天想先挑戰英語單字，還是完成自我打卡呢？`, 'normal');
    }
  }

  // ── 繪製寵物 Canvas（含 8 種毛色、3D 角色與配件） ──
  function drawDogOnCanvas(ctx, cx, cy, r, pid, acc, mood, bounceY) {
    cy -= bounceY;
    if (pid.startsWith('dog:')) {
      const breed = pid.slice(4);
      const [coat, belly] = DOG_COAT[breed] || ['#e3893b', '#fffaf2'];
      // v3.15.1：品種特徵（和走動的狗狗 pet_engine.js 一樣）：垂耳、小耳、白臉、眉毛、白鼻樑
      const FLOP_EAR = { '米格魯': '#5b3a1e', '大麥町': '#2b2b2b', '巧克力拉布拉多': '#5a321a' };
      const earK = breed === '柴犬' ? 0.72 : 1;

      // 耳朵
      if (!FLOP_EAR[breed]) [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(cx + s * r * 0.75, cy - r * 0.25);
        ctx.lineTo(cx + s * r * (0.45 + 0.1 * earK), cy - r * (0.25 + 0.8 * earK));
        ctx.lineTo(cx + s * r * 0.15, cy - r * 0.55);
        ctx.closePath();
        ctx.fillStyle = coat;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#4a3b32';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + s * r * 0.62, cy - r * 0.38);
        ctx.lineTo(cx + s * r * (0.45 + 0.07 * earK), cy - r * (0.38 + 0.47 * earK));
        ctx.lineTo(cx + s * r * 0.28, cy - r * 0.55);
        ctx.closePath();
        ctx.fillStyle = '#f6c7b0';
        ctx.fill();
      });

      // 頭與臉頰
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.04, r * 0.82, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = coat;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#4a3b32';
      ctx.stroke();

      if (breed === '哈士奇') {   // 白色臉
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.12, r * 0.62, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#f7f7f7';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.14, cy - r * 0.62); ctx.lineTo(cx, cy - r * 0.18); ctx.lineTo(cx + r * 0.14, cy - r * 0.62);
        ctx.fillStyle = coat;
        ctx.fill();
      }
      if (breed === '米格魯') {   // 白鼻樑
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.2, r * 0.1, r * 0.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.28, r * 0.46, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();
      if (breed === '黑頭三色柯基') {   // 棕色眉毛
        [-1, 1].forEach(s => {
          ctx.beginPath();
          ctx.ellipse(cx + s * r * 0.3, cy - r * 0.24, r * 0.1, r * 0.06, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#c87228';
          ctx.fill();
        });
      }
      if (FLOP_EAR[breed]) {   // 垂下來的耳朵
        [-1, 1].forEach(s => {
          ctx.save();
          ctx.translate(cx + s * r * 0.78, cy + r * 0.02);
          ctx.rotate(s * 0.28);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.24, r * 0.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = FLOP_EAR[breed];
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#4a3b32';
          ctx.stroke();
          ctx.restore();
        });
      }

      // 大麥町斑點
      if (breed === '大麥町') {
        [[-0.48, -0.25, 0.1], [0.45, -0.3, 0.08], [0.56, 0.15, 0.07], [-0.58, 0.2, 0.07]].forEach(([dx, dy, rr]) => {
          ctx.beginPath();
          ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2);
          ctx.fillStyle = '#2b2b2b';
          ctx.fill();
        });
      }

      // 眼睛
      [-1, 1].forEach(s => {
        if (mood === 'happy') {
          ctx.beginPath();
          ctx.arc(cx + s * r * 0.3, cy - r * 0.04, r * 0.1, Math.PI, 0);
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#231610';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(cx + s * r * 0.3, cy - r * 0.04, r * 0.085, r * 0.1, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#231610';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + s * r * 0.28, cy - r * 0.07, r * 0.03, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      });

      // 鼻子與嘴巴
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.18, r * 0.12, r * 0.085, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#231610';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.26);
      ctx.lineTo(cx - r * 0.12, cy + r * 0.38);
      ctx.moveTo(cx, cy + r * 0.26);
      ctx.lineTo(cx + r * 0.12, cy + r * 0.38);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#231610';
      ctx.stroke();

      // 腮紅
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.ellipse(cx + s * r * 0.52, cy + r * 0.22, r * 0.11, r * 0.06, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffb3b3';
        ctx.fill();
      });

      // v3.22.0：裝飾（pet_wear.js，頭上／臉上／脖子）
      if (window.PuppyWear) {
        window.PuppyWear.draw(ctx, wearOf(acc), { hx: cx, top: cy - r * 0.6, u: r * 0.62, ex: cx, ey: cy - r * 0.04, gap: r * 0.6, nx: cx, ny: cy + r * 0.74, dir: 0 });
      }
    } else if (c3dReady(pid)) {
      // v3.47.0：QQ龍畫真的 3D（和走來走去的那一隻一樣），身高約 2.25 倍頭像半徑，腳踩在頭像圓圈底下
      // v3.50.0：虎斑喵、麻糬龍也一樣（融合造型）
      const look = c3dLook(pid);
      const info = window.Puppy3D.drawStatic(ctx, C3D_PETS[pid].model, {
        cx, bottom: cy + r * 1.12, height: r * 2.25, expr: mood === 'happy' ? 'happy' : 'normal',
        pose: mood === 'happy' ? 'happy' : '', variant: look.variant, outfits: look.outfits,
        t: performance.now() / 1000, lineScale: Math.max(0.6, r / 60)
      });
      if (info && window.PuppyWear) window.PuppyWear.draw(ctx, qqWear2D(wearOf(acc), look.outfits), info.anchor);
    } else if (pid === 'standee' && window.PuppyStandee && window.PuppyStandee.draw(ctx, cx, cy + r * 1.12, r * 2.25, 0, wearOf(acc))) {
      // v3.53.0：🖼 我的立牌；v3.114.0：學生自己選的造型，圓圈裡是自己的照片或笑臉（上面那一行就畫好了）
    } else {
      const petRow = PETS.find(p => p[0] === pid) || PETS[0];
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = '#fdf3e7';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#f0d9c4';
      ctx.stroke();
      ctx.font = `${Math.round(r * 1.05)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "PuppyEmoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(petRow[1], cx, cy + 4);
      if (window.PuppyWear) {   // v3.22.0：小熊、小藍龍、立牌也能戴
        window.PuppyWear.draw(ctx, wearOf(acc), { hx: cx, top: cy - r * 0.62, u: r * 0.6, ex: cx, ey: cy - r * 0.08, gap: r * 0.5, nx: cx, ny: cy + r * 0.72, dir: 0 });
      }
    }
  }

  // v3.22.0：drawDogOnCanvas 的 acc 可以是舊的一個代號，或衣櫃 { head, face, neck }
  function wearOf(acc) {
    if (acc && typeof acc === 'object') return acc;
    const r = window.PuppyWear && window.PuppyWear.BY_ID[acc];
    const w = { head: 'none', face: 'none', neck: 'none' };
    if (r) w[r[3]] = r[0];
    return w;
  }
  function curWear() {
    return window.PuppyWear ? window.PuppyWear.worn(state.pets) : wearOf(state.pets.acc);
  }

  // ── v3.47.0：🐲 QQ龍的顏色與造型（v3.50.0 起虎斑喵、麻糬龍共用同一套）──
  // 存檔：pets.qq／pets.tiger／pets.mochi = { color: 顏色名稱, wear: { 位置: 造型代號 } }（位置：head_top、face、body、back、hand_l、hand_r）
  function normalizeC3D(pets) {
    Object.values(C3D_PETS).forEach(cf => {
      const v = pets[cf.save];
      const q = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      if (!cf.colors.some(c => c[0] === q.color)) q.color = cf.colors[0][0];
      if (!q.wear || typeof q.wear !== 'object' || Array.isArray(q.wear)) q.wear = {};
      Object.keys(q.wear).forEach(k => { if (typeof q.wear[k] !== 'string' || !(q.wear[k] in cf.outfitLv)) delete q.wear[k]; });
      pets[cf.save] = q;
    });
  }
  function normalizeQQ(pets) { normalizeC3D(pets); }
  function c3dLevel(pid) {
    return bondLevel(parseInt((state.pets.bond || {})[pid], 10) || 0);
  }
  function c3dColorOk(pid, name) {
    const cf = C3D_PETS[pid];
    const c = cf && cf.colors.find(x => x[0] === name);
    return !!c && (c3dLevel(pid) >= c[1] || !!state.vip);
  }
  function c3dOutfitOk(pid, id) {
    const cf = C3D_PETS[pid];
    return !!cf && id in cf.outfitLv && (c3dLevel(pid) >= cf.outfitLv[id] || !!state.vip);
  }
  // 畫的時候用：只穿已經解鎖的（萬一等級資料被同步改掉，也不會穿著沒解鎖的）
  function c3dLook(pid) {
    const cf = C3D_PETS[pid];
    if (!cf) return { variant: '', outfits: {} };
    if (!state.pets[cf.save]) normalizeC3D(state.pets);
    const q = state.pets[cf.save];
    const outfits = {};
    Object.entries(q.wear || {}).forEach(([slot, id]) => { if (c3dOutfitOk(pid, id)) outfits[slot] = id; });
    return { variant: c3dColorOk(pid, q.color) ? q.color : cf.colors[0][0], outfits };
  }
  function c3dReady(pid) {
    const cf = C3D_PETS[pid];
    return !!(cf && window.Puppy3D && window.Puppy3D.has(cf.model));
  }
  const qqLevel = () => c3dLevel(QQ_PID);
  const qqLook = () => c3dLook(QQ_PID);
  // 3D 造型已經戴了頭頂／臉上的東西，狗狗衣櫃的 2D 帽子、眼鏡就先不畫（才不會疊在一起）
  function qqWear2D(w, outfits) {
    const o = Object.assign({ head: 'none', face: 'none', neck: 'none' }, w || {});
    if (outfits && outfits.head_top) o.head = 'none';
    if (outfits && outfits.face) o.face = 'none';
    return o;
  }
  window.PUPPY_QQ = { pid: QQ_PID, model: QQ_MODEL, look: () => qqLook(), wear2D: qqWear2D };
  // v3.50.0：走來走去的寵物（pet_engine.js）用：哪幾隻是 3D、用哪個角色檔、現在的顏色和造型
  window.PUPPY_3D = {
    modelOf: pid => (c3dReady(pid) ? C3D_PETS[pid].model : null),
    look: pid => c3dLook(pid),
    wear2D: qqWear2D
  };

  // 狗狗的小畫布照螢幕的細緻度畫（iPad 一格＝2×2 個點），不然邊緣會一格一格、模糊。
  // 畫的時候座標還是用原本的大小；回傳 { c, w, h }（w、h＝原本的大小），畫面已經清空
  function sharpCanvas(cv) {
    if (!cv.dataset.w) { cv.dataset.w = cv.width; cv.dataset.h = cv.height; }
    const w = +cv.dataset.w, h = +cv.dataset.h;
    const k = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const pw = Math.round(w * k), ph = Math.round(h * k);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const c = cv.getContext('2d');
    c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }

  function drawPetStage() {
    const cv = document.getElementById('petCanvas');
    if (!cv) return;
    const ctx = sharpCanvas(cv).c;

    // 柔和底圈
    ctx.beginPath();
    ctx.arc(110, 105, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5e8';
    ctx.fill();

    const pid = state.pets.current || 'dog:威爾斯柯基';
    // v3.116.0：🖼 我的立牌：表演才藝、被摸、吃東西時，左邊這一隻也跟著動
    const act = pid === 'standee' && window.PuppyStandee ? petAnim.act : null;
    const fat = window.PuppyPetPlay ? window.PuppyPetPlay.fat() : 1;   // v3.144.0：胖瘦
    ctx.save();
    ctx.translate(110, 0); ctx.scale(fat, 1); ctx.translate(-110, 0);
    let moved = null;
    if (act) {
      const now = performance.now(), t = (now - act.t0) / 1000;
      petAnim.mover = petAnim.mover || new window.PuppyStandee.Mover();
      const st = t < act.dur ? act.st : 'idle';
      moved = petAnim.mover.draw(ctx, { state: st, state_t: st === 'idle' ? t - act.dur : t, dur: act.dur, dir: 1, x: 110, y: 175 }, (now - (act.last || now)) / 1000, { S: 1, height: 135, wear: curWear() });
      act.last = now;
    }
    if (!moved) drawDogOnCanvas(ctx, 110, 108, 60, pid, curWear(), petAnim.mood, petAnim.bounce);
    ctx.restore();

    // 飄動愛心
    petAnim.hearts.forEach(h => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, h.alpha);
      ctx.font = '20px sans-serif';
      ctx.fillText('❤️', h.x, h.y);
      ctx.restore();
    });
  }

  setInterval(() => {
    let dirty = false;
    if (petAnim.bounce > 0) {
      petAnim.bounce = Math.max(0, petAnim.bounce - 2);
      dirty = true;
    }
    if (petAnim.hearts.length > 0) {
      petAnim.hearts.forEach(h => {
        h.y -= h.vy;
        h.alpha -= 0.06;
      });
      petAnim.hearts = petAnim.hearts.filter(h => h.alpha > 0);
      dirty = true;
    }
    if (petAnim.act) {   // 表演完再留半秒，手腳慢慢放回原位
      if ((performance.now() - petAnim.act.t0) / 1000 > petAnim.act.dur + 0.5) petAnim.act = null;
      dirty = true;
    }
    if (dirty) drawPetStage();
  }, 50);
  // v3.116.0：讓左邊的立牌做一個動作（其他夥伴不受影響）
  function standeeAct(st) {
    if (state.pets.current !== 'standee') return;
    petAnim.act = { st, t0: performance.now(), dur: st === 'roll' ? 1.5 : 3.6 };
  }

  // v3.122.0：🐾 寵物去同學家作客的時候：左邊變灰、不能摸也不能餵，走來走去的那一隻先不見；時間到自動恢復（visit.js 算時間）
  function petAway() { return window.PuppyVisit && window.PuppyVisit.awayLeft ? window.PuppyVisit.awayLeft() : 0; }
  function awaySay() { const n = petAway(); petSay(`🐾 牠去朋友家玩了，再 ${n} 秒就回來！`); return false; }
  let wasAway = false;
  // 作客畫面關著的時候回家：紀念品寫在左邊，拿到代幣就問要不要去玩（v3.123.0）
  function showGift(g) {
    const note = document.getElementById('petAway'), row = PETS.find(p => p[0] === state.pets.current) || PETS[0];
    window.PuppyVisit.css();
    note.innerHTML = `<div class="vz" style="background:none;box-shadow:none;border-radius:0">${window.PuppyVisit.giftHtml(row[2], g, isVip())}${g.kind === 'claw' ? '' : '<div class="vz-row"><button type="button" class="vz-b soft" data-v="keep">知道了</button></div>'}</div>`;
    note.hidden = false;
    note.onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; note.hidden = true; note.innerHTML = ''; note.onclick = null; if (b.dataset.v === 'claw') window.PuppyClaw.open(); };
    petSay(`🎁 我回來了！帶了${g.n ? ' ' : ''}${g.text}給你！`, 'happy');
  }
  function syncAway() {
    const n = petAway(), on = n > 0, note = document.getElementById('petAway'), g = !on && window.PuppyVisit && window.PuppyVisit.settle ? window.PuppyVisit.settle() : null;
    if (on) note.innerHTML = `<b>去朋友家玩了</b><span>再 ${n >= 60 ? Math.floor(n / 60) + ' 分 ' + n % 60 : n} 秒回家</span>`;
    if (on === wasAway) { if (g) showGift(g); return; }
    wasAway = on;
    note.hidden = true; if (on) note.hidden = false;
    document.body.classList.toggle('pet-away', on);
    document.querySelectorAll('#petCanvasWrap, .pet-actions, .pet-playground-box').forEach(e => { e.inert = on; });
    petSay(on ? '🐾 我去朋友家玩，等一下就回來！' : '🐾 我回來了！', on ? 'normal' : 'happy');
    if (g) showGift(g);
  }
  setInterval(syncAway, 500);

  // ── 更新頂部與側欄 ──

  function updateTopBar() {
    document.getElementById('topStreak').textContent = (state.streak && state.streak.n) || 0;
    document.getElementById('topStars').textContent = state.stars || 0;
    document.getElementById('topXp').textContent = state.xp_total || 0;
    if (window.PuppyMe) window.PuppyMe.paint();   // v3.135.0：左上角的學習等級
    if (window.PuppyGrow) window.PuppyGrow.paint();   // v3.136.0：背景、森林、名牌（沒有變就不重畫）
    const gs = document.getElementById('gradeSelect');
    if (gs && gs.value !== state.grade) gs.value = state.grade;
    updateTodayBadge();
  }
  // v3.23.0：底部「🌟 今天」按鈕上的小紅點（今天要複習幾題）
  function updateTodayBadge() {
    try {
      const b = document.getElementById('todayBadge');
      if (!b || !window.PuppyToday) return;
      const n = window.PuppyToday.badgeCount();
      b.textContent = n > 99 ? '99+' : String(n);
      b.hidden = !n;
    } catch (e) { /* 忽略 */ }
  }
  // v3.23.0：英語今天要複習幾個字（和 startReviewSession 挑字的規則一樣）
  function engReviewInfo() {
    const td = todayStr(), words = (state.eng && state.eng.words) || {};
    const mistakes = (state.eng.mistakes || []).length;
    const mset = new Set(state.eng.mistakes || []);
    const due = Object.keys(words).filter(k => (words[k].b || 0) >= 1 && (words[k].d || '') <= td && !mset.has(parseInt(k, 10))).length;
    return { due, mistakes };
  }

  // v3.144.4：窄畫面的寵物卡片收合（寬畫面看不到這顆按鈕，也不受影響）。換分頁就收起來，才看得到那一頁的內容
  function foldPet(open) {
    const box = document.querySelector('.pet-stage'), b = document.getElementById('btnPetFold');
    if (!box || !b) return;
    box.classList.toggle('pet-open', open);
    b.setAttribute('aria-expanded', String(open));
    document.getElementById('petFoldAct').textContent = open ? '▲ 收起' : '▼ 打開';
  }

  function updatePetSidebar() {
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const pts = (state.pets.bond && state.pets.bond[pid]) || 0;
    const bp = bondProgress(pts);
    const subj = subjLabel(petRow, ['⏱', '專注讀書']);

    document.getElementById('petNameLabel').textContent = `${petRow[1]} ${petRow[2]}`;
    document.getElementById('petFoldName').textContent = `${petRow[1]} ${petRow[2]}　💕\u00a0Lv${bp.lv}　🍖\u00a0${Math.round(tickFullness())}%`;
    document.getElementById('petSubLabel').textContent = `💕 親密度 Lv${bp.lv} ｜ 拿手：${subj[0]} ${subj[1]}（+25% XP）`;
    document.getElementById('bondMeterText').textContent = bp.lv >= 10 ? `Lv10 滿級 (${pts})` : `${pts} / ${bp.need}`;
    document.getElementById('bondBarFill').style.width = `${Math.max(6, Math.round(bp.frac * 100))}%`;

    const full = Math.round(tickFullness());
    document.getElementById('hungerMeterText').textContent = full < TIRED_BELOW ? `${full}%　肚子餓了` : `${full}%`;
    document.getElementById('hungerBarFill').style.width = `${full}%`;
    drawPetStage();
  }

  // ════════════════════════════════════════════════════════════════════
  //  分頁 1：🦉 英語單字闖關
  // ════════════════════════════════════════════════════════════════════
  // 答題時夥伴自動坐到右下角，答完再回來走動（學生自己按過「角落守候」就照學生的選擇）
  let userPeek = false;
  let autoPeek = false;
  function syncFocusMode() {
    const pi = window.PuppyInteractive;
    if (!pi || !pi.setPeek) return;
    const want = ((!!currentQuiz || (!!window.PuppyLang && window.PuppyLang.isPlaying())) && activeTab === 'english') || (activeTab === 'art' && !!window.PuppyLang && window.PuppyLang.isPlaying('art')) ||
      (activeTab === 'typing' && !!window.PuppyTyping && window.PuppyTyping.isPlaying()) ||
      (activeTab === 'math' && !!window.PuppyMath && window.PuppyMath.isPlaying()) ||
      (activeTab === 'puzzle' && !!window.PuppyPuzzle && window.PuppyPuzzle.isPlaying());
    if (want && !userPeek && !autoPeek) {
      pi.setPeek(true);
      autoPeek = true;
    } else if (!want && autoPeek) {
      pi.setPeek(false);
      autoPeek = false;
    }
    const peekBtn = document.getElementById('btnTogglePeek');
    if (peekBtn) peekBtn.textContent = (userPeek || autoPeek) ? '👁 角落守候中' : '👁 自由走動中';
  }

  // v3.65.0（老師 12-17：「學習不限制，但答對七成以上才給獎勵」「關卡順序可以打開，不強迫學生從最簡單的來學」）
  //   每一關有沒有過記在 eng.done[路線][第幾關]＝1；eng.prog[路線]＝從頭連續過了幾關（和桌面版、舊存檔相容）
  const ENG_PASS = 7, ENG_PAGE = 8;
  let engPage = { track: '', p: 0 };
  const engPassed = (right, total) => total > 0 && right * 10 >= total * ENG_PASS;
  function engDone(track, g) { return g < ((state.eng.prog || {})[track] || 0) || !!(((state.eng.done || {})[track] || {})[g]); }
  function engFirstTodo(track) { let g = (state.eng.prog || {})[track] || 0; while (engDone(track, g)) g++; return g; }
  function engMarkDone(track, g) {
    if (!state.eng.done || typeof state.eng.done !== 'object' || Array.isArray(state.eng.done)) state.eng.done = {};
    if (!state.eng.done[track] || typeof state.eng.done[track] !== 'object') state.eng.done[track] = {};
    state.eng.done[track][g] = 1;
    state.eng.prog[track] = engFirstTodo(track);
  }

  function renderEnglishTab() {
    const wrap = document.getElementById('tab-english');
    syncFocusMode();
    if (currentQuiz) {
      if (window.PuppyLang) window.PuppyLang.setView('words');
      renderQuizView(wrap);
      return;
    }
    if (window.PuppyLang && window.PuppyLang.view() !== 'words') { window.PuppyLang.show(); return; }   // v3.171.0：🌍 外語教室大廳（lang.js）
    renderWords(wrap);
  }
  // 學完國小入門的學生，從這一單元開始都是沒學過的字（jh1 前 39 個單元和入門的 300 字重複；順序不能改，會對不上舊紀錄）
  const JH1_NEW = 39;
  const kidAllDone = () => { const n = Math.ceil(((vocabDB && vocabDB.tracks.kid) || []).length / 10) * 3; for (let g = 0; g < n; g++) if (!engDone('kid', g)) return false; return n > 0; };
  function goJh1New() { state.eng.track = 'jh1'; engPage = { track: 'jh1', p: Math.floor(JH1_NEW / ENG_PAGE) }; saveState(); renderEnglishTab(); const c = document.querySelector(`#tab-english [data-u="${JH1_NEW}"]`); if (c) { c.style.cssText = 'border-color:var(--orange);box-shadow:0 0 0 4px #ffd9a8;scroll-margin:120px;'; try { c.scrollIntoView({ block: 'center' }); } catch (e) { /* 忽略 */ } } }
  function renderWords(wrap) {
    const curTrack = state.eng.track || 'kid';
    const wordIds = (vocabDB && vocabDB.tracks[curTrack]) || [];
    const totalUnits = Math.max(1, Math.ceil(wordIds.length / 10));
    const firstTodo = engFirstTodo(curTrack);
    const pages = Math.ceil(totalUnits / ENG_PAGE);
    if (engPage.track !== curTrack) engPage = { track: curTrack, p: Math.floor(Math.min(totalUnits - 1, Math.floor(firstTodo / 3)) / ENG_PAGE) };
    const pg = Math.max(0, Math.min(pages - 1, engPage.p));
    const showStart = pg * ENG_PAGE;
    const showEnd = Math.min(totalUnits, showStart + ENG_PAGE);

    let html = `${window.PuppyClaw ? window.PuppyClaw.bannerHtml(true) : ''}
      <div class="card-box">
        <div class="section-title">
          <span>🦉 英語單字闖關</span>
          <div style="display:flex;gap:8px;">
            ${window.PuppyLang ? '<button class="btn btn-soft" id="btnLangHome" style="min-height:38px;padding:6px 12px;font-size:0.9rem;">◀ 外語教室</button>' : ''}
            <button class="btn btn-soft" id="btnReviewMistakes" style="min-height:38px;padding:6px 12px;font-size:0.9rem;">
              💪 錯題複習 (${(state.eng.mistakes || []).length})
            </button>
          </div>
        </div>
        <p class="section-sub"><b>每一課都可以直接學，想從哪裡開始都行。</b>每單元 10 個單字分 3 關（新字 5 個 → 新字 5 個 → 總複習）。<b>答對 ${ENG_PASS} 成以上</b>才有星星、經驗值和夾娃娃機，用猜的拿不到喔！</p>
        <div class="track-pills">
          ${TRACKS.map(([tid, icon, name]) => `
            <button class="track-pill ${tid === curTrack ? 'active' : ''}" data-track="${tid}">
              ${icon} ${name}
            </button>
          `).join('')}
        </div>
        ${curTrack === 'kid' && kidAllDone() ? '<div class="card-box" style="background:#fff6dc;text-align:center;line-height:1.7;margin:10px 0;"><b style="font-size:1.15rem;">🎉 你學完國小入門 300 字了！</b><br>下一站是「國小進階」，第 40 單元開始都是新單字。<br><button class="btn btn-orange" data-jhnew style="margin-top:8px;">🚀 去國小進階第 40 單元</button></div>' : curTrack === 'jh1' ? '<div class="section-sub" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff6dc;border-radius:14px;padding:8px 12px;"><span style="flex:1;min-width:200px;">學完「國小入門」的同學，從<b>第 40 單元</b>開始都是新單字。</span><button class="btn btn-soft" data-jhnew>🚀 直接去第 40 單元</button></div>' : ''}

        ${pages > 1 ? `<div class="eng-pages">
          <button class="btn btn-soft" data-engpage="${pg - 1}" ${pg ? '' : 'disabled'}>◀ 前面</button>
          <select id="engPageSel" aria-label="選單元">${Array.from({ length: pages }, (_, i) => `<option value="${i}" ${i === pg ? 'selected' : ''}>第 ${i * ENG_PAGE + 1}～${Math.min(totalUnits, (i + 1) * ENG_PAGE)} 單元</option>`).join('')}</select>
          <button class="btn btn-soft" data-engpage="${pg + 1}" ${pg < pages - 1 ? '' : 'disabled'}>後面 ▶</button>
        </div>` : ''}
        <div class="unit-grid">
    `;

    for (let u = showStart; u < showEnd; u++) {
      const uids = wordIds.slice(u * 10, u * 10 + 10);
      const sampleWords = uids.slice(0, 4).map(id => vocabDB.byid[id] ? vocabDB.byid[id].w.split('/')[0] : '').join(', ');
      html += `
        <div class="unit-card" data-u="${u}">
          <div style="font-weight:800;font-size:1.05rem;">第 ${u + 1} 單元</div>
          <div style="font-size:0.86rem;color:var(--muted);margin-top:2px;">${sampleWords}...</div>
          <div class="lesson-btns">
            ${[0, 1, 2].map(l => {
              const gIdx = u * 3 + l;
              const isDone = engDone(curTrack, gIdx);
              const isCur = gIdx === firstTodo;
              const label = l < 2 ? `第 ${l + 1} 課` : '總複習';
              return `
                <button class="lesson-btn ${isDone ? 'done' : ''} ${isCur ? 'current' : ''}"
                        data-unit="${u}" data-lesson="${l}">
                  ${isDone ? '✓ ' : ''}${label}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    html += `
        </div>
      </div>
    `;

    wrap.innerHTML = html;

    wrap.querySelectorAll('.track-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.eng.track = btn.dataset.track;
        saveState();
        renderEnglishTab();
      });
    });

    wrap.querySelectorAll('[data-engpage]').forEach(b => b.addEventListener('click', () => { engPage.p = +b.dataset.engpage; renderEnglishTab(); }));
    const pgSel = document.getElementById('engPageSel');
    if (pgSel) pgSel.addEventListener('change', () => { engPage.p = +pgSel.value; renderEnglishTab(); });

    wrap.querySelectorAll('.lesson-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        startLesson(curTrack, parseInt(btn.dataset.unit, 10), parseInt(btn.dataset.lesson, 10));
      });
    });

    wrap.querySelectorAll('[data-jhnew]').forEach(b => b.addEventListener('click', goJh1New));
    const lgBtn = document.getElementById('btnLangHome');
    if (lgBtn) lgBtn.addEventListener('click', () => window.PuppyLang.home());
    const revBtn = document.getElementById('btnReviewMistakes');
    if (revBtn) {
      revBtn.addEventListener('click', () => startReviewSession());
    }
  }

  // v3.52.0：今天紀錄用的英語關卡路徑，例如「英語學習／國小入門／第 3 單元／第 2 課」
  function engLessonPath(qz) {
    const tr = TRACKS.find(r => r[0] === qz.track);
    return `英語學習／${tr ? tr[2] : qz.track}／第 ${qz.unitIdx + 1} 單元／${qz.lessonIdx < 2 ? `第 ${qz.lessonIdx + 1} 課` : '總複習'}`;
  }

  // v3.64.2（老師 12-17：「英語的學習不應該是沒有任何限制嗎？為何需要愛心才能學習？」）：
  //   拿掉愛心。答錯不扣東西、不會被擋，想學多少就學多少；答錯的字照樣進錯題複習。舊存檔的 eng.hearts 留著不用。
  function startLesson(track, unitIdx, lessonIdx) {
    const allIds = vocabDB.tracks[track] || [];
    const unitIds = allIds.slice(unitIdx * 10, unitIdx * 10 + 10);
    const targetIds = lessonIdx === 0 ? unitIds.slice(0, 5)
                    : lessonIdx === 1 ? unitIds.slice(5, 10)
                    : unitIds;

    const words = targetIds.map(id => vocabDB.byid[id]).filter(Boolean);
    if (!words.length) return;

    const questions = buildQuestions(words, allIds);
    currentQuiz = {
      mode: 'lesson',
      track,
      unitIdx,
      lessonIdx,
      questions,
      idx: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      answered: false
    };
    petSay(`🦉 開始第 ${unitIdx + 1} 單元第 ${lessonIdx + 1} 關！我在旁邊幫你加油！`, 'happy');
    renderEnglishTab();
  }

  function startReviewSession() {
    const allIds = vocabDB.tracks[state.eng.track || 'kid'] || [];
    let poolIds = (state.eng.mistakes || []).slice(0, 6);
    const tdR = todayStr();
    const dueIds = Object.keys(state.eng.words)
      .filter(k => (state.eng.words[k].b || 0) >= 1 && (state.eng.words[k].d || '') <= tdR)
      .sort((x, y) => (state.eng.words[x].b || 0) - (state.eng.words[y].b || 0))
      .map(k => parseInt(k, 10));
    dueIds.forEach(id => { if (poolIds.length < 8 && !poolIds.includes(id)) poolIds.push(id); });
    if (poolIds.length < 5) {
      const extra = allIds.slice(0, 20).filter(id => !poolIds.includes(id));
      while (poolIds.length < 5 && extra.length) {
        const pick = extra.splice(Math.floor(Math.random() * extra.length), 1)[0];
        poolIds.push(pick);
      }
    }
    const words = poolIds.map(id => vocabDB.byid[id]).filter(Boolean);
    const questions = buildQuestions(words, allIds, true);
    currentQuiz = {
      mode: 'review',
      track: state.eng.track || 'kid',
      questions,
      idx: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      answered: false
    };
    petSay('💪 複習時間！把答錯過的字再練一次，記得更牢！', 'happy');
    renderEnglishTab();
  }

  function shortGloss(w) {
    return (w.z || '').split('；').slice(0, 2).join('；');
  }

  // v3.116.1：錯誤選項要避開意思相同或相近的字，不然會有兩個答案都說得通（例如 look 和 watch 都是「看；注意」）。
  // 中文解釋有重疊的由 meaningClash 自動避開；中文寫法不同、意思卻相近的，列在 NEAR_WORDS（同一行的字不會一起出現）。
  const NEAR_WORDS = [
    'home house family', 'little few small', 'see look watch', 'difficult hard problem', 'idea plan mind', 'mind head heart',
    'start begin open first', 'road street way course line', 'place space area land ground', 'group team class club party',
    'man person people boy guy human', 'woman girl wife lady', 'child son boy girl baby kid daughter', 'money cost price deal',
    'strong hard', 'keep save stay hold leave', 'stop end rest break finish close', 'nice good fine great best', 'report news word',
    'job work act action', 'study learn read', 'word language name number', 'hope wish want need', 'change turn become',
    'season time moment hour', 'say tell talk speak', 'pick take choice', 'send give bring', 'video movie film', 'game play fun',
    'father mother parent', 'different other', 'happy fun glad', 'last past', 'top high', 'life live born', 'know understand learn',
    'thing matter', 'important main serious', 'help assist aid', 'city town', 'answer reply', 'world earth globe', 'beautiful pretty', 'sick ill'
  ].map(r => new Set(r.split(' ')));

  function meaningClash(a, b) {
    const ha = a.w.split('/')[0].toLowerCase(), hb = b.w.split('/')[0].toLowerCase();
    if (ha === hb || NEAR_WORDS.some(g => g.has(ha) && g.has(hb))) return true;
    const parts = w => (w.z || '').split(/[；，,、（）()]/).map(x => x.trim().replace(/^[使被]/, '').replace(/[的地著]$/, '')).filter(Boolean);
    const pb = parts(b);
    return parts(a).some(x => pb.some(y => x.includes(y) || y.includes(x)));
  }

  function pickDistractors(targetWord, allIds, count = 3) {
    const out = [];
    const pool = allIds.slice(0, 120).map(id => vocabDB.byid[id]).filter(w => w && w.id !== targetWord.id && !meaningClash(targetWord, w));
    while (out.length < count && pool.length > 0) {
      const w = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (!out.some(o => shortGloss(o) === shortGloss(w))) out.push(w);
    }
    return out;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildQuestions(words, allIds, isReview = false) {
    const qs = [];
    if (!isReview) {
      words.slice(0, 5).forEach(w => {
        qs.push({ type: 'intro', word: w });
      });
    }
    words.forEach((w, i) => {
      const dist = pickDistractors(w, allIds, 3);
      // 1. 看英選中
      qs.push({
        type: 'en2zh',
        word: w,
        options: shuffle([w, ...dist]).map(x => ({ id: x.id, label: shortGloss(x), ok: x.id === w.id }))
      });
      // 2. 看中選英 或 聽音選字
      if (i % 2 === 0) {
        qs.push({
          type: 'zh2en',
          word: w,
          options: shuffle([w, ...dist]).map(x => ({ id: x.id, label: x.w.split('/')[0], ok: x.id === w.id }))
        });
      } else {
        qs.push({
          type: 'listen',
          word: w,
          options: shuffle([w, ...dist]).map(x => ({ id: x.id, label: `${x.w.split('/')[0]}（${shortGloss(x)}）`, ok: x.id === w.id }))
        });
      }
      // 3. 拼字積木（適合平板手指點選）
      const clean = (w.s || w.w.split('/')[0]).replace(/[^a-zA-Z]/g, '').toLowerCase();
      if (clean.length >= 3 && clean.length <= 9) {
        qs.push({
          type: 'tiles',
          word: w,
          target: clean,
          tiles: shuffle(clean.split('').map((ch, idx) => ({ idx, ch, used: false }))),
          picked: []
        });
      }
    });
    return qs;
  }

  function renderQuizView(wrap) {
    const q = currentQuiz.questions[currentQuiz.idx];
    const pct = Math.round(((currentQuiz.idx) / currentQuiz.questions.length) * 100);
    const w = q.word;
    const headWord = w.w.split('/')[0];
    // v3.108.0：🐞 回報問題時帶入的位置（bug_report.js）
    const trk = (TRACKS.find(t => t[0] === currentQuiz.track) || [])[2] || '';
    const bugAt = `${trk} ${currentQuiz.mode === 'review' ? '錯題複習' : `第 ${currentQuiz.unitIdx + 1} 單元${currentQuiz.lessonIdx < 2 ? `第 ${currentQuiz.lessonIdx + 1} 課` : '總複習'}`} 第 ${currentQuiz.idx + 1} 題（${headWord}・${q.type}）`.replace(/"/g, '&quot;');

    let bodyHtml = '';
    if (q.type === 'intro') {
      bodyHtml = `
        <div style="text-align:center;padding:12px 0;">
          <div style="color:var(--green-d);font-weight:800;">✨ 認識新單字</div>
          <div style="font-size:2.2rem;font-weight:900;margin:8px 0;">${headWord}</div>
          <div style="color:var(--muted);margin-bottom:8px;">[${w.p || ''}] ${w.ph ? `/${w.ph}/` : ''}</div>
          <button class="btn btn-blue" id="btnSpeakWord" style="margin-bottom:14px;">🔊 點聽發音</button>
          <div style="font-size:1.35rem;font-weight:800;color:var(--text);background:var(--gold-l);padding:12px;border-radius:16px;">
            ${shortGloss(w)}
          </div>
          ${w.e ? `<div style="margin-top:12px;color:var(--muted);font-size:0.95rem;">例：${w.e}<br>${w.ez || ''}</div>` : ''}
          <div style="margin-top:18px;">
            <button class="btn btn-green" id="btnIntroNext" style="width:100%;">記住了，下一題 ➜</button>
          </div>
        </div>
      `;
    } else if (q.type === 'en2zh' || q.type === 'zh2en' || q.type === 'listen') {
      const promptTitle = q.type === 'en2zh' ? `「${headWord}」的意思是？`
                        : q.type === 'zh2en' ? `「${shortGloss(w)}」的英文是？`
                        : `🔊 聽發音選出正確的單字`;
      bodyHtml = `
        <div class="quiz-prompt">
          <div>${promptTitle}</div>
          ${q.type !== 'zh2en' ? `<button class="btn btn-soft" id="btnSpeakWord" style="margin-top:8px;">🔊 再聽一次發音</button>` : ''}
        </div>
        <div class="choice-grid">
          ${q.options.map((opt, idx) => `
            <button class="choice-btn ${q.chosen === idx ? (opt.ok ? 'correct' : 'wrong') : (currentQuiz.answered && opt.ok ? 'correct' : '')}"
                    data-idx="${idx}" ${currentQuiz.answered ? 'disabled' : ''}>
              <span style="background:#f2eae1;border-radius:8px;padding:2px 8px;font-size:0.88rem;">${idx + 1}</span>
              <span>${opt.label}</span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (q.type === 'tiles') {
      const built = q.picked.map(t => t.ch).join('');
      bodyHtml = `
        <div class="quiz-prompt">
          <div>拼出「${shortGloss(w)}」的英文</div>
          <button class="btn btn-soft" id="btnSpeakWord" style="margin-top:8px;">🔊 聽發音提示</button>
        </div>
        <div class="tile-answer" id="tileAnswerBox">
          ${q.picked.length ? q.picked.map((t, pIdx) => `
            <button class="letter-tile notranslate" translate="no" data-unpick="${pIdx}" ${currentQuiz.answered ? 'disabled' : ''}>${t.ch}</button>
          `).join('') : '<span style="color:var(--muted);line-height:44px;">點下方字母拼出單字</span>'}
        </div>
        <div class="tile-pool">
          ${q.tiles.map((t, tIdx) => `
            <button class="letter-tile notranslate" translate="no" data-pick="${tIdx}" ${t.used || currentQuiz.answered ? 'disabled style="opacity:0.25;"' : ''}>
              ${t.ch}
            </button>
          `).join('')}
        </div>
        ${!currentQuiz.answered ? `
          <button class="btn btn-green" id="btnCheckTiles" style="width:100%;margin-top:10px;" ${built.length !== q.target.length ? 'disabled' : ''}>
            檢查答案
          </button>
        ` : ''}
      `;
    }

    wrap.innerHTML = `
      <div class="card-box">
        <div class="eq-top" data-bug="${bugAt}" style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
          <button class="btn btn-soft" id="btnQuitQuiz" style="min-height:38px;padding:6px 12px;">✕ 離開</button>
          <div class="bar-track" style="flex:1;margin:0;">
            <div class="bar-fill" style="width:${pct}%;background:var(--green);"></div>
          </div>
          <span style="font-weight:800;">${currentQuiz.idx + 1} / ${currentQuiz.questions.length}</span>
        </div>
        ${bodyHtml}
        ${currentQuiz.answered ? `
          <div style="margin-top:16px;padding:14px;border-radius:16px;background:${currentQuiz.lastOk ? 'var(--green-l)' : 'var(--red-l)'};display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div style="font-weight:800;">
              ${currentQuiz.lastOk ? '🎉 答對了！' : `💡 正確答案：${headWord}（${shortGloss(w)}）`}
            </div>
            <button class="btn ${currentQuiz.lastOk ? 'btn-green' : 'btn-orange'}" id="btnNextQuestion">
              繼續 ➜
            </button>
          </div>
        ` : ''}
      </div>
    `;

    if (q.type === 'intro' || q.type === 'en2zh' || q.type === 'listen') {
      if (!currentQuiz.answered) speakWord(headWord);
    }

    const spk = document.getElementById('btnSpeakWord');
    if (spk) spk.addEventListener('click', () => speakWord(headWord));

    const quit = document.getElementById('btnQuitQuiz');
    if (quit) quit.addEventListener('click', () => {
      currentQuiz = null;
      renderEnglishTab();
    });

    const introNext = document.getElementById('btnIntroNext');
    if (introNext) introNext.addEventListener('click', () => advanceQuestion());

    wrap.querySelectorAll('.choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        q.chosen = idx;
        handleAnswer(q.options[idx].ok, w);
      });
    });

    wrap.querySelectorAll('[data-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tIdx = parseInt(btn.dataset.pick, 10);
        const tile = q.tiles[tIdx];
        if (!tile || tile.used) return;
        tile.used = true;
        q.picked.push(tile);
        renderQuizView(wrap);
      });
    });

    wrap.querySelectorAll('[data-unpick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pIdx = parseInt(btn.dataset.unpick, 10);
        const tile = q.picked.splice(pIdx, 1)[0];
        if (tile) tile.used = false;
        renderQuizView(wrap);
      });
    });

    const chkTiles = document.getElementById('btnCheckTiles');
    if (chkTiles) {
      chkTiles.addEventListener('click', () => {
        const built = q.picked.map(t => t.ch).join('').toLowerCase();
        handleAnswer(built === q.target, w);
      });
    }

    const nxt = document.getElementById('btnNextQuestion');
    if (nxt) nxt.addEventListener('click', () => advanceQuestion());
  }

  function handleAnswer(isOk, word) {
    currentQuiz.answered = true;
    currentQuiz.lastOk = isOk;
    speakWord(word.w.split('/')[0]);

    // 間隔複習（和桌面版 study_english.update_word 一樣）：答對往上一盒（一天最多升一次），答錯回第 1 盒並進錯字本
    const wid = String(word.id);
    const td0 = todayStr();
    const r = state.eng.words[wid] || { b: 0, d: '', n: 0, x: 0, u: '' };
    r.n = (r.n || 0) + 1;

    if (isOk) {
      currentQuiz.correct += 1;
      currentQuiz.streak += 1;
      if (r.u !== td0 || (r.b || 0) === 0) r.b = Math.min(5, (r.b || 0) + 1);
      r.d = todayStr(BOX_DAYS[r.b]);
      r.u = td0;
      state.eng.words[wid] = r;
      if (currentQuiz.mode === 'review') state.eng.mistakes = (state.eng.mistakes || []).filter(id => id !== word.id);
      state.totals.eng_correct = (state.totals.eng_correct || 0) + 1;
      state.totals.words_known = Object.values(state.eng.words).filter(x => (x.b || 0) >= 3).length;
      petSay(currentQuiz.streak >= 3 ? `🔥 連對 ${currentQuiz.streak} 題！太強了！` : '🎉 答對了！繼續保持！', 'happy');
    } else {
      currentQuiz.wrong += 1;
      currentQuiz.streak = 0;
      r.b = 1;
      r.d = td0;
      r.x = (r.x || 0) + 1;
      r.u = td0;
      state.eng.words[wid] = r;
      state.eng.mistakes = [word.id].concat((state.eng.mistakes || []).filter(id => id !== word.id)).slice(0, 300);
      petSay('💡 沒關係，把這個字記起來，下次一定會！', 'normal');
    }
    saveState();
    renderEnglishTab();
  }

  function advanceQuestion() {
    if (!currentQuiz) return;
    currentQuiz.idx += 1;
    currentQuiz.answered = false;
    if (currentQuiz.idx >= currentQuiz.questions.length) {
      finishQuiz();
    } else {
      renderEnglishTab();
    }
  }

  // v3.39.0：⏰ 完成學習關卡 → 益智遊戲時間 +2 分鐘（playtime.js；同一關每天一次）
  // v3.55.0：gr＝約幾年級（沒輸入同步碼的學生，5 年級以上才加時間）：國小入門＝3、國中以上＝7、單字複習＝3
  function ptEarn(key, name, gr) { try { if (window.PuppyPlaytime) return window.PuppyPlaytime.earn(key, name, { gr }); } catch (e) { /* 忽略 */ } return 0; }
  function finishQuiz() {
    const qz = currentQuiz;
    currentQuiz = null;
    // 獎勵數字照桌面版 study_english.Lesson.finish()
    const perfect = qz.wrong === 0, total = qz.correct + qz.wrong;
    const td = todayStr();
    const s0 = state.stars || 0, x0 = state.xp_total || 0;
    let claw = 0, note = '';
    if (!state.history[td]) state.history[td] = {};
    if (!engPassed(qz.correct, total)) {
      // 沒到七成：學過的單字紀錄照樣留著，但是沒有星星、經驗值、夾娃娃機、益智時間，也不打勾
      saveState();
      renderEnglishTab();
      engResult(qz, false, 0, 0, 0, '');
      return;
    }
    if (qz.mode === 'review') {
      const times = state.history[td].review || 0;
      state.history[td].review = times + 1;
      state.totals.eng_reviews = (state.totals.eng_reviews || 0) + 1;
      const stars = times < REVIEW_STAR_TIMES ? 1 + (perfect ? 1 : 0) : 0;
      if (!stars) note = '今天複習的星星已經拿滿，經驗值照樣算。';
      award(8 + (perfect ? 3 : 0), stars, 'english',
        stars ? '完成單字複習' : '完成單字複習（今天複習的星星已經拿滿，經驗值照樣算）', '英語學習／單字複習');
      ptEarn('en:review', '英語單字複習', 3);   // v3.39.0：⏰ 單字複習每天算一次
    } else {
      const gIdx = qz.unitIdx * 3 + qz.lessonIdx;
      dayStreak('eng');   // v3.77.0：小雲朵（每天過 1 個英語闖關，新關卡、重玩都算）
      ptEarn('en:' + qz.track + ':' + gIdx, '英語單字闖關', qz.track === 'kid' ? 3 : 7);   // v3.39.0：⏰ 新關卡、舊關卡重玩都算（同一關每天一次）
      if (!engDone(qz.track, gIdx)) {
        // 第一次過這一關：算進「英語闖關完成幾關」（解鎖柴犬、小藍龍看這個數字）
        engMarkDone(qz.track, gIdx);
        state.totals.eng_lessons = (state.totals.eng_lessons || 0) + 1;
        const isUnit = qz.lessonIdx === 2;
        const stars = 2 + (perfect ? 1 : 0) + (isUnit ? 2 : 0);
        award(10 + (perfect ? 5 : 0), stars, 'english',
          `${isUnit ? '單元總複習過關 👑' : '英語單字闖關過關'}${perfect ? '（全對加分！）' : ''}`, engLessonPath(qz));
        if (window.PuppyClaw) claw = window.PuppyClaw.earn(true);   // 完成一關英語新關卡：夾娃娃機一輪 3 次（夾到就結束）
      } else {
        // 已經過關的關卡再練一次：獎勵比較少，也不算進解鎖進度（不能靠一直重玩第 1 關刷星星）
        // v3.57.0（老師 12-12）：舊關卡重玩每天最多 ENG_REPLAY_STARS 次有星星（以前每次都給 1⭐）
        const rp = state.history[td].eng_replay || 0;
        state.history[td].eng_replay = rp + 1;
        const rs = rp < ENG_REPLAY_STARS ? 1 : 0;
        if (!rs) note = '今天重玩舊關卡的星星已經拿滿，挑戰新關卡才有星星。';
        award(5 + (perfect ? 2 : 0), rs, 'english', rs ? '舊關卡練習完成' : `舊關卡練習完成（今天重玩舊關卡的星星已經拿滿 ${ENG_REPLAY_STARS} 次，經驗值照樣算；挑戰新關卡才有星星）`, engLessonPath(qz) + '（再練一次）');
        if (window.PuppyClaw) claw = window.PuppyClaw.earn(false);   // v3.62.0 舊關卡：一輪 1 次（每天最多夾到 3 個盒子，不怕重刷）
      }
    }
    renderEnglishTab();
    engResult(qz, true, (state.stars || 0) - s0, (state.xp_total || 0) - x0, claw, note);
  }

  // v3.171.0：外語教室其他項目過關。新關卡 2⭐（全對 3⭐）＋夾娃娃機；重玩和單字闖關合用每天的次數；複習每天 1⭐。不算「英語單字闖關」的關數和每日任務
  function langFinish(r) {
    const tw = r.room === 'tw';   // v3.184.1：閩南語在綜合教室，不算外語
    const td = todayStr(), s0 = state.stars || 0, x0 = state.xp_total || 0, path = `${tw ? '綜合教室' : '外語教室'}／${r.roomName}／${r.name}`; let claw = 0, note = '', stars = 0, xp = 10;
    if (!state.history[td]) state.history[td] = {};
    const h = state.history[td], min = ptEarn(r.key, r.name, r.gr);
    if (r.rv) { const k = 'lrv_' + r.room, n = h[k] || 0; h[k] = n + 1; stars = n ? 0 : 1; xp = 8; if (n) note = '今天這間教室複習的星星已經拿過了，經驗值照樣算。'; }
    else if (r.isNew) { stars = 2 + (r.perfect ? 1 : 0); xp = 10 + (r.perfect ? 5 : 0); }
    else { const k = tw ? 'tw_replay' : 'eng_replay', n = h[k] || 0; h[k] = n + 1; stars = n < ENG_REPLAY_STARS ? 1 : 0; xp = 5 + (r.perfect ? 2 : 0); if (!stars) note = '今天重玩舊關卡的星星已經拿滿，挑戰新關卡才有星星。'; }
    if (!tw) h.lang = (h.lang || 0) + 1;
    award(xp, stars, tw ? 'taigi' : 'english', `${r.roomName}：${r.name}${r.perfect ? '（全對！）' : ''}`, path);
    if (!r.rv && window.PuppyClaw) claw = window.PuppyClaw.earn(r.isNew);
    return { stars: (state.stars || 0) - s0, xp: (state.xp_total || 0) - x0, claw, note, min };
  }

  // v3.185.0：閩南語「我的家族」全部完成的大獎（只送一次，lang.js 記在 lang.tw.fam）
  function familyPrize() {
    try { if (window.PuppyClaw) window.PuppyClaw.teacherGive(todayStr() + '@f'); } catch (e) { /* 忽略 */ }
    try { if (window.PuppyCurl) window.PuppyCurl.give('f'); } catch (e) { /* 忽略 */ }
    try { if (window.PuppyGift) for (let i = 0; i < 3; i++) window.PuppyGift.addExtra(8000); } catch (e) { /* 忽略 */ }
    saveState(); petSay('🎊 你把一家人都認識完了，太厲害了！送你大獎！', 'happy');
  }

  // v3.176.0：🎓 樂理小教室過關：新關卡有星星、經驗值、益智時間；重玩一天前幾次有 1 顆星（和外語教室一樣的規則）
  function theoryFinish(r) {
    const td = todayStr(), s0 = state.stars || 0, x0 = state.xp_total || 0; let note = '', stars, xp; if (!state.history[td]) state.history[td] = {};
    const h = state.history[td], min = ptEarn(r.key, r.name, r.gr);
    if (r.isNew) { stars = 2 + (r.perfect ? 1 : 0); xp = 10 + (r.perfect ? 5 : 0); } else { const n = h.th_replay || 0; h.th_replay = n + 1; stars = n < ENG_REPLAY_STARS ? 1 : 0; xp = 5 + (r.perfect ? 2 : 0); if (!stars) note = '今天重玩舊關卡的星星已經拿滿，挑戰新關卡才有星星。'; }
    award(xp, stars, 'music', `樂理小教室：${r.name}${r.perfect ? '（全對！）' : ''}`, `綜合教室／樂理小教室／${r.name}`);
    return { stars: (state.stars || 0) - s0, xp: (state.xp_total || 0) - x0, note, min };
  }

  // v3.65.0：做完一定看得到結果（以前只有狗狗的泡泡會說，英語頁看不到）
  function engResult(qz, pass, stars, xp, claw, note) {
    const total = qz.correct + qz.wrong, pct = Math.floor(qz.correct * 100 / Math.max(1, total)), need = Math.ceil(total * ENG_PASS / 10);
    const lesson = qz.mode === 'lesson', all = (vocabDB.tracks[qz.track] || []).length, g = lesson ? qz.unitIdx * 3 + qz.lessonIdx + 1 : 0;
    const next = lesson && g < Math.ceil(all / 10) * 3;
    openModal(`
      <div style="text-align:center;line-height:1.7;" id="engResult" data-pass="${pass ? 1 : 0}">
        <div style="font-size:2.6rem;line-height:1.2;">${pass ? (qz.wrong ? '👏' : '🎉') : '💪'}</div>
        <h3 style="margin:4px 0;">${pass ? (lesson ? '過關了！' : '複習完成！') : '再練一下就會了'}</h3>
        <p style="margin:0 0 6px;font-size:1.15rem;">答對 <b>${qz.correct}／${total}</b> 題（${pct}%）</p>
        ${pass ? `<p style="margin:0 0 12px;"><b>${stars ? `+${stars}⭐　` : ''}+${xp} 經驗值${claw ? `　🕹️ 可以夾娃娃 ${claw} 次` : ''}</b>${note ? `<br><small>${note}</small>` : ''}</p>`
          : `<p style="margin:0 0 12px;">答對 ${ENG_PASS} 成（${need} 題）以上才有獎勵${lesson ? '、才會打勾' : ''}。<br>你還是可以去學其他課，也可以再試一次。</p>`}
        ${next && pass ? '<button class="btn btn-green" id="engNext" style="width:100%;margin-bottom:8px;">下一課 ➜</button>' : ''}
        ${pass ? '' : '<button class="btn btn-green" id="engAgain" style="width:100%;margin-bottom:8px;">🔁 再試一次</button>'}
        ${lesson && qz.wrong ? '<button class="btn btn-blue" id="engRev" style="width:100%;margin-bottom:8px;">💪 先複習答錯的字</button>' : ''}
        <button class="btn btn-soft" id="engBack" style="width:100%;">回到關卡</button>
      </div>`);
    const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', () => { closeModal(); if (fn) fn(); }); };
    on('engNext', () => { engPage.p = Math.floor(Math.floor(g / 3) / ENG_PAGE); startLesson(qz.track, Math.floor(g / 3), g % 3); });
    on('engAgain', () => { if (lesson) startLesson(qz.track, qz.unitIdx, qz.lessonIdx); else startReviewSession(); });
    on('engRev', startReviewSession);
    on('engBack');
  }

  // ════════════════════════════════════════════════════════════════════
  //  分頁 2：✅ 自我打卡（結合 SEL 誠實確認）
  // ════════════════════════════════════════════════════════════════════
  function allHabits() {
    // v3.13.1：拿掉「請爸媽幫你加一項好習慣」（學生會自己加、刪掉再加，反覆賺星星）。舊存檔裡自己加的項目不再顯示、也不能打卡。
    return DEFAULT_HABITS.slice();
  }

  // ── v3.4.0 家長蓋章 ──
  function parentPageUrl() {
    if (PARENT_PAGE_URL) return PARENT_PAGE_URL;
    if (/^https?:$/.test(location.protocol)) {
      const u = new URL('parent.html', location.href);
      u.search = '';
      u.hash = '';
      return u.href;
    }
    return '';
  }

  function isPaired() {
    const p = state.parent;
    return !!(p.key && p.dev && p.paired);
  }

  // 回傳 [狀態, 說明]。狀態：off／unpaired／wait／empty／done／ready（和桌面版 stamp_state 一樣）
  function stampState() {
    const p = state.parent;
    const td = todayStr();
    if (!parentPageUrl() || !window.PuppyStamp) return ['off', '家長蓋章要先把網頁版放到網路上才能用（請老師設定）。'];
    if (!isPaired()) return ['unpaired', '還沒有配對家長的手機。'];
    if (p.stamps[td]) return ['done', '今天已經蓋章了！'];
    if (p.wait_until && td < p.wait_until) return ['wait', `換了新的手機配對，${p.wait_until} 開始才能蓋章。`];
    if (!Object.keys((state.checkins && state.checkins[td]) || {}).length) return ['empty', '今天先完成至少一項打卡，再請家長蓋章。'];
    return ['ready', '可以請家長蓋章了。'];
  }

  function startPairing() {
    const p = state.parent;
    p.key = window.PuppyStamp.randomHex(16);
    p.dev = window.PuppyStamp.randomHex(3);
    p.paired = '';
    saveState();
    return parentPageUrl() + '#' + window.PuppyStamp.pairHash(p.key, p.dev);
  }

  function confirmPairing(code) {
    const p = state.parent;
    if (!p.key || String(code).trim() !== window.PuppyStamp.pairCode(p.key, p.dev)) return false;
    p.paired = todayStr();
    p.wait_until = p.ever ? todayStr(REPAIR_WAIT_DAYS) : '';
    p.ever = true;
    delete p.pending;
    saveState();
    return true;
  }

  function summaryPayload() {
    const td = todayStr();
    const done = (state.checkins && state.checkins[td]) || {};
    const hist = state.history[td] || {};
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(x => x[0] === pid) || PETS[0];
    return window.PuppyStamp.b64uEncode(JSON.stringify({
      h: allHabits().filter(h => done[h.id]).map(h => h.title),
      x: hist.xp || 0,
      l: hist.english || 0,
      s: (state.streak && state.streak.n) || 0,
      n: petRow[2]
    }));
  }

  function stampRequest() {
    const p = state.parent;
    const td = todayStr();
    const payload = summaryPayload();
    if (!p.pending || p.pending.day !== td || p.pending.payload !== payload) {
      p.pending = { day: td, nonce: window.PuppyStamp.randomHex(2), payload };
      saveState();
    }
    return parentPageUrl() + '#' + window.PuppyStamp.stampHash(p.dev, p.pending.day, p.pending.nonce, p.pending.payload);
  }

  // 回傳 [成功, 說明]
  function tryStamp(code) {
    const p = state.parent;
    const td = todayStr();
    const [st, why] = stampState();
    if (st !== 'ready') return [false, why];
    if (!p.pending || p.pending.day !== td) return [false, '請先按「請家長蓋章」顯示今天的 QR Code。'];
    const tries = p.tries[td] || 0;
    if (tries >= STAMP_TRIES) return [false, '今天輸入太多次了，明天再請家長蓋章吧。'];
    const want = window.PuppyStamp.stampCode(p.key, p.dev, p.pending.day, p.pending.nonce, p.pending.payload);
    if (String(code).trim() !== want) {
      p.tries = { [td]: tries + 1 };
      saveState();
      return [false, `數字不對喔，請再看一次家長手機上的 6 位數（今天還可以試 ${STAMP_TRIES - tries - 1} 次）。`];
    }
    p.stamps[td] = true;
    Object.keys(p.stamps).sort().slice(0, -60).forEach(k => { delete p.stamps[k]; });
    delete p.pending;
    state.totals.parent_stamps = (state.totals.parent_stamps || 0) + 1;
    award(STAMP_XP, STAMP_STARS, 'homework', '家長蓋章成功！加碼', '好習慣打卡／家長蓋章');
    return [true, `家長蓋章成功！加碼 +${STAMP_STARS}⭐、+${STAMP_XP} 經驗值`];
  }

  function qrSvg(text) {
    try {
      const qr = window.qrcode(0, 'L');
      qr.addData(text);
      qr.make();
      return qr.createSvgTag({ cellSize: 5, margin: 10, scalable: true });
    } catch (e) {
      return '';
    }
  }

  function openStampModal(kind) {
    const pairing = kind === 'pair';
    const url = pairing ? startPairing() : stampRequest();
    const svg = qrSvg(url);
    openModal(`
      <div class="section-title">
        <span>${pairing ? '📱 配對家長的手機' : '🔖 請家長蓋章'}</span>
        <button class="btn btn-soft" id="btnCloseModal" style="min-height:36px;padding:4px 12px;" aria-label="關閉">✕</button>
      </div>
      <ol class="stamp-steps">
        ${pairing
          ? '<li>請家長用手機的相機掃這個 QR Code。</li><li>手機上會顯示「配對完成」和 6 位數配對碼。</li><li>把配對碼打在下面。只有這支手機可以幫你蓋章。</li>'
          : '<li>請家長用配對過的手機掃這個 QR Code。</li><li>家長會看到你今天完成的項目，按「蓋章」。</li><li>把手機上的 6 位數打在下面。</li>'}
      </ol>
      <div class="stamp-qr">${svg || '<p>這台裝置畫不出 QR Code，請重新整理頁面再試一次。</p>'}</div>
      <label class="stamp-label" for="stampCodeInput">家長手機上的 6 位數</label>
      <input id="stampCodeInput" class="stamp-input" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]*">
      <div id="stampMsg" class="stamp-msg" role="alert"></div>
      <button class="btn btn-green" id="btnStampSubmit" style="width:100%;">${pairing ? '完成配對' : '送出'}</button>
    `);
    const input = document.getElementById('stampCodeInput');
    const submit = () => {
      let ok = false;
      let why = '';
      if (pairing) {
        ok = confirmPairing(input.value);
        why = ok ? '' : '數字不對喔，請再看一次家長手機上的 6 位數配對碼。';
      } else {
        [ok, why] = tryStamp(input.value);
      }
      if (ok) {
        closeModal();
        if (pairing) petSay('📱 家長的手機配對好了！以後打卡完就可以請家長蓋章。', 'happy');
        renderCheckinTab();
      } else {
        document.getElementById('stampMsg').textContent = why;
        input.value = '';
      }
    };
    document.getElementById('btnCloseModal').addEventListener('click', () => { closeModal(); renderCheckinTab(); });
    document.getElementById('btnStampSubmit').addEventListener('click', submit);
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') submit(); });
  }

  function parentCardHtml() {
    const [st, why] = stampState();
    return `
      <div class="card-box stamp-card">
        <div class="section-title"><span>👨‍👩‍👧 家長蓋章（加碼 +${STAMP_STARS}⭐、+${STAMP_XP} 經驗值）</span></div>
        <p class="section-sub">請家長用手機掃 QR Code，看看你今天完成了什麼，再幫你蓋章。沒有蓋章也沒關係，只是沒有加碼。</p>
        <p class="stamp-status ${st === 'done' || st === 'ready' ? 'good' : ''}">${st === 'done' ? '✅ ' : ''}${why}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${st === 'unpaired' ? '<button class="btn btn-orange" id="btnPairParent">📱 配對家長的手機</button>' : ''}
          ${st === 'ready' ? '<button class="btn btn-orange" id="btnAskStamp">🔖 請家長蓋章</button>' : ''}
          ${['ready', 'done', 'wait', 'empty'].includes(st) ? '<button class="btn btn-soft" id="btnRepair">換一支手機配對</button>' : ''}
        </div>
      </div>`;
  }

  function bindParentCard() {
    const pair = document.getElementById('btnPairParent');
    if (pair) pair.addEventListener('click', () => openStampModal('pair'));
    const ask = document.getElementById('btnAskStamp');
    if (ask) ask.addEventListener('click', () => openStampModal('stamp'));
    const re = document.getElementById('btnRepair');
    if (re) re.addEventListener('click', async () => {
      if (await PuppyAsk(`確定要換一支手機配對嗎？\n\n換了之後，原本那支手機就不能蓋章了，而且要等 ${REPAIR_WAIT_DAYS} 天之後才能再蓋章。`)) openStampModal('pair');
    });
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.11.0 老師蓋章：老師用手機掃學生的 QR，手機唸出 3 位數（v3.22.1 起；v3.11.1～v3.22.0 是 2 位數；+1～+10⭐ 各一組不重複），學生打進來
//  v3.60.0：+1～+15，老師可以勾「加送抽一次禮物盒」（31 組不重複的 3 位數；第 31 組是 v3.61.0 的夾娃娃機），QR 改 PTS3
//  v3.112.0（老師 12-28）：給星星時可以再勾「加送夾娃娃機 2 次」（61 組），同一位學生一天最多蓋 2 次；QR 改 PTS4
//  v3.112.1（老師 12-28）：數字從 3 個改成 4 個，QR 改 PTS5（TSTAMP_LEN，teacher_stamp.js 的 codesOf 要一起改）
//           可以加入兩位老師（教師一 state.tstamp、教師二 state.tstamp2，導師＋科任）：每位一天最多 TSTAMP_DAY 次、兩位合計最多 TSTAMP_TOTAL 次；號碼牌、錯誤次數、鎖定都各自分開
//           下面函式的 i：0＝教師一、1＝教師二
//  v3.22.1：錯 5 次鎖 5 小時（t.fails、t.lock），QR 改 PTS2（老師頁看到 PTS1 會給舊的 2 位數）
  //  加入老師要連網（雲端確認老師在「老師名單」上）；之後每天蓋章不用網路。算法和 teacher_stamp.js 一樣。
  // ════════════════════════════════════════════════════════════════════
  const TSTAMP_XP = 5;
  const tsEsc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TSTAMP_TRIES = 5;          // 4 位數、61 組，錯 5 次鎖 5 小時（亂猜 5 次約 3% 機會）
  const TSTAMP_LOCK_MS = 5 * 3600 * 1000;
  const TSTAMP_LEN = 4;
  const TSTAMP_MAX = 15;
  const TSTAMP_DAY = 2;            // v3.112.0：每位老師一天最多幫同一位學生蓋幾次（teacher_stamp.js 的 DAY_MAX 要一起改）
  const TSTAMP_TOTAL = 3;          // v3.112.0：兩位老師合計一天最多幾次（老師 12-28 決定；想各自分開算就改成 4）
  const TS_SLOTS = ['教師一', '教師二'];
  const tsT = i => (i ? state.tstamp2 : state.tstamp);
  const TSTAMP_CLAW = TSTAMP_MAX * 4;   // 最後一組：夾娃娃機最多 10 次
  const tsFp = key => window.PuppyStamp.code(key, 'tfp');
  // 每 15 組一段（+1～+15）：只有星星、加送禮物盒、加送夾娃娃機 2 次、兩樣都送；第 61 組＝夾娃娃機最多 10 次（沒有星星），彼此不重複（和 teacher_stamp.js 的 codesOf 一樣，兩邊要一起改）
  function tsCodes(key, dev, day, nonce) {
    const out = [];
    for (let n = 1; n <= TSTAMP_CLAW + 1; n++) for (let j = 0; ; j++) { const c = window.PuppyStamp.code(key, ['tstamp5', dev, day, nonce, n, j].join('|')).slice(-TSTAMP_LEN); if (!out.includes(c)) { out.push(c); break; } }
    return out;
  }
  const tsCode = (key, dev, day, nonce, n, gift, claw2) => tsCodes(key, dev, day, nonce)[n - 1 + TSTAMP_MAX * ((gift ? 1 : 0) + (claw2 ? 2 : 0))];
  // 今天蓋過的章：第 1 次記在「日期」，第 2 次記在「日期#2」
  const tsKeys = td => Array.from({ length: TSTAMP_DAY }, (_, i) => td + (i ? '#' + (i + 1) : ''));
  const tsDone = (td, i) => tsKeys(td).filter(k => tsT(i).stamps[k]);
  const tsTotal = td => TS_SLOTS.reduce((n, _, i) => n + tsDone(td, i).length, 0);
  // 這位老師今天還可以再蓋幾次（同時看每位和合計的上限）
  const tsRoom = (td, i) => Math.max(0, Math.min(TSTAMP_DAY - tsDone(td, i).length, TSTAMP_TOTAL - tsTotal(td)));
  // 紀錄的樣子：7＝+7⭐、'7g'＝加禮物盒、'7c'＝加夾娃娃機 2 次、'7gc'＝都有、'claw'＝夾娃娃機最多 10 次
  const tsLabel = v => (v === 'claw' ? '🕹️ 夾娃娃機' : `+${parseInt(v, 10)}⭐${/g/.test(v) ? '＋🎁 禮物盒' : ''}${/c/.test(v) ? '＋🕹️ 夾娃娃機' : ''}`);
  // 用過的號碼牌：雲端同步可能把舊的 pending 帶回來，不能拿同一組數字再蓋一次
  const tsNonceUsed = (nonce, i) => Object.values(tsT(i).nonces).includes(nonce);
  const tsTag = nonce => '🐶 ' + 'ABCDEFGHJKMNPQRSTUVWXYZ'[parseInt(nonce.slice(0, 2), 16) % 23] + (parseInt(nonce.slice(2, 4), 16) % 9 + 1);
  const tsDay = () => todayStr().replace(/-/g, '').slice(2);           // yyMMdd
  const tsCfg = () => (window.PUPPY_CLOUD && window.PUPPY_CLOUD.scriptUrl) || '';
  const tsMsg = ['', ''];
  async function tsApi(body) {
    const r = await fetch(tsCfg(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  function tsJoined(i) { const t = tsT(i); return !!(t.key && t.tcode && !t.invalid); }
  async function tsJoin(code, i) {
    i = i ? 1 : 0;
    const clean = String(code || '').toUpperCase().replace(/[\s\-]/g, '');
    if (!/^[2-9A-HJKMNP-Z]{6}$/.test(clean)) { tsMsg[i] = '⚠️ 老師代碼是 6 個字（英文字母和數字），請再看一次'; renderCheckinTab(); return false; }
    if (tsJoined(1 - i) && tsT(1 - i).tcode === clean) { tsMsg[i] = `⚠️ 這位老師已經在「${TS_SLOTS[1 - i]}」了，這裡要輸入另一位老師的代碼`; renderCheckinTab(); return false; }
    tsMsg[i] = '⏳ 跟雲端確認老師代碼…'; renderCheckinTab();
    let r;
    try { r = await tsApi({ a: 'tJoin', tcode: clean }); } catch (e) { tsMsg[i] = '📶 加入老師要連上網路，請確認網路後再試一次'; renderCheckinTab(); return false; }
    if (!r.ok) { tsMsg[i] = r.err === 'busy' ? '⚠️ 雲端有點忙，請過幾分鐘再試' : '⚠️ 找不到這個老師代碼，請再看一次老師給的代碼'; renderCheckinTab(); return false; }
    adoptTeacher(r, i);
    tsMsg[i] = '';
    petSay(`👍 加入${r.name}了！以後可以請老師蓋章。`, 'happy');
    renderCheckinTab();
    return true;
  }
  function adoptTeacher(r, i) {
    const t = tsT(i);
    t.name = String(r.name || '老師'); t.tcode = String(r.tcode); t.key = String(r.key); t.fp = tsFp(t.key);
    if (!t.dev) t.dev = window.PuppyStamp.randomHex(3);
    t.joined = todayStr(); t.invalid = false; t.checked = todayStr(); t.pending = null;
    saveState();
  }
  // 一天問一次雲端：老師是不是換了代碼（沒網路就算了，不影響蓋章）
  async function tsCheck(i) {
    const t = tsT(i);
    if (!tsCfg() || SELFTEST || !t.tcode || t.invalid || t.checked === todayStr()) return;
    try {
      const r = await tsApi({ a: 'tCheck', tcode: t.tcode });
      if (!r.ok) return;
      t.checked = todayStr();
      if (r.valid === false) t.invalid = true;
      else if (r.name) t.name = r.name;
      saveState();
      if (t.invalid && activeTab === 'checkin') renderCheckinTab();
    } catch (e) { /* 沒網路：下次再查 */ }
  }
  function tsRequest(i) {
    const t = tsT(i), day = tsDay();
    if (!t.pending || t.pending.day !== day || tsNonceUsed(t.pending.nonce, i)) {
      let nonce; do { nonce = window.PuppyStamp.randomHex(2); } while (tsNonceUsed(nonce, i));
      t.pending = { day, nonce }; saveState();
    }
    const w = (state.typing && state.typing.who) || {};
    const who = w.g && w.c && w.s ? `${w.g}-${w.c}-${w.s}` : '';
    return { text: ['PTS5', t.fp, t.dev, day, t.pending.nonce, who].join('.'), tag: tsTag(t.pending.nonce) };
  }
  // 錯太多次鎖住：回傳還要等幾毫秒（0＝沒鎖）；時間到了自動解鎖、錯誤次數歸零
  function tsLockLeft(i) {
    const t = tsT(i), now = Date.now();
    if (t.lock && now < t.lock && t.lock - now <= TSTAMP_LOCK_MS) return t.lock - now;
    if (t.lock) { t.lock = 0; t.fails = 0; saveState(); }
    return 0;
  }
  function tsLockText(i) {
    const d = new Date(tsT(i).lock), z = n => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`;
  }
  const tsFullText = (td, i) => (tsDone(td, i).length >= TSTAMP_DAY ? `今天${tsT(i).name || '老師'}的 ${TSTAMP_DAY} 次都蓋完了，明天再來！` : `今天兩位老師一共蓋了 ${TSTAMP_TOTAL} 次，蓋滿了，明天再來！`);
  // 學生打 4 位數：看是哪一組（幾顆星、有沒有加送禮物盒）
  function tryTeacherStamp(input, i) {
    const t = tsT(i), td = todayStr(), day = tsDay();
    if (!tsJoined(i)) return [false, '還沒有加入老師。'];
    if (!tsRoom(td, i)) return [false, tsFullText(td, i)];
    const slot = tsKeys(td).find(k => !t.stamps[k]), giveKey = slot + (i ? '@2' : '');   // giveKey：夾娃娃機記的代號，兩位老師分開
    if (tsLockLeft(i)) return [false, `🔒 打錯太多次，先鎖住了，${tsLockText(i)} 以後才能再請老師蓋章。`];
    const code = String(input || '').replace(/\D/g, '');
    if (!t.pending || t.pending.day !== day || tsNonceUsed(t.pending.nonce, i) || code.length !== TSTAMP_LEN) return [false, `請把老師手機唸的 ${TSTAMP_LEN} 個數字打進來。`];
    const hit = tsCodes(t.key, t.dev, day, t.pending.nonce).indexOf(code);
    const claw = hit === TSTAMP_CLAW;   // v3.61.0：夾娃娃機最多 10 次、夾到就結束，不加星星
    const n = claw ? 0 : hit % TSTAMP_MAX + 1, part = claw || hit < 0 ? 0 : Math.floor(hit / TSTAMP_MAX), gift = !!(part & 1), claw2 = !!(part & 2);   // v3.112.0：claw2＝加送夾娃娃機 2 次
    if (hit < 0) {
      t.fails = (t.fails || 0) + 1;
      if (t.fails >= TSTAMP_TRIES) t.lock = Date.now() + TSTAMP_LOCK_MS;
      saveState();
      const left = TSTAMP_TRIES - t.fails;
      return [false, left > 0 ? `數字不對喔，請再聽一次老師手機唸的數字，或看「${tsTag(t.pending.nonce)}」那一行。（還可以試 ${left} 次，錯 ${TSTAMP_TRIES} 次會鎖 5 小時）` : `🔒 數字不對，已經錯 ${TSTAMP_TRIES} 次，鎖住 5 小時，${tsLockText(i)} 以後才能再請老師蓋章。`];
    }
    t.fails = 0; t.lock = 0;
    t.stamps[slot] = claw ? 'claw' : gift || claw2 ? n + (gift ? 'g' : '') + (claw2 ? 'c' : '') : n;
    t.nonces[slot] = t.pending.nonce;
    ['stamps', 'nonces'].forEach(g => Object.keys(t[g]).sort().slice(0, -60 * TSTAMP_DAY).forEach(k => { delete t[g][k]; }));
    t.pending = null;
    state.totals.teacher_stamps = (state.totals.teacher_stamps || 0) + 1;
    award(TSTAMP_XP, n, 'homework', `${t.name || '老師'}蓋章！`, `老師蓋章（${t.name || '老師'}）`);
    // v3.39.0：⏰ 老師給的星星也加益智遊戲時間（1⭐＝1 分鐘，可以超過每日上限）
    let ptAdd = 0;
    try { if (window.PuppyPlaytime) ptAdd = window.PuppyPlaytime.addBonus(n); } catch (e) { /* 忽略 */ }
    if (claw) {
      try { if (window.PuppyClaw) window.PuppyClaw.teacherGive(giveKey); } catch (e) { /* 忽略 */ }
      saveState();
      return [true, `👍 ${t.name || '老師'}送你夾娃娃機！最多 10 次，夾到就結束。+${TSTAMP_XP} 經驗值`];
    }
    let giftAdd = false, clawAdd = false;
    try { if (claw2 && window.PuppyClaw) clawAdd = window.PuppyClaw.extraGive(giveKey); } catch (e) { /* 忽略 */ }
    try { if (gift && window.PuppyGift) giftAdd = window.PuppyGift.addExtra(); } catch (e) { /* 忽略 */ }
    return [true, `👍 ${t.name || '老師'}蓋章了！${giftAdd ? '🎁 加送一次禮物盒、' : ''}${clawAdd ? '🕹️ 加送夾娃娃機 2 次、' : ''}+${n}⭐、+${TSTAMP_XP} 經驗值${ptAdd ? `、益智遊戲時間 +${ptAdd} 分鐘` : ''}`];
  }
  // 一位老師一格：i＝0 教師一、1 教師二（教師二的元件 id 後面加 2）
  function teacherSlotHtml(i) {
    const t = tsT(i), td = todayStr(), done = tsDone(td, i), room = tsRoom(td, i), x = i ? '2' : '';
    const doneHtml = done.length ? `<p class="stamp-status good">✅ 今天${tsEsc(t.name)}蓋了 ${done.length} 次章：${done.map(k => tsLabel(t.stamps[k])).join('、')}</p>` : '';
    let body;
    if (!tsJoined(i)) {
      body = `
        ${t.invalid ? `<p class="stamp-status" style="color:#c0392b;">⚠️ ${tsEsc(t.name || '老師')}換了新的老師代碼，請輸入新的代碼。</p>` : `<p class="section-sub">${i ? '有第二位老師（例如科任老師）要蓋章時才需要填，沒有就空著。' : '第一次要輸入老師給的「老師代碼」（6 個字），要連上網路。'}</p>`}
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="tsJoinIn${x}" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${TS_SLOTS[i]}的老師代碼" placeholder="老師代碼，例如 K7Q 2XP"
            style="flex:1;min-width:180px;font-size:1.2rem;letter-spacing:.1em;padding:8px 12px;border-radius:12px;border:2px solid #d8c8b4;font-family:monospace;text-transform:uppercase;">
          <button class="btn btn-orange" id="btnTsJoin${x}">加入老師</button>
        </div>`;
    } else if (!room) {
      body = `${doneHtml}<p class="section-sub">${tsEsc(tsFullText(td, i))}</p>`;
    } else if (tsLockLeft(i)) {
      body = `${doneHtml}<p class="stamp-status" style="color:#c0392b;">🔒 數字打錯 ${TSTAMP_TRIES} 次，先鎖住了。${tsLockText(i)} 以後才能再請${tsEsc(t.name || '老師')}蓋章。</p>`;
    } else {
      body = `${doneHtml}<p class="section-sub">${done.length ? '' : '老師說可以的時候，按下面的按鈕。'}今天還可以請${tsEsc(t.name)}蓋 ${room} 次。</p>
        <button class="btn btn-orange" id="btnTsAsk${x}">👍 請${tsEsc(t.name || '老師')}${done.length ? '再' : ''}蓋章</button>`;
    }
    return `
        <div class="ts-slot" style="border-top:2px dashed #e3d6c3;margin-top:10px;padding-top:10px;">
          <div style="font-weight:900;margin-bottom:4px;">${i ? '👩‍🔬' : '👩‍🏫'} ${TS_SLOTS[i]}${tsJoined(i) ? `：${tsEsc(t.name)}` : ''}</div>
          ${body}
          <div id="tsMsg${x}" class="stamp-msg" role="alert">${tsEsc(tsMsg[i])}</div>
          ${tsJoined(i) ? `<p class="section-sub" style="margin:6px 0 0;font-size:.85rem;"><a href="#" id="tsRejoin${x}">換老師代碼</a></p>` : ''}
        </div>`;
  }
  function teacherCardHtml() {
    if (!tsCfg()) return '';
    return `
      <div class="card-box stamp-card" id="teacherCard">
        <div class="section-title"><span>👍 老師蓋章（+1～+15⭐ 或夾娃娃機、+${TSTAMP_XP} 經驗值）</span></div>
        <p class="section-sub">每位老師一天最多蓋 ${TSTAMP_DAY} 次，兩位老師合計最多 ${TSTAMP_TOTAL} 次。${state.totals.teacher_stamps ? `已經蓋了 ${state.totals.teacher_stamps} 次。` : ''}</p>
        ${TS_SLOTS.map((_, i) => teacherSlotHtml(i)).join('')}
        ${tsTotal(todayStr()) && window.PuppyClaw ? window.PuppyClaw.bannerHtml(false) : ''}
      </div>`;
  }
  function bindTeacherCard() {
    TS_SLOTS.forEach((_, i) => {
      const x = i ? '2' : '', el = id => document.getElementById(id + x);
      if (el('btnTsJoin')) {
        const go = () => tsJoin(el('tsJoinIn').value, i);
        el('btnTsJoin').addEventListener('click', go);
        el('tsJoinIn').addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
      }
      if (el('btnTsAsk')) el('btnTsAsk').addEventListener('click', () => openTeacherStampModal(i));
      if (el('tsRejoin')) el('tsRejoin').addEventListener('click', async ev => {
        ev.preventDefault();
        if (!await PuppyAsk(`要把「${TS_SLOTS[i]}」換成別的老師代碼嗎？（老師換了代碼，或換了老師才需要）`)) return;
        tsT(i).invalid = true; saveState(); tsMsg[i] = ''; renderCheckinTab();
      });
      if (document.getElementById('teacherCard')) tsCheck(i);
    });
  }
  function openTeacherStampModal(i) {
    const req = tsRequest(i);
    const svg = qrSvg(req.text);
    openModal(`
      <div class="section-title">
        <span>👍 請${tsEsc(tsT(i).name || '老師')}蓋章</span>
        <button class="btn btn-soft" id="btnCloseModal" style="min-height:36px;padding:4px 12px;" aria-label="關閉">✕</button>
      </div>
      <div style="text-align:center;font-size:2rem;font-weight:900;margin:4px 0;">你的號碼牌：${tsEsc(req.tag)}</div>
      <ol class="stamp-steps">
        <li>請老師用手機掃這個 QR Code。</li>
        <li>老師的手機會唸：「${tsEsc(req.tag.replace(/^\S+\s/, ''))}，請輸入 ${'○'.repeat(TSTAMP_LEN)}」。</li>
        <li>把那 ${TSTAMP_LEN} 個數字打在下面，打完就會自動送出。（錯 ${TSTAMP_TRIES} 次會鎖 5 小時）</li>
      </ol>
      <div class="stamp-qr">${svg || '<p>這台裝置畫不出 QR Code，請重新整理頁面再試一次。</p>'}</div>
      <label class="stamp-label" for="stampCodeInput">老師手機唸的 ${TSTAMP_LEN} 個數字</label>
      <input id="stampCodeInput" class="stamp-input" inputmode="numeric" autocomplete="off" maxlength="${TSTAMP_LEN}" pattern="[0-9]*" style="max-width:230px;font-size:2.4rem;letter-spacing:.3em;text-align:center;">
      <div id="stampMsg" class="stamp-msg" role="alert"></div>
      <button class="btn btn-green" id="btnStampSubmit" style="width:100%;">送出</button>
    `);
    const input = document.getElementById('stampCodeInput');
    const submit = () => {
      const [ok, why] = tryTeacherStamp(input.value, i);
      if (ok) { closeModal(); petSay(why, 'happy'); renderCheckinTab(); }
      else { document.getElementById('stampMsg').textContent = why; input.value = ''; if (tsLockLeft(i)) { input.disabled = true; document.getElementById('btnStampSubmit').disabled = true; } }
    };
    document.getElementById('btnCloseModal').addEventListener('click', () => { closeModal(); renderCheckinTab(); });
    document.getElementById('btnStampSubmit').addEventListener('click', submit);
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') submit(); });
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, TSTAMP_LEN); if (input.value.length === TSTAMP_LEN) submit(); });   // 打滿就送出
    try { input.focus(); } catch (e) { /* 忽略 */ }
  }

  function renderCheckinTab() {
    const wrap = document.getElementById('tab-checkin');
    const td = todayStr();
    const todayChecks = (state.checkins && state.checkins[td]) || {};
    const habits = allHabits();
    const doneCount = habits.filter(h => todayChecks[h.id]).length;
    const starsToday = Math.min(CHECKIN_STAR_CAP, doneCount);

    wrap.innerHTML = `
      <div class="card-box">
        <div class="section-title">
          <span>✅ 今日好習慣自我打卡</span>
          <span class="stat-badge" style="background:var(--gold-l);">今日打卡星星：${starsToday} / ${CHECKIN_STAR_CAP} ⭐</span>
        </div>
        <p class="section-sub">
          真正做到了再點一下打勾喔！每完成一項可獲得 <strong>+1⭐（每日最多 ${CHECKIN_STAR_CAP}⭐）與一點經驗值</strong>，累積 15 項還能解鎖「🐕 大麥町」！
        </p>

        <div class="checkin-list">
          ${habits.map(h => {
            const isDone = !!todayChecks[h.id];
            return `
              <div class="checkin-item ${isDone ? 'done' : ''}" data-habit="${h.id}">
                <div class="checkin-left">
                  <div class="check-circle">${isDone ? '✓' : ''}</div>
                  <span>${h.icon} ${h.title}</span>
                </div>
                <span style="font-weight:800;color:${isDone ? 'var(--green-d)' : 'var(--muted)'};">
                  ${isDone ? '今日已完成 ✨' : '點我打卡'}
                </span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      ${teacherCardHtml()}
      ${parentCardHtml()}
    `;
    bindTeacherCard();
    bindParentCard();

    wrap.querySelectorAll('.checkin-item').forEach(el => {
      el.addEventListener('click', () => {
        const hid = el.dataset.habit;
        if (todayChecks[hid]) {
          petSay('🐾 這一項今天已經打勾完成囉！明天繼續保持！', 'happy');
          return;
        }
        const habit = habits.find(x => x.id === hid);
        if (habit) openHonestyModal(habit);
      });
    });

  }

  function openHonestyModal(habit) {
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];

    openModal(`
      <div style="text-align:center;">
        <div style="font-size:3rem;">${petRow[1]}</div>
        <h3 style="margin:8px 0;">${petRow[2]}溫柔地問你：</h3>
        <div style="background:var(--gold-l);border:2px solid var(--line);border-radius:16px;padding:14px;font-size:1.15rem;font-weight:800;margin:12px 0;">
          「${habit.icon} ${habit.title}」<br>真的已經做到了嗎？
        </div>
        <p style="color:var(--muted);font-size:0.92rem;">
          誠實對自己負責是最棒的超能力！如果還沒做完，可以先去做完再回來打勾喔💛
        </p>
        <div style="display:flex;gap:10px;margin-top:16px;">
          <button class="btn btn-soft" id="btnHonestCancel" style="flex:1;">還沒，我先去做</button>
          <button class="btn btn-green" id="btnHonestConfirm" style="flex:1;">✨ 真的做到了！</button>
        </div>
      </div>
    `);

    document.getElementById('btnHonestCancel').addEventListener('click', () => {
      closeModal();
      petSay('🐾 沒問題！等你做完再回來找我打勾，我等你喔！', 'normal');
    });

    document.getElementById('btnHonestConfirm').addEventListener('click', () => {
      closeModal();
      const td = todayStr();
      if (!state.checkins) state.checkins = {};
      if (!state.checkins[td]) state.checkins[td] = {};
      const beforeCount = Object.keys(state.checkins[td]).length;
      state.checkins[td][habit.id] = true;
      state.totals.hw_done = (state.totals.hw_done || 0) + 1;
      addFullness(2);
      // 只留最近 60 天的打卡紀錄
      Object.keys(state.checkins).sort().slice(0, -60).forEach(k => { delete state.checkins[k]; });

      const starAward = beforeCount < CHECKIN_STAR_CAP ? 1 : 0;
      award(CHECKIN_XP, starAward, 'homework', `完成好習慣「${habit.title}」`, `好習慣打卡／${habit.title}`);
      renderCheckinTab();
    });
  }

  // ════════════════════════════════════════════════════════════════════
  //  v3.22.0：🎀 狗狗衣櫃（裝飾）—— 清單與畫法在 pet_wear.js
  //   原本 4 樣看親密度；新的用星星買一次永久擁有；聖誕、新年裝飾節日期間當天有學習就免費領
  // ════════════════════════════════════════════════════════════════════
  function wearInfo() {
    const td = todayStr();
    return {
      lv: maxDogLevel(),
      vip: !!(state.vip && state.vip.on),
      closet: state.pets.closet || {},
      today: td,
      learnedToday: ((state.history[td] || {}).xp || 0) > 0
    };
  }

  // 3D 夥伴在造型室戴了頭上／臉上的造型時，衣櫃同一個位置的裝飾會被藏起來（見 qqWear2D），
  // 學生按了只看到按鈕變粉紅色。covering：現在蓋住它的造型 { q, key, name }，沒有就是 null
  const WEAR_3D = { head: 'head_top', face: 'face' };
  function covering(slot) {
    const pid = state.pets.current, cf = C3D_PETS[pid], key = WEAR_3D[slot];
    if (!key || !c3dReady(pid)) return null;
    const id = c3dLook(pid).outfits[key];
    if (!id) return null;
    const o = window.Puppy3D.outfitsOf(cf.model).find(x => x.id === id);
    return { q: state.pets[cf.save], key, name: o ? o.name : '造型' };
  }
  // 戴上衣櫃的裝飾前，先把蓋住它的造型收起來；回傳要接在小狗話後面的說明
  function uncover(slot) {
    const cov = covering(slot);
    if (!cov) return '';
    delete cov.q.wear[cov.key];
    return `（先把造型「${cov.name}」收起來，才看得到）`;
  }

  // 按一下某個裝飾（或 'none:head' 拿掉那個位置）。回傳 true＝有改變
  // after：要用星星買時會先問，學生按「確定」買好後才呼叫（重畫畫面用）；bought：已經問過了
  function wearAction(id, after, bought) {
    const W = window.PuppyWear;
    if (!W || !id) return false;
    const w = W.worn(state.pets);
    if (id.startsWith('none:')) {
      const slot = id.slice(5);
      if (!(slot in w) || w[slot] === 'none') return false;
      w[slot] = 'none';
      W.syncAcc(state.pets);
      saveState();
      petSay('✨ 拿下來了，清爽一下！', 'normal');
      return true;
    }
    const r = W.BY_ID[id];
    if (!r) return false;
    const [, icon, name, slot, , val] = r;
    const st = W.status(id, wearInfo());
    const sea = W.SEASONS[st[1]] || {};
    if (st[0] === 'lv') {
      petSay(`🔒 「${name}」要狗狗親密度 Lv${val} 才能戴（現在 Lv${maxDogLevel()}）。一起學習就會解鎖！`, 'normal');
      return false;
    }
    if (st[0] === 'map') {
      petSay(`🗺️ 「${name}」是成長地圖的禮物：累積學習 ${val} 天（不用連續），到「🌟 今天」分頁領取！現在 ${learnDays()} 天。`, 'normal');
      return false;
    }
    if (st[0] === 'gift') {
      petSay(`🎁 「${name}」是連續登入禮物盒限定：連續兩天以上打開網站，禮物盒的轉盤就有機會抽到！`, 'normal');
      return false;
    }
    if (st[0] === 'claw') {
      petSay(`🕹️ 「${name}」要在同一天用夾娃娃機夾到 3 個盒子才會得到，可以戴 2 天！`, 'normal');
      return false;
    }
    if (st[0] === 'season') {
      petSay(`${sea.icon} 「${name}」是${sea.name}限定禮物，${sea.when}學習就能免費領喔！`, 'normal');
      return false;
    }
    if (st[0] === 'claim_wait') {
      petSay(`${sea.icon} ${sea.name}禮物「${name}」！今天先完成一項學習（英語、打字、心算、益智或打卡都可以），就能免費領取～`, 'normal');
      return false;
    }
    if (st[0] === 'star') {
      if ((state.stars || 0) < val) {
        petSay(`⭐ 「${name}」要 ${val} 顆星星，你現在有 ${state.stars || 0} 顆。繼續學習就能賺到喔！`, 'normal');
        return false;
      }
      if (!bought) {
        PuppyAsk(`要用 ⭐ ${val} 顆星星買「${icon} ${name}」嗎？\n\n買了就永遠是你的，換夥伴也能戴。`).then(y => { if (y && wearAction(id, null, true) && after) after(); });
        return false;
      }
      state.stars -= val;
      dayLogPlay(`狗狗衣櫃／買裝飾：${icon} ${name}`, val);
      state.pets.closet[id] = todayStr();
      state.shop_log = (state.shop_log || []).slice(-40).concat([[todayStr(), 'wear:' + id]]);
      w[slot] = id;
      const note = uncover(slot);
      W.syncAcc(state.pets);
      saveState();
      petSay(`🎉 買到「${name}」了！${icon} 謝謝你用努力換來的禮物！${note}`, 'happy');
      if (window.PuppyInteractive && window.PuppyInteractive.react) window.PuppyInteractive.react('pat');
      return true;
    }
    if (st[0] === 'claim') {
      state.pets.closet[id] = todayStr();
      w[slot] = id;
      const note = uncover(slot);
      W.syncAcc(state.pets);
      saveState();
      petSay(`🎁 ${sea.name}快樂！領到「${name}」${icon}，這個永遠是你的喔！${note}`, 'happy');
      if (window.PuppyInteractive && window.PuppyInteractive.react) window.PuppyInteractive.react('pat');
      return true;
    }
    if (st[0] !== 'ok') return false;
    if (w[slot] === id && !covering(slot)) {
      w[slot] = 'none';
      petSay(`✨ 把「${name}」拿下來了。`, 'normal');
    } else {
      w[slot] = id;
      const note = uncover(slot);
      petSay(`${icon} 換上「${name}」了！好看嗎？${note}`, 'happy');
    }
    W.syncAcc(state.pets);
    saveState();
    return true;
  }

  // 一個裝飾按鈕的狀態：[可不可以直接戴, 小字]
  function wearLabel(id, info, w) {
    const W = window.PuppyWear;
    const r = W.BY_ID[id];
    const st = W.status(id, info);
    const sea = W.SEASONS[st[1]] || {};
    if (st[0] === 'ok') return [true, w[r[3]] === id ? (covering(r[3]) ? '被造型蓋住' : '✓ 戴著') : ''];
    if (st[0] === 'lv') return [false, `🔒 Lv${st[1]}`];
    if (st[0] === 'star') return [false, `⭐ ${st[1]}`];
    if (st[0] === 'map') return [false, `🗺️ 第 ${st[1]} 天`];
    if (st[0] === 'gift') return [false, '🎁 禮物盒限定'];
    if (st[0] === 'claw') return [false, '🕹️ 一天夾 3 個'];
    if (st[0] === 'claim') return [false, '🎁 免費領'];
    if (st[0] === 'claim_wait') return [false, '🎁 學習後領'];
    if (st[0] === 'season') return [false, `${sea.icon} 節日限定`];
    return [false, ''];
  }

  // 衣櫃按鈕（圖鑑和百寶箱共用）；attr：按鈕上放代號的屬性；pre：代號前面要加的字
  function wearButtons(slot, attr, cls, pre) {
    const W = window.PuppyWear;
    if (!W) return '';
    pre = pre || '';
    const info = wearInfo();
    const w = W.worn(state.pets);
    const items = W.CATALOG.filter(r => r[3] === slot);
    const none = `<button class="chip-btn ${cls} ${w[slot] === 'none' ? 'pp-on' : ''}" ${attr}="${pre}none:${slot}">✨ 不戴</button>`;
    return none + items.map(r => {
      const [id, icon, name] = r;
      const [ok, small] = wearLabel(id, info, w);
      const on = w[r[3]] === id;
      const poor = !ok && r[4] === 'star' && (state.stars || 0) < r[5] ? ' chip-poor' : '';
      return `<button class="chip-btn ${cls} ${on ? 'pp-on' : ''}${ok ? '' : ' wr-locked'}${poor}" ${attr}="${pre}${id}" ${on ? 'aria-pressed="true"' : ''}>${icon} ${name}${small ? `<small>${small}</small>` : ''}</button>`;
    }).join('');
  }

  function seasonBanner() {
    const W = window.PuppyWear;
    if (!W) return '';
    const td = todayStr();
    const learned = ((state.history[td] || {}).xp || 0) > 0;
    return Object.keys(W.SEASONS).filter(k => W.inSeason(k, td)).map(k => {
      const s = W.SEASONS[k];
      return `<div class="wr-season">${s.icon} <b>${s.name}限定禮物開放中</b>（${s.when}）：${learned ? '今天已經學習過，可以免費領取！' : '今天完成一項學習，就能免費領取！'}領了永遠是你的。</div>`;
    }).join('');
  }

  function wardrobeHtml() {
    const W = window.PuppyWear;
    if (!W) return '';
    const info = wearInfo();
    const owned = W.CATALOG.filter(r => W.status(r[0], info)[0] === 'ok').length;
    return `
      <div class="section-title"><span>🎀 狗狗衣櫃（已擁有 ${owned} / ${W.CATALOG.length} 樣）</span></div>
      <p class="section-sub">頭上、臉上、脖子可以各戴一樣，換夥伴也會一起戴著（走來走去的狗狗也看得到）。
        原本的 4 樣看狗狗親密度解鎖；其他用學習賺到的 ⭐ 星星買一次，永遠是你的；🗺️ 是成長地圖的禮物（「🌟 今天」分頁）。</p>
      ${seasonBanner()}
      <div class="wr-wrap">
        <canvas id="wardrobePic" class="wr-pic" width="200" height="190" aria-label="試穿預覽"></canvas>
        <div class="wr-slots">
          ${W.SLOTS.map(([slot, label]) => `
            <div class="wr-slot"><div class="wr-slot-name">${label}</div>
              <div class="wr-items">${wearButtons(slot, 'data-wear', 'wr-btn')}</div></div>`).join('')}
        </div>
      </div>`;
  }

  function drawWardrobePic() {
    const cv = document.getElementById('wardrobePic');
    if (!cv) return;
    const { c } = sharpCanvas(cv);
    c.beginPath();
    c.arc(100, 102, 80, 0, Math.PI * 2);
    c.fillStyle = '#fff5e8';
    c.fill();
    drawDogOnCanvas(c, 100, 110, 60, state.pets.current || 'dog:威爾斯柯基', curWear(), 'happy', 0);
  }

  // ── v3.47.0：🐲 QQ龍造型室（圖鑑分頁）；v3.50.0 起虎斑喵、麻糬龍也各有一間 ──
  function c3dRoomHtml(pid) {
    const cf = C3D_PETS[pid];
    if (!c3dReady(pid) || !isPetUnlocked(pid)) return '';
    const lv = c3dLevel(pid);
    const look = c3dLook(pid);
    const outs = window.Puppy3D.outfitsOf(cf.model).filter(o => o.id in cf.outfitLv);
    const owned = outs.filter(o => c3dOutfitOk(pid, o.id)).length + cf.colors.filter(c => c3dColorOk(pid, c[0])).length;
    const colorBtns = cf.colors.map(([name, need]) => {
      const ok = c3dColorOk(pid, name), on = look.variant === name;
      const pal = window.Puppy3D.paletteOf(cf.model, name) || {};
      return `<button class="chip-btn wr-btn ${on ? 'pp-on' : ''}${ok ? '' : ' wr-locked'}" data-c3d="color:${name}" ${on ? 'aria-pressed="true"' : ''}><span class="pp-dot" style="background:${pal.main}"></span> ${name}${ok ? '' : `<small>🔒 Lv${need}</small>`}</button>`;
    }).join('');
    const slotRows = window.Puppy3D.SLOTS.map(slot => {
      const items = outs.filter(o => o.slot === slot).sort((a, b) => cf.outfitLv[a.id] - cf.outfitLv[b.id]);
      if (!items.length) return '';
      const cur = look.outfits[slot] || '';
      const none = `<button class="chip-btn wr-btn ${cur ? '' : 'pp-on'}" data-c3d="wear:${slot}:none">✨ 不戴</button>`;
      return `<div class="wr-slot"><div class="wr-slot-name">${window.Puppy3D.SLOT_NAMES[slot]}</div><div class="wr-items">${none}${items.map(o => {
        const ok = c3dOutfitOk(pid, o.id), on = cur === o.id;
        return `<button class="chip-btn wr-btn ${on ? 'pp-on' : ''}${ok ? '' : ' wr-locked'}" data-c3d="wear:${slot}:${o.id}" ${on ? 'aria-pressed="true"' : ''}>${o.icon} ${o.name}${ok ? '' : `<small>🔒 Lv${cf.outfitLv[o.id]}</small>`}</button>`;
      }).join('')}</div></div>`;
    }).join('');
    const nextNeed = Math.min(...cf.colors.map(c => c[1]).concat(Object.values(cf.outfitLv)).filter(n => n > lv));
    const total = outs.length + cf.colors.length;
    const subj = subjLabel(PETS.find(r => r[0] === pid), ['', '']);
    const fused = window.Puppy3D.isFused && window.Puppy3D.isFused(cf.model) ? '（🫧 融合造型）' : '';
    return `
      <div class="section-title"><span>${cf.icon} ${cf.name}造型室${fused}（${cf.name} 親密度 Lv${lv}｜已解鎖 ${owned} / ${total} 樣）</span></div>
      <p class="section-sub">顏色和造型跟著 <b>${cf.name}自己的親密度</b>解鎖，不用花星星。帶著 ${cf.name} 學習就會升級；牠的拿手科目是 ${subj[0]} ${subj[1]}，親密度 2 倍！
        ${isFinite(nextNeed) ? `下一批在 <b>Lv${nextNeed}</b> 解鎖。` : '全部都解鎖了，太厲害了！'}</p>
      <div class="wr-wrap">
        <canvas id="${cf.save === 'qq' ? 'qqRoomPic' : 'c3dRoomPic-' + cf.save}" class="wr-pic" width="200" height="210" aria-label="${cf.name}試穿預覽"></canvas>
        <div class="wr-slots">
          <div class="wr-slot"><div class="wr-slot-name">顏色</div><div class="wr-items">${colorBtns}</div></div>
          ${slotRows}
        </div>
      </div>`;
  }
  const qqRoomHtml = () => c3dRoomHtml(QQ_PID);

  function drawC3DRoomPic(pid) {
    const cf = C3D_PETS[pid];
    const cv = cf && document.getElementById(cf.save === 'qq' ? 'qqRoomPic' : 'c3dRoomPic-' + cf.save);
    if (!cv || !window.Puppy3D) return;
    const { c } = sharpCanvas(cv);
    c.beginPath();
    c.arc(100, 112, 84, 0, Math.PI * 2);
    c.fillStyle = cf.bg || '#eefaf4';
    c.fill();
    const look = c3dLook(pid);
    window.Puppy3D.drawStatic(c, cf.model, { cx: 100, bottom: 198, height: 168, expr: 'happy', pose: 'happy', yaw: 24, variant: look.variant, outfits: look.outfits, lineScale: 1 });
  }

  // cmd：color:名稱、wear:位置:代號、wear:位置:none；有改變回傳 true
  function c3dAction(pid, cmd) {
    const cf = C3D_PETS[pid];
    if (!cf) return false;
    if (!state.pets[cf.save]) normalizeC3D(state.pets);
    const q = state.pets[cf.save];
    const nm = cf.name;
    const parts = String(cmd || '').split(':');
    if (parts[0] === 'color') {
      const c = cf.colors.find(x => x[0] === parts[1]);
      if (!c) return false;
      if (!c3dColorOk(pid, c[0])) { petSay(`🔒 ${nm}的「${c[0]}」要 ${nm} 親密度 Lv${c[1]} 才會解鎖，帶著 ${nm} 一起學習吧！`, 'normal'); return false; }
      if (q.color === c[0]) return false;
      q.color = c[0];
      saveState();
      petSay(`🎨 ${nm}換成「${c[0]}」了！好看嗎？`, 'happy');
      return true;
    }
    if (parts[0] === 'wear') {
      const slot = parts[1], id = parts[2];
      if (!window.Puppy3D || !window.Puppy3D.SLOTS.includes(slot)) return false;
      if (id === 'none') {
        if (!q.wear[slot]) return false;
        delete q.wear[slot];
        saveState();
        return true;
      }
      const o = window.Puppy3D.outfitsOf(cf.model).find(x => x.id === id);
      if (!o || o.slot !== slot || !(id in cf.outfitLv)) return false;
      if (!c3dOutfitOk(pid, id)) { petSay(`🔒 ${o.icon} ${o.name}要 ${nm} 親密度 Lv${cf.outfitLv[id]} 才會解鎖，帶著 ${nm} 一起學習吧！`, 'normal'); return false; }
      if (q.wear[slot] === id) return false;
      q.wear[slot] = id;
      saveState();
      if (state.pets.current === pid) petSay(`${o.icon} ${nm}戴上「${o.name}」了！`, 'happy');
      return true;
    }
    return false;
  }
  const qqAction = cmd => c3dAction(QQ_PID, cmd);

  function bindWardrobe(box, rerender) {
    if (!box) return;
    drawWardrobePic();
    box.querySelectorAll('[data-wear]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (wearAction(btn.dataset.wear, rerender)) rerender();
      });
    });
  }

  // ════════════════════════════════════════════════════════════════════
  //  分頁 3：📖 寵物圖鑑與配件
  // ════════════════════════════════════════════════════════════════════
  // v3.53.0：🖼 我的立牌相框裡的兩個按鈕（有圖片時多一個「拿掉」）
  // v3.114.0：按鈕移到圖的下面（才不會蓋住造型），多一個「換造型」
  function standeeBtnsHtml() {
    const skin = '<button type="button" class="stn-btn stn-skin-btn" data-stn-open="1">🎨 換造型</button>';
    // v3.53.1：要有輸入同步碼（雲端登入）才能放照片，照片也只在登入時出現（老師 12-09）；換造型不用登入
    if (!window.PuppyStandee.canUse()) return `<div class="stn-btns">${skin}<button type="button" class="stn-btn" data-standee="login" title="到「同步碼」那一頁登入">🔑 輸入同步碼才能放照片</button></div>`;
    const has = window.PuppyStandee.has();
    return `<div class="stn-btns">${skin}
        <button type="button" class="stn-btn" data-standee="camera">📷 拍照</button>
        <button type="button" class="stn-btn" data-standee="file">🖼️ 上傳圖片</button>
        ${has ? '<button type="button" class="stn-btn stn-clear" data-standee="clear" title="拿掉照片，換回笑臉">✕ 拿掉照片</button>' : ''}</div>`;
  }
  function setStandeeSkin(id) {
    if (!window.PuppyStandee.isSkin(id)) return false;
    state.pets.standee = id;
    saveState();
    renderDexTab();
    updatePetSidebar();
    return true;
  }
  if (window.PuppyStandee) window.PuppyStandee.setSkinSource(() => state && state.pets && state.pets.standee);
  // v3.165.1：顯示卡重開後（電腦睡醒最常見），把存著的寵物圖丟掉重畫；其他遊戲的畫布收到 resize 也會自己重設
  window.addEventListener('puppy-redraw', () => {
    try {
      if (window.Puppy3D && window.Puppy3D.redraw) window.Puppy3D.redraw();
      if (window.PuppyStandee) window.PuppyStandee.redraw();
      window.dispatchEvent(new Event('resize'));
      if (activeTab === 'dex') renderDexTab();
      updatePetSidebar(); drawPetStage();
    } catch (e) { /* 忽略 */ }
  });
  if (window.PuppyStandee) window.PuppyStandee.onChange(() => {
    try { if (activeTab === 'dex') renderDexTab(); updatePetSidebar(); } catch (e) { /* 忽略 */ }
  });

  function usePet(pid) {   // 換上一隻夥伴
    if (petAway()) return awaySay();
    state.pets.current = pid;
    const row = PETS.find(x => x[0] === pid) || PETS[0];
    saveState();
    petSay(`${row[1]} 我是${row[2]}！一起開心地學習吧！`, 'happy');
    if (window.PuppyInteractive) window.PuppyInteractive.react('pat');   // v3.15.1：走動的狗狗也跟著換，跳一下
    updatePetSidebar();
    if (activeTab === 'dex') renderDexTab();
  }

  function renderDexTab() {
    const wrap = document.getElementById('tab-dex');
    const curPet = state.pets.current || 'dog:威爾斯柯基';

    wrap.innerHTML = `
      <div class="card-box">
        <div class="section-title">
          <span>📖 寵物圖鑑（不抽卡，努力就能解鎖！）</span>
          <button class="btn btn-purple" id="btnDexCard" style="min-height:38px;padding:6px 14px;">🪪 我的寵物卡</button>
        </div>
        <p class="section-sub">帶著夥伴學習牠的「拿手科目」，經驗值 +25%、親密度 2 倍！換夥伴時親密度都會保留不會歸零。</p>

        <div class="dex-grid">
          ${PETS.map(p => {
            const [pid, icon, name, subjKey, condKey, condDesc] = p;
            const unlocked = isPetUnlocked(pid);
            const [got, need] = condProgress(condKey);
            const pts = (state.pets.bond && state.pets.bond[pid]) || 0;
            const lv = bondLevel(pts);
            const subj = subjLabel(p, ['⏱', '專注']);
            const isCurrent = pid === curPet;
            return `
              <div class="dex-card ${unlocked ? '' : 'locked'}">
                <div class="dex-pic-wrap"><canvas class="dex-pic ${unlocked ? '' : 'dex-pic-locked'}" data-pic="${pid}" width="160" height="128" aria-label="${unlocked ? name : '還沒解鎖'}"></canvas>${unlocked ? '' : '<span class="dex-pic-lock">🔒</span>'}</div>${unlocked && pid === 'standee' && window.PuppyStandee ? standeeBtnsHtml() : ''}
                <div style="font-weight:800;font-size:1.08rem;margin-top:4px;">${unlocked ? name : `？？？ (${name})`}</div>
                <div style="font-size:0.86rem;color:var(--muted);margin:4px 0;">
                  拿手：${subj[0]} ${subj[1]}
                </div>
                ${unlocked ? `
                  <div style="font-weight:800;color:var(--pink);font-size:0.92rem;margin:6px 0;" data-bond="${pid}">${bondText(pts)}</div>
                  <button class="btn ${isCurrent ? 'btn-green' : 'btn-soft'}" data-use-pet="${pid}" style="width:100%;min-height:40px;" ${isCurrent ? 'disabled' : ''}>
                    ${isCurrent ? '✓ 目前陪伴中' : '換上牠'}
                  </button>
                ` : `
                  <div style="font-size:0.84rem;margin:6px 0;">條件：${condDesc}（${got} / ${need}）</div>${condKey === 'chess2' ? chessStatusHtml() : ''}
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((got / Math.max(1, need)) * 100)}%;background:var(--purple);"></div></div>
                `}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card-box" id="wardrobeBox">${wardrobeHtml()}</div>
      ${Object.keys(C3D_PETS).filter(pid => c3dReady(pid) && isPetUnlocked(pid)).sort((a, b) => (b === curPet) - (a === curPet))
        .map(pid => `<div class="card-box" id="${C3D_PETS[pid].save === 'qq' ? 'qqRoomBox' : 'c3dRoom-' + C3D_PETS[pid].save}" data-room="${pid}">${c3dRoomHtml(pid)}</div>`).join('')}
    `;

    // v3.15.1：每一張卡片畫出那一隻的樣子（沒解鎖的是剪影）
    wrap.querySelectorAll('canvas[data-pic]').forEach(cv => {
      try {
        const { c, w, h } = sharpCanvas(cv);
        // v3.22.0：目前陪伴中的那一隻戴著衣櫃裡的裝飾
        const wearHere = cv.dataset.pic === curPet && isPetUnlocked(curPet) ? curWear() : 'none';
        drawDogOnCanvas(c, w / 2, h / 2 + 14, 44, cv.dataset.pic, wearHere, 'normal', 0);
      } catch (e) { /* 忽略 */ }
    });
    const skinBtn = wrap.querySelector('[data-stn-open]');
    if (skinBtn) skinBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      window.PuppyStandee.openPicker(curPet === 'standee' ? curWear() : null, (id, name) => {
        const y = document.body.scrollTop;
        setStandeeSkin(id);
        document.body.scrollTop = y;
        petSay(curPet === 'standee' ? `🎨 立牌換成「${name}」了！` : `🎨 立牌換成「${name}」了！按「換上牠」，牠就會陪你走來走去喔！`, 'happy');
      });
    });
    // v3.53.0：🖼 我的立牌：📷 拍照、🖼️ 上傳圖片
    wrap.querySelectorAll('[data-standee]').forEach(btn => btn.addEventListener('click', async ev => {
      ev.stopPropagation();
      const mode = btn.dataset.standee;
      if (mode === 'login') { switchTab('transfer'); petSay('🔑 在這裡輸入同步碼登入以後，就可以幫立牌拍照、上傳圖片囉！', 'happy'); return; }
      if (mode === 'clear') {
        if (!await PuppyAsk('要拿掉立牌裡的照片，換回笑臉嗎？')) return;
        window.PuppyStandee.clear();
        petSay('🖼 立牌換回笑臉了。', 'normal');
        return;
      }
      window.PuppyStandee.pick(mode, (ok, err) => {
        if (ok) petSay('🖼 立牌換好了！到「寵物圖鑑」按「換上牠」，牠就會陪你走來走去喔！', 'happy');
        else if (err) petSay('😢 ' + err, 'normal');
      });
    }));
    wrap.querySelectorAll('[data-use-pet]').forEach(btn => {
      btn.addEventListener('click', () => {
        usePet(btn.dataset.usePet);
      });
    });

    bindWardrobe(document.getElementById('wardrobeBox'), () => renderDexTab());
    // v3.47.0：QQ龍造型室（v3.50.0 起每一隻 3D 夥伴各一間）
    wrap.querySelectorAll('[data-room]').forEach(box => {
      const pid = box.dataset.room;
      drawC3DRoomPic(pid);
      box.querySelectorAll('[data-c3d]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (c3dAction(pid, btn.dataset.c3d)) {
            const y = document.body.scrollTop;
            renderDexTab();
            document.body.scrollTop = y;
          }
        });
      });
    });

    const cardBtn = document.getElementById('btnDexCard');
    if (cardBtn) cardBtn.addEventListener('click', () => openPetCardModal());
  }

  // ════════════════════════════════════════════════════════════════════
  //  分頁 4：📦 同步碼（登入）、備份與還原（支援跨平板／電腦 study_save.json）
  // ════════════════════════════════════════════════════════════════════
  function encodeTransferCode() {
    state.sig = sigOf(state);
    const json = JSON.stringify(state);
    return 'PUPPY3:' + btoa(unescape(encodeURIComponent(json)));
  }

  function decodeTransferCode(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    const body = /^PUPPY[23]:/.test(clean) ? clean.slice(7) : clean;
    const json = decodeURIComponent(escape(atob(body)));
    return JSON.parse(json);
  }

  function renderTransferTab() {
    const wrap = document.getElementById('tab-transfer');
    const backups = listDailyBackups();
    const lastExport = state.settings.last_export || '';

    wrap.innerHTML = `
      <div id="a2hsBox" hidden></div>
      <div id="cloudBox" hidden></div>
      <details class="card-box" id="bkBox">
        <summary style="cursor:pointer;font-weight:800;min-height:32px;line-height:32px;">🧰 備份與還原（老師或家長用）</summary>
        <p class="section-sub" style="margin-top:10px;">
          有登入同步碼的話，進度會自動存到雲端，平常不用做這裡的事。<strong>沒有登入</strong>的話，進度只存在這一台，換裝置或想留一份時，請下載備份檔。
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-blue" id="btnDownloadJson">💾 下載備份檔 (study_save.json)</button>
          <label class="btn btn-soft" style="cursor:pointer;">
            📂 選擇備份檔匯入（電腦版的也可以）
            <input type="file" id="fileImportJson" accept=".json" style="display:none;">
          </label>
        </div>
        <p class="section-sub" style="margin:8px 0 0;">${lastExport ? `上次下載備份檔：${lastExport}。` : '你還沒有下載過備份檔。'}</p>

        <hr style="border:none;border-top:2px dashed var(--line);margin:18px 0;">
        <div style="font-weight:800;margin-bottom:6px;">🗂 自動備份（每天一份，保留 7 天）</div>
        <p class="section-sub">紀錄出問題時，可以還原成某一天的樣子。自動備份存在這台裝置的瀏覽器裡，<strong>清除瀏覽器資料時會一起消失</strong>。</p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${backups.length ? backups.map(b => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:#fff;">
              <div><strong>${b.day}${b.day === todayStr() ? '（今天）' : ''}</strong>
                <span style="color:var(--muted);font-size:0.9rem;">　⭐ ${b.stars}　經驗值 ${b.xp}　🔥 ${b.streak} 天</span></div>
              <button class="btn btn-soft" data-restore-day="${b.day}" style="min-height:38px;padding:4px 14px;">還原</button>
            </div>`).join('') : '<div class="section-sub" style="margin:0;">目前還沒有備份（學習一次之後就會有）。</div>'}
        </div>

        <hr style="border:none;border-top:2px dashed var(--line);margin:18px 0;">
        <div style="font-weight:800;margin-bottom:6px;">📥 以前抄下來的搬家碼（PUPPY3 開頭的一長串）</div>
        <textarea id="transferInBox" aria-label="舊的搬家碼" placeholder="在此貼上 PUPPY3:..." style="width:100%;height:60px;border-radius:14px;border:2px solid var(--line);padding:10px;font-family:monospace;font-size:0.85rem;"></textarea>
        <button class="btn btn-soft" id="btnImportCode" style="margin-top:8px;">讀取搬家碼還原</button>
      </details>
      <p class="section-sub" style="text-align:center;">《汪汪小精靈 學習小伙伴》網頁版 ${APP_VERSION}（建置 ${APP_BUILD}）</p>
    `;

    // v3.38.0：不是從主畫面圖示打開時，建議「加到主畫面」（a2hs.js）；v3.106.0 移到最上方
    if (window.PuppyA2HS) { try { window.PuppyA2HS.render(document.getElementById('a2hsBox'), 'student'); } catch (e) { /* 忽略 */ } }

    if (window.PuppyCloud) { try { window.PuppyCloud.render(document.getElementById('cloudBox')); } catch (e) { /* 忽略 */ } }
    if (window.PuppyVIP) { try { window.PuppyVIP.render(wrap); } catch (e) { /* 忽略 */ } }   // v3.15.0：版本號下面的淡色 🔑
    wrap.querySelectorAll('[data-restore-day]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const day = btn.dataset.restoreDay;
        if (!await PuppyAsk(`要把學習紀錄換成 ${day} 的備份嗎？\n\n現在的紀錄會被換掉。`)) return;
        if (restoreDaily(day)) {
          petSay(`🗂 已經還原成 ${day} 的紀錄了！`, 'normal');
          renderTransferTab();
        } else {
          PuppyAsk.tell('這份備份讀不出來，沒有還原。');
        }
      });
    });

    document.getElementById('btnDownloadJson').addEventListener('click', () => {
      state.sig = sigOf(state);
      const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `study_save_${todayStr()}.json`;
      a.click();
      state.settings.last_export = todayStr();
      saveState();
      petSay('💾 備份檔已經下載好囉！這個檔案也可以直接放進電腦版使用！', 'happy');
    });

    document.getElementById('btnImportCode').addEventListener('click', async () => {
      const val = document.getElementById('transferInBox').value.trim();
      if (!val) return;
      try {
        const imported = decodeTransferCode(val);
        await applyImportedData(imported);
      } catch (e) {
        PuppyAsk.tell('搬家碼格式不正確，請確認是否完整複製喔！');
      }
    });

    document.getElementById('fileImportJson').addEventListener('change', ev => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const imported = JSON.parse(reader.result);
          await applyImportedData(imported);
        } catch (e) {
          PuppyAsk.tell('檔案格式不正確，請選擇有效的 study_save.json！');
        }
      };
      reader.readAsText(f, 'utf-8');
    });
  }

  async function applyImportedData(imported, noAsk) {
    if (!imported || typeof imported !== 'object' || Array.isArray(imported)) {
      PuppyAsk.tell('這不是學習小伙伴的紀錄，沒有匯入。');
      return;
    }
    // 只接受簽章正確的紀錄（桌面版 v3.2.0 以後的 study_save.json、網頁版 v3.3.0 以後的搬家碼和備份檔）
    if (checkSig(imported) !== 'ok') {
      PuppyAsk.tell('這份紀錄沒有通過檢查（可能是舊版產生的、沒有複製完整，或內容被改過），所以沒有匯入。\n\n請在原本的裝置上更新到最新版，重新下載備份檔再試一次。');
      return;
    }
    const mine = (state.xp_total || 0) > 0
      ? `這台裝置現在的紀錄（⭐ ${state.stars}、經驗值 ${state.xp_total}）會被換掉。\n` : '';
    if (!noAsk && !await PuppyAsk(`${mine}要匯入的紀錄：⭐ ${imported.stars || 0}、經驗值 ${imported.xp_total || 0}。\n\n確定要匯入嗎？`)) return;
    state = mergeData(imported);
    saveState();
    petSay('🎉 學習紀錄已經成功搬過來囉！', 'happy');
    renderTransferTab();
    return true;
  }

  // ════════════════════════════════════════════════════════════════════
  //  商店與寵物卡彈窗
  // ════════════════════════════════════════════════════════════════════
  function openModal(html) {
    const bd = document.getElementById('modalBackdrop');
    const card = document.getElementById('modalCard');
    card.innerHTML = html;
    bd.classList.add('open');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  function openShopModal() {
    openModal(`
      <div class="section-title">
        <span>🥣 星星獎勵商店（擁有 ⭐ ${state.stars}）</span>
        <button class="btn btn-soft" id="btnCloseModal" style="min-height:36px;padding:4px 12px;">✕</button>
      </div>
      <p class="section-sub">認真學習賺到的星星，可以買好吃的飼料、玩具或親密度蛋糕犒賞夥伴喔！</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${SHOP.map(([id, icon, name, cost, desc]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border:2px solid var(--line);border-radius:16px;background:#fff;">
            <div>
              <div style="font-weight:800;font-size:1.05rem;">${icon} ${name}</div>
              <div style="font-size:0.86rem;color:var(--muted);">${desc}</div>
            </div>
            <button class="btn btn-orange" data-buy="${id}" ${state.stars < cost ? 'disabled style="opacity:0.45;"' : ''}>
              ${isVip() && ITEMS[id] ? '👑 免費' : `⭐ ${cost}`}
            </button>
          </div>
        `).join('')}
      </div>
    `);

    document.getElementById('btnCloseModal').addEventListener('click', closeModal);
    document.querySelectorAll('[data-buy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buy;
        const item = SHOP.find(s => s[0] === id);
        if (!item || state.stars < item[3]) return;
        const [, icon, name, cost] = item;
        const pid = state.pets.current || 'dog:威爾斯柯基';
        if (ITEMS[id]) {
          // 餵食和玩具：和百寶箱同一套規則（扣星星、飽足度、親密度 +2）
          if (useItem(id)) closeModal(); else openShopModal();
          return;
        }

        if (id === 'freeze' && (state.streak.freeze || 0) >= 2) {
          PuppyAsk.tell('連續天數保護卡最多可以存 2 張喔！');
          return;
        }

        state.stars -= cost;
        dayLogPlay(`商店／${icon} ${name}`, cost);
        if (id === 'cake') {
          const cakeRes = addBond(15, pid);
          addFullness(10);
          const cakeRow = PETS.find(p => p[0] === pid) || PETS[0];
          if (!announceBond(cakeRes, cakeRow[2])) petSay('🍰 哇！是親密度蛋糕！太好吃了，親密度 +15！', 'happy');
        } else if (id === 'freeze') {
          state.streak.freeze = (state.streak.freeze || 0) + 1;
          petSay('🧊 獲得 1 張連續天數保護卡！', 'happy');
        }
        state.shop_log = (state.shop_log || []).slice(-40).concat([[todayStr(), id]]);
        saveState();
        openShopModal();
      });
    });
  }

  function openPetCardModal() {
    openModal(`
      <div class="section-title">
        <span>🪪 我的學習夥伴卡</span>
        <button class="btn btn-soft" id="btnCloseModal" style="min-height:36px;padding:4px 12px;">✕</button>
      </div>
      <div style="text-align:center;">
        <canvas id="petCardCanvas" width="560" height="340" style="max-width:100%;height:auto;border-radius:20px;"></canvas>
        <p style="font-size:0.86rem;color:var(--muted);margin:8px 0;">
          圖片只存在你的裝置裡，不會上傳。可以存成圖片拿給老師或家人看喔！
        </p>
        <button class="btn btn-purple" id="btnSaveCardPng" style="width:100%;">💾 下載寵物卡圖片 (PNG)</button>
      </div>
    `);

    document.getElementById('btnCloseModal').addEventListener('click', closeModal);
    const cv = document.getElementById('petCardCanvas');
    drawPetCardCanvas(cv);

    document.getElementById('btnSaveCardPng').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = `我的寵物卡_${todayStr()}.png`;
      a.click();
      petSay('🪪 寵物卡圖片已經存好囉！', 'happy');
    });
  }

  function drawPetCardCanvas(cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const pid = state.pets.current || 'dog:威爾斯柯基';
    const petRow = PETS.find(p => p[0] === pid) || PETS[0];
    const pts = (state.pets.bond && state.pets.bond[pid]) || 0;
    const bp = bondProgress(pts);
    const subj = subjLabel(petRow, ['⏱', '專注讀書']);
    const unlockedCount = PETS.filter(p => isPetUnlocked(p[0])).length;

    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, W, H);

    // 紫色頂欄
    ctx.fillStyle = '#7a6bd1';
    ctx.fillRect(0, 0, W, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Microsoft JhengHei UI", sans-serif';
    ctx.fillText('🪪 學習夥伴卡', 24, 38);
    ctx.font = '14px "Microsoft JhengHei UI", sans-serif';
    ctx.fillStyle = '#e5e0fb';
    ctx.fillText(todayStr(), W - 110, 38);

    // 左側夥伴圖
    ctx.beginPath();
    ctx.arc(114, 166, 76, 0, Math.PI * 2);
    ctx.fillStyle = '#f6efff';
    ctx.fill();
    drawDogOnCanvas(ctx, 114, 170, 56, pid, curWear(), 'happy', 0);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3b32';
    ctx.font = 'bold 20px "Microsoft JhengHei UI", sans-serif';
    ctx.fillText(`${petRow[1]} ${petRow[2]}`, 114, 272);
    ctx.fillStyle = '#9b8b7e';
    ctx.font = '13px "Microsoft JhengHei UI", sans-serif';
    ctx.fillText(`拿手：${subj[0]} ${subj[1]}`, 114, 298);

    // 右側學習數據
    ctx.textAlign = 'left';
    const x0 = 230;
    ctx.fillStyle = '#7a6bd1';
    ctx.font = 'bold 16px "Microsoft JhengHei UI", sans-serif';
    ctx.fillText('我的學習成果與夥伴', x0, 96);

    ctx.fillStyle = '#e5679a';
    ctx.font = 'bold 22px "Microsoft JhengHei UI", sans-serif';
    ctx.fillText(`💕 親密度 Lv${bp.lv} (${pts} pt)`, x0, 130);

    const stats = [
      ['🔥 連續學習', `${(state.streak && state.streak.n) || 0} 天（最長 ${(state.streak && state.streak.best) || 0} 天）`],
      ['✅ 自我打卡', `累計 ${(state.totals && state.totals.hw_done) || 0} 項好習慣`],
      ['📗 熟練單字', `${(state.totals && state.totals.words_known) || 0} 個單字`],
      ['🐾 圖鑑收集', `${unlockedCount} / ${PETS.length} 隻夥伴`]
    ];
    stats.forEach(([k, v], i) => {
      const y = 178 + i * 32;
      ctx.fillStyle = '#9b8b7e';
      ctx.font = '14px "Microsoft JhengHei UI", sans-serif';
      ctx.fillText(k, x0, y);
      ctx.fillStyle = '#4a3b32';
      ctx.font = 'bold 15px "Microsoft JhengHei UI", sans-serif';
      ctx.fillText(v, x0 + 110, y);
    });

    ctx.strokeStyle = '#7a6bd1';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }

  // ── 切換分頁與事件綁定 ──
  const PET_TABS = ['today', 'checkin', 'dex', 'transfer'];
  // v3.104.0：打字練習的按鈕都在 💻 電腦教室首頁。捷徑（今天任務、故事、賺時間）先到那一區；
  // 小畫家畫到一半時不打斷，直接開打字的關卡畫面。goTyping('zy') 之類可以直接開某一種
  function goTyping(k) {
    if (k) {
      // 打不開時一定要讓學生和老師看得到原因，不可以按了沒反應
      let bad = '';
      try { window.PuppyTyping.open(k); switchTab('typing'); } catch (e) { bad = String((e && e.message) || e); }
      const tp = document.getElementById('tab-typing');
      if (!bad && !(tp && tp.style.display === 'block' && tp.firstElementChild)) bad = '畫面沒有出現';
      if (bad) {
        if (window.PuppyDiag) window.PuppyDiag.note('打字 ' + k + ' ' + bad);
        PuppyAsk.tell(`打字練習打不開。請重新整理網頁再試一次。\n\n還是不行，請把這個畫面拍給老師看：\n${bad.slice(0, 120)}\n${APP_VERSION}（${APP_BUILD}）${window.PuppyDiag ? window.PuppyDiag.text() : ''}`);
      }
    }
    else if (window.PuppyPaint && window.PuppyPaint.home && window.PuppyPaint.home('pcCatType')) switchTab('computer');
    else switchTab('typing');
  }
  // v3.136.0：直接打開檢定的填寫頁（登入視窗的按鈕、老師給的連結）
  function openExam(kind) {
    const P = window.PuppyPaint; if (!P || !P.openExam || P.inExam()) return;
    const RX = kind === 'read' && window.PuppyZhRead && window.PuppyZhRead._t.EX; if (kind === 'read' && (!RX || RX.isPlaying())) return;   // v3.138.0：閱讀評量
    const LX = /^(go)?lib(low|mid|high)?$/.exec(kind), LM = window.PuppyZhLib; if (LX && (!LM || !LM.EXM || LM.EXM.isPlaying())) return;   // v3.143.0：圖書館探險隊、點燈任務
    if (window.PuppyCloud && window.PuppyCloud.skip) window.PuppyCloud.skip();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ }
    if (RX) { switchTab('mandarin'); window.PuppyMandarin.open('read'); const x = document.getElementById('rdExam'); if (x) x.scrollIntoView({ block: 'center' }); return; }
    if (LX) { switchTab('mandarin'); window.PuppyMandarin.open('lib'); if (LX[1]) LM.goBand(LX[2]); else LM.openExam(LX[2]); return; }
    switchTab('computer'); P.openExam(kind);
  }
  // v3.147.0：老師給的生字範圍（#zi=h4a.7.8-10-3-012）
  function openZi() {
    if (!window.PuppyZi || !window.PuppyZi.want() || document.body.classList.contains('ty-exam')) return;
    if (window.PuppyCloud && window.PuppyCloud.skip) window.PuppyCloud.skip();
    switchTab('mandarin'); window.PuppyMandarin.open('zi'); window.PuppyZi.fromLink();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ }
  }
  function openBi() {   // v3.150.0
    if (document.body.classList.contains('ty-exam') || window.PuppyStroke.isOpen()) return;
    if (window.PuppyCloud && window.PuppyCloud.skip) window.PuppyCloud.skip();
    window.PuppyStroke.fromLink(); switchTab('mandarin'); window.PuppyMandarin.open('bi');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ }
  }
  window.addEventListener('hashchange', () => { const k = window.PuppyExams && window.PuppyExams.want(); if (k) openExam(k); else { openZi(); if (window.PuppyCurl && window.PuppyCurl.want()) window.PuppyCurl.open(true); if (window.PuppyStroke && window.PuppyStroke.want()) openBi(); } });
  // v3.171.0：'english'＝直接到英語單字闖關（今天的任務、故事、夾娃娃機）；'lang'＝外語教室大廳
  const goTab = t => {
    if (t === 'typing') return goTyping();
    if ((t === 'english' || t === 'lang') && window.PuppyLang) { if (t === 'lang' || !window.PuppyLang.isPlaying()) window.PuppyLang.setView(t === 'lang' ? 'home' : 'words'); return switchTab('english'); }
    return switchTab(t);
  };
  function switchTab(tab, sure) {
    // v3.164.1（學生回報）：電腦教室考到一半，不小心按到別的分頁會直接交卷 → 先問一聲
    if (!sure && activeTab === 'computer' && tab !== 'computer' && inComputerExam()) {
      if (!window.PuppyAsk.open) window.PuppyAsk('考試還沒做完喔！換到別的地方會直接交卷，不能再回來改。確定要交卷離開嗎？').then(yes => { if (yes) switchTab(tab, true); });
      return;
    }
    // v3.7.6：打字測驗模式中（含測驗結束等老師解除），不能切到別的分頁
    if (tab !== 'typing' && window.PuppyTyping && window.PuppyTyping.isExam && window.PuppyTyping.isExam()) tab = 'typing';
    // v3.10.0：先記下原本在哪一頁，離開打字頁時才會正確收起（原本先改 activeTab，這行永遠不會成立）
    if (window.PuppyTyping && activeTab === 'typing' && tab !== 'typing') window.PuppyTyping.hide();
    // v3.34.0：益智挑戰、互動實驗室也要在改 activeTab 之前收起（原本寫在後面永遠不成立）
    if (window.PuppyPuzzle && activeTab === 'puzzle' && tab !== 'puzzle') window.PuppyPuzzle.hide();
    if (window.PuppyLab && activeTab === 'lab' && tab !== 'lab') window.PuppyLab.hide();
    if (window.PuppyPaint && window.PuppyPaint.hide && activeTab === 'computer' && tab !== 'computer') window.PuppyPaint.hide();   // v3.80.0：💻 電腦教室
    if (window.PuppyMath && window.PuppyMath.hideSym && activeTab === 'math' && tab !== 'math') window.PuppyMath.hideSym();   // v3.45.0：數學教室裡的對稱魔法工坊
    if (window.PuppyMandarin && activeTab === 'mandarin' && tab !== 'mandarin') window.PuppyMandarin.hide();   // v3.95.0：📚 國語教室
    if (window.PuppyLang && activeTab === 'english' && tab !== 'english') window.PuppyLang.hide();   // v3.171.0：🌍 外語教室
    if (window.PuppyArt && activeTab === 'art' && tab !== 'art') window.PuppyArt.hide();   // v3.174.0：🎪 綜合教室
    activeTab = tab;
    foldPet(false);
    ['today', 'english', 'checkin', 'typing', 'math', 'mandarin', 'art', 'puzzle', 'lab', 'computer', 'dex', 'transfer'].forEach(t => {
      const pane = document.getElementById('tab-' + t);
      if (pane) pane.style.display = t === tab ? 'block' : 'none';
    });
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === (tab === 'typing' ? 'computer' : tab));   // v3.104.0：打字在電腦教室裡
    });
    // v3.21.0：學習活動時（英語、打字、心算、益智）收起左邊狗狗區和走動的狗狗，只在打卡、圖鑑、搬家碼顯示
    document.body.classList.toggle('pet-hidden', PET_TABS.indexOf(tab) < 0);
    if (window.PuppyGrow) window.PuppyGrow.paint();   // v3.136.0：平板的森林只在「今天」
    if (tab === 'english') renderEnglishTab();
    if (tab === 'today' && window.PuppyToday) window.PuppyToday.show();
    updateTodayBadge();
    if (tab === 'checkin') renderCheckinTab();
    if (tab === 'dex') renderDexTab();
    if (tab === 'transfer') renderTransferTab();
    if (tab === 'typing' && window.PuppyTyping) window.PuppyTyping.show();
    if (tab === 'math' && window.PuppyMath) window.PuppyMath.show();
    if (tab === 'mandarin' && window.PuppyMandarin) window.PuppyMandarin.show();
    if (tab === 'art' && window.PuppyArt) window.PuppyArt.show();
    if (tab === 'puzzle' && window.PuppyPuzzle) window.PuppyPuzzle.show();
    if (tab === 'lab' && window.PuppyLab) window.PuppyLab.show();
    if (tab === 'computer' && window.PuppyPaint && window.PuppyPaint.show) window.PuppyPaint.show();
    if (window.PuppyPlaytime) window.PuppyPlaytime.refresh();   // v3.39.0：⏰ 益智挑戰上面的時間列
    if (tab !== 'english') syncFocusMode();
  }

  const inComputerExam = () => { const P = window.PuppyPaint; return !!(P && P.inExam && P.inExam()); };

  function initEvents() {
    window.addEventListener('beforeunload', ev => { if (inComputerExam()) { ev.preventDefault(); ev.returnValue = ''; } });   // v3.164.1：考到一半按到重新整理或關掉，瀏覽器會先問
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === 'english' && activeTab === 'english' && window.PuppyLang && !currentQuiz && !window.PuppyLang.isPlaying()) window.PuppyLang.setView('home');   // v3.171.0：再按一次回大廳
        if (btn.dataset.tab === 'art' && activeTab === 'art' && window.PuppyArt) { window.PuppyArt.home(); return; }   // v3.174.0：再按一次回大廳
        switchTab(btn.dataset.tab);
      });
    });

    // v3.66.1（老師 12-17）：年級選單的「體驗版」＝用新分頁打開小狗樂園；年級不變，原本這一頁留著
    window.PuppyParkOpen = () => { const w = window.open('./park.html', 'puppyPark'); if (!w) location.href = './park.html'; };
    document.getElementById('gradeSelect').addEventListener('change', ev => {
      if (ev.target.value === 'park') { ev.target.value = state.grade || 'mid'; window.PuppyParkOpen(); return; }
      state.grade = ev.target.value;
      if (state.grade === 'low' || state.grade === 'mid') state.eng.track = 'kid';
      if (state.grade === 'jh') state.eng.track = 'jh1';
      if (state.grade === 'sh') state.eng.track = 'sh3';
      saveState();
      if (activeTab === 'english') renderEnglishTab();
    });

    const touchPet = () => {
      if (petAway()) { awaySay(); return; }
      const pid = state.pets.current || 'dog:威爾斯柯基';
      const row = PETS.find(p => p[0] === pid) || PETS[0];
      const lines = [
        `${row[1]} 嘿嘿，被摸頭好舒服喔！繼續加油！`,
        `${row[1]} 我最喜歡陪你一起讀書了！`,
        `${row[1]} 累了的話，深呼吸一下再繼續喔！`
      ];
      petSay(lines[Math.floor(Math.random() * lines.length)], 'happy');
      if (window.PuppyInteractive) {
        const acts = ['belly_rub', 'paw', 'play_paws', 'dance', 'roll'].filter(trickOk);
        window.PuppyInteractive.command(acts[Math.floor(Math.random() * acts.length)]);
      }
    };

    document.getElementById('petCanvasWrap').addEventListener('click', touchPet);
    document.getElementById('btnPetFold').addEventListener('click', ev => foldPet(ev.currentTarget.getAttribute('aria-expanded') !== 'true'));
    document.getElementById('btnPetTouch').addEventListener('click', touchPet);
    // v3.12.0 SEL：🌈 心情小站
    if (window.PuppySEL) {
      const pr = PETS.find(p => p[0] === state.pets.current) || PETS[0];
      window.PuppySEL.mount({
        getState: () => state,
        award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
        say: (text, mood) => { petSay(text, mood === 'happy' ? 'happy' : 'normal'); try { if (window.PuppyInteractive) window.PuppyInteractive.say(text, mood === 'happy' ? 'happy' : 'normal', mood === 'sad' ? '#7a6bd1' : '#2fa86b'); } catch (e) { /* 忽略 */ } },
        petName: () => (PETS.find(p => p[0] === state.pets.current) || pr)[2],
        petIcon: () => (PETS.find(p => p[0] === state.pets.current) || pr)[1],
        isDog: () => String(state.pets.current || 'dog:').startsWith('dog:'),
        grade: () => state.grade
      });
      const mb = document.getElementById('btnOpenMood');
      if (mb) mb.addEventListener('click', () => window.PuppySEL.station());
    }
    // v3.13.0 🎡 連續學習轉盤
    if (window.PuppyWheel) {
      const cur = () => PETS.find(p => p[0] === state.pets.current) || PETS[0];
      window.PuppyWheel.mount({
        petName: () => cur()[2],
        petIcon: () => cur()[1],
        dog: kind => { try { if (window.PuppyInteractive && window.PuppyInteractive.react) window.PuppyInteractive.react(kind); } catch (e) { /* 忽略 */ } },
        feed: () => { addFullness(15); saveState(); }
      });
      wheelSoon(4000);      // 重新整理後，如果今天該轉還沒轉，也會掉下來
    }
    // v3.13.0 ⛶ 全螢幕
    (function setupFullscreen() {
      const b = document.getElementById('btnFullscreen');
      if (!b) return;
      const de = document.documentElement;
      const can = !!(de.requestFullscreen || de.webkitRequestFullscreen);
      const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
      const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
      if (standalone) { b.hidden = true; return; }       // 從主畫面打開的已經是全螢幕
      const paint = () => { b.textContent = isFs() ? '⤡ 縮小' : '⛶ 全螢幕'; b.title = isFs() ? '離開全螢幕' : '全螢幕顯示'; b.setAttribute('aria-label', b.title); };
      b.addEventListener('click', () => {
        if (!can) {
          openModal(`<div class="section-title"><span>⛶ 全螢幕</span><button class="btn btn-soft" id="btnCloseModal" style="min-height:36px;padding:4px 12px;">✕</button></div>
            <p>iPhone 的瀏覽器不能把網頁變成全螢幕，可以這樣做：</p>
            <ol style="line-height:1.9;"><li>按 Safari 下面的「分享」按鈕 <b>⎙</b></li><li>選「<b>加入主畫面</b>」</li><li>之後從主畫面的 🐶 圖示打開，就是全螢幕了</li></ol>
            <p class="section-sub">學習進度不會不見，一樣存在這支手機。</p>`);
          document.getElementById('btnCloseModal').addEventListener('click', closeModal);
          return;
        }
        try {
          if (isFs()) { PuppyShell.off = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); }   // 學生自己縮小：不再自動全螢幕
          else { PuppyShell.off = false; PuppyShell.want = true; (de.requestFullscreen || de.webkitRequestFullscreen).call(de); }
        } catch (e) { /* 瀏覽器不讓：就不動 */ }
      });
      document.addEventListener('fullscreenchange', paint);
      document.addEventListener('webkitfullscreenchange', paint);
      paint();
    })();
    document.getElementById('btnOpenShop').addEventListener('click', openShopModal);
    document.getElementById('btnOpenCard').addEventListener('click', openPetCardModal);
    document.getElementById('modalBackdrop').addEventListener('click', ev => {
      if (ev.target.id === 'modalBackdrop') closeModal();
    });

    const peekBtn = document.getElementById('btnTogglePeek');
    if (peekBtn) {
      peekBtn.addEventListener('click', () => {
        if (!window.PuppyInteractive) return;
        const isPeek = window.PuppyInteractive.togglePeek();
        userPeek = isPeek;
        autoPeek = false;
        peekBtn.textContent = isPeek ? '👁 角落守候中' : '👁 自由走動中';
        petSay(isPeek ? '🐾 我乖乖坐在右下角陪你讀書，不擋住題目喔！' : '🐾 太棒了！我可以在畫面上自由散步跑跳囉！', 'happy');
      });
    }

    // 支援 Chromebook / 電腦鍵盤快速答題
    window.addEventListener('keydown', ev => {
      if (!currentQuiz || activeTab !== 'english') return;
      if (['1', '2', '3', '4'].includes(ev.key) && !currentQuiz.answered) {
        const idx = parseInt(ev.key, 10) - 1;
        const btn = document.querySelector(`.choice-btn[data-idx="${idx}"]`);
        if (btn) btn.click();
      } else if (ev.key === 'Enter') {
        const nxt = document.getElementById('btnNextQuestion') || document.getElementById('btnIntroNext');
        if (nxt) nxt.click();
      }
    });

    // v3.164.0：有新版時告訴學生（update.js）。考試中不出現；玩到一半只放上面的小標籤；停在「今天」一分鐘沒動、或切到別的畫面又沒在玩，就自己換
    if (window.PuppyUpdate) window.PuppyUpdate.host({
      exam: () => { const P = window.PuppyPaint, R = window.PuppyZhRead, L = window.PuppyZhLib; return document.body.classList.contains('ty-exam') || !!(P && P.inExam && P.inExam()) || !!(R && R._t.EX && R._t.EX.isPlaying()) || !!(L && L.EXM && L.EXM.isPlaying()) || !!(window.PuppyQuiz && window.PuppyQuiz.isOpen()); },
      busy: () => busyNow() || !!document.getElementById('cloudOverlay') || activeTab === 'computer' || !!(window.PuppyLab && window.PuppyLab.isPlaying()) || !!(window.PuppyPaint && window.PuppyPaint.isPlaying && window.PuppyPaint.isPlaying()),
      auto: idle => activeTab !== 'transfer' && (idle >= 1e9 || (activeTab === 'today' && idle > 60000)),   // 同步碼頁可能正在等信裡的驗證碼，不要自己換
      slot: () => (window.innerWidth >= 700 ? document.querySelector('.topbar .brand') : null)   // 手機上面放不下，改放左下角
    });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // 啟動
  initVocab();
  // v3.135.0：🎓 學習等級、「我的資料」視窗（me.js）
  if (window.PuppyMe) {
    window.PuppyMe.mount({
      getState: () => state, openModal, closeModal, topPet: () => maxBondPet(), days: () => learnDays(),
      pet: () => {
        const pid = state.pets.current || PETS[0][0], r = PETS.find(p => p[0] === pid) || PETS[0];
        return Object.assign({ pid, icon: r[1], name: r[2] }, bondProgress(parseInt((state.pets.bond || {})[pid], 10) || 0));
      },
      grade: () => { const g = document.getElementById('gradeSelect'); return g && g.selectedOptions[0] ? g.selectedOptions[0].textContent : ''; }
    });
  }
  // v3.136.0：🌳 網頁外觀跟著努力成長（grow.js）
  if (window.PuppyGrow) {
    window.PuppyGrow.mount({
      getState: () => state, save: () => saveState(), days: () => learnDays(), tab: () => activeTab,
      who: () => { const C = window.PuppyCloud; return C && C.on && C.signedIn() ? C._t.who() : '我的名牌'; }
    });
  }
  if (window.PuppyInteractive) window.PuppyInteractive.init();
  initEvents();
  // v3.15.0：🐾 寵物互動（petplay.js）、🔑 VIP 驗證碼（vip.js，只存雜湊）
  if (window.PuppyPetPlay) {
    window.PuppyPetPlay.mount({
      getState: () => state,
      save: () => { saveState(); if (activeTab === 'dex') renderDexTab(); },
      useItem: k => useItem(k),
      setPlayTab: k => { playTab = k; renderPlayground(); },
      petSay: (msg, mood) => petSay(msg, mood || 'normal'),
      redraw: () => drawPetStage(),
      maxDogLevel: () => maxDogLevel(),
      isPetUnlocked: pid => isPetUnlocked(pid),
      wearAction: (id, after) => wearAction(id, () => { after(); renderPlayground(); }),          // v3.22.0：衣櫃
      wearButtons: (slot, attr, cls, pre) => wearButtons(slot, attr, cls, pre),
      ITEMS, DOG_ACC, DOG_COAT, PETS, QQ_PID,
      qqColor: () => window.Puppy3D && (window.Puppy3D.paletteOf(QQ_MODEL, qqLook().variant) || {}).main,   // v3.47.0
      C3D_PIDS: Object.keys(C3D_PETS).filter(pid => c3dReady(pid) && PETS.some(p => p[0] === pid)),   // v3.50.0：3D 夥伴（QQ龍、虎斑喵、麻糬龍）
      c3dColor: pid => c3dReady(pid) && (window.Puppy3D.paletteOf(C3D_PETS[pid].model, c3dLook(pid).variant) || {}).main
    });
  }
  if (window.PuppyVIP) {
    window.PuppyVIP.mount({
      getState: () => state,
      save: () => saveState(),
      sha256: s => sha256Hex(s),
      today: () => todayStr(),
      petSay: msg => petSay(msg, 'happy'),
      refresh: () => { checkNewUnlocks(); saveState(); refreshView(); },
      PETS, BOND_LV, HEART_MAX
    });
  }
  initPlayground();
  // v3.5.0 英打練習：紀錄放在 state.typing，獎勵走同一個 award()
  if (window.PuppyTyping) {
    window.PuppyTyping.mount(document.getElementById('tab-typing'), {
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'normal'),
      // v3.9.4：認真練習 5 分鐘的骨頭餅乾：飽足 +15、親密度 +2
      treat: (n, todayN) => {
        const k = Math.max(1, n || 1);
        addFullness(15 * k);
        const res = addBond(2 * k);
        saveState();
        const name = (PETS.find(r => r[0] === state.pets.current) || [])[2] || '狗狗';
        if (!announceBond(res, name)) petSay(`🦴 謝謝你認真練習打字！${name} 吃到骨頭餅乾了，好好吃～（今天 ${todayN}／3）`, 'happy');
      },
      focus: () => syncFocusMode(),
      hub: () => { if (activeTab !== 'typing') return; if (window.PuppyPaint && window.PuppyPaint.home) window.PuppyPaint.home('pcCatType'); switchTab('computer'); },   // v3.104.0
      dayStreak: (key) => { if (key === 'zhty') dayStreak(key); }   // v3.77.0：練中文打字（樹懶慢慢）
    });
  }
  // v3.10.0：🧮 心算挑戰（v3.45.0 分頁改名「數學教室」）
  if (window.PuppyMath) {
    if (window.PuppyCurl) window.PuppyCurl.mount({ getState: () => state, save: () => saveState(), award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path) });   // v3.148.0：🥌 冰壺大師
    window.PuppyMath.mount(document.getElementById('tab-math'), {
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      focus: () => syncFocusMode(),
      mathCorrect: n => { state.totals.math_correct = (state.totals.math_correct || 0) + Math.max(0, n || 0); },
      // v3.75.0：完成一回數學關卡（有拿到星星）→ 微笑酷卡的解鎖次數 +1；v3.77.0：5、6 年級的課另外記（可樂瓶小子）
      mathRun: gr => mathRunCount(gr)
    });
  }
  // v3.42.0：🧱 數學教具箱（畫在心算挑戰分頁裡）
  if (window.PuppyMathKit) {
    window.PuppyMathKit.mount({
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'happy')
    });
  }
  // v3.79.0：🧩 複合圖形的面積（數學教室裡的新課程）
  if (window.PuppyArea) {
    window.PuppyArea.mount({
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'happy')
    });
  }
  // v3.44.0：🎁 連續登入禮物盒（連續第 2 天起，打開網站自己跳出來）
  if (window.PuppyGift) {
    window.PuppyGift.mount({
      getState: () => state,
      save: () => saveState(),
      // 只加星星，不算「今天有學習」（不影響連續學習天數、故事、轉盤）
      addStars: (n, text) => {
        state.stars = (state.stars || 0) + n;
        state.totals.stars_earned = (state.totals.stars_earned || 0) + n;
        ledgerAdd(n, 0);
        dayLogAdd('連續登入禮物盒', n, n);
        saveState();
        updatePetSidebar();
        petSay(`✨ ${text}`, 'happy');
      },
      giveWear: id => {
        const W = window.PuppyWear;
        const r = W && W.BY_ID[id];
        if (!r) return false;
        state.pets.closet[id] = todayStr();
        W.worn(state.pets)[r[3]] = id;
        W.syncAcc(state.pets);
        saveState();
        updatePetSidebar();
        return true;
      },
      wearOf: id => (window.PuppyWear && window.PuppyWear.BY_ID[id]) || null,
      ITEMS,
      petName: () => (PETS.find(r => r[0] === state.pets.current) || PETS[0])[2],
      dog: kind => { try { if (window.PuppyInteractive && window.PuppyInteractive.react) window.PuppyInteractive.react(kind); } catch (e) { /* 忽略 */ } },
      noPopup: SELFTEST,
      busy: () => wheelBusy() || !!(window.PuppyWheel && window.PuppyWheel.isOpen()),
      refresh: () => { try { renderPlayground(); updatePetSidebar(); if (activeTab === 'dex') renderDexTab(); } catch (e) { /* 忽略 */ } }
    });
  }
  // v3.63.0：📝 線上測驗（老師在教師頁出題，學生點清單或輸入號碼作答，不登入也可以；老師一鍵發星星）
  if (window.PuppyQuiz) {
    window.PuppyQuiz.mount({
      test: SELFTEST || /[?&]apptest=1/.test(location.search),
      getState: () => state,
      save: () => saveState(),
      login: () => (window.PuppyCloud && window.PuppyCloud.on && window.PuppyCloud.meta()) || null,
      goLogin: () => { switchTab('transfer'); petSay('🔑 在這裡登入，登入好會自動回到線上測驗！', 'happy'); },
      tcode: () => { const i = [0, 1].find(k => tsJoined(k)); return i === undefined ? '' : tsT(i).tcode; },
      who: () => (state.typing && state.typing.who) || {},
      setWho: w => { if (!state.typing || typeof state.typing !== 'object') state.typing = {}; state.typing.who = w; saveState(); },
      // 老師發的星星：+5 經驗值，和老師蓋章一樣，1⭐ 也加益智遊戲時間 1 分鐘
      award: (n, title) => {
        award(5, n, 'homework', `老師發星星：${title}`, `線上測驗（${title}）`);
        try { if (window.PuppyPlaytime) window.PuppyPlaytime.addBonus(n); } catch (e) { /* 忽略 */ }
      },
      busy: () => wheelBusy() || !!document.querySelector('.cloud-ask, #cloudOverlay'),
      say: msg => petSay(msg, 'happy'),
      refresh: () => { try { updatePetSidebar(); if (['today', 'checkin'].includes(activeTab)) switchTab(activeTab); } catch (e) { /* 忽略 */ } }
    });
  }
  // v3.61.0：🕹️ 夾娃娃機（英語新關卡 3 次、舊關卡 1 次、老師蓋章最多 10 次，都是夾到就結束）
  if (window.PuppyClaw) {
    window.PuppyClaw.mount({
      getState: () => state,
      save: () => saveState(),
      addStars: (n, text) => {
        state.stars = (state.stars || 0) + n;
        state.totals.stars_earned = (state.totals.stars_earned || 0) + n;
        ledgerAdd(n, 0);
        dayLogAdd('夾娃娃機', n, n);
        saveState();
        updatePetSidebar();
        petSay(`✨ ${text}`, 'happy');
      },
      giveWear: id => {
        const W = window.PuppyWear, r = W && W.BY_ID[id];
        if (!r) return false;
        state.pets.closet[id] = todayStr();
        W.worn(state.pets)[r[3]] = id;
        W.syncAcc(state.pets);
        saveState();
        updatePetSidebar();
        return true;
      },
      ITEMS,
      setHead: id => {
        const W = window.PuppyWear;
        if (!W) return;
        const ok = W.BY_ID[id] && W.BY_ID[id][3] === 'head' && W.status(id, wearInfo())[0] === 'ok';
        W.worn(state.pets).head = ok ? id : 'none';
        W.syncAcc(state.pets);
        updatePetSidebar();
      },
      say: msg => petSay(msg, 'normal'),
      goEnglish: () => goTab('lang'),
      refresh: () => { try { renderPlayground(); updatePetSidebar(); if (['today', 'english', 'checkin', 'dex', 'computer'].includes(activeTab)) switchTab(activeTab); } catch (e) { /* 忽略 */ } }   // v3.84.0：電腦教室也要更新（小畫家送的夾娃娃機）
    });
  }
  // v3.171.0：🌍 外語教室（lang.js）：大廳、英語句子教室……；獎勵和英語單字闖關一樣
  if (window.PuppyLang) {
    window.PuppyLang.mount(document.getElementById('tab-english'), {
      getState: () => state, save: () => saveState(), test: SELFTEST || /[?&]apptest=1/.test(location.search),
      active: () => activeTab === 'english', ttsOn: () => !!state.settings.tts,
      say: msg => petSay(msg, 'normal'), sync: () => syncFocusMode(),
      claw: () => (window.PuppyClaw ? window.PuppyClaw.bannerHtml(true) : ''),
      words: () => renderWords(document.getElementById('tab-english')),
      wordsText: () => { const n = (state.totals || {}).eng_lessons || 0; return n ? `🏆 過關 ${n} 關` : '從這裡開始吧！'; },
      finish: r => langFinish(r)
    });
  }
  // v3.174.0：🎪 綜合教室（artroom.js）：音樂創作
  if (window.PuppyArt) {
    window.PuppyArt.mount(document.getElementById('tab-art'), {
      getState: () => state, save: () => saveState(), active: () => activeTab === 'art', say: msg => petSay(msg, 'normal'),
      who: () => { const m = window.PuppyCloud && window.PuppyCloud.meta(); return m ? String(m.sync || m.email || m.acct) : ''; },
      finish: r => (r.room === 'tw' ? langFinish(r) : theoryFinish(r)),
      test: SELFTEST || /[?&]apptest=1/.test(location.search), ttsOn: () => !!state.settings.tts, sync: () => syncFocusMode(), family: () => familyPrize()   // v3.184.1：閩南語教室用
    });
  }
  // v3.43.0：📖 汪汪冒險故事（卡片在「🌟 今天」分頁）
  if (window.PuppyStory) {
    window.PuppyStory.mount({
      getState: () => state,
      save: () => saveState(),
      learnedToday: () => ((state.history[todayStr()] || {}).xp || 0) > 0,
      petSay: msg => petSay(msg, 'happy'),
      refresh: () => { if (activeTab === 'today' && window.PuppyToday) window.PuppyToday.show(); updateTodayBadge(); },
      go: t => {
        if (String(t).startsWith('kit:')) { switchTab('math'); if (window.PuppyMath && window.PuppyMath.openKit) window.PuppyMath.openKit(t.slice(4)); }
        else if (t === 'mood') { if (window.PuppySEL) window.PuppySEL.station(); }
        else goTab(t);
      }
    });
  }
  // v3.101.0：🐞 回報問題（送到雲端；確認真的有問題就領獎）
  if (window.PuppyBug) {
    window.PuppyBug.mount({
      test: SELFTEST || /[?&]apptest=1/.test(location.search),
      getState: () => state, save: () => saveState(), ver: () => `${APP_VERSION}（${APP_BUILD}）`,
      login: () => (window.PuppyCloud && window.PuppyCloud.on && window.PuppyCloud.meta()) || null,
      goLogin: () => { switchTab('transfer'); petSay('🔑 登入以後，回到「今天」就可以回報問題了！', 'happy'); },
      addStars: (n, text) => {
        state.stars = (state.stars || 0) + n;
        state.totals.stars_earned = (state.totals.stars_earned || 0) + n;
        ledgerAdd(n, 0); dayLogAdd('回報問題的獎勵', n, n); saveState(); updatePetSidebar(); petSay(`✨ ${text}`, 'happy');
      },
      busy: () => wheelBusy() || !!document.querySelector('.cloud-ask, #cloudOverlay'),
      say: msg => petSay(msg, 'happy'),
      refresh: () => { updatePetSidebar(); if (activeTab === 'today' && window.PuppyToday) window.PuppyToday.show(); }
    });
  }
  // v3.23.0：🌟 今天（錯題複習本……）
  if (window.PuppyToday) {
    window.PuppyToday.mount(document.getElementById('tab-today'), {
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: (msg, mood) => petSay(msg, mood || 'happy'),
      engReview: () => engReviewInfo(),
      learnDays: () => learnDays(),
      learnedToday: () => ((state.history[todayStr()] || {}).xp || 0) > 0,
      // v3.24.0：成長地圖的裝飾禮物：放進衣櫃並戴上
      giveWear: id => {
        const W = window.PuppyWear;
        const r = W && W.BY_ID[id];
        if (!r) return false;
        state.pets.closet[id] = todayStr();
        W.worn(state.pets)[r[3]] = id;
        W.syncAcc(state.pets);
        saveState();
        updatePetSidebar();
        if (window.PuppyInteractive && window.PuppyInteractive.react) window.PuppyInteractive.react('pat');
        return true;
      },
      wearOf: id => (window.PuppyWear && window.PuppyWear.BY_ID[id]) || null,
      isVip: () => !!(state.vip && state.vip.on),
      petName: () => (PETS.find(r => r[0] === state.pets.current) || PETS[0])[2],
      goEnglishReview: () => { switchTab('english'); startReviewSession(); },
      goMathReview: () => { switchTab('math'); if (window.PuppyMath && !window.PuppyMath.startReview()) window.PuppyMath.show(); },
      switchTab: t => goTab(t)
    });
  }
  // v3.26.0：⚔️ 雙人同機對戰（從「今天」分頁開始）
  if (window.PuppyDuel) {
    window.PuppyDuel.mount({
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: (msg, mood) => petSay(msg, mood || 'normal'),
      refresh: () => { if (activeTab === 'today') switchTab('today'); },
      // 英語對戰用的字：先用學過的字，不夠再補目前路線前面的字
      vocabPool: () => {
        if (!vocabDB) return [];
        const seen = new Set(), out = [];
        const add = id => {
          const w = vocabDB.byid[id];
          if (!w || seen.has(w.id)) return;
          const en = String(w.w || '').split('/')[0].trim(), zh = shortGloss(w);
          if (!en || !zh) return;
          seen.add(w.id); out.push({ w: en, z: zh });
        };
        Object.keys(state.eng.words || {}).forEach(k => add(parseInt(k, 10)));
        if (out.length < 30) ((vocabDB.tracks[state.eng.track || 'kid'] || []).slice(0, 60)).forEach(add);
        return out;
      }
    });
  }
  // v3.103.0：🎪 挑戰遊樂場（翻牌、分類、排順序、找單字；從「今天」分頁開始；1 人，或同一台 2～4 人同時玩）
  if (window.PuppyArcade) {
    window.PuppyArcade.mount({
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: (msg, mood) => petSay(msg, mood || 'normal'),
      refresh: () => { if (activeTab === 'today') switchTab('today'); },
      // mine＝先用這位學生學過的字；用號碼的牌每台要一樣，只能用固定的前 200 個基礎單字
      words: mine => {
        if (!vocabDB) return [];
        const ids = (vocabDB.tracks.kid || []).slice(0, 200), seen = new Set(), out = [];
        const add = id => {
          const w = vocabDB.byid[id];
          if (!w || seen.has(w.id)) return;
          const en = String(w.w || '').split('/')[0].trim(), zh = shortGloss(w);
          if (en && zh) { seen.add(w.id); out.push({ w: en, z: zh }); }
        };
        if (mine) Object.keys(state.eng.words || {}).forEach(k => add(parseInt(k, 10)));
        if (out.length < 40) ids.forEach(add);
        return out;
      }
    });
  }
  // v3.39.0：⏰ 益智遊戲每日時間（要在益智挑戰之前掛上）
  if (window.PuppyPlaytime) {
    window.PuppyPlaytime.mount({
      getState: () => state,
      save: () => saveState(),
      petSay: msg => petSay(msg, 'happy'),
      switchTab: t => goTab(t),
      level: () => maxBondLevel(),   // v3.40.0：親密度等級（所有夥伴裡最高的）
      topPet: () => maxBondPet()     // v3.86.1：最高親密度是哪一隻（時間條寫出名字）
    });
  }
  // v3.119.0：🐾 寵物作客（掃 QR 去同學的平板玩；要在益智挑戰之前掛上；v3.169.0 起第一個按鈕是汪汪遊樂場、第二個是寵物作客）
  if (window.PuppyVisit && window.PuppyStage) {
    // 寵物代號寫在 QR 裡，用了就不要改；新增寵物要在這裡補一個
    const CODES = { 威爾斯柯基: 'wales', 奶油柯基: 'cream', 黑頭三色柯基: 'tri', 柴犬: 'shiba', 米格魯: 'beagle', 哈士奇: 'husky', 大麥町: 'dalma', 巧克力拉布拉多: 'lab' };
    const list = {};
    PETS.forEach(([pid, , name]) => {
      const cf = C3D_PETS[pid], code = cf ? cf.save : pid === 'standee' ? 'standee' : CODES[pid.slice(4)];
      if (!code) return;
      const outs = cf && window.Puppy3D && window.Puppy3D.has(cf.model) ? window.Puppy3D.outfitsOf(cf.model) : [];
      list[pid] = { code, name, variants: cf ? cf.colors.map(c => c[0]) : [], outfits: Object.fromEntries(outs.map(o => [o.id, o.slot])) };
    });
    window.PuppyVisit.mount({
      list,
      vip: () => isVip(),   // v3.121.0：老師展示用
      clawGive: key => { const C = window.PuppyClaw, c = state.claw; return !!C && !(c && c.tx && c.tx[key] !== undefined) && C.extraGive(key, 1); },   // v3.123.0：代幣 1 枚＝夾 1 次，一天最多 1 枚
      clawOpen: () => window.PuppyClaw && window.PuppyClaw.open(),
      getState: () => state,
      save: () => saveState(),
      petSay: msg => petSay(msg, 'happy'),
      nameOf: pid => (list[pid] || {}).name || '同學的夥伴',
      guest: () => !!(window.PuppyPlaytime && window.PuppyPlaytime.guest()),
      // 現在這一隻的樣子
      look: () => {
        const pid = list[state.pets.current] ? state.pets.current : PETS[0][0];
        return Object.assign({ pid, wear: Object.assign({}, curWear()), skin: window.PuppyStandee ? window.PuppyStandee.skin() : '' }, c3dLook(pid));
      },
      // v3.120.0：🏠 我的家擺什麼：全部從現有的紀錄算，不另外存；「我的立牌」有學生照片，不掛在牆上
      home: () => {
        const t = state.totals || {}, GA = window.PuppyGacha, PW = window.PuppyWear, P = window.PuppyPaint, SK = window.PuppyScratch, star = (state.scr && state.scr.star) || {};
        const figs = {}, got = (state.gacha && state.gacha.figs) || {}, bond = state.pets.bond || {}, closet = state.pets.closet || {}, cl = chessStatus(), days = learnDays();
        Object.keys(got).forEach(k => { if (got[k]) figs[k] = 1; });
        const sets = GA ? GA._t.SETS.map(s => ({ name: s.name, color: s.color, figs: s.figs })) : [];
        const wears = PW ? PW.CATALOG.filter(r => r[4] !== 'lv' && r[4] !== 'claw') : [];
        const open = PETS.map(p => p[0]).filter(isPetUnlocked);
        const d = {
          allPals: PETS.map(p => p[0]).filter(p => p !== 'standee'), allWear: wears.map(r => [r[1], r[2], r[4] === 'star']),
          sets, figs, palAll: PETS.length - 1, pals: open.filter(p => p !== 'standee').sort((a, b) => (+bond[b] || 0) - (+bond[a] || 0)),
          pal: (c, x, y, r, pid) => drawDogOnCanvas(c, x, y, r, pid, 'none', 'happy', 0),
          wear: wears.filter(r => closet[r[0]]).sort((a, b) => String(closet[b[0]]).localeCompare(String(closet[a[0]]))).map(r => [r[1], r[2], r[4] === 'star']), wearAll: wears.length,
          dolls: Math.floor(+(state.claw && state.claw.n) || 0),
          cups: cl.map(c => [c.ico, c.name + '高手', c.ok, `${c.name}：小教室學完，再贏狗狗 ${CHESS_WINS} 次`]).concat([
            ['🧩', '積木大師', !!(SK && SK.LESSONS) && SK.LESSONS.every(l => l.ch > 9 || star[l.id]), 'Scratch 積木教室第 1 到 9 章全部過關'], ['🗺️', '小小探險家', days >= 20, '累積學習 20 天']]),
          eng: t.eng_lessons || 0, math: t.math_runs || 0, hw: t.hw_done || 0, days, streak: (state.streak && state.streak.best) || 0, stamps: t.teacher_stamps || 0,
          paint: Object.keys((state.paintc && state.paintc.star) || {}).filter(k => state.paintc.star[k]).length, paintAll: P && P.LESSONS ? P.LESSONS.length : 20,
          stars: Math.max(t.stars_earned || 0, state.stars || 0)
        };
        return isVip() ? window.PuppyHome.demo(d, 1) : d;   // 超級 VIP：全部擺滿給學生看，不寫進紀錄
      },
      // 能力簿看的數字
      stats: () => {
        const t = state.totals || {}, K = window.PuppyScratch, star = (state.scr && state.scr.star) || {}, n = o => Object.keys(o || {}).filter(k => o[k]).length;
        return {
          xp: state.xp_total || 0, stars: Math.max(t.stars_earned || 0, state.stars || 0), eng: t.eng_lessons || 0, hw: t.hw_done || 0, math: t.math_runs || 0,
          lab: labTaskCounts().filter(x => x.done >= 3).length, type: typingTotals().rounds, days: learnDays(), streak: (state.streak && state.streak.best) || 0,
          paint: n(state.paintc && state.paintc.star), figs: n(state.gacha && state.gacha.figs),
          ch: K && K.CHAPTERS ? K.CHAPTERS.map(c => { const L = K.LESSONS.filter(l => l.ch === c.n); return [L.filter(l => star[l.id]).length, L.length || 1]; }) : []
        };
      },
      // 只加星星，不算「今天有學習」（和連續登入禮物盒一樣）
      addStars: (n, why) => {
        state.stars = (state.stars || 0) + n;
        state.totals.stars_earned = (state.totals.stars_earned || 0) + n;
        ledgerAdd(n, 0);
        dayLogAdd('寵物作客／' + why, n, n);
        saveState();
        updatePetSidebar();
      }
    });
  }
  // v3.14.0：🧩 益智挑戰（魔術方塊）
  if (window.PuppyPuzzle) {
    window.PuppyStitchPet = () => state.pets.current || '';   // v3.179.0：十字繡把現在的夥伴排最前面
    window.PuppyPuzzle.mount(document.getElementById('tab-puzzle'), {
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'happy'),
      learnDays: () => learnDays(),   // v3.135.0：解答鈕的條件
      won: () => { checkNewUnlocks(); saveState(); },   // v3.113.0：沒有星星的那一盤也要檢查解鎖
      hubCard: hub => chessCardHtml(hub), hubCardDraw: el => drawChessDuo(el.querySelector('#cduoCv'), 0, false),
      focus: () => syncFocusMode()
    });
  }
  // v3.80.0：💻 電腦教室（🎨 小畫家魔法學院）
  if (window.PuppyPaint && window.PuppyPaint.mountTab) {
    window.PuppyPaint.mountTab(document.getElementById('tab-computer'), {
      goTyping: k => goTyping(k),
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'happy')
    });
  }
  // v3.34.0：🔬 互動實驗室（槓桿、電路、光、透鏡、對稱魔法工坊）
  if (window.PuppyLab) {
    window.PuppyLab.mount(document.getElementById('tab-lab'), {
      getState: () => state,
      save: () => saveState(),
      award: (xp, stars, subj, text, path) => award(xp, stars, subj, text, path),
      petSay: msg => petSay(msg, 'happy'),
      focus: () => syncFocusMode()
    });
  }
  // v3.99.0：🎰 國語扭蛋機（國語教室過關、複習集能量才能轉）
  if (window.PuppyGacha) {
    window.PuppyGacha.mount({
      getState: () => state, save: () => saveState(), today: () => todayStr(), ITEMS,
      addStars: (n, text) => {
        state.stars = (state.stars || 0) + n;
        state.totals.stars_earned = (state.totals.stars_earned || 0) + n;
        ledgerAdd(n, 0); dayLogAdd('國語扭蛋機', n, n); saveState(); updatePetSidebar(); petSay(`✨ ${text}`, 'happy');
      },
      // v3.117.0：重複的公仔換經驗值。只加總經驗值，不算「今天有學習」
      addXp: (n, text) => {
        state.xp_total = (state.xp_total || 0) + n;
        ledgerAdd(0, n); petSay(`✨ ${text}`, 'happy'); checkNewUnlocks(); saveState(); updateTopBar(); updatePetSidebar();
      },
      refresh: () => { updatePetSidebar(); if (activeTab === 'mandarin' && window.PuppyMandarin.atHome()) window.PuppyMandarin.home(); }
    });
  }
  if (window.PuppyMandarin) window.PuppyMandarin.mount(document.getElementById('tab-mandarin'), { goZy: () => goTyping('zy') });   // v3.95.0
  updateTopBar();
  updatePetSidebar();
  greetWithMemory();
  if (saveWarning) petSay(saveWarning, 'normal');
  // v3.27.1：老師決定一打開先停在「🌟 今天」（原本是英語闖關）
  if (window.PuppyTyping && window.PuppyTyping.isExam && window.PuppyTyping.isExam()) switchTab('typing');
  else if (window.PuppyExams && window.PuppyExams.want()) openExam(window.PuppyExams.want());   // v3.136.0：#exam=paint 直接打開檢定
  else if (window.PuppyZi && window.PuppyZi.want()) openZi();
  else if (window.PuppyCurl && window.PuppyCurl.want()) { if (window.PuppyCloud && window.PuppyCloud.skip) window.PuppyCloud.skip(); switchTab('math'); window.PuppyCurl.open(true); }   // v3.148.0：老師試玩
  else if (window.PuppyStroke && window.PuppyStroke.want()) openBi();   // v3.150.0：老師給的筆順隨堂測驗（#bi=h4a.7.8-10）
  else goTab(location.hash === '#typing' ? 'typing' : (window.PuppyToday ? 'today' : 'english'));
  const START_TAB = activeTab;
  setInterval(() => { tickFullness(); updatePetSidebar(); }, 60000);
  // v3.3.2：離開頁面時把今天的自動備份更新成最新；並請瀏覽器不要自動清掉這個網站的資料
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      const txt = lsGet(STORAGE_KEY);
      if (txt && !cloudShared()) dailySnapshot(txt, true);
    }
  });
  // v3.9.0：給雲端同步（cloud.js）用的介面
  const STASH_KEY = STORAGE_KEY + '.stash';
  function cloudCopy() {
    const c = JSON.parse(JSON.stringify(state));
    if (c.typing && typeof c.typing === 'object') { delete c.typing.lock; delete c.typing.who; }   // 測驗鎖定和年班座號只留在這台
    delete c.guest_key;
    c.sig = sigOf(c);
    return JSON.stringify(c);
  }
  // ── v3.106.0：iPad 加到主畫面時，把紀錄帶過去 ──
  // 圖示和 Safari 的 localStorage 是分開的，只有 cookie 會在「加入主畫面」那一刻複製一次（iPadOS 17.2 起）。
  //   有登入雲端：把同步碼放進只活一天的 cookie，圖示第一次打開就自動登入（用完就刪）。
  //   沒登入：紀錄太大放不進 cookie，先複製搬家碼，圖示第一次打開時按一下「把進度拿過來」。
  const GO = 'puppy_go', FIRST_KEY = STORAGE_KEY + '.iconfirst';
  const setGo = (v, age) => { document.cookie = `${GO}=${encodeURIComponent(v)}; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=${age}; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`; };
  const getGo = () => { const m = document.cookie.match(new RegExp('(?:^|; )' + GO + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
  const copyText = t => { try { const r = navigator.clipboard && navigator.clipboard.writeText(t); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 忽略 */ } };
  const GO_OK = '✅ 你的進度準備好了！加好以後<b>馬上</b>從圖示打開，就會自動登入。如果沒有自動登入，就按「把進度拿過來」。';   // iOS 17.2 以前不會自動登入
  function handoff() {
    const m = window.PuppyCloud && window.PuppyCloud.meta();
    setGo('', 0);
    if (m && m.shared) return '⚠️ 這台是共用的，加好以後要自己再登入一次。';
    if (m && m.sync && !m.limited) { setGo(m.sync, 86400); copyText('PUPPYGO:' + m.sync); return GO_OK; }
    if (m && m.acct && !m.acct.includes('*')) { setGo('A:' + m.acct, 86400); copyText('PUPPYGO:A:' + m.acct); return GO_OK; }
    if (m) return '加好以後，第一次從圖示打開時，要再輸入一次帳號登入。';
    if (!(state.xp_total > 0 || state.stars > 0)) return '';
    copyText(encodeTransferCode());
    return '✅ 你的進度準備好了！加好以後<b>馬上</b>從圖示打開，按「把進度拿過來」。';
  }
  async function takeOver(text) {
    const t = String(text || '').trim();
    if (/^PUPPYGO:/.test(t)) return !!(window.PuppyCloud && await window.PuppyCloud.login(t.slice(8)));
    if (!/^PUPPY3:/.test(t)) return false;
    try { return !!await applyImportedData(decodeTransferCode(t), true); } catch (e) { return false; }
  }
  async function firstFromIcon() {
    const A = window.PuppyA2HS, C = window.PuppyCloud;
    if (!A || !A.isIconIOS() || lsGet(FIRST_KEY)) return false;
    const done = () => lsSet(FIRST_KEY, '1');
    if ((C && C.signedIn()) || state.xp_total > 0 || state.stars > 0) { done(); return false; }
    const go = getGo();
    if (go) {
      petSay('☁️ 正在把你的進度拿過來…', 'happy');
      if (await takeOver('PUPPYGO:' + go)) { setGo('', 0); done(); return true; }
    }
    openModal(`<div class="section-title"><span>👋 第一次從圖示打開</span></div>
      <p style="font-size:1.15rem;line-height:1.7;">在 Safari 玩過嗎？按一下，把進度拿過來！<br><small>如果跳出「<b>貼上</b>」，也按一下。</small></p>
      <div style="display:flex;flex-direction:column;gap:12px;">
        <button class="btn btn-orange" id="goTake" style="min-height:60px;font-size:1.2rem;">📥 把進度拿過來</button>
        <button class="btn btn-soft" id="goSync" style="min-height:52px;">🔑 我要登入（同步碼或帳號）</button>
        <button class="btn btn-soft" id="goNew" style="min-height:52px;">🌱 我是第一次玩</button>
      </div><p id="goMsg" role="status" style="font-weight:800;color:#b3421f;"></p>`);
    const q = id => document.getElementById(id);
    // v3.168.2（學生回報「按了很多次沒有反應」）：按下去馬上說正在拿；沒拿到時每次都看得出來有按到，並且請他改用登入
    let tries = 0;
    q('goTake').addEventListener('click', async () => {
      const b = q('goTake'), m = q('goMsg'), old = b.textContent;
      b.disabled = true; b.textContent = '⏳ 正在拿…'; m.textContent = '如果跳出「貼上」，請按一下。';
      let t = '';
      try { t = await Promise.race([navigator.clipboard.readText(), new Promise(ok => setTimeout(ok, 15000, ''))]); } catch (e) { /* 沒有按「貼上」 */ }
      const got = /^PUPPY(GO|3):/.test(String(t || '').trim());
      if (got) m.textContent = '拿到了，正在登入，等一下喔…';
      if (await takeOver(t)) { done(); closeModal(); return; }
      if (!b.isConnected) return;
      tries++;
      b.disabled = false; b.textContent = old.replace(/^📥 (再試一次：)?/, '📥 再試一次：'); b.className = 'btn btn-soft'; q('goSync').className = 'btn btn-orange';
      m.textContent = `😢 ${tries > 1 ? `試了 ${tries} 次，` : ''}${got ? '登入沒有成功，可能是網路不通。' : '沒有拿到進度。'}請按上面橘色的「🔑 我要登入」，輸入同步碼或帳號，進度就會回來。`;
      m.scrollIntoView({ block: 'nearest' });
    });
    q('goSync').addEventListener('click', () => { closeModal(); if (C && C.on) C.gate(true); else switchTab('transfer'); });
    q('goNew').addEventListener('click', () => { done(); closeModal(); });
    return true;
  }
  // 更新到 v3.107.0 以前，沒登入就玩的進度沒有記「賺了多少」：第一次打開時補記一次
  function seedGuest() {
    if (lsGet(STORAGE_KEY + '.seed')) return;
    lsSet(STORAGE_KEY + '.seed', '1');
    if (window.PuppyCloud.signedIn() || state.cloud_ledger || !(state.stars > 0 || state.xp_total > 0)) return;
    ledgerAdd(state.stars, state.xp_total); saveState();
  }
  function refreshView() { try { switchTab(activeTab); } catch (e) { /* 忽略 */ } }
  window.PuppyApp = {
    getState: () => state,
    saveNow: () => saveState(),
    openExam: k => openExam(k),
    openLogin: () => { switchTab('transfer'); const b = document.getElementById('cloudBox'); if (b) b.scrollIntoView({ block: 'start' }); },
    handoff,
    earn: (xp, stars) => { award(xp, stars, '', '測試'); },
    cloudCopy,
    say: m => petSay(m, 'happy'),
    // 換成雲端那一份；測驗鎖定和年班座號用這台的
    adoptCloud(obj, stash) {
      if (checkSig(obj) !== 'ok') return false;
      const cur = lsGet(STORAGE_KEY);
      if (cur) lsSet(stash ? STASH_KEY : STORAGE_KEY + '.before_cloud', cur);
      const keep = state.typing && typeof state.typing === 'object' ? { lock: state.typing.lock, who: state.typing.who } : {};
      state = mergeData(obj);
      if (!state.typing || typeof state.typing !== 'object') state.typing = {};
      ['lock', 'who'].forEach(k => { if (keep[k] !== undefined) state.typing[k] = keep[k]; else delete state.typing[k]; });
      saveState();
      refreshView();
      return true;
    },
    // 兩份自動合併（對學生最有利，東西只會變多）；雲端那一份被改過就不合併
    // guest＝這台的是沒登入時玩的：設定（年級、夥伴…）用帳號原本的
    mergeCloud(obj, guest) {
      if (checkSig(obj) !== 'ok' || !window.PuppyMerge) return false;
      const cur = lsGet(STORAGE_KEY);
      if (cur) lsSet(STORAGE_KEY + '.before_cloud', cur);
      state = mergeData(window.PuppyMerge.merge(guest ? Object.assign({}, state, { saved_at: 0 }) : state, obj));
      delete state.guest_key;
      saveState();
      refreshView();
      return true;
    },
    keepCopy(text) { if (text) lsSet(STORAGE_KEY + '.before_cloud', text); },
    // stash=true：把這台原本的進度（可能是別的同學的）先收起來，換成全新的
    // stash=false：登出清掉；如果之前有收起來的進度，就放回去
    resetLocal(stash) {
      const cur = lsGet(STORAGE_KEY);
      if (stash) {
        if (cur) lsSet(STASH_KEY, cur);
        state = normalizeData(defaultData());
      } else {
        let back = null;
        try { back = JSON.parse(lsGet(STASH_KEY) || 'null'); } catch (e) { back = null; }
        try { localStorage.removeItem(STASH_KEY); localStorage.removeItem(BAK_KEY); } catch (e) { /* 忽略 */ }
        const keep = state.typing && typeof state.typing === 'object' ? { lock: state.typing.lock, who: state.typing.who } : {};
        state = back && checkSig(back) === 'ok' ? mergeData(back) : normalizeData(defaultData());
        if (keep.lock) { if (!state.typing || typeof state.typing !== 'object') state.typing = {}; state.typing.lock = keep.lock; }
      }
      saveState();
      refreshView();
    }
  };
  // v3.107.0：打開時，登入了就顯示幾秒「現在是誰」，沒登入就先問帳號（可以先玩）
  if (!SELFTEST && window.PuppyCloud && window.PuppyCloud.on) {
    const C = window.PuppyCloud;
    seedGuest();
    Promise.resolve(C.start()).catch(() => {}).then(() => firstFromIcon()).then(asked => { if (!asked) C.hello(); }).catch(() => {});
  } else if (!SELFTEST) firstFromIcon();

  if (!SELFTEST && navigator.storage && navigator.storage.persist) {
    try { navigator.storage.persist().catch(() => {}); } catch (e) { /* 忽略 */ }
  }
  // v3.64.1：系統缺新圖示時（emoji.js 會載入自帶的圖示字型），字型到了把小狗的帽子重畫一次
  if (window.PuppyEmoji) window.PuppyEmoji.ready.then(ok => { if (ok) { try { drawPetStage(); if (activeTab === 'dex') switchTab('dex'); } catch (e) { /* 忽略 */ } } });
  // 自動測試用（網址加 ?selftest=1 才會出現）
  if (SELFTEST) {
    window.PUPPY_TEST = {
      useItem, doTrick, addBond, award, sigOf, saveState, maxBondLevel, tickFullness, encodeTransferCode,
      decodeTransferCode, checkSig, startLesson, startReviewSession, handleAnswer, advanceQuestion,
      stampState, startPairing, confirmPairing, stampRequest, tryStamp,
      quiz: () => currentQuiz, applyImportedData, loadState
    };
  }

  // 網址加 ?apptest=1：在頁面裡自己跑一遍規則檢查，結果寫在 <body data-app-selftest="PASS:數量"> 或 "FAIL:原因"
  // （Windows 上用 Edge 無頭模式就能讀到；AI交接/自動測試.bat 會用它）
  function runAppSelfTest() {
    const fails = [], later = [];          // later：要等一下才有結果的檢查，最後一起跑
    let n = 0;
    const ok = (c, m) => { n += 1; if (!c) fails.push(m); };
    const keys = [STORAGE_KEY, BAK_KEY, SIG_ON_KEY];
    try {
      window.alert = () => {};
      window.confirm = () => true;
      const askReal = window.PuppyAsk;      // 測試時當作學生馬上按「確定」
      window.PuppyAsk = Object.assign(() => ({ then(f) { f(true); return this; } }), { tell() {}, open: false });
      keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ } });
      state = loadState();
      if (window.PuppyLang) window.PuppyLang.setView('words');
      const play = (u, l) => {
        startLesson('kid', u, l);
        let guard = 0;
        while (currentQuiz && guard++ < 300) {
          const q = currentQuiz.questions[currentQuiz.idx];
          if (q.type !== 'intro') handleAnswer(true, q.word);
          advanceQuestion();
        }
      };
      ok(state.stars === 0 && maxBondLevel() === 1, '新存檔應該是 0 星、Lv1');
      // v3.116.1：英語選擇題的錯誤選項不可以和答案意思相近
      {
        const by = w => vocabDB.words.find(x => x.w === w);
        ok([['look', 'watch'], ['want', 'need'], ['little', 'few'], ['play', 'game'], ['home', 'house']].every(([a, b]) => meaningClash(by(a), by(b)) && meaningClash(by(b), by(a))) && !meaningClash(by('help'), by('car')), '英語選項：意思相近的字認得出來');
        // v3.116.2：學生回報 world 寫成「世界；地球」
        ok(by('world').z === '世界' && /^地球/.test(by('earth').z) && shortGloss(by('school')) === '學校' && !vocabDB.tracks.kid.some(id => /魚群|女婿|修女|壞蛋|下流|支索|區域性/.test(shortGloss(vocabDB.byid[id]))), '英語解釋：world 是世界、earth 是地球，國小入門沒有會誤導的解釋');
        // v3.116.3：學生回報 hard 漏了「困難的」
        ok(shortGloss(by('hard')).includes('困難') && meaningClash(by('hard'), by('difficult')) && shortGloss(by('call')).includes('打電話') && shortGloss(by('find')).includes('找到'), '英語解釋：hard 有「困難的」，常用意思排在前面');
        // v3.144.1：學生回報 week 寫成「周」（圓周、周圍才用這個字）
        ok(by('week').z === '星期；週' && !vocabDB.words.some(w => /(^|[；，])周($|[；，])|[每上下本一]周|周[末日]/.test(w.z || '')) && by('bell').z === '鈴；鐘' && shortGloss(by('please')) === '請；拜託' && !/週日/.test(by('weekday').z), '英語解釋：星期的「週」沒有寫成「周」，please 有「拜託」');
        ok(TRACKS.every(([t]) => vocabDB.tracks[t].every(id => {
          const w = vocabDB.byid[id], d = pickDistractors(w, vocabDB.tracks[t], 3);
          return d.length === 3 && !d.some(x => meaningClash(w, x)) && new Set([w, ...d].map(shortGloss)).size === 4;
        })), '英語選項：七個級別每個字都抽得到 3 個錯誤選項，而且和答案意思不相近');
      }
      ok(document.documentElement.getAttribute('translate') === 'no' && document.documentElement.classList.contains('notranslate') && !!document.querySelector('meta[name="google"][content="notranslate"]'), '整頁要標記不要翻譯，免得瀏覽器把拼字題的 m 翻成「米」（v3.84.2）');
      {
        const was = activeTab;
        switchTab('math'); const hidM = document.body.classList.contains('pet-hidden');
        switchTab('dex'); const hidD = document.body.classList.contains('pet-hidden');
        switchTab(was);
        ok(hidM && !hidD, '學習分頁要收起狗狗區、圖鑑分頁要顯示（v3.21.0）');
      }
      ok(useItem('bowl') === false && state.stars === 0, '0 星不能買飼料');
      ok(!trickOk('copter') && !trickOk('roll') && trickOk('paw'), 'Lv1：螺旋槳、翻滾上鎖，握手可以');
      ok(doTrick('copter') === false, 'Lv1 不能表演螺旋槳');
      lastTrickAt = 0;
      ok(doTrick('paw') === true, 'Lv1 可以握手');
      ok(doTrick('sit') === false, '冷卻時間內不能連續表演');
      play(0, 0);
      ok(state.stars === 3 && state.xp_total === 19 && state.totals.eng_lessons === 1, '第 1 關全對應該 +3⭐、+15 經驗值（柯基拿手英語再 +4），實際 ' + state.stars + '⭐ ' + state.xp_total);
      ok(Object.values(state.eng.words).every(r => 'b' in r && !('box' in r)), '單字紀錄要用桌面版格式');
      play(0, 0);
      ok(state.stars === 4 && state.totals.eng_lessons === 1, '重玩舊關卡只 +1⭐、不算進度，實際 ' + state.stars);
      ok(useItem('ball') === true && state.stars === 2, '買皮球 −2⭐');
      state.pets.fullness = 5;
      state.stars = 20;
      ok(useItem('frisbee') === false && state.stars === 20, '餓的時候不能玩飛盤，星星不扣');
      { // v3.168.2：人在圖鑑頁時升級，卡片馬上跟著變
        const pid = state.pets.current, keep = state.pets.bond[pid], tab = activeTab, txt = () => [...document.querySelectorAll('#tab-dex [data-bond]')].find(e => e.dataset.bond === pid).textContent;
        state.pets.bond[pid] = 26; switchTab('dex'); addBond(2);
        const t1 = txt(); addBond(2); const t2 = txt();
        ok(/Lv1 \(28 pt\)/.test(t1) && /Lv2 \(30 pt\)/.test(t2), '圖鑑：親密度增加、升級時卡片馬上更新，實際 ' + t1 + '／' + t2);
        if (keep === undefined) delete state.pets.bond[pid]; else state.pets.bond[pid] = keep; switchTab(tab);
      }
      addBond(100);
      lastTrickAt = 0;
      ok(doTrick('roll') === false, '餓的時候不能翻滾');
      ok(useItem('can') === true && state.stars === 14 && state.pets.fullness >= 49, '餵罐頭 −6⭐、飽足度 +45');
      lastTrickAt = 0;
      ok(doTrick('roll') === true, 'Lv3 可以翻滾');
      lastTrickAt = 0;
      ok(doTrick('dance') === false, 'Lv3 還不能跳舞');
      ok(sha256Hex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA-256 計算正確');
      saveState();
      ok(checkSig(JSON.parse(localStorage.getItem(STORAGE_KEY))) === 'ok', '存檔有正確的簽章');
      const code = encodeTransferCode();
      const before = state.stars;
      const fake = decodeTransferCode(code);
      fake.stars = 5000;
      applyImportedData(fake);
      ok(state.stars === before, '被改過的搬家碼不能匯入');
      applyImportedData(decodeTransferCode(code));
      ok(state.stars === before && code.startsWith('PUPPY3:'), '正常的搬家碼可以匯入');
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      raw.stars = 9999;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
      ok(loadState().stars !== 9999, '直接改星星數字，重新讀取時會還原');
      // 家長蓋章（固定的測試數字和桌面版 study_checkin.stamp_code 相同）
      const TK = '00112233445566778899aabbccddeeff';
      ok(!!window.PuppyStamp && window.PuppyStamp.pairCode(TK, 'ab12cd') === '799228' &&
        window.PuppyStamp.stampCode(TK, 'ab12cd', '2026-11-15', '9f3a', '測試payload') === '100238', '蓋章碼算法和桌面版相同');
      ok(typeof window.qrcode === 'function' && qrSvg('https://example.com/parent.html#p=abc').includes('<svg'), '畫得出 QR Code');
      PARENT_PAGE_URL = '';
      ok(location.protocol === 'file:' ? stampState()[0] === 'off' : true, '沒有網址時家長蓋章不開放');
      PARENT_PAGE_URL = 'https://example.com/parent.html';
      state.parent = { key: '', dev: '', paired: '', stamps: {}, tries: {} };
      state.checkins = {};
      ok(stampState()[0] === 'unpaired', '設定網址後顯示還沒配對');
      const purl = startPairing();
      const pc = window.PuppyStamp.pairCode(state.parent.key, state.parent.dev);
      const wrongOf = c => String((parseInt(c, 10) + 1) % 1000000).padStart(6, '0');
      ok(purl.endsWith('#p=' + state.parent.key + '.' + state.parent.dev) && confirmPairing(wrongOf(pc)) === false, '配對碼打錯不會配對');
      ok(confirmPairing(pc) === true && stampState()[0] === 'empty', '配對成功；今天還沒打卡不能蓋章');
      state.checkins[todayStr()] = { hw_today: true };
      ok(stampState()[0] === 'ready', '打卡後可以請家長蓋章');
      const surl = stampRequest();
      const pd = state.parent.pending;
      const sc = window.PuppyStamp.stampCode(state.parent.key, state.parent.dev, pd.day, pd.nonce, pd.payload);
      ok(surl.split('#s=')[1] === [state.parent.dev, pd.day, pd.nonce, pd.payload].join('.'), '蓋章網址格式正確');
      const sBefore = state.stars;
      ok(tryStamp(wrongOf(sc))[0] === false && state.stars === sBefore, '蓋章碼打錯沒有獎勵');
      ok(tryStamp(sc)[0] === true && state.stars === sBefore + STAMP_STARS && state.totals.parent_stamps === 1, '蓋章碼正確：加碼 +3⭐');
      ok(stampState()[0] === 'done' && tryStamp(sc)[0] === false, '一天只能蓋一次章');
      PARENT_PAGE_URL = '';
      // v3.11.0 老師蓋章（固定數字和 teacher.html 的自動測試一樣）
      {
        const K = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
        ok(tsFp(K) === '401874' && tsCodes(K, 'abcdef', '261124', '1a2b').join(',') === '7539,4140,6129,5149,0737,2124,8884,0282,5222,8760,3233,2739,1671,6383,8752,3010,8096,5582,2679,3190,1014,9446,3020,9805,0863,3461,8638,7149,7110,1812,2043,9318,7359,7586,4003,3908,8374,1908,4132,4499,5447,0324,9465,6903,6170,6218,3036,2533,2103,8233,2082,7098,5697,3395,8191,0798,2651,6277,1926,2061,0547', '老師蓋章 4 位數算法和老師端相同（61 組不重複）');
        const t = state.tstamp;
        ok(tryTeacherStamp('123456')[0] === false, '還沒加入老師：不能蓋章');
        adoptTeacher({ name: '林老師', tcode: 'ABCDEF', key: K });
        ok(tsJoined() && t.fp === '401874' && /^[0-9a-f]{6}$/.test(t.dev), '加入老師：記住稱呼、指紋、這台裝置的編號');
        const hadTyping = !!state.typing; if (!hadTyping) state.typing = {};
        state.typing.who = { g: 4, c: 3, s: 12 };
        const rq = tsRequest();
        ok(rq.text === ['PTS5', '401874', t.dev, tsDay(), t.pending.nonce, '4-3-12'].join('.') && /^🐶 [A-Z][1-9]$/.test(rq.tag), '請老師蓋章的 QR 內容正確（有座號、號碼牌）');
        const s0 = state.stars;
        const good = tsCode(K, t.dev, tsDay(), t.pending.nonce, 7);
        const all30 = tsCodes(K, t.dev, tsDay(), t.pending.nonce);
        const pick = all => Array.from({ length: 40 }, (_, i) => String(i).padStart(4, '0')).find(c => !all.includes(c));
        const bad = pick(all30);
        ok(new Set(all30).size === 61 && all30.every(c => /^\d{4}$/.test(c)), '+1～+15、有沒有禮物盒、有沒有加送夾娃娃機、只送夾娃娃機，61 組 4 位數都不一樣');
        ok(tryTeacherStamp(good.slice(0, 3))[0] === false && t.fails === 0, '只打 3 個數字：提醒要打 4 個，不算錯');
        ok(tryTeacherStamp(bad)[0] === false && t.fails === 1, '4 位數打錯：不給，記一次');
        ok(tryTeacherStamp(good)[0] === true && state.stars === s0 + 7 && t.stamps[todayStr()] === 7 && state.totals.teacher_stamps === 1 && t.fails === 0, '老師給 +7：打對 4 位數就 +7⭐（錯誤次數歸零）');
        {   // v3.112.0 一天最多 2 次；舊的號碼牌不能再用
          const usedN = t.nonces[todayStr()];
          t.pending = { day: tsDay(), nonce: usedN };   // 雲端同步把舊的號碼牌帶回來
          ok(tryTeacherStamp(good)[0] === false && t.fails === 0, '第 1 次的數字不能拿來蓋第 2 次');
          ok(tsRequest().text.split('.')[4] !== usedN && /今天還可以請林老師蓋 1 次/.test(teacherCardHtml()) && /btnTsAsk/.test(teacherCardHtml()), '第 2 次會換新的號碼牌，卡片可以再按一次');
          const s1 = state.stars;
          ok(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 2))[0] === true && state.stars === s1 + 2 && t.stamps[todayStr()] === 7 && t.stamps[todayStr() + '#2'] === 2 && state.totals.teacher_stamps === 2, '同一天蓋第 2 次：+2⭐，兩次都有紀錄');
          tsRequest();
          ok(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 2))[0] === false && !/btnTsAsk/.test(teacherCardHtml()), '第 3 次：不能再蓋，按鈕收起來');
          // 教師二：每位最多 2 次、合計最多 3 次，號碼牌和鎖定分開
          const K2 = K.split('').reverse().join(''), t2 = state.tstamp2, bad2 = () => { const all = tsCodes(K2, t2.dev, tsDay(), t2.pending.nonce); return Array.from({ length: 80 }, (_, i) => String(i).padStart(4, '0')).find(c => !all.includes(c)); };
          ok(/教師一：林老師/.test(teacherCardHtml()) && /id="tsJoinIn2"/.test(teacherCardHtml()) && tryTeacherStamp('123', 1)[0] === false, '教師二還沒加入：有自己的輸入格，不能蓋章');
          adoptTeacher({ name: '陳老師', tcode: 'GHJKMN', key: K2 }, 1);
          const q2 = tsRequest(1).text.split('.');
          ok(t.name === '林老師' && t2.name === '陳老師' && q2[1] === tsFp(K2) && q2[2] === t2.dev && t2.dev !== t.dev && /請陳老師蓋章/.test(teacherCardHtml()), '加入教師二：不影響教師一，QR 用自己的代碼');
          tryTeacherStamp(bad2(), 1);
          ok(t2.fails === 1 && t.fails === 0, '打錯教師二的數字：不算在教師一');
          const c2 = tsCode(K2, t2.dev, tsDay(), t2.pending.nonce, 4, false, true), s2 = state.stars, cl = JSON.stringify(state.claw || null);
          ok(tryTeacherStamp(c2, 1)[0] === true && state.stars === s2 + 4 && t2.stamps[todayStr()] === '4c' && state.claw.tx[todayStr() + '@2'] === 0, '教師二蓋章：+4⭐、夾娃娃機 2 次');
          tsRequest(1);
          ok(tryTeacherStamp(tsCode(K2, t2.dev, tsDay(), t2.pending.nonce, 4), 1)[0] === false && /兩位老師一共蓋了 3 次/.test(teacherCardHtml()) && !/btnTsAsk/.test(teacherCardHtml()), '兩位合計 3 次就滿：教師二不能再蓋');
          const kp = [t.stamps, t2.stamps]; t.stamps = { [todayStr()]: 1 }; t2.stamps = { [todayStr()]: 1 };
          ok(tsRoom(todayStr(), 0) === 1 && tsRoom(todayStr(), 1) === 1, '各蓋 1 次：剩下 1 次給誰都可以'); [t.stamps, t2.stamps] = kp;
          const mt = window.PuppyMerge.merge({ tstamp: t }, { tstamp: t, tstamp2: t2 });
          ok(mt.tstamp2.stamps[todayStr()] === '4c' && mt.tstamp2.key === K2, '雲端合併：教師二的資料會帶過來');
          if (cl === 'null') delete state.claw; else state.claw = JSON.parse(cl);
          state.tstamp2 = normalizeData(defaultData()).tstamp2;
        }
        {
          const G = window.PuppyGift, L0 = JSON.stringify(state.login || null);
          ok(G.extra() === 0, '沒有加送：禮物盒沒有變多');
          t.stamps = {}; tsRequest();
          const s1 = state.stars;
          ok(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 15, true))[0] === true && state.stars === s1 + 15 && G.extra() === 1 && G.extraToday(), '老師給 +15 加送禮物盒：+15⭐、多一次禮物盒');
          const box0 = G._t.data().box, s2 = state.stars;
          G._t.grant(2, 0, true);
          ok(G.extra() === 0 && G._t.data().box === box0 && state.stars === s2 + 1, '抽掉老師送的禮物盒：次數歸零，不會用掉今天連續登入的那一次');
          if (L0 === 'null') delete state.login; else state.login = JSON.parse(L0);
        }
        if (window.PuppyQuiz) {   // v3.63.0 線上測驗
          const QZ = window.PuppyQuiz._t;
          const o1 = QZ.order(10, 'u1q1'), o2 = QZ.order(10, 'u2q1');
          ok(o1.slice().sort((a, b) => a - b).join() === '0,1,2,3,4,5,6,7,8,9' && o1.join() !== o2.join() && o1.join() === QZ.order(10, 'u1q1').join(), '線上測驗：每個人題目順序不同、重新整理不變、不會少題');
          ok(QZ.fixed(['甲', '乙', '以上皆是']) && QZ.fixed(['○ 對', '✕ 錯']) && !QZ.fixed(['貓', '狗']), '線上測驗：「以上皆是」和是非題的選項不打亂');
          const kq = JSON.stringify(state.qz || null); state.qz = { got: { 'q|u': 5 } };
          ok(window.PuppyMerge.merge({ qz: { got: { a: 3 } } }, { qz: { got: { b: 2 } } }).qz.got.a === 3 && QZ.data().got['q|u'] === 5, '線上測驗：領過的紀錄會跟著同步');
          if (kq === 'null') delete state.qz; else state.qz = JSON.parse(kq);
        }
        if (window.PuppyClaw) {   // v3.61.0 夾娃娃機：次數、獎品、老師蓋章
          const CW = window.PuppyClaw, CT = CW._t, keep = JSON.stringify([state.claw || null, state.login || null, state.pets]), s3 = state.stars, td = todayStr();
          delete state.claw; delete state.pets.closet.claw_master;
          ok(CW.left() === 0 && CW.earn(true) === 3 && CW.left() === 3 && CW.roundsLeft() === 1, '夾娃娃機：英語新關卡多一輪 3 次');
          CW.earn(false);
          ok(CW.left() === 3 && CW.roundsLeft() === 2, '舊關卡多一輪 1 次，先用完前一輪');
          t.stamps = {}; tsRequest();
          const cr = tryTeacherStamp(tsCodes(K, t.dev, tsDay(), t.pending.nonce).pop());
          ok(cr[0] === true && state.stars === s3 && t.stamps[td] === 'claw' && CW.teacherLeft() === 10 && CW.left() === 10 && CW.roundsLeft() === 3, '老師蓋章送夾娃娃機：不加星星、最多 10 次，先用老師送的');
          const from = CT.use(); CT.use();
          ok(CW.teacherLeft() === 8 && CW.roundsLeft() === 3, '沒夾到：一次一次扣');
          CT.win(['item', 'ball', 1], from);
          ok(CW.teacherLeft() === 0 && CW.left() === 3 && CW.caught() === 1, '夾到就結束：老師那一輪歸零，換下一輪');
          const a1 = JSON.parse(JSON.stringify(state.claw)), b1 = JSON.parse(JSON.stringify(a1)); b1.ts[td] = 2; b1.days[td] = 0;
          const mg = window.PuppyMerge.merge({ claw: a1 }, { claw: b1 }).claw;
          ok(mg.ts[td] === 99 && mg.days[td] === 1, '雲端合併：結束的那一輪、今天夾到幾個都不會退回去');
          CT.win(CT.PRIZES.g[0], CT.use());
          ok(state.stars === s3 + 20 && !CT.goldOk() && CW.left() === 1 && CW.roundsLeft() === 1 && !state.pets.closet.claw_master, '最大獎 +20⭐，今天不再出現金盒；新關卡那輪夾到就結束，不是固定 3 次；還沒有帽子');
          window.PuppyWear.worn(state.pets).head = 'gift_bone'; state.pets.closet.gift_bone = td;
          CT.win(['item', 'ball', 1], CT.use());
          ok(CW.caught() === 3 && state.pets.closet.claw_master === td && window.PuppyWear.worn(state.pets).head === 'claw_master' && CW.hatLeft() === 2, '同一天夾到第 3 個：得到娃娃機高手帽並戴上');
          CW.earn(true);
          ok(CW.left() === 0 && CW.roundsLeft() === 1 && CT.use() === '', '今天夾滿 3 個就不能再夾，次數留到明天');
          {   // v3.112.0 蓋章給星星＋加送夾娃娃機 2 次
            const s4 = state.stars, g0 = window.PuppyGift.extra(), L0 = JSON.stringify(state.login || null), hat0 = state.pets.closet.claw_master;
            t.stamps = {}; tsRequest();
            const c1 = tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 5, false, true));
            ok(c1[0] === true && /夾娃娃機 2 次/.test(c1[1]) && state.stars === s4 + 5 && t.stamps[td] === '5c' && CW.extraLeft() === 2 && CW.left() === 2 && window.PuppyGift.extra() === g0, '老師給 +5 加送夾娃娃機：星星和 2 次都有，今天夾滿 3 個也能夾');
            state.pets.closet.claw_master = CT.todayStr(-1);
            CT.win(['item', 'ball', 1], CT.use());
            ok(CW.left() === 1 && CW.caught() === 3 && CW.roundsLeft() === 1 && state.pets.closet.claw_master === CT.todayStr(-1), '第 1 次就夾到：第 2 次還在；不算今天的個數、不會重發高手帽');
            tsRequest();
            ok(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 15, true, true))[0] === true && t.stamps[td + '#2'] === '15gc' && CW.left() === 3 && window.PuppyGift.extra() === g0 + 1 && /\+5⭐＋🕹️ 夾娃娃機、\+15⭐＋🎁 禮物盒＋🕹️ 夾娃娃機/.test(teacherCardHtml()), '第 2 次 +15、禮物盒、夾娃娃機一起送：再多 2 次');
            const a2 = JSON.parse(JSON.stringify(state.claw)), b2 = JSON.parse(JSON.stringify(a2)); b2.tx[td] = 0;
            ok(window.PuppyMerge.merge({ claw: b2 }, { claw: a2 }).claw.tx[td] === 1, '雲端合併：加送的用掉幾次不會退回去');
            CT.use(); CT.use(); CT.use();
            ok(CW.extraLeft() === 0 && CW.left() === 0 && CT.use() === '', '加送的用完（不保證夾到），回到每天 3 個的規則');
            t.stamps = {}; delete state.claw.ts[td];
            for (let i = 0; i < 2; i++) { tsRequest(); tryTeacherStamp(tsCodes(K, t.dev, tsDay(), t.pending.nonce).pop()); }
            ok(CW.roundsLeft() === 3, '一天蓋 2 次都送「最多 10 次」：兩輪都有');
            state.claw.ts = {}; state.pets.closet.claw_master = hat0;
            if (L0 === 'null') delete state.login; else state.login = JSON.parse(L0);
          }
          state.pets.closet.claw_master = CT.todayStr(-1);
          ok(!CW.check() && CW.hatLeft() === 1 && window.PuppyWear.worn(state.pets).head === 'claw_master', '高手帽第 2 天還在');
          state.pets.closet.claw_master = CT.todayStr(-2);
          { const vip = state.vip; state.vip = { on: false }; ok(CW.check() && !state.pets.closet.claw_master && window.PuppyWear.worn(state.pets).head === 'gift_bone', '高手帽第 3 天消失，換回原本的帽子'); if (vip) state.vip = vip; else delete state.vip; }
          ok(window.PuppyWear.status('claw_master', { lv: 10, closet: {}, today: td })[0] === 'claw', '沒有高手帽時，衣櫃不能戴');
          ok(Object.values(CT.PRIZES).every(g => g.every(x => (x[0] === 'item' ? !!ITEMS[x[1]] : true) && (x[0] === 'star' ? x[2] <= 20 : true))), '獎品道具都在清單裡，星星最多 20 顆');
          {
            const bk = JSON.stringify(state), qz = () => { currentQuiz = { mode: 'lesson', track: 'kid', unitIdx: 0, lessonIdx: 0, correct: 14, wrong: 1 }; finishQuiz(); closeModal(); };
            state.claw = {}; state.eng.prog.kid = 0; state.eng.done = {}; delete state.history[td];
            qz(); const n1 = CW.left(), r1 = CW.roundsLeft(); for (let i = 0; i < 3; i++) CT.use();
            qz(); ok(n1 === 3 && r1 === 1 && CW.left() === 1 && CW.roundsLeft() === 1, '英語真的過關：新關卡送 3 次、重玩舊關卡送 1 次');
            const b = JSON.parse(bk); b.tstamp = t; b.tstamp2 = state.tstamp2; Object.keys(state).forEach(k => { delete state[k]; }); Object.assign(state, b);
          }
          const [k0, k1, k2] = JSON.parse(keep);
          if (k0) state.claw = k0; else delete state.claw;
          if (k1) state.login = k1; else delete state.login;
          state.pets = k2; state.stars = s3;
        }
        t.stamps = {}; t.tries = {}; t.fails = 0; t.lock = 0;
        tsRequest();
        const all2 = tsCodes(K, t.dev, tsDay(), t.pending.nonce);
        const bad2 = pick(all2);   // 新的號碼要另外挑一個錯的
        for (let i = 0; i < TSTAMP_TRIES - 1; i++) tryTeacherStamp(bad2);
        ok(!t.lock && t.fails === TSTAMP_TRIES - 1, `錯 ${TSTAMP_TRIES - 1} 次還沒鎖`);
        ok(/鎖住 5 小時/.test(tryTeacherStamp(bad2)[1]) && t.lock > Date.now() + TSTAMP_LOCK_MS - 60000, `錯 ${TSTAMP_TRIES} 次：鎖 5 小時`);
        ok(/鎖住/.test(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 2))[1]) && !t.stamps[todayStr()], '鎖住時打對也不給');
        t.lock = Date.now() - 1000;
        ok(tryTeacherStamp(tsCode(K, t.dev, tsDay(), t.pending.nonce, 2))[0] === true && t.fails === 0 && t.lock === 0, '5 小時過了：自動解鎖，打對就給');
        t.invalid = true;
        ok(!tsJoined(), '老師換了代碼（雲端說無效）：要重新加入');
        state.tstamp = normalizeData(defaultData()).tstamp; state.totals.teacher_stamps = 0; if (hadTyping) state.typing.who = { g: 0, c: 0, s: 0 }; else delete state.typing;
      }
      // v3.13.1 拿掉自己加好習慣
      {
        const c0 = state.custom_habits;
        state.custom_habits = [{ id: 'custom_x', icon: '🌟', title: '舊存檔自己加的' }];
        renderCheckinTab();
        const tab = document.getElementById('tab-checkin');
        ok(!document.getElementById('btnAddHabit') && !document.getElementById('btnDelHabit') && !tab.querySelector('[data-habit="custom_x"]')
           && allHabits().length === DEFAULT_HABITS.length,
          '打卡頁沒有「請爸媽幫你加一項好習慣」「刪掉自己加的項目」；舊存檔自己加的項目也不顯示、不能打卡');
        state.custom_habits = c0;
      }
      // v3.13.0 連續學習轉盤
      {
        const st0 = JSON.stringify(state.streak), w0 = JSON.stringify(state.wheel), td = todayStr();
        state.streak = { n: 3, last: td, best: 3, freeze: 0 }; state.wheel = { last: '', spins: 0 };
        const due0 = wheelDue(); state.wheel.ld = td;
        const due1 = wheelDue();
        state.wheel.last = td; const due2 = wheelDue();
        state.wheel.last = ''; state.streak.n = 1; const due3 = wheelDue();
        state.streak = { n: 2, last: '2000-01-01', best: 2, freeze: 0 }; const due4 = wheelDue();
        ok(!due0 && isLearn('math') && isLearn('puzzle', '國語教室／生字小偵探／x') && !isLearn('homework') && !isLearn('puzzle', '益智挑戰／數獨／x') && !isLearn('calm') && due1 && !due2 && !due3 && !due4, '連續學習轉盤：昨天有學習、今天完成一項學習才出現（只有打卡、玩遊戲不算），一天一次；連續 1 天（昨天沒學）不出現');
        ok(window.PuppyWheel && PuppyWheel.starsFor(1) === 1 && PuppyWheel.starsFor(3) === 3 && PuppyWheel.starsFor(6) === 3 && PuppyWheel.starsFor(7) === 5 && PuppyWheel.starsFor(8) === 3 && PuppyWheel.starsFor(28) === 5 && PuppyWheel.PRIZES.length === 8,
          '轉盤獎勵固定：第 2 天 2⭐、之後 3⭐、每滿 7 天 5⭐；8 格都是表演（價值一樣）');
        state.streak = JSON.parse(st0); state.wheel = JSON.parse(w0);
      }
      // v3.15.0：🐾 寵物互動、🔑 VIP 驗證碼
      {
        const PP = window.PuppyPetPlay, PI = window.PuppyInteractive, V = window.PuppyVIP;
        ok(!!PP && !!V && !!PI && typeof PI.clearToys === 'function' && typeof PI.setScale === 'function', '寵物互動、VIP 有載入，狗狗會收玩具、改大小');
        if (PP && V && PI) {
          const keep = JSON.stringify(state);
          const html = PP.grid();
          ok(['使用道具', '指令把戲', '餵飯', '丟皮球', '收玩具', '變裝配件', '洗澡', '毛色', '大小', '寵物靜音'].every(w => html.includes(w)), '寵物互動有電腦版的 10 格');
          state.stars = 10; state.pets.fullness = 50;
          PP.click('item:ball');
          ok(state.stars === 8, '寵物互動「丟皮球」照樣花 2⭐');
          {   // v3.144.4：窄畫面寵物卡片收合，換分頁就收起來
            const fb = document.getElementById('btnPetFold'), ps = document.querySelector('.pet-stage'), t9 = activeTab;
            foldPet(false); fb.click(); const o1 = ps.classList.contains('pet-open') && fb.getAttribute('aria-expanded') === 'true';
            switchTab('checkin'); const o2 = !ps.classList.contains('pet-open') && fb.getAttribute('aria-expanded') === 'false';
            switchTab(t9);
            ok(o1 && o2, '窄畫面：寵物卡片按一下打開，換分頁就收起來');
          }
          ok(PP.click('tidy') === false && PI.clearToys() === 0, '收玩具：地上的玩具都收起來');
          // 百寶箱收起後，狗狗站在「打開」上面也要按得到（學生回報 2026-12-29）
          {
            const bc = document.body.classList, had = ['pet-hidden', 'pet-away'].filter(c => bc.contains(c));
            had.forEach(c => bc.remove(c));
            let at = null;
            for (let y = window.innerHeight - 4; y > 0 && !at; y -= 8) for (let x = 4; x < window.innerWidth && !at; x += 8) if (PI.hitAt(x, y)) at = [x, y];
            const tog = () => document.getElementById('btnPlayToggle'), shown = () => tog().getAttribute('aria-expanded');
            const fire = (el, type) => { const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: at[0], clientY: at[1] }); el.dispatchEvent(ev); return ev; };
            const press = () => { const el = tog(); fire(el, 'mousedown'); fire(el, 'mouseup'); fire(el, 'click'); };   // 在狗狗身上輕點一下
            const o0 = shown();
            if (at) press();
            const o1 = shown();
            if (at) press();
            ok(!!at && o0 !== o1 && shown() === o0, '百寶箱：狗狗站在按鈕上面，收起後也可以再打開');
            const held = !!at && fire(document.body, 'mousedown').defaultPrevented;
            if (at) fire(document.body, 'mouseup');
            ok(held, '百寶箱：按旁邊空的地方，照樣摸得到狗狗');
            had.forEach(c => bc.add(c));
          }
          PP.click('size:大');
          ok(state.settings.pet_size === '大' && Math.abs(PI.getScale() - 1.4) < 1e-6, '大小：選「大」狗狗變大，而且記下來');
          PP.click('size:中');
          ok(Math.abs(PI.getScale() - 1.05) < 1e-6, '大小：「中」回到原本大小');
          {   // v3.144.0：累積 500 顆星開放自己調大小（最大 2 倍）和胖瘦
            const vip0 = state.vip, t0 = state.totals, s0 = state.stars, near = (a, b) => Math.abs(a - b) < 1e-6;
            delete state.vip; state.totals = Object.assign({}, t0, { stars_earned: 499 }); state.stars = 3;
            PP.click('size');
            const h1 = PP.grid(); PP.click('fit:s:5'); PP.click('fit:w:5');
            ok(h1.includes('還差 1 顆') && !h1.includes('data-ppfit') && !state.settings.pet_fit && near(PI.getFat(), 1), '大小胖瘦：累積 499 顆還不能調，會說還差幾顆');
            state.totals.stars_earned = 500;
            const h2 = PP.grid();
            for (let i = 0; i < 40; i++) { PP.click('fit:s:5'); PP.click('fit:w:5'); }
            ok(h2.includes('data-ppfit="s"') && near(PI.getScale(), 2.1) && near(PI.getFat(), 1.4), '大小胖瘦：累積 500 顆開放（花掉也算），最大 2 倍、最胖 140%');
            const pk = PI.isPeek(); PI.setPeek(true); const big = PI.getScale(); PI.setPeek(false);
            ok(near(big, 2.1) && near(PI.getScale(), 2.1), '大小胖瘦：坐角落再回來，還是學生選的大小'); PI.setPeek(pk);
            for (let i = 0; i < 60; i++) { PP.click('fit:s:-5'); PP.click('fit:w:-5'); }
            ok(near(PI.getScale(), 0.63) && near(PI.getFat(), 0.7), '大小胖瘦：最小 60%、最瘦 70%');
            PP.click('size:大');
            ok(near(PI.getScale(), 1.4) && near(PI.getFat(), 0.7), '大小胖瘦：按「大」就用固定大小，胖瘦留著');
            PP.click('fit:reset');
            ok(!state.settings.pet_fit && near(PI.getScale(), 1.05) && near(PI.getFat(), 1), '大小胖瘦：可以變回原本的樣子');
            state.totals = t0; state.stars = s0; if (vip0) state.vip = vip0;
            PP.reset(); PP.apply();
          }
          PP.click('mute');
          ok(state.settings.pet_mute === true && window.PUPPY_SOUND_OFF === true, '寵物靜音：打開後狗狗不出聲');
          PP.click('mute');
          ok(!state.settings.pet_mute && !window.PUPPY_SOUND_OFF, '寵物靜音：再按一次關掉');
          state.pets.bond = { 'dog:威爾斯柯基': 0 }; state.pets.unlocked = { 'dog:威爾斯柯基': todayStr() }; state.pets.acc = 'none';
          PP.click('acc:crown');
          ok(state.pets.acc === 'none', '變裝配件：等級不夠戴不上小皇冠');
          if (window.PuppyWear) {   // v3.22.0 狗狗衣櫃
            const W = window.PuppyWear;
            const pp = { acc: 'sunglasses' }; W.normalize(pp);
            ok(pp.wear.face === 'sunglasses' && pp.wear.head === 'none' && pp.acc === 'sunglasses' && pp.closet, '衣櫃：舊存檔的配件放進對的位置');
            {   // v3.76.1：走動的 3D 夥伴畫完半透明影子才畫裝飾，圖示類裝飾（博士帽、皇冠、棒球帽…）不能跟著變透明
              const faint = W.CATALOG.filter(r => {
                const cv = document.createElement('canvas'); cv.width = cv.height = 120;
                const c = cv.getContext('2d', { willReadFrequently: true });
                c.fillStyle = 'rgba(40,30,20,0.18)';
                const wr = { head: 'none', face: 'none', neck: 'none' }; wr[r[3]] = r[0];
                W.draw(c, wr, { hx: 60, top: 50, u: 26, ex: 60, ey: 62, gap: 22, nx: 60, ny: 82, dir: 0 });
                const d = c.getImageData(0, 0, 120, 120).data;
                let m = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > m) m = d[i];
                return m < 200;
              }).map(r => r[2]);
              ok(!faint.length, '衣櫃：每一樣裝飾都畫得清楚，不會被半透明影子帶淡' + (faint.length ? '（太淡：' + faint.join('、') + '）' : ''));
            }
            ok(W.CATALOG.filter(r => r[4] === 'star').length >= 10 && W.CATALOG.some(r => r[4] === 'xmas') && W.CATALOG.some(r => r[4] === 'ny'), '衣櫃：10 樣以上新裝飾，加上聖誕、新年');
            ok(W.inSeason('xmas', '2026-12-24') && !W.inSeason('xmas', '2026-07-01') && W.inSeason('ny', '2027-01-15') && W.inSeason('ny', '2026-12-31') && !W.inSeason('ny', '2027-03-01'), '衣櫃：節日期間判斷');
            state.stars = 5; PP.click('acc:bow');
            ok(state.stars === 5 && !state.pets.closet.bow, '衣櫃：星星不夠買不到蝴蝶結');
            state.stars = 30; PP.click('acc:bow');
            ok(state.stars === 20 && !!state.pets.closet.bow && state.pets.wear.head === 'bow' && state.pets.acc === 'bow', '衣櫃：用 10⭐ 買到蝴蝶結並戴上');
            PP.click('acc:bow');
            ok(state.pets.wear.head === 'none' && state.stars === 20, '衣櫃：再按一次拿下來，不會再扣星星');
            PP.click('acc:bow'); PP.click('acc:round_glasses');
            ok(state.pets.wear.head === 'bow' && state.pets.wear.face === 'round_glasses' && state.stars === 10, '衣櫃：頭上和臉上可以同時戴');
            const inf = { lv: 1, vip: false, closet: {}, today: '2026-12-20', learnedToday: false };
            const st2 = o => W.status('santa_hat', Object.assign({}, inf, o))[0];
            ok(st2({}) === 'claim_wait' && st2({ learnedToday: true }) === 'claim' && st2({ today: '2026-08-01' }) === 'season' && st2({ today: '2026-08-01', closet: { santa_hat: 'x' } }) === 'ok', '衣櫃：聖誕帽節日期間學習後免費領、領了永久擁有');
            const back = decodeTransferCode(encodeTransferCode());
            ok(back.pets.wear.head === 'bow' && !!back.pets.closet.bow && checkSig(back) === 'ok', '衣櫃：搬家碼包含裝飾');
            back.pets.closet.santa_hat = '2026-12-01';
            ok(checkSig(back) !== 'ok', '衣櫃：搬家碼裡的裝飾被改過就不能匯入');
            const m = mergeData(decodeTransferCode(encodeTransferCode()));
            ok(m.pets.wear.face === 'round_glasses' && !!m.pets.closet.bow, '衣櫃：匯入後裝飾還在');
            {   // 3D 夥伴戴著造型室的帽子時，按衣櫃的帽子要真的戴上，不能只有按鈕變粉紅
              const keep = { cur: state.pets.current, bow: state.pets.closet.cap, head: state.pets.wear.head, vip: state.vip, qq: JSON.stringify(state.pets.qq) };
              state.pets.current = QQ_PID; state.vip = { on: true }; state.pets.closet.cap = todayStr(); state.pets.wear.head = 'none';
              const hat = window.Puppy3D.outfitsOf(QQ_MODEL).find(o => o.slot === 'head_top');
              ok(c3dAction(QQ_PID, 'wear:head_top:' + hat.id) && covering('head') && wearAction('cap') && !covering('head') && state.pets.wear.head === 'cap'
                && qqWear2D(curWear(), qqLook().outfits).head === 'cap', '衣櫃：3D 夥伴戴著造型時，按棒球帽會換成棒球帽，看得到');
              c3dAction(QQ_PID, 'wear:head_top:' + hat.id);
              ok(wearLabel('cap', wearInfo(), state.pets.wear)[1] === '被造型蓋住' && wearAction('cap') && state.pets.wear.head === 'cap' && !covering('head'), '衣櫃：帽子被造型蓋住時，再按一次會露出來，不是拿掉');
              state.pets.current = keep.cur; state.pets.wear.head = keep.head; state.pets.qq = JSON.parse(keep.qq);
              if (keep.vip) state.vip = keep.vip; else delete state.vip;
              if (keep.bow) state.pets.closet.cap = keep.bow; else delete state.pets.closet.cap;
              W.syncAcc(state.pets);
            }
            {
              const cv = document.createElement('canvas'); cv.width = 220; cv.height = 190;
              const s = sharpCanvas(cv), k = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
              sharpCanvas(cv);
              ok(s.w === 220 && s.h === 190 && cv.width === Math.round(220 * k) && cv.height === Math.round(190 * k), '狗狗畫布照螢幕的細緻度畫（重畫不會越來越大）');
            }
            state.stars = 8;   // 後面 VIP 的檢查用 8 顆星
          }
          PP.click('coat:dog:柴犬');
          ok(state.pets.current !== 'dog:柴犬' || isPetUnlocked('dog:柴犬'), '毛色：還沒解鎖的狗狗不能換');
          ok(V._test.norm(' ab-c d1 ') === 'ABCD1' && V.tryCode('ZZZZ-0000') === 'wrong' && state.stars === 8, 'VIP：錯的代碼沒有效果');
          ok(/^[0-9a-f]{64}$/.test(V._test.HASH), 'VIP：程式裡只存雜湊');
          V._test.grant(state);
          ok(state.stars >= 9999 && PETS.every(p => isPetUnlocked(p[0])) && maxBondLevel() === BOND_LV.length && maxDogLevel() >= 6 && TRICKS.every(t => trickOk(t[0])), 'VIP 解鎖：全部夥伴、才藝、配件，星星到頂');
          PP.click('acc:crown');
          ok(state.pets.acc === 'crown', 'VIP 之後可以戴小皇冠');
          Object.keys(state).forEach(k => delete state[k]); Object.assign(state, JSON.parse(keep));
          PP.reset(); PP.apply();
        }
      }
      // v3.47.0 🐲 QQ龍（3D 角色）
      {
        const keepQ = JSON.stringify(state);
        ok(!!(window.Puppy3D && window.Puppy3D.has(QQ_MODEL)) && PETS.some(p => p[0] === QQ_PID), 'QQ龍：3D 角色資料載入成功，圖鑑裡有 QQ龍');
        state.pets.bond = {}; state.pets.unlocked = { 'dog:威爾斯柯基': todayStr() }; delete state.vip;
        ok(!isPetUnlocked(QQ_PID), 'QQ龍：狗狗還在 Lv1 時不能換（要先把狗狗養大）');
        state.pets.bond['dog:威爾斯柯基'] = BOND_LV[QQ_NEED_LV - 1];
        checkNewUnlocks();
        ok(isPetUnlocked(QQ_PID) && !!state.pets.unlocked[QQ_PID], `QQ龍：任一隻夥伴親密度到 Lv${QQ_NEED_LV} 就解鎖`);
        state.pets.current = QQ_PID; normalizeQQ(state.pets);
        {
          const b0 = parseInt(state.pets.bond[QQ_PID], 10) || 0;
          award(8, 0, 'english', '測試'); const b1 = state.pets.bond[QQ_PID];
          award(8, 0, 'math', '測試'); const b2 = state.pets.bond[QQ_PID];
          award(8, 0, 'typing', '測試'); const b3 = state.pets.bond[QQ_PID];
          ok(b1 - b0 === 20 && b2 - b1 === 20 && b3 - b2 === 8 && subjLabel(PETS.find(r => r[0] === QQ_PID))[1] === '英語、數學', 'QQ龍：拿手英語和數學都有加成（經驗值 +25%、親密度 2 倍），打字沒有');
          state.pets.bond[QQ_PID] = 0;
        }
        ok(!qqAction('color:熱血紅藍') && state.pets.qq.color === '森林墨綠' && qqAction('wear:face:round_glasses') && !qqAction('wear:head_top:pirate_hat'), 'QQ龍：顏色、造型照 QQ龍自己的等級解鎖（Lv1 只有原色和 3 樣）');
        state.pets.bond[QQ_PID] = BOND_LV[6];
        ok(qqAction('color:夢幻紫羅蘭') && qqAction('wear:head_top:pirate_hat') && qqLook().outfits.face === 'round_glasses', 'QQ龍：升級以後可以換新顏色、戴新造型');
        let drew = false;
        try {
          const cv = document.createElement('canvas'); cv.width = 160; cv.height = 128;
          drawDogOnCanvas(cv.getContext('2d'), 80, 78, 44, QQ_PID, curWear(), 'happy', 0);
          const px = cv.getContext('2d').getImageData(80, 70, 1, 1).data;
          drew = px[3] > 0;
        } catch (e) { drew = false; }
        ok(drew, 'QQ龍：頭像畫得出來');
        const A = new window.Puppy3D.Actor(QQ_MODEL);
        const cv2 = document.createElement('canvas'); cv2.width = 400; cv2.height = 300;
        const clips = ['walk', 'sit', 'sleep', 'held', 'roll', 'dance'].map(stt => {
          const inf = A.draw(cv2.getContext('2d'), { x: 200, y: 260, dir: 1, state: stt, state_t: 0.4, dur: 1.5, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
          return inf && inf.box[3] > inf.box[1] ? inf.clip : 'x';
        });
        ok(clips.join() === 'walk,sit,sleep,held,happy_bounce,happy_bounce' && A.hit(200, 200, 0), 'QQ龍：走路、坐下、睡覺、被拎起、才藝都畫得出來，點得到（' + clips.join() + '）');
        Object.keys(state).forEach(k => delete state[k]); Object.assign(state, JSON.parse(keepQ));
      }
      // v3.50.0 🐱 虎斑喵、🍡 麻糬龍（融合造型）
      {
        const keepF = JSON.stringify(state);
        const TP = 'c3d:虎斑喵.json', MP = 'c3d:麻糬龍.json';
        const P3 = window.Puppy3D;
        ok(c3dReady(TP) && c3dReady(MP) && P3.isFused('虎斑喵') && P3.isFused('麻糬龍') && !P3.isFused(QQ_MODEL) && PETS.some(p => p[0] === TP) && PETS.some(p => p[0] === MP),
          '虎斑喵、麻糬龍：角色資料載入成功、圖鑑裡有，而且是融合造型（QQ龍不變）');
        state.pets.bond = {}; state.pets.unlocked = { 'dog:威爾斯柯基': todayStr() }; delete state.vip;
        ok(!isPetUnlocked(TP) && !isPetUnlocked(MP), '虎斑喵、麻糬龍：狗狗還在 Lv1 時不能換');
        state.pets.bond['dog:威爾斯柯基'] = BOND_LV[1];
        checkNewUnlocks();
        ok(isPetUnlocked(TP) && !!state.pets.unlocked[TP] && !isPetUnlocked(MP), '虎斑喵：任一隻夥伴親密度到 Lv2 解鎖（麻糬龍還要 Lv3）');
        state.pets.bond['dog:威爾斯柯基'] = BOND_LV[2];
        checkNewUnlocks();
        ok(isPetUnlocked(MP) && !!state.pets.unlocked[MP], '麻糬龍：任一隻夥伴親密度到 Lv3 解鎖');
        normalizeC3D(state.pets);
        ok(state.pets.tiger.color === '橘子虎斑' && state.pets.mochi.color === '薄荷蘇打' && !c3dAction(TP, 'color:薄荷喵') && c3dAction(TP, 'wear:body:bell_collar') &&
          !c3dAction(TP, 'wear:head_top:fish_hat') && c3dAction(MP, 'wear:face:pink_pacifier') && state.pets.qq.color === '森林墨綠' && !state.pets.qq.wear.face,
          '虎斑喵、麻糬龍：顏色、造型照自己的等級解鎖，各存各的（不影響 QQ龍）');
        state.pets.bond[TP] = BOND_LV[5];
        ok(c3dAction(TP, 'color:薄荷喵') && c3dAction(TP, 'wear:head_top:fish_hat') && c3dLook(TP).variant === '薄荷喵' && c3dLook(MP).variant === '薄荷蘇打' &&
          subjLabel(PETS.find(r => r[0] === TP))[1] === '打字練習' && subjLabel(PETS.find(r => r[0] === MP))[1] === '自我打卡',
          '虎斑喵：升級以後可以換新顏色、戴新造型，不影響麻糬龍；拿手科目：虎斑喵打字、麻糬龍自我打卡');
        let drew = 0;
        [TP, MP].forEach(pid => {
          try {
            const cv = document.createElement('canvas'); cv.width = 160; cv.height = 128;
            drawDogOnCanvas(cv.getContext('2d'), 80, 78, 44, pid, curWear(), 'happy', 0);
            if (cv.getContext('2d').getImageData(80, 70, 1, 1).data[3] > 0) drew++;
          } catch (e) { /* 算失敗 */ }
        });
        ok(drew === 2 && P3._t.fusedImages('虎斑喵') >= 3 && P3._t.fusedImages('麻糬龍') >= 2, '虎斑喵、麻糬龍：頭像畫得出來，頭和身體真的用融合造型（距離場算出來的圖）');
        const okClips = ['虎斑喵', '麻糬龍'].every(id => {
          const A = new P3.Actor(id);
          const cv2 = document.createElement('canvas'); cv2.width = 400; cv2.height = 300;
          const clips = ['walk', 'sit', 'sleep', 'held', 'roll', 'dance'].map(stt => {
            const inf = A.draw(cv2.getContext('2d'), { x: 200, y: 260, dir: -1, state: stt, state_t: 0.4, dur: 1.5, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
            return inf && inf.box[3] > inf.box[1] ? inf.clip : 'x';
          });
          return clips.join() === 'walk,sit,sleep,held,happy_bounce,happy_bounce' && A.hit(200, 200, 0);
        });
        ok(okClips, '虎斑喵、麻糬龍：走路、坐下、睡覺、被拎起、才藝都畫得出來，點得到');
        // v3.51.0 🧸 小熊可可、🐲 小藍龍也換成融合 3D
        {
          const BP = 'c3d:小熊可可.json', LP = 'c3d:小藍龍.json';
          let d2 = 0;
          [BP, LP].forEach(pid => {
            try {
              const cv = document.createElement('canvas'); cv.width = 160; cv.height = 128;
              drawDogOnCanvas(cv.getContext('2d'), 80, 78, 44, pid, curWear(), 'happy', 0);
              if (cv.getContext('2d').getImageData(80, 70, 1, 1).data[3] > 0) d2++;
            } catch (e) { /* 算失敗 */ }
          });
          state.pets.bond[BP] = 0;
          normalizeC3D(state.pets);
          ok(c3dReady(BP) && c3dReady(LP) && P3.isFused('小熊可可') && P3.isFused('小藍龍') && d2 === 2 && P3._t.fusedImages('小熊可可') >= 2 && P3._t.fusedImages('小藍龍') >= 2 &&
            state.pets.coco.color === '可可棕' && state.pets.blue.color === '天空藍' && c3dAction(BP, 'wear:body:bear_bowtie') && !c3dAction(BP, 'wear:head_top:bear_beret') &&
            PETS.find(r => r[0] === BP)[4] === 'streak7' && PETS.find(r => r[0] === LP)[4] === 'eng30',
            '小熊可可、小藍龍：換成融合 3D（頭像畫得出來）、顏色造型照自己的等級，解鎖條件照舊');
        }
        // v3.70.0 🐶 汪汪（新）、🦘 微笑酷卡：四腳走路、專屬才藝和點心
        {
          const WP = 'c3d:汪汪_新.json', KP = 'c3d:微笑酷卡.json';
          ok(c3dReady(WP) && c3dReady(KP) && P3.stanceOf('汪汪新') === 'quadruped' && P3.stanceOf('微笑酷卡') === 'mixed' &&
            P3.actsOf('汪汪新').length >= 8 && P3.actsOf('微笑酷卡').length >= 10 && P3.foodsOf('微笑酷卡').length === 6 &&
            PETS.find(r => r[0] === WP)[4] === 'tstamp6' && PETS.find(r => r[0] === KP)[4] === 'mathrun21',
            '汪汪（新）、微笑酷卡：角色資料載入成功，四腳站（酷卡走路四腳、站著兩腳），有專屬才藝和點心');
          // v3.75.0：微笑酷卡＝數學關卡（有星星）超過 20 次、汪汪（新）＝老師蓋章超過 5 次
          {
            const kT = Object.assign({}, state.totals), kU = Object.assign({}, state.pets.unlocked);
            delete state.pets.unlocked[KP]; delete state.pets.unlocked[WP];
            state.totals.math_runs = 20; state.totals.teacher_stamps = 5;
            const k20 = isPetUnlocked(KP), w5 = isPetUnlocked(WP);
            state.totals.math_runs = 21; state.totals.teacher_stamps = 6;
            ok(!k20 && !w5 && isPetUnlocked(KP) && isPetUnlocked(WP) && condProgress('mathrun21')[1] === 21 && condProgress('tstamp6')[1] === 6,
              '微笑酷卡：數學關卡 20 次還沒解鎖、21 次解鎖；汪汪（新）：老師蓋章 5 次還沒、6 次解鎖');
            state.totals = kT; state.pets.unlocked = kU;
          }
          const okQuad = ['汪汪新', '微笑酷卡'].every(id => {
            const A = new P3.Actor(id);
            const cv3 = document.createElement('canvas'); cv3.width = 400; cv3.height = 300;
            const a0 = P3.actsOf(id)[0].id, f0 = (P3.foodsOf(id)[0] || {}).id;
            const sts = ['walk', 'sit', 'act:' + a0].concat(f0 ? ['eat3d:' + f0] : []);
            return sts.every(stt => {
              let inf = null;
              for (let i = 0; i < 6; i++) inf = A.draw(cv3.getContext('2d'), { x: 200, y: 260, dir: -1, state: stt, state_t: 0.2 + i * 0.1, dur: 3, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
              return inf && inf.box[3] > inf.box[1] && (stt.includes(':') ? /^m:/.test(inf.clip) : true);
            });
          });
          ok(okQuad, '汪汪（新）、微笑酷卡：走路、坐下、專屬才藝、吃專屬點心都畫得出來');
          state.pets.unlocked[KP] = todayStr(); state.pets.current = KP; state.stars = 10; state.pets.fullness = 40; state.pets.full_ts = Date.now();
          const keepPI = window.PuppyInteractive; window.PuppyInteractive = null;
          const keepTab = playTab; playTab = 'food'; renderPlayground();
          const hasFood = !!document.querySelector('#playgroundBody [data-food3d="gum_leaf"]');
          playTab = 'trick'; renderPlayground();
          const hasAct = !!document.querySelector('#playgroundBody [data-act="nibble"]');
          const ate = useOwnFood('gum_leaf');
          ok(hasFood && hasAct && ate && state.stars === 10 - OWN_FOOD_COST && PUPPY_ACT_DUR('act:nibble') >= 3.2,
            '微笑酷卡：遊戲場的餵食有專屬點心、才藝有專屬動作；餵一份扣星星');
          window.PuppyInteractive = keepPI; playTab = keepTab;
        }
        // v3.75.0 🤖 嗶波：機器人夥伴（實驗室 5 個各 3 任務解鎖）、解鎖送「保證夾到」娃娃機
        {
          const RP = ROBOT_PID, cf = C3D_PETS[RP];
          const okData = c3dReady(RP) && P3.actsOf('嗶波').length === 8 && P3.foodsOf('嗶波').length === 6 && cf.colors.length === 8 &&
            Object.keys(cf.outfitLv).length === 9 && Object.keys(cf.outfitLv).every(id => P3.outfitsOf('嗶波').some(o => o.name)) &&
            P3.variantsOf('嗶波').length === 7 && cf.colors.slice(1).every(c => P3.variantsOf('嗶波').includes(c[0]));
          const A = new P3.Actor('嗶波'), cv4 = document.createElement('canvas'); cv4.width = 400; cv4.height = 300;
          const okDraw = ['walk', 'sit', 'sleep'].concat(P3.actsOf('嗶波').map(a => 'act:' + a.id), P3.foodsOf('嗶波').map(f => 'eat3d:' + f.id)).every(stt => {
            let inf = null;
            for (let i = 0; i < 4; i++) inf = A.draw(cv4.getContext('2d'), { x: 200, y: 260, dir: 1, state: stt, state_t: 0.3 + i * 0.1, dur: 3, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
            return inf && inf.box[3] > inf.box[1] && (stt.includes(':') ? /^m:/.test(inf.clip) : true);
          });
          ok(okData && okDraw, '嗶波：角色資料、8 種顏色、9 件配件、8 種才藝、6 種點心都在，每個動作都畫得出來');
          // 解鎖條件：5 個實驗室各完成 3 個任務
          const kW = JSON.parse(JSON.stringify((state.puzzle && state.puzzle.wins) || {})), kU = Object.assign({}, state.pets.unlocked);
          if (!state.puzzle) state.puzzle = {};
          state.puzzle.wins = {};
          delete state.pets.unlocked[RP];
          const labs = window.PuppyLab.LABS.filter(l => l.home !== 'zh').map(l => window[l.mod]).filter(m => m && m.LEVELS && m.LEVELS.length >= 3);
          labs.slice(0, 4).forEach(m => m.LEVELS.slice(0, 3).forEach(lv => { state.puzzle.wins[lv.id] = 1; }));
          labs[4].LEVELS.slice(0, 2).forEach(lv => { state.puzzle.wins[lv.id] = 1; });
          const p4 = condProgress('lab5x3')[0], u4 = isPetUnlocked(RP);
          state.puzzle.wins[labs[4].LEVELS[2].id] = 1;
          ok(labs.length >= 5 && p4 === 4 && !u4 && isPetUnlocked(RP) && condProgress('lab5x3')[0] === 5, '嗶波：4 個實驗室各 3 任務＋1 個實驗室 2 任務還沒解鎖，補滿第 5 個就解鎖');
          // 保證夾到的娃娃機：解鎖那一刻送一次，不限次數，夾到一個就用完，雲端合併不會重送
          const CW = window.PuppyClaw;
          if (CW && CW.roboGive) {
            const kC = JSON.stringify(state.claw || {});
            state.claw = { days: { [todayStr()]: 3 } };   // 今天已經夾滿 3 個也可以夾
            const keepPI2 = window.PuppyInteractive; window.PuppyInteractive = null;
            checkNewUnlocks();
            const pop = !!document.getElementById('roboGiftBox');
            const on1 = CW.roboOn() && CW.left() === 99 && /保證夾到/.test(CW.bannerHtml());
            const give2 = CW.roboGive();
            const src = CW._t.use();
            const n0 = state.claw.n || 0;
            CW._t.win(['star', '', 1], src);
            ok(pop && on1 && !give2 && src === 'rb|1' && !CW.roboOn() && state.claw.n === n0 + 1 && state.claw.rd === 1 && !CW.roboGive(),
              '嗶波解鎖：跳出贈送視窗、保證夾娃娃機次數不限（今天夾滿也能夾），夾到一個就用完、不會再送');
            const gb = document.getElementById('roboGiftBox'); if (gb) gb.remove();
            window.PuppyInteractive = keepPI2;
            state.claw = JSON.parse(kC);
          } else ok(false, '嗶波：找不到夾娃娃機的 roboGive');
          state.puzzle.wins = kW; state.pets.unlocked = kU;
        }
        // v3.115.0 🏰 戰車與城堡：衝衝戰車、守護城堡（3 種棋至少 2 種：小教室學完＋正式比賽贏 2 次）
        {
          const DUO = ['衝衝戰車', '守護城堡'], cvD = document.createElement('canvas'); cvD.width = 400; cvD.height = 300;
          const okData = DUO.every((m, i) => {
            const cf = C3D_PETS[CHESS_PIDS[i]], row = PETS.find(r => r[0] === CHESS_PIDS[i]);
            return c3dReady(CHESS_PIDS[i]) && row && row[4] === 'chess2' && P3.actsOf(m).length === 8 && P3.foodsOf(m).length === 4 && cf.colors.length === 6 &&
              cf.colors.slice(1).every(c => P3.variantsOf(m).includes(c[0])) && P3.outfitsOf(m).length === 8 && P3.outfitsOf(m).every(o => cf.outfitLv[o.id] >= 1);
          });
          const okDraw = DUO.every(m => {
            const A = new P3.Actor(m);
            return ['walk', 'sit', 'sleep'].concat(P3.actsOf(m).map(a => 'act:' + a.id), P3.foodsOf(m).map(f => 'eat3d:' + f.id)).every(stt => {
              let inf = null;
              for (let i = 0; i < 4; i++) inf = A.draw(cvD.getContext('2d'), { x: 200, y: 260, dir: 1, state: stt, state_t: 0.3 + i * 0.1, dur: 3, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
              return inf && inf.box[3] > inf.box[1] && (stt.includes(':') ? /^m:/.test(inf.clip) : true);
            });
          });
          ok(okData && okDraw, '戰車與城堡：衝衝戰車、守護城堡的角色資料、6 種顏色、8 件配件、8 種才藝、4 種點心都在，每個動作都畫得出來');
          const lvIds = id => (window[id].LEVELS || []).map(l => l.id);
          ok(CHESS_GAMES.every((c, i) => c.lv.join() === lvIds(['PuppyCheckers', 'PuppyXiangqi', 'PuppyChess'][i]).join()), '戰車與城堡：算的是三種棋正式比賽的關卡（代號和棋類程式一致）');
          const kW = JSON.parse(JSON.stringify((state.puzzle && state.puzzle.wins) || {})), kU = Object.assign({}, state.pets.unlocked), keepPI3 = window.PuppyInteractive;
          window.PuppyInteractive = null;
          if (!state.puzzle) state.puzzle = {};
          CHESS_PIDS.forEach(p => delete state.pets.unlocked[p]);
          const t2 = w => { state.puzzle.wins = w; return condProgress('chess2')[0]; };
          const n1 = t2({ ckt: 1, ck1: 5, xqt: 1, xq1: 1 });                       // 象棋只贏 1 次
          const n2 = t2({ ckt: 1, ck1: 2, cst: 1, cs1: 3 });                       // 西洋棋的技巧教室還沒學完
          const n3 = t2({ ck1: 9, xq2: 9, cs3: 9 });                               // 都贏很多次，但是沒上教學
          const n4 = t2({ ckt: 1, xqt: 1, ckp1: 5, ckp2: 5, xqp1: 5, xqp2: 5 });   // 只贏練習賽、讓子賽
          checkNewUnlocks();
          const early = CHESS_PIDS.some(isPetUnlocked) || !!document.getElementById('chessGiftBox');
          const n5 = t2({ xqt: 1, xq1: 1, xq3: 1, cst: 1, css: 1, cs1: 1, cs2: 1 });   // 不同難度加起來 2 次也算
          checkNewUnlocks();
          const gb2 = document.getElementById('chessGiftBox');
          const pop = !!gb2 && /象棋、西洋棋/.test(gb2.textContent) && gb2.querySelectorAll('[data-duo]').length === 3;
          if (gb2) gb2.remove();
          checkNewUnlocks();
          const again = !!document.getElementById('chessGiftBox');
          ok(n1 === 1 && n2 === 1 && n3 === 0 && n4 === 0 && !early && n5 === 2 && CHESS_PIDS.every(p => state.pets.unlocked[p]) && pop && !again,
            '戰車與城堡：至少 2 種棋「小教室全部學完＋正式比賽贏 2 次」才解鎖（練習賽不算、沒上教學不算），兩隻一起送、領獎畫面只跳一次');
          state.puzzle.wins = kW; state.pets.unlocked = kU; window.PuppyInteractive = keepPI3;
        }
        // v3.165.0 🧪 試管三兄弟、📘 書帽小子
        {
          const S2 = [['c3d:試管三兄弟.json', 'lab8x3'], ['c3d:書帽小子.json', 'zhday10']], cvS = document.createElement('canvas'); cvS.width = 400; cvS.height = 300;
          const okData = S2.every(([pid, cond]) => { const cf = C3D_PETS[pid], m = cf.model, row = PETS.find(r => r[0] === pid);
            return c3dReady(pid) && row && row[4] === cond && P3.actsOf(m).length === 8 && P3.foodsOf(m).length === 4 && cf.colors.length === 6 && cf.colors.slice(1).every(c => P3.variantsOf(m).includes(c[0])) &&
              P3.outfitsOf(m).length === 8 && P3.outfitsOf(m).every(o => cf.outfitLv[o.id] >= 1) && P3.likesOf(m).every(l => P3.foodsOf(m).some(f => f.id === l)); });
          const okDraw = S2.every(([pid]) => { const m = C3D_PETS[pid].model, A = new P3.Actor(m);
            return ['walk', 'sit', 'sleep'].concat(P3.actsOf(m).map(a => 'act:' + a.id), P3.foodsOf(m).map(f => 'eat3d:' + f.id)).every(stt => { let inf = null;
              for (let i = 0; i < 4; i++) inf = A.draw(cvS.getContext('2d'), { x: 200, y: 260, dir: 1, state: stt, state_t: 0.3 + i * 0.1, dur: 3, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
              return inf && inf.box[3] > inf.box[1] && (stt.includes(':') ? /^m:/.test(inf.clip) : true); }); });
          ok(okData && okDraw, '試管三兄弟、書帽小子：角色資料、6 種顏色、8 件配件、8 種才藝、4 種點心都在，每個動作都畫得出來');
          const kSt = JSON.stringify(state);
          S2.forEach(([pid]) => delete state.pets.unlocked[pid]);
          if (!state.puzzle) state.puzzle = {}; state.puzzle.wins = {};
          const labs = window.PuppyLab.LABS.filter(l => l.home !== 'zh').map(l => window[l.mod]).filter(m => m && m.LEVELS && m.LEVELS.length >= 3);
          const winL = m => m.LEVELS.slice(0, 3).forEach(l => { state.puzzle.wins[l.id] = 1; });
          labs.slice(0, 7).forEach(winL); const l7 = condProgress('lab8x3')[0], u7 = isPetUnlocked(S2[0][0]);
          winL(labs[7]); ok(l7 === 7 && !u7 && isPetUnlocked(S2[0][0]), '試管三兄弟：7 個實驗室還沒解鎖，第 8 個實驗室完成 3 個任務就解鎖');
          state.zhdays = {}; state.daylog = {}; for (let i = 1; i <= 9; i++) state.zhdays[todayStr(-i - 5)] = 1;
          award(5, 1, 'puzzle', 'x', '益智挑戰／數獨／x'); award(5, 0, 'puzzle', 'x', '國語教室／成語學堂／x');
          const z9 = condProgress('zhday10')[0], n9 = isPetUnlocked(S2[1][0]);
          award(5, 1, 'puzzle', 'x', '國語教室／成語學堂／x'); award(5, 1, 'puzzle', 'x', '國語教室／成語學堂／y');
          ok(z9 === 9 && !n9 && Object.keys(state.zhdays).length === 10 && isPetUnlocked(S2[1][0]), '書帽小子：國語教室有拿到星星的第 10 天解鎖（同一天只算一次，沒有星星或別的分頁不算）');
          state.pets.current = S2[1][0]; const b0 = state.xp_total; award(8, 0, 'puzzle', 'x', '國語教室／成語學堂／z'); const b1 = state.xp_total; award(8, 0, 'puzzle', 'x', '互動實驗室／電路／z');
          ok(b1 - b0 === 10 && state.xp_total - b1 === 8, '書帽小子的拿手科目是國語教室（多 25% 經驗值），在實驗室不加');
          Object.keys(state).forEach(k => delete state[k]); Object.assign(state, JSON.parse(kSt));
        }
        // v3.77.0 🥤 可樂瓶小子、☁️ 小雲朵、🦥 樹懶慢慢（老師 12-19：寵物圖鑑新夥伴）
        {
          const NEW3 = [['c3d:可樂瓶小子.json', '可樂瓶小子', 'mathhi10'], ['c3d:小雲朵.json', '小雲朵', 'eng7d'], ['c3d:樹懶慢慢.json', '樹懶慢慢', 'zhty7d']];
          const okData = NEW3.every(([pid, m, cond]) => {
            const cf = C3D_PETS[pid], row = PETS.find(r => r[0] === pid);
            return c3dReady(pid) && row && row[4] === cond && P3.actsOf(m).length >= 8 && P3.foodsOf(m).length >= 3 &&
              cf.colors.slice(1).every(c => P3.variantsOf(m).includes(c[0])) && !P3.variantsOf(m).includes(cf.colors[0][0]) &&
              Object.keys(cf.outfitLv).length === P3.outfitsOf(m).length && P3.outfitsOf(m).every(o => cf.outfitLv[o.id] >= 1);
          });
          const cv5 = document.createElement('canvas'); cv5.width = 400; cv5.height = 300;
          const okDraw = NEW3.every(([, m]) => {
            const A = new P3.Actor(m);
            return ['walk', 'sit', 'sleep'].concat(P3.actsOf(m).map(a => 'act:' + a.id), P3.foodsOf(m).map(f => 'eat3d:' + f.id)).every(stt => {
              let inf = null;
              for (let i = 0; i < 4; i++) inf = A.draw(cv5.getContext('2d'), { x: 200, y: 260, dir: 1, state: stt, state_t: 0.3 + i * 0.1, dur: 3, hx: 200, hy: 80, fx: 200, fy: 80 }, 0.05, { S: 1 });
              return inf && inf.box[3] > inf.box[1] && (stt.includes(':') ? /^m:/.test(inf.clip) : true);
            });
          });
          ok(okData && okDraw, '可樂瓶小子、小雲朵、樹懶慢慢：角色資料、顏色、12 件配件、才藝、點心都在，每個動作都畫得出來');
          const kT = Object.assign({}, state.totals), kU = Object.assign({}, state.pets.unlocked), kD = JSON.stringify(state.daystk || {});
          NEW3.forEach(([pid]) => delete state.pets.unlocked[pid]);
          // 可樂瓶小子：5、6 年級的課 9 次還沒、10 次解鎖；4 年級的課不算
          state.totals.math_hi_runs = 0;
          for (let i = 0; i < 9; i++) mathRunCount(5);
          mathRunCount(4);
          const c9 = isPetUnlocked(NEW3[0][0]) || condProgress('mathhi10')[0] !== 9;
          mathRunCount(6);
          ok(!c9 && isPetUnlocked(NEW3[0][0]) && condProgress('mathhi10')[0] === 10, '可樂瓶小子：5、6 年級的課完成 9 次還沒解鎖（4 年級不算），第 10 次解鎖');
          // 小雲朵、樹懶慢慢：連續 7 天；同一天只算一次；斷掉從 1 重算
          const day = n => todayStr(-n);
          state.daystk = { eng: { last: day(1), n: 5, best: 5 }, zhty: { last: day(2), n: 6, best: 6 } };
          const e5 = condProgress('eng7d')[0], z0 = condProgress('zhty7d')[0];   // 昨天連到第 5 天＝5；前天斷了＝0
          dayStreak('eng'); dayStreak('eng');   // 今天做兩次只算一天 → 6
          const e6 = state.daystk.eng.n, u6 = isPetUnlocked(NEW3[1][0]);
          state.daystk.eng.last = day(1); dayStreak('eng');   // 假裝昨天是第 6 天、今天第 7 天
          dayStreak('zhty');   // 斷掉了，從 1 重算
          ok(e5 === 5 && z0 === 0 && e6 === 6 && !u6 && isPetUnlocked(NEW3[1][0]) && state.daystk.zhty.n === 1 && !isPetUnlocked(NEW3[2][0]),
            '小雲朵：連續第 7 天解鎖（同一天兩次只算一天）；樹懶慢慢：中斷後從 1 天重算');
          state.daystk = { zhty: { last: day(1), n: 6, best: 6 } };
          dayStreak('zhty');
          ok(isPetUnlocked(NEW3[2][0]) && condProgress('zhty7d')[0] === 7, '樹懶慢慢：昨天連到第 6 天，今天再練一次中文打字就解鎖');
          state.totals = kT; state.pets.unlocked = kU; state.daystk = JSON.parse(kD);
        }
        Object.keys(state).forEach(k => delete state[k]); Object.assign(state, JSON.parse(keepF));
      }
      // v3.12.0 SEL 心情小站
      if (window.PuppySEL) {
        const SL = window.PuppySEL, ST = SL._t;
        ST.reset();
        { const d = ST.load(); d.last_care = Date.now() / 1000; ST.save(d); }      // 自我測試時不要真的跳出關懷模式
        const lv = [];
        for (let i = 0; i < 8; i++) lv.push(SL.tease(SL.TEASES[i % 6][0]));
        ok(lv[0] === 'fun' && lv.includes('sad') && lv[7] === 'angry' && ST.annoyance() >= ST.CARE_AT, '小惡作劇：前幾下好玩，一直捉弄會委屈、生氣，累積到關懷模式的門檻（' + lv.join(',') + '）');
        ST.reset();
        const s0 = state.stars;
        for (let i = 0; i < 4; i++) ST.calmReward('呼吸泡泡');
        ok(state.stars === s0 + 3 && ST.counts().calm === 3, '冷靜小工具做完 +1⭐，一天最多 3 次');
        ST.moodReward(); ST.moodReward(); ST.careReward(); ST.careReward();
        ok(state.stars === s0 + 5, '每天第一次量心情 +1⭐、走完關懷模式 +1⭐（一天各一次）：SEL 一天最多 5⭐');
        ok(ST.has('我真的不想活了', ST.SELF_HARM) && ST.has('他 一直 笑我', ST.BULLY) && ST.has('爸爸打我', ST.ABUSE) && !ST.has('今天好開心', ST.SELF_HARM.concat(ST.ABUSE, ST.BULLY)), '說說話：想傷害自己、被打、被欺負的字詞認得出來（空白也不影響）');
        ST.addEntry({ emo: 'sad', lv: 3, tool: 'breath', after: 1, from: 'self' });
        let raw = ''; try { raw = localStorage.getItem(ST.storeKey()) || ''; } catch (e) { /* 忽略 */ }
        ok(raw.includes('"emo":"sad"') && !JSON.stringify(state).includes('"emo":"sad"') && JSON.stringify(state.selc).length < 200, '心情日記存在主要進度以外（不會上雲端、不進搬家碼）；主要進度只有每天拿星星的次數');
        SL.forget('');
        ok(ST.load().entries.length === 0, '登出清掉這台進度時，心情日記也一起清掉');
        ST.reset(); state.selc = { days: {} }; state.stars = s0;
      }
      // 英打練習（v3.5.0）
      const T = window.PuppyTyping && window.PuppyTyping._t;
      ok(!!T, '英打練習有載入');
      if (T) {
        const F = T.FINGER_OF;
        ok(F.f === 'L2' && F.j === 'R2' && F[' '] === 'T' && F.b === 'L2' && F.y === 'R2' && F.a === 'L5' && F.p === 'R5', '手指對應正確（F、B 左食指，J、Y 右食指）');
        const all = T.LETTERS_BEFORE.L15;
        ok(all.length === 26 && new Set(all.split('')).size === 26, '15 關剛好教完 26 個字母');
        ok(/^[fj ]+$/.test(T.makeText('fj', 'fj', 30)), '第 1 關只會出現 F、J 和空白');
        ok(T.starsFor(99, 0) === 3 && T.starsFor(90, 0) === 2 && T.starsFor(70, 0) === 1 && T.starsFor(99, 2) === 0, '星星：95%↑三顆、85%↑兩顆、亂按兩次沒有星星');
        state.typing = {};
        state.stars = 0;
        const key = (k, extra) => T.handleKey(Object.assign({ key: k, preventDefault() {}, getModifierState() { return false; } }, extra || {}));
        T.startLesson('L01');
        const r = T.run();
        const want = r.text[0];
        const wrong = want === 'f' ? 'k' : 'f';
        ok(key(wrong) === 'miss' && T.run().pos === 0 && T.run().miss === 1, '打錯不會往前，記一次錯');
        ok(key('Process', { keyCode: 229, code: wrong === 'k' ? 'KeyK' : 'KeyF' }) === 'miss' && T.run().miss === 2, '開著中文輸入法也照實際按的鍵判斷（按錯算錯）');
        ok(key('F', { code: 'KeyD', shiftKey: true }) !== 'ok' || want === 'd', '只看實際按的鍵，不看螢幕上打出來的字');
        T.setRun({ wrongTimes: [], wrongStreak: 0 });
        ok(key('w', { ctrlKey: true, code: 'KeyW' }) === 'ignored' && key('Meta', { code: 'MetaLeft' }) === 'ignored', 'Ctrl、Win 組合鍵不算對錯，也會被擋下');
        ok(key('Process', { keyCode: 229, code: 'Key' + want.toUpperCase() }) === 'ok' && T.run().pos === 1, '開著中文輸入法、按對的鍵也算對，往前一格');
        T.setRun({ wrongTimes: [], wrongStreak: 0 });
        let res = '';
        for (let i = 0; i < 8; i++) res = key(T.run().text[T.run().pos] === 'f' ? 'k' : 'f');
        ok(res === 'mash' && T.status()[0] === 'red' && T.run().mash === 1, '2 秒內打錯 8 次：顯示紅色「亂按」');
        T.quit();
        const playAll = id => { T.startLesson(id); let g = 0; while (T.run() && g++ < 500) key(T.run().text[T.run().pos]); };
        const s0 = state.stars;
        playAll('L01');
        ok(T.result().stars === 3 && T.result().xp === 8 && state.stars === s0 + 3 && state.typing.prog.L01 === 3, '第 1 關全對：三顆星、+8 經驗值、+3⭐');
        ok(T.unlockedIndex() === 1, '過了第 1 關，第 2 關打開');
        playAll('L01');
        ok(T.result().xp === 3 && state.stars === s0 + 3, '重玩已經三顆星的關卡：+3 經驗值、沒有星星');
        ok(state.typing.days[todayStr()].lessons === 2 && state.typing.keys.f[0] > 0, '今天的練習紀錄和按鍵統計有記下來');
        // 注音鍵位（v3.6.0）
        const Z = T.ZH_OF_KEY;
        ok(Z['1'] === 'ㄅ' && Z.q === 'ㄆ' && Z.u === 'ㄧ' && Z['-'] === 'ㄦ' && Z['6'] === 'ˊ' && Z['3'] === 'ˇ' && Z['/'] === 'ㄥ' && Object.keys(Z).length === 41, '注音鍵位是標準大千式（41 個鍵）');
        ok(Array.from(T.MODES.zh.before.Z11).length === 41, '注音 11 關剛好教完 37 個符號和 4 個聲調');
        state.zhuyin = {};
        const zkey = (code) => T.handleKey({ key: 'Process', code, keyCode: 229, preventDefault() {}, getModifierState() { return false; } });
        const codeOf = ch => { const k = T.KEY_OF_ZH[ch]; return Object.keys(T.CODE_KEY).find(c => T.CODE_KEY[c] === k); };
        T.startLesson('Z01');
        ok(/^[ㄅㄆㄇㄈ]+$/.test(T.run().text.join('')), '注音第 1 關只出現 ㄅㄆㄇㄈ、沒有空白');
        const zw = T.run().text[0];
        ok(zkey(codeOf(zw === 'ㄅ' ? 'ㄆ' : 'ㄅ')) === 'miss' && zkey(codeOf(zw)) === 'ok', '開著微軟注音（按鍵代碼）也能判斷對錯');
        let zg = 0;
        while (T.run() && zg++ < 500) zkey(codeOf(T.run().text[T.run().pos]));
        ok(T.result().mode === 'zh' && state.zhuyin.prog.Z01 >= 2 && T.unlockedIndex('zh') === 1 && state.typing.prog.L01 === 3, '注音過關紀錄另外存，不會蓋到英打');
        // 全班測驗與自己挑戰（v3.6.0）
        const pc = T.parseCode('130317');
        ok(pc && pc.mode === 'en' && pc.minutes === 2 && pc.scope === 3 && pc.symbols === 'fjdksl', '測驗碼 130317：英打 2 分鐘、考到第 3 關');
        const p20 = T.parseCode('110110');
        ok(p20 && p20.secs === 20 && p20.timeText === '20 秒' && T.parseCode('180110').timeText === '10 分鐘' && T.TIMES.join() === '20,60,120,180,240,300,480,600', '測驗時間：20 秒、1、2、3、4、5、8、10 分鐘（三種科目都一樣）');
        ok(T.makeCode('cn', 600, 2, 7) === '380207' && T.makeCode('en', 20, 14, 99) === '111499', '測驗碼產生：科目＋時間＋範圍＋題目編號');
        const pz = T.parseCode('260323');
        ok(pz && pz.mode === 'zh' && pz.minutes === 5 && pz.scope === 3 && T.parseCode('400000') === null && T.parseCode('121500') === null && T.parseCode('190101') === null && T.parseCode('100101') === null && T.parseCode('12345') === null, '注音鍵位測驗碼可以解析，錯的碼會被擋下');
        ok(T.testText(pc) === T.testText(T.parseCode('130317')) && T.testText(pc) !== T.testText(T.parseCode('130318')) && !/\s/.test(T.testText(pc)) && /^[fjdksl]+$/.test(T.testText(pc)), '同一組碼題目一模一樣、沒有空白、只考範圍內的字母');
        ok(T.scoreOf(100, 0) === 100 && T.scoreOf(90, 10) === 81 && T.scoreOf(0, 0) === 0, '得分＝打對字數×正確率');
        T.common().who = { g: 0, c: 0, s: 0 };
        ok(T.prepareTest('120101', false) === false && T.view() === 'testsetup', '全班測驗沒選年級班級座號不能開始');
        T.common().who = { g: 4, c: 3, s: 12 };
        T.setMode('en');
        ok(T.prepareTest('120101', false) === true && T.view() === 'ready', '選好座號、輸入測驗碼後進入準備畫面');
        ok(/等候老師說開始之後，才能按鈕開始挑戰/.test((document.querySelector('#tab-typing .ty-wait-teacher') || {}).textContent || '') && window.PuppyTyping.isPlaying(), '準備畫面有超明顯的「等候老師說開始」，狗狗躲到角落');
        ok(T.handleKey({ key: 'Enter', preventDefault() {} }) === 'start' && T.view() === 'play' && T.run().test.attempt === 1, '按 Enter 開始，記第 1 次');
        ok(key(T.run().text[0]) === 'ignored', '倒數 3 秒內按鍵不算');
        T.setRun({ test: Object.assign(T.run().test, { startAt: Date.now() - 1 }) });
        for (let i = 0; i < 18; i++) key(T.run().text[T.run().pos]);
        key(T.run().text[T.run().pos] === 'f' ? 'j' : 'f');
        key(T.run().text[T.run().pos]);
        const s1 = state.stars;
        T.finishTest();
        const tr = T.result();
        ok(tr.test && tr.ok === 19 && tr.miss === 1 && tr.score === 18 && tr.xp === 4 && state.stars === s1, '測驗結束：19 對 1 錯得 18 分、+4 經驗值、不給星星');
        // v3.7.6：全班測驗結束鎖在 QR 畫面，要解除密碼
        const tyP = document.getElementById('tab-typing');
        ok(T.isExam() && document.body.classList.contains('ty-exam') && !!T.common().lock && tyP.querySelector('#tyUnlock') && !tyP.querySelector('#tyDone'), '全班測驗結束：停在 QR 畫面、要輸入解除密碼');
        ok(/^\d{4}$/.test(T.unlockCode('120101')) && T.unlockCode('120101') !== T.unlockCode('120102'), '解除密碼 4 位數，每組測驗碼都不一樣');
        tyP.querySelector('#tyUnlock').value = '0000' === T.unlockCode('120101') ? '1111' : '0000';
        tyP.querySelector('#tyUnlockGo').click();
        ok(T.view() === 'testresult' && /不對/.test(tyP.querySelector('#tyUnlockMsg').textContent), '密碼錯誤不能離開');
        switchTab('english');
        ok(activeTab === 'typing', '測驗模式中不能切到別的分頁');
        tyP.querySelector('#tyUnlock').value = T.unlockCode('120101');
        tyP.querySelector('#tyUnlockGo').click();
        ok(T.view() === 'home' && !T.isExam() && !T.common().lock && !document.body.classList.contains('ty-exam'), '輸入正確的解除密碼才回到一般練習');
        const parts = tr.qr.split('.');
        ok(parts.length === 13 && parts[0] === 'Z3' && parts[1] === '120101' && parts[2] === '4' && parts[3] === '3' && parts[4] === '12' && parts[5] === '1' && parts[6] === '19' && parts[7] === '1' && parts[10] === '0', 'QR 內容有測驗碼、年班座號、次數、打對打錯、標點加分（v3.9.4 Z3 格式）');
        ok(window.PuppyStamp.code(window.PuppyTyping.QR_KEY, parts.slice(0, 12).join('.')) === parts[12], 'QR 檢查碼正確（老師端可以驗證）');
        ok(/^[0-9A-Z.]+$/.test(tr.qr) && tr.qr.length < 60, 'QR 只用數字、大寫和點（英數模式，格子少、好掃）');
        T.prepareTest('120101', false);
        T.startTest();
        T.setRun({ test: Object.assign(T.run().test, { startAt: Date.now() - 1 }) });
        key(T.run().text[0]);
        T.finishTest();
        ok(T.result().attempt === 2 && T.result().xp === 0, '同一組碼第 2 次：次數變 2、沒有經驗值');
        let selfXp = 0;
        for (let i = 0; i < 4; i++) {
          T.prepareTest(T.makeCode('zh', 120, 1), true);
          T.startTest();
          T.setRun({ test: Object.assign(T.run().test, { startAt: Date.now() - 1 }) });
          zkey(codeOf(T.run().text[0]));
          T.finishTest();
          selfXp += T.result().xp;
        }
        ok(T.result().self && T.result().mode === 'zh' && selfXp === 9, '自己挑戰（注音）：每天前 3 次各 +3 經驗值，實際 ' + selfXp);
        // 瀏覽人次（v3.7.1）：自動測試時不連線、不顯示
        const vc = document.getElementById('visitCount');
        ok(window.PuppyCounter && vc && vc.hidden === true, '自動測試時不連線計數、不顯示瀏覽人次');
        window.PuppyCounter.show(1234);
        ok(vc.textContent === '瀏覽人次 1,234' && !vc.hidden, '瀏覽人次顯示成「瀏覽人次 1,234」');
        vc.hidden = true;
        // 中文打字（v3.7.0）
        const ZT = window.PUPPY_ZH_TEXTS;
        ok(ZT && ZT.sentences.length >= 30 && ZT.passages.length >= 15 && ZT.punct.length >= 10 && !/[A-Za-z0-9,.;:?!()]/.test([].concat(ZT.words, ZT.sentences, ZT.passages, ZT.punct).join('')), '中文題目載入了，而且沒有半形字元');
        const cc = T.parseCode('370342');
        ok(cc && cc.mode === 'cn' && cc.minutes === 8 && cc.scope === 3 && T.parseCode('320400') === null && T.parseCode('340100').minutes === 3 && T.parseCode('360100').minutes === 5, '中文打字測驗碼：第 1 碼 3＝中文、第 2 碼是時間，難度 1～3');
        ok(T.testText(cc) === T.testText(T.parseCode('370342')) && T.testText(cc).length >= 560 && /[「」：；（）]/.test(T.testText(cc)), '同一組碼中文題目一樣、夠長、標點題有特殊標點');
        let cmp = T.cnCompare('今天天氣很好，我們去公園。', '今天天氣很好，我們去公園。');
        ok(cmp.ok === 13 && cmp.miss === 0 && cmp.covered === 13, '中文比對：全對');
        cmp = T.cnCompare('今天天氣很好，我們去公園。', '今天天器很好，我們');
        ok(cmp.ok === 8 && cmp.miss === 1 && cmp.covered === 9 && !cmp.hit[3], '中文比對：同音錯字算錯一個，後面繼續算對');
        cmp = T.cnCompare('今天天氣很好，我們去公園。', '今天天氣很好我們');
        ok(cmp.ok === 8 && cmp.miss === 1 && !cmp.hit[6], '中文比對：漏打標點算錯一個');
        cmp = T.cnCompare('今天天氣很好，我們去公園。', '今天天氣很好,我們');
        ok(cmp.ok === 8 && cmp.miss === 1, '中文比對：半形逗號算錯');
        state.chinese = {};
        T.startLesson('C02');
        ok(T.view() === 'play' && T.run() && document.querySelector('#tyInput') !== null, '中文打字練習有輸入框');
        const tgt = T.run().text.join('');
        T.cnEvaluate(tgt.slice(0, 5) + ',');
        ok(/半形/.test(document.querySelector('#tyBanner').textContent), '打半形標點會跳出提醒');
        T.cnEvaluate(tgt.slice(0, 5) + 'abc');
        ok(/英文字母/.test(document.querySelector('#tyBanner').textContent), '打出英文字母會提醒切回中文');
        T.cnEvaluate(tgt);
        ok(T.view() === 'result' && T.result().mode === 'cn' && state.chinese.prog.C02 >= 1 && T.unlockedIndex('cn') === 1 || (T.result() && T.result().mode === 'cn' && state.chinese.prog.C02 >= 1), '中文練習打完自動過關，紀錄存在 state.chinese');
        T.common().who = { g: 4, c: 3, s: 12 };
        T.prepareTest('340123', false);
        T.startTest();
        ok(document.querySelector('#tyInput').disabled === true && T.cnEvaluate('今天') === null, '倒數時輸入框鎖住、不計分');
        T.setRun({ test: Object.assign(T.run().test, { startAt: Date.now() - 30000 }) });
        const tt = T.run().text.join('');
        T.cnEvaluate(tt.slice(0, 20) + '錯' + tt.slice(21, 30));
        T.finishTest();
        const cr = T.result();
        ok(cr.mode === 'cn' && cr.ok === 29 && cr.miss === 1 && cr.score === 28 && cr.qr.split('.')[1] === '340123', '中文測驗：29 對 1 錯得 28 分，QR 有測驗碼');
        T.prepareTest('340123', false);
        T.startTest();
        T.setRun({ test: Object.assign(T.run().test, { startAt: Date.now() - 30000 }) });
        T.cnEvaluate(T.run().text.join('').slice(0, 80));
        ok(T.run().mash === 1 && /速度/.test(T.status()[1]), '30 秒打 80 字（一分鐘 160 字）視為可疑');
        T.quit();
        // v3.7.3：每一關都能自己挑、預設停在總複習、完成的關卡換樣式
        T.setMode('en'); T.quit();
        const tyPane = document.getElementById('tab-typing');
        ok(tyPane.querySelectorAll('.ty-lesson[disabled]').length === 0 && tyPane.querySelector('.ty-lesson.pick').dataset.lesson === 'L15', '打字關卡全部可以點，英打預設停在總複習');
        ok(tyPane.querySelector('[data-lesson="L01"]').classList.contains('done'), '完成的關卡顯示成「已完成」樣式');
        // v3.7.5：輸入測驗碼時顯示老師設定（鎖定），並收起自己挑戰
        const whoBak = JSON.stringify(T.common().who);
        T.common().who = { g: 0, c: 0, s: 0 };
        T.prepareTest('130523', false);
        const codeIn = tyPane.querySelector('#tyCode');
        codeIn.value = '13052'; codeIn.dispatchEvent(new Event('input'));
        ok(/還差 1 碼/.test(tyPane.querySelector('#tyCodeInfo').textContent) && tyPane.querySelector('#tySelfBox').hidden, '輸入測驗碼時收起「自己挑戰」，提示還差幾碼');
        codeIn.value = '130523'; codeIn.dispatchEvent(new Event('input'));
        const ci = tyPane.querySelector('#tyCodeInfo').textContent;
        ok(/不能改/.test(ci) && /英打/.test(ci) && /2 分鐘/.test(ci) && /第 1～5 關/.test(ci), '輸入完 6 碼馬上顯示老師的設定：' + ci.replace(/\s+/g, ' ').trim());
        codeIn.value = ''; codeIn.dispatchEvent(new Event('input'));
        ok(!tyPane.querySelector('#tySelfBox').hidden, '清掉測驗碼，「自己挑戰」又出現');
        T.common().who = JSON.parse(whoBak);
        T.quit();
        T.quit();
      }
      // 每日自動備份
      keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ } });
      dailyKeys().forEach(k => localStorage.removeItem(k));
      state = loadState();
      state.stars = 7;
      saveState();
      ok(listDailyBackups().length === 1 && listDailyBackups()[0].day === todayStr() && listDailyBackups()[0].stars === 7, '存檔後有今天的自動備份');
      for (let i = 1; i <= 9; i++) localStorage.setItem(DAILY_PREFIX + todayStr(-i), localStorage.getItem(STORAGE_KEY));
      dailySnapshot(localStorage.getItem(STORAGE_KEY), true);
      ok(dailyKeys().length === BACKUP_KEEP && listDailyBackups()[0].day === todayStr(), '自動備份只保留最近 7 天，實際 ' + dailyKeys().length);
      state.stars = 99;
      lastDailyAt = Date.now();
      saveState();
      ok(restoreDaily(todayStr(-1)) === true && state.stars === 7, '可以還原成昨天的備份，實際 ' + state.stars);
      localStorage.setItem(DAILY_PREFIX + todayStr(-2), '{"stars":5000,"sig":"x"}');
      ok(restoreDaily(todayStr(-2)) === false && listDailyBackups().every(b => b.day !== todayStr(-2)), '壞掉或被改過的備份不能還原');
      dailyKeys().forEach(k => localStorage.removeItem(k));
      try { localStorage.removeItem(STORAGE_KEY + '.before_restore'); } catch (e) { /* 忽略 */ }
      // v3.10.0：心算挑戰
      if (window.PuppyMath) {
        const MT = window.PuppyMath._t, MC = window.PuppyMath.COURSES;
        let bad = '';
        MC.forEach(c => { for (let i = 0; i < 40 && !bad; i++) { const q = c.gen(); if (!q || !q.q || !q.a || !q.hint || MT.normAns(q.a) !== q.a) bad = c.id; } });
        ok(MC.length >= 50 && !bad, '心算課程 ' + MC.length + ' 門，每門課都出得了題（有答案、有提示）' + (bad ? '：' + bad + ' 有問題' : ''));
        // v3.41.0：10／100／1000 減多少
        let cbad = '';
        [['s9', 10, 1, 9], ['s10', 100, 1, 99], ['s11', 1000, 1, 999]].forEach(([id, N, lo, hi]) => { const c = MT.BY_ID[id]; for (let i = 0; i < 300 && !cbad; i++) { const q = c && c.gen(), m = q && q.q.match(/^(\d+) － (\d+) ＝ ？$/); if (!m || +m[1] !== N || +m[2] < lo || +m[2] > hi || q.a !== String(N - +m[2]) || /NaN|undefined/.test(q.hint)) cbad = id + '：' + (q && q.q); } });
        ok(!cbad && MT.BY_ID.s9.gr === 1 && MT.BY_ID.s11.g === 'sub', '新題型「10、100、1000 減多少」出題正確（被減數固定、答案是正整數）' + (cbad ? '：' + cbad : ''));
        ok(MT.sameAns('1/2', '6/12') && MT.sameAns('2.50', '2.5') && !MT.sameAns('0.5', '1/2') && !MT.sameAns('8', '7'), '心算答案：數值一樣就算對（分數題要打分數）');
        // v3.17.0：分數題（帶分數、假分數都算對）
        const J = (w, n, d, q) => MT.judgeFrac({ w, n, d }, q), q73 = { v: MT.fr(7, 3) }, q1 = { v: MT.fr(1, 1) };
        ok(J('2', '1', '3', q73).ok && J('', '7', '3', q73).ok && J('', '14', '6', q73).ok && J('', '14', '6', q73).note && J('2', '1', '4', q73).ok === false && J('1', '', '', q1).ok && J('', '4', '4', q1).ok, '分數題：帶分數 2又1/3、假分數 7/3、沒約分 14/6（提醒約分）都算對；1 和 4/4 都算對');
        ok(J('', '8', '6', { v: MT.fr(4, 3) }).note === '答案還可以是 4/3，或是 1又1/3' && J('', '2', '4', { v: MT.fr(1, 2) }).note === '答案還可以是 1/2' && J('', '4', '4', q1).note === '答案還可以是 1' && !J('', '4', '3', { v: MT.fr(4, 3) }).note, '沒約分的提醒：同時給約分後的假分數和帶分數');
        ok(J('', '7', '', q73).skip && J('2', '5', '3', q73).skip && J('', '7', '0', q73).skip && J('', '7', '3', { v: MT.fr(7, 3), form: 'mixed' }).skip && J('2', '1', '3', { v: MT.fr(7, 3), form: 'improper' }).skip, '分數題：沒填分母、帶分數後面超過 1、分母 0、指定寫法不對，只提醒、不算答錯');
        let fbad = '';
        MC.filter(c => c.g === 'frac' || c.g === 'frac2').forEach(c => { for (let i = 0; i < 200 && !fbad; i++) { const q = c.gen(); if (q.fr && (!(q.v.n > 0) || !(q.v.d > 0) || MT.mixStr(q.v.n, q.v.d) !== (q.form === 'improper' ? MT.mixStr(q.v.n, q.v.d) : q.a) || /NaN|undefined|-/.test(q.q + q.a + q.hint))) fbad = c.id + '：' + q.q; } });
        ok(!fbad && MC.filter(c => c.g === 'frac' && c.gen().fr).length >= 10 && MC.filter(c => c.g === 'frac2' && c.gen().fr).length >= 10, '分數題 20 門課（加減 10、乘除四則 10），答案都是正的、算得對、沒有怪字' + (fbad ? '：' + fbad : ''));
        ok(/mc-fr/.test(MT.fracHtml('2又1/3 ＋ 1/4')) && (MT.fracHtml('2又1/3').match(/mc-fr"/g) || []).length === 1, '分數畫成上下排（帶分數只畫一個分數）');
        const mc = MT.data(); mc.prog = {}; mc.days = {};
        mc.prog.u13 = 3;                 // 精熟 5 年級的課
        ok(MT.tooEasy(MT.BY_ID.a1) && MT.tooEasy(MT.BY_ID.d1) && !MT.tooEasy(MT.BY_ID.x3) && !MT.tooEasy(MT.BY_ID.v2), '精熟 5 年級的課後，1～3 年級的課算「太簡單」（重複練習不加經驗值），4 年級以上不算');
        mc.prog = {}; mc.days = {}; state.totals.math_correct = 0;
        // v3.23.0：錯題複習本（隔 1、3、7 天，三次一次答對就畢業；答錯回到隔 1 天）
        mc.rv = {};
        const qv = MC[0].gen();
        MT.rvAdd(qv, MC[0].id);
        const k0 = Object.keys(mc.rv)[0], td0 = todayStr();
        ok(k0 && mc.rv[k0].due === MT.addDays(td0, 1) && MT.rvDue().length === 0 && MT.rvStats().total === 1, '答錯的題目收進錯題本，明天才要複習');
        mc.rv[k0].due = td0;
        ok(MT.rvDue().length === 1 && window.PuppyToday && window.PuppyToday.badgeCount() >= 1, '到期的題目出現在「今天」的複習數量');
        ok(MT.rvResult(k0, 'ok') === 'up' && mc.rv[k0].due === MT.addDays(td0, 3), '第一次複習答對：隔 3 天再出');
        MT.rvResult(k0, 'ok');
        ok(mc.rv[k0].due === MT.addDays(td0, 7), '第二次答對：隔 7 天再出');
        ok(MT.rvResult(k0, 'ok') === 'grad' && mc.rv[k0].g && MT.rvStats().total === 0 && MT.rvStats().grad === 1, '第三次答對：畢業，不會再出');
        MT.rvAdd(qv, MC[0].id); MT.rvResult(k0, 'ok'); MT.rvResult(k0, 'fixed');
        ok(!mc.rv[k0].g && mc.rv[k0].lv === 0 && mc.rv[k0].due === MT.addDays(td0, 1), '畢業的題目又答錯會回到本子；看提示才訂正算還沒記熟（隔 1 天）');
        for (let i = 0; i < 120; i++) MT.rvAdd({ q: 'T' + i, a: '1' }, 'zz');
        ok(MT.rvStats().total <= 80, '錯題本最多留 80 題（最舊的拿掉）');
        mc.rv = {}; mc.rv[k0] = Object.assign({}, qv, { cid: MC[0].id, lv: 0, due: td0, add: td0 });
        const starsB = state.stars;
        ok(window.PuppyMath.startReview() && MT.run() && MT.run().rv && MT.run().qs.length === 1, '開始錯題複習：只出到期的題目');
        MT.finishNow();
        ok(MT.view() === 'result' && MT.last().rv && MT.today().rv === 1, '複習完成有紀錄（每日任務會用到）');
        ok(state.stars === starsB, '一題都沒答就結束，不給星星');
        MT.setView('home'); mc.rv = {}; mc.days = {};
        // v3.145.0：三階段提示（想方向 → 看一題像的 → 第一步 → 公布答案）
        let hbad = '';
        MC.forEach(c => { if (!MT.STEP1[c.g]) hbad = c.id + ' 沒有第 1 階'; for (let i = 0; i < 12 && !hbad; i++) { const q = c.gen(), x = MT.likeQ(q, c), h2 = MT.stepHint(q, c, 2); if (x && (x.q === q.q || x.a === q.a)) hbad = c.id + ' 例子和題目一樣'; if (!h2 || /undefined|NaN/.test(h2) || MT.stepHint(q, c, 3) !== (q.hint || '再看一次題目，一步一步算')) hbad = c.id + ' ' + h2; } });
        ok(!hbad, '三階段提示：每門課都有提示，例子不會和題目或答案一樣' + (hbad ? '：' + hbad : ''));
        const miss = () => { const r = MT.run(), q = r.qs[r.i]; if (q.fr) r.fin = { w: '9999', n: '', d: '' }; else r.input = '99999999'; return MT.submit(true); };
        MT.startCourse('a5');
        const hq = MT.run().qs[0], hs = [1, 2, 3].map(() => { const r = miss(); return r === 'miss' ? MT.run().hint : r; });
        ok(new Set(hs).size === 3 && hs[2] === hq.hint && MT.data().rv['a5|' + hq.q].h === 3, '連錯三次：三個提示都不同，最後才是這一題的第一步，錯題本記下用到第 3 階');
        MT.run().input = hq.a;
        ok(MT.submit(true) === 'ok' && MT.run().steps[3] === 1 && MT.run().fixed === 1 && MT.today().h3 === 1, '看完三階提示後答對：算訂正成功，記在第 3 階');
        MT.startCourse('a5'); [1, 2, 3].forEach(miss);
        ok(miss() === 'wrong' && /答案是/.test(MT.run().reveal), '第四次還是錯：公布答案');
        MT.startCourse('a5');
        ok(MT.giveUp() === 'ignored', '還沒作答不能直接看答案');
        miss();
        ok(MT.giveUp() === 'wrong' && MT.run().wrong === 1, '按「先看答案」：公布答案，算沒答對');
        MT.startCourse('a5'); MT.run().qs.length = 0; MT.setView('home'); mc.rv = {}; mc.days = {};
      }
      // v3.14.0：益智挑戰（魔術方塊）
      if (window.PuppyPuzzle) {
        const PZ = window.PuppyPuzzle._t;
        let okAll = true;
        [2, 3, 4].forEach(n => {
          const c = PZ.makeCube(n);
          if (!PZ.isSolved(c) || c.cubies.length !== n * n * n - Math.pow(Math.max(0, n - 2), 3)) okAll = false;
          [0, 1, 2].forEach(ax => { PZ.turn(c, ax, n - 1, 1); if (PZ.isSolved(c)) okAll = false; PZ.turn(c, ax, n - 1, -1); if (!PZ.isSolved(c)) okAll = false; });
        });
        ok(okAll, '魔術方塊 2×2、3×3、4×4：新方塊是六面同色；轉一層就亂、轉回來又同色');
        const c3 = PZ.makeCube(3), mv = PZ.scrambleMoves(3, 0);
        mv.forEach(([a, l, q]) => PZ.turn(c3, a, l, q));
        const mixed = !PZ.isSolved(c3);
        mv.slice().reverse().forEach(([a, l, q]) => PZ.turn(c3, a, l, -q));
        const c4 = PZ.makeCube(4); for (let i = 0; i < 4; i++) PZ.turn(c4, 1, -1, 1);
        ok(mv.length === 25 && mixed && PZ.isSolved(c3) && PZ.isSolved(c4), '打亂 25 步再倒著轉回去會復原；同一層轉 4 次回到原狀');
        const pd = PZ.data(); pd.days = {}; pd.wins = {}; pd.best = {}; pd.bestm = {};
        const L = PZ.BY_ID;
        const r1 = PZ.reward(L.c3a, 20, 3), r2 = PZ.reward(L.c3a, 15, 2);
        ok(r1.stars === 1 && r1.xp === 4 && r2.stars === 0 && r2.xp === 0 && pd.best.c3a === 15 && pd.bestm.c3a === 2, '魔術方塊暖身關：一天領一次獎勵，再過關只刷新紀錄');
        PZ.reward(L.c4, 300, 200); const r3 = PZ.reward(L.c3, 200, 150), r4 = PZ.reward(L.c3, 200, 150);
        ok(r3.stars === 6 && r3.xp === 26 && r4.stars === 6 && r4.xp === 0 && PZ.repeatLeft() === 0 && PZ.today().xp === PZ.DAY_XP_CAP, '益智挑戰經驗值一天最多 ' + PZ.DAY_XP_CAP + '（星星照給）');
        // v3.57.0：題目固定的關卡（fixed）只有第一次過關給星星；隔天重玩也沒有星星、還有經驗值
        pd.days = {}; pd.wins = {}; pd.best = {}; pd.bestm = {};
        const fx = { id: 't_fix', name: '測試固定關', stars: 2, xp: 5, per: 3 };
        const f1 = PZ.reward(fx, 10, 1, true); pd.days = {};
        const f2 = PZ.reward(fx, 10, 1, true), f3 = PZ.reward(fx, 10, 1, false);
        ok(f1.stars === 2 && f2.stars === 0 && f2.xp === 5 && /重玩只有經驗值/.test(f2.note) && f3.stars === 2 && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('m24') >= 0 && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('marble') < 0, '題目固定的關卡只有第一次過關給星星（隔天重玩只有經驗值）；每次題目不同的遊戲照舊');
        pd.days = {}; pd.wins = {}; pd.best = {}; pd.bestm = {};
        { // v3.157.0：重複過關合計每天最多 6 顆；實驗室、國語教室可以補差額；心算＋打字舊課合計每天 2 顆
          const rp = { id: 't_rep', name: '測試重複關', stars: 4, xp: 1, per: 5 }, a = [1, 2, 3, 4].map(() => PZ.reward(rp, 5, 1).stars);
          ok(a.join() === '4,4,2,0' && PZ.repeatLeft() === 0, '益智遊戲：第一次過關照給，之後重複過關合計每天最多 6⭐ ' + a.join());
          const lb = n => PZ.reward({ id: 't_lab', name: '測試實驗', stars: n, xp: 1, per: 1 }, 5, 1, 'best').stars, b = [lb(1), lb(1), lb(3), lb(3), lb(2)];
          pd.wins.t_old = 1; const o = (n, old) => PZ.reward({ id: 't_old', name: '以前的', stars: n, xp: 1, per: 1 }, 5, 1, 'best', old).stars, c = [o(3), o(3, 1), o(3, 1)];
          ok(b.join() === '1,0,2,0,0' && c.join() === '0,2,0', '實驗室、國語教室：之後拿更多顆補差額，不會重複給；不知道以前拿幾顆的不補 ' + b.join() + '｜' + c.join());
          const km0 = state.mathc, kt0 = state.typing, td0 = todayStr(); state.mathc = { days: { [td0]: { rs: 1 } } }; state.typing = { days: { [td0]: { rs: 1 } } };
          const l0 = window.PuppyRedo.left(); state.typing = {}; const l1 = window.PuppyRedo.left(); state.mathc = km0; state.typing = kt0;
          ok(l0 === 0 && l1 === 1, '心算、打字滿 3 顆星的課再認真做好：合計每天最多 2⭐');
          pd.days = {}; pd.wins = {}; pd.best = {}; pd.bestm = {}; pd.sb = {};
        }
        { // v3.158.0：複合圖形做錯的題目放進錯題複習本（附圖、三階提示），答對三次會畢業
          const MT = window.PuppyMath._t, AT = window.PuppyArea._t, mc = MT.data(), k0 = JSON.stringify(mc.rv), a0 = state.areac;
          mc.rv = {}; state.areac = {}; AT.startProblem('k1', 'book'); AT.directAnswer(999); AT.directAnswer(998); AT.startProblem('p4', 'book');
          const ks = Object.keys(mc.rv), it = mc.rv[ks[0]] || {}; it.due = '2000-01-01'; const go = window.PuppyMath.startReview(), rq = go && MT.run().qs[0];
          ok(ks.length === 1 && it.a === '220' && it.fig === 'k1' && it.hs.length === 3 && !/220/.test(it.hs.join()) && go && rq.fig === 'k1' && /<svg/.test(window.PuppyArea.figHtml('k1')), '錯題複習本：複合圖形做錯的題目會放進來一次，有原圖和三階提示');
          MT.run().qs.length = 0; MT.setView('home'); mc.rv = JSON.parse(k0); state.areac = a0;
        }
        // 數學教具箱：只有第一次過關給星星
        if (window.PuppyMathKit && window.PuppyMathKit._t) {
          const K = window.PuppyMathKit._t, km = K.data(), keepK = JSON.stringify(km), sK = state.stars;
          km.days = {}; km.done = {};
          const k1 = K.reward('pv1'); km.days = {};
          const k2 = K.reward('pv1');
          ok(k1.stars === 2 && k2.stars === 0 && k2.xp > 0, '數學教具箱：只有第一次過關給星星，隔天重玩只有經驗值');
          Object.assign(km, JSON.parse(keepK)); state.stars = sK;
        }
      }
      // v3.16.0：七巧板每一題都拼得出來；五子棋會贏、會擋
      if (window.PuppyTangram && window.PuppyPuzzle) {
        const TG = window.PuppyTangram._t, bad = [];
        window.PuppyTangram.LEVELS.forEach(l => {
          TG.start(l.id);
          const before = TG.isSolved();
          TG.solveAll();
          if (before || !TG.isSolved()) bad.push(l.short);
        });
        TG.start(window.PuppyTangram.LEVELS[0].id);
        TG.solveAll(); TG.play().pieces[6].x += 1;
        const off = TG.isSolved();
        window.PuppyPuzzle.ctx.back();
        ok(window.PuppyTangram.LEVELS.length >= 12 && !bad.length && !off, '七巧板 ' + window.PuppyTangram.LEVELS.length + ' 題：照答案擺就過關、一開始和放歪都不算' + (bad.length ? '：' + bad.join('、') : ''));
      }
      // v3.19.0：數獨一定只有一個答案、數字華容道一定解得開（槓桿天平 v3.37.1 拿掉了）
      if (window.PuppySudoku) {
        const SD = window.PuppySudoku._t;
        let good = true;
        ['sd4', 'sd6', 'sd9e'].forEach(id => {
          const lv = SD.BY_ID[id], z = SD.makePuzzle(lv);
          const holes = z.puz.filter(v => !v).length;
          if (SD.countSol(z.puz.slice(), lv.n, lv.br, lv.bc, 2) !== 1 || SD.conflicts(z.sol, lv).size || holes < lv.holes * 0.8) good = false;
        });
        const lv4 = SD.BY_ID.sd4, bad4 = SD.conflicts([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], lv4);
        ok(good && bad4.size === 2, '數獨 4×4、6×6、9×9：題目只有一個答案、答案沒有重複；同一排重複會標出來');
      }
      if (window.PuppySlide) {
        const SL = window.PuppySlide._t, b = SL.mixed(4, 200);
        const b2 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];
        const moved = SL.slide(b2, 4, 15);
        const b3 = [1, 2, 3, 0, 5, 6, 7, 4, 9, 10, 11, 8, 13, 14, 15, 12];
        const moved3 = SL.slide(b3, 4, 15);
        ok(!SL.isSolved(b) && b.slice().sort((x, y) => x - y).join() === Array.from({ length: 16 }, (_, i) => i).join() && moved === 1 && SL.isSolved(b2) && moved3 === 3 && SL.isSolved(b3), '數字華容道：打亂後不是原樣、數字齊全；點同一欄最下面一次滑 3 格');
      }
      // v3.48.0：🔐 密碼破解王、🎯 24 點、🚗 塞車大脫困
      if (window.PuppyStitch) {   // v3.179.0：🧵 汪汪十字繡
        const X = window.PuppyStitch, M = X._t, e = [], petIds = new Set(PETS.map(p => p[0]));
        X.LEVELS.forEach(l => { if (l.g.length !== l.w * l.h || l.total < 150 || !petIds.has(l.pid) || l.pal.some((c, k) => !/^#[0-9a-f]{6}$/.test(c) || !l.g.includes(k)) || Math.max(...l.g) >= l.pal.length) e.push(l.id); });
        ['num', 'add', 'mul'].forEach(m => { for (let k = 1; k < 200; k++) { const r = M.labels(14, m, k); if (new Set(r.N).size !== 14 || r.F.some((f, i) => { const q = f.match(/^(\d+)([＋－×÷])(\d+)$/); return q ? ({ '＋': +q[1] + +q[3], '－': q[1] - q[3], '×': q[1] * q[3], '÷': q[1] / q[3] })[q[2]] !== r.N[i] : +f !== r.N[i]; })) { e.push('算式 ' + m); break; } } });
        const a = Uint8Array.from({ length: 77 }, (_, i) => i * 7 % 3 === 1 ? 1 : 0); if (M.unpack(M.pack(a), 77).join() !== a.join()) e.push('存檔');
        ok(!e.length && X.LEVELS.length === (PETS.length - 1) * 3, `汪汪十字繡：${X.LEVELS.length} 張寵物圖案都完整、線軸的算式都對、繡到一半存得回來${e.length ? '（' + e.slice(0, 4).join('、') + '）' : ''}`);
      }
      if (window.PuppyPaint && window.PuppyPaint.Studio) {   // v3.180.1：自由畫布的橡皮擦（學生回報：按了橡皮擦還是鉛筆）
        const px = easy => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px'; document.body.append(d); try { const S = new window.PuppyPaint.Studio(d, { w: 300, h: 200, easyErase: easy }), o = d.querySelector('.pt-top'), ln = () => { const r = o.getBoundingClientRect(), E = (t, x) => o.dispatchEvent(new PointerEvent(t, { clientX: r.left + x * r.width / 300, clientY: r.top + r.height / 2, pointerId: 1, button: 0, bubbles: true })); E('pointerdown', 50); E('pointermove', 200); E('pointerup', 200); }, dark = () => { const a = S.ctx().getImageData(40, 90, 180, 20).data; let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] < 250) n++; return n; }; S.set({ c2: '#000000', alpha: 50 }); ln(); const n1 = dark(); S.setTool('eraser'); ln(); const n2 = dark(); S.setTool('pencil'); return [n1, n2, S.state().size]; } finally { d.remove(); } };
        {   // v3.182.0：介面像 Windows 11；每一關要框的按鈕都在（收進功能表的，框的是功能表）；換色
          const P = window.PuppyPaint, d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1100px;height:600px'; document.body.append(d); try {
            const S = new P.Studio(d, { w: 300, h: 200, easyErase: true }), miss = new Set(), q = k => d.querySelector('[data-k="' + k + '"]'); P.LESSONS.forEach(l => (l.steps || []).forEach(s => (s.hl || []).forEach(k => { S.highlight([k]); if (!d.querySelector('.pt-glow')) miss.add(l.id + ':' + k); })));
            const menus = ['selmenu', 'editmenu', 'viewmenu', 'rotmenu', 'flipmenu', 'outmenu', 'fillmenu', 'sizemenu', 'brushmenu'].filter(k => { q(k).click(); const n = d.querySelectorAll('#ptMenu [data-k]').length; q(k).click(); return n < 2; });
            S.setTool('pencil'); q('slot:2').click(); q('pal:#ed1c24').click(); const c1 = S.state().c1 === '#ed1c24' && S.state().c2 === '#ffffff'; S.setTool('shape', 'oval'); q('slot:2').click(); q('pal:#00a2e8').click(); const c2 = S.state().c2 === '#00a2e8';
            ok(!miss.size && !menus.length && c1 && c2 && !/[\u{1F300}-\u{1FAFF}]/u.test(d.querySelector('.pt-ribbon').textContent), '小畫家：每一關要框的按鈕都找得到、功能表都打得開、自由畫布用鉛筆換色一定換到色彩 1（' + [[...miss].slice(0, 5), menus, c1, c2] + '）');
          } finally { d.remove(); }
        }
        const a = px(true), b = px(false); ok(a[0] > 100 && a[1] === 0 && a[2] === 4 && b[1] >= b[0], '自由畫布：色彩 2 是黑色、透明度一半，橡皮擦還是擦得乾淨，換回鉛筆粗細不變；闖關照 Windows 的規則（' + a + '／' + b + '）');
      }
      if (window.PuppyGem) {   // v3.180.0：💎 汪汪寶石畫
        const X = window.PuppyGem, M = X._t, e = [];
        X.LEVELS.forEach((l, q) => {
          const G = M.scramble(l, 99 + q), cnt = (A, c) => A.filter(v => v === c).length; if (l.pal.some((_, c) => cnt(G, c) !== cnt(l.t, c)) || M.right(l, G) > l.total * .55) e.push(l.id + ' 題目');
          const S = { G: G.slice(), tray: [], cap: 0 }; S.cap = M.capOf(l, S.G); let n = 0; while (!M.solved(l, S.G) && n++ < 3000) { const W = []; l.t.forEach((_, i) => { if (M.wrong(l, S.G, i)) W.push(i); }); const F = M.lift(l, S, W[(n * 7919) % W.length]); if (S.tray.length > S.cap) { e.push(l.id + ' 盒子'); break; } if (!F.length && M.bestMove(l, S) < 0) break; } if (!M.solved(l, S.G)) e.push(l.id + ' 卡住');
        });
        ok(!e.length && X.LEVELS.length === 12 + (PETS.length - 1) * 2, `汪汪寶石畫：${X.LEVELS.length} 張都排得完，隨便點也不會卡住${e.length ? '（' + e.slice(0, 4).join('、') + '）' : ''}`);
        const T = window.PuppyPlaytime, PZ = window.PuppyPuzzle; if (T && PZ.canResume) {   // 時間到：會存進度的遊戲多 2 分鐘，然後存檔離開
          const bk = JSON.stringify(state), t0 = activeTab, hid = []; try {
            T._t.setGuest(false); T._t.reset(); switchTab('puzzle'); for (let d = document.getElementById('tab-puzzle'); d && d !== document.documentElement; d = d.parentElement) if (getComputedStyle(d).display === 'none') { hid.push([d, d.style.cssText]); d.style.setProperty('display', 'block', 'important'); } ['stTut', 'gmTut'].forEach(k => { PZ._t.data()[k] = 1; }); const res = [];
            [[window.PuppyStitch, 'xs-corgi-s', x => { x.pickSpool(0); x.stitch(x.game().lv.g.indexOf(0), true); }], [X, 'gm-heart', x => x.move(x.bestMove(x.game().lv, x.game().S))]].forEach(([mod, id, act]) => {
              T._t.today().used = 0; T._t.reset(); mod._t.start(id, true); act(mod._t); T._t.today().used += T.info().left - 1; T._t.poke(); T._t.tick(); const g1 = T.isGrace() && PZ.isPlaying(); for (let i = 0; i < 119; i++) { T._t.poke(); T._t.tick(); } const mid = PZ.isPlaying(); for (let i = 0; i < 3; i++) { T._t.poke(); T._t.tick(); } res.push(g1 && mid && !PZ.isPlaying() && !!mod._t.saved(id));
            });
            T._t.reset(); T._t.today().used += T.info().left - 50; const u1 = T._t.today().used; window.PuppyMines._t.learn(0); T._t.poke(); T._t.tick(); T._t.tick(); res.push(T._t.today().used === u1); PZ.stop();
            ok(res.every(Boolean), '十字繡、寶石畫：時間到還有 2 分鐘，然後自動存檔離開；教學不扣時間' + (res.every(Boolean) ? '' : '（' + res + '）'));
          } catch (er) { ok(false, '2 分鐘收尾檢查出錯：' + er.message); } finally { try { PZ.stop(); } catch (x) { /* 忽略 */ } hid.forEach(([d, c]) => { d.style.cssText = c; }); const o = JSON.parse(bk); Object.keys(state).forEach(k => { delete state[k]; }); Object.assign(state, o); T._t.setGuest(null); T._t.reset(); switchTab(t0); }
        }
      }
      if (window.PuppyMines) {   // v3.173.0：💣 踩地雷
        const M = window.PuppyMines._t, e = []; 
        window.PuppyMines.LEVELS.slice(0, 5).forEach(lv => { const f = Math.floor(lv.w * lv.h / 2), r = M.make(lv, f), N = M.nbs(lv.w, lv.h), c = M.count(N, r.m); if (r.m.reduce((a, b) => a + b, 0) !== lv.n || c[f] || r.m[f] || !r.fair || !M.solvable(lv.w, lv.h, lv.n, r.m, f)) e.push(lv.id); });
        { const lv = window.PuppyMines.LEVELS[0]; for (let k = 0; k < 300; k++) { const f = k % 36; if (M.steps(lv.w, lv.h, M.make(lv, f).m, f) < M.KEEP) { e.push('第一下就快過關'); break; } } }   // v3.178.1
        M.LESSONS.forEach((L, k) => { const s = [...L.b.join('')], w = L.b[0].length, N = M.nbs(w, L.b.length), m = s.map(x => (/[*F]/.test(x) ? 1 : 0)), d = M.deduce(N, M.count(N, m), s.map(x => (x === 'o' ? 1 : 0)), m.reduce((a, b) => a + b, 0), true), sf = d.safe.map(x => x[0]); if (L.b.some(r => r.length !== w) || s.some((x, i) => (x === '.' && !sf.includes(i)) || (m[i] && !d.mine.has(i)))) e.push('小教室 ' + (k + 1)); });
        ok(!e.length, '踩地雷：第一下一定安全、地雷數量對、題目靠推理就能完成，小教室每一招都推得出來：' + e.join('、'));
      }
      if (window.PuppyCode) {
        const C = window.PuppyCode._t, L4 = C.BY_ID.cbn4;
        const s1 = C.score(['1', '2', '3'], ['1', '3', '5']), s2 = C.score(['5', '0', '7', '2'], ['5', '0', '7', '2']);
        const mk = C.marks(['r', 'y', 'g'], ['r', 'g', 'b']).join();
        const cand = C.candidates(L4, [{ g: ['1', '2', '3', '4'], a: 0, b: 1, marks: [] }]).length;
        ok(s1.a === 1 && s1.b === 1 && s2.a === 4 && mk === 'ok,near,no' && C.starsFor(L4, 7) === 5 && C.starsFor(L4, 9) === 4 && C.starsFor(L4, 12) === 2 && cand === 1440,
          '密碼破解王：1A2B 計算正確（123 猜 135＝1A1B）、顏色每格提示正確、猜越少次星星越多、「還有幾種可能」算得對');
      }
      if (window.PuppyHint && window.PuppyNono && window.PuppyNono._t.BY_ID) {   // v3.64.1 提示不能一直按到完成；v3.64.2 英語沒有愛心限制
        const g = { hints: 0 }, PH = window.PuppyHint;
        const a0 = PH.why(g, 2); g.hints = 1; PH.used(g); const a1 = PH.why(g, 2); g.hintAt -= PH.WAIT * 1000; const a2 = PH.why(g, 2); g.hints = 2; const a3 = PH.why(g, 2);
        ok(a0 === '' && /秒後/.test(a1) && a2 === '' && /用完/.test(a3), '益智提示：要隔 ' + PH.WAIT + ' 秒才能再用，用完次數就不能再按');
        const w0 = PH.text({ hints: 1, hintAt: Date.now() }, 1), w1 = PH.text({ hints: 1, hintAt: Date.now() - PH.WAIT * 1000 - 5 }, 1);
        ok(/再等 \d+ 秒.*剩 1 次/.test(w0) && /剩 1 次/.test(w1) && !/秒/.test(w1) && /用完/.test(PH.text({ hints: 2 }, 0)), '益智提示：還要等的時候，按鈕上直接倒數');
        const q0 = currentQuiz, keepEng = JSON.stringify(state.eng), keepHist = JSON.stringify(state.history);
        state.eng.hearts = 0; currentQuiz = null;   // 舊存檔可能停在 0
        startLesson('kid', 0, 0);
        let n9 = 0; while (currentQuiz && n9 < 12) { const q = currentQuiz.questions[currentQuiz.idx]; if (q.type !== 'intro') { handleAnswer(false, q.word); n9 += 1; } advanceQuestion(); }
        ok(n9 === 12, '英語闖關沒有限制：舊存檔愛心是 0 也能開始，連錯 12 題也不會被擋下來');
        // v3.65.0：關卡全部打開；答對七成以上才有獎勵、才打勾
        const keepAll = JSON.stringify([state.stars, state.xp_total, state.totals, state.claw || null, state.playtime || null, state.pets, state.streak]);
        const playTo = (u, l, bad) => {   // 前 bad 題答錯，其他答對；回傳 [題數, 星星, 經驗值]
          const a = state.stars, b = state.xp_total; currentQuiz = null; startLesson('kid', u, l); let n = 0;
          while (currentQuiz) { const q = currentQuiz.questions[currentQuiz.idx]; if (q.type !== 'intro') { handleAnswer(n >= bad, q.word); n += 1; } advanceQuestion(); }
          return [n, state.stars - a, state.xp_total - b];
        };
        state.eng = Object.assign(state.eng, { track: 'kid', prog: { kid: 0 }, done: {} });
        currentQuiz = null; engPage = { track: '', p: 0 }; renderEnglishTab();
        ok(!document.querySelector('#tab-english .lesson-btn:disabled') && document.querySelectorAll('#tab-english .lesson-btn').length === 24, '關卡全部可以點，一頁 8 個單元');
        const rA = playTo(6, 1, 99), passA = engDone('kid', 19), boxA = document.getElementById('engResult').dataset.pass;
        ok(rA[1] === 0 && rA[2] === 0 && !passA && boxA === '0', '直接學第 7 單元第 2 課、全部答錯：沒有獎勵、不打勾');
        const lim = Math.floor(rA[0] * 0.3), rB = playTo(6, 1, lim + 1), passB = engDone('kid', 19);
        const rC = playTo(6, 1, lim), passC = engDone('kid', 19);
        ok(rB[1] === 0 && !passB && rC[1] === 2 && rC[2] >= 10 && passC && state.eng.prog.kid === 0, `${rA[0]} 題：錯 ${lim + 1} 題不給獎勵、錯 ${lim} 題（七成以上）才過關 +2⭐`);
        engMarkDone('kid', 0); engMarkDone('kid', 2); const p1 = state.eng.prog.kid; engMarkDone('kid', 1);
        ok(p1 === 1 && state.eng.prog.kid === 3 && engDone('kid', 19) && !engDone('kid', 3), '跳著學也記得住哪幾關過了；從頭連續完成幾關算得對');
        closeModal();
        { const k = JSON.parse(keepAll); state.stars = k[0]; state.xp_total = k[1]; state.totals = k[2]; if (k[3]) state.claw = k[3]; else delete state.claw; if (k[4]) state.playtime = k[4]; else delete state.playtime; state.pets = k[5]; state.streak = k[6]; }
        state.eng = JSON.parse(keepEng); state.history = JSON.parse(keepHist); currentQuiz = q0;
      }
      if (window.Puppy24) {
        const T = window.Puppy24._t;
        let good = true;
        window.Puppy24.LEVELS.forEach(lv => {
          for (let k = 0; k < 15; k++) {
            const pr = T.makeProblem(lv);
            if (pr.nums.length !== lv.n || pr.nums.some(n => n < 1 || n > lv.max) || !pr.sol || pr.sol.length !== lv.n - 1 || pr.sol[pr.sol.length - 1][3].join() !== lv.target + ',1') good = false;
          }
        });
        const hard = T.solve(T.BY_ID.m24c, [3, 3, 8, 8]), noFrac = T.solve(T.BY_ID.m24b, [3, 3, 8, 8]);
        ok(good && !!hard && !noFrac && !!T.stepOk(T.BY_ID.m24a, T.fr(3), '-', T.fr(5)) && !!T.stepOk(T.BY_ID.m24b, T.fr(7), '/', T.fr(2)) && !T.stepOk(T.BY_ID.m24c, T.fr(7), '/', T.fr(2)),
          '24 點：每一關出的題目都有解（數字範圍、符號照關卡）；3、3、8、8 要用分數才算得出來；不能變負數、整數關要除得盡');
      }
      if (window.PuppyJam) {
        const J = window.PuppyJam._t, B = window.PuppyJam.BANK;
        const sizes = ['jp1', 'jp2', 'jp3', 'jp4', 'jk1', 'jk2', 'jk3', 'jk4', 'jk5', 'jk6'].map(id => (B[id] || []).length);
        ok(sizes.every(n => n > 0) && J.checkAll(['jp1', 'jp2', 'jp3', 'jk1', 'jk2', 'jk5']), '塞車大脫困：每一題木塊都不重疊，用程式解出來的最少步數和關卡標的一樣（' + sizes.join('、') + ' 題）');
      }
      // v3.49.0：第二批 🔗 一筆連線、🤖 小狗程式迷宮、🔤 英語猜字、🃏 找一組、🗼 河內塔
      if (window.PuppyHanoi) {
        const H = window.PuppyHanoi._t;
        let ok6 = true;
        [3, 4, 5, 6].forEach(n => {
          const pegs = [[], [], []]; for (let d = n; d >= 1; d--) pegs[0].push(d);
          let k = 0;
          while (pegs[2].length < n && k < 100) { const m = H.nextMove(pegs, n, 2); if (!m || !H.canMove(pegs, m[0], m[1])) { ok6 = false; break; } pegs[m[1]].push(pegs[m[0]].pop()); k++; }
          if (k !== H.best(n)) ok6 = false;
        });
        ok(ok6 && !H.canMove([[1], [2], []], 1, 0), '河內塔：照提示一路搬，3～6 個盤子都剛好用最少步數（7、15、31、63）；大的不能壓在小的上面');
      }
      // v3.54.0：第三批 🎹 小狗木琴、🎨 數字畫圖、🏀 拋物線投籃
      if (window.PuppyMelody) {
        const Ml = window.PuppyMelody._t, L = window.PuppyMelody.LEVELS;
        let fine = true;
        L.forEach(lv => {
          for (let t = 0; t < 20; t++) {
            const s = Ml.makeSeq(lv, lv.goal);
            if (s.length !== lv.goal || s.some(k => !lv.keys.includes(k))) fine = false;
            if (!lv.song && s.some((k, i) => i >= 2 && s[i - 1] === k && s[i - 2] === k)) fine = false;
          }
        });
        const tw = Ml.BY_ID.ml4;
        ok(fine && tw.song.length === 14 && tw.song.every(k => tw.keys.includes(k)) && Ml.starsFor(Ml.BY_ID.ml3, 0) === 3 && Ml.starsFor(Ml.BY_ID.ml3, 1) === 2 && Ml.starsFor(Ml.BY_ID.ml1, 5) === 1,
          '小狗木琴：每一關的旋律只用到那一關的琴鍵、不會同一個音連三次；小星星 14 個音；敲錯扣星星最少留 1 顆');
      }
      if (window.PuppyNono) {
        const Nn = window.PuppyNono._t, P = window.PuppyNono.PICS;
        let fine = true, cnt = 0;
        Object.keys(P).forEach(n => P[n].forEach(([, , str]) => {
          cnt++;
          const m = Nn.parse(str);
          if (m.length !== +n || m.some(r => r.length !== +n)) { fine = false; return; }
          const g2 = Nn.solve(Nn.cluesOf(m));
          if (!g2 || g2.some((r, y) => r.some((v, x) => v !== m[y][x]))) fine = false;
        }));
        ok(fine && Nn.clues([1, 1, 0, 1, 0]).join() === '2,1' && Nn.clues([0, 0, 0]).join() === '0' && window.PuppyNono.LEVELS.every(lv => (P[lv.n] || []).length >= 2),
          `數字畫圖：${cnt} 張圖大小都對，而且只靠一排一排推理就能解出唯一答案（不用猜）；數字提示算得對`);
      }
      if (window.PuppyToss) {
        const Tb = window.PuppyToss._t, L = window.PuppyToss.LEVELS;
        const all = L.every(lv => Tb.simulate(lv, lv.sol[0], lv.sol[1], 0) === 'in');
        const flat = { basket: [11, 1.4], walls: [], wind: 0 };
        ok(all && Tb.simulate(L[0], 10, 15, 0) === 'out' && Tb.starsFor(Tb.BY_ID.tb6, 1) === 4 && Tb.starsFor(Tb.BY_ID.tb6, 9) === 2 && Tb.basketX(flat, 3) === 11,
          '拋物線投籃：18 關都有投得進的角度和力量（用物理模擬檢查）；亂投會沒進；投越多次星星越少');
      }
      if (window.PuppyWord) {
        const Wd = window.PuppyWord._t, B = Wd.bank();
        const g1 = Wd.grade('apple', 'paper').join(), g2 = Wd.grade('speed', 'erase').join();
        const kid = [3, 4, 5].every(n => B.answers[n].length > 100 && B.answers[n].every(w => w.length === n && B.valid.has(w) && !(window.PUPPY_VOCAB_BLOCK || []).includes(w)));
        ok(g1 === 'near,near,ok,near,no' && g2 === 'near,no,no,near,near' && kid && !B.answers[3].includes('gun') && B.valid.has('gun'),
          '英語猜字：重複字母的顏色算得對；3～5 個字母的題目各 100 題以上、都在單字庫裡、不會出到不適合的字');
      }
      if (window.PuppySet) {
        const St = window.PuppySet._t;
        const okSet = !St.check([0, 0, 0, 0], [0, 0, 1, 0], [0, 0, 2, 0], 3).length && St.check([0, 0, 0, 0], [0, 0, 1, 0], [1, 0, 2, 0], 3).join() === '0';
        const all4 = St.deck(4), all3 = St.deck(3);
        ok(okSet && all4.length === 81 && all3.length === 27 && St.findSets(all3.slice(0, 9), 3).length >= 0, '找一組：判斷是不是一組、錯的時候指出是哪一種特徵；牌組 27／81 張');
      }
      if (window.PuppyFlow) {
        const Fl = window.PuppyFlow._t;
        let fine = true;
        window.PuppyFlow.LEVELS.forEach(lv => {
          for (let t = 0; t < 5; t++) {
            let p = null; for (let k = 0; k < 20 && !p; k++) p = Fl.generate(lv.n, lv.k);
            if (!p || p.length !== lv.k) { fine = false; continue; }
            const cells = p.flatMap(x => x.sol);
            const step = (a, b) => (Math.abs(a - b) === 1 && Math.floor(a / lv.n) === Math.floor(b / lv.n)) || Math.abs(a - b) === lv.n;
            if (cells.length !== lv.n * lv.n || new Set(cells).size !== cells.length || p.some(x => x.sol.some((c, i) => i && !step(c, x.sol[i - 1])))) fine = false;
          }
        });
        ok(fine, '一筆連線：5×5～8×8 每一題都有答案（電腦的路線剛好填滿每一格、不重疊、一格一格相連）');
      }
      if (window.PuppyBot) {
        const Bt = window.PuppyBot._t;
        const all = window.PuppyBot.LEVELS.every(lv => Bt.run(lv, lv.sol).result === 'ok' && lv.sol.m.length <= lv.main && lv.sol.p.length <= lv.proc && lv.sol.m.length + lv.sol.p.length === lv.par);
        const needProc = window.PuppyBot.LEVELS.filter(lv => lv.proc).every(lv => lv.sol.m.split('').map(c => (c === 'P' ? lv.sol.p : c)).join('').length > lv.main);
        const lv1 = Bt.BY_ID.db1;
        ok(all && needProc && Bt.run(lv1, { m: 'FFFFF', p: '' }).result === 'fall' && Bt.run(lv1, { m: 'FFFB', p: '' }).result === 'nobone' && Bt.run(lv1, { m: 'FFFF', p: '' }).result === 'left',
          '小狗程式迷宮：9 關都照參考答案跑得過、指令數等於建議數；第 6 關以後不用小程式放不下；掉下去、沒骨頭、沒撿完都會被抓到');
      }
      if (window.PuppyLaser) {
        ok(window.PuppyLaser._t.checkAll() && window.PuppyLaser.LEVELS.length === 13, '雷射迷宮 13 關：每一關照答案放鏡子都打得中全部靶心、什麼都不放時打不中');
      }
      if (window.PuppyPento) {
        ok(window.PuppyPento._t.checkAll() && window.PuppyPento.LEVELS.length === 13, '五格骨牌 13 關（3 塊到 12 塊）：每一關的答案都剛好拼滿、不重疊、形狀正確');
      }
      if (window.PuppyGeo) {
        ok(window.PuppyGeo._t.checkAll() && window.PuppyGeo.LEVELS.length === 18, '數學釘板 18 關：每一關的答案都符合題目；正方形有 4 條對稱軸、面積用格子算');
      }
      if (window.PuppyMarble) {
        ok(window.PuppyMarble._t.checkAll() && window.PuppyMarble.LEVELS.length === 25, '滾珠軌道 25 關：照答案擺零件，物理模擬彈珠會進杯子；什麼都不擺進不去');
      }
      if (window.PuppyDomino) {
        // v3.72.0：🧱 創意骨牌：物理模擬（直線、空太遠會停、範例全倒、機關有觸發、大中小混合）、作品碼存讀、小任務條件
        const DM = window.PuppyDomino._t, okDm = DM.checkAll();
        ok(okDm && window.PuppyDomino.LEVELS.length === 9 && window.PuppyPuzzle && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('domino') < 0, '創意骨牌：骨牌一顆推一顆、離太遠會停、6 個範例全倒且機關都有動、9 個小任務都做得到、作品碼存了讀得回來' + (okDm ? '' : '：' + (DM.msgs || []).join('；')));
      }
      if (window.PuppyMech) {
        // v3.86.0：⚙️ 機關工坊：零件、19 個任務關的資料、自動接軌道、作品碼；載入過物理元件（cannon.js）時再跑每一關的解法
        const MK = window.PuppyMech._t, okMk = MK.checkAll(!!window.CANNON);
        ok(okMk && window.PuppyMech.LEVELS.length === 21 && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('mech') < 0, '機關工坊：26 種零件、3 個工坊 19 關（照解法擺會過、不擺不會過）、軌道自動接好、作品碼存了讀得回來' + (okMk ? '' : '：' + (MK.msgs || []).join('；')));
      }
      {
        // v3.73.0：🎄 聖誕期間（12/1～12/25）自動換節慶裝飾，12/26 起恢復；裝飾不能擋到按鈕
        const SZ = window.PuppySeason;
        let okSz = !!SZ;
        if (SZ) {
          const D = (m, d) => new Date(2026, m - 1, d, 12);
          okSz = SZ.isXmas(D(12, 1)) && SZ.isXmas(D(12, 18)) && SZ.isXmas(D(12, 25)) && !SZ.isXmas(D(11, 30)) && !SZ.isXmas(D(12, 26)) && !SZ.isXmas(D(1, 1)) && !SZ.isXmas(D(7, 1))
            && SZ.countdown(D(12, 18)) === '🎄 再 7 天聖誕節' && SZ.countdown(D(12, 24)) === '🎄 今天平安夜' && SZ.countdown(D(12, 25)) === '🎅 聖誕快樂！';
          const was = SZ.isOn();
          SZ.apply();
          const snow = document.querySelector('.xm-snow');
          const lay = document.querySelector('.layout');
          okSz = okSz && document.body.classList.contains('xmas') && !!snow && getComputedStyle(snow).pointerEvents === 'none'
            && (!lay || Number(getComputedStyle(lay).zIndex) > Number(getComputedStyle(snow).zIndex));
          if (!was) { SZ.remove(); okSz = okSz && !document.body.classList.contains('xmas') && !document.querySelector('.xm-snow') && !document.getElementById('xmasStyle'); }
        }
        ok(okSz, '聖誕裝飾：12/1～12/25 才出現、12/26 自動恢復；倒數文字正確；雪花不擋按鈕、在內容後面；拿掉後不留痕跡');
      }
      if (window.PuppyBubble) {
        // v3.85.0：🐲 小藍龍泡泡島：100 關資料、跳躍物理、抽 7 關地形檢查（完整 100 關在 tools/check_bubble.js）、泡泡包住和連鎖、電腦自己打完第 1 關
        const BB = window.PuppyBubble._t, okBb = BB.checkAll();
        ok(okBb && window.PuppyBubble.LEVELS.length === 10 && window.PuppyPuzzle && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('bubble') < 0, '小藍龍泡泡島：100 關、跳躍物理、地形檢查、泡泡包住和連鎖、電腦自己打完第 1 關' + (okBb ? '' : '：' + (BB.msgs || []).join('；')));
      }
      if (window.PuppyPipe) {
        // v3.87.0：💧 汪汪接水管：30 關資料、每關找得到路、放／蓋掉（扣分）、水流與漏水、十字交叉、單行道、傳送洞、花盆、快放水、電腦玩 3 關（完整 30 關×40 種順序在 tools/check_pipe.js）
        const PP = window.PuppyPipe._t, okPp = PP.checkAll();
        ok(okPp && window.PuppyPipe.LEVELS.length === 30 && window.PuppyPuzzle && (window.PuppyPuzzle.RANDOM_HUBS || []).indexOf('pipe') < 0, '汪汪接水管：30 關都找得到路、放水管和蓋掉扣分、水流漏水判斷、十字交叉、單行道、傳送洞、花盆、快放水、電腦玩過 3 關' + (okPp ? '' : '：' + (PP.msgs || []).join('；')));
      }
      if (window.PuppyJigsaw) {
        // 🧩 拼圖樂園：66 關資料、每一塊都在板子裡而且有介紹、放對會記住、靠近才會吸住；測完把學生拼到一半的紀錄放回去
        const JP = window.PuppyJigsaw, J = JP._t, badJ = J.checkAll(), cat = window.PuppyPuzzle || {};
        const oneJ = JP.LEVELS.every((l, i) => l.name && l.stars > 0 && l.xp > 0 && JP.LEVELS.findIndex(x => x.id === l.id) === i);
        const cnt = q => JP.LEVELS.filter(q).length;
        ok(!badJ.length && oneJ && JP.LEVELS.length === 66 && J.BY_ID.jgt5.n === 22 && J.BY_ID.jgc5.n === 29 && cnt(l => l.kind === 'ani' && l.n === 100) === 9 && cnt(l => l.kind === 'inst') === 16
          && (cat.RANDOM_HUBS || []).indexOf('jigsaw') < 0, '拼圖樂園：66 關、台灣 22 縣市、臺中 29 區、動物 9 幅各有 100 片、樂器 16 種，每一塊位置和介紹都正確' + (badJ.length ? '：' + badJ.slice(0, 3).join('；') : ''));
      } else ok(false, '拼圖樂園沒有載入');
      if (window.PuppyMagnet) {
        const Mg = window.PuppyMagnet._t, L = window.PuppyMagnet.LEVELS;
        ok(Mg.checkAll() && L.length === 17 && Mg.simulate(L[0].pz, {}) !== 'goal',
          '磁力彈珠 17 關：照答案擺磁鐵，物理模擬彈珠會進洞；不擺磁鐵進不去；答案的位置都合規定');
      }
      if (window.PuppySoma) {
        ok(window.PuppySoma._t.checkAll() && window.PuppySoma.LEVELS.length === 10, '索瑪立方塊 10 關：每一關的答案都剛好填滿造型（7 塊拼成 3×3×3），積木形狀正確');
      }
      // v3.78.0（老師 12-20）：記每關開始幾次（同一天第 2 次才算「試好幾次的一天」）＋7 款遊戲的 💡 提示（照答案放一塊、一局 2 次、用了少一顆星）
      if (window.PuppyPuzzle && window.PuppyHint && ['PuppyLaser', 'PuppyPento', 'PuppyGeo', 'PuppyMarble', 'PuppyMagnet', 'PuppySoma', 'PuppyBot'].every(n => window[n])) {
        const msgs = [], pane = document.getElementById('tab-puzzle'), disp = pane.style.display, snap = JSON.stringify(state);
        try {
          pane.style.display = 'block';
          const PZ = window.PuppyPuzzle, D = PZ._t.data();
          D.tries = {}; D.tryd = {}; D.tryt = {};
          const once = () => { PZ._t.startLevel('c3a'); PZ.stop(); };
          once(); if (D.tries.c3a !== 1 || D.tryd.c3a) msgs.push('開始 1 次：tries 1、還不算試好幾次的一天');
          once(); if (D.tries.c3a !== 2 || D.tryd.c3a !== 1) msgs.push('同一天第 2 次：試好幾次的天數 1');
          once(); if (D.tries.c3a !== 3 || D.tryd.c3a !== 1) msgs.push('同一天第 3 次：天數不再加');
          D.tryt.d = '2000-01-01'; once(); once(); if (D.tryd.c3a !== 2) msgs.push('換一天又試 2 次：天數 2');
          window.PuppyLaser._t.start('lz05'); PZ.stop();
          if (D.tries.lz05 !== 1) msgs.push('子遊戲開始一關也會記（雷射迷宮）');
          ['PuppyLaser', 'PuppyPento', 'PuppyGeo', 'PuppyMarble', 'PuppyMagnet', 'PuppySoma', 'PuppyBot'].forEach(name => {
            const M = window[name], T = M._t;
            M.LEVELS.forEach(lv => {
              try {
                T.start(lv.id);
                let g = T.game();
                for (let k = 0; k < 3; k++) { g = T.game(); if (!g || g.done) break; g.hintAt = 0; T.hint(); }
                g = T.game();
                if (!g) { msgs.push(name + ' ' + lv.id + '：提示後遊戲不見了'); return; }
                const need = lv.pz && lv.pz.sol ? Math.min(T.HINT_MAX, lv.pz.sol.length) : T.HINT_MAX;   // 答案只有 1 塊：第 2 次會說「都放好了」不扣次數
                if (!g.done && g.hints !== need) msgs.push(name + ' ' + lv.id + '：按 3 次提示應該只用掉 ' + need + ' 次（實際 ' + g.hints + '）');
                if (g.done && g.result && lv.stars > 1 && g.result.stars && g.result.stars !== lv.stars - 1) msgs.push(name + ' ' + lv.id + '：用了提示過關應該少一顆星');
                if (name === 'PuppyLaser' && !g.done) { const s0 = lv.pz.sol[0], p = g.pieces[s0[0] + ',' + s0[1]]; if (!p || p.k !== s0[2] || p.o !== s0[3]) msgs.push('雷射 ' + lv.id + '：提示沒有放答案的鏡子'); }
                if (name === 'PuppyBot' && lv.proc && g.prog.p !== lv.sol.p) msgs.push('程式迷宮 ' + lv.id + '：第 1 次提示應該寫好小程式');
              } catch (e) { msgs.push(name + ' ' + lv.id + ' 出錯：' + e.message); }
            });
            try { PZ.stop(); } catch (e) { /* 忽略 */ }
          });
        } catch (e) { msgs.push('出錯：' + e.message); }
        try { window.PuppyPuzzle.stop(); } catch (e) { /* 忽略 */ }
        const o = JSON.parse(snap); Object.keys(state).forEach(k => { if (!(k in o)) delete state[k]; }); Object.assign(state, o); saveState();   // 測試拿到的星星、紀錄都還原
        pane.style.display = disp;
        ok(!msgs.length, '益智挑戰：每開一局記一次（同一天第 2 次才算試好幾次的一天）；雷射、五格骨牌、釘板、滾珠、磁力彈珠、索瑪、程式迷宮每一關都能用 💡 提示，一局最多 2 次、用了少一顆星' + (msgs.length ? '｜' + msgs.slice(0, 6).join('；') : ''));
      }
      // v3.74.0（老師 12-18）：益智挑戰加關卡＋📖 解答鈕（v3.135.0：經驗值滿 3000、學習滿 20 天，或超級 VIP）
      if (window.PuppyAnswer && window.PuppyHanoi) {
        const msgs = [], keepA = [state.stars, state.xp_total, state.history, state.vip], A = window.PuppyAnswer;
        const see = (stars, xp, days, vip) => { state.stars = stars; state.xp_total = xp; state.vip = { on: vip }; state.history = {}; for (let i = 0; i < days; i++) state.history['2026-01-' + String(i + 1).padStart(2, '0')] = { xp: 5 }; return A.ok() && A.btn('xAns').includes('id="xAns"'); };
        if (see(99999, 2999, 20, false)) msgs.push('星星多、經驗值不夠也出現解答鈕');
        if (see(0, 3000, 19, false)) msgs.push('19 天就出現解答鈕');
        if (!see(0, 3000, 20, false)) msgs.push('3000 經驗值、20 天沒有解答鈕');
        if (!see(0, 49, 0, true)) msgs.push('超級 VIP 沒有解答鈕');
        [state.stars, state.xp_total, state.history, state.vip] = keepA;
        const H = window.PuppyHanoi._t;
        window.PuppyHanoi.LEVELS.forEach(lv => {
          const pegs = H.firstPegs(lv), sol = H.solution(pegs, lv.n, H.target(lv)), sim = pegs.map(p => p.slice());
          let good = true;
          sol.forEach(([a, b]) => { if (!H.canMove(sim, a, b)) good = false; sim[b].push(sim[a].pop()); });
          if (!good || sim[H.target(lv)].length !== lv.n || sol.length !== H.minMoves(lv)) msgs.push('河內塔 ' + lv.id + ' 解答不對');
        });
        if (window.PuppyHanoi.LEVELS.length !== 11) msgs.push('河內塔關卡數');
        if (window.PuppyToss) window.PuppyToss.LEVELS.forEach(lv => { if (lv.sol && window.PuppyToss._t.simulate(lv, lv.sol[0], lv.sol[1], 0) !== 'in') msgs.push('投籃 ' + lv.id + ' 解答投不進'); });
        if (window.PuppyToss && window.PuppyToss.LEVELS.length !== 18) msgs.push('投籃關卡數');
        if (window.PuppyBot && window.PuppyBot.LEVELS.length !== 14) msgs.push('小狗程式迷宮關卡數');
        if (window.PuppyFlow && window.PuppyFlow.LEVELS.length !== 9) msgs.push('一筆連線關卡數');
        if (window.PuppyTangram && window.PuppyTangram.LEVELS.length !== 18) msgs.push('七巧板關卡數');
        if (window.PuppyNono && window.PuppyNono.LEVELS.map(lv => lv.n).join() !== '5,6,7,8,9,10,12,14,15') msgs.push('數字畫圖關卡大小');
        if (window.PuppyPuzzle) {
          const PZ = window.PuppyPuzzle._t;
          ['c2a', 'c3d', 'c4b'].forEach(id => {
            const lv = PZ.BY_ID[id];
            if (!lv) { msgs.push('方塊少了 ' + id); return; }
            const cube = PZ.makeCube(lv.n), mix = PZ.scrambleMoves(lv.n, lv.steps);
            mix.forEach(([a, l, q]) => PZ.turn(cube, a, l, q));
            mix.slice().reverse().forEach(([a, l, q]) => PZ.turn(cube, a, l, q === 2 ? 2 : -q));
            if (!PZ.isSolved(cube)) msgs.push('方塊 ' + id + ' 倒著轉回不去');
          });
        }
        ok(!msgs.length, '📖 解答鈕：經驗值滿 3000 而且學滿 20 天才看得到（星星不算，超級 VIP 一定看得到）；河內塔 11 關、投籃 12 關照解答都過；程式迷宮 14 關、連線 9 關、七巧板 18 關、15×15 數字畫圖；方塊解答示範倒著轉就還原' + (msgs.length ? '：' + msgs.join('、') : ''));
      }
      // v3.38.0：加到主畫面（自動測試的瀏覽器不是 App 模式，搬家碼頁最下面要出現卡片；iPad 顯示圖解步驟、有一鍵事件時顯示按鈕）
      if (window.PuppyA2HS) {
        if (window.PuppyTyping && window.PuppyTyping.isExam()) window.PuppyTyping._t.releaseLock();   // 前面的測驗檢查可能還鎖著，切不了分頁
        const A = window.PuppyA2HS, was = activeTab;
        switchTab('transfer');
        const bx = document.getElementById('a2hsBox');
        const shown = !!bx && !bx.hidden && /汪汪學習/.test(bx.textContent) && /student-192\.png/.test(bx.innerHTML);
        const ios = A._t.stepsHtml({ ios: true }, '汪汪學習'), andr = A._t.stepsHtml({ android: true }, '汪汪學習');
        A._t.setDeferred({ prompt() {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
        const oneBtn = !!(bx && bx.querySelector('[data-a2hs-go]'));
        A._t.setDeferred(null);
        switchTab(was);
        ok(shown && !A.isStandalone() && /加入主畫面/.test(ios) && /新增/.test(ios) && /安裝/.test(andr) && oneBtn && !!bx && bx === document.getElementById('tab-transfer').firstElementChild && bx.querySelectorAll('[data-a2hs-pick]').length === 2, '搬家碼頁最上方有「加到主畫面」卡片（iPad、Android 各一個按鈕）；iPad 是圖解步驟、Chrome 有一鍵按鈕');
      }
      // v3.39.0：⏰ 益智遊戲每日時間（基本 8 分、每關 +2 分最多 20 分、老師星星可超過上限、不留到隔天、用完這一局玩完才鎖）
      if (window.PuppyPlaytime && window.PuppyPuzzle) {
        const T = window.PuppyPlaytime, PZ = window.PuppyPuzzle, was = activeTab, keep = state.playtime;
        let paneDisp = null;
        const msgs = [];
        try {
          state.playtime = {};
          T._t.setLevel(() => 1);
          const yd = new Date(Date.now() - 86400000), z = v => String(v).padStart(2, '0');
          state.playtime.days = { [`${yd.getFullYear()}-${z(yd.getMonth() + 1)}-${z(yd.getDate())}`]: { used: 0, lv: { a: 1, b: 1, c: 1 }, bonus: 30 } };
          if (T.info().total !== 8 * 60) msgs.push('昨天的時間留到今天了');
          const a1 = T.earn('t:a', ''), a2 = T.earn('t:a', '');
          if (a1 !== 2 || a2 !== 0) msgs.push('同一關一天只能加一次');
          for (let i = 0; i < 15; i++) T.earn('t:x' + i, '');
          if (T.info().total !== 28 * 60) msgs.push('關卡加時沒有停在 20 分');
          if (T.addBonus(5) !== 5 || T.info().total !== 33 * 60) msgs.push('老師星星沒有超過上限加上去');
          // v3.86.1：最高親密度 Lv2～5 每級 +2 分、之後每級 +1 分；基本＋親密度最多 20 分；學習加時、老師星星另外算
          T._t.setLevel(() => 5);
          if (T.info().lvMin !== 8 || T.info().total !== 41 * 60) msgs.push('Lv5 應該每天多 8 分鐘（基本＋親密度 16 分）');
          T._t.setLevel(() => 7);
          if (T.info().lvMin !== 10 || T.info().lvFull) msgs.push('Lv7 應該多 10 分鐘、還沒加滿');
          T._t.setLevel(() => 9);
          if (T.info().lvMin !== 12 || !T.info().lvFull) msgs.push('Lv9 應該剛好加滿（基本 8＋親密度 12＝20 分）');
          T._t.setLevel(() => 20);
          if (T.info().lvMin !== 12 || T.info().total !== 45 * 60) msgs.push('基本＋親密度沒有停在 20 分');
          { const bh = T._t.barHtml(), tp = maxBondPet();
            if (!bh.includes('最高親密度') || !bh.includes(tp.name) || bh.includes('🐶 親密度')) msgs.push('時間條應該寫「最高親密度 LvX（' + tp.name + '）」'); }
          T._t.setLevel(() => 1);
          T._t.today().used = T.info().total;
          // 打字測驗的測試可能把分頁鎖在打字，所以直接把益智挑戰分頁打開（測完還原）
          const pane = document.getElementById('tab-puzzle');
          paneDisp = pane.style.display;
          pane.style.display = 'block';
          PZ.stop();   // 前面的測試可能停在某個子遊戲裡
          T.refresh();
          const bar = document.getElementById('ptBar');
          if (!T.locked() || !pane.querySelector('.pt-lock') || !bar || bar.style.display === 'none' || !/0:00/.test(bar.textContent)) msgs.push('時間用完沒有顯示休息卡和 0:00');
          T._t.setGrace(true);
          PZ._t.startLevel('c3a');
          if (!PZ.isPlaying()) msgs.push('時間剛好用完時正在玩的那一局應該可以玩完');
          T._t.setGrace(false);
          T._t.tick();
          if (PZ.isPlaying() || !pane.querySelector('.pt-lock')) msgs.push('用完時間後開新的一局沒有被擋下');
          { // v3.100.0：棋類小教室不扣時間；時間用完也能從休息卡進去，但比賽還是擋下
            const n0 = pane.querySelectorAll('[data-room]').length, want = PZ.rooms().reduce((a, h) => a + h.list.length, 0);
            if (want !== 6 || n0 !== want) msgs.push(`休息卡的小教室按鈕 ${n0} 個，應該 6 個`);
            PZ.rooms().forEach(h => h.list.forEach((x, k) => {
              PZ.show(); const b = pane.querySelector(`[data-room="${h.id},${k}"]`); if (b) b.click();
              const u0 = T._t.today().used; T._t.poke(); T._t.tick(); T._t.tick();
              if (!PZ.isFree() || PZ.isPlaying() || T._t.today().used !== u0 || !bar.classList.contains('pt-free') || !/不扣時間/.test(bar.textContent)) msgs.push(h.name + x + '時間用完進不去、扣了時間或沒有標示');
              PZ.stop();
            }));
            window.PuppyChess._t.start('ai', 'cs1'); T._t.tick();
            if (PZ.isPlaying()) msgs.push('時間用完還能開始下棋比賽');
            PZ.stop(); T.refresh();
          }
          T._t.today().used = 0;
          PZ.show(); T.refresh();
          if (pane.querySelector('.pt-lock') || !/33:00/.test(bar.textContent)) msgs.push('還有時間時應該看到遊戲選單和剩下時間');
        } catch (e) { msgs.push('出錯：' + e.message); }
        T._t.reset();
        T._t.setLevel(() => maxBondLevel());
        state.playtime = keep;
        try { if (window.PuppyPuzzle.stop) window.PuppyPuzzle.stop(); } catch (e) { /* 忽略 */ }
        if (paneDisp !== null) document.getElementById('tab-puzzle').style.display = paneDisp;
        switchTab(was);
        ok(!msgs.length, '益智遊戲每日時間：基本 8 分、最高親密度 Lv5 前每級 +2、之後 +1（基本＋親密度最多 20）、每關 +2 分（同關一天一次、最多 20 分）、老師星星可超過上限、昨天的不留、用完這局玩完才鎖' + (msgs.length ? '：' + msgs.join('、') : ''));
      }
      // v3.55.0：🔑 沒輸入同步碼（訪客）：基本 5 分、親密度不加、5 年級以上才加時間；有同步碼：太簡單的數學課星星打對折、不加時間
      if (window.PuppyPlaytime && window.PuppyMath && window.PuppyMath._t) {
        const T = window.PuppyPlaytime, MT = window.PuppyMath._t, keepPt = state.playtime, keepStars = state.stars, mc = MT.data(), keepProg = mc.prog, keepDays = mc.days;
        const msgs = [];
        try {
          state.playtime = {};
          T._t.setLevel(() => 5);
          T._t.setGuest(true);
          if (!T.guest() || T.info().total !== 5 * 60 || T.info().lvMin !== 0) msgs.push('訪客應該是基本 5 分、親密度不加');
          if (T.earn('g:a', '', { gr: 3 }) !== 0) msgs.push('訪客做 3 年級的關卡不應該加時間');
          if (T.earn('g:n', '') !== 0) msgs.push('訪客做沒標年級的關卡不應該加時間');
          if (T.earn('g:b', '', { gr: 5 }) !== 2 || T.info().total !== 7 * 60) msgs.push('訪客做 5 年級的關卡應該 +2 分');
          T.refresh();
          if (!/5 年級以上/.test(T.lockHtml()) || !/同步碼/.test(T.lockHtml())) msgs.push('訪客的休息卡沒有說明 5 年級以上才加時間');
          T._t.setGuest(false);
          if (T.guest() || T.info().total !== (8 + 8 + 2) * 60) msgs.push('有同步碼應該照原本規則（基本 8、Lv5 多 8）');
          if (T.earn('r:a', '', { gr: 1, easy: true }) !== 0) msgs.push('太簡單的課不應該加時間');
          if (T.earn('r:b', '', { gr: 1 }) !== 2) msgs.push('有同步碼做 1 年級的課（不算太簡單）應該照樣 +2 分');
          // 數學教室：精熟 5 年級後做 1 年級的課
          mc.prog = { u13: 3 }; mc.days = {};
          const s0 = state.stars;
          MT.startCourse('a1'); MT.run().firstOk = 10; MT.finishNow();
          if (MT.last().gotStars !== 1 || state.stars !== s0 + 1 || !/打對折/.test(MT.last().note)) msgs.push('有同步碼做太簡單的課，3 顆星應該只拿 1 顆（' + MT.last().gotStars + '）');
          T._t.setGuest(true);
          mc.prog = { u13: 3 }; mc.days = {};
          const s1 = state.stars;
          MT.startCourse('a1'); MT.run().firstOk = 10; MT.finishNow();
          if (MT.last().gotStars !== 3 || state.stars !== s1 + 3) msgs.push('訪客的星星不打折（只是不加時間）');
          if (Object.keys(T._t.today().lv).some(k => k === 'math:a1')) msgs.push('訪客做 1 年級的課不應該加時間');
          MT.setView('home');
          // 益智挑戰：訪客只開放 24 點、數獨、小狗程式迷宮、密碼破解王
          const PZ = window.PuppyPuzzle;
          if (PZ && PZ.hubOpen) {
            if (!PZ.hubOpen('m24') || !PZ.hubOpen('code') || PZ.hubOpen('cube') || PZ.hubOpen('gomoku') || PZ.hubOpen('quickdraw')) msgs.push('訪客開放的遊戲不對');
            const pane = document.getElementById('tab-puzzle'), disp = pane.style.display;
            pane.style.display = 'block'; PZ.stop(); PZ._t.setHub('cube'); PZ.show();
            const locks = pane.querySelectorAll('[data-hub-lock]').length, open = pane.querySelectorAll('[data-hub]').length;
            if (locks < 10 || open !== 4 || !pane.querySelector('[data-hub="m24"].on') || !pane.querySelector('.pz-guest-note')) msgs.push(`訪客益智選單：鎖 ${locks} 款、開 ${open} 款`);
            T._t.setGuest(false); PZ.show();
            if (pane.querySelectorAll('[data-hub-lock]').length) msgs.push('有同步碼不應該鎖遊戲');
            PZ.stop(); pane.style.display = disp;
          }
        } catch (e) { msgs.push('出錯：' + e.message); }
        T._t.setGuest(null); T._t.reset();
        T._t.setLevel(() => maxBondLevel());
        state.playtime = keepPt; state.stars = keepStars; mc.prog = keepProg; mc.days = keepDays;
        ok(!msgs.length, '🔑 沒輸入同步碼：基本 5 分、親密度不加、5 年級以上的關卡才加時間；有同步碼：太簡單的數學課星星打對折、不加時間；訪客益智挑戰只開放 4 款' + (msgs.length ? '：' + msgs.join('、') : ''));
      }
      // v3.34.0：互動實驗室
      if (window.PuppyLab) {
        const hubSym = (window.PuppyPuzzle && window.PuppyPuzzle._t) ? !document.querySelector('#tab-puzzle [data-hub="sym"]') : true;
        ok(window.PuppyLab.LABS.filter(l => l.home !== 'zh').length === 11 && !!document.getElementById('tab-lab') && !!document.querySelector('.nav-tab[data-tab="lab"]') && hubSym, '互動實驗室分頁：11 個實驗室的程式都在，益智挑戰裡已經沒有對稱魔法工坊');
        // v3.45.0：對稱魔法工坊搬到數學教室
        switchTab('lab'); window.PuppyLab._t.hall();
        const hallSym = !!document.querySelector('#tab-lab [data-lab="sym"]'), hallN = document.querySelectorAll('#tab-lab [data-lab]').length;
        { const mo = document.querySelector('#tab-lab a[data-ext][href="https://linyuchi58.github.io/moon-lab/"]'); ok(!!mo && mo.target === '_blank' && /月亮與太陽實驗室/.test(mo.textContent), '實驗室大廳有「月亮與太陽實驗室」連結（新分頁打開，不給星星）'); }
        switchTab('math'); window.PuppyMath._t.setView('home'); window.PuppyMath.show();
        const mp = document.getElementById('tab-math');
        const navOk = /數學教室/.test(document.querySelector('.nav-tab[data-tab="math"]').textContent) && /數學教室/.test(mp.textContent);
        const btn = mp.querySelector('#mcSym'); if (btn) btn.click();
        const symIn = window.PuppyLab.hostedIn(mp) && !!mp.querySelector('#lbSubHome') && /回數學教室/.test(mp.textContent);
        const hb = mp.querySelector('#lbHall'); if (hb) hb.click();
        const backOk = !window.PuppyLab.hostedIn(mp) && !!mp.querySelector('#mcSym');
        switchTab('lab'); const labOk = !!document.querySelector('#tab-lab [data-lab="lever"]');
        switchTab('today');
        ok(!hallSym && hallN === 10 && navOk && !!btn && symIn && backOk && labOk, '心算挑戰改名「數學教室」；對稱魔法工坊在數學教室打開、可以回數學教室，實驗室大廳有 10 個（v3.92.0 岩石礦物、v3.93.0 地震防災、v3.163.0 聲光）');
      }
      if (window.PuppyLabLever) {
        const LT = window.PuppyLabLever._t;
        ok(LT.checkAll() && window.PuppyLabLever.LEVELS.length === 5, '槓桿平衡工坊：5 個任務照答案掛都平衡、一開始不平衡、禮物盒量得出來；左 4×10g＝右 2×20g' + (LT.errs && LT.errs.length ? '：' + LT.errs.join('、') : ''));
      }
      if (window.PuppyLabPulley) {   // v3.58.0
        const PT = window.PuppyLabPulley._t;
        ok(PT.checkAll() && window.PuppyLabPulley.LEVELS.length === 6, '滑輪齒輪工坊：定滑輪不省力、動滑輪省一半要拉兩倍長、滑輪組力＝重物÷段數；咬合齒輪反方向、中間齒輪不改快慢、鏈條同方向；6 個任務照答案做都過、錯的不過' + (PT.errs && PT.errs.length ? '：' + PT.errs.join('、') : ''));
      }
      if (window.PuppyLabCircuit) {
        const CT = window.PuppyLabCircuit._t;
        ok(CT.checkAll() && window.PuppyLabCircuit.LEVELS.length === 6, '小小電路實驗室：電池串聯更亮、反接抵消、並聯亮度不變；燈泡串聯變暗；兩條線接到燈泡同一塊金屬＝短路不會亮；電池太多燒斷燈絲、短路燒斷電線；導體／絕緣體正確；6 個任務照答案接都過關' + (CT.errs && CT.errs.length ? '：' + CT.errs.join('、') : ''));
      }
      if (window.PuppyLabEmag) {   // v3.59.0
        const ET = window.PuppyLabEmag._t;
        ok(ET.checkAll() && window.PuppyLabEmag.LEVELS.length === 5, '電磁鐵實驗室：通電才有磁性、圈數和電池越多吸越多、木棒空心吸不起來、電池反過來 N S 對調；電線在上面電流往北指北針往西偏、反過來往東；5 個任務照答案做都過、改兩個條件不算公平' + (ET.errs && ET.errs.length ? '：' + ET.errs.join('、') : ''));
      }
      if (window.PuppyLabOptics) {
        const OT = window.PuppyLabOptics._t;
        ok(OT.checkAll() && window.PuppyLabOptics.LEVELS.length === 4, '光線魔法師：45 度鏡子轉 90 度、入射角＝反射角、進水偏向法線且玻璃偏更多、垂直不偏折、水底硬幣看起來變淺；反射任務一開始打不中但轉得出答案、尋寶直接瞄準會打歪' + (OT.errs && OT.errs.length ? '：' + OT.errs.join('、') : ''));
      }
      if (window.PuppyLabLens) {
        const LT2 = window.PuppyLabLens._t;
        ok(LT2.checkAll() && window.PuppyLabLens.LEVELS.length === 4, '透鏡放大鏡工坊：平行光經凸透鏡交在焦點、凹透鏡發散；2F 一樣大、F～2F 倒立放大、2F 外倒立縮小、F 以內正立放大；近視戴凹透鏡剛好聚在視網膜' + (LT2.errs && LT2.errs.length ? '：' + LT2.errs.join('、') : ''));
      }
      if (window.PuppyLabPlant) {   // v3.87.0
        const PL = window.PuppyLabPlant._t;
        ok(PL.checkAll() && window.PuppyLabPlant.LEVELS.length === 8, '植物實驗室：種子要水、空氣、適當溫度才發芽（暗處也會發芽）、公平實驗只改一個條件；光合作用缺陽光、水、二氧化碳任一樣就不做養分；分類題答案都在選項裡；小農夫會照顧的玩法 100 種天氣都能結果、完全不管不會過；8 個任務' + (PL.errs && PL.errs.length ? '：' + PL.errs.join('、') : ''));
      }
      if (window.PuppyLabRock) {   // v3.92.0
        const RL = window.PuppyLabRock._t;
        ok(RL.checkAll() && window.PuppyLabRock.LEVELS.length === 10, '岩石礦物實驗室：三大岩類各 3 種、岩石循環規則和最快步數、摩氏硬度 1～10、滑石＜方解石＜硬幣＜石英；保護土壤在經費內有解、亂放不會過；題庫沒有重複；10 個任務' + (RL.errs && RL.errs.length ? '：' + RL.errs.join('、') : ''));
      }
      if (window.PuppyLabQuake) {   // v3.93.0
        const QL = window.PuppyLabQuake._t;
        ok(QL.checkAll() && window.PuppyLabQuake.LEVELS.length === 13, '地震防災實驗室：震度 10 級、近大遠小、和課本地震報告的各地震度接近；抗震大樓在經費內有解、什麼都不做不會過；3 張逃生地圖都走得到操場；避難包必需品背得動；題目答案不重複；13 個任務' + (QL.errs && QL.errs.length ? '：' + QL.errs.join('、') : ''));
      }
      {   // v3.165.1：顯示卡重開後重畫
        const w = document.getElementById('worldCanvas'), c = w && w.getContext('2d'), ST = window.PuppyStandee, P3 = window.Puppy3D;
        if (c && ST && P3) {
          const k = c.getTransform().a, r0 = ST.redraw, r1 = P3.redraw; let got = '';
          c.setTransform(3, 0, 0, 3, 0, 0); w.dispatchEvent(new Event('contextrestored')); const k2 = c.getTransform().a;
          try { ST.redraw = () => { got += 'S'; }; P3.redraw = () => { got += '3'; }; window.dispatchEvent(new Event('puppy-redraw')); } finally { ST.redraw = r0; P3.redraw = r1; }
          ok(k2 === k && got === '3S', '電腦睡醒、顯示卡重開後：畫面比例恢復，寵物和立牌會重畫');
        }
      }
      {   // v3.164.1：學生回報：魔術方塊上下一直轉、小藍龍的脖子飾品、考試換分頁先問
        const T = window.PuppyPuzzle && window.PuppyPuzzle._t, P3 = window.Puppy3D, P = window.PuppyPaint;
        if (T && T.upright) {
          T.setView(150, 20); const u = T.upright(T.vm()); T.setView(-28, -38); const u0 = T.upright(T.vm());
          ok(Math.abs(u.a) <= 55 && Math.abs(u0.a + 28) < 0.01, '魔術方塊：轉到底面以後還能繼續轉，按鈕會把方塊擺正');
        }
        if (P3 && P3.model('小藍龍')) {
          const c = document.createElement('canvas'); c.width = c.height = 200;
          const A = P3.drawStatic(c.getContext('2d'), '小藍龍', { cx: 100, bottom: 190, height: 150 }).anchor;
          ok(A.ny > A.ey + 0.7 * A.u, '小藍龍的脖子飾品在嘴巴下面，不會蓋住臉');
        }
        if (P && P.inExam) {
          const ie = P.inExam, at = activeTab, ask = window.PuppyAsk; let n = 0;
          try {
            activeTab = 'computer'; P.inExam = () => true;
            window.PuppyAsk = Object.assign(() => { n += 1; return { then(f) { f(false); } }; }, { open: false });
            switchTab('today'); ok(n === 1 && activeTab === 'computer', '電腦教室考試中按到別的分頁：先問，按取消就留在考試');
          } finally { P.inExam = ie; window.PuppyAsk = ask; activeTab = at; }
        }
      }
      if (window.PuppyUpdate) {   // v3.164.0
        const U = window.PuppyUpdate, UT = U._t, next = APP_BUILD.replace(/\d+$/, n => +n + 1); let went = 0; UT.reset(); UT.setGo(() => { went++; }); UT.use = Date.now();
        const old = U.news('20200101-1') === false && U.news(APP_BUILD) === false && !UT.card, tab0 = activeTab, q0 = currentQuiz; currentQuiz = null; closeModal(); switchTab('english'); U.news(next); const c1 = !!UT.card && !UT.pill;
        UT.card.querySelector('.up-no').click(); const c2 = !UT.card && !!UT.pill && !!UT.pill.closest('.topbar'); UT.pill.click(); const c3 = !!UT.card;
        document.body.classList.add('ty-exam'); UT.draw(); const c4 = !UT.card && !UT.pill; document.body.classList.remove('ty-exam'); switchTab('today'); UT.use = Date.now() - 90000; UT.draw(); const c5 = went === 1; UT.reset(); switchTab(tab0); currentQuiz = q0;
        ok(old && c1 && c2 && c3 && c4 && c5 && U.build === APP_BUILD && UT.num('20270101-1') > UT.num('20261231-99'), '有新版提示：舊的編號不理會、沒在忙跳卡片、按「等一下」變小標籤、考試中不出現、停在「今天」沒動就自己換 ' + [old, c1, c2, c3, c4, c5]);
      }
      if (window.PuppyLabSL) {   // v3.163.0
        const SL = window.PuppyLabSL._t, SA = window.PuppySL;
        ok(SL.checkAll() && window.PuppyLabSL.LEVELS.length === 13 && window.PuppyLabSL.FREES.length === 12 && SA.FILES.length === 30 && SA.rubber(4).duration > 1, '聲光探險館：反射角＝入射角、影子近大遠小、萬花筒影像數、聲音在固體最快、直尺越短越高、分貝由小到大、題目答案不重複、聲音檔名都對；12 個自由實驗、13 個任務' + (SL.errs && SL.errs.length ? '：' + SL.errs.join('、') : ''));
      }
      if (window.PuppyZySound) {   // v3.97.0：單獨的注音播教育部真人發音
        const Z = window.PuppyZySound, p = Z.plan('這是#ㄅ。#ㄆ，在哪裡？');
        ok(Z.ORDER.length === 37 && new Set(Z.ORDER).size === 37 && /\/F1\.WAV$/.test(Z.url('ㄅ')) && /\/F21\.WAV$/.test(Z.url('ㄙ')) && /\/F34\.WAV$/.test(Z.url('ㄦ')) && /\/F37\.WAV$/.test(Z.url('ㄩ')) && Z.ORDER.split('').every(s => Z.FB[s]) && JSON.stringify(p) === JSON.stringify([{ s: 'ㄅ' }, { s: 'ㄆ' }].reduce((a, x, i) => a.concat(i ? [x] : [{ t: '這是' }, x]), []).concat([{ t: '在哪裡？' }])) && Object.keys(window.PuppyZhuyin._t.PX).length === 37 && Object.values(window.PuppyZhuyin._t.PX).every(v => v[0] === '#'),
          '注音發音：37 個符號都對到教育部真人女聲（F1～F37），句子會拆成真人發音＋電腦語音，連不上時有例子可以唸，不再用「玻、坡」代替');
      }
      if (window.PuppyZhBpmf && window.PuppyZhIdiom) {   // v3.95.0：📚 國語教室
        const ZB = window.PuppyZhBpmf._t, ZI = window.PuppyZhIdiom._t;
        ok(ZB.checkAll() && window.PuppyZhBpmf.LEVELS.length === 21, '國語教室・注音王國：37 個符號（聲 21、介 3、韻 13）、筆畫數和教育部一樣、每個例子真的有那個符號、22 個結合韻、二拼三拼、四個聲調和易混音的音都在國語音節表裡、題目選項不重複；21 關' + (ZB.errs.length ? '：' + ZB.errs.join('、') : ''));
        ok(ZI.checkAll() && window.PuppyZhIdiom.LEVELS.length === 13 && ZI.STY.length === 10, '國語教室・成語學堂：成語不重複、都是四個字、注音正確對應、例句沒有洩漏答案、10 個故事都有四幕和「這個故事告訴我們」、接龍首尾相接、填字題夠用、題目選項不重複；13 關' + (ZI.errs.length ? '：' + ZI.errs.join('、') : ''));
        {   // v3.148.0：冰壺大師
          const CU = window.PuppyCurl, CT = CU._t, keep = JSON.stringify(state.curl || null), s0 = state.stars, td = todayStr(); state.curl = {};
          CU.learn('math:a', {}); CU.learn('math:a', {}); CU.learn('math:b', { easy: true }); CU.learn('math:c', { fast: true }); const c1 = CT.need().n === 1; CU.learn('kit:b'); CU.learn('area:c'); const c2 = CU.tickets().length === 0 && /再認真做 10 分鐘/.test(CU.bannerHtml());
          const keepBi = JSON.stringify(state.bi || null); state.bi = { s: 1 }; state.curl.days[td].ms = 6e5; const cw = !CT.check() && /筆順小教練」再得 1 顆星/.test(CU.bannerHtml()); state.bi.s = 3; CT.check(); CT.check(); const c3 = cw && state.curl.w === 2 && CU.tickets().join() === td && /data-curl-open/.test(CU.bannerHtml()); document.querySelectorAll('.cu-toast').forEach(e => e.remove());
          state.curl.t[td] = 2; const c4 = CU.open() === false && !CT.check() && /明天再來/.test(CU.bannerHtml()); state.curl.t[td] = 1; state.curl.u = { [td]: 1 }; state.curl.us = { [td]: 5 }; const sx = state.stars, c6a = CU.open(); let gg = CT.game(); const fire = () => { gg.launch(0.2, 0); for (let i = 0; i < 4000 && gg.g.st === 'slide'; i++) gg.upd(0.05); }; const say0 = document.querySelector('#cuSay').textContent; fire(); const c6b = state.curl.u[td] === 2 && state.curl.t[td] === 1 && CU.tickets().length === 1; gg.reset(); fire(); const c6 = c6a && c6b && /第 2／3 推/.test(say0) && /累計 5⭐/.test(say0) && state.curl.t[td] === 2 && !CU.tickets().length && state.curl.us[td] === 5 && state.stars === sx; CU.close();
          const old = new Date(Date.now() - 15 * 864e5), od = `${old.getFullYear()}-${String(old.getMonth() + 1).padStart(2, '0')}-${String(old.getDate()).padStart(2, '0')}`; state.curl.t[od] = 0; const c5 = !CU.tickets().length, er = CT.checkAll();
          ok(c1 && c2 && c3 && c4 && c5 && c6 && !er.length && state.stars === s0, '冰壺大師：試推 1 次＋連推 3 次累加、中途離開接著推；3 門不同的課＋10 分鐘＋寫字 2 顆星送 1 次、每天 1 次、太簡單和太快不算、14 天過期；0～8 分都推得到、太遠會掉、刷冰會變遠' + (er.length ? '：' + er.join('、') : ''));
          state.curl = {}; const LN = () => CU.langN(), rmT = () => document.querySelectorAll('.cu-toast').forEach(e => e.remove()); CU.lesson('tw:w1', 'a', true, false); const l1 = LN() === 0; CU.lesson('tw:w1', 'b', true, true); CU.lesson('tw:w1', 'b', false, true); CU.lesson('jp:1', 'a', false, true); const l2 = LN() === 1 && /再完成 2 課/.test(CU.langBanner()); CU.lesson('jp:1', 'b', false, true); const l3 = LN() === 2 && !CU.tickets().length, l4 = CU.lesson('th:1', 'b', true, true) && CU.tickets().join() === td && state.curl.f[td] === 1 && !state.curl.w && /data-curl-open/.test(CU.langBanner()); rmT();
          state.curl.t[td] = 2; const l5 = !CU.lesson('th:2', 'b', true, true) && !CU.tickets().length && /明天再來/.test(CU.langBanner()) && !CT.check(); rmT();
          ok(l1 && l2 && l3 && l4 && l5, '冰壺大師：閩南語、日韓越泰一天完成 3 課（每課兩關）也送 1 次，和數學教室合起來一天最多 1 次' + [l1, l2, l3, l4, l5].map(x => +!!x).join(''));
          if (keep === 'null') delete state.curl; else state.curl = JSON.parse(keep); if (keepBi === 'null') delete state.bi; else state.bi = JSON.parse(keepBi); saveState();
        }
        {   // v3.150.0：筆順小教練正式版
          const BT = window.PuppyStroke._t, keep = JSON.stringify(state.bi || null), s0 = state.stars, x0 = state.xp_total, er = BT.checkAll(), td = todayStr(), ago = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; state.bi = {};
          const cs = [...'鬆麵焦揉批爐徵啟禁沾依度滋必'].filter(c => window.PuppyZi._t.C[c]); BT.practised(cs[0]); const a1 = BT.lock(cs[0]) === 'today' && BT.mark(cs[0], true).up === 0 && BT.streak() === 0; const m1 = cs.slice(1, 6).map(c => BT.mark(c, true)); const a2 = m1.every(m => m.up === 1 && !m.star) && BT.streak() === 5 && BT.lock(cs[1]) === 'wait';
          const m2 = BT.mark(cs[6], false, ['第1筆順序']); const a3 = BT.streak() === 0 && BT.lock(cs[6]) === 'wrong' && !m2.star; for (let i = 1; i <= 5; i++) state.bi.c[cs[i]].a = ago(3); const m3 = cs.slice(1, 6).map(c => BT.mark(c, true)), m4 = BT.mark(cs[7], true); const a4 = m3.every(m => m.up === 2 && !m.star) && m4.star === 1 && BT.streak() === 0 && state.stars === s0 + 1 && BT.stage(cs[1]) === 2 && BT.lock(cs[1]) === 'done';
          state.bi.day[td] = BT.MAX; cs.slice(8, 14).forEach(c => BT.mark(c, true)); const a5 = state.stars === s0 + 1; state.bi.c[cs[2]] = { a: ago(9), x: ago(2), w: 1 }; const a6 = BT.stage(cs[2]) === 0 && BT.lock(cs[2]) === '';
          const L1 = window.PuppyZi._t.LS[0]; state.bi = {}; BT.data(); L1.c.forEach(c => { state.bi.c[c] = { a: ago(5), m: ago(1) }; }); const lc = L1.c[0], s8 = state.stars; state.bi.c[lc] = { a: ago(3) }; const m8 = BT.mark(lc, true), a8 = m8.les.length === 1 && state.stars === s8 + 1 && !!state.bi.L[L1.k];
          state.bi = {}; BT.data(); const LK = k => window.PuppyZi._t.LS.find(l => l.k === k), s9 = state.stars; LK('h4a7').c.concat(LK('n5a12').c).forEach(c => { state.bi.c[c] = { a: ago(5), m: ago(1) }; }); state.bi.L.h4a7 = 1; const p9 = BT.pay(), nx = window.PuppyZi._t.LS.filter(l => l.c.length > 3), half = p9.every(l => l.k !== 'h4a7') && state.stars === s9 + p9.length; const a9 = half && nx.length === 201;
          const mg = window.PuppyMerge ? window.PuppyMerge.merge({ saved_at: 1, bi: { ok: 9, base: 9 } }, { saved_at: 2, bi: { ok: 8, base: 3 } }).bi : { ok: 9, base: 9 }, a7 = mg.ok - mg.base === 0;
          ok(!er.length && a1 && a2 && a3 && a4 && a5 && a6 && a7 && a8 && a9, '國語教室・筆順小教練：2135 個字的筆順資料和批改；當天練過不能測、隔 3 天再對才算學會、連續 6 個字 1⭐、錯一個歸零、每天最多 5⭐' + (er.length ? '：' + er.slice(0, 8).join('、') : '') + [a1, a2, a3, a4, a5, a6, a7, a8, a9].map((v, i) => (v ? '' : ' a' + (i + 1))).join(''));
          if (keep === 'null') delete state.bi; else state.bi = JSON.parse(keep); state.stars = s0; state.xp_total = x0; saveState();
        }
        const ZQ = window.PuppyZi._t;   // v3.147.0：生字小偵探
        ok(ZQ.checkAll() && window.PuppyZi.LEVELS.length === 201 && Object.keys(ZQ.C).length === 2135 && ZQ.B.length === 18 && new Set(ZQ.cover(ZQ.LS.find(l => l.k === 'h4a7').c, ZQ.B.map(b => ({ id: b.id, has: new Set([].concat(...b.L.map(l => Array.from(l[2])))) })))).size === 1, '國語教室・生字小偵探：康軒、翰林、南一一到六年級上學期共 201 課，每個字都有注音、句子和兩個不同的錯字，句子沒有洩漏答案，老師的網址可以還原範圍；201 關' + (ZQ.errs.length ? '：' + ZQ.errs.join('、') : ''));
        {   // v3.153.0：測驗碼
          const TC = window.PuppyTestCode, hs = ['#bi=h4a.7.8-10', '#bi=n1a.0.7-20', '#zi=k6a.1.12-30-2-012', '#zi=n5a.7-10-3-1'], c1 = hs.every(h => TC.decode(TC.encode(h)) === h && /^\d{7,9}$/.test(TC.encode(h))), c0 = TC.encode(hs[0]), bad = [...c0].some((d, i) => [1, 5].some(k => TC.decode(c0.slice(0, i) + (+d + k) % 10 + c0.slice(i + 1)))), c2 = TC.encode('#bi=h4a.7_n5a.12-10') === '' && TC.decode('1234567890') === '' && TC.route('#1234') === '#quiz=1234' && TC.route('#' + c0) === hs[0] && !TC.route('#typing');
          const bx = document.createElement('div'); bx.innerHTML = TC.box(hs[0]); const c3 = !!bx.querySelector('svg') && bx.querySelector('.tc-u').textContent.endsWith('#' + c0) && bx.querySelector('.tc-c').textContent.replace(/ /g, '') === c0; ok(c1 && !bad && c2 && c3, '隨堂測驗的短網址和測驗碼：能還原範圍、打錯一個數字會擋下來、4 位數還是線上測驗');
        }
        const ZR = window.PuppyZhRhetoric._t;   // v3.126.0：修辭學堂
        ok(ZR.checkAll() && window.PuppyZhRhetoric.LEVELS.length === 19 && ZR.T.length === 13 && ZR.S.length === 104, '國語教室・修辭學堂：13 種修辭各 8 個例句、每句都標出線索、錯的選項不會剛好也對、對偶字數一樣、頂真頭尾相接、題目選項不重複；19 關' + (ZR.errs.length ? '：' + ZR.errs.join('、') : ''));
        const RD = window.PuppyZhRead, RT = RD._t, rdN = b => RT.LV.filter(l => l.b === b).length;   // v3.127.0：閱讀島
        ok(RT.checkAll() && RD.LEVELS.length === 168 && rdN('low') === 24 && rdN('mid') === 80 && rdN('high') === 40 && Object.keys(RT.ART).length === 57, '國語教室・閱讀島：低（24 關）、中（80 關）、高年級（40 關）各有 8 座島，54 篇文章，另外有挑戰遊戲 24 關和 3 篇魔王長文，證據句都在文章裡、選項不重複、每個錯的選項都有陷阱提示、低年級每一句都有注音' + (RT.errs.length ? '：' + RT.errs.join('、') : ''));
        const no = () => false, sg = (lg, w) => RT.suggest('mid', w || no, lg), dd = x => RT.dOf(x.l);   // v3.128.0：推薦下一關
        ok(dd(sg([])) === 1 && dd(sg([{ id: 'rdw1', p: .9 }, { id: 'rds1', p: .8 }])) === 2 && dd(sg([{ id: 'rdw3', p: .3 }, { id: 'rds3', p: .4 }])) === 1 && dd(sg([{ id: 'rdw3', p: .9 }, { id: 'rds3', p: .4 }])) === 2 && RT.needHelp('mid', [{ id: 'rdw3', p: .4 }]) && !RT.needHelp('mid', [{ id: 'rdw3', p: .6 }]) && !RT.needHelp('low', [{ id: 'rdw3', p: .4 }]) && sg([], () => true).done && sg([], id => id !== 'rdc5').l.id === 'rdc5' && ['word', 'sent', 'find', 'infer', 'main', 'form', 'judge', 'check'].every(k => RT.LV.filter(l => l.b === 'mid' && l.isl === k).length === 10), '閱讀島：連續兩關八成以上推薦難一點、連續兩關不到五成推薦簡單一點、一關不到五成先多給提示、全部過關不再推薦；中年級每座島 10 關');
        {   // v3.138.0：30 分鐘閱讀評量
          const X = window.PUPPY_READ_EXAM, EX = RT.EX._t, keep = state.rdx, st0 = state.stars, all = v => X.LAY.map(() => v); state.rdx = undefined;
          const L = (p, t0, a) => ({ t0, p, who: '4年2班7號 測試甲', a, qt: all(1), fl: [], i: 0 }), now = Date.now(), half = all(0); half[4] = 2; half[17] = -1;
          const r1 = EX.record(L('midA', now - 9e5, half), 'submit', now), r2 = EX.record(L('midA', now - 8e5, all(0)), 'submit', now), r3 = EX.record(L('midA', now - 7e5, all(1)), 'submit', now);
          EX.data().live = L('highB', now - 31 * 6e4 + 1e9, all(0)); EX.data().live.t0 = now - 6e5; const go = !!EX.live(); EX.data().live = L('highB', now - 5e5, all(0)); EX.data().liveDone = 0; EX.data().live.t0 = now - 31 * 6e4; const over = EX.live(), h = EX.data().hist, r4 = h[h.length - 1];
          ok(!EX.errs().length && r1.score === 88 && r1.ok === 16 && r1.stars === 0 && r1.qk.join() === '17' && r2.score === 100 && r2.stars === 5 && r3.score === 0 && r3.stars === 0 && state.stars === st0 + 10 && go && over === null && r4.how === 'time' && r4.sec === 1800 && r4.f === 3 && !EX.data().live && h.length === 4 && [0, 5, 17].every(i => EX.order(now, i).slice().sort().join() === '0,1,2,3' && EX.order(now, i).join() === EX.order(now, i).join()), '閱讀評量：4 卷各 18 題 100 分；照選項計分、沒作答會記下來；每卷第一次全部作答給 5⭐，只給一次；時間沒到可以接著做，時間到補交');
          state.rdx = keep; if (!keep) delete state.rdx; state.stars = st0; saveState();
        }
        const GT = RT.GM._t, dA = ['low', 'mid', 'high'].map(b => GT.daily(b, 20500)), dB = GT.daily('mid', 20500);   // v3.132.0：挑戰遊戲
        ok(['low', 'mid', 'high'].every(b => RT.GM[b].LEVELS.length === 8 && RT.GM[b].FREES.length === 1) && dA.every(d => d.Q.length === 4) && dB.art === dA[1].art && dB.Q.every((q, i) => q === dA[1].Q[i]) && GT.daily('mid', 20501).art !== dB.art, '閱讀島・挑戰遊戲：每個年級 8 關加雙人閱讀王；每日一篇同一天大家都一樣、隔天會換');
        window.PuppyMandarin.show();
        const md = document.getElementById('tab-mandarin'), md1 = !!document.querySelector('.nav-tab[data-tab="mandarin"]') && md.querySelectorAll('[data-md]').length === 7;
        md.querySelector('[data-md="bpmf"]').click(); const md2 = window.PuppyLab.hostedIn(md) && /回國語教室/.test(md.textContent) && md.querySelectorAll('[data-go^="task:"]').length === 21;
        md.querySelector('[data-go="task:0"]').click(); const md3 = window.PuppyMandarin.isPlaying();
        md.querySelector('#lbBack').click(); md.querySelector('#lbHall').click(); const md4 = !!md.querySelector('.cu-ban .cu-rule') && md.querySelectorAll('[data-md]').length === 7 && !window.PuppyMandarin.isPlaying();
        window.PuppyLab._t.hall(); const md5 = !document.querySelector('#tab-lab [data-lab="bpmf"]') && !labTaskCounts().some(x => x.id === 'bpmf');
        let rdKeep = null; try { rdKeep = localStorage.getItem('puppy_read_band'); } catch (e) { /* 忽略 */ }
        window.PuppyMandarin.open('read'); const rdBand = b => { md.querySelector(`[data-band="${b}"]`).click(); return md.querySelectorAll('[data-go^="task:"]').length; };
        const rd1 = rdBand('low') === 24 && rdBand('mid') === 80 && md.querySelectorAll('.rd-isl').length === 8 && md.querySelectorAll('.rd-isl[open]').length >= 1 && rdBand('high') === 40;
        rdBand('mid'); const rg1 = md.querySelectorAll('[data-rg]').length === 6; md.querySelector('[data-rg="p"]').click(); const rg2 = window.PuppyMandarin.isPlaying() && md.querySelectorAll('.rg-pz [data-k]').length >= 4; md.querySelector('#lbBack').click();
        md.querySelector('[data-rg="duel"]').click(); const rg3 = md.querySelectorAll('.rg-two button').length === 2; md.querySelector('#lbBack').click();
        ok(rg1 && rg2 && rg3, '閱讀島：選單有 6 種挑戰遊戲，段落拼圖和雙人閱讀王打得開、回得來');
        rdBand('low'); md.querySelector('[data-go="free:zoo"]').click(); const rd2 = md.querySelectorAll('.rd-s').length === 7 && (md.querySelectorAll('.zc').length > 50 || localStorage.getItem('puppy_read_zy') === '0');
        md.querySelector('#lbBack').click(); md.querySelector('#lbHall').click(); try { if (rdKeep === null) localStorage.removeItem('puppy_read_band'); else localStorage.setItem('puppy_read_band', rdKeep); } catch (e) { /* 忽略 */ }
        RT.band(null); ok(rd1 && rd2, '閱讀島：低、中、高年級三個按鈕各換成自己的關卡，低年級文章有注音');
        {   // v3.139.0：圖書館探險隊（v3.140.0：分年級，每堂課先教再練；v3.141.0：33 堂做完）
          const LQ = window.PuppyZhLib, QT = LQ._t, N = QT.ALL.length;
          ok(QT.checkAll() && LQ.LEVELS.length === N && N >= 15 && QT.cmp('shark', 'bird') < 0 && QT.cmp('shark', 'fish') > 0 && QT.cmp('s31', 's3') < 0 && QT.cmp('s2', 's4') < 0 && /第 1 位/.test(QT.because('shark', 'bird')) && !QT.sorted(['bird', 'shark']), '圖書館探險隊：' + N + ' 堂課都有教材、玩法和題目；索書號排序正確；低年級每一句都有注音' + (QT.errs.length ? '：' + QT.errs.join('、') : ''));
          let lbKeep = null; try { lbKeep = localStorage.getItem('puppy_lib_band'); } catch (e) { /* 忽略 */ }
          window.PuppyMandarin.open('lib'); const q1 = ['low', 'mid', 'high'].every((b, i) => { md.querySelector(`[data-lb="${b}"]`).click(); return md.querySelectorAll('[data-lq]').length === QT.OFB[i].length; });
          const q2 = QT.MOD.every((m, i) => QT.OFB[i].every((l, k) => { m._t.startTask(k); const g = m._t.state(), a = md.querySelectorAll('.lq-steps li').length === 5 && window.PuppyMandarin.isPlaying(); g.st.go(1); const c = !!md.querySelector('#lqMain .lq-sd'); g.st.go(2); const b = md.querySelectorAll('#lqMain button, #lqMain [data-pt]').length >= 2; g.st.go(3); const d = md.querySelectorAll('#lqMain button, #lqMain [data-pt]').length >= 2; md.querySelector('#lbBack').click(); return a && b && c && d; }));
          md.querySelector('[data-lb="mid"]').click(); md.querySelector('[data-fr]').click(); const q3 = md.querySelectorAll('.lq-cart [data-bk]').length === 3 && md.querySelectorAll('[data-sl]').length === 5; md.querySelector('#lbBack').click(); md.querySelector('#lbHall').click();
          try { if (lbKeep === null) localStorage.removeItem('puppy_lib_band'); else localStorage.setItem('puppy_lib_band', lbKeep); } catch (e) { /* 忽略 */ }
          ok(q1 && q2 && q3, '圖書館探險隊：三個年級各有自己的課，每一堂都先有教材再練習、五個步驟都打得開；排書練習場每次出 3 本');
        }
        {   // v3.143.0：圖書館點燈任務（30 分鐘檢測）
          const EM = window.PuppyZhLib.EXM, ET = EM._t, PX = window.PuppyExams, kl = [ET.LIVE, ET.HIST, PX._t.KEY].map(k => localStorage.getItem(k)), lx = state.libx, s0 = state.stars, si = PX.signedIn; localStorage.removeItem(ET.LIVE); localStorage.removeItem(ET.HIST); delete state.libx; PX.signedIn = () => false;
          window.PuppyMandarin.open('lib'); const out = ['low', 'mid', 'high'].map(b => {
            ET.begin(b, '5年3班7號 測試甲'); const E = ET.exam(), lamps = md.querySelectorAll('.lx-lamps button').length === 5; ET.best(b).forEach((a, i) => { E.L.a[i] = Array.isArray(a) ? a.slice() : a; });
            for (let i = 0; i < 20; i++) ET.move(i); const all = md.querySelectorAll('.lx-lamps .lit').length === 5; ET.finish('submit'); const r = ET.res(); return lamps && all && r.score === 100 && r.stars === 5 && r.ok === 20 && Object.values(r.cats).every(x => x === 20) && r.a.every(x => x === 0) && !r.qk.length && /100/.test(md.querySelector('.lx-score').textContent);
          });
          ET.begin('mid', '5年3班7號 測試甲'); const E2 = ET.exam(); E2.L.a[0] = 1; E2.L.a[2] = [1, 0, 2, 3, 4]; ET.finish('time'); const r2 = ET.res(), q = PX._t.get().slice(-1)[0], cl = !!(window.PUPPY_CLOUD || {}).scriptUrl;
          ok(out.every(Boolean) && state.stars === s0 + 15, '圖書館點燈任務：三份全對都是 100 分、五盞燈都亮、第一次做完各 5 顆星星 ' + out.map(Number).join(''));
          ok(r2.score === 3 && r2.a[0] === 1 && r2.a[2] === 2 && r2.a[1] === -1 && r2.qk.length === 18 && !r2.stars && ET.hist().every(h => !/測試甲/.test(h.who)) && !localStorage.getItem(ET.LIVE) && (!cl || (q && q.t === 'lib' && q.rec.f === 1)), '圖書館點燈任務：排順序照對的位置給分、沒作答記得出來、紀錄不留姓名、原本網址的成績會送給老師');
          const mid0 = md.querySelector('#lxQuit'); if (mid0) mid0.click(); md.querySelector('#lbHall').click();
          [ET.LIVE, ET.HIST, PX._t.KEY].forEach((k, i) => { if (kl[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, kl[i]); }); if (lx) state.libx = lx; else delete state.libx; state.stars = s0; PX.signedIn = si; saveState();
        }
        ok(md1 && md2 && md3 && md4 && md5, '國語教室分頁：有 5 門課、進得去、玩的時候算「正在玩」、可以回國語教室；沒有混進互動實驗室，也不算嗶波的解鎖條件');
      }
      if (window.PuppySym) {
        ok(window.PuppySym._t.checkAll() && window.PuppySym.LEVELS.length === 4, '對稱魔法工坊：題庫答案用程式驗算都對（斜線陣列只是點對稱、長方形對角線不是對稱軸、正 n 邊形 n 條軸、剪紙選項不重複）');
      }
      if (window.PuppyGomoku) {
        const GK = window.PuppyGomoku._t, N = GK.N, b = new Array(N * N).fill(0), ix = (x, y) => y * N + x;
        [2, 3, 4, 5].forEach(x => { b[ix(x, 6)] = 1; });
        const block = GK.aiMove(b.slice(), 2, 'normal');
        const b2 = b.slice(); [2, 3, 4, 5].forEach(x => { b2[ix(x, 6)] = 2; });
        const win = GK.aiMove(b2, 2, 'hard');
        const b3 = new Array(N * N).fill(0); [0, 1, 2, 3, 4].forEach(k => { b3[ix(3 + k, 2 + k)] = 1; });
        ok((block === ix(1, 6) || block === ix(6, 6)) && (win === ix(1, 6) || win === ix(6, 6)) && GK.fiveAt(b3, ix(5, 4)) && !GK.fiveAt(b, ix(2, 6)), '五子棋：斜線連 5 顆算贏、4 顆不算；狗狗會擋你的四顆、自己有四顆會直接贏');
      }
      // v3.71.0：跳棋、象棋
      if (window.PuppyCheckers) {
        const CK = window.PuppyCheckers._t;
        ok(CK.checkAll(), '跳棋：121 個洞、連跳、進了終點不能出來，小教室每一關都能在步數內過關' + (CK.checkAll.errs && CK.checkAll.errs.length ? '：' + CK.checkAll.errs.join('、') : ''));
      }
      if (window.PuppyXiangqi) {
        const XQ = window.PuppyXiangqi._t;
        ok(XQ.checkAll(), '象棋：開局 44 種走法、蹩馬腿、炮隔一個吃、兵過河才橫走、相不過河、王不見王；小教室每關都過得了；狗狗看得到一步殺' + (XQ.checkAll.errs && XQ.checkAll.errs.length ? '：' + XQ.checkAll.errs.join('、') : ''));
      }
      if (window.PuppyGacha) {   // v3.99.0
        const GA = window.PuppyGacha._t;
        ok(GA.checkAll(), '國語扭蛋機：新關卡 3 格、複習有每日上限、沒能量不能轉、每顆都有獎、不連續重複、集滿送裝飾、重複的可以換星星或經驗值、同步不會少' + (GA.errs.length ? '：' + GA.errs.join('；') : ''));
      }
      if (window.PuppyBug) {   // v3.101.0：回報問題的獎勵：夾娃娃（夾到為止）、扭蛋各多一次；用掉就沒了；同步不會重複
        const keepB = JSON.stringify([state.bug || null, state.claw || null, state.gacha || null]);
        delete state.bug; state.claw = {}; state.gacha = {};
        const g0 = window.PuppyGacha.left(), a0 = window.PuppyClaw.bugOn();
        state.bug = { got: { ba: 1, bb: 1 }, sent: {} };
        const g1 = window.PuppyGacha.left(), c1 = window.PuppyClaw.bugLeft(), l1 = window.PuppyClaw.left();
        const src = window.PuppyClaw._t.use(), l2 = window.PuppyClaw.bugLeft(); window.PuppyClaw._t.win(['item', 'ball', 1], src);
        const mg = window.PuppyMerge.merge({ bug: { got: { ba: 1 }, sent: { ba: 2 } }, claw: { bd: 1 } }, { bug: { got: { ba: 1, bb: 1 }, sent: { ba: 1 } }, claw: {} });
        ok(!a0 && g1 === g0 + 2 && c1 === 2 && l1 === 99 && src === 'bg|1' && l2 === 2 && window.PuppyClaw.bugLeft() === 1 && Object.keys(mg.bug.got).length === 2 && mg.bug.sent.ba === 2 && mg.claw.bd === 1, '回報問題的獎勵：每件多 1 次扭蛋、1 張夾到為止的娃娃機，夾到才用掉，同步不會重複送');
        {   // v3.151.0：老師展示（VIP＋星星超過 9000）：三台不限次數，什麼紀錄都不改；星星不夠或沒有 VIP 就照平常
          const kv = state.vip, ks = state.stars, CW = window.PuppyClaw, GA = window.PuppyGacha, CU = window.PuppyCurl, snap = () => JSON.stringify([state.claw, state.gacha, state.curl, state.stars, state.xp_total, state.pets, state.gift || null, state.totals, state.bi]);
          state.bug = { got: {}, sent: {} }; state.claw = {}; state.gacha = {}; GA.cardHtml(); CW.left(); CU.bannerHtml();
          state.vip = { on: true }; state.stars = 9000; const v1 = !window.PuppyDemo.on() && CW.left() === 0; state.vip = { on: false }; state.stars = 9999; const v2 = !window.PuppyDemo.on(); state.vip = { on: true }; const b0 = snap();
          const src9 = CW._t.use(), w9 = ['star', 'item', 'wear'].map((k, i) => CW._t.win([k, ['gold', 'can', ''][i], 1], src9)), d9 = Array.from({ length: 40 }, () => GA._t.draw()), v3 = CW.left() === 99 && src9 === 'vip|1' && w9.every(t => /不加進紀錄/.test(t)) && d9.every(Boolean) && GA.left() === 99;
          const o9 = CU.open(); let g9 = CU._t.game(); g9.launch(1.8, 0); for (let i = 0; i < 4000 && g9.g.st === 'slide'; i++) g9.upd(0.05); CU.close(); const v4 = o9 && /老師展示/.test(CU.bannerHtml() + CW.bannerHtml() + GA.cardHtml()) && b0 === snap();
          ok(v1 && v2 && v3 && v4, '老師展示：VIP 而且星星超過 9000，冰壺、娃娃機、扭蛋機不限次數，不改任何紀錄' + [v1, v2, v3, v4].map((v, i) => (v ? '' : ' v' + (i + 1))).join(''));
          if (kv === undefined) delete state.vip; else state.vip = kv; state.stars = ks;
        }
        {   // v3.150.0：新的回報獎勵：3 次、夾到就停、沒有扭蛋；舊的照舊
          const CW = window.PuppyClaw; state.bug = { got: { ba: 1, bn: 2, bo: 2 }, sent: {} }; state.claw = { bd: 1 }; state.gacha = {};
          const q1 = !CW.bugOn() && CW.bug3() === 3 && CW.left() === 3 && window.PuppyGacha.left() === g0 + 1, u1 = CW._t.use(), q2 = CW.bug3() === 2; CW._t.win(['item', 'ball', 1], u1); const q3 = u1 === 'bn|bn' && CW.bug3() === 3 && CW.caught() === 0; CW._t.use(); CW._t.use(); const u2 = CW._t.use();
          ok(q1 && q2 && q3 && u2 === 'bn|bo' && CW.bug3() === 0 && window.PuppyBug.STARS === 10, '新的回報獎勵：10⭐、娃娃機 3 次夾到就停、沒有扭蛋；舊獎勵照舊');
        }
        const td = document.createElement('div'); window.PuppyBug._t.setOpen(false); td.innerHTML = window.PuppyBug.cardHtml(); ok(/發現問題/.test(td.textContent) && td.querySelector('#bgBtn'), '回報問題的按鈕在「今天」分頁');
        {   // v3.108.0：關卡標題列自動有「🐞 回報」，考試沒有；按了帶入功能和關卡
          const B = window.PuppyBug._t, bx = document.createElement('div');
          bx.innerHTML = '<div class="card-box"><div class="pz-top"><b class="pz-title">測試關</b><button class="pz-quit">回</button></div><div class="pz-msg">畫面上的字</div></div><div class="card-box ty-play testing"><div class="ty-head"></div></div><div class="card-box pc-play pc-exam"><div class="pc-top"></div></div>';
          document.body.appendChild(bx); B.scan(); B.scan();
          const hs = bx.querySelectorAll('.bg-here'), o = B.look(bx.querySelector('.pz-top'));
          ok(hs.length === 1 && hs[0].nextElementSibling.className === 'pz-quit' && /測試關$/.test(o.level) && /畫面上的字/.test(o.auto), '關卡裡的回報按鈕：每個標題列一個、考試沒有、帶入關卡和畫面上的字');
          ok(B.BARS.every(r => B.WHERE.includes(r.info(document.createElement('div')).where)), '關卡回報帶入的「功能」都在選單裡');
          bx.remove();
        }
        ['bug', 'claw', 'gacha'].forEach((k, i) => { const v = JSON.parse(keepB)[i]; if (v) state[k] = v; else delete state[k]; });
      }
      // v3.98.0：西洋棋、黑白棋
      if (window.PuppyChess) {
        const CS = window.PuppyChess._t;
        ok(CS.checkAll(), '西洋棋：走法數和國際標準一樣（開局 8902、含易位、過路兵、升級）、逼和；兩間教室每一關都過得了；狗狗看得到一步將死' + (CS.checkAll.errs && CS.checkAll.errs.length ? '：' + CS.checkAll.errs.join('、') : ''));
      }
      if (window.PuppyReversi) {
        const RV = window.PuppyReversi._t;
        ok(RV.checkAll(), '黑白棋：走法數和國際標準一樣（第 6 層 8200）、跳過、兩間教室每一關都過得了；狗狗會搶角落' + (RV.checkAll.errs && RV.checkAll.errs.length ? '：' + RV.checkAll.errs.join('、') : ''));
      }
      // v3.9.4：不適合國小的字已從詞庫拿掉
      { const ws = new Set(((window.VOCAB_CEEC && window.VOCAB_CEEC.words) || []).map(w => String(w.s || '').toLowerCase()));
        ok(ws.size > 5900 && !ws.has('gay') && !ws.has('sex') && !ws.has('naked') && ws.has('goose') && ws.has('apple'), '詞庫拿掉不適合國小的字（gay、sex、naked…），一般字還在');
        const goose = window.VOCAB_CEEC.words.find(w => w.s === 'goose');
        ok(goose && !/性/.test(goose.z), '一般字裡不雅的中文解釋已改掉（goose）'); }
      // v3.9.4：認真練習 5 分鐘，狗狗吃骨頭餅乾（一天最多 3 次；正確率低於 70% 不算）
      { const TT = window.PuppyTyping._t; const c = TT.common(); delete c.treat;
        const f0 = state.pets.fullness;
        const g1 = TT.creditSerious(4 * 60000, 95, 0), g2 = TT.creditSerious(90000, 95, 0), g3 = TT.creditSerious(10 * 60000, 50, 0), g4 = TT.creditSerious(20 * 60000, 90, 0);
        ok(g1 === 0 && g2 === 1 && g3 === 0 && g4 === 2 && TT.treatBox().n === 3 && TT.creditSerious(30 * 60000, 99, 0) === 0, '認真練習：滿 5 分鐘給 1 次、正確率太低不算、一天最多 3 次');
        ok(state.pets.fullness >= Math.min(100, f0 + 15), '骨頭餅乾讓飽足度增加');
        delete c.treat; }
      // v3.9.3：從打出來的字猜輸入法
      ok(!!window.PuppyZhuyin && window.PuppyZhuyin._t.checkAll() && !!document.querySelector('#tab-typing') , '注音打字小教室：照提示一路按，一、二年級的字、要選字的字、詞、句子都打得出來；Esc、倒退鍵、Shift、Caps Lock、↓ 選字都對' + (window.PuppyZhuyin && window.PuppyZhuyin._t.checkAll.errs && window.PuppyZhuyin._t.checkAll.errs.length ? '：' + window.PuppyZhuyin._t.checkAll.errs.slice(0, 5).join('、') : ''));
      { // 用手指按畫面上的鍵盤（沒有實體鍵盤的手機、平板）
        const TY = window.PuppyTyping._t, tp = document.getElementById('tab-typing');
        if (TY.isExam()) TY.releaseLock();
        TY.quit(); TY.startLesson('L01');
        const w = TY.run().text[0], bad = w === 'f' ? 'j' : 'f';
        const r1 = TY.tapKey(bad), p1 = TY.run().pos, r2 = TY.tapKey(w), p2 = TY.run().pos, r3 = TY.tapKey('Tab');
        TY.startLesson('Z01');
        const r4 = TY.tapKey(TY.KEY_OF_ZH[TY.run().text[0]]);
        TY.startLesson('L01'); TY.setRun({ test: { info: {}, self: false, startAt: 0, endAt: Date.now() + 60000 } });
        const r5 = TY.tapKey(TY.run().text[0]), p5 = TY.run().pos, said = /真的鍵盤/.test((tp.querySelector('#tyBanner') || {}).textContent || '');
        TY.quit();
        ok(r1 === 'miss' && p1 === 0 && r2 === 'ok' && p2 === 1 && r3 === 'ignored' && r4 === 'ok' && r5 === 'ignored' && p5 === 0 && said, '打字練習：用手指按畫面上的鍵可以打字，全班測驗不算');
      }
      const gf = window.PuppyTyping._t.guessFrom;
      ok(gf('a') === 'en' && gf('我') === 'zh' && gf('Ａ') === 'full' && gf('ㄅ') === 'zh' && gf(',') === 'halfp' && gf('') === '', '從打出來的字猜輸入法（英文、中文、全形、半形符號）');
      // v3.9.2：全班測驗鎖定 20 分鐘後自動解除
      ok(window.PuppyTyping._t.lockExpired({ at: Date.now() - 21 * 60000 }) && !window.PuppyTyping._t.lockExpired({ at: Date.now() - 19 * 60000 }), '測驗鎖定超過 20 分鐘才自動解除');
      // v3.9.0：網頁版沒有算術和專注計時，哈士奇、拉布拉多改用打字練習解鎖
      state = loadState();
      ok(!isPetUnlocked('dog:哈士奇') && !isPetUnlocked('dog:巧克力拉布拉多'), '一開始沒有解鎖哈士奇、拉布拉多');
      state.typing = { days: { [todayStr()]: { lessons: 20, ms: 40 * 60000 } } };
      state.zhuyin = { days: { [todayStr()]: { lessons: 10, ms: 20 * 60000 } } };
      ok(isPetUnlocked('dog:哈士奇') && isPetUnlocked('dog:巧克力拉布拉多'), '打字（英打＋注音）30 回、60 分鐘：解鎖哈士奇、拉布拉多');
      state = loadState(); state.totals.math_correct = 150; state.totals.focus_min = 300;
      ok(isPetUnlocked('dog:哈士奇') && isPetUnlocked('dog:巧克力拉布拉多'), '電腦版搬來的算術 150 題、專注 300 分鐘也照樣算');
      state = loadState();
      state.chinese = { days: { [todayStr()]: { lessons: 12, ms: 0 } } };
      ok(condProgress('math150')[0] === 12 && condProgress('math150')[1] === 30, '圖鑑顯示打字進度 12／30');
      // v3.9.0：每一隻狗的拿手科目，網頁版都有對應的練習（英語、自我打卡、打字）
      ok(PETS.every(r => favSubjects(r).every(k => ['english', 'homework', 'typing', 'math', 'lab', 'zh'].includes(k))), '每一隻寵物的拿手科目網頁版都練得到（v3.47.1 起 QQ龍拿手英語＋數學）');
      // v3.9.0 雲端同步：預設不開；上傳的那一份不含測驗鎖定和年班座號，而且簽章正確
      ok(!(window.PuppyCloud && window.PuppyCloud.on), '自動測試時雲端同步不開（不會連到真的 Google 和老師的試算表）');
      state = loadState();
      state.typing = { who: { g: 5, c: 4, s: 30 }, lock: { at: 1 }, prog: { L01: 3 } };
      const cc = JSON.parse(window.PuppyApp.cloudCopy());
      ok(!cc.typing.lock && !cc.typing.who && cc.typing.prog.L01 === 3 && checkSig(cc) === 'ok', '雲端那一份：拿掉測驗鎖定和年班座號、保留進度、簽章正確');
      const whoBefore = JSON.stringify(state.typing.who);
      cc.stars = 3; cc.sig = sigOf(cc);
      ok(window.PuppyApp.adoptCloud(cc) && state.stars === 3 && JSON.stringify(state.typing.who) === whoBefore && !!state.typing.lock, '換成雲端那一份：保留這台的測驗鎖定和年班座號');
      cc.stars = 9999;
      ok(window.PuppyApp.adoptCloud(cc) === false && state.stars === 3, '雲端那一份被改過（簽章不對）就不換');
      // v3.107.0：忘記登入兩次，兩次賺的都要加進帳號；同一段合併兩次不會重複；設定用帳號的
      {
        const M = window.PuppyMerge.merge, keep = state;
        const guest = s => { state = normalizeData(defaultData()); state.grade = 'low'; award(0, s, '', '測試'); return JSON.parse(JSON.stringify(state)); };
        const g1 = guest(30), g2 = guest(20);
        state = keep;
        let c = { stars: 100, xp_total: 0, grade: 'jh', saved_at: 5, cloud_ledger: { d1: { s: 100, x: 0 } } };
        [g1, g2, g2].forEach(g => { c = M(Object.assign({}, g, { saved_at: 0 }), c); });
        ok(g1.guest_key !== g2.guest_key && c.stars === 150 && c.grade === 'jh', '忘記登入兩次：星星都加進帳號（150），同一段不重複加，年級用帳號原本的' + (c.stars === 150 ? '' : '：' + c.stars));
      }
      try { localStorage.removeItem(STORAGE_KEY + '.before_cloud'); } catch (e) { /* 忽略 */ }
      dailyKeys().forEach(k => localStorage.removeItem(k));
      // v3.27.1：一打開先停在「🌟 今天」
      if (window.PuppyToday && location.hash !== '#typing') ok(START_TAB === 'today', '一打開網頁先停在「🌟 今天」分頁');
      // v3.24.0：20 天成長地圖
      if (window.PuppyToday && window.PuppyWear) {
        state = loadState();
        const TT = window.PuppyToday._t;
        state.history = { '2020-01-01': { xp: 5 }, '2020-01-02': { xp: 0 }, '2020-01-03': { xp: 5 }, '2020-01-05': { xp: 9 } };
        ok(learnDays() === 3 && TT.mapReady().map(x => x[0]).join(',') === '1,3', '累積學習 3 天（xp 0 的日子不算）：第 1、3 天的禮物可以領');
        ok(TT.MAP_STOPS.length === 10 && TT.MAP_STOPS[TT.MAP_STOPS.length - 1][0] === 20 && TT.MAP_STOPS.every((x, i, a) => !i || x[0] - a[i - 1][0] <= 3), '地圖 10 份禮物、最後在第 20 天、每 2～3 天一份');
        ok(TT.MAP_STOPS.filter(x => x[1] === 'wear').every(x => window.PuppyWear.BY_ID[x[2]] && window.PuppyWear.BY_ID[x[2]][4] === 'map'), '地圖的裝飾都在衣櫃清單裡（地圖限定）');
        ok(window.PuppyWear.status('map_clover', wearInfo())[0] === 'map' && wearAction('map_clover') === false, '還沒領的地圖裝飾不能直接戴、也不能用星星買');
        const s0 = state.stars;
        ok(TT.claimStop(1) && state.stars === s0 + 3 && !TT.claimStop(1) && state.stars === s0 + 3, '領第 1 天：+3⭐，不能重複領');
        ok(TT.claimStop(3) && state.pets.closet.map_clover && window.PuppyWear.worn(state.pets).head === 'map_clover', '領第 3 天：幸運草髮夾放進衣櫃並戴上');
        ok(!TT.claimStop(5) && !TT.gmap().got[5], '還沒走到第 5 天不能領');
        ok(TT.mapReady().length === 0, '領完就沒有發亮的禮物');
        state = loadState();
      }
      // v3.52.0：📋 今天拿到星星的紀錄
      if (window.PuppyToday && window.PuppyDayLog) {
        state = loadState();
        const TT = window.PuppyToday._t;
        state.daylog = { '2020-01-01': [{ t: 1, p: '舊的', s: 1, a: 1 }], '2020-01-02': [], '2020-01-03': [] };
        award(5, 2, 'math', '測試', '數學教室／減法／100 減多少（湊百）');
        award(5, 0, 'math', '測試沒星星', '數學教室／減法／不該出現');
        award(3, 1, 'calm', '💛 你剛剛照顧了自己的心情（+1⭐）');
        window.PuppyDayLog.add('數學教室／加法／10 以內的加法', 3, 0);
        award(1, 1, 'puzzle', '測試', false);
        const L = window.PuppyDayLog.today();
        ok(L.length === 3 && L[0].p === '數學教室／減法／100 減多少（湊百）' && L[0].s === 2 && L[1].p === '心情小站／你剛剛照顧了自己的心情' && L[2].s === 3 && L[2].a === 0,
          '今天的紀錄：有星星才記、依時間排、路徑寫到最細（沒給路徑的用分類＋說明），實際 ' + JSON.stringify(L.map(x => x.p + ':' + x.s)));
        ok(Object.keys(state.daylog).length === 3 && !state.daylog['2020-01-01'], '今天的紀錄只留最近 3 天');
        TT.setLogOpen(false);
        const h0 = TT.logHtml();
        TT.setLogOpen(true);
        const h1 = TT.logHtml();
        TT.setLogOpen(false);
        ok(/tdLogBtn/.test(h0) && /學習 3 項・得 ⭐6/.test(h0) && !/td-log-row/.test(h0) && (h1.match(/td-log-row/g) || []).length === 3 && /100 減多少（湊百）/.test(h1) && /總星星沒有再加/.test(h1), '「今天」頁的大按鈕：平常收起來，按了才列出 3 項');
        // v3.53.1：遊樂場也記，同一件事 5 分鐘內合成一筆
        window.PuppyDayLog.play('陪夥伴玩耍／⚽ 皮球', 2); window.PuppyDayLog.play('陪夥伴玩耍／⚽ 皮球', 2); window.PuppyDayLog.play('陪夥伴玩耍／才藝表演：握手', 0);
        const L2 = window.PuppyDayLog.today(), P2 = L2.filter(x => x.k === 'play');
        TT.setLogOpen(true); const h2 = TT.logHtml(); TT.setLogOpen(false);
        ok(P2.length === 2 && P2[0].n === 2 && P2[0].s === 4 && /玩耍 3 次・花 ⭐4/.test(h2) && (h2.match(/td-log-row play/g) || []).length === 2 && /學習 3 項/.test(h2), '遊樂場也記在今天的清單（另外標「🎾 玩耍」），連續做同一件事合成一筆 ×2');
        if (window.PuppyMath) ok(window.PuppyMath._t.coursePath(window.PuppyMath._t.BY_ID.s10) === '數學教室／減法／100 減多少（湊百）', '數學教室的紀錄路徑：數學教室／減法／100 減多少（湊百）');
        if (window.PuppyPuzzle && window.PuppyCode) { const PT = window.PuppyPuzzle._t; PT.setSub(window.PuppyCode); ok(PT.hubName() === '密碼破解王', '益智挑戰的紀錄路徑認得出正在玩哪一款'); PT.setSub(null); }
        if (window.PuppyMerge) {
          const CM = window.PuppyMerge;
          try { const m = CM.merge({ daylog: { d1: [{ t: 1, p: 'a', s: 1, a: 1 }] } }, { daylog: { d1: [{ t: 2, p: 'b', s: 1, a: 1 }] } }); ok(m.daylog.d1.length === 2, '兩台裝置合併時，同一天的紀錄兩邊都留'); } catch (e) { ok(false, '合併今天紀錄出錯：' + e); }
        }
        state = loadState();
      }
      // v3.53.0：🖼 我的立牌：拍照、上傳圖片
      if (window.PuppyStandee) {
        state = loadState();
        const ST = window.PuppyStandee, K = ST._t.KEY;
        ST._t.setAccount(() => '');
        state.pets.unlocked.standee = todayStr();
        renderDexTab();
        const b0 = document.querySelectorAll('#tab-dex [data-standee]');
        ok(b0.length === 1 && b0[0].dataset.standee === 'login' && !ST.canUse() && ST._t.save('x') === false, '沒有輸入同步碼：立牌只有「🔑 輸入同步碼才能放照片」，不能存照片');
        ST._t.setAccount(() => 'selftest-a');
        let keep = null; try { keep = localStorage.getItem(ST._t.keyNow()); } catch (e) { /* 忽略 */ }
        ST._t.save('');
        renderDexTab();
        const btns = document.querySelectorAll('#tab-dex [data-standee]');
        ok(btns && btns.length === 2 && btns[0].dataset.standee === 'camera' && btns[1].dataset.standee === 'file', '寵物圖鑑「我的立牌」下面有「📷 拍照」「🖼️ 上傳圖片」兩個按鈕');
        const cv = document.createElement('canvas'); cv.width = 800; cv.height = 600;
        const cx = cv.getContext('2d'); cx.fillStyle = '#3a8'; cx.fillRect(0, 0, 800, 600);
        const u = ST._t.toDataUrl(cv, 800, 600);
        ok(/^data:image\/jpeg/.test(u) && u.length < 60000 && ST._t.save(u) && ST.has(), '圖片裁成 4:5、存成小小的 JPEG（' + Math.round(u.length / 1024) + ' KB），存在這台裝置');
        ok(!JSON.stringify(state).includes('data:image'), '立牌的圖片不放進存檔（不會跟著搬家碼、雲端上傳）');
        renderDexTab();
        const b2 = document.querySelectorAll('#tab-dex [data-standee]');
        ok(b2.length === 3 && b2[2].dataset.standee === 'clear', '放了圖片以後，下面還有拍照、上傳、✕ 拿掉');
        if (window.PuppyWear) {   // v3.108.1：放了照片也能戴帽子、眼鏡、圍巾
          ST._t.putImg(cv);   // 照片要等一下才載入好，測試直接放進去
          const none = { head: 'none', face: 'none', neck: 'none' };
          const shot = w => {
            const t = document.createElement('canvas'); t.width = 220; t.height = 200;
            drawDogOnCanvas(t.getContext('2d'), 110, 108, 60, 'standee', Object.assign({}, none, w), 'normal', 0);
            return t.toDataURL();
          };
          // 戴帽子時相框會縮一點，所以帽子要和「縮小但沒有帽子」的相框比，才知道真的有畫
          const bare = shot({}), small = shot({ head: '（沒有這個）' });
          const miss = window.PuppyWear.CATALOG.filter(r => shot({ [r[3]]: r[0] }) === (r[3] === 'head' ? small : bare)).map(r => r[0]);
          ok(bare !== small && !miss.length, '放了照片的立牌：衣櫃的 ' + window.PuppyWear.CATALOG.length + ' 樣裝飾都戴得上' + (miss.length ? '（沒畫出來：' + miss.join('、') + '）' : ''));
        }
        ST._t.setAccount(() => 'selftest-b');
        const otherHas = ST.has();
        ST._t.setAccount(() => '');
        const outHas = ST.has();
        ST._t.setAccount(() => 'selftest-a');
        ok(!otherHas && !outHas && ST.has(), '每組同步碼各存各的照片；登出就看不到');
        // v3.114.0：10 款造型讓學生自己選，圖鑑還是只有一張「我的立牌」
        {
          const sizeOk = ST.skins.every(d => { const [x, y, rx, ry] = d.c; return ry * 2 / 260 >= 0.47 && ry * 2 / 260 <= 0.56 && rx >= 64 && x - rx > 0 && y - ry > 0; });
          ok(ST.skins.length >= 10 && new Set(ST.skins.map(d => d.id)).size === ST.skins.length && sizeOk && PETS.filter(p => p[0] === 'standee').length === 1, '立牌造型 ' + ST.skins.length + ' 款，照片約占站高一半；寵物圖鑑還是只有一隻「我的立牌」');
          const pic = photo => {
            ST._t.putImg(photo);
            return ST.skins.map(d => { state.pets.standee = d.id; const t = document.createElement('canvas'); t.width = 220; t.height = 200; drawDogOnCanvas(t.getContext('2d'), 110, 108, 60, 'standee', 'none', 'normal', 0); return t.toDataURL(); });
          };
          const withPic = pic(cv), noPic = pic(null);
          ok(new Set(withPic.concat(noPic)).size === ST.skins.length * 2, ST.skins.length + ' 款造型有照片、沒照片都畫得出來，而且每一款都不一樣（' + new Set(withPic.concat(noPic)).size + '／' + ST.skins.length * 2 + '）');
          // v3.116.0：手腳會動。每一款、每一種動作都畫得出來，而且和站著不動不一樣；換了動作腳踩的位置還在地板上
          {
            const acts = ['walk', 'run'].concat(TRICKS.map(t => t[0]).filter(t => t !== 'come'), ['happy', 'eat', 'bath', 'shake', 'scratch', 'yawn', 'angry', 'held', 'fall', 'jump', 'land']);
            const bad = [], same = [], low = [];
            const cv2 = document.createElement('canvas'); cv2.width = 260; cv2.height = 240;
            const c2 = cv2.getContext('2d', { willReadFrequently: true });
            const still = document.createElement('canvas'); still.width = 260; still.height = 240;
            ST._t.putImg(cv);
            ST.skins.forEach(d => {
              state.pets.standee = d.id;
              const frame = (st, secs) => {
                const M = new ST.Mover(); let info = null, X = 130;
                for (let t = 0; t < secs; t += 0.05) {
                  X += st === 'walk' || st === 'run' ? 3 : 0;
                  c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, 260, 240); c2.translate(130 - X, 0);
                  info = M.draw(c2, { state: st, state_t: t, dur: 1.5, dir: 1, x: X, y: 200, hx: X, hy: 60, fx: X, fy: 60, th: 0 }, 0.05, { S: 1, height: 130, wear: null, floor: 200 });
                }
                return info ? cv2.toDataURL() : null;
              };
              const base = frame('idle', 0.1), seen = new Set([base]);
              acts.forEach(st => {
                const u = frame(st, st === 'land' ? 0.8 : 0.9);
                if (!u) { bad.push(d.id + ' ' + st); return; }
                if (seen.has(u)) same.push(d.id + ' ' + st);
                if (!['held', 'fall', 'jump'].includes(st)) {
                  const px = c2.getImageData(0, 212, 260, 28).data; let n = 0;
                  for (let i = 3; i < px.length; i += 4) if (px[i] > 40) n++;
                  if (n) low.push(d.id + ' ' + st + ' ' + n);
                }
              });
            });
            ok(!bad.length && !same.length && !low.length, ST.skins.length + ' 款立牌 × ' + acts.length + ' 種動作：手腳都會動、不會穿到地板下面' + (bad.length ? '（畫不出來：' + bad.join('、') + '）' : '') + (same.length ? '（沒有動：' + same.join('、') + '）' : '') + (low.length ? '（穿過地板：' + low.join('、') + '）' : ''));
            const mv = Object.keys(ST._t.MOVES), miss = TRICKS.map(t => t[0]).filter(t => t !== 'come' && !mv.includes(t));
            ok(!miss.length, '每一種才藝都有立牌的動作' + (miss.length ? '（沒有：' + miss.join('、') + '）' : ''));
          }
          delete state.pets.standee;
          ok(ST.skin() === 'astro' && !setStandeeSkin('沒有這款'), '沒選過造型用預設款，不存在的造型不能選');
          renderDexTab();
          document.querySelector('#tab-dex [data-stn-open]').click();
          const opts = document.querySelectorAll('.stn-pick [data-stnskin]');
          const bondB = JSON.stringify(state.pets.bond), curB = state.pets.current;
          const n0 = opts.length; document.querySelector('.stn-pick [data-stnskin="dino"]').click();
          ok(n0 === ST.skins.length && state.pets.standee === 'dino' && ST.skin() === 'dino' && !document.querySelector('.stn-pick') && JSON.stringify(state.pets.bond) === bondB && state.pets.current === curB, '按「換造型」選恐龍裝：選單關閉、記住選擇，親密度和目前的夥伴不變');
          const re = normalizeData(JSON.parse(JSON.stringify(state))), bad = normalizeData(Object.assign(JSON.parse(JSON.stringify(state)), { pets: Object.assign({}, state.pets, { standee: 'xxx' }) }));
          ok(re.pets.standee === 'dino' && !bad.pets.standee, '立牌造型跟著存檔；看不懂的代號改回預設款');
          if (window.PuppyMerge) ok(window.PuppyMerge.merge({ saved_at: 2, pets: { standee: 'robot' } }, { saved_at: 1, pets: { standee: 'dino' } }).pets.standee === 'robot', '兩台裝置合併：立牌造型用比較晚選的');
        }
        delete state.pets.unlocked.standee;
        renderDexTab();
        ok(!document.querySelector('#tab-dex [data-standee], #tab-dex [data-stn-open]'), '還沒解鎖的立牌沒有按鈕');
        ST._t.save(keep || '');
        ST._t.setAccount(() => { try { const C = window.PuppyCloud; const m = C && C.signedIn() && C.meta(); return m && m.sub ? String(m.sub) : ''; } catch (e) { return ''; } });
        state = loadState();
      }
      // v3.25.0：每週學習小報告
      if (window.PuppyToday) {
        state = loadState();
        const TT = window.PuppyToday._t;
        const wk = TT.weekDays(0), wp = TT.weekDays(-1);
        const dow = new Date(wk[0] + 'T12:00:00').getDay();
        ok(wk.length === 7 && dow === 1 && wk.indexOf(todayStr()) >= 0 && wp[6] < wk[0], '一週是星期一到星期日，這一週包含今天，上一週在前面');
        state.history = {}; state.history[wk[0]] = { xp: 20, english: 2 }; state.history[wk[2]] = { xp: 15, puzzle: 1 }; state.history[wp[3]] = { xp: 10 };
        state.mathc = { prog: {}, best: {}, weak: {}, rv: {}, days: {} }; state.mathc.days[wk[2]] = { xp: 10, plays: { a1: 2, a2: 1 }, ok: 25, wrong: 5, ms: 0, rv: 1 };
        state.typing = { days: {} }; state.typing.days[wk[0]] = { ms: 600000, ok: 90, miss: 10, mash: 0, lessons: 3 };
        state.checkins = {}; state.checkins[wk[0]] = { a: 1, b: 1 };
        state.tstamp.stamps = {}; state.tstamp.stamps[wk[0]] = 3;
        const W = TT.weekStats(0), P = TT.weekStats(-1);
        ok(W.learned === 2 && W.xpSum === 35 && P.learned === 1 && P.xpSum === 10, '報告：這週學習 2 天、35 經驗值；上週 1 天、10 經驗值');
        ok(W.eng === 2 && W.math === 3 && W.mathOk === 25 && W.rv === 1 && W.ty === 3 && W.tyMin === 10 && W.tyOk === 90 && W.puzzle === 1 && W.checks === 2 && W.tstamp === 1, '報告：英語 2 關、心算 3 回 25 題、複習 1 次、打字 3 回 10 分鐘、益智 1、打卡 2 項、老師蓋章 1 天');
        state = loadState();
      }
      // v3.26.0：雙人同機對戰
      if (window.PuppyDuel) {
        state = loadState();
        const DT = window.PuppyDuel._t;
        let mbad = '';
        ['low', 'mid', 'high'].forEach(lv => { for (let i = 0; i < 300 && !mbad; i++) { const q = DT.mathQ(lv); const a = Function('return ' + q.q.replace(' ＝ ？', '').replace(/＋/g, '+').replace(/－/g, '-').replace(/×/g, '*').replace(/÷/g, '/'))(); if (q.choices.length !== 4 || new Set(q.choices).size !== 4 || q.choices[q.ans] !== String(a) || q.choices.some(c => +c < 0) || a !== Math.floor(a)) mbad = lv + '：' + q.q + ' ' + q.choices.join(','); } });
        ok(!mbad, '對戰心算題：三種難度答案都對、4 個選項不重複、沒有負數和小數' + (mbad ? '：' + mbad : ''));
        const eq = DT.engQs(10);
        ok(eq && eq.length === 10 && eq.every(q => q.choices.length === 4 && new Set(q.choices).size === 4 && q.ans >= 0), '對戰英語題：10 題、4 個不重複的中文意思');
        window.PuppyDuel.start('math', 'low');
        let g = DT.game(), q = g.qs[0];
        ok(DT.answer(0, (q.ans + 1) % 4) === 'wrong' && DT.answer(0, q.ans) === 'locked', '答錯要停一下，不能馬上再按');
        ok(DT.answer(1, q.ans) === 'ok' && g.score[1] === 1 && DT.answer(0, q.ans) === 'ignored', '對方先答對得 1 分，這一題就結束');
        const s0 = state.stars;
        for (let i = 1; i <= 10; i++) { DT.next(); g = DT.game(); if (g.done) break; if (i < 6) DT.answer(i % 2, g.qs[g.i].ans); }
        ok(g.done && state.stars === s0 + 1 && DT.data().days[todayStr()].r === 1, '一場打完（答對 6 題）：參加獎 +1⭐');
        window.PuppyDuel.start('math', 'low'); g = DT.game();
        for (let i = 0; i < 10; i++) DT.next();
        ok(DT.game().done && state.stars === s0 + 1, '亂按、答對太少（少於 5 題）沒有參加獎');
        DT.data().days[todayStr()].r = 3;
        window.PuppyDuel.start('math', 'low'); g = DT.game();
        for (let i = 0; i < 10; i++) { DT.answer(0, g.qs[g.i].ans); DT.next(); }
        ok(DT.game().done && state.stars === s0 + 1, '一天最多 2 場參加獎（和遊樂場合計）');
        window.PuppyDuel.close();
        ok(!window.PuppyDuel.isOpen() && !document.body.classList.contains('du-on'), '結束對戰回到原本畫面');
        state = loadState();
      }
      // v3.103.0：挑戰遊樂場（翻牌、分類、排順序、找單字）
      if (window.PuppyArcade) {
        state = loadState();
        state.duel = {}; state.arcade = {};
        const F = window.PuppyArcade, FT = F._t, FG = FT.GAMES, tap = FG.flip._t.tap;
        const fbad = FT.check();
        ok(!fbad.length, '遊樂場：四款遊戲每種題目都過得了關、答案正確，同一個號碼出一樣的題目' + (fbad.length ? '：' + fbad.slice(0, 3).join('、') : ''));
        ok(!FT.readCode('123') && !FT.readCode('99999') && !FT.readCode('00000') && !FT.readCode('abcde'), '遊樂場：打錯的號碼不會開始');
        const pos = (P, k) => P.B.cards.map((c, i) => (c.k === k ? i : -1)).filter(i => i >= 0);
        const solve = p => { const P = FT.game().P[p]; for (let k = 0; k < FT.game().total; k++) if (!P.B.cards[pos(P, k)[0]].done) pos(P, k).forEach(i => tap(p, i)); };
        F.start({ game: 'flip', deck: 'pic', size: 6, n: 2, sit: 'face' });
        let g = FT.game();
        ok(tap(0, 0) === 'ignored', '翻牌：倒數的時候不能先翻');
        FT.go();
        const P0 = g.P[0], a0 = pos(P0, 0), a1 = pos(P0, 1);
        ok(tap(0, a0[0]) === 'one' && tap(0, a0[0]) === 'ignored' && tap(0, a1[0]) === 'no' && tap(0, a1[1]) === 'wait', '翻牌：一次兩張，同一張不能按兩次，不一樣要先看一下');
        ok(tap(1, pos(g.P[1], 0)[0]) === 'one' && tap(1, pos(g.P[1], 0)[1]) === 'yes' && g.P[1].score === 1 && P0.score === 0, '翻牌：兩個人同時翻，互相不影響');
        FG.flip._t.cover(0, P0.B);
        ok(!P0.B.cards[a0[0]].up && !F.A.el(0, `[data-a="${a0[0]}"]`).classList.contains('up'), '翻牌：不是一對就蓋回去');
        const s0 = state.stars;
        solve(1);
        ok(g.P[1].fin && g.state === 'play' && g.end > Date.now(), '遊樂場：有人先完成，其他人還有 30 秒');
        FT.finish();
        ok(g.state === 'done' && g.P[1].rank === 1 && P0.rank === 2 && state.stars === s0 + 1 && FT.data().days[todayStr()].r === 1, '遊樂場：先完成的第 1 名，參加獎 +1⭐');
        const rk = [{ score: 6, fin: true, ms: 9000 }, { score: 6, fin: true, ms: 8000 }, { score: 3 }, { score: 3 }]; FT.rank(rk);
        ok(rk.map(x => x.rank).join() === '2,1,3,3', '遊樂場：名次先比完成數、再比時間，一樣就同名次');
        F.start({ game: 'flip', deck: 'mid', size: 6, n: 1 }); FT.go(); g = FT.game(); g.t0 -= 20000; solve(0);
        ok(g.state === 'done' && FT.data().best['flip-mid-6'] >= 20 && g.code > 10000, '遊樂場：1 人玩記下最快紀錄，也有號碼可以給同學');
        const b0 = FT.data().best['flip-mid-6'], c0 = g.code;
        F.start({ game: 'flip', deck: 'mid', size: 6, n: 1, code: c0 }); FT.go(); g = FT.game(); solve(0);
        ok(g.try === 2 && FT.data().best['flip-mid-6'] === b0, '遊樂場：同一題再玩不算新紀錄');
        F.start({ game: 'sort', deck: 'animal', size: 10, n: 1 }); FT.go(); g = FT.game();
        const so = FG.sort._t.sortAns, q0 = g.P[0].B.q[0][1];
        ok(so(0, (q0 + 1) % 3) === 'no' && so(0, q0) === 'ignored' && g.P[0].score === 0, '分類：放錯不算，而且要停一下');
        g.P[0].lock = 0; let last = '';
        for (let i = 0; i < 10; i++) last = so(0, g.P[0].B.q[i][1]);
        ok(last === 'win' && g.state === 'done', '分類：全部放對就過關');
        ok(state.stars === s0 + 2 && FT.rewardsLeft() === 0 && window.PuppyDuel._t.rewardsLeft() === 0, '遊樂場：四款合計一天最多 2 場參加獎，和雙人對戰一起算');
        F.start({ game: 'order', deck: 'story', size: 3, n: 1 }); FT.go(); g = FT.game();
        const od = FG.order._t.ordTap;
        ok(od(0, 1) === 'no' && od(0, 0) === 'ignored', '排順序：點錯要停一下');
        g.P[0].lock = 0;
        for (let i = 0; i < 3; i++) g.c[i][1].forEach((_, k) => { last = od(0, k); });
        ok(last === 'win' && g.state === 'done' && state.stars === s0 + 2, '排順序：照順序點完就過關');
        F.start({ game: 'find', deck: 'h', size: 6, n: 1 }); FT.go(); g = FT.game();
        const N = g.c.N, FI = FG.find._t;
        g.c.ws.forEach(x => { for (let a = 0; a < N * N; a++) for (let b = 0; b < N * N; b++) { const L = FI.line(N, a, b); if (g.state === 'play' && L && L.map(i => g.P[0].B.c[i]).join('') === x[0]) { last = FI.findTry(0, b, a); return; } } });
        ok(last === 'win' && g.state === 'done', '找單字：每個字都找得到，倒著拖也算對');
        F.close();
        ok(!F.isOpen() && !document.body.classList.contains('ar-on'), '遊樂場：結束後回到原本畫面');
        if (window.PuppyMerge && window.PuppyMerge.merge) ok(window.PuppyMerge.merge({ arcade: { best: { a: 9 } } }, { arcade: { best: { a: 12 } } }).arcade.best.a === 9, '遊樂場：兩台裝置合併，最快紀錄取比較快的');
        try { localStorage.removeItem('puppy_arcade_codes'); } catch (e) { /* 忽略 */ }
        state = loadState();
      }
      // v3.27.0：每日三任務
      if (window.PuppyToday) {
        state = loadState();
        const TT = window.PuppyToday._t;
        let qbad = '';
        for (let i = 0; i < 60 && !qbad; i++) { const d = todayStr(i); const q = TT.questsOf(d).map(x => x[0]); if (q.length !== 3 || new Set(q).size !== 3 || TT.questsOf(d).some(x => !x)) qbad = d + '：' + q.join(','); }
        ok(!qbad, '每天固定挑 3 個不一樣的任務（看 60 天）' + (qbad ? '：' + qbad : ''));
        ok(TT.questsOf(todayStr()).map(x => x[0]).join() === TT.questsOf(todayStr()).map(x => x[0]).join() && TT.questsOf(todayStr(0)).map(x => x[0]).join() !== TT.questsOf(todayStr(1)).map(x => x[0]).join() + '|', '同一天的任務固定不變（不是隨機）');
        const td = todayStr();
        ok(!TT.questStatus().all && TT.claimQuest() === false, '任務還沒完成不能領獎勵');
        state.history = {}; state.history[td] = { xp: 40, english: 3, review: 1, puzzle: 1 };
        state.mathc = { prog: {}, best: {}, weak: {}, rv: {}, days: {} }; state.mathc.days[td] = { plays: { a1: 1 }, ok: 0, wrong: 0, ms: 0, xp: 0 };
        state.typing = { days: {} }; state.typing.days[td] = { lessons: 1, ms: 0, ok: 0, miss: 0, mash: 0 };
        state.checkins = {}; state.checkins[td] = { a: 1, b: 1 };
        ok(TT.questProgress('eng', td) === 2 && TT.questProgress('engrv', td) === 1 && TT.questProgress('math', td) === 1 && TT.questProgress('typing', td) === 1 && TT.questProgress('checkin', td) === 2 && TT.questProgress('xp', td) === 40, '任務進度直接從今天的紀錄算（英語闖關不含複習）');
        const qs0 = state.stars;
        ok(TT.questStatus().all && TT.claimQuest() && state.stars === qs0 + 3 && !TT.claimQuest() && state.stars === qs0 + 3, '三項都完成：+3⭐，一天只能領一次');
        state = loadState();
      }
      // v3.42.0：🧱 數學教具箱
      if (window.PuppyMathKit) {
        state = loadState();
        const K = window.PuppyMathKit._t;
        K.pvDo('clear'); for (let i = 0; i < 12; i++) K.pvDo('o+');
        ok(K.pvVal() === 12 && !K.pvTidy() && K.pvDo('o>t') && K.pv.t === 1 && K.pv.o === 2 && K.pvTidy(), '位值積木：12 個一，10 個換成 1 條，變成 1 條 2 個');
        K.pvDo('clear'); K.pv.h = 3;
        ok(K.pvDo('o-') === false && K.pvDo('h>t') && K.pvDo('t>o') && K.pv.h === 2 && K.pv.t === 9 && K.pv.o === 10 && K.pvVal() === 300, '位值積木：個位沒有就不能拿，要先拆開（300 ＝ 2 片 9 條 10 個）');
        let bad = '';
        for (let i = 0; i < 300 && !bad; i++) {
          const a = K.pvTask('pv1'), b = K.pvTask('pv2'), c = K.pvTask('pv3');
          if (a.target < 11 || a.target > 99) bad = 'pv1 ' + a.target;
          else if (b.target < 1 || b.target > 999 || b.start[0] > 9 || b.start[1] > 19 || b.start[2] > 19 || (b.start.some(x => x) && b.target !== b.start[0] * 100 + b.start[1] * 10 + b.start[2])) bad = 'pv2 ' + JSON.stringify(b);
          else if (c.target < 10 || c.a % 10 >= c.b % 10 || c.target !== c.a - c.b) bad = 'pv3 ' + JSON.stringify(c);
          const d = K.ckTask('ck1'), e = K.ckTask('ck2'), f = K.ckTask('ck3');
          if (!bad && (d.target % 30 !== 0 || d.target < 0 || d.target >= 720)) bad = 'ck1 ' + d.target;
          else if (!bad && (e.target % 5 !== 0 || e.target % 60 === 0 || e.target >= 720)) bad = 'ck2 ' + e.target;
          else if (!bad && (f.target !== K.norm(f.from + f.d) || f.d < 10)) bad = 'ck3 ' + JSON.stringify(f);
          const g = K.frTask('fr1');
          if (!bad && !(g.a >= 1 && g.a < g.d)) bad = 'fr1 ' + JSON.stringify(g);
          const h = K.frTask('fr2');
          if (!bad && !(Number.isInteger(h.a) && h.a >= 1 && h.a < h.d && h.a * h.given[1] === h.given[0] * h.d && K.fr.lock[h.given[1]])) bad = 'fr2 ' + JSON.stringify(h);
          const j = K.frTask('fr3');
          if (!bad && (j.cmp !== Math.sign(j.a * j.d - j.c * j.b) || j.ask.length !== 3 || (j.a === j.c && j.b === j.d))) bad = 'fr3 ' + JSON.stringify(j);
        }
        ok(!bad, '教具箱 9 種任務各出 300 題：數字範圍、借位、時間、等值分數、比大小答案都正確' + (bad ? '：' + bad : ''));
        ok(K.timeZh(0) === '12 點整' && K.timeZh(270) === '4 點半' && K.timeDig(545) === '9:05' && K.timeZh(K.norm(-5)) === '11 點 55 分', '時鐘讀法：12 點整、4 點半、9:05、11 點 55 分');
        K.frTask('fr1'); K.fr.n = {}; K.fr.lock = {};
        K.frTap(4, 2); const f3 = K.fr.n[4]; K.frTap(4, 2); const f2 = K.fr.n[4];
        ok(f3 === 3 && f2 === 2, '分數條：點第 3 格塗到第 3 格，再點一次少一格');
        const s0 = state.stars, x0 = state.xp_total;
        const solve = () => { const q = K.task().q; K.pv.h = Math.floor(q.target / 100); K.pv.t = Math.floor(q.target / 10) % 10; K.pv.o = q.target % 10; };
        const round = () => { K.startTask('pv1'); for (let i = 0; i < K.TASK_N; i++) { if (i) K.newQ(); solve(); K.check(); } return K.task(); };
        K.startTask('pv1'); K.pv.h = 0; K.pv.t = 0; K.pv.o = 0;
        ok(K.check() === false && !K.task().done, '教具箱：答錯不會過關');
        let t1 = round();
        ok(t1.done && state.stars === s0 + 2 && state.xp_total === x0 + 6 && K.today().pv1 === 1, '教具箱一回 5 題完成：今天第一次 +6 經驗值、+2⭐，實際 ' + (state.stars - s0) + '⭐ ' + (state.xp_total - x0));
        round(); round(); const x3 = state.xp_total; round();
        ok(state.stars === s0 + 2 && x3 === x0 + 12 && state.xp_total === x3 && K.today().pv1 === 4, '同一關再練：第 2、3 次各 +3 經驗值、沒有星星，第 4 次沒有經驗值');
        state = loadState();
      }
      // v3.96.0：📐 第四招的拖頂點活動
      if (window.PuppyTri && window.PuppyArea) {
        state = loadState(); state.areac = {};
        const TR = window.PuppyTri, terr = TR._t.checkAll(200), el = document.createElement('div');
        ok(!terr.length && TR.ACTS.length === 6, '第四招：33 種頂點位置，每排球數不變、紙條面積都是 10、剪拼都剛好蓋滿長方形；5 種闖關題各出 200 題答案都對' + (terr.length ? '：' + terr.slice(0, 3).join('；') : ''));
        document.body.appendChild(el);
        const s0 = state.stars, x0 = state.xp_total;
        window.PuppyArea.open(el, () => {}); window.PuppyArea._t.curM('same');
        const cards = el.querySelectorAll('[data-tri]').length;
        el.querySelector('[data-tri="trap"]').click();
        const kb = k => el.querySelector('.tr-h').dispatchEvent(new KeyboardEvent('keydown', { key: k }));
        const before = !!el.querySelector('[data-o]');
        for (let i = 0; i < 12; i++) kb('ArrowLeft');
        const asked = el.querySelectorAll('[data-o]').length; el.querySelector('[data-o="1"]').click();
        const wrong = state.xp_total === x0; el.querySelector('[data-o="0"]').click();
        ok(cards === 6 && !before && asked === 4 && wrong && state.xp_total === x0 + 4 && state.stars === s0 + 1, '第四招：紅點拖到紫點才出題，答錯不給分，答對第一次 +4 經驗值、+1⭐');
        el.querySelector('#trBack').click();
        ok(el.querySelectorAll('[data-tri]').length === 6 && !!el.querySelector('#arIn'), '第四招：按返回會回到活動清單，小試身手還在');
        window.PuppyArea._t.setView('home'); el.querySelector('#arBack').click(); el.remove();
        state = loadState();
      }
      // v3.154.0：📦 柱體、錐體和球
      {
        state = loadState(); state.solid = {};
        const SO = window.PuppySolid, S3 = window.PuppySolid3D, ST = SO && SO._t, serr = SO ? ST.checkAll(15) : ['沒有載入'], H = S3.hexominoes();
        ok(!serr.length && SO.LES.length === 26 && SO.CH.length === 7, `柱體錐體和球：26 課、7 個闖關，每種題目各出 15 次，答案都用真的形體重新算過（${serr.slice(0, 3).join('；') || '沒有錯'}）`);
        ok(H.all.length === 35 && H.yes.length === 11 && S3.CUBE11.every(c => S3.closes(S3.cellNet(c))) && ['prism5', 'pyr6', 'cyl', 'cone', 'box:3x2x1'].every(k => S3.closes(S3.defNet(S3.make(k), 'row'))), '展開圖：6 個正方形有 35 種排法，剛好 11 種摺得成正方體；角柱、角錐、圓柱、圓錐、長方體都摺得回去');
        const s0 = state.stars, x0 = state.xp_total, L0 = SO.LES[0]; ST.rewardLesson(L0, 2, 5); const s1 = state.stars; ST.rewardLesson(L0, 5, 5); const s2 = state.stars; ST.rewardLesson(L0, 5, 5);
        const c1 = (ST.rewardChal(SO.CH[0], 3), state.stars), c2 = (ST.rewardChal(SO.CH[0], 5), state.stars), c3 = (ST.rewardChal(SO.CH[0], 5), state.stars), c4 = (ST.rewardChal(SO.CH[0], 5), state.stars);
        ok(s1 === s0 && s2 === s0 + 1 && c1 === s2 && c2 === s2 + 1 && c3 === c2 + 1 && c4 === c3 && state.xp_total > x0, '柱體錐體和球的星星：答對不到 7 成沒有，練好補拿 1 顆，一課只有一次；闖關第一次過關 1 顆，之後一天最多 1 顆');
        const mg = window.PuppyMerge.merge({ solid: { done: { w1: 1 }, star: { w1: 1 }, best: { g1: 3 } }, saved_at: 1 }, { solid: { done: { w1: 3 }, star: { a1: 1 }, best: { g1: 5 } }, saved_at: 2 }), q = mg.solid;
        ok(q && q.done.w1 === 3 && q.star.w1 === 1 && q.star.a1 === 1 && q.best.g1 === 5, '柱體錐體和球：兩台電腦的紀錄合併，做過的、星星都不會不見');
        state = loadState();
      }
      // v3.79.0：🧩 複合圖形的面積
      if (window.PuppyArea) {
        state = loadState();
        const AR = window.PuppyArea, AT = AR._t;
        const aerr = AT.checkAll(120);
        ok(!aerr.length && AR.BOOK.length === 49 && AR.BOOK.every(p => !/課本|習作|康軒|翰林|南一|p\d{2,3}/.test(p.src + p.title + p.text)) && AR.LEVELS.length === 3, `複合圖形：${AR.BOOK.length} 題練習題＋${Object.keys(AR.GEN).length} 種挑戰題（各出 120 題），每一步算式、每種方法的答案、用圖形座標算的面積都對` + (aerr.length ? '：' + aerr.slice(0, 3).join('；') : ''));
        ok(AT.parseAns('1/2') === 0.5 && AT.parseAns('１４００') === 1400 && AT.parseAns('2.5') === 2.5 && isNaN(AT.parseAns('')), '複合圖形：答案可以打分數 1/2、全形數字、小數');
        state.areac = {};
        const s0 = state.stars, x0 = state.xp_total;
        AT.startProblem('k4', 'book'); AT.beginWay(1); AT.nextInfo(); AT.answerStep(24);
        const wrongOk = AT.run().si === 1 && AT.run().wrong === 1;
        AT.answerStep(30); AT.answerStep(54); AT.answerStep(1260);
        ok(wrongOk && AT.run().mode === 'done' && state.stars === s0 + 1 && state.xp_total === x0 + 4 && AT.data().done['k:k4'] === 1, '複合圖形：草地上的步道用「剪下道路」一步一步做完（答錯會停在原步驟），第一次完成 +4 經驗值、+1⭐');
        AT.startProblem('k4', 'book'); AT.beginWay(0); AT.answerStep(1440); AT.answerStep(180); AT.answerStep(1260);
        ok(AT.run().mode === 'done' && state.stars === s0 + 1 && state.xp_total === x0 + 4, '複合圖形：同一題同一天再做一次，沒有星星也沒有經驗值');
        AT.startChal(0);
        for (let i = 0; i < 5; i++) { const c = AT.chal(); AT.startProblem(c.list[i], 'chal'); c.i = i; AT.directAnswer(c.list[i].ans); }
        const fo = AT.chal().firstOk;
        const note = AT.rewardChal(AR.LEVELS[0], fo);
        ok(fo === 5 && state.stars === s0 + 2 && state.xp_total === x0 + 10 && AT.data().best.c1 === 5 && /\+1⭐/.test(note), '複合圖形挑戰 ★：5 題都自己答對 → 今天第一回 +6 經驗值、+1⭐，最佳紀錄 5');
        state = loadState();
      }
      // v3.80.0：💻 電腦教室（小畫家魔法學院）
      if (window.PuppyPaint && window.PuppyPaint.mountTab) {
        state = loadState();
        const PP = window.PuppyPaint;
        switchTab('computer'); PP._t.setView('free');
        const S = PP._t.studio(), u = PP.util;
        S.reset(); S.setTool('fill'); const n0 = S.inkCount();
        const pts = u.shapePts('star5', 0, 0, 100, 100), H = PP.LESSON_HELPERS;
        const fakeCurve = { type: 'curve', pts: u.curvePts([[150, 380], [150, 100], [650, 100], [650, 380]], 40) };
        ok(PP.LESSONS.length >= 40 && PP.CHAPTERS.length === 10 && !!document.querySelector('.nav-tab[data-tab="computer"]') && !!document.querySelector('#tab-computer .pt-app') && n0 === 0 && pts.length === 10 && H.curveOk(fakeCurve, [[150, 380], [150, 100], [650, 100], [650, 380]], 10) && !H.curveOk(fakeCurve, [[120, 250], [300, -20], [500, 520], [680, 250]], 30),
          `電腦教室：小畫家魔法學院 ${PP.LESSONS.length} 關、10 章；畫布、星形、曲線比對都正常`);
        { // v3.112.2：滑鼠移到顏色上，大字顯示顏色名稱，位置在整個色盤下面（不會被游標擋住）
          const pal = document.querySelector('#tab-computer .pt-pal'), tip = document.getElementById('ptCname');
          const over = c => { pal.querySelector(`[data-k="pal:${c}"]`).dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); return tip.hidden ? '' : tip.textContent; };
          const n1 = over('#00a2e8'), n2 = over('#22b14c'), gap = tip.getBoundingClientRect().top - pal.getBoundingClientRect().bottom, fs = parseFloat(getComputedStyle(tip.querySelector('b')).fontSize);
          pal.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
          ok(n1 === '藍色' && n2 === '綠色' && gap >= 30 && fs >= 28 && tip.hidden && !pal.querySelector('[title]'), `小畫家 v3.112.2：顏色名稱用大字（${fs}px）顯示在色盤下方，離開就收起來`);
        }
        state.paintc = {}; const s0 = state.stars, x0 = state.xp_total;
        const r1 = PP._t.reward(PP.LESSONS[0], 0), r2 = PP._t.reward(PP.LESSONS[0], 0), r3 = PP._t.reward(PP.LESSONS.find(l => l.ch === 10), 1);
        ok(r1.stars === 2 && r2.stars === 0 && r3.stars === 0 && state.stars === s0 + 2 && state.xp_total === x0 + 4 + 2, '電腦教室：第一次過關 +4 經驗值 +2⭐、同一天重玩沒有獎勵、有跳過步驟的作品沒有星星');
        ok(PP.EXAM && PP.EXAM.check() && PP.EXAM.tasks.length === 24 && PP.EXAM.minutes === 30, '小畫家能力檢定：24 題、30 分鐘、配分合計 100（8 類各自加總正確）');
        { // v3.84.0：通過超過 42 關（43 關以上）送一次夾娃娃機：不限次數、夾到為止、每人只送一次
          const CW = window.PuppyClaw, kC = JSON.stringify(state.claw || {});
          if (CW && CW.paintGive) {
            state.claw = { days: { [todayStr()]: 3 } };   // 今天已經夾滿 3 個也可以夾
            state.paintc = { done: {}, star: {}, days: {} };
            PP.LESSONS.slice(0, 41).forEach(l => { state.paintc.done[l.id] = 1; state.paintc.star[l.id] = 1; });
            const a42 = PP._t.reward(PP.LESSONS[41], 0).claw, off42 = CW.paintOn();
            const a43 = PP._t.reward(PP.LESSONS[42], 0).claw, on43 = CW.paintOn() && CW.left() === 99 && /小畫家魔法學院送的/.test(CW.bannerHtml());
            const src = CW._t.use(), src2 = CW._t.use(), still = CW.paintOn();   // 沒夾到：次數不會少
            CW._t.win(['star', '', 1], src);
            const done1 = !CW.paintOn() && state.claw.pd === 1;
            const a44 = PP._t.reward(PP.LESSONS[43], 0).claw, regive = CW.paintGive();
            const mg = window.PuppyMerge ? window.PuppyMerge.merge({ claw: { pg: 1, pd: 1 } }, { claw: { pg: 1 } }).claw : { pg: 1, pd: 1 };
            ok(!a42 && !off42 && a43 === true && on43 && src === 'pt|1' && src2 === 'pt|1' && still && done1 && !a44 && !regive && !CW.paintOn() && mg.pd === 1,
              '小畫家 v3.84.0：通過 42 關還沒送、第 43 關送夾娃娃機（不限次數、今天夾滿也能夾），夾到一個就用完，之後不重送，雲端合併也不會重送');
          } else ok(false, '小畫家 v3.84.0：找不到夾娃娃機的 paintGive');
          state.claw = JSON.parse(kC);
        }
        state.paintc = {}; const s1 = state.stars; PP._t.startExam(); PP._t.exam().got = PP.EXAM.tasks.map(t => t.pts); PP._t.exam().i = PP.EXAM.tasks.length - 1; PP._t.finishExam('end');
        const ra = PP._t.exam().res; PP._t.startExam(); PP._t.finishExam('early'); const rb = PP._t.exam().res;
        ok(ra.score === 100 && ra.stars === 10 && rb.stars === 0 && state.stars === s1 + 10 && PP._t.data().exam.hist.length === 2, '能力檢定：滿分 100 給 10⭐（總分÷10）；第二次檢定只記錄分數、不加星星');
        { // v3.83.0：每題得分／秒數／跳過 → 雲端試算表
          const h = PP._t.data().exam.hist, h0 = h[0], h1 = h[1];
          ok(PP.EXAM.ver >= 2 && PP.EXAM.tasks.every(t => t.n) && h0.q.length === 24 && h0.q.every((g, k) => g === PP.EXAM.tasks[k].pts) && h0.qt.length === 24 && Array.isArray(h0.qk) && h0.qv === PP.EXAM.ver && h1.q.every(g => g === 0),
            '能力檢定 v3.83.0：每次紀錄都有每一題得分、秒數、跳過題目、題目版本（給老師的雲端試算表）');
        }
        { // v3.111.0：點題號自由換題、跳過的可以回來做；離開／換分頁＝交卷；當機補交一次（別台正在考的不搶）；歷次紀錄顯示當時填的座號姓名
          const T = PP._t, keep = JSON.stringify(state.paintc), E = PP.EXAM, PX = window.PuppyExams, si0 = PX.signedIn;
          PX.signedIn = () => true;   // 這一段測有登入的樣子（沒登入的在下面 v3.136.0）
          state.paintc.exam.who = '6年1班1號 測試甲'; T.startExam(); const X1 = T.exam();
          const live0 = !!T.data().exam.live && T.data().exam.live.t0 === X1.t0;
          document.querySelector('#pcSkipQ').click(); const sk = X1.i === 1 && X1.qk.includes(0);
          T.goTask(5); const j5 = X1.i === 5; X1.got[5] = E.tasks[5].pts; T.nextTask(); const after5 = X1.i === 6;
          document.querySelector('#pcDots [data-k="0"]').click(); const back0 = X1.i === 0;
          X1.got[0] = E.tasks[0].pts; T.goTask(0); T.goTask(5); const lock = X1.i === 0;   // 做完的題目不能再進去
          T.finishExam('leave'); const h = T.data().exam.hist, r = h[h.length - 1];
          const okLeave = r.how === 'leave' && r.who === '6年1班1號 測試甲' && r.q[0] === E.tasks[0].pts && r.q[5] === E.tasks[5].pts && !r.qk.includes(0) && !T.data().exam.live && T.data().exam.liveDone === X1.t0;
          T.startExam(); const X2 = T.exam(); X2.got[2] = E.tasks[2].pts; T.saveLive(); X2.finished = true; clearInterval(X2.timer);   // 假裝當機：沒交卷
          const n0 = h.length; T.data().exam.live.dev = 'other'; T.recoverLive(); const notOther = h.length === n0 && !!T.data().exam.live;
          T.data().exam.live.dev = T.devId(); T.recoverLive(); T.recoverLive(); const rr = T.data().exam.hist.slice(-1)[0];
          const okRec = h.length === n0 + 1 && rr.how === 'leave' && rr.q[2] === E.tasks[2].pts && !T.data().exam.live;
          T.data().exam.live = { t0: X2.t0, end: X2.end, at: Date.now(), got: [], dev: T.devId() }; T.recoverLive(); const noDup = h.length === n0 + 1 && !T.data().exam.live;
          T.setView('examIntro'); T.startExam(); PP.hide(); const h2 = T.data().exam.hist, rh = h2[h2.length - 1]; switchTab('computer');
          T.setView('examIntro'); const hist = document.querySelector('#tab-computer .pc-hist');
          ok(live0 && sk && j5 && after5 && back0 && lock && okLeave && notOther && okRec && noDup && rh.how === 'leave' && h2.length === Math.min(30, n0 + 2) && hist && /當時填的班級座號姓名/.test(hist.innerHTML) && /6年1班1號 測試甲/.test(hist.innerHTML) && /中途離開/.test(hist.innerHTML),
            `能力檢定 v3.111.0：自由換題、跳過可回來、做完的鎖住；離開／換分頁＝交卷存檔；當機補交一次、不重複、別台正在考不搶；歷次紀錄有當時座號姓名（${[live0, sk, j5, after5, back0, lock, okLeave, notOther, okRec, noDup].map(Number).join('')}）`);
          PX.signedIn = si0; state.paintc = JSON.parse(keep);
        }
        { // v3.136.0：沒登入也能考小畫家、Scratch 檢定；Scratch 能力檢測 21 題、三份卷
          const PX = window.PuppyExams, K = window.PuppyScratch, si0 = PX.signedIn, keepQ = localStorage.getItem(PX._t.KEY), keep = JSON.stringify(state.paintc), T = PP._t;
          try {
            PX.signedIn = () => false; state.paintc = {}; T.setView('examIntro');
            const f = document.querySelector('#tab-computer #pcName'), blank = !!f && f.value === '';
            T.startExam('5年3班7號 測試甲'); T.finishExam('submit'); const r = T.data().exam.hist.slice(-1)[0], q = PX._t.get().slice(-1)[0];
            const has = !!(window.PUPPY_CLOUD || {}).scriptUrl && !!q && q.id === r.gid && q.t === 'paint' && q.rec.who === '5年3班7號 測試甲' && q.rec.q.length === 24 && !!q.rec.dv && !('gid' in q.rec);
            ok(blank && (has || !(window.PUPPY_CLOUD || {}).scriptUrl) && PX.showWho('5年3班7號 測試甲') === '5年3班7號', '沒登入的檢定 v3.136.0：姓名欄是空白、成績放進待送匣、歷次紀錄不顯示姓名');
            { // v3.143.0：分享版只顯示在螢幕；圖書館點燈任務
              const sh0 = PX.shared(), n1 = PX._t.get().length; PX.setShare(1); const rs = PX.submit('paint', { who: '5年3班7號 測試甲' }), rl = PX.submit('lib', { who: '5年3班7號 測試甲' }, true);
              T.setView('examIntro'); const nt = document.querySelector('#tab-computer [data-exnote]');
              ok(PX.shared() && rs.sh === 1 && !rs.gid && !rs.dv && !rl.gid && PX._t.get().length === n1 && /沒有送出去/.test(PX.html(rs)) && nt && /只會顯示在螢幕上/.test(nt.textContent), '分享版 v3.143.0：沒登入交卷不送、不記裝置，畫面寫「只顯示在螢幕」');
              PX.signedIn = () => true; const own = !PX.shared(); PX.signedIn = () => false; PX.setShare(0); T.setView('examIntro'); const bt = document.querySelector('#tab-computer [data-exshare]'); if (bt) bt.click();
              ok(own && bt && PX.shared() && /只會顯示在螢幕上/.test(document.querySelector('#tab-computer [data-exnote]').textContent), '分享版 v3.143.0：有登入的學生不受影響；原本的網址可以改成只顯示在螢幕');
              PX.setShare(sh0);
            }
            PX.signedIn = () => true; const n0 = PX._t.get().length, r2 = PX.submit('paint', { who: 'x' }); ok(!r2.gid && !!r2.dv && PX._t.get().length === n0, '有登入的檢定 v3.136.0：成績跟著進度走，不會另外送一次');
            ok(PX._t.pickIp(['a.local', '127.0.0.1', '169.254.1.2', '8.8.8.8', '192.168.1.23']) === '192.168.1.23' && PX._t.pickIp(['abc.local']) === '', '電腦內部 IP v3.136.0：讀得到就挑內部位址，被瀏覽器藏起來就空白');
          } finally { PX.signedIn = si0; if (keepQ === null) localStorage.removeItem(PX._t.KEY); else localStorage.setItem(PX._t.KEY, keepQ); state.paintc = JSON.parse(keep); T.setView('hub'); }
          const bad = K.EXAM ? K.EXAM.check() : ['沒有載入']; ok(K.examUI && Array.isArray(bad) && !bad.length && K.EXAM.tasks.length === 21 && K.EXAM.minutes === 30, 'Scratch 能力檢測 v3.136.0：21 題、三份卷、配分 100，參考答案都滿分 ' + (Array.isArray(bad) ? bad.join('｜') : ''));
        }
        { // v3.82.0：一筆畫星星、曲線八成像、PDF、工具列一排
          const sp = H.starOrd(400, 262, 210), wrong = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [400 + Math.cos(a) * 210, 262 + Math.sin(a) * 210]; });
          const poly = pts => ({ type: 'polygon', closed: true, pts, n: pts.length });
          const hL = [[400, 430], [150, 250], [180, 60], [400, 160]], near = { type: 'curve', pts: u.curvePts([[405, 425], [175, 240], [200, 80], [395, 170]], 40) };
          const flat = { type: 'curve', pts: u.curvePts([[150, 380], [300, 380], [500, 380], [650, 380]], 40) };
          const blob = PP._t.canvasToPdf(Object.assign(document.createElement('canvas'), { width: 200, height: 300 }));
          PP._t.setView('free'); const rb = document.querySelector('#tab-computer .pt-ribbon');
          ok(H.starOk(poly(sp.concat([sp[0]])), sp, 34) && !H.starOk(poly(wrong), sp, 34) && H.curveOk(near, hL, 32) && !H.curveOk(flat, [[150, 380], [150, 100], [650, 100], [650, 380]], 30) && blob.type === 'application/pdf' && blob.size > 500 && rb && getComputedStyle(rb).flexWrap === 'nowrap' && PP.LESSONS.some(l => l.id === 'c5e'),
            '小畫家 v3.82.0：一筆畫星星判定順序、曲線差一點也算過（直線不算）、成績單能產生 PDF、工具列不換行');
        }
        { // v3.89.0：填色整個區域都算、換步驟空檔的動作不漏掉、標準放寬但工具要對、檢定要填年級班級姓名、不用瀏覽器內建視窗（會跳出全螢幕）
          const T = PP._t, C3 = PP.LESSONS.find(l => l.id === 'c3a');
          T.startLesson('c3a'); const A = T.studio();
          const tap = (x, y) => { const g = A.ctx(); g.fillStyle = '#ed1c24'; g.fillRect(398, 168, 4, 4); A.redraw(); A.emitTest('fill', { x, y, color: '#ed1c24', before: '#ffffff', area: 16000, ratio: 0.04 }); };
          A.setTool('fill'); A.setColor(1, '#ed1c24'); tap(400, 120);            // 選油漆桶後馬上塗屋頂尖端（以前這一下會漏掉）
          const w0 = T.cur().wait && T.cur().i === 0; T.next(); const roof1 = T.cur().i === 1 && T.cur().wait;   // 換到第 2 步就補檢查、打勾
          T.startLesson('c3a'); const B = T.studio(); B.setTool('fill'); T.next();
          const st = C3.steps[1], chk = (x, y, c, before, area) => { const g = B.ctx(); g.fillStyle = c; g.fillRect(398, 168, 4, 4); B.redraw(); return !!st.check({ type: 'fill', x, y, color: c, before: before || '#ffffff', area, ratio: 0.03 }, B, {}); };
          const again = chk(400, 170, '#ed1c24', '#ed1c24', 0), corner = chk(275, 192, '#ed1c24', '', 16000), blue = chk(400, 170, '#00a2e8', '', 16000), notFill = !!st.check({ type: 'stroke', color: '#ed1c24', pts: [[400, 170]], box: { x: 380, y: 160, w: 40, h: 20 }, len: 50 }, B, {});
          const ov4 = PP.LESSONS.find(l => l.id === 'c4a').steps[1], shp = (kind, x) => !!ov4.check({ type: 'shape', kind, x, y: 120, w: 300, h: 180 }, B, {});
          const who = T.parseWho('5年3班12號 王小明'), noSeat = T.parseWho('5年3班 王小明'), miss = (g, c, s, n) => T.whoMissing({ g, c, s, n }).map(x => x[1]).join(), old = T.parseWho('6 年 12 班 7 號');
          ok(w0 && roof1 && again && corner && !blue && !notFill && shp('oval', 80) && shp('oval', 185) && !shp('oval', 280) && !shp('rect', 80), '小畫家 v3.89.0：屋頂任何地方塗紅都過關、已經紅了再點也算、換步驟空檔塗的不漏掉；顏色或工具不對不算；形狀位置放寬');
          T.setView('examIntro'); const go = document.querySelector('#tab-computer #pcExamGo'), nm = document.querySelector('#tab-computer #pcName'), keep = T.data().exam.who;
          document.querySelector('#tab-computer #pcG').value = ''; nm.value = ''; go.click(); const blocked = !!nm && /年級/.test(document.querySelector('#tab-computer #pcWhoTip').textContent) && !!document.querySelector('#tab-computer #pcExamGo');
          ok(blocked && T.data().exam.who === keep && who.g === 5 && who.c === 3 && who.s === 12 && who.n === '王小明' && noSeat.s === 0 && noSeat.n === '王小明' && old.s === 7 && old.n === '' && miss(5, 3, 12, '') === '姓名' && miss(5, 3, 0, '王小明') === '座號' && miss(0, 0, 0, '12') === '年級,班級,座號,姓名' && !miss(1, 1, 1, '王小明') && T.makeWho(who) === '5年3班12號 王小明' && T.parseWho(T.makeWho({ g: 6, c: 20, s: 45, n: '一二三四五六七八九十' })).n.length === 10, '能力檢定 v3.89.1：沒選年級、班級、座號或沒打姓名就不能開始');
          T.ask('測試', null); const box = document.getElementById('pcAsk'), shown = !!box; if (box) box.querySelector('[data-a="n"]').click();
          ok(shown && !document.getElementById('pcAsk') && !/\b(confirm|alert)\(/.test(String(T.startLesson) + String(T.setView)), '小畫家 v3.89.0：確認視窗畫在網頁裡（不會讓全螢幕跳掉）');
        }
        { // v3.104.0：電腦教室分成小畫家、打字練習兩類；打字的按鈕都在這裡
          const TY = window.PuppyTyping, cp = document.getElementById('tab-computer'), tp = document.getElementById('tab-typing'), keepL = TY._t.common().lastTest;
          const onNav = () => (document.querySelector('.nav-tab.active') || { dataset: {} }).dataset.tab;
          if (TY.isExam()) TY._t.releaseLock();   // 前面的測驗檢查可能還鎖著
          delete TY._t.common().lastTest;
          PP._t.setView('free'); const busy = PP.home() === false;
          PP._t.setView('hub');
          const c1 = [...cp.querySelectorAll('#pcCatPaint [data-go]')].map(b => b.dataset.go).join(), c2 = [...cp.querySelectorAll('#pcCatType [data-ty]')].map(b => b.dataset.ty).join();
          ok(c1 === 'map,examIntro,free' && c2 === 'en,zh,cn,zy,test' && busy, '電腦教室：小畫家 3 個、打字練習 5 個按鈕；畫到一半不會被打斷 ' + c1 + '／' + c2);
          ok(!document.querySelector('.nav-tab[data-tab="typing"]') && !tp.querySelector('[data-mode],#tyTestBtn,#tyZyBtn'), '底部沒有打字練習分頁，打字畫面不再重複放那些按鈕');
          const tap = k => { switchTab('computer'); cp.querySelector(`[data-ty="${k}"]`).click(); return activeTab === 'typing' && onNav() === 'computer'; };
          const back = sel => { const b = tp.querySelector(sel); if (b) b.click(); return !!b && activeTab === 'computer' && !!cp.querySelector('#pcCatType'); };
          const m3 = [['en', 'L01'], ['zh', 'Z01'], ['cn', 'C02']].every(([k, l]) => tap(k) && !!tp.querySelector(`[data-lesson="${l}"]`) && back('#tyHub'));
          const zy = tap('zy') && !!tp.querySelector('#tyZyRoot') && !!TY._t.zyInst() && back('#tyZyRoot [data-act=home]');
          const ts = tap('test') && !!tp.querySelector('#tyCode') && back('#tyBack');
          ok(m3 && zy && ts, '打字的 5 個按鈕都打得開，也都回得到電腦教室 ' + [m3, zy, ts].join());
          { // 按打字的按鈕後，要從最上面開始看（矮的螢幕才看得到關卡）；點過旁邊，游標會回到中文輸入框
            const sp = document.createElement('div'); sp.style.height = '3000px'; document.body.appendChild(sp);
            const bar = document.querySelector('.topbar'), low = [];
            ['en', 'zh', 'cn', 'zy', 'test'].forEach(k => {
              switchTab('computer'); document.body.scrollTop = 900; window.scrollTo(0, 900); cp.querySelector(`[data-ty="${k}"]`).click();
              const y = tp.getBoundingClientRect().top; if (y < bar.offsetHeight || y > bar.offsetHeight + 60) low.push(k + Math.round(y));
            });
            sp.remove();
            tap('cn'); tp.querySelector('[data-lesson="C01"]').click();
            const ib = tp.querySelector('#tyInput'); let backIn = false;
            if (ib) { ib.blur(); tp.querySelector('#tyText').click(); backIn = document.activeElement === ib || !matchMedia('(pointer: fine)').matches; }
            TY._t.quit();
            ok(!low.length && backIn, '打字練習：換過來從最上面開始看，中文打字的游標會回到輸入框 ' + low.join() + '／' + backIn);
          }
          { // 不管完成幾關都要打得開（中文打字完成 2 關以上曾經整個打不開）
            const bad = [], m0 = ['en', 'zh', 'cn'];
            m0.forEach(k => {
              TY._t.setMode(k); const d = TY._t.data(), keep = d.prog, L = TY._t.MODES[k].lessons;
              for (let n = 0; n <= L.length; n++) {
                d.prog = {}; L.slice(0, n).forEach(l => { d.prog[l.id] = 3; });
                try { TY.open(k); if (tp.querySelectorAll('.ty-lesson[data-lesson]:not(.weak)').length !== L.length) bad.push(k + n); } catch (e) { bad.push(k + n + e.message); }
              }
              d.prog = keep;
            });
            TY.open('en');
            ok(!bad.length, '打字練習：不管完成幾關都打得開 ' + bad.join());
          }
          { // 按了一定要有反應：打不開會跳出說明；題目檔沒下載到不會進到空白關卡；問題回報會附上少了哪些檔案
            const zt = window.PUPPY_ZH_TEXTS; window.PUPPY_ZH_TEXTS = null; tap('cn'); tp.querySelector('[data-lesson="C01"]').click(); const noBlank = TY._t.view() === 'home'; window.PUPPY_ZH_TEXTS = zt;
            const DG = window.PuppyDiag; DG.miss.push('./x/abc.js?v=1'); const t1 = DG.text(); DG.miss.pop();
            const op = TY.open, k0 = DG.errs.length, tell0 = window.PuppyAsk.tell; let said = ''; TY.open = () => { throw new Error('自我測試'); }; window.PuppyAsk.tell = m => { said = m; };
            switchTab('computer'); cp.querySelector('[data-ty="cn"]').click(); TY.open = op; window.PuppyAsk.tell = tell0; const noted = DG.errs.length > k0 || k0 >= 5; DG.errs.length = k0;
            ok(/打字練習打不開/.test(said) && said.includes(APP_BUILD) && noted && noBlank && /少了 abc\.js/.test(t1) && DG.build === APP_BUILD, '打字按鈕：打不開會說原因，題目沒下載到不會進空白關卡，回報會附上少了的檔案 ' + [said, noted, noBlank, t1, DG.build]);
          }
          switchTab('today'); goTab('typing'); const sc = activeTab === 'computer';
          PP._t.setView('free'); switchTab('today'); goTab('typing'); const sc2 = activeTab === 'typing' && !!cp.querySelector('.pt-app');
          ok(sc && sc2, '打字捷徑：到電腦教室的打字練習；畫圖畫到一半就直接開打字關卡，圖留著');
          if (keepL) TY._t.common().lastTest = keepL;
        }
      if (window.PuppyLang) {   // v3.171.0：🌍 外語教室
        const G = window.PuppyLang, q0 = currentQuiz, bk = JSON.stringify(state), t0 = activeTab, td = todayStr(); currentQuiz = null;
        try {
          goTab('lang'); const c1 = document.querySelectorAll('#tab-english [data-room]').length === G.CARDS.filter(c => !c.art).length && !document.querySelector('#tab-english [data-room="tw"]') && /外語教室/.test(document.querySelector('.nav-tab[data-tab="english"]').textContent);
          document.querySelector('#tab-english [data-room="words"]').click(); const c2 = !!document.querySelector('#tab-english .lesson-btn') && !!document.getElementById('btnLangHome'); document.getElementById('btnLangHome').click(); const c3 = G.view() === 'home'; goTab('english'); const c4 = G.view() === 'words' && !!document.querySelector('#tab-english .lesson-btn');
          ok(c1 && c2 && c3 && c4, '外語教室：大廳每一間都有，點單字闖關進得去、回得來；今天的任務直接到單字闖關');
          const K = new Set(vocabDB.tracks.kid); state.eng.track = 'kid'; for (let i = 0; i < 90; i++) engMarkDone('kid', i); renderEnglishTab(); const b = document.querySelector('#tab-english [data-jhnew]'); if (b) b.click();
          ok(!!b && state.eng.track === 'jh1' && /第 40 單元/.test((document.querySelector('#tab-english [data-u="39"]') || {}).textContent || '') && !vocabDB.tracks.jh1.slice(JH1_NEW * 10).some(id => K.has(id)) && TRACKS[1][2] === '國小進階' && TRACKS[2][2] === '國中單字', '學完國小入門：帶到「國小進階」第 40 單元，後面沒有入門學過的字');
          state.history[td] = {}; state.playtime = { days: {} }; const e0 = (state.totals.eng_lessons || 0), R = { room: 'zz', roomName: '測試教室', key: 'zz:1a', name: '第 1 關', gr: 5 }, a = langFinish({ ...R, perfect: true, isNew: true }), a2 = langFinish({ ...R, perfect: true, isNew: false }), a3 = langFinish({ ...R, key: 'zz:review', rv: true }), a4 = langFinish({ ...R, key: 'zz:review', rv: true });
          ok(a.stars === 3 && a.claw === 3 && a.min === 2 && a2.stars === 1 && a2.min === 0 && a3.stars === 1 && a3.min === 2 && a4.stars === 0 && (state.totals.eng_lessons || 0) === e0 && state.history[td].english === 4 && state.history[td].lang === 4, '外語教室過關：新關卡有星星、夾娃娃機、益智時間 2 分；同一關一天只加一次；不算單字闖關的關數');
          if (G.ROOMS.es) {   // v3.177.0：英語句子教室七站 42 課
            const E = G.ROOMS.es, X = E._t, be = []; E.lessons.forEach(l => { if (!X.M[l.id] || !X.KEY[l.id]) be.push(l.name + '沒有學一學'); else X.M[l.id].cols[0][1].forEach((_, i) => { const r = X.M[l.id].f(i, 0, 0, 'd'); if (r.length !== 4 || r.some(x => !x || /undefined/.test(x))) be.push(l.name + '第 ' + i + ' 個選項'); }); ['a', 'b'].forEach(v => { for (let k = 0; k < 4; k++) { const q = E.quiz(l, v); if (q.length !== 10) be.push(l.name + '題數'); q.forEach(z => { if ((z.t === 'pick' && (z.opts.filter(o => o.ok).length !== 1 || new Set(z.opts.map(o => o.h)).size !== z.opts.length)) || (z.t === 'order' && z.ans.some(a => a.some(w => !z.tiles.includes(w))))) be.push(z.sid); }); } }); });
            goTab('lang'); document.querySelector('#tab-english [data-room="es"]').click(); const hallOk = document.querySelectorAll('#tab-english [data-l]').length === 42 && document.querySelectorAll('#tab-english [data-st]').length === 7;
            ok(hallOk && !be.length && E.lessons.length === 42 && E.lessons.length * 2 === G.CARDS.find(c => c.id === 'es').n, '英語句子教室：七站 42 課，每課都有學一學、每關 10 題都只有一個正確答案' + (be.length ? '（' + [...new Set(be)].slice(0, 4).join('、') + '）' : ''));
          }
          if (G.ROOMS.th) {   // v3.181.0：泰語教室（和日、韓、越一起檢查）
            const be = [], sids = new Set(); ['jp', 'kr', 'vn', 'th', 'tw'].forEach(id => { const R = G.ROOMS[id]; if (R.lessons.length * 2 !== G.CARDS.find(c => c.id === id).n) be.push(id + '課數'); R.lessons.forEach(l => { (l.I || []).concat(l.sit || [], l.price || []).forEach(x => { if (sids.has(id + x.sid)) be.push(id + x.sid + '重複'); sids.add(id + x.sid); if (id === 'th' && (!x.t || !x.r || !x.zh || !/^[\u0e00-\u0e7f]+$/.test(x.t) || (x.cut.length > 1 && x.cut.length !== x.r.split(' ').length))) be.push(x.sid + x.zh); if (id === 'tw' && (!(window.PuppyTwAudio || {})[x.t] || !x.r || !x.zh || (x.cut.length > 1 && x.cut.length !== x.r.replace(/--| /g, '-').split('-').length))) be.push('tw' + x.t); });
              ['a', 'b'].forEach(v => { for (let k = 0; k < 5; k++) { const q = R.quiz(l, v); if (q.length !== 10) be.push(l.id + '題數' + q.length); q.forEach(z => { if ((z.t === 'pick' && (z.opts.filter(o => o.ok).length !== 1 || z.opts.length < 3 || new Set(z.opts.map(o => o.h)).size !== z.opts.length)) || (z.t === 'order' && (z.ans.some(a => a.some(w => !z.tiles.includes(w))) || ((id === 'th' || id === 'tw') && z.tiles.some(w => !z.lab[w]))))) be.push(l.id + ':' + z.sid); }); } }); }); });
            { const TR = G.ROOMS.tw.TREE, AU = window.PuppyTwAudio || {}; Object.entries(TR).forEach(([k, t]) => { const ns = new Set(), c = {}; t.n.forEach(n => { c[n[0]] = (c[n[0]] || 0) + 1; ns.add(n[0] + (c[n[0]] > 1 ? '#' + c[n[0]] : '')); if (!AU[n[0]]) be.push('家族圖' + k + n[0]); }); t.c.concat(t.p.map(p => p[0].split('+').concat(p.slice(1)))).flat().forEach(x => { if (!ns.has(x)) be.push('家族圖' + k + '線' + x); }); }); G.ROOMS.tw.LINE.forEach(x => { if (!AU[x[1]]) be.push('時間表' + x[1]); }); }
            goTab('lang'); document.querySelector('#tab-english [data-room="th"]').click(); const hall = document.querySelectorAll('#tab-english [data-l]').length === 9;
            ok(hall && !be.length, '外語教室：閩南語每個詞都有錄音；日、韓、越、泰、閩南語每關 10 題都只有一個正確答案；泰語字卡都有諧音' + (be.length ? '（' + [...new Set(be)].slice(0, 6).join('、') + '）' : ''));
          }
          if (G.ROOMS.tw) {   // v3.184.1：閩南語教室在綜合教室；和外語教室的畫面互不影響；獎勵不算外語
            const A = window.PuppyArt, q = s => document.querySelector(s), w = state.lang; state.lang = {}; goTab('lang'); q('#tab-english [data-room="th"]').click(); q('#tab-english [data-q]').click(); const a0 = G.isPlaying();
            switchTab('art'); A.home(); q('#tab-art [data-art="tw"]').click(); G._t.hall(); const a1 = document.querySelectorAll('#tab-art [data-l]').length === 25 && /綜合教室/.test(q('#tab-art [data-home]').textContent); q('#tab-art [data-q]').click(); const a2 = G.isPlaying('art') && G.isPlaying() && busyNow();
            switchTab('english'); const a3 = !!q('#tab-english [data-quit]'); q('#tab-english [data-quit]').click(); const a4 = document.querySelectorAll('#tab-english [data-l]').length === 9 && G.isPlaying('art'); switchTab('art'); q('#tab-art [data-quit]').click(); q('#tab-art [data-home]').click(); const a5 = A.view() === 'home' && !G.isPlaying('art');
            state.history[td] = {}; const f = langFinish({ room: 'tw', roomName: '閩南語教室', key: 'tw:zz', name: '測試', gr: 5, perfect: true, isNew: true }), a6 = f.stars === 3 && state.history[td].taigi === 1 && !state.history[td].english && !state.history[td].lang; state.lang = w;
            ok(a0 && a1 && a2 && a3 && a4 && a5 && a6, '閩南語教室在綜合教室：打得開、回得去，和外語教室互不影響，獎勵不算外語' + [a0, a1, a2, a3, a4, a5, a6].map(x => +!!x).join(''));
            const bk2 = JSON.stringify([state.claw, state.curl, state.login]), CW = window.PuppyClaw, CU = window.PuppyCurl, GI = window.PuppyGift, w2 = state.lang; state.claw = {}; state.curl = {}; const gi = GI.extra(); state.lang = {}; switchTab('art'); A.home(); q('#tab-art [data-art="tw"]').click(); const o = G._t.rec('tw'), F = G.ROOMS.tw.lessons.filter(l => l.st === 1);
            F.forEach(l => { o.done[l.id + 'a'] = o.done[l.id + 'b'] = 1; }); delete o.done[F[6].id + 'b']; G._t.hall(); const p1 = F.length === 7 && !o.fam && !CW.teacherLeft() && /已經完成 6／7 課/.test(q('#tab-art').textContent); o.done[F[6].id + 'b'] = 1; G._t.hall(); G._t.hall();
            const p2 = o.fam > 20260000 && CW.teacherLeft() === 10 && CW.roundsLeft() === 1, p3 = CU.tickets().length === 1 && state.curl.t[td] === undefined, p4 = GI.extra() === gi + 3, src = CW._t.use(); CW._t.win(['star', 's', 1], src); const p5 = src.endsWith('@f') && CW.teacherLeft() === 0; A.home();
            state.lang = w2; [state.claw, state.curl, state.login] = JSON.parse(bk2).map(x => x || undefined); ok(p1 && p2 && p3 && p4 && p5, '閩南語「我的家族」7 課都完成：送夾娃娃機最多 10 次（夾到就停）、冰壺 1 次、禮物盒 3 次，只送一次' + [p1, p2, p3, p4, p5].map(x => +!!x).join(''));
          }
          if (window.PuppyParkNum) {   // v3.183.0：體驗版「音樂時間」（只檢查資料；玩法在 park.html）
            const M = window.PuppyParkNum({ S: () => ({}), app: null, pick: a => a[0], shuf: a => a }).T, be = [], BAR = { elise: 1.5, elise2: 1.5, bday: 3, surp: 2 };
            M.SONGS.forEach(s => { try { const L = M.parse(s[4]), F = L.flat().filter(x => x.d), lo = Math.min(...F.map(x => x.m)) >= 60 ? 60 : 55, K = M.W12(lo); if (F.some(x => x.m < lo || x.m > K[11])) be.push(s[2] + '超出琴鍵'); L.slice(1, -1).forEach((b, i) => { if (Math.abs(b.reduce((a, x) => a + x.b, 0) - (BAR[s[0]] || 4)) > 1e-6) be.push(s[2] + '第' + (i + 2) + '小節'); }); } catch (e) { be.push(s[2] + e.message); } });
            const Q = window.PuppyParkNum({ S: () => ({}), app: null, pick: a => a[Math.floor(Math.random() * a.length)], shuf: a => a.slice() }).T; for (let lv = 0; lv < 7; lv++) for (let k = 0; k < 200; k++) { const q = Q.ask(lv), h = Q.hops(q.a, q.b); if (q.b - q.a !== q.k || q.k <= 0 || q.b >= 1440 || new Set(q.ops).size !== 3 || !q.ops.includes(q.k) || q.ops.some(x => x <= 0) || h.reduce((a, x) => a + x[1] - x[0], 0) !== q.k || h[0][0] !== q.a || h[h.length - 1][1] !== q.b || (lv < 4 && lv > 0 && Math.floor(q.a / 60) !== Math.floor((q.b - 1) / 60))) be.push('時間題 ' + lv + ':' + q.a + '+' + q.k); }
            ok(!be.length && M.SONGS.length === 12, '音樂時間：12 首簡譜每小節拍數都對、都在琴鍵上；時間題都算得對' + (be.length ? '（' + [...new Set(be)].slice(0, 5).join('、') + '）' : ''));
          }
          if (window.PuppyParkKr) {   // v3.178.0：體驗版的韓語樂園（只檢查資料；玩法在 park.html）
            const KR = window.PuppyParkKr({}), Z = KR.T, bk2 = [], has = (L, w) => L.some(x => x[1] === w);
            Object.entries(Z.PL).forEach(([p, x]) => { const L = Z.W[p]; if (!L || L.length < 5 || L.some(w => w.length !== 3 || w.some(v => !v)) || new Set(L.map(w => w[1])).size !== L.length || new Set(L.map(w => w[0])).size !== L.length) bk2.push(p); x[4].split(' ').forEach(g => { if (!Z.G[g] || !Z.GN[g]) bk2.push(p + g); }); });
            Object.entries(Z.SC).forEach(([p, L]) => L.forEach(s => { if (!has(Z.W[p], s[3])) bk2.push(s[3]); })); Z.DR.forEach(d => { if (!has(Z.W.wear, d[0])) bk2.push(d[0]); }); Z.SND.forEach(d => { if (!has(Z.W.ani, d[0])) bk2.push(d[0]); });
            // v3.181.0：中文帶路、魔法小狗
            const zq = (p, lv, l, k) => { Z.setR({ p, lv, w: Z.W[p] }); const r = Z.easy(l, k).map(x => x.join('')).join('|'); Z.setR(null); return r; }, mz = Z.miss.length;
            const ez1 = zq('food', 0, [['사과 어디 있어요?', 1]]), ez2 = zq('food', 2, [['사과 어디 있어요?', 1]]), ez3 = zq('body', 0, [['배!', 1]], true), ez4 = zq('ride', 0, [['배!', 1]], true);
            Object.keys(Z.PL).forEach(p => Z.W[p].forEach(w => [w[1] + ' 어디 있어요?', w[1] + ' 주세요!', w[1] + ' 타세요!', Z.ye(w[1]) + '.', Z.eul(w[1]) + ' 찾아요!', '여기 있어요! ' + w[1] + '!'].forEach(t => zq(p, 0, [[t, 1]]))));
            ok(ez1 === '蘋果0|사과1|在哪裡？0' && ez2 === '사과1|在哪裡？0' && ez3 === '肚子0|배1' && ez4 === '船0|배1' && Z.miss.length === mz && Z.MG.length === 16 && new Set(Z.MG.map(m => m[2])).size === 16, '韓語樂園：中文帶路，每一種句子都有中文，韓語只留要教的詞；16 個魔法（' + [ez1, ez2, ez3, ez4, Z.miss.slice(0, 3)] + '）');
            ok(!bk2.length && Z.ye('곰') === '곰이에요' && Z.ye('토끼') === '토끼예요' && Z.eul('밥') === '밥을' && Z.eul('우유') === '우유를' && new Set(Z.GF.map(g => g[1])).size === Z.GF.length, '韓語樂園：' + Object.keys(Z.PL).length + ' 個地方、' + KR.count + ' 個詞、' + Object.keys(Z.GN).length + ' 種遊戲都對得起來，助詞會跟著字變' + (bk2.length ? '（' + bk2.join('、') + '）' : ''));
          }
        } catch (e) { ok(false, '外語教室檢查出錯：' + e.message); }
        const o = JSON.parse(bk); o.tstamp = state.tstamp; o.tstamp2 = state.tstamp2; Object.keys(state).forEach(k => { delete state[k]; }); Object.assign(state, o); currentQuiz = q0; G.setView('words'); closeModal(); switchTab(t0);
      }
        if (window.PuppyArt && window.PuppyArtRooms.music) {   // v3.174.0：🎪 綜合教室、音樂創作
          const A = window.PuppyArt, R = window.PuppyArtRooms.music, M = window.PuppyMusic, T = R._t, kM = JSON.stringify(state.music || null), t0 = activeTab;
          try {
            delete state.music; switchTab('art'); A.home(); const c1 = document.querySelectorAll('#tab-art [data-art]').length === A.CARDS.length && !!document.querySelector('.nav-tab[data-tab="art"]');
            document.querySelector('#tab-art [data-art="music"]').click(); const c2 = !!document.querySelector('#tab-art .mu-paper svg');
            const bad = window.PuppySongs.L.filter(s => { const S = T.fromSong(s), cap = M.capOf(s.ts), n = s.x.split('//')[0].split('|').length; return S.parts.some((p, i) => p.some((b, j) => b.length !== s.x.split('//')[i].split('|')[j].replace(/^<[^>]*>/, '').trim().split(/\s+/).length || (j && j < n - 1 && Math.abs(M.sum(b, cap) - cap) > 1e-6))); }).map(s => s.n);
            ok(c1 && c2 && !bad.length && window.PuppySongs.L.length >= 50, '綜合教室：大廳、音樂創作打得開，範例歌曲每一小節的拍數都對' + (bad.length ? '（' + bad.join('、') + '）' : ''));
            T.set(M.blank(8)); T.tool({ g: 'note', v: 'q' }); [-2, 2, 4, 7].forEach((p, i) => T.put(0, 0, i, p)); const x1 = M.text(T.S()).split('|')[0], full = T.put(0, 0, 0, 0) === false; T.tool({ g: 'acc', v: '^' }); T.mark({ pt: 0, bar: 0, i: 1 }); const x2 = M.text(T.S()).split('|')[0]; T.undo(); const x3 = M.text(T.S()).split('|')[0];
            const J = JSON.parse(JSON.stringify(M.toSprite(T.fromSong(window.PuppySongs.L.find(s => s.id === 'elise'))).data)); delete J.puppy_study; const mid = S => M.timeline(S).ev.filter(e => e.midi).map(e => e.midi).join(), same = mid(M.fromSprite(J)) === mid(T.fromSong(window.PuppySongs.L.find(s => s.id === 'elise')));
            ok(x1 === "c g b e'" && full && x2 === "c ^g b e'" && x3 === x1 && same, '音樂創作：放音符、滿拍擋住、升記號、上一步；電腦版汪汪小精靈的編曲檔打開後每個音都一樣');
            T.save(); const id = T.mine()[0], mg = window.PuppyMerge.merge({ music: { songs: { a: { u: 5, x: 1 }, b: { u: 1, d: '舊' } } } }, { music: { songs: { a: { u: 3, d: 'z' }, b: { u: 2, d: '新' } } } }).music.songs;
            ok(!!id && M.unpack(state.music.songs[id].d).parts[0][0].length === 4 && mg.a.x === 1 && mg.b.d === '新' && M.order(M.fix({ x: '<rs>c1|<e1,re>d1|<e2>e1' })).join() === '0,1,0,2', '音樂創作：作品跟著學生存，雲端合併用比較晚的那一份；反覆記號會照順序走');
            ['perc', 'str'].forEach(id => {   // v3.175.0：🎭 打擊樂教室、弦樂教室
              const Z = window.PuppyArtRooms[id], Q = Z._t; A.home(); document.querySelector('#tab-art [data-art="' + id + '"]').click(); const n0 = Q.stage().length, bad2 = [];
              window.PuppySongs.L.filter((s, i) => s.g !== 'ex' && i % 6 === 0).forEach(s => { const S = T.fromSong(s), TL = M.timeline(S), H = window.PuppyBand.harmony(S, TL); Q.cfg.list.forEach(I => (I.roles || [I.role]).forEach(r => { const e = window.PuppyBand.score(I, r, { S, TL, H, spb: 60 / S.bpm }); if (e.some(z => z.t < -0.01 || z.t > TL.total || (I.lo ? z.midi < I.lo - 1 || z.midi > I.hi + 11 : z.v >= (I.nv || 1))) || (!e.length && r !== 'col')) bad2.push(s.n + I.n + r); })); });
              const info = Q.cfg.list.every(I => I.info.length === 3 && I.info.every(x => x.length > 6) && window.PuppyBand.LABS[I.lab] && Q.cfg.fams.some(f => f[0] === I.fam)), pre = Q.cfg.presets.every(p => p.a.every(a => Q.IN[a[0]] && (!a[3] || (Q.IN[a[0]].roles || []).includes(a[3]))));
              Q.preset({ a: [] }); const s1 = Q.add(Q.cfg.list[0].id, 0.3, 0.4); Q.keep(); const sv = JSON.parse(state.music.st[id].d);
              ok(n0 >= 4 && !bad2.length && info && pre && !!s1 && sv[4].length === 1 && sv[4][0][1] === 30 && document.querySelectorAll('#tab-art .sg-k').length > 4, (id === 'perc' ? '打擊樂教室' : '弦樂教室') + '：' + Q.cfg.list.length + ' 種樂器都有介紹和小實驗，每首歌每種角色都排得出譜，舞台會記住' + (bad2.length ? '（' + bad2.slice(0, 3).join('、') + '）' : ''));
            });
            {   // v3.176.0：🎓 樂理小教室
              const H = window.PuppyArtRooms.theory._t, badQ = [], td = todayStr(), bk = JSON.stringify(state); H.L.forEach(l => { for (let k = 0; k < 6; k++) { const a = l.q(); if (a.length !== 8) badQ.push(l.n + '題數'); a.forEach(q => { if (!q.q || !q.why || (q.t === 'pick' && (q.opts.filter(o => o.ok).length !== 1 || q.opts.length < 2 || new Set(q.opts.map(o => o.h)).size !== q.opts.length)) || (q.t === 'place' && !Number.isInteger(q.p)) || (q.t === 'order' && q.items.length < 3)) badQ.push(l.n + '：' + q.q); }); } });
              A.home(); document.querySelector('#tab-art [data-art="theory"]').click(); const m1 = document.querySelectorAll('#tab-art [data-l]').length === H.L.length; state.history[td] = {}; H.start('staff'); H.run().right = 8; const s0 = state.stars || 0; H.finish(); const g1 = (state.stars || 0) - s0, th = state.music.th.staff;
              const j1 = H.judge([0, 1, 2, 2.5], [0.12, 1.1, 2.15, 2.6]).ok, j2 = H.judge([0, 1, 2, 2.5], [0, 1.4, 2, 2.5]).ok, j3 = H.judge([0, 1], [0]).ok; const o = JSON.parse(bk); Object.keys(state).forEach(k => { delete state[k]; }); Object.assign(state, o);
              ok(m1 && !badQ.length && H.L.length >= 30 && th === 3 && g1 === 3 && j1 && !j2 && !j3, '樂理小教室：' + H.L.length + ' 課，每課 8 題都只有一個正確答案；過關給星星；拍節奏整體慢一點不算錯、拍不準才算錯' + (badQ.length ? '（' + [...new Set(badQ)].slice(0, 3).join('、') + '）' : ''));
            }
          } catch (e) { ok(false, '綜合教室檢查出錯：' + e.message); }
          T.tool({ g: 'note', v: 'q' }); A.home(); const k = JSON.parse(kM); if (k) state.music = k; else delete state.music; switchTab(t0);
        }
        if (window.PuppyVisit && window.PuppyVisit._t.fairPals) {   // v3.166.0：🎡 來去遊樂場
          const V = window.PuppyVisit, kF = JSON.stringify(state.fair || null), W0 = { pid: 'dog:威爾斯柯基' }, B0 = { pid: 'c3d:書帽小子.json' };
          delete state.fair; const a = V._t.fairPals(B0), b = V._t.fairPals(W0);
          V._t.metPal({ pid: 'c3d:QQ龍.json', variant: '', outfits: {}, wear: { head: 'none', face: 'none', neck: 'none' }, skin: '' }); const g = V._t.fairPals(B0);
          state.fair.pals[0].d = '20200101'; const old = V._t.fairPals(B0);
          ok(a[0].name === '汪汪' && a[0].look.pid === W0.pid && b[0].name === '汪汪' && b[0].look.pid !== W0.pid && g.some(q => q.name.startsWith('同學的') && q.look.guest) && !old.some(q => q.look.guest), '來去遊樂場：一定有汪汪作伴，今天來作客過的同學寵物也可以約，隔天就不在名單上');
          { // v3.169.0：遊樂場和作客分開：第一個按鈕、登入就能玩、代碼分得清楚、時間算在益智時間裡
            const C = V._t.site().codec, T = window.PuppyPlaytime, x0 = state.xp_total, kp = JSON.stringify(state.playtime || null), L = V._t.site().look();
            T._t.setGuest(false); state.xp_total = 0; switchTab('today'); switchTab('puzzle'); window.PuppyPuzzle.show(); const b = document.querySelector('#tab-puzzle .pz-hub > :first-child'), openOk = b && b.dataset.fair && b.classList.contains('pz-fair') && !V.fairLocked(); T._t.setGuest(true); const g2 = V.fairLocked(); T._t.setGuest(false);
            const f = C.read(C.go('00', L, { vid: 'zzzzzz', sec: 60, mask: 0, fair: true })), v = C.read(C.go('01', L, { vid: 'zzzzzz', sec: 60, mask: 0 })), I = V._t.fairInvite, mine = I.take(C.read(C.go('00', L, { vid: V._t.site().store.vid(), sec: 60, mask: 0, fair: true }))), ok1 = I.take(f), no1 = I.take(v);
            ok(openOk && /13 種設施/.test(b.textContent) && /同步碼/.test(g2) && f.kind === 'fair' && v.kind === 'go' && ok1.pal && ok1.pal.look.pid === L.pid && ok1.pal.look.guest && /自己/.test(mine.err) && /寵物作客/.test(no1.err), '汪汪遊樂場：益智挑戰第一個按鈕，登入就能玩；遊樂場和作客的代碼分得清楚，不能輸入自己的');
            state.playtime = { days: {} }; const t0 = T.info(); T.spend(30); const a1 = T.info().left; T.spend(99999); const a2 = T.info(); T.earn('test:fair', '', { gr: 5 }); const a3 = T.info().left;
            ok(t0.left - a1 === 30 && a2.left === 0 && a2.used === a2.total && a3 === 120, '汪汪遊樂場：玩多久扣多久，超過的不扣，之後學習賺的時間都還在 ' + [t0.left, a1, a2.left, a3]);
            state.xp_total = x0; if (kp === 'null') delete state.playtime; else state.playtime = JSON.parse(kp); T.refresh();
          }
          if (kF === 'null') delete state.fair; else state.fair = JSON.parse(kF);
        }
        if (window.PuppyVisit && window.PuppyVisit._t.site()) { // v3.119.0：🐾 寵物作客
          const V = window.PuppyVisit, site = V._t.site(), C = site.codec, keepV = JSON.stringify(state.visit || null), x0 = state.xp_total, T = window.PuppyPlaytime, L0 = JSON.stringify(state.daylog || null), stars0 = state.stars, se0 = state.totals.stars_earned, lg0 = JSON.stringify(state.cloud_ledger || null);
          try {
            T._t.setGuest(false); switchTab('today'); switchTab('puzzle');
            const first = () => { state.stars += 0; window.PuppyPuzzle.show(); return document.querySelector('#tab-puzzle .pz-hub > :nth-child(2)'); };
            state.xp_total = 200; const no = first(); no.click(); const shut = !V.isOpen();
            state.xp_total = 201; const yes = first(); yes.click(); const opened = V.isOpen(); V.close();
            T._t.setGuest(true); const g = V.locked(); T._t.setGuest(false);
            ok(no.dataset.visit && no.classList.contains('pz-hub-lock') && /再賺 1 經驗值/.test(no.textContent) && shut && yes.classList.contains('pz-visit') && opened && /同步碼/.test(g),
              '寵物作客：益智挑戰第二個按鈕，經驗值超過 200 才亮、才打得開，沒登入要先輸入同步碼');
            const all = V.skills({ eng: 99, hw: 99, math: 99, lab: 9, type: 99, days: 99, streak: 99, paint: 99, figs: 99, xp: 9999, ch: Array(9).fill([5, 5]) }), few = V.skills({});
            const real = V.skills(site.stats());
            ok(all.every(a => a.ok) && all.length === 28 && V.ACTS[27].c === 'v' && all.filter(a => a.kind === 'scr').length === 9 && all.filter(a => a.kind === 'idea').length === 10 && few.filter(a => a.ok).length === 9 && Object.values(V.TALK).every(L => L.length >= 12 && L.every(q => q.slice(-3).every(x => x && x.length <= 27))) && V.staySec(few) === 60 && V.staySec(all) === 180 && real.length === 28 && real.filter(a => a.kind === 'scr').every(a => a.need > 1),
              '寵物作客：一開始 9 種（有 3 種是聊天）、Scratch 9 章多 9 種、創意 10 種，時間 1 分鐘到 3 分鐘');
            {   // v3.120.0：🏠 我的家
              const HM = window.PuppyHome, keep = ['gacha', 'totals', 'claw', 'streak'].map(k => [k, state[k]]), closet = state.pets.closet, base = site.home();
              const fake = k => Object.assign(HM.demo(base, k), k ? { pals: base.allPals } : { pals: [] });
              const zero = fake(0), fullH = fake(1), x = document.createElement('canvas').getContext('2d'); let live = null, err = '';
              try {
                [zero, fullH].forEach(d => HM.draw(x, d));
                state.gacha = { figs: { a1: 2, a2: 0 } }; state.pets.closet = { party_hat: '2026-01-02', map_clover: '2026-01-03' }; state.claw = { n: 3 }; state.streak = { n: 1, best: 8 };
                state.totals = Object.assign({}, state.totals, { eng_lessons: 7, math_runs: 2, hw_done: 1, teacher_stamps: 2 });
                live = Object.fromEntries(HM.list(site.home()).map(q => [q.id, q.n])); live.top = site.home().wear[0][1];
              } catch (e) { err = e.message; } finally { keep.forEach(([k, v]) => { if (v === undefined) delete state[k]; else state[k] = v; }); state.pets.closet = closet; }
              const tours = [0, 1, 2, 3, 4, 5].flatMap(n => HM.tour(fullH, n));
              ok(!err && HM.rate(zero) === 0 && HM.level(zero) === '剛搬來的家' && HM.rate(fullH) === 1 && HM.level(fullH) === '夢想中的家' && live.figs === 1 && live.wear === 2 && live.top === '幸運草髮夾' && live.dolls === 3 && live.streak === 8 && live.stamps === 2 && live.books === 10,
                '寵物作客的家：空的、全滿都畫得出來，擺的東西和學生的紀錄一樣 ' + err);
              ok(!HM.tour(zero, 1).length && new Set(tours.map(q => q.id)).size === HM.ITEMS.length && tours.every(q => q.say.every(z => z.split('|').every(r => r.length <= 14))) && HM.ITEMS.every(q => HM.hit(q.at[0] + q.at[2] / 2, q.at[1] + q.at[3] / 2) === q.id && HM.card(zero, q.id).how) && !site.home().pals.includes('standee'),
                '寵物作客的家：每一樣都參觀得到、點得到，有學生照片的立牌不會掛在牆上');
            }
            {   // v3.121.0：👑 超級 VIP＝老師展示：沒登入、經驗值 0 也能用，什麼都有，但不寫進紀錄
              const keepVip = state.vip, HM = window.PuppyHome, full0 = state.pets.fullness;
              try {
                state.xp_total = 0; state.vip = { on: false }; T._t.setGuest(true); const shut2 = V.locked();
                state.vip = { on: true }; const free2 = V.locked(), before = JSON.stringify([state.gacha || null, state.claw || null, state.pets.closet, state.pets.current, state.pets.wear, state.totals, state.stars]);
                V.open(); const a = V._t.app(), n0 = site.store.list().filter(q => q.ok).length, rate = HM.rate(site.home()); let steps = 0;
                ['d:pet', 'd:wear', 'd:home', 'd:home', 'd:party'].forEach(k => a.click(k));
                const came = !!a.party; while (a.party && steps++ < 7000) a.tick(1 / 30);
                const after = JSON.stringify([state.gacha || null, state.claw || null, state.pets.closet, state.pets.current, state.pets.wear, state.totals, state.stars]);
                ok(!!shut2 && !free2 && V.isOpen() && n0 === V.ACTS.length && rate === 1 && came && !a.party && a.mode === 'home' && site.store.outLeft() === V.K.DAY_SEC && before === after,
                  '超級 VIP：直接能玩寵物作客、互動和收藏全滿、可以示範，紀錄和星星都沒有變');
                V.close(); T._t.setGuest(false); state.pets.fullness = 100; const s1 = state.stars; ok(useItem('bowl') && state.stars === s1, '超級 VIP：道具免費，吃飽了也能示範');
              } finally { V.close(); T._t.setGuest(false); state.pets.fullness = full0; if (keepVip === undefined) delete state.vip; else state.vip = keepVip; }
            }
            const box = {}, st = V.makeStore(Object.assign({}, site, { getState: () => box, save: () => {}, addStars: () => {} }));
            const bad = Object.keys(site.list).filter(pid => {
              const p = Object.assign({}, site.look(), { pid, variant: site.list[pid].variants[0] || '', skin: 'dino' }), x = { vid: st.vid(), sec: 150, mask: V.maskOf(all), star: true, short: true };
              const a = C.read(C.go('0a', p, x)), code = C.goCode(p, x), b = C.readCode(code);
              return !/^\d{5}$/.test(code) || ![a, b].every(r => r && r.pet.pid === pid && r.sec === 150 && r.star && r.short) || a.mask !== x.mask;
            });
            let hit = 0; for (let k = 0; k < 1e5; k += 7) if (C.readCode(String(k).padStart(5, '0'))) hit++;
            ok(!bad.length && Object.keys(site.list).length === PETS.length && !C.read('PUPV4|G|<b>') && !C.readCode('1234') && hit / (1e5 / 7) < 0.03, `寵物作客：每一隻寵物的 QR Code 和 5 碼數字都讀得回來，亂打的 100 次有 ${Math.round(hit / (1e5 / 700))} 次剛好會過 ` + bad.join('、'));
            {   // v3.122.0：出門時不能餵、不能換夥伴，時間到自己回家，不用回家代碼
              state.visit = {}; state.xp_total = 9999; V.open(); const a = V._t.app(); a.click('send'); a.click('left'); V.close(); syncAway();
              const n = V.awayLeft(), cur = state.pets.current, s1 = state.stars, note = document.getElementById('petAway'), cv = document.getElementById('petCanvasWrap');
              const lock = !useItem('bowl') && !doTrick('paw') && usePet('dog:柴犬') === false && state.pets.current === cur && state.stars === s1 && document.body.classList.contains('pet-away') && cv.inert && !note.hidden && /去朋友家玩了/.test(note.textContent);
              V.open(); const out = V._t.app().mode; V.close();
              Object.assign(Object.values(state.visit.days)[0], { until: Date.now() - 1, luck: 1 }); syncAway();
              const back = !V.awayLeft() && !document.body.classList.contains('pet-away') && !cv.inert && !note.hidden && /帶回來的紀念品/.test(note.textContent); note.querySelector('[data-v=keep]').click(); V.open(); const home = V._t.app().mode; V.close();
              ok(n > 65 && n <= 70 && lock && out === 'away' && back && note.hidden && home === 'home', '寵物作客：出門時變灰不能動，過了作客時間加 10 秒自己回家');
            }
            {   // v3.124.0：作客時用滑鼠、手指和兩隻寵物互動
              state.visit = {}; state.xp_total = 9999; V.open();
              const a = V._t.app(), cv = a.st.cv, go = s => { for (let k = 0; k < s * 30; k++) a.tick(1 / 30); };
              const ev = (type, x, y) => { const q = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(type, { pointerId: 7, bubbles: true, clientX: q.left + x / 640 * q.width, clientY: q.top + y / 340 * q.height })); };
              a.welcome({ sec: 60, mask: 0, vid: 'zzzzzz', pet: Object.assign({}, site.look(), { pid: 'dog:柴犬', variant: '', guest: true }) }); go(7);
              const g = a.st.guest, x0 = g.fx ? g.fx.x : g.w.dog.x, y0 = g.fx ? g.fx.y - 60 : 246;
              ev('pointerdown', x0, y0); ev('pointermove', 300, 150); ev('pointermove', 260, 120); go(0.3); const up1 = !!g.held && g.w.dog.state === 'held' && a.party.free > 0 && !a.party.now;
              ev('pointerup', 260, 120); go(2.5); const down1 = !g.held && Math.abs(g.w.dog.x - 260) < 140;
              ev('pointerdown', 500, 315); ev('pointerup', 500, 315); go(2.5); const came = Math.abs(g.w.dog.x - 500) < 12; go(6); const again = !!a.party.now && a.party.free === 0;
              let k = 0; while (a.party && k++ < 90) go(1); const end = a.mode === 'home';
              a.typing(); a.click('k:1'); a.click('k:2'); const hid = [a, a.st, g].flatMap(o => Object.getOwnPropertyNames(o).filter(k => typeof Object.getPrototypeOf(o)[k] === 'function'));
              ok(a.typed === '12' && !hid.length, '寵物作客：客人離開後，不用關畫面就能再打代碼 ' + a.typed + hid); V.close();
              ok(up1 && down1 && came && again && end, '寵物作客：可以拖著客人走、點地板叫牠過去，停手後接著表演，時間到照樣回家 ' + [up1, down1, came, again, end]);
            }
            later.push(async () => {   // v3.125.0：5 碼和 QR 通用：有雲端就帶著全部內容，連不上就改用不連網的 5 碼
              const wait = () => new Promise(r => setTimeout(r, 0)), box = {}, S = st => { const f = { state: {} }; return V.makeStore({ getState: () => f.state, save() { }, addStars() { }, stats: () => st }); };
              const net = { put: async (c, k, d) => { const n = c.find(x => !box[x] || box[x][0] === k); box[n] = [k, d]; return { ok: true, code: n }; }, get: async c => (box[c] ? { ok: true, d: box[c][1] } : { ok: false, err: 'none' }) };
              const hat = Object.values(window.PuppyWear.BY_ID).find(r => r[3] === 'head')[0], me = Object.assign({}, site.look(), { wear: { head: hat, face: 'none', neck: 'none' } });
              const app = (st, n) => new V.App(document.createElement('div'), { codec: C, store: S(st), room: 'green', pet: me, nameOf: site.nameOf, net: n }), rich = { xp: 5000, eng: 10, hw: 20, ch: Array(9).fill([5, 5]) };
              const a = app(rich, net); a.click('send'); const c0 = a.code; for (let i = 0; i < 9; i++) await wait(); const c1 = a.code; a.click('s:90'); for (let i = 0; i < 9; i++) await wait();
              const b = app({ xp: 300 }, net); document.body.append(b.el); b.typing(); [...c1].forEach(x => b.key(x)); for (let i = 0; i < 9; i++) await wait();
              const g = b.st.guest, full = b.mode === 'party' && g.look.wear.head === hat && b.party.left > 85 && b.acts.length > 15; b.el.remove();
              const x = app(rich, { put: async () => { throw new Error('off'); }, get: async () => { throw new Error('off'); } }); x.click('send'); for (let i = 0; i < 9; i++) await wait();
              ok(!c0 && /^\d{5}$/.test(c1) && !C.readCode(c1) && a.code === c1 && full && !!C.readCode(x.code), '寵物作客：打 5 碼和掃 QR 一樣，帽子和才藝都跟著去；連不上雲端照樣有 5 碼 ' + [c1, a.code, full, x.code]);
            });
            {   // v3.123.0：紀念品：每天第一次回家才抽星星和代幣
              const seen = {}, keepC = JSON.stringify(state.claw || null), rnd = Math.random; let sum = 0, again = 0, giveN = 0;
              try {
                for (let k = 0; k < 400; k++) {
                  const S = {}, s2 = V.makeStore({ getState: () => S, save: () => {}, stats: () => ({}), vip: () => false, addStars: n => { sum += n; }, clawGive: () => { giveN++; return true; } });
                  for (let m = 0; m < 3; m++) { const d = s2.day(); d.trips['0' + m] = 1; d.last = '0' + m; d.until = Date.now() - 1; const g = s2.settle(); if (!m) seen[g.kind + g.n] = (seen[g.kind + g.n] || 0) + 1; else if (g.kind !== 'thing') again++; if (s2.settle()) again++; }
                }
                delete state.claw; const c1 = site.clawGive('2099-01-01@v'), c2 = site.clawGive('2099-01-01@v'), left = window.PuppyClaw.extraLeft();
                ok(Object.keys(seen).sort().join() === 'claw1,star1,star2,star3,thing0' && !again && giveN === seen.claw1 && sum === seen.star1 + seen.star2 * 2 + seen.star3 * 3 && c1 && !c2 && left === 1 && window.PuppyClaw._t.use() === 'tx|2099-01-01@v' && window.PuppyClaw.extraLeft() === 0,
                  '寵物作客：紀念品有小東西、1 到 3 顆星星、娃娃機代幣，星星和代幣一天只抽一次，代幣可以夾 1 次 ' + JSON.stringify(seen));
              } finally { Math.random = rnd; if (keepC === 'null') delete state.claw; else state.claw = JSON.parse(keepC); }
            }
            site.addStars(2, '測試'); const log = Object.values(state.daylog || {}).pop() || [], lastL = log[log.length - 1] || {};
            ok(state.stars === stars0 + 2 && lastL.p === '寵物作客／測試' && lastL.a === 2, '寵物作客：得到的星星有加上去，星星紀錄也寫得出來');
          } finally {
            V.close(); T._t.setGuest(null); state.xp_total = x0; state.stars = stars0; state.totals.stars_earned = se0;
            if (keepV === 'null') delete state.visit; else state.visit = JSON.parse(keepV);
            if (L0 === 'null') delete state.daylog; else state.daylog = JSON.parse(L0);
            if (lg0 === 'null') delete state.cloud_ledger; else state.cloud_ledger = JSON.parse(lg0);
            switchTab('today');
          }
        }
        PP._t.setView('hub');
        if (window.PuppyScratch && window.PuppyScratch.course) { // v3.118.0：🧩 Scratch 積木教室
          const SK = window.PuppyScratch, C = SK.course, T = C._t, cp = document.getElementById('tab-computer'), keepS = JSON.stringify(state.scr || {});
          switchTab('today'); switchTab('computer');
          const card = cp.querySelector('#pcCatScratch [data-go="scratch"]'); if (card) card.click();
          ok(!!card && cp.querySelectorAll('[data-sk]').length === SK.LESSONS.length && cp.querySelectorAll('[data-real]').length === SK.CHAPTERS.length && SK.CHAPTERS.length === 12 && SK.CHAPTERS.every((c, i) => c.n === i + 1 && SK.REAL[c.n]) && SK.LESSONS.length >= 77,
            `Scratch 積木教室：電腦教室有卡片，地圖有 ${SK.CHAPTERS.length} 章、${SK.LESSONS.length} 關`);
          const wrong = SK.LESSONS.filter(L => { try { return SK.judge(L, L.code()).ok || !SK.judge(L, L.sol()).ok; } catch (e) { return true; } }).map(L => L.id);
          ok(!wrong.length && new Set(SK.LESSONS.map(L => L.id)).size === SK.LESSONS.length, 'Scratch：每一關原本的程式都還沒過關、照參考答案改就過關 ' + wrong.join());
          state.scr = {}; const s0 = state.stars, x0 = state.xp_total;
          const r1 = T.reward('t1', '測試', false, false), r2 = T.reward('t1', '測試', false, false), r3 = T.reward('t2', '測試', false, true), r4 = T.reward('t2', '測試', false, false), r5 = T.reward('t3', '測試', true, false);
          ok(r1.xp === 4 && r1.stars === 2 && !r2.xp && !r2.stars && r3.xp === 2 && !r3.stars && r4.stars === 2 && r5.xp === 8 && r5.stars === 4 && state.stars === s0 + 8 && state.xp_total === x0 + 18,
            'Scratch 獎勵：第一次 +4 經驗值 +2⭐、章末專題 +8 +4⭐、跳過沒有星星但回來完成就有、同一天重玩不重複給');
          T.start('s1a'); const inside = C.inLesson() && !!cp.querySelector('#skWs') && !!cp.querySelector('#skCv'), stay = PP.home() === false && C.inLesson();
          ok(inside && stay, 'Scratch：關卡打得開，做到一半按「電腦教室」不會被打斷');
          C.leave();
          const pj = { targets: [{ isStage: false, name: '汪汪', variables: {}, lists: {}, blocks: {
            a: { opcode: 'event_whenflagclicked', next: 'b', parent: null, inputs: {}, fields: {}, topLevel: true },
            b: { opcode: 'motion_movesteps', next: null, parent: 'a', inputs: {}, fields: {} },
            c: { opcode: 'motion_turnright', next: null, parent: null, inputs: {}, fields: {}, topLevel: true } } }] };
          const dg = T.digest(pj); let bad = false; try { T.digest({}); } catch (e) { bad = true; }
          ok(dg.n('motion_movesteps') === 1 && dg.n('motion_turnright') === 0 && bad && SK.CHAPTERS.map(c => c.n).every(k => T.station(k, T.digest({ targets: [] })).every(q => !q[1])),
            'Scratch 作品檢查站：只算接在帽子積木下面的積木，散在旁邊的不算，空的作品不會通過');
          { // v3.129.0：第 10～12 章：圖像效果、換背景叫醒角色、圖層、等音效播完；自由創作換圖；寵物作客的 9 種才藝只看第 1～9 章
            const b = SK.b, FL = b('event_whenflagclicked'), LL = { back: 'grass', actors: [{ id: 'p', name: '甲', art: 'dog' }, { id: 'q', name: '乙', art: 'owl' }] };
            const w = SK.sim(LL, { p: SK.prog([FL, b('looks_changeeffectby', 'GHOST', 60), b('looks_gotofrontback', 'front'), b('looks_switchbackdropto', 'night'), b('sound_playuntildone', '小樂曲'), b('looks_sayforsecs', '好', 1)]), q: SK.prog([b('event_whenbackdropswitchesto', 'night'), b('looks_switchcostumeto', '張眼')]) });
            const big = SK.LESSONS.find(l => l.id === 's12p'), d1 = SK.dress(big, { a1: [], a2: [], a3: [], a4: [], _set: { back: 'sea', arts: { a1: 'fish' } } });
            const st = {}; SK.LESSONS.filter(l => l.ch <= 9).forEach(l => { st[l.id] = 1; }); state.scr = { star: st };
            const skl = window.PuppyVisit ? window.PuppyVisit.skills({ ch: SK.CHAPTERS.map(c => { const l = SK.LESSONS.filter(x => x.ch === c.n); return [l.filter(x => st[x.id]).length, l.length]; }) }).filter(q => q.kind === 'scr') : [];
            ok(w.act('p').fg === 60 && w.actors[1].id === 'p' && w.back === 'night' && w.act('q').cos === 1 && w.said('p')[0].t >= 3.9 && d1.back === 'sea' && d1.actors[0].art === 'fish' && !d1.actors[0].hidden && d1.actors[1].hidden,
              'Scratch 第 10～12 章：幻影、圖層、換背景叫醒角色、音效播完才說話、自由創作可以換圖和背景');
            ok(skl.length === 9 && skl.every(q => q.ok), 'Scratch 加到 12 章，寵物作客的 9 種才藝還是看第 1～9 章，學完的不會不見');
          }
          state.scr = JSON.parse(keepS);
        } else ok(false, 'Scratch 積木教室：沒有載入');
        PP._t.setView('hub'); state = loadState();
      }
      // v3.43.0：📖 汪汪冒險故事
      if (window.PuppyStory) {
        state = loadState();
        const S = window.PuppyStory, ST = S._t, td = todayStr();
        state.history = {}; state.story = {};
        const GO = ['english', 'typing', 'math', 'puzzle', 'lab', 'checkin', 'mood', 'kit:pv', 'kit:ck', 'kit:fr'];
        ok(S.CHAPTERS.length >= 14 && S.CHAPTERS.every(c => c[0] && c[1].length >= 4 && c[2] && c[1].every(p => p[0] && p[1]) && (!c[3] || GO.includes(c[3].go))), '故事：14 章以上，每章至少 4 頁、有預告，練習按鈕都連到存在的功能');
        ok(ST.nextStatus() === 'learn' && ST.unlockNext() === 0 && ST.gotN() === 0, '故事：今天還沒學習，第 1 章打不開');
        state.history[td] = { xp: 5 };
        ok(ST.nextStatus() === 'ok' && window.PuppyStory.readyCount() === 1 && ST.unlockNext() === 1 && ST.gotN() === 1 && ST.nextStatus() === 'tomorrow' && ST.unlockNext() === 0, '故事：學習後打開第 1 章；一天只能開一章');
        state.story.got[1] = '2000-01-01';
        ok(ST.nextStatus() === 'ok' && ST.unlockNext() === 2 && ST.gotN() === 2, '故事：隔天學習後接著開第 2 章（漏掉的日子不累積）');
        ok(S.open(2) && S.isOpen() && !!document.querySelector('.sy-ov .sy-text'), '故事：可以打開已解鎖的章節');
        for (let i = 0; i < 10; i++) ST.next();
        ok(!!document.querySelector('.sy-ov [data-sy="try"]'), '故事：最後一頁有預告和「去練習」按鈕');
        S.close();
        ok(!S.isOpen() && S.open(3) === false, '故事：還沒解鎖的章節不能看');
        state = loadState();
      }
      // v3.44.0：🎁 連續登入禮物盒
      if (window.PuppyGift) {
        state = loadState();
        const G = window.PuppyGift, GT = G._t, td = todayStr();
        state.login = {}; state.history = {}; state.streak = { n: 0, last: '', best: 0, freeze: 0 };
        ok(GT.touch() === 1 && !G.due(), '禮物盒：第一天來，不出現');
        state.login.last = GT.todayStr(-1); state.login.n = 1;
        ok(GT.touch() === 2 && G.due(), '禮物盒：昨天來、今天又來（連續第 2 天）會出現');
        state.login.last = GT.todayStr(-3); state.login.n = 5; state.login.best = 5;
        ok(GT.touch() === 1 && !G.due() && state.login.best >= 5, '禮物盒：中間斷了，連續天數從 1 天重算（最佳紀錄留著）');
        state.login.last = GT.todayStr(-1); state.login.n = 3; state.login.box = '';
        GT.touch();
        ok(G.SLICES.length === 12 && G.SLICES.filter(x => x[4] !== 'star').length === 8 && G.SLICES.filter(x => x[4] === 'star').every(x => x[5] >= 1 && x[5] <= G.STAR_MAX) && Math.max(...G.SLICES.filter(x => x[4] === 'star').map(x => x[5])) === 5, '禮物盒轉盤：12 格，8 格狗狗道具、4 格星星（1～5 顆，最多 5 顆）');
        ok(G.GIFT_WEAR.every(id => window.PuppyWear.BY_ID[id] && window.PuppyWear.BY_ID[id][4] === 'gift') && G.SLICES.filter(x => x[4] === 'item').every(x => ITEMS[x[0]]), '禮物盒的限定裝飾都在衣櫃清單裡、免費道具都是真的道具');
        ok(window.PuppyWear.status('gift_bell', wearInfo())[0] === 'gift' && wearAction('gift_bell') === false, '還沒抽到的限定裝飾不能戴、不能用星星買');
        let seen = new Set(); for (let i = 0; i < 1200; i++) seen.add(GT.draw(i / 1200));
        ok(seen.size === 12 && GT.draw(0) === 0 && GT.draw(0.99999) === 11, '轉盤每一格都抽得到、機會一樣');
        const s0 = state.stars;
        const r1 = GT.grant(G.SLICES.findIndex(x => x[0] === 'star5'));
        ok(state.stars === s0 + 5 && !G.due() && state.login.box === td && r1.code === 'star5' && !(state.history[td] && state.history[td].xp) && state.streak.last !== td, '抽到 5 顆星：+5⭐（不算今天有學習），今天的禮物盒就領過了');
        ok(G.show() === false, '一天只能開一次禮物盒');
        state.login.box = '';
        GT.grant(G.SLICES.findIndex(x => x[0] === 'bone'));
        const st1 = state.stars, f0 = state.pets.fullness = 50;
        ok(G.inv('bone') === 2 && useItem('bone') === true && state.stars === st1 && G.inv('bone') === 1, '抽到潔牙骨×2：放進道具袋，餵的時候先用免費的、不扣星星');
        state.login.box = '';
        const r3 = GT.grant(0, 0);
        ok(state.pets.closet.gift_bone && state.pets.wear.head === 'gift_bone' && r3.code === 'wear:gift_bone' && window.PuppyWear.status('gift_bone', wearInfo())[0] === 'ok', '抽到限定裝飾：永久擁有、直接戴上');
        G.GIFT_WEAR.forEach(id => { state.pets.closet[id] = td; });
        state.login.box = ''; const s3 = state.stars;
        ok(GT.grant(0).code === 'wear_star' && state.stars === s3 + 3, '限定裝飾全部都有了：改送 3⭐');
        state.login.box = ''; state.login.last = td; state.login.n = 2;
        ok(G.show() === true && G.isOpen(), '連續第 2 天：禮物盒視窗會跳出來');
        GT.close();
        state = loadState();
      }
      // v3.45.1：🎁 同步後重新檢查、往回推連續天數、見面禮
      if (window.PuppyGift && window.PuppyGift.check) {
        state = loadState();
        const G = window.PuppyGift, GT = G._t, td = todayStr();
        const clean = () => { state.login = {}; state.history = {}; state.checkins = {}; state.streak = { n: 0, last: '', best: 0, freeze: 0 }; ['typing', 'playtime', 'mathkit', 'mathc'].forEach(k => { if (state[k] && state[k].days) state[k].days = {}; }); };
        clean();
        [1, 2, 3].forEach(i => { state.history[GT.todayStr(-i)] = { xp: 10 }; });
        G.check();
        ok(state.login.n === 4 && state.login.last === td && state.login.v === 2 && G.due(), '禮物盒：升級前已經連續學習 3 天 → 往回推，今天算連續第 4 天，禮物盒會出現');
        clean();
        state.history[GT.todayStr(-6)] = { xp: 5 };
        G.check();
        ok(state.login.n === 1 && state.login.first === td && G.due(), '禮物盒：以前用過、但沒有連續 → 第一次看到新功能送一次見面禮');
        GT.grant(G.SLICES.findIndex(x => x[0] === 'star1'));
        state.login.v = 2; G.check();
        ok(!G.due(), '見面禮只送一次');
        clean();
        G.check();
        ok(state.login.n === 1 && !state.login.first && !G.due(), '禮物盒：全新的學生沒有任何紀錄 → 第一天不出現');
        // 模擬「轉移碼／雲端／匯入」：整份 state 換成另一台的（昨天連續第 2 天），存檔後要馬上重新檢查
        const other = JSON.parse(JSON.stringify(state));
        other.login = { last: GT.todayStr(-1), n: 2, best: 2, box: GT.todayStr(-1), opens: 1, inv: {}, log: [], v: 2 };
        state = other;
        ok(!G.due(), '（換成另一台的資料，還沒存檔）');
        saveState();
        ok(state.login.last === td && state.login.n === 3 && G.due(), '禮物盒：用同步碼／雲端換成另一台的資料後，馬上重新算（連續第 3 天）並出現');
        state = loadState();
      }
      { // v3.105.0：主按鈕在最上方、縮小後不再自動全螢幕、學生頁面不用瀏覽器內建視窗
        const nv = document.querySelector('.bottom-nav'), up = document.body.classList.contains('nav-top');
        ok(nv.querySelectorAll('.nav-tab').length === 11 && !!nv.closest('.topbar') === up && up === window.matchMedia('(min-width: 1000px) and (orientation: landscape)').matches, '主按鈕：電腦和平板橫放在最上方，其他在下方，11 個都在');
        const f0 = PuppyShell.off; PuppyShell.off = true;
        ok(PuppyShell.auto() === false && PuppyShell.layer() === document.body, '學生自己縮小後，不再自動全螢幕');
        PuppyShell.off = f0;
        ok(PuppyShell.again() === false && /iPad[^]*你用的是這一種[^]*Android/.test((() => { const d = Object.getOwnPropertyDescriptor(navigator, 'userAgent'); try { Object.defineProperty(navigator, 'userAgent', { value: 'iPad', configurable: true }); return PuppyA2HS._t.cardHtml('student'); } finally { if (d) Object.defineProperty(navigator, 'userAgent', d); else delete navigator.userAgent; } })()), '電腦不會走 iPad 的「滑掉後放回去」；iPad 上「加到主畫面」有兩個按鈕，標出 iPad 是你用的這一種');
        ok(!/[^.\w](confirm|alert)\(/.test([wearAction, applyImportedData, bindParentCard, renderTransferTab].map(String).join('')) && typeof askReal === 'function' && typeof askReal.tell === 'function', '確認視窗畫在網頁裡（不會讓全螢幕跳掉）');
      }
      { // v3.135.0：🎓 學習等級和「我的資料」
        const M = window.PuppyMe, keep = JSON.stringify([state.xp_total, state.stars, state.pets.current, state.pets.bond]);
        ok([0, 49, 50, 149, 150, 300, 500, 2250].map(M.level).join() === '1,1,2,2,3,4,5,10' && Array.from({ length: 60 }, (_, i) => i + 1).every(n => M.level(M.need(n)) === n && (n < 2 || M.level(M.need(n) - 1) === n - 1)), '學習等級：門檻 50、150、300、500……，剛好到就升級');
        state.xp_total = 160; state.stars = 77; state.pets.current = 'dog:威爾斯柯基'; state.pets.bond = { 'dog:威爾斯柯基': 85, 'dog:哈士奇': 260 }; updateTopBar();
        const T = () => document.getElementById('topLevel').textContent, a = T(); state.stars = 0; state.pets.current = 'dog:哈士奇'; updateTopBar(); const b = T();
        state.stars = 77; state.pets.current = 'dog:威爾斯柯基'; updateTopBar();
        const bd = document.getElementById('modalBackdrop'), card = document.getElementById('modalCard');
        const seen = [...document.querySelectorAll('#btnMyLevel, .stats-pills .me-open'), document.querySelector('.stats-pills')].map(e => { closeModal(); e.click(); const y = bd.classList.contains('open') && !!card.querySelector('.me-lv'); return y; });
        const t = card.textContent.replace(/\s+/g, ''); document.getElementById('btnCloseModal').click(); const shut = !bd.classList.contains('open');
        ok(a === '3' && b === '3' && seen.length === 5 && seen.every(Boolean) && shut && /3級/.test(t) && /再140經驗值/.test(t) && /77顆/.test(t) && /Lv3/.test(t) && /還差41/.test(t), '我的資料：花星星、換寵物不會改變學習等級；左上角和右上角每個數字都打得開 ' + [a, b, seen, shut, t.slice(0, 120)].join());
        const k = JSON.parse(keep); state.xp_total = k[0]; state.stars = k[1]; state.pets.current = k[2]; state.pets.bond = k[3]; updateTopBar();
      }
      { // v3.136.0：🌳 外觀跟著努力成長
        const G = window.PuppyGrow, B = document.body, keep = JSON.stringify([state.xp_total, state.history, state.settings, activeTab]), msgs = [];
        const set = (xp, d) => { state.xp_total = xp; state.history = {}; for (let i = 0; i < d; i++) state.history[todayStr(-i)] = { xp: 5 }; updateTopBar(); };
        switchTab('today');
        [[0, 0, 'meadow', 'wood'], [499, 6, 'meadow', 'wood'], [500, 7, 'sea', 'silver'], [2250, 30, 'cloud', 'gold'], [9499, 60, 'cloud', 'gold'], [9500, 100, 'star', 'rainbow'], [99999, 400, 'star', 'rainbow']].forEach(c => {
          set(c[0], c[1]);
          if (B.dataset.gw !== c[2] || B.dataset.gwr !== c[3] || document.querySelectorAll('.gw-plate').length !== 1 || document.querySelectorAll('.gw-sky').length !== 1 || !document.querySelector('.gw-band b').textContent.includes('學習 ' + c[1] + ' 天')) msgs.push(c.join());
        });
        const L = G._t.STEPS.map(s => G._t.band(s[0], 'meadow').length), P = G._t.STEPS.slice(1).every(s => G._t.band(s[0] - 1, 'meadow') !== G._t.band(s[0], 'meadow') && G._t.side(s[0] - 1, true) !== G._t.side(s[0], true) && G._t.side(s[0] - 1, false) !== G._t.side(s[0], false));
        if (!P || L.some((x, i) => i && x <= L[i - 1])) msgs.push('森林每一階段都要不一樣 ' + L);
        switchTab('math'); if (getComputedStyle(document.querySelector('.gw-band')).display !== 'none') msgs.push('其他分頁不該有森林橫幅'); switchTab('today');
        window.PuppyMe.open(); document.querySelector('#modalCard [data-gwoff]').click();
        if (document.querySelector('.gw') || B.dataset.gw || !state.settings.plain) msgs.push('關不掉');
        document.querySelector('#modalCard [data-gwoff]').click();
        if (!document.querySelector('.gw-sky') || state.settings.plain) msgs.push('打不開');
        closeModal();
        const k = JSON.parse(keep); state.xp_total = k[0]; state.history = k[1]; state.settings = k[2]; updateTopBar(); switchTab(k[3]);
        ok(!msgs.length, '外觀成長：1、5、10、20 級換背景和外框，7 個天數各長大一次，可以關掉再打開' + (msgs.length ? '：' + msgs.join('；') : ''));
      }
      ok(/^v\d+\.\d+\.\d+$/.test(APP_VERSION) && /^\d{8}-\d+$/.test(APP_BUILD), '版本與建置編號格式正確：' + APP_VERSION + ' ' + APP_BUILD);
    } catch (e) {
      fails.push('發生例外：' + (e && e.message ? e.message : String(e)));
    }
    keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ } });
    document.body.dataset.appVersion = APP_VERSION + ' ' + APP_BUILD;
    later.reduce((p, f) => p.then(f), Promise.resolve()).catch(e => fails.push('發生例外：' + (e && e.message ? e.message : String(e)))).then(() => {
      document.body.dataset.appSelftest = fails.length ? 'FAIL:' + fails.join('｜') : 'PASS:' + n;
    });
  }
  // v3.114.0：立牌造型的圖要先載入好，測試才畫得出來（最多等 15 秒）
  if (/[?&]apptest=1/.test(location.search)) {
    const ST = window.PuppyStandee, t0 = Date.now();
    const go = () => {
      const wait = ST && ST.skins.filter(d => ST._t.loadArt(d.id).left > 0 || ST._t.loadRig(d.id).left > 0).length;
      if (wait && Date.now() - t0 < 15000) setTimeout(go, 50); else window.PuppyStroke._t.loadAll().then(() => (window.PuppyMath ? window.PuppyMath.loadSolid() : 0)).then(runAppSelfTest, runAppSelfTest);
    };
    go();
  }
})();
