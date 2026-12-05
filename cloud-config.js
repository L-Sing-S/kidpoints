/* 雲端同步設定
 * 把 Firebase 給你的那一段「const firebaseConfig = { ... };」整段貼在下面兩條線中間，然後存檔。
 * 只要貼 const firebaseConfig 那一段，不要貼 import 開頭的那幾行。
 * 不想用雲端同步的話，兩條線中間保持空白即可。 */
// ======== 從這一行下面開始貼 ========
const firebaseConfig = {
  apiKey: "AIzaSyBCapoRyV0uiZ5IhS9LEIlcSLipyt4wJVg",
  authDomain: "kidpoints-fe341.firebaseapp.com",
  projectId: "kidpoints-fe341",
  storageBucket: "kidpoints-fe341.firebasestorage.app",
  messagingSenderId: "889463262460",
  appId: "1:889463262460:web:561722169cc7f1943fdb79"
};
// ======== 貼到這一行上面為止 ========
window.KP_CLOUD_CONFIG = (typeof firebaseConfig !== 'undefined') ? firebaseConfig : null;
