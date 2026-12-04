const dotenv = require('dotenv');
const Joi = require('joi');

dotenv.config();

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(5000),
  APP_NAME: Joi.string().default('TestIT'),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),
  MONGODB_URI: Joi.string().required(),
  REDIS_ENABLED: Joi.boolean().default(false),
  REDIS_URL: Joi.string().default('redis://127.0.0.1:6379'),
  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_EXPIRES: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES: Joi.string().default('7d'),
  GOOGLE_CLIENT_ID: Joi.string().allow('').default(''),
  GOOGLE_CLIENT_SECRET: Joi.string().allow('').default(''),
  LIVEKIT_API_KEY: Joi.string().default('devkey'),
  LIVEKIT_API_SECRET: Joi.string().default('secret'),
  LIVEKIT_URL: Joi.string().default('ws://localhost:7880'),
  LLM_API_KEY: Joi.string().allow('').default(''),
  LLM_MODEL: Joi.string().default('gemini-2.5-flash'),
  STT_API_KEY: Joi.string().allow('').default(''),
  TTS_API_KEY: Joi.string().allow('').default(''),
  CLOUDINARY_CLOUD_NAME: Joi.string().allow('').default(''),
  CLOUDINARY_API_KEY: Joi.string().allow('').default(''),
  CLOUDINARY_API_SECRET: Joi.string().allow('').default(''),
  SANDBOX_TIMEOUT_MS: Joi.number().default(5000)
}).unknown();

const { value: env, error } = envSchema.validate(process.env);
if (error) {
  throw new Error(`Environment validation error: ${error.message}`);
}

module.exports = env;
