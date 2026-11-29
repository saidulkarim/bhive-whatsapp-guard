import { getSettings, saveSettings } from '../storage/settings';
import { getExtras, EXTRA_KEY } from '../shared/extras';
const PREFIX = 'bhive-reminder:';
async function sync() {
  const x = await getExtras();
  const existing = await chrome.alarms.getAll();
  const wanted = new Set(x.reminders.filter((r) => r.when > Date.now()).map((r) => PREFIX + r.id));
  for (const a of existing)
    if (a.name.startsWith(PREFIX) && !wanted.has(a.name)) await chrome.alarms.clear(a.name);
  for (const r of x.reminders)
    if (r.when > Date.now()) {
      const a = existing.find((a) => a.name === PREFIX + r.id);
      if (!a || a.scheduledTime !== r.when)
        await chrome.alarms.create(PREFIX + r.id, { when: r.when });
    }
}
chrome.runtime.onInstalled.addListener(() => {
  void getSettings().then(saveSettings).then(sync).catch(console.error);
});
chrome.runtime.onStartup.addListener(() => {
  void sync().catch(console.error);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[EXTRA_KEY]) void sync().catch(console.error);
});
chrome.alarms.onAlarm.addListener((a) => {
  if (!a.name.startsWith(PREFIX)) return;
  void (async () => {
    const x = await getExtras();
    if (!x.reminders.some((r) => PREFIX + r.id === a.name)) return;
    await chrome.notifications.create(a.name, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'bHiVE Guard',
      message: 'You have a due reminder. Open bHiVE Guard to view it.',
    });
  })().catch(console.error);
});
