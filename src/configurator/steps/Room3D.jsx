/* eslint-disable react/no-unknown-property */
import { Suspense, useLayoutEffect, useMemo } from 'react';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fb) => {
  const n = Number(v);
  return n > 0 ? n : fb;
};
const T = 0.5; // wall thickness (ft)

function Box({ pos, size, color, map, roughness = 0.9 }) {
  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} map={map} roughness={roughness} />
    </mesh>
  );
}

function GraphicWall({ pos, size, color, src }) {
  const map = useLoader(THREE.TextureLoader, src);
  const [w, h] = size;
  useLayoutEffect(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const ia = map.image.width / map.image.height;
    const fa = w / h;
    if (ia > fa) {
      map.repeat.set(fa / ia, 1);
      map.offset.set((1 - fa / ia) / 2, 0);
    } else {
      map.repeat.set(1, ia / fa);
      map.offset.set(0, (1 - ia / fa) / 2);
    }
    map.needsUpdate = true;
  }, [map, w, h]);

  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <meshStandardMaterial attach="material-0" color={color} roughness={0.9} />
      <meshStandardMaterial attach="material-1" color={color} roughness={0.9} />
      <meshStandardMaterial attach="material-2" color={color} roughness={0.9} />
      <meshStandardMaterial attach="material-3" color={color} roughness={0.9} />
      <meshStandardMaterial attach="material-4" color={color} map={map} roughness={0.9} />
      <meshStandardMaterial attach="material-5" color={color} roughness={0.9} />
    </mesh>
  );
}

function useFloorTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#ecedec';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(0,0,0,0.09)';
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/* ---------- Outer wall + door + windows ---------- */
function OuterScene({ L, W, H, wall, door, graphicSrc, items }) {
  const slot = L / Math.max(items.length, 1);
  const zFront = W / 2 + T / 2;
  const frameCol = new THREE.Color(door).lerp(new THREE.Color('#ffffff'), 0.3);

  return (
    <>
      <Box pos={[-(L / 2 - T / 2), H / 2, 0]} size={[T, H, W]} color="#eceef2" />
      <Box pos={[L / 2 - T / 2, H / 2, 0]} size={[T, H, W]} color="#eceef2" />

      {graphicSrc ? (
        <GraphicWall pos={[0, H / 2, W / 2]} size={[L, H, T]} color={wall} src={graphicSrc} />
      ) : (
        <Box pos={[0, H / 2, W / 2]} size={[L, H, T]} color={wall} />
      )}

      {items.map((it, i) => {
        const x = -L / 2 + slot * (i + 0.5);
        const w = clamp(it.w, 0.5, Math.min(slot * 0.7, L * 0.5));
        if (it.type === 'door') {
          const h = clamp(it.h, 1, H * 0.88); 
          const lw = (w - 0.1) * 0.66;
          const rw = (w - 0.1) * 0.34;
          return (
            <group key={i}>
              <Box pos={[x, h / 2, zFront + 0.06]} size={[w + 0.3, h + 0.15, 0.12]} color={frameCol} />
              <Box pos={[x - w / 2 + 0.05 + lw / 2, h / 2 - 0.03, zFront + 0.17]} size={[lw, h - 0.1, 0.1]} color={door} />
              <Box pos={[x + w / 2 - 0.05 - rw / 2, h / 2 - 0.03, zFront + 0.17]} size={[rw, h - 0.1, 0.1]} color={door} />
              <Box pos={[x - w / 2 + 0.05 + lw + 0.12, h * 0.48, zFront + 0.27]} size={[0.1, Math.min(0.55, h * 0.2), 0.1]} color="#222" />
            </group>
          );
        }
        const h = clamp(it.h, 0.8, H * 0.5);
        const y = clamp(H * 0.4 + h / 2, h / 2 + 0.2, H - h / 2 - 0.3);
        return (
          <group key={i}>
            <Box pos={[x, y, zFront + 0.07]} size={[w + 0.3, h + 0.3, 0.14]} color="#f1f1f1" />
            <Box pos={[x, y, zFront + 0.16]} size={[w, h, 0.06]} color="#cfe3f2" roughness={0.15} />
          </group>
        );
      })}
    </>
  );
}

