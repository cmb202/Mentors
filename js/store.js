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

// Settings chosen at setup: { traditions: [...], depth, disclaimerSeen }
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

// The mentor's settings: { apiKey, model, voice, profile, notes }.
// The API key stays in this browser and is sent only to Anthropic.
export const MODELS = [
  { id: "claude-sonnet-5-5", name: "Sonnet", note: "Balanced. The default." },
  { id: "claude-haiku-5-5", name: "Haiku", note: "Fastest and cheapest; lighter conversation." },
  { id: "claude-opus-5-5", name: "Opus", note: "Most capable; slower and costs more." },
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
