import { useEffect, useState } from 'react';
import {
  defaults,
  getExtras,
  getLock,
  hashPin,
  normalizeExtras,
  EXTRA_KEY,
  LOCK_KEY,
  type Extras,
  type Lock,
} from '../shared/extras';
import { getSettings, normalizeSettings, STORAGE_KEY } from '../storage/settings';
export default function Tools({ preview, panel }: { preview: boolean; panel: string }) {
  const [x, setX] = useState<Extras>(defaults);
  const [lock, setLock] = useState<Lock | null>(null);
  const [ready, setReady] = useState(preview);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [pin, setPin] = useState('');
  const [old, setOld] = useState('');
  const [show, setShow] = useState(false);
  const [reply, setReply] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [label, setLabel] = useState('');
  const [edit, setEdit] = useState('');
  const [reminder, setReminder] = useState('');
  const [when, setWhen] = useState('');
  // Keep the render pure; update the clock outside rendering.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const t = (en: string, bn: string) => (x.language === 'bn' ? bn : en);
  useEffect(() => {
    if (preview) return;
    let active = true;
    const load = () => {
      void Promise.all([getExtras(), getLock()])
        .then(([a, b]) => {
          if (active) {
            setX(a);
            setLock(b);
            setReady(true);
          }
        })
        .catch(() => {
          if (active) setStatus('Unable to load tools');
        });
    };
    load();
    const listener = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local' && (changes[EXTRA_KEY] || changes[LOCK_KEY])) load();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, [preview]);
  async function run(fn: () => Promise<void>) {
    if (busy || !ready) return;
    setBusy(true);
    setStatus('');
    try {
      await fn();
      setStatus(t('Done', 'সম্পন্ন'));
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  }
  async function save(next: Extras) {
    const value = normalizeExtras(next);
    if (!preview) await chrome.storage.local.set({ [EXTRA_KEY]: value });
    setX(value);
  }
  function change<K extends keyof Extras>(key: K, value: Extras[K]) {
    void run(() => save({ ...x, [key]: value }));
  }
  async function configurePin(remove = false) {
    if (preview) throw Error('Install extension to use screen lock');
    const current = await getLock();
    if (current && (await hashPin(old, current.salt)) !== current.hash)
      throw Error('Current PIN is incorrect');
    if (remove) {
      await chrome.storage.local.remove(LOCK_KEY);
      setLock(null);
    } else {
      if (!/^\d{4}$/.test(pin)) throw Error('Use exactly 4 digits');
      const salt = crypto.randomUUID();
      const value = {
        salt,
        hash: await hashPin(pin, salt),
        locked: current?.locked ?? false,
      };
      await chrome.storage.local.set({ [LOCK_KEY]: value });
      setLock(value);
    }
    setPin('');
    setOld('');
  }
  async function wallpaper(file: File) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1400000)
      throw Error('Choose a PNG, JPEG or WebP under 1.4 MB');
    const value = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    await save({ ...x, wallpaper: value });
  }
  async function backup() {
    if (preview) throw Error('Install extension first');
    const blob = new Blob(
      [
        JSON.stringify(
          { format: 'bhive-guard-1', settings: await getSettings(), extras: x },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bhive-guard-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function restore(file: File) {
    if (preview) throw Error('Install extension first');
    if (file.size > 4000000) throw Error('Backup too large');
    const data = JSON.parse(await file.text());
    if (data?.format !== 'bhive-guard-1' || !data.settings || !data.extras)
      throw Error('Invalid backup');
    if (
      !window.confirm('Replace current privacy and productivity settings? PIN remains unchanged.')
    )
      return;
    const value = normalizeExtras(data.extras);
    await chrome.storage.local.set({
      [STORAGE_KEY]: normalizeSettings(data.settings),
      [EXTRA_KEY]: value,
    });
    setX(value);
  }
  const disabled = busy || !ready;
  return (
    <div className="tools" hidden={panel === 'privacy'} data-panel={panel}>
      <fieldset disabled={disabled}>
        <section className="card">
          <h2 className="section-title">{t('Screen lock', 'স্ক্রিন লক')}</h2>
          <p>
            {t(
              'Local visual overlay, not account security. All open WhatsApp tabs share lock state.',
              'স্থানীয় দৃশ্যমান পর্দা; অ্যাকাউন্ট নিরাপত্তা নয়।',
            )}
          </p>
          {lock && (
            <input
              aria-label="Current PIN"
              placeholder="Current PIN"
              type={show ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={12}
              style={{ textAlign: 'center', letterSpacing: '.3em' }}
              value={old}
              onChange={(e) => setOld(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))}
            />
          )}
          <input
            aria-label="New PIN"
            placeholder="New PIN (4 digits)"
            type={show ? 'text' : 'password'}
            inputMode="numeric"
            minLength={4}
            maxLength={4}
            pattern="[0-9]{4}"
            style={{ textAlign: 'center', letterSpacing: '.3em' }}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
          />
          <label>
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />{' '}
            {t('Show PIN', 'পিন দেখান')}
          </label>
          <div className="tool-row">
            <button onClick={() => void run(() => configurePin())}>
              {lock ? t('Change PIN', 'পিন পরিবর্তন') : t('Set PIN', 'পিন সেট করুন')}
            </button>
            {lock && (
              <>
                <button onClick={() => void run(() => configurePin(true))}>
                  {t('Remove PIN', 'পিন সরান')}
                </button>
                <button
                  onClick={() =>
                    void run(async () => {
                      const current = await getLock();
                      if (current)
                        await chrome.storage.local.set({
                          [LOCK_KEY]: { ...current, locked: true },
                        });
                    })
                  }
                >
                  {t('Lock now', 'লক করুন')}
                </button>
              </>
            )}
          </div>
          <label>
            {t('Auto-lock after inactivity', 'নিষ্ক্রিয় থাকলে লক')}
            <select value={x.idle} onChange={(e) => change('idle', Number(e.target.value))}>
              {[0, 1, 5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} min` : 'Off'}
                </option>
              ))}
            </select>
          </label>
          <p>Alt + Shift + L · WhatsApp tab</p>
        </section>
        <section className="card">
          <h2 className="section-title">{t('Customization', 'কাস্টমাইজেশন')}</h2>
          <label>
            {t('Chat surface theme', 'চ্যাট থিম')}
            <select
              value={x.theme}
              onChange={(e) => change('theme', e.target.value as Extras['theme'])}
            >
              {['default', 'light', 'dark', 'amoled', 'matrix'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            {t('Message font size', 'বার্তার ফন্ট')}: {x.fontSize}px
            <input
              type="range"
              min={12}
              max={22}
              value={x.fontSize}
              onChange={(e) => change('fontSize', Number(e.target.value))}
            />
          </label>
          <label>
            {t('Local wallpaper', 'ওয়ালপেপার')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void run(() => wallpaper(f));
                e.target.value = '';
              }}
            />
          </label>
          <button onClick={() => change('wallpaper', '')}>
            {t('Remove wallpaper', 'ওয়ালপেপার সরান')}
          </button>
        </section>
        <section className="card">
          <h2 className="section-title">{t('Quick replies', 'দ্রুত উত্তর')}</h2>
          <textarea
            placeholder={t('Write reusable reply', 'উত্তর লিখুন')}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={5000}
          />
          <button
            onClick={() =>
              void run(async () => {
                if (!reply.trim()) return;
                await save({ ...x, replies: [...x.replies, reply.trim()] });
                setReply('');
              })
            }
          >
            {t('Add reply', 'যোগ করুন')}
          </button>
          {x.replies.map((r, i) => (
            <div className="tool-item" key={i}>
              <p>{r}</p>
              <button onClick={() => void run(() => navigator.clipboard.writeText(r))}>
                {t('Copy', 'কপি')}
              </button>
              <button
                onClick={() =>
                  change(
                    'replies',
                    x.replies.filter((_, j) => j !== i),
                  )
                }
              >
                {t('Delete', 'মুছুন')}
              </button>
            </div>
          ))}
        </section>
        <section className="card">
          <h2 className="section-title">{t('Contact notes & labels', 'যোগাযোগ নোট ও লেবেল')}</h2>
          <p>
            {t(
              'Use your own contact reference; no chat data is collected.',
              'নিজের যোগাযোগের নাম লিখুন।',
            )}
          </p>
          <input
            placeholder="Contact reference"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={150}
          />
          <input
            placeholder="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={80}
          />
          <textarea
            placeholder="Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={5000}
          />
          <button
            onClick={() =>
              void run(async () => {
                if (!contact.trim()) throw Error('Enter contact reference');
                const item = {
                  id: edit || crypto.randomUUID(),
                  contact: contact.trim(),
                  label,
                  text: note,
                };
                await save({
                  ...x,
                  notes: [...x.notes.filter((n) => n.id !== item.id), item],
                });
                setContact('');
                setLabel('');
                setNote('');
                setEdit('');
              })
            }
          >
            {edit ? t('Update note', 'আপডেট') : t('Save note', 'সংরক্ষণ')}
          </button>
          {x.notes.map((n) => (
            <div className="tool-item" key={n.id}>
              <strong>
                {n.contact} · {n.label}
              </strong>
              <p>{n.text}</p>
              <button
                onClick={() => {
                  setEdit(n.id);
                  setContact(n.contact);
                  setNote(n.text);
                  setLabel(n.label);
                }}
              >
                {t('Edit', 'সম্পাদনা')}
              </button>
              <button
                onClick={() =>
                  change(
                    'notes',
                    x.notes.filter((a) => a.id !== n.id),
                  )
                }
              >
                {t('Delete', 'মুছুন')}
              </button>
            </div>
          ))}
        </section>
        <section className="card">
          <h2 className="section-title">{t('Reminders', 'রিমাইন্ডার')}</h2>
          <input
            placeholder="Reminder"
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
            maxLength={500}
          />
          <input
            aria-label="Reminder time"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
          <button
            onClick={() =>
              void run(async () => {
                const time = new Date(when).getTime();
                if (!reminder.trim() || !Number.isFinite(time) || time <= Date.now())
                  throw Error('Enter a reminder and future date');
                await save({
                  ...x,
                  reminders: [
                    ...x.reminders,
                    {
                      id: crypto.randomUUID(),
                      text: reminder.trim(),
                      when: time,
                    },
                  ],
                });
                setReminder('');
                setWhen('');
              })
            }
          >
            {t('Add reminder', 'যোগ করুন')}
          </button>
          {x.reminders.map((r) => (
            <div key={r.id} className="tool-item">
              <strong>{r.text}</strong>
              <p>
                {new Date(r.when).toLocaleString()} {r.when <= now ? ' · Due' : ''}
              </p>
              <button
                onClick={() =>
                  change(
                    'reminders',
                    x.reminders.filter((a) => a.id !== r.id),
                  )
                }
              >
                {t('Delete', 'মুছুন')}
              </button>
            </div>
          ))}
        </section>
        <section className="card">
          <h2 className="section-title">{t('Backup & language', 'ব্যাকআপ ও ভাষা')}</h2>
          <label>
            {t('Tools language', 'টুলের ভাষা')}
            <select
              value={x.language}
              onChange={(e) => change('language', e.target.value as Extras['language'])}
            >
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
            </select>
          </label>
          <button onClick={() => void run(backup)}>{t('Export backup', 'ব্যাকআপ রপ্তানি')}</button>
          <label>
            {t('Import backup', 'ব্যাকআপ আমদানি')}
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void run(() => restore(f));
                e.target.value = '';
              }}
            />
          </label>
          <p>
            {t(
              'Backups contain private notes and templates in plain text. PIN excluded.',
              'ব্যাকআপে ব্যক্তিগত নোট থাকে। পিন থাকে না।',
            )}
          </p>
        </section>
      </fieldset>
      <p role="status" className="save-status">
        {status}
      </p>
    </div>
  );
}
