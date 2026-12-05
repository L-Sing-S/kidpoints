/* 小遊戲：打地鼠（範例，特殊遊戲・扣點制） */
KP.registerGame({
  id: 'mole',
  name: '打地鼠',
  desc: '地鼠冒出來就趕快點牠！每局 30 秒，看看能打到幾隻。',
  unit: '隻',
  defaults: { mode: 'cost', cost: 5, perDay: 2, minutes: 5 },
  start(el, ctx) {
    let score = 0, left = 30, cur = -1, best = ctx.best() || 0, tick, pop, running = false, msg = '';
    const draw = () => {
      el.innerHTML = `<p class="g-info">分數 <b id="ms">${score}</b>・剩 <b id="ml">${left}</b> 秒・最佳 <b>${best}</b></p>
        <div class="mole-grid">${Array.from({ length: 9 }, (_, i) => `<button class="hole" data-h="${i}" aria-label="洞 ${i + 1}"><span>🐹</span></button>`).join('')}</div>
        ${running ? '' : `<div class="g-win">${left === 0 ? `時間到！打到 ${score} 隻<span style="font-size:17px">${msg}</span>` : '準備好了嗎？'}<button class="g-btn" data-go>${left === 0 ? '再玩一局' : '開始'}</button></div>`}`;
    };
    const mark = () => el.querySelectorAll('.hole').forEach((h, i) => h.classList.toggle('up', i === cur));
    const next = () => {
      let n; do n = Math.floor(Math.random() * 9); while (n === cur);
      cur = n; mark(); pop = setTimeout(next, Math.max(450, 950 - score * 15));
    };
    const stop = () => { running = false; clearInterval(tick); clearTimeout(pop); cur = -1; msg = KP.util.resultText(ctx.report(score), '隻'); best = Math.max(best, score); draw(); };
    const go = () => {
      score = 0; left = 30; cur = -1; running = true; draw();
      tick = setInterval(() => { left--; const l = el.querySelector('#ml'); if (l) l.textContent = left; if (left <= 0) stop(); }, 1000);
      next();
    };
    el.onclick = e => {
      if (e.target.closest('[data-go]')) return go();
      const h = e.target.closest('.hole'); if (!h || !running) return;
      if (+h.dataset.h === cur) {
        score++; el.querySelector('#ms').textContent = score;
        cur = -1; mark(); clearTimeout(pop); pop = setTimeout(next, 250);
      }
    };
    draw();
    return () => { clearInterval(tick); clearTimeout(pop); el.onclick = null; };
  }
});
