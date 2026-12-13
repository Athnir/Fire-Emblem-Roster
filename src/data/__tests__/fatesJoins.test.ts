import { describe, expect, it } from 'vitest'
import { lateRecruitJoin } from '../../logic/lateRecruit'
import { getBaseStats, getStartingLevel } from '../../logic/levelProjection'
import { characters, charactersById } from '../characters'
import { FINAL_CHAPTER, levelForChapter, recruitChapters, storyLevelForChapter } from '../childLeveling'
import { classes, classesById } from '../classes'
import { FATES_JOINS, type FatesRoute } from '../fatesJoins'
import { STAT_KEYS, type Route } from '../types'
import { FATES_GAME_JOINS, FATES_GAME_NO_CASTLE_AFTER, FATES_GAME_PARALOGUES, FATES_GAME_PROMOTIONS, FATES_GAME_STORY_LEVELS } from './fatesGameJoins'

const REAL_ROUTES: Route[] = ['Birthright', 'Conquest', 'Revelation']
// The units outside the usual roster (the amiibo heroes, the prisoners: fatesExtraUnits.ts) aren't first-generation recruits.
const adults = characters.filter((c) => !c.isChild && !c.extra && c.id !== 'corrin_m' && c.id !== 'corrin_f')
const routesOf = (route: Route[]) => (route.includes('all') ? REAL_ROUTES : route)

describe("Fates joins against the game's own files", () => {
  it("gives every unit the game's join level, class and stats on each of their routes", () => {
    for (const c of adults) {
      const game = FATES_GAME_JOINS[c.name]
      for (const route of routesOf(c.route)) {
        const join = game.routes[route] ?? game
        const app = getBaseStats(c, route)
        expect([c.name, route, getStartingLevel(c.startingLevel, route), c.joinClass ?? c.startingClass, STAT_KEYS.map((k) => app[k])])
          .toEqual([c.name, route, join.level, join.joinClass, join.bases])
      }
    }
  })

  it('levels up on joining late only the units the game does, from the story level it gives them', () => {
    // Felicia and Jakob carry one too (5): with a Corrin of the other gender they join in Chapter 2 (Dispos/A002.bin), at story level 1,
    // so it never lifts them; with their own gender's they join at Chapter 16 (castle_join.bin), where it does (below).
    const exempt = ['Felicia', 'Jakob']
    for (const c of adults) {
      if (exempt.includes(c.name)) continue
      expect([c.name, c.joinScalesFrom]).toEqual([c.name, FATES_GAME_JOINS[c.name].scalesFrom])
    }
    expect(exempt.map((name) => FATES_GAME_JOINS[name].scalesFrom)).toEqual([5, 5])
  })

  it("follows the game's story level per chapter, and the children's levels follow from it", () => {
    for (let chapter = 1; chapter <= FINAL_CHAPTER; chapter++) {
      expect([chapter, storyLevelForChapter(chapter)]).toEqual([chapter, FATES_GAME_STORY_LEVELS[chapter - 1]])
    }
    expect(levelForChapter(11)).toEqual({ level: 10, promoted: false })
    expect(levelForChapter(12)).toEqual({ level: 11, promoted: false })
    expect(levelForChapter(18)).toEqual({ level: 20, promoted: false })
    expect(levelForChapter(19)).toEqual({ level: 2, promoted: true })
    expect(levelForChapter(27)).toEqual({ level: 18, promoted: true })
  })

  it('offers no recruiting where the game skips My Castle: the endgame on every route, and after Revelation\'s Ch16', () => {
    for (const route of REAL_ROUTES) {
      const skipped = FATES_GAME_NO_CASTLE_AFTER[route]
      expect(skipped.at(-1)).toBe(FINAL_CHAPTER)
      const offered = recruitChapters(8, route)
      expect(offered.at(-1)).toBe(FINAL_CHAPTER)
      for (const after of skipped.slice(0, -1)) expect([route, offered.includes(after + 1)]).toEqual([route, false])
    }
    expect(recruitChapters(16, 'Revelation')).toEqual([16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27])
  })

  it("opens each paralogue when its chapter record does: its chapter cleared and its fixed parent joined, at the next My Castle visit", () => {
    // 0x3d2e6c: a paralogue opens as a chapter ends once the chapter its record names is cleared (Chapter 7 everywhere, Birthright 15
    // for Midori's) and its fixed parent is in your army; no chapter whose script skips My Castle (Revelation 16) opens one before the
    // next. The parents' joins are this app's own (FATES_JOINS); Corrin is always there, and Jakob counts at the later of his dates
    // (castle_join.bin: once Chapter 15 is cleared, for the Corrin he isn't the retainer of).
    const castleAfter = (route: FatesRoute, n: number) => {
      let c = n
      while (FATES_GAME_NO_CASTLE_AFTER[route].includes(c)) c++
      return c
    }
    const opens = (p: (typeof FATES_GAME_PARALOGUES)[number], route: FatesRoute) => {
      const joins = !p.parent || p.parent === 'Corrin' ? 0 : p.parent === 'Jakob' ? 15 : FATES_JOINS[p.parent.toLowerCase()]?.[route]
      expect(joins, `${p.parent} on ${route}`).toBeDefined()
      return castleAfter(route, Math.max(p.after[route], joins!)) + 1
    }
    let checked = 0
    for (const p of FATES_GAME_PARALOGUES) {
      for (const c of characters.filter((x) => x.isChild && p.children.some((n) => x.name === n || x.name.startsWith(`${n} (`)))) {
        for (const route of routesOf(c.route) as FatesRoute[]) {
          expect([c.name, route, c.unlockChapter?.[route]]).toEqual([c.name, route, opens(p, route)])
          checked++
        }
      }
    }
    // Both Kanas, Shigure, Dwyer, Sophie and Midori on all three routes, the sixteen other children on their two.
    expect(checked).toBe(50)
    // Mozu's (Paralogue 1) names no parent: she's yours from Chapter 8 on every route.
    const mozu = FATES_GAME_PARALOGUES[0]
    expect(mozu.parent).toBeUndefined()
    for (const route of REAL_ROUTES as FatesRoute[]) expect([route, FATES_JOINS.mozu[route]]).toEqual([route, opens(mozu, route)])
  })

  it("gives each base class the game's promotions", () => {
    const appName = (id: string) => (classesById[id].name === 'Butler/Maid' ? 'Butler' : classesById[id].name)
    for (const c of classes) {
      if (c.tier !== 'base') continue
      const game = FATES_GAME_PROMOTIONS[c.name === 'Nohr Prince(ss)' ? 'Nohr Prince' : c.name] ?? []  // special classes don't promote
      const app = c.routeLockedPromotions ? [...new Set(Object.values(c.routeLockedPromotions).flat())] : c.promotesTo ?? []
      expect([c.name, app.map(appName).sort()]).toEqual([c.name, [...game].sort()])
    }
  })
})

