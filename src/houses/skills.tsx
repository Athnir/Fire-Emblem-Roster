import { useState } from 'react'
import { AllLevelsToggle, Loadout, SkillRow, type PoolSkill } from '../components/SkillPool'
import { topLevels } from '../logic/skillChains'
import { useAllLevels } from '../state/allLevelsStore'
import { chip, useArmy, useScreenshotUnit, useSpoiler, useUnitPlan } from './hooks'
import { artHelp, canTake, CLASS_TIERS, classesFor, kindOf, starsOf, labelOf, learnsOf, MAX_ABILITIES, MAX_ARTS, personalNow, type Fe16Data } from './logic'
import { legalSteps, project, startOf } from './plan'
import { FE16_RANKS, FE16_SKILL_LABELS, FE16_SKILLS } from './types'
import { Fe16PlanSets, SkillIcon, UnitSelect } from './ui'

type SkillView = 'both' | 'weapon' | 'class'
const SKILL_VIEWS: { id: SkillView; label: string }[] = [
  { id: 'both', label: 'Both' },
  { id: 'weapon', label: 'Weapon skills' },
  { id: 'class', label: 'Class mastery' },
]

/** The abilities and combat arts a unit equips, laid out as Fates' Skill Planner: the personal ability, the loadouts, then everything
 * they can learn, a row for each skill's ranks, their budding talent and each class they can master. Saved with their plan. */
