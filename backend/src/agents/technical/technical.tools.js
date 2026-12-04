const { generateAgentResponse } = require('../../integrations/llmClient');
const { TECHNICAL_SYSTEM } = require('../shared/promptTemplates');

async function evaluateAndFollowUp({ question, answer, difficulty = 3 }) {
  const userPrompt = `Question (Difficulty ${difficulty}/5): ${question}\nCandidate Answer:
${answer}`;
  return generateAgentResponse({
    systemPrompt: TECHNICAL_SYSTEM,
    userPrompt,
    jsonMode: true
  });
}

module.exports = { evaluateAndFollowUp };
