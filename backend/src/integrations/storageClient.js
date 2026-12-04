const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
  });
}

async function uploadBuffer({ buffer, fileName, mimeType = 'application/octet-stream', folder = 'testit', resourceType = 'raw' }) {
  if (!env.CLOUDINARY_API_KEY) {
    if (resourceType === 'image' && buffer) {
      return {
        url: `data:${mimeType};base64,${buffer.toString('base64')}`,
        fileName
      };
    }
    return {
      url: `/uploads/${Date.now()}_${fileName}`,
      fileName
    };
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType, public_id: `${Date.now()}_${fileName}` },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, fileName });
      }
    );
    stream.end(buffer);
  });
}

module.exports = { uploadBuffer };
