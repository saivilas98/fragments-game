# FRAGMENTS — Game Design Bible

*Version 1.0 · The identity document. Every future feature and memory answers to this file.*

---

## 1. Core Vision

**What is Fragments?**
Fragments is an episodic psychological mystery told through reconstructed memories. Each chapter is a "recall session": a single, meticulously rebuilt location from the protagonist's past, rendered as a first-person point-and-click space. The player believes they are escaping rooms. They are actually re-entering the moments where a life turned — and this time, looking at them.

The frame narrative is established in Memory 01: the Mnemosyne Institute rebuilds "the rooms where lives turned" from a subject's own testimony. The subject walks back in. What they do next is up to them.

**What emotions should players experience?**
In order of priority: *curiosity → familiarity → unease → recognition → grief → acceptance.* Never fear. Never shock. The signature Fragments feeling is the small vertigo of *"wait — was that always like that?"* followed, much later, by *"oh. That's what this room is."*

**What should players remember after finishing?**
Not the codes and not the locks. They should remember the room itself as a character — the clock that stopped at a minute that mattered, the fourth book never unwrapped, the chair in the white room. And they should remember the moment they understood that no one locked them in.

**What makes this different from a traditional escape room?**
- A traditional escape room asks *"how do I get out?"* Fragments asks *"why am I in here?"* — and the second question outlasts the first.
- Escape rooms are adversarial (a designer versus a player). Fragments is empathetic: the room was built *by* the protagonist, *for* the protagonist. Solving it is an act of self-honesty, not defeat of a designer.
- The environment is unreliable. Objects drift, photographs fade, clocks run backwards for three seconds. The player's confidence in their own observation is a design material.
- The game observes the player back — narration, journal entries, and endings adapt to how each person plays. Two players finish with different stories.

---

## 2. Narrative Pillars

1. **Show, don't tell — and half-show when possible.** No cutscenes, no exposition dumps. A drawer someone locked every single night says more than a paragraph. If a line of text can be replaced by a worn handle, replace it.
2. **Every puzzle reveals character.** Locks are never arbitrary security; they are the protagonist's own habits of avoidance. The safe holds what they stopped looking at. The keypad code is the minute they made a choice. Solving a puzzle is learning something true about a person.
3. **The environment is the narrator.** The room speaks through arrangement, wear, weather, and change over time. Written words (notes, emails, transcripts) are quotations inside the environment's larger sentence — never the whole sentence.
4. **Mystery is more powerful than explanation.** Endings stay ambiguous. Fragments never confirms whether this is therapy, experiment, memory, or afterlife — and no future memory may resolve that question flatly. Reveal *facts of the past*; never explain *the nature of the frame*.
5. **Every memory changes the meaning of previous memories.** Each chapter must recontextualize at least one object, line, or event the player has already seen. (Memory 01's clock time becomes the train's departure; a later memory must make the player rethink the departure itself.)
6. **Curiosity earns truth.** The critical path tells a complete story; the *whole* story is reserved for players who lift cushions, turn photographs over, and return to objects. Optional discoveries are never filler — they hold the highest-value revelations (the consent form is the model).
7. **The player is a participant, not an audience.** Adaptive narration, behavioral profiles, and the apartment journal exist so the game can speak *to this player*, quietly, without breaking the fourth wall aggressively. The room understands; it never accuses.

---

## 3. Gameplay Pillars

