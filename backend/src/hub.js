import { WebSocketServer, WebSocket } from 'ws';
import { Ball } from './models.js';

export const ballsSince = (matchId, since) =>
  Ball.find({ matchId, seq: { $gt: since } }, { _id: 0, state: 0 }).sort({ seq: 1 }).lean();

export function createHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Set();

  const send = (c, ball) => {
    if (ball.seq <= c.last || c.ws.readyState !== WebSocket.OPEN) return; // no duplicates
    c.ws.send(JSON.stringify({ type: 'ball', ...ball }));
    c.last = ball.seq;
  };

  wss.on('connection', async (ws, req) => {
    const q = new URL(req.url, 'http://x').searchParams;
    const c = { ws, matchId: q.get('matchId'), last: Number(q.get('since')) || 0, buffer: [] };
    if (c.matchId !== 'demo') return ws.close(1008, 'unknown match');
    clients.add(c); // subscribe first, so nothing is lost while reading history
    ws.on('close', () => clients.delete(c));
    ws.on('error', () => clients.delete(c));
    try {
      for (const b of await ballsSince(c.matchId, c.last)) send(c, b);
      for (const b of c.buffer) send(c, b);
      c.buffer = null; // from here on, live
    } catch (e) {
      console.error(e);
      ws.close(1011);
    }
  });

  const onBall = (matchId, ball) => {
    for (const c of clients) {
      if (c.matchId !== matchId) continue;
      if (c.buffer) c.buffer.push(ball);
      else send(c, ball);
    }
  };
  // chat and commentary updates go to every fan of the match
  onBall.broadcast = (matchId, message) => {
    const data = JSON.stringify(message);
    for (const c of clients)
      if (c.matchId === matchId && c.ws.readyState === WebSocket.OPEN) c.ws.send(data);
  };
  return onBall;
}