import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPANION_MOTION, companionGreeting } from './companionGesture.ts';

test('a greeting anticipates, leaves the ground once, lands and settles', () => {
  for (const { lift, pace } of COMPANION_MOTION) {
    assert(pace > 0);
    assert(lift > 0 && lift < 0.25);
    const pose = (time: number) => companionGreeting(time, lift);
    assert.deepEqual(pose(0), { height: 0, pitch: 0, stretch: 1 });
    assert(pose(0.08).pitch > 0 && pose(0.08).stretch < 1);
    assert(Math.abs(pose(0.35).height - lift) < 1e-8);
    assert(pose(0.35).pitch < 0 && pose(0.35).stretch > 1);
    assert.equal(pose(0.64).height, 0);
    assert(pose(0.64).stretch < 1);
    assert.deepEqual(pose(1), pose(0));
    assert.deepEqual(pose(Infinity), pose(0));
  }
});
