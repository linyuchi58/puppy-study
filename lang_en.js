// 《汪汪小精靈 學習小伙伴》🌍 外語教室：✏️ 英語句子教室（v3.171.0，老師 2027-01-01）
// 句型、文法、時態合在一起學：這裡是第一～三站 13 課，第四～七站（s14～s42）在 lang_en2.js，要先載入。每課「學一學」（換一個字，句子和圖跟著變）＋兩關。引擎在 lang.js。
// 課文寫法，一行一句：英文|中文|圖|為什麼|時間（y 昨天、d 每天、n 現在、f 明天，只有時態的課有）
//   {對的|錯的|錯的}＝考這個地方；底線＝連在一起的一張字卡；~＝時間、地點的字卡，放句首也算對。
// swap 一行一題：原來的句子|要怎麼變|對的|錯的|錯的|為什麼（中文可以寫在對的句子後面，用 = 隔開）
// 句子都是自己寫的，盡量用「國小入門」300 字裡的單字。
(function () {
  'use strict';
  const { T } = window.PuppyLang, { esc, shuffle } = T;
  const BE = 'I 用 am，You／We／They 用 are，He／She／It 用 is。', S3 = 'He／She／It（一個人、一隻動物）做動作，動詞要加 s。', PL = 'I／You／We／They 後面的動詞不加 s。';
  const ING = '「正在做」要有兩個部分：am／is／are ＋ 動詞 ing，少一個都不行。', PAST = '昨天、上星期的事已經過去了，動詞要換成過去式。', FUT = '還沒發生的事用 will ＋ 動詞原形。', GO = '打算要做的事：am／is／are ＋ going to ＋ 動詞原形。';
  const TIMES = { y: ['⏪', '昨天', 'yesterday'], d: ['🔁', '每天', 'every day'], n: ['▶️', '現在', 'now'], f: ['⏩', '明天', 'tomorrow'] };
  const L = [
    { id: 's1', st: 0, ico: '🙋', name: '我是誰', sub: 'I am、You are、He is', gr: 3, why: BE, rows: `
I {am|is|are} happy.|我很開心。|😊
You {are|is|am} my friend.|你是我的朋友。|🤝
He {is|are|am} my brother.|他是我哥哥。|👦
She {is|are|am} a teacher.|她是老師。|👩
It {is|are|am} a dog.|牠是一隻狗。|🐶
We {are|is|am} students.|我們是學生。|🎒
They {are|is|am} hungry.|他們肚子餓。|🍽️
I {am|is|are} ten years old.|我十歲。|🎂
My mother {is|are|am} tall.|我媽媽很高。|👩|My mother 是「她」，所以用 is。
Tom {is|are|am} sad.|湯姆很難過。|😢|Tom 是「他」，所以用 is。
The cat {is|are|am} small.|這隻貓很小。|🐱|The cat 是「牠」，所以用 is。
Tom_and_Amy {are|is|am} friends.|湯姆和艾咪是朋友。|👫|兩個人就是「他們」，所以用 are。
I {am|is|are} not tired.|我不累。|💪|不是什麼：am 後面加 not。
You {are|is|am} very kind.|你人很好。|💖`, swap: `
I am happy.|把 I 換成 He|He is happy.=他很開心。|He am happy.|He are happy.
She is a student.|把 She 換成 They|They are students.=他們是學生。|They is students.|They are student.|兩個人以上，are 後面的 student 也要加 s。
He is tired.|把 He 換成 We|We are tired.=我們很累。|We is tired.|We am tired.
They are hungry.|把 They 換成 I|I am hungry.=我肚子餓。|I are hungry.|I is hungry.
The dog is big.|變成很多隻狗|The dogs are big.=這些狗很大。|The dogs is big.|The dog are big.` },
    { id: 's2', st: 0, ico: '👉', name: '這個和那個', sub: 'This、That、These、Those、a、an', gr: 3, why: '近的一個 this，遠的一個 that；近的很多個 these，遠的很多個 those。', rows: `
This {is|are|am} my book.|這是我的書。|📕|this 是一個，用 is。
{That|Those|These} is a bird.|那是一隻鳥。|🐦|遠遠的「一個」用 that。
These {are|is|am} my shoes.|這些是我的鞋子。|👟|these 是很多個，用 are。
{Those|That|This} are big trees.|那些是大樹。|🌳|遠遠的「很多個」用 those。
This is {an|a|two} apple.|這是一顆蘋果。|🍎|apple 開頭的聲音是 a、e、i、o、u 這一類，前面用 an。
That is {a|an|two} car.|那是一輛車。|🚗|car 開頭不是 a、e、i、o、u 的聲音，用 a。
These are two {eggs|egg}.|這些是兩顆蛋。|🥚|兩個以上，名詞後面加 s。
{This|These|Those} is an orange.|這是一顆柳橙。|🍊|近近的「一個」用 this。
Those are my {friends|friend}.|那些是我的朋友。|🧒|those 是很多個，friend 要加 s。
This is {a|an|two} red pen.|這是一枝紅色的筆。|🖍️|a 要看後面第一個字：red 開頭用 a。
{These|This|That} are new bags.|這些是新書包。|🎒|近近的「很多個」用 these。
That is {an|a|two} old house.|那是一間老房子。|🏠|an 要看後面第一個字：old 開頭用 an。
That {is|are|am} my school.|那是我的學校。|🏫|that 是一個，用 is。`, swap: `
This is a cat.|一隻貓變成兩隻貓|These are two cats.=這些是兩隻貓。|This are two cats.|These are two cat.|變成很多個，this、is、cat 都要跟著變。
That is a box.|變成很多個盒子|Those are boxes.=那些是盒子。|Those is boxes.|Those are box.|box 變成很多個要加 es。
These are apples.|變成一顆蘋果|This is an apple.=這是一顆蘋果。|This is a apple.|These is an apple.|一個用 this is，apple 前面用 an。
This is a pen.|把 pen 換成 egg|This is an egg.=這是一顆蛋。|This is a egg.|These is an egg.|egg 前面用 an。
Those are dogs.|變成一隻狗|That is a dog.=那是一隻狗。|That are a dog.|Those is a dog.|一個用 that is a。` },
    { id: 's3', st: 0, ico: '❤️', name: '我喜歡、我有', sub: 'I like、I have、We play', gr: 3, why: PL, rows: `
I {like|likes|am like} dogs.|我喜歡狗。|🐶|「喜歡」是 like，前面不用加 am。
You {have|has|are have} a nice hat.|你有一頂漂亮的帽子。|👒
We {play|plays|are play} basketball.|我們打籃球。|🏀
They {read|reads|are read} books.|他們看書。|📚
I {drink|drinks|am drink} milk.|我喝牛奶。|🥛
We {go|goes|are go} to school.|我們去上學。|🏫
I {have|has|am have} two sisters.|我有兩個姊妹。|👭
They {like|likes|are like} ice_cream.|他們喜歡冰淇淋。|🍦
I {eat|eats|am eat} breakfast ~at_seven.|我七點吃早餐。|🍳
You {sing|sings|are sing} well.|你唱歌唱得很好。|🎤
We {want|wants|are want} some water.|我們想要一些水。|💧
My friends {live|lives|are live} here.|我的朋友們住在這裡。|🏠|My friends 是「他們」，動詞不加 s。
I {love|loves|am love} my family.|我愛我的家人。|💖`, swap: `
I am a student.|把 a student 換成 like music|I like music.=我喜歡音樂。|I am like music.|I likes music.|一句話只要一個主要的動詞，有 like 就不用 am。
I have a cat.|一隻貓變成兩隻貓|I have two cats.=我有兩隻貓。|I have two cat.|I has two cats.|兩隻以上，cat 要加 s。
I play soccer.|把 I 換成 They|They play soccer.=他們踢足球。|They plays soccer.|They are play soccer.
We are happy.|把 happy 換成 want cake|We want cake.=我們想要蛋糕。|We are want cake.|We wants cake.|有動詞 want，就不用 are。
You drink milk.|把 You 換成 We|We drink milk.=我們喝牛奶。|We drinks milk.|We are drink milk.` },
    { id: 's4', st: 0, ico: '🐾', name: '他喜歡、她有', sub: 'He likes、She has（動詞加 s）', gr: 4, why: S3, rows: `
He {likes|like|is like} cats.|他喜歡貓。|🐱
She {has|have|haves} a bike.|她有一輛腳踏車。|🚲|have 遇到 he、she、it，會變成 has。
My father {drives|drive|is drive} a bus.|我爸爸開公車。|🚌|My father 是「他」，drive 要加 s。
The dog {runs|run|is run} fast.|這隻狗跑得很快。|🐕
She {goes|go|gos} to school ~every_day.|她每天去上學。|🏫|go 要加 es，變成 goes。
He {watches|watch|watchs} TV ~at_night.|他晚上看電視。|📺|watch 要加 es，變成 watches。
Amy {reads|read|is read} books.|艾咪看書。|📖
My sister {plays|play|plaies} the piano.|我姊姊彈鋼琴。|🎹
It {eats|eat|is eat} fish.|牠吃魚。|🐟
He {studies|study|studys} English.|他學英語。|🔤|study 去掉 y，加 ies。
Mom {makes|make|is make} dinner.|媽媽做晚餐。|🍲
Tom {gets|get|is get} up ~at_six.|湯姆六點起床。|⏰
The cat {sleeps|sleep|is sleep} ~on_the_bed.|這隻貓睡在床上。|🛏️`, swap: `
I like music.|把 I 換成 She|She likes music.=她喜歡音樂。|She like music.|She is like music.
They have a car.|把 They 換成 He|He has a car.=他有一輛車。|He have a car.|He haves a car.|he 後面 have 要變成 has。
I go to school.|把 I 換成 Tom|Tom goes to school.=湯姆去上學。|Tom go to school.|Tom gos to school.|go 要加 es。
She plays games.|把 She 換成 We|We play games.=我們玩遊戲。|We plays games.|We are play games.|we 後面的動詞不加 s。
I watch TV.|把 I 換成 My brother|My brother watches TV.=我哥哥看電視。|My brother watch TV.|My brother watchs TV.|watch 要加 es。` },
    { id: 's5', st: 1, ico: '🙅', name: '我不喜歡', sub: "don't、doesn't、isn't", gr: 4, why: "有動作的句子用 don't／doesn't；有 am、is、are 的句子，直接在後面加 not。", rows: `
I {don't|doesn't|am not} like snakes.|我不喜歡蛇。|🐍|I 用 don't。
He {doesn't|don't|isn't} eat fish.|他不吃魚。|🐟|he 用 doesn't。
She {isn't|doesn't|aren't} a doctor.|她不是醫生。|🩺|「不是」用 isn't。
We {don't|doesn't|aren't} have a car.|我們沒有車。|🚗|we 用 don't。
They {aren't|don't|isn't} tired.|他們不累。|💪|tired 不是動作，用 aren't。
He doesn't {like|likes|liking} milk.|他不喜歡牛奶。|🥛|doesn't 已經有 es 了，後面的動詞不用再加 s。
I {am not|don't|isn't} hungry.|我不餓。|🍚|hungry 不是動作，用 am not。
My mother {doesn't|don't|isn't} drink coffee.|我媽媽不喝咖啡。|☕|My mother 是「她」，用 doesn't。
You {don't|doesn't|aren't} need a coat.|你不需要外套。|🧥|you 用 don't。
The dog {isn't|doesn't|aren't} big.|這隻狗不大。|🐶|big 不是動作，用 isn't。
She doesn't {have|has|haves} a brother.|她沒有哥哥。|👦|doesn't 後面用 have，不用 has。
Tom_and_Amy {don't|doesn't|aren't} play chess.|湯姆和艾咪不下棋。|♟️|兩個人用 don't。
It {doesn't|don't|isn't} eat meat.|牠不吃肉。|🍖|it 用 doesn't。`, swap: `
I like fish.|變成「不喜歡」|I don't like fish.=我不喜歡魚。|I not like fish.|I am not like fish.|有動作的句子，要請 don't 來幫忙。
He likes milk.|變成「不喜歡」|He doesn't like milk.=他不喜歡牛奶。|He doesn't likes milk.|He don't like milk.|用了 doesn't，like 就不加 s。
She is happy.|變成「不開心」|She isn't happy.=她不開心。|She doesn't happy.|She don't happy.|有 is 的句子，直接變成 isn't。
They have a dog.|變成「沒有」|They don't have a dog.=他們沒有狗。|They doesn't have a dog.|They aren't have a dog.|they 用 don't。
We are ready.|變成「還沒好」|We aren't ready.=我們還沒準備好。|We don't ready.|We isn't ready.|有 are 的句子，直接變成 aren't。` },
    { id: 's6', st: 1, ico: '❓', name: '你喜歡嗎', sub: 'Do you…?、Does he…?、Are you…?', gr: 4, why: '有動作就用 Do／Does 開頭；沒有動作就把 Am／Is／Are 搬到最前面。', rows: `
{Are|Is|Do} you a student?|你是學生嗎？|🎒|「是……嗎」把 are 搬到前面。
{Is|Are|Does} he your brother?|他是你哥哥嗎？|👦|「是……嗎」把 is 搬到前面。
{Do|Does|Are} you like pizza?|你喜歡披薩嗎？|🍕|like 是動作，you 用 Do。
{Does|Do|Is} she have a cat?|她有養貓嗎？|🐱|she 用 Does。
{Do|Does|Are} they play baseball?|他們打棒球嗎？|⚾|they 用 Do。
{Is|Are|Do} this your bag?|這是你的書包嗎？|🎒|this 是一個，用 Is。
Does he {like|likes|liking} dogs?|他喜歡狗嗎？|🐶|前面有 Does，後面的動詞就不加 s。
{Are|Is|Do} they happy?|他們開心嗎？|😊|happy 不是動作，用 Are。
{Does|Do|Is} Tom live here?|湯姆住這裡嗎？|🏠|Tom 是「他」，用 Does。
{Do|Does|Are} you want some cake?|你想要一些蛋糕嗎？|🍰|want 是動作，you 用 Do。
{Is|Are|Does} the water hot?|這水是熱的嗎？|♨️|hot 不是動作，用 Is。
Does she {go|goes|going} to school?|她去上學嗎？|🏫|前面有 Does，go 就不加 es。
{Are|Is|Do} you ready?|你準備好了嗎？|🙌|ready 不是動作，用 Are。`, swap: `
You are tired.|變成問句|Are you tired?=你累了嗎？|Do you tired?|Is you tired?|把 are 搬到最前面。
He likes cake.|變成問句|Does he like cake?=他喜歡蛋糕嗎？|Does he likes cake?|Is he like cake?|s 跑到 Does 上面去了，like 不用再加。
They have a dog.|變成問句|Do they have a dog?=他們有養狗嗎？|Are they have a dog?|Does they have a dog?|have 是動詞，they 用 Do。
She is a nurse.|變成問句|Is she a nurse?=她是護理師嗎？|Does she a nurse?|Are she a nurse?|把 is 搬到最前面。
Do you like tea?|選出正確的回答|Yes, I do.=對，我喜歡。|Yes, I am.|Yes, I like.|用 Do 問，就用 do 回答。` },
    { id: 's7', st: 1, ico: '🕵️', name: '什麼、哪裡、是誰', sub: 'What、Where、Who、How many', gr: 4, why: 'What 什麼、Where 哪裡、Who 誰、When 什麼時候、Why 為什麼。', rows: `
{What|Who|Where} is your name?|你叫什麼名字？|📛|問「什麼」用 What。
{Where|What|Who} is my pencil?|我的鉛筆在哪裡？|✏️|問「哪裡」用 Where。
{Who|Where|When} is that girl?|那個女孩是誰？|👧|問「誰」用 Who。
{How old|How many|How much} are you?|你幾歲？|🎂|問年紀用 How old。
{How many|How much|How old} books do you have?|你有幾本書？|📚|可以一個一個數的，用 How many。
{What|Where|When} do you like?|你喜歡什麼？|💖|問「什麼」用 What。
{When|Who|What} is your birthday?|你的生日是什麼時候？|🎁|問「什麼時候」用 When。
{Where|What|Who} do you live?|你住在哪裡？|🏠|問「哪裡」用 Where。
{What time|How time|Who time} is it?|現在幾點？|🕒|問時間用 What time。
What {do|does|are} you want?|你想要什麼？|🛍️|you 和動作 want，用 do。
Where {does|do|is} he live?|他住在哪裡？|🏡|he 和動作 live，用 does。
{Whose|Who|When} bag is this?|這是誰的書包？|🎒|「誰的」用 Whose。
{Why|Who|What} are you sad?|你為什麼難過？|😢|問「為什麼」用 Why。
{How much|How many|How old} is the cake?|這個蛋糕多少錢？|🍰|問價錢用 How much。`, swap: `
Where is the cat?|選出正確的回答|It is under the bed.=牠在床下面。|It is a cat.|It is black.|Where 問的是「哪裡」。
What is this?|選出正確的回答|It is a ruler.=這是一把尺。|It is on the desk.|It is Monday.|What 問的是「什麼」。
How old are you?|選出正確的回答|I am ten.=我十歲。|I am fine.|I am Tom.|How old 問的是「幾歲」。
Who is he?|選出正確的回答|He is my uncle.=他是我叔叔。|He is at home.|He is happy.|Who 問的是「誰」。
How many apples do you have?|選出正確的回答|I have three.=我有三顆。|I like apples.|They are red.|How many 問的是「幾個」。
When do you get up?|選出正確的回答|At six.=六點。|In my room.|With my mom.|When 問的是「什麼時候」。` },
    { id: 's8', st: 1, ico: '📦', name: '哪裡有什麼', sub: 'There is、There are、in、on、under', gr: 4, why: '某個地方「有」東西：一個用 There is，很多個用 There are。', rows: `
There {is|are|have} a park ~near_my_house.|我家附近有一座公園。|🏞️
There {are|is|have} two dogs ~in_the_park.|公園裡有兩隻狗。|🐕
There {is|are|has} a book ~on_the_desk.|書桌上有一本書。|📗
There {are|is|has} many people here.|這裡有很多人。|👥|很多人用 There are。
The cat is {under|on|in} the table.|貓在桌子下面。|🐱|under 是「在下面」。
The ball is {in|on|under} the box.|球在箱子裡。|📦|in 是「在裡面」。
My bag is {on|in|under} the chair.|我的書包在椅子上。|🪑|on 是「在上面」。
The dog is {behind|under|on} the door.|狗在門後面。|🚪|behind 是「在後面」。
There {are|is|have} three eggs ~in_the_box.|盒子裡有三顆蛋。|🥚
There {is|are|have} some water ~in_the_cup.|杯子裡有一些水。|🥤|water 不能一個一個數，用 is。
{There|They|Those} is a bird ~in_the_tree.|樹上有一隻鳥。|🐦
{Is|Are|Do} there a bank near here?|這附近有銀行嗎？|🏦|問句把 is 搬到 there 前面。
There {aren't|isn't|don't} any cookies.|沒有餅乾了。|🍪|cookies 是很多個，用 aren't。`, swap: `
There is a dog.|一隻狗變成三隻狗|There are three dogs.=有三隻狗。|There is three dogs.|There are three dog.|三隻：is 變成 are，dog 要加 s。
🖊️ 桌上有一枝筆。|選出正確的英文|There is a pen on the desk.=桌上有一枝筆。|There has a pen on the desk.|Have a pen on the desk.|地方「有」東西，不是用 have。
There are two birds.|變成問句|Are there two birds?=有兩隻鳥嗎？|Do there two birds?|Is there two birds?|把 are 搬到最前面。
The cat is on the bed.|貓跑到床下面了|The cat is under the bed.=貓在床下面。|The cat is in the bed.|The cat is behind the bed.|「在下面」是 under。
The ball is under the box.|球跑到箱子裡了|The ball is in the box.=球在箱子裡。|The ball is on the box.|The ball is near the box.|「在裡面」是 in。` },
    { id: 's9', st: 1, ico: '🏊', name: '我會、我可以', sub: "can、can't", gr: 4, why: 'can 後面的動詞用原形。不管是誰，can 都不加 s。', rows: `
I {can|cans|am can} swim.|我會游泳。|🏊
She can {sing|sings|singing} well.|她很會唱歌。|🎤
He {can't|doesn't can|cans not} ride a bike.|他不會騎腳踏車。|🚲|不會就是 can't。
{Can|Are|Is} you help me?|你可以幫我嗎？|🆘|問句把 can 搬到最前面。
Birds can {fly|flies|flying}.|鳥會飛。|🐦
We can {play|plays|playing} here.|我們可以在這裡玩。|🛝
{Can|Is|Are} he speak English?|他會說英語嗎？|💬|問句把 can 搬到最前面。
My dog {can|cans|is can} jump high.|我的狗可以跳很高。|🐕
I can't {see|sees|seeing} the board.|我看不到黑板。|👓
Fish {can't|don't can|aren't} walk.|魚不會走路。|🐟|不會就是 can't。
They can {run|runs|running} fast.|他們可以跑得很快。|🏃
You {can't|don't can|not can} eat here.|你不可以在這裡吃東西。|🚫|不可以就是 can't。
Can I {use|uses|using} your pen?|我可以用你的筆嗎？|🖊️`, swap: `
I can dance.|把 I 換成 She|She can dance.=她會跳舞。|She cans dance.|She can dances.
He can swim.|變成「不會」|He can't swim.=他不會游泳。|He doesn't can swim.|He can't swims.|can 直接變成 can't。
You can cook.|變成問句|Can you cook?=你會煮菜嗎？|Do you can cook?|Can you cooks?|把 can 搬到最前面。
She reads fast.|加上 can|She can read fast.=她可以讀得很快。|She can reads fast.|She cans read fast.|有了 can，read 就不加 s。
Can you swim?|選出正確的回答|No, I can't.=不，我不會。|No, I don't.|No, I'm not.|用 Can 問，就用 can 回答。` },
    { id: 's10', st: 2, ico: '▶️', name: '現在：正在做', sub: 'I am eating.（現在進行式）', gr: 5, why: ING, tm: 1, rows: `
I {am eating|am eat|eating} an apple.|我正在吃蘋果。|🍎||n
She {is reading|is read|reading} a book.|她正在看書。|📖||n
They {are playing|is playing|are play} soccer.|他們正在踢足球。|⚽||n
He {is sleeping|is sleep|sleeping} ~now.|他現在正在睡覺。|😴||n
We are {running|runing|run} ~now.|我們現在正在跑步。|🏃|run 變 running：n 要寫兩個。|n
The baby {is crying|is cry|crying}.|寶寶正在哭。|👶||n
Mom is {making|makeing|make} a cake.|媽媽正在做蛋糕。|🎂|make 去掉 e，再加 ing。|n
It {is raining|is rain|raining} ~now.|現在正在下雨。|🌧️||n
What {are|is|do} you doing?|你正在做什麼？|🤔|you 用 are。|n
I {am not|don't|not} watching TV.|我沒有在看電視。|📺|「沒有正在做」：am 後面加 not。|n
The dog is {swimming|swiming|swim} ~now.|這隻狗現在正在游泳。|🐕|swim 變 swimming：m 要寫兩個。|n
{Is|Does|Are} she dancing?|她正在跳舞嗎？|💃|把 is 搬到最前面。|n
Tom_and_Amy {are singing|is singing|are sing} ~now.|湯姆和艾咪現在正在唱歌。|🎤||n`, swap: `
I eat lunch.|變成「現在正在吃」|I am eating lunch.=我正在吃午餐。|I eating lunch.|I am eat lunch.
She is singing.|把 She 換成 They|They are singing.=他們正在唱歌。|They is singing.|They singing.
He is running.|變成問句|Is he running?=他正在跑步嗎？|Does he running?|Is he run?|把 is 搬到最前面。
You are cooking.|變成「沒有在煮」|You aren't cooking.=你沒有在煮菜。|You don't cooking.|You not cooking.|are 變成 aren't。
He reads a book.|變成「現在正在看」|He is reading a book.=他正在看書。|He reading a book.|He is reads a book.` },
    { id: 's11', st: 2, ico: '⏪', name: '昨天：做過了', sub: 'I played.、I went.（過去式）', gr: 5, why: PAST, tm: 1, rows: `
I {was|am|were} tired ~yesterday.|我昨天很累。|😩|am 的過去式是 was。|y
They {were|are|was} at_home ~last_night.|他們昨天晚上在家。|🏠|are 的過去式是 were。|y
I {played|play|plaied} games ~yesterday.|我昨天玩遊戲。|🎮|大部分的動詞加 ed 就好。|y
She {went|goes|goed} to the zoo ~last_Sunday.|她上星期日去動物園。|🦁|go 的過去式是 went，要記起來。|y
We {ate|eat|eated} noodles ~last_night.|我們昨天晚上吃麵。|🍜|eat 的過去式是 ate。|y
He {watched|watches|watch} a movie ~yesterday.|他昨天看了一部電影。|🎬||y
Tom {studied|studies|studyed} English ~last_night.|湯姆昨天晚上讀英語。|🔤|study 去掉 y，加 ied。|y
I {saw|see|seed} a big dog ~yesterday.|我昨天看到一隻大狗。|🐕|see 的過去式是 saw。|y
It {rained|rains|rain} ~yesterday.|昨天下雨了。|🌧️||y
She {had|has|haved} a party ~last_week.|她上星期辦了一場派對。|🎉|have 的過去式是 had。|y
I didn't {go|went|goes} to school ~yesterday.|我昨天沒有去上學。|🏫|didn't 已經是過去式了，後面用原形 go。|y
{Did|Do|Does} you see the movie yesterday?|你昨天看了那部電影嗎？|🎥|問過去的事用 Did。|y
He {made|makes|maked} a cake ~yesterday.|他昨天做了一個蛋糕。|🎂|make 的過去式是 made。|y
{Were|Are|Was} you busy yesterday?|你昨天很忙嗎？|🏃|are 的過去式是 were。|y`, swap: `
I play soccer every day.|every day 換成 yesterday|I played soccer yesterday.=我昨天踢足球。|I play soccer yesterday.|I am play soccer yesterday.
He goes to the park.|變成昨天的事|He went to the park yesterday.=他昨天去公園。|He goes to the park yesterday.|He goed to the park yesterday.|go 的過去式是 went。
She is happy today.|today 換成 yesterday|She was happy yesterday.=她昨天很開心。|She is happy yesterday.|She were happy yesterday.|is 的過去式是 was。
He went home.|變成「沒有回家」|He didn't go home.=他沒有回家。|He didn't went home.|He doesn't went home.|didn't 後面用原形 go。
We eat cake.|變成昨天的事|We ate cake yesterday.=我們昨天吃蛋糕。|We eat cake yesterday.|We eated cake yesterday.|eat 的過去式是 ate。` },
    { id: 's12', st: 2, ico: '⏩', name: '明天：還沒做', sub: 'I will…、I am going to…（未來式）', gr: 5, why: FUT, tm: 1, rows: `
I {will|am|was} call you ~tomorrow.|我明天會打電話給你。|📞||f
She {will|is|wills} come ~tomorrow.|她明天會來。|🚶‍♀️|不管是誰，will 都不加 s。|f
We will {go|went|going} to the beach ~next_Sunday.|我們下星期日會去海邊。|🏖️||f
It {will|is|wills} rain ~tomorrow.|明天會下雨。|🌧️||f
I {am going to|am go to|going to} visit my grandma ~tomorrow.|我明天要去看奶奶。|👵|${GO}|f
He {is going to|are going to|going to} buy a hat.|他打算買一頂帽子。|🧢|${GO}|f
They {are going to|is going to|are go to} play tennis ~tomorrow.|他們明天要打網球。|🎾|${GO}|f
I {won't|don't will|not will} be late.|我不會遲到。|⏰|will not 合起來就是 won't。|f
{Will|Are|Does} you help me tomorrow?|你明天會幫我嗎？|🆘|把 will 搬到最前面。|f
What {will|are|did} you do tomorrow?|你明天會做什麼？|🤔||f
She will {be|is|was} ten ~next_year.|她明年十歲。|🎂|will 後面用原形，is 的原形是 be。|f
We {are going to|is going to|going to} have a test ~next_week.|我們下星期要考試。|📝|${GO}|f
Tom will {make|makes|made} dinner ~tonight.|湯姆今天晚上會做晚餐。|🍲||f`, swap: `
I visit my uncle every week.|every week 換成 tomorrow|I will visit my uncle tomorrow.=我明天會去看叔叔。|I visited my uncle tomorrow.|I will visited my uncle tomorrow.
He is going to swim.|把 He 換成 We|We are going to swim.=我們打算去游泳。|We is going to swim.|We going to swim.|${GO}
She will come.|變成「不會來」|She won't come.=她不會來。|She doesn't will come.|She won't comes.|will not 合起來就是 won't。
They will play soccer.|變成問句|Will they play soccer?=他們會踢足球嗎？|Do they will play soccer?|Will they plays soccer?|把 will 搬到最前面。
I am ten.|變成「明年十一歲」|I will be eleven next year.=我明年十一歲。|I will am eleven next year.|I was eleven next year.|will 後面用 be。` },
    { id: 's13', st: 2, ico: '🕰️', name: '時光機總複習', sub: '昨天、每天、現在、明天，全部混在一起', gr: 6, why: '先找時間的字：yesterday 用過去式，every day 用原形或加 s，now 用 ing，tomorrow 用 will。', tm: 1, rows: `
I {play|plays|am playing} basketball ~every_day.|我每天打籃球。|🏀||d
I {played|play|will play} basketball ~yesterday.|我昨天打籃球。|🏀||y
I {am playing|play|played} basketball ~now.|我現在正在打籃球。|🏀||n
I {will play|played|am playing} basketball ~tomorrow.|我明天會打籃球。|🏀||f
She {eats|eat|is eating} eggs ~every_morning.|她每天早上吃蛋。|🍳||d
She {ate|eats|will eat} eggs ~yesterday.|她昨天吃了蛋。|🍳||y
She {is eating|eats|ate} eggs ~now.|她現在正在吃蛋。|🍳||n
He {went|goes|will go} to the park ~yesterday.|他昨天去公園。|🏞️||y
He {goes|go|going} to the park ~every_day.|他每天去公園。|🏞️||d
They {are studying|study|studied} ~now.|他們現在正在讀書。|📚||n
They {will study|studied|studies} ~tomorrow.|他們明天會讀書。|📚||f
We {watched|watch|will watch} a movie ~last_night.|我們昨天晚上看了電影。|🎬||y
It {rained|rains|will rain} ~last_week.|上星期下雨了。|🌧️||y
It {will rain|rained|rains} ~tomorrow.|明天會下雨。|🌧️||f`, swap: `
I eat noodles every day.|every day 換成 now|I am eating noodles now.=我現在正在吃麵。|I eat noodles now.|I ate noodles now.
He is running now.|now 換成 yesterday|He ran yesterday.=他昨天跑步。|He is running yesterday.|He runs yesterday.|run 的過去式是 ran。
She went to school.|變成明天的事|She will go to school tomorrow.=她明天會去上學。|She will went to school tomorrow.|She went to school tomorrow.|will 後面用原形 go。
They will play tomorrow.|tomorrow 換成 every day|They play every day.=他們每天玩。|They will playing every day.|They plays every day.|they 後面不加 s。
We watch TV every night.|every night 換成 last night|We watched TV last night.=我們昨天晚上看電視。|We watch TV last night.|We are watching TV last night.` }
  ];

  const E2 = window.PuppyEs2 || { L: [], stages: [] }; L.push(...E2.L);   // v3.177.0：第四～七站（國小生活對話～國中一年級）
  // ── 一行課文 → 一句 ──
  const words = t => t.split(' ').filter(Boolean).map(w => w.replace(/_/g, ' '));
  L.forEach(l => {
    l.S = l.rows.trim().split('\n').map((r, i) => {
      const [en, zh, pic, why, tm] = r.split('|').length > 5 || /\{/.test(r) ? (() => { const m = r.match(/^(.*?\{[^}]*\}[^|]*)\|(.*)$/), q = m[2].split('|'); return [m[1], q[0], q[1], q[2], q[3]]; })() : r.split('|');
      const end = en.slice(-1), m = en.slice(0, -1).match(/^(.*?)\{([^}]*)\}(.*)$/), ops = m[2].split('|'), mv = (m[3].match(/~(\S+)/) || [])[1];
      const a = words(m[1]), b = words(m[3].replace('~', '')), mk = o => a.concat(words(o), b), full = o => mk(o).join(' ') + end;
      return { sid: l.id + '.' + i, l, zh, pic, why: why || l.why, tm: tm || '', end, ops, a, b, mv: mv && mv.replace(/_/g, ' '), toks: mk(ops[0]), full, en: full(ops[0]) };
    });
    l.W = l.swap.trim().split('\n').map((r, i) => { const [base, how, ok, n1, n2, why] = r.split('|'), [en, zh] = ok.split('='); return { sid: l.id + '.w' + i, base, how, en, zh, no: [n1, n2], why: why || l.why, l }; });
  });
  const KEEP = /^(I|Tom|Amy|Ken|Mom|English|TV|MRT|Taiwan|Taipei|Japan|Christmas|(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day|January|March|May|June|July|September|December)\b/, low = w => (KEEP.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1));

  // ── 一句 → 題目 ──
  const mkFill = s => ({ t: 'pick', sid: s.sid, pic: s.pic, zh: s.zh, say: s.en, why: s.why, col: 1, q: `<span class="k">${esc(s.zh)}</span><span class="s notranslate" translate="no">${esc(s.a.join(' '))} <span class="lg-gap">？</span> ${esc(s.b.join(' '))}${s.end}</span>`, opts: s.ops.map((o, i) => ({ h: esc(o), ok: !i })) });
  const mkHear = (s, pool) => ({ t: 'pick', sid: s.sid, hear: s.en, zh: s.zh, say: s.en, why: s.why, q: '是哪一個意思？', opts: [{ h: esc(s.zh), ok: true }].concat(shuffle(pool.filter(x => x.zh !== s.zh)).slice(0, 2).map(x => ({ h: esc(x.zh) }))) });
  function mkOrder(s, hard) {
    const A = [s.toks]; if (s.mv) A.push([s.mv].concat(s.toks.slice(0, -1)));
    const adv = s.end === '.' ? s.toks.findIndex(w => /^(sometimes|usually|often)$/.test(w)) : -1; if (adv > 0) A.slice().forEach(t => { const k = t.indexOf(s.toks[adv]); A.push([t[k]].concat(t.slice(0, k), t.slice(k + 1))); });   // Sometimes I… 放句首也對
    let tiles = s.toks.slice(), ans = A.map(a => a.slice());
    if (hard) { const ex = words(s.ops.slice(1).join(' ')).find(w => !tiles.some(t => t.toLowerCase() === w.toLowerCase())); tiles = tiles.map(low); ans = ans.map(a => a.map(low)); if (ex) tiles.push(low(ex)); }
    
    return { t: 'order', sid: s.sid, pic: s.pic, zh: s.zh, say: s.en, why: s.why, tiles, ans, end: s.end, use: [], ask: hard ? '把字卡排成句子（有的字卡用不到喔）' : '把字卡排成句子' };
  }
  function mkSpot(s) { const no = s.ops[1], t = s.a.concat(words(no), s.b), n = s.a.length, k = words(no).length; return { t: 'spot', sid: s.sid, pic: s.pic, zh: s.zh, toks: t, bad: Array.from({ length: k }, (_, i) => n + i), end: s.end, say: s.en, fix: s.en, why: s.why }; }
  const mkSwap = w => ({ t: 'pick', sid: w.sid, zh: w.zh, say: w.en, why: w.why, q: `<span class="s notranslate" translate="no">${esc(w.base)}</span><span>👉 ${esc(w.how)}</span>`, opts: [{ h: esc(w.en), ok: true }].concat(w.no.map(x => ({ h: esc(x) }))) });
  const mkTime = s => ({ t: 'pick', time: 1, sid: s.sid, pic: s.pic, zh: s.zh, say: s.en, why: `${s.why}`, q: `<span class="k">這句話說的是什麼時候的事？</span><span class="s notranslate" translate="no">${esc((s.mv ? s.toks.slice(0, -1) : s.toks).join(' '))}${s.end}</span>`, opts: ['y', 'd', 'n', 'f'].map(k => ({ h: `<span>${TIMES[k][0]}</span>${TIMES[k][1]}<small>${TIMES[k][2]}</small>`, ok: k === s.tm })) });
  const LEN = s => s.toks.length >= 3;
  function quiz(l, lv) {
    const S = shuffle(l.S), W = shuffle(l.W), long = S.filter(LEN), out = [], used = new Set();
    const take = (n, f, pool) => { for (const s of pool || S) { if (!n) break; if (used.has(s.sid)) continue; used.add(s.sid); out.push(f(s)); n--; } };
    const clear = l.S.filter(s => s.tm && !/^(What|Did|Were|Will|Is)$/.test(s.toks[0]) && !/was|were/.test(s.toks.join(' ')));   // 看動詞就分得出時間的句子
    if (lv === 'a') { take(l.tm ? 3 : 4, s => mkOrder(s), long); if (l.tm) take(1, mkTime, shuffle(clear)); take(3, mkFill); take(2, s => mkHear(s, l.S)); W.slice(0, 1).forEach(w => out.push(mkSwap(w))); } else { take(l.tm ? 3 : 4, s => mkOrder(s, true), long); if (l.tm) take(1, mkTime, shuffle(l.id === 's13' ? clear : clear.concat(L.filter(x => x.tm && x.id !== 's13' && x !== l).flatMap(x => x.S.filter(s => s.tm && s.mv && !/was|were|will be/.test(s.toks.join(' ')))))));
      take(3, mkSpot); take(1, mkFill); W.slice(0, 2).forEach(w => out.push(mkSwap(w))); }
    // 由簡單到難：先選一選、再排一排
    const rank = { pick: 0, spot: 1, order: 1 }; return out.sort((a, b) => rank[a.t] - rank[b.t] || Math.random() - 0.5).slice(0, 10);
  }
  function review(weak, done) {
    const by = {}; L.forEach(l => { l.S.forEach(s => { by[s.sid] = s; }); l.W.forEach(w => { by[w.sid] = w; }); });
    const pick = weak.map(k => by[k]).filter(Boolean).slice(0, 7), more = shuffle(done.flatMap(l => l.S.concat(l.W))).filter(x => !pick.includes(x));
    return pick.concat(more).slice(0, 10).map((x, i) => (x.base ? mkSwap(x) : [s => mkOrder(s, true), mkFill, mkSpot][LEN(x) ? i % 3 : 1](x)));
  }

  // ── 學一學：換一個字，句子跟著變 ──
  const WHO = [['I', '我', '🙋', 'I'], ['You', '你', '👉', 'U'], ['He', '他', '👦', 'H'], ['She', '她', '👧', 'H'], ['It', '牠', '🐶', 'H'], ['We', '我們', '👫', 'U'], ['They', '他們', '👥', 'U']];
  const be = w => (w[3] === 'I' ? 'am' : w[3] === 'H' ? 'is' : 'are'), was = w => (w[3] === 'U' ? 'were' : 'was'), i = x => `<i>${x}</i>`, W3 = WHO.filter(w => w[0] !== 'It');
  const V = [['eat', 'eats', 'eating', 'ate', 'noodles', '吃', '麵', '🍜'], ['play', 'plays', 'playing', 'played', 'soccer', '踢', '足球', '⚽'], ['go', 'goes', 'going', 'went', 'to school', '去', '上學', '🏫'], ['watch', 'watches', 'watching', 'watched', 'TV', '看', '電視', '📺'], ['read', 'reads', 'reading', 'read', 'books', '看', '書', '📚'], ['drink', 'drinks', 'drinking', 'drank', 'milk', '喝', '牛奶', '🥛']];
  const o = (a, f) => a.map(f || (x => x[0])), who = W3.map(w => w[0]), vs = V.map(v => v[0] + ' ' + v[4]);
  // M[課] = { cols:[[欄名, 選項]], f(選的) → [英文, 中文, 圖, 一句提醒] }
  const M = {
    s1: { cols: [['誰', WHO.map(w => w[0])], ['怎麼樣', ['happy', 'hungry', 'tall', 'tired']]], f: (a, b) => { const w = WHO[a]; return [`${w[0]} ${i(be(w))} ${['happy', 'hungry', 'tall', 'tired'][b]}.`, `${w[1]}${['很開心', '肚子餓', '很高', '很累'][b]}。`, w[2] + ['😊', '🍽️', '📏', '😩'][b], `${w[0]} 的好朋友是 ${be(w)}`]; } },
    s2: { cols: [['遠近', ['近的', '遠的']], ['幾個', ['一個', '很多個']], ['東西', ['apple', 'cat', 'egg', 'car']]], f: (a, b, c) => { const n = ['apple', 'cat', 'egg', 'car'][c], z = ['蘋果', '貓', '蛋', '車'][c], u = ['顆', '隻', '顆', '輛'][c], p = ['🍎', '🐱', '🥚', '🚗'][c], an = /^[ae]/.test(n) ? 'an' : 'a'; return [b ? `${i(a ? 'Those' : 'These')} ${i('are')} ${n}${i('s')}.` : `${i(a ? 'That' : 'This')} ${i('is')} ${i(an)} ${n}.`, b ? `${a ? '那些' : '這些'}是${z}。` : `${a ? '那' : '這'}是一${u}${z}。`, `<span style="font-size:${a ? 2.4 : 4.2}rem">${b ? p + p + p : p}</span>`, b ? '很多個：名詞後面加 s' : `一個：${n} 前面用 ${an}`]; } },
    s3: { cols: [['誰', ['I', 'You', 'We', 'They']], ['做什麼', ['like dogs', 'have a bike', 'play soccer', 'drink milk']]], f: (a, b) => [`${['I', 'You', 'We', 'They'][a]} ${i(['like', 'have', 'play', 'drink'][b])} ${['dogs', 'a bike', 'soccer', 'milk'][b]}.`, `${['我', '你', '我們', '他們'][a]}${['喜歡狗', '有一輛腳踏車', '踢足球', '喝牛奶'][b]}。`, ['🙋', '👉', '👫', '👥'][a] + ['🐶', '🚲', '⚽', '🥛'][b], '這四個人，動詞都不用變'] },
    s4: { cols: [['誰', who], ['做什麼', ['like cats', 'have a bike', 'go to school', 'watch TV', 'study English']]], f: (a, b) => { const w = W3[a], h = w[3] === 'H', v = [['like', 'likes'], ['have', 'has'], ['go', 'goes'], ['watch', 'watches'], ['study', 'studies']][b]; return [`${w[0]} ${i(v[h ? 1 : 0])} ${['cats', 'a bike', 'to school', 'TV', 'English'][b]}.`, `${w[1]}${['喜歡貓', '有一輛腳踏車', '去上學', '看電視', '學英語'][b]}。`, w[2] + ['🐱', '🚲', '🏫', '📺', '🔤'][b], h ? `${w[0]} 來了：${v[0]} → ${v[1]}` : `${w[0]}：動詞不用變`]; } },
    s5: { cols: [['誰', who], ['不怎樣', ['like snakes', 'eat fish', 'hungry', 'tired']]], f: (a, b) => { const w = W3[a], h = w[3] === 'H', x = b < 2 ? (h ? "doesn't" : "don't") : w[0] === 'I' ? 'am not' : be(w) + "n't"; return [`${w[0]} ${i(x)} ${['like snakes', 'eat fish', 'hungry', 'tired'][b]}.`, `${w[1]}${['不喜歡蛇', '不吃魚', '不餓', '不累'][b]}。`, w[2] + ['🐍', '🐟', '🍚', '💪'][b] + '🙅', b < 2 ? `有動作（${['like', 'eat'][b]}）：用 ${x}` : `沒有動作：用 ${x}`]; } },
    s6: { cols: [['誰', ['you', 'he', 'she', 'they']], ['問什麼', ['like pizza', 'have a dog', 'happy', 'ready']]], f: (a, b) => { const h = a === 1 || a === 2, x = b < 2 ? (h ? 'Does' : 'Do') : h ? 'Is' : 'Are'; return [`${i(x)} ${['you', 'he', 'she', 'they'][a]} ${['like pizza', 'have a dog', 'happy', 'ready'][b]}?`, `${['你', '他', '她', '他們'][a]}${['喜歡披薩', '有養狗', '開心', '準備好了'][b]}嗎？`, ['👉', '👦', '👧', '👥'][a] + ['🍕', '🐶', '😊', '🙌'][b] + '❓', b < 2 ? `有動作：用 ${x} 開頭` : `沒有動作：用 ${x} 開頭`]; } },
    s7: { cols: [['問什麼', ['什麼', '哪裡', '誰', '幾歲', '幾個', '什麼時候', '多少錢']]], f: a => [['What', 'Where', 'Who', 'How old', 'How many', 'When', 'How much'].map(i)[a] + [' is this?', ' is my dog?', ' is he?', ' are you?', ' dogs do you have?', ' is your birthday?', ' is the hat?'][a], ['這是什麼？', '我的狗在哪裡？', '他是誰？', '你幾歲？', '你有幾隻狗？', '你的生日是什麼時候？', '這頂帽子多少錢？'][a], ['🎁', '🔎🐶', '👦', '🎂', '🐶🐶🐶', '📅', '🧢💰'][a], '回答：' + ['It is a gift.', 'It is under the table.', 'He is my brother.', 'I am ten.', 'I have three.', 'It is in May.', 'It is two hundred dollars.'][a]] },
    s8: { cols: [['幾個', ['一隻貓', '三隻貓']], ['在哪裡', ['in the box', 'on the box', 'under the box', 'behind the box']]], f: (a, b) => { const c = a ? '🐱🐱🐱' : '🐱'; return [`There ${i(a ? 'are' : 'is')} ${a ? 'three cats' : 'a cat'} ${i(['in', 'on', 'under', 'behind'][b])} the box.`, `箱子${['裡', '上', '下面', '後面'][b]}有${a ? '三' : '一'}隻貓。`, `<span style="display:inline-block;position:relative;width:5.4rem;height:5.6rem"><span style="position:absolute;left:0;width:100%;z-index:1;top:${b === 2 ? 0 : 1.5}rem;font-size:3.2rem">📦</span><span style="position:absolute;left:0;width:100%;font-size:${a ? 1.25 : 2}rem;${['z-index:2;top:3rem', 'z-index:2;top:-.1rem', 'z-index:2;top:3.7rem', 'z-index:0;top:.5rem;left:1.9rem'][b]}">${c}</span></span>`, a ? '三隻：There are，cat 要加 s' : '一隻：There is']; } },
    s9: { cols: [['誰', who], ['會不會', ['會', '不會', '會嗎？']], ['什麼', ['swim', 'dance', 'cook']]], f: (a, b, c) => { const w = W3[a], v = ['swim', 'dance', 'cook'][c], z = ['游泳', '跳舞', '煮菜'][c]; return [b === 2 ? `${i('Can')} ${low(w[0])} ${v}?` : `${w[0]} ${i(b ? "can't" : 'can')} ${v}.`, `${w[1]}${b === 1 ? '不會' : '會'}${z}${b === 2 ? '嗎？' : '。'}`, w[2] + ['🏊', '💃', '🍳'][c] + ['👌', '🙅', '❓'][b], '不管是誰，can 都一樣，動詞也不變']; } },
    s10: { cols: [['誰', who], ['正在做', vs]], f: (a, b) => { const w = W3[a], v = V[b]; return [`${w[0]} ${i(be(w))} ${i(v[2])} ${v[4]}.`, `${w[1]}正在${b === 2 ? '去上學的路上' : v[5] + v[6]}。`, w[2] + v[7] + '▶️', `${be(w)} ＋ ${v[2]}，兩個都要有`]; } },
    s11: { cols: [['誰', who], ['昨天做了', vs]], f: (a, b) => { const w = W3[a], v = V[b]; return [`${w[0]} ${i(v[3])} ${v[4]} ${i('yesterday')}.`, `${w[1]}昨天${v[5]}${v[6]}。`, w[2] + v[7] + '⏪', b === 4 ? 'read 的過去式也寫 read，但是要唸成 red' : `${v[0]} → ${v[3]}（不管是誰都一樣）`]; } },
    s12: { cols: [['誰', who], ['怎麼說', ['will', 'going to']], ['明天要', vs]], f: (a, t, b) => { const w = W3[a], v = V[b]; return [`${w[0]} ${i(t ? be(w) + ' going to' : 'will')} ${v[0]} ${v[4]} ${i('tomorrow')}.`, `${w[1]}明天${t ? '打算' : '會'}${v[5]}${v[6]}。`, w[2] + v[7] + '⏩', `後面用原形 ${v[0]}`]; } },
    s13: { cols: [['誰', who], ['做什麼', vs]], line: 1, f: (a, b, c, t) => { const w = W3[a], v = V[b], h = w[3] === 'H'; return [`${w[0]} ${i({ y: v[3], d: v[h ? 1 : 0], n: be(w) + ' ' + v[2], f: 'will ' + v[0] }[t])} ${v[4]} ${i({ y: 'yesterday', d: 'every day', n: 'now', f: 'tomorrow' }[t])}.`, `${w[1]}${{ y: '昨天', d: '每天', n: '現在正在', f: '明天會' }[t]}${v[5]}${v[6]}。`, w[2] + v[7] + TIMES[t][0], { y: '過去的事：動詞換成過去式', d: h ? '每天做的事：he、she 後面加 s' : '每天做的事：動詞用原形', n: '正在做：am／is／are ＋ ing', f: '還沒做：will ＋ 原形' }[t]]; } }
  };
  // 重點和最常寫錯的地方 [重點…], [錯, 對, 為什麼]
  const KEY = {
    s1: [['am、is、are 就是中文的「是」，也可以說「很……」。', BE, '「不是」就在後面加 not：I am not sad.'], ['I happy.', 'I am happy.', '中文可以說「我很開心」，英文一定要有 am。']],
    s2: [['近的用 this／these，遠的用 that／those。', '一個用 is，很多個用 are，名詞後面加 s。', '一個東西前面要有 a 或 an。'], ['This is apple.', 'This is an apple.', '一個東西，前面要有 a 或 an。']],
    s3: [['先說「誰」，再說「做什麼」：I like dogs.', PL, '有動詞（like、have、play）就不用 am、are。'], ['I am like dogs.', 'I like dogs.', 'like 就是動詞了，不用再加 am。']],
    s4: [[S3, 'have 變 has，go 變 goes，watch 變 watches，study 變 studies。', '一個人的名字，例如 Tom、My mother，也算 he、she。'], ['She like cats.', 'She likes cats.', 'she 後面的動詞要加 s。']],
    s5: [["有動作：I／You／We／They 用 don't，He／She／It 用 doesn't。", "doesn't 後面的動詞不加 s。", "沒有動作（開心、累、是學生）：用 am not、isn't、aren't。"], ["He doesn't likes milk.", "He doesn't like milk.", "s 已經在 doesn't 裡了。"]],
    s6: [['有動作：Do you…？Does he…？', '沒有動作：把 Is、Are 搬到最前面。', '怎麼問就怎麼答：Do you…？→ Yes, I do. ／ Are you…？→ Yes, I am.'], ['You like pizza?', 'Do you like pizza?', '問句要請 Do 來開頭。']],
    s7: [['問題的字放在最前面：What、Where、Who、When、Why、How。', '後面像問句一樣排：What do you like?', '數得出來用 How many，問價錢用 How much。'], ['Where you live?', 'Where do you live?', 'Where 後面還要有 do。']],
    s8: [['某個地方「有」東西，用 There is／There are。', '某個人「有」東西，才用 have／has。', 'in 裡面、on 上面、under 下面、behind 後面、near 附近。'], ['The box has a cat.', 'There is a cat in the box.', '東西在某個地方，用 There is 最清楚。']],
    s9: [['can 是「會、可以」。', 'can 後面的動詞用原形，he、she 也不用加 s。', "不會：can't。問句：Can you…？"], ['She can swims.', 'She can swim.', 'can 後面用原形。']],
    s10: [[ING, '問句把 am、is、are 搬到最前面。', '小變化：run → running，make → making。'], ['He eating lunch.', 'He is eating lunch.', '少了 is 就不完整。']],
    s11: [[PAST, '大部分加 ed：play → played。', '有些要記：go → went、eat → ate、see → saw、have → had、make → made。', "沒有做：didn't ＋ 原形。問句：Did you ＋ 原形？"], ["I didn't went.", "I didn't go.", "didn't 已經是過去式，後面用原形。"]],
    s12: [[FUT, GO, "不會：won't。"], ['I will went.', 'I will go.', 'will 後面用原形。']],
    s13: [['先找時間的字，再決定動詞怎麼變。', 'yesterday → 過去式；every day → 原形或加 s。', 'now → am／is／are ＋ ing；tomorrow → will ＋ 原形。'], ['I play soccer yesterday.', 'I played soccer yesterday.', '看到 yesterday，動詞要換成過去式。']]
  };
  E2.L.forEach(l => {
    KEY[l.id] = l.key; if (typeof l.learn !== 'string') { M[l.id] = l.learn; return; }
    const R = l.learn.trim().split('\n').map(r => r.split('|')); M[l.id] = { cols: [[l.col, R.map(r => r[0])]], f: a => [R[a][1].replace(/\*([^*]+)\*/g, '<i>$1</i>'), R[a][2], R[a][3], R[a][4]] };
  });
  function learn(l, el) {
    const m = M[l.id], k = KEY[l.id], sel = m.cols.map(() => 0); let t = 'd';
    el.innerHTML = `<div class="lg-m"><b style="color:var(--rc)">🎛️ 換一換，句子就變了！按按看</b>${m.cols.map(([n, a], c) => `<div class="lg-col"><b>${n}</b>${a.map((x, j) => `<button type="button" class="lg-c" data-c="${c}|${j}">${x}</button>`).join('')}</div>`).join('')}
      ${m.line ? `<div class="lg-line">${['y', 'd', 'n', 'f'].map(x => `<button type="button" class="lg-p" data-tm="${x}"><span>${TIMES[x][0]}</span>${TIMES[x][1]}<small>${TIMES[x][2]}</small></button>`).join('')}</div>` : ''}
      <div class="lg-pic" aria-hidden="true"></div><div class="lg-big notranslate" translate="no"></div><div class="lg-zh"></div><div class="lg-tip"></div>${T.canSay('en-US') ? '<div style="text-align:center"><button type="button" class="lg-sp" data-hear aria-label="聽發音">🔊</button><div class="section-sub" style="margin:4px 0 0">聽一次，跟著唸一次</div></div>' : ''}</div>
      <h3 style="margin:14px 0 2px">⭐ 重點</h3><ul class="lg-k">${k[0].map(x => `<li>${x}</li>`).join('')}</ul><div class="lg-vs"><p class="n">❌ <span class="notranslate" translate="no">${k[1][0]}</span></p><p class="y">✅ <span class="notranslate" translate="no">${k[1][1]}</span></p></div><div class="lg-note">👉 ${k[1][2]}</div>`;
    let txt = '';
    const draw = s => {
      const r = m.f(sel[0], sel[1], sel[2], t); txt = r[0].replace(/<[^>]*>/g, ''); const q = x => el.querySelector(x), p = q('.lg-pic'); p.innerHTML = r[2]; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; q('.lg-big').innerHTML = r[0]; q('.lg-zh').textContent = r[1]; q('.lg-tip').textContent = r[3];
      el.querySelectorAll('[data-c]').forEach(b => { const [c, j] = b.dataset.c.split('|').map(Number); b.classList.toggle('on', sel[c] === j); }); el.querySelectorAll('[data-tm]').forEach(b => b.classList.toggle('on', b.dataset.tm === t)); if (s) T.say(txt);
    };
    T.on(el, '[data-c]', b => { const [c, j] = b.dataset.c.split('|').map(Number); sel[c] = j; draw(true); }); T.on(el, '[data-tm]', b => { t = b.dataset.tm; draw(true); }); T.on(el, '[data-hear]', () => T.say(txt)); draw();
  }
  window.PuppyLangRooms.es = { id: 'es', ico: '✏️', name: '英語句子教室', color: '#1c6fb8', lang: 'en-US', voiceName: '英語', stages: ['🌱 第一站：說出一句話', '🌿 第二站：會問、會答、會說不', '🕰️ 第三站：時光機（昨天、現在、明天）', ...E2.stages], lessons: L, learn, quiz, review, _t: { M, KEY, mkOrder, mkFill, mkSpot, mkTime, mkSwap, mkHear } };
})();
