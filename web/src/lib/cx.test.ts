import { describe, expect, it } from "vitest";
import { cx } from "@/lib/cx";

describe("cx", () => {
  it("joins truthy classes", () => {
    expect(cx("a", false, "b", null, undefined, "c")).toBe("a b c");
  });
});

