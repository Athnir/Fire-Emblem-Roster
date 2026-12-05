"""
Build src/data/fe4/fe4Units.ts from the user's own Genealogy of the Holy War ROM (see data-raw/fe4/README.md): the playable
units of both generations, the children whose stats come from their parents, classes and holy blood.

Run: python scripts/build-fe4-units.py   (FE4_ROM and FE4_PATCH override where the ROM and the name patch are)
"""
import json
import os

import fe4_events as ev
from fe4_names import character_names, class_names, item_names, place
from fe4_rom import R
from fe4_units import SKILL_BITS, classes, holy_bloods, love, mothers, people, promotion, skill_mask

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe4', 'fe4Units.ts')
STATS = ('hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res')
WEAPONS = ('sword', 'lance', 'axe', 'bow', 'staff', 'fire', 'thunder', 'wind', 'light', 'dark')
RANKS = {0: 'A', 1: 'B', 2: 'C'}
# The second generation starts with the slot ids after the first's (the substitutes and children share theirs).
GEN2_FIRST_ID = 25
# What the scripts' triggers don't say in a way the reader can name: Serenes Forest's recruitment page, unless a routine is named.
NOTES = {
    # Chapter 2's arena (its chapter data's +4): the first list, for a weapon whose minimum range is under 2, ends with him, seventh
    # of seven; beating him sets the flag whose castle triggers put him in your army ($84:B5C3 raises the win, trigger 1E).
    'Chulainn': "Beat him in the arena: he's the seventh and last match for a unit fighting with anything but a bow.",
    'Beowolf': 'Anyone can talk to him; he asks to be paid 10,000 gold (Serenes Forest).',
    # Seizing Mergen sets Chapter 7's flag 1; army 2's next phase runs scene 0xFD, and your next phase scene 0xFF (53 2500 00), which
    # tests flag 0x2B (Ares's death) and 0x2D (Javarro's, the Lv 20 Ranger who arrives the enemy phase before) and skips putting him
    # in your army if either is set ($B2:8EAA).
    'Ares': ('At the start of your phase after Mergen is seized (once the enemy phase after it passes), only if he and Javarro are '
             'both still alive then: if either has fallen, the scene leaves him out of your army.'),
    # Ch.1's talk table offers Sigurd's talk under flag 4, which the opening closes and scene 0x23 opens again once Genoa is seized.
    'Ayra': "Sigurd's talk with her opens only once Genoa is seized.",
    # Scene 0x152 (seizing Lutetia) tests Ch.9's flag 0 (Cappadocia seized) and 0x24 (Hannibal's death): either set skips the
    # placement ($B1:D851).
    **{n: 'Only if Lutetia is seized before Cappadocia and Hannibal is alive: otherwise the scene places neither.' for n in
       ('Coirpre', 'Charlot')},
    'Hannibal': 'Coirpre or Charlot, who talks to him, joins only if Lutetia is seized before Cappadocia with him alive.',
    # Ch.6's four talks with the brothers share event flag 29 (0x1D): either talk sets it, and the talk table offers both only while
    # it's clear ($86:8294), so once one has joined the other can't be talked to; the brothers share slot 6.
    'Iuchar': "Only one of Iuchar and Iucharba joins: talking to either closes the other's talk (both talks share one event flag).",
    'Iucharba': "Only one of Iuchar and Iucharba joins: talking to either closes the other's talk (both talks share one event flag).",
    # Chapter 9's opening closes both talks; it opens Leif's only under 46 checks for Leif and Finn, and scene 0x14D opens
    # Seliph's at the start of Thracia's phase once Travant is defeated after Leif's talk (the Armory's Chapter 9 says the same).
    'Altena': ('Leif must talk to her first (that talk opens only if Leif and Finn are both in your army as the chapter starts): '
               'she withdraws into Thracia and Travant comes out. Once Travant is defeated she comes back out at the start of '
               "Thracia's next phase, and Seliph can talk to her (or she to him)."),
    # One of the first generation who comes back (the look-over's fe4-finn): the Armory's Chapter 7 and 8 maps force him.
    'Finn': "Back for the second generation: Chapter 7 places him in your army with Leif and Nanna, forced in Chapters 7 and 8 (the chapters' scripts).",
    # A chapter's turn count starts at 0 ($80:AF24); a new turn adds one and starts with your phase, phase 0 ($81:A911); a
    # turn block runs when the turn and phase the game sends as a phase begins match ($81:A9A6, $86:9C1D).
    **{n: 'Arrives as your turn 2 begins, right after the first enemy phase.' for n in ('Dew', 'Edain')},
    **{n: 'Arrives as your turn 3 begins.' for n in ('Oifey', 'Tristan', 'Deimne', 'Diarmuid', 'Lester')},
}
UNCONFIRMED = {}
# When units leave and come back (the Roster's rule: shown, and blank under the spoiler block): the scenes' and openings' event
# command 66 takes a unit off the map, 49 and 53 put one back.
AWAY = {
    # Scene 0x73, run by seizing Madino (66 1000): never playable again.
    'Deirdre': ['Taken off the map when Madino is seized in Ch.3, and never back.'],
    # Ch.4's opening (66 0600, 66 1100, 66 0500).
    'Quan': ["Taken off the map by Ch.4's opening, and never back."],
    'Ethlyn': ["Taken off the map by Ch.4's opening, and never back."],
    'Finn': ["Taken off the map by Ch.4's opening; back in Ch.7 (scene 0xF6)."],
    # Ch.10's opening (66 2B00); in the Final Chapter Seliph's talk (scene 0x198, opened once Manfroy is defeated) or Julius's defeat
    # (scene 0x1A0) brings her back (53 2B00 00).
    'Julia': ["Taken off the map by Ch.10's opening; back in the Final Chapter when Seliph talks to her (once Manfroy is defeated) "
              'or once Julius is defeated.'],
}
# The story's choices of who joins, which the Roster lets you pick.
CHOICES = [
    {'id': 'fe4-iuchar', 'chapter': 'fe4-6', 'question': 'Which brother did Larcei (or Creidne) talk to first?',
     'options': [{'label': 'Iuchar', 'units': ['Iuchar']}, {'label': 'Iucharba', 'units': ['Iucharba']}]},
]
# Leadership the game gives two children when it makes them ($84:835E Seliph, $84:8387 Altena); the rest have none.
CHILD_LEADERSHIP = {'Seliph': 2, 'Altena': 3}
# Seliph's holy blood isn't worked out from his parents: $84:835E sets it.
FIXED_BLOOD = {'Seliph': [{'blood': 'Baldr', 'level': 'major'}, {'blood': 'Naga', 'level': 'minor'}]}
# Rings (item ids 0x6A-0x79, 10 bytes): +5 picks the stat a ring raises ($84:F1E8; +5 to a stat after its cap, Mov +3 for the
# Leg Ring, $84:9B1D-$84:9D61); +8 and +9 are skill bits ($87:A2EF, table $87:A280). Rings work from anywhere in the inventory
# and two of the same don't stack.
RING_STAT = {1: ('spd', 5), 2: ('mag', 5), 3: ('str', 5), 4: ('def', 5), 5: ('res', 5), 6: ('mov', 3), 7: ('skl', 5)}
RING_SKILLS = {(0, 0x01): 'Steal', (0, 0x08): 'Miracle', (0, 0x10): 'Critical', (0, 0x20): 'Renewal', (0, 0x40): 'Paragon',
               (1, 0x01): 'Recover', (1, 0x02): 'Bargain', (1, 0x04): 'Return', (1, 0x08): 'Pursuit', (1, 0x10): 'Canto'}
