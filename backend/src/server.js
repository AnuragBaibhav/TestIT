const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initSocketGateway } = require('./realtime/socketGateway');
const { startReportWorker } = require('./jobs/generateReport.job');
const { startBiasAuditWorker } = require('./jobs/biasAuditBatch.job');
const logger = require('./utils/logger');

async function bootstrap() {
  try {
    await connectDB();

    const server = http.createServer(app);
    initSocketGateway(server);

    // Start BullMQ background workers
    startReportWorker();
    startBiasAuditWorker();

    server.listen(env.PORT, () => {
      logger.info(`${env.APP_NAME} Backend Server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

bootstrap();
