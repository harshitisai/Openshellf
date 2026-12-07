import { describe, expect, it } from "vitest";
import { parseCaseText } from "@/lib/case-import";

const pasted = `Case 2: CRED — Consumer Psychology
Company: CRED
Industry: Fintech
Difficulty: hard
Background
Kunal Shah launched CRED in 2018.

The app was deliberately gated.
Problem
Can CRED turn brand love into durable profit?
Key numbers
Members: ~13–17 million
Lending AUM\t₹22,000 crore
Competitors
Paytm, PhonePe; Redbox (kiosks).
Key learnings
- A filter can be a feature.
- Hook, then cross-sell.
Sources
Times of India: CRED business model analysis https://example.com/cred
LinkedIn (Madhurimaa): CRED $6.4B Valuation`;

describe("bulk import of a pasted case", () => {
  const result = parseCaseText(pasted);

  it("fills company, industry, difficulty and title", () => {
    expect(result.title).toBe("CRED — Consumer Psychology");
    expect(result.company).toBe("CRED");
    expect(result.industry).toBe("Fintech");
    expect(result.difficulty).toBe("Hard");
  });

  it("fills background and problem", () => {
    expect(result.background).toBe("Kunal Shah launched CRED in 2018.\n\nThe app was deliberately gated.");
    expect(result.problem).toBe("Can CRED turn brand love into durable profit?");
  });

  it("splits key numbers, competitors, key learnings and sources into rows", () => {
    expect(result.keyNumbers).toEqual([
      { label: "Members", value: "~13–17 million" },
      { label: "Lending AUM", value: "₹22,000 crore" },
    ]);
    expect(result.competitors).toEqual([
      { name: "Paytm", note: "" },
      { name: "PhonePe", note: "" },
      { name: "Redbox", note: "kiosks" },
    ]);
    expect(result.keyLearnings).toEqual(["A filter can be a feature.", "Hook, then cross-sell."]);
    expect(result.sourceLinks).toEqual([
      { label: "Times of India: CRED business model analysis", url: "https://example.com/cred" },
      { label: "LinkedIn (Madhurimaa): CRED $6.4B Valuation", url: "" },
    ]);
  });

  it("uses the company as the title when no title is pasted", () => {
    expect(parseCaseText("Company: Amul\nBackground\nDairy.").title).toBe("Amul");
  });
});
