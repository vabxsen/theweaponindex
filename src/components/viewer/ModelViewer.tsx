"use client";

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls, ContactShadows, Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneWithSkeleton } from "three/addons/utils/SkeletonUtils.js";
import { Box, Expand, Minimize, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import type { ModelPresets } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "motion/react";

export interface ViewerModel {
  url: string;
  title: string;
  presets: ModelPresets;
}

type PresetName = "front" | "side" | "top" | "three-quarter";
const PRESETS: { id: PresetName; label: string; key: string; azimuth: number; polar: number }[] = [
  { id: "three-quarter", label: "¾", key: "1", azimuth: Math.PI / 4, polar: Math.PI / 2.6 },
  { id: "side", label: "Side", key: "2", azimuth: 0, polar: Math.PI / 2 },
  { id: "front", label: "Front", key: "3", azimuth: Math.PI / 2, polar: Math.PI / 2 },
  { id: "top", label: "Top", key: "4", azimuth: 0, polar: 0.0001 },
];

/* ── Scene pieces ───────────────────────────────────────────── */

/** World-space bounds; rigged meshes are re-measured in their current pose instead of a cached box. */
function measure(obj: THREE.Object3D) {
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    const s = o as THREE.SkinnedMesh;
    if (s.isSkinnedMesh) s.computeBoundingBox();
  });
  return new THREE.Box3().setFromObject(obj);
}

function Model({ url, presets, onFit }: { url: string; presets: ModelPresets; onFit: (box: THREE.Box3) => void }) {
  // Draco decoder is self-hosted in /public/draco (copied by postinstall); meshopt decoder ships with three-stdlib.
  const gltf = useGLTF(url, "/draco/", true);
  const scene = useMemo(() => {
    // SkeletonUtils.clone keeps rigged meshes bound to their own copied bones; a plain
    // clone() would leave them on the original skeleton, outside the scaled group.
    const root = cloneWithSkeleton(gltf.scene);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) m.frustumCulled = false;
      }
    });
    return root;
  }, [gltf.scene]);

  // Normalise: apply orientation preset, centre on origin, scale longest side to 2 units.
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.rotation.set(...(presets.rotation ?? [0, 0, 0]));
    g.position.set(0, 0, 0);
    g.scale.setScalar(1);
    const size = measure(g).getSize(new THREE.Vector3());
    const s = 2 / Math.max(size.x, size.y, size.z, 1e-6);
    g.scale.setScalar(s);
    const box2 = measure(g);
    const c = box2.getCenter(new THREE.Vector3());
    g.position.set(-c.x, -box2.min.y, -c.z);
    onFit(measure(g));
  }, [scene, presets.rotation, onFit]);

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

function AutoRotate({ controls, enabled }: { controls: React.RefObject<CameraControls | null>; enabled: boolean }) {
  const interacting = useRef(false);
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const start = () => (interacting.current = true);
    const end = () => (interacting.current = false);
    c.addEventListener("controlstart", start);
    c.addEventListener("controlend", end);
    return () => {
      c.removeEventListener("controlstart", start);
      c.removeEventListener("controlend", end);
    };
  }, [controls]);
  useFrame((_, delta) => {
    if (enabled && !interacting.current) void controls.current?.rotate(delta * 0.35, 0, false);
  });
  return null;
}

function Studio() {
  // A neutral photo studio built entirely from Lightformers — no external HDR files are
  // fetched. Weapon models are mostly metal, so they need bright surroundings to reflect.
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#2a2d31"]} />
      <Lightformer form="rect" intensity={5} position={[0, 5, -2]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={3.2} position={[-5, 1, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} color="#f2f4ee" />
      <Lightformer form="rect" intensity={2.6} position={[5, 1, 1]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} color="#eef2f6" />
      <Lightformer form="rect" intensity={2} position={[0, 1, 6]} scale={[8, 3, 1]} color="#ffffff" />
      <Lightformer form="rect" intensity={1.2} position={[0, -3, 0]} scale={[10, 10, 1]} rotation-x={-Math.PI / 2} color="#d8dadd" />
    </Environment>
  );
}

/** Loading overlay drawn over the canvas (outside it), so nothing in the 3D tree has to unmount DOM. */
function LoadingOverlay() {
  const { progress } = useProgress();
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-live="polite">
      <div className="flex w-56 flex-col items-center gap-3">
        <div className="relative size-12">
          <div className="absolute inset-0 rounded-full border border-white/10" />
          <div className="absolute inset-0 animate-spin rounded-full border-t border-signal" />
        </div>
        <div className="h-px w-full overflow-hidden bg-white/10">
          <div className="h-full bg-signal transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-sm text-ash">Loading model · {Math.round(progress)}%</span>
      </div>
    </div>
  );
}

function SceneReady({ onReady }: { onReady: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.domElement.setAttribute("aria-hidden", "true");
    onReady();
  }, [gl, onReady]);
  return null;
}

/* ── Error boundary ─────────────────────────────────────────── */

