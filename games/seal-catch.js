/* 小遊戲：小海豹接彩球（原創馬戲團風格，最簡單）
 * 手指左右拖曳，小海豹跟著移動，接住掉下來的彩球。沒接到也不會輸。 */
KP.registerGame({
  id: 'sealcatch',
  name: '小海豹接彩球',
  desc: '手指左右滑，讓小海豹接住掉下來的彩球和星星！沒接到也沒關係，一局 45 秒。',
  unit: '分',
  defaults: { mode: 'threshold', period: 'week', need: 15, perDay: 3, minutes: 5 },
  start(el, ctx) {
    let st = null;
    const U = KP.util, V = U.canvas(el), P = U.panel(el), c = V.c;
    const ROUND = 45, COL = ['#ef5350', '#ffca28', '#42a5f5', '#66bb6a', '#ab47bc'];
    let stopLoop, tx = null;
    const reset = () => { st = { x: V.W / 2, t: 0, score: 0, items: [], next: 0.5, pops: [], run: true }; tx = null; };
    const floorY = () => V.H - 70;
    function update(dt) {
      st.t += dt;
      if (st.t >= ROUND) return over();
      if (tx !== null) st.x += (tx - st.x) * Math.min(1, dt * 14);
      st.x = Math.max(40, Math.min(V.W - 40, st.x));
      st.next -= dt;
      if (st.next <= 0) {
        const star = Math.random() < 0.18;
        st.items.push({ x: 30 + Math.random() * (V.W - 60), y: -20, v: 110 + st.t * 2.2 + Math.random() * 30, star, col: COL[Math.floor(Math.random() * COL.length)], r: star ? 16 : 15 });
        st.next = 0.55 + Math.random() * 0.45;
      }
      const ny = floorY() - 62;
      for (const it of st.items) {
        it.y += it.v * dt;
        if (!it.got && it.y > ny - 18 && it.y < ny + 22 && Math.abs(it.x - st.x) < 46) {
          it.got = true; const p = it.star ? 3 : 1; st.score += p; st.pops.push({ x: it.x, y: ny - 10, t: 0.8, p });
        }
      }
      st.items = st.items.filter(i => !i.got && i.y < V.H + 30);
      st.pops.forEach(p => { p.t -= dt; p.y -= 50 * dt; }); st.pops = st.pops.filter(p => p.t > 0);
    }
    function drawSeal(x) {
      const fy = floorY();
      // 鼓台
      c.fillStyle = '#e53935'; c.fillRect(x - 40, fy - 18, 80, 18); c.fillStyle = '#fff'; c.fillRect(x - 40, fy - 13, 80, 4); c.fillStyle = '#c62828'; c.fillRect(x - 40, fy - 3, 80, 3);
      c.fillStyle = '#ffd54f'; c.beginPath(); c.ellipse(x, fy - 18, 40, 7, 0, 0, 7); c.fill();
      // 身體
      const g = c.createLinearGradient(0, fy - 80, 0, fy - 18); g.addColorStop(0, '#78909c'); g.addColorStop(1, '#b0bec5');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 30, fy - 20); c.quadraticCurveTo(x - 34, fy - 60, x - 8, fy - 74); c.quadraticCurveTo(x + 14, fy - 82, x + 22, fy - 64); c.quadraticCurveTo(x + 30, fy - 40, x + 26, fy - 20); c.closePath(); c.fill();
      c.fillStyle = '#cfd8dc'; c.beginPath(); c.ellipse(x - 2, fy - 38, 13, 16, 0, 0, 7); c.fill();
      // 鰭
      c.fillStyle = '#607d8b'; c.beginPath(); c.ellipse(x - 26, fy - 40, 6, 14, 0.6, 0, 7); c.ellipse(x + 24, fy - 40, 6, 14, -0.6, 0, 7); c.fill();
      // 頭
      c.fillStyle = '#90a4ae'; c.beginPath(); c.arc(x + 4, fy - 76, 16, 0, 7); c.fill();
      c.fillStyle = '#eceff1'; c.beginPath(); c.ellipse(x + 10, fy - 70, 9, 6, 0, 0, 7); c.fill();
      c.fillStyle = '#263238'; c.beginPath(); c.arc(x + 15, fy - 72, 3, 0, 7); c.fill();
      c.beginPath(); c.arc(x - 1, fy - 80, 2.6, 0, 7); c.arc(x + 10, fy - 81, 2.6, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, fy - 81, 0.9, 0, 7); c.arc(x + 11, fy - 82, 0.9, 0, 7); c.fill();
      c.strokeStyle = '#455a64'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 14, fy - 69); c.lineTo(x + 26, fy - 72); c.moveTo(x + 14, fy - 68); c.lineTo(x + 26, fy - 66); c.stroke();
      // 頂在鼻子上的接球盤
      c.fillStyle = '#ffca28'; c.beginPath(); c.ellipse(x, fy - 94, 34, 6, 0, 0, 7); c.fill(); c.fillStyle = '#ffb300'; c.fillRect(x - 2, fy - 94, 4, 6);
    }
    function frame(dt) {
      if (st.run) update(dt);
      const W = V.W, H = V.H, fy = floorY();
      const g = c.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.4, H); g.addColorStop(0, '#3949ab'); g.addColorStop(1, '#1a237e');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 60) { c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 30, 0); c.lineTo(W / 2 + (x - W / 2) * 2.2 + 30, H); c.lineTo(W / 2 + (x - W / 2) * 2.2, H); c.fill(); }
      c.fillStyle = '#c62828'; c.fillRect(0, fy, W, H - fy); c.fillStyle = '#ffd54f'; c.fillRect(0, fy, W, 5);
      for (const it of st.items) {
        if (it.star) { c.fillStyle = '#ffd600'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + it.y / 60, r = i % 2 ? 7 : it.r; c.lineTo(it.x + Math.cos(a) * r, it.y + Math.sin(a) * r); } c.fill(); }
        else { c.fillStyle = it.col; c.beginPath(); c.arc(it.x, it.y, it.r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(it.x - 5, it.y - 5, 4, 0, 7); c.fill(); }
      }
      drawSeal(st.x);
      c.textAlign = 'center'; c.font = '900 22px system-ui';
      st.pops.forEach(p => { c.fillStyle = `rgba(255,255,255,${p.t})`; c.fillText('+' + p.p, p.x, p.y); });
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '800 22px system-ui'; c.fillText(`${st.score} 分`, 14, 34);
      c.textAlign = 'right'; c.fillText(`${Math.max(0, Math.ceil(ROUND - st.t))} 秒`, W - 14, 34);
      if (st.t < 3 && st.run) { c.textAlign = 'center'; c.font = '700 18px system-ui'; c.fillText('手指左右滑動，接住彩球！', W / 2, H * 0.3); }
    }
    function over() {
      st.run = false; const r = ctx.report(st.score);
      P.show(`<h2>表演結束</h2><div class="big">${st.score}</div><p>得到 ${st.score} 分（星星 3 分）</p><p><b>${U.resultText(r, '分')}</b></p><button class="g-btn" data-go>再玩一次</button>`);
    }
    const px = e => e.clientX - V.cv.getBoundingClientRect().left;
    const pd = e => { if (e.target.closest && e.target.closest('.g-ov')) return; e.preventDefault(); tx = px(e); try { V.cv.setPointerCapture(e.pointerId); } catch (_) {} };
    const pm = e => { if (tx !== null) tx = px(e); };
    const pu = () => { tx = null; };
    const key = e => { if (!st || !st.run) return; if (e.code === 'ArrowLeft') st.x -= 30; if (e.code === 'ArrowRight') st.x += 30; };
    V.cv.addEventListener('pointerdown', pd); V.cv.addEventListener('pointermove', pm); V.cv.addEventListener('pointerup', pu); V.cv.addEventListener('pointercancel', pu);
    window.addEventListener('keydown', key);
    el.addEventListener('click', e => { if (e.target.closest('[data-go]')) { reset(); P.hide(); } });
    reset(); st.run = false;
    P.show(`<h2>小海豹接彩球</h2><p>手指在螢幕上<b>左右滑</b>，小海豹會跟著走。<br>接到彩球 1 分、星星 3 分，沒接到也不會輸！</p><p class="mute">${ctx.best() === undefined ? '還沒有紀錄' : '最高紀錄：' + ctx.best() + ' 分'}</p><button class="g-btn" data-go>開始</button>`);
    stopLoop = U.loop(frame);
    return () => { stopLoop(); V.stop(); window.removeEventListener('keydown', key); };
  }
});
