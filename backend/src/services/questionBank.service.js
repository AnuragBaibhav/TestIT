const Question = require('../models/Question');

async function findAdaptiveQuestion({ skills = [], difficulty = 3, category = 'concepts', queryVector }) {
  if (Array.isArray(queryVector) && queryVector.length > 0) {
    try {
      const results = await Question.aggregate([
        {
          $vectorSearch: {
            index: 'question_vector_index',
            path: 'embedding',
            queryVector,
            numCandidates: 25,
            limit: 3
          }
        }
      ]);
      if (results.length > 0) return results[0];
    } catch {
      // Fallback to standard indexed query if Atlas vector index is still building
    }
  }

  const filter = { category, difficulty };
  if (skills.length > 0) filter.skills = { $in: skills };
  return (await Question.findOne(filter)) || (await Question.findOne({ category }));
}

module.exports = { findAdaptiveQuestion };
