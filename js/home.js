// The home screen (#/): the morning and evening prompts, and the day's passage.
//
// Both prompts are always shown. The one that fits the time of day is
// highlighted and listed first; tap the other to switch.
// The passage stays the same all day, unless you ask for another.
// From PR 3, the mentor will pick a theme-matched echo to go with it.

import { getCatalog, getText, esc, passageHTML } from "./data.js";
import { getSettings, getToday, saveToday } from "./store.js";
import { todayString, pickRandom, readingAt } from "./readings.js";

const PROMPTS = {
  morning: { title: "Morning", question: "What is up to me today?",
    help: "Set an intention: what is in your power today, and what isn't." },
  evening: { title: "Evening", question: "What gave you life today, and what drained it?",
    help: "A brief look back over the day, without judging it." },
};

// At the Deep level the evening prompt keeps Ignatius's own terms.
const DEEP_EVENING = {
  question: "Where was there consolation today, and where desolation?",
  help: "A brief examen: look back over the day without judging it.",
};

function promptFor(time, settings) {
  if (time === "evening" && settings.depth === "deep") return { ...PROMPTS.evening, ...DEEP_EVENING };
  return PROMPTS[time];
}

let chosenTime = null;   // a tap on the other prompt lasts until the app reloads

function likelyTime(d = new Date()) {
  return d.getHours() < 15 ? "morning" : "evening";
}

// Find a random reading from the user's traditions.
async function randomReading(settings) {
  const catalog = await getCatalog();
  const tradition = pickRandom(settings.traditions);
  const text = pickRandom(catalog.texts.filter((t) => t.tradition === tradition));
  const t = await getText(text.id);
  return readingAt(t, Math.floor(Math.random() * t.passages.length));
}

// Today's reading: the one saved for today, or a new one.
async function todaysReading(settings, fresh = false) {
  const saved = getToday();
  if (!fresh && saved && saved.date === todayString()) {
    const t = await getText(saved.textId);
    const i = t.passages.findIndex((p) => p.id === saved.passageId);
    if (i >= 0) return readingAt(t, i);
  }
  const r = await randomReading(settings);
  saveToday({ date: todayString(), textId: r.textId, passageId: r.passageId });
  return r;
}

export async function showHome(view, { fresh = false } = {}) {
  const settings = getSettings();
  const now = chosenTime || likelyTime();
  const order = now === "morning" ? ["morning", "evening"] : ["evening", "morning"];
  const reading = await todaysReading(settings, fresh);
  const t = await getText(reading.textId);
  const catalog = await getCatalog();
  const tradName = catalog.traditions.find((x) => x.id === t.tradition).name;

  const date = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  view.innerHTML = `
    <p class="muted small date">${esc(date)}</p>

    <div class="prompts">
      ${order.map((k) => `
        <button type="button" class="prompt ${k === now ? "current" : ""}" data-time="${k}">
          <span class="prompt-title">${promptFor(k, settings).title}</span>
          <span class="prompt-question">${esc(promptFor(k, settings).question)}</span>
          ${k === now ? `<span class="prompt-help muted small">${esc(promptFor(k, settings).help)}</span>` : ""}
        </button>`).join("")}
    </div>

    <h2>Today's passage <span class="muted small">· ${esc(tradName)}</span></h2>
    <p class="muted small">${esc(t.title)}</p>
    ${passageHTML(t, reading.items.map((p) => p.text).join("\n\n"), reading.ref)}
    <p><button type="button" id="another">Another passage</button></p>

    <p class="muted small coming">Coming next: your mentor will pair this with an echo from
      another of your traditions, and you'll be able to talk it through.</p>`;

  view.querySelectorAll(".prompt").forEach((b) => {
    b.addEventListener("click", () => {
      chosenTime = b.dataset.time;
      showHome(view);
    });
  });
  view.querySelector("#another").addEventListener("click", () => showHome(view, { fresh: true }));
}
