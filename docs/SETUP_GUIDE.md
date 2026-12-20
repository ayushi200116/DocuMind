# DocuMind Setup and Learning Guide

This guide explains what is in the repository today, how to run it on Windows, what Supabase and `uv` do, whether the database is connected, and how to build the document-grounded application in safe, reviewable steps.

## 1. Product Scope

DocuMind is based on the LLM Based Context Setter project. The target workflow is:

1. A user signs in.
2. The user uploads documents and can manage their own sources.
3. The backend extracts text, divides it into chunks, and creates embeddings.
4. The user asks a question; the system retrieves relevant chunks and asks a language model to answer from that context.
5. The answer includes source references, and the conversation is saved.
6. Users can give feedback. Admins can review usage and perform protected content-management operations.

The original documents describe React, Flask, Okta, Azure Blob Storage, Azure AI Search, Azure OpenAI, Cosmos DB, and MongoDB. For this rebuild, the agreed direction is React + Redux Toolkit, FastAPI, Supabase Postgres with pgvector, JWT-based authentication, and locally run models where practical. Accelerator Atlas is a different project and is not included in this scope.

The product brief mentions multiple document formats, including text, PDF, and Excel. A sensible first vertical slice is PDF and TXT; add Excel and other formats after the end-to-end upload-to-cited-answer flow works.

## 2. Planned Architecture

```mermaid
flowchart LR
  Browser[React + Redux Toolkit] -->|Bearer app JWT| API[FastAPI]
  API -->|SQLAlchemy + psycopg / DATABASE_URL| DB[(PostgreSQL hosted by Supabase)]
    DB --> Vector[pgvector similarity search]
    API -->|OpenAI-compatible HTTPS| Model[Groq API]
    API -->|Answer + citations| Browser
```

The API-to-PostgreSQL connection uses the Supabase Session Pooler through SQLAlchemy and psycopg. Supabase hosts PostgreSQL; the app does not use Supabase Auth, the Supabase REST API, or Supabase Storage. pgvector is enabled; document answers currently use keyword-ranked chunks and the Groq API, not vector search.

The model and OpenAI-compatible endpoint are configurable with `LLM_MODEL` and `LITELLM_URL`. Keep the Groq API key in the ignored backend `.env` file and never expose it to frontend code.

## 3. What Exists Now

| Area | Current state | Not implemented yet |
|---|---|---|
| Frontend | React + Redux Toolkit login/register, session restoration, protected document workspace, PDF/TXT preview, document-grounded chat, saved conversation list, answer feedback, and Markdown chat export | Excel/DOCX, OCR, streaming, and administrative workflows |
| Backend | FastAPI, SQLAlchemy/psycopg, JWT auth, owner-scoped PDF/TXT upload and parsing, local file previews, chunk storage, keyword-ranked retrieval, Groq API answers, saved conversations, and dislike feedback | Vector embedding generation/search, broader file formats, OCR, and admin APIs |
The applied migration declares `extensions.vector(384)`. The current first slice stores extracted chunks without embeddings and ranks matching chunks by question terms; vector embedding generation/search remains follow-up work. Choose a 384-dimensional embedding model or create a migration and re-embed documents before switching dimensions.

Uploaded originals are stored under `backend/uploads/<owner-id>/` by default (`UPLOAD_DIRECTORY` can override the root); use persistent, access-controlled storage for deployments. Upload is limited to 10 documents per account and 20 MB per file. The API accepts text-based PDF and UTF-8 TXT files. For Groq answers, set `LLM_MODE=api`, `LITELLM_URL=https://api.groq.com/openai/v1`, `LLM_MODEL=openai/gpt-oss-20b`, and `LLM_API_KEY` in `backend/.env`. `LLM_MODE=mock` does not call an AI provider. Apply the SQL migration before using document or conversation routes.
FastAPI owns sign-in and issues its own JWTs in HttpOnly cookies. Supabase is used only to host/manage PostgreSQL; the app does not use Supabase Auth, the Supabase REST API, or Supabase Storage. pgvector is enabled, but current retrieval uses document text matching rather than vector embeddings.
| Database | Supabase-hosted Postgres is connected; migration applied; six app tables exist and pgvector is enabled | Document ingestion and application queries beyond authentication are not implemented |
| Supabase | Used only as the managed PostgreSQL host; no Supabase JS/Python SDK or Supabase Auth is used | None for the current database-hosting role |
| Secrets | `backend/.env` contains local connection/JWT settings and is ignored by Git; examples are placeholders | Rotate the database password exposed in chat before treating this credential as safe |

The applied migration declares `extensions.vector(384)`. Choose a 384-dimensional embedding model or create a migration and re-embed documents before switching dimensions.

The backend has a PostgreSQL engine factory and `GET /api/v1/health/postgres`; it runs `SELECT 1`. The live check returned `200`. The auth routes were integration-tested against the live database using a temporary account, which was deleted afterward.

### Which Connection Option to Choose

The backend uses direct PostgreSQL through SQLAlchemy and psycopg. In Supabase's Connect panel, copy the **Session pooler** connection string and put it in `DATABASE_URL` in the ignored `backend/.env` file.

