import { useState } from 'react'
import { SpellBook, type SpellCard, type SpellSection } from '../components/SpellBook'
import { useArmy, useScreenshotUnit } from './hooks'
import { canTake, classesFor, labelOf, learnsOf, offered, type Fe16Data } from './logic'
import { FE16_SKILL_LABELS } from './types'
import { UnitPortrait, UnitSelect } from './ui'

// Three Houses' Spells tab: the five Reason and five Faith spells each unit learns at their own ranks (fixed_persondata.bin section 4),
// and those a class's own ability gives anyone in it (abilities 130 Fire, the Mage's; 131 Miasma Δ, the Dark Mage's and Dark Bishop's;
// 132 Heal, the Priest's and War Monk's or Cleric's: their help texts), doubling the spell's uses for one who knows it already.

const USES = ['Black Magic Uses x2', 'Dark Magic Uses x2', 'White Magic Uses x2']

export function Fe16Spells({ data }: { data: Fe16Data }) {
  const { units, picks } = useArmy(data)
  const [unitId, setUnitId] = useState(units[0]?.id ?? '')
  const unit = units.find((u) => u.id === unitId) ?? units[0]
  useScreenshotUnit(unit)
  if (!unit) return null
  const spells = learnsOf(data, unit).filter((l) => l.kind === 'spell')
  const sections: SpellSection[] = (['reason', 'faith'] as const)
    .map((skill) => ({
      title: FE16_SKILL_LABELS[skill],
      ways: spells.filter((l) => l.skill === skill).map((l) => ({ spell: l.name, how: `${FE16_SKILL_LABELS[skill]} ${l.rank}` })),
    }))
    .filter((s) => s.ways.length > 0)
  // The spells a class the unit can be in gives with one of its abilities.
  const fromClass = classesFor(data, unit)
    .filter((c) => offered(data, c) && (canTake(c, unit) || c.id === unit.classId))
    .flatMap((c) => c.abilities.filter((a) => data.spellStats[a]).map((a) => ({ spell: a, how: `as a ${c.nameFemale && unit.female ? c.nameFemale : c.name}` })))
  if (fromClass.length > 0) {
    sections.push({
      title: 'From a class',
      note: "In the class, its ability gives the spell; one the unit knows already is cast twice as often.",
      ways: fromClass,
    })
  }
  // The classes whose White Magic Heal ability adds to every heal (ability property 37 through the healing code).
  const healBonus = ['White Magic Heal +5', 'White Magic Heal +10']
    .map((a) => ({ a, classes: Object.values(data.classes).filter((c) => offered(data, c) && c.abilities.includes(a)).map((c) => c.name) }))
    .filter((x) => x.classes.length > 0)
    .map((x) => `${x.a.replace('White Magic Heal +', '')} more as a ${x.classes.join(' or ')} (${x.a})`)
    .join(', or ')
  const cardOf = (name: string): SpellCard | undefined => {
    const s = data.spellStats[name]
    if (!s) return undefined
    const short = !s.range.includes(' ')
    // A spell that neither hurts nor heals (Warp, Silence) shows no Mt, Crit or Wt: they're all 0.
    const strikes = s.heals || s.mt > 0 || s.crit > 0 || s.wt > 0
    return {
      kind: s.kind,
      numbers: [
        ...(strikes ? [{ label: s.heals ? 'Heals' : 'Mt', value: s.heals ? `${s.mt} + Mag/3` : s.mt }] : []),
        { label: 'Hit', value: s.hit },
        ...(strikes ? [{ label: 'Crit', value: s.crit }, { label: 'Wt', value: s.wt }] : []),
        { label: 'Uses', value: s.uses },
        ...(short ? [{ label: 'Rng', value: s.range }] : []),
      ],
      range: short ? undefined : s.range,
      text: s.text,
      notes: [
        ...(s.effective.length ? [`Effective against ${s.effective.join(' and ')}.`] : []),
        ...(s.notes ?? []),
        ...(s.heals ? [`Heals its Mt plus a third of its caster's Mag, rounded down${healBonus ? `, and ${healBonus}` : ''}.`] : []),
      ],
    }
  }
  // The classes whose own abilities double a kind's uses (each class's abilities, fixed_classdata.bin section 3).
  const doubling = USES.map((a) => ({ ability: a, classes: Object.values(data.classes).filter((c) => offered(data, c) && c.abilities.includes(a)).map((c) => c.name) })).filter(
    (x) => x.classes.length > 0,
  )
  return (
    <SpellBook
      picker={<UnitSelect units={units} picks={picks} value={unit.id} onChange={setUnitId} />}
      header={
        <div className="flex items-center gap-3">
          <UnitPortrait data={data} unit={unit} size={48} />
          <span className="text-lg font-semibold text-neutral-100">{labelOf(unit)}</span>
        </div>
      }
      sections={sections}
      cardOf={cardOf}
      rules={
        <>
          <p>
            Each unit learns their own Reason and Faith spells, up to five of each, on reaching the rank shown (fixed_persondata.bin section 4).
            Reason holds black and dark magic; Faith white magic.
          </p>
          <p>Uses are how many times it can be cast. {doubling.map((d) => `${d.ability}: ${d.classes.join(', ')}`).join('. ')}.</p>
        </>
      }
    />
  )
}
