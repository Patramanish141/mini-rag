import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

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

app.use(express.static(dist));

app.listen(config.port, () => console.log(`Server on http://localhost:${config.port}`));
