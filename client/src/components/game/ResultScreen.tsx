import { useGameStore } from '../../stores/gameStore'

/**
 * Componente de pantalla de resultados finales (Modal de fin de partida).
 * Se activa cuando la propiedad `resultScreen` de Zustand cambia a 'win' (victoria) o 'lose' (derrota).
 * Muestra las estadísticas finales de la partida (rondas ganadas por cada jugador)
 * y proporciona un botón para reiniciar el estado y regresar al Lobby.
 */
export function ResultScreen() {
  // Suscripción al store global
  const { resultScreen, battle, userId, reset, isSpectator } = useGameStore()

  if (resultScreen === 'none') return null

  const isWin = resultScreen === 'win'
  
  // Obtener estado del jugador actual
  const myState = userId && battle?.players ? battle.players[userId] : null
  
  // Encontrar el ID del oponente
  const opponentId = battle?.playerIds.find((id) => id !== userId)
  // Obtener estado del oponente
  const opponentState = opponentId && battle?.players ? battle.players[opponentId] : null

  // Identificar retador y retado (para espectadores)
  const retadorId = battle?.playerIds[0]
  const retadoId = battle?.playerIds[1]
  const retadorState = retadorId && battle?.players ? battle.players[retadorId] : null
  const retadoState = retadoId && battle?.players ? battle.players[retadoId] : null

  // Textos y estilos para el título
  const titleText = isSpectator ? 'GAME OVER' : (isWin ? 'VICTORY' : 'DEFEAT')
  const titleColor = isSpectator ? '#ffd700' : (isWin ? '#4ade80' : '#e63946')
  const titleShadow = isSpectator
    ? '0 0 40px rgba(255,215,0,0.4), 0 0 80px rgba(255,215,0,0.2)'
    : (isWin
      ? '0 0 40px rgba(74,222,128,0.4), 0 0 80px rgba(74,222,128,0.2)'
      : '0 0 40px rgba(230,57,70,0.4), 0 0 80px rgba(230,57,70,0.2)')
  const borderColor = isSpectator ? '#ffd70066' : (isWin ? '#4ade8066' : '#e6394666')

  // Ganador del match
  const winnerName = battle?.winner && battle?.players[battle.winner]?.username

  return (

    <div style={styles.overlay}>
      <div style={{
        ...styles.modal,
        borderColor: borderColor,
      }}>
        <h1 style={{
          ...styles.title,
          color: titleColor,
          textShadow: titleShadow,
        }}>
          {titleText}
        </h1>
        {isSpectator && winnerName && (
          <p style={{
            color: '#ffd700',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 2,
            margin: '-16px 0 32px 0',
            fontFamily: "'Courier New', monospace",
            textShadow: '0 0 10px rgba(255,215,0,0.3)',
          }}>
            WINNER: {winnerName}
          </p>
        )}
        <div style={styles.stats}>
          {isSpectator ? (
            <>
              <p style={styles.statRow}>
                <span style={styles.statLabel}>{retadorState?.username || 'Player 1'}</span>
                <span style={styles.statValue}>{retadorState?.roundsWon ?? 0}</span>
              </p>
              <p style={styles.statRow}>
                <span style={styles.statLabel}>{retadoState?.username || 'Player 2'}</span>
                <span style={styles.statValue}>{retadoState?.roundsWon ?? 0}</span>
              </p>
            </>
          ) : (
            <>
              <p style={styles.statRow}>
                <span style={styles.statLabel}>You</span>
                <span style={styles.statValue}>{myState?.roundsWon ?? 0}</span>
              </p>
              <p style={styles.statRow}>
                <span style={styles.statLabel}>{opponentState?.username || 'Opponent'}</span>
                <span style={styles.statValue}>{opponentState?.roundsWon ?? 0}</span>
              </p>
            </>
          )}
        </div>
        <button style={styles.button} onClick={() => {
          reset()
          window.location.reload()
        }}>
          BACK TO LOBBY
        </button>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.95) 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },
  modal: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%)',
    border: '2px solid',
    borderRadius: 16,
    padding: '48px 64px',
    textAlign: 'center',
    boxShadow: '0 0 60px rgba(0,0,0,0.6)',
  },
  title: {
    fontSize: 56,
    fontWeight: 900,
    margin: '0 0 32px',
    letterSpacing: 10,
    fontFamily: "'Courier New', monospace",
  },
  stats: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginBottom: 36,
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 40,
    color: '#ccc',
    fontSize: 18,
    fontFamily: "'Courier New', monospace",
  },
  statLabel: {
    fontWeight: 400,
  },
  statValue: {
    fontWeight: 700,
    color: '#fff',
  },
  button: {
    padding: '14px 48px',
    fontSize: 14,
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.2)',
    background: 'linear-gradient(135deg, #1a1a2e, #2a2a4e)',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 600,
    letterSpacing: 3,
    fontFamily: "'Courier New', monospace",
    transition: 'all 0.2s ease',
  },
}
