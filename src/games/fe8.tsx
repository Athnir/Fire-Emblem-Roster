import { FE8_AFFINITIES, FE8_CHAPTERS, FE8_CLASSES, FE8_STORIES, FE8_SUPPORT_LEVELS, FE8_SUPPORTS, FE8_UNITS } from '../data/fe8/fe8Units'
import { GbaBulkViewer, GbaPlanner, GbaRoster, GbaSupports, type GbaData } from '../gba/screens'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

export const FE8_DATA: GbaData = {
  gameId: 'fe8',
  stories: FE8_STORIES,
  chapters: FE8_CHAPTERS,
  units: FE8_UNITS,
  classes: FE8_CLASSES,
  supports: FE8_SUPPORTS,
  supportLevels: FE8_SUPPORT_LEVELS,
  // The support code (0x08028490) adds a pair's points when the two are side by side, or one carries the other.
  supportGain: 'each turn the two are side by side (or one carries the other)',
  affinities: FE8_AFFINITIES,
  // Points stop at 80, 160 and 240 until the pair's conversation, which is offered at the stop and adds the last point (the caps
  // table 0x0859B9A8, the gain routine 0x08028290, 0x08028310, 0x080282DC); one conversation a pair a chapter (0x0802878C).
  supportStops: [80, 160, 240],
  supportNote:
    "The points stop at 80, 160 and 240 until the pair's conversation, which adds the last point; the turns count to each stop. A pair can hold one conversation a chapter.",
  heldGrowths: {
    items: [
      {
        id: 'metis-tome',
        name: "Metis's Tome",
        growths: { hp: 5, str: 5, skl: 5, spd: 5, def: 5, res: 5, lck: 5 },
        from: { eirika: 'fe8-ei-15', ephraim: 'fe8-ep-15' },
      },
    ],
    max: 1,
    label: 'Used (one copy in the game):',
    text:
      "Metis's Tome adds 5 to every growth, HP to Lck, for each level-up after it's used (0x0802F820, 0x0802BA8A); the planner counts it for the whole plan. The game has one, hidden in Chapter 15 on either route, so only one unit can have it.",
  },
}

// The bulk upload matches portraits by unit name (each name once: a unit can be on both routes); the GBA games have no skill icons.
const UPLOAD_UNITS = FE8_UNITS.filter((u, i) => FE8_UNITS.findIndex((v) => v.name === u.name) === i)
const UPLOAD_DATA = { gameId: 'fe8', units: UPLOAD_UNITS, skills: {} } as unknown as TelliusData

const fe8: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE8_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE8_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE8_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE8_DATA} /> },
  ],
  spoiler: "Each tab follows the chapter you're on: units show once they join, and the bar asks for Eirika's or Ephraim's route when you reach the split after Chapter 8.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="The Sacred Stones" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe8
