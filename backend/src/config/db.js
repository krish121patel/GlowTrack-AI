const mongoose = require("mongoose");

// Serverless-friendly: cache the connection promise on global so warm
// Vercel function invocations reuse one MongoDB connection instead of
// opening a new one per request.
let cached = global.__glowtrackMongoose;
if (!cached) cached = global.__glowtrackMongoose = { promise: null };

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set. Add it in Vercel Project Settings > Environment Variables (or backend/.env locally).");
  }
  if (!cached.promise) {
    mongoose.set("bufferCommands", false);
    cached.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 5,
      })
      .then((m) => {
        console.log("MongoDB connected:", m.connection.name);
        return m.connection;
      })
      .catch((err) => {
        cached.promise = null; // allow retry on next request
        throw err;
      });
  }
  return cached.promise;
}

module.exports = connectDB;
