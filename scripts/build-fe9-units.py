"""
Build src/data/fe9/fe9Units.ts from the user's own Path of Radiance files (see data-raw/fe9/README.md):
the playable units and how they join, their classes and promotions, skills and supports.

Run: python scripts/build-fe9-units.py   (FE9_FILES overrides where the extracted disc is)
"""
import json
import os
import struct

from fe9_cmb import Script
from fe9_files import map_files
from fe9_units import AFFINITY_LABELS, RANK_TYPES, STATS, Tables, bands, classes, people, skills, supports
from tellius_biorhythm import (FE9_BATTLES_PER_STEP, FE9_DEFAULT_PERIOD, FE9_STEPS_PER_CHAPTER, FE9_TIME_BASE, STATES, fe9_effects,
                               fe9_person_biorhythm, fe9_value_at_point)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fe9', 'fe9Units.ts')

# The chapter files (Cnn, bmapNN) of the story, in order. 80-82 are the tutorials and 91-96 the trial maps.
STORY = range(1, 32)
# Variants of a person that only stand in for them in a scene or one map (PID_IKE_EV1, PID_BOLE_MAP1).
SCENE_SUFFIXES = ('_EV', '_EV1', '_EV2', '_EV3', '_MAP1', '_MAP9')

# Joins the scripts make on a condition, read from the scripts named here, by chapter file ({c4} is Ch.3's label). What isn't
# traced yet is said under `unconfirmed`, not as fact. Each sentence stands alone: under the spoiler block one naming a chapter
# or unit still to come is held back.
CONDITIONS = {
    # C04's talk 17 (Ike and Marcia) sends her off the map (UnitEscapeByPID) and sets G_Ｍａｐ４マーシャ会話; her death (handler 18)
    # sets G_マーシャ死亡. C10's turn-4 handler (23, player phase) places her (bmap10_m04_c, green, SEQ_TALKMOVE_TO_IKE) only with
    # the first flag set and the second not, and talk 28 (Ike and Marcia) hands her over.
    'PID_MARCIA': 'Only if Ike talked to her in {c4} (she flies off after that talk). She comes back on turn 4, flies to Ike, and '
                  'their talk recruits her.',
    # C12's end (handler 53) sets G_ジル仲間条件 only if UnitCheckExistsByPID(PID_JILL): she's a foe there who arrives on turn 5
    # (handler 27). C13's turn-2 handler (13, ally phase) needs the flag to place her (bmap13_jill_c, green,
    # SEQ_TALKMOVE_TO_IKE), and talk 14 (Jill to Ike) hands her over.
    'PID_JILL': "Only if she's still on the map when {c12} ends (she arrives there on turn 5 as a foe and mustn't be defeated). "
                'On turn 2 she flies in and talks to Ike herself, which recruits her.',
    # C16: a one-tile area (handler 4, game tile (27, 3)) sets ソーンバルケ登場トリガ, and the after-every-action handler 23 then
    # runs once and asks MindGetMe(): for Lethe or Mordecai he's placed (bmap16_m01_c) and joins (UnitTransferToForceByPID);
    # anyone else gets his Vague Katti (MindGetItem('IID_WATOU'); Soren has lines of his own) and he walks off (UnitEscapeByPID).
    'PID_SOANVALCKE': 'Only if Lethe or Mordecai is the first of your units to stop on his hidden tile in the desert. If anyone '
                      'else gets there first, he gives that unit his Vague Katti and leaves for good.',
    # C29 ends three ways: handler 12 (the Black Knight's death) sets G_漆黒の騎士倒した and wins; the exit tiles (handlers 1-3)
    # call handler 0, which wins when Ike leaves by them, or the unit carrying him; handler 13 (turn 5's ally phase) wins. Only
    # the first sets the flag. C30's RestoreSallyDisposition and Opening1 (handlers 15 and 19) place bmap30_m02_c (Nasir) with
    # it, else bmap30_m01_c (Ena). C30's and C31's Opening0 set it only on the debug starts (when DBG_最初からやってる, which the
    # Prologue sets, is unset).
    'PID_NASIR': 'Joins if the Black Knight is defeated in {c29}. If the chapter ends another way (Ike escapes, or turn 5\'s ally '
                 'phase comes), Ena joins instead.',
    'PID_ENA': "Joins if {c29} ends without the Black Knight's defeat (Ike escapes by the exit, or turn 5's ally phase comes). If "
               "he's defeated, Nasir joins instead.",
}
# When units leave your army and come back (the Roster's rule: shown, and blank under the spoiler block), by chapter file as
# CONDITIONS.
AWAY = {
    # C09's Opening0 (handler 12) sends Shinon's and Gatrie's items to the convoy (UnitPutToWarehouse, all eight slots: main.dol
    # 0x800bbfd0), each if alive, then moves both to team 7 (UnitTransferToForceByPID(pid, 7)). C14's FinalDisposition (handler
    # 18) places Gatrie green (bmap14_gatrie_c; a soldier stands in if he's dead) and gives him a Steel Lance and a Vulnerary,
    # having no weapon; talk 37 (Astrid to Gatrie, so she must be yours: Ike's talk 36 recruits her) hands him over. The end
    # (handler 54) sends every green unit off the map, and no later script hands him over.
    'PID_GATRIE': ['Leaves at the start of {c9}, with Shinon, if alive; his items go to the convoy.',
                   'Back in {c14} as a green unit with a Steel Lance and a Vulnerary: rejoins when Astrid, once Ike has recruited '
                   "her, talks to him. If not, he leaves with the other green units at the chapter's end, for good."],
    # C19's FinalDisposition (handler 14) places Shinon as a foe (bmap19_chinon) and gives him a Brave Bow, set to drop, and a
    # Vulnerary, having no weapon. The end (handler 49) hands him over only with both flags: Rolf's talk (22) sets シノン会話ヨファ
    # (Mist's and Rhys's talks don't), and his death event (38) sets シノンを倒したのがアイク when Ike lands it; it also takes the
    # Brave Bow back.
    'PID_CHINON': ['Leaves at the start of {c9}, with Gatrie, if alive; his items go to the convoy.',
                   "Back in {c19} as a foe, with a Brave Bow he drops: rejoins at the chapter's end only if Rolf talked to him "
                   'and Ike is the one who beats him; otherwise gone for good.'],
    # C21's talks 26 and 27 (Jill and Shiharam, either way round) send her to army 1 (UnitTransferToForceByPID(PID_JILL, 1))
    # unless she has an A support (PersonGetYellLevel 3) with Mist or Lethe; Shiharam's AI is SEQ_NOMOVATK100_NOJILL_AND_TALK.
    # Opening1 (handler 22) sets the talks' flag (会話ジル−シハラム) under Normal(), true on Easy too, unless she has that support,
    # so on Easy and Normal the talk only comes with it. No later script brings her back.
    'PID_JILL': ['Hard only: if she and Shiharam talk in {c21} (either can start it) while she has no A support with Mist or '
                 'Lethe, she goes over to the enemy for good. On Easy and Normal the talk only comes with that support, and she '
                 'stays.'],
}
# C31: a four-way question, BMSetValue(0, DialogGetRes()): Tibarn 0, Naesala 1, Giffca 2, "Don't call." 3. The turn-3
# handlers place bmap31_m_tibarn_c, _m_naesala_c or _m_giffca_c by the answer. On Easy and Normal (the script's
# Normal()) it's asked on turn 2 (handler 18); on Hard, after Ashnard's first defeat (handlers 51, 22, 23).
ROYAL_NOTE = ('You pick who to call: Tibarn, Naesala, Giffca, or no one ("Don\'t call."). On Easy and Normal the question '
              'comes on turn 2 and the royal arrives on turn 3; on Hard it comes after Ashnard is first defeated.')
