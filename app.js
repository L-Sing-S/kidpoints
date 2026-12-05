/* 集點樂園 — 主程式
 * 資料只存在這支手機的瀏覽器（localStorage），不會上傳任何地方。
 * 小遊戲以模組方式掛入：KP.registerGame({...})，見 README.md。 */
(() => {
'use strict';
const KEY = 'kidpoints.v1';
const GAMES = [];
const LOCK_MS = 5 * 60 * 1000;          // 家長模式閒置 5 分鐘自動上鎖
const GAME_DEF = { on: true, mode: 'threshold', period: 'week', need: 20, cost: 5, perDay: 3, minutes: 5, bonus: 1, bonusPerDay: 1 };
const WD = ['一', '二', '三', '四', '五', '六', '日'];
const PNAME = { week: '本週', month: '本月', half: '本半年', year: '今年' };
const PSHORT = { week: '週', month: '月', half: '半年', year: '年' };

/* ---------- 小工具 ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => ymd(new Date());
const color = (c, f) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : f;
const int = (v, lo, hi, f) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : f; };
const sgn = n => (n > 0 ? '+' : '') + n;
const wdName = d => WD[(d.getDay() + 6) % 7];

const ICON = {
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  stat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="12" rx="5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="15" r="1" fill="currentColor"/></svg>',
  rule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/></svg>',
  admin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>'
};

/* ---------- 資料 ---------- */
function defaults() {
  return {
    ver: 1, pin: '0000', pinChanged: false, lastBackup: null,
    kids: [{ id: 'k1', name: '小孩一', color: '#2f80ed' }, { id: 'k2', name: '小孩二', color: '#e8508a' }],
    cats: [
      { id: 'c1', name: '整理房間', icon: '🧹', pts: 2, color: '#22a06b', kids: [], on: true },
      { id: 'c2', name: '完成作業', icon: '📚', pts: 3, color: '#2f80ed', kids: [], on: true },
      { id: 'c3', name: '幫忙家事', icon: '🍽️', pts: 2, color: '#f2994a', kids: [], on: true },
      { id: 'c4', name: '早睡早起', icon: '⏰', pts: 1, color: '#9b51e0', kids: [], on: true },
      { id: 'c5', name: '閱讀 30 分鐘', icon: '📖', pts: 2, color: '#0aa6b8', kids: [], on: true },
      { id: 'c6', name: '不守約定', icon: '⚠️', pts: -2, color: '#e5484d', kids: [], on: true }
    ],
    games: {}, recs: [], plays: [], best: {}, gdata: {}
  };
}
function normalize(d) {
  const D = defaults();
  if (!d || typeof d !== 'object') return D;
  const o = {
    ver: 1,
    pin: /^\d{4,8}$/.test(d.pin || '') ? d.pin : '0000',
    pinChanged: !!d.pinChanged,
    lastBackup: typeof d.lastBackup === 'number' ? d.lastBackup : null,
    kids: Array.isArray(d.kids) && d.kids.length ? d.kids : D.kids,
    cats: Array.isArray(d.cats) ? d.cats : D.cats,
    games: d.games && typeof d.games === 'object' ? d.games : {},
    recs: Array.isArray(d.recs) ? d.recs : [],
    plays: Array.isArray(d.plays) ? d.plays : [],
    best: {}, gdata: d.gdata && typeof d.gdata === 'object' ? d.gdata : {}
  };
  if (d.best && typeof d.best === 'object') for (const k of Object.keys(d.best)) { const m = d.best[k]; if (!m || typeof m !== 'object') continue; o.best[k] = {}; for (const g of Object.keys(m)) if (Number.isFinite(Number(m[g]))) o.best[k][g] = Number(m[g]); }
  o.kids = o.kids.map((k, i) => ({ id: String(k.id || 'k' + uid()), name: String(k.name || '小孩' + (i + 1)).slice(0, 20), color: color(k.color, '#2f80ed') }));
  o.cats = o.cats.map(c => ({ id: String(c.id || uid()), name: String(c.name || '未命名').slice(0, 30), icon: String(c.icon || '⭐').slice(0, 4), pts: int(c.pts, -99, 99, 1), color: color(c.color, '#ff7a2f'), kids: Array.isArray(c.kids) ? c.kids.map(String) : [], on: c.on !== false }));
  o.recs = o.recs.filter(r => r && /^\d{4}-\d\d-\d\d$/.test(r.date) && Number.isFinite(Number(r.pts)))
    .map(r => ({ id: String(r.id || uid()), kid: String(r.kid), date: r.date, cat: String(r.cat || ''), n: String(r.n || ''), i: String(r.i || '').slice(0, 4), col: color(r.col, '#999999'), pts: Number(r.pts), ts: Number(r.ts) || 0 }));
  o.plays = o.plays.filter(p => p && /^\d{4}-\d\d-\d\d$/.test(p.date))
    .map(p => ({ id: String(p.id || uid()), kid: String(p.kid), game: String(p.game), date: p.date, ts: Number(p.ts) || 0, cost: Math.max(0, Number(p.cost) || 0) }));
  return o;
}
let S, REMOTE = false;
function load() {
  try { const t = localStorage.getItem(KEY); S = normalize(t ? JSON.parse(t) : null); }
  catch (e) { S = defaults(); setTimeout(() => toast('讀取資料失敗，已用預設值'), 300); }
}
function save() {
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('儲存失敗：手機空間不足或瀏覽器限制'); ok = false; }
  if (!REMOTE && window.KP_SYNC) { try { KP_SYNC.push(S); } catch (e) { console.error(e); } }
  return ok;
}
const gcfg = id => Object.assign({}, GAME_DEF, S.games[id] || {});
const kidById = id => S.kids.find(k => k.id === id);
const catsFor = kid => S.cats.filter(c => c.on && (!c.kids.length || c.kids.includes(kid)));

/* ---------- 期間與計分 ---------- */
function range(type, ref) {
  const d = parse(ref); let s, e, label;
  if (type === 'week') {
    s = addDays(d, -((d.getDay() + 6) % 7)); e = addDays(s, 7); const l = addDays(e, -1);
    label = `${s.getMonth() + 1}/${s.getDate()}（一）– ${l.getMonth() + 1}/${l.getDate()}（日）`;
  } else if (type === 'month') {
    s = new Date(d.getFullYear(), d.getMonth(), 1); e = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    label = `${s.getFullYear()} 年 ${s.getMonth() + 1} 月`;
  } else if (type === 'half') {
    const h = d.getMonth() < 6 ? 0 : 6; s = new Date(d.getFullYear(), h, 1); e = new Date(d.getFullYear(), h + 6, 1);
    label = `${d.getFullYear()} ${h ? '下' : '上'}半年（${h + 1}–${h + 6} 月）`;
  } else {
    s = new Date(d.getFullYear(), 0, 1); e = new Date(d.getFullYear() + 1, 0, 1); label = `${d.getFullYear()} 年`;
  }
  return { s: ymd(s), e: ymd(e), sd: s, ed: e, label };
}
function shiftRef(type, ref, n) {
  const d = parse(ref);
  if (type === 'week') return ymd(addDays(d, 7 * n));
  if (type === 'month') return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1));
  if (type === 'half') return ymd(new Date(d.getFullYear(), d.getMonth() + 6 * n, 1));
  return ymd(new Date(d.getFullYear() + n, 0, 1));
}
const recsOf = (kid, s, e) => S.recs.filter(r => r.kid === kid && (!s || r.date >= s) && (!e || r.date < e));
const sum = a => a.reduce((t, r) => t + r.pts, 0);
const earned = (kid, s, e) => sum(recsOf(kid, s, e));
const spent = kid => S.plays.filter(p => p.kid === kid).reduce((t, p) => t + p.cost, 0);
const avail = kid => earned(kid) - spent(kid);