1. **One new signature mechanic per memory — exactly one.** Memory 01's signature is *powering the dead* (battery → clock). Each new memory adds one idea and inherits everything else. Never two; never zero.
2. **Puzzles emerge from the fiction of the place.** A ticket machine belongs on a platform; a keypad does not belong in a bedroom. If the object wouldn't exist in the real location, the puzzle doesn't exist in the memory.
3. **Curiosity is always rewarded; exploration is never punished.** No traps, no fail states, no dead ends, no lost items. Wrong answers cost nothing but time (Expert mode's lockouts are the ceiling — 30 seconds, never permanent).
4. **Solutions must feel logical in hindsight and discoverable in foresight.** Every code has a source in the world; every source is recorded in the notebook automatically. "I should have seen it" is success; "how was I supposed to know?" is a design failure.
5. **Three-beat clue redundancy.** Every puzzle answer is reachable by at least two independent observations plus the notebook record. If a player misses the sticky note, the painting still hangs slightly crooked.
6. **The critical path is finishable by everyone.** Difficulty changes pressure (hints, highlights, attempt limits, timer) — never the puzzle logic itself. Randomized values keep replays honest without changing structure.
7. **Nothing optional may gate the exit.** Collectibles, lore, echoes, and secret puzzles enrich endings; they never block the door.
8. **Interruptions are forbidden.** Atmosphere events, flashbacks, and narration never seize control during input. A flashback can be clicked away instantly. The game must always be quittable and resumable mid-thought (autosave after every meaningful action).

---

## 4. Visual Identity

**Global rules (all memories):**
- Everything is drawn in CSS — gradients, shadows, clean geometry. No images, no pixel art, no outlines. Soft radii, believable proportions, restrained detail.
- Lighting philosophy: one warm ambient source per scene plus a "story tint" that shifts with progression. Readability is sacred — the room may grow moody, never dark enough to hide interaction.
- Typography: light-weight sans (Avenir Next class) with generous letter-spacing for UI and titles; Georgia italic for anything the *past* says (notes, memories, the apartment's own voice). This split — sans for the present, serif for memory — is a hard rule.
- Camera: static viewpoints, four per location, with eased zooms into close-ups. Subtle idle drift and cursor parallax; no free movement, ever.
- Animation style: slow, eased, deliberate (`cubic-bezier(0.4, 0, 0.2, 1)` family). Distortion changes use transitions of 4–8 seconds so change is *noticed*, never *seen happening*.
- Transitions: crossfades and scale-eases. Never cuts, never wipes, never spinners.
- UI: dark panels, hairline borders, one accent color, uppercase micro-labels with wide tracking. UI never overlaps the scene's focal object.

**Palette per memory** (each memory keeps the dark base `#0e1116` and swaps the accent + environmental temperature):

| Memory | Accent | Temperature | Sky/weather arc |
|---|---|---|---|
| 01 The Apartment | Brass `#c9a86a` | Warm → cold blue | Calm → rain → storm |
| 02 The Platform | Signal amber `#d8973c` | Cold, sodium-lit night | Fog → drizzle → the 10:XX departure wind |
| 03 The Office | Fluorescent teal `#6fb5a8` | Flat, artificial | After-hours stillness → one ringing phone |
| 04 The White Room | Near-white `#e8e6e1` on white | Shadowless | None — weather is *absent*, and its absence is the effect |

**Recurring visual motifs** (place at least two per memory, never explained): circles (coins, clock faces, circled dates), trains/platforms, envelopes, keys, rain on glass, the white chair.

---

## 5. Audio Identity

- **Everything synthesized at runtime.** WebAudio oscillators and filtered noise; no audio files. This is identity, not just constraint — the world sounds slightly *unreal* because it is.
- **Ambient philosophy:** one continuous bed (rain, wind, room tone) whose intensity tracks story phase, plus rare punctuating events (thunder, creaks, a knock) on long cooldowns. Ambience is felt, not listened to.
- **Silence is a design tool.** Every memory opens in near-silence. The bed fades in only when the past starts surfacing (phase 1). The white room and all endings are *silent except for voice-like tones* — silence marks the frame narrative.
- **Discovery cues:** rising two-tone chime for pickups, low drawer-slide for reveals, the "safe" thud-and-shimmer for major unlocks. These are shared across all memories — the player's ear learns them once.
- **An evolving theme:** the memory-fragment pad (G3 + D3 sine dyad under flashbacks) is the protagonist's theme. Each memory may re-voice it (different octave, added third) but never replace it. By Memory 04 the player should recognize two sine tones as *meaning something*.
- **Diegetic honesty:** if the player hears it, the room could produce it. Music never plays "over" the world; the closest thing to a score is weather.

---

## 6. Memory Blueprint (template for every chapter)

Every memory is specified with this exact sheet before any code:

- **Title / Setting:** one location, four viewpoints, 10–14 close-ups.
- **Core emotion:** the single feeling this memory owns (01: *avoidance*).
- **Central question:** the question the player should be asking by minute ten (01: *"why is the clock dead?"*).
- **Signature mechanic:** the one new interaction (01: powering the dead).
- **Environmental storytelling set:** ~8 optional objects with staged "echo" inspections; 8 collectibles, of which 4 carry the secret code; one impossible detail (the photograph from outside the window).
- **Puzzle progression:** ~12 steps in a strict chain, each solved step yielding (a) a tool or code, (b) a memory fragment line, (c) a notebook record. One mid-chain flashback trigger; three to four total.
- **Story reveal:** which fact of the past this memory establishes, and which earlier fact it recontextualizes.
- **Endings:** Standard + one behavioral ending (perfect/curious-class) + one secret ending gated on full optional discovery.
- **Transition out:** every memory exits through white — the room fades, the chair appears or is implied, a session line is spoken. The white room is the connective tissue between all memories.
- **Unlock condition & flags:** which `Fragments` flags it reads from earlier chapters and which it sets for later ones.

---

## 7. Puzzle Philosophy

A Fragments puzzle is:
- **Integrated:** it exists as a believable object in the location, weathered by the fiction (the worn brass around a keyhole *is* a clue).
- **Narrative-first:** the designer starts from "what did the protagonist avoid/hide/ritualize here?" and derives the mechanism, never the reverse.
- **Reinforced:** minimum two in-world clues plus the automatic notebook record. Hints (3-stage: nudge → direction → near-answer) exist for pacing, not necessity.
- **Fair:** codes are generated with their clues from a single source of truth; a clue can never disagree with its answer. Nothing requires outside knowledge, pixel hunting, or guessing.
- **Meaningful:** each solution states something about the protagonist. The test for any proposed puzzle: finish the sentence *"solving this teaches the player that the protagonist ___."* If the sentence is empty, cut the puzzle.
- **Humane:** wrong entries shake, never punish. The most severe consequence in the entire game is a 30-second lockout on Expert.

**Banned:** slider puzzles, mazes, reflex challenges, math for math's sake, moon-logic item combinations, any puzzle whose answer is "try everything on everything."

---

## 8. Narrative Timeline

**What actually happened (chronological truth — never shown in this order):**

1. **Years before:** The protagonist and their partner — a painter — build a life in the apartment. Four birthdays, four books in the same wrapping paper. The word behind the painting is her word for what they had; he never once said it aloud.
2. **The fraying year:** He stops asking what her paintings mean. She stops telling him. He takes the office job that "made sense." The drawer starts staying locked.
3. **October 12th:** She decides to leave for good — a train, a new city, an open invitation: *be on the platform, or don't.* (An appointment card in Memory 01 places his Institute interview on this same date — an anachronism players aren't meant to resolve until Memory 04.)
4. **October 14th, the night:** He writes the email — *"If I'm not on the platform, it isn't because I didn't—"* — and never finishes or sends it. He walks the rainy street twice, once in each direction. He is in the apartment, watching the clock, at the minute the train leaves. He chose to stay. He has never said the word; now he never will.
5. **After:** The phone rings for a long time once. He watches it ring until it stops. (Whether it was her, and what a missed call *could* have changed, is Memory 03's territory.)
6. **Much later:** He comes to the Mnemosyne Institute voluntarily. Six recall sessions fail — he "flinches before the clock" every time. He signs the consent for a seventh, hides four coins in the reconstruction for the version of himself who will wake there, and requests one thing: *one final chance.*
7. **The frame:** Session 7 is the game. Every memory the player enters is part of this one recall. The white room between memories is the only "real" place — and even that is uncertain.

**Which memory reveals what:**

| Memory | Establishes | Recontextualizes | Foreshadows |
|---|---|---|---|
| 01 Apartment | The night, the minute, the unsent draft, the voluntary session | — | Platform photo, train motifs, the interview date anomaly, the ringing phone line |
| 02 Platform | Her side of the night: she waited past departure; the ticket she bought was *two* seats | The clock minute — the train was late; the minute he mourns is wrong | The office phone; the second seat |
| 03 Office | The ringing phone was her, calling from the new city, once; he watched it ring | "Watching it ring" from 01's flashback becomes the true final chance — the night was not the last chance | The recurring white chair glimpsed in a waiting-room |
| 04 White Room | The frame itself: sessions, the interviewer's chair, why session 7 is the last one permitted | The Oct 12 interview card — he began building this *before* the night was even over in his mind | — (final chapter resolves the past, preserves the frame's ambiguity) |

**The earned twist** (Memory 04): the final chance was never the platform. It was the phone. The game's opening line — *"You wanted one final chance"* — was true, but the player (and the protagonist) attached it to the wrong night. Every clue existed from Memory 01 onward (the phone flashback, the transcript's "It's always the clock" evasion, the date anomaly). The twist re-reads the whole game without invalidating any of it. The frame question — therapy, experiment, memory, afterlife — is *never* answered.

