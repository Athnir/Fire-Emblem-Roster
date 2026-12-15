import { describe, expect, it } from 'vitest'
import { FE16_DATA } from '../../games/fe16'
import { artNumbers, crestRate, recruitText } from '../logic'
import { joinOf, joinOptions, joinRanks, shownStats } from '../plan'

// The second audit's marks on Three Houses (2026-12-14), each read in the game's files or code.

const unit = (name: string) => FE16_DATA.units.find((u) => u.name === name)!
const cls = (name: string) => Object.values(FE16_DATA.classes).find((c) => c.name === name)!

describe("Three Houses' joins (the second audit)", () => {
  it("lets Anna join from Chapter 3 in every house with no requirement (the update's LO11_00, event 3)", () => {
    const anna = unit('Anna')
    expect(anna.joinsAt).toEqual({ be: 3, bl: 3, gd: 3 })
    expect(anna.routes).toEqual(['cf', 'ss', 'am', 'vw'])
    expect(recruitText(anna)).toBe('no requirement; from Chapter 3')
  })

  it('asks no stat or skill of the Ashen Wolves, only their Cindered Shadows chapter (0x2423c0, flags 1907 + the chapter)', () => {
    expect(recruitText(unit('Yuri'))).toBe('no requirement; once Chapter 6 of Cindered Shadows is cleared')
    expect(recruitText(unit('Constance'))).toBe('no requirement; once Chapter 2 of Cindered Shadows is cleared')
    expect(unit('Balthus').join.how).toBe('recruit')
  })

  it("has Jeritza join on his own at Crimson Flower's time skip, at Chapter 13's Lv 27", () => {
    const jeritza = unit('Jeritza')
    expect(jeritza.join.how).toBe('auto')
    expect(jeritza.recruit).toBeUndefined()
    const picks = { house: 'be' as const, route: 'cf' as const }
    expect(joinOptions(jeritza, picks)).toEqual([13])
    expect(joinOf(FE16_DATA, jeritza, picks, 13).level).toBe(27)
  })

  it("raises a unit joining partway to its class's certification ranks (0x3d1ba0)", () => {
    const jeritza = unit('Jeritza')
    const join = joinOf(FE16_DATA, jeritza, { house: 'be', route: 'cf' }, 13)
    const ranks = joinRanks(FE16_DATA, jeritza, join)
    // The Death Knight's ranks lift his Axe E, Brawling D+ and Riding B; his own Lance A and Authority stay.
    expect(ranks.axe).toBe('C+')
    expect(ranks.brawl).toBe('C+')
    expect(ranks.riding).toBe('A')
    expect(ranks.lance).toBe(jeritza.ranks.lance)
    expect(joinRanks(FE16_DATA, jeritza)).toEqual(jeritza.ranks)
  })
})

describe("Three Houses' classes and stats (the second audit)", () => {
  it('holds shown HP at 199, the other stats at 99 (0xc3530, 0xb0240)', () => {
    const own = { hp: 150, str: 120, mag: 10, dex: 10, spd: 10, lck: 10, def: 10, res: 10, cha: 10, mov: 4 }
    const shown = shownStats(cls('Myrmidon'), own)
    expect(shown.hp).toBe(150)
    expect(shown.str).toBe(99)
  })

  it("gives the Lord its exam and the Trickster its Thief first (0x64e840)", () => {
    expect(cls('Lord').exam).toEqual({ seal: 'Intermediate Seal', ranks: { sword: 'D+', authority: 'C' }, cost: 40 })
    expect(cls('Trickster').requires).toBe(cls('Thief').id)
  })

  it("carries each class's skill EXP bonus and mastery EXP (classdata +57, +74)", () => {
    expect(cls('Myrmidon').skillBonus).toEqual({ sword: 1 })
    expect(cls('Lord').skillBonus).toEqual({ sword: 2, lance: 1, authority: 2 })
    expect(cls('Commoner').masteryExp).toBe(20)
    expect(cls('Myrmidon').masteryExp).toBe(60)
  })
})

describe("Three Houses' arts, crests, spells and supports (the second audit)", () => {
  it("gives the combat arts' numbers (fixed_data.bin section 7)", () => {
    expect(artNumbers(FE16_DATA, 'Wrath Strike')).toBe('Mt +5, Hit +10; costs 3 uses; range 1')
    expect(artNumbers(FE16_DATA, 'Grounder')).toBe('Mt +3, Hit +20, Crit +5; costs 4 uses; range 1; effective against flying units')
    // A class-only art works in its class alone (its record's +8): Hunter's Volley, the Sniper's.
    expect(FE16_DATA.artStats["Hunter's Volley"].classOnly).toBe(cls('Sniper').id)
  })

  it("gives each Crest's activation chance by major or minor (fixed_skill.bin section 1)", () => {
    expect(crestRate(FE16_DATA, { name: 'Crest of Seiros', minor: false })).toBe(70)
    expect(crestRate(FE16_DATA, { name: 'Minor Crest of Seiros', minor: true })).toBe(40)
    expect(crestRate(FE16_DATA, { name: 'Crest of Fraldarius', minor: false })).toBe(40)
  })

  it('works out the Mag ranges (0xaffe0)', () => {
    expect(FE16_DATA.spellStats['Physic'].range).toBe("1 to half its caster's Mag (1 below Mag 4)")
    expect(FE16_DATA.spellStats['Warp'].range).toBe("1 to a quarter of its caster's Mag (1 below Mag 8)")
  })

  it("carries each pair's support point bonus and the levels' thresholds", () => {
    const pair = (a: string, b: string) => FE16_DATA.supports.find((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a))
    expect(pair('fe16-edelgard', 'fe16-hubert')?.bonus).toBe(90)
    expect(FE16_DATA.supportThresholds).toEqual([100, 200, 300, 450, 600, 800, 1000])
  })

  it('carries the budding sessions, the study goals and the tutors (persondata sections 11, 13 and 14)', () => {
    expect(unit('Edelgard').budding?.sessions).toBe(12)
    expect(FE16_DATA.units.find((u) => u.id === 'fe16-byleth-m')?.budding?.sessions).toBe(6)
    expect(unit('Edelgard').goals).toEqual(['axe', 'authority'])
    expect(unit('Seteth').tutors).toEqual(['sword', 'lance', 'axe', 'authority', 'flying'])
    expect(unit('Edelgard').tutors).toBeUndefined()
  })
})
