// Loading the library, plus small helpers every screen uses.

import { isSaved } from "./store.js";

let catalog = null;
let pairings = null;
const textCache = {};

async function loadJSON(path) {
  // "no-cache" asks the server whether the file changed (a quick check)
  // instead of trusting a copy the browser saved earlier, so new texts
  // show up as soon as they're added.
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.json();
}

export async function getCatalog() {
  if (!catalog) catalog = await loadJSON("data/catalog.json");
  return catalog;
}

export async function getPairings() {
  if (!pairings) pairings = await loadJSON("data/pairings.json");
  return pairings;
}

// The passages marked as able to stand alone as a daily reading
// (data/daily.json, made once by reading every passage). Transitions,
// story steps and fragments are left out, so the daily pick draws only
// from passages worth sitting with.
let daily = null;
export async function dailyIds(t) {
  if (!daily) daily = await loadJSON("data/daily.json").catch(() => ({}));
  const ids = daily[t.id];
  return ids && ids.length ? ids : t.passages.map((p) => p.id);
}

// The daily passages sorted into themes (data/themes.json, made by
// tools/build_themes.py), so each day's pool can lean toward one theme.
let themes = null;
export async function getThemes() {
  if (!themes) themes = await loadJSON("data/themes.json").then((d) => d.themes).catch(() => []);
  return themes;
}

export async function getText(id) {
  if (!textCache[id]) textCache[id] = await loadJSON(`data/texts/${id}.json`);
  return textCache[id];
}

// Make text safe to put inside HTML.
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function byline(t) {
  // A text with versions: "Confucius and his disciples, in Claude's
  // translation from the Chinese (2026), with James Legge's (1861) and the original"
  if (t.versions) {
    const classic = t.versions.find((v) => v.classic);
    return `${t.author}, in ${t.translation} (${t.year})` +
      (classic ? `, with ${classic.translator}'s (${classic.year}) and the original` : ", with the original");
  }
  return t.author
    ? `${t.author}, translated by ${t.translator} (${t.year})`
    : `Translated by ${t.translator} (${t.year})`;
}

// ---------- Texts with more than one version ----------

// Claude's translations have not been checked by people who read the
// original languages. This line says so once on each screen that shows
// them: Today (js/home.js), the reader (js/library.js) and setup (js/setup.js).
export const UNVALIDATED_NOTE =
  "Claude's translations have not yet been validated by native speakers of the original languages.";

// Whether a text comes in Claude's translation.
export function hasClaudeTranslation(t) {
  return !!t?.versions?.some((v) => v.id === "claude");
}
//
// Some texts (the Analects and the Zen texts so far) come in more than one
// version: Claude's translation from the original language, a classic
// public domain translation where one exists, and the original itself.
// t.versions lists them in order; each passage keeps Claude's words in p.text and the others in
// p.versions, by id. Settings decides which English one is shown first;
// a switch on the passage swaps between them in place.

// The id of the version to show first, from the setting
// "translation": "claude" (the default) or "classic".
export function firstVersion(t, settings) {
  if (!t.versions) return null;
  const classic = t.versions.find((v) => v.classic);
  return settings?.translation === "classic" && classic ? classic.id : t.versions[0].id;
}

// A passage's words in one version.
export function versionText(t, p, versionId) {
  return !t.versions || versionId === t.versions[0].id ? p.text : p.versions[versionId];
}

// Who a citation credits: the author, with the translation in brackets.
//   Marcus Aurelius (trans. George Long, 1862)
//   Confucius and his disciples (trans. James Legge, 1861)
//   Confucius and his disciples (Claude's translation from the Chinese, 2026)
//   Confucius and his disciples (the original Chinese)
//   trans. F. Max Müller, 1881                 (no single author)
//   King James Version, 1611
// versionId: for a text with versions, the one on screen. ref: the
// citation it follows, so an author it already names ("Epictetus,
// Discourses: ...") isn't said twice.
export function versionCredit(t, versionId = null, ref = "") {
  const v = t.versions?.find((x) => x.id === versionId);
  let translation;
  if (v && !v.translator) {
    translation = v.label.replace(/^The /, "the ");
    if (v.id === "claude") translation += `, ${t.year}`;
  } else {
    const who = v ? v.translator : t.translator;
    translation = who === "King James translators" ? `King James Version, ${t.year}`
      : `trans. ${who}, ${v ? v.year : t.year}`;
  }
  const author = citeAuthor(t);
  if (!author || ref.startsWith(author)) return translation;
  return `${author} (${translation})`;
}

