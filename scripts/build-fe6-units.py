"""
Build src/data/fe6/fe6Units.ts from the user's own Binding Blade ROM (see data-raw/fe6/README.md): the playable units, when and
how they join, their classes and promotions, supports and affinities.

Run: python scripts/build-fe6-units.py   (FE6_ROM and FE6_PATCH override where the ROM and the name patch are)
"""
import json
import os

import fe6_events as fe
import fe6_rom as rom
from fe6_joins import RECORDS, STORY, joins
from fe6_names import character_names, class_names

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe6', 'fe6Units.ts')
R = rom.R
WEAPONS = ('sword', 'lance', 'axe', 'bow', 'staff', 'anima', 'light', 'dark')
WEAPON_LABELS = {'sword': 'Sword', 'lance': 'Lance', 'axe': 'Axe', 'bow': 'Bow', 'staff': 'Staff', 'anima': 'Anima', 'light': 'Light', 'dark': 'Dark'}
# Affinity ids 1-7, named by their order in the later GBA games (the game shows only icons; the Armory's notes).
AFFINITIES = {1: 'Fire', 2: 'Thunder', 3: 'Wind', 4: 'Ice', 5: 'Dark', 6: 'Light', 7: 'Anima'}
AFFINITY_TABLE = 0x66350C  # 8 bytes per affinity: id, Atk, Def, Hit, Avoid, Crit, Dodge, 0; up to a 0 id
# Points for C, B and A (over 60, 120 and 200: the support code, the Armory's build-fe6-supports.py), at most five per unit.
SUPPORT_LEVELS = [61, 121, 201]
# Cath joins on her third talk with Roy, counting one a chapter (Chapters 6, 8, 12, 16, 20, 22): Chapter 12 at the earliest.
CATH = 53
CATH_NOTE = ('Talk to her with Roy in three chapters (she appears in 6, 8, 12, 16, 20 and 22); she joins on the third talk. Once '
             "she's defeated she appears no more (her death's flag, 0x70, skips her later loads, as recruiting her, 0x69, does).")
CATH_CHAPTERS = ['fe6-12', 'fe6-16', 'fe6-20a', 'fe6-20b', 'fe6-22']   # the chapters her third talk can come in
# Hugh asks for gold; the less he's paid, the lower his stats (Serenes Forest).
# Clarine starts her own talk: her AI (script 0x085C9488) walks her to Roy on the other army's phase and talks to him (the pair at
# 0x0810DB18, (02, 01)); the player's Talk is checked actor first (0x0806AF4C), so Roy can't start it.
# Hugh's talk (Roy and Hugh, 0x08670890) offers the highest of 10,000, 8,000, 6,000 and 5,000 you can pay, each "no" the next lower;
# a no at 5,000, or under 5,000 held, ends it, and its flag is set as it runs. Each step down runs 0x0806C000, a point off his max HP,
# Str, Skl, Spd, Def, Res and Luck (0x0806D064). Thea's talks with Shanna (Ch.11A: 0x0806BB35, 0x0806BB69, 0x0806BB9D; Ch.10B:
# 0x0806BE01, 0x0806BE61, 0x0806BE31): one while Klein is a foe (0x0806C310), then another once he's yours (0x0806C168) recruits
# her; without the first, Shanna only turns her squad green (side 0x40). Douglas: Ch.16's end goes to 16x, and 16x places him, only
# while his death's flag (0x6E) is clear.
NOTES = {2: "She starts the talk herself: her AI walks her to Roy on the other army's phase (0x085C9488).",
         39: "He asks to be paid: 10,000 gold if you hold that much, otherwise 8,000, 6,000 or 5,000, by what you hold, each 'no' "
             "asking the next lower. Each lower price costs him a point in every stat but Con (8,000: -1, 6,000: -2, 5,000: -3); the "
             "bases shown are the 10,000 ones. Saying no at 5,000, or holding under 5,000, loses him.",
         46: "Klein's talk recruits her once Klein is yours. Shanna's does only if Shanna talked to her once while Klein was still a "
             "foe and talks to her again after Klein has joined; otherwise Shanna only turns her and her Pegasus Knights green.",
         11: "Only if he isn't defeated in Ch.16, where he fights you: otherwise the story goes from Ch.16 straight on to 17A or 17B."}