/* ---------- 畫面狀態 ---------- */
const ui = { kid: null, tab: 'cal', month: null, st: 'week', sref: today(), until: 0, day: null };
const app = () => document.getElementById('app');
const isParent = () => Date.now() < ui.until;
const touch = () => { if (isParent()) ui.until = Date.now() + LOCK_MS; };
setInterval(() => { if (ui.until && !isParent()) { ui.until = 0; if (ui.kid) render(); } }, 15000);

let tT;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 1800); }

/* ---------- 面板 ---------- */
let sheetEl = null;
function openSheet(title, body, keep) {
  if (keep && sheetEl) { sheetEl.querySelector('.sh h3').textContent = title; sheetEl.querySelector('.sb').innerHTML = body; return; }
  closeSheet();
  sheetEl = document.createElement('div'); sheetEl.className = 'sheet';
  sheetEl.innerHTML = `<div role="dialog" aria-modal="true"><div class="sh"><h3>${esc(title)}</h3><button class="x" data-a="close" aria-label="關閉">×</button></div><div class="sb">${body}</div></div>`;
  sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); });
  document.body.appendChild(sheetEl);
}
function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; } ui.day = null; ui.ask = null; }
function ask(title, msg, okLabel, fn, bad) {
  openSheet(title, `<p>${msg}</p><div class="row"><button class="btn ghost" data-a="close">取消</button><button class="btn ${bad ? 'bad' : ''}" data-a="askok">${esc(okLabel)}</button></div>`);
  ui.ask = fn;
}
function askPin(after) {
  openSheet('家長解鎖', `<form class="pinpad" id="pinf"><p class="mute">輸入家長密碼${S.pinChanged ? '' : '（預設 0000，請到管理頁更改）'}</p>
    <input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="家長密碼">
    <div class="row"><button class="btn" type="submit">解鎖</button></div></form>`);
  const f = document.getElementById('pinf'), inp = document.getElementById('pin');
  setTimeout(() => inp.focus(), 50);
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (inp.value === S.pin) { ui.until = Date.now() + LOCK_MS; closeSheet(); toast('家長模式已開啟（5 分鐘）'); render(); if (after) after(); }
    else { inp.value = ''; toast('密碼錯誤'); }
  });
}

/* ---------- 選名字 ---------- */
function renderPick() {
  const t = today(), w = range('week', t);
  app().innerHTML = `<section class="pick"><h1>集點樂園</h1><p>你是誰呢？點自己的名字</p>
    <div class="kids">${S.kids.map(k => `<button class="kidbtn" data-a="kid" data-id="${esc(k.id)}" style="--kc:${k.color}">
      <span class="av">${esc(k.name.slice(0, 1))}</span><span><b>${esc(k.name)}</b><small>本週 ${earned(k.id, w.s, w.e)} 點 · 可用 ${avail(k.id)} 點</small></span></button>`).join('')}</div>
    <p class="note">家長可在「管理」頁修改名字與計分方式。</p></section>`;
}

/* ---------- 主畫面 ---------- */
const TABS = [['cal', '月曆'], ['stat', '統計'], ['game', '遊戲'], ['rule', '規則'], ['admin', '管理']];
function render() {
  const k = kidById(ui.kid);
  if (!k) { ui.kid = null; return renderPick(); }
  document.documentElement.style.setProperty('--kc', k.color);
  const w = range('week', today());
  app().innerHTML = `<header class="top">
      <button class="who" data-a="pick"><span class="av">${esc(k.name.slice(0, 1))}</span><b>${esc(k.name)}</b><span class="sw">換人</span></button>
      <div class="chip"><small>本週</small><b>${earned(k.id, w.s, w.e)}</b></div>
      <div class="chip"><small>可用</small><b>${avail(k.id)}</b></div>
      <button class="lock ${isParent() ? 'on' : ''}" data-a="lock" aria-label="${isParent() ? '家長模式開啟中，點一下上鎖' : '家長解鎖'}">${isParent() ? ICON.unlock : ICON.lock}</button>
    </header>
    <main>${VIEW[ui.tab]()}</main>
    <nav class="tabs">${TABS.map(([id, n]) => `<button data-a="tab" data-t="${id}" class="${ui.tab === id ? 'on' : ''}">${ICON[id]}${n}</button>`).join('')}</nav>`;
}

