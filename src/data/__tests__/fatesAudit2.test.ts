import { describe, expect, it } from 'vitest'
import { characters, charactersById } from '../characters'
import { classesByName } from '../classes'
import { skillsById } from '../skills'
import { supports } from '../supports'
import { FATES_EXTRA_UNITS } from '../fatesExtraUnits'
import { STAT_KEYS, type StatBlock } from '../types'
import { canFriendshipSeal } from '../../logic/eligibility'
import { fatesVisible } from '../../logic/fatesSpoiler'
import { fatesJoinLines } from '../../logic/fatesJoinInfo'
import { lateRecruitJoin } from '../../logic/lateRecruit'
import { unreachableSkillIds } from '../../logic/classResolution'
import { projectSegments } from '../../logic/multiClass'

const stats = (b: StatBlock) => STAT_KEYS.map((k) => b[k])

describe("Fates, the second audit's marks (2026-12-13)", () => {
  it("brings the retainer of Corrin's gender at Chapter 16, at Lv 13 (castle_join.bin; 0x3d396c)", () => {
    const jakob = lateRecruitJoin(charactersById.jakob, 'Birthright', 16, 'M')!
    expect(jakob.level).toBe(13)
    expect(stats(jakob.baseStats)).toEqual([27, 13, 9, 19, 15, 17, 11, 10])
    const felicia = lateRecruitJoin(charactersById.felicia, 'Conquest', 16, 'F')!
    expect(stats(felicia.baseStats)).toEqual([24, 7, 14, 15, 17, 20, 7, 14])
    expect(lateRecruitJoin(charactersById.jakob, 'Birthright', 16, 'F')).toBeUndefined()
  })

  it('takes Gunter away after Revelation 25 (Chapter 26 sets him never to deploy and fields him as its boss)', () => {
    expect(fatesVisible(charactersById.gunter, 25, 'Revelation')).toBe(true)
    expect(fatesVisible(charactersById.gunter, 26, 'Revelation')).toBe(false)
    expect(fatesJoinLines(charactersById.gunter, undefined)).toContain('Leaves your army for good after Revelation Chapter 25.')
  })

  it("keeps Corrin's Friendship Seal off the partners Corrin could marry (Niles, Rhajat)", () => {
    expect(canFriendshipSeal(supports, charactersById.corrin_m, charactersById.niles, 'Conquest')).toBe(false)
    expect(canFriendshipSeal(supports, charactersById.corrin_f, charactersById.rhajat, 'Birthright')).toBe(false)
    expect(canFriendshipSeal(supports, charactersById.corrin_m, charactersById.silas, 'Conquest')).toBe(true)
  })

  it("has the class records' ranks and bonuses", () => {
    const ranks = (name: string) => Object.fromEntries((classesByName[name].weaponRanks ?? []).map((r) => [r.type, r.rank]))
    expect(ranks('Knight')).toEqual({ Lance: 'B' })
    expect(ranks('Wyvern Lord')).toEqual({ Lance: 'B', Axe: 'A' })
    expect(ranks('Adventurer')).toEqual({ Bow: 'A', Staff: 'B' })
    expect(ranks('Oni Chieftain')).toEqual({ Axe: 'A', Tome: 'B' })
    expect(ranks('Great Master')).toEqual({ Lance: 'B', Staff: 'A' })
    expect(ranks('Dread Fighter')).toEqual({ Sword: 'A', Axe: 'B', Dagger: 'B' })
    expect(classesByName.Troubadour.combatBonus).toEqual({ dodge: 10 })
  })

  it("names and words the skills as the game does, the scrolls as DLC", () => {
    expect(skillsById.dual_guarder.name).toBe('Dual Guardsman')
    expect(skillsById.goody_basket.description).toContain('recover 10 HP')
    expect(skillsById.pride.description).toContain('+4 damage')
    expect(skillsById.evasive_partner.description).toContain('As Corrin’s support unit')
    for (const id of ['point_blank', 'paragon', 'magictaker', 'strengthtaker', 'speedtaker', 'aether']) expect(skillsById[id].isDlc, id).toBe(true)
  })

  it('has Corrin (M) and Fuga, A at most, in the support table', () => {
    expect(supports.some((s) => s.characterA === 'corrin_m' && s.characterB === 'fuga' && s.maxRank === 'A')).toBe(true)
  })

  it("gives Anna and Fuga their classes' plain maximums as statCaps", () => {
    expect(charactersById.anna.statCaps).toEqual(classesByName.Outlaw.maxStats)
    expect(charactersById.fuga.statCaps).toEqual(classesByName['Master of Arms'].maxStats)
  })

  it('swaps class bases at every reclass of a class segment plan', () => {
    const samurai = classesByName.Samurai
    const savage = classesByName['Oni Savage']
    const own = { hp: 20, str: 10, mag: 0, skl: 10, spd: 10, lck: 5, def: 5, res: 5 }
    const zero = { hp: 0, str: 0, mag: 0, skl: 0, spd: 0, lck: 0, def: 0, res: 0 }
    const out = projectSegments(own, zero, zero, [{ classData: savage, levels: 1 }], samurai)
    // No growth (the class's own growth only), so the only change is Oni Savage's bases for Samurai's.
    for (const k of STAT_KEYS) {
      const expected = Math.min(own[k] + savage.statModifiers[k] - samurai.statModifiers[k] + savage.growthModifiers[k] / 100, savage.maxStats[k])
      expect(out[k], k).toBe(Math.round(expected))
    }
  })

  it('lists the amiibo heroes and the prisoners apart, the heroes with their records\' Lv 15 joins', () => {
    expect(FATES_EXTRA_UNITS.filter((c) => c.extra === 'amiibo').map((c) => c.name)).toEqual(['Marth', 'Ike', 'Lucina', 'Robin'])
    expect(FATES_EXTRA_UNITS.filter((c) => c.extra === 'prisoner')).toHaveLength(13)
    const marth = charactersById.x_marth
    expect([marth.startingLevel?.Birthright, marth.joinClass]).toEqual([15, 'Lodestar'])
    expect(characters.filter((c) => c.extra)).toHaveLength(17)
  })

  it("keeps the general skill list to what a unit can get some way (the user's call): every child reaches Nobility", () => {
    for (const c of characters.filter((x) => x.isChild)) expect(unreachableSkillIds(c), c.id).not.toContain('nobility')
    expect(unreachableSkillIds(charactersById.fuga)).toEqual(expect.arrayContaining(['nobility', 'aptitude']))
  })
})
