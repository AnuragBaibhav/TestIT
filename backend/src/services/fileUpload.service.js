const pdfParse = require('pdf-parse');
const { uploadBuffer } = require('../integrations/storageClient');
const { generateEmbedding } = require('../integrations/llmClient');

async function processAndUploadResume(file) {
  let extractedText = '';
  try {
    const parsed = await pdfParse(file.buffer);
    extractedText = (parsed.text || '').trim().slice(0, 15000);
  } catch {
    extractedText = file.originalname;
  }

  const embedding = await generateEmbedding(extractedText);
  const uploaded = await uploadBuffer({
    buffer: file.buffer,
    fileName: file.originalname,
    mimeType: file.mimetype || 'application/pdf',
    folder: 'testit/resumes',
    resourceType: 'raw'
  });

  return {
    url: uploaded.url,
    fileName: file.originalname,
    size: file.size,
    extractedText,
    embedding,
    uploadedAt: new Date()
  };
}

async function processAndUploadAvatar(file) {
  const uploaded = await uploadBuffer({
    buffer: file.buffer,
    fileName: file.originalname,
    mimeType: file.mimetype || 'image/png',
    folder: 'testit/avatars',
    resourceType: 'image'
  });
  return uploaded.url;
}

module.exports = { processAndUploadResume, processAndUploadAvatar };
