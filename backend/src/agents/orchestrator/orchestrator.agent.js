const technicalAgent = require('../technical/technical.agent');
const behavioralAgent = require('../behavioral/behavioral.agent');
const { getSessionMemory, appendSessionMemory } = require('../shared/agentMemory');
const { computeNextDifficulty } = require('./orchestrator.tools');

class OrchestratorAgent {
  async processCandidateTurn({ sessionId, currentRound, question, answer }) {
    const memory = await getSessionMemory(sessionId);
    const activeAgent = currentRound === 'BEHAVIORAL' ? behavioralAgent : technicalAgent;

    const evaluation = await activeAgent.handleTurn({
      question,
      answer,
      difficulty: memory.difficulty
    });

    const vals = Object.values(evaluation.scores);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const nextDifficulty = computeNextDifficulty(memory.difficulty, avg);

    await appendSessionMemory(sessionId, {
      question,
      answer,
      scores: evaluation.scores,
      difficulty: nextDifficulty
    });

    return {
      ...evaluation,
      nextDifficulty
    };
  }
}

module.exports = new OrchestratorAgent();
