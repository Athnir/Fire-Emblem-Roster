"""Write src/data/fe16/fe16Units.ts: Fire Emblem: Three Houses' units, classes, supports and what they learn, from the user's own
dump (the 1.2.0 update and the DLC, as scripts/fe16_extract.py copies them out; scripts/fe16_units.py reads them). Formats in
data-raw/fe16/README.md.

    python scripts/fe16_extract.py      (once: copies the files out of the NSPs)
    python scripts/build-fe16-units.py
"""
import json
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fe16_data as D  # noqa: E402
import fe16_units as U  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'fe16', 'fe16Units.ts')

STATS = ['hp', 'str', 'mag', 'dex', 'spd', 'lck', 'def', 'res', 'cha']
STAT_OF = dict(zip(['HP', 'Str', 'Mag', 'Dex', 'Spd', 'Lck', 'Def', 'Res', 'Cha', 'Mov'], STATS + ['mov']))
SKILL_OF = dict(zip(U.SKILLS, ['sword', 'lance', 'axe', 'bow', 'brawl', 'reason', 'faith', 'authority', 'armor', 'riding', 'flying']))

# The classes a unit can be. Every certification exam's class (the Pegasus Knight is 54, the playable one; 23 is the foes'), the
# DLC's four (Abyssian Exam Pass), and the unique classes of the units who have them. The rest are the foes' and the story's.
GENERAL = [c for c in range(0, 40) if c not in (6, 17, 23)] + [54, 84, 85, 86, 87]
# Who alone can be in a unique class (the class lists' test, 0x651160: the Lord is persons 2-4's alone; the unique classes are
# offered only once certified, and only the story certifies them), and how each is given.
UNIQUE = {
    6: ['edelgard', 'dimitri', 'claude'],   # Lord
    56: ['edelgard'], 40: ['edelgard'],     # Armored Lord, Emperor
    57: ['dimitri'], 44: ['dimitri'],       # High Lord, Great Lord
    58: ['claude'], 17: ['claude'],         # Wyvern Master, Barbarossa
    42: ['byleth-m', 'byleth-f'],           # Enlightened One
    91: ['jeritza'],                        # Death Knight
    43: None,                               # Dancer: the White Heron Cup's candidates (HERON_CUP)
}
# Who can be the White Heron Cup's representative, and so the Dancer (user, 2026-11-04: dancer skills only for those who can be one):
# LO00_09.bsi (archive file 274, Chapter 9's monastery script on every route: fixed_flow +14 = 39) has one ChooseForHeronCup event
# group per candidate, each needing the person in your army and alive: persons 2-25 (the 24 students, the house leaders among them)
# and 27 (Flayn). Not Byleth, the staff and knights, Jeritza, Anna or the Ashen Wolves.
HERON_CUP = list(range(2, 26)) + [27]
# What winning the Cup teaches with the class (0x1ffaf0): Sword Avo +20 (ability 56, 0x4124f0) and Sword Dance (art 76, 0x412420).
HERON_CUP_ABILITY, HERON_CUP_ART = 56, 76
GIVEN = {
    56: 'The story gives it at the time skip (0x3d91b0), with Aymr: Crimson Flower.',
    57: 'The story gives it at the time skip (0x3d91b0): Azure Moon.',
    58: 'The story gives it at the time skip (0x3d91b0), with Failnaught: Verdant Wind.',
    40: 'The story certifies it at the start of Crimson Flower\'s Chapter 16 (a ceremony, 0x253e50): no level or seal needed.',
    44: 'The story certifies it at the start of Azure Moon\'s Chapter 16 (a ceremony, 0x253e50): no level or seal needed.',
    17: 'The story certifies it at the start of Verdant Wind\'s Chapter 17 (a ceremony, 0x253e50): no level or seal needed.',
    42: 'The story certifies it in Chapter 11 (a ceremony, 0x1d5280).',
    43: 'Certified for the White Heron Cup\'s winner (Chapter 9, 0x1ffaf0), its only source: one unit a playthrough, a student or Flayn.',
    91: 'The class Jeritza joins in; no one else is offered it.',
}
# A class whose exam needs another class certified first (0x632c90; the DLC's in 0x64e590): the Dark Bishop the Dark Mage, the
# Trickster the Thief (0x64e840).
REQUIRES = {29: 15, 84: 8}
# The units whose growths Aptitude raises by 20 (ability property 58, summed by 0x3d3020): Cyril's personal ability is the only one.
APTITUDE = 'Aptitude'
# fixed_flow.bin's route tables (file 7, sections 0-3) and fixed_scenario.bin (file 22): the level a unit recruited, or joining by
# the story, gets in each chapter's month (0x3d0dc0: the chapter's battle +0x1e, its +0x1c).
FLOW_ROUTES = {0: 'ss', 1: 'am', 2: 'vw', 3: 'cf'}
CLASSES = GENERAL + list(UNIQUE)

