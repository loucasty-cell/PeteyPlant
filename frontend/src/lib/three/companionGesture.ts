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
