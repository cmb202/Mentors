// Everything the app remembers is kept in this browser only (localStorage).
// Nothing is sent anywhere. PR 4 adds export and import, for backups and
// moving to a new phone.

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
  data.settings = settings;
  delete data.today;            // traditions may have changed; pick a new passage
  save(data);
}

// The day's passage: { date: "2026-12-10", textId, passageId }
export function getToday() {
  return load().today || null;
}

export function saveToday(today) {
  const data = load();
  data.today = today;
  save(data);
}
