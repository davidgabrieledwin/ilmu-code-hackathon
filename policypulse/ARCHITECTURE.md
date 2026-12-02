# PolicyPulse — Architecture

> AI news company for politics & policy. This document describes the current
> (hackathon) architecture and the production evolution path.

![PolicyPulse Architecture](docs/architecture.png)

The editable diagram source lives at [`docs/architecture.drawio`](docs/architecture.drawio)
(open it with [draw.io](https://app.diagrams.net) or the desktop app).

## 1. System overview

```
                        ┌──────────────────────────────────────────────┐
                        │                PolicyPulse                   │
                        │        Next.js 16 (App Router, TS)           │
  External news feeds   │                                              │
  ┌──────────────────┐  │  ┌────────────────┐    ┌──────────────────┐  │
  │ RSS/Atom sources │──┼─▶│ Ingestion      │───▶│  AI Engine       │  │
  │ (Bernama, Reuters│  │  │ Pipeline       │    │  (src/lib/ai.ts) │  │
  │  gov portals …)  │  │  │ src/lib/       │    └────────┬─────────┘  │
  └──────────────────┘  │  │ pipeline.ts    │             │            │
                        │  └────────────────┘     ┌───────┴────────┐   │
                        │                         │                │   │
                        │                  ┌──────▼──────┐  ┌──────▼──────┐
                        │                  │ ILMU API    │  │ Heuristics  │
                        │                  │ (chat/compl.│  │ (offline    │
                        │                  │  JSON mode) │  │  fallback)  │
                        │                  └──────┬──────┘  └──────┬──────┘
                        │                         └───────┬────────┘   │
                        │                                 ▼            │
                        │                        ┌──────────────┐      │
                        │                        │ SQLite (dev) │      │
                        │                        │ Prisma ORM   │      │
                        │                        └──────┬───────┘      │
                        │                               │              │
  Users                │  ┌────────────────────────────▼───────────┐  │
  ┌──────────────────┐  │  │           Presentation layer           │  │
  │ Readers          │◀─┼──│ /            feed + topics + search    │  │
  │ Policy analysts  │◀─┼──│ /article/[id]  article + bias meter    │  │
  │ Editors          │◀─┼──│ /assistant   Q&A chatbot + citations   │  │
  └──────────────────┘  │  │ /dashboard   source mgmt + review      │  │
                        │  └────────────────────────────────────────┘  │
                        └──────────────────────────────────────────────┘
```

## 2. Layers

### 2.1 Ingestion layer — `src/lib/pipeline.ts`

- Pulls every `active` `Source` row's RSS/Atom feed.
- Regex-based, dependency-free XML parsing (CDATA-aware `title`, `link`,
  `content:encoded`/`description`, `pubDate`).
- Deduplicates on the article `url` unique constraint — re-runs are idempotent.
- Each new item is passed to the AI engine, then written with `aiProcessed: true`.
- Every execution is recorded as a `PipelineRun` (fetched / processed / errors / log)
  so editors can audit ingestion history from the dashboard.
- Triggered manually via `POST /api/pipeline`; designed to be cron-invocable.

### 2.2 AI engine — `src/lib/ai.ts`

A single interface, two swappable backends, chosen at runtime by the presence of
`ILMU_API_KEY`:

| Capability            | ILMU mode (API key set)                    | Heuristic mode (fallback)            |
| --------------------- | ------------------------------------------ | ------------------------------------ |
| Summarization         | LLM, ≤3 neutral sentences                  | First two sentences, trimmed         |
| Topic classification  | LLM constrained to the 8-topic taxonomy    | Keyword scoring against taxonomy     |
| Bias scoring          | LLM returns −1..1, mapped to 5-level lean  | Left/right cue-word density          |
| Q&A                   | Grounded generation, JSON `{answer, used}` | Keyword retrieval + extractive answer |

Design rules:

- The LLM is **grounded only**: answers must cite article ids from the retrieved
  corpus; ids are validated before being persisted as citations. No open-web generation.
- API failures degrade gracefully — any ILMU error logs and falls back to
  heuristics, so the demo never hard-fails.
- All prompts request `json_object` response format for deterministic parsing.

### 2.3 Data layer — `prisma/schema.prisma`

```
Source 1──* Article *──1 Topic
Article 1──* ChatMessageCitation *──1 ChatMessage *──1 ChatSession
PipelineRun (audit log)
```

- `Article.status` (PENDING → REVIEWED → PUBLISHED / REJECTED) is the editorial
  gate: only PUBLISHED articles reach the reader site and the chatbot corpus.
- `Article.biasLean` (enum) + `biasScore` (float) power the bias meter.
- `ChatMessageCitation` stores which articles grounded each assistant message,
  making answers auditable after the fact.
- SQLite in dev (zero-config, file: `prisma/dev.db`); the Prisma schema is
  portable to PostgreSQL for production by changing one line.

### 2.4 Presentation & API layer

Server components read the DB directly (no internal fetch hop); client
interactions go through three route handlers:

| Route                    | Method | Purpose                                    |
| ------------------------ | ------ | ------------------------------------------ |
| `/api/pipeline`          | POST   | Run ingestion + AI processing              |
| `/api/articles/[id]`     | PATCH  | Editorial status transitions               |
| `/api/sources`           | POST   | Register a new RSS source                  |
| `/api/chat`              | POST   | Q&A: retrieve → ground → cite → persist    |

Pages: `/` (feed, topic/search filters), `/article/[id]` (bias meter,
summary, related), `/topics`, `/assistant` (chat UI with suggested prompts
and inline citations), `/dashboard` (stats, pipeline, sources, review queue).

## 3. Editorial content flow

```
RSS item ─▶ ingest ─▶ AI analyze (summary/topic/bias) ─▶ PENDING
   PENDING ── editor publishes ──▶ PUBLISHED ──▶ visible on site + in chatbot corpus
   PENDING ── editor rejects ────▶ REJECTED  ──▶ hidden (404 on article page)
```

The AI never publishes autonomously; humans own the publish decision. This is
the core "responsible AI newsroom" design point.

## 4. Configuration

| Env var              | Required | Purpose                                  |
| -------------------- | -------- | ---------------------------------------- |
| `DATABASE_URL`       | yes      | SQLite connection (`file:./dev.db`)       |
| `ILMU_API_KEY`       | no       | Enables ILMU API mode                    |
| `ILMU_API_BASE_URL`  | no       | Defaults to `https://api.ilmu.my/v1`     |
| `ILMU_MODEL`         | no       | Defaults to `ilmu-v3.1`                  |

## 5. Local development

```bash
npm install
npx prisma migrate dev        # create/refresh schema
npx tsx prisma/seed.ts        # 8 demo articles, 3 sources, 8 topics
npm run dev                   # http://localhost:3000
```

## 6. Production roadmap

1. **Database** — swap SQLite for PostgreSQL (Neon/Supabase); add pgvector for
   embedding-based semantic retrieval instead of keyword matching.
2. **Ingestion** — move the pipeline to a scheduled job (Vercel Cron / worker),
   add full-text extraction (e.g. Readability) and per-source rate limits.
3. **AI** — add an embedding index over articles for the chatbot (RAG with
   vector search), streaming responses, and a summarization cost budget.
4. **Auth** — add editor auth (e.g. Auth.js) protecting `/dashboard` and the
   mutation APIs; readers stay anonymous.
5. **Frontend delivery** — deploy on Vercel; ISR for article pages, edge
   caching for the feed.
6. **Trust & safety** — publish bias-methodology page, per-claim citation
   links, and a correction log to strengthen editorial credibility.
