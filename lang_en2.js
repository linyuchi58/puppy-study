// 《汪汪小精靈 學習小伙伴》🌍 外語教室：✏️ 英語句子教室的第四～七站（s14～s42），國小生活對話、句子的小零件、國中一年級（老師 2027-01-02）
// 寫法和 lang_en.js 一樣；lang_en.js 會把這裡的課接在 s13 後面。課代號是學生的紀錄，不能改。
// learn＝「學一學」可以按的選項，一行一個：按鈕|英文（*星號*＝變色的字）|中文|圖|一句提醒；也可以是 { cols, f }（兩排選項）
// key＝[[重點…],[錯的,對的,為什麼]]；句子都是自己寫的，範圍參考公開的國小、國中一年級課程計畫，不抄課本。
(function () {
  'use strict';
  const i = x => `<i>${x}</i>`;
  const L = [
    // ════ 第四站：生活對話 ════
    { id: 's14', st: 3, ico: '👋', name: '認識新朋友', sub: 'Nice to meet you.、Where are you from?', gr: 4, why: '第一次見面：先打招呼，再說名字，再問從哪裡來。', rows: `
Nice {to|for|at} meet you.|很高興認識你。|🤝|固定說法：Nice to meet you.
How {are|is|do} you today?|你今天好嗎？|😊|you 用 are。
I {am|is|are} fine.|我很好。|👍|I 用 am。
Where {are|is|do} you from?|你從哪裡來？|🌏|問「從哪裡來」用 Where are you from?
I am {from|to|of} Taiwan.|我來自台灣。|🏝️|「來自」用 from。
She is {from|to|of} Japan.|她來自日本。|🗾|「來自」用 from。
My name {is|are|am} Amy.|我的名字是艾咪。|📛|name 是一個，用 is。
What {is|are|do} your phone number?|你的電話號碼是多少？|📞|phone number 是一個，用 is。
{This|These|They} is my friend Ken.|這是我的朋友肯。|🧒|介紹一個人用 This is。
See you {tomorrow|yesterday|last}.|明天見。|👋|tomorrow 是明天。
I {live|lives|am live} in Taipei.|我住在台北。|🏙️|I 後面的動詞不加 s。
I am {in|on|to} the_fifth_grade.|我五年級。|🎒|在幾年級用 in。
How old {is|are|does} your brother?|你弟弟幾歲？|🎂|your brother 是「他」，用 is。`, swap: `
How are you?|選出正確的回答|I'm fine. Thank you.=我很好，謝謝你。|I'm ten years old.|My name is Tom.|How are you 是問「你好嗎」。
Where are you from?|選出正確的回答|I'm from Taiwan.=我來自台灣。|I'm in the park.|I'm fine.|Where…from 是問「從哪裡來」。
What's your name?|選出正確的回答|My name is Tom.=我叫湯姆。|I'm nine.|It's a pen.|問的是「名字」。
Nice to meet you.|選出正確的回答|Nice to meet you, too.=我也很高興認識你。|Yes, I am.|You're welcome.|too 是「也」。
Thank you very much.|選出正確的回答|You're welcome.=不客氣。|I'm sorry.|Good night.|別人說謝謝，回答 You're welcome.`,
      col: '要做什麼', learn: `打招呼|*Nice* *to* *meet* you.|很高興認識你。|🤝|第一次見面才說
問好|*How* are you?|你好嗎？|😊|回答：I'm fine. Thank you.
說名字|*My* *name* *is* Amy.|我的名字是艾咪。|📛|也可以說：I'm Amy.
問從哪裡來|*Where* are you *from*?|你從哪裡來？|🌏|回答：I'm from Taiwan.
介紹朋友|*This* *is* my friend Ken.|這是我的朋友肯。|🧒|介紹別人不說 He is，先說 This is
說再見|*See* *you* tomorrow.|明天見。|👋|也可以說：Goodbye.`,
      key: [['第一次見面：Nice to meet you. 對方回答：Nice to meet you, too.', '問從哪裡來：Where are you from? → I am from Taiwan.', '介紹朋友：This is my friend.'], ['I from Taiwan.', 'I am from Taiwan.', '英文要有 am，不能跳過去。']] },
    { id: 's15', st: 3, ico: '☀️', name: '天氣怎麼樣', sub: "How's the weather? It's sunny.", gr: 4, why: '說天氣用 It is 開頭，後面接 sunny、rainy、windy 這些字。', rows: `
How is the {weather|whether|water} today?|今天天氣怎麼樣？|🌤️|weather 是天氣。
It is {sunny|sun|suns} ~today.|今天出太陽。|☀️|sun 是太陽，sunny 是「出太陽的」。
It is {rainy|rain|rains} ~today.|今天是雨天。|🌧️|rain 是雨，rainy 是「下雨的」。
It is {windy|wind|winds} outside.|外面風很大。|🌬️|wind 是風，windy 是「風大的」。
It is {cold|hot|sunny} ~in_winter.|冬天很冷。|⛄|cold 是冷。
It is {hot|cold|snowy} ~in_summer.|夏天很熱。|🥵|hot 是熱。
{It|This|There} is cloudy ~today.|今天多雲。|☁️|說天氣用 It 開頭。
It {snows|snow|is snow} ~in_winter.|冬天會下雪。|❄️|It 後面的動詞要加 s。
Put {on|in|at} your coat.|穿上你的外套。|🧥|「穿上」是 put on。
She is {wearing|wear|wears} a red dress.|她穿著紅色洋裝。|👗|身上穿著：is wearing。
I like {rainy|rain|rains} days.|我喜歡下雨天。|☔|放在 days 前面，用 rainy。
Take {an|a|two} umbrella with_you.|帶一把雨傘。|☂️|umbrella 前面用 an。
{Is|Does|Do} it hot in Taiwan?|台灣很熱嗎？|🏝️|把 is 搬到最前面。`, swap: `
How is the weather?|選出正確的回答|It is sunny.=出太陽了。|I am sunny.|It is Sunday.|說天氣用 It is。
It is sunny.|變成「下雨的」|It is rainy.=下雨了。|It is rain.|It rainy.
It is cold today.|變成問句|Is it cold today?=今天很冷嗎？|Does it cold today?|It does cold today?|把 is 搬到最前面。
It is raining.|你可以對朋友說什麼？|Take an umbrella.=帶把傘吧。|Put on your sunglasses.|Have a good sleep.|下雨了，要帶傘。
What is the weather like?|選出正確的回答|It is windy.=風很大。|I like it.|It is a window.|What is the weather like 也是問天氣。`,
      col: '今天', learn: `出太陽|It is *sunny*.|出太陽了。|☀️|sun → sunny
下雨|It is *rainy*.|下雨了。|🌧️|rain → rainy
風很大|It is *windy*.|風很大。|🌬️|wind → windy
多雲|It is *cloudy*.|多雲。|☁️|cloud → cloudy
很熱|It is *hot*.|很熱。|🥵|夏天：in summer
很冷|It is *cold*.|很冷。|🥶|冬天：in winter`,
      key: [['問天氣：How is the weather? 或 What is the weather like?', '回答一定用 It is 開頭。', 'sun、rain、wind、cloud 加上 y，就變成天氣的樣子。'], ['Today is rain.', 'It is rainy today.', '天氣用 It，rain 要變成 rainy。']] },
    { id: 's16', st: 3, ico: '🕒', name: '幾點、星期幾、幾月', sub: 'What time、What day、at／on／in', gr: 4, why: '幾點用 at，星期幾用 on，幾月用 in。', rows: `
What {day|time|color} is today?|今天星期幾？|📅|問星期幾用 What day。
What {time|day|color} is it?|現在幾點？|🕒|問幾點用 What time。
It is seven {o'clock|clock|time}.|現在七點整。|🕖|整點要說 o'clock。
I get up {at|on|in} six_thirty.|我六點三十分起床。|⏰
We have English {on|in|at} Monday.|我們星期一有英語課。|🔤
My birthday is {in|on|at} May.|我的生日在五月。|🎂
We sleep {at|in|on} night.|我們晚上睡覺。|🌙|晚上是 at night，要記起來。
He plays ball {in|on|at} the_morning.|他早上打球。|🏀|早上、下午、傍晚用 in the。
{When|Where|Who} is your math class?|你的數學課是什麼時候？|➗|問「什麼時候」用 When。
There are seven {days|day|time} in_a_week.|一個星期有七天。|🗓️|seven 是很多個，day 要加 s。
School is over {at|on|in} four.|學校四點放學。|🏫
Today is {Tuesday|Thursday|Saturday}.|今天是星期二。|📆|Tuesday 星期二、Thursday 星期四。
What time {do|does|are} you go_to_bed?|你幾點上床睡覺？|🛏️|you 和動作 go，用 do。`, swap: `
The party is on Friday.|Friday 換成 six o'clock|The party is at six o'clock.=派對在六點。|The party is on six o'clock.|The party is in six o'clock.
The party is on Friday.|Friday 換成 July|The party is in July.=派對在七月。|The party is on July.|The party is at July.
What day is today?|選出正確的回答|It is Wednesday.=今天星期三。|It is ten o'clock.|It is sunny.|What day 問星期幾。
What time is it?|選出正確的回答|It is nine thirty.=九點三十分。|It is Friday.|It is May.|What time 問幾點。
We have music at nine.|nine 換成 Tuesday|We have music on Tuesday.=我們星期二有音樂課。|We have music in Tuesday.|We have music at Tuesday.`,
      learn: { cols: [['什麼時候', ["six o'clock", 'seven thirty', 'Monday', 'Sunday', 'May', 'the morning', 'night']]], f: a => { const t = ["six o'clock", 'seven thirty', 'Monday', 'Sunday', 'May', 'the morning', 'night'][a], p = ['at', 'at', 'on', 'on', 'in', 'in', 'at'][a]; return [`I play ${i(p)} ${t}.`, `我${['六點', '七點三十分', '星期一', '星期日', '五月', '早上', '晚上'][a]}玩。`, ['🕕', '🕢', '📅', '📆', '🌷', '🌅', '🌙'][a], ['幾點用 at', '幾點用 at', '星期幾用 on', '星期幾用 on', '幾月用 in', '早上是 in the morning', '晚上是 at night'][a]]; } },
      key: [['What time 問幾點，What day 問星期幾。', '幾點 at、星期幾 on、幾月 in。', '早上 in the morning、下午 in the afternoon、晚上 at night。'], ['I get up on six.', 'I get up at six.', '幾點用 at。']] },
    { id: 's17', st: 3, ico: '🤒', name: '我不舒服', sub: "What's the matter? I have a headache.", gr: 5, why: '生病用 have／has：I have a cold. She has a fever. 給建議用 should。', rows: `
What's the {matter|weather|number}?|你怎麼了？|😟|固定說法：What's the matter?
I {have|has|am} a headache.|我頭痛。|🤕
She {has|have|is} a fever.|她發燒了。|🤒
He {has|have|is} a cold.|他感冒了。|🤧
My {leg|legs|arms} hurts.|我的腿痛。|🦵|hurts 有 s，前面是一個：leg。
Do you {have|has|having} a stomachache?|你肚子痛嗎？|🤢|前面有 Do，用 have。
You should {see|sees|saw} a doctor.|你應該去看醫生。|🩺|should 後面用原形。
You {should|shoulds|are should} drink more water.|你應該多喝水。|💧|should 不管是誰都不變。
I {feel|feels|am feel} sick ~today.|我今天覺得不舒服。|😷|I 後面的動詞不加 s。
Take {this|these|those} medicine.|吃這個藥。|💊|medicine 不能一個一個數，用 this。
He {should|shoulds|is should} stay home.|他應該待在家。|🏠|should 不加 s。
You {shouldn't|don't should|not should} eat candy.|你不應該吃糖果。|🍬|不應該：shouldn't。
Does she {have|has|having} a toothache?|她牙齒痛嗎？|🦷|前面有 Does，用 have。`, swap: `
What's wrong?|選出正確的回答|I have a toothache.=我牙齒痛。|I have a toothbrush.|I am a toothache.|What's wrong 也是問「怎麼了」。
I have a cold.|把 I 換成 My sister|My sister has a cold.=我妹妹感冒了。|My sister have a cold.|My sister is a cold.
She has a fever.|變成問句|Does she have a fever?=她發燒了嗎？|Does she has a fever?|Is she have a fever?|Does 後面用 have。
I am very tired.|給朋友一個好建議|You should go to bed early.=你應該早點睡。|You should goes to bed early.|You should play all night.|should 後面用原形。
I have a headache.|選出適合的回答|That's too bad.=真糟糕。|That's great!|You're welcome.|朋友不舒服，要關心他。`,
      col: '哪裡不舒服', learn: `頭痛|I have a *headache*.|我頭痛。|🤕|head（頭）＋ ache（痛）
牙齒痛|I have a *toothache*.|我牙齒痛。|🦷|tooth（牙齒）＋ ache（痛）
肚子痛|I have a *stomachache*.|我肚子痛。|🤢|stomach（肚子）＋ ache（痛）
發燒|I have a *fever*.|我發燒了。|🤒|建議：You should see a doctor.
感冒|I have a *cold*.|我感冒了。|🤧|建議：You should drink more water.
腿痛|My leg *hurts*.|我的腿痛。|🦵|哪裡痛：My…hurts.`,
      key: [["問：What's the matter? 或 What's wrong?", '生病用「有」：I have a cold. She has a fever.', '給建議：You should ＋ 原形。'], ['I am a headache.', 'I have a headache.', '頭痛是「有」頭痛，用 have。']] },
    { id: 's18', st: 3, ico: '🛍️', name: '買東西、點餐', sub: "How much is it?、I'd like…", gr: 5, why: "想要什麼，有禮貌地說 I would like…（也可以寫成 I'd like）。", rows: `
What {would|are|is} you like?|你想要什麼？|🍽️|有禮貌地問：What would you like?
I {would like|would likes|am like} a hamburger.|我想要一個漢堡。|🍔
{Would|Are|Does} you like some tea?|你想喝點茶嗎？|🍵|有禮貌地問「要不要」用 Would you like。
How {much|many|old} is this shirt?|這件襯衫多少錢？|👔|問價錢用 How much。
How much {are|is|do} these socks?|這些襪子多少錢？|🧦|these 是很多個，用 are。
It {is|are|am} fifty dollars.|五十元。|💰|說一個東西的價錢，用 It is。
They {are|is|am} ninety dollars.|它們九十元。|🏷️|很多個東西用 They are。
I'll {take|takes|taking} it.|我要買這個。|🛒|決定要買了，說 I'll take it.
Can I {have|has|having} the menu?|可以給我菜單嗎？|📋|Can 後面用原形。
May I {help|helps|helping} you?|需要幫忙嗎？|🙋|店員會這樣問你。
I'd like a {glass|piece|pair} of milk.|我想要一杯牛奶。|🥛|一杯牛奶：a glass of milk。
I'd like a {piece|glass|cup} of cake.|我想要一塊蛋糕。|🍰|一塊蛋糕：a piece of cake。
Here {you|your|yours} are.|給你。|🎁|把東西拿給別人時說。`, swap: `
How much is it?|選出正確的回答|It's one hundred dollars.=一百元。|It's one o'clock.|I have two.|How much 在這裡是問價錢。
What would you like?|選出正確的回答|I'd like some noodles.=我想要一些麵。|I like my teacher.|Yes, I would.|用 I'd like 說想要什麼。
Would you like some juice?|選出正確的回答|Yes, please.=好，麻煩你。|Yes, I like.|Yes, I am.|想要就說 Yes, please. 不要就說 No, thanks.
How much is the hat?|把 the hat 換成 the shoes|How much are the shoes?=這雙鞋多少錢？|How much is the shoes?|How many are the shoes?|shoes 是很多個，用 are。
Here you are.|選出正確的回答|Thank you.=謝謝。|I'm here.|Who are you?|別人拿東西給你，要說謝謝。`,
      col: '在店裡', learn: `店員問|*May* *I* *help* you?|需要幫忙嗎？|🙋|店員先打招呼
你說|*I'd* *like* a hat.|我想要一頂帽子。|🧢|I'd like ＝ I would like
問價錢|*How* *much* is it?|這個多少錢？|🏷️|很多個：How much are they?
回答|*It's* two hundred dollars.|兩百元。|💰|hundred 是「百」
要買|I'll *take* it.|我要買這個。|🛒|決定了就這樣說
拿給你|*Here* *you* *are*.|給你。|🎁|要回答 Thank you.`,
      key: [["I'd like…比 I want…更有禮貌。", '問價錢：How much is it? 很多個：How much are they?', '點餐：What would you like? → I would like some soup.'], ['How many is it?', 'How much is it?', '問價錢用 How much。']] },
    { id: 's19', st: 3, ico: '🚌', name: '怎麼去', sub: 'How do you go to school? By bus.', gr: 5, why: '搭什麼車用 by：by bus、by train。走路是 on foot。', rows: `
How {do|are|is} you go to school?|你怎麼去上學？|🏫|問「怎麼去」用 How do you go。
I go to school {by|on|in} bus.|我搭公車上學。|🚌
She goes to work {by|on|in} car.|她開車去上班。|🚗
We go there {on|in|at} foot.|我們走路去那裡。|🚶|走路是 on foot。
He {takes|take|is take} the train to Taipei.|他搭火車去台北。|🚆|he 後面 take 要加 s。
I {walk|walks|am walk} to school ~every_day.|我每天走路上學。|👟|I 後面的動詞不加 s。
How {does|do|is} he get to the park?|他怎麼去公園？|🏞️|he 用 does。
They {ride|rides|are ride} their bikes to school.|他們騎腳踏車上學。|🚲|they 後面不加 s。
Let's {take|takes|taking} a taxi.|我們搭計程車吧。|🚕|Let's 後面用原形。
We can {take|takes|to take} the MRT.|我們可以搭捷運。|🚇|can 後面用原形。
My father {drives|drive|is drive} to work.|我爸爸開車上班。|🚙|My father 是「他」，要加 s。
It {takes|take|is take} ten minutes.|要花十分鐘。|⏱️|It 後面要加 s。
Do you go {by|on|at} bike?|你騎腳踏車去嗎？|🚴`, swap: `
I go by bus.|變成「走路去」|I go on foot.=我走路去。|I go in foot.|I go on feet.|走路是 on foot。
How do you go to school?|選出正確的回答|By bike.=騎腳踏車。|At seven.|With my friend.|How 問的是「怎麼去」。
I take the bus.|把 I 換成 Tom|Tom takes the bus.=湯姆搭公車。|Tom take the bus.|Tom is take the bus.
You go by train.|變成問句|Do you go by train?=你搭火車去嗎？|Are you go by train?|Does you go by train?
I go to school by bike.|用 ride 說說看|I ride my bike to school.=我騎腳踏車上學。|I by my bike to school.|I ride to school my bike.|ride 是「騎」。`,
      learn: { cols: [['誰', ['I', 'She']], ['怎麼去', ['bus', 'train', 'car', 'bike', 'plane', 'foot']]], f: (a, b) => { const v = ['bus', 'train', 'car', 'bike', 'plane', 'foot'][b], p = b === 5 ? 'on' : 'by'; return [`${a ? 'She' : 'I'} ${i(a ? 'goes' : 'go')} there ${i(p)} ${v}.`, `${a ? '她' : '我'}${['搭公車', '搭火車', '開車', '騎腳踏車', '搭飛機', '走路'][b]}去那裡。`, ['🚌', '🚆', '🚗', '🚲', '✈️', '🚶'][b], b === 5 ? '走路很特別：on foot' : `by ${v}：中間不用加 a 或 the`]; } },
      key: [['問：How do you go to school?', '搭車：by bus、by train、by car。走路：on foot。', '也可以用動詞說：take the bus、ride a bike、walk。'], ['I go to school by a bus.', 'I go to school by bus.', 'by 後面直接接 bus，不加 a。']] },
    { id: 's20', st: 3, ico: '🗺️', name: '問路、指路', sub: 'Turn left.、next to、across from', gr: 5, why: '指路先說動作：Go straight. Turn left. Turn right.', rows: `
Where {is|are|does} the post_office?|郵局在哪裡？|🏤|post office 是一個，用 is。
It is next {to|of|at} the school.|它在學校旁邊。|🏫|「在旁邊」是 next to。
The bank is {between|next|under} the_park_and_the_school.|銀行在公園和學校中間。|🏦|「在兩個中間」是 between…and…。
Go {straight|strong|street} for two_blocks.|直走兩個路口。|⬆️|straight 是「直直地」。
Turn {left|leave|lift} at the corner.|在轉角左轉。|⬅️|left 是左邊。
Turn {right|write|light} at the bank.|在銀行右轉。|➡️|right 是右邊。
It is {on|in|at} your left.|它在你的左邊。|👈|在左邊：on your left。
How {can|am|is} I get to the library?|我要怎麼去圖書館？|📚|問路：How can I get to…?
The library is {across|cross|under} from the park.|圖書館在公園對面。|🏞️|「在對面」是 across from。
You can't {miss|misses|missing} it.|你一定找得到。|👀|can't 後面用原形。
The store is {in front|front|in front it} of my house.|商店在我家前面。|🏪|「在前面」是 in front of。
Is there a hospital {near|nears|next} here?|這附近有醫院嗎？|🏥|near 是「附近」。
{Cross|Across|Crosses} the street here.|從這裡過馬路。|🚸|「過」馬路是動詞 cross。`, swap: `
Where is the zoo?|選出正確的回答|It's next to the park.=在公園旁邊。|It's very big.|It's Monday.|Where 問的是「哪裡」。
How can I get to the bank?|選出正確的回答|Go straight and turn left.=直走，再左轉。|I go to the bank.|Yes, you can.
The shop is on your left.|換成「右邊」|The shop is on your right.=商店在你的右邊。|The shop is on your light.|The shop is on your write.
Turn left.|變成「不要左轉」|Don't turn left.=不要左轉。|Not turn left.|Doesn't turn left.|叫人不要做，用 Don't。
Thank you for your help.|選出正確的回答|You're welcome.=不客氣。|Yes, please.|I'm fine.`,
      col: '怎麼說', learn: `直走|Go *straight*.|直走。|⬆️|一直往前走
左轉|Turn *left*.|左轉。|⬅️|left 左邊
右轉|Turn *right*.|右轉。|➡️|right 右邊
旁邊|It's *next* *to* the bank.|在銀行旁邊。|🏦🏫|next to：在旁邊
對面|It's *across* *from* the park.|在公園對面。|🏞️↔️🏫|across from：在對面
中間|It's *between* the bank and the park.|在銀行和公園中間。|🏦🏫🏞️|between A and B：在兩個中間`,
      key: [['問路：Where is the…? 或 How can I get to the…?', '指路：Go straight.、Turn left.、Turn right.', '位置：next to 旁邊、across from 對面、between…and… 中間、in front of 前面。'], ['It is next the school.', 'It is next to the school.', 'next 後面要加 to。']] },
    { id: 's21', st: 3, ico: '⭐', name: '我最喜歡', sub: 'My favorite…、I am good at…', gr: 5, why: 'favorite 是「最喜歡的」，前面放 my、your、his、her。', rows: `
What is your {favorite|like|love} color?|你最喜歡什麼顏色？|🌈
My favorite color {is|are|am} blue.|我最喜歡的顏色是藍色。|💙|color 是一個，用 is。
My {favorite|like|love} sport is tennis.|我最喜歡的運動是網球。|🎾
What subject {do|does|are} you like?|你喜歡什麼科目？|📚|you 和動作 like，用 do。
I like art {best|good|more good}.|我最喜歡美術。|🎨|「最喜歡」也可以說 like…best。
Math {is|are|am} my favorite subject.|數學是我最喜歡的科目。|➗|Math 是一個科目，用 is。
{Her|She|He} favorite animal is the panda.|她最喜歡的動物是貓熊。|🐼|favorite 前面要放 her（她的）。
Who is your favorite {singer|sing|sings}?|你最喜歡的歌手是誰？|🎤|sing 是唱，singer 是唱歌的人。
We have {science|sciences|a science} ~on_Friday.|我們星期五有自然課。|🔬|科目前面不加 a，也不加 s。
What class {do|are|does} we have today?|我們今天有什麼課？|🗒️|we 和動作 have，用 do。
I am good {at|in|on} English.|我英語很好。|🔤|「很會」是 be good at。
He is good at {swimming|swim|swims}.|他很會游泳。|🏊|at 後面的動作要加 ing。
I {don't|doesn't|am not} like history very_much.|我不太喜歡歷史。|📜|I 用 don't。`, swap: `
What's your favorite fruit?|選出正確的回答|I like apples best.=我最喜歡蘋果。|I'm an apple.|It's favorite.
I like red best.|用 favorite 說說看|My favorite color is red.=我最喜歡的顏色是紅色。|My like color is red.|I favorite red.|favorite 前面放 my。
My favorite sport is soccer.|把 My 換成「他的」|His favorite sport is soccer.=他最喜歡的運動是足球。|He favorite sport is soccer.|Him favorite sport is soccer.
I am good at dancing.|dancing 換成「唱歌」|I am good at singing.=我很會唱歌。|I am good at sing.|I am good at sings.|at 後面的動作加 ing。
What subject do you like?|選出正確的回答|I like science.=我喜歡自然。|I like Friday.|I am a student.|subject 是科目。`,
      learn: { cols: [['誰的', ['My', 'Your', 'His', 'Her']], ['最喜歡的', ['color', 'sport', 'subject', 'animal', 'food']]], f: (a, b) => [`${i(['My', 'Your', 'His', 'Her'][a])} ${i('favorite')} ${['color', 'sport', 'subject', 'animal', 'food'][b]} is ${['green', 'basketball', 'English', 'the dog', 'pizza'][b]}.`, `${['我', '你', '他', '她'][a]}最喜歡的${['顏色是綠色', '運動是籃球', '科目是英語', '動物是狗', '食物是披薩'][b]}。`, ['💚', '🏀', '🔤', '🐶', '🍕'][b], 'favorite 前面放「誰的」'] },
      key: [["問：What's your favorite color?", '兩種說法：My favorite color is blue. ＝ I like blue best.', '很會做什麼：I am good at singing.（at 後面加 ing）'], ['I favorite blue.', 'My favorite color is blue.', 'favorite 不是動詞，前面要放 my。']] },

    // ════ 第五站：句子的小零件 ════
    { id: 's22', st: 4, ico: '🎒', name: '我的、你的、他的', sub: "my、your、his、her、Tom's", gr: 4, why: '「誰的」後面要接東西：my 我的、your 你的、his 他的、her 她的、our 我們的、their 他們的。', rows: `
This is {my|I|me} mother.|這是我的媽媽。|👩
{Your|You|Yours} bag is new.|你的書包是新的。|🎒
{His|He|Him} name is Ken.|他的名字是肯。|👦
{Her|She|Hers} hair is long.|她的頭髮很長。|👧
{Our|We|Us} classroom is clean.|我們的教室很乾淨。|🏫
{Their|They|Them} house is big.|他們的房子很大。|🏠
The dog likes {its|it|it is} ball.|這隻狗喜歡牠的球。|🐶|its 是「牠的」。
This is {Tom's|Tom|Toms} hat.|這是湯姆的帽子。|🧢|名字後面加 's，就是「誰的」。
My {sister's|sister|sister is} room is small.|我姊姊的房間很小。|🚪|「我姊姊的」是 my sister's。
What is {her|she|hers} name?|她叫什麼名字？|📛
I love {my|I|mine} family.|我愛我的家人。|💖
That is my {father's|father|father is} car.|那是我爸爸的車。|🚗|「爸爸的」是 father's。
We like {our|we|us} teacher.|我們喜歡我們的老師。|👩‍🏫`, swap: `
This is my pen.|my 換成「他的」|This is his pen.=這是他的筆。|This is he pen.|This is him pen.
She has a cat.|說說「她的貓」很可愛|Her cat is cute.=她的貓很可愛。|She cat is cute.|Hers cat is cute.
This is Amy's book.|把 Amy's 換成「她的」|This is her book.=這是她的書。|This is she book.|This is hers book.
I have a dog.|說說「牠的名字」|Its name is Lucky.=牠的名字是 Lucky。|It name is Lucky.|He's name is Lucky.
They have a car.|說說「他們的車」是紅色|Their car is red.=他們的車是紅色的。|They car is red.|Them car is red.`,
      learn: { cols: [['誰的', ['我的', '你的', '他的', '她的', '我們的', '他們的', '湯姆的']], ['東西', ['bag', 'dog', 'room']]], f: (a, b) => [`This is ${i(['my', 'your', 'his', 'her', 'our', 'their', "Tom's"][a])} ${['bag', 'dog', 'room'][b]}.`, `這是${['我的', '你的', '他的', '她的', '我們的', '他們的', '湯姆的'][a]}${['書包', '狗', '房間'][b]}。`, ['🙋', '👉', '👦', '👧', '👫', '👥', '🧒'][a] + ['🎒', '🐶', '🚪'][b], ['I → my', 'you → your', 'he → his', 'she → her', 'we → our', 'they → their', "名字加 's"][a]] },
      key: [['I → my、you → your、he → his、she → her、it → its、we → our、they → their。', "人名後面加 's：Tom's hat。", '後面一定要接東西。'], ['This is he book.', 'This is his book.', '「他的」是 his。']] },
    { id: 's23', st: 4, ico: '🔑', name: '這是誰的？是我的', sub: 'Whose…? It is mine.', gr: 5, why: 'my 後面要接東西（my book）；mine 就是「我的東西」，後面不用再接。', rows: `
This book is {mine|my|me}.|這本書是我的。|📕
That hat is {yours|your|you}.|那頂帽子是你的。|🧢
The red bag is {hers|her|she}.|紅色的包包是她的。|👜
The bike is {his|he|him}.|這輛腳踏車是他的。|🚲|「他的」不管後面有沒有東西，都是 his。
The ball is {ours|our|us}.|這顆球是我們的。|⚽
The big house is {theirs|their|them}.|那間大房子是他們的。|🏠
{Whose|Who|Who is} shoes are these?|這些是誰的鞋子？|👟|「誰的」是 Whose。
Whose cup {is|are|do} this?|這是誰的杯子？|☕|this 是一個，用 is。
These pens {are|is|am} mine.|這些筆是我的。|🖊️|these pens 是很多個，用 are。
Is this umbrella {yours|your|you}?|這把雨傘是你的嗎？|☂️
It is not {my|mine|me} coat.|這不是我的外套。|🧥|後面有 coat，用 my。
The new one is {Tom's|Tom|Toms}.|新的那個是湯姆的。|🆕|名字加 's，後面可以不接東西。
{Mine|My|Me} is blue.|我的是藍色的。|💙|後面沒有東西，用 mine。`, swap: `
This is my book.|換成「這本書是我的」|This book is mine.=這本書是我的。|This book is my.|This book is me.
Whose hat is this?|選出正確的回答|It's hers.=是她的。|It's her.|It's she.|後面沒有東西，用 hers。
This is our car.|換成「這輛車是我們的」|This car is ours.=這輛車是我們的。|This car is our.|This car is us.
Are these your socks?|選出正確的回答|No, they aren't mine.=不，不是我的。|No, they aren't my.|No, it isn't mine.|these 是很多個，用 they。
That is his bike.|換成「那輛腳踏車是他的」|That bike is his.=那輛腳踏車是他的。|That bike is he.|That bike is him.`,
      learn: { cols: [['誰的', ['我的', '你的', '他的', '她的', '我們的', '他們的']], ['怎麼說', ['後面有東西', '後面沒有東西']]], f: (a, b) => { const A = ['my', 'your', 'his', 'her', 'our', 'their'][a], B = ['mine', 'yours', 'his', 'hers', 'ours', 'theirs'][a], z = ['我的', '你的', '他的', '她的', '我們的', '他們的'][a]; return [b ? `This book is ${i(B)}.` : `This is ${i(A)} book.`, b ? `這本書是${z}。` : `這是${z}書。`, ['🙋', '👉', '👦', '👧', '👫', '👥'][a] + '📕', a === 2 ? 'his 兩種都一樣' : `${A} ＋ 東西 ＝ ${B}`]; } },
      key: [['my book ＝ mine；your book ＝ yours；her book ＝ hers。', 'ours、theirs 也是一樣，後面不接東西。', '問「誰的」：Whose book is this?'], ['This is mine book.', 'This is my book.', '後面有 book，就用 my。']] },
    { id: 's24', st: 4, ico: '🎯', name: '他喜歡我、我喜歡他', sub: 'me、him、her、us、them', gr: 5, why: '做動作的人放前面（I、he、she、we、they）；被動作碰到的人放後面，要換成 me、him、her、us、them。', rows: `
I like {him|he|his}.|我喜歡他。|💖
He can help {me|I|my}.|他可以幫我。|🆘
Look at {her|she|hers}.|看看她。|👀
Do you know {them|they|their}?|你認識他們嗎？|👥
My mom loves {us|we|our}.|我媽媽愛我們。|👩
This gift is for {her|she|hers}.|這個禮物是給她的。|🎁|for 後面也要用 her。
Give {me|I|my} the book.|給我那本書。|📕
He plays with {them|they|their}.|他跟他們一起玩。|🛝|with 後面也要用 them。
Tell {us|we|our} a story.|說個故事給我們聽。|📖
{She|Her|Hers} likes him.|她喜歡他。|👧|做動作的人放前面，用 She。
{They|Them|Their} help us.|他們幫助我們。|🤝|做動作的人放前面，用 They。
I want to talk to {him|he|his}.|我想跟他說話。|💬|to 後面也要用 him。
Can you call {me|I|my} tonight?|你今天晚上可以打電話給我嗎？|📞`, swap: `
I like Amy.|把 Amy 換成「她」|I like her.=我喜歡她。|I like she.|I like hers.
I see Tom and Ken.|把 Tom and Ken 換成「他們」|I see them.=我看到他們。|I see they.|I see him.|兩個人用 them。
I help him.|兩個人對調|He helps me.=他幫助我。|Him helps I.|He help me.|he 放前面，me 放後面，help 要加 s。
This cake is for Mom.|把 Mom 換成「我們」|This cake is for us.=這個蛋糕是給我們的。|This cake is for we.|This cake is for our.
Do you like these shoes?|選出正確的回答|Yes, I like them.=對，我喜歡。|Yes, I like it.|Yes, I like they.|shoes 是很多個，用 them。`,
      learn: { cols: [['誰做動作', ['I', 'He', 'She', 'We', 'They']], ['幫助誰', ['me', 'him', 'her', 'us', 'them']]], f: (a, b) => { const A = ['I', 'He', 'She', 'We', 'They'][a], B = ['me', 'him', 'her', 'us', 'them'][b], z = ['我', '他', '她', '我們', '他們'], h = a === 1 || a === 2; return a === b ? [`${i(A)} → ${i(B)}`, `${z[a]}（放前面）→ ${z[b]}（放後面）`, ['🙋', '👦', '👧', '👫', '👥'][a], `${A} 和 ${B} 是同一個人，再選別人看看`] : [`${i(A)} help${h ? 's' : ''} ${i(B)}.`, `${z[a]}幫助${z[b]}。`, ['🙋', '👦', '👧', '👫', '👥'][a] + '🤝' + ['🙋', '👦', '👧', '👫', '👥'][b], `前面用 ${A}，後面用 ${B}`]; } },
      key: [['I → me、he → him、she → her、we → us、they → them。you 和 it 不變。', '動詞後面、for／with／to／at 後面，都用 me、him、her、us、them。'], ['I like she.', 'I like her.', '動詞後面要用 her。']] },
    { id: 's25', st: 4, ico: '👶', name: '一個變很多個', sub: 'boxes、babies、children、feet', gr: 5, why: '很多個，名詞通常加 s；有些字的變化比較特別。', rows: `
I have two {boxes|boxs|box}.|我有兩個盒子。|📦|x、s、ch、sh 結尾的字加 es。
There are three {babies|babys|baby} ~in_the_room.|房間裡有三個寶寶。|👶|baby 去掉 y，加 ies。
I can see five {children|childs|child}.|我看到五個小孩。|🧒|child 變 children，要記起來。
She has two {watches|watchs|watch}.|她有兩支手錶。|⌚|ch 結尾加 es。
Brush your {teeth|tooths|toothes}.|刷你的牙齒。|🪥|tooth 變 teeth。
My {feet|foots|foot} are cold.|我的腳很冷。|🦶|foot 變 feet。
Those {men|mans|man} are tall.|那些男人很高。|👨|man 變 men。
The {women|womans|woman} are teachers.|那些女人是老師。|👩‍🏫|woman 變 women。
I like {tomatoes|tomatos|tomatoss}.|我喜歡番茄。|🍅|tomato 加 es。
We saw ten {sheep|sheeps|sheepes}.|我們看到十隻綿羊。|🐑|sheep 一隻、很多隻都一樣。
He eats two {sandwiches|sandwichs|sandwich}.|他吃兩個三明治。|🥪|ch 結尾加 es。
I have many {toys|toyes|toies}.|我有很多玩具。|🧸|y 前面是 o，直接加 s。
The {leaves|leafs|leaf} are yellow.|葉子是黃色的。|🍂|leaf 去掉 f，加 ves。`, swap: `
There is one child.|one 換成 four|There are four children.=有四個小孩。|There are four childs.|There is four children.
I have a knife.|a 換成 two|I have two knives.=我有兩把刀。|I have two knifes.|I have two knife.|knife 變 knives。
This is a strawberry.|變成很多顆|These are strawberries.=這些是草莓。|These are strawberrys.|This are strawberries.
I see a mouse.|a 換成 three|I see three mice.=我看到三隻老鼠。|I see three mouses.|I see three mouse.|mouse 變 mice。
She has one dress.|one 換成 two|She has two dresses.=她有兩件洋裝。|She has two dress.|She has two dressies.|s 結尾加 es。`,
      learn: { cols: [['幾個', ['一個', '三個']], ['東西', ['cat', 'box', 'baby', 'leaf', 'foot', 'child', 'sheep']]], f: (a, b) => { const O = [['cat', 'cats', '貓', '隻', '🐱', '大部分加 s'], ['box', 'boxes', '盒子', '個', '📦', 'x 結尾加 es'], ['baby', 'babies', '寶寶', '個', '👶', '去掉 y，加 ies'], ['leaf', 'leaves', '葉子', '片', '🍂', '去掉 f，加 ves'], ['foot', 'feet', '腳', '隻', '🦶', 'oo 變 ee'], ['child', 'children', '小孩', '個', '🧒', '要記起來'], ['sheep', 'sheep', '綿羊', '隻', '🐑', '一隻和很多隻都一樣']][b]; return [`${a ? 'three' : 'one'} ${i(O[a ? 1 : 0])}`, `${a ? '三' : '一'}${O[3]}${O[2]}`, a ? O[4].repeat(3) : O[4], a ? `${O[0]} → ${O[1]}：${O[5]}` : '一個：不用變']; } },
      key: [['大部分加 s：cats、dogs。', 's、x、ch、sh 結尾加 es：buses、boxes、watches。', '子音＋y 變 ies：baby → babies。', '要記的：child → children、man → men、foot → feet、tooth → teeth。'], ['I see three childs.', 'I see three children.', 'child 的變化很特別，要記起來。']] },
    { id: 's26', st: 4, ico: '🥛', name: '一些、很多、沒有', sub: 'some、any、many、much、a lot of', gr: 6, why: '可以一個一個數的用 many；不能數的（水、牛奶、錢、時間）用 much。', rows: `
I have {some|any|a} apples.|我有一些蘋果。|🍎|「有一些」用 some。
I don't have {any|some|a} money.|我沒有錢。|💰|「沒有」的句子用 any。
Do you have {any|a|an} questions?|你有問題嗎？|❓|問「有沒有」常用 any。
There is {some|any|many} milk in_the_glass.|杯子裡有一些牛奶。|🥛|milk 不能數，用 some。
How {much|many|old} water do you drink?|你喝多少水？|💧|water 不能數，用 How much。
How {many|much|old} eggs do you need?|你需要幾顆蛋？|🥚|eggs 可以數，用 How many。
There are {many|much|a} cars on_the_road.|路上有很多車。|🚗|cars 可以數，用 many。
I don't have {much|many|a} time.|我沒有很多時間。|⏳|time 不能數，用 much。
She has {a lot of|a lot|lot of} friends.|她有很多朋友。|👭|a lot of 能數、不能數都可以用。
There {isn't|aren't|don't} any juice.|沒有果汁了。|🧃|juice 不能數，用 isn't。
There {aren't|isn't|don't} any chairs.|沒有椅子了。|🪑|chairs 是很多個，用 aren't。
We need {a little|a few|many} sugar.|我們需要一點糖。|🍚|sugar 不能數，「一點」用 a little。
I have {a few|a little|much} books.|我有幾本書。|📚|books 可以數，「幾個」用 a few。`, swap: `
I have some pens.|變成「沒有」|I don't have any pens.=我沒有筆。|I don't have some pens.|I have any pens.|「沒有」的句子，some 換成 any。
There is some water.|water 換成 cookies|There are some cookies.=有一些餅乾。|There is some cookies.|There are any cookies.
How many eggs do you want?|eggs 換成 milk|How much milk do you want?=你想要多少牛奶？|How many milk do you want?|How much milks do you want?
How much rice do you want?|選出正確的回答|Just a little.=一點點就好。|Just a few.|At six.|rice 不能數，用 a little。
She has many friends.|用 a lot of 說說看|She has a lot of friends.=她有很多朋友。|She has a lot friends.|She has lot of friends.`,
      learn: { cols: [['東西', ['apples', 'books', 'water', 'milk', 'money']], ['怎麼說', ['有一些', '沒有', '有很多', '問有多少']]], f: (a, b) => { const n = ['apples', 'books', 'water', 'milk', 'money'][a], c = a < 2, z = ['蘋果', '書', '水', '牛奶', '錢'][a], m = c ? 'many' : 'much'; return [[`I have ${i('some')} ${n}.`, `I ${i("don't")} have ${i('any')} ${n}.`, `I have ${i('a lot of')} ${n}.`, `How ${i(m)} ${n} do you have?`][b], [`我有一些${z}。`, `我沒有${z}。`, `我有很多${z}。`, `你有多少${z}？`][b], ['🍎', '📚', '💧', '🥛', '💰'][a], c ? `${n} 可以一個一個數：many、a few` : `${n} 不能一個一個數：much、a little`]; } },
      key: [['有一些：some。沒有、問有沒有：any。', '能數的：many、a few。不能數的：much、a little。', 'a lot of 兩種都可以用。'], ['How many water do you drink?', 'How much water do you drink?', 'water 不能一個一個數。']] },
    { id: 's27', st: 4, ico: '📣', name: '請你做、不要做', sub: "Open the door.、Don't run.、Let's go.", gr: 4, why: '叫別人做事，直接用動詞原形開頭；叫別人不要做，前面加 Don\'t。', rows: `
{Open|Opens|Opening} the door.|打開門。|🚪
{Don't|Not|Doesn't} run in the hallway.|不要在走廊上跑。|🏃
{Be|Is|Are} quiet, please.|請安靜。|🤫|沒有動作的字，前面用 Be。
{Don't|Not|Isn't} be late.|不要遲到。|⏰
{Sit|Sits|Sitting} down, please.|請坐下。|🪑
Let's {go|goes|going} home.|我們回家吧。|🏠|Let's ＝ 我們一起……吧，後面用原形。
Let's {play|plays|to play} a game.|我們來玩遊戲吧。|🎲|Let's 後面用原形。
{Wash|Washes|Washing} your hands.|洗你的手。|🧼
{Don't|Doesn't|Not} touch it.|不要碰它。|✋
{Listen|Listens|Listening} to the teacher.|聽老師說。|👂
Don't {eat|eats|eating} in_class.|上課不要吃東西。|🍪|Don't 後面用原形。
{Close|Closes|Closing} your eyes.|閉上你的眼睛。|😌
{Let's|Let|Lets} clean the classroom.|我們來打掃教室吧。|🧹|Let's 有一撇，是 Let us 合起來的。`, swap: `
You are quiet.|變成「安靜！」|Be quiet.=安靜。|Are quiet.|Is quiet.|am、is、are 的原形是 be。
Run here.|變成「不要」|Don't run here.=不要在這裡跑。|Not run here.|Doesn't run here.
We play basketball.|變成「我們一起……吧」|Let's play basketball.=我們來打籃球吧。|Let's plays basketball.|Let's playing basketball.
Let's go to the park.|選出適合的回答|OK. Good idea!=好啊，好主意！|Yes, you do.|No, it isn't.
Be late.|變成「不要」|Don't be late.=不要遲到。|Not be late.|Don't are late.`,
      col: '對別人說', learn: `請做|*Open* the window.|打開窗戶。|🪟|動詞原形開頭，不用說 You
不要做|*Don't* open the window.|不要打開窗戶。|🙅|前面加 Don't
有禮貌|Open the window, *please*.|請打開窗戶。|🙏|加上 please 更有禮貌
一起做|*Let's* open the window.|我們來開窗吧。|🤝|Let's ＝ 我們一起……吧
安靜|*Be* quiet.|安靜。|🤫|quiet 不是動作，用 Be
不要遲到|*Don't* *be* late.|不要遲到。|⏰|late 不是動作，用 Don't be`,
      key: [['請你做：動詞原形開頭。Stand up.', "不要做：Don't ＋ 原形。Don't run.", "我們一起：Let's ＋ 原形。Let's go."], ['No run here.', "Don't run here.", "叫別人不要做，用 Don't。"]] },
    { id: 's28', st: 4, ico: '📍', name: 'in、on、at 怎麼選', sub: '地點和時間的小字', gr: 6, why: '範圍大的用 in，在表面上或哪一天用 on，一個點（幾點、哪一站）用 at。', rows: `
I am {at|in|on} home.|我在家。|🏠|在家是 at home。
She lives {in|on|at} Taiwan.|她住在台灣。|🏝️|國家、城市範圍大，用 in。
The picture is {on|in|at} the wall.|圖畫在牆上。|🖼️|貼在表面上用 on。
We eat lunch {at|in|on} noon.|我們中午吃午餐。|🍱|中午是 at noon。
I was born {in|on|at} May.|我在五月出生。|👶|幾月用 in。
I have a party {on|in|at} my birthday.|我生日那天有派對。|🎂|哪一天用 on。
We play outside {on|in|at} Sunday_morning.|我們星期日早上在外面玩。|🛝|有說星期幾的早上，用 on。
Flowers open {in|on|at} spring.|花在春天開。|🌸|季節用 in。
Our classroom is {on|in|at} the second floor.|我們的教室在二樓。|🏫|在幾樓用 on。
Wash your hands {before|after|under} dinner.|吃晚餐前要洗手。|🧼|before 是「在……之前」。
I do my homework {after|before|under} school.|我放學後寫功課。|📝|after 是「在……之後」。
He sits {between|on|at} Tom_and_Amy.|他坐在湯姆和艾咪中間。|🪑|兩個中間用 between。
They wait {at|on|over} the bus_stop.|他們在公車站等車。|🚏|一個地點用 at。`, swap: `
I play on Sunday.|Sunday 換成 the morning|I play in the morning.=我早上玩。|I play on the morning.|I play at the morning.
I live in Taipei.|Taipei 換成 the second floor|I live on the second floor.=我住在二樓。|I live in the second floor.|I live at the second floor.
We have art on Monday.|Monday 換成 nine|We have art at nine.=我們九點有美術課。|We have art on nine.|We have art in nine.
Brush your teeth after breakfast.|換成「睡覺前」|Brush your teeth before bed.=睡覺前要刷牙。|Brush your teeth after bed.|Brush your teeth under bed.
Where is Mom?|選出正確的回答|She is at home.=她在家。|She is on home.|She is in May.`,
      col: '哪裡、什麼時候', learn: `台灣|I live *in* Taiwan.|我住在台灣。|🏝️|大地方用 in
二樓|I live *on* the second floor.|我住在二樓。|🏢|樓層用 on
家|I am *at* home.|我在家。|🏠|在家、在學校用 at
五月|I swim *in* May.|我五月游泳。|🌷|月份、季節、年用 in
星期日|I swim *on* Sunday.|我星期日游泳。|📆|哪一天用 on
三點|I swim *at* three.|我三點游泳。|🕒|幾點用 at
晚餐前|I swim *before* dinner.|我晚餐前游泳。|🍽️|before 之前、after 之後`,
      key: [['in：國家、城市、月份、季節、早上。', 'on：表面上、樓層、星期幾、哪一天。', 'at：幾點、晚上、在家、在學校、車站。'], ['I was born on May.', 'I was born in May.', '月份用 in；有說幾號才用 on。']] },

    // ════ 第六站：國中一年級（一）════
    { id: 's29', st: 5, ico: '📊', name: '總是、常常、從不', sub: 'always、usually、often、sometimes、never', gr: 6, why: '這些字放在動詞的前面；有 am、is、are 的時候，放在後面。', rows: `
She {always|is always|does always} gets up early.|她總是很早起床。|🌅
I {usually|am usually|usual} walk to school.|我通常走路上學。|🚶
He {often|is often|oftens} plays tennis.|他常常打網球。|🎾
We {sometimes|are sometimes|some} eat out.|我們有時候在外面吃。|🍜
I {never|don't never|am never} eat candy.|我從來不吃糖果。|🍬|never 已經有「不」了，不用再加 don't。
He is {never|don't|doesn't} late.|他從來不遲到。|⏰|有 is，never 放在 is 後面。
They are {always|do always|does always} happy.|他們總是很開心。|😊|有 are，always 放在 are 後面。
How {often|many|old} do you swim?|你多久游泳一次？|🏊|問「多常」用 How often。
I swim {twice|two|second} a_week.|我一星期游泳兩次。|🏊‍♀️|once 一次、twice 兩次、three times 三次。
She goes there {once|one|first} a_month.|她一個月去那裡一次。|📅|once 是「一次」。
It often {rains|rain|raining} here.|這裡常常下雨。|🌧️|It 後面的動詞還是要加 s。
Tom usually {has|have|having} lunch at_home.|湯姆通常在家吃午餐。|🍱|中間放了 usually，動詞還是要變。
Do you always {get|gets|getting} up early?|你總是很早起床嗎？|🌄|前面有 Do，用原形。`, swap: `
I am late.|加上 never|I am never late.=我從來不遲到。|I don't never late.|I never late.|放在 am 後面。
She walks to school.|加上 usually|She usually walks to school.=她通常走路上學。|She is usually walks to school.|She usually walk to school.
How often do you play chess?|選出正確的回答|Three times a week.=一星期三次。|At three o'clock.|With my brother.|How often 問「多久一次」。
He always eats breakfast.|換成「從來不」|He never eats breakfast.=他從來不吃早餐。|He doesn't never eat breakfast.|He never eat breakfast.
I often read.|變成問句|Do you often read?=你常常看書嗎？|Are you often read?|Do often you read?`,
      learn: { cols: [['多常', ['always', 'usually', 'often', 'sometimes', 'never']], ['哪一種', ['有動作', '有 is']]], f: (a, b) => { const w = ['always', 'usually', 'often', 'sometimes', 'never'][a], n = [5, 4, 3, 2, 0][a]; return [b ? `He is ${i(w)} late.` : `He ${i(w)} drinks milk.`, `他${['總是', '通常', '常常', '有時候', '從來不'][a]}${b ? '遲到' : '喝牛奶'}。`, `<span style="font-size:2rem">${'🟩'.repeat(n)}${'⬜'.repeat(5 - n)}</span>`, b ? '有 is：放在 is 後面' : '有動作：放在動詞前面']; } },
      key: [['次數由多到少：always、usually、often、sometimes、never。', '有動作：放在動詞前面。有 am／is／are：放在後面。', '問多常：How often…? 回答：Once a week. Every day.'], ["I don't never eat candy.", 'I never eat candy.', 'never 就有「不」的意思了。']] },
    { id: 's30', st: 5, ico: '👩‍⚕️', name: '他是做什麼的', sub: 'What does he do? He is a doctor.', gr: 6, why: '問工作：What does he do? 回答：He is a doctor.（前面要有 a 或 an）', rows: `
What {does|do|is} your father do?|你爸爸做什麼工作？|👨|your father 是「他」，用 does。
He is {a|an|two} doctor.|他是醫生。|👨‍⚕️|一個人的工作，前面要有 a。
What {do|does|are} your parents do?|你的爸媽做什麼工作？|👨‍👩‍👧|parents 是兩個人，用 do。
She {works|work|is work} in_a_hospital.|她在醫院工作。|🏥|she 後面的動詞加 s。
My uncle is {an|a|two} engineer.|我叔叔是工程師。|👷|engineer 開頭是 e 的聲音，用 an。
Who {is|are|does} that tall man?|那個高高的男人是誰？|🧍‍♂️|that man 是一個，用 is。
They {are|is|do} police_officers.|他們是警察。|👮|they 用 are。
What does she {do|does|doing}?|她做什麼工作？|👩|前面有 does，後面用 do。
My brother {teaches|teach|is teach} math.|我哥哥教數學。|➗|teach 加 es。
He is a good {cook|cooks|cooking}.|他是個好廚師。|👨‍🍳|a 後面是一個人：cook。
I want to {be|am|is} a teacher.|我想當老師。|👩‍🏫|to 後面用原形 be。
{Are|Is|Do} you a nurse?|你是護理師嗎？|👩‍⚕️|把 are 搬到最前面。
My aunt {drives|drive|is drive} a taxi.|我阿姨開計程車。|🚕|My aunt 是「她」，要加 s。`, swap: `
What does he do?|選出正確的回答|He is a farmer.=他是農夫。|He is tall.|He is at home.|What does he do 是問工作。
He is a singer.|問問他的工作|What does he do?=他是做什麼的？|What do he do?|What is he do?
She is a teacher.|用 teach 說說看|She teaches English.=她教英語。|She teach English.|She is teach English.
My mother is a nurse.|把 My mother 換成 They|They are nurses.=他們是護理師。|They are nurse.|They are a nurses.
What do you want to be?|選出正確的回答|I want to be a cook.=我想當廚師。|I want be a cook.|I am want a cook.`,
      learn: { cols: [['誰', ['He', 'She', 'They']], ['工作', ['teacher', 'doctor', 'engineer', 'cook', 'farmer']]], f: (a, b) => { const n = ['teacher', 'doctor', 'engineer', 'cook', 'farmer'][b], an = b === 2 ? 'an' : 'a'; return [`${['He', 'She', 'They'][a]} ${i(a === 2 ? 'are' : 'is')} ${a === 2 ? n + i('s') : i(an) + ' ' + n}.`, `${['他', '她', '他們'][a]}是${['老師', '醫生', '工程師', '廚師', '農夫'][b]}。`, ['👩‍🏫', '👩‍⚕️', '👷', '👨‍🍳', '👩‍🌾'][b], a === 2 ? '兩個人以上，後面加 s，前面不用 a' : `一個人，前面要有 ${an}`]; } },
      key: [['問工作：What does he do? What do you do?', '回答：He is a doctor. 前面要有 a 或 an。', '想當什麼：I want to be a teacher.'], ['He is doctor.', 'He is a doctor.', '一個人的工作，前面要有 a。']] },
    { id: 's31', st: 5, ico: '🎯', name: '想要做、喜歡做、必須做', sub: 'want to、like to、like ＋ ing、have to', gr: 6, why: '一句話有兩個動作時，中間要加 to，或是把第二個動作加 ing。', rows: `
I want {to go|go|going} home.|我想要回家。|🏠
She wants {to buy|buy|buys} a hat.|她想要買一頂帽子。|🧢
I like {swimming|swim|swims}.|我喜歡游泳。|🏊|like 後面的動作加 ing，或用 to swim。
He likes {to play|play|plays} chess.|他喜歡下棋。|♟️|like 後面可以用 to ＋ 原形。
We have {to clean|clean|cleaning} the classroom.|我們必須打掃教室。|🧹|have to 是「必須」。
She {has to|have to|is to} do homework.|她必須寫功課。|📝|she 後面用 has to。
I need {to study|study|studies} English.|我需要讀英語。|🔤|need 後面用 to ＋ 原形。
They love {dancing|dance|dances}.|他們很愛跳舞。|💃|love 後面的動作加 ing，或用 to dance。
I enjoy {reading|read|reads} books.|我很享受看書。|📖|enjoy 後面的動作要加 ing。
Do you want {to come|come|coming} with_us?|你想要跟我們一起來嗎？|🙌
You don't have {to wait|wait|waiting}.|你不必等。|⏳|don't have to 是「不必」。
What do you want {to do|do|doing}?|你想要做什麼？|🤔
He doesn't want {to eat|eat|eats} vegetables.|他不想吃蔬菜。|🥦`, swap: `
I want a dog.|a dog 換成「回家」|I want to go home.=我想要回家。|I want go home.|I want going home.
I have to go.|把 I 換成 He|He has to go.=他必須走了。|He have to go.|He has go.
She likes to sing.|換成 ing 的說法|She likes singing.=她喜歡唱歌。|She likes sing.|She like singing.
What do you want to do?|選出正確的回答|I want to play outside.=我想在外面玩。|I want play outside.|I am want to play outside.
You have to cook.|變成「不必」|You don't have to cook.=你不必煮菜。|You haven't to cook.|You don't have cook.`,
      learn: { cols: [['怎麼說', ['want to', 'like to', 'like ＋ ing', 'have to', "don't have to"]], ['做什麼', ['swim', 'read', 'cook']]], f: (a, b) => { const v = ['swim', 'read', 'cook'][b], g = ['swimming', 'reading', 'cooking'][b]; return [`I ${[i('want to') + ' ' + v, i('like to') + ' ' + v, 'like ' + i(g), i('have to') + ' ' + v, i("don't have to") + ' ' + v][a]}.`, `我${['想要', '喜歡', '喜歡', '必須', '不必'][a]}${['游泳', '看書', '煮菜'][b]}。`, ['🏊', '📖', '🍳'][b] + ['💭', '💖', '💖', '❗', '🆓'][a], a === 2 ? '沒有 to，動作就要加 ing' : 'to 後面用原形']; } },
      key: [['want to、need to、have to 後面用原形。', 'like、love 後面兩種都可以：like to swim ＝ like swimming。', 'enjoy 後面只能加 ing。'], ['I want go home.', 'I want to go home.', '兩個動作中間要有 to。']] },
    { id: 's32', st: 5, ico: '🚦', name: '一定要、應該、可以嗎', sub: 'must、should、may、could', gr: 6, why: 'must、should、may、could 都和 can 一樣：不加 s，後面用動詞原形。', rows: `
You must {wear|wears|wearing} a seat_belt.|你一定要繫安全帶。|🚗
She {must|musts|is must} study hard.|她一定要用功讀書。|📚
You {must not|don't must|must don't} run here.|你絕對不可以在這裡跑。|🚫|「絕對不可以」是 must not。
May I {come|comes|coming} in?|我可以進來嗎？|🚪
{May|Am|Does} I go to the restroom?|我可以去上廁所嗎？|🚻|有禮貌地問「可以嗎」用 May I。
Students {should|shoulds|are should} be on_time.|學生應該準時。|⏰
We should {be|are|is} kind.|我們應該友善。|💖|are 的原形是 be。
{Should|Are|Does} we take a bus?|我們應該搭公車嗎？|🚌|把 should 搬到最前面。
{Could|Are|Does} you open the window?|可以請你打開窗戶嗎？|🪟|Could you…? 比 Can you…? 更有禮貌。
He may {be|is|are} at_home.|他可能在家。|🏠|may 也可以說「可能」，後面用 be。
We must {follow|follows|following} the rules.|我們一定要遵守規則。|📋
I {should|am should|shoulds} say sorry.|我應該說對不起。|🙇
You {shouldn't|don't should|not should} be rude.|你不應該沒禮貌。|😤|不應該：shouldn't。`, swap: `
He is quiet.|加上 should|He should be quiet.=他應該安靜。|He should is quiet.|He shoulds be quiet.
You go now.|加上 must|You must go now.=你一定要現在走。|You must to go now.|You are must go now.
She goes to bed early.|加上 should|She should go to bed early.=她應該早點睡。|She should goes to bed early.|She shoulds go to bed early.
May I use your eraser?|選出適合的回答|Sure. Here you are.=好啊，給你。|Yes, I may.|You're welcome.
You should eat it.|變成「不應該」|You shouldn't eat it.=你不應該吃它。|You don't should eat it.|You should eat not it.`,
      learn: { cols: [['用哪一個', ['can', 'must', 'should', 'must not', "shouldn't", 'may']], ['做什麼', ['run', 'swim here', 'be quiet']]], f: (a, b) => { const w = ['can', 'must', 'should', 'must not', "shouldn't", 'may'][a]; return [`She ${i(w)} ${['run', 'swim here', 'be quiet'][b]}.`, `她${['可以', '一定要', '應該', '絕對不可以', '不應該', '可能會'][a]}${['跑步', '在這裡游泳', '安靜'][b]}。`, ['👌', '❗', '👍', '🚫', '👎', '🤷'][a] + ['🏃', '🏊', '🤫'][b], `${w} 不加 s，後面用原形`]; } },
      key: [['must 一定要、should 應該、may 可以／可能。', '不管是誰都不加 s，後面用原形。', '有禮貌地問：May I…?（我可以嗎）Could you…?（可以請你嗎）'], ['He must to go.', 'He must go.', 'must 後面直接接原形，不加 to。']] },
    { id: 's33', st: 5, ico: '🅰️', name: '哪一個？這一個', sub: 'Which、or、one、ones', gr: 6, why: '不想重複說東西的名字，一個用 one，很多個用 ones。', rows: `
{Which|Who|When} bag is yours?|哪一個書包是你的？|🎒|有幾個可以選，用 Which。
I like the red {one|ones|it}.|我喜歡紅色的那個。|🔴|一個用 one。
I want the blue {ones|one|them}.|我想要藍色的那些。|🔵|很多個用 ones。
Is he a_cook {or|and|but} a_farmer?|他是廚師還是農夫？|👨‍🍳|「還是」用 or。
I want a big {one|ones|it}.|我想要一個大的。|🎈|前面有 a，用 one。
This one {is|are|am} mine.|這一個是我的。|☝️|one 是一個，用 is。
Which {do|does|are} you want?|你想要哪一個？|🤔|you 和動作 want，用 do。
Do you want milk {or|and|so} juice?|你要牛奶還是果汁？|🥤|二選一用 or。
{Those|That|This} black ones are Tom's.|那些黑色的是湯姆的。|⚫|ones 是很多個，用 Those。
One is red, and {the other|other|another} is blue.|一個是紅色，另一個是藍色。|🔴🔵|只有兩個，剩下的那一個是 the other。
Can I try {another|other|others} one?|我可以試試別的嗎？|👕|「另外再一個」用 another。
Which {boy|boys|a boy} is your brother?|哪一個男孩是你弟弟？|👦|is 是一個，用 boy。
These {ones|one|it} are too small.|這些太小了。|👟|These 是很多個，用 ones。`, swap: `
I want the red apple.|不要重複說 apple|I want the red one.=我想要紅色的那個。|I want the red it.|I want the red ones.
I like the white shoes.|不要重複說 shoes|I like the white ones.=我喜歡白色的那雙。|I like the white one.|I like the white them.
Which do you want, rice or noodles?|選出正確的回答|Noodles, please.=請給我麵。|Yes, I do.|No, I don't.|用 or 問，要選一個回答。
Is she a nurse or a teacher?|選出正確的回答|She's a teacher.=她是老師。|Yes, she is.|No, she isn't.|用 or 問，不能回答 Yes 或 No。
I like this cap.|問問「你喜歡哪一頂」|Which cap do you like?=你喜歡哪一頂帽子？|Which cap you like?|Who cap do you like?`,
      learn: { cols: [['東西', ['一頂帽子', '一雙鞋子']], ['哪一種', ['red', 'blue', 'big', 'new']]], f: (a, b) => { const c = ['red', 'blue', 'big', 'new'][b]; return [`I like the ${c} ${i(a ? 'ones' : 'one')}.`, `我喜歡${['紅色', '藍色', '大', '新'][b]}的${a ? '那雙' : '那頂'}。`, a ? '👟👟' : '🧢', a ? 'shoes 是很多個 → ones' : 'cap 是一個 → one']; } },
      key: [['有幾個可以選：Which…?', '二選一用 or，要選一個回答，不能說 Yes 或 No。', '不重複名字：一個 one，很多個 ones。'], ['I like the red.', 'I like the red one.', '後面要有 one，才知道是「紅色的那個」。']] },
    { id: 's34', st: 5, ico: '⚖️', name: '每天做、正在做', sub: 'He plays…／He is playing…', gr: 6, why: '每天、常常做的事用現在式；看得到「正在做」，用 am／is／are ＋ ing。', rows: `
He {watches|is watching|watch} TV ~every_night.|他每天晚上看電視。|📺|every night 是習慣，he 後面加 es。
They {are running|run|runs} ~right_now.|他們現在正在跑步。|🏃|right now 是「現在」，用 are ＋ ing。
I {drink|am drinking|drinks} milk ~every_morning.|我每天早上喝牛奶。|🥛|every morning 是習慣，用原形。
Mom {is sleeping|sleeps|sleep} ~now.|媽媽現在正在睡覺。|😴|now 是「現在」，用 is ＋ ing。
It {rains|is raining|rain} a_lot ~in_May.|五月常常下雨。|🌧️|每年都這樣，用現在式。
The baby {is crying|cries|cry} ~now.|寶寶現在正在哭。|👶
What {are|do|did} you eating?|你正在吃什麼？|🍪|有 eating，前面用 are。
What {do|are|is} you eat every_day?|你每天吃什麼？|🍚|eat 是原形，前面用 do。
I {want|am wanting|wants} some water.|我想要一些水。|💧|want、like、know 這類字，不用 ing。
She {knows|is knowing|know} the answer.|她知道答案。|💡|know 不用 ing。
{Is|Does|Do} he studying now?|他現在正在讀書嗎？|📖|有 studying，用 Is。
{Does|Is|Do} he study every_day?|他每天讀書嗎？|📚|study 是原形，he 用 Does。
We {go|are going|goes} to school five_days_a_week.|我們一星期上學五天。|🏫|固定的習慣，用現在式。`, swap: `
He plays soccer every day.|every day 換成 now|He is playing soccer now.=他現在正在踢足球。|He plays soccer now.|He playing soccer now.
I am reading now.|now 換成 every night|I read every night.=我每天晚上看書。|I am reading every night.|I reads every night.
She cooks dinner.|變成問句：她「現在正在」煮嗎|Is she cooking dinner?=她正在煮晚餐嗎？|Does she cooking dinner?|Is she cook dinner?
What are you doing?|選出正確的回答|I am washing my hands.=我正在洗手。|I wash my hands every day.|I washed my hands.|問的是「正在」做什麼。
What do you do after school?|選出正確的回答|I play basketball.=我打籃球。|I am playing basketball now.|I played basketball.|問的是平常都做什麼。`,
      learn: { cols: [['誰', ['I', 'He', 'They']], ['什麼時候', ['every day', 'now']], ['做什麼', ['play', 'read', 'run']]], f: (a, b, c) => { const v = ['play', 'read', 'run'][c], g = ['playing', 'reading', 'running'][c], h = a === 1, be = ['am', 'is', 'are'][a]; return [`${['I', 'He', 'They'][a]} ${i(b ? be + ' ' + g : v + (h ? 's' : ''))} ${i(b ? 'now' : 'every day')}.`, `${['我', '他', '他們'][a]}${b ? '現在正在' : '每天'}${['玩', '看書', '跑步'][c]}。`, ['🛝', '📖', '🏃'][c] + (b ? '▶️' : '🔁'), b ? `正在做：${be} ＋ ${g}` : h ? '習慣：he 後面加 s' : '習慣：用原形']; } },
      key: [['every day、usually、often → 現在式。', 'now、right now → am／is／are ＋ ing。', 'want、like、know、have（有）不用 ing。'], ['He is play now.', 'He is playing now.', '有 is，後面的動作要加 ing。']] },

    // ════ 第七站：國中一年級（二）════
    { id: 's35', st: 6, ico: '📷', name: '那時候是、那時候在', sub: 'was、were、There was', gr: 6, why: 'am、is 的過去式是 was；are 的過去式是 were。', rows: `
I {was|am|were} at_school ~yesterday.|我昨天在學校。|🏫
You {were|was|are} late ~this_morning.|你今天早上遲到了。|⏰|you 用 were。
He {was|is|were} sick ~last_week.|他上星期生病了。|🤒
We {were|was|are} very busy ~yesterday.|我們昨天很忙。|🏃
{Were|Was|Did} they at home last_night?|他們昨天晚上在家嗎？|🏠|they 用 were，搬到最前面。
{Was|Were|Did} the movie good?|那部電影好看嗎？|🎬|the movie 是一個，用 was。
I {wasn't|weren't|didn't} tired ~last_night.|我昨天晚上不累。|💪|tired 不是動作，用 wasn't。
They {weren't|wasn't|didn't} happy ~yesterday.|他們昨天不開心。|😟|happy 不是動作，用 weren't。
Where {were|was|did} you last_night?|你昨天晚上在哪裡？|🌙|you 用 were。
There {was|were|is} a dog here ~yesterday.|昨天這裡有一隻狗。|🐕|一隻：There was。
There {were|was|are} many people ~last_Sunday.|上星期日有很多人。|👥|很多人：There were。
My grandpa {was|were|are} a teacher before.|我爺爺以前是老師。|👴|My grandpa 是「他」，用 was。
It {was|is|were} cold ~last_night.|昨天晚上很冷。|🥶|last night 已經過去了，用 was。`, swap: `
I am busy today.|today 換成 yesterday|I was busy yesterday.=我昨天很忙。|I am busy yesterday.|I were busy yesterday.
They are at home.|變成昨天晚上的事|They were at home last night.=他們昨天晚上在家。|They was at home last night.|They are at home last night.
He was late.|變成問句|Was he late?=他遲到了嗎？|Did he late?|Were he late?|把 was 搬到最前面。
Were you at school yesterday?|選出正確的回答|Yes, I was.=對，我在。|Yes, I were.|Yes, I did.|I 用 was 回答。
There is a cat.|變成昨天的事|There was a cat yesterday.=昨天有一隻貓。|There were a cat yesterday.|There is a cat yesterday.`,
      learn: { cols: [['誰', ['I', 'You', 'He', 'We', 'They']], ['什麼時候', ['today', 'yesterday']], ['怎麼樣', ['happy', 'busy', 'at home']]], f: (a, b, c) => { const n = [['am', 'was'], ['are', 'were'], ['is', 'was'], ['are', 'were'], ['are', 'were']][a]; return [`${['I', 'You', 'He', 'We', 'They'][a]} ${i(n[b])} ${['happy', 'busy', 'at home'][c]} ${b ? 'yesterday' : 'today'}.`, `${['我', '你', '他', '我們', '他們'][a]}${b ? '昨天' : '今天'}${['很開心', '很忙', '在家'][c]}。`, ['😊', '🏃', '🏠'][c] + (b ? '⏪' : '📍'), `${n[0]} → ${n[1]}`]; } },
      key: [['I、he、she、it 用 was；you、we、they 用 were。', "不是：wasn't、weren't。", '問句把 Was、Were 搬到最前面。', '那時候有：There was（一個）、There were（很多個）。'], ['Did you busy yesterday?', 'Were you busy yesterday?', 'busy 不是動作，用 Were 問。']] },
    { id: 's36', st: 6, ico: '🔧', name: '過去式：加 ed', sub: 'played、danced、stopped、studied', gr: 6, why: '過去做的動作要換成過去式，大部分的字加 ed。', rows: `
We {cleaned|clean|cleans} the house ~yesterday.|我們昨天打掃了房子。|🧹|直接加 ed。
She {danced|dance|danceed} ~last_night.|她昨天晚上跳舞。|💃|e 結尾的字只要加 d。
The bus {stopped|stoped|stop} here.|公車剛剛停在這裡。|🚌|stop 要多寫一個 p，再加 ed。
He {studied|studyed|study} math ~yesterday.|他昨天讀數學。|➗|study 去掉 y，加 ied。
I {helped|help|helpd} my mom ~last_Sunday.|我上星期日幫媽媽的忙。|👩|直接加 ed。
They {lived|live|liveed} in Japan ~last_year.|他們去年住在日本。|🗾|live 有 e，只加 d。
The baby {cried|cryed|cry} ~last_night.|寶寶昨天晚上哭了。|👶|cry 去掉 y，加 ied。
We {stayed|staied|stay} at_home ~yesterday.|我們昨天待在家。|🏠|y 前面是 a，直接加 ed。
I {called|call|calld} you ~yesterday.|我昨天打電話給你。|📞
She {didn't|doesn't|wasn't} watch TV ~last_night.|她昨天晚上沒有看電視。|📺|過去「沒有做」用 didn't。
He didn't {finish|finished|finishes} his homework.|他沒有寫完功課。|📝|didn't 後面用原形。
We {planned|planed|plan} a trip ~last_week.|我們上星期計畫了一趟旅行。|🧳|plan 要多寫一個 n。
I {wanted|want|wantted} a new bike ~last_year.|我去年想要一輛新腳踏車。|🚲`, swap: `
I walk to school.|變成昨天的事|I walked to school yesterday.=我昨天走路上學。|I walk to school yesterday.|I was walk to school yesterday.
She uses my pen.|變成昨天的事|She used my pen yesterday.=她昨天用我的筆。|She useed my pen yesterday.|She uses my pen yesterday.|e 結尾只加 d。
He cried.|變成「沒有哭」|He didn't cry.=他沒有哭。|He didn't cried.|He wasn't cry.|didn't 後面用原形。
We cook dinner every day.|every day 換成 last night|We cooked dinner last night.=我們昨天晚上煮了晚餐。|We cook dinner last night.|We cooking dinner last night.
They stop at the park.|變成昨天的事|They stopped at the park yesterday.=他們昨天在公園停下來。|They stoped at the park yesterday.|They stops at the park yesterday.`,
      col: '動詞', learn: `play|I *played* yesterday.|我昨天玩了。|🛝|大部分：直接加 ed
dance|I *danced* yesterday.|我昨天跳舞了。|💃|e 結尾：只加 d
study|I *studied* yesterday.|我昨天讀書了。|📖|子音＋y：去 y，加 ied
stop|I *stopped* yesterday.|我昨天停下來了。|🛑|短短的字：最後一個字母多寫一次
stay|I *stayed* home yesterday.|我昨天待在家。|🏠|母音＋y：直接加 ed
沒有做|I *didn't* *play* yesterday.|我昨天沒有玩。|🙅|didn't ＋ 原形`,
      key: [['直接加 ed：play → played。', 'e 結尾加 d：dance → danced。', '子音＋y 變 ied：study → studied。', '短短的字，最後一個字母多寫一次：stop → stopped。'], ["I didn't played.", "I didn't play.", "didn't 後面用原形。"]] },
    { id: 's37', st: 6, ico: '🧠', name: '過去式：要記的字', sub: 'went、saw、bought、wrote……', gr: 6, why: '有些字的過去式不加 ed，樣子會變，要一個一個記起來。', rows: `
I {went|goed|go} to the beach ~last_Sunday.|我上星期日去海邊。|🏖️|go → went
She {bought|buyed|buys} a bag ~yesterday.|她昨天買了一個包包。|👜|buy → bought
We {saw|seed|see} a movie ~last_night.|我們昨天晚上看了電影。|🎬|see → saw
He {wrote|writed|writes} a letter ~yesterday.|他昨天寫了一封信。|✉️|write → wrote
They {came|comed|come} home late ~last_night.|他們昨天晚上很晚回家。|🌙|come → came
I {got|getted|get} a present ~yesterday.|我昨天得到一個禮物。|🎁|get → got
She {drank|drinked|drinks} some juice ~this_morning.|她今天早上喝了一些果汁。|🧃|drink → drank
We {took|taked|take} the bus ~yesterday.|我們昨天搭公車。|🚌|take → took
Tom {ran|runned|runs} fast ~yesterday.|湯姆昨天跑得很快。|🏃|run → ran
I {slept|sleeped|sleep} well ~last_night.|我昨天晚上睡得很好。|😴|sleep → slept
He {gave|gived|gives} me a book ~last_week.|他上星期給了我一本書。|📕|give → gave
She {sang|singed|sings} a song ~yesterday.|她昨天唱了一首歌。|🎤|sing → sang
I {did|doed|do} my homework ~last_night.|我昨天晚上寫了功課。|📝|do → did`, swap: `
I go to the zoo.|變成昨天的事|I went to the zoo yesterday.=我昨天去動物園。|I goed to the zoo yesterday.|I was go to the zoo yesterday.|go → went
She buys some fruit.|變成昨天的事|She bought some fruit yesterday.=她昨天買了一些水果。|She buyed some fruit yesterday.|She buys some fruit yesterday.|buy → bought
He saw a bird.|變成「沒有看到」|He didn't see a bird.=他沒有看到鳥。|He didn't saw a bird.|He wasn't see a bird.|didn't 後面變回原形 see。
We take a taxi every day.|every day 換成 last night|We took a taxi last night.=我們昨天晚上搭計程車。|We taked a taxi last night.|We take a taxi last night.|take → took
They come to my house.|變成昨天的事|They came to my house yesterday.=他們昨天來我家。|They comed to my house yesterday.|They come to my house yesterday.|come → came`,
      learn: { cols: [['動詞', ['go', 'see', 'eat', 'buy', 'write', 'come', 'take', 'drink', 'have', 'make']], ['怎麼說', ['做了', '沒有做']]], f: (a, b) => { const X = [['go', 'went', 'home', '回家', '🏠'], ['see', 'saw', 'a bird', '看到一隻鳥', '🐦'], ['eat', 'ate', 'cake', '吃蛋糕', '🍰'], ['buy', 'bought', 'a pen', '買筆', '🖊️'], ['write', 'wrote', 'a letter', '寫信', '✉️'], ['come', 'came', 'here', '來這裡', '📍'], ['take', 'took', 'a bus', '搭公車', '🚌'], ['drink', 'drank', 'milk', '喝牛奶', '🥛'], ['have', 'had', 'a party', '辦派對', '🎉'], ['make', 'made', 'a cake', '做蛋糕', '🎂']][a]; return [`I ${i(b ? "didn't " + X[0] : X[1])} ${X[2]} yesterday.`, `我昨天${b ? '沒有' : ''}${X[3]}${b ? '' : '了'}。`, X[4] + (b ? '🙅' : '⏪'), b ? `didn't 後面變回原形 ${X[0]}` : `${X[0]} → ${X[1]}`]; } },
      key: [['go → went、see → saw、eat → ate、buy → bought、take → took。', 'come → came、give → gave、write → wrote、run → ran、drink → drank。', "有 didn't 或 Did，就變回原形。"], ['I goed home.', 'I went home.', 'go 的過去式是 went。']] },
    { id: 's38', st: 6, ico: '🕵️', name: '昨天做了什麼', sub: 'Did you…?、What did you do?', gr: 6, why: '問過去的事用 Did 開頭，後面的動詞用原形。', rows: `
{Did|Do|Were} you play soccer yesterday?|你昨天踢足球了嗎？|⚽
Did she {go|went|goes} to school?|她去上學了嗎？|🏫
What {did|do|were} you do last_night?|你昨天晚上做了什麼？|🌙|問過去做了什麼：What did you do?
Where {did|does|was} he go yesterday?|他昨天去了哪裡？|🗺️|問過去的動作，用 did。
When did they {come|came|comes} home?|他們什麼時候回家的？|🏠|前面有 did，用原形。
What did you {eat|ate|eats} for lunch?|你午餐吃了什麼？|🍱|前面有 did，用原形。
{Did|Was|Does} it rain last_night?|昨天晚上下雨了嗎？|🌧️|rain 是動作，用 Did。
{Were|Did|Was} you sick yesterday?|你昨天生病了嗎？|🤒|sick 不是動作，用 Were。
Who did you {see|saw|sees} there?|你在那裡看到誰？|👀|前面有 did，用原形。
How did she {get|got|gets} there?|她怎麼去那裡的？|🚲|前面有 did，用原形。
Why {did|do|were} you call me last_night?|你昨天晚上為什麼打電話給我？|📞|last night 是過去，用 did。
Did Tom {buy|bought|buys} a new phone?|湯姆買新手機了嗎？|📱|前面有 Did，用原形。
What time {did|do|were} you get_up this_morning?|你今天早上幾點起床的？|⏰|問已經過去的早上，用 did。`, swap: `
You saw the movie.|變成問句|Did you see the movie?=你看了那部電影嗎？|Did you saw the movie?|Were you see the movie?
Did you eat breakfast?|選出正確的回答|Yes, I did.=對，我吃了。|Yes, I do.|Yes, I was.|用 Did 問，用 did 回答。
What did you do yesterday?|選出正確的回答|I visited my grandma.=我去看奶奶。|I visit my grandma.|I am visiting my grandma.|問昨天，用過去式回答。
She went to the park.|問問「她去了哪裡」|Where did she go?=她去了哪裡？|Where did she went?|Where does she went?
He was at home.|變成問句|Was he at home?=他在家嗎？|Did he at home?|Did he was at home?|有 was，直接搬到最前面。`,
      learn: { cols: [['問什麼', ['有沒有', '做什麼', '哪裡', '什麼時候', '怎麼去']], ['誰', ['you', 'she', 'they']]], f: (a, b) => { const w = ['you', 'she', 'they'][b], z = ['你', '她', '他們'][b]; return [[`${i('Did')} ${w} ${i('play')} yesterday?`, `${i('What did')} ${w} ${i('do')} yesterday?`, `${i('Where did')} ${w} ${i('go')} yesterday?`, `${i('When did')} ${w} ${i('come')} home?`, `${i('How did')} ${w} ${i('go')} there?`][a], [`${z}昨天玩了嗎？`, `${z}昨天做了什麼？`, `${z}昨天去了哪裡？`, `${z}什麼時候回家的？`, `${z}怎麼去那裡的？`][a], ['🛝', '🤔', '🗺️', '🕒', '🚌'][a] + '❓', '不管是誰都用 did，動詞用原形']; } },
      key: [['有動作：Did ＋ 誰 ＋ 原形？', "回答：Yes, I did. ／ No, I didn't.", 'What／Where／When／How 放在 did 前面。', '沒有動作（sick、at home）：用 Was、Were。'], ['Did you went there?', 'Did you go there?', 'Did 已經是過去式，後面用原形。']] },
    { id: 's39', st: 6, ico: '🔗', name: '把兩句連起來', sub: 'and、but、or、so、because', gr: 6, why: 'and 和、but 但是、or 或者、so 所以、because 因為。', rows: `
I like tea, {but|so|or} he likes coffee.|我喜歡茶，但是他喜歡咖啡。|☕|兩邊不一樣，用 but。
She is smart {and|but|so} kind.|她又聰明又友善。|💖|兩個都是優點，用 and。
I am tired, {so|but|or} I go_to_bed.|我累了，所以去睡覺。|😴|「所以」用 so。
He is happy {because|so|but} he_won.|他很開心，因為他贏了。|🏆|「因為」用 because。
You can walk {or|but|so} take_a_bus.|你可以走路或搭公車。|🚌|「或者」用 or。
It is small {but|so|or} very useful.|它很小，但是很好用。|🔧|「但是」用 but。
It is raining, {so|but|because} take_an_umbrella.|下雨了，所以帶把傘。|☔|「所以」用 so。
I stayed home {because|so|or} I_was_sick.|我待在家，因為我生病了。|🤒|「因為」用 because。
We ate cake {and|but|so} drank juice.|我們吃蛋糕，也喝了果汁。|🍰|兩件事都做了，用 and。
I want to go, {but|so|and} I_can't.|我想去，但是我不行。|🙁|「但是」用 but。
I read a book {before|after|so} I_go_to_bed.|我睡覺前看一本書。|📖|「在……之前」用 before。
He likes cats, {and|but|or} I like them, too.|他喜歡貓，我也喜歡。|🐱|兩個人一樣，用 and…too。
Why are you late? {Because|So|But} I_got_up_late.|你為什麼遲到？因為我太晚起床。|⏰|Why 問，用 Because 回答。`, swap: `
I am hungry. I eat some bread.|用「所以」連起來|I am hungry, so I eat some bread.=我餓了，所以吃一些麵包。|I am hungry, but I eat some bread.|I am hungry, because I eat some bread.
I like dogs. My sister likes cats.|用「但是」連起來|I like dogs, but my sister likes cats.=我喜歡狗，但是我妹妹喜歡貓。|I like dogs, so my sister likes cats.|I like dogs, because my sister likes cats.
Why are you happy?|選出正確的回答|Because I got a gift.=因為我得到禮物。|So I got a gift.|But I got a gift.
She was sick, so she stayed home.|用 because 說說看|She stayed home because she was sick.=她待在家，因為她生病了。|She was sick because she stayed home.|Because she stayed home, she was sick.|because 後面接原因。
I can swim. I can dance.|合成一句|I can swim and dance.=我會游泳和跳舞。|I can swim but dance.|I can swim so dance.`,
      col: '用哪一個', learn: `and|I like cats *and* dogs.|我喜歡貓和狗。|🐱🐶|和、而且：一樣的放在一起
but|I like cats, *but* he likes dogs.|我喜歡貓，但是他喜歡狗。|🐱↔️🐶|但是：兩邊不一樣
or|Do you like cats *or* dogs?|你喜歡貓還是狗？|🐱❓🐶|或者、還是：選一個
so|I was hungry, *so* I ate.|我餓了，所以我吃了。|🍚|所以：後面是結果
because|I ate *because* I was hungry.|我吃了，因為我餓了。|🍽️|因為：後面是原因
before|Wash your hands *before* you eat.|吃東西前要洗手。|🧼|在……之前`,
      key: [['so 後面是結果，because 後面是原因。', '中文說「因為……所以……」，英文只能用一個。', 'Why 問，Because 回答。'], ['Because I was sick, so I stayed home.', 'I was sick, so I stayed home.', 'because 和 so 只能選一個。']] },
    { id: 's40', st: 6, ico: '🎂', name: '幾月幾日', sub: "What's the date? It's May first.", gr: 6, why: '日期說「第幾」：first 第一、second 第二、third 第三，後面大部分加 th。', rows: `
What's the {date|day|time} today?|今天幾月幾日？|📅|問幾月幾日用 date；問星期幾用 day。
Today is May {first|one|once}.|今天是五月一日。|🌷|1 日說 first。
My birthday is {on|in|at} June tenth.|我的生日是六月十日。|🎂|有說幾號，用 on。
It is March {second|two|twice}.|今天是三月二日。|📆|2 日說 second。
We start school on September {third|three|threeth}.|我們九月三日開學。|🏫|3 日說 third。
Christmas is {in|on|at} December.|聖誕節在十二月。|🎄|只說幾月，用 in。
Christmas is on December {twenty-fifth|twenty-five|twenty-fiveth}.|聖誕節是十二月二十五日。|🎅|five → fifth
{When|What|Who} is your birthday?|你的生日是什麼時候？|🎁
I am in {the seventh|seven|seventh} grade.|我七年級。|🎒|「第幾」前面要有 the。
This is my {first|one|once} time here.|這是我第一次來這裡。|🆕|「第一次」用 first。
The test is on the {fifth|five|fiveth}.|考試在五號。|📝|five → fifth
January is the {first|one|once} month.|一月是第一個月。|❄️
Sunday is the first {day|days|date} of_the_week.|星期日是一週的第一天。|🗓️|第一「天」用 day，只有一天不加 s。`, swap: `
What's the date today?|選出正確的回答|It's May second.=今天五月二日。|It's Monday.|It's two o'clock.|date 問幾月幾日。
What day is today?|選出正確的回答|It's Thursday.=今天星期四。|It's July third.|It's the third.|day 問星期幾。
My birthday is in May.|加上「五日」|My birthday is on May fifth.=我的生日是五月五日。|My birthday is in May fifth.|My birthday is on May five.|有說幾號用 on，five → fifth。
Today is June one.|改成正確的說法|Today is June first.=今天是六月一日。|Today is June once.|Today is one June.
When is the party?|選出正確的回答|It's on April ninth.=在四月九日。|It's in the park.|It's fun.|When 問什麼時候。`,
      learn: { cols: [['月', ['January', 'March', 'May', 'July', 'October', 'December']], ['日', ['1', '2', '3', '5', '10', '12', '20', '21']]], f: (a, b) => { const o = ['first', 'second', 'third', 'fifth', 'tenth', 'twelfth', 'twentieth', 'twenty-first'][b], n = ['1', '2', '3', '5', '10', '12', '20', '21'][b], m = ['January', 'March', 'May', 'July', 'October', 'December'][a]; return [`It is ${m} ${i(o)}.`, `今天是${['一', '三', '五', '七', '十', '十二'][a]}月 ${n} 日。`, '📅', ['one → first', 'two → second', 'three → third', 'five → fifth', 'ten → tenth：大部分加 th', 'twelve → twelfth', 'twenty → twentieth', '只有最後一個字變：twenty-first'][b]]; } },
      key: [["問幾月幾日：What's the date today? 問星期幾：What day is today?", '1、2、3 要記：first、second、third。其他大部分加 th。', '只說月份用 in，有說幾號用 on。'], ['My birthday is in May fifth.', 'My birthday is on May fifth.', '有說幾號，用 on。']] },
    { id: 's41', st: 6, ico: '🍵', name: '一杯、一塊、一雙', sub: 'a cup of、a piece of、a pair of', gr: 6, why: '不能一個一個數的東西，用杯子、塊、瓶來數：a cup of tea。', rows: `
I want a {cup|piece|pair} of tea.|我想要一杯茶。|🍵|茶用 a cup of。
She drinks two {glasses|glass|glass's} of milk.|她喝兩杯牛奶。|🥛|兩杯：glass 要變 glasses。
Give me a {piece|cup|bottle} of paper.|給我一張紙。|📄|紙用 a piece of。
He ate three {pieces|piece|piece's} of cake.|他吃了三塊蛋糕。|🍰|三塊：piece 要加 s。
I have a {pair|piece|cup} of shoes.|我有一雙鞋。|👟|一雙用 a pair of。
We need a {bottle|pair|piece} of water.|我們需要一瓶水。|🧴|一瓶用 a bottle of。
He has a {bowl|pair|sheet} of rice.|他有一碗飯。|🍚|一碗用 a bowl of。
How many cups of {coffee|coffees|a coffee} do you want?|你想要幾杯咖啡？|☕|coffee 不能數，數的是杯子，cups 加 s 就好。
How {much|many|old} juice do you want?|你想要多少果汁？|🧃|juice 不能數，用 How much。
There are two bowls of {soup|soups|a soup}.|有兩碗湯。|🥣|湯不能數，soup 不加 s。
I bought a box {of|for|to} cookies.|我買了一盒餅乾。|🍪|一盒餅乾：a box of cookies。
How many {boxes|box|boxs} do you need?|你需要幾個盒子？|📦|盒子可以數，用 boxes。
She has two pairs {of|for|to} glasses.|她有兩副眼鏡。|👓|一副也用 pair。`, swap: `
I want a cup of tea.|a cup 換成 two cups|I want two cups of tea.=我想要兩杯茶。|I want two cup of tea.|I want two cups of teas.|杯子加 s，茶不加 s。
How much bread do you want?|選出正確的回答|Two pieces, please.=請給我兩片。|Two breads, please.|At two, please.|麵包用 piece 數。
I have a pair of socks.|a 換成 three|I have three pairs of socks.=我有三雙襪子。|I have three pair of socks.|I have three pairs of sock.
How many cups of milk do you want?|換成不說杯子|How much milk do you want?=你想要多少牛奶？|How many milk do you want?|How much milks do you want?|milk 不能數，用 How much。
He drinks water.|說說「一瓶水」|He drinks a bottle of water.=他喝一瓶水。|He drinks a bottle water.|He drinks a water bottle of.`,
      learn: { cols: [['幾個', ['一', '兩', '三']], ['東西', ['茶', '牛奶', '蛋糕', '飯', '水', '鞋子']]], f: (a, b) => { const X = [['cup', 'cups', 'tea', '杯茶', '🍵'], ['glass', 'glasses', 'milk', '杯牛奶', '🥛'], ['piece', 'pieces', 'cake', '塊蛋糕', '🍰'], ['bowl', 'bowls', 'rice', '碗飯', '🍚'], ['bottle', 'bottles', 'water', '瓶水', '🧴'], ['pair', 'pairs', 'shoes', '雙鞋子', '👟']][b]; return [`${['a', 'two', 'three'][a]} ${i(X[a ? 1 : 0])} of ${X[2]}`, `${['一', '兩', '三'][a]}${X[3]}`, X[4].repeat(a + 1), a ? `${X[1]} 加 s，後面的 ${X[2]} 不變` : `一${X[3].slice(0, 1)}：a ${X[0]} of`]; } },
      key: [['茶、咖啡 cup；牛奶、水 glass 或 bottle；飯、湯 bowl；蛋糕、紙 piece。', '兩杯以上，只有杯子加 s：two cups of tea。', '一雙、一副：a pair of shoes。'], ['two teas of cup', 'two cups of tea', '杯子放前面，加 s，再接 of。']] },
    { id: 's42', st: 6, ico: '🎓', name: '國一總複習', sub: '前面教過的，全部混在一起', gr: 6, why: '先看誰做的、什麼時候做的，再決定動詞怎麼變。', rows: `
My sister usually {gets|get|getting} up at_seven.|我姊姊通常七點起床。|⏰|習慣用現在式，sister 是「她」，要加 s。
He {bought|buys|buyed} a bike ~last_week.|他上星期買了一輛腳踏車。|🚲|last week 用過去式，buy → bought。
They {are having|have|having} lunch ~now.|他們現在正在吃午餐。|🍱|now 用 are ＋ ing。
{Did|Were|Do} you go to the zoo yesterday?|你昨天去動物園了嗎？|🦁|go 是動作、yesterday 是過去，用 Did。
{Were|Did|Are} you at home yesterday?|你昨天在家嗎？|🏠|沒有動作、yesterday 是過去，用 Were。
I don't have {any|some|a} brothers.|我沒有兄弟。|👦|「沒有」的句子用 any。
This book is not {mine|my|me}.|這本書不是我的。|📕|後面沒有東西，用 mine。
She wants {to be|be|is} a doctor.|她想當醫生。|👩‍⚕️|want 後面加 to ＋ 原形。
How {many|much|old} children are there?|有幾個小孩？|🧒|children 可以數，用 How many。
I know {him|he|his} very well.|我跟他很熟。|🤝|動詞後面用 him。
You must {be|are|is} careful.|你一定要小心。|⚠️|must 後面用原形 be。
We were tired, {so|but|or} we went_home.|我們累了，所以回家了。|😴|「所以」用 so。
My birthday is {on|in|at} July second.|我的生日是七月二日。|🎂|有說幾號用 on。`, swap: `
She plays tennis every day.|every day 換成 yesterday|She played tennis yesterday.=她昨天打網球。|She plays tennis yesterday.|She was play tennis yesterday.
Tom is a cook.|問問他的工作|What does Tom do?=湯姆是做什麼的？|What is Tom do?|What do Tom do?
There are some eggs.|eggs 換成 milk|There is some milk.=有一些牛奶。|There are some milk.|There is some milks.
I went to bed at nine.|變成問句|Did you go to bed at nine?=你九點上床睡覺嗎？|Did you went to bed at nine?|Were you go to bed at nine?
This is her umbrella.|換成「這把雨傘是她的」|This umbrella is hers.=這把雨傘是她的。|This umbrella is her.|This umbrella is she.`,
      learn: { cols: [['誰', ['I', 'He', 'They']], ['什麼時候', ['usually', 'now', 'yesterday', 'tomorrow']], ['做什麼', ['play', 'go', 'eat']]], f: (a, b, c) => { const X = [['play', 'plays', 'playing', 'played', 'basketball', '打籃球', '🏀'], ['go', 'goes', 'going', 'went', 'home', '回家', '🏠'], ['eat', 'eats', 'eating', 'ate', 'noodles', '吃麵', '🍜']][c], h = a === 1, w = ['I', 'He', 'They'][a], be = ['am', 'is', 'are'][a]; return [[`${w} ${i('usually')} ${i(X[h ? 1 : 0])} ${X[4]}.`, `${w} ${i(be + ' ' + X[2])} ${X[4]} now.`, `${w} ${i(X[3])} ${X[4]} yesterday.`, `${w} ${i('will ' + X[0])} ${X[4]} tomorrow.`][b], `${['我', '他', '他們'][a]}${['通常', '現在正在', '昨天', '明天會'][b]}${X[5]}。`, X[6] + ['🔁', '▶️', '⏪', '⏩'][b], ['平常的習慣：現在式', '正在做：be ＋ ing', '過去：過去式', '未來：will ＋ 原形'][b]]; } },
      key: [['第一步：找時間的字。第二步：看是誰。第三步：有沒有動作。', '有動作：do／does／did 來幫忙。沒有動作：用 am、is、are、was、were。', 'can、must、should、will 後面都用原形。'], ['Did you at home?', 'Were you at home?', '沒有動作，就不用 Did。']] }
  ];
  window.PuppyEs2 = { L, stages: ['💬 第四站：生活對話（打招呼、看病、買東西、問路）', '🧩 第五站：句子的小零件（我的、他們、一些、in on at）', '🎒 第六站：國中一年級（一）', '🚀 第七站：國中一年級（二）'] };
})();