HOUSE_ROUTES = {'Black Eagles': ['cf', 'ss'], 'Blue Lions': ['am'], 'Golden Deer': ['vw']}
ALL_ROUTES = ['cf', 'ss', 'am', 'vw']

# Persons 0-34 and the DLC's (1040-1043, 1045, 1046) are the playable characters; Jeralt, Rhea and Sothis have records but aren't.
NOT_PLAYABLE = {35, 36, 37, 1044}
# The paid DLC's (Cindered Shadows' Ashen Wolves, the Expansion Pass's Anna), behind the Roster's switch (the user's call, 2026-11-26:
# any paid DLC off by default, what came free on). Jeritza (1045) came with the free update 1.1.0, so he isn't one.
DLC = {1040, 1041, 1042, 1043, 1046}
NO_RECRUIT = {2, 3, 4, 5, 12}   # the house leaders, Hubert and Dedue: no requirement to meet (fixed_lobby_common.bin section 4)

# Routes each unit can be yours on, where it isn't simply "every route" (a student, recruited or in their own house). Joins the
# files don't spell out (the scripted ones) are Serenes Forest's, kept as notes marked unconfirmed until traced.
ROUTES = {
    2: ['cf', 'ss'], 5: ['cf', 'ss'],                     # Edelgard, Hubert (Silver Snow: until the end of Part I)
    3: ['am'], 12: ['am'], 4: ['vw'],                     # Dimitri, Dedue, Claude
    26: ['ss', 'am', 'vw'],                               # Seteth
    30: ['am'],                                           # Gilbert
    32: ['ss', 'am', 'vw'], 34: ['ss', 'am', 'vw'],       # Catherine, Cyril (monastery script: not on the Black Eagles' path before 12)
    24: ['ss', 'am', 'vw'],                               # Hilda (the same)
    # Jeritza joins on Crimson Flower alone (the time skip, 0x3d91b0: his unlock bit, bit 5 of the add-on word +0x64). Anna's talk
    # (the update's LO11_00.bsi, event 3) has no route condition: every route.
    1045: ['cf'],
}
# The chapter each unit can first be yours in, by the house taught (what the spoiler block opens; 1 when not listed): the monastery
# script's recruitment windows (file 360's RecruitTalk events), and for those who join on their own the program's (0x3d7720, run as each
# scenario ends; the time skip, 0x3d91b0); Jeritza's and Anna's are the Armory's (Fire Emblem Wiki's: no script read places them). The
# Ashen Wolves are in the main story's Abyss from Chapter 2 in every house (the DLC's Abyss script, DLC file 720: `abyss_firsts`).
JOINS_AT = {
    1040: {'be': 2, 'bl': 2, 'gd': 2},       # Yuri: the Abyss
    1041: {'be': 2, 'bl': 2, 'gd': 2},       # Balthus
    1042: {'be': 2, 'bl': 2, 'gd': 2},       # Constance
    1043: {'be': 2, 'bl': 2, 'gd': 2},       # Hapi
    24: {'be': 12},                          # Hilda: on the Black Eagles' path, Silver Snow from Chapter 12
    26: {'be': 12, 'bl': 12, 'gd': 12},      # Seteth: on his own
    27: {'be': 7, 'bl': 7, 'gd': 7},         # Flayn: on her own
    28: {'be': 8, 'bl': 8, 'gd': 8},         # Hanneman
    29: {'be': 8, 'bl': 8, 'gd': 8},         # Manuela
    30: {'bl': 13},                          # Gilbert: on his own, Azure Moon
    31: {'be': 11, 'bl': 11, 'gd': 11},      # Alois
    32: {'be': 12, 'bl': 4, 'gd': 4},        # Catherine
    33: {'be': 5, 'bl': 5, 'gd': 5},         # Shamir
    34: {'be': 12, 'bl': 5, 'gd': 5},        # Cyril
    1045: {'be': 13},                        # Jeritza: Crimson Flower's time skip
    1046: {'be': 3, 'bl': 3, 'gd': 3},       # Anna: her talk (LO11_00 event 3: HasDLC(0), chapter >= 3)
}
AUTO = {
    26: 'Joins on his own after Chapter 11, so from Chapter 12 (0x3d7720). On Azure Moon and Verdant Wind only if Flayn is in your '
        'army; never on Crimson Flower.',
    27: 'Joins on her own after Chapter 6, in every house, so from Chapter 7 (0x3d7720).',
    30: 'Joins on his own at the time skip, Azure Moon only (0x3d91b0); Chapter 13\'s script brings him onto the map on turn 3.',
    # The time skip adds him through the join (0x3d0dc0) after the chapter variable has moved on (0x3d8ac8): Chapter 13's level, 27.
    1045: 'Joins on his own at the time skip on Crimson Flower, so from Chapter 13, at Lv 27.',
}
# The units no stat, skill or level asks anything of (the recruit check, 0x2423c0, returns before them): the Ashen Wolves on the
# Cindered Shadows chapter their event flag stands for (1907 + the chapter: 0x2424d4, the table at 0xcdf6f8), Anna on her DLC alone
# (0x242494).
WOLF_CHAPTER = {1040: 6, 1041: 4, 1042: 2, 1043: 5}
NO_REQUIREMENT = set(WOLF_CHAPTER) | {1046}
NOTES = {
    15: 'Joins a female Byleth with no requirements (the recruitment record\'s flag).',
    24: 'On the Black Eagles\' path, only from Chapter 12 on Silver Snow (the monastery script).',
    32: 'On the Black Eagles\' path, only from Chapter 12 on Silver Snow (the monastery script), where she joins on her own after '
        'Chapter 11 (0x3d7720).',
    33: 'On Silver Snow she joins on her own after Chapter 11 if she isn\'t yours yet (0x3d7720).',
    34: 'On the Black Eagles\' path, only from Chapter 12 on Silver Snow (the monastery script), where he joins on his own after '
        'Chapter 11 (0x3d7720).',
    1040: 'Cindered Shadows (DLC). In the main story he is in the Abyss from Chapter 2, in every house (the DLC\'s Abyss script), '
          'and talking to him there recruits him once Chapter 6 of Cindered Shadows is cleared, with no stat or skill to meet. The paralogue A '
          'Cursed Relic places him as your unit or a green one.',
    1041: 'Cindered Shadows (DLC). In the main story he is in the Abyss from Chapter 2, in every house (the DLC\'s Abyss script), '
          'and talking to him there recruits him once Chapter 4 of Cindered Shadows is cleared, with no stat or skill to meet. His paralogue '
          'is Black Market Scheme.',
    1042: 'Cindered Shadows (DLC). In the main story she is in the Abyss from Chapter 2, in every house (the DLC\'s Abyss script), '
          'and talking to her there recruits her once Chapter 2 of Cindered Shadows is cleared, with no stat or skill to meet. Her paralogue is '
          'A Cursed Relic.',
    1043: 'Cindered Shadows (DLC). In the main story she is in the Abyss from Chapter 2, in every house (the DLC\'s Abyss script), '
          'and talking to her there recruits her once Chapter 5 of Cindered Shadows is cleared, with no stat or skill to meet. Her paralogue is '
          'Black Market Scheme.',
    1045: 'Added by the free update 1.1.0 (not DLC).',
    1046: 'Expansion Pass (DLC). Recruited by talking to her at the monastery from Chapter 3, in every house, with no stat or '
          'skill to meet; her paralogue The Secret Merchant needs her recruited.',
}
# The chapter units leave in for good, by route (with the spoiler block on, they drop out from then). Serenes Forest's, not traced.
LEAVES_AT = {2: {'ss': 12}, 5: {'ss': 12}, 27: {'cf': 12}}
# When units leave and come back (spoilers: blank under the spoiler block). Ashe's, Lorenz's and Dedue's read in the program (the time
# skip, 0x3d91b0; the story's joins and leaves, 0x3d7720; the battles' PersuadeKill, text table 0 #483-485); the rest Serenes Forest's,
# not traced.
AWAY = {
    2: ['Silver Snow: leaves at the end of Part I, in Chapter 11 (Serenes Forest; not traced).'],
    5: ['Silver Snow: leaves at the end of Part I, in Chapter 11 (Serenes Forest; not traced).'],
    27: ['Crimson Flower: leaves in Chapter 11 (Serenes Forest; not traced).'],
    12: ['Azure Moon: leaves as Part II begins (0x3d7720). He rejoins on turn 2 of Chapter 16 only if War for the Weak was cleared '
         'in Part I; otherwise he is lost.'],
    14: ['Recruited from another house, he leaves at the time skip on Silver Snow and Verdant Wind (not Crimson Flower), 3 levels '
         'up (0x3d91b0), and fights you in Chapter 15. Once he\'s defeated you\'re asked to persuade or kill him; persuading him '
         'brings him back.'],
    19: ['Recruited from another house, he leaves at the time skip on Silver Snow and Azure Moon (not Crimson Flower), 3 levels '
         'up (0x3d91b0), and fights you in Chapter 16. Once he\'s defeated you\'re asked to persuade or kill him; persuading him '
         'brings him back.'],
    22: ['Crimson Flower: if she wasn\'t recruited, defeating her in Chapter 14 recruits her (Serenes Forest; not traced).'],
}


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def unit_id(c):
    if c['person'] in (0, 1):
        return 'fe16-byleth-' + c['gender'].lower()
    return 'fe16-' + slug(c['name'])


