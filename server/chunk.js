import { countTokens } from 'gpt-tokenizer';

const MIN = 800, MAX = 1000, OVERLAP = 120; // tokens (counted with gpt-tokenizer, an estimate for Jina)

// How good is a break before words[i]? 3 heading, 2 paragraph, 1 sentence, 0 mid-sentence
function breakScore(words, i) {
  const next = words[i].text, prev = words[i - 1].text;
  if (/\n(#{1,6}|SECTION)$/.test(next)) return 3;
  if (/^\s*\n\s*\n/.test(next)) return 2;
  return /[.!?]["')\]]?$/.test(prev) ? 1 : 0;
}

export function chunkText(text) {
  let offset = 0;
  const words = [...text.matchAll(/\s*\S{1,500}/g)].map((m) => {
    const w = { text: m[0], start: m.index, tokens: countTokens(m[0]), offset };
    offset += w.tokens;
    return w;
  });
  const headings = [...text.matchAll(/^(?:#{1,6}\s+|(?=SECTION \d+:))(.+)$/gm)];
  const chunks = [];
  let start = 0;

  while (start < words.length) {
    let end = start, total = 0, cut = 0, best = -1;
    while (end < words.length && total + words[end].tokens <= MAX) {
      total += words[end].tokens;
      end++;
      if (end < words.length && total >= MIN) {
        const score = breakScore(words, end);
        if (score >= best) { best = score; cut = end; }
      }
    }
    if (end === words.length || !cut) cut = end;

    const last = words[cut - 1];
    const charStart = words[start].start;
    const charEnd = last.start + last.text.length;
    const firstContent = charStart + words[start].text.search(/\S/);
    chunks.push({
      text: text.slice(charStart, charEnd).trim(),
      section: headings.filter((h) => h.index <= firstContent).at(-1)?.[1].trim() ?? '',
      position: chunks.length,
      charStart,
      charEnd,
      tokenStart: words[start].offset,
      tokens: last.offset + last.tokens - words[start].offset,
    });
    if (cut === words.length) break;

    let next = cut, back = 0;
    while (next > start + 1 && back < OVERLAP) back += words[--next].tokens;
    start = next;
  }
  return chunks;
}