// The author as a citation names them: without the notes the library
// shows ("Wumen Huikai (Japanese: Mumon Ekai)" is cited as "Wumen Huikai",
// "attributed to Sengcan, the Third Ancestor" as "attributed to Sengcan").
function citeAuthor(t) {
  return (t.author || "").replace(/\s*\(.*?\)/g, "").split(",")[0].trim();
}

// One passage (or a run of passages), with its citation and a link to the
// full text in context.
//
// For a text with versions, pass alt: { versionId: words } for every
// version (the run's words joined, for a run), shown: the version to show
// first, and any notes on where the translations differ (or, for a text
// with no classic translation, on hard places: t.noteLabel names them).
//
// save: { passageId, tradition } adds a Save button to the citation line
// (js/saved.js does the saving); tradition is the tradition's name.
export function passageHTML(t, text, ref, id = "", { alt = null, shown = null, notes = [], save = null } = {}) {
  const saveButton = save ? saveButtonHTML(t, ref, save) : "";
  if (!t.versions || !alt) {
    return `
    <article class="passage" ${id ? `id="${esc(id)}"` : ""}>
      <p class="passage-text">${esc(text)}</p>
      <div class="cite">${esc(ref)} · <span class="credit">${esc(versionCredit(t, null, ref))}</span> ·
        <a href="${esc(t.source)}" target="_blank" rel="noopener">full text</a>${saveButton}</div>
    </article>`;
  }
  shown = shown || t.versions[0].id;
  const texts = t.versions.map((v) => `
      <p class="passage-text" data-version="${esc(v.id)}" ${v.lang ? `lang="${esc(v.lang)}"` : ""}
        ${v.id === shown ? "" : "hidden"}>${esc(alt[v.id])}</p>`).join("");
  const buttons = t.versions.map((v) => `
        <button type="button" data-version="${esc(v.id)}" data-credit="${esc(versionCredit(t, v.id, ref))}"
          aria-pressed="${v.id === shown}" title="${esc(v.label)}" ${v.lang ? `lang="${esc(v.lang)}"` : ""}>${esc(v.name)}</button>`).join("");
  const note = notes.length ? `
      <details class="version-note small">
        <summary>${esc(t.noteLabel || "Where the translations differ")}</summary>
        ${notes.map((n) => `<p>${esc(n)}</p>`).join("")}
      </details>` : "";
  return `
    <article class="passage" ${id ? `id="${esc(id)}"` : ""}>
      ${texts}
      <div class="version-switch small" role="group" aria-label="Translation">${buttons}</div>${note}
      <div class="cite">${esc(ref)} · <span class="credit">${esc(versionCredit(t, shown, ref))}</span> ·
        <a href="${esc(t.source)}" target="_blank" rel="noopener">full text</a>${saveButton}</div>
    </article>`;
}

// The key a saved passage is kept under: the text and the citation.
export function savedKey(textId, ref) {
  return `${textId}|${ref}`;
}

// A small bookmark and the word "Save" (or "Saved" once it is).
export function saveButtonHTML(t, ref, { passageId, tradition }) {
  const on = isSaved(savedKey(t.id, ref));
  return `<button type="button" class="save-passage" aria-pressed="${on}"
      data-text-id="${esc(t.id)}" data-passage-id="${esc(passageId)}" data-ref="${esc(ref)}"
      data-title="${esc(t.title)}" data-source="${esc(t.source)}" data-tradition="${esc(tradition)}"
      title="${on ? "Saved. Tap to remove from Saved passages" : "Save this passage"}">${BOOKMARK}<span>${on ? "Saved" : "Save"}</span></button>`;
}

export const BOOKMARK = `<svg class="bookmark" viewBox="0 0 16 20" aria-hidden="true" focusable="false">
  <path d="M3 1.5h10a1 1 0 0 1 1 1v16l-6-4.2-6 4.2v-16a1 1 0 0 1 1-1z"/></svg>`;

// The version switch: one listener for the whole app, since passages are
// drawn and redrawn on every screen. A tap shows that version's words in
// place and names it in the citation.
export function wireVersionSwitches() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".version-switch button");
    if (!b) return;
    const card = b.closest(".passage");
    card.querySelectorAll(".passage-text[data-version]").forEach((el) => {
      el.hidden = el.dataset.version !== b.dataset.version;
    });
    card.querySelectorAll(".version-switch button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const credit = card.querySelector(".credit");
    if (credit) credit.textContent = b.dataset.credit;
  });
}
