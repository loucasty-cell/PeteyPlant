import assert from 'node:assert/strict';
import { test } from 'node:test';
import { proceduralMouthHeights } from './companionExpression.ts';

test('procedural poses keep their mouth shape across different care moods', () => {
  const relaxed = [0.012, -0.098, 0.012];
  const concerned = [-0.058, -0.018, -0.058];
  assert.deepEqual(proceduralMouthHeights(relaxed, 'neutral'), relaxed);
  assert.deepEqual(proceduralMouthHeights(concerned, 'neutral'), concerned);

  for (const face of ['sad', 'angry'] as const) {
    const [left, center, right] = proceduralMouthHeights(relaxed, face);
    assert(left < center && right < center);
  }
  const [left, center, right] = proceduralMouthHeights(concerned, 'smiling');
  assert(left > center && right > center);
  const [smirkLeft, smirkCenter, smirkRight] = proceduralMouthHeights(concerned, 'smirking');
  assert(smirkLeft < smirkCenter && smirkRight > smirkCenter);
});