CHAPTER_LABELS = ['Prologue'] + [f'Ch.{n}' for n in range(1, 11)] + ['Final']
TALKS = (0x04, 0x15, 0x16)


def joins(persons):
    """{id: (chapter, how, with ids, turn, flag)}: the first chapter each playable unit joins in, read from the event scripts
    (see data-raw/fe4/README.md). A unit the opening puts on the map, or moves to your army, starts the chapter there; one a talk's
    scene does joins by that talk; one a turn block's scene does joins on that turn (or, a block on any turn under a flag, once
    the flag is set). A first-generation unit nothing brings in starts in the home castle (Arden)."""
    found = {}

    def placed(scene_cmds):
        return [x[1] | x[2] << 8 for op, x in scene_cmds if op in ev.INLINE_OPS and x
                and (x[0] == 0x49 or (x[0] == 0x53 and len(x) > 3 and x[3] == 0))]

    for ch, (bank, opening, _) in sorted(ev.chapter_headers().items()):
        triggers, blocks = ev.event_table(ch)
        for _, op, a in ev.script(bank, opening):
            for i in placed(ev.action_scene((op, a))) + ([a[0] | a[1] << 8] if op in (0x49, 0x53) else []):
                if i in persons:
                    found.setdefault(i, (ch, 'start', [], None, None))
        for t in triggers:
            for i in placed(ev.action_scene(t['action'])):
                if i not in persons:
                    continue
                a = t['args']
                if t['op'] in TALKS:
                    speaker = a[0] | a[1] << 8
                    found.setdefault(i, (ch, 'talk', [] if speaker == 0xFFFF else [speaker], None, None))
                else:
                    found.setdefault(i, (ch, 'event', [], None, ('trigger', t['op'], bytes(a))))
        for b in blocks:
            for i in placed(ev.action_scene((b['op'], b['args']))):
                if i not in persons:
                    continue
                turn = b['turn'][1][0] if b['turn'] and b['turn'][0] == 0x21 and b['turn'][1][0] > 0 else None
                # A block on any turn under a flag runs at the start of its phase once the flag is set ($81:A9A6 sends the turn and
                # phase as a phase begins): your next phase (0), or another army's.
                phase = b['turn'][1][1] if b['turn'] and b['turn'][0] == 0x21 and turn is None else None
                flag = b['flags'][0][1][0] if b['flags'] else None
                found.setdefault(i, (ch, 'event', [], turn, ('flag', flag, triggers, phase) if flag is not None else None))
    for i, p in persons.items():
        if i not in found and i < GEN2_FIRST_ID:
            found[i] = (0, 'start', [], None, None)
    return found


