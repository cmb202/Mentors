// "How to get a Claude API key": a short walkthrough for people who have
// never used Anthropic's developer side. Shown folded on Welcome (step 3 of
// "Getting started") and in Settings under the key box, where it starts open
// until a key is saved.
//
// It explains how the pieces fit (the Claude app, the Claude Console,
// credits, a workspace, the key), then five steps in the Console. Menu names
// and addresses were checked against Anthropic's own pages in December 2026:
//   platform.claude.com/docs/en/get-api-key
//   support.claude.com/en/articles/9796807  (workspaces and spend limits)
//   support.claude.com/en/articles/8987223  (Claude and Console accounts)
//   support.claude.com/en/articles/9876003  (subscriptions vs API billing)
//   support.claude.com/en/articles/17154008 (monthly API credits on Max, Ultra, Team)
// If Anthropic moves things around, this is the file to update.

const CONSOLE = "https://platform.claude.com";
const link = (path, text) =>
  `<a href="${CONSOLE}${path}" target="_blank" rel="noopener">${text}</a>`;

const PIECES = `
  <p><strong>How the pieces fit</strong></p>
  <dl class="pieces">
    <dt>The Claude app</dt>
    <dd>claude.ai and the Claude phone app, where you chat with Claude yourself. You don't need
      a subscription there for Mentors, and a Pro subscription doesn't pay for it.</dd>
    <dt>The Claude Console</dt>
    <dd>${link("", "platform.claude.com")}, Anthropic's site for apps like this one. It's a
      separate account with its own billing, though you can sign in with the same email.</dd>
    <dt>Credits</dt>
    <dd>Money you put into your Console account ahead of time. Each Mentors reply uses a little
      (a few cents with Sonnet). No subscription.</dd>
    <dt>A workspace</dt>
    <dd>A folder in your Console account that holds keys and can have its own monthly limit.
      You'll make one called "Mentors".</dd>
    <dt>An API key</dt>
    <dd>A long password starting <code>sk-ant-</code>. It lets Mentors use your credits.
      Mentors keeps it on this device only.</dd>
  </dl>`;

const STEPS = `
  <p><strong>The steps</strong> <span class="muted">(about 10 minutes; a computer is easiest)</span></p>
  <ol class="key-steps">
    <li><strong>Sign in to the Console.</strong> Go to ${link("", "platform.claude.com")} and sign
      in, or create an account. Using the email you use for Claude is fine.</li>
    <li><strong>Add credits.</strong> Open ${link("/settings/billing", "Settings, then Billing")}
      and choose <em>Buy credits</em>. $5 is plenty to start. Leave <em>auto-reload</em> off: then
      you can never spend more than you've put in.</li>
    <li><strong>Make a workspace.</strong> Open ${link("/settings/workspaces", "Settings, then Workspaces")},
      choose <em>Create workspace</em>, and name it Mentors. Open it, choose <em>Spend limits</em>,
      and set a <em>Monthly limit</em> of a few dollars.</li>
    <li><strong>Create the key.</strong> Open ${link("/keys/api-keys", "API keys")} and choose
      <em>Create key</em>. If it asks how you'll connect, choose <em>Continue with an API key</em>.
      Name it Mentors and pick the Mentors workspace. Copy the key straight away: it's shown only once.</li>
    <li><strong>Paste it into Mentors.</strong> Back here in Mentors' Settings, paste it in the
      <em>Claude API key</em> box and press <em>Save</em>. Mentors checks it with Anthropic and says "Your key works."</li>
  </ol>
  <p class="muted">Made the key on a computer but use Mentors on your phone? Paste it into Mentors
    on the computer, then use <em>Move to another device</em> in Settings with
    <em>Include my API key</em> ticked.</p>
  <p class="muted">Have Claude Max, Ultra or Team? Those plans include monthly API credits. In
    claude.ai, go to Settings, then Billing, and link your Console account under <em>API credits</em>.
    Pro doesn't include any.</p>
  <p class="muted">Stuck? Anthropic's own guide:
    <a href="https://platform.claude.com/docs/en/get-api-key" target="_blank" rel="noopener">Get an API key</a>.</p>`;

// The whole walkthrough, folded. `open` unfolds it.
export function keyGuide({ open = false } = {}) {
  return `
    <details class="key-guide sent-where small" ${open ? "open" : ""}>
      <summary>How to get a key, step by step</summary>
      ${PIECES}
      ${STEPS}
    </details>`;
}
