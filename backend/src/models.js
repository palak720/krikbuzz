import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
}));

const ball = new Schema({
    at: { type: Date, default: Date.now, expires: '1d' }, // delete balls after a day
  matchId: String, seq: Number, game: Number, innings: Number, over: Number, ball: Number,
  batter: String, bowler: String, runs: Number, extra: String, wicket: Boolean, commentary: String,
  score: Object, // scoreboard after this ball
  state: Object, // simulator state, used to resume after restart
}, { versionKey: false });
ball.index({ matchId: 1, seq: 1 }, { unique: true });
export const Ball = model('Ball', ball);

const prediction = new Schema({
  userId: String, name: String, matchId: String,
  game: Number, innings: Number, over: Number,
  bucket: String, points: { type: Number, default: null },
});
// database level guarantee: one prediction per fan per over
prediction.index({ userId: 1, matchId: 1, game: 1, innings: 1, over: 1 }, { unique: true });
export const Prediction = model('Prediction', prediction);

export const Chat = model('Chat', new Schema(
  { matchId: String, userId: String, name: String, text: String }, { timestamps: true }));
