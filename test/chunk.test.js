import test from 'node:test';
import assert from 'node:assert';
import { chunkText } from '../server/chunk.js';

test('chunks stay in range, overlap, and keep positions', () => {
  const text = '# Intro\n\n' + 'The quick brown fox jumps over the lazy dog. '.repeat(600);
  const chunks = chunkText(text);
  assert.ok(chunks.length > 3);
  chunks.forEach((c, i) => {
    assert.ok(c.tokens <= 1000);
    assert.strictEqual(text.slice(c.charStart, c.charEnd).trim(), c.text);
    assert.strictEqual(c.section, 'Intro');
    if (i < chunks.length - 1) {
      assert.ok(c.tokens >= 800);
      const overlap = c.tokenStart + c.tokens - chunks[i + 1].tokenStart;
      assert.ok(overlap >= 100 && overlap <= 150, `overlap ${overlap}`);
    }
  });
});
