"""
Build src/data/fe11/fe11Units.ts from the user's own Shadow Dragon dump (data-raw/fe11/rom, from scripts/fe11_extract.py; see
data-raw/fe11/README.md): who joins, where and how (scripts/fe11_joins.py), their bases, growths and weapon ranks, and the classes.

Run: python scripts/build-fe11-units.py
"""
import json
import os
import re

import fe11_data as D
from fe11_joins import chapter_id, chapter_label, decoy_checks, gaiden, joins, story

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe11', 'fe11Units.ts')
STATS = ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res']
WEAPONS = ['sword', 'lance', 'axe', 'bow', 'tome', 'staff']
PERSON, JOB = 80, 92
# The class's name where the English text spells it with glyphs it can't show.
NAMES = {'JID_SWORDMASTER': 'Swordmaster', 'JID_SWORDMASTER_F': 'Swordmaster'}
# The reclass sets are the class records' +0x34 (1 male A, 2 male B, 3 female; 4-6 their promoted classes; 0 none) and +0x35 (the
# column, the class line the limits count): the preparations' reclass list (overlay 05, 0x2211058) offers every class whose +0x34 is the
# unit's current class's. Of the female promoted set's two column-0 classes, it offers the Dracoknight, or the Falcoknight instead for a
# unit with flag 0x20000000 (tested at 0x203c810), which only promoting with the Elysian Whip sets (the promotion, arm9 0x203d840).
# What a script leaves to the player, or decides by counting the army (Serenes Forest's recruitment page unless it says the file).
NOTES = {
    'Frey': 'Only with the prologue (Normal mode).',
    # bmap204's Ending counts your units on the map before it clears it (ForceGetCount(0)) and places her (z02) below 5.
    'Norne': 'Only with the prologue (Normal mode), and only if 4 or fewer of your units, Marth included, are left at the end of '
             "Prologue IV (its ending counts them).",
    # Chapter 10's opening sets 'ミネルバ味方', which closes Minerva's talk; Maria's talk clears it (bmap010 handlers 3, 4 and 8).
    'Minerva': "Only once Maria has joined: Chapter 10's opening closes Minerva's talk, and Maria's opens it (the chapter's script).",
    # Chapter 11's opening sets 'ジェイク味方', which closes Caeda's talk with Jake; the handler of tile (22, 17) in bmap011_ter, a house
    # (kind 9, any unit's to visit), clears it.
    'Jake': "Only after a unit visits Anna's house at (22, 17) in the same chapter (the visit opens the talk).",
    'Arran': 'Only one of Arran and Samson: visiting one village closes the other (the terrain script).',
    'Samson': 'Only one of Arran and Samson: visiting one village closes the other (the terrain script).',
    'Horace': 'Clear the chapter without killing him (the ending checks).',
    'Etzel': 'Only if he survives the chapter (the ending checks).',
    'Ymir': 'Talk to him with Marth, then clear the chapter (the ending checks the talk).',
    'Nagi': 'Only if Chapter 24x was played (the opening checks).',
    'Gotoh': "Only if Chapter 24x wasn't played (the opening checks).",
}
HARD = 'On the Hard modes (no prologue) joins at the start of Chapter 1.'
# Prologue IV's decoy, the fort at (13, 1) (bmap204's terrain script, its tile of kind 19): enabled the first player phase after Gordin
# joins, it takes any of your units but Marth that visits it off the map as dead (UnitRemoveEventDead; Marth is turned back,
# MS204_EV8_1_B), and the ending has Jiol order him killed (MS204_ED_OTORI). The handler has a farewell for Jagen, Cain, Abel and Frey,
# and Gordin's for anyone else: said on every unit in the army by then but Marth.
DECOY = ('In Prologue IV (Normal mode), once Gordin has joined, a unit other than Marth that visits the fort at (13, 1) stays behind '
         "as the decoy and leaves the army for good (the fort's handler in bmap204's terrain script).")


