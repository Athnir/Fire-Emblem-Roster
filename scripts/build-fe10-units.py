"""
Build src/data/fe10/fe10Units.ts from the user's own Radiant Dawn files (see data-raw/fe10/README.md): the playable
units, when they join and which chapters they're in your army for, their classes and promotions, skills, supports and
bonds.

Run: python scripts/build-fe10-units.py   (FE10_FILES overrides where the extracted disc is)
"""
import json
import os
import re
import struct

import fe9_units
import gc_dol
from tellius_biorhythm import STATES, fe10_biorhythm_types, fe10_effects, fe10_states, fe10_turn_value, fe10_unit_biorhythm
from fe10_cmb import Script, calls, scripts
from fe10_files import FE10
from fe10_units import (AFFINITY_LABELS, RANK_TYPES, STATS, Tables, bonds, classes, items, people, skills, support_param,
                        supports)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe10', 'fe10Units.ts')

# Who is playable: everyone in the support table, the Black Knight (Part 1) and Lehran (Part 4's last map).
EXTRA_UNITS = ('PID_DARKKNIGHT_0', 'PID_ERLAN')
# Your army is team 5 while a chapter is set up; 0 is your side on the map. The other teams hold the armies that
# aren't being played (8, 9 and 10) or units away from every army (7). Teams 1 to 4 are the map's other sides.
ARMY = (0, 5)
MAP_SIDES = (1, 2, 3, 4)
# Handlers that set a chapter up before the battle.
OPENINGS = ('Opening', 'RestoreSally', 'FinalDisposition')
# The startup script's helpers that move units between teams (handler numbers).
ALL_TO, TEAM_CHECK, UNIT_CHECK, TEAM_PID = 382, 383, 384, 385

# Joins the scripts make on a condition: what isn't traced is said under `unconfirmed`, not as fact.
NOTES = {
    'PID_FRIEDA': 'Joins if she survived {c0107}.',
    # C0404 handler 3, a one-tile area event with no turn condition, asks MindGetMe() who stopped there: Micaiah always (handler 0
    # places bmap0404_z02 and hands him over); Lethe or Mordecai only if IsInheritFE8Data() and FE8UnitCheckExistsByPID(him);
    # anyone else, no branch at all.
    'PID_SOANEVALCKE': ('Found when Micaiah stops on his hidden tile. Lethe or Mordecai can find him there too, but only with a '
                        'Path of Radiance save in which he joined. If anyone else stops there, nothing happens.'),
    # C0406's talks 39 (Elincia) and 40 (Bastian) call handler 38: with BMGetMoney() under 3000 it plays the NOMONEY talk and
    # sends him off the map (UnitRunAway, UnitEscape); otherwise BMSetMoney takes the 3,000 and UnitTransferToForce(UnitGetByPID
    # ('PID_VOLKE'), 0) hands him over. No later chapter brings him.
    'PID_VOLKE': ('Talk with Elincia or Bastian with at least 3,000 gold: the talk takes it and he joins. With less, he refuses '
                  'and leaves the map for good.'),
    'PID_PELLEAS': 'Second playthrough on, if he was spared in {c0314} (Serenes Forest).',
    'PID_ERLAN': 'Second playthrough on (Serenes Forest: once Ike\'s memory scene was seen in {c0407b}).',
    'PID_NASIR': 'Joins if he survived {c0407c}.',
    'PID_GORT': 'Joins if he survived {c0407c}.',
    'PID_JANAFF': 'Ulki joins with him. Otherwise both join at the start of the next chapter (Serenes Forest).',
    'PID_VULCI': 'Janaff joins with him. Otherwise both join at the start of the next chapter (Serenes Forest).',
}
UNCONFIRMED = {
    'PID_SOTHE': 'Serenes Forest has him from turn 2: on turn 2 he only passes through a scene and leaves; turn 3 places him.',
}
# Story promotions (classes with SID_EVENT_CC can't use a Seal or Crown): the chapter whose script changes the class
# (UnitClassChange on the unit, in the chapter's closing or opening scenes). Sothe's is in C0401's ending (handler 72
# calls 18, whose MS_0401_ED_02 scene promotes him); the opening reaches 18 only on a debug build (EvKeyReadY, in
# startup.cmb, is 0 when IsFinalVersion()).
EVENT_PROMOTIONS = {
    'PID_MICAIAH': [('0111', 'end'), ('0407a', 'start')],
    'PID_SOTHE': [('0401', 'end')],
    'PID_IKE': [('0401', 'start')],
}
# A Path of Radiance save: the program's table (main.dol 0x803922e8, 71 entries of a Path of Radiance name and the
# Radiant Dawn one, or 0 for the same) matches the two games' units.
POR_TABLE, POR_TABLE_SIZE = 0x803922e8, 0x47


