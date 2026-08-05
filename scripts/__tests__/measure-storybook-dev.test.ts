import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("execa", () => ({
  execa: vi.fn(),
}));

describe("measure-storybook-dev (main)", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("runs pnpm storybook with smoke-test args", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { main } = await import("../measure-storybook-dev");
    await main();

    expect(execa).toHaveBeenCalledWith(
      "pnpm",
      ["--filter", "@design-system/web", "storybook", "--", "--smoke-test", "--ci", "-p", "6006"],
      { stdio: "inherit" },
    );
  });

  it("logs success message on completion", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const { main } = await import("../measure-storybook-dev");
    await main();

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("Storybook smoke-test completed"),
    );
  });

  it("throws on failure with duration logged", async () => {
    const { execa } = await import("execa");
    (execa as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Storybook crashed"));

    const { main } = await import("../measure-storybook-dev");
    await expect(main()).rejects.toThrow("Storybook crashed");

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Storybook smoke-test failed"),
    );
  });
});
