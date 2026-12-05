# 集點樂園

給小孩用的每日集點 App（Android 手機，離線可用）。資料只存在手機的瀏覽器裡，不會上傳。

## 檔案

```
index.html        主畫面與樣式
app.js            主程式（月曆、統計、遊戲、規則、管理）
sync.js           雲端同步（Google Firebase）
cloud-config.js   雲端同步設定（貼上 Firebase 設定）
games/memory.js       翻牌記憶（預設：達標制）
games/mole.js         打地鼠（預設：扣點制）
games/fire-ring.js    小馬跳火圈（原創馬戲團風格，預設：達標制）
games/seal-catch.js   小海豹接彩球（原創馬戲團風格，最簡單，預設：達標制）
games/sky-shooter.js  星空小飛機（原創射擊，預設：扣點制）
games/dino-data.js    恐龍探險的物種資料
games/dino-img/       恐龍圖片（<物種>.webp 介紹卡照片、<物種>-s.webp 去背遊戲圖）
games/dino.js         恐龍探險（4 章劇情＋圖鑑，預設：達標制）
manifest.json     加到主畫面用的 App 設定
sw.js             離線快取
icons/            App 圖示
```

## 放到 GitHub Pages

1. 在 GitHub 建立新的 repository，例如 `kidpoints`。可以設成 Public；Private repo 需要付費方案才能開 Pages。repo 裡只有程式，沒有小孩的資料。
2. 按 **Add file → Upload files**，把解壓縮後的所有檔案和資料夾拖進去（`index.html` 要放在最上層），然後按 **Commit changes**。
3. 到 **Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等 1–2 分鐘，網址會是 `https://你的帳號.github.io/kidpoints/`。

## 裝到 Android 手機

1. 用 **Chrome** 開啟上面的網址。
2. 點右上角 ⋮ → **加到主畫面**（或「安裝應用程式」）。
3. 之後從桌面圖示開啟。只要開過一次，沒有網路也能用。

> 注意：資料存在「這支手機的 Chrome」裡。在 Chrome 清除網站資料、解除安裝 Chrome 或換手機，資料都會不見。請定期到「管理 → 下載備份檔」，備份檔會存在手機的「下載」資料夾。

## 第一次使用

1. 點右上角的鎖頭，輸入預設密碼 `0000`，進入家長模式（閒置 5 分鐘會自動上鎖）。
2. 到「管理」頁：改小孩名字和顏色、設定點數類型、調整遊戲規則，最後**更改家長密碼**。
3. 範例點數類型可以直接修改或刪除。

## 計分規則

- **累積點數**：加分減掉扣分。用在統計和「達標制」遊戲，玩遊戲不會減少。
- **可用點數**：歷史累積點數減掉玩「扣點制」遊戲花掉的點數。
- 統計期間採自然期間：週一到週日、每月、1–6 月／7–12 月、全年。
- 修改點數類型的分數，只會影響之後新增的紀錄，舊紀錄維持當時的分數。

## 破紀錄獎勵

- 每位小孩、每個遊戲各自記最高紀錄（翻牌記憶是步數越少越好，其他越高越好）。
- 第一次玩只建立紀錄，不給點。
- 打破紀錄就加點（預設 +1），會出現在月曆上，項目叫「破紀錄：遊戲名稱」，並計入統計與門檻。
- 每個遊戲每天能拿幾次破紀錄獎勵，在「管理 → 小遊戲設定」調整（預設 1 次）。

## 恐龍探險

四章：侏羅紀森林（陸地）→ 白堊紀的天空 → 白堊紀的海洋 → 暴龍的平原。
共 10 種史前生物：劍龍、腕龍、無齒翼龍、風神翼龍、古巨龜、薄片龍、滄龍、三角龍、甲龍、暴龍。每種第一次出場時會跳出介紹卡（年代、大小、食性、小知識），遇過的會收進圖鑑。
翼龍、滄龍、薄片龍、古巨龜不是恐龍，卡片上會特別標示。圖片來自使用者提供的寫實圖，已去背、統一面向右邊、加白邊並壓縮。要換圖時，直接用同檔名覆蓋 `games/dino-img/` 裡的檔案即可。

## 雲端同步（多支手機共用資料）

