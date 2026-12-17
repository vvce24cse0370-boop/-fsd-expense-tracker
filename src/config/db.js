const mongoose = require('mongoose');
const env = require('./env');

async function connectDatabase(uri = env.mongodbUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = { connectDatabase };
