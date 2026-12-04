const { synthesizeSpeech } = require('../integrations/ttsClient');

async function speakAgentPrompt(text) {
  return synthesizeSpeech(text);
}

module.exports = { speakAgentPrompt };
