// The home screen (#/): the morning and evening prompts, the day's passage
// and its echo, and the conversation with the mentor.
//
// At the top, two icons: a sun for the Morning Intention and a moon for
// the Evening Examen. The one that fits the time of day is highlighted.
// Tapping one glides down past the passage to the conversation, where that
// prompt's box sits just above "What's on your mind?". Before any tap, the
// box shown there is the one that fits the time of day.
// The passages stay the same all day, unless you ask for another.

import { installReminder, wireInstall } from "./install.js";
import { iconHTML, timeIconHTML } from "./icons.js";
import { getCatalog, getText, dailyIds, esc, passageHTML, hasClaudeTranslation, UNVALIDATED_NOTE } from "./data.js";
import { getSettings, getToday, saveToday, getMentor } from "./store.js";
import { todayString, pickRandom } from "./readings.js";
import { choosePair, quotable, showConversation, themesFor } from "./mentor.js";

const PROMPTS = {
  morning: { title: "Morning Intention", question: "What's ahead today? How will you meet it?",
    help: "What is in your power today? What isn't? Set an intention and act." },
  evening: { title: "Evening Examen", question: "How did you meet the day? What did you notice? What's next?",
    help: "A brief look back over the day, without judging it." },
};

function promptFor(time) {
  return PROMPTS[time];
}

// The prompt's box, exactly as it has always looked.
function promptBoxHTML(k) {
  return `
    <div class="prompt current">
      <span class="prompt-title">${promptFor(k).title}</span>
      <span class="prompt-question">${esc(promptFor(k).question)}</span>
      <span class="prompt-help muted small">${esc(promptFor(k).help)}</span>
    </div>`;
}

// Glide down to an element slowly and gently (the browser's own smooth
// scroll is quick). GLIDE_MS sets how long it takes. A touch, wheel or key
// press stops it, so it never fights someone who starts scrolling.
const GLIDE_MS = 1600;
function glideTo(el) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const end = Math.min(el.getBoundingClientRect().top + scrollY - margin,
    document.documentElement.scrollHeight - innerHeight);
  const start = scrollY;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return scrollTo(0, end);
  const t0 = performance.now();
  let stopped = false;
  const stop = () => { stopped = true; };
  const events = ["wheel", "touchstart", "keydown"];
  events.forEach((e) => addEventListener(e, stop, { once: true, passive: true }));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  (function step(now) {
    const t = Math.min((now - t0) / GLIDE_MS, 1);
    if (stopped) return;
    scrollTo(0, start + (end - start) * ease(t));
    if (t < 1) requestAnimationFrame(step);
    else events.forEach((e) => removeEventListener(e, stop));
  })(t0);
}

let chosenTime = null;   // a tap on the other prompt lasts until the app reloads

function likelyTime(d = new Date()) {
  return d.getHours() < 15 ? "morning" : "evening";
}

// A random reading from the user's traditions (used before there's an API
// key, or if the mentor can't be reached).
async function randomRef(settings, themeId = null) {
  if (themeId) {
    const theme = (await themesFor(settings)).find((t) => t.id === themeId);
    const refs = theme ? Object.values(theme.byTrad).flat() : [];
    if (refs.length) return pickRandom(refs);
  }
  const catalog = await getCatalog();
  const tradition = pickRandom(settings.traditions);
  const text = pickRandom(catalog.texts.filter((t) => t.tradition === tradition));
  const t = await getText(text.id);
  return { textId: t.id, passageId: pickRandom(await dailyIds(t)) };
}

// Today's readings: the ones saved for today, or a new choice.
// With an API key, the mentor picks a main passage and a theme-matched echo,
// once a day (or when "Another passage" is tapped).
async function todaysReadings(settings, fresh, status, themeId = null) {
  let saved = getToday();
  const hasKey = !!getMentor().apiKey;
  // Choose again on a new day, on "Another passage", or when a key has been
  // added since today's passage was picked at random.
  if (fresh || !saved || saved.date !== todayString() || (hasKey && !saved.mentorTried)) {
    saved = null;
    if (hasKey) {
      status("Choosing today's passages…");
      try {
        const pair = await choosePair(settings, { themeId });
        saved = { date: todayString(), ...pair.main, echo: pair.echo, kind: pair.kind, difference: pair.difference,
          theme: pair.theme, themeId: pair.themeId, pool: pair.pool, mentorTried: true };
      } catch (err) {
        pairingError = err.message;
      }
    }
    if (!saved) saved = { date: todayString(), ...(await randomRef(settings, themeId)), mentorTried: hasKey };
    saveToday(saved);
  }
  const main = await quotable(saved);
  const echo = saved.echo ? await quotable(saved.echo) : null;
  const pool = await Promise.all((saved.pool || []).map(quotable));
  return { main, echo, kind: saved.kind, difference: saved.difference, theme: saved.theme, pool: pool.filter(Boolean),
    mainPlain: saved.plain, echoPlain: saved.echo?.plain };
}

