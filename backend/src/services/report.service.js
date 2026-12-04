const Report = require('../models/Report');
const Session = require('../models/Session');
const IntegrityLog = require('../models/IntegrityLog');
const { aggregateSessionScores } = require('./scoring.service');
const { runCounterfactualBiasAudit } = require('./biasAudit.service');

async function generateOrGetReport(sessionId, candidateId, { forceRefresh = false } = {}) {
  const existing = await Report.findOne({ sessionId });
  if (existing && !forceRefresh) return existing;

  const [{ overallScore, skills }, logs, session] = await Promise.all([
    aggregateSessionScores(sessionId),
    IntegrityLog.find({ sessionId }),
    Session.findById(sessionId)
  ]);

  const integritySummary = {
    tabSwitches: logs.filter((l) => l.eventType === 'tabSwitches' || l.eventType === 'blurEvents').length,
    pasteEvents: logs.filter((l) => l.eventType === 'pasteEvents').length,
    extraVoices: logs.filter((l) => l.eventType === 'extraVoices').length
  };

  const biasAudit = await runCounterfactualBiasAudit({ overallScore, skills });

  // Respect explicit examiner decision if recorded, else compute from actual score
  const explicit = session?.recruiterDecision?.decision;
  const recommendation =
    explicit && ['HIRE', 'HOLD', 'NO_HIRE'].includes(explicit)
      ? explicit
      : overallScore >= 75
        ? 'HIRE'
        : overallScore >= 50
          ? 'HOLD'
          : 'NO_HIRE';

  const strengths = [];
  const improvements = [];

  const submissions = session?.codeSubmissions || [];
  if (submissions.length > 0) {
    const best = submissions.reduce((a, b) => ((b.passedCount || 0) >= (a.passedCount || 0) ? b : a));
    if (best.totalCount > 0 && best.passedCount === best.totalCount) {
      strengths.push(`Passed all ${best.passedCount}/${best.totalCount} automated test cases (${best.language}).`);
    } else if (best.totalCount > 0) {
      improvements.push(`Passed ${best.passedCount}/${best.totalCount} test cases in ${best.language}; review edge-case failures.`);
    }
  } else {
    improvements.push('No coding test-case submissions were completed during this session.');
  }

  for (const r of session?.examinerRatings || []) {
    if (r.score >= 8) {
      strengths.push(`Strong examiner rating in ${r.category.replace(/_/g, ' ')} (${r.score}/10).`);
    } else if (r.score <= 5) {
      improvements.push(`Improve ${r.category.replace(/_/g, ' ')} (examiner scored ${r.score}/10).`);
    }
  }

  if (integritySummary.tabSwitches > 0 || integritySummary.pasteEvents > 0) {
    improvements.push(
      `Proctor recorded ${integritySummary.tabSwitches} tab switch(es) and ${integritySummary.pasteEvents} paste event(s).`
    );
  } else if (submissions.length > 0 || (session?.transcript?.length || 0) > 0) {
    strengths.push('Maintained clean focus throughout the session with zero integrity flags.');
  }

  if (strengths.length === 0) {
    strengths.push('Session completed and recorded for review.');
  }
  if (improvements.length === 0) {
    improvements.push('Continue practicing timed algorithmic explanations and edge-case verification.');
  }

  const targetCandidateId = candidateId || session?.candidateId;

  if (existing) {
    existing.overallScore = overallScore;
    existing.recommendation = recommendation;
    existing.skills = skills;
    existing.strengths = strengths;
    existing.improvements = improvements;
    existing.integritySummary = integritySummary;
    existing.biasAudit = biasAudit;
    await existing.save();
    return existing;
  }

  if (!targetCandidateId) {
    return {
      sessionId,
      overallScore,
      recommendation,
      skills,
      strengths,
      improvements,
      integritySummary,
      biasAudit
    };
  }

  return Report.create({
    sessionId,
    candidateId: targetCandidateId,
    overallScore,
    recommendation,
    skills,
    strengths,
    improvements,
    integritySummary,
    biasAudit
  });
}

module.exports = { generateOrGetReport };
