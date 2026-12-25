import dns from 'node:dns';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { auth, requireRole, seedAdmin } from './auth.js';
import { createHub, ballsSince } from './hub.js';
import { createEngine } from './engine.js';
import { BUCKETS, leaderboard } from './predictions.js';
import { User, Ball, Prediction } from './models.js';

dns.setServers(['8.8.8.8', '1.1.1.1']); // some networks refuse Atlas SRV lookups
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET');
await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User.init(), Ball.init(), Prediction.init()]);
await seedAdmin();

const app = express();
const server = http.createServer(app);
const engine = await createEngine('demo', createHub(server));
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

server.listen(process.env.PORT || 3000, () => console.log('listening'));
