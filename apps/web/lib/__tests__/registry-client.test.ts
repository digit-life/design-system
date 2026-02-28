import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchRegistryComponent,
  fetchRegistryIndex,
  getLocalRegistryComponent,
  getLocalRegistryIndex,
} from "../registry-client";

// --- fetch-based functions ---

describe("fetchRegistryIndex", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns parsed JSON on success", async () => {
    const mockData = { $schema: "s", name: "n", homepage: "h", items: [] };
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const result = await fetchRegistryIndex();
    expect(result).toEqual(mockData);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/registry.json"));
  });

  it("throws on non-ok response", async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      statusText: "Internal Server Error",
    });

    await expect(fetchRegistryIndex()).rejects.toThrow("Failed to fetch registry index");
  });
});

describe("fetchRegistryComponent", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns parsed JSON on success", async () => {
    const mockData = { name: "button", type: "registry:ui", files: [] };
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const result = await fetchRegistryComponent("button");
    expect(result).toEqual(mockData);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/button.json"));
  });

  it("throws specific error on 404", async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
    });

    await expect(fetchRegistryComponent("missing")).rejects.toThrow(
      'Component "missing" not found in registry',
    );
  });

  it("throws generic error on other failures", async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Server Error",
    });

    await expect(fetchRegistryComponent("button")).rejects.toThrow("Failed to fetch component");
  });
});

// --- local file-based functions ---

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(),
}));

vi.mock("node:path", async () => {
  const actual = await vi.importActual("node:path");
  return { ...actual };
});

describe("getLocalRegistryIndex", () => {
  it("reads and parses local registry.json", async () => {
    const { readFile } = await import("node:fs/promises");
    const mockData = { $schema: "s", name: "n", homepage: "h", items: [] };
    (readFile as ReturnType<typeof vi.fn>).mockResolvedValue(JSON.stringify(mockData));

    const result = await getLocalRegistryIndex();
    expect(result).toEqual(mockData);
    expect(readFile).toHaveBeenCalledWith(expect.stringContaining("registry.json"), "utf-8");
  });
});

describe("getLocalRegistryComponent", () => {
  it("reads and parses local component JSON", async () => {
    const { readFile } = await import("node:fs/promises");
    const mockData = { name: "button", type: "registry:ui", files: [] };
    (readFile as ReturnType<typeof vi.fn>).mockResolvedValue(JSON.stringify(mockData));

    const result = await getLocalRegistryComponent("button");
    expect(result).toEqual(mockData);
    expect(readFile).toHaveBeenCalledWith(expect.stringContaining("button.json"), "utf-8");
  });
});
