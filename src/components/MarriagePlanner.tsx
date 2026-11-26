import { useEffect, useMemo, useState } from 'react'
import { characters, charactersById } from '../data/characters'
import { supports } from '../data/supports'
import { canMarry, canProduceChild, isRouteCompatible, isSameSexPairing } from '../logic/eligibility'
import { assignParentRoles, findChildrenForPair, getFixedParent, isFamilyBlocked, resolveChildActualParents } from '../logic/childLookup'
import { computeChild, resolveSecondGenParent } from '../logic/childCalculator'
import { getBaseStats } from '../logic/levelProjection'
import type { Character } from '../data/types'
import { earliestChildLevel } from '../data/childLeveling'
import { withCorrinBuild } from '../logic/corrinBuild'
import { useCorrinBuildStore } from '../state/corrinBuildStore'
import { usePlannerStore } from '../state/plannerStore'
import { useScreenshotContextStore } from '../state/screenshotContextStore'
import { ChildResultCard } from './ChildResultCard'
import { PlanManager } from './PlanManager'
import { RouteFilter } from './RouteFilter'
import { useFatesListRoute, useFatesVisible } from '../logic/fatesSpoiler'

const childCandidates = characters.filter((c) => c.isChild)
// Every child has exactly one FIXED parent (see getFixedParent) — the character whose face/stats
// the child is actually built from, and the only side of a pairing that determines WHICH child
// results. Everyone else (mothers besides Azura, Corrin-exclusive recruits like Fuga/Anna, plain
// same-sex-only supports, children themselves) is only ever a "variable" spouse — a valid Spouse
// pick once some fixed parent is chosen as Primary, but never a useful starting point on their
// own. Naturally includes Azura (Shigure's fixed mother) and both Corrin genders (Kana's fixed
// parent) without any special-casing, since they're genuinely fixed parents too.
const fixedParentIds = new Set(
  childCandidates.map((c) => getFixedParent(c)?.id).filter((id): id is string => Boolean(id)),
)