def por_table():
    """[(Path of Radiance name, Radiant Dawn name)] from the program's table."""
    d = gc_dol.Dol(os.path.join(FE10, '..', 'sys', 'main.dol'))
    out = []
    for k in range(POR_TABLE_SIZE):
        por, rd = d.u32(POR_TABLE + 8 * k), d.u32(POR_TABLE + 8 * k + 4)
        out.append((d.cstr(por), d.cstr(rd) if rd else d.cstr(por)))
    return out


def por_unit(table, pid):
    """The Path of Radiance unit whose stats a Radiant Dawn unit takes: the first entry naming it (0x8026d02c), so
    Danved takes Devdan's; Largo's entry names Calill too, but hers comes first."""
    return next(('PID_' + por for por, rd in table if por and rd == pid[4:]), None)


def por_to_rd(table, por_pid):
    """A Path of Radiance unit's Radiant Dawn PID, as the supports transfer (0x8026d0f8) looks it up."""
    return next(('PID_' + rd for por, rd in table if por == por_pid[4:]), None)


def half_transformed():
    """{PID: {chapter code}}: maps that place a unit with SID_FIXEDHALFBEAST (Volug in Part 1), which keeps them
    half-transformed (x1.5, 0x80122770). The placement's skills are at +60...+72 of its 104 bytes."""
    out = {}
    for folder in os.listdir(os.path.join(FE10, 'zmap')):
        m = re.fullmatch(r'bmap(\d{4}[a-e]?)', folder)
        for diff in 'cnh':
            path = os.path.join(FE10, 'zmap', folder, f'dispos_{diff}.bin')
            if not m or not os.path.exists(path):
                continue
            r = Reloc(open(path, 'rb').read())
            for o, _group in r.tables:
                for k in range(r.data[o]):
                    rec = o + 4 + 104 * k
                    if 'SID_FIXEDHALFBEAST' in [r.string(rec + off) for off in range(60, 76, 4)]:
                        out.setdefault(r.string(rec + 4), set()).add(m.group(1))
    return out


def por_talks(sc, hs, h):
    """The Path of Radiance A supports a talk needs: the condition handler before a talk (kind 8) or a base
    conversation (kind 14) itself testing TstConversationFlag('FLG_8_<A>_<B>_A'). [(A, B)] by Path of Radiance name."""
    cond = hs[h['i'] - 1] if h['kind'] == 8 and h['i'] > 0 else h
    flags = [a for _, op, a in sc.disasm(cond) if op == 'str' and isinstance(a, str) and re.fullmatch(r'FLG_8_.+_A', a)]
    out = []
    for f in flags:
        names = f[len('FLG_8_'):-2]
        a, b = names.split('_', 1)
        out.append((a, b))
    return out


class Reloc:
    """A pointer-relocated placement file (dispos_*.bin): data at 0x20, then pointer offsets and table names."""

    def __init__(self, d):
        _, size, n_ptrs, n_names = struct.unpack_from('>4I', d, 0)
        names_at = 0x20 + size + n_ptrs * 4
        strings_at = names_at + n_names * 8
        self.data = d[0x20:0x20 + size]
        self.ptrs = set(struct.unpack_from(f'>{n_ptrs}I', d, 0x20 + size))
        self.tables = sorted((struct.unpack_from('>I', d, names_at + k * 8)[0],
                              self._c(d, strings_at + struct.unpack_from('>I', d, names_at + k * 8 + 4)[0]))
                             for k in range(n_names))

    @staticmethod
    def _c(d, o):
        return d[o:d.index(b'\0', o)].decode('shift_jis')

    def string(self, o):
        return self._c(self.data, struct.unpack_from('>I', self.data, o)[0]) if o in self.ptrs else None


