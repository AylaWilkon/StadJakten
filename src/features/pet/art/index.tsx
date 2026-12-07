import { Bubblis } from './Bubblis'
import { Dammis, type PetArtProps } from './Dammis'
import { Egg } from './Egg'
import { Moppis } from './Moppis'

export { Bubblis, Dammis, Egg, Moppis }
export type { PetArtProps }

const EGG_SCALE = 0.62

export function PetArt({
  species,
  ...props
}: PetArtProps & { species: 'dammis' | 'bubblis' | 'moppis' }) {
  if (props.stage === 0) {
    // Keep the egg about as big as a newly hatched Bebis so hatching feels like
    // growing, not shrinking. The outer box keeps the same footprint as the pet.
    const size = props.size ?? 240
    return (
      <div
        className={props.className}
        style={{
          width: size,
          height: size,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: size * 0.08,
        }}
      >
        <Egg
          color={props.color}
          size={size * EGG_SCALE}
          wobble={props.mood === 'happy'}
        />
      </div>
    )
  }
  if (species === 'bubblis') return <Bubblis {...props} />
  if (species === 'moppis') return <Moppis {...props} />
  return <Dammis {...props} />
}