export function Fe16SkillPlanner({ data }: { data: Fe16Data }) {
  const { units, picks } = useArmy(data)
  const { chapter } = useSpoiler(data)
  const [unitId, setUnitId] = useState(units[0]?.id ?? '')
  const unit = units.find((u) => u.id === unitId) ?? units[0]
  useScreenshotUnit(unit)
  const { plan, update } = useUnitPlan(unit)
  const [allLevels, setAllLevels] = useAllLevels(data.gameId)
  const [view, setView] = useState<SkillView>('both')
  if (!unit || !plan) return null

  const chosen = { ability: plan.abilities ?? [], art: plan.arts ?? [] }
  const max = { ability: MAX_ABILITIES, art: MAX_ARTS }
  const help = (name: string) => data.abilities[name] ?? artHelp(data, name)
  const skill = (name: string, tag?: string, stars?: number): PoolSkill => ({ name, tag, stars, help: help(name), icon: <SkillIcon data={data} skill={name} size={18} /> })
  function shown<T extends PoolSkill>(items: T[]): T[] {
    return allLevels ? items : topLevels(items, (s) => s.name, data.chains)
  }
  const toggle = (name: string) => {
    const kind = kindOf(data, name)
    const list = chosen[kind]
    const next = list.includes(name) ? list.filter((x) => x !== name) : [...list, name]
    update(kind === 'ability' ? { abilities: next } : { arts: next })
  }
  const full = (name: string) => {
    const kind = kindOf(data, name)
    return chosen[kind].length >= max[kind]
  }
  const all = [...chosen.ability, ...chosen.art]
  const learns = learnsOf(data, unit).filter((l) => l.kind !== 'spell')
  const classes = classesFor(data, unit).filter((c) => (canTake(c, unit) || c.id === unit.classId) && (c.mastery.length > 0 || c.alsoTeaches))
  // A view shows the weapon skills, the class mastery skills, or both (user, 2026-11-05); a box with a skill chosen in it stays, in full,
  // whichever view, until its last chosen skill is taken off.
  const has = (names: string[]) => names.some((n) => all.includes(n))
  const rankNames = (sk: string) => [...learns.filter((l) => l.skill === sk).map((l) => l.name), ...(unit.budding?.skill === sk ? [unit.budding.name] : [])]
  const classNames = (c: (typeof classes)[number]) => [...(c.alsoTeaches ?? []), ...c.mastery]
  const showRanks = (sk: string) => view !== 'class' || has(rankNames(sk))
  const showClass = (c: (typeof classes)[number]) => view !== 'weapon' || has(classNames(c))
  // A class-only art (its record's class: Hunter's Volley, Assassinate...) works only in that class: said when the plan ends elsewhere.
  const start = startOf(data, unit, plan, picks)
  const stages = project(data, unit, { ...plan, steps: legalSteps(data, unit, plan, start) }, picks)
  const finalClass = stages[stages.length - 1].classId
  const elsewhere = chosen.art.filter((n) => data.artStats[n]?.classOnly && data.artStats[n].classOnly !== finalClass)

  return (
    <div className="space-y-4">
      <UnitSelect units={units} picks={picks} value={unit.id} onChange={setUnitId} />
      <div className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <div className="space-y-1 text-sm text-neutral-300">
          {personalNow(unit, chapter).map((p) => (
            <div key={p.name} className="flex items-start gap-2">
              <SkillIcon data={data} skill={p.name} />
              <span>
                <span className="text-neutral-500">Personal ability{p.part ? ` (${p.part})` : ''}: </span>
                {p.name}
                {data.abilities[p.name] && <span className="block text-xs text-neutral-500">{data.abilities[p.name]}</span>}
              </span>
            </div>
          ))}
        </div>
        <Loadout title="Abilities" max={MAX_ABILITIES} skills={chosen.ability.map((n) => skill(n))} onRemove={toggle} />
        <Loadout title="Combat arts" max={MAX_ARTS} skills={chosen.art.map((n) => skill(n))} onRemove={toggle} />
        <p className="text-xs text-neutral-500">
          The personal ability and the class's own abilities come on their own. Tap a skill below to equip it, tap it above to take it off.
        </p>
        {elsewhere.length > 0 && (
          <p className="text-sm text-amber-400">
            {elsewhere.map((n) => `${n} works only as a ${data.classes[data.artStats[n].classOnly!]?.name}`).join('; ')}: the Unit Planner's
            plan ends as a {data.classes[finalClass]?.name}.
          </p>
        )}
      </div>

      <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h3 className="text-base font-semibold text-neutral-100">What {labelOf(unit)} can learn</h3>
        <div className="flex flex-wrap gap-1.5">
          {SKILL_VIEWS.map((v) => (
            <button key={v.id} type="button" onClick={() => setView(v.id)} className={chip(view === v.id)}>
              {v.label}
            </button>
          ))}
        </div>
        <AllLevelsToggle on={allLevels} onChange={setAllLevels} example="Sword Prowess Lv 1 to 5" />
        <p className="text-xs text-neutral-500">
          By skill, then by the rank that teaches it; a budding talent (✦) once the skill has had its training sessions (12; Byleth's
          6, at faculty training), which turns the skill into a strength. ★ marks a skill
          that isn't standard (half the units or fewer can learn it), ★★ one three units or fewer can; personal abilities aren't counted.
        </p>
        {FE16_SKILLS.filter(showRanks).map((sk) => {
          // What the ranks teach, starred by how few units can learn it (starsOf).
          const here = shown(learns.filter((l) => l.skill === sk).map((l) => ({ ...skill(l.name, undefined, starsOf(data, l.name)), rank: l.rank })))
          const tiers: { label: string; skills: PoolSkill[] }[] = FE16_RANKS.map((r) => ({ label: r, skills: here.filter((h) => h.rank === r) }))
          if (unit.budding?.skill === sk) tiers.push({ label: '✦', skills: [skill(unit.budding.name, 'budding talent', starsOf(data, unit.budding.name))] })
          return (
            <SkillRow
              key={sk}
              title={FE16_SKILL_LABELS[sk]}
              meta={[unit.strengths.includes(sk) ? '▲ a strength' : unit.weaknesses.includes(sk) ? '▼ a weakness' : 'skill ranks']}
              tiers={tiers}
              chosen={all}
              full={full}
              onToggle={toggle}
            />
          )
        })}
        {CLASS_TIERS.filter((t) => classes.some((c) => c.tier === t && showClass(c))).map((t) => (
          <div key={t} className="space-y-2 pt-2">
            <h4 className="text-sm font-semibold text-neutral-200">{t} classes</h4>
            {classes
              .filter((c) => c.tier === t && showClass(c))
              .map((c) => (
                <SkillRow
                  key={c.id}
                  title={c.name}
            meta={c.alsoTeaches ? ['the White Heron Cup winner (Chapter 9)', 'winning, then mastering it'] : [`${c.tier}${c.level ? `, exam at Lv ${c.level}` : ''}`, 'mastering it teaches']}
            skills={[...(c.alsoTeaches ?? []).map((n) => skill(n, 'the Cup')), ...c.mastery.map((n) => skill(n, 'mastery'))]}
            chosen={all}
            full={full}
            onToggle={toggle}
          />
              ))}
          </div>
        ))}
      </div>
      <Fe16PlanSets />
    </div>
  )
}
