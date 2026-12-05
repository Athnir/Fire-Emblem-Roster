import { FE1_CHAPTERS, FE1_CLASSES, FE1_UNITS } from '../data/fe1/fe1Units'
import { GbaBulkViewer, type GbaData, GbaPlanner, GbaRoster } from '../gba/screens'
import type { GbaJoinChoice } from '../gba/types'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

// Chapter 16's two villages give Arran (7, 19) or Samson (10, 19): each gives nothing while the other is in your army (3:$9B51-$9BA9,
// the army check at 3:$8D6D). Picked in the Roster, as the story's other choices of who joins are; the other leaves every tab.
const ARRAN_OR_SAMSON: GbaJoinChoice = {
  id: 'ch16-villages',
  after: 'fe1-15',
  question: "Which of Chapter 16's two villages does Marth visit first?",
  options: [
    { id: 'arran', label: 'The village at (7, 19) (Arran joins)', joins: {}, leaves: ['fe1-39'] },
    { id: 'samson', label: 'The village at (10, 19) (Samson joins)', joins: {}, leaves: ['fe1-38'] },
  ],
}

export const FE1_DATA: GbaData = {
  gameId: 'fe1',
  chapters: FE1_CHAPTERS,
  units: FE1_UNITS,
  classes: FE1_CLASSES,
  // A weapon level and no Con; Res and Mov never grow (the level-up, 15:$D085).
  stats: ['hp', 'str', 'skl', 'wlv', 'spd', 'lck', 'def', 'res', 'mov'],
  growing: ['hp', 'str', 'skl', 'wlv', 'spd', 'lck', 'def'],
  statLabels: { str: 'Str' },
  // Promoting lifts each stat to the new class's base where lower and adds nothing (6:$980B).
  promotion: { difference: [], raise: ['hp', 'str', 'skl', 'wlv', 'spd', 'lck', 'def', 'mov'] },
  promotionText:
    "A promotion item works from Lv 10 for the class it's made for (Paladin's Honor, Hero Crest, Bishop's Ring, Orion's Bolt, Skydrake Whip) and starts again at Lv 1. Promoting adds nothing: HP, Str, Skl, the weapon level, Spd, Lck, Def and Mov are each lifted to the new class's base where lower (the game's code, 6:$980B).",
  growthScale: {
    factor: 250 / 256,
    full: 100,
    text: 'The game rolls a random byte / 25 against each growth in tenths, so a listed 90% is really 87.9%, and only 100% skips the roll and always grows (15:$D085, $D0EC); the averages use the real chance.',
  },
  // The Mercurius (Marth's own), as a tick box for the whole game (the user's call, 2026-11-29).
  growthTick: {
    key: 'mercurius',
    label: 'Mercurius: Marth levels up with it equipped, the whole game',
    units: ['fe1-1'],
    factor: 1.25,
    from: 'fe1-18',
    text: "With the Mercurius equipped (Marth's own; Est brings it in Chapter 18), each stat that grows rises by 2 instead of 1 one time in four (15:$D116: two bits of the frame counter both clear), so each growth counts 1.25 times. Ticked, every level-up of the plan counts it.",
  },
  choices: [ARRAN_OR_SAMSON],
  supports: [],
  supportLevels: [],
  affinities: [],
}

// The bulk upload matches portraits by unit name; there are no skill icons.
const UPLOAD_DATA = { gameId: 'fe1', units: FE1_UNITS, skills: {} } as unknown as TelliusData

const fe1: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE1_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE1_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE1_DATA} /> },
  ],
  spoiler: "Each tab follows the chapter you're on: units show once they join.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="Shadow Dragon & the Blade of Light" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe1
