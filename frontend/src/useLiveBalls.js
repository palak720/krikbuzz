import { useEffect, useState } from 'react';
import { API, api } from './api';

export function useLiveBalls(matchId = 'demo') {
  const [balls, setBalls] = useState([]);
  const [chat, setChat] = useState([]);
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    let ws, timer, stopped = false, last = null;

    async function connect() {
      try {
        if (last === null) { // first visit: only the recent balls
          const { matches } = await api('/api/matches');
          last = Math.max(0, matches[0].lastSeq - 30);
        }
      } catch { return retry(); }
      if (stopped) return;
      ws = new WebSocket(`${(API || location.origin).replace(/^http/, 'ws')}/ws?matchId=${matchId}&since=${last}`);
      ws.onopen = () => {
        setStatus('live');
        api(`/api/matches/${matchId}/chat`).then((d) => setChat(d.messages)).catch(() => {});
      };
      ws.onmessage = (e) => {
        const b = JSON.parse(e.data);
        if (b.type === 'commentary')
          return setBalls((list) => list.map((x) => (x.seq === b.seq ? { ...x, commentary: b.text } : x)));
        if (b.type === 'chat') return setChat((list) => [...list, b].slice(-30));
        if (b.type !== 'ball' || b.seq <= last) return;
        last = b.seq;
        setBalls((list) => [b, ...list].slice(0, 60));
      };
      ws.onclose = retry;
    }
    function retry() {
      if (stopped) return;
      setStatus('reconnecting');
      timer = setTimeout(connect, 2000);
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); ws?.close(); };
  }, [matchId]);

  return { balls, chat, status };
}
