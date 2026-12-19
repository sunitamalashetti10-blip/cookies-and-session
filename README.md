# Cookie Session Demo

A small Node.js app for trying account registration, login, and logout with an
HTTP-only cookie and server-side sessions.

## Run locally

```powershell
npm.cmd install
npm.cmd start
```

Open <http://localhost:3000>. You can also use `npm.cmd run dev` to restart the
server after code changes, and `npm.cmd test` to run the tests.

The demo keeps users and sessions in memory. Restarting the server clears them;
use a persistent database and session store for a real deployment. Before
deploying, set a long, random `SESSION_SECRET` and `NODE_ENV=production` in
your environment. Production cookies require HTTPS.

## API

- `POST /api/register` creates an account and starts a session.
- `POST /api/login` authenticates an account and starts a session.
- `GET /api/me` reports the account associated with the current session.
- `GET /api/private` demonstrates a session-protected response.
- `POST /api/logout` ends the current session.

Copy `.env.example` to `.env` to configure the local port and session secret.
