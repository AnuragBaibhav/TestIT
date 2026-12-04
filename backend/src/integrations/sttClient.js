const env = require('../config/env');

async function transcribeAudioChunk(audioBuffer) {
  if (!env.STT_API_KEY || !audioBuffer) {
    return { text: '', confidence: 1.0 };
  }
  const response = await fetch('https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true', {
    method: 'POST',
    headers: {
      Authorization: `Token ${env.STT_API_KEY}`,
      'Content-Type': 'audio/webm'
    },
    body: audioBuffer
  });
  const data = await response.json();
  const transcript = data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
  return { text: transcript, confidence: 0.98 };
}

module.exports = { transcribeAudioChunk };
