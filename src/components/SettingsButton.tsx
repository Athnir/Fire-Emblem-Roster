import { useState } from 'react'
import { AVATAR_GAMES, useAvatarStore, type AvatarGender } from '../state/avatarStore'

/** The app's settings for every game, behind one button in the header: for now the Avatar's gender in each game that has one. */
export function SettingsButton() {
  const [open, setOpen] = useState(false)
  const genders = useAvatarStore((s) => s.genders)
  const setGender = useAvatarStore((s) => s.setGender)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md bg-neutral-800 px-3 py-1.5 text-sm font-medium text-neutral-300 hover:bg-neutral-700"
      >
        Settings
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label="Settings"
            className="max-h-[85vh] w-full max-w-md space-y-4 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-neutral-100">Settings</h3>
              <button type="button" onClick={() => setOpen(false)} className="rounded px-2 py-1 text-neutral-400 hover:text-neutral-200">
                ✕
              </button>
            </div>
            <section className="space-y-2">
              <h4 className="text-sm font-semibold text-neutral-200">The Avatar you play</h4>
              <p className="text-xs text-neutral-500">
                With a gender set, the other one leaves that game's tabs, and so does what only they have: their child, their supports and
                marriages, and in Fates who of Felicia and Jakob joins early. Both stays as it was, with each listed.
              </p>
              <ul className="space-y-2">
                {AVATAR_GAMES.map((g) => (
                  <li key={g.gameId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-neutral-200">
                      {g.name} <span className="text-xs text-neutral-500">({g.game})</span>
                    </span>
                    <select
                      value={genders[g.gameId] ?? ''}
                      onChange={(e) => setGender(g.gameId, (e.target.value || null) as AvatarGender | null)}
                      aria-label={`${g.name}'s gender`}
                      className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-200"
                    >
                      <option value="">Both</option>
                      <option value="M">{g.name} (M)</option>
                      <option value="F">{g.name} (F)</option>
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
