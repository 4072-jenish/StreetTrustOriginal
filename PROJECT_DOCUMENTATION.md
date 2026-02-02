# StreetCred — Project Documentation ✅

## Overview
**StreetCred** (Street Vendor Legitimacy Platform) helps register and verify street vendors using community signals and QR codes. This repo contains a Node/Express backend (also a FastAPI alternative implementation) and a React frontend built with Create React App + CRACO/Tailwind.

---

## Tech stack 🔧
- Backend: Node.js (Express) and a Python FastAPI variant
- Database: MongoDB
- Frontend: React (CRA + CRACO), Tailwind CSS
- Utilities: Axios, QRCode, uuid, and more

---

## Repo structure (high level) 📁
- `backend/` — server implementations and backend test
  - `server.js` — primary Node/Express API
  - `server.py` — FastAPI alternative API
  - `backend_test.js` — lightweight backend test script
  - `package.json`, `requirements.txt`
- `frontend/` — React app
  - `src/` — app code and components
  - `public/` — static assets
  - `package.json` (use `yarn` or `npm`)
- `design_guidelines.json` — design rules
- `README.md`, `PROJECT_DOCUMENTATION.md` — project docs

---

## Quick start — Local dev ⚡
Prereqs: Node.js (>=16), Yarn or npm, Python 3.9+, MongoDB

1. MongoDB
   - Start a local MongoDB instance or provide a remote URI.
2. Backend (Node)
   - cd `backend`
   - `npm install`
   - Create `.env` with at least:
     - `MONGO_URL` (e.g., `mongodb://localhost:27017`)
     - `DB_NAME` (e.g., `streetcred_db`)
   - Start: `npm start` (server listens on port **8001** by default)

3. Backend (Python / FastAPI) (optional)
   - cd `backend`
   - Create virtualenv & `pip install -r requirements.txt`
   - Set same env vars as above and run: `uvicorn server:app --reload --port 8001`

4. Frontend
   - cd `frontend`
   - `yarn install` or `npm install`
   - `yarn start` or `npm start` (CRA default port **3000**)

---

## Running tests ✅
- Frontend: `cd frontend` → `yarn test` or `npm test` (uses CRACO test script)
- Backend (Node): quick run `node backend/backend_test.js` or add a script in `backend/package.json` like:
  ```json
  "scripts": { "test": "node backend/backend_test.js" }
  ```
- Python: add pytest-based tests if needed; none included currently

---

## Environment variables & config ⚙️
- `MONGO_URL` — MongoDB connection string
- `DB_NAME` — database name
- `CORS_ORIGINS` — (Python server) comma-separated allowed origins
- Default Node backend port: **8001** (change in code or set up a real env var if needed)

---

## API (selected endpoints) 🧭
- `GET /api/` — API status
- `POST /api/vendors` — register a vendor (returns QR code data URL)
- `GET /api/vendors` — list vendors (pagination: `page`, `limit`)
- `GET /api/vendors/search?q=...` — search
- `GET /api/vendors/:id` — vendor details + recent signals
- `POST /api/vendors/:id/signal` — add community signal
- `GET /api/stats` — basic statistics

---

## Development notes & tips 💡
- The backend stores vendor `registrationDate` (used to compute trust levels) and `communitySignalsCount`.
- Tests are lightweight; consider adding `jest`/`mocha` for Node and `pytest` for Python for richer CI coverage.
- Add a `LICENSE` file if you intend to open-source the repo.

---

## Contribution & contact 🤝
- Use feature branches and open PRs with a short description of changes.
- Add unit tests for new features and update docs when APIs change.

---

> Need something added (API reference, architecture diagram, or CONTRIBUTING.md)? Tell me what detail you want next and I will add it. ✨
