import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  COMPONENT_ROOTS,
  getComponentRoot,
  getComponentsDir,
  getRegistryOutputDir,
  guardRegistryWrite,
  isRegistryPath,
  isValidComponentPath,
} from "../registry-paths";

const cwd = process.cwd();

describe("COMPONENT_ROOTS", () => {
  it("contains the expected roots", () => {
    expect(COMPONENT_ROOTS).toEqual(["ui", "magic", "magicui", "blocks"]);
  });
});

describe("getComponentsDir", () => {
  it("returns absolute path ending with apps/web/components", () => {
    const dir = getComponentsDir();
    expect(dir).toBe(resolve(cwd, "apps/web/components"));
  });
});

describe("getComponentRoot", () => {
  it("returns path for ui root", () => {
    expect(getComponentRoot("ui")).toBe(join(getComponentsDir(), "ui"));
  });

  it("returns path for magic root", () => {
    expect(getComponentRoot("magic")).toBe(join(getComponentsDir(), "magic"));
  });

  it("returns path for magicui root", () => {
    expect(getComponentRoot("magicui")).toBe(join(getComponentsDir(), "magicui"));
  });

  it("returns path for blocks root", () => {
    expect(getComponentRoot("blocks")).toBe(join(getComponentsDir(), "blocks"));
  });
});

describe("getRegistryOutputDir", () => {
  it("returns absolute path ending with apps/web/public/registry", () => {
    const dir = getRegistryOutputDir();
    expect(dir).toBe(resolve(cwd, "apps/web/public/registry"));
  });
});

describe("isValidComponentPath", () => {
  it("returns true for path inside ui root", () => {
    const path = join(getComponentRoot("ui"), "button.tsx");
    expect(isValidComponentPath(path)).toBe(true);
  });

  it("returns true for path inside magicui root", () => {
    const path = join(getComponentRoot("magicui"), "animated-beam.tsx");
    expect(isValidComponentPath(path)).toBe(true);
  });

  it("returns true for path inside blocks root", () => {
    const path = join(getComponentRoot("blocks"), "hero.tsx");
    expect(isValidComponentPath(path)).toBe(true);
  });

  it("returns false for path outside components dir", () => {
    expect(isValidComponentPath("/tmp/some-file.tsx")).toBe(false);
  });

  it("returns false for path in components dir but not in a root", () => {
    const path = join(getComponentsDir(), "stray-file.tsx");
    expect(isValidComponentPath(path)).toBe(false);
  });
});

describe("isRegistryPath", () => {
  it("returns true for path inside registry output dir", () => {
    const path = join(getRegistryOutputDir(), "button.json");
    expect(isRegistryPath(path)).toBe(true);
  });

  it("returns false for path outside registry output dir", () => {
    expect(isRegistryPath("/tmp/some-file.json")).toBe(false);
  });

  it("returns false for a component path", () => {
    const path = join(getComponentRoot("ui"), "button.tsx");
    expect(isRegistryPath(path)).toBe(false);
  });
});

describe("guardRegistryWrite", () => {
  it("throws for path inside registry dir", () => {
    const path = join(getRegistryOutputDir(), "button.json");
    expect(() => guardRegistryWrite(path)).toThrow("Manual writes to");
    expect(() => guardRegistryWrite(path)).toThrow("build:registry");
  });

  it("does not throw for path outside registry dir", () => {
    expect(() => guardRegistryWrite("/tmp/safe-file.json")).not.toThrow();
  });

  it("does not throw for component paths", () => {
    const path = join(getComponentRoot("ui"), "button.tsx");
    expect(() => guardRegistryWrite(path)).not.toThrow();
  });
});
