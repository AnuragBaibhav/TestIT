const { evaluateBehavioralResponse } = require('./behavioral.tools');

class BehavioralAgent {
  async handleTurn({ question, answer }) {
    const res = await evaluateBehavioralResponse({ question, answer });
    return {
      agent: 'BEHAVIORAL',
      scores: {
        correctness: res.correctness ?? 82,
        depth: res.depth ?? 75,
        clarity: res.clarity ?? 86,
        communication: res.communication ?? 85
      },
      evidenceQuote: res.evidenceQuote || answer.slice(0, 120),
      nextQuestion:
        res.nextQuestion ||
        'Tell me about a time you disagreed with a teammate on an engineering trade-off.'
    };
  }
}

module.exports = new BehavioralAgent();
