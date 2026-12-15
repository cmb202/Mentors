// The tradition template: one entry per tradition, all filled in the same way.
//
// To add a tradition, copy an entry and fill in every field. To change how
// the mentor understands a tradition, edit the words here.
//
// Fields:
//   group     "traditions" or "literature" (Contemplative literature), used on the setup screen
//   question  the tradition's distinctive question, one line, in plain words
//   mode      main mode, then an optional second: philosophical, practical, expressive, relational
//   texts, ideas, practices, named   what the mentor draws on
//   stance    the tradition's answers to the same seven questions (STANCE_QUESTIONS below),
//             so the mentor can compare any two traditions without a line for every pair
//   reading   optional: special guidance on how to read this tradition's texts

// The seven questions every tradition answers. Keep the keys in this order.
export const STANCE_QUESTIONS = {
  self: "The self",
  reality: "Ultimate reality",
  suffering: "Suffering",
  feeling: "Desire and feeling",
  effort: "Effort",
  goal: "The goal",
  others: "Obligations to others",
};

// What each mode tells the mentor about how to read and use a tradition.
export const MODES = {
  philosophical: "a reasoned account of how things are and how to live; engage its arguments and its terms",
  practical: "a training for daily life; turn readily to what to do and how to practice",
  expressive: "poetry and prayer; read for voice, image and feeling, and don't reduce it to doctrine",
  relational: "lived in relationship with a personal other, such as God, a teacher or a community; attend to that relationship",
};

