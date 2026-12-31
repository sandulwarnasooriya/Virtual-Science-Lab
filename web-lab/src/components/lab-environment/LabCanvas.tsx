import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor, Preload } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Suspense, useMemo, useState } from 'react';
import * as THREE from 'three';
import { LabRoom } from './LabRoom';
import { CameraRig } from './CameraRig';
import { DomainScene } from '../apparatus/scenes';
import type { Experiment } from '../../lib/types';

export function LabCanvas({ exp }: { exp: Experiment }) {
  const [declined, setDeclined] = useState(false);
  const qa = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('qa') === '1';
    } catch {
      return false;
    }
  }, []);
  const degraded = declined || qa;
  return (
    <div className="absolute inset-0" data-testid="lab-canvas">
      <Canvas
        shadows={!qa}
        dpr={degraded ? [1, 1] : [1, 1.75]}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: [0, 2.35, 4.6], fov: 42, near: 0.05, far: 60 }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.06;
          scene.background = new THREE.Color('#0a1420');
          scene.fog = new THREE.Fog('#0a1420', 9, 22);
        }}
      >
        {!qa && <PerformanceMonitor onDecline={() => setDeclined(true)} />}
        <Suspense fallback={null}>
          <LabRoom cheap={qa} />
          <DomainScene exp={exp} />
          <CameraRig />
          {!qa && !declined && (
            <EffectComposer multisampling={0}>
              <Bloom intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.3} mipmapBlur />
              <Vignette eskil={false} offset={0.22} darkness={0.62} />
            </EffectComposer>
          )}
          <Preload all />
        </Suspense>
        <AdaptiveDpr pixelated />
      </Canvas>
    </div>
  );
}