for _pid in ('PID_TIBARN', 'PID_NAESALA', 'PID_GIFFCA'):
    CONDITIONS[_pid] = ROYAL_NOTE
UNCONFIRMED = {}
# A unit whose creating record has the auto-level bit (flag byte 98, bit 0) with a level above the record's (the audit, 2026-12-05):
# the placement loader (0x8003eae8) keeps the higher of the record's level and the unit's own, then for the bit (0x8003d70c) adds,
# to each stat, the level x the class's growth (JobData +0x54) x a random 90-109% / 100, rounded down. Only Rhys's (Ch.2's
# bmap03_mikata_c, every difficulty's copy); every other playable unit's creating record has no bit or no higher level.
AUTO_LEVELED = {'PID_KILROY': (3, 'bmap03_mikata_')}
# The story's choices of who joins, which the Roster lets you pick (chapter files, as CONDITIONS).
CHOICES = [
    {'id': 'fe9-black-knight', 'file': 30, 'question': 'Was the Black Knight defeated in {c29}?',
     'options': [{'label': 'Defeated: Nasir joins', 'units': ['PID_NASIR']},
                 {'label': 'Not defeated (Ike escaped, or held out to turn 5): Ena joins', 'units': ['PID_ENA']}]},
    {'id': 'fe9-royal', 'file': 31, 'question': 'Who did you call in the Endgame?',
     'options': [{'label': 'Tibarn', 'units': ['PID_TIBARN']}, {'label': 'Naesala', 'units': ['PID_NAESALA']},
                 {'label': 'Giffca', 'units': ['PID_GIFFCA']}, {'label': "Don't call", 'units': []}]},
]
# What the story's promotions depend on (UnitClassChange in the chapter's script; see story_promotions()).
PROMOTION_NOTES = {
    # C20's end: Volke asks to be hired once he's been paid; "Hire." (MS_20_ED_04_03YY) makes him an Assassin.
    'PID_VOKE': 'if you pick "Hire." when he asks',
}
# Skills that need another (the learn check, 0x801058c4, asks Smite for Shove).
REQUIRES = {'SID_TACKLE2': ['SID_TACKLE']}


