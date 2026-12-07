"""
Build src/data/fe8/fe8Units.ts from the user's own Sacred Stones ROM (see data-raw/fe8/README.md): the playable units of both routes and
the postgame, when and how they join, their classes and branched promotions, supports and affinities.

Run: python scripts/build-fe8-units.py   (FE8_ROM overrides where the ROM is)
"""
import json
import os
import struct

from fe8_joins import ROUTES, joins, story
from gba_rom import rom

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe8', 'fe8Units.ts')
r = rom('fe8')
R = r.R
WEAPONS = ('sword', 'lance', 'axe', 'bow', 'staff', 'anima', 'light', 'dark')
WEAPON_LABELS = {'sword': 'Sword', 'lance': 'Lance', 'axe': 'Axe', 'bow': 'Bow', 'staff': 'Staff', 'anima': 'Anima', 'light': 'Light', 'dark': 'Dark'}
RANKS = [(251, 'S'), (181, 'A'), (121, 'B'), (71, 'C'), (31, 'D'), (1, 'E')]
AFFINITIES = {1: 'Fire', 2: 'Thunder', 3: 'Wind', 4: 'Ice', 5: 'Dark', 6: 'Light', 7: 'Anima'}
# The promotion options, two bytes per class (read at 0x080CC7D0): each class's one or two classes to promote to.
PROMOTIONS = 0x95DFA4
PROMOTED, TRAINEE = 0x100, 0x80000  # class abilities (+0x28)
# A trainee's third option at Lv 10, its own class again: the promotion menu (0x080CCE6A) adds Journeyman (2) to a Journeyman's two,
# Pupil (2) to a Pupil's and Recruit (2) to a Recruit's, once 0x080CCCA4 finds both routes cleared in the save (a flag of each).
TRAINEE_AGAIN = {0x3D: 0x7E, 0x3E: 0x7F, 0x47: 0x37}
# The trainee classes' second and third versions share their names: told apart as the Fire Emblem Wiki does.
TRAINEE_TIERS = {0x7E: 2, 0x7F: 2, 0x37: 2, 0x38: 3, 0x39: 3, 0x3A: 3}
# Support levels from points (0x0802823C): three `cmp rN, #n` (A, B, C); a level needs more than n.
SUPPORT_LEVELS_CODE = 0x2823C
STORY_IDS = {'Eirika': 'eirika', 'Ephraim': 'ephraim'}
STORY_LABELS = {'Eirika': "Eirika's route", 'Ephraim': "Ephraim's route"}
# The postgame's units (0x23-0x2C): the game's code adds them once a floor of the Tower of Valni or the Lagdou Ruins is cleared;
# no script places them, so when is Serenes Forest's (its recruitment page). Their stats are their own records'.
POSTGAME = {
    41: 'Tower of Valni: clear the 3rd floor', 36: 'Tower of Valni: clear the 6th floor',
    40: 'Tower of Valni: defeat 200 or more enemies in one run', 43: 'Tower of Valni: clear the 8th floor',
    38: 'Tower of Valni: clear the 8th floor three times', 37: 'Lagdou Ruins: clear the 5th floor',
    44: 'Lagdou Ruins: defeat 200 or more enemies in one run', 39: 'Lagdou Ruins: clear the 7th floor',
    42: 'Lagdou Ruins: clear the 10th floor', 35: 'Lagdou Ruins: clear the 10th floor three times',
}
# A postgame unit's earlier stint, another record of the same character (as the story's own time-away notes).
POSTGAME_NOTES = {
    36: "In Chapter 5x he fights in Ephraim's party, a Paladin of Lv 3 (his story record, 0x42: the opening's load at 0x089F25C0); "
        "Chapter 8's opening turns him against you (0x089F2FB0) and takes him off the map (0x089F3004).",
}
# What the scripts leave to the player or a check routine, in Serenes Forest's words (its recruitment page), or the game's where read.
NOTES = {
    # Time away the route-split script (0x089F359C) sets: Eirika's branch goes on to Chapter 9 and sends Ephraim away (UNITSET.0 at
    # 0x089F35F4, state 0x04010001); Eirika's Chapter 15 loads him back on turn 2 (0x089F640C) and clears it (UNITSET.1, 0x089F641C).
    # Ephraim's branch sends Eirika away (0x089F362C); his Chapter 15 places her after the preparations (0x089FC890).
    1: "On Ephraim's route she leaves at the split after Chapter 8 and comes back at the start of Chapter 15, after the preparations "
       '(the split script, 0x089F362C; Chapter 15, 0x089FC890), levelled up for real as she leaves (RETURNS).',
    15: "He, Forde and Kyle leave after Chapter 5x and come back on turn 2 of Chapter 8 (Serenes Forest). On Eirika's route he leaves "
        'at the split after Chapter 8 and comes back with Duessel and Knoll on turn 2 of Chapter 15, enemy phase (the split script, '
        '0x089F35F4; Chapter 15, 0x089F640C), levelled up for real as he leaves (RETURNS).',
    16: 'He leaves after Chapter 5x and comes back on turn 2 of Chapter 8 (Serenes Forest).',
    17: 'He leaves after Chapter 5x and comes back on turn 2 of Chapter 8 (Serenes Forest).',
    ('Eirika', 18): 'If not recruited, she leaves before turn 12 and comes back in Chapter 13 (Serenes Forest).',
    ('Eirika', 20): 'If Tethys dies in this chapter, he leaves (Serenes Forest).',
    ('Eirika', 21): 'If Gerik dies in this chapter, she leaves (Serenes Forest).',
}


