import { useEffect, useState } from 'react';
import { api } from './api';

export function Predict({ balls, session }) {
  const [open, setOpen] = useState(null);
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  const b = balls[0];
  const changed = b && `${b.innings}-${b.over}-${b.score.overs}`.replace(/\.[1-5]$/, '');

  useEffect(() => {
    const load = () => Promise.all([api('/api/matches'), api('/api/matches/demo/leaderboard')])
      .then(([m, l]) => { setOpen(m.matches[0].open); setRows(l.leaderboard); })
      .catch(() => setMessage('Could not load predictions. Retrying on the next over.'));
    load();
    const later = setTimeout(load, 1500); // scores are written just after the last ball
    return () => clearTimeout(later);
  }, [changed]);

  useEffect(() => setMessage(''), [open?.innings, open?.over]);

  async function predict(bucket) {
    try {
      await api('/api/matches/demo/predictions', { innings: open.innings, over: open.over, bucket }, session.token);
      setMessage(`Saved: ${bucket} runs in over ${open.over}`);
    } catch (e) { setMessage(e.message); }
  }

  return (
    <section>
      <h2>{open ? `Runs in over ${open.over}?` : 'Predictions open next innings'}</h2>
      {!session && <p>Log in to predict.</p>}
      {session && open && ['0-5', '6-10', '11+'].map((x) => (
        <button key={x} className="bucket" onClick={() => predict(x)}>{x}</button>
      ))}
      <p role="status">{message}</p>
      <h2>Leaderboard</h2>
      {rows.length === 0 ? <p>No points yet. Make the first prediction.</p> : (
        <ol>{rows.map((r) => <li key={r.userId}>{r.name}: {r.points}</li>)}</ol>
      )}
    </section>
  );
}
