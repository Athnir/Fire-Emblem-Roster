import { describe, expect, it } from 'vitest'
import { reachedJoin, turnsFor } from '../../../gba/screens'
import { GBA_GROWING, GBA_STATS } from '../../../gba/types'
import { FE6_DATA } from '../../../games/fe6'
import { FE6_CHAPTERS, FE6_CLASSES, FE6_SUPPORT_LEVELS, FE6_SUPPORTS, FE6_UNITS } from '../fe6Units'

// Serenes Forest's Binding Blade tables, copied here to check the data built from the ROM against them.
// Its trial-map units aren't read yet (the game's code adds them once it has been cleared), so they're left out here.
// Base stats: Lv, HP, S/M, Skl, Spd, Lck, Def, Res, Con, Mov (characters/base-stats, Normal mode), under the patch's names.
const SF_BASES: Record<string, number[]> = {"Perceval": [5, 43, 17, 13, 18, 12, 14, 11, 12, 8], "Roy": [1, 18, 5, 5, 7, 7, 5, 0, 6, 5], "Marcus": [1, 32, 9, 14, 11, 10, 9, 8, 11, 8], "Alen": [1, 21, 7, 4, 6, 3, 6, 0, 9, 7], "Lance": [1, 20, 5, 6, 8, 2, 6, 0, 9, 7], "Wolt": [1, 18, 4, 4, 5, 2, 4, 0, 7, 5], "Bors": [1, 20, 7, 4, 3, 4, 11, 0, 14, 4], "Merlinus": [1, 15, 0, 3, 3, 10, 3, 0, 25, 5], "Elen": [2, 16, 1, 6, 8, 8, 0, 6, 4, 5], "Dieck": [5, 26, 9, 12, 10, 5, 6, 1, 13, 5], "Ward": [2, 28, 8, 3, 5, 4, 3, 0, 13, 5], "Lot": [3, 29, 7, 6, 7, 2, 4, 1, 12, 5], "Shanna": [1, 17, 4, 6, 12, 5, 6, 5, 4, 7], "Chad": [1, 16, 3, 3, 10, 4, 2, 0, 5, 6], "Lugh": [1, 16, 4, 5, 6, 5, 3, 5, 4, 5], "Clarine": [1, 15, 2, 5, 9, 8, 2, 5, 5, 7], "Rutger": [4, 22, 7, 12, 13, 2, 5, 0, 7, 5], "Saul": [5, 20, 4, 6, 10, 2, 2, 5, 6, 5], "Dorothy": [3, 19, 5, 6, 6, 3, 4, 2, 7, 5], "Sue": [1, 18, 5, 7, 8, 4, 5, 0, 5, 7], "Zelot": [1, 35, 10, 12, 13, 5, 11, 7, 11, 8], "Trec": [4, 25, 8, 6, 7, 5, 8, 0, 9, 7], "Noah": [7, 27, 8, 7, 9, 6, 7, 1, 10, 7], "Astolfo": [10, 25, 7, 8, 15, 11, 7, 3, 8, 6], "Lilina": [1, 16, 5, 5, 4, 4, 2, 7, 4, 5], "Gwendolyn": [1, 19, 4, 3, 3, 6, 8, 1, 10, 4], "Barthe": [9, 25, 10, 6, 5, 2, 14, 1, 16, 4], "Ogier": [3, 24, 7, 10, 9, 6, 4, 0, 8, 5], "Fir": [1, 19, 6, 9, 10, 3, 3, 1, 5, 5], "Sin": [5, 24, 7, 8, 10, 6, 7, 0, 7, 7], "Gonzalez": [5, 36, 12, 5, 9, 5, 6, 0, 15, 5], "Geese": [10, 33, 10, 9, 9, 9, 8, 0, 11, 5], "Klein": [1, 27, 13, 13, 11, 10, 8, 6, 7, 6], "Thea": [8, 22, 6, 8, 11, 3, 7, 6, 5, 7], "Larum": [1, 14, 1, 2, 11, 9, 2, 4, 4, 5], "Echidna": [1, 35, 13, 19, 18, 6, 8, 7, 9, 6], "Elffin": [1, 15, 1, 3, 10, 11, 4, 1, 6, 5], "Bartre": [2, 48, 22, 11, 10, 14, 10, 3, 14, 6], "Raigh": [12, 23, 12, 9, 9, 6, 5, 10, 4, 5], "Cath": [5, 16, 3, 7, 11, 8, 2, 1, 5, 6], "Melady": [10, 30, 12, 11, 10, 5, 13, 3, 9, 7], "Cecilia": [1, 30, 11, 7, 10, 10, 7, 13, 6, 8], "Sophia": [1, 15, 6, 2, 4, 3, 1, 8, 3, 5], "Igrene": [1, 32, 16, 18, 15, 9, 11, 10, 7, 6], "Garrett": [1, 49, 17, 13, 10, 12, 9, 4, 13, 6], "Fae": [1, 16, 2, 2, 3, 7, 2, 6, 1, 5], "Hugh": [15, 26, 13, 11, 12, 10, 9, 9, 7, 5], "Zeiss": [7, 28, 14, 9, 8, 6, 12, 2, 10, 7], "Douglas": [8, 46, 19, 13, 8, 11, 20, 5, 17, 5], "Niime": [18, 25, 21, 20, 16, 15, 5, 18, 4, 6], "Dayan": [12, 43, 14, 16, 20, 12, 10, 12, 9, 8], "Juno": [9, 33, 11, 14, 16, 14, 8, 12, 7, 8], "Yoder": [20, 35, 19, 18, 14, 11, 5, 30, 6, 6], "Karel": [19, 44, 20, 28, 23, 18, 15, 13, 9, 6]}
// Growth rates: HP, S/M, Skl, Spd, Lck, Def, Res.
const SF_GROWTHS: Record<string, number[]> = {"Perceval": [75, 30, 25, 35, 20, 20, 10], "Roy": [80, 40, 50, 40, 60, 25, 30], "Marcus": [60, 25, 20, 25, 20, 15, 20], "Alen": [85, 45, 40, 45, 40, 25, 10], "Lance": [80, 40, 45, 50, 35, 20, 15], "Wolt": [80, 40, 50, 40, 40, 20, 10], "Bors": [90, 30, 30, 40, 50, 35, 10], "Merlinus": [100, 0, 50, 50, 100, 20, 5], "Elen": [45, 50, 30, 20, 70, 5, 60], "Dieck": [90, 40, 40, 30, 35, 20, 15], "Ward": [75, 50, 45, 20, 45, 30, 5], "Lot": [80, 30, 30, 35, 30, 40, 15], "Shanna": [45, 30, 55, 60, 60, 10, 25], "Chad": [85, 50, 50, 80, 60, 25, 15], "Lugh": [50, 40, 50, 50, 35, 15, 30], "Clarine": [40, 30, 40, 50, 65, 10, 40], "Rutger": [80, 30, 60, 50, 30, 20, 20], "Saul": [60, 40, 45, 45, 15, 15, 50], "Dorothy": [85, 50, 45, 45, 35, 15, 15], "Sue": [55, 30, 55, 65, 50, 10, 15], "Zelot": [75, 25, 20, 20, 15, 30, 15], "Trec": [85, 40, 30, 35, 50, 30, 5], "Noah": [75, 30, 45, 30, 40, 30, 10], "Astolfo": [90, 35, 40, 50, 15, 20, 20], "Lilina": [45, 75, 20, 35, 50, 10, 35], "Gwendolyn": [85, 40, 40, 40, 45, 30, 10], "Barthe": [100, 60, 25, 20, 20, 40, 2], "Ogier": [85, 40, 30, 45, 55, 20, 15], "Fir": [75, 25, 50, 55, 50, 15, 20], "Sin": [75, 45, 50, 50, 25, 10, 15], "Gonzalez": [90, 60, 15, 50, 35, 25, 5], "Geese": [85, 50, 30, 40, 40, 20, 10], "Klein": [60, 35, 40, 45, 50, 15, 25], "Thea": [60, 40, 45, 55, 40, 15, 20], "Larum": [70, 10, 5, 70, 80, 20, 30], "Echidna": [75, 30, 25, 30, 20, 15, 15], "Elffin": [80, 5, 5, 65, 65, 25, 55], "Bartre": [70, 40, 20, 30, 20, 20, 5], "Raigh": [55, 45, 55, 40, 15, 15, 35], "Cath": [80, 40, 45, 85, 50, 15, 20], "Melady": [75, 50, 50, 45, 25, 20, 5], "Cecilia": [60, 35, 45, 25, 25, 20, 25], "Sophia": [60, 55, 40, 30, 20, 20, 55], "Igrene": [70, 35, 25, 35, 20, 10, 5], "Garrett": [70, 45, 25, 25, 15, 15, 5], "Fae": [130, 90, 85, 65, 150, 30, 50], "Hugh": [75, 30, 30, 45, 25, 20, 15], "Zeiss": [80, 60, 50, 35, 20, 25, 5], "Douglas": [60, 30, 30, 30, 20, 30, 5], "Niime": [25, 15, 15, 15, 5, 15, 20], "Dayan": [55, 20, 20, 15, 20, 10, 10], "Juno": [50, 20, 35, 30, 45, 10, 10], "Yoder": [20, 30, 15, 10, 20, 10, 20], "Karel": [210, 130, 140, 140, 120, 110, 100]}

