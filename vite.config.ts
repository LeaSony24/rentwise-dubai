import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

// Load local environment values.
const localEnv = loadEnv("development", process.cwd(), "");

const serverEnvKeys = [
  "N8N_RENEWAL_WEBHOOK_URL",
  "N8N_DOCUMENT_ANALYSIS_WEBHOOK_URL",
  "N8N_NOTICE_ANALYSIS_WEBHOOK_URL",
] as const;

for (const key of serverEnvKeys) {
  if (!process.env[key] && localEnv[key]) {
    process.env[key] = localEnv[key];
  }
}

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
});