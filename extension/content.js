// MyEdit 每日免費點數 - content script
// 流程：確認已登入 → 點「獲得免費點數」→ 在彈窗按「領取」→ 回報結果

(async function () {
  // 問 background 今天是否還需要領
  const { shouldClaim } = await chrome.runtime.sendMessage({ type: 'shouldClaim' }).catch(() => ({ shouldClaim: false }));
  if (!shouldClaim) return;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 等待元素出現（用函式判斷，因為要靠文字找）
  async function waitFor(fn, timeoutMs = 20000, interval = 500) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const el = fn();
      if (el) return el;
      await sleep(interval);
    }
    return null;
  }

  function findByText(selector, text) {
    return [...document.querySelectorAll(selector)].find(
      (el) => el.textContent.trim() === text && el.offsetParent !== null
    );
  }

  function report(status) {
    chrome.runtime.sendMessage({ type: 'claimResult', status }).catch(() => {});
    console.log('[MyEdit 免費點數]', status);
  }

  await sleep(3000); // 讓頁面 JS 先跑完

  // 1. 確認已登入（頁面上有頭像）
  const avatar = await waitFor(() => document.querySelector('.MuiAvatar-root'), 15000);
  if (!avatar) {
    report('not-logged-in');
    return;
  }

  // 2. 找「獲得免費點數」— 側邊欄就有；找不到就 hover 頭像讓選單長出來
  let entry = await waitFor(() => findByText('p, span, a, li, div', '獲得免費點數'), 8000);
  if (!entry) {
    const r = avatar.getBoundingClientRect();
    ['mouseover', 'mouseenter', 'mousemove'].forEach((t) => {
      const ev = new MouseEvent(t, { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 });
      avatar.dispatchEvent(ev);
      avatar.parentElement?.dispatchEvent(ev);
    });
    entry = await waitFor(() => findByText('p, span, a, li, div', '獲得免費點數'), 8000);
  }
  if (!entry) {
    report('menu-not-found');
    return;
  }
  (entry.closest('li, a, button, [role=menuitem]') || entry).click();

  // 3. 等彈窗的「領取」按鈕
  const btn = await waitFor(
    () => [...document.querySelectorAll('button')].find((b) => /領取/.test(b.textContent) && b.offsetParent !== null),
    15000
  );
  if (!btn) {
    report('dialog-not-found');
    return;
  }

  if (btn.disabled || /已領取/.test(btn.textContent)) {
    report('already-claimed');
  } else {
    btn.click();
    // 等按鈕變成「已領取」確認成功
    const ok = await waitFor(
      () => [...document.querySelectorAll('button')].find((b) => /已領取/.test(b.textContent)),
      10000
    );
    report(ok ? 'claimed' : 'click-unconfirmed');
  }

  // 4. 關閉彈窗（按 Escape 或關閉鈕）
  await sleep(1000);
  document.querySelector('svg[data-testid="CloseIcon"]')?.closest('button, [role=button]')?.click();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
})();
