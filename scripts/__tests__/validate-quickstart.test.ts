import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

describe("runStep", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("returns PASS result on success", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { runStep } = await import("../validate-quickstart");
    const result = await runStep("test-step", "echo", ["hello"]);

    expect(result.name).toBe("test-step");
    expect(result.status).toBe("PASS");
    expect(result.duration).toBeGreaterThanOrEqual(0);
    expect(result.error).toBeUndefined();
  });

  it("returns FAIL result on error", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Command failed"));

    const { runStep } = await import("../validate-quickstart");
    const result = await runStep("failing-step", "bad-command", []);

    expect(result.name).toBe("failing-step");
    expect(result.status).toBe("FAIL");
    expect(result.error).toBe("Command failed");
    expect(result.duration).toBeGreaterThanOrEqual(0);
  });
});

describe("validateQuickstart", () => {
  const originalExit = process.exit;

  beforeEach(() => {
    process.exit = vi.fn() as never;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.exit = originalExit;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("runs all 3 steps and writes report on all pass", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { validateQuickstart } = await import("../validate-quickstart");
    await validateQuickstart();

    const { mkdir, writeFile } = await import("node:fs/promises");
    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("logs"), { recursive: true });
    expect(writeFile).toHaveBeenCalledWith(
      expect.stringContaining("quickstart-validation.json"),
      expect.any(String),
    );

    const writeCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[0];
    const report = JSON.parse(writeCall[1] as string);
    expect(report.passed).toBe(3);
    expect(report.failed).toBe(0);
    expect(report.results).toHaveLength(3);

    expect(process.exit).not.toHaveBeenCalled();
  });

  it("exits with 1 when any step fails", async () => {
    const { execa } = await import("execa");
    let callCount = 0;
    (execa as ReturnType<typeof vi.fn>).mockImplementation(() => {
      callCount++;
      if (callCount === 2) return Promise.reject(new Error("build failed"));
      return Promise.resolve(undefined);
    });

    const { validateQuickstart } = await import("../validate-quickstart");
    await validateQuickstart();

    expect(process.exit).toHaveBeenCalledWith(1);

    const { writeFile } = await import("node:fs/promises");
    const writeCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[0];
    const report = JSON.parse(writeCall[1] as string);
    expect(report.failed).toBe(1);
  });
});