def stats(d, keys=STATS, extra=()):
    return {STAT_OF[k]: v for k, v in d.items() if STAT_OF.get(k) in list(keys) + list(extra)}


def ranks_of(d):
    return {SKILL_OF[k]: v for k, v in d.items() if v}


HOUSE_KEYS = {'be': ('Black Eagles', 0), 'bl': ('Blue Lions', 1), 'gd': ('Golden Deer', 2)}   # the house and its route number


def talk_holds(t, route, chapter):
    """A recruit talk's route and chapter checks (ChapterSelect, Route) for a route number and chapter; None for anything else."""
    if t[0] in ('and', 'or'):
        vals = [v for v in (talk_holds(k, route, chapter) for k in t[1]) if v is not None]
        return (all(vals) if t[0] == 'and' else any(vals)) if vals else None
    name, args = t
    if name == 'Route':
        res = (args[1] == route) == bool(args[2])
    elif name == 'ChapterSelect':
        res = [chapter < args[1], chapter <= args[1], chapter == args[1], chapter >= args[1], chapter > args[1]][args[2]]
    else:
        return None
    return not res if args[0] else res


def check_windows(by_person):
    """The recruitment windows in JOINS_AT are the monastery script's: each house's first chapter must be the first whose recruit talk
    holds by its route number (Chapter 12 is the Black Eagles' Silver Snow, route 0), a house's own students left out."""
    for p, talks in U.recruit_talks().items():
        if p not in by_person or p in NO_RECRUIT:
            continue
        for key, (house, route) in HOUSE_KEYS.items():
            if by_person[p]['join'].get('house') == house:
                continue
            first = next((ch for ch in range(1, 13) if any(talk_holds(t['conditions'], route, ch) is not False for t in talks)), None)
            want = JOINS_AT.get(p, {}).get(key, 1)
            assert first == want, (by_person[p]['name'], key, first, want)
    # The Ashen Wolves have no recruit talk: the DLC's Abyss script has them from its first chapter, in every house.
    firsts = abyss_firsts()
    for p in WOLVES:
        assert all(JOINS_AT[p].get(key) == firsts[p] for key in HOUSE_KEYS), (by_person[p]['name'], JOINS_AT[p], firsts.get(p))