def groups():
    """Every placement group on the disc (zmap/*/dispos_{c,n,h}.bin): {group: [(PID, side)]}. A group named without a
    suffix in the scripts gets the difficulty's (`_n`, `_h`) or the shared `_c` one; both are kept under the bare name
    too. Units are 104 bytes: +4 PID, +17 side (0 yours)."""
    out = {}
    for folder in os.listdir(os.path.join(FE10, 'zmap')):
        for diff in 'cnh':
            path = os.path.join(FE10, 'zmap', folder, f'dispos_{diff}.bin')
            if not os.path.exists(path):
                continue
            r = Reloc(open(path, 'rb').read())
            for o, group in r.tables:
                units = [(r.string(o + 4 + 104 * k + 4), r.data[o + 4 + 104 * k + 17]) for k in range(r.data[o])]
                out.setdefault(group, []).extend(units)
                bare = re.sub(r'_[cnh]$', '', group)
                if bare != group:
                    out.setdefault(bare, []).extend(units)
    return out


def team_moves(startup):
    """The startup script's TEAM_ functions as moves: {name: [(PID or None, from team or None, to team)]}. PID None
    moves a whole team; `from` None moves the unit wherever it is."""
    out = {}
    hs = startup.handlers()
    for h in hs:
        if not h['name'].startswith('TEAM_'):
            continue
        moves, pids, ints, source = [], [], [], None
        for _, op, a in startup.disasm(h):
            if op == 'str':
                pids.append(a)
            elif op == 'int':
                ints.append(a)
            elif op == 'call' and a == 'ForceGetFirst/1':
                source = ints[-1]
            elif op == 'callh':
                if a == ALL_TO:
                    moves.append((None, ints[-2], ints[-1]))
                elif a == TEAM_PID:
                    moves.append((pids.pop(), None, ints[-1]))
                elif a == TEAM_CHECK:  # each unit of team `source` that's on the list goes to the team
                    moves += [(p, source, ints[-1]) for p in pids]
                    pids = []
                elif a == UNIT_CHECK:  # each listed unit in team `from` goes to team `to`
                    moves += [(p, ints[-2], ints[-1]) for p in pids]
                    pids = []
                ints = []
        out[h['name']] = moves
    return out


def chapter_code(script_name):
    return script_name[1:-4]


def chapter_label(text, code):
    """'0305' -> 'Part 3 Ch.4'; '0407b' -> 'Part 4 Endgame (2)'."""
    roman = {'I': 1, 'II': 2, 'III': 3, 'IV': 4}[text[f'MCT{code}_0_2']]
    return f"Part {roman} {text[f'MCT{code}_3']}"


def chapter_id(text, code):
    """'0305' -> 'fe10-3-4', the same ids as the Armory's maps (Part 1 Ch.6, two maps, is 'fe10-1-6-1')."""
    label = text[f'MCT{code}_3'].replace('Ch.', '')
    cid = 'fe10-' + re.sub(r'[^a-z0-9]+', '-', f'{int(code[:2])}-{label}'.lower()).strip('-')
    return cid + '-1' if code == '0107' else cid


