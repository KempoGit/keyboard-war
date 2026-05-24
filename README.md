# Keyboard War 🥊⌨️

**Keyboard War** es un emocionante juego de lucha multijugador en 3D en tiempo real controlado por velocidad de teclado. Los jugadores se enfrentan en un coliseo romano tridimensional, sincronizados mediante Firebase Firestore. Cada jugador debe presionar las teclas correspondientes que aparecen en pantalla para ejecutar combos de golpes (Jabs, Crosses, Hooks) y patadas contra su oponente, mientras acumula puntos para el Ranking Global.

El juego está diseñado con compatibilidad móvil completa, soportando tanto gestos táctiles (teclado virtual neon en pantalla) como el teclado nativo de tu teléfono inteligente mediante una perspectiva de cámara cenital optimizada.

---

## 🚀 Características Principales

* **Combate 3D Multijugador en Tiempo Real**: Físicas y animaciones fluidas (golpes, patadas, tambaleos y caídas por K.O.) utilizando Three.js y React Three Fiber.
* **Sistema de Autenticación con Google**: Registro e inicio de sesión seguros mediante Firebase Auth.
* **Teclado Inteligente para Móviles**: Input invisible que despliega el teclado nativo del teléfono y oculta dinámicamente el teclado virtual en pantalla para optimizar el espacio visual.
* **Modo Espectador**: Permite a otros usuarios buscar partidas activas por correo electrónico y unirse en tiempo real de forma pasiva (con controles deshabilitados y marcador neutral).
* **Ranking Global (Top 10)**: Panel glassmórfico interactivo que lista a los mejores luchadores con más puntos acumulados en la base de datos de manera transaccional.

---

## 🛠️ Stack Tecnológico

* **Frontend**: React (TypeScript), Vite, React Three Fiber (Three.js), Zustand (Gestión de estado).
* **Backend**: Node.js, Express, Firebase Admin SDK.
* **Cloud Functions**: Firebase Cloud Functions (Express API & Triggers).
* **Base de Datos & Auth**: Firebase Firestore y Firebase Authentication (Google OAuth).

---

## 📁 Estructura del Proyecto

El repositorio está organizado como un monorepositorio con las siguientes carpetas:

```text
├── client/          # Aplicación React + Vite (Interfaz Web 3D)
├── server/          # Servidor REST de Node/Express (Matchmaking y Lógica de Teclas)
├── functions/       # Cloud Functions de Firebase (API y Triggers transaccionales)
├── firebase.json    # Configuración de despliegue de Firebase Hosting y Rules
└── package.json     # Scripts globales para el desarrollo local coordinado
```

---

## ⚙️ Configuración y Variables de Entorno

### 1. Frontend (`client/`)
Crea un archivo `.env` dentro de la carpeta `client/` basándote en `client/.env.example`:

```env
VITE_FIREBASE_API_KEY=tu-api-key
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=tu-sender-id
VITE_FIREBASE_APP_ID=tu-app-id
VITE_API_URL=http://localhost:3001/api # URL de la API del servidor local
```

### 2. Backend (`server/`)
1. Descarga el archivo de credenciales de tu cuenta de servicio de Firebase desde la consola (Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada).
2. Guarda el archivo descargado como `server/service-account.json` (*Ignorado en Git por seguridad*).
3. Crea un archivo `.env` en la carpeta `server/`:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=./service-account.json
```

---

## 📦 Instalación y Desarrollo Local

### Paso 1: Clonar e Instalar dependencias
Instala las dependencias en la raíz del proyecto y en cada uno de los subproyectos:

```bash
# Instalar dependencias del root (coordinación)
npm install

# Instalar dependencias del Cliente
cd client && npm install

# Instalar dependencias del Servidor
cd ../server && npm install

# Instalar dependencias de Cloud Functions
cd ../functions && npm install
```

### Paso 2: Ejecutar en Entorno Local
Puedes levantar los entornos de desarrollo de forma independiente utilizando los scripts configurados en el `package.json` raíz:

```bash
# Levantar el Cliente (Vite en http://localhost:5173)
npm run dev:client

# Levantar el Servidor Express (en http://localhost:3001)
npm run dev:server
```

---

## 🚀 Despliegue en Producción (Firebase)

El despliegue está automatizado para subir el Frontend a Firebase Hosting y las API/Triggers a Firebase Cloud Functions:

```bash
# Construye el bundle del cliente y lo despliega a Firebase Hosting/Functions
npm run deploy
```

Asegúrate de haber iniciado sesión previamente en la CLI de Firebase (`firebase login`) y de tener el proyecto correcto seleccionado en tu `.firebaserc`.
