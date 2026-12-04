const { transcribeAudioChunk } = require('../integrations/sttClient');

async function processAudioChunk(buffer) {
  return transcribeAudioChunk(buffer);
}

module.exports = { processAudioChunk };
