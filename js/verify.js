// Checking the mentor's quotations against the stored texts.
//
// The mentor is told to quote only the day's passages, word for word, each
// followed by its id, like "..." [med-4-3]. This file checks that it did.
// Every quotation of three words or more is compared with the passages the
// mentor was given that day:
//
// - Found in the passage its id names: shown as a quotation with its citation.
// - Found in another of the day's passages: shown with that passage's citation.
// - The person's own words, quoted back to them: left as written.
// - Not found anywhere: the quotation marks come off, the words are shown in
//   italics, labeled "paraphrase, not an exact quote", with no citation.
//
// A passage that comes in more than one version (a classic translation,
// Claude's translation, the original) counts as a match in any of them.
//
// Small differences don't count against a quotation: capitals, punctuation,
// curly or straight quote marks, a translator's words in (brackets), and
// "..." where the mentor skipped some words, as long as every piece it did
// quote appears in the passage, in order.

const MIN_WORDS = 3;   // shorter quoted phrases ("letting go") aren't checked

// Lowercase words only: no punctuation, no bracketed asides.
export function normalize(s) {
  return " " + String(s)
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/-{2,}|[–—]/g, " ")
    .replace(/[^\p{L}\p{N}'\s]+/gu, " ")
    .replace(/'(?!\p{L})|(?<!\p{L})'/gu, " ")
    .replace(/\s+/g, " ")
    .trim() + " ";
}

// Does the quoted text appear in the passage? Pieces separated by an
// ellipsis must each appear, in order.
export function quoteIn(quote, passageText) {
  const hay = normalize(passageText);
  let from = 0;
  const pieces = quote.split(/\.{3,}|…/).map(normalize).filter((p) => p.trim());
  if (!pieces.length) return false;
  for (const p of pieces) {
    const at = hay.indexOf(p, from);
    if (at < 0) return false;
    from = at + p.length - 1;
  }
  return true;
}

// Words in a quotation; for Chinese, Japanese or Korean, which have no
// spaces, about two characters to a word.
function wordCount(s) {
  const cjk = (s.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) || []).length;
  return Math.max(normalize(s).trim().split(" ").filter(Boolean).length, Math.floor(cjk / 2));
}

// Every stored wording of a passage: its main text plus, for a text with
// more than one translation (or the original), each of those (p.alt).
function wordings(p) {
  return [p.text, ...Object.values(p.alt || {})].filter(Boolean);
}

function foundIn(quote, p) {
  return wordings(p).some((w) => quoteIn(quote, w));
}

// Split one paragraph of the mentor's reply into plain text and quotations.
// Each quotation: { quote, id (the [id] after it, if any), source (the
// passage it was found in, or null), checked (false for short phrases) }.
// passages: { id: { text, ... } } for the day's passages. own: the person's
// own messages, so the mentor can quote them back ("you said ...") freely.
// The app's own button names. When the mentor mentions one ("tap "Close the
// day" when you're ready") it isn't quoting a text, so it isn't checked.
const APP_LABELS = ["Close the day", "Another passage", "Update summary", "Save summary"]
  .map((l) => normalize(l).trim());

const QUOTE = /(“([^”]+)”|"([^"]+)")(\s*\[([a-z0-9-]+)\])?/gi;

export function splitQuotes(text, passages, own = []) {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(QUOTE)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    const quote = m[2] ?? m[3];
    const id = m[5] || null;
    if (wordCount(quote) < MIN_WORDS || own.some((o) => quoteIn(quote, o)) ||
        APP_LABELS.includes(normalize(quote).trim())) {
      // Too short to check, the person's own words, or a button's name: keep it as written,
      // with its citation if it has one.
      parts.push({ quote, id, source: id && passages[id] ? passages[id] : null, checked: false });
    } else {
      let source = id && passages[id] && foundIn(quote, passages[id]) ? passages[id] : null;
      if (!source) source = Object.values(passages).find((p) => foundIn(quote, p)) || null;
      parts.push({ quote, id, source, checked: true });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
