// 《汪汪小精靈 學習小伙伴》詞庫過濾（v3.9.4）
// 詞庫是大考中心「高中英文參考詞彙表」，有些字不適合國小學生（老師 11-24 提出：例如 gay）。
// 這個檔案在 vocab_data.js 之後載入：把下面的字從詞庫拿掉（英語闖關、單字挑戰、打字練習都不會再出現），
// 並把幾個一般字裡不雅的中文解釋改掉。要再加字，直接加進 BLOCK 就好（小寫）。
(function () {
  'use strict';
  const BLOCK = [
    // 性、身體
    'gay', 'lesbian', 'homosexual', 'heterosexual', 'sex', 'sexy', 'sexual', 'naked', 'nude', 'seduce',
    'breast', 'virgin', 'pregnant', 'pregnancy', 'abortion', 'mistress',
    // 毒品、自殺、賭場
    'cocaine', 'heroin', 'suicide', 'casino',
    // 常被拿來罵人
    'ass', 'idiot'
  ];
  // 一般字，但中文解釋裡有不適合的意思：改成只留適合的
  const GLOSS = {
    goose: '鵝；雌鵝',
    stale: '不新鮮的；陳腐的',
    drug: '藥；藥品',
    maiden: '未婚的；少女；第一次的',
    hell: '地獄',
    go: '去；走；進行',
    game: '比賽；遊戲；玩耍',
    // v3.116.2：國小入門的字，原本的解釋寫錯、太冷門或會誤導（學生回報：world 是世界，地球是 earth）
    world: '世界', school: '學校', part: '部分；零件', home: '家；在家',
    party: '派對；聚會', guy: '傢伙；男生', stay: '停留；留下', son: '兒子',
    daughter: '女兒', mother: '母親；媽媽', father: '父親；爸爸', club: '社團；俱樂部',
    blue: '藍色的；藍色', dog: '狗', eat: '吃', hold: '握住；舉行',
    stop: '停止；阻止', please: '請；拜託；使高興', person: '人', type: '類型；打字',
    child: '孩子；小孩', born: '出生的；天生的', pick: '挑選；摘', past: '過去的；經過',
    first: '第一；首先', time: '時間；次數', easy: '容易的；簡單的', ground: '地面；土地',
    word: '字；單字', sorry: '抱歉的；難過的', video: '影片；影像', break: '打破；休息',
    meet: '遇見；見面', great: '很棒的；偉大的', send: '寄；傳送',
    // v3.116.3：補上漏掉的常用意思（學生回報：hard 還有「困難的」），太冷門的拿掉
    hard: '困難的；堅硬的', see: '看見；看', look: '看；看起來', show: '展示；表演',
    call: '打電話；呼叫', find: '找到；發現', watch: '觀看；手錶', play: '玩；演奏',
    race: '賽跑；種族', cool: '涼爽的；酷的', hot: '熱的；辣的', matter: '事情；要緊',
    hand: '手', care: '照顧；關心', list: '清單；名單', program: '節目；程式',
    player: '選手；玩家', know: '知道；認識', key: '鑰匙；關鍵', follow: '跟隨；遵守',
    sound: '聲音；聽起來', sign: '標誌；簽名', poor: '貧窮的；可憐的', serious: '嚴重的；認真的',
    space: '空間；太空', lose: '失去；輸', learn: '學習；學會', cover: '覆蓋；封面',
    people: '人；人們', office: '辦公室', idea: '主意；想法', friend: '朋友',
    art: '藝術；美術', young: '年輕的', early: '早的', low: '低的',
    police: '警察',
    // v3.144.1：詞庫轉繁體時留下的錯字（學生回報：week 是「週」不是「周」）；weekday 原本寫「週日」會被當成星期天
    week: '星期；週', weekday: '平日；上班日', bell: '鈴；鐘', tie: '帶子；線；繫',
    chocolate: '巧克力；巧克力製的', loose: '寬鬆的；鬆的；發射', wrap: '包裝；捲；纏繞', hay: '乾草；製乾草；曬乾草',
    ginger: '薑；精力；薑黃色的', horn: '角；角質；角製的', ivory: '象牙；乳白色；象牙製的', porcelain: '瓷器；瓷；瓷製的',
    linen: '亞麻布；亞麻線；亞麻布製的', batch: '一次所烘的麵包；一次所製之量；成批', curl: '拳曲；鬈髮；弄捲', slipper: '拖鞋'
  };
  const V = window.VOCAB_CEEC;
  if (!V || !Array.isArray(V.words)) return;
  const bad = new Set(BLOCK);
  V.words = V.words.filter(w => !bad.has(String(w.s || w.w || '').toLowerCase()) && !bad.has(String(w.w || '').toLowerCase()));
  V.words.forEach(w => {
    const k = String(w.s || w.w || '').toLowerCase();
    if (GLOSS[k]) w.z = GLOSS[k];
  });
  window.PUPPY_VOCAB_BLOCK = BLOCK.slice();
})();
