import test from 'node:test';
import assert from 'node:assert/strict';
import { allowMessage, isAbusive } from '../src/chat.js';

test('5 messages per 10 seconds', () => {
  const results = [0, 1, 2, 3, 4, 5].map((t) => allowMessage('u1', t));
  assert.deepEqual(results, [true, true, true, true, true, false]);
  assert.equal(allowMessage('u1', 10_001), true);
});
test('blocklist works without AI', async () => assert.equal(await isAbusive('you idiot'), true));
