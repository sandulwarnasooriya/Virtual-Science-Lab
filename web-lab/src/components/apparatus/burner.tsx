import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/** Animated Bunsen-burner flame (cone shader) + hot-particle emitter. */
const QA_MODE = typeof window !== 'undefined' && /(\?|&)qa=1/.test(window.location.search);

export function BunsenBurner({
  position = [0, 0, 0] as [number, number, number],
  lit = true,
  intensity = 1,
  airHole = 0.5,
}) {
  const flame = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const outer = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Points>(null);
  const t = useRef(0);

  const sparkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 40;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.04;
      arr[i * 3 + 1] = Math.random() * 0.3;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useFrame((_, dt) => {
    t.current += dt;
    if (!flame.current) return;
    if (QA_MODE) {
      // static flame: no per-frame uniform writes
      if (inner.current) (inner.current.material as THREE.MeshBasicMaterial).color.setRGB(0.75, 0.85, 0.95);
      if (outer.current) {
        const m = outer.current.material as THREE.MeshBasicMaterial;
        m.opacity = 0.8;
        m.color.setRGB(1, 0.62, 0.2);
      }
      flame.current.visible = lit && intensity > 0.01;
      if (sparks.current) sparks.current.visible = lit;
      return;
    }
    const wobble = 1 + Math.sin(t.current * 11) * 0.05 + Math.sin(t.current * 23.7) * 0.03;
    const h = 0.24 * intensity * wobble;
    flame.current.scale.set(1 + Math.sin(t.current * 13) * 0.04, h / 0.24, 1 - airHole * 0.22);
    if (inner.current) (inner.current.material as THREE.MeshBasicMaterial).color.setRGB(0.55 + 0.45 * (1 - airHole), 0.75 * (1 - airHole * 0.3), 1.0 * (1 - airHole));
    if (outer.current) {
      const m = outer.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.78 + Math.sin(t.current * 9) * 0.06;
      m.color.setRGB(1, 0.66 - airHole * 0.14, 0.2);
    }
    flame.current.visible = lit && intensity > 0.01;
    if (sparks.current) {
      sparks.current.visible = lit;
      const pos = sparks.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + dt * 0.5;
        if (y > 0.34) y = 0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group position={position}>
      {/* base */}
      <mesh castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.03, 20]} />
        <meshStandardMaterial color="#2a3a46" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* barrel */}
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.038, 0.048, 0.15, 16]} />
        <meshStandardMaterial color="#374b59" roughness={0.35} metalness={0.8} />
      </mesh>
      {/* collar */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 16]} />
        <meshStandardMaterial color="#8fa3b0" roughness={0.25} metalness={0.9} />
      </mesh>
      {/* flame cone */}
      <group ref={flame} position={[0, 0.165, 0]}>
        <mesh ref={outer} position={[0, 0.12, 0]}>
          <coneGeometry args={[0.032, 0.24, 18, 1, true]} />
          <meshBasicMaterial color="#ff9e1b" transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} blending={THREE.NormalBlending} toneMapped={false} />
        </mesh>
        <mesh ref={inner} position={[0, 0.09, 0]}>
          <coneGeometry args={[0.016, 0.15, 14, 1, true]} />
          <meshBasicMaterial color="#9fd8ff" transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} blending={THREE.NormalBlending} toneMapped={false} />
        </mesh>
      </group>
      {/* sparks */}
      <points ref={sparks} geometry={sparkGeo} position={[0, 0.2, 0]}>
        <pointsMaterial color="#ffcc66" size={0.008} transparent opacity={0.8} depthWrite={false} blending={THREE.NormalBlending} />
      </points>
    </group>
  );
}

/** Water-bath steam wisps */
export function Steam({ position = [0, 0, 0] as [number, number, number], visible = true }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 24;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.08;
      arr[i * 3 + 1] = Math.random() * 0.3;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  useFrame((_, dt) => {
    if (!ref.current || !visible || QA_MODE) return;
    const pos = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * 0.12;
      if (y > 0.34) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} position={position} visible={visible}>
      <pointsMaterial color="#dbeafe" size={0.02} transparent opacity={0.25} depthWrite={false} />
    </points>
  );
}
