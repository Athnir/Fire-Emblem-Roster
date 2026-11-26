import { ChapterBar } from '../components/ChapterBar'
import { useSpoilerStore } from '../state/spoilerStore'
import { walkOf, type Fe5Data } from './logic'
import { useFe5Store } from './store'

/** A route's option as its button names it: "West exit (16A)" -> "West exit", the church's "and Schroff joins" kept. */
const optionName = (label: string) => label.replace(/ \(\d+[AB](?:, (.+))?\)$/, (_m, rest: string | undefined) => (rest ? `, ${rest}` : ''))

/**
 * The spoiler block's bar for Thracia 776: Chapters 1 to 15, then the route by where Leif leaves Chapter 15 (asked there), then
 * that route's chapters and the rest. The route stays picked when you go back, as the Armory keeps it, and its select changes it;
 * going back before a pick of who joins (Olwen or Ilios, Ced or Saias) takes that pick back, so nothing hides a unit before the
 * chapter that asks.
 */
export function Fe5SpoilerBar({ data }: { data: Fe5Data }) {
  const picks = useFe5Store((s) => s.picks)
  const setPick = useFe5Store((s) => s.setPick)
  const saved = useSpoilerStore((s) => s.progress[data.gameId])
  const setProgress = useSpoilerStore((s) => s.setProgress)
  const { steps, split, routeChoice } = walkOf(data, picks)
  const at = Math.min(saved ?? 0, Math.max(0, steps.length - 1))
  const routePick = routeChoice ? picks[routeChoice.id] : undefined
  const joins = data.choices.filter((c) => c !== routeChoice)
  const onChange = (i: number) => {
    for (const c of joins) {
      const asked = steps.findIndex((ch) => ch.id === c.chapter)
      if (picks[c.id] !== undefined && asked >= 0 && i < asked) setPick(c.id, null)
    }
    setProgress(data.gameId, Math.max(0, i))
  }
  const firstOf = (route?: string) => data.chapters.find((c) => c.route === route)?.label
  return (
    <ChapterBar
      steps={steps}
      at={at}
      onChange={onChange}
      picked={routeChoice && routePick !== undefined ? routeChoice.options[routePick]?.label : undefined}
      routes={
        routeChoice && routePick !== undefined
          ? [
              {
                value: String(routePick),
                options: routeChoice.options.map((o, i) => ({ id: String(i), label: o.label })),
                // A new route drops the picks asked after it.
                onChange: (id) => {
                  setPick(routeChoice.id, Number(id))
                  for (const c of joins) setPick(c.id, null)
                },
              },
            ]
          : undefined
      }
      split={
        split && {
          choices: split.options.map((o, i) => ({ id: String(i), label: optionName(o.label), first: firstOf(o.route) })),
          onPick: (id) => {
            setPick(split.id, Number(id))
            setProgress(data.gameId, steps.length)
          },
        }
      }
    />
  )
}
