# ScamShield

**Challenge ID:** CV-P03-008

ScamShield is a real-time, explainable prototype for detecting digital arrest scam conversations and warning users before they transfer money.

## Features

- Registration, login, logout and protected dashboard routes
- bcrypt password hashing and signed authentication tokens
- Demo account with realistic synthetic records
- Browser speech recognition with an editable transcript fallback
- Automatic debounced transcript analysis while microphone monitoring is active
- Benign, suspicious and high-risk conversation scenarios
- Weighted rule-based NLP detection for five scam stages
- Paraphrase-like phrase matching and explainable match reasons
- Time-decay risk scoring and risk progression
- High/critical warnings with independent-verification guidance
- Trusted contacts and consent-required simulated notifications
- Detection history, analytics and risk distribution
- Protection preferences, privacy controls and history clearing

## Technology stack

- React, Vite, TypeScript
- Tailwind-compatible custom responsive CSS
- Lucide React and Recharts
- FastAPI, Pydantic and SQLAlchemy
- SQLite
- bcrypt and JWT bearer authentication

## Repository structure

```text
TryHackingMe/
├── backend/
│   ├── app/
│   │   ├── database/
│   │   ├── detection/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   └── tests/
├── frontend/
│   └── src/
├── render.yaml
├── vercel.json
├── .env.example
├── README.md
└── file.md
```

## Local installation

Requirements: Python 3.11+ and Node.js 20+.

```powershell
cd C:\Users\bhava\OneDrive\Desktop\TryHackingMe
python -m pip install -r backend\requirements.txt
cd frontend
npm install
```

## Run locally

Backend:

```powershell
cd C:\Users\bhava\OneDrive\Desktop\TryHackingMe\backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd C:\Users\bhava\OneDrive\Desktop\TryHackingMe\frontend
npm run dev
```

Open `http://localhost:5173`. API documentation is at `http://127.0.0.1:8000/docs`.

The frontend uses `VITE_API_URL`. Local development reads `frontend/.env.development`, which points to `http://127.0.0.1:8000`.

## Demo account

- Email: `demo@scamshield.local`
- Password: `Demo@12345`

The demo account is created automatically and does not replace existing records when the backend restarts.

## Required environment variables

Frontend:

| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | Public FastAPI backend URL | `https://scamshield-api.onrender.com` |

Backend:

| Variable | Purpose | Example |
|---|---|---|
| `SCAMSHIELD_SECRET` | JWT signing secret | A long random value |
| `FRONTEND_URL` | Primary deployed Vercel origin | `https://your-project.vercel.app` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173,https://your-project.vercel.app` |
| `DATABASE_URL` | Optional SQLAlchemy SQLite URL | `sqlite:////var/data/scamshield.db` |
| `SQLITE_PATH` | Optional direct SQLite path | `/var/data/scamshield.db` |
| `PORT` | Render-provided HTTP port | `10000` |

Use `.env.example` files as templates. Never commit a real `.env` file or secret.

## Render backend deployment

1. Push the repository to GitHub.
2. In Render, create a Blueprint using `render.yaml`, or create a Web Service.
3. Set the root directory to `backend`.
4. Build command:

```text
pip install -r requirements.txt
```

5. Start command:

```text
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

6. Set `SCAMSHIELD_SECRET` to a strong random value.
7. Set `FRONTEND_URL` to the Vercel deployment origin.
8. Set `CORS_ORIGINS` to the Vercel origin and local origins if needed.
9. Add a persistent disk mounted at `/var/data`.
10. Set `SQLITE_PATH=/var/data/scamshield.db` or `DATABASE_URL=sqlite:////var/data/scamshield.db`.
11. Confirm `https://YOUR-SERVICE.onrender.com/api/health` returns:

```json
{"status":"ok","service":"ScamShield API"}
```

The SQLite database is created automatically. Demo account and synthetic records are initialized only when missing, so restarts do not overwrite existing data.

## Vercel frontend deployment

1. Import the GitHub repository in Vercel.
2. Set the project root directory to `frontend`.
3. Framework preset: `Vite`.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Set `VITE_API_URL=https://YOUR-SERVICE.onrender.com`.
7. Deploy.

`frontend/vercel.json` rewrites refreshes and direct route visits to `index.html`, preventing SPA 404 errors.

## API connection

The frontend sends requests to `VITE_API_URL`. In the browser network panel, API calls should use the Render HTTPS origin, never a `localhost` origin in production.

Example:

```text
VITE_API_URL=https://scamshield-api.onrender.com
```

## Testing

Backend:

```powershell
cd C:\Users\bhava\OneDrive\Desktop\TryHackingMe\backend
python -m pytest -q
```

Frontend:

```powershell
cd C:\Users\bhava\OneDrive\Desktop\TryHackingMe\frontend
npm run build
npm run lint
```

Test deployment endpoints:

```text
GET  /api/health
POST /api/auth/login
GET  /api/dashboard
GET  /api/history
GET  /api/contacts
```

Use `demo@scamshield.local` with `Demo@12345` for authentication verification.

## Troubleshooting

- **CORS error:** Add the exact Vercel origin to `FRONTEND_URL` and `CORS_ORIGINS`, including `https://`.
- **Frontend calls localhost:** Set `VITE_API_URL` in Vercel and redeploy. Environment variables must be set for the correct Vercel environment.
- **Vercel route refresh returns 404:** Confirm `frontend/vercel.json` is included and the project root is `frontend`.
- **Render database resets:** Confirm the persistent disk is mounted at `/var/data` and `SQLITE_PATH` is `/var/data/scamshield.db`.
- **Render cannot find app:** Set root directory to `backend` and use `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- **Demo login fails:** Restart the backend once to run idempotent initialization, then verify the `/api/auth/login` request.
- **Missing tables:** The startup routine and SQLAlchemy metadata create required tables automatically.
- **Microphone unavailable:** The selected demo scenario and editable transcript remain usable without microphone permission.

## Privacy and limitations

No real payment information or real call recordings are required. Raw microphone audio is not uploaded. Notifications are simulations only and do not send SMS or WhatsApp messages. Scores are heuristic warning indicators, not proof of fraud.

# protocol-build-2026