"""Write src/data/fe17/fe17Units.ts: Fire Emblem Engage's units, classes, emblems, supports and stat boosters, from the user's own
dump (the 2.0.0 update, the Expansion Pass's content in it), as scripts/fe17_extract.py copies it out and scripts/fe17_units.py
reads it. Formats and the mechanics traced in the program: data-raw/fe17/README.md.

    python scripts/fe17_extract.py      (once: copies the files out of the NSPs)
    python scripts/build-fe17-units.py
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fe17_data as D  # noqa: E402
import fe17_units as U  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'fe17', 'fe17Units.ts')

STAT = {'HP': 'hp', 'Str': 'str', 'Mag': 'mag', 'Dex': 'dex', 'Spd': 'spd', 'Def': 'def', 'Res': 'res', 'Lck': 'lck', 'Bld': 'bld',
        'Mov': 'mov'}
SEAL = {'Master Seal': 'master', 'Second Seal': 'second'}
# The bond ring sets by the game's own short title for each (ring.xml's RNID_<series>_...), named as this app names the games and
# in the order they came out, as the home screen lists them; the Expansion Pass's three from Heroes last.
RING_SERIES = [
    ('紋章', 'Mystery of the Emblem'),        # 紋章の謎 (Kris, Katarina and Legion are New Mystery's)
    ('聖戦', 'Genealogy of the Holy War'),    # 聖戦の系譜
    ('トラキア', 'Thracia 776'),
    ('封印', 'The Binding Blade'),            # 封印の剣
    ('烈火', 'The Blazing Blade'),            # 烈火の剣
    ('聖魔', 'The Sacred Stones'),            # 聖魔の光石
    ('蒼炎', 'Path of Radiance'),             # 蒼炎の軌跡
    ('暁', 'Radiant Dawn'),                   # 暁の女神
    ('覚醒', 'Awakening'),
    ('IF', 'Fates'),
    ('外伝', 'Shadows of Valentia'),          # Gaiden's remake, as the rings' own help says
    ('風花', 'Three Houses'),                 # 風花雪月
    ('DLC1コモン', 'Heroes'),                 # the Expansion Pass's Alfonse, Sharena and Anna
]


def stats(d, keep=STAT):
    return {STAT[k]: v for k, v in (d or {}).items() if k in keep}


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace('é', 'e').replace('è', 'e')).strip('-')


def round_grow(x):
    """UnitUtil.GetRoundGrow (0x1c759d0): max((x + 50) / 100, 0), the division truncating."""
    return max(int((x + 50) / 100), 0)


def chapter_order(chapters):
    """The story as the spoiler block walks it: the Prologue and the chapters in order, each paralogue after the chapter that opens
    it; the Divine Paralogues and Fell Xenologue (the Expansion Pass's, from the Somniel) after Chapter 6, which opens them."""
    main = [c for c in chapters if c.startswith('CID_M')]
    side = {}
    for cid, c in chapters.items():
        if cid.startswith('CID_S') and c['opens_after']:
            side.setdefault('CID_' + c['opens_after'], []).append(cid)
    dlc = [c for c in chapters if c.startswith('CID_G')] + [c for c in chapters if c.startswith('CID_E')]
    out = []
    for cid in main:
        out.append(cid)
        out += side.get(cid, [])
        if cid == 'CID_M006':
            out += dlc
    return out


def chapter_label(c):
    prefix = c['prefix']
    return f"{prefix}: {c['name']}" if prefix in ('Paralogue', 'Divine Paralogue') else prefix


ALEAR, ALEAR_FEMALE = 'fe17-alear', 'fe17-alear-female'

# What a unit is vulnerable to, by its types (Unit.GetAttrs 0x1a24090: the person's Attrs ORed with the class's; App.SkillData.Attrs:
# Walk 1, Horse 2, Heavy 4, Fly 8, Dragon 16, Evil 32, Morph 64), in the game's words (MSID_H_Effect_*: 'Vulnerable to weapons with
# Effective: ...'). Walk is no vulnerability, and Morph (the Corrupted) no unit of yours has.
TYPES = [(2, 'Cavalry'), (4, 'Armored'), (8, 'Flying'), (16, 'Dragon'), (32, 'Fell Dragon')]
# skill.xml's class-type columns: a skill's form for a unit of that class type, its help the base help with the type's clause added.
TYPE_COLUMNS = ['CooperationSkill', 'HorseSkill', 'CovertSkill', 'HeavySkill', 'FlySkill', 'MagicSkill', 'PranaSkill', 'DragonSkill']


def types_of(attrs):
    return [name for bit, name in TYPES if int(attrs or 0) & bit]


class Forms:
    """Each skill's other forms (skill.xml): engaged (EngageSid), per wearer of a ring worn by several (ChangeSids, in the order of
    the ring's Change list: Eirika and Ephraim, Edelgard, Dimitri and Claude), and per class type (its help's added clause)."""

    def __init__(self):
        self.rows = {r['Sid']: r for r in D.rows('skill')}

    def name(self, sid):
        r = self.rows.get(sid)
        return U.text(r['Name']) if r and r['Name'] else None

    def of(self, sid, wearers=None):
        r = self.rows.get(sid)
        if not r:
            return None
        out = {}
        if r['EngageSid'] and r['EngageSid'] != 'SID_無し' and self.name(r['EngageSid']):
            out['engaged'] = self.name(r['EngageSid'])
        ch = U.lst(r['ChangeSids'])
        if wearers and len(ch) == len(wearers) and len(set(ch)) > 1:
            out['wearers'] = [{'who': w, 'name': self.name(s)} for w, s in zip(wearers, ch) if self.name(s)]
        # Combat Arts: one art for each of the three (its SyncSids, in the same order).
        syncs = [s for s in U.lst(r['SyncSids']) if self.name(s)]
        if wearers and len(syncs) == len(wearers) and 'wearers' not in out and len(set(syncs)) > 1:
            out['wearers'] = [{'who': w, 'name': self.name(s)} for w, s in zip(wearers, syncs)]
        base = U.text(r['Help']) or ''
        types = []
        for col in TYPE_COLUMNS:
            f = self.rows.get(r[col]) if r[col] else None
            if f and f['Help']:
                # The clause the form adds, from its type's tag on ("[Dragon] +2 attacks."); a form with no tag adds nothing.
                m = re.search(r'\[[^\]]+\].*$', U.text(f['Help']), re.S)
                if m:
                    types.append(m.group(0).strip())
        if types:
            out['types'] = types
        return out or None


def build():
    d = U.build(None)
    job_id = {c['jid']: slug(c['name']) for c in d['classes']}
    # Classes sharing an English name (the three Fell Childs...) get the person's name too.
    seen = {}
    for c in d['classes']:
        seen.setdefault(slug(c['name']), []).append(c['jid'])
    for name, jids in seen.items():
        if len(jids) > 1:
            for i, jid in enumerate(jids):
                job_id[jid] = f'{name}-{i + 1}'
    pid_id = {u['pid']: 'fe17-' + slug(u['name']) for u in d['units']}
    names = {u['pid']: u['name'] for u in d['units']}

    classes = {}
    for c in d['classes']:
        cls = {
            'id': job_id[c['jid']],
            'jid': c['jid'],
            'name': c['name'],
            'help': c['help'],
            'tier': c['tier'],
            'maxLevel': c['max_level'],
            'internalLevel': c['internal_level'],
            'moveType': c['move_type'],
            'style': c['battle_style'],
            'bases': stats(c['bases']),
            'caps': stats(c['caps']),
            'growths': stats(c['growth_modifiers']),
            'weapons': [{'weapon': w['weapon'], 'use': w['use'], 'rank': w['max_rank'], **({'plus': True} if w['plus_with_innate'] else {})}
                        for w in c['weapons']],
            'needs': {'all': c['proficiency_needed']['all_of'], 'choose': c['proficiency_needed']['choose'],
                      'from': c['proficiency_needed']['from']},
            'skills': [s['name'] for s in c['skills'] if s.get('name')],
            'promotesTo': [job_id[p['jid']] for p in c['promotes_to'] if p['jid'] in job_id],
            'promotesFrom': [job_id[p['jid']] for p in c['promotes_from'] if p['jid'] in job_id],
        }
        if c['learned_skill'] and c['learned_skill'].get('name'):
            cls['learns'] = {'skill': c['learned_skill']['name'], 'level': 25 if c['max_level'] > 39 else 5}
        # job.xml LunaticSkill: Maddening's foes alone (EncountUnitData.AppendSkill 0x22e3040: an advanced class at Lv 5+, a 40-level
        # class at Lv 25+, on a 20% roll, for skirmish foes; the map's foes unconfirmed).
        if c['maddening_enemy_skill'] and c['maddening_enemy_skill'].get('name'):
            cls['enemySkill'] = c['maddening_enemy_skill']['name']
        if c['female_only']:
            cls['femaleOnly'] = True
        if c['unique_to']:
            cls['uniqueTo'] = [pid_id[p] for p in c['unique_to'] if p in pid_id]
        if c['expansion_pass']:
            cls['expansionPass'] = True
        # The Enchanter and Mage Cannoneer take their own items (CCCheck 0x19c6700: ItemData.EnchantProof, GunnerProof), never a seal;
        # job.xml's CCItems is empty for both, so the item comes from fe17_units' seals.
        items = [i['name'] for i in c['class_change_items']] or [re.sub(r' \(IID_.*$', '', s) for s in c['seals']
                                                                if 'Satchel' in s or 'Cannon' in s]
        if items:
            cls['items'] = items
        if types_of(c['attrs']):
            cls['types'] = types_of(c['attrs'])
        classes[cls['id']] = cls

    order = chapter_order(d['chapters'])
    chapters = [{'id': cid, 'label': chapter_label(d['chapters'][cid])} for cid in order]
    place = {cid: i for i, cid in enumerate(order)}

    def after(cid):
        """The first chapter of the story after `cid`: what comes after a chapter's battle (the exploration after it, the Somniel once
        it's cleared, its post-battle scene) is yours from there, as a paralogue counts from the chapter after the one that opens it
        (the user's call, 2026-11-26: Sigurd after Chapter 3 is yours from Chapter 4)."""
        later = [c for c in order[place[cid] + 1:] if c.startswith('CID_M')]
        return later[0] if later else cid

    # Each emblem's ring from the first chapter that gives it (fe17_units.build_emblem_joins: every site; the earliest counts), and
    # the chapter it counts from: the next, the first base after it's reached, as the Armory counts all a battle hands over (the
    # user's call, 2026-11-26, fe17-emblems); the spoiler block shows it from the first, its abilities and Bond Rings from the next.
    emblem_join, emblem_from = {}, {}
    for gid, sites in d['emblem_joins'].items():
        first = min(sites, key=lambda s: place[s['cid']])
        emblem_join[gid] = first['cid']
        emblem_from[gid] = after(first['cid'])
    # The Somniel first follows the first chapter flagged Hub; the Expansion Pass's rings from Heroes come there
    # (HubSequence.ContentsEvent -> ContentsRewardSequence.RewordAll, data-raw/fe17/README.md 2.12), so from the chapter after.
    first_hub = next(cid for cid in order if d['chapters'][cid]['hub'])
    # Each base game Emblem's paralogue, which lifts its bond cap (its chapter's Help names it: "シグルド外伝"; Eirika's covers
    # Ephraim, who shares her bond): the levels past the cap show from there under the spoiler block. Only an Emblem with an unlock
    # variable has a cap to lift (GodUnit.IsUnlockedLevelCap 0x2340bf0 is true where UnlockLevelCapVarName is empty): Emblem Alear has
    # none, its bond set by the wearer's support with Alear (README 2.8), though The Connector's Help is "リュール外伝".
    PARALOGUE_NAME = {'エフラム': 'エイリーク'}
    paralogue_of = {}
    for cid, c in d['chapters'].items():
        m = re.match(r'(.+?)外伝$', c.get('help') or '')
        if cid.startswith('CID_S') and m:
            paralogue_of[m.group(1)] = cid

    person_attrs = {r['Pid']: r['Attrs'] for r in D.rows('person')}
    forms = Forms()
    gods = {r['Gid']: r for r in D.rows('god', '神将')}
    units = []
    for u in d['units']:
        cls = next(c for c in d['classes'] if c['jid'] == u['class']['jid'])
        total = u['auto_level_total']
        grow = u['growths']
        # The unit's own stats, kept apart from the class's bases (Unit.m_BaseCapability): the person's offset plus the averaged
        # growths over the levels the game auto-levels them by (CalculateAutoGrowCapability 0x1a0e0a0), Mov 0 to 2.
        own = {}
        for k, key in STAT.items():
            off = u['stat_offsets'].get(k, 0)
            v = off + (round_grow(grow[k] * (total - 1)) if k in grow else 0)
            own[key] = max(0, min(2, v)) if key == 'mov' else max(-120, min(120, v))
        unit = {
            'id': pid_id[u['pid']],
            'name': u['name'],
            'female': u['gender'] == 'female',
            'classId': job_id[u['class']['jid']],
            'level': u['level'],
            'internalLevel': u['internal_level'],
            'own': own,
            'joinStats': stats(u['join_stats']),
            'growths': stats(u['growths']),
            'capMods': stats(u['cap_modifiers']),
            'innate': u['proficiencies']['innate'],
            'proficiencies': u['proficiencies']['at_join'],
            'personal': [s['name'] for s in u['personal_skills'] if s.get('name')],
            'sp': u['starting_sp'],
            'supportType': u['support_category']['name'],
            'joinChapter': after(u['join']['cid']) if u['join']['how'] == 'after' else u['join']['cid'],
            'join': {'how': u['join']['how'], 'note': u['join']['note']},
        }
        if u['expansion_pass']:
            unit['expansionPass'] = True
        # The person's own types, in any class (person.xml Attrs: Alear and Zelestia Dragon, Veyle, Nel and Rafal Fell Dragon).
        if types_of(person_attrs.get(u['pid'])):
            unit['types'] = types_of(person_attrs.get(u['pid']))
        dp = u['death_protection']
        if dp:
            # Unit.IsExistDie (0x1a22540): until then they can't be lost (UnitUtil.GetDieType gives Exist, not Die).
            where = d['chapters'].get(dp['until_cid'] or '', {}).get('prefix', '')
            unit['protected'] = 'always' if dp['timing'] == 'Eternal' else f"until {where} {'begins' if dp['timing'] == 'Begin' else 'ends'}"
        
        units.append(unit)

    emblems = []
    for e in d['emblems']:
        if not e.get('levels'):
            continue
        # A ring worn by several (god.xml Change): the wearers in its order. A switched half's skills are its own forms (ChangeSids at
        # its place: Ephraim's Solar Brace and Bravery for Eirika's Lunar Brace and Gentility); its stats and inheritable list are the
        # ring's.
        change = [g for g in U.lst(gods[e['gid']]['Change'])]
        wearers = [U.text(gods[g]['Mid']) for g in change] if len(change) > 1 else None
        # Only a switched half with no ring of its own (Ephraim) takes its own forms; the bracelet's three share one ring and one list.
        half = change.index(e['gid']) if e['gid'] in change and not e['ring_name'] else 0

        def own(s):
            if half and s.get('sid'):
                ch = U.lst(forms.rows[s['sid']]['ChangeSids']) if s['sid'] in forms.rows else []
                if len(ch) == len(change) and forms.name(ch[half]):
                    return {'sid': ch[half], 'name': forms.name(ch[half])}
            return s
        skill_forms = {}

        def note(s):
            s = own(s)
            if s.get('name') and s['name'] not in skill_forms:
                # A switched half shows its own forms alone, not the others'.
                f = forms.of(s['sid'], None if half else wearers)
                if f:
                    skill_forms[s['name']] = f
            return s.get('name')
        levels = []
        for lv in e['levels']:
            levels.append({
                'level': lv['bond_level'],
                'inherit': [{'name': s['name'], 'sp': s['sp']} for s in lv['inheritable_new'] if s.get('name')],
                'sync': [n for n in (note(s) for s in lv['sync_skills']) if n],
                'engage': [n for n in (note(s) for s in lv['engage_skills']) if n],
                'stats': stats(lv['sync_stat_bonus']),
                'proficiency': lv['proficiency_granted'],
                **({'weapons': lv['engage_weapons_new']} if lv.get('engage_weapons_new') else {}),
            })
        emblems.append({
            'id': 'fe17-' + slug(e['name']),
            'name': e['name'],
            'joinChapter': emblem_join[e['gid']],
            **({'controlFrom': emblem_from[e['gid']]} if emblem_from[e['gid']] != emblem_join[e['gid']] else {}),
            **({'bondUnlock': paralogue_of[PARALOGUE_NAME.get(e['gid'][4:], e['gid'][4:])]}
               if e['bond_level_cap_unlock_variable'] and PARALOGUE_NAME.get(e['gid'][4:], e['gid'][4:]) in paralogue_of else {}),
            **({'ring': e['ring_name']} if e['ring_name'] else {}),
            **({'expansionPass': True} if e['expansion_pass'] else {}),
            **({'engageAttack': e['engage_attack']['name']} if (e['engage_attack'] or {}).get('name') else {}),
            # The linked engage attack (god.xml EngageAttackLink, LinkGid): with the emblem it names synced or engaged on an adjacent
            # ally; Emblem Alear's (Bond Blast) with no emblem named, beside the ally its Engage+ engaged.
            **({'engageAttackLink': {'name': e['engage_attack_linked']['name'],
                                     **({'with': U.text(gods[e['engage_attack_linked']['with']]['Mid'])}
                                        if e['engage_attack_linked'].get('with') in gods else {})}}
               if (e['engage_attack_linked'] or {}).get('name') else {}),
            'bondCap': e['bond_level_cap'],
            'levels': levels,
            **({'forms': skill_forms} if skill_forms else {}),
        })
        if (e['engage_attack'] or {}).get('sid'):
            f = forms.of(e['engage_attack']['sid'])
            if f:
                emblems[-1].setdefault('forms', {})[e['engage_attack']['name']] = f
        if (e['engage_attack_linked'] or {}).get('sid'):
            f = forms.of(e['engage_attack_linked']['sid'])
            if f:
                emblems[-1].setdefault('forms', {})[e['engage_attack_linked']['name']] = f

    # One bracelet, one Emblem (user, 2026-11-05): Edelgard, Dimitri and Claude (the Bracelet of the Three Houses) and Chrom and Robin
    # (the Bracelet of the Shepherd Exalt) are one item each, their bonds, skills and stats the same, so each is listed once, under its
    # wearers' names, with all of them as `members`.
    merged, by_ring = [], {}
    for e in emblems:
        same = by_ring.get(e.get('ring')) if e.get('ring') else None
        if same is not None and same['levels'] == e['levels'] and same['joinChapter'] == e['joinChapter']:
            same['members'].append(e['name'])
            continue
        e = {**e, 'members': [e['name']]}
        by_ring[e.get('ring')] = e
        merged.append(e)
    emblems = []
    for e in merged:
        if len(e['members']) > 1:
            # "Edelgard, Dimitri and Claude", as the Armory names them (the user's call, 2026-11-26, fe17-names); the id keeps its old
            # shape (the members joined), which saved plans name.
            e['id'] = 'fe17-' + slug(' '.join(e['members']))
            e['name'] = ', '.join(e['members'][:-1]) + ' and ' + e['members'][-1]
        else:
            del e['members']
        emblems.append(e)

    supports = []
    for p in d['supports']['pairs']:
        if p['a'] in pid_id and p['b'] in pid_id:
            # The support points in all for C, B and A (reliance.xml 必要経験値: the pair's ExpType pattern; UnitRelianceData.LevelUp
            # 0x1c5aa20 raises the rank and keeps the points, so each is a total).
            supports.append({'a': pid_id[p['a']], 'b': pid_id[p['b']], 'top': p['max_rank'], 'points': p['exp_needed']})

    # Alear is one person record (male, Gender 1) and the player picks a man or a woman, so the female Alear is a unit of her own,
    # as Fates' two Corrins are (user, 2026-11-04): the same record, female, with the same supports and classes.
    at = next(k for k, u in enumerate(units) if u['id'] == ALEAR)
    units.insert(at + 1, {**units[at], 'id': ALEAR_FEMALE, 'female': True})
    supports += [{**x, 'a': ALEAR_FEMALE if x['a'] == ALEAR else x['a'], 'b': ALEAR_FEMALE if x['b'] == ALEAR else x['b']}
                 for x in supports if ALEAR in (x['a'], x['b'])]
    for c in classes.values():
        if ALEAR in c.get('uniqueTo', []):
            c['uniqueTo'].insert(c['uniqueTo'].index(ALEAR) + 1, ALEAR_FEMALE)

    skills = {}
    for sid, s in d['skills'].items():
        if s.get('name') and s.get('help') and not s.get('hidden'):
            skills.setdefault(s['name'], s['help'])
    # App.SkillData.GroupAssign (0x248d0c0): a skill of higher priority replaces a lower one of its group.
    chains = level_chains([(s['group'], s['priority'], s['name']) for s in d['skills'].values()
                           if s.get('name') and s.get('help') and not s.get('hidden') and s.get('group') is not None])
    boosters = [{'name': b['name'], 'raises': stats(b['raises'])} for b in d['stat_boosters']]

    rings = list(d['bond_rings']['rings'].values())
    assert {r['series'] for r in rings} == {s for s, _ in RING_SERIES}, {r['series'] for r in rings}
    bond_rings = []
    for series, game in RING_SERIES:
        members = [r for r in rings if r['series'] == series]
        first = members[0]
        bond_rings.append({
            'game': game,
            **({'emblem': first['emblem'], 'world': first['world']} if first['emblem'] else {}),
            'joinChapter': emblem_from[first['gid']] if first['gid'] else after(first_hub),
            **({'expansionPass': True} if series.startswith('DLC') else {}),
            'rings': [{
                'name': r['name'],
                'ranks': [{'rank': rank, 'stats': stats(v['stat_bonus']),
                           **({'skills': [s['name'] for s in v['skills'] if s.get('name')]} if v['skills'] else {})}
                          for rank, v in r['ranks'].items()],
            } for r in members],
        })
    # The class types (job.xml's second sheet, 戦闘スタイル): each one's name and help (battlestyle.msbt), the tutorial's lines on it
    # (MID_TUT_STYLE_<key>_*), and its classes. The rule a type gives is a hidden skill (Backup's chain attack, Covert's terrain Avo x2,
    # Armored's break immunity, Mystical's, Qi Adept's Chain Guard) or the classes' own Mov and move type (Cavalry, Flying).
    tutorial = D.messages('tutorial')
    keys = {'連携スタイル': 'COOP', '騎馬スタイル': 'HORSE', '隠密スタイル': 'COVERT', '重装スタイル': 'HEAVY', '飛行スタイル': 'FLY',
            '魔法スタイル': 'MAGIC', '気功スタイル': 'PRANA', '竜族スタイル': 'DRAGON'}
    class_types = []
    for r in D.rows('job', 1):
        name = U.text(r['Name'])
        members = [c['id'] for c in classes.values() if c['style'] == name]
        if not members:
            continue
        key = keys.get(r['Style'])
        lines = [U.clean(v) for k, v in tutorial.items() if key and k.startswith(f'MID_TUT_STYLE_{key}_') and not k.endswith('TITLE')]
        class_types.append({'name': name, 'help': U.text(r['Help']), 'more': lines, 'classes': members})
    # The bond table (god.xml 絆レベル): the bond EXP in all for each level (GodBond.GetLevelFromExp 0x2b4d600 compares the stored
    # EXP with each level's), the support conversation that holds the bond at 5, 10 and 20 until it's seen (GodBond.IsLevelCapTalk
    # 0x2b4e510), and what Emblem Training costs in Bond Fragments (ArenaBondLevelSelectMenu reads GodLevelData +0x38).
    bond = [{'level': b['level'], 'exp': b['exp'], **({'talk': b['support_conversation']} if b['support_conversation'] else {}),
             'cost': b['cost']} for b in d['bond_levels'] if b['level'] >= 2]
    params = {r['Name']: r['Value'] for r in D.rows('params')}
    bond_exp = [(label, int(params[k])) for label, k in [
        ('a battle', '絆経験加算戦闘'), ('a battle while engaged', '絆経験加算戦闘ENG'), ('a staff', '絆経験加算杖'),
        ('a staff while engaged', '絆経験加算杖ENG'), ('a command skill', '絆経験加算コマンドスキル'),
        ('a command skill while engaged', '絆経験加算コマンドスキルENG'), ('an engage attack', '絆経験加算エンゲージ技ENG'),
        ('waiting while engaged', '絆経験加算待機ENG'), ('defeating a foe', '絆経験加算撃破')]]
    support_gain = {'adjacent': int(params['支援スコア加算隣接']), 'staff': int(params['支援スコア加算回復杖']),
                    'dance': int(params['支援スコア加算踊る']),
                    'top': [int(params[f'支援値加算{n}位']) for n in '１２３'], 'arena': int(params['闘技場:支援値(仲間・勝利)']),
                    'arenaTimes': int(params['闘技場:回数制限'])}
    return (units, classes, emblems, supports, skills, boosters, chapters, names, bond_rings, chains, class_types,
            {'bond': bond, 'bondExp': bond_exp, 'supportGain': support_gain}, somniel(pid_id))


def somniel(pid_id):
    """The Somniel's gifts and meals: each unit's taste for each gift (item.xml 贈り物: V00 on, by the gifts' place in the item table,
    GiftData.GetValue 0x2522bb0 taking the item's index less the first gift's, GetGiftStartIndex: the first item of UseType 33; 0
    dislike, 1 neutral, 2 like), their liked and disliked dishes and what they cook (cook.xml 料理番), and each dish's stat boosts for
    the next battle (料理, Str, Spd, Def, Mag, Res, as prepared well: the tutorial's 'If the meal is prepared well')."""
    items = D.rows('item')
    gifts = [U.text(r['Name']) for r in items if r['UseType'] == '33']
    dish_rows = D.rows('cook', '料理')
    dish_name = {r['Fid']: U.text(r['Name']) for r in dish_rows}
    keys = [('Enhance.Str', 'str'), ('Enhance.Quick', 'spd'), ('Enhance.Def', 'def'), ('Enhance.Magic', 'mag'), ('Enhance.Mdef', 'res')]
    dishes = [{'name': dish_name[r['Fid']], 'stats': {k: int(r[f]) for f, k in keys if int(r[f] or 0)}} for r in dish_rows]
    units = {}
    for r in D.rows('item', '贈り物'):
        uid = pid_id.get(r['Name'])
        if not uid:
            continue
        vals = [int(r[f'V{k:02d}'] or 1) for k in range(len(gifts))]
        units[uid] = {'likes': [g for g, v in zip(gifts, vals) if v == 2], 'dislikes': [g for g, v in zip(gifts, vals) if v == 0]}
    for r in D.rows('cook', '料理番'):
        uid = pid_id.get(r['Pid'])
        if not uid:
            continue
        names = lambda k: [dish_name[f] for f in U.lst(r[k]) if f in dish_name]
        units.setdefault(uid, {}).update({
            'likesDishes': names('LikeFood'), 'dislikesDishes': names('DislikeFood'),
            'cooks': {'best': names('VeryGoodFood'), 'good': names('GoodFood'), 'worst': names('ChallengingFood')}})
    return {'gifts': gifts, 'dishes': dishes, 'units': units}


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
    units, classes, emblems, supports, skills, boosters, chapters, _, bond_rings, chains, class_types, bond, somniel_data = build()
    # The female Alear's tastes are the male's (one person record).
    if ALEAR in somniel_data['units']:
        somniel_data['units'][ALEAR_FEMALE] = somniel_data['units'][ALEAR]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    body = f'''// Generated by scripts/build-fe17-units.py from the user's own Engage dump (2.0.0, the Expansion Pass included). Don't edit by hand.
import type {{ Fe17BondRingSet, Fe17BondRules, Fe17Booster, Fe17Chapter, Fe17Class, Fe17ClassType, Fe17Emblem, Fe17Somniel, Fe17Support, Fe17Unit }} from '../../engage/types'

/** The story as the spoiler block walks it: the chapters, each paralogue after the chapter that opens it, the Expansion Pass's after
 * Chapter 6. */
export const FE17_CHAPTERS: Fe17Chapter[] = {ts(chapters)}

export const FE17_UNITS: Fe17Unit[] = {ts(units)}

export const FE17_CLASSES: Record<string, Fe17Class> = {ts(classes)}

/** The class types: what each gives, in the game's words (battlestyle.msbt, the tutorial), and its classes. */
export const FE17_CLASS_TYPES: Fe17ClassType[] = {ts(class_types)}

export const FE17_EMBLEMS: Fe17Emblem[] = {ts(emblems)}

/** The bond rings, a set for each game (ring.xml), in the order the games came out. */
export const FE17_BOND_RINGS: Fe17BondRingSet[] = {ts(bond_rings)}

export const FE17_SUPPORTS: Fe17Support[] = {ts(supports)}

/** Every skill a unit can show, by name, with the game's help text. */
export const FE17_SKILLS: Record<string, string> = {ts(skills)}

export const FE17_BOOSTERS: Fe17Booster[] = {ts(boosters)}

/** Bonds and supports: the bond table (EXP in all, the conversations, Emblem Training's cost), the bond EXP each action earns and how
 * support points are earned (params.xml). */
export const FE17_BOND_RULES: Fe17BondRules = {ts(bond)}

/** The Somniel: each unit's liked and disliked gifts and dishes, what they cook, and each dish's stat boosts. */
export const FE17_SOMNIEL: Fe17Somniel = {ts(somniel_data)}

/** The skills that come in levels, each chain lowest first (Sword Agility 1 to 5, Unyielding to Unyielding++): the game's skill
 * groups (App.SkillData.GroupAssign, 0x248d0c0), a higher level replacing a lower. The Skill Planner shows a chain's top level unless
 * every level is asked for. */
export const FE17_SKILL_CHAINS: string[][] = {json.dumps(chains, ensure_ascii=False)}
'''
    open(OUT, 'w', encoding='utf-8', newline='\n').write(body)
    print(f'{len(units)} units, {len(classes)} classes, {len(emblems)} emblems, {sum(len(s["rings"]) for s in bond_rings)} bond rings, '
          f'{len(supports)} supports, {len(skills)} skills, {len(chapters)} chapters -> {os.path.relpath(OUT)}')


if __name__ == '__main__':
    main()
