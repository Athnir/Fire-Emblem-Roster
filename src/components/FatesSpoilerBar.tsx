import { useEffect } from 'react'
import { FATES_ROUTE_KEY, FATES_SPLIT, fatesSteps, useFatesSpoiler } from '../logic/fatesSpoiler'
import { usePlannerStore } from '../state/plannerStore'
import { useSpoilerStore } from '../state/spoilerStore'
import { ChapterBar } from './ChapterBar'

const ROUTES = ['Birthright', 'Conquest', 'Revelation'] as const

/** The spoiler block's bar for Fates: Chapters 1-5, then the route asked at the split (it becomes the route the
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
  // A save from before the bar kept its route has it only in the planner: keep it here too, so going back before the split keeps it.
  const branch = useSpoilerStore((s) => s.branches[FATES_ROUTE_KEY])
  useEffect(() => {
    if (picked && !branch) setBranch(FATES_ROUTE_KEY, picked)
  }, [picked, branch, setBranch])
  const pick = (r: (typeof ROUTES)[number]) => {
    setBranch(FATES_ROUTE_KEY, r)
    setActiveRoute(r)
  }
  return (
    <ChapterBar
      steps={steps}
      at={Math.min(chapter - 1, steps.length - 1)}
      onChange={(i) => setProgress('fates', Math.max(1, i + 1))}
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
