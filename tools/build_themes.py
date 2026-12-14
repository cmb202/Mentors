#!/usr/bin/env python3
"""Sort the daily passages into themes, for theme-matched daily pairs.

Each day the app offers the mentor a pool of candidate passages to pair.
When the pool is purely random, two passages that genuinely speak to each
other are a matter of luck, and the luck gets worse as more traditions are
added. So the app first picks a theme for the day, then draws most of the
pool from passages on that theme, in every one of the person's traditions.

This script reads every passage marked in data/daily.json (as the reading
the app would show, including the short passages that follow it) and gives
it up to three themes, by looking for the words each theme is written in.
The word lists include the older forms the translations use (thee, wrath,
lusts, vexation). It is a rough sort, not a judgment of meaning: the mentor
still reads the candidates and chooses the pair. Writes data/themes.json:

  { "themes": [ { "id", "label", "passages": { textId: [passageId, ...] } } ] }

Usage:  python3 tools/build_themes.py          (prints counts per theme)
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

MIN_LENGTH = 280   # same as js/readings.js
MAX_PASSAGES = 8
MAX_THEMES = 3     # per passage

# id, label shown to the mentor, and the words (regular expressions,
# matched as whole words, case ignored) that suggest the theme.
THEMES = [
    ("death", "Death and impermanence", [
        r"death", r"deaths", r"die", r"dies", r"died", r"dying", r"dead", r"mortal\w*", r"perish\w*",
        r"grave", r"tomb", r"impermanen\w*", r"transient", r"transitory", r"fleeting",
        r"decay\w*", r"pass(es|eth)? away", r"short[- ]lived", r"corpse", r"dissolution", r"old age"]),
    ("suffering", "Suffering and affliction", [
        r"suffer\w*", r"sorrow\w*", r"pain\w*", r"afflict\w*", r"grief", r"griev\w*",
        r"misery", r"miserable", r"distress\w*", r"anguish", r"tears", r"weep\w*",
        r"lament\w*", r"woe", r"vexation", r"wretched\w*", r"disquieted", r"cast down"]),
    ("desire", "Desire and craving", [
        r"desir\w*", r"crav\w*", r"lusts?", r"lustful", r"thirst", r"passions?", r"greed\w*", r"covet\w*",
        r"attach\w*", r"pleasures?", r"appetites?", r"sensual\w*", r"longing", r"cling\w*", r"grasp\w*"]),
    ("anger", "Anger and forgiveness", [
        r"anger", r"angry", r"wrath", r"rage", r"hatred", r"hate\w*", r"resent\w*", r"revenge",
        r"injur\w*", r"forgiv\w*", r"offen[cs]e\w*", r"quarrel\w*",
        r"insult\w*", r"provok\w*", r"irritat\w*", r"vexed", r"enmity"]),
    ("control", "What is in our power", [
        r"(not )?in our power", r"externals?", r"opinions?", r"judgements?", r"judgments?",
        r"fortune", r"fate", r"assent", r"ruling faculty", r"things (which are )?not (in )?our own",
        r"depend(s)? on (us|ourselves|me)", r"disturb\w*"]),
    ("self", "The self and the soul", [
        r"self", r"selves", r"atman", r"ego", r"who am i", r"the knower",
        r"inner man", r"imperishable", r"unborn", r"the seer", r"not-self", r"no self", r"my soul", r"the soul"]),
    ("stillness", "Stillness and peace", [
        r"stillness", r"be still", r"keep still", r"at rest", r"quiet\w*", r"silen\w*", r"peace\w*", r"calm\w*",
        r"tranquil\w*", r"serene", r"serenity", r"solitude", r"retreat", r"meditat\w*",
        r"repose", r"untroubled", r"unperturbed", r"undisturbed", r"composure"]),
    ("action", "Duty and right action", [
        r"dut(y|ies)", r"labou?r\w*", r"deeds?", r"tasks?", r"diligen\w*",
        r"fruits? of (action|work|works)", r"karma", r"works? of", r"to act", r"right action", r"action"]),
    ("humility", "Humility and pride", [
        r"humble", r"humility", r"lowly", r"meek\w*", r"pride", r"proud", r"vain", r"vanity",
        r"vainglory", r"boast\w*", r"praise of men", r"fame", r"reputation", r"applause",
        r"esteem\w*", r"conceit\w*", r"haughty", r"arrogan\w*", r"self-?love"]),
    ("trust", "Trust and surrender", [
        r"trust\w*", r"refuge", r"surrender\w*", r"rely", r"relie[sd]", r"shepherd", r"fortress",
        r"my rock", r"shield", r"providence", r"resign\w*", r"commit thy way",
        r"wait(ed|eth)? (up)?on", r"hope\w*", r"faith\w*", r"abandon\w*", r"let go"]),
    ("joy", "Joy, praise and gratitude", [
        r"joy\w*", r"rejoic\w*", r"glad\w*", r"thank\w*", r"grateful", r"gratitude", r"praise\w*",
        r"delight\w*", r"cheerful\w*", r"contentment", r"contented", r"happ(y|iness)"]),
    ("love", "Love and compassion", [
        r"love\w*", r"loving-?kindness", r"kindness", r"kindly", r"compassion\w*", r"neighbou?rs?",
        r"benevolen\w*", r"good-?will", r"charity", r"gentle\w*", r"tender\w*", r"pity", r"fellow-?men"]),
    ("wisdom", "Wisdom and folly", [
        r"wis(e|dom)", r"wiser", r"fool\w*", r"ignoran\w*", r"insight", r"sages?", r"understanding"]),
    ("yielding", "Softness, yielding and simplicity", [
        r"yield\w*", r"soft\w*", r"water", r"empt(y|iness)", r"simpl\w*",
        r"uncarved", r"without action", r"non-?action", r"does nothing", r"(no|not) striv\w*",
        r"contend\w*", r"effortless", r"spontane\w*", r"valley", r"infant", r"weakness"]),
    ("nature", "Nature and the whole", [
        r"nature", r"universe", r"the whole", r"heaven and earth", r"cosmos",
        r"brahman", r"creation", r"seasons?", r"all that (is|exists)", r"the all"]),
    ("speech", "Speech and silence", [
        r"speech", r"speak\w*", r"tongue\w*", r"lips", r"lies", r"lying", r"slander\w*",
        r"gossip", r"babbl\w*", r"chatter\w*", r"idle words", r"harsh words", r"falsehood"]),
    ("attention", "Attention and the mind", [
        r"thoughts?", r"attent\w*", r"mindful\w*", r"heed\w*", r"watchful\w*", r"vigilan\w*",
        r"awake\w*", r"examin\w*", r"recollect\w*", r"aware\w*", r"the mind", r"thy mind", r"your mind", r"his mind"]),
    ("discernment", "Discernment and choosing", [
        r"choos\w*", r"chose", r"decid\w*", r"decision", r"discern\w*", r"consolation",
        r"desolation", r"election", r"counsel\w*", r"lead me", r"teach me", r"good spirit", r"evil spirit"]),
    ("fear", "Fear and courage", [
        r"fear\w*", r"afraid", r"dread\w*", r"terror\w*", r"terrif\w*", r"courage\w*", r"brave\w*",
        r"anxi\w*", r"worr\w*", r"trembl\w*", r"dismay\w*", r"steadfast\w*"]),
    ("present", "The present day", [
        r"today", r"to-day", r"this day", r"the present", r"present moment", r"now", r"moment\w*",
        r"tomorrow", r"to-morrow", r"daily", r"every day", r"each day", r"while (yet )?there is time"]),
]

COMPILED = [(tid, label, re.compile(r"\b(?:" + "|".join(words) + r")\b", re.I)) for tid, label, words in THEMES]


def reading_text(passages, i):
    first = passages[i]
    items, length = [first], len(first["text"])
    j = i + 1
    while j < len(passages) and length < MIN_LENGTH and len(items) < MAX_PASSAGES:
        p = passages[j]
        if p.get("section") != first.get("section"):
            break
        items.append(p)
        length += len(p["text"])
        j += 1
    return " ".join(p["text"] for p in items)


def themes_for(text):
    """Up to MAX_THEMES theme ids, strongest first. A theme needs two hits,
    or one hit in a short passage, so a passing word doesn't count."""
    words = max(1, len(text.split()))
    scored = []
    for tid, _, rx in COMPILED:
        hits = len(rx.findall(text))
        if hits >= 2 or (hits == 1 and words < 60):
            scored.append((hits / words ** 0.5, tid))
    scored.sort(reverse=True)
    return [tid for _, tid in scored[:MAX_THEMES]]


