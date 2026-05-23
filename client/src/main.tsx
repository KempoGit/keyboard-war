import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

/**
 * Punto de entrada principal de la aplicación React.
 * Inicializa el contenedor virtual (Root) de React sobre el div `#root` de index.html
 * y renderiza el componente raíz `App` envuelto en `StrictMode` para detectar problemas en desarrollo.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

