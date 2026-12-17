// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》圖示補救（v3.64.1）
// 學校有些 Windows 的圖示字型太舊，新圖示（🧢🧩🧮…）會變成空白方框。
// 這裡先試畫幾個新圖示：畫不出彩色的，才下載自己帶的圖示字型 emoji.woff2（Google Noto Color Emoji，SIL OFL 1.1，只收網站用到的圖示）。
// 系統已經有的圖示、中文和數字都照舊；圖示正常的裝置什麼都不會下載。
(function () {
  'use strict';
  const TRY = ['🦌', '🧢', '🥳', '🧩', '🪄', '🫧'];
  const SYS = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  function coloured(ch, fam) {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '24px ' + fam; x.textBaseline = 'top'; x.fillStyle = '#000'; x.fillText(ch, 2, 4);
    const d = x.getImageData(0, 0, 32, 32).data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 60 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 24) return true;
    return false;
  }
  function missing() {
    try { return coloured('🐶', SYS) && TRY.some(ch => !coloured(ch, SYS)); } catch (e) { return false; }
  }
  window.PuppyEmoji = { missing, coloured, on: false, ready: Promise.resolve(false) };
  if (!missing()) return;
  const st = document.createElement('style');
  st.textContent = `@font-face{font-family:"PuppyEmoji";src:url("./emoji.woff2") format("woff2") tech(color-COLRv1);font-display:swap}
body{font-family:"Microsoft JhengHei UI","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif,"Segoe UI Emoji","PuppyEmoji"!important}`;
  document.head.appendChild(st);
  window.PuppyEmoji.on = true;
  if (document.fonts && document.fonts.load) window.PuppyEmoji.ready = document.fonts.load('24px "PuppyEmoji"', '🧢').then(f => f.length > 0).catch(() => false);
})();
