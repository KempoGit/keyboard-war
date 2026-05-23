import { db, Timestamp } from './firebase.js'
import type { User } from '../types/index.js'

/** Nombre de la colección de Firestore donde se almacenan los perfiles de usuario */
const USERS_COL = 'users'

/** Tiempo límite de inactividad (5 minutos) tras el cual se considera que una sesión expiró y el nombre está libre */
const STALE_TIMEOUT_MS = 5 * 60 * 1000

/**
 * Registra a un nuevo usuario o recupera una sesión expirada si el usuario estuvo inactivo.
 * Comprueba si el nombre de usuario ya está tomado.
 * Si el nombre existía pero el usuario está desconectado o inactivo por más de 5 minutos,
 * se permite "reclamar" o reiniciar el registro de ese nombre.
 * 
 * @param username Nombre de usuario crudo ingresado por el cliente.
 * @returns Promesa que resuelve con el ID del documento (`uid`) y los datos del perfil del usuario.
 * @throws Error 'Username already taken' si el nombre está ocupado y activo.
 */
/**
 * Registra o recupera una sesión de usuario de Google Auth en Firestore.
 * Utiliza el UID verificado de Google como ID de documento para garantizar unicidad.
 * Si el nombre de usuario de Google ya está ocupado por otra cuenta en el motor de búsqueda de Keys Battle,
 * añade de forma inteligente un sufijo único (ej: Nombre#4abc usando las últimas 4 letras del UID)
 * para mantener la integridad de búsqueda del juego.
 * 
 * @param uid ID único de Firebase Auth del usuario de Google.
 * @param displayName Nombre de usuario obtenido del perfil de Google.
 * @returns Promesa con los datos del perfil del usuario registrado.
 */
export async function registerGoogleUser(uid: string, displayName: string, email: string): Promise<{ uid: string } & User> {
  const userRef = db.collection(USERS_COL).doc(uid)
  const userDoc = await userRef.get()
  const emailLower = email.trim().toLowerCase()

  if (userDoc.exists) {
    const data = userDoc.data()! as any
    const user: User = {
      username: data.username,
      email: emailLower,
      online: true,
      inBattle: false,
      currentBattleId: null,
      pendingRequest: null,
    }

    await userRef.update({
      online: true,
      email: emailLower,
      lastSeen: Timestamp.now(),
    })

    return { uid, ...user }
  }

  // Si no existe, creamos un nuevo usuario
  let finalUsername = displayName.trim()
  if (finalUsername.length < 2) {
    finalUsername = 'Player'
  }
  if (finalUsername.length > 16) {
    finalUsername = finalUsername.slice(0, 16)
  }
  let normalizedUsername = finalUsername.toLowerCase()

  // Comprobar si el nombre de usuario ya está tomado por otro UID
  const existing = await db
    .collection(USERS_COL)
    .where('username_lower', '==', normalizedUsername)
    .limit(1)
    .get()

  if (!existing.empty) {
    // Añadir el sufijo único para resolver la colisión
    const suffix = uid.slice(-4)
    finalUsername = `${finalUsername}#${suffix}`
    normalizedUsername = finalUsername.toLowerCase()
  }

  const user: User & { username_lower: string; points: number } = {
    username: finalUsername,
    username_lower: normalizedUsername,
    email: emailLower,
    points: 0,
    online: true,
    inBattle: false,
    currentBattleId: null,
    pendingRequest: null,
  }

  await userRef.set({
    ...user,
    lastSeen: Timestamp.now(),
    createdAt: Timestamp.now(),
  })

  return { uid, ...user }
}

/**
 * Recupera un usuario de la colección de Firestore a partir de su ID único.
 * 
 * @param uid Identificador único del usuario.
 * @returns El documento del usuario incluyendo su ID, o null si no se encuentra.
 */
export async function getUserById(uid: string): Promise<(User & { id: string }) | null> {
  const doc = await db.collection(USERS_COL).doc(uid).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as User & { id: string }
}

/**
 * Busca a un oponente por su correo electrónico.
 * Además de validar si existe, comprueba si su conexión no ha expirado
 * verificando si la marca de tiempo de su última actividad (`lastSeen`) es de hace menos de 2 minutos.
 * 
 * @param email Correo electrónico del usuario a buscar.
 * @returns Promesa que resuelve con datos del oponente encontrado y si se considera online, o null.
 */
export async function searchUserByEmail(
  email: string
): Promise<{ uid: string; username: string; email: string; online: boolean; inBattle: boolean; currentBattleId: string | null } | null> {
  const normalized = email.trim().toLowerCase()
  const snapshot = await db
    .collection(USERS_COL)
    .where('email', '==', normalized)
    .limit(1)
    .get()

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]
  const data = doc.data() as any
  const now = Date.now()
  const ls = data.lastSeen as any
  const lastSeen = ls?.toMillis?.() ?? ls ?? 0
  
  // Se considera conectado si está marcado como online y su lastSeen tiene menos de 2 minutos
  const isOnline = data.online && (now - lastSeen) < 2 * 60 * 1000

  return {
    uid: doc.id,
    username: data.username,
    email: data.email || '',
    online: isOnline,
    inBattle: !!data.inBattle,
    currentBattleId: data.currentBattleId || null,
  }
}

/**
 * Cambia el estado de conexión (online/offline) de un usuario en Firestore
 * y actualiza su fecha de última actividad.
 * 
 * @param uid Identificador único del usuario.
 * @param online true si se conectó, false si se desconectó.
 */
export async function setUserOnline(uid: string, online: boolean): Promise<void> {
  await db.collection(USERS_COL).doc(uid).update({
    online,
    lastSeen: Timestamp.now(),
  })
}

/**
 * Registra un latido (heartbeat) para confirmar la presencia activa del usuario.
 * Marca al usuario como conectado (online: true) y actualiza su fecha de última actividad.
 * 
 * @param uid Identificador único del usuario.
 */
export async function heartbeat(uid: string): Promise<void> {
  await db.collection(USERS_COL).doc(uid).update({
    online: true,
    lastSeen: Timestamp.now(),
  })
}

/**
 * Registra a un usuario dentro de una batalla activa o lo libera para volver al lobby.
 * Modifica las propiedades `inBattle` y `currentBattleId`.
 * 
 * @param uid Identificador del usuario.
 * @param battleId ID único de la batalla en la que entra, o null para salir.
 */
export async function setUserInBattle(uid: string, battleId: string | null): Promise<void> {
  await db.collection(USERS_COL).doc(uid).update({
    inBattle: battleId !== null,
    currentBattleId: battleId,
    lastSeen: Timestamp.now(),
  })
}

/**
 * Obtiene los 10 mejores jugadores ordenados por su puntuación (puntos) de forma descendente.
 * 
 * @returns Promesa que resuelve con la lista del Top 10.
 */
export async function getLeaderboard(): Promise<any[]> {
  const snapshot = await db.collection(USERS_COL)
    .orderBy('points', 'desc')
    .limit(10)
    .get()

  return snapshot.docs.map((doc) => {
    const data = doc.data()
    return {
      uid: doc.id,
      username: data.username,
      email: data.email || '',
      points: data.points || 0,
    }
  })
}