ABYSS_SCRIPT = 720               # the DLC's Abyss script for White Clouds (DLC file 720: Chapters 2 to 12)
WOLVES = (1040, 1041, 1042, 1043)


def _flat(t):
    if t[0] in ('and', 'or'):
        for k in t[1]:
            yield from _flat(k)
    else:
        yield t


def abyss_firsts():
    """{person: the first chapter the DLC's White Clouds Abyss script (DLC file 720) tests them in}: each chapter's events place the
    Ashen Wolves in the Abyss (PlaceCharacterInAbyss) and give each a talk by whether they've joined (RecruitmentCheckMonastery: bit 1
    of the person's status byte, 0x5455fc), under that chapter's check (ChapterSelect ==) and no route check, so in every house. The
    Abyss's own people come from Chapter 2 too (DLC file 730); nothing has them in Chapter 1."""
    out, routed = {}, {}
    for e in D.parse_events(D.dlc_file(ABYSS_SCRIPT)):
        leaves = list(_flat(e['conditions']))
        chs = [a[1] for n, a in leaves if n == 'ChapterSelect' and not a[0] and a[2] == 2]
        for n, a in leaves:
            if n == 'RecruitmentCheckMonastery' and chs:
                out[a[1]] = min([out.get(a[1], 99)] + chs)
                if any(x == 'Route' for x, _ in leaves):
                    routed.setdefault(a[1], set()).update(chs)
    # A route check only picks a later talk's words (Balthus's in Chapter 7, Constance's in 12), never the first chapter's.
    assert not any(out[p] in chs for p, chs in routed.items()), routed
    return out


def when_text(talks):
    """The monastery script's window for a recruitment talk, in plain words."""
    if not talks:
        return None
    t = talks[0]['when']
    if t.startswith('any chapter'):
        return None
    t = t.replace('route is Black Eagles / Silver Snow', "on the Black Eagles' path").replace('route is Blue Lions / Azure Moon', 'Azure Moon')
    t = t.replace('route is Golden Deer / Verdant Wind', 'Verdant Wind').replace('chapter >= ', 'from Chapter ').replace(' and ', ', ')
    return t.strip('()').replace('(', '').replace(')', '')


