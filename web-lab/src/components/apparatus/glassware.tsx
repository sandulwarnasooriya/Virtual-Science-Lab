import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { glassMaterial } from './materials';

/**
 * Parametric glassware + physically-plausible liquid meshes.
 * Level (0..1), colour and opacity animate smoothly toward their targets.
 */

export function Beaker({
  position = [0, 0, 0] as [number, number, number],
  radius = 0.16,
  height = 0.34,
  fill = 0.55,
  color = '#34d399',
  turbidity = 0,
  precipitate = 0,
  boiling = false,
  scale = 1,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  fill?: number;
  color?: string;
  turbidity?: number;
  precipitate?: number;
  boiling?: boolean;
  scale?: number;
}) {
  const liquid = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Color(color), [color]);
  const bub = useRef<THREE.Points>(null);
  const bubPhase = useRef(0);

  useFrame((state, dt) => {
    if (!liquid.current) return;
    const h = height * 0.94 * Math.max(0.001, fill);
    liquid.current.scale.y += (h - liquid.current.scale.y) * Math.min(1, dt * 6);
    const mat = (liquid.current.children[0] as THREE.Mesh)?.material as THREE.MeshPhysicalMaterial | undefined;
    if (mat) {
      mat.color.lerp(target, Math.min(1, dt * 5));
      mat.opacity += ((0.55 + turbidity * 0.3) - mat.opacity) * Math.min(1, dt * 5);
    }
    // boiling bubbles
    if (bub.current) {
      bubPhase.current += dt;
      const pos = bub.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const speed = boiling ? 0.18 : 0.02;
        let y = pos.getY(i) + speed * dt;
        if (y > 1) y = 0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      (bub.current.material as THREE.PointsMaterial).opacity = boiling ? 0.55 : 0.0;
    }
  });

  const bubbleGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 26;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * radius * 0.7;
      arr[i * 3] = Math.cos(a) * rr;
      arr[i * 3 + 1] = Math.random();
      arr[i * 3 + 2] = Math.sin(a) * rr;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [radius]);

  return (
    <group position={position} scale={scale}>
      {/* glass wall */}
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius * 0.94, height, 32, 1, true]} />
        {glassMaterial(0.18)}
      </mesh>
      {/* rim */}
      <mesh position={[0, height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.006, 8, 40]} />
        <meshStandardMaterial color="#dbeef7" roughness={0.15} metalness={0.05} transparent opacity={0.7} />
      </mesh>
      {/* base */}
      <mesh position={[0, -height / 2, 0]}>
        <cylinderGeometry args={[radius * 0.94, radius * 0.9, 0.012, 32]} />
        {glassMaterial(0.3)}
      </mesh>
      {/* liquid */}
      <group position={[0, -height / 2 + 0.006, 0]} ref={liquid} scale={[1, 1, 1]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[radius * 0.9, radius * 0.86, 1, 32]} />
          <meshPhysicalMaterial
            color={color}
            transparent
            opacity={0.6}
            roughness={0.12}
            metalness={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* meniscus */}
        <mesh position={[0, 1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[radius * 0.9, 32]} />
          <meshPhysicalMaterial color={color} transparent opacity={0.75} roughness={0.05} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* precipitate layer */}
      {precipitate > 0 && (
        <mesh position={[0, -height / 2 + 0.012, 0]}>
          <cylinderGeometry args={[radius * 0.9, radius * 0.86, Math.max(0.004, 0.06 * precipitate), 28]} />
          <meshStandardMaterial color="#f5f2e8" roughness={0.9} />
        </mesh>
      )}
      {/* bubbles */}
      <points ref={bub} geometry={bubbleGeo} position={[0, -height / 2, 0]} scale={[1, height * 0.9 * Math.max(0.2, fill), 1]}>
        <pointsMaterial color="#eafffb" size={0.016} transparent opacity={0.4} depthWrite={false} />
      </points>
    </group>
  );
}

