import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSpring, animated } from '@react-spring/three'
import * as THREE from 'three'

/**
 * Grupo tridimensional animado utilizando `@react-spring/three`.
 * Permite animar de forma reactiva propiedades como la posición vertical global.
 */
const AnimatedGroup = animated('group')

/**
 * Propiedades que recibe el componente Fighter.
 */
interface FighterProps {
  /** Posición en el espacio 3D [X, Y, Z] del luchador */
  position: [number, number, number]
  /** Color en formato hexadecimal del traje del luchador */
  color: string
  /** Puntos de vida actuales. Si es menor o igual a 0, el luchador cae derrotado */
  hp: number
  /** Indica si este luchador es el retador (mira a la derecha) o el oponente (mira a la izquierda) */
  isRetador: boolean
  /** Indica si el luchador está ejecutando un golpe en este momento */
  isAttacking: boolean
  /** Indica si el luchador fue noqueado temporalmente al perder un round y debe caer/levantarse */
  isKnockedDown?: boolean
}

/**
 * Componente 3D que representa a un luchador cibernético con detalles realistas y movimientos avanzados.
 */
export function Fighter({ position, color, hp, isRetador, isAttacking, isKnockedDown }: FighterProps) {
  // Referencias a los componentes de la jerarquía 3D para animarlos manualmente por frame
  const groupRef = useRef<THREE.Group>(null)
  const torsoRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const leftForearmRef = useRef<THREE.Group>(null)
  const rightForearmRef = useRef<THREE.Group>(null)
  const leftThighRef = useRef<THREE.Group>(null)
  const rightThighRef = useRef<THREE.Group>(null)
  const leftKneeRef = useRef<THREE.Group>(null)
  const rightKneeRef = useRef<THREE.Group>(null)

  // Estados de animación internos almacenados en referencias (evitan renderizados de React)
  const punchSide = useRef<'left' | 'right'>('right')
  const punchTime = useRef(0)
  const punchActive = useRef(false)
  const prevAttacking = useRef(false)
  const prevKnockedDown = useRef(false)
  const knockDownTime = useRef(0)

  // Estados locales de React para el renderizado del efecto de golpe
  const [hitActive, setHitActive] = useState(false)
  const [hitPosition, setHitPosition] = useState<[number, number, number]>([0, 0, 0])
  const [hitScale, setHitScale] = useState(0)

  // Referencias para control de daño, flinch y tipos de golpes (variación)
  const prevHp = useRef(hp)
  const hitEffectActive = useRef(false)
  const hitEffectTime = useRef(0)
  const flinchActive = useRef(false)
  const flinchTime = useRef(0)
  const punchType = useRef<'jab' | 'cross' | 'hook' | 'kick'>('jab')
  const punchDuration = useRef(400)

  /** Determina si el luchador ha sido derrotado */
  const dead = hp <= 0

  const mainColor = color
  const metalColor = '#1f2026'
  const jointColor = '#111116'
  const glowColor = isRetador ? '#00f3ff' : '#ff003c'


  /**
   * Resorte de animación de `@react-spring/three` para hundir al luchador
   * suavemente por debajo del suelo de la arena cuando es derrotado.
   */
  const { posY } = useSpring({
    posY: dead ? -1.8 : 0,
    config: { tension: 150, friction: 18 },
  })

  // Bucle de renderizado 3D de React Three Fiber (aprox. 60 FPS)
  useFrame((_, delta) => {
    if (!groupRef.current) return

    // --- DETECTOR DE DAÑO (HIT EFFECT & FLINCH) ---
    if (hp < prevHp.current && !dead) {
      setHitActive(true)
      setHitScale(0)
      hitEffectActive.current = true
      hitEffectTime.current = 0

      // Posicionar el golpe aleatoriamente en el torso o la cabeza
      const hitX = (Math.random() - 0.5) * 0.35
      const hitY = 0.6 + Math.random() * 0.7
      const hitZ = 0.22 + Math.random() * 0.08
      setHitPosition([hitX, hitY, hitZ])

      // Iniciar retroceso físico (flinch)
      flinchActive.current = true
      flinchTime.current = 0
    }
    prevHp.current = hp

    // Avanzar efecto de golpe
    if (hitEffectActive.current) {
      hitEffectTime.current += delta
      const progress = Math.min(1, hitEffectTime.current / 0.26) // 260ms de duración
      setHitScale(progress)
      if (progress >= 1) {
        hitEffectActive.current = false
        setHitActive(false)
      }
    }

    // Avanzar tiempo del flinch
    if (flinchActive.current) {
      flinchTime.current += delta
      if (flinchTime.current >= 0.2) { // 200ms de duración
        flinchActive.current = false
      }
    }

    // --- DETECTAR INICIO DE ATAQUE ---
    if (isAttacking && !prevAttacking.current) {
      punchActive.current = true
      punchTime.current = 0
      // Alternar extremidad para el ataque actual (izquierda <-> derecha)
      punchSide.current = punchSide.current === 'left' ? 'right' : 'left'

      // Seleccionar un ataque aleatorio (golpes o patada)
      const types: ('jab' | 'cross' | 'hook' | 'kick')[] = ['jab', 'cross', 'hook', 'kick']
      punchType.current = types[Math.floor(Math.random() * types.length)]
      // Diferentes velocidades para cada ataque
      punchDuration.current = punchType.current === 'jab' ? 240 : punchType.current === 'cross' ? 360 : punchType.current === 'kick' ? 400 : 420
    }
    prevAttacking.current = isAttacking

    // --- AVANZAR TIEMPO DEL GOLPE ---
    if (punchActive.current) {
      punchTime.current += delta * 1000 // Convertir segundos a milisegundos
      if (punchTime.current >= punchDuration.current) {
        punchActive.current = false
        punchTime.current = punchDuration.current
      }
    }

    // --- ANIMACIÓN DE MUERTE / COLAPSO ---
    if (dead) {
      // Lerp suave hacia las rotaciones de colapso de un cuerpo inerte
      if (torsoRef.current) {
        torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, 0.65, delta * 4)
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, 0.1, delta * 4)
      }
      if (headRef.current) {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.45, delta * 4)
      }
      // Los brazos caen hacia los lados de forma inerte
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.3, delta * 4)
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.15, delta * 4)
      }
      if (leftForearmRef.current) {
        leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, 0.2, delta * 4)
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.3, delta * 4)
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.15, delta * 4)
      }
      if (rightForearmRef.current) {
        rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, 0.2, delta * 4)
      }
      return
    }

    // --- ANIMACIÓN DE CAÍDA Y LEVANTADA (KNOCKDOWN) ---
    if (isKnockedDown) {
      if (!prevKnockedDown.current) {
        knockDownTime.current = 0
        prevKnockedDown.current = true
      }
      knockDownTime.current += delta

      const time = knockDownTime.current
      let targetRotX = 0
      let targetPosY = 0

      if (time < 1.2) {
        // Fase 1: Caída de espaldas (0s a 1.2s)
        const progress = time / 1.2
        const easeIn = progress * progress
        targetRotX = -(Math.PI / 2.2) * easeIn
        targetPosY = -0.45 * easeIn
      } else if (time < 2.5) {
        // Fase 2: Levantarse (1.2s a 2.5s)
        const progress = (time - 1.2) / 1.3
        const easeOut = progress * (2 - progress) // easeOutQuad
        targetRotX = -(Math.PI / 2.2) * (1 - easeOut)
        targetPosY = -0.45 * (1 - easeOut)
      } else {
        // Mantenerse de pie al terminar
        targetRotX = 0
        targetPosY = 0
      }

      // Aplicar transformaciones de caída
      groupRef.current.rotation.x = targetRotX
      groupRef.current.position.y = targetPosY

      // Brazos y torso inertes/relajados durante la caída, regresando a la guardia al levantarse
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.4, delta * 8)
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.1, delta * 8)
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.4, delta * 8)
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.1, delta * 8)
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, 0, delta * 8)
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, 0, delta * 8)
      }
      if (headRef.current) {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0, delta * 8)
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, 0, delta * 8)
      }

      return
    }

    // Resetear rotación X y posición del grupo si venimos de un knockdown
    if (prevKnockedDown.current) {
      groupRef.current.rotation.x = 0
      groupRef.current.position.y = 0
      prevKnockedDown.current = false
    }

    // --- ANIMACIONES DEL LUCHADOR ACTIVO (ESTANCIA E IDLE) ---
    // Movimiento sinusoidal para la respiración y balanceo de guardia activa
    const timeSec = Date.now() * 0.001
    const breathing = Math.sin(timeSec * 3) * 0.02
    const idleSway = Math.sin(timeSec * 1.5) * 0.04

    // Bobbing general del cuerpo
    groupRef.current.position.y = breathing * 1.5

    // Calcular progreso del golpe actual (de 0 a 1)
    const t = punchTime.current / punchDuration.current
    const punchProgress = punchActive.current ? Math.sin(t * Math.PI) : 0
    const isLeftPunch = punchSide.current === 'left'

    // Definición de las posiciones de la guardia activa
    const leftGuardX = 0.15 * Math.sin(timeSec * 3 + 0.5) * 0.2
    const leftGuardZ = 0.2
    const rightGuardX = 0.15 * Math.sin(timeSec * 3 - 0.5) * 0.2
    const rightGuardZ = -0.2

    // 1. ROTACIÓN Y FLINCH DEL TORSO (Giro de cadera y flexión)
    if (torsoRef.current) {
      let targetTorsoY = idleSway
      let targetTorsoX = breathing
      let targetTorsoZ = 0

      if (punchActive.current) {
        const factor = isLeftPunch ? -1 : 1
        if (punchType.current === 'jab') {
          targetTorsoY = factor * 0.25 * punchProgress
        } else if (punchType.current === 'cross') {
          targetTorsoY = factor * 0.45 * punchProgress
          targetTorsoX = 0.18 * punchProgress // Leve inclinación hacia adelante
        } else if (punchType.current === 'hook') {
          targetTorsoY = factor * 0.65 * punchProgress
          targetTorsoZ = -factor * 0.12 * punchProgress // Inclinación lateral
        } else if (punchType.current === 'kick') {
          targetTorsoY = factor * 0.35 * punchProgress
          targetTorsoX = -0.15 * punchProgress // Inclinación hacia atrás para balancear
        }
      }

      // Aplicar flinch recoil si se recibe golpe
      if (flinchActive.current) {
        const flinchT = flinchTime.current / 0.2
        const flinchProgress = Math.sin(Math.min(1, flinchT) * Math.PI)
        torsoRef.current.position.z = -0.24 * flinchProgress
        targetTorsoX += 0.2 * flinchProgress // Cabeza/torso hacia atrás
      } else {
        torsoRef.current.position.z = THREE.MathUtils.lerp(torsoRef.current.position.z, 0, delta * 15)
      }

      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targetTorsoX, delta * 12)
      torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, targetTorsoY, delta * 12)
      torsoRef.current.rotation.z = THREE.MathUtils.lerp(torsoRef.current.rotation.z, targetTorsoZ, delta * 12)
    }

    // 2. MOVIMIENTO DE LA CABEZA
    if (headRef.current) {
      let targetHeadY = -idleSway * 0.5
      let targetHeadX = breathing * 0.5

      if (punchActive.current) {
        const factor = isLeftPunch ? 0.12 : -0.12
        targetHeadY = factor * punchProgress
      }

      if (flinchActive.current) {
        const flinchT = flinchTime.current / 0.2
        const flinchProgress = Math.sin(Math.min(1, flinchT) * Math.PI)
        targetHeadX += 0.25 * flinchProgress // Cabeza hacia atrás
      }

      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetHeadX, delta * 12)
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadY, delta * 12)
    }

    // 3. ANIMAR BRAZO IZQUIERDO (Golpe, Guardia Pasiva de bloqueo, o Guardia Idle)
    if (leftArmRef.current && leftForearmRef.current) {
      if (punchActive.current && isLeftPunch && punchType.current !== 'kick') {
        // Golpe con el brazo izquierdo (animación según tipo)
        if (punchType.current === 'jab') {
          leftArmRef.current.rotation.x = -1.4 * punchProgress
          leftArmRef.current.rotation.z = 0.08 * (1 - punchProgress)
          leftForearmRef.current.rotation.x = 1.1 - 1.0 * punchProgress
        } else if (punchType.current === 'cross') {
          leftArmRef.current.rotation.x = -1.45 * punchProgress
          leftArmRef.current.rotation.z = 0.05 * (1 - punchProgress)
          leftForearmRef.current.rotation.x = 1.1 - 1.05 * punchProgress
        } else {
          // Hook (gancho lateral curvo)
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.65, delta * 18)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, -0.6, delta * 18)
          leftForearmRef.current.rotation.x = 1.25 // Codo doblado a 90 grados
        }
      } else if (punchActive.current && !isLeftPunch && punchType.current !== 'kick') {
        // Guardia pasiva de bloqueo (el brazo izquierdo protege la barbilla)
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.6, delta * 15)
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.4, delta * 15)
        leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, 1.25, delta * 15)
      } else {
        // Guardia Normal en reposo (Idle)
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, leftGuardX, delta * 14)
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, leftGuardZ, delta * 14)
        leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, 1.1, delta * 14)
      }
    }

    // 4. ANIMAR BRAZO DERECHO (Golpe, Guardia Pasiva de bloqueo, o Guardia Idle)
    if (rightArmRef.current && rightForearmRef.current) {
      if (punchActive.current && !isLeftPunch && punchType.current !== 'kick') {
        // Golpe con el brazo derecho (animación según tipo)
        if (punchType.current === 'jab') {
          rightArmRef.current.rotation.x = -1.4 * punchProgress
          rightArmRef.current.rotation.z = -0.08 * (1 - punchProgress)
          rightForearmRef.current.rotation.x = 1.1 - 1.0 * punchProgress
        } else if (punchType.current === 'cross') {
          rightArmRef.current.rotation.x = -1.45 * punchProgress
          rightArmRef.current.rotation.z = -0.05 * (1 - punchProgress)
          rightForearmRef.current.rotation.x = 1.1 - 1.05 * punchProgress
        } else {
          // Hook (gancho lateral curvo)
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.65, delta * 18)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0.6, delta * 18)
          rightForearmRef.current.rotation.x = 1.25
        }
      } else if (punchActive.current && isLeftPunch && punchType.current !== 'kick') {
        // Guardia pasiva de bloqueo (el brazo derecho protege la barbilla)
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.6, delta * 15)
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.4, delta * 15)
        rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, 1.25, delta * 15)
      } else {
        // Guardia Normal en reposo (Idle)
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rightGuardX, delta * 14)
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, rightGuardZ, delta * 14)
        rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, 1.1, delta * 14)
      }
    }

    // --- ANIMAR PIERNAS (IDLE STANCE Y PATADAS) ---
    let leftThighRotX = 0.1
    let leftKneeRotX = -0.2
    let rightThighRotX = 0.1
    let rightKneeRotX = -0.2

    leftKneeRotX += breathing * 0.3
    rightKneeRotX += breathing * 0.3

    if (punchActive.current && punchType.current === 'kick') {
      const isLeftKick = punchSide.current === 'left'
      if (isLeftKick) {
        leftThighRotX = -1.35 * punchProgress
        leftKneeRotX = -0.9 * (1 - punchProgress)
        rightThighRotX = 0.22 * punchProgress
        rightKneeRotX = -0.45 * punchProgress
      } else {
        rightThighRotX = -1.35 * punchProgress
        rightKneeRotX = -0.9 * (1 - punchProgress)
        leftThighRotX = 0.22 * punchProgress
        leftKneeRotX = -0.45 * punchProgress
      }
    }

    if (leftThighRef.current) {
      leftThighRef.current.rotation.x = THREE.MathUtils.lerp(leftThighRef.current.rotation.x, leftThighRotX, delta * 12)
    }
    if (leftKneeRef.current) {
      leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, leftKneeRotX, delta * 12)
    }
    if (rightThighRef.current) {
      rightThighRef.current.rotation.x = THREE.MathUtils.lerp(rightThighRef.current.rotation.x, rightThighRotX, delta * 12)
    }
    if (rightKneeRef.current) {
      rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, rightKneeRotX, delta * 12)
    }
  })

  // Rotar el modelo completo 90 grados para que queden frente a frente en la arena
  const rotY = isRetador ? Math.PI / 2 : -Math.PI / 2

  return (
    <AnimatedGroup
      ref={groupRef}
      position={position}
      rotation-y={rotY}
    >
      <animated.group position-y={posY}>
        
        {/* PIERNA IZQUIERDA (Articulada) */}
        <group ref={leftThighRef} position={[-0.22, 0.54, 0]}>
          {/* Muslo */}
          <mesh position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.07, 0.05, 0.32]} />
            <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.75} />
          </mesh>
          {/* Banda de neón muslo */}
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.072, 0.012, 8, 16]} />
            <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
          </mesh>
          {/* Rodilla */}
          <mesh position={[0, -0.32, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color={metalColor} roughness={0.4} />
          </mesh>
          {/* Articulación de Rodilla / Pantorrilla */}
          <group ref={leftKneeRef} position={[0, -0.32, 0]}>
            {/* Pantorrilla */}
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.05, 0.04, 0.32]} />
              <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.75} />
            </mesh>
            {/* Pie */}
            <mesh position={[0, -0.36, 0.06]}>
              <boxGeometry args={[0.12, 0.08, 0.2]} />
              <meshStandardMaterial color={jointColor} roughness={0.8} />
            </mesh>
          </group>
        </group>

        {/* PIERNA DERECHA (Articulada) */}
        <group ref={rightThighRef} position={[0.22, 0.54, 0]}>
          {/* Muslo */}
          <mesh position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.07, 0.05, 0.32]} />
            <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.75} />
          </mesh>
          {/* Banda de neón muslo */}
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.072, 0.012, 8, 16]} />
            <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
          </mesh>
          {/* Rodilla */}
          <mesh position={[0, -0.32, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color={metalColor} roughness={0.4} />
          </mesh>
          {/* Articulación de Rodilla / Pantorrilla */}
          <group ref={rightKneeRef} position={[0, -0.32, 0]}>
            {/* Pantorrilla */}
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.05, 0.04, 0.32]} />
              <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.75} />
            </mesh>
            {/* Pie */}
            <mesh position={[0, -0.36, 0.06]}>
              <boxGeometry args={[0.12, 0.08, 0.2]} />
              <meshStandardMaterial color={jointColor} roughness={0.8} />
            </mesh>
          </group>
        </group>

        {/* CADERA / PELVIS */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.55, 0.16, 0.32]} />
          <meshStandardMaterial color={metalColor} roughness={0.4} metalness={0.8} />
        </mesh>

        {/* GRUPO TORSO (Contiene pecho, cabeza y brazos para rotar al golpear) */}
        <group ref={torsoRef} position={[0, 0.8, 0]}>
          {/* Columna vertebral (articulación de cintura) */}
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.09, 0.11, 0.22]} />
            <meshStandardMaterial color={jointColor} roughness={0.6} />
          </mesh>

          {/* Pecho Superior / Torso */}
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[0.72, 0.42, 0.36]} />
            <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.8} />
          </mesh>

          {/* Placas de armadura en el pecho */}
          <mesh position={[-0.16, 0.38, 0.185]}>
            <boxGeometry args={[0.22, 0.28, 0.02]} />
            <meshStandardMaterial color={metalColor} roughness={0.15} metalness={0.95} />
          </mesh>
          <mesh position={[0.16, 0.38, 0.185]}>
            <boxGeometry args={[0.22, 0.28, 0.02]} />
            <meshStandardMaterial color={metalColor} roughness={0.15} metalness={0.95} />
          </mesh>

          {/* Hombro decorativo / Hombreras cibernéticas */}
          <mesh position={[-0.38, 0.5, 0]}>
            <boxGeometry args={[0.16, 0.12, 0.38]} />
            <meshStandardMaterial color={metalColor} roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0.38, 0.5, 0]}>
            <boxGeometry args={[0.16, 0.12, 0.38]} />
            <meshStandardMaterial color={metalColor} roughness={0.3} metalness={0.8} />
          </mesh>

          {/* Núcleo de Energía en el Pecho (Glow Core) */}
          <mesh position={[0, 0.38, 0.195]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 24]} />
            <meshStandardMaterial
              color={glowColor}
              emissive={glowColor}
              emissiveIntensity={2.0}
            />
          </mesh>

          {/* GRUPO CABEZA (con visor) */}
          <group ref={headRef} position={[0, 0.6, 0]}>
            {/* Cuello */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.06, 0.07, 0.12]} />
              <meshStandardMaterial color={jointColor} roughness={0.6} />
            </mesh>
            
            {/* Cabeza / Casco esférico */}
            <mesh position={[0, 0.24, 0]}>
              <sphereGeometry args={[0.23, 24, 24]} />
              <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.8} />
            </mesh>

            {/* Visor de neón del Casco */}
            <mesh position={[0, 0.25, 0.19]}>
              <boxGeometry args={[0.28, 0.05, 0.08]} />
              <meshStandardMaterial
                color={glowColor}
                emissive={glowColor}
                emissiveIntensity={2.5}
              />
            </mesh>
          </group>

          {/* BRAZO IZQUIERDO ARTICULADO */}
          <group ref={leftArmRef} position={[-0.42, 0.44, 0]}>
            {/* Articulación de Hombro */}
            <mesh>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial color={metalColor} roughness={0.4} />
            </mesh>
            
            {/* Brazo Superior */}
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.055, 0.045, 0.36]} />
              <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.7} />
            </mesh>

            {/* Banda de neón en bíceps */}
            <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.062, 0.012, 8, 16]} />
              <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
            </mesh>

            {/* Codo */}
            <mesh position={[0, -0.34, 0.02]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={jointColor} roughness={0.4} />
            </mesh>

            {/* Antebrazo y Puño */}
            <group ref={leftForearmRef} position={[0, -0.34, 0.02]}>
              {/* Antebrazo (apunta hacia adelante/arriba en guardia) */}
              <mesh position={[0.05, 0.16, 0.15]} rotation={[0.8, 0, -0.2]}>
                <cylinderGeometry args={[0.05, 0.04, 0.36]} />
                <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.7} />
              </mesh>
              {/* Banda de neón en antebrazo */}
              <mesh position={[0.05, 0.16, 0.15]} rotation={[0.8, 0, -0.2]}>
                <cylinderGeometry args={[0.054, 0.054, 0.06, 16]} />
                <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
              </mesh>
              {/* Puño / Mano */}
              <mesh position={[0.09, 0.28, 0.27]}>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshStandardMaterial color={jointColor} roughness={0.5} />
              </mesh>
            </group>
          </group>

          {/* BRAZO DERECHO ARTICULADO */}
          <group ref={rightArmRef} position={[0.42, 0.44, 0]}>
            {/* Articulación de Hombro */}
            <mesh>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshStandardMaterial color={metalColor} roughness={0.4} />
            </mesh>
            
            {/* Brazo Superior */}
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.055, 0.045, 0.36]} />
              <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.7} />
            </mesh>

            {/* Banda de neón en bíceps */}
            <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.062, 0.012, 8, 16]} />
              <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
            </mesh>

            {/* Codo */}
            <mesh position={[0, -0.34, 0.02]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={jointColor} roughness={0.4} />
            </mesh>

            {/* Antebrazo y Puño */}
            <group ref={rightForearmRef} position={[0, -0.34, 0.02]}>
              {/* Antebrazo (apunta hacia adelante/arriba en guardia) */}
              <mesh position={[-0.05, 0.16, 0.15]} rotation={[0.8, 0, 0.2]}>
                <cylinderGeometry args={[0.05, 0.04, 0.36]} />
                <meshStandardMaterial color={mainColor} roughness={0.25} metalness={0.7} />
              </mesh>
              {/* Banda de neón en antebrazo */}
              <mesh position={[-0.05, 0.16, 0.15]} rotation={[0.8, 0, 0.2]}>
                <cylinderGeometry args={[0.054, 0.054, 0.06, 16]} />
                <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} />
              </mesh>
              {/* Puño / Mano */}
              <mesh position={[-0.09, 0.28, 0.27]}>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshStandardMaterial color={jointColor} roughness={0.5} />
              </mesh>
            </group>
          </group>

          {/* EFECTO DE GOLPE (SPARKS / FLASH) EN DIFERENTES LUGARES */}
          {hitActive && (
            <group position={hitPosition}>
              {/* Anillo de chispas en expansión */}
              <mesh rotation={[Math.random() * Math.PI, Math.random() * Math.PI, 0]}>
                <torusGeometry args={[hitScale * 0.45, 0.045 * (1 - hitScale), 8, 24]} />
                <meshStandardMaterial
                  color={glowColor}
                  emissive={glowColor}
                  emissiveIntensity={2.5}
                  transparent
                  opacity={1 - hitScale}
                />
              </mesh>
              {/* Esfera de flash central */}
              <mesh>
                <sphereGeometry args={[hitScale * 0.28, 16, 16]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive={glowColor}
                  emissiveIntensity={3.5}
                  transparent
                  opacity={(1 - hitScale) * 0.9}
                />
              </mesh>
            </group>
          )}

        </group>

      </animated.group>
    </AnimatedGroup>
  )
}
