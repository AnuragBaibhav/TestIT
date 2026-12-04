const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Interview = require('../src/models/Interview');
const Session = require('../src/models/Session');
const Question = require('../src/models/Question');
const Report = require('../src/models/Report');

async function createIndexes() {
  await mongoose.connect(env.MONGODB_URI);
  await Promise.all([
    User.syncIndexes(),
    Interview.syncIndexes(),
    Session.syncIndexes(),
    Question.syncIndexes(),
    Report.syncIndexes()
  ]);
  console.log('All Mongoose indexes synced.');
  await mongoose.disconnect();
}

createIndexes().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
