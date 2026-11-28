import { checkFillBlank, normalizeAnswer } from "../answers";

describe("fill in the blank", () => {
  it("ignores capitals, accents, punctuation, spaces and a leading article", () => {
    expect(normalizeAnswer("  The Électron! ")).toBe("electron");
    expect(checkFillBlank("NUCLEUS", "nucleus")).toBe(true);
    expect(checkFillBlank("the nucleus.", "nucleus")).toBe(true);
    expect(checkFillBlank("protón", "proton")).toBe(true);
    expect(checkFillBlank("http  only", "HTTP only")).toBe(true);
  });

  it("accepts the other spellings the tutor listed", () => {
    expect(checkFillBlank("Access-Control-Allow-Origin", "ACAO", ["Access-Control-Allow-Origin"])).toBe(true);
    expect(checkFillBlank("colour", "color", ["colour"])).toBe(true);
  });

  it("refuses wrong or empty answers", () => {
    expect(checkFillBlank("neutron", "nucleus")).toBe(false);
    expect(checkFillBlank("   ", "nucleus")).toBe(false);
    expect(checkFillBlank("nucle", "nucleus")).toBe(false);
  });
});