def main():
    daily = json.loads((ROOT / "data/daily.json").read_text())
    out = {tid: {} for tid, _, _ in THEMES}
    untagged = 0
    for text_id, ids in daily.items():
        t = json.loads((ROOT / f"data/texts/{text_id}.json").read_text())
        index = {p["id"]: n for n, p in enumerate(t["passages"])}
        for pid in ids:
            if pid not in index:
                continue
            tags = themes_for(reading_text(t["passages"], index[pid]))
            if not tags:
                untagged += 1
            for tid in tags:
                out[tid].setdefault(text_id, []).append(pid)

    catalog = json.loads((ROOT / "data/catalog.json").read_text())
    trad_of = {t["id"]: t["tradition"] for t in catalog["texts"]}
    result = {"themes": [{"id": tid, "label": label, "passages": out[tid]} for tid, label, _ in THEMES]}
    (ROOT / "data/themes.json").write_text(json.dumps(result, indent=1) + "\n")

    trads = [t["id"] for t in catalog["traditions"]]
    print("theme".ljust(14) + "".join(x[:8].rjust(9) for x in trads))
    for theme in result["themes"]:
        counts = {x: 0 for x in trads}
        for text_id, ids in theme["passages"].items():
            counts[trad_of[text_id]] += len(ids)
        print(theme["id"].ljust(14) + "".join(str(counts[x]).rjust(9) for x in trads))
    print(f"{untagged} daily passages had no theme (they still appear at random).")


if __name__ == "__main__":
    main()