let pairingError = "";

// A passage card: the translator's exact words, then (once the mentor has
// written one) a plain-English version, clearly labeled as a paraphrase.
// The plain version stays folded away until tapped.
function readingHTML(r, tradName, plain) {
  const plainHTML = plain
    ? `<details class="plain"><summary class="plain-label">In plain words · a paraphrase</summary><p>${esc(plain)}</p></details>`
    : "";
  // The citation goes at the top of the card, with the tradition's icon.
  const html = passageHTML(r.t, r.text, r.ref, "", { alt: r.alt, shown: r.shown, notes: r.notes,
    save: { passageId: r.passageId, tradition: tradName } });
  const cite = html.match(/<div class="cite">[\s\S]*?<\/div>/)[0]
    .replace('<div class="cite">',
      `<div class="cite cite-top">${iconHTML(r.tradition)}<span>${esc(tradName)} · ${esc(r.title)} · `)
    .replace(/<\/div>$/, "</span></div>");
  return html
    .replace(/\s*<div class="cite">[\s\S]*?<\/div>/, plainHTML)
    .replace(/(<article[^>]*>)/, `$1${cite}`);
}

export async function showHome(view, { fresh = false, themeId = null } = {}) {
  const settings = getSettings();
  const mentor = getMentor();
  const now = chosenTime || likelyTime();
  const catalog = await getCatalog();
  const tradName = (id) => catalog.traditions.find((x) => x.id === id).name;
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  pairingError = "";
  const { main, echo, kind, difference, theme, pool, mainPlain, echoPlain } = await todaysReadings(settings, fresh,
    (msg) => { view.innerHTML = `<p class="muted small date">${esc(date)}</p><p class="muted">${esc(msg)}</p>`; }, themeId);
  const themes = await themesFor(settings);

  view.innerHTML = `
    <p class="muted small date">${esc(date)}</p>
    ${installReminder()}

    <h2 class="times-title">Where are you in the day?</h2>
    <div class="times">
      ${["morning", "evening"].map((k) => `
        <button type="button" class="time ${k === now ? "current" : ""}" data-time="${k}">
          ${timeIconHTML(k)}
          <span class="time-label">${promptFor(k).title}</span>
        </button>`).join("")}
    </div>

    <h2>A Passage for Today${theme ? ` <span class="muted small">· ${esc(theme)}</span>` : ""}</h2>
    ${readingHTML(main, tradName(main.tradition), mainPlain)}
    ${echo ? `
      <h3 class="echo-title">${kind === "different" ? "A Different View" : "Echo"}</h3>
      ${kind === "different" && difference ? `<p class="muted small difference">${esc(difference)}</p>` : ""}
      ${readingHTML(echo, tradName(echo.tradition), echoPlain).replace('class="passage"', 'class="passage echo"')}` : ""}
    ${[main, echo].some((r) => hasClaudeTranslation(r?.t)) ? `<p class="muted small unvalidated">${esc(UNVALIDATED_NOTE)}</p>` : ""}
    <p class="row another-row">
      <button type="button" id="another">Another passage</button>
      ${themes.length ? `
      <select id="theme-pick" aria-label="A passage on a theme">
        <option value="">On a theme…</option>
        ${themes.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join("")}
      </select>` : ""}
    </p>
    ${pairingError ? `<p class="error small">Couldn't choose today's pair: ${esc(pairingError)}</p>` : ""}

    <div class="prompts" id="prompt-box">${promptBoxHTML(now)}</div>

    <h2 id="talk">What's on your mind?</h2>
    <div id="conversation">
      ${mentor.apiKey ? "" : `
        <p class="muted">To start a conversation, and to have today's passage paired
          with an echo from another tradition, add your Claude API key in
          <a href="#/setup/key">Settings</a>. There are step-by-step instructions there.</p>`}
    </div>`;

  // Tapping an icon: highlight it, put its box above the conversation, and
  // glide down to it. The passage stays where it is, above.
  view.querySelectorAll(".time").forEach((b) => {
    b.addEventListener("click", () => {
      chosenTime = b.dataset.time;
      view.querySelectorAll(".time").forEach((x) => x.classList.toggle("current", x === b));
      const box = view.querySelector("#prompt-box");
      box.innerHTML = promptBoxHTML(chosenTime);
      glideTo(box);
    });
  });
  view.querySelector("#another").addEventListener("click", () => showHome(view, { fresh: true }));
  wireInstall(view);
  view.querySelector("#theme-pick")?.addEventListener("change", (e) => {
    if (e.target.value) showHome(view, { fresh: true, themeId: e.target.value });
  });

  if (mentor.apiKey) {
    const passages = [main, echo, ...pool].filter(Boolean)
      .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i);
    showConversation(view.querySelector("#conversation"), {
      settings,
      names: settings.traditions.map(tradName),
      time: () => chosenTime || likelyTime(),
      main: main.id,
      echo: echo?.id,
      kind,
      difference,
      passages,
    });
  }
}
