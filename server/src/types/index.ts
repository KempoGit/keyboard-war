/**
 * Representa el estado de un jugador en la base de datos de Firebase Firestore.
 */
export interface PlayerState {
  /** Nombre visible del jugador */
  username: string
  /** Índice de la letra actual que el jugador debe escribir en la secuencia de la ronda */
  currentIndex: number
  /** Marca de tiempo Unix en milisegundos hasta la que se extiende la penalización del jugador, o null */
  penaltyUntil: number | null
  /** Puntos de salud (HP) del jugador (0 a 10) */
  hp: number
  /** Cantidad de rondas ganadas en esta batalla (máximo 3 para ganar) */
  roundsWon: number
}

/**
 * Representa un documento de batalla en Firestore.
 */
export interface Battle {
  /** Identificador único de la batalla */
  id: string
  /** Estado actual de la partida ('waiting', 'active', o 'finished') */
  status: 'waiting' | 'active' | 'finished'
  /** Número de ronda actual */
  currentRound: number
  /** Secuencia de letras generada para la ronda actual (ej: ['A', 'B', 'Z', ...]) */
  sequence: string[]
  /** Mapa que asocia el ID de cada jugador con su respectivo estado de juego */
  players: {
    [userId: string]: PlayerState
  }
  /** Lista con los IDs de los jugadores en la partida. El primer elemento es el retador */
  playerIds: string[]
  /** ID del jugador ganador, o null si la partida sigue en curso */
  winner: string | null
  /** Marca de tiempo de Firestore de creación de la batalla */
  createdAt: FirebaseFirestore.Timestamp
  /** Marca de tiempo de Firestore de la última actualización de la batalla */
  updatedAt: FirebaseFirestore.Timestamp
}

/**
 * Representa la información guardada en el perfil del usuario en Firestore.
 */
export interface User {
  /** Nombre de usuario visible */
  username: string
  /** Indica si el usuario está conectado en la app */
  online: boolean
  /** Indica si el usuario está en medio de una partida */
  inBattle: boolean
  /** ID de la batalla en curso en la que participa el usuario, o null */
  currentBattleId: string | null
  /** Solicitud de desafío de batalla pendiente que este usuario ha recibido */
  pendingRequest: {
    /** ID del retador */
    fromId: string
    /** Nombre del retador */
    fromUsername: string
    /** Marca de tiempo Unix del envío del desafío */
    createdAt: number
  } | null
}

/**
 * Estructura de datos para solicitudes de batalla directas.
 */
export interface BattleRequest {
  /** ID del retador */
  fromId: string
  /** Nombre del retador */
  fromUsername: string
  /** ID del usuario desafiado */
  toId: string
  /** Nombre del usuario desafiado */
  toUsername: string
}

/**
 * Estructura de la respuesta enviada por el servidor tras evaluar una pulsación de tecla.
 */
export interface KeyPressResult {
  /** Indica si la tecla fue correcta y avanzó el índice del jugador */
  success: boolean
  /** Indica si la pulsación ocurrió durante un periodo activo de penalización */
  penalty: boolean
  /** Indica si esta pulsación causó la victoria de la ronda actual */
  roundWon: boolean
  /** Indica si esta pulsación causó la victoria de toda la batalla */
  matchWon: boolean
  /** ID del jugador que ganó la partida (si `matchWon` es true) */
  winnerId?: string
}

/** Cadena constante con el abecedario en mayúsculas para generar secuencias */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/**
 * Genera una secuencia aleatoria de letras de longitud determinada.
 * Esta secuencia se utiliza para que ambos jugadores las escriban en orden.
 * 
 * @param length Longitud deseada de la secuencia (por defecto 10).
 * @returns Array de caracteres en mayúsculas (ej: ['E', 'R', 'T', ...]).
 */
export function generateSequence(length = 10): string[] {
  const seq: string[] = []
  for (let i = 0; i < length; i++) {
    seq.push(LETTERS[Math.floor(Math.random() * LETTERS.length)])
  }
  return seq
}

