import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock fs/promises before importing
vi.mock("node:fs/promises", () => ({
  readdir: vi.fn(),
  readFile: vi.fn(),
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

// Mock registry-paths to return predictable paths
vi.mock("../../apps/web/lib/registry-paths", () => ({
  getComponentRoot: vi.fn((root: string) => `/fake/components/${root}`),
}));

describe("buildRegistry", () => {
  const originalArgv = process.argv;
  const originalEnv = { ...process.env };
  const originalCwd = process.cwd;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.exit = vi.fn() as never;
    process.argv = ["node", "build-registry.ts"];
    process.cwd = () => "/fake/root";
    process.env = { ...originalEnv, NODE_ENV: "development" };
  });

  afterEach(() => {
    process.argv = originalArgv;
    process.env = originalEnv;
    process.cwd = originalCwd;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("scans directories, builds entries, and writes output files", async () => {
    const { readdir, readFile, writeFile, mkdir } = await import("node:fs/promises");
    const readdirMock = readdir as ReturnType<typeof vi.fn>;
    const readFileMock = readFile as ReturnType<typeof vi.fn>;
    const writeFileMock = writeFile as ReturnType<typeof vi.fn>;

    // ui directory has 1 component + 1 story file (story should be skipped)
    // magic directory has 1 .ts file
    // magicui directory is empty
    readdirMock.mockImplementation(async (dir: string) => {
      if (dir.includes("/ui")) return ["button.tsx", "button.stories.tsx"];
      if (dir.includes("/magicui")) return [];
      if (dir.includes("/magic")) return ["sparkle.ts"];
      return [];
    });

    readFileMock.mockImplementation(async (path: string) => {
      if (path.includes("button.tsx"))
        return 'import React from "react";\nexport const Button = () => <button />;';
      if (path.includes("sparkle.ts"))
        return 'import { cn } from "@/lib/utils";\nexport const Sparkle = () => null;';
      return "";
    });

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    // Should create output directory
    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("apps/web/public/registry"), {
      recursive: true,
    });

    // Should write 2 individual component files + 1 registry.json + 1 logs file = 4 writeFile calls
    // button.json, sparkle.json, registry.json, build-registry.json (log)
    expect(writeFileMock.mock.calls.length).toBe(4);

    // Check individual component file
    const buttonCall = writeFileMock.mock.calls.find((c: string[]) => c[0].includes("button.json"));
    expect(buttonCall).toBeDefined();
    const buttonEntry = JSON.parse(buttonCall![1] as string);
    expect(buttonEntry.name).toBe("button");
    expect(buttonEntry.type).toBe("registry:ui");
    expect(buttonEntry.files[0].path).toBe("ui/button.tsx");

    // Check sparkle component (magic category)
    const sparkleCall = writeFileMock.mock.calls.find((c: string[]) =>
      c[0].includes("sparkle.json"),
    );
    expect(sparkleCall).toBeDefined();
    const sparkleEntry = JSON.parse(sparkleCall![1] as string);
    expect(sparkleEntry.name).toBe("sparkle");
    expect(sparkleEntry.type).toBe("registry:ui");
    expect(sparkleEntry.dependencies).toContain("clsx");
    expect(sparkleEntry.dependencies).toContain("tailwind-merge");
    expect(sparkleEntry.registryDependencies).toContain("utils");

    // Check registry.json (index)
    const registryCall = writeFileMock.mock.calls.find((c: string[]) =>
      c[0].includes("registry.json"),
    );
    expect(registryCall).toBeDefined();
    const index = JSON.parse(registryCall![1] as string);
    expect(index.name).toBe("@ds");
    expect(index.items).toHaveLength(2);
    expect(index.items[0].name).toBe("button");
    expect(index.items[1].name).toBe("sparkle");

    // Check log file
    const logCall = writeFileMock.mock.calls.find((c: string[]) =>
      c[0].includes("build-registry.json"),
    );
    expect(logCall).toBeDefined();
    const logEntry = JSON.parse(logCall![1] as string);
    expect(logEntry.status).toBe("PASS");
    expect(logEntry.componentCount).toBe(2);
    expect(logEntry.format).toBe("shadcn-v2");
  });

  it("uses production output dir when NODE_ENV=production", async () => {
    const { readdir, mkdir } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    process.env.NODE_ENV = "production";

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("storybook-static/registry"), {
      recursive: true,
    });
  });

  it("uses --out= arg when provided", async () => {
    const { readdir, mkdir } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    process.argv = ["node", "build-registry.ts", "--out=custom/output"];

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("custom/output"), {
      recursive: true,
    });
  });

  it("warns when build exceeds budget", async () => {
    const { readdir } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    // Mock performance.now to simulate > 1000ms
    let callCount = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      callCount++;
      return callCount === 1 ? 0 : 2000;
    });

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("exceeded"));
  });

  it("handles directory scan failure gracefully", async () => {
    const { readdir } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("ENOENT: no such file"));

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    // Should warn about each failed directory but not crash
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Could not scan"),
      expect.any(String),
    );
  });

  it("exits when entry validation fails", async () => {
    const { readdir, readFile } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockImplementation(async (dir: string) => {
      if (dir.includes("/ui")) return ["bad-component.tsx"];
      return [];
    });
    (readFile as ReturnType<typeof vi.fn>).mockResolvedValue("export const x = 1;");

    // Mock validate to fail
    const validateModule = await import("../../apps/web/lib/validate-registry");
    vi.spyOn(validateModule, "validateRegistryEntry").mockReturnValue({
      valid: false,
      errors: [{ field: "name", message: "invalid name" }],
    });

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("Validation failed"));
  });

  it("exits when index validation fails", async () => {
    const { readdir } = await import("node:fs/promises");
    (readdir as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    // Mock validateRegistryIndex to fail
    const validateModule = await import("../../apps/web/lib/validate-registry");
    vi.spyOn(validateModule, "validateRegistryIndex").mockReturnValue({
      valid: false,
      errors: [{ field: "items", message: "invalid items" }],
    });

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("Index validation failed"));
  });

  it("skips non-ts/tsx files during scan", async () => {
    const { readdir, readFile, writeFile } = await import("node:fs/promises");
    const writeFileMock = writeFile as ReturnType<typeof vi.fn>;

    (readdir as ReturnType<typeof vi.fn>).mockImplementation(async (dir: string) => {
      if (dir.includes("/ui")) return ["readme.md", "button.tsx", "styles.css"];
      return [];
    });
    (readFile as ReturnType<typeof vi.fn>).mockResolvedValue("export const Button = () => null;");

    const { buildRegistry } = await import("../build-registry");
    await buildRegistry();

    // Only button.tsx should be processed (1 component + registry.json + log = 3 writes)
    const componentWrites = writeFileMock.mock.calls.filter(
      (c: string[]) =>
        c[0].includes(".json") &&
        !c[0].includes("registry.json") &&
        !c[0].includes("build-registry.json"),
    );
    expect(componentWrites).toHaveLength(1);
    expect(componentWrites[0][0]).toContain("button.json");
  });
});
