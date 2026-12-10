import { useState } from 'react'
import {
  FE11_CHAPTERS,
  FE11_CLASS_LIMITS,
  FE11_CLASSES,
  FE11_GAIDEN,
  FE11_RECLASS_SWAP,
  FE11_SUPPORT_BONUS,
  FE11_SUPPORTS,
  FE11_UNITS,
} from '../data/fe11/fe11Units'
import { GbaBulkViewer, type GbaData, GbaPlanner, GbaRoster, GbaSupports, useStory } from '../gba/screens'
import { useSpoilerStore } from '../state/spoilerStore'
import { telliusArt } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import type { GameParts } from './index'

// The gaiden chapters: what opens each, read from the end of the chapter before (as New Mystery's).
const chapters = FE11_CHAPTERS.map((c) => (FE11_GAIDEN[c.id] ? { ...c, note: `Opens only if: ${FE11_GAIDEN[c.id]}` } : c))

export const FE11_DATA: GbaData = {
  gameId: 'fe11',
  chapters,
  units: FE11_UNITS,
  classes: FE11_CLASSES,
  // HP, Str, Mag, Skl, Spd, Lck, Def, Res and Mov; Mov doesn't grow.
  stats: ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res', 'mov'],
  growing: ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res'],
  statLabels: { str: 'Str' },
  promotionText:
    "Growths are the unit's own plus the class's, never below 0, and a stat that has fallen behind its growths gets a catch-up bonus of a tenth of the shortfall; the averages count it exactly, through every level-up and class change (the game's code). A stat is the unit's own plus the class's bases, held at the class's cap and shown as 0 below 0, so a class change swaps one class's bases for the other's and a lower cap hides nothing for good (the game's code). From Chapter 4, at the battle preparations (they run only where the chapter deploys units: MapTbl +0xa, overlay 05 0x2205374), a unit can reclass within its set and tier, keeping its level, while the chapter's limit for that class line allows (the Info tab); one promoted with the Elysian Whip is offered the Falcoknight in place of the Dracoknight. A Master Seal promotes from Lv 10, back to Lv 1 (arm9 0x2038650: a class with a promotion and Lv 10 or more; the Elysian Whip, a Pegasus Knight). Lords, Thieves, Ballisticians, the Freelancer and Manaketes have no set, and go to Lv 30 (arm9 0x2037fd8: a class that neither is promoted nor promotes).",
  reclassSwap: FE11_RECLASS_SWAP,
  catchUp: true,
  supports: [],
  supportLevels: [],
  affinities: [],
  slotSupports: FE11_SUPPORTS,
  slotSupportBonus: [0, 1, 2, 3].map((i) => [FE11_SUPPORT_BONUS.hit[i], FE11_SUPPORT_BONUS.avoid[i], FE11_SUPPORT_BONUS.crit[i], FE11_SUPPORT_BONUS.dodge[i]]),
  slotSupportText:
    "Supports are hidden and go one way: each partner here gives this unit its bonus while within 3 tiles, and several partners' bonuses add up (overlay 00 0x21c72c4). The pair's points start at the number shown (0 unless said) and rise by 1 each turn both are on the map, up to A's (overlay 00 0x21a93d0, arm9 0x203d874); the columns are the turns that takes.",
}

const selectClass = 'rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200'

// ---- Info: the reclassing limits, and the replacement units.

/** Each chapter's limits on the class lines (MapTbl +0xc-+0x17, checked at overlay 05 0x2210060), for planning reclasses; and the
 * faceless units the game adds when the army is short (the user's call, 2026-12-05: a note here, never units of the Roster). */
function Fe11Info() {
  // Under the spoiler block, only the chapters reached, the one you're on first (as New Mystery's).
  const { view } = useStory(FE11_DATA)
  const block = useSpoilerStore((s) => s.block)
  const reached = new Set(view.chapters.map((c) => c.id))
  const open = FE11_CHAPTERS.filter((c) => FE11_CLASS_LIMITS.byChapter[c.id] && (!block || reached.has(c.id)))
  const [pick, setAt] = useState('')
  const at = open.some((c) => c.id === pick) ? pick : ((block ? open[open.length - 1] : open[0])?.id ?? '')
  const limits = FE11_CLASS_LIMITS.byChapter[at] ?? []
  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h3 className="text-sm font-semibold text-neutral-100">Reclassing limits</h3>
        <p className="text-xs text-neutral-500">
          From Chapter 4, at the battle preparations, a unit can change to another class of its set and tier (Unit Planner). Each chapter
          limits how many of your units each class line can have, a line being a class and its promotions (a Cavalier and a Paladin count
          together): the preparations refuse a change into a line that&apos;s at its limit (overlay 05 0x2210060).
        </p>
        {open.length > 0 && (
          <>
            <label className="block space-y-1 text-sm">
              <span className="block text-xs text-neutral-500">Chapter</span>
              <select value={at} onChange={(e) => setAt(e.target.value)} className={selectClass}>
                {open.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid max-w-md grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {FE11_CLASS_LIMITS.columns.map((line, i) => (
                <div key={line} className="flex justify-between gap-2">
                  <span className="text-neutral-400">{line}</span>
                  <span className="tabular-nums text-neutral-100">{limits[i]}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <section className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h3 className="text-sm font-semibold text-neutral-100">Replacement units</h3>
        <p className="text-xs text-neutral-500">
          At a chapter&apos;s preparations, when your army is smaller than the number of units the chapter deploys, the game makes faceless
          units until it&apos;s reached (arm9 0x2021fd4-0x20220e0), from 18 people with no bases or growths of their own. Each one&apos;s class
          is picked at random, weighted by how many places the chapter&apos;s limits leave each class line (0x2041d7c), its gender at random
          where the line has both; it&apos;s levelled from Lv 1 with level-ups of its class&apos;s growths alone (0x20421c4) to a level worked
          out from the army&apos;s average, a promoted unit counted 15 levels higher (0x2041928), promoting past 15. A new game turns this on in
          every mode (0x20228ec). They aren&apos;t in the Roster, which lists the named units.
        </p>
      </section>
    </div>
  )
}

// The bulk upload matches portraits by unit name; there are no skill icons here.
const UPLOAD_DATA = { gameId: 'fe11', units: FE11_UNITS, skills: {} } as unknown as TelliusData

// Shadow Dragon's supports are hidden, as New Mystery's (the audit, 2026-12-05): a Supports tab of slot supports.
const fe11: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <GbaRoster data={FE11_DATA} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <GbaPlanner data={FE11_DATA} /> },
    { id: 'supports', label: 'Supports', component: () => <GbaSupports data={FE11_DATA} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <GbaBulkViewer data={FE11_DATA} /> },
    { id: 'info', label: 'Info', component: () => <Fe11Info /> },
  ],
  spoiler: "Each tab follows the chapter you're on: units show once they join.",
  bulkUpload: ({ onClose }) => <TelliusBulkUpload data={UPLOAD_DATA} title="Shadow Dragon" onClose={onClose} />,
  art: telliusArt(UPLOAD_DATA),
}

export default fe11
