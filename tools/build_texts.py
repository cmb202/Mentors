#!/usr/bin/env python3
"""Build the app's text library from public domain sources.

Downloads each source text (once, into a cache folder), strips the
publisher's front and back matter, splits it into numbered passages,
and writes one JSON file per text into data/texts/, plus data/catalog.json.

Every passage keeps the translator's exact words. The only changes are
mechanical: line wrapping is undone, footnote markers such as [A] or (1)
are removed, and the translator's own footnotes and commentary are left out.

Usage:  python3 tools/build_texts.py [--cache DIR]
"""
import argparse, json, re, statistics, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUTENBERG = "https://www.gutenberg.org/cache/epub/{n}/pg{n}.txt"

# ---------------------------------------------------------------- helpers

def fetch(n, cache):
    path = cache / f"pg{n}.txt"
    if not path.exists():
        print(f"  downloading Gutenberg #{n}")
        with urllib.request.urlopen(GUTENBERG.format(n=n)) as r:
            path.write_bytes(r.read())
    text = path.read_text(encoding="utf-8-sig").replace("\r", "")
    start = text.find("*** START")
    end = text.find("*** END")
    return text[text.find("\n", start) + 1:end]


FOOTNOTE_MARKS = [
    r"\[FN#\d+\]",          # Arnold's Gita
    r"\[[A-Z]\]",           # Long's Marcus Aurelius
    r"\[Footnote:[^\]]*\]", # Long's Epictetus
    r"\(\d+\)",             # Benham's Imitation
    r"\+",                   # Long's mark for a doubtful reading
]

def clean(s):
    for pat in FOOTNOTE_MARKS:
        s = re.sub(pat, "", s)
    s = re.sub(r"\s*\(\[Greek:[^\]]*\]\)", "", s)   # Greek transliterations
    s = re.sub(r"\[Greek:[^\]]*\]", "", s)
    s = s.replace("_", "")                          # italics markers
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r" +([,.;:!?])", r"\1", s)
    return s.strip()


def paragraphs(lines):
    """Group lines into paragraphs separated by blank lines."""
    para, out = [], []
    for line in lines:
        if line.strip():
            para.append(line)
        elif para:
            out.append(para)
            para = []
    if para:
        out.append(para)
    return out


def is_verse(para):
    """Indented or short lines are poetry: keep their line breaks."""
    indented = sum(1 for l in para if l.startswith("  "))
    avg = sum(len(l.strip()) for l in para) / len(para)
    return indented >= len(para) / 2 or (len(para) > 2 and avg < 40)


def join(para):
    if is_verse(para):
        return "\n".join(clean(l) for l in para)
    return clean(" ".join(l.strip() for l in para))


def chunk_verse(para, size=14):
    """Split a long block of verse into pieces at sentence ends."""
    pieces, cur = [], []
    for line in para:
        cur.append(line)
        if len(cur) >= size and re.search(r"[.!?;]['\"’”]?$", line.strip()):
            pieces.append(cur)
            cur = []
    if cur:
        if pieces and len(cur) < 4:
            pieces[-1].extend(cur)
        else:
            pieces.append(cur)
    return pieces


ROMAN = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100}

def roman(s):
    s = s.strip().rstrip(".")
    total = 0
    for i, ch in enumerate(s):
        v = ROMAN[ch]
        total += -v if i + 1 < len(s) and ROMAN[s[i + 1]] > v else v
    return total


def lines_between(body, start_pat, end_pat=None, start_at=0):
    L = body.split("\n")
    i = next(k for k in range(start_at, len(L)) if re.search(start_pat, L[k]))
    j = len(L)
    if end_pat:
        j = next((k for k in range(i + 1, len(L)) if re.search(end_pat, L[k])), len(L))
    return L[i:j]

# ---------------------------------------------------------------- parsers
# Each parser returns a list of passages: {"id", "ref", "section", "text"}.

def dhammapada(body):
    out, chapter = [], ""
    L = lines_between(body, r"^Chapter I\. ")
    for para in paragraphs(L):
        first = para[0].strip()
        m = re.match(r"Chapter ([IVXL]+)\. (.*)", first)
        if m:
            chapter = m.group(2)
            continue
        m = re.match(r"(\d+)(?:, (\d+))?\. ", first)
        if m:
            n = int(m.group(1))
            label = f"{n}–{m.group(2)}" if m.group(2) else str(n)
            para[0] = first[m.end():]
            out.append({"id": f"dhp-{n}", "ref": f"Dhammapada {label}",
                        "section": chapter, "text": join(para)})
        elif out:  # continuation of the previous verse
            out[-1]["text"] += "\n" + join(para)
    return out


def tao_te_ching(body):
    """Chapters start after two blank lines with "N." (or "Ch. 1.");
    numbered sub-sections inside a chapter follow a single blank line."""
    out = []
    L = lines_between(body, r"^PART 1\.")
    cur, blanks, para = 0, 0, []

    def flush():
        if para and cur:
            out[-1]["text"] += ("\n\n" if out[-1]["text"] else "") + join(para)

    for line in L + [""]:
        if not line.strip():
            if para:
                flush()
                para = []
            blanks += 1
            continue
        if not para:
            stripped = line.strip()
            if re.match(r"PART \d", stripped):
                blanks = 0
                continue
            m = re.match(r"(?:Ch\. )?(\d+)\.\s*(?:(\d+)\.\s*)?", stripped)
            if m and blanks >= 2 and int(m.group(1)) == cur + 1:
                cur = int(m.group(1))
                out.append({"id": f"ttc-{cur}", "ref": f"Tao Te Ching {cur}",
                            "section": f"Chapter {cur}", "text": ""})
                line = stripped[m.end():]
            elif m:
                line = stripped[m.end():]
            if not line.strip():
                blanks = 0
                continue
        para.append(line)
        blanks = 0
    return out


def kjv(book, name, prefix, chapter_word="Chapter"):
    """Parse one book of Gutenberg's KJV, where each verse starts "BB:CCC:VVV "."""
    def parse(body):
        out = []
        for para in paragraphs(body.split("\n")):
            m = re.match(rf"{book}:(\d{{3}}):(\d{{3}}) ", para[0])
            if not m:
                continue
            c, v = int(m.group(1)), int(m.group(2))
            para[0] = para[0][m.end():]
            text = clean(" ".join(l.strip() for l in para))
            out.append({"id": f"{prefix}-{c}-{v}", "ref": f"{name} {c}:{v}",
                        "section": f"{name} {c}" if chapter_word == "Psalm" else f"{name}, Chapter {c}",
                        "text": text})
        return out
    return parse

psalms = kjv(19, "Psalm", "ps", chapter_word="Psalm")
job = kjv(18, "Job", "job")
proverbs = kjv(20, "Proverbs", "prov")
ecclesiastes = kjv(21, "Ecclesiastes", "eccl")


LITURGY = ("Rabbi Chanania, the son of Akashia", "All Israel have a portion",
           "The sages taught")   # the last introduces Chapter VI

def avot(body):
    """Gorfinkle's Pirke Avot: six chapters of numbered sayings. The
    translator's notes are indented and left out; his note numbers, such
    as (4), are removed by clean()."""
    start = body.index("\nCHAPTER I\n")
    end = body.index("TRANSCRIPTION NOTES", start)
    out, chapter = [], 0
    for para in paragraphs(body[start:end].split("\n")):
        first = para[0]
        if first.startswith(" "):
            continue                       # a translator's note
        m = re.match(r"CHAPTER ([IVX]+)$", first.strip())
        if m:
            chapter = roman(m.group(1))
            continue
        if first.isupper():
            continue                       # Chapter VI's title
        text = clean(" ".join(l.strip() for l in para)).replace("?.", "?")  # "what am I? (33)."
        # Chapter VI sometimes runs two sayings into one paragraph ("... 11. Whatsoever").
        parts = re.split(r"(?:^|\s)(\d{1,2})\. (?=[A-Z])", text)
        lead = parts[0].strip()
        if lead and out and not lead.startswith(LITURGY):
            out[-1]["text"] += " " + lead      # a saying that runs on into a second paragraph
        # The lines read before and after every chapter in the liturgy are left out.
        for n, t in zip(parts[1::2], parts[2::2]):
            out.append({"id": f"avot-{chapter}-{n}", "ref": f"Pirke Avot {chapter}:{n}",
                        "section": f"Chapter {chapter}", "text": t.strip()})
    return out


