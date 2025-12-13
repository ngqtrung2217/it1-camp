// This file must be loaded FIRST to initialize environment variables
import { config } from "dotenv";
import { resolve } from "path";
import { existsSync } from "fs";

const envLocalPath = resolve(__dirname, "../.env.local");
const envPath = resolve(__dirname, "../.env");

if (existsSync(envLocalPath)) {
  const result = config({ path: envLocalPath });
  if (result.error) {
    console.error("[Preload] Error loading .env.local:", result.error);
  }
}

if (existsSync(envPath)) {
  const result = config({ path: envPath });
  if (result.error) {
    console.error("[Preload] Error loading .env:", result.error);
  }
}

console.log("[Preload] Environment variables loaded");
