// The library (#/library) and the reader for one text (#/text/<id>).

import { iconHTML } from "./icons.js";
import { getCatalog, getText, esc, byline, passageHTML, firstVersion, hasClaudeTranslation, UNVALIDATED_NOTE, BOOKMARK } from "./data.js";
import { getSettings, getSaved } from "./store.js";

export async function showLibrary(view) {
  const catalog = await getCatalog();
  const parts = catalog.traditions.map((trad) => {
    const texts = catalog.texts.filter((t) => t.tradition === trad.id);
    const pending = catalog.pending.filter((t) => t.tradition === trad.id);
    const items = texts.map((t) => `
      <li><a href="#/text/${t.id}">${esc(t.title)}</a>
        <span class="meta">${esc(byline(t))} · ${t.passages} passages</span></li>`);
    const later = pending.map((t) => `
      <li class="pending">${esc(t.title)}
        <span class="meta">${esc(t.translator)} (${t.year}) · coming soon</span></li>`);
    return `<h2>${iconHTML(trad.id)}${esc(trad.name)}</h2><ul class="texts">${items.join("")}${later.join("")}</ul>`;
  });
  const saved = getSaved().length;
  view.innerHTML = `
    <h1>Library</h1>
    <p class="muted small">The public domain texts the mentor may quote from.</p>
    <p class="saved-link"><a href="#/saved">${BOOKMARK}Saved passages</a>
      <span class="muted small">${saved ? `${saved} saved` : "none yet"}</span></p>
    ${parts.join("")}`;
}

// For a text with versions: what they are, and how to switch.
function versionsNote(t) {
  const names = t.versions.map((v) => v.label);
  return `Each passage can be read in ${names.length} versions: ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}. ` +
    "Tap the names under a passage to switch. " +
    (t.versions.some((v) => v.classic)
      ? "Settings chooses which translation comes first."
      : "There is no public domain English translation of this text, so Claude's is the only English one.");
}

export async function showText(view, id, passageId) {
  view.innerHTML = `<p class="muted">Loading…</p>`;
  const t = await getText(id);

  // Group passages by section, keeping their order.
  const sections = [];
  for (const p of t.passages) {
    const last = sections[sections.length - 1];
    if (last && last.name === p.section) last.items.push(p);
    else sections.push({ name: p.section, items: [p] });
  }

  const shown = firstVersion(t, getSettings());
  const tradition = (await getCatalog()).traditions.find((x) => x.id === t.tradition)?.name || "";

  // Sections start closed, and their passages are drawn only when opened,
  // so even the 2,461 verses of the Psalms load quickly on a phone.
  view.innerHTML = `
    <p class="small"><a href="#/library">← Library</a></p>
    <h1>${iconHTML(t.tradition)}${esc(t.title)}</h1>
    <p class="muted small">${esc(byline(t))} ·
      <a href="${esc(t.source)}" target="_blank" rel="noopener">source</a></p>
    ${hasClaudeTranslation(t) ? `<p class="muted small unvalidated">${esc(UNVALIDATED_NOTE)}</p>` : ""}
    ${t.versions ? `<p class="muted small">${esc(versionsNote(t))}</p>` : ""}
    ${t.about ? `<p class="muted small">${esc(t.about)}</p>` : ""}
    ${sections.map((s, i) => `
      <details data-i="${i}">
        <summary>${esc(s.name)} <span class="muted small">(${s.items.length})</span></summary>
      </details>`).join("")}`;

  view.querySelectorAll("details").forEach((d) => {
    d.addEventListener("toggle", () => {
      if (!d.open || d.dataset.drawn) return;
      d.dataset.drawn = "1";
      d.insertAdjacentHTML("beforeend",
        sections[d.dataset.i].items.map((p) => passageHTML(t, p.text, p.ref, p.id, {
          alt: t.versions && { [t.versions[0].id]: p.text, ...p.versions },
          shown, notes: p.note ? [p.note] : [], save: { passageId: p.id, tradition },
        })).join(""));
    });
  });

  // Opened from a citation: open that passage's section and scroll to it.
  if (passageId) {
    const i = sections.findIndex((s) => s.items.some((p) => p.id === passageId));
    if (i >= 0) {
      const d = view.querySelector(`details[data-i="${i}"]`);
      d.open = true;
      d.dispatchEvent(new Event("toggle"));
      const target = document.getElementById(passageId);
      target?.classList.add("highlight");
      target?.scrollIntoView({ block: "center" });
    }
  }
}
