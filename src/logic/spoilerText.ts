/**
 * What the spoiler block holds back in the Roster's notes (the user's call, 2026-11-26: "hold each back until its chapter, or word it
 * without the later name"): a sentence naming a chapter not reached yet, a unit not yet in the army, or a route not picked yet is
 * left out, the rest of the note kept. With the block off nothing is held back.
 */
export interface Unseen {
  /** The chapters not reached yet, by the game's labels ("Ch.18", "Ch.24x", "Part 3 Ch.7", "Final", "Act 4"). */
  chapters: string[]
  /** The units not in the army yet, by name. */
  names: string[]
  /** The routes not picked yet (before a split), by name. */
  routes?: string[]
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A chapter label as prose writes it: "Ch.18" as "Ch.18", "Ch. 18" or "Chapter 18"; a lettered one ("24x", "16A") alone too;
 * "Part 3 Ch.7" as "Part 3, Chapter 7"; anything else ("Endgame", "Final", "Act 4") as it stands. */
function chapterPattern(label: string): string {
  const m = label.match(/^(?:Part (\d+) )?Ch\. ?(\S+)$/)
  if (m) {
    const [, part, n] = m
    const ch = `(?:Ch\\. ?|Chapter )${escape(n)}`
    if (part) return `\\bPart ${part},? ${ch}\\b`
    return /[a-z]/i.test(n) ? `(?:\\b${ch}|\\b${escape(n)})\\b` : `\\b${ch}\\b(?![a-z])`
  }
  const final = label.match(/^Final(?: (\d+))?(?: pt (\d+))?$/)
  if (final) return '\\bFinal(?: Chapter)?\\b'
  return `\\b${escape(label)}\\b`
}

/** The test for a sentence: does it name anything unseen? */
export function unseenTest(unseen: Unseen | undefined): ((sentence: string) => boolean) | undefined {
  if (!unseen) return undefined
  const parts = [
    ...unseen.chapters.map(chapterPattern),
    ...unseen.names.filter((n) => n.length > 1).map((n) => `\\b${escape(n)}\\b`),
    ...(unseen.routes ?? []).map((r) => `\\b${escape(r)}\\b`),
  ]
  if (parts.length === 0) return undefined
  const re = new RegExp(parts.join('|'))
  return (s) => re.test(s)
}

/** The note with every sentence that names something unseen left out ('' when nothing is left). */
export function heldBack(text: string | undefined, names: ((sentence: string) => boolean) | undefined): string {
  if (!text) return ''
  if (!names) return text
  return text
    .split(/(?<=[.!?;])\s+(?=[A-Z("'])/)
    .filter((s) => !names(s))
    .join(' ')
}

/** What a game has that its spoiler view doesn't yet: the chapters and units not reached, from the full data and the view. */
export function unseenOf(
  all: { chapters: { id: string; label: string }[]; units: { id: string; name: string }[] },
  view: { chapters: { id: string }[]; units: { id: string; name: string }[] },
  routes?: string[],
): Unseen {
  const reached = new Set(view.chapters.map((c) => c.id))
  const army = new Set(view.units.map((u) => u.name))
  return {
    chapters: all.chapters.filter((c) => !reached.has(c.id)).map((c) => c.label),
    names: [...new Set(all.units.filter((u) => !army.has(u.name)).map((u) => u.name))],
    routes,
  }
}
