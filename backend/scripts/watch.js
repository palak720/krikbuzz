// node scripts/watch.js [since]  (uses Node's built-in WebSocket)
const ws = new WebSocket(`ws://localhost:${process.env.PORT || 3000}/ws?matchId=demo&since=${process.argv[2] || 0}`);
ws.onmessage = (e) => { const b = JSON.parse(e.data); console.log(b.seq, `${b.score.runs}/${b.score.wickets}`, b.score.overs); };
ws.onerror = () => console.error('connection failed');
