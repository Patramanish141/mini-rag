import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  openaiKey: process.env.OPENAI_API_KEY,
  llmModel: process.env.LLM_MODEL || 'gpt-6-luna',
  jinaKey: process.env.JINA_API_KEY,
  qdrantUrl: process.env.QDRANT_URL,
  qdrantKey: process.env.QDRANT_API_KEY,
  // Limits that keep token use low
  topK: 20,
  topN: 4,
  minScore: 0.05,
  maxAnswerTokens: 800,
  maxUploadChars: 100_000,
};
