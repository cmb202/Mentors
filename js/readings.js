// Choosing the day's reading.
//
// Some texts are split very finely (a Psalm verse, a short paragraph of
// Chuang Tzu), so a "reading" starts at one passage and adds the passages
// that follow it in the same chapter until it is long enough to sit with.

const MIN_LENGTH = 280;   // characters
const MAX_PASSAGES = 8;

// Today's date in the user's own time zone, as "YYYY-MM-DD".
export function todayString(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Build a reading that starts at passage index i of text t.
export function readingAt(t, i) {
  const first = t.passages[i];
  const items = [first];
  let length = first.text.length;
  for (let j = i + 1; j < t.passages.length && length < MIN_LENGTH && items.length < MAX_PASSAGES; j++) {
    const p = t.passages[j];
    if (p.section !== first.section) break;
    items.push(p);
    length += p.text.length;
  }
  return {
    textId: t.id,
    passageId: first.id,
    items,
    ref: rangeRef(items[0].ref, items[items.length - 1].ref),
  };
}

// "Psalm 23:1" and "Psalm 23:6" become "Psalm 23:1–6".
export function rangeRef(a, b) {
  if (a === b) return a;
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  // Back up to just after a separator, so we never cut a number in half.
  while (k > 0 && !/[\s:.¶,]/.test(a[k - 1])) k--;
  return `${a}–${b.slice(k)}`;
}
