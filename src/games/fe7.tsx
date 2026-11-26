import { FE7_AFFINITIES, FE7_CHAPTERS, FE7_CLASSES, FE7_STORIES, FE7_SUPPORT_LEVELS, FE7_SUPPORTS, FE7_UNITS } from '../data/fe7/fe7Units'
import { GbaBulkViewer, GbaPlanner, GbaRoster, GbaSupports, type GbaData } from '../gba/screens'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

// One walk, as the Armory's (the user's call, 2026-11-26, fe7-stories): Lyn's story is the start every playthrough shares, then the
// bar asks for Eliwood's or Hector's. Lyn's units are her story's own records (no supports are built there).
const LYN = 'lyn'

export const FE7_DATA: GbaData = {
  gameId: 'fe7',
  stories: FE7_STORIES.filter((s) => s.id !== LYN),
  defaultStory: 'eliwood',
  chapters: FE7_CHAPTERS.map((c) => (c.story === LYN ? { ...c, story: undefined } : c)),
  units: FE7_UNITS.map((u) => (u.story === LYN ? { ...u, story: undefined, noSupports: true } : u)),
  classes: FE7_CLASSES,
  supports: FE7_SUPPORTS,
  supportLevels: FE7_SUPPORT_LEVELS,
  // The support code (0x08026900) adds a pair's points when the two are side by side, or one carries the other.
  supportGain: 'each turn the two are side by side (or one carries the other)',
  affinities: FE7_AFFINITIES,
}

// The bulk upload matches portraits by unit name (each name once: a unit can be in all three stories); the GBA games have no
// skill icons.
const UPLOAD_UNITS = FE7_UNITS.filter((u, i) => FE7_UNITS.findIndex((v) => v.name === u.name) === i)
const UPLOAD_DATA = { gameId: 'fe7', units: UPLOAD_UNITS, skills: {} } as unknown as TelliusData

const fe7: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE7_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE7_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE7_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE7_DATA} /> },
  ],
  spoiler: "Each tab follows the chapter you're on: Lyn's story, then the bar asks for Eliwood's or Hector's; units show once they join.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="The Blazing Blade" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe7
