// 《汪汪小精靈 學習小伙伴》離線快取
// v3.8.1：改成「先上網拿最新版，連不上才用快取」。
//   以前是「先用快取」，學生打開時會拿到之前存的舊版（全班測驗時有人是舊版，沒有測驗模式）。
//   新版啟用時，會把已經打開的頁面自動重新整理一次，確保全班都是同一版。
const CACHE_NAME = 'puppy-study-web-v3.127.0-20261229-11';
const ASSETS = [
  './',
  './index.html',
  './style.css', './emoji.js', './season.js',   // emoji.woff2 不預先存：只有缺圖示的電腦才會下載
 
  './pet_engine.js',
  './app.js',
  './vocab_data.js', './vocab_filter.js',
  './qrcode.js', './visit_home.js', './visit.js',
  './stamp.js',
  './zh_texts.js',
  './typing.js', './zh_sound.js', './zhuyin.js', './zhuyin_data.js',
  './shell.js', './parent.html', './park.html', './park.js', './teacher.html', './jsqr.js', './zxing_reader.js', './zxing_reader.wasm', './counter.js', './cloud.js', './math.js', './mathkit.js', './tri.js', './area.js', './paint.js', './paint_lessons.js', './paint_course.js', './scratch_kit.js', './scratch_lessons.js', './scratch_course.js', './blockly.min.js', './blockly_zh.js', './jszip.min.js', './bug_report.js', './bugs_admin.js', './today.js', './story.js', './duel.js', './arcade.js', './flip.js', './arcade_games.js', './playtime.js', './puzzle.js', './tangram.js', './gomoku.js', './checkers.js', './xiangqi.js', './boardkit.js', './chess.js', './reversi.js', './sudoku.js', './slide.js', './codebreak.js', './make24.js', './jam.js', './flow.js', './dogbot.js', './wordle.js', './setgame.js', './hanoi.js', './melody.js', './nonogram.js', './toss.js', './soma.js', './marble.js', './domino.js', './bubble_levels.js', './bubble.js', './mech.js', './pipe.js', './magnet.js', './geo.js', './pento.js', './fx.js', './laser.js', './sym.js', './lab.js', './lab_lever.js', './lab_pulley.js', './lab_circuit.js', './lab_emag.js', './lab_optics.js', './lab_lens.js', './lab_plant.js', './lab_kit.js', './lab_rock.js', './lab_quake.js', './zh_bpmf.js', './zh_idiom.js', './zh_rhetoric.js', './zh_read_data.js', './zh_read_zy.js', './zh_read.js', './gacha.js', './mandarin.js', './sel.js', './wheel.js', './giftbox.js', './claw.js', './quiz.js', './quiz_parse.js', './teacher_quiz.js', './three.min.js', './cannon.min.js', './petplay.js', './pet_wear.js', './pet3d.js', './qq_dragon.js', './pet_fusion.js', './pet_quad.js', './pet_robot.js', './pet_extra.js', './pet_rooks.js', './standee_skins.js', './standee.js', './vip.js', './teacher_stamp.js', './cloud_merge.js', './cloud_config.js',
  './manifest.json', './manifest_teacher.json', './a2hs.js',
  './icons/student-192.png', './icons/student-512.png', './icons/student-maskable-192.png', './icons/student-maskable-512.png', './icons/student-apple-180.png',
  './icons/teacher-192.png', './icons/teacher-512.png', './icons/teacher-maskable-192.png', './icons/teacher-maskable-512.png', './icons/teacher-apple-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(ASSETS.map(u => fetch(new Request(u, { cache: 'reload' }))
        .then(r => (r.ok ? cache.put(u, r) : null)).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      const hadOld = keys.some(k => k !== CACHE_NAME);
      return Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        .then(() => self.clients.claim())
        .then(() => {
          // 換新版時，把已經打開的頁面重新整理，避免有人停在舊版
          if (!hadOld) return null;
          // v3.67.1：不可以「等」重新整理完成。頁面要等這裡做完才載得進來，兩邊互相等就會整頁卡住。
          return self.clients.matchAll({ type: 'window' }).then(cs => { cs.forEach(c => { c.navigate(c.url).catch(() => null); }); });
        });
    })
  );
});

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
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(c => c || caches.match('./index.html')))
  );
});