def build():
    chars = [c for c in U.characters() if c['playable']]
    by_person = {c['person']: c for c in chars}
    check_windows(by_person)
    classes = {c['id']: c for c in U.classes()}
    names = {c['person']: unit_id(c) for c in chars}
    learn_kind = {}

    units = []
    GOALS.update(study_goals())
    TUTORS.update(tutors())
    for c in chars:
        p = c['person']
        uid = unit_id(c)
        rec = c['recruitment']
        house = c['join'].get('house')
        if p in (0, 1):
            how = 'lord'
        elif p in AUTO:
            how = 'auto'
        elif p in NO_REQUIREMENT:
            how = 'recruit'
        elif house and p not in NO_RECRUIT:
            how = 'student'
        elif house:
            how = 'house'
        else:
            how = 'recruit'
        recruit = None
        if p in NO_REQUIREMENT:
            recruit = {'window': f'once Chapter {WOLF_CHAPTER[p]} of Cindered Shadows is cleared' if p in WOLF_CHAPTER
                       else 'from Chapter 3'}
        elif p in AUTO:
            recruit = None
        elif rec and p not in NO_RECRUIT:
            recruit = {}
            if rec['stat']:
                recruit['stat'] = {'stat': STAT_OF[rec['stat']['stat']], 'value': rec['stat']['value']}
            if rec['skill']:
                recruit['skill'] = {'skill': SKILL_OF[rec['skill']['skill']], 'rank': rec['skill']['rank']}
            if rec['byleth_level'] is not None:
                recruit['bylethLevel'] = rec['byleth_level']
            if rec['auto_with_female_byleth']:
                recruit['femaleByleth'] = True
            w = when_text(c['recruit_talk'])
            if w:
                recruit['window'] = w
        learns = []
        for a in c['abilities']['learned']:
            learns.append({'skill': SKILL_OF[a['skill']], 'rank': a['rank'], 'name': a['name'], 'kind': 'ability'})
        for a in c['arts']:
            learns.append({'skill': SKILL_OF[a['skill']], 'rank': a['rank'], 'name': a['name'], 'kind': 'art'})
        for school, ss in c['spells'].items():
            for s in ss:
                learns.append({'skill': SKILL_OF[school], 'rank': s['rank'], 'name': s['name'], 'kind': 'spell'})
        order = {r: i for i, r in enumerate(U.RANKS)}
        learns.sort(key=lambda x: (list(SKILL_OF.values()).index(x['skill']), order[x['rank']]))
        bud = c['budding_talent']
        personal = [x['name'] for x in (c['abilities']['personal'], c['abilities']['personal_part2']) if x]
        u = {
            'id': uid,
            'name': c['name'],
            'female': c['gender'] == 'F',
            'house': house,
            'allegiance': c['allegiance']['name'],
            'classId': str(c['class']['id']),
            'level': 1,
            'bases': stats(c['bases'], extra=['mov']),
            'growths': stats(c['growths']),
            'caps': stats(c['caps']),
            'crests': [{'name': k['name'], 'minor': k['minor']} for k in c['crests']],
            'ranks': ranks_of(c['skill_ranks']),
            'strengths': [SKILL_OF[k] for k, v in c['proficiency'].items() if v == 'strength'],
            'weaknesses': [SKILL_OF[k] for k, v in c['proficiency'].items() if v == 'weakness'],
            'personal': personal,
            'learns': learns,
            'certified': [str(k['id']) for k in c['certified_classes']],
            'routes': ROUTES.get(p, ALL_ROUTES),
            'join': {'how': how, **({'house': house} if house else {}), **({'note': AUTO[p]} if p in AUTO else {})},
        }
        if bud:
            # Section 11's +2: the training sessions in the skill it buds after (0x22308c: a counter at unit +0xc6 + skill, raised by
            # instruction and faculty training, 0x4149a0), its three stars at a third, two thirds and all of it (0x6642f4).
            u['budding'] = {'skill': SKILL_OF[bud['skill']], 'name': bud['unlocks']['name'], 'kind': bud['unlocks']['kind'],
                            'sessions': bud['param']}
        if p in GOALS:
            u['goals'] = GOALS[p]
        if p in TUTORS:
            u['tutors'] = TUTORS[p]
        if recruit is not None:
            u['recruit'] = recruit
        if p in NOTES:
            u['notes'] = [NOTES[p]]
        if p in AWAY:
            u['away'] = AWAY[p]
        if p in JOINS_AT:
            u['joinsAt'] = JOINS_AT[p]
        # The level-up's two-point minimum (persondata section 3 +8 bit 7, 0x3d3020) and the time skip's level-ups (its +0, 0x3d91b0).
        if c['raw']['section3_flags8'] & 0x80:
            u['minimumTwo'] = True
        if c['raw']['section3_bytes0_2'][0]:
            u['timeskipLevels'] = c['raw']['section3_bytes0_2'][0]
        if rec and (rec['class_early'] or rec['class_late']):
            u['recruitClasses'] = [str(rec['class_early']['id']) if rec['class_early'] else u['classId'],
                                   str(rec['class_late']['id']) if rec['class_late'] else u['classId']]
        if p in LEAVES_AT:
            u['leavesAt'] = LEAVES_AT[p]
        if p in DLC:
            u['dlc'] = True
        units.append(u)

    out_classes = {}
    for n in CLASSES:
        c = classes[n]
        cert = c['certification']
        who = UNIQUE.get(n)
        cls = {
            'id': str(n),
            'name': c['name'],
            'tier': c['tier_name'],
            'level': c['level_needed'] or 0,
            'bases': stats(c['bases'], keys=STATS[:-1]),
            'growths': stats(c['growths'], extra=['mov']),
            'boosts': stats(c['boosts'], extra=['mov']),
            'types': c['class_types'],
            'gender': {'M': 'male', 'F': 'female'}.get(cert['gender'], 'any'),
            'mastery': [x['name'] for x in (c['mastery_ability'], c['mastery_art']) if x],
            'abilities': [x['name'] for x in c['class_abilities']],
        }
        if c['name_female']:
            cls['nameFemale'] = c['name_female']
        mount = {STAT_OF[k]: v for k, v in c['mount_bonus'].items() if v}
        if mount:
            cls['mount'] = mount
        # The class's certification ranks (classdata section 1 +4..+14): a unit joining partway in it is raised to them (0x3d1ba0).
        if cert['ranks']:
            cls['ranks'] = ranks_of(cert['ranks'])
        # The skill EXP it adds to each action in a skill (+57..+67, after Discipline's: 0xd5448), and the class EXP to master it (+74).
        bonus = {SKILL_OF[k]: v for k, v in c['skill_bonus'].items() if v}
        if bonus:
            cls['skillBonus'] = bonus
        cls['masteryExp'] = c['mastery_exp']
        # Every exam class's, and the Lord's (class 6: persons 2-4 alone, 0x651160, at Lv 10 with an Intermediate Seal).
        if n in GENERAL or n == 6:
            cls['exam'] = {'seal': cert['item']['name'] if cert['item'] else None, 'ranks': ranks_of(cert['ranks']), 'cost': cert['cost']}
            # The pass rate (0x633f60) takes a beginner exam's (tier 1) smallest shortfall, any one skill being enough; the others add
            # every skill's up.
            if c['tier'] == 1:
                cls['exam']['anyOne'] = True
        # The growths a unit joining partway is levelled with (classdata +0x13 HP, +0x1e Str to Cha: 0x3d4260).
        cls['joinGrowths'] = stats(c['enemy_growths'], extra=['mov'])
        if n in GIVEN:
            cls['given'] = GIVEN[n]
        if n in REQUIRES:
            cls['requires'] = str(REQUIRES[n])
        if who is not None:
            cls['who'] = ['fe16-' + w for w in who]
        if n == 43:
            cls['unique'] = True
            cls['who'] = [names[p] for p in HERON_CUP]
            cls['alsoTeaches'] = [U.T(U.T_ABILITY + HERON_CUP_ABILITY), U.T(U.T_ART + HERON_CUP_ART)]
        if n in (84, 85, 86, 87):
            cls['dlc'] = True
        out_classes[str(n)] = cls

    supports = []
    for s in U.supports():
        if not s['talks']:
            continue
        pairs = []
        if s['a'] in (0, 1):
            for g, flag in (('m', 's_male_byleth'), ('f', 's_female_byleth')):
                talks = [t for t in s['talks'] if t != 'S' or s.get(flag)]
                pairs.append(('fe16-byleth-' + g, talks))
        else:
            pairs.append((names.get(s['a']), s['talks']))
        for a, talks in pairs:
            b = names.get(s['b'])
            sup = {'a': a, 'b': b or 'fe16-' + slug(s['b_name']), 'talks': talks}
            if not b:
                sup['npc'] = s['b_name']
            if s['paired_ending']:
                sup['pairedEnding'] = True
            # +8: the pair's support point bonus in percent (0x41c394 scales every gain the adder 0x41c0f0 makes by (100 + it) / 100).
            if s['value8']:
                sup['bonus'] = s['value8']
            supports.append(sup)

    abilities = {a['name']: a['description'] for a in U.abilities() if a['name']}
    # fixed_skill.bin section 0 +3: the upgrade group (255: none).
    chains = level_chains([(a['upgrade_group'], a['id'], a['name']) for a in U.abilities() if a['name'] and a['upgrade_group'] != 255])
    arts = {a['name']: a['description'] for a in U.arts() if a['name']}
    art_stats = {a['name']: art_stat(a) for a in U.arts() if a['name']}
    crest_rates = {c['name']: [c['rate_major'], c['rate_minor'], c['rate_item']] for c in U.crests() if c['name'] and 'rate_major' in c
                   and not c['minor']}
    spells = {s['name']: s['description'] for s in U.spells() if s['name']}
    rank_rewards = [{'skill': SKILL_OF[r['skill']], 'rank': r['rank'], 'name': r['name'], 'kind': r['kind']} for r in U.rank_rewards()]
    crests = {c['name']: c['description'] for c in U.crests() if c['name']}
    scenarios = D.table(22, 0)
    join_levels = {}
    for k, route in FLOW_ROUTES.items():
        levels = []
        for r in D.table(7, k):
            levels.append(scenarios[r[0x1E]][0x1C] if r[0x1E] != 0xFF else None)
        join_levels[route] = levels
    spell_stats = {s['name']: spell_stat(s) for s in U.spells() if s['name']}
    affection, tea = affection_of(chars, names)
    # The support points each level needs (fixed_growthdata.bin section 4: C, C+, B, B+, A, A+, S).
    thresholds = [struct.unpack_from('<H', r, 0)[0] for r in D.table(9, 4)]
    return (units, out_classes, supports, abilities, arts, spells, rank_rewards, crests, join_levels, chains, spell_stats,
            affection, tea, art_stats, crest_rates, thresholds)


