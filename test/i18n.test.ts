import { describe, expect, it } from "vitest";
import { en, zhCN } from "../client/i18n-resources";

function flatten(
  obj: Record<string, unknown>,
  prefix = "",
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out[fullKey] = value;
    } else if (value && typeof value === "object") {
      Object.assign(out, flatten(value as Record<string, unknown>, fullKey));
    }
  }
  return out;
}

function placeholders(text: string): string[] {
  return Array.from(text.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g))
    .map((m) => m[1]!.trim())
    .sort();
}

describe("i18n resources", () => {
  it("en and zh-CN have identical keys, non-empty values, and matching placeholders", () => {
    const enFlat = flatten(en as unknown as Record<string, unknown>);
    const zhFlat = flatten(zhCN as unknown as Record<string, unknown>);

    expect(Object.keys(zhFlat).sort()).toEqual(Object.keys(enFlat).sort());

    for (const [key, enVal] of Object.entries(enFlat)) {
      const zhVal = zhFlat[key]!;
      expect(enVal.trim().length, `en.${key} must not be empty`).toBeGreaterThan(
        0,
      );
      expect(
        zhVal.trim().length,
        `zh-CN.${key} must not be empty`,
      ).toBeGreaterThan(0);
      expect(
        placeholders(zhVal),
        `placeholder mismatch for ${key}`,
      ).toEqual(placeholders(enVal));
    }
  });
});
