const { Queue } = require('bullmq');
const redis = require('../config/redis');

const reportQueue = redis ? new Queue('report-generation', { connection: redis }) : null;
const biasAuditQueue = redis ? new Queue('bias-audit', { connection: redis }) : null;

module.exports = { reportQueue, biasAuditQueue };
