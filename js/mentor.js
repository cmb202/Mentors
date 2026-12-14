// The mentor: the daily pairing, and the day's conversation on the home screen.
//
// One conversation per day. Morning and evening continue the same one.
// "Close the day" offers to update the running summary of past
// conversations; if a day is left open, the next morning asks about it.

import { getCatalog, getText, dailyIds, esc, firstVersion, versionText, versionCredit } from "./data.js";
import { getSettings, getMentor, getSummary, saveSummary, getConversation, saveConversation, getLastDifferentView, saveLastDifferentView } from "./store.js";
import { todayString, pickRandom, readingAt } from "./readings.js";
import { ask, stream } from "./claude.js";
import { buildSystem, pairingPrompt, PAIRING_SCHEMA, SUMMARY_REQUEST, CRISIS_RESOURCES } from "./prompt.js";

const POOL_SIZE = 12;      // candidate passages offered to the mentor each day

// Days to wait after "A Different View" before another is allowed:
// about once a week, or about twice a week at the Deep level.
const DIFFERENT_GAP = { new: 7, practicing: 7, deep: 3 };

function daysSince(date) {
  if (!date) return Infinity;
  return Math.round((new Date(todayString()) - new Date(date)) / 86400000);
}

function differentAllowed(settings) {
  if (settings.differentViews === false) return false;
  const gap = DIFFERENT_GAP[settings.depth] || DIFFERENT_GAP.practicing;
  return daysSince(getLastDifferentView()) >= gap;
}

// ---------- Passages the mentor can see ----------

// A reading in the shape the mentor sees: id, citation, title, exact words.
// For a text with versions (js/data.js), the words are the version the
// person sees first, so the mentor quotes what is on their screen; alt
// holds every version, for the switch on the passage card.
export async function quotable({ textId, passageId }) {
  const t = await getText(textId);
  const i = t.passages.findIndex((p) => p.id === passageId);
  if (i < 0) return null;
  const r = readingAt(t, i);
  const shown = firstVersion(t, getSettings());
  const words = (v) => r.items.map((p) => versionText(t, p, v)).join("\n\n");
  return {
    id: passageId, textId, passageId, ref: r.ref, title: t.title,
    translator: shown ? versionCredit(t, shown) : t.translator,
    tradition: t.tradition, text: words(shown), reading: r, t,
    shown,
    alt: t.versions ? Object.fromEntries(t.versions.map((v) => [v.id, words(v.id)])) : null,
    notes: r.items.filter((p) => p.note).map((p) => `${p.ref}: ${p.note}`),
  };
}

async function randomFrom(textIds) {
  const t = await getText(pickRandom(textIds));
  return { textId: t.id, passageId: pickRandom(await dailyIds(t)) };
}

// A pool of random candidates, spread evenly over the person's traditions.
async function candidatePool(settings) {
  const catalog = await getCatalog();
  const picks = [];
  const seen = new Set();
  for (let n = 0; picks.length < POOL_SIZE && n < POOL_SIZE * 3; n++) {
    const tradition = settings.traditions[n % settings.traditions.length];
    const texts = catalog.texts.filter((t) => t.tradition === tradition).map((t) => t.id);
    const c = await quotable(await randomFrom(texts));
    if (c && !seen.has(c.id)) { seen.add(c.id); picks.push(c); }
  }
  return picks;
}

