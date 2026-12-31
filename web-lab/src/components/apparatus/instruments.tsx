import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AnalogNeedleDial, DialFace } from './materials';
import { glassMaterial } from './materials';

/** Analogue moving-coil meter (ammeter / voltmeter / galvanometer) */
export function AnalogMeter({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  label = 'A',
  unit = 'A',
  reading = 0,
  max = 3,
  color = '#0e7490',
}) {
  const tex = AnalogNeedleDial({ label, unit, reading, max });
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.24, 0.17, 0.09]} />
        <meshStandardMaterial color="#20303c" roughness={0.5} metalness={0.35} />
      </mesh>
      {/* face */}
      <mesh position={[0, 0, 0.0455]}>
        <planeGeometry args={[0.21, 0.135]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* knobs */}
      {[-0.09, 0.09].map((x, i) => (
        <mesh key={i} position={[x, -0.1, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.025, 10]} />
          <meshStandardMaterial color={i ? '#111827' : '#b91c1c'} />
        </mesh>
      ))}
      <mesh position={[0, 0.105, 0]}>
        <boxGeometry args={[0.1, 0.02, 0.06]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Digital multimeter readout */
export function DigitalMeter({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  label = 'V',
  reading = 0,
  unit = 'V',
}) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f1b12';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#1f3b2b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#7CFFA8';
    ctx.font = 'bold 62px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${reading.toFixed ? reading.toFixed(2) : reading}`, 128, 84);
    ctx.font = 'bold 22px "Noto Sans", sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`${label}  ${unit}`, 128, 112);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [reading, label, unit]);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.2, 0.12, 0.06]} />
        <meshStandardMaterial color="#111c22" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[0.17, 0.085]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 0.1]} intensity={0.25} color="#4ade80" distance={0.3} />
    </group>
  );
}

/** DC power supply / battery pack */
export function PowerSupply({ position = [0, 0, 0] as [number, number, number], on = true }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.34, 0.12, 0.2]} />
        <meshStandardMaterial color="#1d2b36" roughness={0.45} metalness={0.3} />
      </mesh>
      {[-0.11, 0.11].map((x, i) => (
        <mesh key={i} position={[x, -0.02, 0.101]}>
          <cylinderGeometry args={[0.016, 0.016, 0.012, 14]} />
          <meshStandardMaterial color={i ? '#ef4444' : '#3b82f6'} emissive={i ? '#ef4444' : '#3b82f6'} emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.062, 0]}>
        <boxGeometry args={[0.06, 0.006, 0.03]} />
        <meshStandardMaterial color={on ? '#4ade80' : '#334155'} emissive={on ? '#4ade80' : '#000000'} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0.12, 0.04, 0.101]}>
        <cylinderGeometry args={[0.022, 0.022, 0.008, 16]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function DcCells({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position}>
      {[-0.07, 0, 0.07].map((x, i) => (
        <group key={i} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.11, 14]} />
            <meshStandardMaterial color={i % 2 ? '#111827' : '#b45309'} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.012, 8]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Rheostat with slider */
export function Rheostat({ position = [0, 0, 0] as [number, number, number], value = 0.5 }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.2, 14]} />
        <meshStandardMaterial color="#8c5a2e" roughness={0.7} />
      </mesh>
      {/* coil rings */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-0.08 + i * 0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.047, 0.0025, 6, 16]} />
          <meshStandardMaterial color="#b08347" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      {/* slider */}
      <group position={[-0.08 + value * 0.16, 0.055, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.03, 0.03, 0.05]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      {/* rod */}
      <mesh position={[0, 0.075, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005, 0.005, 0.22, 8]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

/** Nichrome wire mounted on a carrier, glowing with current */
export function ResistorWire({ position = [0, 0, 0] as [number, number, number], heat = 0 }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) {
      mat.current.emissiveIntensity = Math.max(0, Math.min(1, heat));
    }
  });
  return (
    <group position={position}>
      {[-0.11, 0.11].map((x, i) => (
        <mesh key={i} position={[x, 0.035, 0]}>
          <cylinderGeometry args={[0.009, 0.011, 0.07, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.058, 0]}>
        <cylinderGeometry args={[0.0045, 0.0045, 0.2, 10]} />
        <meshStandardMaterial ref={mat} color="#8a8f99" metalness={0.75} roughness={0.35} emissive="#ff6a2a" emissiveIntensity={0} />
      </mesh>
    </group>
  );
}

/** Spring balance (Newton meter) with hook and slotted masses */
export function SpringBalance({ position = [0, 0, 0] as [number, number, number], reading = 0, max = 10 }) {
  const scale = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f0f4e8';
    ctx.fillRect(0, 0, 64, 256);
    ctx.strokeStyle = '#35505e';
    for (let i = 0; i <= 10; i++) {
      const y = 18 + i * 22;
      ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(i % 5 === 0 ? 26 : 18, y);
      ctx.stroke();
      if (i % 5 === 0) {
        ctx.fillStyle = '#20313d';
        ctx.font = 'bold 13px "Noto Sans", sans-serif';
        ctx.fillText(String(max - i), 30, y + 4);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [max]);

  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.06, 0.3, 0.03]} />
        <meshStandardMaterial color="#2a3b48" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[0.045, 0.26]} />
        <meshBasicMaterial map={scale} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <torusGeometry args={[0.02, 0.004, 6, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* hook + pointer */}
      <group position={[0, -0.18, 0]}>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.03, 6]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <torusGeometry args={[0.012, 0.003, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* pointer */}
      <mesh position={[0, -0.09 + (Math.min(reading, max) / max) * 0.22, 0.018]}>
        <boxGeometry args={[0.035, 0.004, 0.004]} />
        <meshBasicMaterial color="#e11d48" />
      </mesh>
    </group>
  );
}

