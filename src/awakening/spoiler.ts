import type { Fe13Chapter } from './types'

// The spoiler block's bar for Awakening (the user's call, 2026-11-26, fe13-paralogues): the story chapters alone, as the Armory's
// bar and Engage's are. A paralogue or DLC episode isn't a step of its own: it counts from the chapter after the one whose clearing
// opens it (the chapter data's +0x14, `opensAfter`), so a child shows with their paralogue from there.

/** A paralogue (fe13-x…) or a DLC episode (fe13-e…): not a step of the bar. */
export const isFe13Side = (id: string) => /^fe13-[xe]\d/.test(id)

/** The bar's steps: the Prologue, the chapters and the Endgame. */
export function fe13Story(chapters: Fe13Chapter[]): Fe13Chapter[] {
  return chapters.filter((c) => !isFe13Side(c.id))
}

/** The story chapter whose clearing opens a side chapter: its own `opensAfter`, else the story chapter listed before it. */
export function fe13OpenerOf(chapters: Fe13Chapter[], id: string): string | undefined {
  const i = chapters.findIndex((c) => c.id === id)
  if (i < 0) return undefined
  if (chapters[i].opensAfter) return chapters[i].opensAfter
  for (let k = i - 1; k >= 0; k--) if (!isFe13Side(chapters[k].id)) return chapters[k].id
  return undefined
}

/** The chapters reached with the bar on story step `at`: the story chapters up to it, and each side chapter whose opener comes
 * before it (cleared, so it's open from this step on). */
export function fe13Reached(chapters: Fe13Chapter[], at: number): Set<string> {
  const story = fe13Story(chapters)
  const index = new Map(story.map((c, i) => [c.id, i]))
  const step = Math.max(0, Math.min(at, story.length - 1))
  return new Set(
    chapters
      .filter((c) => {
        if (!isFe13Side(c.id)) return (index.get(c.id) ?? Infinity) <= step
        const opener = fe13OpenerOf(chapters, c.id)
        return opener !== undefined && (index.get(opener) ?? Infinity) < step
      })
      .map((c) => c.id),
  )
}

/** The progress key: an index into the story chapters alone (the old `fe13` key counted the paralogues and DLC too). */
export const FE13_PROGRESS = 'fe13-story'

/** A save from before the bar dropped the side chapters: the story chapter it was on, or the one before the side chapter it was on. */
export function fe13FromOld(chapters: Fe13Chapter[], old: number): number {
  return Math.max(0, chapters.slice(0, old + 1).filter((c) => !isFe13Side(c.id)).length - 1)
}
