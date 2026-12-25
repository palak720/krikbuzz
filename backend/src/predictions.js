import { Ball, Prediction } from './models.js';

export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketOf = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');
export const points = (guess, actual) =>
  [10, 3, 0][Math.abs(BUCKETS.indexOf(guess) - BUCKETS.indexOf(actual))];

// the only over that can be predicted: the one after the latest ball
export function openOver(last, state) {
  if (!last || last.game !== state.game || last.innings !== state.innings)
    return { game: state.game, innings: state.innings, over: 1 };
  if (last.over < 20) return { game: last.game, innings: last.innings, over: last.over + 1 };
  return null;
}

export async function scoreOver(matchId, { game, innings, over }) {
  const key = { matchId, game, innings, over };
  const balls = await Ball.find(key).lean();
  const actual = bucketOf(balls.reduce((sum, b) => sum + b.runs, 0));
  await Promise.all(BUCKETS.map((bucket) =>
    Prediction.updateMany({ ...key, bucket, points: null }, { points: points(bucket, actual) })));
}

export const leaderboard = (matchId) => Prediction.aggregate([
  { $match: { matchId, points: { $ne: null } } },
  { $group: { _id: '$userId', name: { $first: '$name' }, points: { $sum: '$points' } } },
  { $sort: { points: -1, name: 1 } },
  { $limit: 20 },
  { $project: { _id: 0, userId: '$_id', name: 1, points: 1 } },
]);