const unitByName = new Map(FE6_UNITS.map((u) => [u.name, u]))
const join = (name: string) => {
  const u = unitByName.get(name)!
  return `${FE6_CHAPTERS.find((c) => c.id === u.joinChapter)!.label} ${u.join.how}`
}

describe('Binding Blade units', () => {
  it("matches Serenes Forest's levels and bases", () => {
    for (const [name, sf] of Object.entries(SF_BASES)) {
      const u = unitByName.get(name)!
      expect([name, u.level, ...GBA_STATS.map((s) => u.bases[s])]).toEqual([name, ...sf])
    }
  })

  it("matches Serenes Forest's growth rates", () => {
    for (const [name, sf] of Object.entries(SF_GROWTHS)) {
      const u = unitByName.get(name)!
      expect([name, ...GBA_GROWING.map((s) => u.growths[s])]).toEqual([name, ...sf])
    }
  })

  it("joins where Serenes Forest's recruitment page says", () => {
    expect(join('Roy')).toBe('Ch.1 start')
    expect(join('Dieck')).toBe('Ch.2 event')
    expect(join('Lugh')).toBe('Ch.3 visit')
    expect(join('Clarine')).toBe('Ch.4 talk')
    expect(join('Rutger')).toBe('Ch.4 talk')
    expect(join('Cath')).toBe('Ch.12 talk')
    expect(join('Karel')).toBe('Ch.23 visit')
    expect(unitByName.get('Karel')!.join.with).toEqual(['Fir', 'Bartre'])
    expect(unitByName.get('Zelot')!.join.with).toEqual(['Roy', 'Noah', 'Trec'])
    expect(join('Fae')).toBe('Ch.15 end')
  })

  it("keeps each route's first join (fe6_joins: the other way through a split) and Perceval's second chance in Chapter 15", () => {
    const label = (id: string) => FE6_CHAPTERS.find((c) => c.id === id)!.label
    const also = (name: string) =>
      (unitByName.get(name)!.alsoJoins ?? []).map((a) => `${label(a.chapter)} ${a.join.how}${a.level ? ` Lv ${a.level}` : ''}`)
    // 10B's Gonzalez is his second record (0x39), which the loader makes Gonzalez (ability 0x00800000): Lv 11 there.
    expect(also('Gonzalez')).toEqual(['Ch.10B talk Lv 11'])
    expect(also('Klein')).toEqual(['Ch.10B talk'])
    expect(also('Thea')).toEqual(['Ch.10B talk'])
    expect(also('Geese')).toEqual(['Ch.11B talk'])
    expect(also('Niime')).toEqual(['Ch.20B start'])
    // Chapter 15's opening places Perceval only while 0x71, which Chapter 13's recruiting talks set, is clear.
    expect(also('Perceval')).toEqual(['Ch.15 talk'])
    expect(unitByName.get('Perceval')!.alsoJoins![0].join.note).toBe('Only if not recruited or defeated in Chapter 13.')
    // One way's own: an army group's characters (0x13) are only the tiles your units deploy on, never a join.
    for (const name of ['Larum', 'Echidna', 'Elffin', 'Bartre']) expect(also(name), name).toEqual([])
    for (const u of FE6_UNITS) for (const a of u.alsoJoins ?? []) expect(FE6_CHAPTERS.some((c) => c.id === a.chapter), `${u.name} ${a.chapter}`).toBe(true)
    // Under the spoiler block on route B, Gonzalez joins on 10B at that join's level; with neither reached, not yet.
    const gonzalez = unitByName.get('Gonzalez')!
    expect(reachedJoin(gonzalez, new Set(['fe6-9', 'fe6-10b'])).map((u) => [u.joinChapter, u.level])).toEqual([['fe6-10b', 11]])
    expect(reachedJoin(gonzalez, new Set(['fe6-9']))).toEqual([])
  })

  it('pairs every support both ways once', () => {
    const keys = FE6_SUPPORTS.map((s) => [s.a, s.b].sort().join('|'))
    expect(new Set(keys).size).toBe(keys.length)
    expect(FE6_SUPPORTS.length).toBeGreaterThan(100)
  })

  it('promotes once: a promoted class promotes to nothing (its +5 points back at the base class)', () => {
    for (const cls of Object.values(FE6_CLASSES)) {
      const to = cls.promotesTo ? FE6_CLASSES[cls.promotesTo] : undefined
      if (to) expect(to.promotesTo, `${cls.name} -> ${to.name}`).toBeUndefined()
    }
  })

  it('promotes Roy only by the story (no promotion item lists the Lord)', () => {
    const lord = FE6_CLASSES[unitByName.get('Roy')!.classId]
    expect(lord.name).toBe('Lord')
    expect(lord.storyPromotion).toMatch(/Ch\.21/)
    expect(FE6_CLASSES[lord.promotesTo!].name).toBe('Great Lord')
  })
})