# The twin who leaves at the split (the audit, 2026-12-05): the split script calls 0x0808659C, which on Eirika's route (the story byte
# 2) takes Ephraim (0x0F) and on Ephraim's (3) Eirika (1); at Lv 14 or lower it levels them up for real, one normal level-up after
# another by their growths (0x0802A584, 0x0802BA28, 0x0802C1EC), to their level + 6, at least 10 and at most 15, and sets EXP to 0;
# then it raises every weapon rank below C to C (71) and puts a Steel Lance (Ephraim) or a Steel Sword (Eirika) in a free slot.
RETURNS = {
    1: {'story': 'ephraim', 'after': 'fe8-8', 'back': 'fe8-ep-15', 'plus': 6, 'min': 10, 'max': 15},
    15: {'story': 'eirika', 'after': 'fe8-8', 'back': 'fe8-ei-15', 'plus': 6, 'min': 10, 'max': 15},
}
RETURN_TEXT = ('as {it} leaves, the game levels {them} up for real (each a normal level-up by {their} growths, 0x0808659C) to {their} '
               'level + 6, at least 10 and at most 15 (none from Lv 15 on: a Lv 4 {lord} comes back Lv 10, a Lv 9 one Lv 15), raises '
               '{their} weapon ranks below C to C and gives {them} a {weapon}')
# Amelia's second chance on Eirika's route (the audit, 2026-12-05): Chapter 13's script (0x089F5680) loads her as a foe from record
# 0x088BAF10, a Recruit of Lv 4 with the auto-level bit, so she starts from her own Lv 1 and gets 3 real level-ups by her growths
# (0x08018160); its talks let Eirika or Franz recruit her.
AMELIA_AGAIN = {'chapter': 'fe8-ei-13', 'join': {'how': 'talk', 'with': ['Eirika', 'Franz'], 'note': (
    'If not recruited in Chapter 9, she comes back as a foe in Chapter 13 at Lv 4: 3 random level-ups past her Lv 1, rolled by her '
    'growth rates (0x08018160); the Unit Planner from Lv 1 to 4 gives the same averages.')}, 'level': 4}
# The Lords promote at any level from the end of Chapter 15 (0x089F731C): the scene asks whether to change class now and promotes on
# a yes (event command 0x40), else gives the Lunar Brace (Eirika) or the Solar Brace (Ephraim), which the item check (0x080291B0) lets
# them use at any level; every other promotion item needs Lv 10 (0x080291F6).
LORDS = {1: 'Solar Brace', 2: 'Lunar Brace'}
# HP is held at 60 for every unit not an enemy, whatever its class (the stat-cap check 0x080181C8 and the level-up's 0x0802BF46: 120 for
# enemies, else 60), so Lyon's Necromancer's 80 counts only for foes (the user's call, 2026-12-05: cap at 60).
HP_CAP = 60


def personal(c):
    e = r.character_record(c)
    b = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'lck', 'con'), (r.s8(e + 0x0C + i) for i in range(8))))
    g = dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'lck'), R[e + 0x1C:e + 0x23]))
    return {'bases': b, 'growths': g, 'ranks': list(R[e + 0x14:e + 0x1C]), 'affinity': R[e + 9], 'supports': r.u32(e + 0x2C),
            'class': R[e + 5], 'level': R[e + 0xB]}


def klass(k):
    """The Blazing Blade's layout; +0x22-0x27 what promoting into the class adds (0x0802BC20 adds them to the unit, each held at the
    new class's caps), the options from the promotion table."""
    e = r.cfg['classes'] + 84 * k
    abilities = r.u32(e + 0x28)
    options = [x for x in R[PROMOTIONS + 2 * k:PROMOTIONS + 2 * k + 2] if x] + ([TRAINEE_AGAIN[k]] if k in TRAINEE_AGAIN else [])
    return {'bases': dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'con', 'mov'), R[e + 0x0B:e + 0x13])),
            'caps': dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res', 'con'), R[e + 0x13:e + 0x1A])),
            'gains': dict(zip(('hp', 'str', 'skl', 'spd', 'def', 'res'), R[e + 0x22:e + 0x28])),
            'options': options, 'promoted': bool(abilities & PROMOTED), 'trainee': bool(abilities & TRAINEE),
            # The weapons the class can use: those its ranks (+0x2C-0x33) start above 0.
            'weapons': [WEAPON_LABELS[w] for w, v in zip(WEAPONS, R[e + 0x2C:e + 0x34]) if v]
            # A dragonstone carries the Manakete lock (item attribute 0x400), which a class with the 0x40000 ability opens.
            + (['Dragonstone'] if abilities & 0x40000 else [])}