export function SlottedMass({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, i * 0.018, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.015, 20]} />
          <meshStandardMaterial color="#5b6b78" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

export function MetreRule({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number], pivotAt = 0.0, tilt = 0 }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f5eeda';
    ctx.fillRect(0, 0, 1024, 64);
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i <= 100; i++) {
      const x = 12 + i * 10;
      const len = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10;
      ctx.fillRect(x, 0, 2, len);
      if (i % 10 === 0) {
        ctx.font = 'bold 16px "Noto Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(i), x, 52);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group position={position} rotation={rotation}>
      <group rotation={[0, 0, tilt]}>
        <mesh castShadow rotation={[0, 0, 0]}>
          <boxGeometry args={[1.0, 0.012, 0.05]} />
          <meshStandardMaterial color="#f0e6cc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.0065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.0, 0.05]} />
          <meshBasicMaterial map={tex} toneMapped={false} transparent />
        </mesh>
        {/* pivot */}
        <mesh position={[pivotAt, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.08, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

export function RetortStand({ position = [0, 0, 0] as [number, number, number], height = 0.62, rodX = 0 }) {
  return (
    <group position={position}>
      <mesh position={[rodX, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.024, 0.16]} />
        <meshStandardMaterial color="#1c2a35" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[rodX, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, height, 10]} />
        <meshStandardMaterial color="#b9c6d0" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function Clamp({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number], length = 0.2 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[length / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, length, 8]} />
        <meshStandardMaterial color="#b9c6d0" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.03, 0.03, 0.03]} />
        <meshStandardMaterial color="#8b9aa6" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function Thermometer({ position = [0, 0, 0] as [number, number, number], value = 25, min = 0, max = 110 }) {
  const frac = Math.max(0.02, Math.min(1, (value - min) / (max - min)));
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.007, 0.007, 0.3, 10, 1, true]} />
        {glassMaterial(0.18)}
      </mesh>
      <mesh position={[0, -0.155, 0]}>
        <sphereGeometry args={[0.011, 12, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.15 + 0.15 * frac, 0]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.3 * frac, 8]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.25} />
      </mesh>
      {[0.02, 0.06, 0.1].map((y, i) => (
        <mesh key={i} position={[0.009, y, 0]}>
          <boxGeometry args={[0.006, 0.002, 0.002]} />
          <meshBasicMaterial color="#3f5966" />
        </mesh>
      ))}
    </group>
  );
}

