import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, MathUtils, Mesh, Quaternion, Euler, Shape } from 'three';
import { PLAY_GESTURES, playPose, type PlayGesture } from '../../lib/three/companionGesture';

interface CompanionPlayProps {
  children: ReactNode;
  sequence: number;
  greeting: boolean;
  reduced: boolean;
  suspended: boolean;
  pace: number;
  lift: number;
}

export function CompanionPlay({ children, sequence, greeting, reduced, suspended, pace, lift }: CompanionPlayProps) {
  const { gl, invalidate } = useThree();
  const body = useRef<Group>(null);
  const heart = useRef<Mesh>(null);
  const previous = useRef(sequence);
  const next = useRef(0);
  const active = useRef<PlayGesture | null>(null);
  const elapsed = useRef(0);
  const orientation = useMemo(() => new Quaternion(), []);
  const angles = useMemo(() => new Euler(), []);
  const silhouette = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(0, -1);
    shape.bezierCurveTo(-0.24, -0.66, -1, -0.12, -1, 0.44);
    shape.bezierCurveTo(-1, 1.12, -0.30, 1.26, 0, 0.71);
    shape.bezierCurveTo(0.30, 1.26, 1, 1.12, 1, 0.44);
    shape.bezierCurveTo(1, -0.12, 0.24, -0.66, 0, -1);
    return shape;
  }, []);

  useLayoutEffect(() => {
    const triggered = previous.current !== sequence;
    previous.current = sequence;
    if (reduced || suspended || !greeting) {
      active.current = null;
      body.current?.position.set(0, 0, 0);
      body.current?.quaternion.identity();
      body.current?.scale.setScalar(1);
      if (heart.current) heart.current.visible = false;
    } else if (triggered) {
      active.current = PLAY_GESTURES[next.current % PLAY_GESTURES.length];
      next.current++;
      elapsed.current = 0;
    }
    gl.domElement.dataset.stageGesture = active.current ?? 'idle';
    invalidate();
    return () => { delete gl.domElement.dataset.stageGesture; };
  }, [sequence, greeting, reduced, suspended, gl, invalidate]);

  useFrame(({ camera, pointer }, delta) => {
    if (!body.current || !heart.current || reduced || suspended) return;
    const step = Math.min(delta, 0.08);
    elapsed.current += step * pace / 1.15;
    if (active.current && elapsed.current >= 1) {
      active.current = null;
      gl.domElement.dataset.stageGesture = 'idle';
    }
    const gesture = active.current;
    const t = elapsed.current;
    const pose = gesture ? playPose(gesture, t, lift) : null;
    const follow = 1 - Math.exp(-22 * step);
    const root = body.current;
    root.position.x = MathUtils.lerp(root.position.x, pose?.x ?? 0, follow);
    root.position.y = MathUtils.lerp(root.position.y, pose?.y ?? 0, follow);
    angles.set(0, pose?.yaw ?? pointer.x * 0.085, pose?.roll ?? 0);
    root.quaternion.slerp(orientation.setFromEuler(angles), follow);
    const scale = pose?.scale ?? 1;
    root.scale.x = root.scale.z = MathUtils.lerp(root.scale.x, scale, follow);
    root.scale.y = MathUtils.lerp(root.scale.y, scale * (pose?.stretch ?? 1), follow);

    const token = heart.current;
    token.visible = gesture === 'love';
    if (token.visible) {
      token.position.set(0.58 + 0.12 * t, 0.38 + 0.44 * t, 0.40);
      token.quaternion.copy(camera.quaternion);
      token.scale.setScalar(0.18 * Math.sin(Math.PI * t));
    }
  });

  return <>
    <group ref={body}>{children}</group>
    <mesh ref={heart} visible={false}>
      <shapeGeometry args={[silhouette, 12]} />
      <meshBasicMaterial color="#f39aa2" toneMapped={false} />
    </mesh>
  </>;
}
