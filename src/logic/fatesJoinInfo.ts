import { FATES_JOINS, type FatesRoute } from '../data/fatesJoins'
import type { Character } from '../data/types'
import type { AvatarGender } from '../state/avatarStore'

const ROUTES: FatesRoute[] = ['Birthright', 'Conquest', 'Revelation']

/** The recruits a talk brings, read from the chapter scripts' talk handlers (kind 0x617, as the Armory's maps say them). */
const TALKS: Record<string, Partial<Record<FatesRoute, string>>> = {
  nyx: { Conquest: 'a talk with Corrin' },
  keaton: { Conquest: 'a talk with Corrin' },
  azama: { Birthright: "Corrin's talk with Hinoka, or at the chapter's end" },
  setsuna: { Birthright: "Corrin's talk with Hinoka, or at the chapter's end" },
  orochi: { Revelation: "Corrin's talk with Saizo, or at the chapter's end" },
  reina: { Revelation: "Corrin's talk with Saizo, or at the chapter's end" },
}

const chapter = (n: number) => (n >= 28 ? 'the Endgame' : `Chapter ${n}`)

/**
 * When and how a Fates unit joins, route by route, for the Roster's card (the second audit, 2026-12-13): the story chapter (FATES_JOINS,
 * read from the chapter files), a talk, My Castle (the late recruits, castle/castle_join.bin), a child's paralogue, the DLC; a stint
 * before the split, and a leaving for good. The card hides it under the spoiler block.
 */
export function fatesJoinLines(c: Character, gender: AvatarGender | undefined): string[] {
  const j = FATES_JOINS[c.id]
  const lines: string[] = []
  const routes = ROUTES.filter((r) => c.route.includes('all') || c.route.includes(r))
  if (c.isChild) {
    const at = routes.flatMap((r) => (c.unlockChapter?.[r] !== undefined ? [`${r} from ${chapter(c.unlockChapter[r]!)}`] : []))
    lines.push(`In their paralogue, once it opens: ${at.join(', ')}.`)
    return lines
  }
  if (c.id === 'anna') return ['In Anna on the Run (DLC), open from the Dragon\'s Gate after Chapter 6.']
  if (c.joinScalesFrom !== undefined && !c.lateWithCorrin) {
    const at = routes.flatMap((r) => (c.unlockChapter?.[r] !== undefined ? [`${r} from ${chapter(c.unlockChapter[r]!)}`] : []))
    lines.push(`Joins My Castle once the story gets there: ${at.join(', ')}.`)
    return lines
  }
  if (c.lateWithCorrin) {
    const late = c.lateWithCorrin === 'M' ? 'male' : 'female'
    lines.push(
      gender === c.lateWithCorrin
        ? 'With your Corrin, joins My Castle at the start of Chapter 16.'
        : gender
          ? 'With your Corrin, there from Chapter 2.'
          : `From Chapter 2, or with a ${late} Corrin at the start of Chapter 16 (My Castle).`,
    )
    return lines
  }
  if (!j) return lines
  if (j.first !== undefined && j.first < 6) lines.push(`With you from ${chapter(j.first)} until the routes split.`)
  for (const r of routes) {
    const at = j[r]
    if (at === undefined) continue
    const how = TALKS[c.id]?.[r]
    lines.push(`${r}: ${at <= 5 ? `from ${chapter(at)}` : chapter(at)}${how ? `, by ${how}` : ''}.`)
    const gone = j.gone?.[r]
    if (gone !== undefined) lines.push(`Leaves your army for good after ${r} ${chapter(gone)}.`)
  }
  return lines
}
