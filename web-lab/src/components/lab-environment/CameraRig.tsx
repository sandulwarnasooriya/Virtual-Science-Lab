import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLab } from '../../store/labStore';

const VIEWS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  bench: { pos: [0, 2.75, 5.35], target: [0, 1.2, 0] },
  closeup: { pos: [1.3, 1.8, 2.5], target: [0.1, 1.2, 0.05] },
  top: { pos: [0, 4.4, 0.9], target: [0, 1.1, 0] },
  side: { pos: [3.5, 1.65, 0.4], target: [0, 1.18, 0] },
};

export function CameraRig() {
  const view = useLab((s) => s.cameraView);
  const activeId = useLab((s) => s.activeId);
  const controls = useRef<any>(null);
  const camera = useThree((s) => s.camera);
  const target = useRef(new THREE.Vector3(0, 1.18, 0));
  const animating = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(0, 2.75, 5.35));
  const desiredTarget = useRef(new THREE.Vector3(0, 1.18, 0));
  const lastKey = useRef('');

  useEffect(() => {
    const v = VIEWS[view] ?? VIEWS.bench;
    desiredPos.current.set(...v.pos);
    desiredTarget.current.set(...v.target);
    animating.current = true;
  }, [view, activeId]);

  useFrame((_, dt) => {
    if (!animating.current) return;
    const k = Math.min(1, dt * 4.2);
    camera.position.lerp(desiredPos.current, k);
    target.current.lerp(desiredTarget.current, k);
    if (controls.current) {
      controls.current.target.copy(target.current);
      controls.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.02) {
      camera.position.copy(desiredPos.current);
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.09}
      minDistance={1.1}
      maxDistance={9}
      maxPolarAngle={Math.PI * 0.495}
      minPolarAngle={0.15}
      zoomSpeed={0.75}
      target={[0, 1.18, 0]}
    />
  );
}