# How the Spells tab names what a spell is effective against (the class types, fixed_data.bin section 1 +14).
EFFECTIVE_WORDS = {'Infantry': 'infantry', 'Armored': 'armored units', 'Cavalry': 'cavalry', 'Flying': 'flying units',
                   'Dragon': 'dragons', 'Monster': 'monsters'}
QUAKE = 13   # +4: the whole map
# A max range of 100 or more is worked out from the caster's shown Mag (the range function 0xaffe0, its table at 0xcda108): 100, 110
# and 120 half of it, 1 below Mag 4; 101, 111 and 121 a quarter of it, 1 below Mag 8.
MAG_RANGES = {**{v: 'half its caster\'s Mag (1 below Mag 4)' for v in (100, 110, 120)},
              **{v: 'a quarter of its caster\'s Mag (1 below Mag 8)' for v in (101, 111, 121)}}


def art_stat(a):
    """A combat art's numbers (fixed_data.bin section 7): Mt, Hit, Avo and Crit it adds, the uses it costs, its range, what it's
    effective against and the class it needs (a class-only art works only in that class)."""
    lo, hi = a['range']
    out = {'mt': a['mt'], 'hit': a['hit'], 'avo': a['avo'], 'crit': a['crit'], 'cost': a['cost'],
           'range': str(lo) if lo == hi else f'{lo}-{hi}', 'effective': [EFFECTIVE_WORDS[e] for e in a['effective']]}
    if a['class_needed']:
        out['classOnly'] = str(a['class_needed']['id'])
    if a['flags'] & 1:
        out['magic'] = True
    return out