def walk(t, persons, playable):
    """Read every chapter's script in story order: who first joins where and how, and who is in your army (and can be
    deployed) for each chapter.

    First joins, the first rule that finds a unit winning:
    - `JoinRank(group, 5)` / `Join(group, 5)`: at the base (an Info conversation, handler kind 14) or the chapter's start.
    - A talk (handler kind 8, or a function such a talk calls) moving them to your side: `UnitTransferToForceByPID(pid, 0)`
      or `UnitTransferToForce(UnitGetByPID(pid), 0)`.
    - Any other move to your side (`UnitTransferToForce`, a TEAM_ function or `TeamTransferPID` to team 5) during or after
      the chapter: during it, an event; after it, the start of the next chapter.
    - A group of yours placed on a turn (handler kind 3): an event on that turn.
    - The first deployment template (a `mikata` group) listing them: the start of that chapter.

    Who's in your army: the teams are followed through the chapters. Each chapter's opening runs its TEAM_..._OP
    functions and `TeamTransferPID`, `UnitCheckTransferPID`, `JoinRank` and `Join` calls; then the units in team 5 and
    whoever joins during the chapter are in your army for it, less those the chapter keeps off the field
    (`UnitNeverSallyByPID`); then its TEAM_..._ED functions run. A move out of a map side (teams 1-4) is taken from
    wherever the unit is: those are units fighting beside you before they join. A whole-army move outside the TEAM_
    functions only stages a cutscene and is skipped."""
    text = t.text
    all_groups = groups()
    startup = Script('startup.cmb')
    teams_fn = team_moves(startup)
    codes = [chapter_code(s) for s in scripts()]

    first = {}  # PID -> (code, how, with, turn, note)
    switches = {}  # PID -> [(code, [who can talk], [of them, those who need an A support from Path of Radiance])]
    por_needed = []  # (code, handler kind, Path of Radiance name, name): talks that need that A support
    team = {}  # PID -> team
    army = {}  # code -> [PID]
    held_back = {}  # code -> [PID] (in your army, but the chapter keeps them off the field)

    def join(pid, code, how):
        if pid in playable and pid not in first:
            first[pid] = (code, how, [], None, None)

    def move(pid, frm, to):
        if pid is None:
            for p, tm in list(team.items()):
                if tm == frm:
                    team[p] = to
        elif frm is None or frm in MAP_SIDES or team.get(pid) == frm or (frm in ARMY and team.get(pid) in ARMY):
            if pid in playable:
                team[pid] = to

    for script_name, code in zip(scripts(), codes):
        sc = Script(script_name)
        hs = sc.handlers()
        # Handlers the game starts (openings, base talks, turns, talks, the chapter's end...), each read with the
        # functions it calls (kind 0 without a name, or 256 and up: those take arguments).
        roots = [h for h in hs if h['name'].startswith(OPENINGS) or 0 < h['kind'] < 256]
        cands = {}  # PID -> {how: {'with', 'turns', 'notes'}}
        during, after, before, never = [], [], [], set()

        def candidate(pid, how, with_=(), turn=None, note=None, por=()):
            if pid in playable:
                entry = cands.setdefault(pid, {}).setdefault(how, {'with': set(), 'turns': set(), 'notes': set(),
                                                                    'por': set()})
                entry['with'] |= set(with_)
                entry['por'] |= set(por)
                if turn:
                    entry['turns'].add(turn)
                if note:
                    entry['notes'].add(note)

        for h in roots:
            opening = h['name'].startswith(OPENINGS)
            ending = h['kind'] == 1  # the chapter's end (it runs the TEAM_..._ED functions)
            base = h['kind'] == 14
            # A talk names both speakers (kind 8: two PID string offsets first).
            pair = [sc.string(x) for x in h['args'][:2]] if h['kind'] == 8 and len(h['args']) >= 2 else []
            # A turn event guarded by Normal() runs on Easy only (Normal() is true on Easy), or with `not`, on the others.
            dis = sc.disasm(h)
            easy = None
            if h['kind'] == 3 and len(dis) > 1 and dis[0][1:] == ('call', 'Normal/0'):
                easy = dis[1][1] != 'op29'
            when = before if opening or base else after if ending else during
            for fn, a, _ in calls(sc, hs, h):
                if fn.startswith('TEAM_'):
                    (after if '_ED' in fn else before).append(('team', fn))
                elif fn in ('JoinRank', 'Join') and len(a) == 2 and a[1] == 5 and isinstance(a[0], str):
                    for pid, _side in all_groups.get(a[0], []):
                        candidate(pid, 'next' if ending else 'base' if base else 'start' if opening else 'event')
                        when.append(('move', pid, None, 5))
                elif fn == 'TeamTransferPID' and len(a) == 2 and (opening or ending):
                    when.append(('move', a[0], None, a[1]))
                    if a[1] == 5 and opening:
                        candidate(a[0], 'start')
                elif fn == 'UnitCheckTransferPID' and opening and len(a) == 3:
                    before.append(('move', a[0], a[1], a[2]))
                elif fn in ('UnitTransferToForceByPID', 'UnitTransferToForce') and len(a) == 2 and a[1] == 0:
                    pid = a[0][1] if isinstance(a[0], tuple) and a[0][0] == 'unit' else a[0]
                    if not isinstance(pid, str):
                        continue
                    if ending:
                        candidate(pid, 'next')
                        after.append(('move', pid, None, 5))
                        continue
                    if pid in pair:
                        others = [persons[p]['name'] for p in pair if p != pid and p in persons]
                        candidate(pid, 'talk', others, por=others if por_talks(sc, hs, h) else ())
                    elif pair:
                        candidate(pid, 'event', note=f"Joins when {' and '.join(persons[p]['name'] for p in pair)} talk.")
                    else:
                        candidate(pid, 'event')
                    during.append(('move', pid, None, 5))
                elif fn == 'UnitNeverSallyByPID' and a and isinstance(a[0], str):
                    never.add(a[0])
                elif fn == 'SallyAddByGroupRank' and a and isinstance(a[0], str):
                    for pid, side in all_groups.get(a[0], []):
                        if side == 0:
                            candidate(pid, 'start')
                            before.append(('move', pid, None, 5))
                elif fn.startswith(('Dispos', 'InstantDispos')) and a and isinstance(a[0], str) and (h['kind'] == 3 or opening):
                    if re.search(r'_(op|ed|ev)\d*_|mikata|emap|child', a[0] + '_'):
                        continue  # cutscenes, deployment templates and units carried by another
                    for pid, side in all_groups.get(a[0], []):
                        if side != 0:
                            continue
                        if opening:
                            candidate(pid, 'start')
                            before.append(('move', pid, None, 5))
                        else:
                            which = 'easy' if easy else 'other' if easy is False else 'all'
                            candidate(pid, 'event', turn=(which, h['args'][0] if h['args'] else None))
                            during.append(('move', pid, None, 5))

        # The chapter's joins: an opening beats a base conversation, a talk and an event (Volug's base talk only joins
        # him early). A join after the chapter is the start of the next one.
        for pid, c in cands.items():
            if pid in first:
                # Someone who has joined before and is talked back to your side (Jill and Zihark, fighting for Daein in
                # Part 3).
                if 'talk' in c:
                    switches.setdefault(pid, []).append((code, sorted(c['talk']['with']), sorted(c['talk']['por'])))
                continue
            how = next(k for k in ('start', 'base', 'talk', 'event', 'next') if k in c)
            e = c[how]
            if how == 'next':
                if code != codes[-1]:
                    first[pid] = (codes[codes.index(code) + 1], 'start', [], None, None)
                continue
            turns = dict(e['turns'])
            turn = turns.get('all') or turns.get('other')
            notes = sorted(e['notes'])
            if turns.get('easy') and turns['easy'] != turn:
                notes.append(f"On Easy, turn {turns['easy']}.")
            first[pid] = (code, how, sorted(e['with']), turn, ' '.join(notes) or None)

        def run(steps):
            for step in steps:
                if step[0] == 'team':
                    for pid, frm, to in teams_fn.get(step[1], []):
                        move(pid, frm, to)
                else:
                    move(*step[1:])

        # Deployment templates, for units nothing else has joined yet (Part 1's first chapters).
        for group, units in all_groups.items():
            if re.fullmatch(rf'bmap{code}_(a_|b_)?mikata2?', group):
                for pid, side in units:
                    if side == 0 and pid in playable and pid not in first:
                        join(pid, code, 'start')
                        before.append(('move', pid, None, 5))
        # A move to your army after the chapter is a join at the start of the next one.
        for step in after:
            for pid, frm, to in teams_fn.get(step[1], []):
                if pid and to in ARMY and pid in playable and pid not in first and code != codes[-1]:
                    nxt = codes[codes.index(code) + 1]
                    first[pid] = (nxt, 'start', [], None, None)

        run(before)
        run(during)
        army[code] = sorted(p for p, tm in team.items() if tm in ARMY and p not in never)
        held_back[code] = sorted(p for p, tm in team.items() if tm in ARMY and p in never)
        run(after)
        for h in hs:
            if h['kind'] in (8, 14):
                for a, b in por_talks(sc, hs, h):
                    por_needed.append((code, h['kind'], a, b))
    return codes, first, army, held_back, switches, por_needed


