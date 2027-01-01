const scanButton = document.getElementById('scanBtn');
const statusText = document.getElementById('status');

scanButton.addEventListener('click', async () => {
  scanButton.disabled = true;
  statusText.textContent = 'Checking images...';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result: count }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    });
    statusText.textContent = count > 0
      ? `Finished: ${count} ${count === 1 ? 'image' : 'images'}`
      : 'No new images on screen';
  } catch (error) {
    console.warn('TrustMesh scan failed:', error.message);
    statusText.textContent = 'This page cannot be checked';
  } finally {
    scanButton.disabled = false;
  }
});

document.getElementById('openPortalBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: PORTAL_URL });
});
