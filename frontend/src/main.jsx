import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useLiveBalls } from './useLiveBalls';
import { Scoreboard, Feed, AuthForm } from './components';
import './styles.css';

function App() {
  const { balls, status } = useLiveBalls();
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('session')); } catch { return null; }
  });
  const save = (s) => {
    setSession(s);
    s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session');
  };
  return (
    <main>
      <header><h1>Krikbuzz Live</h1><span role="status">{status}</span></header>
      <Scoreboard balls={balls} />
      <Feed balls={balls} />
      {session
        ? <p>Signed in as {session.user.name} <button onClick={() => save(null)}>Log out</button></p>
        : <AuthForm onAuth={save} />}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
