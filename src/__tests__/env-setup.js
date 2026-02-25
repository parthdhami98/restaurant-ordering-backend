/**
 * Runs before any test file. Ensures required env vars exist so config/env.ts does not throw.
 */
process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/test";
process.env.PORT = process.env.PORT || "5000";
