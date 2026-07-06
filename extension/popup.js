const STATUS_TEXT = {
  'claimed': '✅ 領取成功',
  'already-claimed': '✅ 今天已領過',
  'not-logged-in': '⚠️ 尚未登入 MyEdit',
  'menu-not-found': '❌ 找不到「獲得免費點數」',
  'dialog-not-found': '❌ 找不到領取視窗',
  'click-unconfirmed': '⚠️ 已點擊但無法確認結果',
};

async function refresh() {
  const s = await chrome.storage.local.get(['lastClaimDate', 'lastResult', 'lastResultTime']);
  document.getElementById('date').textContent = s.lastClaimDate || '尚未領取';
  const el = document.getElementById('result');
  el.textContent = STATUS_TEXT[s.lastResult] || '—';
  el.className = (s.lastResult === 'claimed' || s.lastResult === 'already-claimed') ? 'ok' : (s.lastResult ? 'err' : '');
  document.getElementById('time').textContent = s.lastResultTime || '—';
}

document.getElementById('claim').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'manualClaim' });
  window.close();
});

refresh();
