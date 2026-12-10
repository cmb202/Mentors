# Mentors

A small, free app for a daily contemplative practice drawn from the traditions you choose: Stoic, Theravada Buddhist, Ignatian, Taoist, Hindu, and the Psalms. The mentor quotes only from verified public domain texts, and every quotation carries its citation.

This is a proof of concept, built step by step.

| Step | What it adds | Status |
|---|---|---|
| 1 | App skeleton and the library of texts | this pull request |
| 2 | Home screen with a morning or evening passage pair | next |
| 3 | Conversation with the mentor (your own Claude API key) | later |
| 4 | Settings, export and import, gentle reminders | later |

## How it's put together

Plain HTML, CSS and JavaScript, with no build step. What's in this folder is exactly what the browser runs.

```
index.html             the page itself
css/style.css          the look: neutral paper tone, serif only for passages
js/app.js              the code that draws each screen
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

Four texts are still to come: the Sutta Nipata (Fausbøll), the Buddhist Suttas (Rhys Davids) and the Spiritual Exercises (Mullan), which are hosted on sacred-texts.com, a site that blocks automated downloads; and Dialogues of the Buddha, Part I (Rhys Davids), whose public domain copies are page scans that need cleaning up.

## Trying it on your computer

Browsers won't load the data files from a page opened straight from disk, so run a tiny local web server from this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.
