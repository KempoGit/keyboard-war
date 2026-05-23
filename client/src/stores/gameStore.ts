import { create } from 'zustand'
import type { Battle } from '../types'

/**
 * Define la estructura del estado global del juego y las acciones para modificarlo.
 * 
 * *Nota para principiantes en React:* Zustand es una biblioteca de gestión de estado global.
 * Funciona como un hook de React (`useGameStore`). Cualquier componente que consuma este hook
 * se volverá a renderizar automáticamente cuando la parte del estado que lee cambie.
 */
interface GameState {
  // --- VARIABLES DE ESTADO ---

  /** ID único del usuario actual asignado tras registrarse */
  userId: string | null
  /** Nombre del usuario actual */
  username: string | null
  /** Datos completos de la batalla actual (sincronizados desde Firestore), o null si no se está en partida */
  battle: Battle | null
  /** Letra actual de la secuencia que el jugador debe presionar (por ejemplo, 'A', 'B', etc.) */
  currentKey: string | null
  /** Indica si el jugador está penalizado temporalmente por presionar una tecla incorrecta */
  inPenalty: boolean
  /** Marca de tiempo Unix en milisegundos que indica cuándo finalizará la penalización actual */
  penaltyEnd: number | null
  /** Pantalla de resultado final de la batalla: 'none' (en curso), 'win' (victoria) o 'lose' (derrota) */
  resultScreen: 'none' | 'win' | 'lose'
  /** Indica si el usuario actual entró a la batalla como espectador en lugar de luchador activo */
  isSpectator: boolean
  /** Información sobre un desafío de batalla entrante de otro jugador, o null si no hay invitaciones */
  pendingRequest: { fromId: string; fromUsername: string } | null
  /** Resultado de buscar un usuario por su correo en el lobby */
  searchResult: { uid: string; username: string; email: string; online: boolean } | null
  /** Indicador de carga para peticiones asíncronas de la API (bloquea botones o muestra spinners) */
  loading: boolean
  /** Mensaje de error general para mostrar en la interfaz (por ejemplo, "Nombre de usuario ya ocupado") */
  error: string | null

  // --- ACCIONES (FUNCIONES PARA ACTUALIZAR EL ESTADO) ---

  /** Guarda el ID del usuario actual */
  setUserId: (id: string) => void
  /** Guarda el nombre de usuario actual */
  setUsername: (name: string) => void
  /** Guarda o actualiza los datos de la batalla actual */
  setBattle: (battle: Battle | null) => void
  /** Establece la letra que se debe presionar en el Canvas */
  setCurrentKey: (key: string | null) => void
  /** Activa o desactiva la penalización por error de tipeo */
  setInPenalty: (penalty: boolean) => void
  /** Establece el momento en que expira la penalización */
  setPenaltyEnd: (time: number | null) => void
  /** Cambia la pantalla de resultado para mostrar el final de la batalla */
  setResultScreen: (screen: 'none' | 'win' | 'lose') => void
  /** Establece si el jugador actual está en modo espectador */
  setIsSpectator: (spectator: boolean) => void
  /** Almacena una solicitud de desafío entrante */
  setPendingRequest: (req: { fromId: string; fromUsername: string } | null) => void
  /** Almacena el resultado de la búsqueda de un jugador en el lobby */
  setSearchResult: (result: { uid: string; username: string; email: string; online: boolean } | null) => void
  /** Cambia el estado de carga global */
  setLoading: (loading: boolean) => void
  /** Establece un mensaje de error o lo limpia pasándole null */
  setError: (error: string | null) => void
  /** Restablece todo el estado global a sus valores iniciales (útil al regresar al lobby) */
  reset: () => void
}

/**
 * Estado inicial por defecto de la aplicación.
 */
const initialState = {
  userId: null,
  username: null,
  battle: null,
  currentKey: null,
  inPenalty: false,
  penaltyEnd: null,
  resultScreen: 'none' as const,
  isSpectator: false,
  pendingRequest: null,
  searchResult: null,
  loading: false,
  error: null,
}

/**
 * Hook global de Zustand que expone el estado y las acciones del juego.
 * Puede ser utilizado dentro de cualquier componente de React:
 * 
 * @example
 * const { username, setUsername } = useGameStore();
 */
export const useGameStore = create<GameState>((set) => ({
  ...initialState,

  setUserId: (id) => set({ userId: id }),
  setUsername: (name) => set({ username: name }),
  setBattle: (battle) => set({ battle }),
  setCurrentKey: (key) => set({ currentKey: key }),
  setInPenalty: (penalty) => set({ inPenalty: penalty }),
  setPenaltyEnd: (time) => set({ penaltyEnd: time }),
  setResultScreen: (screen) => set({ resultScreen: screen }),
  setIsSpectator: (spectator) => set({ isSpectator: spectator }),
  setPendingRequest: (req) => set({ pendingRequest: req }),
  setSearchResult: (result) => set({ searchResult: result }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}))

