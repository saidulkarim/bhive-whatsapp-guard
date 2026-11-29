export const EXTRA_KEY = 'bhiveExtras';
export const LOCK_KEY = 'bhiveLock';
export type Extras = {
  language: 'en' | 'bn';
  theme: 'default' | 'dark' | 'light' | 'amoled' | 'matrix';
  wallpaper: string;
  fontSize: number;
  idle: number;
  replies: string[];
  notes: { id: string; contact: string; text: string; label: string }[];
  reminders: { id: string; text: string; when: number }[];
};
export const defaults: Extras = {
  language: 'en',
  theme: 'default',
  wallpaper: '',
  fontSize: 14,
  idle: 0,
  replies: [],
  notes: [],
  reminders: [],
};
export type Lock = { salt: string; hash: string; locked: boolean };
const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown, n = 5000) => (typeof v === 'string' ? v.slice(0, n) : '');
export function normalizeExtras(v: unknown): Extras {
  const x = record(v);
  const arr = (v: unknown) => (Array.isArray(v) ? v.slice(0, 200) : []);
  return {
    language: x.language === 'bn' ? 'bn' : 'en',
    theme:
      x.theme === 'dark' || x.theme === 'light' || x.theme === 'amoled' || x.theme === 'matrix'
        ? x.theme
        : 'default',
    wallpaper:
      typeof x.wallpaper === 'string' &&
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.wallpaper) &&
      x.wallpaper.length < 2000000
        ? x.wallpaper
        : '',
    fontSize:
      typeof x.fontSize === 'number' && Number.isFinite(x.fontSize)
        ? Math.max(12, Math.min(22, x.fontSize))
        : 14,
    idle: typeof x.idle === 'number' && [0, 1, 5, 10, 15, 30].includes(x.idle) ? x.idle : 0,
    replies: arr(x.replies)
      .map((v) => str(v))
      .filter(Boolean),
    notes: arr(x.notes)
      .map((v) => {
        const a = record(v);
        return {
          id: str(a.id, 80),
          contact: str(a.contact, 150),
          text: str(a.text),
          label: str(a.label, 80),
        };
      })
      .filter((v) => v.id && v.contact),
    reminders: arr(x.reminders)
      .map((v) => {
        const a = record(v);
        return {
          id: str(a.id, 80),
          text: str(a.text, 500),
          when: typeof a.when === 'number' ? a.when : 0,
        };
      })
      .filter(
        (v) => /^[a-zA-Z0-9-]+$/.test(v.id) && v.text && Number.isFinite(v.when) && v.when > 0,
      ),
  };
}
export async function getExtras() {
  return normalizeExtras((await chrome.storage.local.get(EXTRA_KEY))[EXTRA_KEY]);
}
export async function getLock(): Promise<Lock | null> {
  const x = record((await chrome.storage.local.get(LOCK_KEY))[LOCK_KEY]);
  return typeof x.salt === 'string' && typeof x.hash === 'string'
    ? { salt: x.salt, hash: x.hash, locked: x.locked === true }
    : null;
}
export async function hashPin(pin: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 210000,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}
