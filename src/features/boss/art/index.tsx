import { Dammrattekungen } from './Dammrattekungen'
import { Lerklumpen } from './Lerklumpen'
import { Smulfursten } from './Smulfursten'
import { Strumptrollet } from './Strumptrollet'
import type { BossArtProps, BossId } from './types'

export { Dammrattekungen, Lerklumpen, Smulfursten, Strumptrollet }
export type { BossArtProps, BossState } from './types'

export function BossArt({
  bossId,
  ...props
}: BossArtProps & { bossId: BossId }) {
  switch (bossId) {
    case 'smulfursten':
      return <Smulfursten {...props} />
    case 'strumptrollet':
      return <Strumptrollet {...props} />
    case 'lerklumpen':
      return <Lerklumpen {...props} />
    default:
      return <Dammrattekungen {...props} />
  }
}