// Ask the mentor to choose today's main passage and its echo.
// Returns { main, echo, kind, theme, difference, pool } as { textId, passageId } references.
export async function choosePair(settings) {
  const mentor = getMentor();
  const catalog = await getCatalog();
  const names = settings.traditions.map((id) => catalog.traditions.find((t) => t.id === id).name);
  const pool = await candidatePool(settings);
  const pick = await ask({
    apiKey: mentor.apiKey,
    model: mentor.model,
    effort: "low",
    maxTokens: 4000,
    schema: PAIRING_SCHEMA,
    messages: [{ role: "user", content: pairingPrompt(pool, names, settings.traditions.length === 1,
      { differentAllowed: differentAllowed(settings), depth: settings.depth }) }],
  });
  const main = pool.find((c) => c.id === pick.main);
  const echo = pool.find((c) => c.id === pick.echo && c.id !== pick.main);
  if (!main) throw new Error("The choice didn't match a passage.");
  const ref = (c) => ({ textId: c.textId, passageId: c.passageId });
  const kind = echo && pick.kind === "different" && differentAllowed(settings) ? "different"
    : pick.kind === "different" ? "agreement" : pick.kind;
  if (kind === "different") saveLastDifferentView(todayString());
  return {
    kind,
    difference: kind === "different" ? pick.difference : "",
    main: { ...ref(main), plain: pick.main_plain },
    echo: echo ? { ...ref(echo), plain: pick.echo_plain } : null,
    theme: pick.theme,
    pool: pool.map(ref),
  };
}

// ---------- Showing the mentor's words ----------

// Plain paragraphs, with passage ids like [med-4-3] turned into citations
// that link to the passage in the library.
function replyHTML(text, cites) {
  return text.trim().split(/\n\s*\n/).map((para) => {
    let html = esc(para)
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
    html = html.replace(/\[([a-z0-9-]+)\]/gi, (whole, id) => {
      const c = cites[id];
      return c
        ? `<a class="cite-link" href="#/text/${esc(c.textId)}/${esc(c.passageId)}">${esc(c.ref)}</a>`
        : whole;
    });
    return `<p>${html}</p>`;
  }).join("");
}

function bubble(role, html) {
  return `<div class="msg ${role}">${html}</div>`;
}

// ---------- The conversation ----------

// container: where to draw it. ctx: { settings, names, time, main, echo, passages }
export function showConversation(container, ctx) {
  const mentor = getMentor();
  const today = todayString();
  const cites = Object.fromEntries(ctx.passages.map((p) => [p.id, p]));

  let conv = getConversation();

  // Yesterday's conversation was never closed: offer to update the summary first.
  if (conv && conv.date !== today && !conv.closed && conv.messages.length) {
    container.innerHTML = `
      <div class="card">
        <p>Your conversation from ${esc(new Date(conv.date + "T12:00").toLocaleDateString(undefined, { weekday: "long" }))}
          was left open. Update your summary with its themes before starting today?</p>
        <p class="row">
          <button type="button" class="primary" id="y-update">Update summary</button>
          <button type="button" id="y-skip">Not now</button>
        </p>
      </div>`;
    container.querySelector("#y-update").onclick = () => summarize(container, conv, () => {
      saveConversation({ ...conv, closed: true });
      showConversation(container, ctx);
    });
    container.querySelector("#y-skip").onclick = () => {
      saveConversation({ ...conv, closed: true });
      showConversation(container, ctx);
    };
    return;
  }

  if (!conv || conv.date !== today) {
    conv = { date: today, messages: [], closed: false };
    saveConversation(conv);
  }

  function draw({ streaming = null, error = "", draft = "" } = {}) {
    const msgs = conv.messages.map((m) =>
      m.role === "user"
        ? bubble("user", `<p>${esc(m.content).replace(/\n/g, "<br>")}</p>`)
        : bubble("mentor", replyHTML(m.content, cites)));
    if (streaming !== null) msgs.push(bubble("mentor", streaming ? replyHTML(streaming, cites) : `<p class="muted">…</p>`));

    container.innerHTML = `
      <div class="chat">
        ${msgs.join("")}
        ${conv.closed ? bubble("mentor", conv.summarized ? "<p>Your summary is updated. Until next time.</p>" : "<p>Thank you. Be well.</p>") : ""}
      </div>
      ${error ? `<p class="error">${esc(error)}</p>` : ""}
      ${conv.closed ? `
        <p class="muted small">Today's conversation is closed.
          <button type="button" class="link" id="reopen">Reopen it</button></p>` : `
        <form id="say" class="say">
          <textarea id="words" rows="3" aria-label="Your message" ${streaming !== null ? "disabled" : ""}>${esc(draft)}</textarea>
          <p class="row">
            <button type="submit" class="primary" ${streaming !== null ? "disabled" : ""}>Send</button>
            ${conv.messages.length ? `<button type="button" id="close-day" ${streaming !== null ? "disabled" : ""}>Close the day</button>` : ""}
          </p>
        </form>`}
      <p class="muted small crisis">Not therapy. If you're in crisis: ${esc(CRISIS_RESOURCES)}</p>`;

    container.querySelector("#reopen")?.addEventListener("click", () => {
      conv.closed = false;
      conv.summarized = false;
      saveConversation(conv);
      draw();
    });
    container.querySelector("#close-day")?.addEventListener("click", () => closeDay());
    container.querySelector("#say")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const words = container.querySelector("#words").value.trim();
      if (words) send(words);
    });
  }

  async function send(words) {
    conv.messages.push({ role: "user", content: words });
    saveConversation(conv);
    draw({ streaming: "" });
    container.querySelector(".chat").lastElementChild.scrollIntoView({ block: "nearest" });
    try {
      const system = buildSystem({
        settings: ctx.settings, mentor, summary: getSummary(), names: ctx.names,
        time: ctx.time(), main: ctx.main, echo: ctx.echo, kind: ctx.kind, difference: ctx.difference, passages: ctx.passages,
      });
      const reply = await stream({
        apiKey: mentor.apiKey, model: mentor.model, system, messages: conv.messages,
        onText: (text) => {
          const last = container.querySelector(".chat").lastElementChild;
          last.innerHTML = replyHTML(text, cites);
        },
      });
      conv.messages.push({ role: "assistant", content: reply });
      saveConversation(conv);
      draw();
    } catch (err) {
      // Take the unanswered message back out, and put it back in the box.
      conv.messages.pop();
      saveConversation(conv);
      draw({ error: err.message, draft: words });
    }
  }

  function closeDay() {
    const form = container.querySelector("#say");
    form.outerHTML = `
      <div class="card">
        <p>Would you like to review and update the summary of your conversations with today's themes?</p>
        <p class="row">
          <button type="button" class="primary" id="c-update">Update summary</button>
          <button type="button" id="c-no">No, thanks</button>
        </p>
      </div>`;
    container.querySelector("#c-update").onclick = () =>
      summarize(container, conv, (saved) => { conv.closed = true; conv.summarized = saved; saveConversation(conv); draw(); });
    container.querySelector("#c-no").onclick = () => {
      conv.closed = true;
      conv.summarized = false;
      saveConversation(conv);
      draw();
    };
  }

  draw();
}

