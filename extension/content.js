// Runs only when the user presses "Check images on this page" in the popup.
(async () => {
  const MAX_IMAGES = 10;
  const LABELS = {
    ai: { text: '🤖 AI Generated', color: '#8b3adc' },
    verified: { text: '✅ Verified', color: '#15803d' },
    unverified: { text: '⚠️ Unverified', color: '#b91c1c' },
    unchecked: { text: 'Could not check', color: '#475569' },
  };

  const addBadge = (img, status) => {
    const { text, color } = LABELS[status];
    const rect = img.getBoundingClientRect();
    const badge = document.createElement('div');
    badge.dataset.trustmeshBadge = status;
    badge.textContent = text;
    badge.style.cssText = `
      position: absolute; z-index: 2147483647; pointer-events: none;
      top: ${rect.top + window.scrollY + 8}px; left: ${rect.left + window.scrollX + 8}px;
      padding: 4px 9px; border-radius: 5px; background: ${color}; color: white;
      font: 700 11px/1.4 system-ui, sans-serif; white-space: nowrap;
      box-shadow: 0 2px 6px rgba(0,0,0,0.5);`;
    document.documentElement.appendChild(badge);
    img.style.outline = `3px solid ${color}`;
  };

  const isVisible = (img) => {
    const rect = img.getBoundingClientRect();
    return rect.width >= 100 && rect.height >= 100 && rect.bottom > 0 && rect.top < window.innerHeight;
  };

  // Failed checks are tried again, so remove their old labels first.
  document.querySelectorAll('[data-trustmesh-badge="unchecked"]').forEach((badge) => badge.remove());

  const images = [...document.images]
    .filter((img) => /^https?:/.test(img.currentSrc) && !img.dataset.trustmeshStatus && isVisible(img))
    .slice(0, MAX_IMAGES);

  for (const img of images) img.dataset.trustmeshStatus = 'pending';
  for (const img of images) {
    const { status } = await chrome.runtime.sendMessage({ type: 'check-image', src: img.currentSrc });
    // A failed check can be tried again on the next press.
    if (status === 'unchecked') delete img.dataset.trustmeshStatus;
    else img.dataset.trustmeshStatus = status;
    addBadge(img, status);
  }
  return images.length;
})();
