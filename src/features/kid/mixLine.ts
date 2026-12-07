export type LineItem =
  { kind: 'chore'; index: number } | { kind: 'envelope'; index: number }

/**
 * The order on the clothes line. Chores keep their order and so do the
 * envelopes. The first envelope hangs after the first chore, the rest are
 * spread evenly after the chores, and an envelope is never first when there
 * are chores. With more envelopes than chores several hang after one chore.
 * Without chores the envelopes hang alone.
 */
export function mixLine(choreCount: number, envelopeCount: number): LineItem[] {
  const chores = Math.max(0, Math.floor(choreCount))
  const envelopes = Math.max(0, Math.floor(envelopeCount))
  const out: LineItem[] = []
  if (chores === 0) {
    for (let j = 0; j < envelopes; j++) out.push({ kind: 'envelope', index: j })
    return out
  }
  let next = 0
  for (let i = 0; i < chores; i++) {
    out.push({ kind: 'chore', index: i })
    // Envelope j hangs after chore floor(j * chores / envelopes).
    while (next < envelopes && Math.floor((next * chores) / envelopes) === i) {
      out.push({ kind: 'envelope', index: next })
      next++
    }
  }
  return out
}
