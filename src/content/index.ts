import { initExtras } from './modules/extras';
import { getSettings, DEFAULT_SETTINGS, STORAGE_KEY, normalizeSettings } from '../storage/settings';
import { applyPrivacy } from './modules/privacy';
import type { ExtensionSettings } from '../types/settings';

let settings: ExtensionSettings = { ...DEFAULT_SETTINGS };
let refreshTimer: ReturnType<typeof setTimeout> | undefined;

/** Schedule a privacy refresh. */
function refreshPrivacy(): void {
  if (refreshTimer !== undefined) {
    return;
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = undefined;
    applyPrivacy(settings);
  }, 100);
}

/** Check whether any blur feature is enabled. */
function hasActivePrivacy(): boolean {
  return (
    settings.enabled &&
    (settings.blurContactNames ||
      settings.blurContactPhotos ||
      settings.blurRecentMessages ||
      settings.blurConversationMessages ||
      settings.blurMedia ||
      settings.blurTypingArea ||
      settings.blurChatHeader)
  );
}

/** Initialize bHiVE WhatsApp Guard. */
async function initialize(): Promise<void> {
  settings = await getSettings();
  void initExtras().catch(console.error);
  applyPrivacy(settings);
  const observer = new MutationObserver(() => {
    if (hasActivePrivacy()) {
      refreshPrivacy();
    }
  });
  observer.observe(document.body, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'title',
      'dir',
      'data-testid',
      'role',
      'contenteditable',
      'data-icon',
      'alt',
      'src',
      'draggable',
    ],
  });
  window.addEventListener('resize', refreshPrivacy);
  document.addEventListener(
    'scroll',
    () => {
      if (settings.enabled && settings.blurConversationMessages) refreshPrivacy();
    },
    { capture: true, passive: true },
  );
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) {
      return;
    }
    settings = normalizeSettings(changes[STORAGE_KEY].newValue);
    applyPrivacy(settings);
  });
  console.log('[bHiVE WhatsApp Guard] Successfully initialized.');
}

initialize().catch((error) => {
  console.error('[bHiVE WhatsApp Guard] Initialization failed:', error);
});
