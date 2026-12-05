/* 小遊戲：恐龍探險（原創，四章劇情：陸地・天空・海洋・陸地）
 * 物種插圖與資料在 games/dino-data.js */
KP.registerGame({
  id: 'dino',
  name: '恐龍探險',
  desc: '穿越時空收集琥珀碎片！在森林、天空、大海遇見真實的史前生物，還會介紹牠們的資料。',
  unit: '分',
  defaults: { mode: 'threshold', period: 'week', need: 25, perDay: 3, minutes: 10 },
  start(el, ctx) {
    const D = window.KP_DINO;
    if (!D) { el.textContent = '恐龍資料載入失敗'; return; }
    const U = KP.util, V = U.canvas(el), P = U.panel(el), c = V.c, esc = U.esc;
    const NAME = ctx.kidName || '小探險家';
    const KEYS = Object.keys(D.SP), DUR = 38;
    const IMG = {}, RATIO = {};
    for (const k of KEYS) {
      const im = new Image(); RATIO[k] = 1.6; im.onload = () => { RATIO[k] = im.naturalWidth / im.naturalHeight; }; im.src = `games/dino-img/${k}-s.webp`; IMG[k] = im;
    }
    const sv = ctx.load() || {}; sv.seen = Array.isArray(sv.seen) ? sv.seen.filter(k => D.SP[k]) : []; sv.unlock = Math.min(D.CH.length, Math.max(1, sv.unlock | 0));
    const persist = () => ctx.save({ seen: sv.seen, unlock: sv.unlock });
    let st = null, stopLoop;
    const hold = { on: false };
    const groundY = () => V.H * 0.82;

    /* ---------- 流程 ---------- */
    function newRun(ch) { st = { ch, lives: 3, gems: 0, cleared: 0, phase: 'story' }; startChapter(ch); }
    function startChapter(ch) {
      Object.assign(st, { ch, t: 0, dist: 0, obs: [], gem: [], dinos: [], fx: [], met: [], next: 1.5, gnext: 1, y: 0, vy: 0, air: false, hurt: 0, phase: 'story' });
      const C = D.CH[ch];
      if (C.where !== 'land') st.y = V.H * 0.45;
      P.show(`<p class="mute">${esc(C.title)}</p><h2>${esc(C.title.split('　')[1] || C.title)}</h2>
        <p style="text-align:left;white-space:pre-line">${esc(C.story.replace(/\{name\}/g, NAME))}</p>
        <p class="mute">❤ ${st.lives}・琥珀 ${st.gems}</p><button class="g-btn" data-act="go">出發！</button>`);
    }
    function showCard(k, then) {
      const s = D.SP[k], isNew = !sv.seen.includes(k);
      if (isNew) { sv.seen.push(k); persist(); }
      const notDino = { ptera: 1, quetzal: 1, mosa: 1, elasmo: 1, archelon: 1 }[k];
      P.show(`${isNew ? '<p class="g-new">新發現！已加入圖鑑</p>' : ''}<div class="dimg">${D.html(k)}</div>
        <h2>${esc(s.zh)}</h2><p class="mute" style="margin-top:-6px">${esc(s.en)}${notDino ? '・不是恐龍喔' : ''}</p>
        <table class="dtab"><tr><th>年代</th><td>${esc(s.era)}</td></tr><tr><th>大小</th><td>${esc(s.size)}</td></tr><tr><th>吃什麼</th><td>${esc(s.diet)}</td></tr></table>
        <ul class="dfacts">${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <button class="g-btn" data-act="${then}">知道了！</button>`);
    }
    function chapterClear() {
      st.cleared++; st.phase = 'clear';
      if (st.ch + 2 > sv.unlock) { sv.unlock = Math.min(D.CH.length, st.ch + 2); persist(); }
      if (st.ch >= D.CH.length - 1) return finish(true);
      P.show(`<h2>過關！</h2><p>${esc(D.CH[st.ch].title)} 完成</p><p>目前收集了 <b>${st.gems}</b> 片琥珀</p><button class="g-btn" data-act="nextch">前往下一章</button>`);
    }
    function finish(win) {
      st.phase = 'end';
      const score = st.gems * 10 + st.cleared * 100, r = ctx.report(score);
      P.show(win ? `<h2>回家了！</h2><p>琥珀修好了，${esc(NAME)}平安回到博物館。<br>這趟冒險遇見了 ${new Set(st.metAll || []).size} 種史前生物！</p><div class="big">${score}</div><p>${st.gems} 片琥珀 × 10 ＋ 過關 ${st.cleared} 章 × 100</p><p><b>${U.resultText(r, '分')}</b></p><div class="g-row"><button class="g-btn" data-act="menu">回到選單</button></div>`
        : `<h2>冒險暫停</h2><p>沒有愛心了，下次再挑戰！</p><div class="big">${score}</div><p>${st.gems} 片琥珀 × 10 ＋ 過關 ${st.cleared} 章 × 100</p><p><b>${U.resultText(r, '分')}</b></p><div class="g-row"><button class="g-btn" data-act="menu">回到選單</button></div>`);
    }
    function menu() {
      st = null;
      P.show(`<h2>恐龍探險</h2><p>選擇要從哪一章開始（已解鎖 ${sv.unlock} / ${D.CH.length} 章）</p>
        <div style="display:grid;gap:8px;width:100%">${D.CH.map((C, i) => `<button class="g-btn ${i < sv.unlock ? '' : 'g-off'}" data-act="ch" data-ch="${i}" ${i < sv.unlock ? '' : 'disabled'}>${i < sv.unlock ? esc(C.title) : '🔒 ' + esc(C.title)}</button>`).join('')}</div>
        <button class="g-btn g-alt" data-act="book">恐龍圖鑑（${sv.seen.length} / ${KEYS.length}）</button>
        <p class="mute">${ctx.best() === undefined ? '還沒有紀錄' : '最高紀錄：' + ctx.best() + ' 分'}</p>`);
    }
    function book() {
      P.show(`<h2>恐龍圖鑑</h2><p class="mute">在冒險中遇到的史前生物會出現在這裡</p>
        <div class="dbook">${KEYS.map(k => sv.seen.includes(k) ? `<button data-act="see" data-k="${k}"><div class="dimg sm">${D.html(k)}</div>${esc(D.SP[k].zh)}</button>` : '<button disabled><div class="dq">？</div>還沒遇到</button>').join('')}</div>
        <button class="g-btn" data-act="menu">返回</button>`);
    }

    /* ---------- 更新 ---------- */
    function meet(k) {
      const C = D.CH[st.ch], s = D.SP[k], W = V.W, H = V.H, gy = groundY();
      st.met.push(k); (st.metAll = st.metAll || []).push(k);
      let d;
      if (k === 'trex') d = { k, chase: true, t0: st.t, h: H * 0.26, x: 0, y: gy, face: 1, sink: 0.2 };
      else if (C.where === 'land') d = { k, h: H * ({ brachio: 0.4, stego: 0.22, trike: 0.26, ankylo: 0.17 }[k] || 0.25), x: W + 20, y: gy, v: 40, face: -1, bg: true, sink: k === 'brachio' ? 0.08 : 0.04 };
      else if (C.where === 'sea' && k !== 'mosa') d = { k, h: H * (k === 'elasmo' ? 0.13 : 0.17), x: W + 20, y: H * (k === 'elasmo' ? 0.33 : 0.64), v: 50, face: -1, bg: true };
      else d = hazard(k);
      st.dinos.push(d);
      st.phase = 'card'; showCard(k, 'resume');
    }
    function hazard(k) {
      const W = V.W, H = V.H, top = 50, bot = (D.CH[st.ch].where === 'sea' ? H - 70 : groundY() - 60);
      const w = { ptera: 150, quetzal: 150, mosa: 190 }[k], h = w / RATIO[k];
      return { k, haz: true, w, h, x: W + w, y: top + Math.random() * (bot - top), v: { ptera: 230, quetzal: 190, mosa: 300 }[k], face: -1, ph: Math.random() * 6 };
    }
    function hit() { if (st.hurt > 0 || st.phase !== 'play') return; st.lives--; st.hurt = 1.5; if (st.lives <= 0) finish(false); }
    function update(dt) {
      const C = D.CH[st.ch], W = V.W, H = V.H, gy = groundY(), land = C.where === 'land';
      st.t += dt; st.hurt -= dt;
      const sp = land ? (C.id === 'plain' ? 230 : 200) : 180;
      st.dist += sp * dt;
      // 介紹新生物
      for (const m of C.meet) if (st.t >= m.t && !st.met.includes(m.sp)) return meet(m.sp);
      if (st.t >= DUR) return chapterClear();
      // 玩家
      const px = W * 0.22;
      if (land) {
        st.vy += 1700 * dt; st.y -= st.vy * dt;
        if (st.y <= 0) { st.y = 0; st.vy = 0; st.air = false; }
      } else {
        st.vy += (hold.on ? -950 : 520) * dt; st.vy = Math.max(-280, Math.min(240, st.vy)); st.y += st.vy * dt;
        const lo = C.where === 'sea' ? H - 50 : gy - 40;
        if (st.y < 40) { st.y = 40; st.vy = 0; } if (st.y > lo) { st.y = lo; st.vy = 0; }
      }
      const py = land ? gy - st.y - 30 : st.y;
      // 障礙物
      st.next -= dt;
      if (st.next <= 0 && st.t < DUR - 2) {
        if (land) { const log = Math.random() < 0.4; st.obs.push(log ? { k: 'log', x: W + 40, w: 58, h: 22 } : { k: 'rock', x: W + 40, w: 36, h: 30 }); st.next = 1.1 + Math.random() * 1.1; }
        else {
          const known = st.met.filter(k => ['ptera', 'quetzal', 'mosa'].includes(k));
          if (known.length && Math.random() < 0.75) st.dinos.push(hazard(known[Math.floor(Math.random() * known.length)]));
          else st.obs.push({ k: C.where === 'sea' ? 'jelly' : 'storm', x: W + 40, y: 60 + Math.random() * (H * 0.65), w: 40, h: 40, ph: Math.random() * 6 });
          st.next = 1.3 + Math.random() * 1.2;
        }
      }
      for (const o of st.obs) {
        o.x -= sp * dt;
        if (o.ph !== undefined) o.ph += dt;
        if (land) { if (!o.hit && Math.abs(o.x - px) < o.w / 2 + 14 && st.y < o.h - 4) { o.hit = true; hit(); } }
        else { const oy = o.y + Math.sin(o.ph * 2) * 14; if (!o.hit && (o.x - px) ** 2 + (oy - py) ** 2 < 36 ** 2) { o.hit = true; hit(); } }
      }
      st.obs = st.obs.filter(o => o.x > -80);
      // 琥珀
      st.gnext -= dt;
      if (st.gnext <= 0 && st.t < DUR - 1) { st.gem.push({ x: W + 20, y: land ? gy - 40 - Math.random() * 90 : 60 + Math.random() * (H * 0.7) }); st.gnext = 0.9 + Math.random() * 0.9; }
      for (const g of st.gem) { g.x -= sp * dt; if (!g.got && (g.x - px) ** 2 + (g.y - py) ** 2 < 34 ** 2) { g.got = true; st.gems++; for (let i = 0; i < 8; i++) st.fx.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, l: .5 }); } }
      st.gem = st.gem.filter(g => g.x > -30 && !g.got);
      st.fx.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; }); st.fx = st.fx.filter(f => f.l > 0);
      // 生物
      for (const d of st.dinos) {
        if (d.chase) { d.h = H * (0.26 + 0.14 * Math.min(1, (st.t - d.t0) / 12)); const w = d.h * RATIO[d.k]; d.x = Math.min(w * 0.35, W * 0.78 - w / 2) + Math.sin(st.t * 1.5) * 10; }
        else if (d.haz) { d.x -= d.v * dt; d.ph += dt; const yy = d.y + Math.sin(d.ph * 3) * 10;
          if ((((d.x - px) / (d.w * 0.32 + 14)) ** 2 + ((yy - py) / (d.h * 0.22 + 14)) ** 2) < 1) { if (!d.hit) { d.hit = true; hit(); } } }
        else d.x -= (sp * 0.35 + d.v) * dt;
      }
      st.dinos = st.dinos.filter(d => d.chase || d.x > -(d.w || d.h * RATIO[d.k]) - 20);
    }

    /* ---------- 繪圖 ---------- */
    function drawSp(d, yOff) {
      const im = IMG[d.k]; if (!im.complete || !im.naturalWidth) return;
      const h = d.h, w = d.w || h * RATIO[d.k];
      const bob = d.haz ? Math.sin(d.ph * 3) * 10 : Math.abs(Math.sin(st.t * (d.chase ? 9 : 4))) * (d.chase ? -8 : -3);
      c.save(); c.translate(d.x, d.y + (yOff || 0) + bob);
      if (d.face < 0) c.scale(-1, 1);
      if (d.haz || D.CH[st.ch].where !== 'land') c.drawImage(im, -w / 2, -h / 2, w, h); else c.drawImage(im, -w / 2, -h * (1 - (d.sink || 0)), w, h);
      c.restore();
    }
    function bgLand(C) {
      const W = V.W, H = V.H, gy = groundY();
      const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, C.bg[0]); g.addColorStop(1, C.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, gy);
      if (C.id === 'plain') { c.fillStyle = '#9c6b4a'; c.beginPath(); const vx = W * 0.75 - (st.dist * 0.03) % (W * 1.6); c.moveTo(vx - 110, gy); c.lineTo(vx - 26, gy - 170); c.lineTo(vx + 26, gy - 170); c.lineTo(vx + 110, gy); c.fill(); c.fillStyle = 'rgba(120,120,120,.45)'; c.beginPath(); c.arc(vx, gy - 190, 20 + Math.sin(st.t) * 3, 0, 7); c.arc(vx + 20, gy - 214, 16, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(40,80,40,.35)';
      const o1 = -(st.dist * 0.15) % 200;
      for (let x = o1 - 200; x < W + 200; x += 200) { c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x + 100, gy - 120, x + 200, gy); c.fill(); }
      const o2 = -(st.dist * 0.4) % 140;
      for (let x = o2 - 140; x < W + 140; x += 140) {
        if (C.id === 'jura') { c.fillStyle = '#3e6b35'; c.beginPath(); c.moveTo(x + 40, gy - 150); c.lineTo(x + 70, gy - 40); c.lineTo(x + 10, gy - 40); c.fill(); c.fillStyle = '#5b3a24'; c.fillRect(x + 36, gy - 40, 8, 40); }
        else { c.fillStyle = '#7a8f3a'; c.beginPath(); c.ellipse(x + 50, gy - 6, 40, 14, 0, Math.PI, 0); c.fill(); }
      }
    }
    function drawGround(C) {
      const W = V.W, H = V.H, gy = groundY();
      c.fillStyle = C.ground; c.fillRect(0, gy, W, H - gy);
      c.fillStyle = 'rgba(0,0,0,.12)'; const o = -st.dist % 50; for (let x = o; x < W; x += 50) c.fillRect(x, gy + 14, 20, 4);
    }
    function bgSky(C) {
      const W = V.W, H = V.H, gy = groundY();
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg[1]); g.addColorStop(1, C.bg[0]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.85)';
      const o = -(st.dist * 0.3) % 260;
      for (let x = o - 260; x < W + 260; x += 260) { const y = 80 + ((x - o) / 260 % 3) * 60; c.beginPath(); c.arc(x, y, 26, 0, 7); c.arc(x + 30, y - 10, 32, 0, 7); c.arc(x + 62, y, 24, 0, 7); c.fill(); }
      c.fillStyle = C.ground; c.fillRect(0, gy + 10, W, H - gy);
      const o2 = -(st.dist * 0.5) % 90; c.fillStyle = '#3c6330';
      for (let x = o2; x < W + 90; x += 90) { c.beginPath(); c.arc(x, gy + 10, 22, Math.PI, 0); c.fill(); }
    }
    function bgSea(C) {
      const W = V.W, H = V.H;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg[0]); g.addColorStop(1, C.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.06)';
      for (let i = 0; i < 4; i++) { const x = (i * W / 3 - st.dist * 0.1) % (W + 200); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 60, 0); c.lineTo(x - 60, H); c.lineTo(x - 120, H); c.fill(); }
      c.fillStyle = C.ground; c.fillRect(0, H - 30, W, 30);
      const o = -(st.dist * 0.6) % 70;
      for (let x = o; x < W + 70; x += 70) { c.strokeStyle = '#2e7d32'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, H - 28); c.quadraticCurveTo(x + Math.sin(st.t * 2 + x) * 12, H - 60, x + 4, H - 90); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 12; i++) { const x = (i * 97 + 30) % W, y = H - ((st.t * 40 + i * 73) % H); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    }
    function drawObs(o, C) {
      const gy = groundY();
      if (o.k === 'rock') { c.fillStyle = '#7d7d7d'; c.beginPath(); c.moveTo(o.x - 18, gy); c.lineTo(o.x - 12, gy - 24); c.lineTo(o.x + 4, gy - 30); c.lineTo(o.x + 18, gy - 14); c.lineTo(o.x + 18, gy); c.fill(); c.fillStyle = '#9e9e9e'; c.beginPath(); c.moveTo(o.x - 10, gy - 22); c.lineTo(o.x + 4, gy - 28); c.lineTo(o.x + 2, gy - 16); c.fill(); }
      else if (o.k === 'log') { c.fillStyle = '#6d4c41'; c.fillRect(o.x - 29, gy - 22, 58, 22); c.fillStyle = '#a1887f'; c.beginPath(); c.ellipse(o.x + 29, gy - 11, 6, 11, 0, 0, 7); c.fill(); }
      else if (o.k === 'jelly') { const y = o.y + Math.sin(o.ph * 2) * 14; c.fillStyle = 'rgba(240,140,220,.85)'; c.beginPath(); c.arc(o.x, y, 18, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(240,140,220,.7)'; c.lineWidth = 3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(o.x + i * 6, y); c.quadraticCurveTo(o.x + i * 6 + Math.sin(o.ph * 4 + i) * 6, y + 16, o.x + i * 6, y + 30); c.stroke(); } }
      else { const y = o.y + Math.sin(o.ph * 2) * 14; c.fillStyle = '#546e7a'; c.beginPath(); c.arc(o.x - 14, y, 16, 0, 7); c.arc(o.x + 6, y - 8, 20, 0, 7); c.arc(o.x + 22, y + 2, 14, 0, 7); c.fill(); c.strokeStyle = '#ffeb3b'; c.lineWidth = 3; c.beginPath(); c.moveTo(o.x, y + 12); c.lineTo(o.x - 6, y + 26); c.lineTo(o.x + 4, y + 26); c.lineTo(o.x - 4, y + 40); c.stroke(); }
    }
    function drawGem(g) { c.fillStyle = '#ffb300'; c.beginPath(); c.moveTo(g.x, g.y - 14); c.lineTo(g.x + 10, g.y - 2); c.lineTo(g.x + 5, g.y + 12); c.lineTo(g.x - 5, g.y + 12); c.lineTo(g.x - 10, g.y - 2); c.fill(); c.fillStyle = '#ffe082'; c.beginPath(); c.moveTo(g.x, g.y - 14); c.lineTo(g.x + 4, g.y - 2); c.lineTo(g.x - 4, g.y - 2); c.fill(); c.strokeStyle = 'rgba(255,224,130,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, 18 + Math.sin(st.t * 6) * 2, 0, 7); c.stroke(); }
    /* 小探險家：大頭可愛風格，有輪廓線 */
    const OL = '#3b2a20';
    function kidHead(x, y, s) {
      c.lineWidth = 2.2 * s; c.strokeStyle = OL;
      c.fillStyle = '#4a2f1e'; c.beginPath(); c.arc(x, y, 15 * s, 0, 7); c.fill(); // 頭髮
      c.fillStyle = '#ffd7b0'; c.beginPath(); c.ellipse(x + 1 * s, y + 2 * s, 13 * s, 12.5 * s, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#4a2f1e'; c.beginPath(); c.moveTo(x - 13 * s, y - 2 * s); c.quadraticCurveTo(x - 4 * s, y - 14 * s, x + 12 * s, y - 6 * s); c.quadraticCurveTo(x + 2 * s, y - 4 * s, x - 13 * s, y - 2 * s); c.fill();
      c.fillStyle = '#2b1d14'; c.beginPath(); c.ellipse(x + 6 * s, y + 2 * s, 1.9 * s, 2.6 * s, 0, 0, 7); c.ellipse(x - 3 * s, y + 2 * s, 1.9 * s, 2.6 * s, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 6.6 * s, y + 1.2 * s, 0.7 * s, 0, 7); c.arc(x - 2.4 * s, y + 1.2 * s, 0.7 * s, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,120,120,.45)'; c.beginPath(); c.ellipse(x + 10 * s, y + 7 * s, 2.6 * s, 1.6 * s, 0, 0, 7); c.ellipse(x - 7 * s, y + 7 * s, 2.6 * s, 1.6 * s, 0, 0, 7); c.fill();
      c.strokeStyle = OL; c.lineWidth = 1.6 * s; c.beginPath(); c.arc(x + 2 * s, y + 6 * s, 3.4 * s, 0.2, Math.PI - 0.2); c.stroke();
      // 探險帽
      c.fillStyle = '#d9b26f'; c.lineWidth = 2 * s; c.strokeStyle = OL;
      c.beginPath(); c.ellipse(x, y - 9 * s, 19 * s, 4.5 * s, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 11 * s, y - 9 * s); c.quadraticCurveTo(x - 10 * s, y - 22 * s, x, y - 22 * s); c.quadraticCurveTo(x + 10 * s, y - 22 * s, x + 11 * s, y - 9 * s); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#7a5530'; c.fillRect(x - 11 * s, y - 13 * s, 22 * s, 3 * s);
    }
    function drawKid(x, fy, t, air) {
      const r = air ? 0 : Math.sin(t * 14), lift = air ? -4 : Math.abs(r) * -2;
      const y = fy + lift;
      c.lineCap = 'round'; c.lineJoin = 'round';
      // 腿
      const leg = (dx, a) => { c.strokeStyle = OL; c.lineWidth = 8; c.beginPath(); c.moveTo(x + dx, y - 20); c.lineTo(x + dx + Math.sin(a) * 9, y - 4); c.stroke();
        c.strokeStyle = '#5d7a3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + dx, y - 20); c.lineTo(x + dx + Math.sin(a) * 9, y - 4); c.stroke();
        c.fillStyle = '#6d4c41'; c.strokeStyle = OL; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x + dx + Math.sin(a) * 9 + 2, y - 2, 5.5, 3.2, 0, 0, 7); c.fill(); c.stroke(); };
      leg(-3, air ? -0.6 : r * 0.8); leg(3, air ? 0.7 : -r * 0.8);
      // 背包
      c.fillStyle = '#c0392b'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x - 17, y - 40, 10, 18, 3) : c.rect(x - 17, y - 40, 10, 18); c.fill(); c.stroke();
      // 身體
      c.fillStyle = '#ffa726'; c.beginPath(); c.roundRect ? c.roundRect(x - 9, y - 42, 18, 24, 6) : c.rect(x - 9, y - 42, 18, 24); c.fill(); c.stroke();
      c.strokeStyle = '#e65100'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 4, y - 42); c.lineTo(x - 4, y - 19); c.stroke();
      // 手
      c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 6, y - 36); c.lineTo(x + 12 + (air ? 4 : -r * 4), y - (air ? 44 : 26)); c.stroke();
      c.strokeStyle = '#ffd7b0'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + 6, y - 36); c.lineTo(x + 12 + (air ? 4 : -r * 4), y - (air ? 44 : 26)); c.stroke();
      kidHead(x + 1, y - 56, 1);
    }
    function drawPlayer(C) {
      if (st.hurt > 0 && Math.floor(st.hurt * 10) % 2) return;
      const x = V.W * 0.22;
      if (C.where === 'land') drawKid(x, groundY() - st.y, st.t, st.y > 0);
      else if (C.where === 'sky') {
        const y = st.y;
        c.strokeStyle = '#5d4037'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 18, y + 2); c.lineTo(x - 11, y + 28); c.moveTo(x + 18, y + 2); c.lineTo(x + 11, y + 28); c.stroke();
        for (let i = 0; i < 5; i++) { c.fillStyle = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'][i]; c.beginPath(); c.ellipse(x, y - 16, 30 - i * 6.3, 34, 0, 0, 7); c.fill(); }
        c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - 16, 30, 34, 0, 0, 7); c.stroke();
        kidHead(x, y + 22, 0.62);
        c.fillStyle = '#a1887f'; c.strokeStyle = OL; c.beginPath(); c.rect(x - 12, y + 28, 24, 14); c.fill(); c.stroke();
        if (hold.on) { c.fillStyle = '#ff9800'; c.beginPath(); c.moveTo(x - 4, y + 22); c.lineTo(x, y + 8 - Math.random() * 6); c.lineTo(x + 4, y + 22); c.fill(); }
      } else {
        const y = st.y;
        c.strokeStyle = OL; c.lineWidth = 2.2;
        c.fillStyle = '#fdd835'; c.beginPath(); c.ellipse(x, y, 34, 18, 0, 0, 7); c.fill(); c.stroke();
        c.fillRect(x - 5, y - 30, 6, 14); c.fillRect(x - 5, y - 30, 14, 5);
        c.fillStyle = '#b3e5fc'; c.beginPath(); c.arc(x + 12, y - 2, 11, 0, 7); c.fill(); c.stroke();
        c.save(); c.beginPath(); c.arc(x + 12, y - 2, 10, 0, 7); c.clip(); kidHead(x + 13, y + 3, 0.55); c.restore();
        c.fillStyle = '#f57f17'; c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x - 46, y - 10 + Math.sin(st.t * 20) * 3); c.lineTo(x - 46, y + 10 - Math.sin(st.t * 20) * 3); c.closePath(); c.fill(); c.stroke();
      }
    }
    function hud(C) {
      const W = V.W;
      c.fillStyle = C.where === 'sea' ? '#fff' : '#3e2723'; c.font = '800 20px system-ui'; c.textAlign = 'left';
      c.fillText(`琥珀 ${st.gems}`, 12, 30); c.textAlign = 'right'; c.fillStyle = '#ff5252'; c.fillText('❤'.repeat(Math.max(0, st.lives)), W - 12, 30);
      c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(12, 42, W - 24, 8);
      c.fillStyle = '#ffb300'; c.fillRect(12, 42, (W - 24) * Math.min(1, st.t / DUR), 8);
      c.textAlign = 'center'; c.font = '700 15px system-ui'; c.fillStyle = C.where === 'sea' ? '#fff' : '#3e2723';
      if (st.t < 3) c.fillText(C.where === 'land' ? '點螢幕跳起來' : '按住往上，放開往下', W / 2, 74);
      if (st.dinos.some(d => d.chase) && Math.sin(st.t * 6) > 0) { c.fillStyle = '#d32f2f'; c.font = '900 24px system-ui'; c.fillText('暴龍追來了！快跑！', W / 2, 80); }
    }
    function frame(dt) {
      if (!st) { c.fillStyle = '#2e5d3a'; c.fillRect(0, 0, V.W, V.H); return; }
      const C = D.CH[st.ch];
      if (st.phase === 'play') update(dt);
      if (C.where === 'land') { bgLand(C); st.dinos.filter(d => d.bg || d.chase).forEach(d => drawSp(d)); drawGround(C); }
      else if (C.where === 'sky') bgSky(C); else { bgSea(C); st.dinos.filter(d => d.bg).forEach(d => drawSp(d)); }
      st.obs.forEach(o => drawObs(o, C));
      st.gem.forEach(drawGem);
      drawPlayer(C);
      st.dinos.filter(d => d.haz).forEach(d => drawSp(d));
      st.fx.forEach(f => { c.fillStyle = `rgba(255,213,79,${f.l * 2})`; c.fillRect(f.x - 2, f.y - 2, 4, 4); });
      hud(C);
    }

    /* ---------- 輸入 ---------- */
    const down = e => {
      if (e.target.closest && e.target.closest('.g-ov')) return;
      e.preventDefault(); hold.on = true;
      if (st && st.phase === 'play' && D.CH[st.ch].where === 'land' && st.y <= 0) { st.vy = -640; st.air = true; }
    };
    const up = () => { hold.on = false; };
    const key = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { if (e.type === 'keydown') down({ preventDefault() {}, target: V.cv }); else up(); } };
    V.cv.addEventListener('pointerdown', down); V.cv.addEventListener('pointerup', up); V.cv.addEventListener('pointercancel', up); V.cv.addEventListener('pointerleave', up);
    window.addEventListener('keydown', key); window.addEventListener('keyup', key);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'go' || a === 'resume') { P.hide(); st.phase = 'play'; hold.on = false; }
      else if (a === 'nextch') startChapter(st.ch + 1);
      else if (a === 'ch') newRun(+b.dataset.ch);
      else if (a === 'menu') menu();
      else if (a === 'book') book();
      else if (a === 'see') showCard(b.dataset.k, 'book');
    });
    menu();
    stopLoop = U.loop(frame);
    return () => { stopLoop(); V.stop(); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); };
  }
});
