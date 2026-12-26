# Krikbuzz Live

A live cricket match centre with AI: real-time scoreboard, predictions, leaderboard, fan chat and "Ask the match".

## Live links

- App: (add Vercel URL)

- API health: (add Render URL)/api/health

## Tech stack

- Backend: Java 17, Spring Boot, WebSocket, MySQL

- Frontend: React, Vite

- AI: Groq (openai/gpt-oss-20b)

## Run locally

1. In MySQL: `CREATE DATABASE krikbuzz_live;`

2. In `krikbuzz_backend`, copy `local.properties.example` to `local.properties`, fill in your values and run the app (port 8080).

3. In `krikbuzz_frontend`, run `npm install` and `npm run dev` (port 5173).

## Deploy

**Backend (Render, Docker, root directory `krikbuzz_backend`)**

Environment variables: `DB_URL` (`jdbc:mysql://HOST:PORT/DB?sslMode=REQUIRED`), `DB_USERNAME`, `DB_PASSWORD`, `APP_SECRET`, `LLM_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `APP_ORIGIN` (frontend URL, no trailing slash).

**Frontend (Vercel, root directory `krikbuzz_frontend`)**

Environment variables: `VITE_API_URL=https://...` and `VITE_WS_URL=wss://...`

## How it works

- **Missed balls:** every ball is stored with a sequence number. A reconnecting client sends its last `seq` and receives the missed balls before live ones.

- **AI commentary:** the LLM writes short template lines for each event type. They are cached and filled with player names to stay within the free quota.

- **No invented stats:** answers containing a number that is not in the match data are rejected. This does not catch a real number linked to the wrong player.

## Known limits

- Runs on a single instance (no Redis pub/sub).

- Old ball history is not deleted.

- At very large scale, the in-memory WebSocket fan-out would be the first bottleneck.