# The trial maps' units: zmap/always's `always_T_NN` groups. Their stats are their records' (the audit, 2026-12-05): the class's
# bases + their own + the record's stat bonuses (dispos bytes 67-74, HP to Res, added by 0x8003708c at 0x8003ed5c), with no
# auto-level bit (flag byte 0x48 / 0x4C); Serenes Forest's boss tables, checked in a test, agree. Their level is the higher of the
# record's and their own (0x8003ec64). startup.cmb's last handler, TrialAddUnit, joins each group once the round (SysGetRound) is at
# least a number: always_T_03 at 4, _05 at 6, _07 at 8, _10 at 11, _15 at 16, so each group's number is the clears before it.
TRIAL_STATS_CHECK = {
    'PID_OLIVER': (32, 6, 9, 14, 12, 25, 10, 20),
    'PID_SIHARAMU': (45, 20, 4, 17, 14, 1, 21, 13),
    'PID_PRAGUE': (43, 20, 18, 22, 23, 10, 23, 19),
    'PID_BURAISU': (54, 28, 13, 26, 18, 17, 27, 18),
    'PID_ASHNARD': (60, 35, 16, 27, 27, 0, 35, 26),
}


def trial_rounds():
    """{group: the round from which TrialAddUnit (startup.cmb's last handler) joins it}."""
    from fe9_cmb import Script
    s = Script('startup.cmb')
    h = next(x for x in s.handlers() if x['name'] == 'TrialAddUnit')
    out, n = {}, None
    for _, op, arg in s.disasm(h):
        if op == 'int':
            n = arg
        elif op == 'str' and arg.startswith('always_T_'):
            out[arg] = n
    return out


def record(folder, prefix, pid):
    """A placement record (108 bytes) of `pid` in the groups named `prefix` + difficulty letter, every copy of it."""
    out = []
    for name, raw in map_files(folder, 'dispos').items():
        if not name.startswith('dispos'):
            continue
        r = Reloc(raw)
        for o, group in r.tables:
            p = o + 4
            for _ in range(r.data[o]):
                if group.startswith(prefix) and r.string(p) == pid:
                    out.append(r.data[p:p + 108])
                p += 108
    return out


