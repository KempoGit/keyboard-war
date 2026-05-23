/**
 * Propiedades del componente RoundIndicator.
 */
interface RoundIndicatorProps {
  /** Número de rondas ganadas actualmente */
  roundsWon: number
  /** Total máximo de rondas a mostrar (ej: 3) */
  maxRounds: number
}

/**
 * Componente UI que dibuja puntos luminosos circulares que indican el número de victorias.
 * Útil para mostrar visualmente el progreso de la partida en forma de marcadores redondos.
 */
export function RoundIndicator({ roundsWon, maxRounds }: RoundIndicatorProps) {

  return (
    <div style={styles.container}>
      {Array.from({ length: maxRounds }, (_, i) => (
        <span
          key={i}
          style={{
            ...styles.dot,
            background: i < roundsWon ? '#4ade80' : 'rgba(255,255,255,0.1)',
            borderColor: i < roundsWon ? '#4ade80' : 'rgba(255,255,255,0.2)',
            boxShadow: i < roundsWon
              ? '0 0 6px rgba(74,222,128,0.6)'
              : 'none',
          }}
        />
      ))}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    gap: 5,
    justifyContent: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    display: 'inline-block',
    border: '2px solid transparent',
    transition: 'all 0.3s ease',
  },
}
