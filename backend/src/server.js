import dns from 'node:dns';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { auth, requireRole, seedAdmin } from './auth.js';
import { createHub, ballsSince } from './hub.js';
import { createEngine } from './engine.js';
import { BUCKETS, leaderboard } from './predictions.js';
import { allowMessage, isAbusive } from './chat.js';
import { enhance } from './commentary.js';
import { answer, findIntent } from './ask.js';
import { User, Ball, Prediction, Chat } from './models.js';

dns.setServers(['8.8.8.8', '1.1.1.1']); // some networks refuse Atlas SRV lookups
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET');
await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User.init(), Ball.init(), Prediction.init()]);
await seedAdmin();

const app = express();
const server = http.createServer(app);
const hub = createHub(server);
const engine = await createEngine('demo', (id, ball) => {
  hub(id, ball);
  enhance(id, ball, hub).catch(console.error); // not awaited: never delays the feed
});
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

const match = (req, res, next) =>
  req.params.id === 'demo' ? next() : res.status(404).json({ error: 'match not found' });

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', auth);
app.get('/api/matches', (req, res) => res.json({ matches: [engine.summary()] }));
app.get('/api/matches/:id/balls', match, async (req, res) =>
  res.json({ balls: await ballsSince(req.params.id, Number(req.query.since) || 0) }));
app.post('/api/matches/:id/simulate', requireRole('admin'), match, async (req, res) =>
  res.json({ ball: await engine.next() }));

app.post('/api/matches/:id/predictions', requireRole('fan', 'admin'), match, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  if (!BUCKETS.includes(bucket)) return res.status(400).json({ error: 'bucket must be 0-5, 6-10 or 11+' });
  try {
    const saved = await engine.run(async () => {
      const open = engine.open();
      if (!open || open.innings !== innings || open.over !== over) return null;
      return Prediction.create({ ...open, bucket, matchId: req.params.id, userId: req.user.id, name: req.user.name });
    });
    if (!saved) return res.status(409).json({ error: 'predictions are closed for this over' });
    res.status(201).json({ prediction: { innings, over, bucket } });
  } catch (e) {
    if (e.code !== 11000) throw e;
    res.status(409).json({ error: 'you already predicted this over' });
  }
});
app.get('/api/matches/:id/leaderboard', match, async (req, res) =>
  res.json({ leaderboard: await leaderboard(req.params.id) }));

const toMessage = (m) => ({ id: String(m._id), name: m.name, text: m.text });
app.get('/api/matches/:id/chat', match, async (req, res) => {
  const list = await Chat.find({ matchId: req.params.id }).sort({ _id: -1 }).limit(30);
  res.json({ messages: list.reverse().map(toMessage) });
});
app.post('/api/matches/:id/chat', requireRole('fan', 'admin'), match, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 300) return res.status(400).json({ error: 'message must be 1-300 characters' });
  if (!allowMessage(req.user.id)) return res.status(429).json({ error: 'slow down: 5 messages per 10 seconds' });
  if (await isAbusive(text)) return res.status(422).json({ error: 'message blocked by moderation' });
  const message = toMessage(await Chat.create({ matchId: req.params.id, userId: req.user.id, name: req.user.name, text }));
  hub.broadcast(req.params.id, { type: 'chat', ...message });
  res.status(201).json({ message });
});

app.post('/api/matches/:id/ask', requireRole('fan', 'admin'), match, async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 200) return res.status(400).json({ error: 'question must be 1-200 characters' });
  if (!allowMessage(`ask:${req.user.id}`)) return res.status(429).json({ error: 'too many questions, wait a few seconds' });
  const intent = await findIntent(question);
  const last = await Ball.findOne({ matchId: req.params.id }).sort({ seq: -1 }).lean();
  const balls = last ? await Ball.find({ matchId: req.params.id, game: last.game }).sort({ seq: 1 }).lean() : [];
  res.json({ answer: answer(intent, balls) });
});


app.use(express.static(fileURLToPath(new URL('../../frontend/dist', import.meta.url))));

server.listen(process.env.PORT || 3000, () => console.log('listening'));
