# Marking passages for a daily reading

_These are the instructions used once (December 2026) to read every passage and make `data/daily.json`. Kept so the marks can be redone or extended the same way._

You are helping a contemplative-reading app. Each day it offers a person one passage from a classic
spiritual or philosophical text (Stoic, Buddhist, Ignatian, Taoist, Hindu, Psalms) to "sit with today".
Your job: read every passage in your batch files and mark the ones that would work as that daily passage.

Each passage in a batch file looks like:  [text-id passage-id] passage text

MARK a passage (keep it) when ALL of these hold:
- It stands on its own: a reader with no context can follow it and take something from it.
- It has real substance to reflect on: an insight, teaching, practice, image, question, prayer or
  instruction about how to live, see, act, suffer, love, let go, pay attention, etc.
- It is not mainly narrative scaffolding.

DO NOT MARK:
- Transitions and formulas ("'So be it, lord,' replied the brethren.", "Thus have I heard...", "And the Exalted One said:").
- Pure story or travel ("he went to X and sat down on one side"), lists of names, places, numbers, genealogies.
- Fragments that end mid-thought or depend on the paragraph before or after to make sense.
- Footnote-like, editorial, scholarly or table-of-contents material, or scan garbage.
- Rules of procedure, ritual or cosmology with no lesson a modern reader could apply
  (e.g. long descriptions of heavens, palaces, jewels, marvels at a Buddha's birth).
- Curses, vengeance or violent passages (common in Psalms) unless they turn into something a reader could sit with.

Be selective but not stingy: in a narrative-heavy text, maybe 10-30% qualify; in aphoristic texts
(Meditations, Dhammapada, Tao Te Ching, Enchiridion, Gita) most will. A single Psalm verse can qualify
if it carries a complete thought ("Be still, and know that I am God.").

For each batch file /tmp/mark/in/NN.txt you are given, write /tmp/mark/out/NN.json containing ONLY a JSON
array of the passage-ids you marked, e.g. ["med-2-1","med-2-4"]. Use the passage-id (second token in the
brackets), exactly as written. Read each file fully (use offset/limit if it is long) before judging. Write
each output file as soon as you finish that batch. Do not modify the input files. Reply at the end with
one line per batch: file, passages read, passages marked.
