import { describe, expect, it } from 'vitest'
import { barName, SPLIT_QUESTION } from '../../components/ChapterBar'
import { charactersById } from '../../data/characters'
import { FE1_DATA } from '../../games/fe1'
import { FE2_DATA } from '../../games/fe2'
import { FE3_DATA } from '../../games/fe3'
import { FE4_DATA } from '../../games/fe4'
import { FE5_DATA } from '../../games/fe5'
import { FE6_DATA } from '../../games/fe6'
import { FE7_DATA } from '../../games/fe7'
import { FE8_DATA } from '../../games/fe8'
import { FE9_DATA } from '../../games/fe9'
import { FE10_DATA } from '../../games/fe10'
import { FE11_DATA } from '../../games/fe11'
import { FE12_DATA } from '../../games/fe12'
import { FE13_DATA } from '../../games/fe13'
import { FE15_DATA } from '../../games/fe15'
import { FE16_DATA } from '../../games/fe16'
import { FE17_DATA } from '../../games/fe17'
import { classesFor, LAST_CHAPTER, offered } from '../../houses/logic'
import { fe13FromOld, fe13OpenerOf, fe13Reached, fe13Story, isFe13Side } from '../../awakening/spoiler'
import { withoutUnits } from '../../state/avatarStore'
import { FATES_ENDGAME, fatesAvatarHides, fatesVisible } from '../fatesSpoiler'
import { heldBack, unseenTest } from '../spoilerText'

// The spoiler block's rules across the games (rsb-tests, the user's call, 2026-11-26): every unit's join on its game's bar, the bar's
// words, the notes it holds back, the Avatar setting's filtering.

describe('the spoiler bar', () => {
  it("has every unit's join chapter on its game's bar, so no one shows before or never", () => {
    const games = { FE1_DATA, FE2_DATA, FE3_DATA, FE4_DATA, FE5_DATA, FE6_DATA, FE7_DATA, FE8_DATA, FE9_DATA, FE10_DATA, FE11_DATA, FE12_DATA, FE13_DATA, FE15_DATA, FE17_DATA }
    for (const [name, data] of Object.entries(games)) {
      const ids = new Set(data.chapters.map((c) => c.id))
      const units = data.units as { name: string; joinChapter?: string }[]
      for (const u of units) if (u.joinChapter) expect(ids.has(u.joinChapter), `${name}: ${u.name} joins at ${u.joinChapter}`).toBe(true)
    }
    // Three Houses counts its chapters by number: every join is within its route's story.
    for (const u of FE16_DATA.units) {
      for (const at of Object.values(u.joinsAt ?? {})) expect(at, u.name).toBeLessThanOrEqual(Math.max(...Object.values(LAST_CHAPTER)))
    }
  })

  it('names chapters in full, as the Armory does, and asks the Armory\'s question at a split', () => {
    expect(['Ch.5', 'Ch. 6x', 'Part 3 Ch.7', 'Part 1 Prologue', 'Final', 'Final Ch. (part 2)', 'Endgame', 'Act 3'].map(barName)).toEqual([
      'Chapter 5',
      'Chapter 6x',
      'Part 3, Chapter 7',
      'Part 1, Prologue',
      'Final Chapter',
      'Final Chapter (part 2)',
      'Endgame',
      'Act 3',
    ])
    expect(SPLIT_QUESTION).toBe("The story splits here: pick the route you're playing to carry on.")
  })
})

describe("Awakening's bar (the user's call, 2026-11-26: the story chapters alone, as the Armory's)", () => {
  const story = fe13Story(FE13_DATA.chapters)
  const stepOf = (id: string) => story.findIndex((c) => c.id === id)
  it('has no paralogue or DLC step, and every side chapter opens after a story chapter', () => {
    expect(story.map((c) => c.label)).toEqual(['Prologue', ...Array.from({ length: 25 }, (_, i) => `Ch.${i + 1}`), 'Endgame'])
    for (const c of FE13_DATA.chapters.filter((c) => isFe13Side(c.id))) expect(stepOf(fe13OpenerOf(FE13_DATA.chapters, c.id) ?? ''), c.id).toBeGreaterThanOrEqual(0)
  })
  it('opens a paralogue or DLC episode from the chapter after the one whose clearing opens it (the chapter data)', () => {
    expect(fe13Reached(FE13_DATA.chapters, stepOf('fe13-003')).has('fe13-x001')).toBe(false)
    expect(fe13Reached(FE13_DATA.chapters, stepOf('fe13-004')).has('fe13-x001')).toBe(true)
    // The Outrealm Gate opens once Chapter 4 is cleared, with Chapter 5 (CID_E000's +0x14 is CID_004).
    expect(fe13Reached(FE13_DATA.chapters, stepOf('fe13-004')).has('fe13-e001')).toBe(false)
    expect(fe13Reached(FE13_DATA.chapters, stepOf('fe13-005')).has('fe13-e001')).toBe(true)
    // A save from before (an index counting the side chapters) keeps the story chapter it was on or before.
    expect(fe13FromOld(FE13_DATA.chapters, FE13_DATA.chapters.findIndex((c) => c.id === 'fe13-x001'))).toBe(stepOf('fe13-003'))
  })
})

