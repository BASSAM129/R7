import { describe, expect, it } from "vitest";
import { normalizeCartState } from "./cart";

describe("cart", () => {
  it("normalizes invalid input", () => {
    expect(normalizeCartState(null)).toEqual({ items: [] });
    expect(normalizeCartState({ items: [{ productId: "", quantity: 1 }] })).toEqual({ items: [] });
  });

  it("limits quantity to 1 and filters invalid", () => {
    const state = normalizeCartState({
      items: [
        { productId: "a", quantity: 2 },
        { productId: "b", quantity: 0 },
        { productId: "c", quantity: 1 },
      ],
    });
    expect(state).toEqual({ items: [{ productId: "a", quantity: 1 }, { productId: "c", quantity: 1 }] });
  });
});

