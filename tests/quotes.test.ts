import { describe, expect, it } from "vitest";
import {
  computeNextQuoteNumber,
  computeTotals,
  generateShareToken,
  normalizeQuotePayload,
} from "../server/quotes";

describe("computeTotals", () => {
  it("handles zero items", () => {
    expect(computeTotals([], 0, 0)).toEqual({
      subtotal: 0,
      discountAmount: 0,
      taxAmount: 0,
      grandTotal: 0,
    });
  });

  it("applies discount before tax and rounds cleanly", () => {
    const res = computeTotals(
      [
        { desc: "Design", qty: 2, rate: 5000 },
        { desc: "Build", qty: 1, rate: 15000 },
      ],
      10,
      14
    );
    // subtotal = 25000, 10% discount = 2500 -> 22500, 14% tax = 3150 -> 25650
    expect(res).toEqual({
      subtotal: 25000,
      discountAmount: 2500,
      taxAmount: 3150,
      grandTotal: 25650,
    });
  });

  it("clamps discount and tax bounds", () => {
    const res = computeTotals([{ desc: "Item", qty: 1, rate: 100 }], 150, -5);
    expect(res.discountAmount).toBe(100);
    expect(res.taxAmount).toBe(0);
    expect(res.grandTotal).toBe(0);
  });
});

describe("computeNextQuoteNumber", () => {
  it("starts at 001 when empty", () => {
    expect(computeNextQuoteNumber([], "MTX", 2026)).toBe("MTX-2026-001");
  });

  it("increments highest matching prefix and year only", () => {
    const list = [
      "MTX-2025-099",
      "MV-2026-014",
      "MTX-2026-002",
      "MTX-2026-009",
      "MTX-2026-draft",
    ];
    expect(computeNextQuoteNumber(list, "MTX", 2026)).toBe("MTX-2026-010");
    expect(computeNextQuoteNumber(list, "MV", 2026)).toBe("MV-2026-015");
  });
});

describe("normalizeQuotePayload", () => {
  it("defaults invalid currency/status and preserves text cleanly", () => {
    const out = normalizeQuotePayload({
      currency: "BTC",
      status: "HACKED",
      brandPreset: "unknown",
      clientName: "Acme <Corp>",
      items: [{ desc: "Web", qty: 2, rate: 300 }],
      discount: 10,
      tax: 0,
    });
    expect(out.currency).toBe("EGP");
    expect(out.status).toBe("draft");
    expect(out.brandPreset).toBe("mitrixo");
    expect(out.clientName).toBe("Acme <Corp>");
    expect(out.subtotal).toBe(600);
    expect(out.grandTotal).toBe(540);
  });
});

describe("generateShareToken", () => {
  it("generates unique URL-safe tokens of expected length", () => {
    const a = generateShareToken(24);
    const b = generateShareToken(24);
    expect(a).toHaveLength(24);
    expect(b).toHaveLength(24);
    expect(a).not.toBe(b);
    expect(/^[A-Za-z0-9]+$/.test(a)).toBe(true);
  });
});