def meditations(body):
    out = []
    L = body.split("\n")
    start = next(i for i, l in enumerate(L) if l.strip() == "I." and i > 1500)
    end = next(i for i, l in enumerate(L) if l.strip() == "INDEXES.")
    book, sec = 0, 0
    for para in paragraphs(L[start:end]):
        first = para[0]
        if first.startswith("    "):          # translator's footnote
            continue
        if re.fullmatch(r"[IVX]+\.", first.strip()):
            book, sec = roman(first), 0
            continue
        m = re.match(r"(\d+)\. ", first)
        if m:
            sec = int(m.group(1))
            para[0] = first[m.end():]
        elif sec == 0:
            sec = 1
        else:                                   # continuation paragraph
            out[-1]["text"] += "\n\n" + join(para)
            continue
        out.append({"id": f"med-{book}-{sec}", "ref": f"Meditations {book}.{sec}",
                    "section": f"Book {book}", "text": join(para)})
    return out


def epictetus(body):
    disc, ench = [], []
    L = body.split("\n")
    d0 = next(i for i, l in enumerate(L) if l.startswith("A SELECTION FROM THE DISCOURSES OF EPICTETUS.") and i > 50)
    e0 = next(i for i, l in enumerate(L) if "THE ENCHEIRIDION, OR MANUAL." in l and i > 1000)
    # Discourses: each chapter starts with an UPPER CASE title ending in an em dash.
    chapter, title, pnum = 0, "", 0
    for para in paragraphs(L[d0 + 1:e0]):
        joined = " ".join(l.strip() for l in para)
        m = re.match(r"([A-Z][A-Z0-9 ,;:'’()\-?\[\]]+?[.?])\s*[—-]\s*(.*)", joined)
        if m and m.group(1).upper() == m.group(1) and len(m.group(1)) > 6:
            chapter += 1
            title = m.group(1).rstrip(".").capitalize()
            title = re.sub(r"\bgod\b", "God", title)
            pnum = 0
            joined = m.group(2)
        if not chapter:
            continue
        pnum += 1
        disc.append({"id": f"disc-{chapter}-{pnum}",
                     "ref": f"Epictetus, Discourses: “{title}” ¶{pnum}",
                     "section": title, "text": clean(joined)})
    n, pnum = 0, 0
    for para in paragraphs(L[e0 + 1:]):
        first = para[0].strip()
        if re.fullmatch(r"[IVXL]+\.", first):
            n, pnum = roman(first), 0
            continue
        if not n:
            continue
        pnum += 1
        ref = f"Enchiridion {n}" if pnum == 1 else f"Enchiridion {n} ¶{pnum}"
        ench.append({"id": f"ench-{n}-{pnum}", "ref": ref,
                     "section": f"Chapter {n}", "text": join(para)})
    return disc, ench


def gita(body):
    out = []
    L = body.split("\n")
    start = next(i for i, l in enumerate(L) if l.strip() == "CHAPTER I" and i > 140)
    end = next(i for i, l in enumerate(L) if l.strip() == "THE BHAGAVAD-GITA." and i > start)
    chapter, pnum, speaker = 0, 0, ""
    for para in paragraphs(L[start:end]):
        first = para[0].strip()
        m = re.fullmatch(r"CHAPTER ([IVXL]+)", first)
        if m:
            chapter, pnum = roman(m.group(1)), 0
            continue
        if re.match(r"HERE ENDETH|^\[FN", first):
            continue
        if re.fullmatch(r"[A-Z][A-Za-z ]+:|[A-Z][a-z]+\.", first):
            speaker = first.rstrip(":.")
            para = para[1:]
            if not para:
                continue
        for piece in chunk_verse(para):
            pnum += 1
            out.append({"id": f"gita-{chapter}-{pnum}",
                        "ref": f"Bhagavad Gita {chapter}, ¶{pnum}",
                        "section": f"Chapter {chapter}" + (f" ({speaker})" if speaker else ""),
                        "text": "\n".join(clean(l) for l in piece)})
    return out


def autobiography(body):
    out = []
    L = body.split("\n")
    start = next(i for i, l in enumerate(L) if l.strip() == "CHAPTER I" and i > 280)
    end = next(i for i, l in enumerate(L) if l.strip() == "APPENDIX" and i > start)
    chapter, pnum, in_title = 0, 0, False
    for para in paragraphs(L[start:end]):
        first = para[0].strip()
        m = re.fullmatch(r"CHAPTER ([IVXL]+)", first)
        if m:
            chapter, pnum, in_title = roman(m.group(1)), 0, True
            continue
        if in_title and all(l.upper() == l for l in para):
            in_title = False
            continue
        in_title = False
        if first.startswith("[") or first.startswith("    "):
            continue
        pnum += 1
        out.append({"id": f"auto-{chapter}-{pnum}",
                    "ref": f"Autobiography {chapter}, ¶{pnum}",
                    "section": f"Chapter {chapter}", "text": join(para)})
    return out


def imitation(body):
    out = []
    L = body.split("\n")
    start = next(i for i, l in enumerate(L) if l.strip() == "THE FIRST BOOK" and i > 150)
    book, chapter, title, pnum = 0, 0, "", 0
    expect_title = False
    books = {"FIRST": 1, "SECOND": 2, "THIRD": 3, "FOURTH": 4}
    for para in paragraphs(L[start:]):
        first = para[0].strip()
        m = re.match(r"THE (FIRST|SECOND|THIRD|FOURTH) BOOK", first)
        if m:
            book, chapter = books[m.group(1)], 0
            continue
        m = re.fullmatch(r"CHAPTER ([IVXL]+)", first)
        if m:
            chapter, pnum, expect_title = roman(m.group(1)), 0, True
            continue
        if expect_title:
            title = clean(" ".join(l.strip() for l in para))
            expect_title = False
            continue
        if not chapter or first.startswith("(") or re.match(r"\(\d+\) ", first):
            continue
        if re.match(r"\d+\.\s*$", first):
            para = para[1:]
            if not para:
                continue
        m = re.match(r"(\d+)\. ", first)
        if m:
            para[0] = first[m.end():]
        pnum += 1
        out.append({"id": f"imit-{book}-{chapter}-{pnum}",
                    "ref": f"Imitation of Christ {book}.{chapter}.{pnum}",
                    "section": f"Book {book}, Chapter {chapter}: {title}",
                    "text": join(para)})
    return out


def chuang_tzu(body):
    out = []
    L = body.split("\n")
    start = next(i for i, l in enumerate(L) if l.strip() == "CHAPTER I." and i > 900)
    end = next(i for i, l in enumerate(L) if l.strip() == "THE END." and i > start)
    # Giles's index begins after the last chapter; stop at the first INDEX heading.
    end = next((i for i in range(start, end) if L[i].strip().strip("_") == "INDEX"), end)
    chapter, title, pnum, expect_title = 0, "", 0, False
    for para in paragraphs(L[start:end]):
        first = para[0]
        m = re.fullmatch(r"CHAPTER ([IVXL]+)\.", first.strip())
        if m:
            chapter, pnum, expect_title = roman(m.group(1)), 0, True
            continue
        if expect_title and first.strip().upper() == first.strip():
            title = first.strip().rstrip(".").title()
            expect_title = False
            continue
        expect_title = False
        # Giles's arguments and notes are indented by one space; skip them,
        # and skip page numbers that stand alone on a line.
        if first.startswith(" ") or re.fullmatch(r"\s*\d+\.?\s*", first):
            continue
        if out and pnum and not re.search(r"[.!?\"'’”:)]$", out[-1]["text"]):
            # A note interrupted a sentence; this paragraph continues it.
            out[-1]["text"] += " " + join(para)
            continue
        pnum += 1
        out.append({"id": f"ct-{chapter}-{pnum}",
                    "ref": f"Chuang Tzu {chapter}, ¶{pnum}",
                    "section": f"Chapter {chapter}: {title}", "text": join(para)})
    return out


