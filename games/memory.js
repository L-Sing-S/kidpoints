/* 小遊戲：翻牌記憶（範例，達標制） */
KP.registerGame({
  id: 'memory',
  name: '翻牌記憶',
  desc: '翻開兩張一樣的牌就配對成功，看看幾步能全部配完。',
  order: 'low', unit: '步',
  defaults: { mode: 'threshold', period: 'week', need: 20, perDay: 3, minutes: 5 },
  start(el, ctx) {
    const SYM = ['🍎', '🍌', '🍇', '🍓', '🍉', '🍒'];
    let cards, open, done, moves, lock, t, msg = '';
    const deal = () => {
      cards = [...SYM, ...SYM].map(s => ({ s, r: Math.random() })).sort((a, b) => a.r - b.r);
      open = []; done = 0; moves = 0; lock = false; msg = ''; draw();
    };
    const draw = () => {
      el.innerHTML = `<p class="g-info">步數 <b>${moves}</b>・配對 <b>${done} / ${SYM.length}</b></p>
        <div class="mem-grid">${cards.map((c, k) => `<button class="mem ${c.up ? 'up' : ''} ${c.ok ? 'ok' : ''}" data-k="${k}" aria-label="第 ${k + 1} 張">${c.up || c.ok ? c.s : ''}</button>`).join('')}</div>
        ${done === SYM.length ? `<div class="g-win">全部配對完成！共 ${moves} 步<span style="font-size:17px">${msg}</span><button class="g-btn" data-again>再玩一次</button></div>` : ''}`;
    };
    el.onclick = e => {
      if (e.target.closest('[data-again]')) return deal();
      const b = e.target.closest('.mem'); if (!b || lock) return;
      const c = cards[b.dataset.k]; if (c.up || c.ok) return;
      c.up = true; open.push(c);
      if (open.length < 2) return draw();
      moves++;
      const [a, d] = open;
      if (a.s === d.s) { a.ok = d.ok = true; a.up = d.up = false; open = []; done++; if (done === SYM.length) msg = KP.util.resultText(ctx.report(moves), '步'); draw(); }
      else { lock = true; draw(); t = setTimeout(() => { a.up = d.up = false; open = []; lock = false; draw(); }, 700); }
    };
    deal();
    return () => { clearTimeout(t); el.onclick = null; };
  }
});
