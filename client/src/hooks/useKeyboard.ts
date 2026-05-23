import { useEffect, useRef } from 'react'

/**
 * Opciones para configurar los hooks de teclado.
 */
interface KeyboardHookOptions {
  /** Función callback que se ejecuta al presionar una tecla válida */
  onKeyPress: (key: string) => void
  /** Indica si la escucha de eventos de teclado está activa */
  enabled: boolean
}

/**
 * Hook personalizado para escuchar eventos de teclado en la ventana global del navegador.
 * Filtra las teclas presionadas para aceptar únicamente letras de la 'A' a la 'Z' (ignorando mayúsculas/minúsculas).
 * Evita el auto-disparo de eventos por mantener presionada la tecla (`e.repeat`).
 * 
 * *Nota didáctica:* Se utiliza un `useRef` para `onKeyPress` para evitar que el efecto (`useEffect`)
 * tenga que volver a registrar y desregistrar el listener del evento en el objeto `window` cada vez
 * que cambie la referencia de la función callback `onKeyPress`.
 * 
 * @param options Parámetros de configuración del hook.
 * @param options.onKeyPress Callback al presionar una tecla válida.
 * @param options.enabled Indica si el listener debe estar activo.
 */
export function useKeyboard({ onKeyPress, enabled }: KeyboardHookOptions) {
  const onKeyPressRef = useRef(onKeyPress)
  onKeyPressRef.current = onKeyPress

  useEffect(() => {
    if (!enabled) return

    const handler = (e: KeyboardEvent) => {
      // Ignorar si el foco está en un input o textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      // Ignorar pulsaciones prolongadas (autorepeat)
      if (e.repeat) return
      
      const key = e.key.toUpperCase()
      // Verificar si la tecla es una letra simple (A-Z)
      if (key.length === 1 && key >= 'A' && key <= 'Z') {
        onKeyPressRef.current(key)
      }
    }

    // Agregar el listener al montar el componente (o activar enabled)
    window.addEventListener('keydown', handler)
    
    // Limpieza (cleanup): desregistrar el listener al desmontar el componente
    return () => window.removeEventListener('keydown', handler)
  }, [enabled])
}

/**
 * Hook personalizado alternativo diseñado para el uso en dispositivos móviles
 * (actualmente comparte la misma lógica que `useKeyboard`).
 * 
 * @param options Parámetros de configuración del hook.
 * @param options.onKeyPress Callback al presionar una tecla válida.
 * @param options.enabled Indica si el listener debe estar activo.
 */
export function useMobileKeyboard({ onKeyPress, enabled }: KeyboardHookOptions) {
  const onKeyPressRef = useRef(onKeyPress)
  onKeyPressRef.current = onKeyPress

  useEffect(() => {
    if (!enabled) return
    
    const handler = (e: KeyboardEvent) => {
      // Ignorar si el foco está en un input o textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      if (e.repeat) return
      const key = e.key.toUpperCase()
      if (key.length === 1 && key >= 'A' && key <= 'Z') {
        onKeyPressRef.current(key)
      }
    }
    
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [enabled])
}

