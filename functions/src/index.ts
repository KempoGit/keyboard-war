import { onRequest } from 'firebase-functions/v2/https'
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import battleRoutes from './routes/battles.js'

/**
 * Instancia de Express configurada para ejecutarse dentro del entorno de Firebase Cloud Functions.
 */
const app = express()
app.use(cors({ origin: true }))
app.use(express.json())

// Configuración de enrutadores
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/battles', battleRoutes)

/**
 * Endpoint básico para verificar el estado de salud de la Cloud Function (Health check).
 */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() })
})

/**
 * Cloud Function HTTPS de Firebase v2 que expone la aplicación Express.
 * Será accesible públicamente bajo una URL asignada por Firebase (ej: https://<region>-<project>.cloudfunctions.net/api).
 */
export const api = onRequest(
  {
    cors: true,
    invoker: 'public', // Permite que cualquier cliente invoque esta función sin autenticación previa de Google Cloud
  },
  app
)

