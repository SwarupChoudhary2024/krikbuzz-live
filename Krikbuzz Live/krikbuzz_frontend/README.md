# Krikbuzz Live – Frontend

## Run locally

```bash
npm install
npm run dev
```

Create `.env` from `.env.example` and configure the backend URL.

## Folder responsibilities

```text
src/
├── App.jsx                    # BrowserRouter + route definitions
├── main.jsx                   # React entry point and global CSS
├── components/
│   ├── auth/                  # Login UI and route guards
│   ├── ai/                    # Ask Match presentation UI
│   ├── chat/                  # Fan Chat presentation UI
│   ├── common/                # Reusable feedback/loading UI
│   ├── layout/                # Header, footer, match heading, app shell
│   ├── leaderboard/           # Leaderboard presentation UI
│   ├── match/                 # Live score and ball-by-ball UI
│   └── prediction/             # Prediction presentation UI
├── context/
│   ├── AuthContext.jsx        # Logged-in user and session actions
│   └── MatchContext.jsx       # Match, WebSocket, API and feature state
├── pages/                     # Route-level page containers
├── services/                  # REST API functions
├── websocket/                 # WebSocket URL builder
├── hooks/                     # Reusable React hooks
├── utils/                     # Small formatting/constants helpers
└── styles/global.css          # Global design styles
```

## How the app works

1. `main.jsx` starts React.
2. `App.jsx` creates the router and declares public/protected routes.
3. `AuthContext` stores the login session.
4. `ProtectedRoute` blocks match pages until the user is authenticated.
5. `MatchProvider` loads match data, listens to WebSocket events and exposes shared match state.
6. `AppLayout` renders the common Header, MatchHeading, feedback messages, page content and Footer.
7. Each file in `pages/` connects one route to its presentation component.
8. `services/` contains the HTTP calls; page components do not build API URLs themselves.
