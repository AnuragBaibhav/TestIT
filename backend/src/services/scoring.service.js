const RubricScore = require('../models/RubricScore');
const Session = require('../models/Session');

async function recordRubricScore({ sessionId, questionIndex, agentType, scores, evidenceQuote, timestamp }) {
  return RubricScore.create({
    sessionId,
    questionIndex,
    agentType,
    correctness: scores.correctness,
    depth: scores.depth,
    clarity: scores.clarity,
    communication: scores.communication,
    evidenceQuote,
    evidenceTimestamp: timestamp || new Date().toISOString().slice(11, 16)
  });
}

function getRatingScore(ratings, category) {
  const found = (ratings || []).find((r) => r.category === category);
  return found ? Math.round((found.score / 10) * 100) : null;
}

async function aggregateSessionScores(sessionId) {
  const [scores, session] = await Promise.all([
    RubricScore.find({ sessionId }),
    Session.findById(sessionId)
  ]);

  const submissions = session?.codeSubmissions || [];
  const ratings = session?.examinerRatings || [];
  const transcript = session?.transcript || [];
  const candidateTurns = transcript.filter((t) => t.speaker === 'candidate');

  // Compute coding accuracy from actual submissions
  let codingPct = null;
  let codingEvidence = 'No code submissions recorded yet.';
  if (submissions.length > 0) {
    const totalPassed = submissions.reduce((sum, s) => sum + (s.passedCount || 0), 0);
    const totalCases = submissions.reduce((sum, s) => sum + (s.totalCount || 0), 0);
    codingPct = totalCases > 0 ? Math.round((totalPassed / totalCases) * 100) : 0;
    const latest = submissions[submissions.length - 1];
    codingEvidence = `${submissions.length} code submission(s); latest in ${latest.language} passed ${latest.passedCount}/${latest.totalCount} test cases.`;
  }

  // Extract real examiner ratings (scaled 1-10 -> 0-100)
  const exProblem = getRatingScore(ratings, 'problem_solving');
  const exQuality = getRatingScore(ratings, 'code_quality');
  const exComm = getRatingScore(ratings, 'communication');
  const exDepth = getRatingScore(ratings, 'technical_knowledge');
  const exTime = getRatingScore(ratings, 'time_management');

  const avg = (key) =>
    scores.length > 0
      ? Math.round(scores.reduce((acc, s) => acc + (s[key] || 0), 0) / scores.length)
      : null;

  const rubricCorrectness = avg('correctness');
  const rubricDepth = avg('depth');
  const rubricClarity = avg('clarity');
  const rubricComm = avg('communication');

  const correctness =
    exProblem !== null && codingPct !== null
      ? Math.round((exProblem + codingPct) / 2)
      : exProblem ?? codingPct ?? rubricCorrectness ?? 0;

  const depth =
    exDepth !== null && exQuality !== null
      ? Math.round((exDepth + exQuality) / 2)
      : exDepth ?? exQuality ?? rubricDepth ?? codingPct ?? 0;

  const clarity =
    exQuality ?? rubricClarity ?? exTime ?? codingPct ?? 0;

  const communication =
    exComm ??
    rubricComm ??
    (candidateTurns.length > 0 ? Math.min(100, 40 + candidateTurns.length * 15) : 0);

  const activeDimensions = [correctness, depth, clarity, communication].filter((v) => v > 0);
  const overallScore =
    activeDimensions.length > 0
      ? Math.round(activeDimensions.reduce((a, b) => a + b, 0) / activeDimensions.length)
      : 0;

  return {
    overallScore,
    skills: [
      {
        name: 'Correctness',
        score: correctness,
        evidence:
          exProblem !== null
            ? `Examiner Problem Solving: ${Math.round(exProblem / 10)}/10. ${codingEvidence}`
            : codingEvidence,
        timestamp: scores[0]?.evidenceTimestamp || ''
      },
      {
        name: 'Technical Depth',
        score: depth,
        evidence:
          exDepth !== null
            ? `Examiner rated Technical Depth ${Math.round(exDepth / 10)}/10.`
            : scores[0]?.evidenceQuote || (submissions.length > 0 ? 'Evaluated from submitted solution structure.' : 'Awaiting technical assessment.'),
        timestamp: ''
      },
      {
        name: 'Code Quality & Clarity',
        score: clarity,
        evidence:
          exQuality !== null
            ? `Examiner rated Code Quality ${Math.round(exQuality / 10)}/10.`
            : scores[0]?.evidenceQuote || (submissions.length > 0 ? `Latest language: ${submissions[submissions.length - 1].language}.` : 'No code evaluated yet.'),
        timestamp: ''
      },
      {
        name: 'Communication',
        score: communication,
        evidence:
          exComm !== null
            ? `Examiner rated Communication ${Math.round(exComm / 10)}/10.`
            : candidateTurns.length > 0
              ? `${candidateTurns.length} candidate response(s) recorded in transcript.`
              : 'No verbal/text responses recorded in transcript.',
        timestamp: candidateTurns[0]?.timestamp || ''
      }
    ]
  };
}

module.exports = { recordRubricScore, aggregateSessionScores };
