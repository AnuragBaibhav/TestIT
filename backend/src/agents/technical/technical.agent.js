const { evaluateAndFollowUp } = require('./technical.tools');

class TechnicalAgent {
  async handleTurn({ question, answer, difficulty }) {
    const result = await evaluateAndFollowUp({ question, answer, difficulty });
    return {
      agent: 'TECHNICAL',
      scores: {
        correctness: result.correctness ?? 80,
        depth: result.depth ?? 78,
        clarity: result.clarity ?? 84,
        communication: result.communication ?? 76
      },
      evidenceQuote: result.evidenceQuote || answer.slice(0, 120),
      nextQuestion:
        result.nextQuestion ||
        'How would you scale that service if traffic spiked 10x in under a minute?'
    };
  }
}

module.exports = new TechnicalAgent();
