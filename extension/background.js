// MyEdit 每日免費點數 - background service worker

const CLAIM_URL = 'https://myedit.online/tw/create?type=image';
const ALARM_NAME = 'myedit-daily-claim';
const CLAIM_HOUR = 9; // 每天早上 9 點嘗試領取（Chrome 沒開就等下次開啟時補領）

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nextAlarmTime() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), CLAIM_HOUR, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.getTime();
}

async function setupAlarm() {
  await chrome.alarms.create(ALARM_NAME, {
    when: nextAlarmTime(),
    periodInMinutes: 24 * 60,
  });
}

async function alreadyClaimedToday() {
  const { lastClaimDate } = await chrome.storage.local.get('lastClaimDate');
  return lastClaimDate === todayStr();
}

// 開一個背景分頁去領取；content.js 會在頁面上執行點擊流程
async function runClaim(manual = false) {
  if (!manual && (await alreadyClaimedToday())) return;
  const tab = await chrome.tabs.create({ url: CLAIM_URL, active: false });
  await chrome.storage.local.set({ autoClaimTabId: tab.id });
}

chrome.runtime.onInstalled.addListener(async () => {
  await setupAlarm();
  if (!(await alreadyClaimedToday())) runClaim();
});

chrome.runtime.onStartup.addListener(async () => {
  await setupAlarm();
  // 補領：鬧鐘響的時候 Chrome 可能沒開
  if (!(await alreadyClaimedToday())) runClaim();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) runClaim();
});

// content.js 回報結果
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'shouldClaim') {
    alreadyClaimedToday().then((claimed) => sendResponse({ shouldClaim: !claimed }));
    return true; // async response
  }

  if (msg.type === 'claimResult') {
    (async () => {
      const record = {
        lastResult: msg.status,
        lastResultTime: new Date().toLocaleString('zh-TW'),
      };
      if (msg.status === 'claimed' || msg.status === 'already-claimed') {
        record.lastClaimDate = todayStr();
        chrome.action.setBadgeText({ text: '✓' });
        chrome.action.setBadgeBackgroundColor({ color: '#2e7d32' });
      } else {
        chrome.action.setBadgeText({ text: '!' });
        chrome.action.setBadgeBackgroundColor({ color: '#c62828' });
      }
      await chrome.storage.local.set(record);

      // 如果是自動開的分頁，領完自動關閉
      const { autoClaimTabId } = await chrome.storage.local.get('autoClaimTabId');
      if (sender.tab && sender.tab.id === autoClaimTabId) {
        await chrome.storage.local.remove('autoClaimTabId');
        setTimeout(() => chrome.tabs.remove(sender.tab.id).catch(() => {}), 3000);
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === 'manualClaim') {
    runClaim(true).then(() => sendResponse({ ok: true }));
    return true;
  }
});
