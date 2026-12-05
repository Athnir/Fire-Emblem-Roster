"""
Build src/data/fe3/fe3Units.ts from the user's own Mystery of the Emblem ROM (see data-raw/fe3/README.md): the playable units of both
books, when and how they join, their classes and promotions, and the supports.

Run: python scripts/build-fe3-units.py   (FE3_ROM and FE3_PATCHES override where the ROM and the name patch are)
"""
import json
import os

import fe3_names as fn
import fe3_rom as r
from class_weapons import fe3_class_weapons, fe3_on_foot
from fe3_joins import BOOKS, CHARACTERS, joins

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe3', 'fe3Units.ts')
R = r.R
# 9 bytes per class ($83:DD6E reads them): Str, Skl, Spd, Mov, Def, Res, the EXP it's worth, weapon level, HP.
CLASSES = 0x88906C
# [from class][to class] pairs ended by FF ($83:FD2B): what a promotion item changes a class into.
PROMOTIONS = 0x83FDE0
# The level-up code ($83:BAF5 and on) holds every stat at 20 and HP at 52.
CAP, HP_CAP = 20, 52
STATS = ['hp', 'str', 'skl', 'spd', 'lck', 'wlv', 'def', 'res', 'mov']
# Knights on foot: a mounted class's units get off indoors, and a record placed in a castle has the dismounted class (Knight 5 or 6) with
# the class it rides as at +6 (the unit record's "class it changes into"; a Manakete's dragon there). Their stats are given mounted.
DISMOUNTED = {5, 6}
# Book 2's Final Chapter in its four parts, as the Armory names them (the user's call, 2026-11-26, fe3-final).
FINAL = {41: 'Final Ch. (part 1)', 42: 'Final Ch. (part 2)', 43: 'Final Ch. (part 3)', 44: 'Final Ch. (part 4)'}
# What the scripts leave to the player: what each one checks (cited so), else in Serenes Forest's words (its recruitment page).
NOTES = {
    # Each village's script ($8C:849F, $8C:84B7) writes metatile 8 (Blocked, no unit enters) onto the other's tile ($8C:84B0, $8C:84C8).
    (1, 37): 'Visiting this village shuts the other: Arran or Samson, not both (its script walls off the other village).',
    (1, 38): 'Visiting this village shuts the other: Arran or Samson, not both (its script walls off the other village).',
    (1, 30): 'Her talk with Marth needs Maria in your army (its script checks).',
    # Ch.11's opening loads them only with Minerva in your army ($8C:AFEE).
    (1, 28): "Only if Minerva is in your army (Ch.11's opening loads her only then).",
    (1, 47): "Only if Minerva is in your army (Ch.11's opening loads her only then).",
    (1, 42): 'Her village needs Minerva in your army (its script checks).',
    # Ch.6's opening ($8C:BBAE) places him as a foe only while flag 6 is clear: Julian's talk in Ch.5 sets it ($8B:8C3B), and so does
    # his fall there (the program's death flags, $83:BFD0). Ch.6's talk with Julian ($8B:8BF4) recruits him.
    (2, 7): "If Julian doesn't recruit him in Ch.5 and he isn't defeated there, he's back in Ch.6 as a foe, and a talk with Julian "
            'recruits him.',
    # No talk: her area event ($8B:8585, Marth stopping before her room) runs only once flag 2 is clear, which only the branch for all
    # twelve shards of the event at (19, 24) clears ($8B:850B, the shards counted over the army and storage). That tile is a floor,
    # not an altar.
    (2, 48): 'Joins when Marth reaches her room in Ch.14, once he has made the Starsphere there (all twelve star shards in your army; '
             'its script checks).',
    # Ch.17's death events for Samson and the ten soldiers set flag 18, which ends her talk.
    (2, 128): "Only if Samson and all the Gra soldiers survive (any one's fall ends her talk: Ch.17's death events).",
    # Ch.8's opening loads the foe Jeorge only while flag 16 is clear ($8C:BA65); his death as a foe Sniper in Ch.5 sets it ($8B:8843).
    (2, 32): "Only if he wasn't defeated in Ch.5, where he's a foe (Ch.8's opening loads him only then).",
    # Ch.16's opening loads Astram only while flag 17, the program's for his fall in Book 2, is clear ($8C:BA76, $83:BFD0); he's a foe in
    # Ch.7, 8 and 9.
    (2, 43): "Only if he wasn't defeated in Ch.7, 8 or 9, where he's a foe (Ch.16's opening loads him only then), and with Jeorge, "
             'who talks to him, in your army.',
    # Ch.19's opening closes his village at (26, 22) with SET_TILE when flag 24, his fall's, is set ($8C:BBC4); he's a foe in Ch.18.
    (2, 22): "Only if he wasn't defeated in Ch.18, where he's a foe (Ch.19's opening closes his village then).",
    # Ch.6's foe ($89:A38D) carries Navarre's name and portrait until the talk swaps in Samuel ($88:8B28).
    (2, 112): "Shown as Navarre, with Navarre's portrait, until the talk.",
}
# Xane, name id 0x28: the menu offers him alone the Transform command ($83:E5EE and the other menu checks), the EXP routine gives him
# none while he's in any class but his own Commando (class 0x14, $83:AD13), and no promotion item works on him ($83:EFB9). How long a
# Transform lasts and what it copies weren't traced: Fire Emblem Wiki's, credited.
XANE = 0x28
XANE_TRAIT = ("Transform: next to an ally, Xane takes on its class and stats for a while (Fire Emblem Wiki: 7 to 10 turns, keeping his "
              "own HP); the menu offers the command to him alone. While in any class but his own Commando he gains no EXP, and no "
              "promotion item works on him (both the game's code).")
