import { useGameStore } from './stores/gameStore'
import { LobbyPage } from './components/lobby/LobbyPage'
import { GamePage } from './components/game/GamePage'

/**
 * Componente raíz de la aplicación React.
 * Se encarga del enrutamiento condicional principal:
 * - Si hay una batalla activa cargada en Zustand (`battle` no es null), renderiza `GamePage`.
 * - En caso contrario, muestra el lobby de inicio `LobbyPage`.
 */
export default function App() {
  // Suscribirse a la variable de estado 'battle'
  const { battle } = useGameStore()

  return (
    <div style={styles.app}>
      {battle ? <GamePage /> : <LobbyPage />}
    </div>
  )
}


const styles: Record<string, React.CSSProperties> = {
  app: {
    width: '100%',
    height: '100%',
    fontFamily: "'Courier New', monospace",
    background: '#0f0f1a',
    color: '#fff',
  },
}
