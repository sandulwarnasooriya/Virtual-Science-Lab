import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { useLab, type ControlMap } from '../../store/labStore';
import type { Experiment } from '../../lib/types';
import { runModel } from '../simulation-engines/models';
import { RayLines, makeBeam } from '../simulation-engines/optics';
import {
  Beaker, TestTube, ConicalFlask, MeasuringCylinder, Burette, Funnel, GasBubbles,
} from './glassware';
import { BunsenBurner, Steam } from './burner';
import {
  AnalogMeter, DigitalMeter, PowerSupply, DcCells, Rheostat, ResistorWire, SpringBalance,
  MetreRule, RetortStand, Clamp, Thermometer, Lens, Mirror, GlassBlock, Prism, Candle,
  Screen, BarMagnet, Compass, Solenoid, Cable, WoodenBlock, Trolley, Calorimeter,
  SimplePendulum, SlottedMass, Ring, MetalBall, Balloon,
} from './instruments';
import { Microscope, type SlideKind } from './microscope';

const BENCH_Y = 0.965;

export function Label3D({
  position,
  en,
  si,
  accent = '#27d3c0',
}: {
  position: [number, number, number];
  en: string;
  si: string;
  accent?: string;
}) {
  const lang = useLab((s) => s.lang);
  return (
    <Html transform distanceFactor={1.25} position={position} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div
        className="three-label"
        style={{
          padding: '2px 7px',
          borderRadius: 999,
          fontSize: 8.5,
          letterSpacing: 0.2,
          whiteSpace: 'nowrap',
          color: '#eafffc',
          background: 'rgba(7, 26, 34, 0.86)',
          border: `1px solid ${accent}`,
          boxShadow: `0 0 14px ${accent}33`,
        }}
      >
        {lang === 'si' ? si : en}
      </div>
    </Html>
  );
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ------------------------------------------------------------------ */
/* MECHANICS                                                           */
/* ------------------------------------------------------------------ */
function MechanicsScene({ exp, x, controls }: { exp: Experiment; x: number; controls: ControlMap }) {
  const id = exp.solver.id;
  const out = runModel(id, x, controls);

  if (id === 'friction') {
    const R = Number(controls.R ?? 40);
    const limit = 0.5 * R;
    const pull = Math.min(x, limit + 0.6);
    const sliding = x > limit;
    const blockX = sliding ? clamp01((x - limit) / 5) * 0.5 - 0.2 : -0.2;
    const Fy = 0.52;
    return (
      <group>
        <group position={[0, BENCH_Y, 0.15]}>
          <mesh receiveShadow position={[0, -0.005, 0]}>
            <boxGeometry args={[1.5, 0.01, 0.6]} />
            <meshStandardMaterial color="#3d5364" roughness={0.85} />
          </mesh>
          <WoodenBlock position={[blockX, 0.035, 0]} />
          <Label3D position={[blockX, 0.17, 0]} en="Wooden block" si="ලී කුට්ටිය" accent="#ffb648" />
          <SpringBalance position={[blockX + 0.42 + Math.min(x / 10, 0.35), Fy - BENCH_Y + 0.0, 0]} reading={pull} max={10} />
          <Label3D position={[blockX + 0.5, Fy - BENCH_Y + 0.22, 0]} en="Spring balance (F)" si="ස්ප්‍රිං තරාදිය (F)" accent="#27d3c0" />
          <Cable
            points={[
              [blockX + 0.08, 0.04, 0],
              [blockX + 0.28, 0.05, 0],
              [blockX + 0.44, 0.0, 0],
            ]}
            color="#94a3b8"
            radius={0.004}
          />
          {/* normal reaction arrow */}
          <Line points={[[blockX, 0.07, 0], [blockX, 0.42, 0]]} color="#a78bfa" lineWidth={2.4} />
          <Line points={[[blockX - 0.02, 0.38, 0], [blockX, 0.44, 0], [blockX + 0.02, 0.38, 0]]} color="#a78bfa" lineWidth={2.4} />
          <Label3D position={[blockX - 0.16, 0.3, 0]} en={`R = ${R} N`} si={`R = ${R} N`} accent="#a78bfa" />
          {sliding && (
            <>
              <Line points={[[blockX + 0.1, 0.03, 0], [blockX + 0.34, 0.03, 0]]} color="#f87171" lineWidth={2.2} />
              <Label3D position={[blockX + 0.3, 0.1, 0]} en={`f = ${out.y} N (limiting)`} si={`f = ${out.y} N`} accent="#f87171" />
            </>
          )}
        </group>
        <DigitalMeter position={[0.36, BENCH_Y + 0.1, -0.32]} rotation={[0, -0.3, 0]} label="F" reading={pull} unit="N" />
        <DigitalMeter position={[0.62, BENCH_Y + 0.1, -0.32]} rotation={[0, -0.3, 0]} label="f" reading={out.y} unit="N" />
      </group>
    );
  }

  if (id === 'moments' && (exp.title.en.toLowerCase().includes('lamina') || exp.title.en.toLowerCase().includes('centre of gravity'))) {
    // irregular lamina suspended from a pin + plumb line to find the C.G.
    const tilt = 0.18 + Math.sin(x / 9) * 0.12;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[-0.36, 0, -0.06]} height={0.56} />
        <mesh position={[-0.18, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.14, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
        </mesh>
        <group position={[-0.1, 0.5, 0]} rotation={[0, 0, tilt]}>
          {/* irregular lamina: extruded polygon in the XY plane */}
          <mesh position={[0, -0.17, 0]}>
            <boxGeometry args={[0.3, 0.34, 0.014]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.55} metalness={0.25} />
          </mesh>
          <mesh position={[0.1, -0.25, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.14, 0.14, 0.014]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.55} metalness={0.25} />
          </mesh>
          {/* plumb line dropped from the pin */}
          <Line points={[[0, 0, 0.02], [0, -0.52, 0.02]]} color="#f87171" lineWidth={1.4} dashed dashScale={8} />
          <mesh position={[0, -0.54, 0.02]}>
            <coneGeometry args={[0.016, 0.05, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
        <mesh position={[-0.1 + Math.sin(-tilt) * 0.24, 0.5 - Math.cos(tilt) * 0.24, 0]}>
          <sphereGeometry args={[0.016, 12, 8]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
        <Label3D position={[0.02, 0.36, 0]} en="Plumb line marks a second diameter" si="එල්ලෙන රේඛාව" accent="#f87171" />
        <Label3D position={[0.06, 0.12, 0]} en="C.G. at the intersection" si="ගුරුත්ව කේන්ද්‍රය" accent="#fbbf24" />
        <Label3D position={[0.22, 0.5, 0]} en={`x from pin = ${x} cm`} si={`x = ${x} cm`} accent="#27d3c0" />
      </group>
    );
  }

  if (id === 'moments') {
    const d2 = x / 100;
    const tilt = clamp01(1 - out.y / 6) * -0.06;
    const pivot = -0.12;
    const massPos = pivot - d2 * 1.0;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[-0.62, 0, 0]} height={0.52} />
        <mesh position={[pivot, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.1, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
        </mesh>
        <group position={[pivot, 0.5, 0]} scale={[0.68, 1, 1]}>
          <MetreRule position={[0.5, 0, 0]} pivotAt={0} tilt={tilt} />
        </group>
        <SlottedMass position={[pivot + 1.0 * 0.15, 0.44, 0]} />
        <Label3D position={[pivot + 0.16, 0.62, 0]} en="Load (F₁)" si="බර (F₁)" accent="#ffb648" />
        <mesh position={[Math.max(-0.55, Math.min(0.75, pivot + massPos)), 0.44, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.015, 18]} />
          <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.35} />
        </mesh>
        <SpringBalance position={[Math.max(-0.55, Math.min(0.75, pivot + massPos)), 0.28, 0]} reading={out.y} max={10} />
        <Label3D position={[Math.max(-0.55, Math.min(0.75, pivot + massPos)), 0.72, 0]} en={`F₂ = ${out.y} N @ ${x} cm`} si={`F₂ = ${out.y} N @ ${x} cm`} accent="#27d3c0" />
        <DigitalMeter position={[0.55, 0.12, -0.35]} rotation={[0, -0.35, 0]} label="M" reading={Number(out.extra?.moment ?? 0)} unit="N·m" />
      </group>
    );
  }

  if (id === 'buoyancy') {
    const sub = clamp01(x / 100);
    const bobY = 0.32 - sub * 0.2;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.17, 0]} radius={0.24} height={0.36} fill={0.78} color="#38bdf8" />
        <Label3D position={[0.42, 0.5, 0]} en="Overflow / measuring cylinder" si="පිටාර මාපන සිලින්ඩරය" accent="#38bdf8" />
        <MeasuringCylinder position={[0.42, 0.17, 0]} fill={sub * 0.8} color="#38bdf8" />
        <mesh position={[0, bobY + 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.07, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        <SpringBalance position={[0, 0.62, 0]} reading={Number(out.extra?.apparentWeight ?? 0)} max={10} />
        <Cable points={[[0, 0.51, 0], [0, bobY + 0.1, 0]]} color="#e2e8f0" radius={0.003} />
        <DigitalMeter position={[-0.42, 0.12, -0.3]} rotation={[0, 0.4, 0]} label="U" reading={out.y} unit="N" />
        <Label3D position={[0, 0.9, 0]} en={`Upthrust U = ${out.y} N`} si={`උඩුතෙරපුම U = ${out.y} N`} accent="#27d3c0" />
        <Label3D position={[-0.42, 0.2, -0.3]} en={`Apparent weight = ${out.extra?.apparentWeight ?? 0} N`} si="දෘශ්‍ය බර" accent="#a78bfa" />
        <GasBubbles origin={[0.1, 0.12, 0.1]} count={10} spread={0.2} speed={0.05} color="#bae6fd" />
      </group>
    );
  }

  if (id === 'pressure') {
    const h = x;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.34, 0.7, 0.3]} />
          <meshPhysicalMaterial color="#bfe9ff" transparent opacity={0.18} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.006 + 0.7 * 0.94 * 0.5, 0]}>
          <boxGeometry args={[0.33, 0.7 * 0.94, 0.29]} />
          <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.34} roughness={0.1} />
        </mesh>
        {[0.12, 0.3, 0.48].map((y, i) => (
          <group key={i}>
            <mesh position={[0.175, y, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.012, 0.03, 10]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} />
            </mesh>
            <Line
              points={[
                [0.19, y, 0],
                [0.19 + 0.22 * (1.2 - i * 0.28), y - 0.04, 0],
                [0.19 + 0.4 * (1.2 - i * 0.28), y - 0.16, 0],
              ]}
              color="#67e8f9"
              lineWidth={2.2 + (2 - i)}
            />
          </group>
        ))}
        <mesh position={[0.06, -0.62 + 0.6 + 0.001, 0.13]}>
          <boxGeometry args={[0.06, 0.001, 0.06]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <Label3D position={[0, 0.82, 0]} en={`Depth h = ${h.toFixed(1)} m`} si={`ගැඹුර h = ${h.toFixed(1)} m`} accent="#38bdf8" />
        <DigitalMeter position={[-0.42, 0.12, -0.3]} rotation={[0, 0.4, 0]} label="P" reading={out.y / 1000} unit="kPa" />
        <Label3D position={[-0.42, 0.2, -0.3]} en="P = hρg" si="P = hρg" accent="#a78bfa" />
      </group>
    );
  }

  if (id === 'vectors') {
    const theta = (x * Math.PI) / 180;
    const F1 = Number(controls.F1 ?? 5);
    const F2 = Number(controls.F2 ?? 5);
    const r = out.y;
    // scale so the whole force triangle stays inside the canvas (max |x| ≈ 0.44)
    const k = 0.088;
    const ax = F1 * Math.cos(theta * 0);
    const az = 0;
    const bx = F2 * Math.cos(theta);
    const bz = F2 * Math.sin(theta);
    const rx = (ax + bx) * k;
    const rz = (az + bz) * k;
    const arrow = (px: number, pz: number, c: string, w = 3) => (
      <>
        <Line points={[[0, 0, 0], [px, 0, pz]]} color={c} lineWidth={w} />
        <mesh position={[px, 0, pz]} rotation={[0, -Math.atan2(pz, px), 0]}>
          <coneGeometry args={[0.022, 0.075, 10]} />
          <meshBasicMaterial color={c} />
        </mesh>
      </>
    );
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Trolley position={[-0.18, 0, 0.22]} />
        <group position={[-0.18, 0.12, 0.22]}>
          {arrow(F1 * k, 0, '#27d3c0')}
          {arrow(bx * k, bz * k, '#ffb648')}
          {arrow(rx, rz, '#a78bfa', 3.6)}
          <Label3D position={[(F1 * k) / 2, 0.09, -0.05]} en={`F₁=${F1} N`} si={`F₁=${F1} N`} accent="#27d3c0" />
          <Label3D position={[(bx * k) / 2 + 0.08, 0.09, (bz * k) / 2]} en={`F₂=${F2} N · θ=${Math.round(x)}°`} si={`F₂=${F2} N · θ=${Math.round(x)}°`} accent="#ffb648" />
          <Label3D position={[rx / 2, 0.24, rz / 2]} en={`Resultant = ${r} N`} si={`සම්ප්‍රයුක්තය = ${r} N`} accent="#a78bfa" />
        </group>
        <DigitalMeter position={[0.5, 0.12, -0.34]} rotation={[0, -0.35, 0]} label="R" reading={r} unit="N" />
        <SpringBalance position={[0.56, 0.32, -0.16]} reading={r} max={10} />
      </group>
    );
  }

  if (id === 'energy') {
    const yStart = 0.64;
    const y = Math.max(0.14, yStart - x * 0.22);
    return (
      <group position={[0, BENCH_Y, 0]}>
        <mesh position={[-0.1, 0.34, 0]}>
          <boxGeometry args={[0.04, 0.68, 0.04]} />
          <meshStandardMaterial color="#1c2a35" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0.35, 0.36, 0]}>
          <boxGeometry args={[0.04, 0.72, 0.04]} />
          <meshStandardMaterial color="#1c2a35" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0.12, 0.695, 0]}>
          <boxGeometry args={[0.5, 0.03, 0.05]} />
          <meshStandardMaterial color="#24466b" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0.12, y, 0]} castShadow>
          <sphereGeometry args={[0.05, 20, 16]} />
          <meshStandardMaterial color="#ffb648" metalness={0.5} roughness={0.25} />
        </mesh>
        <mesh position={[0.12, 0.005, 0]}>
          <cylinderGeometry args={[0.09, 0.11, 0.02, 22]} />
          <meshStandardMaterial color="#a3e635" roughness={0.8} />
        </mesh>
        <Line points={[[0.12, y, 0], [0.12, 0.03, 0]]} color="#f87171" lineWidth={2.4} dashed dashScale={9} />
        <Label3D position={[0.12, 0.28, -0.05]} en={`h = ${x.toFixed(1)} m`} si={`උස h = ${x.toFixed(1)} m`} accent="#27d3c0" />
        <DigitalMeter position={[0.52, 0.12, -0.34]} rotation={[0, -0.35, 0]} label="v" reading={out.y} unit="m/s" />
        <Label3D position={[0.52, 0.255, -0.34]} en={`E_p = ${out.extra?.E ?? 0} J → E_k`} si="විභව → චාලක ශක්තිය" accent="#ffb648" />
      </group>
    );
  }

  if (id === 'waves' || id === 'wave') {
    // λ = v/f along a slinky spring.  f in Hz (x), v = 2 m/s (control),
    // λ = out.y metres.  A travelling sine is drawn along a fixed spring of
    // 1.4 m; the number of visible waves = 1.4 / λ (clamped for legibility).
    const lam = Math.max(0.08, out.y as number);
    const N = 120;
    const span = 1.3; // half-length in local units
    const wavesShown = Math.max(0.6, Math.min(9, 2 * span / (lam * 3.2)));
    const amp = 0.09;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1;
      pts.push([t * span, amp * Math.sin(t * wavesShown * Math.PI), 0]);
    }
    const coils: [number, number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1;
      const yy = amp * Math.sin(t * wavesShown * Math.PI);
      coils.push([t * span, yy + 0.012 * Math.sin(t * 60), 0.0]);
    }
    const longitudinal = exp.title.en.toLowerCase().includes('longitudinal');
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* spring axis ray */}
        <Line points={[[-span, 0, 0], [span, 0, 0]]} color="#3b5566" lineWidth={1} transparent opacity={0.5} />
        {longitudinal ? (
          // compression / rarefaction: dots bunched sinusoidally along x
          <>{Array.from({ length: 46 }).map((_, i) => {
            const t = (i / 45) * 2 - 1;
            const px = t * span + 0.05 * Math.sin(t * wavesShown * Math.PI);
            return (
              <mesh key={i} position={[px, 0, 0]}>
                <sphereGeometry args={[0.014, 8, 6]} />
                <meshStandardMaterial color="#27d3c0" emissive="#27d3c0" emissiveIntensity={0.35} />
              </mesh>
            );
          })}</>
        ) : (
          <>
            <Line points={coils} color="#27d3c0" lineWidth={2.4} />
            <Line points={pts} color="#ffb648" lineWidth={4} />
          </>
        )}
        {/* hand / ribbon driver on the left */}
        <mesh position={[-span - 0.02, 0, 0]}>
          <boxGeometry args={[0.05, 0.16, 0.08]} />
          <meshStandardMaterial color="#b8794a" roughness={0.8} />
        </mesh>
        {/* one wavelength marker (λ) */}
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[Math.min(0.9, lam * 3.2), 0.004, 0.004]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
        <Label3D position={[0, 0.3, 0]} en={`λ = v/f = ${out.y} m · f = ${x.toFixed(1)} Hz`} si={`λ = ${out.y} m · f = ${x.toFixed(1)} Hz`} accent="#27d3c0" />
        <Label3D position={[-span + 0.12, -0.2, 0]} en="shake →" si="සොලවන්න →" accent="#ffb648" />
        <DigitalMeter position={[0.5, 0.12, -0.34]} rotation={[0, -0.35, 0]} label="λ" reading={out.y} unit="m" />
      </group>
    );
  }

  if (id === 'vibration') {
    // hacksaw blade clamped to the bench; free length L = x cm (2..12).
    // f = K/L² (models.ts) — shorter blade → higher pitch.
    const Lcm = Math.max(2, x);
    const Lloc = 0.1 + (Lcm / 12) * 0.62; // free length on bench (local units)
    const f = out.y as number;
    // vibration amplitude falls as f rises so the blade stays readable
    const wob = Math.max(0.012, Math.min(0.05, 26 / Math.max(f, 8) * 0.02));
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* wooden clamp blocks */}
        <mesh position={[-0.42, 0.07, 0]}>
          <boxGeometry args={[0.2, 0.14, 0.1]} />
          <meshStandardMaterial color="#8a5a33" roughness={0.85} />
        </mesh>
        <mesh position={[-0.42, 0.155, 0]}>
          <boxGeometry args={[0.16, 0.03, 0.07]} />
          <meshStandardMaterial color="#6b4426" roughness={0.85} />
        </mesh>
        {/* the blade: two thin steel strips, free end to the right */}
        <group position={[-0.32, 0.13, 0]} rotation={[0, 0, 0]}>
          <mesh position={[Lloc / 2, 0, 0]}>
            <boxGeometry args={[Lloc, 0.012, 0.045]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* vibration envelope (dashed lines showing the swing) */}
          <Line points={[[0.06, wob, 0], [Lloc * 0.55, wob * 1.6, 0], [Lloc, wob * 2.2, 0]]} color="#ffb648" lineWidth={1.4} dashed dashScale={8} transparent opacity={0.7} />
          <Line points={[[0.06, -wob, 0], [Lloc * 0.55, -wob * 1.6, 0], [Lloc, -wob * 2.2, 0]]} color="#ffb648" lineWidth={1.4} dashed dashScale={8} transparent opacity={0.7} />
        </group>
        {/* free-length dimension */}
        <Line points={[[-0.32, -0.06, 0.06], [-0.32 + Lloc, -0.06, 0.06]]} color="#a78bfa" lineWidth={1.6} />
        <Label3D position={[-0.32 + Lloc / 2, -0.13, 0.06]} en={`L = ${Lcm.toFixed(0)} cm`} si={`L = ${Lcm.toFixed(0)} cm`} accent="#a78bfa" />
        <Label3D position={[-0.42, 0.28, 0]} en="clamped end" si="සවි කළ කෙළවර" accent="#94a3b8" />
        <Label3D position={[0.0, 0.33, 0]} en={`f = ${f.toFixed(0)} Hz  (f ∝ 1/L²)`} si={`f = ${f.toFixed(0)} Hz  (f ∝ 1/L²)`} accent="#27d3c0" />
        <DigitalMeter position={[0.5, 0.12, -0.34]} rotation={[0, -0.35, 0]} label="f" reading={f} unit="Hz" />
        {/* stopwatch for one vibration */}
        <mesh position={[-0.02, 0.02, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.03, 22]} />
          <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[-0.02, 0.02, 0.256]}>
          <circleGeometry args={[0.058, 22]} />
          <meshBasicMaterial color="#e8f1f5" />
        </mesh>
      </group>
    );
  }

  // pendulum fallback
  return (
    <group position={[0, BENCH_Y, 0]}>
      <SimplePendulum position={[0, 0, 0]} length={Math.min(0.82, 0.2 + x * 0.6)} />
      <Label3D position={[0, 0.98, 0]} en={`T = ${out.y} s (L=${x.toFixed(1)} m)`} si={`T = ${out.y} s (L=${x.toFixed(1)} m)`} accent="#27d3c0" />
      <DigitalMeter position={[0.5, 0.12, -0.34]} rotation={[0, -0.35, 0]} label="T" reading={out.y} unit="s" />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* ELECTRICITY                                                         */
/* ------------------------------------------------------------------ */
function CircuitRig({ showRheostat = true, showResistor = true }: { showRheostat?: boolean; showResistor?: boolean }) {
  const pts: [number, number, number][] = [
    [-0.62, 0.02, 0.34],
    [-0.62, 0.02, 0.0],
    [-0.62, 0.02, -0.22],
    [-0.2, 0.02, -0.22],
    [0.3, 0.02, -0.22],
    [0.62, 0.02, -0.22],
    [0.62, 0.02, 0.22],
  ];
  return (
    <group>
      <Cable points={pts} color="#ef4444" radius={0.005} />
      <Cable points={[[0.62, 0.02, 0.22], [0.2, 0.02, 0.3], [-0.3, 0.02, 0.3], [-0.62, 0.02, 0.34]]} color="#3b82f6" radius={0.005} />
      <group scale={0.8}>
        <PowerSupply position={[-0.62, 0.06, 0.42]} />
        {showRheostat && <Rheostat position={[-0.2, 0.05, -0.33]} value={0.5} />}
        {showResistor && <ResistorWire position={[0.3, 0.02, -0.25]} />}
      </group>
      <Label3D position={[-0.44, 0.42, 0.3]} en="DC supply" si="විදුලි සැපයුම" accent="#a78bfa" />
      {showRheostat && <Label3D position={[-0.34, 0.24, -0.4]} en="Rheostat" si="ධාරා නියාමකය" accent="#ffb648" />}
      {showResistor && <Label3D position={[0.52, 0.24, -0.34]} en="Nichrome wire R" si="නික්‍රෝම් කම්බිය R" accent="#f87171" />}
    </group>
  );
}

function ElectricityScene({ exp, x, controls }: { exp: Experiment; x: number; controls: ControlMap }) {
  const id = exp.solver.id;
  const out = runModel(id, x, controls);

  if (id === 'ohm' || id === 'ohmsLaw') {
    const I = x;
    const V = out.y;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <CircuitRig />
        <group scale={0.85}>
          <AnalogMeter position={[-0.36, 0.09, 0.4]} rotation={[0, 0.18, 0]} label="A" unit="A" reading={I} max={2} color="#0e7490" />
          <AnalogMeter position={[0.34, 0.09, 0.29]} rotation={[0, -0.2, 0]} label="V" unit="V" reading={V} max={20} color="#7c3aed" />
          <DigitalMeter position={[0.66, 0.12, -0.16]} rotation={[0, -0.5, 0]} label="R" reading={Number(controls.R ?? 10)} unit="Ω" />
        </group>
        <Label3D position={[-0.3, 0.46, 0.28]} en={`Ammeter I = ${I.toFixed(2)} A`} si={`ඇමීටරය I = ${I.toFixed(2)} A`} accent="#27d3c0" />
        <Label3D position={[0.34, 0.5, 0.2]} en={`Voltmeter V = ${V.toFixed(2)} V`} si={`වෝල්ට්මීටරය V = ${V.toFixed(2)} V`} accent="#a78bfa" />
      </group>
    );
  }

  if (id === 'resistance') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <CircuitRig showRheostat={false} />
        <mesh position={[0.3, 0.05, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.004, 0.004, 0.25 * (x / 100) + 0.02, 8]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.35} />
        </mesh>
        <MetreRule position={[0.3, 0.0, -0.1]} rotation={[0, Math.PI / 2, 0]} />
        <AnalogMeter position={[-0.34, 0.1, 0.36]} rotation={[0, 0.18, 0]} label="A" unit="A" reading={6 / Math.max(out.y, 0.1)} max={3} />
        <DigitalMeter position={[0.72, 0.14, -0.42]} rotation={[0, -0.5, 0]} label="R" reading={out.y} unit="Ω" />
        <Label3D position={[-0.05, 0.3, -0.25]} en={`l = ${x} cm → R = ${out.y} Ω`} si={`l = ${x} cm → R = ${out.y} Ω`} accent="#ffb648" />
      </group>
    );
  }

  if (id === 'circuit') {
    const isSeries = x < 0.5;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <CircuitRig showRheostat={false} showResistor={false} />
        <mesh position={[isSeries ? 0.1 : 0.35, 0.05, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 10]} />
          <meshStandardMaterial color="#8b5cf6" roughness={0.4} />
        </mesh>
        <Label3D position={[0.1, 0.18, -0.25]} en="R₁ 10Ω" si="R₁ 10Ω" accent="#a78bfa" />
        <mesh position={[-0.25, 0.05, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.4} />
        </mesh>
        <Label3D position={[-0.25, 0.18, -0.25]} en="R₂ 20Ω" si="R₂ 20Ω" accent="#ffb648" />
        <DigitalMeter position={[0.72, 0.14, -0.42]} rotation={[0, -0.5, 0]} label="Req" reading={out.y} unit="Ω" />
        <Label3D position={[0.3, 0.32, -0.25]} en={isSeries ? 'Series connection' : 'Parallel connection'} si={isSeries ? 'ශ්‍රේණිගත' : 'සමාන්තරගත'} accent="#27d3c0" />
      </group>
    );
  }

  if (id === 'diode') {
    const conducting = x > 0.7;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <CircuitRig showRheostat={false} showResistor={false} />
        <mesh position={[0.3, 0.08, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.014, 0.014, 0.05, 10]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[0.24, 0.08, -0.25]}>
          <cylinderGeometry args={[0.014, 0.014, 0.01, 10]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
        <mesh position={[0.3, 0.1, -0.14]}>
          <sphereGeometry args={[0.04, 16, 12]} />
          <meshStandardMaterial color={conducting ? '#fbbf24' : '#334155'} emissive={conducting ? '#fbbf24' : '#000000'} emissiveIntensity={conducting ? 1.1 : 0} />
        </mesh>
        <Label3D position={[0.3, 0.24, -0.25]} en={`Diode ${conducting ? 'forward-biased — ON' : 'not conducting'}`} si={conducting ? 'ඉදිරි නැඹුරු — දැල්වෙයි' : 'ධාරාව ගෙන නොයයි'} accent={conducting ? '#4ade80' : '#f87171'} />
        <DigitalMeter position={[0.72, 0.14, -0.42]} rotation={[0, -0.5, 0]} label="I" reading={out.y} unit="mA" />
        <AnalogMeter position={[-0.34, 0.1, 0.36]} rotation={[0, 0.18, 0]} label="V" unit="V" reading={Math.max(0, x)} max={3} />
      </group>
    );
  }

  if (id === 'transistor') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <CircuitRig showRheostat={false} showResistor={false} />
        <mesh position={[0.28, 0.05, -0.2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.02, 18]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[0.28, 0.065, -0.2]}>
          <sphereGeometry args={[0.012, 12, 10]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[-0.05, 0.1, 0.05]}>
          <sphereGeometry args={[0.04, 16, 12]} />
          <meshStandardMaterial color={x > 20 ? '#fbbf24' : '#334155'} emissive={x > 20 ? '#fbbf24' : '#000000'} emissiveIntensity={x > 20 ? 1 : 0} />
        </mesh>
        <DigitalMeter position={[0.72, 0.14, -0.42]} rotation={[0, -0.5, 0]} label="Ic" reading={out.y} unit="mA" />
        <Label3D position={[0.28, 0.22, -0.2]} en={`Transistor β=${Number(controls.beta ?? 150)}`} si="ට්‍රාන්සිස්ටරය" accent="#a78bfa" />
      </group>
    );
  }

  if (id === 'electromagnet') {
    const I = x;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Solenoid position={[0, 0.16, -0.1]} current={I / 2} turns={22} />
        <Solenoid position={[0.02, 0.16, 0.1]} current={I / 2} turns={22} />
        <Cable points={[[-0.3, 0.02, 0.3], [-0.3, 0.16, 0.12], [-0.15, 0.16, 0.1]]} color="#ef4444" radius={0.004} />
        <DcCells position={[-0.5, 0.05, 0.35]} />
        {Array.from({ length: Math.min(24, out.y) }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.045, 0.21 + Math.floor(i / 8) * 0.012, Math.sin(a) * 0.045]}>
              <torusGeometry args={[0.012, 0.002, 6, 10]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.8} roughness={0.3} />
            </mesh>
          );
        })}
        <Label3D position={[0, 0.36, -0.1]} en={`NI = ${out.extra?.ampereTurns ?? 0} AT · clips = ${out.y}`} si={`NI = ${out.extra?.ampereTurns ?? 0} AT`} accent="#ffb648" />
        <AnalogMeter position={[0.44, 0.1, 0.26]} rotation={[0, -0.25, 0]} label="A" unit="A" reading={I} max={2} />
      </group>
    );
  }

  if (id === 'induction') {
    const v = x;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Solenoid position={[0, 0.14, -0.1]} turns={30} current={v / 20} />
        <BarMagnet position={[0, 0.14, 0.2 + Math.min(0.25, v / 80)]} rotation={[0, Math.PI / 2, 0]} />
        <AnalogMeter position={[0.45, 0.1, 0.3]} rotation={[0, -0.3, 0]} label="mV" unit="mV" reading={out.y / 100} max={6} color="#065f46" />
        <DigitalMeter position={[-0.5, 0.12, -0.2]} rotation={[0, 0.5, 0]} label="emf" reading={out.y} unit="mV" />
        <Cable points={[[0.12, 0.06, -0.1], [0.35, 0.03, 0.05], [0.36, 0.05, 0.28]]} color="#22c55e" radius={0.004} />
        <Label3D position={[-0.5, 0.26, -0.2]} en={`ε = −N dΦ/dt = ${out.y} mV`} si={`ε = −N dΦ/dt = ${out.y} mV`} accent="#22c55e" />
      </group>
    );
  }

  if (id === 'transformer') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <mesh position={[0, 0.16, -0.05]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.3, 0.03, 0.16]} />
          <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.35} />
        </mesh>
        {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((r, i) => (
          <mesh key={i} position={[-0.08, 0.16 + (i - 2.5) * 0.04, -0.05]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[r * 0.06, 0.003, 6, 30, Math.PI * 2]} />
            <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        {[0.12, 0.24, 0.36, 0.48].map((r, i) => (
          <mesh key={i} position={[0.08, 0.16 + (i - 1.5) * 0.04, -0.05]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[r * 0.1, 0.0035, 6, 30, Math.PI * 2]} />
            <meshStandardMaterial color="#92400e" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        <AnalogMeter position={[-0.5, 0.1, 0.3]} rotation={[0, 0.25, 0]} label="Vp" unit="V" reading={Number(controls.Vp ?? 240)} max={300} />
        <AnalogMeter position={[0.5, 0.1, 0.3]} rotation={[0, -0.25, 0]} label="Vs" unit="V" reading={out.y} max={300} />
        <Label3D position={[0, 0.34, -0.05]} en={`Ns/Np = ${out.extra?.ratio} · ${out.extra?.type}`} si={`Ns/Np = ${out.extra?.ratio}`} accent="#ffb648" />
      </group>
    );
  }

  if (id === 'staticCh' || id === 'static') {
    // charged PVC rod + two pith balls suspended on silk threads (display
    // electroscope style) — Coulomb repulsion sets the angle.
    const ang = Math.max(0.12, Math.min(0.55, 0.1 + (out.y as number) * 0.22));
    const thread = 0.26;
    const bx = Math.sin(ang) * thread * 0.9;
    const by = 0.52 - Math.cos(ang) * thread;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* retort stand with cross-bar */}
        <RetortStand position={[-0.3, 0, 0.06]} height={0.58} />
        <mesh position={[-0.16, 0.56, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.34, 8]} />
          <meshStandardMaterial color="#b9c6d0" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* silk threads + pith balls */}
        <Line points={[[0.0, 0.56, 0.06], [-bx * 0.9, by, 0.06 + 0.02]]} color="#cbd5e1" lineWidth={1} />
        <Line points={[[0.0, 0.56, 0.06], [bx * 0.9, by, 0.06 + 0.02]]} color="#cbd5e1" lineWidth={1} />
        {[-1, 1].map((sgn) => (
          <mesh key={sgn} position={[sgn * bx, by - 0.02, 0.08]}>
            <sphereGeometry args={[0.036, 18, 14]} />
            <meshStandardMaterial color="#f3ead6" roughness={0.85} />
          </mesh>
        ))}
        {/* charged PVC rod approaching from the left */}
        <group position={[-0.52, 0.17, 0.08]} rotation={[0, 0, 0.35]}>
          <mesh>
            <cylinderGeometry args={[0.022, 0.022, 0.44, 12]} />
            <meshStandardMaterial color="#e6edf2" roughness={0.35} />
          </mesh>
        </group>
        <Label3D position={[-0.5, 0.36, 0.08]} en="Charged PVC rod" si="ආරෝපිත PVC දණ්ඩ" accent="#a78bfa" />
        <Label3D position={[0, 0.66, 0.06]} en="Pith balls (repelled)" si="පිත් බෝල" accent="#27d3c0" />
        <DigitalMeter position={[0.4, 0.12, -0.2]} rotation={[0, -0.3, 0]} label="F" reading={out.y} unit="mN" />
        <Label3D position={[0.4, 0.25, -0.2]} en={`Coulomb F = ${out.y} mN`} si={`කූලෝම් බලය ${out.y} mN`} accent="#a78bfa" />
      </group>
    );
  }

  if (id === 'magnetism') {
    const fieldLines = Array.from({ length: 18 }).map((_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const rr = 0.2 + (i % 3) * 0.09;
      return (
        <mesh key={i} position={[Math.cos(a) * rr, 0.004, Math.sin(a) * rr]} rotation={[-Math.PI / 2, 0, a + Math.PI / 2]}>
          <planeGeometry args={[0.03, 0.007]} />
          <meshBasicMaterial color="#67e8f9" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      );
    });
    return (
      <group position={[0, BENCH_Y, 0]}>
        <group scale={1.9}>
          <BarMagnet position={[0, 0.03, 0]} />
          <Compass position={[0.16, 0.012, 0.2]} angle={-0.3} />
          <Compass position={[-0.24, 0.012, -0.2]} angle={0.4} />
          <Compass position={[0.3, 0.012, -0.16]} angle={1.2} />
        </group>
        {fieldLines}
        <DigitalMeter position={[0.42, 0.12, -0.26]} rotation={[0, -0.35, 0]} label="B" reading={out.y} unit="mT" />
        <Label3D position={[0.42, 0.25, -0.26]} en={`B at ${x.toFixed(0)} cm = ${out.y} mT`} si={`B = ${out.y} mT`} accent="#67e8f9" />
      </group>
    );
  }

  if (id === 'electrolysis') {
    const deposited = out.y / 1000;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.17, 0]} radius={0.2} height={0.32} fill={0.7} color="#3b82f6" />
        {[-0.08, 0.08].map((px, i) => (
          <group key={i}>
            <mesh position={[px, 0.24, 0]} castShadow>
              <boxGeometry args={[0.012, 0.24, 0.06]} />
              <meshStandardMaterial color={i ? '#dc2626' : '#b45309'} metalness={0.6} roughness={0.4} />
            </mesh>
            <Label3D position={[px, 0.4, 0]} en={i ? 'Cathode (Cu plated)' : 'Anode (Cu)'} si={i ? 'කැතෝඩය' : 'ඇනෝඩය'} accent={i ? '#dc2626' : '#b45309'} />
            {i === 0 && deposited > 0.01 && (
              <mesh position={[px + 0.012, 0.24, 0]}>
                <boxGeometry args={[0.003, 0.2 * Math.min(1, deposited * 30) + 0.02, 0.05]} />
                <meshStandardMaterial color="#c2703e" metalness={0.8} roughness={0.3} />
              </mesh>
            )}
          </group>
        ))}
        <GasBubbles origin={[-0.08, 0.14, 0]} count={16} spread={0.04} color="#fde68a" />
        <PowerSupply position={[0.5, 0.06, 0.2]} />
        <Cable points={[[0.36, 0.06, 0.16], [0.16, 0.05, 0.02], [0.08, 0.2, 0]]} color="#ef4444" radius={0.004} />
        <Cable points={[[0.36, 0.06, 0.24], [-0.05, 0.05, 0.16], [-0.08, 0.2, 0]]} color="#3b82f6" radius={0.004} />
        <DigitalMeter position={[-0.5, 0.12, 0.15]} rotation={[0, 0.4, 0]} label="m" reading={out.y} unit="mg" />
        <Label3D position={[-0.5, 0.24, 0.15]} en={`m = (Q/F)(M/z) = ${out.y} mg`} si={`m = (Q/F)(M/z)`} accent="#38bdf8" />
      </group>
    );
  }

  if (id === 'cell') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.17, 0]} radius={0.18} height={0.3} fill={0.6} color="#93c5fd" />
        {[-0.07, 0.07].map((px, i) => (
          <mesh key={i} position={[px, 0.24, 0]} castShadow>
            <boxGeometry args={[0.014, 0.22, 0.06]} />
            <meshStandardMaterial color={i ? '#b45309' : '#d4d4d8'} metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        <DigitalMeter position={[0.45, 0.12, 0.12]} rotation={[0, -0.35, 0]} label="ε" reading={out.y} unit="V" />
        <Label3D position={[0.45, 0.26, 0.12]} en={`${out.extra?.pair ?? ''} cell`} si={`${out.extra?.pair_si ?? ''} කෝෂය`} accent="#38bdf8" />
        <Cable points={[[-0.07, 0.35, 0], [0, 0.4, 0.1], [0.3, 0.1, 0.1]]} color="#ef4444" radius={0.0035} />
        <Cable points={[[0.07, 0.35, 0], [0.05, 0.42, -0.06], [0.3, 0.1, 0.05]]} color="#3b82f6" radius={0.0035} />
      </group>
    );
  }

  if (id === 'corrosion') {
    const pct = out.y;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[-0.22, 0, 0.22].map((bx, i) => (
          <group key={i} position={[bx, 0.0, 0]}>
            <TestTube position={[0, 0.13, 0]} fill={0.55} color={i === 0 ? '#a5b4fc' : i === 1 ? '#7dd3fc' : '#bae6fd'} />
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.09, 8]} />
              <meshStandardMaterial color={i === 2 ? '#f59e0b' : pct > i * 25 ? '#7c2d12' : '#94a3b8'} roughness={0.6} metalness={0.5} />
            </mesh>
            <Label3D position={[0, 0.3, 0]} en={i === 0 ? 'Salt water' : i === 1 ? 'Water' : 'Oiled (protected)'} si={i === 0 ? 'ලුණු ජලය' : i === 1 ? 'ජලය' : 'තෙල් ගැල්වූ'} accent="#f59e0b" />
          </group>
        ))}
        <DigitalMeter position={[0.55, 0.12, -0.3]} rotation={[0, -0.4, 0]} label="Fe₂O₃" reading={pct} unit="%" />
      </group>
    );
  }

  // fallback: static charge view
  return (
    <group position={[0, BENCH_Y, 0]}>
      <CircuitRig />
      <DigitalMeter position={[0.72, 0.14, -0.42]} rotation={[0, -0.5, 0]} label="Y" reading={out.y} unit={out.unitY} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* OPTICS                                                              */
/* ------------------------------------------------------------------ */
function OpticsScene({ exp, x, controls }: { exp: Experiment; x: number; controls: ControlMap }) {
  const id = exp.solver.id;
  const out = runModel(id, x, controls);
  const ttl = exp.title.en.toLowerCase();

  if (id === 'mirror') {
    const isConvex = ttl.includes('convex');
    const fRaw = Number(controls.f ?? 15);
    // convex mirrors diverge: focal length is negative in the Cartesian sign rule
    const outM = isConvex ? runModel('mirror', x, { ...controls, f: -fRaw }) : out;
    const v = Number(outM.y); // cm, + real (same side as object), − virtual
    const f = fRaw / 100;
    const mirrorX = 0.40;
    const objX = mirrorX - x / 100;
    const hasReal = Number.isFinite(v) && v > 2 && v < 110 && v / 100 < 0.86;
    const hasVirtual = Number.isFinite(v) && v < -1 && Math.abs(v) < 90;
    const imgX = hasReal ? mirrorX - v / 100 : mirrorX - v / 100; // virtual → behind object? no: same side as object
    const mag = Math.max(0.5, Math.min(2.2, Math.abs(Number(outM.extra?.m ?? 1))));
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[mirrorX + 0.3, 0, -0.06]} height={0.34} />
        <Mirror position={[mirrorX, 0.17, 0.06]} convex={isConvex} radius={0.13} rotation={[0, -Math.PI / 2, 0]} />
        <Label3D position={[mirrorX + 0.02, 0.42, 0.06]} en={isConvex ? 'Convex mirror' : 'Concave mirror'} si={isConvex ? 'උත්තල දර්පණය' : 'අවතල දර්පණය'} accent="#ffb648" />
        {/* principal axis */}
        <Line points={[[-0.7, 0.17, 0.06], [mirrorX, 0.17, 0.06]]} color="#94a3b8" lineWidth={1} dashed dashScale={10} transparent opacity={0.55} />
        <MetreRule position={[-0.24, 0.005, 0.26]} />
        <Candle position={[objX, 0.012, 0.06]} lit />
        <Line points={[[objX, 0.17, 0.06], [mirrorX, 0.17, 0.06]]} color="#27d3c0" lineWidth={1.4} dashed dashScale={8} transparent opacity={0.7} />
        <Label3D position={[(objX + mirrorX) / 2, 0.27, 0.06]} en={`u = ${x} cm`} si={`u = ${x} cm`} accent="#27d3c0" />
        {hasReal && (
          <>
            <Screen position={[imgX, 0.14, 0.06]} rotation={[0, Math.PI / 2, 0]} />
            <mesh position={[imgX + 0.004, 0.15, 0.06]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.05 * mag, 0.085 * mag]} />
              <meshBasicMaterial color="#ffd28a" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <Label3D position={[imgX, 0.36, 0.06]} en={`v = ${v.toFixed(0)} cm · real image (m = ${Number(outM.extra?.m ?? 1)})`} si={`v = ${v.toFixed(0)} cm`} accent="#ffb648" />
          </>
        )}
        {hasVirtual && (
          <>
            {/* virtual image: dashed ghost on the far side of the mirror */}
            <mesh position={[imgX, 0.06 + 0.035 * mag, 0.06]}>
              <coneGeometry args={[0.014 * mag, 0.05 * mag, 8]} />
              <meshBasicMaterial color="#ffb648" transparent opacity={0.45} />
            </mesh>
            <Label3D position={[Math.min(imgX + 0.16, 0.42), 0.35, 0.06]} en={`v = ${Math.abs(v).toFixed(0)} cm · virtual (m = ${Number(outM.extra?.m ?? 1)})`} si={`v = ${Math.abs(v).toFixed(0)} cm`} accent="#a78bfa" />
          </>
        )}
        {!hasReal && !hasVirtual && (
          <Label3D position={[mirrorX - 0.3, 0.36, 0.06]} en="parallel rays — image at infinity" si="ප්‍රතිබිම්බය අනන්තයේ" accent="#94a3b8" />
        )}
        <DigitalMeter position={[-0.6, 0.13, -0.3]} rotation={[0, 0.35, 0]} label="v" reading={v >= 9000 ? 0 : Math.abs(v)} unit="cm" />
      </group>
    );
  }

  if (id === 'refraction') {
    const a = (x * Math.PI) / 180;
    const entry: [number, number, number] = [-0.62, 0.1, 0];
    const blk: [number, number, number] = [0, 0.07, 0];
    const mid: [number, number, number] = [0.16, 0.07 + 0.12 * Math.tan(((out.y as number) * Math.PI) / 180), 0];
    const exitLen = 0.45;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <GlassBlock position={blk} w={0.5} h={0.14} d={0.34} />
        <Line points={[[blk[0], blk[1] - 0.17, 0], [blk[0], blk[1] + 0.17, 0]]} color="#7dd3fc" lineWidth={1} dashed dashScale={10} opacity={0.6} transparent />
        <Line points={[[blk[0] - 0.22, blk[1], 0], [blk[0] + 0.22, blk[1], 0]]} color="#7dd3fc" lineWidth={1} dashed dashScale={10} transparent opacity={0.6} />
        <RayLines
          paths={[
            makeBeam([entry, [blk[0] - 0.16, blk[1] + 0.16 * Math.tan(a), 0], [mid[0] - 0.06, blk[1] + (mid[1] - blk[1]) * 0.7, 0]], '#ffe066'),
            makeBeam([[mid[0] - 0.06, blk[1] + (mid[1] - blk[1]) * 0.7, 0], mid, [mid[0] + exitLen * Math.cos(a), mid[1] + exitLen * Math.sin(a), 0]], '#ffd166'),
          ]}
        />
        <Label3D position={[entry[0] + 0.1, entry[1] + 0.2, 0]} en={`i = ${Math.round(x)}°`} si={`i = ${Math.round(x)}°`} accent="#ffe066" />
        <Label3D position={[mid[0] + 0.1, mid[1] + 0.16, 0]} en={`r = ${Number(out.extra?.tir) ? '— (TIR)' : `${out.y}°`}`} si={`r = ${out.y}°`} accent="#67e8f9" />
        <DigitalMeter position={[0.6, 0.13, -0.3]} rotation={[0, -0.35, 0]} label="r" reading={out.y} unit="°" />
        <Label3D position={[0.5, 0.34, -0.3]} en={`n = sin i / sin r = ${Number(out.extra?.n)} · critical ${out.extra?.critical}°`} si={`n = ${Number(out.extra?.n)}`} accent="#a78bfa" />
      </group>
    );
  }

  /* ---------------- convex-lens scene (EXP5_5..5_7) ---------------- */
  // All optics are laid out along x (horizontal on screen): candle → lens → screen.
  // 1 cm = 0.72 local units so the whole 10–80 cm range stays inside the frame.
  const K = 0.0072;
  const fcm = Number(controls.f ?? 15);
  const v = Number(out.y); // cm: + real image (right of lens), − virtual (left)
  const uL = -x * K; // candle x
  const fL = fcm * K;
  const real = Number.isFinite(v) && v > 0 && v < 95;
  const virtual = Number.isFinite(v) && v < -1;
  const vL = real || virtual ? v * K : 0;
  const magRaw = Math.abs(Number(out.extra?.m ?? 1));
  const mag = Math.max(0.4, Math.min(2.4, magRaw)); // geometry clamp — label uses magRaw
  const sgn = real ? -1 : 1; // real image is inverted
  return (
    <group position={[0, BENCH_Y, 0]}>
      <RetortStand position={[0, 0, -0.2]} height={0.3} />
      <Lens position={[0, 0.17, 0]} radius={0.1} convex rotation={[0, Math.PI / 2, 0]} />
      <Label3D position={[-0.02, 0.47, 0]} en={`Convex lens (f = ${fcm} cm)`} si={`උත්තල කාචය (f = ${fcm} cm)`} accent="#67e8f9" />
      {/* principal axis */}
      <Line points={[[-0.72, 0.17, 0], [0.62, 0.17, 0]]} color="#94a3b8" lineWidth={1} transparent opacity={0.55} dashed dashScale={10} />
      {/* focal markers F and 2F on BOTH sides */}
      {[-2, -1, 1, 2].map((k) => (
        <group key={k}>
          <mesh position={[k * fL, 0.17, 0.14]}>
            <sphereGeometry args={[0.012, 10, 8]} />
            <meshBasicMaterial color={Math.abs(k) === 1 ? '#f87171' : '#38bdf8'} />
          </mesh>
          <Label3D
            position={[k * fL, 0.085, 0.14]}
            en={`${Math.abs(k) === 2 ? '2F' : 'F'}${k < 0 ? "'" : ''}`}
            si={`${Math.abs(k) === 2 ? '2F' : 'F'}`}
            accent={Math.abs(k) === 1 ? '#f87171' : '#38bdf8'}
          />
        </group>
      ))}
      <Candle position={[uL, 0.012, 0]} lit />
      <Label3D position={[uL, 0.245, 0]} en={`u = ${x} cm`} si={`u = ${x} cm`} accent="#27d3c0" />
      {/* ray sketches: (1) parallel to the axis → refracts through F' ;
          (2) straight through the optical centre.  Both cross at the image tip. */}
      {(() => {
        const tipY = 0.115; // flame-tip height abeam the optical centre (0.17)
        const axisY = 0.17;
        const imgH = axisY + (axisY - tipY) * (real ? mag : virtual ? -mag : 1) * 1.0;
        // emergent ray 1 heads toward F' (fL, axisY); stop at the image plane or the frame edge
        const x1 = real ? vL : 0.56;
        const y1 = axisY + ((x1) * (axisY - tipY)) / Math.max(fL, 0.03);
        // emergent ray 2 continues the line from the tip through the optical centre
        const y2 = axisY + ((x1) * (axisY - tipY)) / Math.max(-uL, 0.03);
        const paths = [
          makeBeam([[uL, tipY, 0], [0, tipY, 0], [x1, real ? imgH : y1, 0]], '#ffd166'),
          makeBeam([[uL, tipY, 0], [0, axisY, 0], [x1, real ? imgH : y2, 0]], '#fca5a5'),
        ];
        if (virtual) {
          // dashed straight-back extensions converge on the virtual image tip
          paths.push(makeBeam([[0, tipY, 0], [vL, imgH, 0]], '#ffb648'));
          paths.push(makeBeam([[0, axisY, 0], [vL, imgH, 0]], '#ffb648'));
        }
        return Number.isFinite(v) ? <RayLines paths={paths} /> : null;
      })()}
      {real && (
        <>
          <Screen position={[Math.min(0.52, vL), 0.15, 0]} rotation={[0, -Math.PI / 2, 0]} />
          <mesh position={[Math.min(0.52, vL) - 0.004, 0.16, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.045 * mag, 0.075 * mag]} />
            <meshBasicMaterial color="#ffd28a" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
          <Label3D position={[Math.min(0.5, vL), 0.37, 0]} en={`v = ${v.toFixed(0)} cm · real, inverted`} si={`v = ${v.toFixed(0)} cm`} accent="#ffb648" />
        </>
      )}
      {virtual && (
        <>
          <mesh position={[vL, 0.06 + 0.045 * mag, 0.02]}>
            <coneGeometry args={[0.014 * mag, 0.055 * mag, 8]} />
            <meshBasicMaterial color="#ffb648" transparent opacity={0.45} />
          </mesh>
          <Label3D position={[vL, 0.26 + 0.05 * mag, 0.02]} en={`v = ${Math.abs(v).toFixed(0)} cm · virtual, upright ×${magRaw.toFixed(1)}`} si={`v = ${Math.abs(v).toFixed(0)} cm`} accent="#a78bfa" />
        </>
      )}
      {!real && !virtual && Number.isFinite(v) && (
        <Label3D position={[0.22, 0.3, 0]} en="object at F — emergent rays parallel (image at ∞)" si="ප්‍රතිබිම්බය අනන්තයේ" accent="#94a3b8" />
      )}
      <Label3D position={[0.1, 0.56, 0]} en={`1/f = 1/u + 1/v  →  v = ${Number.isFinite(v) ? v.toFixed(0) : '∞'} cm`} si={`v = ${Number.isFinite(v) ? v.toFixed(0) : '∞'} cm`} accent="#27d3c0" />
      <DigitalMeter position={[0.6, 0.13, -0.3]} rotation={[0, -0.35, 0]} label="v" reading={v >= 9000 ? 0 : Math.abs(v)} unit="cm" />
      <group position={[-0.24, 0.005, 0.26]} scale={[0.72, 1, 1]}>
        <MetreRule position={[0, 0, 0]} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* CHEMISTRY                                                           */
/* ------------------------------------------------------------------ */
function ChemistryScene({ exp, x, controls }: { exp: Experiment; x: number; controls: ControlMap }) {
  const id = exp.solver.id;
  const out = runModel(id, x, controls);

  if (id === 'titration') {
    const Vb = x;
    const eq = Number(out.extra?.V_eq ?? 20);
    const pink = Vb >= eq;
    const shade = pink ? '#f0abfc' : '#d8f3ff';
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[0.2, 0, -0.12]} height={0.72} />
        <Clamp position={[0.2, 0.6, -0.12]} rotation={[0, 0, Math.PI]} length={0.18} />
        <group scale={0.86}>
          <Burette position={[0.06, 0.4, -0.12]} level={1 - Vb / 50} color="#f0abfc" />
        </group>
        <ConicalFlask position={[0.06, 0.1, -0.12]} fill={0.35 + Vb / 200} color={shade} />
        <Label3D position={[0.06, 0.86, -0.12]} en={`Burette: ${Vb.toFixed(0)} cm³ added`} si={`බියුරෙට්: ${Vb.toFixed(0)} cm³`} accent="#f0abfc" />
        <Label3D position={[0.4, 0.24, -0.12]} en={pink ? 'phenolphthalein: PINK (end point)' : 'phenolphthalein: colourless'} si={pink ? 'රෝස පැහැය — අවසන් ලක්ෂ්‍යය' : 'වර්ණ රහිත'} accent={pink ? '#f0abfc' : '#94a3b8'} />
        <DigitalMeter position={[-0.44, 0.12, 0.12]} rotation={[0, 0.35, 0]} label="pH" reading={out.y} unit="pH" />
        <Label3D position={[-0.44, 0.26, 0.12]} en={`V_eq = ${eq} cm³`} si={`V_eq = ${eq} cm³`} accent="#27d3c0" />
      </group>
    );
  }

  if (id === 'conductivity') {
    const conc = x;
    const on = out.y > 5;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[-0.3, 0.3].map((bx, i) => (
          <group key={i} position={[bx, 0, 0]}>
            <Beaker position={[0, 0.16, 0]} radius={0.13} height={0.26} fill={0.6} color={i ? '#fde68a' : '#bfdbfe'} />
            {[-0.04, 0.04].map((px, j) => (
              <mesh key={j} position={[px, 0.2, 0]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.004, 0.004, 0.2, 8]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} />
              </mesh>
            ))}
            <Label3D position={[0, 0.36, 0]} en={i ? 'Sugar solution (covalent)' : `Salt solution ${conc.toFixed(1)} M`} si={i ? 'සීනි ද්‍රාවණය' : `ලුණු ද්‍රාවණය ${conc.toFixed(1)} M`} accent={i ? '#fde68a' : '#bfdbfe'} />
          </group>
        ))}
        <mesh position={[-0.3, 0.2, 0.03]}>
          <sphereGeometry args={[0.028, 12, 10]} />
          <meshStandardMaterial color={on ? '#fbbf24' : '#475569'} emissive={on ? '#fbbf24' : '#000'} emissiveIntensity={on ? 1.2 : 0} />
        </mesh>
        <DcCells position={[0, 0.06, 0.3]} />
        <DigitalMeter position={[0.56, 0.12, 0.15]} rotation={[0, -0.35, 0]} label="I" reading={out.y} unit="mA" />
      </group>
    );
  }

  if (id === 'reactivity') {
    const idx = Math.round(x) - 1;
    const names = ['Na', 'Mg', 'Zn', 'Fe', 'Cu'];
    const cols = ['#cbd5e1', '#a8a29e', '#94a3b8', '#78716c', '#c2703e'];
    const bubbling = out.y > 0.4;
    const t = exp.title.en.toLowerCase();
    // each activity uses the same reactivity series model but different apparatus
    const isOil = t.includes('paraffin');
    const isOxygen = t.includes('oxygen');
    const isWater = t.includes('water') && !isOxygen;
    const label = isOil
      ? 'Sodium kept under paraffin oil'
      : isOxygen
        ? 'Metal + oxygen (in air / jar)'
        : isWater
          ? 'Metal + water / steam'
          : `${names[idx] ?? 'Mg'} + dilute HCl`;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {isOil ? (
          <>
            {/* reagent bottle of paraffin oil with a sodium lump at the bottom */}
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.32, 26, 1, true]} />
              <meshPhysicalMaterial color="#dff3ff" transparent opacity={0.25} roughness={0.05} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.115, 0.115, 0.24, 22]} />
              <meshPhysicalMaterial color="#fde68a" transparent opacity={0.35} roughness={0.15} />
            </mesh>
            <mesh position={[0, 0.055, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.05, 14]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <cylinderGeometry args={[0.075, 0.13, 0.04, 26]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          </>
        ) : (
          <>
            <Beaker position={[0, 0.16, 0]} radius={0.15} height={0.28} fill={0.6} color={isOxygen ? '#e0f2fe' : '#cffafe'} boiling={bubbling} />
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[0.04, 0.06, 0.04]} />
              <meshStandardMaterial color={cols[idx] ?? '#94a3b8'} metalness={0.7} roughness={0.4} />
            </mesh>
            <GasBubbles origin={[0, 0.14, 0]} count={26} spread={0.1} color="#e0f2fe" visible={bubbling} speed={0.3} />
          </>
        )}
        <Label3D position={[0, 0.42, 0]} en={label} si={label} accent="#a3e635" />
        <DigitalMeter position={[-0.46, 0.12, 0.14]} rotation={[0, 0.35, 0]} label="rate" reading={out.y} unit="rel" />
      </group>
    );
  }

  if (id === 'precipitation') {
    const vol = x;
    const has = vol >= 2;
    const t = exp.title.en.toLowerCase();
    const displacement = t.includes('displacement') || t.includes('zinc');
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.16, 0]} radius={0.15} height={0.28} fill={0.62} color={displacement ? '#38bdf8' : '#e0f2fe'} precipitate={has ? Math.min(1, vol / 8) : 0} />
        <group position={[0.24, 0.42, -0.08]} scale={0.5}>
          <Burette position={[0, 0, 0]} level={1 - vol / 14} color={displacement ? '#38bdf8' : '#a3e635'} />
        </group>
        <Label3D position={[0.24, 0.6, -0.08]} en={displacement ? 'Zn added to CuSO₄' : 'AgNO₃ added'} si={displacement ? 'Zn + CuSO₄' : 'AgNO₃ එකතු කරයි'} accent={displacement ? '#38bdf8' : '#a3e635'} />
        {displacement && (
          <mesh position={[0, 0.1, 0.02]}>
            <boxGeometry args={[0.05, 0.09, 0.03]} />
            <meshStandardMaterial color={has ? '#b45309' : '#94a3b8'} metalness={0.7} roughness={0.4} />
          </mesh>
        )}
        <Label3D position={[0, 0.36, 0]} en={has ? (displacement ? 'Brown Cu deposits on Zn' : 'White AgCl precipitate ↓') : 'Clear solution'} si={has ? (displacement ? 'Cu තැන්පත් වේ' : 'සුදු AgCl අවක්ෂේපය ↓') : 'පැහැදිලි ද්‍රාවණය'} accent={has ? '#f1f5f9' : '#7dd3fc'} />
        <DigitalMeter position={[-0.46, 0.12, 0.12]} rotation={[0, 0.35, 0]} label="m" reading={out.y} unit="g" />
      </group>
    );
  }

  if (id === 'rate' || id === 'enthalpy' || id === 'calorimetry' || id === 'corrosion2') {
    const hot = id === 'rate' && x > 35;
    const dT = id === 'enthalpy' ? out.y : null;
    const waterColor = dT !== null ? (dT > 0 ? '#fda4af' : '#93c5fd') : '#93c5fd';
    return (
      <group position={[0, BENCH_Y, 0]}>
        <BunsenBurner position={[0, 0, -0.14]} lit intensity={id === 'rate' ? (0.4 + Math.min(1.4, x / 30)) : 1} airHole={id === 'rate' ? Math.min(1, x / 60) : 0.5} />
        <RetortStand position={[-0.24, 0, -0.1]} height={0.5} />
        <mesh position={[0, 0.34, -0.1]}>
          <boxGeometry args={[0.16, 0.006, 0.16]} />
          <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.4} />
        </mesh>
        <Beaker position={[0, 0.42, -0.1]} radius={0.1} height={0.16} fill={0.6} color={waterColor} boiling={hot} />
        <Thermometer position={[0.055, 0.52, -0.1]} value={id === 'rate' ? 25 + x : 25 + Math.max(-10, Math.min(30, dT ?? 0))} />
        <Label3D position={[0, 0.62, -0.1]} en={dT !== null ? `ΔT = ${dT} °C (${dT >= 0 ? 'exothermic' : 'endothermic'})` : `T = ${25 + x} °C`} si={dT !== null ? `ΔT = ${dT} °C` : `T = ${25 + x} °C`} accent="#fb7185" />
        <GasBubbles origin={[0.02, 0.42, -0.1]} count={22} spread={0.06} color="#fef9c3" visible={hot || id === 'rate'} speed={0.25} />
        <Steam position={[0, 0.5, -0.1]} visible={hot} />
        <DigitalMeter position={[-0.55, 0.12, 0.15]} rotation={[0, 0.4, 0]} label={id === 'rate' ? 'rate' : 'ΔT'} reading={id === 'rate' ? out.y : (dT ?? out.y)} unit={id === 'rate' ? 'cm³/s' : '°C'} />
        {id === 'calorimetry' && <Calorimeter position={[0.45, 0.1, 0.12]} fill={0.6} />}
      </group>
    );
  }

  if (id === 'expansion') {
    const t = exp.title.en.toLowerCase();
    const heat = x > 60;
    if (t.includes('liquid')) {
      // expansion of a coloured liquid rising up a capillary in a flask
      const rise = Math.min(0.22, 0.02 + (out.y as number) / 900);
      return (
        <group position={[0, BENCH_Y, 0]}>
          <ConicalFlask position={[-0.08, 0.14, 0]} fill={0.8} color="#f87171" />
          <TestTube position={[-0.08, 0.36, 0]} radius={0.02} height={0.3} fill={0.85} color="#f87171" />
          <mesh position={[-0.08, 0.5 + rise, 0]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.4} />
          </mesh>
          <Beaker position={[0.34, 0.16, 0]} radius={0.15} height={0.28} fill={0.7} color="#7dd3fc" boiling={heat} />
          <BunsenBurner position={[0.34, 0, -0.1]} lit intensity={heat ? 1.3 : 0.7} />
          <Thermometer position={[0.34, 0.34, 0.12]} value={25 + x} />
          <Steam position={[0.34, 0.34, 0]} visible={heat} />
          <Label3D position={[-0.08, 0.64, 0]} en={`Liquid level ↑ ${(out.y as number).toFixed(1)} mm`} si={`ද්‍රව මට්ටම ↑`} accent="#fb7185" />
          <Label3D position={[0.34, 0.42, -0.1]} en={`Water bath ${Math.round(25 + x)} °C`} si={`ජල නානය ${Math.round(25 + x)} °C`} accent="#38bdf8" />
          <DigitalMeter position={[-0.46, 0.12, 0.16]} rotation={[0, 0.35, 0]} label="Δl" reading={out.y} unit="µm" />
        </group>
      );
    }
    if (t.includes('ice') || t.includes('state') || t.includes('balloon')) {
      // ice → water → steam with a balloon over the flask
      const melted = x > 90;
      const boiled = x > 220;
      return (
        <group position={[0, BENCH_Y, 0]}>
          <Beaker position={[0, 0.17, 0]} radius={0.16} height={0.3} fill={0.6} color={boiled ? '#e0f2fe' : melted ? '#7dd3fc' : '#dbeafe'} boiling={boiled} />
          {!melted && (
            <>
              <mesh position={[-0.05, 0.2, 0]}>
                <boxGeometry args={[0.07, 0.07, 0.07]} />
                <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.8} roughness={0.1} />
              </mesh>
              <mesh position={[0.05, 0.17, 0.03]}>
                <boxGeometry args={[0.06, 0.06, 0.06]} />
                <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.8} roughness={0.1} />
              </mesh>
            </>
          )}
          <Balloon position={[0, 0.52, 0]} scale={melted ? (boiled ? 1.15 : 0.55) : 0.42} />
          <BunsenBurner position={[0, 0, -0.14]} lit intensity={heat ? 1.3 : 0.7} />
          <Thermometer position={[0.12, 0.36, 0.1]} value={25 + x} />
          <Steam position={[0, 0.4, 0]} visible={boiled} />
          <Label3D position={[0, 0.72, 0]} en={boiled ? 'Boiling — balloon inflates with steam' : melted ? 'Ice melted — liquid water' : 'Ice + balloon over the flask'} si={boiled ? 'උතුරයි' : melted ? 'අයිස් දිය වී ඇත' : 'අයිස් හා බැලූනය'} accent="#7dd3fc" />
          <DigitalMeter position={[-0.46, 0.12, 0.16]} rotation={[0, 0.35, 0]} label="Δl" reading={out.y} unit="µm" />
        </group>
      );
    }
    // default: ball and ring
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[-0.3, 0, -0.12]} height={0.62} />
        <Ring position={[-0.05, 0.3, -0.12]} radius={0.05} />
        <mesh position={[-0.05, 0.34 + (heat ? 0.03 : 0), -0.12]} castShadow>
          <sphereGeometry args={[0.043, 20, 16]} />
          <meshStandardMaterial color={heat ? '#fca5a5' : '#cbd5e1'} metalness={0.55} roughness={0.25} emissive={heat ? '#ef4444' : '#000000'} emissiveIntensity={heat ? 0.35 : 0} />
        </mesh>
        <BunsenBurner position={[-0.05, 0.005, 0.05]} lit intensity={heat ? 1.2 : 0.6} />
        <Label3D position={[0, 0.5, -0.12]} en={heat ? 'Ball expanded — no longer passes' : 'Ball passes through ring'} si={heat ? 'බෝලය ප්‍රසාරණය වී ඇත' : 'බෝලය වළල්ල හරහා යයි'} accent="#fb7185" />
        <Thermometer position={[0.2, 0.42, 0.02]} value={25 + x} />
        <DigitalMeter position={[-0.46, 0.12, 0.16]} rotation={[0, 0.35, 0]} label="Δl" reading={out.y} unit="µm" />
      </group>
    );
  }

  if (id === 'diffusion') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[-0.24, 0.16, 0]} radius={0.13} height={0.26} fill={0.7} color="#a78bfa" />
        <Beaker position={[0.24, 0.16, 0]} radius={0.13} height={0.26} fill={0.7} color="#c4b5fd" />
        <BunsenBurner position={[0.24, 0.0, -0.2]} lit intensity={0.8} />
        <Label3D position={[-0.24, 0.36, 0]} en="Cold water (20°C)" si="සිසිල් ජලය" accent="#93c5fd" />
        <Label3D position={[0.24, 0.36, 0]} en={`Warm water (${x}°C)`} si={`උණුසුම් ජලය (${x}°C)`} accent="#fb7185" />
        <DigitalMeter position={[0, 0.1, 0.3]} rotation={[0, 0, 0]} label="rate" reading={out.y} unit="mm/min" />
      </group>
    );
  }

  if (id === 'separation') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <RetortStand position={[0.1, 0, -0.12]} height={0.58} />
        <Clamp position={[0.1, 0.48, -0.12]} rotation={[0, 0, Math.PI]} length={0.14} />
        <Funnel position={[0.0, 0.42, -0.12]} color="#a3e635" />
        <Beaker position={[0, 0.1, -0.12]} radius={0.1} height={0.22} fill={0.4 + Math.min(0.5, x / 24)} color="#fde68a" />
        <mesh position={[0, 0.36, -0.12]}>
          <cylinderGeometry args={[0.07, 0.07, 0.01, 22]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
        <Label3D position={[0, 0.6, -0.12]} en="Filter paper — residue retained" si="පෙරහන් කඩදාසිය" accent="#a3e635" />
        <DigitalMeter position={[-0.5, 0.12, 0.12]} rotation={[0, 0.35, 0]} label="m" reading={out.y} unit="g" />
      </group>
    );
  }

  if (id === 'pH' || id === 'combustion2') {
    const t = exp.title.en.toLowerCase();
    const rain = t.includes('rain');
    const pHv = out.y as number;
    const indCol = pHv < 4 ? '#ef4444' : pHv < 6.5 ? '#f97316' : pHv < 7.5 ? '#22c55e' : pHv < 10 ? '#3b82f6' : '#7c3aed';
    if (rain) {
      return (
        <group position={[0, BENCH_Y, 0]}>
          {/* two troughs: normal rain vs drought rain */}
          {[0, 1].map((i) => (
            <group key={i} position={[-0.26 + i * 0.52, 0, 0]}>
              <Beaker position={[0, 0.14, 0]} radius={0.12} height={0.22} fill={0.6} color={i ? indCol : '#7dd3fc'} />
              <mesh position={[0, 0.28, 0]}>
                <boxGeometry args={[0.05, 0.004, 0.04]} />
                <meshBasicMaterial color={i ? indCol : '#22d3ee'} />
              </mesh>
              <Label3D position={[0, 0.36, 0]} en={i ? `Drought rain: pH ${i ? pHv.toFixed(1) : '7.0'}` : 'Normal rain: pH 7.0'} si={i ? `වියළි කාලගුණ වැසි pH ${pHv.toFixed(1)}` : 'සාමාන්‍ය වැසි pH 7.0'} accent={i ? indCol : '#7dd3fc'} />
            </group>
          ))}
          <Label3D position={[0, 0.5, 0]} en="Universal indicator colour" si="සර්ව සූචක වර්ණය" accent={indCol} />
          <DigitalMeter position={[0.5, 0.12, -0.28]} rotation={[0, -0.4, 0]} label="pH" reading={pHv} unit="pH" />
        </group>
      );
    }
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[0, 1, 2, 3].map((i) => {
          const cols = ['#ef4444', '#f97316', '#22c55e', '#7c3aed'];
          return (
            <group key={i} position={[-0.3 + i * 0.2, 0, 0]}>
              <TestTube position={[0, 0.14, 0]} fill={0.6} color={cols[i]} />
              <Label3D position={[0, 0.3, 0]} en={['pH 1', 'pH 4', 'pH 7', 'pH 11'][i]} si={['pH 1', 'pH 4', 'pH 7', 'pH 11'][i]} accent={cols[i]} />
            </group>
          );
        })}
        <DigitalMeter position={[0.5, 0.12, -0.25]} rotation={[0, -0.4, 0]} label="pH" reading={out.y} unit="pH" />
      </group>
    );
  }

  if (id === 'respiration' || id === 'combustion3') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.16, 0]} radius={0.15} height={0.3} fill={0.5} color="#e2e8f0" turbidity={0.6} />
        <Label3D position={[0, 0.38, 0]} en={`Limewater — CO₂ test`} si="හුණු දිය — CO₂ පරීක්ෂණය" accent="#e2e8f0" />
        <GasBubbles origin={[0, 0.14, 0]} count={18} spread={0.08} color="#f8fafc" speed={0.2} />
        <DigitalMeter position={[-0.5, 0.12, 0.14]} rotation={[0, 0.35, 0]} label="CO₂" reading={out.y} unit="a.u." />
      </group>
    );
  }

  if (id === 'combustion') {
    // G11-CH14-EXP14_1 — carbon & hydrogen in candle wax
    const turb = out.y as number;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Candle position={[-0.22, 0.03, 0.04]} lit />
        <Beaker position={[0.14, 0.17, 0.02]} radius={0.12} height={0.24} fill={0.6} color="#e2e8f0" turbidity={turb / 130} />
        <Label3D position={[0.14, 0.36, 0.02]} en={`Limewater turning milky (${turb.toFixed(0)}%)`} si={`හුණු දිය කිරි සුදු වේ (${turb.toFixed(0)}%)`} accent="#e2e8f0" />
        <group position={[0.2, 0.33, -0.08]} scale={0.6}>
          <Burette position={[0, 0, 0]} level={0.82} color="#38bdf8" />
        </group>
        <mesh position={[-0.02, 0.2, 0.02]}>
          <boxGeometry args={[0.01, 0.01, 0.2]} />
          <meshPhysicalMaterial color="#dff3ff" transparent opacity={0.4} roughness={0.05} />
        </mesh>
        <Label3D position={[-0.22, 0.3, 0.04]} en="Candle (wax: C + H)" si="ඉටිපන්දම (C + H)" accent="#ffb648" />
        <DigitalMeter position={[-0.5, 0.12, 0.16]} rotation={[0, 0.35, 0]} label="CO₂" reading={turb} unit="%" />
      </group>
    );
  }

  if (id === 'foodtest') {
    // chemistry data-cloning activities (water / carbon / nitrogen in food)
    const vol = x;
    const pos = out.y as number;
    const t = exp.title.en.toLowerCase();
    const isWater = t.includes('water');
    const isCarbon = t.includes('carbon');
    return (
      <group position={[0, BENCH_Y, 0]}>
        <TestTube position={[-0.06, 0.16, 0.02]} fill={0.55} color={isWater ? '#7dd3fc' : isCarbon ? '#111827' : '#a78bfa'} precipitateColor={pos > 35 ? '#f5f2e8' : undefined} />
        {/* dropper */}
        <group position={[-0.06, 0.44, 0.02]} rotation={[0, 0, 0.05]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.004, 0.16, 10]} />
            <meshPhysicalMaterial color="#dff3ff" transparent opacity={0.45} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.026, 14, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.5} />
          </mesh>
        </group>
        <Label3D position={[-0.06, 0.62, 0.02]} en={isWater ? 'Anhydrous CuSO₄ → blue (water)' : isCarbon ? 'Limewater → milky (CO₂)' : 'NaOH → NH₃ smell (N)'} si={isWater ? 'ජලය තහවුරු කිරීම' : isCarbon ? 'කාබන් තහවුරු කිරීම' : 'නයිට්‍රජන් තහවුරු කිරීම'} accent="#7dd3fc" />
        <Label3D position={[0.26, 0.3, 0.02]} en={`drops = ${vol.toFixed(0)} · colour ${pos.toFixed(0)}%`} si={`බිංදු = ${vol.toFixed(0)}`} accent="#27d3c0" />
        <DigitalMeter position={[-0.48, 0.12, 0.14]} rotation={[0, 0.35, 0]} label="obs" reading={pos} unit="%" />
      </group>
    );
  }

  // ---------- chemistry "guide" / modelling / colour-test activities ----------
  {
    const t = exp.title.en.toLowerCase();
    if (t.includes('food colour') || t.includes('e-number')) {
      // chromatography / colouring investigation — four coloured tubes
      const cols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'];
      const solv = Math.min(0.8, 0.25 + (x % 4) * 0.1 + 0.2);
      return (
        <group position={[0, BENCH_Y, 0]}>
          {cols.map((c, i) => (
            <group key={i} position={[-0.3 + i * 0.2, 0, 0]}>
              <TestTube position={[0, 0.15, 0]} fill={solv} color={c} />
              <Label3D position={[0, 0.31, 0]} en={i === 0 ? 'E102' : i === 1 ? 'E110' : i === 2 ? 'E133' : 'E129'} si={['E102', 'E110', 'E133', 'E129'][i]} accent={c} />
            </group>
          ))}
          <Label3D position={[0, 0.44, 0]} en={t.includes('e-number') ? 'E-numbers: food additives' : 'Separating food colourings'} si="ආහාර වර්ණක" accent="#f0abfc" />
        </group>
      );
    }
    if (t.includes('covalent') || t.includes('molecule') || t.includes('alkane') || t.includes('ionic lattice')) {
      // molecular-model kits: coloured beads on sticks
      const alkanes = t.includes('alkane');
      const ring = t.includes('lattice') || t.includes('ionic');
      const n = Math.max(2, Math.min(5, 2 + (Math.round(x) % 4)));
      return (
        <group position={[0, BENCH_Y, 0]}>
          {Array.from({ length: alkanes ? n : 6 }).map((_, i) => {
            const px = ring ? -0.2 + (i % 3) * 0.2 : alkanes ? -0.26 + i * 0.13 : -0.3 + (i % 3) * 0.3;
            const pz = ring ? -0.1 + Math.floor(i / 3) * 0.2 : 0;
            return (
              <group key={i} position={[px, 0.14 + (ring ? (i % 2) * 0.1 : 0), pz]}>
                <mesh>
                  <sphereGeometry args={[0.05, 16, 12]} />
                  <meshStandardMaterial color={ring ? (i % 2 ? '#22c55e' : '#a78bfa') : '#374151'} roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <sphereGeometry args={[0.026, 12, 10]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
                </mesh>
              </group>
            );
          })}
          {!ring && alkanes && (
            <Line points={[[-0.26, 0.14, 0], [-0.26 + (n - 1) * 0.13, 0.14, 0]]} color="#9ca3af" lineWidth={2} />
          )}
          <Label3D position={[0, 0.36, 0]} en={ring ? 'NaCl ionic lattice model' : alkanes ? `Alkane model (C${n})` : 'Molecular model kit'} si={ring ? 'NaCl අයන දැලිස' : alkanes ? `ඇල්කේන ආකෘතිය` : 'අණු ආකෘති'} accent="#a78bfa" />
        </group>
      );
    }
    // generic reagent bench for remaining guide activities
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[-0.14, 0.16, 0]} radius={0.13} height={0.24} fill={0.55} color="#86efac" />
        <TestTube position={[0.24, 0.15, 0.04]} fill={0.6} color="#f0abfc" />
        <BunsenBurner position={[0.24, 0, -0.14]} lit={false} />
        <Label3D position={[0, 0.4, 0]} en={exp.title.en} si={exp.title.si} accent="#27d3c0" />
      </group>
    );
  }
}

