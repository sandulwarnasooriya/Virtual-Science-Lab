import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

/**
 * Compound light microscope with an interactive objective turret and a PiP
 * viewport rendering PROCEDURAL cell slides (onion epidermis, cheek cells,
 * stem TS, Hydrilla) onto a canvas texture in real time.
 */
export type SlideKind = 'onion' | 'cheek' | 'stem' | 'leaf' | 'pond';

export function Microscope({
  position = [0, 0, 0] as [number, number, number],
  mag = 40,
  slide = 'onion' as SlideKind,
  language = 'en' as 'en' | 'si',
}) {
  const pip = useRef<THREE.Mesh>(null);
  const turret = useRef<THREE.Group>(null);
  const time = useRef(0);

  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    c.dataset.slide = slide;
    // expose for the vision-QA harness without duplicating the render surface
    (window as any).__labSlideCanvas = c;
    return c;
  }, [slide]);

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);

  // Draw the slide OUTSIDE the render loop: only when slide/mag change, and
  // coalesced through rAF.  Never upload a 512² texture from useFrame — under
  // software GL that stalls the rasteriser and freezes the main thread.
  const drawn = useRef('');
  useEffect(() => {
    const key = `${slide}:${mag}`;
    let raf = 0;
    const paint = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawSlide(ctx, slide, mag, 0.4);
      texture.needsUpdate = true;
      drawn.current = key;
    };
    if (drawn.current !== key) {
      raf = requestAnimationFrame(paint);
    }
    return () => cancelAnimationFrame(raf);
  }, [slide, mag, canvas, texture]);

  useEffect(() => () => { (window as any).__labSlideCanvas = null; }, []);
  useFrame((_, dt) => {
    if (turret.current) {
      const target = mag >= 40 ? -0.6 : mag >= 10 ? 0 : 0.6;
      turret.current.rotation.z += (target - turret.current.rotation.z) * Math.min(1, dt * 5);
    }
  });

  return (
    <group position={position}>
      {/* base */}
      <group position={[0, 0.02, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.04, 0.26]} />
          <meshStandardMaterial color="#2b3b47" metalness={0.45} roughness={0.4} />
        </mesh>
      </group>
      {/* arm */}
      <mesh position={[0, 0.22, -0.07]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[0.05, 0.4, 0.05]} />
        <meshStandardMaterial color="#334753" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* stage */}
      <mesh position={[0, 0.19, 0.05]} castShadow>
        <boxGeometry args={[0.17, 0.012, 0.13]} />
        <meshStandardMaterial color="#3d5563" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* slide on stage */}
      <mesh position={[0.0, 0.2, 0.05]}>
        <boxGeometry args={[0.075, 0.004, 0.026]} />
        <meshPhysicalMaterial color="#d8f3ff" transparent opacity={0.5} roughness={0.05} />
      </mesh>
      {/* objective turret */}
      <group ref={turret} position={[0, 0.29, 0.02]}>
        {[-0.6, 0, 0.6].map((a, i) => (
          <group key={i} rotation={[0, 0, a]}>
            <mesh position={[0, -0.06, 0.04]} rotation={[0.42, 0, 0]} castShadow>
              <cylinderGeometry args={[0.014, 0.018, 0.09, 12]} />
              <meshStandardMaterial color={i === 1 ? '#0ea5e9' : '#64748b'} metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
      {/* body tube */}
      <mesh position={[0, 0.38, -0.015]} rotation={[0.24, 0, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, 0.14, 14]} />
        <meshStandardMaterial color="#334753" metalness={0.55} roughness={0.35} />
      </mesh>
      {/* eyepiece + lens glow */}
      <mesh position={[0, 0.47, 0.0]} rotation={[0.24, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.035, 14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.4} />
      </mesh>
      <pointLight position={[0, 0.16, 0.05]} intensity={0.4} color="#ffeeaa" distance={0.35} />
      {/* sub-stage mirror */}
      <mesh position={[0, 0.09, 0.07]} rotation={[Math.PI / 3.2, 0, 0]}>
        <circleGeometry args={[0.035, 22]} />
        <meshStandardMaterial color="#e0f2fe" metalness={0.9} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      {/* PiP viewport panel */}
      <group position={[0.28, 0.24, 0.16]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.36, 0.012]} />
          <meshStandardMaterial color="#0b1826" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh ref={pip} position={[0, 0, 0.007]}>
          <planeGeometry args={[0.33, 0.33]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.19, 0.004]}>
          <boxGeometry args={[0.36, 0.018, 0.008]} />
          <meshStandardMaterial color="#27d3c0" emissive="#27d3c0" emissiveIntensity={0.8} />
        </mesh>
        <Html transform distanceFactor={1.1} position={[0, 0.2, 0.01]} style={{ pointerEvents: 'none' }}>
          <div className="three-label" style={{ fontSize: 10, color: '#9ff3ea', background: 'rgba(6,24,32,.85)', padding: '2px 8px', borderRadius: 999, border: '1px solid rgba(39,211,192,.4)', whiteSpace: 'nowrap' }}>
            {language === 'si' ? `ක්ෂුද්‍ර දර්ශනය ×${mag}` : `Microscope view ×${mag}`}
          </div>
        </Html>
      </group>
    </group>
  );
}

