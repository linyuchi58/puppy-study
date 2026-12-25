// 《汪汪小精靈 學習小伙伴》📚 國語教室：ㄅ 注音王國（v3.95.0）
// 📖 學一學 7 個：點讀板、筆順小畫家、拼音機、聲調滑梯、結合韻工廠、注音小書、我的弱點複習
// 🏆 闖關 21 關：聽音抓泡泡 ×3、首音配對、小火車排序、分類、翻翻樂、筆順 ×2、二拼、結合韻、三拼、聽聲調、聲調放哪裡、相似形、易混音、讀注音、抓錯、打地鼠、讀句子、大冒險
// 聲音是電腦語音（zh-TW），單一符號用「代表字」唸，所以每個符號都附教育部筆順網（真人發音）的連結；每一題聽力都有「聽不到？看提示」。
// 筆順照教育部《國字標準字體筆順學習網》（預設寫法），筆畫路線是自己描的。哪些音國語裡有，借用 zhuyin_data.js 的音節表。畫面框架在 lab_kit.js。
(function () {
  'use strict';
  const K = window.PuppyLabKit; if (!K) return;
  const { rint, shuffle, starsBy } = K;
  const MOE = 'https://stroke-order.learningweb.moe.edu.tw/dictView.jsp?ID=';

  // ── 37 個符號：[符號, 代表字, 嘴型小撇步, 例子 [圖, 詞, 注音, 要標出來的字(第幾個)] … ] ──
  const SY = [
    ['ㄅ', '玻', '嘴唇先閉緊，再輕輕打開。', ['🎒', '包', 'ㄅㄠ'], ['👨', '爸爸', 'ㄅㄚˋ ㄅㄚ˙']],
    ['ㄆ', '坡', '嘴唇閉緊再打開，噴出一口氣。手放嘴巴前面會感覺到風！', ['🍎', '蘋果', 'ㄆㄧㄥˊ ㄍㄨㄛˇ'], ['🍇', '葡萄', 'ㄆㄨˊ ㄊㄠˊ']],
    ['ㄇ', '摸', '嘴唇閉著，聲音從鼻子出來。', ['🐱', '貓', 'ㄇㄠ'], ['🐴', '馬', 'ㄇㄚˇ']],
    ['ㄈ', '佛', '上面的牙齒輕輕碰下嘴唇，把氣吹出來。', ['🍚', '飯', 'ㄈㄢˋ'], ['✈️', '飛機', 'ㄈㄟ ㄐㄧ']],
    ['ㄉ', '得', '舌尖頂住上面牙齒後面，再放開。', ['🥚', '蛋', 'ㄉㄢˋ'], ['🎂', '蛋糕', 'ㄉㄢˋ ㄍㄠ']],
    ['ㄊ', '特', '跟ㄉ一樣，但是要噴出一口氣。', ['🐰', '兔子', 'ㄊㄨˋ ㄗ˙'], ['🍬', '糖果', 'ㄊㄤˊ ㄍㄨㄛˇ']],
    ['ㄋ', '訥', '舌尖頂住上面，聲音從鼻子出來。', ['🐮', '牛', 'ㄋㄧㄡˊ'], ['🐦', '鳥', 'ㄋㄧㄠˇ']],
    ['ㄌ', '勒', '舌尖頂住上面，聲音從舌頭兩邊出來。', ['🦌', '鹿', 'ㄌㄨˋ'], ['🐯', '老虎', 'ㄌㄠˇ ㄏㄨˇ']],
    ['ㄍ', '哥', '舌頭後面抬高，再放開。', ['🐶', '狗', 'ㄍㄡˇ'], ['🥁', '鼓', 'ㄍㄨˇ']],
    ['ㄎ', '科', '跟ㄍ一樣，但是要噴出一口氣。', ['👖', '褲子', 'ㄎㄨˋ ㄗ˙'], ['☕', '咖啡', 'ㄎㄚ ㄈㄟ']],
    ['ㄏ', '喝', '像在哈氣，從喉嚨輕輕吹出來。', ['🌺', '花', 'ㄏㄨㄚ'], ['🐵', '猴子', 'ㄏㄡˊ ㄗ˙']],
    ['ㄐ', '雞', '舌面貼近上面，嘴角往兩邊拉。', ['🐔', '雞', 'ㄐㄧ'], ['✂️', '剪刀', 'ㄐㄧㄢˇ ㄉㄠ']],
    ['ㄑ', '七', '跟ㄐ一樣，但是要噴出一口氣。', ['🎈', '氣球', 'ㄑㄧˋ ㄑㄧㄡˊ'], ['💰', '錢', 'ㄑㄧㄢˊ']],
    ['ㄒ', '西', '嘴角往兩邊拉，把氣擠出來。', ['🍉', '西瓜', 'ㄒㄧ ㄍㄨㄚ'], ['🐘', '大象', 'ㄉㄚˋ ㄒㄧㄤˋ', 1]],
    ['ㄓ', '知', '舌尖往上翹起來（翹舌音）。', ['🐷', '豬', 'ㄓㄨ'], ['🕷️', '蜘蛛', 'ㄓ ㄓㄨ']],
    ['ㄔ', '吃', '舌尖翹起來，再噴一口氣。', ['🚗', '車子', 'ㄔㄜ ㄗ˙'], ['🐛', '毛蟲', 'ㄇㄠˊ ㄔㄨㄥˊ', 1]],
    ['ㄕ', '詩', '舌尖翹起來，把氣慢慢吹出來。', ['📖', '書', 'ㄕㄨ'], ['🦁', '獅子', 'ㄕ ㄗ˙']],
    ['ㄖ', '日', '舌尖翹起來，喉嚨要震動。', ['☀️', '日', 'ㄖˋ'], ['🥩', '牛肉', 'ㄋㄧㄡˊ ㄖㄡˋ', 1]],
    ['ㄗ', '資', '舌尖放平，靠近牙齒（不翹舌）。', ['👄', '嘴巴', 'ㄗㄨㄟˇ ㄅㄚ˙'], ['⚽', '足球', 'ㄗㄨˊ ㄑㄧㄡˊ']],
    ['ㄘ', '雌', '舌尖放平，再噴一口氣。', ['🌿', '草', 'ㄘㄠˇ'], ['🍓', '草莓', 'ㄘㄠˇ ㄇㄟˊ']],
    ['ㄙ', '思', '舌尖放平，像小蛇一樣把氣吹出來。', ['3️⃣', '三', 'ㄙㄢ'], ['🌲', '松樹', 'ㄙㄨㄥ ㄕㄨˋ']],
    ['ㄧ', '衣', '嘴角往兩邊拉，像在笑。', ['👕', '衣服', 'ㄧ ㄈㄨˊ'], ['🦷', '牙齒', 'ㄧㄚˊ ㄔˇ']],
    ['ㄨ', '烏', '嘴巴嘟成小圓圈。', ['5️⃣', '五', 'ㄨˇ'], ['🐢', '烏龜', 'ㄨ ㄍㄨㄟ']],
    ['ㄩ', '迂', '先唸ㄧ，舌頭不動，嘴巴嘟起來就是ㄩ。', ['🐟', '魚', 'ㄩˊ'], ['☂️', '雨傘', 'ㄩˇ ㄙㄢˇ']],
    ['ㄚ', '啊', '嘴巴張得大大的。', ['🍵', '茶', 'ㄔㄚˊ'], ['🐴', '馬', 'ㄇㄚˇ']],
    ['ㄛ', '喔', '嘴巴圓圓的。', ['🔥', '火', 'ㄏㄨㄛˇ'], ['👵', '外婆', 'ㄨㄞˋ ㄆㄛˊ', 1]],
    ['ㄜ', '鵝', '嘴巴半開，嘴角往兩邊。', ['🦆', '鵝', 'ㄜˊ'], ['🥤', '可樂', 'ㄎㄜˇ ㄌㄜˋ']],
    ['ㄝ', '欸', '嘴巴半開。它很少自己出現，常常跟ㄧ、ㄩ在一起。', ['🍃', '葉子', 'ㄧㄝˋ ㄗ˙'], ['👟', '鞋子', 'ㄒㄧㄝˊ ㄗ˙']],
    ['ㄞ', '哀', '從ㄚ滑到ㄧ，嘴巴由大變小。', ['❤️', '愛', 'ㄞˋ'], ['🌊', '海', 'ㄏㄞˇ']],
    ['ㄟ', '誒', '從ㄝ滑到ㄧ，嘴巴愈來愈扁。', ['🥤', '杯子', 'ㄅㄟ ㄗ˙'], ['🍓', '草莓', 'ㄘㄠˇ ㄇㄟˊ', 1]],
    ['ㄠ', '熬', '從ㄚ滑到ㄨ，嘴巴由大變圓。', ['🐱', '貓', 'ㄇㄠ'], ['🎩', '帽子', 'ㄇㄠˋ ㄗ˙']],
    ['ㄡ', '歐', '從ㄛ滑到ㄨ，嘴巴愈來愈小。', ['🐶', '狗', 'ㄍㄡˇ'], ['✋', '手', 'ㄕㄡˇ']],
    ['ㄢ', '安', '先唸ㄚ，最後舌尖頂上去，聲音跑到鼻子。', ['⛰️', '山', 'ㄕㄢ'], ['🍚', '飯', 'ㄈㄢˋ']],
    ['ㄣ', '恩', '先唸ㄜ，最後舌尖頂上去。嘴巴不要張太開。', ['🚪', '門', 'ㄇㄣˊ'], ['🌳', '森林', 'ㄙㄣ ㄌㄧㄣˊ']],
    ['ㄤ', '骯', '先唸ㄚ，最後舌頭往後縮，嘴巴張著。', ['🐑', '羊', 'ㄧㄤˊ'], ['🍬', '糖', 'ㄊㄤˊ']],
    ['ㄥ', '鞥', '先唸ㄜ，最後舌頭往後縮，嘴巴張著。', ['💡', '燈', 'ㄉㄥ'], ['🐝', '蜜蜂', 'ㄇㄧˋ ㄈㄥ', 1]],
    ['ㄦ', '兒', '唸ㄜ的時候把舌頭捲起來。', ['👂', '耳', 'ㄦˇ'], ['2️⃣', '二', 'ㄦˋ']]
  ].map((a, i) => ({ s: a[0], c: a[1], tip: a[2], k: i < 21 ? 'i' : i < 24 ? 'm' : 'f', w: a.slice(3).map(x => ({ p: x[0], w: x[1], z: x[2].split(' '), at: x[3] || 0 })), moe: 12549 + (i < 21 ? i : i < 24 ? 34 + i - 21 : 21 + i - 24) }));
  const BY = {}; SY.forEach(x => { BY[x.s] = x; });
  const I = SY.filter(x => x.k === 'i').map(x => x.s), M = ['ㄧ', 'ㄨ', 'ㄩ'], F = SY.filter(x => x.k === 'f').map(x => x.s);
  const KN = { i: ['聲符', '#d6336c', '站在最前面'], m: ['介符', '#2f9e44', '站在中間，也可以當前面或後面'], f: ['韻符', '#1c7ed6', '站在最後面'] };
  const TN = { '': '一聲', 'ˊ': '二聲', 'ˇ': '三聲', 'ˋ': '四聲', '˙': '輕聲' }, TS = ['', 'ˊ', 'ˇ', 'ˋ', '˙'];
  const col = s => KN[BY[s].k][1];

  // 筆順（100×100 的格子，每一筆一條路線）
  const ST = {
    ㄅ: ['M31 7 L21 35 L78 35 Q77 78 70 86 Q66 91 43 88'], ㄆ: ['M32 7 L24 33 L78 33 Q66 78 10 91', 'M28 47 L80 91'], ㄇ: ['M17 14 V88', 'M17 14 H84 V88'], ㄈ: ['M13 16 H88', 'M16 16 V74 Q16 84 28 84 H90'],
    ㄉ: ['M31 7 L21 33 L82 33 Q81 78 74 87 Q70 91 51 88', 'M51 34 Q48 72 10 90'], ㄊ: ['M8 33 H92', 'M54 6 Q42 60 20 87 L80 80', 'M63 58 L85 92'], ㄋ: ['M16 13 H67 L41 43 H85 Q84 76 77 84 Q72 89 46 87'], ㄌ: ['M27 6 L19 34 H83 Q82 74 75 82 Q70 90 51 88', 'M56 6 Q56 66 11 90'],
    ㄍ: ['M43 8 L17 48 L47 92', 'M77 10 L51 48 L80 91'], ㄎ: ['M8 13 H92', 'M43 14 L26 41 H77 Q75 72 68 80 Q62 88 36 86'], ㄏ: ['M17 14 H89', 'M21 14 V44 Q20 72 8 86'], ㄐ: ['M29 12 V65 L24 71 L67 61', 'M70 6 V94'], ㄑ: ['M66 8 L28 47 L70 91'], ㄒ: ['M9 14 H91', 'M50 17 V89'],
    ㄓ: ['M20 21 V63 H81', 'M81 21 V63', 'M50 8 V87', 'M7 87 H93'], ㄔ: ['M66 7 Q50 27 20 39', 'M80 21 Q56 52 16 68', 'M55 48 V95'], ㄕ: ['M16 12 H84 V42', 'M23 42 H84', 'M23 42 Q23 74 8 90'], ㄖ: ['M20 12 V82', 'M20 12 H80 V90', 'M39 31 L60 61', 'M20 82 L80 80'],
    ㄗ: ['M12 13 H84 Q83 48 80 55 Q77 62 60 60', 'M44 13 V89'], ㄘ: ['M6 27 H93', 'M49 4 L27 55 H76 Q70 77 56 94'], ㄙ: ['M49 8 L14 83 L78 73', 'M66 49 L87 89'],
    ㄧ: ['M10 50 H90'], ㄨ: ['M79 10 Q60 62 15 86', 'M22 18 L85 87'], ㄩ: ['M19 8 V82 H82', 'M82 8 V91'],
    ㄚ: ['M16 10 L50 43', 'M84 10 L50 43', 'M50 43 V90'], ㄛ: ['M10 18 H89', 'M52 18 V43 C22 41 16 52 17 64 C19 88 66 88 84 66'], ㄜ: ['M10 27 H90', 'M52 10 V50 C24 47 17 58 17 67 C19 92 68 90 84 70'], ㄝ: ['M7 39 H93', 'M68 10 Q68 50 59 72', 'M30 11 V78 Q30 87 40 87 H82'],
    ㄞ: ['M10 12 H90', 'M26 21 L16 46 H82 Q79 70 71 89', 'M54 12 Q52 68 13 86'], ㄟ: ['M13 29 L39 16 Q52 64 86 82'], ㄠ: ['M53 8 L18 50 L56 47', 'M75 28 L18 85 L78 77', 'M71 58 L88 91'], ㄡ: ['M16 14 H81 Q70 62 12 85', 'M28 32 L84 85'],
    ㄢ: ['M14 12 H77 L68 45', 'M33 19 L20 48 H84 Q80 70 69 89'], ㄣ: ['M34 7 L18 45 H84 Q80 70 69 91'], ㄤ: ['M8 29 H91', 'M48 6 Q50 68 8 90', 'M53 45 V78 Q53 86 62 86 H92'], ㄥ: ['M54 11 L14 84 L88 83'], ㄦ: ['M35 8 V45 Q33 78 8 90', 'M61 8 V77 Q61 85 70 85 H95']
  };

  // 結合韻 22 個：[結合韻, 圖, 字, 注音]
  const HE = [['ㄧㄚ', '🦷', '牙', 'ㄧㄚˊ'], ['ㄧㄛ', '😮', '唷', 'ㄧㄛ'], ['ㄧㄝ', '🍃', '葉', 'ㄧㄝˋ'], ['ㄧㄞ', '🧗', '崖', 'ㄧㄞˊ'], ['ㄧㄠ', '🐦', '鳥', 'ㄋㄧㄠˇ'], ['ㄧㄡ', '🐮', '牛', 'ㄋㄧㄡˊ'], ['ㄧㄢ', '👀', '眼', 'ㄧㄢˇ'], ['ㄧㄣ', '✉️', '信', 'ㄒㄧㄣˋ'], ['ㄧㄤ', '🐑', '羊', 'ㄧㄤˊ'], ['ㄧㄥ', '⭐', '星', 'ㄒㄧㄥ'],
    ['ㄨㄚ', '🌺', '花', 'ㄏㄨㄚ'], ['ㄨㄛ', '🔥', '火', 'ㄏㄨㄛˇ'], ['ㄨㄞ', '👾', '怪', 'ㄍㄨㄞˋ'], ['ㄨㄟ', '💧', '水', 'ㄕㄨㄟˇ'], ['ㄨㄢ', '⛵', '船', 'ㄔㄨㄢˊ'], ['ㄨㄣ', '🌸', '春', 'ㄔㄨㄣ'], ['ㄨㄤ', '🛏️', '床', 'ㄔㄨㄤˊ'], ['ㄨㄥ', '🐛', '蟲', 'ㄔㄨㄥˊ'],
    ['ㄩㄝ', '🌙', '月', 'ㄩㄝˋ'], ['ㄩㄢ', '⭕', '圓', 'ㄩㄢˊ'], ['ㄩㄣ', '☁️', '雲', 'ㄩㄣˊ'], ['ㄩㄥ', '🐻', '熊', 'ㄒㄩㄥˊ']];
  const P2 = [['🐴', '馬', 'ㄇㄚˇ'], ['🐱', '貓', 'ㄇㄠ'], ['🍚', '飯', 'ㄈㄢˋ'], ['🥚', '蛋', 'ㄉㄢˋ'], ['🦌', '鹿', 'ㄌㄨˋ'], ['🐶', '狗', 'ㄍㄡˇ'], ['🥁', '鼓', 'ㄍㄨˇ'], ['🐔', '雞', 'ㄐㄧ'], ['🐷', '豬', 'ㄓㄨ'], ['📖', '書', 'ㄕㄨ'], ['🌳', '樹', 'ㄕㄨˋ'], ['🍵', '茶', 'ㄔㄚˊ'], ['⛰️', '山', 'ㄕㄢ'], ['🚪', '門', 'ㄇㄣˊ'], ['💡', '燈', 'ㄉㄥ'], ['🌿', '草', 'ㄘㄠˇ'], ['👃', '鼻', 'ㄅㄧˊ'], ['☂️', '傘', 'ㄙㄢˇ'], ['🌊', '海', 'ㄏㄞˇ'], ['🚗', '車', 'ㄔㄜ'], ['✋', '手', 'ㄕㄡˇ'], ['🐰', '兔', 'ㄊㄨˋ'], ['🍬', '糖', 'ㄊㄤˊ'], ['🍐', '梨', 'ㄌㄧˊ']];
  const P3 = HE.filter(h => h[3].replace(/[ˊˇˋ˙]/, '').length === 3).map(h => h.slice(1)).concat([['⚽', '球', 'ㄑㄧㄡˊ'], ['💰', '錢', 'ㄑㄧㄢˊ'], ['👟', '鞋', 'ㄒㄧㄝˊ'], ['🐘', '象', 'ㄒㄧㄤˋ'], ['🐉', '龍', 'ㄌㄨㄥˊ'], ['⏰', '鐘', 'ㄓㄨㄥ'], ['🍉', '瓜', 'ㄍㄨㄚ'], ['🌉', '橋', 'ㄑㄧㄠˊ'], ['❄️', '雪', 'ㄒㄩㄝˇ']]);
  // 聲調四兄弟：同一個音，四個聲調
  const T4 = [['ㄇㄚ', '媽麻馬罵'], ['ㄅㄚ', '八拔把爸'], ['ㄧ', '衣姨椅意'], ['ㄊㄤ', '湯糖躺燙'], ['ㄨ', '屋吳五霧'], ['ㄩ', '迂魚雨玉'], ['ㄑㄧ', '七旗起氣'], ['ㄓㄨ', '豬竹煮柱'], ['ㄒㄧㄝ', '些鞋寫謝'], ['ㄉㄚ', '搭達打大'], ['ㄍㄨㄛ', '鍋國果過'], ['ㄩㄢ', '冤圓遠院'], ['ㄊㄨ', '禿圖土兔'], ['ㄕ', '詩時史市']];
  const T4W = { 媽: '媽媽', 麻: '芝麻', 馬: '馬兒', 罵: '罵人', 八: '八個', 拔: '拔草', 把: '一把', 爸: '爸爸', 衣: '衣服', 姨: '阿姨', 椅: '椅子', 意: '意思', 湯: '喝湯', 糖: '糖果', 躺: '躺下', 燙: '好燙', 屋: '房屋', 吳: '姓吳', 五: '五個', 霧: '起霧', 迂: '迂迴', 魚: '小魚', 雨: '下雨', 玉: '玉米', 七: '七個', 旗: '國旗', 起: '起床', 氣: '生氣', 豬: '小豬', 竹: '竹子', 煮: '煮飯', 柱: '柱子', 些: '一些', 鞋: '鞋子', 寫: '寫字', 謝: '謝謝', 搭: '搭車', 達: '到達', 打: '打球', 大: '大小', 鍋: '鍋子', 國: '國家', 果: '水果', 過: '過去', 冤: '冤枉', 圓: '圓圈', 遠: '很遠', 院: '醫院', 禿: '禿頭', 圖: '圖書', 土: '泥土', 兔: '兔子', 詩: '唐詩', 時: '時間', 史: '歷史', 市: '市場' };
  // 容易混淆的音：[分類, 字A, 注音A, 詞A, 字B, 注音B, 詞B]
  const EAR = [['ㄓㄗ', '知', 'ㄓ', '知道', '資', 'ㄗ', '資料'], ['ㄓㄗ', '豬', 'ㄓㄨ', '小豬', '租', 'ㄗㄨ', '租車'], ['ㄔㄘ', '吵', 'ㄔㄠˇ', '吵架', '草', 'ㄘㄠˇ', '草地'], ['ㄔㄘ', '初', 'ㄔㄨ', '初一', '粗', 'ㄘㄨ', '粗細'], ['ㄕㄙ', '山', 'ㄕㄢ', '山上', '三', 'ㄙㄢ', '三個'], ['ㄕㄙ', '師', 'ㄕ', '老師', '絲', 'ㄙ', '絲瓜'],
    ['ㄋㄌ', '牛', 'ㄋㄧㄡˊ', '小牛', '流', 'ㄌㄧㄡˊ', '流水'], ['ㄋㄌ', '腦', 'ㄋㄠˇ', '頭腦', '老', 'ㄌㄠˇ', '老人'], ['ㄈㄏ', '飛', 'ㄈㄟ', '飛鳥', '灰', 'ㄏㄨㄟ', '灰色'], ['ㄈㄏ', '飯', 'ㄈㄢˋ', '吃飯', '汗', 'ㄏㄢˋ', '流汗'], ['ㄢㄤ', '盤', 'ㄆㄢˊ', '盤子', '旁', 'ㄆㄤˊ', '旁邊'], ['ㄢㄤ', '山', 'ㄕㄢ', '山上', '傷', 'ㄕㄤ', '受傷'],
    ['ㄣㄥ', '針', 'ㄓㄣ', '打針', '蒸', 'ㄓㄥ', '蒸蛋'], ['ㄣㄥ', '陳', 'ㄔㄣˊ', '姓陳', '城', 'ㄔㄥˊ', '城市'], ['ㄣㄥ', '金', 'ㄐㄧㄣ', '金魚', '驚', 'ㄐㄧㄥ', '吃驚'], ['ㄖㄌ', '肉', 'ㄖㄡˋ', '牛肉', '漏', 'ㄌㄡˋ', '漏水'], ['ㄧㄩ', '一', 'ㄧ', '一二三', '迂', 'ㄩ', '迂迴'], ['ㄧㄩ', '姨', 'ㄧˊ', '阿姨', '魚', 'ㄩˊ', '小魚']];
  const EAR_TIP = { ㄓㄗ: 'ㄓ 舌尖要翹起來，ㄗ 舌尖放平。', ㄔㄘ: 'ㄔ 舌尖要翹起來，ㄘ 舌尖放平。', ㄕㄙ: 'ㄕ 舌尖要翹起來，ㄙ 舌尖放平。', ㄋㄌ: 'ㄋ 聲音從鼻子出來（捏住鼻子會唸不出來），ㄌ 從舌頭兩邊出來。', ㄈㄏ: 'ㄈ 牙齒要碰下嘴唇，ㄏ 是從喉嚨哈氣。', ㄢㄤ: 'ㄢ 最後舌尖頂上去；ㄤ 最後嘴巴還是張開的。', ㄣㄥ: 'ㄣ 最後舌尖頂上去；ㄥ 最後舌頭往後縮。', ㄖㄌ: 'ㄖ 舌尖翹起來但不碰到；ㄌ 舌尖要頂住上面。', ㄧㄩ: 'ㄧ 嘴角往兩邊拉，ㄩ 嘴巴嘟起來。' };
  // 長得很像的符號
  const EYE = [['ㄅ', 'ㄣ'], ['ㄇ', 'ㄩ'], ['ㄈ', 'ㄏ'], ['ㄉ', 'ㄌ'], ['ㄍ', 'ㄑ'], ['ㄎ', 'ㄘ'], ['ㄙ', 'ㄥ'], ['ㄛ', 'ㄜ'], ['ㄢ', 'ㄣ'], ['ㄟ', 'ㄡ'], ['ㄕ', 'ㄗ'], ['ㄠ', 'ㄙ'], ['ㄤ', 'ㄦ'], ['ㄨ', 'ㄡ'], ['ㄐ', 'ㄓ'], ['ㄚ', 'ㄒ']];
  const MIX = { ㄅ: 'ㄆㄉ', ㄆ: 'ㄅㄊ', ㄇ: 'ㄋㄈ', ㄈ: 'ㄏㄇ', ㄉ: 'ㄊㄌ', ㄊ: 'ㄉㄎ', ㄋ: 'ㄌㄇ', ㄌ: 'ㄋㄖ', ㄍ: 'ㄎㄐ', ㄎ: 'ㄍㄏ', ㄏ: 'ㄈㄎ', ㄐ: 'ㄑㄓ', ㄑ: 'ㄐㄒ', ㄒ: 'ㄑㄕ', ㄓ: 'ㄗㄐ', ㄔ: 'ㄘㄕ', ㄕ: 'ㄙㄒ', ㄖ: 'ㄌㄕ', ㄗ: 'ㄓㄘ', ㄘ: 'ㄔㄗ', ㄙ: 'ㄕㄗ', ㄧ: 'ㄩㄨ', ㄨ: 'ㄩㄧ', ㄩ: 'ㄧㄨ', ㄚ: 'ㄛㄠ', ㄛ: 'ㄜㄡ', ㄜ: 'ㄛㄦ', ㄝ: 'ㄟㄜ', ㄞ: 'ㄟㄠ', ㄟ: 'ㄞㄝ', ㄠ: 'ㄡㄞ', ㄡ: 'ㄠㄛ', ㄢ: 'ㄤㄣ', ㄣ: 'ㄥㄢ', ㄤ: 'ㄢㄥ', ㄥ: 'ㄣㄤ', ㄦ: 'ㄜㄤ' };

  // 注音小書（自己寫的小兒歌；最後一首是傳統繞口令）
  const BOOK = [
    { n: '🐶 小狗汪汪', L: [['小狗小狗汪汪叫', 'ㄒㄧㄠˇ ㄍㄡˇ ㄒㄧㄠˇ ㄍㄡˇ ㄨㄤ ㄨㄤ ㄐㄧㄠˋ'], ['跑來跑去真熱鬧', 'ㄆㄠˇ ㄌㄞˊ ㄆㄠˇ ㄑㄩˋ ㄓㄣ ㄖㄜˋ ㄋㄠˋ'], ['看見朋友搖尾巴', 'ㄎㄢˋ ㄐㄧㄢˋ ㄆㄥˊ ㄧㄡˇ ㄧㄠˊ ㄨㄟˇ ㄅㄚ˙'], ['大家開心哈哈笑', 'ㄉㄚˋ ㄐㄧㄚ ㄎㄞ ㄒㄧㄣ ㄏㄚ ㄏㄚ ㄒㄧㄠˋ']] },
    { n: '🌧️ 下雨了', L: [['滴答滴答下雨了', 'ㄉㄧ ㄉㄚ ㄉㄧ ㄉㄚ ㄒㄧㄚˋ ㄩˇ ㄌㄜ˙'], ['青蛙呱呱唱著歌', 'ㄑㄧㄥ ㄨㄚ ㄍㄨㄚ ㄍㄨㄚ ㄔㄤˋ ㄓㄜ˙ ㄍㄜ'], ['我撐雨傘走回家', 'ㄨㄛˇ ㄔㄥ ㄩˇ ㄙㄢˇ ㄗㄡˇ ㄏㄨㄟˊ ㄐㄧㄚ'], ['雨停彩虹出來了', 'ㄩˇ ㄊㄧㄥˊ ㄘㄞˇ ㄏㄨㄥˊ ㄔㄨ ㄌㄞˊ ㄌㄜ˙']] },
    { n: '🌙 月亮船', L: [['彎彎月亮像小船', 'ㄨㄢ ㄨㄢ ㄩㄝˋ ㄌㄧㄤˋ ㄒㄧㄤˋ ㄒㄧㄠˇ ㄔㄨㄢˊ'], ['星兒眨眼真好看', 'ㄒㄧㄥ ㄦˊ ㄓㄚˇ ㄧㄢˇ ㄓㄣ ㄏㄠˇ ㄎㄢˋ'], ['媽媽輕聲說晚安', 'ㄇㄚ ㄇㄚ˙ ㄑㄧㄥ ㄕㄥ ㄕㄨㄛ ㄨㄢˇ ㄢ'], ['我在夢裡划呀划', 'ㄨㄛˇ ㄗㄞˋ ㄇㄥˋ ㄌㄧˇ ㄏㄨㄚˊ ㄧㄚ˙ ㄏㄨㄚˊ']] },
    { n: '🍎 水果店', L: [['蘋果紅紅像臉蛋', 'ㄆㄧㄥˊ ㄍㄨㄛˇ ㄏㄨㄥˊ ㄏㄨㄥˊ ㄒㄧㄤˋ ㄌㄧㄢˇ ㄉㄢˋ'], ['香蕉彎彎像小船', 'ㄒㄧㄤ ㄐㄧㄠ ㄨㄢ ㄨㄢ ㄒㄧㄤˋ ㄒㄧㄠˇ ㄔㄨㄢˊ'], ['葡萄圓圓串成串', 'ㄆㄨˊ ㄊㄠˊ ㄩㄢˊ ㄩㄢˊ ㄔㄨㄢˋ ㄔㄥˊ ㄔㄨㄢˋ'], ['西瓜大大吃不完', 'ㄒㄧ ㄍㄨㄚ ㄉㄚˋ ㄉㄚˋ ㄔ ㄅㄨˋ ㄨㄢˊ']] },
    { n: '👅 四和十（繞口令）', L: [['四是四', 'ㄙˋ ㄕˋ ㄙˋ'], ['十是十', 'ㄕˊ ㄕˋ ㄕˊ'], ['十四是十四', 'ㄕˊ ㄙˋ ㄕˋ ㄕˊ ㄙˋ'], ['四十是四十', 'ㄙˋ ㄕˊ ㄕˋ ㄙˋ ㄕˊ']] }
  ];
  // 讀注音句子，選出一樣的圖
  const SEN = [
    [['小狗在樹下睡覺', 'ㄒㄧㄠˇ ㄍㄡˇ ㄗㄞˋ ㄕㄨˋ ㄒㄧㄚˋ ㄕㄨㄟˋ ㄐㄩㄝˊ'], ['🐶🌳💤', '🐱🌳💤', '🐶🏠💤', '🐶🌳⚽']], [['媽媽買了大西瓜', 'ㄇㄚ ㄇㄚ˙ ㄇㄞˇ ㄌㄜ˙ ㄉㄚˋ ㄒㄧ ㄍㄨㄚ'], ['👩🍉', '👨🍉', '👩🍎', '👩🍌']],
    [['天上有三朵白雲', 'ㄊㄧㄢ ㄕㄤˋ ㄧㄡˇ ㄙㄢ ㄉㄨㄛˇ ㄅㄞˊ ㄩㄣˊ'], ['☁️☁️☁️', '☁️☁️', '⭐⭐⭐', '🌧️🌧️🌧️']], [['我和爸爸坐火車去海邊', 'ㄨㄛˇ ㄏㄜˊ ㄅㄚˋ ㄅㄚ˙ ㄗㄨㄛˋ ㄏㄨㄛˇ ㄔㄜ ㄑㄩˋ ㄏㄞˇ ㄅㄧㄢ'], ['👨🚂🌊', '👨🚌🌊', '👩🚂🌊', '👨🚂⛰️']],
    [['弟弟吃了兩根香蕉', 'ㄉㄧˋ ㄉㄧ˙ ㄔ ㄌㄜ˙ ㄌㄧㄤˇ ㄍㄣ ㄒㄧㄤ ㄐㄧㄠ'], ['👦🍌🍌', '👦🍌', '👧🍌🍌', '👦🍎🍎']], [['下雨了快拿雨傘', 'ㄒㄧㄚˋ ㄩˇ ㄌㄜ˙ ㄎㄨㄞˋ ㄋㄚˊ ㄩˇ ㄙㄢˇ'], ['🌧️☂️', '☀️🎩', '❄️👟', '🌧️👟']],
    [['小貓喜歡吃魚', 'ㄒㄧㄠˇ ㄇㄠ ㄒㄧˇ ㄏㄨㄢ ㄔ ㄩˊ'], ['🐱🐟', '🐶🐟', '🐱🥕', '🐰🥕']], [['晚上月亮出來了', 'ㄨㄢˇ ㄕㄤˋ ㄩㄝˋ ㄌㄧㄤˋ ㄔㄨ ㄌㄞˊ ㄌㄜ˙'], ['🌃🌙', '🌅☀️', '🌃🎆', '🌧️☁️']],
    [['姐姐在房間看書', 'ㄐㄧㄝˇ ㄐㄧㄝ˙ ㄗㄞˋ ㄈㄤˊ ㄐㄧㄢ ㄎㄢˋ ㄕㄨ'], ['👧📖', '👧🎹', '👦📖', '👧⚽']], [['兔子跑得比烏龜快', 'ㄊㄨˋ ㄗ˙ ㄆㄠˇ ㄉㄜ˙ ㄅㄧˇ ㄨ ㄍㄨㄟ ㄎㄨㄞˋ'], ['🐰💨🐢', '🐢💨🐰', '🐰💨🐱', '🐶💨🐢']]
  ];

  // ════════ 小工具 ════════
  const parse = z => { const t = (z.match(/[ˊˇˋ˙]/) || [''])[0], b = z.replace(/[ˊˇˋ˙]/, ''), o = { i: '', m: '', f: '', t, b }; b.split('').forEach(c => { o[BY[c].k] = c; }); return o; };
  // 直排注音（聲調在最後一個符號的右上角，輕聲在最上面）
  const zv = (z, hit) => { const p = parse(z); return `<span class="zv"><span class="zc">${p.t === '˙' ? '<i class="zl">˙</i>' : ''}${p.b.split('').map((c, k) => `<b${hit ? ` data-sy="${k}"` : ''}>${c}</b>`).join('')}</span><i class="zt">${p.t === '˙' ? '' : p.t}</i></span>`; };
  const zw = (w, zs, o) => `<span class="zwd">${zs.map((z, k) => `<span class="zw">${o && o.noch ? '' : `<span class="zh">${w[k]}</span>`}${zv(z, o && o.hit)}</span>`).join('')}</span>`;
  const big = (s, sz) => `<span class="zb-big" style="font-size:${sz || 4.4}rem;color:${BY[s] ? col(s) : '#4e342e'}">${s}</span>`;
  const esc = s => String(s).replace(/"/g, '&quot;');
  const sayB = (t, lab) => `<button class="lk-b zb-say" data-say="${esc(t)}">${lab || '🔊 再聽一次'}</button>`;
  const tipB = t => `<button class="lk-b zb-tip" data-tip="${esc(t)}">🙉 聽不到？看提示</button>`;
  const ex = (x, k) => x.w[k == null ? 0 : k];
  const sayOf = s => BY[s].c + '，' + ex(BY[s]).w + '的' + ex(BY[s]).w[ex(BY[s]).at];
  const C = () => (window.PUPPY_ZY && window.PUPPY_ZY.C) || {};
  const CH = () => (window.PUPPY_ZY && window.PUPPY_ZY.CH) || {};
  const chars = z => { const l = (C()[z] || []).slice(), h = CH(); return l.sort((a, b) => (h[b] === z) - (h[a] === z)); };
  function know() { try { return JSON.parse(localStorage.getItem('puppy_zy_know') || '{}') || {}; } catch (e) { return {}; } }
  function mark(s, ok) { try { const d = know(); String(s).split('').forEach(c => { if (BY[c]) { const a = d[c] = d[c] || [0, 0]; a[ok ? 0 : 1] = Math.min(99, a[ok ? 0 : 1] + 1); if (ok && a[1] && a[0] % 3 === 0) a[1]--; } }); localStorage.setItem('puppy_zy_know', JSON.stringify(d)); } catch (e) { /* 忽略 */ } }
  const lvl = (d, s) => { const a = d[s]; return !a ? 0 : a[1] >= 2 && a[1] * 2 >= a[0] ? 1 : a[0] >= 4 ? 3 : 2; };   // 0 還沒練、1 要加油、2 練習中、3 很熟
  const others = (s, pool, n) => { const mx = (MIX[s] || '').split('').filter(c => pool.includes(c)); return shuffle(mx).concat(shuffle(pool.filter(c => c !== s && !mx.includes(c)))).slice(0, n); };

  // 每個活動開始時呼叫：接上「唸出來」「看提示」按鈕
  function init(g, html) {
    g.body.innerHTML = html || '<div id="zbQ"></div>';
    g.on(g.body.parentNode, 'click', '[data-say]', t => { g.talk(t.dataset.say.split('|')); });
    g.on(g.body.parentNode, 'click', '[data-tip]', t => { t.outerHTML = `<span class="zb-tipx">💡 ${t.dataset.tip}</span>`; });
  }
  // 一連串題目：it＝{ q, ch, why, say（自動唸）, sy（考哪些符號） }
  function run(g, list, done, o) {
    let i = 0, right = 0;
    const el = (o && o.el) || g.q('#zbQ');
    const nx = () => { if (i >= list.length) { done(right); return; } const it = list[i]; g.ask(it, ok => { if (it.sy) mark(it.sy, ok); if (ok) right++; i++; if (o && o.each) o.each(ok, i); nx(); }, Object.assign({ el, head: `第 ${i + 1}／${list.length} 題` }, o)); if (it.say) g.after(150, () => g.talk(it.say)); };
    nx();
  }
  const qHear = (say, tip, txt) => `<div class="lk-btns" style="justify-content:center">${sayB(say)}${tipB(tip)}</div><div>${txt}</div>`;

  // ── 筆順 ──
  const NS = 'http://www.w3.org/2000/svg';
  const pts = {};
  function sample(d) { if (pts[d]) return pts[d]; const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); const L = p.getTotalLength(), n = Math.max(6, Math.round(L / 4)), a = []; for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(L * i / n); a.push([q.x, q.y]); } a.L = L; return (pts[d] = a); }
  const grid = '<rect x="-8" y="-8" width="116" height="116" rx="6" fill="#fffdf5" stroke="#e9b8c6" stroke-width="1.2"/><path d="M50 -8V108M-8 50H108" stroke="#f3cdd8" stroke-width=".8" stroke-dasharray="4 4"/>';
  const line = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 9}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
  const num = (d, k, on) => { const a = sample(d)[0], b = sample(d)[2]; const an = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; return `<g transform="translate(${a[0]} ${a[1]})"><path d="M7 0 L17 0 M12.5 -4 L17 0 L12.5 4" transform="rotate(${an})" fill="none" stroke="#e8590c" stroke-width="2.4" stroke-linecap="round"/><circle r="6.5" fill="${on ? '#e03131' : '#f08c00'}" stroke="#fff" stroke-width="1.4"/><text y="3.3" text-anchor="middle" font-size="9" font-weight="900" fill="#fff">${k + 1}</text></g>`; };
  function playStroke(g, svg, s, done) {
    const S = ST[s]; let k = 0, t = 0;
    svg.innerHTML = grid + S.map(d => line(d, '#e6dfd6')).join('') + '<g class="ink"></g>';
    const ink = svg.querySelector('.ink');
    const draw = () => { ink.innerHTML = S.slice(0, k).map(d => line(d, '#343a40')).join('') + (k < S.length ? (() => { const a = sample(S[k]), n = Math.max(1, Math.round(t * (a.length - 1))); return `<polyline points="${a.slice(0, n + 1).map(p => p.join(',')).join(' ')}" fill="none" stroke="#e03131" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` + num(S[k], k, true); })() : ''); };
    draw();
    g.loop(dt => { if (k >= S.length) { g.unloop(); draw(); if (done) done(); return; } t += dt * 62 / sample(S[k]).L; if (t >= 1.25) { t = 0; k++; } draw(); });
  }
  // 照筆順描寫：o.help＝一開始就顯示紅點；o.bad(訊息)、o.done(錯幾次)
  function trace(g, svg, s, o) {
    const S = ST[s], R = 15; let k = 0, idx = 0, on = false, ink = [], bad = 0, help = o.help, last = null;
    const draw = () => { svg.innerHTML = grid + S.map((d, i) => i >= k ? line(d, '#e6dfd6', 11) : '').join('') + S.slice(0, k).map(d => line(d, '#343a40')).join('') + (k < S.length && help ? num(S[k], k, true) : '') + (ink.length > 1 ? `<polyline points="${ink.map(p => p.join(',')).join(' ')}" fill="none" stroke="#1c7ed6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>` : ''); };
    const near = (a, p) => Math.min(...a.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])));
    const no = m => { on = false; ink = []; idx = 0; bad++; help = true; g.miss(m); draw(); };
    const go = p => { const a = sample(S[k]); let hit = true; while (hit && idx < a.length) { hit = false; for (let j = Math.min(a.length - 1, idx + 4); j >= idx; j--) if (Math.hypot(a[j][0] - p[0], a[j][1] - p[1]) <= R) { idx = j + 1; hit = true; break; } } return near(a, p); };
    svg.style.touchAction = 'none'; draw();
    g.track(svg, (q, ph) => {
      if (k >= S.length || g.dead) return; const p = [q.x, q.y];
      if (ph === 'down') {
        const a = sample(S[k]), A = a[0], Z = a[a.length - 1];
        if (Math.hypot(A[0] - p[0], A[1] - p[1]) > R + 3) {
          const j = S.findIndex((d, i) => i > k && Math.hypot(sample(d)[0][0] - p[0], sample(d)[0][1] - p[1]) <= R);
          no(Math.hypot(Z[0] - p[0], Z[1] - p[1]) <= R ? '方向反過來了！從紅點開始，跟著箭頭寫。' : j > 0 ? `那是第 ${j + 1} 筆喔！現在先寫第 ${k + 1} 筆。` : `第 ${k + 1} 筆要從紅點開始。`); return;
        }
        on = true; idx = 1; ink = [p]; last = p; draw();
      } else if (on && ph !== 'hover') {
        const n = Math.max(1, Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 3)); let d = 0;
        for (let i = 1; i <= n; i++) d = Math.max(d, go([last[0] + (p[0] - last[0]) * i / n, last[1] + (p[1] - last[1]) * i / n]));
        last = p; ink.push(p);
        if (d > 24) { no('跑出去了！慢慢來，跟著灰色的線寫。'); return; }
        if (ph === 'up') {
          on = false; ink = [];
          if (idx >= sample(S[k]).length * .86) { k++; idx = 0; help = o.help; draw(); if (k >= S.length) { mark(s, !bad); o.done(bad); } else g.good(`第 ${k} 筆寫對了！接著寫第 ${k + 1} 筆。`); }
          else no('這一筆還沒寫完喔！要一口氣寫到最後，中間不要放開。');
        } else draw();
      }
    });
  }
  const board = (id, w) => `<svg id="${id}" viewBox="-10 -10 120 120" style="width:100%;max-width:${w || 400}px;display:block;margin:0 auto" role="img" aria-label="寫字格"></svg>`;

  // ════════ 📖 學一學 ════════
  function fBoard(g) {
    init(g, '<div class="lb-wrap"><div class="lb-stage" id="zbB"></div><div class="lb-side" id="lkSide"></div></div>');
    let cur = 'ㄅ';
    const draw = () => {
      const d = know(), sec = (k, h) => `<div class="zb-sec" style="--kc:${KN[k][1]}"><b>${KN[k][0]} ${SY.filter(x => x.k === k).length} 個<small>（${KN[k][2]}）</small></b><div class="zb-keys">${SY.filter(x => x.k === k).map(x => `<button class="zb-key l${lvl(d, x.s)}${x.s === cur ? ' on' : ''}" data-k="${x.s}">${x.s}</button>`).join('')}</div></div>`;
      g.q('#zbB').innerHTML = sec('i') + sec('m') + sec('f') + '<p class="lk-note">右下角的小燈：⚪ 還沒練　🔴 要加油　🟡 練習中　🟢 很熟了（闖關時會自動記錄）</p>';
      const x = BY[cur];
      g.side(`<div style="text-align:center">${big(cur, 6)}<div style="font-weight:900;color:${col(cur)}">${KN[x.k][0]}</div></div>
        <div class="lk-btns">${sayB(x.c, '🔊 唸一次')}<a class="lk-b" style="text-align:center;text-decoration:none" href="${MOE + x.moe}" target="_blank" rel="noopener">👩‍🏫 教育部真人發音</a></div>
        <p style="font-weight:800;line-height:1.6">👄 ${x.tip}</p>
        <div class="zb-ex">${x.w.map(w => `<button class="lk-p" data-say="${w.w}"><span style="font-size:2.6rem">${w.p}</span><br>${zw(w.w, w.z)}</button>`).join('')}</div>`);
    };
    g.on(g.q('#zbB'), 'click', '[data-k]', t => { cur = t.dataset.k; draw(); g.talk(sayOf(cur)); });
    draw();
  }
  function fWrite(g) {
    init(g, `<div class="lb-wrap"><div class="lb-stage">${board('zbW', 430)}</div><div class="lb-side"><div class="lk-btns"><button class="lk-b" id="zbPlay">▶ 看示範</button><button class="lk-b" id="zbTry">✏️ 換我寫</button></div><div class="zb-keys sm">${SY.map(x => `<button class="zb-key" style="--kc:${col(x.s)}" data-k="${x.s}">${x.s}</button>`).join('')}</div><div id="zbMoe" style="margin-top:6px"></div></div></div>`);
    let cur = 'ㄅ', svg = g.q('#zbW');
    const fresh = () => { const n = svg.cloneNode(false); svg.replaceWith(n); svg = n; };
    const play = () => { fresh(); g.qa('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === cur)); g.say(`「${cur}」一共 ${ST[cur].length} 筆，注意看紅點從哪裡開始。`); g.q('#zbMoe').innerHTML = `<a class="lk-b" style="display:block;text-align:center;text-decoration:none" href="${MOE + BY[cur].moe}" target="_blank" rel="noopener">🎬 教育部筆順動畫</a><p class="lk-note">${cur === 'ㄓ' || cur === 'ㄖ' ? '教育部筆順網另外收了一種少一筆的寫法，兩種都對。' : ''}</p>`; playStroke(g, svg, cur, () => g.say('換你寫寫看！按「✏️ 換我寫」', 'good')); };
    const tr = () => { g.unloop(); fresh(); g.say('從紅點開始，跟著箭頭寫。'); trace(g, svg, cur, { help: true, done: b => { g.good(b ? `寫完「${cur}」了！再寫一次會更順。` : `太棒了！「${cur}」的筆順完全正確！`); g.talk(BY[cur].c); } }); };
    g.on(g.body, 'click', '[data-k]', t => { cur = t.dataset.k; g.talk(BY[cur].c); play(); });
    g.q('#zbPlay').onclick = play; g.q('#zbTry').onclick = tr; play();
  }
  function fPin(g) {
    const W = { i: [''].concat(I), m: [''].concat(M), f: [''].concat(F), t: TS }, v = { i: 'ㄇ', m: '', f: 'ㄚ', t: 'ˇ' };
    init(g, `<div class="zb-pin"><div class="zb-wh" id="zbWh"></div><div class="zb-out" id="zbO"></div></div><p class="lk-note">💡 國語的音＝聲符＋介符＋韻符＋聲調，不一定每一個都要有。只有 ㄓㄔㄕㄖㄗㄘㄙ 這七個聲符，可以自己一個人（加聲調）就變成一個音，像「ㄕˋ＝是」。</p>`);
    const nm = { i: '聲符', m: '介符', f: '韻符', t: '聲調' };
    const draw = sp => {
      g.q('#zbWh').innerHTML = ['i', 'm', 'f', 't'].map(k => `<div class="zb-col"><b>${nm[k]}</b><button class="lk-b" data-d="${k},-1" aria-label="${nm[k]}上一個">▲</button><div class="zb-cell">${v[k] || (k === 't' ? 'ˉ' : '無')}</div><button class="lk-b" data-d="${k},1" aria-label="${nm[k]}下一個">▼</button><select data-s="${k}" aria-label="選${nm[k]}">${W[k].map((x, i) => `<option value="${i}"${x === v[k] ? ' selected' : ''}>${k === 't' ? TN[x] + ' ' + x : x || '無'}</option>`).join('')}</select></div>`).join('');
      const b = v.i + v.m + v.f, z = b + v.t, l = b ? chars(z) : [];
      let h;
      if (!b) h = '<p>先選幾個注音符號吧！</p>';
      else if (l.length) { h = `<div class="zb-res">${zv(z)}<span class="zb-ch">${l[0]}</span></div><p>國語有這個音！${l.length > 1 ? '同音字：' + l.slice(1, 8).join('、') : ''}</p>${sayB(l[0], '🔊 唸出來')}`; if (sp) g.talk(l[0]); }
      else { const t = TS.filter(x => C()[b + x]); h = `<div class="zb-res no">${zv(z)}</div><p>🙅 國語裡沒有這個音。${t.length ? '換成「' + t.map(x => TN[x]).join('、') + '」試試看！' : v.i && !v.m && !v.f ? '這個聲符後面要接介符或韻符。' : '這幾個符號不會排在一起。'}</p>`; }
      g.q('#zbO').innerHTML = h + '<button class="lk-b" id="zbRnd">🎲 隨機轉一個</button>';
    };
    g.on(g.body, 'click', '[data-d]', t => { const [k, d] = t.dataset.d.split(','), a = W[k]; v[k] = a[(a.indexOf(v[k]) + +d + a.length) % a.length]; g.snd('tap'); draw(true); });
    g.on(g.body, 'change', '[data-s]', t => { v[t.dataset.s] = W[t.dataset.s][+t.value]; draw(true); });
    g.on(g.body, 'click', '#zbRnd', () => { const ks = Object.keys(CH()), z = CH()[ks[rint(0, ks.length - 1)]] || 'ㄇㄚˇ'; Object.assign(v, (({ i, m, f, t }) => ({ i, m, f, t }))(parse(z))); draw(true); });
    draw();
  }
  // 聲調的高低路線（5 最高、1 最低）
  const TP = { '': 'M20 24 H180', 'ˊ': 'M20 70 Q110 64 180 24', 'ˇ': 'M20 88 Q80 140 110 116 T180 48', 'ˋ': 'M20 24 Q80 34 180 120', '˙': 'M84 72 H116' };
  const TD = { '': '一聲：高高的、平平的，像走平路。（不用寫符號）', 'ˊ': '二聲：往上爬，像在問「什麼？」', 'ˇ': '三聲：先溜下去，再爬上來，像坐溜滑梯。', 'ˋ': '四聲：從高高的地方衝下來，像在說「對！」', '˙': '輕聲：又輕又短，像小雨滴，點在最上面。' };
  const tsvg = (t, c, id) => `<svg ${id ? `id="${id}"` : ''} viewBox="0 0 200 144" style="width:100%;max-width:190px"><rect width="200" height="144" rx="14" fill="#fff"/><path d="M10 24H190M10 48H190M10 72H190M10 96H190M10 120H190" stroke="#e9ecef" stroke-width="2"/>${t === '˙' ? '<circle cx="100" cy="72" r="13" fill="' + (c || '#d6336c') + '"/>' : line(TP[t], c || '#d6336c', 9)}</svg>`;
  function fTone(g) {
    let k = 0;
    init(g, `<div class="lk-btns" id="zbTb">${T4.map((x, i) => `<button class="lk-b" style="flex:0 1 auto" data-b="${i}">${x[0]}</button>`).join('')}</div><div class="zb-tones" id="zbT"></div><p class="lk-note">點一張卡，聽聽看；手指跟著線畫一畫：平平的、往上爬、溜下去再上來、衝下來。</p>`);
    const draw = () => { g.qa('[data-b]').forEach((b, i) => b.classList.toggle('on', i === k)); g.q('#zbT').innerHTML = [0, 1, 2, 3].map(i => { const c = T4[k][1][i]; return `<button class="lk-c" data-say="${c}，${T4W[c]}的${c}">${tsvg(TS[i], ['#e03131', '#f08c00', '#2f9e44', '#1c7ed6'][i])}<div>${zw(c, [T4[k][0] + TS[i]])}</div><small>${TD[TS[i]]}</small></button>`; }).join('') + `<button class="lk-c" data-say="媽媽、爸爸、椅子">${tsvg('˙', '#7048e8')}<div>${zw('媽', ['ㄇㄚ˙'])}</div><small>${TD['˙']}（「媽媽」的第二個媽）</small></button>`; };
    g.on(g.q('#zbTb'), 'click', '[data-b]', t => { k = +t.dataset.b; draw(); g.talk(T4[k][1].split('').join('、'), .7); });
    draw();
  }
  function fComb(g) {
    init(g, `<div class="lb-wrap"><div class="lb-stage"><p style="font-weight:900;margin:4px 0">介符 ㄧ、ㄨ、ㄩ 和韻符手牽手，就變成 22 個「結合韻」！點一個看看：</p>${M.map(m => `<div class="zb-sec" style="--kc:#2f9e44"><b>${m} 家族</b><div class="zb-keys">${HE.map((h, i) => h[0][0] === m ? `<button class="zb-key wide" data-h="${i}">${h[0]}</button>` : '').join('')}</div></div>`).join('')}</div><div class="lb-side" id="lkSide"></div></div>`);
    const show = i => { const h = HE[i]; g.qa('[data-h]').forEach(b => b.classList.toggle('on', +b.dataset.h === i)); g.side(`<div class="zb-eq">${big(h[0][0], 2.6)}<b>＋</b>${big(h[0][1], 2.6)}<b>＝</b><span class="zb-big" style="font-size:2rem">${zv(h[0])}</span></div><button class="lk-p" style="width:100%;text-align:center" data-say="${h[2]}"><span style="font-size:3.4rem">${h[1]}</span><br>${zw(h[2], [h[3]])}<br>🔊 唸出來</button><p class="lk-note">先唸前面、再快快滑到後面，中間不要停：<b>${h[0][0]}…${h[0][1]} → ${h[0]}</b>${h[0] === 'ㄧㄛ' || h[0] === 'ㄧㄞ' ? '。這個音很少用到，認識就好。' : ''}</p>`); g.talk(h[2]); };
    g.on(g.body, 'click', '[data-h]', t => show(+t.dataset.h)); show(0);
  }
  function fBook(g) {
    let k = 0, only = false;
    init(g, `<div class="lk-btns">${BOOK.map((b, i) => `<button class="lk-b" style="flex:0 1 auto" data-b="${i}">${b.n}</button>`).join('')}<button class="lk-b" style="flex:0 1 auto" id="zbOnly"></button></div><div id="zbP" class="zb-page"></div>`);
    const draw = () => { g.qa('[data-b]').forEach((b, i) => b.classList.toggle('on', i === k)); g.q('#zbOnly').textContent = only ? '👀 國字也要看' : '🙈 只看注音'; g.q('#zbP').innerHTML = BOOK[k].L.map(l => `<div class="zb-line"><button class="lk-b zb-say" data-say="${l[0]}">🔊</button>${zw(l[0], l[1].split(' '), { noch: only })}</div>`).join('') + `<div class="lk-btns">${sayB(BOOK[k].L.map(l => l[0]).join('|'), '🔊 全部唸一遍')}</div>`; };
    g.on(g.body, 'click', '[data-b]', t => { k = +t.dataset.b; draw(); }); g.q('#zbOnly').onclick = () => { only = !only; draw(); }; draw();
  }
  function fWeak(g) {
    const d = know(), w = SY.filter(x => lvl(d, x.s) === 1).map(x => x.s), n = SY.filter(x => lvl(d, x.s) === 3).length;
    const pool = shuffle(w).concat(shuffle(SY.map(x => x.s).filter(s => !w.includes(s) && lvl(d, s) < 3)), shuffle(SY.map(x => x.s))).filter((s, i, a) => a.indexOf(s) === i).slice(0, 8);
    init(g, `<div class="lk-ask"><div>🟢 很熟的符號：${n}／37 個</div><div>${w.length ? '🔴 要加油：' + w.join('　') : '目前沒有特別弱的符號，就來練練還沒熟的吧！'}</div></div><div id="zbQ"></div>`);
    run(g, pool.map(s => shuffle([qPic, qHead])[0](s)), r => { g.q('#zbQ').innerHTML = `<div class="lb-result"><div class="lb-big">練完 8 題，答對 ${r} 題！</div><p>每天練一點點，紅燈就會變成綠燈喔！</p></div>`; g.snd('win'); });
  }

  // ════════ 出題 ════════
  const wEx = s => { const x = BY[s]; return x.w[rint(0, x.w.length - 1)]; };
  const pic = w => `<div style="font-size:4rem;line-height:1.1">${w.p}</div>`;
  // 看圖選符號
  function qHead(s) { const w = wEx(s), ini = BY[s].k === 'i' || w.z[w.at].startsWith(s); return { q: `<div>${sayB(w.w, '🔊 ' + w.w)}</div>「${w.w}」的「${w.w[w.at]}」，注音裡面有哪一個？`, pic: pic(w), ch: [s].concat(others(s, BY[s].k === 'i' ? I : BY[s].k === 'm' ? M : F, 3)).filter((c, i) => i === 0 || !w.z[w.at].includes(c)).map(c => big(c, 2.6)), why: `「${w.w[w.at]}」是 ${w.z[w.at]}，${ini ? '開頭' : '後面'}是 ${s}。`, sy: s, say: w.w }; }
  // 看符號選圖
  function qPic(s) {
    const w = wEx(s), used = [w.p], ot = [];
    shuffle(SY).forEach(x => { const v = wEx(x.s); if (ot.length < 3 && !v.z.join('').includes(s) && !used.includes(v.p)) { used.push(v.p); ot.push(v); } });
    return { q: '哪一張圖的名字裡，有這個注音符號？', pic: big(s, 5), ch: [w].concat(ot).map(v => `<span style="font-size:2.6rem">${v.p}</span><br>${v.w}`), why: `「${w.w}」是 ${w.z.join(' ')}，裡面有 ${s}。`, sy: s };
  }
  const HEAR = s => !'ㄝㄟㄥㄤ'.includes(s);   // 這幾個單獨唸，電腦語音不夠清楚，不拿來考聽力（改用圖卡考）
  function qTone(i) { const a = T4[i], t = rint(0, 3), c = a[1][t]; return { q: qHear(`${c}|${T4W[c]}的${c}`, `「${T4W[c]}」的「${c}」`, '這個音是第幾聲？'), ch: [t].concat(shuffle([0, 1, 2, 3].filter(x => x !== t))).map(x => `<div style="max-width:120px;margin:0 auto">${tsvg(TS[x], '#1c7ed6')}</div>${TN[TS[x]]}`), why: `「${c}」是 ${a[0] + TS[t]}，${TN[TS[t]]}。`, say: [c, T4W[c] + '的' + c] }; }
  function qEar(e) { const A = Math.random() < .5, c = A ? e[1] : e[4], z = A ? e[2] : e[5], w = A ? e[3] : e[6], z2 = A ? e[5] : e[2]; const alt = MIX[parse(z).i || parse(z).m] ? (() => { const p = parse(z), k = p.i ? 'i' : 'm'; const m = others(p[k], k === 'i' ? I : M, 6).map(x => z.replace(p[k], x)).filter(x => x !== z2 && x !== z); return m[0]; })() : 'ㄇㄚ'; return { q: qHear(`${c}|${w}的${c}`, `「${w}」的「${c}」`, '你聽到的是哪一個？'), ch: [z, z2, alt].map(x => `<span style="font-size:1.7rem">${zv(x)}</span>`), why: `「${w}」的「${c}」是 ${z}。${EAR_TIP[e[0]]}`, say: [c, w + '的' + c], sy: A ? e[0][0] : e[0][1] }; }
  const WORDS = () => { const o = [], s = {}; SY.forEach(x => x.w.forEach(w => { if (!s[w.w] && !s[w.p]) { s[w.w] = s[w.p] = 1; o.push(w); } })); return o; };
  function qRead(w, all) { return { q: '唸唸看，這是什麼？', pic: `<div style="font-size:2rem">${zw(w.w, w.z, { noch: true })}</div>`, ch: [w].concat(shuffle(all.filter(x => x !== w)).slice(0, 3)).map(x => `<span style="font-size:3.2rem">${x.p}</span>`), why: `${w.z.join(' ')}，是「${w.w}」！`, sy: w.z.join('') }; }

  // ════════ 🏆 闖關 ════════
  // 抓泡泡
  function bubble(pool, tip) {
    return g => {
      init(g, `<div class="lk-ask" id="zbH"></div><div class="zb-air" id="zbA"></div>`);
      const qs = shuffle(pool).slice(0, 8); let n = 0, B = [], air = g.q('#zbA');
      const ask = () => {
        if (n >= qs.length) { g.finish(starsBy(g.misses, 1, 4)); return; }
        const s = qs[n], x = BY[s], w = ex(x); let first = true;
        g.q('#zbH').innerHTML = `<div class="lk-prog">第 ${n + 1}／${qs.length} 個</div>${qHear(sayOf(s), `「${w.w}」的「${w.w[w.at]}」裡面有它 ${w.p}`, '聽一聽，點破正確的泡泡！')}`;
        g.after(200, () => g.talk(sayOf(s)));
        const set = shuffle([s].concat(others(s, pool, 5))); air.innerHTML = '';
        const W = air.clientWidth, H = air.clientHeight;
        B = set.map((c, i) => { const e = document.createElement('button'); e.className = 'zb-bub'; e.textContent = c; e.dataset.c = c; e.dataset.ok = c === s ? 1 : 0; e.style.setProperty('--h', i * 61); air.appendChild(e); const b = { e, x: (i + .5) * W / 6, y: H * (.25 + .5 * ((i * 5) % 6) / 5), v: 16 + rint(0, 16), p: i }; e.addEventListener('click', () => { if (e.dataset.off) return; if (c === s) { mark(s, first); set.length = 0; g.good(`對了！這是 ${s}。`); air.querySelectorAll('.zb-bub').forEach(q => { q.dataset.off = 1; if (q !== e) q.style.opacity = .25; }); e.classList.add('pop'); n++; g.after(800, ask); } else { first = false; e.dataset.off = 1; e.style.opacity = .3; g.miss(`這是 ${c}（${ex(BY[c]).w}），再聽一次！`); g.after(500, () => g.talk(sayOf(s))); } }); return b; });
      };
      g.loop(dt => { const W = air.clientWidth, H = air.clientHeight, w = Math.min(92, W / 6.4); B.forEach(b => { b.y -= b.v * dt; if (b.y < -w / 2) b.y = H + w / 2; b.p += dt; b.e.style.width = b.e.style.height = w + 'px'; b.e.style.transform = `translate(${b.x / 1 - w / 2 + Math.sin(b.p) * 6}px,${b.y - w / 2}px)`; }); });
      ask();
    };
  }
  function pTrain(g) {
    const seg = ['ㄅㄆㄇㄈㄉㄊㄋㄌ', 'ㄍㄎㄏㄐㄑㄒ', 'ㄓㄔㄕㄖㄗㄘㄙ', 'ㄧㄨㄩㄚㄛㄜㄝ', 'ㄞㄟㄠㄡㄢㄣㄤㄥㄦ']; let k = 0;
    const go = () => {
      if (k >= seg.length) { g.finish(starsBy(g.misses, 2, 7)); return; }
      const S = seg[k].split(''); let n = 0;
      init2(`<div class="lk-prog">第 ${k + 1}／5 列火車：照順序點，讓符號坐上車</div><div class="zb-train"><span>🚂</span>${S.map((s, i) => `<i data-c="${i}">${i + 1}</i>`).join('')}</div><div class="lk-items">${shuffle(S).map(s => `<button class="zb-key" style="--kc:${col(s)}" data-t="${s}">${s}</button>`).join('')}</div>`);
      g.qa('[data-t]').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.t === S[n]) { const c = g.q(`[data-c="${n}"]`); c.textContent = S[n]; c.className = 'in'; b.remove(); g.talk(BY[S[n]].c); g.good(''); n++; if (n >= S.length) { k++; g.say('🚂 嗚～這列火車出發囉！', 'good'); g.next(k < seg.length ? '下一列火車 ▶' : '看成績 ▶', go); } }
        else { g.miss(n ? `${S[n - 1]} 的後面不是 ${b.dataset.t}，在心裡唸一次：${S.slice(0, n).join('')}…` : `這一列從 ${S[0]} 開始。`); b.classList.add('lk-shake'); setTimeout(() => b.classList.remove('lk-shake'), 420); }
      }));
    };
    const init2 = h => { g.body.innerHTML = h; }; go();
  }
  function pSort(g) {
    init(g); const items = shuffle(I).slice(0, 6).concat(M, shuffle(F).slice(0, 6)).map(s => ({ id: 's' + s, name: `<span style="font-size:1.8rem">${s}</span>`, bin: BY[s].k, why: `${s} 是${KN[BY[s].k][0]}。`, hint: `${s} 不是這一家的。聲符站前面、韻符站後面，介符只有 ㄧㄨㄩ 三個。` }));
    g.sorter(g.q('#zbQ'), items, ['i', 'm', 'f'].map(k => ({ id: k, name: KN[k][0], sub: KN[k][2], color: KN[k][1] })), () => g.finish(starsBy(g.misses, 1, 4)));
  }
  function pFlip(g) {
    const used = [], S = []; shuffle(SY).forEach(x => { const w = ex(x); if (S.length < 6 && !used.includes(w.p) && !S.some(q => w.z.join('').includes(q.s) || q.w.z.join('').includes(x.s))) { used.push(w.p); S.push({ s: x.s, w }); } });
    const cards = shuffle([].concat(...S.map(q => [{ id: q.s, h: big(q.s, 2.8) }, { id: q.s, h: `<span style="font-size:2.3rem">${q.w.p}</span><br><small>${q.w.w}</small>` }]))); let op = [], ok = 0, lock = false, tr = 0;
    init(g, `<div class="lk-prog">翻兩張：符號和「名字裡有它」的圖，配成一對　<span id="zbN"></span></div><div class="zb-flip">${cards.map((c, i) => `<button class="zb-card" data-i="${i}" data-p="${c.id}"><span class="bk">🐾</span><span class="fr">${c.h}</span></button>`).join('')}</div>`);
    g.on(g.body, 'click', '.zb-card', t => {
      if (lock || t.classList.contains('up')) return; t.classList.add('up'); g.snd('tap'); op.push(t); if (op.length < 2) return; tr++; g.q('#zbN').textContent = `翻了 ${tr} 次`;
      const [a, b] = op; op = [];
      if (a.dataset.p === b.dataset.p) { ok++; [a, b].forEach(x => x.classList.add('ok')); mark(a.dataset.p, true); g.good(`${a.dataset.p} 配對成功！`); g.talk(sayOf(a.dataset.p)); if (ok === 6) { g.misses = Math.max(0, tr - 6); g.after(900, () => g.finish(tr <= 14 ? 3 : tr <= 20 ? 2 : 1)); } }
      else { lock = true; g.say('不是一對，記住它們的位置喔！', 'warn'); g.after(1000, () => { a.classList.remove('up'); b.classList.remove('up'); lock = false; }); }
    });
  }
  const pWrite = pool => g => {
    const L = shuffle(pool).slice(0, 6); let k = 0;
    const go = () => { if (k >= L.length) { g.finish(starsBy(g.misses, 2, 6)); return; } const s = L[k]; g.body.innerHTML = `<div class="lk-prog">第 ${k + 1}／6 個　請寫「${big(s, 1.8)}」（${ST[s].length} 筆）</div>${board('zbW', 380)}`; g.talk(sayOf(s)); g.say('想一想：第一筆從哪裡開始？'); trace(g, g.q('#zbW'), s, { done: () => { k++; g.say(`✅ 「${s}」寫好了！`, 'good'); g.snd('hit'); g.next(k < L.length ? '寫下一個 ▶' : '看成績 ▶', go); } }); }; go();
  };
  // 拼音積木
  const pBuild = (pool, n) => g => {
    const L = shuffle(pool).slice(0, n); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 2, 6)); return; }
      const [p, c, z] = L[k], o = parse(z), ks = ['i', 'm', 'f'].filter(x => o[x]).concat('t'), v = {}; let clean = true;
      const nm = { i: '聲符', m: '介符', f: '韻符', t: '聲調' }, opt = { t: TS.slice(0, 4) }; ks.forEach(x => { if (x !== 't') opt[x] = shuffle([o[x]].concat(others(o[x], x === 'i' ? I : x === 'm' ? M : F, x === 'm' ? 2 : 4))); });
      const draw = () => {
        g.q('#zbQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／${n} 題</div><div class="zb-bd"><div><div style="font-size:4.4rem;line-height:1.1">${p}</div>${sayB(c, '🔊 ' + c)}</div><div class="zb-slots">${ks.map(x => `<span class="${x}${v[x] != null ? ' in' : ''}">${v[x] == null ? nm[x] : x === 't' ? v[x] || 'ˉ' : v[x]}</span>`).join('')}</div></div>
          ${ks.map(x => `<div class="zb-row"><b>${nm[x]}</b>${opt[x].map(s => `<button class="zb-key${v[x] === s ? ' on' : ''}${x === 't' ? ' tn' : ''}" style="--kc:${x === 't' ? '#7048e8' : KN[x][1]}" data-x="${x}" data-v="${s}">${x === 't' ? `${s || 'ˉ'}<small>${TN[s]}</small>` : s}</button>`).join('')}</div>`).join('')}</div>`;
      };
      const pick = t => {
        const x = t.dataset.x; v[x] = t.dataset.v; g.snd('tap'); draw(); if (ks.some(y => v[y] == null)) return;
        const bad = ks.filter(y => v[y] !== o[y]);
        if (!bad.length) { g.q('#zbQ').querySelectorAll('.zb-key').forEach(b => { b.disabled = true; }); mark(o.b, clean); g.good(`「${c}」＝ ${ks.filter(y => y !== 't').map(y => o[y]).join('＋')}，${TN[o.t]}！`); g.talk([c]); k++; g.next(k < L.length ? '下一題 ▶' : '看成績 ▶', go); }
        else { clean = false; g.miss(`${bad.map(y => nm[y]).join('、')}不對，再唸一次「${c}」。`); bad.forEach(y => { delete v[y]; }); draw(); g.talk(c); }
      };
      g.pickB = pick; draw(); g.talk(c);
    };
    g.on(g.body, 'click', '[data-x]', t => { if (!t.disabled) g.pickB(t); }); go();
  };
  function pComb(g) {
    init(g); const L = shuffle(HE.filter(h => h[0] !== 'ㄧㄛ' && h[0] !== 'ㄧㄞ')).slice(0, 10); let r = 0;
    const go = () => { g.q('#zbQ').innerHTML = `<div class="lk-prog">第 ${r + 1}／2 回合：左邊的結合韻，藏在右邊哪個字裡？</div><div id="zbPr"></div>`; g.pairs(g.q('#zbPr'), L.slice(r * 5, r * 5 + 5).map(h => ({ id: h[0], a: `${h[0][0]}＋${h[0][1]} ＝ <b style="font-size:1.4rem">${h[0]}</b>`, b: `<span style="font-size:1.6rem">${h[1]}</span> ${h[2]}`, why: `「${h[2]}」是 ${h[3]}，裡面有 ${h[0]}。`, hint: '唸慢一點，聽聽看尾巴是哪兩個音黏在一起。' })), () => { r++; if (r < 2) g.next('第 2 回合 ▶', go); else g.finish(starsBy(g.misses, 1, 4)); }); }; go();
  }
  // 聲調放哪裡
  function pMark(g) {
    const L = shuffle([['🐴', '馬', 'ㄇㄚˇ'], ['🐟', '魚', 'ㄩˊ'], ['🐘', '象', 'ㄒㄧㄤˋ'], ['🌳', '樹', 'ㄕㄨˋ'], ['💧', '水', 'ㄕㄨㄟˇ'], ['🐻', '熊', 'ㄒㄩㄥˊ']]).slice(0, 4).concat([['👩', '媽（媽媽的第二個字）', 'ㄇㄚ˙'], ['🐰', '子（兔子的子）', 'ㄗ˙']]); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 1, 3)); return; }
      const [p, c, z] = L[k], o = parse(z), S = o.b.split(''), n = S.length, y0 = 86, dy = 74, light = o.t === '˙', x0 = 130;
      const spots = [['top', x0, 30]].concat(S.map((s, i) => ['r' + i, x0 + 62, y0 + i * dy - 6]), [['bot', x0, y0 + n * dy + 4]]);
      const right = light ? 'top' : 'r' + (n - 1);
      g.q('#zbQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／${L.length} 題</div><div>${p}「${c}」是<b>${TN[o.t]}</b>，「<b style="font-size:1.6rem">${o.t}</b>」要放在哪裡？點一個圓圈。</div><svg viewBox="0 0 260 ${y0 + n * dy + 30}" style="width:100%;max-width:300px;display:block;margin:0 auto">${S.map((s, i) => `<text x="${x0}" y="${y0 + i * dy + 24}" text-anchor="middle" font-size="58" font-weight="900" fill="#4e342e">${s}</text>`).join('')}${spots.map(q => `<g data-sp="${q[0]}" role="button" tabindex="0" style="cursor:pointer"><circle cx="${q[1]}" cy="${q[2]}" r="21" fill="#fff8e1" stroke="#f9a825" stroke-width="3" stroke-dasharray="5 4"/><circle cx="${q[1]}" cy="${q[2]}" r="5" fill="#f9a825"/></g>`).join('')}</svg></div>`;
      let over = false;
      g.q('#zbQ').querySelectorAll('[data-sp]').forEach(e => e.addEventListener('click', () => {
        if (over) return; if (e.dataset.sp === right) { over = true; const c0 = e.querySelector('circle'); e.innerHTML = `<text x="${c0.getAttribute('cx')}" y="${+c0.getAttribute('cy') + 20}" text-anchor="middle" font-size="52" font-weight="900" fill="#d6336c">${o.t}</text>`; g.good(light ? '輕聲的小點點，要點在最上面！' : `${TN[o.t]}要放在最後一個符號「${S[n - 1]}」的右上角。`); k++; g.next(k < L.length ? '下一題 ▶' : '看成績 ▶', go); }
        else g.miss(light ? '輕聲很特別，它的家在最上面。' : '二、三、四聲都住在「最後一個符號」的右上角。');
      }));
    }; go();
  }
  function pEye(g) {
    const L = shuffle(EYE).slice(0, 6).map(p => shuffle(p)); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 1, 4)); return; }
      const [a, b] = L[k], n = rint(4, 6), cells = shuffle(Array(n).fill(a).concat(Array(16 - n).fill(b))); let f = 0;
      g.q('#zbQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／6 回合</div>把所有的「${big(a, 2.2)}」都找出來！（一共 ${n} 個，還有 <b id="zbLf">${n}</b> 個）<div class="zb-eye">${cells.map(c => `<button data-e="${c}" style="transform:rotate(${rint(-9, 9)}deg)">${c}</button>`).join('')}</div></div>`;
      g.q('#zbQ').querySelectorAll('[data-e]').forEach(e => e.addEventListener('click', () => { if (e.classList.contains('ok')) return; if (e.dataset.e === a) { e.classList.add('ok'); f++; g.snd('hit'); g.q('#zbLf').textContent = n - f; if (f >= n) { mark(a, true); g.good(`眼睛好利！${a}（${ex(BY[a]).w}）和 ${b}（${ex(BY[b]).w}）不一樣喔。`); k++; g.next(k < L.length ? '下一回合 ▶' : '看成績 ▶', go); } } else { mark(a + b, false); g.miss(`這個是 ${b}（${ex(BY[b]).w}），不是 ${a}（${ex(BY[a]).w}）。`); e.classList.add('lk-shake'); setTimeout(() => e.classList.remove('lk-shake'), 420); } }));
    }; go();
  }
  // 抓錯注音
  function pFix(g) {
    const all = shuffle(WORDS().filter(w => w.w.length <= 2)).slice(0, 8); let k = 0; init(g);
    const go = () => {
      if (k >= all.length) { g.finish(starsBy(g.misses, 2, 6)); return; }
      const w = all[k], at = rint(0, w.z.length - 1), b = parse(w.z[at]).b, j = rint(0, b.length - 1), s = b[j], x = MIX[s].split('').find(c => BY[c].k === BY[s].k) || MIX[s][0], bad = w.z.map((z, i) => i === at ? z.slice(0, j) + x + z.slice(j + 1) : z); let first = true;
      g.q('#zbQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／${all.length} 題</div><div style="font-size:3.6rem;line-height:1.1">${w.p}</div><div>有一個注音符號寫錯了，把它點出來！</div><div class="zb-fix">${bad.map((z, i) => `<span class="zw"><span class="zh">${w.w[i]}</span>${zv(z, true).replace(/data-sy="/g, `data-sy="${i}-`)}</span>`).join('')}</div>${sayB(w.w, '🔊 唸一次')}<div id="zbF"></div></div>`;
      g.q('#zbQ').querySelectorAll('[data-sy]').forEach(e => e.addEventListener('click', () => {
        if (g.q('#zbF').innerHTML) return;
        if (e.dataset.sy === `${at}-${j}`) { e.classList.add('bad'); g.good(`抓到了！${x} 寫錯了，應該換成誰？`); const op = shuffle([s].concat(others(s, BY[s].k === 'i' ? I : BY[s].k === 'm' ? M : F, 3).filter(c => c !== x).slice(0, 2))); g.q('#zbF').innerHTML = `<div class="zb-row">${op.map(c => `<button class="zb-key" style="--kc:${col(s)}" data-o="${c}">${c}</button>`).join('')}</div>`; g.q('#zbF').querySelectorAll('[data-o]').forEach(o => o.addEventListener('click', () => { if (o.disabled) return; if (o.dataset.o === s) { g.q('#zbF').querySelectorAll('button').forEach(q => { q.disabled = true; }); e.textContent = s; e.className = 'fixed'; mark(s, first); g.good(`修好了！「${w.w}」是 ${w.z.join(' ')}。`); k++; g.next(k < all.length ? '下一題 ▶' : '看成績 ▶', go); } else { first = false; o.disabled = true; g.miss('不是這個，再唸一次看看。'); } })); }
        else { first = false; g.miss('這個符號沒有錯，慢慢唸，再找找看。'); }
      }));
    }; go();
  }
  function pMole(g) {
    const W = [['i', '聲符'], ['f', '韻符'], ['m', '介符']]; let k = 0, hit = 0, sp = 0, H = [];
    init(g, `<div class="lk-ask" id="zbH"></div><div class="zb-mole">${Array.from({ length: 9 }, (_, i) => `<button data-m="${i}"><span></span></button>`).join('')}</div>`);
    const head = () => { g.q('#zbH').innerHTML = `<div class="lk-prog">第 ${k + 1}／3 回合</div>只能打 <b style="color:${KN[W[k][0]][1]};font-size:1.4rem">${W[k][1]}</b> 的地鼠！　🔨 ${hit}／8`; };
    H = g.qa('[data-m]').map(e => ({ e, t: 0, s: '' }));
    const up = h => { const good = Math.random() < .55 || !H.some(x => x.s && BY[x.s].k === W[k][0]), ks = good ? [W[k][0]] : ['i', 'm', 'f'].filter(x => x !== W[k][0]); const p = shuffle(SY.filter(x => ks.includes(x.k)).map(x => x.s)); h.s = p.find(c => !H.some(x => x.s === c)) || p[0]; h.t = 2.6; h.e.firstChild.textContent = h.s; h.e.dataset.ok = BY[h.s].k === W[k][0] ? 1 : 0; h.e.classList.add('up'); };
    const down = h => { h.s = ''; h.t = 0; h.e.classList.remove('up'); h.e.dataset.ok = 0; };
    let rest = false;
    H.forEach(h => h.e.addEventListener('click', () => { if (!h.s || rest) return; const s = h.s; if (BY[s].k === W[k][0]) { hit++; g.snd('hit'); g.say(`✅ ${s} 是${W[k][1]}！`, 'good'); down(h); if (hit >= 8) { rest = true; H.forEach(down); k++; if (k >= 3) { g.unloop(); g.after(500, () => g.finish(starsBy(g.misses, 2, 6))); } else g.next('下一回合 ▶', () => { hit = 0; rest = false; head(); }); return; } head(); } else { g.miss(`${s} 是${KN[BY[s].k][0]}，不能打！`); down(h); } }));
    head(); g.loop(dt => { if (rest) return; sp -= dt; H.forEach(h => { if (h.s) { h.t -= dt; if (h.t <= 0) down(h); } }); if (sp <= 0) { sp = .75; const e = H.filter(h => !h.s); if (e.length > 4) up(e[rint(0, e.length - 1)]); } });
  }
  // 大魔王
  const boss = (hp, hurt) => `<svg viewBox="0 0 240 180" style="width:210px"><ellipse cx="120" cy="166" rx="74" ry="10" fill="#0002"/><path d="M40 150 Q20 60 78 42 L70 14 L102 34 Q120 28 138 34 L170 14 L162 42 Q220 60 200 150 Q184 168 170 150 Q154 170 138 152 Q120 172 102 152 Q86 170 70 150 Q56 168 40 150Z" fill="${hurt ? '#ff8787' : '#845ef7'}" stroke="#4c2f92" stroke-width="5" stroke-linejoin="round"/><circle cx="92" cy="86" r="19" fill="#fff"/><circle cx="148" cy="86" r="19" fill="#fff"/><circle cx="95" cy="${hurt ? 92 : 88}" r="8" fill="#212529"/><circle cx="145" cy="${hurt ? 92 : 88}" r="8" fill="#212529"/><path d="${hp > 4 ? 'M84 122 Q120 150 156 122' : 'M88 138 Q120 112 152 138'}" fill="none" stroke="#4c2f92" stroke-width="7" stroke-linecap="round"/></svg>`;
  function pBoss(g) {
    const all = WORDS(), N = 12, s = shuffle(SY.map(x => x.s)), hs = shuffle(I.concat(M).filter(HEAR));
    const none = { q: '哪一個聲符，不用接別人，自己加上聲調就能變成一個音？', ch: shuffle(['ㄕ', 'ㄗ', 'ㄔ', 'ㄙ', 'ㄓ']).slice(0, 1).concat(['ㄅ', 'ㄎ', 'ㄌ']).map(c => big(c, 2.4)), why: 'ㄓㄔㄕㄖㄗㄘㄙ 七個聲符可以自己成為一個音，像「詩」是 ㄕ、「字」是 ㄗˋ。' };
    const p3 = shuffle(P3)[0], c3 = parse(p3[2]);
    const pin = { q: `哪一個是「${p3[1]}」的注音？<br>${sayB(p3[1], '🔊 ' + p3[1])}`, pic: pic({ p: p3[0] }), ch: [p3[2], p3[2].replace(c3.f, others(c3.f, F, 1)[0]), p3[2].replace(c3.i, others(c3.i, I, 1)[0])].map(z => `<span style="font-size:1.6rem">${zv(z)}</span>`), why: `「${p3[1]}」是 ${p3[2]}。`, sy: c3.b };
    const L = shuffle([qHead(s[0]), qHead(s[1]), qPic(s[2]), qPic(s[3]), qTone(rint(0, T4.length - 1)), qEar(EAR[rint(0, EAR.length - 1)]), qRead(all[rint(0, 20)], all), qRead(all[rint(21, all.length - 1)], all), none, pin,
      { q: '「˙」輕聲要寫在哪裡？（直的寫）', ch: ['最上面', '最後一個符號的右上角', '最下面'], why: '輕聲的小點點，點在最上面。' }, qHead(hs[0])]);
    let hp = N; init(g, '<div class="zb-boss"><div id="zbM"></div><div style="flex:1"><b>👾 打錯音怪　體力 <span id="zbHp"></span></b><div class="md-bar" style="--lc:#e03131;margin-top:6px;height:18px"><i id="zbBar"></i></div><p class="lk-note">它最喜歡把注音弄亂！答對一題就打掉它一格體力。</p></div></div><div id="zbQ"></div>');
    const draw = h => { g.q('#zbM').innerHTML = boss(hp, h); g.q('#zbHp').textContent = `${hp}／${N}`; g.q('#zbBar').style.width = hp / N * 100 + '%'; }; draw();
    run(g, L, () => g.finish(starsBy(g.misses, 1, 4)), { last: '⚔️ 攻擊！', each: () => { hp--; draw(true); g.after(500, () => draw()); } });
  }

  const T = (id, ico, short, desc, learn, play, xp) => ({ id, ico, short, desc, learn, play, xp: xp || 8 });
  const mix4 = () => shuffle(SY.map(x => x.s));
  const TASKS = [
    T('zbB1', '🫧', '抓泡泡①聲符', '聽聲音，點破 ㄅ～ㄏ 的泡泡', 'ㄅㄆㄇㄈ、ㄉㄊㄋㄌ、ㄍㄎㄏ：聽清楚，每一個聲音都不一樣。', bubble(I.slice(0, 11))),
    T('zbB2', '🫧', '抓泡泡②聲符', '聽聲音，點破 ㄐ～ㄙ 的泡泡', 'ㄓㄔㄕㄖ 要翹舌，ㄗㄘㄙ 不翹舌。', bubble(I.slice(11))),
    T('zbB3', '🫧', '抓泡泡③介符韻符', '聽聲音，點破 ㄧㄨㄩ 和韻符的泡泡', '介符 ㄧㄨㄩ、韻符 ㄚㄛㄜ…，唸的時候注意嘴巴的形狀。', bubble(M.concat(F).filter(HEAR))),
    T('zbHd', '🖼️', '圖卡找符號', '看圖，找出名字裡的注音符號', '唸慢一點，就能聽出一個字是由哪些符號組成的。', g => { init(g); run(g, mix4().slice(0, 10).map((s, i) => i % 3 === 2 ? qPic(s) : qHead(s)), () => g.finish(starsBy(g.misses, 1, 4))); }),
    T('zbTr', '🚂', '注音小火車', '照順序排好 37 個注音符號', '會背注音順序，查字典就會很快！', pTrain, 10),
    T('zbSt', '🧺', '三個家族', '聲符、介符、韻符分一分', '聲符 21 個站前面、介符 3 個（ㄧㄨㄩ）、韻符 13 個站後面，一共 37 個。', pSort),
    T('zbFl', '🃏', '注音翻翻樂', '翻開卡片，符號和圖片配成一對', '把符號和一個熟悉的東西連在一起，最容易記住。', pFlip),
    T('zbW1', '✏️', '筆順小達人①', '照正確筆順寫 6 個聲符', '筆順原則：從上到下、從左到右。', pWrite(I), 10),
    T('zbW2', '✏️', '筆順小達人②', '照正確筆順寫 6 個介符、韻符', 'ㄅ、ㄋ、ㄑ、ㄧ、ㄟ、ㄣ、ㄥ 都是一筆就寫完。', pWrite(M.concat(F)), 10),
    T('zbP2', '🧱', '二拼積木', '聲符＋韻符，拼出圖片的音', '兩個符號拼在一起叫「二拼」，前面短、後面長。', pBuild(P2, 8), 10),
    T('zbHe', '🤝', '結合韻找朋友', 'ㄧㄨㄩ 和韻符手牽手', '介符＋韻符＝結合韻，一共 22 個，要唸成一個音。', pComb),
    T('zbP3', '🧱', '三拼積木', '聲符＋介符＋韻符，拼出圖片的音', '三個符號拼在一起叫「三拼」：先唸聲符，再接結合韻。', pBuild(P3, 8), 12),
    T('zbTn', '🎢', '聽聲調', '聽一聽，是平平的還是往下衝？', '一聲平、二聲揚、三聲拐彎、四聲降。', g => { init(g); run(g, shuffle(T4.map((_, i) => i)).slice(0, 10).map(qTone), () => g.finish(starsBy(g.misses, 1, 4))); }),
    T('zbMk', '📍', '聲調住哪裡', '把聲調符號放到正確的位置', '二、三、四聲在最後一個符號的右上角；輕聲在最上面；一聲不用寫。', pMark),
    T('zbEy', '👀', '火眼金睛', '找出長得很像的符號', '長得像的符號要比一比：有沒有出頭？有沒有轉彎？', pEye),
    T('zbEr', '👂', '順風耳', '分辨 ㄓㄗ、ㄋㄌ、ㄢㄤ、ㄣㄥ…', '分不清楚時，注意舌頭放在哪裡、嘴巴有沒有張開。', g => { init(g); run(g, K.pickQuiz(EAR.map(e => Object.assign({ k: e[0] }, { e })), 10).map(x => qEar(x.e)), () => g.finish(starsBy(g.misses, 1, 4))); }, 10),
    T('zbRd', '📖', '讀注音選圖', '不看國字，用注音讀出來', '看到注音，先唸聲符，再唸後面，最後加上聲調。', g => { init(g); const a = WORDS(); run(g, shuffle(a).slice(0, 10).map(w => qRead(w, a)), () => g.finish(starsBy(g.misses, 1, 4)), { pics: true }); }),
    T('zbFx', '🔧', '注音修理工', '找出寫錯的符號，把它修好', '寫完注音，再唸一次檢查，就能抓到錯誤。', pFix, 10),
    T('zbMl', '🔨', '注音打地鼠', '只能打指定家族的地鼠', '看一眼就知道是聲符、介符還是韻符，你的反應真快！', pMole),
    T('zbSn', '📜', '讀懂一句話', '讀注音句子，選出對的圖', '會讀注音，就算有不認識的國字，也能自己看書！', g => { init(g); run(g, shuffle(SEN).slice(0, 6).map(x => ({ q: '讀讀看，是哪一張圖？', pic: `<div class="zb-line" style="font-size:1.75rem;justify-content:center">${zw(x[0][0], x[0][1].split(' '), { noch: true })}</div>`, ch: x[1].map(e => `<span style="font-size:2.2rem">${e}</span>`), why: `這句話是「${x[0][0]}」。` })), () => g.finish(starsBy(g.misses, 0, 2))); }, 10),
    T('zbBs', '👾', '打敗錯音怪', '12 題綜合大冒險', '恭喜你成為注音小勇士！用注音可以查字典、打字、讀故事書。', pBoss, 15)
  ];
  const G = [{ h: '🌱 第一站：認識 37 個符號', ids: ['zbB1', 'zbB2', 'zbB3', 'zbHd', 'zbTr', 'zbSt', 'zbFl'] }, { h: '✏️ 第二站：寫得正確', ids: ['zbW1', 'zbW2', 'zbEy'] }, { h: '🧱 第三站：拼音和聲調', ids: ['zbP2', 'zbHe', 'zbP3', 'zbTn', 'zbMk'] }, { h: '🏰 第四站：會聽、會讀、會檢查', ids: ['zbEr', 'zbRd', 'zbFx', 'zbMl', 'zbSn', 'zbBs'] }];
  const order = [].concat(...G.map(x => x.ids)); TASKS.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  const okZ = z => { const p = parse(z); return p.i + p.m + p.f === p.b && (!!C()[z] || (p.t === '˙' && TS.some(t => C()[p.b + t]))); };
  const api = K.make({
    pre: '注音王國', voice: true, freeH: '📖 學一學（沒有分數，老師上課示範也好用）', groups: G, tasks: TASKS,
    intro: '跟著四站慢慢走：<b>認識符號 → 寫正確 → 拼音和聲調 → 會聽會讀</b>。聲音是電腦語音，每個符號旁邊也有<b>教育部真人發音</b>的連結。',
    frees: [
      { id: 'board', name: '🔤 注音點讀板', desc: '37 個符號點一點：聲音、嘴型、例子，還有熟不熟的小燈', tip: '點一個符號，聽聲音、看嘴型小撇步。', play: fBoard },
      { id: 'write', name: '✏️ 筆順小畫家', desc: '看筆順示範，再用手指寫寫看', tip: '先看示範，再按「✏️ 換我寫」。', play: fWrite },
      { id: 'pin', name: '🎰 拼音機', desc: '轉一轉聲符、介符、韻符、聲調，看看拼成什麼音', tip: '轉動四個輪子，拼出一個音！有些音國語裡沒有喔。', play: fPin },
      { id: 'tone', name: '🎢 聲調滑梯', desc: '同一個音，四個聲調變成四個不同的字', tip: '「湯、糖、躺、燙」只差在聲調！', play: fTone },
      { id: 'comb', name: '🤝 結合韻工廠', desc: 'ㄧㄨㄩ 家族，22 個結合韻全部都有', tip: '兩個符號黏在一起，變成一個新的音。', play: fComb },
      { id: 'book', name: '📚 注音小書', desc: '小兒歌和繞口令，點一句唸一句，可以把國字藏起來', tip: '先聽一次，再自己唸。會了以後，把國字藏起來試試看！', play: fBook },
      { id: 'weak', name: '💪 我的弱點複習', desc: '自動挑出你最常弄錯的符號，練 8 題', tip: '這裡會先出你最常弄錯的符號。', play: fWeak }
    ],
    css: { id: 'zbCss', text: `
.zv{display:inline-flex;align-items:center;font-style:normal;line-height:1;vertical-align:middle;font-weight:900}
.zv .zc{display:flex;flex-direction:column;align-items:center;line-height:1.05}.zv b{font-size:1em;display:block;width:1.1em;text-align:center}
.zv i{font-style:normal}.zv .zl{height:.45em;line-height:.6em;font-size:1.1em}.zv .zt{align-self:flex-end;width:.5em;margin-bottom:.45em;font-size:1em}
.zwd{display:inline-flex;flex-wrap:wrap;gap:.35em;align-items:center;justify-content:center}.zw{display:inline-flex;align-items:center;gap:.08em}.zw .zh{font-size:1.9em;line-height:1.1;font-weight:900}.zw .zv{font-size:.8em}
.zb-fix{font-size:1.7rem;display:flex;gap:18px;justify-content:center;margin:10px 0}.zb-fix .zv{font-size:1.15em}.zb-fix [data-sy]{cursor:pointer;border-radius:8px;padding:1px 3px;background:#fff8e1;margin:1px 0;min-width:1.4em}.zb-fix .bad{background:#ffc9c9;text-decoration:line-through}.zb-fix .fixed{background:#b2f2bb}
.zb-big{font-weight:900;line-height:1.1;display:inline-block}
.zb-say{flex:0 1 auto;padding:8px 16px}.zb-tip{flex:0 1 auto;color:#7a5a00;border-color:#ffe08a}.zb-tipx{display:inline-flex;align-items:center;background:#fff9db;border-radius:12px;padding:6px 12px;font-weight:800}
.zb-sec{border:2px solid var(--kc);border-radius:16px;padding:8px 10px;margin:6px 0;background:#fff}.zb-sec>b{color:var(--kc)}
.zb-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:7px;margin-top:5px}.zb-keys.sm{grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:5px}
.zb-key{position:relative;font-family:inherit;font-weight:900;font-size:1.7rem;line-height:1.2;color:var(--kc,#4e342e);background:#fff;border:3px solid var(--kc,#ccc);border-radius:14px;min-height:54px;min-width:54px;padding:4px;cursor:pointer}
.sm .zb-key{font-size:1.25rem;min-height:44px;min-width:0}.zb-key.wide{font-size:1.4rem}.zb-key.on{background:var(--kc);color:#fff}.zb-key:disabled{opacity:.55;cursor:default}.zb-key small{display:block;font-size:.78rem}
.zb-key[class*=" l"]::after{content:'';position:absolute;right:4px;bottom:4px;width:11px;height:11px;border-radius:50%;background:#dee2e6;border:1px solid #fff}.zb-key.l1::after{background:#fa5252}.zb-key.l2::after{background:#fcc419}.zb-key.l3::after{background:#40c057}
.zb-ex{display:grid;grid-template-columns:1fr 1fr;gap:8px}.zb-ex .lk-p{text-align:center}.zb-ex .zwd{font-size:1rem}
.zb-air{position:relative;height:min(52vh,400px);min-height:300px;border-radius:18px;overflow:hidden;background:linear-gradient(#d0ebff,#e3fafc 60%,#a5d8ff)}
.zb-bub{position:absolute;left:0;top:0;border-radius:50%;font-family:inherit;font-weight:900;font-size:2.2rem;color:#1b4b6b;cursor:pointer;border:3px solid #fff;background:radial-gradient(circle at 32% 28%,#fff 0 12%,hsla(var(--h),80%,82%,.85) 45%,hsla(var(--h),70%,72%,.75));padding:0;line-height:1}.zb-bub.pop{animation:zbPop .5s forwards}@keyframes zbPop{to{opacity:0;filter:blur(3px);scale:1.7}}
.zb-train{display:flex;flex-wrap:wrap;align-items:flex-end;gap:5px;justify-content:center;margin:14px 0;font-size:2.8rem}.zb-train i{font-style:normal;font-size:1.3rem;font-weight:900;color:#adb5bd;width:58px;height:56px;border:3px dashed #ced4da;border-radius:10px 10px 4px 4px;display:grid;place-items:center;background:#fff}.zb-train i.in{color:#fff;background:#e8590c;border:3px solid #a63c06;font-size:1.9rem}
.zb-flip{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;max-width:620px;margin:8px auto}.zb-card{font-family:inherit;font-weight:900;height:104px;border-radius:16px;border:3px solid #f783ac;background:#ffdeeb;cursor:pointer;color:#4e342e;line-height:1.15}.zb-card .fr{display:none}.zb-card .bk{font-size:2rem}.zb-card.up{background:#fff}.zb-card.up .fr{display:inline}.zb-card.up .bk{display:none}.zb-card.ok{border-color:#40c057;background:#ebfbee}
.zb-bd{display:flex;gap:20px;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:6px}.zb-slots{display:flex;gap:8px}.zb-slots span{width:74px;height:74px;border:3px dashed #adb5bd;border-radius:14px;display:grid;place-items:center;color:#868e96;font-size:1rem}.zb-slots .in{border-style:solid;font-size:2.4rem;color:#3b3229;background:#fff9db}
.zb-row{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:8px 0}.zb-row>b{width:3.2em}.zb-row .zb-key{min-width:62px}
.zb-eye{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:430px;margin:8px auto 0}.zb-eye button{font-family:inherit;font-weight:900;font-size:2.1rem;height:72px;border-radius:14px;border:3px solid #dee2e6;background:#fff;color:#3b3229;cursor:pointer}.zb-eye .ok{background:#b2f2bb;border-color:#2f9e44}
.zb-mole{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:520px;margin:8px auto;background:#a9d977;border-radius:20px;padding:12px}.zb-mole button{height:104px;border:0;border-radius:18px;overflow:hidden;position:relative;cursor:pointer;background:radial-gradient(ellipse at 50% 88%,#4e3420 0 38%,#8bc34a 40%);font-family:inherit}.zb-mole span{position:absolute;left:50%;bottom:8px;width:78px;height:82px;margin-left:-39px;border-radius:40px 40px 14px 14px;background:#b07b4f;border:4px solid #7a5230;color:#fff;font-size:2.3rem;font-weight:900;display:grid;place-items:center;transform:translateY(115%);transition:transform .16s;pointer-events:none}.zb-mole .up span{transform:none}
.zb-pin{display:flex;gap:16px;flex-wrap:wrap;align-items:stretch}.zb-wh{display:flex;gap:8px;flex:3 1 420px}.zb-col{flex:1;text-align:center;background:#fff0f6;border-radius:16px;padding:8px 6px}.zb-col .lk-b{width:100%;padding:4px}.zb-cell{font-size:3rem;font-weight:900;height:84px;display:grid;place-items:center;background:#fff;border-radius:12px;margin:6px 0;border:3px solid #faa2c1}.zb-col select{margin-top:6px;width:100%;min-height:40px;font:inherit;border-radius:10px}
.zb-out{flex:2 1 240px;text-align:center;font-weight:800;line-height:1.6;background:#fff;border:3px solid #faa2c1;border-radius:16px;padding:10px}.zb-res{display:flex;justify-content:center;align-items:center;gap:12px;font-size:2.4rem;min-height:130px}.zb-res .zb-ch{font-size:5rem;font-weight:900;line-height:1}.zb-res.no{opacity:.5}
.zb-tones{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.zb-tones .zwd{font-size:1.5rem}.zb-tones small{font-weight:700}
.zb-eq{display:flex;gap:8px;align-items:center;justify-content:center;font-size:1.6rem;margin-bottom:8px}
.zb-page{background:#fffdf5;border:3px solid #ffe8a3;border-radius:18px;padding:12px;margin-top:6px}.zb-line{display:flex;align-items:center;gap:10px;font-size:1.35rem;margin:8px 0;flex-wrap:wrap}
.zb-boss{display:flex;gap:14px;align-items:center;background:#f3f0ff;border-radius:18px;padding:8px 16px}.zb-boss .md-bar{display:block}
@media (max-width:560px){.zb-cell{font-size:2.2rem;height:64px}.zb-card{height:88px}.zb-slots span{width:58px;height:58px}.zb-row>b{width:100%}.zb-boss svg{width:120px!important}.zb-line{font-size:1.05rem}}` },
    check(e) {
      if (SY.length !== 37 || I.length !== 21 || F.length !== 13) e.push('符號數量不對');
      const cnt = { ㄅ: 1, ㄆ: 2, ㄇ: 2, ㄈ: 2, ㄉ: 2, ㄊ: 3, ㄋ: 1, ㄌ: 2, ㄍ: 2, ㄎ: 2, ㄏ: 2, ㄐ: 2, ㄑ: 1, ㄒ: 2, ㄓ: 4, ㄔ: 3, ㄕ: 3, ㄖ: 4, ㄗ: 2, ㄘ: 2, ㄙ: 2, ㄧ: 1, ㄨ: 2, ㄩ: 2, ㄚ: 3, ㄛ: 2, ㄜ: 2, ㄝ: 3, ㄞ: 3, ㄟ: 1, ㄠ: 3, ㄡ: 2, ㄢ: 2, ㄣ: 1, ㄤ: 3, ㄥ: 1, ㄦ: 2 };
      SY.forEach(x => { if (!ST[x.s] || ST[x.s].length !== cnt[x.s]) e.push('筆畫數 ' + x.s); x.w.forEach(w => { if (w.z.length !== w.w.length) e.push('例字 ' + w.w); if (!w.z[w.at].includes(x.s)) e.push(`${x.s} 的例子「${w.w}」沒有這個符號`); w.z.forEach(z => { if (!okZ(z)) e.push('音 ' + w.w + z); }); }); if (!MIX[x.s] || MIX[x.s].includes(x.s)) e.push('混淆 ' + x.s); });
      if (HE.length !== 22 || new Set(HE.map(h => h[0])).size !== 22) e.push('結合韻數量');
      HE.forEach(h => { if (!h[3].includes(h[0]) || !okZ(h[3])) e.push('結合韻 ' + h[0]); });
      P2.concat(P3).forEach(p => { if (!okZ(p[2])) e.push('拼音 ' + p[1]); }); if (P2.some(p => parse(p[2]).b.length !== 2) || P3.some(p => parse(p[2]).b.length !== 3)) e.push('二拼三拼長度');
      T4.forEach(t => t[1].split('').forEach((c, i) => { if (!okZ(t[0] + TS[i]) || !T4W[c] || !T4W[c].includes(c)) e.push('聲調 ' + c); }));
      EAR.forEach(x => [[x[1], x[2], x[3]], [x[4], x[5], x[6]]].forEach(y => { if (!okZ(y[1]) || !y[2].includes(y[0])) e.push('易混音 ' + y[0]); }));
      BOOK.forEach(b => b.L.forEach(l => { const z = l[1].split(' '); if (z.length !== l[0].length || !z.every(okZ)) e.push('小書 ' + l[0]); })); SEN.forEach(s => { const z = s[0][1].split(' '); if (z.length !== s[0][0].length || !z.every(okZ) || new Set(s[1]).size !== 4) e.push('句子 ' + s[0][0]); });
      for (let r = 0; r < 20; r++) { SY.forEach(x => { [qHead(x.s), qPic(x.s)].forEach(q => { if (q.ch.length < 3 || new Set(q.ch).size !== q.ch.length) e.push('出題 ' + x.s); }); }); EAR.forEach(x => { const q = qEar(x); if (new Set(q.ch).size !== 3) e.push('聽辨 ' + x[1]); }); }
    }
  });
  Object.assign(api._t, { PINS: P2.concat(P3).reduce((o, p) => { o[p[1]] = parse(p[2]); return o; }, {}), SY, ST, HE, T4, BOOK, SEN, parse, zv, sample, know, lvl });
  window.PuppyZhBpmf = api;
})();
