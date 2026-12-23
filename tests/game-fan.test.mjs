import test from 'node:test';
import assert from 'node:assert/strict';
import { offset, landing } from '../www/game-fan.mjs';

test('the fan always turns the short way round the loop', () => {
  assert.equal(offset(1, 0, 17), 1); assert.equal(offset(16, 0, 17), -1);
  assert.equal(offset(0, 16, 17), 1); assert.equal(offset(3, 3 + 34, 17), 0); assert.equal(offset(2, -15, 17), 0);
});
test('a slow drag settles on the nearest card and a short flick moves one on', () => {
  assert.equal(landing(2.4, 0, 2), 2); assert.equal(landing(2.6, 0, 2), 3);
  assert.equal(landing(2.1, .0018, 2), 3); assert.equal(landing(1.9, -.0018, 2), 1);
  assert.equal(landing(2.9, 1, 2), 4);
});
