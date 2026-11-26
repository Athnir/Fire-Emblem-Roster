import type { RefObject } from 'react'
import { BulkAssetUpload } from '../components/BulkAssetUpload'
import { BulkViewer } from '../components/BulkViewer'
import { CorrinBuildPanel } from '../components/CorrinBuildPanel'
import { ExportImageButton } from '../components/ExportImageButton'
import { FatesSpoilerBar } from '../components/FatesSpoilerBar'
import { MarriagePlanner } from '../components/MarriagePlanner'
import { RosterBrowser } from '../components/RosterBrowser'
import { useBackdropRoute } from '../components/Backdrop'
import { SkillPlanner } from '../components/SkillPlanner'
import { UnitPlanner } from '../components/UnitPlanner'
import { FATES_ART } from '../logic/bulkAssetImport'
import { useFatesListRoute } from '../logic/fatesSpoiler'
import { usePlannerStore } from '../state/plannerStore'
import type { GameParts } from './index'

/** The backdrop follows the route the tabs show (every route's before the split, under the spoiler block). */
function FatesBackground() {
  useBackdropRoute('fates', useFatesListRoute())
  return null
}

/** Fates' screenshots are named for the active saved plan and the route. */
function FatesExportButton({ targetRef, tabLabel }: { targetRef: RefObject<HTMLElement | null>; tabLabel: string }) {
  const activeRoute = usePlannerStore((state) => state.activeRoute)
  const activePlanId = usePlannerStore((state) => state.activePlanId)
  const plans = usePlannerStore((state) => state.plans)
  const planName = activePlanId ? (plans.find((p) => p.id === activePlanId)?.name ?? '') : ''
  return (
    <ExportImageButton
      targetRef={targetRef}
      tabLabel={tabLabel}
      group={planName}
      context={activeRoute === 'all' ? 'All Routes' : activeRoute}
    />
  )
}

const fates: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: RosterBrowser },
    { id: 'unit', label: 'Unit Planner', component: UnitPlanner },
    { id: 'planner', label: 'Marriage Planner', component: MarriagePlanner },
    { id: 'skills', label: 'Skill Planner', component: SkillPlanner },
    { id: 'viewer', label: 'Bulk Viewer', component: BulkViewer },
  ],
  banner: CorrinBuildPanel,
  spoiler:
    "Every tab follows the chapter you're on: units show once they join (the children with their paralogues), the route is asked as Chapter 5 ends, and from then on the bar's route is the one every tab shows.",
  spoilerBar: FatesSpoilerBar,
  background: FatesBackground,
  bulkUpload: BulkAssetUpload,
  art: FATES_ART,
  exportButton: FatesExportButton,
}

export default fates