describe("Binding Blade units, the audit's marks (2026-11-29)", () => {
  const u = (name: string) => FE6_UNITS.find((x) => x.name === name)!

  it("joins with the class's ranks where the character has none, from the record the join loads (0x080176E4)", () => {
    expect(u('Roy').ranks).toEqual({ sword: 'D' })
    expect(u('Marcus').ranks).toEqual({ sword: 'D', lance: 'A', axe: 'E' })
    expect(u('Cecilia').ranks).toEqual({ staff: 'C', anima: 'A' })
    // Dayan's second record (id 7) has bow A; 10B's Gonzalez (record 0x39) the Brigand's Axe D.
    expect(u('Dayan').ranks.bow).toBe('A')
    expect(u('Gonzalez').alsoJoins?.find((a) => a.chapter === 'fe6-10b')?.ranks).toEqual({ axe: 'D' })
    // Promotion swaps the old class's ranks for the new class's (0x0802529C): Roy's Sword three letters up, a Cavalier's gains Axe E.
    expect(Object.values(u('Roy').promotedRanks!)[0]).toEqual({ sword: 'A' })
    expect(Object.values(u('Noah').promotedRanks!)[0]).toEqual({ sword: 'B', lance: 'C', axe: 'E' })
  })

  it("gives the recruits an event loads as foes their Hard levels: the class growths x the chapter's levels / 100", () => {
    const rutger = u('Rutger').hard![0]
    expect(rutger).toMatchObject({ chapter: 'fe6-4', levels: 5 })
    expect(rutger.bases.hp! - u('Rutger').bases.hp!).toBeCloseTo(3.5, 1)
    expect(u('Cath').hard!.map((h) => [h.chapter, h.levels])).toEqual([['fe6-12', 9], ['fe6-16', 11], ['fe6-20a', 13], ['fe6-20b', 13], ['fe6-22', 14]])
    // Perceval in Ch.13 starts on the map (the Hard list: none), in Ch.15 an event brings him.
    expect(u('Perceval').hard!.map((h) => h.chapter)).toEqual(['fe6-15'])
    expect(u('Raigh').hard).toBeUndefined()
  })

  it("adds the trial maps' eight bonus units, each by the clears it needs (0x08086A24)", () => {
    const trial = FE6_UNITS.filter((x) => x.joinChapter === 'fe6-trials')
    expect(trial.map((x) => x.name)).toEqual(['Narcian', 'Galle', 'Hector', 'Brunnya', 'Eliwood', 'Murdock', 'Zephiel', 'Guinivere'])
    expect(trial.map((x) => x.join.note?.match(/cleared (once|\d+ times)/)?.[1])).toEqual(['once', '2 times', '3 times', '4 times', '5 times', '6 times', '7 times', '9 times'])
    expect(u('Zephiel').bases).toMatchObject({ hp: 60, str: 24, skl: 20, spd: 14, lck: 15, def: 22, res: 24 })
    expect(FE6_CHAPTERS.at(-1)).toEqual({ id: 'fe6-trials', label: 'Trial maps' })
    expect(FE6_SUPPORTS.some((s) => trial.some((x) => x.id === s.a || x.id === s.b))).toBe(false)
  })

  it('counts support turns to each stop (60, 120, 200), the talk adding the last point', () => {
    const turns = (a: string, b: string) => {
      const s = FE6_SUPPORTS.find((x) => [x.a, x.b].sort().join() === [u(a).id, u(b).id].sort().join())!
      return turnsFor(FE6_SUPPORT_LEVELS, s, FE6_DATA.supportStops)
    }
    expect(turns('Roy', 'Lilina')).toEqual([1, 16, 36])
    expect(turns('Roy', 'Marcus')).toEqual([15, 45, 85])
    expect(FE6_DATA.supportGain).toMatch(/side by side/)
  })

  it('says what blocks a join and what a talk asks', () => {
    expect(u('Hugh').join.note).toMatch(/-1, 6,000: -2, 5,000: -3/)
    expect(u('Thea').join.note).toMatch(/Klein's talk recruits her/)
    expect(u('Douglas').join.note).toMatch(/isn't defeated in Ch\.16/)
    expect(u('Cath').join.note).toMatch(/Once she's defeated she appears no more/)
    expect(FE6_DATA.averagesText).toMatch(/lucky unit from an unlucky one/)
  })
})
