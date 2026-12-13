"""
Write src/data/fatesExtraUnits.ts: the units outside the usual roster, hidden until the Roster's "Show non-standard units" box is
ticked (the user's call on the second audit, 2026-12-13): the four amiibo heroes (Marth, Ike, Lucina and Robin: SPID_ダウンロード,
each joining after their Hero Battle) and the thirteen bosses the Prison can hold (their PID_捕獲_ records).

- An amiibo hero's person record holds a join like any unit's: its class (+0x24), level (+0x2a), own stats (+0x30, the class's
  bases +0x14 added), growths (+0x38), cap modifiers (+0x40) and personal skill (+0x6c, a skill record's index).
- A prisoner's record holds its class, growths and cap modifiers, but no stats: it joins with the level and stats the boss had on the
  map when captured, which the Roster doesn't read yet, so it's on the Roster tab alone, not in the planners.

Reads the romfs the Fire Emblem Armory extracted from the user's cartridge (../Fates Armory/data-raw/fates/romfs; FATES_ROMFS
overrides it). Never commits anything from it but these derived numbers. Run:
    python scripts/build-fates-extra-units.py
"""
import glob
import json
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fates_text  # noqa: E402
from fates_lz import decompress  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ROMFS = os.environ.get('FATES_ROMFS', os.path.join(ROOT, '..', 'Fates Armory', 'data-raw', 'fates', 'romfs'))
OUT = os.path.join(ROOT, 'src', 'data', 'fatesExtraUnits.ts')
B = 0x20
JOB, PERSON, SKILL = 0x80, 0x98, 0x20  # record sizes, counted from each record's ID pointer
AMIIBO = ['PID_マルス', 'PID_アイク', 'PID_ルキナ', 'PID_ルフレ']
# Where each boss stands to be captured (the Armory's maps, from the placement files: their `capturable` bosses).
CAPTURED_ON = {
    'Daniela': 'Birthright 14', 'Haitaka': 'Conquest 9', 'Kumagera': 'Conquest 14', 'Lloyd': 'Paralogue 2', 'Llewelyn': 'Paralogue 2',
    'Nichol': 'Paralogue 5', 'Candace': 'Paralogue 6', 'Tarba': 'Paralogue 7', 'Funke': 'Paralogue 9', 'Daichi': 'Paralogue 10',
    'Gazak': 'Paralogue 16', 'Senno': 'Paralogue 20', 'Zhara': 'Paralogue 21',
}
# A paralogue's boss can be captured on the routes that open it, from the chapter it opens at: its child's (characters.ts resolves
# them, `paralogueOf`). A story chapter's from the next chapter, on its route.
PARALOGUE_CHILD = {2: 'kana_f', 5: 'sophie', 6: 'midori', 7: 'shiro', 9: 'asugi', 10: 'selkie', 16: 'forrest', 20: 'ophelia', 21: 'soleil'}


