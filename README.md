# DocuMind

DocuMind is a document-grounded context workspace. This repository starts with a React + Redux Toolkit frontend, a FastAPI backend, and Supabase Postgres for data and vector search.

For the detailed setup walkthrough, command history, Supabase introduction, database status, and implementation roadmap, see [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md).

## Architecture

- Supabase hosts PostgreSQL. FastAPI connects to it with SQLAlchemy and psycopg using a server-side `DATABASE_URL`.
- The `pgvector` PostgreSQL extension stores embeddings and performs similarity search; Azure AI Search is not used.
- FastAPI registration/login endpoints use app-managed JWTs in HttpOnly cookies and Argon2 password hashes. Future data endpoints must scope every query to the verified user.
- The Groq API key and database connection string belong in the backend environment, never in frontend code.

## Prerequisites

- Node.js 20 or newer and npm
- Python 3.11 or newer
- uv for backend dependency management
- A Supabase PostgreSQL project with the Session Pooler enabled (provided by Supabase)
- A Groq API key for document-grounded answers

## Run locally

1. In Supabase, copy the PostgreSQL Session Pooler connection string and keep its database password private.
2. Copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL`, a new random `JWT_SECRET` (at least 32 characters), and your Groq key in `LLM_API_KEY`. Keep `LLM_MODE=api`; `mock` mode does not call a provider. Set `LITELLM_URL` to `https://api.groq.com/openai/v1` for the direct Groq API. Never commit the local file.
3. In a terminal, start the backend and check `http://127.0.0.1:8001/api/v1/health/postgres` to verify the connection. This health check does not require the schema migration.

	```powershell
	cd backend
	uv sync
	uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
	```

4. For a fresh project, confirm the embedding model's vector dimension and run `supabase/migrations/20261220000000_initial_schema.sql` in the Supabase SQL Editor. This creates the tables and pgvector search schema required by DocuMind features; it is not needed just to connect. The current development database already has this migration applied.
5. In a second terminal, start the frontend:

	```powershell
	cd frontend
	npm install
	Copy-Item .env.example .env
	npm run dev
	```

	Open the Vite URL shown in the terminal. The API URL is set in `frontend/.env`; Vite can choose another port if its defaults are occupied.

## Environment and secrets

Real credentials belong in ignored `.env` files, never in source code or committed files. The checked-in `.env.example` files contain placeholders only. Keep the PostgreSQL pooler URI, including its password, in `backend/.env`. The frontend receives only `VITE_API_BASE_URL`; never expose the database URL in browser code.

Before pushing, check `git status` and confirm no `.env` file or credential is staged. If a secret was ever committed, rotate it; deleting it in a later commit does not make it safe.

## Current scope

The frontend has login, registration, and a protected upload landing page. Users can select PDF/TXT files in the browser, but upload/processing is not implemented. The API supports registration, login, current-user lookup, logout, and health checks; chat, retrieval, and model answering remain future work. See the setup guide for the current status and next steps.
