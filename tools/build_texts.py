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
import argparse, json, re, sys, urllib.request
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


def psalms(body):
    out = []
    for para in paragraphs(body.split("\n")):
        m = re.match(r"19:(\d{3}):(\d{3}) ", para[0])
        if not m:
            continue
        p, v = int(m.group(1)), int(m.group(2))
        para[0] = para[0][m.end():]
        text = clean(" ".join(l.strip() for l in para))
        out.append({"id": f"ps-{p}-{v}", "ref": f"Psalm {p}:{v}",
                    "section": f"Psalm {p}", "text": text})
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

# ---------------------------------------------------------------- catalog

TRADITIONS = [
    {"id": "stoic", "name": "Stoic"},
    {"id": "theravada", "name": "Theravada Buddhist"},
    {"id": "ignatian", "name": "Ignatian"},
    {"id": "taoist", "name": "Taoist"},
    {"id": "hindu", "name": "Hindu"},
    {"id": "psalms", "name": "Psalms"},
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
]

PENDING = [
    {"id": "sutta-nipata", "tradition": "theravada", "title": "Sutta Nipata",
     "translator": "V. Fausbøll", "year": 1881, "source": "https://sacred-texts.com/bud/sbe10/index.htm"},
    {"id": "buddhist-suttas", "tradition": "theravada", "title": "Buddhist Suttas",
     "translator": "T. W. Rhys Davids", "year": 1881, "source": "https://sacred-texts.com/bud/sbe11/index.htm"},
    {"id": "dialogues-1", "tradition": "theravada", "title": "Dialogues of the Buddha, Part I",
     "translator": "T. W. Rhys Davids", "year": 1899,
     "source": "https://www.sacred-texts.com/bud/dob/index.htm"},
    {"id": "dialogues-2", "tradition": "theravada", "title": "Dialogues of the Buddha, Part II",
     "translator": "T. W. and C. A. F. Rhys Davids", "year": 1910,
     "source": ""},  # includes the Maha-Satipatthana; source to be confirmed
    {"id": "spiritual-exercises", "tradition": "ignatian", "title": "Spiritual Exercises",
     "author": "Ignatius of Loyola", "translator": "Elder Mullan, SJ", "year": 1914,
     "source": "https://www.sacred-texts.com/chr/seil/"},
]


def verify(passages, body, tid):
    """Check that every passage is the translator's own words, in order.

    First try an exact match against the cleaned source. Where a passage
    was joined across a translator's note (Giles does this mid-sentence),
    fall back to checking that every word appears in order, allowing only
    short gaps where the note was left out."""
    words = lambda t: re.findall(r"[\w’']+", t.lower())
    norm = lambda t: re.sub(r"\s+", " ", t).strip()
    cleaned = clean(body)
    source = norm(cleaned)
    src_words = words(cleaned)
    index = {}
    for i, w in enumerate(src_words):
        index.setdefault(w, []).append(i)

    def in_order(text):
        ws = words(text)
        if not ws:
            return True
        for start in index.get(ws[0], []):
            pos, ok = start, True
            for w in ws[1:]:
                nxt = next((j for j in index.get(w, []) if pos < j <= pos + 150), None)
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
        if all(norm(l) in source for l in lines):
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
    (ROOT / "data" / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
