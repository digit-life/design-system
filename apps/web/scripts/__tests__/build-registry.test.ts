/**
 * Registry Builder Tests
 * Tests for the registry build process
 */

import { describe, expect, it } from "vitest";
import type { RegistryEntry } from "../../lib/registry-schema";
import { validateRegistryEntry } from "../../lib/validate-registry";

describe("Registry Validation", () => {
  it("should validate a complete registry entry", () => {
    const entry: RegistryEntry = {
      name: "button",
      type: "registry:ui",
      title: "Button",
      description: "Button component",
      files: [
        {
          path: "components/ui/button.tsx",
          type: "registry:ui",
          content: "export const Button = () => null;",
        },
      ],
      dependencies: ["react"],
      registryDependencies: [],
    };

    const result = validateRegistryEntry(entry);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should fail validation for missing required fields", () => {
    const entry = {
      // missing name, type
      files: [],
    };

    const result = validateRegistryEntry(entry);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("should fail validation for empty files array", () => {
    const entry = {
      name: "button",
      type: "registry:ui",
      files: [], // empty
    };

    const result = validateRegistryEntry(entry);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === "files")).toBe(true);
  });

  it("should fail validation for invalid type", () => {
    const entry = {
      name: "button",
      type: "invalid-type",
      files: [
        {
          path: "test.tsx",
          type: "registry:ui",
          content: "test",
        },
      ],
    };

    const result = validateRegistryEntry(entry);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field === "type")).toBe(true);
  });
});
