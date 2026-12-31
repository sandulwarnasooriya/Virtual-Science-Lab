import { useMemo } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer, ContactShadows } from '@react-three/drei';

/**
 * Procedural science laboratory: floor, walls, central bench, chemical shelf,
 * sink, electrical outlet and safety station.  No external textures — all
 * geometry + procedural materials so the scene renders offline.
 */

function Bench() {
  return (
    <group position={[0, 0, 0]}>
      {/* top */}
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.09, 2.4]} />
        <meshPhysicalMaterial color="#243642" roughness={0.42} metalness={0.12} clearcoat={0.6} clearcoatRoughness={0.35} />
      </mesh>
      {/* front face band */}
      <mesh position={[0, 0.84, 1.18]} castShadow>
        <boxGeometry args={[4.6, 0.07, 0.06]} />
        <meshStandardMaterial color="#0f2231" roughness={0.6} />
      </mesh>
      {/* legs */}
      {[
        [-2.1, 0.44, -1.0], [2.1, 0.44, -1.0], [-2.1, 0.44, 1.0], [2.1, 0.44, 1.0],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.12, 0.88, 0.12]} />
          <meshStandardMaterial color="#13293b" roughness={0.55} metalness={0.25} />
        </mesh>
      ))}
      {/* lower shelf */}
      <mesh position={[0, 0.28, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.3, 0.05, 2.1]} />
        <meshStandardMaterial color="#122838" roughness={0.7} />
      </mesh>
    </group>
  );
}

