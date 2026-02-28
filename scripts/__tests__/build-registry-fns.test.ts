import { describe, expect, it } from "vitest";
import {
  buildRegistryEntry,
  extractDependencies,
  getRegistryType,
  getShadcnStylePath,
} from "../../scripts/build-registry";
import type { ComponentMetadata } from "../../scripts/build-registry";

// --- getRegistryType ---

describe("getRegistryType", () => {
  it("returns registry:ui for ui", () => {
    expect(getRegistryType("ui")).toBe("registry:ui");
  });

  it("returns registry:ui for magic", () => {
    expect(getRegistryType("magic")).toBe("registry:ui");
  });

  it("returns registry:ui for magicui", () => {
    expect(getRegistryType("magicui")).toBe("registry:ui");
  });

  it("returns registry:block for blocks", () => {
    expect(getRegistryType("blocks")).toBe("registry:block");
  });

  it("returns registry:ui for unknown category (default)", () => {
    // @ts-expect-error testing default fallback
    expect(getRegistryType("unknown")).toBe("registry:ui");
  });
});

// --- getShadcnStylePath ---

describe("getShadcnStylePath", () => {
  it("returns ui/button.tsx for ui category", () => {
    expect(getShadcnStylePath("ui", "button")).toBe("ui/button.tsx");
  });

  it("returns magicui/animated-beam.tsx for magicui category", () => {
    expect(getShadcnStylePath("magicui", "animated-beam")).toBe("magicui/animated-beam.tsx");
  });

  it("returns magic/sparkle.tsx for magic category", () => {
    expect(getShadcnStylePath("magic", "sparkle")).toBe("magic/sparkle.tsx");
  });

  it("returns blocks/hero.tsx for blocks category", () => {
    expect(getShadcnStylePath("blocks", "hero")).toBe("blocks/hero.tsx");
  });
});

// --- extractDependencies ---

describe("extractDependencies", () => {
  it("extracts npm package from simple import", () => {
    const content = 'import React from "react";';
    const deps = extractDependencies(content);
    expect(deps.npm).toContain("react");
    expect(deps.registry).toHaveLength(0);
  });

  it("extracts scoped package name", () => {
    const content = 'import { motion } from "@radix-ui/react-motion";';
    const deps = extractDependencies(content);
    expect(deps.npm).toContain("@radix-ui/react-motion");
  });

  it("handles @/lib/utils import as clsx + tailwind-merge", () => {
    const content = 'import { cn } from "@/lib/utils";';
    const deps = extractDependencies(content);
    expect(deps.npm).toContain("clsx");
    expect(deps.npm).toContain("tailwind-merge");
  });

  it("skips relative imports", () => {
    const content = 'import { foo } from "./foo";';
    const deps = extractDependencies(content);
    expect(deps.npm).toHaveLength(0);
  });

  it("extracts registry deps from @/ component imports", () => {
    const content = 'import { Button } from "@/components/ui/button";';
    const deps = extractDependencies(content);
    expect(deps.registry).toContain("button");
  });

  it("skips @design-system/ workspace imports", () => {
    const content = 'import { cn } from "@design-system/utils";';
    const deps = extractDependencies(content);
    expect(deps.npm).toHaveLength(0);
  });

  it("handles multiple imports", () => {
    const content = `
import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { foo } from "./local";
import { bar } from "@design-system/config";
`;
    const deps = extractDependencies(content);
    expect(deps.npm).toContain("react");
    expect(deps.npm).toContain("clsx");
    expect(deps.npm).toContain("tailwind-merge");
    expect(deps.npm).toContain("framer-motion");
    expect(deps.npm).not.toContain("@design-system/config");
    expect(deps.registry).toContain("button");
  });

  it("returns empty arrays for content with no imports", () => {
    const content = "export const x = 1;";
    const deps = extractDependencies(content);
    expect(deps.npm).toHaveLength(0);
    expect(deps.registry).toHaveLength(0);
  });

  it("deduplicates npm imports", () => {
    const content = `
import React from "react";
import { useState } from "react";
`;
    const deps = extractDependencies(content);
    expect(deps.npm.filter((d) => d === "react")).toHaveLength(1);
  });

  it("handles @/ imports that don't contain /components/ path", () => {
    const content = 'import { something } from "@/hooks/use-toast";';
    const deps = extractDependencies(content);
    expect(deps.npm).toHaveLength(0);
    expect(deps.registry).toHaveLength(0);
  });

  it("handles relative imports with /components/ in path", () => {
    const content = 'import { Card } from "../components/ui/card";';
    const deps = extractDependencies(content);
    expect(deps.registry).toContain("card");
  });
});

// --- buildRegistryEntry ---

describe("buildRegistryEntry", () => {
  const baseComponent: ComponentMetadata = {
    id: "button",
    name: "Button",
    category: "ui",
    path: "/path/to/button.tsx",
    content: 'import React from "react";\nexport const Button = () => <button />;',
  };

  it("builds a valid entry with correct name and type", () => {
    const entry = buildRegistryEntry(baseComponent);
    expect(entry.name).toBe("button");
    expect(entry.type).toBe("registry:ui");
    expect(entry.title).toBe("Button");
    expect(entry.description).toBe("Button component");
  });

  it("includes npm dependencies when present", () => {
    const entry = buildRegistryEntry(baseComponent);
    expect(entry.dependencies).toContain("react");
  });

  it("sets dependencies to undefined when none", () => {
    const component: ComponentMetadata = {
      ...baseComponent,
      content: "export const Button = () => null;",
    };
    const entry = buildRegistryEntry(component);
    expect(entry.dependencies).toBeUndefined();
  });

  it("includes registry deps including utils when @/lib/utils is used", () => {
    const component: ComponentMetadata = {
      ...baseComponent,
      content: 'import { cn } from "@/lib/utils";\nexport const Button = () => null;',
    };
    const entry = buildRegistryEntry(component);
    expect(entry.registryDependencies).toContain("utils");
    expect(entry.dependencies).toContain("clsx");
    expect(entry.dependencies).toContain("tailwind-merge");
  });

  it("sets registryDependencies to undefined when none", () => {
    const entry = buildRegistryEntry(baseComponent);
    expect(entry.registryDependencies).toBeUndefined();
  });

  it("creates correct file entry with shadcn style path", () => {
    const entry = buildRegistryEntry(baseComponent);
    expect(entry.files).toHaveLength(1);
    expect(entry.files[0].path).toBe("ui/button.tsx");
    expect(entry.files[0].type).toBe("registry:ui");
    expect(entry.files[0].content).toBe(baseComponent.content);
  });

  it("uses registry:block for blocks category", () => {
    const component: ComponentMetadata = {
      ...baseComponent,
      category: "blocks",
    };
    const entry = buildRegistryEntry(component);
    expect(entry.type).toBe("registry:block");
    expect(entry.files[0].type).toBe("registry:block");
  });
});
