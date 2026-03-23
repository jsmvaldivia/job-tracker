import { defineConfig } from "drizzle-kit";
// @ts-ignore — runs in Node/Bun via drizzle-kit, not in Workers
import { readFileSync } from "node:fs";

function loadDevVars(): Record<string, string> {
  try {
    const content = readFileSync(".dev.vars", "utf-8");
    const vars: Record<string, string> = {};
    for (const line of content.split("\n")) {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) vars[match[1].trim()] = match[2].trim();
    }
    return vars;
  } catch {
    return {};
  }
}

const vars = loadDevVars();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "turso",
  dbCredentials: {
    url: vars.TURSO_DATABASE_URL ?? process.env.TURSO_DATABASE_URL!,
    authToken: vars.TURSO_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN,
  },
});
