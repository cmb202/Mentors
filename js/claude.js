// Talking to Claude, using the person's own API key.
//
// The request goes straight from this browser to Anthropic's API; there is
// no server of ours in between. That is why the request carries the
// "anthropic-dangerous-direct-browser-access" header: Anthropic asks apps to
// opt in to this, because a key kept in a web page is only as safe as the
// device it's on. Here the key belongs to the person using the app, and it is
// stored only on their device.
//
// This uses the browser's own fetch() rather than Anthropic's JavaScript
// library, because the app has no build step and loads no code from other
// sites.

import { addUsage } from "./store.js";

const API = "https://api.anthropic.com/v1/messages";
const VERSION = "2026-10-21";

export class MentorError extends Error {}

function headers(apiKey) {
  return {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": VERSION,
    "anthropic-dangerous-direct-browser-access": "true",
  };
}

// Turn an API failure into a sentence the person can act on.
async function explain(res) {
  let detail = "";
  try { detail = (await res.json()).error?.message || ""; } catch { /* not JSON */ }
  // Out of credits, or over the workspace's monthly limit: say where to fix it.
  if (/credit balance|usage limit|spend limit/i.test(detail)) return new MentorError(
    "Your Claude Console account has run out of credits, or reached its monthly limit. " +
    "Add credits, or raise the limit, at platform.claude.com.");
  if (res.status === 401) return new MentorError("The API key wasn't accepted. Check it in Settings.");
  if (res.status === 403) return new MentorError("This API key isn't allowed to use that model. Try another model in Settings.");
  if (res.status === 429) return new MentorError("Too many requests for this API key just now. Wait a minute and try again.");
  if (res.status === 529 || res.status >= 500) return new MentorError("Claude is busy right now. Please try again in a moment.");
  return new MentorError(`Claude couldn't answer (${res.status}). ${detail}`);
}

function checkStop(stop) {
  if (stop === "refusal") {
    throw new MentorError("Claude declined to answer that. You could put it another way.");
  }
}

// Check a key when it's saved, before anything else relies on it. This asks
// Anthropic to count the words in a one-word message, which costs nothing,
// so it confirms the key (and that it may use the chosen model) for free.
// Resolves with "ok", or with "unchecked" when the check itself couldn't run
// (no connection, Claude busy); throws a MentorError when the key is refused.
export async function checkKey({ apiKey, model }) {
  let res;
  try {
    res = await fetch(API + "/count_tokens", {
      method: "POST",
      headers: headers(apiKey),
      body: JSON.stringify({ model, messages: [{ role: "user", content: "Hello" }] }),
    });
  } catch {
    return "unchecked";
  }
  if (res.ok) return "ok";
  if (res.status === 401 || res.status === 403) throw await explain(res);
  return "unchecked";
}

// One request, whole answer at once. Used for the daily pairing and the
// summary. With a schema, the answer is JSON in that shape.
export async function ask({ apiKey, model, system, messages, maxTokens = 2000, effort, schema }) {
  const body = { model, max_tokens: maxTokens, messages };
  if (system) body.system = system;
  const output = {};
  if (effort) output.effort = effort;
  if (schema) output.format = { type: "json_schema", schema };
  if (Object.keys(output).length) body.output_config = output;

  let res;
  try {
    res = await fetch(API, { method: "POST", headers: headers(apiKey), body: JSON.stringify(body) });
  } catch {
    throw new MentorError("Couldn't reach Claude. Check your internet connection.");
  }
  if (!res.ok) throw await explain(res);
  const msg = await res.json();
  addUsage(model, msg.usage);   // for the cost estimate in Settings
  checkStop(msg.stop_reason);
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return schema ? JSON.parse(text) : text;
}

// A conversation turn, streamed: onText is called with the reply so far,
// so it appears as it's written. Resolves with the full reply.
export async function stream({ apiKey, model, system, messages, maxTokens = 4000, effort, onText }) {
  // cache_control lets Anthropic reuse the long instructions from the last
  // message for a few minutes, which makes each reply cheaper and quicker.
  const body = { model, max_tokens: maxTokens, system, messages, stream: true, cache_control: { type: "ephemeral" } };
  if (effort) body.output_config = { effort };

  let res;
  try {
    res = await fetch(API, { method: "POST", headers: headers(apiKey), body: JSON.stringify(body) });
  } catch {
    throw new MentorError("Couldn't reach Claude. Check your internet connection.");
  }
  if (!res.ok) throw await explain(res);

  // The answer arrives as "server-sent events": lines starting "data: {...}".
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let stop = null;
  let usage = null;   // what Anthropic reports this reply used, for Settings
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const event = JSON.parse(line.slice(5));
      if (event.type === "message_start") {
        usage = { ...event.message.usage };
      } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        text += event.delta.text;
        onText?.(text);
      } else if (event.type === "message_delta") {
        stop = event.delta.stop_reason;
        if (event.usage) usage = { ...usage, ...event.usage };
      } else if (event.type === "error") {
        throw new MentorError("Claude stopped partway through. Please try again.");
      }
    }
  }
  addUsage(model, usage);
  checkStop(stop);
  return text;
}