// Ask the mentor for an updated summary, then let the person edit it.
async function summarize(container, conv, done) {
  const mentor = getMentor();
  container.innerHTML = `<p class="muted">Updating the summary…</p>`;
  let text;
  try {
    text = await ask({
      apiKey: mentor.apiKey, model: mentor.model, maxTokens: 2000,
      system: "You keep a short running summary of a person's mentorship conversations, so the mentor can pick up where they left off.",
      messages: [{
        role: "user",
        content: "The conversation:\n\n" +
          conv.messages.map((m) => `${m.role === "user" ? "Person" : "Mentor"}: ${m.content}`).join("\n\n") +
          "\n\n" + SUMMARY_REQUEST(getSummary()),
      }],
    });
  } catch (err) {
    container.innerHTML = `<p class="error">${esc(err.message)}</p>
      <p><button type="button" id="s-back">Back</button></p>`;
    container.querySelector("#s-back").onclick = () => done(false);
    return;
  }
  container.innerHTML = `
    <div class="card">
      <p><strong>Summary of your conversations</strong></p>
      <p class="muted small">This is read at the start of each conversation. Change anything you like.</p>
      <textarea id="summary" rows="10">${esc(text.trim())}</textarea>
      <p class="row"><button type="button" class="primary" id="s-save">Save summary</button>
        <button type="button" id="s-cancel">Keep the old one</button></p>
    </div>`;
  container.querySelector("#s-save").onclick = () => {
    saveSummary(container.querySelector("#summary").value);
    done(true);
  };
  container.querySelector("#s-cancel").onclick = () => done(false);
}