class ViewerBoundary extends Component<{ onError: (e: Error) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/* ── Viewer ─────────────────────────────────────────────────── */

export default function ModelViewer({ model, name, onError }: { model: ViewerModel; name: string; onError: (e: Error) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const controls = useRef<CameraControls | null>(null);
  const box = useRef<THREE.Box3 | null>(null);
  // Auto-rotate starts off when the visitor prefers reduced motion (tracked live); an explicit toggle wins.
  const reduceMotion = useReducedMotion();
  const [autoChoice, setAutoChoice] = useState<boolean | null>(null);
  const auto = autoChoice ?? !reduceMotion;
  const setAuto = (fn: (a: boolean) => boolean) => setAutoChoice(fn(auto));
  const [full, setFull] = useState(false);
  const [preset, setPreset] = useState<PresetName>("three-quarter");
  const [placed, setPlaced] = useState(false);

  const goTo = useCallback(
    (id: PresetName, smooth = true) => {
      const c = controls.current;
      const p = PRESETS.find((x) => x.id === id)!;
      if (!c) return;
      setPreset(id);
      const az = id === "three-quarter" && model.presets.azimuth !== undefined ? model.presets.azimuth : p.azimuth;
      const po = id === "three-quarter" && model.presets.polar !== undefined ? model.presets.polar : p.polar;
      void c.rotateTo(az, po, smooth);
      if (box.current) void c.fitToBox(box.current, smooth, { paddingTop: 0.3, paddingBottom: 0.3, paddingLeft: 0.3, paddingRight: 0.3 });
    },
    [model.presets],
  );

  const onFit = useCallback(
    (b: THREE.Box3) => {
      box.current = b;
      setPlaced(true);
      const c = controls.current;
      if (c) {
        c.setOrbitPoint(0, b.getCenter(new THREE.Vector3()).y, 0);
        goTo("three-quarter", false);
      }
    },
    [goTo],
  );

  const reset = useCallback(() => {
    void controls.current?.setTarget(0, box.current ? box.current.getCenter(new THREE.Vector3()).y : 0, 0, true);
    goTo("three-quarter");
  }, [goTo]);

  const zoom = (dir: 1 | -1) => void controls.current?.dolly(dir * 0.35, true);

  const toggleFull = useCallback(() => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === "r") reset();
    else if (k === "f") toggleFull();
    else if (k === " " || k === "a") {
      e.preventDefault();
      setAuto((a) => !a);
    } else if (k === "+" || k === "=") zoom(1);
    else if (k === "-") zoom(-1);
    else {
      const p = PRESETS.find((x) => x.key === k);
      if (p) goTo(p.id);
      else return;
    }
  };

  return (
    <div
      ref={wrap}
      tabIndex={0}
      onKeyDown={onKey}
      role="application"
      aria-roledescription="3D model viewer"
      aria-label={`${name}: interactive 3D model. Drag to rotate, scroll or pinch to zoom, right-drag or two-finger drag to pan. Keys: R reset, F fullscreen, A auto-rotate, 1 to 4 view presets, plus and minus zoom.`}
      className={cn("group/viewer relative h-full w-full touch-none bg-void outline-none focus-visible:ring-2 focus-visible:ring-signal/60", full && "bg-void")}
    >
      <ViewerBoundary onError={onError}>
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ position: [3, 1.6, 3], fov: 32, near: 0.01, far: 100 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15, outputColorSpace: THREE.SRGBColorSpace }}
        >
          <SceneReady onReady={() => {}} />
          <Studio />
          <hemisphereLight args={["#ffffff", "#3a3d42", 0.9]} />
          <directionalLight position={[3, 6, 4]} intensity={2} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 3, -3]} intensity={0.8} />
          <Suspense fallback={null}>
            <Model url={model.url} presets={model.presets} onFit={onFit} />
            <ContactShadows position={[0, -0.001, 0]} opacity={0.55} scale={6} blur={2.6} far={2} color="#000000" />
          </Suspense>
          <CameraControls ref={controls} makeDefault minDistance={0.6} maxDistance={12} dollyToCursor smoothTime={0.35} />
          <AutoRotate controls={controls} enabled={auto} />
        </Canvas>
      </ViewerBoundary>
      {!placed && <LoadingOverlay />}

      {/* Controls */}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2" role="toolbar" aria-label="Viewer controls">
        <div className="flex gap-0.5 rounded-full bg-black p-1 ring-1 ring-white/20" role="group" aria-label="View presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => goTo(p.id)}
              aria-pressed={preset === p.id}
              title={`${p.label} view (${p.key})`}
              className={cn("min-h-11 rounded-full px-3.5 text-xs font-medium transition-colors sm:min-h-8", preset === p.id ? "bg-signal text-black" : "text-ash hover:text-white")}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex gap-0.5 rounded-full bg-black p-1 ring-1 ring-white/20">
          <ToolButton label="Zoom out (−)" onClick={() => zoom(-1)}>
            <Minus className="size-4" />
          </ToolButton>
          <ToolButton label="Zoom in (+)" onClick={() => zoom(1)}>
            <Plus className="size-4" />
          </ToolButton>
          <ToolButton label={auto ? "Pause auto-rotate (A)" : "Auto-rotate (A)"} onClick={() => setAuto((a) => !a)} pressed={auto}>
            {auto ? <Pause className="size-4" /> : <Play className="size-4" />}
          </ToolButton>
          <ToolButton label="Reset view (R)" onClick={reset}>
            <RotateCcw className="size-4" />
          </ToolButton>
          <ToolButton label={full ? "Exit fullscreen (F)" : "Fullscreen (F)"} onClick={toggleFull}>
            {full ? <Minimize className="size-4" /> : <Expand className="size-4" />}
          </ToolButton>
        </div>
      </div>
      <div className="pointer-events-none absolute left-3 top-3 flex h-8 items-center gap-2 rounded-full bg-signal px-3 text-xs font-bold text-black">
        <Box className="size-3" aria-hidden /> Licensed 3D model
      </div>
    </div>
  );
}

function ToolButton({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn("grid size-11 place-items-center rounded-full transition-colors sm:size-8", pressed ? "bg-white text-black" : "text-ash hover:bg-white/10 hover:text-white")}
    >
      {children}
    </button>
  );
}
