const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const env = require('./config/env');
const { apiLimiter } = require('./middlewares/rateLimiter.middleware');
const { errorMiddleware } = require('./middlewares/error.middleware');

const authRoutes = require('./routes/auth.routes');
const profileRoutes = require('./routes/profile.routes');
const candidateRoutes = require('./routes/candidate.routes');
const interviewRoutes = require('./routes/interview.routes');
const sessionRoutes = require('./routes/session.routes');
const recruiterRoutes = require('./routes/recruiter.routes');
const webhookRoutes = require('./routes/webhook.routes');

const app = express();
const localFrontendOrigins = [
  env.FRONTEND_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002'
];

// Security Middlewares
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || localFrontendOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
  })
);
app.use(cookieParser());

// Webhooks route before JSON parser for raw signature verification
app.use('/api/webhooks', webhookRoutes);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize());
app.use(hpp());
app.use('/api', apiLimiter);

// Health Check Endpoint (Used by Pre-Interview Check-in network ping)
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', app: env.APP_NAME, timestamp: new Date().toISOString() });
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/recruiter', recruiterRoutes);

// Global Error Handler
app.use(errorMiddleware);

module.exports = app;
