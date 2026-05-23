import { Text } from '@react-three/drei'

/**
 * Propiedades recibidas por el componente CenterKey.
 */
interface CenterKeyProps {
  /** Carácter o letra que se debe mostrar flotando en la arena. Si es null, no se dibuja nada */
  character: string | null
  /** Indica si el jugador está penalizado. Si es true, el color cambiará a rojo intenso */
  penalty: boolean
}

/**
 * Componente que muestra la letra gigante flotante en el centro de la arena.
 * Esta letra es el objetivo que el jugador debe presionar en el teclado.
 */
export function CenterKey({ character, penalty }: CenterKeyProps) {
  const color = penalty ? '#e63946' : '#f0c040'

  return (
    <group>
      {/* Pre-calentar el caché de fuentes de Troika SDF con todas las letras posibles para evitar retrasos de renderizado */}
      <Text
        position={[0, -100, 0]}
        fontSize={0.01}
        color="#000000"
        visible={false}
      >
        ABCDEFGHIJKLMNOPQRSTUVWXYZ?
      </Text>

      {character && (
        <group position={[0, 1.2, 1]}>
          <Text
            position={[0, 0, 0]}
            fontSize={1.5}
            color={color}
            anchorX="center"
            anchorY="middle"
            fontWeight={900}
          >
            {character}
          </Text>
        </group>
      )}
    </group>
  )
}
