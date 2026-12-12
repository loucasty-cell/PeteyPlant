import { Component, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { FACE_POSES, IDLE_EXPRESSIONS, type CompanionExpression } from '../../lib/three/companionExpression';
import { mountAuthoredFace } from '../../lib/three/authoredFace';
import { COMPANION_MOTION } from '../../lib/three/companionGesture';
import { CompanionPlay } from './CompanionPlay';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PalCharacterModel, type PalMood } from './PalCharacter';
import type { WeatherAtmosphereTheme } from '../../lib/weatherService';
import {
  resolveSpeciesAsset,
  type CompanionAnimationId,
  type SpeciesAssetManifestEntry,
} from '../../lib/three/speciesAssetRegistry';
import { loadSpeciesGltf, type LoadedGltfAsset } from '../../lib/three/assetLoader';
import { BotanicalThumbnail } from '../../lib/three/BotanicalThumbnails';
import type { PosturePreset } from '../../lib/care/conditionRegistry';
import { useSceneVisibility } from './useSceneVisibility';

type StageReaction = 'pet' | 'water' | 'observation';

const _dummy = new THREE.Object3D();
const _targetFogColor = new THREE.Color();

// Detect software WebGL once (adjusts pixel ratio & shadows without removing scene fidelity)
const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

class StageErrorGuard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function StageContextMonitor({ onContextLost }: { onContextLost: (lost: boolean) => void }) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onContextLost(true);
    };
    const restored = () => {
      onContextLost(false);
      invalidate();
    };
    onContextLost(gl.getContext().isContextLost());
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [gl, invalidate, onContextLost]);
  return null;
}

function SceneAtmosphereRig({ theme, enableFog, contextLost }: {
  theme: WeatherAtmosphereTheme;
  enableFog: boolean;
  contextLost: boolean;
}) {
  const { gl, scene } = useThree();

  useEffect(() => {
    if (contextLost) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    scene.environment = envTarget.texture;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene, contextLost]);

  useEffect(() => {
    if (!enableFog) {
      scene.fog = null;
      return;
    }
    _targetFogColor.set(theme.fogColor);
    scene.fog = new THREE.FogExp2(_targetFogColor.getHex(), theme.fogDensity);
    return () => {
      scene.fog = null;
    };
  }, [scene, theme.fogColor, theme.fogDensity, enableFog]);

  return null;
}

