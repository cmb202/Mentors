# Mentors

A small, free app for a daily contemplative practice drawn from the traditions you choose: Stoic, Theravada Buddhist, Ignatian, Taoist, Hindu, and the Psalms. The mentor quotes only from verified public domain texts, and every quotation carries its citation.

This is a proof of concept, built step by step.

| Step | What it adds | Status |
|---|---|---|
| 1 | App skeleton and the library of texts | done |
| 2 | Setup and a home screen with the day's passage | this pull request |
| 3 | Conversation with the mentor and daily passage pairs (your own Claude API key) | next |
| 4 | Settings, export and import, gentle reminders | later |

## How it's put together

Plain HTML, CSS and JavaScript, with no build step. What's in this folder is exactly what the browser runs.

```
index.html             the page itself
css/style.css          the look: neutral paper tone, serif only for passages
js/app.js              decides which screen to show
js/home.js             the home screen: morning and evening prompts, the day's passage
js/setup.js            first-time setup: traditions and depth
js/library.js          the library and the reader
js/readings.js         choosing the day's reading
js/store.js            what the app remembers, kept in your browser only
js/data.js             loading the texts, and small shared helpers
data/pairings.json     the suggested tradition pairings shown at setup
data/catalog.json      the list of traditions and texts
data/texts/*.json      each text, split into numbered passages with citations
tools/build_texts.py   downloads the texts and builds data/
```

## Where the texts come from

`tools/build_texts.py` downloads each text from Project Gutenberg, removes the publisher's front and back matter and the translators' own footnotes and commentary, and splits what's left into passages. Then it checks every passage against the source to confirm that it's the translator's own words, in order. If anything doesn't match, it prints a warning.

To rebuild the library:

```
python3 tools/build_texts.py
```

Four texts are still to come, all hosted on sacred-texts.com, which blocks automated downloads: the Sutta Nipata (Fausbøll), the Buddhist Suttas and Dialogues of the Buddha, Part I (both Rhys Davids), and the Spiritual Exercises (Mullan).

## Trying it on your computer

Browsers won't load the data files from a page opened straight from disk, so run a tiny local web server from this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.
