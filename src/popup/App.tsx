import { useEffect, useState, useRef } from 'react';
import { ShieldCheck, EyeOff, Settings2, Power, RotateCcw, ExternalLink } from 'lucide-react';
import Tools from './Tools';
import Toggle from '../components/Toggle';
import { DEFAULT_SETTINGS, getSettings, saveSettings, resetSettings } from '../storage/settings';
import type { ExtensionSettings } from '../types/settings';
import './App.css';
import './Matrix.css';

type Panel = 'privacy' | 'lock' | 'theme' | 'tools' | 'backup';
const panels: { id: Panel; label: string }[] = [
  { id: 'privacy', label: 'Privacy' },
  { id: 'lock', label: 'Lock' },
  { id: 'theme', label: 'Theme' },
  { id: 'tools', label: 'Tools' },
  { id: 'backup', label: 'Backup' },
];
const glyphs = '01アイウエオカキクケコサシスセソ0123456789';
function MatrixRain() {
  return (
    <div className="matrix-rain" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 100) / 18}%`,
            animationDelay: `-${i * 0.83}s`,
            animationDuration: `${5 + (i % 5)}s`,
          }}
        >
          {Array.from({ length: 23 }, (_, j) => glyphs[(i * 7 + j * 11) % glyphs.length]).join(' ')}
        </span>
      ))}
    </div>
  );
}

type PrivacyKey =
  | 'blurContactNames'
  | 'blurContactPhotos'
  | 'blurRecentMessages'
  | 'blurConversationMessages'
  | 'revealOnHover'
  | 'blurMedia'
  | 'blurTypingArea'
  | 'blurChatHeader';
const features: { key: PrivacyKey; label: string; description: string }[] = [
  {
    key: 'blurContactNames',
    label: 'Blur contact names',
    description: 'Hide contact and group names, including supported group senders',
  },
  {
    key: 'blurContactPhotos',
    label: 'Blur profile photos',
    description: 'Hide contact and supported group sender avatars',
  },
  {
    key: 'blurRecentMessages',
    label: 'Blur recent messages',
    description: 'Hide chat list message previews',
  },
  {
    key: 'blurConversationMessages',
    label: 'Blur conversation messages',
    description: 'Hide complete message bubbles, including files, images, videos and text',
  },
  {
    key: 'blurMedia',
    label: 'Blur media only',
    description: 'Hide supported images and videos in conversations',
  },
  {
    key: 'blurTypingArea',
    label: 'Blur typing area',
    description: 'Hide the message composer text',
  },
  {
    key: 'blurChatHeader',
    label: 'Blur conversation header',
    description: 'Hide the active chat header including names and controls',
  },
  {
    key: 'revealOnHover',
    label: 'Reveal on hover',
    description: 'Smoothly reveal content on hover; conceal immediately on exit',
  },
];

export default function App() {
  const fullPage = new URLSearchParams(window.location.search).has('full') || import.meta.env.DEV;
  useEffect(() => {
    document.documentElement.toggleAttribute('data-bhive-fullpage', fullPage);
    return () => document.documentElement.removeAttribute('data-bhive-fullpage');
  }, [fullPage]);
  const [panel, setPanel] = useState<Panel>('privacy');
  const [motion, setMotion] = useState(true);
  const [settings, setSettings] = useState<ExtensionSettings>({
    ...DEFAULT_SETTINGS,
  });
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const current = useRef(settings);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const revision = useRef(0);
  const preview = typeof chrome === 'undefined' || !chrome.storage?.local;

  useEffect(() => {
    let active = true;
    const load = preview ? Promise.resolve({ ...DEFAULT_SETTINGS }) : getSettings();
    void load
      .then((value) => {
        if (!active) return;
        current.current = value;
        setSettings(value);
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setError(true);
          setStatus('Unable to load settings. Reopen the popup.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const listener = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local' && changes.bhiveWhatsAppGuardSettings)
        void getSettings()
          .then((value) => {
            if (active) {
              current.current = value;
              setSettings(value);
            }
          })
          .catch(console.error);
    };
    if (!preview) chrome.storage.onChanged.addListener(listener);
    return () => {
      active = false;
      if (!preview) chrome.storage.onChanged.removeListener(listener);
    };
  }, [preview]);

  function update<K extends keyof ExtensionSettings>(key: K, value: ExtensionSettings[K]) {
    if (!ready || busy) return;
    const next = { ...current.current, [key]: value };
    current.current = next;
    setSettings(next);
    const id = ++revision.current;
    if (preview) {
      setStatus('Preview only — not saved');
      return;
    }
    setStatus('Saving…');
    setError(false);
    queue.current = queue.current.then(async () => {
      try {
        await saveSettings(next);
        if (id === revision.current) {
          setStatus('Settings saved');
          setError(false);
        }
      } catch {
        if (id === revision.current) {
          setStatus('Save failed. Reopen popup to check saved preferences.');
          setError(true);
        }
      }
    });
  }

  async function restore() {
    if (!ready || busy) return;
    setBusy(true);
    ++revision.current;
    setError(false);
    try {
      await queue.current;
      const value = preview ? { ...DEFAULT_SETTINGS } : await resetSettings();
      current.current = value;
      setSettings(value);
      setStatus(preview ? 'Preview defaults restored' : 'Default settings restored');
    } catch {
      setError(true);
      setStatus('Unable to restore defaults');
    } finally {
      setBusy(false);
    }
  }

  const disabled = !ready || busy;
  const featureDisabled = disabled || !settings.enabled;
  const version = preview ? '0.0.1' : chrome.runtime.getManifest().version;
  if (loading) return <main className="loading">Loading bHiVE Guard…</main>;
  return (
    <main className={`app matrix-app ${motion ? '' : 'matrix-paused'}`}>
      <header className="app-header">
        <div className="brand-icon" aria-hidden="true">
          <img src={`${import.meta.env.BASE_URL}icons/brand.svg`} alt="" width="46" height="46" />
        </div>
        <div className="brand">
          <h1>
            bHiVE <span>Guard</span>
          </h1>
          <p>MATRIX // CONTROL SYSTEM</p>
        </div>
        <span className="version">v{version}</span>
      </header>
      {preview && (
        <p className="notice">
          Browser preview · settings are not persisted and WhatsApp is not affected.
        </p>
      )}
      <section className="hero-card">
        <MatrixRain />
        <div className="hero-top">
          <ShieldCheck size={32} />
          <span className={`badge ${settings.enabled ? '' : 'inactive'}`}>
            <i />
            {settings.enabled ? 'ENABLED' : 'DISABLED'}
          </span>
        </div>
        <h2>Your Privacy. Your Control.</h2>
        <p>Protect, personalize and enhance your WhatsApp Web experience.</p>
        <a
          className="whatsapp-button"
          href="https://web.whatsapp.com/"
          target="_blank"
          rel="noreferrer"
        >
          Open WhatsApp Web <ExternalLink size={14} />
        </a>
      </section>
      <nav className="matrix-nav" aria-label="Control panel">
        {panels.map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={panel === p.id}
            onClick={() => setPanel(p.id)}
          >
            {p.label}
          </button>
        ))}
      </nav>
      <div className="matrix-actions">
        <button
          className="matrix-motion"
          type="button"
          aria-pressed={motion}
          onClick={() => setMotion((v) => !v)}
        >
          Digital rain: {motion ? 'ON' : 'OFF'}
        </button>
        {!fullPage && (
          <button
            className="matrix-motion"
            type="button"
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('full', '1');
              if (preview) window.open(url.href, '_blank', 'noopener');
              else void chrome.tabs.create({ url: url.href });
            }}
          >
            Expand dashboard ↗
          </button>
        )}
      </div>
      <div hidden={panel !== 'privacy'}>
        <div className="privacy-grid">
          <section className="card">
            <h2 className="section-title">
              <Power size={17} />
              Extension control
            </h2>
            <Toggle
              label="Enable bHiVE Guard"
              description="Activate configured privacy features"
              checked={settings.enabled}
              disabled={disabled}
              onChange={(v) => update('enabled', v)}
            />
          </section>
          <section className="card">
            <h2 className="section-title">
              <EyeOff size={17} />
              Privacy protection
            </h2>
            {features.map((f) => (
              <Toggle
                key={f.key}
                label={f.label}
                description={f.description}
                checked={settings[f.key]}
                disabled={featureDisabled}
                onChange={(v) => update(f.key, v)}
              />
            ))}
          </section>
          <section className="card">
            <h2 className="section-title">
              <Settings2 size={17} />
              Appearance settings
            </h2>
            <label className="range-header" htmlFor="blur-intensity">
              Blur intensity <strong>{settings.blurIntensity}px</strong>
            </label>
            <input
              id="blur-intensity"
              className="range"
              type="range"
              min={2}
              max={20}
              value={settings.blurIntensity}
              disabled={featureDisabled}
              onChange={(e) => update('blurIntensity', Number(e.target.value))}
            />
            <div className="range-labels">
              <span>Light</span>
              <span>Strong</span>
            </div>
          </section>
        </div>
        <button className="reset-button" disabled={disabled} onClick={() => void restore()}>
          <RotateCcw size={15} />
          {busy ? 'Restoring…' : 'Restore default settings'}
        </button>
        <div className={`save-status ${error ? 'error' : ''}`} role="status">
          {status}
        </div>
      </div>
      <Tools preview={preview} panel={panel} />
      <footer>
        <strong>bHiVE WhatsApp Guard</strong>
        <span>Protect · Personalize · Simplify</span>
        <small>Visual privacy only · Independent extension, not affiliated with WhatsApp.</small>
      </footer>
    </main>
  );
}
