import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';

/**
 * 3D vector ray tracer for visualising reflection / refraction in the scene.
 * The 2D physics itself is solved analytically in models.ts; this module
 * builds the visible polylines from the current solution.
 */

export interface RayPath {
  points: [number, number, number][];
  color: string;
  width?: number;
}

export function RayLines({ paths }: { paths: RayPath[] }) {
  return (
    <group>
      {paths.map((p, i) => (
        <group key={i}>
          <Line points={p.points} color={p.color} lineWidth={p.width ?? 2.2} transparent opacity={0.95} />
          <Line points={p.points} color={p.color} lineWidth={(p.width ?? 2.2) * 3.4} transparent opacity={0.16} />
        </group>
      ))}
    </group>
  );
}

export function GlowLens({ position, radius, convex }: { position: [number, number, number]; radius: number; convex: boolean }) {
  // a subtle emission halo so lenses read clearly on dark backgrounds
  return (
    <mesh position={position}>
      <circleGeometry args={[radius * 1.06, 40]} />
      <meshBasicMaterial color={convex ? '#67e8f9' : '#a78bfa'} transparent opacity={0.05} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

export interface MirrorSolution {
  thetaU: number; // object angle from axis (deg)
  i: number; // angle of incidence (deg)
  r: number; // angle of reflection (deg)
  path: RayPath;
}

export function solveMirror(radius: number, objAngleDeg: number, incidentFrom: [number, number, number]): MirrorSolution {
  const ox = incidentFrom[0];
  const oy = incidentFrom[1];
  // incident ray direction toward mirror centre at origin of local group
  const dir = new THREE.Vector3(-ox, -oy, 0).normalize();
  const n = new THREE.Vector3(0, 0, 1).normalize();
  const i = Math.acos(Math.min(1, Math.abs(dir.dot(n)))) * (180 / Math.PI);
  const refl = dir.clone().reflect(n);
  return {
    thetaU: objAngleDeg,
    i: +i.toFixed(2),
    r: +i.toFixed(2),
    path: {
      points: [
        [ox, oy, 0],
        [0, 0, 0],
        [refl.x * radius * 3.2, refl.y * radius * 3.2, 0],
      ],
      color: '#ffb648',
      width: 2.4,
    },
  };
}

export function makeBeam(points: [number, number, number][], color = '#ffd166'): RayPath {
  return { points, color, width: 2.6 };
}

/** Dispersion fan for the prism */
export function PrismSpectrum({ apex, toward, length = 0.8 }: { apex: [number, number, number]; toward: [number, number, number]; length?: number }) {
  const colors = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#22d3ee', '#3b82f6', '#a855f7'];
  return (
    <group>
      {colors.map((c, i) => {
        const spread = (i - 3) * 0.09;
        return (
          <Line
            key={c}
            points={[apex, [toward[0] + spread * length, toward[1] - Math.abs(spread) * 0.4, toward[2]]]}
            color={c}
            lineWidth={2}
            transparent
            opacity={0.9}
          />
        );
      })}
    </group>
  );
}

export function useCatenary(points: [number, number, number][], sag = 0.06) {
  return useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      for (let t = 0; t < 1; t += 0.12) {
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[2] + (b[2] - a[2]) * t;
        const y = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag;
        out.push([x, y, z]);
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }, [points, sag]);
}
