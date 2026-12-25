import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';

const reply = (res, u, code = 200) => {
  const user = { id: u.id, email: u.email, name: u.name, role: u.role };
  res.status(code).json({ token: jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' }), user });
};
const text = (v) => typeof v === 'string' && v.trim().length > 0;

export const auth = Router();

auth.post('/signup', async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (![email, password, name].every(text) || password.length < 6)
    return res.status(400).json({ error: 'email, name and password (6+ chars) required' });
  try {
    // role is never read from the request
    reply(res, await User.create({ email, name, passwordHash: await bcrypt.hash(password, 10) }), 201);
  } catch (e) {
    if (e.code !== 11000) throw e;
    res.status(409).json({ error: 'email already registered' });
  }
});

auth.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const u = text(email) && text(password) && await User.findOne({ email: email.toLowerCase().trim() });
  if (!u || !await bcrypt.compare(password, u.passwordHash))
    return res.status(401).json({ error: 'invalid credentials' });
  reply(res, u);
});

export const requireRole = (...roles) => (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization ?? '').replace(/^Bearer /, ''), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'login required' });
  }
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'forbidden' });
  next();
};

export async function seedAdmin() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) return;
  await User.updateOne({ email: email.toLowerCase() },
    { name: 'Admin', role: 'admin', passwordHash: await bcrypt.hash(password, 10) }, { upsert: true });
}
