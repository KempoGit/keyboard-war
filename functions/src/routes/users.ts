import { Router } from 'express'
import { searchUserByEmail, getUserById, setUserOnline, heartbeat, getLeaderboard } from '../services/authService.js'

const router = Router()

/**
 * @openapi
 * /api/users/search:
 *   get:
 *     summary: Busca un usuario por su nombre exacto.
 *     parameters:
 *       - in: query
 *         name: username
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       200:
 *         description: Retorna un objeto con la información básica del usuario si existe.
 *       400:
 *         description: Falta el parámetro username.
 *       404:
 *         description: Usuario no encontrado.
 */
router.get('/search', async (req, res) => {
  try {
    const { email } = req.query
    if (!email || typeof email !== 'string') {
      res.status(400).json({ error: 'Email query parameter required' })
      return
    }
    const user = await searchUserByEmail(email)
    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }
    res.json(user)
  } catch (err) {
    console.error('Search error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * @openapi
 * /api/users/leaderboard:
 *   get:
 *     summary: Obtiene la lista de los 10 mejores jugadores ordenados por puntuación.
 *     responses:
 *       200:
 *         description: Retorna un arreglo con el Top 10 de jugadores.
 */
router.get('/leaderboard', async (_req, res) => {
  try {
    const leaderboard = await getLeaderboard()
    res.json(leaderboard)
  } catch (err) {
    console.error('Leaderboard error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * @openapi
 * /api/users/{uid}:
 *   get:
 *     summary: Obtiene la información completa de un usuario por su ID.
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *     responses:
 *       200:
 *         description: Retorna el documento de usuario.
 *       404:
 *         description: Usuario no encontrado.
 */
router.get('/:uid', async (req, res) => {
  try {
    const user = await getUserById(req.params.uid)
    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }
    res.json(user)
  } catch (err) {
    console.error('Get user error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * @openapi
 * /api/users/{uid}/online:
 *   post:
 *     summary: Actualiza el estado de conexión del usuario (Online/Offline).
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               online:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Estado actualizado exitosamente.
 */
router.post('/:uid/online', async (req, res) => {
  try {
    const { online } = req.body
    await setUserOnline(req.params.uid, online)
    res.json({ success: true })
  } catch (err) {
    console.error('Online status error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * @openapi
 * /api/users/{uid}/heartbeat:
 *   post:
 *     summary: Registra un latido para indicar que el usuario sigue activo en la aplicación.
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *     responses:
 *       200:
 *         description: Latido registrado exitosamente.
 */
router.post('/:uid/heartbeat', async (req, res) => {
  try {
    await heartbeat(req.params.uid)
    res.json({ success: true })
  } catch (err) {
    console.error('Heartbeat error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router

