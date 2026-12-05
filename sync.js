/* 集點樂園 — 雲端同步（Google Firebase）
 * 設定在 cloud-config.js。全家共用一個 Email 帳號登入，資料存在 Firestore：
 *   families/home                 設定（小孩、點數類型、遊戲規則、密碼、紀錄、遊戲進度）
 *   families/home/months/YYYY-MM  該月的點數紀錄 recs[] 與遊戲紀錄 plays[]
 * 新增／刪除紀錄用 arrayUnion／arrayRemove，兩支手機同時加點也不會互相蓋掉。
 * 沒有網路時會先存在手機，連線後自動補傳。 */
(() => {
  'use strict';
  const VER = '10.14.1';
  const SDK = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/${VER}/firebase-${n}-compat.js`);
  const FLAG = 'kidpoints.cloud';
  const SET_KEYS = ['kids', 'cats', 'games', 'pin', 'pinChanged'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = v => JSON.stringify(v === undefined ? null : v);
  const mon = d => String(d).slice(0, 7);

  const cfg = () => { const c = window.KP_CLOUD_CONFIG; return c && c.apiKey && c.projectId ? c : null; };
  const flag = () => { try { return localStorage.getItem(FLAG) === 'on'; } catch (e) { return false; } };
  const setFlag = on => { try { on ? localStorage.setItem(FLAG, 'on') : localStorage.removeItem(FLAG); } catch (e) {} };

  let fb = null, auth = null, db = null, user = null;
  let status = 'off', errMsg = '', busy = false, lastEm = '';
  let decided = false, base = null, lastApplied = '';
  let setSnap = null, monSnap = null, unsub = [];

  /* ---------- 載入 Firebase ---------- */
  function loadScript(src) {
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); });
  }
  async function init() {
    if (fb) return true;
    if (!window.firebase) { for (const u of SDK) await loadScript(u); }
    fb = window.firebase;
    if (!fb.apps.length) fb.initializeApp(cfg());
    auth = fb.auth(); db = fb.firestore();
    try { await db.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* 不支援離線快取時照常運作 */ }
    auth.onAuthStateChanged(u => { user = u; if (u) listen(); else stop(); ui(); });
    return true;
  }

  /* ---------- 雲端 → 本機 ---------- */
  function listen() {
    stop(); decided = false; base = null; lastApplied = ''; setSnap = monSnap = null;
    status = 'connecting'; ui();
    const home = db.doc('families/home');
    const onErr = e => { status = 'error'; errMsg = e && e.code === 'permission-denied' ? '沒有權限：請檢查 Firestore 規則裡的 UID 是否正確' : '連線錯誤：' + (e && (e.code || e.message)); ui(); };
    unsub.push(home.onSnapshot({ includeMetadataChanges: true }, s => { setSnap = s; onData(); }, onErr));
    unsub.push(db.collection('families/home/months').onSnapshot({ includeMetadataChanges: true }, s => { monSnap = s; onData(); }, onErr));
  }
  function stop() { unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = []; decided = false; }
  function remoteObj() {
    const d = setSnap.data() || {}, o = {};
    SET_KEYS.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; });
    o.best = d.best || {}; o.gdata = d.gdata || {};
    o.recs = []; o.plays = [];
    const docs = monSnap.docs.slice().sort((a, b) => a.id < b.id ? -1 : 1);
    docs.forEach(m => { const x = m.data() || {}; (x.recs || []).forEach(r => o.recs.push(r)); (x.plays || []).forEach(p => o.plays.push(p)); });
    return o;
  }
  function makeBase(o) {
    const b = { recs: new Map(), plays: new Map(), set: {}, best: {}, gdata: {} };
    (o.recs || []).forEach(r => b.recs.set(String(r.id), r));
    (o.plays || []).forEach(p => b.plays.set(String(p.id), p));
    SET_KEYS.forEach(k => b.set[k] = J(o[k]));
    for (const k in (o.best || {})) for (const g in o.best[k]) b.best[k + '|' + g] = J(o.best[k][g]);
    for (const k in (o.gdata || {})) for (const g in o.gdata[k]) b.gdata[k + '|' + g] = J(o.gdata[k][g]);
    return b;
  }
  function onData() {
    if (!setSnap || !monSnap) return;
    if (!decided) {
      if (!setSnap.exists) {
        if (setSnap.metadata.fromCache || monSnap.metadata.fromCache) return;   // 等伺服器確認雲端真的是空的
        decided = true; uploadAll(); status = 'ok'; ui(); KP.toast('已把這支手機的資料上傳到雲端'); return;
      }
      decided = true; KP.toast('已載入雲端資料');
    }
    const o = remoteObj(), j = J(o);
    status = 'ok';
    if (j !== lastApplied) { lastApplied = j; base = makeBase(o); KP.applyRemote(o); }
    ui();
  }

  /* ---------- 本機 → 雲端 ---------- */
  function uploadAll() {
    const S = KP.state(), home = db.doc('families/home');
    const head = {}; SET_KEYS.forEach(k => head[k] = S[k]); head.best = S.best || {}; head.gdata = S.gdata || {};
    const months = {};
    S.recs.forEach(r => (months[mon(r.date)] = months[mon(r.date)] || { recs: [], plays: [] }).recs.push(r));
    S.plays.forEach(p => (months[mon(p.date)] = months[mon(p.date)] || { recs: [], plays: [] }).plays.push(p));
    const ops = [[home, head, false]];
    for (const m in months) ops.push([home.collection('months').doc(m), months[m], false]);
    commit(ops);
    base = makeBase(Object.assign({}, head, { recs: S.recs, plays: S.plays }));
  }
  function push(S) {
    if (!decided || !base || !db || !user) return;
    const FV = fb.firestore.FieldValue, home = db.doc('families/home'), ops = [];
    const add = {}, del = {};
    const bucket = (o, m, f) => ((o[m] = o[m] || { recs: [], plays: [] })[f]);
    const ids = { recs: new Set(), plays: new Set() };
    for (const f of ['recs', 'plays']) {
      for (const x of S[f]) { ids[f].add(x.id); if (!base[f].has(x.id)) { bucket(add, mon(x.date), f).push(x); base[f].set(x.id, x); } }
      for (const [id, x] of base[f]) if (!ids[f].has(id)) { bucket(del, mon(x.date), f).push(x); base[f].delete(id); }
    }
    for (const m in add) { const o = {}; if (add[m].recs.length) o.recs = FV.arrayUnion(...add[m].recs); if (add[m].plays.length) o.plays = FV.arrayUnion(...add[m].plays); ops.push([home.collection('months').doc(m), o, true]); }
    for (const m in del) { const o = {}; if (del[m].recs.length) o.recs = FV.arrayRemove(...del[m].recs); if (del[m].plays.length) o.plays = FV.arrayRemove(...del[m].plays); ops.push([home.collection('months').doc(m), o, true]); }
    const up = {};
    SET_KEYS.forEach(k => { const v = J(S[k]); if (v !== base.set[k]) { up[k] = S[k]; base.set[k] = v; } });
    for (const key of ['best', 'gdata']) for (const k in (S[key] || {})) for (const g in S[key][k]) {
      const v = J(S[key][k][g]); if (v !== base[key][k + '|' + g]) { ((up[key] = up[key] || {})[k] = up[key][k] || {})[g] = S[key][k][g]; base[key][k + '|' + g] = v; }
    }
    if (Object.keys(up).length) ops.push([home, up, true]);
    if (ops.length) commit(ops);
  }
  function commit(ops) {
    for (let i = 0; i < ops.length; i += 400) {
      const b = db.batch();
      ops.slice(i, i + 400).forEach(([ref, data, merge]) => merge ? b.set(ref, data, { merge: true }) : b.set(ref, data));
      b.commit().catch(e => { status = 'error'; errMsg = '寫入失敗：' + (e.code === 'permission-denied' ? '沒有權限，請檢查 Firestore 規則' : (e.code || e.message)); ui(); KP.toast('雲端寫入失敗'); });
    }
  }

  /* ---------- 管理頁畫面 ---------- */
  function ui() { if (document.getElementById('cloudsec')) KP.refresh(); }
  function adminHTML() {
    let body;
    if (!cfg()) body = `<p class="mute">尚未設定。依照說明在 GitHub 的 <b>cloud-config.js</b> 貼上 Firebase 設定後，這裡就會出現登入畫面。</p>`;
    else if (!user) body = `<p class="mute">全家共用同一個帳號。每支手機登入一次，之後就會自動同步。</p>
      <p class="warn" style="margin:0 0 10px">如果雲端已經有資料，這支手機的資料會被雲端資料<b>取代</b>。第一支手機登入時，會把這支手機的資料上傳到雲端。</p>
      <form id="cloudf" class="ed" style="border-left-width:1.5px">
        <label>Email<input id="cem" type="email" autocomplete="username" required value="${esc(lastEm)}"></label>
        <label>密碼<input id="cpw" type="password" autocomplete="current-password" required></label>
        <button class="btn" type="submit" ${busy ? 'disabled' : ''}>${busy ? '登入中…' : '登入並開始同步'}</button></form>
      ${status === 'error' ? `<p class="neg" style="margin:0">${esc(errMsg)}</p>` : ''}`;
    else {
      const off = !navigator.onLine;
      const st = status === 'ok' ? (off ? '⚪ 離線中：變更會先存在手機，連線後自動上傳' : '🟢 同步中') : status === 'connecting' ? '🟡 連線中…' : '🔴 ' + esc(errMsg);
      body = `<p style="margin:0 0 6px"><b>${st}</b></p><p class="mute" style="margin:0 0 10px">帳號：${esc(user.email)}</p>
        <button class="btn ghost" data-c="logout">登出（停止同步）</button>`;
    }
    return `<section class="card sec" id="cloudsec"><h3>雲端同步</h3>${body}</section>`;
  }
  const errText = c => ({ 'auth/invalid-credential': 'Email 或密碼錯誤', 'auth/wrong-password': '密碼錯誤', 'auth/user-not-found': '找不到這個帳號', 'auth/invalid-email': 'Email 格式不正確', 'auth/network-request-failed': '沒有網路，請連線後再試', 'auth/too-many-requests': '嘗試太多次，請稍後再試', 'auth/operation-not-allowed': 'Firebase 尚未開啟「電子郵件/密碼」登入' }[c] || '登入失敗：' + c);
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'cloudf') return;
    e.preventDefault();
    if (!KP.isParent()) return KP.toast('需要家長模式');
    const em = document.getElementById('cem').value.trim(), pw = document.getElementById('cpw').value; lastEm = em;
    busy = true; status = 'off'; errMsg = ''; KP.refresh();
    try { await init(); await auth.signInWithEmailAndPassword(em, pw); setFlag(true); KP.toast('登入成功'); }
    catch (er) { status = 'error'; errMsg = er && er.code ? errText(er.code) : '無法載入 Firebase（請確認有網路）'; }
    busy = false; KP.refresh();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-c=logout]'); if (!b) return;
    if (!KP.isParent()) return KP.toast('需要家長模式');
    setFlag(false); stop(); try { await auth.signOut(); } catch (er) {}
    user = null; status = 'off'; KP.toast('已登出，資料保留在這支手機'); KP.refresh();
  });
  window.addEventListener('online', ui); window.addEventListener('offline', ui);

  window.KP_SYNC = {
    start() { if (cfg() && flag()) init().catch(() => { status = 'error'; errMsg = '無法載入 Firebase（請確認有網路）'; }); },
    push, adminHTML,
    isOn: () => !!user
  };
})();
