const mongoose = require('mongoose');

/**
 * Connect Express application to MongoDB using Mongoose.
 * Uses MONGODB_URI from environment variables and defaults database name to "food".
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/food';
  const dbName = process.env.DB_NAME || 'food';

  const conn = await mongoose.connect(uri, { dbName });
  console.log(
    `MongoDB connected: host=${conn.connection.host}, db=${conn.connection.name}`
  );
  return conn;
}

module.exports = connectDB;
