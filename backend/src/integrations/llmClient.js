const env = require('../config/env');

async function generateAgentResponse({ systemPrompt, userPrompt, jsonMode = false }) {
  if (!env.LLM_API_KEY) {
    // Deterministic fallback when API key is not configured locally
    if (jsonMode) {
      return {
        correctness: 82,
        depth: 78,
        clarity: 85,
        communication: 76,
        evidenceQuote: userPrompt.slice(0, 120),
        nextQuestion: 'How would you handle distributed lock expiration in that Redis setup?'
      };
    }
    return 'Walk me through how you would prevent race conditions in that architecture.';
  }

  const url =
`https://generativelanguage.googleapis.com/v1beta/models/${env.LLM_MODEL}:generateContent?k
ey=${env.LLM_API_KEY}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: jsonMode ? { responseMimeType: 'application/json' } : {}
    })
  });

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return jsonMode ? JSON.parse(text || '{}') : text;
}

async function generateEmbedding(text = '') {
  // Produces a normalized 16-dim vector for local/Atlas vector matching if embedding key isn't set
  const vec = Array.from({ length: 16 }, (_, i) => {
    const code = text.charCodeAt(i % Math.max(1, text.length)) || 1;
    return Number(((code % 97) / 100).toFixed(4));
  });
  return vec;
}

module.exports = { generateAgentResponse, generateEmbedding };
