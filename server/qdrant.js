import { config } from './config.js';
import { request } from './http.js';

export const COLLECTION = 'chunks';
export const DIMENSIONS = 1024;

export function qdrant(path, method, body) {
  return request('Qdrant', `${config.qdrantUrl.replace(/\/+$/, '')}/collections/${COLLECTION}${path}`, {
    method,
    body,
    headers: { 'api-key': config.qdrantKey },
  });
}

let ready;
export function ensureCollection() {
  ready ??= (async () => {
    const { result } = await qdrant('/exists', 'GET');
    if (!result.exists) await qdrant('', 'PUT', { vectors: { size: DIMENSIONS, distance: 'Cosine' } });
    await qdrant('/index?wait=true', 'PUT', { field_name: 'source', field_schema: 'keyword' });
  })().catch((err) => { ready = undefined; throw err; });
  return ready;
}
