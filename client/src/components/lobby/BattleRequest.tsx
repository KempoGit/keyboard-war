import { useGameStore } from '../../stores/gameStore'
import { api } from '../../services/api'

/**
 * Componente modal que aparece cuando un jugador recibe una invitación de batalla en tiempo real.
 * Permite aceptar o rechazar la solicitud entrante.
 */
export function BattleRequest() {
  // Estado global del almacén de Zustand
  const { pendingRequest, setPendingRequest, setLoading, userId, setBattle, setError } = useGameStore()

  if (!pendingRequest) return null

  /**
   * Procesa la respuesta al desafío de batalla (Aceptar o Rechazar).
   * Llama al endpoint de respuesta en el backend.
   * Si es aceptada, obtiene la información inicial de la batalla y actualiza el store global para iniciar el juego.
   * 
   * @param accept true si acepta la batalla, false para rechazarla.
   */
  const handleRespond = async (accept: boolean) => {
    if (!userId) return
    setLoading(true)
    try {
      const result = await api.respondToBattle(userId, accept)
      if (accept && result.battleId) {
        // Si aceptamos la batalla, obtenemos la información inicial de la batalla creada
        const battle = await api.getBattle(result.battleId)
        // Guardamos la batalla en Zustand, lo que provoca que App.tsx renderice la pantalla de juego
        setBattle(battle)
      }
      // Limpiamos la solicitud de batalla pendiente en el estado local
      setPendingRequest(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (

    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h2 style={styles.title}>BATTLE REQUEST</h2>
        <div style={styles.divider} />
        <p style={styles.text}>
          <span style={styles.challenger}>{pendingRequest.fromUsername}</span>
          <br />
          wants to challenge you!
        </p>
        <div style={styles.buttons}>
          <button style={styles.acceptBtn} onClick={() => handleRespond(true)}>
            ACCEPT
          </button>
          <button style={styles.rejectBtn} onClick={() => handleRespond(false)}>
            REJECT
          </button>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  modal: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%)',
    border: '1px solid rgba(230,57,70,0.3)',
    borderRadius: 16,
    padding: '36px 48px',
    textAlign: 'center',
    boxShadow: '0 0 60px rgba(230,57,70,0.15)',
  },
  title: {
    color: '#e63946',
    fontSize: 22,
    margin: '0 0 12px',
    letterSpacing: 4,
    fontFamily: "'Courier New', monospace",
  },
  divider: {
    width: 40,
    height: 2,
    background: 'rgba(230,57,70,0.3)',
    margin: '0 auto 16px',
  },
  text: {
    color: '#aaa',
    fontSize: 16,
    margin: '0 0 28px',
    lineHeight: 1.8,
    fontFamily: "'Courier New', monospace",
  },
  challenger: {
    color: '#fff',
    fontWeight: 700,
    fontSize: 20,
    letterSpacing: 2,
  },
  buttons: {
    display: 'flex',
    gap: 14,
    justifyContent: 'center',
  },
  acceptBtn: {
    padding: '12px 36px',
    fontSize: 14,
    borderRadius: 10,
    border: '1px solid rgba(74,222,128,0.4)',
    background: 'rgba(74,222,128,0.1)',
    color: '#4ade80',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 3,
    fontFamily: "'Courier New', monospace",
  },
  rejectBtn: {
    padding: '12px 36px',
    fontSize: 14,
    borderRadius: 10,
    border: '1px solid rgba(230,57,70,0.4)',
    background: 'rgba(230,57,70,0.1)',
    color: '#e63946',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 3,
    fontFamily: "'Courier New', monospace",
  },
}
