import { useState } from 'react';
import { api } from './api';

export const label = (b) => (b.wicket ? 'W' : b.extra ? b.extra : String(b.runs));

export function Scoreboard({ balls }) {
  const b = balls[0];
  if (!b) return <p className="board">Waiting for the first ball…</p>;
  const over = balls.filter((x) => x.game === b.game && x.innings === b.innings && x.over === b.over).reverse();
  return (
    <section className="board" aria-label="Scoreboard">
      <h2>Innings {b.innings}{b.score.target && `, target ${b.score.target}`}</h2>
      <p className="score">{b.score.runs}/{b.score.wickets}</p>
      <p>{b.score.overs} overs, run rate {b.score.runRate}</p>
      <ol className="over" aria-label="This over">
        {over.map((x) => <li key={x.seq} className={x.wicket ? 'w' : x.runs >= 4 ? 'big' : ''}>{label(x)}</li>)}
      </ol>
    </section>
  );
}

export function Feed({ balls }) {
  return (
    <section>
      <h2>Ball by ball</h2>
      <ul className="feed">
        {balls.map((b) => (
          <li key={b.seq}>
            <strong>{b.over - 1}.{b.ball}</strong>
            <span>{b.bowler} to {b.batter}: {b.wicket ? 'out' : `${b.runs} run(s)${b.extra ? ` (${b.extra})` : ''}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AuthForm({ onAuth }) {
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      onAuth(await api(`/api/auth/${isNew ? 'signup' : 'login'}`, Object.fromEntries(new FormData(e.target))));
    } catch (err) { setError(err.message); }
  }
  return (
    <form onSubmit={submit}>
      <h2>{isNew ? 'Create account' : 'Log in'}</h2>
      {isNew && <label>Name <input name="name" required /></label>}
      <label>Email <input name="email" type="email" required /></label>
      <label>Password <input name="password" type="password" minLength="6" required /></label>
      {error && <p role="alert">{error}</p>}
      <button>{isNew ? 'Create account' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => setNew(!isNew)}>
        {isNew ? 'I already have an account' : 'I am new here'}
      </button>
    </form>
  );
}
