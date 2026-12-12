import { Fe13BulkViewer } from '../awakening/bulk'
import { ChapterBar } from '../components/ChapterBar'
import { Fe13MarriagePlanner, Fe13Planner, Fe13RobinPanel, Fe13Roster, Fe13Supports } from '../awakening/screens'
import { Fe13SkillPlanner } from '../awakening/skills'
import type { Fe13Data, Fe13Difficulty } from '../awakening/logic'
import { FE13_ASSETS, FE13_AVATAR_HAIR, FE13_CHAPTERS, FE13_CLASSES, FE13_FAMILY_SUPPORT, FE13_MAIDEN, FE13_SKILLS, FE13_UNITS, FE13_WEAPON_BONUS } from '../data/fe13/fe13Units'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import { useMemo } from 'react'
import { useAvatarGender, withoutUnits } from '../state/avatarStore'
import { useSpoilerStore } from '../state/spoilerStore'
import { DlcBox } from '../components/DlcBox'
import { useFe13Store } from '../awakening/store'
import { FE13_PROGRESS, fe13FromOld, fe13Reached, fe13Story, isFe13Side } from '../awakening/spoiler'
import type { GameParts } from './index'

export const FE13_DATA: Fe13Data = { chapters: FE13_CHAPTERS, units: FE13_UNITS, classes: FE13_CLASSES, assets: FE13_ASSETS, maiden: FE13_MAIDEN, skills: FE13_SKILLS, weaponBonus: FE13_WEAPON_BONUS, avatarHair: FE13_AVATAR_HAIR, familySupport: FE13_FAMILY_SUPPORT }

/** Where the bar stands, a story step (no paralogues: the user's call, 2026-11-26); a save from before is moved to the story chapter it
 * was on or before. */
function useFe13Progress(): number {
  const at = useSpoilerStore((s) => s.progress[FE13_PROGRESS])
  const old = useSpoilerStore((s) => s.progress.fe13)
  return at ?? (old === undefined ? 0 : fe13FromOld(FE13_CHAPTERS, old))
}

/** The spoiler block's bar: the Prologue, the chapters and the Endgame, as the Armory's; each paralogue and DLC episode counts from the
 * chapter after the one that opens it. */
function Fe13SpoilerBar() {
  const at = useFe13Progress()
  const setProgress = useSpoilerStore((s) => s.setProgress)
  const steps = fe13Story(FE13_CHAPTERS)
  return <ChapterBar steps={steps} at={Math.min(at, steps.length - 1)} onChange={(i) => setProgress(FE13_PROGRESS, Math.max(0, i))} />
}

/** The data as the spoiler block opens it: the chapters and paralogues reached and the units they've brought (a child with their
 * paralogue). */
function useFe13Data(): Fe13Data {
  const block = useSpoilerStore((s) => s.block)
  const at = useFe13Progress()
  const reached = useMemo(() => (block ? fe13Reached(FE13_CHAPTERS, at) : undefined), [block, at])
  // With Robin's gender set (Settings), the other Robin and their Morgan leave every tab (the user's call, 2026-11-26), and the DLC's
  // recruits until its switch is ticked (the user's call, 2026-11-26: any paid DLC off by default).
  const gender = useAvatarGender('fe13')
  const showDlc = useFe13Store((s) => s.showDlc ?? false)
  const base = useMemo(() => {
    const other = gender === 'M' ? 'fe13-avatar-f' : gender === 'F' ? 'fe13-avatar-m' : undefined
    const hidden = [
      ...(other ? [other, ...FE13_UNITS.filter((u) => u.parent === other).map((u) => u.id)] : []),
      ...(showDlc ? [] : FE13_UNITS.filter((u) => isFe13Side(u.joinChapter) && u.joinChapter.startsWith('fe13-e')).map((u) => u.id)),
    ]
    return hidden.length ? withoutUnits(FE13_DATA, hidden) : FE13_DATA
  }, [gender, showDlc])
  if (!reached) return base
  return {
    ...base,
    allChapters: base.chapters,
    allUnits: base.units,
    chapters: base.chapters.filter((c) => reached.has(c.id)),
    units: base.units.filter((u) => !u.joinChapter || reached.has(u.joinChapter)),
  }
}

