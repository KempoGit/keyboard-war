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
export async function registerUser(username: string): Promise<{ uid: string } & User> {

  const normalized = username.trim().toLowerCase()

  const existing = await db
    .collection(USERS_COL)
    .where('username_lower', '==', normalized)
    .limit(1)
    .get()

  if (!existing.empty) {
    const doc = existing.docs[0]
    const data = doc.data()
    const ts = data.lastSeen as any
    const lastSeen = ts?.toMillis?.() ?? ts ?? 0
    const now = Date.now()

    if (data.online && (now - lastSeen) < STALE_TIMEOUT_MS) {
      throw new Error('Username already taken')
    }

    const uid = doc.id
    const user: User & { username_lower: string } = {
      username: username.trim(),
      username_lower: normalized,
      online: true,
      inBattle: false,
      currentBattleId: null,
      pendingRequest: null,
    }

    await doc.ref.set({
      ...user,
      lastSeen: Timestamp.now(),
      createdAt: data.createdAt,
    })

    return { uid, ...user }
  }

  const docRef = db.collection(USERS_COL).doc()
  const uid = docRef.id

  const user: User & { username_lower: string } = {
    username: username.trim(),
    username_lower: normalized,
    online: true,
    inBattle: false,
    currentBattleId: null,
    pendingRequest: null,
  }

  await docRef.set({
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
 * Busca a un oponente por su nombre de usuario.
 * Además de validar si existe, comprueba si su conexión no ha expirado
 * verificando si la marca de tiempo de su última actividad (`lastSeen`) es de hace menos de 2 minutos.
 * 
 * @param username Nombre del usuario a buscar.
 * @returns Promesa que resuelve con datos del oponente encontrado y si se considera online, o null.
 */
export async function searchUserByUsername(
  username: string
): Promise<{ uid: string; username: string; online: boolean } | null> {
  const normalized = username.trim().toLowerCase()
  const snapshot = await db
    .collection(USERS_COL)
    .where('username_lower', '==', normalized)
    .limit(1)
    .get()

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]
  const data = doc.data() as User & { lastSeen?: FirebaseFirestore.Timestamp }
  const now = Date.now()
  const ls = data.lastSeen as any
  const lastSeen = ls?.toMillis?.() ?? ls ?? 0
  
  // Se considera conectado si está marcado como online y su lastSeen tiene menos de 2 minutos
  const isOnline = data.online && (now - lastSeen) < 2 * 60 * 1000

  return {
    uid: doc.id,
    username: data.username,
    online: isOnline,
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

