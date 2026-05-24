import { useEffect, useRef, useState } from 'react'
import { UsernameInput } from './UsernameInput'
import { PlayerSearch } from './PlayerSearch'
import { BattleRequest } from './BattleRequest'
import { useGameStore } from '../../stores/gameStore'
import { api } from '../../services/api'
import { onSnapshot, doc } from 'firebase/firestore'
import { db, auth, signOut } from '../../services/firebase'
import { useIsMobile } from '../../hooks/useIsMobile'

/**
 * Componente de página principal del Lobby (Sala de espera).
 * Controla el ciclo de vida de la conexión del usuario:
 * 1. Restaura sesiones guardadas localmente.
 * 2. Registra al usuario como "online".
 * 3. Se suscribe en tiempo real a su documento en Firestore para recibir solicitudes de batalla.
 * 4. Mantiene un intervalo de "latidos" (heartbeat) para evitar que la sesión expire.
 * 5. Envía una señal "offline" al cerrar la pestaña utilizando `navigator.sendBeacon`.
 */
export function LobbyPage() {
  const { userId, username, error, battle, setPendingRequest, setUserId, setUsername, setBattle } = useGameStore()
  const isMobile = useIsMobile()

  /** Lista de líderes del ranking (Top 10) */
  const [leaderboard, setLeaderboard] = useState<{ uid: string; username: string; email: string; points: number }[]>([])

  /** Referencia para asegurar que la sesión solo se restaure una vez al montar el componente */
  const restoredRef = useRef(false)

  /**
   * Cierra la sesión activa del jugador, actualizando su estado online
   * a offline en el servidor y limpiando los datos de Firebase Auth y localStorage.
   */
  const handleLogout = async () => {
    try {
      if (userId) {
        await api.setOnline(userId, false)
      }
      await signOut(auth)
      localStorage.removeItem('kb_userId')
      localStorage.removeItem('kb_username')
      setUserId('')
      setUsername('')
      // Recargar la ventana para limpiar el estado global de la app
      window.location.reload()
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  // EFECTO 1: Carga la sesión guardada desde localStorage al iniciar la aplicación
  useEffect(() => {
    if (restoredRef.current) return
    restoredRef.current = true

    const savedId = localStorage.getItem('kb_userId')
    const savedName = localStorage.getItem('kb_username')
    if (savedId && savedName) {
      setUserId(savedId)
      setUsername(savedName)
    }
  }, [setUserId, setUsername])

  // EFECTO 2: Gestiona la comunicación activa del usuario conectado con Firebase y la API
  useEffect(() => {
    if (!userId) return

    let prevBattleId: string | null = null

    // Marcar al usuario como conectado en la base de datos
    api.setOnline(userId, true)

    // Escuchar cambios en tiempo real en el documento del usuario de Firestore
    const unsub = onSnapshot(doc(db, 'users', userId), async (snap) => {
      const data = snap.data()
      if (!data) return

      // Si hay una solicitud de desafío entrante de otro usuario, mostrar el modal de BattleRequest
      if (data.pendingRequest && data.pendingRequest.fromId !== userId) {
        setPendingRequest({
          fromId: data.pendingRequest.fromId,
          fromUsername: data.pendingRequest.fromUsername,
        })
      }

      // Si el usuario es ingresado a una batalla (porque aceptó o el otro aceptó), cargar los datos e iniciar
      const currentBattleId = data.currentBattleId || null
      if (currentBattleId && currentBattleId !== prevBattleId) {
        prevBattleId = currentBattleId
        try {
          const battleData = await api.getBattle(currentBattleId)
          setBattle(battleData)
        } catch (err) {
          console.error('Failed to load battle:', err)
        }
      }
    })

    // Enviar un latido (heartbeat) al servidor REST cada 30 segundos para mantener la sesión online
    const heartbeatInterval = setInterval(() => {
      api.heartbeat(userId).catch(() => { })
    }, 30000)

    // Al cerrar la pestaña o recargar, avisar inmediatamente al servidor para desconectarse.
    // sendBeacon garantiza que la petición HTTP se complete incluso si la pestaña se cierra instantáneamente.
    const handleBeforeUnload = () => {
      const url = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/users/${userId}/online`
        : `/api/users/${userId}/online`
      navigator.sendBeacon(url, JSON.stringify({ online: false }))
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    // FUNCIÓN DE LIMPIEZA: Se ejecuta al desmontar el componente (o si cambia userId).
    // Evita fugas de memoria limpiando listeners e intervalos abiertos.
    return () => {
      unsub()
      clearInterval(heartbeatInterval)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [userId, setPendingRequest, setBattle])

  // EFECTO 3: Carga la tabla de clasificación de los 10 mejores jugadores y realiza un polling periódico
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await api.getLeaderboard()
        setLeaderboard(data)
      } catch (err) {
        console.error('Failed to load leaderboard:', err)
      }
    }

    fetchLeaderboard()
    const interval = setInterval(fetchLeaderboard, 15000) // Polling cada 15 segundos

    return () => clearInterval(interval)
  }, [])


  if (!username || !userId) {
    return (
      <div style={{
        ...styles.container,
        padding: isMobile ? '24px 12px' : '40px 20px',
      }}>
        <UsernameInput />
        {error && <p style={styles.error}>{error}</p>}
      </div>
    )
  }

  if (battle) return null

  return (
    <div style={{
      ...styles.container,
      padding: isMobile ? '24px 12px' : '40px 20px',
    }}>
      <div style={{
        ...styles.lobbyLayout,
        gap: isMobile ? 24 : 48,
      }}>
        {/* PANEL PRINCIPAL (BÚSQUEDA Y ACCIONES) */}
        <div style={styles.mainPanel}>
          <h1 style={{
            ...styles.title,
            fontSize: isMobile ? 24 : 32,
            letterSpacing: isMobile ? 4 : 6,
          }}>KEYBOARD WAR</h1>
          <p style={styles.welcome}>
            welcome, <span style={styles.username}>{username}</span>
            <button onClick={handleLogout} style={styles.logoutBtn}>LOGOUT</button>
          </p>
          <PlayerSearch />
          <BattleRequest />
          {error && <p style={styles.error}>{error}</p>}
        </div>

        {/* PANEL LATERAL (TOP 10 LEADERBOARD) */}
        <div style={{
          ...styles.leaderboardPanel,
          width: isMobile ? '100%' : 320,
          maxWidth: isMobile ? 420 : 'none',
          padding: isMobile ? '16px 20px' : '24px 32px',
        }}>
          <h2 style={styles.leaderboardTitle}>TOP 10 FIGHTERS</h2>
          <div style={styles.leaderboardList}>
            {leaderboard.length === 0 ? (
              <p style={styles.emptyLeaderboard}>No fighters recorded yet</p>
            ) : (
              leaderboard.map((player, index) => (
                <div key={player.uid} style={styles.leaderboardItem}>
                  <span style={styles.rank}>#{index + 1}</span>
                  <div style={styles.rankInfo}>
                    <span style={styles.rankName}>{player.username}</span>
                    <span style={styles.rankEmail}>{player.email}</span>
                  </div>
                  <span style={styles.rankPoints}>{player.points} pts</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'radial-gradient(ellipse at center, #1a1a2e 0%, #0f0f1a 100%)',
    fontFamily: "'Courier New', monospace",
  },
  lobbyLayout: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
    width: '100%',
    maxWidth: 960,
  },
  mainPanel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    flex: 1,
    minWidth: 300,
    width: '100%',
  },
  title: {
    fontWeight: 900,
    color: '#fff',
    textShadow: '0 0 20px rgba(230,57,70,0.4)',
    margin: 0,
  },
  welcome: {
    color: '#666',
    fontSize: 14,
    margin: 0,
    letterSpacing: 1,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  username: {
    color: '#457b9d',
    fontWeight: 700,
  },
  error: {
    color: '#e63946',
    fontSize: 13,
    margin: '4px 0',
    textShadow: '0 0 8px rgba(230,57,70,0.3)',
  },
  logoutBtn: {
    padding: '4px 12px',
    fontSize: 10,
    fontWeight: 700,
    borderRadius: 6,
    border: '1px solid rgba(230,57,70,0.35)',
    background: 'transparent',
    color: '#e63946',
    cursor: 'pointer',
    letterSpacing: 1,
    fontFamily: "'Courier New', monospace",
    transition: 'all 0.2s ease',
  },
  leaderboardPanel: {
    background: 'rgba(26,26,46,0.5)',
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.06)',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    backdropFilter: 'blur(8px)',
  },
  leaderboardTitle: {
    fontSize: 16,
    fontWeight: 900,
    color: '#ffd700',
    letterSpacing: 3,
    textAlign: 'center',
    margin: 0,
    textShadow: '0 0 15px rgba(255,215,0,0.3)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    paddingBottom: 12,
  },
  leaderboardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  leaderboardItem: {
    display: 'flex',
    alignItems: 'center',
    fontSize: 13,
    fontFamily: "'Courier New', monospace",
    borderBottom: '1px dashed rgba(255,255,255,0.03)',
    paddingBottom: 6,
  },
  rank: {
    color: '#e63946',
    fontWeight: 700,
    width: 32,
  },
  rankInfo: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  rankName: {
    color: '#ccc',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  rankEmail: {
    color: '#666',
    fontSize: 9,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    marginTop: 2,
  },
  rankPoints: {
    color: '#4ade80',
    fontWeight: 700,
  },
  emptyLeaderboard: {
    color: '#666',
    fontSize: 12,
    textAlign: 'center',
    margin: '20px 0',
  },
}
