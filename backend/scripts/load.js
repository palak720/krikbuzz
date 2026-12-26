// node scripts/load.js https://your-app.onrender.com
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const CLIENTS = 50;
const { matches } = await (await fetch(`${base}/api/matches`)).json();
const since = matches[0].lastSeq;
const seen = new Map(); // seq -> arrival times

const sockets = Array.from({ length: CLIENTS }, () => {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws?matchId=demo&since=${since}`);
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type !== 'ball') return;
    if (!seen.has(m.seq)) seen.set(m.seq, []);
    seen.get(m.seq).push(performance.now());
  };
  return ws;
});

setTimeout(() => {
  sockets.forEach((s) => s.close());
  const balls = [...seen.entries()].sort((a, b) => a[0] - b[0]).slice(0, -1); // last may be in flight
  const missing = balls.reduce((n, [, t]) => n + CLIENTS - t.length, 0);
  const spread = Math.max(0, ...balls.map(([, t]) => Math.max(...t) - Math.min(...t)));
  console.log({ balls: balls.length, missing, worstSpreadMs: Math.round(spread) });
  process.exit(balls.length && !missing && spread < 1000 ? 0 : 1);
}, 30_000);
