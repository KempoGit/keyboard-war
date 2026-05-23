/**
 * Representa el estado actual de un jugador dentro de una batalla activa.
 */
export interface PlayerState {
  /** Nombre visible del jugador */
  username: string
  /** Índice de la letra actual que el jugador debe presionar dentro de la secuencia global del juego */
  currentIndex: number
  /** Marca de tiempo Unix en milisegundos hasta la cual el jugador está penalizado por presionar una tecla incorrecta. Es null si no está penalizado */
  penaltyUntil: number | null
  /** Puntos de vida (HP) actuales del jugador (máximo 10) */
  hp: number
  /** Número de rondas ganadas en la batalla actual (el primero que gane 3 rondas gana la partida) */
  roundsWon: number
}

/**
 * Representa una batalla activa o finalizada en la base de datos Firestore.
 */
export interface Battle {
  /** Identificador único de la batalla (coincide con el ID del documento en Firestore) */
  id: string
  /**
   * Estado de la batalla:
   * - 'waiting': esperando a que ambos jugadores se conecten.
   * - 'active': la ronda está en curso.
   * - 'finished': la batalla ha terminado y hay un ganador definitivo.
   */
  status: 'waiting' | 'active' | 'finished'
  /** Número de la ronda actual */
  currentRound: number
  /** Secuencia de letras aleatorias (de la 'A' a la 'Z') que ambos jugadores deben escribir para atacarse */
  sequence: string[]
  /** Diccionario que asocia el ID de cada jugador con su respectivo estado en la batalla */
  players: {
    [userId: string]: PlayerState
  }
  /** Lista con los IDs de los dos jugadores que participan en la batalla. El primer elemento es el retador */
  playerIds: string[]
  /** ID del jugador que ganó la partida completa, o null si aún no se ha decidido */
  winner: string | null
  /** Fecha de creación en formato Timestamp de Firebase (segundos y nanosegundos) */
  createdAt: { seconds: number; nanos: number }
  /** Última fecha de actualización en formato Timestamp de Firebase */
  updatedAt: { seconds: number; nanos: number }
}

/**
 * Representa un usuario en el sistema.
 */
export interface User {
  /** Identificador único del usuario generado por el backend */
  uid: string
  /** Nombre de usuario visible */
  username: string
  /** Correo electrónico del usuario de Google */
  email: string
  /** Indica si el usuario está actualmente conectado (online) */
  online: boolean
  /** Indica si el usuario está actualmente participando en una batalla activa */
  inBattle: boolean
  /** ID de la batalla en la que participa actualmente, o null si está libre en el lobby */
  currentBattleId: string | null
  /**
   * Información sobre una solicitud de batalla recibida y pendiente de respuesta.
   * Es null si no tiene invitaciones pendientes.
   */
  pendingRequest: {
    /** ID del usuario que envía la invitación (el retador) */
    fromId: string
    /** Nombre de usuario del retador */
    fromUsername: string
    /** Marca de tiempo Unix de cuando se creó la solicitud */
    createdAt: number
  } | null
}

/**
 * Estructura de la respuesta enviada por el servidor tras procesar una pulsación de tecla.
 */
export interface KeyPressResult {
  /** Indica si la tecla presionada fue correcta (coincide con la letra esperada en la secuencia) */
  success: boolean
  /** Indica si la tecla fue incorrecta, resultando en una penalización de tiempo de 1 segundo */
  penalty: boolean
  /** Indica si esta pulsación redujo a 0 el HP del oponente, ganando la ronda actual */
  roundWon: boolean
  /** Indica si esta pulsación finalizó la partida completa (ganó 3 rondas) */
  matchWon: boolean
  /** ID del ganador de la batalla en caso de que `matchWon` sea true */
  winnerId?: string
}