describe('late recruits', () => {
  const izana = charactersById['izana']
  const fuga = charactersById['fuga']

  it('join at their own level until the story passes their threshold', () => {
    expect(lateRecruitJoin(izana, 'Birthright', 19)).toEqual({ level: 5, baseStats: izana.baseStats })
    expect(lateRecruitJoin(charactersById['silas'], 'Birthright', 27)).toBeUndefined()
  })

  it("gain a level per story level past it, with the levels' growth rounded half up (0x3d396c, 0x3d7164)", () => {
    // Ch23: story level 30, two past Izana's 28, so two levels of his growth plus the Onmyoji's, each stat rounded half up.
    const onmyoji = classes.find((c) => c.name === 'Onmyoji')!
    const join = lateRecruitJoin(izana, 'Birthright', 23)!
    expect(join.level).toBe(7)
    for (const key of STAT_KEYS) {
      const growth = izana.growthRates[key] + onmyoji.growthModifiers[key]
      expect(join.baseStats[key]).toBe(izana.baseStats[key] + Math.floor((growth * 2 + 50) / 100))
    }
  })

  it('end three levels behind a child recruited at the same time: promoted Lv15 to their Lv18 at Ch27', () => {
    expect(levelForChapter(27)).toEqual({ level: 18, promoted: true })
    expect(lateRecruitJoin(izana, 'Birthright', 27)?.level).toBe(15)
    expect(lateRecruitJoin(fuga, 'Revelation', 27)?.level).toBe(15)
  })
})
