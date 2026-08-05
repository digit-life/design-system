import { describe, expect, test } from "vitest";

import type { RegistryEntry } from "@/lib/registry-schema";
import { validateRegistryEntry } from "@/lib/validate-registry";

describe("registry contract", () => {
  test("registry entry matches contract requirements", () => {
    const entry: RegistryEntry = {
      name: "button",
      type: "registry:ui",
      title: "Button",
      description: "Button component",
      files: [
        {
          path: "ui/button.tsx",
          type: "registry:ui",
          content: "export const Button = () => <button>Click me</button>;",
        },
      ],
      dependencies: ["clsx"],
      registryDependencies: [],
    };

    const validation = validateRegistryEntry(entry);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });
});
