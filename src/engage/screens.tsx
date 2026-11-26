import { useRef, useState } from 'react'
import { UnseenContext, useHeld } from '../components/Held'
import { unseenOf, unseenTest } from '../logic/spoilerText'
import { chip, selectClass, useArmy, useEngageReached, useScreenshotUnit } from './hooks'
import { bondTop, chapterLabel, controlled, labelOf, supportsOf, type Fe17Data } from './logic'
import { FE17_STAT_LABELS, type Fe17BondRingSet, type Fe17StatsMov, type Fe17Unit } from './types'
import { EmblemFace, RingFace, SkillChips, SkillIcon, SkillList, UnitPortrait, UnitSelect } from './ui'

/** Who the unit is (user, 2026-11-05, as Fates' Roster): their stats, growths, caps, proficiencies, SP and supports are in the planners
 * and the Supports tab, their class's weapons in the Classes tab. */
function UnitDetail({ data, unit }: { data: Fe17Data; unit: Fe17Unit }) {
  const cls = data.classes[unit.classId]
  const held = useHeld()
  return (
    <div className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <UnitPortrait data={data} unit={unit} size={128} />
        <div className="min-w-0 space-y-1 text-sm text-neutral-300">
          <h3 className="text-lg font-semibold text-neutral-100">{labelOf(unit)}</h3>
          <div>
            {cls.name} · Lv {unit.level}
            {unit.internalLevel ? ` (internal Lv ${unit.internalLevel})` : ''}
            {unit.expansionPass ? ' · Expansion Pass' : ''}
          </div>
          <div>
            <span className="text-neutral-500">Joins: </span>
            {chapterLabel(data, unit.joinChapter)}. {unit.join.note}
          </div>
          {unit.protected && (
            <div className="text-neutral-400">
              {unit.protected === 'always'
                ? "Can't be lost: they retreat instead."
                : held(`Can't be lost ${unit.protected}: they retreat instead.`) || "Can't be lost for now: they retreat instead."}
            </div>
          )}
        </div>
      </div>
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-neutral-200">Personal skill</h4>
        <SkillList data={data} skills={unit.personal} />
      </div>
    </div>
  )
}