---

## 9. Emotional Curve

| Memory | Opening | Midpoint | Ending |
|---|---|---|---|
| 01 Apartment | Curiosity — *whose home is this?* | Familiarity curdling into unease — *this is* my *home* | Recognition — *I chose this room* |
| 02 Platform | Melancholy — cold night, empty platform | Tenderness — seeing the night from her side | Guilt, complicated — *she waited* |
| 03 Office | Numbness — fluorescent routine | Dread of a specific sound — the phone | Grief, finally arrived — *that was the chance* |
| 04 White Room | Calm, clinical stillness | Acceptance forming — laying the coins down | Release — ambiguous, quiet, chosen |

Rules for the curve: each memory ends *heavier but clearer* than it began; the game never manufactures a low with shock or horror; the final beat is acceptance, not absolution — the game does not forgive the protagonist on the player's behalf, it lets the player decide whether to.

---

## 10. Expansion Rules

A new memory may be greenlit only if it answers **all four**:

1. **A new emotion** — one the table in §9 does not already own.
2. **A new gameplay idea** — one signature mechanic, stated in a sentence.
3. **A new narrative perspective** — a new vantage on known events (her side, the institute's side, the years before) rather than merely new events.
4. **A meaningful revelation** — it must both *establish* something and *recontextualize* something, per the §8 table.

Additional constraints:
- No memory exists because a location is atmospheric. "A cool place" is not a pitch.
- Every memory must be completable standalone (a player who forgot Memory 01 can finish), but must read differently for players carrying flags from earlier chapters.
- Chapter length target: 30–60 minutes first play. If a design needs more, it is two memories or it is overbuilt.
- The white room bookends every memory. The chair count may change. Nothing else in the white room ever changes.
- Nothing added anywhere may violate: no horror, no jump scares, no violence, no fail states, no explanation of the frame.

---

*End of bible. When a design question arises, the order of precedence is: §1 Vision → §2 Narrative Pillars → §3 Gameplay Pillars → everything else. If a feature is impressive but violates a pillar, the pillar wins.*
