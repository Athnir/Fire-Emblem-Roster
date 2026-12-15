import { useState } from 'react'
import { AllLevelsToggle, Loadout, SkillRow, type PoolSkill } from '../components/SkillPool'
import { topLevels } from '../logic/skillChains'
import { useAllLevels } from '../state/allLevelsStore'
import { chip, useArmy, useScreenshotUnit, useUnitPlan } from './hooks'
import { bondTop, controlled, inheritable, labelOf, type Fe17Data } from './logic'
import { EmblemFace, Fe17PlanSets, SkillIcon, UnitSelect } from './ui'

/** The skill slots inheriting fills (Unit.EquipSkillMax). */
const SLOTS = 2

/** The skills a unit inherits from the Emblems, laid out as Fates' Skill Planner: the personal skill, the two slots, then a row for
 * each Emblem with what it teaches, from the bond level it opens at, for its SP. With the spoiler block on, an Emblem's row shows
 * once its ring has come. Saved per unit. */
export function Fe17SkillPlanner({ data }: { data: Fe17Data }) {
  const { units, reached } = useArmy(data)
  const [unitId, setUnitId] = useState(units[0]?.id ?? '')
  const unit = units.find((u) => u.id === unitId) ?? units[0]
  useScreenshotUnit(unit)
  const { plan, update } = useUnitPlan(unit)
  const [allLevels, setAllLevels] = useAllLevels(data.gameId)
  // Every ring starts closed (user, 2026-11-05): open one, or all at once.
  const [open, setOpen] = useState<Set<string>>(new Set())
  if (!unit || !plan) return null

  const chosen = plan.inherited ?? []
  const sp = new Map(inheritable(data).map((s) => [s.name, s.sp]))
  const skill = (name: string, tag?: string): PoolSkill => ({ name, tag, help: data.skills[name], icon: <SkillIcon data={data} skill={name} size={18} /> })
  const toggle = (name: string) => update({ inherited: chosen.includes(name) ? chosen.filter((x) => x !== name) : [...chosen, name] })
  const total = chosen.reduce((sum, n) => sum + (sp.get(n) ?? 0), 0)
  const emblems = data.emblems.filter((e) => controlled(e, reached))

  return (
    <div className="space-y-4">
      <UnitSelect data={data} units={units} value={unit.id} onChange={setUnitId} />
      <div className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <div className="space-y-1 text-sm text-neutral-300">
          {unit.personal.map((p) => (
            <div key={p} className="flex items-start gap-2">
              <SkillIcon data={data} skill={p} />
              <span>
                <span className="text-neutral-500">Personal skill: </span>
                {p}
                {data.skills[p] && <span className="block text-xs text-neutral-500">{data.skills[p]}</span>}
              </span>
            </div>
          ))}
        </div>
        <Loadout title="Inherited skills" max={SLOTS} skills={chosen.map((n) => skill(n, `${sp.get(n) ?? 0} SP`))} onRemove={toggle}>
          <p className="text-xs text-neutral-500">
            {total} SP in all. {labelOf(unit)} starts with {unit.sp} SP; SP comes from EXP earned with an Emblem Ring on (half with a Bond
            Ring), and the Novice, Adept and Expert Books give 100, 500 and 1,000. A higher level of a skill already inherited at a lower one
            costs only the difference, so climbing a chain costs the same as its top level.
          </p>
        </Loadout>
      </div>

      <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h3 className="text-base font-semibold text-neutral-100">What the Emblems teach</h3>
        <p className="text-xs text-neutral-500">
          Each skill once the bond with its Emblem reaches the level shown, for its SP: inheriting opens at bond 5, so a skill the bond
          brings earlier waits for 5 (SkillInheritanceMenuItem: the larger of its level and 5). Open a ring to see what it teaches.
        </p>
        <AllLevelsToggle on={allLevels} onChange={setAllLevels} example="Sword Agility 1 to 5" />
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setOpen(new Set(emblems.map((e) => e.id)))} className={chip(emblems.every((e) => open.has(e.id)))}>
            Open all
          </button>
          <button type="button" onClick={() => setOpen(new Set())} className={chip(open.size === 0)}>
            Close all
          </button>
          {emblems.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                const next = new Set(open)
                if (next.has(e.id)) next.delete(e.id)
                else next.add(e.id)
                setOpen(next)
              }}
              className={chip(open.has(e.id))}
            >
              {e.name}
            </button>
          ))}
        </div>
        {emblems.filter((e) => open.has(e.id)).map((e) => {
          const items = e.levels
            .filter((lv) => lv.level <= bondTop(e, reached))
            .flatMap((lv) => lv.inherit.map((s) => skill(s.name, `Bond ${Math.max(lv.level, 5)} · ${s.sp} SP`)))
          return (
            <SkillRow
              key={e.id}
              title={e.name}
              icon={<EmblemFace data={data} emblem={e.name} size={28} />}
              meta={[e.expansionPass ? 'Expansion Pass' : 'Emblem Ring']}
              skills={allLevels ? items : topLevels(items, (s) => s.name, data.chains)}
              chosen={chosen}
              full={() => chosen.length >= SLOTS}
              onToggle={toggle}
            />
          )
        })}
      </div>
      <Fe17PlanSets />
    </div>
  )
}
