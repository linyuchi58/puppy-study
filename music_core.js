// 《汪汪小精靈 學習小伙伴》🎼 音樂核心（v3.174.0）：歌譜格式、反覆記號怎麼走、音色合成、播放、和 PuppySprite 編曲檔互通
// 音樂創作（music.js）和打擊樂教室共用。畫面不在這裡。
// 音色照 PuppySprite 的泛音公式（老師自己的程式），改成瀏覽器直接算出聲音，不用下載任何音檔。
// 譜號、休止符、強弱記號這些圖形取自 Bravura 音樂字型（Copyright © 2019 Steinberg Media Technologies GmbH，SIL OFL 1.1，見 licenses/Bravura-OFL.txt）的外框，由 VexFlow（MIT）的資料轉成 SVG。
//
// 歌譜 score：{ title, inst, bpm, mpr（每列幾小節，0＝自動）, ts:'4/4', ks:'C', clef:'T'高音｜'B'低音｜'G'大譜表, label, parts:[[小節…],[小節…]], marks:[{…}] }
//   小節＝音符陣列：{ k:'w|h|q|e|s', d:附點, r:休止符, p:音高（E4＝0，往上一個線或間 +1）, a:臨時記號（1 升、-1 降、0 還原、null 沒有）, t:三連音第幾個（1～3）, f:記號字串, y:力度, l:歌詞 }
// 文字寫法（存檔、範例歌用）：小節用 | 隔開、大譜表兩行用 // 隔開。一個音＝[^升 _降 =還原]字母[' 高八度 , 低八度][長度 1 2 4 8 16，四分音符可以不寫][.附點][t 三連音][{記號 :力度 =歌詞}]
//   記號：s 斷奏、a 重音、t 持續音、f 延長、b 換氣、( 連到下一個音、< 漸強、> 漸弱。小節開頭 <rs,re,e1,e2,fi,dc,ds,sg,tc,cd> 是反覆記號。
(function () {
  'use strict';
  const GL = {
    sg: [570, 'M140 -690C146 -690 153 -688 156 -676L158 -669C166 -641 181 -580 234 -580C276 -580 306 -605 306 -649C306 -665 302 -681 297 -698C281 -745 212 -763 158 -763C86 -763 4 -674 4 -571C4 -546 9 -521 21 -495C54 -419 204 -327 212 -323C217 -321 219 -320 219 -315C219 -311 217 -306 212 -299C205 -284 56 -16 56 -16C54 -12 53 -6 53 -2C53 14 66 28 82 28C92 28 103 22 108 12C108 12 269 -278 271 -284C271 -283 280 -289 284 -289C300 -286 507 -225 507 -127C507 -86 482 -59 447 -54L444 -53C422 -53 405 -68 405 -99L405 -111C405 -150 379 -179 349 -179C346 -179 341 -179 337 -177C299 -168 264 -151 264 -110C264 -47 328 9 389 9C402 9 417 6 432 1C516 -27 570 -94 570 -181C570 -190 570 -200 568 -210C553 -325 389 -417 377 -423C364 -431 359 -434 359 -440C359 -441 360 -444 361 -446C366 -454 527 -743 527 -743C530 -749 531 -752 531 -758C531 -775 518 -787 502 -787C492 -787 481 -782 476 -773C476 -773 311 -475 305 -466C302 -460 300 -457 295 -457C292 -457 289 -458 285 -460C276 -464 120 -523 92 -570C86 -582 78 -603 78 -625C78 -653 90 -683 134 -690zM431 -483C431 -451 457 -424 490 -424C523 -424 549 -451 549 -483C549 -516 523 -542 490 -542C457 -542 431 -516 431 -483zM145 -274C145 -306 120 -333 86 -333C54 -333 27 -306 27 -274C27 -240 54 -215 86 -215C120 -215 145 -240 145 -274z'],
    cd: [990, 'M971 -415L848 -415C838 -610 693 -766 525 -780L525 -914C525 -927 513 -931 500 -931C486 -931 475 -927 475 -914L475 -780C307 -766 163 -611 151 -415L14 -415C0 -415 -4 -403 -4 -390C-4 -377 0 -365 14 -365L151 -365C163 -171 307 -14 475 0L475 145C475 160 486 164 500 164C513 164 525 160 525 145L525 0C693 -14 838 -171 848 -365L971 -365C986 -365 990 -377 990 -390C990 -403 986 -415 971 -415zM677 -415L525 -415L525 -721C670 -709 677 -582 677 -415zM475 -721L475 -415L328 -415C328 -582 328 -709 475 -721zM328 -365L475 -365L475 -50C341 -66 328 -205 328 -365zM525 -50L525 -365L677 -365C674 -207 654 -66 525 -50z'],
    G: [696, 'M390 -431C388 -443 390 -444 396 -450C508 -554 593 -686 593 -845C593 -935 568 -1025 526 -1086C510 -1110 483 -1138 472 -1138C457 -1138 425 -1112 405 -1089C328 -1004 302 -874 302 -766C302 -706 310 -639 318 -596C320 -584 320 -582 308 -571C158 -448 0 -300 0 -90C0 90 123 261 377 261C401 261 428 259 449 255C460 253 462 252 464 264C477 334 492 424 492 473C492 626 389 645 328 645C271 645 245 629 245 615C245 608 254 605 278 597C310 588 347 560 347 500C347 443 311 394 248 394C179 394 137 449 137 513C137 580 177 683 334 683C403 683 538 651 538 475C538 415 519 318 508 253C506 240 507 242 521 235C626 194 696 106 696 -12C696 -144 598 -261 446 -261C419 -261 419 -261 415 -280zM487 -978C521 -978 549 -950 549 -893C549 -778 451 -684 369 -613C362 -606 358 -608 356 -621C351 -648 349 -683 349 -716C349 -878 424 -978 487 -978zM374 -271C377 -252 377 -253 359 -247C268 -216 208 -134 208 -45C208 48 257 114 328 138C336 141 348 144 356 144C364 144 368 139 368 132C368 125 360 122 353 120C309 101 278 56 278 9C278 -51 318 -95 382 -113C398 -117 400 -116 402 -104L454 204C456 216 455 216 440 219C423 222 402 224 382 224C200 224 83 123 83 -21C83 -82 94 -164 179 -261C242 -330 289 -369 338 -408C348 -417 351 -415 353 -405zM446 -107C444 -120 445 -122 457 -121C541 -114 611 -43 611 48C611 113 571 166 513 195C501 201 499 201 497 189z'],
    F: [709, 'M261 -271C81 -271 0 -140 0 -40C0 42 43 114 127 114C193 114 238 68 238 4C238 -62 189 -104 138 -104C110 -104 99 -96 86 -96C73 -96 69 -104 69 -115C69 -156 132 -233 238 -233C347 -233 395 -125 395 38C395 328 252 490 10 627C1 632 -5 638 -5 646C-5 652 -1 658 9 658C14 658 19 657 26 653C281 528 551 344 551 29C551 -151 441 -271 261 -271zM652 -186C620 -186 595 -162 595 -130C595 -97 620 -73 652 -73C684 -73 709 -97 709 -130C709 -162 684 -186 652 -186zM653 73C621 73 597 97 597 130C597 162 621 186 653 186C685 186 709 162 709 130C709 97 685 73 653 73z'],
    P: [396, 'M166 243L166 -243C166 -252 160 -259 151 -259L14 -259C6 -259 0 -252 0 -243L0 243C0 252 6 259 14 259L151 259C160 259 166 252 166 243zM396 -243C396 -252 390 -259 382 -259L245 -259C236 -259 230 -252 230 -243L230 243C230 252 236 259 245 259L382 259C390 259 396 252 396 243z'],
    n2: [441, 'M436 94C436 82 431 80 424 80C415 80 413 84 410 91L410 92C399 118 391 138 369 138C364 138 359 137 351 135C338 130 330 129 320 123C300 115 251 99 208 99C195 99 181 101 170 104C193 68 281 36 304 30C377 10 441 -19 441 -106C441 -216 334 -264 238 -264C165 -264 101 -257 50 -198C32 -176 21 -150 21 -122C21 -108 24 -94 30 -78C45 -45 78 -21 115 -21C179 -21 188 -86 188 -112C188 -174 116 -177 116 -198C118 -212 137 -238 198 -238C290 -238 292 -168 292 -138C292 -43 214 28 139 73C82 110 42 161 24 228L23 231C23 245 35 266 50 266C73 266 85 203 146 203C188 203 203 259 295 259C340 259 420 255 436 94z'],
    n3: [415, 'M221 -257C220 -257 219 -257 217 -257L210 -258C208 -258 207 -258 205 -258C116 -258 27 -199 27 -144C27 -110 47 -64 111 -60L116 -60C162 -60 184 -94 184 -127L184 -136C181 -174 156 -176 150 -179C145 -181 130 -179 130 -193L130 -197C132 -215 164 -223 173 -223C261 -223 269 -168 269 -143L269 -136C269 -59 208 -29 143 -26C132 -25 118 -19 118 -9C118 4 136 4 144 4C264 4 273 85 273 99C273 208 217 221 194 221C190 221 186 220 184 220C176 219 156 219 156 203L156 198C156 175 179 160 179 130C179 86 149 55 104 55C101 55 97 55 94 56C76 59 56 69 43 83C26 99 21 123 21 146C23 227 96 258 198 260L207 260C310 260 415 207 415 116L415 109C414 78 406 59 387 36C380 28 372 21 362 14L340 2L306 -7C301 -9 297 -9 295 -12C294 -14 294 -16 294 -17C294 -22 295 -26 299 -27C310 -30 321 -31 330 -36C372 -56 394 -83 394 -130C394 -226 264 -254 221 -257z'],
    n4: [467, 'M375 77L375 -145C375 -153 374 -163 363 -163C354 -163 348 -161 342 -153L243 -35C240 -29 234 -23 234 -10L234 77L94 77C177 6 343 -229 346 -242L347 -245C347 -254 340 -260 332 -260C323 -260 280 -258 261 -258C243 -258 196 -260 188 -260C179 -260 164 -257 164 -240C164 -112 62 32 31 76L25 84C25 84 25 85 25 85L24 86C22 91 21 95 21 99C21 109 29 116 42 116L234 116L234 181C234 210 212 217 193 217C176 217 169 227 169 238C169 248 173 259 189 259L410 259C420 259 431 252 431 238C431 223 418 217 408 217C397 217 375 210 375 177L375 116L451 116C462 116 467 109 467 96C467 84 462 77 451 77z'],
    n6: [429, 'M316 -86C360 -86 399 -120 399 -165C399 -169 399 -172 398 -176C388 -243 307 -260 251 -260C172 -259 99 -221 61 -150C38 -107 21 -52 21 -3L21 1C22 49 30 103 53 144C95 221 146 258 233 258C280 258 332 251 369 221C405 192 429 145 429 99C429 17 353 -52 273 -52C240 -52 205 -40 179 -16C176 -14 174 -14 172 -14C166 -14 163 -22 163 -38C166 -230 227 -235 249 -235C269 -235 283 -230 283 -220C283 -205 264 -193 257 -181C252 -171 250 -161 250 -150C250 -135 255 -120 266 -108C273 -94 302 -86 316 -86zM230 -2C264 -2 292 50 292 114C292 179 264 230 230 230C197 230 170 179 170 114C170 50 197 -2 230 -2z'],
    n8: [431, 'M346 -37C384 -61 408 -95 408 -147C408 -253 256 -269 228 -269C108 -269 26 -214 26 -127C26 -55 66 -17 116 12C62 37 21 71 21 137C21 227 114 269 217 269C320 269 431 224 431 84C431 22 395 -12 346 -37zM292 -61C210 -90 121 -108 121 -173C121 -217 181 -238 226 -238C259 -238 347 -222 347 -149C347 -108 327 -81 292 -61zM212 234C143 234 80 199 80 132C80 90 116 52 162 35C238 68 314 89 314 158C314 199 282 234 212 234z'],
    hw: [438, 'M224 -130C86 -130 0 -73 0 -2C0 68 59 130 214 130C384 130 438 71 438 -2C438 -76 320 -130 224 -130zM115 -66C127 -102 165 -107 197 -107C269 -107 325 -30 325 32C325 64 312 94 278 102C268 104 256 106 246 106C208 106 170 81 148 52C127 28 112 -7 112 -40C112 -49 113 -57 115 -66z'],
    hh: [306, 'M101 130C271 130 306 -9 306 -43C306 -96 264 -130 203 -130C49 -130 0 -10 0 43C0 99 43 130 101 130zM78 90C56 90 43 78 36 66C33 60 30 53 30 45C30 -5 181 -87 229 -87C249 -87 260 -78 268 -66C271 -59 274 -53 274 -45C274 -1 127 90 78 90z'],
    hq: [306, 'M101 130C193 130 306 45 306 -43C306 -96 264 -130 205 -130C91 -130 0 -45 0 43C0 97 45 130 101 130z'],
    f8u: [274, 'M247 819C247 819 274 721 274 639C274 510 220 388 155 284C102 202 58 113 42 14C38 -3 30 -9 19 -9C9 -9 0 -6 0 6L0 254C68 266 167 408 204 495C220 531 229 590 229 651C229 698 222 747 204 793C202 799 201 804 201 809C201 825 212 834 217 839C224 843 242 837 247 819z'],
    f8d: [318, 'M249 -788C264 -744 271 -693 271 -646C271 -585 245 -498 229 -462C191 -375 139 -292 0 -245L0 -1C0 9 9 14 17 14C26 14 40 9 42 -9C59 -107 136 -197 189 -279C254 -382 318 -505 318 -634C318 -716 297 -789 288 -822C285 -834 279 -838 271 -838C256 -838 238 -818 249 -788z'],
    f16u: [289, 'M282 825C286 820 289 761 289 711L289 688C289 645 278 603 259 564C259 561 258 559 258 554C258 553 258 551 259 547C262 541 285 479 285 415C285 402 284 391 282 379C271 308 245 279 170 198C114 138 56 121 38 12C36 0 24 -2 17 -2C12 -2 0 1 0 9L0 410L5 410C69 413 143 415 215 560C238 610 248 660 248 714C248 744 245 775 240 806C238 811 238 813 238 816C238 829 247 843 261 843C269 843 276 839 282 825zM217 476C200 450 182 429 161 405C112 348 64 323 42 238C42 238 42 236 42 235C42 231 48 225 56 225L64 225C127 225 184 283 217 334C236 361 246 393 246 426C246 433 246 440 245 447C243 455 243 466 238 474C236 477 229 480 224 480C221 480 219 479 217 476z'],
    f16d: [295, 'M249 -815C264 -728 264 -634 225 -553C153 -408 69 -405 5 -402L0 -402L0 -1C0 4 7 9 17 9C25 9 36 7 38 -4C63 -164 268 -208 292 -372C294 -382 295 -395 295 -408C295 -472 273 -534 269 -540C269 -542 269 -544 269 -547C269 -552 269 -554 269 -557C307 -634 308 -736 292 -819C286 -843 279 -842 266 -842C254 -841 246 -832 249 -815zM234 -473C240 -473 247 -469 248 -466C253 -458 253 -448 255 -440C256 -432 256 -425 256 -419C256 -384 247 -354 228 -327C194 -276 127 -217 64 -217L56 -217C48 -217 42 -223 42 -228C42 -229 42 -230 42 -231C64 -316 122 -340 171 -397C193 -421 210 -441 227 -469C229 -472 231 -473 234 -473z'],
    fl: [234, 'M12 176C16 181 19 181 22 181C25 181 28 179 28 179C59 162 84 134 110 116C202 52 234 -12 234 -59C234 -118 189 -156 141 -158C123 -158 99 -150 84 -141C78 -136 66 -127 61 -127C59 -127 58 -127 56 -127C49 -130 45 -138 45 -145C45 -168 52 -417 52 -438C52 -449 42 -455 32 -455C17 -455 1 -445 0 -426C0 -426 4 166 12 176zM49 84C49 84 45 22 45 -19C45 -36 47 -49 48 -53C55 -73 96 -104 120 -104C150 -104 163 -69 163 -43C163 12 115 68 71 96C66 99 63 99 60 99C51 99 49 89 49 84z'],
    na: [174, 'M146 -188C144 -188 143 -186 142 -186C142 -186 76 -163 49 -163C42 -163 38 -164 38 -168L38 -341C38 -348 32 -354 26 -354L12 -354C5 -354 0 -348 0 -341L0 193C0 199 3 202 9 202L12 201C12 201 14 201 16 200C30 194 88 169 118 169C129 169 136 172 136 181L136 335C136 342 141 347 148 347L162 347C168 347 174 342 174 335L174 -186C174 -191 170 -194 166 -194C165 -194 163 -194 162 -193zM38 -40C38 -55 102 -82 127 -82C132 -82 136 -81 136 -77L136 30C136 49 77 73 51 73C43 73 38 71 38 66z'],
    sh: [258, 'M246 -122C253 -125 258 -134 258 -140L258 -214C258 -219 255 -222 251 -222C249 -222 248 -222 246 -221C246 -221 225 -212 220 -212C212 -212 205 -217 205 -225L205 -351C205 -358 199 -363 191 -363C181 -363 174 -358 174 -351L174 -217C173 -207 170 -193 161 -186C148 -179 113 -165 95 -161C86 -161 83 -173 83 -181L83 -306C83 -312 76 -318 68 -318C58 -318 52 -312 52 -306L52 -166C52 -151 45 -141 40 -138C33 -135 12 -127 12 -127C5 -125 0 -116 0 -110L0 -36C0 -30 3 -27 9 -27L12 -28C12 -28 28 -35 36 -38L37 -40C45 -40 52 -29 52 -21L52 82C52 94 47 103 40 106C35 108 12 117 12 117C5 120 0 127 0 134L0 207C0 214 3 217 9 217L12 216C12 216 27 210 36 207C37 205 38 205 40 205C47 205 52 217 52 222L52 349C52 356 58 361 66 361C76 361 83 356 83 349L83 205C83 192 88 184 94 182L156 156C156 156 158 156 158 156L160 156C169 156 174 168 174 174L174 304C174 310 181 315 188 315C199 315 205 310 205 304L205 156C205 148 210 136 217 132C224 130 246 121 246 121C253 118 258 110 258 104L258 30C258 25 255 22 251 22C249 22 248 22 246 23L219 33C212 33 205 27 205 14L205 -82C205 -89 210 -109 219 -112zM174 47C168 68 120 88 95 88C89 88 84 86 83 83C81 78 80 56 80 31C80 -1 81 -37 83 -45C85 -63 132 -85 158 -85C166 -85 172 -83 174 -78C176 -73 179 -48 179 -19C179 9 176 37 174 47z'],
    ac: [351, 'M338 -109C351 -112 351 -120 351 -127C351 -136 351 -142 338 -146L27 -252C23 -253 19 -254 17 -254C9 -254 5 -248 2 -240C1 -235 0 -233 0 -229C0 -224 3 -219 14 -215C14 -215 238 -139 249 -135C254 -134 256 -130 256 -127C256 -125 254 -122 248 -120C236 -117 14 -42 14 -42C3 -36 0 -31 0 -26C0 -23 1 -19 2 -17C5 -9 9 -1 17 -1C17 -1 19 -1 21 -2z'],
    te: [351, 'M325 0C349 0 351 -12 351 -25C351 -38 351 -50 325 -50L24 -50C-1 -50 -1 -38 -1 -25C-1 -12 -1 0 24 0z'],
    st: [87, 'M87 -43C87 -68 68 -87 43 -87C19 -87 0 -68 0 -43C0 -19 19 0 43 0C68 0 87 -19 87 -43z'],
    fe: [627, 'M313 -229C534 -229 579 -66 589 -26C590 -23 590 -19 591 -19C598 -4 603 3 613 3C622 3 627 -1 627 -12C627 -14 627 -17 626 -22C562 -339 346 -341 315 -341C282 -341 68 -339 4 -22C3 -17 3 -14 3 -10C3 0 9 3 17 3C26 3 31 -4 37 -19C38 -19 40 -24 40 -28C53 -71 99 -229 313 -229zM372 -54C372 -84 346 -110 314 -110C284 -110 258 -84 258 -54C258 -23 284 3 314 3C346 3 372 -23 372 -54z'],
    br: [158, 'M75 -260C30 -260 1 -231 1 -195C1 -160 25 -137 59 -137C85 -137 88 -115 88 -115C89 -111 90 -108 90 -104C90 -89 83 -76 73 -63C56 -40 29 -25 27 -23C23 -21 19 -19 19 -12L19 -12C21 -4 24 -2 27 -2C61 -2 114 -48 130 -73C151 -106 158 -142 158 -172L158 -179C158 -228 122 -260 75 -260z'],
    rw: [292, 'M292 113L292 17C292 2 280 -9 266 -9L27 -9C12 -9 0 2 0 17L0 113C0 127 12 140 27 140L266 140C280 140 292 127 292 113z'],
    rh: [292, 'M292 -25L292 -120C292 -136 280 -147 266 -147L27 -147C12 -147 0 -136 0 -120L0 -25C0 -10 12 2 27 2L266 2C280 2 292 -10 292 -25z'],
    rq: [280, 'M81 40C97 60 112 80 125 102C127 106 132 114 132 116C132 117 132 120 130 120C129 125 125 125 120 125C115 125 107 123 103 122C102 122 99 122 99 122L90 120C36 120 1 168 1 219C1 271 45 321 121 379C130 386 140 389 148 389C156 389 163 387 164 382C165 379 166 377 166 375C166 366 158 358 149 351C136 351 125 323 122 313C120 305 118 295 118 286C118 243 140 210 184 210C214 210 248 222 266 228L266 229C271 230 273 230 275 230C278 230 280 229 280 226C280 214 253 179 242 167C202 120 170 81 170 23C170 22 170 21 170 19L171 12C171 12 171 10 171 9C175 -51 212 -101 240 -143C243 -148 243 -153 243 -158C243 -169 240 -179 240 -179C240 -179 86 -361 68 -379C63 -384 56 -387 50 -387C40 -387 29 -379 29 -365C29 -360 30 -354 33 -348C37 -337 96 -284 96 -210C96 -171 81 -127 35 -78C24 -68 19 -56 19 -48C19 -33 30 -23 30 -23z'],
    r8: [256, 'M139 -111C139 -149 108 -181 69 -181C31 -181 0 -149 0 -111C0 -89 12 -71 28 -58C45 -47 64 -40 84 -40C99 -40 113 -43 125 -48C139 -52 148 -56 162 -63C164 -64 166 -64 167 -64C171 -64 172 -60 172 -55C172 -52 172 -48 171 -43C168 -28 94 179 75 247C75 259 99 260 104 260C116 260 130 258 141 250C144 248 246 -116 246 -116C250 -135 255 -151 256 -156C256 -167 246 -172 243 -173C242 -173 238 -173 233 -169C225 -163 173 -101 139 -101z'],
    r16: [332, 'M216 -115C216 -155 184 -186 145 -186C107 -186 75 -155 75 -115C75 -73 118 -45 158 -45C186 -45 215 -54 238 -68C242 -68 243 -69 246 -69C249 -69 251 -68 251 -62C251 -45 198 109 191 125C182 144 155 156 140 156C141 153 141 149 141 146C141 107 109 76 71 76C31 76 0 107 0 146C0 189 43 217 83 217C110 217 137 207 161 195C163 195 165 197 165 201L164 202C164 203 164 203 164 203L66 497C66 497 66 498 66 498L64 499C64 508 73 518 96 518C127 518 132 506 136 495L256 99C283 12 302 -58 302 -58C302 -58 328 -149 330 -163C330 -165 332 -166 332 -167C332 -173 323 -177 321 -179C316 -179 313 -176 310 -174C302 -168 251 -106 216 -104z'],
    dp: [379, 'M284 -284C252 -284 229 -274 210 -257C196 -245 193 -236 189 -236C184 -236 186 -243 177 -261C170 -274 155 -283 127 -283C66 -283 33 -240 1 -181C-4 -171 -6 -166 -6 -161C-6 -153 -1 -149 5 -149C12 -149 17 -156 22 -165C52 -217 73 -243 91 -243C99 -243 103 -238 103 -231C103 -223 99 -212 96 -205L-31 111C-35 120 -36 121 -47 121L-78 121C-88 121 -92 125 -92 135C-92 143 -88 147 -80 147L120 147C130 147 134 143 134 134C134 125 130 121 121 121L80 121C73 121 71 121 71 118C71 117 71 114 73 111L120 -5C121 -10 123 -17 129 -17C134 -17 137 -7 153 1C168 9 181 10 199 10C299 10 379 -94 379 -192C379 -252 342 -284 284 -284zM256 -246C274 -246 280 -230 280 -207C280 -156 225 -25 175 -25C158 -25 149 -36 149 -58C149 -80 158 -101 169 -130L190 -181C204 -216 231 -246 256 -246z'],
    dm: [462, 'M380 -284C351 -284 327 -269 310 -252C300 -242 299 -238 294 -238C289 -238 292 -246 286 -259C280 -273 266 -284 240 -284C210 -284 186 -269 170 -252C160 -242 158 -238 155 -238C149 -238 153 -245 146 -259C140 -273 125 -283 106 -283C51 -283 19 -238 -14 -181C-19 -171 -21 -166 -21 -161C-21 -153 -16 -149 -9 -149C-2 -149 1 -155 6 -163C37 -216 58 -243 77 -243C85 -243 88 -238 88 -231C88 -223 85 -212 82 -205L6 -17C4 -12 3 -9 3 -6C3 -2 6 0 14 0L66 0C75 0 78 -2 82 -12L149 -181C162 -210 184 -233 207 -233C219 -233 222 -226 222 -217C222 -205 217 -194 212 -179C212 -179 210 -179 146 -17C144 -12 143 -9 143 -6C143 -2 146 0 155 0L205 0C215 0 217 -2 222 -12L289 -181C302 -210 323 -233 346 -233C359 -233 362 -226 362 -217C362 -181 297 -75 297 -31C297 -4 314 10 344 10C384 10 420 -19 453 -73C459 -84 462 -90 462 -95C462 -102 458 -104 453 -104C446 -104 443 -99 438 -91C418 -60 398 -35 384 -35C379 -35 377 -38 377 -45C377 -81 436 -171 436 -228C436 -254 423 -284 380 -284z'],
    df: [377, 'M17 -274C5 -274 0 -269 0 -257C0 -247 5 -242 16 -242L76 -242C82 -242 84 -242 84 -238C84 -235 83 -233 82 -227L17 0C-12 102 -31 135 -73 135C-86 135 -91 130 -91 125C-91 117 -82 122 -66 112C-54 104 -45 90 -45 73C-45 47 -64 31 -92 31C-123 31 -146 56 -146 88C-146 134 -112 158 -68 158C10 158 59 104 116 -12C146 -76 169 -140 194 -228L195 -229C195 -233 203 -242 208 -242L276 -242C287 -242 292 -247 292 -258C292 -269 287 -274 276 -274L215 -274C207 -274 204 -274 204 -279C204 -282 205 -285 207 -292C227 -382 250 -436 302 -436C310 -436 318 -434 318 -428C318 -422 313 -423 302 -418C288 -412 280 -397 280 -379C280 -349 301 -335 327 -335C354 -335 377 -353 377 -391C377 -429 354 -460 288 -460C188 -460 132 -389 97 -289C92 -274 91 -274 77 -274z']
  };
  const BEAT = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
  const LEN = { 1: 'w', 2: 'h', 4: 'q', 8: 'e', 16: 's' }, NLEN = { w: 1, h: 2, q: 4, e: 8, s: 16 };
  const TS = { '4/4': 4, '3/4': 3, '2/4': 2, '6/8': 3, '3/8': 1.5, '2/2': 4 };
  const KS = {   // n：幾個升（正）降（負）；map：哪幾個音要升降（0＝Do …6＝Si）；pos：高音譜號裡記號畫在第幾個位置（E4＝0）；do：大調的 Do 是第幾個音
    C: { n: 0, map: {}, pos: [], tonic: 0, name: 'C 大調', sub: '沒有升降' },
    G: { n: 1, map: { 3: 1 }, pos: [8], tonic: 4, name: 'G 大調', sub: '1 個升：Fa' },
    D: { n: 2, map: { 3: 1, 0: 1 }, pos: [8, 5], tonic: 1, name: 'D 大調', sub: '2 個升：Fa、Do' },
    F: { n: -1, map: { 6: -1 }, pos: [4], tonic: 3, name: 'F 大調', sub: '1 個降：Si' },
    B: { n: -2, map: { 6: -1, 2: -1 }, pos: [4, 7], tonic: 6, name: '降 B 大調', sub: '2 個降：Si、Mi' }
  };
  const SEMI = [0, 2, 4, 5, 7, 9, 11], LET = 'cdefgab';
  const MARKS = ['rs', 're', 'e1', 'e2', 'fi', 'dc', 'ds', 'sg', 'tc', 'cd'];
  const DYN = { pp: 0.32, p: 0.48, mp: 0.64, mf: 0.8, f: 1, ff: 1.22 }, DYNS = Object.keys(DYN);
  const INST = [['piano', '🎹', '鋼琴'], ['recorder', '🪈', '高音直笛'], ['xylophone', '🎵', '木琴'], ['glockenspiel', '🔔', '鐵琴'], ['violin', '🎻', '小提琴'], ['flute', '🎶', '長笛'], ['guitar', '🎸', '木吉他'], ['trumpet', '🎺', '小號'], ['music_box', '🎁', '音樂盒']];
  const TERMS = [[50, 'Largo', '最緩板'], [70, 'Adagio', '慢板'], [90, 'Andante', '行板'], [108, 'Moderato', '中板'], [116, 'Allegretto', '稍快板'], [136, 'Allegro', '快板'], [176, 'Presto', '急板']];
  const term = b => TERMS[b < 60 ? 0 : b < 76 ? 1 : b < 104 ? 2 : b < 115 ? 3 : b < 126 ? 4 : b < 165 ? 5 : 6];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PMIN = -19, PMAX = 15, MAXBAR = 96;

  const degOf = p => ((p + 2) % 7 + 7) % 7, octOf = p => Math.floor((p + 2) / 7) + 4;
  const midiOf = (p, acc) => 12 * (octOf(p) + 1) + SEMI[degOf(p)] + (acc || 0);
  const beats = (it, cap) => (it.r && it.k === 'w' && !it.d ? cap : it.t ? BEAT[it.k] * 2 / 3 : BEAT[it.k] * (it.d ? 1.5 : 1));
  const sum = (bar, cap) => bar.reduce((s, it) => s + beats(it, cap), 0);
  const capOf = ts => TS[ts] || 4;
  // 一小節裡每個音真正的升降：臨時記號在同一小節、同一個高度都有效
  function accs(bar, ks) {
    const mem = {}, K = (KS[ks] || KS.C).map;
    return bar.map(it => { if (it.r) return 0; if (it.a !== null && it.a !== undefined) mem[it.p] = it.a; return it.p in mem ? mem[it.p] : K[degOf(it.p)] || 0; });
  }

  // ── 文字 ←→ 歌譜 ──
  const TOK = /^([\^_=]?)([a-gr])([',]{0,3})(16|1|2|4|8)?(\.?)(t?)(?:\{([^{}|]*)\})?$/;
  function tok(s) {
    const m = TOK.exec(s); if (!m) return null;
    const it = { k: LEN[m[4] || 4], d: m[5] ? 1 : 0, r: m[2] === 'r' ? 1 : 0, p: 0, a: m[1] ? { '^': 1, _: -1, '=': 0 }[m[1]] : null, t: m[6] ? 1 : 0, f: '', y: '', l: '' };
    if (!it.r) { let o = 0; for (const c of m[3]) o += c === "'" ? 1 : -1; it.p = clamp(LET.indexOf(m[2]) - 2 + o * 7, PMIN, PMAX); } else it.a = null;
    if (m[7]) { const x = m[7], e = x.indexOf('='); if (e >= 0) it.l = x.slice(e + 1).replace(/[<>&"'\s]/g, '').slice(0, 6); const h = e >= 0 ? x.slice(0, e) : x, y = /:(pp|p|mp|mf|ff|f)/.exec(h); if (y) it.y = y[1]; it.f = [...new Set(h.replace(/:(pp|p|mp|mf|ff|f)/, ''))].filter(c => 'satfb(<>'.includes(c)).join(''); }
    return it;
  }
  function trip(bar) { let n = 0; bar.forEach(it => { if (it.t) { it.t = n % 3 + 1; n++; } else n = 0; }); return bar; }
  function parseBar(s, marks) {
    s = s.trim(); const m = /^<([a-z0-9,]*)>/.exec(s), mk = {};
    if (m) { m[1].split(',').forEach(k => { if (MARKS.includes(k)) mk[k] = 1; }); s = s.slice(m[0].length); }
    if (marks) marks.push(mk);
    return trip(s.trim().split(/\s+/).filter(Boolean).map(tok).filter(Boolean));
  }
  function parse(txt) {
    const marks = [], ps = String(txt || '').split('//').slice(0, 2).map((p, i) => p.split('|').slice(0, MAXBAR).map(b => parseBar(b, i ? null : marks)));
    const n = Math.max(...ps.map(p => p.length)); ps.forEach(p => { while (p.length < n) p.push([]); }); while (marks.length < n) marks.push({});
    return { parts: ps, marks };
  }
  function tokOut(it) {
    let s = it.r ? 'r' : ({ 1: '^', '-1': '_', 0: '=' }[it.a] || '');
    if (!it.r) { const o = octOf(it.p) - 4; s += LET[degOf(it.p)] + (o > 0 ? "'".repeat(o) : ','.repeat(-o)); }
    s += (it.k === 'q' ? '' : NLEN[it.k]) + (it.d ? '.' : '') + (it.t ? 't' : '');
    const x = (it.f || '') + (it.y ? ':' + it.y : '') + (it.l ? '=' + it.l : '');
    return s + (x ? `{${x}}` : '');
  }
  const barOut = (b, mk) => { const k = Object.keys(mk || {}).filter(x => mk[x]); return (k.length ? `<${k.join(',')}>` : '') + b.map(tokOut).join(' '); };
  const text = S => S.parts.map((p, i) => p.map((b, j) => barOut(b, i ? null : S.marks[j])).join('|')).join('//');
  const blank = n => ({ title: '我的曲子', inst: 'piano', bpm: 108, mpr: 0, ts: '4/4', ks: 'C', clef: 'T', label: 'solfege', parts: [Array.from({ length: n || 12 }, () => [])], marks: Array.from({ length: n || 12 }, () => ({})) });
  // 存檔用的一行：設定＋歌譜
  const LABELS = ['solfege', 'numbered', 'letter', 'movable', 'none'];
  const pack = S => JSON.stringify([2, S.title, S.inst, S.bpm, S.mpr, S.ts, S.ks, S.clef, S.label, text(S)]);
  function fix(o) {   // 不管資料從哪裡來，都整理成正常的樣子
    const S = blank(1), x = parse(o.x || ''); S.parts = x.parts; S.marks = x.marks;
    S.title = String(o.title || '').replace(/[<>]/g, '').trim().slice(0, 30) || '我的曲子';
    S.inst = INST.some(i => i[0] === o.inst) ? o.inst : 'piano'; S.bpm = clamp(Math.round(+o.bpm) || 108, 40, 200); S.mpr = [2, 3, 4, 5, 6, 8].includes(+o.mpr) ? +o.mpr : 0;
    S.ts = TS[o.ts] ? o.ts : '4/4'; S.ks = KS[o.ks] ? o.ks : 'C'; S.clef = 'TBG'.includes(o.clef) && o.clef ? o.clef : 'T'; S.label = LABELS.includes(o.label) ? o.label : 'solfege';
    const n = S.parts[0].length; if (S.clef === 'G') { if (!S.parts[1]) S.parts[1] = Array.from({ length: n }, () => []); } else S.parts.length = 1;
    const cap = capOf(S.ts); S.parts.forEach(p => p.forEach(b => { while (b.length && sum(b, cap) > cap + 1e-6) b.pop(); if (b.filter(i => i.t).length % 3) for (let i = b.length - 1; i >= 0; i--) if (b[i].t) b.splice(i, 1); }));
    return S;
  }
  function unpack(s) { try { const a = JSON.parse(s); if (!Array.isArray(a) || a[0] !== 2) return null; return fix({ title: a[1], inst: a[2], bpm: a[3], mpr: a[4], ts: a[5], ks: a[6], clef: a[7], label: a[8], x: a[9] }); } catch (e) { return null; } }

  // ── 和電腦版 PuppySprite 的「五線譜編曲檔」互通 ──
  const KIND = { whole_note: ['w'], half_note: ['h'], dotted_half: ['h', 1], quarter_note: ['q'], dotted_quarter: ['q', 1], eighth_note: ['e'], dotted_eighth: ['e', 1], sixteenth_note: ['s'], whole_rest: ['w', 0, 1], half_rest: ['h', 0, 1], quarter_rest: ['q', 0, 1], eighth_rest: ['e', 0, 1] };
  const kindOf = it => Object.keys(KIND).find(n => { const k = KIND[n]; return k[0] === it.k && (k[1] || 0) === (it.d || 0) && (k[2] || 0) === (it.r || 0); });
  function toSprite(S) {
    const used = S.parts[0].reduce((m, b, i) => (b.length ? i + 1 : m), 0), mpr = [4, 5, 6, 8].find(m => m * 5 >= used && m >= (S.mpr || 4)) || [4, 5, 6, 8].find(m => m * 5 >= used) || 8;
    const ks = 'CFG'.includes(S.ks) ? S.ks : 'C', ts = ['4/4', '3/4', '2/4', '6/8'].includes(S.ts) ? S.ts : S.ts === '3/8' ? '3/4' : '4/4', notes = [], lost = new Set(), cap = capOf(S.ts);
    if (used > 40) lost.add('第 40 小節以後'); if (S.ts !== ts) lost.add(S.ts + ' 拍號');
    if (S.clef !== 'T') lost.add(S.clef === 'B' ? '低音譜號（會變成高音譜號的加線）' : '低音譜表');
    S.parts[0].slice(0, 40).forEach((b, i) => {
      const A = accs(b, S.ks), seq = [];
      b.forEach((it, j) => {
        if (it.t) { lost.add('三連音'); if (it.t > 1) return; seq.push([it.r ? 'quarter_rest' : 'quarter_note', it.p, A[j]]); return; }
        if (it.r && it.k === 'w' && cap < 4) { seq.push(...(cap === 2 ? ['half_rest'] : cap === 3 ? ['half_rest', 'quarter_rest'] : ['quarter_rest', 'eighth_rest']).map(k => [k, 4, 0])); return; }
        const k = kindOf(it); if (!k) { if (it.r && it.d) { const a = kindOf({ k: it.k, r: 1, d: 0 }), c = kindOf({ k: { h: 'q', q: 'e' }[it.k], r: 1, d: 0 }); if (a && c) { seq.push([a, 4, 0], [c, 4, 0]); return; } } lost.add('十六分休止符'); return; }
        if (!it.r && A[j] !== ((KS[ks].map)[degOf(it.p)] || 0)) seq.push([['flat', 'natural', 'sharp'][A[j] + 1], it.p, 0]);
        if (it.f || it.y || it.l) lost.add('表情記號和歌詞');
        seq.push([k, it.r ? 4 : it.p, 0]);
      });
      seq.forEach((q, j) => notes.push({ kind: q[0], row: Math.floor(i / mpr), x_ratio: +((i % mpr) / mpr + (j + 0.55) / (seq.length + 0.1) / mpr).toFixed(5), steps_from_e4: q[1] }));
    });
    if (S.marks.some(m => Object.keys(m).some(k => m[k]))) lost.add('反覆記號');
    return { data: { type: 'PuppySprite_MusicScore', version: '2.0', song_title: S.title, instrument: S.inst, tempo_bpm: S.bpm, measures_per_row: mpr, time_sig: ts, key_sig: ks, label_mode: ['solfege', 'numbered', 'letter', 'none'].includes(S.label) ? S.label : 'solfege', notes, puppy_study: pack(S) }, lost: [...lost] };
  }
  function fromSprite(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.notes)) return null;
    if (typeof d.puppy_study === 'string') { const S = unpack(d.puppy_study); if (S) return S; }
    const mpr = clamp(Math.round(+d.measures_per_row) || 5, 2, 8), ts = TS[d.time_sig] ? d.time_sig : '4/4', ks = 'CFG'.includes(d.key_sig) && d.key_sig ? d.key_sig : 'C', cap = capOf(ts), bars = [];
    const N = d.notes.slice(0, 1200).map(n => ({ kind: String(n.kind), row: clamp(Math.round(+n.row) || 0, 0, 11), x: clamp(+n.x_ratio || 0, 0, 0.9999), p: clamp(Math.round(+n.steps_from_e4) || 0, PMIN, PMAX) })).sort((a, b) => a.row - b.row || a.x - b.x);
    let pend = null;
    N.forEach(n => {
      const i = n.row * mpr + Math.floor(n.x * mpr); if (i >= MAXBAR) return; while (bars.length <= i) bars.push([]);
      if (n.kind in { sharp: 1, flat: 1, natural: 1 }) { pend = { sharp: 1, flat: -1, natural: 0 }[n.kind]; return; }
      const one = n.kind === 'beamed_eighth' ? ['e'] : KIND[n.kind]; if (!one) return;
      for (let c = 0; c < (n.kind === 'beamed_eighth' ? 2 : 1); c++) {
        const it = { k: one[0], d: one[1] || 0, r: one[2] || 0, p: n.p, a: null, t: 0, f: '', y: '', l: '' };
        if (sum(bars[i], cap) + beats(it, cap) > cap + 1e-6) continue;
        bars[i].push(it);
        if (!it.r) { const want = pend !== null ? pend : (KS[ks].map[degOf(it.p)] || 0); if (accs(bars[i], ks)[bars[i].length - 1] !== want || (pend !== null && !c)) it.a = want; }   // 電腦版的升降記號只管下一個音，這裡照樣唱得一樣
      }
      pend = null;
    });
    while (bars.length % mpr) bars.push([]); if (!bars.length) bars.push([]);
    const S = fix({ title: d.song_title, inst: d.instrument, bpm: d.tempo_bpm, mpr, ts, ks, clef: 'T', label: d.label_mode, x: '' });
    S.parts = [bars]; S.marks = bars.map(() => ({})); return S;
  }

  // ── 小節演奏順序：反覆、第一第二結尾、D.C.、D.S.、Fine、Coda ──
  function order(S, from, to) {
    const M = S.marks, n = S.parts[0].length, seq = []; let last = -1;
    for (let i = 0; i < n; i++) if (S.parts.some(p => p[i].length)) last = i;
    if (to !== undefined) { for (let i = from; i <= Math.min(to, last); i++) seq.push(i); return seq; }
    let i = from || 0, start = 0, pass = 1, jump = false, guard = 0;
    for (let j = 0; j <= i; j++) if (M[j].rs) start = j;
    while (i <= last && guard++ < 600) {
      const m = M[i];
      if (m.rs && start !== i) { start = i; pass = 1; }
      if (m.e1 && (pass === 2 || jump)) { let j = i + 1; while (j <= last && !M[j - 1].re) j++; i = j; start = j; pass = 1; continue; }
      seq.push(i);
      if (jump && m.fi) break;
      if (jump && m.tc) { const c = M.findIndex(x => x.cd); if (c > i) { i = c; continue; } }
      if (m.re && !jump) { if (pass === 1) { pass = 2; i = start; continue; } pass = 1; start = i + 1; }
      if ((m.dc || m.ds) && !jump) { jump = true; const g = M.findIndex(x => x.sg); i = m.ds && g >= 0 ? g : 0; continue; }
      i++;
    }
    return seq;
  }
  // 變成時間表：每個音什麼時候、多高、多大聲。opt：{ from, to（只播一段）, metro, count（預備拍） }
  function timeline(S, opt) {
    opt = opt || {}; const cap = capOf(S.ts), spb = 60 / S.bpm, seq = order(S, opt.from, opt.to), ev = [], clicks = [], bars = [];
    const six = S.ts === '6/8' || S.ts === '3/8', step = six ? 0.5 : S.ts === '2/2' ? 2 : 1, strong = six ? 1.5 : cap;
    let T = 0; if (opt.metro && seq.length) { for (let b = 0; b < cap - 1e-6; b += step) clicks.push({ t: b * spb, hi: Math.abs(b / strong - Math.round(b / strong)) < 1e-6 }); T = cap * spb; }
    const lead = T, st = S.parts.map(() => ({ amp: DYN.mf, hair: 0, open: null }));
    seq.forEach((bi, si) => {
      const len = Math.max(...S.parts.map(p => sum(p[bi], cap))) || cap, holds = [];
      S.parts.forEach(p => { let b = 0; p[bi].forEach(it => { b += beats(it, cap); if (it.f.includes('f')) holds.push([b, beats(it, cap) * 0.8]); }); });
      const hs = {}; holds.forEach(h => { const k = h[0].toFixed(4); hs[k] = Math.max(hs[k] || 0, h[1]); });
      const at = b => T + spb * (b + Object.keys(hs).reduce((s, k) => s + (+k <= b + 1e-4 ? hs[k] : 0), 0));
      bars.push({ bar: bi, t0: T, t1: at(len) });
      if (opt.metro) for (let b = 0; b < len - 1e-6; b += step) clicks.push({ t: at(b), hi: Math.abs(b / strong - Math.round(b / strong)) < 1e-6 });
      S.parts.forEach((p, pi) => {
        const q = st[pi], A = accs(p[bi], S.ks); let b = 0;
        p[bi].forEach((it, i) => {
          const d = beats(it, cap); if (it.y) { q.amp = DYN[it.y]; q.hair = 0; }
          if (it.f.includes('<')) q.hair = 1; if (it.f.includes('>')) q.hair = -1;
          const t0 = at(b), t1 = at(b + d); b += d;
          if (it.r) { q.open = null; ev.push({ part: pi, bar: bi, i, seq: si, t0, t1, midi: 0, amp: 0 }); if (it.f.includes('f')) q.open = null; return; }
          const midi = midiOf(it.p, A[i]), slur = it.f.includes('(');
          let amp = q.amp * (it.f.includes('a') ? 1.38 : 1); if (q.hair) q.amp = clamp(q.amp * (1 + 0.09 * q.hair * Math.sqrt(d / 0.5)), DYN.pp, DYN.ff);
          const play = it.f.includes('s') ? (t1 - t0) * 0.45 : it.f.includes('b') ? (t1 - t0) * 0.8 : slur || it.f.includes('t') ? t1 - t0 : (t1 - t0) * 0.96;
          if (q.open && q.open.midi === midi) { const o = q.open; o.dur = t0 + play - o.t0; ev.push({ part: pi, bar: bi, i, seq: si, t0, t1, midi: 0, amp: 0, tied: true, p: it.p }); q.open = slur ? o : null; return; }   // 連結線：同一個音接起來，不重新敲
          const e = { part: pi, bar: bi, i, seq: si, t0, t1, dur: play, midi, amp, p: it.p }; ev.push(e); q.open = slur ? e : null;
        });
      });
      T = at(len);
    });
    return { ev, clicks, bars, total: T, lead };
  }

  // ── 音色（照 PuppySprite 的泛音公式） ──
  const SR = 24000, TAU = Math.PI * 2, TB = new Float32Array(4097); for (let i = 0; i <= 4096; i++) TB[i] = Math.sin(i / 4096 * TAU);
  const ex = (t, k) => Math.exp(-t * k);
  // a 起音秒數、tail 尾音、body(t) 音量變化、p：[倍音, 大小, 多快消失]、vib：[速度, 深度, 多久才出現]、g 整體推力、rel 放開後多快停（吹奏、拉弦類會在音尾前就收）
  const V = {
    piano: { a: 0.0045, tail: 0.18, body: t => 0.38 * ex(t, 1.65) + 0.62 * ex(t, 3.8), rel: 14, g: 1.15, p: [[1, 0.95], [1.0006, 0.35], [2, 0.48, 2.8], [3, 0.24, 4.2], [4, 0.12, 6], [5, 0.06, 8.5], [7, 0.08, 45]] },
    recorder: { a: 0.022, tail: 0.05, body: t => 0.88 + 0.12 * ex(t, 2), rel: 45, early: 0.02, g: 1.1, vib: [5.4, 0.0025, 0.12], p: [[1, 1.05], [2, 0.16], [3, 0.36], [5, 0.06]] },
    xylophone: { a: 0.002, tail: 0.12, body: t => 0.75 * ex(t, 7.8) + 0.25 * ex(t, 3.5), rel: 18, g: 1.25, p: [[1, 1.1], [3, 0.45, 14], [6, 0.15, 35]] },
    glockenspiel: { a: 0.0018, tail: 0.3, body: t => 0.65 * ex(t, 2.2) + 0.35 * ex(t, 5), rel: 9, g: 1.15, p: [[1, 0.95], [2, 0.42, 3], [2.76, 0.28, 5.5], [5.4, 0.16, 9]] },
    violin: { a: 0.042, tail: 0.08, body: t => 0.9 + 0.1 * Math.sin(TAU * 5.8 * t), rel: 16, early: 0.025, g: 0.95, vib: [5.8, 0.0038, 0.1], p: [[1, 0.85], [2, 0.5], [3, 0.34], [4, 0.22], [5, 0.14], [6, 0.09]] },
    flute: { a: 0.028, tail: 0.08, body: t => 0.92 + 0.08 * Math.sin(TAU * 5 * t), rel: 16, early: 0.02, g: 1.08, vib: [5.2, 0.0028, 0], p: [[1, 1.05], [2, 0.36], [3, 0.1]] },
    guitar: { a: 0.003, tail: 0.22, body: t => 0.5 * ex(t, 2.4) + 0.5 * ex(t, 5.5), rel: 11, g: 1.12, p: [[1, 0.95], [2, 0.6, 3.5], [3, 0.35, 6], [4, 0.2, 9.5], [5, 0.1, 14]] },
    trumpet: { a: 0.015, tail: 0.06, body: t => 0.85 + 0.15 * ex(t, 3), rel: 18, early: 0.02, g: 0.88, vib: [5.5, 0.002, 0.15], p: [[1, 0.68], [2, 0.85], [3, 0.65], [4, 0.42], [5, 0.25], [6, 0.12]] },
    music_box: { a: 0.0018, tail: 0.25, body: t => 0.7 * ex(t, 3) + 0.3 * ex(t, 7), rel: 10, g: 1.15, p: [[1, 0.95], [2, 0.48, 3.5], [4, 0.18, 6]] }
  };
  let cache = new Map(), cacheN = 0;
  function wave(inst, midi, dur) {
    const v = V[inst] || V.piano, key = inst + midi + '_' + Math.round(dur * 200); let out = cache.get(key); if (out) return out;
    const f = 440 * Math.pow(2, (midi - 69) / 12), n = Math.ceil(SR * (dur + v.tail)), end = Math.max(0.01, dur - (v.early || 0)); out = new Float32Array(n);
    const ph = v.p.map(() => 0), st = v.p.map(x => f * x[0] / SR * 4096), am = v.p.map(x => (f * x[0] < SR * 0.47 ? x[1] : 0)), dk = v.p.map(x => (x[2] ? Math.exp(-x[2] / SR * 16) : 1)); let env = 0, e1 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if (i % 16 === 0) { if (i) for (let j = 0; j < am.length; j++) am[j] *= dk[j]; const g = u => Math.min(1, u / v.a) * v.body(u) * (u < end ? 1 : Math.exp(-(u - end) * v.rel)); env = i ? e1 : 0; e1 = g(t + 16 / SR); }   // 包絡線每 16 點算一次，中間用直線接起來
      const vb = v.vib ? 1 + v.vib[1] * TB[(t * v.vib[0] % 1) * 4096 | 0] * (v.vib[2] ? Math.min(1, t / v.vib[2]) : 1) : 1; let s = 0;
      for (let j = 0; j < ph.length; j++) { s += am[j] * TB[ph[j] | 0]; ph[j] += st[j] * vb; if (ph[j] >= 4096) ph[j] %= 4096; }
      out[i] = Math.tanh(s * v.g) * (env + (e1 - env) * (i % 16) / 16);
    }
    for (let i = 0, k = Math.min(200, n); i < k; i++) out[n - 1 - i] *= i / k;
    if (cacheN > 6e6) { cache = new Map(); cacheN = 0; } cache.set(key, out); cacheN += n; return out;
  }
  function click(hi) { const n = SR * 0.035 | 0, o = new Float32Array(n), f = hi ? 1150 : 820, a = hi ? 0.32 : 0.18; for (let i = 0; i < n; i++) o[i] = a * Math.sin(TAU * f * i / SR) * ex(i / SR, 95); return o; }
  const LEAD = 0.05;
  function add(mix, w, t, g) { const o = Math.round((t + LEAD) * SR); for (let i = 0, n = Math.min(w.length, mix.length - o); i < n; i++) mix[o + i] += w[i] * g; }
  function render(S, TL) {
    const mix = new Float32Array(Math.ceil(SR * (TL.total + LEAD + 0.6))), g = S.parts.length > 1 ? 0.72 : 0.9;
    TL.ev.forEach(e => { if (e.midi) add(mix, wave(S.inst, e.midi, Math.max(0.05, e.dur)), e.t0, e.amp * g); });
    const c1 = click(true), c0 = click(false); TL.clicks.forEach(c => add(mix, c.hi ? c1 : c0, c.t, 1));
    for (let i = 0; i < mix.length; i++) mix[i] = Math.tanh(mix[i] * 0.92);
    return mix;
  }
  let ac = null;
  function ctx() { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
  function buf(c, mix) { const b = c.createBuffer(1, mix.length, SR); b.getChannelData(0).set(mix); return b; }
  // 播放：聲音整首先算好再放，畫面跟著聲音的時鐘走，不會越來越慢
  function play(S, opt, cb) {
    const TL = timeline(S, opt), c = ctx(); let raf = 0, src = null, dead = false, last = -1; if (!TL.ev.length) return null;
    const mix = render(S, TL), t1 = c ? 0 : performance.now(); let z = 0;
    if (c) { src = c.createBufferSource(); src.buffer = buf(c, mix); src.connect(c.destination); z = c.currentTime + 0.06; src.start(z); }
    const now = () => (c ? c.currentTime - z - LEAD - (c.outputLatency || 0) : (performance.now() - t1) / 1000);
    const stop = done => { if (dead) return; dead = true; cancelAnimationFrame(raf); try { if (src) src.stop(); } catch (e) { /* 忽略 */ } if (cb.end) cb.end(!!done); };
    const tick = () => { if (dead) return; const t = now(); if (t >= TL.total + 0.15) { stop(true); return; } if (cb.frame) cb.frame(t, TL); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); void last;
    return { stop, TL, now };
  }
  function note(inst, midi, dur, amp) {
    const c = ctx(); if (!c) return; try { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf(c, wave(inst, midi, dur || 0.38)); g.gain.value = (amp || 0.8) * 0.9; s.connect(g); g.connect(c.destination); s.start(); } catch (e) { /* 忽略 */ }
  }
  function wav(mix) {
    const b = new ArrayBuffer(44 + mix.length * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); d.setUint32(4, 36 + mix.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, mix.length * 2, true);
    for (let i = 0; i < mix.length; i++) d.setInt16(44 + i * 2, clamp(mix[i], -1, 1) * 32000, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  window.PuppyMusic = { GL, BEAT, TS, KS, MARKS, DYN, DYNS, INST, TERMS, term, SEMI, PMIN, PMAX, MAXBAR, LABELS, degOf, octOf, midiOf, beats, sum, capOf, accs, tok, trip, parse, parseBar, barOut, text, blank, pack, unpack, fix, toSprite, fromSprite, order, timeline, render, wave, V, SR, LEAD, add, ctx, buf, play, note, wav, clamp };
})();
