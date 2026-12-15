# Mentors

A small, free app for a daily contemplative practice drawn from the traditions you choose: Stoic, Theravada Buddhist, Ignatian, Taoist, Hindu, Confucian, Zen, the Psalms, and Hebrew wisdom (Job, Proverbs, Ecclesiastes and Pirke Avot). The mentor quotes only from verified public domain texts, and every quotation carries its citation.

This is a proof of concept, built step by step.

| Step | What it adds | Status |
|---|---|---|
| 1 | App skeleton and the library of texts | done |
| 2 | Setup and a home screen with the day's passage | done |
| 3 | Conversation with the mentor and daily passage pairs (your own Claude API key) | this pull request |
| 4 | Move to another device (QR code), backup file, calendar reminders, plain-English versions | in progress |

## How it's put together

Plain HTML, CSS and JavaScript, with no build step. What's in this folder is exactly what the browser runs.

```
index.html             the page itself
css/style.css          the look: neutral paper tone, serif only for passages
fonts/                 Source Serif 4 (passages) and Source Sans 3 (everything else), kept here, not loaded from Google
js/app.js              decides which screen to show
js/intro.js            the opening animation: the owl draws in, then blinks
js/owl-mark.js         the header owl's occasional blink
img/owl.svg            the owl, as a line drawing (also the browser tab icon)
img/owl-mark.svg       the same owl with heavier lines, for the header
img/owl-180.png        the owl as a home-screen icon (iPhone); owl-192/512 for Android
manifest.webmanifest   the app's name, icon and full-screen look on a phone's home screen
js/install.js          home-screen steps: "Getting started" on Welcome, a reminder on Today, folded in Settings
js/home.js             the home screen: prompts, the day's passage and echo, the mentor
js/mentor.js           the daily pairing and the day's conversation
js/verify.js           checks the mentor's quotations against the stored texts
js/prompt.js           the mentor's instructions, from the mentor template
js/claude.js           sending requests to Claude with your own API key
js/key-guide.js        "How to get a key, step by step": the Claude Console walkthrough
js/usage.js            "Cost so far" in Settings: a rough cost estimate from the usage Anthropic reports
js/transfer.js         QR code to another device, backup file, calendar reminders
js/vendor/qrcode.mjs   QR code maker by Kazuhiko Arase (MIT licence), copied unchanged
js/setup.js            setup, and Settings (API key, model, voice, profile, notes, summary)
js/library.js          the library and the reader
js/saved.js            saving passages: the Save button, the Saved screen, and its plain text file
js/readings.js         choosing the day's reading
js/store.js            what the app remembers, kept in your browser only
js/data.js             loading the texts, and small shared helpers
data/pairings.json     the suggested tradition pairings shown at setup
data/catalog.json      the list of traditions and texts
data/texts/*.json      each text, split into numbered passages with citations
data/daily.json        the passages marked as able to stand alone as a daily reading
data/themes.json       the daily passages sorted into about 20 themes, for theme-matched pairs
tools/build_texts.py   downloads the texts and builds data/
tools/build_themes.py  sorts the daily passages into themes (rerun after adding texts)
sources/analects-*.md  Claude's translation of the Analects, and where it differs from Legge's
sources/*-claude.md    Claude's translations of the Zen texts; sources/zen-notes.md, notes on hard places
sources/genjokoan.txt  the Japanese of Dōgen's Genjōkōan, saved once from the SAT database
```

## Conversations and your API key

The mentor runs on Claude, using an API key you create with Anthropic and paste into Settings. The key, your profile, notes, conversations and summary are stored in your browser only. Requests go straight from your browser to Anthropic; there is no server in between. Settings checks a new key with Anthropic before saving it, and backup files and QR codes leave the key out unless you tick "Include my API key". A Content Security Policy in `index.html` lets the page run only its own code and send data only to Anthropic. Without a key, the app still shows a random daily passage from your traditions.

