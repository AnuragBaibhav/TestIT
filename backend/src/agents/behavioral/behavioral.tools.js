const { generateAgentResponse } = require('../../integrations/llmClient');
const { BEHAVIORAL_SYSTEM } = require('../shared/promptTemplates');

async function evaluateBehavioralResponse({ question, answer }) {
  return generateAgentResponse({
    systemPrompt: BEHAVIORAL_SYSTEM,
    userPrompt: `Question: ${question}\nAnswer: ${answer}`,
    jsonMode: true
  });
}

module.exports = { evaluateBehavioralResponse };