/* ------------------------------------------------------------------ */
/* BIOLOGY                                                             */
/* ------------------------------------------------------------------ */
function BiologyScene({ exp, x, controls }: { exp: Experiment; x: number; controls: ControlMap }) {
  const id = exp.solver.id;
  const out = runModel(id, x, controls);
  const lang = useLab((s) => s.lang);

  if (id === 'microscope') {
    const M = x;
    const slide: SlideKind =
      exp.title.en.toLowerCase().includes('cheek') ? 'cheek'
      : exp.title.en.toLowerCase().includes('pond') || exp.title.en.toLowerCase().includes('capillar') ? 'pond'
      : exp.title.en.toLowerCase().includes('stem') ? 'stem'
      : exp.title.en.toLowerCase().includes('tissue') || exp.title.en.toLowerCase().includes('hydrilla') ? 'leaf'
      : 'onion';
    return (
      <group position={[-0.1, BENCH_Y, 0]}>
        <Microscope position={[0, 0, 0]} mag={M} slide={slide} language={lang} />
        <Label3D position={[0, 0.62, 0.02]} en={`Compound microscope ×${M} (objective ${M}× · eyepiece ${controls.M_eye ?? 10}×)`} si={`සංයුක්ත ක්ෂුද්‍ර දර්ශකය ×${M}`} accent="#c084fc" />
        <DigitalMeter position={[-0.44, 0.12, 0.22]} rotation={[0, 0.35, 0]} label="M" reading={out.y} unit="×" />
        <SlidesAuxillary position={[0.42, 0.0, -0.12]} slide={slide} />
      </group>
    );
  }

  if (id === 'photosynthesis') {
    const bpm = out.y;
    return (
      <group position={[0, BENCH_Y, 0]}>
        <Beaker position={[0, 0.17, 0]} radius={0.2} height={0.32} fill={0.75} color="#bbe6ff" />
        <Funnel position={[0, 0.34, 0]} color="#86efac" />
        <TestTube position={[0, 0.6, 0]} radius={0.024} height={0.18} fill={0.85} color="#dbeafe" />
        {Array.from({ length: Math.min(14, Math.round(bpm / 4) + 2) }).map((_, i) => (
          <mesh key={i} position={[(Math.random() - 0.5) * 0.08, 0.2 + Math.random() * 0.3, (Math.random() - 0.5) * 0.08]}>
            <sphereGeometry args={[0.005, 6, 5]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.8} />
          </mesh>
        ))}
        <group position={[0.3 + Math.min(0.22, (x / 60) * 0.22), 0.26, 0]}>
          <mesh>
            <cylinderGeometry args={[0.05, 0.05, 0.32, 14]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <sphereGeometry args={[0.055, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={1.1} side={THREE.DoubleSide} />
          </mesh>
          <pointLight position={[0.12, 0, 0]} intensity={2.2} color="#fef3c7" distance={2.2} />
          <Label3D position={[0, 0.24, 0]} en={`Lamp at ${x} cm`} si={`ලාම්පුව ${x} cm`} accent="#fde68a" />
          {/* light beam towards the beaker */}
          <Line points={[[-0.06, 0.14, 0], [-0.3 - Math.min(0.22, (x / 60) * 0.22), 0.1, 0]]} color="#fde68a" lineWidth={1.2} dashed dashScale={6} transparent opacity={0.5} />
        </group>
        <Label3D position={[-0.15, 0.72, 0]} en={`O₂ bubbles = ${bpm}/min`} si={`O₂ බුබුළු = ${bpm}/විනාඩියට`} accent="#4ade80" />
        <DigitalMeter position={[-0.5, 0.12, 0.22]} rotation={[0, 0.35, 0]} label="O₂" reading={bpm} unit="/min" />
      </group>
    );
  }

  if (id === 'respiration') {
    const turb = out.y;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[0, 1].map((i) => (
          <group key={i} position={[-0.24 + i * 0.5, 0, 0]}>
            <Beaker position={[0, 0.14, 0]} radius={0.12} height={0.24} fill={0.55} color={i ? '#e2e8f0' : '#f1f5f9'} turbidity={i ? turb / 60 : 0} />
            <GasBubbles origin={[0, 0.13, 0]} count={12} spread={0.06} color="#fff" speed={0.16} visible={i === 1} />
            <Label3D position={[0, 0.3, 0]} en={i ? 'Limewater (with seeds)' : 'Control — no seeds'} si={i ? 'හුණු දිය (බීජ සමඟ)' : 'නියතකය'} accent={i ? '#4ade80' : '#94a3b8'} />
          </group>
        ))}
        <DigitalMeter position={[0.6, 0.12, -0.3]} rotation={[0, -0.4, 0]} label="CO₂" reading={turb} unit="a.u." />
      </group>
    );
  }

  if (id === 'enzyme') {
    const hot = x > 55;
    const act = out.y as number;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* water bath with thermometer */}
        <Beaker position={[0.02, 0.17, -0.06]} radius={0.17} height={0.28} fill={0.7} color="#7dd3fc" boiling={hot} />
        <Thermometer position={[0.14, 0.34, 0.04]} value={x} />
        <Steam position={[0.02, 0.32, -0.06]} visible={hot} />
        {/* test tube with starch + amylase */}
        <TestTube position={[0.02, 0.24, 0.05]} tilt={-0.16} fill={0.62} color={hot ? '#7f1d1d' : '#1e3a8a'} />
        {/* iodine spot plate */}
        <mesh position={[-0.3, 0.012, 0.14]}>
          <cylinderGeometry args={[0.11, 0.11, 0.02, 22]} />
          <meshStandardMaterial color="#e8edf0" roughness={0.5} />
        </mesh>
        {[-0.06, 0, 0.06].map((dx, i) => (
          <mesh key={i} position={[-0.3 + dx, 0.025, 0.14 + (i === 1 ? 0.03 : -0.02)]}>
            <cylinderGeometry args={[0.026, 0.026, 0.006, 14]} />
            <meshStandardMaterial color={act > 60 ? '#78350f' : act > 25 ? '#3b2f7a' : '#1e1b4b'} roughness={0.4} />
          </mesh>
        ))}
        <Label3D position={[-0.3, 0.14, 0.14]} en={act > 60 ? 'Iodine: blue-black (starch left)' : 'Iodine: no blue colour → starch digested'} si={act > 60 ? 'අයඩින්: නිල්-කළු' : 'අයඩින්: නිල් නැත'} accent="#a78bfa" />
        <Label3D position={[0.02, 0.5, -0.06]} en={`T = ${x} °C · activity ${act.toFixed ? act.toFixed(0) : act}% (optimum 37 °C)`} si={`T = ${x} °C · ක්‍රියාකාරීත්වය ${act}%`} accent="#4ade80" />
        <DigitalMeter position={[-0.46, 0.12, -0.28]} rotation={[0, 0.35, 0]} label="rate" reading={act} unit="%" />
      </group>
    );
  }

  if (id === 'genetics') {
    const n = Math.round(x);
    const tall = Number(out.extra?.tall ?? 0);
    return (
      <group position={[0, BENCH_Y, 0]}>
        <ConicalFlask position={[-0.25, 0.15, 0]} fill={0.5} color="#86efac" />
        {Array.from({ length: Math.min(24, Number(tall)) }).map((_, i) => (
          <mesh key={`t${i}`} position={[-0.5 + (i % 8) * 0.05, 0.02, -0.16 + Math.floor(i / 8) * 0.05]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color="#22c55e" />
          </mesh>
        ))}
        {Array.from({ length: Math.min(12, n - Number(tall)) }).map((_, i) => (
          <mesh key={`s${i}`} position={[-0.5 + (i % 6) * 0.05, 0.02, 0.16 + Math.floor(i / 6) * 0.05]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color="#fbbf24" />
          </mesh>
        ))}
        <Label3D position={[0, 0.3, 0]} en={`Tt × Tt — ${n} draws → tall ${tall} : short ${Math.max(0, n - tall)}`} si={`Tt × Tt — ඇදීම් ${n}`} accent="#4ade80" />
        <DigitalMeter position={[0.55, 0.12, -0.3]} rotation={[0, -0.4, 0]} label="ratio" reading={out.y} unit=":1" />
      </group>
    );
  }

  if (id === 'foodtest') {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {['#1e3a8a', '#166534', '#7c2d12', '#7c3aed'].map((c, i) => (
          <group key={i} position={[-0.3 + i * 0.2, 0, 0]}>
            <TestTube position={[0, 0.14, 0]} fill={0.55} color={c} />
            <Label3D position={[0, 0.3, 0]} en={['Starch + I₂', 'Glucose + Benedict', 'Protein + Biuret', 'Lipid'][i]} si={['පිෂ්ඨ + I₂', 'ග්ලූකෝස්', 'ප්‍රෝටීන්', 'ලිපිඩ'][i]} accent="#a3e635" />
          </group>
        ))}
        <Beaker position={[0, 0.14, 0.28]} radius={0.1} height={0.14} fill={0.5} color="#93c5fd" boiling={x > 3} />
        <BunsenBurner position={[0, 0, 0.42]} lit intensity={0.7} />
        <DigitalMeter position={[0.55, 0.12, -0.3]} rotation={[0, -0.4, 0]} label="obs" reading={out.y} unit="%" />
        <Label3D position={[0, 0.42, 0]} en="Benedict's water bath 60 °C" si="බෙනඩික්ට් ජල නානය" accent="#fb923c" />
      </group>
    );
  }

  if (id === 'growth') {
    const d = x;
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-0.26 + i * 0.26, 0, 0]}>
            <Beaker position={[0, 0.08, 0]} radius={0.07} height={0.12} fill={0.5} color={i === 2 ? '#fde68a' : '#bfdbfe'} />
            <group position={[0, 0.1, 0]}>
              {Array.from({ length: 3 }).map((_, j) => (
                <mesh key={j} position={[(j - 1) * 0.02, 0, 0]}>
                  <sphereGeometry args={[0.012, 8, 6]} />
                  <meshStandardMaterial color="#a16207" />
                </mesh>
              ))}
              <mesh position={[0, Math.min(0.16, d * 0.008 * 8), 0]}>
                <cylinderGeometry args={[0.003, 0.003, Math.min(0.16, d * 0.012 * 8), 8]} />
                <meshStandardMaterial color={i === 2 ? '#84cc16' : '#65a30d'} />
              </mesh>
            </group>
            <Label3D position={[0, [0.3, 0.375, 0.45][i], 0]} en={['Water only', 'Water + air 25 °C', 'Warm 30 °C'][i]} si={['ජලය පමණි', 'ජලය + වාතය', 'ජලය + වාතය + තාපය'][i]} accent="#4ade80" />
          </group>
        ))}
        <DigitalMeter position={[0.6, 0.12, -0.3]} rotation={[0, -0.4, 0]} label="H" reading={out.y} unit="mm" />
        <Label3D position={[0, 0.44, 0]} en={`Day ${d}: radicle ${out.y} mm`} si={`දින ${d}: මූල දිග ${out.y} mm`} accent="#4ade80" />
      </group>
    );
  }

  // ---------- biology guide / modelling activities (specimen & chart scenes) ----------
  const ttl = exp.title.en.toLowerCase();
  if (ttl.includes('kidney')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* kidney model: bean body + renal pelvis + ureter */}
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0.25]} scale={[1, 1.35, 0.62]}>
          <sphereGeometry args={[0.16, 26, 20]} />
          <meshStandardMaterial color="#9f3b3b" roughness={0.55} />
        </mesh>
        <mesh position={[-0.1, 0.2, 0.02]} scale={[1, 1.15, 0.5]}>
          <sphereGeometry args={[0.075, 20, 14]} />
          <meshStandardMaterial color="#d9a05b" roughness={0.6} />
        </mesh>
        <mesh position={[-0.14, 0.06, 0.02]} rotation={[0, 0, 0.2]}>
          <cylinderGeometry args={[0.022, 0.028, 0.2, 12]} />
          <meshStandardMaterial color="#e8d8b0" roughness={0.5} />
        </mesh>
        <mesh position={[-0.1, 0.32, -0.03]}>
          <cylinderGeometry args={[0.02, 0.02, 0.14, 10]} />
          <meshStandardMaterial color="#c0392b" roughness={0.5} />
        </mesh>
        <Label3D position={[0.12, 0.44, 0]} en="Renal cortex" si="වකුගඩු පිටත ස්තරය" accent="#f87171" />
        <Label3D position={[-0.24, 0.34, 0.02]} en="Renal pelvis" si="වකුගඩු පෙල්විසය" accent="#ffb648" />
        <Label3D position={[-0.24, 0.0, 0.02]} en="Ureter → bladder" si="මුත්‍රා නාලය" accent="#e2e8f0" />
        <Label3D position={[0, 0.56, 0]} en="Internal structure of the kidney" si="වකුගඩුවක අභ්‍යන්තර ව්‍යුහය" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('heart')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* heart model: muscular body, atria, aorta, pulmonary artery */}
        <mesh position={[0, 0.18, 0]} scale={[1, 1.1, 0.8]}>
          <sphereGeometry args={[0.14, 26, 20]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.5} />
        </mesh>
        <mesh position={[-0.09, 0.31, 0]}>
          <sphereGeometry args={[0.07, 18, 14]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        <mesh position={[0.09, 0.31, 0]}>
          <sphereGeometry args={[0.07, 18, 14]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
        </mesh>
        <mesh position={[0.02, 0.4, -0.02]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.032, 0.036, 0.2, 12]} />
          <meshStandardMaterial color="#f87171" roughness={0.45} />
        </mesh>
        <mesh position={[-0.06, 0.38, 0.04]} rotation={[0.3, 0, -0.3]}>
          <cylinderGeometry args={[0.024, 0.026, 0.15, 10]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.5} />
        </mesh>
        <Label3D position={[0.14, 0.5, 0]} en="Aorta" si="මහා ධමනිය" accent="#f87171" />
        <Label3D position={[-0.2, 0.44, 0.04]} en="Pulmonary artery" si="පුල්මනරි ධමනිය" accent="#60a5fa" />
        <Label3D position={[0, 0.06, 0.1]} en="Left / right ventricles" si="වාම / දක්ෂිණ කෝෂිකා" accent="#c084fc" />
        <Label3D position={[0, 0.58, 0]} en="Structure of the heart" si="හෘදයේ ව්‍යුහය" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('grafting')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* stock plant in a pot, scion twig bound onto the stem */}
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.12, 0.09, 0.14, 20]} />
          <meshStandardMaterial color="#a35b2e" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.024, 0.03, 0.26, 12]} />
          <meshStandardMaterial color="#7c5a33" roughness={0.8} />
        </mesh>
        <mesh position={[0.05, 0.38, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.016, 0.02, 0.22, 10]} />
          <meshStandardMaterial color="#8a6a3c" roughness={0.8} />
        </mesh>
        <mesh position={[0.0, 0.31, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 0.07, 14]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.5} />
        </mesh>
        {[-0.02, 0.02].map((dx, i) => (
          <mesh key={i} position={[0.11 + dx, 0.48 + i * 0.05, 0.01]} rotation={[0, 0, 0.7]}>
            <sphereGeometry args={[0.045, 12, 8]} />
            <meshStandardMaterial color="#22c55e" roughness={0.7} />
          </mesh>
        ))}
        <Label3D position={[0.06, 0.31, 0.06]} en="Scion bound to stock" si="බඳින ලද අත්ත" accent="#fbbf24" />
        <Label3D position={[-0.2, 0.22, 0]} en="Root stock" si="මූල දඬුව" accent="#a3e635" />
        <Label3D position={[0, 0.66, 0]} en="Twig grafting / budding" si="අත්තාංශනය" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('layering')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        <mesh position={[-0.14, 0.07, 0]}>
          <cylinderGeometry args={[0.12, 0.09, 0.14, 20]} />
          <meshStandardMaterial color="#a35b2e" roughness={0.8} />
        </mesh>
        <mesh position={[-0.14, 0.3, 0]}>
          <cylinderGeometry args={[0.022, 0.028, 0.36, 12]} />
          <meshStandardMaterial color="#7c5a33" roughness={0.8} />
        </mesh>
        {/* branch bent down into the soil */}
        <Line points={[[-0.14, 0.36, 0], [-0.06, 0.3, 0], [0.1, 0.16, 0], [0.22, 0.05, 0]]} color="#7c5a33" lineWidth={4} />
        <mesh position={[0.24, 0.05, 0]}>
          <sphereGeometry args={[0.07, 14, 10]} />
          <meshStandardMaterial color="#6b4423" roughness={0.95} />
        </mesh>
        <mesh position={[0.22, 0.1, 0]}>
          <sphereGeometry args={[0.03, 12, 8]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.5} />
        </mesh>
        <mesh position={[-0.14, 0.5, 0]}>
          <sphereGeometry args={[0.09, 14, 10]} />
          <meshStandardMaterial color="#16a34a" roughness={0.75} />
        </mesh>
        {Array.from({ length: 4 }).map((_, i) => (
          <mesh key={i} position={[0.24 + Math.sin(i * 1.6) * 0.05, 0.0, Math.cos(i * 1.6) * 0.05]} rotation={[Math.PI / 2, 0, i]}>
            <cylinderGeometry args={[0.004, 0.002, 0.1, 6]} />
            <meshStandardMaterial color="#f5f5f4" />
          </mesh>
        ))}
        <Label3D position={[0.24, 0.2, 0]} en="Roots form on the buried shoot" si="වැලි ගසන ලද අතුවල මුල්" accent="#e2e8f0" />
        <Label3D position={[-0.14, 0.6, 0]} en="Ground layering" si="භූමි ස්තරීකරණය" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('classification') || ttl.includes('scientific name')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-0.3 + i * 0.3, 0, 0]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.09, 0.07, 0.12, 18]} />
              <meshStandardMaterial color="#a35b2e" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.012, 0.016, 0.3, 10]} />
              <meshStandardMaterial color="#4d7c0f" roughness={0.75} />
            </mesh>
            {[0, 1, 2].map((j) => (
              <mesh key={j} position={[(j - 1) * 0.06, 0.3 + j * 0.05, 0]} rotation={[0, 0, (j - 1) * 0.8]}>
                <sphereGeometry args={[0.05, 12, 8]} />
                <meshStandardMaterial color={i === 1 ? '#65a30d' : i === 2 ? '#15803d' : '#4ade80'} roughness={0.8} />
              </mesh>
            ))}
            <Label3D position={[0, 0.46, 0]} en={['Mangifera indica', 'Oryza sativa', 'Piper nigrum'][i]} si={['Mangifera indica', 'Oryza sativa', 'Piper nigrum'][i]} accent="#a3e635" />
          </group>
        ))}
        <Label3D position={[0, 0.58, 0]} en="Binomial names — Genus species" si="ද්විනාම නාමකරණය" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('inherited')) {
    return (
      <group position={[0, BENCH_Y, 0]}>
        {/* family chart: parents + children cards */}
        {[0, 1].map((i) => (
          <group key={i} position={[-0.26 + i * 0.52, 0, 0]}>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.22, 0.3, 0.02]} />
              <meshStandardMaterial color="#1f3a4d" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.26, 0.015]}>
              <sphereGeometry args={[0.045, 14, 10]} />
              <meshStandardMaterial color={i ? '#fbbf24' : '#38bdf8'} roughness={0.5} />
            </mesh>
            <Label3D position={[0, 0.1, 0.02]} en={i ? 'Mother' : 'Father'} si={i ? 'මව' : 'පියා'} accent={i ? '#fbbf24' : '#38bdf8'} />
          </group>
        ))}
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-0.2 + i * 0.2, 0, 0.2]}>
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[0.13, 0.12, 0.02]} />
              <meshStandardMaterial color="#153246" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.08, 0.014]}>
              <sphereGeometry args={[0.026, 12, 8]} />
              <meshStandardMaterial color={['#fbbf24', '#38bdf8', '#a78bfa'][i]} roughness={0.5} />
            </mesh>
          </group>
        ))}
        <Label3D position={[0, 0.42, 0]} en="Inherited characteristics: eye colour, height, earlobes" si="උරුම ලක්ෂණ" accent="#c084fc" />
      </group>
    );
  }
  if (ttl.includes('pollutant')) {
    const cols = ['#a16207', '#e2e8f0', '#65a30d', '#38bdf8'];
    return (
      <group position={[0, BENCH_Y, 0]}>
        {cols.map((c, i) => (
          <group key={i} position={[-0.3 + i * 0.2, 0, 0]}>
            <Beaker position={[0, 0.13, 0]} radius={0.075} height={0.2} fill={0.6} color={c} />
            <Label3D position={[0, 0.28, 0]} en={['Dust', 'Smoke', 'Exhaust', 'Waste water'][i]} si={['දූවිලි', 'දුම්', 'දහන වායු', 'අපජලය'][i]} accent={c} />
          </group>
        ))}
        <Label3D position={[0, 0.42, 0]} en="Environmental pollutants collected" si="පාරිසරික දූෂක" accent="#c084fc" />
      </group>
    );
  }
  // generic biology fallback (should not be hit by the shipped corpus)
  return (
    <group position={[0, BENCH_Y, 0]}>
      <Beaker position={[0, 0.16, 0]} radius={0.14} height={0.24} fill={0.5} color="#86efac" />
      <DigitalMeter position={[-0.5, 0.12, 0.14]} rotation={[0, 0.35, 0]} label="obs" reading={out.y} unit="" />
    </group>
  );
}

