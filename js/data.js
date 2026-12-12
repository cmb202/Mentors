// Loading the library, plus small helpers every screen uses.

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
  return t.author
    ? `${t.author}, translated by ${t.translator} (${t.year})`
    : `Translated by ${t.translator} (${t.year})`;
}

// One passage (or a run of passages), with its citation and a link to the
// full text in context.
export function passageHTML(t, text, ref, id = "") {
  return `
    <article class="passage" ${id ? `id="${esc(id)}"` : ""}>
      <p class="passage-text">${esc(text)}</p>
      <div class="cite">${esc(ref)} · ${esc(t.translator)} ·
        <a href="${esc(t.source)}" target="_blank" rel="noopener">full text</a></div>
    </article>`;
}