GOALS = {}
TUTORS = {}


def study_goals():
    """persondata section 14 (51 x 6): u16 a skill bit mask, the person's two study goals, u16 the person (the join raises them:
    0x3d48f0)."""
    out = {}
    for r in D.table(12, 14):
        mask, p = struct.unpack_from('<HH', r, 0)
        if mask and p != 0xFFFF:
            out.setdefault(p, [SKILL_OF[U.SKILLS[k]] for k in range(11) if mask >> k & 1])
    return out


def tutors():
    """persondata section 13 (51 x 6): u16 a skill bit mask (the person's strengths), u16 the person, +4 1 for those who tutor Byleth
    in faculty training, in those skills."""
    out = {}
    for r in D.table(12, 13):
        mask, p, flag = struct.unpack_from('<HHB', r, 0)
        if flag == 1 and mask and p != 0xFFFF:
            out.setdefault(p, [SKILL_OF[U.SKILLS[k]] for k in range(11) if mask >> k & 1])
    return out


def spell_stat(s):
    """A spell as the Spells tab shows it: its kind, numbers, range (a max of 100 or more is worked out from Mag, as its help text
    says; Quake's the whole map) and the help text, with what the flags add where the text doesn't say it."""
    text = ' '.join(s['description'].split())
    lo, hi = s['range']
    rng = ('the whole map' if s['does'] == QUAKE else f'{lo} to {MAG_RANGES[hi]}' if hi in MAG_RANGES
           else str(lo) if lo == hi else f'{lo}-{hi}')
    notes = []
    if s['flags'] & 0x10 and 'follow-up' not in text:
        notes.append('Cannot make follow-up attacks.')
    if s['flags'] & 0x04 and '1 HP' not in text:
        notes.append('Foes hit are left with 1 HP.')
    if s['flags'] & 0x08 and 'flier' not in text:
        notes.append("Can't hit fliers.")
    return {'kind': s['kind'], **({'heals': True} if s['heals'] else {}), 'mt': s['mt'], 'hit': s['hit'], 'crit': s['crit'],
            'wt': s['wt'], 'range': rng, 'uses': s['uses'], 'effective': [EFFECTIVE_WORDS[e] for e in s['effective']], 'text': text,
            **({'notes': notes} if notes else {})}


def affection_of(chars, names):
    """Each unit's tea party (favorite teas, the topics they like, their final lines and the reactions right for each), gifts (liked,
    disliked, their flower) and lost items: fixed_lobby_common.bin sections 10, 11 and 13, fixed_presentdata.bin sections 0 and 1,
    scrdata (scripts/fe16_units.py). No Byleth: the tea is Byleth's to pour."""
    teas = U.favorite_teas()
    out = {}
    for c in chars:
        p, slot = c['person'], c['slot']
        if p in (0, 1):
            continue
        prefs = U.gift_prefs(slot)
        topics = U.tea_topics(slot)
        out[names[p]] = {
            'teas': teas.get(p, []),
            'topics': sorted(t['name'] for t in topics if not t['personal']),
            'personalTopic': next(t['name'] for t in topics if t['personal']),
            'lines': [{'text': x['text'], 'right': x['right'], **({'set': x['set']} if x['set'] else {})} for x in U.tea_final_lines(p, slot)],
            'likes': prefs['likes'],
            'dislikes': prefs['dislikes'],
            **({'flower': prefs['flower']} if prefs['flower'] else {}),
            'lostItems': [{'name': x['name'], 'clue': x['description']} for x in prefs['lost_items']],
        }
    general = [U.T(U.T_TOPIC + k).strip() for k in range(100)]
    tea = {
        'topics': [t for t in general if t],
        'reactions': [U.T(U.T_REACTION + k) for k in range(10)],
        'likedByAll': [k['name'] for k in U.key_items() if k['liked_by_all']],
    }
    return out, tea


