// Saved passages: the Save button on every passage, the Saved screen
// (#/saved, reached from the Library), and its plain text file.
//
// Saved passages live in this browser only, like everything else (see
// js/store.js). They also go into the backup file in Settings, so a
// restore brings them back. The text file is for keeping and reading:
// plain UTF-8 text opens in anything, on any device, now and in years to come.

import { esc, savedKey, BOOKMARK, UNVALIDATED_NOTE } from "./data.js";
import { iconHTML } from "./icons.js";
import { getSaved, addSaved, removeSaved, restoreSaved } from "./store.js";
import { todayString } from "./readings.js";

// ---------- The Save button ----------

// What a card is showing right now: the words in the version on screen,
// and who they're by.
function entryFrom(button) {
  const card = button.closest(".passage");
  const words = card.querySelector(".passage-text:not([hidden])");
  const version = card.querySelector('.version-switch button[aria-pressed="true"]');
  const credit = card.querySelector(".credit");
  const d = button.dataset;
  return {
    key: savedKey(d.textId, d.ref),
    textId: d.textId,
    passageId: d.passageId,
    ref: d.ref,
    title: d.title,
    source: d.source,
    tradition: d.tradition,
    credit: credit ? credit.textContent.trim() : "",
    version: version ? version.dataset.version : null,
    lang: words.getAttribute("lang") || null,
    text: words.textContent.trim(),
  };
}

// Claude's own translations carry the app's note that they haven't been
// checked by native speakers, wherever they appear.
function isClaudeTranslation(s) {
  return s.version === "claude";
}

function showState(button, on) {
  button.setAttribute("aria-pressed", on);
  button.title = on ? "Saved. Tap to remove from Saved passages" : "Save this passage";
  button.querySelector("span").textContent = on ? "Saved" : "Save";
}

// One listener for the whole app, like the version switch in js/data.js.
// A tap saves the passage, or takes it off the list if it was saved.
export function wireSaveButtons() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".passage .save-passage");
    if (!b) return;
    const entry = entryFrom(b);
    const on = b.getAttribute("aria-pressed") !== "true";
    if (on) addSaved(entry);
    else removeSaved(entry.key);
    // The same passage can be on screen twice (Today's echo also in the pool).
    document.querySelectorAll(".save-passage").forEach((x) => {
      if (savedKey(x.dataset.textId, x.dataset.ref) === entry.key) showState(x, on);
    });
  });
}

// ---------- The Saved screen ----------

function dateText(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

function savedCardHTML(s, tradId) {
  return `
    <article class="passage saved" data-key="${esc(s.key)}">
      <div class="cite cite-top">${tradId ? iconHTML(tradId) : ""}<span>${esc(s.tradition)} · ${esc(s.title)} ·
        ${esc(s.ref)} · ${esc(s.credit)}</span></div>
      <p class="passage-text" ${s.lang ? `lang="${esc(s.lang)}"` : ""}>${esc(s.text)}</p>
      ${isClaudeTranslation(s) ? `<p class="muted small unvalidated">${esc(UNVALIDATED_NOTE)}</p>` : ""}
      <div class="cite saved-foot">Saved ${esc(dateText(s.savedAt))} ·
        <a href="#/text/${esc(s.textId)}/${esc(s.passageId)}">read in context</a> ·
        ${s.source ? `<a href="${esc(s.source)}" target="_blank" rel="noopener">source</a> ·` : ""}
        <button type="button" class="link remove-saved">Remove</button></div>
    </article>`;
}

export function showSaved(view, catalog) {
  const tradOf = Object.fromEntries(catalog.texts.map((t) => [t.id, t.tradition]));
  const draw = () => {
    const list = getSaved();
    view.innerHTML = `
      <p class="small"><a href="#/library">← Library</a></p>
      <h1>Saved passages</h1>
      <p class="muted small">Passages you've saved with the bookmark on each one. They're
        kept on this device only, and go into the backup file in Settings.</p>
      ${list.length ? `
        <p class="row">
          <button type="button" id="download-saved">Download as a text file</button>
        </p>
        <p class="muted small">A plain text file with each passage, its citation and the date you saved it.
          It opens in any notes app or word processor, so you can keep it, print it or move it anywhere.</p>
        ${list.map((s) => savedCardHTML(s, tradOf[s.textId])).join("")}` : `
        <p>Nothing saved yet. Tap <span class="save-example">${BOOKMARK}Save</span> on any passage,
          on Today or in the Library, to keep it here.</p>`}`;

    view.querySelector("#download-saved")?.addEventListener("click", () => {
      download(`mentors-saved-passages-${todayString()}.txt`, savedTextFile(getSaved()));
    });
    view.querySelectorAll(".remove-saved").forEach((b) => {
      b.addEventListener("click", () => {
        const card = b.closest(".passage");
        const all = getSaved();
        const i = all.findIndex((s) => s.key === card.dataset.key);
        if (i < 0) return;
        const entry = all[i];
        removeSaved(entry.key);
        // Leave a line in its place, so a slip can be undone.
        const line = document.createElement("p");
        line.className = "muted small removed";
        line.innerHTML = `Removed ${esc(entry.ref)}. <button type="button" class="link">Undo</button>`;
        line.querySelector("button").addEventListener("click", () => {
          restoreSaved(entry, i);
          draw();
        });
        card.replaceWith(line);
      });
    });
  };
  draw();
}

// ---------- The text file ----------

const RULE = "* * *";

// Plain text, one passage after another, newest first:
//
//   Saved passages from Mentors
//   Downloaded 15 December 2026 · 3 passages
//   (a line on where the words come from)
//
//   * * *
//
//   The words of the passage...
//
//   Psalm 23:1–6
//   Psalms · Hebrew wisdom · Myles Coverdale (1535)
//   Source: https://...
//   Saved 14 December 2026
//
// Claude's translations also carry the note that they haven't been validated.
export function savedTextFile(list) {
  const head = [
    "Saved passages from Mentors",
    `Downloaded ${dateText(new Date().toISOString())} · ${list.length} passage${list.length === 1 ? "" : "s"}`,
    "",
    "Each passage is quoted exactly as the app shows it, in the translation named below it.",
    "The texts are in the public domain; the source line says where each one comes from.",
  ].join("\n");
  const items = list.map((s) => [
    s.text,
    "",
    s.ref,
    [s.title, s.tradition, s.credit].filter(Boolean).join(" · "),
    s.source ? `Source: ${s.source}` : "",
    isClaudeTranslation(s) ? `Note: ${UNVALIDATED_NOTE}` : "",
    `Saved ${dateText(s.savedAt)}`,
  ].filter((line, i) => i < 2 || line).join("\n"));
  return [head, ...items].join(`\n\n${RULE}\n\n`) + "\n";
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
