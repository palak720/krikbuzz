import { Ball } from './models.js';
import { line } from './commentary.js';
import { openOver, scoreOver } from './predictions.js';

const BATTERS = ['Arjun', 'Dev', 'Kabir', 'Ishaan', 'Rohan', 'Vivaan', 'Aditya', 'Neil', 'Sameer', 'Yash', 'Om'];
const BOWLERS = ['Farhan', 'Gurpreet', 'Manav', 'Nikhil', 'Tarun'];
// [runs, extra, wicket, weight]
const OUTCOMES = [[0, null, false, 32], [1, null, false, 30], [2, null, false, 9], [3, null, false, 1],
  [4, null, false, 12], [6, null, false, 6], [0, null, true, 5], [1, 'wd', false, 3], [1, 'nb', false, 2]];

const fresh = (game = 1, innings = 1, target = null) =>
  ({ game, innings, target, runs: 0, wickets: 0, legal: 0, striker: 0, other: 1, next: 2 });

export function bowl(prev) {
  const s = { ...prev };
  let pick = Math.random() * OUTCOMES.reduce((a, o) => a + o[3], 0);
  const [runs, extra, wicket] = OUTCOMES.find((o) => (pick -= o[3]) < 0);
  const over = Math.floor(s.legal / 6);
  const delivery = {
    game: s.game, innings: s.innings, over: over + 1, ball: (s.legal % 6) + 1,
    batter: BATTERS[s.striker], bowler: BOWLERS[over % BOWLERS.length], runs, extra, wicket,
  };
  s.runs += runs;
  if (!extra) s.legal++;
  if (wicket) { s.wickets++; s.striker = s.next++; }
  // wd/nb: the 1 run is a penalty, so batters do not cross
  if (!extra && runs % 2) [s.striker, s.other] = [s.other, s.striker];
  if (!extra && s.legal % 6 === 0) [s.striker, s.other] = [s.other, s.striker];

  delivery.score = {
    runs: s.runs, wickets: s.wickets, target: s.target,
    overs: `${Math.floor(s.legal / 6)}.${s.legal % 6}`,
    runRate: s.legal ? Number((s.runs * 6 / s.legal).toFixed(2)) : 0,
  };
  const done = s.wickets === 10 || s.legal === 120 || (s.target && s.runs >= s.target);
  const state = !done ? s : s.innings === 1 ? fresh(s.game, 2, s.runs + 1) : fresh(s.game + 1);
  return { delivery, state };
}

export async function createEngine(matchId, onBall) {
  const last = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();
  let seq = last?.seq ?? 0;
  let state = last?.state ?? fresh();
  let score = last?.score ?? null;
  let queue = Promise.resolve();
  let latest = last;

  async function step() {
    const next = bowl(state);
    const doc = await Ball.create({ matchId, seq: seq + 1, ...next.delivery, commentary: line(next.delivery), state: next.state });
    seq++; latest = doc; state = next.state; score = next.delivery.score; // advance only after save
    const { state: _, _id, ...ball } = doc.toObject();
    onBall(matchId, ball);
    const inningsOver = state.innings !== ball.innings || state.game !== ball.game;
    if (inningsOver || ball.score.overs.endsWith('.0'))
      await scoreOver(matchId, ball).catch(console.error);
    return ball;
  }
  // one ball at a time, so the loop and the admin endpoint never collide
  // predictions use the same queue, so an over cannot start while one is being saved
  const run = (task) => {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  };
  const next = () => run(step);
  const open = () => openOver(latest, state);
  const loop = () => setTimeout(() => next().catch(console.error).finally(loop), 2500);
  loop();
  return { next, run, open, summary: () => ({ open: open(), id: matchId, title: 'Demo XI vs Sim XI', status: 'live', lastSeq: seq, score }) };
}
