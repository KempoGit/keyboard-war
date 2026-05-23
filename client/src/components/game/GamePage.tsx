import { useEffect, useRef, useCallback, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { api } from '../../services/api'
import { useGameStore } from '../../stores/gameStore'
import { useKeyboard } from '../../hooks/useKeyboard'
import { useIsMobile } from '../../hooks/useIsMobile'
import { Arena } from './Arena'
import { Fighter } from './Fighter'
import { CenterKey } from './CenterKey'
import { HealthBar } from './HealthBar'
import { PenaltyOverlay } from './PenaltyOverlay'
import { ResultScreen } from './ResultScreen'
import type { Battle } from '../../types'

/**
 * Componente principal de la pantalla de juego.
 * Gestiona todo el bucle de la batalla activa:
 * 
 * 1. **Suscripción en tiempo real (Firestore):** Escucha los cambios del documento de la batalla.
 *    Sincroniza HP, secuencia de letras, rondas ganadas y determina si hay ganadores o penalizaciones de tiempo.
 * 2. **Captura de Teclado:** Utiliza el hook `useKeyboard` para enviar las teclas presionadas a la API del servidor.
 * 3. **Gestión de Animaciones:** Activa estados temporales de ataque (`playerAttacking`, `opponentAttacking`)
 *    cuando detecta cambios en el índice de secuencia de los luchadores.
 * 4. **Interfaz 3D:** Envuelve la arena (`Arena`), los luchadores (`Fighter`) y la tecla central (`CenterKey`)
 *    dentro del contenedor `<Canvas>` de React Three Fiber.
 */
export function GamePage() {
  // Extraer estado global y mutadores de Zustand
  const {
    battle, setBattle, userId,
    currentKey, setCurrentKey, inPenalty, setInPenalty,
    setPenaltyEnd, penaltyEnd, setResultScreen,
    resultScreen, isSpectator, reset,
  } = useGameStore()

  /** Estado local para activar la animación de golpe del luchador del jugador actual */
  const [playerAttacking, setPlayerAttacking] = useState(false)
  /** Estado local para activar la animación de golpe del luchador del oponente */
  const [opponentAttacking, setOpponentAttacking] = useState(false)

  // Estados locales para controlar la cinemática e interfaz de transición de ronda
  const [transitionPhase, setTransitionPhase] = useState<'none' | 'winner' | 'ready' | 'fight'>('none')
  const [transitionText, setTransitionText] = useState('')
  const [knockedDownPlayerId, setKnockedDownPlayerId] = useState<string | null>(null)

  const isMobile = useIsMobile()
  const [cameraZ, setCameraZ] = useState(9)
  const [cameraY, setCameraY] = useState(5)
  const hiddenInputRef = useRef<HTMLInputElement>(null)
  const [isInputFocused, setIsInputFocused] = useState(false)
  
  /** 
   * Referencia mutable que almacena los datos de la batalla.
   * Evita problemas de "closures obsoletas" (stale closures) en la callback asíncrona de pulsación.
   */
  const battleRef = useRef(battle)
  battleRef.current = battle
  
  /** Referencia mutable para seguir la pista del progreso del oponente y animarlo cuando avance */
  const prevOpponentIndex = useRef(0)
  const prevRetadorIndex = useRef(0)
  const prevRetadoIndex = useRef(0)

  // Identificar los roles en la batalla
  const isRetador = userId === battle?.playerIds[0]
  const retadorId = battle?.playerIds[0]
  const retadoId = battle?.playerIds[1]

  // Ajustar cámara responsiva según orientación de pantalla
  useEffect(() => {
    const handleResize = () => {
      const isPortrait = window.innerWidth < window.innerHeight
      if (isPortrait) {
        setCameraZ(15) // Alejamos más la cámara (antes 13)
        setCameraY(8)  // La elevamos más para ver desde arriba (antes 5.8)
      } else {
        setCameraZ(9)
        setCameraY(5)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])


  useEffect(() => {
    if (!battle?.id) return

    const unsub = onSnapshot(doc(db, 'battles', battle.id), (snap) => {
      const data = { id: snap.id, ...snap.data() } as Battle
      setBattle(data)

      const myId = useGameStore.getState().userId
      const isSpec = useGameStore.getState().isSpectator

      const rId = data.playerIds[0]
      const rdId = data.playerIds[1]
      const rState = data.players[rId]
      const rdState = data.players[rdId]

      if (isSpec) {
        if (rState && rState.currentIndex > prevRetadorIndex.current) {
          prevRetadorIndex.current = rState.currentIndex
          setPlayerAttacking(true)
          setTimeout(() => setPlayerAttacking(false), 400)
        }
        if (rdState && rdState.currentIndex > prevRetadoIndex.current) {
          prevRetadoIndex.current = rdState.currentIndex
          setOpponentAttacking(true)
          setTimeout(() => setOpponentAttacking(false), 400)
        }
        if (data.status === 'finished' && data.winner) {
          setResultScreen('lose')
        }
      } else {
        if (!myId) return
        const myState = data.players[myId]
        const oppId = data.playerIds.find((id) => id !== myId)
        const oppState = oppId ? data.players[oppId] : undefined

        if (myState) {
          const key = data.sequence?.[myState.currentIndex] || null
          setCurrentKey(key)

          if (myState.penaltyUntil && Date.now() < myState.penaltyUntil) {
            setInPenalty(true)
            setPenaltyEnd(myState.penaltyUntil)
          } else {
            setInPenalty(false)
            setPenaltyEnd(null)
          }
        }

        if (oppState && oppState.currentIndex > prevOpponentIndex.current) {
          prevOpponentIndex.current = oppState.currentIndex
          setOpponentAttacking(true)
          setTimeout(() => setOpponentAttacking(false), 400)
        }

        if (data.status === 'finished' && data.winner) {
          setResultScreen(data.winner === myId ? 'win' : 'lose')
        }
      }
    })

    return () => unsub()
  }, [battle?.id, setBattle, setCurrentKey, setInPenalty, setPenaltyEnd, setResultScreen])

  const sendKeyPress = useCallback(async (key: string) => {
    if (!battleRef.current || !userId || resultScreen !== 'none') return
    try {
      const result = await api.keyPress(battleRef.current.id, userId, key)
      if (result.success) {
        setPlayerAttacking(true)
        setTimeout(() => setPlayerAttacking(false), 400)
      }
    } catch (err) {
      console.error('Keypress error:', err)
    }
  }, [userId, resultScreen])

  const handleHiddenInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase()
    if (val.length > 0) {
      const char = val[val.length - 1]
      if (char >= 'A' && char <= 'Z') {
        sendKeyPress(char)
      }
      if (hiddenInputRef.current) {
        hiddenInputRef.current.value = ''
      }
    }
  }, [sendKeyPress])

  const focusHiddenInput = useCallback(() => {
    if (hiddenInputRef.current) {
      hiddenInputRef.current.focus()
    }
  }, [])

  const handleContainerClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (
      target.tagName === 'BUTTON' || 
      target.closest('button') || 
      target.closest('[data-no-focus="true"]')
    ) {
      return
    }
    if (isMobile && !isSpectator && resultScreen === 'none') {
      focusHiddenInput()
    }
  }, [isMobile, isSpectator, resultScreen, focusHiddenInput])

  useKeyboard({
    onKeyPress: sendKeyPress,
    enabled: !isSpectator && !inPenalty && resultScreen === 'none' && transitionPhase === 'none'
  })

  useEffect(() => {
    if (!penaltyEnd) return
    const remaining = penaltyEnd - Date.now()
    if (remaining <= 0) {
      setInPenalty(false)
      setPenaltyEnd(null)
      return
    }
    const timer = setTimeout(() => {
      setInPenalty(false)
      setPenaltyEnd(null)
    }, remaining)
    return () => clearTimeout(timer)
  }, [penaltyEnd, setInPenalty, setPenaltyEnd])

  // Referencias para rastrear el progreso y cambios de las rondas
  const lastRoundRef = useRef<number | undefined>(undefined)
  const lastRoundsWonRef = useRef<Record<string, number>>({})
  const transitionTimeouts = useRef<any[]>([])

  const clearTransitionTimeouts = useCallback(() => {
    transitionTimeouts.current.forEach((t) => clearTimeout(t))
    transitionTimeouts.current = []
  }, [])

  useEffect(() => {
    return () => {
      clearTransitionTimeouts()
    }
  }, [clearTransitionTimeouts])

  useEffect(() => {
    prevOpponentIndex.current = 0
    prevRetadorIndex.current = 0
    prevRetadoIndex.current = 0
  }, [battle?.currentRound])

  useEffect(() => {
    if (!battle) return

    // Inicializar referencias en la carga inicial de la batalla
    if (lastRoundRef.current === undefined) {
      lastRoundRef.current = battle.currentRound
      const initialRoundsWon: Record<string, number> = {}
      for (const id of battle.playerIds) {
        initialRoundsWon[id] = battle.players[id]?.roundsWon || 0
      }
      lastRoundsWonRef.current = initialRoundsWon
      return
    }

    // Si se incrementa el número de ronda activa (transición de round)
    if (battle.currentRound > lastRoundRef.current) {
      const oldRound = lastRoundRef.current
      lastRoundRef.current = battle.currentRound

      let winnerId: string | null = null
      let loserId: string | null = null

      // Identificar quién ganó la ronda anterior por incremento de roundsWon
      for (const id of battle.playerIds) {
        const prevWon = lastRoundsWonRef.current[id] || 0
        const currWon = battle.players[id]?.roundsWon || 0
        if (currWon > prevWon) {
          winnerId = id
        }
      }

      // Actualizar el historial en la referencia local
      for (const id of battle.playerIds) {
        lastRoundsWonRef.current[id] = battle.players[id]?.roundsWon || 0
      }

      if (winnerId) {
        loserId = battle.playerIds.find((id) => id !== winnerId) || null
      }

      // Solo iniciamos la transición cinemática si no es el fin del juego definitivo
      if (battle.status !== 'finished') {
        if (winnerId && loserId) {
          clearTransitionTimeouts()

          // Activar caída del perdedor
          setKnockedDownPlayerId(loserId)
          setTransitionPhase('winner')
          
          const winnerName = battle.players[winnerId]?.username || 'Opponent'
          setTransitionText(`ROUND ${oldRound} WINNER: ${winnerName}`)

          // 1. Mostrar Ganador por 2.5s (durante este tiempo el personaje cae y se levanta)
          const t1 = setTimeout(() => {
            setTransitionPhase('ready')
            setTransitionText('Ready?')

            // 2. Mostrar "Ready?" por 1.2s
            const t2 = setTimeout(() => {
              setTransitionPhase('fight')
              setTransitionText('Fight!')

              // 3. Mostrar "Fight!" por 1.0s y reactivar todo
              const t3 = setTimeout(() => {
                setTransitionPhase('none')
                setTransitionText('')
                setKnockedDownPlayerId(null)
              }, 1000)

              transitionTimeouts.current.push(t3)
            }, 1200)

            transitionTimeouts.current.push(t2)
          }, 2500)

          transitionTimeouts.current.push(t1)
        }
      }
    }
  }, [battle, clearTransitionTimeouts])

  const myState = userId && battle?.players ? battle.players[userId] : undefined
  const retadorState = retadorId && battle?.players ? battle.players[retadorId] : undefined
  const retadoState = retadoId && battle?.players ? battle.players[retadoId] : undefined

  if (!battle || (!isSpectator && !myState) || !retadorState || !retadoState) {
    return (
      <div style={styles.loading}>
        <p>Loading battle...</p>
      </div>
    )
  }

  const currentKeyChar = isSpectator
    ? (battle.sequence?.[retadorState?.currentIndex || 0] || '?')
    : (currentKey || '?')

  return (
    <div style={styles.container} onClick={handleContainerClick}>
      <PenaltyOverlay active={inPenalty} />
      <ResultScreen />

      <div style={styles.topBar}>
        <div style={styles.leftSection}>
          <HealthBar
            hp={retadorState.hp}
            maxHp={10}
            color="#457b9d"
            label={retadorState.username}
            side="left"
            roundsWon={retadorState.roundsWon || 0}
          />
        </div>

        <div style={styles.centerInfo}>
          <div style={styles.roundLabel}>ROUND {battle.currentRound}</div>
          {isSpectator && <div style={styles.spectatorBadge}>SPECTATOR</div>}
          <div style={styles.vsBadge}>VS</div>
        </div>

        <div style={styles.rightSection}>
          <HealthBar
            hp={retadoState.hp}
            maxHp={10}
            color="#e63946"
            label={retadoState.username}
            side="right"
            roundsWon={retadoState.roundsWon || 0}
          />
        </div>
      </div>

      <Canvas
        camera={{ position: [0, cameraY, cameraZ], fov: 45 }}
        key={`${cameraY}-${cameraZ}`} // Fuerza la actualización de la cámara
        style={styles.canvas}
      >
        <color attach="background" args={['#a2c8ec']} />
        <fog attach="fog" args={['#a2c8ec', 8, 22]} />
        <Arena />
        <Fighter
          position={[-3, 0, 0]}
          color="#457b9d"
          hp={retadorState.hp}
          isRetador={true}
          isAttacking={
            isSpectator ? playerAttacking : (isRetador ? playerAttacking : opponentAttacking)
          }
          isKnockedDown={knockedDownPlayerId === retadorId}
        />
        <Fighter
          position={[3, 0, 0]}
          color="#e63946"
          hp={retadoState.hp}
          isRetador={false}
          isAttacking={
            isSpectator ? opponentAttacking : (isRetador ? opponentAttacking : playerAttacking)
          }
          isKnockedDown={knockedDownPlayerId === retadoId}
        />
        {transitionPhase === 'none' && (
          <CenterKey character={currentKeyChar} penalty={inPenalty} />
        )}
      </Canvas>

      {/* OVERLAY DE CINEMÁTICA Y TEXTO DE TRANSICIÓN */}
      {transitionPhase !== 'none' && (
        <div style={styles.transitionOverlay}>
          <div
            className={
              transitionPhase === 'winner'
                ? 'transition-winner'
                : transitionPhase === 'ready'
                ? 'transition-ready'
                : 'transition-fight'
            }
            style={{
              ...styles.transitionBox,
              color:
                transitionPhase === 'winner'
                  ? '#ffffff'
                  : transitionPhase === 'ready'
                  ? '#ffd700'
                  : '#4ade80',
              textShadow:
                transitionPhase === 'winner'
                  ? '0 0 20px rgba(255,255,255,0.4)'
                  : transitionPhase === 'ready'
                  ? '0 0 35px rgba(255,215,0,0.6)'
                  : '0 0 45px rgba(74,222,128,0.7)',
            }}
          >
            {transitionPhase === 'winner' ? (
              <>
                <div style={styles.winnerLabel}>ROUND ENDED</div>
                <div style={styles.winnerName}>{transitionText}</div>
              </>
            ) : (
              <span style={{ fontSize: '5rem', display: 'block' }}>{transitionText}</span>
            )}
          </div>
        </div>
      )}

      {isSpectator && (
        <button style={styles.leaveBtn} onClick={() => {
          reset()
          window.location.reload()
        }}>
          LEAVE SPECTATOR
        </button>
      )}

      {/* BANNER DE ESTADO DEL TECLADO PARA MÓVILES */}
      {isMobile && !isSpectator && resultScreen === 'none' && (
        <div 
          onClick={focusHiddenInput}
          style={{
            ...styles.keyboardStatusBanner,
            bottom: isInputFocused ? 16 : 184,
            borderColor: isInputFocused ? '#4ade80' : '#e63946',
            boxShadow: isInputFocused 
              ? '0 0 15px rgba(74, 222, 128, 0.25)' 
              : '0 0 15px rgba(230, 57, 70, 0.25)',
          }}
        >
          <span className={isInputFocused ? '' : 'blink-animation'} style={{
            ...styles.statusDot,
            background: isInputFocused ? '#4ade80' : '#e63946',
            boxShadow: isInputFocused 
              ? '0 0 8px #4ade80' 
              : '0 0 8px #e63946',
          }} />
          <span style={{
            color: isInputFocused ? '#4ade80' : '#ffb3b8',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 2,
          }}>
            {isInputFocused 
              ? 'TECLADO MÓVIL ACTIVO - ESCRIBE AQUÍ' 
              : 'TOCA PARA ABRIR EL TECLADO DEL TELÉFONO'}
          </span>
        </div>
      )}

      {/* TECLADO VIRTUAL DE NEÓN PARA MÓVILES */}
      {isMobile && !isSpectator && resultScreen === 'none' && !isInputFocused && (
        <div style={styles.virtualKeyboard} data-no-focus="true">
          {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, rIdx) => (
            <div key={rIdx} style={styles.keyboardRow}>
              {row.split('').map((char) => {
                const isTarget = char === currentKeyChar
                const enabled = !inPenalty && transitionPhase === 'none'
                
                return (
                  <button
                    key={char}
                    onClick={() => {
                      if (enabled) {
                        sendKeyPress(char)
                      }
                    }}
                    disabled={!enabled}
                    style={{
                      ...styles.keyButton,
                      borderColor: inPenalty 
                        ? 'rgba(230, 57, 70, 0.4)' 
                        : isTarget 
                        ? '#ffd700' 
                        : 'rgba(255, 255, 255, 0.12)',
                      color: inPenalty 
                        ? '#e63946' 
                        : isTarget 
                        ? '#ffd700' 
                        : '#ccc',
                      background: inPenalty 
                        ? 'rgba(230, 57, 70, 0.08)' 
                        : isTarget 
                        ? 'rgba(255, 215, 0, 0.15)' 
                        : 'rgba(0, 0, 0, 0.45)',
                      boxShadow: isTarget && !inPenalty 
                        ? '0 0 15px rgba(255, 215, 0, 0.35)' 
                        : 'none',
                    }}
                  >
                    {char}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* Input oculto para recibir tecleo en móviles */}
      {isMobile && !isSpectator && resultScreen === 'none' && (
        <input
          ref={hiddenInputRef}
          type="text"
          value=""
          onChange={handleHiddenInputChange}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
          style={styles.hiddenInput}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: '100vw',
    height: '100vh',
    position: 'relative',
    background: '#0f0f1a',
    overflow: 'hidden',
  },
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  loading: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0f0f1a',
    color: '#fff',
    fontFamily: "'Courier New', monospace",
    fontSize: 24,
  },
  topBar: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '10px 16px',
    pointerEvents: 'none',
  },
  leftSection: {
    flex: 1,
    display: 'flex',
    justifyContent: 'flex-start',
  },
  rightSection: {
    flex: 1,
    display: 'flex',
    justifyContent: 'flex-end',
  },
  centerInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    paddingTop: 6,
    minWidth: 60,
  },
  roundLabel: {
    color: '#888',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 3,
    textShadow: '0 0 10px rgba(0,0,0,0.9)',
  },
  vsBadge: {
    color: '#555',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 2,
    background: 'rgba(0,0,0,0.5)',
    padding: '2px 12px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.08)',
  },
  spectatorBadge: {
    color: '#ffd700',
    fontSize: 9,
    fontWeight: 900,
    letterSpacing: 2,
    background: 'rgba(255, 215, 0, 0.1)',
    border: '1px solid rgba(255, 215, 0, 0.3)',
    padding: '3px 8px',
    borderRadius: 6,
    textShadow: '0 0 10px rgba(255, 215, 0, 0.3)',
  },
  leaveBtn: {
    position: 'fixed',
    bottom: 30,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 50,
    padding: '12px 32px',
    fontSize: 13,
    borderRadius: 10,
    border: '1px solid rgba(255, 215, 0, 0.5)',
    background: 'rgba(15, 15, 26, 0.8)',
    backdropFilter: 'blur(8px)',
    color: '#ffd700',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 3,
    fontFamily: "'Courier New', monospace",
    boxShadow: '0 0 20px rgba(255, 215, 0, 0.15)',
    transition: 'all 0.2s ease',
  },
  transitionOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    pointerEvents: 'none',
  },
  transitionBox: {
    fontFamily: "'Courier New', monospace",
    letterSpacing: 6,
    textAlign: 'center',
    padding: '32px 64px',
    borderRadius: '16px',
    background: 'rgba(15, 15, 26, 0.75)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 0 40px rgba(0, 0, 0, 0.5)',
  },
  winnerLabel: {
    fontSize: 14,
    color: '#888',
    letterSpacing: 8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  winnerName: {
    fontSize: 28,
    fontWeight: 900,
    color: '#fff',
    letterSpacing: 2,
  },
  virtualKeyboard: {
    position: 'fixed',
    bottom: 24,
    left: 0,
    right: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    padding: '0 8px',
    zIndex: 50,
    pointerEvents: 'auto',
  },
  keyboardRow: {
    display: 'flex',
    justifyContent: 'center',
    gap: 5,
    width: '100%',
    maxWidth: 480,
  },
  keyButton: {
    flex: 1,
    height: 44,
    minWidth: 24,
    borderRadius: 8,
    border: '1px solid',
    fontSize: 14,
    fontWeight: 700,
    fontFamily: "'Courier New', monospace",
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.1s ease',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  keyboardStatusBanner: {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 60,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 16px',
    borderRadius: 20,
    background: 'rgba(15, 15, 26, 0.85)',
    backdropFilter: 'blur(8px)',
    border: '1px solid',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'bottom 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    display: 'inline-block',
  },
  hiddenInput: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: 1,
    height: 1,
    opacity: 0,
    border: 'none',
    outline: 'none',
    zIndex: -1,
  },
}
