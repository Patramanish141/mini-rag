import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('Checking the server…');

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
        <label htmlFor="doc">Document text</label>
        <textarea id="doc" rows="8" placeholder="Paste text here" />
        <button disabled>Add document</button>
      </section>

      <section>
        <label htmlFor="q">Question</label>
        <input id="q" placeholder="Ask about the document" />
        <button disabled>Ask</button>
      </section>
    </main>
  );
}