Each day, the app picks a theme (one that hasn't come up in the last week), then offers the mentor twelve passages from your traditions: eight on that theme, spread across your traditions, and four at random. The mentor picks a main passage and an echo. "On a theme…" next to "Another passage" asks for a pair on a theme you choose. Those passages are the only words the mentor may quote; everything else is paraphrased and named. The app checks every quotation of three words or more against them (in any stored translation): a match becomes a link to the passage in the library, and anything else loses its quotation marks and is labeled "paraphrase, not an exact quote".

## Saved passages

The bookmark on every passage (on Today and in the Library) saves it to "Saved passages", at the top of the Library. Each saved passage keeps its own copy of the words in the translation that was on screen, with its citation, translator, source link and the date it was saved; Claude's translations keep the note that they haven't been validated. Saved passages stay in this browser, go into the backup file in Settings (so a restore brings them back), and can be downloaded as a plain UTF-8 text file that opens anywhere.

## Where the texts come from

`tools/build_texts.py` downloads each text from Project Gutenberg, removes the publisher's front and back matter and the translators' own footnotes and commentary, and splits what's left into passages. Then it checks every passage against the source to confirm that it's the translator's own words, in order. If anything doesn't match, it prints a warning.

### Claude's translations

Where Claude has translated a text itself (so far, the Confucian Analects and the three Zen texts), the translation was made once, reviewed, and stored in `sources/` like any other text; nothing is translated live. Each passage keeps three versions: Claude's translation, the classic public domain translation (Legge's, 1861) and the original Chinese. A switch under the passage changes between them, and Settings chooses which translation comes first. `sources/analects-notes.md` lists the passages where Claude's and Legge's translations differ in meaning; each note shows under its passage. Claude's text is in `sources/analects-claude.md`: edit a passage there and rebuild.

The Zen texts (the Gateless Gate, Faith in Mind, and Dōgen's Genjōkōan) have no public domain English translation, so each passage has two versions: Claude's translation and the original. The Chinese comes from [CBETA](https://www.cbeta.org)'s digital edition of the Taishō canon (free for non-commercial use), downloaded by the build; the Japanese of the Genjōkōan comes from the Taishō text on the [SAT database](https://21dzk.l.u-tokyo.ac.jp/SAT2018/T2582.html), saved once into `sources/genjokoan.txt`. The build checks that the passages cover each original in order, with nothing left out. `sources/zen-notes.md` holds short notes on hard places (shown under the passage as "About this translation"). These translations have not yet been checked by a reader of classical Chinese or Japanese.

To rebuild the library:

```
python3 tools/build_texts.py
```

Four texts come from sacred-texts.com: the Sutta Nipata (Fausbøll), the Buddhist Suttas and Dialogues of the Buddha, Part I (both Rhys Davids), and the Spiritual Exercises (Mullan). That site blocks automated downloads, so their pages were saved once from a browser into `sources/sacred-texts.json`, and the build reads them from there. The translators' footnotes, page numbers and introductions are left out, and every passage is checked against the saved pages the same way.

Dialogues of the Buddha, Part II (T. W. and C. A. F. Rhys Davids, 1910), which includes the great discourse on mindfulness, exists online only as a scanned book. `sources/dialogues-2.txt` is the scan's text layer from [archive.org](https://archive.org/details/dialoguesofbuddh02davi). The build keeps the ten suttas, leaves out the introductions, page headings, tables and footnotes, repairs words broken across lines and the most common misread Pali names, and drops the few paragraphs the scan garbled. Some small scan errors remain in the text.

## Previewing a change privately (Mac)

Every change starts on its own branch and is previewed on your laptop before it's merged. Only merging changes the live site.

One-time setup:

1. Install [GitHub Desktop](https://desktop.github.com), sign in, and clone `cmb202/Mentors` (File → Clone Repository).
2. In Finder, open the cloned folder and double-click `preview.command`. If macOS says it can't be opened, right-click it, choose Open, then Open again. If it asks to install "command line developer tools", click Install, wait, and double-click again.

Each preview:

1. In GitHub Desktop, click **Fetch origin**, then choose the branch from **Current Branch**.
2. Double-click `preview.command`. The app opens at http://localhost:8000.
3. Close the Terminal window when you're done.

The preview keeps its own settings, separate from the live site, so add your API key in Settings there once.
