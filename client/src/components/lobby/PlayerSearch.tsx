import { useState } from 'react'
import { api } from '../../services/api'
import { useGameStore } from '../../stores/gameStore'
import { useIsMobile } from '../../hooks/useIsMobile'

/**
 * Componente que permite a los jugadores buscar otros usuarios por su nombre de usuario.
 * Si el oponente existe y está en línea, muestra un botón para desafiarlo a una batalla.
 */
export function PlayerSearch() {
  /** Valor actual de la barra de búsqueda (local en el input) */
  const [searchInput, setSearchInput] = useState('')
  const isMobile = useIsMobile()
  
  // Acciones y estados del store global de Zustand
  const { userId, searchResult, setSearchResult, setError, setLoading, loading, setIsSpectator, setBattle } = useGameStore()

  /**
   * Maneja la búsqueda del oponente cuando se envía el formulario.
   * Llama a la API REST de búsqueda del servidor.
   * 
   * @param e Evento de formulario de React.
   */
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (searchInput.trim().length < 2) return

    setLoading(true)
    setError(null)
    try {
      const result = await api.searchUser(searchInput.trim())
      setSearchResult(result)
    } catch (err: any) {
      setError(err.message)
      setSearchResult(null)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Envía una solicitud de batalla (desafío) al jugador encontrado.
   * Esto escribe la solicitud en Firestore para notificar al receptor en tiempo real.
   */
  const handleChallenge = async () => {
    if (!searchResult || !userId) return
    try {
      await api.sendBattleRequest(userId, searchResult.uid)
      setError('Battle request sent!')
    } catch (err: any) {
      setError(err.message)
    }
  }

  /**
   * Se une a la batalla activa del jugador como espectador.
   */
  const handleSpectate = async () => {
    const battleId = (searchResult as any)?.currentBattleId
    if (!battleId) return
    setLoading(true)
    setError(null)
    try {
      const battleData = await api.getBattle(battleId)
      setIsSpectator(true)
      setBattle(battleData)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <form onSubmit={handleSearch} style={styles.form}>
        <div style={styles.inputWrap}>
          <input
            style={styles.input}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="search opponent by email"
            maxLength={64}
          />
        </div>
        <button style={styles.button} type="submit" disabled={loading}>
          {loading ? '...' : 'SEARCH'}
        </button>
      </form>

      {searchResult && (
        <div style={{
          ...styles.result,
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          textAlign: isMobile ? 'center' : 'left',
          gap: isMobile ? 12 : 12,
        }}>
          <div style={{
            ...styles.resultInfo,
            alignItems: isMobile ? 'center' : 'flex-start',
            flex: 1,
            overflow: 'hidden',
          }}>
            <span style={{
              ...styles.resultName,
              fontSize: isMobile ? 14 : 15,
              wordBreak: 'break-all',
            }}>
              {searchResult.username}
            </span>
            <span style={{
              color: '#888',
              fontSize: 10,
              wordBreak: 'break-all',
              marginTop: 2,
              marginBottom: 4,
            }}>
              {searchResult.email}
            </span>
            <span style={{
              ...styles.status,
              color: (searchResult as any).inBattle
                ? '#ffd700'
                : searchResult.online
                ? '#4ade80'
                : '#555',
            }}>
              {(searchResult as any).inBattle
                ? 'IN BATTLE'
                : searchResult.online
                ? 'ONLINE'
                : 'OFFLINE'}
            </span>
          </div>
          {(searchResult as any).inBattle ? (
            <button style={{
              ...styles.spectateBtn,
              marginLeft: isMobile ? '0' : 'auto',
              width: isMobile ? '100%' : 'auto',
            }} onClick={handleSpectate}>
              SPECTATE
            </button>
          ) : (
            searchResult.online && (
              <button style={{
                ...styles.challengeBtn,
                marginLeft: isMobile ? '0' : 'auto',
                width: isMobile ? '100%' : 'auto',
              }} onClick={handleChallenge}>
                CHALLENGE
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    width: '100%',
    maxWidth: 420,
  },
  form: {
    display: 'flex',
    gap: 8,
    width: '100%',
  },
  inputWrap: {
    flex: 1,
  },
  input: {
    width: '100%',
    padding: '12px 18px',
    fontSize: 14,
    borderRadius: 10,
    border: '2px solid rgba(255,255,255,0.08)',
    background: 'rgba(0,0,0,0.3)',
    color: '#fff',
    outline: 'none',
    fontFamily: "'Courier New', monospace",
    letterSpacing: 1,
    transition: 'border-color 0.2s ease',
  },
  button: {
    padding: '12px 24px',
    fontSize: 13,
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'linear-gradient(135deg, #1a1a2e, #2a2a4e)',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 600,
    letterSpacing: 2,
    fontFamily: "'Courier New', monospace",
  },
  result: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 18px',
    background: 'rgba(26,26,46,0.6)',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.06)',
    width: '100%',
  },
  resultInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  resultName: {
    color: '#fff',
    fontWeight: 700,
    letterSpacing: 1,
  },
  status: {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 2,
  },
  challengeBtn: {
    marginLeft: 'auto',
    padding: '8px 20px',
    fontSize: 12,
    borderRadius: 8,
    border: '1px solid rgba(230,57,70,0.4)',
    background: 'rgba(230,57,70,0.15)',
    color: '#e63946',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 2,
    fontFamily: "'Courier New', monospace",
    transition: 'all 0.2s ease',
  },
  spectateBtn: {
    marginLeft: 'auto',
    padding: '8px 20px',
    fontSize: 12,
    borderRadius: 8,
    border: '1px solid rgba(255, 215, 0, 0.4)',
    background: 'rgba(255, 215, 0, 0.15)',
    color: '#ffd700',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 2,
    fontFamily: "'Courier New', monospace",
    transition: 'all 0.2s ease',
  },
}
