import { api } from '../../services/api'
import { useGameStore } from '../../stores/gameStore'
import { auth, GoogleAuthProvider, signInWithPopup } from '../../services/firebase'
import { useIsMobile } from '../../hooks/useIsMobile'

/**
 * Logotipo oficial de Google en formato SVG para cumplir con las guías de marca.
 */
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginRight: 12 }}>
      <path
        fill="#EA4335"
        d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.54 14.98 1 12 1 7.35 1 3.39 3.65 1.54 7.54l3.86 3C6.31 7.58 8.97 5.04 12 5.04z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.51h6.46c-.28 1.48-1.11 2.73-2.36 3.58l3.67 2.85c2.14-1.98 3.72-4.89 3.72-8.6z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.54c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.54 6.96C.56 8.91 0 11.09 0 13.35s.56 4.44 1.54 6.39l3.86-3.2z"
      />
      <path
        fill="#34A853"
        d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.67-2.85c-1.1.74-2.52 1.18-4.29 1.18-3.03 0-5.69-2.54-6.6-6.51l-3.86 3C3.39 20.35 7.35 23 12 23z"
      />
    </svg>
  )
}

/**
 * Componente de inicio de sesión utilizando Google Sign-In.
 * Permite a los usuarios autenticarse con su cuenta de Google mediante un Popup.
 * Envía el ID Token obtenido al backend para su validación administrativa.
 */
export function UsernameInput() {
  const { setUserId, setUsername: setStoreUsername, setLoading, setError, loading } = useGameStore()
  const isMobile = useIsMobile()

  /**
   * Ejecuta el flujo de inicio de sesión con Google.
   */
  const handleGoogleSignIn = async () => {
    setLoading(true)
    setError(null)
    try {
      const provider = new GoogleAuthProvider()
      // Forzar que el selector de cuenta de Google se muestre siempre
      provider.setCustomParameters({ prompt: 'select_account' })
      
      // Abrir el popup de autenticación de Google
      const userCredential = await signInWithPopup(auth, provider)
      
      // Obtener el ID token de Firebase Auth
      const idToken = await userCredential.user.getIdToken()
      
      // Registrar/autenticar en el backend
      const result = await api.register(idToken)
      
      // Guardar sesión en Zustand
      setUserId(result.uid)
      setStoreUsername(result.username)
      
      // Guardar sesión en localStorage para persistencia
      localStorage.setItem('kb_userId', result.uid)
      localStorage.setItem('kb_username', result.username)
    } catch (err: any) {
      console.error('Google Sign-In error:', err)
      setError(err.message || 'Google Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      ...styles.card,
      padding: isMobile ? '32px 20px' : '48px 64px',
      gap: isMobile ? 18 : 24,
      maxWidth: isMobile ? '90%' : '500px',
    }}>
      <h1 style={{
        ...styles.title,
        fontSize: isMobile ? 28 : 42,
        letterSpacing: isMobile ? 4 : 8,
      }}>KEYS BATTLE</h1>
      <p style={styles.subtitle}>Sign in with Google to fight</p>
      
      <button
        style={{
          ...styles.button,
          opacity: loading ? 0.75 : 1,
          padding: isMobile ? '12px 20px' : '14px 28px',
          fontSize: isMobile ? 12 : 14,
        }}
        onClick={handleGoogleSignIn}
        disabled={loading}
      >
        <GoogleIcon />
        {loading ? 'CONNECTING...' : 'SIGN IN WITH GOOGLE'}
      </button>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 24,
    padding: '48px 64px',
    background: 'rgba(26,26,46,0.65)',
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.08)',
    backdropFilter: 'blur(8px)',
    textAlign: 'center',
    boxShadow: '0 0 40px rgba(0,0,0,0.5)',
    width: '100%',
  },
  title: {
    fontSize: 42,
    fontWeight: 900,
    color: '#fff',
    textShadow: '0 0 20px rgba(230,57,70,0.4), 0 0 40px rgba(69,123,157,0.2)',
    margin: 0,
    letterSpacing: 8,
    fontFamily: "'Courier New', monospace",
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    margin: 0,
    letterSpacing: 2,
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '14px 28px',
    fontSize: 14,
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.15)',
    background: '#ffffff',
    color: '#1a1a2e',
    cursor: 'pointer',
    fontWeight: 700,
    letterSpacing: 2,
    fontFamily: "'Courier New', monospace",
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
  },
}
