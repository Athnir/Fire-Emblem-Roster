import type { ReactNode } from 'react'

/** The tick box above a game's tabs that shows its paid DLC at all (the user's call, 2026-11-26: any paid DLC is off until ticked,
 * what came free stays on), as Engage's Expansion Pass box. */
export function DlcBox({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <div className="border-b border-neutral-800 bg-neutral-900/90 px-6 py-2">
      <label className="flex items-center gap-2 text-sm text-neutral-300">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {children}
      </label>
    </div>
  )
}