/* 月曆 */
function vCal() {
  const m = ui.month, y = m.getFullYear(), mo = m.getMonth(), t = today();
  const lead = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
  const rs = recsOf(ui.kid, ymd(new Date(y, mo, 1)), ymd(new Date(y, mo + 1, 1)));
  const by = {}; rs.forEach(r => (by[r.date] = by[r.date] || []).push(r));
  let cells = '<div class="cell empty"></div>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const ds = ymd(new Date(y, mo, d)), list = by[ds] || [], net = sum(list);
    const dots = [...new Set(list.map(r => r.col))].slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('');
    cells += `<button class="cell ${ds === t ? 'today' : ''} ${ds > t ? 'future' : ''}" data-a="day" data-d="${ds}" aria-label="${mo + 1}月${d}日 ${list.length ? net + '點' : ''}">
      <span class="dn">${d}</span>${list.length ? `<span class="net ${net < 0 ? 'neg' : ''}">${sgn(net)}</span><span class="dots">${dots}</span>` : ''}</button>`;
  }
  const isNow = y === new Date().getFullYear() && mo === new Date().getMonth();
  return `<section class="card"><div class="mh"><button data-a="mon" data-n="-1" aria-label="上個月">‹</button><h2>${y} 年 ${mo + 1} 月</h2><button data-a="mon" data-n="1" aria-label="下個月">›</button></div>
    <div class="wd">${WD.map(w => `<span>${w}</span>`).join('')}</div><div class="grid">${cells}</div>
    <div class="msum"><span>本月合計 <b class="${sum(rs) < 0 ? 'neg' : ''}">${sum(rs)}</b> 點 · ${rs.length} 筆</span>${isNow ? '' : '<button class="btn ghost" data-a="thismon">回到本月</button>'}</div></section>
    <p class="mute" style="text-align:center">點日期可查看當天紀錄${isParent() ? '、加點或扣點' : '；家長解鎖後才能加點'}</p>`;
}
function drawDay() {
  const ds = ui.day; if (!ds) return;
  const d = parse(ds), list = recsOf(ui.kid, ds, ymd(addDays(d, 1))).sort((a, b) => a.ts - b.ts), net = sum(list), p = isParent();
  const ents = list.length ? list.map(r => `<div class="ent"><span class="ic">${esc(r.i)}</span><span class="nm">${esc(r.n)}</span>
      <span class="pt ${r.pts < 0 ? 'neg' : 'pos'}">${sgn(r.pts)}</span>${p ? `<button class="del" data-a="delrec" data-id="${esc(r.id)}" aria-label="刪除">✕</button>` : ''}</div>`).join('')
    : '<p class="mute">這天還沒有紀錄</p>';
  let add = '';
  if (ds > today()) add = '<p class="mute">未來的日期不能加點</p>';
  else if (p) add = `<h4>點一下加入</h4><div class="catgrid">${catsFor(ui.kid).map(c => `<button class="catb" style="--c:${c.color}" data-a="addrec" data-c="${esc(c.id)}">
      <span class="ic">${esc(c.icon)}</span><span class="nm">${esc(c.name)}</span><b class="${c.pts < 0 ? 'neg' : 'pos'}">${sgn(c.pts)}</b></button>`).join('') || '<p class="mute">沒有可用的點數類型，請到管理頁新增</p>'}</div>`;
  else add = '<div class="row"><button class="btn" data-a="unlockday">家長解鎖以加點</button></div>';
  const k = kidById(ui.kid);
  const same = ui.day === ds && sheetEl;
  openSheet(`${d.getMonth() + 1}/${d.getDate()}（${wdName(d)}）${k ? k.name : ''}　合計 ${sgn(net)}`, add + `<h4 style="margin:16px 0 8px">當天紀錄</h4>` + ents, same);
  ui.day = ds;
}

