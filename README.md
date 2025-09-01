### Next Document Parsing Agent

AI-assisted claims analysis with document parsing, vector search, and tracing. Built with Next.js App Router and Convex.

## Tech stack

- **Next.js** 15 (App Router), **React** 19, **Tailwind CSS** 4
- **Convex** (database, storage, vector search, auth)
- **@convex-dev/auth** (Password + Anonymous providers)
- **LlamaParse (LlamaIndex Cloud)** for document parsing
- **OpenAI** for embeddings and chat completions
- **Maxim** for tracing/observability of AI generations, retrievals, spans, and traces

## Key features

- **Authentication & routing**: `/signin` (Password + Anonymous), `src/middleware.ts` protects `/dashboard(.*)`
- **Claims workflow**: create claims, upload claim documents, process + analyze claims
- **Policy docs**: admin uploads user policy documents and monitors processing
- **Parsing**: documents parsed via LlamaParse to markdown text
- **Embeddings + vector search**: OpenAI embeddings stored in Convex `chunks` with vector index
- **AI orchestration**: parallel analysis components (classification, coverage, eligibility, documentation, risk, evidence) with final decision
- **Tracing**: Maxim spans/generations/retrievals for full observability

## Requirements

- Node.js 18+
- A Convex project (created by `npx convex dev` or an existing one)
- Accounts/keys for OpenAI and LlamaParse (LlamaIndex Cloud)
- A Maxim account (optional but recommended for tracing)

## Environment variables

Set these in a `.env` at the project root.

```bash
# Next/Convex client
NEXT_PUBLIC_CONVEX_URL= # Printed by `npx convex dev` (Client URL)

# Convex auth provider (used by `convex/auth.config.ts`)
CONVEX_SITE_URL=http://localhost:3001

# AI & parsing
CONVEX_OPENAI_API_KEY= # Server-side OpenAI key used by Convex actions
LLAMA_CLOUD_API_KEY=   # LlamaParse key

# Admin-only API route protection (Next.js route `/api/claims/specialized-chunks`)
GOD_KEY= # Any strong secret string

# Maxim tracing (optional but recommended)
MAXIM_API_KEY=
MAXIM_LOG_REPO_ID=
# Optional overrides
MAXIM_BASE_URL=https://app.getmaxim.ai
MAXIM_DEBUG=false
```

## Setup

```bash
npm install
# or: pnpm install / yarn install / bun install
```

## Run locally

```bash
npm run dev
```

- Runs both Convex dev and Next.js dev concurrently
- Next.js served at `http://localhost:3001`
- `NEXT_PUBLIC_CONVEX_URL` must be set; use the value printed by `npx convex dev`

## Auth & roles

- Providers: Password and Anonymous (`convex/auth.ts`)
- Protected routes: `/dashboard(.*)` via `src/middleware.ts`
- Default new users get `role: "user"` in `convex/users` table
- To make an admin, set `users.role = "admin"` for the target user via the Convex dashboard (run `npx convex dev`, open the dashboard link, and patch the user document)

## Core workflows

- **Create claim**: `convex/claims.ts` (`createClaim`), then upload claim documents via `convex/documents.ts`
- **Document parsing**: `convex/documentProcessor.ts` runs LlamaParse, stores `extractedText`
- **Embeddings**: `convex/documentsNode.ts` chunks text and calls OpenAI embeddings, storing records in `chunks` with vector index `by_content`
- **Claim processing**: `convex/documents.processDocuments` → schedules `checkAndProcessClaim` → `convex/claimAINode.analyzeClaimAction`
- **AI analysis**: parallel actions in `convex/claimAINode.ts` (classification, coverage, eligibility, documentation, risk) → evidence extraction → final decision
- **Tracing**: `convex/utils/maxim.ts` wires tracing (traces/spans/generations/retrievals) across the pipeline

## API endpoints

- `POST /api/claims/specialized-chunks` — admin-protected (requires `x-god-key` header)

Request body:

```json
{
  "claimId": "<claimId>",
  "userId": "<userId>",
  "query": "<semantic query>"
}
```

Example:

```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -H "x-god-key: $GOD_KEY" \
  http://localhost:3001/api/claims/specialized-chunks \
  -d '{
    "claimId": "clm_...",
    "userId": "usr_...",
    "query": "coverage for water damage in basement"
  }'
```

## Scripts

- `dev`: starts Convex dev and Next.js on port 3001 with Turbopack
- `build`: Next build
- `start`: Next start
- `lint`: Next lint

## Project structure (high level)

```
convex/
  schema.ts                 # claims, documents, chunks, users; vector index
  auth.ts, auth.config.ts   # auth providers and HTTP routes
  claims.ts                 # claim queries/mutations/admin views
  documents.ts              # upload, process, embeddings progress, search
  documentProcessor.ts      # LlamaParse + embeddings helper
  documentsNode.ts          # chunking + embeddings + storage
  claimAINode.ts            # AI orchestration + parallel analyses + final decision
  utils/ai.ts, utils/maxim.ts, utils/retry.ts
src/app/
  (public)/signin/          # password/anonymous auth UI
  (shell)/dashboard/        # claims, claim detail, admin policies
  api/claims/specialized-chunks/route.ts
```

## Troubleshooting

- Missing `NEXT_PUBLIC_CONVEX_URL`: ensure `npx convex dev` is running and use the printed URL
- 401 on specialized-chunks: ensure `GOD_KEY` is set and header `x-god-key` matches
- Document parsing errors: verify `LLAMA_CLOUD_API_KEY` and that the file type is supported; see `documents.getSupportedFileTypes`
- Embeddings errors: verify `CONVEX_OPENAI_API_KEY`
- Tracing not visible: set `MAXIM_API_KEY` and `MAXIM_LOG_REPO_ID`; optionally enable `MAXIM_DEBUG=true`

## Deployment (brief)

- Deploy Convex functions: `npx convex deploy`
- Configure env vars in your hosting (Next) and in Convex (server-side)
- Set `CONVEX_SITE_URL` to your production URL