def condition_text(ch, cond, unit_name):
    """What brings a unit in, in words, from the trigger behind it: a castle seized, a castle entered, the arena."""
    if not cond:
        return None
    if cond[0] == 'flag':
        _, flag, triggers, phase = cond
        setter = next((t for t in triggers if t['flag'] == flag), None)
        if not setter:
            return None
        base = condition_text(ch, ('trigger', setter['op'], bytes(setter['args'])), unit_name)
        if base and base.startswith('once ') and phase is not None:
            whose = 'your next phase' if phase == 0 else f"army {phase}'s next phase"
            return f'at the start of {whose} after {base[5:]}'
        return base
    _, op, a = cond
    places = {lid: place(ev.place_names()[name]) for lid, kind, name, _, _ in ev.locations(ch) if kind == 0}
    if op == 0x02 and a[2] in places:
        return f'once {places[a[2]]} is seized'
    if op == 0x07 and a[2] in places:
        return f'when {unit_name(a[0] | a[1] << 8)} enters {places[a[2]]}'
    if op == 0x0B:
        return f'when {unit_name(a[0] | a[1] << 8)} reaches a spot on the map'
    return None


def main():
    names, cnames = character_names(), class_names()
    persons, jobs, bloods = people(), classes(), holy_bloods()

    def class_bases(j):
        b = jobs[j]['bases']
        return {**b, 'lck': 0}

    used = set()
    units = []
    by_slot = {}
    unit_of = {}
    for i, p in persons.items():
        name = names[p['name_index']]
        # Finn's second-generation record is empty (level 0): he carries on as he ended the first.
        if p['kind'] == 'fixed' and p['level'] == 0:
            continue
        gen = 1 if i < GEN2_FIRST_ID else 2
        used.add(p['class'])
        unit = {'id': f'fe4-{i}', 'name': name, 'generation': gen, 'classId': str(p['class']), 'level': p['level']}
        # Each character has their own promotion (0x3833C): Dalvin's Sword Fighter becomes a Forester, Larcei's a Swordmaster.
        promo = promotion(i)
        if promo != 0xFF and promo != p['class']:
            unit['promotesTo'] = str(promo)
            used.add(promo)
        if p['kind'] == 'fixed':
            cb = class_bases(p['class'])
            unit.update({
                'role': 'fixed',
                **({'female': True} if p['female'] else {}),
                # HP is the unit's own; the rest are the class's bases plus the unit's own (Luck has no class base).
                'bases': {s: p['personal'][s] if s == 'hp' else cb[s] + p['personal'][s] for s in STATS},
                'personal': {s: p['personal'][s] for s in STATS},
                'growths': {s: p['growths'][s] for s in STATS},
                'blood': [{'blood': b, 'level': lv} for b, lv in p['blood']],
                'skills': p['skills'], 'gold': p['gold'],
                **({'leadership': p['leadership']} if p['leadership'] else {}),
                **({'protection': p['protection']} if p['protection'] else {}),
            })
        else:
            # A child's stats and growths come from the parent of their own sex (+8); +0x0B picks the parent for holy blood
            # and items ($87:A869, $87:A9FB, $87:AA39). The mask says which of the parents' skills can pass ($87:A8E1).
            mask = skill_mask(i)
            unit.update({'role': 'child', **({'female': True} if p['female'] else {}),
                         'mainParent': 'father' if p['main_father'] else 'mother',
                         'inheritable': [name for (b, bit), name in SKILL_BITS.items() if mask[b] & bit]})
            if name in CHILD_LEADERSHIP:
                unit['leadership'] = CHILD_LEADERSHIP[name]
            if name in FIXED_BLOOD:
                unit['blood'] = FIXED_BLOOD[name]
        if gen == 2:
            by_slot.setdefault(p['slot'], []).append(unit)
            unit['slot'] = p['slot']
        units.append(unit)
        unit_of[i] = unit

    # How and when each joins.
    def unit_name(i):
        return unit_of[i]['name'] if i in unit_of else f'unit {i}'

    for i, (ch, how, with_, turn, cond) in joins(persons).items():
        if i not in unit_of:
            continue
        unit = unit_of[i]
        unit['joinChapter'] = f'fe4-{ch}'
        join = {'how': how}
        if with_:
            join['with'] = [unit_name(w) for w in with_]
        if turn:
            join['turn'] = turn
        note = condition_text(ch, cond, unit_name)
        if note:
            join['note'] = f'Joins {note}.'
        unit['join'] = join

    # Children and the substitutes for them, by the game's mothers' table ($83:8993); a second-generation unit sharing a
    # child's slot is that child's substitute. A mother the love table lets only one man win (Deirdre, Ethlyn) has him.
    by_name = {u['name']: u for u in units}
    loves = love()
    for mother, kids in mothers().items():
        possible = [m for (w, m), (start, _) in loves.items() if w == mother and start is not None and start >= 499]
        for kid in kids:
            child = unit_of[kid]
            child['mother'] = unit_of[mother]['id']
            if len(possible) == 1:
                child['father'] = unit_of[possible[0]]['id']
            for u in by_slot[child['slot']]:
                if u is not child:
                    u['role'] = 'substitute'
                    u['substituteFor'] = child['id']
    # A talk with a child is a talk with their substitute when she had none: name both ("Patty / Daisy").
    pair_name = {}
    for u in units:
        if u['role'] == 'substitute':
            child = next(c['name'] for c in units if c['id'] == u['substituteFor'])
            pair_name[child] = pair_name[u['name']] = f"{child} / {u['name']}"
    for u in units:
        if u.get('join', {}).get('with'):
            u['join']['with'] = [pair_name.get(n, n) for n in u['join']['with']]
        if u['name'] in NOTES:
            u['join']['note'] = ' '.join(filter(None, [u['join'].get('note'), NOTES[u['name']]]))
        if u['name'] in UNCONFIRMED:
            u['unconfirmed'] = UNCONFIRMED[u['name']]
        if u['name'] in AWAY:
            u['away'] = AWAY[u['name']]
    choices = [{**c, 'options': [{**o, 'units': [by_name[n]['id'] for n in o['units']]} for o in c['options']]} for c in CHOICES]

    # Love ($83:850F, $83:8738): each mother's start and gain per player phase with each man, and the talks that add to it (event
    # command 0x60 in a scene: woman, man, points; $86:9519).
    out_love = []
    for (w, m), (start, growth) in sorted(loves.items()):
        if w in unit_of and m in unit_of and start is not None:
            out_love.append({'woman': unit_of[w]['id'], 'man': unit_of[m]['id'], 'start': start, 'growth': growth})
    talks = {}
    for n in range(ev.SCENE_COUNT):
        for op, a in ev.scene_commands(n):
            if op == 0x60 and len(a) >= 5:
                w, m, pts = a[0] | a[1] << 8, a[2] | a[3] << 8, a[4] - 256 if a[4] > 127 else a[4]
                if w in unit_of and m in unit_of:
                    talks[(w, m, pts)] = None
    out_talks = [{'woman': unit_of[w]['id'], 'man': unit_of[m]['id'], 'points': pts} for w, m, pts in talks]

    # Rings.
    inames = item_names()
    out_rings = []
    for iid in range(0x6A, 0x7A):
        from fe4_rom import ITEM_POINTERS, u16
        e = ITEM_POINTERS + u16(ITEM_POINTERS + 2 * iid)
        stat = RING_STAT.get(R[e + 5])
        skills = [nm for (b, bit), nm in RING_SKILLS.items() if R[e + 8 + b] & bit]
        out_rings.append({'id': str(iid), 'name': inames[iid], **({'stat': stat[0], 'amount': stat[1]} if stat else {}),
                          **({'skills': skills} if skills else {})})

    out_classes = {}
    for j in sorted(used):
        c = jobs[j]
        out_classes[str(j)] = {
            'id': str(j), 'name': cnames[j], 'mov': c['mov'], 'flier': c['flier'],
            'bases': class_bases(j),
            'ranks': {w: RANKS[r] for w, r in zip(WEAPONS, c['ranks']) if r in RANKS},
            **({'skills': c['skills']} if c['skills'] else {}),
            # The level a unit needs to promote into it ($87:A438): 20 for every promoted class.
            **({'promoteLevel': c['promote_level']} if c['promote_level'] > 1 else {}),
        }

    out_bloods = [{'id': b['name'], 'name': b['name'], 'weaponType': WEAPONS[b['weapon_type']], 'weapon': inames[b['weapon']],
                   'growths': {s: b['growths'][s] for s in STATS}} for b in bloods]

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe4-units.py from the user's own Genealogy of the Holy War ROM. Don't edit by hand.",
        "import type { Fe4Blood, Fe4Chapter, Fe4Choice, Fe4Class, Fe4Love, Fe4Ring, Fe4Unit } from '../../genealogy/types'",
        '',
        f"export const FE4_CHAPTERS: Fe4Chapter[] = {js([{'id': f'fe4-{n}', 'label': label} for n, label in enumerate(CHAPTER_LABELS)])}",
        '',
        'export const FE4_UNITS: Fe4Unit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE4_CLASSES: Record<string, Fe4Class> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_classes.items()],
        '}',
        '',
        '// Each holy blood\'s growth bonuses (doubled for major blood).',
        'export const FE4_BLOODS: Fe4Blood[] = [',
        *[f'  {js(b)},' for b in out_bloods],
        ']',
        '',
        "// The story's choices of who joins.",
        'export const FE4_CHOICES: Fe4Choice[] = [',
        *[f'  {js(c)},' for c in choices],
        ']',
        '',
        "// The first generation's love: each mother's start and gain per player phase with each man she can marry, and the talks.",
        'export const FE4_LOVE: Fe4Love = {',
        '  pairs: [',
        *[f'    {js(x)},' for x in out_love],
        '  ],',
        '  talks: [',
        *[f'    {js(x)},' for x in out_talks],
        '  ],',
        '}',
        '',
        '// Rings: carried anywhere, a stat ring adds to the stat past its cap; two of the same don\'t stack.',
        'export const FE4_RINGS: Fe4Ring[] = [',
        *[f'  {js(r)},' for r in out_rings],
        ']',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(out_classes)} classes, {len(out_bloods)} holy bloods, {len(out_love)} love pairs, '
          f'{len(out_talks)} love talks, {len(out_rings)} rings -> {OUT}')


if __name__ == '__main__':
    main()
