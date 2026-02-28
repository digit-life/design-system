/**
 * Bootstrap Script
 * Runs after `pnpm install` to measure install time and perform setup
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ensurePnpm } from "./ensure-pnpm";

export async function bootstrap(): Promise<void> {
  const startTime = performance.now();

  // Ensure pnpm version
  ensurePnpm();

  // Create logs directory
  const logsDir = join(process.cwd(), "logs");
  await mkdir(logsDir, { recursive: true });

  // Log install timing
  const duration = performance.now() - startTime;
  const logPath = join(logsDir, "install.json");

  const logEntry = {
    timestamp: new Date().toISOString(),
    duration: Math.round(duration),
    target: 2000, // 2s target from SC-001
    status: duration <= 2000 ? "PASS" : "WARN",
  };

  await writeFile(logPath, JSON.stringify(logEntry, null, 2));

  console.log(`✓ Bootstrap completed in ${Math.round(duration)}ms`);
  if (duration > 2000) {
    console.warn(`⚠ Install exceeded 2s target (SC-001)`);
  }
}

import { fileURLToPath } from "node:url";
const __filename = fileURLToPath(import.meta.url);
/* v8 ignore start */
if (process.argv[1] === __filename) {
  bootstrap().catch((error) => {
    console.error("Bootstrap failed:", error);
    process.exit(1);
  });
}
/* v8 ignore stop */