/* 統計 */
function vStat() {
  const t = ui.st, r = range(t, ui.sref), pr = range(t, shiftRef(t, ui.sref, -1)), k = ui.kid;
  const rs = recsOf(k, r.s, r.e), tot = sum(rs), ptot = earned(k, pr.s, pr.e), diff = tot - ptot;
  const plus = rs.filter(x => x.pts > 0).reduce((a, x) => a + x.pts, 0), minus = rs.filter(x => x.pts < 0).reduce((a, x) => a + x.pts, 0);
  const isCur = today() >= r.s && today() < r.e;
  // 趨勢
  let bk = [];
  if (t === 'week' || t === 'month') {
    for (let d = r.sd; d < r.ed; d = addDays(d, 1)) { const ds = ymd(d); bk.push({ l: t === 'week' ? wdName(d) : String(d.getDate()), v: sum(rs.filter(x => x.date === ds)) }); }
  } else {
    const n = t === 'half' ? 6 : 12;
    for (let i = 0; i < n; i++) { const a = new Date(r.sd.getFullYear(), r.sd.getMonth() + i, 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 1);
      bk.push({ l: (a.getMonth() + 1) + '月', v: sum(rs.filter(x => x.date >= ymd(a) && x.date < ymd(b))) }); }
  }
  const mx = Math.max(1, ...bk.map(b => Math.abs(b.v)));
  const step = bk.length > 12 ? 5 : 1;
  // 類別
  const g = {}; rs.forEach(x => { const id = x.cat || x.n; (g[id] = g[id] || { n: x.n, i: x.i, col: x.col, v: 0, c: 0 }); g[id].v += x.pts; g[id].c++; });
  const cs = Object.values(g).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), cmx = Math.max(1, ...cs.map(c => Math.abs(c.v)));
  return `<div class="seg">${['week', 'month', 'half', 'year'].map(x => `<button data-a="st" data-t="${x}" class="${t === x ? 'on' : ''}">${PSHORT[x]}</button>`).join('')}</div>
    <div class="nav"><button data-a="sref" data-n="-1" aria-label="上一期">‹</button><h3>${r.label}${isCur ? '' : ''}</h3><button data-a="sref" data-n="1" aria-label="下一期">›</button></div>
    <section class="card"><div class="hero"><span class="big">${tot}</span><span><b>點</b><br><span class="mute">${isCur ? PNAME[t] + '累積' : '這段期間累積'}・比上期 <b class="${diff < 0 ? 'neg' : 'pos'}">${sgn(diff)}</b></span></span></div>
      <div class="kv"><div><small>加分</small><b class="pos">+${plus}</b></div><div><small>扣分</small><b class="neg">${minus}</b></div><div><small>歷史累積</small><b>${earned(k)}</b></div><div><small>可用點數</small><b>${avail(k)}</b></div></div>
      ${isCur ? '' : '<div class="row"><button class="btn ghost" data-a="stnow">回到' + PNAME[t] + '</button></div>'}</section>
    <section class="card"><h3 style="font-size:17px">每${t === 'week' || t === 'month' ? '日' : '月'}點數</h3>
      <div class="bars">${bk.map(b => `<div class="b" title="${b.l}：${b.v}"><i class="${b.v < 0 ? 'neg' : ''}" style="height:${Math.abs(b.v) / mx * 100}%"></i></div>`).join('')}</div>
      <div class="blab">${bk.map((b, i) => `<span>${i % step === 0 ? b.l : ''}</span>`).join('')}</div></section>
    <section class="card"><h3 style="font-size:17px">各類型點數</h3>${cs.length ? cs.map(c => `<div class="crow"><span class="ic">${esc(c.i)}</span>
      <div><div>${esc(c.n)} <span class="mute">× ${c.c}</span></div><div class="tr"><i style="width:${Math.abs(c.v) / cmx * 100}%;background:${c.col}"></i></div></div>
      <b class="${c.v < 0 ? 'neg' : 'pos'}">${sgn(c.v)}</b></div>`).join('') : '<p class="mute">這段期間還沒有點數</p>'}</section>`;
}