/* ---------- Internal theme: floor + 3 panelled walls ---------- */
function InternalScene({ L, W, H, wall, panel }) {
  const tex = useFloorTexture();
  tex.repeat.set(Math.max(L / 4, 1), Math.max(W / 4, 1));

  const gb = L * 0.04;
  const pwb = (L - 4 * gb) / 3;
  const gs = W * 0.04;
  const pws = (W - 5 * gs) / 4;
  const ph = H * 0.72;

  return (
    <>
      <Box pos={[0, -0.15, 0]} size={[L + 2 * T, 0.3, W + T]} color="#ffffff" map={tex} />

      <Box pos={[0, H / 2, -W / 2 - T / 2]} size={[L + 2 * T, H, T]} color={wall} />
      <Box pos={[-L / 2 - T / 2, H / 2, 0]} size={[T, H, W]} color={wall} />
      <Box pos={[L / 2 + T / 2, H / 2, 0]} size={[T, H, W]} color={wall} />

      {[0, 1, 2].map((i) => (
        <Box key={`b${i}`} pos={[-L / 2 + gb + pwb / 2 + i * (pwb + gb), H / 2, -W / 2 + 0.1]} size={[pwb, ph, 0.2]} color={panel} />
      ))}
      {[0, 1, 2, 3].map((i) => {
        const z = -W / 2 + gs + pws / 2 + i * (pws + gs);
        return (
          <group key={`s${i}`}>
            <Box pos={[-L / 2 + 0.1, H / 2, z]} size={[0.2, ph, pws]} color={panel} />
            <Box pos={[L / 2 - 0.1, H / 2, z]} size={[0.2, ph, pws]} color={panel} />
          </group>
        );
      })}
    </>
  );
}

function Rig({ pos, target }) {
  const { camera } = useThree();
  const key = pos.join() + target.join();
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, key]);
  return (
    <OrbitControls
      makeDefault
      target={target}
      enableZoom={false}
      enablePan={false}
      minPolarAngle={0.9}
      maxPolarAngle={1.55}
      minAzimuthAngle={-0.7}
      maxAzimuthAngle={0.7}
    />
  );
}

export default function Room3D({
  mode = 'outer', // 'outer' | 'internal'
  length, width, height,
  wall = '#d9dbd8',
  panel = '#d9dbd8',
  door = '#d3d3d3',
  graphicSrc = null,
  doors = [],
  windows = [],
}) {
  const L = clamp(num(length, 30), 3, 500);
  const W = clamp(num(width, 22), 3, 500);
  const H = clamp(num(height, 10), 3, 100);

  const items = [
    ...doors.map((d) => ({ type: 'door', w: num(d.width, 3), h: num(d.height, 8) })),
    ...windows.map((d) => ({ type: 'window', w: num(d.width, 4), h: num(d.height, 4) })),
  ];

  const d = (Math.max(1.25 * L, 2.2 * H) + W * 0.5) * 1.1;
  const pos = mode === 'outer' ? [0, H * 1.5 + W * 0.3, W / 2 + d] : [0, H * 0.6, W / 2 + d];
  const target = [0, H * 0.4, 0];

  return (
    <div style={{ width: '100%', aspectRatio: '560 / 360', cursor: 'grab' }}>
      <Canvas flat dpr={[1, 2]} camera={{ fov: 30, near: 0.1, far: 2000 }}>
        <Rig pos={pos} target={target} />
        <ambientLight intensity={0.95} />
        <hemisphereLight args={['#ffffff', '#e5e7ea', 0.6]} />
        <directionalLight position={[L * 0.4, H * 3, W + L]} intensity={1.3} />
        <directionalLight position={[-L, H * 2, W]} intensity={0.4} />
        <Suspense fallback={null}>
          {mode === 'outer' ? (
            <OuterScene L={L} W={W} H={H} wall={wall} door={door} graphicSrc={graphicSrc} items={items} />
          ) : (
            <InternalScene L={L} W={W} H={H} wall={wall} panel={panel} />
          )}
        </Suspense>
        <ContactShadows position={[0, 0.02, 0]} scale={[L * 2.2, W * 2.2]} far={Math.max(H, 4)} blur={2.5} opacity={0.3} />
      </Canvas>
    </div>
  );
}