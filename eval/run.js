// Usage: npm run eval -- https://your-app.onrender.com
import { readFile, writeFile } from 'node:fs/promises';

const base = (process.argv[2] || 'http://localhost:3000').replace(/\/+$/, '');
const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');

async function post(path, body, attempt = 1) {
  const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const raw = await res.text();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    // Not from our API: usually the host waking up, restarting or failing
    const title = raw.match(/<title>(.*?)<\/title>|<pre>(.*?)<\/pre>/is);
    const info = `HTTP ${res.status} ${title?.[1] ?? title?.[2] ?? raw.slice(0, 200)}`;
    if (attempt < 3 && res.status >= 500) {
      console.log(`${path}: ${info}. Retrying in 30 s…`);
      await new Promise((r) => setTimeout(r, 30_000));
      return post(path, body, attempt + 1);
    }
    throw new Error(`${path}: ${info}`);
  }
  if (!res.ok) throw new Error(`${path}: ${data.error}`);
  return data;
}

const doc = await post('/api/documents', { title: 'backend-system-design', text: await read('./rag_test_document.txt') });
console.log(`Document ready: ${doc.chunks} chunks`);

const gold = JSON.parse(await read('./gold.json'));
const rows = [];
let passed = 0, answerable = 0, hits = 0, precision = 0;

for (const [i, g] of gold.entries()) {
  // Pause so the reranker stays under Jina's tokens-per-minute limit
  await new Promise((r) => setTimeout(r, 15_000));
  const r = await post('/api/query', { question: g.q });
  let ok, retrieval = '-';
  if (g.evidence) {
    const relevant = r.sources.filter((s) => flat(s.text).includes(g.evidence));
    const cited = relevant.some((s) => r.answer.includes(`[${s.n}]`));
    ok = cited && g.must.every((m) => new RegExp(m, 'i').test(r.answer));
    answerable++;
    hits += relevant.length > 0;
    precision += relevant.length / (r.sources.length || 1);
    retrieval = relevant.length ? `hit at [${relevant[0].n}]` : 'miss';
  } else {
    ok = r.answer.startsWith("I can't answer that");
  }
  passed += ok;
  console.log(`\nQ${i + 1}: ${g.q}\nExpected: ${g.expected}\nGot: ${r.answer}\n${ok ? 'PASS' : 'FAIL'}`);
  rows.push(`| ${i + 1} | ${g.q} | ${g.expected} | ${retrieval} | ${ok ? 'Pass' : 'Fail'} |`);
}

const report = `Run on ${new Date().toISOString().slice(0, 10)} against ${base}.

| # | Question | Expected answer | Evidence in top 4 | Result |
|---|---|---|---|---|
${rows.join('\n')}

- Success rate: ${passed}/${gold.length}
- Recall@4 (answerable questions whose evidence was retrieved): ${hits}/${answerable}
- Mean precision@4 (share of kept chunks containing the evidence): ${(precision / answerable).toFixed(2)}. Each question has one key passage, so this is low by design.

A pass needs the key terms and a citation to the chunk holding the evidence; the unanswerable question passes if the app declines. This is a keyword check on a very small set, so read the answers too.`;

const readme = await read('../README.md');
const marked = /(<!-- eval:start -->)[\s\S]*(<!-- eval:end -->)/;
await writeFile(new URL('../README.md', import.meta.url), readme.replace(marked, (_, a, b) => `${a}\n${report}\n${b}`));
console.log(`\n${passed}/${gold.length} passed. Results written to README.md`);