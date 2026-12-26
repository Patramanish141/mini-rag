import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('Checking the server…');

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function loadFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setText(await file.text());
    setTitle(file.name);
  }

  async function addDocument() {
    setBusy(true);
    setNote('Adding the document…');
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, title }),
      });
      const d = await res.json();
      setNote(res.ok
        ? `Added "${d.source}": ${d.chunks} chunks (${d.embedded} newly embedded, ${d.embeddingTokens} tokens) in ${(d.ms / 1000).toFixed(1)} s`
        : d.error);
    } catch {
      setNote('Could not add the document. Try again.');
    }
    setBusy(false);
  }

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then(({ configured }) => {
        const missing = Object.keys(configured).filter((k) => !configured[k]);
        setStatus(missing.length ? `Missing settings: ${missing.join(', ')}` : 'Server ready');
      })
      .catch(() => setStatus('Cannot reach the server. Reload in a minute.'));
  }, []);

  return (
    <main>
      <h1>Ask your documents</h1>
      <p role="status">{status}</p>

      <section>
        <label htmlFor="title">Title (optional)</label>
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label htmlFor="file">Text or Markdown file (optional)</label>
        <input id="file" type="file" accept=".txt,.md" onChange={loadFile} />
        <label htmlFor="doc">Document text</label>
        <textarea id="doc" rows="8" placeholder="Paste text here" value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={addDocument} disabled={busy || !text.trim()}>Add document</button>
        <p role="status">{note}</p>
      </section>

      <section>
        <label htmlFor="q">Question</label>
        <input id="q" placeholder="Ask about the document" />
        <button disabled>Ask</button>
      </section>
    </main>
  );
}
