/**
 * URL base del servidor backend de Express/Firebase Cloud Functions.
 * Si se define la variable de entorno VITE_API_URL, se utiliza; en caso contrario,
 * asume un proxy de desarrollo relativo a `/api`.
 */
const BASE_URL = import.meta.env.VITE_API_URL || '/api'

/**
 * Función genérica auxiliar para realizar peticiones HTTP (fetch) al backend.
 * Configura automáticamente la cabecera Content-Type y procesa la respuesta en formato JSON,
 * lanzando un error si la respuesta del servidor no es exitosa (código HTTP fuera de 200-299).
 * 
 * @template T Tipo de dato esperado en la respuesta exitosa.
 * @param path Ruta del recurso en el backend (ej: '/auth/register').
 * @param options Opciones adicionales para `fetch` (método, cuerpo, etc.).
 * @returns Promesa que se resuelve con la respuesta tipada del servidor.
 */
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data as T
}

/**
 * Objeto API que expone los endpoints disponibles para interactuar con el backend de Keys Battle.
 */
export const api = {
  /**
   * Registra a un nuevo usuario en la base de datos a partir de su nombre de usuario.
   * Si el nombre ya está tomado por un usuario activo, lanzará un error.
   * 
   * @param username Nombre de usuario deseado.
   * @returns Un objeto con el ID del usuario (`uid`) y su nombre confirmado.
   */
  register(idToken: string) {
    return request<{ uid: string; username: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    })
  },

  /**
   * Busca a un usuario por su nombre de usuario exacto en la base de datos.
   * 
   * @param username Nombre de usuario a buscar.
   * @returns Un objeto con el ID del usuario, su nombre y si está online.
   */
  searchUser(email: string) {
    return request<{ uid: string; username: string; email: string; online: boolean; inBattle: boolean; currentBattleId: string | null }>(
      `/users/search?email=${encodeURIComponent(email)}`
    )
  },

  /**
   * Obtiene la lista de los 10 mejores jugadores ordenados por su puntuación de forma descendente.
   * 
   * @returns Un arreglo con los datos del Top 10 de líderes.
   */
  getLeaderboard() {
    return request<{ uid: string; username: string; email: string; points: number }[]>('/users/leaderboard')
  },

  /**
   * Obtiene la información detallada de un usuario a partir de su ID.
   * 
   * @param uid Identificador único del usuario.
   */
  getUser(uid: string) {
    return request<any>(`/users/${uid}`)
  },

  /**
   * Actualiza el estado de conexión del usuario (Online / Offline).
   * 
   * @param uid Identificador único del usuario.
   * @param online Booleano indicando el nuevo estado de conexión.
   */
  setOnline(uid: string, online: boolean) {
    return request<{ success: boolean }>(`/users/${uid}/online`, {
      method: 'POST',
      body: JSON.stringify({ online }),
    })
  },

  /**
   * Envía un "latido" periódico al backend para confirmar que el jugador sigue conectado y activo en la pestaña.
   * Debe ejecutarse a intervalos de tiempo constantes (ej: cada 30 segundos).
   * 
   * @param uid Identificador único del usuario.
   */
  heartbeat(uid: string) {
    return request<{ success: boolean }>(`/users/${uid}/heartbeat`, {
      method: 'POST',
    })
  },

  /**
   * Envía un desafío de batalla a otro usuario del juego.
   * Esto actualizará el documento del usuario objetivo para mostrarle la solicitud entrante.
   * 
   * @param fromId ID del usuario que desafía (el retador).
   * @param toId ID del usuario desafiado.
   */
  sendBattleRequest(fromId: string, toId: string) {
    return request<{ success: boolean }>('/battles/request', {
      method: 'POST',
      body: JSON.stringify({ fromId, toId }),
    })
  },

  /**
   * Responde a un desafío de batalla entrante de otro jugador (Aceptar o Rechazar).
   * 
   * @param userId ID del usuario desafiado que responde.
   * @param accept true para aceptar la batalla, false para rechazarla.
   * @returns Un objeto con la confirmación de aceptación y el `battleId` generado si se aceptó.
   */
  respondToBattle(userId: string, accept: boolean) {
    return request<{ accepted: boolean; battleId?: string }>('/battles/respond', {
      method: 'POST',
      body: JSON.stringify({ userId, accept }),
    })
  },

  /**
   * Obtiene la información del estado actual de una batalla específica.
   * 
   * @param battleId ID único de la batalla a consultar.
   */
  getBattle(battleId: string) {
    return request<any>(`/battles/${battleId}`)
  },

  /**
   * Envía una pulsación de tecla para que sea evaluada por la lógica del servidor de la batalla.
   * El servidor verificará si la tecla es correcta (lo que reducirá el HP del oponente)
   * o incorrecta (lo que penalizará al jugador bloqueándole la entrada por 1 segundo).
   * 
   * @param battleId ID de la batalla en curso.
   * @param userId ID del jugador que presionó la tecla.
   * @param key Letra presionada (ej: 'W').
   */
  keyPress(battleId: string, userId: string, key: string) {
    return request<any>(`/battles/${battleId}/keypress`, {
      method: 'POST',
      body: JSON.stringify({ userId, key }),
    })
  },
}