You do not need to create a pooler; Supabase provides the options in the Connect panel:

- **Session pooler:** suitable for local development and a long-running FastAPI server when direct connections are unavailable (for example, on an IPv4-only network). This matches the session-pooler option shown in your screenshot.
- **Direct connection:** often the simplest choice for a long-running server when its network supports the project's direct connection requirements, including IPv6 where applicable.
- **Transaction pooler:** intended for short-lived/serverless connections. It has transaction-mode limitations around session state and prepared statements, so the driver must be configured for it.

The Postgres connection URI contains the database password. Keep the real URI only in ignored `backend/.env`; never put it in `.env.example`, frontend variables, source code, or chat. The example file has a placeholder, not a usable connection string.

## 4. Supabase in Plain Language

Supabase is the managed platform hosting DocuMind's PostgreSQL database. In this application we use it for the database and SQL Editor, not its other application APIs. PostgreSQL provides relational storage, while pgvector provides vector columns and similarity operations.

FastAPI owns sign-in and issues its own JWTs in HttpOnly cookies. Future data endpoints must derive `owner_id` from the verified JWT, not request data; direct PostgreSQL access does not automatically enforce user-level RLS. The current upload page only selects files in the browser; file storage and ingestion are not implemented yet.

The free tier is useful for development, but it has usage limits and plan terms can change. Do not treat it as an unlimited production service. The application should also handle quotas, unavailable models, and database errors gracefully.

### Database Credentials and JWTs

- `DATABASE_URL` is a secret PostgreSQL pooler URI. Keep it in `backend/.env`; never put it in the frontend or a `VITE_` variable.
- FastAPI issues and verifies app-managed JWTs. Passwords are stored as Argon2 hashes; the JWT signing secret stays in backend environment configuration.
- Each protected API operation must derive its `owner_id` from the verified JWT, not from an untrusted request body. Database access through a privileged connection does not automatically enforce user-level RLS.
- Later Okta support should sit behind an authentication boundary and deliberately map Okta identities to app user IDs and roles.

## 5. Frontend Setup

The frontend is a JavaScript React app built with Vite. Redux Toolkit currently stores only the selected view and local search text. It has no database credentials or Supabase client; database access must go through FastAPI.

From PowerShell, in the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the localhost URL printed by Vite. If port 5173 is occupied, Vite may choose another port, such as 5174. Do not add a bare host value after `npm run dev`; the normal command above uses Vite's localhost default.

To make a production build:

```powershell
cd frontend
npm run build
```

`frontend/.env.example` lists the expected value:

- `VITE_API_BASE_URL`: FastAPI base URL.

No database URL, password, model key, or JWT signing secret belongs in frontend environment variables.

## 6. Backend Setup with uv

`uv` is a Python project and dependency manager. It creates/manages the project's virtual environment, resolves packages, and runs commands in that environment. In this repository:

- `backend/pyproject.toml` is the dependency and project configuration.
- `backend/uv.lock` records resolved versions for repeatable installs.
- `uv sync` creates `backend/.venv` and installs the locked dependencies.
- `uv run ...` runs a command using that environment, without requiring manual activation.

This replaces a hand-maintained `requirements.txt` workflow. To install uv for your Windows user if it is not already available:

```powershell
py -m pip install --user uv
py -m uv --version
```

Then start the backend from PowerShell:

```powershell
cd backend
uv sync
Copy-Item .env.example .env
uv run uvicorn app.main:app --reload
```

If the `uv` command is not on PATH in a new terminal, use `py -m uv sync` and `py -m uv run uvicorn app.main:app --reload` instead. The backend API documentation is at `http://127.0.0.1:8000/docs`; the current health endpoint is `http://127.0.0.1:8000/api/v1/health`.

`backend/.env.example` has placeholders for `DATABASE_URL`, JWT settings, and Groq settings. Copy it to `backend/.env`, set your database URI, Groq API key, and compatible endpoint, then restart the backend. `JWT_SECRET` and `JWT_EXPIRATION_MINUTES` are supported; the older `JWT_SECRET_KEY` and `JWT_EXPIRE_MINUTES` names remain accepted. Do not paste credentials into source code, README files, terminal screenshots, or chat messages.

## 7. Supabase and Postgres Setup

**The database is not connected yet.** The backend connection code exists, but there is no local `.env` with a real `DATABASE_URL`, the migration has not been applied, and no database query has succeeded.

The SQL migration creates the schema DocuMind needs: app-owned users, document metadata and chunks, conversations, messages, feedback, the pgvector extension/index, and a similarity-search function. It is required before those app features can store or retrieve data. It is **not** required to create the Supabase project, start the frontend/backend, or test a raw Postgres connection with `SELECT 1`. The migration has not been run; confirm the embedding model's vector dimension first because this draft uses 384.

When ready to connect it:

