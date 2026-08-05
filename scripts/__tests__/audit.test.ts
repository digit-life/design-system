import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn().mockResolvedValue(undefined),
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

describe("audit", () => {
  const originalExit = process.exit;

  beforeEach(() => {
    process.exit = vi.fn() as never;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.exit = originalExit;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("generates PASS summary when no critical/high advisories", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: JSON.stringify({
        advisories: {
          "1": { severity: "low" },
          "2": { severity: "moderate" },
        },
      }),
    });

    const { audit } = await import("../audit");
    await audit();

    const { writeFile } = await import("node:fs/promises");
    // Should write raw audit and summary
    expect(writeFile).toHaveBeenCalledTimes(2);

    // Check summary content
    const summaryCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[1];
    const summary = JSON.parse(summaryCall[1] as string);
    expect(summary.status).toBe("PASS");
    expect(summary.totalAdvisories).toBe(2);
    expect(summary.severityCounts.low).toBe(1);
    expect(summary.severityCounts.moderate).toBe(1);
    expect(process.exit).not.toHaveBeenCalled();
  });

  it("generates FAIL and exits when critical advisories found", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: JSON.stringify({
        advisories: {
          "1": { severity: "critical" },
        },
      }),
    });

    const { audit } = await import("../audit");
    await audit();

    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("generates FAIL and exits when high advisories found", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: JSON.stringify({
        advisories: {
          "1": { severity: "high" },
        },
      }),
    });

    const { audit } = await import("../audit");
    await audit();

    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("handles unparsable JSON gracefully", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: "not-json",
    });

    const { audit } = await import("../audit");
    await audit();

    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("Could not parse"));
    // Should still generate a summary with 0 advisories
    const { writeFile } = await import("node:fs/promises");
    const summaryCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[1];
    const summary = JSON.parse(summaryCall[1] as string);
    expect(summary.totalAdvisories).toBe(0);
    expect(summary.status).toBe("PASS");
  });

  it("exits on execa failure", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Command failed"));

    const { audit } = await import("../audit");
    await audit();

    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("handles advisory with missing severity (defaults to info)", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: JSON.stringify({
        advisories: {
          "1": {},
        },
      }),
    });

    const { audit } = await import("../audit");
    await audit();

    const { writeFile } = await import("node:fs/promises");
    const summaryCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[1];
    const summary = JSON.parse(summaryCall[1] as string);
    expect(summary.severityCounts.info).toBe(1);
    expect(summary.status).toBe("PASS");
  });

  it("handles audit data with no advisories key", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue({
      stdout: JSON.stringify({}),
    });

    const { audit } = await import("../audit");
    await audit();

    const { writeFile } = await import("node:fs/promises");
    const summaryCall = (writeFile as ReturnType<typeof vi.fn>).mock.calls[1];
    const summary = JSON.parse(summaryCall[1] as string);
    expect(summary.totalAdvisories).toBe(0);
  });
});
