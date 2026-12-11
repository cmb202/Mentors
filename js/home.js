// The home screen (#/): the morning and evening prompts, the day's passage
// and its echo, and the conversation with the mentor.
//
// Both prompts are always shown. The one that fits the time of day is
// highlighted and listed first; tap the other to switch.
// The passages stay the same all day, unless you ask for another.

import { getCatalog, getText, esc, passageHTML } from "./data.js";
import { getSettings, getToday, saveToday, getMentor } from "./store.js";
import { todayString, pickRandom } from "./readings.js";
import { choosePair, quotable, showConversation } from "./mentor.js";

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

// A random reading from the user's traditions (used before there's an API
// key, or if the mentor can't be reached).
async function randomRef(settings) {
  const catalog = await getCatalog();
  const tradition = pickRandom(settings.traditions);
  const text = pickRandom(catalog.texts.filter((t) => t.tradition === tradition));
  const t = await getText(text.id);
  return { textId: t.id, passageId: pickRandom(t.passages).id };
}

// Today's readings: the ones saved for today, or a new choice.
// With an API key, the mentor picks a main passage and a theme-matched echo,
// once a day (or when "Another passage" is tapped).
async function todaysReadings(settings, fresh, status) {
  let saved = getToday();
  const hasKey = !!getMentor().apiKey;
  // Choose again on a new day, on "Another passage", or when a key has been
  // added since today's passage was picked at random.
  if (fresh || !saved || saved.date !== todayString() || (hasKey && !saved.mentorTried)) {
    saved = null;
    if (hasKey) {
      status("Choosing today's passages…");
      try {
        const pair = await choosePair(settings);
        saved = { date: todayString(), ...pair.main, echo: pair.echo, theme: pair.theme, pool: pair.pool, mentorTried: true };
      } catch (err) {
        pairingError = err.message;
      }
    }
    if (!saved) saved = { date: todayString(), ...(await randomRef(settings)), mentorTried: hasKey };
    saveToday(saved);
  }
  const main = await quotable(saved);
  const echo = saved.echo ? await quotable(saved.echo) : null;
  const pool = await Promise.all((saved.pool || []).map(quotable));
  return { main, echo, theme: saved.theme, pool: pool.filter(Boolean),
    mainPlain: saved.plain, echoPlain: saved.echo?.plain };
}

let pairingError = "";

// A passage card: the translator's exact words, then (once the mentor has
// written one) a plain-English version, clearly labeled as a paraphrase.
function readingHTML(r, tradName, plain) {
  const plainHTML = plain
    ? `<p class="plain"><span class="plain-label">In plain words · a paraphrase</span>${esc(plain)}</p>`
    : "";
  return passageHTML(r.t, r.text, r.ref).replace('<div class="cite">',
    `${plainHTML}<div class="cite">${esc(tradName)} · ${esc(r.title)} · `);
}

export async function showHome(view, { fresh = false } = {}) {
  const settings = getSettings();
  const mentor = getMentor();
  const now = chosenTime || likelyTime();
  const order = now === "morning" ? ["morning", "evening"] : ["evening", "morning"];
  const catalog = await getCatalog();
  const tradName = (id) => catalog.traditions.find((x) => x.id === id).name;
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  pairingError = "";
  const { main, echo, theme, pool, mainPlain, echoPlain } = await todaysReadings(settings, fresh,
    (msg) => { view.innerHTML = `<p class="muted small date">${esc(date)}</p><p class="muted">${esc(msg)}</p>`; });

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

    <h2>A Passage for Today${theme ? ` <span class="muted small">· ${esc(theme)}</span>` : ""}</h2>
    ${readingHTML(main, tradName(main.tradition), mainPlain)}
    ${echo ? `
      <h3 class="echo-title">Echo</h3>
      ${readingHTML(echo, tradName(echo.tradition), echoPlain).replace('class="passage"', 'class="passage echo"')}` : ""}
    <p><button type="button" id="another">Another passage</button></p>
    ${pairingError ? `<p class="error small">Couldn't choose today's pair: ${esc(pairingError)}</p>` : ""}

    <h2 id="talk">What's on your mind?</h2>
    <div id="conversation">
      ${mentor.apiKey ? "" : `
        <p class="muted">To start a conversation, and to have today's passage paired
          with an echo from another tradition, add your Claude API key in
          <a href="#/setup">Settings</a>.</p>`}
    </div>`;

  view.querySelectorAll(".prompt").forEach((b) => {
    b.addEventListener("click", () => {
      chosenTime = b.dataset.time;
      showHome(view);
    });
  });
  view.querySelector("#another").addEventListener("click", () => showHome(view, { fresh: true }));

  if (mentor.apiKey) {
    const passages = [main, echo, ...pool].filter(Boolean)
      .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i);
    showConversation(view.querySelector("#conversation"), {
      settings,
      names: settings.traditions.map(tradName),
      time: () => chosenTime || likelyTime(),
      main: main.id,
      echo: echo?.id,
      passages,
    });
  }
}
