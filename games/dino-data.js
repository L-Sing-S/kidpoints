/* 恐龍探險：物種資料（圖片在 games/dino-img/，全部面向右邊）
 * 資料依一般古生物學資料整理；體長、年代為約略值。 */
(() => {
  /* 插圖改為 games/dino-img/ 內的圖片：<物種>.webp 介紹卡照片、<物種>-s.webp 去背遊戲圖 */
  const g = (top, bot) => `<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs>`;
  const eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r + 1.2}" fill="#f4e7b2"/><circle cx="${x}" cy="${y}" r="${r}" fill="#1b1b1b"/><circle cx="${x + r * .35}" cy="${y - r * .35}" r="${r * .3}" fill="#fff"/>`;
  const SP = {
    stego: {
      zh: '劍龍', en: 'Stegosaurus', where: 'land', era: '侏羅紀晚期（約 1 億 5500 萬年前）', size: '體長約 9 公尺', diet: '草食',
      facts: ['背上有兩排交錯的大骨板。', '尾巴末端有四根尖刺，可以用來保護自己。', '劍龍和暴龍相隔大約 8000 萬年，比暴龍和我們之間的時間還久！'],
    },
    brachio: {
      zh: '腕龍', en: 'Brachiosaurus', where: 'land', era: '侏羅紀晚期（約 1 億 5400 萬年前）', size: '體長約 20 公尺以上', diet: '草食',
      facts: ['前腳比後腳長，脖子往上抬，像一隻超大的長頸鹿。', '可以吃到很高的樹頂上的葉子。', '一天要吃非常大量的植物才吃得飽。'],
    },
    ptera: {
      zh: '無齒翼龍', en: 'Pteranodon', where: 'sky', era: '白堊紀晚期（約 8500 萬年前）', size: '翼展約 6 公尺', diet: '吃魚',
      facts: ['翼龍不是恐龍，是恐龍的近親。', '嘴巴裡沒有牙齒，所以叫「無齒」翼龍。', '頭後面有一個長長的冠，可能用來吸引同伴。'],
    },
    quetzal: {
      zh: '風神翼龍', en: 'Quetzalcoatlus', where: 'sky', era: '白堊紀晚期（約 6800 萬年前）', size: '翼展約 10 公尺', diet: '肉食（小動物）',
      facts: ['是目前已知最大的飛行動物之一，翼展像一架小飛機。', '站在地上時差不多和長頸鹿一樣高。', '可能常常在地上走路，找小動物吃。'],
    },
    mosa: {
      zh: '滄龍', en: 'Mosasaurus', where: 'sea', era: '白堊紀晚期（約 7000 萬年前）', size: '體長約 12–17 公尺', diet: '肉食',
      facts: ['不是恐龍，是生活在海裡的爬行動物，和蜥蜴、蛇是遠親。', '尾巴末端有一片像鯊魚的尾鰭，游得很快。', '魚、烏龜、甚至其他海洋爬行動物都吃。'],
    },
    elasmo: {
      zh: '薄片龍', en: 'Elasmosaurus', where: 'sea', era: '白堊紀晚期（約 8000 萬年前）', size: '體長約 10 公尺', diet: '吃魚',
      facts: ['屬於蛇頸龍類，不是恐龍。', '脖子超過身體長度的一半，有 70 多節頸椎！', '用四片大鰭像划船一樣在海裡游。'],
    },
    archelon: {
      zh: '古巨龜', en: 'Archelon', where: 'sea', era: '白堊紀晚期（約 7500 萬年前）', size: '體長約 4.5 公尺', diet: '雜食（可能吃水母、貝類）',
      facts: ['是已知最大的海龜之一，比一輛小汽車還長。', '龜殼不像現在多數烏龜那麼硬，比較像有骨架的厚皮。', '前鰭很大，划水的樣子像在飛。'],
    },
    trike: {
      zh: '三角龍', en: 'Triceratops', where: 'land', era: '白堊紀晚期（約 6700 萬年前）', size: '體長約 8–9 公尺', diet: '草食',
      facts: ['頭上有三根角，後面還有一個大大的骨頭頭盾。', '嘴巴前端像鸚鵡的喙，可以咬斷硬硬的植物。', '和暴龍生活在同一個時代、同一個地方。'],
    },
    ankylo: {
      zh: '甲龍', en: 'Ankylosaurus', where: 'land', era: '白堊紀晚期（約 6700 萬年前）', size: '體長約 6–8 公尺', diet: '草食',
      facts: ['全身長滿骨板和尖刺，像穿了一套盔甲。', '尾巴末端有一個大骨鎚，可以用力甩向敵人。', '身體又寬又矮，很難被翻倒。'],
    },
    trex: {
      zh: '暴龍', en: 'Tyrannosaurus rex', where: 'land', era: '白堊紀晚期（約 6700 萬年前）', size: '體長約 12 公尺', diet: '肉食',
      facts: ['咬合力是陸地動物裡最強的之一。', '手臂很短，只有兩根手指。', '鼻子很靈，可以聞到很遠的食物。'],
    }
  };
  const CH = [
    { id: 'jura', where: 'land', title: '第 1 章　侏羅紀森林', bg: ['#a8d8a0', '#5f8f4e'], ground: '#7a5c3a',
      story: '{name}在博物館撿到一顆會發光的琥珀，一眨眼就被帶回了一億五千萬年前！\n琥珀碎成了好多片，要收集碎片才能回家。\n點螢幕跳起來，跳過石頭和樹幹，順便撿起發光的琥珀。',
      meet: [{ sp: 'stego', t: 6 }, { sp: 'brachio', t: 20 }] },
    { id: 'sky', where: 'sky', title: '第 2 章　白堊紀的天空', bg: ['#ffcf9e', '#7fb7e6'], ground: '#4f7a3e',
      story: '琥珀把{name}送到了白堊紀晚期，還送了一顆熱氣球！\n按住螢幕往上飛，放開會慢慢下降。\n小心不要撞到飛來飛去的翼龍。',
      meet: [{ sp: 'ptera', t: 5 }, { sp: 'quetzal', t: 20 }] },
    { id: 'sea', where: 'sea', title: '第 3 章　白堊紀的海洋', bg: ['#1f6fa3', '#0b2e4f'], ground: '#c2a46b',
      story: '熱氣球掉進大海，變成了一艘小潛水艇！\n按住往上游，放開往下沉。\n小心兇猛的滄龍，牠游得非常快！',
      meet: [{ sp: 'archelon', t: 5 }, { sp: 'elasmo', t: 15 }, { sp: 'mosa', t: 26 }] },
    { id: 'plain', where: 'land', title: '第 4 章　暴龍的平原', bg: ['#f6d58e', '#c98b4a'], ground: '#8a5a32',
      story: '最後一片琥珀就在前面的平原上，可是……地面在震動！\n是暴龍！快跑！跳過障礙物，撿到最後的琥珀就能回家！',
      meet: [{ sp: 'trike', t: 5 }, { sp: 'ankylo', t: 15 }, { sp: 'trex', t: 25 }] }
  ];
  const html = k => `<img src="games/dino-img/${k}.webp" alt="${SP[k].zh}" loading="lazy">`;
  window.KP_DINO = { SP, CH, html };
})();
