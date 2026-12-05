/* 小遊戲：小馬跳火圈（原創馬戲團風格，難度低）
 * 點螢幕讓小馬跳起來，穿過火圈、跳過火盆。 */
KP.registerGame({
  id: 'firering',
  name: '小馬跳火圈',
  desc: '小猴子騎著小馬表演！點一下螢幕就會跳，穿過火圈、跳過火盆。',
  unit: '個',
  defaults: { mode: 'threshold', period: 'week', need: 15, perDay: 3, minutes: 5 },
  start(el, ctx) {
    const U = KP.util, V = U.canvas(el), P = U.panel(el), c = V.c;
    const G = 1300, JV = -620;
    let st, stopLoop = null;
    const reset = () => {
      st = { y: 0, vy: 0, air: false, obs: [], dist: 0, next: 380, score: 0, lives: 3, hurt: 0, t: 0, run: true, buf: 0 };
    };
    const ground = () => V.H * 0.78;
    const speed = () => Math.min(300, 150 + st.score * 4);
    const jump = () => { if (!st || !st.run) return; if (!st.air) { st.vy = JV; st.air = true; } else st.buf = 0.15; };
    const spawn = (x) => {
      const ring = Math.random() < 0.6;
      st.obs.push(ring ? { k: 'ring', x, w: 18, lo: 22, hi: 228, done: false } : { k: 'pot', x, w: 34, h: 28, done: false });
    };
    function update(dt) {
      st.t += dt;
      if (st.hurt > 0) st.hurt -= dt;
      if (st.buf > 0) st.buf -= dt;
      st.vy += G * dt; st.y -= st.vy * dt;  // y = 離地高度
      if (st.y <= 0) { st.y = 0; st.vy = 0; if (st.air) { st.air = false; if (st.buf > 0) jump(); } }
      const v = speed() * dt; st.dist += v; st.next -= v;
      if (st.next <= 0) { spawn(V.W + 40); st.next = 230 + Math.random() * 200 + speed() * 0.4; }
      const px = V.W * 0.22, pw = 36;
      for (const o of st.obs) {
        o.x -= v;
        const over = o.x - o.w / 2 < px + pw / 2 && o.x + o.w / 2 > px - pw / 2;
        if (over && !o.hit && st.hurt <= 0) {
          const hitRing = o.k === 'ring' && (st.y < o.lo || st.y + 72 > o.hi);
          const hitPot = o.k === 'pot' && st.y < o.h - 4;
          if (hitRing || hitPot) { o.hit = true; st.lives--; st.hurt = 1.3; if (st.lives <= 0) return gameOver(); }
        }
        if (!o.done && o.x + o.w / 2 < px - pw / 2) { o.done = true; if (!o.hit) st.score++; }
      }
      st.obs = st.obs.filter(o => o.x > -60);
    }
    /* ---- 繪圖 ---- */
    function bg() {
      const W = V.W, H = V.H, gy = ground();
      const sky = c.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#2b1d4f'); sky.addColorStop(1, '#5b2f6e');
      c.fillStyle = sky; c.fillRect(0, 0, W, gy);
      // 帳篷條紋（隨距離慢慢移動）
      const off = -(st.dist * 0.2) % 80;
      for (let x = off - 80; x < W + 80; x += 80) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x, 0, 40, gy * 0.55); }
      // 觀眾席
      c.fillStyle = '#3a2457'; c.fillRect(0, gy * 0.55, W, gy * 0.45);
      const o2 = -(st.dist * 0.5) % 26;
      for (let r = 0; r < 3; r++) for (let x = o2 - 26; x < W + 26; x += 26) {
        c.fillStyle = ['#f4a261', '#e9c46a', '#e76f51', '#8ecae6'][((Math.round((x - o2) / 26) + r * 2) % 4 + 4) % 4];
        c.beginPath(); c.arc(x + r * 13, gy * 0.62 + r * 18, 7, 0, 7); c.fill();
      }
      // 地面
      c.fillStyle = '#c9773c'; c.fillRect(0, gy, W, H - gy);
      c.fillStyle = '#e09a5b'; c.fillRect(0, gy, W, 6);
      const o3 = -st.dist % 60; c.fillStyle = '#b5652f';
      for (let x = o3; x < W; x += 60) c.fillRect(x, gy + 22, 30, 4);
    }
    function flame(x, y, s, t) {
      for (let i = 0; i < 3; i++) {
        const fl = Math.sin(t * 12 + i * 2 + x) * 0.25 + 1;
        c.fillStyle = ['#ff3d00', '#ff9100', '#ffea00'][i];
        c.beginPath(); c.moveTo(x - s * (1 - i * .28), y);
        c.quadraticCurveTo(x - s * .5, y - s * 1.2 * fl * (1 - i * .2), x, y - s * 1.9 * fl * (1 - i * .25));
        c.quadraticCurveTo(x + s * .5, y - s * 1.2 * fl * (1 - i * .2), x + s * (1 - i * .28), y); c.fill();
      }
    }
    function drawObs(o) {
      const gy = ground();
      if (o.k === 'pot') {
        flame(o.x, gy - o.h + 4, 13, st.t);
        c.fillStyle = '#5d4037'; c.beginPath(); c.moveTo(o.x - 17, gy - o.h + 4); c.lineTo(o.x + 17, gy - o.h + 4); c.lineTo(o.x + 11, gy); c.lineTo(o.x - 11, gy); c.fill();
        c.fillStyle = '#8d6e63'; c.fillRect(o.x - 19, gy - o.h + 2, 38, 6);
      } else {
        const cy = gy - (o.lo + o.hi) / 2, ry = (o.hi - o.lo) / 2 + 6;
        for (let a = 0; a < 6.28; a += 0.6) flame(o.x + Math.cos(a) * 12, cy + Math.sin(a) * ry, 6, st.t + a);
        c.lineWidth = 7; c.strokeStyle = '#ffb300'; c.beginPath(); c.ellipse(o.x, cy, 16, ry, 0, 0, 7); c.stroke();
        c.lineWidth = 2; c.strokeStyle = '#fff3c4'; c.beginPath(); c.ellipse(o.x, cy, 16, ry, 0, 0, 7); c.stroke();
      }
    }
    function drawPlayer() {
      if (st.hurt > 0 && Math.floor(st.hurt * 10) % 2) return;
      const x = V.W * 0.22, gy = ground() - st.y, t = st.t, run = st.air ? 0 : Math.sin(t * 16);
      // 小馬
      c.strokeStyle = '#6d4c41'; c.lineWidth = 6; c.lineCap = 'round';
      const legs = st.air ? [[-18, -0.7], [-10, -0.5], [14, 0.6], [22, 0.8]] : [[-18, run * .5], [-10, -run * .5], [14, -run * .5], [22, run * .5]];
      for (const [lx, a] of legs) { c.beginPath(); c.moveTo(x + lx, gy - 26); c.lineTo(x + lx + Math.sin(a) * 18, gy - 26 + Math.cos(a) * 24); c.stroke(); }
      c.fillStyle = '#f5f5f5'; c.beginPath(); c.ellipse(x, gy - 34, 30, 15, 0, 0, 7); c.fill();
      c.fillStyle = '#e0e0e0'; c.beginPath(); c.ellipse(x - 4, gy - 30, 24, 8, 0, 0, 7); c.fill();
      c.fillStyle = '#f5f5f5'; c.beginPath(); c.moveTo(x + 22, gy - 40); c.lineTo(x + 34, gy - 62); c.lineTo(x + 44, gy - 58); c.lineTo(x + 34, gy - 34); c.fill();
      c.beginPath(); c.ellipse(x + 44, gy - 58, 12, 8, 0.5, 0, 7); c.fill();
      c.fillStyle = '#ff5c8a'; c.beginPath(); c.moveTo(x + 24, gy - 46); c.lineTo(x + 30, gy - 64); c.lineTo(x + 36, gy - 62); c.lineTo(x + 30, gy - 44); c.fill(); // 鬃毛
      c.fillStyle = '#333'; c.beginPath(); c.arc(x + 46, gy - 61, 2, 0, 7); c.fill();
      c.strokeStyle = '#ff5c8a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 28, gy - 38); c.quadraticCurveTo(x - 44, gy - 30 + run * 4, x - 40, gy - 16); c.stroke(); // 尾巴
      c.fillStyle = '#ffd54f'; c.fillRect(x - 12, gy - 50, 24, 6); // 馬鞍
      // 小猴子
      c.fillStyle = '#e53935'; c.beginPath(); c.ellipse(x, gy - 62, 10, 13, 0, 0, 7); c.fill();
      c.fillStyle = '#8d5524'; c.beginPath(); c.arc(x + 1, gy - 82, 11, 0, 7); c.fill();
      c.beginPath(); c.arc(x - 10, gy - 84, 5, 0, 7); c.fill();
      c.fillStyle = '#f1c27d'; c.beginPath(); c.ellipse(x + 4, gy - 80, 7, 6, 0, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(x + 3, gy - 83, 1.6, 0, 7); c.arc(x + 8, gy - 83, 1.6, 0, 7); c.fill();
      c.strokeStyle = '#8d5524'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 6, gy - 66); c.lineTo(x + 18, gy - 74 - (st.air ? 8 : 0)); c.stroke();
      c.fillStyle = '#1e88e5'; c.beginPath(); c.moveTo(x - 6, gy - 91); c.lineTo(x + 2, gy - 106); c.lineTo(x + 9, gy - 91); c.fill(); // 小帽子
    }
    function hud() {
      c.fillStyle = '#fff'; c.font = '800 22px system-ui'; c.textAlign = 'left'; c.fillText(`穿過 ${st.score}`, 14, 34);
      c.textAlign = 'right'; c.fillStyle = '#ff5252'; c.fillText('❤'.repeat(Math.max(0, st.lives)), V.W - 14, 34);
      if (st.t < 3) { c.textAlign = 'center'; c.font = '700 18px system-ui'; c.fillText('點螢幕跳起來！', V.W / 2, V.H * 0.3); }
    }
    function frame(dt) { if (st.run) update(dt); bg(); st.obs.forEach(drawObs); drawPlayer(); hud(); }
    function gameOver() {
      st.run = false; const r = ctx.report(st.score);
      P.show(`<h2>表演結束</h2><div class="big">${st.score}</div><p>穿過 ${st.score} 個障礙</p><p><b>${U.resultText(r, '個')}</b></p><div class="g-row"><button class="g-btn" data-go>再表演一次</button></div>`);
    }
    const go = () => { reset(); P.hide(); };
    const down = e => { if (e.target.closest && e.target.closest('.g-ov')) return; e.preventDefault(); jump(); };
    const key = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } };
    const click = e => { if (e.target.closest('[data-go]')) go(); };
    V.cv.addEventListener('pointerdown', down); window.addEventListener('keydown', key); el.addEventListener('click', click);
    reset(); st.run = false;
    P.show(`<h2>小馬跳火圈</h2><p>點一下螢幕，小馬就會跳起來。<br>穿過火圈、跳過火盆，碰到會少一顆心。</p><p class="mute">${ctx.best() === undefined ? '還沒有紀錄' : '最高紀錄：' + ctx.best() + ' 個'}</p><button class="g-btn" data-go>開始表演</button>`);
    stopLoop = U.loop(frame);
    return () => { stopLoop(); V.stop(); window.removeEventListener('keydown', key); };
  }
});