function AuthoredCompanion({
  asset, entry, clips, mood, animationState, posturePreset, playCount, reactionKind, reduced, castShadow, onPet, inRoom, resting, expressionEnabled, face,
}: {
  asset: LoadedGltfAsset;
  entry: SpeciesAssetManifestEntry;
  clips: NonNullable<SpeciesAssetManifestEntry['authoredClips']>;
  mood: PalMood;
  animationState: CompanionAnimationId;
  posturePreset?: PosturePreset;
  playCount: number;
  reactionKind: StageReaction;
  reduced: boolean;
  castShadow: boolean;
  onPet?: () => void;
  inRoom: boolean;
  resting: boolean;
  expressionEnabled: boolean;
  face: CompanionExpression;
}) {
  const { gl, invalidate } = useThree();
  const faceRig = useRef<ReturnType<typeof mountAuthoredFace> | null>(null);
  useEffect(() => {
    if (!expressionEnabled) return;
    const rig = mountAuthoredFace(asset.scene);
    faceRig.current = rig;
    return () => { faceRig.current = null; rig.dispose(); };
  }, [asset.scene, expressionEnabled]);

  useEffect(() => {
    if (reduced) faceRig.current?.pose(FACE_POSES[face], 1);
    invalidate();
  }, [face, invalidate, reduced]);

  const body = useRef<THREE.Group>(null);
  const movement = COMPANION_MOTION[entry.proceduralVariantIndex] ?? COMPANION_MOTION[0];
  const mixer = useMemo(() => new THREE.AnimationMixer(asset.scene), [asset.scene]);
  const animations = useMemo(() => new Map(asset.animations.map(clip => [clip.name, clip])), [asset.animations]);
  const accents = useMemo(() => {
    const leaves: { node: THREE.Object3D; base: THREE.Quaternion }[] = [];
    const eyes: { node: THREE.Object3D; base: THREE.Vector3 }[] = [];
    if (inRoom) asset.scene.traverse((node) => {
      if (/hinge$/i.test(node.name)) leaves.push({ node, base: node.quaternion.clone() });
      if (/^(Iris|Pupil|Catchlight)/i.test(node.name)) eyes.push({ node, base: node.position.clone() });
    });
    return { leaves, eyes };
  }, [asset.scene, inRoom]);
  const twist = useMemo(() => new THREE.Quaternion(), []);
  const hingeAxis = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const gaze = useRef(new THREE.Vector2());
  const idleSeconds = useRef(0);
  const wiltTargets = useMemo(() => {
    const targets: { weights: number[]; index: number }[] = [];
    asset.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !object.morphTargetInfluences) return;
      const index = object.morphTargetDictionary?.wilt_droop;
      if (index !== undefined) targets.push({ weights: object.morphTargetInfluences, index });
    });
    return targets;
  }, [asset.scene]);
  // The care presentation already distinguishes droop from urgency and wet-mix holds.
  const wilt = posturePreset === 'thirsty_droop' ? 1 : 0;
  const lastPlayCount = useRef(playCount);
  const activeReaction = useRef<{ action: THREE.AnimationAction; after: THREE.AnimationAction } | null>(null);
  const current = useRef<THREE.AnimationAction | null>(null);
  const retiring = useRef<{ action: THREE.AnimationAction; until: number } | null>(null);
  const idleName = (mood === 'curious' || mood === 'concerned' || mood === 'relieved' ? clips.moods[mood] : undefined) ?? clips.idle;

  useEffect(() => {
    asset.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.castShadow = castShadow;
    });
    gl.domElement.dataset.stageModel = entry.assetId;
    invalidate();
    return () => { delete gl.domElement.dataset.stageModel; };
  }, [asset.scene, castShadow, entry.assetId, gl, invalidate]);

  useEffect(() => () => {
    current.current = null;
    retiring.current = null;
    activeReaction.current = null;
    mixer.stopAllAction();
    mixer.uncacheRoot(asset.scene);
  }, [asset.scene, mixer]);

  useEffect(() => {
    const idleClip = animations.get(idleName) ?? animations.get(clips.idle);
    if (!idleClip) return;
    const idleAction = mixer.clipAction(idleClip);
    if (idleClip.name === clips.idle) {
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.clampWhenFinished = false;
    } else {
      idleAction.setLoop(THREE.LoopOnce, 1);
      idleAction.clampWhenFinished = true;
    }
    const wasTriggered = lastPlayCount.current !== playCount;
    lastPlayCount.current = playCount;
    const reactionName = wasTriggered
      ? (reactionKind !== 'pet' ? clips.careAcknowledged : clips.greeting)
      : animationState === 'care_acknowledged' ? clips.careAcknowledged
        : animationState === 'greeting' || animationState === 'selected' ? clips.greeting : undefined;
    const reactionClip = !reduced && reactionName ? animations.get(reactionName) : undefined;
    const reaction = reactionClip ? mixer.clipAction(reactionClip) : undefined;
    if (reaction) {
      reaction.setLoop(THREE.LoopOnce, 1);
      reaction.clampWhenFinished = true;
    }
    const next = reaction ?? idleAction;
    const previous = current.current;
    if (retiring.current && retiring.current.action !== next) retiring.current.action.stop();
    retiring.current = null;
    next.reset().play();
    if (previous && previous !== next) {
      if (!reduced) {
        previous.crossFadeTo(next, 0.2, false);
        retiring.current = { action: previous, until: mixer.time + 0.2 };
      } else previous.stop();
    }
    current.current = next;
    activeReaction.current = reaction ? { action: reaction, after: idleAction } : null;
    if (reduced && idleClip.name !== clips.idle) next.time = idleClip.duration * 0.65;
    mixer.update(0);
    invalidate();
  }, [animations, animationState, clips, idleName, invalidate, mixer, playCount, reactionKind, reduced]);

  useEffect(() => {
    if (!reduced || wiltTargets.length === 0) return;
    for (const { weights, index } of wiltTargets) weights[index] = wilt;
    invalidate();
  }, [invalidate, reduced, wilt, wiltTargets]);

  useEffect(() => {
    if (!reduced) return;
    body.current?.position.set(0, 0, 0);
    body.current?.rotation.set(0, 0, 0);
    body.current?.scale.setScalar(1);
    for (const { node, base } of accents.leaves) node.quaternion.copy(base);
    for (const { node, base } of accents.eyes) node.position.copy(base);
    gaze.current.set(0, 0);
    invalidate();
  }, [accents, invalidate, reduced]);

  useFrame(({ pointer }, delta) => {
    if (reduced) return;
    const step = Math.min(delta, 0.08);
    mixer.update(step);
    faceRig.current?.pose(FACE_POSES[face], 1 - Math.exp(-step * 15));
    idleSeconds.current += step * movement.pace * (resting ? 0.58 : 1);
    const time = idleSeconds.current;
    if (body.current) {
      const root = body.current;
      root.rotation.x = 0.031 * Math.sin(time * 1.7) + 0.016 * Math.sin(time * 0.53);
      root.rotation.z = 0.032 * Math.sin(time * 1.2);
      root.rotation.y = 0.05 * Math.sin(time * 0.77);
    }
    if (retiring.current && mixer.time >= retiring.current.until) {
      retiring.current.action.stop();
      retiring.current = null;
    }
    const reaction = activeReaction.current;
    if (reaction && !reaction.action.isRunning()) {
      activeReaction.current = null;
      reaction.after.reset().play();
      current.current = reaction.after;
      reaction.action.crossFadeTo(reaction.after, 0.27, false);
      retiring.current = { action: reaction.action, until: mixer.time + 0.27 };
      mixer.update(0);
    }
    if (inRoom) {
      const greetingAge = activeReaction.current && reactionKind === 'pet' ? activeReaction.current.action.time : Infinity;
      accents.leaves.forEach(({ node, base }, index) => {
        const sway = Math.sin(time * (0.9 + index * 0.06) + index * 1.8) * 0.025
          + Math.sin(time * 0.39 + index) * 0.012;
        const age = Math.max(0, greetingAge - index * 0.025);
        const recoil = age < 0.75 ? 0.065 * Math.sin(age * 16) * Math.exp(-6 * age) : 0;
        node.quaternion.copy(base).multiply(twist.setFromAxisAngle(hingeAxis, sway + recoil));
      });
      gaze.current.x = THREE.MathUtils.damp(gaze.current.x, THREE.MathUtils.clamp(pointer.x, -1, 1), 4, step);
      gaze.current.y = THREE.MathUtils.damp(gaze.current.y, THREE.MathUtils.clamp(pointer.y, -1, 1), 4, step);
      for (const { node, base } of accents.eyes) {
        node.position.set(base.x + gaze.current.x * 0.016, base.y + gaze.current.y * 0.012, base.z);
      }
    }
    for (const { weights, index } of wiltTargets) {
      weights[index] = THREE.MathUtils.damp(weights[index], wilt, 6, step);
    }
  });

  return (
    <group ref={body}>
      <group position={entry.pivotOffset} scale={entry.scale} rotation={entry.rotation} onClick={(event) => {
        if (!onPet || event.delta > 5) return;
        event.stopPropagation();
        onPet();
      }}>
        <primitive object={asset.scene} />
      </group>
    </group>
  );
}

