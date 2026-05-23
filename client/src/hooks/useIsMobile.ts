import { useState, useEffect } from 'react'

/**
 * Hook personalizado para detectar de forma reactiva si la pantalla actual
 * es un dispositivo móvil (o tiene un ancho de pantalla menor que un breakpoint específico).
 * 
 * @param breakpoint Ancho máximo de pantalla en píxeles para considerar el dispositivo como móvil. Por defecto 768.
 * @returns boolean true si la pantalla actual es menor o igual al breakpoint.
 */
export function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkIsMobile = () => {
      const isMobileSize = window.innerWidth <= breakpoint
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      setIsMobile(isMobileSize || isMobileUA)
    }

    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [breakpoint])

  return isMobile
}
