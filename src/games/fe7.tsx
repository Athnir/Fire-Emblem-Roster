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
  // Points stop at 80, 160 and 240 until the pair's conversation, which is offered at the stop and adds the last point (the caps
  // table 0x08B94184, the gain routine 0x080266E4, 0x08026744); one conversation a pair a chapter (0x08026BF0).
  supportStops: [80, 160, 240],
  supportNote:
    "The points stop at 80, 160 and 240 until the pair's conversation, which adds the last point; the turns count to each stop. A pair can hold one conversation a chapter. Louise and Pent start at 241, an A support from the start.",
  hardLabel: 'Hector Hard',
  hardText:
    "On Hector Hard, a recruit the chapter loads as a foe gains 5 levels of its class's growths (HP to Res, never Lck) before you recruit it (0x0800A6BC); its shown level stays the same. These are the averages; the game rolls them.",
  heldGrowths: {
    items: [
      {
        id: 'afas-drops',
        name: "Afa's Drops",
        growths: { hp: 5, str: 5, skl: 5, spd: 5, def: 5, res: 5, lck: 5 },
        from: { eliwood: 'fe7-e-22x', hector: 'fe7-h-23x' },
      },
    ],
    max: 1,
    label: "Used (one copy in the game):",
    text:
      "Afa's Drops adds 5 to every growth, HP to Lck, for each level-up after it's used (0x0802CD40, 0x080296A4); the planner counts it for the whole plan. The game has one, given at the end of Eliwood's Chapter 22 / Hector's 23 with your tactician in the game (Fire Emblem Wiki), so only one unit can have it.",
  },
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
