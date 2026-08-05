import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareVersions, parseVersion } from "../ensure-pnpm";

// --- parseVersion ---

describe("parseVersion", () => {
  it("parses standard semver", () => {
    expect(parseVersion("1.2.3")).toEqual([1, 2, 3]);
  });

  it("parses single digit", () => {
    expect(parseVersion("1")).toEqual([1]);
  });

  it("parses two-part version", () => {
    expect(parseVersion("9.15")).toEqual([9, 15]);
  });

  it("parses zero version", () => {
    expect(parseVersion("0.0.0")).toEqual([0, 0, 0]);
  });
});

// --- compareVersions ---

describe("compareVersions", () => {
  it("returns 0 for equal versions", () => {
    expect(compareVersions("1.2.3", "1.2.3")).toBe(0);
  });

  it("returns 1 when a > b (major)", () => {
    expect(compareVersions("2.0.0", "1.0.0")).toBe(1);
  });

  it("returns -1 when a < b (major)", () => {
    expect(compareVersions("1.0.0", "2.0.0")).toBe(-1);
  });

  it("returns 1 when a > b (minor)", () => {
    expect(compareVersions("1.2.0", "1.1.0")).toBe(1);
  });

  it("returns -1 when a < b (minor)", () => {
    expect(compareVersions("1.1.0", "1.2.0")).toBe(-1);
  });

  it("returns 1 when a > b (patch)", () => {
    expect(compareVersions("1.0.2", "1.0.1")).toBe(1);
  });

  it("returns -1 when a < b (patch)", () => {
    expect(compareVersions("1.0.1", "1.0.2")).toBe(-1);
  });

  it("handles different length versions (a shorter)", () => {
    expect(compareVersions("1.0", "1.0.1")).toBe(-1);
  });

  it("handles different length versions (b shorter)", () => {
    expect(compareVersions("1.0.1", "1.0")).toBe(1);
  });

  it("treats missing parts as 0", () => {
    expect(compareVersions("1.0", "1.0.0")).toBe(0);
  });
});

// --- ensurePnpm ---

vi.mock("node:child_process", () => ({
  execSync: vi.fn(),
}));

describe("ensurePnpm", () => {
  const originalExit = process.exit;

  beforeEach(() => {
    process.exit = vi.fn() as never;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.exit = originalExit;
    vi.restoreAllMocks();
  });

  it("succeeds when pnpm version >= 8.0.0", async () => {
    const child_process = await import("node:child_process");
    (child_process.execSync as ReturnType<typeof vi.fn>).mockReturnValue("9.15.0\n");

    const { ensurePnpm } = await import("../ensure-pnpm");
    ensurePnpm();

    expect(process.exit).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining("pnpm"));
  });

  it("calls process.exit when pnpm version is too old", async () => {
    const child_process = await import("node:child_process");
    (child_process.execSync as ReturnType<typeof vi.fn>).mockReturnValue("7.0.0\n");

    const { ensurePnpm } = await import("../ensure-pnpm");
    ensurePnpm();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("too old"));
  });

  it("calls process.exit when pnpm is not installed", async () => {
    const child_process = await import("node:child_process");
    (child_process.execSync as ReturnType<typeof vi.fn>).mockImplementation(() => {
      throw new Error("Command not found");
    });

    const { ensurePnpm } = await import("../ensure-pnpm");
    ensurePnpm();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("not installed"));
  });
});