def ranks(s):
    """'S-A---------' -> {'sword': 'S', 'axe': 'A'}. '*' is SS."""
    return {k: ('SS' if c == '*' else c) for k, c in zip(RANK_TYPES, s) if c != '-'}


# What a unit's promotion needs beyond the Seals and Crowns (the audit, 2026-12-05): the Holy Crown carries `eqB`, which only
# SID_EQ_B passes, Mist's alone, and the Seal and Crown check (0x8011ff28) wants Lv 10; that a Master Crown won't do for her is
# Fire Emblem Wiki's.
PROMOTION_NOTES = {
    'PID_MIST': 'Mist promotes with the Holy Crown, not a Master Crown: it is hers alone (its eqB flag, SID_EQ_B), from Lv 10 '
                '(0x8011ff28); or by herself at Lv 20 with 100 EXP more, as anyone does (0x8006d1fc).',
}


def main():
    t = Tables()
    text = t.text
    persons, jobs, sk, item_names = people(t), classes(t), skills(t), items(t)
    pairs = supports(t)
    pool = sorted({a for a, _ in pairs})
    playable = set(pool) | set(EXTRA_UNITS)
    codes, first, army, held_back, switches, por_needed = walk(t, persons, playable)
    table = por_table()
    half = half_transformed()
    # Path of Radiance's supports, by its PIDs. A pair with Largo makes no bond (0x8026d3a0's compare with "LARGO").
    fe9 = fe9_units.Tables()
    fe9_people = fe9_units.people(fe9)
    por_partners = {}
    for a, b, _ in fe9_units.supports(fe9):
        if a and b and 'PID_LARGO' not in (a, b):
            por_partners.setdefault(a, set()).add(b)
    missing = playable - set(first)
    assert not missing, f'no join found for {sorted(missing)}'
    labels = {c: chapter_label(text, c) for c in codes}

    def visible(sids):
        """Only skills the game names and explains (the rest are flags: SID_HERO, SID_FLY, SID_HIGHER...)."""
        return [s for s in sids if s in sk and sk[s]['help'] and sk[s]['kind'] != 3]

    order = sorted(first, key=lambda p: (codes.index(first[p][0]), persons[p]['name']))
    used = set()
    units = []
    for pid in order:
        p = persons[pid]
        code, how, with_, turn, note = first[pid]
        c = jobs[p['jid']]
        used.add(p['jid'])
        unit = {
            'id': pid, 'name': p['name'], 'classId': p['jid'], 'level': p['level'],
            'joinChapter': chapter_id(text, code),
            'join': {'how': how, **({'with': with_} if with_ else {}), **({'turn': turn} if turn else {})},
            'affinity': text[AFFINITY_LABELS[p['affinity']]],
            'bases': {s: c['bases'][s] + p['bases'][s] for s in STATS},
            'growths': p['growths'],
            # Wt is the unit's Con plus the class's weight over Con (and a mount's) plus their own.
            'con': c['con'] + p['con'], 'wt': c['con'] + p['con'] + c['wt'] - c['con'] + p['wt'],
            'ranks': ranks(p['ranks']),
            'skills': visible(p['skills']),
            'available': [chapter_id(text, k) for k in codes if pid in army[k]],
            **({'heldBack': [chapter_id(text, k) for k in codes if pid in held_back[k]]}
               if any(pid in held_back[k] for k in codes) else {}),
        }
        if p['stars']:
            unit['leadership'] = p['stars']
        if 'SFXC_ALIZE' in c['attributes']:
            # A laguz's gauge rates (PersonData bytes 5-8, at +0xe8 in memory: 0x80119258): each turn and each battle untransformed,
            # each turn and each battle transformed (0x80128744, 0x8012857c). Where it starts is the placement's (+0x60).
            unit['gaugeRates'] = p['gauge']
        if pid in PROMOTION_NOTES:
            unit['promotionNote'] = PROMOTION_NOTES[pid]
        notes = [note] if note else []
        if pid in NOTES:
            notes.append(NOTES[pid].format(**{f'c{k}': labels[k] for k in codes}))
        if notes:
            unit['join']['note'] = ' '.join(notes)
        if pid in switches:
            unit['talkedBack'] = [{'chapter': chapter_id(text, k), 'with': w, **({'porA': por} if por else {})}
                                  for k, w, por in switches[pid]]
        if pid in half:
            chapters_ = [chapter_id(text, k) for k in codes if k in half[pid]]
            unit['halfTransformed'] = [c for c in chapters_ if c in unit['available']]
        por = por_unit(table, pid)
        if por and por in fe9_people:
            unit['porUnit'] = por
            # Another entry naming them that the lookup never reaches (Largo's, for Calill).
            shadowed = [fe9_people['PID_' + p]['name'] for p, rd in table
                        if p and rd == pid[4:] and 'PID_' + p != por and 'PID_' + p in fe9_people]
            if shadowed:
                unit['porShadowed'] = shadowed
            partners = sorted({por_to_rd(table, q) for q in por_partners.get(por, ())} & playable - {pid})
            if partners:
                unit['porSupports'] = partners
        # Talks that need a Path of Radiance A support, less the talks back to your side (talkedBack's porA says so).
        notes_ = []
        for k, kind, a, b in por_needed:
            pair = [por_to_rd(table, 'PID_' + a), por_to_rd(table, 'PID_' + b)]
            if pid not in pair:
                continue
            other = persons[pair[1 - pair.index(pid)]]['name']
            if any(k == k2 and other in por for k2, _, por in switches.get(pid, [])):
                continue
            if kind == 14:
                notes_.append(f'At the base before {labels[k]}: their conversation with {other} needs an A support '
                              'between them in Path of Radiance.')
            else:
                notes_.append(f'{labels[k]}: their talk with {other} needs an A support between them in Path of Radiance.')
        if notes_:
            unit['porNotes'] = notes_
        if pid in EVENT_PROMOTIONS:
            unit['storyPromotions'] = [{'chapter': chapter_id(text, k), 'when': w} for k, w in EVENT_PROMOTIONS[pid]]
        if pid in UNCONFIRMED:
            unit['unconfirmed'] = UNCONFIRMED[pid]
        units.append(unit)

    # The biorhythm (scripts/tellius_biorhythm.py): every playable unit has a type of its own, phase 0 and a step of 8 a turn.
    bio = fe10_unit_biorhythm(t, [u['id'] for u in units])
    for u in units:
        b = bio[u['id']]
        assert b['type'] is not None and b['phase'] == 0 and b['step'] == 8, (u['id'], b)
        u['biorhythm'] = {'curve': str(b['type']), 'phase': b['phase']}
    bio_types, bio_states = fe10_biorhythm_types(t), fe10_states(t)
    biorhythm = {
        'moves': 'turn',
        'curves': {str(r['type']): {'amplitude': round(r['a'] * r['b'], 4), 'offset': round(r['c'], 4), 'frequency': round(r['f'], 4),
                                    'period': 100 / 8,
                                    'points': [{'value': round(v, 4), 'state': st} for v, st in
                                               (fe10_turn_value(r, n, 0, 8, bio_states) for n in range(1, 26))]}
                   for r in bio_types if any(u['biorhythm']['curve'] == str(r['type']) for u in units)},
        'effects': [{'state': st, **{k: v for k, v in fe10_effects(st, bio_states).items()
                                     if k in ('hit', 'avoid', 'crit', 'skill', 'treasure') and v}} for st in STATES],
    }

    # The classes your units start in and everything they promote or change into.
    queue = list(used)
    while queue:
        c = jobs[queue.pop()]
        for other in (c['higher'], c['transform']):
            if other and other in jobs and other not in used:
                used.add(other)
                queue.append(other)
    out_classes = {}
    for j in sorted(used):
        c = jobs[j]
        laguz = 'SFXC_ALIZE' in c['attributes']
        tier = 'master' if 'SID_HIGHEST' in c['skills'] else 'promoted' if 'SID_HIGHER' in c['skills'] else 'base'
        # The class's mastery skill, learned with a Satori Sign: only a laguz class whose JobData mastery (+0xb4) isn't among its
        # own skills. A third-tier beorc class lists its mastery with its skills (Aether for the Vanguard, Eclipse for the Black
        # Knight), as the royal laguz classes do (Roar for the Lion King, Tear for the Hawk and Raven Kings): placing a unit copies
        # the class's skills into its own (0x8011d790, 0x8011b958), so the unit has it, counted in capacity (0x8011b8a4) and in
        # the six (0x8011ab30), and it can't be unassigned (its help text; the audit, 2026-12-05).
        mastery = c['mastery'] if c['mastery'] and c['mastery'] not in c['skills'] else None
        out_classes[j] = {
            'id': j, 'name': c['name'], 'tier': tier, 'laguz': laguz,
            **({'transformed': 'SID_LYCANTHROPE' in c['skills']} if laguz else {}),
            **({'promotesTo': c['higher']} if c['higher'] else {}),
            **({'transformsTo': c['transform']} if c['transform'] else {}),
            **({'storyPromotion': True} if 'SID_EVENT_CC' in c['skills'] else {}),
            'bases': c['bases'], 'caps': c['caps'], 'mov': c['mov'], 'con': c['con'], 'wt': c['wt'],
            'capacity': c['capacity'], 'ranks': ranks(c['ranks']), 'maxRanks': ranks(c['max_ranks']),
            'skills': visible(c['skills']),
            **({'mastery': mastery} if mastery else {}),
            'attributes': c['attributes'],
            # Laguz level to 40 (Serenes Forest), beorc to 20 in each tier.
            'maxLevel': 40 if laguz else 20,
            **({'gains': c['gains']} if c['lower'] else {}),
        }

    # Skills: those with a scroll the game names (learnable), and every skill a unit or class has.
    def scroll_of(s):
        name = item_names.get(s['scroll'] or '')
        return name if name and name != 'dummy' else None

    def rule_list(entries):
        return [e for _, e in entries if e]

    out_skills = {}
    shown = {s['sid'] for s in sk.values() if scroll_of(s) and s['name'] != 'dummy'}
    shown |= {s for u in units for s in u['skills']} | {s for c in out_classes.values() for s in c['skills']}
    shown |= {c['mastery'] for c in out_classes.values() if c.get('mastery')}
    for sid in sorted(shown, key=lambda s: sk[s]['icon']):
        s = sk[sid]
        deny = [e for f, e in s['rules'] if f == 1 and e and e != sid]
        need = [e for f, e in s['rules'] if f == 0 and e]
        allowed = rule_list(s['allowed'])
        out_skills[sid] = {
            'id': sid, 'name': s['name'], 'description': s['help'], 'capacity': s['capacity'],
            'removable': bool(scroll_of(s)),
            **({'scroll': scroll_of(s)} if scroll_of(s) else {}),
            **({'deny': deny} if deny else {}),
            **({'need': need} if need else {}),
            **({'allow': allowed} if allowed else {}),
        }

    # Supports: everyone in the table can support everyone else in it. Each pair has a kind, 0 to 4, that adds to every
    # gain (RelianceParam), and a flag byte (-1 on 302 pairs) whose use isn't known.
    param = support_param(t)
    out_pairs = []
    for (a, b), (flag, kind) in sorted(pairs.items()):
        if a < b and (kind != 2 or flag):
            out_pairs.append({'a': a, 'b': b, 'kind': kind, **({'flag': flag} if flag else {})})
    out_bonds = [{'a': a, 'b': b, 'value': v} for a, b, v in bonds(t) if a in persons and b in persons]

    chapters = [{'id': chapter_id(text, c), 'label': labels[c], 'title': ' '.join(text[f'MCT{c}_2'].split()),
                 'part': labels[c].split(' ', 2)[0] + ' ' + labels[c].split(' ', 2)[1], 'short': labels[c].split(' ', 2)[2]}
                for c in codes]

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        "// Generated by scripts/build-fe10-units.py from the user's own Radiant Dawn files. Don't edit by hand.",
        'import type { TelliusBiorhythm, TelliusBond, TelliusChapter, TelliusClass, TelliusOpenSupports, TelliusSkill, '
        "TelliusUnit } from '../../tellius/types'",
        '',
        f'export const FE10_CHAPTERS: TelliusChapter[] = {js(chapters)}',
        '',
        'export const FE10_UNITS: TelliusUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE10_CLASSES: Record<string, TelliusClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_classes.items()],
        '}',
        '',
        'export const FE10_SKILLS: Record<string, TelliusSkill> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_skills.items()],
        '}',
        '',
        '// Everyone in `pool` can support everyone else in it; `pairs` lists the pairs whose kind isn\'t 2 (the usual).',
        'export const FE10_SUPPORTS: TelliusOpenSupports = {',
        f'  pool: {js(pool)},',
        f"  levels: {js(param['levels'])},",
        f"  actions: {js(param['actions'])},",
        f"  kindBonus: {js(param['kinds'])},",
        '  pairs: [',
        *[f'    {js(p)},' for p in out_pairs],
        '  ],',
        '}',
        '',
        'export const FE10_BONDS: TelliusBond[] = [',
        *[f'  {js(b)},' for b in out_bonds],
        ']',
        '',
        "// The biorhythm: each type's wave a turn at a time (it repeats every 25), and each state's effects (scripts/tellius_biorhythm.py).",
        f'export const FE10_BIORHYTHM: TelliusBiorhythm = {js(biorhythm)}',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(out_classes)} classes, {len(out_skills)} skills, {len(out_pairs)} support pairs, '
          f'{len(out_bonds)} bonds -> {OUT}')


if __name__ == '__main__':
    main()