function SpeciesCompanionNode({
  entry, asset, mood, animationState, posturePreset, playCount, reactionKind, reduced, windKmh, castShadow, onPet, inRoom, resting, animateExpression, holdIdleExpression, greetingActive, waterApproved, suspended,
}: {
  entry: SpeciesAssetManifestEntry;
  asset: LoadedGltfAsset | null;
  mood: PalMood;
  animationState: CompanionAnimationId;
  posturePreset?: PosturePreset;
  playCount: number;
  reactionKind: StageReaction;
  reduced: boolean;
  windKmh: number;
  castShadow: boolean;
  onPet?: () => void;
  inRoom: boolean;
  resting: boolean;
  animateExpression: boolean;
  holdIdleExpression: boolean;
  greetingActive: boolean;
  waterApproved: boolean;
  suspended: boolean;
}) {
  const idleTime = useRef(0);
  const [idlePose, setIdlePose] = useState(0);
  const idleEnabled = animateExpression && !holdIdleExpression && !waterApproved && !reduced;
  useFrame((_, delta) => {
    if (!idleEnabled) return;
    const previous = Math.floor(idleTime.current / 2.4);
    idleTime.current += Math.min(delta, 0.08) * (resting ? 0.68 : 1);
    const current = Math.floor(idleTime.current / 2.4);
    if (current !== previous) setIdlePose(current % IDLE_EXPRESSIONS.length);
  });
  const face = animateExpression && greetingActive ? 'happy' : waterApproved ? 'sad' : idleEnabled ? IDLE_EXPRESSIONS[idlePose] : 'neutral';
  const { gl } = useThree();
  useEffect(() => {
    if (!animateExpression) return;
    gl.domElement.dataset.stageExpression = face;
    return () => { delete gl.domElement.dataset.stageExpression; };
  }, [animateExpression, face, gl]);

  const movement = COMPANION_MOTION[entry.proceduralVariantIndex] ?? COMPANION_MOTION[0];
  return (
    <CompanionPlay sequence={playCount} greeting={greetingActive} reduced={reduced} suspended={suspended}
      pace={movement.pace} lift={movement.lift}>
      {asset && entry.authoredClips ? (
        <AuthoredCompanion asset={asset} entry={entry} clips={entry.authoredClips} mood={mood}
          animationState={animationState} posturePreset={posturePreset} playCount={playCount} reactionKind={reactionKind}
          reduced={reduced} castShadow={castShadow} onPet={onPet} inRoom={inRoom} resting={resting}
          expressionEnabled={animateExpression} face={face} />
      ) : (
        <PalCharacterModel variant={entry.proceduralVariantIndex} face={face} mood={mood}
          animationState={animationState} posturePreset={posturePreset} play={playCount} greetingActive={greetingActive}
          reduced={reduced} windKmh={windKmh} castShadow={castShadow} onPet={onPet} />
      )}
    </CompanionPlay>
  );
}

