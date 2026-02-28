import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../ensure-pnpm", () => ({
  ensurePnpm: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

describe("bootstrap", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates logs dir and writes install.json", async () => {
    const { bootstrap } = await import("../bootstrap");
    const { mkdir, writeFile } = await import("node:fs/promises");

    await bootstrap();

    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("logs"), { recursive: true });
    expect(writeFile).toHaveBeenCalledWith(
      expect.stringContaining("install.json"),
      expect.any(String),
    );
  });

  it("writes log with PASS status when under 2s budget", async () => {
    const { bootstrap } = await import("../bootstrap");
    const { writeFile } = await import("node:fs/promises");

    await bootstrap();

    const writeCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[0];
    const logData = JSON.parse(writeCall[1] as string);
    expect(logData.status).toBe("PASS");
    expect(logData.target).toBe(2000);
    expect(logData.timestamp).toBeDefined();
    expect(logData.duration).toBeDefined();
  });

  it("logs completion message", async () => {
    const { bootstrap } = await import("../bootstrap");
    await bootstrap();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining("Bootstrap completed"));
  });

  it("warns when duration exceeds 2s budget", async () => {
    // Mock performance.now to simulate slow bootstrap (3000ms)
    let callCount = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      callCount++;
      return callCount === 1 ? 0 : 3000;
    });

    const { bootstrap } = await import("../bootstrap");
    await bootstrap();

    const { writeFile } = await import("node:fs/promises");
    const writeCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[0];
    const logData = JSON.parse(writeCall[1] as string);
    expect(logData.status).toBe("WARN");
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("exceeded 2s target"));
  });
});
