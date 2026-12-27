# Krikbuzz Live architecture

## Parts

- **Frontend:** React and Vite, on Vercel.
- **Backend:** Java 17 and Spring Boot (REST and WebSocket), on Render.
- **Database:** TiDB (MySQL compatible).
- **External services:** Groq for AI, Brevo for password reset email.

```
Browser ── REST ──────> Spring Boot ──> TiDB
   ^                        │  │
   └──── WebSocket ─────────┘  └──> Groq, Brevo
```

## How a ball reaches fans

1. `BallSimulator` runs every 2.5 seconds while someone is watching.
2. It stores the ball with an increasing `seq` number.
3. `MatchSocket` sends it to every connected fan.
4. Each fan has its own send queue (`Outbox`), so a slow connection does not delay the others.

The score is always calculated from the stored balls.

## Missed balls

A client reconnects with `?since=<last seq>`. The server queues the missed balls before any live ball, because connecting and broadcasting use the same lock. If the socket is down, the frontend polls the REST API instead.

## Login and roles

- Passwords are hashed with BCrypt.
- The login token is signed with HMAC and lasts 24 hours. Changing the password ends old sessions.
- Admin checks happen on the server.
- Balls are public. Chat is sent only to sockets that have sent a valid token.

## Predictions

Only the next over is open. The database key allows one prediction per fan per over. An exact bucket scores 10 points and a neighbouring one scores 3.

## AI

- **Commentary:** the AI writes a few lines for each type of ball. They are cached and filled with player names, so the live feed never waits for the AI. Without an AI reply, a plain line is used.
- **Ask the match:** common questions are answered from the database. Other answers are refused if they contain numbers that do not match the data.
- **Moderation:** a word list first, then the AI. If the AI is unavailable, only the word list applies.

## Known limits

- One server instance. Connections, rate limits and reset codes are held in memory.
- The match pauses when nobody is watching.
- A reconnect returns at most 50,000 missed balls. A first connection returns the newest 300.
- Old balls are never deleted.

## At 100,000 fans

The first limit would be the single server holding every WebSocket. The next step is several instances sharing balls through Redis pub/sub, with one instance running the simulator.
