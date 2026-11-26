import { createContext, useContext } from 'react'
import { heldBack } from '../logic/spoilerText'

/** The spoiler block's test for a note's sentence (src/logic/spoilerText.ts), set by each game's tab; none with the block off. */
export const UnseenContext = createContext<((sentence: string) => boolean) | undefined>(undefined)

/** A note as the spoiler block lets it show: its sentences that name a chapter, unit or route still to come left out. */
export function Held({ text, className }: { text?: string; className?: string }) {
  const unseen = useContext(UnseenContext)
  const shown = heldBack(text, unseen)
  return shown ? <div className={className}>{shown}</div> : null
}

/** The same for text a component builds itself. */
export function useHeld(): (text?: string) => string {
  const unseen = useContext(UnseenContext)
  return (text) => heldBack(text, unseen)
}
