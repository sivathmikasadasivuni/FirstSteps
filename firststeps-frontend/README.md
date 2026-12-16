# First Steps – Frontend

React 18 + TypeScript (Vite). Plain CSS, no UI library.

## Setup
```bash
npm install
cp .env.example .env     # optional – default is http://127.0.0.1:8001
npm run dev              # http://localhost:5173
```
Start the backend first:
```bash
python -m uvicorn app.main:app --reload --port 8001
```

## Configuration
`VITE_API_BASE_URL` in `.env` (default `http://127.0.0.1:8001`). Port 5173 matches the backend `CORS_ORIGINS`.

## Build
```bash
npm run build && npm run preview
```

## Screens
1. **Upload** – drag & drop up to 10 files, Analyze.
2. **Summary** – pack banner, product cards, details drawer.
3. **Edit & confirm** – edit pack/product fields, confirm one/pack/all.

The pack ID is kept in the URL (`#PACK-xxxx`), so a refresh reloads the same pack.

## Notes
- The backend returns no confidence score, so the bar shows *Completeness* (from missing fields). If the API adds a `confidence` value (0–1 or 0–100) it is used automatically.
- Saves send only changed fields as dot paths (e.g. `fabric.gsm`) with the reviewer name as `updated_by`.
