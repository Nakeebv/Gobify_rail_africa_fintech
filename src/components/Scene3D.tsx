"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/* Palette mirrors the CSS tokens. WebGL cannot read CSS variables, so values are converted once from the same oklch numbers. */
const C = {
  accent: new THREE.Color("#f4682c"),
  accentDeep: new THREE.Color("#c8461a"),
  forest: new THREE.Color("#0f3325"),
  forest3: new THREE.Color("#25583f"),
  brass: new THREE.Color("#d9b24a"),
  brassDark: new THREE.Color("#a07f26"),
  paper: new THREE.Color("#f4f0e6"),
  usdt: new THREE.Color("#2fa68c"),
  ink: new THREE.Color("#112219"),
};

function faceTexture(glyph: string, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = fg;
  g.globalAlpha = 0.45;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(256, 256, 214, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(256, 256, 196, 0, Math.PI * 2);
  g.stroke();
  g.globalAlpha = 1;
  g.fillStyle = fg;
  g.font = "700 300px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(glyph, 256, 276);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Coin({ glyph, bg, fg, position, rotation = [0, 0, 0], radius = 0.72, phase = 0, still }: { glyph: string; bg: string; fg: string; position: [number, number, number]; rotation?: [number, number, number]; radius?: number; phase?: number; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const tex = useMemo(() => faceTexture(glyph, bg, fg), [glyph, bg, fg]);
  useEffect(() => () => tex.dispose(), [tex]);
  const h = 0.14;
  useFrame(({ clock }) => {
    if (still || !ref.current) return;
    const t = clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t * 0.9) * 0.08;
    ref.current.rotation.y = rotation[1] + Math.sin(t * 0.6) * 0.35;
  });
  return (
    <group ref={ref} position={position} rotation={rotation}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, h, 72]} />
        <meshStandardMaterial color={C.brass} metalness={1} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, h / 2 + 0.002]}>
        <circleGeometry args={[radius * 0.97, 72]} />
        <meshStandardMaterial map={tex} metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -h / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[radius * 0.97, 72]} />
        <meshStandardMaterial map={tex} metalness={0.55} roughness={0.35} />
      </mesh>
    </group>
  );
}

/**
 * Hero object: a dark globe with one accent orbit and three asset coins.
 *
 * Replaces the plug-on-a-cable, which carried the previous brand's "plug in"
 * metaphor. The composition stays calm: one body, one accent ring, three
 * coins turning at different radii so the grouping never reads as a logo lockup.
 */
function GlobeRig({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const orbits = useRef<THREE.Group>(null);

  useFrame(({ pointer, clock }) => {
    if (still) return;
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pointer.x * 0.3, 0.05);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -pointer.y * 0.15, 0.05);
    }
    if (orbits.current) orbits.current.rotation.y = clock.elapsedTime * 0.22;
  });

  const coins: { glyph: string; bg: string; fg: string; angle: number; radius: number; y: number; size: number }[] = [
    { glyph: "₦", bg: "#1c4a35", fg: "#f1ecdc", angle: 0.2, radius: 1.78, y: 0.2, size: 0.4 },
    { glyph: "$", bg: "#f1ecdc", fg: "#1c4a35", angle: Math.PI * 0.74, radius: 1.95, y: -0.34, size: 0.36 },
    { glyph: "₮", bg: "#2fa68c", fg: "#f1ecdc", angle: Math.PI * 1.36, radius: 1.85, y: 0.5, size: 0.32 },
  ];

  return (
    <group ref={group} scale={0.82}>
      {/* Body */}
      <mesh>
        <sphereGeometry args={[0.92, 64, 64]} />
        {/* Brighter than the page forest so the body reads as a glass globe, not a black ball. */}
        <meshStandardMaterial color={C.forest3} metalness={0.22} roughness={0.38} />
      </mesh>

      {/* One accent orbit, tilted so it never reads as a flat halo */}
      <mesh rotation={[Math.PI / 2.35, 0.22, 0]}>
        <torusGeometry args={[1.4, 0.026, 12, 160]} />
        <meshStandardMaterial color={C.accent} metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Asset coins riding the orbit */}
      <group ref={orbits}>
        {coins.map((c) => (
          <group key={c.glyph} position={[Math.cos(c.angle) * c.radius, c.y, Math.sin(c.angle) * c.radius]}>
            <Coin
              glyph={c.glyph}
              bg={c.bg}
              fg={c.fg}
              position={[0, 0, 0]}
              radius={c.size}
              phase={c.angle}
              still={still}
            />
          </group>
        ))}
      </group>
    </group>
  );
}

function CoinStack({ still }: { still: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (still || !g.current) return;
    g.current.rotation.y = clock.elapsedTime * 0.35;
    g.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.08;
  });
  return (
    <group ref={g} rotation={[0.35, 0, 0.12]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[0, -0.55 + i * 0.26, 0]} rotation={[0, i * 0.35, 0]}>
          <mesh>
            <cylinderGeometry args={[0.9, 0.9, 0.2, 64]} />
            <meshStandardMaterial color={i % 2 ? C.brass : C.brassDark} metalness={1} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <group position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <circleGeometry args={[0.8, 64]} />
          <meshStandardMaterial color={C.accent} metalness={0.4} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

export default function Scene3D({ variant = "hero" }: { variant?: "hero" | "coins" }) {
  const reduced = useReducedMotion();
  const still = !!reduced;
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={still ? "demand" : "always"}
      camera={{ position: variant === "hero" ? [0, 0.25, 8.3] : [0, 0.6, 5], fov: variant === "hero" ? 34 : 36 }}
      gl={{ antialias: true, alpha: true }}
      style={{ width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[8, 3, 1]} color="#fff4e6" />
        <Lightformer form="rect" intensity={2} position={[-5, 1, 2]} scale={[2, 6, 1]} color="#ffd9bd" />
        <Lightformer form="rect" intensity={1.5} position={[5, -1, 3]} scale={[2, 5, 1]} color="#d6f2e4" />
        <Lightformer form="ring" intensity={2} position={[0, 0, -4]} scale={5} color="#ffffff" />
      </Environment>
      {variant === "hero" ? <GlobeRig still={still} /> : <CoinStack still={still} />}
      <ContactShadows position={[0, -1.35, 0]} opacity={0.35} scale={9} blur={2.6} far={3} color="#10261b" />
    </Canvas>
  );
}