# Merric, name id 0x11: the promotion items' handler ($83:D3B8) checks his name first, takes his Mage bases off ($93:D9FF), makes him
# class 0x1B, a Bishop of his own ($83:D3D5), puts its bases on ($93:D951) and sets Lv 1, skipping the HP and weapon-level lift
# ($83:FD2B). His Mage is a class of its own here, promoting to it.
MERRIC, MAGE, MERRIC_BISHOP = 0x11, 0x19, 0x1B
MERRIC_MAGE = 'merric-25'
# What a unit carries changes its growths at each level-up ($83:BD75, each of the eight rolls): the Starsphere (0x7E) +30 to every
# growth; each star shard (0x6E-0x78) its row of $83:BDCC (Str, Def, Skl, Spd, Lck, Res, HP, Wlv, signed); Capricorn (0x79) has a row
# but the check before the table ($83:BD88: CMP #$0079 / BCS) skips it. Where each turns up (the Armory's maps, from the ROM): the
# Starsphere in Book 1's Ch.15 chest, made in Book 2's Ch.14 from the twelve shards ($8B:849E), the shards over Book 2.
STARSPHERE, SHARDS, SHARD_TABLE = 0x7E, range(0x6E, 0x7A), 0x83BDCC
SHARD_COLUMNS = ['str', 'def', 'skl', 'spd', 'lck', 'res', 'hp', 'wlv']
HELD_FROM = {0x7E: {'book1': 15, 'book2': 34}, 0x6E: 26, 0x6F: 32, 0x70: 30, 0x71: 23, 0x72: 25, 0x73: 26, 0x74: 28, 0x75: 29,
             0x76: 26, 0x77: 27, 0x78: 28, 0x79: 29}


def held_growths():
    """The Starsphere and the star shards: what each adds to a carrier's growths, whether the game uses it, and from which chapter of
    each book it can be had."""
    names = fn.item_names()
    o = r.lo(SHARD_TABLE)
    assert R[r.lo(0x83BD88):r.lo(0x83BD88) + 4] == bytes([0xC9, 0x79, 0x00, 0xB0]), 'Capricorn skipped'
    out = [{'id': 'starsphere', 'name': names[STARSPHERE], 'growths': {s: 30 for s in SHARD_COLUMNS},
            'from': {b: f'fe3-{b[-1]}-{n}' for b, n in HELD_FROM[STARSPHERE].items()}}]
    for i in SHARDS:
        row = [v - 256 if v >= 128 else v for v in R[o + 8 * (i - 0x6E):o + 8 * (i - 0x6E) + 8]]
        e = {'id': names[i].lower(), 'name': names[i], 'growths': {s: v for s, v in zip(SHARD_COLUMNS, row) if v},
             'from': {'book2': f'fe3-2-{HELD_FROM[i]}'}}
        if i >= 0x79:
            e['works'] = False
        out.append(e)
    return out