export function Lens({ position = [0, 0, 0] as [number, number, number], radius = 0.09, convex = true, rotation = [0, 0, 0] as [number, number, number] }) {
  const depth = convex ? 0.13 : 0.03;
  return (
    <group position={position} rotation={rotation}>
      <mesh scale={[1, 1, depth / (radius * 2)]} castShadow>
        <sphereGeometry args={[radius, 32, 24]} />
        <meshPhysicalMaterial color="#d9f6ff" transparent opacity={0.32} roughness={0.02} ior={1.5} clearcoat={1} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
      <mesh>
        <torusGeometry args={[radius * 0.985, 0.004, 8, 48]} />
        <meshStandardMaterial color="#a5e3f5" transparent opacity={0.5} roughness={0.1} />
      </mesh>
    </group>
  );
}

export function Mirror({ position = [0, 0, 0] as [number, number, number], radius = 0.11, rotation = [0, 0, 0] as [number, number, number], convex = false }) {
  // Dome cap whose optical axis is local +z.  concave: the hollow side faces +z
  // (towards the object); convex: the bulging side faces +z.
  const geo = useMemo(() => new THREE.SphereGeometry(radius, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), [radius]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} rotation={[convex ? Math.PI / 2 : -Math.PI / 2, 0, 0]} scale={[1, 0.55, 1]}>
        {/* low metalness + no env map keeps the glassy silver readable under
            software GL (metalness 1 rendered as a black dome) */}
        <meshStandardMaterial color="#cfe0ea" metalness={0.55} roughness={0.18} side={THREE.DoubleSide} emissive="#2b3f4c" emissiveIntensity={0.35} />
      </mesh>
      {/* rim ring in the XY plane (vertical, normal = z) */}
      <mesh position={[0, 0, convex ? 0.018 : -0.008]}>
        <torusGeometry args={[radius * 0.99, 0.006, 8, 48]} />
        <meshStandardMaterial color="#31424e" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* back-stand so the mirror reads as mounted */}
      <mesh position={[0, -radius * 0.95, convex ? -0.03 : 0.03]}>
        <cylinderGeometry args={[0.008, 0.008, radius * 1.6, 8]} />
        <meshStandardMaterial color="#6b7c89" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function GlassBlock({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number], w = 0.5, h = 0.14, d = 0.24 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshPhysicalMaterial color="#cdeef9" transparent opacity={0.28} roughness={0.03} ior={1.5} clearcoat={1} clearcoatRoughness={0.05} depthWrite={false} />
      </mesh>
      <mesh position={[0, -h / 2 + 0.001, 0]}>
        <boxGeometry args={[w * 1.02, 0.002, d * 1.02]} />
        <meshStandardMaterial color="#7fb8c9" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

export function Prism({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.16, 3]} />
        <meshPhysicalMaterial color="#e0f5ff" transparent opacity={0.32} roughness={0.02} ior={1.52} clearcoat={1} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Candle({ position = [0, 0, 0] as [number, number, number], lit = true }) {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flame.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 12) * 0.1;
      flame.current.scale.set(s, s * 1.1, s);
    }
  });
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.022, 0.024, 0.1, 14]} />
        <meshStandardMaterial color="#f8f3e3" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.002, 0.002, 0.012, 6]} />
        <meshBasicMaterial color="#1c1917" />
      </mesh>
      {lit && (
        <mesh ref={flame} position={[0, 0.075, 0]}>
          <coneGeometry args={[0.012, 0.045, 10]} />
          <meshBasicMaterial color="#ffc966" transparent opacity={0.95} toneMapped={false} />
        </mesh>
      )}
      {lit && <pointLight position={[0, 0.1, 0]} intensity={0.5} color="#ffb648" distance={0.9} />}
    </group>
  );
}

export function Screen({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.34, 0.26, 0.006]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.16, 0]}>
        <boxGeometry args={[0.03, 0.06, 0.03]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[0.16, 0.012, 0.1]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

export function BarMagnet({ position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.05, 0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.03, 0.03]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0.05, 0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.03, 0.03]} />
        <meshStandardMaterial color="#2563eb" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[-0.05, 0, 0.016]}>
        <planeGeometry args={[0.03, 0.02]} />
        <meshBasicMaterial color="#fecaca" />
      </mesh>
    </group>
  );
}

export function Compass({ position = [0, 0, 0] as [number, number, number], angle = 0 }) {
  return (
    <group position={position} rotation={[0, angle, 0]}>
      <mesh castShadow rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.012, 24]} />
        <meshStandardMaterial color="#e8edf0" roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]}>
        <circleGeometry args={[0.038, 24]} />
        <meshBasicMaterial color="#fafdf4" />
      </mesh>
      <mesh rotation={[0, 0.0, 0]} position={[0, 0.012, 0]}>
        <coneGeometry args={[0.008, 0.056, 4]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 0.012, 0]}>
        <coneGeometry args={[0.008, 0.056, 4]} />
        <meshStandardMaterial color="#2563eb" />
      </mesh>
    </group>
  );
}