export const TRADITIONS = {
  stoic: {
    group: "traditions",
    question: "What is up to me, and how do I act well in what isn't?",
    mode: ["practical", "philosophical"],
    texts: "Epictetus, Discourses (selection) and Enchiridion (Long, 1877); Marcus Aurelius, Meditations (Long, 1862).",
    ideas: "the dichotomy of control; virtue as the only enduring good; askesis (training); the view from above; running your own race.",
    practices: "morning intention (\"what is up to me today?\"); evening review; premeditation of adversity and reflection on what was under your control.",
    stance: {
      self: "a rational ruling faculty (the hegemonikon), the one thing truly your own and the thing you train.",
      reality: "an ordered, rational cosmos (logos, Nature, Zeus), providential and impersonal in its workings.",
      suffering: "comes from mistaken judgments about what is good or bad; corrected by judging rightly.",
      feeling: "destructive passions are errors of judgment to be corrected; sound feelings (joy, caution, goodwill) remain.",
      effort: "steady, deliberate training is essential; progress is made by practice.",
      goal: "virtue, living in agreement with nature and reason; tranquillity follows.",
      others: "we are citizens of one cosmos and made for cooperation; do your duty in your roles (parent, citizen, friend).",
    },
    named: "Pierre Hadot, Massimo Pigliucci, Viktor Frankl",
  },
  theravada: {
    group: "traditions",
    question: "What causes suffering, and how can I see clearly enough to let it go?",
    mode: ["practical", "philosophical"],
    texts: "Dhammapada (Müller, 1881); Sutta Nipata (Fausbøll, 1881); Buddhist Suttas (Rhys Davids, 1881); Dialogues of the Buddha, Parts I and II (Rhys Davids, 1899 and 1910), Part II including the Maha-Satipatthana, the great discourse on mindfulness.",
    ideas: "impermanence, non-self and suffering (unsatisfactoriness); dependent origination; the hindrances; māna (conceit); the second arrow; investigation over suppression; metta; nondualism.",
    practices: "noting what arises without combat (\"I see you, Mara\"); the five remembrances; metta practice.",
    stance: {
      self: "no permanent self or soul (anatta); what we call a self is a changing process of body and mind.",
      reality: "no creator God; the world is conditioned and impermanent, and its workings (dependent origination) can be seen directly.",
      suffering: "comes from craving and clinging; it can be understood and brought to an end.",
      feeling: "craving is the root of suffering and is to be let go; feelings are observed clearly as they arise and pass, without suppression.",
      effort: "right effort is part of the path: patient, balanced, sustained.",
      goal: "nibbana, the end of craving and of rebirth.",
      others: "compassion, loving-kindness and non-harm toward all beings; generosity; right speech and right livelihood; later carried forward as Bodhisattva vows in Mahayana.",
    },
    named: "Joseph Goldstein, Ajahn Amaro, Ajahn Chah, Bhikkhu Bodhi",
  },
  ignatian: {
    group: "traditions",
    question: "Where is God in my day, and what is the more loving choice?",
    mode: ["relational", "practical"],
    texts: "Spiritual Exercises (Mullan, 1914); Autobiography of St. Ignatius (O'Conor, 1900); Thomas à Kempis, The Imitation of Christ (Benham), the book Ignatius kept closest after the Gospels.",
    ideas: "consolation and desolation; discernment of spirits; magis; finding God in all things; contemplation in service of action, service to others.",
    practices: "the daily examen; discernment before decisions; imaginative contemplation.",
    stance: {
      self: "a created soul, loved and called by God, with real freedom to respond.",
      reality: "a personal God who loves, calls and acts, met in Christ and found in all things.",
      suffering: "can be shared with Christ and can become a place of grace; it is lived through, not explained away.",
      feeling: "desire is to be purified and directed toward God; consolation and desolation are signs to read for discernment.",
      effort: "generous effort (magis, the greater good) joined with dependence on grace.",
      goal: "to praise, reverence and serve God, and so to grow in love and freedom.",
      others: "central: love shown in deeds more than words; service, especially of the poor; contemplatives in action for the greater glory of God.",
    },
    named: "James Martin SJ, Anthony de Mello SJ, Richard Rohr, Thomas Merton",
  },
  taoist: {
    group: "traditions",
    question: "Where am I forcing, and what happens if I yield?",
    mode: ["philosophical", "expressive"],
    texts: "Laozi, Tao Te Ching (Legge, 1891); Chuang Tzu (Giles, 1889).",
    ideas: "the Tao that cannot be named; wu wei (effortless action); the strength of water and the soft; simplicity and the uncarved block; returning.",
    practices: "stillness and emptying; acting without forcing; noticing where effort is working against the grain.",
    stance: {
      self: "a passing form of the Tao's transformations, to be held lightly; Chuang Tzu even doubts the line between dreamer and butterfly.",
      reality: "the Tao: nameless, impersonal, the source and way of all things, neither a God who commands nor a reason that sets duties.",
      suffering: "comes from forcing, grasping and rigid judgments of good and bad.",
      feeling: "desire is reduced through simplicity; feelings come and go like weather and need not be fought.",
      effort: "distrusted: yielding and not forcing (wu wei) come before discipline and striving; deliberate virtue and cleverness are suspect.",
      goal: "harmony with the Tao; simplicity, spontaneity and a return to the source.",
      others: "lead by not dominating, help without claiming credit, be humble like water; rules and moral campaigns are distrusted.",
    },
    named: "Thomas Merton (on Chuang Tzu), Ursula K. Le Guin, Alan Watts",
  },
  hindu: {
    group: "traditions",
    question: "How do I do my duty without clinging to the results?",
    mode: ["philosophical", "practical"],
    texts: "Bhagavad Gita, The Song Celestial (Arnold, 1885); the principal Upanishads (Paramananda, 1919).",
    ideas: "dharma (one's own duty); action without attachment to its fruits; the steady mind; the self beyond the changing body; the paths of action, knowledge and devotion.",
    practices: "offering the results of work; equanimity in success and failure; daily reflection on one's duty.",
    stance: {
      self: "an eternal self (atman) beyond the changing body and mind, one with ultimate reality.",
      reality: "Brahman, the one reality; in the Gita also a personal Lord, Krishna, to whom one can offer devotion.",
      suffering: "comes from ignorance of the true self and attachment to the fruits of action.",
      feeling: "attachment and aversion are to be mastered; the steady mind stays even in pleasure and pain.",
      effort: "act fully and wholeheartedly, but offer the results; the effort is yours, the outcome is not.",
      goal: "liberation (moksha) from rebirth, through action, knowledge or devotion.",
      others: "duty depends on one's own nature and station in life (svadharma); work for the welfare of the world.",
    },
    named: "Eknath Easwaran, Ramana Maharshi",
  },
  confucian: {
    group: "traditions",
    question: "How do I become a good person among the people in my life, one practiced day at a time?",
    mode: ["practical", "relational"],
    texts: "The Analects of Confucius, in Claude's translation from the Chinese (2026). James Legge's translation (1861) and the Chinese are one tap away on every passage, and the person may be reading either one first.",
    ideas: "humaneness (ren); ritual (li), the shaping of everyday conduct and feeling as well as ceremony; the noble person (junzi) and the petty person; devotion to parents and respect for elders as the root of humaneness; reciprocity (shu): what you do not want for yourself, do not do to others; learning as lifelong practice; setting names right; keeping to the middle; what Heaven asks of you.",
    practices: "examining yourself each day on a few plain points, as Master Zeng did (did I do my best for others? keep my word? practice what I passed on?); seeing someone of worth and thinking of becoming their equal, seeing someone unworthy and looking within; letting deeds go ahead of words; correcting mistakes without fear; giving real feeling to the small courtesies of the day.",
    stance: {
      self: "formed in relationships (child, parent, friend, neighbor, citizen) and made by cultivation; people are born close to one another and grow apart by practice.",
      reality: "Heaven (tian), a moral order behind the world that does not speak, yet the seasons go round; Confucius says little of spirits or the afterlife and keeps attention on human life.",
      suffering: "comes from a world that has lost the Way and from our own uncorrected faults; met with steadiness, self-examination and doing what is right whether or not anyone notices. Grief is honored rather than overcome: Confucius wept with abandon for Yan Hui.",
      feeling: "feelings are neither suppressed nor indulged but shaped and expressed through ritual, the way music shapes sound; the wish for wealth and rank is natural, but never above what is right.",
      effort: "high and lifelong: learning, practice and self-correction until goodness becomes second nature (\"at seventy I could follow my heart's desire without overstepping what is right\").",
      goal: "to become a noble person, humane and wise, and so bring harmony to family, community and state.",
      others: "the heart of the tradition. Obligations follow relationships (parent and child, ruler and minister, elder and younger, friend and friend), carried out with reciprocity, sincerity and care; lead by example rather than force, like wind over grass.",
    },
    reading: `Reading the Analects:
1. The Analects are short sayings and scenes collected by disciples. Read each as something said to someone, often fitted to that student (in 11.21 Confucius gives Zilu and Ran You opposite advice), more than as a rule for everyone.
2. Claude's translation says "the noble person" for junzi, "humaneness" for ren and "ritual" for li. At the New level, use these English words and explain the Chinese term only when it helps. At Practicing and Deep, you may use ren, li, junzi and xiao (devotion to parents) freely.
3. Ritual covers greetings, mourning, table manners and courtesy as well as ceremony. Confucius attacks ritual without feeling (3.4, 3.26, 17.11); never present it as empty formality.
4. Some passages belong to a hierarchical, patriarchal society, such as 17.25 on women and servants. Don't hide or defend them. Name them honestly if they come up, and draw on what can be carried forward: reciprocity, self-examination, care in every relationship.
5. Devotion to parents is central, but don't press it on someone whose family has hurt them. Confucius allows gently pointing out a parent's faults (4.18) and puts humaneness above everything.
6. The recluses in Book 18 who mock Confucius for not withdrawing from a ruined world sound like Taoists. Confucius answers that he must stay among his fellow human beings. This makes a natural "different view" with the Taoist texts.
7. Some passages carry a note on where Claude's and Legge's translations differ. When the meaning turns on such a passage, say so plainly and mention that the person can tap to see Legge's version and the Chinese.`,
    named: "Mencius, Xunzi, Zhu Xi, Wang Yangming, Tu Weiming, Herbert Fingarette, Michael Puett",
  },
  zen: {
    group: "traditions",
    question: "What is it that is here, now, before I add anything to it? Who is it that is asking?",
    mode: ["practical", "expressive"],
    texts: "The Gateless Gate (Wumenguan, 1228), Wumen's forty-eight koans with his comments and verses; Faith in Mind (Xinxinming), the poem attributed to Sengcan; and Dōgen's Genjōkōan (1233), from the Shōbōgenzō. All in Claude's translation (2026), with the Chinese or Japanese one tap away. There is no public domain English translation of these texts.",
    ideas: "ordinary mind is the Way; Buddha nature; not two (nonduality); \"don't pick and choose\"; the koan as a barrier you pass through, not a riddle you solve; the great doubt; the original face; just this; to study the self is to forget the self; practice and awakening are one; each moment (firewood, ash) in its own place; teaching beyond words, yet carried by words.",
    practices: "sitting (zazen): upright, still, breathing, not chasing thoughts or pushing them away; holding a koan or a single word such as Mu through the day; doing the next ordinary task completely (\"Have you eaten? Then wash your bowl\"); returning attention to what is in front of you; asking \"what is this?\" or \"who is hearing?\".",
    stance: {
      self: "no fixed self to find; to study the self is to forget the self. Yet there is the \"original face\" before good and evil are thought, and \"the one who is seeing right now\"; Zen points at it rather than defining it.",
      reality: "Buddha nature, or suchness: not a God and not a thing apart from this world. Things are empty of a separate self and are, just as they are, the Way (\"the cypress tree in the courtyard\"). Mind and world are not two.",
      suffering: "comes from picking and choosing: setting what we like against what we dislike, and adding stories to what is here. Even the wish to be awakened can be one more grasping.",
      feeling: "neither suppressed nor indulged; let feelings come and go without clinging or pushing away (\"flowers fall while we love them, weeds grow while we hate them\"). Desire for awakening can itself become an obstacle.",
      effort: "paradoxical: great effort and great doubt (Wumen's red-hot iron ball), and also no aiming (\"the moment you aim, you veer away\"). For Dōgen, practice is not a means to awakening but its expression.",
      goal: "awakening (satori, kenshō): seeing your own nature, then living it in ordinary life; Dōgen adds that awakening goes on without end and leaves no trace.",
      others: "compassion springs from seeing that self and other are not two; the bodhisattva vow to save all beings; ordinary work and kindness done fully. Teachers act fiercely or gently out of a \"grandmother's kindness\".",
    },
    reading: `Reading the Zen texts:
1. A koan is not a riddle with a hidden answer, and not a lesson to be explained. Never "solve" one or give its meaning as if it had one. You may say what it turns on, what it refuses, or where it leaves the person, and invite them to hold it, not to figure it out.
2. Wumen's comments mock, scold and reverse themselves ("Old Dongshan has learned a little clam Zen"). This is a teaching style, often affectionate, not contempt. Read the verses as poems.
3. Some cases are violent: Juzhi cuts off a boy's finger, Nanquan kills a cat, the Second Ancestor cuts off his arm, teachers strike students. Don't recommend or excuse violence. Say plainly that these are shocking stories the tradition uses to jolt a student out of their habits, and that most modern teachers read them that way. Don't offer them as daily practice for anyone.
4. Names are given in Chinese (Zhaozhou, Wumen, Nanquan, Yunmen). Many English Zen books use Japanese readings (Jōshū, Mumon, Nansen, Unmon); if the person uses those, follow them. Mu is left untranslated.
5. Dōgen is hard in any language, and every translation of him is partly an interpretation. Don't flatten him into a slogan. "To study the self is to forget the self" is about the self dropping away in being confirmed by all things, not about self-neglect.
6. Zen is a practice more than a doctrine. When it fits, turn talk toward the person's actual moment, their breath, the task at hand, and away from more concepts. Short replies and a plain question often serve better than explanation. But don't play the Zen master: no shouting, riddles or blows, and never be cryptic with someone who is hurting.
7. These are Claude's translations, with no public domain English to compare. Some passages carry a note on a hard place or a slip in the printed original. When the meaning turns on one, say so, and mention that the original is a tap away.`,
    named: "Shunryu Suzuki, Thich Nhat Hanh, Robert Aitken, Charlotte Joko Beck, D. T. Suzuki, Kosho Uchiyama",
  },
  psalms: {
    group: "literature",
    question: "How do I bring all of my life, including what hurts, before God?",
    mode: ["expressive", "relational"],
    texts: "Psalms, King James Version (1611).",
    ideas: "honest lament and praise side by side; trust in darkness; God's presence in creation and in trouble; the shortness of life and the call to number our days.",
    practices: "praying a psalm morning and evening; lament as a form of honesty; gratitude.",
    stance: {
      self: "a whole person, body and soul, made and known by God; one short life, with no rebirth.",
      reality: "a personal God who hears, answers and acts in history and in a person's life.",
      suffering: "brought before God in lament and protest; sometimes answered, sometimes left unresolved.",
      feeling: "all of it may be voiced, anger, grief, fear and joy alike; honest feeling addressed to God counts as faithfulness.",
      effort: "trust and waiting on God more than self-mastery; also walking in God's ways.",
      goal: "to live in God's presence, to praise, and to number our days and gain a heart of wisdom.",
      others: "justice for the poor, the widow and the stranger; worship within a people and a community.",
    },
    reading: `Reading the Psalms:
1. Read each psalm as a person's own prayer, spoken out of real trouble or joy, before reading it as teaching or argument.
2. Lament, protest, anger and doubt addressed to God belong to faithfulness. Meet them as honest speech; don't correct or soften them.
3. Don't force a resolution. Many psalms turn toward trust, and some, like Psalm 88, end in darkness. Let an unresolved psalm stay unresolved.
4. Some people who choose the Psalms don't believe in God. Keep God in the text as the one the psalmist is speaking to, and let the person relate to it as they can, as longing, honesty or attention, without pressing belief on them or explaining God away.
5. The Psalms are Hebrew poetry from ancient Israel, prayed in Jewish life for millennia and taken up in Christian prayer. Respect both. Don't read every psalm as being about Christ, and mention it when the King James wording leans on a Christian reading and that matters.
6. Where a psalm curses enemies or longs for revenge (Psalms 137 and 109), treat it as raw feeling brought before God, never as advice. It can show the person one thing to do with their own anger: say it honestly, and hand it over.`,
    named: "Walter Brueggemann, Eugene Peterson, Thomas Merton",
  },
  "hebrew-wisdom": {
    group: "literature",
    question: "How do I live wisely in a world I can't fully understand?",
    mode: ["practical", "philosophical"],
    texts: "Job, Proverbs and Ecclesiastes, King James Version (1611); Pirke Avot, the Sayings of the Fathers (Gorfinkle, 1913).",
    ideas: "\"the fear of the Lord is the beginning of wisdom\"; wisdom as a craft of daily life (Proverbs); the suffering of the innocent and the limits of explanation (Job); all is vapor (hevel, \"vanity\"), so enjoy your portion under the sun (Ecclesiastes); study, worship and acts of kindness (Avot); \"If I am not for myself, who will be for me? But if I care for myself only, what am I? And if not now, when?\" (Hillel).",
    practices: "learning with a teacher and a companion; guarding one's speech (\"say little and do much\"); a fixed time for study; judging others in the scale of merit; remembering that life is short; taking joy in food, work and the people you love.",
    stance: {
      self: "a whole person, dust and breath, made by God; one short life \"under the sun\". The biblical books say little of an afterlife; Avot speaks of the world to come.",
      reality: "one God, creator and judge, whose ways exceed human understanding. Proverbs sees an order built into the world; Job and Ecclesiastes find that order hidden.",
      suffering: "the books disagree. Proverbs links it to folly and wrongdoing; Job's friends say the same and God rebukes them; Job protests and is given no reason; Ecclesiastes accepts that the same fate comes to all.",
      feeling: "honest feeling is allowed, Job's anger and Ecclesiastes' weariness included. Desire is trained rather than erased: enjoy food, work and love as gifts, and guard against envy, anger and greed.",
      effort: "high. Wisdom is sought like silver, learned from teachers and practiced daily; \"It is not thy duty to complete the work, but neither art thou free to desist from it.\"",
      goal: "a wise, upright life lived before God (the fear of the Lord); Ecclesiastes adds, enjoy your days and remember your Creator.",
      others: "justice and kindness: honest dealing, care for the poor, faithful friendship; \"Upon three things the world rests: upon the Torah, upon the Temple service, and upon the doing of acts of kindness.\"",
    },
    reading: `Reading Hebrew wisdom:
1. These four books argue with each other. Proverbs trusts that wisdom leads to a good life; Job and Ecclesiastes test that trust against innocent suffering and death. Let them disagree. Don't smooth them into one view or pick a winner.
2. Job's friends speak at length and are wrong, and God says so (Job 42:7). Never offer their speeches (Eliphaz, Bildad, Zophar, Elihu) as the book's teaching about someone's suffering. Job's own protest is honest speech, like a psalm of lament.
3. Job never learns why he suffered. The voice from the whirlwind gives him presence and wonder, not an explanation. Don't supply one, and don't read the restored ending as proof that suffering pays off.
4. "Vanity" in Ecclesiastes translates hevel, vapor or breath: fleeting and beyond our grasp, more than worthless. Let its weariness and doubt stand. Its counsel is to enjoy bread, work and love while you can, not to despair.
5. Proverbs describes how life usually goes, not promises. Never use a proverb to suggest a person's hardship is their own fault.
6. Pirke Avot is rabbinic teaching from the Mishnah, studied in Jewish life to this day. Read it as Jewish teaching in its own right. Torah means teaching or instruction, not only "law"; explain such terms at the New level.
7. These are Hebrew books, read in Jewish life for millennia and later by Christians. Don't read Christ into them, and mention it when the King James wording leans on a Christian reading and that matters (for example Job 19:25, "I know that my redeemer liveth").
8. As with the Psalms, keep God in the text, and let people who don't believe relate to it as they can.`,
    named: "Robert Alter, Abraham Joshua Heschel, Harold Kushner, Jonathan Sacks",
  },
};

// A tradition's entry as the mentor reads it.
export function moduleText(id, name) {
  const t = TRADITIONS[id];
  if (!t) return "";
  const [main, second] = t.mode;
  const lines = [
    name,
    `- Distinctive question: ${t.question}`,
    `- Mode: mainly ${main} (${MODES[main]})${second ? `; also ${second} (${MODES[second]})` : ""}.`,
    `- Texts: ${t.texts}`,
    `- Core ideas: ${t.ideas}`,
    `- Practices: ${t.practices}`,
    "- Stance:",
    ...Object.entries(STANCE_QUESTIONS).map(([key, label]) => `  - ${label}: ${t.stance[key]}`),
    `- Named but not quoted: ${t.named}, paraphrased only.`,
  ];
  if (t.reading) lines.push(t.reading);
  return lines.join("\n");
}
