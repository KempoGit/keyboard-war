import admin from 'firebase-admin'
import { readFileSync } from 'fs'

/** Carga directa de la clave de la cuenta de servicio desde una variable de entorno en formato JSON */
const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
/** Ruta local al archivo JSON de credenciales de la cuenta de servicio */
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH

let credential: admin.credential.Credential | undefined

// Intentar cargar la credencial de cuenta de servicio de Firebase
if (serviceAccountRaw) {
  credential = admin.credential.cert(JSON.parse(serviceAccountRaw))
} else if (serviceAccountPath) {
  const content = readFileSync(serviceAccountPath, 'utf-8')
  credential = admin.credential.cert(JSON.parse(content))
} else {
  console.warn('No service account credentials found, using default credentials')
}

// Inicializar el SDK Admin de Firebase si aún no ha sido inicializado
if (!admin.apps.length) {
  admin.initializeApp(
    credential
      ? { credential }
      : { projectId: process.env.FIREBASE_PROJECT_ID || 'keyboard-war' }
  )
}

/** Instancia del cliente de base de datos Firestore de nivel administrativo */
export const db = admin.firestore()
/** Instancia del módulo de autenticación de nivel administrativo */
export const auth = admin.auth()
/** Clase auxiliar para trabajar con marcas de tiempo nativas de Firestore */
export const Timestamp = admin.firestore.Timestamp

