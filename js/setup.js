// First-time setup (#/setup): a short note on what this is and isn't,
// one to three traditions, and a depth level. It can be re-run any time.

import { getCatalog, getPairings, esc } from "./data.js";
import { getSettings, saveSettings } from "./store.js";

const DEPTHS = [
  { id: "new", name: "New", note: "New to these traditions. Terms are explained, one idea at a time." },
  { id: "practicing", name: "Practicing", note: "An established practice. The traditions' own vocabulary, used freely." },
  { id: "deep", name: "Deep", note: "Long-term practice. Full depth, hard questions, honest push-back." },
];

const MAX = 3;

export async function showSetup(view) {
  const [catalog, pairings] = await Promise.all([getCatalog(), getPairings()]);
  const current = getSettings() || { traditions: [], depth: "practicing" };
  const name = (id) => catalog.traditions.find((t) => t.id === id).name;

  view.innerHTML = `
    <h1>${getSettings() ? "Settings" : "Welcome"}</h1>

    <section class="note">
      <p><strong>What this is.</strong> A daily practice of reading and reflection, drawn from
      traditions you choose. Later versions add a mentor to talk with.</p>
      <p><strong>What it isn't.</strong> This is not therapy or medical advice. If you're
      struggling or in crisis, please reach out to someone you trust or a local crisis line.</p>
    </section>

    <form id="setup">
      <h2>Your traditions <span class="muted small">(choose one to three)</span></h2>
      <div class="choices" id="traditions">
        ${catalog.traditions.map((t) => `
          <label class="choice">
            <input type="checkbox" name="trad" value="${t.id}"
              ${current.traditions.includes(t.id) ? "checked" : ""}>
            <span>${esc(t.name)}</span>
          </label>`).join("")}
      </div>
      <p class="muted small" id="trad-count"></p>

      <p class="small muted">Suggested pairings:</p>
      <div class="pairings">
        ${pairings.map((p, i) => `
          <button type="button" class="pairing" data-i="${i}">
            ${p.traditions.map((id) => esc(name(id))).join(" + ")}
            <span class="muted small">${esc(p.note)}</span>
          </button>`).join("")}
      </div>

      <h2>Depth</h2>
      <div class="choices">
        ${DEPTHS.map((d) => `
          <label class="choice">
            <input type="radio" name="depth" value="${d.id}" ${current.depth === d.id ? "checked" : ""}>
            <span>${esc(d.name)}<span class="muted small block">${esc(d.note)}</span></span>
          </label>`).join("")}
      </div>

      <p><button type="submit" class="primary" id="save">Save and begin</button></p>
    </form>`;

  const form = view.querySelector("#setup");
  const boxes = [...form.querySelectorAll('input[name="trad"]')];
  const count = view.querySelector("#trad-count");
  const saveBtn = view.querySelector("#save");

  // Keep the choice between one and three, and say why a box is disabled.
  function refresh() {
    const chosen = boxes.filter((b) => b.checked).length;
    boxes.forEach((b) => { b.disabled = !b.checked && chosen >= MAX; });
    count.textContent = chosen >= MAX ? "That's three, the most you can choose." : "";
    saveBtn.disabled = chosen === 0;
  }
  boxes.forEach((b) => b.addEventListener("change", refresh));

  view.querySelectorAll(".pairing").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ids = pairings[btn.dataset.i].traditions;
      boxes.forEach((b) => { b.checked = ids.includes(b.value); });
      refresh();
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    saveSettings({
      traditions: boxes.filter((b) => b.checked).map((b) => b.value),
      depth: form.querySelector('input[name="depth"]:checked')?.value || "practicing",
      disclaimerSeen: true,
    });
    location.hash = "#/";
  });

  refresh();
}
