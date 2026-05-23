import admin from 'firebase-admin'

// Inicializar la aplicación de Firebase.
// Cuando se despliega en Firebase Cloud Functions, la inicialización sin argumentos
// utiliza automáticamente las credenciales del entorno de ejecución.
if (!admin.apps.length) {
  admin.initializeApp()
}

/** Instancia del cliente de base de datos Firestore de nivel administrativo */
export const db = admin.firestore()
/** Instancia del módulo de autenticación de nivel administrativo */
export const auth = admin.auth()
/** Clase auxiliar para trabajar con marcas de tiempo nativas de Firestore */
export const Timestamp = admin.firestore.Timestamp
/** Clase auxiliar para operaciones de campo de Firestore (ej. incrementos) */
export const FieldValue = admin.firestore.FieldValue