export function Solenoid({ position = [0, 0, 0] as [number, number, number], turns = 26, current = 1 }) {
  const coils = useMemo(() => Array.from({ length: turns }, (_, i) => i), [turns]);
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.03, 0.03, 0.3, 12]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} metalness={0.4} />
      </mesh>
      {coils.map((i) => (
        <mesh key={i} position={[0, -0.14 + i * (0.28 / turns), 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.042, 0.0045, 6, 20]} />
          <meshStandardMaterial color="#c47a3d" metalness={0.8} roughness={0.3} emissive={current > 0.5 ? '#331b00' : '#000000'} />
        </mesh>
      ))}
      {current > 0.2 && <pointLight position={[0, 0, 0]} intensity={0.4 * current} color="#ffb648" distance={0.6} />}
    </group>
  );
}

/** Routed cable through a list of 3D waypoints (catenary-style sag) */
export function Cable({ points, color = '#dc2626', radius = 0.006 }: { points: [number, number, number][]; color?: string; radius?: number }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
    return new THREE.TubeGeometry(curve, 48, radius, 6, false);
  }, [points, radius]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
}

export function WoodenBlock({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={[0.16, 0.07, 0.11]} />
      <meshStandardMaterial color="#b8794a" roughness={0.8} />
    </mesh>
  );
}

export function Trolley({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.035, 0]} castShadow>
        <boxGeometry args={[0.24, 0.04, 0.12]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.5} roughness={0.35} />
      </mesh>
      {[-0.08, 0.08].map((x, i) => (
        <mesh key={i} position={[x, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.12, 10]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      ))}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.02, 0.03, 0.02]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} />
      </mesh>
    </group>
  );
}

export function Balloon({ position = [0, 0, 0] as [number, number, number], scale = 1 }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[0.08, 20, 16]} />
      <meshPhysicalMaterial color="#f87171" transparent opacity={0.5} roughness={0.15} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function MetalBall({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[0.045, 20, 16]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.18} />
    </mesh>
  );
}

export function Ring({ position = [0, 0, 0] as [number, number, number], radius = 0.052 }) {
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.007, 10, 30]} />
      <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.3} />
    </mesh>
  );
}

export function Calorimeter({ position = [0, 0, 0] as [number, number, number], fill = 0.6 }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.16, 24, 1, true]} />
        <meshStandardMaterial color="#d8dee3" metalness={0.85} roughness={0.25} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.01, 24]} />
        <meshStandardMaterial color="#9aa6b2" metalness={0.8} />
      </mesh>
      <mesh position={[0, -0.08 + 0.15 * fill, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.15 * fill, 22]} />
        <meshPhysicalMaterial color="#bfe6ff" transparent opacity={0.5} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <torusGeometry args={[0.1, 0.006, 8, 28]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
      </mesh>
    </group>
  );
}

export function SimplePendulum({ position = [0, 0, 0] as [number, number, number], length = 0.5, swing = 0.35 }) {
  const pivot = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pivot.current) pivot.current.rotation.x = Math.sin(clock.elapsedTime * 2.4) * swing;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.3, 0.02, 0.05]} />
        <meshStandardMaterial color="#1c2a35" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[-0.14, 0.45, 0]}>
        <boxGeometry args={[0.02, 0.9, 0.02]} />
        <meshStandardMaterial color="#1c2a35" />
      </mesh>
      <mesh position={[0.14, 0.45, 0]}>
        <boxGeometry args={[0.02, 0.9, 0.02]} />
        <meshStandardMaterial color="#1c2a35" />
      </mesh>
      <group ref={pivot} position={[0, 0.89, 0]}>
        <mesh position={[0, -length / 2, 0]}>
          <cylinderGeometry args={[0.0015, 0.0015, length, 6]} />
          <meshBasicMaterial color="#e5e7eb" />
        </mesh>
        <mesh position={[0, -length, 0]} castShadow>
          <sphereGeometry args={[0.035, 18, 14]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
