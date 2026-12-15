// Setup and Settings (#/setup).
// The first time: a short note on what this is and isn't, one to three
// traditions, and a depth level. Later, the same page is Settings, with a
// section for the mentor: API key, model, voice, profile, notes, and the
// summary of past conversations.

import { getCatalog, getPairings, esc, UNVALIDATED_NOTE } from "./data.js";
import { iconHTML } from "./icons.js";
import { getSettings, saveSettings, getMentor, saveMentor, MODELS, getSummary, saveSummary } from "./store.js";
import { VOICES } from "./prompt.js";
import { TRADITIONS } from "./traditions.js";
import { checkKey } from "./claude.js";
import { usageSection, wireUsage } from "./usage.js";
import { dataSections, wireDataSections } from "./transfer.js";
import { installSection, gettingStarted, wireInstall } from "./install.js";
import { keyGuide } from "./key-guide.js";

const DEPTHS = [
  { id: "new", name: "New", note: "New to these traditions. Terms are explained, one idea at a time." },
  { id: "practicing", name: "Practicing", note: "An established practice. The traditions' own vocabulary, used freely." },
  { id: "deep", name: "Deep", note: "Long-term practice. Full depth, hard questions, honest push-back." },
];

const MAX = 3;

// Which translation comes first, for texts that have more than one (js/data.js).
const TRANSLATIONS = [
  { id: "claude", name: "Claude's translation first",
    note: "Made for this app from the original language, in plain modern English." },
  { id: "classic", name: "The classic translation first",
    note: "The public domain translation from the 1800s, such as James Legge's (1861). Texts with no public domain English, such as the Zen texts, show Claude's either way." },
];

// The setup screen's groups, in order. Each tradition's group is set in js/traditions.js.
const GROUPS = [
  { id: "traditions", name: "Traditions" },
  { id: "literature", name: "Contemplative literature" },
];