/* 遊戲 */
function gameState(g) {
  const c = gcfg(g.id), k = ui.kid, n = S.plays.filter(p => p.kid === k && p.game === g.id && p.date === today()).length;
  const st = { c, n };
  if (c.mode === 'threshold') { const r = range(c.period, today()); st.have = earned(k, r.s, r.e); st.need = c.need; st.label = `${PNAME[c.period]}累積 ${st.have} / ${c.need} 點`; st.ok = st.have >= c.need; st.why = st.ok ? '已達標，可以玩！' : `還差 ${c.need - st.have} 點`; }
  else { st.have = avail(k); st.need = c.cost; st.label = `可用 ${st.have} 點，每次扣 ${c.cost} 點`; st.ok = st.have >= c.cost; st.why = st.ok ? `玩一次扣 ${c.cost} 點` : `可用點數不夠，還差 ${c.cost - st.have} 點`; }
  if (c.perDay > 0 && n >= c.perDay) { st.ok = false; st.why = `今天已經玩了 ${n} 次，明天再來`; }
  return st;
}
function vGame() {
  const list = GAMES.filter(g => gcfg(g.id).on);
  if (!list.length) return '<section class="card"><p class="mute">目前沒有開放的小遊戲，請家長到管理頁開啟。</p></section>';
  return list.map(g => { const s = gameState(g), c = s.c;
    return `<section class="card game"><h3>${esc(g.name)}<span class="tag ${c.mode === 'cost' ? 'cost' : ''}">${c.mode === 'cost' ? '特殊・扣點' : '達標就能玩'}</span></h3>
      <p class="mute" style="margin:0">${esc(g.desc || '')}</p>
      <div class="prog"><i style="width:${Math.min(100, Math.max(0, s.have) / Math.max(1, s.need) * 100)}%"></i></div>
      <div class="mute">${s.label}<br>今天 ${s.n}${c.perDay > 0 ? ' / ' + c.perDay : ''} 次・${c.minutes > 0 ? '每次 ' + c.minutes + ' 分鐘' : '不限時間'}<br>${bestText(g)}${c.bonus > 0 ? `・破紀錄 +${c.bonus} 點` : ''}</div>
      <button class="btn" data-a="play" data-g="${esc(g.id)}" ${s.ok ? '' : 'disabled'}>${s.ok ? '開始玩' : esc(s.why)}</button></section>`; }).join('');
}
let gx = null;
function startGame(g) {
  const s = gameState(g); if (!s.ok) return toast(s.why);
  const c = s.c, k = kidById(ui.kid);
  S.plays.push({ id: uid(), kid: ui.kid, game: g.id, date: today(), ts: Date.now(), cost: c.mode === 'cost' ? c.cost : 0 });
  save();
  const el = document.createElement('div'); el.className = 'gx';
  el.innerHTML = `<header><b>${esc(g.name)}</b><span class="tm" id="gtm"></span><button class="btn ghost" data-a="gend">結束</button></header><div class="gbody"></div>`;
  document.body.appendChild(el);
  const end = Date.now() + c.minutes * 60000, tm = el.querySelector('#gtm');
  gx = { el, cleanup: null, timer: null };
  const tick = () => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); tm.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`; if (left <= 0) endGame('時間到！下次再玩'); };
  if (c.minutes > 0) { tick(); gx.timer = setInterval(tick, 500); }
  const body = el.querySelector('.gbody');
  const ctx = { kidName: k ? k.name : '', end: () => endGame(), report: v => reportScore(g, v), best: () => getBest(g), load: () => { const m = S.gdata[ui.kid] || {}; return m[g.id] ? JSON.parse(JSON.stringify(m[g.id])) : null; }, save: o => { (S.gdata[ui.kid] = S.gdata[ui.kid] || {})[g.id] = o; save(); } };
  try { gx.cleanup = g.start(body, ctx) || null; }
  catch (e) { console.error(e); endGame('遊戲載入失敗'); }
  if (c.mode === 'cost') toast(`已扣 ${c.cost} 點，玩得開心！`);
}
const getBest = g => (S.best[ui.kid] || {})[g.id];
const bestText = g => { const b = getBest(g); return b === undefined ? '還沒有紀錄' : `最高紀錄 ${b} ${g.unit}`; };
function reportScore(g, v) {
  v = Number(v); if (!Number.isFinite(v) || !ui.kid) return null;
  const k = ui.kid, c = gcfg(g.id), m = (S.best[k] = S.best[k] || {}), prev = m[g.id];
  if (prev === undefined) { m[g.id] = v; save(); toast(`建立第一筆紀錄：${v} ${g.unit}`); return { first: true, best: v, bonus: 0 }; }
  const better = g.order === 'low' ? v < prev : v > prev;
  if (!better) return { best: prev, bonus: 0 };
  m[g.id] = v; let bonus = 0;
  const cat = '__rec:' + g.id, used = S.recs.filter(r => r.kid === k && r.cat === cat && r.date === today()).length;
  if (c.bonus > 0 && (c.bonusPerDay === 0 || used < c.bonusPerDay)) {
    bonus = c.bonus;
    S.recs.push({ id: uid(), kid: k, date: today(), cat, n: '破紀錄：' + g.name, i: '🏆', col: '#f5a623', pts: bonus, ts: Date.now() });
  }
  save(); toast(bonus ? `破紀錄！${v} ${g.unit}，獲得 +${bonus} 點` : `破紀錄！${v} ${g.unit}（今天的破紀錄獎勵已領完）`);
  return { newBest: true, prev, best: v, bonus };
}
function endGame(msg) {
  if (!gx) return; const g = gx; gx = null; pendingRefresh = false;
  clearInterval(g.timer); try { g.cleanup && g.cleanup(); } catch (e) {}
  g.el.remove(); render(); if (msg) toast(msg);
}

/* 規則 */
function vRule() {
  const k = ui.kid, cs = catsFor(k), gs = GAMES.filter(g => gcfg(g.id).on);
  return `<section class="card"><h3 style="margin-bottom:6px">怎麼得到點數</h3><table><thead><tr><th></th><th>項目</th><th style="text-align:right">點數</th></tr></thead><tbody>
      ${cs.filter(c => c.pts >= 0).map(c => `<tr><td style="width:34px;font-size:20px">${esc(c.icon)}</td><td>${esc(c.name)}</td><td class="n pos">${sgn(c.pts)}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">尚未設定</td></tr>'}</tbody></table></section>
    ${cs.some(c => c.pts < 0) ? `<section class="card"><h3 style="margin-bottom:6px">會被扣點的事</h3><table><tbody>
      ${cs.filter(c => c.pts < 0).map(c => `<tr><td style="width:34px;font-size:20px">${esc(c.icon)}</td><td>${esc(c.name)}</td><td class="n neg">${c.pts}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section class="card"><h3 style="margin-bottom:6px">小遊戲規則</h3>${gs.length ? `<table><tbody>${gs.map(g => { const c = gcfg(g.id);
      return `<tr><td><b>${esc(g.name)}</b><br><span class="mute">${c.mode === 'cost' ? `每玩一次扣 ${c.cost} 點` : `${PNAME[c.period]}累積滿 ${c.need} 點就能玩，不扣點`}<br>${c.perDay > 0 ? `每天最多 ${c.perDay} 次` : '每天不限次數'}・${c.minutes > 0 ? `每次 ${c.minutes} 分鐘` : '不限時間'}<br>${c.bonus > 0 ? `打破自己的紀錄 +${c.bonus} 點（${c.bonusPerDay > 0 ? `每天最多 ${c.bonusPerDay} 次` : '不限次數'}；第一次玩只建立紀錄）` : '破紀錄沒有獎勵'}<br>${bestText(g)}</span></td></tr>`; }).join('')}</tbody></table>` : '<p class="mute">目前沒有開放的小遊戲</p>'}</section>
    <section class="card"><h3 style="margin-bottom:6px">點數怎麼算</h3>
      <p style="margin:0 0 8px"><b>累積點數</b>：做到的加分減掉被扣的分。用在統計和「達標就能玩」的遊戲，玩遊戲不會讓它變少。</p>
      <p style="margin:0 0 8px"><b>可用點數</b>：全部累積點數，減掉玩特殊遊戲花掉的點數。</p>
      <p class="mute" style="margin:0">統計期間：週＝週一到週日；月＝每月 1 日到月底；半年＝1–6 月、7–12 月；年＝1–12 月。</p></section>`;
}

/* 管理 */
function vAdmin() {
  if (!isParent()) return `<section class="card"><h3 style="margin-bottom:8px">家長專區</h3><p class="mute">需要家長密碼才能修改設定。</p><button class="btn" data-a="lock">輸入密碼</button></section>`;
  const kidChk = c => S.kids.map(k => `<label><input type="checkbox" data-f="ckid" data-id="${esc(c.id)}" data-k="${esc(k.id)}" ${!c.kids.length || c.kids.includes(k.id) ? 'checked' : ''}>${esc(k.name)}</label>`).join('');
  const bk = S.lastBackup ? new Date(S.lastBackup).toLocaleDateString('zh-TW') : '從未備份';
  return `${S.pinChanged ? '' : '<p class="warn">目前仍是預設密碼 0000，建議先到最下方更改。</p>'}
    <section class="card sec"><h3>小孩</h3>${S.kids.map(k => `<div class="ed" style="--c:${k.color}"><div class="l2">
        <label>顏色<input type="color" value="${k.color}" data-f="kcolor" data-id="${esc(k.id)}"></label>
        <label>名字<input value="${esc(k.name)}" maxlength="20" data-f="kname" data-id="${esc(k.id)}"></label></div>
        ${S.kids.length > 1 ? `<button class="btn ghost" data-a="delkid" data-id="${esc(k.id)}">刪除這位小孩</button>` : ''}</div>`).join('')}
      <button class="btn ghost" data-a="addkid">＋ 新增小孩</button></section>
    <section class="card sec"><h3>點數類型（兩位共用）</h3><p class="mute" style="margin-top:-6px">負數就是扣點。修改點數只影響之後新增的紀錄。</p>
      ${S.cats.map(c => `<div class="ed" style="--c:${c.color}">
        <div class="l2"><label>圖示<input value="${esc(c.icon)}" maxlength="4" data-f="cicon" data-id="${esc(c.id)}"></label><label>名稱<input value="${esc(c.name)}" maxlength="30" data-f="cname" data-id="${esc(c.id)}"></label></div>
        <div class="l3"><label>點數<input type="number" inputmode="numeric" min="-99" max="99" value="${c.pts}" data-f="cpts" data-id="${esc(c.id)}"></label><label>顏色<input type="color" value="${c.color}" data-f="ccolor" data-id="${esc(c.id)}"></label>
          <label>狀態<select data-f="con" data-id="${esc(c.id)}"><option value="1" ${c.on ? 'selected' : ''}>使用中</option><option value="0" ${c.on ? '' : 'selected'}>停用</option></select></label></div>
        <div class="chk"><span class="mute">適用：</span>${kidChk(c)}</div>
        <button class="btn ghost" data-a="delcat" data-id="${esc(c.id)}">刪除</button></div>`).join('')}
      <button class="btn ghost" data-a="addcat">＋ 新增點數類型</button></section>
    <section class="card sec"><h3>小遊戲設定</h3>${GAMES.map(g => { const c = gcfg(g.id), id = esc(g.id); return `<div class="ed">
        <b>${esc(g.name)}</b>
        <div class="l3"><label>開放<select data-f="gon" data-id="${id}"><option value="1" ${c.on ? 'selected' : ''}>開放</option><option value="0" ${c.on ? '' : 'selected'}>關閉</option></select></label>
          <label>規則<select data-f="gmode" data-id="${id}"><option value="threshold" ${c.mode === 'threshold' ? 'selected' : ''}>達標制</option><option value="cost" ${c.mode === 'cost' ? 'selected' : ''}>扣點制</option></select></label>
          ${c.mode === 'cost' ? `<label>每次扣點<input type="number" inputmode="numeric" min="1" max="999" value="${c.cost}" data-f="gcost" data-id="${id}"></label>`
            : `<label>達標點數<input type="number" inputmode="numeric" min="0" max="9999" value="${c.need}" data-f="gneed" data-id="${id}"></label>`}</div>
        <div class="l3">${c.mode === 'cost' ? '<span></span>' : `<label>計算期間<select data-f="gper" data-id="${id}">${['week', 'month', 'half', 'year'].map(p => `<option value="${p}" ${c.period === p ? 'selected' : ''}>${PNAME[p]}</option>`).join('')}</select></label>`}
          <label>每天次數<input type="number" inputmode="numeric" min="0" max="99" value="${c.perDay}" data-f="gday" data-id="${id}"></label>
          <label>每次分鐘<input type="number" inputmode="numeric" min="0" max="120" value="${c.minutes}" data-f="gmin" data-id="${id}"></label></div>
        <div class="l3"><label>破紀錄獎勵<input type="number" inputmode="numeric" min="0" max="99" value="${c.bonus}" data-f="gbonus" data-id="${id}"></label><label>獎勵每天上限<input type="number" inputmode="numeric" min="0" max="99" value="${c.bonusPerDay}" data-f="gbday" data-id="${id}"></label><span></span></div>
        <span class="mute">次數、分鐘、上限填 0 代表不限制；破紀錄獎勵填 0 代表關閉</span></div>`; }).join('') || '<p class="mute">沒有安裝小遊戲</p>'}</section>
    ${window.KP_SYNC ? KP_SYNC.adminHTML() : ''}
    <section class="card sec"><h3>資料備份</h3><p class="mute" style="margin-top:-6px">${window.KP_SYNC && KP_SYNC.isOn() ? '已開啟雲端同步，備份檔可當作額外保險' : '資料只存在這支手機'}。上次備份：${bk}</p>
      <div class="row"><button class="btn" data-a="export">下載備份檔</button><button class="btn ghost" data-a="import">從備份還原</button></div>
      <input type="file" id="impf" accept=".json,application/json" class="hidden"></section>
    <section class="card sec"><h3>家長密碼</h3><form id="pinchg" class="row" style="margin-top:0"><input id="np" type="password" inputmode="numeric" maxlength="8" placeholder="新密碼 4–8 位數字" style="flex:1" aria-label="新密碼"><button class="btn" type="submit">更改</button></form></section>
    <section class="card sec"><h3>清除資料</h3><div class="row"><button class="btn ghost" data-a="clearrec">只清除點數與遊戲紀錄</button><button class="btn bad" data-a="reset">全部重設</button></div></section>`;
}
const VIEW = { cal: vCal, stat: vStat, game: vGame, rule: vRule, admin: vAdmin };

/* ---------- 事件 ---------- */
const A = {
  kid: el => { ui.kid = el.dataset.id; ui.tab = 'cal'; ui.month = new Date(); ui.sref = today(); render(); window.scrollTo(0, 0); },
  pick: () => { ui.kid = null; renderPick(); },
  tab: el => { ui.tab = el.dataset.t; render(); window.scrollTo(0, 0); },
  lock: () => { if (isParent()) { ui.until = 0; toast('已上鎖'); render(); } else askPin(); },
  close: closeSheet,
  askok: () => { const f = ui.ask; closeSheet(); if (f) f(); },
  mon: el => { const n = +el.dataset.n; ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + n, 1); render(); },
  thismon: () => { ui.month = new Date(); render(); },
  day: el => { ui.day = el.dataset.d; drawDay(); },
  unlockday: () => { const d = ui.day; askPin(() => { ui.day = d; drawDay(); }); },
  addrec: el => {
    if (!isParent()) return askPin();
    const c = S.cats.find(x => x.id === el.dataset.c); if (!c || !ui.day) return;
    S.recs.push({ id: uid(), kid: ui.kid, date: ui.day, cat: c.id, n: c.name, i: c.icon, col: c.color, pts: c.pts, ts: Date.now() });
    if (save()) toast(`${sgn(c.pts)}　${c.name}`);
    const d = ui.day; render(); ui.day = d; drawDay();
  },
  delrec: el => {
    if (!isParent()) return;
    const d = ui.day; S.recs = S.recs.filter(r => r.id !== el.dataset.id); save(); render(); ui.day = d; drawDay(); toast('已刪除');
  },
  st: el => { ui.st = el.dataset.t; ui.sref = today(); render(); },
  sref: el => { ui.sref = shiftRef(ui.st, ui.sref, +el.dataset.n); render(); },
  stnow: () => { ui.sref = today(); render(); },
  play: el => {
    const g = GAMES.find(x => x.id === el.dataset.g); if (!g) return;
    const s = gameState(g); if (!s.ok) return toast(s.why);
    if (s.c.mode === 'cost') ask('要開始玩嗎？', `玩一次「${esc(g.name)}」會扣 <b>${s.c.cost}</b> 點，扣完剩 ${s.have - s.c.cost} 點。`, '扣點開始', () => startGame(g));
    else startGame(g);
  },
  gend: () => endGame(),
  addkid: () => { S.kids.push({ id: 'k' + uid(), name: '小孩' + (S.kids.length + 1), color: '#22a06b' }); save(); render(); },
  delkid: el => { const k = kidById(el.dataset.id); if (!k) return;
    ask('刪除小孩', `確定刪除「${esc(k.name)}」？他的點數與遊戲紀錄也會一起刪除。`, '刪除', () => {
      S.kids = S.kids.filter(x => x.id !== k.id); S.recs = S.recs.filter(r => r.kid !== k.id); S.plays = S.plays.filter(p => p.kid !== k.id);
      S.cats.forEach(c => c.kids = c.kids.filter(x => x !== k.id)); save(); if (ui.kid === k.id) ui.kid = S.kids[0].id; render(); }, true); },
  addcat: () => { S.cats.push({ id: 'c' + uid(), name: '新項目', icon: '⭐', pts: 1, color: '#ff7a2f', kids: [], on: true }); save(); render(); },
  delcat: el => { const c = S.cats.find(x => x.id === el.dataset.id); if (!c) return;
    ask('刪除點數類型', `確定刪除「${esc(c.name)}」？已經記錄的點數會保留。若只是暫時不用，可以改成「停用」。`, '刪除', () => { S.cats = S.cats.filter(x => x.id !== c.id); save(); render(); }, true); },
  export: () => {
    S.lastBackup = Date.now(); save();
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `集點備份-${today().replace(/-/g, '')}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('備份檔已下載到「下載」資料夾'); render();
  },
  import: () => document.getElementById('impf').click(),
  clearrec: () => ask('清除紀錄', '會刪除所有小孩的點數與遊戲紀錄，名字和設定會保留。' + (window.KP_SYNC && KP_SYNC.isOn() ? '<b>所有手機都會一起清除。</b>' : '') + '建議先下載備份。', '清除', () => { S.recs = []; S.plays = []; save(); render(); toast('已清除'); }, true),
  reset: () => ask('全部重設', '所有資料、設定與密碼都會回到初始狀態，無法復原。' + (window.KP_SYNC && KP_SYNC.isOn() ? '<b>已開啟雲端同步，所有手機的資料都會一起被清除。</b>' : '') + '建議先下載備份。', '全部重設', () => { S = defaults(); save(); ui.until = 0; ui.kid = null; renderPick(); toast('已重設'); }, true)
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  touch(); const f = A[el.dataset.a]; if (f) f(el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'impf') return doImport(el);
  const f = el.dataset && el.dataset.f; if (!f) return;
  if (!isParent()) { toast('家長模式已上鎖，修改未儲存'); return render(); }
  touch();
  const id = el.dataset.id, v = el.value, k = kidById(id), c = S.cats.find(x => x.id === id);
  const g = () => (S.games[id] = Object.assign({}, gcfg(id), S.games[id]));
  switch (f) {
    case 'kname': if (k) k.name = v.trim().slice(0, 20) || k.name; break;
    case 'kcolor': if (k) k.color = color(v, k.color); break;
    case 'cname': if (c) c.name = v.trim().slice(0, 30) || c.name; break;
    case 'cicon': if (c) c.icon = v.trim().slice(0, 4) || '⭐'; break;
    case 'cpts': if (c) c.pts = int(v, -99, 99, c.pts); break;
    case 'ccolor': if (c) c.color = color(v, c.color); break;
    case 'con': if (c) c.on = v === '1'; break;
    case 'ckid': if (c) {
      let sel = c.kids.length ? c.kids.slice() : S.kids.map(x => x.id);
      sel = el.checked ? [...new Set([...sel, el.dataset.k])] : sel.filter(x => x !== el.dataset.k);
      c.kids = sel.length === S.kids.length ? [] : sel; if (!sel.length) { c.kids = []; toast('至少要適用一位，已改回全部'); }
    } break;
    case 'gon': g().on = v === '1'; break;
    case 'gmode': g().mode = v === 'cost' ? 'cost' : 'threshold'; break;
    case 'gper': g().period = PNAME[v] ? v : 'week'; break;
    case 'gneed': g().need = int(v, 0, 9999, 20); break;
    case 'gcost': g().cost = int(v, 1, 999, 5); break;
    case 'gday': g().perDay = int(v, 0, 99, 3); break;
    case 'gmin': g().minutes = int(v, 0, 120, 5); break;
    case 'gbonus': g().bonus = int(v, 0, 99, 1); break;
    case 'gbday': g().bonusPerDay = int(v, 0, 99, 1); break;
  }
  save(); render(); toast('已儲存');
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'pinchg') return;
  e.preventDefault(); if (!isParent()) return;
  const v = document.getElementById('np').value;
  if (!/^\d{4,8}$/.test(v)) return toast('密碼要 4–8 位數字');
  S.pin = v; S.pinChanged = true; save(); render(); toast('密碼已更改');
});
function doImport(inp) {
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  if (!isParent()) return toast('需要家長模式');
  const rd = new FileReader();
  rd.onload = () => {
    let d; try { d = JSON.parse(rd.result); } catch (e) { return toast('檔案格式不正確'); }
    if (!d || !Array.isArray(d.kids) || !Array.isArray(d.recs)) return toast('這不是集點樂園的備份檔');
    ask('從備份還原', `備份內有 ${d.kids.length} 位小孩、${d.recs.length} 筆點數。還原會取代目前所有資料。`, '還原', () => {
      S = normalize(d); save(); ui.kid = null; ui.until = 0; renderPick(); toast('還原完成');
    }, true);
  };
  rd.readAsText(f);
}
window.addEventListener('keydown', e => { if (e.key === 'Escape') { if (gx) endGame(); else closeSheet(); } });

/* ---------- 雲端同步用 ---------- */
let pendingRefresh = false;
function refresh() {
  if (gx) { pendingRefresh = true; return; }
  const a = document.activeElement;
  if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('main,.sheet')) {
    if (!pendingRefresh) { pendingRefresh = true; a.addEventListener('blur', () => setTimeout(() => { if (pendingRefresh) { pendingRefresh = false; refresh(); } }, 50), { once: true }); }
    return;
  }
  pendingRefresh = false;
  if (!ui.kid) return renderPick();
  if (!kidById(ui.kid)) { ui.kid = null; closeSheet(); return renderPick(); }
  const d = ui.day; render(); if (d && sheetEl) { ui.day = d; drawDay(); }
}

/* ---------- 對外介面 ---------- */
window.KP = {
  registerGame(g) {
    if (!g || !/^[a-z0-9_-]+$/i.test(g.id || '') || typeof g.start !== 'function') { console.warn('小遊戲格式不正確', g); return; }
    if (GAMES.some(x => x.id === g.id)) return;
    GAMES.push({ id: g.id, name: String(g.name || g.id), desc: String(g.desc || ''), start: g.start, defaults: g.defaults || null, order: g.order === 'low' ? 'low' : 'high', unit: String(g.unit || '分') });
  },
  util: {
    /* 建立填滿遊戲區的 canvas（自動處理高解析度與旋轉） */
    canvas(el, onResize) {
      el.style.padding = '0'; el.style.position = 'relative'; el.style.overflow = 'hidden';
      const cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;user-select:none';
      el.appendChild(cv);
      const o = { cv, c: cv.getContext('2d'), W: 0, H: 0 };
      const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); o.W = r.width; o.H = r.height; cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); o.c.setTransform(d, 0, 0, d, 0, 0); if (onResize) onResize(o); };
      const ro = new ResizeObserver(fit); ro.observe(el); fit(); o.stop = () => ro.disconnect();
      return o;
    },
    /* 每一格畫面呼叫 fn(秒差)，回傳停止函式 */
    loop(fn) {
      let on = true, last = performance.now(), id;
      const f = t => { if (!on) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; try { fn(dt, t); } catch (e) { on = false; console.error(e); } if (on) id = requestAnimationFrame(f); };
      id = requestAnimationFrame(f);
      return () => { on = false; cancelAnimationFrame(id); };
    },
    /* 蓋在遊戲上的說明／結算面板 */
    panel(el) {
      const p = document.createElement('div'); p.className = 'g-ov'; el.appendChild(p);
      return { show(html) { p.innerHTML = `<div class="g-card">${html}</div>`; p.classList.remove('hidden'); }, hide() { p.classList.add('hidden'); }, el: p };
    },
    /* 破紀錄結果文字 */
    resultText(r, unit) {
      if (!r) return '';
      if (r.first) return '建立了第一筆紀錄！';
      if (r.newBest) return r.bonus ? `破紀錄！獲得 +${r.bonus} 點 🏆` : '破紀錄！（今天的獎勵已領完）';
      return `最高紀錄：${r.best} ${unit || ''}`;
    },
    esc
  },
  state: () => S,
  /* 雲端資料到達：取代本機資料（本機備份時間保留），不再回傳雲端 */
  applyRemote(obj) {
    const lb = S ? S.lastBackup : null;
    REMOTE = true;
    try {
      S = normalize(Object.assign({}, obj, { lastBackup: lb }));
      GAMES.forEach(g => { if (g.defaults && !S.games[g.id]) S.games[g.id] = Object.assign({}, GAME_DEF, g.defaults); });
      save();
    } finally { REMOTE = false; }
    refresh();
  },
  refresh,
  toast: m => toast(m),
  isParent: () => isParent(),
  boot() {
    load();
    GAMES.forEach(g => { if (g.defaults && !S.games[g.id]) S.games[g.id] = Object.assign({}, GAME_DEF, g.defaults); });
    ui.month = new Date();
    renderPick();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    if (window.KP_SYNC) KP_SYNC.start();
  }
};
})();
