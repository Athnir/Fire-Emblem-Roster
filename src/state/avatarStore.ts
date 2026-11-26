import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** The Avatar played as: a man or a woman. */
export type AvatarGender = 'M' | 'F'

/**
 * The games whose Avatar is a man or a woman, each listed as two units until a gender is set (the user's call, 2026-11-26): set,
 * the other gender's unit leaves every tab, and so does what goes with them (the other Kana or Morgan, the supports and marriages
 * only the other gender has; in Fates, Felicia's and Jakob's join chapters and Dwyer's).
 */
export const AVATAR_GAMES: { gameId: string; name: string; game: string }[] = [
  { gameId: 'fe12', name: 'Kris', game: 'New Mystery of the Emblem' },
  { gameId: 'fe13', name: 'Robin', game: 'Awakening' },
  { gameId: 'fates', name: 'Corrin', game: 'Fates' },
  { gameId: 'fe16', name: 'Byleth', game: 'Three Houses' },
  { gameId: 'fe17', name: 'Alear', game: 'Engage' },
]

interface AvatarState {
  /** By game: the gender set (none: both listed). */
  genders: Record<string, AvatarGender>
  setGender: (gameId: string, gender: AvatarGender | null) => void
}

/** The Avatar's gender per game, kept on the device. The key's `fe-roster-` prefix puts it in the backup. */
export const useAvatarStore = create<AvatarState>()(
  persist(
    (set) => ({
      genders: {},
      setGender: (gameId, gender) =>
        set((state) => {
          const genders = { ...state.genders }
          if (gender === null) delete genders[gameId]
          else genders[gameId] = gender
          return { genders }
        }),
    }),
    { name: 'fe-roster-avatar' },
  ),
)

/** The Avatar's gender set for a game (undefined: both listed). */
export function useAvatarGender(gameId: string): AvatarGender | undefined {
  return useAvatarStore((s) => s.genders[gameId])
}

/** The data without the units `hidden` names: its units, and the supports that pair one of them (a unit's own list too). */
export function withoutUnits<T extends { units: { id: string }[]; supports?: { a: string; b: string }[] }>(data: T, hidden: string[]): T {
  if (hidden.length === 0) return data
  const gone = new Set(hidden)
  return {
    ...data,
    units: data.units
      .filter((u) => !gone.has(u.id))
      .map((u) => {
        const own = (u as { supports?: { partner: string }[] }).supports
        return own ? { ...u, supports: own.filter((s) => !gone.has(s.partner)) } : u
      }),
    ...(data.supports ? { supports: data.supports.filter((s) => !gone.has(s.a) && !gone.has(s.b)) } : {}),
  }
}