/**
 * Understated botanical saucer mat + soft contact shadow so the living plant
 * remains the unmistakable hero without bulky pedestal geometry or pebble clutter.
 */
function createRadialShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(14, 24, 18, 1)');
  grad.addColorStop(0.52, 'rgba(14, 24, 18, 0.32)');
  grad.addColorStop(0.8, 'rgba(14, 24, 18, 0.06)');
  grad.addColorStop(1, 'rgba(14, 24, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function BotanicalPedestal({ theme, castShadow }: { theme: WeatherAtmosphereTheme; castShadow: boolean }) {
  const shadow = useMemo(createRadialShadowTexture, []);

  useEffect(() => () => shadow?.dispose(), [shadow]);

  return (
    <group>
      {/* Soft radial floor shadow beneath the saucer */}
      <mesh position={[0.055, -0.922, 0.025]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
        <circleGeometry args={[1.18, 48]} />
        <meshBasicMaterial
          map={shadow ?? undefined}
          color={shadow ? '#ffffff' : '#182018'}
          transparent
          opacity={shadow ? 0.52 : 0.18}
          depthWrite={false}
        />
      </mesh>
      {/* Soft radial contact shadow directly beneath the ceramic pot on the saucer */}
      <mesh position={[0, -0.846, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[0.68, 48]} />
        <meshBasicMaterial
          map={shadow ?? undefined}
          color={shadow ? '#ffffff' : '#182018'}
          transparent
          opacity={shadow ? 0.44 : 0.24}
          depthWrite={false}
        />
      </mesh>
      {/* Subtle thin stoneware saucer coaster */}
      <mesh position={[0, -0.885, 0]} receiveShadow={castShadow}>
        <cylinderGeometry args={[0.78, 0.84, 0.07, 48]} />
        <meshStandardMaterial color={theme.pedestalColor} roughness={0.9} metalness={0.01} />
      </mesh>
      <mesh position={[0, -0.85, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow={castShadow}>
        <torusGeometry args={[0.77, 0.022, 10, 48]} />
        <meshStandardMaterial color={theme.pedestalAccent} roughness={0.85} metalness={0.01} />
      </mesh>
    </group>
  );
}

/**
 * GPU-instanced weather precipitation synced to real outdoor weather (rain/snow/mist only;
 * omits distracting decorative fireflies or floating pollen sparkles).
 */
function WeatherParticles({
  mode,
  windKmh,
  reduced,
}: {
  mode: WeatherAtmosphereTheme['particles'];
  windKmh: number;
  reduced: boolean;
}) {
  const count =
    mode === 'rain' ? 56 : mode === 'storm-rain' ? 84 : mode === 'snow' ? 46 : mode === 'mist' ? 12 : 0;
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => {
        const a = (i * 1.6180339) % 1;
        const b = (i * 2.7182818) % 1;
        const c = (i * 3.1415926) % 1;
        return {
          x: (a - 0.5) * 8.5,
          y: (b - 0.35) * 6.0,
          z: (c - 0.5) * 5.0 - 0.3,
          speed: 0.7 + ((i * 17) % 10) * 0.08,
          phase: i * 0.73,
          size: 0.65 + ((i * 13) % 8) * 0.1,
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;
    const t = reduced ? 0.5 : clock.elapsedTime;
    const windDrift = THREE.MathUtils.clamp(windKmh / 30, 0.15, 1.5);

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      if (mode === 'rain' || mode === 'storm-rain') {
        const fallSpeed = (mode === 'storm-rain' ? 7.0 : 5.0) * s.speed;
        const y = 3.2 - ((t * fallSpeed + s.phase * 3.1) % 5.4);
        const slant = (mode === 'storm-rain' ? 0.28 : 0.12) * windDrift;
        const x = ((s.x + (3.2 - y) * slant + 4.5) % 9) - 4.5;
        _dummy.position.set(x, y, s.z);
        _dummy.rotation.set(0, 0, slant);
        _dummy.scale.set(0.012, mode === 'storm-rain' ? 0.36 : 0.26, 0.012);
      } else if (mode === 'snow') {
        const y = 3.1 - ((t * 0.75 * s.speed + s.phase * 2.3) % 5.0);
        const x = s.x + Math.sin(t * 0.9 + s.phase) * 0.45 * windDrift;
        _dummy.position.set(x, y, s.z);
        _dummy.rotation.set(t + s.phase, t * 0.6, 0);
        const r = 0.03 * s.size;
        _dummy.scale.set(r, r, r);
      } else if (mode === 'fireflies') {
        const angle = t * 0.35 * s.speed + s.phase;
        const radius = 1.35 + (i % 5) * 0.42;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius * 0.8;
        const y = -0.35 + Math.sin(t * 1.1 + s.phase * 2) * 0.9 + (i % 4) * 0.42;
        const pulse = 0.65 + 0.45 * Math.sin(t * 2.4 + s.phase * 3);
        _dummy.position.set(x, y, z);
        _dummy.rotation.set(0, 0, 0);
        const r = 0.025 * s.size * pulse;
        _dummy.scale.set(r, r, r);
      } else if (mode === 'mist') {
        const x = ((s.x + t * 0.25 * s.speed + 5.5) % 11) - 5.5;
        const y = -0.45 + (i % 4) * 0.55 + Math.sin(t * 0.4 + s.phase) * 0.15;
        _dummy.position.set(x, y, s.z - 0.8);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.95 * s.size, 0.22 * s.size, 0.35);
      } else {
        const y = -0.9 + ((t * 0.2 * s.speed + s.phase * 1.7) % 3.8);
        const x = s.x * 0.7 + Math.sin(t * 0.7 + s.phase) * 0.35;
        _dummy.position.set(x, y, s.z * 0.75);
        _dummy.rotation.set(0, 0, 0);
        const r = 0.02 * s.size;
        _dummy.scale.set(r, r, r);
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;

  const isRain = mode === 'rain' || mode === 'storm-rain';
  const color =
    isRain ? '#c8e9ff' : mode === 'snow' ? '#ffffff' : mode === 'fireflies' ? '#ffe27a' : mode === 'mist' ? '#edf5f1' : '#fff2bd';
  const opacity = isRain ? 0.55 : mode === 'snow' ? 0.8 : mode === 'fireflies' ? 0.88 : mode === 'mist' ? 0.15 : 0.52;

  return (
    <instancedMesh key={mode} ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      {isRain ? <boxGeometry args={[1, 1, 1]} /> : <sphereGeometry args={[1, 8, 8]} />}
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
}

/**
 * Watering droplet feedback burst (only triggered on care acknowledgement).
 */
function WateringBurst({ trigger, kind, reduced }: { trigger: number; kind: StageReaction; reduced: boolean }) {
  const count = 18;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lastTrigger = useRef(trigger);
  const startTime = useRef(-10);

  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const theta = (i / count) * Math.PI * 2 + (i % 3) * 0.25;
        return {
          theta,
          radius: 0.45 + (i % 4) * 0.15,
          speed: 0.9 + (i % 4) * 0.2,
          offset: (i % 6) * 0.05,
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (trigger !== lastTrigger.current) {
      lastTrigger.current = trigger;
      startTime.current = clock.elapsedTime;
    }

    const elapsed = clock.elapsedTime - startTime.current;
    const duration = 1.3;
    if (reduced || kind !== 'water' || elapsed < 0 || elapsed > duration) {
      for (let i = 0; i < count; i++) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const localT = Math.max(0, elapsed - p.offset);
      const progress = Math.min(1, localT / (duration - 0.25));
      const fade = Math.sin(progress * Math.PI);
      const y = 2.0 - progress * 2.05;
      const r = p.radius * (1.1 - progress * 0.62);
      _dummy.position.set(Math.cos(p.theta) * r, y, Math.sin(p.theta) * r);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.032 * fade, 0.06 * fade, 0.032 * fade);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial color="#67C9F2" transparent opacity={0.86} depthWrite={false} />
    </instancedMesh>
  );
}

/**
 * OrbitControls wrapper exposing programmatic keyboard/button rotation & reset view.
 */
function StageCameraControls({
  preset,
  orbitCommand,
  reduced,
  zoom,
}: {
  preset: SpeciesAssetManifestEntry['cameraPreset'];
  orbitCommand: { seq: number; action: 'left' | 'right' | 'reset' };
  reduced: boolean;
  zoom: number;
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { camera, size, invalidate } = useThree();
  const lastSeq = useRef(orbitCommand.seq);

  useEffect(() => {
    if (reduced) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, invalidate, reduced, zoom]);

  useFrame((_, delta) => {
    if (camera.zoom === zoom) return;
    camera.zoom = Math.abs(camera.zoom - zoom) < 0.002
      ? zoom : THREE.MathUtils.damp(camera.zoom, zoom, 15, Math.min(delta, 0.08));
    camera.updateProjectionMatrix();
    invalidate();
  });

  // Reframe gracefully when species preset or viewport aspect changes (portrait mobile needs slight zoom-out)
  useEffect(() => {
    const aspect = size.height > 0 ? size.width / size.height : 1;
    const portraitScale = aspect < 0.92 ? Math.min(1.22, 0.92 / Math.max(0.62, aspect)) : 1;
    const targetY = preset.target[1] - (aspect < 0.92 ? 0.08 : 0);

    camera.position.set(
      preset.position[0],
      preset.position[1] * (aspect < 0.92 ? 1.04 : 1),
      preset.position[2] * portraitScale,
    );
    if ('fov' in camera && typeof camera.fov === 'number') {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    const ctrl = controlsRef.current;
    if (ctrl) {
      ctrl.target.set(preset.target[0], targetY, preset.target[2]);
      ctrl.update();
      ctrl.saveState();
    } else {
      camera.lookAt(preset.target[0], targetY, preset.target[2]);
    }
    invalidate();
  }, [preset, size.width, size.height, camera, invalidate]);

  useEffect(() => {
    if (orbitCommand.seq === lastSeq.current) return;
    lastSeq.current = orbitCommand.seq;
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (orbitCommand.action === 'reset') {
      const damping = ctrl.enableDamping;
      ctrl.enableDamping = false;
      ctrl.update();
      const currentZoom = camera.zoom;
      ctrl.reset();
      camera.zoom = currentZoom;
      camera.updateProjectionMatrix();
      ctrl.enableDamping = damping;
      invalidate();
      return;
    }

    const deltaAngle = orbitCommand.action === 'left' ? -Math.PI / 5 : Math.PI / 5;
    const offset = camera.position.clone().sub(ctrl.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaAngle);
    camera.position.copy(ctrl.target).add(offset);
    ctrl.update();
    invalidate();
  }, [orbitCommand, camera, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={preset.target}
      enablePan={false}
      enableZoom={false}
      enableDamping={!isSoftwareGl && !reduced}
      dampingFactor={0.07}
      rotateSpeed={0.72}
      minPolarAngle={preset.minPolarAngle}
      maxPolarAngle={preset.maxPolarAngle}
    />
  );
}

export interface InteractivePlantStageProps {
  speciesId: string | null | undefined;
  mood: PalMood;
  animationState?: CompanionAnimationId;
  posturePreset?: PosturePreset;
  theme: WeatherAtmosphereTheme;
  windKmh: number;
  playCount: number;
  reactionKind: StageReaction;
  reduced: boolean;
  suspended?: boolean;
  onPet?: () => void;
  /** Optional command counter for keyboard/button rotation & reset-view accessibility */
  orbitCommand?: { seq: number; action: 'left' | 'right' | 'reset' };
  /** Show atmospheric weather particles & fog (true on Home weather world, false on neutral confirmation previews) */
  showAtmosphere?: boolean;
  /** Accessible 2D static botanical fallback mode (allows essential care without WebGL) */
  disable3D?: boolean;
  /** Accessible caption for screen readers and 2D fallback */
  statusAccessibleLabel?: string;
  roomLamp?: boolean;
  zoom?: number;
  animateExpression?: boolean;
  holdIdleExpression?: boolean;
  greetingActive?: boolean;
  waterApproved?: boolean;
  resting?: boolean;
}

export function InteractivePlantStage({
  speciesId,
  mood,
  animationState = 'idle',
  posturePreset = 'upright_relaxed',
  theme,
  windKmh,
  playCount,
  reactionKind,
  reduced,
  suspended = false,
  onPet,
  orbitCommand = { seq: 0, action: 'reset' },
  showAtmosphere = true,
  disable3D = false,
  statusAccessibleLabel,
  roomLamp,
  zoom = 1,
  animateExpression = false,
  holdIdleExpression = false,
  greetingActive = reactionKind === 'pet' && playCount > 0,
  waterApproved = false,
  resting = false,
}: InteractivePlantStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [failedPreview, setFailedPreview] = useState<string | null>(null);
  const visible = useSceneVisibility(containerRef);

  const { entry } = useMemo(() => resolveSpeciesAsset(speciesId), [speciesId]);
  const [resolvedModel, setResolvedModel] = useState<{ entry: SpeciesAssetManifestEntry; asset: LoadedGltfAsset | null } | null>(null);
  const canRender3D = webglReady && !disable3D;
  const modelPending = canRender3D && Boolean(entry.modelUrl && entry.authoredClips) && resolvedModel?.entry !== entry;
  const asset = resolvedModel?.entry === entry ? resolvedModel.asset : null;

  useEffect(() => {
    const { modelUrl, authoredClips } = entry;
    setResolvedModel(null);
    if (!canRender3D || !modelUrl || !authoredClips) return;
    let active = true;
    let lease: LoadedGltfAsset | null = null;
    void loadSpeciesGltf(modelUrl).then(result => {
      if (!active || !result?.animations.some(clip => clip.name === authoredClips.idle)) {
        result?.release();
        if (active) setResolvedModel({ entry, asset: null });
        return;
      }
      lease = result;
      setResolvedModel({ entry, asset: result });
    });
    return () => {
      active = false;
      lease?.release();
    };
  }, [canRender3D, entry]);

  useEffect(() => {
    setWebglReady(typeof WebGL2RenderingContext !== 'undefined');
  }, []);

  const isRenderingActive = visible && !reduced && !contextLost;

  const fallback = (
    <div
      className="stage-fallback"
      role="img"
      aria-label={statusAccessibleLabel ? `${entry.commonName} — ${statusAccessibleLabel}` : `${entry.commonName} companion illustration`}
    >
      <div className="stage-fallback-card">
        <div className="stage-fallback-portrait">
          <div style={{ scale: zoom }}>
            {entry.thumbnailUrl && failedPreview !== entry.thumbnailUrl ? (
              <img src={entry.thumbnailUrl} alt="" width={156} height={156} style={{ objectFit: 'contain' }}
                onError={() => setFailedPreview(entry.thumbnailUrl)} />
            ) : <BotanicalThumbnail speciesId={entry.speciesId} size={156} />}
          </div>
        </div>
        {statusAccessibleLabel && <span className="stage-fallback-caption">{statusAccessibleLabel}</span>}
      </div>
    </div>
  );

  if (!canRender3D) return <div ref={containerRef} className="stage-canvas-wrap">{fallback}</div>;

  return (
    <div ref={containerRef} className="stage-canvas-wrap">
      <StageErrorGuard fallback={fallback}>
        <Canvas
          style={contextLost || modelPending ? { visibility: 'hidden' } : undefined}
          frameloop={suspended ? 'never' : isRenderingActive ? 'always' : 'demand'}
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: entry.cameraPreset.position, fov: entry.cameraPreset.fov }}
          gl={{
            alpha: true,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.setClearColor(0x000000, 0);
            gl.domElement.dataset.stageRenderer = 'ready';
          }}
        >
          <StageContextMonitor onContextLost={setContextLost} />
          <SceneAtmosphereRig theme={theme} enableFog={showAtmosphere} contextLost={contextLost} />

          <ambientLight color={theme.ambientColor} intensity={theme.ambientIntensity} />
          <hemisphereLight
            args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]}
            position={[0, 12, 0]}
          />
          <directionalLight
            position={theme.keyPosition}
            color={theme.keyColor}
            intensity={theme.keyIntensity}
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={0.5}
            shadow-camera-far={18}
            shadow-camera-left={-2.8}
            shadow-camera-right={2.8}
            shadow-camera-top={2.8}
            shadow-camera-bottom={-2.8}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          <directionalLight
            position={[-theme.keyPosition[0] * 0.75, Math.max(2.2, theme.keyPosition[1] * 0.6), -3.5]}
            color={theme.rimColor}
            intensity={theme.rimIntensity}
          />

          <group position={[0, 0.28, 0]}>
            {roomLamp && <pointLight position={[2.5, 1.4, 3]} color="#ffda95" intensity={9} distance={8} />}
            <BotanicalPedestal theme={theme} castShadow={!isSoftwareGl} />
            {!modelPending && <SpeciesCompanionNode
              key={entry.assetId}
              entry={entry}
              asset={asset}
              mood={mood}
              animationState={animationState}
              posturePreset={posturePreset}
              playCount={playCount}
              reactionKind={reactionKind}
              reduced={reduced}
              windKmh={windKmh}
              castShadow={!isSoftwareGl}
              onPet={onPet}
              inRoom={roomLamp !== undefined}
              resting={resting}
              animateExpression={animateExpression}
              holdIdleExpression={holdIdleExpression}
              greetingActive={greetingActive}
              waterApproved={waterApproved}
              suspended={suspended || !visible || contextLost}
            />}
            <WateringBurst trigger={playCount} kind={reactionKind} reduced={reduced} />
          </group>

          {showAtmosphere && (
            <WeatherParticles mode={theme.particles} windKmh={windKmh} reduced={reduced} />
          )}

          <StageCameraControls preset={entry.cameraPreset} orbitCommand={orbitCommand} reduced={reduced || !visible} zoom={zoom} />
        </Canvas>
      </StageErrorGuard>
      {(contextLost || modelPending) && fallback}
    </div>
  );
}