# Hard (0x0800CCF0, for each unit an event loads on the enemy side): the chapter record's +0x17 levels of its class's growths (class
# +0x1B-+0x21: HP, Str, Skl, Spd, Def, Res, Lck; the roll at 0x080250D4 averages growth x levels / 100), held at the class's caps
# (0x080179EC). A unit the chapter starts with gains what the Hard list gives its character (0x08666C78: 0 for the recruitable foes).
HARD_LIST = 0x08666C78
GROWTH_ORDER = ('hp', 'str', 'skl', 'spd', 'def', 'res', 'lck')
# The trial maps' bonus units (0x080136DC -> 0x08086A24): one-unit groups from 0x086876AC, one for each count of the save's clear
# records the code compares (the cmp r4 immediates, clears + 1 against each): 1 to 7, then 9.
TRIAL_GROUPS, TRIAL_CODE = 0x086876AC, 0x08086A24
# Classes no promotion item works on, promoted by the story instead. A promotion item needs Lv 10 and the unit's class in its list
# (0x8023770: the Hero Crest's to the Guiding Ring's, 0x086615E2-0x086615F8); the Lord is in none. Ch.21's and Ch.21x's endings give
# Roy the Binding Blade and promote him with it (0x0806D0E4, the promotion routine 0x08027DB4), whatever his level.
STORY_PROMOTIONS = {1: "Only by the story: at the end of Ch.21 (or Ch.21x), whatever level he's reached, when he takes up the Binding Blade. No promotion item works on a Lord."}
# The trial maps' bonus units (Hector, Eliwood...) are added by the game's code once it has been cleared; no group or script
# places them, so they're not read yet.


def record(c):
    return rom.CHARACTERS + 48 * (c - 1)


def personal(c):
    """+0x0C-0x13 their own bases added to the class's (HP, Str, Skl, Spd, Def, Res, Lck, Con), +0x14-0x1B weapon ranks,
    +0x1C-0x22 growths (HP, Str, Skl, Spd, Def, Res, Lck), +9 affinity, +0x2C the support data, +5 their class, +0x0B level."""
    e = record(c)
    s8 = lambda o: R[o] - 256 if R[o] > 127 else R[o]  # noqa: E731
    b = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'lck', 'con'), (s8(e + 0x0C + i) for i in range(8))))
    g = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'lck'), R[e + 0x1C:e + 0x23]))
    return {'bases': b, 'growths': g, 'ranks': list(R[e + 0x14:e + 0x1C]), 'affinity': R[e + 9], 'supports': rom.u32(e + 0x2C),
            'class': R[e + 5], 'level': R[e + 0x0B]}


def klass(k):
    """+0x0B-0x12 bases (HP, Str, Skl, Spd, Def, Res, Con, Mov), +0x13-0x19 caps (HP, Str, Skl, Spd, Def, Res, Con), +5 the class it
    promotes to, +0x24 abilities (0x100: a promoted class), +0x28-0x2F weapon ranks. A promoted class's +5 points back at the class it
    comes from (Great Lord's at Lord, Hero's at Mercenary: every pair, the 0x100 bit on the promoted side), so it promotes to nothing."""
    e = rom.CLASSES + 72 * k
    bases = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'con', 'mov'), R[e + 0x0B:e + 0x13]))
    caps = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'con'), R[e + 0x13:e + 0x1A]))
    promoted = bool(rom.u32(e + 0x24) & 0x100)
    # The weapons the class can use: those its ranks (+0x28-0x2F) start above 0.
    weapons = [WEAPON_LABELS[w] for w, v in zip(WEAPONS, R[e + 0x28:e + 0x30]) if v]
    # A stone (the Divinestone, the Firestone) carries the Manakete lock (item attribute 0x400), which a class with the 0x40000 ability
    # opens: "Stone", the game's own kind, as the Armory's category (the user's call, 2026-11-26; The Binding Blade has no Dragonstone).
    if rom.u32(e + 0x24) & 0x40000:
        weapons.append('Stone')
    return {'bases': bases, 'caps': caps, 'promotes': 0 if promoted else R[e + 5], 'weapons': weapons}


def rank(points):
    return next((letter for limit, letter in rom.RANKS if points >= limit), None)


def class_ranks(k):
    return list(R[rom.CLASSES + 72 * k + 0x28:rom.CLASSES + 72 * k + 0x30])


def join_ranks(record, k):
    """The ranks a unit joins with (0x080176E4): the class's for every weapon, the character's own where it's above 0, read from the
    record the join loads."""
    own = list(R[rom.CHARACTERS + 48 * (record - 1) + 0x14:rom.CHARACTERS + 48 * (record - 1) + 0x1C])
    return [o if o else c for o, c in zip(own, class_ranks(k))]


def promoted_ranks(points, k, to):
    """Promotion (0x0802529C) takes the old class's rank off each weapon and adds the new class's, held at S (251)."""
    return [min(251, max(0, p - a + b)) if b or p else 0 for p, a, b in zip(points, class_ranks(k), class_ranks(to))]


def hard_list():
    out, o = {}, rom.off(HARD_LIST)
    while R[o]:
        out[R[o]] = rom.u32(o + 4)
        o += 8
    return out