export function MarriagePlanner() {
  const activeRoute = usePlannerStore((state) => state.activeRoute)
  const pairings = usePlannerStore((state) => state.pairings)
  const addPairing = usePlannerStore((state) => state.addPairing)
  const removePairing = usePlannerStore((state) => state.removePairing)
  const corrinBuild = useCorrinBuildStore((state) => state.build)

  const [primaryId, setPrimaryId] = useState('')
  const [spouseId, setSpouseId] = useState('')

  // The full route-compatible roster, including children — children are never a Primary option
  // (see optionsForPrimary below) but remain valid Spouse picks, since Corrin can marry some of
  // them and children can marry each other (barring siblings).
  // With the spoiler block on, only who the chapter you're on has brought (src/logic/fatesSpoiler.ts).
  const visible = useFatesVisible()
  const listRoute = useFatesListRoute()
  const participants = useMemo(
    () => characters.filter((c) => isRouteCompatible(c.route, listRoute) && visible(c)),
    [listRoute, visible],
  )

  const primary = primaryId ? withCorrinBuild(charactersById[primaryId], corrinBuild) : undefined
  const spouse = spouseId ? withCorrinBuild(charactersById[spouseId], corrinBuild) : undefined

  const setUnitLabel = useScreenshotContextStore((state) => state.setUnitLabel)
  useEffect(() => {
    const label = primary ? (spouse ? `${primary.name} x ${spouse.name}` : primary.name) : ''
    setUnitLabel(label)
    return () => setUnitLabel('')
  }, [primary, spouse, setUnitLabel])

  // A character already used in some other pairing is off the table entirely for a new one — real
  // playthroughs are monogamous, so once Camilla's married off there's no legitimate second pairing
  // to build for her. Hard-excluding her from both dropdowns (rather than allowing the pick and
  // just warning about it) makes working through a full plan faster: nothing you select can turn
  // out to be a dead end. Corrin M and Corrin F are the same playthrough's one Corrin shown as two
  // possible genders — once either one is used, both are blocked, not just the exact id picked.
  const assignedIds = useMemo(() => {
    const ids = new Set<string>()
    pairings.forEach((p) => {
      ids.add(p.characterAId)
      ids.add(p.characterBId)
    })
    if (ids.has('corrin_m') || ids.has('corrin_f')) {
      ids.add('corrin_m')
      ids.add('corrin_f')
    }
    return ids
  }, [pairings])
  // Primary is restricted to actual fixed parents (see fixedParentIds above) minus whoever's
  // already assigned. Spouse is entirely dependent on Primary: blank until Primary is picked, then
  // narrowed to only who Primary can actually marry (excluding anyone already assigned, or anyone
  // the plan already reveals to be a parent/sibling of Primary).
  const optionsForPrimary = participants.filter((c) => fixedParentIds.has(c.id) && !assignedIds.has(c.id))
  const optionsForSpouse = primary
    ? participants.filter(
        (c) =>
          c.id !== primary.id &&
          !assignedIds.has(c.id) &&
          canMarry(supports, primary, c, activeRoute) &&
          !isFamilyBlocked(primary, c, pairings),
      )
    : []

  function handlePrimaryChange(id: string) {
    setPrimaryId(id)
    // The old spouse pick may no longer be valid for a new Primary — clear it rather than leave a
    // stale, possibly-ineligible selection sitting in state while the dropdown itself goes blank.
    setSpouseId('')
  }

  const familyBlocked = primary && spouse ? isFamilyBlocked(primary, spouse, pairings) : false
  const eligible = primary && spouse ? canMarry(supports, primary, spouse, activeRoute) && !familyBlocked : false
  const sameSex = primary && spouse ? isSameSexPairing(primary, spouse) : false
  const canChild = primary && spouse ? canProduceChild(supports, primary, spouse, activeRoute) : false

  const roles = primary && spouse ? assignParentRoles(primary, spouse) : undefined
  // Only a child the chapter has brought, under the spoiler block (Dwyer waits for his paralogue).
  const resultingChildren = roles ? findChildrenForPair(roles.father.id, roles.mother.id, childCandidates).filter(visible) : []

  // A second-generation unit (Corrin can marry one) only exists once their own fixed parent marries: those of a pairing whose
  // fixed parent isn't paired in this plan yet.
  const fixedParentName = (unit: Character) => charactersById[getFixedParent(unit)?.id ?? '']?.name ?? 'their parent'
  const unpairedSecondGen = (members: Character[]) =>
    members.filter((m) => m.isChild && !resolveChildActualParents(m, pairings))
  const newPairingUnpaired = primary && spouse ? unpairedSecondGen([primary, spouse]) : []

  /** A second-generation parent with their real numbers from their own parents in this plan, or undefined when the plan
   * doesn't pair them yet. Anyone else passes through. */
  function resolvedParent(parent: Character): Character | undefined {
    if (!parent.isChild) return parent
    const fixed = getFixedParent(parent)
    const actual = resolveChildActualParents(parent, pairings)
    if (!fixed || !actual) return undefined
    const variableId = fixed.side === 'father' ? actual.motherId : actual.fatherId
    return resolveSecondGenParent(parent, fixed, withCorrinBuild(charactersById[variableId], corrinBuild), activeRoute)
  }

  function handleClear() {
    setPrimaryId('')
    setSpouseId('')
  }

  function handleAddToPlan() {
    if (!primaryId || !spouseId) return
    addPairing({ characterAId: primaryId, characterBId: spouseId })
    handleClear()
  }

  return (
    <div className="space-y-6">
      <RouteFilter />

      <div className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h3 className="text-base font-semibold text-neutral-100">New Pairing</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={primaryId}
            onChange={(e) => handlePrimaryChange(e.target.value)}
            className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200"
          >
            <option value="">Select Primary…</option>
            {optionsForPrimary.map((c) => (
              <option key={c.id} value={c.id} disabled={c.id === spouseId}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={spouseId}
            onChange={(e) => setSpouseId(e.target.value)}
            disabled={!primary}
            className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200 disabled:opacity-50"
          >
            <option value="">{primary ? 'Select Spouse…' : 'Select a Primary first…'}</option>
            {optionsForSpouse.map((c) => (
              <option key={c.id} value={c.id} disabled={c.id === primaryId}>
                {c.name}
              </option>
            ))}
          </select>
          {primary && !spouse && (
            <p className="text-xs text-neutral-500 sm:col-span-2">
              Showing only characters {primary.name} can marry on the current route.
            </p>
          )}
        </div>

        {primary && spouse && (
          <div className="space-y-3">
            {familyBlocked && (
              <p className="text-sm text-red-400">
                {primary.name} and {spouse.name} are related (parent/child or siblings), so marriage is blocked.
              </p>
            )}
            {!familyBlocked && !eligible && (
              <p className="text-sm text-red-400">
                No S-support (marriage) exists between {primary.name} and {spouse.name} on the{' '}
                {activeRoute === 'all' ? 'selected' : activeRoute} route.
              </p>
            )}
            {eligible && newPairingUnpaired.map((m) => (
              <p key={m.id} className="text-sm text-amber-400">
                {m.name} only exists once {fixedParentName(m)} marries: pair {fixedParentName(m)} in this plan too.
              </p>
            ))}
            {eligible && sameSex && (
              <p className="text-sm text-amber-400">
                {primary.name} and {spouse.name} can marry, but same-sex pairings produce no child.
              </p>
            )}
            {eligible && canChild && roles && (
              <>
                {resultingChildren.length === 0 && (
                  <p className="text-sm text-amber-400">
                    {primary.name} and {spouse.name} do not have a child.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {resultingChildren.map((child) => {
                    // Kana's parent can be second-generation: their real numbers come from their own parents in this plan.
                    const father = resolvedParent(roles.father)
                    const mother = resolvedParent(roles.mother)
                    const unresolved = [roles.father, roles.mother].find((p) => !resolvedParent(p))
                    const result = computeChild({
                      child,
                      father: father ?? roles.father,
                      mother: mother ?? roles.mother,
                      fatherCurrentStats: getBaseStats(father ?? roles.father, activeRoute),
                      motherCurrentStats: getBaseStats(mother ?? roles.mother, activeRoute),
                      level: earliestChildLevel(child.unlockChapter, activeRoute),
                    })
                    const missing = result.hairColorFromId ? 'growths and stats are' : 'growths, stats and hair color are'
                    const warning = unresolved
                      ? `${child.name}'s ${missing} incomplete until ${unresolved.name}'s parents are paired in this plan.`
                      : undefined
                    return <ChildResultCard key={child.id} child={child} result={result} warning={warning} />
                  })}
                </div>
              </>
            )}

            <div className="flex gap-2">
              {eligible && (
                <button
                  type="button"
                  onClick={handleAddToPlan}
                  className="rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                >
                  Add to Plan
                </button>
              )}
              <button
                type="button"
                onClick={handleClear}
                className="rounded-md bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-neutral-700"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}
        {!(primary && spouse) && (primaryId || spouseId) && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-md bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-neutral-700"
          >
            Clear Selection
          </button>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-neutral-100">Current Plan ({pairings.length})</h3>
        {pairings.length === 0 && (
          <p className="text-sm text-neutral-500">No pairings added yet.</p>
        )}
        <div className="space-y-3">
          {pairings.map((p) => {
            const a = charactersById[p.characterAId]
            const b = charactersById[p.characterBId]
            if (!a || !b) return null
            const roles = assignParentRoles(a, b)
            const resultChildren = roles ? findChildrenForPair(roles.father.id, roles.mother.id, childCandidates) : []
            const unpaired = unpairedSecondGen([a, b])
            return (
              <div key={`${p.characterAId}-${p.characterBId}`} className="rounded-lg border border-neutral-800 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-neutral-200">
                    {a.name} × {b.name}
                    {resultChildren.length > 0 && (
                      <span className="ml-2 text-neutral-500">
                        → {resultChildren.map((c) => c.name).join(' & ')}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePairing(p.characterAId, p.characterBId)}
                    className="text-xs text-neutral-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                </div>
                {unpaired.map((m) => (
                  <p key={m.id} className="mt-1 text-xs text-amber-400">
                    {m.name} only exists once {fixedParentName(m)} marries: pair {fixedParentName(m)} in this plan too.
                  </p>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      <PlanManager />
    </div>
  )
}