describe('notes under the block', () => {
  const test = unseenTest({ chapters: ['Ch.18', 'Ch.24x', 'Part 3 Ch.7', 'Final'], names: ['Olwen', 'Lucina'], routes: ['Silver Snow'] })
  it('leaves out a sentence naming a chapter, unit or route still to come, and keeps the rest', () => {
    expect(heldBack('Joins in Chapter 3. Leaves after Ch.18 for good.', test)).toBe('Joins in Chapter 3.')
    expect(heldBack('Away until 24x. Comes back on her own.', test)).toBe('Comes back on her own.')
    expect(heldBack('Talk with Olwen to recruit him.', test)).toBe('')
    expect(heldBack('On Silver Snow she joins on her own. A student.', test)).toBe('A student.')
    expect(heldBack('In Part 3, Chapter 7 he fights for the other side.', test)).toBe('')
    expect(heldBack('Joins in Chapter 1; leaves in the Final Chapter.', test)).toBe('')
    // A chapter number that only starts another (18 in 180) or a lettered chapter reached (18x is not 18) is no match.
    expect(heldBack('Has 180 HP at most. Chapter 18x is fine.', unseenTest({ chapters: ['Ch.18'], names: [] }))).toBe('Has 180 HP at most. Chapter 18x is fine.')
  })
  it('holds nothing back with the block off', () => {
    expect(heldBack('Leaves after Ch.18.', undefined)).toBe('Leaves after Ch.18.')
  })
})

describe("the Avatar's gender (Settings)", () => {
  it('leaves the other Corrin and their Kana out, and moves Felicia, Jakob and Dwyer as the game does', () => {
    const c = (id: string) => charactersById[id]
    expect(fatesAvatarHides(c('corrin_m'), 'F')).toBe(true)
    expect(fatesAvatarHides(c('kana_f'), 'F')).toBe(true)
    expect(fatesAvatarHides(c('kana_m'), 'F')).toBe(false)
    expect(fatesAvatarHides(c('corrin_m'), undefined)).toBe(false)
    // A female Corrin has Jakob from Chapter 2; Felicia joins only once Chapter 15 is cleared (castle_join.bin), and the mirror.
    expect(fatesVisible(c('jakob'), 3, undefined, 'F')).toBe(true)
    expect(fatesVisible(c('felicia'), 3, undefined, 'F')).toBe(false)
    expect(fatesVisible(c('felicia'), 16, 'Conquest', 'F')).toBe(true)
    expect(fatesVisible(c('jakob'), 3, undefined, 'M')).toBe(false)
    // Dwyer opens as the female Corrin's Kana does, for a female Corrin only.
    const kana = c('kana_m').unlockChapter!.Birthright!
    expect(fatesVisible(c('dwyer'), kana, 'Birthright', 'F')).toBe(true)
    expect(fatesVisible(c('dwyer'), kana, 'Birthright', 'M')).toBe(kana >= c('dwyer').unlockChapter!.Birthright!)
    expect(fatesVisible(c('dwyer'), FATES_ENDGAME, 'Birthright', undefined)).toBe(true)
  })

  it('takes a unit out of a game with its supports', () => {
    const shown = withoutUnits(FE16_DATA, ['fe16-byleth-f'])
    expect(shown.units.some((u) => u.id === 'fe16-byleth-f')).toBe(false)
    expect(shown.supports.some((s) => s.a === 'fe16-byleth-f' || s.b === 'fe16-byleth-f')).toBe(false)
    expect(shown.supports.length).toBeGreaterThan(0)
  })
})

describe("the paid DLC, off until its switch is ticked (the user's call, 2026-11-26)", () => {
  it("is Three Houses' Ashen Wolves and Anna, not Jeritza (a free update's), and Cindered Shadows' four classes", () => {
    expect(FE16_DATA.units.filter((u) => u.dlc).map((u) => u.name).sort()).toEqual(['Anna', 'Balthus', 'Constance', 'Hapi', 'Yuri'])
    expect(FE16_DATA.units.find((u) => u.name === 'Jeritza')?.dlc).toBeUndefined()
    const off = { ...FE16_DATA, noDlc: true }
    const dlcClasses = Object.values(FE16_DATA.classes).filter((c) => c.dlc)
    expect(dlcClasses.map((c) => c.id).sort()).toEqual(['84', '85', '86', '87'])
    // Off, no tab offers them, but the data keeps them, so a saved plan through one still reads.
    for (const u of FE16_DATA.units) expect(classesFor(off, u).some((c) => c.dlc && c.id !== u.classId), u.name).toBe(false)
    expect(dlcClasses.every((c) => off.classes[c.id] && !offered(off, c) && offered(FE16_DATA, c))).toBe(true)
  })
  it("is Awakening's recruits from the Outrealm Gate's episodes", () => {
    const dlc = FE13_DATA.units.filter((u) => u.joinChapter.startsWith('fe13-e'))
    expect(dlc.length).toBeGreaterThan(0)
    expect(dlc.some((u) => u.name === 'Pr. Marth')).toBe(true)
    // Nobody else joins on a DLC chapter, and no story unit is among them.
    expect(dlc.every((u) => FE13_DATA.chapters.find((c) => c.id === u.joinChapter)?.opensAfter === 'fe13-004')).toBe(true)
  })
})
