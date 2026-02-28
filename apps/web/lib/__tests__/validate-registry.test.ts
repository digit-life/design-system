import { describe, expect, it } from "vitest";
import {
  validateIndexItem,
  validateRegistryEntries,
  validateRegistryEntry,
  validateRegistryIndex,
} from "../validate-registry";

// --- validateRegistryEntry ---

describe("validateRegistryEntry", () => {
  const validEntry = {
    name: "button",
    type: "registry:ui",
    files: [
      { path: "ui/button.tsx", type: "registry:ui", content: "export const Button = () => null;" },
    ],
  };

  it("accepts a minimal valid entry", () => {
    const r = validateRegistryEntry(validEntry);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("accepts entry with all optional fields", () => {
    const r = validateRegistryEntry({
      ...validEntry,
      title: "Button",
      description: "A button component",
      dependencies: ["react"],
      registryDependencies: ["utils"],
    });
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("rejects null", () => {
    const r = validateRegistryEntry(null);
    expect(r.valid).toBe(false);
    expect(r.errors).toEqual([{ field: "entry", message: "Entry must be an object" }]);
  });

  it("rejects undefined", () => {
    const r = validateRegistryEntry(undefined);
    expect(r.valid).toBe(false);
    expect(r.errors[0].field).toBe("entry");
  });

  it("rejects non-object (string)", () => {
    const r = validateRegistryEntry("hello");
    expect(r.valid).toBe(false);
    expect(r.errors[0].field).toBe("entry");
  });

  it("rejects missing name", () => {
    const r = validateRegistryEntry({ type: "registry:ui", files: validEntry.files });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("rejects non-string name", () => {
    const r = validateRegistryEntry({ ...validEntry, name: 123 });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("rejects missing type", () => {
    const r = validateRegistryEntry({ name: "button", files: validEntry.files });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type")).toBe(true);
  });

  it("rejects non-string type", () => {
    const r = validateRegistryEntry({ ...validEntry, type: 42 });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type")).toBe(true);
  });

  it("rejects invalid type value", () => {
    const r = validateRegistryEntry({ ...validEntry, type: "registry:invalid" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type" && e.message.includes("must be one of"))).toBe(
      true,
    );
  });

  it("accepts all valid type values", () => {
    const types = [
      "registry:ui",
      "registry:component",
      "registry:hook",
      "registry:lib",
      "registry:block",
      "registry:page",
      "registry:file",
      "registry:style",
      "registry:theme",
    ];
    for (const type of types) {
      const r = validateRegistryEntry({ ...validEntry, type });
      expect(r.valid).toBe(true);
    }
  });

  it("rejects non-string title", () => {
    const r = validateRegistryEntry({ ...validEntry, title: 42 });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "title")).toBe(true);
  });

  it("rejects non-string description", () => {
    const r = validateRegistryEntry({ ...validEntry, description: false });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "description")).toBe(true);
  });

  it("rejects missing files", () => {
    const r = validateRegistryEntry({ name: "button", type: "registry:ui" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "files")).toBe(true);
  });

  it("rejects empty files array", () => {
    const r = validateRegistryEntry({ ...validEntry, files: [] });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "files")).toBe(true);
  });

  it("rejects file with missing path", () => {
    const r = validateRegistryEntry({
      ...validEntry,
      files: [{ type: "registry:ui", content: "code" }],
    });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "files[0].path")).toBe(true);
  });

  it("rejects file with missing type", () => {
    const r = validateRegistryEntry({
      ...validEntry,
      files: [{ path: "test.tsx", content: "code" }],
    });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "files[0].type")).toBe(true);
  });

  it("rejects file with invalid type", () => {
    const r = validateRegistryEntry({
      ...validEntry,
      files: [{ path: "test.tsx", type: "invalid", content: "code" }],
    });
    expect(r.valid).toBe(false);
    expect(
      r.errors.some((e) => e.field === "files[0].type" && e.message.includes("must be one of")),
    ).toBe(true);
  });

  it("rejects file with missing content", () => {
    const r = validateRegistryEntry({
      ...validEntry,
      files: [{ path: "test.tsx", type: "registry:ui" }],
    });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "files[0].content")).toBe(true);
  });

  it("rejects non-array dependencies", () => {
    const r = validateRegistryEntry({ ...validEntry, dependencies: "react" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "dependencies")).toBe(true);
  });

  it("rejects non-string dependency entries", () => {
    const r = validateRegistryEntry({ ...validEntry, dependencies: [123] });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "dependencies[0]")).toBe(true);
  });

  it("rejects non-array registryDependencies", () => {
    const r = validateRegistryEntry({ ...validEntry, registryDependencies: "utils" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "registryDependencies")).toBe(true);
  });

  it("collects multiple errors at once", () => {
    const r = validateRegistryEntry({ files: "not-array" });
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(3); // name, type, files
  });
});

