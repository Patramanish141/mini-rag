import express from 'express';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { ingest } from './ingest.js';
import { answer } from './query.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

app.set('trust proxy', 1); // Render sits behind a proxy
app.use(express.json({ limit: '1mb' }));

// Reports only whether each setting exists, never its value
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    configured: {
      openai: Boolean(config.openaiKey),
      jina: Boolean(config.jinaKey),
      qdrant: Boolean(config.qdrantUrl && config.qdrantKey),
    },
  });
});

const limiter = rateLimit({ windowMs: 60_000, limit: 10, message: { error: 'Too many requests. Try again in a minute.' } });

app.post('/api/documents', limiter, async (req, res) => {
  const { text, title } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: 'Add some text first.' });
  if (text.length > config.maxUploadChars) {
    return res.status(413).json({ error: `Text is over ${config.maxUploadChars} characters. Shorten it and try again.` });
  }
  const started = Date.now();
  const result = await ingest(text, String(title ?? '').trim().slice(0, 120));
  res.json({ ...result, ms: Date.now() - started });
});

app.post('/api/query', limiter, async (req, res) => {
  const question = String(req.body?.question ?? '').trim();
  if (!question || question.length > 500) return res.status(400).json({ error: 'Ask a question of up to 500 characters.' });
  res.json(await answer(question));
});

app.use(express.static(dist));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

app.listen(config.port, () => console.log(`Server on http://localhost:${config.port}`));
