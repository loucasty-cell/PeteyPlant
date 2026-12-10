// The existing procedural variants group companions by leaf and stem habit.
export const COMPANION_MOTION = [
  { pace: 0.82, lift: 0.16 }, // broad aroid
  { pace: 1.06, lift: 0.19 }, // trailing vine
  { pace: 0.68, lift: 0.11 }, // upright sword
  { pace: 1.14, lift: 0.22 }, // springy rosette
  { pace: 0.95, lift: 0.18 }, // compact succulent
  { pace: 0.76, lift: 0.13 }, // feathery palm
  { pace: 0.91, lift: 0.16 }, // folding leaves
  { pace: 0.72, lift: 0.12 }, // woody plant
] as const;

function arc(progress: number) {
  return progress > 0 && progress < 1 ? 4 * progress * (1 - progress) : 0;
}

export function companionGreeting(seconds: number, lift: number) {
  const anticipate = arc(seconds / 0.16);
  const airborne = arc((seconds - 0.16) / 0.38);
  const landing = arc((seconds - 0.54) / 0.19);
  const settle = arc((seconds - 0.73) / 0.27);
  return {
    height: lift * airborne,
    pitch: 0.08 * anticipate - 0.085 * airborne + 0.075 * landing - 0.022 * settle,
    stretch: 1 - 0.04 * anticipate + 0.045 * airborne - 0.055 * landing + 0.012 * settle,
  };
}
export const PLAY_GESTURES = ['jump', 'love', 'spin', 'skip'] as const;
export type PlayGesture = typeof PLAY_GESTURES[number];

export function playPose(gesture: PlayGesture, progress: number, lift: number) {
  const t = Math.min(1, Math.max(0, progress));
  const windup = arc(t / 0.18);
  const flight = arc((t - 0.18) / 0.54);
  const landing = arc((t - 0.72) / 0.28);
  const beat = Math.sin(Math.PI * t);
  const rest = { x: 0, y: 0, yaw: 0, roll: 0, scale: 1, stretch: 1 };
  switch (gesture) {
    case 'jump':
      return { ...rest, y: lift * 2.3 * flight, scale: 1 - 0.19 * flight,
        stretch: 1 - 0.13 * windup - 0.1 * landing, roll: flight * 0.06 };
    case 'love':
      return { ...rest, roll: -0.10 * beat, stretch: 1 - 0.05 * beat * beat };
    case 'spin': {
      const turn = Math.min(1, Math.max(0, (t - 0.12) / 0.74));
      return { ...rest, yaw: Math.PI * 2 * turn * turn * (3 - 2 * turn),
        y: lift * 0.40 * flight, scale: 1 - 0.06 * flight, roll: -0.085 * windup };
    }
    case 'skip': {
      const step = Math.sin(Math.PI * 2 * t);
      return { ...rest, x: 0.15 * step, y: lift * 0.85 * step * step,
        scale: 1 - 0.08 * step * step, roll: -0.11 * step };
    }
  }
}
