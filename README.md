# Krikbuzz Live

Real-time cricket match centre with a simulated, always-live demo match (`demo`).

Live: https://krikbuzz-2gh3.onrender.com

## Features
- Signup and login (JWT), `fan` and `admin` roles checked on the server
- A ball every 2.5 s with sequence numbers, scoreboard and replay after reconnect
- Over predictions (10 / 3 / 0 points) and leaderboard
- Fan chat: 5 messages per 10 s, Groq moderation with a word-list fallback
- Template commentary on every ball, some big moments rewritten by AI
- "Ask the match" (text or voice): numbers are computed from stored balls

## Stack
React + Vite, Node + Express, `ws`, MongoDB Atlas, Groq, Render.

## Run locally (Node 22.9+)
    cd backend && npm install && cp .env.example .env   # fill in values
    npm start
    cd ../frontend && npm install && cp .env.example .env
    npm run dev

## Tests
    cd backend && npm test
    node scripts/load.js https://krikbuzz-2gh3.onrender.com

    npm run test:contract   # needs a running server

## API
| Method | Path | Auth |
|---|---|---|
| GET | /api/health | no |
| POST | /api/auth/signup, /api/auth/login | no |
| GET | /api/matches, /api/matches/:id/balls?since= | no |
| GET | /api/matches/:id/leaderboard, /chat | no |
| POST | /api/matches/:id/predictions, /chat, /ask | Bearer |
| POST | /api/matches/:id/simulate | admin |
| WS | /ws?matchId=demo&since= | no |

## Not done yet
Redis scaling, innings summary, PWA, push notifications.
