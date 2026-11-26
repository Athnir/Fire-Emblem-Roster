import type { Route } from '../data/types'
import { usePlannerStore } from '../state/plannerStore'
import { useSpoilerStore } from '../state/spoilerStore'

const ROUTES: { value: Route; label: string }[] = [
  { value: 'Birthright', label: 'Birthright' },
  { value: 'Conquest', label: 'Conquest' },
  { value: 'Revelation', label: 'Revelation' },
]

/** The route the Fates tabs show. Under the spoiler block the route follows the chapter bar (the user's call, 2026-11-26), so the
 * pills give way to it. */
export function RouteFilter() {
  const activeRoute = usePlannerStore((state) => state.activeRoute)
  const setActiveRoute = usePlannerStore((state) => state.setActiveRoute)
  const block = useSpoilerStore((state) => state.block)
  if (block) return null

  return (
    <div className="flex flex-wrap gap-2">
      {ROUTES.map((route) => (
        <button
          key={route.value}
          type="button"
          onClick={() => setActiveRoute(route.value)}
          className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
            activeRoute === route.value
              ? 'bg-violet-600 text-white'
              : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
          }`}
        >
          {route.label}
        </button>
      ))}
    </div>
  )
}