def hard_row(entry_id, k, bases, record, group, side, listed):
    """(levels, average bases on Hard) for a join, or None: an event's enemy gains the chapter's levels, a starting foe what the Hard
    list gives it, anyone else none."""
    entry = next(e for e, cid, _ in STORY if cid == entry_id)
    n = R[rom.CHAPTERS + 68 * entry + 0x17]
    if side != 'enemy':
        return None
    if group == 'start':
        n = listed.get(record, n)
    if not n:
        return None
    e = rom.CLASSES + 72 * k
    growth = dict(zip(GROWTH_ORDER, R[e + 0x1B:e + 0x22]))
    caps = {**klass(k)['caps'], 'lck': 30}
    out = dict(bases)
    for s in GROWTH_ORDER:
        out[s] = round(min(caps.get(s, 99), bases[s] + growth[s] * n / 100), 1)
    return n, out


def trial_units():
    """The trial maps' bonus units: [(the clears they need, the group's unit)]."""
    counts, o = [], rom.off(TRIAL_CODE)
    for k in range(0, 0x60, 2):
        lo, hi = R[o + k], R[o + k + 1]
        if hi == 0x2C:              # cmp r4, #n
            counts.append(lo)
    return [(n, fe.unit_group(TRIAL_GROUPS + 32 * i)[0]) for i, n in enumerate(counts)]


TRIALS = 'fe6-trials'


def promotion_of(points, k):
    """The ranks after each promotion, from those the unit joins with: {'promotedRanks': {class id: ranks}}."""
    to = klass(k)['promotes']
    if not to:
        return {}
    after = promoted_ranks(points, k, to)
    return {'promotedRanks': {str(to): {w: rank(v) for w, v in zip(WEAPONS, after) if rank(v)}}}


