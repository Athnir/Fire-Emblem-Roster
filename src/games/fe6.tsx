import { FE6_AFFINITIES, FE6_CHAPTERS, FE6_CLASSES, FE6_SUPPORT_LEVELS, FE6_SUPPORTS, FE6_UNITS } from '../data/fe6/fe6Units'
import { GbaBulkViewer, GbaPlanner, GbaRoster, GbaSupports, type GbaData } from '../gba/screens'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

export const FE6_DATA: GbaData = {
  gameId: 'fe6',
  chapters: FE6_CHAPTERS,
  units: FE6_UNITS,
  classes: FE6_CLASSES,
  supports: FE6_SUPPORTS,
  supportLevels: FE6_SUPPORT_LEVELS,
  affinities: FE6_AFFINITIES,
  // The gain (0x08022CB4, as each turn starts) counts a pair only side by side (one tile apart, neither carried) or one carrying the
  // other; the 3 tiles are the bonus's reach. Points stop at 60, 120 and 200 (0x085C6130, 0x08022B40) until the talk, which opens
  // there (0x08022BA4) and adds the last point to both (0x08022B8C). The chapter's count (state +0x16, zeroed at 0x0802902C, both
  // sides' gains) stops every gain once past 249, and the chapter's last turn adds none.
  supportGain: 'each turn the two end side by side, or one carries the other',
  supportStops: [60, 120, 200],
  supportNote:
    "The points stop at 60, 120 and 200 until the pair's support talk, which adds the last point; the turns count to each stop. The whole army gains about 125 points a chapter at most (the count stops past 249, both units of a pair counted), and the chapter's last turn adds none.",
  // The level-up (0x08025104) rolls each stat on its growth and, if none rises, tries up to twice more, keeping the first that rises.
  averagesText:
    "The numbers run a little low: a level-up that raises nothing is rolled again, up to twice more, keeping the first stat that rises, which these don't count. They're a rough guide to what to expect, not what a unit will have at a level: mostly a way to tell a lucky unit from an unlucky one.",
  hardText:
    "On Hard, a unit a chapter's event brings in as a foe gains the chapter's Hard levels of its class's growths before you recruit it (0x0800CCF0); its shown level stays the same. These are the averages.",
  // The two splits, as the spoiler block asks for them (the Armory's FE6_FORK): 10A or 10B after Chapter 9, and Ilia or Sacae after
  // 16x. Without the block, both ways' chapters and units show.
  branches: [
    {
      id: 'ch10',
      after: 'fe6-9',
      choices: [
        { id: 'a', label: '10A and 11A', chapters: ['fe6-10a', 'fe6-11a'], proceed: 'Proceed to Chapter 10A' },
        { id: 'b', label: '10B and 11B', chapters: ['fe6-10b', 'fe6-11b'], proceed: 'Proceed to Chapter 10B' },
      ],
    },
    {
      id: 'ch17',
      after: 'fe6-16x',
      choices: [
        { id: 'ilia', label: 'Ilia (17A to 20A)', chapters: ['fe6-17a', 'fe6-18a', 'fe6-19a', 'fe6-20a', 'fe6-20ax'], proceed: 'Proceed to Chapter 17A: Ilia' },
        { id: 'sacae', label: 'Sacae (17B to 20B)', chapters: ['fe6-17b', 'fe6-18b', 'fe6-19b', 'fe6-20b', 'fe6-20bx'], proceed: 'Proceed to Chapter 17B: Sacae' },
      ],
    },
  ],
}

// The bulk upload matches portraits by unit name; the GBA games have no skill icons.
const UPLOAD_DATA = { gameId: 'fe6', units: FE6_UNITS, skills: {} } as unknown as TelliusData

const fe6: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE6_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE6_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE6_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE6_DATA} /> },
  ],
  spoiler: "Each tab follows the chapter you're on: units show once they join, and the bar asks for 10A or 10B, then Ilia or Sacae, when you reach them.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="The Binding Blade" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe6