// --- validateIndexItem ---

describe("validateIndexItem", () => {
  it("accepts a valid index item", () => {
    const r = validateIndexItem({ name: "button", type: "registry:ui" });
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("rejects null", () => {
    const r = validateIndexItem(null);
    expect(r.valid).toBe(false);
    expect(r.errors[0].field).toBe("item");
  });

  it("rejects undefined", () => {
    const r = validateIndexItem(undefined);
    expect(r.valid).toBe(false);
  });

  it("rejects missing name", () => {
    const r = validateIndexItem({ type: "registry:ui" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("rejects non-string name", () => {
    const r = validateIndexItem({ name: 42, type: "registry:ui" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("rejects missing type", () => {
    const r = validateIndexItem({ name: "button" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type")).toBe(true);
  });

  it("rejects non-string type", () => {
    const r = validateIndexItem({ name: "button", type: 99 });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type")).toBe(true);
  });

  it("rejects invalid type value", () => {
    const r = validateIndexItem({ name: "button", type: "invalid" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "type" && e.message.includes("must be one of"))).toBe(
      true,
    );
  });
});

// --- validateRegistryIndex ---

describe("validateRegistryIndex", () => {
  const validIndex = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "@ds",
    homepage: "https://example.com",
    items: [{ name: "button", type: "registry:ui" }],
  };

  it("accepts a valid index", () => {
    const r = validateRegistryIndex(validIndex);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("rejects null", () => {
    const r = validateRegistryIndex(null);
    expect(r.valid).toBe(false);
    expect(r.errors[0].field).toBe("index");
  });

  it("rejects undefined", () => {
    const r = validateRegistryIndex(undefined);
    expect(r.valid).toBe(false);
  });

  it("rejects missing $schema", () => {
    const { $schema, ...rest } = validIndex;
    const r = validateRegistryIndex(rest);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "$schema")).toBe(true);
  });

  it("rejects missing name", () => {
    const { name, ...rest } = validIndex;
    const r = validateRegistryIndex(rest);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("rejects missing homepage", () => {
    const { homepage, ...rest } = validIndex;
    const r = validateRegistryIndex(rest);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "homepage")).toBe(true);
  });

  it("rejects missing items", () => {
    const { items, ...rest } = validIndex;
    const r = validateRegistryIndex(rest);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "items")).toBe(true);
  });

  it("rejects non-array items", () => {
    const r = validateRegistryIndex({ ...validIndex, items: "not-array" });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "items")).toBe(true);
  });

  it("propagates item validation errors with index", () => {
    const r = validateRegistryIndex({
      ...validIndex,
      items: [{ type: "registry:ui" }], // missing name
    });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field === "items[0].name")).toBe(true);
  });

  it("accepts empty items array", () => {
    const r = validateRegistryIndex({ ...validIndex, items: [] });
    expect(r.valid).toBe(true);
  });
});

// --- validateRegistryEntries ---

describe("validateRegistryEntries", () => {
  const validEntry = {
    name: "button",
    type: "registry:ui",
    files: [
      { path: "ui/button.tsx", type: "registry:ui", content: "export const Button = () => null;" },
    ],
  };

  it("accepts an array of valid entries", () => {
    const r = validateRegistryEntries([validEntry, { ...validEntry, name: "card" }]);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("accepts an empty array", () => {
    const r = validateRegistryEntries([]);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it("collects errors from multiple invalid entries with indexed fields", () => {
    const r = validateRegistryEntries([null, { name: 42 }]);
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.field.startsWith("entry[0]."))).toBe(true);
    expect(r.errors.some((e) => e.field.startsWith("entry[1]."))).toBe(true);
  });

  it("reports valid when mix of valid entries", () => {
    const r = validateRegistryEntries([validEntry]);
    expect(r.valid).toBe(true);
  });
});
