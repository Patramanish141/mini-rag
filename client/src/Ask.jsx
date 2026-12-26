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

  function showSource(n) {
    const el = document.getElementById(`source-${n}`);
    el.open = true;
    el.querySelector('summary').focus();
    el.scrollIntoView({ block: 'nearest' });
  }

  const total = data && Object.values(data.ms).reduce((a, b) => a + b, 0);

  return (
    <section>
      <h2>Ask a question</h2>
      <label htmlFor="q">Question</label>
      <input id="q" value={question} placeholder="Ask about your documents"
        onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} />
      <button onClick={ask} disabled={busy || !question.trim()}>{busy ? 'Asking…' : 'Ask'}</button>
      <p role="alert">{error}</p>

      {data && (
        <>
          <h3>Answer</h3>
          <p className="answer">
            {data.answer.split(/(\[\d+\])/).map((part, i) => {
              const n = Number(part.match(/^\[(\d+)\]$/)?.[1]);
              return data.sources.some((s) => s.n === n)
                ? <button key={i} className="cite" onClick={() => showSource(n)} aria-label={`Show source ${n}`}>{part}</button>
                : part;
            })}
          </p>
          <dl className="stats">
            <div><dt>Time</dt><dd>{(total / 1000).toFixed(1)} s</dd></div>
            <div><dt>Estimated cost</dt><dd>${data.cost.toFixed(5)}</dd></div>
            <div><dt>OpenAI tokens</dt><dd>{data.tokens.input} in, {data.tokens.output} out</dd></div>
            <div><dt>Jina tokens</dt><dd>{data.tokens.jina}</dd></div>
          </dl>
          <p className="meta">
            Embed {data.ms.embed} ms, search {data.ms.search} ms, rerank {data.ms.rerank} ms, answer {data.ms.answer} ms
          </p>
          <h3>Sources</h3>
          <p className="meta">{data.retrieved} chunks retrieved, {data.sources.length} kept after reranking.</p>
          {data.sources.map((s) => (
            <details key={s.n} id={`source-${s.n}`} open={data.answer.includes(`[${s.n}]`)}>
              <summary>
                [{s.n}] {s.title}{s.section && `, ${s.section}`} (chunk {s.position + 1}, search rank {s.searchRank},
                score {s.score.toFixed(2)})
              </summary>
              <p className="passage">{s.text}</p>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