def personal(char):
    """17 bytes ($83:DD6E): +0 Str, +1 Skl, +2 Spd, +4 Def, +5 Res, added to the class's; +3 Luck, +6 HP, +7 weapon level, the
    character's own (0xFF: the class's); +8 1 for a woman; +9-+16 growths: Str, Skl, Spd, Lck, Def, Res, HP, weapon level."""
    o = r.lo(CHARACTERS + 17 * char)
    b = R[o:o + 17]
    return {'add': {'str': b[0], 'skl': b[1], 'spd': b[2], 'def': b[4], 'res': b[5]}, 'lck': b[3], 'hp': b[6], 'wlv': b[7],
            'growths': dict(zip(('str', 'skl', 'spd', 'lck', 'def', 'res', 'hp', 'wlv'), b[9:17]))}


def klass(k):
    b = R[r.lo(CLASSES + 9 * k):r.lo(CLASSES + 9 * k) + 9]
    return {'str': b[0], 'skl': b[1], 'spd': b[2], 'mov': b[3], 'def': b[4], 'res': b[5], 'wlv': b[7], 'hp': b[8]}


def promotions():
    out, a = {}, PROMOTIONS
    while r.u8(a) != 0xFF:
        out[r.u8(a)] = r.u8(a + 1)
        a += 2
    return out


def label(n):
    return FINAL.get(n) or f'Ch.{n if n <= 20 else n - 20}'


