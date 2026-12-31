import * as THREE from 'three';
import { useMemo } from 'react';

export const glassMaterial = (opacity = 0.22, color = '#cfeaf5') => (
  <meshPhysicalMaterial
    color={color}
    transparent
    opacity={opacity}
    roughness={0.05}
    metalness={0}
    clearcoat={1}
    clearcoatRoughness={0.08}
    envMapIntensity={1.4}
    side={THREE.DoubleSide}
    depthWrite={false}
  />
);

/** Canvas texture helper for instrument dials / digital readouts */
export function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 128) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, w, h]);
}

export function DialFace({ label, reading, unit }: { label: string; reading: number; unit: string }) {
  const tex = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#f4f7ec';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#22313d';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#22313d';
      ctx.font = 'bold 20px "Noto Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, w / 2, 30);
      ctx.font = 'bold 44px ui-monospace, monospace';
      ctx.fillStyle = '#0b3d34';
      ctx.fillText(reading.toFixed ? reading.toFixed(2) : String(reading), w / 2, h / 2 + 14);
      ctx.font = 'bold 20px "Noto Sans", sans-serif';
      ctx.fillStyle = '#41525f';
      ctx.fillText(unit, w / 2, h - 18);
      // decorative scale arc
      ctx.strokeStyle = '#93a5b1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w / 2, h - 8, w * 0.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    },
    256,
    128,
  );
  return tex;
}

export function AnalogNeedleDial({ label, unit, reading, max }: { label: string; unit: string; reading: number; max: number }) {
  const tex = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#eef3e6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f2d38';
      ctx.lineWidth = 5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#1f2d38';
      ctx.font = 'bold 18px "Noto Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, w / 2, 24);
      // arc
      const cx = w / 2;
      const cy = h - 20;
      const r = h * 0.72;
      ctx.strokeStyle = '#59697a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      // ticks
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 1.08 + (Math.PI * 0.84 * i) / 10;
        const x1 = cx + Math.cos(a) * (r - 10);
        const y1 = cy + Math.sin(a) * (r - 10);
        const x2 = cx + Math.cos(a) * r;
        const y2 = cy + Math.sin(a) * r;
        ctx.strokeStyle = i % 5 === 0 ? '#1f2d38' : '#8a99a8';
        ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.fillStyle = '#7c8a97';
      ctx.font = '14px "Noto Sans", sans-serif';
      ctx.fillText(`0`, cx + Math.cos(Math.PI * 1.08) * (r - 24), cy + Math.sin(Math.PI * 1.08) * (r - 24) + 4);
      ctx.fillText(`${max} ${unit}`, cx + Math.cos(Math.PI * 1.92) * (r - 30), cy + Math.sin(Math.PI * 1.92) * (r - 30) + 4);
      // needle
      const frac = Math.max(0, Math.min(1, reading / max));
      const an = Math.PI * 1.08 + Math.PI * 0.84 * frac;
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(an) * (r - 8), cy + Math.sin(an) * (r - 8));
      ctx.stroke();
      ctx.fillStyle = '#1f2d38';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    },
    256,
    160,
  );
  return tex;
}
