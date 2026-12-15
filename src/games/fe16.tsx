import { useMemo } from 'react'
import {
  FE16_ABILITIES,
  FE16_ABILITY_CHAINS,
  FE16_AFFECTION,
  FE16_ART_STATS,
  FE16_ARTS,
  FE16_CLASSES,
  FE16_CREST_RATES,
  FE16_CRESTS,
  FE16_JOIN_LEVELS,
  FE16_RANK_REWARDS,
  FE16_SPELL_STATS,
  FE16_SPELLS,
  FE16_SUPPORT_THRESHOLDS,
  FE16_SUPPORTS,
  FE16_TEA,
  FE16_UNITS,
} from '../data/fe16/fe16Units'
import { Fe16Affection } from '../houses/affection'
import { fe16Art } from '../houses/art'
import { artNameOf, type Fe16Data } from '../houses/logic'
import { Fe16BulkViewer } from '../houses/bulk'
import { Fe16Classes } from '../houses/classes'
import { Fe16Planner } from '../houses/planner'
import { Fe16Info, Fe16Roster, Fe16SpoilerBar, Fe16Supports } from '../houses/screens'
import { Fe16SkillPlanner } from '../houses/skills'
import { Fe16Spells } from '../houses/spells'
import { matchSkillIcons } from '../tellius/art'
import { TelliusBulkUpload } from '../tellius/TelliusBulkUpload'
import type { TelliusData } from '../tellius/types'
import { useAvatarGender, withoutUnits } from '../state/avatarStore'
import { DlcBox } from '../components/DlcBox'
import { useFe16Store } from '../houses/store'
import type { GameParts } from './index'

export const FE16_DATA: Fe16Data = {
  gameId: 'fe16',
  units: FE16_UNITS,
  classes: FE16_CLASSES,
  supports: FE16_SUPPORTS,
  rankRewards: FE16_RANK_REWARDS,
  abilities: FE16_ABILITIES,
  arts: FE16_ARTS,
  spells: FE16_SPELLS,
  crests: FE16_CRESTS,
  joinLevels: FE16_JOIN_LEVELS,
  chains: FE16_ABILITY_CHAINS,
  spellStats: FE16_SPELL_STATS,
  affection: FE16_AFFECTION,
  tea: FE16_TEA,
  artStats: FE16_ART_STATS,
  crestRates: FE16_CREST_RATES,
  supportThresholds: FE16_SUPPORT_THRESHOLDS,
}

// The bulk upload matches portraits by unit name: "byleth_male.png" and "byleth_female.png" for the two Byleths.
const UPLOAD_DATA = { gameId: 'fe16', units: FE16_UNITS.map((u) => ({ ...u, name: artNameOf(u) })), skills: {} } as unknown as TelliusData
// Every ability's and combat art's icon, in the folder's "skills", each "+" spelled out (alert_stance_plus.png).
const SKILL_NAMES = [...Object.keys(FE16_ABILITIES), ...Object.keys(FE16_ARTS)]
const UPLOAD_ART = fe16Art(UPLOAD_DATA, SKILL_NAMES)

/** The data with the Byleth the Settings don't play left out, with their supports (the user's call, 2026-11-26), and the paid DLC's
 * units off until its switch is ticked (the user's call, 2026-11-26: any paid DLC off by default, what came free on: Jeritza, a free
 * update's, stays), its classes kept for saved plans but offered nowhere. */
function useFe16Data(): Fe16Data {
  const gender = useAvatarGender('fe16')
  const showDlc = useFe16Store((s) => s.showDlc ?? false)
  return useMemo(() => {
    const hidden = [...(gender ? [gender === 'M' ? 'fe16-byleth-f' : 'fe16-byleth-m'] : []), ...(showDlc ? [] : FE16_DATA.units.filter((u) => u.dlc).map((u) => u.id))]
    const data = hidden.length ? withoutUnits(FE16_DATA, hidden) : FE16_DATA
    return showDlc ? data : { ...data, noDlc: true }
  }, [gender, showDlc])
}

/** The tick box above the tabs: whether the paid DLC shows at all. */
function Fe16DlcBox() {
  const show = useFe16Store((s) => s.showDlc ?? false)
  const setShow = useFe16Store((s) => s.setShowDlc)
  return (
    <DlcBox checked={show} onChange={setShow}>
      Show the paid DLC (Cindered Shadows' Ashen Wolves and its four classes, the Expansion Pass's Anna)
    </DlcBox>
  )
}

const fe16: GameParts = {
  tabs: [
    { id: 'roster', label: 'Roster', component: () => <Fe16Roster data={useFe16Data()} /> },
    { id: 'unit', label: 'Unit Planner', component: () => <Fe16Planner data={useFe16Data()} /> },
    { id: 'supports', label: 'Supports', component: () => <Fe16Supports data={useFe16Data()} /> },
    { id: 'affection', label: 'Affection', component: () => <Fe16Affection data={useFe16Data()} /> },
    { id: 'classes', label: 'Classes', component: () => <Fe16Classes data={useFe16Data()} /> },
    { id: 'skills', label: 'Skill Planner', component: () => <Fe16SkillPlanner data={useFe16Data()} /> },
    { id: 'spells', label: 'Spells', component: () => <Fe16Spells data={useFe16Data()} /> },
    { id: 'viewer', label: 'Bulk Viewer', component: () => <Fe16BulkViewer data={useFe16Data()} /> },
    { id: 'info', label: 'Info', component: () => <Fe16Info data={useFe16Data()} /> },
  ],
  spoiler: "Every tab follows the chapter you're on: units show once they can be yours, the bar names the house until Chapter 12 and the route from it, the Black Eagles' route is asked at the split, and when units leave stays blank.",
  spoilerBar: () => <Fe16SpoilerBar data={useFe16Data()} />,
  banner: Fe16DlcBox,
  bulkUpload: ({ onClose }) => (
    <TelliusBulkUpload
      data={UPLOAD_DATA}
      title="Three Houses"
      onClose={onClose}
      folder={{
        hint: 'Portraits named like "byleth_male.png"; ability and combat art icons in a "skills" folder, named like "alert_stance_plus.png".',
        match: UPLOAD_ART.match,
      }}
      skills={{
        hint: `Files named after each ability and combat art, each "+" as "plus", like "alert_stance_plus.png" (${SKILL_NAMES.length} icons).`,
        match: (files) => matchSkillIcons('fe16', SKILL_NAMES, files),
      }}
    />
  ),
  art: UPLOAD_ART,
}

export default fe16
