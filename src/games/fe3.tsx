import { FE3_CHAPTERS, FE3_CLASSES, FE3_HELD_GROWTHS, FE3_STORIES, FE3_SUPPORT_BONUSES, FE3_UNITS } from '../data/fe3/fe3Units'
import { GbaBulkViewer, GbaPlanner, GbaRoster, GbaSupports, type GbaData } from '../gba/screens'
import type { GbaJoinChoice } from '../gba/types'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

// Book 1's Chapter 13: each village's script walls off the other ($8C:84B0, $8C:84C8), so only one of Arran and Samson joins. Picked in
// the Roster, as the story's other choices of who joins are; the other leaves every tab.
const ARRAN_OR_SAMSON: GbaJoinChoice = {
  id: 'b1-ch13-villages',
  after: 'fe3-1-12',
  question: "Which of Book 1's Chapter 13 villages does Marth visit?",
  options: [
    { id: 'arran', label: "Arran's village", joins: {}, leaves: ['fe3-1-38'] },
    { id: 'samson', label: "Samson's village", joins: {}, leaves: ['fe3-1-37'] },
  ],
}

export const FE3_DATA: GbaData = {
  gameId: 'fe3',
  stories: FE3_STORIES,
  chapters: FE3_CHAPTERS,
  units: FE3_UNITS,
  classes: FE3_CLASSES,
  // A weapon level and no Con; Mov doesn't grow (the level-up code, $83:BAF5).
  stats: ['hp', 'str', 'skl', 'spd', 'lck', 'wlv', 'def', 'res', 'mov'],
  growing: ['hp', 'str', 'skl', 'spd', 'lck', 'wlv', 'def', 'res'],
  statLabels: { str: 'Str' },
  // Promoting swaps the classes' Str, Skl, Spd, Mov, Def and Res, and lifts HP and the weapon level to the new class's ($83:FD2B).
  promotion: { difference: ['str', 'skl', 'spd', 'mov', 'def', 'res'], raise: ['hp', 'wlv'] },
  supports: [],
  supportLevels: [],
  affinities: [],
  supportBonuses: FE3_SUPPORT_BONUSES,
  choices: [ARRAN_OR_SAMSON],
  // The Starsphere and the star shards, picked for the whole plan (the user's call, 2026-11-29: every row, Capricorn's too).
  heldGrowths: {
    items: FE3_HELD_GROWTHS,
    max: 4,
    text:
      "Anything in a unit's four item slots counts at each level-up (the game's code): the Starsphere adds 30 to every growth, each star shard its own row, and they add up. A growth so raised past 100 gives 1 point and rolls the rest, and one below 0 counts as 0. Capricorn's row is shown, but it adds nothing in the game: a bug in the code skips it.",
  },
  supportBonusText:
    "Fixed supports, no points to build: with the giver within 3 steps, the receiver gets the bonus to hit, avoid, crit and crit avoid (the support code, $83:B9E1). A unit carrying the Geosphere gives everyone of its side in reach +10.",
}

// The bulk upload matches portraits by unit name (each name once: most units are in both books); there are no skill icons.
const UPLOAD_UNITS = FE3_UNITS.filter((u, i) => FE3_UNITS.findIndex((v) => v.name === u.name) === i)
const UPLOAD_DATA = { gameId: 'fe3', units: UPLOAD_UNITS, skills: {} } as unknown as TelliusData

const fe3: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE3_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE3_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE3_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE3_DATA} /> },
  ],
  spoiler: "Each tab follows the chapter you're on in the Book picked (each keeping its own place): units show once they join.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="Mystery of the Emblem" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe3
