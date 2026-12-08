type EyePair = readonly [number, number];

const neutral = {
  arch: 0, tilt: 0, openness: [1, 1] as EyePair, eyeTilt: [0, 0] as EyePair, glance: 0,
};

// Mouth corners, lid shape and gaze work together to give each pose a readable silhouette.
export const FACE_POSES = {
  neutral,
  smiling: { ...neutral, arch: 0.18, openness: [0.86, 0.86] },
  smirking: { ...neutral, arch: -0.05, tilt: 0.29, openness: [0.92, 0.68], eyeTilt: [0.07, -0.14], glance: 0.15 },
  happy: { ...neutral, arch: 0.48, openness: [0.42, 0.42], eyeTilt: [0.1, -0.1] },
  sad: { ...neutral, arch: -0.81, openness: [0.76, 0.76], eyeTilt: [0.36, -0.36] },
  angry: { ...neutral, arch: -0.62, openness: [0.56, 0.56], eyeTilt: [-0.51, 0.51] },
  jealous: { ...neutral, arch: -0.40, tilt: -0.15, openness: [0.53, 0.82], eyeTilt: [-0.21, -0.12], glance: -1 },
} satisfies Record<string, typeof neutral>;

export type FacePose = typeof neutral;
export type CompanionExpression = keyof typeof FACE_POSES;

export function proceduralMouthHeights(moodHeights: readonly number[], expression: CompanionExpression) {
  if (expression === 'neutral') return moodHeights;
  const { arch, tilt } = FACE_POSES[expression];
  return [-1, 0, 1].map(x => (x * x - 0.48) * arch * 0.13 + x * tilt * 0.12);
}

export const IDLE_EXPRESSIONS = [
  'neutral', 'smiling', 'neutral', 'smirking', 'neutral', 'happy',
  'neutral', 'sad', 'neutral', 'angry', 'neutral', 'jealous',
] as const;
