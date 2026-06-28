# RunningAgent — Running Coach AI Agent

RunningAgent is a client-server web app with a LangChain agent backend and a React frontend.

## Prerequisites

- Node.js 20+ (for `node --env-file`)
- npm

## Setup

### Backend

```bash
cd backend
cp .env.example .env
npm install
```

### Frontend

```bash
cd frontend
npm install
```

### Training documents

Add your training markdown files (`.md` or `.markdown`) to `backend/public/originals/`, then rebuild the vector store:

```bash
cd backend
npm run save
```

This reads all markdown under `originals/`, chunks them, and writes a FAISS index to `backend/documents/`.

## Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in all six keys:

| Variable | Purpose |
|----------|---------|
| `AZURE_OPENAI_API_KEY` | Azure OpenAI API key |
| `AZURE_OPENAI_API_INSTANCE_NAME` | Azure OpenAI resource name |
| `AZURE_OPENAI_API_DEPLOYMENT_NAME` | Chat model deployment name |
| `AZURE_EMBEDDING_DEPLOYMENT_NAME` | Embedding model deployment name |
| `MY_WEATHER_KEY` | OpenWeatherMap API key |
| `OPENROUTESERVICE_API_KEY` | OpenRouteService API key |

## Development

Use **two terminals** — one for the backend, one for the frontend.

**Terminal 1 — backend** (port 3000):

```bash
cd backend
npm start
```

**Terminal 2 — frontend** (Vite dev server with `/api` proxy):

```bash
cd frontend
npm run dev
```

Open the URL shown by Vite (typically `http://localhost:5173`). API calls are proxied to the backend on port 3000.

## Production

Build the React app into `backend/public/`, then serve everything from the backend:

```bash
cd frontend
npm run build

cd ../backend
npm start
```

Open `http://localhost:3000` — the backend serves the built UI and the `/api/chat` endpoint.
