/** A chapter of the story as the spoiler block walks it. */
export interface BarStep {
  id: string
  label: string
}

/** What the bar asks at a story's split (the Armory's words, the user's call, 2026-11-26). */
export const SPLIT_QUESTION = "The story splits here: pick the route you're playing to carry on."

/** A split waiting after the last chapter walked so far: the bar asks for it once you're there. */
export interface BarSplit {
  /** A pick of who joins says what it asks; a story's split asks SPLIT_QUESTION. */
  question?: string
  /** `first`: the choice's first chapter, for "Proceed to Chapter 6: Birthright"; `proceed` says it another way. */
  choices: { id: string; label: string; first?: string; proceed?: string }[]
  onPick: (id: string) => void
}

/** A split already passed: its route, changed here without walking back (as the Armory's "Route:" selects). */
export interface BarRoute {
  value: string
  options: { id: string; label: string }[]
  onChange: (id: string) => void
}

/**
 * A chapter as the bar names it: in full, as the Armory's bar does ("Chapter 5", "Part 1, Chapter 5", "Final Chapter"), where the
 * lists say "Ch.5" (the user's call, 2026-11-26).
 */
export function barName(label: string): string {
  return label
    .replace(/^Part (\d+) (?=\S)/, 'Part $1, ')
    .replace(/\bCh\. ?(?=\S)/g, 'Chapter ')
    .replace(/^Final$/, 'Final Chapter')
    .replace(/^Final \d+$/, 'Final Chapter')
    .replace(/^Final \d+ pt (\d+)$/, 'Final Chapter (part $1)')
}

const button = 'rounded border px-3 py-1 text-sm disabled:cursor-default disabled:opacity-40'
const proceedClass = `${button} border-emerald-600 bg-emerald-900/60 text-emerald-100 hover:bg-emerald-800/60`
const selectClass = 'rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200'

/**
 * The spoiler block's bar for one game (as the Armory's): the chapter you're on, back and on, a jump, at a split the routes to go
 * on with, and a select for each route picked, so a route can be changed without walking back. `steps` is the story walked so far:
 * up to a split not picked yet, or to the end of the routes picked.
 */
export function ChapterBar({
  steps,
  at,
  onChange,
  split,
  picked,
  routes,
}: {
  steps: BarStep[]
  at: number
  onChange: (index: number) => void
  split?: BarSplit
  /** The routes picked so far, shown after the chapter. */
  picked?: string
  /** The splits passed, each its own select. */
  routes?: BarRoute[]
}) {
  const here = steps[at]
  const next = steps[at + 1]
  const choosing = !!split && !next
  return (
    <section aria-label="Spoiler block" className="space-y-2 rounded border border-emerald-900 bg-emerald-950/30 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-neutral-200">
          <span className="text-neutral-400">Opened up to </span>
          <strong className="text-neutral-100">{here ? barName(here.label) : 'the start'}</strong>
          {picked && <span className="text-neutral-500"> · {picked}</span>}
        </p>
        <button
          type="button"
          onClick={() => onChange(at - 1)}
          disabled={at <= 0}
          className={`${button} border-neutral-700 text-neutral-300 hover:bg-neutral-800`}
        >
          ‹ Back
        </button>
        {choosing ? (
          split.choices.map((c) => (
            <button key={c.id} type="button" onClick={() => split.onPick(c.id)} className={proceedClass}>
              {c.proceed ?? (c.first ? `Proceed to ${barName(c.first)}: ${c.label}` : `Proceed: ${c.label}`)} ›
            </button>
          ))
        ) : (
          <button type="button" onClick={() => onChange(at + 1)} disabled={!next} className={proceedClass}>
            {next ? `Proceed to ${barName(next.label)} ›` : 'End of the story'}
          </button>
        )}
        <select value={at} onChange={(e) => onChange(Number(e.target.value))} aria-label="Jump to a chapter" className={selectClass}>
          {steps.map((s, i) => (
            <option key={`${s.id}-${i}`} value={i}>
              {i === at ? `Jump to… (now ${barName(s.label)})` : barName(s.label)}
            </option>
          ))}
        </select>
        {routes?.map((r, i) => (
          // One select per split passed; changing an earlier one drops the choices after it (each game's onChange).
          <select
            key={i}
            value={r.value}
            onChange={(e) => r.onChange(e.target.value)}
            aria-label={i === 0 ? 'Route' : `Route at split ${i + 1}`}
            className={selectClass}
          >
            {r.options.map((o) => (
              <option key={o.id} value={o.id}>
                Route: {o.label}
              </option>
            ))}
          </select>
        ))}
      </div>
      {choosing && <p className="text-neutral-400">{split.question ?? SPLIT_QUESTION}</p>}
    </section>
  )
}
