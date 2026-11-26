import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StatBlocks } from '../StatBlocks'

// A stat at its cap shows green, as the games show it, with a small "max" beside it (user, 2026-11-26), so the cap doesn't rest on
// the colour alone.
describe('a stat at its cap', () => {
  const html = renderToStaticMarkup(
    <StatBlocks
      stats={['hp', 'str'] as const}
      labels={{ hp: 'HP', str: 'Str' }}
      fmt={(n) => String(n)}
      rows={[{ label: 'Lv 20', values: { hp: 60, str: 31 }, caps: { hp: 60, str: 40 } }]}
    />,
  )

  it('says so beside its number, and only there', () => {
    expect(html.match(/>max</g)?.length).toBe(1)
    expect(html).toContain('60 <span title="At its cap"')
  })

  it('sits under the number on a phone, pinned so it never widens its cell, and beside it from the sm width', () => {
    // The number's span leaves room under it and positions the mark; the mark is out of the flow on a phone, in it from sm up.
    expect(html).toMatch(/<span class="relative [^"]*pb-2\.5 sm:pb-0[^"]*">60 <span/)
    expect(html).toMatch(/class="absolute bottom-0 right-0 [^"]*sm:static sm:inline">max<\/span>/)
    // An uncapped number has no room or mark.
    expect(html).toMatch(/<span class="relative text-right tabular-nums text-neutral-100">31<\/span>/)
  })
})
