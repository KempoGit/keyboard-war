import { db, Timestamp, FieldValue } from './firebase.js'
import { setUserInBattle } from './authService.js'
import type { Battle, PlayerState, KeyPressResult } from '../types/index.js'
import { generateSequence } from '../types/index.js'
import { v4 as uuid } from 'uuid'

/** Nombre de la colección de Firestore donde se almacenan las batallas */
const BATTLES_COL = 'battles'
/** Nombre de la colección de Firestore de los perfiles de usuario */
const USERS_COL = 'users'

/**
 * Envía una solicitud de desafío de batalla (reto) a otro usuario en línea.
 * Comprueba que ambos usuarios existan, que el destinatario no esté ya en batalla
 * y que se encuentre conectado (online: true).
 * Al completarse, escribe la solicitud directamente en el documento del destinatario.
 * 
 * @param fromId ID del usuario retador.
 * @param toId ID del usuario que recibe el desafío.
 * @throws Error si algún usuario no existe, si el destinatario está desconectado o si ya está en una batalla.
 */
export async function sendBattleRequest(fromId: string, toId: string): Promise<void> {
  const fromUser = await db.collection(USERS_COL).doc(fromId).get()
  const toUser = await db.collection(USERS_COL).doc(toId).get()

  if (!fromUser.exists || !toUser.exists) {
    throw new Error('User not found')
  }

  const toData = toUser.data()!
  if (toData.inBattle) {
    throw new Error('User is already in a battle')
  }
  if (!toData.online) {
    throw new Error('User is offline')
  }

  await db.collection(USERS_COL).doc(toId).update({
    pendingRequest: {
      fromId,
      fromUsername: fromUser.data()!.username,
      createdAt: Date.now(),
    },
  })
}

/**
 * Responde a una solicitud de desafío de batalla pendiente.
 * - Si `accept` es false, simplemente borra la invitación pendiente del perfil del jugador.
 * - Si `accept` es true, genera un ID único para la batalla, crea una secuencia inicial
 *   de 10 letras aleatorias y crea el documento de la batalla en Firestore con el estado 'active' y HP completo (10).
 *   Además, vincula a ambos jugadores a la batalla cambiando sus atributos `inBattle` y `currentBattleId`.
 * 
 * @param userId ID del jugador desafiado que responde.
 * @param accept true si acepta el reto, false si lo rechaza.
 * @returns Promesa que resuelve con el ID de la batalla creada, o null si se rechazó la solicitud.
 */
export async function respondToBattle(
  userId: string,
  accept: boolean
): Promise<{ battleId: string } | null> {
  const userDoc = await db.collection(USERS_COL).doc(userId).get()
  if (!userDoc.exists) throw new Error('User not found')

  const userData = userDoc.data()!
  const request = userData.pendingRequest
  if (!request) throw new Error('No pending request')

  // Limpiar la solicitud de desafío
  await db.collection(USERS_COL).doc(userId).update({ pendingRequest: null })

  if (!accept) return null

  const requesterDoc = await db.collection(USERS_COL).doc(request.fromId).get()
  if (!requesterDoc.exists) throw new Error('Requester not found')

  const requesterData = requesterDoc.data()!
  if (requesterData.inBattle) throw new Error('Requester is already in a battle')

  const battleId = uuid()
  const sequence = generateSequence(10)

  // Definir la estructura inicial de la batalla
  const battle: Battle = {
    id: battleId,
    status: 'active',
    currentRound: 1,
    sequence,
    playerIds: [request.fromId, userId],
    players: {
      [request.fromId]: {
        username: request.fromUsername,
        currentIndex: 0,
        penaltyUntil: null,
        hp: 10,
        roundsWon: 0,
      },
      [userId]: {
        username: userData.username,
        currentIndex: 0,
        penaltyUntil: null,
        hp: 10,
        roundsWon: 0,
      },
    },
    winner: null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  }

  // Guardar la batalla en Firestore
  await db.collection(BATTLES_COL).doc(battleId).set(battle)
  
  // Registrar a ambos jugadores en estado de batalla activa
  await setUserInBattle(request.fromId, battleId)
  await setUserInBattle(userId, battleId)

  return { battleId }
}

/**
 * Obtiene la información actualizada de una batalla desde Firestore.
 * 
 * @param battleId ID único de la batalla.
 * @returns El objeto de la batalla si existe, o null en caso contrario.
 */
export async function getBattle(battleId: string): Promise<Battle | null> {
  const doc = await db.collection(BATTLES_COL).doc(battleId).get()
  if (!doc.exists) return null
  return doc.data() as Battle
}