function ChemicalShelf() {
  const bottles = useMemo(
    () => [
      ['#6ee7b7', -1.55], ['#fbbf24', -1.05], ['#f87171', -0.55], ['#60a5fa', -0.05],
      ['#c084fc', 0.45], ['#34d399', 0.95], ['#fb7185', 1.45],
    ] as [string, number][],
    [],
  );
  return (
    <group position={[0, 2.05, -1.28]}>
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[3.9, 0.06, 0.34]} />
        <meshStandardMaterial color="#0e2233" roughness={0.5} metalness={0.2} />
      </mesh>
      {bottles.map(([c, x], i) => (
        <group key={i} position={[x, 0.15, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.055, 0.06, 0.2, 14]} />
            <meshPhysicalMaterial color={c} transparent opacity={0.55} roughness={0.08} metalness={0} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.06, 10]} />
            <meshStandardMaterial color="#d7e2ea" roughness={0.25} metalness={0.1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SinkUnit() {
  return (
    <group position={[2.35, 0.965, -0.55]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.03, 0.5]} />
        <meshStandardMaterial color="#9fb4c2" roughness={0.18} metalness={0.75} />
      </mesh>
      <mesh position={[-0.02, 0.2, -0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.4, 8]} />
        <meshStandardMaterial color="#c9d6df" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0.06, 0.38, -0.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.2, 8]} />
        <meshStandardMaterial color="#c9d6df" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}

function Outlet() {
  return (
    <group position={[-2.05, 1.35, -1.27]}>
      <mesh>
        <boxGeometry args={[0.34, 0.22, 0.03]} />
        <meshStandardMaterial color="#e6edf3" roughness={0.4} />
      </mesh>
      {[-0.06, 0.06].map((x, i) => (
        <mesh key={i} position={[x, 0.01, 0.02]}>
          <cylinderGeometry args={[0.022, 0.022, 0.02, 10]} />
          <meshStandardMaterial color="#2a3b49" />
        </mesh>
      ))}
      <mesh position={[0, 0.18, 0.015]}>
        <boxGeometry args={[0.36, 0.02, 0.02]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}

function SafetyStation() {
  return (
    <group position={[2.2, 1.32, -1.27]}>
      {/* first aid box */}
      <mesh castShadow>
        <boxGeometry args={[0.34, 0.24, 0.09]} />
        <meshStandardMaterial color="#f5f5f4" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.047]}>
        <boxGeometry args={[0.2, 0.03, 0.005]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      <mesh position={[0, 0, 0.047]}>
        <boxGeometry args={[0.03, 0.13, 0.005]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      {/* eyewash bottle */}
      <group position={[0.32, -0.02, 0]}>
        <mesh>
          <cylinderGeometry args={[0.05, 0.05, 0.16, 12]} />
          <meshPhysicalMaterial color="#4ade80" transparent opacity={0.6} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.02, 0.03, 0.08, 8]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      </group>
      {/* fire extinguisher */}
      <group position={[-0.34, -0.14, 0.03]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.3, 14]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.06, 8]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      </group>
    </group>
  );
}

export function LabRoom({ cheap = false }: { cheap?: boolean }) {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#11273a" roughness={0.92} metalness={0.05} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 3, -1.32]} receiveShadow>
        <planeGeometry args={[11, 6.2]} />
        <meshStandardMaterial color="#14364c" roughness={0.9} />
      </mesh>
      {/* side walls */}
      <mesh position={[-3.1, 3, 0.8]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6.4, 6.2]} />
        <meshStandardMaterial color="#122e42" roughness={0.95} />
      </mesh>
      <mesh position={[3.1, 3, 0.8]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6.4, 6.2]} />
        <meshStandardMaterial color="#122e42" roughness={0.95} />
      </mesh>
      {/* window glow panel on back wall */}
      <mesh position={[-0.6, 2.5, -1.3]}>
        <planeGeometry args={[1.9, 1.15]} />
        <meshBasicMaterial color="#134e5e" toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <mesh position={[-0.6, 2.5, -1.295]}>
        <planeGeometry args={[1.9, 1.15]} />
        <meshBasicMaterial color="#0b2733" transparent opacity={0.35} />
      </mesh>
      {[0, 1].map((i) => (
        <mesh key={i} position={[-0.6 + (i ? 0.32 : -0.32), 2.5, -1.29]}>
          <boxGeometry args={[0.03, 1.15, 0.01]} />
          <meshBasicMaterial color="#0a1d29" />
        </mesh>
      ))}
      <Bench />
      <ChemicalShelf />
      <SinkUnit />
      <Outlet />
      <SafetyStation />

      {/* lighting */}
      <ambientLight intensity={1.15} color="#d6ebf7" />
      <directionalLight
        position={[3.4, 6.4, 4.2]}
        intensity={2.9}
        color="#eaf6ff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      >
        <orthographicCamera attach="shadow-camera" args={[-6, 6, 6, -6, 0.1, 24]} />
      </directionalLight>
      <spotLight position={[-2.6, 4.4, 2.4]} intensity={26} angle={0.5} penumbra={0.7} color="#7dd3fc" castShadow={false} />
      <pointLight position={[2.4, 2.4, 1.6]} intensity={9} color="#ffcf7d" />
      <pointLight position={[-1.8, 3.2, 1.2]} intensity={9} color="#bfe6f5" />
      <pointLight position={[0, 3.6, 0.6]} intensity={12} color="#e8f4ff" />

      {/* procedural environment (offline, no HDR downloads) */}
      {!cheap && <Environment resolution={64}>
        <Lightformer intensity={1.6} position={[0, 5, -3]} scale={[10, 4, 1]} color="#dceeff" />
        <Lightformer intensity={0.9} position={[-5, 2, 2]} scale={[4, 6, 1]} color="#7dd3fc" />
        <Lightformer intensity={0.8} position={[5, 2, 2]} scale={[4, 6, 1]} color="#ffd28a" />
        <Lightformer intensity={0.5} position={[0, -3, 2]} scale={[8, 3, 1]} color="#0e2233" />
      </Environment>}

      {!cheap && <ContactShadows position={[0, 0.925, 0]} opacity={0.42} scale={9} blur={2.4} far={1.6} resolution={512} frames={1} />}
    </group>
  );
}
