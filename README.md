# Mini RAG

Add text, ask a question, and get an answer grounded in your documents, with inline citations.

- Live app: https://mini-rag-jn3i.onrender.com/
- Code: https://github.com/Patramanish141/mini-rag
- Resume: https://drive.google.com/file/d/1LDVpoDtwXAbiJSeRDq0WKB0kAJ3RwWyE/view?usp=drive_link

The free host sleeps when idle, so the first load can be slow.

## Architecture

```mermaid
flowchart LR
  UI[React UI] --> API[Express API on Render]
  API -->|ingest| C[Chunk] --> E[Jina embeddings] --> Q[(Qdrant Cloud)]
  API -->|question| EQ[Embed query] --> S[Vector search, top 20] --> R[Jina rerank, top 4] --> L[OpenAI answer with citations]
  Q --- S
  L --> UI
```

One Express service serves both the API and the built React app. API keys stay on the server.

## Providers

| Part | Choice |
|---|---|
| Vector DB | Qdrant Cloud (free cluster) |
| Embeddings | Jina `jina-embeddings-v5-text-small` |
| Reranker | Jina `jina-reranker-v3.5` |
| LLM | OpenAI `gpt-6-luna` (set by `LLM_MODEL`), Responses API, low reasoning effort |

## Schema

| Setting | Value |
|---|---|
| Collection | `chunks` |
| Vector size / distance | 1024 / cosine |
| Payload index | `source` (keyword) |
| Payload | `source`, `title`, `section`, `position`, `charStart`, `charEnd`, `tokenStart`, `tokens`, `text` |

**Upsert strategy:** the point ID is a SHA-256 hash of source and chunk text, shaped as a UUID. Unchanged chunks reuse their stored vector. After an upsert, older chunks of the same source are deleted. The source is the title, or a text hash when no title is given.

## Chunking

- Up to 1,000 tokens per chunk, breaking between 800 and 1,000 where possible (a final or short document gives a smaller chunk).
- About 120 tokens of overlap (12%).
- Break preference: heading, then paragraph, then sentence, then word.
- Headings are Markdown `#` lines or `SECTION n:` lines.
- Tokens are counted with `gpt-tokenizer`, an estimate for the Jina model.

## Retrieval and answering

- Plain top-k vector search, k = 20. MMR is not used.
- Rerank and keep the top 4.
- If nothing is retrieved or the best rerank score is under 0.05, no LLM call is made.
- The prompt allows only the numbered sources, requires citations and gives a fixed refusal sentence.
- Answers are capped at 800 output tokens, including reasoning.
- Uploads are capped at 100,000 characters; each IP gets 10 API requests a minute.

## Quick start

Needs Node 20.19+ (22 recommended).

```bash
git clone https://github.com/Patramanish141/mini-rag
cd mini-rag
cp .env.example .env   # fill in your keys
npm install
npm run build
npm start              # http://localhost:3000
npm test               # chunking test
```

Environment variables: `OPENAI_API_KEY`, `LLM_MODEL`, `JINA_API_KEY`, `QDRANT_URL`, `QDRANT_API_KEY`.

## Evaluation

Gold set: `eval/gold.json`. Document: `eval/rag_test_document.txt`. Run `npm run eval -- <app URL>`.

<!-- eval:start -->
Run on 2026-12-26 against https://mini-rag-jn3i.onrender.com.

| # | Question | Expected answer | Evidence in top 4 | Result |
|---|---|---|---|---|
| 1 | How do layer 4 and layer 7 load balancers differ? | Layer 4 routes on IP address and port; layer 7 inspects content such as headers or path. | hit at [1] | Pass |
| 2 | How can a cache stampede be mitigated? | A lock or semaphore, or probabilistic early expiration. | hit at [1] | Pass |
| 3 | Which consensus algorithm elects a single leader, and what happens if that leader fails? | Raft; the remaining nodes elect a new leader. | hit at [1] | Pass |
| 4 | In the URL shortener example, how many new URLs per month and what read-to-write ratio are expected? | 500 million new URLs per month and about 100 reads per write. | hit at [1] | Pass |
| 5 | How much does it cost per month to host the URL shortener on AWS? | Not in the document, so the app should decline. | - | Pass |

- Success rate: 5/5
- Recall@4 (answerable questions whose evidence was retrieved): 4/4
- Mean precision@4 (share of kept chunks containing the evidence): 0.38. Each question has one key passage, so this is low by design.

A pass needs the key terms and a citation to the chunk holding the evidence; the unanswerable question passes if the app declines. This is a keyword check on a very small set, so read the answers too.
<!-- eval:end -->

## Remarks

**Limits designed around**
- Jina free keys are limited to 100,000 tokens a minute. Reranking up to 20 large chunks allows only a few questions a minute.
- Render's free service sleeps when idle, and Qdrant suspends an unused free cluster after a week.

**Trade-offs**
- One service instead of separate frontend and backend hosts: simpler, but they scale together.
- All visitors share one collection, so do not upload private text.
- The 0.05 score cutoff has not been calibrated.
- The cost figure is a rough estimate with prices fixed in code.
- Only pasted text, `.txt` and `.md` are supported.

**With more time**
- Per-user collections and document deletion.
- PDF upload and streaming answers.
- Hybrid (keyword plus vector) search and a larger evaluation set across several documents. With one small document, top 20 passes nearly every chunk to the reranker, so this test says little about vector search.

Built with AI assistance (Claude).
