async function exportCandidateReportToATS(report) {
  return {
    exported: true,
    externalId: `ats_${report._id || Date.now()}`,
    exportedAt: new Date().toISOString()
  };
}

module.exports = { exportCandidateReportToATS };
