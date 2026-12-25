import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
}));

const ball = new Schema({
  matchId: String, seq: Number, game: Number, innings: Number, over: Number, ball: Number,
  batter: String, bowler: String, runs: Number, extra: String, wicket: Boolean,
  score: Object, // scoreboard after this ball
  state: Object, // simulator state, used to resume after restart
}, { versionKey: false });
ball.index({ matchId: 1, seq: 1 }, { unique: true });
export const Ball = model('Ball', ball);
