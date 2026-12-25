import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, keywordIntent, REFUSAL } from '../src/ask.js';

const ball = (batter, runs, extra = null) => ({ batter, bowler: 'B', innings: 1, runs, extra, wicket: false });
test('top scorer ignores extras', () =>
  assert.match(answer('top_scorer', [ball('Dev', 4), ball('Om', 1, 'wd'), ball('Dev', 2)]), /Dev.*6 runs/));
test('refuses what data cannot answer', () => {
  assert.equal(keywordIntent('Who will win?'), 'unknown');
  assert.equal(answer('unknown', [ball('Dev', 1)]), REFUSAL);
});