def upanishads(body):
    """Keep each numbered mantra (the first paragraph after its numeral),
    and the Peace Chants; leave out Paramananda's commentary."""
    out = []
    L = body.split("\n")
    names = {"Isa-Upanishad": "isa", "Katha-Upanishad": "katha", "Kena-Upanishad": "kena"}
    current, part, take_next, chant = None, 0, None, 0
    seen = {}
    for para in paragraphs(L):
        first = para[0].strip()
        if first in names or first.upper() in {k.upper() for k in names}:
            key = next(k for k in names if k.upper() == first.upper())
            seen[key] = seen.get(key, 0) + 1
            # The second heading for each Upanishad starts the text itself.
            current = key if seen[key] >= 2 or key == "Kena-Upanishad" and seen[key] >= 2 else None
            part, chant = 0, 0
            continue
        if not current:
            continue
        if first.upper() in ("PEACE CHANT",):
            take_next = "chant"
            continue
        if re.fullmatch(r"(?i)part \w+", first):
            part += 1
            continue
        if re.fullmatch(r"[IVXL]+", first):
            take_next = roman(first)
            continue
        if first.startswith("Here ends"):
            current = None
            continue
        if take_next is None:
            continue
        short = names[current]
        name = current.replace("-Upanishad", " Upanishad")
        if take_next == "chant":
            chant += 1
            out.append({"id": f"{short}-chant-{chant}", "ref": f"{name}, Peace Chant",
                        "section": name, "text": join(para)})
        else:
            pfx = f"{part}." if part else ""
            out.append({"id": f"{short}-{pfx.replace('.', '-')}{take_next}",
                        "ref": f"{name} {pfx}{take_next}",
                        "section": name, "text": join(para)})
        take_next = None
    return out


# ---------------------------------------------------------------- sacred-texts.com
# sacred-texts.com blocks automated downloads, so its pages were saved once
# from a browser into sources/sacred-texts.json: for each book, a list of
# chapters {slug, title, html}, where html is the chapter's text area.

from html.parser import HTMLParser