/** The tick box above the tabs: whether the DLC's recruits show at all. */
function Fe13DlcBox() {
  const show = useFe13Store((s) => s.showDlc ?? false)
  const setShow = useFe13Store((s) => s.setShowDlc)
  return (
    <DlcBox checked={show} onChange={setShow}>
      Show the DLC: the Outrealm Gate's recruits (Marth, Roy, Micaiah and the rest), its Dread Fighter and Bride classes, and its skill
      scrolls (Limit Breaker among them)
    </DlcBox>
  )
}

/** The difficulty the recruits join on: on Hard and Lunatic, 17 of them (Gregor to Priam) join with extra levels' growth. */
function Fe13DifficultyBox() {
  const difficulty = useFe13Store((s) => s.difficulty ?? 'normal')
  const setDifficulty = useFe13Store((s) => s.setDifficulty)
  return (
    <div className="border-b border-neutral-800 bg-neutral-900/90 px-6 py-2">
      <label className="flex flex-wrap items-center gap-2 text-sm text-neutral-300">
        Difficulty
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Fe13Difficulty)}
          className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200"
        >
          <option value="normal">Normal</option>
          <option value="hard">Hard</option>
          <option value="lunatic">Lunatic / Lunatic+</option>
        </select>
        <span className="text-xs text-neutral-500">
          On Hard and Lunatic, 17 recruits join with extra levels' growth on their stats (the person data's +60 and +61, given as the unit is
          made: 0x2dd940).
        </span>
      </label>
    </div>
  )
}

// The bulk upload matches portraits by unit name, and skill icons (in a "skills" folder) by skill name.
/** The layers scripts/fe13_portraits.py writes: each child whose hair the game tints (all but Lucina), and the Avatar's builds. */
const FE13_LAYERS = [
  ...FE13_UNITS.filter((u) => u.parent && u.name !== 'Lucina').flatMap((u) => {
    const name = u.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    return [`children/${name}/base.png`, `children/${name}/raw.png`]
  }),
  ...['m', 'f'].flatMap((g) => [1, 2, 3].flatMap((n) => ['base', 'hair1', 'hair2', 'hair3', 'hair4', 'hair5'].map((l) => `avatar/${g}_${n}/${l}.png`))),
]
// Robin's portraits stay matched as avatar_m.png and avatar_f.png, the names they had (the art pack and what's already uploaded).
const UPLOAD_UNITS = FE13_UNITS.map((u) => (u.id === 'fe13-avatar-m' ? { ...u, name: 'Avatar (M)' } : u.id === 'fe13-avatar-f' ? { ...u, name: 'Avatar (F)' } : u))
const UPLOAD_DATA = { gameId: 'fe13', units: UPLOAD_UNITS, skills: FE13_SKILLS } as unknown as TelliusData

const fe13: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <Fe13Roster data={useFe13Data()} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <Fe13Planner data={useFe13Data()} /> },
    { id: 'supports', label: 'Supports', component: () => <Fe13Supports data={useFe13Data()} /> },
    { id: 'pairings', label: 'Marriage Planner', component: () => <Fe13MarriagePlanner data={useFe13Data()} all={FE13_DATA} /> },
    { id: 'skills', label: 'Skill Planner', component: () => <Fe13SkillPlanner data={useFe13Data()} /> },
    // As Fates: the Parent Checker sits in the Bulk Viewer, next to the Team Viewer.
    { id: 'viewer', label: 'Bulk Viewer', component: () => <Fe13BulkViewer data={useFe13Data()} /> },
  ],
  banner: () => (
    <>
      <Fe13DlcBox />
      <Fe13DifficultyBox />
      <Fe13RobinPanel />
    </>
  ),
  spoiler:
    "Every tab follows the chapter you're on: units show once they join. The bar has the story chapters alone: a paralogue or DLC episode counts from the chapter after the one whose clearing opens it, so a child shows with their paralogue from there.",
  spoilerBar: () => <Fe13SpoilerBar />,
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="Awakening" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA, FE13_LAYERS),
}

export default fe13
