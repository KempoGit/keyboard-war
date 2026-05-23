import { Router } from 'express'
import { registerGoogleUser } from '../services/authService.js'
import { auth } from '../services/firebase.js'

const router = Router()

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Registra o inicia sesión para un usuario autenticado con Google mediante su idToken.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               idToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Usuario autenticado y registrado exitosamente.
 *       400:
 *         description: Token inválido o ausente.
 *       401:
 *         description: Token de autenticación expirado o inválido.
 *       500:
 *         description: Error interno de servidor o falla de Firebase Auth.
 */
router.post('/register', async (req, res) => {
  try {
    const { idToken } = req.body
    
    if (!idToken || typeof idToken !== 'string') {
      res.status(400).json({ error: 'idToken is required and must be a string' })
      return
    }
    
    // Verificar administrativamente el ID Token de Firebase
    const decodedToken = await auth.verifyIdToken(idToken)
    const uid = decodedToken.uid
    
    // Obtener un nombre inicial a partir del nombre en Google o el correo electrónico
    const displayName = decodedToken.name || decodedToken.email?.split('@')[0] || 'Player'
    const email = decodedToken.email || ''
    
    // Registrar o recuperar la cuenta del usuario de Google
    const result = await registerGoogleUser(uid, displayName, email)
    res.json(result)
  } catch (err: any) {
    console.error('Google registration/verification error:', err)
    res.status(401).json({ error: 'Invalid or expired authentication token' })
  }
})

export default router

