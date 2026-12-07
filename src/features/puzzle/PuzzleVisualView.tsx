import {
  NumberLine,
  PictureGroups,
  PicturePattern,
  PictureRows,
  TakeAway,
  TenFrame,
} from '../../components/puzzle'
import type { PuzzleVisual } from '../../lib/puzzles/types'

/** Every PuzzleVisual type, drawn by the shared puzzle components. */
export function PuzzleVisualView({
  visual,
  label,
}: {
  visual: PuzzleVisual
  label: string
}) {
  switch (visual.type) {
    case 'groups':
      return (
        <PictureGroups
          groups={visual.groups}
          picture={visual.picture}
          labels={visual.labels}
          op={visual.op}
          label={label}
        />
      )
    case 'takeaway':
      return (
        <TakeAway
          total={visual.total}
          removed={visual.removed}
          picture={visual.picture}
          label={label}
        />
      )
    case 'frame':
      return (
        <TenFrame filled={visual.filled} added={visual.added} label={label} />
      )
    case 'numberline':
      return (
        <NumberLine
          from={visual.from}
          to={visual.to}
          marks={visual.marks}
          jumps={visual.jumps}
          label={label}
        />
      )
    case 'pattern':
      return <PicturePattern items={visual.items} label={label} />
    case 'rows':
      return (
        <PictureRows
          rows={visual.rows}
          perRow={visual.perRow}
          picture={visual.picture}
          label={label}
        />
      )
    default: {
      const unreachable: never = visual
      return unreachable
    }
  }
}
