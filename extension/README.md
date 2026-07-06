# MyEdit 每日免費點數 Chrome Extension

每天自動到 https://myedit.online/tw/create?type=image 領取免費點數（每日登入送 3 點）。

## 安裝方式

1. 打開 Chrome，網址列輸入 `chrome://extensions`
2. 右上角打開「開發人員模式」
3. 點「載入未封裝項目」，選擇這個資料夾 `myedit-free-credits`

## 運作方式

- **每天早上 9:00**（Chrome 有開的話）自動開一個背景分頁去領取，領完 3 秒後自動關閉分頁
- 如果 9 點時 Chrome 沒開，**下次啟動 Chrome 時會自動補領**
- 平常自己逛 MyEdit 時，如果當天還沒領，content script 也會順手領掉
- 領取成功後，工具列圖示會顯示綠色 ✓；失敗顯示紅色 !
- 點工具列圖示可以看上次領取狀態，也可以按「立即領取」手動觸發

## 注意

- 需要保持 MyEdit 帳號在 Chrome 已登入狀態；如果登出了，圖示會顯示 !，點開 popup 會看到「尚未登入」
- 若 MyEdit 改版（按鈕文字不再是「獲得免費點數」/「領取」），需要更新 content.js 的文字比對
