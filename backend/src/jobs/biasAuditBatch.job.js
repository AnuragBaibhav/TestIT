const { Worker } = require('bullmq');
const redis = require('../config/redis');
const { runCounterfactualBiasAudit } = require('../services/biasAudit.service');

function startBiasAuditWorker() {
  if (!redis) return null;
  return new Worker(
    'bias-audit',
    async (job) => runCounterfactualBiasAudit(job.data),
    { connection: redis }
  );
}

module.exports = { startBiasAuditWorker };
