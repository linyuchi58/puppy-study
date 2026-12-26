// 《汪汪小精靈 學習小伙伴》🚗 塞車大脫困（v3.48.0，益智挑戰）
// 兩種玩法，都是「推開擋路的東西，讓主角出去」：
//   ・🚗 停車場：6×6 停車場，車子只能沿著車身前後推。把 🐶 小紅車推到右邊出口就過關。
//   ・🏯 曹操華容道：4×5 木盒，木塊可以上下左右推。把最大塊的「曹操」推到下面中間的出口就過關。
// 一步＝推一塊（一台車）往同一個方向，推幾格都算一步。
// 關卡都是自己用程式產生的（tools/jam_levels.py）：停車場是隨機擺車、算出整個能走到的盤面，再挑「離過關最遠」的那一盤；
// 華容道用「橫刀立馬」同一組木塊，照離過關的步數挑盤面。所以每一關都有算好的「最少步數」。經典的「橫刀立馬」是傳統擺法。
// 星星：步數越接近最少步數越多；用「💡 提示」會少 1 顆（最少 1 顆）。
(function () {
  'use strict';

  // 關卡資料：p＝[[寬, 高, 方向(h 橫／v 直／b 都可以), x, y], …]，第 0 個是主角；min＝最少步數
  const BANK = {"jp1":[{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,2,"v",5,2],[1,3,"v",4,2],[2,1,"h",3,5],[1,2,"v",0,0],[1,2,"v",0,4]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,3,"v",4,2],[1,2,"v",0,1],[3,1,"h",1,0],[2,1,"h",3,5],[1,2,"v",0,4],[1,2,"v",5,2]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",2,0],[3,1,"h",3,3],[2,1,"h",2,5],[1,2,"v",0,4],[1,2,"v",5,1],[2,1,"h",0,3],[1,3,"v",2,2]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",4,2],[1,2,"v",2,1],[2,1,"h",1,3],[1,2,"v",3,2],[1,3,"v",0,3],[2,1,"h",1,5],[2,1,"h",4,1]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,3,"v",0,0],[3,1,"h",1,1],[2,1,"h",3,4],[1,2,"v",5,2],[1,2,"v",4,2],[1,2,"v",4,0],[3,1,"h",0,5]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",0,2],[2,1,"h",1,5],[1,2,"v",5,2],[1,3,"v",0,3],[1,2,"v",2,1],[2,1,"h",2,0],[3,1,"h",2,3],[2,1,"h",3,1]],"min":4},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",4,3],[1,3,"v",5,0],[2,1,"h",1,0],[1,2,"v",4,1],[2,1,"h",4,5]],"min":5},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,2,"v",3,3],[1,3,"v",4,0],[3,1,"h",1,1],[3,1,"h",0,0],[2,1,"h",4,3],[1,2,"v",2,3]],"min":5},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",4,1],[1,2,"v",5,4],[2,1,"h",2,5],[2,1,"h",4,0],[1,2,"v",4,2],[1,2,"v",5,2]],"min":5},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",3,5],[2,1,"h",3,3],[2,1,"h",3,4],[1,2,"v",5,2],[1,2,"v",1,3],[2,1,"h",0,1],[1,3,"v",4,0]],"min":6},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",4,4],[1,3,"v",4,1],[1,3,"v",3,3],[2,1,"h",2,1],[3,1,"h",0,3]],"min":7},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,3,"v",5,1],[1,2,"v",2,4],[1,2,"v",4,2],[3,1,"h",3,5],[2,1,"h",4,4],[2,1,"h",2,1],[2,1,"h",3,0]],"min":7}],"jp2":[{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,2,"v",5,2],[1,3,"v",4,2],[1,2,"v",0,3],[2,1,"h",2,3],[1,2,"v",2,4],[1,2,"v",1,2],[2,1,"h",3,5],[1,2,"v",5,0]],"min":8},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",0,0],[1,2,"v",1,3],[3,1,"h",3,0],[2,1,"h",3,4],[1,3,"v",4,1],[1,2,"v",5,1],[2,1,"h",1,0],[1,3,"v",5,3],[2,1,"h",1,1]],"min":8},{"w":6,"h":6,"p":[[2,1,"h",1,2],[1,2,"v",5,1],[1,2,"v",3,0],[1,2,"v",4,3],[1,3,"v",0,3],[1,2,"v",4,1],[1,3,"v",3,2],[2,1,"h",3,5],[2,1,"h",4,0]],"min":8},{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",4,1],[1,2,"v",5,4],[2,1,"h",2,3],[1,2,"v",0,1],[2,1,"h",2,0],[1,2,"v",5,2],[2,1,"h",4,0],[1,2,"v",3,1],[2,1,"h",2,4]],"min":8},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",3,0],[1,3,"v",3,3],[1,2,"v",1,4],[3,1,"h",0,1],[1,2,"v",4,1],[1,3,"v",5,2],[1,2,"v",4,3],[2,1,"h",4,5]],"min":9},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,3,"v",5,2],[1,2,"v",2,4],[1,2,"v",1,1],[1,3,"v",4,2],[1,3,"v",3,3],[2,1,"h",4,5],[3,1,"h",2,0]],"min":9},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",4,1],[1,2,"v",4,4],[3,1,"h",1,4],[1,2,"v",0,3],[2,1,"h",4,3],[1,3,"v",5,0],[1,3,"v",3,1]],"min":9},{"w":6,"h":6,"p":[[2,1,"h",1,2],[1,2,"v",3,2],[1,2,"v",5,2],[1,2,"v",1,0],[2,1,"h",4,0],[3,1,"h",3,1],[2,1,"h",2,0],[1,2,"v",5,4],[1,2,"v",4,2],[2,1,"h",1,3]],"min":9},{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",4,0],[2,1,"h",3,5],[2,1,"h",0,4],[2,1,"h",3,4],[1,2,"v",4,1],[2,1,"h",3,3],[1,3,"v",3,0],[3,1,"h",0,1],[1,2,"v",5,3]],"min":9},{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",2,3],[2,1,"h",3,4],[1,2,"v",3,1],[1,2,"v",0,2],[2,1,"h",0,5],[1,2,"v",4,2],[1,2,"v",2,4],[2,1,"h",4,1],[1,2,"v",1,3]],"min":10},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",4,4],[2,1,"h",3,1],[1,2,"v",3,3],[2,1,"h",1,4],[1,2,"v",4,2],[2,1,"h",3,0],[1,2,"v",2,0],[1,3,"v",5,1]],"min":10},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,3,"v",4,1],[1,2,"v",1,1],[2,1,"h",3,4],[3,1,"h",1,3],[1,2,"v",2,4],[2,1,"h",3,5],[1,3,"v",5,1]],"min":12}],"jp3":[{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,2,"v",2,3],[1,2,"v",1,1],[2,1,"h",0,3],[2,1,"h",4,1],[1,2,"v",5,4],[2,1,"h",2,1],[2,1,"h",1,0],[1,2,"v",5,2],[1,2,"v",3,3],[3,1,"h",3,0],[1,3,"v",4,2],[1,2,"v",0,0]],"min":12},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",1,4],[1,2,"v",0,3],[3,1,"h",2,0],[1,2,"v",5,2],[1,2,"v",1,0],[2,1,"h",3,5],[1,3,"v",3,2],[2,1,"h",4,1],[1,2,"v",2,4],[1,2,"v",2,1],[1,2,"v",5,4]],"min":12},{"w":6,"h":6,"p":[[2,1,"h",1,2],[3,1,"h",3,4],[1,2,"v",3,0],[1,3,"v",4,1],[1,2,"v",5,2],[1,2,"v",2,4],[1,2,"v",3,2],[2,1,"h",0,5],[1,2,"v",1,0],[2,1,"h",4,0],[1,3,"v",0,2]],"min":12},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",3,2],[1,3,"v",4,2],[3,1,"h",1,4],[3,1,"h",2,5],[2,1,"h",4,1],[2,1,"h",2,0],[1,2,"v",5,2],[1,2,"v",1,0],[2,1,"h",4,0],[1,2,"v",0,3],[1,2,"v",5,4]],"min":13},{"w":6,"h":6,"p":[[2,1,"h",2,2],[2,1,"h",3,4],[1,2,"v",0,4],[1,3,"v",4,1],[1,2,"v",1,4],[1,2,"v",0,1],[1,2,"v",3,0],[3,1,"h",2,5],[2,1,"h",4,0],[3,1,"h",1,3]],"min":13},{"w":6,"h":6,"p":[[2,1,"h",2,2],[1,3,"v",0,0],[3,1,"h",2,3],[2,1,"h",0,5],[2,1,"h",1,0],[1,2,"v",4,1],[1,2,"v",5,1],[1,2,"v",1,3],[3,1,"h",3,0],[3,1,"h",1,1],[1,2,"v",5,3],[1,2,"v",2,4]],"min":13},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",5,1],[1,2,"v",0,0],[2,1,"h",3,1],[1,2,"v",5,3],[1,2,"v",3,2],[1,2,"v",3,4],[1,2,"v",2,2],[1,2,"v",1,0],[1,2,"v",4,2]],"min":14},{"w":6,"h":6,"p":[[2,1,"h",0,2],[3,1,"h",2,3],[1,2,"v",4,1],[2,1,"h",4,5],[1,2,"v",2,1],[2,1,"h",4,0],[1,3,"v",1,3],[1,3,"v",5,1],[2,1,"h",4,4],[2,1,"h",2,0],[1,2,"v",0,0]],"min":15},{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",2,4],[1,2,"v",5,4],[3,1,"h",3,0],[1,3,"v",3,1],[2,1,"h",4,3],[1,2,"v",1,3],[1,2,"v",4,4],[1,2,"v",2,0],[2,1,"h",4,1]],"min":15},{"w":6,"h":6,"p":[[2,1,"h",0,2],[3,1,"h",1,1],[2,1,"h",2,5],[3,1,"h",2,0],[2,1,"h",4,5],[2,1,"h",0,3],[2,1,"h",4,4],[1,2,"v",2,2],[1,3,"v",5,1],[1,2,"v",0,4],[2,1,"h",2,4],[1,2,"v",4,1]],"min":16},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",2,2],[2,1,"h",1,0],[2,1,"h",3,0],[2,1,"h",0,3],[1,2,"v",5,3],[3,1,"h",1,4],[1,2,"v",3,1],[1,2,"v",4,4],[2,1,"h",2,5],[2,1,"h",3,3],[1,2,"v",0,0]],"min":22},{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",0,0],[2,1,"h",3,4],[1,2,"v",2,0],[1,3,"v",4,0],[1,2,"v",1,4],[1,2,"v",5,1],[3,1,"h",3,5],[1,3,"v",3,1],[1,2,"v",2,4],[1,2,"v",5,3],[1,2,"v",0,4]],"min":25}],"jk1":[{"w":4,"h":5,"p":[[2,2,"b",2,2],[1,2,"b",0,0],[1,2,"b",2,0],[1,2,"b",3,0],[1,2,"b",1,1],[2,1,"b",0,3],[1,1,"b",2,4],[1,1,"b",0,2],[1,1,"b",3,4],[1,1,"b",1,0]],"min":13},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,0],[1,2,"b",2,0],[1,2,"b",1,0],[1,2,"b",3,0],[2,1,"b",2,4],[1,1,"b",0,2],[1,1,"b",0,4],[1,1,"b",3,2],[1,1,"b",3,3]],"min":15},{"w":4,"h":5,"p":[[2,2,"b",0,2],[1,2,"b",0,0],[1,2,"b",2,2],[1,2,"b",1,0],[1,2,"b",2,0],[2,1,"b",2,4],[1,1,"b",0,4],[1,1,"b",1,4],[1,1,"b",3,0],[1,1,"b",3,2]],"min":16},{"w":4,"h":5,"p":[[2,2,"b",0,2],[1,2,"b",1,0],[1,2,"b",3,2],[1,2,"b",2,1],[1,2,"b",0,0],[2,1,"b",2,4],[1,1,"b",2,3],[1,1,"b",1,4],[1,1,"b",3,0],[1,1,"b",0,4]],"min":17},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",1,0],[1,2,"b",3,1],[1,2,"b",2,0],[1,2,"b",0,0],[2,1,"b",1,4],[1,1,"b",3,3],[1,1,"b",0,4],[1,1,"b",3,4],[1,1,"b",0,2]],"min":18},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,0],[1,2,"b",3,2],[1,2,"b",0,2],[1,2,"b",2,0],[2,1,"b",0,4],[1,1,"b",2,4],[1,1,"b",3,4],[1,1,"b",1,1],[1,1,"b",1,0]],"min":18},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,0],[1,2,"b",3,0],[1,2,"b",1,0],[1,2,"b",3,2],[2,1,"b",1,4],[1,1,"b",0,3],[1,1,"b",0,4],[1,1,"b",2,0],[1,1,"b",2,1]],"min":20},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,0],[1,2,"b",3,0],[1,2,"b",1,0],[1,2,"b",3,2],[2,1,"b",0,4],[1,1,"b",0,2],[1,1,"b",0,3],[1,1,"b",2,0],[1,1,"b",2,1]],"min":21},{"w":4,"h":5,"p":[[2,2,"b",0,2],[1,2,"b",2,2],[1,2,"b",3,1],[1,2,"b",2,0],[1,2,"b",1,0],[2,1,"b",0,4],[1,1,"b",3,4],[1,1,"b",0,1],[1,1,"b",2,4],[1,1,"b",0,0]],"min":22},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,0],[1,2,"b",3,0],[1,2,"b",1,0],[1,2,"b",0,2],[2,1,"b",2,4],[1,1,"b",3,2],[1,1,"b",1,4],[1,1,"b",2,0],[1,1,"b",0,4]],"min":23},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,2],[1,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,2],[2,1,"b",2,4],[1,1,"b",0,4],[1,1,"b",3,0],[1,1,"b",1,4],[1,1,"b",2,0]],"min":23},{"w":4,"h":5,"p":[[2,2,"b",1,2],[1,2,"b",0,1],[1,2,"b",3,1],[1,2,"b",0,3],[1,2,"b",2,0],[2,1,"b",1,4],[1,1,"b",3,4],[1,1,"b",3,3],[1,1,"b",1,1],[1,1,"b",0,0]],"min":24}],"jk2":[{"w":4,"h":5,"p":[[2,2,"b",1,1],[1,2,"b",0,2],[1,2,"b",3,1],[1,2,"b",0,0],[1,2,"b",3,3],[2,1,"b",1,4],[1,1,"b",0,4],[1,1,"b",1,3],[1,1,"b",3,0],[1,1,"b",2,0]],"min":28},{"w":4,"h":5,"p":[[2,2,"b",1,1],[1,2,"b",0,2],[1,2,"b",3,1],[1,2,"b",0,0],[1,2,"b",3,3],[2,1,"b",1,4],[1,1,"b",1,3],[1,1,"b",2,3],[1,1,"b",2,0],[1,1,"b",1,0]],"min":29},{"w":4,"h":5,"p":[[2,2,"b",2,1],[1,2,"b",0,3],[1,2,"b",1,2],[1,2,"b",1,0],[1,2,"b",0,0],[2,1,"b",2,3],[1,1,"b",2,0],[1,1,"b",2,4],[1,1,"b",3,0],[1,1,"b",3,4]],"min":29},{"w":4,"h":5,"p":[[2,2,"b",0,1],[1,2,"b",2,3],[1,2,"b",3,3],[1,2,"b",3,0],[1,2,"b",2,1],[2,1,"b",0,3],[1,1,"b",1,4],[1,1,"b",1,0],[1,1,"b",3,2],[1,1,"b",0,0]],"min":33},{"w":4,"h":5,"p":[[2,2,"b",1,1],[1,2,"b",0,2],[1,2,"b",3,0],[1,2,"b",1,3],[1,2,"b",3,2],[2,1,"b",2,4],[1,1,"b",1,0],[1,1,"b",0,4],[1,1,"b",0,1],[1,1,"b",2,3]],"min":42},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",0,3],[1,2,"b",2,3],[1,2,"b",1,2],[1,2,"b",0,1],[2,1,"b",2,2],[1,1,"b",1,0],[1,1,"b",3,4],[1,1,"b",1,1],[1,1,"b",3,3]],"min":42},{"w":4,"h":5,"p":[[2,2,"b",0,0],[1,2,"b",1,3],[1,2,"b",3,3],[1,2,"b",2,1],[1,2,"b",2,3],[2,1,"b",0,2],[1,1,"b",0,4],[1,1,"b",3,1],[1,1,"b",0,3],[1,1,"b",3,0]],"min":43},{"w":4,"h":5,"p":[[2,2,"b",1,1],[1,2,"b",0,0],[1,2,"b",2,3],[1,2,"b",0,2],[1,2,"b",3,3],[2,1,"b",0,4],[1,1,"b",3,0],[1,1,"b",1,3],[1,1,"b",1,0],[1,1,"b",3,2]],"min":43},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",0,3],[1,2,"b",2,3],[1,2,"b",1,3],[1,2,"b",0,0],[2,1,"b",1,2],[1,1,"b",1,0],[1,1,"b",3,4],[1,1,"b",1,1],[1,1,"b",3,3]],"min":44},{"w":4,"h":5,"p":[[2,2,"b",2,1],[1,2,"b",0,0],[1,2,"b",1,0],[1,2,"b",0,2],[1,2,"b",1,2],[2,1,"b",0,4],[1,1,"b",2,3],[1,1,"b",3,4],[1,1,"b",2,0],[1,1,"b",3,0]],"min":44},{"w":4,"h":5,"p":[[2,2,"b",1,1],[1,2,"b",0,0],[1,2,"b",2,3],[1,2,"b",0,2],[1,2,"b",3,3],[2,1,"b",0,4],[1,1,"b",3,1],[1,1,"b",1,3],[1,1,"b",1,0],[1,1,"b",3,2]],"min":44},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,2],[1,2,"b",3,0],[1,2,"b",1,3],[1,2,"b",3,2],[2,1,"b",2,4],[1,1,"b",0,0],[1,1,"b",0,4],[1,1,"b",0,1],[1,1,"b",2,2]],"min":44}],"jk3":[{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,0],[1,2,"b",0,2],[1,2,"b",3,2],[2,1,"b",1,2],[1,1,"b",1,3],[1,1,"b",2,3],[1,1,"b",0,4],[1,1,"b",3,4]],"min":90}],"jk4":[{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,2],[1,2,"b",3,0],[1,2,"b",1,2],[1,2,"b",3,3],[2,1,"b",2,2],[1,1,"b",0,0],[1,1,"b",2,3],[1,1,"b",1,4],[1,1,"b",0,4]],"min":95},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,1],[1,2,"b",0,2],[1,2,"b",2,3],[2,1,"b",1,2],[1,1,"b",1,3],[1,1,"b",3,0],[1,1,"b",3,3],[1,1,"b",1,4]],"min":96},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,1],[1,2,"b",0,2],[1,2,"b",2,3],[2,1,"b",1,2],[1,1,"b",1,3],[1,1,"b",3,0],[1,1,"b",3,3],[1,1,"b",0,4]],"min":97},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,2],[1,2,"b",0,2],[1,2,"b",2,3],[2,1,"b",1,2],[1,1,"b",1,3],[1,1,"b",3,0],[1,1,"b",3,4],[1,1,"b",1,4]],"min":98},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,2],[1,2,"b",0,2],[1,2,"b",2,3],[2,1,"b",1,2],[1,1,"b",1,3],[1,1,"b",3,0],[1,1,"b",3,4],[1,1,"b",0,4]],"min":99},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,2],[1,2,"b",3,0],[1,2,"b",1,3],[1,2,"b",3,2],[2,1,"b",1,2],[1,1,"b",0,1],[1,1,"b",2,3],[1,1,"b",3,4],[1,1,"b",0,4]],"min":100}],"jk5":[{"w":4,"h":5,"p":[[2,2,"b",2,1],[1,2,"b",0,0],[1,2,"b",1,0],[2,1,"b",1,4],[1,1,"b",0,2],[1,1,"b",3,0],[1,1,"b",0,3],[1,1,"b",2,3],[1,1,"b",3,4],[1,1,"b",1,3],[1,1,"b",0,4],[1,1,"b",1,2]],"min":45},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",1,1],[1,2,"b",2,3],[2,1,"b",2,2],[1,1,"b",0,0],[1,1,"b",0,2],[1,1,"b",0,1],[1,1,"b",0,4],[1,1,"b",1,3],[1,1,"b",3,4],[1,1,"b",0,3],[1,1,"b",1,4]],"min":47},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,0],[2,1,"b",1,2],[1,1,"b",0,2],[1,1,"b",3,2],[1,1,"b",0,3],[1,1,"b",1,3],[1,1,"b",2,3],[1,1,"b",3,3],[1,1,"b",0,4],[1,1,"b",3,4]],"min":49},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",3,0],[2,1,"b",0,2],[1,1,"b",0,3],[1,1,"b",3,2],[1,1,"b",1,3],[1,1,"b",1,4],[1,1,"b",2,3],[1,1,"b",3,3],[1,1,"b",0,4],[1,1,"b",2,4]],"min":51},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",1,1],[1,2,"b",2,3],[2,1,"b",2,2],[1,1,"b",1,0],[1,1,"b",0,1],[1,1,"b",0,0],[1,1,"b",0,3],[1,1,"b",1,3],[1,1,"b",3,4],[1,1,"b",0,2],[1,1,"b",0,4]],"min":53},{"w":4,"h":5,"p":[[2,2,"b",0,1],[1,2,"b",0,3],[1,2,"b",2,3],[2,1,"b",2,1],[1,1,"b",3,4],[1,1,"b",0,0],[1,1,"b",2,2],[1,1,"b",3,0],[1,1,"b",1,0],[1,1,"b",2,0],[1,1,"b",3,2],[1,1,"b",3,3]],"min":55}],"jk6":[{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,1],[1,2,"b",3,1],[2,1,"b",0,3],[2,1,"b",2,3],[1,1,"b",0,4],[1,1,"b",1,2],[1,1,"b",1,4],[1,1,"b",2,2],[1,1,"b",2,4],[1,1,"b",3,4]],"min":62},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",0,0],[1,2,"b",3,2],[2,1,"b",0,2],[2,1,"b",1,3],[1,1,"b",2,4],[1,1,"b",1,1],[1,1,"b",0,3],[1,1,"b",2,2],[1,1,"b",0,4],[1,1,"b",1,4]],"min":64},{"w":4,"h":5,"p":[[2,2,"b",2,0],[1,2,"b",0,0],[1,2,"b",3,2],[2,1,"b",0,2],[2,1,"b",1,3],[1,1,"b",3,4],[1,1,"b",1,0],[1,1,"b",0,3],[1,1,"b",2,2],[1,1,"b",1,4],[1,1,"b",2,4]],"min":66},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",1,2],[1,2,"b",3,0],[2,1,"b",2,2],[2,1,"b",1,4],[1,1,"b",0,0],[1,1,"b",0,4],[1,1,"b",0,1],[1,1,"b",0,3],[1,1,"b",0,2],[1,1,"b",3,3]],"min":68},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",1,2],[1,2,"b",3,0],[2,1,"b",2,2],[2,1,"b",2,4],[1,1,"b",0,0],[1,1,"b",1,4],[1,1,"b",0,1],[1,1,"b",0,4],[1,1,"b",0,3],[1,1,"b",3,3]],"min":70},{"w":4,"h":5,"p":[[2,2,"b",1,0],[1,2,"b",0,0],[1,2,"b",2,2],[2,1,"b",0,2],[2,1,"b",0,4],[1,1,"b",2,4],[1,1,"b",3,1],[1,1,"b",3,4],[1,1,"b",3,2],[1,1,"b",0,3],[1,1,"b",3,3]],"min":72}],"jp4":[{"w":6,"h":6,"p":[[2,1,"h",1,2],[2,1,"h",0,0],[2,1,"h",3,4],[1,2,"v",2,0],[1,3,"v",4,0],[1,2,"v",1,4],[1,2,"v",5,1],[3,1,"h",3,5],[1,3,"v",3,1],[1,2,"v",2,4],[1,2,"v",5,3],[1,2,"v",0,4]],"min":25},{"w":6,"h":6,"p":[[2,1,"h",0,2],[2,1,"h",2,4],[1,2,"v",5,4],[3,1,"h",2,0],[1,3,"v",3,1],[2,1,"h",4,3],[1,2,"v",1,3],[1,2,"v",4,4],[1,2,"v",2,1],[2,1,"h",4,1],[1,2,"v",0,0],[3,1,"h",0,5]],"min":29},{"w":6,"h":6,"p":[[2,1,"h",0,2],[3,1,"h",1,1],[2,1,"h",1,5],[3,1,"h",3,0],[2,1,"h",4,5],[2,1,"h",3,3],[1,2,"v",2,2],[1,3,"v",5,1],[1,2,"v",0,4],[2,1,"h",1,4],[1,2,"v",4,1],[2,1,"h",1,0],[1,2,"v",3,4]],"min":27},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",0,0],[1,2,"v",1,3],[3,1,"h",3,0],[2,1,"h",2,4],[1,3,"v",4,2],[1,2,"v",5,1],[2,1,"h",1,0],[1,3,"v",5,3],[3,1,"h",1,5],[2,1,"h",2,3],[1,2,"v",2,1]],"min":33},{"w":6,"h":6,"p":[[2,1,"h",0,2],[1,2,"v",2,2],[2,1,"h",2,0],[2,1,"h",4,0],[2,1,"h",0,3],[1,2,"v",5,3],[3,1,"h",0,4],[1,2,"v",3,4],[1,2,"v",4,4],[2,1,"h",1,5],[2,1,"h",3,3],[1,2,"v",0,0],[1,2,"v",5,1]],"min":33},{"w":6,"h":6,"p":[[2,1,"h",0,2],[3,1,"h",0,1],[2,1,"h",2,5],[3,1,"h",2,0],[2,1,"h",4,5],[2,1,"h",0,3],[2,1,"h",4,4],[1,2,"v",2,2],[1,3,"v",5,1],[1,2,"v",0,4],[2,1,"h",2,4],[1,2,"v",4,1],[1,2,"v",3,1]],"min":26},{"w":6,"h":6,"p":[[2,1,"h",1,2],[1,2,"v",2,4],[1,2,"v",1,3],[2,1,"h",2,3],[1,2,"v",5,3],[2,1,"h",1,1],[1,2,"v",5,1],[1,2,"v",3,1],[3,1,"h",2,0],[1,3,"v",4,1],[1,2,"v",0,1],[2,1,"h",3,4],[2,1,"h",0,5]],"min":30},{"w":6,"h":6,"p":[[2,1,"h",0,2],[2,1,"h",2,4],[1,2,"v",0,0],[3,1,"h",2,0],[1,3,"v",3,1],[2,1,"h",4,3],[1,2,"v",1,3],[1,2,"v",4,4],[1,2,"v",2,1],[2,1,"h",4,1],[3,1,"h",0,5]],"min":27}]};

  const LEVELS = [
    { id: 'jp1', kind: 'park', name: '停車場入門', short: '🚗 停車場入門', desc: '幾步就能開出去', stars: 1, xp: 4, per: 2 },
    { id: 'jp2', kind: 'park', name: '停車場進階', short: '🚙 停車場進階', desc: '要先挪開好幾台車', stars: 2, xp: 8, per: 2 },
    { id: 'jp3', kind: 'park', name: '停車場高手', short: '🚚 停車場高手', desc: '大卡車擋路，想好再推', stars: 3, xp: 15, per: 2 },
    // v3.74.0：tools/jam_gen.js climb 一點一點改車子位置、留下越來越難的盤面（最少 25～33 步）
    { id: 'jp4', kind: 'park', name: '停車場大師', short: '🏁 停車場大師', desc: '車子塞滿滿，要先繞好幾圈', stars: 4, xp: 20, per: 1 },
    { id: 'jk1', kind: 'klotski', name: '華容道小試', short: '🏯 華容道小試', desc: '曹操離出口不遠，先練手感', stars: 2, xp: 8, per: 2 },
    { id: 'jk2', kind: 'klotski', name: '華容道進階', short: '🏯 華容道進階', desc: '曹操在最上面，要繞一大圈', stars: 3, xp: 15, per: 2 },
    { id: 'jk3', kind: 'klotski', name: '橫刀立馬（經典）', short: '⚔️ 橫刀立馬', desc: '傳統經典，真正的高手關', stars: 5, xp: 25, per: 1 },
    // v3.74.0（老師 12-18：再加關卡）：tools/jam_gen.js 產生（把整個可以走到的盤面算一遍，挑離過關剛好幾步的），最少步數都算好了
    { id: 'jk5', kind: 'klotski', name: '小兵大會', short: '💂 小兵大會', desc: '8 個小兵擠滿木盒，換個新擺法', stars: 3, xp: 15, per: 2 },
    { id: 'jk6', kind: 'klotski', name: '兩員大將', short: '🛡 兩員大將', desc: '兩塊橫的大將擋在曹操前面', stars: 4, xp: 20, per: 2 },
    { id: 'jk4', kind: 'klotski', name: '華容道大師', short: '👑 華容道大師', desc: '比橫刀立馬還要遠的路', stars: 6, xp: 30, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const CAR_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#14b8a6', '#ec4899', '#64748b', '#84cc16', '#0ea5e9', '#f97316', '#8b5cf6', '#10b981'];
  const GENERALS = ['張飛', '趙雲', '馬超', '黃忠'];

  // ── 規則與解題 ──
  function occupancy(W, H, P) {
    const o = new Array(W * H).fill(-1);
    P.forEach((p, i) => { for (let dx = 0; dx < p[0]; dx++) for (let dy = 0; dy < p[1]; dy++) o[(p[4] + dy) * W + p[3] + dx] = i; });
    return o;
  }
  // 第 i 塊往 (dx, dy) 方向最多能推幾格
  function reach(W, H, P, i, dx, dy, occ) {
    occ = occ || occupancy(W, H, P);
    const p = P[i];
    if ((dx && p[2] === 'v') || (dy && p[2] === 'h')) return 0;
    let k = 0;
    for (;;) {
      const nx = p[3] + dx * (k + 1), ny = p[4] + dy * (k + 1);
      if (nx < 0 || ny < 0 || nx + p[0] > W || ny + p[1] > H) return k;
      for (let a = 0; a < p[0]; a++) for (let b = 0; b < p[1]; b++) {
        const o = occ[(ny + b) * W + nx + a];
        if (o !== -1 && o !== i) return k;
      }
      k++;
    }
  }
  function isWin(lvl, P) {
    return lvl.w === 6 ? P[0][3] === lvl.w - P[0][0] : P[0][3] === 1 && P[0][4] === 3;
  }
  // 一樣形狀的木塊可以互換（華容道的兵、將）→ 排序後當鍵；停車場每台車都不一樣
  function key(lvl, P) {
    if (lvl.w === 6) return P.map(p => p[3] + ',' + p[4]).join(';');
    const g = {};
    P.forEach((p, i) => { const k = i === 0 ? 'T' : p[0] + 'x' + p[1]; (g[k] = g[k] || []).push(p[3] * 10 + p[4]); });
    return Object.keys(g).sort().map(k => k + ':' + g[k].sort((a, b) => a - b).join(',')).join('|');
  }
  // 從盤面 P 找最少步數的走法：回傳 [[塊, dx, dy, 格數], …]（找不到回傳 null）
  function solve(lvl, P, limit) {
    const W = lvl.w, H = lvl.h;
    const start = P.map(p => p.slice());
    if (isWin(lvl, start)) return [];
    const seen = new Map([[key(lvl, start), null]]);
    let frontier = [start];
    const prev = new Map();
    limit = limit || 300000;
    while (frontier.length) {
      const next = [];
      for (const s of frontier) {
        const occ = occupancy(W, H, s), ks = key(lvl, s);
        for (let i = 0; i < s.length; i++) {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const r = reach(W, H, s, i, dx, dy, occ);
            for (let k = 1; k <= r; k++) {
              const t = s.map(p => p.slice());
              t[i][3] += dx * k; t[i][4] += dy * k;
              const kt = key(lvl, t);
              if (seen.has(kt)) continue;
              seen.set(kt, true);
              prev.set(kt, [ks, [i, dx, dy, k], s]);
              if (isWin(lvl, t)) {
                const path = [];
                let cur = kt;
                while (prev.has(cur)) { const [pk, mv] = prev.get(cur); path.unshift(mv); cur = pk; }
                // 路徑上的塊編號是「當時那一盤」的；同形狀互換不影響步數，提示只用第一步（一定是 start 的編號）
                return path;
              }
              next.push(t);
              if (seen.size > limit) return null;
            }
          }
        }
      }
      frontier = next;
    }
    return null;
  }
  function starsFor(lv, min, moves, hints) {
    const slack = Math.max(2, Math.ceil(min * 0.25));
    let s = moves <= min + slack ? lv.stars : moves <= min * 2 + 2 ? lv.stars - 1 : lv.stars - 2;
    return Math.max(1, s - (hints || 0));
  }

  let ctx = null;
  let g = null;   // { lv, lvl, P, moves, hist:[], hints, started, done, result, idx }
  const lastIdx = {};

  function pick(id) {
    const bank = BANK[id] || [];
    let i = Math.floor(Math.random() * bank.length);
    if (bank.length > 1 && i === lastIdx[id]) i = (i + 1) % bank.length;
    lastIdx[id] = i;
    return i;
  }
  function start(id, idx) {
    const lv = BY_ID[id];
    if (!lv || !BANK[id] || !BANK[id].length) return;
    const i = idx == null ? pick(id) : idx;
    const lvl = BANK[id][i];
    g = { lv, lvl, idx: i, P: lvl.p.map(p => p.slice()), moves: 0, hist: [], hints: 0, hintN: 0, hintPiece: -1, hintShown: false, started: 0, done: false, result: null, msg: '' };
    ctx.enter(api, lv && lv.id);   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  function homeHtml() {
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv), best = ctx.best(lv.id);
      const mins = (BANK[lv.id] || []).map(x => x.min);
      const range = mins.length ? (Math.min(...mins) === Math.max(...mins) ? `${mins[0]}` : `${Math.min(...mins)}～${Math.max(...mins)}`) : '';
      return `<button class="pz-level${wins ? ' done' : ''}" data-jam="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}（最少 ${range} 步）</span></span>
        <span class="pz-lv-prize">⭐ 最多 ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${best ? `｜最快 ${ctx.fmtTime(best)}` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🚗 塞車大脫困</h3>
      <p class="section-sub" style="margin-top:0;">用手指<b>拖動</b>車子或木塊，把擋路的推開！<b>停車場</b>：車子只能沿著車身前後推，讓 🐶 小紅車從右邊出口開出去。
        <b>曹操華容道</b>：木塊可以上下左右推，讓最大的「曹操」從下面中間逃出去。推一塊算一步（推幾格都算一步），<b>步數越少星星越多</b>。</p>
      <div class="pz-levels">${LEVELS.filter(l => (BANK[l.id] || []).length).map(card).join('')}</div>`;
  }
  function playHtml() {
    const lv = g.lv, lvl = g.lvl;
    return `
      <div class="card-box pz-play jam-play">
        <div class="pz-top">
          <b class="pz-title">${lv.kind === 'park' ? '🚗' : '🏯'} ${ctx.esc(lv.name)}</b>
          <span class="pz-stat">⏱ <span id="jamTime">0 秒</span></span>
          <span class="pz-stat">👆 <span id="jamMoves">0</span> 步（最少 ${lvl.min}）</span>
          <button class="btn btn-soft pz-quit" id="jamQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="jamMsg"></div>
        <div class="jam-wrap ${lv.kind}">
          <div class="jam-board ${lv.kind}" id="jamBoard" style="--w:${lvl.w};--h:${lvl.h}"></div>
        </div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="jamUndo">↩ 上一步</button>
          <button class="btn btn-soft" id="jamReset">🔄 重來</button>
          <button class="btn btn-soft" id="jamHint">💡 提示</button>
          ${(BANK[lv.id] || []).length > 1 ? '<button class="btn btn-soft" id="jamNew">🔀 換一題</button>' : ''}
          ${window.PuppyAnswer ? window.PuppyAnswer.btn('jamAns', '📖 解答示範') : ''}
        </div>
        <div class="pz-result" id="jamResult" hidden></div>
      </div>`;
  }
  function pieceLabel(i, p) {
    if (g.lv.kind === 'park') return i === 0 ? '🐶' : (p[0] === 3 || p[1] === 3 ? '🚚' : '🚗');
    if (i === 0) return '曹操';
    if (p[0] === 2 && p[1] === 1) return g.P.slice(0, i).some(q => q[0] === 2 && q[1] === 1) ? '魏延' : '關羽';
    if (p[0] === 1 && p[1] === 2) { const n = g.P.slice(0, i).filter(q => q[0] === 1 && q[1] === 2).length; return GENERALS[n % GENERALS.length]; }
    return '兵';
  }
  function paint() {
    const board = ctx.pane && ctx.pane.querySelector('#jamBoard');
    if (!board || !g) return;
    const lvl = g.lvl, W = lvl.w, H = lvl.h;
    const exit = g.lv.kind === 'park'
      ? `<div class="jam-exit park" style="top:${2 / H * 100}%;height:${1 / H * 100}%">出口 ➜</div>`
      : `<div class="jam-exit klotski" style="left:${1 / W * 100}%;width:${2 / W * 100}%">出口</div>`;
    board.innerHTML = exit + g.P.map((p, i) => {
      const col = g.lv.kind === 'park' ? (i === 0 ? '#ef4444' : CAR_COLORS[(i - 1) % CAR_COLORS.length]) : (i === 0 ? '#ef4444' : p[0] === 2 ? '#22a06b' : p[1] === 2 ? '#3b82f6' : '#f2b705');
      return `<div class="jam-piece${i === 0 ? ' hero' : ''}${p[0] > p[1] ? ' wide' : p[1] > p[0] ? ' tall' : ''}${g.hintPiece === i ? ' hint' : ''}" data-i="${i}"
        style="left:${p[3] / W * 100}%;top:${p[4] / H * 100}%;width:${p[0] / W * 100}%;height:${p[1] / H * 100}%;--c:${col}"><span>${pieceLabel(i, p)}</span></div>`;
    }).join('');
    const m = ctx.pane.querySelector('#jamMoves'); if (m) m.textContent = g.moves;
    const u = ctx.pane.querySelector('#jamUndo'); if (u) u.disabled = g.done || !g.hist.length;
    const r = ctx.pane.querySelector('#jamReset'); if (r) r.disabled = g.done || !g.hist.length;
    const h = ctx.pane.querySelector('#jamHint'); if (h) { if (g.done || g.demo) h.disabled = true; else window.PuppyHint.label('jamHint', g, HINT_MAX, g.hintN); }
    if (g.demo) { if (u) u.disabled = true; if (r) r.disabled = true; }
    const a = ctx.pane.querySelector('#jamAns'); if (a) { a.disabled = g.done; a.textContent = g.demo ? '⏸ 停止示範' : '📖 解答示範'; }
    say(g.msg);
  }
  function say(t, cls) {
    const m = ctx.pane && ctx.pane.querySelector('#jamMsg');
    if (!m) return;
    m.textContent = t || (g && g.lv.kind === 'park' ? '拖動車子：橫的車左右推、直的車上下推。' : '拖動木塊：上下左右都可以推。');
    m.className = 'pz-msg' + (cls || (t && t.startsWith('💡') ? ' warn' : ''));
  }
  function paintTime() {
    const t = ctx.pane && ctx.pane.querySelector('#jamTime');
    if (t && g) t.textContent = g.started ? ctx.fmtTime(((g.endAt || Date.now()) - g.started) / 1000) : '0 秒';
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); paintTime();
    bindDrag(pane.querySelector('#jamBoard'));
    pane.querySelector('#jamUndo').addEventListener('click', () => undo());
    pane.querySelector('#jamReset').addEventListener('click', async () => { if (!await PuppyAsk('要回到一開始的樣子嗎？（步數也會歸零）')) return; g.P = g.lvl.p.map(p => p.slice()); g.hist = []; g.moves = 0; g.msg = ''; g.hintPiece = -1; paint(); });
    pane.querySelector('#jamHint').addEventListener('click', () => hint());
    const ans = pane.querySelector('#jamAns'); if (ans) ans.addEventListener('click', () => answer());
    const nb = pane.querySelector('#jamNew');
    if (nb) nb.addEventListener('click', async () => { if (g.moves && !g.done && !await PuppyAsk('要換一題嗎？')) return; start(g.lv.id); });
    pane.querySelector('#jamQuit').addEventListener('click', async () => { if (g.moves && !g.done && !g.demo && !await PuppyAsk('要離開這一局嗎？')) return; stopDemo(); g = null; ctx.back(); });
    if (g.done && g.result) showResult();
    ctx.focus();
  }

  // 推第 i 塊往 (dx, dy) 方向 k 格；成功回傳 true（給拖動和自動測試共用）
  function move(i, dx, dy, k) {
    if (!g || g.done || !k) return false;
    const lvl = g.lvl;
    if (k > reach(lvl.w, lvl.h, g.P, i, dx, dy)) return false;
    if (!g.started) g.started = Date.now();
    g.hist.push(g.P.map(p => p.slice()));
    g.P[i][3] += dx * k; g.P[i][4] += dy * k;
    g.moves++;
    g.msg = ''; g.hintPiece = -1;
    if (isWin(lvl, g.P)) { paint(); finish(); return true; }
    paint();
    return true;
  }
  function undo() {
    if (!g || g.done || !g.hist.length) return false;
    g.P = g.hist.pop();
    g.moves = Math.max(0, g.moves - 1);
    g.msg = ''; g.hintPiece = -1;
    paint();
    return true;
  }
  const HINT_MAX = 3;   // v3.64.1：一局最多看 3 步（同一步再看一次不算）
  function hint() {
    if (!g || g.done || g.hintPiece >= 0) return;
    const no = window.PuppyHint.why(g, HINT_MAX, g.hintN || 0);
    if (no) { g.msg = no; paint(); return; }
    const path = solve(g.lvl, g.P);
    if (!path || !path.length) { g.msg = '💡 想不出來？按「🔄 重來」從頭試試看。'; paint(); return; }
    const [i, dx, dy, k] = path[0];
    if (!g.hintShown) { g.hints++; g.hintShown = true; }
    g.hintN = (g.hintN || 0) + 1; window.PuppyHint.used(g);
    const dir = dx > 0 ? '右' : dx < 0 ? '左' : dy > 0 ? '下' : '上';
    g.hintPiece = i;
    g.msg = `💡 把發亮的那一塊往${dir}推 ${k} 格。（照最快的走法，還要 ${path.length} 步）`;
    paint();
  }

  // v3.74.0：📖 解答示範：從現在的盤面算出最少步數的走法，一步一步自動推給你看（再按一次停止）
  function stopDemo() { if (g && g.demo) { clearInterval(g.demo); g.demo = 0; } }
  function answer() {
    if (!g || g.done || !window.PuppyAnswer) return;
    if (g.demo) { stopDemo(); g.msg = '⏸ 示範停住了，可以接著自己推。'; paint(); return; }
    const path = solve(g.lvl, g.P);
    if (!path) { g.msg = '這一盤算不出來，按「🔄 重來」再試一次。'; paint(); return; }
    window.PuppyAnswer.used();
    g.hintPiece = -1;
    const total = path.length;
    const tick = () => {
      if (!g || !ctx.pane || !ctx.pane.querySelector('#jamBoard')) { stopDemo(); return; }
      const mv = path.shift();
      if (!mv) { stopDemo(); paint(); return; }
      move(mv[0], mv[1], mv[2], mv[3]);
      if (g.done) { stopDemo(); return; }
      g.hintPiece = path.length ? path[0][0] : -1;
      g.msg = `📖 解答示範：第 ${total - path.length} / ${total} 步（發亮的是下一塊）。按「⏸ 停止示範」可以停下來自己推。`;
      paint();
    };
    g.demo = setInterval(tick, 900);
    g.hintPiece = path[0][0];
    g.msg = `📖 解答示範：從現在的樣子，最少還要 ${total} 步，看好喔！`;
    paint();
  }

  // ── 拖動 ──
  function bindDrag(board) {
    let d = null;
    const cell = () => board.clientWidth / g.lvl.w;
    board.addEventListener('pointerdown', ev => {
      const el = ev.target.closest('.jam-piece');
      if (!el || !g || g.done || g.demo) return;
      const i = +el.dataset.i, p = g.P[i], lvl = g.lvl;
      const occ = occupancy(lvl.w, lvl.h, g.P);
      d = {
        i, el, x0: ev.clientX, y0: ev.clientY, axis: p[2] === 'b' ? '' : p[2],
        r: { R: reach(lvl.w, lvl.h, g.P, i, 1, 0, occ), L: reach(lvl.w, lvl.h, g.P, i, -1, 0, occ), D: reach(lvl.w, lvl.h, g.P, i, 0, 1, occ), U: reach(lvl.w, lvl.h, g.P, i, 0, -1, occ) },
        off: 0
      };
      el.classList.add('drag');
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ev.preventDefault();
    });
    board.addEventListener('pointermove', ev => {
      if (!d) return;
      const c = cell(), mx = ev.clientX - d.x0, my = ev.clientY - d.y0;
      if (!d.axis) { if (Math.abs(mx) < 6 && Math.abs(my) < 6) return; d.axis = Math.abs(mx) >= Math.abs(my) ? 'h' : 'v'; }
      const raw = d.axis === 'h' ? mx : my;
      const lo = -(d.axis === 'h' ? d.r.L : d.r.U) * c, hi = (d.axis === 'h' ? d.r.R : d.r.D) * c;
      d.off = Math.max(lo, Math.min(hi, raw));
      d.el.style.transform = d.axis === 'h' ? `translateX(${d.off}px)` : `translateY(${d.off}px)`;
    });
    const end = () => {
      if (!d) return;
      const k = Math.round(d.off / cell());
      d.el.classList.remove('drag');
      d.el.style.transform = '';
      const dd = d; d = null;
      if (k) move(dd.i, dd.axis === 'h' ? Math.sign(k) : 0, dd.axis === 'v' ? Math.sign(k) : 0, Math.abs(k));
    };
    board.addEventListener('pointerup', end);
    board.addEventListener('pointercancel', end);
  }

  function finish() {
    g.done = true; g.endAt = Date.now(); paintTime();
    const sec = Math.max(1, Math.round((g.endAt - (g.started || g.endAt)) / 1000));
    const stars = starsFor(g.lv, g.lvl.min, g.moves, g.hints);
    const r = ctx.grant(Object.assign({}, g.lv, { stars }), sec, g.moves);
    g.result = Object.assign({ sec, moves: g.moves }, r);
    const hero = ctx.pane && ctx.pane.querySelector('.jam-piece.hero');
    if (hero) hero.classList.add('escape');
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#jamResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    const perfect = r.moves <= g.lvl.min;
    box.innerHTML = `
      <div class="pz-win">🎉 ${g.lv.kind === 'park' ? '小紅車開出去了！' : '曹操逃出去了！'}</div>
      <div class="ty-result-grid">
        <div><b>${r.moves}</b><span>步數（最少 ${g.lvl.min}）${perfect ? '🏅 完美！' : ''}</span></div>
        <div><b>${ctx.fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星${r.stars && r.stars < g.lv.stars ? '（步數更少會更多）' : ''}</span></div>
        <div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>
      </div>
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns"><button class="btn btn-soft pz-quit" id="jamHome">🏠 回益智選單</button><button class="btn btn-soft" id="jamRetry">🔁 同一題再挑戰</button>${(BANK[g.lv.id] || []).length > 1 ? '<button class="btn btn-orange" id="jamAgain">🔀 下一題</button>' : ''}</div>`;
    box.querySelector('#jamHome').addEventListener('click', () => { g = null; ctx.back(); });
    box.querySelector('#jamRetry').addEventListener('click', () => start(g.lv.id, g.idx));
    const ag = box.querySelector('#jamAgain'); if (ag) ag.addEventListener('click', () => start(g.lv.id));
    say(perfect ? '🏅 用最少步數完成，太厲害了！' : '完成！試試看能不能用更少步數？', ' ');
  }

  // 自動測試：每一關照算好的最少步數，用程式解一次要剛好一樣
  function checkAll(ids) {
    return (ids || Object.keys(BANK)).every(id => (BANK[id] || []).every(lvl => {
      const occ = occupancy(lvl.w, lvl.h, lvl.p);
      if (occ.filter(x => x !== -1).length !== lvl.p.reduce((s, p) => s + p[0] * p[1], 0)) return false;   // 不重疊
      const path = solve(lvl, lvl.p);
      return !!path && path.length === lvl.min;
    }));
  }

  let ticker = 0;
  const api = {
    attach(c) {
      ctx = c;
      if (!ticker) ticker = setInterval(() => { if (g && g.started && !g.done && ctx.pane && ctx.pane.getClientRects().length) paintTime(); }, 500);
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-jam]').forEach(b => b.addEventListener('click', () => start(b.dataset.jam)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.done; },
    hide() { stopDemo(); },
    LEVELS, BANK,
    _t: { reach, isWin, solve, starsFor, checkAll, answer, stopDemo, start, move, undo, game: () => g, BY_ID }
  };
  window.PuppyJam = api;
})();