function SlidesAuxillary({ position, slide }: { position: [number, number, number]; slide: SlideKind }) {
  const names: Record<SlideKind, [string, string]> = {
    onion: ['Onion epidermis slide', 'ළූණු පොතු ස්ලයිඩය'],
    cheek: ['Cheek cell slide', 'කම්මුල් සෛල ස්ලයිඩය'],
    stem: ['Stem transverse section', 'කඳ තිරස් ඡේදනය'],
    leaf: ['Leaf / Hydrilla mount', 'පත්‍ර ස්ලයිඩය'],
    pond: ['Pond water slide', 'ගල් ජල ස්ලයිඩය'],
  };
  const [en, si] = names[slide];
  return (
    <group position={position}>
      <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.13, 0.006, 0.035]} />
        <meshPhysicalMaterial color="#d8f3ff" transparent opacity={0.45} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.03, 0.001, 0.03]} />
        <meshBasicMaterial color={slide === 'onion' ? '#a3e635' : slide === 'cheek' ? '#fbbf24' : '#34d399'} />
      </mesh>
      <Label3D position={[0, 0.06, 0]} en={en} si={si} accent="#c084fc" />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */
export function DomainScene({ exp }: { exp: Experiment }) {
  const x = useLab((s) => s.x);
  const controls = useLab((s) => s.controls);
  const dom = exp.domain;
  // Solver ids that own dedicated 3-D apparatus live in ElectricityScene even
  // when the curriculum files them under CHEMISTRY_ELECTRO (cells, electrolysis,
  // corrosion), and the CHEMISTRY_ELECTRO precipitation experiment correctly
  // stays in the chemistry scene.
  const ELEC_SOLVERS = new Set([
    'ohm', 'ohmsLaw', 'resistance', 'circuit', 'diode', 'transistor', 'electromagnet',
    'induction', 'transformer', 'staticCh', 'static', 'magnetism', 'electrolysis', 'cell', 'corrosion',
  ]);
  const Scene = ELEC_SOLVERS.has(exp.solver.id)
    ? ElectricityScene
    : dom === 'PHYSICS_MECHANICS'
      ? MechanicsScene
      : dom === 'PHYSICS_OPTICS'
        ? OpticsScene
        : dom.startsWith('PHYSICS_ELECTRICITY')
          ? ElectricityScene
          : dom === 'PHYSICS_THERMAL' || dom.startsWith('CHEMISTRY')
            ? ChemistryScene
            : BiologyScene;
  // NOTE: apparatus is authored 1:1 with real cm dimensions; a 1.5× group
  // scale keeps bench-top apparatus legible from the default camera while the
  // HUD labels remain screen-stable (drei <Html transform>).
  return (
    <Suspense fallback={null}>
      <group scale={1.5}>
        <Scene exp={exp} x={x} controls={controls} />
      </group>
    </Suspense>
  );
}
