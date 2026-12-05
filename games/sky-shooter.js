/* 小遊戲：星空小飛機（原創直向射擊遊戲）
 * 手指在螢幕上拖曳移動飛機，會自動發射子彈。 */
KP.registerGame({
  id: 'skyshooter',
  name: '星空小飛機',
  desc: '手指拖著小飛機移動，自動發射子彈打敗外星飛船！吃到星星子彈會變強。',
  unit: '分',
  defaults: { mode: 'cost', cost: 5, perDay: 2, minutes: 5 },
  start(el, ctx) {
    let st = null, stopLoop, drag = null;
    const U = KP.util, V = U.canvas(el, o => { if (st) { st.px = Math.min(st.px, o.W - 20); st.py = Math.min(st.py, o.H - 40); } }), P = U.panel(el), c = V.c;
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 2 + 0.5 }));
    const reset = () => {
      st = { px: V.W / 2, py: V.H - 90, lv: 1, lives: 3, hurt: 2, score: 0, t: 0, fire: 0, b: [], eb: [], en: [], pw: [], fx: [], spawn: 1, boss: 45, run: true };
    };
    const add = (o) => st.en.push(o);
    function spawnWave() {
      const W = V.W, diff = Math.min(1, st.t / 120), r = Math.random();
      if (r < 0.55) { const n = 3 + Math.floor(diff * 3), x0 = 40 + Math.random() * (W - 80); for (let i = 0; i < n; i++) add({ k: 'drone', x: x0, y: -30 - i * 40, hp: 1, r: 14, ph: i * 0.6, vy: 90 + diff * 50, sc: 10 }); }
      else if (r < 0.85) add({ k: 'fighter', x: 40 + Math.random() * (W - 80), y: -30, hp: 3, r: 18, vy: 60 + diff * 30, cd: 1.5, sc: 30 });
      else for (let i = 0; i < 2; i++) add({ k: 'rock', x: Math.random() * W, y: -40 - i * 60, hp: 5, r: 22, vy: 70, rot: Math.random() * 6, sc: 20 });
      st.spawn = Math.max(0.7, 1.8 - diff * 0.9);
    }
    function update(dt) {
      st.t += dt; st.hurt -= dt; st.fire -= dt; st.spawn -= dt; st.boss -= dt;
      const W = V.W, H = V.H;
      if (st.spawn <= 0) spawnWave();
      if (st.boss <= 0 && !st.en.some(e => e.k === 'boss')) { add({ k: 'boss', x: W / 2, y: -60, hp: 40 + Math.floor(st.t / 45) * 15, max: 0, r: 44, vy: 40, cd: 1, sc: 300 }); st.en[st.en.length - 1].max = st.en[st.en.length - 1].hp; st.boss = 55; }
      // 自動射擊
      if (st.fire <= 0) {
        st.fire = 0.17;
        const sp = [[0, 0]]; if (st.lv >= 2) sp.push([-10, -0.08], [10, 0.08]); if (st.lv >= 3) sp.push([-18, -0.2], [18, 0.2]);
        for (const [ox, a] of sp) st.b.push({ x: st.px + ox, y: st.py - 22, vx: Math.sin(a) * 600, vy: -Math.cos(a) * 600 });
      }
      st.b.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; }); st.b = st.b.filter(b => b.y > -20 && b.x > -20 && b.x < W + 20);
      st.eb.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; }); st.eb = st.eb.filter(b => b.y < H + 20 && b.y > -40 && b.x > -20 && b.x < W + 20);
      for (const e of st.en) {
        if (e.k === 'drone') { e.y += e.vy * dt; e.x += Math.sin(st.t * 3 + e.ph) * 70 * dt; }
        else if (e.k === 'fighter') { e.y += e.vy * dt; e.cd -= dt; if (e.cd <= 0 && e.y > 0) { e.cd = 2; const a = Math.atan2(st.py - e.y, st.px - e.x); st.eb.push({ x: e.x, y: e.y + 14, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 }); } }
        else if (e.k === 'rock') { e.y += e.vy * dt; e.rot += dt; }
        else if (e.k === 'boss') { if (e.y < 90) e.y += e.vy * dt; e.x = W / 2 + Math.sin(st.t * 0.8) * (W / 2 - 60); e.cd -= dt;
          if (e.cd <= 0) { e.cd = 1.6; for (let i = -2; i <= 2; i++) st.eb.push({ x: e.x, y: e.y + 30, vx: i * 45, vy: 150 }); } }
      }
      // 子彈命中
      for (const b of st.b) for (const e of st.en) if (!b.dead && e.hp > 0 && (b.x - e.x) ** 2 + (b.y - e.y) ** 2 < (e.r + 4) ** 2) {
        b.dead = true; e.hp--; e.flash = 0.06;
        if (e.hp <= 0) { st.score += e.sc; boom(e.x, e.y, e.k === 'boss' ? 40 : 12);
          if (e.k === 'boss') { for (let i = 0; i < 2; i++) st.pw.push({ x: e.x + (i ? 20 : -20), y: e.y }); }
          else if (e.k === 'fighter' && Math.random() < 0.35 || e.k === 'rock' && Math.random() < 0.15) st.pw.push({ x: e.x, y: e.y }); }
      }
      st.b = st.b.filter(b => !b.dead);
      st.en.forEach(e => { if (e.flash > 0) e.flash -= dt; });
      st.en = st.en.filter(e => e.hp > 0 && e.y < H + 60);
      st.pw.forEach(p => p.y += 90 * dt);
      st.pw = st.pw.filter(p => { if ((p.x - st.px) ** 2 + (p.y - st.py) ** 2 < 30 ** 2) { if (st.lv < 3) st.lv++; else st.score += 50; return false; } return p.y < H + 20; });
      st.fx.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.l -= dt; }); st.fx = st.fx.filter(f => f.l > 0);
      // 被打中
      if (st.hurt <= 0) {
        const hit = st.eb.some(b => (b.x - st.px) ** 2 + (b.y - st.py) ** 2 < 12 ** 2) || st.en.some(e => (e.x - st.px) ** 2 + (e.y - st.py) ** 2 < (e.r + 10) ** 2);
        if (hit) { st.lives--; st.hurt = 2; st.lv = Math.max(1, st.lv - 1); st.eb = []; boom(st.px, st.py, 18); if (st.lives <= 0) return gameOver(); }
      }
    }
    function boom(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 160; st.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.3 }); } }
    /* ---- 繪圖 ---- */
    function drawShip(x, y) {
      c.save(); c.translate(x, y);
      c.fillStyle = `rgba(255,${150 + Math.random() * 100 | 0},60,.9)`; c.beginPath(); c.moveTo(-6, 18); c.lineTo(0, 30 + Math.random() * 8); c.lineTo(6, 18); c.fill();
      c.fillStyle = '#1e88e5'; c.beginPath(); c.moveTo(0, -24); c.lineTo(26, 14); c.lineTo(8, 10); c.lineTo(0, 20); c.lineTo(-8, 10); c.lineTo(-26, 14); c.closePath(); c.fill();
      c.fillStyle = '#90caf9'; c.beginPath(); c.moveTo(0, -24); c.lineTo(9, 6); c.lineTo(0, 12); c.lineTo(-9, 6); c.closePath(); c.fill();
      c.fillStyle = '#fff59d'; c.beginPath(); c.ellipse(0, -6, 4, 8, 0, 0, 7); c.fill();
      c.restore();
    }
    function drawEnemy(e) {
      c.save(); c.translate(e.x, e.y);
      const fl = e.flash > 0;
      if (e.k === 'drone') { c.fillStyle = fl ? '#fff' : '#ab47bc'; c.beginPath(); c.ellipse(0, 0, 15, 9, 0, 0, 7); c.fill(); c.fillStyle = '#e1bee7'; c.beginPath(); c.arc(0, -4, 7, Math.PI, 0); c.fill(); }
      else if (e.k === 'fighter') { c.fillStyle = fl ? '#fff' : '#e53935'; c.beginPath(); c.moveTo(0, 20); c.lineTo(20, -12); c.lineTo(6, -6); c.lineTo(0, -18); c.lineTo(-6, -6); c.lineTo(-20, -12); c.closePath(); c.fill(); c.fillStyle = '#ffcdd2'; c.beginPath(); c.arc(0, 2, 5, 0, 7); c.fill(); }
      else if (e.k === 'rock') { c.rotate(e.rot); c.fillStyle = fl ? '#fff' : '#8d6e63'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, r = e.r * (0.8 + (i % 3) * 0.12); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#6d4c41'; c.beginPath(); c.arc(-5, -4, 5, 0, 7); c.arc(7, 6, 3, 0, 7); c.fill(); }
      else { c.fillStyle = fl ? '#fff' : '#5e35b1'; c.beginPath(); c.ellipse(0, 0, 56, 26, 0, 0, 7); c.fill(); c.fillStyle = '#b39ddb'; c.beginPath(); c.ellipse(0, -12, 26, 20, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#ffeb3b'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 20, 8, 4, 0, 7); c.fill(); }
        c.restore(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(20, 60, V.W - 40, 8); c.fillStyle = '#ff5252'; c.fillRect(20, 60, (V.W - 40) * e.hp / e.max, 8); return; }
      c.restore();
    }
    function frame(dt) {
      if (st.run) update(dt);
      const W = V.W, H = V.H;
      c.fillStyle = '#0b1026'; c.fillRect(0, 0, W, H);
      for (const s of stars) { const y = (s.y * H + st.t * 40 * s.s) % H; c.fillStyle = `rgba(255,255,255,${0.3 + s.s * 0.25})`; c.fillRect(s.x * W, y, s.s, s.s); }
      c.fillStyle = '#ffee58'; st.b.forEach(b => { c.fillRect(b.x - 2, b.y - 8, 4, 12); });
      c.fillStyle = '#ff8a80'; st.eb.forEach(b => { c.beginPath(); c.arc(b.x, b.y, 5, 0, 7); c.fill(); });
      st.en.forEach(drawEnemy);
      st.pw.forEach(p => { c.fillStyle = '#ffd600'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } c.fill(); });
      st.fx.forEach(f => { c.fillStyle = `rgba(255,${120 + f.l * 200 | 0},50,${Math.min(1, f.l * 2)})`; c.fillRect(f.x - 2, f.y - 2, 4, 4); });
      if (st.run && !(st.hurt > 0 && Math.floor(st.hurt * 10) % 2)) drawShip(st.px, st.py);
      c.fillStyle = '#fff'; c.font = '800 22px system-ui'; c.textAlign = 'left'; c.fillText(`${st.score} 分`, 14, 32);
      c.textAlign = 'right'; c.fillStyle = '#ff5252'; c.fillText('❤'.repeat(Math.max(0, st.lives)), W - 14, 32);
      c.font = '700 14px system-ui'; c.fillText(`火力 ${'★'.repeat(st.lv)}`, W - 14, 52);
      if (st.t < 3 && st.run) { c.textAlign = 'center'; c.font = '700 18px system-ui'; c.fillText('手指拖曳移動飛機', W / 2, H * 0.45); }
    }
    function gameOver() {
      st.run = false; const r = ctx.report(st.score);
      P.show(`<h2>任務結束</h2><div class="big">${st.score}</div><p>得到 ${st.score} 分</p><p><b>${U.resultText(r, '分')}</b></p><button class="g-btn" data-go>再飛一次</button>`);
    }
    const pos = e => { const r = V.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pd = e => { if (e.target.closest && e.target.closest('.g-ov')) return; e.preventDefault(); const p = pos(e); drag = { x: p.x, y: p.y, sx: st.px, sy: st.py }; try { V.cv.setPointerCapture(e.pointerId); } catch (_) {} };
    const pm = e => { if (!drag || !st.run) return; const p = pos(e); st.px = Math.max(20, Math.min(V.W - 20, drag.sx + (p.x - drag.x) * 1.2)); st.py = Math.max(40, Math.min(V.H - 30, drag.sy + (p.y - drag.y) * 1.2)); };
    const pu = () => { drag = null; };
    const keys = {}; const kd = e => { keys[e.code] = e.type === 'keydown'; };
    V.cv.addEventListener('pointerdown', pd); V.cv.addEventListener('pointermove', pm); V.cv.addEventListener('pointerup', pu); V.cv.addEventListener('pointercancel', pu);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', kd);
    const click = e => { if (e.target.closest('[data-go]')) { reset(); P.hide(); } };
    el.addEventListener('click', click);
    reset(); st.run = false;
    P.show(`<h2>星空小飛機</h2><p>手指按住螢幕拖曳，飛機會跟著移動，並自動發射子彈。<br>吃到黃色星星火力會變強，被打中 3 次就結束。</p><p class="mute">${ctx.best() === undefined ? '還沒有紀錄' : '最高紀錄：' + ctx.best() + ' 分'}</p><button class="g-btn" data-go>起飛</button>`);
    stopLoop = U.loop(dt => {
      if (st.run) { const k = 320 * dt; if (keys.ArrowLeft) st.px -= k; if (keys.ArrowRight) st.px += k; if (keys.ArrowUp) st.py -= k; if (keys.ArrowDown) st.py += k; st.px = Math.max(20, Math.min(V.W - 20, st.px)); st.py = Math.max(40, Math.min(V.H - 30, st.py)); }
      frame(dt);
    });
    return () => { stopLoop(); V.stop(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', kd); };
  }
});
