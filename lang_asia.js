// 《汪汪小精靈 學習小伙伴》🌍 外語教室：日語教室、韓語教室、越南語教室（v3.172.0，老師 2027-01-01）、泰語教室（v3.181.0）
// 四間教室共用這一個檔的出題方法，畫面引擎在 lang.js。課有三種：
//   kana／jamo＝認字母（學一學可以描寫）、syl＝韓文拼字、item＝生活用語（單字、句子）、shop＝小魔王：汪汪商店（情境對話＋聽價錢）
// 生活用語一行一個：原文|唸法|中文|圖|諧音或小提醒。原文裡的 / 只用來切字卡，畫面上不會出現。
// 諧音只是幫忙記，不是標準發音；真正的聲音用裝置的語音。內容由 Claude 編寫，請懂日、韓、越、泰語的老師看過再大量使用。
(function () {
  'use strict';
  const { T, ROOMS } = window.PuppyLang, { esc, shuffle } = T;
  const rows = t => t.trim().split('\n').map(r => r.split('|')), uniq = a => [...new Set(a)];

  // ════════ 🇯🇵 日語 ════════
  // 字|羅馬字|從哪個漢字變來的|例字|唸法|中文|圖
  const HIRA = [['あ行', `
あ|a|安|あめ|ame|雨|🌧️
い|i|以|いぬ|inu|狗|🐶
う|u|宇|うみ|umi|海|🌊
え|e|衣|えき|eki|車站|🚉
お|o|於|おにぎり|onigiri|飯糰|🍙`], ['か行', `
か|ka|加|かさ|kasa|雨傘|☂️
き|ki|幾|きのこ|kinoko|香菇|🍄
く|ku|久|くるま|kuruma|車子|🚗
け|ke|計|けが|kega|受傷|🤕
こ|ko|己|こども|kodomo|小孩|🧒`], ['さ行', `
さ|sa|左|さかな|sakana|魚|🐟
し|shi|之|しか|shika|鹿|🦌
す|su|寸|すし|sushi|壽司|🍣
せ|se|世|せんせい|sensei|老師|👩‍🏫
そ|so|曾|そら|sora|天空|🌤️`], ['た行', `
た|ta|太|たこ|tako|章魚|🐙
ち|chi|知|ちず|chizu|地圖|🗺️
つ|tsu|川|つき|tsuki|月亮|🌙
て|te|天|て|te|手|✋
と|to|止|とり|tori|鳥|🐦`], ['な行', `
な|na|奈|なす|nasu|茄子|🍆
に|ni|仁|にじ|niji|彩虹|🌈
ぬ|nu|奴|ぬいぐるみ|nuigurumi|布偶|🧸
ね|ne|祢|ねこ|neko|貓|🐱
の|no|乃|のみもの|nomimono|飲料|🥤`], ['は行', `
は|ha|波|はな|hana|花|🌸
ひ|hi|比|ひつじ|hitsuji|羊|🐑
ふ|fu|不|ふね|fune|船|🚢
へ|he|部|へび|hebi|蛇|🐍
ほ|ho|保|ほし|hoshi|星星|⭐`], ['ま行', `
ま|ma|末|まど|mado|窗戶|🪟
み|mi|美|みみ|mimi|耳朵|👂
む|mu|武|むし|mushi|蟲|🐛
め|me|女|め|me|眼睛|👁️
も|mo|毛|もも|momo|桃子|🍑`], ['ら行', `
ら|ra|良|らくだ|rakuda|駱駝|🐫
り|ri|利|りんご|ringo|蘋果|🍎
る|ru|留|さる|saru|猴子|🐒
れ|re|礼|れいぞうこ|reizōko|冰箱|🧊
ろ|ro|呂|ろうそく|rōsoku|蠟燭|🕯️`], ['や行、わ行', `
や|ya|也|やま|yama|山|⛰️
ゆ|yu|由|ゆき|yuki|雪|❄️
よ|yo|与|よる|yoru|晚上|🌃
わ|wa|和|わに|wani|鱷魚|🐊
を|o|遠|||（只放在詞的後面，唸起來和 お 一樣）|📖
ん|n|无|みかん|mikan|橘子|🍊`], ['兩點和圈圈', `
が|ga||かぎ|kagi|鑰匙|🔑
ぎ|gi||うさぎ|usagi|兔子|🐰
ぐ|gu||どうぐ|dōgu|工具|🧰
げ|ge||げた|geta|木屐|🩴
ご|go||りんご|ringo|蘋果|🍎
ざ|za||ひざ|hiza|膝蓋|🦵
じ|ji||にじ|niji|彩虹|🌈
ず|zu||みず|mizu|水|💧
ぞ|zo||ぞう|zō|大象|🐘
だ|da||だいこん|daikon|白蘿蔔|🥬
で|de||でんわ|denwa|電話|☎️
ど|do||まど|mado|窗戶|🪟
ば|ba||ばら|bara|玫瑰|🌹
び|bi||へび|hebi|蛇|🐍
ぶ|bu||ぶた|buta|豬|🐷
べ|be||べんとう|bentō|便當|🍱
ぼ|bo||ぼうし|bōshi|帽子|🧢
ぱ|pa||かんぱい|kanpai|乾杯|🥂
ぴ|pi||えんぴつ|enpitsu|鉛筆|✏️
ぷ|pu||てんぷら|tenpura|天婦羅|🍤`]];
  const KATA = [['ア行', `
ア|a|阿|アイス|aisu|冰淇淋|🍦
イ|i|伊|イルカ|iruka|海豚|🐬
ウ|u|宇|ウサギ|usagi|兔子|🐰
エ|e|江|エレベーター|erebētā|電梯|🛗
オ|o|於|オレンジ|orenji|柳橙|🍊`], ['カ行', `
カ|ka|加|カメラ|kamera|相機|📷
キ|ki|幾|キウイ|kiui|奇異果|🥝
ク|ku|久|クッキー|kukkī|餅乾|🍪
ケ|ke|介|ケーキ|kēki|蛋糕|🍰
コ|ko|己|コーヒー|kōhī|咖啡|☕`], ['サ行', `
サ|sa|散|サッカー|sakkā|足球|⚽
シ|shi|之|シャツ|shatsu|襯衫|👕
ス|su|須|スキー|sukī|滑雪|⛷️
セ|se|世|セーター|sētā|毛衣|🧶
ソ|so|曾|ソファ|sofa|沙發|🛋️`], ['タ行', `
タ|ta|多|タクシー|takushī|計程車|🚕
チ|chi|千|チーズ|chīzu|起司|🧀
ツ|tsu|川|スポーツ|supōtsu|運動|🏅
テ|te|天|テレビ|terebi|電視|📺
ト|to|止|トマト|tomato|番茄|🍅`], ['ナ行', `
ナ|na|奈|バナナ|banana|香蕉|🍌
ニ|ni|仁|テニス|tenisu|網球|🎾
ヌ|nu|奴|カヌー|kanū|獨木舟|🛶
ネ|ne|祢|ネクタイ|nekutai|領帶|👔
ノ|no|乃|ノート|nōto|筆記本|📓`], ['ハ行', `
ハ|ha|八|ハンバーガー|hanbāgā|漢堡|🍔
ヒ|hi|比|ヒーロー|hīrō|英雄|🦸
フ|fu|不|フォーク|fōku|叉子|🍴
ヘ|he|部|ヘリコプター|herikoputā|直升機|🚁
ホ|ho|保|ホテル|hoteru|飯店|🏨`], ['マ行', `
マ|ma|末|マスク|masuku|口罩|😷
ミ|mi|三|ミルク|miruku|牛奶|🥛
ム|mu|牟|ゲーム|gēmu|遊戲|🎮
メ|me|女|メロン|meron|哈密瓜|🍈
モ|mo|毛|モノレール|monorēru|單軌電車|🚝`], ['ラ行', `
ラ|ra|良|ラーメン|rāmen|拉麵|🍜
リ|ri|利|リボン|ribon|蝴蝶結|🎀
ル|ru|流|ボール|bōru|球|🏀
レ|re|礼|レモン|remon|檸檬|🍋
ロ|ro|呂|ロボット|robotto|機器人|🤖`], ['ヤ行、ワ行', `
ヤ|ya|也|タイヤ|taiya|輪胎|🛞
ユ|yu|由|ユニコーン|yunikōn|獨角獸|🦄
ヨ|yo|与|ヨット|yotto|帆船|⛵
ワ|wa|和|ワッフル|waffuru|鬆餅|🧇
ヲ|o|乎|||（現在很少用到）|📖
ン|n|尓|パン|pan|麵包|🍞`], ['兩點和圈圈', `
ガ|ga||ガム|gamu|口香糖|🫧
ギ|gi||ギター|gitā|吉他|🎸
グ|gu||グラス|gurasu|玻璃杯|🥛
ゲ|ge||ゲーム|gēmu|遊戲|🎮
ゴ|go||ゴリラ|gorira|大猩猩|🦍
ザ|za||ピザ|piza|披薩|🍕
ジ|ji||ジュース|jūsu|果汁|🧃
ズ|zu||チーズ|chīzu|起司|🧀
ゼ|ze||ゼリー|zerī|果凍|🍮
ダ|da||パンダ|panda|貓熊|🐼
デ|de||デザート|dezāto|甜點|🍨
ド|do||ドア|doa|門|🚪
バ|ba||バス|basu|公車|🚌
ビ|bi||テレビ|terebi|電視|📺
ブ|bu||ブドウ|budō|葡萄|🍇
ベ|be||ベッド|beddo|床|🛏️
ボ|bo||ボタン|botan|鈕扣|🔘
パ|pa||パン|pan|麵包|🍞
ピ|pi||ピアノ|piano|鋼琴|🎹
プ|pu||プール|pūru|游泳池|🏊`]];
  // 拼字用：全部學過的字才會拿來考
  const SP = rows(`
あい|ai|愛|💕
いえ|ie|家|🏠
うえ|ue|上面|⬆️
あお|ao|藍色|🔵
かお|kao|臉|🙂
あか|aka|紅色|🔴
いか|ika|烏賊|🦑
えき|eki|車站|🚉
こえ|koe|聲音|🗣️
すし|sushi|壽司|🍣
しか|shika|鹿|🦌
いす|isu|椅子|🪑
あさ|asa|早上|🌅
かさ|kasa|雨傘|☂️
たこ|tako|章魚|🐙
くつ|kutsu|鞋子|👟
つき|tsuki|月亮|🌙
うた|uta|歌|🎵
とけい|tokei|時鐘|⏰
ねこ|neko|貓|🐱
いぬ|inu|狗|🐶
なつ|natsu|夏天|🏖️
おかね|okane|錢|💰
かに|kani|螃蟹|🦀
さかな|sakana|魚|🐟
はな|hana|花|🌸
ほし|hoshi|星星|⭐
ふね|fune|船|🚢
はこ|hako|箱子|📦
うみ|umi|海|🌊
あめ|ame|雨|🌧️
くも|kumo|雲|☁️
むし|mushi|蟲|🐛
さる|saru|猴子|🐒
とり|tori|鳥|🐦
そら|sora|天空|🌤️
くるま|kuruma|車子|🚗
さくら|sakura|櫻花|🌸
りす|risu|松鼠|🐿️
やま|yama|山|⛰️
ゆき|yuki|雪|❄️
わに|wani|鱷魚|🐊
ほん|hon|書|📖
ゆめ|yume|夢|💭
かわ|kawa|河|🏞️
ぶた|buta|豬|🐷
かぎ|kagi|鑰匙|🔑
たまご|tamago|蛋|🥚
みず|mizu|水|💧
ぞう|zō|大象|🐘
うさぎ|usagi|兔子|🐰
でんわ|denwa|電話|☎️
えんぴつ|enpitsu|鉛筆|✏️
ココア|kokoa|可可|🍫
ケーキ|kēki|蛋糕|🍰
キウイ|kiui|奇異果|🥝
アイス|aisu|冰淇淋|🍦
スキー|sukī|滑雪|⛷️
テスト|tesuto|考試|📝
コート|kōto|大衣|🧥
タクシー|takushī|計程車|🚕
テニス|tenisu|網球|🎾
ノート|nōto|筆記本|📓
カヌー|kanū|獨木舟|🛶
ネクタイ|nekutai|領帶|👔
コーヒー|kōhī|咖啡|☕
ハート|hāto|愛心|❤️
マスク|masuku|口罩|😷
トマト|tomato|番茄|🍅
ホテル|hoteru|飯店|🏨
ミルク|miruku|牛奶|🥛
カメラ|kamera|相機|📷
タオル|taoru|毛巾|🧖
レモン|remon|檸檬|🍋
メロン|meron|哈密瓜|🍈
タイヤ|taiya|輪胎|🛞
ラーメン|rāmen|拉麵|🍜
パン|pan|麵包|🍞
バナナ|banana|香蕉|🍌
パンダ|panda|貓熊|🐼
ピアノ|piano|鋼琴|🎹
ゴリラ|gorira|大猩猩|🦍
バス|basu|公車|🚌`);
  const JP = {
    hi: ['👋', '打招呼', `
お/は/よう|ohayō|早安|🌅|跟老師說：おはようございます
こん/にち/は|konnichiwa|你好、午安|☀️|寫 は，這裡要唸 wa
こん/ばん/は|konbanwa|晚上見面時的「你好」|🌆|寫 は，這裡要唸 wa
おやすみ/なさい|oyasuminasai|睡覺前的「晚安」|😴|跟家人可以只說：おやすみ
あり/が/とう|arigatō|謝謝|🙏|更有禮貌：ありがとうございます
どう/いたし/まして|dōitashimashite|不客氣|🤗|
ごめん/なさい|gomennasai|對不起|🙇|
さよ/う/なら|sayōnara|再見|👋|平常和朋友常說：またね
また/ね|mata ne|下次見|🖐️|對朋友說的
はじめ/まして|hajimemashite|初次見面|🤝|第一次見面時說`],
    num: ['🔢', '數字', `
いち|ichi|1|1️⃣|
に|ni|2|2️⃣|和台語的「二」很像
さん|san|3|3️⃣|和中文的「三」很像
よん|yon|4|4️⃣|也可以唸 し
ご|go|5|5️⃣|和台語的「五」很像
ろく|roku|6|6️⃣|和台語的「六」很像
なな|nana|7|7️⃣|也可以唸 しち
はち|hachi|8|8️⃣|
きゅう|kyū|9|9️⃣|和台語的「九」很像
じゅう|jū|10|🔟|
ひゃく|hyaku|100|💯|
せん|sen|1000|💴|和中文的「千」很像`],
    buy: ['🛍️', '購物', `
いくら/です/か|ikura desu ka|多少錢？|💴|句尾有 か，就是問句
これ/を/ください|kore o kudasai|請給我這個|👇|指著東西說就可以
これ/は/なん/ですか|kore wa nan desu ka|這是什麼？|❓|は 在這裡唸 wa
たかい|takai|很貴|💸|也有「很高」的意思
やすい|yasui|很便宜|🏷️|
ひとつ|hitotsu|一個|☝️|
ふたつ|futatsu|兩個|✌️|
お/かね|okane|錢|💰|
おみせ|omise|商店|🏪|
ふくろ|fukuro|袋子|🛍️|結帳時店員會問要不要`],
    life: ['🏠', '生活常用語', `
はい|hai|是、好|🙆|
いいえ|īe|不是|🙅|
すみ/ません|sumimasen|不好意思、請問|🙋|叫店員、借過都可以用
おねがい/します|onegaishimasu|拜託了、麻煩你|🤲|
だい/じょう/ぶ|daijōbu|沒問題、沒關係|👌|就是漢字的「大丈夫」
わかり/ました|wakarimashita|我知道了|💡|
いただき/ます|itadakimasu|我要開動了|🍽️|吃飯前說
ごちそう/さま|gochisōsama|我吃飽了，謝謝招待|😋|吃完飯說
おいしい|oishī|好吃|🍜|
トイレは/どこ/ですか|toire wa doko desu ka|廁所在哪裡？|🚻|どこ 就是「哪裡」
たすけて|tasukete|救命、幫幫我|🆘|
おみず|omizu|水|💧|`]
  };
  const JSHOP = { sit: rows(`
👀|店員說「歡迎光臨」以後，你想問這個東西是什麼|これはなんですか|kore wa nan desu ka|這是什麼？
💴|你想知道這個玩具要多少錢|いくらですか|ikura desu ka|多少錢？
👇|你決定要買，指著布偶說|これをください|kore o kudasai|請給我這個
🙏|店員把東西拿給你，你說|ありがとう|arigatō|謝謝
🚻|逛到一半想上廁所|トイレはどこですか|toire wa doko desu ka|廁所在哪裡？
🙋|店員在忙，你想請他過來|すみません|sumimasen|不好意思
☝️|店員問你要幾個，你要一個|ひとつ|hitotsu|一個
✌️|店員問你要幾個，你要兩個|ふたつ|futatsu|兩個
😋|吃了一口章魚燒，覺得很好吃|おいしい|oishī|好吃
👋|要離開了，和店員說再見|さようなら|sayōnara|再見`), price: rows(`
50 円|ごじゅうえん|gojū en
100 円|ひゃくえん|hyaku en
200 円|にひゃくえん|nihyaku en
300 円|さんびゃくえん|sanbyaku en
500 円|ごひゃくえん|gohyaku en
1000 円|せんえん|sen en`) };

  // ════════ 韓語 ════════
  // 字母|羅馬字|像哪個注音|怎麼記|唸給你聽的字
  const JAMO = [['母音①', '基本的六個', `
ㅏ|a|ㄚ|直線，小短線在右邊|아
ㅓ|eo|ㄛ|小短線在左邊，嘴巴張大一點|어
ㅗ|o|ㄡ|小短線往上，嘴巴圓圓的|오
ㅜ|u|ㄨ|小短線往下，像ㄨ|우
ㅡ|eu|ㄜ|一條橫線，嘴巴往兩邊拉平|으
ㅣ|i|ㄧ|一條直線，像ㄧ|이`], ['母音②', '多一條短線，就多一個ㄧ的聲音', `
ㅑ|ya|ㄧㄚ|ㅏ 多一條短線|야
ㅕ|yeo|ㄧㄛ|ㅓ 多一條短線|여
ㅛ|yo|ㄧㄡ|ㅗ 多一條短線|요
ㅠ|yu|ㄧㄨ|ㅜ 多一條短線|유
ㅐ|ae|ㄝ|ㅏ 和 ㅣ 手牽手|애
ㅔ|e|ㄝ|ㅓ 和 ㅣ 手牽手|에`], ['子音①', 'ㄱㄴㄷㄹㅁ', `
ㄱ|g|ㄍ|像一把尺的轉角|가
ㄴ|n|ㄋ|像英文的 L|나
ㄷ|d|ㄉ|ㄴ 上面多一橫|다
ㄹ|r|ㄌ|像「己」字，彎彎曲曲|라
ㅁ|m|ㄇ|像嘴巴「口」|마`], ['子音②', 'ㅂㅅㅇㅈㅎ', `
ㅂ|b|ㄅ|像一個水桶|바
ㅅ|s|ㄙ|像「人」字|사
ㅇ|（不發音）|（沒有聲音）|圓圈放前面沒有聲音，放下面唸 ng|아
ㅈ|j|ㄗ|ㅅ 上面多一橫|자
ㅎ|h|ㄏ|圓圈戴帽子|하`], ['子音③', '多一筆，就多一口氣', `
ㅊ|ch|ㄘ|ㅈ 多一點，吹出氣來|차
ㅋ|k|ㄎ|ㄱ 多一橫，吹出氣來|카
ㅌ|t|ㄊ|ㄷ 多一橫，吹出氣來|타
ㅍ|p|ㄆ|吹出氣來，像兩根柱子|파`]];
  const KW = rows(`
아이|ai|小孩|🧒
오이|oi|小黃瓜|🥒
우유|uyu|牛奶|🥛
나무|namu|樹|🌳
나비|nabi|蝴蝶|🦋
바나나|banana|香蕉|🍌
모자|moja|帽子|🧢
바지|baji|褲子|👖
사자|saja|獅子|🦁
하마|hama|河馬|🦛
여우|yeou|狐狸|🦊
고기|gogi|肉|🥩
포도|podo|葡萄|🍇
토마토|tomato|番茄|🍅
치마|chima|裙子|👗
커피|keopi|咖啡|☕
기차|gicha|火車|🚆
구두|gudu|皮鞋|👞`), KB = rows(`
물|mul|水|💧
밥|bap|飯|🍚
집|jip|家|🏠
산|san|山|⛰️
책|chaek|書|📖
문|mun|門|🚪
공|gong|球|⚽
별|byeol|星星|⭐
달|dal|月亮|🌙
곰|gom|熊|🐻
손|son|手|✋
눈|nun|眼睛、雪|❄️`);
  const KR = {
    hi: ['👋', '打招呼', `
안녕/하세/요|annyeonghaseyo|你好|😊|早上、晚上都可以用
안녕|annyeong|嗨、掰掰|🖐️|只對朋友說
감사/합니다|gamsahamnida|謝謝|🙏|감사 就是漢字的「感謝」
고마/워|gomawo|謝啦|💛|只對朋友說
죄송/합니다|joesonghamnida|對不起|🙇|
괜찮/아요|gwaenchanayo|沒關係|👌|
안녕히/가세요|annyeonghi gaseyo|再見（對要離開的人）|🚶|你留下來，他要走
안녕히/계세요|annyeonghi gyeseyo|再見（對留下來的人）|🏠|你要走，他留下來
반갑/습니다|bangapseumnida|很高興認識你|🤝|
잘/자요|jal jayo|晚安|😴|`],
    num: ['🔢', '數字', `
일|il|1|1️⃣|和台語的「一」很像
이|i|2|2️⃣|和中文的「二」一樣來自漢字
삼|sam|3|3️⃣|和台語的「三」很像
사|sa|4|4️⃣|和中文的「四」很像
오|o|5|5️⃣|
육|yuk|6|6️⃣|
칠|chil|7|7️⃣|和台語的「七」很像
팔|pal|8|8️⃣|
구|gu|9|9️⃣|和台語的「九」很像
십|sip|10|🔟|和台語的「十」很像
백|baek|100|💯|和台語的「百」很像
천|cheon|1000|💵|和台語的「千」很像`],
    buy: ['🛍️', '購物', `
얼마/예요?|eolmayeyo|多少錢？|💵|
이거/주세요|igeo juseyo|請給我這個|👇|주세요 就是「請給我」
이거/뭐예요?|igeo mwoyeyo|這是什麼？|❓|
비싸/요|bissayo|很貴|💸|
싸/요|ssayo|很便宜|🏷️|和 비싸요（很貴）只差一個字
한/개|han gae|一個|☝️|
두/개|du gae|兩個|✌️|
돈|don|錢|💰|
가/게|gage|商店|🏪|
깎아/주세요|kkakka juseyo|請算便宜一點|🙏|`],
    life: ['🏠', '生活常用語', `
네|ne|是、好|🙆|
아니/요|aniyo|不是|🙅|
좋아/요|joayo|好啊、我喜歡|👍|
물/주세요|mul juseyo|請給我水|💧|物品＋주세요＝請給我……
맛있/어요|masisseoyo|好吃|😋|
잘/먹겠/습니다|jal meokgesseumnida|我要開動了|🍽️|吃飯前說
잘/먹었/습니다|jal meogeosseumnida|我吃飽了，謝謝|🍚|吃完飯說
알아/요|arayo|我知道|💡|
몰라/요|mollayo|我不知道|🤷|
화장실/어디예요?|hwajangsil eodiyeyo|廁所在哪裡？|🚻|화장실 就是漢字的「化妝室」
도와/주세요|dowajuseyo|請幫幫我|🆘|
잠깐/만요|jamkkanmanyo|等一下|✋|`]
  };
  const KSHOP = { sit: rows(`
👀|你看到一種沒看過的點心，想問是什麼|이거 뭐예요?|igeo mwoyeyo|這是什麼？
💵|你想知道這頂帽子多少錢|얼마예요?|eolmayeyo|多少錢？
👇|你決定要買，指著它說|이거 주세요|igeo juseyo|請給我這個
🙏|店員把東西拿給你，你說|감사합니다|gamsahamnida|謝謝
💸|價錢太高了，你說|비싸요|bissayo|很貴
🚻|逛到一半想上廁所|화장실 어디예요?|hwajangsil eodiyeyo|廁所在哪裡？
☝️|店員問要幾個，你要一個|한 개|han gae|一個
✌️|店員問要幾個，你要兩個|두 개|du gae|兩個
😋|吃了一口辣炒年糕，覺得很好吃|맛있어요|masisseoyo|好吃
👋|你要走了，店員留在店裡|안녕히 계세요|annyeonghi gyeseyo|再見（對留下來的人）`), price: rows(`
1,000 원|천 원|cheon won
2,000 원|이천 원|icheon won
3,000 원|삼천 원|samcheon won
5,000 원|오천 원|ocheon won
7,000 원|칠천 원|chilcheon won
10,000 원|만 원|man won`) };

  // ════════ 🇻🇳 越南語（唸法欄＝中文諧音，只是幫忙記）════════
  const VN = {
    tone: ['🎵', '六個聲調', `
ba|八|爸爸|👨|沒有符號：聲音平平的，像第一聲
cá|嘎（往上）|魚|🐟|´ 往上揚，像第二聲
bà|爸（往下）|奶奶|👵|\` 慢慢往下降
phở|否（先下再上）|河粉|🍜|上面像小問號：先往下再往上，像第三聲
sữa|斯ㄜ（波浪）|牛奶|🥛|~ 像波浪：往上，中間斷一下
mẹ|妹（短短的）|媽媽|👩|下面一個點：又低又短，馬上停`],
    hi: ['👋', '打招呼', `
Xin/chào|新 照|你好|😊|對誰都可以說
Chào/bạn|照 辦|你好（對同學、朋友）|🖐️|
Cảm/ơn|感 恩|謝謝|🙏|就是漢字的「感恩」
Không/có/gì|空 國 記|不客氣|🤗|
Xin/lỗi|新 羅伊|對不起、不好意思|🙇|
Tạm/biệt|但 別|再見|👋|就是漢字的「暫別」
Hẹn/gặp/lại|現 嘎 來|下次見|🗓️|
Bạn/khỏe/không?|辦 傀 空|你好嗎？|❓|句尾放 không，就變成問句
Tôi/khỏe|堆 傀|我很好|💪|tôi 就是「我」
Chúc/ngủ/ngon|祝 努 昂|晚安（睡覺前）|😴|chúc 就是漢字的「祝」`],
    num: ['🔢', '數字', `
một|莫|1|1️⃣|
hai|嗨|2|2️⃣|
ba|八|3|3️⃣|聽起來像「八」，其實是三
bốn|崩|4|4️⃣|
năm|南|5|5️⃣|
sáu|勺|6|6️⃣|
bảy|擺|7|7️⃣|
tám|膽|8|8️⃣|
chín|緊|9|9️⃣|
mười|沒|10|🔟|
một/trăm|莫 沾|100|💯|trăm 就是「百」
một/nghìn|莫 銀|1000|💵|南部說 một ngàn`],
    fam: ['👨‍👩‍👧', '家人和稱呼', `
mẹ|妹|媽媽|👩|南部常說 má
bố|播|爸爸|👨|南部常說 ba
ông|翁|爺爺、外公|👴|就是漢字的「翁」
bà|爸|奶奶、外婆|👵|
anh|安|哥哥|👦|也用來叫比自己大的男生
chị|記|姊姊|👧|也用來叫比自己大的女生
em|ㄟㄇ|弟弟、妹妹|🧒|也用來叫比自己小的人
cô|姑|阿姨、女老師|👩‍🏫|
chú|祝|叔叔|🧔|
bạn|辦|朋友、同學|🤝|
gia/đình|雅 定|家庭|🏠|就是漢字的「家庭」`],
    buy: ['🛍️', '購物', `
Bao/nhiêu/tiền?|包 妞 店|多少錢？|💵|
Cái/này/là/gì?|改 耐 辣 記|這是什麼？|❓|
Cho/tôi/cái/này|桌 堆 改 耐|請給我這個|👇|cái này 就是「這個」
Đắt/quá|達 掛|太貴了|💸|南部說 Mắc quá
Rẻ/quá|惹 掛|好便宜|🏷️|
một/cái|莫 改|一個|☝️|
hai/cái|嗨 改|兩個|✌️|
tiền|店|錢|💰|
chợ|這|市場|🏪|
Tôi/muốn/mua|堆 蒙 摸啊|我想買|🛒|mua 就是「買」`],
    life: ['🏠', '生活常用語', `
Vâng|翁|是、好|🙆|南部說 Dạ
Không|空|不、不是|🙅|
Nước|挪|水|💧|
Nhà/vệ/sinh/ở/đâu?|娘 為 新 ㄜ 多|廁所在哪裡？|🚻|vệ sinh 就是漢字的「衛生」
Tôi/không/hiểu|堆 空 ㄏㄧㄡˇ|我聽不懂|🤷|
Chờ/một/chút|這 莫 竹|等一下|✋|
Giúp/tôi/với|如 堆 位|請幫幫我|🆘|
Ngon/quá|昂 掛|好好吃|😋|
Tôi/đói|堆 朵伊|我肚子餓|🍚|
Đi/thôi|低 推|走吧|🚶|
học/sinh|豪 新|學生|🎒|就是漢字的「學生」
Việt/Nam|越 南|越南|🌾|就是漢字的「越南」`],
    food: ['🍜', '越南餐廳：菜單', `
phở/bò|否 播|牛肉河粉|🍜|phở 河粉、bò 牛肉
phở/gà|否 尬|雞肉河粉|🍲|gà 是雞
bún/bò/Huế|本 播 惠|順化牛肉米線（有點辣）|🌶️|Huế 是越南的古都「順化」
gỏi/cuốn|鍋伊 滾|生春捲|🥬|cuốn 就是「捲」
chả/giò|假 唷|炸春捲|🥢|北部說 nem rán
bánh/mì|辦 密|越南法國麵包|🥖|
cơm/sườn|跟 孫|排骨飯|🍛|cơm 是飯
bánh/xèo|辦 些噢|越南煎餅|🥞|下鍋時會發出「滋～」的聲音
cà/phê/sữa/đá|嘎 非 斯ㄜ 搭|越南冰咖啡（加煉乳）|☕|đá 是冰塊
trà/đá|炸 搭|冰茶|🧊|
chè|姐（往下）|越南甜湯|🍧|
nước/mắm|挪 忙|魚露|🐟|越南菜的靈魂醬料，鹹鹹的
rau/thơm|饒 吞|香草、香菜|🌿|越南菜常常附一大盤
ớt|噁（短短的）|辣椒|🌶️|怕辣要先看清楚`],
    eat: ['🙋', '越南餐廳：點餐', `
Em/ơi!|ㄟㄇ 噁伊|叫年輕的店員：「你好！」|🙋|叫比較年長的：Anh ơi（男）、Chị ơi（女）
Mời/vào|沒 瓦凹|請進|🚪|店員會對你說
Cho/tôi/một/tô/phở|桌 堆 莫 多 否|請給我一碗河粉|🍜|tô 是大碗，北部說 bát
Cho/tôi/một/ly/trà/đá|桌 堆 莫 哩 炸 搭|請給我一杯冰茶|🧊|ly 是杯子
Không/cay|空 該|不要辣|🚫|cay 是辣
Ít/cay|一 該|小辣|🌶️|ít 是「少少的」
Không/rau/thơm|空 饒 吞|不要香菜|🌿|
Ăn/ở/đây|安 ㄜ 歹|內用|🪑|
Mang/về|忙 位|外帶|🥡|
Ngon/quá!|昂 掛|好好吃！|😋|老闆聽到會很開心
Tính/tiền|頂 店|結帳、買單|🧾|
Cảm/ơn|感 恩|謝謝|🙏|`]
  };
  const VSHOP = { sit: rows(`
🙋|你要點餐，先叫年輕的店員|Em ơi!|ㄟㄇ 噁伊|你好！（叫店員）
🍜|你想吃一碗河粉|Cho tôi một tô phở|桌 堆 莫 多 否|請給我一碗河粉
🧊|天氣好熱，想喝冰茶|Cho tôi một ly trà đá|桌 堆 莫 哩 炸 搭|請給我一杯冰茶
🚫|你不敢吃辣|Không cay|空 該|不要辣
🌿|你不敢吃香菜|Không rau thơm|空 饒 吞|不要香菜
🪑|店員問你要在哪裡吃，你要在店裡吃|Ăn ở đây|安 ㄜ 歹|內用
🥡|你要帶回家吃|Mang về|忙 位|外帶
😋|河粉好好吃，你跟老闆說|Ngon quá!|昂 掛|好好吃！
🧾|吃完了，要付錢|Tính tiền|頂 店|結帳、買單
🙏|老闆把找的錢給你，你說|Cảm ơn|感 恩|謝謝
🚻|想上廁所|Nhà vệ sinh ở đâu?|娘 為 新 ㄜ 多|廁所在哪裡？
❓|菜單上有不認識的東西|Cái này là gì?|改 耐 辣 記|這是什麼？`), price: rows(`
5.000 đồng|năm nghìn đồng|南 銀 動
10.000 đồng|mười nghìn đồng|沒 銀 動
20.000 đồng|hai mươi nghìn đồng|嗨 沒 銀 動
30.000 đồng|ba mươi nghìn đồng|八 沒 銀 動
50.000 đồng|năm mươi nghìn đồng|南 沒 銀 動
100.000 đồng|một trăm nghìn đồng|莫 沾 銀 動`) };

  // ════════ 🇹🇭 泰語（v3.181.0，老師 2027-01-02；比照越南語）════════
  // 唸法欄＝中文諧音。泰文字沒有空格，所以畫面上字連在一起；/ 切字卡，諧音也要用空格切成一樣多段（字卡會附諧音，自動檢查會對）
  const TH = {
    tone: ['🎵', '五個聲調', `
มา|媽|來|🏃|聲音平平的，像第一聲
ไข่|凱（低低的）|蛋|🥚|從低的地方開始，一直低低的
ข้าว|靠|飯、米飯|🍚|從高往下掉，像第四聲
ม้า|媽（高高的）|馬|🐴|聲音高高的；意思也是「馬」，好記！
หมา|麻（先低再高）|狗|🐶|先往下再往上。學會叫汪汪了！
แมว|咩烏|貓|🐱|平平的，很像貓咪的叫聲`],
    hi: ['🙏', '打招呼', `
สวัสดี|薩瓦滴|你好|🙏|見面、說再見都可以用，雙手合十更有禮貌
ครับ|卡ㄆ（短短的）|禮貌的句尾（男生說）|👦|男生說話，句子最後加這個就有禮貌
ค่ะ|卡（短短的）|禮貌的句尾（女生說）|👧|女生說話，句子最後加這個；問問題時寫成 คะ
ขอบคุณ|闊坤|謝謝|💐|
ไม่/เป็น/ไร|麥 本 來|不客氣、沒關係|🤗|
ขอ/โทษ|摳 透|對不起、不好意思|🙇|
ลาก่อน|拉滾|再見（要分開比較久）|👋|平常說再見，說「薩瓦滴」就可以
เจอ/กัน/ใหม่|遮 甘 買|下次見|🗓️|
สบาย/ดี/ไหม|沙拜 滴 埋|你好嗎？|❓|句尾放 ไหม，就變成問句
สบาย/ดี|沙拜 滴|我很好|💪|ดี 就是「好」
ฝัน/ดี|凡 滴|晚安（祝你有好夢）|😴|ฝัน 是「夢」、ดี 是「好」`],
    num: ['🔢', '數字', `
หนึ่ง|能|1|1️⃣|泰國數字寫成 ๑
สอง|鬆|2|2️⃣|泰國數字寫成 ๒
สาม|三|3|3️⃣|聽起來就像中文的「三」！寫成 ๓
สี่|西|4|4️⃣|和台語的「四」很像。寫成 ๔
ห้า|哈|5|5️⃣|泰國數字寫成 ๕
หก|霍|6|6️⃣|泰國數字寫成 ๖
เจ็ด|傑|7|7️⃣|泰國數字寫成 ๗
แปด|貝|8|8️⃣|泰國數字寫成 ๘
เก้า|告|9|9️⃣|和台語的「九」很像。寫成 ๙
สิบ|夕|10|🔟|泰國數字寫成 ๑๐
หนึ่ง/ร้อย|能 羅伊|100|💯|ร้อย 就是「百」
หนึ่ง/พัน|能 攀|1000|💵|พัน 就是「千」`],
    fam: ['👨‍👩‍👧', '家人和稱呼', `
แม่|咩|媽媽|👩|
พ่อ|破|爸爸|👨|
ปู่|補|爺爺|👴|爸爸的爸爸
ย่า|亞|奶奶|👵|爸爸的媽媽
ตา|搭|外公|🧓|媽媽的爸爸
ยาย|押伊|外婆|👵|媽媽的媽媽
พี่|披|哥哥、姊姊|🧑|哥哥姊姊都叫這個，也用來叫比自己大的人
น้อง|農|弟弟、妹妹|🧒|也用來叫比自己小的人
ป้า|罷|阿姨（年紀比爸媽大）|👩‍🦳|
ลุง|隆|伯伯|🧔|
เพื่อน|噴|朋友|🤝|
ครู|枯嚕|老師|👩‍🏫|
ครอบครัว|擴跨|家庭、家人|🏠|`],
    buy: ['🛍️', '購物', `
เท่าไหร่|套來|多少錢？|💵|
นี่/คือ/อะไร|逆 科 阿來|這是什麼？|❓|อะไร 就是「什麼」
ขอ/อันนี้|摳 安尼|請給我這個|👇|ขอ 是「請給我」、อันนี้ 是「這個」
แพง/ไป|篇 拜|太貴了|💸|แพง 就是「貴」
ถูก/มาก|吐 馬|好便宜|🏷️|ถูก 是「便宜」、มาก 是「很」
ลด/ได้/ไหม|漏 帶 埋|可以算便宜一點嗎？|🙏|
หนึ่ง/อัน|能 安|一個|☝️|
สอง/อัน|鬆 安|兩個|✌️|
เงิน|恩|錢|💰|也有「銀」的意思
บาท|巴|泰銖（泰國的錢）|🪙|
ตลาด|搭辣|市場|🏪|
อยาก/ซื้อ|亞 思|我想買|🛒|ซื้อ 就是「買」`],
    life: ['🏠', '生活常用語', `
ใช่|菜|對、是|🙆|
ไม่/ใช่|麥 菜|不是|🙅|前面加 ไม่，就變成「不」
น้ำ|南|水|💧|
ห้องน้ำ/อยู่/ที่ไหน|轟南 由 替乃|廁所在哪裡？|🚻|ห้องน้ำ 是廁所、ที่ไหน 是「哪裡」
ไม่/เข้าใจ|麥 靠齋|我聽不懂|🤷|
รอ/สักครู่|摟 薩庫|請等一下|✋|
ช่วย/ด้วย|吹 對|救命！請幫幫我|🆘|很緊急的時候大聲喊
อร่อย|阿羅伊|好吃|😋|
หิว/ข้าว|修 靠|我肚子餓|🍚|一個字一個字翻是「餓、飯」
ไป/กัน/เถอะ|拜 甘 特|我們走吧|🚶|ไป 就是「去」
นักเรียน|那連|學生|🎒|
ช้าง|昌|大象|🐘|大象是泰國的國家動物
ไต้หวัน|帶完|台灣|🧋|
ประเทศ/ไทย|巴帖 泰|泰國|🛕|ประเทศ 就是「國家」`],
    food: ['🍲', '泰國餐廳：菜單', `
ต้ม/ยำ/กุ้ง|董 央 共|泰式酸辣蝦湯|🍲|ต้ม 煮、ยำ 涼拌、กุ้ง 蝦子
ผัด/ไทย|帕 泰|泰式炒河粉|🍜|ผัด 就是「炒」
ส้ม/ตำ|送 當|涼拌青木瓜|🥗|有的很辣，先問問看
ข้าว/ผัด|靠 帕|炒飯|🍛|ข้าว 飯、ผัด 炒
ข้าว/มัน/ไก่|靠 慢 改|海南雞飯|🍗|ไก่ 就是「雞」
ผัด/กะเพรา|帕 嘎拋|打拋（香草炒肉）|🌿|กะเพรา 是一種香草，「打拋」就是它的名字
แกง/เขียว/หวาน|更 翹 完|綠咖哩|🥘|เขียว 綠色、หวาน 甜
ข้าว/เหนียว/มะม่วง|靠 鳥 媽蒙|芒果糯米飯|🥭|มะม่วง 就是「芒果」
ชา/เย็น|恰 顏|泰式冰奶茶|🧋|ชา 就是「茶」、เย็น 是「冰涼」
น้ำ/มะพร้าว|南 媽拋|椰子水|🥥|น้ำ 就是「水」
น้ำ/ปลา|南 不拉|魚露|🐟|ปลา 就是「魚」
ผักชี|帕七|香菜|🥬|
พริก|批克|辣椒|🌶️|怕辣要先看清楚`],
    eat: ['🙋', '泰國餐廳：點餐', `
พี่/ครับ|披 卡ㄆ|叫店員（男生說）|🙋‍♂️|พี่ 是「哥哥、姊姊」，叫店員很親切
พี่/คะ|披 卡|叫店員（女生說）|🙋‍♀️|
เชิญ/ค่ะ|稱 卡|請進、請坐|🚪|店員會對你說
ขอ/สั่ง/อาหาร|摳 上 阿含|我要點餐|📝|อาหาร 就是「食物」
ขอ/ข้าวผัด/หนึ่ง/จาน|摳 靠帕 能 站|請給我一盤炒飯|🍛|จาน 是「盤子」
ขอ/ชาเย็น/หนึ่ง/แก้ว|摳 恰顏 能 給歐|請給我一杯泰式奶茶|🧋|แก้ว 是「杯子」
ไม่/เผ็ด|麥 佩|不要辣|🚫|เผ็ด 就是「辣」
เผ็ด/น้อย|佩 諾伊|小辣|🌶️|น้อย 是「少少的」
ไม่/ใส่/ผักชี|麥 賽 帕七|不要放香菜|🌿|ใส่ 就是「放」
กิน/ที่นี่|金 替尼|在這裡吃（內用）|🪑|กิน 就是「吃」
ห่อ/กลับ/บ้าน|活 嘎 半|外帶|🥡|就是「包起來帶回家」
อร่อย/มาก|阿羅伊 馬|好好吃！|😋|老闆聽到會很開心
เช็ค/บิล|切 賓|結帳、買單|🧾|從英文 check 和 bill 來的
ขอบคุณ|闊坤|謝謝|🙏|`]
  };
  const TSHOP = { sit: rows(`
🙏|走進店裡，先跟店員打招呼|สวัสดี|薩瓦滴|你好
📝|看好菜單了，你想點餐|ขอสั่งอาหาร|摳 上 阿含|我要點餐
🍛|你想吃一盤炒飯|ขอข้าวผัดหนึ่งจาน|摳 靠帕 能 站|請給我一盤炒飯
🧋|天氣好熱，想喝泰式奶茶|ขอชาเย็นหนึ่งแก้ว|摳 恰顏 能 給歐|請給我一杯泰式奶茶
🚫|你不敢吃辣|ไม่เผ็ด|麥 佩|不要辣
🌿|你不敢吃香菜|ไม่ใส่ผักชี|麥 賽 帕七|不要放香菜
🪑|店員問你要在哪裡吃，你要在店裡吃|กินที่นี่|金 替尼|在這裡吃（內用）
🥡|你要帶回家吃|ห่อกลับบ้าน|活 嘎 半|外帶
😋|炒飯好好吃，你跟老闆說|อร่อยมาก|阿羅伊 馬|好好吃！
🧾|吃完了，要付錢|เช็คบิล|切 賓|結帳、買單
💐|老闆把找的錢給你，你說|ขอบคุณ|闊坤|謝謝
🚻|想上廁所|ห้องน้ำอยู่ที่ไหน|轟南 由 替乃|廁所在哪裡？
❓|菜單上有不認識的東西|นี่คืออะไร|逆 科 阿來|這是什麼？`), price: rows(`
10 泰銖|สิบบาท|夕 巴
20 泰銖|ยี่สิบบาท|憶 夕 巴
30 泰銖|สามสิบบาท|三 夕 巴
50 泰銖|ห้าสิบบาท|哈 夕 巴
90 泰銖|เก้าสิบบาท|告 夕 巴
100 泰銖|หนึ่งร้อยบาท|能 羅伊 巴`) };

  // ── 出題 ──
  const pickN = (a, n, no) => shuffle(a.filter(x => !no(x))).slice(0, n);
  function engine(id, LG, letterName) {
    const F = (t, s) => `<span lang="${LG}" class="notranslate" translate="no"${s ? ` style="font-size:${s}rem"` : ''}>${esc(t)}</span>`, isW = id === 'tw', isT = id === 'th' || isW, isV = id === 'vn' || id === 'th', hide = id === 'vn', rd = s => (isV ? `像「${esc(s)}」` : esc(s));
    const two = (a, b) => `${a}${b ? `<br><small style="font-weight:700;color:var(--muted)">${b}</small>` : ''}`;
    // 生活用語
    const fixI = x => `${x.t}${x.r ? `（${isV ? '像：' : ''}${x.r}）` : ''}`, base = x => ({ sid: x.sid, say: x.t, zh: x.zh, fix: fixI(x), why: x.tip ? esc(x.tip) : '', pic: '' });
    const num = x => /^\d+$/.test(x.zh);
    const q1 = (x, P) => Object.assign(base(x), { t: 'pick', hear: x.t, read: fixI(x), q: '是什麼意思？', col: num(x), opts: [{ h: esc(x.zh), ok: true }].concat(pickN(P, 3, y => y.zh === x.zh).map(y => ({ h: esc(y.zh) }))) });
    const q2 = (x, P) => Object.assign(base(x), { t: 'pick', q: `<span class="s">${F(x.t)}</span><span class="k">${rd(x.r)}</span>是什麼意思？`, col: num(x), opts: [{ h: esc(x.zh), ok: true }].concat(pickN(P, 3, y => y.zh === x.zh).map(y => ({ h: esc(y.zh) }))) });
    const q3 = (x, P, hard) => Object.assign(base(x), { t: 'pick', pic: num(x) ? '' : x.pic, q: `<span class="s">${esc(x.zh)}</span>怎麼說？`, opts: [{ h: two(F(x.t), hard && hide ? '' : rd(x.r)), ok: true }].concat(pickN(P, 3, y => y.zh === x.zh || y.t === x.t).map(y => ({ h: two(F(y.t), hard && hide ? '' : rd(y.r)) }))) });
    const q4 = (x, P) => Object.assign(base(x), { t: 'pick', hear: x.t, read: x.r, q: '是哪一個？', opts: [{ h: two(F(x.t), isT ? rd(x.r) : ''), ok: true }].concat(pickN(P, 3, y => y.t === x.t).map(y => ({ h: two(F(y.t), isT ? rd(y.r) : '') }))) });
    const lab = isT ? P => { const m = {}; P.forEach(y => { const r = isW ? y.r.replace(/--| /g, '-').split('-') : y.r.split(' '); y.cut.forEach((w, i) => { if (!m[w]) m[w] = y.cut.length === 1 ? y.r : r[i] || ''; }); }); return m; } : () => null;
    const q5 = (x, P) => { const ex = shuffle(P.flatMap(y => y.cut).filter(w => !x.cut.includes(w)))[0]; return Object.assign(base(x), { t: 'order', pic: x.pic, ask: `把字卡排成「${esc(x.zh)}」（${isV ? '諧音：' : isW ? '臺羅：' : ''}${esc(x.r)}）`, zh: '', zhA: x.zh, tiles: x.cut.concat(ex && x.cut.length < 5 ? [ex] : []), ans: [x.cut], use: [], sayTile: isW ? 0 : 1, lab: lab(x.cut.length > 1 ? [x].concat(P) : P) }); };
    const q6 = P => { const N = P.filter(num), v = {}; N.forEach(x => { v[x.zh] = x; }); let a, b; do { a = 1 + Math.floor(Math.random() * 9); b = 1 + Math.floor(Math.random() * 9); } while (a + b > 10); const x = v[a + b], A = v[a], B = v[b]; return Object.assign(base(x), { t: 'pick', fix: `${A.t} ＋ ${B.t} ＝ ${x.t}`, zh: `${a} ＋ ${b} ＝ ${a + b}`, why: '', q: `<span class="k">用${isT ? '泰語' : isV ? '越南語' : id === 'kr' ? '韓語' : '日語'}算算看</span><span class="s">${F(A.t)} ＋ ${F(B.t)} ＝ ？</span>${isT ? `<span class="k">像「${esc(A.r)}」加「${esc(B.r)}」</span>` : ''}`, opts: [{ h: two(F(x.t), isT ? rd(x.r) : ''), ok: true }].concat(pickN(N.filter(y => +y.zh <= 10), 3, y => y.zh === x.zh).map(y => ({ h: two(F(y.t), isT ? rd(y.r) : '') }))) }); };
    function items(l, lv) {
      const P = l.I, S = shuffle(P), cut = shuffle(P.filter(x => x.cut.length > 1)), out = []; let i = 0; const nx = () => S[i++ % S.length];
      if (isW) {   // v3.184.0：閩南語很多字和國語一樣，看字就猜得到，所以以聽力為主
        for (let k = 0; k < (lv === 'a' ? 6 : 3); k++) out.push(q1(nx(), P)); for (let k = 0; k < (lv === 'a' ? 2 : 4); k++) out.push(q4(nx(), P)); const us = new Set(out.map(q => q.sid)); if (lv !== 'a') cut.filter(x => !us.has(x.sid)).concat(cut).slice(0, 3).forEach(x => out.push(q5(x, P))); while (out.length < 10) out.push(q3(nx(), P)); return out.slice(0, 10);
      }
      if (lv === 'a') { for (let k = 0; k < 3; k++) out.push(q2(nx(), P)); for (let k = 0; k < 3; k++) out.push(q1(nx(), P)); for (let k = 0; k < 4; k++) out.push(q3(nx(), P)); return out; }
      const n6 = num(P[0]) ? 4 : 0, n5 = Math.min(4 - n6 + (n6 ? 0 : 0), cut.length); for (let k = 0; k < 3; k++) out.push(q4(nx(), P)); for (let k = 0; k < n6; k++) out.push(q6(P)); const used = new Set(out.map(q => q.sid)); while (out.length < 10 - Math.max(0, n5)) out.push(q3(nx(), P, true)); cut.filter(x => !used.has(x.sid)).concat(cut).slice(0, Math.max(0, n5)).forEach(x => out.push(q5(x, P))); return out.slice(0, 10);
    }
    // 字母
    const fixL = x => `${x.c}（${x.r}）`, bL = x => ({ sid: x.sid, say: x.say, fix: fixL(x), why: x.why, zh: '', zhA: x.w ? `${x.w}（${x.wr}）${x.wz} ${x.we}` : '' }), big = c => F(c, 2);
    const k1 = (x, P) => Object.assign(bL(x), { t: 'pick', col: 1, hear: x.say, read: x.r, q: '是哪一個字？', opts: [{ h: big(x.c), ok: true }].concat(pickN(P, 3, y => y.r === x.r).map(y => ({ h: big(y.c) }))) });
    const k2 = (x, P) => Object.assign(bL(x), { t: 'pick', col: 1, q: `<span class="s" style="font-size:4rem;line-height:1.2">${F(x.c)}</span>怎麼唸？`, opts: uniq([x.r].concat(pickN(P, 9, y => y.r === x.r).map(y => y.r))).slice(0, 4).map((r, i) => ({ h: esc(r) + (x.z ? `<br><small>${esc((P.find(y => y.r === r) || x).z)}</small>` : ''), ok: !i })) });
    const k3 = (x, P) => Object.assign(bL(x), { t: 'pick', col: 1, q: `<span class="k">哪一個字唸</span><span class="s">${esc(x.r)}</span>${x.z ? esc(x.z) : ''}`, opts: [{ h: big(x.c), ok: true }].concat(pickN(P, 3, y => y.r === x.r).map(y => ({ h: big(y.c) }))) });
    const k4 = (x, P) => Object.assign(bL(x), { t: 'pick', col: 1, pic: x.we, q: `<span class="k">${esc(x.wz)}，唸 ${esc(x.wr)}</span><span class="s">${F(x.w.replace(x.c, '＿'))}</span>少了哪一個字？`, opts: [{ h: big(x.c), ok: true }].concat(pickN(P, 3, y => y.r === x.r || x.w.includes(y.c)).map(y => ({ h: big(y.c) }))) });
    const spell = (w, pool) => { const cut = [...w.w], ex = shuffle(pool.filter(c => !cut.includes(c)))[0]; return { t: 'order', sid: w.sid, say: w.w, fix: `${w.w}（${w.r}）`, zhA: w.zh, zh: '', pic: w.pic, ask: `拼出「${w.zh}」，唸 ${w.r}`, tiles: cut.concat(ex ? [ex] : []), ans: [cut], use: [], sayTile: 1 }; };
    function letters(l, lv, R) {
      const P = l.I, all = R.lessons.filter(x => x.set === l.set && R.lessons.indexOf(x) <= R.lessons.indexOf(l)).flatMap(x => x.I), near = P.length >= 4 ? P : all, S = shuffle(P), out = []; let i = 0; const nx = () => S[i++ % S.length];
      const W = shuffle(P.filter(x => x.w && x.w.length > 1)), sp = (R.words || []).filter(w => [...w.w].every(c => c === 'ー' || all.some(x => x.c === c))).map(w => [w, [...w.w].some(c => P.some(x => x.c === c)) ? 0 : 1]), sw = shuffle(sp.filter(w => !w[1])).concat(shuffle(sp.filter(w => w[1]))).map(w => w[0]);
      if (lv === 'a') { for (let k = 0; k < 4; k++) out.push(k2(nx(), near)); for (let k = 0; k < 4; k++) out.push(k1(nx(), near)); W.slice(0, 2).forEach(x => out.push(k4(x, near))); while (out.length < 10) out.push(k3(nx(), near)); return out; }
      const n = Math.min(4, sw.length); for (let k = 0; k < 3; k++) out.push(k3(nx(), all)); for (let k = 0; k < 2; k++) out.push(k1(nx(), all)); W.slice(0, 1).forEach(x => out.push(k4(x, all))); while (out.length < 10 - n) out.push(k2(nx(), all)); sw.slice(0, n).forEach(w => out.push(spell(w, all.map(x => x.c)))); return out;
    }
    // 韓文拼字
    const CH = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JU = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JO = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
    const mk = (a, b, c) => String.fromCharCode(0xAC00 + (CH.indexOf(a) * 21 + JU.indexOf(b)) * 28 + JO.indexOf(c || '')), un = s => { const n = s.charCodeAt(0) - 0xAC00; return [CH[Math.floor(n / 588)], JU[Math.floor(n % 588 / 28)], JO[n % 28]].filter(Boolean); };
    function syl(l, lv) {
      const out = [], W = shuffle(l.I), C = [...'ㄱㄴㄷㄹㅁㅂㅅㅈㅎ'], V = [...'ㅏㅓㅗㅜㅣ'], r1 = a => a[Math.floor(Math.random() * a.length)], parts = (w, hard) => { const c = un(w.w), ex = shuffle((c.length > 2 ? C : V.concat(C)).filter(x => !c.includes(x))).slice(0, hard ? 2 : 1); return { t: 'order', sid: w.sid, say: w.w, fix: `${c.join(' ＋ ')} ＝ ${w.w}（${w.r}）`, zhA: w.zh, zh: '', pic: w.pic, ask: `用字母拼出「${w.zh}」${w.r}：先子音、再母音${c.length > 2 ? '、最後放下面' : ''}`, tiles: c.concat(ex), ans: [c], use: [] }; };
      const sum = k => { const a = r1(l.end ? C.filter(y => y !== 'ㄴ') : C), b = r1(V), c = l.end ? r1([...'ㄴㄹㅁㅇ']) : '', x = mk(a, b, c), no = new Set(); while (no.size < 3) { const y = mk(r1(C), Math.random() < 0.5 ? b : r1(V), l.end ? r1([...'ㄴㄹㅁㅇ']) : ''); if (y !== x) no.add(y); } const f = `${a} ＋ ${b}${c ? ' ＋ ' + c : ''} ＝ ${x}`; return { t: 'pick', col: 1, sid: l.id + '.x', say: x, fix: f, zh: '', why: '', q: k ? `<span class="s">${F(`${a} ＋ ${b}${c ? ' ＋ ' + c : ''}`)}</span>拼起來是哪一個字？` : `<span class="s" style="font-size:3.4rem;line-height:1.2">${F(x)}</span>是哪幾個字母拼成的？`, opts: [{ h: k ? big(x) : F(un(x).join(' ＋ ')), ok: true }].concat([...no].map(y => ({ h: k ? big(y) : F(un(y).join(' ＋ ')) }))) }; };
      const one = l.end ? W : [], word = l.end ? [] : W;
      for (let k = 0; k < (lv === 'a' ? 4 : 2); k++) out.push(sum(1)); for (let k = 0; k < 2; k++) out.push(sum(0));
      const J = W.map(w => ({ sid: w.sid, t: w.w, r: w.r, zh: w.zh, pic: w.pic, tip: '', cut: [w.w] })); J.slice(0, 2).forEach(x => out.push(q1(x, J)));
      if (l.end) one.slice(2, lv === 'a' ? 4 : 6).forEach(w => out.push(parts(w, lv === 'b'))); else word.slice(2, lv === 'a' ? 4 : 6).forEach(w => out.push(spell(w, [...'가나다라마바사자하거너더모부시']))); return out;
    }
    // 小魔王：商店
    function shop(l, lv) {
      const S = shuffle(l.sit), P = shuffle(l.price), out = [], s1 = (x, hard) => ({ t: 'pick', sid: x.sid, pic: x.pic, say: x.t, fix: fixI(x), zh: x.zh, why: '', q: `<span class="k">${hard ? '你要怎麼說？' : '選出你要說的話'}</span>${esc(x.q)}`, opts: [{ h: two(F(x.t), hard && hide ? '' : rd(x.r)), ok: true }].concat(pickN(l.sit, 3, y => y.t === x.t).map(y => ({ h: two(F(y.t), hard && hide ? '' : rd(y.r)) }))) });
      const s2 = x => ({ t: 'pick', col: 1, sid: x.sid, hear: x.t, read: fixI(x), say: x.t, fix: fixI(x), zh: x.zh, why: '', q: l.pq || '🏷️ 店員說的價錢是多少？', opts: [{ h: esc(x.zh), ok: true }].concat(pickN(l.price, 3, y => y.zh === x.zh).map(y => ({ h: esc(y.zh) }))) });
      S.slice(0, 7).forEach((x, i) => out.push(lv === 'a' ? s1(x) : i % 2 ? s1(x, true) : Object.assign(q1(x, l.sit), { zh: x.zh }))); P.slice(0, 3).forEach(x => out.push(s2(x))); return shuffle(out);
    }
    return { F, rd, items, letters, syl, shop, mk, un, q3, q2, k2, k3, spell, s: l => l };
  }

  // 韓語要空格的句子
  const KSPACE = {}; ['안녕히 가세요', '안녕히 계세요', '잘 자요', '이거 주세요', '이거 뭐예요?', '한 개', '두 개', '깎아 주세요', '물 주세요', '잘 먹겠습니다', '잘 먹었습니다', '화장실 어디예요?'].forEach(t => { KSPACE[t.replace(/ /g, '')] = t; });
  // ── 組成教室 ──
  function make(o) {
    const E = engine(o.id, o.lang), R = { id: o.id, ico: o.ico, name: o.name, color: o.color, lang: o.lang, voiceName: o.voice, stages: o.stages, lessons: [], words: (o.words || []).map((w, i) => ({ sid: o.id + 'w' + i, w: w[0], r: w[1], zh: w[2], pic: w[3] })) };
    const add = l => { l.gr = 5; R.lessons.push(l); };
    o.build(add, (id, st, d, extra) => add(Object.assign({ id, st, ico: d[0], name: d[1], kind: 'item', I: rows(d[2]).map((r, i) => ({ sid: id + '.' + i, t: o.id === 'vn' ? r[0].replace(/\//g, ' ') : KSPACE[r[0].replace(/\//g, '')] || r[0].replace(/\//g, ''), cut: r[0].split('/'), r: r[1], zh: r[2], pic: r[3], tip: r[4] || '' })) }, extra)));
    R.lessons.forEach(l => { if (l.kind === 'item' && !l.sub) l.sub = l.I.slice(0, 3).map(x => x.zh).join('、') + '……'; });
    R.quiz = (l, lv) => (l.kind === 'item' ? E.items(l, lv) : l.kind === 'letter' ? E.letters(l, lv, R) : l.kind === 'syl' ? E.syl(l, lv) : E.shop(l, lv));
    R.review = (weak, L) => {
      const by = {}; R.lessons.forEach(l => { (l.I || []).concat(l.sit || [], l.price || []).forEach(x => { by[x.sid] = [x, l]; }); }); R.words.forEach(w => { by[w.sid] = [w, null]; });
      const A = weak.map(k => by[k]).filter(Boolean).slice(0, 7), B = shuffle(L.flatMap(l => (l.I || []).map(x => [x, l]))).filter(p => !A.some(q => q[0] === p[0])), ltr = R.lessons.filter(l => l.kind === 'letter').flatMap(l => l.I);
      return A.concat(B).slice(0, 10).map(([x, l], i) => { if (x.w && !l) return E.spell(x, ltr.map(y => y.c)); if (x.c) { const P = ltr.filter(y => l.I.includes(y) || y.set === x.set); return i % 2 ? E.k2(x, P) : E.k3(x, P); } if (x.w) return E.spell(x, [...'가나다라마바사자하']); const P = l.price && l.price.includes(x) ? l.price : l.I || l.sit; return i % 2 ? E.q2(x, P) : E.q3(x, P, true); });
    };
    R.learn = (l, el) => learn(l, el, E, o, R);
    ROOMS[o.id] = R; R._t = E; return R;
  }

  function learn(l, el, E, o) {
    const F = E.F, hear = T.canSay(o.lang), spk = hear ? '<button type="button" class="lg-sp" data-hear aria-label="聽發音">🔊</button>' : '';
    if (l.kind === 'shop') {
      el.innerHTML = `<div class="lg-m" style="text-align:center"><div style="font-size:3.6rem">🏪🐶</div><div class="lg-big" style="font-size:1.5rem">${l.hello}</div><p class="lg-k" style="padding:0">這一關把前面學過的話拿出來用！先看看會用到的句子，再去闖關。</p></div>${grid(l.sit, E)}<h3>${l.ph || '🏷️ 價錢怎麼唸'}</h3>${grid(l.price.map(x => Object.assign({ pic: '🏷️' }, x)), E)}`; cards(el, l.sit.concat(l.price)); return;
    }
    if (l.kind === 'item') { el.innerHTML = `${l.note ? `<div class="lg-note">${l.note}</div>` : ''}${l.top || ''}<p class="section-sub">${hear ? '按一張卡片，聽一次，跟著唸一次。' : '看一看，唸唸看。'}</p>${grid(l.I, E)}`; cards(el, l.I); return; }
    if (l.kind === 'syl') {
      const C = l.end ? [...'ㄱㄴㅁㅂㅅㅈㄷㅎ'] : [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎ'], V = l.end ? [...'ㅏㅗㅜㅣㅕ'] : [...'ㅏㅓㅗㅜㅡㅣㅑㅕㅛㅠ'], B = [...'ㄱㄴㄹㅁㅂㅇ'], sel = [l.end ? 2 : 1, l.end ? 2 : 0, 2]; let x = '';
      el.innerHTML = `<div class="lg-note">${l.note}</div><div class="lg-m"><b style="color:var(--rc)">🧱 像積木一樣拼拼看</b>${[['子音', C], ['母音', V]].concat(l.end ? [['放下面', B]] : []).map(([n, a], c) => `<div class="lg-col"><b>${n}</b>${a.map((w, j) => `<button type="button" class="lg-c" data-c="${c}|${j}">${F(w)}</button>`).join('')}</div>`).join('')}<div class="lg-big" style="font-size:5rem;line-height:1.3"></div><div class="lg-zh"></div><div style="text-align:center;margin-top:6px">${spk}</div></div><h3>會用到的字</h3>${grid(l.I.map(w => ({ t: w.w, r: w.r, zh: w.zh, pic: w.pic })), E)}`;
      const draw = s => { const a = C[sel[0]], b = V[sel[1]], c = l.end ? B[sel[2]] : ''; x = E.mk(a, b, c); el.querySelector('.lg-big').innerHTML = F(x); el.querySelector('.lg-zh').innerHTML = F(`${a} ＋ ${b}${c ? ' ＋ ' + c : ''} ＝ ${x}`); el.querySelectorAll('[data-c]').forEach(q => { const [i, j] = q.dataset.c.split('|').map(Number); q.classList.toggle('on', sel[i] === j); }); if (s) T.say(x); };
      T.on(el, '[data-c]', q => { const [i, j] = q.dataset.c.split('|').map(Number); sel[i] = j; draw(true); }); T.on(el, '[data-hear]', () => T.say(x)); cards(el, l.I.map(w => ({ t: w.w }))); draw(); return;
    }
    // 認字母：點一個字，看它從哪裡來、怎麼唸，還可以描寫
    el.innerHTML = `${l.note ? `<div class="lg-note">${l.note}</div>` : ''}<div class="lg-tiles" style="justify-content:flex-start;max-width:none">${l.I.map((x, i) => `<button type="button" class="lg-t" data-k="${i}" style="font-size:1.9rem;min-width:66px">${F(x.c)}</button>`).join('')}</div>
      <div class="lg-m" style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;justify-content:center"><div style="flex:1;min-width:210px;text-align:center"><div class="lg-big" style="font-size:5.4rem;line-height:1.15"></div><div class="lg-zh" style="font-size:1.5rem"></div><div class="lg-tip"></div><div class="wd" style="font-size:1.2rem;font-weight:800;line-height:1.7"></div><div style="margin-top:6px">${spk}</div></div>
      <div style="text-align:center"><canvas width="440" height="440" style="width:220px;height:220px;border:3px solid var(--rc);border-radius:18px;background:#fff;touch-action:none"></canvas><div style="margin-top:6px"><button type="button" class="btn btn-soft" data-clr>✏️ 再寫一次</button></div><small class="section-sub">用手指描描看</small></div></div>`;
    const cv = el.querySelector('canvas'), c = cv.getContext('2d'); let cur = 0, pen = null;
    const bg = () => { c.clearRect(0, 0, 440, 440); c.strokeStyle = '#d5e0ea'; c.lineWidth = 2; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(220, 0); c.lineTo(220, 440); c.moveTo(0, 220); c.lineTo(440, 220); c.stroke(); c.setLineDash([]); c.fillStyle = '#d9dde3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `330px ${o.id === 'kr' ? '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic"' : '"Hiragino Sans","Noto Sans JP","Yu Gothic"'},sans-serif`; c.fillText(l.I[cur].c, 220, 236); };
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 440 / r.width, (e.clientY - r.top) * 440 / r.height]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); pen = at(e); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } c.fillStyle = '#e0372f'; c.beginPath(); c.arc(pen[0], pen[1], 11, 0, 7); c.fill(); });
    cv.addEventListener('pointermove', e => { if (!pen) return; const q = at(e); c.strokeStyle = '#e0372f'; c.lineWidth = 22; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pen[0], pen[1]); c.lineTo(q[0], q[1]); c.stroke(); pen = q; }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { pen = null; }));
    const show = s => { const x = l.I[cur]; el.querySelector('.lg-big').innerHTML = F(x.c); el.querySelector('.lg-zh').textContent = x.r + (x.z ? `　${x.z}` : ''); el.querySelector('.lg-tip').innerHTML = x.why; el.querySelector('.wd').innerHTML = x.w ? `${x.we} ${F(x.w)} <small style="color:var(--muted)">${esc(x.wr)}</small>　${esc(x.wz)}` : esc(x.wz || ''); el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('good', +b.dataset.k === cur)); bg(); if (s) T.say(x.say); };
    T.on(el, '[data-k]', b => { cur = +b.dataset.k; show(true); }); T.on(el, '[data-hear]', () => { const x = l.I[cur]; T.say(x.say); }); T.on(el, '[data-clr]', bg); show();
  }
  const grid = (I, E) => `<div class="lg-les lg-wd" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${I.map(x => `<button type="button" class="lg-le" data-v="${esc(x.t)}" style="text-align:center;cursor:pointer;font:inherit;color:var(--text);align-items:center;gap:2px"><span style="font-size:2.3rem;line-height:1.2">${x.pic || ''}</span><b style="font-size:1.35rem">${E.F(x.t)}</b><span style="color:var(--rc);font-weight:800">${E.rd(x.r)}</span><span style="font-weight:800">${esc(x.zh)}</span>${x.tip ? `<small>${esc(x.tip)}</small>` : ''}</button>`).join('')}</div>`;
  const cards = el => T.on(el, '[data-v]', b => { el.querySelectorAll('[data-v]').forEach(x => { x.style.background = ''; }); b.style.background = 'var(--green-l)'; T.say(b.dataset.v); });
  const shopL = (id, st, d, name, sub, hello) => ({ id, st, ico: '🏪', name, sub, kind: 'shop', hello, sit: d.sit.map((r, i) => ({ sid: id + '.' + i, pic: r[0], q: r[1], t: r[2], r: r[3], zh: r[4], cut: [r[2]], tip: '' })), price: d.price.map((r, i) => ({ sid: id + '.p' + i, zh: r[0], t: r[1], r: r[2], cut: [r[1]], tip: '', pic: '🏷️' })) });

  window.PuppyLangMake = { make, shopL, rows };   // 閩南語教室（lang_tw.js）也用這一套
  make({ id: 'jp', lang: 'ja-JP', voice: '日語', ico: '🌸', name: '日語教室', color: '#c2255c', words: SP, stages: ['あ 第一站：平假名', 'ア 第二站：片假名（外來的東西常用）', '🗾 第三站：生活日語'], build(add, it) {
    [[HIRA, 'h', 0], [KATA, 'k', 1]].forEach(([A, p, st]) => A.forEach((g, n) => { const dot = n === 9; add({ id: p + (n + 1), st, set: p, kind: 'letter', ico: dot ? '゛' : rows(g[1])[0][0], name: g[0], sub: dot ? 'か→が、は→ば→ぱ，聲音變重了' : rows(g[1]).map(r => r[0]).join(' '), note: dot ? st ? '右上角加「兩點」，聲音會變重：カ ka → ガ ga。ハ行加「圈圈」會變成 p 的聲音：ハ ha → バ ba → パ pa。' : '右上角加「兩點」，聲音會變重：か ka → が ga。は行加「圈圈」會變成 p 的聲音：は ha → ば ba → ぱ pa。' : n || st ? '' : '平假名是很久以前，日本人把漢字寫得又快又草變成的。所以很多字和漢字長得很像！',
      I: rows(g[1]).map((r, i) => ({ sid: `${p}${n + 1}.${i}`, set: p, c: r[0], r: r[1], say: { は: 'ハ', へ: 'ヘ' }[r[0]] || r[0], why: r[2] ? `從漢字「${r[2]}」${p === 'h' ? '的草書變來的' : '拿出一部分變來的'}` : '', w: r[3], wr: r[4], wz: r[5], we: r[6] })) }); }));
    it('p1', 2, JP.hi); it('p2', 2, JP.num, { note: '日語的數字是從中文傳過去的，有好幾個和台語很像，唸唸看！' }); it('p3', 2, JP.buy); it('p4', 2, JP.life); add(shopL('p5', 2, JSHOP, '汪汪商店', '小魔王：去日本買東西', '🐶「いらっしゃいませ！」（歡迎光臨）'));
  } });
  make({ id: 'kr', lang: 'ko-KR', voice: '韓語', ico: '한', name: '韓語教室', color: '#1864ab', words: KW, stages: ['ㄱ 第一站：韓文字母', '🧱 第二站：把字母拼成字', '🎎 第三站：生活韓語'], build(add, it) {
    JAMO.forEach((g, n) => add({ id: 'j' + (n + 1), st: 0, set: n < 2 ? 'v' : 'c', kind: 'letter', ico: rows(g[2])[0][0], name: g[0], sub: g[1], note: ['韓文字母是五百多年前世宗大王發明的，讓每個人都學得會。有的聲音和注音很像，但不會完全一樣，要多聽！', '', '子音自己不能唸，要和母音在一起。所以喇叭會唸「子音＋ㅏ」，例如 ㄱ 唸 가。', '', ''][n], I: rows(g[2]).map((r, i) => ({ sid: `j${n + 1}.${i}`, set: n < 2 ? 'v' : 'c', c: r[0], r: r[1], z: r[2] && r[2][0] !== '（' ? '像 ' + r[2] : r[2], why: esc(r[3]), say: r[4] })) }));
    add({ id: 'j6', st: 1, kind: 'syl', ico: '가', name: '兩塊積木', sub: 'ㄱ ＋ ㅏ ＝ 가', note: '韓文像積木：子音＋母音＝一個字。直直的母音（ㅏㅓㅣ）放右邊，橫橫的母音（ㅗㅜㅡ）放下面。', I: KW.map((w, i) => ({ sid: 'j6.' + i, w: w[0], r: w[1], zh: w[2], pic: w[3] })) });
    add({ id: 'j7', st: 1, kind: 'syl', end: 1, ico: '물', name: '三塊積木', sub: 'ㅁ ＋ ㅜ ＋ ㄹ ＝ 물（水）', note: '有的字下面還有一塊積木，叫「收尾音」。例如 물（水）：ㅁ＋ㅜ＋ㄹ。', I: KB.map((w, i) => ({ sid: 'j7.' + i, w: w[0], r: w[1], zh: w[2], pic: w[3] })) });
    it('p1', 2, KR.hi); it('p2', 2, KR.num, { note: '韓語的數字也是從漢字來的，好幾個和台語很像，唸唸看！' }); it('p3', 2, KR.buy); it('p4', 2, KR.life); add(shopL('p5', 2, KSHOP, '汪汪商店', '小魔王：去韓國買東西', '🐶「어서 오세요!」（歡迎光臨）'));
  } });
  const VN_NOTE = '藍色的字是中文諧音，<b>只是幫忙記，不是標準發音</b>。請按卡片聽真正的聲音。越南北部和南部的唸法也不太一樣。';
  make({ id: 'vn', lang: 'vi-VN', voice: '越南語', ico: '🍜', name: '越南語教室', color: '#0b7285', stages: ['🎵 第一站：聲音和打招呼', '🏠 第二站：生活越南語', '🍜 第三站：越南餐廳'], build(add, it) {
    it('v1', 0, VN.tone, { sub: 'ba、cá、bà、phở、sữa、mẹ', note: '越南語有六個聲調，用字母上面（或下面）的小符號表示。聲調不一樣，意思就不一樣！' + '<br>' + VN_NOTE }); it('v2', 0, VN.hi, { note: VN_NOTE + '<br>很多越南話和漢字是親戚，例如 cảm ơn 就是「感恩」。' }); it('v3', 0, VN.num, { note: VN_NOTE });
    it('v4', 1, VN.fam, { note: '越南人說話很少直接說「你」，會看年紀叫對方哥哥、姊姊或弟弟妹妹，很有禮貌。<br>' + VN_NOTE }); it('v5', 1, VN.buy, { note: VN_NOTE }); it('v6', 1, VN.life, { note: VN_NOTE });
    it('v7', 2, VN.food, { note: '台灣有很多越南小吃店。下次去吃，找找看菜單上有沒有這些字！<br>' + VN_NOTE }); it('v8', 2, VN.eat, { note: '用越南話點餐，老闆聽到一定很開心。<br>' + VN_NOTE }); add(shopL('v9', 2, VSHOP, '汪汪河粉店', '小魔王：用越南語點餐', '🐶「Xin chào! Mời vào!」（你好！請進！）'));
  } });
  const TH_NOTE = '藍紫色的字是中文諧音，<b>只是幫忙記，不是標準發音</b>。請按卡片聽真正的聲音。';
  make({ id: 'th', lang: 'th-TH', voice: '泰語', ico: '🐘', name: '泰語教室', color: '#6741d9', stages: ['🎵 第一站：聲音和打招呼', '🏠 第二站：生活泰語', '🍲 第三站：泰國餐廳'], build(add, it) {
    it('t1', 0, TH.tone, { sub: '來、蛋、飯、馬、狗、貓', note: '泰語有五個聲調，聲音高低不一樣，意思就不一樣！「來、馬、狗」聽起來都像「媽」，仔細聽哪裡不同。<br>泰文字是泰國人自己的字母，現在<b>不用會寫、也不用會認</b>，先用聽的就好。<br>' + TH_NOTE }); it('t2', 0, TH.hi, { note: '泰國人說話很有禮貌：男生在句子最後加 ครับ（卡ㄆ），女生加 ค่ะ（卡）。例如女生說「薩瓦滴 卡」。<br>' + TH_NOTE }); it('t3', 0, TH.num, { note: '泰國有自己的數字寫法，卡片下面可以看到。<br>' + TH_NOTE });
    it('t4', 1, TH.fam, { note: '泰國人把爸爸那邊和媽媽那邊的爺爺奶奶分開叫，和中文一樣。<br>' + TH_NOTE }); it('t5', 1, TH.buy, { note: TH_NOTE }); it('t6', 1, TH.life, { note: TH_NOTE });
    it('t7', 2, TH.food, { note: '台灣有很多泰國餐廳。下次去吃，找找看菜單上有沒有這些菜！<br>' + TH_NOTE }); it('t8', 2, TH.eat, { note: '用泰語點餐，老闆聽到一定很開心。最後記得加 ครับ（男生）或 ค่ะ（女生）。<br>' + TH_NOTE }); add(shopL('t9', 2, TSHOP, '汪汪泰國餐廳', '小魔王：用泰語點餐', '🐶「สวัสดีค่ะ เชิญค่ะ」（你好，請進！）'));
  } });
})();