export async function showSetup(view, part) {
  const [catalog, pairings] = await Promise.all([getCatalog(), getPairings()]);
  const current = getSettings() || { traditions: [], depth: "practicing" };
  const name = (id) => catalog.traditions.find((t) => t.id === id).name;

  view.innerHTML = `
    <h1>${getSettings() ? "Settings" : "Welcome"}</h1>
    ${getSettings() ? "" : gettingStarted()}

    <section class="note">
      <p><strong>What this is.</strong> A daily practice of reading and reflection, drawn from
      traditions you choose, and a tradition-informed space to talk it through, using your own Claude API key.</p>
      <p><strong>What it isn't.</strong> This is not therapy or medical advice. If you're
      struggling or in crisis, please reach out to someone you trust or a local crisis line.</p>
      <p><strong>How you can use it.</strong> Mentors enables daily practice. A few quiet minutes
      with wise words. Noticing what matters to you or raises a question, you can explore it in a
      chat with the Mentors.</p>
      <p>Morning and evening prompts require no response. There is nothing to complete, no
      streaks, and no need to arrive at a conclusion. You can take Mentors with you wherever you
      go, and use it whenever you have a quiet moment.</p>
    </section>
    ${getSettings() ? installSection() : ""}

    <form id="setup">
      <h2>Your traditions <span class="muted small">(choose one to three)</span></h2>
      <div id="traditions">
        ${GROUPS.map((g) => {
          const members = catalog.traditions.filter((t) => (TRADITIONS[t.id]?.group || "traditions") === g.id);
          return members.length ? `
            <h3 class="group-title">${esc(g.name)}</h3>
            <div class="choices">
              ${members.map((t) => `
                <label class="choice">
                  <input type="checkbox" name="trad" value="${t.id}"
                    ${current.traditions.includes(t.id) ? "checked" : ""}>
                  ${iconHTML(t.id)}<span>${esc(t.name)}${TRADITIONS[t.id]?.question
                    ? `<span class="muted small block">${esc(TRADITIONS[t.id].question)}</span>` : ""}</span>
                </label>`).join("")}
            </div>` : "";
        }).join("")}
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

      <h2>Daily passages</h2>
      <div class="choices">
        <label class="choice">
          <input type="checkbox" id="different-views" ${current.differentViews === false ? "" : "checked"}>
          <span>Sometimes show a different view<span class="muted small block">Most days the second passage agrees with the first. About once a week (twice at Deep) it may disagree instead, when two passages genuinely do.</span></span>
        </label>
      </div>

      <h3>Translations</h3>
      <p class="muted small">Some texts, such as the Confucian Analects, have a new translation by Claude
        as well as a classic one. Whichever comes first, the other and the original are a tap away.</p>
      <p class="muted small unvalidated">${esc(UNVALIDATED_NOTE)}</p>
      <div class="choices">
        ${TRANSLATIONS.map((x) => `
          <label class="choice">
            <input type="radio" name="translation" value="${x.id}" ${(current.translation || "claude") === x.id ? "checked" : ""}>
            <span>${esc(x.name)}<span class="muted small block">${esc(x.note)}</span></span>
          </label>`).join("")}
      </div>

      ${getSettings() ? mentorSection() : `
        <p class="muted small">Once you've begun, you can add your Claude API key in Settings to start conversations.</p>`}

      <p><button type="submit" class="primary" id="save">${getSettings() ? "Save" : "Save and begin"}</button></p>
    </form>
    ${getSettings() ? dataSections() : ""}`;
  wireInstall(view);
  if (getSettings()) { wireDataSections(view); wireUsage(view); }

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

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const keyMsg = view.querySelector("#key-msg");
    let stay = false;   // stay on this page to show a note about the key
    if (form.querySelector("#api-key")) {
      const apiKey = form.querySelector("#api-key").value.trim();
      const model = form.querySelector('input[name="model"]:checked')?.value || MODELS[0].id;
      // A new key, or a new model, is checked with Anthropic before it's saved.
      const before = getMentor();
      if (apiKey && (apiKey !== before.apiKey || model !== before.model)) {
        saveBtn.disabled = true;
        keyMsg.className = "small";
        keyMsg.textContent = "Checking your key with Anthropic…";
        try {
          if (await checkKey({ apiKey, model }) === "unchecked") {
            keyMsg.textContent = "Saved. The key couldn't be checked just now (no connection, or " +
              "Claude is busy); it will be tried when you next talk.";
            stay = true;
          } else {
            keyMsg.textContent = "Your key works.";
          }
        } catch (err) {
          keyMsg.className = "small error";
          keyMsg.textContent = err.message.replace(" Check it in Settings.", " Check you copied all of it.") +
            " Nothing was saved.";
          saveBtn.disabled = false;
          form.querySelector("#api-key").focus();
          return;
        }
        saveBtn.disabled = false;
      } else if (!apiKey) {
        keyMsg.textContent = "";
      }
      saveMentor({
        apiKey,
        model,
        voice: form.querySelector('input[name="voice"]:checked')?.value || "default",
        profile: form.querySelector("#profile").value,
        notes: form.querySelector("#notes").value,
      });
      saveSummary(form.querySelector("#summary").value);
    }
    saveSettings({
      traditions: boxes.filter((b) => b.checked).map((b) => b.value),
      depth: form.querySelector('input[name="depth"]:checked')?.value || "practicing",
      differentViews: form.querySelector("#different-views").checked,
      translation: form.querySelector('input[name="translation"]:checked')?.value || "claude",
      disclaimerSeen: true,
    });
    if (stay) return;
    // A moment to read "Your key works." before going to Today.
    setTimeout(() => { location.hash = "#/"; }, keyMsg?.textContent ? 900 : 0);
  });

  refresh();
  // From Today's "add your Claude API key": go straight to the key.
  if (part === "key") view.querySelector("#conversation-settings")?.scrollIntoView();
}

// The mentor's settings, shown once setup is done.
function mentorSection() {
  const m = getMentor();
  return `
    <h2 id="conversation-settings">Conversation</h2>

    <label class="field" for="api-key">Claude API key</label>
    <input type="password" id="api-key" autocomplete="off" spellcheck="false"
      placeholder="sk-ant-…" value="${esc(m.apiKey)}">
    <p class="small" id="key-msg" role="status"></p>
    <p class="muted small">Conversations run on Claude, Anthropic's AI. You pay Anthropic for what
      you use, from credits you add yourself: with Sonnet, roughly a few cents per message.</p>
    ${keyGuide({ open: !m.apiKey })}

    <details class="sent-where small">
      <summary>What's sent where</summary>
      <p>Mentors has no server of its own and no accounts. Everything you enter is kept in this
        browser, on this device. GitHub sends the app's pages to your browser, but doesn't see
        anything you type.</p>
      <p>Each time Claude replies or picks the day's passages, the app sends Anthropic what Claude
        needs for that reply: your API key, your traditions and depth, your profile and notes, the
        summary of past conversations, today's passages, and today's conversation so far. It goes
        straight from this device to Anthropic, who handle it under their
        <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener">privacy policy</a>.</p>
      <p>Nothing else leaves this device unless you make a backup file or a QR code yourself.</p>
    </details>

    <h3>Model</h3>
    <div class="choices">
      ${MODELS.map((x) => `
        <label class="choice">
          <input type="radio" name="model" value="${x.id}" ${m.model === x.id ? "checked" : ""}>
          <span>${esc(x.name)}<span class="muted small block">${esc(x.note)}</span></span>
        </label>`).join("")}
    </div>

    ${usageSection()}

    <h3>Voice</h3>
    <div class="choices">
      ${VOICES.map((v) => `
        <label class="choice">
          <input type="radio" name="voice" value="${v.id}" ${m.voice === v.id ? "checked" : ""}>
          <span>${esc(v.name)}<span class="muted small block">${esc(v.note)}</span></span>
        </label>`).join("")}
    </div>

    <label class="field" for="profile">About you <span class="muted small">(optional)</span></label>
    <p class="muted small">A few lines about yourself: what you do, what you're working on, what you'd like from this.</p>
    <textarea id="profile" rows="4">${esc(m.profile)}</textarea>

    <label class="field" for="notes">Notes <span class="muted small">(optional)</span></label>
    <p class="muted small">Thinkers, phrases and practices that matter to you. Teachers you name here are paraphrased, never quoted.</p>
    <textarea id="notes" rows="4">${esc(m.notes)}</textarea>

    <label class="field" for="summary">Summary of past conversations</label>
    <p class="muted small">Kept up to date when you close the day. It's read at the start of each conversation. Edit or clear it whenever you like.</p>
    <textarea id="summary" rows="6">${esc(getSummary())}</textarea>`;
}