def rank(points):
    return next((letter for limit, letter in RANKS if points >= limit), None)


def support_levels():
    out = []
    for o in range(SUPPORT_LEVELS_CODE, SUPPORT_LEVELS_CODE + 0x30, 2):
        ins = struct.unpack_from('<H', R, o)[0]
        if ins >> 8 == 0x28 and ins & 0xFF > 1:
            out.append((ins & 0xFF) + 1)
    a, b, c = out
    return [c, b, a]


def main():
    names, cnames = r.character_names(), r.class_names()
    used, units = set(), []
    chapters, seen_ch = [], set()
    found = {route: joins(route) for route in ROUTES}
    for route in ROUTES:
        sid = STORY_IDS[route]
        chs = story(route)
        for _, cid, label, mode in chs:
            if cid not in seen_ch:
                seen_ch.add(cid)
                chapters.append({'id': cid, 'label': label, **({'story': sid} if mode != 'Prologue' else {})})
    chapters.append({'id': 'fe8-postgame', 'label': 'Postgame'})

    def unit(c, level, cls, join_chapter, join, story_id, auto=False):
        p = personal(c)
        kd = klass(cls)
        used.add(cls)
        bases = {s: kd['bases'][s] + p['bases'][s] for s in ('hp', 'str', 'skl', 'spd', 'def', 'res', 'con')}
        bases['lck'] = p['bases']['lck']
        bases['mov'] = kd['bases']['mov']
        if auto:
            # A record with the auto-level bit (0x08018160, from 0x08017C28): the unit starts at the character's own level (+0x0B)
            # and levels up once, for real, for each level the record is above it; below it, it just takes the character's level.
            extra = level - p['level']
            level = max(level, p['level'])
            if extra > 0:
                for s_, g in p['growths'].items():
                    bases[s_] = round(min(bases[s_] + g / 100 * extra, kd['caps'].get(s_, 30)), 2)
                join = {**join, 'note': ' '.join(x for x in (join.get('note'), f'Joins with {extra} random level-up{"s" if extra > 1 else ""} '
                                                              f"past Lv {p['level']} (the game rolls them by growth rates); shown as the average.") if x)}
        return {'id': f'fe8-{c}', **({'story': story_id} if story_id else {}), 'name': names[c], 'classId': str(cls), 'level': level,
                'joinChapter': join_chapter, 'join': join, 'affinity': AFFINITIES.get(p['affinity'], ''), 'bases': bases,
                'growths': p['growths'], 'ranks': {w: rank(v) for w, v in zip(WEAPONS, p['ranks']) if rank(v)},
                **({'returns': RETURNS[c]} if c in RETURNS else {})}

    done = set()
    for route in ROUTES:
        chs = story(route)
        for c, (i, how, with_, turn, level, cls, other, paid, auto) in sorted(found[route].items(), key=lambda x: (x[1][0], x[0])):
            shared = chs[i][3] == 'Prologue'
            if shared and c in done:
                continue
            done.add(c)
            if how == 'visit' and len(with_) > 1 and all(w in with_ for w, v in found[route].items() if v[0] < i):
                with_ = []  # anyone can visit
            notes = []
            if 'end' in other and how in ('talk', 'visit'):
                notes.append('Also joins at the end of the chapter if still alive.')
            notes += [f'Talking with {names[w]} costs {g:,} gold.' for w, g in paid.items()]
            note = NOTES.get((route, c)) or NOTES.get(c)
            if note and c in RETURNS:
                she = c == 1
                note = note.replace('levelled up for real as she leaves (RETURNS).' if she else 'levelled up for real as he leaves (RETURNS).',
                                    RETURN_TEXT.format(it='she' if she else 'he', them='her' if she else 'him', their='her' if she else 'his',
                                                       lord='Eirika' if she else 'Ephraim', weapon='Steel Sword' if she else 'Steel Lance') + '.')
                note = note.replace('), as she leaves', '); as she leaves').replace('), as he leaves', '); as he leaves')
            if note:
                notes.append(note)
            join = {'how': how, **({'with': [names[w] for w in with_]} if with_ else {}), **({'turn': turn} if turn else {}),
                    **({'note': ' '.join(notes)} if notes else {})}
            units.append(unit(c, level, cls, chs[i][1], join, None if shared else STORY_IDS[route], auto))
            if route == 'Eirika' and c == 18:
                units[-1]['alsoJoins'] = [AMELIA_AGAIN]
    for c, how in sorted(POSTGAME.items(), key=lambda x: list(POSTGAME).index(x[0])):
        p = personal(c)
        note = ' '.join(x for x in (f'{how} (Serenes Forest).', POSTGAME_NOTES.get(c)) if x)
        units.append(unit(c, p['level'], p['class'], 'fe8-postgame', {'how': 'unlock', 'note': note}, None))

    # Every class a unit can reach, with its options.
    todo = list(used)
    while todo:
        k = todo.pop()
        for o in klass(k)['options']:
            if o not in used:
                used.add(o)
                todo.append(o)
    out_classes = {}
    targets = {o for k in used for o in klass(k)['options']}
    for k in sorted(used):
        kd = klass(k)
        out_classes[str(k)] = {
            'id': str(k), 'name': cnames.get(k, f'Class {k}') + (f' ({TRAINEE_TIERS[k]})' if k in TRAINEE_TIERS else ''), 'bases': {**kd['bases'], 'lck': 0},
            'caps': {**kd['caps'], 'hp': min(kd['caps']['hp'], HP_CAP), 'lck': 30},
            **({'promoteLevel': 1, 'changeNote': f"From the end of Chapter 15, at any level: the scene there offers the change at once (0x089F731C), "
                                                 f"else the {LORDS[k]} does it later (no level check for {'Ephraim' if k == 1 else 'Eirika'}, 0x080291B0)."}
               if k in LORDS else {}),
            'weapons': kd['weapons'],
            **({'promotesTo': str(kd['options'][0]), 'promotions': [str(o) for o in kd['options']]} if kd['options'] else {}),
            **({'gains': kd['gains']} if k in targets else {}),
            # A trainee class stops at Lv 10 and promotes then (Serenes Forest; the ability bit is the game's).
            **({'maxLevel': 10, 'autoPromote': True} if kd['trainee'] else {}),
            **({'changeNote': f"{cnames[TRAINEE_AGAIN[k]]} ({TRAINEE_TIERS[TRAINEE_AGAIN[k]]}), the trainee class again, is offered at Lv 10 only "
                              "once both routes are cleared in the save (the game's code); it promotes with an item to a third version."}
               if k in TRAINEE_AGAIN else {}),
        }

    ids = {int(u['id'][4:]) for u in units}
    supports, seen = [], set()
    for c in sorted(ids):
        ptr = personal(c)['supports']
        if not ptr:
            continue
        o = r.off(ptr)
        for j in range(R[o + 21]):
            partner, start, gain = R[o + j], R[o + 7 + j], R[o + 14 + j]
            key = tuple(sorted((c, partner)))
            if partner in ids and key not in seen:
                seen.add(key)
                supports.append({'a': f'fe8-{c}', 'b': f'fe8-{partner}', 'start': start, 'perTurn': gain})

    affinities = []
    o = r.cfg['affinities']
    while R[o]:
        b = R[o:o + 8]
        affinities.append({'name': AFFINITIES[b[0]], 'atk': b[1], 'def': b[2], 'hit': b[3], 'avoid': b[4], 'crit': b[5], 'dodge': b[6]})
        o += 8
    stories = [{'id': STORY_IDS[m], 'label': STORY_LABELS[m]} for m in ROUTES]

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe8-units.py from the user's own Sacred Stones ROM. Don't edit by hand.",
        "import type { GbaAffinity, GbaChapter, GbaClass, GbaStory, GbaSupport, GbaUnit } from '../../gba/types'",
        '',
        "// The two routes after Chapter 8; a unit who joins on both is listed once per route, under one id.",
        f'export const FE8_STORIES: GbaStory[] = {js(stories)}',
        '',
        f'export const FE8_CHAPTERS: GbaChapter[] = {js(chapters)}',
        '',
        'export const FE8_UNITS: GbaUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE8_CLASSES: Record<string, GbaClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_classes.items()],
        '}',
        '',
        '// Each pair once: its starting points and the points it gains each turn the two spend side by side.',
        'export const FE8_SUPPORTS: GbaSupport[] = [',
        *[f'  {js(s)},' for s in supports],
        ']',
        '',
        f'export const FE8_SUPPORT_LEVELS = {js(support_levels())}',
        '',
        '// What each affinity adds per support level (Atk, Def, Hit, Avoid, Crit, Dodge), before the halving.',
        f'export const FE8_AFFINITIES: GbaAffinity[] = {js(affinities)}',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(out_classes)} classes, {len(supports)} supports, levels {support_levels()} -> {OUT}')


if __name__ == '__main__':
    main()
