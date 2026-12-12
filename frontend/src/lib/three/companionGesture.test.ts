import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPANION_MOTION, PLAY_GESTURES, companionGreeting, playPose } from './companionGesture.ts';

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

test('play gestures land, face forward and stay within the portrait envelope', () => {
  for (const gesture of PLAY_GESTURES) {
    const last = playPose(gesture, 1, 0.22);
    assert(Math.abs(last.y) < 1e-8 && Math.abs(last.x) < 1e-8);
    assert(Math.abs(Math.sin(last.yaw)) < 1e-8 && Math.cos(last.yaw) > 0.99);
    assert.equal(last.scale, 1);
    for (let frame = 0; frame <= 100; frame++) {
      const pose = playPose(gesture, frame / 100, 0.22);
      assert(pose.y >= 0 && pose.y <= 0.51 && Math.abs(pose.x) <= 0.15);
      assert(pose.stretch >= 0.87 && pose.scale >= 0.81);
    }
  }
  assert(playPose('jump', 0.45, 0.22).y > 0.49);
  assert.equal(playPose('spin', 1, 0.22).yaw, 2 * Math.PI);
  assert(playPose('skip', 0.25, 0.22).x > 0 && playPose('skip', 0.75, 0.22).x < 0);
  assert(playPose('love', 0.5, 0.22).roll < -0.09);
});
