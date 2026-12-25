import { useState } from 'react';
import { api } from './api';

export function Chat({ messages, session }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function send(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/matches/demo/chat', { text }, session.token);
      setText('');
    } catch (err) { setError(err.message); }
  }

  return (
    <section>
      <h2>Fan chat</h2>
      <ul className="feed" aria-live="polite">
        {messages.length === 0 && <li>No messages yet. Say something about the match.</li>}
        {messages.map((m) => <li key={m.id}><strong>{m.name}</strong><span>{m.text}</span></li>)}
      </ul>
      {session ? (
        <form onSubmit={send}>
          <label>Message <input value={text} onChange={(e) => setText(e.target.value)} maxLength="300" required /></label>
          {error && <p role="alert">{error}</p>}
          <button>Send</button>
        </form>
      ) : <p>Log in to chat.</p>}
    </section>
  );
}