def auto_levels(pid, level, growths):
    """({stat: average gain}, {stat: (least, most)}) for a unit its creating record auto-levels (AUTO_LEVELED): each stat gains
    floor(level x growth x R / 10000), R from 90 to 109 alike."""
    rs = range(90, 110)
    avg = {s: sum(level * growths[s] * r // 10000 for r in rs) / len(rs) for s in STATS}
    span = {s: (level * growths[s] * 90 // 10000, level * growths[s] * 109 // 10000) for s in STATS}
    return avg, span
# What opens each trial map is the program's, not a script's (the Armory's words): clearing the Endgame sets bits of the trial
# word by difficulty (main.dol 0x801e3400: Easy 0x1, Normal 0x1 and 0x2, Hard 0x1, 0x2 and 0x4), a Game Boy Advance link sets
# 0x10 for The Blazing Blade and 0x20 for The Sacred Stones (0x801f5544), and the trial menu (0x801f7880) opens Trial 1 on 0x1,
# 2 on 0x2, 3 on 0x4, 4 on 0x10 or 0x20, 5 on 0x10 and 6 on 0x20.
TRIAL_CHAPTER = {'id': 'fe9-trial', 'label': 'Trial maps', 'title': 'Unlocked by clearing the story or by a Game Boy Advance link',
                 'note': "Trial 1 opens once the story is cleared, on any difficulty; Trial 2 once it's cleared on Normal or Hard; "
                         'Trial 3 once it\'s cleared on Hard. Trial 4 opens with a Game Boy Advance link to The Blazing Blade or The '
                         'Sacred Stones, Trial 5 with a link to The Blazing Blade, and Trial 6 with a link to The Sacred Stones.'}


class Reloc:
    """A pointer-relocated file inside a .cmp (dispos_*.bin): data at 0x20, then pointer offsets and table names."""

    def __init__(self, d):
        _, size, n_ptrs, n_names = struct.unpack_from('>4I', d, 0)
        ptrs_at = 0x20 + size
        names_at = ptrs_at + n_ptrs * 4
        strings_at = names_at + n_names * 8
        self.data = d[0x20:0x20 + size]
        self.ptrs = set(struct.unpack_from(f'>{n_ptrs}I', d, ptrs_at))
        self.tables = sorted((struct.unpack_from('>I', d, names_at + k * 8)[0],
                              self._c(d, strings_at + struct.unpack_from('>I', d, names_at + k * 8 + 4)[0]))
                             for k in range(n_names))

    @staticmethod
    def _c(d, o):
        return d[o:d.index(b'\0', o)].decode('shift_jis')

    def string(self, o):
        if o not in self.ptrs:
            return None
        return self._c(self.data, struct.unpack_from('>I', self.data, o)[0])


def placed(n):
    """Every unit in chapter file n's placement groups, any difficulty: [(group, PID, JID, level, side)]."""
    out = []
    for name, raw in map_files(f'bmap{n:02d}', 'dispos').items():
        if not name.startswith('dispos'):
            continue
        r = Reloc(raw)
        for o, group in r.tables:
            p = o + 4
            for _ in range(r.data[o]):
                b = r.data[p:p + 108]
                out.append((group, r.string(p), r.string(p + 4), b[96], b[97]))
                p += 108
    return out


def calls(script, h):
    """A handler's calls with their literal arguments: [(name, [args])]."""
    stack, out = [], []
    for _, op, a in script.disasm(h):
        if op in ('str', 'int'):
            stack.append(a)
        elif op == 'call':
            fn, argc = a.split('/')
            argc = int(argc)
            args = stack[len(stack) - argc:] if argc else []
            del stack[len(stack) - argc:]
            out.append((fn, args))
    return out


def talk_handovers(script, handlers):
    """{PID: [the other speaker of each talk that hands them over]}: a talk (kind 8) recruits whoever its own code, or a handler
    it calls (opcode 0x37: Ch.11's four talks with Zihark each call handler 30, which shows the talk and hands him over), moves to
    your army. A talk that hands over its other speaker isn't the first's: Ch.13's Astrid-to-Gatrie talk (37) recruits Gatrie,
    so only Ike's talk (36) recruits Astrid."""
    by_i = {h['i']: h for h in handlers}

    def followed(h, depth=0):
        out = calls(script, h)
        for _, op, a in script.disasm(h):
            callee = by_i.get(int(a, 16)) if op == 'stmt' and depth < 6 else None
            if callee and callee['i'] != h['i']:
                out += followed(callee, depth + 1)
        return out
    out = {}
    for h in handlers:
        if h['kind'] == 8 and len(h['args']) >= 2:
            pair = [script.string(x) for x in h['args'][:2]]
            for fn, a in followed(h):
                if fn == 'UnitTransferToForceByPID' and len(a) == 2 and a[1] == 0 and a[0] in pair:
                    out.setdefault(a[0], []).extend(p for p in pair if p != a[0] and p not in out[a[0]])
    return out


def chapter_label(text, n):
    """9 -> 'Ch.8', 29 -> 'Ch.27-2', 31 -> 'Endgame' (the chapter title before its colon)."""
    return text[f'MCT{n:02d}'].split(':')[0]


def chapter_id(text, n):
    """9 -> 'fe9-8', the same ids as the Armory's maps."""
    return 'fe9-' + chapter_label(text, n).lower().replace('ch.', '').replace(' ', '')


# Calls that set a placement group down on the map.
PLACING = ('InstantDisposFirst', 'InstantDispos', 'InstantDisposContinue', 'Dispos', 'DisposContinue', 'DisposAsynchronous',
           'SallyAddByGroup')


def always_groups():
    """zmap/always/dispos.cmp: the groups `Join` adds to your army ({group: [PID]}), outside any map."""
    r = Reloc(map_files('always', 'dispos')['dispos_c.bin'])
    out = {}
    for o, group in r.tables:
        p = o + 4
        for _ in range(r.data[o]):
            out.setdefault(group, []).append(r.string(p))
            p += 108
    return out


def joins(t, persons):
    """{PID: (chapter file, how, partners, turn)}: the first chapter each person joins your army. `how` is 'start'
    (at the start of the chapter), 'base' (an Info conversation at the base before it), 'talk' (a talk hands them over:
    partners are who can talk to them) or 'event' (during the chapter; `turn` when a turn event sets them down).

    What joins someone, from the scripts:
    - `Join(group)` adds a group from zmap/always (Sothe, Calill, Largo at the base; Lethe, Mordecai, Tormod and Muarim
      at a chapter's start). Groups named `always_dbg_*` are the debug starts' and are skipped.
    - `UnitTransferToForceByPID(pid, 0)`.
    - A side-0 unit in a group the script sets down that isn't a deployment template: not `mikata`/`mik...` and not an
      `event` cutscene group (Ranulf's bmap24_m01_c, Bastian and Lucia's bmap25_m01_c on turn 2).
    - `InstantDisposFirst` on a `mikata` group: the first chapters set down their new units this way.
    The other `mikata` groups are deployment templates that can list units before they join (Ranulf in Ch.21's), so
    they count only for a unit nothing else joins (Geoffrey).
    """
    always = always_groups()
    found, fallback = {}, {}

    def add(pid, n, how, with_=(), turn=None):
        if pid in persons and not pid.endswith(SCENE_SUFFIXES) and pid not in found:
            found[pid] = (n, how, list(with_), turn)

    for n in STORY:
        units = {}
        for group, pid, _, _, side in placed(n):
            units.setdefault(group, []).append((pid, side))
        script = Script(f'C{n:02d}.cmb')
        handlers = script.handlers()
        # Talks (kind 8) name both speakers; a talk recruits whoever a handover in it, or in the function it calls, moves.
        talkers = talk_handovers(script, handlers)
        for h in handlers:
            opening = h['name'].startswith(('Opening', 'FinalDisposition', 'RestoreSally'))
            for fn, a in calls(script, h):
                if fn == 'Join' and a and a[0] in always and 'dbg' not in a[0]:
                    for pid in always[a[0]]:
                        add(pid, n, 'base' if h['kind'] == 14 else 'start')
                elif fn == 'UnitTransferToForceByPID' and len(a) == 2 and a[1] == 0:
                    with_ = [p for p in talkers.get(a[0], []) if p != a[0]]
                    if h['kind'] == 8 or (h['kind'] == 256 and with_):
                        add(a[0], n, 'talk', with_)
                    else:
                        add(a[0], n, 'start' if opening else 'event')
                elif fn in PLACING:
                    for group in a:
                        if not isinstance(group, str) or group not in units:
                            continue
                        base = group.split(f'bmap{n:02d}_', 1)[-1]
                        if 'event' in base:
                            continue
                        template = base.startswith('mik')
                        for pid, side in units[group]:
                            if side != 0:
                                continue
                            if not template:
                                turn = h['args'][0] if h['kind'] == 3 and h['args'] else None
                                add(pid, n, 'start' if opening or turn is None else 'event', turn=turn)
                            elif fn == 'InstantDisposFirst':
                                add(pid, n, 'start')
                            else:
                                fallback.setdefault(pid, n)
    for pid, n in fallback.items():
        add(pid, n, 'start')
    return found


def story_promotions():
    """{PID: [(chapter file, 'start' | 'end')]}: the story's promotions, each a `UnitClassChange` on the unit a handler
    stored with `UnitGetByPID` (Ike's in Ch.18's Opening0, Volke's at Ch.19's end). They're the only way the Ranger and
    the Thief promote: the Master Seal refuses a class with SID_EVENTCC (0x8003d538), so Sothe never does."""
    out = {}
    for n in STORY:
        script = Script(f'C{n:02d}.cmb')
        for h in script.handlers():
            stored, pending, last = {}, None, None
            for _, op, a in script.disasm(h):
                if op == 'load':
                    pending = a
                elif op == 'str' and pending is not None and isinstance(a, str) and a.startswith('PID_'):
                    stored[pending] = a
                elif op == 'var':
                    last = a
                elif op == 'call' and a == 'UnitClassChange/1' and last in stored:
                    when = 'end' if h['kind'] == 1 else 'start' if h['name'].startswith('Opening') else None
                    assert when, f'a class change outside an opening or an ending: C{n:02d} handler {h["i"]}'
                    out.setdefault(stored[last], []).append((n, when))
    return out


def ranks(s):
    """'-CA------' -> {'lance': 'C', 'axe': 'A'}. '*' is a type picked at promotion."""
    return {k: c for k, c in zip(RANK_TYPES, s) if c != '-'}


def visible(sids, sk):
    """Only skills the game names and explains (the rest are flags: SID_HERO, SID_FLY, SID_HIGHER...)."""
    return [s for s in sids if s in sk and sk[s]['help']]


LABELS = {'hp': 'HP', 'str': 'Str', 'mag': 'Mag', 'skl': 'Skl', 'spd': 'Spd', 'lck': 'Lck', 'def': 'Def', 'res': 'Res'}


def laguz_class(c):
    return 'alize' in c['attributes']


def main():
    t = Tables()
    text = t.text
    persons, jobs, sk = people(t), classes(t), skills(t)
    joined = joins(t, persons)
    order = sorted(joined, key=lambda p: (joined[p][0], persons[p]['name']))
    labels = {f'c{n}': chapter_label(text, n) for n in STORY}  # CONDITIONS' and AWAY's chapters, by file: {c29} is Ch.27-2
    promotions = story_promotions()

    bio = fe9_person_biorhythm(t)
    used = set()
    units = []
    for pid in order:
        p = persons[pid]
        n, how, with_, turn = joined[pid]
        c = jobs[p['jid']]
        used.add(p['jid'])
        unit = {
            'id': pid, 'name': p['name'], 'classId': p['jid'], 'level': p['level'],
            'joinChapter': chapter_id(text, n),
            'join': {'how': how, **({'with': sorted({persons[w]['name'] for w in with_ if w in persons})} if with_ else {}),
                     **({'turn': turn} if turn else {})},
            'affinity': text[AFFINITY_LABELS[p['affinity']]],
            'bases': {s: c['bases'][s] + p['bases'][s] for s in STATS},
            'growths': p['growths'], 'fixedStart': p['fixed_start'],
            'con': c['con'] + p['con'], 'wt': c['wt'] + p['wt'],
            'ranks': ranks(p['ranks']),
            'skills': visible(p['skills'], sk),
            'biorhythm': {'curve': str(bio[pid]['period']), 'phase': bio[pid]['phase']},
        }
        if pid in CONDITIONS:
            unit['join']['note'] = CONDITIONS[pid].format(**labels)
        if pid in AWAY:
            unit['away'] = [line.format(**labels) for line in AWAY[pid]]
        if pid in promotions:
            unit['storyPromotions'] = [{'chapter': chapter_id(text, k), 'when': w,
                                        **({'note': PROMOTION_NOTES[pid]} if pid in PROMOTION_NOTES else {})}
                                       for k, w in promotions[pid]]
        if pid in UNCONFIRMED:
            unit['unconfirmed'] = UNCONFIRMED[pid]
        if pid in AUTO_LEVELED:
            n_, prefix = AUTO_LEVELED[pid]
            recs = record(f'bmap{n_:02d}', prefix, pid)
            assert recs and all(rec[98] & 1 and rec[96] < p['level'] for rec in recs), pid
            avg, span = auto_levels(pid, p['level'], c['growths'])
            unit['bases'] = {s: round(unit['bases'][s] + avg[s], 2) for s in STATS}
            shown = ', '.join(f"{LABELS[s]} {unit['bases'][s] - avg[s] + lo:g}" + (f" or {unit['bases'][s] - avg[s] + hi:g}" if hi > lo else '')
                              for s, (lo, hi) in span.items() if hi)
            unit['join']['note'] = ' '.join(x for x in (unit['join'].get('note'), (
                f"Joins with {p['level']} levels of the {c['name']}'s growths rolled on top (his creating record's auto-level bit: "
                f"each stat gains Lv × the class's growth × 90-109%, rounded down, 0x8003d70c): {shown}; shown as the average.")) if x)
        if laguz_class(c) and p['gauge'] is not None:
            unit['gauge'] = p['gauge']
        units.append(unit)

    rounds = trial_rounds()
    for group, pids in always_groups().items():
        if not group.startswith('always_T_'):
            continue
        clears = int(group.rsplit('_', 1)[1])
        assert rounds[group] == clears + 1, (group, rounds)
        r = Reloc(map_files('always', 'dispos')['dispos_c.bin'])
        o = dict((g, off) for off, g in r.tables)[group]
        jid = r.string(o + 4 + 4)
        rec = r.data[o + 4:o + 4 + 108]
        assert not rec[98] & 1, group
        bonus = [b - 256 if b > 127 else b for b in rec[67:75]]
        for pid in pids:
            p, c = persons[pid], jobs[jid]
            used.add(jid)
            bases = {s: c['bases'][s] + p['bases'][s] + bonus[k] for k, s in enumerate(STATS)}
            assert tuple(bases[s] for s in STATS) == TRIAL_STATS_CHECK[pid], (pid, bases)
            units.append({
                'id': pid, 'name': p['name'], 'classId': jid, 'level': max(rec[96], p['level']), 'joinChapter': TRIAL_CHAPTER['id'],
                'join': {'how': 'bonus', 'note': f'Joins the trial maps once the game has been cleared {clears} times, from beginning to '
                                                 f"end (startup.cmb's TrialAddUnit: from round {clears + 1})."},
                'affinity': text[AFFINITY_LABELS[p['affinity']]],
                'bases': bases,
                'growths': p['growths'], 'fixedStart': p['fixed_start'],
                'con': c['con'] + p['con'], 'wt': c['wt'] + p['wt'],
                'ranks': ranks(p['ranks']),
                'skills': visible(p['skills'], sk),
                'biorhythm': {'curve': str(bio[pid]['period']), 'phase': bio[pid]['phase']},
                **({'gauge': p['gauge']} if laguz_class(c) else {}),
                'unconfirmed': "That the round (SysGetRound) counts the clears, one more each time the game is cleared, wasn't traced "
                               'in the program; the group names the clears.',
            })

    # The classes your units start in, what those promote or transform into, and the promoted classes a choice
    # at promotion leads to.
    queue = list(used)
    while queue:
        j = queue.pop()
        other = jobs[j]['other']
        if other and other in jobs and other not in used:
            used.add(other)
            queue.append(other)
    out_classes = {}
    for j in sorted(used):
        c = jobs[j]
        promoted = 'SID_HIGHER' in c['skills']
        laguz = 'alize' in c['attributes']
        out_classes[j] = {
            'id': j, 'name': c['name'], 'tier': 'promoted' if promoted else 'base', 'laguz': laguz,
            **({'transformed': 'SID_LYCANTHROPE' in c['skills'] or c['attributes'][1:2] in (['beast'], ['bird'], ['dragon'])} if laguz else {}),
            **({'promotesTo': c['other']} if c['other'] and not promoted and not laguz else {}),
            **({'transformsTo': c['other']} if laguz and c['other'] else {}),
            # The Master Seal refuses SID_EVENTCC (0x8003d538): the Ranger and the Thief promote only by the story.
            **({'storyPromotion': True} if 'SID_EVENTCC' in c['skills'] else {}),
            'bases': c['bases'], 'caps': c['caps'], 'mov': c['mov'], 'con': c['con'], 'wt': c['wt'],
            # Loading a class (0x8001a958) gives Shove (SID_TACKLE) to every class without Canto (SID_TWICE).
            'capacity': c['capacity'], 'ranks': ranks(c['ranks']),
            'skills': visible(c['skills'], sk) + ([] if 'SID_TWICE' in c['skills'] else ['SID_TACKLE']),
        }

    # A skill is learned with the items in its list (+0x20): its own scroll (SID_AMBUSH's IID_AMBUSH, "Vantage"), or
    # the Occult scroll (IID_ESOTERIC) for a mastery skill. An item the game gives no name (Daunt's, Tempest's,
    # Blossom's...) is taken as never handed out; a skill with no item (Celerity) is never learned at all.
    item_names = {}
    o = t.named['ItemData']
    for k in range(t.u32(o)):
        p = o + 4 + k * 96
        item_names[t.ptr_string(p)] = t.name(t.ptr_string(p + 4))

    def scroll_of(sid):
        names = [item_names.get(iid) for iid in sk[sid]['items']]
        return names[0] if names and all(names) else None

    # Skills that can be learned or carried (a capacity, or a unit's or class's own).
    out_skills = {}
    learnable = set()
    for s in sk.values():
        if s['help'] and (s['capacity'] or s['item_count']):
            learnable.add(s['sid'])
    shown = learnable | {s for u in units for s in u['skills']} | {s for c in out_classes.values() for s in c['skills']}
    for sid in sorted(shown, key=lambda s: sk[s]['index']):
        s = sk[sid]
        only = s['only']
        out_skills[sid] = {
            'id': sid, 'name': s['name'], 'description': s['help'], 'capacity': s['capacity'],
            # Removing a skill (0x8017bc94) needs an icon and a capacity; a class's own skills never come off.
            'removable': bool(s['icon'] and s['capacity']),
            **({'scroll': scroll_of(sid)} if scroll_of(sid) else {}),
            **({'onlyClasses': sorted({x for x in only if x.startswith('JID_')})} if any(x.startswith('JID_') for x in only) else {}),
            **({'onlyUnits': sorted({x for x in only if x.startswith('PID_')})} if any(x.startswith('PID_') for x in only) else {}),
            **({'requires': REQUIRES[sid]} if sid in REQUIRES else {}),
        }

    # Supports: the totals RelianceData stores for C, B and A. Serenes Forest's chapter counts are these less the
    # levels already reached, for every pair (checked in the tests).
    out_supports = []
    seen = set()
    for a, b, (c_, b_, a_) in supports(t):
        if not b or a not in persons or b not in persons:
            continue
        key = tuple(sorted((a, b)))
        if key in seen:
            continue
        seen.add(key)
        out_supports.append({'a': key[0], 'b': key[1], 'points': [c_, b_, a_]})

    out_bands = bands(t, jobs)

    chapters = [{'id': chapter_id(text, n), 'label': chapter_label(text, n),
                 'title': ' '.join(text[f'MCT{n:02d}'].split(':', 1)[-1].split())} for n in STORY] + [TRIAL_CHAPTER]
    choices = [{'id': c['id'], 'chapter': chapter_id(text, c['file']), 'question': c['question'].format(**labels),
                'options': c['options']} for c in CHOICES]
    ids = {u['id'] for u in units}
    for c in choices:
        for opt in c['options']:
            assert all(u in ids for u in opt['units']), opt

    # The biorhythm (scripts/tellius_biorhythm.py): one wave per period (every unit's is 30), its points with the game's values
    # and states, each state's effects, and where each chapter puts the wave before a unit's phase is taken off.
    periods = sorted({u['biorhythm']['curve'] for u in units}, key=int)
    biorhythm = {
        'moves': 'chapter',
        'curves': {k: {'amplitude': 1, 'offset': 0, 'frequency': 1, 'period': int(k),
                       'points': [{'value': round(v, 4), 'state': st} for v, st in (fe9_value_at_point(i, int(k)) for i in range(int(k)))]}
                   for k in periods},
        'effects': [{'state': st, **{f: v for f, v in fe9_effects(st).items() if f in ('hit', 'avoid')}} for st in STATES],
        'chapterShift': {chapter_id(text, n): (FE9_TIME_BASE + FE9_STEPS_PER_CHAPTER * n) % FE9_DEFAULT_PERIOD for n in STORY},
        'perChapter': FE9_STEPS_PER_CHAPTER, 'battlesPerPoint': FE9_BATTLES_PER_STEP,
    }
    # Only Hit and Avoid are ever moved (0x80277888).
    assert all(not v for st in STATES for f, v in fe9_effects(st).items() if f not in ('hit', 'avoid'))

    def js(v):
        return json.dumps(v, ensure_ascii=False)

    lines = [
        '// Generated by scripts/build-fe9-units.py from the user\'s own Path of Radiance files. Don\'t edit by hand.',
        'import type { TelliusBand, TelliusBiorhythm, TelliusChapter, TelliusChoice, TelliusClass, TelliusSkill, TelliusSupport, '
        "TelliusUnit } from '../../tellius/types'",
        '',
        f'export const FE9_CHAPTERS: TelliusChapter[] = {js(chapters)}',
        '',
        'export const FE9_UNITS: TelliusUnit[] = [',
        *[f'  {js(u)},' for u in units],
        ']',
        '',
        'export const FE9_CLASSES: Record<string, TelliusClass> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_classes.items()],
        '}',
        '',
        'export const FE9_SKILLS: Record<string, TelliusSkill> = {',
        *[f'  {js(k)}: {js(v)},' for k, v in out_skills.items()],
        '}',
        '',
        'export const FE9_SUPPORTS: TelliusSupport[] = [',
        *[f'  {js(s)},' for s in out_supports],
        ']',
        '',
        '// Accessories that change growth rates (the bands and the Knight Ward).',
        'export const FE9_BANDS: TelliusBand[] = [',
        *[f'  {js(b)},' for b in out_bands],
        ']',
        '',
        "// The story's choices of who joins.",
        'export const FE9_CHOICES: TelliusChoice[] = [',
        *[f'  {js(c)},' for c in choices],
        ']',
        '',
        '// The biorhythm: a 30-point wave that moves 7 points a chapter and 1 for every 10 battles (scripts/tellius_biorhythm.py).',
        f'export const FE9_BIORHYTHM: TelliusBiorhythm = {js(biorhythm)}',
        '',
    ]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(f'{len(units)} units, {len(out_classes)} classes, {len(out_skills)} skills, {len(out_supports)} supports, '
          f'{len(out_bands)} bands -> {OUT}')


if __name__ == '__main__':
    main()
