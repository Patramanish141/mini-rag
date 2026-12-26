import { createHash } from 'node:crypto';
import { chunkText } from './chunk.js';
import { embed } from './jina.js';
import { ensureCollection, qdrant } from './qdrant.js';

const sha = (s) => createHash('sha256').update(s).digest('hex');
// Qdrant ids must be UUIDs or integers, so shape the content hash like a UUID
const pointId = (source, text) =>
  sha(`${source}\n${text}`).slice(0, 32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');

export async function ingest(text, title) {
  const source = title || `pasted-${sha(text).slice(0, 8)}`;
  const chunks = chunkText(text);
  const ids = chunks.map((c) => pointId(source, c.text));
  await ensureCollection();

  // Reuse stored vectors for unchanged chunks so they cost no embedding tokens
  const found = await qdrant('/points', 'POST', { ids, with_vector: true, with_payload: false });
  const stored = new Map(found.result.map((p) => [p.id, p.vector]));
  const fresh = ids.flatMap((id, i) => (stored.has(id) ? [] : [i]));
  const { vectors, tokens } = await embed(fresh.map((i) => chunks[i].text), 'retrieval.passage');
  fresh.forEach((i, n) => stored.set(ids[i], vectors[n]));

  await qdrant('/points?wait=true', 'PUT', {
    points: chunks.map((c, i) => ({ id: ids[i], vector: stored.get(ids[i]), payload: { source, title: source, ...c } })),
  });
  // Remove chunks left over from an older version of this source
  await qdrant('/points/delete?wait=true', 'POST', {
    filter: { must: [{ key: 'source', match: { value: source } }], must_not: [{ has_id: ids }] },
  });

  return { source, chunks: chunks.length, embedded: fresh.length, embeddingTokens: tokens };
}
