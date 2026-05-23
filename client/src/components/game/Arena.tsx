import { Line } from '@react-three/drei'

/**
 * Componente interno que dibuja una rejilla (grid) de líneas 3D en la base de la arena.
 * Dibuja líneas horizontales y verticales separadas para formar una cuadrícula de 10x10.
 * Utiliza el componente `Line` de `@react-three/drei` que facilita trazar líneas con grosor en WebGL.
 */
function GridLines() {
  const lines: [number, number, number][][] = []
  for (let i = -5; i <= 5; i++) {
    // Definir líneas paralelas al eje Z
    lines.push([[-5, 0, i], [5, 0, i]])
    // Definir líneas paralelas al eje X
    lines.push([[i, 0, -5], [i, 0, 5]])
  }
  return (
    <group>
      {lines.map((points, idx) => (
        <Line key={idx} points={points} color="#2d2f35" lineWidth={0.5} />
      ))}
    </group>
  )
}

/**
 * Componente que representa el entorno tridimensional (Arena de batalla) donde luchan los personajes.
 * Define la geometría del suelo, el anillo delimitador de color rojo, luces del escenario y rejillas visuales.
 * Este componente debe renderizarse obligatoriamente dentro del elemento `<Canvas>` de `@react-three/fiber`.
 */
export function Arena() {
  const pillars: React.ReactNode[] = []
  const count = 12
  const radius = 5.8

  for (let i = 0; i < count; i++) {
    // Rotar ligeramente las columnas para que ninguna quede en el eje Z (X=0) bloqueando la vista de la cámara
    const angle = (i * 2 * Math.PI) / count + (Math.PI / count)
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    pillars.push(
      <group key={i} position={[x, -0.5, z]}>
        {/* Base de la columna */}
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.35, 0.2, 0.35]} />
          <meshStandardMaterial color="#3f414d" roughness={0.85} metalness={0.15} />
        </mesh>
        {/* Fuste de la columna */}
        <mesh position={[0, 1.7, 0]}>
          <cylinderGeometry args={[0.11, 0.13, 3.0, 8]} />
          <meshStandardMaterial color="#4a4d5c" roughness={0.8} metalness={0.2} />
        </mesh>
        {/* Capitel de la columna */}
        <mesh position={[0, 3.3, 0]}>
          <boxGeometry args={[0.3, 0.16, 0.3]} />
          <meshStandardMaterial color="#3f414d" roughness={0.85} metalness={0.15} />
        </mesh>
        {/* Pequeña gema de neón superior */}
        <mesh position={[0, 3.42, 0]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#e63946" emissive="#e63946" emissiveIntensity={1.5} />
        </mesh>
      </group>
    )
  }

  return (
    <group>
      {/* Suelo principal de piedra */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#525564" roughness={0.85} metalness={0.1} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.49, 0]}>
        <ringGeometry args={[4, 4.5, 64]} />
        <meshStandardMaterial
          color="#e63946"
          emissive="#e63946"
          emissiveIntensity={0.25}
          transparent
          opacity={0.4}
          side={2}
        />
      </mesh>

      <GridLines />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.48, 0]}>
        <planeGeometry args={[3, 3]} />
        <meshStandardMaterial
          color="#2d2f3d"
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Columnas del Coliseo */}
      {pillars}

      {/* Anillo superior (Architrave) del Coliseo */}
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.8, 0.06, 8, 48]} />
        <meshStandardMaterial color="#3f414d" roughness={0.8} metalness={0.2} />
      </mesh>

      {/* ILUMINACIÓN POTENCIADA (50% más de intensidad) */}
      <ambientLight intensity={1.0} />
      <directionalLight position={[0, 10, 5]} intensity={2.1} />
      <directionalLight position={[-5, 5, -5]} intensity={1.2} color="#457b9d" />
      <pointLight position={[0, 6, 0]} intensity={1.2} color="#ffd700" />
      <pointLight position={[-4, 3, 1]} intensity={1.35} color="#457b9d" />
      <pointLight position={[4, 3, 1]} intensity={1.35} color="#e63946" />
    </group>
  )
}


