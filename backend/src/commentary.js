import { Ball } from './models.js';
import { askLLM } from './llm.js';

// instant line built only from the ball, so every ball has commentary and the feed never waits
export function line({ batter, bowler, runs, extra, wicket }) {
  if (wicket) return `Out! ${bowler} removes ${batter}.`;
  if (extra) return `${extra === 'wd' ? 'Wide' : 'No ball'} from ${bowler}, one extra run.`;
  if (runs === 6) return `Six! ${batter} sends ${bowler} over the rope.`;
  if (runs === 4) return `Four! ${batter} finds the boundary off ${bowler}.`;
  if (runs === 0) return `Dot ball, ${bowler} keeps ${batter} quiet.`;
  return `${batter} takes ${runs} off ${bowler}.`;
}

// free tier is small: AI rewrites only big moments, at most once a minute and 60 a day
let lastCall = 0, day = '', used = 0;
export async function enhance(matchId, ball, hub) {
  if (!ball.wicket && ball.runs < 4) return;
  const today = new Date().toDateString();
  if (today !== day) { day = today; used = 0; }
  if (Date.now() - lastCall < 60_000 || used >= 60) return;
  lastCall = Date.now(); used++;
  const { batter, bowler, runs, extra, wicket } = ball;
  const text = await askLLM(
    'Write one short lively cricket commentary line using only this data. Do not write any digits or invent facts.',
    JSON.stringify({ batter, bowler, runs, extra, wicket }), 'openai/gpt-oss-120b');
  if (!text || /\d/.test(text) || text.length > 160) return; // reject invented numbers
  await Ball.updateOne({ matchId, seq: ball.seq }, { commentary: text });
  hub.broadcast(matchId, { type: 'commentary', seq: ball.seq, text });
}