def level_stem(name):
    """A level chain's name without its level: "Sword Prowess Lv 5", "Bowrange +2", "Weight -5", "Alert Stance+" -> its stem."""
    return re.sub(r'(\s+Lv\s*\d+|\s+[+-]?\d+|\++)$', '', name)


def level_chains(members):
    """The game's upgrade groups as level chains: [(group, order, name)] -> each group's names in order, split where the stems differ
    (a group can hold several skills that can't be had together: Engage's Lunar, Solar and Eclipse Brace), kept where there are two
    levels or more."""
    groups = {}
    for g, order, name in sorted(members):
        groups.setdefault((g, level_stem(name)), [])
        if name not in groups[(g, level_stem(name))]:
            groups[(g, level_stem(name))].append(name)
    out = []
    for names in groups.values():
        if len(names) > 1 and names not in out:
            out.append(names)
    return out


def ts(v):
    return json.dumps(v, ensure_ascii=False, indent=2)


def main():
    (units, classes, supports, abilities, arts, spells, rank_rewards, crests, join_levels, chains, spell_stats, affection,
     tea, art_stats, crest_rates, thresholds) = build()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    body = f'''// Generated by scripts/build-fe16-units.py from the user's own Three Houses dump (1.2.0 and the DLC). Don't edit by hand.
import type {{ Fe16Affection, Fe16ArtStat, Fe16Class, Fe16Learn, Fe16SpellStat, Fe16Support, Fe16TeaParty, Fe16Unit }} from '../../houses/types'

export const FE16_UNITS: Fe16Unit[] = {ts(units)}

export const FE16_CLASSES: Record<string, Fe16Class> = {ts(classes)}

export const FE16_SUPPORTS: Fe16Support[] = {ts(supports)}

/** What every unit learns at each skill rank (fixed_persondata.bin section 12). */
export const FE16_RANK_REWARDS: Fe16Learn[] = {ts(rank_rewards)}

/** Every ability, combat art, spell and crest, by name, with the game's help text. */
export const FE16_ABILITIES: Record<string, string> = {ts(abilities)}
export const FE16_ARTS: Record<string, string> = {ts(arts)}
export const FE16_SPELLS: Record<string, string> = {ts(spells)}
export const FE16_CRESTS: Record<string, string> = {ts(crests)}

/** The abilities that come in levels, each chain lowest first (Sword Prowess Lv 1 to 5): the game's upgrade groups (fixed_skill.bin
 * section 0 +3). The Skill Planner shows a chain's top level unless every level is asked for. */
export const FE16_ABILITY_CHAINS: string[][] = {json.dumps(chains, ensure_ascii=False)}

/** The level a unit recruited (or joining by the story) gets in each chapter's month, by route: index = chapter (0 the Prologue). */
export const FE16_JOIN_LEVELS: Record<string, (number | null)[]> = {json.dumps(join_levels)}

/** Each spell's numbers and help text (fixed_data.bin section 1), for the Spells tab. */
export const FE16_SPELL_STATS: Record<string, Fe16SpellStat> = {ts(spell_stats)}

/** Each unit's tea party, gifts and lost items, for the Affection tab (fixed_lobby_common.bin, fixed_presentdata.bin, scrdata). */
export const FE16_AFFECTION: Record<string, Fe16Affection> = {ts(affection)}

/** Every general topic of a tea party, the final phase's reactions, and what everyone likes as a gift. */
export const FE16_TEA: Fe16TeaParty = {ts(tea)}

/** Each combat art's numbers (fixed_data.bin section 7). */
export const FE16_ART_STATS: Record<string, Fe16ArtStat> = {ts(art_stats)}

/** Each Crest's chance to activate (%): as a major Crest, a minor one, and from a Dragon Sign (fixed_skill.bin section 1 +6..+8). */
export const FE16_CREST_RATES: Record<string, [number, number, number]> = {json.dumps(crest_rates, ensure_ascii=False)}

/** The support points each level needs, C to S (fixed_growthdata.bin section 4). */
export const FE16_SUPPORT_THRESHOLDS: number[] = {json.dumps(thresholds)}
'''
    open(OUT, 'w', encoding='utf-8', newline='\n').write(body)
    print(f'{len(units)} units, {len(classes)} classes, {len(supports)} supports, {len(abilities)} abilities, {len(arts)} arts, '
          f'{len(spells)} spells -> {os.path.relpath(OUT)}')


if __name__ == '__main__':
    main()
