import type { ExtensionSettings } from '../types/settings';
export const STORAGE_KEY = 'bhiveWhatsAppGuardSettings';
export const DEFAULT_SETTINGS: ExtensionSettings = {
  enabled: true,
  blurContactNames: false,
  blurContactPhotos: false,
  blurRecentMessages: false,
  blurConversationMessages: false,
  revealOnHover: true,
  blurMedia: false,
  blurTypingArea: false,
  blurChatHeader: false,
  blurIntensity: 7,
};
// Accept only known keys and valid types, including when upgrading older versions.
export function normalizeSettings(value: unknown): ExtensionSettings {
  const result = { ...DEFAULT_SETTINGS };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  const input = value as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof ExtensionSettings)[]) {
    const item = input[key];
    if (key === 'blurIntensity') {
      if (typeof item === 'number' && Number.isFinite(item))
        result[key] = Math.min(20, Math.max(2, item));
    } else if (typeof item === 'boolean') result[key] = item;
  }
  return result;
}
export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeSettings(result[STORAGE_KEY]);
}
export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: normalizeSettings(settings),
  });
}
export async function resetSettings(): Promise<ExtensionSettings> {
  const settings = { ...DEFAULT_SETTINGS };
  await saveSettings(settings);
  return settings;
}
