import { describe, expect, it } from "vitest";
import { casesForCompany, filterCompanies, normalizeUrl, revenueProblem } from "@/lib/companies";

describe("revenue is only stored with a source", () => {
  it("refuses revenue without a source link", () => {
    expect(revenueProblem("₹3,000 crore in FY23", "")).not.toBeNull();
    expect(revenueProblem("₹3,000 crore in FY23", "some newspaper")).not.toBeNull();
  });
  it("accepts revenue with a source link, and no revenue at all", () => {
    expect(revenueProblem("₹3,000 crore in FY23", "https://example.com/report")).toBeNull();
    expect(revenueProblem("₹3,000 crore in FY23", "example.com/report")).toBeNull();
    expect(revenueProblem("  ", "")).toBeNull();
  });
  it("adds https:// to a bare web address only", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com");
    expect(normalizeUrl("http://example.com")).toBe("http://example.com");
    expect(normalizeUrl("not a link")).toBe("not a link");
  });
});

describe("company directory", () => {
  const list = [
    { name: "Netflix", industry: "Streaming / Media", stage: "Public" },
    { name: "CRED", industry: "Fintech", stage: null },
    { name: "Zerodha", industry: "Fintech", stage: "Bootstrapped" },
  ];
  it("searches by name and filters by industry and stage", () => {
    expect(filterCompanies(list, { q: "net", industry: "", stage: "" }).map((c) => c.name)).toEqual(["Netflix"]);
    expect(filterCompanies(list, { q: "", industry: "Fintech", stage: "" })).toHaveLength(2);
    expect(filterCompanies(list, { q: "", industry: "Fintech", stage: "Bootstrapped" }).map((c) => c.name)).toEqual(["Zerodha"]);
    expect(filterCompanies(list, { q: "", industry: "", stage: "" })).toHaveLength(3);
  });
  it("links a company to the cases that mention it", () => {
    const cases = [
      { company: "Imagine Marketing (boAt)" },
      { company: "Blockbuster / Netflix" },
      { company: "Netflix" },
    ];
    expect(casesForCompany("boAt", cases)).toHaveLength(1);
    expect(casesForCompany("Netflix", cases)).toHaveLength(2);
    expect(casesForCompany("", cases)).toHaveLength(0);
  });
});
