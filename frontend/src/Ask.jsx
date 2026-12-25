import { useState } from 'react';
import { api } from './api';

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

export function Ask({ session }) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');

  async function ask(q) {
    setReply('Checking the match data…');
    try {
      setReply((await api('/api/matches/demo/ask', { question: q }, session.token)).answer);
    } catch (e) { setReply(e.message); }
  }
  function speak() {
    const r = new Speech();
    r.lang = 'en-IN';
    r.onresult = (e) => { const q = e.results[0][0].transcript; setQuestion(q); ask(q); };
    r.onerror = () => setReply('Could not hear you. Type the question instead.');
    r.start();
  }

  return (
    <section>
      <h2>Ask the match</h2>
      {!session ? <p>Log in to ask.</p> : (
        <form onSubmit={(e) => { e.preventDefault(); ask(question); }}>
          <label>Question <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Who is the top scorer?" maxLength="200" required /></label>
          <button>Ask</button>
          {Speech && <button type="button" onClick={speak}>Ask by voice</button>}
        </form>
      )}
      <p role="status">{reply}</p>
    </section>
  );
}
