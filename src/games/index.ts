import type { ComponentType, RefObject } from 'react'
import type { GameArt } from '../logic/bulkAssetImport'

export interface GameTab {
  id: string
  label: string
  component: ComponentType
}

/** A game's screens. These are big, so each game's are their own file, loaded when the game is first picked. */
export interface GameParts {
  /** Every tool for the game, as tabs. A game with nothing like a tool has no tab for it. */
  tabs: GameTab[]
  /** Shown under the header on every tab (Fates' Corrin build). */
  banner?: ComponentType
  /** Tells the backdrop which route the game is on (src/components/Backdrop.tsx: Fates' route colours); draws nothing itself. */
  background?: ComponentType
  /** Edit Mode's Bulk Upload for this game's art. */
  bulkUpload: ComponentType<{ onClose: () => void }>
  /** The game's art as a folder, for the home screen's Bulk Upload of every game at once (each game's folder in its own). */
  art: GameArt
  /** What the spoiler block hides in this game, said under the header while it's on. */
  spoiler: string
  /** The spoiler block's chapter bar, under the header on every tab while the block is on (a game whose tabs carry their own has none). */
  spoilerBar?: ComponentType
  /** "Save as image", when the game names its files with more than the tab and unit (Fates: the plan and route). */
  exportButton?: ComponentType<{ targetRef: RefObject<HTMLElement | null>; tabLabel: string }>
}

export interface Game {
  id: string
  /** Its number in the series (Fates is the 14th): the picker's order, and the name of its art folder ("fe14"). */
  number: number
  /** As the picker lists it: the game's own name, without "Fire Emblem" (the user's call, 2026-11-26, as the Armory's). */
  title: string
  /** Short form for tight spots and file names. */
  short: string
  load: () => Promise<GameParts>
}

/**
 * Every game the app covers, in the series' order (the order they came out). Adding a game is one entry here plus its own file in
 * this folder, its data and its screens, and taking it out of MISSING_GAMES. The build precaches every file, so each game works
 * offline without being opened first.
 */
export const GAMES: Game[] = [
  {
    id: 'fe1',
    number: 1,
    title: 'Shadow Dragon & the Blade of Light',
    short: 'Blade of Light',
    load: () => import('./fe1').then((m) => m.default),
  },
  {
    id: 'fe2',
    number: 2,
    title: 'Gaiden',
    short: 'Gaiden',
    load: () => import('./fe2').then((m) => m.default),
  },
  {
    id: 'fe3',
    number: 3,
    title: 'Mystery of the Emblem',
    short: 'Mystery of the Emblem',
    load: () => import('./fe3').then((m) => m.default),
  },
  {
    id: 'fe4',
    number: 4,
    title: 'Genealogy of the Holy War',
    short: 'Genealogy of the Holy War',
    load: () => import('./fe4').then((m) => m.default),
  },
  {
    id: 'fe5',
    number: 5,
    title: 'Thracia 776',
    short: 'Thracia 776',
    load: () => import('./fe5').then((m) => m.default),
  },
  {
    id: 'fe6',
    number: 6,
    title: 'The Binding Blade',
    short: 'The Binding Blade',
    load: () => import('./fe6').then((m) => m.default),
  },
  {
    id: 'fe7',
    number: 7,
    title: 'The Blazing Blade',
    short: 'The Blazing Blade',
    load: () => import('./fe7').then((m) => m.default),
  },
  {
    id: 'fe8',
    number: 8,
    title: 'The Sacred Stones',
    short: 'The Sacred Stones',
    load: () => import('./fe8').then((m) => m.default),
  },
  {
    id: 'fe9',
    number: 9,
    title: 'Path of Radiance',
    short: 'Path of Radiance',
    load: () => import('./fe9').then((m) => m.default),
  },
  {
    id: 'fe10',
    number: 10,
    title: 'Radiant Dawn',
    short: 'Radiant Dawn',
    load: () => import('./fe10').then((m) => m.default),
  },
  {
    id: 'fe11',
    number: 11,
    title: 'Shadow Dragon',
    short: 'Shadow Dragon',
    load: () => import('./fe11').then((m) => m.default),
  },
  {
    id: 'fe12',
    number: 12,
    title: 'New Mystery of the Emblem',
    short: 'New Mystery',
    load: () => import('./fe12').then((m) => m.default),
  },
  {
    id: 'fe13',
    number: 13,
    title: 'Awakening',
    short: 'Awakening',
    load: () => import('./fe13').then((m) => m.default),
  },
  {
    id: 'fates',
    number: 14,
    title: 'Fates',
    short: 'Fates',
    load: () => import('./fates').then((m) => m.default),
  },
  {
    id: 'fe15',
    number: 15,
    title: 'Shadows of Valentia',
    short: 'Shadows of Valentia',
    load: () => import('./fe15').then((m) => m.default),
  },
  {
    id: 'fe16',
    number: 16,
    title: 'Three Houses',
    short: 'Three Houses',
    load: () => import('./fe16').then((m) => m.default),
  },
  {
    id: 'fe17',
    number: 17,
    title: 'Engage',
    short: 'Engage',
    load: () => import('./fe17').then((m) => m.default),
  },
]

export interface MissingGame {
  number?: number
  title: string
  why: string
}

/** The mainline games the app doesn't have, listed in their place in the picker so the gaps show: Fortune's Weave, too new for solid
 * data (CLAUDE.md). */
export const MISSING_GAMES: MissingGame[] = [
  { title: "Fortune's Weave", why: 'not in the app yet' },
]

/** The game's art folder in an all-games upload: "fe" and its number. Fates' "fates" folder from before is still read. */
export function artFolder(game: Game): string {
  return `fe${game.number}`
}

/** As the picker lists a game: its number, then its title. */
export function gameLabel(game: { number?: number; title: string }): string {
  return game.number ? `${game.number}. ${game.title}` : game.title
}

export type PickerEntry = { game: Game; missing?: undefined } | { game?: undefined; missing: MissingGame }

/** The picker's list: every game and every missing one, in the series' order (one without a number last). */
export function pickerList(): PickerEntry[] {
  const n = (e: PickerEntry) => (e.game ? e.game.number : e.missing.number) ?? Infinity
  return [...GAMES.map((game): PickerEntry => ({ game })), ...MISSING_GAMES.map((missing): PickerEntry => ({ missing }))].sort((a, b) => n(a) - n(b))
}
