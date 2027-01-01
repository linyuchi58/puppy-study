// 《汪汪小精靈 學習小伙伴》🎶 範例歌曲（v3.174.0）：音樂創作、打擊樂教室共用。按了才下載。
// 只收年代久遠、可以自由使用的曲子（1929 年以前就發表的民謠、童謠、古典名曲），只放曲調、不放歌詞；改編和練習曲是這個專案自己寫的。
// 現代作曲家的課本歌曲有著作權，不能放進來（這個網站的程式是公開的）。老師、學生可以自己輸入、存在自己的作品裡。
// 寫法見 music_core.js 最上面。欄位：id、g 分類、n 歌名、s 一句介紹、ts 拍號、ks 調號、b 速度、i 樂器、c 譜號、m 每列小節數、x 歌譜
(function () {
  'use strict';
  const G = [['kid', '🐣', '兒歌和直笛入門'], ['folk', '🌏', '世界民謠'], ['fest', '🎄', '節日和慶祝'], ['cls', '🎻', '古典名曲'], ['ex', '🐶', '汪汪練習曲']];
  const L = [];
  const a = (g, id, n, s, ts, ks, b, i, x, o) => L.push(Object.assign({ g, id, n, s, ts, ks, b, i, c: 'T', m: 4, x }, o || {}));

  a('kid', 'twinkle', '小星星', '法國老童謠，莫札特也幫它寫過變奏', '4/4', 'C', 108, 'piano', 'c c g g|a a g2|f f e e|d d c2|g g f f|e e d2|g g f f|e e d2|c c g g|a a g2|f f e e|d d c2');
  a('kid', 'bee', '小蜜蜂', '德國童謠，大家一起勤做工', '4/4', 'C', 120, 'xylophone', 'g e e2|f d d2|c d e f|g g g2|g e e2|f d d2|c e g g|c1|d d d d|d e f2|e e e e|e f g2|g e e2|f d d2|c e g g|c1');
  a('kid', 'mary', '瑪莉有隻小綿羊', '美國童謠，只用到 4 個音', '4/4', 'C', 116, 'recorder', 'e d c d|e e e2|d d d2|e g g2|e d c d|e e e e|d d e d|c1');
  a('kid', 'buns', '熱麵包', '直笛第一首：只要會 Si、La、Sol', '4/4', 'G', 100, 'recorder', 'b a g2|b a g2|g8 g8 g8 g8 a8 a8 a8 a8|b a g2');
  a('kid', 'tigers', '兩隻老虎', '法國童謠，可以分組輪唱', '4/4', 'C', 116, 'piano', 'c d e c|c d e c|e f g2|e f g2|g8 a8 g8 f8 e c|g8 a8 g8 f8 e c|d g, c2|d g, c2');
  a('kid', 'frogs', '青蛙輪唱', '德國童謠，晚兩小節再加入就是輪唱', '4/4', 'C', 112, 'recorder', 'c d e f|e d c r|e f g a|g f e r|c{s} r c{s} r|c{s} r c{s} r|c8 c8 d8 d8 e8 e8 f8 f8|e d c r');
  a('kid', 'bridge', '倫敦鐵橋', '英國童謠，邊唱邊鑽山洞', '4/4', 'C', 120, 'glockenspiel', 'g. a8 g f|e f g2|d e f2|e f g2|g. a8 g f|e f g2|d2 g2|e c2.');
  a('kid', 'boat', '划船歌', '美國童謠，6/8 拍像船在搖', '6/8', 'C', 96, 'flute', 'c. c.|c d8 e.|e d8 e f8|g2.|c\'8 c\'8 c\'8 g8 g8 g8|e8 e8 e8 c8 c8 c8|g f8 e d8|c2.');
  a('kid', 'farm', '王老先生有塊地', '美國民謠，會冒出各種動物', '4/4', 'G', 126, 'piano', 'g g g d|e e d2|b b a a|g2. d|g g g d|e e d2|b b a a|g2. d8 d8|g g g d8 d8|g g g2|g8 g8 g g8 g8 g|g8 g8 g8 g8 g g|g g g d|e e d2|b b a a|g1');
  a('kid', 'oldman', '老先生敲敲敲', '英國數數兒歌', '2/4', 'C', 104, 'xylophone', 'g8 e8 g|g8 e8 g|a8 g8 f8 e8|d8 e8 f8 e16 f16|g8 c8 c16 c16 c8|c16 d16 e16 f16 g|g8 d8 d8 f8|e8 d8 c');
  a('kid', 'dell', '山谷裡的農夫', '英國、美國的圍圈圈遊戲歌', '6/8', 'G', 100, 'guitar', 'd8|g g8 g g8|g. r a8|b b8 b b8|b. r.|d\'. d\' e\'8|d\' b8 g a8|b b8 a a8|g. r.');
  a('kid', 'cuckoo', '布穀鳥', '德國童謠，Sol Mi 就是布穀的叫聲', '3/4', 'C', 132, 'recorder', 'g e r|g e r|d c d|c2 r|d d e|f d r|e e f|g e r|g e r|g e r|f e d|c2.');
  a('kid', 'together', '當我們同在一起', '曲調是德國老歌「親愛的奧古斯丁」', '3/4', 'G', 144, 'piano', 'd\'. e\'8 d\'8 c\'8|b g g|a d d|b g g|d\'. e\'8 d\'8 c\'8|b g g|a2 d|g2.');

  a('folk', 'spring', '春神來了', '德國民謠「鳥兒都回來了」', '4/4', 'C', 112, 'recorder', 'c. e8 g c\'|a c\'8 a8 g2|f. g8 e c|d2 c2|g g f f|e g8 e8 d2|g g f f|e g8 e8 d2|c. e8 g c\'|a c\'8 a8 g2|f. g8 e c|d2 c2');
  a('folk', 'jasmine', '茉莉花', '中國江南民謠，五聲音階', '4/4', 'C', 84, 'flute', 'e e8 g8 a8 c\'8 c\'8 a8|g g8 a8 g2|e e8 g8 a8 c\'8 c\'8 a8|g g8 a8 g2|g g g e8 g8|a a g2|e d8 e8 g e8 d8|c c8 d8 c2|e8 d8 c8 e8 d. e8|g a8 c\'8 g2|d e8 g8 d8 e8 c8 a,8|g,2 a, c|d. e8 c8 d8 c8 a,8|g,1');
  a('folk', 'sakura', '櫻花', '日本古謠，聽起來有一點點憂傷', '4/4', 'C', 72, 'music_box', 'a a b2|a a b2|a b c\' b|a b8 a8 f2|e c e f|e e8 c8 b,2|a b c\' b|a b8 a8 f2|e c e f|e e8 c8 b,2|a a b2|a a b2|e f b8 a8 f|e1');
  a('folk', 'farewell', '送別', '曲調是美國奧德威的「夢見家和母親」', '4/4', 'C', 76, 'violin', 'g e8 g8 c\'2|a c\' g2|g c8 d8 e d8 c8|d1|g e8 g8 c\'. b8|a c\' g2|g d8 e8 f. b,8|c1|a c\' c\'2|b a8 b8 c\'2|a8 b8 c\'8 a8 a8 g8 e8 c8|d1|g e8 g8 c\'. b8|a c\' g2|g d8 e8 f. b,8|c1');
  a('folk', 'auld', '驪歌', '蘇格蘭民謠，畢業典禮常聽到', '4/4', 'F', 84, 'violin', 'c|f. f8 f a|g. f8 g a|f. f8 a c\'|d\'2. d\'|c\'. a8 a f|g. f8 g a|f. d8 d c|f2. d\'|c\'. a8 a f|g. f8 g d\'|c\'. a8 a c\'|d\'2. d\'|c\'. a8 a f|g. f8 g a|f. d8 d c|f2.');
  a('folk', 'susanna', '噢！蘇珊娜', '美國福斯特作曲，節奏像騎馬', '4/4', 'C', 138, 'guitar', 'c8 d8|e g g. a8|g e c. d8|e e d c|d2. c8 d8|e g g. a8|g e c. d8|e e d d|c2. r|f2 f2|a a2 a|g g e c|d2. c8 d8|e g g. a8|g e c. d8|e e d d|c2. r');
  a('folk', 'swanee', '故鄉的親人', '美國福斯特作曲，思念家鄉', '4/4', 'C', 84, 'violin', 'e2 d8 c8 e8 d8|c c\' a8 c\'.|g2 e c|d1|e2 d8 c8 e8 d8|c c\' a8 c\'.|g e8. c16 d d|c1|b. c\'8 d\' g|g. a8 g8 c\'8 c\'|c\'8 a8 f8 a8 g2|e2 d8 c8 e8 d8|c c\' a8 c\'.|g e8. c16 d d|c1');
  a('folk', 'yankee', '洋基歌', '美國民謠，精神抖擻的進行曲', '2/4', 'F', 112, 'trumpet', 'f8 f8 g8 a8|f8 a8 g|f8 f8 g8 a8|f e|f8 f8 g8 a8|b8 a8 g8 f8|e8 c8 d8 e8|f f|d8. e16 d8 c8|d8 e8 f|c8. d16 c8 b,8|a, c|d8. e16 d8 c8|d8 e8 f8 d8|c8 f8 e8 g8|f f');
  a('folk', 'camp', '康城賽馬', '美國福斯特作曲，賽馬好熱鬧', '2/4', 'C', 108, 'trumpet', 'g8 g8 e8 g8|a8 g8 e|e8 d.|e8 d.|g8 g8 e8 g8|a8 g8 e|d e8 d8|c2');
  a('folk', 'saints', '聖者的行進', '美國老爵士樂團最愛的歌', '4/4', 'C', 160, 'trumpet', 'r c e f|g1|r c e f|g1|r c e f|g2 e2|c2 e2|d1|e2 e d|c2. c|e2 g g|f2 e f|g2 e2|c2 d2|c1');
  a('folk', 'bonnie', '我的邦妮', '蘇格蘭民謠，3/4 拍搖啊搖', '3/4', 'C', 126, 'guitar', 'g|e\'. d\'8 c\'|d\' c\' a|g e2|r2 g|e\'. d\'8 c\'|c\' b c\'|d\'2.|r2 g|e\'. d\'8 c\'|d\' c\' a|g e2|r2 g|a d\' c\'|b a b|c\'2.');
  a('folk', 'sleeves', '綠袖子', '英國四百多年前的老歌', '6/8', 'C', 96, 'recorder', 'a8|c\' d\'8 e\'8. ^f\'16 e\'8|d\' b8 g8. a16 b8|c\' a8 a8. ^g16 a8|b ^g8 e a8|c\' d\'8 e\'8. ^f\'16 e\'8|d\' b8 g8. a16 b8|c\'8. b16 a8 ^g8. ^f16 ^g8|a. a.|g\'. g\'8. ^f\'16 e\'8|d\' b8 g8. a16 b8|c\' a8 a8. ^g16 a8|b ^g8 e.|g\'. g\'8. ^f\'16 e\'8|d\' b8 g8. a16 b8|c\'8. b16 a8 ^g8. ^f16 ^g8|a. a.');
  a('folk', 'dragonfly', '紅蜻蜓', '日本山田耕筰 1927 年作曲', '3/4', 'F', 63, 'flute', 'c8 f8 f. g8|a8 c\'8 f\'8 d\'8 c\'|d8 f8 f g|a2.|a8 d\'8 c\'. d\'8|f\'8 d\'8 c\'8 d\'8 c\'8 a8|c\'8 a8 f8 a8 g8 f8|f2.');
  a('folk', 'home', '可愛的家', '英國畢夏普作曲，唱家的溫暖', '2/4', 'C', 72, 'violin', 'c8|e8. f16 f8. g16|g e8 g8|f8. e16 f8. d16|e. c8|e8. f16 f8. g16|g e8 g8|f8. e16 f8 d8|c. g8|c\'8. b16 a8. g16|g e8 g8|f8. e16 f8 d8|e. g8|c\'8. b16 a8. g16|g e8 g8|f8. e16 f8 d8|c2');

  a('fest', 'birthday', '生日快樂', '原本是 1893 年的「早安歌」', '3/4', 'F', 112, 'piano', 'c8. c16|d c f|e2 c8. c16|d c g|f2 c8. c16|c\' a f|e d b8. b16|a f g|f2.');
  a('fest', 'jingle', '鈴兒響叮噹', '美國 1857 年的雪橇歌', '4/4', 'C', 168, 'glockenspiel', 'e e e2|e e e2|e g c. d8|e1|f f f. f8|f e e e8 e8|e d d e|d2 g2|e e e2|e e e2|e g c. d8|e1|f f f. f8|f e e e8 e8|g g f d|c1');
  a('fest', 'silent', '平安夜', '奧地利 1818 年，第一次是用吉他伴奏', '6/8', 'C', 66, 'music_box', 'g8. a16 g8 e.|g8. a16 g8 e.|d\' d\'8 b.|c\' c\'8 g.|a a8 c\'8. b16 a8|g8. a16 g8 e.|a a8 c\'8. b16 a8|g8. a16 g8 e.|d\' d\'8 f\'8. d\'16 b8|c\'. e\'.|c\'8 g8 e8 g8. f16 d8|c2.');
  a('fest', 'tree', '聖誕樹', '德國民謠', '3/4', 'F', 104, 'glockenspiel', 'c|f8. f16 f. g8|a8. a16 a. a8|g8 a8 b e|g f r8 c\'8|c\'8 a8 d\'. c\'8|c\'8 b8 b. b8|b8 g8 c\'. b8|b8 a8 a c|f8. f16 f. g8|a8. a16 a. a8|g8 a8 b e|g f');
  a('fest', 'joy2', '普世歡騰', '從高音 Do 一路走下來，就是一個音階', '2/4', 'C', 88, 'trumpet', 'c\' b8. a16|g. f8|e d|c. g8|a. a8|b. b8|c\'. c\'8|c\'8 b8 a8 g8|g8. f16 e8 c\'8|c\'8 b8 a8 g8|g8. f16 e8 e8|e8 e8 e8 e16 f16|g. f16 e16|d8 d8 d8 d16 e16|f. e16 d16|c8 c\' a8|g8. f16 e8 f8|e d|c2');
  a('fest', 'wedding', '婚禮進行曲', '德國華格納的歌劇《羅恩格林》', '2/4', 'F', 76, 'trumpet', 'c f8. f16|f2|c g8. e16|f2|c f8. b16|b a8. g16|f e8. f16|g2|c f8. f16|f2|c g8. e16|f2|c f8. a16|c\' a8. f16|d g8. a16|f2');

  a('cls', 'joy', '歡樂頌', '貝多芬第九號交響曲，那時他已經聽不見了', '4/4', 'C', 116, 'piano', 'e e f g|g f e d|c c d e|e. d8 d2|e e f g|g f e d|c c d e|d. c8 c2|d d e c|d e8 f8 e c|d e8 f8 e d|c d g,2|e e f g|g f e d|c c d e|d. c8 c2');
  a('cls', 'minuet', 'G 大調小步舞曲', '巴哈送給太太的樂譜本裡的曲子，左手也有喔', '3/4', 'G', 120, 'piano', 'd\' g8 a8 b8 c\'8|d\' g g|e\' c\'8 d\'8 e\'8 f\'8|g\' g g|c\' d\'8 c\'8 b8 a8|b c\'8 b8 a8 g8|f g8 a8 b8 g8|a2.|d\' g8 a8 b8 c\'8|d\' g g|e\' c\'8 d\'8 e\'8 f\'8|g\' g g|c\' d\'8 c\'8 b8 a8|b c\'8 b8 a8 g8|a b8 a8 g8 f8|g2.//g,2 a,|b,2.|c2.|b,2.|a,2.|g,2.|d b, g,|d d,8 c8 b,8 a,8|b,2 a,|g, b, g,|c2.|b, c8 b,8 a,8 g,8|a,2 f,|g,2 b,|c d d,|g,2.', { c: 'G' });
  a('cls', 'surprise', '驚愕交響曲', '海頓偷偷放了一個超大聲，嚇醒打瞌睡的人', '2/4', 'C', 88, 'violin', 'c8{s:p} c8{s} e8{s} e8{s}|g8{s} g8{s} e|f8{s} f8{s} d8{s} d8{s}|b,8{s} b,8{s} g,|c8{s:pp} c8{s} e8{s} e8{s}|g8{s} g8{s} e|c\'8{s} c\'8{s} ^f8{s} ^f8{s}|g{a:ff} r');
  a('cls', 'largo', '新世界：念故鄉', '德弗札克在美國想家時寫的', '4/4', 'C', 60, 'flute', 'e8. g16 g2.|e8. d16 c2.|d8. e16 g8. e16 d2|r1|e8. g16 g2.|e8. d16 c2.|d8. e16 d8. c16 c2|r1|a8. c\'16 c\'2.|b8 g8 a2.|a8 c\'8 b8 g8 a2|e8. g16 g2.|e8. d16 c2.|d8. e16 d8. c16 c2');
  a('cls', 'lullaby', '搖籃曲', '布拉姆斯送給朋友寶寶的禮物', '3/4', 'C', 80, 'music_box', 'e8 e8|g. e8 e|g2 e8 g8|c\' b. a8|a g d8 e8|f d d8 e8|f2 d8 f8|b8 a8 g b|c\'2 c8 c8|c\'2 a8 f8|g2 e8 c8|f g a|g2 c8 c8|c\'2 a8 f8|g2 e8 c8|f e d|c2.');
  a('cls', 'spring4', '四季：春', '韋瓦第用小提琴畫出春天', '4/4', 'C', 104, 'violin', 'c\'8{:f}|e\'8 e\'8 e\'8 d\'16 c\'16 g\'. g\'16 f\'16|e\'8 e\'8 e\'8 d\'16 c\'16 g\'. g\'16 f\'16|e\'8 f\'16 g\'16 f\'8 e\'8 d\'. c\'8{:p}|e\'8 e\'8 e\'8 d\'16 c\'16 g\'. g\'16 f\'16|e\'8 e\'8 e\'8 d\'16 c\'16 g\'. g\'16 f\'16|e\'8 f\'16 g\'16 f\'8 e\'8 d\'.');
  a('cls', 'night', '小夜曲', '莫札特寫的開場號角，大家都聽過', '4/4', 'G', 132, 'violin', 'g{:f} r8 d8 g r8 d8|g8 d8 g8 b8 d\' r|c\' r8 a8 c\' r8 a8|c\'8 a8 f8 a8 d r');
  a('cls', 'elise', '給愛麗絲', '貝多芬作曲，垃圾車也會唱', '3/8', 'C', 66, 'piano', 'e\'16 ^d\'16|e\'16 ^d\'16 e\'16 b16 =d\'16 c\'16|a8 r16 c16 e16 a16|b8 r16 e16 ^g16 b16|c\'8 r16 e16 e\'16 ^d\'16|e\'16 ^d\'16 e\'16 b16 =d\'16 c\'16|a8 r16 c16 e16 a16|b8 r16 e16 c\'16 b16|a.');
  a('cls', 'canon', '卡農', '帕海貝爾作曲，低音一直重複同樣 8 個音', '4/4', 'C', 76, 'music_box', 'e\'2 d\'2|c\'2 b2|a2 g2|a2 b2|e\' g\' d\' f\'|c\' e\' b d\'|a c\' g e|a f b g|c\'1//c2 g,2|a,2 e,2|f,2 c,2|f,2 g,2|c2 g,2|a,2 e,2|f,2 c,2|f,2 g,2|c,1', { c: 'G' });
  a('cls', 'cancan', '天堂與地獄', '奧芬巴哈的康康舞曲，運動會必放', '2/4', 'C', 138, 'xylophone', '<rs>c2|d8 f8 e8 d8|g g|g8 a8 e8 f8|d d|d8 f8 e8 d8|c8 c\'8 b8 a8|<re>g8 f8 e8 d8|c c\'|c r');
  a('cls', 'tell', '威廉泰爾序曲', '羅西尼作曲，像一大群馬跑過來', '2/4', 'G', 138, 'trumpet', 'd16 d16|d8 d16 d16 d8 d16 d16|g8 a8 b8 d16 d16|d8 d16 d16 g8 b16 b16|a8 f8 d8 d16 d16|d8 d16 d16 d8 d16 d16|g8 a8 b8 g16 b16|d\' d\'16 c\'16 b16 a16|g8 b8 g8');
  a('cls', 'danube', '藍色多瑙河', '小約翰史特勞斯的圓舞曲，跟著轉圈圈', '3/4', 'C', 168, 'violin', 'c|c e g|g2 g\'|g\' r e\'|e\' r c|c e g|g2 g\'|g\' r f\'|f\' r b,|b, d a|a2 a\'|a\' r f\'|f\' r b,|b, d a|a2 a\'|a\' r e\'|e\' r c|c\' r2');
  a('cls', 'swan', '天鵝湖', '柴可夫斯基的芭蕾舞曲', '4/4', 'C', 84, 'violin', 'e\'2 a8 b8 c\'8 d\'8|e\'. c\'8 e\'. c\'8|e\'. a8 c\'8 a8 f8 c\'8|a2 r8 d\'8 c\'8 b8|e\'2 a8 b8 c\'8 d\'8|e\'. c\'8 e\'. c\'8|e\'. a8 c\'8 a8 f8 c\'8|a1{f}');

  a('ex', 'scale', '音階上上下下', 'Do 到高音 Do，像爬樓梯', '4/4', 'C', 96, 'piano', 'c d e f|g a b c\'|c\' b a g|f e d c');
  a('ex', 'scaleg', 'G 大調音階', 'Fa 要升高，聽起來才順', '4/4', 'G', 96, 'recorder', 'g a b c\'|d\' e\' f\' g\'|g\' f\' e\' d\'|c\' b a g');
  a('ex', 'scalef', 'F 大調音階', 'Si 要降低，聽起來才順', '4/4', 'F', 96, 'recorder', 'f g a b|c\' d\' e\' f\'|f\' e\' d\' c\'|b a g f');
  a('ex', 'bass', '低音譜號散步', '認識低音譜號，像大狗慢慢走', '4/4', 'C', 92, 'piano', 'c, d, e, f,|g, a, b, c|c g, e, g,|c b, a, g,|f, a, c a,|g, b, g, f,|e, g, d, g,|c,1', { c: 'B' });
  a('ex', 'rhythm', '節奏闖關', '從全音符到三連音，一次練完', '4/4', 'C', 84, 'xylophone', 'c1|e2 g2|c e g e|c8 c8 e8 e8 g8 g8 e8 e8|c16 c16 c16 c16 e16 e16 e16 e16 g g|c8t d8t e8t f8t g8t a8t g8t f8t e8t d|c. d8 e. f8|g8 g g8 a8 a a8|g r e r|c8 r8 c8 r8 c2');
  a('ex', 'mood', '表情變變變', '同一段音樂，大聲小聲、跳跳黏黏都不一樣', '4/4', 'C', 104, 'violin', 'c{s:p} e{s} g{s} e{s}|f{s} a{s} g2|c{(:mf} e{(} g{(} e|f{(} a g2|c{:p<} d e f|g{:f} a b c\'|c\'{a:f>} b a g|e{:p} d c2{f}');
  a('ex', 'walk', '汪汪散步曲', '高音是小狗、低音是大狗，一起去散步', '4/4', 'C', 116, 'piano', '<rs>e{s} g{s} c\'8 b8 a8 g8|e{s} g{s} d2|f{s} a{s} c\'8 a8 f8 a8|<e1,re>g f8 e8 d2|<e2>g8 f8 e8 d8 c2//c, g, c, g,|c, g, b,, g,|f, c f, c|g, b, g, f,|g, g,, c,2', { c: 'G' });
  a('ex', 'rain', '下雨了', '滴滴答答，6/8 拍的小雨', '6/8', 'F', 88, 'music_box', 'c\'8{s} a8{s} f8{s} c\'8{s} a8{s} f8{s}|d\' b8 g.|b8{s} g8{s} e8{s} b8{s} g8{s} e8{s}|c\' a8 f.|a b8 c\' d\'8|f\' d\'8 c\'.|d\'8 c\'8 b8 a8 b8 g8|f2.');
  window.PuppySongs = { G, L };
})();
