import { describe, expect, it } from 'vitest'
import { FE17_DATA } from '../../games/fe17'
import { changesFrom, growthsIn, planClassSkill, project, supportsOf } from '../logic'

// The second audit's marks on Engage (2026-12-14), each read in the game's files or code.

const unit = (name: string) => FE17_DATA.units.find((u) => u.name === name)!
const cls = (name: string) => Object.values(FE17_DATA.classes).find((c) => c.name === name)!
const emblem = (name: string) => FE17_DATA.emblems.find((e) => e.name === name)!

describe("Engage's classes and units (the second audit)", () => {
  it('changes into the Enchanter and Mage Cannoneer with their own items, the Enchanter with Knife and Arts (CCCheck 0x19c6700)', () => {
    expect(cls('Enchanter').items).toEqual(['Mystic Satchel'])
    expect(cls('Mage Cannoneer').items).toEqual(['Mage Cannon'])
    const vander = unit('Vander')
    const to = (have: string[]) => changesFrom(FE17_DATA, vander, vander.classId, have).find((c) => c.to === cls('Enchanter').id)
    expect(to(['Sword', 'Lance'])).toBeUndefined()
    expect(to(['Knife', 'Arts'])).toMatchObject({ seal: 'item', minLevel: 1 })
  })

  it("gives classes and units their types for effective weapons (job.xml and person.xml Attrs)", () => {
    expect(cls('Great Knight').types).toEqual(['Cavalry', 'Armored'])
    expect(cls('Wyvern Knight').types).toEqual(['Flying', 'Dragon'])
    expect(unit('Veyle').types).toEqual(['Fell Dragon'])
    expect(FE17_DATA.units.find((u) => u.id === 'fe17-alear')?.types).toEqual(['Dragon'])
    expect(unit('Vander').types).toBeUndefined()
  })

  it("counts Jean's Expertise always, and no one else's (SID_努力の才 is his personal skill)", () => {
    const jean = unit('Jean')
    const c = FE17_DATA.classes[jean.classId]
    expect(growthsIn(jean, c).hp).toBe(Math.min(255, jean.growths.hp + 2 * c.growths.hp))
    const vander = unit('Vander')
    const v = FE17_DATA.classes[vander.classId]
    expect(growthsIn(vander, v).hp).toBe(vander.growths.hp + v.growths.hp)
  })

  it('keeps the class skill through a Second Seal back into the same class (Unit.ClassChange 0x1a3c7b0)', () => {
    const alfred = unit('Alfred')
    const noble = FE17_DATA.classes[alfred.classId]
    const top = noble.maxLevel
    const stages = project(FE17_DATA, alfred, { steps: [{ at: top, to: noble.id }], targetLevel: 1 })
    expect(stages.at(-1)!.level).toBe(1)
    expect(planClassSkill(FE17_DATA, stages)).toBe(noble.learns?.skill)
  })

  it("says what Ivy's group waits on (m011.lua 青軍ターン直前イベント)", () => {
    expect(unit('Ivy').join.note).toMatch(/enters the area from \(2, 2\) to \(17, 8\)/)
  })
})

describe("Engage's Emblems (the second audit)", () => {
  it("gives Ephraim his own sync skills, Eirika's their engaged and Ephraim's forms (skill.xml ChangeSids, EngageSid)", () => {
    expect(emblem('Ephraim').levels[0].sync).toContain('Solar Brace')
    expect(emblem('Ephraim').levels[0].sync).not.toContain('Lunar Brace')
    expect(emblem('Eirika').forms?.['Lunar Brace']?.engaged).toBe('Eclipse Brace')
    expect(emblem('Edelgard, Dimitri and Claude').forms?.['Gambit']?.wearers?.map((w) => w.name)).toEqual([
      'Flame Gambit',
      'Shield Gambit',
      'Poison Gambit',
    ])
  })

  it("gives the engage attacks' class-type clauses and the linked attacks (skill.xml, god.xml EngageAttackLink)", () => {
    expect(emblem('Marth').forms?.['Lodestar Rush']?.types).toEqual(['[Backup] +1 attack.', '[Mystical] Damage based on Mag.', '[Dragon] +2 attacks.'])
    expect(emblem('Edelgard, Dimitri and Claude').engageAttackLink).toEqual({ name: 'Houses Unite+', with: 'Byleth' })
    expect(emblem('Alear').engageAttackLink).toEqual({ name: 'Bond Blast' })
  })

  it("carries the bond table (god.xml 絆レベル: EXP in all, the conversations, Emblem Training's cost)", () => {
    const bond = FE17_DATA.bondRules.bond
    expect(bond.at(-1)).toEqual({ level: 20, exp: 208, talk: 'A', cost: 500 })
    expect(bond.filter((b) => b.talk).map((b) => b.level)).toEqual([5, 10, 20])
    expect(bond.reduce((n, b) => n + b.cost, 0)).toBe(6900)
  })
})

describe("Engage's supports and the Somniel (the second audit)", () => {
  it('gives each pair the support points each rank needs (reliance.xml 必要経験値)', () => {
    const vander = supportsOf(FE17_DATA, 'fe17-alear').find((s) => s.partner === 'fe17-vander')
    expect(vander?.points).toEqual({ C: 5, B: 20, A: 45 })
    expect(FE17_DATA.bondRules.supportGain.top).toEqual([3, 2, 1])
  })

  it("gives each unit's gifts by the item table's order (GiftData.GetValue 0x2522bb0) and their dishes (cook.xml)", () => {
    expect(FE17_DATA.somniel.gifts).toHaveLength(45)
    const v = FE17_DATA.somniel.units['fe17-vander']
    expect(v.likes).toContain('Dragon Scripture')
    expect(v.dislikes).toContain('Horse Manure')
    expect(v.likesDishes).toContain('Onion Soup')
  })
})
