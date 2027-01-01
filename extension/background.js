importScripts('config.js');

// Images are downloaded and checked here, because a web page is often not
// allowed to read images that come from another site.
const MAX_BYTES = 4 * 1024 * 1024; // the live server accepts requests up to about 4.5 MB

async function checkImage(src) {
  const imageResponse = await fetch(src);
  if (!imageResponse.ok) throw new Error(`Image returned ${imageResponse.status}`);
  const blob = await imageResponse.blob();
  if (blob.size > MAX_BYTES) throw new Error('Image is too large');

  const formData = new FormData();
  formData.append('file', blob, 'scanned_image');
  const response = await fetch(`${PORTAL_URL}/api/verify`, { method: 'POST', body: formData, credentials: 'omit' });
  const data = await response.json();
  if (!response.ok || !data.status) throw new Error(data.error || `Server returned ${response.status}`);

  if (data.isAI) return 'ai';
  if (data.verified) return 'verified';
  return data.aiChecked ? 'unverified' : 'unchecked';
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== 'check-image') return false;
  checkImage(message.src)
    .then((status) => sendResponse({ status }))
    .catch((error) => {
      console.warn('TrustMesh check failed:', error.message);
      sendResponse({ status: 'unchecked' });
    });
  return true; // keeps the message open until the check is finished
});
