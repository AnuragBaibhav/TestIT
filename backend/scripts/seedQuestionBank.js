const mongoose = require('mongoose');
const env = require('../src/config/env');
const Question = require('../src/models/Question');
const { generateEmbedding } = require('../src/integrations/llmClient');

const INITIAL_QUESTIONS = [
  {
    title: 'Distributed API Rate Limiter',
    prompt: 'Explain how you would design a rate limiter for a public API using Redis.',
    category: 'concepts',
    difficulty: 3,
    skills: ['Node.js', 'Redis', 'System design']
  },
  {
    title: 'Two Sum',
    prompt: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    category: 'coding',
    difficulty: 2,
    skills: ['JavaScript', 'Python', 'Algorithms'],
    constraints: ['2 <= nums.length <= 10^4', 'Only one valid answer exists.', 'Target O(n) time complexity.'],
    testCases: [
      { input: '[2,7,11,15], 9', expected: '[0,1]' },
      { input: '[3,2,4], 6', expected: '[1,2]' },
      { input: '[3,3], 6', expected: '[0,1]' }
    ],
    hints: ['Use a hash map to store visited numbers and their indices.']
  },
  {
    title: 'Engineering Trade-off Resolution',
    prompt: 'Tell me about a time you had to ship a feature under a tight deadline and made an architectural trade-off.',
    category: 'behavioral',
    difficulty: 3,
    skills: ['Communication', 'Ownership']
  }
];

async function seed() {
  await mongoose.connect(env.MONGODB_URI);
  await Question.deleteMany({});
  for (const q of INITIAL_QUESTIONS) {
    q.embedding = await generateEmbedding(`${q.title} ${q.prompt} ${q.skills.join(' ')}`);
    await Question.create(q);
  }
  console.log('Seeded TestIT Question Bank successfully.');
  process.exit(0);
}

seed();
