const { Worker } = require('bullmq');
const redis = require('../config/redis');
const { generateOrGetReport } = require('../services/report.service');
const logger = require('../utils/logger');

function startReportWorker() {
  if (!redis) return null;
  const worker = new Worker(
    'report-generation',
    async (job) => {
      const { sessionId, candidateId } = job.data;
      logger.info(`Generating report for session ${sessionId}`);
      return generateOrGetReport(sessionId, candidateId);
    },
    { connection: redis }
  );
  return worker;
}

module.exports = { startReportWorker };