/* ---------- Procedural slide rendering ---------- */
function drawSlide(ctx: CanvasRenderingContext2D, kind: SlideKind, mag: number, t: number) {
  const W = 512;
  const H = 512;
  ctx.clearRect(0, 0, W, H);
  // illumination vignette
  const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, '#fffdf2');
  g.addColorStop(1, '#c8b98f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W * 0.49, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W * 0.485, 0, Math.PI * 2);
  ctx.clip();
  const cell = mag >= 40 ? 1 : mag >= 10 ? 0.55 : 0.28; // scale
  if (kind === 'onion' || kind === 'leaf' || kind === 'stem') {
    const w = 150 * cell;
    const h = 62 * cell;
    for (let r = -3; r <= 3; r++) {
      for (let c = -3; c <= 3; c++) {
        const x = W / 2 + c * (w + 8 * cell) + (r % 2) * (w / 2);
        const y = H / 2 + r * (h + 8 * cell);
        ctx.strokeStyle = kind === 'stem' ? '#7c6f2e' : '#8a9a3d';
        ctx.lineWidth = Math.max(2, 4 * cell);
        ctx.fillStyle = kind === 'stem' ? 'rgba(233,222,160,.6)' : 'rgba(247,242,205,.75)';
        roundRect(ctx, x - w / 2, y - h / 2, w, h, 18 * cell);
        ctx.fill();
        ctx.stroke();
        // vacuole
        ctx.fillStyle = 'rgba(214,240,198,.55)';
        roundRect(ctx, x - w * 0.3, y - h * 0.22, w * 0.6, h * 0.44, 10 * cell);
        ctx.fill();
        // nucleus
        const nx = x + Math.sin(c * 1.7 + r) * w * 0.26;
        const ny = y + Math.cos(c + r * 1.3) * h * 0.18;
        ctx.fillStyle = '#6b8f3c';
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(4.5, 9 * cell), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#46611f';
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(1.8, 3.5 * cell), 0, Math.PI * 2);
        ctx.fill();
        if (kind === 'stem') {
          ctx.strokeStyle = '#a3907a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - w * 0.3, y + h * 0.1);
          ctx.lineTo(x + w * 0.3, y + h * 0.1);
          ctx.stroke();
        }
      }
    }
  } else if (kind === 'cheek') {
    for (let i = 0; i < 46; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 12543.1234) % 1;
      const px = W / 2 + (Math.abs(x) - 0.5) * W * 0.86;
      const py = H / 2 + (Math.abs(y) - 0.5) * H * 0.86;
      const r = (34 + Math.abs(Math.sin(i * 3.7)) * 26) * cell;
      ctx.fillStyle = 'rgba(255,238,214,.85)';
      ctx.strokeStyle = '#c9a46a';
      ctx.lineWidth = Math.max(1.6, 2.6 * cell);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8f6a3f';
      ctx.beginPath();
      ctx.arc(px + r * 0.15 * Math.sin(i), py - r * 0.1, Math.max(3.5, 7 * cell), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,247,230,.6)';
      ctx.beginPath();
      ctx.arc(px - r * 0.1, py + r * 0.1, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // pond water: Paramecium/Amoeba silhouettes drifting slowly
    for (let i = 0; i < 8; i++) {
      const px = W / 2 + Math.sin(t * 0.4 + i * 2.1) * W * 0.22;
      const py = H / 2 + Math.cos(t * 0.3 + i * 1.7) * H * 0.2;
      const r = (46 + i * 5) * cell;
      ctx.fillStyle = 'rgba(180,232,196,.55)';
      ctx.strokeStyle = '#4d8a63';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.42, i, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3a6b4b';
      ctx.beginPath();
      ctx.arc(px + r * 0.2, py, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
