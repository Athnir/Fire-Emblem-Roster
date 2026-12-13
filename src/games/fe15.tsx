import { FE15_CHAPTERS, FE15_CLASSES, FE15_FATIGUE, FE15_SPELL_BOOK, FE15_SPELL_STATS, FE15_STORIES, FE15_SUPPORTS, FE15_UNITS } from '../data/fe15/fe15Units'
import { GbaBulkViewer, GbaPlanner, GbaRoster, GbaSupports, type GbaData } from '../gba/screens'
import { GbaSpells } from '../gba/spells'
import type { GbaJoinChoice, GbaUnit } from '../gba/types'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

// Who joins in Grieth's Citadel's War Room: Celica's army fights one of the two deserts' battles, its boss falls, and the other army
// withdraws to the citadel, whose leader then joins by a talk (each boss's fall sets G_ギースの砦内部3_ソニアかディーン: Scripts/
// 砂漠の北.cmb and 砂漠の南.cmb). Picked in the Roster, as the story's other choices of who joins are; the other leader leaves every tab.
const DESERT: GbaJoinChoice = {
  id: 'desert',
  after: 'fe15-celica-2',
  question: "Which desert does Celica's army cross on its way to Grieth's Citadel?",
  options: [
    { id: 'north', label: 'The Northern Desert (Sonya joins)', joins: {}, leaves: ['fe15-deen'] },
    { id: 'south', label: 'The Southern Desert (Deen joins)', joins: {}, leaves: ['fe15-sonya'] },
  ],
}

// A unit's fatigue and food (Person.bin's 疲労耐性 and 好物): a fatigued unit's max HP falls in proportion to its fatigue, to its
// tolerance's share at fatigue equal to its max HP (0x1582e0, the limit 0x44f6f4: params.bin's 疲労最大率 1.0); a provision recovers
// fatigue times 0.5, 1, 1.5 or 3 by how much the eater likes it (0x44d9dc: params.bin's 疲労回復率).
function FatigueCard({ unit }: { unit: GbaUnit }) {
  const f = FE15_FATIGUE[unit.id]
  if (!f) return null
  const pct = Math.round(f.tolerance * 100)
  const line = (label: string, kinds: string[]) =>
    kinds.length > 0 && (
      <div>
        <span className="text-neutral-500">{label}: </span>
        {kinds.join('; ')}
      </div>
    )
  return (
    <div className="space-y-1 text-sm text-neutral-300">
      <div>
        <span className="text-neutral-500">Fatigue tolerance: </span>
        {pct}%{' '}
        <span className="text-neutral-500">
          (as fatigue builds their max HP falls in proportion, to {pct}% of it once their fatigue equals their max HP)
        </span>
      </div>
      {line('Loves', f.loves)}
      {line('Likes', f.likes)}
      {line('Dislikes', f.dislikes)}
      <div className="text-xs text-neutral-500">
        A provision recovers its fatigue 3 times over for a food they love, 1.5 times for one they like and half for one they dislike.
      </div>
    </div>
  )
}

export const FE15_DATA: GbaData = {
  gameId: 'fe15',
  stories: FE15_STORIES,
  chapters: FE15_CHAPTERS,
  units: FE15_UNITS,
  classes: FE15_CLASSES,
  // HP, Atk, Skl, Spd, Lck, Def, Res and Mov; Mov doesn't grow.
  stats: ['hp', 'str', 'skl', 'spd', 'lck', 'def', 'res', 'mov'],
  growing: ['hp', 'str', 'skl', 'spd', 'lck', 'def', 'res'],
  statLabels: { str: 'Atk' },
  // The class change (0x353d90): Lv 1 and no EXP, HP to Def lifted to the new class's bases where lower, max HP +1 when none is
  // (0x353ed8); Res untouched, but a class's Res in its bases is what it adds (the Dread Fighter's Resistance +5, 0x44f7bc); Mov the
  // class's.
  promotion: { difference: ['mov', 'res'], raise: ['hp', 'str', 'skl', 'spd', 'lck', 'def'], noneRaised: { hp: 1 } },
  promotionText:
    "A class change at a Mila statue needs the level shown and starts again at Lv 1 with no EXP: HP, Atk, Skl, Spd, Lck and Def are each lifted to the new class's bases where lower, and max HP rises by 1 when none is (0x353d90). Res isn't touched (a Dread Fighter adds 5 while one: its Resistance +5, 0x44f7bc) and Mov becomes the new class's. Each class adds its own growth modifiers to the unit's (Job.bin, 0x356b48).",
  // The level-up (0x356c78-0x356d98) rolls the seven stats again, up to four tries in all, while none grows: the user's call is to
  // keep the plain averages and say so.
  averagesText:
    "These run low: a level-up where nothing grows is rolled again, up to four tries in all (0x356c78), which they don't count, so a unit's real averages are likely higher than shown.",
  supports: [],
  supportLevels: [],
  affinities: [],
  choices: [DESERT],
  rankedSupports: FE15_SUPPORTS,
  rankedSupportText:
    "From the game's support table: what each gets while the other, in its own army, stands 1 to 3 tiles (counted in steps) from the tile it fights from, attacking or defending (the program, 0x3111b0). Some pairs have a bonus from the start; the rest earn points fighting together and raise their rank by talking, once they have the points and have reached the act shown. Only the pair's current rank counts: each rank's row is the whole bonus at that rank, so ranks don't stack. Several partners in reach add up, with no cap; the forecast shows the four that give the most.",
  spellBook: FE15_SPELL_BOOK,
  spellStats: FE15_SPELL_STATS,
  rosterExtra: (unit) => <FatigueCard unit={unit} />,
  spellBookText:
    "A unit's spells come from one of their two lists: the black magic one in a Mage, Sage, Priestess or Princess, the white magic one in a Cleric or Saint (Job.bin's 魔法成長); the game works them out from the class each time (0x1a9d0c). A spell at a level comes once the unit's level plus the levels they carry reaches it. Only leaving a class with a spell list of the first tier carries (a Mage, a Cleric or Celica's Priestess: 0x353da4): the level it was left at, less 1, the highest kept, up to 20 (0x353e8c, 0x450ec8). So a Villager made a Mage carries nothing (a Lv 9 spell comes at Mage Lv 9), and a Mage made a Sage at Lv 12 gets a Lv 18 one at Sage Lv 7. A promoted class's own spells (Sage Lv 5) count its level alone and need that class. Range by Atk: the Atk stat, halved or quartered as shown.",
}

// The bulk upload matches portraits by unit name; there are no skill icons here.
const UPLOAD_DATA = { gameId: 'fe15', units: FE15_UNITS, skills: {} } as unknown as TelliusData

const fe15: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE15_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE15_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE15_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE15_DATA} /> },
    { id: 'spells', label: 'Spells', component: () => <GbaSpells data={FE15_DATA} /> },
  ],
  spoiler: "Each tab follows the act you're on with the army picked (Alm's or Celica's, each keeping its own place): units show once they join.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="Shadows of Valentia" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe15
