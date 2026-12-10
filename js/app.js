// Mentors: the app's code.
//
// For now it has two screens, chosen by the part of the address after "#":
//   #/             the library: each tradition and its texts
//   #/text/<id>    a reader for one text, grouped by chapter
//
// Texts live in data/texts/*.json and are built by tools/build_texts.py.

const view = document.getElementById("view");
let catalog = null;          // data/catalog.json, loaded once
const textCache = {};        // texts already loaded, by id

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.json();
}

async function getText(id) {
  if (!textCache[id]) textCache[id] = await loadJSON(`data/texts/${id}.json`);
  return textCache[id];
}

// Make text safe to put inside HTML.
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function byline(t) {
  return t.author
    ? `${t.author}, translated by ${t.translator} (${t.year})`
    : `Translated by ${t.translator} (${t.year})`;
}

// ---- Screens ---------------------------------------------------------------

function showLibrary() {
  const parts = catalog.traditions.map((trad) => {
    const texts = catalog.texts.filter((t) => t.tradition === trad.id);
    const pending = catalog.pending.filter((t) => t.tradition === trad.id);
    const items = texts.map((t) => `
      <li><a href="#/text/${t.id}">${esc(t.title)}</a>
        <span class="meta">${esc(byline(t))} · ${t.passages} passages</span></li>`);
    const later = pending.map((t) => `
      <li class="pending">${esc(t.title)}
        <span class="meta">${esc(t.translator)} (${t.year}) · coming soon</span></li>`);
    return `<h2>${esc(trad.name)}</h2><ul class="texts">${items.join("")}${later.join("")}</ul>`;
  });
  view.innerHTML = `
    <h1>Library</h1>
    <p class="muted small">The public domain texts the mentor may quote from.</p>
    ${parts.join("")}`;
}

async function showText(id) {
  view.innerHTML = `<p class="muted">Loading…</p>`;
  const t = await getText(id);

  // Group passages by section, keeping their order.
  const sections = [];
  for (const p of t.passages) {
    const last = sections[sections.length - 1];
    if (last && last.name === p.section) last.items.push(p);
    else sections.push({ name: p.section, items: [p] });
  }

  // Sections start closed, and their passages are drawn only when opened,
  // so even the 2,461 verses of the Psalms load quickly on a phone.
  view.innerHTML = `
    <p class="small"><a href="#/">← Library</a></p>
    <h1>${esc(t.title)}</h1>
    <p class="muted small">${esc(byline(t))} ·
      <a href="${esc(t.source)}" target="_blank" rel="noopener">source</a></p>
    ${sections.map((s, i) => `
      <details data-i="${i}">
        <summary>${esc(s.name)} <span class="muted small">(${s.items.length})</span></summary>
      </details>`).join("")}`;

  view.querySelectorAll("details").forEach((d) => {
    d.addEventListener("toggle", () => {
      if (!d.open || d.dataset.drawn) return;
      d.dataset.drawn = "1";
      d.insertAdjacentHTML("beforeend",
        sections[d.dataset.i].items.map((p) => passageHTML(t, p)).join(""));
    }, { once: false });
  });
}

// One passage, with its citation and a link to the full text in context.
function passageHTML(t, p) {
  return `
    <article class="passage" id="${esc(p.id)}">
      <p class="passage-text">${esc(p.text)}</p>
      <div class="cite">${esc(p.ref)} · ${esc(t.translator)} ·
        <a href="${esc(t.source)}" target="_blank" rel="noopener">full text</a></div>
    </article>`;
}

// ---- Routing ---------------------------------------------------------------

async function route() {
  try {
    catalog = catalog || (await loadJSON("data/catalog.json"));
    const [, screen, id] = location.hash.split("/");
    if (screen === "text" && id) await showText(id);
    else showLibrary();
    window.scrollTo(0, 0);
  } catch (err) {
    view.innerHTML = `<p>Something went wrong: ${esc(err.message)}</p>`;
  }
}

window.addEventListener("hashchange", route);
route();
