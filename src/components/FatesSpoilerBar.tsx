import { useEffect } from 'react'
import { FATES_ROUTE_KEY, FATES_SPLIT, fatesSteps, useFatesSpoiler } from '../logic/fatesSpoiler'
import { usePlannerStore } from '../state/plannerStore'
import { useSpoilerStore } from '../state/spoilerStore'
import { ChapterBar } from './ChapterBar'

const ROUTES = ['Birthright', 'Conquest', 'Revelation'] as const

/** The spoiler block's bar for Fates: the Prologue and Chapters 1-5, then the route asked at the split (it becomes the route the
 * tabs show), then that route's chapters to the Endgame. The route stays picked when you go back before the split, as the Armory
 * keeps it, and its select changes it; under the block it's the only way to change the tabs' route (the user's call, 2026-11-26). */
export function FatesSpoilerBar() {
  const { chapter, route, picked } = useFatesSpoiler()
  const setProgress = useSpoilerStore((s) => s.setProgress)
  const setBranch = useSpoilerStore((s) => s.setBranch)
  const activeRoute = usePlannerStore((s) => s.activeRoute)
  const setActiveRoute = usePlannerStore((s) => s.setActiveRoute)
  const steps = fatesSteps(!!picked)
  // The tabs follow the bar: past the split, the planner's route is the one picked here.
  useEffect(() => {
    if (route && activeRoute !== route) setActiveRoute(route)
  }, [route, activeRoute, setActiveRoute])
  const pick = (r: (typeof ROUTES)[number]) => {
    setBranch(FATES_ROUTE_KEY, r)
    setActiveRoute(r)
  }
  return (
    <ChapterBar
      steps={steps}
      at={Math.min(chapter, steps.length - 1)}
      onChange={(i) => setProgress('fates', Math.max(0, i))}
      picked={picked}
      routes={picked ? [{ value: picked, options: ROUTES.map((r) => ({ id: r, label: r })), onChange: (r) => pick(r as (typeof ROUTES)[number]) }] : undefined}
      split={
        picked
          ? undefined
          : {
              choices: ROUTES.map((r) => ({ id: r, label: r, first: `Ch.${FATES_SPLIT}` })),
              onPick: (r) => {
                pick(r as (typeof ROUTES)[number])
                setProgress('fates', FATES_SPLIT)
              },
            }
      }
    />
  )
}
