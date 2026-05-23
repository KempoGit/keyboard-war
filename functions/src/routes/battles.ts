import { Router } from 'express'
import { sendBattleRequest, respondToBattle, getBattle, handleKeyPress } from '../services/battleService.js'

const router = Router()

/**
 * @openapi
 * /api/battles/request:
 *   post:
 *     summary: Envía una invitación de batalla de un jugador a otro.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fromId:
 *                 type: string
 *               toId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Solicitud enviada correctamente.
 *       400:
 *         description: Error en la solicitud (usuario offline, ya en batalla, etc.).
 */
router.post('/request', async (req, res) => {
  try {
    const { fromId, toId } = req.body
    if (!fromId || !toId) {
      res.status(400).json({ error: 'fromId and toId required' })
      return
    }
    await sendBattleRequest(fromId, toId)
    res.json({ success: true })
  } catch (err: any) {
    res.status(400).json({ error: err.message })
  }
})

/**
 * @openapi
 * /api/battles/respond:
 *   post:
 *     summary: Responde a un desafío de batalla (Aceptar/Rechazar).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: string
 *               accept:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Retorna si la batalla fue aceptada y el battleId en caso positivo.
 */
router.post('/respond', async (req, res) => {
  try {
    const { userId, accept } = req.body
    if (!userId || typeof accept !== 'boolean') {
      res.status(400).json({ error: 'userId and accept required' })
      return
    }
    const result = await respondToBattle(userId, accept)
    res.json(result || { accepted: false })
  } catch (err: any) {
    res.status(400).json({ error: err.message })
  }
})

/**
 * @openapi
 * /api/battles/{id}:
 *   get:
 *     summary: Obtiene la información actual de una batalla por su ID.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *     responses:
 *       200:
 *         description: Retorna el documento de la batalla.
 *       404:
 *         description: Batalla no encontrada.
 */
router.get('/:id', async (req, res) => {
  try {
    const battle = await getBattle(req.params.id)
    if (!battle) {
      res.status(404).json({ error: 'Battle not found' })
      return
    }
    res.json(battle)
  } catch (err) {
    console.error('Get battle error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * @openapi
 * /api/battles/{id}/keypress:
 *   post:
 *     summary: Procesa el intento de un jugador de presionar una tecla de la secuencia.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: string
 *               key:
 *                 type: string
 *     responses:
 *       200:
 *         description: Retorna el resultado de la pulsación (éxito, penalización, fin de ronda/batalla).
 */
router.post('/:id/keypress', async (req, res) => {
  try {
    const { userId, key } = req.body
    if (!userId || !key) {
      res.status(400).json({ error: 'userId and key required' })
      return
    }
    const result = await handleKeyPress(req.params.id, userId, key)
    res.json(result)
  } catch (err: any) {
    console.error('Keypress error:', err)
    res.status(500).json({ error: err.message })
  }
})

export default router

