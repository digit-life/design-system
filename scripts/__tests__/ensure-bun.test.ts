import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareVersions, ensureBun, parseVersion } from "../ensure-bun";

// --- parseVersion ---

describe("parseVersion (ensure-bun)", () => {
  it("parses standard semver", () => {
    expect(parseVersion("1.2.3")).toEqual([1, 2, 3]);
  });

  it("parses single digit", () => {
    expect(parseVersion("1")).toEqual([1]);
  });

  it("parses zero version", () => {
    expect(parseVersion("0.0.0")).toEqual([0, 0, 0]);
  });
});

// --- compareVersions ---

describe("compareVersions (ensure-bun)", () => {
  it("returns 0 for equal versions", () => {
    expect(compareVersions("1.2.3", "1.2.3")).toBe(0);
  });

  it("returns 1 when a > b", () => {
    expect(compareVersions("2.0.0", "1.0.0")).toBe(1);
  });

  it("returns -1 when a < b", () => {
    expect(compareVersions("1.0.0", "2.0.0")).toBe(-1);
  });

  it("handles different length versions", () => {
    expect(compareVersions("1.0", "1.0.1")).toBe(-1);
  });

  it("treats missing parts as 0", () => {
    expect(compareVersions("1.0", "1.0.0")).toBe(0);
  });
});

// --- ensureBun ---

describe("ensureBun", () => {
  const originalExit = process.exit;

  beforeEach(() => {
    process.exit = vi.fn() as never;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Mock Bun global since we're running in Node
    vi.stubGlobal("Bun", { version: "1.1.0" });
  });

  afterEach(() => {
    process.exit = originalExit;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("succeeds when Bun version >= 1.0.0", () => {
    vi.stubGlobal("Bun", { version: "1.2.0" });
    ensureBun();
    expect(process.exit).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining("Bun"));
  });

  it("calls process.exit when Bun version < 1.0.0", () => {
    vi.stubGlobal("Bun", { version: "0.9.0" });
    ensureBun();
    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("too old"));
  });
});
