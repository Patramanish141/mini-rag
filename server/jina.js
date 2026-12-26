import { config } from './config.js';
import { request } from './http.js';

export const EMBED_MODEL = 'jina-embeddings-v5-text-small';

// task: 'retrieval.passage' for documents, 'retrieval.query' for questions
export async function embed(texts, task) {
  const vectors = [];
  let tokens = 0;
  for (let i = 0; i < texts.length; i += 16) {
    const data = await request('Jina', 'https://api.jina.ai/v1/embeddings', {
      headers: { Authorization: `Bearer ${config.jinaKey}` },
      body: { model: EMBED_MODEL, task, input: texts.slice(i, i + 16) },
    });
    vectors.push(...data.data.map((d) => d.embedding));
    tokens += data.usage?.total_tokens ?? 0;
  }
  return { vectors, tokens };
}
