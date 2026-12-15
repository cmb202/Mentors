// Everything the app remembers is kept in this browser only (localStorage).
// There is no server of ours: what Claude needs for a reply (see claude.js)
// goes straight from here to Anthropic. Settings can export it all to a
// backup file, or show a QR code that copies it to another device.

const KEY = "mentors.v1";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

// Settings chosen at setup: { traditions: [...], depth, differentViews, disclaimerSeen }
// differentViews: whether the daily pair may sometimes disagree (on unless turned off).
export function getSettings() {
  return load().settings || null;
}

export function saveSettings(settings) {
  const data = load();
  const before = (data.settings?.traditions || []).join();
  data.settings = settings;
  if (settings.traditions.join() !== before) delete data.today;   // new traditions, new passage
  save(data);
}

// The day's passage: { date: "2026-12-10", textId, passageId }, plus,
// once the mentor has paired it: echo { textId, passageId }, theme, and pool
// (the other passages it was offered, which it may also quote).
export function getToday() {
  return load().today || null;
}

export function saveToday(today) {
  const data = load();
  data.today = today;
  save(data);
}

// The last day the daily pair was "A Different View" (two passages that
// disagree), so they stay occasional: about once a week, twice at Deep.
export function getLastDifferentView() {
  return load().lastDifferentView || null;
}

export function saveLastDifferentView(date) {
  const data = load();
  data.lastDifferentView = date;
  save(data);
}

// The themes of the last few days' pools (newest first), so the same
// theme doesn't come round again within about a week.
export function getRecentThemes() {
  return load().recentThemes || [];
}

export function saveRecentTheme(id) {
  const data = load();
  data.recentThemes = [id, ...(data.recentThemes || []).filter((x) => x !== id)].slice(0, 7);
  save(data);
}

// The mentor's settings: { apiKey, model, voice, profile, notes }.
// The API key stays in this browser and is sent only to Anthropic.
//
// price: Anthropic's list prices in US dollars per million tokens (a token is
// about three quarters of a word), as of December 2026. Used only for the
// rough cost estimate in Settings; update them here if Anthropic's prices
// change (https://www.anthropic.com/pricing#api).
//   input: words sent to Claude; output: words Claude writes;
//   cacheWrite / cacheRead: the long instructions, stored briefly by
//   Anthropic and reused for the next reply at a lower price.
export const MODELS = [
  { id: "claude-sonnet-5-5", name: "Sonnet", note: "Balanced. The default.",
    price: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 } },
  { id: "claude-haiku-5-5", name: "Haiku", note: "Fastest and cheapest; lighter conversation.",
    price: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 } },
  { id: "claude-opus-5-5", name: "Opus", note: "Most capable; slower and costs more.",
    price: { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 } },
];

export function getMentor() {
  return { apiKey: "", model: MODELS[0].id, voice: "default", profile: "", notes: "", ...(load().mentor || {}) };
}

export function saveMentor(mentor) {
  const data = load();
  data.mentor = mentor;
  save(data);
}

// The running summary of past conversations (plain text the user can edit).
export function getSummary() {
  return load().summary || "";
}

export function saveSummary(text) {
  const data = load();
  data.summary = text;
  save(data);
}

// The day's conversation: { date, messages: [{ role, content }], closed }.
export function getConversation() {
  return load().conversation || null;
}

export function saveConversation(conversation) {
  const data = load();
  data.conversation = conversation;
  save(data);
}

// Usage, counted on this device from what Anthropic reports with each reply,
// by month and model: { "2026-12": { "claude-sonnet-5-5": { requests,
// input, output, cacheWrite, cacheRead } } }. Only for the estimate in
// Settings; Anthropic's Console has the exact bill.
export function addUsage(model, usage) {
  if (!usage) return;
  const data = load();
  const month = new Date().toISOString().slice(0, 7);
  data.usage ??= {};
  data.usage[month] ??= {};
  const u = (data.usage[month][model] ??= { requests: 0, input: 0, output: 0, cacheWrite: 0, cacheRead: 0 });
  u.requests += 1;
  u.input += usage.input_tokens || 0;
  u.output += usage.output_tokens || 0;
  u.cacheWrite += usage.cache_creation_input_tokens || 0;
  u.cacheRead += usage.cache_read_input_tokens || 0;
  save(data);
}

export function getUsage() {
  return load().usage || {};
}

export function clearUsage() {
  const data = load();
  delete data.usage;
  save(data);
}

// Passages the person has saved (newest first). Each keeps its own copy of
// the words as they were shown, with the citation, so the list (and its
// text file) stays readable even if a text in the library changes later:
// { key, textId, passageId, ref, title, tradition, credit, version, lang,
//   text, savedAt }. key is textId + ref, since a reading on Today can run
// over several passages and the reader saves them one at a time.
export function getSaved() {
  return load().saved || [];
}

export function isSaved(key) {
  return getSaved().some((s) => s.key === key);
}

export function addSaved(entry) {
  const data = load();
  data.saved = [{ ...entry, savedAt: new Date().toISOString() },
    ...(data.saved || []).filter((s) => s.key !== entry.key)];
  save(data);
}

export function removeSaved(key) {
  const data = load();
  data.saved = (data.saved || []).filter((s) => s.key !== key);
  save(data);
}

// Put back a passage removed by mistake, in its old place in the list.
export function restoreSaved(entry, index) {
  const data = load();
  const list = (data.saved || []).filter((s) => s.key !== entry.key);
  list.splice(Math.min(index, list.length), 0, entry);
  data.saved = list;
  save(data);
}

// Reminder times for the calendar file: { morning: "07:00", evening: "21:00" }
export function getReminders() {
  return { morning: "07:00", evening: "21:00", ...(load().reminders || {}) };
}

export function saveReminders(reminders) {
  const data = load();
  data.reminders = reminders;
  save(data);
}

// Everything, for a backup file or a move to another device. The API key is
// left out unless withKey is true.
export function exportAll({ withKey = true } = {}) {
  const data = load();
  if (!withKey && data.mentor) data.mentor = { ...data.mentor, apiKey: "" };
  return data;
}

// Incoming data without a key keeps the key already on this device.
export function keepKey(data) {
  const here = getMentor().apiKey;
  if (data.mentor && !data.mentor.apiKey && here) data.mentor = { ...data.mentor, apiKey: here };
  return data;
}

// Replace everything with what came from a backup or another device.
export function importAll(data) {
  if (!data || typeof data !== "object" || !data.settings || !Array.isArray(data.settings.traditions)) {
    throw new Error("That doesn't look like a Mentors backup.");
  }
  save(data);
}
