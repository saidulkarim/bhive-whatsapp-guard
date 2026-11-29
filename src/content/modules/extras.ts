import { mountLockRain } from './lockRain';
import {
  getExtras,
  getLock,
  hashPin,
  EXTRA_KEY,
  LOCK_KEY,
  type Extras,
  type Lock,
} from '../../shared/extras';
let extras: Extras;
let lock: Lock | null = null;
let last = Date.now();
let overlay: HTMLElement | null = null;
let hidden: HTMLElement | null = null;
let priorInert = false;
let refreshing = false;
let stopRain: (() => void) | undefined;
function appearance() {
  const root = document.documentElement;
  root.dataset.bhiveTheme = extras.theme;
  if (extras.fontSize !== 14) root.style.setProperty('--bhive-font', `${extras.fontSize}px`);
  else root.style.removeProperty('--bhive-font');
  if (extras.wallpaper) root.style.setProperty('--bhive-wallpaper', `url("${extras.wallpaper}")`);
  else root.style.removeProperty('--bhive-wallpaper');
  root.classList.toggle('bhive-wallpaper', !!extras.wallpaper);
}
function render() {
  if (!lock?.locked) {
    stopRain?.();
    stopRain = undefined;
    overlay?.remove();
    overlay = null;
    if (hidden) {
      hidden.inert = priorInert;
      hidden = null;
    }
    return;
  }
  if (overlay?.isConnected) return;
  stopRain?.();
  stopRain = undefined;
  const app = document.querySelector<HTMLElement>('#app');
  if (app) {
    hidden = app;
    priorInert = app.inert;
    app.inert = true;
  }
  overlay = document.createElement('div');
  overlay.id = 'bhive-lock-overlay';
  const shadow = overlay.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent =
    ':host{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;overflow:hidden!important;isolation:isolate!important;z-index:2147483647!important;background:#000!important;display:grid!important;place-items:center!important;color:#39ff78!important;font:16px monospace!important} form{position:relative;z-index:1;box-sizing:border-box;width:min(400px,90vw);padding:30px;border:1px solid #39ff78;border-radius:4px;background:#000;display:grid;gap:14px;text-align:center} input,button{font:inherit;padding:12px;border-radius:8px;border:1px solid #237a42;background:#000;color:#39ff78} input{text-align:center;letter-spacing:.4em;font-size:22px;min-width:0} button{background:#000;color:#39ff78;cursor:pointer} p{font-size:13px;color:#75d694}';
  const form = document.createElement('form');
  form.autocomplete = 'off';
  const title = document.createElement('h2');
  title.textContent = 'bHiVE Guard';
  const desc = document.createElement('p');
  desc.textContent =
    extras.language === 'bn' ? 'আনলক করতে পিন দিন' : 'Enter your PIN to reveal WhatsApp';
  const input = document.createElement('input');
  input.type = 'password';
  input.inputMode = 'numeric';
  input.autocomplete = 'new-password';
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.spellcheck = false;
  input.maxLength = 4;
  input.minLength = 4;
  input.pattern = '[0-9]{4}';
  input.required = true;
  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^0-9]/g, '').slice(0, 4);
  });
  input.setAttribute('aria-label', 'PIN');
  const button = document.createElement('button');
  button.textContent = extras.language === 'bn' ? 'আনলক' : 'Unlock';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(title, desc, input, button, status);
  shadow.append(style, form);
  document.documentElement.append(overlay);
  stopRain = mountLockRain(shadow, form);
  input.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!/^[0-9]{4}$/.test(input.value)) {
      status.textContent = 'Enter exactly 4 digits';
      return;
    }
    button.disabled = true;
    void (async () => {
      const current = await getLock();
      if (current && (await hashPin(input.value, current.salt)) === current.hash) {
        await chrome.storage.local.set({ [LOCK_KEY]: { ...current, locked: false } });
        last = Date.now();
      } else {
        status.textContent = 'Incorrect PIN';
        input.value = '';
        await new Promise((r) => setTimeout(r, 1000));
      }
    })()
      .catch(() => {
        status.textContent = 'Unable to unlock';
      })
      .finally(() => {
        button.disabled = false;
      });
  });
}
async function reload() {
  extras = await getExtras();
  lock = await getLock();
  appearance();
  render();
}
async function lockNow() {
  if (refreshing) return;
  refreshing = true;
  try {
    const x = await getLock();
    if (x && !x.locked) await chrome.storage.local.set({ [LOCK_KEY]: { ...x, locked: true } });
  } finally {
    refreshing = false;
  }
}
export async function initExtras() {
  await reload();
  chrome.storage.onChanged.addListener((c, a) => {
    if (a === 'local' && (c[EXTRA_KEY] || c[LOCK_KEY])) {
      last = Date.now();
      void reload().catch(console.error);
    }
  });
  for (const event of ['pointerdown', 'keydown', 'wheel', 'pointermove'])
    document.addEventListener(
      event,
      () => {
        if (!lock?.locked) last = Date.now();
      },
      { capture: true, passive: true },
    );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey && e.shiftKey && e.code === 'KeyL' && lock) {
        e.preventDefault();
        void lockNow().catch(console.error);
      }
    },
    true,
  );
  setInterval(() => {
    if (lock?.locked) render();
    else if (lock && extras.idle && Date.now() - last >= extras.idle * 60000)
      void lockNow().catch(console.error);
  }, 1000);
}
