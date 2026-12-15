import { useState } from 'react'
import { useArmy, useScreenshotUnit } from './hooks'
import { labelOf, type Fe17Data } from './logic'
import { FE17_STAT_LABELS } from './types'
import { UnitPortrait, UnitSelect } from './ui'

// Engage's Somniel tab (the second audit, 2026-12-14, as Three Houses' Affection tab): what each unit likes and dislikes as a gift and at
// the Café Terrace, and what they cook, from item.xml's 贈り物 and cook.xml (scripts/build-fe17-units.py). Its stat boosts are for the
// next battle only, so the planners leave them out, as they leave out stat boosters.

const tag = (tone: 'good' | 'bad' | 'plain') =>
  `rounded-full border px-2.5 py-0.5 text-xs ${
    tone === 'good'
      ? 'border-emerald-700 bg-emerald-950/40 text-emerald-200'
      : tone === 'bad'
        ? 'border-rose-800 bg-rose-950/40 text-rose-200'
        : 'border-neutral-700 bg-neutral-800 text-neutral-300'
  }`

function Tags({ items, tone }: { items: string[]; tone: 'good' | 'bad' | 'plain' }) {
  if (items.length === 0) return <p className="text-xs text-neutral-500">None.</p>
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((x) => (
        <span key={x} className={tag(tone)}>
          {x}
        </span>
      ))}
    </div>
  )
}

function Heading({ children }: { children: string }) {
  return <h4 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{children}</h4>
}

export function Fe17Somniel({ data }: { data: Fe17Data }) {
  const { units: army } = useArmy(data)
  const units = army.filter((u) => data.somniel.units[u.id])
  const [unitId, setUnitId] = useState(units[0]?.id ?? '')
  const unit = units.find((u) => u.id === unitId) ?? units[0]
  useScreenshotUnit(unit)
  const [dishesOpen, setDishesOpen] = useState(false)
  if (!unit) return null
  const s = data.somniel.units[unit.id]
  const boosts = (stats: Partial<Record<string, number>>) =>
    Object.entries(stats)
      .map(([k, v]) => `${FE17_STAT_LABELS[k as keyof typeof FE17_STAT_LABELS]} +${v}`)
      .join(', ')
  const gain = data.bondRules.supportGain
  return (
    <div className="space-y-4">
      <UnitSelect data={data} units={units} value={unit.id} onChange={setUnitId} />
      <div className="space-y-5 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <div className="flex items-center gap-3">
          <UnitPortrait data={data} unit={unit} size={48} />
          <span className="text-lg font-semibold text-neutral-100">{labelOf(unit)}</span>
        </div>
        <section className="space-y-3">
          <Heading>Gifts</Heading>
          {s.likes?.length || s.dislikes?.length ? (
            <>
              <div className="space-y-1">
                <p className="text-sm text-neutral-400">Liked</p>
                <Tags items={s.likes ?? []} tone="good" />
              </div>
              <div className="space-y-1">
                <p className="text-sm text-neutral-400">Disliked</p>
                <Tags items={s.dislikes ?? []} tone="bad" />
              </div>
              <p className="text-xs text-neutral-500">Any other of the {data.somniel.gifts.length} gifts they take plainly.</p>
            </>
          ) : (
            <p className="text-sm text-neutral-400">They take every gift plainly, none liked or disliked.</p>
          )}
        </section>
        {s.likesDishes && (
          <section className="space-y-3">
            <Heading>Café Terrace</Heading>
            <div className="space-y-1">
              <p className="text-sm text-neutral-400">Dishes they like</p>
              <Tags items={s.likesDishes} tone="good" />
            </div>
            <div className="space-y-1">
              <p className="text-sm text-neutral-400">Dishes they dislike</p>
              <Tags items={s.dislikesDishes ?? []} tone="bad" />
            </div>
            {s.cooks && (
              <div className="space-y-1">
                <p className="text-sm text-neutral-400">As the chef</p>
                <ul className="space-y-1 text-sm text-neutral-300">
                  <li>
                    <span className="text-neutral-500">Cooks best: </span>
                    {s.cooks.best.join(', ') || 'none'}
                  </li>
                  <li>
                    <span className="text-neutral-500">Cooks well: </span>
                    {s.cooks.good.join(', ') || 'none'}
                  </li>
                  <li>
                    <span className="text-neutral-500">Struggles with: </span>
                    {s.cooks.worst.join(', ') || 'none'}
                  </li>
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
      <section className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
        <h3 className="text-base font-semibold text-neutral-100">The Somniel's training and meals</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            The Café Terrace: a meal prepared well gives the allies who eat it its stat boosts in the next battle, and dining together earns
            support points (the game's tutorial). The chef may pack leftovers, an item that restores HP in battle.
          </li>
          <li>
            The Arena: Standard Training spars an ally with another for EXP and {gain.arena} support points, win, draw or loss, up to{' '}
            {gain.arenaTimes} times between battles; Emblem Training raises a bond for Bond Fragments, as often as you like (its costs are
            on the Emblems tab).
          </li>
          <li>
            Strength Training: push-ups raise Alear's Str, sit-ups HP and squats Dex for a while, +1 or +2 on Normal and Hard by the score
            and up to +3 on Master (muscleexercisedata.xml); more difficulties open as the story goes on.
          </li>
        </ul>
        <button type="button" onClick={() => setDishesOpen(!dishesOpen)} className="text-xs text-violet-300 hover:text-violet-200">
          {dishesOpen ? 'Hide' : 'Show'} every dish's stat boosts ({data.somniel.dishes.length})
        </button>
        {dishesOpen && (
          <ul className="grid gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
            {data.somniel.dishes.map((d) => (
              <li key={d.name}>
                <span className="text-neutral-200">{d.name}</span>
                <span className="text-neutral-500">: {boosts(d.stats) || 'no stat'}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-neutral-500">
          A dish's boosts are cook.xml's for the dish itself; how well it comes out (its grade, by the chef and who eats) changes them, as
          the game's tables have it.
        </p>
      </section>
    </div>
  )
}
