// 《汪汪小精靈 學習小伙伴》離線快取
// v3.8.1：改成「先上網拿最新版，連不上才用快取」。
//   以前是「先用快取」，學生打開時會拿到之前存的舊版（全班測驗時有人是舊版，沒有測驗模式）。
//   新版啟用時，會先問已經打開的頁面是哪一版（index.html 最上面那段會回答）：
//     已經是新版＝不動它；舊版＝由那一頁自己等學生沒在用時再換；沒有回答（很舊的版本）＝直接重新整理。
//   以前是一律重新整理，學生剛打開、正要按功能時會被丟回「今天」。
//   網站回「太多人」（429）或壞掉（5xx）時改用存好的檔案；以前會把錯誤直接交給網頁，那個檔案的功能就按了沒反應。
const CACHE_NAME = 'puppy-study-web-v3.185.0-20270102-17';
const ASSETS = [
  './',
  './index.html',
  './style.css', './emoji.js', './update.js', './season.js',   // emoji.woff2 不預先存：只有缺圖示的電腦才會下載
 
  './pet_engine.js',
  './app.js',
  './vocab_data.js', './vocab_filter.js',
  './qrcode.js', './visit_home.js', './visit.js', './funfair.js',
  './stamp.js',
  './zh_texts.js',
  './typing.js', './zh_sound.js', './zhuyin.js', './zhuyin_data.js',
  './shell.js', './me.js', './lang.js', './lang_en2.js', './lang_en.js', './lang_asia.js', './lang_tw.js', './artroom.js', './music_core.js', './music_songs.js', './music.js', './stage.js', './stage_perc.js', './stage_str.js', './theory.js', './grow.js', './parent.html', './park.html', './park.js', './park_more.js', './park_life.js', './park_basic.js', './park_kr.js', './park_num.js', './teacher.html', './jsqr.js', './zxing_reader.js', './zxing_reader.wasm', './counter.js', './cloud.js', './math.js', './mathkit.js', './tri.js', './area.js', './paint.js', './paint_lessons.js', './paint_course.js', './scratch_kit.js', './scratch_lessons.js', './scratch_course.js', './exam_send.js', './scratch_exam.js', './scratch_exam_ui.js', './blockly.min.js', './blockly_zh.js', './jszip.min.js', './bug_report.js', './bugs_admin.js', './today.js', './story.js', './duel.js', './arcade.js', './flip.js', './arcade_games.js', './playtime.js', './puzzle.js', './tangram.js', './gomoku.js', './checkers.js', './xiangqi.js', './boardkit.js', './chess.js', './reversi.js', './sudoku.js', './slide.js', './codebreak.js', './mines.js', './stitch_data.js', './stitch.js', './gem.js', './make24.js', './jam.js', './flow.js', './dogbot.js', './wordle.js', './setgame.js', './hanoi.js', './melody.js', './nonogram.js', './toss.js', './soma.js', './marble.js', './domino.js', './bubble_levels.js', './bubble.js', './mech.js', './pipe.js', './magnet.js', './geo.js', './pento.js', './jigsaw_maps.js', './jigsaw_pics.js', './jigsaw_data.js', './jigsaw.js', './fx.js', './laser.js', './sym.js', './lab.js', './lab_lever.js', './lab_pulley.js', './lab_circuit.js', './lab_emag.js', './lab_optics.js', './lab_lens.js', './lab_plant.js', './lab_kit.js', './lab_rock.js', './lab_quake.js', './lab_sl_audio.js', './lab_sl.js', './zh_bpmf.js', './zh_idiom.js', './zh_zi_data.js', './zh_zi.js', './zh_rhetoric.js', './zh_read_data.js', './zh_read_zy.js', './zh_read_game.js', './zh_exam_data.js', './zh_exam.js', './zh_read.js', './zh_lib_data.js', './zh_lib_data2.js', './zh_lib_data3.js', './zh_lib_data4.js', './zh_lib_data5.js', './zh_lib_exam.js', './share.html', './zh_lib_zy.js', './zh_lib_act.js', './zh_lib.js', './gacha.js', './mandarin.js', './sel.js', './wheel.js', './giftbox.js', './claw.js', './curl.js', './test_code.js', './stroke_grade.js', './stroke.js', './quiz.js', './quiz_parse.js', './teacher_quiz.js', './three.min.js', './cannon.min.js', './petplay.js', './pet_wear.js', './pet3d.js', './qq_dragon.js', './pet_fusion.js', './pet_quad.js', './pet_robot.js', './pet_extra.js', './pet_rooks.js', './pet_study.js', './standee_skins.js', './standee.js', './vip.js', './teacher_stamp.js', './cloud_merge.js', './cloud_config.js',
  './manifest.json', './manifest_teacher.json', './a2hs.js',
  './icons/student-192.png', './icons/student-512.png', './icons/student-maskable-192.png', './icons/student-maskable-512.png', './icons/student-apple-180.png',
  './icons/teacher-192.png', './icons/teacher-512.png', './icons/teacher-maskable-192.png', './icons/teacher-maskable-512.png', './icons/teacher-apple-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        // 一次最多抓 6 個；沒改過的檔案只問一下、不重抓（no-cache）。抓不到就先沿用上一版存的，不要留空
        const todo = ASSETS.slice();
        const one = u => fetch(new Request(u, { cache: 'no-cache' })).catch(() => null)
          .then(r => (r && r.ok ? r : r && r.status === 404 ? null : caches.match(u)))
          .then(r => (r ? cache.put(u, r) : null)).catch(() => null);
        const run = () => (todo.length ? one(todo.shift()).then(run) : null);
        return Promise.all([1, 2, 3, 4, 5, 6].map(run));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      const hadOld = keys.some(k => k !== CACHE_NAME);
      return Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        .then(() => self.clients.claim())
        // v3.67.1：不可以「等」頁面。頁面要等這裡做完才載得進來，兩邊互相等就會整頁卡住。
        .then(() => { if (hadOld) askPages(); });
    })
  );
});

// 問每一頁是哪一版；8 秒沒有回答就是很舊的版本，直接重新整理
function askPages() {
  const build = (/\d{8}-\d+$/.exec(CACHE_NAME) || [''])[0];
  self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => {
    const ch = new MessageChannel();
    const t = setTimeout(() => { c.navigate(c.url).catch(() => null); }, 8000);
    ch.port1.onmessage = () => clearTimeout(t);
    c.postMessage({ puppyBuild: build }, [ch.port2]);
  }));
}

// 存好的檔案：先找同一版的（網址有 ?v=），沒有再找不分版本的
const saved = req => caches.match(req).then(c => c || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // 外部網站（瀏覽人次）不經過快取
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        if (res && (res.status === 429 || res.status === 403 || res.status >= 500)) return saved(req).then(c => c || res);
        return res;
      })
      // 只有「打開網頁」才用首頁代替；程式檔不可以拿首頁充數，不然網頁不知道少了檔案
      .catch(() => saved(req).then(c => c || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
