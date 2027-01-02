// 《汪汪小精靈 學習小伙伴》🎪 綜合教室（v3.174.0，老師 2027-01-02）
// 大廳＋各間教室的入口。教室的程式很大，按了才下載。分頁代號 art。
// 教室檔要有 window.PuppyArtRooms[代號] = { open(容器, api), close(), busy() }
(function () {
  'use strict';
  const ROOMS = window.PuppyArtRooms = window.PuppyArtRooms || {};
  const CARDS = [
    { id: 'music', files: ['music_core.js', 'music_songs.js', 'music.js'], ico: '🎼', name: '音樂創作', sub: '把音符放到五線譜上，小狗就會唱給你聽！還有好多範例歌曲可以聽、可以改。', c: '#d6568c', bg: '#fff0f6' },
    { id: 'perc', files: ['music_core.js', 'music_songs.js', 'stage.js', 'stage_perc.js'], ico: '🥁', name: '打擊樂教室', sub: '把鼓、木琴、大鑼拖上舞台，選一首歌，小狗樂團就會合奏！還有每個樂器的祕密。', c: '#c2410c', bg: '#fff4e6' },
    { id: 'str', files: ['music_core.js', 'music_songs.js', 'stage.js', 'stage_str.js'], ico: '🎻', name: '弦樂教室', sub: '小提琴、大提琴、二胡、豎琴……排出你的弦樂團，聽聽看誰唱旋律、誰唱低音。', c: '#3b5bdb', bg: '#eef3ff' },
    { id: 'theory', files: ['music_core.js', 'music_songs.js', 'music.js', 'theory.js'], ico: '🎓', name: '樂理小教室', sub: '五線譜、節奏、強弱、音階……跟小狗一課一課學，聽一聽、按一按、拍一拍，闖關拿星星！', c: '#7048e8', bg: '#f5f0ff' },
    { id: 'tw', files: [], ico: '🏮', name: '閩南語教室', sub: '教育部真人錄音！家族關係圖、逛夜市吃小吃，還有過年吉祥話。', c: '#b5391f', bg: '#fff1ec' }   // v3.184.1：程式在 lang.js
  ];
  let api = null, pane = null, view = 'home', busy = false;
  const loaded = {};
  function load(f) {
    if (loaded[f]) return Promise.resolve();
    const me = document.querySelector('script[src*="artroom.js"]'), ver = (me && me.src.match(/\?.*/)) || '';
    const one = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + f + ver; s.onload = () => { loaded[f] = 1; ok(); }; s.onerror = () => { s.remove(); if (n) setTimeout(() => one(n - 1).then(ok, no), 1500); else no(); }; document.head.append(s); });
    return one(2);
  }
  function css() {
    if (document.getElementById('arCss')) return; const s = document.createElement('style'); s.id = 'arCss';
    s.textContent = `.ar2-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin:16px 0 4px;max-width:900px}
.ar2-card{--c:#d6568c;text-align:left;border:4px solid var(--c);background:var(--b);border-radius:30px;padding:18px 20px;display:flex;flex-direction:column;gap:6px;color:var(--text);cursor:pointer;min-height:200px;font:inherit;transition:transform .15s}
.ar2-card:hover{transform:translateY(-3px) rotate(-.6deg);box-shadow:0 8px 18px rgba(0,0,0,.13)}.ar2-card:focus-visible{outline:4px solid #3d8fd6;outline-offset:3px}.ar2-card .i{font-size:3.6rem;line-height:1.1}.ar2-card b{font-size:1.45rem;color:var(--c)}.ar2-card small{font-size:1rem;line-height:1.6}.ar2-card em{font-style:normal;font-weight:800;margin-top:auto}`;
    document.head.appendChild(s);
  }
  function home() {
    close(); view = 'home'; css();
    pane.innerHTML = `<div class="card-box">${window.PuppyCurl ? window.PuppyCurl.langBanner() : ''}<h2 style="margin:0;font-size:1.4rem">🎪 綜合教室</h2><p class="section-sub" style="margin:4px 0">玩音樂、學閩南語！想去哪一間？</p>
      <div class="ar2-cards">${CARDS.map(k => `<button type="button" class="ar2-card" data-art="${k.id}" style="--c:${k.c};--b:${k.bg}"><span class="i" aria-hidden="true">${k.ico}</span><b>${k.name}</b><small>${k.sub}</small><em>${k.id === 'tw' ? ROOMS.tw.prog(api.getState()) : { music: '🎵 開始作曲', theory: '🚩 一起闖關' }[k.id] || '🎭 上台表演'}</em></button>`).join('')}</div></div>`;
    pane.querySelectorAll('[data-art]').forEach(b => b.addEventListener('click', () => open(b.dataset.art)));
  }
  const close = () => { if (view !== 'home' && ROOMS[view]) ROOMS[view].close(); };
  async function open(id) {
    const k = CARDS.find(x => x.id === id); if (!k || busy) return false;
    if (!ROOMS[id]) { busy = true; try { for (const f of k.files) await load(f); } catch (e) { api.say('🎪 教室載不進來，請檢查網路再試一次。'); return false; } finally { busy = false; } }
    if (!ROOMS[id] || !api.active()) return false;
    close(); view = id; css(); ROOMS[id].open(pane, Object.assign({ home }, api)); return true;
  }
  // 自動檢查時先把教室都載進來（平常按了才下載）
  if (/[?&]selftest=1/.test(location.search) && document.readyState === 'loading') CARDS.forEach(k => k.files.forEach(f => { if (loaded[f]) return; loaded[f] = 1; document.write('<scr' + 'ipt src="./' + f + '"></scr' + 'ipt>'); }));
  window.PuppyArt = {
    mount(el, a) { pane = el; api = a; },
    show() { if (view === 'home') home(); else if (ROOMS[view].show) ROOMS[view].show(); else ROOMS[view].open(pane, Object.assign({ home }, api)); },
    hide() { if (view !== 'home' && ROOMS[view] && ROOMS[view].hide) ROOMS[view].hide(); },
    home, open, view: () => view, CARDS
  };
})();