def main():
    d = decompress(open(os.path.join(ROMFS, 'GameData.bin.lz'), 'rb').read())
    u16 = lambda o: struct.unpack_from('<H', d, o)[0]  # noqa: E731
    u32 = lambda o: struct.unpack_from('<I', d, o)[0]  # noqa: E731
    stats = lambda o: list(struct.unpack_from('<8b', d, o))  # noqa: E731

    def s(ptr):
        if not 0 < ptr < len(d) - B:
            return ''
        try:
            return d[B + ptr:d.index(b'\0', B + ptr)].decode('shift_jis')
        except (ValueError, UnicodeDecodeError):
            return ''

    text = {}
    for path in glob.glob(os.path.join(ROMFS, 'm', '@E', '*.bin.lz')):
        text.update(fates_text.read(path))

    def table(prefix, size):
        o = next(o for o in range(B, len(d) - 4, 4) if s(u32(o)).startswith(prefix))
        out = []
        while s(u32(o)).startswith(prefix):
            out.append(o)
            o += size
        return out

    jobs = {u16(o + 0x10): o for o in table('JID_', JOB)}
    skills = table('SEID_', SKILL)
    people = table('PID_', PERSON)
    jakob = next(o for o in people if s(u32(o)) == 'PID_ジョーカー')
    assert text['M' + s(u32(skills[u16(jakob + 0x6c)]))] == 'Evasive Partner'

    def job_name(n):
        return text[s(u32(jobs[n] + 8))]

    out = []
    for o in people:
        pid = s(u32(o))
        prisoner = pid.startswith('PID_捕獲_')
        if pid not in AMIIBO and not prisoner:
            continue
        name = text.get(s(u32(o + 0x0c)))
        if not name:
            continue  # a generic prisoner (PID_捕獲_パラディン男 ...): no one of its own
        cls = u16(o + 0x24)
        female = d[o - 8] & 1
        unit = {
            'id': 'x_' + ''.join(c for c in name.lower() if c.isalnum()),
            'name': name,
            'gender': 'F' if female else 'M',
            'joinClass': job_name(cls),
            'level': d[o + 0x2a],
            'bases': [a + b for a, b in zip(stats(o + 0x30), stats(jobs[cls] + 0x14))],
            'growths': list(d[o + 0x38:o + 0x40]),
            'modifiers': stats(o + 0x40),
            'caps': list(d[jobs[cls] + 0x2c:jobs[cls] + 0x34]),
            'skill': text.get('M' + s(u32(skills[u16(o + 0x6c)])), '') if u16(o + 0x6c) else '',
            'extra': 'prisoner' if prisoner else 'amiibo',
        }
        if prisoner:
            where = CAPTURED_ON[name]
            kind, n = where.split()
            if kind == 'Paralogue':
                unit['route'] = ['all']
                unit['paralogueOf'] = PARALOGUE_CHILD[int(n)]
            else:
                unit['route'] = [kind]
                unit['unlock'] = {kind: int(n) + 1}
            unit['note'] = (f"A boss you can capture in {where} and keep in My Castle's Prison, who then joins: with the level and stats "
                            "they had on the map when captured.")
        else:
            unit['route'] = ['all']
            # The Hero Battles open in My Castle, which comes first before Chapter 7.
            unit['unlock'] = {'Birthright': 7, 'Conquest': 7, 'Revelation': 7}
            unit['note'] = "Joins once their Hero Battle is won, which their amiibo opens in My Castle."
        out.append(unit)
    assert len([u for u in out if u['extra'] == 'prisoner']) == 13 and len(out) == 17, [u['name'] for u in out]

    def block(v):
        return f's({", ".join(str(x) for x in v)})'

    lines = [
        "import type { Character, StatBlock } from './types'",
        '',
        '/*',
        " * GENERATED by scripts/build-fates-extra-units.py from GameData.bin's person and class records. Do not edit by hand.",
        ' */',
        '',
        'const s = (hp: number, str: number, mag: number, skl: number, spd: number, lck: number, def: number, res: number): StatBlock =>',
        '  ({ hp, str, mag, skl, spd, lck, def, res })',
        '',
        "/** The units outside the usual roster: the amiibo heroes and the bosses the Prison can hold, shown only with the Roster's",
        ' * "Show non-standard units" box ticked. A prisoner\'s join stats are the boss\'s on the map (not read): baseStats is its class\'s. */',
        'export const FATES_EXTRA_UNITS: Character[] = [',
    ]
    for u in out:
        level = {r: u['level'] for r in (['Birthright', 'Conquest', 'Revelation'] if u['route'] == ['all'] else u['route'])}
        lines += [
            '  {',
            f"    id: {json.dumps(u['id'])}, name: {json.dumps(u['name'])}, gender: '{u['gender']}', route: {json.dumps(u['route'])},",
            f"    startingLevel: {json.dumps(level)}, startingClass: {json.dumps(u['joinClass'])}, joinClass: {json.dumps(u['joinClass'])},",
            f"    baseStats: {block(u['bases'])}, growthRates: {block(u['growths'])},",
            f"    statCaps: {block(u['caps'])}, maxStatModifiers: {block(u['modifiers'])},",
            f"    personalSkill: {json.dumps(u['skill'])}, supportOptions: [], canMarry: [], isChild: false, extra: '{u['extra']}',",
            f"    note: {json.dumps(u['note'])},",
            *([f"    unlockChapter: {json.dumps(u['unlock'])},"] if 'unlock' in u else []),
            *([f"    paralogueOf: {json.dumps(u['paralogueOf'])},"] if 'paralogueOf' in u else []),
            '  },',
        ]
    lines.append(']')
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
    print('wrote', OUT, len(out), 'units')


if __name__ == '__main__':
    main()
