import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useLiveBalls } from './useLiveBalls';
import { Scoreboard, Feed, AuthForm } from './components';
import { Predict } from './Predict';
import { Chat } from './Chat';
import { Ask } from './Ask';
import './styles.css';

function App() {
  const { balls, chat, status } = useLiveBalls();
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('session')); } catch { return null; }
  });
  const [showAuth, setShowAuth] = useState(false);
  const save = (s) => {
    setSession(s);
    s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session');
  };
  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <span role="status">{status}</span>
        {session
          ? <button onClick={() => save(null)}>Log out</button>
          : <button onClick={() => setShowAuth(!showAuth)}>{showAuth ? 'Close' : 'Log in'}</button>}
      </header>
      {session && <p>Signed in as {session.user.name}</p>}
      {!session && showAuth && <AuthForm onAuth={(s) => { save(s); setShowAuth(false); }} />}
      <Scoreboard balls={balls} />
      <Predict balls={balls} session={session} />
      <Ask session={session} />
      <Chat messages={chat} session={session} />
      <Feed balls={balls} />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
