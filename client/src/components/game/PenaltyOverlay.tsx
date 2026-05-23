import { useEffect, useState } from 'react'

/**
 * Propiedades que recibe el componente PenaltyOverlay.
 */
interface PenaltyOverlayProps {
  /** Indica si la penalización está activa en el estado global */
  active: boolean
}

/**
 * Componente que muestra una advertencia en pantalla completa ("WRONG! wait 1 second") de color rojo
 * cuando el jugador comete un error de tipeo en el juego.
 * 
 * *Detalle de diseño:*
 * - Utiliza un efecto (`useEffect`) para mantener visible el overlay temporalmente
 *   incluso si el backend desactiva la penalización antes de tiempo, asegurando una retroalimentación visual clara.
 * - Desvanece el overlay cambiando la opacidad con transiciones CSS.
 */
export function PenaltyOverlay({ active }: PenaltyOverlayProps) {
  /** Estado local para controlar si la capa debe dibujarse físicamente en el DOM */
  const [visible, setVisible] = useState(false)

  // Sincronizar el estado visible con la propiedad 'active'
  useEffect(() => {
    if (active) {
      setVisible(true)
      // Ocultar automáticamente un poco antes del segundo (900ms) para una sensación responsiva
      const timer = setTimeout(() => setVisible(false), 900)
      return () => clearTimeout(timer)
    } else {
      setVisible(false)
    }
  }, [active])

  if (!visible && !active) return null


  return (
    <div style={{
      ...styles.overlay,
      opacity: active ? 1 : 0,
    }}>
      <div style={styles.flash} />
      <p style={styles.text}>WRONG!</p>
      <p style={styles.sub}>wait 1 second</p>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
    pointerEvents: 'none',
    transition: 'opacity 0.2s ease',
  },
  flash: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'radial-gradient(ellipse at center, rgba(230,57,70,0.25) 0%, transparent 70%)',
    animation: 'none',
  },
  text: {
    color: '#e63946',
    fontSize: 64,
    fontWeight: 900,
    margin: 0,
    textShadow: '0 0 40px rgba(230,57,70,0.6), 0 0 80px rgba(230,57,70,0.3)',
    letterSpacing: 6,
    fontFamily: "'Courier New', monospace",
    position: 'relative',
  },
  sub: {
    color: '#e63946',
    fontSize: 16,
    margin: '8px 0 0',
    opacity: 0.6,
    letterSpacing: 3,
    textTransform: 'uppercase',
    fontFamily: "'Courier New', monospace",
  },
}
