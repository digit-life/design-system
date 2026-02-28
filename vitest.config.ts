import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["**/*.test.ts", "**/__tests__/**/*.ts"],
    exclude: [
      "**/node_modules/**",
      "dist/**",
      "storybook-static/**",
      "apps/web/storybook-static/**",
      "apps/web/.storybook/tests/**",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: [
        "apps/web/lib/**/*.ts",
        "packages/utils/**/*.ts",
        "scripts/build-registry.ts",
        "scripts/ensure-pnpm.ts",
        "scripts/ensure-bun.ts",
        "scripts/bootstrap.ts",
        "scripts/check.ts",
        "scripts/audit.ts",
        "scripts/dev-check.ts",
        "scripts/measure-storybook-dev.ts",
        "scripts/validate-quickstart.ts",
      ],
      exclude: [
        "node_modules/",
        "dist/",
        "**/*.config.ts",
        "**/*.d.ts",
        "**/*.test.ts",
        "**/__tests__/**",
        "apps/web/lib/registry-schema.ts",
      ],
      thresholds: {
        lines: 100,
        functions: 100,
        branches: 100,
        statements: 100,
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./apps/web"),
    },
  },
});
