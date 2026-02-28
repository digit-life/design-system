import { describe, expect, it } from "vitest";
import { cn } from "../cn";

describe("cn (packages/utils)", () => {
  it("merges simple class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "hidden", "visible")).toBe("base visible");
  });

  it("deduplicates tailwind classes", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });

  it("returns empty string for no inputs", () => {
    expect(cn()).toBe("");
  });

  it("handles undefined and null", () => {
    expect(cn("a", undefined, null, "b")).toBe("a b");
  });

  it("handles array inputs", () => {
    expect(cn(["a", "b"])).toBe("a b");
  });

  it("handles object inputs", () => {
    expect(cn({ hidden: true, visible: false })).toBe("hidden");
  });
});
