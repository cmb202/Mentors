// "Cost so far" in Settings: a rough estimate of what this app has cost,
// worked out on this device from the token counts Anthropic reports with
// each reply and the list prices in store.js (MODELS). Anthropic's Console
// has the exact bill; this is for a feel of the cost, and of what switching
// model would change.

import { MODELS, getUsage, clearUsage } from "./store.js";
import { esc } from "./data.js";

function cost(u, price) {
  return (u.input * price.input + u.output * price.output +
    u.cacheWrite * price.cacheWrite + u.cacheRead * price.cacheRead) / 1e6;
}

function money(dollars) {
  if (dollars === 0) return "$0";
  if (dollars < 0.01) return "under 1¢";
  return "$" + dollars.toFixed(2);
}

function monthName(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en", { month: "long", year: "numeric" });
}

// One month: requests, cost with the models actually used, and the same
// tokens priced with each model.
function summarise(month) {
  const total = { requests: 0, input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
  let actual = 0;
  for (const [id, u] of Object.entries(month)) {
    const model = MODELS.find((m) => m.id === id) || MODELS[0];
    actual += cost(u, model.price);
    for (const k of Object.keys(total)) total[k] += u[k] || 0;
  }
  const each = MODELS.map((m) => ({ name: m.name, dollars: cost(total, m.price) }));
  return { requests: total.requests, actual, each };
}

export function usageSection() {
  const usage = getUsage();
  const months = Object.keys(usage).sort().reverse().slice(0, 2);   // this month and last
  if (!months.length) {
    return `
      <h3>Cost so far</h3>
      <p class="muted small" id="usage">Nothing yet. Once you've talked with Claude, a rough cost
        appears here.</p>`;
  }
  const rows = months.map((key) => {
    const s = summarise(usage[key]);
    return `
      <p class="small"><strong>${esc(monthName(key))}:</strong> ${s.requests}
        ${s.requests === 1 ? "reply" : "replies"} from Claude, about <strong>${money(s.actual)}</strong>.
        <span class="muted block">The same with each model: ${s.each
          .map((e) => `${esc(e.name)} ${money(e.dollars)}`).join(" · ")}</span></p>`;
  }).join("");
  return `
    <h3>Cost so far</h3>
    <div id="usage">
      ${rows}
      <p class="muted small">A rough estimate, counted on this device only, at Anthropic's list
        prices. "Replies" include choosing the day's passages and closing the day. Your exact
        bill is in the Claude Console.</p>
      <p><button type="button" id="clear-usage">Start counting again</button></p>
    </div>`;
}

export function wireUsage(view) {
  view.querySelector("#clear-usage")?.addEventListener("click", () => {
    clearUsage();
    view.querySelector("#usage").outerHTML = `<p class="muted small" id="usage">Counting starts again
      from your next conversation.</p>`;
  });
}
