/**
 * Centralized config from .env.
 * Validates required vars at startup.
 */

function getEnv(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === "") {
    throw new Error(`Missing required env: ${key}`);
  }
  return value;
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined || value === "") return defaultValue;
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) throw new Error(`Invalid number for env: ${key}`);
  return n;
}

const oneDayMs = 24 * 60 * 60 * 1000;

/** Comma-separated origins, or "*" (with credentials we must reflect a specific origin). */
const corsOriginRaw = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const corsOrigins = corsOriginRaw === "*" ? ["*"] : corsOriginRaw.split(",").map((o) => o.trim());

export const config = {
  port: getEnvNumber("PORT", 5000),
  mongoUri: getEnv("MONGO_URI"),
  corsOrigin: corsOriginRaw,
  corsOrigins,
  sessionSecret: process.env.SESSION_SECRET ?? "dev-secret-change-in-production",
  sessionMaxAgeMs: process.env.SESSION_MAX_AGE_MS
    ? parseInt(process.env.SESSION_MAX_AGE_MS, 10)
    : oneDayMs,
} as const;
