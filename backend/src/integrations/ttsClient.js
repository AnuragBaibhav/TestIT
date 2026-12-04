const env = require('../config/env');

async function synthesizeSpeech(text) {
  if (!env.TTS_API_KEY) {
    return { audioBase64: null, text };
  }
  const response = await fetch('https://api.deepgram.com/v1/speak?model=aura-asteria-en', {
    method: 'POST',
    headers: {
      Authorization: `Token ${env.TTS_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text })
  });
  const arrayBuffer = await response.arrayBuffer();
  return {
    audioBase64: Buffer.from(arrayBuffer).toString('base64'),
    text
  };
}

module.exports = { synthesizeSpeech };