/**
 * Evalúa y procesa la pulsación de tecla de un jugador durante una batalla.
 * Todo el procesamiento ocurre dentro de una **transacción de Firestore** (`db.runTransaction`)
 * para asegurar que si ambos jugadores escriben muy rápido simultáneamente, no existan condiciones
 * de carrera (race conditions) y las actualizaciones de HP/índices sean consistentes.
 * 
 * *Lógica del juego:*
 * 1. Verifica que la batalla esté 'active'.
 * 2. Comprueba si el jugador está penalizado temporalmente (`penaltyUntil` posterior al tiempo actual).
 * 3. Compara la tecla con la letra esperada en `battle.sequence` en la posición actual del jugador.
 * 4. **Si es incorrecta:** Le asigna una penalización de 1 segundo (1000ms) y finaliza la petición.
 * 5. **Si es correcta:** Incrementa su índice, reduce en 1 el HP del oponente.
 * 6. **Si el HP del oponente llega a 0:** El jugador gana la ronda:
 *    - Si alcanza 3 rondas ganadas, gana la partida (`matchWon = true`), la batalla cambia a `finished`
 *      y ambos jugadores son liberados de la batalla en sus perfiles de usuario.
 *    - Si no, se incrementa el número de ronda, se genera una nueva secuencia aleatoria y se reinicia
 *      el HP de ambos jugadores a 10 para comenzar la siguiente ronda.
 * 
 * @param battleId ID único de la batalla en curso.
 * @param userId ID del jugador que presionó la tecla.
 * @param key Carácter presionado (ej: 'S').
 * @returns El resultado detallado de la pulsación de la tecla (`KeyPressResult`).
 */
export async function handleKeyPress(
  battleId: string,
  userId: string,
  key: string
): Promise<KeyPressResult> {
  const battleRef = db.collection(BATTLES_COL).doc(battleId)

  const result = await db.runTransaction(async (transaction) => {
    const doc = await transaction.get(battleRef)
    if (!doc.exists) throw new Error('Battle not found')

    const battle = doc.data()! as Battle
    const upperKey = key.toUpperCase()

    // Si la batalla ya terminó o no ha comenzado, rechazar el intento
    if (battle.status !== 'active') {
      return { success: false, penalty: false, roundWon: false, matchWon: false }
    }

    const player = battle.players[userId]
    const opponentId = battle.playerIds.find((id) => id !== userId)!
    const opponent = battle.players[opponentId]

    if (!player || !opponent) throw new Error('Player not found')

    const now = Date.now()
    // Si el jugador está penalizado, ignorar la pulsación y reportar penalización activa
    if (player.penaltyUntil && now < player.penaltyUntil) {
      return { success: false, penalty: true, roundWon: false, matchWon: false }
    }

    const expectedKey = battle.sequence[player.currentIndex]

    // CASO A: Tecla incorrecta -> Aplicar penalización de 1 segundo
    if (upperKey !== expectedKey) {
      const penaltyUntil = now + 1000
      transaction.update(battleRef, {
        [`players.${userId}.penaltyUntil`]: penaltyUntil,
        updatedAt: Timestamp.now(),
      })
      return { success: false, penalty: false, roundWon: false, matchWon: false }
    }

    // CASO B: Tecla correcta -> Avanzar índice e infligir daño
    const newIndex = player.currentIndex + 1
    const newOpponentHp = opponent.hp - 1

    const updateData: Record<string, unknown> = {
      [`players.${userId}.currentIndex`]: newIndex,
      [`players.${userId}.penaltyUntil`]: null,
      [`players.${opponentId}.hp`]: newOpponentHp,
      updatedAt: Timestamp.now(),
    }

    let roundWon = false
    let matchWon = false

    // Si el oponente se queda sin vida (HP <= 0), resolver fin de ronda
    if (newOpponentHp <= 0) {
      roundWon = true
      const newRoundsWon = (player.roundsWon || 0) + 1
      updateData[`players.${userId}.roundsWon`] = newRoundsWon

      // Si el jugador ya ganó 3 rondas, gana el enfrentamiento completo
      if (newRoundsWon >= 3) {
        matchWon = true
        updateData.status = 'finished'
        updateData.winner = userId

        transaction.update(battleRef, updateData)

        // Incrementar de forma transaccional los puntos del ganador en 1
        const winnerUserRef = db.collection('users').doc(userId)
        transaction.update(winnerUserRef, {
          points: FieldValue.increment(1),
        })

        // Liberar a ambos jugadores de la batalla para que puedan volver al lobby
        await setUserInBattle(userId, null)
        await setUserInBattle(opponentId, null)
      } else {
        // La batalla continúa: preparar la siguiente ronda
        const newSequence = generateSequence(10)
        const nextRound = (battle.currentRound || 1) + 1
        updateData.currentRound = nextRound
        updateData.sequence = newSequence
        
        // Resetear posiciones y puntos de vida
        updateData[`players.${userId}.currentIndex`] = 0
        updateData[`players.${userId}.hp`] = 10
        updateData[`players.${opponentId}.currentIndex`] = 0
        updateData[`players.${opponentId}.hp`] = 10
        updateData[`players.${userId}.penaltyUntil`] = null
        updateData[`players.${opponentId}.penaltyUntil`] = null

        transaction.update(battleRef, updateData)
      }
    } else {
      // Si el oponente sobrevive, simplemente guardar las actualizaciones
      transaction.update(battleRef, updateData)
    }

    return {
      success: true,
      penalty: false,
      roundWon,
      matchWon,
      winnerId: matchWon ? userId : undefined,
    } as KeyPressResult
  })

  return result
}
