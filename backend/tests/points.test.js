import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketOf, points, openOver } from '../src/predictions.js';

test('bucket edges', () => assert.deepEqual([5, 6, 10, 11].map(bucketOf), ['0-5', '6-10', '6-10', '11+']));
test('10 exact, 3 next, else 0', () =>
  assert.deepEqual(['6-10', '0-5', '11+'].map((g) => points(g, '6-10')).concat(points('0-5', '11+')), [10, 3, 3, 0]));
test('only the next over is open', () =>
  assert.equal(openOver({ game: 1, innings: 1, over: 4 }, { game: 1, innings: 1 }).over, 5));
