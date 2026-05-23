import { Router } from 'express'
import { registerUser } from '../services/authService.js'

const router = Router()

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Registra un nuevo usuario o recupera una sesión expirada para el nombre dado.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 16
 *     responses:
 *       200:
 *         description: Usuario registrado exitosamente.
 *       400:
 *         description: Nombre de usuario inválido.
 *       409:
 *         description: Nombre de usuario ya ocupado.
 */
router.post('/register', async (req, res) => {
  try {
    const { username } = req.body
    
    // Validación básica de parámetros de entrada
    if (!username || typeof username !== 'string' || username.trim().length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters' })
      return
    }
    if (username.trim().length > 16) {
      res.status(400).json({ error: 'Username must be 16 characters or less' })
      return
    }
    
    // Registrar el usuario llamando al servicio correspondiente
    const result = await registerUser(username)
    res.json(result)
  } catch (err: any) {
    if (err.message === 'Username already taken') {
      res.status(409).json({ error: err.message })
      return
    }
    console.error('Register error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router

