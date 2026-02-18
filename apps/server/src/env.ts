import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  WS_PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  REDIS_URL: z.string().url().optional(),
  DATA_DIR: z.string().default("./data"),
});

export type ServerEnv = z.infer<typeof envSchema>;

function validateEnv(): ServerEnv {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error("❌ Invalid server environment variables:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid server environment variables");
  }

  return parsed.data;
}

export const env = validateEnv();
