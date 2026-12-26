import { useState } from 'react';

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  async function ask() {
    if (busy || !question.trim()) return;
    setBusy(true);
    setError('');
    setData(null);
    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const body = await res.json();
      if (res.ok) setData(body);
      else setError(body.error);
    } catch {
      setError('Could not get an answer. Try again.');
    }
    setBusy(false);
  }

  const total = data && Object.values(data.ms).reduce((a, b) => a + b, 0);

  return (
    <section>
      <label htmlFor="q">Question</label>
      <input id="q" value={question} placeholder="Ask about your documents"
        onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} />
      <button onClick={ask} disabled={busy || !question.trim()}>{busy ? 'Asking…' : 'Ask'}</button>
      <p role="alert">{error}</p>

      {data && (
        <>
          <h2>Answer</h2>
          <p className="answer">{data.answer}</p>
          <p className="meta">
            {(total / 1000).toFixed(1)} s (embed {data.ms.embed} ms, search {data.ms.search} ms, rerank {data.ms.rerank} ms,
            answer {data.ms.answer} ms). OpenAI tokens: {data.tokens.input} in, {data.tokens.output} out.
            Jina tokens: {data.tokens.jina}. Estimated cost: ${data.cost.toFixed(5)}.
          </p>
          <h2>Sources</h2>
          <p className="meta">{data.retrieved} chunks retrieved, {data.sources.length} kept after reranking.</p>
          {data.sources.map((s) => (
            <details key={s.n} open={data.answer.includes(`[${s.n}]`)}>
              <summary>
                [{s.n}] {s.title}{s.section && `, ${s.section}`} (chunk {s.position + 1}, search rank {s.searchRank},
                score {s.score.toFixed(2)})
              </summary>
              <p className="answer">{s.text}</p>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