1. In Supabase, open **Connect**, select **Session pooler**, and copy its PostgreSQL connection string. Keep the database password private.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to the real pooler string. Never commit this file.
3. Review the embedding model and confirm its output dimension. The current schema uses 384; do not apply it until that decision is made.
4. Open Supabase **SQL Editor** and run `supabase/migrations/20261220000000_initial_schema.sql`.
5. Verify the extension and tables in the SQL Editor:

   ```sql
   select extname from pg_extension where extname = 'vector';

   select table_name
   from information_schema.tables
   where table_schema = 'public'
     and table_name in ('documents', 'document_chunks');
   ```

6. Run `uv run uvicorn app.main:app --reload` from `backend`, then open `http://127.0.0.1:8000/api/v1/health/postgres`. A `200` means `SELECT 1` succeeded; a `503` means check `DATABASE_URL`, password, SSL, and network settings.
7. Implement and test JWT authentication and owner-scoped repository queries before exposing document or conversation routes. Verify that one user cannot read another user's records.

No Supabase CLI command or SQL migration has been run so far. Use the dashboard SQL Editor for the first migration. The `supabase/migrations` folder is where this repository keeps SQL migration scripts; the application does not use Supabase client APIs.

## 8. Environment Files and GitHub

The root `.gitignore` excludes `.env`, `.env.*`, Python virtual environments, `node_modules`, and build output, while allowing `.env.example`. The actual `.env` files were absent at the last audit. Check before staging:

```powershell
git status --short
git check-ignore -v backend/.env
```

Never commit real credentials. If a secret is committed, rotate/revoke it; removing it in a later commit is not enough. The Word documents used for requirements were untracked at the last audit, and the current `.gitignore` does not exclude `.docx`. Do not stage or publish those documents unless you have permission; one contains a confidentiality/proprietary notice. The guide intentionally records product requirements without reproducing deployment identifiers.

## 9. Commands Already Run

These are the setup and validation commands run for the current scaffold:

```powershell
# Frontend dependency install and production build
cd frontend
npm install
npm run build

# Install uv for the current Windows user
py -m pip install --user uv
py -m uv --version

# Resolve and install backend dependencies
cd ..\backend
py -m uv lock
py -m uv sync

# Smoke-check the FastAPI app and health endpoint
py -m uv run python -c "from app.main import app; assert app.title == 'DocuMind API'; assert any(route.path == '/api/v1/health' for route in app.routes); print('FastAPI import and health route OK')"
py -m uv run python -c "from fastapi.testclient import TestClient; from app.main import app; response = TestClient(app).get('/api/v1/health'); assert response.status_code == 200; print(response.json())"
```

The frontend build passed, the FastAPI import passed, and the health endpoint returned HTTP 200. Browser checks confirmed the visual shell rendered on desktop/mobile and its local search filtered the sample rows. These checks do **not** prove Supabase, Postgres, authentication, uploads, or model inference work.

## 10. Build Plan

The original three-day window is a focused MVP, not the complete feature set. Each session should end with a working check and a code walkthrough.

### Day 1: Database, identity, and API foundation (3 hours)

- Confirm Supabase project, embedding model/dimension, document formats, and role rules.
- Apply the migration for app-owned users, documents, chunks, conversations, messages, feedback, and pgvector search.
- Implement app-managed JWT registration/login in FastAPI and test authenticated database access.
- Add API tests proving unauthenticated requests are rejected and each user's queries are scoped to that user ID.

### Day 2: Upload and RAG vertical slice (3 hours)

- Add upload validation, storage, and a processing status flow.
- Start with PDF and TXT parsing; chunk text consistently and generate embeddings with the chosen local model.
- Persist chunks and implement a similarity-search database function with ownership enforced.
- Add a question endpoint that retrieves chunks, calls the selected local LLM, and returns an answer with source references.

### Day 3: Product UI, chat, and end-to-end verification (3 hours)

- Replace sample dashboard data with real Explore, Upload, and Chat screens.
- Add search/filter, model parameter controls, citations, saved chat history, loading/error states, and feedback.
- Test the full flow from sign-in through upload and cited answer; review RLS and Git status before sharing.

### Follow-up Work

Excel/DOCX parsing, admin top-query analytics, protected bulk deletion (“takeback”), audit logging, rate limits, file-size limits, document reprocessing/versioning, accessibility review, and deployment need additional time. Do not compress these into the first nine hours if it compromises authorization or data isolation.

## 11. Useful Enhancements After the MVP

- Collection/workspace organization and document tags.
- Hybrid keyword + vector search and relevance tuning.
- Streaming answers, source previews, and highlighted citations.
- OCR for scanned PDFs and robust spreadsheet/table extraction.
- Document versioning, re-embedding, and processing retry controls.
- Admin usage/quality dashboards, feedback analysis, and an evaluation dataset.
- Rate limits, quotas, audit logs, deletion/export controls, and prompt-injection defenses for retrieved content.
- Shared workspaces only after the single-user ownership and RLS model is proven.

## 12. How We Will Work Through the Code

For each implementation slice, the walkthrough should cover the problem, the files involved, the data flow, important security decisions, the command/test used to verify it, and any remaining gaps. Review and understand each small slice before moving on. Keep the product brief out of the public repository unless its owner explicitly authorizes publication.