export function TestTube({
  position = [0, 0, 0] as [number, number, number],
  radius = 0.032,
  height = 0.23,
  fill = 0.6,
  color = '#60a5fa',
  tilt = 0,
  precipitateColor,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  fill?: number;
  color?: string;
  tilt?: number;
  precipitateColor?: string;
}) {
  const liquid = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!liquid.current) return;
    const targetScale = Math.max(0.01, fill);
    liquid.current.scale.y += (targetScale - liquid.current.scale.y) * Math.min(1, dt * 6);
  });
  return (
    <group position={position} rotation={[0, 0, tilt]}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius * 0.86, height, 20, 1, true]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, -height / 2, 0]}>
        <sphereGeometry args={[radius * 0.86, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.004, 8, 24]} />
        <meshStandardMaterial color="#e3f2f8" transparent opacity={0.6} roughness={0.2} />
      </mesh>
      <mesh ref={liquid} position={[0, -height / 2 + 0.008, 0]} scale={[1, fill, 1]}>
        <cylinderGeometry args={[radius * 0.82, radius * 0.8, height * 0.94, 16]} />
        <meshPhysicalMaterial
          color={precipitateColor ?? color}
          transparent
          opacity={precipitateColor ? 0.95 : 0.6}
          roughness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function ConicalFlask({
  position = [0, 0, 0] as [number, number, number],
  fill = 0.35,
  color = '#f472b6',
}) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.13, 0.035, 0.26, 28, 1, true]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.09, 16, 1, true]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.13, 0.128, 0.01, 28]} />
        {glassMaterial(0.28)}
      </mesh>
      <mesh position={[0, -0.13 + 0.13 * (0.35 + fill), 0]}>
        <cylinderGeometry args={[0.115 - 0.075 * (1 - fill), 0.035, 0.24 * fill, 24]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.55} roughness={0.12} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function MeasuringCylinder({
  position = [0, 0, 0] as [number, number, number],
  fill = 0.5,
  color = '#38bdf8',
}) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.055, 0.055, 0.34, 20, 1, true]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.012, 20]} />
        {glassMaterial(0.3)}
      </mesh>
      {[0.05, -0.02, -0.09].map((y, i) => (
        <mesh key={i} position={[0, y, 0.056]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.018, 0.002, 0.002]} />
          <meshBasicMaterial color="#9fd7ea" />
        </mesh>
      ))}
      <mesh position={[0, -0.17 + 0.16 * fill, 0]}>
        <cylinderGeometry args={[0.048, 0.048, 0.32 * fill, 18]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.55} roughness={0.12} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function Burette({
  position = [0, 0, 0] as [number, number, number],
  level = 0.85,
  color = '#e879f9',
}) {
  const stream = level < 0.86 && level > 0.05;
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.022, 0.022, 0.62, 16, 1, true]} />
        {glassMaterial(0.15)}
      </mesh>
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.008, 0.014, 0.09, 10, 1, true]} />
        {glassMaterial(0.2)}
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.0185, 0.0185, 0.6, 16]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.45} roughness={0.1} side={THREE.DoubleSide} />
      </mesh>
      {/* liquid column */}
      <mesh position={[0, 0.31 - level * 0.62, 0]}>
        <cylinderGeometry args={[0.017, 0.017, Math.max(0.002, 0.62 * level), 14]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.7} roughness={0.1} />
      </mesh>
      {/* stopcock */}
      <mesh position={[0, -0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.05, 12]} />
        <meshStandardMaterial color="#dbeef7" roughness={0.1} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0.045, -0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.06, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {stream && (
        <mesh position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.004, 0.002, 0.16, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.55} />
        </mesh>
      )}
    </group>
  );
}

export function Funnel({
  position = [0, 0, 0] as [number, number, number],
  color = '#a3e635',
  fill = 0.5,
}) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.1, 0.012, 0.16, 24, 1, true]} />
        {glassMaterial(0.16)}
      </mesh>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.1, 10, 1, true]} />
        {glassMaterial(0.2)}
      </mesh>
      <mesh position={[0, 0.03, 0]} scale={[1, 0.5, 1]}>
        <coneGeometry args={[0.085, 0.1, 24]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.082, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.004, 8, 32]} />
        <meshStandardMaterial color="#e3f2f8" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

export function GasBubbles({
  origin = [0, 0, 0] as [number, number, number],
  count = 30,
  spread = 0.12,
  color = '#eafffb',
  speed = 0.22,
  visible = true,
}) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * spread;
      arr[i * 3 + 1] = Math.random();
      arr[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count, spread]);
  const ref = useRef<THREE.Points>(null);
  useFrame((_, dt) => {
    if (!ref.current || !visible) return;
    const pos = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + speed * dt;
      if (y > 1) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} position={origin} visible={visible}>
      <pointsMaterial color={color} size={0.014} transparent opacity={0.65} depthWrite={false} />
    </points>
  );
}