def main():
    names, cnames = character_names(), class_names()
    # Each join's (story index, how, partners, turn, level, class), its note, and the other joins (fe6_joins.joins: the other way
    # through a split, a later chance).
    joined = {c: list(v[:6]) + [None, v[6]] for c, v in joins().items()}
    if CATH in joined:
        joined[CATH] = [next(i for i, s in enumerate(STORY) if s[1] == 'fe6-12'), 'talk', [1], None, joined[CATH][4], joined[CATH][5],
                        CATH_NOTE, []]

    listed = hard_list()
    used = set()
    units = []
    for c, (i, how, with_, turn, level, cls, note, also) in sorted(joined.items(), key=lambda x: (x[1][0], x[0])):
        p = personal(c)
        k = cls or p['class']
        kd = klass(k)
        used.add(k)
        if kd['promotes']:
            used.add(kd['promotes'])
        level = level or p['level'] or 1
        if how == 'visit' and 1 in with_:
            with_ = []  # anyone can visit
        bases = {s: kd['bases'][s] + p['bases'][s] for s in ('hp', 'str', 'skl', 'spd', 'def', 'res', 'con')}
        bases['lck'] = p['bases']['lck']
        bases['mov'] = kd['bases']['mov']
        notes = [x for x in (note, NOTES.get(c)) if x]
        rec = RECORDS.get((c, i), (c, None, None))
        points = join_ranks(rec[0], k)
        hards = []
        if c == CATH:
            # Her loads are each chapter's event (an enemy), so each chapter she can join in gives its own levels.
            hards += [{'chapter': ch, 'levels': h[0], 'bases': h[1]} for ch in CATH_CHAPTERS
                      for h in [hard_row(ch, k, bases, c, None, 'enemy', listed)] if h]
        else:
            h = hard_row(STORY[i][1], k, bases, *rec, listed)
            if h:
                hards.append({'chapter': STORY[i][1], 'levels': h[0], 'bases': h[1]})
        # Their join on the other way through a split (Gonzalez on 10A, or on 10B) and a later chance (Perceval in Chapter 15): the
        # Roster shows them, and the spoiler block takes the one on the route walked where the first isn't on it.
        others = []
        for j, how2, with2, turn2, level2, cls2, note2 in also:
            assert cls2 in (None, k), (names[c], cls2, k)
            if how2 == 'visit' and 1 in with2:
                with2 = []
            rec2 = RECORDS.get((c, j), (c, None, None))
            ranks2 = join_ranks(rec2[0], cls2 or k)
            others.append({'chapter': STORY[j][1],
                           'join': {'how': how2, **({'with': [names[w] for w in with2]} if with2 else {}),
                                    **({'turn': turn2} if turn2 else {}), **({'note': note2} if note2 else {})},
                           **({'level': level2} if level2 and level2 != level else {}),
                           **({'ranks': {w: rank(v) for w, v in zip(WEAPONS, ranks2) if rank(v)}}
                              if ranks2 != join_ranks(RECORDS.get((c, i), (c,))[0], k) else {})})
            hard2 = hard_row(STORY[j][1], cls2 or k, bases, *rec2, listed)
            if hard2:
                hards.append({'chapter': STORY[j][1], 'levels': hard2[0], 'bases': hard2[1]})
        units.append({
            'id': f'fe6-{c}', 'name': names[c], 'classId': str(k), 'level': level,
            'joinChapter': STORY[i][1],
            'join': {'how': how, **({'with': [names[w] for w in with_]} if with_ else {}), **({'turn': turn} if turn else {}),
                     **({'note': ' '.join(notes)} if notes else {})},
            **({'alsoJoins': others} if others else {}),
            'affinity': AFFINITIES.get(p['affinity'], ''),
            'bases': bases, 'growths': p['growths'],
            'ranks': {w: rank(v) for w, v in zip(WEAPONS, points) if rank(v)},
            **({'hard': hards} if hards else {}),
            **promotion_of(points, k),
        })

    # The trial maps' bonus units, each once the save holds enough clear records (the trial maps open once the game is cleared).
    for n, g in trial_units():
        c = g['char']
        p = personal(c)
        k = g['class'] or p['class']
        kd = klass(k)
        used.add(k)
        caps = {**kd['caps'], 'lck': 30}
        bases = {s: min(caps.get(s, 99), kd['bases'][s] + p['bases'][s]) for s in ('hp', 'str', 'skl', 'spd', 'def', 'res', 'con')}
        bases['hp'] = min(60, bases['hp'])
        bases['lck'] = min(30, p['bases']['lck'])
        bases['mov'] = kd['bases']['mov']
        points = join_ranks(c, k)
        clears = 'once' if n == 1 else f'{n} times'
        units.append({
            'id': f'fe6-{c}', 'name': names[c], 'classId': str(k), 'level': g['level'], 'joinChapter': TRIALS,
            'join': {'how': 'unlock', 'note': f"Joins on the trial maps once the save shows the game cleared {clears} "
                                              '(0x08086A24 counts its clear records).'},
            'affinity': AFFINITIES.get(p['affinity'], ''),
            'bases': bases, 'growths': p['growths'],
            'ranks': {w: rank(v) for w, v in zip(WEAPONS, points) if rank(v)},
        })

    out_classes = {}
    for k in sorted(used):
        kd = klass(k)
        out_classes[str(k)] = {'id': str(k), 'name': cnames.get(k, f'Class {k}'), 'bases': {**kd['bases'], 'lck': 0},
                               'caps': {**kd['caps'], 'lck': 30}, **({'promotesTo': str(kd['promotes'])} if kd['promotes'] else {}),
                               **({'storyPromotion': STORY_PROMOTIONS[k]} if k in STORY_PROMOTIONS else {}), 'weapons': kd['weapons']}

    ids = {int(u['id'][4:]) for u in units if u['joinChapter'] != TRIALS}
    supports, seen = [], set()
    for c in sorted(ids):
        ptr = personal(c)['supports']
        if not ptr:
            continue
        o = rom.off(ptr)
        n = R[o + 30]
        for j in range(n):
            partner, start, gain = R[o + j], R[o + 10 + j], R[o + 20 + j]
            key = tuple(sorted((c, partner)))
            if partner in ids and key not in seen:
                seen.add(key)
                supports.append({'a': f'fe6-{c}', 'b': f'fe6-{partner}', 'start': start, 'perTurn': gain})

    affinities = []
    o = AFFINITY_TABLE
    while R[o]:
        b = R[o:o + 8]
        affinities.append({'name': AFFINITIES[b[0]], 'atk': b[1], 'def': b[2], 'hit': b[3], 'avoid': b[4], 'crit': b[5], 'dodge': b[6]})
        o += 8

    chapters = [{'id': cid, 'label': label} for _, cid, label in STORY] + [{'id': TRIALS, 'label': 'Trial maps'}]

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe6-units.py from the user's own Binding Blade ROM. Don't edit by hand.",
        "import type { GbaAffinity, GbaChapter, GbaClass, GbaSupport, GbaUnit } from '../../gba/types'",
        '',
        f'export const FE6_CHAPTERS: GbaChapter[] = {js(chapters)}',
        '',
        'export const FE6_UNITS: GbaUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE6_CLASSES: Record<string, GbaClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_classes.items()],
        '}',
        '',
        '// Each pair once: its starting points and the points it gains each turn the two spend within reach.',
        'export const FE6_SUPPORTS: GbaSupport[] = [',
        *[f'  {js(s)},' for s in supports],
        ']',
        '',
        f'export const FE6_SUPPORT_LEVELS = {js(SUPPORT_LEVELS)}',
        '',
        '// What each affinity adds per support level (Atk, Def, Hit, Avoid, Crit, Dodge), before the halving.',
        f'export const FE6_AFFINITIES: GbaAffinity[] = {js(affinities)}',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(out_classes)} classes, {len(supports)} supports -> {OUT}')


if __name__ == '__main__':
    main()
