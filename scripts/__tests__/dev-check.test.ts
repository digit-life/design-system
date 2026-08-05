import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

describe("devCheck", () => {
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

  it("runs biome check in watch mode", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { devCheck } = await import("../dev-check");
    await devCheck();

    expect(execa).toHaveBeenCalledWith(
      "biome",
      ["check", "--write", "--watch", "apps/web/components"],
      { stdio: "inherit" },
    );
  });

  it("logs startup messages", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { devCheck } = await import("../dev-check");
    await devCheck();

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining("Biome check in watch mode"));
  });

  it("calls process.exit on failure", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("biome failed"));

    const { devCheck } = await import("../dev-check");
    await devCheck();

    expect(process.exit).toHaveBeenCalledWith(1);
  });
});
