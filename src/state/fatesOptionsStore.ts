import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Fates' tick boxes above the tabs (the user's calls on the second audit, 2026-12-13): the paid DLC (Anna, the DLC's and amiibo's
 * classes and their skills, the DLC's skill scrolls), off until ticked as every game's paid DLC is; and the units outside the usual
 * roster (the amiibo heroes, the bosses the Prison can hold), hidden until ticked. */
interface FatesOptionsState {
  showDlc: boolean
  setShowDlc: (on: boolean) => void
  showExtraUnits: boolean
  setShowExtraUnits: (on: boolean) => void
}

export const useFatesOptionsStore = create<FatesOptionsState>()(
  persist(
    (set) => ({
      showDlc: false,
      setShowDlc: (on) => set({ showDlc: on }),
      showExtraUnits: false,
      setShowExtraUnits: (on) => set({ showExtraUnits: on }),
    }),
    { name: 'fates-options' },
  ),
)