def main():
    names, cnames = fn.character_names(), fn.class_names()
    promo = promotions()
    units, chapters, used = [], [], set()
    for book in BOOKS:
        sid = f'book{book}'
        chapters += [{'id': f'fe3-{book}-{n}', 'label': label(n), 'story': sid} for n in BOOKS[book]]
        for k, (n, how, with_, turn, level, cls, u, starts) in sorted(joins(book).items(), key=lambda x: (x[1][0], x[1][6]['char'])):
            alt = R[r.lo(u['at']) + 6]
            dismounted = cls in DISMOUNTED and alt != 0xFF
            if dismounted:
                cls = alt
            p, c = personal(u['char']), klass(cls)
            used.add(cls)
            bases = {s: c[s] + p['add'][s] for s in p['add']}
            bases.update({'lck': p['lck'], 'hp': c['hp'] if p['hp'] == 0xFF else p['hp'], 'wlv': c['wlv'] if p['wlv'] == 0xFF else p['wlv'],
                          'mov': c['mov']})
            notes = []
            foe = u.get('replaces') if how == 'talk' else None
            if foe:
                # A talk's swap keeps the foe unit's HP and max HP ($87:87F0 reads both, $87:881D writes them): only Navarre's two
                # records differ (19 as a foe, 20 his own).
                pf = personal(foe['char'])
                foe_hp = klass(foe['class'])['hp'] if pf['hp'] == 0xFF else pf['hp']
                if foe_hp != bases['hp']:
                    notes.append(f"Joins with the HP and max HP of the foe unit the talk replaces, {foe_hp}, not the {bases['hp']} of "
                                 'his own record (the swap keeps both).')
                    bases['hp'] = foe_hp
            if starts:
                notes.append(f'{names[k]} starts the talk.')
            if dismounted:
                notes.append(f'Joins on foot, indoors (a {cnames[R[r.lo(u["at"]) + 1]]}); shown mounted, as a {cnames[cls]}.')
            if (book, k) in NOTES:
                notes.append(NOTES[(book, k)])
            join = {'how': how, **({'with': [names[w] for w in with_]} if with_ else {}), **({'turn': turn} if turn else {}),
                    **({'note': ' '.join(notes)} if notes else {})}
            units.append({'id': f'fe3-{book}-{k}', 'story': sid, 'name': names[k],
                          'classId': MERRIC_MAGE if k == MERRIC and cls == MAGE else str(cls), 'level': level,
                          'joinChapter': f'fe3-{book}-{n}', 'join': join, 'bases': {s: bases[s] for s in STATS},
                          'growths': p['growths'], 'ranks': {}, **({'traits': [XANE_TRAIT]} if k == XANE else {})})

    for k in list(used):
        if k in promo:
            used.add(promo[k])
    # Merric's own promotion ($83:D3B8): the handler's check of his name, then class 0x1B.
    d3 = R[r.lo(0x83D3B8):r.lo(0x83D3B8) + 0x30]
    assert bytes([0xC9, MERRIC]) in d3 and bytes([0xA9, MERRIC_BISHOP]) in d3, d3.hex()
    used.add(MERRIC_BISHOP)
    # The weapons each class can use: those whose item lists name it ($83:EE68; scripts/class_weapons.py), and what a mounted class
    # gets off as indoors ($93:D9BD).
    weapons = fe3_class_weapons()
    on_foot, _women = fe3_on_foot()

    def foot_note(k):
        if k not in on_foot:
            return {}
        man, woman = on_foot[k]
        who = cnames.get(man) if man == woman or weapons[man] == weapons[woman] else f"{cnames.get(man)} (a woman: {cnames.get(woman)})"
        return {'weaponsNote': f"indoors on foot, as a {who}: {', '.join(weapons[man])}"}

    classes = {}
    for k in sorted(used):
        c = klass(k)
        classes[str(k)] = {'id': str(k), 'name': cnames.get(k, f'Class {k}'), 'bases': {s: c[s] for s in ('hp', 'str', 'skl', 'spd', 'wlv',
                                                                                                           'def', 'res', 'mov')},
                           'caps': {**{s: CAP for s in ('str', 'skl', 'spd', 'lck', 'wlv', 'def', 'res')}, 'hp': HP_CAP},
                           **({'promotesTo': str(promo[k])} if k in promo else {}), 'weapons': weapons[k], **foot_note(k)}
    # Merric's Mage, promoting to his own Bishop: its bases on his Mage's off (Str, Skl, Spd, Def, Res; Mov the class's), and HP and
    # the weapon level kept as they were.
    mage, mine = klass(MAGE), klass(MERRIC_BISHOP)
    classes[MERRIC_MAGE] = {**classes[str(MAGE)], 'id': MERRIC_MAGE, 'promotesTo': str(MERRIC_BISHOP),
                            'changeNote': "His promotion item makes him a Bishop of a class of his own (the game's code checks his name): "
                                          "its bases replace his Mage's, and HP and the weapon level aren't lifted."}
    classes[str(MERRIC_BISHOP)]['gains'] = {**{s: mine[s] - mage[s] for s in ('str', 'skl', 'spd', 'def', 'res')}, 'hp': 0, 'wlv': 0}
    classes[str(MERRIC_BISHOP)].pop('promotesTo', None)

    # The supports ($88:CD31): [giver name id][receiver name id][bonus], for the books' units who are both there.
    bonuses = []
    for book in BOOKS:
        ids = {int(u['id'].split('-')[2]) for u in units if u['story'] == f'book{book}'}
        for giver, receiver, bonus in r.supports():
            if giver in ids and receiver in ids:
                bonuses.append({'giver': f'fe3-{book}-{giver}', 'receiver': f'fe3-{book}-{receiver}', 'bonus': bonus})

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe3-units.py from the user's own Mystery of the Emblem ROM, with names from the translation",
        "// patch. Don't edit by hand.",
        "import type { GbaChapter, GbaClass, GbaHeldGrowth, GbaStory, GbaSupportBonus, GbaUnit } from '../../gba/types'",
        '',
        '// Each book is its own army.',
        "export const FE3_STORIES: GbaStory[] = [{\"id\": \"book1\", \"label\": \"Book 1\"}, {\"id\": \"book2\", \"label\": \"Book 2\"}]",
        '',
        f'export const FE3_CHAPTERS: GbaChapter[] = {js(chapters)}',
        '',
        'export const FE3_UNITS: GbaUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE3_CLASSES: Record<string, GbaClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in classes.items()],
        '}',
        '',
        '// With the giver within 3 steps, the receiver gets the bonus to hit, avoid, crit and crit avoid.',
        'export const FE3_SUPPORT_BONUSES: GbaSupportBonus[] = [',
        *[f'  {js(b)},' for b in bonuses],
        ']',
        '',
        "// What a carried Starsphere or star shard adds to the growths at each level-up ($83:BD75, the rows at $83:BDCC).",
        'export const FE3_HELD_GROWTHS: GbaHeldGrowth[] = [',
        *[f'  {js(h)},' for h in held_growths()],
        ']',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(classes)} classes, {len(bonuses)} support bonuses -> {OUT}')


if __name__ == '__main__':
    main()
