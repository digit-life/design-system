import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

describe("check", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    process.exit = vi.fn() as never;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("runs biome check and writes log on success", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 0,
      all: "",
    });

    const { check } = await import("../check");
    await check();

    expect(execa).toHaveBeenCalledWith(
      "biome",
      expect.arrayContaining(["check"]),
      expect.any(Object),
    );
    const { writeFile } = await import("node:fs/promises");
    expect(writeFile).toHaveBeenCalledWith(
      expect.stringContaining("check.json"),
      expect.any(String),
    );
  });

  it("exits early when no files to process", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 1,
      all: "No files were processed",
    });

    const { check } = await import("../check");
    await check();

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining("No files to check"));
  });

  it("throws and calls process.exit on real biome error", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 2,
      all: "Some biome error",
    });

    const { check } = await import("../check");
    await check();

    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("warns when duration exceeds budget", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 0,
      all: "",
    });

    // Mock performance.now to return values that simulate 6000ms duration (over 5000ms budget)
    let callCount = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      callCount++;
      return callCount === 1 ? 0 : 6000;
    });

    const { check } = await import("../check");
    await check();

    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("exceeded"));
  });

  it("uses --staged args when --staged flag is present", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 0,
      all: "",
    });

    // Add --staged to process.argv
    const originalArgv = process.argv;
    process.argv = [...originalArgv, "--staged"];

    const { check } = await import("../check");
    await check();

    expect(execa).toHaveBeenCalledWith(
      "biome",
      ["check", "--write", "--staged", "."],
      expect.any(Object),
    );

    process.argv = originalArgv;
  });

  it("exits when duration exceeds 2x budget", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      exitCode: 0,
      all: "",
    });

    // Mock performance.now to return values that simulate 11000ms (> 2x 5000ms budget)
    let callCount = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      callCount++;
      return callCount === 1 ? 0 : 11000;
    });

    const { check } = await import("../check");
    await check();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("significantly over budget"),
    );
  });
});
