# 英語單字闖關：字庫來源與授權

《汪汪小精靈》學習伙伴版的英語單字闖關（study_data/vocab_ceec.json）由下列開放原始碼資料整理而成。
三份資料都是 MIT 授權，可以免費使用、修改與散布，條件是保留下面的著作權聲明與授權條款。

| 內容 | 來源 | 授權 |
|---|---|---|
| 單字清單與 Level 1～6 分級（大學入學考試中心「高中英文參考詞彙表」111 學年度起適用，共 6004 筆；其中 3 筆在原始資料裡兩個字黏在一起，拆開後共 6007 字） | [fuuhakugetsurei/vocab-learning-system](https://github.com/fuuhakugetsurei/vocab-learning-system) 的 `src/data/ceec-vocab.json` | MIT，Copyright (c) 2026 fuuhakugetsurei |
| 中文釋義與音標（取前 1～3 個意思，依官方詞性排序，再用 OpenCC 轉成台灣用語） | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)（經 fuuhakugetsurei 轉成繁體的 `local-dict.json`） | MIT，Copyright (c) 2025 Linwei |
| Level 3～5 約 2000 字的例句與翻譯（例句填空題） | [Clydinite/GSAT-7000-Anki](https://github.com/Clydinite/GSAT-7000-Anki) 的 `data/raw/level*.tsv` | MIT，Copyright (c) 2026 Clydinite |
| 同一級裡的出題順序（常用字先學） | [wordfreq](https://github.com/rspeer/wordfreq) 的英文字頻（只用來排序，沒有收錄它的資料） | — |

另外 72 個常用字（can、will、lot…）的中文釋義由 Claude 手動修正；30 個字典裡查不到或原始資料合併錯誤的字（accomplish、download、online…）由 Claude 補上釋義。

英檢對照僅供參考：Level 1～2 約等於全民英檢初級，Level 3～4 約中級，Level 5～6 約中高級（不是 LTTC 官方字表）。

---

## MIT License（三份資料相同的授權條款）

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## 網頁版用到的程式庫

| 檔案 | 用途 | 來源 | 授權 |
|---|---|---|---|
| `qrcode.js` | 產生 QR Code（家長蓋章、打字測驗成績） | [kazuhikoarase/qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | MIT，Copyright (c) 2009 Kazuhiko Arase |
| `jsqr.js` 1.4.0 | 教師頁用相機讀 QR Code（全部在老師自己的裝置上處理，不上傳） | [cozmo/jsQR](https://github.com/cozmo/jsQR) | Apache License 2.0，全文見 `jsqr_LICENSE.txt` |
| `zxing_reader.js`、`zxing_reader.wasm`（zxing-wasm 3.1.7） | 教師頁用相機一次認出多個 QR Code（在老師自己的裝置上處理，不上傳） | [Sec-ant/zxing-wasm](https://github.com/Sec-ant/zxing-wasm)，引擎為 [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) | MIT（zxing-wasm）、Apache License 2.0（zxing-cpp），見 `zxing_LICENSE.txt` |

注音鍵位採用標準大千式排列（微軟注音預設），練習題目由程式隨機產生，沒有使用外部字表。

中文打字的題目（`zh_texts.js`：詞語、短句、短文）全部是 Claude 為本專案新寫的原創文字，沒有取自任何書籍或網站。

網頁最下方的「瀏覽人次」使用 [Abacus](https://github.com/JasonLovesDoggo/abacus) 免費計數服務（`counter.js`）：只送出計數請求，不送 cookie 和來源網址；同一台裝置一天算一次。

---

# 夾娃娃機（v3.61.0）用的程式庫

| 檔案 | 來源 | 授權 |
|---|---|---|
| three.min.js（r128，畫 3D） | [three.js](https://github.com/mrdoob/three.js) | MIT，Copyright © 2010-2021 three.js authors |
| cannon.min.js（0.6.2，盒子碰撞） | [cannon.js](https://github.com/schteppe/cannon.js) | MIT，Copyright (c) 2015 cannon.js Authors |

---

## 圖示字型 emoji.woff2

取自 Google [Noto Color Emoji](https://github.com/googlefonts/noto-emoji)（Copyright 2021 Google Inc.，SIL Open Font License 1.1，http://scripts.sil.org/OFL ），只留下本網站用到的圖示（v3.95.0 用 v2.051 重新產生，補上新圖示，共 584 個）。
只有系統缺新圖示的電腦才會下載。字型本身沿用 SIL OFL 1.1 授權。

## 注音打字小教室的字詞資料（v3.69.0）
- `zhuyin_data.js` 的候選字順序、詞的注音，參考 **新酷音詞庫 libchewing-data**（https://github.com/chewing/libchewing-data），授權 LGPL-2.1-or-later，Copyright (c) libchewing Core Team。只取一、二年級常用字詞用到的部分，產生的程式在 `tools/make_zhuyin_data.py`。

## 注音符號的真人發音（v3.97.0）
單獨注音符號的聲音，直接播放教育部《國字標準字體筆順學習網》（https://stroke-order.learningweb.moe.edu.tw/ ）的女聲。
只在播放時連到教育部網站，沒有下載存放在本網站，也沒有修改。版權屬教育部。

---

# Scratch 積木教室：使用的開放原始碼程式

| 內容 | 來源 | 授權 |
|---|---|---|
| 拖拉積木（blockly.min.js、blockly_zh.js，13.5.1 版，沒有修改） | [Blockly](https://github.com/RaspberryPiFoundation/blockly) | Apache License 2.0（https://www.apache.org/licenses/LICENSE-2.0） |
| 打開 .sb3 作品檔（jszip.min.js，3.10.2 版，沒有修改） | [JSZip](https://github.com/Stuk/jszip) | MIT（或 GPLv3，這裡採用 MIT），Copyright (c) 2009-2016 Stuart Knightley |

積木上的文字對照 Scratch 的繁體中文用語。Scratch 是 Scratch 基金會的作品，這個網站不是 Scratch 官方網站，也沒有使用 Scratch 官方的角色圖。

---

# 拼圖樂園：圖片、地圖和聲音的來源（v3.132.0）

| 內容 | 來源 | 授權 |
|---|---|---|
| 台灣縣市、臺中市各區的界線（jigsaw_maps.js，簡化過） | [taiwan-atlas](https://github.com/dkaoster/taiwan-atlas)，原始資料是內政部國土測繪中心的開放資料 | MIT／政府資料開放授權條款 |
| 七大洲的形狀（jigsaw_maps.js，合併、簡化過） | [Natural Earth](https://www.naturalearthdata.com/) | 公有領域 |
| 大部分動物和部分樂器的圖（jigsaw 資料夾的 a_、i_ 圖片，有些改過顏色或補畫身體） | Google [Noto Emoji](https://github.com/googlefonts/noto-emoji) | Apache License 2.0 |
| 背景、臺灣藍鵲、帝雉、黑面琵鷺、鮭魚、穿山甲和其他樂器的圖 | 自己用程式畫的 | — |
| 14 種樂器的聲音（s_ 開頭的 mp3，剪短過） | [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) 的 FluidR3_GM | CC BY 3.0（https://creativecommons.org/licenses/by/3.0/ ） |
| 二胡、古箏的聲音 | 自己用程式合成的（不是真的錄音） | — |

拼完播放的曲子都是傳統或公有領域的曲調。產生這些檔案的程式在 `tools/make_jigsaw_maps.py`、`make_jigsaw_pics.js`、`make_jigsaw_sound.py`。

---

# 聲光探險館的聲音來源（v3.163.0）

`snd` 資料夾的 30 段錄音全部是 **CC0（公眾領域，不用標示也可以使用）**，這裡還是寫出來謝謝作者。都剪短過、調過音量，沒有做別的改變。
樂器來自 [VCSL](https://github.com/sgossner/VCSL)；環境聲音經由 [ESC-50](https://github.com/karolpiczak/ESC-50) 取得，只挑裡面標 CC0 的片段。

- drum.mp3：Versilian Community Sample Library（VCSL），CC0
- drum_s.mp3：Versilian Community Sample Library（VCSL），CC0
- string.mp3：Versilian Community Sample Library（VCSL），CC0
- string_s.mp3：Versilian Community Sample Library（VCSL），CC0
- tri.mp3：Versilian Community Sample Library（VCSL），CC0
- gong.mp3：Versilian Community Sample Library（VCSL），CC0
- glass.mp3：Versilian Community Sample Library（VCSL），CC0
- bell.mp3：Versilian Community Sample Library（VCSL），CC0
- chime.mp3：Versilian Community Sample Library（VCSL），CC0
- clap.mp3：Versilian Community Sample Library（VCSL），CC0
- whistle.mp3：Versilian Community Sample Library（VCSL），CC0
- door.mp3：freesound「Knock」，作者 TeamKill3r（http://www.freesound.org/people/TeamKill3r/sounds/180147/），CC0
- table.mp3：freesound「door knock.wav」，作者 semccab（http://www.freesound.org/people/semccab/sounds/154378/），CC0
- dog.mp3：freesound「one bark of a poodle dog」，作者 fabiopx（http://www.freesound.org/people/fabiopx/sounds/170015/），CC0
- rooster.mp3：freesound「Rooster - Crow 2 - 96kHz.wav」，作者 JarredGibb（http://www.freesound.org/people/JarredGibb/sounds/233160/），CC0
- cat.mp3：freesound「Cat meow」，作者 philsapphire（http://www.freesound.org/people/philsapphire/sounds/256452/），CC0
- cricket.mp3：freesound「crickets.wav」，作者 Sclolex（http://www.freesound.org/people/Sclolex/sounds/210540/），CC0
- bird.mp3：freesound「bird chirps.wav」，作者 keweldog（http://www.freesound.org/people/keweldog/sounds/181132/），CC0
- thunder.mp3：freesound「Lightening.wav」，作者 chrscrwfrd18（http://www.freesound.org/people/chrscrwfrd18/sounds/156999/），CC0
- firework.mp3：freesound「Fireworks - explode and fizz.wav」，作者 soundmary（http://www.freesound.org/people/soundmary/sounds/117615/），CC0
- police.mp3：freesound「police.wav」，作者 guitarguy1985（http://www.freesound.org/people/guitarguy1985/sounds/70936/），CC0
- horn.mp3：freesound「car horn 1 - 11.4.11.wav」，作者 toiletrolltube（http://www.freesound.org/people/toiletrolltube/sounds/179863/），CC0
- clock.mp3：freesound「old alarm clock ringing」，作者 tuberatanka（http://www.freesound.org/people/tuberatanka/sounds/102435/），CC0
- tick.mp3：freesound「clock_tick_close.wav」，作者 life_interconnected（http://www.freesound.org/people/life_interconnected/sounds/62849/），CC0
- baby.mp3：freesound「crying baby merged.wav」，作者 bonehead（http://www.freesound.org/people/bonehead/sounds/66637/），CC0
- laugh.mp3：freesound「Young girl laughing uncontrollably.mp3」，作者 caculo（http://www.freesound.org/people/caculo/sounds/164243/），CC0
- rain.mp3：freesound「rain.wav」，作者 schafferdavid（http://www.freesound.org/people/schafferdavid/sounds/198321/），CC0
- drop.mp3：freesound「Water Drop」，作者 willstepp（http://www.freesound.org/people/willstepp/sounds/188293/），CC0
- wash.mp3：freesound「Washing Machine.wav」，作者 RutgerMuller（http://www.freesound.org/people/RutgerMuller/sounds/51173/），CC0
- motor.mp3：freesound「Motorbike Idling.wav」，作者 lmbubec（http://www.freesound.org/people/lmbubec/sounds/119455/），CC0

橡皮筋、直尺、人的聲音（啊、喂）、救護車、火災警報器、倒車聲、蟬、上課鐘聲是用程式算出來的（lab_sl_audio.js），不是錄音。分貝的參考值來自美國疾病管制與預防中心（CDC）的聽力保護資料。
