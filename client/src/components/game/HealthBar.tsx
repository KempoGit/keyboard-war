/**
 * Propiedades que recibe el componente HealthBar.
 */
interface HealthBarProps {
  /** Puntos de vida (HP) actuales del jugador */
  hp: number
  /** Puntos de vida máximos del jugador (típicamente 10) */
  maxHp: number
  /** Color hexadecimal de la barra de vida */
  color: string
  /** Nombre del jugador que se mostrará encima de la barra */
  label: string
  /** Lado de la pantalla donde se ubica: 'left' (alineado a la izquierda) o 'right' (alineado a la derecha) */
  side: 'left' | 'right'
  /** Cantidad de rondas ganadas en la batalla actual (se dibujarán coronas doradas) */
  roundsWon: number
}

/**
 * Componente de interfaz de usuario bidimensional (UI) que muestra la barra de vida de un luchador,
 * su nombre, sus puntos numéricos de HP y la cantidad de coronas obtenidas (rondas ganadas).
 * 
 * *Detalle de implementación:*
 * - Calcula la fracción de vida `pct` (de 0 a 1).
 * - Utiliza gradientes CSS dinámicos que se orientan dependiendo del parámetro `side`.
 * - Muestra hasta 3 coronas (icono 👑) con opacidad reducida o completa según `roundsWon`.
 */
export function HealthBar({ hp, maxHp, color, label, side, roundsWon }: HealthBarProps) {
  // Porcentaje de vida del jugador (garantizado de no ser menor que 0)
  const pct = Math.max(0, hp / maxHp)


  return (
    <div style={{
      ...styles.container,
      alignItems: side === 'left' ? 'flex-start' : 'flex-end',
    }}>
      <div style={styles.labelRow}>
        <span style={styles.label}>{label}</span>
        <span style={styles.hpText}>{hp}/{maxHp}</span>
      </div>
      <div style={{
        ...styles.barBg,
        direction: side === 'left' ? 'ltr' : 'rtl' as any,
      }}>
        <div
          style={{
            ...styles.barFill,
            width: `${pct * 100}%`,
            background: `linear-gradient(${side === 'left' ? '90deg' : '270deg'}, ${color}, ${color}dd)`,
            boxShadow: `0 0 ${pct > 0.5 ? '12px' : pct > 0.25 ? '8px' : '4px'} ${color}66`,
          }}
        />
      </div>
      <div style={styles.crowns}>
        {Array.from({ length: 3 }, (_, i) => (
          <span
            key={i}
            style={{
              ...styles.crown,
              opacity: i < roundsWon ? 1 : 0.15,
              color: i < roundsWon ? '#ffd700' : '#666',
              textShadow: i < roundsWon ? '0 0 6px rgba(255,215,0,0.5)' : 'none',
            }}
          >
            👑
          </span>
        ))}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'inline-flex',
    flexDirection: 'column',
    width: '40vw',
    height: '10vh',
    minHeight: 90,
    padding: '10px 18px',
    background: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    backdropFilter: 'blur(6px)',
    justifyContent: 'space-between',
    border: '1px solid rgba(255,255,255,0.08)',
  },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  label: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 700,
    textShadow: '0 0 8px rgba(0,0,0,0.9)',
    letterSpacing: 1.5,
  },
  hpText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: 600,
  },
  barBg: {
    width: '100%',
    height: 20,
    background: '#1a1a2e',
    borderRadius: 10,
    overflow: 'hidden',
    border: '2px solid rgba(255,255,255,0.18)',
  },
  barFill: {
    height: '100%',
    borderRadius: 8,
    transition: 'width 0.3s ease, box-shadow 0.3s ease',
  },
  crowns: {
    display: 'flex',
    gap: 4,
    justifyContent: 'flex-start',
  },
  crown: {
    fontSize: 16,
    lineHeight: 1,
    transition: 'all 0.3s ease',
  },
}