1. 到 https://console.firebase.google.com/ 用 Google 帳號登入，建立專案（不需要 Google Analytics）。
2. 左側 Build → **Authentication** → 開始使用 → 登入方式選「**電子郵件/密碼**」並啟用。
3. Authentication → **Users** → 新增使用者：輸入全家共用的 Email 和密碼，建立後複製這個使用者的 **UID**。
4. 左側 Build → **Firestore Database** → 建立資料庫（Standard 版本、地區選 asia-east1 台灣、正式版模式）。
5. Firestore → **規則**，整段換成下面內容，把 `貼上UID` 換成第 3 步的 UID，按「發布」：

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /families/home {
      allow read, write: if request.auth != null && request.auth.uid == '貼上UID';
    }
    match /families/home/{rest=**} {
      allow read, write: if request.auth != null && request.auth.uid == '貼上UID';
    }
  }
}
```

6. 專案設定（齒輪）→ 一般 → 你的應用程式 → 新增「網頁」應用程式（`</>`），名稱隨意，不用勾 Hosting。畫面會出現 `const firebaseConfig = { ... };`，複製這一段。
7. 在 GitHub 打開 `cloud-config.js` → 鉛筆圖示編輯 → 貼在兩條線中間 → Commit changes。
8. 每支手機：開 App → 家長解鎖 → 管理 → 雲端同步 → 輸入第 3 步的 Email 和密碼登入。
   - **第一支**登入的手機會把自己的資料上傳到雲端，請用資料最完整的那支。
   - 之後登入的手機，會改用雲端資料（原本手機裡的資料會被取代）。

`firebaseConfig` 公開在 GitHub 上是正常的，資料由第 5 步的規則保護，只有登入那個帳號才能讀寫。免費額度（Spark 方案）對家庭使用綽綽有餘。

## 新增小遊戲

1. 在 `games/` 新增一個檔案，例如 `games/puzzle.js`：

```js
KP.registerGame({
  id: 'puzzle',                 // 英數字，不能和其他遊戲重複
  name: '拼圖',
  desc: '一句話說明玩法',
  unit: '分',                   // 分數單位
  order: 'high',                // 'high' 分數越高越好；'low' 越低越好（例如步數）
  defaults: { mode: 'threshold', period: 'week', need: 30, perDay: 2, minutes: 5 },
  // mode: 'threshold'（達標制）或 'cost'（扣點制，用 cost: 點數）
  start(el, ctx) {
    // el：遊戲畫面的容器，把遊戲畫在這裡
    // ctx.kidName：小孩名字
    // ctx.report(分數)：一局結束時呼叫，App 會判斷是否破紀錄並給點，回傳結果
    // ctx.best()：目前最高紀錄
    // ctx.load() / ctx.save(物件)：存讀這個遊戲自己的進度（例如關卡）
    // ctx.end()：遊戲自己想結束時呼叫
    // KP.util.canvas(el)、KP.util.loop(fn)、KP.util.panel(el)：畫布、動畫迴圈、說明面板
    el.innerHTML = '<p class="g-info">遊戲內容</p>';
    return () => { /* 離開時清理計時器、事件 */ };
  }
});
```

2. 在 `index.html` 最下方加一行：`<script src="games/puzzle.js"></script>`（要放在 `KP.boot()` 之前）。
3. 在 `sw.js` 的 `FILES` 清單加上 `'./games/puzzle.js'`，並把 `VERSION` 改成下一個版本號，例如 `kidpoints-v5`。
4. 上傳到 GitHub。手機重新開啟 App 兩次就會更新，原本的資料不受影響。
5. 家長可在「管理 → 小遊戲設定」調整新遊戲的規則；預設值來自 `defaults`。

遊戲共用樣式：`.g-info`（上方說明）、`.g-win`（結束畫面）、`.g-btn`（大按鈕）。

## 驗證狀態

- PASS：桌面 Chromium 模擬手機（390×844、360×740）自動測試。測試項目包含選名字、家長解鎖、加點／扣點、月曆顯示、週／月／半年／年統計、達標制和扣點制遊戲判斷、扣點、改名、重新整理後資料保留、360px 寬度沒有橫向捲動，主控台沒有錯誤。
- PASS（v2，同樣是模擬測試）：6 個遊戲都能開始和結束；第一次建立紀錄、破紀錄 +1 點並寫入月曆；恐龍探險 4 章的劇情、介紹卡、圖鑑、章節解鎖、暴龍追逐與結局都能正常顯示。
- PASS（模擬）：用模擬的 Firebase 伺服器測試兩支手機：第一支上傳、第二支下載取代、同時加點不互相蓋掉、刪除、改名、最高紀錄與遊戲進度同步、重新開啟自動連線、登出後資料保留、密碼錯誤提示。
- NOT_VERIFIED：真正的 Firebase 連線（未在此環境測試）、Android 實機（Chrome）的觸控手感與遊戲難度、加到主畫面與離線開啟、離線時加點再連線補傳、備份檔下載與還原、長期使用的資料量。