# Palla, Catria and Est's attribute (Person +0x24 0x2000000): the Triangle Attack (overlay 00 0x21c7e9c: the attacker has it and at
# least two other units of its army with it stand next to the defender; the battle gets flag 0x100, and the strike code, 0x21c9354,
# 0x21c93e8-0x21c9404, 0x21c9540, 0x21c9580, makes the attacker's first strike, and a brave weapon's second, always hit and crit).
TRIANGLE = 0x2000000
# The class lines the chapters limit (Job +0x35's columns: the preparations' reclass check, overlay 05 0x2210060, refuses a class
# whose line is at MapTbl +0xc + column for the chapter; the replacement units' picker reads the same bytes, arm9 0x2041fe8).
COLUMNS = ['Peg. Knight', 'Cavalier', 'Knight', 'Archer', 'Mercenary', 'Myrmidon', 'Fighter', 'Hunter', 'Pirate', 'Dark Mage',
           'Mage', 'Curate / Cleric']


def signed(v):
    return v - 256 if v > 127 else v


def main():
    b = D.db()
    ptrs = set(b.ptrs)
    persons = {p['pid']: (p, o) for p, (_, o) in zip(D.persons(), D.table('Person', PERSON, 'Job'))}
    job_rows = D.table('Job', JOB, 'Item')
    jobs = D.jobs()
    at = {o: i for i, o in job_rows}

    def raw(o, n):
        return b.d[0x20 + o:0x20 + o + n]

    def job_ptr(o, k):
        return jobs[at[b.u32(o + k)]]['jid'] if (o + k) in ptrs and b.u32(o + k) in at else None

    by_jid = {j['jid']: (j, o) for j, (_, o) in zip(jobs, job_rows)}
    cid = {j['jid']: f'j{j["index"]}' for j in jobs}

    def job(jid):
        j, o = by_jid[jid]
        r = raw(o, JOB)
        return {
            'name': NAMES.get(jid) or j['name'], 'bases': {**dict(zip(STATS, map(signed, r[8:16]))), 'mov': r[0x29]},
            'growths': dict(zip(STATS, map(signed, r[0x10:0x18]))), 'caps': dict(zip(STATS, r[0x20:0x28])),
            'wexp': list(r[0x2c:0x32]), 'promoted': bool(r[0x39] & 0x08), 'to': job_ptr(o, 0x40), 'from': job_ptr(o, 0x3c),
            'set': r[0x34], 'column': signed(r[0x35]), 'kinds': r[0x36],
        }

    J = {jid: job(jid) for jid in by_jid}
    # A class's promotions: the one it names (+0x40), then any class naming it as where it comes from (+0x3c: the Falcoknight, by the
    # Elysian Whip).
    promotions = {jid: ([v['to']] if v['to'] else []) for jid, v in J.items()}
    for jid, v in J.items():
        if v['from'] and jid not in promotions[v['from']]:
            promotions[v['from']].append(jid)
    # A unit's set: its starting class's +0x34 and the same set's other tier (+-3), base classes first, each tier by column.
    def set_of(jid):
        code = J[jid]['set']
        if not code:
            return []
        family = {code, code + 3} if code <= 3 else {code - 3, code}
        members = [x for x in J if J[x]['set'] in family]
        return sorted(members, key=lambda x: (J[x]['set'] > 3, J[x]['column'], by_jid[x][0]['index']))

    units, used = [], set()
    found = joins()
    # Who can be Prologue IV's decoy: every unit of the army by then but Marth (those its ending brings, Draug and Norne, come after);
    # the fort's handler names each of them but the last one it falls back on, Gordin.
    order = story()
    decoys = {pid for pid, j in found.items() if pid != 'PID_MARS' and (order.index(j['key']) < order.index('bmap204')
                                                                         or j['key'] == 'bmap204' and j['how'] != 'end')}
    checked = decoy_checks()
    assert checked[0] == 'PID_MARS' and decoys - set(checked) == {'PID_GOHDON'} and set(checked[1:]) <= decoys, (decoys, checked)
    for pid, j in found.items():
        p, o = persons[pid]
        r = raw(o, PERSON)
        rec = j['unit']
        jid = rec['job']['jid']
        cls = J[jid]
        personal = dict(zip(STATS, map(signed, r[0x0c:0x14])))
        bases = {s: cls['bases'][s] + personal[s] for s in STATS}
        bases['mov'] = cls['bases']['mov']
        # A weapon's rank: the person's experience (+0x1c, sword to staff) plus the class's (+0x2c), where the class can use it.
        ranks = {}
        for k, w in enumerate(WEAPONS):
            if cls['wexp'][k]:
                ranks[w] = D.rank_of(r[0x1c + k] + cls['wexp'][k])
        notes = [x for x in (NOTES.get(p['name']), DECOY if pid in decoys else None, HARD if j.get('hard') else None) if x]
        join = {'how': j['how']}
        if j['with']:
            join['with'] = j['with']
        if notes:
            join['note'] = ' '.join(notes)
        unit = {
            'id': f'fe11-{p["name"].lower().replace(" ", "-")}', 'name': p['name'], 'classId': cid[jid], 'level': rec['level'],
            'joinChapter': j['chapter'], 'join': join, 'bases': bases, 'growths': dict(zip(STATS, map(signed, r[0x14:0x1c]))),
            'ranks': ranks,
        }
        if b.u32(o + 0x24) & TRIANGLE:
            others = [persons[q][0]['name'] for q in found if q != pid and b.u32(persons[q][1] + 0x24) & TRIANGLE]
            unit['traits'] = [f"Triangle Attack: attacking a foe that {' and '.join(others)} both stand next to, the first strike (both "
                              'strikes with a brave weapon) always hits and is a critical (overlay 00 0x21c7e9c)']
        members = set_of(jid)
        if members:
            unit['reclass'] = [cid[m] for m in members]
        units.append(unit)
        used.add(jid)
        used.update(members)
    todo = list(used)
    while todo:
        for c in promotions[todo.pop()]:
            if c not in used:
                used.add(c)
                todo.append(c)
    classes = {}
    for jid in sorted(used, key=lambda x: by_jid[x][0]['index']):
        v = J[jid]
        c = {'id': cid[jid], 'name': v['name'], 'bases': v['bases'], 'caps': v['caps'], 'growths': v['growths'], 'promoted': v['promoted'],
             # The weapons the class can use (the equip check, arm9 0x203c834): those it has weapon experience in, a dragonstone with the
             # manakete kind (+0x36 0x40), a ballista with the ballistician kind (0x08).
             'weapons': [w.capitalize() for k, w in enumerate(WEAPONS) if v['wexp'][k]] + (['Dragonstone'] if v['kinds'] & 0x40 else [])
             + (['Ballista'] if v['kinds'] & 0x08 else [])}
        if promotions[jid]:
            c['promotesTo'] = cid[promotions[jid][0]]
            c['promotions'] = [cid[x] for x in promotions[jid]]
        if not v['promoted'] and not v['to']:
            # arm9 0x2037fd8: 20 for a promoted class (Job +0x38 0x800) or one with a promotion (+0x40), else 30 (Lords, Thieves,
            # Manaketes, Ballisticians, the Freelancer), as New Mystery's 0x2049460.
            c['maxLevel'] = 30
        classes[cid[jid]] = c
    # Supports (hidden, one way): each joining person's five slots (Person +0x28, 8 bytes: the partner's record, +4 the starting
    # points, +5 / +6 / +7 the points C, B and A need), as New Mystery's +0x30. The pair's points rise by 1 each new turn both are on
    # the map (overlay 00 0x21a93d0, arm9 0x203d874: while below A's, so every threshold is reachable, 35 included).
    uid = {pid: f'fe11-{persons[pid][0]["name"].lower().replace(" ", "-")}' for pid in found}
    record_at = {o: pid for pid, (_, o) in persons.items()}
    supports = []
    for pid in found:
        o = persons[pid][1]
        for k in range(5):
            q = o + 0x28 + 8 * k
            partner = record_at.get(b.u32(q)) if q in ptrs else None
            if partner in uid:
                r = raw(q, 8)
                supports.append({'unit': uid[pid], 'partner': uid[partner], 'start': r[4], 'levels': list(r[5:8])})
    # The class-line limits by chapter (MapTbl +0xc to +0x17, in the columns' order), for the chapters with preparations (+0xa).
    lines = {}
    for jid, v in J.items():
        if v['column'] >= 0 and v['set'] and not v['promoted']:
            lines.setdefault(v['column'], set()).add(v['name'])
    assert len(lines) == len(COLUMNS) and all(COLUMNS[c].split(' / ')[0] in names for c, names in lines.items()), lines
    maptbl = {b.str(o): o for _, o in D.table('MapTbl', 32, 'arena01')}
    limits = {chapter_id(k): list(raw(maptbl[k] + 0xc, 12)) for k in story() if b.u8(maptbl[k] + 0xa)}
    chapters = [{'id': chapter_id(k), 'label': chapter_label(k)} for k in story()]

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe11-units.py from the user's own Shadow Dragon dump. Don't edit by hand.",
        "import type { GbaChapter, GbaClass, GbaUnit } from '../../gba/types'",
        '',
        f'export const FE11_CHAPTERS: GbaChapter[] = {js(chapters)}',
        '',
        "// The female promoted set's column 0: the reclass list offers the Dracoknight, or the Falcoknight for a unit promoted with the",
        "// Elysian Whip (the only way to become one).",
        f"export const FE11_RECLASS_SWAP: string[] = {js([cid['JID_DRAGONKNIGHT_F'], cid['JID_FALCONKNIGHT_F']])}",
        '',
        'export const FE11_UNITS: GbaUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE11_CLASSES: Record<string, GbaClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in classes.items()],
        '}',
        '',
        "// What opens each gaiden chapter, read from the end of the chapter before as the Armory reads it (scripts/fe11_joins.py's gaiden()).",
        f'export const FE11_GAIDEN: Record<string, string> = {js(gaiden())}',
        '',
        "// Hidden supports, one way (Person +0x28): the unit gets the bonus while the partner is within 3 tiles (overlay 00 0x21c72c4).",
        "// `start` is the pair's first points; `levels` the points C, B and A need.",
        'export const FE11_SUPPORTS: { unit: string; partner: string; start: number; levels: number[] }[] = [',
        *[f'  {js(s)},' for s in supports],
        ']',
        '',
        '// Support bonuses by level (none, C, B, A), per partner in reach, adding up: Hit, Avoid, Crit, Crit avoid (overlay 00 0x21c7854).',
        'export const FE11_SUPPORT_BONUS: { hit: number[]; avoid: number[]; crit: number[]; dodge: number[] } = '
        '{ hit: [0, 5, 10, 10], avoid: [0, 5, 10, 10], crit: [0, 0, 0, 5], dodge: [0, 0, 0, 5] }',
        '',
        "// How many units of each class line may be in the army, by chapter (MapTbl +0xc-+0x17; a reclass into a full line is refused,",
        "// overlay 05 0x2210060). The columns are the classes' +0x35.",
        f'export const FE11_CLASS_LIMITS: {{ columns: string[]; byChapter: Record<string, number[]> }} = {js({"columns": COLUMNS, "byChapter": limits})}',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    # "Ch.5" with no space, as every game's lists write it (the user's call, 2026-11-26); the bar names it "Chapter 5".
    open(OUT, 'w', encoding='utf-8', newline='\n').write(re.sub(r'\bCh\. (?=\d)', 'Ch.', '\n'.join(lines)))
    print(f'{len(units)} units, {len(classes)} classes, {len(supports)} supports -> {OUT}')


if __name__ == '__main__':
    main()
