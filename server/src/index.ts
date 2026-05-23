import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import battleRoutes from './routes/battles.js'

/**
 * Instancia principal de Express para la aplicación de servidor local Keys Battle.
 */
const app = express()

/** Puerto de escucha del servidor, por defecto 3001 si no se define en las variables de entorno */
const PORT = process.env.PORT || 3001

// Middleware para habilitar CORS (Cross-Origin Resource Sharing), permitiendo peticiones del cliente React
app.use(cors({ origin: true }))

// Middleware para interpretar solicitudes con cuerpo en formato JSON
app.use(express.json())

// Configuración de enrutadores para los módulos del juego
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/battles', battleRoutes)

/**
 * Endpoint básico para verificar el estado de salud del servidor (Health check).
 */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() })
})

// Iniciar la escucha del servidor en el puerto especificado
app.listen(PORT, () => {
  console.log(`Keys Battle server running on port ${PORT}`)
})

export default app