/** Every unit by the chapter they join; tapping one shows their data below. */
export function Fe17Roster({ data }: { data: Fe17Data }) {
  const { units, reached } = useArmy(data)
  // Under the spoiler block, a note's sentences naming a chapter or unit still to come are held back (rsb-notes).
  const unseen = reached ? unseenTest(unseenOf(data, { chapters: data.chapters.filter((c) => reached.has(c.id)), units })) : undefined
  const [selectedId, setSelectedId] = useState(units[0]?.id ?? '')
  const detailRef = useRef<HTMLDivElement>(null)
  const selected = units.find((u) => u.id === selectedId) ?? units[0]
  useScreenshotUnit(selected)
  return (
    <UnseenContext.Provider value={unseen}>
    <div className="space-y-6">
      <div className="space-y-3">
        {data.chapters.map((ch) => {
          const here = units.filter((u) => u.joinChapter === ch.id)
          if (here.length === 0) return null
          return (
            <div key={ch.id}>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">{ch.label}</h3>
              <div className="flex flex-wrap gap-2">
                {here.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(u.id)
                      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
                    }}
                    className={`flex items-center gap-2 rounded-md border px-2 py-1 text-sm ${
                      u.id === selected?.id ? 'border-violet-500 bg-violet-950/50 text-neutral-100' : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    <UnitPortrait data={data} unit={u} size={32} />
                    {labelOf(u)}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div ref={detailRef} className="scroll-mt-4">
        {selected && <UnitDetail data={data} unit={selected} />}
      </div>
    </div>
    </UnseenContext.Provider>
  )
}

const RANKS = ['C', 'B', 'A']

/** Who supports whom, up to which rank. */
export function Fe17Supports({ data }: { data: Fe17Data }) {
  const { units, reached } = useArmy(data)
  const [unitId, setUnitId] = useState(units[0]?.id ?? '')
  const unit = units.find((u) => u.id === unitId) ?? units[0]
  useScreenshotUnit(unit)
  if (!unit) return null
  const byId = new Map(units.map((u) => [u.id, u]))
  const rows = supportsOf(data, unit.id).filter((s) => byId.has(s.partner))
  return (
    <div className="space-y-4">
      <UnitSelect data={data} units={units} value={unit.id} onChange={setUnitId} />
      <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <div className="text-sm text-neutral-300">
          <span className="text-neutral-500">Support type: </span>
          {unit.supportType}
        </div>
        <p className="text-xs text-neutral-500">
          Each pair's ranks, C to A, from the game's support table (reliance.xml). What supports give in battle is in the Armory.
          {reached && ' With the spoiler block on, partners show once they join.'}
        </p>
        {rows.length === 0 ? (
          <p className="text-sm text-neutral-500">No supports.</p>
        ) : (
          <table className="w-full max-w-md text-sm">
            <thead>
              <tr className="text-xs text-neutral-500">
                <th className="py-1 pr-2 text-left font-normal">Partner</th>
                {RANKS.map((r) => (
                  <th key={r} className="px-1 py-1 text-center font-normal">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const p = byId.get(s.partner)!
                return (
                  <tr key={s.partner} className="border-t border-neutral-800">
                    <td className="py-1 pr-2">
                      <button type="button" onClick={() => setUnitId(p.id)} className="flex items-center gap-2 text-left text-neutral-200 hover:text-violet-300">
                        <UnitPortrait data={data} unit={p} size={24} />
                        {labelOf(p)}
                      </button>
                    </td>
                    {RANKS.map((r) => (
                      <td key={r} className="px-1 py-1 text-center text-emerald-400">
                        {RANKS.indexOf(r) <= RANKS.indexOf(s.top) ? '●' : <span className="text-neutral-700">·</span>}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

/** Each emblem's bond levels: what syncing adds, the skills to inherit and their SP, and the proficiency each level grants. */
/** The tab's two kinds of ring, one at a time: the Emblems' own (major) and the bond rings (minor), a set for each game. With the
 * spoiler block on (user, 2026-11-03), an Emblem's ring and its world's bond rings show from the chapter the ring first comes in. */
export function Fe17Emblems({ data }: { data: Fe17Data }) {
  const [kind, setKind] = useState<'major' | 'minor'>('major')
  const reached = useEngageReached(data)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setKind('major')} className={chip(kind === 'major')}>
          Major rings: Emblem Rings
        </button>
        <button type="button" onClick={() => setKind('minor')} className={chip(kind === 'minor')}>
          Minor rings: Bond Rings
        </button>
      </div>
      {kind === 'major' ? <EmblemRings data={data} reached={reached} /> : <BondRings data={data} reached={reached} />}
    </div>
  )
}

const RING_RANKS = ['C', 'B', 'A', 'S'] as const

/** A rank's stats, each kept on one line ("Spd +1"), the line breaking only between them. */
function RingStats({ stats }: { stats: Partial<Fe17StatsMov> }) {
  const parts = Object.entries(stats).map(([s, v]) => `${FE17_STAT_LABELS[s as keyof typeof FE17_STAT_LABELS]} +${v}`)
  return (
    <>
      {parts.map((p, i) => (
        <span key={p}>
          <span className="whitespace-nowrap">
            {p}
            {i < parts.length - 1 ? ',' : ''}
          </span>
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

/** The bond rings by game, each game's set folded away until opened. The rules are the program's (data-raw/fe17/README.md, "Bond
 * rings"): forging RefineRingExecute.Do, merging SynthesisRingExecute.Do with RingMenuItem's costs, SP ExpToSkillPoint. */
function BondRings({ data, reached }: { data: Fe17Data; reached?: Set<string> }) {
  const sets: Fe17BondRingSet[] = data.bondRings.filter((s) => !reached || reached.has(s.joinChapter))
  return (
    <div className="space-y-3">
      <p className="text-xs text-neutral-500">
        A unit wears one ring, an Emblem Ring or a Bond Ring. A Bond Ring's stats and skill count while it's worn, and it earns SP at
        half an Emblem Ring's rate. They're forged at an Emblem's pedestal in the Somniel's Ring Chamber: 100 Bond Fragments for one of
        that Emblem's ten at random, at S 3%, A 7%, B 30% or C 60%. Merging raises a rank: 2 C rings of the same hero and 100 fragments
        make a B, 3 B and 1,000 an A, 4 A and 10,000 an S. Only S ranks carry a skill.
      </p>
      {reached && sets.length < data.bondRings.length && (
        <p className="text-xs text-emerald-400">
          {sets.length === 0 ? 'None yet: a' : 'More sets show as the story goes: a'} game's set shows from the chapter its Emblem's ring
          first comes in.
        </p>
      )}
      {sets.map((set) => (
        <RingSet key={set.game} data={data} set={set} />
      ))}
    </div>
  )
}

/** One game's Bond Rings, each with its hero's face. The table, and the faces read from storage, are made once the set is opened. */
function RingSet({ data, set }: { data: Fe17Data; set: Fe17BondRingSet }) {
  const [open, setOpen] = useState(false)
  const skills = data.skills
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-lg border border-neutral-800 bg-neutral-900">
      <summary className="cursor-pointer px-4 py-2 text-sm">
        <span className="font-medium text-neutral-100">{set.game}</span>
        <span className="text-neutral-500">
          {' · '}
          {set.emblem ? `${set.world} (${set.emblem})` : 'Expansion Pass, S rank only, not forged'}
        </span>
      </summary>
      {open && (
        // A block for each ring, its ranks two to a row on a phone, so nothing scrolls sideways (user, 2026-11-05).
        <div className="divide-y divide-neutral-800 px-4 pb-3">
          {set.rings.map((ring) => {
            const ringSkills = ring.ranks.flatMap((r) => r.skills ?? [])
            return (
              <div key={ring.name} className="space-y-1.5 py-2 text-sm">
                <div className="flex items-center gap-2 text-neutral-100">
                  <RingFace data={data} ring={ring.name} />
                  <span>{ring.name}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-neutral-300 sm:grid-cols-4">
                  {RING_RANKS.map((rank) => {
                    const r = ring.ranks.find((x) => x.rank === rank)
                    return (
                      <div key={rank}>
                        <span className="text-neutral-500">{rank}: </span>
                        {r ? <RingStats stats={r.stats} /> : <span className="text-neutral-600">—</span>}
                      </div>
                    )
                  })}
                </div>
                {ringSkills.map((sk) => (
                  <div key={sk} className="flex items-start gap-1.5 text-neutral-300">
                    <SkillIcon data={data} skill={sk} />
                    <span>
                      <span className="text-neutral-500">At S: </span>
                      <span className="text-neutral-100">{sk}</span>
                      {skills[sk] && <span className="text-xs text-neutral-500">: {skills[sk]}</span>}
                    </span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </details>
  )
}

/** Each Emblem's ring: pick one, and its bond levels show. With the spoiler block on, those whose ring has come. */
/** The chapter that opens the Pact Ring: the end of Paralogue "The Connector" (S015) sets its permit (data-raw/fe17/README.md 2.9). */
const PACT_RING_CHAPTER = 'CID_S015'

function EmblemRings({ data, reached }: { data: Fe17Data; reached?: Set<string> }) {
  const emblems = data.emblems.filter(
    (e) => e.levels.some((l) => l.inherit.length || l.sync.length) && (!reached || reached.has(e.joinChapter)),
  )
  const [id, setId] = useState(emblems[0]?.id ?? '')
  const e = emblems.find((x) => x.id === id) ?? emblems[0]
  if (!e) return <p className="text-sm text-neutral-500">No Emblem Ring has come yet at this chapter.</p>
  // Under the block: an Emblem given after the battle is shown, but its abilities wait for the chapter it's yours from, and the bond
  // levels past its cap for its paralogue.
  const yours = controlled(e, reached)
  const top = bondTop(e, reached)
  return (
    <div className="space-y-4">
      <select value={e.id} onChange={(ev) => setId(ev.target.value)} className={`${selectClass} w-full max-w-xs`}>
        {emblems.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
            {x.expansionPass ? ' (Expansion Pass)' : ''}
          </option>
        ))}
      </select>
      <div className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <div className="flex items-start gap-3">
          <EmblemFace data={data} emblem={e.name} />
          <div className="text-sm text-neutral-300">
            <div className="font-medium text-neutral-100">{e.name}</div>
            {e.ring && <div>{e.ring}</div>}
            <div className="text-neutral-500">{yours ? 'From' : 'Yours from'} {chapterLabel(data, yours ? e.joinChapter : (e.controlFrom ?? e.joinChapter))}</div>
            {yours && e.engageAttack && (
              <div>
                <span className="text-neutral-500">Engage attack: </span>
                {e.engageAttack}
              </div>
            )}
          </div>
        </div>
        {yours ? (
          <p className="text-xs text-neutral-500">
            {e.name === 'Alear'
              ? "Bond levels 1-20, set by the wearer's support with Alear: none 1, C 5, B 10, A 20 (GodBond.SetLevelFromUnitReliance 0x2b4e2b0), with no cap to lift."
              : 'Bond levels 1-20 (a base game ring stops at 10 until its paralogue).'}{' '}
            Syncing adds the stats and sync skills of the bond level reached, on top of the caps; skills can be inherited from bond 5, for
            SP, two at a time; a level's proficiency is the unit's for good once the bond reaches it.
          </p>
        ) : (
          <p className="text-xs text-neutral-400">Its bond levels and its world's Bond Rings show once it's yours.</p>
        )}
        {/* The Pact Ring is noted here alone (user, 2026-11-05), once its paralogue is reached under the spoiler block. */}
        {e.name === 'Alear' && (!reached || reached.has(PACT_RING_CHAPTER)) && (
          <p className="text-xs text-neutral-400">
            <span className="text-neutral-300">The Pact Ring:</span> once Paralogue "The Connector" (after Chapter 22) is cleared, Alear can
            give it to one partner (the ring's text asks for an A support). Their support goes from A to the ring rank (a ring in the game's
            menus, not a letter), and the partner's bond with Emblem Alear can reach 21 (GodBond.GetMaxLevel 0x2b4db90).
          </p>
        )}
        {/* A block for each bond level, stacked so nothing squeezes or scrolls sideways on a phone (user, 2026-11-05). */}
        {yours && (
        <div className="divide-y divide-neutral-800">
          {e.levels.filter((lv) => lv.level <= top).map((lv, i) => {
            const before = e.levels[i - 1]
            const fresh = [
              ...lv.sync.filter((s) => !before?.sync.includes(s)).map((name) => ({ name })),
              ...lv.engage.filter((s) => !before?.engage.includes(s)).map((name) => ({ name, note: '(engaged)' })),
            ]
            const stats = Object.entries(lv.stats).map(([s, v]) => `${FE17_STAT_LABELS[s as keyof typeof FE17_STAT_LABELS]} +${v}`)
            return (
              <div key={lv.level} className="flex gap-3 py-2 text-sm">
                <div className="w-12 shrink-0 text-neutral-400">Bond {lv.level}</div>
                <div className="min-w-0 flex-1 space-y-1 text-neutral-300">
                  {stats.length > 0 && (
                    <div>
                      <span className="text-neutral-500">Sync stats: </span>
                      <span className="text-neutral-200">{stats.join(', ')}</span>
                    </div>
                  )}
                  {fresh.length > 0 && (
                    <div>
                      <span className="text-neutral-500">New skills: </span>
                      <SkillChips data={data} skills={fresh} />
                    </div>
                  )}
                  {lv.inherit.length > 0 && (
                    <div>
                      <span className="text-neutral-500">Inherit (SP): </span>
                      <SkillChips data={data} skills={lv.inherit.map((s) => ({ name: s.name, note: `(${s.sp})` }))} />
                    </div>
                  )}
                  {lv.proficiency.length > 0 && (
                    <div>
                      <span className="text-neutral-500">Proficiency: </span>
                      {lv.proficiency.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        )}
        {yours && top < Infinity && <p className="text-xs text-neutral-500">The bond levels past {top} show once its paralogue can be played.</p>}
      </div>
    </div>
  )
}

/** Rules too long for the other tabs, from the game's code, for checking by hand. */
export function Fe17Info() {
  const section = (title: string, lines: string[]) => (
    <section className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
      <h3 className="text-base font-semibold text-neutral-100">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-300">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </section>
  )
  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">The rules behind class changes, emblems and the rest, from the game's program (methods in data-raw/fe17/README.md).</p>
      {section('Class changes', [
        "A base class's promotions take a Master Seal from Lv 10. A Second Seal changes into any other class the unit may be in at any level (a special class's advanced ones from Lv 21), or the same class at its top level.",
        "The unit needs the class's weapons: every one it always uses, and enough of its choices. A unit's proficiencies are what they join with, plus each one an emblem bond grants. The Mage Cannoneer needs only the Mage Cannon; the Enchanter the Mystic Satchel, with Knife and Arts.",
        'Any class change starts the new class at Lv 1 (into a class that goes to Lv 40, at Lv 21 from an advanced class), with EXP 0. The levels so far go into the internal level, at most 30 on Normal, 40 on Hard, 50 on Maddening.',
        "The unit's own stats don't change: the shown ones move by the classes' bases, and a stat over a lower cap comes back under a higher one. A class skill is learned at Lv 5 (25 in a class to Lv 40) and lost on leaving the class.",
      ])}
      {section('Level-ups', [
        "Each stat's growth is the unit's own plus the class's (Jean's Expertise counts the class's twice; Tiki's Starsphere adds 15 to all). A point per full 100, then a roll at the rest; a stat at its cap gains nothing.",
        'A level with fewer than 2 points is rolled again, up to four tries, and the try with the most points is kept. In Fixed mode each stat keeps a running total that starts at the growth rate, and gains a point at every 100.',
        'Skill points: the EXP gained with an emblem ring on, half that with a bond ring, none without a ring; at most 9,999.',
      ])}
      {section('Emblems', [
        "A base game emblem's bond stops at 10 until its paralogue is cleared; the Expansion Pass's go to 20. Emblem Alear's has no cap: its bond is set by the wearer's support with Alear (C 5, B 10, A 20, the Pact Ring's rank 21). Inheriting opens at bond 5, two skills at a time.",
        'The engage meter needs 7 (one less at bond 20); an engage lasts 3 turns (4 from bond 11).',
      ])}
      {section('Stat boosters', [
        "Each adds its amount to the unit's own stat, but only while the stat is below its cap (a +2 one point short goes one over). Boots work twice at most.",
      ])}
    </div>
  )
}
