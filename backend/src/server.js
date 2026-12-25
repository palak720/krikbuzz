import http from 'node:http';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { auth, requireRole, seedAdmin } from './auth.js';
import { createHub, ballsSince } from './hub.js';
import { createEngine } from './engine.js';
import { User, Ball } from './models.js';

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET');
await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User.init(), Ball.init()]);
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

server.listen(process.env.PORT || 3000, () => console.log('listening'));
