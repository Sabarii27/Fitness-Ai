import { existsSync } from "node:fs";
import { z } from "zod";

if (existsSync(".env")) process.loadEnvFile();

export const env = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().startsWith("mongodb"),
  JWT_SECRET: z.string().min(32),
  CLIENT_URL: z.url().default("http://localhost:5173"),
  NODE_ENV: z.string().default("development"),
  GEMINI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("gemini-helium"),
}).parse(process.env);