class Blocks(HTMLParser):
    BLOCK = {"p", "blockquote", "h1", "h2", "h3", "h4", "li", "div", "hr"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.cur, self.kind, self.skip, self.stack = [], [], "text", 0, []
    def flush(self):
        t = "".join(self.cur)
        t = re.sub(r"[ \t\r\f\v]+", " ", t)
        t = re.sub(r" *\n *", "\n", t).strip()
        if t:
            self.out.append((self.kind, t))
        self.cur = []
    def handle_starttag(self, tag, attrs):
        if tag == "sup":
            self.skip += 1
        elif tag == "br":
            self.cur.append("\n")
        elif tag in self.BLOCK:
            self.flush()
            self.stack.append(tag)
            self.kind = tag if tag in ("h1", "h2", "h3", "h4", "blockquote") else "p"
    def handle_endtag(self, tag):
        if tag == "sup":
            self.skip -= 1
        elif tag in self.BLOCK:
            self.flush()
            if self.stack: self.stack.pop()
            inner = [t for t in self.stack if t in ("blockquote",)]
            self.kind = "blockquote" if inner else "p"
    def handle_data(self, data):
        if self.skip:
            return
        if re.fullmatch(r"\s*\{?p\. ?\d+\}?\s*", data) and self.lasttag == "a":
            return                                     # a page number inside a paragraph
        self.cur.append(data)

def blocks(html):
    b = Blocks(); b.feed(html); b.flush(); return b.out


def section_name(h):
    """'I. BRAHMA-GÂLA SUTTA.' -> 'Brahma-gâla Sutta'"""
    h = re.sub(r"^[IVXLC]+\.\s*|^\d+\.\s*", "", h.strip()).strip(" .")
    return " ".join(w[:1].upper() + w[1:].lower() if w.isupper() or w[:1].isupper() else w
                    for w in h.split())


def text_blocks(bl, skip_quotes=False):
    """Drop page numbers, footnotes and markers; mend paragraphs split by a page break."""
    # Footnotes can start mid-paragraph and run over several paragraphs, so
    # cut them out of the whole chapter at once: {1. ... } and [1. ... ].
    SEP = "\x00"
    stream = SEP.join(f"{kind}\x01{t}" for kind, t in bl)
    stream = re.sub(r"\{p\. *\d+\}", "", stream)       # page numbers first: they sit inside notes
    stream = re.sub(r"\{Greek[^{}]*\}", "", stream)    # Greek words inside notes
    stream = re.sub(r"\{[\dlI]+\s*\.[^{}]*\}", "", stream)   # ("l" and "I" are misprints for 1)
    stream = re.sub(r"\[\d+\.[^\[\]]*\]", "", stream)
    out = []
    for item in stream.split(SEP):
        if "\x01" not in item:
            continue
        kind, t = item.split("\x01", 1)
        if re.fullmatch(r"\{?p\. *\d+\}?", t.strip()):  # page numbers
            continue
        if re.match(r"[{\[]\d+\s*\.", t) or (t.rstrip().endswith("}") and "{" not in t):
            continue                                   # what is left of a note with a misprinted brace
        if skip_quotes and kind == "blockquote":       # Fausbøll's summaries
            continue
        t = re.sub(r"\{[\dl]+\}", "", t)             # footnote markers
        t = re.sub(r"\[\d+(, *\d+)*\]", "", t)       # note markers, Pali page references
        t = re.sub(r"  +", " ", t)
        t = re.sub(r" +([,.;:!?])", r"\1", t).strip()
        if not t:
            continue
        if (out and kind == "p" and out[-1][0] == "p" and t[:1].islower()
                and not re.search(r"[.?!:;'\"’”)\]]$", out[-1][1])):
            out[-1] = ("p", out[-1][1] + " " + t)       # rejoin across a page break
        else:
            out.append((kind, t))
    return out


def sacred_body(chapters):
    """The source text the passages are checked against: every word on the pages."""
    return "\n\n".join(t for c in chapters for _, t in blocks(c["html"]))


def dialogues(chapters):
    out, n = [], 0
    for c in chapters:
        if not (c["slug"].startswith("text") or c["slug"] == "galiya-sutta"):
            continue
        n += 1
        section, k = "", 0
        for kind, t in text_blocks(blocks(c["html"])):
            if kind.startswith("h"):
                if not section and re.search(r"SUTTA", t):
                    section = f"{section_name(t)} (DN {n})"
                continue
            if not section:
                continue
            k += 1
            out.append({"id": f"dob-{n}-{k}", "ref": f"{section} ¶{k}", "section": section, "text": t})
    return out


def buddhist_suttas(chapters):
    out, n = [], 0
    for c in chapters:
        bl = text_blocks(blocks(c["html"]))
        starts = [i for i, (kind, t) in enumerate(bl)
                  if kind.startswith("h") and re.fullmatch(r"[A-ZÂÎÛÑ-]+-SUTTA\.?", t.strip())]
        if not starts:
            continue
        n += 1
        section = section_name(bl[starts[-1]][1])
        k = 0
        for kind, t in bl[starts[-1] + 1:]:
            if kind.startswith("h"):
                continue
            k += 1
            out.append({"id": f"bs-{n}-{k}", "ref": f"{section} ¶{k}", "section": section, "text": t})
    return out


def sutta_nipata(chapters):
    out = []
    vaggas = [c for c in chapters if re.match(r"^(i|ii|iii|iv|v)-\w+vagga$", c["slug"])]
    for v, c in enumerate(vaggas, 1):
        section, s, k = "", 0, 0
        for kind, t in text_blocks(blocks(c["html"]), skip_quotes=True):
            if kind == "h1":
                continue
            if kind.startswith("h"):
                s += 1
                section = f"{section_name(t)} (Sn {v}.{s})"
                k = 0
                continue
            if not section:
                continue
            k += 1
            num = re.search(r"\((\d+)\)\.?\s*$", t)
            text = re.sub(r"^\d+\.\s+", "", t[:num.start()] if num else t)
            ref = f"Sutta Nipata {num.group(1)}" if num else f"{section} ¶{k}"
            out.append({"id": f"sn-{v}-{s}-{k}", "ref": ref, "section": section, "text": clean(text)})
    return out


SE_SKIP = {"start-reading", "approbation-of-the-latin-texts", "preface", "general-note",
           "prayer-of-father-diertins", "footnotes"}

def spiritual_exercises(chapters):
    out, n = [], 0
    for c in chapters:
        if c["slug"] in SE_SKIP:
            continue
        n += 1
        section, k = section_name(c["title"]) or c["slug"], 0
        for kind, t in text_blocks(blocks(c["html"])):
            if kind.startswith("h"):
                continue
            k += 1
            out.append({"id": f"se-{n}-{k}", "ref": f"Spiritual Exercises, {section} ¶{k}",
                        "section": section, "text": t})
    return out


SACRED = [
    # id, tradition, title, author, translator, year, book on sacred-texts.com, parser
    ("sutta-nipata", "theravada", "Sutta Nipata", "", "V. Fausbøll", 1881,
     "the-dhammapada-and-the-sutta-nipata", sutta_nipata),
    ("buddhist-suttas", "theravada", "Buddhist Suttas", "", "T. W. Rhys Davids", 1881,
     "buddhist-suttas", buddhist_suttas),
    ("dialogues-1", "theravada", "Dialogues of the Buddha, Part I", "", "T. W. Rhys Davids", 1899,
     "dialogues-of-the-buddha", dialogues),
    ("spiritual-exercises", "ignatian", "Spiritual Exercises", "Ignatius of Loyola",
     "Elder Mullan, SJ", 1914, "the-spiritual-exercises-of-st-ignatius-of-loyola", spiritual_exercises),
]

# ---------------------------------------------------------------- archive.org scan
# Dialogues of the Buddha, Part II (1910) exists online only as a scanned
# book. sources/dialogues-2.txt is archive.org's text layer (OCR) of that scan
# (https://archive.org/details/dialoguesofbuddh02davi, "Full text").
# The parser keeps the ten suttantas, leaves out the translators'
# introductions, running heads, tables and footnotes, repairs line-break
# hyphens and common misreadings, and drops the paragraphs the scan garbled.

DN2_SUTTAS = [  # DN number, name
    (14, "Mahapadana Suttanta"), (15, "Maha-Nidana Suttanta"), (16, "Maha-Parinibbana Suttanta"),
    (17, "Maha-Sudassana Suttanta"), (18, "Janavasabha Suttanta"), (19, "Maha-Govinda Suttanta"),
    (20, "Maha-Samaya Suttanta"), (21, "Sakka-Panha Suttanta"), (22, "Maha-Satipatthana Suttanta"),
    (23, "Payasi Suttanta"),
]
DN2_TERMINAL = r"[.?!:;'\"’”)\]]$"
DN2_JUNK = re.compile(r"[«<>{}|^~\\/#■;?][A-Za-z]|[a-z]\d|\d[a-z]{2}")

# Pali names whose dotted letters the scan misread (italic letters came out as / ^ ; « etc.)
NAMES = {
    "Pindika": r"Pi[/^;?«]+ika", "Alara": r"A[/^]ara", "Pataligama": r"Pa[/^]ali[gor]+[ae]?ma",
    "Pataliputta": r"Pa[/^]ali-putta", "Vasetthas": r"Vase[/^#]+as", "Virulhaka": r"Viru[/^]haka",
    "Jatila": r"Ja[/^]ila", "Khanda": r"Kha[/^;w]+a", "Upavana": r"Upava[/^z]+a",
    "Dhatarattha": r"Dhatara[/^]+a", "Sanankumara": r"Sana[/^]kumara", "Ambasanda": r"Ambasa[w;]?[/^]+a", "Simsapa": r"Si[/^w]sapa", "Vamsas": r"Va[;?z]+sas",
    "Ambalatthika": r"Ambal[a-z]?[/^]+[A-Za-z/^]*ika", "Kutagara": r"Ku[/^]agara", "Nikata": r"Nika[/^]a",
    "Kotigama": r"Ko[/^]i[ge]+ama", "Tavatimsa": r"Tavati[;/^]+sa", "Samyutta": r"Sa[?«/^]+yutta",
    "Tathagata": r"Tatha\^ata", "Brahmanas": r"Brahma[z/^]+as", "Kakuttha": r"Kaku[/^]+a",
    "Sattapanni": r"Sattapa[«;]+i", "Ukkattha": r"Ukka[/^7]+a",
}
def fix_names(t):
    for good, pat in NAMES.items():
        t = re.sub(pat, good, t)
    t = re.sub(r"(?<=[a-z.])[/^](?=[\s,.;:!?'’\"]|$)", "", t)    # stray marks after a word
    return t.replace("■", "")

def is_header(line):
    c = re.sub(r"\s+", " ", line).strip()
    return (len(c) < 90 and re.search(r"\b(ii|11|il)\.\s*\S", c)
            and len(re.findall(r"\b[A-Z]{3,}\b", c)) >= 2)

def tidy(t):
    """Mechanical fixes for the scan's text layer, used for passages and the source alike."""
    t = re.sub(r"(?m)^[ \t]*(\d)[ \t]+(\d+[a-z]?\.)", r"\1\2", t)   # section numbers: "1 6." is 16.
    t = re.sub(r"(?m)^[ \t]*i\.(?=\s)", "1.", t)
    t = re.sub(r"(?m)^[ \t]*1[ \t]+(?=[A-Z])", "' ", t)        # an opening quote read as 1
    t = re.sub(r"(?m)^[ \t]*1[ \t]*(?=\")", "'", t)
    t = re.sub(r"([a-z])-[ \t]*\n\s*([a-z])", r"\1\2", t)     # words broken across lines
    t = re.sub(r"-[ \t]*\n\s*", "-", t)
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"\[[0-9lISOaios]{1,3}[=.,]?\]\s*", "", t)       # Pali text page numbers
    t = re.sub(r"(?<=[A-Za-z])\d{1,2}(?=[\s.,;:!?'’\")]|$)", "", t)   # footnote markers
    t = re.sub(r"(?<=[.,;:!?'’])\d(?=\s|$)", "", t)
    t = t.replace("*", "").replace(" \\ ", " ")
    t = re.sub(r"(?<=\s)0(?= [A-Z])", "O", t)
    t = re.sub(r"(?<=\s)1(?= [a-z])", "I", t)
    t = re.sub(r"(?<=[a-z,;]) \d(?=[\s.,;:!?'’])", "", t)         # markers set apart
    t = re.sub(r"(?<=\d\.) \d(?= [A-Z])", "", t)
    t = re.sub(r"\bJ eta\b", "Jeta", t)
    t = re.sub(r"\b111\b", "Ill", t)
    t = fix_names(t)
    t = re.sub(r"(?<=\d\.) ?(['\"‘“]) (?=[A-Z])", r" \1", t)   # 12. ' The
    t = re.sub(r"^\s*(['\"‘“]) (?=[A-Z])", r"\1", t)
    t = re.sub(r"(?<=[,:—]) (['\"‘“]) (?=[A-Z])", r" \1", t)    # saying, ' Bhikkhus
    t = re.sub(r"(?<=[\w.,!?;:—)]) (['\"’”])(?=\s|$|[,.;:!?)—])", r"\1", t)  # spaces the scan put
    t = re.sub(r"(^|[\s(—])(['\"‘“]) (?=[\w(])", r"\1\2", t)   # inside quotation marks
    t = re.sub(r"\s+([,.;:!?])", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()

def ranges(lines):
    intro = [i for i, l in enumerate(lines) if l.strip() == "INTRODUCTION"]
    end = next(i for i, l in enumerate(lines) if re.match(r"INDEX\s+I\s*\.?\s*$", l.strip()))
    out = []
    for k, i in enumerate(intro):
        start = next(j for j in range(i, end) if re.search(r"Thus\s+have\s+I\s+heard", lines[j]))
        stop = intro[k + 1] if k + 1 < len(intro) else end
        out.append((start, stop))
    assert len(out) == len(DN2_SUTTAS), len(out)
    return out

def body_blocks(lines):
    """Yield the blocks of translation text, page by page, leaving out
    running heads, tables and footnotes (set in smaller, wider type)."""
    page, pages = [], []
    for l in lines:
        if is_header(l):
            pages.append(page); page = []
        else:
            page.append(l)
    pages.append(page)
    for page in pages:
        blocks, cur = [], []
        for l in page + [""]:
            if l.strip():
                cur.append(re.sub(r"\s+", " ", l).strip())
            elif cur:
                blocks.append(cur); cur = []
        for i, b in enumerate(blocks):
            width = statistics.median(len(x) for x in (b[:-1] if len(b) > 1 else b))
            note = (width > 57                                   # set in smaller type
                    or re.search(r"\bpp?\.\s*\d|\bCy\.|\bVol\.|§", " ".join(b))
                    or (re.match(r"\d{1,2}\s+[^\d.\s]", b[0]) and len(b) <= 3
                        and i >= len(blocks) - 3))
            if note:
                break                       # footnotes: the rest of the page
            yield b

def dialogues_2(text):
    lines = text.split("\n")
    out = []
    for (dn, name), (a, b) in zip(DN2_SUTTAS, ranges(lines)):
        section = f"{name} (DN {dn})"
        paras = []
        for blk in body_blocks(lines[a:b]):
            width = max(len(x) for x in blk)
            raw = "\n".join(blk)
            cont = paras and not re.search(DN2_TERMINAL, paras[-1].rstrip())
            if paras and re.fullmatch(r"\W*Thus have I heard\.", tidy(paras[-1])):
                cont = True                 # the opening words stand alone in some suttas
            if width < 22 and not cont and "Thus have I heard" not in raw:
                continue                    # table cells, headings
            if re.fullmatch(r"[A-Z\s.,'’\-\[\]]+", raw) and not cont:
                continue                    # headings in capitals
            if cont or (paras and raw[:1].islower()):
                paras[-1] += "\n" + raw
            else:
                paras.append(raw)
        k = 0
        for p in paras:
            t = tidy(p)
            if len(t) < 40 or DN2_JUNK.search(t):
                continue
            k += 1
            out.append({"id": f"dob-{dn}-{k}", "ref": f"{section} ¶{k}", "section": section, "text": t})
    return out

def dialogues_2_body(text):
    """The scan's text with running heads and footnotes taken out, so that a
    word broken across a page ("Ban- ... dhumati") can be checked as one word."""
    lines = text.split("\n")
    return "\n\n".join("\n".join(blk) for a, b in ranges(lines) for blk in body_blocks(lines[a:b]))


# ---------------------------------------------------------------- catalog


# ---------------------------------------------------------------- the Analects
#
# The Analects come in three versions, which the app lets the reader switch
# between: Claude's translation from the Chinese (shown by default), James
# Legge's translation (1861), and the Chinese itself. Gutenberg #4094 has
# Legge's Chinese and English interleaved, chapter by chapter, numbered the
# same way; Claude's translation is in sources/analects-claude.md.

CN = "一二三四五六七八九十"

def cn_number(s):
    """Legge's chapter markers: 第一, 十二, 廿三, 卅四, 四一 and so on."""
    s = s.replace("第", "")
    if s[0] in "廿卅":
        return {"廿": 20, "卅": 30}[s[0]] + (CN.index(s[1]) + 1 if len(s) > 1 else 0)
    if len(s) == 2 and s[0] == "四" and s[1] != "十":
        return 40 + CN.index(s[1]) + 1
    if s == "十":
        return 10
    if s.startswith("十"):
        return 10 + CN.index(s[1]) + 1
    if "十" in s:
        a, b = s.split("十")
        return (CN.index(a) + 1) * 10 + (CN.index(b) + 1 if b else 0)
    return CN.index(s) + 1

# Places where #4094 runs two chapters of the Chinese together without a
# marker: (book, chapter), and the words the next chapter starts with.
ANALECTS_SPLITS = {(3, 12): "王孫賈", (4, 8): "子曰、士志", (5, 24): "顏淵季路侍",
                   (7, 28): "子曰、仁遠乎哉", (8, 10): "子曰、如有周公", (12, 17): "李康子患盜",
                   (13, 10): "子曰、善人為邦"}

# Rare characters #4094 spells out in brackets.
ANALECTS_RARE = [(r"\(zao4[^)]*\)", "竈"), (r"\(du2[^)]*\)", "櫝"), (r"\(guo3[^)]*\)", "槨"),
                 (r"\(ji1、[^)]*\)", "跡"), (r"\(上析[^)]*\)", "晳"), (r"\(kuo4[^)]*\)", "鞹"),
                 (r"（上其下月,ji1）", "朞"), (r"\(tao2[^)]*\)", "鼗")]

# Typos in #4094's Chinese, checked against Gutenberg #23839 and the
# standard text. (#4094 also prints 李 for 季 throughout.)
ANALECTS_FIXES = [
    ("1.6", "凡愛眾", "汎愛眾"), ("2.9", "退兒", "退而"), ("2.16", "斯害也己", "斯害也已"),
    ("2.19", "哀公聞曰", "哀公問曰"), ("2.20", "敬忠以勤", "敬忠以勸"), ("2.20", "則勤", "則勸"),
    ("3.8", "何為也", "何謂也"), ("3.23", "繳如也", "皦如也"), ("5.9", "不可朽也", "不可杇也"),
    ("5.23", "乞醃焉、乞諸鄰", "乞醯焉、乞諸其鄰"), ("5.25", "共、蔽之", "共、敝之"),
    ("6.12", "焉耳乎", "焉爾乎"), ("8.4", "近信笑", "近信矣"), ("8.5", "實若處", "實若虛"),
    ("8.21", "溝恤", "溝洫"), ("9.2", "搏學", "博學"), ("9.3", "雖遠眾", "雖違眾"),
    ("9.25", "可奪師也", "可奪帥也"), ("10.1", "便便然", "便便言"), ("10.3", "檐如也", "襜如也"),
    ("11.18", "回也奇庶乎", "回也其庶乎"), ("11.21", "赤也感", "赤也惑"),
    ("11.25", "何傷乎、赤各", "何傷乎、亦各"), ("13.11", "可以媵殘", "可以勝殘"),
    ("14.19", "可以為矣", "可以為文矣"), ("15.5", "見期倚", "見其倚"),
    ("15.6", "邦有道如矢、邦有道如矢", "邦有道如矢、邦無道如矢"), ("17.5", "子曰、未召我者", "子曰、夫召我者"),
    ("17.17", "攷言", "巧言"), ("18.7", "四禮不勤", "四體不勤"),
    ("19.25", "道之期行、綏之期來", "道之斯行、綏之斯來"),
]

def roman_to_int(s):
    v = {"I": 1, "V": 5, "X": 10, "L": 50}
    return sum(-v[c] if i + 1 < len(s) and v[s[i + 1]] > v[c] else v[c] for i, c in enumerate(s))

def analects_source(body):
    """Chapter by chapter: {"ref": "1.1", "zh": ..., "legge": ...}, 499 in all."""
    body = body[body.index("學而第一"):]
    books = re.split(r"\n\S{2,4}第[一二三四五六七八九十]+\n", "\n" + body)[1:]
    cjk = re.compile(r"[一-鿿]")
    out = []
    for b, book in enumerate(books, 1):
        lines = book.split("\n")
        zh = "".join(l.strip() for l in lines if cjk.search(l) and not l.strip().startswith("BOOK"))
        en = "\n".join(l for l in lines if not cjk.search(l))
        parts = re.split(r"【(第?[一二三四五六七八九十廿卅]+)章】", zh)
        chinese = {}
        for k in range(1, len(parts), 2):
            n = cn_number(parts[k])
            text = re.sub(r"【[一二三四五六七八九十]+節】", "", parts[k + 1]).replace(" ", "")
            chinese[n] = chinese.get(n, "") + text
        for (bb, n), start in ANALECTS_SPLITS.items():
            if bb == b:
                i = chinese[n].index(start)
                chinese[n], chinese[n + 1] = chinese[n][:i], chinese[n][i:]
        # Legge's own chapter numbers have a few slips (two XVIIs in Book II),
        # so his chapters are counted in order instead.
        parts = re.split(r"CHAP(?:TER|\.)?\s*[IVXL]+\.?(?=\s)", en)[1:]
        assert len(parts) == len(chinese), f"Analects book {b}: {len(parts)} English, {len(chinese)} Chinese chapters"
        for n, english in enumerate(parts, 1):
            ref = f"{b}.{n}"
            text = chinese[n].replace("､", "、").replace("李", "季")
            for pat, ch in ANALECTS_RARE:
                text = re.sub(pat, ch, text)
            for r, wrong, right in ANALECTS_FIXES:
                if r == ref:
                    assert wrong in text, f"Analects {ref}: fix not found: {wrong}"
                    text = text.replace(wrong, right)
            english = re.sub(r"\s+", " ", english).strip()
            english = re.sub(r"^\d{1,2}\. ", "", english)                 # Legge numbers his paragraphs;
            english = re.sub(r"\s+\d{1,2}\. (?=\S)", "\n\n", english)      # keep the breaks, drop the numbers
            english = re.sub(r"(\w)- (\w)", r"\1-\2", english)          # "Tsze- lu", broken at a line end
            out.append({"ref": ref, "zh": text, "legge": english})
    return out

def sections_md(path):
    """A file of "## 1.1" headings, each followed by its text."""
    text = path.read_text(encoding="utf-8")
    found = re.findall(r"^## (\d+\.\d+)\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return {ref: body.strip() for ref, body in found}

def analects(cache):
    source = analects_source(fetch(4094, cache))
    claude = sections_md(ROOT / "sources" / "analects-claude.md")
    notes = sections_md(ROOT / "sources" / "analects-notes.md")
    refs = [c["ref"] for c in source]
    missing = [r for r in refs if r not in claude]
    extra = [r for r in claude if r not in refs] + [r for r in notes if r not in refs]
    assert not missing, f"Analects: no Claude translation for {missing[:10]}"
    assert not extra, f"Analects: translations or notes for chapters that don't exist: {extra[:10]}"
    passages = []
    for c in source:
        b, n = c["ref"].split(".")
        p = {"id": f"an-{b}-{n}", "ref": f"Analects {c['ref']}", "section": f"Book {b}",
             "text": claude[c["ref"]], "versions": {"legge": c["legge"], "zh": c["zh"]}}
        if c["ref"] in notes:
            p["note"] = notes[c["ref"]]
        assert p["text"] and c["legge"] and c["zh"], f"Analects {c['ref']}: a version is empty"
        passages.append(p)
    print(f"  Analects: {len(notes)} passages noted where the translations differ in meaning")
    return passages

ANALECTS_META = {
    "id": "analects", "tradition": "confucian", "title": "Analects", "author": "Confucius and his disciples",
    "translator": "Claude", "year": 2026, "translation": "Claude's translation from the Chinese",
    "source": "https://www.gutenberg.org/ebooks/4094",
    "license": "Chinese text and Legge's translation public domain in the USA (Project Gutenberg #4094); Claude's translation made for this app",
    "versions": [
        {"id": "claude", "name": "Claude", "label": "Claude's translation from the Chinese"},
        {"id": "legge", "name": "Legge", "label": "James Legge's translation (1861)", "translator": "James Legge",
         "year": 1861, "classic": True},
        {"id": "zh", "name": "中文", "label": "The original Chinese", "lang": "zh-Hant"},
    ],
}


# ---------------------------------------------------------------- Zen
#
# No public domain English translation exists for any of the three Zen
# texts, so each comes in two versions: Claude's translation (in
# sources/*-claude.md) and the original. The Chinese of the Gateless Gate
# and Faith in Mind comes from CBETA's digital Taishō canon; the Japanese
# of Dōgen's Genjōkōan was saved once from the SAT database into
# sources/genjokoan.txt. Notes on hard places are in sources/zen-notes.md.

CBETA = "https://raw.githubusercontent.com/cbeta-org/xml-p5/master/T/{vol}/{no}.xml"
TEI = "{http://www.tei-c.org/ns/1.0}"
CBNS = "{http://www.cbeta.org/ns/1.0}"

def fetch_cbeta(vol, no, cache):
    path = cache / f"{no}.xml"
    if not path.exists():
        print(f"  downloading CBETA {no}")
        with urllib.request.urlopen(CBETA.format(vol=vol, no=no)) as r:
            path.write_bytes(r.read())
    return path

def cbeta_divs(path):
    """The text's divisions: [(heading, [block, ...])]. A block is a
    paragraph, or a verse with one line per phrase. CBETA's notes and
    variant readings are left out, except notes the Taishō prints inline."""
    import xml.etree.ElementTree as ET
    def words(el):
        out = []
        def walk(e, top=False):
            skip = e.tag in (TEI + "rdg", CBNS + "mulu", TEI + "anchor") or \
                (e.tag == TEI + "note" and e.get("place") != "inline")
            if e.tag == TEI + "caesura":
                out.append("\0")         # a break between phrases of verse
            elif not skip:
                out.append(e.text or "")
                for c in e:
                    walk(c)
            if not top:
                out.append(e.tail or "")
        walk(el, top=True)
        return re.sub(r"\s", "", "".join(out)).strip("\0").replace("\0", "\n")
    body = ET.parse(path).getroot().find(f".//{TEI}body")
    divs = []
    for d in body.iter(CBNS + "div"):
        head = d.find(TEI + "head")
        blocks = []
        for c in d:
            if c.tag == TEI + "p":
                blocks.append(words(c))
            elif c.tag == TEI + "lg":
                blocks.append("\n".join(words(l) for l in c.findall(TEI + "l")))
        divs.append((words(head) if head is not None else "", blocks))
    return divs

def headed_md(path):
    """A file of "## key rest-of-heading" sections: {key: (heading, text)}."""
    text = path.read_text(encoding="utf-8")
    found = re.findall(r"^## (\S+)(?: ([^\n]*))?\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return {k: (h.strip(), body.strip()) for k, h, body in found}

def zen_notes():
    """{(text id, passage number): note}, from "## text-id number" sections."""
    text = (ROOT / "sources" / "zen-notes.md").read_text(encoding="utf-8")
    found = re.findall(r"^## (\S+) (\S+)\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    notes = {(t, n): body.strip() for t, n, body in found}
    assert len(notes) == len(found), "zen-notes.md: two notes for one passage"
    return notes

def attach_notes(passages, tid, notes, keys):
    """keys: {passage number as in the notes: passage}."""
    for (t, n), body in notes.items():
        if t == tid:
            assert n in keys, f"zen-notes.md: {tid} {n} is not a passage"
            keys[n]["note"] = body

def check_claude(tid, claude, wanted):
    missing = [k for k in wanted if k not in claude]
    extra = [k for k in claude if k not in wanted]
    assert not missing, f"{tid}: no Claude translation for {missing}"
    assert not extra, f"{tid}: translations for passages that don't exist: {extra}"

def gateless_gate(cache, notes):
    divs = cbeta_divs(fetch_cbeta("T48", "T48n2005", cache))
    # Two prefaces (the first is a dedication by others), the table of
    # contents, the 48 cases, then afterwords by others. Wumen's own
    # afterword is printed at the end of case 48.
    preface = divs[1][1]
    start = next(i for i, (h, _) in enumerate(divs) if h == "趙州狗子")
    cases = divs[start:start + 48]
    assert len(cases) == 48 and cases[-1][0] == "乾峯一路", "Gateless Gate: cases not found"
    after = [i for i, b in enumerate(cases[-1][1]) if b.startswith("從上佛祖")]
    assert len(after) == 1, "Gateless Gate: Wumen's afterword not found"
    cases[-1] = (cases[-1][0], cases[-1][1][:after[0]])
    afterword = divs[start + 47][1][after[0]:]
    originals = [("preface", "\n\n".join(preface))] + \
        [(str(n), f"{h}\n\n" + "\n\n".join(b).replace("頌曰：\n\n", "頌曰：\n")) for n, (h, b) in enumerate(cases, 1)] + \
        [("afterword", "\n\n".join(afterword))]
    claude = headed_md(ROOT / "sources" / "gateless-gate-claude.md")
    check_claude("Gateless Gate", claude, [k for k, _ in originals])
    passages, keys = [], {}
    for key, zh in originals:
        name, text = claude[key]
        if key.isdigit():
            n = int(key)
            p = {"id": f"gg-{n}", "ref": f"Gateless Gate, case {n}: {name}",
                 "section": f"Cases {(n - 1) // 12 * 12 + 1}–{(n - 1) // 12 * 12 + 12}"}
        else:
            p = {"id": f"gg-{key}", "ref": f"Gateless Gate, {name}", "section": name}
        p.update({"text": text, "versions": {"zh": zh}})
        assert text and zh, f"Gateless Gate {key}: a version is empty"
        passages.append(p)
        keys[key] = p
    attach_notes(passages, "gateless-gate", notes, keys)
    return passages

def faith_in_mind(cache, notes):
    divs = cbeta_divs(fetch_cbeta("T48", "T48n2010", cache))
    poem = "".join(re.sub(r"\s", "", b) for _, blocks in divs for b in blocks)
    # The Taishō prints the line 一念萬年 as a small note that repeats it
    # backwards; the usual text has it once.
    assert "一念萬年萬年一念" in poem, "Faith in Mind: fix not found"
    poem = poem.replace("一念萬年萬年一念", "一念萬年")
    couplets = re.findall(r"[^；。]+[；。]", poem)
    assert "".join(couplets) == poem and len(couplets) == 73, f"Faith in Mind: {len(couplets)} couplets"
    claude = headed_md(ROOT / "sources" / "faith-in-mind-claude.md")
    passages, keys, covered = [], {}, []
    for key, (head, text) in claude.items():
        rng, name = head.split(" ", 1)
        a, b = (int(x) for x in rng.split("-"))
        covered += list(range(a, b + 1))
        p = {"id": f"xxm-{key}", "ref": f"Faith in Mind {key}: {name}", "section": "Faith in Mind",
             "text": text, "versions": {"zh": "\n".join(couplets[a - 1:b])}}
        passages.append(p)
        keys[key] = p
    assert covered == list(range(1, 74)), "Faith in Mind: passages don't cover the poem in order"
    attach_notes(passages, "faith-in-mind", notes, keys)
    return passages

def genjokoan(notes):
    original = (ROOT / "sources" / "genjokoan.txt").read_text(encoding="utf-8").split("\n", 1)[1].strip()
    claude = headed_md(ROOT / "sources" / "genjokoan-claude.md")
    starts = [(key, *head.split(" ", 1)) for key, (head, _) in claude.items()]
    passages, keys = [], {}
    for i, (key, start, name) in enumerate(starts):
        a = original.index(start)
        b = original.index(starts[i + 1][1]) if i + 1 < len(starts) else len(original)
        assert a == (0 if i == 0 else passages[-1]["_end"]), f"Genjōkōan {key}: passages out of order"
        p = {"id": f"genjo-{key}", "ref": f"Genjōkōan {key}: {name}", "section": "Genjōkōan",
             "text": claude[key][1], "versions": {"ja": original[a:b]}, "_end": b}
        passages.append(p)
        keys[key] = p
    assert passages[-1]["_end"] == len(original), "Genjōkōan: passages don't cover the text"
    for p in passages:
        del p["_end"]
    attach_notes(passages, "genjokoan", notes, keys)
    return passages

ZEN_NOTE_LABEL = "About this translation"
ZEN_META = [
    {"id": "gateless-gate", "tradition": "zen", "title": "The Gateless Gate (Wumenguan)",
     "author": "Wumen Huikai (Japanese: Mumon Ekai)", "translator": "Claude", "year": 2026,
     "translation": "Claude's translation from the Chinese", "noteLabel": ZEN_NOTE_LABEL,
     "about": "Names are given in their Chinese form. Many English Zen books use the Japanese readings: "
              "Wumen is Mumon, Zhaozhou is Jōshū, Nanquan is Nansen, Yunmen is Unmon, Baizhang is Hyakujō, "
              "Mazu is Baso, Dongshan is Tōzan, Deshan is Tokusan, Huineng (the Sixth Ancestor) is Enō, "
              "Bodhidharma is Daruma. The Gateless Gate is the Mumonkan.",
     "source": "https://cbetaonline.dila.edu.tw/T2005",
     "license": "Chinese text: Taishō canon T48 no. 2005 (1928), public domain, digitized by CBETA (free for non-commercial use); Claude's translation made for this app",
     "versions": [
         {"id": "claude", "name": "Claude", "label": "Claude's translation from the Chinese"},
         {"id": "zh", "name": "中文", "label": "the original Chinese", "lang": "zh-Hant"},
     ]},
    {"id": "faith-in-mind", "tradition": "zen", "title": "Faith in Mind (Xinxinming)",
     "author": "attributed to Sengcan, the Third Ancestor", "translator": "Claude", "year": 2026,
     "translation": "Claude's translation from the Chinese", "noteLabel": ZEN_NOTE_LABEL,
     "source": "https://cbetaonline.dila.edu.tw/T2010",
     "license": "Chinese text: Taishō canon T48 no. 2010 (1928), public domain, digitized by CBETA (free for non-commercial use); Claude's translation made for this app",
     "versions": [
         {"id": "claude", "name": "Claude", "label": "Claude's translation from the Chinese"},
         {"id": "zh", "name": "中文", "label": "the original Chinese", "lang": "zh-Hant"},
     ]},
    {"id": "genjokoan", "tradition": "zen", "title": "Genjōkōan (from the Shōbōgenzō)",
     "author": "Dōgen", "translator": "Claude", "year": 2026,
     "translation": "Claude's translation from the Japanese", "noteLabel": ZEN_NOTE_LABEL,
     "source": "https://21dzk.l.u-tokyo.ac.jp/SAT2018/T2582.html",
     "license": "Japanese text: Dōgen (1233), Taishō canon T82 no. 2582, public domain, read on the SAT database; Claude's translation made for this app",
     "versions": [
         {"id": "claude", "name": "Claude", "label": "Claude's translation from the Japanese"},
         {"id": "ja", "name": "日本語", "label": "the original Japanese", "lang": "ja"},
     ]},
]

TRADITIONS = [
    {"id": "stoic", "name": "Stoic"},
    {"id": "theravada", "name": "Theravada Buddhist"},
    {"id": "ignatian", "name": "Ignatian"},
    {"id": "taoist", "name": "Taoist"},
    {"id": "hindu", "name": "Hindu"},
    {"id": "confucian", "name": "Confucian"},
    {"id": "psalms", "name": "Psalms"},
    {"id": "hebrew-wisdom", "name": "Hebrew wisdom"},
    {"id": "zen", "name": "Zen"},
]

TEXTS = [
    # id, tradition, title, author, translator, year, gutenberg number, parser
    ("meditations", "stoic", "Meditations", "Marcus Aurelius", "George Long", 1862, 15877, meditations),
    ("discourses", "stoic", "Discourses (selection)", "Epictetus", "George Long", 1877, 10661, None),
    ("enchiridion", "stoic", "Enchiridion", "Epictetus", "George Long", 1877, 10661, None),
    ("dhammapada", "theravada", "Dhammapada", "", "F. Max Müller", 1881, 2017, dhammapada),
    ("autobiography", "ignatian", "Autobiography", "Ignatius of Loyola", "J. F. X. O'Conor, SJ", 1900, 24534, autobiography),
    ("imitation", "ignatian", "The Imitation of Christ", "Thomas à Kempis", "William Benham", 1874, 1653, imitation),
    ("tao-te-ching", "taoist", "Tao Te Ching", "Laozi", "James Legge", 1891, 216, tao_te_ching),
    ("chuang-tzu", "taoist", "Chuang Tzu", "Zhuangzi", "Herbert A. Giles", 1889, 59709, chuang_tzu),
    ("gita", "hindu", "Bhagavad Gita (The Song Celestial)", "", "Edwin Arnold", 1885, 2388, gita),
    ("upanishads", "hindu", "The Upanishads (Isa, Katha, Kena)", "", "Swami Paramananda", 1919, 3283, upanishads),
    ("psalms", "psalms", "Psalms (King James Version)", "", "King James translators", 1611, 8019, psalms),
    ("job", "hebrew-wisdom", "Job (King James Version)", "", "King James translators", 1611, 8018, job),
    ("proverbs", "hebrew-wisdom", "Proverbs (King James Version)", "", "King James translators", 1611, 8020, proverbs),
    ("ecclesiastes", "hebrew-wisdom", "Ecclesiastes (King James Version)", "", "King James translators", 1611, 8021, ecclesiastes),
    ("avot", "hebrew-wisdom", "Pirke Avot (Sayings of the Fathers)", "", "Joseph I. Gorfinkle", 1913, 8547, avot),
]

PENDING = []   # texts still to come appear in the library as "coming soon"


def verify(passages, body, tid, gap=150):
    """Check that every passage is the translator's own words, in order.

    First try an exact match against the cleaned source. Where a passage
    was joined across a translator's note (Giles does this mid-sentence),
    fall back to checking that every word appears in order, allowing only
    short gaps where the note was left out."""
    words = lambda t: re.findall(r"\w[\w’']*", t.lower())
    norm = lambda t: re.sub(r"\s+", " ", t).strip()
    cleaned = clean(body)
    source = norm(cleaned)
    src_words = words(cleaned)
    index = {}
    for i, w in enumerate(src_words):
        index.setdefault(w, []).append(i)

    def in_order(text):
        ws = words(clean(text))
        if not ws:
            return True
        for start in index.get(ws[0], []):
            pos, ok = start, True
            for w in ws[1:]:
                nxt = next((j for j in index.get(w, []) if pos < j <= pos + gap), None)
                if nxt is None:
                    ok = False
                    break
                pos = nxt
            if ok:
                return True
        return False

    bad = []
    for p in passages:
        lines = [l for l in p["text"].split("\n") if l.strip()]
        if all(norm(clean(l)) in source for l in lines):
            continue
        if not in_order(p["text"]):
            bad.append(p["id"])
    if bad:
        print(f"  WARNING {tid}: {len(bad)} passages not found in the source: {bad[:5]}")
    return not bad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=str(ROOT / ".cache"))
    args = ap.parse_args()
    cache = Path(args.cache)
    cache.mkdir(parents=True, exist_ok=True)
    outdir = ROOT / "data" / "texts"
    outdir.mkdir(parents=True, exist_ok=True)

    catalog = {"traditions": TRADITIONS, "texts": [], "pending": PENDING}
    epi = None
    for tid, trad, title, author, translator, year, pg, parser in TEXTS:
        body = fetch(pg, cache)
        if tid in ("discourses", "enchiridion"):
            epi = epi or epictetus(body)
            passages = epi[0] if tid == "discourses" else epi[1]
        else:
            passages = parser(body)
        ids = [p["id"] for p in passages]
        assert len(ids) == len(set(ids)), f"duplicate passage ids in {tid}"
        assert all(p["text"] for p in passages), f"empty passage in {tid}"
        verify(passages, body, tid)
        source = f"https://www.gutenberg.org/ebooks/{pg}"
        meta = {"id": tid, "tradition": trad, "title": title, "author": author,
                "translator": translator, "year": year, "source": source,
                "license": "Public domain in the USA (Project Gutenberg)",
                "passages": len(passages)}
        catalog["texts"].append(meta)
        (outdir / f"{tid}.json").write_text(
            json.dumps({**meta, "passages": passages}, ensure_ascii=False, indent=1) + "\n",
            encoding="utf-8")
        print(f"{tid:16} {len(passages):5} passages")
    sacred = json.loads((ROOT / "sources" / "sacred-texts.json").read_text(encoding="utf-8"))
    for tid, trad, title, author, translator, year, book, parser in SACRED:
        chapters = sacred[book]
        passages = parser(chapters)
        ids = [p["id"] for p in passages]
        assert len(ids) == len(set(ids)), f"duplicate passage ids in {tid}"
        assert all(p["text"] for p in passages), f"empty passage in {tid}"
        verify(passages, sacred_body(chapters), tid, gap=1500)   # long footnotes sit mid-sentence
        meta = {"id": tid, "tradition": trad, "title": title, "author": author,
                "translator": translator, "year": year,
                "source": f"https://sacred-texts.com/book/{book}",
                "license": "Public domain in the USA (sacred-texts.com)",
                "passages": len(passages)}
        catalog["texts"].append(meta)
        (outdir / f"{tid}.json").write_text(
            json.dumps({**meta, "passages": passages}, ensure_ascii=False, indent=1) + "\n",
            encoding="utf-8")
        print(f"{tid:16} {len(passages):5} passages")
    scan = (ROOT / "sources" / "dialogues-2.txt").read_text(encoding="utf-8")
    passages = dialogues_2(scan)
    ids = [p["id"] for p in passages]
    assert len(ids) == len(set(ids)), "duplicate passage ids in dialogues-2"
    verify(passages, tidy(scan) + "\n\n" + tidy(dialogues_2_body(scan)), "dialogues-2", gap=1500)
    meta = {"id": "dialogues-2", "tradition": "theravada", "title": "Dialogues of the Buddha, Part II",
            "author": "", "translator": "T. W. and C. A. F. Rhys Davids", "year": 1910,
            "source": "https://archive.org/details/dialoguesofbuddh02davi",
            "license": "Public domain in the USA (published 1910; scan at archive.org)",
            "passages": len(passages)}
    catalog["texts"].append(meta)
    (outdir / "dialogues-2.json").write_text(
        json.dumps({**meta, "passages": passages}, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8")
    print(f"{'dialogues-2':16} {len(passages):5} passages")
    passages = analects(cache)
    meta = {**ANALECTS_META, "passages": len(passages)}
    catalog["texts"].append(meta)
    (outdir / "analects.json").write_text(
        json.dumps({**meta, "passages": passages}, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8")
    print(f"{'analects':16} {len(passages):5} passages")
    notes = zen_notes()
    for meta, passages in zip(ZEN_META, [gateless_gate(cache, notes), faith_in_mind(cache, notes), genjokoan(notes)]):
        ids = [p["id"] for p in passages]
        assert len(ids) == len(set(ids)), f"duplicate passage ids in {meta['id']}"
        meta = {**meta, "passages": len(passages)}
        catalog["texts"].append(meta)
        (outdir / f"{meta['id']}.json").write_text(
            json.dumps({**meta, "passages": passages}, ensure_ascii=False, indent=1) + "\n",
            encoding="utf-8")
        print(f"{meta['id']:16} {len(passages):5} passages")
    catalog["texts"].sort(key=lambda t: [x["id"] for x in TRADITIONS].index(t["tradition"]))
    # data/daily.json lists the passages marked as able to stand alone as a
    # daily reading. It was made once by reading every passage, so warn if
    # a rebuild has renamed or removed any of them.
    daily_path = ROOT / "data" / "daily.json"
    if daily_path.exists():
        daily = json.loads(daily_path.read_text(encoding="utf-8"))
        for tid, ids in daily.items():
            have = {p["id"] for p in json.loads((outdir / f"{tid}.json").read_text(encoding="utf-8"))["passages"]}
            lost = [i for i in ids if i not in have]
            if lost:
                print(f"  WARNING daily.json: {len(lost)} marked passages no longer in {tid}: {lost[:5]}")
        unmarked = [t["id"] for t in catalog["texts"] if not daily.get(t["id"])]
        if unmarked:
            print(f"  NOTE daily.json has no marks for {unmarked}; the daily pick uses all their passages")
    (ROOT / "data" / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
