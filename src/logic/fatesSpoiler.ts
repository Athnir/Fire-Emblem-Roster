import { charactersById } from '../data/characters'
import { FATES_JOINS, type FatesRoute } from '../data/fatesJoins'
import type { Character, Route } from '../data/types'
import { useFatesOptionsStore } from '../state/fatesOptionsStore'
import { useAvatarGender, type AvatarGender } from '../state/avatarStore'
import { usePlannerStore } from '../state/plannerStore'
import { useSpoilerStore } from '../state/spoilerStore'

/** The first chapter of each route's own run: the routes split as Chapter 5 ends. */
export const FATES_SPLIT = 6
/** Each route's chapters run to 27; the Endgame counts as 28. */
export const FATES_ENDGAME = 28

/** The story as the spoiler block walks it: Chapters 1-5, then (once a route is picked) 6 to the Endgame. It starts at Chapter 1, as the
 * Armory's does (the user's call, 2026-11-26): the Prologue is a scripted battle that brings no one. */
export function fatesSteps(routePicked: boolean): { id: string; label: string }[] {
  const last = routePicked ? FATES_ENDGAME : FATES_SPLIT - 1
  return Array.from({ length: last }, (_, i) => i + 1).map((n) => ({ id: String(n), label: n === FATES_ENDGAME ? 'Endgame' : `Ch.${n}` }))
}

/** Felicia and Jakob: the one of Corrin's gender joins My Castle only once Chapter 15 is cleared, on every route
 * (castle/castle_join.bin), so from Chapter 16. */
const RETAINER_LATE = 16
/** When the female Corrin's Kana (Kana (M)) opens: Dwyer's too for a female Corrin, his father Jakob being with her from the start. */
const KANA_UNLOCK = charactersById.kana_m?.unlockChapter
/** Kana (F)'s fixed parent is Corrin (M), Kana (M)'s Corrin (F): the Kana a Corrin can have. */
const KANA_OF: Record<AvatarGender, string> = { M: 'kana_f', F: 'kana_m' }

/** Whether the Corrin set in the Settings (`gender`) leaves this character out: the other Corrin, and the other Kana. */
export function fatesAvatarHides(c: Character, gender: AvatarGender | undefined): boolean {
  if (!gender) return false
  return c.id === (gender === 'M' ? 'corrin_f' : 'corrin_m') || c.id === KANA_OF[gender === 'M' ? 'F' : 'M']
}

/** Whether a character can be yours by `chapter` on `route` (undefined before the split): their join chapter on the route (a child's
 * paralogue chapter), or before the split the first chapter they fight for you on any route; someone lost for good drops out. A
 * character the table doesn't list shows. With Corrin's gender set (`gender`), the one of Felicia and Jakob of Corrin's gender comes
 * only from Chapter 16, and Dwyer, whose father Jakob is there early for a female Corrin, opens as Kana's paralogue does (the user's
 * call, 2026-11-26). */
export function fatesVisible(c: Character, chapter: number, route: FatesRoute | undefined, gender?: AvatarGender, kanaUnlock: Character['unlockChapter'] = KANA_UNLOCK): boolean {
  // The units outside the usual roster: from the chapter their Hero Battle or capture can come (unlockChapter), once the routes split.
  if (c.extra) {
    const at = route ? c.unlockChapter?.[route] : undefined
    return at !== undefined && at <= chapter
  }
  if (c.isChild) {
    const unlock = c.id === 'dwyer' && gender === 'F' && kanaUnlock ? kanaUnlock : c.unlockChapter
    const at = route ? unlock?.[route] : undefined
    return at !== undefined && at <= chapter
  }
  if ((c.id === 'jakob' && gender === 'M') || (c.id === 'felicia' && gender === 'F')) return chapter >= RETAINER_LATE
  const j = FATES_JOINS[c.id]
  if (!j) return true
  if (!route) {
    const early = j.first ?? Math.min(...(['Birthright', 'Conquest', 'Revelation'] as const).flatMap((r) => (j[r] !== undefined ? [j[r]!] : [])))
    return early <= chapter
  }
  const at = j[route]
  if (at === undefined) return true
  const gone = j.gone?.[route]
  return at <= chapter && (gone === undefined || chapter <= gone)
}

/** Where the bar keeps the route picked at the split (the spoiler store's branches, as the other games' splits). */
export const FATES_ROUTE_KEY = 'fates/route'

/** The route the bar picked at the split, kept when you walk back before it, as the Armory keeps it. A save from before it was kept
 * has only the planner's route, which the bar set: that, once the bar is past the split. */
export function fatesBarRoute(branch: string | undefined, chapter: number, activeRoute: Route): FatesRoute | undefined {
  if (branch === 'Birthright' || branch === 'Conquest' || branch === 'Revelation') return branch
  return chapter >= FATES_SPLIT && activeRoute !== 'all' ? (activeRoute as FatesRoute) : undefined
}

/** The spoiler block for Fates: whether it's on, the chapter you're on, the route the bar picked (`picked`, kept before the split
 * too), and the route the tabs follow (`route`: the picked one once the bar has passed the split). */
export function useFatesSpoiler(): { on: boolean; chapter: number; route?: FatesRoute; picked?: FatesRoute } {
  const on = useSpoilerStore((s) => s.block)
  // Chapter 1 at the least: a save from when the bar started at the Prologue (0) counts as Chapter 1.
  const chapter = useSpoilerStore((s) => Math.max(1, s.progress.fates ?? 1))
  const branch = useSpoilerStore((s) => s.branches[FATES_ROUTE_KEY])
  const activeRoute = usePlannerStore((s) => s.activeRoute) as Route
  const picked = fatesBarRoute(branch, chapter, activeRoute)
  return { on, chapter, route: chapter >= FATES_SPLIT ? picked : undefined, picked }
}

/** The route the tabs' lists go by (the user's call, 2026-11-26: under the block the route follows the bar): with the block on, every
 * route's units before the split (none is picked yet) and the bar's route from it; with the block off, the route picked in the tabs. */
export function useFatesListRoute(): Route {
  const { on, route } = useFatesSpoiler()
  const activeRoute = usePlannerStore((s) => s.activeRoute)
  return on ? (route ?? 'all') : activeRoute
}

/** Who to show: under the spoiler block, who the chapter has brought (everyone with it off); with Corrin's gender set in the Settings,
 * never the other Corrin or their Kana; Anna only with the DLC box ticked, the units outside the usual roster only with theirs, and a
 * prisoner only on the Roster tab (`rosterTab`), its join stats being the boss's on the map, not read. */
export function useFatesVisible(rosterTab = false): (c: Character) => boolean {
  const { on, chapter, route } = useFatesSpoiler()
  const gender = useAvatarGender('fates')
  const showDlc = useFatesOptionsStore((s) => s.showDlc)
  const showExtra = useFatesOptionsStore((s) => s.showExtraUnits)
  return (c) =>
    !fatesAvatarHides(c, gender) &&
    (showDlc || c.id !== 'anna') &&
    (showExtra || !c.extra) &&
    (rosterTab || c.extra !== 'prisoner') &&
    (!on || fatesVisible(c, chapter, route, gender))
}
